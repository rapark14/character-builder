// Level up support: multiclass prerequisites, the level-up gate, history snapshots, chat card, changelog.

import { MODULE_ID, esc, abilityLabel, setting } from "./util.mjs";
import { convertCharacter, needsConversion } from "./convert.mjs";

/* ---------- multiclass prerequisites ---------- */

/** Ability requirement to multiclass into or out of a class: { mode: "any"|"all", list: [{str: 13}], text }. */
export function prereqFor(classDoc) {
  const p = classDoc?.flags?.["content-porter"]?.entry?.multiclass?.prereq;
  if ( p?.abilities && (p.abilities.any ?? p.abilities.all)?.length ) {
    return { mode: p.abilities.any ? "any" : "all", list: p.abilities.any ?? p.abilities.all, text: p.text };
  }
  const pa = classDoc?.system?.primaryAbility;
  const vals = [...(pa?.value ?? [])];
  if ( !vals.length ) return null;
  return { mode: pa.all ? "all" : "any", list: vals.map(a => ({ [a]: 13 })),
    text: `${vals.map(abilityLabel).join(pa.all ? " and " : " or ")} 13` };
}

export function meets(actor, req) {
  if ( !req ) return true;
  const ok = d => Object.entries(d).every(([a, v]) => (actor.system.abilities[a]?.value ?? 0) >= v);
  return req.mode === "all" ? req.list.every(ok) : req.list.some(ok);
}

/** Why the actor can't multiclass into this class, or null if it can. */
export function multiclassBlock(actor, classDoc) {
  const into = prereqFor(classDoc);
  if ( !meets(actor, into) ) return `Needs ${into.text}`;
  for ( const cls of Object.values(actor.classes ?? {}) ) {
    const out = prereqFor(cls);
    if ( !meets(actor, out) ) return `Your ${cls.name} needs ${out.text} to multiclass`;
  }
  return null;
}

/* ---------- gate ---------- */

/** Whether the character may level up now: { ok, reason }. */
export function canLevel(actor) {
  const level = actor.system.details.level ?? 0;
  const cap = setting("levelCap") || 20;
  if ( level >= cap ) return { ok: false, reason: `Level ${cap} is the campaign's cap.` };
  const mode = setting("levelUpTrigger") ?? "xp";
  if ( mode === "anytime" ) return { ok: true };
  if ( mode === "gm" ) {
    const grants = actor.getFlag(MODULE_ID, "levelGrants") ?? 0;
    return grants > 0 ? { ok: true, grant: true } : { ok: false, reason: "Your GM hasn't granted a level yet." };
  }
  const xp = actor.system.details.xp?.value ?? 0;
  const need = CONFIG.DND5E.CHARACTER_EXP_LEVELS?.[level] ?? Infinity;
  return xp >= need ? { ok: true } : { ok: false, reason: `${need - xp} more XP to reach level ${level + 1} (${xp} / ${need}).` };
}

/* ---------- GM level grants ---------- */

/** Levels this character can still be granted before the cap (its level plus grants already waiting). */
export function grantRoom(actor) {
  const cap = setting("levelCap") || 20;
  return Math.max(0, cap - (actor.system.details.level ?? 0) - (actor.getFlag(MODULE_ID, "levelGrants") ?? 0));
}

/** Grant `count` levels to each actor (GM only), up to the cap. Logs it and whispers the owners a card
 *  with a button that opens the Level Up tab. Returns the names granted to and those skipped at the cap. */
export async function grantLevels(actors, count = 1) {
  const granted = [], capped = [], converted = [], failed = [];
  for ( const actor of actors ) {
    // A character made on the sheet is taken over by the builder first, so the level can be taken there.
    if ( needsConversion(actor) ) {
      const r = await convertCharacter(actor, { quiet: true }).catch(err => ({ ok: false, notes: [err.message] }));
      if ( !r.ok ) { failed.push(`${actor.name} (${r.notes.join(" ")})`); continue; }
      converted.push(actor.name);
      for ( const n of r.notes ) ui.notifications.warn(`${actor.name}: ${n}`);
    }
    const n = Math.min(count, grantRoom(actor));
    if ( n < 1 ) { capped.push(actor.name); continue; }
    const waiting = (actor.getFlag(MODULE_ID, "levelGrants") ?? 0) + n;
    await actor.setFlag(MODULE_ID, "levelGrants", waiting);
    await log(actor, n === 1 ? "GM granted a level." : `GM granted ${n} levels.`);
    granted.push(n === count ? actor.name : `${actor.name} (only ${n}, the cap)`);
    const owners = game.users.filter(u => !u.isGM && actor.testUserPermission(u, "OWNER")).map(u => u.id);
    const content = `<div class="cb-grant-card"><p><i class="fa-solid fa-arrow-up-right-dots"></i>
      <strong>${esc(actor.name)}</strong> can level up${waiting > 1 ? ` (${waiting} levels waiting)` : ""}.</p>
      <button type="button" class="cb-open-levelup" data-actor-id="${actor.id}"><i class="fa-solid fa-hat-wizard"></i> Level up now</button></div>`;
    await ChatMessage.create({ content, speaker: { alias: "Character Builder" }, whisper: [...owners, ...game.users.filter(u => u.isGM).map(u => u.id)] });
  }
  if ( converted.length ) ui.notifications.info(`Now using the Character Builder: ${converted.join(", ")}.`);
  if ( failed.length ) ui.notifications.error(`Not granted, couldn't convert: ${failed.join("; ")}.`);
  if ( granted.length ) ui.notifications.info(`Granted ${count === 1 ? "a level" : `${count} levels`} to ${granted.join(", ")}.`);
  if ( capped.length ) ui.notifications.warn(`At the level cap (counting levels already waiting): ${capped.join(", ")}.`);
  return { granted, capped };
}

/** Take back one granted level the character hasn't used yet (GM only). The sheet isn't touched: a level already
 *  taken is undone from its snapshot on the Level Up tab. Returns the levels still waiting. */
export async function takeBackLevel(actor) {
  if ( !game.user.isGM ) return;
  const waiting = actor.getFlag(MODULE_ID, "levelGrants") ?? 0;
  if ( waiting < 1 ) { ui.notifications.info(`${actor.name} has no granted levels waiting.`); return 0; }
  const left = waiting - 1;
  await actor.setFlag(MODULE_ID, "levelGrants", left);
  await log(actor, "GM took back a granted level.");
  ui.notifications.info(`Took back a level from ${actor.name}${left ? ` (${left} still waiting)` : ""}.`);
  return left;
}

/* ---------- history ---------- */

const HISTORY_MAX = 12;

export async function snapshot(actor, label) {
  const data = actor.toObject();
  if ( data.flags?.[MODULE_ID] ) { delete data.flags[MODULE_ID].history; delete data.flags[MODULE_ID].log; }
  const hist = [...(actor.getFlag(MODULE_ID, "history") ?? [])];
  hist.push({ at: Date.now(), by: game.user.id, label, level: actor.system.details.level, data: JSON.stringify(data) });
  while ( hist.length > HISTORY_MAX ) hist.shift();
  await actor.setFlag(MODULE_ID, "history", hist);
}

/** Put the actor back exactly as a snapshot had it, and drop the snapshots after it. */
export async function restore(actor, index) {
  const hist = [...(actor.getFlag(MODULE_ID, "history") ?? [])];
  const entry = hist[index];
  if ( !entry ) return;
  const data = JSON.parse(entry.data);
  await actor.deleteEmbeddedDocuments("Item", actor.items.map(i => i.id), { isAdvancement: true });
  await actor.update({ name: data.name, img: data.img, system: data.system }, { recursive: false, diff: false });
  if ( data.items?.length ) await actor.createEmbeddedDocuments("Item", data.items, { keepId: true, isAdvancement: true });
  const own = data.flags?.[MODULE_ID] ?? {};
  for ( const k of ["draft", "applied", "levelGrants"] ) if ( k in own ) await actor.setFlag(MODULE_ID, k, own[k]);
  await actor.setFlag(MODULE_ID, "history", hist.slice(0, index));
  await log(actor, `Restored to "${entry.label}" (level ${entry.level}).`);
}

/* ---------- changelog & chat ---------- */

export async function log(actor, text) {
  const list = [...(actor.getFlag(MODULE_ID, "log") ?? [])];
  list.push({ at: Date.now(), by: game.user.name, text });
  while ( list.length > 200 ) list.shift();
  await actor.setFlag(MODULE_ID, "log", list);
}

/** Post the level-up card: new level, what was gained, HP. */
export async function levelCard(actor, before, className) {
  const gained = actor.items.filter(i => !before.ids.has(i.id));
  const feats = gained.filter(i => ["feat", "subclass"].includes(i.type)).map(i => i.name);
  const spells = gained.filter(i => i.type === "spell").map(i => i.name);
  const hp = (actor.system.attributes.hp.max ?? 0) - before.hp;
  const level = actor.system.details.level;
  const content = `<div class="cb-levelcard">
    <h3><i class="fa-solid fa-arrow-up-right-dots"></i> ${esc(actor.name)} reached level ${level}</h3>
    <p class="cb-levelcard-class">${esc(className)}${hp ? ` · <strong>+${hp} HP</strong>` : ""}</p>
    ${feats.length ? `<p><strong>Gained:</strong> ${feats.map(esc).join(", ")}</p>` : ""}
    ${spells.length ? `<p><strong>Spells:</strong> ${spells.map(esc).join(", ")}</p>` : ""}
  </div>`;
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content });
  return { feats, spells, hp, level };
}
