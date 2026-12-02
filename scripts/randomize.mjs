// Randomize ("Character Builder - Randomize Design.md"): fully random, legal picks for a tab's choices, ability
// scores and spells. "Fill the rest" keeps what was picked by hand; "Reroll all" starts the tab over.
// Pure helpers: the builder window decides which choices belong to the tab and runs the rounds.

import { ABILITIES } from "./util.mjs";
import { POINT_COST, POINT_BUDGET, LINES, intersection } from "./abilities.mjs";

export const randInt = (n, rng = Math.random) => Math.floor(rng() * n);
export const randomOf = (list, rng = Math.random) => list.length ? list[randInt(list.length, rng)] : undefined;

/** n distinct items from a list, in random order. */
export function sample(list, n, rng = Math.random) {
  const pool = [...list];
  const out = [];
  while ( out.length < n && pool.length ) out.push(pool.splice(randInt(pool.length, rng), 1)[0]);
  return out;
}

/** Can Randomize answer this choice? (Free-text steps and unsupported ones need a person.) */
export function canFill(c) {
  if ( c.kind === "asi" ) return true;
  if ( ["trait", "items", "subclass", "ability", "size", "open"].includes(c.kind) ) return (c.options?.length ?? 0) > 0;
  return false;
}

/**
 * Answer one choice in `choices` (the draft's choices, keyed by choice key).
 * Fill: only what's open (picks still on offer are kept). Reroll: a fresh answer.
 * @returns {boolean} whether the stored answer changed
 */
export function fillChoice(choices, c, { reroll = false, rng = Math.random } = {}) {
  if ( !canFill(c) ) return false;
  const before = JSON.stringify(choices[c.key] ?? null);
  const values = (c.options ?? []).map(o => o.value);
  if ( c.kind === "asi" ) {
    if ( !reroll && c.done ) return false;
    const cur = choices[c.key] ?? {};
    const feats = (c.feats ?? []).map(f => f.value ?? f.uuid).filter(Boolean);
    const wantFeat = c.allowFeat && feats.length && (reroll ? rng() < 0.5 : cur.type === "feat" || (!Object.keys(cur.assignments ?? {}).length && rng() < 0.5));
    if ( wantFeat ) {
      if ( reroll || !cur.uuid ) choices[c.key] = { type: "feat", uuid: randomOf(feats, rng) };
    } else {
      const asg = reroll ? {} : { ...(cur.type === "asi" ? cur.assignments ?? {} : {}) };
      let left = (c.points ?? 2) - Object.values(asg).reduce((s, v) => s + (Number(v) || 0), 0);
      const abilities = c.abilities?.length ? c.abilities : ABILITIES;
      while ( left > 0 ) {
        const ok = abilities.filter(a => (asg[a] ?? 0) < (c.cap ?? 2) && (Number(c.scores?.[a]) || 0) + (asg[a] ?? 0) < 20);
        if ( !ok.length ) break;
        const a = randomOf(ok, rng);
        asg[a] = (asg[a] ?? 0) + 1;
        left--;
      }
      choices[c.key] = { type: "asi", assignments: asg };
    }
  } else if ( ["subclass", "ability", "size"].includes(c.kind) ) {
    const cur = choices[c.key];
    if ( reroll || !values.includes(Array.isArray(cur) ? cur[0] : cur) ) choices[c.key] = randomOf(values, rng);
  } else {
    const count = Math.max(0, Number(c.count) || 0);
    const keep = reroll ? [] : (c.picked ?? []).filter(v => values.includes(v)).slice(0, count);
    const add = sample(values.filter(v => !keep.includes(v)), count - keep.length, rng);
    choices[c.key] = [...keep, ...add];
  }
  return JSON.stringify(choices[c.key] ?? null) !== before;
}

/* ---------- ability scores ---------- */

/** Point buy: spend what's left of the 27 points at random (from 8s on a reroll). */
export function randomPointBuy(scores = {}, { reroll = false, rng = Math.random } = {}) {
  const out = Object.fromEntries(ABILITIES.map(a => [a, reroll ? 8 : Math.min(15, Math.max(8, Number(scores[a]) || 8))]));
  const spent = () => ABILITIES.reduce((n, a) => n + POINT_COST[out[a]], 0);
  for ( ;; ) {
    const left = POINT_BUDGET - spent();
    const ok = ABILITIES.filter(a => out[a] < 15 && POINT_COST[out[a] + 1] - POINT_COST[out[a]] <= left);
    if ( !ok.length ) break;
    out[randomOf(ok, rng)]++;
  }
  return out;
}

/** Deal a pool of scores (by index) to the abilities: the unassigned ones only, or all of them on a reroll. */
export function randomAssign(pool, assign = {}, { reroll = false, rng = Math.random } = {}) {
  const out = {};
  const used = new Set();
  if ( !reroll ) for ( const a of ABILITIES ) {
    const i = assign[a];
    if ( i === undefined || i === null || used.has(i) || pool[i] === undefined ) continue;
    out[a] = i;
    used.add(i);
  }
  const free = sample(pool.map((_, i) => i).filter(i => !used.has(i)), pool.length, rng);
  for ( const a of ABILITIES ) if ( out[a] === undefined && free.length ) out[a] = free.shift();
  return out;
}

/** Two crossing lines of the 3×3 grid, at random. */
export function randomLines(rng = Math.random) {
  const ids = Object.keys(LINES);
  const a = randomOf(ids, rng);
  return [a, randomOf(ids.filter(b => intersection(a, b) !== null), rng)];
}

/* ---------- spells ---------- */

/**
 * Pick spells for one caster at random. `pool(level)` lists the spells it can take at a level ({ uuid, name, level });
 * `skip` holds names it already has from features; `keep` (on a reroll) uuids to keep, such as spells already on the
 * sheet at level up. Returns the caster's new picks.
 */
export function randomSpells(caster, picks = {}, pool, { reroll = false, skip = new Set(), keep = new Set(), rng = Math.random } = {}) {
  const next = { ...picks };
  const book = caster.spellbook != null;
  const kinds = [["cantrips", caster.cantrips || 0, [0]], ["spells", caster.spellbook ?? caster.spells ?? 0, Array.from({ length: Math.max(0, caster.maxLevel || 0) }, (_, i) => i + 1)]];
  for ( const [kind, max, levels] of kinds ) {
    if ( !max || !levels.length ) continue;
    const cur = (picks[kind] ?? []).filter(u => !reroll || keep.has(u));
    const other = new Set(kind === "spells" ? picks.copied ?? [] : []);
    const options = levels.flatMap(l => pool(l)).filter(s => !cur.includes(s.uuid) && !other.has(s.uuid) && !skip.has(s.name));
    next[kind] = [...cur, ...sample(options.map(s => s.uuid), Math.max(0, max - cur.length), rng)];
  }
  // A spellbook caster prepares some of the book: at random too.
  if ( book && (reroll || !Array.isArray(picks.prepared)) ) {
    const all = [...new Set([...(next.spells ?? []), ...(next.copied ?? [])])];
    next.prepared = sample(all, Math.min(caster.spells ?? 0, all.length), rng);
  }
  return next;
}
