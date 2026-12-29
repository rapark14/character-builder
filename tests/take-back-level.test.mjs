// Taking back an unused granted level. node --test tests/take-back-level.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

const any = new Proxy(class {}, { get: (t, k) => k === "prototype" ? t.prototype : any });
const notes = [];
Object.assign(globalThis, {
  foundry: { applications: { api: any, ux: any, handlebars: any }, utils: any, data: any, helpers: any },
  Hooks: { on() {}, once() {} }, CONFIG: { DND5E: {} }, ui: { notifications: { info: m => notes.push(m) } },
  game: { user: { isGM: true, name: "GM" }, settings: { get: (m, k) => ({ levelUpTrigger: "gm", levelCap: 20 })[k] } }
});
const { takeBackLevel, canLevel } = await import("../scripts/levelup.mjs");
const actor = grants => {
  const flags = { levelGrants: grants };
  return { name: "Ash", flags, system: { details: { level: 3 } }, getFlag: (m, k) => flags[k], setFlag: async (m, k, v) => { flags[k] = v; } };
};

test("removes one waiting level at a time and logs it", async () => {
  const a = actor(2);
  assert.equal(await takeBackLevel(a), 1);
  assert.ok(canLevel(a).ok);
  assert.equal(await takeBackLevel(a), 0);
  assert.equal(canLevel(a).ok, false);
  assert.equal(a.flags.log.length, 2);
  assert.equal(a.system.details.level, 3);
});

test("nothing waiting: no change, no log entry", async () => {
  for ( const n of [0, undefined] ) {
    const a = actor(n);
    assert.equal(await takeBackLevel(a), 0);
    assert.equal(a.flags.levelGrants, n);
    assert.equal(a.flags.log, undefined);
  }
});

test("players can't take back a level", async () => {
  game.user.isGM = false;
  const a = actor(1);
  await takeBackLevel(a);
  assert.equal(a.flags.levelGrants, 1);
});
