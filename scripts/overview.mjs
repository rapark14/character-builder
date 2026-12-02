// Build overview: a one-page summary of a previewed character (the current build or a plan's end state),
// shown side by side so a player can see where a plan takes them.

import { ABILITIES, esc, abilityAbbr, mod, signed } from "./util.mjs";

const label = (kind, k) => {
  try { return dnd5e.documents.Trait.keyLabel(`${kind}:${k}`) ?? k; } catch { return k; }
};

/**
 * Everything the overview shows, from a preview actor and its timeline.
 * @param {Actor} a            The previewed actor.
 * @param {object} result      The preview result ({ timeline }).
 * @param {object} draft       The draft that produced it (for ASI/feat picks).
 * @param {object[]} [ladder]  Character level -> class (plans), to order levels by character level.
 */
export function summarize(a, result, draft, ladder = null, nameOf = () => null) {
  if ( !a ) return null;
  const sys = a.system;
  const classes = Object.values(a.classes ?? {});
  const skills = Object.entries(sys.skills ?? {}).filter(([, s]) => s.value >= 1)
    .map(([k, s]) => ({ name: CONFIG.DND5E.skills[k]?.label ?? k, expert: s.value >= 2 })).sort((x, y) => x.name.localeCompare(y.name));
  const tools = Object.entries(sys.tools ?? {}).filter(([, t]) => t.value >= 1).map(([k, t]) => ({ name: label("tool", k), expert: t.value >= 2 }));
  const set = v => [...(v?.value ?? [])];
  const feats = a.items.filter(i => i.type === "feat" && ["feat"].includes(i.system?.type?.value)).map(i => i.name);
  const spells = {};
  for ( const sp of a.items.filter(i => i.type === "spell") ) (spells[sp.system.level] ??= new Set()).add(sp.name);
  // What each level brings: granted features and the picks made, from the preview's timeline.
  const rows = new Map();
  const keyOf = (ident, lvl) => `${ident ?? ""}|${lvl}`;
  for ( const e of result?.timeline ?? [] ) {
    if ( e.tab !== "class" || !e.level ) continue;
    const k = keyOf(e.classIdentifier, e.level);
    const row = rows.get(k) ?? { ident: e.classIdentifier, level: e.level, gains: [], picks: [] };
    if ( e.kind === "grant" ) {
      for ( const it of e.items ?? [] ) if ( it.type !== "spell" && !row.gains.includes(it.name) ) row.gains.push(it.name);
    } else if ( e.kind === "asi" ) {
      const pick = draft?.choices?.[e.key];
      if ( pick?.type === "feat" && pick.uuid ) row.picks.push(`Feat: ${nameOf(pick.uuid) ?? "chosen feat"}`);
      else {
        const inc = Object.entries(pick?.assignments ?? e.assignments ?? {}).filter(([, v]) => v).map(([ab, v]) => `${signed(v)} ${abilityAbbr(ab)}`);
        if ( inc.length ) row.picks.push(`Ability scores: ${inc.join(", ")}`);
      }
    } else if ( e.picked?.length ) {
      const names = e.picked.map(v => e.options?.find(o => o.value === v)?.label ?? nameOf(v) ?? label("skills", v));
      row.picks.push(`${e.title}: ${names.join(", ")}`);
    }
    rows.set(k, row);
  }
  const className = ident => classes.find(c => c.identifier === ident)?.name ?? "";
  let levels;
  if ( ladder?.length ) {
    // Plans: order by character level.
    levels = ladder.map(l => ({ charLevel: l.level, cls: className(l.ident), ...(rows.get(keyOf(l.ident, l.classLevel)) ?? { level: l.classLevel, gains: [], picks: [] }) }));
  } else {
    levels = [...rows.values()].sort((x, y) => x.ident === y.ident ? x.level - y.level : 0).map(r => ({ ...r, cls: className(r.ident) }));
  }
  return {
    name: a.name, level: sys.details.level,
    classes: classes.map(c => ({ name: c.name, levels: c.system.levels, subclass: c.subclass?.name ?? null })),
    species: sys.details.race?.name ?? a.items.find(i => i.type === "race")?.name ?? "",
    background: sys.details.background?.name ?? a.items.find(i => i.type === "background")?.name ?? "",
    abilities: Object.fromEntries(ABILITIES.map(k => [k, sys.abilities[k]?.value ?? 10])),
    saves: ABILITIES.filter(k => sys.abilities[k]?.proficient),
    hp: sys.attributes.hp.max, ac: sys.attributes.ac.value, prof: sys.attributes.prof,
    speed: sys.attributes.movement?.speeds?.walk ?? sys.attributes.movement?.walk ?? 0,
    skills, tools,
    languages: set(sys.traits?.languages).map(k => label("languages", k)),
    weapons: set(sys.traits?.weaponProf).map(k => label("weapon", k)),
    armor: set(sys.traits?.armorProf).map(k => label("armor", k)),
    resist: set(sys.traits?.dr),
    feats, spells, levels
  };
}

/** One overview column; `base` (the current build) marks what changed. */
export function column(s, title, base = null) {
  if ( !s ) return `<div class="cb-ov-col"><h4>${esc(title)}</h4><p class="cb-hint"><i class="fa-solid fa-spinner fa-spin"></i> Working it out…</p></div>`;
  const diff = (v, b) => base && b !== undefined && v !== b ? `<em class="cb-ov-diff">${signed(v - b)}</em>` : "";
  const newIn = (list, baseList, fn = x => x) => list.map(x => {
    const n = fn(x);
    const isNew = base && !baseList.map(fn).includes(n);
    return `<span class="cb-chip ${isNew ? "cb-ov-new" : ""}">${esc(n)}${x.expert ? ` <i class="fa-solid fa-star" data-tooltip="Expertise"></i>` : ""}</span>`;
  }).join("") || `<span class="cb-dimtext">None</span>`;
  const abil = ABILITIES.map(k => `<div class="cb-ov-ab"><span>${abilityAbbr(k)}</span><strong>${s.abilities[k]}</strong><em>${signed(mod(s.abilities[k]))}</em>${diff(s.abilities[k], base?.abilities[k])}</div>`).join("");
  const classes = s.classes.map(c => `${esc(c.name)} ${c.levels}${c.subclass ? ` <span class="cb-dimtext">(${esc(c.subclass)})</span>` : ""}`).join(" / ");
  const spellLv = Object.keys(s.spells).map(Number).sort((x, y) => x - y);
  const spells = spellLv.map(l => `<div class="cb-ov-row"><span class="cb-ov-key">${l ? `Level ${l}` : "Cantrips"}</span><span>${[...s.spells[l]].sort().map(n => {
    const isNew = base && !base.spells[l]?.has(n);
    return `<span class="cb-chip ${isNew ? "cb-ov-new" : ""}">${esc(n)}</span>`;
  }).join("")}</span></div>`).join("");
  const levels = s.levels.filter(l => l.gains.length || l.picks.length).map(l => `<div class="cb-ov-level">
      <span class="cb-level-num">${l.charLevel ?? l.level}</span>
      <div><strong>${esc(l.cls)} ${l.level}</strong>${l.gains.length ? `<div class="cb-dimtext">${esc(l.gains.join(", "))}</div>` : ""}
      ${l.picks.map(p => `<div class="cb-ov-pick"><i class="fa-solid fa-check"></i> ${esc(p)}</div>`).join("")}</div></div>`).join("");
  return `<div class="cb-ov-col">
    <h4>${esc(title)}</h4>
    <div class="cb-ov-head"><strong>Level ${s.level}</strong> · ${classes || "No class"}</div>
    <div class="cb-dimtext">${esc([s.species, s.background].filter(Boolean).join(" · "))}</div>
    <div class="cb-ov-abils">${abil}</div>
    <div class="cb-ov-stats">
      <span><b>HP</b> ${s.hp}${diff(s.hp, base?.hp)}</span><span><b>AC</b> ${s.ac}${diff(s.ac, base?.ac)}</span>
      <span><b>Prof</b> ${signed(s.prof)}</span><span><b>Speed</b> ${s.speed} ft</span></div>
    <div class="cb-ov-row"><span class="cb-ov-key">Saves</span><span>${newIn(s.saves, base?.saves ?? [], k => abilityAbbr(k))}</span></div>
    <div class="cb-ov-row"><span class="cb-ov-key">Skills</span><span>${newIn(s.skills, base?.skills ?? [], x => x.name)}</span></div>
    ${s.tools.length || base?.tools.length ? `<div class="cb-ov-row"><span class="cb-ov-key">Tools</span><span>${newIn(s.tools, base?.tools ?? [], x => x.name)}</span></div>` : ""}
    <div class="cb-ov-row"><span class="cb-ov-key">Languages</span><span>${newIn(s.languages, base?.languages ?? [])}</span></div>
    <div class="cb-ov-row"><span class="cb-ov-key">Weapons</span><span>${newIn(s.weapons, base?.weapons ?? [])}</span></div>
    <div class="cb-ov-row"><span class="cb-ov-key">Armor</span><span>${newIn(s.armor, base?.armor ?? [])}</span></div>
    ${s.resist.length ? `<div class="cb-ov-row"><span class="cb-ov-key">Resistances</span><span>${newIn(s.resist.map(r => CONFIG.DND5E.damageTypes[r]?.label ?? r), (base?.resist ?? []).map(r => CONFIG.DND5E.damageTypes[r]?.label ?? r))}</span></div>` : ""}
    <div class="cb-ov-row"><span class="cb-ov-key">Feats</span><span>${newIn(s.feats, base?.feats ?? [])}</span></div>
    ${spells ? `<h5>Spells</h5>${spells}` : ""}
    ${levels ? `<h5>Level by level</h5><div class="cb-ov-levels">${levels}</div>` : ""}
  </div>`;
}
