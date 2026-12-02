// Books & Sources: which books the builder offers, and how strictly it keeps the 2014 and 2024 rules apart.

import { MODULE_ID, esc, shadowed, notABook } from "./util.mjs";

/** Content types the GM may open up across rule sets (classes never mix). */
export const CROSS_TYPES = {
  subclass: "Subclasses", race: "Species", background: "Backgrounds", feat: "Feats", spell: "Spells"
};

/** Rule sets a character of `charRules` may use for one content type. */
export function rulesAllowed(type, entryRules, charRules) {
  if ( entryRules === charRules ) return true;
  const cross = game.settings.get(MODULE_ID, "crossRules") ?? {};
  return !!cross[type];
}

/** Book key for an Item, Actor or Journal compendium. */
export function bookOfPack(pack) {
  const id = pack.collection;
  const m = id.match(/^(?:world|owned-books)\.owned-([a-z0-9]+)-(items|monsters|journals)$/);
  if ( m ) return m[1].toUpperCase();
  if ( id.startsWith("dnd5e.") ) return /24$/.test(id) ? "SRD 5.2" : "SRD 5.1";
  if ( id.startsWith("world.porter-pilot-") ) return null;
  return pack.metadata.packageName === "world" ? `World: ${pack.metadata.label}` : pack.metadata.packageName;
}

const TYPE_LABEL = { class: "classes", subclass: "subclasses", race: "species", background: "backgrounds", feat: "feats", spell: "spells" };
const ITEM_KINDS = new Set(["weapon", "equipment", "consumable", "tool", "loot", "container"]);

/** Every book with its packs, rule set and what it holds. */
export async function bookCatalog() {
  const books = new Map();
  for ( const pack of game.packs ) {
    if ( !["Item", "Actor", "JournalEntry"].includes(pack.documentName) || shadowed(pack) || notABook(pack) ) continue;
    const key = bookOfPack(pack);
    if ( !key || (pack.collection === "world.cb-custom-origins") ) continue;
    const b = books.get(key) ?? books.set(key, { key, title: key, packs: [], counts: {}, rules: { 2014: 0, 2024: 0 } }).get(key);
    b.packs.push(pack.collection);
    if ( /^(world|owned-books)\.owned-/.test(pack.collection) ) b.title = pack.metadata.label.replace(/:\s*(Items|Monsters|Journals)$/i, "");
    else if ( key.startsWith("SRD") ) b.title = key === "SRD 5.2" ? "System Reference Document 5.2 (2024)" : "System Reference Document 5.1 (2014)";
    if ( pack.documentName === "Actor" ) { b.counts.monsters = (b.counts.monsters ?? 0) + (await pack.getIndex()).size; continue; }
    if ( pack.documentName === "JournalEntry" ) { b.counts.chapters = (b.counts.chapters ?? 0) + (await pack.getIndex()).size; continue; }
    // Some packs store system.source as a plain value, which Foundry's field lookup can't read into.
    let index;
    try { index = await pack.getIndex({ fields: ["system.source", "system.type"] }); }
    catch { index = await pack.getIndex(); }
    for ( const e of index ) {
      // Class and species features are "feat" items too; only real feats count as feats.
      if ( (e.type === "feat") && (e.system?.type?.value !== "feat") ) continue;
      const label = TYPE_LABEL[e.type] ?? (ITEM_KINDS.has(e.type) ? "items" : null);
      if ( label ) b.counts[label] = (b.counts[label] ?? 0) + 1;
      const r = e.system?.source?.rules || (key === "SRD 5.2" ? "2024" : key === "SRD 5.1" ? "2014" : "");
      if ( r ) b.rules[r] = (b.rules[r] ?? 0) + 1;
    }
  }
  const disabled = new Set(game.settings.get(MODULE_ID, "disabledPacks") ?? []);
  return [...books.values()].filter(b => Object.keys(b.counts).length).map(b => ({ ...b,
    ruleSet: b.rules[2024] > b.rules[2014] ? "2024" : b.rules[2014] ? "2014" : "other",
    enabled: b.packs.some(p => !disabled.has(p)) }))
    .sort((a, b) => a.ruleSet.localeCompare(b.ruleSet) || a.title.localeCompare(b.title));
}

/** Short summary of what a book holds, e.g. "4 classes · 120 spells". */
export function countsLine(counts) {
  const order = ["classes", "subclasses", "species", "backgrounds", "feats", "spells", "items", "monsters", "chapters"];
  return order.filter(k => counts[k]).map(k => `${counts[k]} ${k}`).join(" · ");
}

const { ApplicationV2 } = foundry.applications.api;

export class BooksWindow extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "character-builder-books",
    classes: ["character-builder", "cui-app", "cb-books"],
    window: { title: "Books & Sources", icon: "fa-solid fa-book", resizable: true },
    position: { width: 860, height: 760 }
  };

  static open() { return new BooksWindow().render({ force: true }); }

  #bound = false;

  async _renderHTML() {
    const books = await bookCatalog();
    const gm = game.user.isGM;
    const cross = game.settings.get(MODULE_ID, "crossRules") ?? {};
    const groups = [["2024", "2024 rules"], ["2014", "2014 rules"], ["other", "Other sources"]];
    const card = b => `<label class="cb-book-card ${b.enabled ? "on" : ""}">
        ${gm ? `<input type="checkbox" data-book="${esc(b.key)}" ${b.enabled ? "checked" : ""}>` : `<i class="fa-solid ${b.enabled ? "fa-circle-check" : "fa-circle-xmark"}"></i>`}
        <div class="cb-book-body"><div class="cb-card-head"><strong>${esc(b.title)}</strong><span class="cb-book">${esc(b.key)}</span></div>
          <div class="cb-dimtext">${esc(countsLine(b.counts)) || "Empty"}</div></div>
      </label>`;
    const sections = groups.map(([r, label]) => {
      const list = books.filter(b => b.ruleSet === r);
      if ( !list.length ) return "";
      const on = list.filter(b => b.enabled).length;
      return `<section class="cb-section"><h3>${label} <span class="cb-dimtext">${on} of ${list.length} on</span>
          ${gm ? `<span class="cb-spacer"></span><button type="button" class="cui-btn cb-btn cb-ghost" data-act="all" data-rules="${r}" data-on="1">All on</button>
          <button type="button" class="cui-btn cb-btn cb-ghost" data-act="all" data-rules="${r}" data-on="0">All off</button>` : ""}</h3>
        <div class="cb-book-grid">${list.map(card).join("")}</div></section>`;
    }).join("");
    const crossHtml = `<section class="cb-section"><h3>Mixing 2014 and 2024</h3>
      <p class="cb-hint">Each character uses one rule set. Ticked types are also offered from the other rule set's books, so a 2024 character can take
        an XGE spell or an older subclass. When both versions of something exist, the one matching the character's rules is used. Older species
        used by 2024 characters drop their ability score increases (backgrounds give them instead).</p>
      <div class="cb-chips">${Object.entries(CROSS_TYPES).map(([k, l]) => gm
        ? `<label class="cb-check cb-chip"><input type="checkbox" data-cross="${k}" ${cross[k] ? "checked" : ""}> ${l}</label>`
        : `<span class="cb-chip ${cross[k] ? "" : "cb-off"}">${l}: ${cross[k] ? "both rule sets" : "own rule set only"}</span>`).join("")}</div></section>`;
    const intro = gm ? `<p class="cb-hint">Turn books on or off for the character builder. Off books are hidden from every player's builder; characters already built keep what they have.</p>`
      : `<p class="cb-hint">The books your GM has turned on for this game.</p>`;
    return `<div class="cb-books-wrap"><main class="cb-main">${intro}${crossHtml}${sections}</main></div>`;
  }

  _replaceHTML(html, content) {
    const top = content.querySelector(".cb-main")?.scrollTop ?? 0;
    content.innerHTML = html;
    const m = content.querySelector(".cb-main");
    if ( m ) m.scrollTop = top;
    if ( this.#bound || !game.user.isGM ) return;
    this.#bound = true;
    content.addEventListener("change", ev => this.#onChange(ev));
    content.addEventListener("click", ev => this.#onClick(ev));
  }

  async #setBooks(keys, on) {
    const books = await bookCatalog();
    const disabled = new Set(game.settings.get(MODULE_ID, "disabledPacks") ?? []);
    for ( const b of books.filter(b => keys.includes(b.key)) ) for ( const p of b.packs ) on ? disabled.delete(p) : disabled.add(p);
    await game.settings.set(MODULE_ID, "disabledPacks", [...disabled]);
    this.render();
  }

  async #onChange(ev) {
    const el = ev.target;
    if ( el.dataset.book ) return this.#setBooks([el.dataset.book], el.checked);
    if ( el.dataset.cross ) {
      const cross = { ...(game.settings.get(MODULE_ID, "crossRules") ?? {}), [el.dataset.cross]: el.checked };
      await game.settings.set(MODULE_ID, "crossRules", cross);
    }
  }

  async #onClick(ev) {
    const el = ev.target.closest("[data-act=all]");
    if ( !el ) return;
    const books = (await bookCatalog()).filter(b => b.ruleSet === el.dataset.rules).map(b => b.key);
    return this.#setBooks(books, el.dataset.on === "1");
  }
}
