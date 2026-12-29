// Headless driver for dnd5e's AdvancementManager.
//
// The builder never shows dnd5e's step-by-step dialogs. Instead it replays the draft through the
// system's own advancement code: every step asks the draft for its data, and every step that needs a
// player decision is recorded as a "choice" the builder window renders inline.
//
//   preview(actor, draft) -> runs on an in-memory copy, returns { actor, choices, errors }
//   apply(actor, draft)   -> resets the builder-managed parts of the real actor and runs it for real

import { MODULE_ID } from "./util.mjs";

const AdvancementManager = () => dnd5e.applications.advancement.AdvancementManager;

/** Item types the builder owns on a character (plus anything they granted through advancement). */
const MANAGED_TYPES = new Set(["race", "background", "class", "subclass"]);

/* -------------------------------------------- */
/*  Item data                                    */
/* -------------------------------------------- */

const docCache = new Map();
export async function loadItem(uuid) {
  if ( !uuid ) return null;
  if ( !docCache.has(uuid) ) docCache.set(uuid, fromUuid(uuid));
  return docCache.get(uuid);
}
export function clearDocCache() { docCache.clear(); traitCache.clear(); }

/**
 * dnd5e's Trait advancement rebuilds every trait's option list once per key the actor could still pick (hundreds of
 * languages, tools and weapons): about 300 ms a call, and a Trait step asks twice, on every change to the build.
 * The answers depend only on the advancement's configuration, what it has already chosen and the actor's
 * proficiencies, so they are kept by exactly those and reused while nothing upstream of the step changes.
 */
const traitCache = new Map();
const TRAIT_CACHE_MAX = 400;
function traitCached(adv, method, args, keyArgs = args) {
  const T = dnd5e.documents.Trait;
  const src = adv.actor?._source ?? {};
  const actorTraits = Object.keys(CONFIG.DND5E.traits).map(t => foundry.utils.getProperty(src, T.actorKeyPath(t)) ?? null);
  const key = JSON.stringify([method, keyArgs, adv.configuration, [...(adv.value?.chosen ?? [])].sort(), actorTraits]);
  let hit = traitCache.get(key);
  if ( !hit ) {
    hit = adv[method](...args);
    hit.catch(() => traitCache.delete(key));
    if ( traitCache.size >= TRAIT_CACHE_MAX ) traitCache.delete(traitCache.keys().next().value);
    traitCache.set(key, hit);
  }
  return hit;
}

async function itemData(uuid, changes = {}) {
  const doc = await loadItem(uuid);
  if ( !doc ) throw new Error(`Missing item ${uuid}`);
  const data = doc.toObject();
  delete data._id;
  data._stats = { ...(data._stats ?? {}), compendiumSource: uuid };
  foundry.utils.setProperty(data, "flags.dnd5e.sourceId", uuid);
  foundry.utils.setProperty(data, `flags.${MODULE_ID}.managed`, true);
  return foundry.utils.mergeObject(data, changes);
}

/**
 * Adjust an origin before it runs, per the GM's options:
 *  - a species from the other rule set drops its ability score increases (2024 characters get theirs from the background);
 *  - flexible increases: background (2024) and species (2014) increases may go to any abilities, same total.
 */
function adjustOrigin(data, draft, ctx) {
  if ( !["race", "background"].includes(data.type) ) return data;
  const rules = data.system?.source?.rules || draft.rules;
  const advs = Object.entries(data.system?.advancement ?? {});
  for ( const [id, a] of advs ) {
    if ( a.type !== "AbilityScoreImprovement" ) continue;
    if ( data.type === "race" && rules !== draft.rules ) { delete data.system.advancement[id]; continue; }
    if ( !ctx.flexibleAsi ) continue;
    const c = a.configuration ?? {};
    const fixed = Object.values(c.fixed ?? {}).filter(v => v);
    const points = (c.points ?? 0) + fixed.reduce((s, v) => s + v, 0);
    if ( !points ) continue;
    a.configuration = { ...c, points, cap: Math.max(c.cap ?? 1, ...fixed, 1), fixed: Object.fromEntries(Object.keys(c.fixed ?? {}).map(k => [k, 0])), locked: [] };
  }
  if ( Array.isArray(data.system?.advancement) ) data.system.advancement = data.system.advancement.filter(Boolean);
  return data;
}

/* -------------------------------------------- */
/*  Choice descriptors                           */
/* -------------------------------------------- */

/** Stable key for one advancement at one level on one source item. */
export function choiceKey(flow) {
  const item = flow.item;
  const src = item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? item.name;
  return `${src}|${flow.advancement.id}|${flow.level}`;
}

function tabFor(item) {
  if ( item.type === "race" ) return "species";
  if ( item.type === "background" ) return "background";
  if ( (item.type === "class") || (item.type === "subclass") ) return "class";
  // A granted item (an origin feat, a feat taken at an ASI...): the tab of the item that granted it.
  const origin = item.flags?.dnd5e?.advancementRoot ?? item.flags?.dnd5e?.advancementOrigin ?? "";
  const parent = item.actor?.items.get(origin.split(".")[0]);
  if ( parent && parent !== item ) return tabFor(parent);
  return "class";
}

/**
 * Build the data one step should apply, and describe the decision it represents.
 * Returns { data, choice } where choice is null for steps that need no player input.
 */
async function resolveStep(flow, draft, ctx) {
  const adv = flow.advancement;
  const level = flow.level;
  const key = choiceKey(flow);
  let picked = draft.choices?.[key];
  let classIdentifier = flow.item.type === "class" ? flow.item.identifier : flow.item.type === "subclass" ? flow.item.system.classIdentifier : null;
  // Items granted mid-run (a feat taken at an ASI) run their own steps at level 0: show them at the class level that granted them.
  let shownLevel = level;
  const tab = tabFor(flow.item);
  if ( !["class", "subclass", "race", "background"].includes(flow.item.type) && (tab === "class") && ctx.currentClass ) {
    if ( !level ) shownLevel = ctx.currentClass.level;
    classIdentifier ??= ctx.currentClass.identifier;
  }
  const base = { key, tab, level: shownLevel, itemName: flow.item.name, itemType: flow.item.type, classIdentifier,
    itemUuid: flow.item._stats?.compendiumSource ?? null, title: adv.title || adv.constructor.metadata?.title || adv.constructor.typeName,
    type: adv.constructor.typeName, hint: adv.hint || "" };

  switch ( adv.constructor.typeName ) {
    case "HitPoints": {
      const isFirst = (level === 1) && flow.item.isOriginalClass;
      const method = draft.hp?.method ?? "avg";
      let value = "avg";
      // Levels a conversion fixed to match the sheet's maximum, whatever the method for levels to come.
      const fixed = draft.hp?.fixed?.[`${flow.item.identifier}-${level}`];
      if ( isFirst ) value = "max";
      else if ( Number.isFinite(fixed) ) value = fixed;
      else if ( method === "max" ) value = adv.hitDieValue;
      else if ( (method === "roll") || (method === "rollhalf") ) value = draft.hp?.rolls?.[`${flow.item.identifier}-${level}`] ?? "avg";
      return { data: { [level]: value }, choice: null, info: { kind: "hp", level, value, die: adv.hitDieValue, classIdentifier: flow.item.identifier } };
    }

    case "ScaleValue":
      return { data: {}, choice: null };

    case "Size": {
      const sizes = Array.from(adv.configuration.sizes ?? []);
      const size = sizes.includes(picked) ? picked : sizes[0] ?? "med";
      const choice = sizes.length > 1 ? { ...base, kind: "size", count: 1, picked: picked ? [picked] : [],
        options: sizes.map(s => ({ value: s, label: CONFIG.DND5E.actorSizes[s]?.label ?? s })) } : null;
      return { data: { size }, choice };
    }

    case "Trait": {
      // Grants plus any choices that only have one option are applied automatically.
      const auto = await traitCached(adv, "automaticApplicationValue", [level, { initial: true }]);
      const chosen = new Set(auto?.chosen ?? []);
      const choiceCount = (adv.configuration.choices ?? []).reduce((n, c) => n + (c.count ?? 0), 0);
      // Grants only (saving throws, armor...): nothing to choose, so the list of options isn't built at all.
      if ( !choiceCount ) return { data: { chosen: [...chosen] }, choice: null };
      const avail = await traitCached(adv, "availableChoices", [new Set(chosen)], [[...chosen].sort()]);
      if ( !avail ) return { data: { chosen: [...chosen] }, choice: null };
      let options = flattenChoices(avail.choices);
      // A dragonborn's resistance is its dragon's damage type: once the dragon is picked, that answers this too.
      const dragon = flow.item.type === "race" && options.length && options.every(o => o.value.startsWith("dr:")) ? pickedDragon(draft) : null;
      if ( dragon && options.some(o => o.value === `dr:${dragon.type}`) ) {
        options = options.filter(o => o.value === `dr:${dragon.type}`);
        picked = [`dr:${dragon.type}`];
        base.hint = `Set by your dragon (${dragon.name}).`;
      }
      // Fewer options left than picks (the character already has some of a feature's fixed proficiencies): take them all.
      // With several lists, what's left on one list can't stand in for another, so only the number of picks is capped.
      const count = Math.min(choiceCount, options.length);
      if ( !options.length || ((adv.configuration.choices.length === 1) && (options.length <= choiceCount) && !dragon) ) {
        options.forEach(o => chosen.add(o.value));
        return { data: { chosen: [...chosen] }, choice: null };
      }
      const allowed = new Set(options.map(o => o.value));
      const picks = (picked ?? []).filter(v => allowed.has(v)).slice(0, count);
      picks.forEach(p => chosen.add(p));
      return { data: { chosen: [...chosen] },
        choice: { ...base, kind: "trait", mode: adv.configuration.mode, count, picked: picks, options,
          grants: [...(auto?.chosen ?? [])].map(k => ({ value: k, label: dnd5e.documents.Trait.keyLabel(k) ?? k })) } };
    }

    case "ItemGrant": {
      const items = adv.configuration.items ?? [];
      const selected = items.filter(i => !adv.configuration.optional || !i.optional).map(i => i.uuid);
      const abilities = Array.from(adv.configuration.spell?.ability ?? []);
      // One spellcasting-ability decision per source item (e.g. a lineage's level 1, 3 and 5 spells).
      const abilityKey = `${key.split("|")[0]}|spell-ability`;
      const abilityPick = draft.choices?.[abilityKey] ?? picked;
      const ability = abilities.includes(abilityPick) ? abilityPick : abilities[0];
      // Swappable origin spells (GM option): the player may trade a granted spell for another of the same level.
      const swappable = ctx.swapOriginSpells && ["species", "background"].includes(base.tab);
      const swapFor = u => swappable ? draft.swaps?.[`${key}|${u}`] : null;
      const finalSelected = selected.map(u => swapFor(u) || u);
      const docs = await Promise.all(items.map(i => loadItem(swapFor(i.uuid) || i.uuid)));
      const originals = await Promise.all(items.map(i => loadItem(i.uuid)));
      const grantInfo = { kind: "grant", key, tab: base.tab, level: base.level, title: base.title, itemName: base.itemName, classIdentifier,
        items: docs.map((d, n) => d && ({ uuid: d.uuid, name: d.name, img: d.img, type: d.type,
          ...(swappable && d.type === "spell" ? { swapKey: `${key}|${items[n].uuid}`, original: originals[n]?.name, originalUuid: items[n].uuid,
            swapped: !!swapFor(items[n].uuid), spellLevel: originals[n]?.system?.level ?? 0 } : {}) })).filter(Boolean) };
      const choice = abilities.length > 1 && !ctx.choices.has(abilityKey) ? { ...base, key: abilityKey, kind: "ability", count: 1,
        picked: abilities.includes(abilityPick) ? [abilityPick] : [], title: `${base.title}: spellcasting ability`,
        options: abilities.map(a => ({ value: a, label: CONFIG.DND5E.abilities[a]?.label ?? a })), items: grantInfo.items } : null;
      return { data: { selected: finalSelected, ability }, choice, info: grantInfo };
    }

    case "ItemChoice": {
      const cfg = adv.configuration;
      const count = cfg.choices?.[level]?.count ?? 0;
      if ( !count ) return { data: { selected: [] }, choice: null };
      const pool = (cfg.pool ?? []).map(p => p.uuid);
      // Items already on the actor from this advancement at other levels can't be picked twice.
      const taken = new Set(Object.entries(adv.value?.added ?? {}).filter(([l]) => Number(l) !== level)
        .flatMap(([, v]) => Object.values(v)));
      let options;
      if ( !pool.length && (cfg.type === "spell") && ctx.spellIndex ) {
        // No fixed pool: every spell matching the restriction (e.g. Magic Initiate: level 1 cleric, druid or wizard spells).
        const r = cfg.restriction ?? {};
        const lists = [...(r.list ?? [])].map(x => x.split(":").pop());
        // Level: "" any, "3" exactly, "1-2" a range, "available" any level the character has spell slots for.
        const slotMax = () => {
          // The class's highest spell level at the level of this pick (a Savant's level 5 pick: level 3 spells).
          const cls = classIdentifier ? adv.actor?.classes?.[classIdentifier] : null;
          const prog = cls?.spellcasting?.progression ?? cls?.system?.spellcasting?.progression;
          const L = level || cls?.system?.levels || 1;
          const byProg = { full: Math.min(9, Math.ceil(L / 2)), pact: Math.min(5, Math.ceil(L / 2)),
            half: L >= 17 ? 5 : L >= 13 ? 4 : L >= 9 ? 3 : L >= 5 ? 2 : 1, third: L >= 19 ? 4 : L >= 13 ? 3 : L >= 7 ? 2 : 1 }[prog];
          if ( byProg ) return byProg;
          const sp = adv.actor?.system?.spells ?? {};
          let m = 0;
          for ( let i = 1; i <= 9; i++ ) if ( (sp[`spell${i}`]?.max ?? 0) > 0 ) m = i;
          return Math.max(m, (sp.pact?.max ?? 0) > 0 ? sp.pact.level : 0, 1);
        };
        const rl = String(r.level ?? "");
        const range = rl === "" ? null : rl === "available" ? [1, slotMax()] : rl.includes("-") ? rl.split("-").map(Number) : [Number(rl), Number(rl)];
        const schools = new Set(r.school ?? []);
        const known = new Set((adv.actor?.items ?? []).filter(i => i.type === "spell").map(i => i.name));
        options = (await ctx.spellIndex()).filter(sp => (!range || ((sp.level >= range[0]) && (sp.level <= range[1])))
          && (!lists.length || lists.some(l => sp.classes.has(l))) && (!schools.size || schools.has(sp.school))
          && ctx.rulesOkEntry(sp) && !taken.has(sp.uuid) && !known.has(sp.name))
          .map(sp => ({ value: sp.uuid, label: sp.name, img: sp.img, uuid: sp.uuid, book: sp.book, spell: true,
            meta: [sp.level ? `Level ${sp.level}` : "Cantrip", CONFIG.DND5E.spellSchools[sp.school]?.label,
              [...lists.filter(l => sp.classes.has(l))].map(l => l.split("-").map(w => w.capitalize()).join(" ")).join(", ")].filter(Boolean).join(" · ") }));
      } else if ( !pool.length && (cfg.type === "feat") && ctx.featOptions ) {
        // Feats above the character's level are left out: dnd5e drops them again after they're picked.
        const upTo = Math.max(1, level, ctx.currentClass?.level ?? 0);
        options = (await ctx.featOptions(cfg.restriction?.subtype, cfg.restriction?.type))
          .filter(f => !taken.has(f.uuid) && !((f.system?.prerequisites?.level ?? 0) > upTo))
          .map(f => ({ value: f.uuid, label: f.name, img: f.img, uuid: f.uuid, book: f.book }));
      } else {
        // Options with a level prerequisite (Eldritch Invocations, Fighting Style upgrades) only from that level:
        // dnd5e refuses them earlier. Class features check the class level, anything else the character level.
        const reqLevel = classIdentifier && ["class", "subclass"].includes(flow.item.type) ? level
          : ctx.currentClass?.level ?? adv.actor?.system?.details?.level ?? level;
        const docs = (await Promise.all(pool.map(loadItem))).filter(Boolean).filter(d => ctx.rulesOk(d) && !taken.has(d.uuid)
          && prereqsMet(d, adv.actor, reqLevel));
        options = docs.map(d => ({ value: d.uuid, label: d.name, img: d.img, uuid: d.uuid, book: d.system?.source?.book,
          ...(d.type === "spell" ? { spell: true, meta: [d.system.level ? `Level ${d.system.level}` : "Cantrip", CONFIG.DND5E.spellSchools[d.system.school]?.label].filter(Boolean).join(" · ") } : {}) }));
      }
      const allowed = new Set(options.map(o => o.value));
      const picks = (picked ?? []).filter(u => allowed.has(u)).slice(0, count);
      // A chosen feat opens its text right away (feats change what a character can do).
      const isSpell = cfg.type === "spell" || (options.length > 0 && options.every(o => o.spell));
      const choice = { ...base, kind: "items", count, picked: picks, options, search: options.length > 12, autoOpen: cfg.type === "feat", isSpell };
      // Say what the spell pick allows when the step's own title doesn't ("Spell" -> "Wizard · Evocation · level 2 or lower").
      if ( cfg.type === "spell" && !base.hint ) {
        const r = cfg.restriction ?? {};
        const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
        const sch = [...(r.school ?? [])].map(k => CONFIG.DND5E.spellSchools[k]?.label ?? k);
        const rl = String(r.level ?? "");
        const lv = rl === "0" ? "cantrip" : rl === "available" ? "any level you can cast" : /^0-(\d)$/.test(rl) ? `level ${rl.slice(2)} or lower`
          : /^(\d)-(\d)$/.test(rl) ? `level ${rl.replace("-", "–")}` : rl ? `level ${rl}` : "";
        choice.hint = [[...(r.list ?? [])].map(l => cap(l.split(":").pop())).join(" or "), sch.join(" or "), lv].filter(Boolean).join(" · ")
          + (pool.length ? "" : options.length ? "" : " (no matching spells in your books)");
      }
      // Spells cast with an ability the player picks (shared by every spell step of the same item).
      const abilities = Array.from(cfg.spell?.ability ?? []);
      const abilityKey = `${key.split("|")[0]}|spell-ability`;
      const abilityPick = draft.choices?.[abilityKey];
      const ability = abilities.includes(abilityPick) ? abilityPick : abilities[0];
      if ( abilities.length > 1 && !ctx.choices.has(abilityKey) ) {
        ctx.choices.set(abilityKey, { ...base, key: abilityKey, kind: "ability", count: 1, picked: abilities.includes(abilityPick) ? [abilityPick] : [],
          title: `${base.itemName}: spellcasting ability`, options: abilities.map(a => ({ value: a, label: CONFIG.DND5E.abilities[a]?.label ?? a })) });
        ctx.timeline.push(ctx.choices.get(abilityKey));
      }
      return { data: { selected: picks, ...(ability ? { ability } : {}) }, choice };
    }

    case "AbilityScoreImprovement": {
      const cfg = adv.configuration;
      const locked = new Set(cfg.locked ?? []);
      const fixed = Object.entries(cfg.fixed ?? {}).filter(([, v]) => v);
      if ( fixed.length && !cfg.points ) return { data: { type: "asi", assignments: Object.fromEntries(fixed) }, choice: null };
      const pick = picked ?? {};
      const abilities = Object.keys(CONFIG.DND5E.abilities).filter(a => !locked.has(a));
      let data = { type: "asi", assignments: {} };
      if ( pick.type === "feat" && pick.uuid ) data = { type: "feat", uuid: pick.uuid };
      else {
        let left = cfg.points;
        for ( const [a, v] of Object.entries(pick.assignments ?? {}) ) {
          // No more than the score can still take (dnd5e drops increases past the maximum, usually 20).
          const ab = adv.actor?.system.abilities[a];
          const room = ab ? Math.max(0, (ab.max ?? 20) - (ab.value ?? 0)) : Infinity;
          const n = Math.max(0, Math.min(Number(v) || 0, cfg.cap ?? 2, left, room));
          if ( n && abilities.includes(a) ) { data.assignments[a] = n; left -= n; }
        }
        for ( const [a, v] of fixed ) data.assignments[a] = (data.assignments[a] ?? 0) + v;
      }
      const spent = Object.values(data.assignments ?? {}).reduce((s, v) => s + v, 0) - fixed.reduce((s, [, v]) => s + v, 0);
      const feats = adv.allowFeat ? ctx.featsFor(flow.item) : [];
      return { data, choice: { ...base, kind: "asi", count: 1, points: cfg.points, cap: cfg.cap ?? 2, abilities,
        picked: data.type === "feat" ? [data.uuid] : Object.keys(data.assignments ?? {}).length ? ["asi"] : [],
        done: data.type === "feat" || spent >= cfg.points, assignments: data.assignments ?? {}, spent,
        allowFeat: adv.allowFeat, feats, featUuid: data.uuid ?? null,
        scores: Object.fromEntries(Object.keys(CONFIG.DND5E.abilities).map(a => [a, adv.actor?.system.abilities[a]?.value])) } };
    }

    case "Subclass": {
      const options = ctx.subclassesFor(flow.item.identifier);
      const uuid = options.some(o => o.value === picked) ? picked : null;
      return { data: uuid ? { uuid } : {}, choice: { ...base, kind: "subclass", count: 1, picked: uuid ? [uuid] : [], options } };
    }

    default: {
      const auto = await flow.getAutomaticApplicationValue?.();
      if ( auto !== false ) return { data: auto ?? {}, choice: null };
      return { data: {}, choice: { ...base, kind: "unsupported", count: 0, picked: [], options: [] } };
    }
  }
}

/** dnd5e's own prerequisite check (level, items such as a Pact Boon, repeatable); options without one pass. */
function prereqsMet(doc, actor, level) {
  try {
    if ( actor && doc.system?.assertPrerequisites ) return doc.system.assertPrerequisites(actor, { level }) === true;
  } catch(err) { /* a check that can't run doesn't hide the option */ }
  return !((doc.system?.prerequisites?.level ?? 0) > level);
}

function flattenChoices(selectChoices) {
  const out = [];
  const walk = (obj, group) => {
    for ( const [value, c] of Object.entries(obj) ) {
      if ( c.children && !c.children.isEmpty ) {
        if ( !c.wildcard && !value.endsWith("*") ) out.push({ value, label: c.label, group });
        walk(c.children, c.label);
      } else if ( !value.endsWith("*") ) out.push({ value, label: c.label, group });
    }
  };
  walk(selectChoices, null);
  // Drop category headers that also appear as their own children (e.g. "tool:game" with games beneath).
  return out.filter(o => !out.some(x => x !== o && x.value.startsWith(`${o.value}:`)));
}


/**
 * Build choices with no slot on the sheet (a dragon type, a damage type, a terrain), written in a feature's text and
 * flagged by the porter as `openChoice`. The answer is stored in the draft and written onto the feature on apply.
 */
/**
 * What one open-choice option means, from the feature's own text: the paragraph led by a bold heading
 * ("Fire's Burn (Fire Giant). ...") or the option's table row ("Red | Fire | 15 ft. cone").
 */
/** Foundry/dnd5e inline markup -> plain words ("[[/damage 1d10 fire average]]" -> "1d10 fire", "@UUID[...]{Shield}" -> "Shield"). */
function readable(text) {
  return String(text)
    .replace(/\[\[\/\w+\s+([^\]]*?)\]\](\{([^}]*)\})?/g, (m, inner, _, lbl) => lbl ?? inner.replace(/\b(average|extended|type=|format=\w+)\b/g, "").replace(/\s+/g, " ").trim())
    .replace(/[@&]\w+\[[^\]]*\]\{([^}]*)\}/g, "$1")
    .replace(/&Reference\[([^\]\s]+)[^\]]*\]/g, (m, k) => k.split("=").pop())
    .replace(/@\w+\[([^\]]*)\]/g, (m, k) => k.split(".").pop());
}

function optionText(html, option) {
  if ( !html || !option ) return "";
  html = readable(html);
  const div = document.createElement("div");
  div.innerHTML = html;
  const norm = t => String(t).replace(/[.:]\s*$/, "").trim().toLowerCase();
  const want = norm(option);
  for ( const b of div.querySelectorAll("strong, b") ) {
    if ( norm(b.textContent) !== want ) continue;
    const p = b.closest("p, li, div") ?? b.parentElement;
    const text = p.textContent.replace(b.textContent, "").trim();
    if ( text ) return `<p>${foundry.utils.escapeHTML(text)}</p>`;
  }
  for ( const table of div.querySelectorAll("table") ) {
    const heads = [...table.querySelectorAll("thead th, tr:first-child th")].map(th => th.textContent.trim());
    for ( const tr of table.querySelectorAll("tr") ) {
      const cells = [...tr.querySelectorAll("td")].map(td => td.textContent.trim());
      if ( !cells.length || norm(cells[0]) !== want ) continue;
      return `<p>${cells.slice(1).map((c, i) => `${heads[i + 1] ? `<strong>${foundry.utils.escapeHTML(heads[i + 1])}:</strong> ` : ""}${foundry.utils.escapeHTML(c)}`).join(" · ")}</p>`;
    }
  }
  return "";
}

function openChoices(actor, draft, ctx) {
  for ( const item of actor?.items ?? [] ) {
    const oc = item.flags?.["content-porter"]?.entry?.openChoice;
    if ( !oc ) continue;
    const src = item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? item.name;
    const key = `open|${src}`;
    if ( ctx.choices.has(key) ) continue;
    const tab = tabFor(item);
    // Level: the feature's own level, or the level of the step that granted it (a feat at an ASI).
    const origin = item.flags?.dnd5e?.advancementOrigin?.split(".")[0];
    const parent = origin ? actor.items.get(origin) : null;
    const granted = [...ctx.choices.values()].find(c => c.featUuid === src || c.picked?.includes?.(src));
    const level = item.flags?.["content-porter"]?.entry?.level ?? granted?.level ?? (tab === "class" ? 1 : 0);
    const classIdentifier = parent?.type === "class" ? parent.identifier : parent?.type === "subclass" ? parent.system.classIdentifier : granted?.classIdentifier ?? null;
    const picked = draft.choices?.[key];
    const count = oc.count ?? 1;
    const choice = { key, tab, level, itemName: item.name, itemType: item.type, classIdentifier, title: item.name, type: "Open", hint: oc.prompt,
      kind: "open", count, options: (oc.options ?? []).map(o => ({ value: o, label: o, desc: optionText(item.system.description?.value ?? "", o) })),
      picked: Array.isArray(picked) ? picked : picked ? [picked] : [] };
    ctx.choices.set(key, choice);
    ctx.timeline.push(choice);
  }
}

/* -------------------------------------------- */
/*  Running a manager without its UI            */
/* -------------------------------------------- */

/**
 * Drive one AdvancementManager to the end, supplying each step's data from the draft.
 * @returns {Promise<Actor>}  The manager's clone (preview) once it reaches the end.
 */
function runManager(manager, draft, ctx, { commit = false } = {}) {
  return new Promise((resolve, reject) => {
    const cleanup = () => { Hooks.off("dnd5e.preAdvancementManagerComplete", hComplete); Hooks.off("dnd5e.preAdvancementManagerRender", hRender); Hooks.off("dnd5e.advancementManagerComplete", hDone); };
    const hComplete = Hooks.on("dnd5e.preAdvancementManagerComplete", m => {
      if ( m !== manager ) return;
      if ( !commit ) { cleanup(); resolve(manager.clone); return false; }
    });
    const hDone = Hooks.on("dnd5e.advancementManagerComplete", m => {
      if ( m !== manager ) return;
      cleanup(); resolve(manager.actor);
    });
    // A step that errored falls back to showing dnd5e's dialog. Never show it; report instead.
    const hRender = Hooks.on("dnd5e.preAdvancementManagerRender", m => {
      if ( m !== manager || !m.step?.error ) return;
      cleanup();
      reject(new Error(`${m.step.flow?.advancement?.title ?? "A step"} (${m.step.flow?.item?.name ?? ""}, level ${m.step.flow?.level}): ${m.step.error.message}`));
      return false;
    });
    const patch = flow => {
      if ( !flow || flow._cbPatched ) return;
      flow._cbPatched = true;
      flow.getAutomaticApplicationValue = async () => {
        if ( ["class", "subclass"].includes(flow.item?.type) ) ctx.currentClass = { level: flow.level,
          identifier: flow.item.type === "class" ? flow.item.identifier : flow.item.system.classIdentifier };
        try {
          const { data, choice, info } = await resolveStep(flow, draft, ctx);
          if ( choice ) { ctx.choices.set(choice.key, choice); ctx.timeline.push(choice); }
          if ( info ) { ctx.info.push(info); ctx.timeline.push(info); }
          return data;
        } catch(err) {
          ctx.errors.push(`${flow.item?.name}: ${err.message}`);
          return {};
        }
      };
    };
    const render = manager.render.bind(manager);
    manager.render = async (...args) => {
      // Patch every flow, including synthetic steps added mid-run (e.g. a chosen subclass).
      manager.steps.forEach(s => patch(s.flow));
      try { return await render(...args); }
      catch(err) { cleanup(); reject(err); }
    };
    if ( !manager.steps.length ) {
      cleanup();
      return resolve(null);
    }
    manager.render(true).catch(err => { cleanup(); reject(err); });
  });
}

/* -------------------------------------------- */
/*  Pipeline                                     */
/* -------------------------------------------- */

/** Abilities written to the actor before anything is applied. */
function baseUpdates(draft) {
  const out = {};
  for ( const [a, v] of Object.entries(draft.base ?? {}) ) if ( v ) out[`system.abilities.${a}.value`] = Number(v);
  return out;
}

/** The ordered list of things to add: species, background, then each class. */
function plan(draft) {
  const out = [];
  if ( draft.species ) out.push({ uuid: draft.species, link: "race" });
  if ( draft.background ) out.push({ uuid: draft.background, link: "background" });
  for ( const c of draft.classes ?? [] ) if ( c.uuid && c.levels > 0 ) out.push({ uuid: c.uuid, levels: c.levels, isClass: true });
  return out;
}

/**
 * Run the draft on an in-memory copy of the actor.
 * @returns {{actor: Actor, choices: object[], info: object[], errors: string[]}}
 */
export async function preview(actor, draft, ctxExtra) {
  const ctx = { ...ctxExtra, choices: new Map(), info: [], timeline: [], errors: [] };
  let current = actor.clone({}, { keepId: true });
  // Start from the baseline: no builder-managed items, base ability scores.
  const managed = current.items.filter(i => isManaged(i)).map(i => i.id);
  const baseline = actor.getFlag(MODULE_ID, "baseline");
  if ( baseline ) current.updateSource({ system: baseline }, { recursive: false, diff: false });
  for ( const id of managed ) current.items.delete(id);
  current.updateSource(baseUpdates(draft));
  current.reset();

  for ( const step of plan(draft) ) {
    try {
      const data = adjustOrigin(await itemData(step.uuid, step.isClass ? { system: { levels: step.levels } } : {}), draft, ctx);
      const mgr = AdvancementManager().forNewItem(current, data, { automaticApplication: true });
      const clone = await runManager(mgr, draft, ctx);
      if ( clone ) current = clone;
      else current.updateSource({ items: [data] });
      if ( step.link ) {
        const item = current.items.find(i => i.type === step.link);
        if ( item ) current.updateSource({ [`system.details.${step.link}`]: item.id });
      }
      current.reset();
    } catch(err) {
      console.error(`${MODULE_ID} | preview`, err);
      ctx.errors.push(err.message);
    }
  }
  openChoices(current, draft, ctx);
  return { actor: current, choices: [...ctx.choices.values()], info: ctx.info, timeline: ctx.timeline, errors: ctx.errors };
}

const INVENTORY = new Set(["weapon", "equipment", "consumable", "tool", "loot", "container", "backpack"]);

export function isManaged(item) {
  return MANAGED_TYPES.has(item.type) || !!item.flags?.[MODULE_ID]?.managed || !!item.flags?.dnd5e?.advancementOrigin;
}

/**
 * Apply the draft to the real actor: remove what the builder added before, restore the baseline,
 * then run each step through dnd5e for real.
 */
export async function apply(actor, draft, ctxExtra, { keepInventory = false } = {}) {
  const ctx = { ...ctxExtra, choices: new Map(), info: [], timeline: [], errors: [] };
  const baseline = actor.getFlag(MODULE_ID, "baseline");
  // A character in play keeps what it carries (starting gear included) and its coin; features are rebuilt.
  const carried = i => keepInventory && INVENTORY.has(i.type) && !i.flags?.dnd5e?.advancementOrigin;
  const coin = keepInventory ? foundry.utils.deepClone(actor._source.system.currency ?? {}) : null;
  const toDelete = actor.items.filter(i => isManaged(i) && !carried(i)).map(i => i.id);
  if ( toDelete.length ) await actor.deleteEmbeddedDocuments("Item", toDelete, { isAdvancement: true });
  const reset = { ...baseUpdates(draft) };
  if ( baseline ) await actor.update({ system: baseline }, { recursive: false, diff: false });
  if ( Object.keys(reset).length ) await actor.update(reset);
  if ( coin ) await actor.update({ "system.currency": coin });
  await actor.update({ "system.details.originalClass": "" });

  for ( const step of plan(draft) ) {
    const data = adjustOrigin(await itemData(step.uuid, step.isClass ? { system: { levels: step.levels } } : {}), draft, ctx);
    const mgr = AdvancementManager().forNewItem(actor, data, { automaticApplication: true });
    const result = await runManager(mgr, draft, ctx, { commit: true });
    if ( result === null ) await actor.createEmbeddedDocuments("Item", [data]);
    if ( step.link ) {
      const item = actor.items.find(i => i.type === step.link);
      if ( item && actor.system.details[step.link]?.id !== item.id ) await actor.update({ [`system.details.${step.link}`]: item.id });
    }
  }
  // Start at full health.
  await actor.update({ "system.attributes.hp.value": actor.system.attributes.hp.max });
  if ( ctx.errors.length ) throw new Error(ctx.errors.join("; "));
  return actor;
}


/* -------------------------------------------- */
/*  Level up                                     */
/* -------------------------------------------- */

/**
 * The manager for one level: an existing class gains a level, or a new class is added at level 1.
 * @param {object} target  { classId } for an existing class item, or { uuid } for a new class.
 */
async function levelManager(actor, target) {
  if ( target.classId ) return AdvancementManager().forLevelChange(actor, target.classId, 1, { automaticApplication: true });
  const data = await itemData(target.uuid, { system: { levels: 1 } });
  return AdvancementManager().forNewItem(actor, data, { automaticApplication: true });
}

/** Preview the next level on a copy: what it grants and which choices it asks for. */
export async function previewLevelUp(actor, draft, target, ctxExtra) {
  const ctx = { ...ctxExtra, choices: new Map(), info: [], timeline: [], errors: [] };
  let clone = null;
  try { clone = await runManager(await levelManager(actor, target), draft, ctx); }
  catch(err) { console.error(`${MODULE_ID} | level up preview`, err); ctx.errors.push(err.message); }
  // Only new items need an answer when levelling up.
  if ( clone ) {
    const had = new Set(actor.items.map(i => i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId));
    openChoices({ items: clone.items.filter(i => !had.has(i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId)) }, draft, ctx);
  }
  return { actor: clone ?? actor, choices: [...ctx.choices.values()], info: ctx.info, timeline: ctx.timeline, errors: ctx.errors };
}

/** Add the level to the real actor through dnd5e. */
export async function applyLevelUp(actor, draft, target, ctxExtra) {
  const ctx = { ...ctxExtra, choices: new Map(), info: [], timeline: [], errors: [] };
  const mgr = await levelManager(actor, target);
  const result = await runManager(mgr, draft, ctx, { commit: true });
  if ( result === null && target.uuid ) await actor.createEmbeddedDocuments("Item", [await itemData(target.uuid, { system: { levels: 1 } })]);
  if ( ctx.errors.length ) throw new Error(ctx.errors.join("; "));
  return actor;
}

/** Write open-choice answers onto the features (name and description) after apply or level up. */
export async function writeOpenChoices(actor, draft) {
  const updates = [];
  for ( const item of actor.items ) {
    const oc = item.flags?.["content-porter"]?.entry?.openChoice;
    if ( !oc ) continue;
    const src = item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? item.name;
    const ans = draft.choices?.[`open|${src}`];
    const list = (Array.isArray(ans) ? ans : ans ? [ans] : []).map(x => String(x).trim()).filter(Boolean);
    if ( !list.length ) continue;
    const base = item.name.replace(/ \([^)]*\)$/, "");
    const desc = String(item.system.description?.value ?? "").replace(/^<p class="cb-choice-note">.*?<\/p>/, "");
    const name = `${base} (${list.join(", ")})`;
    const note = `<p class="cb-choice-note"><strong>Chosen:</strong> ${foundry.utils.escapeHTML(list.join(", "))}</p>`;
    if ( item.name === name && String(item.system.description?.value ?? "").startsWith(note) ) continue;
    updates.push({ _id: item.id, name: `${base} (${list.join(", ")})`,
      "system.description.value": `<p class="cb-choice-note"><strong>Chosen:</strong> ${foundry.utils.escapeHTML(list.join(", "))}</p>${desc}` });
  }
  if ( updates.length ) await actor.updateEmbeddedDocuments("Item", updates);
  await syncAncestry(actor);
}

/**
 * Dragons a dragonborn can descend from: the damage type, and in 2014 rules the breath's shape and save.
 * (PHB 2014 and Explorer's Guide; Fizban's chromatic, metallic and gem ancestries.)
 */
export const DRAGONS = {
  black: { type: "acid", shape: "line", save: "dex" }, blue: { type: "lightning", shape: "line", save: "dex" },
  brass: { type: "fire", shape: "line", save: "dex" }, bronze: { type: "lightning", shape: "line", save: "dex" },
  copper: { type: "acid", shape: "line", save: "dex" }, gold: { type: "fire", shape: "cone", save: "dex" },
  green: { type: "poison", shape: "cone", save: "con" }, red: { type: "fire", shape: "cone", save: "dex" },
  silver: { type: "cold", shape: "cone", save: "con" }, white: { type: "cold", shape: "cone", save: "con" },
  amethyst: { type: "force" }, crystal: { type: "radiant" }, emerald: { type: "psychic" }, sapphire: { type: "thunder" },
  topaz: { type: "necrotic" }
};
const dragonNamed = s => { const k = String(s ?? "").trim().toLowerCase(); return DRAGONS[k] ? { name: String(s).trim(), ...DRAGONS[k] } : null; };

/** The dragon picked in the draft (an ancestry's open choice: "Red", "Gold"...), if any. */
function pickedDragon(draft) {
  for ( const [key, v] of Object.entries(draft.choices ?? {}) ) {
    if ( !key.startsWith("open|") ) continue;
    const d = dragonNamed(Array.isArray(v) ? v[0] : v);
    if ( d ) return d;
  }
  return null;
}

/**
 * A dragonborn's ancestry: the dragon picked (2014, Fizban's), else the damage type of the species' resistance pick
 * (2024). Breath Weapon then deals only that type; in 2014 rules the dragon also sets the save and the shape (with only
 * a damage type: Constitution for cold and poison, acid and lightning a line, cold and poison a cone, fire either).
 * Draconic Ancestry is named for it. Rebuilt each time from the book's own item, so a retrained pick takes effect.
 */
export async function syncAncestry(actor) {
  const race = actor.items.find(i => i.type === "race");
  if ( !race ) return;
  const fromRace = i => String(i.flags?.dnd5e?.advancementOrigin ?? "").startsWith(`${race.id}.`);
  const porterId = i => String(i.flags?.["content-porter"]?.id ?? i.flags?.["content-porter"]?.entry?.id ?? "");
  const granted = actor.items.filter(i => i.type === "feat" && fromRace(i));
  // The dragon, from the ancestry feature's answer ("Draconic Ancestry (Red)").
  const dragon = granted.filter(i => i.flags?.["content-porter"]?.entry?.openChoice)
    .map(i => dragonNamed(i.name.match(/\(([^)]*)\)$/)?.[1])).find(Boolean) ?? null;
  const picked = dragon ? [dragon.type] : Object.values(race.advancement?.byId ?? {}).filter(a => a.constructor.typeName === "Trait")
    .flatMap(a => [...(a.value?.chosen ?? [])]).filter(k => String(k).startsWith("dr:")).map(k => k.slice(3));
  if ( !picked.length ) return;
  for ( const item of granted ) {
    const pid = porterId(item);
    if ( pid.endsWith("draconic-ancestry") && !item.flags?.["content-porter"]?.entry?.openChoice ) {
      const label = CONFIG.DND5E.damageTypes[picked[0]]?.label ?? picked[0];
      const name = `${item.name.replace(/ \([^)]*\)$/, "")} (${label})`;
      if ( name !== item.name ) await item.update({ name });
      continue;
    }
    if ( !pid.endsWith("breath-weapon") ) continue;
    const src = await fromUuid(item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? "").catch(() => null);
    const book = (src ?? item).toObject().system.activities ?? {};
    const want = {};
    for ( const [id, act] of Object.entries(book) ) {
      const parts = act.damage?.parts ?? [];
      const type = picked.find(t => parts.some(p => (p.types ?? []).includes(t)));
      if ( !type ) { want[id] = act; continue; }
      const saves = act.save?.ability ?? [];
      const rules2014 = saves.includes("dex") && saves.includes("con");
      if ( rules2014 ) {
        const shape = act.target?.template?.type;
        const shapes = dragon?.shape ? [dragon.shape]
          : { acid: ["line"], lightning: ["line"], cold: ["cone"], poison: ["cone"], fire: ["line", "cone"] }[type];
        if ( shapes && shape && !shapes.includes(shape) ) continue;
        act.save.ability = [dragon?.save ?? (["cold", "poison"].includes(type) ? "con" : "dex")];
        // One shape left: the button is just "Breath Weapon".
        if ( shapes?.length === 1 ) act.name = "";
      }
      for ( const p of parts ) p.types = [type];
      want[id] = act;
    }
    const remove = item.system.activities.filter(a => !(a.id in want)).map(a => a.id);
    for ( const id of remove ) await item.deleteActivity(id);
    await item.update({ "system.activities": want });
  }
}

/* -------------------------------------------- */
/*  Retraining                                   */
/* -------------------------------------------- */

/**
 * Change one earlier choice on the real actor: dnd5e's "modify choices" flow undoes the item's advancements from that
 * level up, applies that level again (every step answered from the draft, which holds the new choice), and restores the
 * later levels as they were. Items dnd5e removes and re-adds keep their data (uses spent, notes).
 * @param {string} itemId  The actor's item the choice belongs to (class, subclass, species, background or feat).
 * @param {number} level   The level of the choice on that item.
 */
export async function applyRetrain(actor, draft, itemId, level, ctxExtra) {
  const ctx = { ...ctxExtra, choices: new Map(), info: [], timeline: [], errors: [] };
  const mgr = AdvancementManager().forModifyChoices(actor, itemId, level, { automaticApplication: true });
  if ( !mgr.steps.length ) throw new Error("Nothing to change at that level.");
  await runManager(mgr, draft, ctx, { commit: true });
  if ( ctx.errors.length ) throw new Error(ctx.errors.join("; "));
  return actor;
}
