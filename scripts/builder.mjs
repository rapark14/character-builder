// The Character Builder window: one DDB-style window, tabs down the side, choices inline.

import { MODULE_ID, ABILITIES, esc, abilityLabel, abilityAbbr, mod, signed, setting, blurb, debounce } from "./util.mjs";
import { options, generalFeats, rulesOfDoc, clearContent } from "./content.mjs";
import { preview, apply, loadItem, clearDocCache, isManaged, applyRetrain } from "./engine.mjs";
import { METHODS, ARRAY, POINT_COST, POINT_BUDGET, LINES, intersection, gridScores, rollScores, evaluate } from "./abilities.mjs";
import { spellIndex, casters, optionsFor, spellItems, byRules, newPicksAt, bookSpells, preparedFor, copyCost, swapRule, swapAllowance } from "./spells.mjs";
import { rulesAllowed, BooksWindow, bookCatalog, CROSS_TYPES } from "./books.mjs";
import { isCustom } from "./origins.mjs";
import { describeTrait, describeDamage, itemTooltip, bindDescriptions } from "./describe.mjs";
import { previewLevelUp, applyLevelUp, writeOpenChoices } from "./engine.mjs";
import { multiclassBlock, prereqFor, canLevel, snapshot, restore, log, levelCard, grantLevels, takeBackLevel } from "./levelup.mjs";
import { broadcast, liveState, statusOf, STATUS_LABEL, playersOf, SOCKET } from "./live.mjs";
import { sources as equipSources, resolve as resolveEquip, categoryOptions, equipmentData } from "./equipment.mjs";
import { summarize, column } from "./overview.mjs";
import { originLanguageChoice, addOriginLanguages, originLanguageKeys, LANG_KEY } from "./languages.mjs";
import { Walkthrough } from "./walkthrough.mjs";
import { convertCharacter, needsConversion, choicesFromItems, baseScores } from "./convert.mjs";
import { builderQuestions, answerFor } from "./questions.mjs";
import * as R from "./randomize.mjs";
import { readPlans, writePlans, newPlan, draftLevel, plannedLevels, planLadder, planDraft, syncPlan, plannedValues, plannedSpellsAt, plannedSpellsBefore } from "./plans.mjs";

const { ApplicationV2, DialogV2 } = foundry.applications.api;

const LEVEL_TAB = { id: "levelup", label: "Level Up", icon: "fa-arrow-up-right-dots" };
const PLAN_TAB = { id: "plan", label: "Plan", icon: "fa-route" };
const RETRAIN_TAB = { id: "retrain", label: "Retrain", icon: "fa-arrows-rotate" };
const TABS = [
  { id: "home", label: "Preferences", icon: "fa-sliders" },
  { id: "class", label: "Class", icon: "fa-shield-halved" },
  { id: "background", label: "Background", icon: "fa-scroll" },
  { id: "species", label: "Species", icon: "fa-person" },
  { id: "abilities", label: "Abilities", icon: "fa-dice-d20" },
  { id: "spells", label: "Spells", icon: "fa-wand-sparkles" },
  { id: "equipment", label: "Equipment", icon: "fa-sack-dollar" },
  { id: "description", label: "Description", icon: "fa-feather" },
  { id: "finish", label: "Finish", icon: "fa-flag-checkered" }
];

const validScores = (arr, n) => Array.isArray(arr) && arr.length === n && arr.every(v => Number.isFinite(v));

/** Tabs with Randomize (character creation), and clicks that don't change the build (Undo stays offered). */
const RAND_TABS = ["class", "background", "species", "abilities", "spells"];
const KEEPS_RANDOM = new Set(["tab", "expand", "read", "spell-level", "spell-copy-mode", "spell-filter-clear", "books", "tour", "rand-fill", "rand-all", "rand-undo", "ov-target", "adding-class"]);

const HP_METHODS = { avg: "Fixed (average)", max: "Maximum every level", roll: "Roll in chat", rollhalf: "Roll, at least half" };

/**
 * The draft is stored as a JSON string: choice keys are compendium UUIDs, and Foundry would expand
 * their dots into nested objects if they were saved as plain flag keys.
 */
export function readDraft(actor) {
  const raw = actor.getFlag(MODULE_ID, "draft");
  if ( typeof raw === "string" ) { try { return JSON.parse(raw); } catch { return null; } }
  return raw ? { ...raw, choices: {} } : null;   // older object drafts: their choice keys can't be trusted
}

export function writeDraft(actor, draft) {
  return actor.setFlag(MODULE_ID, "draft", JSON.stringify(draft));
}

export function emptyDraft(actor) {
  return {
    v: 1, rules: setting("allowedRules") === "2014" ? "2014" : "2024",
    species: null, background: null, classes: [], choices: {}, skipped: [],
    abilities: { method: firstAllowedMethod() }, base: {}, hp: { method: setting("hpMethod") === "choice" ? "avg" : (setting("hpMethod") ?? "avg") },
    details: { name: actor?.name ?? "", img: actor?.img ?? "" }
  };
}

function firstAllowedMethod() {
  const allowed = [...(setting("abilityMethods") ?? Object.keys(METHODS))];
  return Object.keys(METHODS).find(m => allowed.includes(m)) ?? "pointbuy";
}

export class CharacterBuilder extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    classes: ["character-builder", "cui-app"],
    window: { title: "Character Builder", icon: "fa-solid fa-hat-wizard", resizable: true },
    position: { width: 1180, height: 820 }
  };

  static #open = new Map();
  static open(actor, tab, { watch = false } = {}) {
    const key = watch ? `${actor.id}:watch` : actor.id;
    let app = this.#open.get(key);
    if ( !app ) { app = new CharacterBuilder({ actor, watch, id: `character-builder-${actor.id}${watch ? "-watch" : ""}` }); this.#open.set(key, app); }
    if ( tab ) app.tab = tab;
    return app.render({ force: true });
  }

  /** Every open builder for an actor (the player's own and any GM watchers on this client). */
  static instancesFor(actorId) {
    return [...this.#open.values()].filter(a => a.actor.id === actorId);
  }

  constructor(options) {
    super(options);
    this.actor = options.actor;
    this.watch = !!options.watch;
    this.follow = true;
    this.draft = foundry.utils.mergeObject(emptyDraft(this.actor), readDraft(this.actor) ?? {}, { inplace: false });
    this.tab = this.actor.getFlag(MODULE_ID, "applied") ? "levelup" : this.draft.classes.length ? "class" : "home";
    this.lu = {};
    this.result = null;
    this.busy = false;
    this.lists = {};
    this.search = {};
    this.expanded = new Set();
    this.descs = new Map();
    this.randomized = null;    // the last Randomize: { tab, before (the draft), keys, text } until a change by hand
    this.reader = null;        // uuid shown in the side reader (spells: full card; no hover tooltips)
    this.spellFilter = {};     // caster key -> { school, book, ritual, conc, list }
    this.flash = null;
    this.plans = readPlans(this.actor);
    this.planEdit = null;      // id of the plan open in the Plan tab
    this.planDraft = null;     // that plan run as a draft
    this.planResult = null;
    // While a retrain is being edited nothing is saved: the draft must match the sheet until Apply (or Cancel).
    this.#save = debounce(() => { if ( !this.watch && !this.rt ) writeDraft(this.actor, this.draft); }, 500);
    this.#savePlans = debounce(() => { if ( !this.watch && this.actor.isOwner ) writePlans(this.actor, this.plans); }, 500);
  }

  #savePlans;

  /* ---------- Randomize ("Character Builder - Randomize Design.md") ---------- */

  #randomizing = false;

  /** The Randomize buttons for this tab, and what the last one did (with Undo). */
  #randomBar() {
    if ( this.watch || this.#planMode || this.rt ) return "";
    const tab = this.tab;
    const ok = tab === "levelup" ? !!(this.lu?.target && this.lu.result) : RAND_TABS.includes(tab) && !this.isApplied && (tab !== "spells" || (this.casters ?? []).length);
    if ( !ok ) return "";
    const r = this.randomized?.tab === tab ? this.randomized : null;
    return `<div class="cb-randbar">
      ${r ? `<div class="cb-rand-note"><i class="fa-solid fa-dice"></i><span>${esc(r.text)}</span>
        <button type="button" class="cui-btn cb-btn cb-ghost" data-act="rand-undo"><i class="fa-solid fa-rotate-left"></i> Undo</button></div>` : "<span></span>"}
      <div class="cb-rand-btns">
        <button type="button" class="cui-btn cb-btn cb-primary" data-act="rand-fill" data-tooltip="Pick what's still open at random and keep what you chose"><i class="fa-solid fa-dice"></i> Fill the rest</button>
        <button type="button" class="cui-btn cb-btn" data-act="rand-all" data-tooltip="Pick everything on this tab again at random"><i class="fa-solid fa-shuffle"></i> Reroll all</button>
      </div></div>`;
  }

  /** The choices that belong to a tab (at level up: everything the new level asks). */
  #tabChoices(tab) {
    if ( tab === "levelup" ) return this.lu?.result?.choices ?? [];
    return (this.result?.choices ?? []).filter(c => c.tab === tab);
  }

  /** Rebuild the preview without drawing (between Randomize rounds). */
  async #randCompute(tab) {
    if ( tab !== "levelup" ) return this.#recompute(false);
    const t = this.lu.target;
    if ( t.identifier && !this.subclassCache.has(t.identifier) ) this.subclassCache.set(t.identifier, await options("subclass", this.draft.rules, { classIdentifier: t.identifier }));
    const r = await previewLevelUp(this.actor, this.draft, t, this.#ctx());
    this.lu.result = r;
    const now = casters(this.actor, this.draft.rules);
    this.lu.casters = casters(r.actor, this.draft.rules).filter(c => {
      const b = now.find(x => x.key === c.key);
      return !b || c.cantrips > b.cantrips || (c.spellbook ?? c.spells) > (b.spellbook ?? b.spells) || c.maxLevel > b.maxLevel;
    });
  }

  /**
   * Fill the rest ("fill") or reroll all ("all") on the current tab: the class, species or background itself when
   * there's none (or on a reroll), then its choices in rounds (a subclass or feat brings more), then spells.
   */
  async #randomize(mode) {
    if ( this.#randomizing ) return;
    const reroll = mode === "all";
    const tab = this.tab, d = this.draft;
    const before = foundry.utils.deepClone(d);
    const keys = new Set();
    const said = [];
    this.#randomizing = true;
    this.#markBusy();
    try {
      if ( tab === "abilities" ) said.push(await this.#randomAbilities(reroll));
      else {
        // The class, background or species itself.
        if ( tab === "class" && (reroll || !d.classes.length) ) {
          const levels = d.classes.length ? d.classes.map(c => c.levels) : [setting("startLevel") || 1];
          const picks = R.sample(this.lists.classes ?? [], levels.length);
          if ( picks.length ) {
            d.classes = picks.map((e, i) => ({ uuid: e.uuid, levels: levels[i] }));
            said.push(`Picked ${picks.map(e => e.name).join(" and ")}`);
          }
        } else if ( (tab === "species" || tab === "background") && (reroll || !d[tab]) ) {
          const e = R.randomOf(this.lists[tab === "species" ? "species" : "backgrounds"] ?? []);
          if ( e ) { d[tab] = e.uuid; said.push(`Picked ${e.name}`); }
        }
        if ( reroll ) for ( const c of this.#tabChoices(tab) ) { delete d.choices[c.key]; this.#setSkipped(c.key, false); }
        // Choices, in rounds: what one answer opens is answered next time round.
        let filled = 0;
        for ( let pass = 0; pass < 8; pass++ ) {
          await this.#randCompute(tab);
          let changed = false;
          for ( const c of this.#tabChoices(tab) ) {
            if ( !R.canFill(c) || keys.has(c.key) ) continue;
            if ( !reroll && this.#todo(c) === 0 ) continue;
            if ( R.fillChoice(d.choices, c, { reroll }) ) { changed = true; filled++; }
            keys.add(c.key);
          }
          if ( !changed ) break;
        }
        if ( reroll ) filled = keys.size;
        if ( filled ) said.push(`${reroll ? "rerolled" : "filled"} ${filled} choice${filled === 1 ? "" : "s"}`);
        if ( tab === "spells" || tab === "levelup" ) {
          if ( tab === "spells" ) await this.#randCompute(tab);
          const n = this.#randomSpells(tab, reroll);
          if ( n ) said.push(`picked ${n} spell${n === 1 ? "" : "s"}`);
        }
        const manual = this.#tabChoices(tab).filter(c => !R.canFill(c) && c.kind !== "unsupported" && this.#todo(c) > 0).length;
        if ( manual ) said.push(`${manual} choice${manual === 1 ? "" : "s"} need${manual === 1 ? "s" : ""} writing in by hand`);
      }
    } catch(err) {
      console.error(err);
      ui.notifications.error("Randomize didn't finish; see the console (F12).");
    } finally { this.#randomizing = false; }
    const text = said.filter(Boolean).join(", ");
    this.randomized = { tab, before, keys, text: text ? `Randomize: ${text[0].toLowerCase()}${text.slice(1)}. Anything marked Random can be changed by hand.` : "Randomize: nothing was left to pick." };
    this.#save();
    if ( tab === "levelup" ) { this.busy = false; return this.#queueRender(); }
    return this.#recompute();
  }

  /** Random spells for the tab's casters (at level up, only the new level's; spells already on the sheet stay). */
  #randomSpells(tab, reroll) {
    const d = this.draft;
    const list = tab === "levelup" ? this.lu?.casters ?? [] : this.casters ?? [];
    const actor = tab === "levelup" ? this.lu?.result?.actor : this.result?.actor;
    const skip = new Set((actor?.items ?? []).filter(i => i.type === "spell").map(i => i.name));
    const keep = tab === "levelup" ? new Set(this.actor.items.filter(i => i.type === "spell").map(i => i._stats?.compendiumSource).filter(Boolean)) : new Set();
    let n = 0;
    for ( const c of list ) {
      if ( reroll ) this.#setSkipped(this.#spellSkipKey(c), false);
      else if ( this.#isSkipped(this.#spellSkipKey(c)) ) continue;
      const cur = d.spells?.[c.key] ?? {};
      const next = R.randomSpells(c, cur, l => optionsFor(this.spellIdx ?? [], c, l), { reroll, skip, keep });
      for ( const kind of ["cantrips", "spells"] ) n += (next[kind] ?? []).filter(u => !(cur[kind] ?? []).includes(u)).length;
      d.spells = { ...(d.spells ?? {}), [c.key]: next };
    }
    return n;
  }

  /** Ability scores by the method already chosen. Returns what it did, in words. */
  async #randomAbilities(reroll) {
    const d = this.draft;
    const ab = foundry.utils.deepClone(d.abilities ?? {});
    const who = d.details?.name || this.actor.name;
    const m = ab.method ?? "pointbuy";
    if ( !reroll && evaluate(ab).complete ) return "";
    let text = "";
    if ( m === "pointbuy" ) { ab.scores = R.randomPointBuy(ab.scores, { reroll }); text = "spent the point buy at random"; }
    else if ( m === "array" ) { ab.assign = R.randomAssign(ARRAY, ab.assign, { reroll }); text = "dealt out the standard array"; }
    else if ( m === "roll" ) {
      // Rolled scores stay rolled (as with the Roll button, only a GM rolls again); Randomize deals them out.
      let rolled = false;
      if ( !validScores(ab.rolled, 6) || (reroll && game.user.isGM) ) { ab.rolled = await rollScores(6, `${who}: ability scores (4d6 drop lowest)`); ab.assign = {}; rolled = true; }
      ab.assign = R.randomAssign(ab.rolled, ab.assign, { reroll });
      text = rolled ? "rolled the scores in chat and dealt them out" : "dealt out the rolled scores";
    } else if ( m === "grid" ) {
      let rolled = false;
      if ( !validScores(ab.grid, 9) ) { ab.grid = await rollScores(9, `${who}: 3×3 ability grid`); ab.lines = []; ab.assign = {}; rolled = true; }
      if ( reroll || (ab.lines?.length ?? 0) < 2 ) { ab.lines = R.randomLines(); ab.assign = {}; }
      ab.assign = R.randomAssign(gridScores(ab.grid, ...ab.lines), ab.assign, { reroll });
      text = `${rolled ? "rolled the grid in chat, " : ""}picked two lines and dealt out the scores`;
    } else if ( m === "manual" ) {
      const need = ABILITIES.filter(a => reroll || !(Number(ab.scores?.[a]) >= 1));
      if ( need.length ) {
        const vals = await rollScores(need.length, `${who}: ability scores (4d6 drop lowest)`);
        ab.scores = { ...(ab.scores ?? {}) };
        need.forEach((a, i) => { ab.scores[a] = vals[i]; });
      }
      text = need.length ? "rolled the scores in chat" : "";
    }
    d.abilities = ab;
    return text;
  }

  /** Put the build back as it was before the last Randomize. */
  async #randomUndo() {
    const r = this.randomized;
    if ( !r ) return;
    this.draft = r.before;
    this.randomized = null;
    this.#save();
    this.#markBusy();
    if ( r.tab === "levelup" ) { await this.#randCompute("levelup"); return this.#queueRender(); }
    return this.#recompute();
  }

  /* ---------- the optional walkthrough (only from its button) ---------- */

  get tabIds() { return this.#tabs().map(t => t.id); }
  get needsApproval() { return !!setting("requireApproval") && !game.user.isGM && !["approved", "applied"].includes(statusOf(this.actor)); }
  async showTab(id) { this.tab = id; this.keepScroll = false; await this.render(); }

  /** The tabs this character shows: Level Up once applied, Plan once a class is chosen. */
  #tabs() {
    const out = [...(this.isApplied ? [LEVEL_TAB] : []), ...(this.isApplied && (game.user.isGM || (setting("retraining") ?? "off") !== "off") ? [RETRAIN_TAB] : []), ...TABS];
    if ( this.draft.classes.length ) out.splice(out.findIndex(t => t.id === "class") + 1, 0, PLAN_TAB);
    return out;
  }

  get activePlan() { return this.plans.list.find(p => p.id === this.plans.active) ?? null; }
  get editingPlan() { return this.plans.list.find(p => p.id === this.planEdit) ?? null; }

  /** True while the Plan tab edits a plan: picks then go to the plan, not the build. */
  get #planMode() { return this.tab === "plan" && !!this.editingPlan && !!this.planDraft; }

  /** The draft that clicks write to. */
  get #src() { return this.#planMode ? this.planDraft : this.draft; }

  /** The preview the current tab shows. */
  get #shown() {
    if ( this.#planMode ) return this.planResult;
    if ( this.lu?.target && this.tab === "levelup" ) return this.lu.result;
    return this.result;
  }

  #save;
  #bound = false;
  #runId = 0;

  get isApplied() { return !!this.actor.getFlag(MODULE_ID, "applied"); }

  get title() { return `${this.watch ? "Watching" : "Character Builder"}: ${this.draft.details?.name || this.actor.name}`; }

  /* -------------------------------------------- */
  /*  Data                                         */
  /* -------------------------------------------- */

  async _preFirstRender(context, options) {
    await super._preFirstRender?.(context, options);
    await this.#ensureBaseline();
    await this.#loadLists();
    await this.#recompute(false);
  }

  async #ensureBaseline() {
    if ( this.watch || this.actor.getFlag(MODULE_ID, "baseline") ) return;
    if ( !this.actor.isOwner ) return;
    const sys = this.actor.toObject().system;
    // Remember the empty character so re-applying always starts from the same place.
    await this.actor.setFlag(MODULE_ID, "baseline", sys);
    this.hadContent = this.actor.items.some(i => isManaged(i));
  }

  /** Books or GM options changed: reload what the builder offers. */
  async reloadContent() {
    clearDocCache();
    await this.#loadLists();
    return this.#recompute();
  }

  async #loadLists() {
    const r = this.draft.rules;
    const [classes, species, backgrounds, feats] = await Promise.all([options("class", r), options("race", r), options("background", r), generalFeats(r)]);
    // The GM's excluded species (Module Settings -> Species), by name across books.
    const excluded = new Set((setting("excludedSpecies") ?? []).map(n => String(n).toLowerCase()));
    const speciesOk = species.filter(sp => !isCustom(sp) && !excluded.has(sp.name.trim().toLowerCase()));
    // The custom species and background only when the GM allows them, listed first.
    if ( setting("customSpecies") ) speciesOk.unshift(...species.filter(isCustom));
    const bgs = setting("customBackground") ? [...backgrounds.filter(isCustom), ...backgrounds.filter(b => !isCustom(b))] : backgrounds.filter(b => !isCustom(b));
    this.lists = { classes, species: speciesOk, backgrounds: bgs, feats, rules: r };
    this.subclassCache = new Map();
    this.spellIdx = await spellIndex();
  }

  #ctx() {
    const rules = this.draft.rules;
    const all = this.lists;
    return {
      rules,
      flexibleAsi: !!setting("flexibleAsi"),
      swapOriginSpells: !!setting("swapOriginSpells"),
      rulesOk: doc => rulesAllowed(doc.type === "race" ? "race" : doc.type === "subclass" ? "subclass" : doc.type === "spell" ? "spell" : doc.type === "feat" ? "feat" : "other", rulesOfDoc(doc), rules),
      rulesOkEntry: e => rulesAllowed("spell", e.rules, rules),
      spellIndex: async () => byRules(await spellIndex(), rules),
      // Item choices with no fixed pool (e.g. a custom background's origin feat). Class and species features are feat
      // items too, so a step that asks for a kind (type "feat") gets only that kind.
      featOptions: async (subtype, type) => (await options("feat", rules)).filter(f => (!subtype || f.system?.type?.subtype === subtype)
        && (!type || f.system?.type?.value === type)),
      featsFor: () => (all.feats ?? []).map(f => ({ value: f.uuid, label: f.name, img: f.img, book: f.book })),
      subclassesFor: ident => (this.subclassCache.get(ident) ?? []).map(s => ({ value: s.uuid, label: s.name, img: s.img, book: s.book,
        blurb: blurb(s.system?.description?.value) }))
    };
  }

  async #recompute(rerender = true) {
    const run = ++this.#runId;
    this.busy = true;
    if ( rerender && this.rendered ) this.#markBusy();
    // Subclass options per selected class (needed during the run).
    for ( const c of this.draft.classes ) {
      const doc = await loadItem(c.uuid);
      const ident = doc?.system?.identifier;
      if ( ident && !this.subclassCache.has(ident) ) this.subclassCache.set(ident, await options("subclass", this.draft.rules, { classIdentifier: ident }));
    }
    this.draft.base = evaluate(this.draft.abilities).scores;
    let result;
    try { result = await preview(this.actor, this.draft, this.#ctx()); }
    catch(err) { console.error(err); result = { actor: null, choices: [], info: [], timeline: [], errors: [err.message] }; }
    if ( run !== this.#runId ) return;
    // 2024: Common plus two standard languages, asked on the Species tab.
    const lc = originLanguageChoice(result.actor, this.draft);
    if ( lc ) { result.choices.push(lc); result.timeline.push(lc); await addOriginLanguages(result.actor, this.draft, { preview: true }); }
    const prev = this.result?.actor;
    this.result = result;
    this.casters = casters(result.actor, this.draft.rules);
    this.#releaseGrantedPicks(result.actor);
    try { this.equip = await equipSources(this.draft, loadItem); } catch(err) { console.error(err); this.equip = []; }
    this.flash = prev && result.actor ? this.#diff(prev, result.actor) : null;
    this.busy = false;
    if ( rerender ) this.#queueRender();
  }

  /** Spells a feature now grants (a subclass's domain spells, a feat's spell) free up the same pick on the Spells tab:
   *  the pick is released with a note, so the player chooses another instead of losing it at Apply. */
  #releaseGrantedPicks(actor) {
    const granted = new Set((actor?.items ?? []).filter(i => i.type === "spell").map(i => i.name));
    const nameOf = new Map((this.spellIdx ?? []).map(sp => [sp.uuid, sp.name]));
    this.grantedNote = {};
    let changed = false;
    for ( const [key, p] of Object.entries(this.draft.spells ?? {}) ) {
      for ( const kind of ["cantrips", "spells", "copied"] ) {
        const list = p?.[kind];
        if ( !Array.isArray(list) ) continue;
        const keep = list.filter(u => !granted.has(nameOf.get(u)));
        if ( keep.length === list.length ) continue;
        (this.grantedNote[key] ??= []).push(...list.filter(u => !keep.includes(u)).map(u => nameOf.get(u)));
        p[kind] = keep;
        changed = true;
      }
      if ( Array.isArray(p?.prepared) ) p.prepared = p.prepared.filter(u => !granted.has(nameOf.get(u)));
    }
    if ( changed ) this.#save();
  }

  #markBusy() { this.element?.querySelector(".cb-summary")?.classList.add("cb-busy"); }

  /** Numbers that changed since the last preview, for the summary strip highlight. */
  #diff(a, b) {
    const out = {};
    const pick = x => ({ hp: x.system.attributes.hp.max, ac: x.system.attributes.ac.value, speed: x.system.attributes.movement.speeds?.walk ?? x.system.attributes.movement.walk,
      init: x.system.attributes.init.total, ...Object.fromEntries(ABILITIES.map(k => [k, x.system.abilities[k].value])) });
    const pa = pick(a), pb = pick(b);
    for ( const k of Object.keys(pb) ) if ( pa[k] !== pb[k] ) out[k] = true;
    return out;
  }

  /** Save the draft and rebuild the preview. */
  #changed({ lists = false } = {}) {
    if ( !this.#randomizing ) this.randomized = null;
    if ( this.#planMode ) { this.#syncPlan(); this.#markBusy(); this.#planPreviewSoon(); return; }
    this.#save();
    if ( this.tab === "levelup" && this.lu?.target ) { this.#markBusy(); this.#previewLevelSoon(); return; }
    if ( lists ) { this.#loadLists().then(() => this.#recompute()); return; }
    // Coalesce bursts of changes into one rebuild; the summary shows a spinner meanwhile.
    this.#markBusy();
    this.#recomputeSoon();
  }

  #recomputeSoon = debounce(() => this.#recompute(), 120);

  /* -------------------------------------------- */
  /*  Render                                       */
  /* -------------------------------------------- */

  async _renderHTML() {
    const notes = this.actor.getFlag(MODULE_ID, "notes") ?? {};
    const tabs = this.#tabs().map(t => {
      const n = needsConversion(this.actor) ? 0 : this.#badge(t.id);
      const note = notes[t.id] ? `<i class="fa-solid fa-comment cb-tab-note" data-tooltip="Note from your GM"></i>` : "";
      return `<button type="button" class="cb-tab ${this.tab === t.id ? "active" : ""}" data-act="tab" data-tab="${t.id}">
        <i class="fa-solid ${t.icon}"></i><span>${t.label}</span>${note}${n ? `<b class="cb-badge">${n}</b>` : ""}</button>`;
    }).join("");
    let body = "";
    // A character made on the sheet: the builder takes it over first (it never starts it over from scratch).
    if ( needsConversion(this.actor) ) body = this.#convertPanel();
    else try { body = await this[`_tab_${this.tab}`](); }
    catch(err) { console.error(err); body = `<div class="cb-error">${esc(err.message)}</div>`; }
    const errors = (this.result?.errors ?? []).map(e => `<div class="cb-error"><i class="fa-solid fa-triangle-exclamation"></i> ${esc(e)}</div>`).join("");
    const reader = this.reader ? await this.#readerHtml(this.reader) : "";
    return `<div class="cb-root ${this.watch ? "cb-watch" : ""} ${reader ? "cb-has-reader" : ""}">
      ${this.#summary()}
      <nav class="cb-tabs">${tabs}${this.watch ? "" : `<span class="cb-tabs-fill"></span>
        <button type="button" class="cb-tab cb-tour-btn" data-act="tour" data-tooltip="A short guided tour of the builder"><i class="fa-solid fa-circle-question"></i><span>Walkthrough</span></button>`}</nav>
      <main class="cb-main" data-scroll="main">${this.#watchBar()}${this.#noteBanner()}${this.#randomBar()}${errors}${body}</main>
      ${reader ? `<aside class="cb-reader" data-scroll="reader">${reader}</aside>` : ""}
    </div>`;
  }

  _replaceHTML(html, content) {
    const main = content.querySelector("[data-scroll=main]");
    const top = this.keepScroll ? main?.scrollTop : 0;
    this.keepScroll = true;
    const focus = document.activeElement?.dataset?.focusKey;
    const caret = document.activeElement?.selectionStart;
    content.innerHTML = html;
    const m2 = content.querySelector("[data-scroll=main]");
    if ( m2 && top ) m2.scrollTop = top;
    if ( focus ) {
      const el = content.querySelector(`[data-focus-key="${focus}"]`);
      if ( el ) { el.focus(); try { el.setSelectionRange(caret, caret); } catch { /* not text */ } }
    }
    if ( !this.#bound ) { this.#bound = true; this.#bind(content); }
    if ( this.tour ) requestAnimationFrame(() => this.tour?.refresh());
    if ( this.watch ) content.querySelectorAll(".cb-main input:not([data-gm]), .cb-main select:not([data-gm]), .cb-main textarea:not([data-gm])").forEach(el => el.disabled = true);
    else this.#broadcast();
  }

  /** Tell the GM what this builder shows: tab, open choices, a one-line summary. */
  #broadcast() {
    if ( !this.actor.isOwner ) return;
    const a = this.result?.actor;
    const tabs = this.#tabs();
    const open = tabs.reduce((n, t) => n + this.#badge(t.id), 0);
    const classes = a ? Object.values(a.classes ?? {}).map(c => `${c.name} ${c.system.levels}`).join(" / ") : "";
    broadcast({ actorId: this.actor.id, tab: this.tab, open, level: a?.system.details.level ?? 0,
      line: [a?.system.details.race?.name, a?.system.details.background?.name, classes].filter(Boolean).join(" \u00b7 "),
      name: this.draft.details?.name || this.actor.name });
  }

  #watchBar() {
    if ( !this.watch ) return "";
    const live = liveState.get(this.actor.id);
    const who = playersOf(this.actor).map(u => u.name).join(", ") || "No player";
    const seen = live && !live.closed ? `${esc(live.userName)} is on <strong>${esc(live.tab)}</strong>` : "The player's builder isn't open";
    const note = this.actor.getFlag(MODULE_ID, "notes")?.[this.tab] ?? "";
    return `<div class="cb-watchbar">
      <div class="cb-watch-head"><i class="fa-solid fa-eye"></i> <span>Watching ${esc(who)}'s build. ${seen}.</span>
        <span class="cb-status ${statusOf(this.actor) === "submitted" ? "todo" : "done"}">${STATUS_LABEL[statusOf(this.actor)]}</span>
        <label class="cb-check"><input type="checkbox" data-act="follow" data-gm ${this.follow ? "checked" : ""}> Follow the player's tab</label></div>
      <div class="cb-watch-note"><textarea rows="2" data-gm data-focus-key="gm-note-${this.tab}" placeholder="Leave a note for the player on this tab\u2026">${esc(note)}</textarea>
        <button type="button" class="cui-btn cb-btn" data-act="gm-note" data-gm><i class="fa-solid fa-comment"></i> ${note ? "Update note" : "Send note"}</button></div>
    </div>`;
  }

  #convertPanel() {
    const can = game.user.isGM || this.actor.isOwner;
    const classes = this.actor.items.filter(i => i.type === "class").map(c => `${c.name} ${c.system.levels}`).join(" / ");
    const origin = ["race", "background"].map(t => this.actor.items.find(i => i.type === t)?.name).filter(Boolean).join(", ");
    return `<section class="cb-section">
      <h3><i class="fa-solid fa-right-to-bracket"></i> Bring ${esc(this.actor.name)} into the builder</h3>
      <p class="cb-lead">This character was made on the character sheet (${esc([classes, origin].filter(Boolean).join(" · "))}).
        Convert it once, and from then on it levels up, retrains and plans here.</p>
      <ul class="cb-hint">
        <li>Nothing on the sheet changes: class, subclass, species, background, features, spells, inventory, HP and ability scores stay as they are.</li>
        <li>The builder reads the choices already made, so nothing is picked again.</li>
        <li>Imported from D&amp;D Beyond: the class, species and background are swapped for the books' versions, with every
          choice (skills, expertise, subclass, lineage, feats, spells) read from the sheet. Ability scores, HP, inventory and
          coins stay. Anything it couldn't match is listed in the character's changelog.</li>
        <li>A snapshot is saved first. The GM can restore it from the Level Up tab.</li>
      </ul>
      ${can ? `<button type="button" class="cui-btn cb-btn cb-primary cb-big" data-act="convert" data-gm><i class="fa-solid fa-right-to-bracket"></i> Convert to the builder</button>`
        : `<p class="cb-hint">The character's owner or the GM can convert it.</p>`}
    </section>`;
  }

  #noteBanner() {
    if ( this.watch ) return "";
    const note = this.actor.getFlag(MODULE_ID, "notes")?.[this.tab];
    const status = statusOf(this.actor);
    const sent = status === "returned" ? `<div class="cb-gm-banner"><i class="fa-solid fa-rotate-left"></i> Your GM sent this build back. Check the notes on each tab, then submit again.</div>` : "";
    return sent + (note ? `<div class="cb-gm-banner"><i class="fa-solid fa-comment"></i> <span><strong>GM:</strong> ${esc(note)}</span></div>` : "");
  }

  _onClose(options) {
    this.tour?.close({ restoreTab: false });
    CharacterBuilder.#open.delete(this.watch ? `${this.actor.id}:watch` : this.actor.id);
    if ( !this.watch && this.actor.isOwner ) broadcast({ actorId: this.actor.id, tab: this.tab, closed: true, name: this.draft.details?.name || this.actor.name });
    super._onClose?.(options);
  }

  /** Build the previewed character without showing the window (party overview). */
  async computeHeadless() {
    await this.#loadLists();
    await this.#recompute(false);
    return this.result?.actor ?? null;
  }

  /**
   * Conversion of a character made elsewhere (D&D Beyond, another tool): start from `draft`, then answer every question
   * the builder asks with `answer(choice, previewActor)` (undefined leaves it open), pass after pass, until no new
   * question comes up (a subclass or feat brings its own). Runs headless; returns the last preview.
   */
  async answerFromSheet(draft, answer, { passes = 8 } = {}) {
    this.draft = foundry.utils.mergeObject(emptyDraft(this.actor), draft, { inplace: false });
    await this.#loadLists();
    for ( let n = 0; n < passes; n++ ) {
      await this.#recompute(false);
      let added = false;
      for ( const c of this.result.choices ) {
        if ( c.key in this.draft.choices ) continue;
        const v = await answer(c, this.result.actor);
        if ( v === undefined || v === null ) continue;
        this.draft.choices[c.key] = v;
        added = true;
      }
      if ( !added ) break;
    }
    return this.result;
  }

  /** Preview the current draft again (headless). */
  async refreshPreview() {
    await this.#recompute(false);
    return this.result;
  }

  /** Another user changed this actor's builder flags (the player picked something, or the GM left a note). */
  onRemoteUpdate(flags, userId) {
    // Converted elsewhere (the GM's monitor, a level grant): open on the Level Up tab.
    if ( flags.applied?.converted && userId !== game.user.id ) { this.tab = "levelup"; this.lu = {}; this.hadContent = false; }
    if ( "plans" in flags && (this.watch || userId !== game.user.id) ) {
      this.plans = readPlans(this.actor);
      if ( this.planEdit ) { this.#openPlan(this.planEdit); return; }
    }
    if ( "draft" in flags && (this.watch || userId !== game.user.id) ) {
      this.draft = foundry.utils.mergeObject(emptyDraft(this.actor), readDraft(this.actor) ?? {}, { inplace: false });
      if ( this.lists.rules !== this.draft.rules ) return this.#loadLists().then(() => this.#recompute());
      return this.#recompute();
    }
    if ( userId !== game.user.id ) this.#queueRender();
  }

  /** The player's builder reported what it shows. */
  onLive(state) {
    if ( !this.watch ) return;
    if ( this.follow && state.tab && !state.closed && state.tab !== this.tab ) { this.tab = state.tab; this.keepScroll = false; }
    this.#queueRender();
  }

  /* ---------- summary strip ---------- */

  #summary() {
    const a = this.result?.actor;
    const d = this.draft;
    const name = d.details?.name || this.actor.name;
    const img = d.details?.img || this.actor.img;
    const f = this.flash ?? {};
    const spItem = a?.system.details.race;
    const species = spItem && isCustom(spItem) && d.details?.speciesName?.trim() ? d.details.speciesName.trim() : spItem?.name;
    const bgItem = a?.system.details.background;
    const bg = bgItem && isCustom(bgItem) && d.details?.backgroundName?.trim() ? d.details.backgroundName.trim() : bgItem?.name;
    const classes = a ? Object.values(a.classes ?? {}).map(c => `${c.name} ${c.system.levels}${c.subclass ? ` (${c.subclass.name})` : ""}`).join(" / ") : "";
    const line = [species, bg, classes].filter(Boolean).join(" · ") || "A new adventurer";
    const stat = (k, label, value, tip) => `<div class="cb-stat ${f[k] ? "cb-flash" : ""}" ${tip ? `data-tooltip="${esc(tip)}"` : ""}><span>${label}</span><strong>${value ?? "—"}</strong></div>`;
    const abil = ABILITIES.map(k => {
      const v = a?.system.abilities[k]?.value ?? this.draft.base?.[k] ?? "—";
      const base = this.draft.base?.[k];
      const bonus = (typeof v === "number" && base) ? v - base : 0;
      const tip = base ? `Base ${base}${bonus ? `, ${signed(bonus)} from species/background/class` : ""}` : "Not set yet";
      return `<div class="cb-abil ${f[k] ? "cb-flash" : ""}" data-tooltip="${esc(tip)}"><span>${abilityAbbr(k)}</span><strong>${typeof v === "number" ? signed(mod(v)) : "—"}</strong><em>${v}</em></div>`;
    }).join("");
    const ac = a?.system.attributes.ac;
    const acTip = ac ? this.#acTip(ac) : "";
    const hp = a?.system.attributes.hp;
    const hpTip = this.#hpTip();
    return `<header class="cb-summary ${this.busy ? "cb-busy" : ""}">
      <img class="cb-portrait" src="${esc(img)}" alt="">
      <div class="cb-ident">
        <h2>${esc(name)}</h2>
        <div class="cb-subline">${esc(line)}</div>
        <div class="cb-rules"><i class="fa-solid fa-book"></i> ${d.rules} rules${a ? ` · Level ${a.system.details.level}` : ""}</div>
      </div>
      <div class="cb-stats">
        ${stat("hp", "HP", hp?.max || "—", hpTip)}
        ${stat("ac", "AC", ac?.value, acTip)}
        ${stat("speed", "Speed", a ? `${a.system.attributes.movement.speeds?.walk ?? a.system.attributes.movement.walk ?? 0}` : null)}
        ${stat("init", "Init", a ? signed(a.system.attributes.init.total ?? 0) : null)}
        ${stat("prof", "Prof", a ? signed(a.system.attributes.prof ?? 2) : null)}
      </div>
      <div class="cb-abils">${abil}</div>
      <i class="cb-spinner fa-solid fa-circle-notch fa-spin"></i>
    </header>`;
  }

  #acTip(ac) {
    const parts = [];
    if ( ac.armor ) parts.push(`Armor ${ac.armor}`);
    else parts.push(`Base ${ac.base ?? 10}`);
    if ( ac.dex ) parts.push(`Dex ${signed(ac.dex)}`);
    if ( ac.shield ) parts.push(`Shield +${ac.shield}`);
    if ( ac.bonus ) parts.push(`Bonuses ${signed(ac.bonus)}`);
    return `AC ${ac.value} = ${parts.join(" + ")}`;
  }

  #hpTip() {
    const hp = (this.result?.info ?? []).filter(i => i.kind === "hp");
    if ( !hp.length ) return "Choose a class to see hit points";
    const con = mod(this.result.actor?.system.abilities.con.value ?? 10);
    return hp.map(h => `Level ${h.level}: ${h.value === "max" ? h.die : h.value === "avg" ? Math.floor(h.die / 2) + 1 : h.value} ${signed(con)} Con`).join("\n");
  }

  /* ---------- badges ---------- */

  #openCount(tab) {
    return (this.result?.choices ?? []).filter(c => c.tab === tab && this.#todo(c) > 0).length;
  }

  /* ---------- skipped decisions ---------- */

  // Saved in the draft as a list of keys, so they are still skipped when the builder is opened again: a choice's own key,
  // "equip|class" / "equip|background", or a caster at its class level (so gaining a level asks about spells again).

  #isSkipped(key) { return (this.draft.skipped ?? []).includes(key); }

  #setSkipped(key, on) {
    const rest = (this.draft.skipped ?? []).filter(k => k !== key);
    this.draft.skipped = on ? [...rest, key] : rest;
  }

  #spellSkipKey(c) { return `spells|${c.key}|${c.level}`; }

  /** Picks a choice still needs from the player: none once it's skipped. */
  #todo(c) { return this.#isSkipped(c.key) ? 0 : this.#remaining(c); }

  /** Skipping belongs to the real build: not to plans, a retrain in progress or a GM watching. */
  get #canSkip() { return !this.watch && !this.#planMode && !this.rt; }

  #skipButton(key) {
    return this.#canSkip ? `<button type="button" class="cb-link cb-skip" data-act="skip" data-key="${esc(key)}" data-tooltip="Leave this undecided. You can come back to it any time."><i class="fa-solid fa-forward"></i> Skip this decision</button>` : "";
  }

  /** What a skipped decision shows instead of its options. */
  #skippedNote(key, text) {
    return `<div class="cb-skipped-note"><span class="cb-hint">${text}</span>
      ${this.#canSkip ? `<button type="button" class="cui-btn cb-btn cb-mini-btn" data-act="unskip" data-key="${esc(key)}"><i class="fa-solid fa-rotate-left"></i> Decide now</button>` : ""}</div>`;
  }

  #remaining(c) {
    if ( c.kind === "asi" ) return c.done ? 0 : 1;
    if ( c.kind === "unsupported" ) return 0;
    return Math.max(0, (c.count ?? 0) - (c.picked?.length ?? 0));
  }

  #badge(tab) {
    const d = this.draft;
    if ( tab === "class" ) return (d.classes.length ? 0 : 1) + this.#openCount("class");
    if ( tab === "species" ) return (d.species ? 0 : 1) + this.#openCount("species");
    if ( tab === "background" ) return (d.background ? 0 : 1) + this.#openCount("background");
    if ( tab === "levelup" ) return this.lu?.target ? this.#luOpen() : (canLevel(this.actor).ok ? 1 : 0);
    if ( tab === "abilities" ) return evaluate(d.abilities).complete ? 0 : 1;
    if ( tab === "spells" ) return (this.casters ?? []).reduce((n, c) => n + this.#spellsOpen(c), 0);
    if ( tab === "equipment" ) return (this.equip ?? []).reduce((n, s) => n + this.#equipOpen(s), 0);
    if ( tab === "description" ) return d.details?.name ? 0 : 1;
    return 0;
  }

  /* -------------------------------------------- */
  /*  Tabs                                         */
  /* -------------------------------------------- */

  async _tab_home() {
    const d = this.draft;
    const allowed = setting("allowedRules") ?? "both";
    const rulesBtn = r => `<button type="button" class="cb-choice-card ${d.rules === r ? "picked" : ""}" data-act="rules" data-value="${r}" ${allowed !== "both" && allowed !== r ? "disabled" : ""}>
      <strong>${r} rules</strong><span>${r === "2024" ? "The revised Player's Handbook: origin feats from backgrounds, weapon mastery, species without ability bonuses." : "The original 5e rules: ability bonuses from your race, subraces, feats as an optional rule."}</span></button>`;
    const hpAllowed = setting("hpMethod") ?? "choice";
    const hpBtns = Object.entries(HP_METHODS).map(([k, label]) => `<button type="button" class="cb-pill ${d.hp.method === k ? "on" : ""}" data-act="hp-method" data-value="${k}"
      ${hpAllowed !== "choice" && hpAllowed !== k ? "disabled" : ""}>${label}</button>`).join("");
    return `<section class="cb-section">
      <h3>Welcome</h3>
      <p class="cb-lead">Build your character one tab at a time. Red badges show what still needs a choice; <strong>Skip this decision</strong> leaves one for later (or for good). Everything saves as you go, and nothing touches your character sheet until you press <strong>Apply</strong> on the Finish tab.</p>
    </section>
    <section class="cb-section">
      <h3>Rule set</h3>
      <p class="cb-hint">Each character uses one rule set. Only options from that rule set are shown.${allowed !== "both" ? " Your GM allows only this one." : ""}</p>
      <div class="cb-grid cb-grid-2">${rulesBtn("2024")}${rulesBtn("2014")}</div>
    </section>
    ${await this.#booksSection()}
    <section class="cb-section">
      <h3>Hit points</h3>
      <p class="cb-hint">Level 1 is always the maximum. ${hpAllowed === "choice" ? "Your GM lets you pick how later levels work." : "Your GM has set this."}</p>
      <div class="cb-pills">${hpBtns}</div>
    </section>`;
  }

  /* ---------- pickers ---------- */

  #pickGrid(list, act, picked, { search, empty, extra } = {}) {
    const q = (this.search[act] ?? "").toLowerCase();
    const items = list.filter(e => !q || e.name.toLowerCase().includes(q) || blurb(e.system?.description?.value, 400).toLowerCase().includes(q));
    const cards = items.map(e => `<button type="button" class="cb-card ${picked === e.uuid ? "picked" : ""}" data-act="${act}" data-uuid="${e.uuid}">
        <img src="${esc(e.img)}" alt="">
        <div class="cb-card-body">
          <div class="cb-card-head"><strong>${esc(e.name)}</strong><span class="cb-book">${esc(e.book ?? "")}</span></div>
          ${extra ? `<div class="cb-card-meta">${extra(e)}</div>` : ""}
          <p>${esc(blurb(e.system?.description?.value))}</p>
        </div>
      </button>`).join("");
    return `<div class="cb-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="${search ?? "Search"}" value="${esc(this.search[act] ?? "")}" data-act="search" data-key="${act}" data-focus-key="search-${act}"></div>
      <div class="cb-grid">${cards || `<p class="cb-empty">${empty ?? "Nothing matches."}</p>`}</div>`;
  }

  async #hero(uuid, { meta, change, remove }) {
    const doc = await loadItem(uuid);
    if ( !doc ) return `<div class="cb-error">This option is no longer available.</div>`;
    const desc = await this.#desc(uuid);
    return `<div class="cb-hero">
      <img src="${esc(doc.img)}" alt="">
      <div class="cb-hero-body">
        <div class="cb-card-head"><h3>${esc(doc.name)}</h3><span class="cb-book">${esc(doc.system?.source?.book ?? "")}${doc.system?.source?.page ? ` p.${esc(doc.system.source.page)}` : ""}</span></div>
        ${meta ? `<div class="cb-card-meta">${meta}</div>` : ""}
        <details class="cb-desc"><summary>Description</summary><div class="cb-rich">${desc}</div></details>
      </div>
      ${change ? `<button type="button" class="cui-btn cb-btn cb-ghost" data-act="${change}"><i class="fa-solid fa-rotate"></i> Change</button>` : ""}
      ${remove != null ? `<button type="button" class="cui-btn cb-btn cb-ghost" data-act="remove-class" data-index="${remove}"><i class="fa-solid fa-xmark"></i> Remove</button>` : ""}
    </div>`;
  }

  /** Side reader: a spell's full card (level, school, casting time, range, components, duration, text), or any item's text. */
  async #readerHtml(uuid) {
    const doc = await loadItem(uuid);
    if ( !doc ) return "";
    const desc = await this.#desc(uuid);
    const close = `<button type="button" class="cb-reader-close" data-act="reader-close" data-tooltip="Close"><i class="fa-solid fa-xmark"></i></button>`;
    const src = [doc.system?.source?.book, doc.system?.source?.page ? `p.${doc.system.source.page}` : ""].filter(Boolean).join(" ");
    if ( doc.type !== "spell" ) {
      return `${close}<div class="cb-reader-head"><img src="${esc(doc.img)}" alt=""><div><h3>${esc(doc.name)}</h3><span class="cb-dimtext">${esc(src)}</span></div></div>
        <div class="cb-rich">${desc}</div>`;
    }
    const sys = doc.system;
    const L = doc.labels ?? {};
    const school = CONFIG.DND5E.spellSchools[sys.school]?.label ?? "";
    const props = sys.properties ?? new Set();
    const has = p => props.has?.(p) ?? (Array.isArray(props) && props.includes(p));
    const comps = L.components?.vsm || ["vocal", "somatic", "material"].filter(has).map(p => p[0].toUpperCase()).join(", ");
    const mat = sys.materials?.value ? ` (${sys.materials.value})` : "";
    const act = L.activation || [sys.activation?.value, CONFIG.DND5E.activityActivationTypes?.[sys.activation?.type]?.label ?? sys.activation?.type].filter(Boolean).join(" ");
    const range = L.range || [sys.range?.value, CONFIG.DND5E.movementUnits?.[sys.range?.units]?.label ?? CONFIG.DND5E.rangeTypes?.[sys.range?.units] ?? sys.range?.units].filter(Boolean).join(" ");
    const dur = L.duration || [sys.duration?.value, CONFIG.DND5E.timePeriods?.[sys.duration?.units] ?? sys.duration?.units].filter(Boolean).join(" ");
    const line = sys.level ? `Level ${sys.level} ${school}` : `${school} cantrip`;
    const tags = [has("concentration") ? `<span class="cb-tag">Concentration</span>` : "", has("ritual") ? `<span class="cb-tag">Ritual</span>` : ""].join("");
    const idx = (this.spellIdx ?? []).find(x => x.uuid === uuid);
    const lists = idx ? [...idx.classes].map(c => c.split("-").map(w => w.capitalize()).join(" ")).sort().join(", ") : "";
    const row = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(String(v))}</dd></div>` : "";
    return `${close}<div class="cb-reader-head"><img src="${esc(doc.img)}" alt=""><div><h3>${esc(doc.name)}</h3><span class="cb-dimtext">${esc(line)}</span> ${tags}</div></div>
      <dl class="cb-reader-stats">${row("Casting time", act)}${row("Range", range)}${row("Components", comps + mat)}${row("Duration", dur)}${row("Spell lists", lists)}${row("Source", src)}</dl>
      <div class="cb-rich">${desc}</div>`;
  }

  async #desc(uuid) {
    if ( !this.descs.has(uuid) ) {
      const doc = await loadItem(uuid);
      const html = doc?.system?.description?.value ?? "";
      // Resolve @abilities.wis.mod and similar against the character being built.
      const rollData = this.result?.actor?.getRollData?.() ?? doc?.getRollData?.() ?? {};
      this.descs.set(uuid, await foundry.applications.ux.TextEditor.implementation.enrichHTML(html, { relativeTo: doc, rollData, secrets: false }));
    }
    return this.descs.get(uuid);
  }

  /* ---------- class ---------- */

  async _tab_class() {
    const d = this.draft;
    const pickGrid = (act, intro) => `<section class="cb-section"><h3>${intro}</h3>
        <p class="cb-hint">Your class decides your hit points, proficiencies and most of your abilities.</p>
        ${this.#pickGrid(this.lists.classes.filter(c => !d.classes.some(x => x.uuid === c.uuid)), act, null, { search: "Search classes", empty: `No ${d.rules} classes found. Ask your GM to add a book.`,
          extra: e => `<span><i class="fa-solid fa-heart"></i> ${esc(e.system?.hd?.denomination ?? "")}</span><span><i class="fa-solid fa-star"></i> ${esc((e.system?.primaryAbility?.value ?? []).map(abilityAbbr).join(" or "))}</span>` })}
      </section>`;
    if ( !d.classes.length ) return pickGrid("pick-class", "Choose a class");
    const cap = setting("levelCap") || 20;
    const total = d.classes.reduce((n, c) => n + c.levels, 0);
    const out = [];
    for ( const [i, cls] of d.classes.entries() ) {
      const doc = await loadItem(cls.uuid);
      const others = total - cls.levels;
      const levelOpts = Array.fromRange(Math.max(1, cap - others), 1).map(l => `<option value="${l}" ${l === cls.levels ? "selected" : ""}>Level ${l}</option>`).join("");
      const hero = await this.#hero(cls.uuid, { change: i === 0 ? "clear-class" : null, remove: i > 0 ? i : null,
        meta: `<span><i class="fa-solid fa-heart"></i> Hit die ${esc(doc?.system?.hd?.denomination ?? "")}</span>
          <span><i class="fa-solid fa-star"></i> ${esc((Array.from(doc?.system?.primaryAbility?.value ?? [])).map(abilityLabel).join(" or "))}</span>
          <label class="cb-level">Level <select data-act="class-level" data-index="${i}">${levelOpts}</select></label>
          ${i > 0 ? `<span class="cb-tag">Multiclass</span>` : ""}` });
      const levels = [];
      for ( let l = 1; l <= cls.levels; l++ ) levels.push(await this.#levelBlock(l, doc?.system?.identifier, d.classes.length > 1 ? doc?.name : null));
      out.push(`<section class="cb-section">${hero}</section>${levels.join("")}`);
    }
    const allowMc = setting("allowMulticlass") !== false && total < cap;
    if ( allowMc ) {
      if ( this.addingClass ) out.push(pickGrid("add-class", "Add another class"));
      else out.push(`<section class="cb-section"><button type="button" class="cui-btn cb-btn" data-act="adding-class"><i class="fa-solid fa-plus"></i> Add another class (multiclass)</button>
        <span class="cb-hint">Level ${total} of ${cap}. Multiclass requirements are checked when the build is applied; the Level Up tab checks them for you.</span></section>`);
    }
    return out.join("");
  }

  async #booksSection() {
    const books = (await bookCatalog()).filter(b => b.enabled && b.ruleSet === this.draft.rules);
    const cross = Object.entries(game.settings.get(MODULE_ID, "crossRules") ?? {}).filter(([, v]) => v).map(([k]) => k);
    return `<section class="cb-section"><h3>Books <span class="cb-dimtext">${books.length} on for ${this.draft.rules} rules</span>
        <span class="cb-spacer"></span><button type="button" class="cui-btn cb-btn cb-ghost" data-act="books"><i class="fa-solid fa-book"></i> ${game.user.isGM ? "Choose books" : "See all books"}</button></h3>
      <div class="cb-chips">${books.map(b => `<span class="cb-chip" data-tooltip="${esc(b.title)}">${esc(b.key)}</span>`).join("")}</div>
      ${cross.length ? `<p class="cb-hint">Your GM also allows ${cross.map(k => CROSS_TYPES[k]?.toLowerCase() ?? k).join(", ")} from the other rule set.</p>` : ""}</section>`;
  }

  async #levelBlock(level, ident, className, charLevel = null) {
    const tl = this.#shown?.timeline ?? [];
    const info = this.#shown?.info ?? [];
    const entries = tl.filter(e => e.tab === "class" && e.level === level && (!ident || !e.classIdentifier || e.classIdentifier === ident));
    const hp = info.find(i => i.kind === "hp" && i.level === level && (!ident || i.classIdentifier === ident));
    const parts = [];
    // Every level but the first class's 1st (which is the maximum) rolls: a multiclass's 1st level too.
    if ( hp && !this.#planMode && ["roll", "rollhalf"].includes(this.draft.hp.method) && hp.value !== "max" ) {
      const k = `${hp.classIdentifier}-${level}`;
      const rolled = this.draft.hp.rolls?.[k];
      parts.push(`<div class="cb-inline-row"><span><i class="fa-solid fa-heart"></i> Hit points (d${hp.die})</span>
        ${rolled ? `<strong>${rolled}</strong>` : `<button type="button" class="cui-btn cb-btn" data-act="roll-hp" data-key="${k}" data-die="${hp.die}"><i class="fa-solid fa-dice"></i> Roll</button>`}</div>`);
    }
    for ( const e of entries ) parts.push(await this.#entry(e));
    const open = entries.filter(e => e.kind !== "grant" && (this.#planMode ? this.#remaining(e) : this.#todo(e)) > 0).length;
    return `<section class="cb-section cb-level-block">
      <h3><span class="cb-level-num">${charLevel ?? level}</span> ${charLevel ? `<span class="cb-dimtext">Level ${charLevel}</span> ` : ""}${className ? `${esc(className)} ` : ""}${charLevel ? level : `Level ${level}`}${open ? `<b class="cb-badge">${open}</b>` : ""}</h3>
      ${parts.join("") || `<p class="cb-hint">Nothing new at this level.</p>`}
    </section>`;
  }

  /* ---------- plans ---------- */

  /** Open a plan in the Plan tab and run it to its last level. */
  async #openPlan(id) {
    this.planEdit = id;
    const p = this.editingPlan;
    if ( !p ) { this.planDraft = null; this.planResult = null; return this.#queueRender(); }
    this.planDraft = planDraft(this.draft, p);
    this.planResult = null;
    this.keepScroll = true;
    this.#queueRender();
    return this.#planPreview();
  }

  #planPreviewSoon = debounce(() => this.#planPreview(), 150);

  async #planPreview() {
    const p = this.editingPlan;
    if ( !p || !this.planDraft ) return;
    const run = ++this.#planRun;
    // Rebuild the classes from the plan (levels may have changed), keeping the picks made so far.
    this.planDraft.classes = planDraft(this.draft, p).classes;
    for ( const c of this.planDraft.classes ) {
      const doc = await loadItem(c.uuid);
      const ident = doc?.system?.identifier;
      if ( ident && !this.subclassCache.has(ident) ) this.subclassCache.set(ident, await options("subclass", this.draft.rules, { classIdentifier: ident }));
    }
    let r;
    try { r = await preview(this.actor, this.planDraft, this.#ctx()); await addOriginLanguages(r.actor, this.draft, { preview: true }); }
    catch(err) { console.error(err); r = { actor: null, choices: [], info: [], timeline: [], errors: [err.message] }; }
    if ( run !== this.#planRun ) return;
    this.planResult = r;
    this.planCasters = r.actor ? casters(r.actor, this.draft.rules) : [];
    this.#queueRender();
  }

  #planRun = 0;

  /** Store the open plan's picks (only what differs from the build) and save. */
  #syncPlan() {
    const p = this.editingPlan;
    if ( !p || !this.planDraft ) return;
    syncPlan(p, this.planDraft, this.draft);
    this.#savePlans();
  }

  async #onPlanClick(act, el) {
    const plans = this.plans;
    const id = el.dataset.id;
    switch ( act ) {
      case "ov-target": this.ovTarget = id; return this.#queueRender();
      case "plan-new": {
        const p = newPlan(`Plan ${plans.list.length + 1}`, this.draft);
        // Start with the main class all the way to the level cap; change any level on the ladder.
        const cap = setting("levelCap") || 20;
        const main = this.draft.classes[0]?.uuid;
        if ( main ) for ( let l = draftLevel(this.draft) + 1; l <= cap; l++ ) p.levels[l] = main;
        plans.list.push(p);
        if ( !plans.active ) plans.active = p.id;
        this.#savePlans();
        return this.#openPlan(p.id);
      }
      case "plan-edit": this.planView = "edit"; return this.#openPlan(id);
      case "plan-view": this.planView = el.dataset.view; this.keepScroll = false; return this.#queueRender();
      case "plan-close": this.planEdit = null; this.planDraft = null; this.planResult = null; this.keepScroll = false; return this.#queueRender();
      case "plan-active": plans.active = plans.active === id ? null : id; this.#savePlans(); return this.#queueRender();
      case "plan-dup": {
        const src = plans.list.find(p => p.id === id);
        if ( !src ) return;
        plans.list.push({ ...foundry.utils.deepClone(src), id: foundry.utils.randomID(), name: `${src.name} (copy)`, created: Date.now() });
        this.#savePlans();
        return this.#queueRender();
      }
      case "plan-delete": {
        const p = plans.list.find(x => x.id === id);
        if ( !p || !(await DialogV2.confirm({ classes: ["cui-app", "cui-dialog"], window: { title: "Delete plan?" }, content: `<p>Delete the plan <strong>${esc(p.name)}</strong>? This can't be undone.</p>` })) ) return;
        plans.list = plans.list.filter(x => x.id !== id);
        if ( plans.active === id ) plans.active = null;
        if ( this.planEdit === id ) { this.planEdit = null; this.planDraft = null; this.planResult = null; }
        this.#savePlans();
        return this.#queueRender();
      }
      case "plan-spell": {
        const p = this.editingPlan;
        if ( !p ) return;
        const { level, key, kind, uuid } = el.dataset;
        const max = Number(el.dataset.max);
        p.spellsAt ??= {};
        const slot = ((p.spellsAt[level] ??= {})[key] ??= { cantrips: [], spells: [] });
        const cur = slot[kind] ?? [];
        slot[kind] = cur.includes(uuid) ? cur.filter(x => x !== uuid) : cur.length < max ? [...cur, uuid] : cur;
        p.updated = Date.now();
        this.planDraft.spells = planDraft(this.draft, p).spells;
        this.#savePlans();
        return this.#queueRender();
      }
      case "plan-fill": {
        const p = this.editingPlan;
        if ( !p ) return;
        const cap = setting("levelCap") || 20;
        const ladder = planLadder(this.draft, p);
        const start = (ladder.at(-1)?.level ?? draftLevel(this.draft)) + 1;
        for ( let l = start; l <= cap; l++ ) p.levels[l] = el.dataset.uuid;
        this.#savePlans();
        return this.#openPlan(p.id);
      }
    }
  }

  /** Class name for a uuid from the class list (or the item itself). */
  async #className(uuid) {
    return this.lists.classes.find(c => c.uuid === uuid)?.name ?? (await loadItem(uuid))?.name ?? "Unknown class";
  }

  /** "Fighter 5 / Wizard 15" for a plan's end state. */
  async #planSummary(p) {
    const counts = new Map(this.draft.classes.map(c => [c.uuid, c.levels]));
    for ( const { uuid } of plannedLevels(p, draftLevel(this.draft)) ) counts.set(uuid, (counts.get(uuid) ?? 0) + 1);
    const parts = [];
    for ( const [u, n] of counts ) parts.push(`${await this.#className(u)} ${n}`);
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    return { text: parts.join(" / "), total };
  }

  /* ---------- build overview ---------- */

  /** Every level of a plan with its class: today's levels (by class level), then the planned ones (by character level). */
  #fullLadder(p) {
    const identOf = uuid => this.lists.classes.find(c => c.uuid === uuid)?.system?.identifier ?? fromUuidSync(uuid)?.system?.identifier;
    const out = [];
    for ( const c of this.draft.classes ) for ( let l = 1; l <= c.levels; l++ ) out.push({ level: null, uuid: c.uuid, classLevel: l, ident: identOf(c.uuid) });
    for ( const l of (p ? planLadder(this.draft, p) : []) ) out.push({ ...l, ident: identOf(l.uuid) });
    return out;
  }

  /** A plan run to its end, cached until the plan or the build changes; computed in the background. */
  #planSnapshot(p) {
    const sig = JSON.stringify([p.levels, p.choices, p.spellsAt, this.draft.classes, this.draft.choices, this.draft.species, this.draft.background]);
    this.ovCache ??= new Map();
    const hit = this.ovCache.get(p.id);
    if ( hit?.sig === sig ) return hit.result;
    if ( hit?.pending === sig ) return null;
    this.ovCache.set(p.id, { pending: sig, result: hit?.result ?? null });
    (async () => {
      const pd = planDraft(this.draft, p);
      for ( const c of pd.classes ) {
        const doc = await loadItem(c.uuid);
        const ident = doc?.system?.identifier;
        if ( ident && !this.subclassCache.has(ident) ) this.subclassCache.set(ident, await options("subclass", this.draft.rules, { classIdentifier: ident }));
      }
      let r = null;
      try { r = await preview(this.actor, pd, this.#ctx()); await addOriginLanguages(r?.actor, this.draft, { preview: true }); } catch(err) { console.error(err); }
      this.ovCache.set(p.id, { sig, result: r ? { ...r, draft: pd } : null });
      this.#queueRender();
    })();
    return null;
  }

  #nameOf = uuid => { try { return fromUuidSync(uuid)?.name ?? null; } catch { return null; } };

  /** Current build next to one plan's end state. */
  #overview(p, planResult = null) {
    const cur = summarize(this.result?.actor, this.result, this.draft, this.#fullLadder(null), this.#nameOf);
    const pr = planResult ?? (p ? this.#planSnapshot(p) : null);
    const planned = p ? summarize(pr?.actor, pr, pr?.draft ?? planDraft(this.draft, p), this.#fullLadder(p), this.#nameOf) : null;
    const cols = [column(cur, "Current build")];
    if ( p ) cols.push(column(planned, `${p.name}${this.plans.active === p.id ? " (active)" : ""}`, cur));
    return `<div class="cb-ov ${p ? "cb-ov-two" : ""}">${cols.join("")}</div>`;
  }

  async _tab_plan() {
    const p = this.editingPlan;
    if ( !p ) return this.#planList();
    return this.#planEditor(p);
  }

  async #planList() {
    const plans = this.plans.list;
    const cards = [];
    for ( const p of plans ) {
      const sum = await this.#planSummary(p);
      const active = this.plans.active === p.id;
      cards.push(`<div class="cb-plan-card ${active ? "active" : ""}">
        <div class="cb-plan-card-head"><i class="fa-solid fa-route"></i><strong>${esc(p.name)}</strong>${active ? `<span class="cb-plan-tag">Active</span>` : ""}</div>
        <p>${esc(sum.text)} <span class="cb-dimtext">· level ${sum.total}</span></p>
        <p class="cb-dimtext">${Object.keys(p.choices ?? {}).length} planned pick${Object.keys(p.choices ?? {}).length === 1 ? "" : "s"}${p.updated ? ` · edited ${new Date(p.updated).toLocaleDateString()}` : ""}</p>
        <div class="cb-pills">
          <button type="button" class="cui-btn cb-btn cb-primary" data-act="plan-edit" data-id="${p.id}"><i class="fa-solid fa-pen"></i> Edit</button>
          <button type="button" class="cui-btn cb-btn ${active ? "cb-ghost" : ""}" data-act="plan-active" data-id="${p.id}"><i class="fa-solid fa-${active ? "circle-xmark" : "circle-check"}"></i> ${active ? "Unset active" : "Set active"}</button>
          <button type="button" class="cui-btn cb-btn cb-ghost" data-act="plan-dup" data-id="${p.id}"><i class="fa-solid fa-copy"></i> Duplicate</button>
          <button type="button" class="cui-btn cb-btn cb-ghost" data-act="plan-delete" data-id="${p.id}"><i class="fa-solid fa-trash"></i> Delete</button>
        </div></div>`);
    }
    return `<section class="cb-section"><h3>Level plans</h3>
      <p class="cb-lead">Map out your character to level ${setting("levelCap") || 20}: which class each level goes to, and the subclass, feats, options and spells you want. Keep as many plans as you like. The <strong>active</strong> plan is the one Level Up follows: it marks your planned class and picks, and can fill them in for you.</p>
      <div class="cb-pills"><button type="button" class="cui-btn cb-btn cb-primary" data-act="plan-new"><i class="fa-solid fa-plus"></i> New plan</button></div>
      </section>
      <section class="cb-section">${cards.join("") || `<p class="cb-empty">No plans yet.</p>`}</section>
      ${this.#overviewSection()}`;
  }

  #overviewSection() {
    const plans = this.plans.list;
    const target = plans.find(p => p.id === this.ovTarget) ?? this.activePlan ?? plans[0] ?? null;
    const pills = plans.length ? `<div class="cb-pills"><span class="cb-dimtext">Compare with:</span>${plans.map(p => `<button type="button" class="cb-pill ${target?.id === p.id ? "on" : ""}" data-act="ov-target" data-id="${p.id}">${esc(p.name)}</button>`).join("")}</div>` : "";
    return `<section class="cb-section"><h3>Build overview</h3>
      <p class="cb-hint">Your character today${target ? " next to where a plan ends up. What the plan adds is highlighted" : ""}.</p>${pills}
      ${this.#overview(target)}</section>`;
  }

  async #planEditor(p) {
    const cap = setting("levelCap") || 20;
    const cur = draftLevel(this.draft);
    const ladder = planLadder(this.draft, p);
    const last = ladder.at(-1)?.level ?? cur;
    const active = this.plans.active === p.id;
    const dupe = n => this.lists.classes.filter(c => c.name === n).length > 1;
    const classOpts = sel => this.lists.classes.map(c => `<option value="${c.uuid}" ${sel === c.uuid ? "selected" : ""}>${esc(c.name)}${dupe(c.name) ? ` (${esc(c.book ?? "")})` : ""}</option>`).join("");
    // The ladder: one row per planned level, plus one empty row to extend the plan.
    const rows = [];
    for ( const l of ladder ) {
      rows.push(`<div class="cb-ladder-row"><span class="cb-level-num">${l.level}</span>
        <select data-act="plan-level" data-level="${l.level}"><option value="">Stop the plan here</option>${classOpts(l.uuid)}</select>
        <span class="cb-dimtext">${esc(await this.#className(l.uuid))} ${l.classLevel}</span></div>`);
    }
    if ( last < cap ) rows.push(`<div class="cb-ladder-row cb-ladder-next"><span class="cb-level-num">${last + 1}</span>
        <select data-act="plan-level" data-level="${last + 1}"><option value="">Add level ${last + 1}…</option>${classOpts(null)}</select>
        ${ladder.length ? `<button type="button" class="cui-btn cb-btn cb-ghost" data-act="plan-fill" data-uuid="${ladder.at(-1).uuid}"><i class="fa-solid fa-angles-down"></i> ${esc(await this.#className(ladder.at(-1).uuid))} to level ${cap}</button>` : ""}</div>`);
    // Early warnings: multiclass ability requirements (today's scores and the plan's scores at the end).
    const warns = [];
    const seen = new Set(this.draft.classes.map(c => c.uuid));
    for ( const l of ladder ) {
      if ( seen.has(l.uuid) ) continue;
      seen.add(l.uuid);
      const doc = await loadItem(l.uuid);
      if ( !doc || !this.result?.actor ) continue;
      const now = multiclassBlock(this.result.actor, doc);
      const end = this.planResult?.actor ? multiclassBlock(this.planResult.actor, doc) : now;
      if ( end ) warns.push(`Level ${l.level}, ${doc.name}: ${end}. Your plan never reaches it.`);
      else if ( now ) warns.push(`Level ${l.level}, ${doc.name}: ${now} today; make sure an ability increase gets you there before level ${l.level}.`);
    }
    const r = this.planResult;
    const blocks = [];
    if ( r ) {
      for ( const l of ladder ) {
        const doc = await loadItem(l.uuid);
        blocks.push(await this.#levelBlock(l.classLevel, doc?.system?.identifier, doc?.name, l.level));
        // The spells this level brings, picked for this level.
        const ident = doc?.system?.identifier;
        const c = (this.planCasters ?? []).find(x => x.key === ident);
        const np = c && r.actor ? newPicksAt(r.actor, this.draft.rules, ident, l.classLevel) : null;
        if ( np && (np.cantrips || np.spells) ) blocks.push(this.#planSpellBlock(p, l, c, np));
        // Species or feat steps tied to character level.
        for ( const e of (r.timeline ?? []).filter(e => e.tab && e.tab !== "class" && e.kind !== "hp" && e.level === l.level) ) blocks.push(await this.#entry(e));
      }
    }
    const errors = (r?.errors ?? []).map(e => `<div class="cb-error">${esc(e)}</div>`).join("");
    return `<section class="cb-section"><div class="cb-plan-head">
        <button type="button" class="cui-btn cb-btn cb-ghost" data-act="plan-close"><i class="fa-solid fa-arrow-left"></i> All plans</button>
        <input type="text" class="cb-plan-name" data-act="plan-name" value="${esc(p.name)}" data-focus-key="plan-name">
        <button type="button" class="cui-btn cb-btn ${active ? "cb-primary" : ""}" data-act="plan-active" data-id="${p.id}"><i class="fa-solid fa-${active ? "star" : "circle-check"}"></i> ${active ? "Active plan" : "Set active"}</button>
        <button type="button" class="cui-btn cb-btn ${this.planView === "overview" ? "cb-primary" : ""}" data-act="plan-view" data-view="${this.planView === "overview" ? "edit" : "overview"}"><i class="fa-solid fa-${this.planView === "overview" ? "pen" : "table-list"}"></i> ${this.planView === "overview" ? "Edit plan" : "Overview"}</button>
        <button type="button" class="cui-btn cb-btn cb-ghost" data-act="plan-delete" data-id="${p.id}"><i class="fa-solid fa-trash"></i></button>
      </div>
      ${this.planView === "overview" ? `</section><section class="cb-section"><h3>Overview</h3><p class="cb-hint">Today next to the end of this plan; what the plan adds is highlighted.</p>${this.#overview(p, r ? { ...r, draft: this.planDraft } : null)}</section>` : `
      <p class="cb-hint">Your character is level ${cur}. Pick a class for each level up to ${cap}; the choices for every planned level appear below. Planned picks never change your character: Level Up only points them out${active ? "" : " once this plan is active"}.</p>
      ${warns.map(w => `<div class="cb-plan-warn"><i class="fa-solid fa-triangle-exclamation"></i> ${esc(w)}</div>`).join("")}
      <div class="cb-ladder">${rows.join("")}</div></section>
      ${errors}
      ${r ? blocks.join("") || `<p class="cb-hint">Add a level to start planning.</p>` : `<p class="cb-hint"><i class="fa-solid fa-spinner fa-spin"></i> Working out your plan…</p>`}`}`;
  }

  /** The spells one planned level brings: pick exactly that level's new cantrips and spells. */
  #planSpellBlock(p, l, c, np) {
    const at = plannedSpellsAt(p, l.level, c.key);
    const idx = this.spellIdx ?? [];
    // Spells already known, or planned at another level, can't be picked again here.
    const elsewhere = new Map();
    const known = this.isApplied ? this.actor.items.filter(i => i.type === "spell").map(i => i._stats?.compendiumSource).filter(Boolean)
      : [...(this.draft.spells?.[c.key]?.cantrips ?? []), ...(this.draft.spells?.[c.key]?.spells ?? [])];
    for ( const u of known ) elsewhere.set(u, "Known");
    for ( const [lv, byClass] of Object.entries(p.spellsAt ?? {}) ) {
      if ( Number(lv) === l.level ) continue;
      for ( const u of [...(byClass?.[c.key]?.cantrips ?? []), ...(byClass?.[c.key]?.spells ?? [])] ) elsewhere.set(u, `Level ${lv}`);
    }
    const kinds = [];
    if ( np.cantrips ) kinds.push({ kind: "cantrips", label: "Cantrips", max: np.cantrips, levels: [0] });
    if ( np.spells && np.maxLevel ) kinds.push({ kind: "spells", label: c.spellbook ? "Spellbook" : "Spells", max: np.spells, levels: Array.fromRange(np.maxLevel, 1) });
    if ( !kinds.length ) return "";
    const picked = [...at.cantrips, ...at.spells];
    const done = kinds.every(k => (at[k.kind]?.length ?? 0) >= k.max);
    const counters = kinds.map(k => `<span class="cb-status ${(at[k.kind]?.length ?? 0) >= k.max ? "done" : "todo"}">${k.label} ${at[k.kind]?.length ?? 0} / ${k.max}</span>`).join(" ");
    const chips = picked.map(u => idx.find(x => x.uuid === u)).filter(Boolean)
      .map(sp => `<span class="cb-chip cb-planned">${esc(sp.name)}${sp.level ? ` <em>${sp.level}</em>` : ""}</span>`).join("");
    const openKey = `planspells|${l.level}|${c.key}`;
    const open = this.expanded.has(openKey);
    let picker = "";
    if ( open ) {
      const pillKey = `${c.key}@${l.level}`;
      const allLevels = [...(np.cantrips ? [0] : []), ...(kinds.find(k => k.kind === "spells")?.levels ?? [])];
      const sel = allLevels.includes(this.spellLevel?.[pillKey]) ? this.spellLevel[pillKey] : allLevels[0];
      const kind = sel === 0 ? kinds.find(k => k.kind === "cantrips") : kinds.find(k => k.kind === "spells");
      const pills = allLevels.map(v => `<button type="button" class="cb-pill ${sel === v ? "on" : ""}" data-act="spell-level" data-key="${pillKey}" data-value="${v}">${v === 0 ? "Cantrips" : `Level ${v}`}</button>`).join("");
      const q = (this.search[`plansp-${pillKey}`] ?? "").toLowerCase();
      const list = optionsFor(idx, c, sel).filter(sp => !q || sp.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
      const mine = new Set(at[kind.kind] ?? []);
      const full = mine.size >= kind.max;
      const schools = CONFIG.DND5E.spellSchools ?? {};
      const rows = list.map(sp => {
        const on = mine.has(sp.uuid);
        const other = elsewhere.get(sp.uuid);
        return `<div class="cb-option ${on ? "on" : ""}">
          <button type="button" class="cb-option-pick" data-act="plan-spell" data-level="${l.level}" data-key="${c.key}" data-kind="${kind.kind}" data-max="${kind.max}" data-uuid="${sp.uuid}" ${(!on && full) || other ? "disabled" : ""}>
            <i class="fa-${on ? "solid fa-circle-check" : "regular fa-circle"}"></i><img src="${esc(sp.img)}" alt="">
            <strong>${esc(sp.name)}</strong>
            <span class="cb-spell-meta">${other ? `<span class="cb-tag">${esc(other)}</span>` : esc(schools[sp.school]?.label ?? "")}${sp.concentration ? ` <span class="cb-tag">C</span>` : ""}${sp.ritual ? ` <span class="cb-tag">R</span>` : ""}</span>
            <span class="cb-book">${esc(sp.book ?? "")}</span></button>
          <button type="button" class="cb-option-more ${this.reader === sp.uuid ? "on" : ""}" data-act="read" data-uuid="${sp.uuid}" data-tooltip="Read"><i class="fa-solid fa-book-open"></i></button>
        </div>`;
      }).join("");
      picker = `<div class="cb-pills">${pills}</div>
        <div class="cb-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Search spells" value="${esc(this.search[`plansp-${pillKey}`] ?? "")}" data-act="search" data-key="plansp-${pillKey}" data-focus-key="search-plansp-${pillKey}"></div>
        <div class="cb-options">${rows || `<p class="cb-empty">No spells at this level.</p>`}</div>`;
    }
    return `<div class="cb-choice cb-plan-spells ${done ? "done" : "todo"}">
      <div class="cb-choice-head"><strong>${esc(c.name)} spells at level ${l.level}</strong><span class="cb-from">up to spell level ${np.maxLevel}</span>${counters}</div>
      ${chips ? `<div class="cb-chips">${chips}</div>` : `<p class="cb-hint">Nothing planned yet.</p>`}
      <button type="button" class="cui-btn cb-btn cb-ghost" data-act="expand" data-uuid="${openKey}"><i class="fa-solid fa-${open ? "chevron-up" : "wand-sparkles"}"></i> ${open ? "Done" : "Choose spells"}</button>
      ${picker}
    </div>`;
  }

  /* ---------- level up ---------- */

  #luOpen() {
    const r = this.lu?.result;
    if ( !r ) return 0;
    const choices = r.choices.filter(c => this.#todo(c) > 0).length;
    const spells = (this.lu.casters ?? []).reduce((n, c) => n + this.#spellsOpen(c), 0);
    return choices + spells;
  }

  /* ---------- retrain ---------- */

  /** Use up the player's level-up change (GMs and "anytime" don't count). */
  async #spendRetrain() {
    if ( game.user.isGM || (setting("retraining") ?? "off") !== "levelup" ) return;
    await this.actor.setFlag(MODULE_ID, "retrainCredits", Math.max(0, (this.actor.getFlag(MODULE_ID, "retrainCredits") ?? 0) - 1));
  }

  /** Apply the choice being changed to the sheet. */
  async #retrainApply() {
    const a = this.actor;
    const rt = this.rt;
    const c = (this.result?.choices ?? []).find(x => x.key === rt?.key);
    if ( !c || !this.#retrainAllowance().ok ) return;
    const after = this.#pickedLabel(c);
    this.busy = true;
    this.#queueRender();
    try {
      await snapshot(a, `Before retraining ${rt.title}`);
      // dnd5e's undo-and-replay heals as it goes: damage taken stays taken.
      const hp = { value: a.system.attributes.hp.value, temp: a.system.attributes.hp.temp, max: a.system.attributes.hp.max };
      if ( c.key === LANG_KEY ) {
        // Starting languages (2024): swap the old picks for the new ones.
        const strip = v => String(v).split(":").pop();
        const was = (rt.choices[LANG_KEY] ?? []).map(strip), now = (this.draft.choices[LANG_KEY] ?? []).map(strip);
        const cur = new Set(a.system.traits.languages.value ?? []);
        for ( const l of was ) if ( !now.includes(l) ) cur.delete(l);
        for ( const l of now ) cur.add(l);
        await a.update({ "system.traits.languages.value": [...cur] });
      } else if ( c.key.startsWith("open|") ) {
        await writeOpenChoices(a, this.draft);
      } else {
        const [src, , lvl] = c.key.split("|");
        const item = a.items.find(i => ["class", "subclass", "race", "background", "feat"].includes(i.type)
          && (i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId) === src);
        if ( !item ) throw new Error(`${c.itemName} isn't on the sheet.`);
        await applyRetrain(a, this.draft, item.id, Number(lvl) || 0, this.#ctx());
        await writeOpenChoices(a, this.draft);
      }
      const newMax = a.system.attributes.hp.max;
      const value = Math.clamp(hp.value + (newMax - hp.max), 0, newMax);
      if ( a.system.attributes.hp.value !== value || (a.system.attributes.hp.temp ?? 0) !== (hp.temp ?? 0) )
        await a.update({ "system.attributes.hp.value": value, "system.attributes.hp.temp": hp.temp ?? 0 });
      await writeDraft(a, this.draft);
      await this.#spendRetrain();
      await log(a, `Retrained ${rt.title}: ${rt.label} → ${after}.`);
      ui.notifications.info(`${rt.title}: now ${after}.`);
      this.rt = null;
    } catch(err) {
      console.error(err);
      ui.notifications.error(`The change couldn't be applied: ${err.message}. Your GM can restore the snapshot from the Level Up tab.`);
    }
    this.busy = false;
    clearDocCache();
    await this.#recompute();
  }

  /** Replace one class spell on the sheet (and in the draft). */
  async #retrainSpell(key) {
    const a = this.actor;
    const sel = this.rtSpell?.[key] ?? {};
    const old = a.items.get(sel.out);
    const doc = sel.in ? await fromUuid(sel.in) : null;
    if ( !old || !doc || !this.#retrainAllowance().ok ) return;
    this.busy = true;
    this.#queueRender();
    try {
      await snapshot(a, `Before replacing ${old.name}`);
      const data = doc.toObject();
      delete data._id;
      Object.assign(data.system, { method: old.system.method, prepared: old.system.prepared, sourceItem: old.system.sourceItem });
      data._stats = { ...(data._stats ?? {}), compendiumSource: sel.in };
      foundry.utils.setProperty(data, `flags.${MODULE_ID}.managed`, true);
      await a.createEmbeddedDocuments("Item", [data]);
      const was = old._stats?.compendiumSource;
      await old.delete();
      const p = this.draft.spells?.[key];
      if ( p ) for ( const k of ["cantrips", "spells", "copied", "prepared"] ) if ( Array.isArray(p[k]) ) p[k] = p[k].map(u => u === was ? sel.in : u);
      await writeDraft(a, this.draft);
      await this.#spendRetrain();
      await log(a, `Retrained a spell: ${old.name} → ${doc.name}.`);
      ui.notifications.info(`${old.name} replaced with ${doc.name}.`);
      this.rtSpell[key] = {};
    } catch(err) {
      console.error(err);
      ui.notifications.error(`The spell couldn't be replaced: ${err.message}`);
    }
    this.busy = false;
    await this.#recompute();
  }

  /** Whether this user may make a change now, and why not. */
  #retrainAllowance() {
    const mode = setting("retraining") ?? "off";
    if ( game.user.isGM ) return { ok: true, text: "As GM you can change any choice." };
    if ( mode === "anytime" ) return { ok: true, text: "Your GM lets you change earlier choices at any time." };
    if ( mode === "levelup" ) {
      const n = this.actor.getFlag(MODULE_ID, "retrainCredits") ?? 0;
      return n > 0 ? { ok: true, text: "You can change one earlier choice for this level up." }
        : { ok: false, text: "You can change one earlier choice each time you level up. Level up first." };
    }
    return { ok: false, text: "Your GM hasn't turned on retraining." };
  }

  /** What a choice currently holds, in words. */
  #pickedLabel(c) {
    if ( !c ) return "";
    if ( c.kind === "asi" ) {
      if ( c.featUuid ) return fromUuidSync(c.featUuid)?.name ?? "a feat";
      return Object.entries(c.assignments ?? {}).filter(([, v]) => v).map(([a, v]) => `${abilityAbbr(a)} +${v}`).join(", ") || "nothing yet";
    }
    const lab = v => c.options?.find(o => o.value === v)?.label ?? fromUuidSync?.(v)?.name ?? String(v).split(":").pop();
    return (c.picked ?? []).map(lab).join(", ") || "nothing yet";
  }

  /** Choices that can be retrained: answered steps that belong to an item on the sheet (or the open and language steps). */
  #retrainable() {
    const out = [];
    for ( const c of this.result?.choices ?? [] ) {
      if ( ["unsupported"].includes(c.kind) || c.key.endsWith("|spell-ability") ) continue;
      if ( this.#remaining(c) > 0 && c.key !== this.rt?.key ) continue;
      const group = c.kind === "asi" ? "Ability score improvements and feats" : c.kind === "subclass" ? "Subclass"
        : c.kind === "trait" ? "Skills, tools and languages" : c.isSpell ? "Spells from features" : c.kind === "items" ? "Feats and class options" : "Other choices";
      out.push({ c, group });
    }
    return out;
  }

  async _tab_retrain() {
    const allow = this.#retrainAllowance();
    const intro = `<section class="cb-section"><h3>Retrain</h3>
      <p class="cb-hint">Change an earlier choice. Everything else on your sheet stays as it is: equipment, gold, damage taken, spells. A snapshot is saved first so your GM can undo it.</p>
      <p class="cb-status ${allow.ok ? "done" : "todo"} cb-block">${esc(allow.text)}</p></section>`;
    // Editing one choice.
    if ( this.rt ) {
      const c = (this.result?.choices ?? []).find(x => x.key === this.rt.key);
      // Choices the new pick brings (a feat's own picks, a subclass's spells). Choices left open before aren't asked here.
      const opened = (this.result?.choices ?? []).filter(x => x.key !== this.rt.key && !this.rt.keys.has(x.key));
      const now = this.#pickedLabel(c);
      const changed = now !== this.rt.label;
      const ready = c && !this.#remaining(c) && !opened.some(x => this.#remaining(x) > 0) && changed && !this.busy;
      const parts = [];
      if ( c ) parts.push(await this.#choice(c));
      for ( const x of opened ) parts.push(await this.#choice(x));
      return `${intro}<section class="cb-section"><h3>Changing: ${esc(this.rt.title)}</h3>
        <p class="cb-hint">Was <strong>${esc(this.rt.label)}</strong>${changed ? `; now <strong>${esc(now)}</strong>` : ""}.${opened.length ? " Your new pick brings choices of its own, below." : ""}</p>
        ${parts.join("")}
        <div class="cb-apply"><button type="button" class="cui-btn cb-btn cb-primary" data-act="rt-apply" ${ready ? "" : "disabled"}><i class="fa-solid fa-check"></i> Apply change</button>
          <button type="button" class="cui-btn cb-btn cb-ghost" data-act="rt-cancel">Cancel</button></div></section>`;
    }
    // The list of choices.
    const groups = new Map();
    for ( const r of this.#retrainable() ) {
      if ( !groups.has(r.group) ) groups.set(r.group, []);
      groups.get(r.group).push(r.c);
    }
    const order = ["Subclass", "Ability score improvements and feats", "Feats and class options", "Spells from features", "Skills, tools and languages", "Other choices"];
    const sections = order.filter(g => groups.has(g)).map(g => `<section class="cb-section"><h3>${esc(g)}</h3><div class="cb-rt-list">
      ${groups.get(g).sort((a, b) => (a.level ?? 0) - (b.level ?? 0)).map(c => `<div class="cb-rt-row">
        <div><strong>${esc(c.title)}</strong> <span class="cb-from">${esc(c.itemName)}${c.level ? ` · level ${c.level}` : ""}</span>
          <div class="cb-dimtext">${esc(this.#pickedLabel(c))}</div></div>
        <button type="button" class="cui-btn cb-btn cb-ghost" data-act="rt-start" data-key="${esc(c.key)}" ${allow.ok && !this.busy ? "" : "disabled"}><i class="fa-solid fa-arrows-rotate"></i> Change</button>
      </div>`).join("")}</div></section>`).join("");
    return intro + sections + this.#retrainSpells(allow);
  }

  /** Class spells: replace one known (or spellbook) spell with another the class can learn. */
  #retrainSpells(allow) {
    const a = this.actor;
    const blocks = [];
    for ( const c of casters(a, this.draft.rules) ) {
      const mine = a.items.filter(i => i.type === "spell" && i.system.sourceItem === `class:${c.identifier}` && i.flags?.[MODULE_ID]?.managed);
      if ( !mine.length ) continue;
      const sel = this.rtSpell?.[c.key] ?? {};
      const out = mine.find(i => i.id === sel.out);
      const known = new Set(a.items.filter(i => i.type === "spell").map(i => i.name));
      const level = out?.system.level;
      const opts = out ? optionsFor(this.spellIdx ?? [], c, level).filter(sp => !known.has(sp.name)) : [];
      blocks.push(`<div class="cb-rt-spell"><strong>${esc(c.name)}</strong>
        <select data-act="rt-spell-out" data-key="${esc(c.key)}"><option value="">Spell to replace…</option>
          ${mine.sort((x, y) => x.system.level - y.system.level || x.name.localeCompare(y.name)).map(i => `<option value="${i.id}" ${sel.out === i.id ? "selected" : ""}>${esc(i.name)} (${i.system.level ? `level ${i.system.level}` : "cantrip"})</option>`).join("")}</select>
        <i class="fa-solid fa-arrow-right"></i>
        <select data-act="rt-spell-in" data-key="${esc(c.key)}" ${out ? "" : "disabled"}><option value="">New ${level ? `level ${level} spell` : "cantrip"}…</option>
          ${opts.map(sp => `<option value="${sp.uuid}" ${sel.in === sp.uuid ? "selected" : ""}>${esc(sp.name)}</option>`).join("")}</select>
        ${sel.in ? `<button type="button" class="cb-option-more" data-act="read" data-uuid="${esc(sel.in)}" data-tooltip="Read"><i class="fa-solid fa-book-open"></i></button>` : ""}
        <button type="button" class="cui-btn cb-btn" data-act="rt-spell-apply" data-key="${esc(c.key)}" ${allow.ok && out && sel.in && !this.busy ? "" : "disabled"}>Replace</button></div>`);
    }
    if ( !blocks.length ) return "";
    return `<section class="cb-section"><h3>Class spells</h3><p class="cb-hint">Replace a spell with another of the same level from your class's list.</p>${blocks.join("")}</section>`;
  }

  async _tab_levelup() {
    const a = this.actor;
    const gate = canLevel(a);
    const classes = Object.values(a.classes ?? {});
    const level = a.system.details.level;
    const gm = game.user.isGM;
    const history = a.getFlag(MODULE_ID, "history") ?? [];
    const gmTools = gm ? `<section class="cb-section"><h3>GM tools</h3>
      <div class="cb-pills">
        ${(setting("levelUpTrigger") ?? "xp") === "gm" ? `<button type="button" class="cui-btn cb-btn" data-act="lu-grant"><i class="fa-solid fa-gift"></i> Grant a level (${a.getFlag(MODULE_ID, "levelGrants") ?? 0} waiting)</button>` : ""}
        ${setting("levelUpTrigger") === "gm" && a.getFlag(MODULE_ID, "levelGrants") > 0 ? `<button type="button" class="cui-btn cb-btn" data-act="lu-takeback" data-tooltip="Removes one granted level that hasn't been used yet. The sheet doesn't change."><i class="fa-solid fa-arrow-turn-down"></i> Take back a level</button>` : ""}
        ${history.length ? `<button type="button" class="cui-btn cb-btn" data-act="lu-restore" data-index="${history.length - 1}"><i class="fa-solid fa-rotate-left"></i> Undo "${esc(history.at(-1).label)}"</button>` : ""}
      </div>
      ${history.length ? `<ul class="cb-history">${history.map((h, i) => `<li><span>${new Date(h.at).toLocaleString()}</span><strong>${esc(h.label)}</strong><em>level ${h.level}</em>
        <button type="button" class="cb-link" data-act="lu-restore" data-index="${i}">Restore</button></li>`).reverse().join("")}</ul>` : `<p class="cb-hint">No snapshots yet. One is saved before every level up.</p>`}
    </section>` : "";
    const changelog = (a.getFlag(MODULE_ID, "log") ?? []).slice(-8).reverse();
    const logHtml = changelog.length ? `<section class="cb-section"><h3>Changelog</h3><ul class="cb-history">${changelog.map(l => `<li><span>${new Date(l.at).toLocaleString()}</span><strong>${esc(l.text)}</strong><em>${esc(l.by)}</em></li>`).join("")}</ul></section>` : "";

    const plan = this.activePlan;
    const nextUuid = plan?.levels?.[level + 1] ?? null;
    if ( !this.lu?.target ) {
      const nextDoc = nextUuid ? await loadItem(nextUuid) : null;
      const planBanner = plan ? `<div class="cb-plan-banner"><i class="fa-solid fa-route"></i>
          <span>Your plan <strong>${esc(plan.name)}</strong>${nextDoc ? ` takes <strong>${esc(nextDoc.name)}</strong> at level ${level + 1}.` : ` has nothing for level ${level + 1} yet.`}</span>
          <button type="button" class="cb-link" data-act="tab" data-tab="plan">Open plans</button></div>`
        : `<p class="cb-hint"><i class="fa-solid fa-route"></i> Tip: make a plan on the <button type="button" class="cb-link" data-act="tab" data-tab="plan">Plan</button> tab and level up will point out what you planned.</p>`;
      const status = gate.ok ? `<p class="cb-status done cb-block"><i class="fa-solid fa-check"></i> Ready to reach level ${level + 1}.</p>`
        : `<p class="cb-status todo cb-block">${esc(gate.reason)}</p>`;
      const own = classes.map(c => `<button type="button" class="cb-card ${nextUuid && c._stats?.compendiumSource === nextUuid ? "cb-planned" : ""}" data-act="lu-class" data-id="${c.id}" ${gate.ok || gm ? "" : "disabled"}>
          <img src="${esc(c.img)}" alt=""><div class="cb-card-body"><div class="cb-card-head"><strong>${esc(c.name)}</strong>${nextUuid && c._stats?.compendiumSource === nextUuid ? `<span class="cb-plan-tag"><i class="fa-solid fa-route"></i> Planned</span>` : ""}<span class="cb-book">${c.system.levels} → ${c.system.levels + 1}</span></div>
          <p>${c.subclass ? esc(c.subclass.name) : "Next level in this class"}</p></div></button>`).join("");
      let mc = "";
      if ( setting("allowMulticlass") !== false ) {
        const taken = new Set(classes.map(c => c.identifier));
        const opts = [];
        const choices = this.lists.classes.filter(c => !taken.has(c.system?.identifier));
        const docs = await Promise.all(choices.map(e => loadItem(e.uuid)));
        for ( const [n, e] of choices.entries() ) {
          const doc = docs[n];
          const block = doc ? multiclassBlock(a, doc) : "Missing";
          const isNext = nextUuid === e.uuid;
          opts[isNext ? "unshift" : "push"](`<button type="button" class="cb-card ${isNext ? "cb-planned" : ""}" data-act="lu-new" data-uuid="${e.uuid}" ${(gate.ok || gm) && (!block || gm) ? "" : "disabled"}>
            <img src="${esc(e.img)}" alt=""><div class="cb-card-body"><div class="cb-card-head"><strong>${esc(e.name)}</strong>${isNext ? `<span class="cb-plan-tag"><i class="fa-solid fa-route"></i> Planned</span>` : ""}<span class="cb-book">${esc(e.book ?? "")}</span></div>
            <p>${block ? `<i class="fa-solid fa-lock"></i> ${esc(block)}` : `Requires ${esc(prereqFor(doc)?.text ?? "nothing")}`}</p></div></button>`);
        }
        mc = `<section class="cb-section"><h3>Or start a new class</h3><p class="cb-hint">Multiclassing. Both your current classes and the new one must meet their ability requirements.</p><div class="cb-grid">${opts.join("")}</div></section>`;
      }
      return `<section class="cb-section"><h3>Level up</h3>${planBanner}${status}<div class="cb-grid">${own}</div></section>${mc}${gmTools}${logHtml}`;
    }

    // A class is chosen: show exactly what the new level brings.
    const t = this.lu.target;
    const r = this.lu.result;
    const name = t.name;
    const newLevel = t.classId ? (a.items.get(t.classId)?.system.levels ?? 0) + 1 : 1;
    const ident = t.identifier;
    const block = r ? await this.#levelBlock(newLevel, ident, name) : `<p class="cb-hint">Working out level ${level + 1}…</p>`;
    // Species and feat steps tied to character level (e.g. a lineage spell at 3rd level).
    const other = (r?.timeline ?? []).filter(e => e.tab && e.tab !== "class" && e.kind !== "hp");
    const otherHtml = await Promise.all(other.map(e => this.#entry(e)));
    const spellParts = (this.lu.casters ?? []).map(c => this.#casterBlock(c)).join("") + (r ? this.#swapBlock(r, t) : "");
    const before = a.system.attributes.hp.max;
    const after = r?.actor?.system?.attributes?.hp?.max ?? before;
    const open = this.#luOpen();
    const errors = (r?.errors ?? []).map(e => `<div class="cb-error">${esc(e)}</div>`).join("");
    const planPicks = r ? this.#planPicksFor(r) : [];
    // Planned spells the new level's casters can take now count as planned picks too.
    const idx = this.spellIdx ?? [];
    let spellPlanned = 0, spellOpen = 0;
    const known = new Set(a.items.filter(i => i.type === "spell").map(i => i._stats?.compendiumSource));
    for ( const c of this.lu.casters ?? [] ) {
      const ps = this.#luPlannedSpells(c);
      const have = new Set([...(this.draft.spells?.[c.key]?.cantrips ?? []), ...(this.draft.spells?.[c.key]?.spells ?? [])]);
      for ( const u of [...ps.now, ...ps.earlier.map(x => x.uuid)] ) {
        spellPlanned++;
        if ( !have.has(u) ) spellOpen++;
      }
    }
    const planCount = planPicks.length + spellPlanned;
    const notYet = planPicks.filter(pk => JSON.stringify(this.draft.choices[pk.key] ?? null) !== JSON.stringify(pk.value)).length + spellOpen;
    const offPlan = plan && nextUuid && t.uuid !== nextUuid && a.items.get(t.classId)?._stats?.compendiumSource !== nextUuid;
    const planBar = plan ? `<div class="cb-plan-banner"><i class="fa-solid fa-route"></i>
        <span>${offPlan ? `Your plan <strong>${esc(plan.name)}</strong> takes a different class at this level; its picks for this class still show.` : `Following <strong>${esc(plan.name)}</strong>.`}
          ${!planCount ? "No planned picks for this level." : !notYet ? (planCount > 1 ? `All ${planCount} planned picks are in.` : "Your planned pick is in.")
            : `${planCount} planned pick${planCount > 1 ? "s are" : " is"} marked <span class="cb-plan-tag"><i class="fa-solid fa-route"></i> Planned</span>.`}</span>
        ${notYet ? `<button type="button" class="cui-btn cb-btn" data-act="lu-use-plan"><i class="fa-solid fa-wand-magic-sparkles"></i> Use all planned picks</button>` : ""}</div>` : "";
    return `${planBar}<section class="cb-section"><div class="cb-hero"><div class="cb-hero-body">
        <div class="cb-card-head"><h3>${esc(name)} ${newLevel}</h3><span class="cb-book">Character level ${level} → ${level + 1}</span></div>
        <div class="cb-card-meta"><span><i class="fa-solid fa-heart"></i> HP ${before} → ${after}</span>${!t.classId ? `<span class="cb-tag">New class</span>` : ""}</div></div>
        <button type="button" class="cui-btn cb-btn cb-ghost" data-act="lu-clear"><i class="fa-solid fa-rotate"></i> Change</button></div></section>
      ${errors}${block}
      ${otherHtml.length ? `<section class="cb-section"><h3>Also at level ${level + 1}</h3>${otherHtml.join("")}</section>` : ""}
      ${spellParts}
      <section class="cb-section"><div class="cb-apply">
        <button type="button" class="cui-btn cb-btn cb-primary cb-big" data-act="lu-confirm" ${(!open || gm) && r ? "" : "disabled"}><i class="fa-solid fa-arrow-up-right-dots"></i> Reach level ${level + 1}</button>
        ${open ? `<span class="cb-hint">${open} choice${open > 1 ? "s" : ""} left${gm ? "; as GM you can confirm anyway" : ""}.</span>` : ""}
      </div></section>${gmTools}`;
  }

  /** The class being levelled, as a caster that may replace a spell or cantrip on this level (or null). */
  #swapCaster(r, t) {
    if ( !t?.classId || !r?.actor ) return null;
    const c = casters(r.actor, this.draft.rules).find(x => x.identifier === t.identifier);
    if ( !c ) return null;
    const allow = swapAllowance(c);
    return (allow.spell || allow.cantrip) ? { c, allow } : null;
  }

  /** Spells this class already had before this level (so a swap never trades away a spell picked just now). */
  #knownBefore(c, kind) {
    const onSheet = new Set(this.actor.items.filter(i => i.type === "spell" && i.system.sourceItem === `class:${c.identifier}`)
      .map(i => i._stats?.compendiumSource));
    return (this.draft.spells?.[c.key]?.[kind] ?? []).filter(u => onSheet.has(u));
  }

  /** Level up: optional "replace one spell / one cantrip" for classes whose rules allow it on gaining a level. */
  #swapBlock(r, t) {
    const sc = this.#swapCaster(r, t);
    if ( !sc ) return "";
    const { c, allow } = sc;
    const idx = this.spellIdx ?? [];
    const byUuid = u => idx.find(x => x.uuid === u);
    const cur = this.draft.luSwap?.[c.key] ?? {};
    const picks = this.draft.spells?.[c.key] ?? {};
    const taken = new Set([...(picks.cantrips ?? []), ...(picks.spells ?? [])]);
    // Spells already on the sheet from anywhere (a feature's extra cantrip, a feat) aren't offered as replacements.
    const onSheet = new Set(this.actor.items.filter(i => i.type === "spell").map(i => i.name.toLowerCase()));
    const rows = [];
    for ( const kind of ["spells", "cantrips"] ) {
      if ( !(kind === "spells" ? allow.spell : allow.cantrip) ) continue;
      const known = this.#knownBefore(c, kind).map(byUuid).filter(Boolean).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
      if ( !known.length ) continue;
      const sw = cur[kind] ?? {};
      const levels = kind === "cantrips" ? [0] : Array.fromRange(Math.max(c.maxLevel, 0), 1);
      const outOpts = known.map(sp => `<option value="${sp.uuid}" ${sw.out === sp.uuid ? "selected" : ""}>${esc(sp.name)}${sp.level ? ` (${sp.level})` : ""}</option>`).join("");
      const inOpts = levels.map(l => {
        const opts = optionsFor(idx, c, l).filter(sp => (!taken.has(sp.uuid) && !onSheet.has(sp.name.toLowerCase())) || sp.uuid === sw.in).sort((a, b) => a.name.localeCompare(b.name));
        if ( !opts.length ) return "";
        const body = opts.map(sp => `<option value="${sp.uuid}" ${sw.in === sp.uuid ? "selected" : ""}>${esc(sp.name)}</option>`).join("");
        return kind === "cantrips" ? body : `<optgroup label="Level ${l}">${body}</optgroup>`;
      }).join("");
      const label = kind === "cantrips" ? "cantrip" : "spell";
      rows.push(`<div class="cb-swap-row"><span>Replace ${label}</span>
        <select data-act="lu-swap" data-key="${esc(c.key)}" data-kind="${kind}" data-part="out"><option value="">Keep all</option>${outOpts}</select>
        <i class="fa-solid fa-arrow-right"></i>
        <select data-act="lu-swap" data-key="${esc(c.key)}" data-kind="${kind}" data-part="in" ${sw.out ? "" : "disabled"}><option value="">Choose a ${label}</option>${inOpts}</select>
        ${sw.in ? `<button type="button" class="cb-option-more" data-act="read" data-uuid="${sw.in}" data-tooltip="Read"><i class="fa-solid fa-book-open"></i></button>` : ""}
      </div>`);
    }
    if ( !rows.length ) return "";
    const rule = swapRule(c);
    return `<section class="cb-section"><h3>${esc(c.name)}: swap a spell <span class="cb-dimtext">(optional)</span></h3>
      <p class="cb-hint"><i class="fa-solid fa-arrow-right-arrow-left"></i> ${esc(rule?.text ?? "")}</p>${rows.join("")}</section>`;
  }

  #previewLevelSoon = debounce(() => this.#previewLevel(), 120);

  /** The active plan's picks that apply to this level-up preview: [{ key, value }]. */
  #planPicksFor(r) {
    const plan = this.activePlan;
    if ( !plan || !r ) return [];
    return (r.choices ?? []).filter(c => plan.choices?.[c.key] !== undefined && plan.choices[c.key] !== null)
      .map(c => ({ key: c.key, value: plan.choices[c.key] }));
  }

  /**
   * At level up: this caster's planned spells for the level being reached, plus any planned for an
   * earlier level that weren't learned (so nothing in the plan gets lost). Uuids, not yet known.
   */
  #luPlannedSpells(c) {
    const plan = this.activePlan;
    if ( !plan || this.tab !== "levelup" || !this.lu?.target ) return { now: [], earlier: [] };
    const next = this.actor.system.details.level + 1;
    const known = new Set(this.actor.items.filter(i => i.type === "spell").map(i => i._stats?.compendiumSource));
    const idx = this.spellIdx ?? [];
    const ok = u => { const sp = idx.find(x => x.uuid === u); return !!sp && !known.has(u) && sp.level <= c.maxLevel; };
    const at = plannedSpellsAt(plan, next, c.key);
    const now = [...at.cantrips, ...at.spells].filter(ok);
    const earlier = plannedSpellsBefore(plan, next, c.key).filter(x => ok(x.uuid) && !now.includes(x.uuid));
    return { now, earlier };
  }

  /** Copy this level's planned spells (then earlier ones not learned yet) into the build, up to the counts. */
  #fillSpellsFromPlan(c) {
    const ps = this.#luPlannedSpells(c);
    const planned = [...ps.now, ...ps.earlier.map(x => x.uuid)];
    if ( !planned.length ) return false;
    const idx = this.spellIdx ?? [];
    const d = this.draft;
    const cur = d.spells?.[c.key] ?? {};
    let changed = false;
    const next = { ...cur };
    for ( const [kind, max] of [["cantrips", c.cantrips || 0], ["spells", c.spellbook ?? c.spells ?? 0]] ) {
      const have = [...(cur[kind] ?? [])];
      for ( const u of planned ) {
        if ( have.length >= max ) break;
        const sp = idx.find(x => x.uuid === u);
        if ( !sp || have.includes(u) || (kind === "cantrips") !== (sp.level === 0) ) continue;
        have.push(u);
        changed = true;
      }
      next[kind] = have;
    }
    if ( changed ) { d.spells = { ...(d.spells ?? {}), [c.key]: next }; this.#setSkipped(this.#spellSkipKey(c), false); }
    return changed;
  }

  /** Fill this level's choices (and spells) from the active plan. Returns true if anything changed. */
  #fillFromPlan() {
    const r = this.lu?.result;
    let changed = false;
    for ( const { key, value } of this.#planPicksFor(r) ) {
      if ( JSON.stringify(this.draft.choices[key] ?? null) === JSON.stringify(value) ) continue;
      this.draft.choices[key] = foundry.utils.deepClone(value);
      this.#setSkipped(key, false);
      changed = true;
    }
    for ( const c of this.lu?.casters ?? [] ) changed = this.#fillSpellsFromPlan(c) || changed;
    return changed;
  }

  async #previewLevel() {
    const t = this.lu?.target;
    if ( !t ) return;
    const run = ++this.#runId;
    if ( t.identifier && !this.subclassCache.has(t.identifier) ) this.subclassCache.set(t.identifier, await options("subclass", this.draft.rules, { classIdentifier: t.identifier }));
    const r = await previewLevelUp(this.actor, this.draft, t, this.#ctx());
    if ( run !== this.#runId ) return;
    this.lu.result = r;
    // Only show spell pickers for classes whose counts grow this level.
    const now = casters(this.actor, this.draft.rules);
    this.lu.casters = casters(r.actor, this.draft.rules).filter(c => {
      const b = now.find(x => x.key === c.key);
      return !b || c.cantrips > b.cantrips || (c.spellbook ?? c.spells) > (b.spellbook ?? b.spells) || c.maxLevel > b.maxLevel;
    });
    // "Use all planned picks": a planned subclass or feat brings new choices; keep filling until nothing changes.
    if ( this.lu.usePlan && (this.lu.planPasses ?? 0) < 4 && this.#fillFromPlan() ) {
      this.lu.planPasses = (this.lu.planPasses ?? 0) + 1;
      this.#save();
      return this.#previewLevel();
    }
    this.busy = false;
    this.#queueRender();
  }

  async #confirmLevel() {
    const a = this.actor;
    const t = this.lu.target;
    const gate = canLevel(a);
    if ( !gate.ok && !game.user.isGM ) return ui.notifications.warn(gate.reason);
    this.busy = true;
    this.#queueRender();
    try {
      const before = { ids: new Set(a.items.map(i => i.id)), hp: a.system.attributes.hp.max, level: a.system.details.level };
      await snapshot(a, `Before level ${before.level + 1}`);
      await applyLevelUp(a, this.draft, t, this.#ctx());
      await writeOpenChoices(a, this.draft);
      // Swaps chosen on this level: the replacement takes the old spell's place in the draft; the old item goes below.
      const swapped = [];
      for ( const [key, kinds] of Object.entries(this.draft.luSwap ?? {}) ) {
        for ( const [kind, sw] of Object.entries(kinds ?? {}) ) {
          const list = this.draft.spells?.[key]?.[kind];
          if ( !sw?.out || !sw?.in || !list?.includes(sw.out) || list.includes(sw.in) ) continue;
          this.draft.spells[key][kind] = list.map(u => u === sw.out ? sw.in : u);
          swapped.push({ key, out: sw.out, in: sw.in });
        }
      }
      // New spells picked on this level.
      // Per class: a spell known by two classes is two separate entries (each class prepares its own).
      const have = new Set(a.items.filter(i => i.type === "spell").map(i => `${i.system.sourceItem}|${i._stats?.compendiumSource}`));
      const wanted = await spellItems(this.draft, casters(a, this.draft.rules));
      const fresh = wanted.filter(sd => !have.has(`${sd.system.sourceItem}|${sd._stats?.compendiumSource}`));
      if ( fresh.length ) await a.createEmbeddedDocuments("Item", fresh);
      // Wizards may change which book spells are prepared while levelling: bring existing spells in line.
      const prepOf = new Map(wanted.map(sd => [`${sd.system.sourceItem}|${sd._stats?.compendiumSource}`, sd.system.prepared]));
      const prepUpd = a.items.filter(i => i.type === "spell" && i.flags?.[MODULE_ID]?.managed)
        .map(i => ({ i, want: prepOf.get(`${i.system.sourceItem}|${i._stats?.compendiumSource}`) }))
        .filter(x => x.want !== undefined && x.i.system.prepared !== x.want && x.i.system.prepared !== 2)
        .map(x => ({ _id: x.i.id, "system.prepared": x.want }));
      if ( prepUpd.length ) await a.updateEmbeddedDocuments("Item", prepUpd);
      if ( swapped.length ) {
        const gone = a.items.filter(i => i.type === "spell" && swapped.some(sw => i.system.sourceItem === `class:${sw.key}` && i._stats?.compendiumSource === sw.out));
        const names = swapped.map(sw => `${(this.spellIdx ?? []).find(x => x.uuid === sw.out)?.name ?? "a spell"} for ${(this.spellIdx ?? []).find(x => x.uuid === sw.in)?.name ?? "a spell"}`);
        if ( gone.length ) await a.deleteEmbeddedDocuments("Item", gone.map(i => i.id));
        await log(a, `Swapped ${names.join(" and ")}.`);
      }
      delete this.draft.luSwap;
      // Keep the draft in step so the builder shows the real build.
      if ( t.classId ) {
        const src = a.items.get(t.classId)?._stats?.compendiumSource;
        const dc = this.draft.classes.find(c => c.uuid === src);
        if ( dc ) dc.levels += 1;
      } else this.draft.classes.push({ uuid: t.uuid, levels: 1 });
      await writeDraft(a, this.draft);
      if ( gate.grant ) await a.setFlag(MODULE_ID, "levelGrants", Math.max(0, (a.getFlag(MODULE_ID, "levelGrants") ?? 1) - 1));
      // Retraining "one change each level up": this level brings one change (unused ones don't pile up).
      if ( (setting("retraining") ?? "off") === "levelup" ) await a.setFlag(MODULE_ID, "retrainCredits", 1);
      // Heal by the HP gained, so leveling never leaves you lower than before.
      const gainedHp = a.system.attributes.hp.max - before.hp;
      if ( gainedHp > 0 ) await a.update({ "system.attributes.hp.value": a.system.attributes.hp.value + gainedHp });
      const card = await levelCard(a, before, `${t.name} ${t.classId ? a.items.get(t.classId)?.system.levels : 1}`);
      await log(a, `Reached level ${card.level} (${t.name})${card.feats.length ? `: ${card.feats.join(", ")}` : ""}.`);
      ui.notifications.info(`${a.name} reached level ${card.level}.`);
      this.lu = {};
    } catch(err) {
      console.error(err);
      ui.notifications.error(`Level up failed: ${err.message}`);
    }
    this.busy = false;
    clearDocCache();
    await this.#recompute();
  }

  /** One timeline entry: granted features (as cards) or a choice. */
  async #entry(e) {
    if ( e.kind === "grant" ) {
      return (await Promise.all(e.items.map(it => this.#featureCard(it)))).join("");
    }
    return this.#choice(e);
  }

  async #featureCard(it) {
    const open = this.expanded.has(it.uuid);
    const desc = open ? await this.#desc(it.uuid) : "";
    return `<div class="cb-feature ${open ? "open" : ""}">
      <button type="button" class="cb-feature-head" data-act="expand" data-uuid="${it.uuid}">
        <img src="${esc(it.img)}" alt=""><strong>${esc(it.name)}</strong>${it.type === "spell" ? `<span class="cb-tag">Spell</span>` : ""}
        ${it.swapped ? `<span class="cb-dimtext">instead of ${esc(it.original)}</span>` : ""}
        <i class="fa-solid fa-chevron-${open ? "up" : "down"}"></i></button>
      ${it.swapKey ? this.#swapPicker(it) : ""}
      ${open ? `<div class="cb-rich">${desc}</div>` : ""}
    </div>`;
  }

  /** Swap a granted origin spell for another of the same level from the original's class lists. */
  #swapPicker(it) {
    const orig = (this.spellIdx ?? []).find(sp => sp.uuid === it.originalUuid) ?? (this.spellIdx ?? []).find(sp => sp.name === it.original);
    const lists = orig ? [...orig.classes] : [];
    const opts = byRules((this.spellIdx ?? []).filter(sp => sp.level === it.spellLevel && rulesAllowed("spell", sp.rules, this.draft.rules)
      && (!lists.length || lists.some(l => sp.classes.has(l))) && sp.name !== it.original), this.draft.rules).sort((a, b) => a.name.localeCompare(b.name));
    const cur = this.draft.swaps?.[it.swapKey] ?? "";
    return `<div class="cb-swap"><i class="fa-solid fa-arrow-right-arrow-left"></i>
      <select data-act="swap-spell" data-key="${esc(it.swapKey)}">
        <option value="">Keep ${esc(it.original)}</option>
        ${opts.map(o => `<option value="${o.uuid}" ${cur === o.uuid ? "selected" : ""}>${esc(o.name)} (${esc(o.book)})</option>`).join("")}
      </select>${lists.length ? `<span class="cb-dimtext">${lists.map(l => l.capitalize()).join(", ")} ${it.spellLevel ? `level ${it.spellLevel}` : "cantrips"}</span>` : ""}</div>`;
  }

  /* ---------- choices ---------- */

  /** At level up: the active plan's picks for this choice, as a Set (null when the plan says nothing). */
  #planned(c) {
    if ( this.tab !== "levelup" || !this.lu?.target ) return null;
    const v = plannedValues(this.activePlan, c.key);
    return v ? new Set(v) : null;
  }

  /** "Your plan: X [Use]" under a level-up choice whose picks differ from the plan. */
  async #planNote(c) {
    if ( this.tab !== "levelup" || !this.lu?.target ) return "";
    const raw = this.activePlan?.choices?.[c.key];
    if ( raw === undefined || raw === null ) return "";
    const cur = this.draft.choices?.[c.key];
    const same = JSON.stringify(cur ?? null) === JSON.stringify(raw);
    let label;
    if ( c.kind === "asi" ) {
      if ( raw.type === "feat" ) label = raw.uuid ? (await loadItem(raw.uuid))?.name ?? "a feat" : "a feat (not chosen yet)";
      else label = Object.entries(raw.assignments ?? {}).filter(([, v]) => v).map(([a, v]) => `${signed(v)} ${abilityAbbr(a)}`).join(", ") || "ability scores";
    } else {
      const vals = plannedValues(this.activePlan, c.key) ?? [];
      const names = [];
      for ( const v of vals ) names.push(c.options?.find(o => o.value === v)?.label ?? (v.startsWith?.("Compendium.") ? (await loadItem(v))?.name : dnd5e.documents.Trait.keyLabel?.(v)) ?? v);
      label = names.join(", ");
    }
    if ( !label ) return "";
    return same ? `<div class="cb-plan-note ok"><i class="fa-solid fa-route"></i> Following your plan: ${esc(label)}</div>`
      : `<div class="cb-plan-note"><i class="fa-solid fa-route"></i> Your plan: <strong>${esc(label)}</strong>
          <button type="button" class="cui-btn cb-btn cb-mini-btn" data-act="lu-use-pick" data-key="${esc(c.key)}">Use</button></div>`;
  }

  async #choice(c) {
    const left = this.#remaining(c);
    if ( left && !this.#planMode && !this.rt && this.#isSkipped(c.key) ) return `<div class="cb-choice skipped">
      <div class="cb-choice-head"><strong>${esc(c.title)}</strong><span class="cb-from">${esc(c.itemName)}</span><span class="cb-status warn">Skipped</span></div>
      ${this.#skippedNote(c.key, "You skipped this decision.")}</div>`;
    const planned = this.#planned(c);
    const status = c.kind === "unsupported" ? `<span class="cb-status warn">Not supported yet</span>`
      : left ? `<span class="cb-status todo">Choose ${left}</span>` : `<span class="cb-status done"><i class="fa-solid fa-check"></i></span>`;
    let body = "";
    if ( c.kind === "trait" ) body = await this.#traitChoice(c);
    else if ( c.kind === "items" || c.kind === "subclass" ) body = await this.#itemChoice(c);
    else if ( c.kind === "ability" || c.kind === "size" ) body = `<select data-act="choose-one" data-key="${esc(c.key)}">
        <option value="">Choose…</option>${c.options.map(o => `<option value="${o.value}" ${c.picked.includes(o.value) ? "selected" : ""}>${esc(o.label)}${planned?.has(o.value) ? " (planned)" : ""}</option>`).join("")}</select>
        ${c.items?.length ? `<div class="cb-chips">${c.items.map(i => `<span class="cb-chip"><img src="${esc(i.img)}" alt="">${esc(i.name)}</span>`).join("")}</div>` : ""}`;
    else if ( c.kind === "asi" ) body = await this.#asiChoice(c);
    else if ( c.kind === "open" ) body = await this.#openChoice(c);
    else body = `<p class="cb-hint">This step (${esc(c.type)}) can't be chosen in the builder yet. It will be skipped.</p>`;
    return `<div class="cb-choice ${left ? "todo" : "done"}">
      <div class="cb-choice-head"><strong>${esc(c.title)}</strong><span class="cb-from">${esc(c.itemName)}</span>${this.randomized?.keys?.has(c.key) ? `<span class="cb-rand-tag"><i class="fa-solid fa-dice"></i> Random</span>` : ""}${left ? this.#skipButton(c.key) : ""}${status}</div>
      ${c.hint ? `<p class="cb-hint">${esc(c.hint)}</p>` : ""}
      ${await this.#planNote(c)}
      ${body}
    </div>`;
  }

  /** A build choice written only in the feature's text: pick from its list, or type the answer. */
  async #openChoice(c) {
    if ( c.options.length ) {
      const full = c.picked.length >= c.count;
      const isDamage = o => Object.values(CONFIG.DND5E.damageTypes).some(d => d.label.toLowerCase() === o.value.toLowerCase());
      // Each option says what it does: its own text from the feature, or the rules for a damage type.
      const descOf = async o => o.desc || (isDamage(o) ? await describeDamage(o.value) : "");
      const chips = c.options.map(o => {
        const on = c.picked.includes(o.value);
        const tip = o.desc ? `data-desc-text="${esc(o.desc)}"` : isDamage(o) ? `data-desc-damage="${esc(o.value)}"` : "";
        return `<button type="button" class="cb-chip cb-toggle ${tip ? "cb-has-desc" : ""} ${on ? "on" : ""} ${this.#planned(c)?.has(o.value) ? "cb-planned" : ""}" data-act="${c.count > 1 ? "toggle" : "choose-open"}" data-key="${esc(c.key)}" data-value="${esc(o.value)}" data-count="${c.count}" ${tip} ${!on && full && c.count > 1 ? "disabled" : ""}>${on ? `<i class="fa-solid fa-check"></i>` : ""}${esc(o.label)}</button>`;
      }).join("");
      const picked = c.options.filter(o => c.picked.includes(o.value));
      const descs = (await Promise.all(picked.map(descOf)))
        .map((d, i) => d ? `<div class="cb-pick-desc"><strong>${esc(picked[i].label)}</strong>${d}</div>` : "").filter(Boolean);
      return `<div class="cb-chips">${chips}</div>${descs.length ? `<div class="cb-pick-descs">${descs.join("")}</div>` : ""}`;
    }
    return `<input type="text" class="cb-open-text" data-act="open-text" data-key="${esc(c.key)}" value="${esc(c.picked[0] ?? "")}" placeholder="Write your choice${c.count > 1 ? `s (${c.count}, separated by commas)` : ""}" data-focus-key="open-${esc(c.key)}">`;
  }

  async #traitChoice(c) {
    const full = c.picked.length >= c.count;
    const planned = this.#planned(c);
    const grants = c.grants?.length ? `<div class="cb-grants">Also gives: ${c.grants.map(g => `<span class="cb-chip cb-has-desc" data-desc="${esc(g.value)}">${esc(g.label)}</span>`).join("")}</div>` : "";
    const groups = new Map();
    for ( const o of c.options ) (groups.get(o.group ?? "") ?? groups.set(o.group ?? "", []).get(o.group ?? "")).push(o);
    const html = [...groups.entries()].map(([g, opts]) => `${g ? `<div class="cb-group">${esc(g)}</div>` : ""}<div class="cb-chips">${opts.map(o => {
      const on = c.picked.includes(o.value);
      return `<button type="button" class="cb-chip cb-toggle cb-has-desc ${on ? "on" : ""} ${planned?.has(o.value) ? "cb-planned" : ""}" data-act="toggle" data-key="${esc(c.key)}" data-value="${esc(o.value)}" data-desc="${esc(o.value)}" data-count="${c.count}" ${!on && full ? "disabled" : ""}>${on ? `<i class="fa-solid fa-check"></i>` : ""}${esc(o.label)}</button>`;
    }).join("")}</div>`).join("");
    // What the picks (and fixed grants) do, spelled out under the chips.
    const shown = [...c.picked.map(v => c.options.find(o => o.value === v) ?? { value: v, label: dnd5e.documents.Trait.keyLabel(v) ?? v })];
    const descs = (await Promise.all(shown.map(o => describeTrait(o.value))))
      .map((d, i) => d ? `<div class="cb-pick-desc"><strong>${esc(shown[i].label)}</strong>${d}</div>` : "").filter(Boolean);
    return `${html}${grants}${descs.length ? `<div class="cb-pick-descs">${descs.join("")}</div>` : ""}`;
  }

  async #itemChoice(c) {
    const full = c.picked.length >= c.count;
    const planned = this.#planned(c);
    const cards = [];
    const skey = `items-${c.key}`;
    const q = (this.search[skey] ?? "").toLowerCase();
    let shown = c.search && q ? c.options.filter(o => c.picked.includes(o.value) || o.label.toLowerCase().includes(q)) : c.options;
    if ( planned ) shown = [...shown].sort((a, b) => (planned.has(b.value) ? 1 : 0) - (planned.has(a.value) ? 1 : 0));
    for ( const o of shown ) {
      const on = c.picked.includes(o.value);
      const open = this.expanded.has(`${c.key}|${o.value}`) || (c.autoOpen && on && !this.collapsed?.has(`${c.key}|${o.value}`));
      const desc = open && !c.isSpell ? await this.#desc(o.uuid ?? o.value) : "";
      cards.push(`<div class="cb-option ${on ? "on" : ""} ${open ? "open" : ""} ${planned?.has(o.value) ? "cb-planned" : ""}">
        <button type="button" class="cb-option-pick" data-act="${c.kind === "subclass" ? "choose-one" : "toggle"}" data-key="${esc(c.key)}" data-value="${esc(o.value)}" data-count="${c.count}" ${c.isSpell ? `data-read="${esc(o.uuid ?? o.value)}"` : ""} ${!on && full && c.kind !== "subclass" ? "disabled" : ""}>
          <i class="fa-${on ? "solid fa-circle-check" : "regular fa-circle"}"></i>
          <img src="${esc(o.img)}" alt=""><strong>${esc(o.label)}</strong>${o.meta ? `<span class="cb-dimtext">${esc(o.meta)}</span>` : ""}${o.book ? `<span class="cb-book">${esc(o.book)}</span>` : ""}</button>
        ${c.isSpell ? `<button type="button" class="cb-option-more ${this.reader === (o.uuid ?? o.value) ? "on" : ""}" data-act="read" data-uuid="${esc(o.uuid ?? o.value)}" data-tooltip="Read"><i class="fa-solid fa-book-open"></i></button>`
          : `<button type="button" class="cb-option-more" data-act="expand" data-open="${open ? 1 : 0}" data-uuid="${c.key}|${o.value}" data-tooltip="${open ? "Hide" : "Read"}"><i class="fa-solid fa-book-open"></i></button>`}
        ${open && !c.isSpell ? `<div class="cb-rich">${desc}</div>` : ""}
      </div>`);
    }
    const search = c.search ? `<div class="cb-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Search ${c.options.length} options" value="${esc(this.search[skey] ?? "")}" data-act="search" data-key="${esc(skey)}" data-focus-key="search-${esc(skey)}"></div>` : "";
    return `${search}<div class="cb-options ${c.search ? "cb-options-scroll" : ""}">${cards.join("") || `<p class="cb-empty">No ${this.draft.rules} options available.</p>`}</div>`;
  }

  async #asiChoice(c) {
    const pick = this.#src.choices[c.key] ?? {};
    const planned = this.#planned(c);
    const isFeat = pick.type === "feat";
    const rows = c.abilities.map(a => {
      const v = c.assignments[a] ?? 0;
      const score = c.scores?.[a] ?? "";
      return `<div class="cb-asi-row"><span>${abilityLabel(a)}</span><em>${score}</em>
        <button type="button" class="cb-mini" data-act="asi" data-key="${esc(c.key)}" data-ability="${a}" data-delta="-1" ${!v ? "disabled" : ""}><i class="fa-solid fa-minus"></i></button>
        <strong>${v ? signed(v) : "0"}</strong>
        <button type="button" class="cb-mini" data-act="asi" data-key="${esc(c.key)}" data-ability="${a}" data-delta="1" ${(c.spent >= c.points || v >= c.cap) ? "disabled" : ""}><i class="fa-solid fa-plus"></i></button></div>`;
    }).join("");
    let featPick = "";
    if ( c.allowFeat ) {
      const mode = `<div class="cb-pills cb-asi-mode">
        <button type="button" class="cb-pill ${isFeat ? "" : "on"}" data-act="asi-mode" data-key="${esc(c.key)}" data-value="asi"><i class="fa-solid fa-arrow-up"></i> Ability scores</button>
        <button type="button" class="cb-pill ${isFeat ? "on" : ""}" data-act="asi-mode" data-key="${esc(c.key)}" data-value="feat"><i class="fa-solid fa-star"></i> Take a feat</button></div>`;
      let inner = "";
      if ( isFeat && pick.uuid ) {
        // The chosen feat, explained in full; its own choices follow below it.
        const doc = await loadItem(pick.uuid);
        inner = doc ? `<div class="cb-hero cb-feat-hero">
            <img src="${esc(doc.img)}" alt="">
            <div class="cb-hero-body">
              <div class="cb-card-head"><h3>${esc(doc.name)}</h3><span class="cb-book">${esc(doc.system?.source?.book ?? "")}</span></div>
              ${doc.system?.requirements ? `<div class="cb-card-meta">Prerequisite: ${esc(doc.system.requirements)}</div>` : ""}
              <div class="cb-rich">${await this.#desc(pick.uuid)}</div>
            </div>
            <button type="button" class="cui-btn cb-btn cb-ghost" data-act="asi-feat-pick" data-key="${esc(c.key)}" data-value=""><i class="fa-solid fa-rotate"></i> Change</button>
          </div>` : "";
      } else if ( isFeat ) {
        const skey = `feat-${c.key}`;
        const q = (this.search[skey] ?? "").toLowerCase();
        const feats = (this.lists.feats ?? []).filter(f => !q || f.name.toLowerCase().includes(q) || blurb(f.system?.description?.value, 400).toLowerCase().includes(q))
          .sort((a, b) => (planned?.has(b.uuid) ? 1 : 0) - (planned?.has(a.uuid) ? 1 : 0));
        inner = `<div class="cb-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Search ${this.lists.feats?.length ?? 0} feats" value="${esc(this.search[skey] ?? "")}" data-act="search" data-key="${esc(skey)}" data-focus-key="search-${esc(skey)}"></div>
          <div class="cb-grid cb-feat-grid">${feats.map(f => `<button type="button" class="cb-card ${planned?.has(f.uuid) ? "cb-planned" : ""}" data-act="asi-feat-pick" data-key="${esc(c.key)}" data-value="${f.uuid}">
            <img src="${esc(f.img)}" alt="">
            <div class="cb-card-body">
              <div class="cb-card-head"><strong>${esc(f.name)}</strong><span class="cb-book">${esc(f.book ?? "")}</span></div>
              ${f.system?.requirements ? `<div class="cb-card-meta">${esc(f.system.requirements)}</div>` : ""}
              <p>${esc(blurb(f.system?.description?.value))}</p>
            </div></button>`).join("") || `<p class="cb-empty">No feats match.</p>`}</div>`;
      }
      featPick = `${mode}${inner}`;
    }
    return `${featPick}${isFeat ? "" : `<p class="cb-hint">${c.points - c.spent} of ${c.points} points left, at most +${c.cap} to one ability.</p><div class="cb-asi">${rows}</div>`}`;
  }

  /* ---------- species & background ---------- */

  async _tab_species() {
    const d = this.draft;
    if ( !d.species ) return `<section class="cb-section"><h3>Choose a species</h3>
      <p class="cb-hint">Species with lineages appear once per lineage, e.g. Elf (Drow).</p>
      ${this.#pickGrid(this.lists.species, "pick-species", null, { search: "Search species", empty: `No ${d.rules} species found.` })}</section>`;
    return this.#originTab("species", d.species, "clear-species");
  }

  async _tab_background() {
    const d = this.draft;
    if ( !d.background ) return `<section class="cb-section"><h3>Choose a background</h3>
      <p class="cb-hint">${d.rules === "2024" ? "Your background gives your ability score increases, an origin feat, skills, a tool and equipment." : "Your background gives skills, tools or languages, equipment and a feature."}</p>
      ${this.#pickGrid(this.lists.backgrounds, "pick-background", null, { search: "Search backgrounds", empty: `No ${d.rules} backgrounds found.` })}</section>`;
    return this.#originTab("background", d.background, "clear-background");
  }

  async #originTab(tab, uuid, change) {
    let hero = await this.#hero(uuid, { change });
    if ( tab === "background" && isCustom(await loadItem(uuid)) ) hero += `<label class="cb-field cb-custom-name"><span>Name your background</span>
      <input type="text" data-act="bg-name" value="${esc(this.draft.details.backgroundName ?? "")}" placeholder="e.g. Deckhand of the Stormdagger fleet" data-focus-key="bg-name"></label>`;
    if ( tab === "species" && isCustom(await loadItem(uuid)) ) hero += `<label class="cb-field cb-custom-name"><span>Name your species</span>
      <input type="text" data-act="species-name" value="${esc(this.draft.details.speciesName ?? "")}" placeholder="e.g. Tidekin" data-focus-key="species-name"></label>`;
    const entries = (this.result?.timeline ?? []).filter(e => e.tab === tab);
    const now = [], later = [];
    for ( const e of entries ) (e.level > 1 ? later : now).push(e);
    // Entries are built together: each may load a document or a description the first time.
    const parts = await Promise.all(now.map(e => this.#entry(e)));
    let laterHtml = "";
    if ( later.length ) {
      const rows = await Promise.all(later.map(async e => `<div class="cb-later"><span class="cb-level-num">${e.level}</span><div>${await this.#entry(e)}</div></div>`));
      laterHtml = `<section class="cb-section"><h3>At higher levels</h3>${rows.join("")}</section>`;
    }
    return `<section class="cb-section">${hero}</section>
      <section class="cb-section"><h3>Traits and choices</h3>${parts.join("") || `<p class="cb-hint">Nothing to choose.</p>`}</section>${laterHtml}`;
  }

  /* ---------- abilities ---------- */

  async _tab_abilities() {
    const ab = this.draft.abilities;
    const allowed = [...(setting("abilityMethods") ?? Object.keys(METHODS))];
    const methods = Object.entries(METHODS).filter(([k]) => allowed.includes(k)).map(([k, m]) => `<button type="button" class="cb-method ${ab.method === k ? "on" : ""}" data-act="method" data-value="${k}">
      <i class="fa-solid ${m.icon}"></i><strong>${m.label}</strong></button>`).join("");
    const ev = evaluate(ab);
    let body = "";
    if ( ab.method === "pointbuy" ) body = this.#pointBuy(ev);
    else if ( ab.method === "manual" ) body = this.#manual(ev);
    else if ( ab.method === "grid" ) body = this.#grid(ab) + (ev.pool ? this.#assign(ev, ab) : "");
    else if ( ab.method === "roll" ) body = (validScores(ab.rolled, 6) ? "" : `<button type="button" class="cui-btn cb-btn cb-primary" data-act="roll-scores"><i class="fa-solid fa-dice"></i> Roll six scores</button>`) + (ev.pool ? this.#assign(ev, ab) : "");
    else body = this.#assign(ev, ab);
    return `<section class="cb-section"><h3>Ability scores</h3>
      <div class="cb-methods">${methods}</div>
      <p class="cb-hint">${METHODS[ab.method]?.hint ?? ""}</p>
      ${body}
      ${ev.problem ? `<p class="cb-status todo cb-block">${esc(ev.problem)}</p>` : `<p class="cb-status done cb-block"><i class="fa-solid fa-check"></i> Scores set</p>`}
    </section>
    <section class="cb-section"><h3>Totals</h3>${this.#totals()}</section>`;
  }

  #pointBuy(ev) {
    const left = POINT_BUDGET - (ev.spent ?? 0);
    const rows = ABILITIES.map(a => {
      const v = ev.scores[a] ?? 8;
      const next = POINT_COST[v + 1];
      return `<div class="cb-score">
        <span>${abilityLabel(a)}</span>
        <button type="button" class="cb-mini" data-act="pb" data-ability="${a}" data-delta="-1" ${v <= 8 ? "disabled" : ""}><i class="fa-solid fa-minus"></i></button>
        <strong>${v}</strong>
        <button type="button" class="cb-mini" data-act="pb" data-ability="${a}" data-delta="1" ${v >= 15 || (next - POINT_COST[v]) > left ? "disabled" : ""}><i class="fa-solid fa-plus"></i></button>
        <em>${POINT_COST[v]} pts</em></div>`;
    }).join("");
    return `<div class="cb-points"><strong>${left}</strong> of ${POINT_BUDGET} points left</div><div class="cb-scores">${rows}</div>`;
  }

  #manual(ev) {
    return `<div class="cb-scores">${ABILITIES.map(a => `<div class="cb-score"><span>${abilityLabel(a)}</span>
      <input type="number" min="1" max="30" value="${ev.scores[a] ?? ""}" data-act="manual" data-ability="${a}" data-focus-key="manual-${a}"></div>`).join("")}</div>`;
  }

  #assign(ev, ab) {
    if ( !ev.pool ) return "";
    const used = new Map(Object.entries(ab.assign ?? {}).map(([a, i]) => [i, a]));
    const pool = ev.pool.map((v, i) => `<span class="cb-pool ${used.has(i) ? "used" : ""}">${v}</span>`).join("");
    const rows = ABILITIES.map(a => {
      const cur = ab.assign?.[a];
      const opts = ev.pool.map((v, i) => `<option value="${i}" ${cur === i ? "selected" : ""} ${used.has(i) && used.get(i) !== a ? "disabled" : ""}>${v}</option>`).join("");
      return `<div class="cb-score"><span>${abilityLabel(a)}</span><select data-act="assign" data-ability="${a}"><option value="">—</option>${opts}</select></div>`;
    }).join("");
    return `<div class="cb-poolrow">Scores to assign: ${pool}</div><div class="cb-scores">${rows}</div>`;
  }

  #grid(ab) {
    if ( !validScores(ab.grid, 9) ) return `<button type="button" class="cui-btn cb-btn cb-primary" data-act="roll-grid"><i class="fa-solid fa-dice"></i> Roll the grid</button>`;
    const sel = ab.lines ?? [];
    const cells = new Set(sel.flatMap(l => LINES[l]?.cells ?? []));
    const shared = sel.length === 2 ? intersection(sel[0], sel[1]) : null;
    const lineBtn = (id, cls) => {
      const on = sel.includes(id);
      const ok = on || sel.length < 2 && (sel.length === 0 || intersection(sel[0], id) !== null);
      return `<button type="button" class="cb-line ${cls} ${on ? "on" : ""}" data-act="grid-line" data-value="${id}" ${ok ? "" : "disabled"} data-tooltip="${LINES[id].label}"><i class="fa-solid ${cls.startsWith("cb-d") ? "fa-up-right-and-down-left-from-center" : cls.startsWith("cb-r") ? "fa-arrow-right" : "fa-arrow-down"}"></i></button>`;
    };
    const grid = ab.grid.map((v, i) => `<div class="cb-cell ${cells.has(i) ? "in" : ""} ${shared === i ? "shared" : ""}">${v}${shared === i ? "<small>×2</small>" : ""}</div>`).join("");
    return `<div class="cb-gridwrap">
      <div class="cb-gridlines-top">${lineBtn("d0", "cb-d0")}${lineBtn("c0", "cb-c")}${lineBtn("c1", "cb-c")}${lineBtn("c2", "cb-c")}${lineBtn("d1", "cb-d1")}</div>
      <div class="cb-gridbody"><div class="cb-gridlines-left">${lineBtn("r0", "cb-r")}${lineBtn("r1", "cb-r")}${lineBtn("r2", "cb-r")}</div>
      <div class="cb-nine">${grid}</div></div>
      <p class="cb-hint">${sel.length < 2 ? `Pick ${2 - sel.length} more line${sel.length ? "" : "s"}. Lines that don't cross the first are disabled.` : "Click a line again to change it."}</p>
      ${game.user.isGM ? `<button type="button" class="cui-btn cb-btn cb-ghost" data-act="roll-grid"><i class="fa-solid fa-rotate"></i> Reroll (GM)</button>` : ""}
    </div>`;
  }

  #totals() {
    const a = this.result?.actor;
    const rows = ABILITIES.map(k => {
      const base = this.draft.base?.[k];
      const total = a?.system.abilities[k]?.value;
      const bonus = base && total ? total - base : 0;
      return `<tr><th>${abilityLabel(k)}</th><td>${base ?? "—"}</td><td>${bonus ? signed(bonus) : ""}</td><td><strong>${total ?? "—"}</strong></td><td>${total ? signed(mod(total)) : ""}</td></tr>`;
    }).join("");
    return `<table class="cb-table"><thead><tr><th></th><th>Base</th><th>Bonus</th><th>Total</th><th>Mod</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  /* ---------- spells ---------- */

  #spellsOpen(c) {
    if ( this.#isSkipped(this.#spellSkipKey(c)) ) return 0;
    const p = this.#src.spells?.[c.key] ?? {};
    const want = (c.cantrips || 0) + (c.spellbook ?? c.spells ?? 0);
    const have = Math.min(c.cantrips || 0, p.cantrips?.length ?? 0) + Math.min(c.spellbook ?? c.spells ?? 0, p.spells?.length ?? 0);
    if ( want > have ) return 1;
    // Wizards: prepared spells chosen up to the limit (or the whole book, when it is smaller).
    if ( c.spellbook != null && Array.isArray(p.prepared) && preparedFor(p, c).size < Math.min(c.spells, bookSpells(p).length) ) return 1;
    return 0;
  }

  async _tab_spells() {
    const list = this.casters ?? [];
    if ( !list.length ) return `<section class="cb-section"><h3>Spells</h3><p class="cb-hint">Your class doesn't cast spells${this.draft.classes.length ? " at this level" : " yet"}. Spells you get from your species or feats are listed on their tabs.</p></section>`;
    const always = (this.result?.actor?.items ?? []).filter(i => i.type === "spell");
    const parts = [];
    for ( const c of list ) parts.push(this.#casterBlock(c));
    const alwaysHtml = always.length ? `<section class="cb-section"><h3>Spells you always have</h3><p class="cb-hint">From your species, background, feats or subclass. They don't count against your choices.</p>
      <div class="cb-chips">${always.map(i => `<button type="button" class="cb-chip cb-chip-read" data-act="read" data-uuid="${esc(i._stats?.compendiumSource ?? i.uuid)}" data-tooltip="Read"><img src="${esc(i.img)}" alt="">${esc(i.name)}</button>`).join("")}</div></section>` : "";
    return parts.join("") + alwaysHtml;
  }

  #casterBlock(c) {
    const p = this.#src.spells?.[c.key] ?? {};
    const skipKey = this.#spellSkipKey(c);
    if ( this.#isSkipped(skipKey) ) {
      const n = (p.cantrips?.length ?? 0) + (p.spells?.length ?? 0);
      return `<section class="cb-section cb-skipped"><h3>${esc(c.name)} spells <span class="cb-status warn">Skipped</span></h3>
        ${this.#skippedNote(skipKey, `You skipped choosing these spells.${n ? ` The ${n} already picked ${n > 1 ? "are" : "is"} kept.` : ""}`)}</section>`;
    }
    // At level up, the active plan's spells for this caster stand out (and sort first).
    const planSp = this.#luPlannedSpells(c);
    const plannedSet = new Set([...planSp.now, ...planSp.earlier.map(x => x.uuid)]);
    const kinds = [];
    if ( c.cantrips ) kinds.push({ kind: "cantrips", label: "Cantrips", max: c.cantrips, levels: [0] });
    const spellMax = c.spellbook ?? c.spells;
    const lvls = Array.fromRange(Math.max(c.maxLevel, 0), 1);
    if ( spellMax && lvls.length ) kinds.push({ kind: "spells", label: c.spellbook ? "Spellbook" : "Spells", max: spellMax, levels: lvls });
    const isBook = c.spellbook != null;
    const counters = kinds.map(k => {
      const n = p[k.kind]?.length ?? 0;
      return `<span class="cb-status ${n >= k.max ? "done" : "todo"}">${k.label} ${n} / ${k.max}</span>`;
    }).join(" ");
    // Wizards: "Copied" lists the spell levels again for spells copied from scrolls and other spellbooks (no limit, costs gold).
    const copyMode = isBook && !!this.copyMode?.[c.key];
    const sel = this.spellLevel?.[c.key] ?? (c.cantrips ? 0 : 1);
    const levelPills = [...(c.cantrips ? [0] : []), ...lvls].map(l => `<button type="button" class="cb-pill ${sel === l ? "on" : ""}" data-act="spell-level" data-key="${c.key}" data-value="${l}">${l === 0 ? "Cantrips" : `Level ${l}`}</button>`).join("")
      + (isBook && lvls.length ? `<button type="button" class="cb-pill cb-pill-alt ${copyMode ? "on" : ""}" data-act="spell-copy-mode" data-key="${c.key}" data-tooltip="Spells found on adventures (scrolls, other spellbooks), copied into your book">
          <i class="fa-solid fa-feather-pointed"></i> Copy a found spell</button>` : "");
    let kind = sel === 0 ? kinds.find(k => k.kind === "cantrips") : kinds.find(k => k.kind === "spells");
    if ( copyMode && sel > 0 ) kind = { kind: "copied", label: "Copied", max: 999, levels: lvls };
    const q = (this.search[`spells-${c.key}`] ?? "").toLowerCase();
    const f = this.spellFilter[c.key] ?? {};
    const all = kind ? optionsFor(this.spellIdx ?? [], c, sel) : [];
    const opts = all.filter(s => (!q || s.name.toLowerCase().includes(q))
        && (!f.school || s.school === f.school) && (!f.book || s.book === f.book)
        && (!f.ritual || s.ritual) && (!f.conc || (f.conc === "yes" ? s.concentration : !s.concentration))
        && (!f.list || (f.list === "expanded" ? c.expanded?.has(s.name.toLowerCase()) : s.classes.has(f.list))))
      .sort((a, b) => (plannedSet.has(b.uuid) ? 1 : 0) - (plannedSet.has(a.uuid) ? 1 : 0));
    const filters = kind ? this.#spellFilters(c, all, f, opts.length) : "";
    const picked = new Set(kind ? p[kind.kind] ?? [] : []);
    const full = kind && picked.size >= kind.max;
    const inBookOther = new Set(kind?.kind === "copied" ? p.spells ?? [] : kind?.kind === "spells" ? p.copied ?? [] : []);
    const schools = CONFIG.DND5E.spellSchools ?? {};
    const grantedNames = new Set((this.result?.actor?.items ?? []).filter(i => i.type === "spell").map(i => i.name));
    const rows = opts.map(s => {
      const on = picked.has(s.uuid);
      const have = !on && grantedNames.has(s.name);
      const open = this.expanded.has(`spell|${s.uuid}`);
      return `<div class="cb-option ${on ? "on" : ""} ${open ? "open" : ""} ${plannedSet.has(s.uuid) ? "cb-planned" : ""}">
        <button type="button" class="cb-option-pick" data-act="spell-pick" data-key="${c.key}" data-kind="${kind.kind}" data-max="${kind.max}" data-uuid="${s.uuid}" ${(!on && full) || inBookOther.has(s.uuid) || have ? "disabled" : ""}>
          <i class="fa-${on ? "solid fa-circle-check" : "regular fa-circle"}"></i><img src="${esc(s.img)}" alt="">
          <strong>${esc(s.name)}</strong>
          <span class="cb-spell-meta">${esc(schools[s.school]?.label ?? "")}${s.concentration ? ` <span class="cb-tag">C</span>` : ""}${s.ritual ? ` <span class="cb-tag">R</span>` : ""}</span>
          ${kind.kind === "copied" ? `<span class="cb-dimtext">${copyCost(s.level).gp} gp · ${copyCost(s.level).hours} h</span>` : ""}
          ${inBookOther.has(s.uuid) ? `<span class="cb-dimtext">in your book</span>` : ""}${have ? `<span class="cb-dimtext">you already have it</span>` : ""}
          <span class="cb-book">${esc(s.book ?? "")}</span></button>
        <button type="button" class="cb-option-more ${this.reader === s.uuid ? "on" : ""}" data-act="read" data-uuid="${s.uuid}" data-tooltip="Read"><i class="fa-solid fa-book-open"></i></button>
      </div>`;
    }).join("");
    return `<section class="cb-section"><h3>${esc(c.name)} spells</h3>
      <p class="cb-hint">Spellcasting ability: ${abilityLabel(c.ability)}. ${c.maxLevel ? `You can learn spells up to level ${c.maxLevel}.` : "No spell slots yet."} ${isBook ? "Your spellbook gains 2 spells each level. You prepare some of them each day, after a long rest." : ""}</p>
      ${c.secrets ? `<p class="cb-hint"><i class="fa-solid fa-wand-sparkles"></i> Magical Secrets gives ${c.secrets} more spells known from any class's list; choose them on the Class tab. They count toward your ${c.spells + c.secrets} spells known.</p>` : ""}
      ${swapRule(c) ? `<p class="cb-hint"><i class="fa-solid fa-arrow-right-arrow-left"></i> ${esc(swapRule(c).text)}</p>` : ""}
      <div class="cb-inline-row">${counters}${this.#spellsOpen(c) ? this.#skipButton(skipKey) : ""}</div>
      ${this.grantedNote?.[c.key]?.length ? `<p class="cb-warn"><i class="fa-solid fa-circle-info"></i> ${esc(this.grantedNote[c.key].join(", "))} ${this.grantedNote[c.key].length > 1 ? "are" : "is"} now granted by a feature, so ${this.grantedNote[c.key].length > 1 ? "they were" : "it was"} taken off your picks. Choose ${this.grantedNote[c.key].length > 1 ? "others" : "another"}.</p>` : ""}
      ${isBook ? this.#preparedBlock(c, p) : ""}
      ${this.#planSpellNote(c, p, planSp)}
      <div class="cb-pills">${levelPills}</div>
      <div class="cb-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Search spells" value="${esc(this.search[`spells-${c.key}`] ?? "")}" data-act="search" data-key="spells-${c.key}" data-focus-key="search-spells-${c.key}"></div>
      ${filters}
      <div class="cb-options">${rows || `<p class="cb-empty">${all.length ? "No spells match these filters." : `No ${this.draft.rules} spells at this level for ${esc(c.name)}.`}</p>`}</div>
    </section>`;
  }

  /** Spell filters: school, source book, ritual, concentration, and class list (when a subclass adds another list). */
  #spellFilters(c, all, f, shown) {
    const opt = (v, label, cur) => `<option value="${esc(v)}" ${cur === v ? "selected" : ""}>${esc(label)}</option>`;
    const sel = (field, label, choices) => `<label class="cb-filter"><span>${label}</span><select data-act="spell-filter" data-key="${esc(c.key)}" data-field="${field}">
      ${opt("", "Any", f[field] ?? "")}${choices.map(([v, l]) => opt(v, l, f[field] ?? "")).join("")}</select></label>`;
    const schools = [...new Set(all.map(s => s.school).filter(Boolean))].map(k => [k, CONFIG.DND5E.spellSchools[k]?.label ?? k]).sort((a, b) => a[1].localeCompare(b[1]));
    const books = [...new Set(all.map(s => s.book).filter(Boolean))].sort().map(b => [b, b]);
    const lists = c.lists.length > 1 || c.expanded?.size
      ? sel("list", "List", [...c.lists.map(l => [l, l.capitalize()]), ...(c.expanded?.size ? [["expanded", "Expanded (subclass)"]] : [])]) : "";
    const any = Object.values(f).some(Boolean);
    return `<div class="cb-filters">${sel("school", "School", schools)}${sel("book", "Source", books)}
      ${sel("conc", "Concentration", [["yes", "Concentration"], ["no", "No concentration"]])}
      <label class="cb-filter cb-filter-check"><input type="checkbox" data-act="spell-filter" data-key="${esc(c.key)}" data-field="ritual" ${f.ritual ? "checked" : ""}> Ritual</label>
      ${lists}
      <span class="cb-dimtext">${shown} of ${all.length}</span>
      ${any ? `<button type="button" class="cb-link" data-act="spell-filter-clear" data-key="${esc(c.key)}">Clear filters</button>` : ""}</div>`;
  }

  /** Wizard: which spellbook spells are prepared today (limit from the class table, or level + Int in 2014). */
  #preparedBlock(c, p) {
    const book = bookSpells(p);
    if ( !book.length ) return "";
    const prep = preparedFor(p, c);
    const idx = this.spellIdx ?? [];
    const copied = new Set(p.copied ?? []);
    const gp = (p.copied ?? []).reduce((t, u) => t + copyCost(idx.find(x => x.uuid === u)?.level ?? 1).gp, 0);
    const chips = book.map(u => idx.find(x => x.uuid === u)).filter(Boolean).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
      .map(sp => {
        const on = prep.has(sp.uuid);
        return `<button type="button" class="cb-chip cb-prep ${on ? "on" : ""}" data-act="spell-prep" data-key="${c.key}" data-uuid="${sp.uuid}"
          ${!on && prep.size >= c.spells ? "disabled" : ""} data-tooltip="${on ? "Prepared: click to unprepare" : "Click to prepare"}">
          <i class="fa-${on ? "solid fa-circle-check" : "regular fa-circle"}"></i>${esc(sp.name)} <em>${sp.level}</em>${copied.has(sp.uuid) ? ` <i class="fa-solid fa-feather-pointed" data-tooltip="Copied"></i>` : ""}</button>`;
      }).join("");
    const done = prep.size >= Math.min(c.spells, book.length);
    return `<div class="cb-prepared"><div class="cb-inline-row"><strong>Prepared today</strong>
        <span class="cb-status ${done ? "done" : "todo"}">${prep.size} / ${c.spells}</span>
        ${copied.size ? `<span class="cb-dimtext">${copied.size} copied spell${copied.size === 1 ? "" : "s"} · ${gp} gp to copy (50 gp and 2 hours per spell level)</span>` : ""}</div>
      <p class="cb-hint">Spells you don't prepare stay in your book; you can change your prepared spells after each long rest.</p>
      <div class="cb-chips">${chips}</div></div>`;
  }

  /** At level up: planned spells this caster can take now but hasn't picked yet. */
  #planSpellNote(c, p, ps) {
    if ( !ps.now.length && !ps.earlier.length ) return "";
    const have = new Set([...(p.cantrips ?? []), ...(p.spells ?? [])]);
    const idx = this.spellIdx ?? [];
    const next = this.actor.system.details.level + 1;
    const chip = (u, lv) => {
      const sp = idx.find(x => x.uuid === u);
      if ( !sp ) return "";
      const on = have.has(u);
      return `<span class="cb-chip cb-planned ${on ? "cb-plan-done" : ""}">${on ? `<i class="fa-solid fa-check"></i>` : ""}${esc(sp.name)}${sp.level ? ` <em>${sp.level}</em>` : ""}${lv ? ` <em>from level ${lv}</em>` : ""}</span>`;
    };
    const open = [...ps.now, ...ps.earlier.map(x => x.uuid)].filter(u => !have.has(u)).length;
    const nowHtml = ps.now.length ? `<span>Planned for level ${next}:</span> ${ps.now.map(u => chip(u)).join("")}` : "";
    const earlierHtml = ps.earlier.length ? `<span>${ps.now.length ? "Also planned earlier, not learned yet:" : "Planned earlier, not learned yet:"}</span> ${ps.earlier.map(x => chip(x.uuid, x.level)).join("")}` : "";
    return `<div class="cb-plan-note ${open ? "" : "ok"}"><i class="fa-solid fa-route"></i> ${nowHtml}${nowHtml && earlierHtml ? "<br>" : ""}${earlierHtml}
      ${open ? `<button type="button" class="cui-btn cb-btn cb-mini-btn" data-act="lu-use-spells" data-key="${esc(c.key)}">Use</button>` : ""}</div>`;
  }

  /* ---------- equipment ---------- */

  #equipOpen(s) {
    if ( this.#isSkipped(`equip|${s.key}`) ) return 0;
    const pick = this.draft.equipment?.[s.key] ?? {};
    if ( pick.mode === "gold" ) return 0;
    if ( !s.entries.length ) return 0;
    return resolveEquip(s.entries, pick).open ? 1 : 0;
  }

  async _tab_equipment() {
    const srcs = this.equip ?? [];
    if ( !srcs.length ) return `<section class="cb-section"><h3>Equipment</h3><p class="cb-hint">Choose a class and background first.</p></section>`;
    return (await Promise.all(srcs.map(s => this.#equipBlock(s)))).join("");
  }

  async #equipBlock(s) {
    const skipKey = `equip|${s.key}`;
    if ( this.#isSkipped(skipKey) ) return `<section class="cb-section cb-skipped"><h3>${esc(s.label)} <span class="cb-status warn">Skipped</span></h3>
      ${this.#skippedNote(skipKey, this.isApplied ? "You skipped this starting equipment. This character is already in play, so add gear and gold on the character sheet."
        : "You skipped this starting equipment. No items or gold from here are added to the character.")}</section>`;
    const pick = this.draft.equipment?.[s.key] ?? {};
    const gold = pick.mode === "gold";
    const hasItems = s.entries.length > 0;
    const wealthNum = Number(s.wealth);
    const modes = `<div class="cb-pills">
      ${hasItems ? `<button type="button" class="cb-pill ${!gold ? "on" : ""}" data-act="equip-mode" data-key="${s.key}" data-value="items">Starting equipment</button>` : ""}
      ${s.wealth ? `<button type="button" class="cb-pill ${gold ? "on" : ""}" data-act="equip-mode" data-key="${s.key}" data-value="gold">Gold instead${wealthNum ? ` (${wealthNum} GP)` : ""}</button>` : ""}
    </div>`;
    let body = "";
    if ( gold ) {
      body = wealthNum ? `<p class="cb-hint">You start with ${wealthNum} GP and buy your own gear.</p>`
        : pick.gold ? `<p class="cb-hint">You rolled <strong>${pick.gold} GP</strong>.</p>`
        : `<button type="button" class="cui-btn cb-btn cb-primary" data-act="roll-wealth" data-key="${s.key}" data-formula="${esc(s.wealth.replace(/×|x/g, "*"))}"><i class="fa-solid fa-dice"></i> Roll ${esc(s.wealth)} GP</button>`;
    } else if ( hasItems ) body = await this.#equipEntries(s.key, s.entries, pick);
    else body = `<p class="cb-hint">No starting equipment listed.</p>`;
    return `<section class="cb-section"><h3 class="cb-skip-head"><span>${esc(s.label)}</span>${hasItems || s.wealth ? this.#skipButton(skipKey) : ""}</h3>${modes}${body}</section>`;
  }

  async #equipEntries(key, entries, pick) {
    // Every entry is built at once: each may fetch an item or a whole weapon category the first time.
    const out = await Promise.all(entries.map(e => this.#equipEntry(key, e, pick)));
    return `<div class="cb-equip">${out.join("")}</div>`;
  }

  async #equipEntry(key, e, pick) {
    if ( e.type === "OR" && e.children.length === 1 ) return this.#equipEntries(key, e.children, pick);
    if ( e.type === "OR" ) {
      const chosen = pick.or?.[e._id];
      const opts = e.children.map((k, i) => `<button type="button" class="cb-choice-card ${chosen === k._id ? "picked" : ""}" data-act="equip-or" data-key="${key}" data-entry="${e._id}" data-value="${k._id}">
          <strong>${String.fromCharCode(65 + i)}</strong><span>${k.label}</span></button>`).join("");
      return (`<div class="cb-choice ${chosen ? "done" : "todo"}"><div class="cb-choice-head"><strong>Choose one</strong>${chosen ? `<span class="cb-status done"><i class="fa-solid fa-check"></i></span>` : `<span class="cb-status todo">Choose 1</span>`}</div>
          <div class="cb-grid cb-grid-2">${opts}</div>
          ${chosen ? await this.#equipEntries(key, e.children.filter(k => k._id === chosen), pick) : ""}</div>`);
    } else if ( e.type === "AND" ) return (await this.#equipEntries(key, e.children, pick));
    else if ( e.type === "linked" ) {
      const doc = await loadItem(e.key);
      return (`<span class="cb-chip" ${itemTooltip(doc?.uuid)}><img src="${esc(doc?.img ?? "")}" alt="">${e.count > 1 ? `${e.count} × ` : ""}${esc(doc?.name ?? e.label)}</span>`);
    } else if ( e.type === "currency" ) return (`<span class="cb-chip"><i class="fa-solid fa-coins"></i> ${e.count} ${esc(e.key?.toUpperCase())}</span>`);
    else {
      const opts = await categoryOptions(e);
      const cur = pick.cat?.[e._id] ?? "";
      return (`<label class="cb-cat ${cur ? "" : "todo"}"><span>${e.label}</span><select data-act="equip-cat" data-key="${key}" data-entry="${e._id}">
          <option value="">Choose…</option>${opts.map(o => `<option value="${o.uuid}" ${cur === o.uuid ? "selected" : ""}>${esc(o.name)}</option>`).join("")}</select>
          ${cur ? `<span class="cb-chip" ${itemTooltip(cur)}><i class="fa-solid fa-circle-info"></i> ${esc(opts.find(o => o.uuid === cur)?.name ?? "")}</span>` : ""}</label>`);
    }
  }

  /* ---------- description ---------- */

  async _tab_description() {
    const d = this.draft.details;
    const al = Object.entries(CONFIG.DND5E.alignments ?? {}).map(([k, v]) => `<option value="${esc(v.label ?? v)}" ${d.alignment === (v.label ?? v) ? "selected" : ""}>${esc(v.label ?? v)}</option>`).join("");
    const field = (k, label, type = "text") => `<label class="cb-field"><span>${label}</span><input type="${type}" value="${esc(d[k] ?? "")}" data-act="detail" data-field="${k}" data-focus-key="d-${k}"></label>`;
    const area = (k, label, rows = 4) => `<label class="cb-field"><span>${label}</span><textarea rows="${rows}" data-act="detail" data-field="${k}" data-focus-key="d-${k}">${esc(d[k] ?? "")}</textarea></label>`;
    return `<section class="cb-section cb-desc-tab">
      <div class="cb-portrait-pick"><img src="${esc(d.img || this.actor.img)}" alt=""><button type="button" class="cui-btn cb-btn" data-act="portrait"><i class="fa-solid fa-image"></i> Portrait</button></div>
      <div class="cb-fields">
        ${field("name", "Character name")}
        <label class="cb-field"><span>Alignment</span><select data-act="detail" data-field="alignment"><option value="">—</option>${al}</select></label>
        ${field("gender", "Gender")}${field("age", "Age")}${field("height", "Height")}${field("weight", "Weight")}${field("eyes", "Eyes")}${field("hair", "Hair")}
      </div>
    </section>
    ${this.#questionnaire()}
    <section class="cb-section">${area("appearance", "Appearance", 3)}${area("trait", "Personality traits", 2)}${area("ideal", "Ideals", 2)}${area("bond", "Bonds", 2)}${area("flaw", "Flaws", 2)}${area("backstory", "Backstory", 8)}</section>`;
  }

  #questionnaire() {
    const qs = builderQuestions();
    if ( !qs.length ) return "";
    const answers = this.draft.details?.answers ?? {};
    const groups = [...new Set(qs.map(q => q.set))];
    const answered = qs.filter(q => answerFor(answers, q)).length;
    const body = groups.map(g => {
      const list = qs.filter(q => q.set === g);
      const n = list.filter(q => answerFor(answers, q)).length;
      return `<details class="cb-questions" ${n || g === "From your GM" ? "open" : ""}><summary>${esc(g)} <span class="cb-dimtext">${n} of ${list.length} answered</span></summary>
        ${list.map(q => { const i = qs.indexOf(q); return `<label class="cb-field"><span>${esc(q.text)}</span>
        <textarea rows="2" data-act="answer" data-index="${i}" data-focus-key="answer-${i}" placeholder="Optional">${esc(answerFor(answers, q))}</textarea></label>`; }).join("")}</details>`;
    }).join("");
    return `<section class="cb-section"><h3>Questions to think about <span class="cb-dimtext">${answered} answered · all optional</span></h3>
      <p class="cb-hint">There are no wrong answers and you don't have to answer any. A line or two is plenty; answered questions are added to your biography.</p>${body}</section>`;
  }

  /* ---------- finish ---------- */

  async _tab_finish() {
    const d = this.draft;
    const checks = [
      ["class", "Class chosen", !!d.classes.length],
      ["species", "Species chosen", !!d.species],
      ["background", "Background chosen", !!d.background],
      ["abilities", "Ability scores set", evaluate(d.abilities).complete],
      ["description", "Name set", !!d.details?.name],
      ["spells", (this.casters ?? []).some(c => this.#isSkipped(this.#spellSkipKey(c))) ? "Spells chosen or skipped" : "Spells chosen", !this.#badge("spells")],
      ["equipment", (this.equip ?? []).some(s => this.#isSkipped(`equip|${s.key}`)) ? "Starting equipment chosen or skipped" : "Starting equipment chosen", !this.#badge("equipment")]
    ];
    const open = (this.result?.choices ?? []).filter(c => this.#todo(c) > 0);
    // Skipped decisions don't hold the build up, but they stay listed (a GM approving it sees them too).
    const skipped = [
      ...(this.result?.choices ?? []).filter(c => this.#remaining(c) > 0 && this.#isSkipped(c.key))
        .map(c => ({ tab: c.tab, label: `${c.itemName}: ${c.title}${c.level ? ` (level ${c.level})` : ""}` })),
      ...(this.casters ?? []).filter(c => this.#isSkipped(this.#spellSkipKey(c))).map(c => ({ tab: "spells", label: `${c.name} spells` })),
      ...(this.equip ?? []).filter(s => this.#isSkipped(`equip|${s.key}`)).map(s => ({ tab: "equipment", label: `${s.label}: starting equipment` }))
    ];
    const skippedList = skipped.map(s => `<li class="skipped"><i class="fa-solid fa-forward"></i><button type="button" class="cb-link" data-act="tab" data-tab="${s.tab}">${esc(s.label)}</button> <span class="cb-dimtext">skipped</span></li>`).join("");
    const list = checks.map(([tab, label, ok]) => `<li class="${ok ? "ok" : "todo"}"><i class="fa-solid ${ok ? "fa-circle-check" : "fa-circle-exclamation"}"></i>
      <button type="button" class="cb-link" data-act="tab" data-tab="${tab}">${label}</button></li>`).join("");
    const openList = open.map(c => `<li class="todo"><i class="fa-solid fa-circle-exclamation"></i><button type="button" class="cb-link" data-act="tab" data-tab="${c.tab}">${esc(c.itemName)}: ${esc(c.title)}${c.level ? ` (level ${c.level})` : ""}</button></li>`).join("");
    const ready = checks.every(c => c[2]) && !open.length && !(this.result?.errors ?? []).length;
    const rebuild = this.isApplied ? `<p class="cb-warn"><i class="fa-solid fa-circle-info"></i> This character is already in play. Applying again changes only what differs from the sheet (a pick, a roll, a spell); inventory, gold and HP stay. A different species, background or class rebuilds the features but still keeps the inventory. To add a level, use the <button type="button" class="cb-link" data-act="tab" data-tab="levelup">Level Up</button> tab instead.</p>` : "";
    const warn = rebuild + (this.hadContent ? `<p class="cb-warn"><i class="fa-solid fa-triangle-exclamation"></i> This character already had a class, species or background before the builder opened. Applying replaces them.</p>` : "");
    const status = statusOf(this.actor);
    const needsApproval = setting("requireApproval") && !game.user.isGM && !["approved", "applied"].includes(status);
    let action;
    if ( this.watch ) action = `<div class="cb-apply">
        <button type="button" class="cui-btn cb-btn cb-primary cb-big" data-act="gm-approve" data-gm><i class="fa-solid fa-check"></i> Approve</button>
        <button type="button" class="cui-btn cb-btn cb-big" data-act="gm-approve-apply" data-gm><i class="fa-solid fa-wand-magic-sparkles"></i> Approve and apply now</button>
        <button type="button" class="cui-btn cb-btn cb-ghost" data-act="gm-return" data-gm><i class="fa-solid fa-rotate-left"></i> Send back</button></div>`;
    else if ( needsApproval ) action = `<div class="cb-apply">
        <button type="button" class="cui-btn cb-btn cb-primary cb-big" data-act="submit" ${ready && status !== "submitted" ? "" : "disabled"}><i class="fa-solid fa-paper-plane"></i> ${status === "submitted" ? "Waiting for your GM" : "Submit to GM"}</button>
        <span class="cb-hint">${status === "submitted" ? "Your GM will approve the build or send it back with notes." : ready ? "Your GM reviews builds before they go on the sheet." : "Finish the open items first."}</span></div>`;
    else action = `<div class="cb-apply">
        <button type="button" class="cui-btn cb-btn cb-primary cb-big" data-act="apply" ${ready || game.user.isGM ? "" : "disabled"}><i class="fa-solid fa-wand-magic-sparkles"></i> Apply to character</button>
        ${!ready ? `<span class="cb-hint">${game.user.isGM ? "Some choices are still open; as GM you can apply anyway." : "Finish the open items first."}</span>` : status === "approved" ? `<span class="cb-hint">Approved by your GM.</span>` : ""}
      </div>`;
    return `<section class="cb-section"><h3>Ready check</h3><ul class="cb-checklist">${list}${openList}${skippedList}</ul>${warn}
      ${action}
      ${this.applied ? `<p class="cb-status done cb-block"><i class="fa-solid fa-check"></i> Applied. <button type="button" class="cb-link" data-act="sheet">Open the character sheet</button></p>` : ""}
    </section>`;
  }

  /* -------------------------------------------- */
  /*  Events                                       */
  /* -------------------------------------------- */

  #bind(root) {
    root.addEventListener("click", ev => this.#onClick(ev));
    root.addEventListener("change", ev => this.#onChange(ev));
    bindDescriptions(root);
    root.addEventListener("input", ev => {
      const el = ev.target;
      if ( el.dataset.act === "search" ) { this.search[el.dataset.key] = el.value; this.#renderSoon(); }
    });
  }

  #renderSoon = debounce(() => this.#queueRender(), 150);

  /** Foundry skips a render requested while one is running; queue it so the latest state always shows. */
  #rendering = false;
  #renderAgain = false;
  #queueRender() {
    if ( this.#rendering ) { this.#renderAgain = true; return; }
    this.#rendering = true;
    Promise.resolve(this.render()).catch(err => console.error(err)).finally(() => {
      this.#rendering = false;
      if ( this.#renderAgain ) { this.#renderAgain = false; this.#queueRender(); }
    });
  }

  async #onClick(ev) {
    const el = ev.target.closest("[data-act]");
    if ( !el || el.tagName === "SELECT" || el.tagName === "INPUT" || el.tagName === "TEXTAREA" ) return;
    const act = el.dataset.act;
    const d = this.#src;
    if ( act.startsWith("plan-") ) return this.#onPlanClick(act, el);
    if ( this.randomized && !KEEPS_RANDOM.has(act) ) this.randomized = null;
    switch ( act ) {
      case "convert": {
        if ( this.busy ) return;
        this.busy = true;
        try {
          const r = await convertCharacter(this.actor);
          if ( !r.ok ) return;
          this.draft = foundry.utils.mergeObject(emptyDraft(this.actor), readDraft(this.actor) ?? {}, { inplace: false });
          this.hadContent = false;
          this.tab = "levelup";
          this.lu = {};
        } finally { this.busy = false; }
        await this.#loadLists();
        return this.#recompute();
      }
      case "skip": case "unskip":
        if ( !this.#canSkip ) return;
        this.#setSkipped(el.dataset.key, act === "skip");
        this.#save();
        return this.#queueRender();
      case "rand-fill": return this.#randomize("fill");
      case "rand-all": return this.#randomize("all");
      case "rand-undo": return this.#randomUndo();
      case "tour": this.tour?.close(); this.tour = new Walkthrough(this); return this.tour.start();
      case "tab": this.tab = el.dataset.tab; this.keepScroll = false;
        if ( this.tab === "plan" && this.planEdit ) return this.#openPlan(this.planEdit);
        return this.#queueRender();
      case "rules": {
        if ( d.rules === el.dataset.value ) return;
        if ( (d.classes.length || d.species || d.background) && !(await DialogV2.confirm({ classes: ["cui-app", "cui-dialog"], window: { title: "Change rule set?" },
          content: "<p>Changing the rule set clears your class, species, background and their choices.</p>" })) ) return;
        Object.assign(d, { rules: el.dataset.value, classes: [], species: null, background: null, choices: {}, skipped: [] });
        return this.#changed({ lists: true });
      }
      case "hp-method": d.hp.method = el.dataset.value; return this.#changed();
      case "pick-class": d.classes = [{ uuid: el.dataset.uuid, levels: d.classes[0]?.levels ?? (setting("startLevel") || 1) }]; this.keepScroll = false; return this.#changed();
      case "clear-class": d.classes = []; return this.#changed();
      case "adding-class": this.addingClass = true; return this.#queueRender();
      case "add-class": d.classes.push({ uuid: el.dataset.uuid, levels: 1 }); this.addingClass = false; return this.#changed();
      case "remove-class": d.classes.splice(Number(el.dataset.index), 1); return this.#changed();
      case "lu-class": {
        const c = this.actor.items.get(el.dataset.id);
        this.lu = { target: { classId: c.id, identifier: c.identifier, name: c.name } };
        this.busy = true; this.#queueRender();
        return this.#previewLevel();
      }
      case "lu-new": {
        const doc = await loadItem(el.dataset.uuid);
        this.lu = { target: { uuid: el.dataset.uuid, identifier: doc?.system?.identifier, name: doc?.name } };
        this.busy = true; this.#queueRender();
        return this.#previewLevel();
      }
      case "rt-start": {
        const c = (this.result?.choices ?? []).find(x => x.key === el.dataset.key);
        if ( !c || !this.#retrainAllowance().ok ) return;
        this.rt = { key: c.key, title: `${c.itemName}: ${c.title}`, label: this.#pickedLabel(c),
          choices: foundry.utils.deepClone(this.draft.choices ?? {}), keys: new Set((this.result?.choices ?? []).map(x => x.key)) };
        this.keepScroll = false;
        return this.#queueRender();
      }
      case "rt-cancel": {
        if ( this.rt ) this.draft.choices = this.rt.choices;
        this.rt = null;
        return this.#changed();
      }
      case "rt-apply": return this.#retrainApply();
      case "rt-spell-apply": return this.#retrainSpell(el.dataset.key);
      case "lu-clear": this.lu = {}; delete this.draft.luSwap; this.#save(); return this.#queueRender();
      case "lu-use-plan": {
        this.lu.usePlan = true;
        this.lu.planPasses = 0;
        if ( this.#fillFromPlan() ) { this.#save(); this.#markBusy(); return this.#previewLevel(); }
        return this.#queueRender();
      }
      case "lu-use-pick": {
        const v = this.activePlan?.choices?.[el.dataset.key];
        if ( v === undefined ) return;
        this.draft.choices[el.dataset.key] = foundry.utils.deepClone(v);
        return this.#changed();
      }
      case "lu-use-spells": {
        const c = (this.lu?.casters ?? []).find(x => x.key === el.dataset.key);
        if ( c && this.#fillSpellsFromPlan(c) ) { this.#save(); return this.#queueRender(); }
        return;
      }
      case "lu-confirm": return this.#confirmLevel();
      case "lu-grant": {
        await grantLevels([this.actor]);
        return this.#queueRender();
      }
      case "lu-takeback": {
        await takeBackLevel(this.actor);
        return this.#queueRender();
      }
      case "lu-restore": {
        const hist = this.actor.getFlag(MODULE_ID, "history") ?? [];
        const h = hist[Number(el.dataset.index)];
        if ( !h || !(await DialogV2.confirm({ classes: ["cui-app", "cui-dialog"], window: { title: "Restore snapshot?" },
          content: `<p>Put <strong>${esc(this.actor.name)}</strong> back to "${esc(h.label)}" (level ${h.level})? Everything since then is undone, including items and HP changes.</p>` })) ) return;
        await restore(this.actor, Number(el.dataset.index));
        this.draft = foundry.utils.mergeObject(emptyDraft(this.actor), readDraft(this.actor) ?? {}, { inplace: false });
        this.lu = {};
        ui.notifications.info(`${this.actor.name} restored to "${h.label}".`);
        return this.#recompute();
      }
      case "pick-species": d.species = el.dataset.uuid; this.keepScroll = false; return this.#changed();
      case "clear-species": d.species = null; return this.#changed();
      case "pick-background": d.background = el.dataset.uuid; this.keepScroll = false; return this.#changed();
      case "clear-background": d.background = null; return this.#changed();
      case "expand": {
        const k = el.dataset.uuid;
        if ( el.dataset.open !== undefined ) {
          // Option cards say whether they're open (a chosen feat opens by itself).
          if ( el.dataset.open === "1" ) { this.expanded.delete(k); (this.collapsed ??= new Set()).add(k); }
          else { this.collapsed?.delete(k); this.expanded.add(k); }
        }
        else if ( this.expanded.has(k) ) this.expanded.delete(k); else this.expanded.add(k);
        if ( k.startsWith("spell|") && this.expanded.has(k) ) await this.#desc(k.slice(6));
        return this.#queueRender();
      }
      case "toggle": {
        // Only count picks that are still on offer: a background or species can grant (and so hide)
        // a value picked earlier, and that stale pick must not use up a slot.
        const offered = new Set([...el.closest(".cb-main, .window-content")?.querySelectorAll('[data-act="toggle"]') ?? []]
          .filter(b => b.dataset.key === el.dataset.key).map(b => b.dataset.value));
        const cur = new Set((d.choices[el.dataset.key] ?? []).filter(x => offered.has(x)));
        const v = el.dataset.value;
        if ( el.dataset.read && !cur.has(v) ) this.reader = el.dataset.read;   // a spell choice: show what it does
        if ( cur.has(v) ) cur.delete(v);
        else if ( cur.size < Number(el.dataset.count) ) cur.add(v);
        d.choices[el.dataset.key] = [...cur];
        return this.#changed();
      }
      case "books": return BooksWindow.open();
      case "asi-mode": d.choices[el.dataset.key] = el.dataset.value === "feat" ? { type: "feat", uuid: d.choices[el.dataset.key]?.uuid ?? null } : { type: "asi", assignments: {} }; return this.#changed();
      case "asi-feat-pick": d.choices[el.dataset.key] = { type: "feat", uuid: el.dataset.value || null }; return this.#changed();
      case "choose-open": d.choices[el.dataset.key] = (d.choices[el.dataset.key]?.[0] ?? d.choices[el.dataset.key]) === el.dataset.value ? [] : [el.dataset.value]; return this.#changed();
      case "choose-one": d.choices[el.dataset.key] = d.choices[el.dataset.key] === el.dataset.value ? null : el.dataset.value; return this.#changed();
      case "asi": {
        const c = (this.#shown?.choices ?? []).find(x => x.key === el.dataset.key);
        const pick = d.choices[el.dataset.key] ?? { type: "asi", assignments: {} };
        pick.type = "asi";
        pick.assignments ??= {};
        const a = el.dataset.ability;
        const next = (pick.assignments[a] ?? 0) + Number(el.dataset.delta);
        if ( next < 0 || next > (c?.cap ?? 2) ) return;
        pick.assignments[a] = next;
        d.choices[el.dataset.key] = pick;
        return this.#changed();
      }
      case "method": d.abilities = { ...d.abilities, method: el.dataset.value, assign: {} }; return this.#changed();
      case "pb": {
        const sc = { ...(d.abilities.scores ?? {}) };
        for ( const a of ABILITIES ) sc[a] ??= 8;
        sc[el.dataset.ability] = Math.min(15, Math.max(8, sc[el.dataset.ability] + Number(el.dataset.delta)));
        d.abilities.scores = sc;
        return this.#changed();
      }
      case "roll-scores": {
        if ( validScores(d.abilities.rolled, 6) && !game.user.isGM ) return;
        d.abilities.rolled = await rollScores(6, `${d.details.name || this.actor.name}: ability scores (4d6 drop lowest)`);
        d.abilities.assign = {};
        return this.#changed();
      }
      case "roll-grid": {
        if ( validScores(d.abilities.grid, 9) && !game.user.isGM ) return;
        d.abilities.grid = await rollScores(9, `${d.details.name || this.actor.name}: 3×3 ability grid`);
        d.abilities.lines = [];
        d.abilities.assign = {};
        return this.#changed();
      }
      case "grid-line": {
        const lines = [...(d.abilities.lines ?? [])];
        const v = el.dataset.value;
        const i = lines.indexOf(v);
        if ( i >= 0 ) lines.splice(i, 1);
        else if ( lines.length < 2 && (!lines.length || intersection(lines[0], v) !== null) ) lines.push(v);
        d.abilities.lines = lines;
        d.abilities.assign = {};
        return this.#changed();
      }
      case "roll-hp": {
        // "At least half": the roll can't go below half the die (e.g. 5 on a d10).
        const half = d.hp.method === "rollhalf";
        const r = await new Roll(half ? `{1d${el.dataset.die}, ${Math.floor(el.dataset.die / 2)}}kh` : `1d${el.dataset.die}`).evaluate();
        await r.toMessage({ flavor: `${d.details.name || this.actor.name}: hit points${half ? ` (at least ${Math.floor(el.dataset.die / 2)})` : ""}` });
        d.hp.rolls = { ...(d.hp.rolls ?? {}), [el.dataset.key]: r.total };
        return this.#changed();
      }
      case "portrait": {
        const fp = new foundry.applications.apps.FilePicker.implementation({ type: "image", current: d.details.img,
          callback: path => { d.details.img = path; this.#changed(); } });
        return fp.browse();
      }
      case "apply": return this.#apply();
      case "gm-note": {
        const ta = this.element.querySelector(".cb-watch-note textarea");
        const notes = { ...(this.actor.getFlag(MODULE_ID, "notes") ?? {}) };
        if ( ta?.value?.trim() ) notes[this.tab] = ta.value.trim(); else delete notes[this.tab];
        await this.actor.unsetFlag(MODULE_ID, "notes");
        await this.actor.setFlag(MODULE_ID, "notes", notes);
        ui.notifications.info("Note sent.");
        return this.#queueRender();
      }
      case "submit": {
        await this.actor.setFlag(MODULE_ID, "status", "submitted");
        await log(this.actor, "Submitted the build for approval.");
        ChatMessage.create({ content: `<p><i class="fa-solid fa-paper-plane"></i> <strong>${esc(game.user.name)}</strong> submitted <strong>${esc(this.draft.details?.name || this.actor.name)}</strong> for approval.</p>`,
          whisper: game.users.filter(u => u.isGM).map(u => u.id) });
        ui.notifications.info("Sent to your GM.");
        return this.#queueRender();
      }
      case "gm-approve": case "gm-approve-apply": {
        await this.actor.setFlag(MODULE_ID, "status", "approved");
        await log(this.actor, "GM approved the build.");
        if ( act === "gm-approve-apply" ) return this.#apply();
        ui.notifications.info("Approved. The player can apply it now.");
        return this.#queueRender();
      }
      case "gm-return": {
        await this.actor.setFlag(MODULE_ID, "status", "returned");
        await log(this.actor, "GM sent the build back.");
        ui.notifications.info("Sent back to the player.");
        return this.#queueRender();
      }
      case "spell-level": this.spellLevel = { ...(this.spellLevel ?? {}), [el.dataset.key]: Number(el.dataset.value) }; return this.#queueRender();
      case "spell-copy-mode": {
        this.copyMode = { ...(this.copyMode ?? {}), [el.dataset.key]: !this.copyMode?.[el.dataset.key] };
        if ( this.copyMode[el.dataset.key] && !(this.spellLevel?.[el.dataset.key] > 0) ) this.spellLevel = { ...(this.spellLevel ?? {}), [el.dataset.key]: 1 };
        return this.#queueRender();
      }
      case "spell-prep": {
        const { key, uuid } = el.dataset;
        const c = [...(this.lu?.casters ?? []), ...(this.casters ?? [])].find(x => x.key === key);
        const picks = d.spells?.[key] ?? {};
        const cur = [...preparedFor(picks, c)];
        const next = cur.includes(uuid) ? cur.filter(x => x !== uuid) : cur.length < (c?.spells ?? 0) ? [...cur, uuid] : cur;
        d.spells = { ...(d.spells ?? {}), [key]: { ...picks, prepared: next } };
        if ( this.#planMode ) this.#syncPlan(); else this.#save();
        return this.#queueRender();
      }
      case "spell-filter-clear": { this.spellFilter = { ...this.spellFilter, [el.dataset.key]: {} }; return this.#queueRender(); }
      case "read": { this.reader = this.reader === el.dataset.uuid ? null : el.dataset.uuid; return this.#queueRender(); }
      case "reader-close": { this.reader = null; return this.#queueRender(); }
      case "spell-pick": {
        const { key, kind } = el.dataset;
        if ( !(d.spells?.[key]?.[kind] ?? []).includes(el.dataset.uuid) ) this.reader = el.dataset.uuid;   // show what was just picked
        const cur = d.spells?.[key]?.[kind] ?? [];
        const max = Number(el.dataset.max);
        const v = el.dataset.uuid;
        const next = cur.includes(v) ? cur.filter(x => x !== v) : cur.length < max ? [...cur, v] : cur;
        d.spells = { ...(d.spells ?? {}), [key]: { ...(d.spells?.[key] ?? {}), [kind]: next } };
        if ( this.#planMode ) this.#syncPlan(); else this.#save();
        return this.#queueRender();
      }
      case "equip-mode": {
        d.equipment = { ...(d.equipment ?? {}), [el.dataset.key]: { ...(d.equipment?.[el.dataset.key] ?? {}), mode: el.dataset.value } };
        this.#save();
        return this.#queueRender();
      }
      case "equip-or": {
        const cur = d.equipment?.[el.dataset.key] ?? {};
        d.equipment = { ...(d.equipment ?? {}), [el.dataset.key]: { ...cur, or: { ...(cur.or ?? {}), [el.dataset.entry]: el.dataset.value } } };
        this.#save();
        return this.#queueRender();
      }
      case "roll-wealth": {
        const r = await new Roll(el.dataset.formula).evaluate();
        await r.toMessage({ flavor: `${d.details.name || this.actor.name}: starting gold` });
        const cur = d.equipment?.[el.dataset.key] ?? {};
        d.equipment = { ...(d.equipment ?? {}), [el.dataset.key]: { ...cur, mode: "gold", gold: r.total } };
        this.#save();
        return this.#queueRender();
      }
      case "sheet": return this.actor.sheet.render(true);
    }
  }

  async #onChange(ev) {
    const el = ev.target;
    const act = el.dataset.act;
    const d = this.#src;
    if ( this.randomized && act && !["search", "spell-filter"].includes(act) ) this.randomized = null;
    if ( act === "plan-name" ) { const p = this.editingPlan; if ( p ) { p.name = el.value.trim() || p.name; this.#savePlans(); } return; }
    if ( act === "plan-level" ) {
      const p = this.editingPlan;
      if ( !p ) return;
      const lvl = Number(el.dataset.level);
      if ( el.value ) p.levels[lvl] = el.value;
      else for ( const k of Object.keys(p.levels) ) if ( Number(k) >= lvl ) delete p.levels[k];
      this.#savePlans();
      return this.#openPlan(p.id);
    }
    if ( act === "class-level" ) { d.classes[Number(el.dataset.index ?? 0)].levels = Number(el.value); return this.#changed(); }
    if ( act === "rt-spell-out" || act === "rt-spell-in" ) {
      this.rtSpell ??= {};
      const cur = this.rtSpell[el.dataset.key] ?? {};
      this.rtSpell[el.dataset.key] = act === "rt-spell-out" ? { out: el.value || null } : { ...cur, in: el.value || null };
      if ( act === "rt-spell-in" && el.value ) this.reader = el.value;
      return this.#queueRender();
    }
    if ( act === "choose-one" ) { d.choices[el.dataset.key] = el.value || null; return this.#changed(); }
    if ( act === "assign" ) {
      d.abilities.assign = { ...(d.abilities.assign ?? {}) };
      if ( el.value === "" ) delete d.abilities.assign[el.dataset.ability];
      else d.abilities.assign[el.dataset.ability] = Number(el.value);
      return this.#changed();
    }
    if ( act === "manual" ) { d.abilities.scores = { ...(d.abilities.scores ?? {}), [el.dataset.ability]: Number(el.value) || null }; return this.#changed(); }
    if ( act === "follow" ) { this.follow = el.checked; return; }
    if ( act === "answer" ) {
      const q = builderQuestions()[Number(el.dataset.index)];
      if ( !q ) return;
      const next = { ...(d.details.answers ?? {}), [q.key]: el.value };
      if ( q.legacy !== undefined ) delete next[q.legacy];
      d.details.answers = next; this.#save(); return;
    }
    if ( act === "detail" ) {
      d.details[el.dataset.field] = el.value;
      this.#save();
      // Update the header in place: a full re-render here would eat keystrokes in the next field.
      if ( el.dataset.field === "name" ) {
        const h2 = this.element?.querySelector(".cb-summary h2");
        if ( h2 ) h2.textContent = el.value || this.actor.name;
      }
      return;
    }
    if ( act === "asi-feat-mode" ) { d.choices[el.dataset.key] = el.checked ? { type: "feat", uuid: null } : { type: "asi", assignments: {} }; return this.#changed(); }
    if ( act === "open-text" ) { d.choices[el.dataset.key] = el.value.split(",").map(x => x.trim()).filter(Boolean); return this.#changed(); }
    if ( act === "bg-name" ) { d.details.backgroundName = el.value; return this.#save(); }
    if ( act === "species-name" ) { d.details.speciesName = el.value; return this.#save(); }
    if ( act === "spell-filter" ) {
      const cur = { ...(this.spellFilter[el.dataset.key] ?? {}) };
      cur[el.dataset.field] = el.type === "checkbox" ? el.checked : el.value;
      this.spellFilter = { ...this.spellFilter, [el.dataset.key]: cur };
      return this.#queueRender();
    }
    if ( act === "lu-swap" ) {
      const { key, kind, part } = el.dataset;
      const cur = { ...(d.luSwap?.[key]?.[kind] ?? {}) };
      if ( el.value ) cur[part] = el.value; else delete cur[part];
      if ( part === "out" && !el.value ) delete cur.in;
      d.luSwap = { ...(d.luSwap ?? {}), [key]: { ...(d.luSwap?.[key] ?? {}), [kind]: cur } };
      this.#save();
      return this.#queueRender();
    }
    if ( act === "swap-spell" ) { d.swaps = { ...(d.swaps ?? {}) }; if ( el.value ) d.swaps[el.dataset.key] = el.value; else delete d.swaps[el.dataset.key]; return this.#changed(); }
    if ( act === "asi-feat" ) { d.choices[el.dataset.key] = { type: "feat", uuid: el.value || null }; return this.#changed(); }
    if ( act === "equip-cat" ) {
      const cur = d.equipment?.[el.dataset.key] ?? {};
      d.equipment = { ...(d.equipment ?? {}), [el.dataset.key]: { ...cur, cat: { ...(cur.cat ?? {}), [el.dataset.entry]: el.value || null } } };
      this.#save();
      return this.#queueRender();
    }
  }

  async #apply() {
    // A character already in play gets only what changed, when that's all choices; a new species, background or class rebuilds.
    let ch = null;
    if ( this.isApplied ) {
      try { ch = await this.#changes(); } catch(err) { console.error(err); ch = null; }
    }
    const li = t => `<li>${esc(t)}</li>`;
    const content = ch
      ? (ch.list.length
        ? `<p>These changes go on <strong>${esc(this.actor.name)}</strong>:</p><ul>${ch.list.map(li).join("")}</ul><p>Everything else stays as it is: inventory, gold, HP and spell slots.</p>`
        : `<p>Nothing in the build differs from <strong>${esc(this.actor.name)}</strong>'s sheet. Write the description fields again?</p>`)
      : this.isApplied
        ? `<p>The species, background or classes changed, so <strong>${esc(this.actor.name)}</strong> is rebuilt from this draft. Inventory and gold stay; features and builder spells are replaced.</p>`
        : `<p>This writes the build to <strong>${esc(this.actor.name)}</strong>. Anything the builder added before is replaced.</p>`;
    if ( !(await DialogV2.confirm({ classes: ["cui-app", "cui-dialog"], window: { title: "Apply to character?" }, content })) ) return;
    this.busy = true;
    this.#queueRender();
    try {
      if ( ch ) await this.#applyChanges(ch);
      else await this.applyBuild();
      ui.notifications.info(ch ? `${this.actor.name}: ${ch.list.length ? `${ch.list.length} change${ch.list.length === 1 ? "" : "s"} applied` : "up to date"}.` : `${this.actor.name} is ready.`);
    } catch(err) {
      console.error(err);
      ui.notifications.error(`The build couldn't be applied: ${err.message}${ch ? ". Your GM can restore the snapshot from the Level Up tab" : ""}`);
    }
    this.busy = false;
    clearDocCache();
    await this.#recompute();
  }

  /**
   * What the draft changes on a character already in play, or null when it needs a full rebuild (another species,
   * background, class, class level or subclass, or the preview failed). Compares the draft's preview with the sheet.
   */
  async #changes() {
    const a = this.actor, d = this.draft, r = this.result;
    if ( !r?.actor || (r.errors ?? []).length ) return null;
    const src = i => i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId ?? null;
    const shape = act => JSON.stringify([
      ...["race", "background"].map(t => { const i = act.items.find(x => x.type === t); return i ? src(i) : null; }),
      ...act.items.filter(i => i.type === "class").map(i => `${src(i)}@${i.system.levels}`).sort(),
      ...act.items.filter(i => i.type === "subclass").map(src).sort()
    ]);
    if ( shape(a) !== shape(r.actor) ) return null;
    const list = [];
    const retrain = this.#retrainSteps();
    if ( retrain === null ) return null;
    for ( const s of retrain ) list.push(`${s.name}${s.level ? ` (level ${s.level})` : ""}: ${s.titles.join(", ")}`);
    const hp = this.#hpChanges();
    if ( hp.length ) list.push(`Hit points: ${hp.map(h => h.name).join(", ")}`);
    const was = a.getFlag(MODULE_ID, "appliedBase") ?? baseScores(a);
    const abil = ABILITIES.filter(k => d.base?.[k] && Number(d.base[k]) !== Number(was[k]));
    if ( abil.length ) list.push(`Ability scores: ${abil.map(k => `${abilityAbbr(k)} ${was[k]} → ${d.base[k]}`).join(", ")}`);
    const langs = this.#langChanges();
    if ( langs.add.length || langs.remove.length ) list.push(`Languages: ${[...langs.add.map(l => `+${l}`), ...langs.remove.map(l => `−${l}`)].join(", ")}`);
    const sp = await this.#spellChanges();
    if ( sp.add.length ) list.push(`Spells added: ${sp.add.map(x => x.name).join(", ")}`);
    if ( sp.remove.length ) list.push(`Spells removed: ${sp.remove.map(x => x.name).join(", ")}`);
    const open = this.#openChanges();
    for ( const o of open ) list.push(o);
    return { list };
  }

  /** Choices on the sheet that differ from the draft's: one entry per item and level, species first. */
  #retrainSteps() {
    const a = this.actor, r = this.result;
    const canon = v => JSON.stringify(v, (k, x) => Array.isArray(x) ? [...x].map(String).sort()
      : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([, y]) => y !== null && y !== undefined && y !== 0).sort(([p], [q]) => p.localeCompare(q))) : x);
    const want = choicesFromItems(r.actor), have = choicesFromItems(a);
    const src = i => i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId ?? null;
    const ORDER = ["race", "background", "class", "subclass", "feat"];
    const steps = new Map();
    // A choice still open in the builder (fewer picks than allowed) waits until the player finishes it.
    const unfinished = new Set((r.choices ?? []).filter(c => this.#remaining(c) > 0).map(c => c.key));
    for ( const [key, v] of Object.entries(want) ) {
      if ( unfinished.has(key) || canon(v) === canon(have[key]) ) continue;
      const [s, advId, lvl] = key.split("|");
      if ( advId === "spell-ability" ) return null;
      const item = a.items.find(i => ORDER.includes(i.type) && src(i) === s);
      const adv = item?.advancement?.byId?.[advId];
      if ( !adv || adv.constructor.typeName === "Subclass" ) return null;
      const level = Number(lvl) || 0;
      const id = `${item.id}|${level}`;
      if ( !steps.has(id) ) steps.set(id, { itemId: item.id, name: item.name, level, order: ORDER.indexOf(item.type), titles: [] });
      steps.get(id).titles.push(adv.title || adv.constructor.metadata?.title || adv.constructor.typeName);
    }
    return [...steps.values()].sort((x, y) => x.order - y.order || x.level - y.level);
  }

  /** Class hit points per level that differ from the draft's (a roll changed). */
  #hpChanges() {
    const out = [];
    const src = i => i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId ?? null;
    for ( const item of this.actor.items.filter(i => i.type === "class") ) {
      const twin = this.result.actor.items.find(i => i.type === "class" && src(i) === src(item));
      for ( const adv of Object.values(item.advancement?.byId ?? {}) ) {
        if ( adv.constructor.typeName !== "HitPoints" ) continue;
        const want = twin?.advancement?.byId?.[adv.id]?.value ?? {};
        const have = adv.value ?? {};
        const lv = Object.keys(want).filter(l => Number(l) <= (item.system.levels ?? 0) && String(want[l]) !== String(have[l] ?? ""));
        if ( lv.length ) out.push({ item, adv, value: Object.fromEntries(lv.map(l => [l, want[l]])), name: `${item.name} ${lv.join(", ")}` });
      }
    }
    return out;
  }

  /** 2024 starting languages added or dropped since the last apply. */
  #langChanges() {
    const now = originLanguageKeys(this.draft);
    const was = this.actor.getFlag(MODULE_ID, "appliedLangs");
    const cur = new Set(this.actor.system.traits?.languages?.value ?? []);
    const label = k => CONFIG.DND5E.languages?.[k]?.label ?? Object.values(CONFIG.DND5E.languages ?? {}).map(g => g.children?.[k]?.label ?? g.children?.[k]).find(Boolean) ?? k;
    const add = now.filter(k => !cur.has(k));
    const remove = (was ?? []).filter(k => !now.includes(k) && cur.has(k));
    return { add, remove, label, addLabels: add.map(label) };
  }

  /** Builder spells to add (picked, not on the sheet) and to remove (on the sheet, no longer picked). */
  async #spellChanges() {
    const a = this.actor, d = this.draft;
    const src = i => i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId ?? null;
    const sheet = a.items.filter(i => i.type === "spell");
    const wanted = await spellItems(d, casters(a, d.rules));
    const add = wanted.filter(sd => !sheet.some(i => i.name === sd.name || src(i) === sd._stats?.compendiumSource));
    const ours = sheet.filter(i => i.flags?.[MODULE_ID]?.managed && !i.flags?.dnd5e?.advancementOrigin);
    const remove = ours.filter(i => !wanted.some(sd => sd.name === i.name || sd._stats?.compendiumSource === src(i)));
    return { add, remove };
  }

  /** Open choices (a dragon, a favored enemy) whose answer differs from the feature's name on the sheet. */
  #openChanges() {
    const out = [];
    for ( const item of this.actor.items ) {
      if ( !item.flags?.["content-porter"]?.entry?.openChoice ) continue;
      const key = `open|${item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? item.name}`;
      const ans = this.draft.choices?.[key];
      const list = (Array.isArray(ans) ? ans : ans ? [ans] : []).map(x => String(x).trim()).filter(Boolean);
      if ( !list.length ) continue;
      const base = item.name.replace(/ \([^)]*\)$/, "");
      if ( item.name !== `${base} (${list.join(", ")})` ) out.push(`${base}: ${list.join(", ")}`);
    }
    return out;
  }

  /** Put only what changed on a character already in play: dnd5e's change-a-choice per item and level, nothing rebuilt. */
  async #applyChanges() {
    const a = this.actor, d = this.draft;
    await snapshot(a, "Before applying builder changes");
    const hp0 = { value: a.system.attributes.hp.value, temp: a.system.attributes.hp.temp, max: a.system.attributes.hp.max };
    const done = [];
    try {
      // One item and level at a time; a changed pick can bring its own (a feat's), so look again after each.
      const seen = new Set();
      for ( let i = 0; i < 30; i++ ) {
        const steps = this.#retrainSteps();
        if ( steps === null ) throw new Error("a choice changed that needs a full rebuild");
        if ( !steps.length ) break;
        const s = steps.find(x => !seen.has(`${x.itemId}|${x.level}`));
        if ( !s ) throw new Error(`couldn't change ${steps.map(x => x.name).join(", ")}`);
        seen.add(`${s.itemId}|${s.level}`);
        await applyRetrain(a, d, s.itemId, s.level, this.#ctx());
        done.push(`${s.name}${s.level ? ` ${s.level}` : ""}: ${s.titles.join(", ")}`);
      }
      for ( const h of this.#hpChanges() ) { await h.item.updateAdvancement(h.adv.id, { value: h.value }); done.push(`HP ${h.name}`); }
      const was = a.getFlag(MODULE_ID, "appliedBase") ?? baseScores(a);
      const abil = {};
      for ( const k of ABILITIES ) {
        if ( !d.base?.[k] || Number(d.base[k]) === Number(was[k]) ) continue;
        abil[`system.abilities.${k}.value`] = (a._source.system.abilities?.[k]?.value ?? 10) + Number(d.base[k]) - Number(was[k]);
        done.push(`${abilityAbbr(k)} ${was[k]} → ${d.base[k]}`);
      }
      if ( Object.keys(abil).length ) await a.update(abil);
      const langs = this.#langChanges();
      if ( langs.add.length || langs.remove.length ) {
        const cur = new Set(a.system.traits.languages.value ?? []);
        for ( const l of langs.remove ) cur.delete(l);
        for ( const l of langs.add ) cur.add(l);
        await a.update({ "system.traits.languages.value": [...cur] });
        done.push(`languages ${[...langs.add.map(l => `+${l}`), ...langs.remove.map(l => `−${l}`)].join(" ")}`);
      }
      const open = this.#openChanges();
      await writeOpenChoices(a, d);
      done.push(...open);
      const sp = await this.#spellChanges();
      if ( sp.remove.length ) await a.deleteEmbeddedDocuments("Item", sp.remove.map(i => i.id));
      if ( sp.add.length ) await a.createEmbeddedDocuments("Item", sp.add);
      if ( sp.add.length ) done.push(`+${sp.add.map(x => x.name).join(", +")}`);
      if ( sp.remove.length ) done.push(`−${sp.remove.map(x => x.name).join(", −")}`);
    } finally {
      // Damage taken stays taken (dnd5e heals as it replays a level); a higher maximum adds to current HP.
      const max = a.system.attributes.hp.max;
      const value = Math.clamp(hp0.value + (max - hp0.max), 0, max);
      if ( a.system.attributes.hp.value !== value || (a.system.attributes.hp.temp ?? 0) !== (hp0.temp ?? 0) )
        await a.update({ "system.attributes.hp.value": value, "system.attributes.hp.temp": hp0.temp ?? 0 });
      if ( done.length ) await writeDraft(a, d);
    }
    await this.#writeDetails();
    await writeDraft(a, d);
    await this.#markApplied();
    await log(a, done.length ? `Builder changes applied by ${game.user.name}: ${done.join("; ")}.` : `Description updated by ${game.user.name}.`);
    this.applied = true;
  }

  /** Name, portrait, description and answers from the draft. The questions section is replaced, not added again. */
  async #writeDetails() {
    const d = this.draft, det = d.details ?? {};
    const bgItem = this.actor.items.find(i => i.type === "background");
    if ( bgItem && isCustom(bgItem) && det.backgroundName?.trim() && bgItem.name !== det.backgroundName.trim() ) await bgItem.update({ name: det.backgroundName.trim() });
    const spItem = this.actor.items.find(i => i.type === "race");
    if ( spItem && isCustom(spItem) && det.speciesName?.trim() && spItem.name !== det.speciesName.trim() ) await spItem.update({ name: det.speciesName.trim() });
    const update = { name: det.name || this.actor.name };
    if ( det.img ) { update.img = det.img; update["prototypeToken.texture.src"] = det.img; }
    for ( const k of ["alignment", "gender", "age", "height", "weight", "eyes", "hair", "appearance", "trait", "ideal", "bond", "flaw"] ) {
      if ( det[k] !== undefined ) update[`system.details.${k}`] = det[k];
    }
    let bio = det.backstory !== undefined ? `<p>${esc(det.backstory).replace(/\n\n+/g, "</p><p>").replace(/\n/g, "<br>")}</p>`
      : String(this.actor.system.details.biography?.value ?? "");
    bio = bio.replace(/<h3>Questions<\/h3>[\s\S]*$/, "");
    const qs = builderQuestions();
    const answers = det.answers ?? {};
    if ( qs.some(q => String(answerFor(answers, q)).trim()) ) {
      bio += `<h3>Questions</h3>${qs.map(q => {
        const ans = String(answerFor(answers, q)).trim();
        return ans ? `<p><strong>${esc(q.text)}</strong><br>${esc(ans).split("\n").join("<br>")}</p>` : "";
      }).join("")}`;
    }
    if ( bio !== (this.actor.system.details.biography?.value ?? "") ) update["system.details.biography.value"] = bio;
    await this.actor.update(update);
  }

  /** Mark the character applied, with what the next apply compares against. */
  async #markApplied() {
    await this.actor.update({ [`flags.${MODULE_ID}`]: {
      applied: { ...(this.actor.getFlag(MODULE_ID, "applied") ?? {}), at: Date.now(), by: game.user.id }, status: "applied",
      appliedBase: { ...(this.draft.base ?? {}) }, appliedLangs: originLanguageKeys(this.draft)
    } });
  }

  /**
   * Write the whole draft to the character: origin and classes through dnd5e, then spells and (unless `equipment` is
   * false) starting equipment. Throws if a step fails. Conversion uses it with equipment off and no confirmation.
   * On a character already in play the inventory and gold stay, starting equipment isn't given again, and damage stays.
   */
  async applyBuild({ equipment = true } = {}) {
    const d = this.draft;
    const inPlay = this.isApplied;
    const hp0 = inPlay ? { value: this.actor.system.attributes.hp.value, max: this.actor.system.attributes.hp.max } : null;
    if ( inPlay ) { equipment = false; await snapshot(this.actor, "Before rebuilding from the builder"); }
    await writeDraft(this.actor, d);
    await apply(this.actor, d, this.#ctx(), { keepInventory: inPlay });
    await addOriginLanguages(this.actor, d);
    await writeOpenChoices(this.actor, d);
    // Spells and starting equipment go on after the class and origin are in place.
    // Spells a feature already put on the sheet (a Savant's picks, a lineage cantrip) aren't added twice.
    const have = new Set(this.actor.items.filter(i => i.type === "spell").map(i => i.name));
    const spellData = (await spellItems(d, casters(this.actor, d.rules))).filter(sd => !have.has(sd.name));
    const equip = equipment ? await equipmentData(this.equip ?? [], d) : { items: [], currency: {} };
    const add = [...spellData, ...equip.items];
    if ( add.length ) await this.actor.createEmbeddedDocuments("Item", add);
    const cur = this.actor.system.currency ?? {};
    const coin = {};
    for ( const [k, v] of Object.entries(equip.currency) ) coin[`system.currency.${k}`] = (cur[k] ?? 0) + v;
    if ( Object.keys(coin).length ) await this.actor.update(coin);
    if ( hp0 ) {
      const max = this.actor.system.attributes.hp.max;
      await this.actor.update({ "system.attributes.hp.value": Math.clamp(hp0.value + (max - hp0.max), 0, max) });
    }
    await this.#writeDetails();
    await this.#markApplied();
    await log(this.actor, `Build ${inPlay ? "rebuilt" : "applied"} by ${game.user.name}.`);
    this.applied = true;
  }
}

export function refreshContent() { clearContent(); clearDocCache(); }

/* Live updates for open builders on this client. */
Hooks.on("updateActor", (actor, changes, options, userId) => {
  const flags = changes.flags?.[MODULE_ID];
  if ( !flags ) return;
  for ( const app of CharacterBuilder.instancesFor(actor.id) ) app.onRemoteUpdate(flags, userId);
});
Hooks.on(`${MODULE_ID}.live`, state => {
  for ( const app of CharacterBuilder.instancesFor(state.actorId) ) app.onLive(state);
});
