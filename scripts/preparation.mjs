// Accurate prepared-spell limits and cantrip states on the dnd5e sheet.
//
// 1. Prepared limit: dnd5e's sheet shows "Prepared X / Y" per class from the class (or subclass) item's
//    system.spellcasting.preparation.formula. Imported classes had it blank, so the limit read 0. formulaFor() gives
//    the same number the Character Builder uses (spells.mjs casters()):
//      a class table column      2024 classes, 2014 known casters      @scale.<item>.<column>
//      2014 prepared formula     Cleric, Druid, Wizard: level + mod; Paladin: half level + mod (none before level 2);
//                                Artificer: half level + mod; minimum 1
// 2. Cantrips: cantrips granted by features and feats (Divine Order's extra cantrip, Magic Initiate) arrived with no
//    spellcasting method and unprepared, so the sheet listed them apart and unprepared. Cantrips are always ready:
//    a character's cantrip gets the "spell" method (when it has none) and is stored as prepared.
//
// Both apply when items are created (imports, drag-and-drop, level up) and once at start-up for what already exists.

import { MODULE_ID } from "./util.mjs";
import { casters, preparedFor, bookSpells, classSpellItems, swapRule } from "./spells.mjs";

const PREPARED_COL = /^(prepared-spells|spells-prepared|prepared)$/;
const KNOWN_COL = /^(spells-known|known)$/;

/** The prepared-limit formula for a class or subclass item (plain data or document), or null when it doesn't cast. */
export function formulaFor(item) {
  const sys = item.system ?? {};
  const sc = sys.spellcasting ?? {};
  if ( !sc.progression || sc.progression === "none" ) return null;
  const ident = sys.identifier || item.name?.slugify?.({ strict: true });
  // Documents: dnd5e's advancement collection (each ScaleValue knows its identifier). Plain data: the source array/map.
  let scales = (item.advancement?.byType?.ScaleValue ?? []).map(a => a.identifier).filter(Boolean);
  if ( !scales.length ) {
    const raw = item._source?.system?.advancement ?? sys.advancement;
    const advs = Array.isArray(raw) ? raw : Object.values(raw ?? {});
    scales = advs.filter(a => a?.type === "ScaleValue")
      .map(a => a.configuration?.identifier || (a.title ?? "").slugify?.({ strict: true })).filter(Boolean);
  }
  const col = scales.find(s => PREPARED_COL.test(s)) ?? scales.find(s => KNOWN_COL.test(s));
  if ( col ) return `@scale.${ident}.${col}`;
  if ( item.type === "subclass" ) return null;
  if ( sc.progression === "pact" ) return null;
  const ab = sc.ability || "int";
  const lv = `@classes.${ident}.levels`;
  if ( sc.progression === "full" ) return `max(1, ${lv} + @abilities.${ab}.mod)`;
  if ( sc.progression === "half" ) return `min(${lv} - 1, 1) * max(1, floor(${lv} / 2) + @abilities.${ab}.mod)`;
  if ( sc.progression === "artificer" ) return `max(1, floor(${lv} / 2) + @abilities.${ab}.mod)`;
  if ( sc.progression === "third" ) return `max(1, floor(${lv} / 3) + @abilities.${ab}.mod)`;
  return null;
}

/** A character's cantrip with no method (granted by a feature or feat) or not prepared: the fix to apply, or null. */
function cantripFix(data, parent) {
  if ( data.type !== "spell" || parent?.type !== "character" ) return null;
  const s = data.system ?? {};
  if ( (s.level ?? 0) !== 0 ) return null;
  const method = s.method || "spell";
  if ( !CONFIG.DND5E.spellcasting[method]?.prepares ) return null;
  if ( s.method && s.prepared ) return null;
  return { "system.method": method, "system.prepared": s.prepared || 1 };
}

/** dnd5e's own SRD 2014 half-caster formula (half level + mod) allows spells at level 1, where a 2014 Paladin or
 *  Ranger has none: such formulas are replaced with formulaFor()'s. */
const LEGACY_HALF = /^@abilities\.\w+\.mod \+ floor\(@classes\.[\w-]+\.levels \/ 2\)$/;
function needsFormula(item) {
  const sc = item.system?.spellcasting;
  if ( !["class", "subclass"].includes(item.type) || !sc?.progression || sc.progression === "none" ) return false;
  const f = sc.preparation?.formula ?? "";
  if ( !f ) return true;
  return sc.progression === "half" && item.system?.source?.rules === "2014" && LEGACY_HALF.test(f.trim());
}

/** A known caster's spell picked through a class feature (2014 Magical Secrets) is one of its spells known, so it is
 *  prepared; one picked through its subclass (Additional Magical Secrets, an Aberrant Mind's psionic spells) doesn't
 *  count against spells known, so it is always prepared. Daily preparers and spellbooks are left alone. */
function knownCasterFix(data, actor) {
  if ( data.type !== "spell" || actor?.type !== "character" ) return null;
  const s = data.system ?? {};
  if ( !(s.level > 0) || s.prepared || !["spell", "pact"].includes(s.method || "spell") ) return null;
  const [kind, ident] = String(s.sourceItem ?? "").split(":");
  if ( !["class", "subclass"].includes(kind) || !ident ) return null;
  const cls = kind === "class" ? actor.classes?.[ident] : Object.values(actor.classes ?? {}).find(c => c.subclass?.identifier === ident);
  if ( !cls ) return null;
  const sub = cls.subclass;
  const viaSub = !(cls.system.spellcasting?.progression && cls.system.spellcasting.progression !== "none") && sub;
  const rule = swapRule({ rules: cls.system.source?.rules === "2024" ? "2024" : "2014", identifier: cls.identifier,
    lists: viaSub ? [cls.identifier, sub.identifier, ...(sub.flags?.["content-porter"]?.expandedClasses ?? [])] : [cls.identifier], cantrips: 0 });
  if ( rule?.when !== "level" ) return null;
  return { "system.prepared": kind === "class" ? 1 : 2 };
}

export function registerPreparationHooks() {
  Hooks.on("preCreateItem", (item, data) => {
    if ( needsFormula(item) ) {
      const f = formulaFor(item);
      if ( f ) item.updateSource({ "system.spellcasting.preparation.formula": f });
    }
    const cf = cantripFix(item, item.parent);
    if ( cf ) item.updateSource(cf);
    const kf = knownCasterFix(item, item.parent);
    if ( kf ) item.updateSource(kf);
  });
}

/** One-time repair (GM): blank formulas on compendium/world/actor class items, and unprepared cantrips on characters. */
export async function repairPreparation() {
  if ( game.user !== game.users.activeGM ) return;
  const report = { packs: 0, world: 0, actorClasses: 0, cantrips: 0, overPrepared: 0, defense: 0 };
  const fix = docs => docs.filter(needsFormula)
    .map(d => ({ d, f: formulaFor(d) })).filter(x => x.f).map(x => ({ _id: x.d.id, "system.spellcasting.preparation.formula": x.f }));
  for ( const pk of game.packs.filter(p => p.documentName === "Item" && (p.metadata.packageType === "world" || p.metadata.packageName === "owned-books")) ) {
    const idx = await pk.getIndex({ fields: ["system.spellcasting.progression", "system.spellcasting.preparation.formula"] });
    const ids = idx.filter(e => ["class", "subclass"].includes(e.type) && e.system?.spellcasting?.progression && e.system.spellcasting.progression !== "none"
      && !e.system.spellcasting.preparation?.formula).map(e => e._id);
    if ( !ids.length ) continue;
    const docs = await pk.getDocuments({ _id__in: ids });
    const upd = fix(docs);
    if ( !upd.length ) continue;
    const wasLocked = pk.locked;
    if ( wasLocked ) await pk.configure({ locked: false });
    await Item.updateDocuments(upd, { pack: pk.collection });
    if ( wasLocked ) await pk.configure({ locked: true });
    report.packs += upd.length;
  }
  const wu = fix(game.items.contents);
  if ( wu.length ) { await Item.updateDocuments(wu); report.world += wu.length; }
  for ( const a of game.actors.filter(a => a.type === "character") ) {
    const upd = fix(a.items.contents);
    report.actorClasses += upd.length;
    const cantrips = a.items.map(i => ({ i, f: cantripFix(i, a) })).filter(x => x.f).map(x => ({ _id: x.i.id, ...x.f }));
    report.cantrips += cantrips.length;
    const all = [...upd, ...cantrips];
    if ( all.length ) await a.updateEmbeddedDocuments("Item", all);
    // Spellbook casters built before prepared limits existed had every book spell prepared: keep the player's
    // choice (or the first spells in the book) up to the limit, unprepare the rest. Only when over the limit.
    report.defense = (report.defense ?? 0) + await fixDefense(a);
    const over = overPrepared(a);
    if ( over.length ) { await a.updateEmbeddedDocuments("Item", over); report.overPrepared += over.filter(u => u["system.prepared"] === 0).length; }
  }
  if ( Object.values(report).some(Boolean) ) console.log(`${MODULE_ID} | preparation repair`, report);
  return report;
}

function overPrepared(actor) {
  let draft = null;
  try { draft = JSON.parse(actor.getFlag(MODULE_ID, "draft") ?? "null"); } catch { draft = null; }
  if ( !draft ) return [];
  const out = [];
  for ( const c of casters(actor, draft.rules) ) {
    if ( c.spellbook == null ) continue;
    const mine = classSpellItems(actor, c);
    if ( mine.filter(i => i.system.prepared === 1).length <= c.spells ) continue;
    const picks = draft.spells?.[c.key] ?? {};
    // The whole book in order: the builder's picks first, then spells a subclass or feature put in it.
    const book = [...new Set([...bookSpells(picks), ...mine.map(i => i._stats?.compendiumSource)])];
    const keep = preparedFor({ spells: book, prepared: picks.prepared }, c);
    for ( const i of mine ) {
      const want = keep.has(i._stats?.compendiumSource) ? 1 : 0;
      if ( i.system.prepared !== want ) out.push({ _id: i.id, "system.prepared": want });
    }
  }
  return out;
}

/** Defense (fighting style): +1 AC only while wearing armor. Copies imported before the fix gave a flat +1. */
const DEFENSE_IDS = new Set(["PHB24.feat.defense", "PHB14.option.defense"]);
const ARMOR_ONLY = "+1 * min(1, max(0, @attributes.ac.armor - 10))";
async function fixDefense(actor) {
  let n = 0;
  for ( const item of actor.items ) {
    if ( !DEFENSE_IDS.has(item.flags?.["content-porter"]?.id) ) continue;
    const upd = item.effects.filter(e => e.changes.some(c => c.key === "system.attributes.ac.bonus" && c.value.trim() === "+1"))
      .map(e => ({ _id: e.id, changes: e.changes.map(c => c.key === "system.attributes.ac.bonus" && c.value.trim() === "+1" ? { ...c, value: ARMOR_ONLY } : c) }));
    if ( upd.length ) { await item.updateEmbeddedDocuments("ActiveEffect", upd); n += upd.length; }
  }
  return n;
}

