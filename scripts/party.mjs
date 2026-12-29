// Party overview: what the group covers, and the gaps.

import { MODULE_ID, ABILITIES, abilityAbbr } from "./util.mjs";

// Fallback roles by class identifier when an item has no role tags.
const CLASS_ROLES = {
  barbarian: ["front-line", "damage"], fighter: ["front-line", "damage"], paladin: ["front-line", "support"],
  warrior: ["front-line", "damage"], deathknight: ["front-line", "control"], "death-knight": ["front-line", "control"],
  demonhunter: ["damage", "front-line"], "demon-hunter": ["damage", "front-line"],
  rogue: ["damage", "scout"], ranger: ["damage", "scout"], hunter: ["damage", "scout"], monk: ["damage", "scout"],
  "monster-hunter": ["damage", "front-line"],
  wizard: ["control", "damage"], sorcerer: ["damage", "control"], warlock: ["damage", "face"], mage: ["damage", "control"],
  evoker: ["damage", "support"], artificer: ["support", "control"],
  cleric: ["support", "front-line"], priest: ["support", "control"], druid: ["support", "control"], shaman: ["support", "damage"],
  bard: ["support", "face"]
};
export const ROLES = { "front-line": "Front line", damage: "Damage", control: "Control", support: "Support", scout: "Scout", face: "Face" };
const KEY_SKILLS = ["prc", "ste", "ins", "inv", "arc", "per", "ath", "med", "sur", "rel", "nat"];

/** One member's coverage. */
export function profile(actor, { planned = false } = {}) {
  const skills = {};
  for ( const [k, v] of Object.entries(actor.system.skills ?? {}) ) if ( v.value > 0 ) skills[k] = v.value;
  const tools = Object.entries(actor.system.tools ?? {}).filter(([, v]) => v.value > 0).map(([k]) => k);
  const langs = [...(actor.system.traits?.languages?.value ?? [])];
  const saves = ABILITIES.filter(a => actor.system.abilities[a]?.proficient);
  const damage = new Set();
  let healing = false;
  const roles = new Set();
  const spells = [];
  for ( const item of actor.items ) {
    for ( const act of item.system.activities ?? [] ) {
      // Healing others counts; Second Wind and other self-only heals don't.
      if ( act.type === "heal" && act.range?.units !== "self" && act.target?.affects?.type !== "self" ) healing = true;
      for ( const part of act.damage?.parts ?? [] ) for ( const t of part.types ?? [] ) damage.add(t);
    }
    if ( item.type === "weapon" ) for ( const t of item.system.damage?.base?.types ?? [] ) damage.add(t);
    if ( item.type === "spell" ) spells.push(item.name);
    const tags = item.flags?.["content-porter"]?.tags ?? [];
    for ( const t of tags ) if ( ROLES[t] ) roles.add(t);
  }
  if ( !roles.size ) for ( const c of Object.values(actor.classes ?? {}) ) for ( const r of CLASS_ROLES[c.identifier] ?? [] ) roles.add(r);
  return { id: actor.id, name: actor.name, img: actor.img, planned, skills, tools, langs, saves, damage: [...damage], healing, roles: [...roles], spells };
}

/** The party's coverage and gaps from member profiles. */
export function coverage(members) {
  const C = CONFIG.DND5E;
  const who = list => list.map(m => m.name);
  const skillRows = Object.entries(C.skills).map(([k, s]) => ({
    key: k, label: s.label,
    have: members.filter(m => m.skills[k]).map(m => ({ name: m.name, expert: m.skills[k] >= 2 }))
  }));
  const toolKeys = new Set(members.flatMap(m => m.tools));
  const tools = [...toolKeys].map(k => ({ key: k, label: dnd5e.documents.Trait.keyLabel(`tool:${k}`) ?? k,
    have: who(members.filter(m => m.tools.includes(k))) }));
  const langKeys = new Set(members.flatMap(m => m.langs));
  const langs = [...langKeys].map(k => ({ key: k, label: dnd5e.documents.Trait.keyLabel(`languages:${k}`) ?? k, have: who(members.filter(m => m.langs.includes(k))) }));
  const saves = ABILITIES.map(a => ({ key: a, label: abilityAbbr(a), have: who(members.filter(m => m.saves.includes(a))) }));
  const dmgKeys = new Set(members.flatMap(m => m.damage));
  const damage = [...dmgKeys].map(k => ({ key: k, label: C.damageTypes[k]?.label ?? k, have: who(members.filter(m => m.damage.includes(k))) }));
  const roles = Object.entries(ROLES).map(([k, label]) => ({ key: k, label, have: who(members.filter(m => m.roles.includes(k))) }));
  const spellCount = {};
  for ( const m of members ) for ( const s of new Set(m.spells) ) (spellCount[s] ??= []).push(m.name);
  const overlap = Object.entries(spellCount).filter(([, n]) => n.length > 1).map(([s, n]) => ({ spell: s, have: n }));
  const gaps = [];
  if ( members.length ) {
    if ( !toolKeys.has("thief") ) gaps.push("No one has Thieves' Tools.");
    if ( !members.some(m => m.healing) ) gaps.push("No healing beyond potions.");
    for ( const k of KEY_SKILLS ) if ( !members.some(m => m.skills[k]) ) gaps.push(`No one is proficient in ${C.skills[k]?.label}.`);
    for ( const r of roles ) if ( !r.have.length ) gaps.push(`No ${r.label.toLowerCase()} role.`);
    if ( !langKeys.has("common") ) gaps.push("Nobody speaks Common.");
  }
  return { skillRows, tools, langs, saves, damage, roles, overlap, gaps };
}

export { MODULE_ID };
