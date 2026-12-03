export const MODULE_ID = "character-builder";

export const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

export const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"];
export const abilityLabel = a => CONFIG.DND5E.abilities[a]?.label ?? a.toUpperCase();
export const abilityAbbr = a => (CONFIG.DND5E.abilities[a]?.abbreviation ?? a).toUpperCase();
export const mod = v => Math.floor((Number(v) - 10) / 2);
export const signed = n => (n >= 0 ? `+${n}` : `${n}`);

/** A world copy of an Owned Books pack, left behind once the shared module has the same pack: skipped so books aren't doubled. */
export const shadowed = pack => pack.collection.startsWith("world.owned-") && game.packs.has(`owned-books.${pack.collection.slice(6)}`);

/** Packs that aren't books: automation modules' sample and premade items (midi-qol's sample items...). Left out of every list. */
const NOT_BOOKS = ["midi-qol", "dae", "chris-premades", "gambits-premades", "automated-conditions-5e"];
export const notABook = pack => pack.metadata?.packageType === "module" && NOT_BOOKS.includes(pack.metadata.packageName);

/**
 * Index fields for Item compendiums, shared by the builder's content and spell indexes (and the Books window, whose
 * fields are a subset). Foundry remembers one set of indexed fields per pack and reads the whole index again for any
 * other set, so every reader asks for this same list.
 */
export const ITEM_INDEX_FIELDS = ["system.source", "system.identifier", "system.classIdentifier", "system.type", "system.hd",
  "system.primaryAbility", "system.description.value", "system.prerequisites", "system.requirements",
  "system.level", "system.school", "system.properties", "system.activation", "system.range", "flags.content-porter.classes"];

export function setting(key) {
  try { return game.settings.get(MODULE_ID, key); } catch { return undefined; }
}

/** Plain text from item HTML, for card blurbs. */
export function blurb(html, n = 180) {
  const div = document.createElement("div");
  div.innerHTML = String(html ?? "")
    .replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g, "$1")   // @UUID[...]{Label} -> Label
    .replace(/@\w+\[[^\]]*\]/g, "")                // @Embed[...] and other bare enrichers
    .replace(/\[\[[^\]]*\]\]/g, "");
  div.querySelectorAll(".secret, section.secret, table, h1, h2, h3, h4, figure, img, aside").forEach(e => e.remove());
  const t = [...div.querySelectorAll("p")].map(p => p.textContent).join(" ").replace(/\s+/g, " ").trim()
    || (div.textContent ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, "")}…` : t;
}

export function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
