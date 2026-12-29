// Species (GM): every species in the books the builder offers, ticked = playable. Unticking excludes it.
// Saved as world setting "excludedSpecies" (lower-case names), so a species is excluded from every book that has it.
// Module Settings -> Character Builder -> Species.

import { MODULE_ID, esc } from "./util.mjs";
import { contentIndex } from "./content.mjs";
import { isCustom } from "./origins.mjs";

const { ApplicationV2 } = foundry.applications.api;

/** Every species name in the active books: [{ key, name, books: ["PHB 2024", ...], rules: ["2024"], img }], sorted. */
export async function speciesCatalog() {
  const by = new Map();
  for ( const e of await contentIndex() ) {
    if ( e.type !== "race" || isCustom(e) ) continue;   // the custom species has its own setting
    const key = e.name.trim().toLowerCase();
    const s = by.get(key) ?? by.set(key, { key, name: e.name.trim(), books: new Set(), rules: new Set(), img: e.img }).get(key);
    s.books.add(e.book); s.rules.add(e.rules);
  }
  return [...by.values()].map(s => ({ ...s, books: [...s.books].sort(), rules: [...s.rules].sort() })).sort((a, b) => a.name.localeCompare(b.name));
}

export const excludedSpecies = () => new Set((game.settings.get(MODULE_ID, "excludedSpecies") ?? []).map(n => String(n).toLowerCase()));

/**
 * Before 0.1.2 the GM typed the allowed species ("Orc, Tauren"; each name matched species starting with it). Turn that
 * into the exclusions once, then clear it. Lead GM only.
 */
export async function migrateAllowedSpecies() {
  if ( !game.user.isGM || game.users.activeGM?.id !== game.user.id ) return;
  const typed = String(game.settings.get(MODULE_ID, "allowedSpecies") ?? "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  if ( !typed.length ) return;
  const all = await speciesCatalog();
  const out = all.filter(s => !typed.some(a => s.key.startsWith(a))).map(s => s.key);
  await game.settings.set(MODULE_ID, "excludedSpecies", [...new Set([...excludedSpecies(), ...out])]);
  await game.settings.set(MODULE_ID, "allowedSpecies", "");
  ui.notifications.info(`Character Builder: your allowed species list is now ${out.length} excluded species (Module Settings → Species).`);
}

export class SpeciesWindow extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "character-builder-species",
    classes: ["character-builder", "cui-app", "cb-books", "cb-species-window"],
    window: { title: "Playable Species", icon: "fa-solid fa-person", resizable: true },
    position: { width: 760, height: 720 }
  };

  static open() { return new SpeciesWindow().render({ force: true }); }

  filter = "";
  #bound = false;

  async _renderHTML() {
    const list = await speciesCatalog();
    const out = excludedSpecies();
    const allowed = list.filter(s => !out.has(s.key)).length;
    const card = s => `<label class="cb-book-card cb-species-card ${out.has(s.key) ? "" : "on"}" data-name="${esc(s.key)}">
        <input type="checkbox" data-species="${esc(s.key)}" ${out.has(s.key) ? "" : "checked"}>
        ${s.img ? `<img src="${esc(s.img)}" alt="">` : ""}
        <div class="cb-book-body"><strong>${esc(s.name)}</strong>
          <div class="cb-dimtext">${esc(s.books.join(", "))}${s.rules.length ? ` · ${esc(s.rules.join(" / "))}` : ""}</div></div>
      </label>`;
    return `<div class="cb-books-wrap"><main class="cb-main">
      <p class="cb-hint">Every species in the books the builder offers (Books &amp; Sources). Untick the ones players can't choose; a species is excluded
        from every book that has it. Characters already built keep theirs.</p>
      <div class="cb-species-bar">
        <div class="cb-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Search species" value="${esc(this.filter)}" data-filter></div>
        <span class="cb-dimtext">${allowed} of ${list.length} playable</span><span class="cb-spacer"></span>
        <button type="button" class="cui-btn cb-btn cb-ghost" data-all="1">Allow all</button>
        <button type="button" class="cui-btn cb-btn cb-ghost" data-all="0">Exclude all</button>
      </div>
      <div class="cb-book-grid">${list.map(card).join("") || `<p class="cb-hint">No species in the active books.</p>`}</div>
    </main></div>`;
  }

  _replaceHTML(html, content) {
    const top = content.querySelector(".cb-main")?.scrollTop ?? 0;
    content.innerHTML = html;
    const m = content.querySelector(".cb-main");
    if ( m ) m.scrollTop = top;
    this.#applyFilter(content);
    if ( this.#bound ) return;
    this.#bound = true;
    content.addEventListener("input", ev => {
      if ( !ev.target.matches("[data-filter]") ) return;
      this.filter = ev.target.value;
      this.#applyFilter(content);
    });
    content.addEventListener("change", async ev => {
      const key = ev.target.dataset.species;
      if ( !key ) return;
      const out = excludedSpecies();
      ev.target.checked ? out.delete(key) : out.add(key);
      await game.settings.set(MODULE_ID, "excludedSpecies", [...out]);
      this.render();
    });
    content.addEventListener("click", async ev => {
      const b = ev.target.closest("[data-all]");
      if ( !b ) return;
      // Only the species shown by the search, so "Exclude all" after searching "elf" excludes the elves.
      const shown = [...content.querySelectorAll(".cb-species-card:not([hidden])")].map(c => c.dataset.name);
      const out = excludedSpecies();
      for ( const k of shown ) b.dataset.all === "1" ? out.delete(k) : out.add(k);
      await game.settings.set(MODULE_ID, "excludedSpecies", [...out]);
      this.render();
    });
  }

  #applyFilter(content) {
    const f = this.filter.trim().toLowerCase();
    for ( const c of content.querySelectorAll(".cb-species-card") ) c.hidden = !!f && !c.dataset.name.includes(f);
  }
}
