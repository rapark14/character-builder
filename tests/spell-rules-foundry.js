// Character Builder: Spell Rules Test (GM macro). Builds characters IN MEMORY only (nothing is saved), then reports
// dnd5e's spell slots and the builder's casters() numbers for each. Generated from character-builder/tests.
const { casters, spellItems } = await import(`/modules/character-builder/scripts/spells.mjs?v=${Date.now()}`);
const { formulaFor } = await import(`/modules/character-builder/scripts/preparation.mjs?v=${Date.now()}`);
const BUILDS = scope?.builds ?? [];
if (scope?.auditCharacters) {   // every character: prepared count vs the sheet limit and the builder's limit, unprepared cantrips
  return game.actors.filter(a => a.type === "character").map(a => {
    const rules = (() => { try { return JSON.parse(a.getFlag("character-builder", "draft") ?? "null")?.rules; } catch { return null; } })()
      ?? Object.values(a.classes ?? {})[0]?.system?.source?.rules ?? "2024";
    const b = Object.fromEntries(casters(a, rules).map(c => [c.key, c.spells]));
    return { name: a.name, id: a.id, classes: Object.values(a.classes ?? {}).map(c => {
        const src = c.system.spellcasting?.progression && c.system.spellcasting.progression !== "none" ? c : c.subclass;
        const p = src?.system?.spellcasting?.preparation;
        return p ? `${c.name} ${c.system.levels}: ${p.value}/${p.max} (builder ${b[c.identifier] ?? "-"})` : null;
      }).filter(Boolean),
      badCantrips: a.items.filter(i => i.type === "spell" && i.system.level === 0 && (!i.system.method || !i.system.prepared)).map(i => i.name) };
  });
}
if (scope?.listFormulas) {   // every casting class/subclass in the world's item packs, and the limit formula it gets
  const rows = [];
  for (const pk of game.packs.filter(p => p.documentName === "Item" && (p.metadata.packageType === "world" || p.metadata.packageName === "owned-books"))) {
    const idx = await pk.getIndex({ fields: ["system.spellcasting.progression"] });
    const ids = idx.filter(e => ["class", "subclass"].includes(e.type) && e.system?.spellcasting?.progression && e.system.spellcasting.progression !== "none").map(e => e._id);
    if (!ids.length) continue;
    for (const d of await pk.getDocuments({ _id__in: ids })) rows.push({ pack: pk.collection, name: d.name, type: d.type, prog: d.system.spellcasting.progression,
      current: d.system.spellcasting.preparation?.formula ?? "", formula: formulaFor(d) });
  }
  return rows;
}
const byPid = new Map();
for (const pk of game.packs.filter(p => p.documentName === "Item" && /^(world|owned-books)\.owned-.*-items$/.test(p.collection))) {
  const idx = await pk.getIndex({ fields: ["flags.content-porter.id"] });
  for (const e of idx) { const id = e.flags?.["content-porter"]?.id; if (id) byPid.set(id, `Compendium.${pk.collection}.Item.${e._id}`); }
}
if (scope?.defense) {   // Defense fighting style: +1 AC only in armor (2024 feat and 2014 option)
  const out = {};
  for (const [label, featId] of [["2024", "PHB24.feat.defense"], ["2014", "PHB14.option.defense"]]) {
    const feat = (await fromUuid(byPid.get(featId)))?.toObject();
    const mail = (await fromUuid(byPid.get(label === "2024" ? "PHB24.item.chain-mail" : "PHB14.item.chain-mail")))?.toObject();
    if (!feat || !mail) { out[label] = "missing items"; continue; }
    mail.system.equipped = true;
    const mk = items => new Actor.implementation({ name: "Defense test", type: "character", system: { abilities: { dex: { value: 14 } } }, items });
    out[label] = { change: feat.effects?.[0]?.changes?.[0]?.value, noFeatNoArmor: mk([]).system.attributes.ac.value, featNoArmor: mk([feat]).system.attributes.ac.value,
      mailNoFeat: mk([mail]).system.attributes.ac.value, featAndMail: mk([feat, mail]).system.attributes.ac.value };
  }
  return out;
}
const out = [];
for (const b of BUILDS) {
  const items = [];
  for (const [pid, levels] of b.classes) {
    const doc = await fromUuid(byPid.get(pid));
    if (!doc) { out.push({ name: b.name, error: `missing ${pid}` }); continue; }
    const d = doc.toObject();
    if (d.type === "class") d.system.levels = levels;
    // The sheet's prepared limit: the formula the module now writes on class/subclass items.
    if (["class", "subclass"].includes(d.type) && !d.system.spellcasting?.preparation?.formula) {
      const f = formulaFor(d); if (f) foundry.utils.setProperty(d, "system.spellcasting.preparation.formula", f);
    }
    items.push(d);
  }
  const actor = new Actor.implementation({ name: b.name, type: "character",
    system: { abilities: Object.fromEntries(["str", "dex", "con", "int", "wis", "cha"].map(a => [a, { value: 16 }])) }, items });

  const sp = actor.system.spells;
  const slots = [];
  for (let i = 1; i <= 9; i++) slots.push(sp[`spell${i}`]?.max ?? 0);
  while (slots.length && !slots.at(-1)) slots.pop();
  const cs = casters(actor, b.rules);
  let written = null;
  if (b.picks) {   // run the builder's spell writer on a draft: which spells end up prepared
    const u = ids => (ids ?? []).map(id => byPid.get(id)).filter(Boolean);
    const draft = { spells: Object.fromEntries(Object.entries(b.picks).map(([k, v]) => [k, { cantrips: u(v.cantrips), spells: u(v.spells), copied: u(v.copied),
      ...(v.prepared ? { prepared: u(v.prepared) } : {}) }])) };
    written = (await spellItems(draft, cs)).map(d => ({ name: d.name, prepared: d.system.prepared }));
  }
  const sheetMax = {};
  for (const c of Object.values(actor.classes ?? {})) {
    const src = (c.system.spellcasting?.progression && c.system.spellcasting.progression !== "none") ? c : c.subclass;
    if (src?.system.spellcasting?.progression && src.system.spellcasting.progression !== "none") sheetMax[c.identifier] = src.system.spellcasting.preparation.max ?? null;
  }
  out.push({ name: b.name, rules: b.rules, slots, sheetMax, pact: sp.pact?.max ? `${sp.pact.max}x L${sp.pact.level}` : "", written,
    casters: cs.map(c => ({ key: c.key, cantrips: c.cantrips, spells: c.spells, spellbook: c.spellbook, maxLevel: c.maxLevel })) });
}
return out;
