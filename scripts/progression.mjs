// Level cap and XP curve.
//
// The GM sets both in one window (Module Settings → Level Cap & XP). The curve is the total XP needed to reach each
// level; it replaces dnd5e's table (CONFIG.DND5E.CHARACTER_EXP_LEVELS), so the sheet's XP bar, the builder's level-up
// gate and dnd5e's own level-up prompt all use it. At the cap the sheet's XP bar shows full instead of the next level,
// and players can't raise a class past the cap from the sheet (the GM still can).

import { MODULE_ID, esc, setting } from "./util.mjs";

const { ApplicationV2 } = foundry.applications.api;

/** dnd5e's standard curve, captured before any change. */
export const STANDARD = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000,
  120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];

export const levelCap = () => setting("levelCap") || 20;

/** The world's curve, 20 totals (index 0 = level 1). Levels past a custom curve's end keep the standard steps. */
export function xpCurve() {
  const saved = (setting("xpCurve") ?? []).map(Number);
  if ( !saved.length || saved.some(n => !Number.isFinite(n)) ) return [...STANDARD];
  const out = saved.slice(0, 20);
  out[0] = 0;
  for ( let i = out.length; i < 20; i++ ) out[i] = out[i - 1] + (STANDARD[i] - STANDARD[i - 1]);
  return out;
}

export const isStandard = curve => curve.every((n, i) => n === STANDARD[i]);

function applyCurve() {
  CONFIG.DND5E.CHARACTER_EXP_LEVELS = xpCurve();
  for ( const a of game.actors ?? [] ) if ( a.type === "character" ) { a.reset(); a.sheet?.rendered && a.sheet.render(); }
}

export function registerProgression() {
  Hooks.once("init", () => {
    game.settings.register(MODULE_ID, "xpCurve", { scope: "world", config: false, type: Array, default: [], onChange: applyCurve });
    game.settings.registerMenu(MODULE_ID, "progression", { name: "Level cap and XP", label: "Level cap and XP", icon: "fa-solid fa-stairs",
      hint: "The highest level characters can reach, and how much XP each level takes.", type: ProgressionWindow, restricted: true });
    CONFIG.DND5E.CHARACTER_EXP_LEVELS = xpCurve();
    // At the cap the XP bar is full: there is no next level to show.
    const proto = CONFIG.Actor.dataModels?.character?.prototype;
    const orig = proto?.prepareDerivedData;
    if ( orig ) proto.prepareDerivedData = function(...args) {
      const r = orig.apply(this, args);
      const xp = this.details?.xp;
      if ( xp && (this.details.level ?? 0) >= levelCap() ) { xp.max = Infinity; xp.pct = 100; }
      return r;
    };
  });
  // Characters prepared before the settings were read get the curve and the cap's full XP bar.
  Hooks.once("ready", () => {
    CONFIG.DND5E.CHARACTER_EXP_LEVELS = xpCurve();
    if ( levelCap() < 20 || !isStandard(xpCurve()) ) for ( const a of game.actors ) if ( a.type === "character" ) a.reset();
  });
  // Players can't take a class past the cap from the sheet.
  const over = (actor, add) => !game.user.isGM && actor?.type === "character" && (actor.system.details.level ?? 0) + add > levelCap();
  Hooks.on("preCreateItem", (item, data) => {
    if ( item.type !== "class" || !over(item.parent, item.system.levels ?? 1) ) return;
    ui.notifications.warn(`Level ${levelCap()} is the campaign's cap.`);
    return false;
  });
  Hooks.on("preUpdateItem", (item, changes) => {
    const lv = changes.system?.levels;
    if ( item.type !== "class" || lv == null || !over(item.parent, lv - (item.system.levels ?? 0)) ) return;
    ui.notifications.warn(`Level ${levelCap()} is the campaign's cap.`);
    return false;
  });
}

/* ---------- GM window ---------- */

export class ProgressionWindow extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "character-builder-progression",
    classes: ["character-builder", "cui-app", "cb-progression"],
    window: { title: "Level Cap and XP", icon: "fa-solid fa-stairs", resizable: true },
    position: { width: 560, height: 720 }
  };

  static open() { return new ProgressionWindow().render({ force: true }); }

  /** Unsaved edits: { cap, curve }. */
  draft = null;
  #bound = false;

  #state() {
    this.draft ??= { cap: levelCap(), curve: xpCurve(), scale: 0.5 };
    return this.draft;
  }

  async _renderHTML() {
    const { cap, curve, scale } = this.#state();
    const gm = game.user.isGM;
    const mode = setting("levelUpTrigger") ?? "xp";
    const errs = this.#errors();
    const rows = Array.fromRange(cap, 1).map(l => {
      const total = curve[l - 1];
      const step = l > 1 ? total - curve[l - 2] : 0;
      const std = STANDARD[l - 1];
      return `<tr class="${l === cap ? "cb-cap-row" : ""}"><td>${l}${l === cap ? ` <span class="cb-dimtext">cap</span>` : ""}</td>
        <td>${l === 1 ? "0" : `<input type="number" min="0" step="1" data-lv="${l}" value="${total}" ${gm ? "" : "disabled"}>`}</td>
        <td class="cb-dimtext">${l === 1 ? "" : `+${step.toLocaleString()}`}</td>
        <td class="cb-dimtext">${std.toLocaleString()}</td></tr>`;
    }).join("");
    const note = mode === "xp" ? "Characters level up when they reach the XP below."
      : `Level-up is set to ${mode === "gm" ? "GM grants a level" : "Anytime"} (Module Settings → Level up when), so XP doesn't gate leveling, but the sheet's XP bar still uses this curve.`;
    return `<div class="cb-prog-wrap"><main class="cb-main">
      <section class="cb-section"><h3>Level cap</h3>
        <p class="cb-hint">The highest level the builder, its plans and level up offer. Players can't raise a class past it from the sheet.</p>
        <label class="cb-prog-cap">Level cap <input type="number" min="1" max="20" step="1" data-field="cap" value="${cap}" ${gm ? "" : "disabled"}></label>
      </section>
      <section class="cb-section"><h3>XP curve</h3>
        <p class="cb-hint">${note} Each number is the total XP to reach that level.</p>
        ${gm ? `<div class="cb-prog-presets">
          <button type="button" class="cui-btn cb-btn cb-ghost" data-act="standard">Standard 5e</button>
          <button type="button" class="cui-btn cb-btn cb-ghost" data-act="scale">Standard ×</button>
          <input type="number" min="0.05" max="10" step="0.05" data-field="scale" value="${scale}">
          <button type="button" class="cui-btn cb-btn cb-ghost" data-act="stretch" title="The standard curve's shape, with reaching the cap costing what level 20 normally does">Stretch to the cap</button>
        </div>` : ""}
        <table class="cb-prog-table"><thead><tr><th>Level</th><th>Total XP</th><th>This level</th><th>Standard</th></tr></thead><tbody>${rows}</tbody></table>
        ${errs.length ? `<p class="cb-warn">${errs.map(esc).join("<br>")}</p>` : ""}
      </section></main>
      ${gm ? `<footer class="cb-prog-foot"><span class="cb-dimtext">${this.#dirty() ? "Unsaved changes" : "Saved"}</span><span class="cb-spacer"></span>
        <button type="button" class="cui-btn cb-btn cb-ghost" data-act="revert" ${this.#dirty() ? "" : "disabled"}>Revert</button>
        <button type="button" class="cui-btn cb-btn" data-act="save" ${this.#dirty() && !errs.length ? "" : "disabled"}><i class="fa-solid fa-floppy-disk"></i> Save</button></footer>` : ""}
    </div>`;
  }

  #errors() {
    const { cap, curve } = this.#state();
    const out = [];
    for ( let l = 2; l <= cap; l++ ) if ( !(curve[l - 1] > curve[l - 2]) ) out.push(`Level ${l} must need more XP than level ${l - 1}.`);
    return out;
  }

  #dirty() {
    const { cap, curve } = this.#state();
    const saved = xpCurve();
    return cap !== levelCap() || curve.some((n, i) => n !== saved[i]);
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

  #onChange(ev) {
    const el = ev.target;
    const d = this.#state();
    const n = Number(el.value);
    if ( el.dataset.lv ) d.curve[Number(el.dataset.lv) - 1] = Math.max(0, Math.round(n) || 0);
    else if ( el.dataset.field === "cap" ) d.cap = Math.clamp(Math.round(n) || 1, 1, 20);
    else if ( el.dataset.field === "scale" ) { d.scale = n > 0 ? n : d.scale; return; }
    this.render();
  }

  async #onClick(ev) {
    const act = ev.target.closest("[data-act]")?.dataset.act;
    if ( !act ) return;
    const d = this.#state();
    const round = n => n < 1000 ? Math.round(n / 25) * 25 : Math.round(n / 100) * 100;
    if ( act === "standard" ) d.curve = [...STANDARD];
    else if ( act === "scale" ) d.curve = STANDARD.map(n => round(n * d.scale));
    else if ( act === "stretch" ) {
      // Map level L (1..cap) onto the standard curve's position (L-1)/(cap-1) of the way to level 20, interpolating.
      const span = Math.max(1, d.cap - 1);
      d.curve = Array.fromRange(20, 1).map(L => {
        const x = Math.min(L - 1, span) * 19 / span;
        const i = Math.floor(x), f = x - i;
        const v = i >= 19 ? STANDARD[19] : STANDARD[i] + f * (STANDARD[i + 1] - STANDARD[i]);
        return L > d.cap ? null : round(v);
      });
      for ( let i = d.cap; i < 20; i++ ) d.curve[i] = d.curve[i - 1] + (STANDARD[19] - STANDARD[18]);
    }
    else if ( act === "revert" ) this.draft = null;
    else if ( act === "save" ) {
      if ( this.#errors().length ) return;
      if ( d.cap !== levelCap() ) await game.settings.set(MODULE_ID, "levelCap", d.cap);
      await game.settings.set(MODULE_ID, "xpCurve", isStandard(d.curve) ? [] : d.curve);
      ui.notifications.info(`Level cap ${d.cap}; XP curve ${isStandard(d.curve) ? "standard" : "custom"}.`);
      this.draft = null;
    }
    this.render();
  }
}
