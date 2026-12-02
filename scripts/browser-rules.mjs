// dnd5e's Compendium Browser (used by the sheet's own advancement and "add item" flows) showed 2014 options to 2024
// characters and the reverse. When it opens for a character (from an advancement window or that character's sheet),
// items from the other rule set are hidden, apart from content types the GM lets mix (Books & Sources) and items
// with no rule set (homebrew).

import { MODULE_ID } from "./util.mjs";

let advancingActor = null;

/** The character the browser was opened for: an open advancement window's actor, else the topmost open character
 *  sheet (by the time the browser lists results it is itself the active window, so the sheet below it is the one used). */
function actorForBrowser(browser) {
  if ( advancingActor ) return advancingActor;
  let best = null, z = -Infinity;
  for ( const app of foundry.applications.instances.values() ) {
    if ( app === browser || !app.rendered ) continue;
    const a = app.document ?? app.actor;
    if ( a?.documentName !== "Actor" || a.type !== "character" ) continue;
    const zi = app.position?.zIndex ?? 0;
    if ( zi > z ) { z = zi; best = a; }
  }
  return best;
}

function rulesOf(actor) {
  try {
    const d = JSON.parse(actor.getFlag(MODULE_ID, "draft") ?? "null");
    if ( d?.rules ) return d.rules;
  } catch { /* no draft */ }
  return Object.values(actor.classes ?? {})[0]?.system?.source?.rules
    ?? (dnd5e.settings.rulesVersion === "legacy" ? "2014" : "2024");
}

export function registerBrowserRules() {
  Hooks.on("renderAdvancementManager", app => { if ( app.actor?.type === "character" ) advancingActor = app.actor; });
  Hooks.on("closeAdvancementManager", () => { advancingActor = null; });
  Hooks.once("ready", () => {
    const CB = dnd5e.applications?.CompendiumBrowser;
    if ( !CB?.prototype?._prepareResultsContext ) return console.warn(`${MODULE_ID} | Compendium Browser not found; rule-set filter off`);
    // The rule set is applied to fetched results (a filter on "system.source.rules" collides with the browser's own
    // "system.source" index field on the server). fetch() runs inside _prepareResultsContext, which sets the rules.
    let activeRules = null;
    const fetch = CB.fetch;
    CB.fetch = function(...args) {
      const rules = activeRules;
      const res = fetch.apply(this, args);
      if ( !rules ) return res;
      const other = rules === "2024" ? "2014" : "2024";
      const cross = game.settings.get(MODULE_ID, "crossRules") ?? {};
      const keep = d => (d.system?.source?.rules !== other) || !!cross[d.type];
      return Promise.resolve(res).then(list => Array.isArray(list) ? list.filter(keep) : list);
    };
    const original = CB.prototype._prepareResultsContext;
    CB.prototype._prepareResultsContext = async function(context, options) {
      if ( this._cbRules === undefined ) {
        const actor = actorForBrowser(this);
        this._cbRules = actor ? rulesOf(actor) : null;
      }
      activeRules = this._cbRules;
      try {
        const out = await original.call(this, context, options);
        if ( this._cbRules ) out.hint = [this.options.hint, `Showing ${this._cbRules} content for this character.`].filter(Boolean).join(" ");
        return out;
      } finally { activeRules = null; }
    };
  });
}
