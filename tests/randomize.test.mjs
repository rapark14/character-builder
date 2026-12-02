// node tests/randomize.test.mjs
import assert from "node:assert/strict";
import * as R from "../scripts/randomize.mjs";
import { POINT_COST } from "../scripts/abilities.mjs";
let n = 0;
const t = (name, fn) => { fn(); n++; console.log(`ok - ${name}`); };
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

t("sample and canFill", () => {
  assert.equal(R.sample([1, 2, 3], 5).length, 3);
  assert.equal(new Set(R.sample([1, 2, 3, 4, 5, 6], 4)).size, 4);
  assert.ok(R.canFill({ kind: "trait", options: [{ value: "a" }] }));
  assert.ok(!R.canFill({ kind: "open", options: [] }), "free text needs a person");
  assert.ok(!R.canFill({ kind: "unsupported" }));
});

t("trait choices: fill keeps hand picks, reroll replaces", () => {
  const c = { key: "k", kind: "trait", count: 2, picked: ["skills:arc"], options: ["skills:arc", "skills:his", "skills:ins", "skills:med"].map(value => ({ value })) };
  const ch = { k: ["skills:arc"] };
  assert.ok(R.fillChoice(ch, c));
  assert.equal(ch.k.length, 2); assert.equal(ch.k[0], "skills:arc");
  for ( let i = 0; i < 20; i++ ) { const x = {}; R.fillChoice(x, c, { reroll: true }); assert.equal(x.k.length, 2); assert.equal(new Set(x.k).size, 2); }
  const stale = { key: "k", kind: "trait", count: 1, picked: ["gone"], options: [{ value: "a" }] };
  const y = {}; R.fillChoice(y, stale); assert.deepEqual(y.k, ["a"], "a pick no longer offered doesn't count");
  const done = { k: ["skills:arc", "skills:his"] };
  assert.ok(!R.fillChoice(done, { ...c, picked: ["skills:arc", "skills:his"] }), "nothing open, nothing changes");
});

t("single picks: subclass, ability, size", () => {
  const c = { key: "s", kind: "subclass", count: 1, picked: [], options: [{ value: "u1" }, { value: "u2" }] };
  const ch = {}; R.fillChoice(ch, c); assert.ok(["u1", "u2"].includes(ch.s));
  const kept = { s: "u2" }; assert.ok(!R.fillChoice(kept, { ...c, picked: ["u2"] }));
  R.fillChoice(kept, c, { reroll: true, rng: () => 0 }); assert.equal(kept.s, "u1");
});

t("ASI or feat", () => {
  const base = { key: "a", kind: "asi", count: 1, points: 2, cap: 2, abilities: ["str", "dex"], scores: { str: 19, dex: 10 }, allowFeat: true, feats: [{ value: "f1" }], done: false };
  let ch = {}; R.fillChoice(ch, base, { rng: seq(0.9, 0) });   // 0.9: not a feat
  assert.equal(ch.a.type, "asi");
  assert.equal((ch.a.assignments.str ?? 0) + (ch.a.assignments.dex ?? 0), 2);
  assert.ok((ch.a.assignments.str ?? 0) <= 1, "never past 20");
  ch = {}; R.fillChoice(ch, base, { rng: () => 0.1 }); assert.deepEqual(ch.a, { type: "feat", uuid: "f1" });
  ch = { a: { type: "asi", assignments: { dex: 1 } } }; R.fillChoice(ch, base, { rng: () => 0.1 });
  assert.equal(ch.a.type, "asi", "a half-spent ASI is finished, not turned into a feat");
  assert.equal(ch.a.assignments.dex + (ch.a.assignments.str ?? 0), 2);
  assert.ok(!R.fillChoice({ a: {} }, { ...base, done: true }), "done stays");
  ch = {}; R.fillChoice(ch, { ...base, allowFeat: false }); assert.equal(ch.a.type, "asi");
});

t("point buy spends all 27", () => {
  for ( let i = 0; i < 30; i++ ) {
    const s = R.randomPointBuy({}, { reroll: true });
    const spent = Object.values(s).reduce((n, v) => n + POINT_COST[v], 0);
    assert.ok(spent >= 26 && spent <= 27, `spent ${spent}`);
    assert.ok(Object.values(s).every(v => v >= 8 && v <= 15));
  }
  const kept = R.randomPointBuy({ str: 15, dex: 15, con: 15 });
  assert.equal(kept.str, 15); assert.equal(kept.dex, 15); assert.equal(kept.con, 15);
});

t("dealing a pool and grid lines", () => {
  const pool = [15, 14, 13, 12, 10, 8];
  const a = R.randomAssign(pool, {}, { reroll: true });
  assert.deepEqual(Object.values(a).sort(), [0, 1, 2, 3, 4, 5]);
  const b = R.randomAssign(pool, { str: 0, dex: 0 });
  assert.equal(b.str, 0); assert.notEqual(b.dex, 0); assert.equal(new Set(Object.values(b)).size, 6);
  for ( let i = 0; i < 20; i++ ) { const [x, y] = R.randomLines(); assert.notEqual(x, y); }
});

t("spells", () => {
  const idx = [{ uuid: "c1", name: "Light", level: 0 }, { uuid: "c2", name: "Fire Bolt", level: 0 }, { uuid: "c3", name: "Mage Hand", level: 0 },
    { uuid: "s1", name: "Shield", level: 1 }, { uuid: "s2", name: "Sleep", level: 1 }, { uuid: "s3", name: "Magic Missile", level: 1 }, { uuid: "s4", name: "Web", level: 2 }];
  const pool = l => idx.filter(s => s.level === l);
  const wiz = { cantrips: 2, spellbook: 3, spells: 2, maxLevel: 1 };
  const p = R.randomSpells(wiz, { cantrips: ["c1"] }, pool, { skip: new Set(["Fire Bolt"]) });
  assert.deepEqual(p.cantrips, ["c1", "c3"], "keeps Light, skips the granted Fire Bolt");
  assert.equal(p.spells.length, 3); assert.ok(!p.spells.includes("s4"), "only levels it can cast");
  assert.equal(p.prepared.length, 2); assert.ok(p.prepared.every(u => p.spells.includes(u)));
  const r = R.randomSpells(wiz, { cantrips: ["c1", "c2"], spells: ["s1"] }, pool, { reroll: true, keep: new Set(["s1"]) });
  assert.ok(r.spells.includes("s1"), "spells already on the sheet stay on a level-up reroll");
  const sorc = R.randomSpells({ cantrips: 0, spells: 1, maxLevel: 1 }, {}, pool);
  assert.equal(sorc.spells.length, 1); assert.equal(sorc.prepared, undefined);
});

console.log(`\n${n} groups passed`);
