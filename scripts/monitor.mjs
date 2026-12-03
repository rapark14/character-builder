// Builder Monitor (GM): every build at the table, live, plus the party overview and session zero.

import { MODULE_ID, esc, signed, setting } from "./util.mjs";
import { CharacterBuilder } from "./builder.mjs";
import { liveState, statusOf, STATUS_LABEL, playersOf, SOCKET } from "./live.mjs";
import { profile, coverage } from "./party.mjs";
import { grantDialog } from "./grants.mjs";
import { convertCharacter, needsConversion } from "./convert.mjs";

const { ApplicationV2 } = foundry.applications.api;

export class BuilderMonitor extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "character-builder-monitor",
    classes: ["character-builder", "cui-app", "cb-monitor"],
    window: { title: "Builder Monitor", icon: "fa-solid fa-eye", resizable: true },
    position: { width: 1040, height: 760 }
  };

  static instance = null;
  static open() {
    if ( !game.user.isGM ) return ui.notifications.warn("The Builder Monitor is for the GM.");
    this.instance ??= new BuilderMonitor();
    return this.instance.render({ force: true });
  }

  tab = "builds";
  includePlanned = true;
  #partyCache = new Map();
  #bound = false;
  #timer = null;

  /** Characters the monitor tracks: anything with a builder draft, plus players' characters. */
  actors() {
    return game.actors.filter(a => a.type === "character"
      && (a.getFlag(MODULE_ID, "draft") || playersOf(a).length))
      .sort((a, b) => (statusOf(a) === "submitted" ? -1 : 0) - (statusOf(b) === "submitted" ? -1 : 0) || a.name.localeCompare(b.name));
  }

  async _renderHTML() {
    const sz = !!game.settings.get(MODULE_ID, "sessionZero");
    const head = `<header class="cb-mon-head">
      <nav class="cb-pills">
        <button type="button" class="cb-pill ${this.tab === "builds" ? "on" : ""}" data-act="tab" data-tab="builds"><i class="fa-solid fa-users"></i> Builds</button>
        <button type="button" class="cb-pill ${this.tab === "party" ? "on" : ""}" data-act="tab" data-tab="party"><i class="fa-solid fa-chart-simple"></i> Party overview</button>
      </nav>
      <span class="cb-spacer"></span>
      ${this.actors().some(needsConversion) ? `<button type="button" class="cui-btn cb-btn cb-primary" data-act="convert-all" data-tooltip="Characters made on the sheet: the builder takes them over as they are, so they can level up in it">
        <i class="fa-solid fa-right-to-bracket"></i> Convert all to the builder (${this.actors().filter(needsConversion).length})</button>` : ""}
      <button type="button" class="cui-btn cb-btn ${sz ? "cb-primary" : ""}" data-act="session-zero" data-tooltip="Opens the builder on every player's screen">
        <i class="fa-solid fa-tower-broadcast"></i> ${sz ? "Session zero is on" : "Start session zero"}</button>
    </header>`;
    const body = this.tab === "party" ? await this.#party() : this.#builds();
    return `<div class="cb-mon">${head}<main class="cb-main" data-scroll="main">${body}</main></div>`;
  }

  _replaceHTML(html, content) {
    const top = content.querySelector("[data-scroll=main]")?.scrollTop ?? 0;
    content.innerHTML = html;
    const m = content.querySelector("[data-scroll=main]");
    if ( m ) m.scrollTop = top;
    if ( !this.#bound ) {
      this.#bound = true;
      content.addEventListener("click", ev => this.#onClick(ev));
      content.addEventListener("change", ev => { if ( ev.target.dataset.act === "planned" ) { this.includePlanned = ev.target.checked; this.render(); } });
    }
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    // Refresh "last seen" times while open.
    clearInterval(this.#timer);
    this.#timer = setInterval(() => { if ( this.tab === "builds" ) this.render(); }, 15000);
  }

  _onClose(options) {
    clearInterval(this.#timer);
    BuilderMonitor.instance = null;
    super._onClose?.(options);
  }

  /* ---------- builds ---------- */

  #builds() {
    const list = this.actors();
    if ( !list.length ) return `<p class="cb-empty">No character builds yet. Players start one with <strong>Create Character</strong> in the Actors tab.</p>`;
    const cards = list.map(a => {
      const live = liveState.get(a.id);
      const status = statusOf(a);
      const players = playersOf(a).map(u => u.name).join(", ") || "Unassigned";
      const online = playersOf(a).some(u => u.active);
      const ago = live?.at ? Math.max(0, Math.round((Date.now() - live.at) / 1000)) : null;
      const activity = live && !live.closed ? `<span class="cb-live"><i class="fa-solid fa-circle"></i> On <strong>${esc(live.tab)}</strong> · ${ago < 60 ? `${ago}s ago` : `${Math.round(ago / 60)}m ago`}</span>`
        : `<span class="cb-dimtext">${online ? "Online, builder closed" : "Offline"}</span>`;
      const classes = Object.values(a.classes ?? {}).map(c => `${c.name} ${c.system.levels}`).join(" / ");
      const line = live?.line || [a.system.details.race?.name, classes].filter(Boolean).join(" · ") || "Not started";
      const open = live?.open ?? null;
      const grants = (a.getFlag(MODULE_ID, "grants") ?? []).length;
      return `<div class="cb-mon-card ${status}">
        <img src="${esc(a.img)}" alt="">
        <div class="cb-mon-body">
          <div class="cb-card-head"><strong>${esc(live?.name || a.name)}</strong><span class="cb-status ${status === "submitted" ? "todo" : "done"}">${STATUS_LABEL[status]}</span></div>
          <div class="cb-subline">${esc(line)}</div>
          <div class="cb-mon-meta"><span><i class="fa-solid fa-user"></i> ${esc(players)}</span>${activity}
            ${open != null ? `<span>${open ? `<b class="cb-badge">${open}</b> open` : `<i class="fa-solid fa-check"></i> nothing open`}</span>` : ""}
            ${a.system.details.level ? `<span>HP ${a.system.attributes.hp.max} · AC ${a.system.attributes.ac.value}</span>` : ""}
            ${grants ? `<span><i class="fa-solid fa-gift"></i> ${grants} grant${grants > 1 ? "s" : ""}</span>` : ""}</div>
        </div>
        <div class="cb-mon-actions">
          <button type="button" class="cui-btn cb-btn ${status === "submitted" ? "cb-primary" : ""}" data-act="watch" data-id="${a.id}"><i class="fa-solid fa-eye"></i> ${status === "submitted" ? "Review" : status === "sheet" ? "Open" : "Watch"}</button>
          ${needsConversion(a) ? `<button type="button" class="cui-btn cb-btn cb-primary" data-act="convert" data-id="${a.id}"><i class="fa-solid fa-right-to-bracket"></i> Convert</button>` : ""}
          ${["applied", "sheet"].includes(status) ? `<button type="button" class="cui-btn cb-btn" data-act="grant" data-id="${a.id}"><i class="fa-solid fa-gift"></i> Grant</button>` : ""}
          <button type="button" class="cui-btn cb-btn cb-ghost" data-act="sheet" data-id="${a.id}"><i class="fa-solid fa-id-card"></i></button>
        </div>
      </div>`;
    }).join("");
    return `<div class="cb-mon-grid">${cards}</div>`;
  }

  /* ---------- party ---------- */

  async #party() {
    const list = this.actors().filter(a => playersOf(a).length);
    const members = [];
    for ( const a of list ) {
      if ( statusOf(a) === "applied" || a.system.details.level ) { members.push(profile(a)); continue; }
      if ( !this.includePlanned ) continue;
      // Builds in progress: preview the draft (cached until the draft changes).
      const draft = a.getFlag(MODULE_ID, "draft");
      const cached = this.#partyCache.get(a.id);
      if ( cached?.draft === draft ) { if ( cached.profile ) members.push(cached.profile); continue; }
      let prof = null;
      try {
        const b = new CharacterBuilder({ actor: a, watch: true, id: `cb-headless-${a.id}` });
        const pa = await b.computeHeadless();
        if ( pa?.system.details.level ) { prof = profile(pa, { planned: true }); prof.name = a.name; }
      } catch(err) { console.warn(err); }
      this.#partyCache.set(a.id, { draft, profile: prof });
      if ( prof ) members.push(prof);
    }
    if ( !members.length ) return `<p class="cb-empty">No party members with a class yet.</p>`;
    const cov = coverage(members);
    const chips = (rows, fmt = r => r.label) => rows.map(r => `<span class="cb-chip ${r.have.length ? "" : "cb-gap"}" data-tooltip="${esc((r.have.map?.(h => h.name ?? h) ?? []).join(", ") || "Nobody")}">${esc(fmt(r))}${r.have.length ? ` <b>${r.have.length}</b>` : ""}</span>`).join("");
    const skillTable = `<table class="cb-table cb-cov"><thead><tr><th>Skill</th>${members.map(m => `<th>${esc(m.name)}${m.planned ? " <em>(draft)</em>" : ""}</th>`).join("")}</tr></thead><tbody>
      ${cov.skillRows.map(r => `<tr class="${r.have.length ? "" : "cb-gap-row"}"><th>${esc(r.label)}</th>${members.map(m => {
        const v = m.skills[r.key];
        return `<td>${v >= 2 ? `<i class="fa-solid fa-star" data-tooltip="Expertise"></i>` : v ? `<i class="fa-solid fa-circle-check"></i>` : ""}</td>`;
      }).join("")}</tr>`).join("")}</tbody></table>`;
    return `<label class="cb-check"><input type="checkbox" data-act="planned" ${this.includePlanned ? "checked" : ""}> Include builds in progress</label>
      ${cov.gaps.length ? `<section class="cb-section"><h3>Gaps</h3><ul class="cb-gaps">${cov.gaps.map(g => `<li><i class="fa-solid fa-triangle-exclamation"></i> ${esc(g)}</li>`).join("")}</ul></section>` : `<p class="cb-status done cb-block">No gaps found.</p>`}
      <section class="cb-section"><h3>Roles</h3><div class="cb-chips">${chips(cov.roles)}</div></section>
      <section class="cb-section"><h3>Saving throws</h3><div class="cb-chips">${chips(cov.saves)}</div></section>
      <section class="cb-section"><h3>Damage types</h3><div class="cb-chips">${chips(cov.damage)}</div>
        <p class="cb-hint">Healing: ${members.filter(m => m.healing).map(m => esc(m.name)).join(", ") || "<strong>nobody</strong>"}</p></section>
      <section class="cb-section"><h3>Tools</h3><div class="cb-chips">${chips(cov.tools) || `<span class="cb-hint">None</span>`}</div></section>
      <section class="cb-section"><h3>Languages</h3><div class="cb-chips">${chips(cov.langs) || `<span class="cb-hint">None</span>`}</div></section>
      <section class="cb-section"><h3>Skills</h3>${skillTable}</section>
      ${cov.overlap.length ? `<section class="cb-section"><h3>Spells more than one caster knows</h3><div class="cb-chips">${cov.overlap.map(o => `<span class="cb-chip" data-tooltip="${esc(o.have.join(", "))}">${esc(o.spell)} <b>${o.have.length}</b></span>`).join("")}</div></section>` : ""}`;
  }

  /* ---------- events ---------- */

  async #onClick(ev) {
    const el = ev.target.closest("[data-act]");
    if ( !el ) return;
    const actor = el.dataset.id ? game.actors.get(el.dataset.id) : null;
    switch ( el.dataset.act ) {
      case "tab": this.tab = el.dataset.tab; return this.render();
      case "watch": return CharacterBuilder.open(actor, liveState.get(actor.id)?.tab, { watch: true });
      case "sheet": return actor?.sheet.render(true);
      case "grant": { await grantDialog(actor); return this.render(); }
      case "convert": { await convertCharacter(actor); return this.render(); }
      case "convert-all": {
        const list = this.actors().filter(needsConversion);
        const done = [], flagged = [];
        for ( const a of list ) {
          const r = await convertCharacter(a, { quiet: true }).catch(err => ({ ok: false, notes: [err.message] }));
          if ( r.ok ) done.push(a.name);
          if ( r.notes.length ) flagged.push(`${a.name}: ${r.notes.join(" ")}`);
        }
        if ( done.length ) ui.notifications.info(`Now using the Character Builder: ${done.join(", ")}.`);
        for ( const f of flagged ) ui.notifications.warn(f);
        return this.render();
      }
      case "session-zero": {
        const on = !game.settings.get(MODULE_ID, "sessionZero");
        await game.settings.set(MODULE_ID, "sessionZero", on);
        if ( on ) {
          game.socket.emit(SOCKET, { type: "session-zero" });
          ui.notifications.info("Session zero: every player's builder is opening.");
        }
        return this.render();
      }
    }
  }
}

/* Keep the monitor live. */
Hooks.on(`${MODULE_ID}.live`, () => BuilderMonitor.instance?.rendered && BuilderMonitor.instance.render());
Hooks.on("updateActor", (actor, changes) => { if ( changes.flags?.[MODULE_ID] && BuilderMonitor.instance?.rendered ) BuilderMonitor.instance.render(); });
Hooks.on("createActor", () => BuilderMonitor.instance?.rendered && BuilderMonitor.instance.render());
