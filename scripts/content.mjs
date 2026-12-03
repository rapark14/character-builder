// Index of everything the builder can offer, read from Item compendiums and filtered by rule set.
// (The GM Library window from the spec will replace the simple pack setting later.)

import { MODULE_ID, setting, shadowed, notABook, ITEM_INDEX_FIELDS } from "./util.mjs";
import { rulesAllowed } from "./books.mjs";

const FIELDS = ITEM_INDEX_FIELDS;

let cache = null;

export function clearContent() { cache = null; }

/** Every Item compendium's index, read once (one load shared by everything that asks while it runs). */
export function contentIndex() {
  cache ??= buildIndex().catch(err => { cache = null; throw err; });
  return cache;
}

async function buildIndex() {
  const disabled = new Set(setting("disabledPacks") ?? []);
  const entries = [];
  // The Phase 0 pilot packs duplicate the full PHB 2024 port.
  const packs = game.packs.filter(pack => pack.documentName === "Item" && !disabled.has(pack.collection) && !shadowed(pack) && !notABook(pack)
    && !pack.collection.startsWith("world.porter-pilot-") && (pack.visible || game.user.isGM));
  // All packs at once, with the spell list's fields too: Foundry keeps one set of indexed fields per pack, so asking
  // for the same set here and in the spell index lets the second one reuse the index instead of reading it again.
  const indexes = await Promise.all(packs.map(pack => pack.getIndex({ fields: ITEM_INDEX_FIELDS })));
  for ( const [n, pack] of packs.entries() ) {
    const index = indexes[n];
    for ( const e of index ) {
      if ( !["class", "subclass", "race", "background", "feat"].includes(e.type) ) continue;
      entries.push({ ...e, uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`, pack: pack.collection,
        packLabel: pack.metadata.label, rules: e.system?.source?.rules || inferRules(e, pack),
        book: e.system?.source?.book || bookFromPack(pack) });
    }
  }
  return entries;
}

function inferRules(entry, pack) {
  // dnd5e's legacy SRD packs predate the rules field.
  const id = pack.collection;
  if ( /24$|2024|\.(classes|races|backgrounds|subclasses|classfeatures)$/.test(id) ) return id.includes("24") ? "2024" : "2014";
  return "2014";
}

function bookFromPack(pack) {
  const id = pack.collection;
  if ( id.startsWith("dnd5e.") ) return id.includes("24") ? "SRD 5.2" : "SRD 5.1";
  return pack.metadata.label;
}

/** Entries of a type for one rule set, de-duplicated by identifier with the GM's preferred source first. */
export async function options(type, rules, { classIdentifier } = {}) {
  const all = await contentIndex();
  let list = all.filter(e => e.type === type && rulesAllowed(type, e.rules, rules));
  if ( classIdentifier ) list = list.filter(e => e.system?.classIdentifier === classIdentifier);
  // Reprints: the SRD copy steps aside when an owned book has the same thing. Different owned books
  // (e.g. the PHB Druid and the World of Warcraft Druid) both stay, told apart by their book badge.
  const byId = new Map();
  for ( const e of list ) {
    const id = e.system?.identifier || e.name.slugify();
    (byId.get(id) ?? byId.set(id, []).get(id)).push(e);
  }
  const order = setting("sourceOrder") ?? [];
  const rank = e => { const i = order.indexOf(e.pack); return i !== -1 ? i : 1000; };
  const out = [];
  for ( let group of byId.values() ) {
    // Both rule sets offered: the version matching the character's rules wins.
    const same = group.filter(e => e.rules === rules);
    if ( same.length ) group = same;
    const owned = group.filter(e => !e.pack.startsWith("dnd5e."));
    const keep = owned.length ? owned : group;
    // Same book twice (shouldn't happen) -> keep the preferred one.
    const seen = new Map();
    for ( const e of keep.sort((a, b) => rank(a) - rank(b)) ) if ( !seen.has(e.book) ) seen.set(e.book, e);
    out.push(...seen.values());
  }
  return out.sort((a, b) => a.name.localeCompare(b.name) || String(a.book).localeCompare(String(b.book)));
}

/** General feats a 2024 ASI may swap for (category general, rule set matches). */
export async function generalFeats(rules) {
  // 2024: general feats (no origin feats, fighting styles or epic boons at an ASI). 2014 feats have no category.
  return (await options("feat", rules)).filter(e => e.system?.type?.value === "feat"
    && ((e.rules === "2014") || ["general", ""].includes(e.system?.type?.subtype ?? "")));
}

/** Every feat of a rule set (origin, general, fighting style, epic boon…), for GM grants. */
export async function allFeats(rules) {
  return (await options("feat", rules)).filter(e => e.system?.type?.value === "feat");
}

export function rulesOfDoc(doc) {
  return doc?.system?.source?.rules || (doc?.pack?.includes("24") ? "2024" : "2014");
}

Hooks.on("updateCompendium", () => clearContent());
Hooks.on("createItem", (item) => { if ( item.pack ) clearContent(); });
export { FIELDS, MODULE_ID };
