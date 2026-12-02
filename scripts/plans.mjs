// Level 1-20 plans: a character can keep several plans and mark one active. A plan says which class each
// future character level goes to, and holds the picks for those levels under the same keys the builder
// uses for its draft (`<source uuid>|<advancement id>|<level>`), so a planned pick can be matched to the
// live choice at level up. Plans live in one actor flag, stored as a JSON string like the draft.

import { MODULE_ID } from "./util.mjs";

export function readPlans(actor) {
  const raw = actor.getFlag(MODULE_ID, "plans");
  let p = null;
  if ( typeof raw === "string" ) { try { p = JSON.parse(raw); } catch { p = null; } }
  return { active: p?.active ?? null, list: Array.isArray(p?.list) ? p.list : [] };
}

export function writePlans(actor, plans) {
  return actor.setFlag(MODULE_ID, "plans", JSON.stringify(plans));
}

export function newPlan(name, draft) {
  return { id: foundry.utils.randomID(), name, created: Date.now(), levels: {}, choices: {}, spellsAt: {} };
}

/** The character level the draft (or applied build) is at. */
export function draftLevel(draft) {
  return (draft.classes ?? []).reduce((n, c) => n + (c.levels ?? 0), 0);
}

/** Planned class per character level, from the level after the build up to the plan's last level. */
export function plannedLevels(plan, from) {
  const out = [];
  const last = Math.max(0, ...Object.keys(plan?.levels ?? {}).map(Number));
  for ( let l = from + 1; l <= last; l++ ) {
    if ( !plan.levels[l] ) break;
    out.push({ level: l, uuid: plan.levels[l] });
  }
  return out;
}

/** The build at the end of the plan: today's classes plus every planned level (new classes in the order they're taken). */
export function planClasses(draft, plan) {
  const classes = (draft.classes ?? []).map(c => ({ ...c }));
  for ( const { uuid } of plannedLevels(plan, draftLevel(draft)) ) {
    const c = classes.find(x => x.uuid === uuid);
    if ( c ) c.levels += 1;
    else classes.push({ uuid, levels: 1 });
  }
  return classes;
}

/** Class level reached at each planned character level: [{ level, uuid, classLevel }]. */
export function planLadder(draft, plan) {
  const counts = Object.fromEntries((draft.classes ?? []).map(c => [c.uuid, c.levels]));
  return plannedLevels(plan, draftLevel(draft)).map(p => ({ ...p, classLevel: (counts[p.uuid] = (counts[p.uuid] ?? 0) + 1) }));
}

/**
 * A draft that runs the whole plan: the real build's picks, overlaid with the plan's picks.
 * Spells: today's spells plus every level's planned spells.
 */
export function planDraft(draft, plan) {
  const d = foundry.utils.deepClone(draft);
  d.classes = planClasses(draft, plan);
  d.choices = { ...(draft.choices ?? {}), ...foundry.utils.deepClone(plan.choices ?? {}) };
  d.spells = foundry.utils.deepClone(draft.spells ?? {});
  for ( const byClass of Object.values(plan.spellsAt ?? {}) ) {
    for ( const [k, kinds] of Object.entries(byClass ?? {}) ) {
      d.spells[k] ??= {};
      for ( const [kind, list] of Object.entries(kinds ?? {}) ) d.spells[k][kind] = [...new Set([...(d.spells[k][kind] ?? []), ...list])];
    }
  }
  // Planning doesn't roll hit points.
  d.hp = { method: "avg" };
  return d;
}

/** Store back only what the plan adds: picks that differ from the real build. (Spells are written per level directly.) */
export function syncPlan(plan, pd, draft) {
  const base = draft.choices ?? {};
  plan.choices = Object.fromEntries(Object.entries(pd.choices ?? {})
    .filter(([k, v]) => v !== undefined && JSON.stringify(base[k]) !== JSON.stringify(v)));
  delete plan.spells;   // early plans kept one flat list; spells are planned per level now
  plan.updated = Date.now();
}

/** Spells a plan picked for one caster at one character level: { cantrips: [], spells: [] }. */
export function plannedSpellsAt(plan, level, key) {
  const p = plan?.spellsAt?.[level]?.[key] ?? {};
  return { cantrips: p.cantrips ?? [], spells: p.spells ?? [] };
}

/** Every spell a plan picked for one caster before a character level, with the level it was planned for. */
export function plannedSpellsBefore(plan, level, key) {
  const out = [];
  for ( const [l, byClass] of Object.entries(plan?.spellsAt ?? {}) ) {
    if ( Number(l) >= level ) continue;
    for ( const u of [...(byClass?.[key]?.cantrips ?? []), ...(byClass?.[key]?.spells ?? [])] ) out.push({ uuid: u, level: Number(l) });
  }
  return out;
}

/** The values a plan picked for one choice key, as a flat list (feat uuids, trait keys, option uuids...). */
export function plannedValues(plan, key) {
  const v = plan?.choices?.[key];
  if ( v === undefined || v === null ) return null;
  if ( Array.isArray(v) ) return v;
  if ( typeof v === "string" ) return [v];
  if ( v.type === "feat" ) return v.uuid ? [v.uuid] : [];
  return [];
}
