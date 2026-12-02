// Ability score generation methods.

import { ABILITIES } from "./util.mjs";

export const METHODS = {
  pointbuy: { label: "Point Buy", icon: "fa-coins", hint: "Spend 27 points. Every score starts at 8; 15 is the highest you can buy." },
  array: { label: "Standard Array", icon: "fa-list-ol", hint: "Assign 15, 14, 13, 12, 10 and 8, one to each ability." },
  roll: { label: "Roll 4d6", icon: "fa-dice", hint: "Roll 4d6 six times, drop the lowest die each time, then assign the results. Rolled in chat so the table sees it." },
  grid: { label: "3×3 Grid", icon: "fa-table-cells", hint: "Roll nine scores into a 3×3 grid (4d6 drop lowest, in chat). Pick two lines that cross: rows, columns or diagonals. The shared score counts twice, giving six scores to assign." },
  manual: { label: "Manual", icon: "fa-pen", hint: "Type any scores. The GM decides whether this is allowed." }
};

export const ARRAY = [15, 14, 13, 12, 10, 8];
export const POINT_COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const POINT_BUDGET = 27;

export function pointsSpent(scores) {
  return ABILITIES.reduce((n, a) => n + (POINT_COST[scores[a] ?? 8] ?? 0), 0);
}

/* ---------- 3x3 grid ---------- */

// Cell indexes 0..8, row-major.
export const LINES = {
  r0: { label: "Top row", cells: [0, 1, 2] },
  r1: { label: "Middle row", cells: [3, 4, 5] },
  r2: { label: "Bottom row", cells: [6, 7, 8] },
  c0: { label: "Left column", cells: [0, 3, 6] },
  c1: { label: "Middle column", cells: [1, 4, 7] },
  c2: { label: "Right column", cells: [2, 5, 8] },
  d0: { label: "Diagonal ↘", cells: [0, 4, 8] },
  d1: { label: "Diagonal ↙", cells: [2, 4, 6] }
};

/** Shared cell of two lines, or null when they don't cross. */
export function intersection(a, b) {
  if ( !LINES[a] || !LINES[b] || a === b ) return null;
  const shared = LINES[a].cells.filter(c => LINES[b].cells.includes(c));
  return shared.length === 1 ? shared[0] : null;
}

/** The six scores two crossing lines give: both lines, with the shared cell counted twice. */
export function gridScores(grid, a, b) {
  if ( intersection(a, b) === null ) return null;
  return [...LINES[a].cells, ...LINES[b].cells].map(c => grid[c]);
}

/* ---------- rolling ---------- */

export async function rollScores(count, flavor) {
  const rolls = [];
  for ( let i = 0; i < count; i++ ) rolls.push(await new Roll("4d6kh3").evaluate());
  // Read the totals first: ChatMessage.create serializes the rolls array in place.
  const totals = rolls.map(r => r.total);
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker(), rolls: [...rolls], flavor,
    content: `<div class="cb-chat-roll"><strong>${flavor}</strong><div class="cb-chat-grid ${count === 9 ? "cb-nine" : ""}">${totals.map(t => `<span>${t}</span>`).join("")}</div></div>`
  });
  return totals;
}

/**
 * Scores the method produces (before assignment), and whether the current assignment is complete.
 * @returns {{pool: number[]|null, scores: object, complete: boolean, problem: string|null}}
 */
export function evaluate(ab) {
  const method = ab?.method ?? "pointbuy";
  const scores = { ...(ab?.scores ?? {}) };
  if ( method === "pointbuy" ) {
    for ( const a of ABILITIES ) scores[a] ??= 8;
    const spent = pointsSpent(scores);
    return { pool: null, scores, complete: spent === POINT_BUDGET, spent,
      problem: spent > POINT_BUDGET ? `${spent - POINT_BUDGET} points over budget` : spent < POINT_BUDGET ? `${POINT_BUDGET - spent} points left to spend` : null };
  }
  if ( method === "manual" ) {
    const complete = ABILITIES.every(a => Number(scores[a]) >= 1);
    return { pool: null, scores, complete, problem: complete ? null : "Enter all six scores" };
  }
  let pool = null;
  if ( method === "array" ) pool = ARRAY;
  if ( method === "roll" ) pool = ab?.rolled ?? null;
  if ( method === "grid" ) pool = (ab?.grid && ab?.lines?.length === 2) ? gridScores(ab.grid, ...ab.lines) : null;
  if ( !pool ) return { pool, scores: {}, complete: false, problem: method === "grid" ? (ab?.grid ? "Pick two crossing lines" : "Roll the grid") : "Roll your scores" };
  // Assignment maps ability -> index into the pool; each index used once.
  const assign = ab?.assign ?? {};
  const used = new Set();
  const out = {};
  for ( const a of ABILITIES ) {
    const i = assign[a];
    if ( i === undefined || i === null || used.has(i) || pool[i] === undefined ) continue;
    used.add(i);
    out[a] = pool[i];
  }
  const complete = ABILITIES.every(a => out[a]);
  return { pool, scores: out, complete, problem: complete ? null : "Assign a score to every ability" };
}
