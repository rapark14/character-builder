// Custom origins: a build-your-own background and species for each rule set, kept in a small world compendium.
// The GM's client creates (or refreshes) them; the builder only offers each when the GM turns it on.

import { MODULE_ID } from "./util.mjs";

export const CUSTOM_PACK = "world.cb-custom-origins";
const ABILS = ["str", "dex", "con", "int", "wis", "cha"];

function backgroundData(rules) {
  const is24 = rules === "2024";
  const id = is24 ? "cbCustomBg2024xx" : "cbCustomBg2014xx";   // Foundry ids are 16 characters
  const adv = (n, data) => ({ _id: `${id.slice(0, 12)}${n}`, value: {}, hint: "", ...data });
  const advancement = [];
  if ( is24 ) advancement.push(adv("0001", { type: "AbilityScoreImprovement", level: 0, title: "Background Ability Score Improvement",
    hint: "Increase one score by 2 and another by 1, or three scores by 1.",
    configuration: { points: 3, cap: 2, fixed: Object.fromEntries(ABILS.map(a => [a, 0])), locked: [] } }));
  advancement.push(adv("0002", { type: "Trait", level: 0, title: "Skill Proficiencies",
    configuration: { mode: "default", allowReplacements: false, grants: [], choices: [{ count: 2, pool: ["skills:*"] }] }, value: { chosen: [] } }));
  advancement.push(adv("0003", { type: "Trait", level: 0, title: is24 ? "Tool Proficiency" : "Tools or Languages",
    configuration: { mode: "default", allowReplacements: false, grants: [], choices: [{ count: is24 ? 1 : 2, pool: is24 ? ["tool:*"] : ["tool:*", "languages:*"] }] },
    value: { chosen: [] } }));
  if ( is24 ) advancement.push(adv("0004", { type: "ItemChoice", level: 0, title: "Origin Feat", value: { added: {}, replaced: {} },
    configuration: { choices: { 0: { count: 1, replacement: false } }, allowDrops: true, type: "feat", pool: [], sorting: "a", spell: null,
      restriction: { type: "feat", subtype: "origin", level: "", list: [], school: [] } } }));
  const text = is24
    ? `<p>A background you write yourself, with your GM. Name it, then choose:</p><ul><li>Ability scores: +2 to one and +1 to another, or +1 to three.</li><li>Two skill proficiencies.</li><li>One tool proficiency.</li><li>One origin feat.</li><li>Equipment: 50 GP to spend.</li></ul>`
    : `<p>A background you write yourself, with your GM (Player's Handbook, "Customizing a Background"). Name it, then choose:</p><ul><li>Two skill proficiencies.</li><li>Two tool or language proficiencies, in any mix.</li><li>A feature from any background, agreed with your GM.</li><li>Equipment: 10 GP, or a package agreed with your GM.</li></ul>`;
  return { _id: id, name: "Custom Background", type: "background", img: `modules/${MODULE_ID}/assets/custom-background.png`,
    system: { identifier: `custom-background-${rules}`, description: { value: text }, source: { rules, book: "Custom", custom: "" },
      advancement, startingEquipment: [], wealth: is24 ? "50" : "10" },
    flags: { [MODULE_ID]: { custom: true } } };
}

/**
 * A build-your-own species, on the pattern of Tasha's Custom Lineage: size, a feat, and darkvision or a skill. The 2014
 * one adds +2 to an ability; 2024 characters get their increases from the background, and an origin feat here.
 * Returns the two features it offers first, then the species.
 */
function speciesData(rules) {
  const is24 = rules === "2024";
  const uuid = id => `Compendium.${CUSTOM_PACK}.Item.${id}`;
  const speciesId = `cbCustomSp${rules}xx`, visionId = `cbCustomDv${rules}xx`, skillId = `cbCustomSk${rules}xx`;
  const adv = (id, n, data) => ({ _id: `${id.slice(0, 12)}${n}`, level: 0, value: {}, hint: "", ...data });
  const source = { rules, book: "Custom", custom: "" };
  const flags = { [MODULE_ID]: { custom: true } };
  const feature = (_id, name, img, text, extra = {}) => ({ _id, name, type: "feat", img, flags,
    system: { identifier: name.slugify(), description: { value: text }, source, type: { value: "race", subtype: "" }, advancement: extra.advancement ?? [] },
    ...(extra.effects ? { effects: extra.effects } : {}) });

  const vision = feature(visionId, "Darkvision", "icons/magic/perception/eye-ringed-green.webp",
    "<p>You have darkvision with a range of 60 feet.</p>",
    { effects: [{ name: "Darkvision", img: "icons/magic/perception/eye-ringed-green.webp", transfer: true, disabled: false,
      system: { changes: [{ key: "system.attributes.senses.ranges.darkvision", type: "upgrade", value: "60", priority: 20 }] } }] });
  const skill = feature(skillId, "Skilled Heritage", "icons/skills/trades/academics-study-reading-book.webp",
    "<p>You are proficient in one skill of your choice.</p>",
    { advancement: [adv(skillId, "0001", { type: "Trait", title: "Skill Proficiency", value: { chosen: [] },
      configuration: { mode: "default", allowReplacements: false, grants: [], choices: [{ count: 1, pool: ["skills:*"] }] } })] });

  const choice = (n, title, hint, pool, restriction) => adv(speciesId, n, { type: "ItemChoice", title, hint, value: { added: {}, replaced: {} },
    configuration: { choices: { 0: { count: 1, replacement: false } }, allowDrops: !pool.length, type: "feat", pool: pool.map(id => ({ uuid: uuid(id) })),
      sorting: "a", spell: null, restriction: { level: "", list: [], school: [], ...restriction } } });
  const advancement = [adv(speciesId, "0001", { type: "Size", title: "Size", configuration: { sizes: ["sm", "med"] }, value: { size: "" } })];
  if ( !is24 ) advancement.push(adv(speciesId, "0002", { type: "AbilityScoreImprovement", title: "Ability Score Increase",
    hint: "Increase one score by 2 (or, if your GM agrees, two scores by 1).",
    configuration: { points: 2, cap: 2, fixed: Object.fromEntries(ABILS.map(a => [a, 0])), locked: [] } }));
  advancement.push(choice("0003", "Darkvision or a Skill", "", [visionId, skillId], { type: "race", subtype: "" }));
  advancement.push(choice("0004", is24 ? "Origin Feat" : "Feat", is24 ? "" : "Any feat whose prerequisites you meet.", [], { type: "feat", subtype: is24 ? "origin" : "" }));

  const text = `<p>A species you write yourself, with your GM. Name it, then choose:</p><ul><li>Size: Small or Medium.</li>${
    is24 ? "" : "<li>Ability scores: +2 to one.</li>"}<li>Darkvision (60 feet) or one skill proficiency.</li><li>One ${is24 ? "origin " : ""}feat${
    is24 ? "" : " whose prerequisites you meet"}.</li></ul><p>You are a humanoid with a walking speed of 30 feet.</p>`;
  const species = { _id: speciesId, name: "Custom Species", type: "race", img: "icons/environment/people/commoner.webp", flags,
    system: { identifier: "custom-species", description: { value: text }, source, advancement,
      movement: { speeds: { walk: "30" }, units: "ft" }, type: { value: "humanoid", subtype: "", custom: "" } } };
  return [vision, skill, species];
}

/** Create or refresh the custom origins compendium (GM only). */
export async function ensureCustomOrigins() {
  if ( !game.user.isGM ) return;
  let pack = game.packs.get(CUSTOM_PACK);
  if ( !pack ) pack = await foundry.documents.collections.CompendiumCollection.createCompendium({
    type: "Item", label: "Custom Origins", name: "cb-custom-origins", package: "world" });
  const locked = pack.locked;
  if ( locked ) await pack.configure({ locked: false });
  for ( const rules of ["2024", "2014"] ) {
    for ( const data of [backgroundData(rules), ...speciesData(rules)] ) {
      const existing = await pack.getDocument(data._id);
      const { effects, ...refresh } = data;   // effects are made once, with the item
      if ( existing ) await existing.update(refresh, { recursive: false, diff: false });
      else await Item.create(data, { pack: pack.collection, keepId: true });
    }
  }
  if ( locked ) await pack.configure({ locked: true });
}

export function isCustom(entry) {
  return entry?.pack === CUSTOM_PACK || !!entry?.flags?.[MODULE_ID]?.custom;
}
