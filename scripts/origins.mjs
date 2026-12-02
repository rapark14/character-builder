// Custom origins: a build-your-own background for each rule set, kept in a small world compendium.
// The GM's client creates (or refreshes) it; the builder only offers it when the GM turns it on.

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

/** Create or refresh the custom origins compendium (GM only). */
export async function ensureCustomOrigins() {
  if ( !game.user.isGM ) return;
  let pack = game.packs.get(CUSTOM_PACK);
  if ( !pack ) pack = await foundry.documents.collections.CompendiumCollection.createCompendium({
    type: "Item", label: "Custom Origins", name: "cb-custom-origins", package: "world" });
  const locked = pack.locked;
  if ( locked ) await pack.configure({ locked: false });
  for ( const rules of ["2024", "2014"] ) {
    const data = backgroundData(rules);
    const existing = await pack.getDocument(data._id);
    if ( existing ) await existing.update(data, { recursive: false, diff: false });
    else await Item.create(data, { pack: pack.collection, keepId: true });
  }
  if ( locked ) await pack.configure({ locked: true });
}

export function isCustom(entry) {
  return entry?.pack === CUSTOM_PACK || !!entry?.flags?.[MODULE_ID]?.custom;
}
