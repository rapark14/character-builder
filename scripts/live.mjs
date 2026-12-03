// Live state between players' builders and the GM: what each builder is showing right now.

import { MODULE_ID } from "./util.mjs";

export const SOCKET = `module.${MODULE_ID}`;

/** actorId -> { actorId, userId, userName, tab, open, line, level, closed, at } */
export const liveState = new Map();

const lastSent = new Map();

/** Tell the GM (and any watchers) what this builder shows. Throttled per actor. */
export function broadcast(state) {
  const key = state.actorId;
  const payload = { type: "state", ...state, userId: game.user.id, userName: game.user.name, at: Date.now() };
  const sig = JSON.stringify({ ...payload, at: 0 });
  if ( lastSent.get(key) === sig ) return;
  lastSent.set(key, sig);
  liveState.set(key, payload);
  game.socket.emit(SOCKET, payload);
  Hooks.callAll(`${MODULE_ID}.live`, payload);
}

export function receive(msg) {
  if ( msg.type !== "state" ) return false;
  liveState.set(msg.actorId, msg);
  Hooks.callAll(`${MODULE_ID}.live`, msg);
  return true;
}

/** Builder status kept on the actor: draft, submitted, returned, approved, applied. */
export function statusOf(actor) {
  const flag = actor.getFlag(MODULE_ID, "status");
  if ( actor.getFlag(MODULE_ID, "applied") ) return flag || "applied";
  // A character made on the sheet, never through the builder (opening the builder on it doesn't change that).
  if ( actor.items?.some(i => i.type === "class") && !["submitted", "returned", "approved"].includes(flag) ) return "sheet";
  if ( flag ) return flag;
  if ( !actor.getFlag(MODULE_ID, "draft") && actor.system?.details?.level ) return "sheet";
  return "draft";
}

export const STATUS_LABEL = { draft: "Building", submitted: "Waiting for GM", returned: "Sent back", approved: "Approved", applied: "In play", sheet: "Made on the sheet" };

/** Players who own the actor (not GMs). */
export function playersOf(actor) {
  return game.users.filter(u => !u.isGM && actor.testUserPermission(u, "OWNER"));
}
