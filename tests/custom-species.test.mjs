// The custom origins compendium: what the GM's client writes to it. node --test tests/custom-species.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

String.prototype.slugify ??= function() { return this.toLowerCase().replace(/[^a-z0-9]+/g, "-"); };
const docs = new Map(), updates = [];
const pack = { locked: false, collection: "world.cb-custom-origins",
  getDocument: async id => docs.has(id) ? { update: async (data, opts) => updates.push({ id, data, opts }) } : null };
globalThis.game = { user: { isGM: true }, packs: new Map([[pack.collection, pack]]), settings: { get: () => undefined } };
globalThis.foundry ??= { utils: {} };
globalThis.Item = { create: async (data, opts) => { assert.ok(opts.keepId); docs.set(data._id, structuredClone(data)); } };

const { ensureCustomOrigins, isCustom } = await import("../scripts/origins.mjs");
await ensureCustomOrigins();
const species = rules => [...docs.values()].find(d => d.type === "race" && d.system.source.rules === rules);
const steps = d => d.system.advancement.map(a => a.type);

test("every document has a unique 16-character id", () => {
  assert.equal(docs.size, 8);
  for ( const d of docs.values() ) {
    assert.match(d._id, /^[A-Za-z0-9]{16}$/);
    const ids = d.system.advancement.map(a => a._id);
    assert.equal(new Set(ids).size, ids.length);
    for ( const id of ids ) assert.match(id, /^[A-Za-z0-9]{16}$/);
  }
});

test("only the 2014 species raises an ability; 2024 takes an origin feat", () => {
  assert.deepEqual(steps(species("2014")), ["Size", "AbilityScoreImprovement", "ItemChoice", "ItemChoice"]);
  assert.deepEqual(steps(species("2024")), ["Size", "ItemChoice", "ItemChoice"]);
  assert.equal(species("2014").system.advancement.at(-1).configuration.restriction.subtype, "");
  assert.equal(species("2024").system.advancement.at(-1).configuration.restriction.subtype, "origin");
});

test("darkvision-or-skill offers two features that exist, of the same rules", () => {
  for ( const rules of ["2014", "2024"] ) {
    const pool = species(rules).system.advancement.find(a => a.configuration.pool?.length).configuration.pool.map(p => docs.get(p.uuid.split(".").pop()));
    assert.equal(pool.length, 2);
    for ( const f of pool ) { assert.equal(f.system.source.rules, rules); assert.equal(f.system.type.value, "race"); assert.ok(isCustom(f)); }
    assert.equal(pool[0].effects.length, 1);
    assert.deepEqual(steps(pool[1]), ["Trait"]);
  }
});

test("a second run refreshes in place and leaves effects alone", async () => {
  await ensureCustomOrigins();
  assert.equal(docs.size, 8);
  assert.equal(updates.length, 8);
  assert.ok(updates.every(u => !("effects" in u.data)));
});
