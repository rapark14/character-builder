// Spells: which classes cast, how many spells they get, and which spells they can pick.

import { MODULE_ID, mod, shadowed, notABook, ITEM_INDEX_FIELDS } from "./util.mjs";
import { rulesAllowed } from "./books.mjs";

let cache = null;
export function clearSpells() { cache = null; }

/** Every spell in the visible Item compendiums, with the class lists it belongs to (one load shared by every caller). */
export function spellIndex() {
  cache ??= buildSpellIndex().catch(err => { cache = null; throw err; });
  return cache;
}

async function buildSpellIndex() {
  const disabled = new Set(game.settings.get(MODULE_ID, "disabledPacks") ?? []);
  const out = [];
  const packs = game.packs.filter(pack => pack.documentName === "Item" && !disabled.has(pack.collection) && !shadowed(pack) && !notABook(pack)
    && !pack.collection.startsWith("world.porter-pilot-") && (pack.visible || game.user.isGM));
  // Same fields as the content index, so a pack it has read already isn't read again; all packs at once.
  const indexes = await Promise.all(packs.map(pack => pack.getIndex({ fields: ITEM_INDEX_FIELDS })));
  for ( const [n, pack] of packs.entries() ) {
    const index = indexes[n];
    for ( const e of index ) {
      if ( e.type !== "spell" ) continue;
      const uuid = e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`;
      const classes = new Set(e.flags?.["content-porter"]?.classes ?? []);
      for ( const list of dnd5e.registry?.spellLists?.forSpell?.(uuid) ?? [] ) {
        if ( ["class", "subclass"].includes(list.metadata?.type) ) classes.add(list.metadata.identifier);
      }
      out.push({ uuid, name: e.name, img: e.img, level: e.system?.level ?? 0, school: e.system?.school,
        rules: e.system?.source?.rules || (pack.collection.includes("24") ? "2024" : "2014"),
        book: e.system?.source?.book || pack.metadata.label, pack: pack.collection, classes,
        ritual: (e.system?.properties ?? []).includes?.("ritual"), concentration: (e.system?.properties ?? []).includes?.("concentration"),
        time: e.system?.activation?.type, range: e.system?.range });
    }
  }
  // Reprints: one entry per name and rule set, owned books before the SRD.
  const best = new Map();
  for ( const s of out ) {
    const k = `${s.rules}|${s.name.toLowerCase()}`;
    const cur = best.get(k);
    if ( !cur || (cur.pack.startsWith("dnd5e.") && !s.pack.startsWith("dnd5e.")) ) {
      if ( cur ) cur.classes.forEach(c => s.classes.add(c));
      best.set(k, s);
    } else s.classes.forEach(c => cur.classes.add(c));
  }
  return [...best.values()].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

/**
 * Spellcasting for each casting class (or subclass) on the previewed actor.
 * @returns {object[]} { key, identifier, name, level, ability, method, cantrips, spells, maxLevel, spellbook }
 */
export function casters(actor, rules) {
  if ( !actor ) return [];
  const rd = actor.getRollData();
  const out = [];
  const slots = actor.system.spells ?? {};
  let maxSlot = 0;
  for ( let i = 1; i <= 9; i++ ) if ( (slots[`spell${i}`]?.max ?? 0) > 0 ) maxSlot = i;
  const pactLevel = (slots.pact?.max ?? 0) > 0 ? slots.pact.level : 0;
  for ( const cls of Object.values(actor.classes ?? {}) ) {
    const sub = cls.subclass;
    const sc = cls.system.spellcasting;
    const subSc = sub?.system?.spellcasting;
    const source = (sc?.progression && sc.progression !== "none") ? cls : (subSc?.progression && subSc.progression !== "none") ? sub : null;
    if ( !source ) continue;
    const prog = source.system.spellcasting.progression;
    const ident = cls.identifier;
    // A subclass can add a whole class list (Divine Soul: Cleric; Eldritch Knight, Arcane Trickster: Wizard).
    const lists = [ident, ...(sub && source === sub ? [sub.identifier] : []), ...(sub?.flags?.["content-porter"]?.expandedClasses ?? [])];
    // A subclass's expanded spell list (warlock patrons...), unlocked by class level.
    const expanded = new Set((sub?.flags?.["content-porter"]?.expandedSpells ?? [])
      .filter(x => x.name && (x.level ?? 1) <= cls.system.levels).map(x => x.name.toLowerCase()));
    const scales = { ...(rd.scale?.[ident] ?? {}), ...(sub ? rd.scale?.[sub.identifier] ?? {} : {}) };
    const num = re => {
      // An exact "cantrips" scale is the number of picks (a table column may also count a granted cantrip, e.g. Mage Hand).
      const keys = Object.keys(scales).sort((a, b) => (b === "cantrips") - (a === "cantrips"));
      for ( const k of keys ) if ( re.test(k) ) return Number(scales[k]?.value ?? scales[k]) || 0;
      return null;
    };
    const ability = source.system.spellcasting.ability || cls.system.spellcasting?.ability || "int";
    const abilityMod = mod(actor.system.abilities[ability]?.value ?? 10);
    const level = cls.system.levels;
    let cantrips = num(/cantrip/);
    let spells = num(/prepared|spells-known|^known/);
    // 2014 prepared casters use a formula instead of a table column.
    if ( spells === null ) spells = formulaPrepared(prog, level, abilityMod);
    spells = Math.max(0, spells - secretsAt(rules, ident, level));
    const isWizard = ident === "wizard" || ident === "mage";
    // Each class learns spells by its own level, even when multiclass slots go higher.
    const maxLevel = prog === "pact" ? pactLevel : classMaxSpellLevel(prog, level, rules);
    out.push({ key: ident, identifier: ident, lists, expanded, name: source === sub ? `${cls.name} (${sub.name})` : cls.name, level, ability,
      method: prog === "pact" ? "pact" : "spell", cantrips: cantrips ?? 0, spells,
      spellbook: isWizard ? 6 + 2 * (level - 1) : null, maxLevel: Math.max(maxLevel, 0), rules, secrets: secretsAt(rules, ident, level) });
  }
  return out;
}

/** 2014 Bard: Magical Secrets (levels 10, 14, 18) picks 2 spells each from any list, and they count toward the
 *  Spells Known column, so the Spells tab asks for that many fewer. */
function secretsAt(rules, ident, L) {
  if ( rules !== "2014" || ident !== "bard" ) return 0;
  return 2 * [10, 14, 18].filter(l => L >= l).length;
}

/**
 * One casting class at a given class level, from its scale values at that level (for level-by-level plans).
 * @returns {object|null}  { cantrips, spells, spellbook, maxLevel } at class level L.
 */
export function casterAt(actor, rules, ident, L) {
  const cls = actor?.classes?.[ident];
  if ( !cls || L < 1 ) return { cantrips: 0, spells: 0, spellbook: 0, maxLevel: 0 };
  const sub = cls.subclass;
  const sc = cls.system.spellcasting;
  const subSc = sub?.system?.spellcasting;
  const source = (sc?.progression && sc.progression !== "none") ? cls : (subSc?.progression && subSc.progression !== "none") ? sub : null;
  if ( !source ) return null;
  const prog = source.system.spellcasting.progression;
  const scale = re => {
    const advs = [cls, sub].filter(Boolean).flatMap(item => item.advancement?.byType?.ScaleValue ?? [])
      .sort((a, b) => (b.identifier === "cantrips") - (a.identifier === "cantrips"));
    for ( const adv of advs ) {
      if ( !re.test(adv.identifier) ) continue;
      const v = adv.valueForLevel?.(L);
      return Number(v?.value ?? v) || 0;
    }
    return null;
  };
  const ability = source.system.spellcasting.ability || sc?.ability || "int";
  const abilityMod = mod(actor.system.abilities[ability]?.value ?? 10);
  let spells = scale(/prepared|spells-known|^known/);
  if ( spells === null ) spells = formulaPrepared(prog, L, abilityMod);
  spells = Math.max(0, spells - secretsAt(rules, ident, L));
  const isWizard = ident === "wizard" || ident === "mage";
  const maxLevel = prog === "pact" ? Math.min(5, Math.ceil(L / 2)) : classMaxSpellLevel(prog, L, rules);
  return { cantrips: scale(/cantrip/) ?? 0, spells, spellbook: isWizard ? 6 + 2 * (L - 1) : null, maxLevel: Math.max(maxLevel, 0) };
}

/** New picks a class gets on reaching class level L: { cantrips, spells, maxLevel } (spells = spellbook for wizards). */
export function newPicksAt(actor, rules, ident, L) {
  const now = casterAt(actor, rules, ident, L);
  if ( !now ) return null;
  const before = casterAt(actor, rules, ident, L - 1) ?? { cantrips: 0, spells: 0, spellbook: 0 };
  const n = x => x.spellbook ?? x.spells ?? 0;
  return { cantrips: Math.max(0, now.cantrips - before.cantrips), spells: Math.max(0, n(now) - n(before)), maxLevel: now.maxLevel };
}

/** 2014 prepared casters without a table column: half (paladin) or third of the level, rounded down, plus the ability
 *  modifier, minimum 1; full casters use the whole level. Half casters have no spells before level 2. */
function formulaPrepared(prog, level, abilityMod) {
  if ( prog === "half" && level < 2 ) return 0;
  const part = ["half", "artificer"].includes(prog) ? Math.floor(level / 2) : prog === "third" ? Math.floor(level / 3) : level;
  return Math.max(1, part + abilityMod);
}

/**
 * Highest spell level a class can learn at its class level, from dnd5e's slot table.
 * A single class's own table rounds its caster level UP (2014 Paladin 5 = caster level 3 = 2nd-level spells; Eldritch
 * Knight 7 = 2nd-level spells). The 2014 multiclass rule rounds down, but that only sets shared slots, not what a class learns.
 */
function classMaxSpellLevel(prog, level, rules) {
  const casterLevel = prog === "full" ? level
    : prog === "half" ? (rules === "2024" ? Math.ceil(level / 2) : (level < 2 ? 0 : Math.ceil(level / 2)))
    : prog === "artificer" ? Math.ceil(level / 2)
    : prog === "third" ? (level < 3 ? 0 : Math.ceil(level / 3))
    : level;
  if ( casterLevel < 1 ) return 0;
  const row = CONFIG.DND5E.SPELL_SLOT_TABLE?.[Math.min(casterLevel, 20) - 1] ?? [];
  return row.length;
}

/** Spells a caster may pick at a spell level. */
export function optionsFor(index, caster, level) {
  return byRules(index.filter(s => s.level === level && rulesAllowed("spell", s.rules, caster.rules)
    && (caster.lists.some(l => s.classes.has(l)) || caster.expanded?.has(s.name.toLowerCase()))), caster.rules);
}

/**
 * A class's leveled spells on the sheet that count toward its prepared limit in dnd5e: added by the class or by its
 * subclass (a Savant's free spellbook spells, subclass spell choices). Always-prepared spells are left out.
 */
export function classSpellItems(actor, caster) {
  const sub = actor.classes?.[caster.identifier]?.subclass?.identifier;
  const src = new Set([`class:${caster.identifier}`, ...(sub ? [`subclass:${sub}`] : [])]);
  // Innate and at-will spells (Mystic Arcanum) aren't prepared at all.
  return actor.items.filter(i => i.type === "spell" && i.system.level > 0 && src.has(i.system.sourceItem) && i.system.prepared !== 2
    && CONFIG.DND5E.spellcasting[i.system.method || "spell"]?.prepares);
}

/** A spellbook caster's whole book: the spells learned by level plus spells copied from scrolls and other books. */
export function bookSpells(picks) {
  return [...new Set([...(picks?.spells ?? []), ...(picks?.copied ?? [])])];
}

/**
 * Prepared spells of a spellbook caster (Wizard): the player's choice, limited to spells still in the book and to the
 * prepared limit; until the player chooses, the first spells in the book.
 */
export function preparedFor(picks, caster) {
  const book = bookSpells(picks);
  const max = caster?.spells ?? 0;
  const chosen = Array.isArray(picks?.prepared) ? picks.prepared.filter(u => book.includes(u)) : book;
  return new Set(chosen.slice(0, max));
}

/** Gold and hours to copy a spell into a spellbook (PHB: 50 gp and 2 hours per spell level). */
export function copyCost(level) {
  return { gp: 50 * Math.max(level, 1), hours: 2 * Math.max(level, 1) };
}

/** Spell item data for the actor. */
export async function spellItems(draft, casterList) {
  const out = [];
  for ( const c of casterList ) {
    const picks = draft.spells?.[c.key] ?? {};
    const book = c.spellbook != null;
    const prepared = book ? preparedFor(picks, c) : null;
    const cantrips = new Set(picks.cantrips ?? []);
    const uuids = [...(picks.cantrips ?? []), ...(book ? bookSpells(picks) : picks.spells ?? [])];
    const docs = await Promise.all(uuids.map(u => fromUuid(u)));
    for ( const [n, uuid] of uuids.entries() ) {
      const doc = docs[n];
      if ( !doc ) continue;
      const data = doc.toObject();
      delete data._id;
      data.system.method = c.method;
      // Spellbook casters keep every book spell on the sheet but prepare only up to their limit.
      data.system.prepared = (!book || cantrips.has(uuid) || prepared.has(uuid)) ? 1 : 0;
      data.system.sourceItem = `class:${c.identifier}`;
      data._stats = { ...(data._stats ?? {}), compendiumSource: uuid };
      foundry.utils.setProperty(data, `flags.${MODULE_ID}.managed`, true);
      out.push(data);
    }
  }
  return out;
}

/** Spells allowed for a rule set, one per name: the character's own rule set's version first. */
export function byRules(list, rules) {
  const best = new Map();
  for ( const s of list ) {
    const k = s.name.toLowerCase();
    const cur = best.get(k);
    if ( !cur || (cur.rules !== rules && s.rules === rules) ) best.set(k, s);
  }
  return [...best.values()];
}


/**
 * When a caster can change spells, per class and rule set (PHB 2014 / 2024, TCE / EFA artificer).
 * Keys are class identifiers; Eldritch Knight and Arcane Trickster use "eldritch-knight" / "arcane-trickster".
 */
const SWAP = {
  2024: {
    bard: ["Whenever you gain a Bard level, you can replace one prepared spell.", "level"],
    sorcerer: ["Whenever you gain a Sorcerer level, you can replace one prepared spell.", "level"],
    warlock: ["Whenever you gain a Warlock level, you can replace one prepared spell.", "level"],
    "eldritch-knight": ["Whenever you gain a Fighter level, you can replace one prepared spell and one cantrip.", "level"],
    "arcane-trickster": ["Whenever you gain a Rogue level, you can replace one prepared spell and one cantrip (not Mage Hand).", "level"],
    "monster-hunter": ["Whenever you gain a Monster Hunter level, you can replace one prepared spell and one cantrip.", "level"],
    cleric: ["After a long rest you can change your whole prepared list.", "rest"],
    druid: ["After a long rest you can change your whole prepared list.", "rest"],
    wizard: ["After a long rest you can change which spellbook spells are prepared, and swap one cantrip.", "rest"],
    paladin: ["After a long rest you can replace one prepared spell.", "rest"],
    ranger: ["After a long rest you can replace one prepared spell.", "rest"],
    artificer: ["After a long rest you can change your prepared list.", "rest"],
  },
  2014: {
    bard: ["Whenever you gain a Bard level, you can replace one spell you know.", "level"],
    sorcerer: ["Whenever you gain a Sorcerer level, you can replace one spell you know.", "level"],
    warlock: ["Whenever you gain a Warlock level, you can replace one spell you know.", "level"],
    ranger: ["Whenever you gain a Ranger level, you can replace one spell you know.", "level"],
    "eldritch-knight": ["Whenever you gain a Fighter level, you can replace one spell you know.", "level"],
    "arcane-trickster": ["Whenever you gain a Rogue level, you can replace one spell you know.", "level"],
    cleric: ["After a long rest you can change your whole prepared list.", "rest"],
    druid: ["After a long rest you can change your whole prepared list.", "rest"],
    paladin: ["After a long rest you can change your whole prepared list.", "rest"],
    wizard: ["After a long rest you can change which spellbook spells are prepared.", "rest"],
    artificer: ["After a long rest you can change your prepared list.", "rest"],
  },
};
const CANTRIP_SWAP_2024 = new Set(["bard", "cleric", "druid", "sorcerer", "warlock"]);

/** The rules identity of a caster: its class, or "eldritch-knight" / "arcane-trickster" for the subclass casters. */
function swapIdent(caster) {
  const sub = caster.lists?.includes("wizard") && ["fighter", "rogue"].includes(caster.identifier)
    ? (caster.identifier === "fighter" ? "eldritch-knight" : "arcane-trickster") : null;
  return sub ?? ({ mage: "wizard", priest: "cleric" }[caster.identifier] ?? caster.identifier);
}

/** What a caster may replace when it gains a level: { spell, cantrip } (booleans). */
export function swapAllowance(caster) {
  const rules = caster.rules === "2024" ? 2024 : 2014;
  const ident = swapIdent(caster);
  const r = SWAP[rules][ident];
  return {
    spell: r?.[1] === "level",
    cantrip: rules === 2024 && !!caster.cantrips && (CANTRIP_SWAP_2024.has(ident) || ["eldritch-knight", "arcane-trickster", "monster-hunter"].includes(ident)),
  };
}

/** Plain-language swap rule for a caster: { text, when: "level" | "rest" } or null. */
export function swapRule(caster) {
  const rules = caster.rules === "2024" ? 2024 : 2014;
  const ident = swapIdent(caster);
  const r = SWAP[rules][ident];
  if ( !r ) return null;
  let text = r[0];
  if ( rules === 2024 && CANTRIP_SWAP_2024.has(ident) ) text += " You can also replace one cantrip when you gain a level.";
  if ( rules === 2014 && caster.cantrips ) text += " Cantrips are permanent (your GM may allow Cantrip Versatility at ability score levels).";
  return { text, when: r[1] };
}

