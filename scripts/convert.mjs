// Convert a character made on the sheet into one the builder manages, in place.
//
// Nothing on the sheet is rebuilt: the class, subclass, species and background items stay, with every choice dnd5e
// recorded on their advancements. The builder reads those back into a draft (the same keys its own choices use),
// works out the base ability scores, and marks the character as applied. From then on it has the Level Up, Retrain
// and Plan tabs, and level grants work. A snapshot is saved first, so the GM can restore it from the Level Up tab.

import { MODULE_ID, ABILITIES, setting } from "./util.mjs";
import { contentIndex } from "./content.mjs";
import { snapshot, log } from "./levelup.mjs";
import { LANG_KEY, standardLanguages } from "./languages.mjs";
import { DRAGONS } from "./engine.mjs";

const ORIGIN_TYPES = ["class", "subclass", "race", "background"];

/** A character with real class items that the builder doesn't manage yet. */
export function needsConversion(actor) {
  return actor?.type === "character" && !actor.getFlag(MODULE_ID, "applied") && actor.items.some(i => i.type === "class");
}

const sourceOf = item => item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? null;

/** Names compared loosely: case, punctuation and a trailing "(...)" don't matter. */
const norm = s => String(s ?? "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
/** Every word of a name, the bracketed part included ("Elf (High Elf)" -> elf, high, elf). */
const words = s => String(s ?? "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/** A book name as both sides write it: "PHB 2024" and "PHB24" -> "phb24". */
const bookKey = s => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").replace(/20(\d\d)$/, "$1");

/** The book entry an item came from: its recorded source if that still exists, else a match by identifier or name. */
async function findSource(item, rules) {
  const recorded = sourceOf(item);
  if ( recorded ) {
    const doc = await fromUuid(recorded).catch(() => null);
    if ( doc && doc.type === item.type ) return { uuid: recorded, how: "source" };
  }
  const all = (await contentIndex()).filter(e => e.type === item.type);
  const ident = item.system?.identifier;
  const itemRules = item.system?.source?.rules || rules;
  const sameClass = e => item.type !== "subclass" || !item.system?.classIdentifier || e.system?.classIdentifier === item.system.classIdentifier;
  const byId = ident ? all.filter(e => e.system?.identifier === ident && sameClass(e)) : [];
  const byName = all.filter(e => norm(e.name) === norm(item.name) && sameClass(e));
  let pool = byId.length ? byId : byName;
  let how = byId.length ? "identifier" : "name";
  // A 2024 species imported under its lineage's name ("High Elf"): the books call it "Elf (High Elf)" or "Elf, High",
  // or have "Elf" with the lineage as a choice in it.
  if ( item.type === "race" && !pool.some(e => e.rules === itemRules) ) {
    const want = words(item.name);
    const same = all.filter(e => e.rules === itemRules);
    const full = same.filter(e => want.every(w => words(e.name).includes(w)));
    const base = same.filter(e => norm(e.name) && ` ${norm(item.name)} `.includes(` ${norm(e.name)} `))
      .sort((a, b) => norm(b.name).length - norm(a.name).length);
    if ( full.length ) { pool = full; how = "name"; }
    else if ( base.length ) { pool = base.filter(e => norm(e.name) === norm(base[0].name)); how = `species (${base[0].name}, with ${item.name} as its lineage)`; }
  }
  if ( !pool.length ) return null;
  const order = setting("sourceOrder") ?? [];
  // The same book as the sheet's ("PHB 2024" is the porter's "PHB24"), then the porter's books before the SRD.
  const book = bookKey(item.system?.source?.book);
  const rank = e => (e.rules === itemRules ? 0 : 100) + (book && bookKey(e.book) !== book ? 20 : 0)
    + (e.pack.startsWith("dnd5e.") ? 10 : 0) + Math.min(order.indexOf(e.pack) >>> 0, 9);
  const best = [...pool].sort((a, b) => rank(a) - rank(b))[0];
  return { uuid: best.uuid, how };
}

/**
 * Whether the origin and class items are the books' own (recorded source, same advancements). A character imported
 * from D&D Beyond or made by hand isn't: its items carry their own advancement data, which level ups can't build on,
 * so conversion rebuilds it from the books instead, answering every choice from the sheet.
 */
async function isForeign(actor) {
  for ( const item of actor.items.filter(i => ORIGIN_TYPES.includes(i.type)) ) {
    const recorded = sourceOf(item);
    const doc = recorded ? await fromUuid(recorded).catch(() => null) : null;
    if ( !doc || doc.type !== item.type ) return true;
    const ids = Object.keys(item.advancement?.byId ?? {});
    if ( ids.some(id => !doc.advancement?.byId?.[id]) ) return true;
  }
  return false;
}

/** Advancement values -> draft choices, keyed as engine.choiceKey makes them (`<source>|<advancement id>|<level>`). */
export function choicesFromItems(actor) {
  const choices = {};
  for ( const item of actor.items ) {
    const advs = Object.values(item.advancement?.byId ?? {});
    if ( !advs.length ) continue;
    const src = sourceOf(item) ?? item.name;
    for ( const adv of advs ) {
      const v = adv.value ?? {};
      const cfg = adv.configuration ?? {};
      const at = Number(adv.level ?? adv.levels?.[0] ?? 0);
      const key = lvl => `${src}|${adv.id}|${lvl}`;
      switch ( adv.constructor.typeName ) {
        case "Trait": {
          const chosen = [...(v.chosen ?? [])];
          const grants = new Set(cfg.grants ?? []);
          const picks = chosen.filter(k => !grants.has(k));
          if ( picks.length ) choices[key(at)] = picks;
          break;
        }
        case "Size":
          if ( v.size && (cfg.sizes?.size ?? cfg.sizes?.length ?? 0) > 1 ) choices[key(at)] = v.size;
          break;
        case "Subclass":
          if ( v.uuid ) choices[key(at)] = v.uuid;
          break;
        case "ItemGrant":
          if ( v.ability && (cfg.spell?.ability?.size ?? cfg.spell?.ability?.length ?? 0) > 1 ) choices[`${src}|spell-ability`] = v.ability;
          break;
        case "ItemChoice": {
          for ( const [lvl, added] of Object.entries(v.added ?? {}) ) {
            const uuids = Object.values(added ?? {}).filter(Boolean);
            if ( uuids.length ) choices[key(Number(lvl))] = uuids;
          }
          if ( v.ability && (cfg.spell?.ability?.size ?? cfg.spell?.ability?.length ?? 0) > 1 ) choices[`${src}|spell-ability`] = v.ability;
          break;
        }
        case "AbilityScoreImprovement": {
          if ( !v.type ) break;   // a level not reached yet
          if ( v.type === "feat" ) {
            const uuid = Object.values(v.feat ?? {})[0];
            if ( uuid ) choices[key(at)] = { type: "feat", uuid };
          } else if ( cfg.points ) {
            const assignments = {};
            for ( const [a, n] of Object.entries(v.assignments ?? {}) ) {
              const extra = (Number(n) || 0) - (Number(cfg.fixed?.[a]) || 0);
              if ( extra > 0 ) assignments[a] = extra;
            }
            choices[key(at)] = { type: "asi", assignments };
          }
          break;
        }
      }
    }
  }
  return choices;
}

/** Every trait key an advancement put on the character (skills:arc, languages:orc, saves:dex...). */
function grantedTraits(actor) {
  const keys = new Set();
  for ( const item of actor.items ) {
    for ( const adv of Object.values(item.advancement?.byId ?? {}) ) {
      if ( adv.constructor.typeName === "Trait" ) for ( const k of adv.value?.chosen ?? [] ) keys.add(k);
    }
  }
  return keys;
}

/** 2024 starting languages (the builder's own step): what the character knows beyond Common and its advancements. */
function originLanguages(actor, rules) {
  if ( rules !== "2024" ) return null;
  const granted = new Set([...grantedTraits(actor)].filter(k => k.startsWith("languages:")).map(k => k.split(":").pop()));
  const standard = new Set(standardLanguages().map(o => o.value.slice(10)));
  const extra = [...(actor.system.traits?.languages?.value ?? [])].filter(l => l !== "common" && !granted.has(l) && standard.has(l));
  return extra.slice(0, 2).map(l => `languages:${l}`);
}

/** The system data a full rebuild starts from: this character with the base scores and without what advancements gave. */
function baselineOf(actor, base, langs) {
  const sys = actor.toObject().system;
  for ( const a of ABILITIES ) if ( sys.abilities?.[a] ) sys.abilities[a].value = base[a];
  clearSenses(sys, { only0: true });
  const Trait = dnd5e.documents.Trait;
  const strip = new Set([...grantedTraits(actor), ...(langs ?? []), ...(langs ? ["languages:common"] : [])]);
  for ( const key of strip ) {
    let path;
    try { path = Trait.changeKeyPath(key); } catch { continue; }
    if ( !path?.startsWith("system.") ) continue;
    path = path.slice(7);
    const cur = foundry.utils.getProperty(sys, path);
    if ( Array.isArray(cur) ) foundry.utils.setProperty(sys, path, cur.filter(v => v !== key.split(":").pop()));
    else if ( path.startsWith("tools.") ) delete sys.tools?.[path.split(".")[1]];
    else if ( typeof cur === "number" ) foundry.utils.setProperty(sys, path, 0);
  }
  return sys;
}

/** Scores before any ability score increase an advancement applied (species, background, class or feat). */
export function baseScores(actor) {
  const base = Object.fromEntries(ABILITIES.map(a => [a, actor.system.abilities[a]?.value ?? 10]));
  for ( const item of actor.items ) {
    for ( const adv of Object.values(item.advancement?.byId ?? {}) ) {
      if ( adv.constructor.typeName !== "AbilityScoreImprovement" || adv.value?.type === "feat" ) continue;
      for ( const [a, n] of Object.entries(adv.value?.assignments ?? {}) ) if ( a in base ) base[a] -= Number(n) || 0;
    }
  }
  return base;
}

/**
 * Convert the character. Returns { ok, notes[] }: notes name anything matched loosely or not found.
 * @param {object} [options]
 * @param {boolean} [options.quiet]  No notification (the caller reports).
 */
export async function convertCharacter(actor, { quiet = false } = {}) {
  if ( !needsConversion(actor) ) return { ok: false, notes: ["Already managed by the builder, or has no class."] };
  if ( !actor.isOwner ) return { ok: false, notes: ["You don't own this character."] };
  const notes = [];
  const classes = actor.items.filter(i => i.type === "class");
  // The class taken first (maximum hit points at its 1st level): the sheet's record, else D&D Beyond's flag.
  const original = (classes.some(c => c.id === actor.system.details.originalClass) && actor.system.details.originalClass)
    || classes.find(c => c.flags?.ddbimporter?.isStartingClass)?.id;
  classes.sort((a, b) => (b.id === original) - (a.id === original));
  const rules = classes[0]?.system?.source?.rules || (setting("allowedRules") === "2014" ? "2014" : "2024");

  await snapshot(actor, "Before converting to the builder");
  if ( await isForeign(actor) ) return rebuildFromSheet(actor, { rules, classes, quiet });

  // Record each origin item's book entry, so level ups, retraining and the draft agree on it.
  const found = new Map();
  const updates = [];
  for ( const item of actor.items.filter(i => ORIGIN_TYPES.includes(i.type)) ) {
    const src = await findSource(item, rules);
    if ( !src ) { notes.push(`${item.name}: not found in the books that are on; kept as it is.`); continue; }
    if ( src.how !== "source" ) notes.push(`${item.name}: matched to the book entry by ${src.how}.`);
    found.set(item.id, src.uuid);
    if ( sourceOf(item) !== src.uuid ) {
      updates.push({ _id: item.id, "_stats.compendiumSource": src.uuid, "flags.dnd5e.sourceId": src.uuid });
    }
  }
  if ( updates.length ) await actor.updateEmbeddedDocuments("Item", updates);

  const race = actor.items.find(i => i.type === "race");
  const background = actor.items.find(i => i.type === "background");
  const base = baseScores(actor);
  const choices = choicesFromItems(actor);
  const langs = originLanguages(actor, rules);
  if ( langs?.length ) choices[LANG_KEY] = langs;
  const draft = {
    v: 1, rules,
    species: race ? found.get(race.id) ?? null : null,
    background: background ? found.get(background.id) ?? null : null,
    classes: classes.filter(c => found.has(c.id)).map(c => ({ uuid: found.get(c.id), levels: c.system.levels })),
    choices,
    abilities: { method: "manual", scores: { ...base } }, base,
    hp: { method: setting("hpMethod") && setting("hpMethod") !== "choice" ? setting("hpMethod") : "avg" },
    details: { name: actor.name, img: actor.img },
    converted: true
  };

  const baseline = baselineOf(actor, base, langs);
  // The species' senses reach the sheet now too, not only at the next rebuild.
  const zeroSenses = Object.entries(actor._source.system.attributes?.senses?.ranges ?? {}).filter(([, v]) => v === 0);
  if ( zeroSenses.length ) await actor.update(Object.fromEntries(zeroSenses.map(([k]) => [`system.attributes.senses.ranges.${k}`, null])));

  await actor.update({ [`flags.${MODULE_ID}`]: {
    draft: JSON.stringify(draft), baseline, status: "applied",
    applied: { at: Date.now(), by: game.user.id, converted: true }
  } });
  const { syncAncestry } = await import("./engine.mjs");
  await syncAncestry(actor);
  const summary = [...classes.map(c => `${c.name} ${c.system.levels}`), race?.name, background?.name].filter(Boolean).join(", ");
  await log(actor, `Converted from the sheet to the builder (${summary}).${notes.length ? ` ${notes.join(" ")}` : ""}`);
  if ( !quiet ) {
    ui.notifications.info(`${actor.name} now uses the Character Builder.`);
    for ( const n of notes ) ui.notifications.warn(`${actor.name}: ${n}`);
  }
  return { ok: true, notes };
}

/* ---------- conversion by rebuilding: characters imported from D&D Beyond or made by hand ---------- */

/** Whether the sheet has a trait key ("skills:arc", "languages:standard:elvish", "tool:music:lute", "saves:dex"...). */
function sheetHas(sys, key, mode) {
  const parts = String(key).split(":");
  const last = parts.at(-1);
  const need = ["expertise", "forcedExpertise"].includes(mode) ? 2 : 1;
  const inSet = v => v instanceof Set ? v.has(last) : Array.isArray(v) ? v.includes(last) : false;
  switch ( parts[0] ) {
    case "skills": return (sys.skills?.[last]?.value ?? 0) >= need;
    case "tool": return (sys.tools?.[last]?.value ?? 0) >= need;
    case "saves": return !!sys.abilities?.[last]?.proficient;
    case "languages": return inSet(sys.traits?.languages?.value);
    case "armor": return inSet(sys.traits?.armorProf?.value);
    case "weapon": return inSet(mode === "mastery" ? sys.traits?.weaponProf?.mastery?.value : sys.traits?.weaponProf?.value);
    case "dr": case "di": case "dv": case "dm": case "ci": return inSet(sys.traits?.[parts[0]]?.value);
  }
  return false;
}
const traitId = (key, mode) => { const p = String(key).split(":"); return `${mode ?? ""}|${p[0]}:${p.at(-1)}`; };

/** The sheet's own item a builder question belongs to, and its advancements of the same kind at the same level. */
function sheetItemFor(sheet, c, doc) {
  const same = sheet.items.filter(i => i.type === c.itemType);
  if ( ["race", "background"].includes(c.itemType) ) return same[0] ?? null;
  const ident = doc?.system?.identifier;
  return same.find(i => ident && i.system?.identifier === ident) ?? same.find(i => norm(i.name) === norm(c.itemName))
    ?? (c.itemType === "subclass" && same.length === 1 ? same[0] : null);
}
function sheetAdvs(item, c, { anyLevel = false } = {}) {
  const advs = Object.values(item?.advancement?.byId ?? {}).filter(a => a.constructor.typeName === c.type
    && (anyLevel || Number(a.level ?? 0) === Number(c.level ?? 0)));
  const titled = advs.filter(a => norm(a.title) === norm(c.title));
  return titled.length ? titled : advs;
}
const nameOfRef = (sheet, localId, uuid) => sheet.items.get(localId)?.name ?? (uuid ? fromUuidSync(uuid)?.name : null) ?? null;

/** Answers the builder's questions from what the sheet has. */
function sheetAnswerer(sheet, notes) {
  const used = new Set();
  const spellNames = new Set(sheet.items.filter(i => i.type === "spell").map(i => norm(i.name)));
  const itemNames = new Set(sheet.items.filter(i => i.type !== "spell").map(i => norm(i.name)));
  const score = a => sheet.system.abilities[a]?.value ?? 0;
  return async (c) => {
    const doc = c.itemUuid ? await fromUuid(c.itemUuid).catch(() => null) : null;
    const item = sheetItemFor(sheet, c, doc);
    const advs = item ? sheetAdvs(item, c) : [];
    switch ( c.kind ) {
      case "trait": {
        const pref = new Set(advs.flatMap(a => [...(a.value?.chosen ?? [])]).map(k => traitId(k, c.mode)));
        const ok = v => !used.has(traitId(v, c.mode)) && sheetHas(sheet.system, v, c.mode);
        const values = c.options.map(o => o.value).filter(ok);
        const picks = [...values.filter(v => pref.has(traitId(v, c.mode))), ...values.filter(v => !pref.has(traitId(v, c.mode)))].slice(0, c.count);
        picks.forEach(v => used.add(traitId(v, c.mode)));
        return picks.length ? picks : undefined;
      }
      case "size":
        return c.options.some(o => o.value === sheet.system.traits.size) ? sheet.system.traits.size : undefined;
      case "open": {
        // A pick written into the sheet's names: "Draconic Ancestry (Red)", "Draconic Ancestry: Gold", "Red Dragonborn".
        const named = sheet.items.filter(i => i.type !== "spell" && !["weapon", "equipment", "consumable", "loot", "container", "tool"].includes(i.type))
          .map(i => ` ${norm(i.name.replace(/[():]/g, " "))} `);
        let hits = c.options.filter(o => named.some(n => n.includes(` ${norm(o.label)} `)));
        // A dragon not named anywhere: the one dragon of the sheet's resistance, if only one has it (not fire: brass, gold, red).
        if ( !hits.length && c.options.every(o => DRAGONS[norm(o.label)]) ) {
          const dr = sheet.system.traits?.dr?.value ?? new Set();
          const has = t => dr instanceof Set ? dr.has(t) : Array.isArray(dr) && dr.includes(t);
          const fits = c.options.filter(o => has(DRAGONS[norm(o.label)].type));
          if ( fits.length === 1 ) hits = fits;
          else if ( fits.length ) notes?.push(`${c.title}: the sheet's resistance fits ${fits.map(o => o.label).join(", ")}; pick the dragon in the builder.`);
        }
        return hits.length ? (c.count > 1 ? hits.slice(0, c.count).map(o => o.value) : hits[0].value) : undefined;
      }
      case "subclass": {
        const sub = sheet.items.find(i => i.type === "subclass" && (!c.classIdentifier || !i.system.classIdentifier || i.system.classIdentifier === c.classIdentifier));
        if ( !sub ) return undefined;
        return (c.options.find(o => norm(o.label) === norm(sub.name)) ?? c.options.find(o => norm(o.label).includes(norm(sub.name)) || norm(sub.name).includes(norm(o.label))))?.value;
      }
      case "items": {
        const names = c.isSpell ? spellNames : itemNames;
        const pref = new Set(advs.flatMap(a => Object.values(a.value?.added ?? {}).flatMap(added => Object.entries(added ?? {})
          .map(([id, uuid]) => norm(nameOfRef(sheet, id, uuid))))).filter(Boolean));
        const free = o => !used.has(`item|${norm(o.label)}`);
        let picks = c.options.filter(o => free(o) && (pref.has(norm(o.label)) || names.has(norm(o.label))));
        // A short list of named options (a species lineage, a fighting style) may be worded differently on the sheet:
        // "High Elf" for the book's "High Elf Lineage", or the other way round.
        if ( !picks.length && !c.isSpell && c.options.length <= 12 ) {
          const sheetList = [...names].map(n => ` ${n} `);
          picks = c.options.filter(o => free(o) && norm(o.label).length >= 4 && sheetList.some(n => n.includes(` ${norm(o.label)} `)
            || ` ${norm(o.label)} `.includes(n)));
        }
        picks = picks.slice(0, c.count);
        picks.forEach(o => used.add(`item|${norm(o.label)}`));
        return picks.length ? picks.map(o => o.value) : undefined;
      }
      case "ability": {
        const all = item ? sheetAdvs(item, c, { anyLevel: true }) : [];
        const fromSheet = [...all, ...Object.values(item?.advancement?.byId ?? {})].map(a => a.value?.ability).find(v => c.options.some(o => o.value === v));
        return fromSheet ?? c.options.map(o => o.value).sort((a, b) => score(b) - score(a))[0];
      }
      case "asi": {
        for ( const a of advs ) {
          const v = a.value ?? {};
          if ( v.type === "feat" ) {
            const [id, uuid] = Object.entries(v.feat ?? {})[0] ?? [];
            const name = norm(nameOfRef(sheet, id, uuid));
            const f = (c.feats ?? []).find(x => norm(x.label) === name);
            if ( f ) return { type: "feat", uuid: f.value };
          }
          const assignments = Object.fromEntries(Object.entries(v.assignments ?? {}).filter(([, n]) => Number(n) > 0).map(([k, n]) => [k, Number(n)]));
          if ( !Object.keys(assignments).length ) continue;
          // D&D Beyond can record fewer points than the increase gives (+1/+1 of a 2024 background's 3). The rest goes
          // to the recorded abilities, highest score first; the sheet's totals don't change either way.
          let left = (c.points ?? 0) - Object.values(assignments).reduce((s, n) => s + n, 0);
          if ( left > 0 ) {
            const allowed = c.abilities ?? ABILITIES;
            const order = [...Object.keys(assignments), ...allowed.filter(a => !(a in assignments))].filter(a => allowed.includes(a))
              .sort((x, y) => ((y in assignments) - (x in assignments)) || score(y) - score(x));
            const gave = [];
            for ( const ab of order ) {
              while ( left > 0 && (assignments[ab] ?? 0) < (c.cap ?? 2) ) { assignments[ab] = (assignments[ab] ?? 0) + 1; left--; gave.push(ab.toUpperCase()); }
            }
            notes?.push(`${c.title} (${c.itemName}): the sheet recorded ${Object.entries(v.assignments).filter(([, n]) => n).map(([k, n]) => `+${n} ${k.toUpperCase()}`).join(", ")}; `
              + `the remaining point went to ${gave.join(", ")}. Ability scores are unchanged. Change it on the Retrain tab if it was spent elsewhere.`);
          }
          return { type: "asi", assignments };
        }
        return undefined;
      }
    }
    return undefined;
  };
}

const RESIST = ["dr", "di", "dv", "ci"];

/**
 * Empty the character's own sense ranges (`only0`: just the zeros). dnd5e fills an empty one from the species
 * (a dragonborn's 60 ft darkvision) but never one that is set, and D&D Beyond writes 0 for "none".
 */
function clearSenses(sys, { only0 = false } = {}) {
  const ranges = sys.attributes?.senses?.ranges;
  if ( !ranges ) return;
  for ( const k of Object.keys(ranges) ) if ( !only0 || !ranges[k] ) ranges[k] = null;
}

/** The sheet with every proficiency and language cleared: what the books give back comes from the rebuild. */
function bareBaseline(actor) {
  const sys = actor.toObject().system;
  for ( const s of Object.values(sys.skills ?? {}) ) s.value = 0;
  for ( const a of Object.values(sys.abilities ?? {}) ) a.proficient = 0;
  const t = sys.traits ?? {};
  if ( t.languages ) t.languages.value = [];
  if ( t.armorProf ) t.armorProf.value = [];
  if ( t.weaponProf ) { t.weaponProf.value = []; if ( t.weaponProf.mastery ) t.weaponProf.mastery.value = []; }
  // Resistances and immunities too: dnd5e doesn't offer one the character already has (a dragonborn's resistance pick).
  for ( const k of RESIST ) if ( t[k] ) t[k].value = [];
  // Senses too: dnd5e gives the species' darkvision only to a character with none set, and D&D Beyond sets 0.
  clearSenses(sys);
  sys.tools = {};
  // The rebuilt class is the original one (3 skills and its saves, not a multiclass's 1 skill).
  if ( sys.details ) { sys.details.originalClass = ""; sys.details.race = null; sys.details.background = null; }
  return sys;
}

/** Put back on the baseline what the sheet has and the rebuild doesn't give (a proficiency from a source outside the books). */
function keepExtras(baseline, sheet, built) {
  const kept = [];
  const S = sheet.system, B = built.system;
  for ( const [k, s] of Object.entries(S.skills ?? {}) ) {
    if ( (s.value ?? 0) > (B.skills?.[k]?.value ?? 0) ) { baseline.skills[k].value = s.value; kept.push(CONFIG.DND5E.skills[k]?.label ?? k); }
  }
  for ( const [k, a] of Object.entries(S.abilities ?? {}) ) {
    if ( a.proficient && !B.abilities?.[k]?.proficient ) { baseline.abilities[k].proficient = a.proficient; kept.push(`${k.toUpperCase()} saves`); }
  }
  for ( const [k, tool] of Object.entries(S.tools ?? {}) ) {
    if ( (tool.value ?? 0) > (B.tools?.[k]?.value ?? 0) ) { baseline.tools[k] = foundry.utils.deepClone(sheet.toObject().system.tools[k]); kept.push(k); }
  }
  // A sense longer than the rebuild gives (a feat's or a gift's darkvision): the sheet's range stays.
  for ( const [k, v] of Object.entries(S.attributes?.senses?.ranges ?? {}) ) {
    if ( (v ?? 0) > (B.attributes?.senses?.ranges?.[k] ?? 0) && baseline.attributes?.senses?.ranges ) {
      baseline.attributes.senses.ranges[k] = v;
      kept.push(`${CONFIG.DND5E.senses[k]?.label ?? k} ${v} ft`);
    }
  }
  for ( const path of ["languages", "armorProf", "weaponProf", ...RESIST] ) {
    const have = new Set(B.traits?.[path]?.value ?? []);
    for ( const v of S.traits?.[path]?.value ?? [] ) {
      if ( have.has(v) ) continue;
      baseline.traits[path].value = [...new Set([...(baseline.traits[path].value ?? []), v])];
      kept.push(v);
    }
  }
  return kept;
}

/** What differs between the sheet before and after: scores, proficiencies, languages, HP, features. */
function differences(sheet, actor) {
  const out = [];
  const S = sheet.system, A = actor.system;
  for ( const a of ABILITIES ) if ( S.abilities[a].value !== A.abilities[a].value ) out.push(`${a.toUpperCase()} ${S.abilities[a].value} → ${A.abilities[a].value}`);
  for ( const [k, s] of Object.entries(S.skills) ) if ( (s.value ?? 0) !== (A.skills[k]?.value ?? 0) ) out.push(`${CONFIG.DND5E.skills[k]?.label ?? k} ${s.value} → ${A.skills[k]?.value ?? 0}`);
  const setDiff = (label, x, y) => {
    const a = new Set(x ?? []), b = new Set(y ?? []);
    const lost = [...a].filter(v => !b.has(v)), gained = [...b].filter(v => !a.has(v));
    if ( lost.length ) out.push(`${label} lost: ${lost.join(", ")}`);
    if ( gained.length ) out.push(`${label} gained: ${gained.join(", ")}`);
  };
  setDiff("Languages", S.traits.languages.value, A.traits.languages.value);
  setDiff("Tools", Object.keys(S.tools ?? {}), Object.keys(A.tools ?? {}));
  setDiff("Saves", ABILITIES.filter(a => S.abilities[a].proficient), ABILITIES.filter(a => A.abilities[a].proficient));
  if ( S.attributes.hp.max !== A.attributes.hp.max ) out.push(`HP max ${S.attributes.hp.max} → ${A.attributes.hp.max}`);
  const feats = x => x.items.filter(i => ["feat", "spell"].includes(i.type)).map(i => `${i.type === "spell" ? "spell " : ""}${i.name}`);
  setDiff("Features", feats(sheet), feats(actor));
  return out;
}

async function rebuildFromSheet(actor, { rules, classes, quiet }) {
  const notes = [];
  const sheet = actor.clone({}, { keepId: true });   // the character as it was, in memory
  const { CharacterBuilder } = await import("./builder.mjs");
  const { casters, spellIndex, byRules } = await import("./spells.mjs");
  const { isManaged } = await import("./engine.mjs");

  // The books' version of each origin and class item.
  const found = new Map(), missing = [];
  for ( const item of sheet.items.filter(i => ORIGIN_TYPES.includes(i.type)) ) {
    const src = await findSource(item, rules);
    if ( !src ) { missing.push(item); notes.push(`${item.name}: not in the books that are on, kept as it is.`); continue; }
    if ( src.how !== "source" ) notes.push(`${item.name}: matched to the book's ${src.how === "identifier" || src.how === "name" ? `entry by ${src.how}` : src.how}.`);
    found.set(item.id, src.uuid);
  }
  const race = sheet.items.find(i => i.type === "race"), background = sheet.items.find(i => i.type === "background");
  const want = Object.fromEntries(ABILITIES.map(a => [a, sheet.system.abilities[a]?.value ?? 10]));
  const draft = {
    v: 1, rules,
    species: race ? found.get(race.id) ?? null : null,
    background: background ? found.get(background.id) ?? null : null,
    classes: classes.filter(c => found.has(c.id)).map(c => ({ uuid: found.get(c.id), levels: c.system.levels })),
    choices: {}, abilities: { method: "manual", scores: { ...want } }, base: { ...want },
    hp: { method: "avg" }, details: { name: actor.name, img: actor.img }, converted: true
  };

  // Start from the sheet without proficiencies, answer every question from the sheet, then keep anything extra.
  const baseline = bareBaseline(actor);
  await actor.setFlag(MODULE_ID, "baseline", baseline);
  const app = new CharacterBuilder({ actor, id: `character-builder-convert-${actor.id}` });
  let r = await app.answerFromSheet(draft, sheetAnswerer(sheet, notes));
  if ( !r.actor ) throw new Error(r.errors.join("; ") || "The rebuild failed.");

  // The sheet's own copies of feats the rebuild gives (Tough taken on D&D Beyond and the Farmer background's Tough)
  // go before scores and hit points are worked out: while both are on, Tough's +2 a level counts twice.
  const own = i => i.type === "feat" && !isManaged(i) && !i.flags?.[MODULE_ID]?.managed;
  const rebuilt = new Set(r.actor.items.filter(i => i.type === "feat" && !own(i)).map(i => norm(i.name)));
  const twice = actor.items.filter(i => own(i) && rebuilt.has(norm(i.name))).map(i => i.id);
  if ( twice.length ) {
    await actor.deleteEmbeddedDocuments("Item", twice);
    r = await app.refreshPreview();
  }

  // Base scores: the sheet's scores less every increase the rebuild applies (twice, for increases capped at 20).
  for ( let n = 0; n < 3; n++ ) {
    const got = Object.fromEntries(ABILITIES.map(a => [a, r.actor.system.abilities[a].value]));
    if ( ABILITIES.every(a => got[a] === want[a]) ) break;
    const scores = Object.fromEntries(ABILITIES.map(a => [a, app.draft.abilities.scores[a] + want[a] - got[a]]));
    app.draft.abilities = { method: "manual", scores };
    r = await app.refreshPreview();
  }

  // HP: the sheet's maximum. D&D Beyond records one total, split evenly over the levels, not each roll, so the rolls
  // are worked out: every level but the first class's 1st takes one (a multiclass's 1st level included), starting
  // from the average and moved a point at a time, within the die, until the rebuilt maximum is the sheet's.
  const wantHp = sheet.system.attributes.hp.max;
  if ( r.actor.system.attributes.hp.max !== wantHp ) {
    const built = r.actor;
    const original = built.system.details.originalClass;
    // The sheet's own value for a level where it has one (a sheet made by hand records each roll), else the average.
    const sheetRoll = (ident, lvl) => Number(Object.values(sheet.items.find(i => i.type === "class" && i.system.identifier === ident)
      ?.advancement?.byId ?? {}).find(a => a.constructor.typeName === "HitPoints")?.value?.[lvl]);
    const slots = [];
    for ( const cls of built.items.filter(i => i.type === "class") ) {
      const die = Number(String(cls.system.hd?.denomination ?? "d8").replace("d", "")) || 8;
      for ( let lvl = 1; lvl <= cls.system.levels; lvl++ ) {
        if ( lvl === 1 && cls.id === original ) continue;
        const own = sheetRoll(cls.system.identifier, lvl);
        slots.push({ key: `${cls.system.identifier}-${lvl}`, die, v: own >= 1 && own <= die ? own : Math.floor(die / 2) + 1 });
      }
    }
    const method = app.draft.hp?.method ?? "avg";
    const fixed = () => Object.fromEntries(slots.map(s => [s.key, s.v]));
    app.draft.hp = { method, fixed: fixed() };
    r = await app.refreshPreview();
    let delta = wantHp - r.actor.system.attributes.hp.max;
    for ( let moved = true; delta && moved; ) {
      moved = false;
      for ( const s of slots ) {
        if ( !delta ) break;
        const step = Math.sign(delta);
        if ( s.v + step < 1 || s.v + step > s.die ) continue;
        s.v += step; delta -= step; moved = true;
      }
    }
    app.draft.hp = { method, fixed: fixed() };
    r = await app.refreshPreview();
    if ( r.actor.system.attributes.hp.max !== wantHp )
      notes.push(`HP: the sheet's maximum (${wantHp}) can't be reached with the hit dice; the rebuild has ${r.actor.system.attributes.hp.max}.`);
  }

  // Spells the classes chose (not the ones a feature grants).
  const idx = new Map(byRules(await spellIndex(), rules).map(s => [norm(s.name), s]));
  // (The preview still holds the sheet's own spells: only those the rebuilt features add count as granted.)
  const granted = new Set(r.actor.items.filter(i => i.type === "spell" && (i.flags?.dnd5e?.advancementOrigin || i.flags?.[MODULE_ID]?.managed))
    .map(i => norm(i.name)));
  const casterList = casters(r.actor, rules);
  const spells = {}, unmatched = [], replaced = [];
  for ( const c of casterList ) {
    const sub = r.actor.classes?.[c.identifier]?.subclass?.identifier;
    const srcs = new Set([`class:${c.identifier}`, ...(sub ? [`subclass:${sub}`] : [])]);
    const mine = sheet.items.filter(i => i.type === "spell" && !granted.has(norm(i.name))
      && (srcs.has(i.system.sourceItem) || (!i.system.sourceItem && casterList.length === 1)));
    const picks = { cantrips: [], spells: [] };
    for ( const sp of mine ) {
      const e = idx.get(norm(sp.name));
      if ( !e ) { unmatched.push(sp.name); continue; }
      replaced.push(sp.id);
      const list = e.level === 0 ? picks.cantrips : picks.spells;
      if ( !list.includes(e.uuid) ) list.push(e.uuid);
    }
    if ( c.spellbook != null ) picks.prepared = mine.filter(sp => sp.system.prepared === 1).map(sp => idx.get(norm(sp.name))?.uuid).filter(Boolean);
    spells[c.key] = picks;
  }
  app.draft.spells = spells;
  // The sheet's copies go now: while they're on the character the builder reads them as already granted and drops the picks.
  // The build adds the books' copies back.
  if ( replaced.length ) await actor.deleteEmbeddedDocuments("Item", replaced.filter(id => actor.items.has(id)));
  if ( unmatched.length ) notes.push(`Spells not in the books that are on, kept as they are: ${unmatched.join(", ")}.`);

  // Proficiencies from outside the rebuild stay.
  r = await app.refreshPreview();
  const kept = keepExtras(baseline, sheet, r.actor);
  if ( kept.length ) notes.push(`Kept from the sheet (no book source gives them): ${kept.join(", ")}.`);
  await actor.setFlag(MODULE_ID, "baseline", baseline);
  r = await app.refreshPreview();
  const open = r.choices.filter(c => (c.kind === "asi" ? !c.done : c.kind !== "unsupported" && c.count > 0 && (c.picked?.length ?? 0) < c.count));
  if ( open.length ) notes.push(`Still to choose in the builder: ${open.map(c => `${c.title} (${c.itemName})`).join("; ")}.`);

  // Rebuild for real.
  await app.applyBuild({ equipment: false });

  // Items outside the books stay, with what they granted.
  if ( missing.length ) {
    const ids = new Set(missing.map(i => i.id));
    const keep = sheet.items.filter(i => ids.has(i.id) || ids.has(String(i.flags?.dnd5e?.advancementOrigin ?? "").split(".")[0]))
      .filter(i => !actor.items.has(i.id)).map(i => i.toObject());
    if ( keep.length ) await actor.createEmbeddedDocuments("Item", keep, { keepId: true });
    for ( const m of missing.filter(i => ["race", "background"].includes(i.type)) ) await actor.update({ [`system.details.${m.type}`]: m.id });
  }
  // The sheet's own copies of what the books now give (an origin feat, its spells) go, so nothing is listed twice.
  const managedNames = new Set(actor.items.filter(i => isManaged(i) || i.flags?.[MODULE_ID]?.managed).map(i => `${i.type}|${norm(i.name)}`));
  const dupes = actor.items.filter(i => ["feat", "spell"].includes(i.type) && !isManaged(i) && !i.flags?.[MODULE_ID]?.managed
    && managedNames.has(`${i.type}|${norm(i.name)}`)).map(i => i.id);
  if ( dupes.length ) await actor.deleteEmbeddedDocuments("Item", dupes);
  await actor.update({ "system.attributes.hp.value": Math.min(sheet.system.attributes.hp.value, actor.system.attributes.hp.max) });

  const diff = differences(sheet, actor);
  if ( diff.length ) notes.push(`Changed by the rebuild: ${diff.join("; ")}.`);
  await actor.update({ [`flags.${MODULE_ID}`]: { status: "applied", applied: { at: Date.now(), by: game.user.id, converted: true, rebuilt: true } } });
  const summary = [...classes.map(c => `${c.name} ${c.system.levels}`), race?.name, background?.name].filter(Boolean).join(", ");
  await log(actor, `Converted to the builder, rebuilt from the books (${summary}).${notes.length ? ` ${notes.join(" ")}` : ""}`);
  if ( !quiet ) {
    ui.notifications.info(`${actor.name} now uses the Character Builder.`);
    for ( const n of notes ) ui.notifications.warn(`${actor.name}: ${n}`, { permanent: n.startsWith("Changed") || n.startsWith("Still") });
  }
  return { ok: true, notes, rebuilt: true };
}
