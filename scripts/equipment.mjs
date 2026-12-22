// Starting equipment, read from dnd5e's own startingEquipment entries on the class and background.

import { MODULE_ID } from "./util.mjs";

const baseIndex = new Map();
async function baseItem(uuid) {
  if ( !baseIndex.has(uuid) ) baseIndex.set(uuid, fromUuid(uuid));
  return baseIndex.get(uuid);
}

/** Items a category entry ("any martial weapon", "a gaming set", "a holy symbol") can become. */
export async function categoryOptions(entry) {
  const C = CONFIG.DND5E;
  const key = entry.key ?? "";
  let ids = {};
  if ( entry.type === "weapon" ) ids = C.weaponIds;
  else if ( entry.type === "armor" ) ids = C.armorIds;
  else if ( entry.type === "tool" ) ids = C.toolIds;
  else if ( entry.type === "focus" ) ids = C.focusTypes[key]?.itemIds ?? {};
  if ( ids[key] ) return [await describe(ids[key])].filter(Boolean);
  const out = [];
  // Every base item of the category at once ("any martial weapon" is a few dozen documents).
  for ( const d of await Promise.all(Object.values(ids).map(describe)) ) {
    if ( !d ) continue;
    const t = d.typeValue ?? "";
    const ok = entry.type === "focus" ? true
      : entry.type === "weapon" ? (!key || (key === "sim" && t.startsWith("simple")) || (key === "mar" && t.startsWith("martial")) || t === key)
      : entry.type === "armor" ? (!key || t === key)
      : entry.type === "tool" ? (!key || t === key)
      : false;
    if ( ok ) out.push(d);
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

async function describe(uuid) {
  const doc = await baseItem(uuid);
  if ( !doc ) return null;
  return { uuid: doc.uuid ?? uuid, name: doc.name, img: doc.img, typeValue: doc.system?.type?.value };
}

/** The class (original class only) and background that bring starting equipment. */
export async function sources(draft, loadItem) {
  const out = [];
  const cls = draft.classes?.[0];
  if ( cls?.uuid ) out.push({ key: "class", doc: await loadItem(cls.uuid) });
  if ( draft.background ) out.push({ key: "background", doc: await loadItem(draft.background) });
  return out.filter(s => s.doc).map(s => ({ ...s, label: s.doc.name,
    entries: (s.doc.system.startingEquipment ?? []).filter(e => !e.group).sort((a, b) => a.sort - b.sort),
    wealth: s.doc.system.wealth || "" }));
}

/** Walk the entries with the player's picks: { items: [{uuid, count}], currency: {gp: n}, open: number }. */
export function resolve(entries, pick = {}) {
  const items = [];
  const currency = {};
  let open = 0;
  const walk = list => {
    for ( const e of list ) {
      if ( e.type === "OR" ) {
        const kids = e.children;
        const chosen = kids.find(k => k._id === pick.or?.[e._id]) ?? (kids.length === 1 ? kids[0] : null);
        if ( !chosen ) { open += 1; continue; }
        walk([chosen]);
      } else if ( e.type === "AND" ) walk(e.children);
      else if ( e.type === "linked" ) items.push({ uuid: e.key, count: e.count || 1 });
      else if ( e.type === "currency" ) currency[e.key] = (currency[e.key] ?? 0) + (e.count || 0);
      else {
        const uuid = pick.cat?.[e._id];
        if ( uuid ) items.push({ uuid, count: e.count || 1 });
        else open += 1;
      }
    }
  };
  walk(entries);
  return { items, currency, open };
}

/** Item data and currency to add to the actor for the chosen equipment. */
export async function equipmentData(srcs, draft) {
  const items = [];
  const currency = {};
  for ( const s of srcs ) {
    if ( draft.skipped?.includes(`equip|${s.key}`) ) continue;   // "Skip this decision": nothing from this source
    const pick = draft.equipment?.[s.key] ?? {};
    if ( pick.mode === "gold" ) {
      const gp = Number(pick.gold ?? s.wealth);
      if ( gp ) currency.gp = (currency.gp ?? 0) + gp;
      continue;
    }
    const r = resolve(s.entries, pick);
    for ( const [k, v] of Object.entries(r.currency) ) currency[k] = (currency[k] ?? 0) + v;
    const docs = await Promise.all(r.items.map(it => fromUuid(it.uuid)));
    for ( const [n, it] of r.items.entries() ) {
      const doc = docs[n];
      if ( !doc ) continue;
      const data = doc.toObject();
      delete data._id;
      data.system.quantity = (data.system.quantity ?? 1) * it.count;
      // Starting armor, shields and weapons go on equipped, as on D&D Beyond.
      if ( ["weapon", "equipment"].includes(data.type) && ("equipped" in (data.system ?? {}) || data.type === "weapon") ) data.system.equipped = true;
      data._stats = { ...(data._stats ?? {}), compendiumSource: it.uuid };
      foundry.utils.setProperty(data, `flags.${MODULE_ID}.managed`, true);
      items.push(data);
    }
  }
  return { items, currency };
}
