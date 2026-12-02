// An optional guided walkthrough of the Character Builder. It never starts by itself: the "Walkthrough" button at the
// bottom of the tab list opens it. Each step switches to a tab (if it names one), rings the part of the window it
// describes, and shows a card with Back / Next / Close. Esc or Close ends it; nothing in the build changes.

const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** The steps. `tab`: switch to it first (skipped if the character doesn't have that tab). `target`: CSS selector to ring. */
function steps(app) {
  const has = id => app.tabIds.includes(id);
  const out = [
    { title: "Welcome to the Character Builder", text: "This is where you make your character and level them up. Everything saves as you go, so you can close the window and come back. This tour takes a minute; close it any time." },
    { target: ".cb-summary", title: "Your character at a glance", text: "The strip at the top updates as you choose: name, species, background, classes, hit points, AC and ability scores. A number flashes gold when a choice changes it." },
    { target: ".cb-tabs", title: "The tabs", text: "Work down the tabs in any order. A red number on a tab means choices are still open there. Your GM may leave a note on a tab: it shows as a speech bubble." },
    { tab: "home", target: ".cb-main", title: "Preferences", text: "Pick the rules (2014 or 2024, if your GM allows both) and how hit points are worked out. The books your GM has switched on decide what you can choose." },
    { tab: "class", target: ".cb-main", title: "Class", text: "Choose a class and your starting level, then the class's choices: subclass, skills, fighting style and so on. You can add a second class here to multiclass." },
    { tab: "background", target: ".cb-main", title: "Background", text: "Your background gives skills, tools, often a feat, and (in 2024 rules) the ability score increases. Open choices show as cards to pick from." },
    { tab: "species", target: ".cb-main", title: "Species", text: "Pick your species and any lineage or size choices. Species spells and traits show what they do on each option." },
    { tab: "abilities", target: ".cb-main", title: "Abilities", text: "Set your six ability scores with the methods your GM allows (point buy, standard array, rolling). Bonuses from your background or species are added for you." },
    { tab: "spells", target: ".cb-main", title: "Spells", text: "If you cast spells, choose cantrips and spells here. Click Read (the open book) or a spell's name to see the full spell beside the list; filters narrow it by level, school and more. The counter shows how many you can have." },
    { tab: "equipment", target: ".cb-main", title: "Equipment", text: "Take your class and background's starting equipment, or the gold instead." },
    { tab: "description", target: ".cb-main", title: "Description", text: "Name, portrait, appearance, personality and backstory. All optional, all editable later on the sheet." },
    { tab: "finish", target: ".cb-main", title: "Finish", text: app.needsApproval
      ? "Check the summary, then Submit to GM. Your GM approves the build or sends it back with notes on the tabs that need a change."
      : "Check the summary, then Apply to character: the builder fills in your sheet." }
  ];
  if ( has("plan") ) out.push({ tab: "plan", target: ".cb-main", title: "Plan", text: "Optional: sketch out future levels (which class, which feats and spells). Level Up then points out what you planned." });
  if ( has("levelup") ) out.push({ tab: "levelup", target: ".cb-main", title: "Level Up", text: "Once your character is in play, level up here. A snapshot is saved before every level, so a level can be undone." });
  else out.push({ target: ".cb-tabs", title: "After you're done", text: "Once your character is on the sheet, a Level Up tab appears here (and a Retrain tab if your GM allows retraining). Open the builder from your sheet whenever you gain a level." });
  if ( has("retrain") ) out.push({ tab: "retrain", target: ".cb-main", title: "Retrain", text: "Change an earlier choice, such as a feat, a fighting style or a spell, as your GM's retraining rule allows." });
  out.push({ target: ".cb-tour-btn", title: "That's it", text: "Press Walkthrough any time to see this again." });
  return out.filter(s => !s.tab || has(s.tab));
}

export class Walkthrough {
  /** @param {object} app  the CharacterBuilder: needs element, tab, tabIds, needsApproval, showTab(id) */
  constructor(app) {
    this.app = app;
    this.steps = steps(app);
    this.i = 0;
    this.startTab = app.tab;
    this.onKey = ev => { if ( ev.key === "Escape" ) { ev.stopPropagation(); this.close(); } };
  }

  async start() {
    document.addEventListener("keydown", this.onKey, true);
    await this.show();
  }

  async show() {
    const s = this.steps[this.i];
    if ( s.tab && this.app.tab !== s.tab ) {
      // Some tabs take a moment to draw: grey out the card meanwhile so a second click can't skip a step.
      this.busy = true;
      this.layer?.querySelectorAll("[data-tour]").forEach(b => b.disabled = true);
      try { await this.app.showTab(s.tab); } finally { this.busy = false; }
    }
    this.draw(s);
  }

  draw(s) {
    const root = this.app.element?.querySelector(".window-content");
    if ( !root ) return this.close();
    this.layer?.remove();
    const layer = this.layer = document.createElement("div");
    layer.className = `cb-tour ${s.target ? "" : "cb-tour-dim"}`;
    const target = s.target ? root.querySelector(s.target) : null;
    const box = root.getBoundingClientRect();
    let ring = "";
    if ( target ) {
      const r = target.getBoundingClientRect();
      ring = `<div class="cb-tour-ring" style="left:${r.left - box.left - 4}px;top:${r.top - box.top - 4}px;width:${r.width + 8}px;height:${r.height + 8}px"></div>`;
    }
    const last = this.i === this.steps.length - 1;
    layer.innerHTML = `${ring}<div class="cb-tour-card" role="dialog" aria-label="${esc(s.title)}">
      <div class="cb-tour-step">${this.i + 1} of ${this.steps.length}</div>
      <h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>
      <div class="cb-tour-buttons">
        <button type="button" class="cui-btn cb-btn cb-ghost" data-tour="close">Close</button>
        <span class="cb-spacer"></span>
        ${this.i ? `<button type="button" class="cui-btn cb-btn" data-tour="back"><i class="fa-solid fa-arrow-left"></i> Back</button>` : ""}
        <button type="button" class="cui-btn cb-btn cb-primary" data-tour="${last ? "close" : "next"}">${last ? "Done" : `Next <i class="fa-solid fa-arrow-right"></i>`}</button>
      </div></div>`;
    root.append(layer);
    this.place(layer.querySelector(".cb-tour-card"), target, box);
    layer.addEventListener("click", ev => {
      const b = ev.target.closest("[data-tour]");
      if ( !b || (this.busy && b.dataset.tour !== "close") ) return;
      if ( b.dataset.tour === "close" ) return this.close();
      this.i = Math.max(0, Math.min(this.steps.length - 1, this.i + (b.dataset.tour === "next" ? 1 : -1)));
      this.show();
    });
    layer.querySelector("[data-tour=next], [data-tour=close]:last-child")?.focus();
  }

  /** Put the card beside the target where there's room, else centred. */
  place(card, target, box) {
    const cw = card.offsetWidth, ch = card.offsetHeight, pad = 14;
    let left = (box.width - cw) / 2, top = (box.height - ch) / 2;
    if ( target ) {
      const r = target.getBoundingClientRect();
      const tl = r.left - box.left, tt = r.top - box.top;
      if ( tl + r.width + pad + cw < box.width ) { left = tl + r.width + pad; top = tt + 10; }          // right of it
      else if ( tt + r.height + pad + ch < box.height ) { left = tl + 10; top = tt + r.height + pad; }  // below it
      else if ( r.width > box.width * 0.5 ) { left = box.width - cw - 24; top = box.height - ch - 24; } // big area: bottom-right corner
    }
    card.style.left = `${Math.max(8, Math.min(left, box.width - cw - 8))}px`;
    card.style.top = `${Math.max(8, Math.min(top, box.height - ch - 8))}px`;
  }

  /** Redraw after the builder re-renders (the ring follows the new layout). */
  refresh() { if ( this.layer ) this.draw(this.steps[this.i]); }

  close({ restoreTab = true } = {}) {
    document.removeEventListener("keydown", this.onKey, true);
    this.layer?.remove();
    this.layer = null;
    if ( this.app.tour === this ) this.app.tour = null;
    if ( restoreTab && this.startTab && this.app.tab !== this.startTab && this.app.tabIds.includes(this.startTab) ) this.app.showTab(this.startTab);
  }
}
