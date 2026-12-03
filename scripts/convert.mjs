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

const ORIGIN_TYPES = ["class", "subclass", "race", "background"];

/** A character with real class items that the builder doesn't manage yet. */
export function needsConversion(actor) {
  return actor?.type === "character" && !actor.getFlag(MODULE_ID, "applied") && actor.items.some(i => i.type === "class");
}

const sourceOf = item => item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? null;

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
  const byName = all.filter(e => e.name.toLowerCase() === item.name.toLowerCase() && sameClass(e));
  const pool = byId.length ? byId : byName;
  if ( !pool.length ) return null;
  const order = setting("sourceOrder") ?? [];
  const rank = e => (e.rules === itemRules ? 0 : 100) + (e.pack.startsWith("dnd5e.") ? 10 : 0) + Math.min(order.indexOf(e.pack) >>> 0, 9);
  const best = [...pool].sort((a, b) => rank(a) - rank(b))[0];
  return { uuid: best.uuid, how: byId.length ? "identifier" : "name" };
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
  const original = actor.system.details.originalClass;
  classes.sort((a, b) => (b.id === original) - (a.id === original));
  const rules = classes[0]?.system?.source?.rules || (setting("allowedRules") === "2014" ? "2014" : "2024");

  await snapshot(actor, "Before converting to the builder");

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

  await actor.update({ [`flags.${MODULE_ID}`]: {
    draft: JSON.stringify(draft), baseline, status: "applied",
    applied: { at: Date.now(), by: game.user.id, converted: true }
  } });
  const summary = [...classes.map(c => `${c.name} ${c.system.levels}`), race?.name, background?.name].filter(Boolean).join(", ");
  await log(actor, `Converted from the sheet to the builder (${summary}).${notes.length ? ` ${notes.join(" ")}` : ""}`);
  if ( !quiet ) {
    ui.notifications.info(`${actor.name} now uses the Character Builder.`);
    for ( const n of notes ) ui.notifications.warn(`${actor.name}: ${n}`);
  }
  return { ok: true, notes };
}
