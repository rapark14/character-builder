import { QUESTION_SETS } from "./questions.mjs";
import { SpeciesWindow, migrateAllowedSpecies } from "./species-window.mjs";
import { MODULE_ID, esc, setting } from "./util.mjs";
import { grantLevels, grantRoom, takeBackLevel } from "./levelup.mjs";
import { convertCharacter, needsConversion } from "./convert.mjs";
import { CharacterBuilder, emptyDraft, refreshContent } from "./builder.mjs";
import { METHODS } from "./abilities.mjs";
import { receive, statusOf } from "./live.mjs";
import { BuilderMonitor } from "./monitor.mjs";
import { grantDialog } from "./grants.mjs";
import { BooksWindow } from "./books.mjs";
import { clearSpells } from "./spells.mjs";
import { ensureCustomOrigins } from "./origins.mjs";
import { registerResourceHooks, linkResources } from "./resources.mjs";
import { registerSpellRounding } from "./rounding.mjs";
import { PrepareWindow, dailyCasters, registerPrepareHooks } from "./prepare.mjs";
import { registerPreparationHooks, repairPreparation } from "./preparation.mjs";
import { registerBrowserRules } from "./browser-rules.mjs";
import { registerProgression, ProgressionWindow } from "./progression.mjs";
import { registerPackHooks } from "./packs.mjs";

registerResourceHooks();
registerSpellRounding();
registerPrepareHooks();
registerPreparationHooks();
registerBrowserRules();
registerProgression();
registerPackHooks();

const SOCKET = `module.${MODULE_ID}`;
const { SetField, StringField, NumberField } = foundry.data.fields;

/* -------------------------------------------- */
/*  Settings                                     */
/* -------------------------------------------- */

/* The shared UI kit (styles/ui-kit.css): any window or dialog with the class "cui-app" gets the kit's frame and root
   on its content, so the player's look (the --ui-* tokens) and the kit's buttons, fields and text apply inside it. */
if ( !globalThis.__cuiFrameHook ) {
  globalThis.__cuiFrameHook = true;
  Hooks.on("renderApplicationV2", (app, element) => {
    const el = element instanceof HTMLElement ? element : app.element;
    if ( !el?.classList?.contains("cui-app") ) return;
    el.querySelector(":scope > .window-content")?.classList.add("cui", "cui-window");
  });
}

Hooks.once("init", () => {
  const S = (key, data) => game.settings.register(MODULE_ID, key, { scope: "world", config: true, ...data });
  S("allowedRules", { name: "Allowed rule sets", hint: "Which rules players can build with. Each character uses one.",
    type: String, choices: { both: "2014 and 2024", 2024: "2024 only", 2014: "2014 only" }, default: "both" });
  S("abilityMethods", { name: "Ability score methods", hint: "Which methods players can use on the Abilities tab.",
    type: new SetField(new StringField({ choices: Object.fromEntries(Object.entries(METHODS).map(([k, m]) => [k, m.label])) })),
    default: ["pointbuy", "array", "roll", "grid"] });
  S("hpMethod", { name: "Hit points after level 1", type: String,
    choices: { choice: "Player's choice", avg: "Fixed (average)", max: "Maximum", roll: "Rolled in chat", rollhalf: "Rolled in chat, at least half the die" }, default: "choice" });
  S("flexibleAsi", { name: "Flexible ability increases", hint: "Background (2024) and species (2014) ability increases can go to any abilities, keeping the same +2/+1 or +1/+1/+1 pattern.", type: Boolean, default: false });
  S("swapOriginSpells", { name: "Swappable origin spells", hint: "Spells granted by a species, lineage or background (e.g. an elf's cantrip) can be swapped for another spell of the same level from the same class lists.", type: Boolean, default: false });
  S("customBackground", { name: "Custom backgrounds", hint: "Players can build their own background: name it, pick any skills, tool, ability increases and (2024) origin feat.", type: Boolean, default: false,
    onChange: () => { for ( const app of foundry.applications.instances.values() ) if ( app instanceof CharacterBuilder ) app.reloadContent?.(); } });
  S("customSpecies", { name: "Custom species", hint: "Players can build their own species: name it, pick its size, darkvision or a skill, and a feat (2024: an origin feat), plus +2 to an ability in 2014.", type: Boolean, default: false,
    onChange: () => { for ( const app of foundry.applications.instances.values() ) if ( app instanceof CharacterBuilder ) app.reloadContent?.(); } });
  S("levelUpTrigger", { name: "Level up when", hint: "XP: when the character has enough XP. GM grant: when the GM grants a level from the builder. Anytime: whenever the player wants. GM grants: right-click a character → Grant a Level, or Grant Levels in the Actors tab for the whole party.",
    type: String, choices: { xp: "Enough XP", gm: "GM grants a level", anytime: "Anytime" }, default: "gm" });
  S("retraining", { name: "Retraining", hint: "Players can change an earlier choice (a feat, ability increase, subclass, fighting style, invocation, skill, or spell) on the Retrain tab. The GM can always retrain. A snapshot is saved before each change.",
    type: String, choices: { off: "Off (GM only)", levelup: "One change each time they level up", anytime: "Anytime" }, default: "off",
    onChange: () => { for ( const app of foundry.applications.instances.values() ) if ( app instanceof CharacterBuilder ) app.render(); } });
  S("allowMulticlass", { name: "Allow multiclassing", hint: "Players can add a second class. Ability requirements are enforced.", type: Boolean, default: true });
  S("startLevel", { name: "Starting level", hint: "The level new builds start at.", type: new NumberField({ min: 1, max: 20, integer: true }), default: 1 });
  // Set in the Level cap and XP window (progression.mjs), next to the XP curve.
  game.settings.register(MODULE_ID, "levelCap", { scope: "world", config: false, type: new NumberField({ min: 1, max: 20, integer: true }), default: 20,
    onChange: () => { for ( const a of game.actors ) if ( a.type === "character" ) { a.reset(); a.sheet?.rendered && a.sheet.render(); } } });
  S("requireApproval", { name: "GM approves builds", hint: "Players submit their finished build; the GM approves it (or sends it back with notes) before it goes on the sheet.", type: Boolean, default: false });
  // Before 0.1.2: typed allowed names. Converted to excludedSpecies once on ready (species-window.mjs).
  game.settings.register(MODULE_ID, "allowedSpecies", { scope: "world", config: false, type: String, default: "" });
  game.settings.register(MODULE_ID, "excludedSpecies", { scope: "world", config: false, type: Array, default: [],
    onChange: () => { for ( const app of foundry.applications.instances.values() ) if ( app instanceof CharacterBuilder ) app.reloadContent?.(); } });
  game.settings.registerMenu(MODULE_ID, "species", { name: "Playable species", label: "Species", icon: "fa-solid fa-person",
    hint: "Every species in the active books: untick the ones players can't choose.", type: SpeciesWindow, restricted: true });
  S("questionSets", { name: "Questions for players", hint: "Built-in question sets shown on the Description tab while players build. All optional; answered ones go into the biography.",
    type: new SetField(new StringField({ choices: Object.fromEntries(Object.entries(QUESTION_SETS).map(([k, v]) => [k, v.label])) })), default: ["general"] });
  S("questionnaire", { name: "Your own questions", hint: "Added after the sets above, separated by | (e.g. Where were you born? | Who do you owe a debt?).", type: String, default: "" });
  game.settings.register(MODULE_ID, "sessionZero", { scope: "world", config: false, type: Boolean, default: false });
  const refresh = () => { refreshContent(); clearSpells(); for ( const app of foundry.applications.instances.values() ) if ( app instanceof CharacterBuilder ) app.reloadContent?.(); };
  game.settings.register(MODULE_ID, "disabledPacks", { scope: "world", config: false, type: Array, default: [], onChange: refresh });
  game.settings.register(MODULE_ID, "crossRules", { scope: "world", config: false, type: Object, default: {}, onChange: refresh });
  game.settings.registerMenu(MODULE_ID, "books", { name: "Books & Sources", label: "Choose books", icon: "fa-solid fa-book",
    hint: "Which books the builder offers, and whether 2014 and 2024 content may mix.", type: BooksWindow, restricted: true });
  game.settings.register(MODULE_ID, "sourceOrder", { scope: "world", config: false, type: Array, default: [] });
});

Hooks.once("ready", () => {
  game.modules.get(MODULE_ID).api = { open: (actor, tab) => CharacterBuilder.open(actor, tab), watch: actor => CharacterBuilder.open(actor, null, { watch: true }),
    monitor: () => BuilderMonitor.open(), grant: actor => grantDialog(actor), grantLevels, grantPartyLevels: () => grantPartyDialog(), takeBackLevel, convertCharacter, books: () => BooksWindow.open(), createCharacter, refreshContent, linkResources, prepare: actor => PrepareWindow.open(actor), dailyCasters, repairPreparation, progression: () => ProgressionWindow.open() };
  game.socket.on(SOCKET, onSocket);
  migrateAllowedSpecies().catch(err => console.error(`${MODULE_ID} | species migration`, err));
  if ( game.user === game.users.activeGM ) ensureCustomOrigins().catch(err => console.error(`${MODULE_ID} | custom origins`, err));
  // Prepared-spell limits and cantrip states on existing items (only blanks and unprepared cantrips are touched).
  repairPreparation().catch(err => console.error(`${MODULE_ID} | preparation repair`, err));
  // Joining during session zero opens your builder.
  if ( !game.user.isGM && game.settings.get(MODULE_ID, "sessionZero") ) openOwnBuilder();
});

/* -------------------------------------------- */
/*  Creating a character                         */
/* -------------------------------------------- */

async function createCharacter() {
  const name = `${game.user.name}'s Hero`;
  if ( game.user.can("ACTOR_CREATE") ) {
    const actor = await Actor.create({ name, type: "character", img: "icons/svg/mystery-man.svg",
      ownership: { default: 0, [game.user.id]: 3 }, flags: { [MODULE_ID]: { draft: JSON.stringify(emptyDraft({ name })) } } });
    return CharacterBuilder.open(actor, "home");
  }
  // Players without permission ask the GM's client to create it for them.
  if ( !game.users.activeGM ) return ui.notifications.warn("A GM needs to be online to create a character for you.");
  ui.notifications.info("Asking the GM to create your character…");
  game.socket.emit(SOCKET, { type: "create", userId: game.user.id, name });
}

/** Session zero: open this player's build in progress, or start a new one. Characters already in play
 *  (applied, or made on the sheet) are never opened here: a blank builder over them would rebuild them. */
function openOwnBuilder() {
  if ( game.user.isGM ) return;
  const building = a => a?.type === "character" && a.isOwner && ["draft", "submitted", "returned", "approved"].includes(statusOf(a));
  const mine = building(game.user.character) ? game.user.character : game.actors.find(building);
  if ( mine ) return CharacterBuilder.open(mine);
  // Already has a character in play (e.g. reloading after applying): don't start another one.
  if ( game.actors.some(a => a.type === "character" && a.isOwner) ) {
    return ui.notifications.info("Session zero is on. Use Create Character in the Actors tab to start a new character.");
  }
  return createCharacter();
}

async function onSocket(msg) {
  if ( receive(msg) ) return;
  if ( msg.type === "session-zero" ) return openOwnBuilder();
  if ( msg.type === "create" && game.user === game.users.activeGM ) {
    const actor = await Actor.create({ name: msg.name, type: "character", img: "icons/svg/mystery-man.svg",
      ownership: { default: 0, [msg.userId]: 3 }, flags: { [MODULE_ID]: { draft: JSON.stringify(emptyDraft({ name: msg.name })) } } });
    game.socket.emit(SOCKET, { type: "created", userId: msg.userId, actorId: actor.id });
  }
  if ( msg.type === "created" && msg.userId === game.user.id ) {
    // The actor document may arrive a moment after the reply.
    for ( let i = 0; i < 20; i++ ) {
      const actor = game.actors.get(msg.actorId);
      if ( actor?.isOwner ) return CharacterBuilder.open(actor, "home");
      await new Promise(r => setTimeout(r, 150));
    }
  }
}

/* -------------------------------------------- */
/*  Buttons                                      */
/* -------------------------------------------- */

Hooks.on("renderActorDirectory", (app, html) => {
  const root = html instanceof HTMLElement ? html : html[0];
  if ( !root || root.querySelector(".cb-create") ) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "cb-create";
  btn.innerHTML = `<i class="fa-solid fa-hat-wizard"></i> Create Character`;
  btn.addEventListener("click", () => createCharacter());
  const actions = root.querySelector(".header-actions") ?? root.querySelector("header");
  actions?.append(btn);
  if ( game.user.isGM ) {
    const mon = document.createElement("button");
    mon.type = "button";
    mon.className = "cb-create cb-monitor-btn";
    mon.innerHTML = `<i class="fa-solid fa-eye"></i> Builder Monitor`;
    mon.addEventListener("click", () => BuilderMonitor.open());
    actions?.append(mon);
    if ( gmGrants() ) {
      const lvl = document.createElement("button");
      lvl.type = "button";
      lvl.className = "cb-create cb-grant-levels-btn";
      lvl.innerHTML = `<i class="fa-solid fa-arrow-up-right-dots"></i> Grant Levels`;
      lvl.addEventListener("click", () => grantPartyDialog());
      actions?.append(lvl);
    }
  }
});

function addSheetButton(app, html) {
  const actor = app.document ?? app.actor;
  if ( actor?.type !== "character" || !actor.isOwner ) return;
  const header = app.window?.header ?? app.element?.querySelector(".window-header");
  if ( !header || header.querySelector(".cb-sheet-btn") ) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "header-control icon fa-solid fa-hat-wizard cb-sheet-btn";
  btn.dataset.tooltip = "Character Builder";
  btn.setAttribute("aria-label", "Character Builder");
  btn.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); CharacterBuilder.open(actor); });
  const close = header.querySelector('[data-action="close"]');
  header.insertBefore(btn, close ?? null);
  // Classes that prepare after a long rest: a Prepare Spells button next to it.
  if ( dailyCasters(actor).length && !header.querySelector(".cb-prep-btn") ) {
    const prep = document.createElement("button");
    prep.type = "button";
    prep.className = "header-control icon fa-solid fa-book-open cb-prep-btn";
    prep.dataset.tooltip = "Prepare Spells";
    prep.setAttribute("aria-label", "Prepare Spells");
    prep.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); PrepareWindow.open(actor); });
    header.insertBefore(prep, btn);
  }
}
Hooks.on("renderCharacterActorSheet", addSheetButton);
Hooks.on("renderActorSheetV2", addSheetButton);

Hooks.on("getActorContextOptions", (app, options) => {
  options.push({ name: "Character Builder", icon: '<i class="fa-solid fa-hat-wizard"></i>',
    condition: li => { const a = game.actors.get(li.dataset.entryId ?? li.dataset.documentId); return a?.type === "character" && a.isOwner; },
    callback: li => CharacterBuilder.open(game.actors.get(li.dataset.entryId ?? li.dataset.documentId)) });
  options.push({ name: "Watch Build", icon: '<i class="fa-solid fa-eye"></i>',
    condition: li => game.user.isGM && game.actors.get(li.dataset.entryId ?? li.dataset.documentId)?.type === "character",
    callback: li => CharacterBuilder.open(game.actors.get(li.dataset.entryId ?? li.dataset.documentId), null, { watch: true }) });
  options.push({ name: "Convert to Character Builder", icon: '<i class="fa-solid fa-right-to-bracket"></i>',
    condition: li => { const a = game.actors.get(li.dataset.entryId ?? li.dataset.documentId); return needsConversion(a) && (game.user.isGM || a.isOwner); },
    callback: li => convertCharacter(game.actors.get(li.dataset.entryId ?? li.dataset.documentId)) });
  options.push({ name: "Grant a Level", icon: '<i class="fa-solid fa-arrow-up-right-dots"></i>',
    condition: li => { const a = game.actors.get(li.dataset.entryId ?? li.dataset.documentId); return game.user.isGM && gmGrants() && a?.type === "character"; },
    callback: li => grantLevels([game.actors.get(li.dataset.entryId ?? li.dataset.documentId)]) });
  options.push({ name: "Take Back a Level", icon: '<i class="fa-solid fa-arrow-turn-down"></i>',
    condition: li => { const a = game.actors.get(li.dataset.entryId ?? li.dataset.documentId); return game.user.isGM && gmGrants() && a?.type === "character" && a.getFlag(MODULE_ID, "levelGrants") > 0; },
    callback: li => takeBackLevel(game.actors.get(li.dataset.entryId ?? li.dataset.documentId)) });
  options.push({ name: "Grant (GM)", icon: '<i class="fa-solid fa-gift"></i>',
    condition: li => game.user.isGM && game.actors.get(li.dataset.entryId ?? li.dataset.documentId)?.type === "character",
    callback: li => grantDialog(game.actors.get(li.dataset.entryId ?? li.dataset.documentId)) });
});

/* -------------------------------------------- */
/*  Level grants                                 */
/* -------------------------------------------- */

const gmGrants = () => (setting("levelUpTrigger") ?? "xp") === "gm";

/** Player characters: characters a player owns. */
const partyCharacters = () => game.actors.filter(a => a.type === "character"
  && game.users.some(u => !u.isGM && a.testUserPermission(u, "OWNER")));

/** GM: grant levels to several characters at once (all player characters ticked by default). */
async function grantPartyDialog() {
  if ( !game.user.isGM ) return;
  const chars = partyCharacters();
  if ( !chars.length ) return ui.notifications.warn("No characters owned by a player yet.");
  const rows = chars.map(a => {
    const room = grantRoom(a), waiting = a.getFlag(MODULE_ID, "levelGrants") ?? 0;
    const note = [`level ${a.system.details.level ?? 0}`, waiting ? `${waiting} waiting` : "", room ? "" : "at cap"].filter(Boolean).join(", ");
    return `<label class="cb-check"><input type="checkbox" name="actor" value="${a.id}" ${room ? "checked" : "disabled"}>
      <img src="${esc(a.img)}" width="24" height="24" style="vertical-align:middle;border:none"> ${esc(a.name)} <em>(${note})</em></label>`;
  }).join("");
  const content = `<div class="cb-grant">${rows}
    <label class="cb-field"><span>Levels</span><input type="number" name="count" min="1" max="19" step="1" value="1"></label></div>`;
  const result = await foundry.applications.api.DialogV2.prompt({ classes: ["cui-app", "cui-dialog"],
    window: { title: "Grant Levels", icon: "fa-solid fa-arrow-up-right-dots" }, content,
    ok: { label: "Grant", icon: "fa-solid fa-arrow-up-right-dots",
      callback: (event, button) => ({ ids: [...button.form.querySelectorAll('[name="actor"]:checked')].map(i => i.value),
        count: Math.max(1, Number(button.form.elements.count.value) || 1) }) },
    rejectClose: false });
  if ( !result?.ids?.length ) return;
  await grantLevels(result.ids.map(id => game.actors.get(id)).filter(Boolean), result.count);
}

// The whispered "can level up" card: its button opens the builder on the Level Up tab.
Hooks.on("renderChatMessageHTML", (message, html) => {
  for ( const btn of html.querySelectorAll(".cb-open-levelup") ) {
    const actor = game.actors.get(btn.dataset.actorId);
    if ( !actor?.isOwner ) { btn.remove(); continue; }
    btn.addEventListener("click", ev => { ev.preventDefault(); CharacterBuilder.open(actor, "levelup"); });
  }
});

export { esc };
