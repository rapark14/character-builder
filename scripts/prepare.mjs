// Prepare Spells: the daily step for classes that change prepared spells after a long rest.
//
//   Whole list   2014 Cleric, Druid, Paladin, Artificer; 2024 Cleric, Druid, Artificer: pick any spells from the class list,
//                up to the prepared limit, of levels the class can cast.
//   One swap     2024 Paladin and Ranger: replace one prepared spell with another.
//   Spellbook    Wizard (both rule sets): prepare spells from the spellbook, up to the limit.
// Always-prepared spells (domain, oath, circle...) are listed and never count against the limit.
// Opens after a long rest for the character's player, and from the sheet header.

import { MODULE_ID, esc } from "./util.mjs";
import { spellIndex, casters, optionsFor, swapRule, bookSpells, classSpellItems } from "./spells.mjs";

const { ApplicationV2 } = foundry.applications.api;

const ONE_SWAP_2024 = new Set(["paladin", "ranger"]);

function readDraft(actor) {
  const raw = actor.getFlag(MODULE_ID, "draft");
  if ( typeof raw === "string" ) { try { return JSON.parse(raw); } catch { return null; } }
  return null;
}

/** The rule set a character uses: the builder draft's, else its first class's. */
function rulesOf(actor) {
  return readDraft(actor)?.rules ?? Object.values(actor.classes ?? {})[0]?.system?.source?.rules ?? "2024";
}

/** Casters on this actor that prepare after a long rest, with how they may change: "all" | "one" | "book". */
export function dailyCasters(actor) {
  if ( !actor || actor.type !== "character" ) return [];
  const rules = rulesOf(actor);
  return casters(actor, rules).filter(c => swapRule(c)?.when === "rest" && c.maxLevel > 0).map(c => ({
    ...c, mode: c.spellbook != null ? "book" : (rules === "2024" && ONE_SWAP_2024.has(c.identifier) ? "one" : "all")
  }));
}

/** A class's spells on the sheet: { prepared: uuid[], always: Item[], book: uuid[], items: Map<uuid, Item> }. */
function sheetSpells(actor, c) {
  const mine = classSpellItems(actor, c);
  const items = new Map(mine.map(i => [i._stats?.compendiumSource ?? i.uuid, i]));
  const always = actor.items.filter(i => i.type === "spell" && i.system.level > 0 && i.system.prepared === 2);
  return { items, always, prepared: mine.filter(i => i.system.prepared === 1).map(i => i._stats?.compendiumSource ?? i.uuid),
    book: mine.map(i => i._stats?.compendiumSource ?? i.uuid) };
}

export class PrepareWindow extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    classes: ["character-builder", "cui-app", "cb-prepare-window"],
    window: { title: "Prepare Spells", icon: "fa-solid fa-book-open", resizable: true },
    position: { width: 760, height: 720 }
  };

  static open(actor) {
    if ( !dailyCasters(actor).length ) return ui.notifications.info(`${actor.name} has no class that prepares spells after a long rest.`);
    const id = `cb-prepare-${actor.id}`;
    const open = foundry.applications.instances.get(id);
    if ( open ) return open.render({ force: true });
    return new PrepareWindow({ id, actor }).render({ force: true });
  }

  constructor(options) {
    super(options);
    this.actor = options.actor;
    this.sel = {};          // caster key -> Set of prepared uuids being edited
    this.start = {};        // caster key -> Set as it was when the window opened
    this.level = {};        // caster key -> spell level shown
    this.search = {};
    this.#bound = false;
  }

  #bound;

  get title() { return `Prepare Spells: ${this.actor.name}`; }

  async _prepareContext() {
    this.idx = await spellIndex();
    this.list = dailyCasters(this.actor);
    for ( const c of this.list ) {
      if ( this.sel[c.key] ) continue;
      const s = sheetSpells(this.actor, c);
      this.sel[c.key] = new Set(s.prepared);
      this.start[c.key] = new Set(s.prepared);
    }
    return {};
  }

  async _renderHTML() {
    const blocks = this.list.map(c => this.#block(c)).join("");
    const changed = this.list.some(c => !sameSet(this.sel[c.key], this.start[c.key]));
    return `<div class="cb-prepare-wrap"><main class="cb-main">
      <p class="cb-hint">Choose today's prepared spells. They take effect now; you can change them again after your next long rest.</p>
      ${blocks}
      <section class="cb-section"><div class="cb-apply">
        <button type="button" class="cui-btn cb-btn cb-primary cb-big" data-act="save" ${changed ? "" : "disabled"}><i class="fa-solid fa-check"></i> Prepare these spells</button>
        <button type="button" class="cui-btn cb-btn cb-ghost" data-act="reset" ${changed ? "" : "disabled"}>Undo changes</button>
      </div></section></main></div>`;
  }

  #block(c) {
    const s = sheetSpells(this.actor, c);
    const sel = this.sel[c.key];
    const start = this.start[c.key];
    const byUuid = u => this.idx.find(x => x.uuid === u) ?? (s.items.get(u) ? { uuid: u, name: s.items.get(u).name, level: s.items.get(u).system.level, img: s.items.get(u).img } : null);
    const removed = [...start].filter(u => !sel.has(u));
    const added = [...sel].filter(u => !start.has(u));
    const full = sel.size >= c.spells;
    // "one": a single replacement per long rest: once one is dropped and one added, the rest is locked.
    const oneLocked = c.mode === "one" && removed.length >= 1;
    // "one": beyond filling empty slots (e.g. right after a level up), only one new spell may come in.
    const canAdd = u => !full && (c.mode !== "one" || added.length < 1 + Math.max(0, c.spells - start.size));
    const canDrop = u => !(c.mode === "one" && start.has(u) && removed.length >= 1 && !removed.includes(u));
    const rule = c.mode === "one" ? "You can replace one prepared spell after each long rest."
      : c.mode === "book" ? "Prepare spells from your spellbook. Spells you don't prepare stay in the book."
      : "Prepare any spells from your class list, of levels you can cast.";
    const chosen = [...sel].map(byUuid).filter(Boolean).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
    const chips = chosen.map(sp => `<button type="button" class="cb-chip cb-prep on" data-act="toggle" data-key="${c.key}" data-uuid="${sp.uuid}" ${canDrop(sp.uuid) ? "" : "disabled"}
        data-tooltip="Unprepare"><i class="fa-solid fa-circle-check"></i>${esc(sp.name)} <em>${sp.level}</em>${start.has(sp.uuid) ? "" : ` <span class="cb-tag">new</span>`}</button>`).join("");
    const always = s.always.map(i => `<span class="cb-chip"><i class="fa-solid fa-lock"></i>${esc(i.name)} <em>${i.system.level}</em></span>`).join("");

    // The pool to choose from: the spellbook, or the class list by level.
    let pool;
    const lvl = this.level[c.key] ?? 1;
    const q = (this.search[c.key] ?? "").toLowerCase();
    if ( c.mode === "book" ) {
      const draft = readDraft(this.actor);
      const book = new Set([...s.book, ...bookSpells(draft?.spells?.[c.key])]);
      pool = [...book].map(byUuid).filter(Boolean);
    } else pool = optionsFor(this.idx, c, lvl);
    pool = pool.filter(sp => sp.level > 0 && sp.level <= c.maxLevel && (!q || sp.name.toLowerCase().includes(q)))
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
    const alwaysNames = new Set(s.always.map(i => i.name.toLowerCase()));
    const rows = pool.map(sp => {
      const on = sel.has(sp.uuid);
      const isAlways = alwaysNames.has(sp.name.toLowerCase());
      const disabled = isAlways || (on ? !canDrop(sp.uuid) : !canAdd(sp.uuid));
      return `<div class="cb-option ${on ? "on" : ""}"><button type="button" class="cb-option-pick" data-act="toggle" data-key="${c.key}" data-uuid="${sp.uuid}" ${disabled ? "disabled" : ""}>
        <i class="fa-${on ? "solid fa-circle-check" : "regular fa-circle"}"></i><img src="${esc(sp.img ?? "")}" alt=""><strong>${esc(sp.name)}</strong>
        <span class="cb-spell-meta">${c.mode === "book" ? `Level ${sp.level}` : ""}${sp.concentration ? ` <span class="cb-tag">C</span>` : ""}${sp.ritual ? ` <span class="cb-tag">R</span>` : ""}${isAlways ? ` <span class="cb-dimtext">always prepared</span>` : ""}</span>
        <span class="cb-book">${esc(sp.book ?? "")}</span></button></div>`;
    }).join("");
    const pills = c.mode === "book" ? "" : `<div class="cb-pills">${Array.fromRange(c.maxLevel, 1).map(l =>
      `<button type="button" class="cb-pill ${lvl === l ? "on" : ""}" data-act="level" data-key="${c.key}" data-value="${l}">Level ${l}</button>`).join("")}</div>`;
    const summary = (removed.length || added.length) ? `<p class="cb-hint">${removed.length ? `Dropping ${removed.map(u => esc(byUuid(u)?.name ?? "?")).join(", ")}. ` : ""}${added.length ? `Adding ${added.map(u => esc(byUuid(u)?.name ?? "?")).join(", ")}.` : ""}</p>` : "";
    return `<section class="cb-section"><h3>${esc(c.name)} <span class="cb-status ${sel.size >= c.spells ? "done" : "todo"}">${sel.size} / ${c.spells} prepared</span></h3>
      <p class="cb-hint"><i class="fa-solid fa-arrow-right-arrow-left"></i> ${rule}${oneLocked && added.length ? " Today's swap is chosen." : ""}</p>
      <div class="cb-chips">${chips || `<span class="cb-dimtext">Nothing prepared.</span>`}</div>
      ${always ? `<p class="cb-hint">Always prepared (not counted):</p><div class="cb-chips">${always}</div>` : ""}
      ${summary}
      ${pills}
      <div class="cb-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Search spells" value="${esc(this.search[c.key] ?? "")}" data-act="search" data-key="${c.key}"></div>
      <div class="cb-options">${rows || `<p class="cb-empty">No spells here.</p>`}</div></section>`;
  }

  _replaceHTML(html, content) {
    const top = content.querySelector(".cb-main")?.scrollTop ?? 0;
    const focus = document.activeElement?.dataset?.act === "search" ? document.activeElement.dataset.key : null;
    content.innerHTML = html;
    const m = content.querySelector(".cb-main");
    if ( m ) m.scrollTop = top;
    if ( focus ) { const el = content.querySelector(`input[data-act="search"][data-key="${focus}"]`); el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); }
    if ( this.#bound ) return;
    this.#bound = true;
    content.addEventListener("click", ev => this.#onClick(ev));
    content.addEventListener("input", ev => {
      const el = ev.target;
      if ( el.dataset.act !== "search" ) return;
      this.search[el.dataset.key] = el.value;
      this.render();
    });
  }

  async #onClick(ev) {
    const el = ev.target.closest("[data-act]");
    if ( !el || el.disabled ) return;
    const { act, key } = el.dataset;
    if ( act === "level" ) { this.level[key] = Number(el.dataset.value); return this.render(); }
    if ( act === "toggle" ) {
      const sel = this.sel[key];
      const u = el.dataset.uuid;
      sel.has(u) ? sel.delete(u) : sel.add(u);
      return this.render();
    }
    if ( act === "reset" ) { for ( const k of Object.keys(this.sel) ) this.sel[k] = new Set(this.start[k]); return this.render(); }
    if ( act === "save" ) return this.#save();
  }

  async #save() {
    const a = this.actor;
    const draft = readDraft(a);
    const create = [], del = [], upd = [], lines = [];
    for ( const c of this.list ) {
      const sel = this.sel[c.key];
      const start = this.start[c.key];
      if ( sameSet(sel, start) ) continue;
      const s = sheetSpells(a, c);
      const name = u => this.idx.find(x => x.uuid === u)?.name ?? s.items.get(u)?.name ?? "a spell";
      const removed = [...start].filter(u => !sel.has(u));
      const added = [...sel].filter(u => !start.has(u));
      if ( c.mode === "book" ) {
        // Spellbook spells stay on the sheet; only their prepared state changes.
        for ( const [u, item] of s.items ) {
          const want = sel.has(u) ? 1 : 0;
          if ( item.system.prepared !== 2 && item.system.prepared !== want ) upd.push({ _id: item.id, "system.prepared": want });
        }
        for ( const u of added.filter(u => !s.items.has(u)) ) create.push(await spellData(u, c, 1));
        if ( draft ) draft.spells = { ...(draft.spells ?? {}), [c.key]: { ...(draft.spells?.[c.key] ?? {}), prepared: [...sel] } };
      } else {
        // Spells the builder added leave the sheet; others (a subclass's or feature's) are only unprepared.
        for ( const u of removed ) {
          const it = s.items.get(u);
          if ( !it || it.system.prepared === 2 ) continue;
          if ( it.flags?.[MODULE_ID]?.managed ) del.push(it.id); else upd.push({ _id: it.id, "system.prepared": 0 });
        }
        for ( const u of added ) {
          const it = s.items.get(u);
          if ( it ) upd.push({ _id: it.id, "system.prepared": 1 });
          else create.push(await spellData(u, c, 1));
        }
        if ( draft ) draft.spells = { ...(draft.spells ?? {}), [c.key]: { ...(draft.spells?.[c.key] ?? {}), spells: [...sel] } };
      }
      lines.push(`${c.name}: ${removed.length ? `dropped ${removed.map(name).join(", ")}` : ""}${removed.length && added.length ? "; " : ""}${added.length ? `prepared ${added.map(name).join(", ")}` : ""}`);
    }
    if ( del.length ) await a.deleteEmbeddedDocuments("Item", del);
    if ( upd.length ) await a.updateEmbeddedDocuments("Item", upd);
    const made = create.filter(Boolean);
    if ( made.length ) await a.createEmbeddedDocuments("Item", made);
    if ( draft ) await a.setFlag(MODULE_ID, "draft", JSON.stringify(draft));
    if ( lines.length ) {
      const log = a.getFlag(MODULE_ID, "log") ?? [];
      await a.setFlag(MODULE_ID, "log", [...log, { at: Date.now(), by: game.user.name, text: `Prepared spells. ${lines.join(". ")}.` }].slice(-200));
      ui.notifications.info(`${a.name}: prepared spells updated.`);
    }
    for ( const c of this.list ) this.start[c.key] = new Set(this.sel[c.key]);
    return this.render();
  }
}

async function spellData(uuid, c, prepared) {
  const doc = await fromUuid(uuid);
  if ( !doc ) return null;
  const data = doc.toObject();
  delete data._id;
  data.system.method = c.method;
  data.system.prepared = prepared;
  data.system.sourceItem = `class:${c.identifier}`;
  data._stats = { ...(data._stats ?? {}), compendiumSource: uuid };
  foundry.utils.setProperty(data, `flags.${MODULE_ID}.managed`, true);
  return data;
}

function sameSet(a, b) {
  if ( a.size !== b.size ) return false;
  for ( const x of a ) if ( !b.has(x) ) return false;
  return true;
}

/** Long rest: open Prepare Spells for the character's player (or the GM when no player owner is online). */
export function registerPrepareHooks() {
  Hooks.on("dnd5e.restCompleted", (actor, result) => {
    if ( !result?.longRest || !dailyCasters(actor).length ) return;
    const players = game.users.filter(u => u.active && !u.isGM && actor.testUserPermission(u, "OWNER"));
    const me = players.length ? players.includes(game.user) && (game.user.character?.id === actor.id || players[0] === game.user)
      : game.user === game.users.activeGM;
    if ( me ) PrepareWindow.open(actor);
  });
}
