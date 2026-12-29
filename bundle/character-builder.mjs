/* Character Builder 0.5.1. Made by Bundle-Modules.mjs from character-builder/scripts; edit those, not this file. */
// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __name = (target, value, onlyDefault, desc) => onlyDefault && (desc = __getOwnPropDesc(target, "name")) && typeof desc.value != "string" ? target : __defProp(target, "name", {
	value,
	configurable: true
});
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __esmMin = (fn, res, err) => () => {
	if (err) throw err[0];
	try {
		return fn && (res = fn(fn = 0)), res;
	} catch (e) {
		throw err = [e], e;
	}
};
var __exportAll = (all, flags) => {
	let target = Object.setPrototypeOf({}, null);
	for (var name in all) {
		__defProp(target, name, {
			get: all[name],
			enumerable: true
		});
	}
	if (!(flags & 1)) {
		__defProp(target, Symbol.toStringTag, { value: "Module" });
	}
	return flags & 2 ? target : Object.preventExtensions(target);
};

__name(setting$1, "setting");
__name(readDraft$1, "readDraft");
__name(rulesOf$1, "rulesOf");
// character-builder/scripts/util.mjs
function setting$1(key) {
	try {
		return game.settings.get(MODULE_ID, key);
	} catch {
		return undefined;
	}
}
/** Plain text from item HTML, for card blurbs. */
function blurb(html, n = 180) {
	const div = document.createElement("div");
	div.innerHTML = String(html ?? "").replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g, "$1").replace(/@\w+\[[^\]]*\]/g, "").replace(/\[\[[^\]]*\]\]/g, "");
	div.querySelectorAll(".secret, section.secret, table, h1, h2, h3, h4, figure, img, aside").forEach((e) => e.remove());
	const t = [...div.querySelectorAll("p")].map((p) => p.textContent).join(" ").replace(/\s+/g, " ").trim() || (div.textContent ?? "").replace(/\s+/g, " ").trim();
	return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, "")}…` : t;
}
function debounce(fn, ms) {
	let t;
	return (...args) => {
		clearTimeout(t);
		t = setTimeout(() => fn(...args), ms);
	};
}
var MODULE_ID, esc, ABILITIES, abilityLabel, abilityAbbr, mod, signed, shadowed, NOT_BOOKS, notABook, ITEM_INDEX_FIELDS;
var init_util = __esmMin((() => {
	MODULE_ID = "character-builder";
	esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));
	ABILITIES = [
		"str",
		"dex",
		"con",
		"int",
		"wis",
		"cha"
	];
	abilityLabel = (a) => CONFIG.DND5E.abilities[a]?.label ?? a.toUpperCase();
	abilityAbbr = (a) => (CONFIG.DND5E.abilities[a]?.abbreviation ?? a).toUpperCase();
	mod = (v) => Math.floor((Number(v) - 10) / 2);
	signed = (n) => n >= 0 ? `+${n}` : `${n}`;
	shadowed = (pack) => pack.collection.startsWith("world.owned-") && game.packs.has(`owned-books.${pack.collection.slice(6)}`);
	NOT_BOOKS = [
		"midi-qol",
		"dae",
		"chris-premades",
		"gambits-premades",
		"automated-conditions-5e"
	];
	notABook = (pack) => pack.metadata?.packageType === "module" && NOT_BOOKS.includes(pack.metadata.packageName);
	ITEM_INDEX_FIELDS = [
		"system.source",
		"system.identifier",
		"system.classIdentifier",
		"system.type",
		"system.hd",
		"system.primaryAbility",
		"system.description.value",
		"system.prerequisites",
		"system.requirements",
		"system.level",
		"system.school",
		"system.properties",
		"system.activation",
		"system.range",
		"flags.content-porter.classes"
	];
}));

// character-builder/scripts/questions.mjs
/** The questions to show, in order: the chosen sets, then the GM's own. [{ key, text, set }] */
function builderQuestions() {
	const chosen = [...setting("questionSets") ?? []];
	const out = [];
	for (const id of Object.keys(QUESTION_SETS)) if (chosen.includes(id)) for (const q of QUESTION_SETS[id].questions) out.push({
		key: q,
		text: q,
		set: QUESTION_SETS[id].label
	});
	String(setting("questionnaire") ?? "").split("|").map((q) => q.trim()).filter(Boolean).forEach((q, i) => out.push({
		key: q,
		text: q,
		set: "From your GM",
		legacy: String(i)
	}));
	return out;
}
/** An answer, read by question text (or, for the GM's own questions, by the position older builds used). */
function answerFor(answers, q) {
	return answers?.[q.key] ?? (q.legacy !== undefined ? answers?.[q.legacy] : undefined) ?? "";
}
var QUESTION_SETS, setting;
var init_questions = __esmMin((() => {
	init_util();
	QUESTION_SETS = {
		general: {
			label: "General (any campaign)",
			questions: [
				"Where did you grow up, and what was it like?",
				"Who raised you, and are they still alive?",
				"What do you want most, and what happens if you never get it?",
				"What is one thing you would never do, whatever it cost?",
				"Who do you owe a debt, and who owes you one?",
				"What mistake do you still regret?",
				"Why do you adventure instead of living a quieter life?",
				"Who is the most important person in your life right now?",
				"What do you carry that matters far more than its price?",
				"What do you do when you're afraid?",
				"What makes you laugh?",
				"How do you know one of the other characters, or why do you trust them?",
				"What secret do you know that the others don't?"
			]
		},
		wow: {
			label: "World of Warcraft",
			questions: [
				"Which faction do you call home: do you believe in it, or do you just belong to it?",
				"Where were you during the last war, and what did it cost you?",
				"What do you really think of the other faction? Have you ever known one of them as a person?",
				"Which city, village or camp is home, and who is waiting for you there?",
				"Which power do you trust (the Light, the Earth Mother, the elements, the loa, the arcane), and which one frightens you?",
				"Which hero or leader of Azeroth do you admire, and whom do you blame for the world's troubles?",
				"What have you heard about the blight, and has it touched anyone you know?",
				"What would make you defy your Warchief or your king?",
				"Which race or people outside your own do you get along with best, and why?",
				"What old wound, enemy or curse from Azeroth's history still follows your family?"
			]
		}
	};
	setting = (key) => {
		try {
			return game.settings.get(MODULE_ID, key);
		} catch {
			return null;
		}
	};
}));

// character-builder/scripts/books.mjs
/** Rule sets a character of `charRules` may use for one content type. */
function rulesAllowed(type, entryRules, charRules) {
	if (entryRules === charRules) return true;
	const cross = game.settings.get("character-builder", "crossRules") ?? {};
	return !!cross[type];
}
/** Book key for an Item, Actor or Journal compendium. */
function bookOfPack(pack) {
	const id = pack.collection;
	const m = id.match(/^(?:world|owned-books)\.owned-([a-z0-9]+)-(items|monsters|journals)$/);
	if (m) return m[1].toUpperCase();
	if (id.startsWith("dnd5e.")) return /24$/.test(id) ? "SRD 5.2" : "SRD 5.1";
	if (id.startsWith("world.porter-pilot-")) return null;
	return pack.metadata.packageName === "world" ? `World: ${pack.metadata.label}` : pack.metadata.packageName;
}
/** Every book with its packs, rule set and what it holds. */
async function bookCatalog() {
	const books = new Map();
	for (const pack of game.packs) {
		if (![
			"Item",
			"Actor",
			"JournalEntry"
		].includes(pack.documentName) || shadowed(pack) || notABook(pack)) continue;
		const key = bookOfPack(pack);
		if (!key || pack.collection === "world.cb-custom-origins") continue;
		const b = books.get(key) ?? books.set(key, {
			key,
			title: key,
			packs: [],
			counts: {},
			rules: {
				2014: 0,
				2024: 0
			}
		}).get(key);
		b.packs.push(pack.collection);
		if (/^(world|owned-books)\.owned-/.test(pack.collection)) b.title = pack.metadata.label.replace(/:\s*(Items|Monsters|Journals)$/i, "");
		else if (key.startsWith("SRD")) b.title = key === "SRD 5.2" ? "System Reference Document 5.2 (2024)" : "System Reference Document 5.1 (2014)";
		if (pack.documentName === "Actor") {
			b.counts.monsters = (b.counts.monsters ?? 0) + (await pack.getIndex()).size;
			continue;
		}
		if (pack.documentName === "JournalEntry") {
			b.counts.chapters = (b.counts.chapters ?? 0) + (await pack.getIndex()).size;
			continue;
		}
		let index;
		try {
			index = await pack.getIndex({ fields: ["system.source", "system.type"] });
		} catch {
			index = await pack.getIndex();
		}
		for (const e of index) {
			if (e.type === "feat" && e.system?.type?.value !== "feat") continue;
			const label = TYPE_LABEL[e.type] ?? (ITEM_KINDS.has(e.type) ? "items" : null);
			if (label) b.counts[label] = (b.counts[label] ?? 0) + 1;
			const r = e.system?.source?.rules || (key === "SRD 5.2" ? "2024" : key === "SRD 5.1" ? "2014" : "");
			if (r) b.rules[r] = (b.rules[r] ?? 0) + 1;
		}
	}
	const disabled = new Set(game.settings.get("character-builder", "disabledPacks") ?? []);
	return [...books.values()].filter((b) => Object.keys(b.counts).length).map((b) => ({
		...b,
		ruleSet: b.rules[2024] > b.rules[2014] ? "2024" : b.rules[2014] ? "2014" : "other",
		enabled: b.packs.some((p) => !disabled.has(p))
	})).sort((a, b) => a.ruleSet.localeCompare(b.ruleSet) || a.title.localeCompare(b.title));
}
/** Short summary of what a book holds, e.g. "4 classes · 120 spells". */
function countsLine(counts) {
	const order = [
		"classes",
		"subclasses",
		"species",
		"backgrounds",
		"feats",
		"spells",
		"items",
		"monsters",
		"chapters"
	];
	return order.filter((k) => counts[k]).map((k) => `${counts[k]} ${k}`).join(" · ");
}
var CROSS_TYPES, TYPE_LABEL, ITEM_KINDS, ApplicationV2$5, BooksWindow;
var init_books = __esmMin((() => {
	init_util();
	CROSS_TYPES = {
		subclass: "Subclasses",
		race: "Species",
		background: "Backgrounds",
		feat: "Feats",
		spell: "Spells"
	};
	TYPE_LABEL = {
		class: "classes",
		subclass: "subclasses",
		race: "species",
		background: "backgrounds",
		feat: "feats",
		spell: "spells"
	};
	ITEM_KINDS = new Set([
		"weapon",
		"equipment",
		"consumable",
		"tool",
		"loot",
		"container"
	]);
	({ApplicationV2: ApplicationV2$5} = foundry.applications.api);
	BooksWindow = class BooksWindow extends ApplicationV2$5 {
		static DEFAULT_OPTIONS = {
			id: "character-builder-books",
			classes: [
				"character-builder",
				"cui-app",
				"cb-books"
			],
			window: {
				title: "Books & Sources",
				icon: "fa-solid fa-book",
				resizable: true
			},
			position: {
				width: 860,
				height: 760
			}
		};
		static open() {
			return new BooksWindow().render({ force: true });
		}
		#bound = false;
		async _renderHTML() {
			const books = await bookCatalog();
			const gm = game.user.isGM;
			const cross = game.settings.get("character-builder", "crossRules") ?? {};
			const groups = [
				["2024", "2024 rules"],
				["2014", "2014 rules"],
				["other", "Other sources"]
			];
			const card = (b) => `<label class="cb-book-card ${b.enabled ? "on" : ""}">
        ${gm ? `<input type="checkbox" data-book="${esc(b.key)}" ${b.enabled ? "checked" : ""}>` : `<i class="fa-solid ${b.enabled ? "fa-circle-check" : "fa-circle-xmark"}"></i>`}
        <div class="cb-book-body"><div class="cb-card-head"><strong>${esc(b.title)}</strong><span class="cb-book">${esc(b.key)}</span></div>
          <div class="cb-dimtext">${esc(countsLine(b.counts)) || "Empty"}</div></div>
      </label>`;
			const sections = groups.map(([r, label]) => {
				const list = books.filter((b) => b.ruleSet === r);
				if (!list.length) return "";
				const on = list.filter((b) => b.enabled).length;
				return `<section class="cb-section"><h3>${label} <span class="cb-dimtext">${on} of ${list.length} on</span>
          ${gm ? `<span class="cb-spacer"></span><button type="button" class="cui-btn cb-btn cb-ghost" data-act="all" data-rules="${r}" data-on="1">All on</button>
          <button type="button" class="cui-btn cb-btn cb-ghost" data-act="all" data-rules="${r}" data-on="0">All off</button>` : ""}</h3>
        <div class="cb-book-grid">${list.map(card).join("")}</div></section>`;
			}).join("");
			const crossHtml = `<section class="cb-section"><h3>Mixing 2014 and 2024</h3>
      <p class="cb-hint">Each character uses one rule set. Ticked types are also offered from the other rule set's books, so a 2024 character can take
        an XGE spell or an older subclass. When both versions of something exist, the one matching the character's rules is used. Older species
        used by 2024 characters drop their ability score increases (backgrounds give them instead).</p>
      <div class="cb-chips">${Object.entries(CROSS_TYPES).map(([k, l]) => gm ? `<label class="cb-check cb-chip"><input type="checkbox" data-cross="${k}" ${cross[k] ? "checked" : ""}> ${l}</label>` : `<span class="cb-chip ${cross[k] ? "" : "cb-off"}">${l}: ${cross[k] ? "both rule sets" : "own rule set only"}</span>`).join("")}</div></section>`;
			const intro = gm ? `<p class="cb-hint">Turn books on or off for the character builder. Off books are hidden from every player's builder; characters already built keep what they have.</p>` : `<p class="cb-hint">The books your GM has turned on for this game.</p>`;
			return `<div class="cb-books-wrap"><main class="cb-main">${intro}${crossHtml}${sections}</main></div>`;
		}
		_replaceHTML(html, content) {
			const top = content.querySelector(".cb-main")?.scrollTop ?? 0;
			content.innerHTML = html;
			const m = content.querySelector(".cb-main");
			if (m) m.scrollTop = top;
			if (this.#bound || !game.user.isGM) return;
			this.#bound = true;
			content.addEventListener("change", (ev) => this.#onChange(ev));
			content.addEventListener("click", (ev) => this.#onClick(ev));
		}
		async #setBooks(keys, on) {
			const books = await bookCatalog();
			const disabled = new Set(game.settings.get("character-builder", "disabledPacks") ?? []);
			for (const b of books.filter((b) => keys.includes(b.key))) for (const p of b.packs) on ? disabled.delete(p) : disabled.add(p);
			await game.settings.set(MODULE_ID, "disabledPacks", [...disabled]);
			this.render();
		}
		async #onChange(ev) {
			const el = ev.target;
			if (el.dataset.book) return this.#setBooks([el.dataset.book], el.checked);
			if (el.dataset.cross) {
				const cross = {
					...game.settings.get("character-builder", "crossRules") ?? {},
					[el.dataset.cross]: el.checked
				};
				await game.settings.set(MODULE_ID, "crossRules", cross);
			}
		}
		async #onClick(ev) {
			const el = ev.target.closest("[data-act=all]");
			if (!el) return;
			const books = (await bookCatalog()).filter((b) => b.ruleSet === el.dataset.rules).map((b) => b.key);
			return this.#setBooks(books, el.dataset.on === "1");
		}
	};
}));

// character-builder/scripts/content.mjs
function clearContent() {
	cache$2 = null;
}
/** Every Item compendium's index, read once (one load shared by everything that asks while it runs). */
function contentIndex() {
	cache$2 ??= buildIndex().catch((err) => {
		cache$2 = null;
		throw err;
	});
	return cache$2;
}
async function buildIndex() {
	const disabled = new Set(setting$1("disabledPacks") ?? []);
	const entries = [];
	const packs = game.packs.filter((pack) => pack.documentName === "Item" && !disabled.has(pack.collection) && !shadowed(pack) && !notABook(pack) && !pack.collection.startsWith("world.porter-pilot-") && (pack.visible || game.user.isGM));
	const indexes = await Promise.all(packs.map((pack) => pack.getIndex({ fields: ITEM_INDEX_FIELDS })));
	for (const [n, pack] of packs.entries()) {
		const index = indexes[n];
		for (const e of index) {
			if (![
				"class",
				"subclass",
				"race",
				"background",
				"feat"
			].includes(e.type)) continue;
			entries.push({
				...e,
				uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`,
				pack: pack.collection,
				packLabel: pack.metadata.label,
				rules: e.system?.source?.rules || inferRules(e, pack),
				book: e.system?.source?.book || bookFromPack(pack)
			});
		}
	}
	return entries;
}
function inferRules(entry, pack) {
	const id = pack.collection;
	if (/24$|2024|\.(classes|races|backgrounds|subclasses|classfeatures)$/.test(id)) return id.includes("24") ? "2024" : "2014";
	return "2014";
}
function bookFromPack(pack) {
	const id = pack.collection;
	if (id.startsWith("dnd5e.")) return id.includes("24") ? "SRD 5.2" : "SRD 5.1";
	return pack.metadata.label;
}
/** Entries of a type for one rule set, de-duplicated by identifier with the GM's preferred source first. */
async function options(type, rules, { classIdentifier } = {}) {
	const all = await contentIndex();
	let list = all.filter((e) => e.type === type && rulesAllowed(type, e.rules, rules));
	if (classIdentifier) list = list.filter((e) => e.system?.classIdentifier === classIdentifier);
	const byId = new Map();
	for (const e of list) {
		const id = e.system?.identifier || e.name.slugify();
		(byId.get(id) ?? byId.set(id, []).get(id)).push(e);
	}
	const order = setting$1("sourceOrder") ?? [];
	const rank = (e) => {
		const i = order.indexOf(e.pack);
		return i !== -1 ? i : 1e3;
	};
	const out = [];
	for (let group of byId.values()) {
		const same = group.filter((e) => e.rules === rules);
		if (same.length) group = same;
		const owned = group.filter((e) => !e.pack.startsWith("dnd5e."));
		const keep = owned.length ? owned : group;
		const seen = new Map();
		for (const e of keep.sort((a, b) => rank(a) - rank(b))) if (!seen.has(e.book)) seen.set(e.book, e);
		out.push(...seen.values());
	}
	return out.sort((a, b) => a.name.localeCompare(b.name) || String(a.book).localeCompare(String(b.book)));
}
/** General feats a 2024 ASI may swap for (category general, rule set matches). */
async function generalFeats(rules) {
	return (await options("feat", rules)).filter((e) => e.system?.type?.value === "feat" && (e.rules === "2014" || ["general", ""].includes(e.system?.type?.subtype ?? "")));
}
/** Every feat of a rule set (origin, general, fighting style, epic boon…), for GM grants. */
async function allFeats(rules) {
	return (await options("feat", rules)).filter((e) => e.system?.type?.value === "feat");
}
function rulesOfDoc(doc) {
	return doc?.system?.source?.rules || (doc?.pack?.includes("24") ? "2024" : "2014");
}
var FIELDS, cache$2;
var init_content = __esmMin((() => {
	init_util();
	init_books();
	FIELDS = ITEM_INDEX_FIELDS;
	cache$2 = null;
	Hooks.on("updateCompendium", () => clearContent());
	Hooks.on("createItem", (item) => {
		if (item.pack) clearContent();
	});
}));

// character-builder/scripts/origins.mjs
function backgroundData(rules) {
	const is24 = rules === "2024";
	const id = is24 ? "cbCustomBg2024xx" : "cbCustomBg2014xx";
	const adv = (n, data) => ({
		_id: `${id.slice(0, 12)}${n}`,
		value: {},
		hint: "",
		...data
	});
	const advancement = [];
	if (is24) advancement.push(adv("0001", {
		type: "AbilityScoreImprovement",
		level: 0,
		title: "Background Ability Score Improvement",
		hint: "Increase one score by 2 and another by 1, or three scores by 1.",
		configuration: {
			points: 3,
			cap: 2,
			fixed: Object.fromEntries(ABILS.map((a) => [a, 0])),
			locked: []
		}
	}));
	advancement.push(adv("0002", {
		type: "Trait",
		level: 0,
		title: "Skill Proficiencies",
		configuration: {
			mode: "default",
			allowReplacements: false,
			grants: [],
			choices: [{
				count: 2,
				pool: ["skills:*"]
			}]
		},
		value: { chosen: [] }
	}));
	advancement.push(adv("0003", {
		type: "Trait",
		level: 0,
		title: is24 ? "Tool Proficiency" : "Tools or Languages",
		configuration: {
			mode: "default",
			allowReplacements: false,
			grants: [],
			choices: [{
				count: is24 ? 1 : 2,
				pool: is24 ? ["tool:*"] : ["tool:*", "languages:*"]
			}]
		},
		value: { chosen: [] }
	}));
	if (is24) advancement.push(adv("0004", {
		type: "ItemChoice",
		level: 0,
		title: "Origin Feat",
		value: {
			added: {},
			replaced: {}
		},
		configuration: {
			choices: { 0: {
				count: 1,
				replacement: false
			} },
			allowDrops: true,
			type: "feat",
			pool: [],
			sorting: "a",
			spell: null,
			restriction: {
				type: "feat",
				subtype: "origin",
				level: "",
				list: [],
				school: []
			}
		}
	}));
	const text = is24 ? `<p>A background you write yourself, with your GM. Name it, then choose:</p><ul><li>Ability scores: +2 to one and +1 to another, or +1 to three.</li><li>Two skill proficiencies.</li><li>One tool proficiency.</li><li>One origin feat.</li><li>Equipment: 50 GP to spend.</li></ul>` : `<p>A background you write yourself, with your GM (Player's Handbook, "Customizing a Background"). Name it, then choose:</p><ul><li>Two skill proficiencies.</li><li>Two tool or language proficiencies, in any mix.</li><li>A feature from any background, agreed with your GM.</li><li>Equipment: 10 GP, or a package agreed with your GM.</li></ul>`;
	return {
		_id: id,
		name: "Custom Background",
		type: "background",
		img: `modules/${MODULE_ID}/assets/custom-background.png`,
		system: {
			identifier: `custom-background-${rules}`,
			description: { value: text },
			source: {
				rules,
				book: "Custom",
				custom: ""
			},
			advancement,
			startingEquipment: [],
			wealth: is24 ? "50" : "10"
		},
		flags: { [MODULE_ID]: { custom: true } }
	};
}
/**
* A build-your-own species, on the pattern of Tasha's Custom Lineage: size, a feat, and darkvision or a skill. The 2014
* one adds +2 to an ability; 2024 characters get their increases from the background, and an origin feat here.
* Returns the two features it offers first, then the species.
*/
function speciesData(rules) {
	const is24 = rules === "2024";
	const uuid = (id) => `Compendium.${CUSTOM_PACK}.Item.${id}`;
	const speciesId = `cbCustomSp${rules}xx`;
	const visionId = `cbCustomDv${rules}xx`;
	const skillId = `cbCustomSk${rules}xx`;
	const adv = (id, n, data) => ({
		_id: `${id.slice(0, 12)}${n}`,
		level: 0,
		value: {},
		hint: "",
		...data
	});
	const source = {
		rules,
		book: "Custom",
		custom: ""
	};
	const flags = { [MODULE_ID]: { custom: true } };
	const feature = (_id, name, img, text, extra = {}) => ({
		_id,
		name,
		type: "feat",
		img,
		flags,
		system: {
			identifier: name.slugify(),
			description: { value: text },
			source,
			type: {
				value: "race",
				subtype: ""
			},
			advancement: extra.advancement ?? []
		},
		...extra.effects ? { effects: extra.effects } : {}
	});
	const vision = feature(visionId, "Darkvision", "icons/magic/perception/eye-ringed-green.webp", "<p>You have darkvision with a range of 60 feet.</p>", { effects: [{
		name: "Darkvision",
		img: "icons/magic/perception/eye-ringed-green.webp",
		transfer: true,
		disabled: false,
		system: { changes: [{
			key: "system.attributes.senses.ranges.darkvision",
			type: "upgrade",
			value: "60",
			priority: 20
		}] }
	}] });
	const skill = feature(skillId, "Skilled Heritage", "icons/skills/trades/academics-study-reading-book.webp", "<p>You are proficient in one skill of your choice.</p>", { advancement: [adv(skillId, "0001", {
		type: "Trait",
		title: "Skill Proficiency",
		value: { chosen: [] },
		configuration: {
			mode: "default",
			allowReplacements: false,
			grants: [],
			choices: [{
				count: 1,
				pool: ["skills:*"]
			}]
		}
	})] });
	const choice = (n, title, hint, pool, restriction) => adv(speciesId, n, {
		type: "ItemChoice",
		title,
		hint,
		value: {
			added: {},
			replaced: {}
		},
		configuration: {
			choices: { 0: {
				count: 1,
				replacement: false
			} },
			allowDrops: !pool.length,
			type: "feat",
			pool: pool.map((id) => ({ uuid: uuid(id) })),
			sorting: "a",
			spell: null,
			restriction: {
				level: "",
				list: [],
				school: [],
				...restriction
			}
		}
	});
	const advancement = [adv(speciesId, "0001", {
		type: "Size",
		title: "Size",
		configuration: { sizes: ["sm", "med"] },
		value: { size: "" }
	})];
	if (!is24) advancement.push(adv(speciesId, "0002", {
		type: "AbilityScoreImprovement",
		title: "Ability Score Increase",
		hint: "Increase one score by 2 (or, if your GM agrees, two scores by 1).",
		configuration: {
			points: 2,
			cap: 2,
			fixed: Object.fromEntries(ABILS.map((a) => [a, 0])),
			locked: []
		}
	}));
	advancement.push(choice("0003", "Darkvision or a Skill", "", [visionId, skillId], {
		type: "race",
		subtype: ""
	}));
	advancement.push(choice("0004", is24 ? "Origin Feat" : "Feat", is24 ? "" : "Any feat whose prerequisites you meet.", [], {
		type: "feat",
		subtype: is24 ? "origin" : ""
	}));
	const text = `<p>A species you write yourself, with your GM. Name it, then choose:</p><ul><li>Size: Small or Medium.</li>${is24 ? "" : "<li>Ability scores: +2 to one.</li>"}<li>Darkvision (60 feet) or one skill proficiency.</li><li>One ${is24 ? "origin " : ""}feat${is24 ? "" : " whose prerequisites you meet"}.</li></ul><p>You are a humanoid with a walking speed of 30 feet.</p>`;
	const species = {
		_id: speciesId,
		name: "Custom Species",
		type: "race",
		img: "icons/environment/people/commoner.webp",
		flags,
		system: {
			identifier: "custom-species",
			description: { value: text },
			source,
			advancement,
			movement: {
				speeds: { walk: "30" },
				units: "ft"
			},
			type: {
				value: "humanoid",
				subtype: "",
				custom: ""
			}
		}
	};
	return [
		vision,
		skill,
		species
	];
}
/** Create or refresh the custom origins compendium (GM only). */
async function ensureCustomOrigins() {
	if (!game.user.isGM) return;
	let pack = game.packs.get(CUSTOM_PACK);
	if (!pack) pack = await foundry.documents.collections.CompendiumCollection.createCompendium({
		type: "Item",
		label: "Custom Origins",
		name: "cb-custom-origins",
		package: "world"
	});
	const locked = pack.locked;
	if (locked) await pack.configure({ locked: false });
	for (const rules of ["2024", "2014"]) {
		for (const data of [backgroundData(rules), ...speciesData(rules)]) {
			const existing = await pack.getDocument(data._id);
			const { effects, ...refresh } = data;
			if (existing) await existing.update(refresh, {
				recursive: false,
				diff: false
			});
			else await Item.create(data, {
				pack: pack.collection,
				keepId: true
			});
		}
	}
	if (locked) await pack.configure({ locked: true });
}
function isCustom(entry) {
	return entry?.pack === "world.cb-custom-origins" || !!entry?.flags?.["character-builder"]?.custom;
}
var CUSTOM_PACK, ABILS;
var init_origins = __esmMin((() => {
	init_util();
	CUSTOM_PACK = "world.cb-custom-origins";
	ABILS = [
		"str",
		"dex",
		"con",
		"int",
		"wis",
		"cha"
	];
}));

// character-builder/scripts/species-window.mjs
init_questions();
init_util();
init_content();
init_origins();
const { ApplicationV2: ApplicationV2$4 } = foundry.applications.api;
/** Every species name in the active books: [{ key, name, books: ["PHB 2024", ...], rules: ["2024"], img }], sorted. */
async function speciesCatalog() {
	const by = new Map();
	for (const e of await contentIndex()) {
		if (e.type !== "race" || isCustom(e)) continue;
		const key = e.name.trim().toLowerCase();
		const s = by.get(key) ?? by.set(key, {
			key,
			name: e.name.trim(),
			books: new Set(),
			rules: new Set(),
			img: e.img
		}).get(key);
		s.books.add(e.book);
		s.rules.add(e.rules);
	}
	return [...by.values()].map((s) => ({
		...s,
		books: [...s.books].sort(),
		rules: [...s.rules].sort()
	})).sort((a, b) => a.name.localeCompare(b.name));
}
const excludedSpecies = () => new Set((game.settings.get("character-builder", "excludedSpecies") ?? []).map((n) => String(n).toLowerCase()));
/**
* Before 0.1.2 the GM typed the allowed species ("Orc, Tauren"; each name matched species starting with it). Turn that
* into the exclusions once, then clear it. Lead GM only.
*/
async function migrateAllowedSpecies() {
	if (!game.user.isGM || game.users.activeGM?.id !== game.user.id) return;
	const typed = String(game.settings.get("character-builder", "allowedSpecies") ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
	if (!typed.length) return;
	const all = await speciesCatalog();
	const out = all.filter((s) => !typed.some((a) => s.key.startsWith(a))).map((s) => s.key);
	await game.settings.set(MODULE_ID, "excludedSpecies", [...new Set([...excludedSpecies(), ...out])]);
	await game.settings.set(MODULE_ID, "allowedSpecies", "");
	ui.notifications.info(`Character Builder: your allowed species list is now ${out.length} excluded species (Module Settings → Species).`);
}
var SpeciesWindow = class SpeciesWindow extends ApplicationV2$4 {
	static DEFAULT_OPTIONS = {
		id: "character-builder-species",
		classes: [
			"character-builder",
			"cui-app",
			"cb-books",
			"cb-species-window"
		],
		window: {
			title: "Playable Species",
			icon: "fa-solid fa-person",
			resizable: true
		},
		position: {
			width: 760,
			height: 720
		}
	};
	static open() {
		return new SpeciesWindow().render({ force: true });
	}
	filter = "";
	#bound = false;
	async _renderHTML() {
		const list = await speciesCatalog();
		const out = excludedSpecies();
		const allowed = list.filter((s) => !out.has(s.key)).length;
		const card = (s) => `<label class="cb-book-card cb-species-card ${out.has(s.key) ? "" : "on"}" data-name="${esc(s.key)}">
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
		if (m) m.scrollTop = top;
		this.#applyFilter(content);
		if (this.#bound) return;
		this.#bound = true;
		content.addEventListener("input", (ev) => {
			if (!ev.target.matches("[data-filter]")) return;
			this.filter = ev.target.value;
			this.#applyFilter(content);
		});
		content.addEventListener("change", async (ev) => {
			const key = ev.target.dataset.species;
			if (!key) return;
			const out = excludedSpecies();
			ev.target.checked ? out.delete(key) : out.add(key);
			await game.settings.set(MODULE_ID, "excludedSpecies", [...out]);
			this.render();
		});
		content.addEventListener("click", async (ev) => {
			const b = ev.target.closest("[data-all]");
			if (!b) return;
			const shown = [...content.querySelectorAll(".cb-species-card:not([hidden])")].map((c) => c.dataset.name);
			const out = excludedSpecies();
			for (const k of shown) b.dataset.all === "1" ? out.delete(k) : out.add(k);
			await game.settings.set(MODULE_ID, "excludedSpecies", [...out]);
			this.render();
		});
	}
	#applyFilter(content) {
		const f = this.filter.trim().toLowerCase();
		for (const c of content.querySelectorAll(".cb-species-card")) c.hidden = !!f && !c.dataset.name.includes(f);
	}
};

// character-builder/scripts/languages.mjs
/** Standard languages as trait choice options ({ value: "languages:dwarvish", label }). */
function standardLanguages() {
	const std = CONFIG.DND5E.languages?.standard;
	const kids = std?.children ?? {};
	return Object.entries(kids).map(([k, v]) => ({
		value: `languages:${k}`,
		label: typeof v === "string" ? v : v?.label ?? k
	})).sort((a, b) => a.label.localeCompare(b.label));
}
/** The languages step for a previewed 2024 character, or null (2014 builds take languages from race and background). */
function originLanguageChoice(actor, draft) {
	if (draft?.rules !== "2024" || !actor) return null;
	const known = new Set(actor.system?.traits?.languages?.value ?? []);
	const options = standardLanguages().filter((o) => o.value !== "languages:common" && !known.has(o.value.slice(10)));
	const allowed = new Set(options.map((o) => o.value));
	const picked = (draft.choices?.["origin|languages"] ?? []).filter((v) => allowed.has(v)).slice(0, 2);
	return {
		key: LANG_KEY,
		tab: "species",
		level: 0,
		kind: "trait",
		type: "Trait",
		count: 2,
		picked,
		options,
		title: "Languages",
		itemName: "Character origin",
		hint: "Every character knows Common and two standard languages of your choice.",
		grants: [{
			value: "languages:common",
			label: "Common"
		}]
	};
}
/** Language keys the step adds: Common plus the picks. */
function originLanguageKeys(draft) {
	if (draft?.rules !== "2024") return [];
	return ["common", ...(draft.choices?.["origin|languages"] ?? []).map((v) => String(v).split(":").pop())];
}
/** Add them to a preview actor (in memory) or a real actor (saved). */
async function addOriginLanguages(actor, draft, { preview = false } = {}) {
	const add = originLanguageKeys(draft);
	if (!actor || !add.length) return;
	const cur = [...actor.system?.traits?.languages?.value ?? []];
	const next = [...new Set([...cur, ...add])];
	if (next.length === cur.length) return;
	if (preview) {
		actor.updateSource({ "system.traits.languages.value": next });
		actor.reset?.();
	} else await actor.update({ "system.traits.languages.value": next });
}
var LANG_KEY;
var init_languages = __esmMin((() => {
	LANG_KEY = "origin|languages";
}));

// character-builder/scripts/engine.mjs
var engine_exports = /* @__PURE__ */ __exportAll({
	DRAGONS: () => DRAGONS,
	apply: () => apply,
	applyLevelUp: () => applyLevelUp,
	applyRetrain: () => applyRetrain,
	choiceKey: () => choiceKey,
	clearDocCache: () => clearDocCache,
	isManaged: () => isManaged,
	loadItem: () => loadItem,
	preview: () => preview,
	previewLevelUp: () => previewLevelUp,
	syncAncestry: () => syncAncestry,
	writeOpenChoices: () => writeOpenChoices
});
async function loadItem(uuid) {
	if (!uuid) return null;
	if (!docCache.has(uuid)) docCache.set(uuid, fromUuid(uuid));
	return docCache.get(uuid);
}
function clearDocCache() {
	docCache.clear();
	traitCache.clear();
}
function traitCached(adv, method, args, keyArgs = args) {
	const T = dnd5e.documents.Trait;
	const src = adv.actor?._source ?? {};
	const actorTraits = Object.keys(CONFIG.DND5E.traits).map((t) => foundry.utils.getProperty(src, T.actorKeyPath(t)) ?? null);
	const key = JSON.stringify([
		method,
		keyArgs,
		adv.configuration,
		[...adv.value?.chosen ?? []].sort(),
		actorTraits
	]);
	let hit = traitCache.get(key);
	if (!hit) {
		hit = adv[method](...args);
		hit.catch(() => traitCache.delete(key));
		if (traitCache.size >= TRAIT_CACHE_MAX) traitCache.delete(traitCache.keys().next().value);
		traitCache.set(key, hit);
	}
	return hit;
}
async function itemData(uuid, changes = {}) {
	const doc = await loadItem(uuid);
	if (!doc) throw new Error(`Missing item ${uuid}`);
	const data = doc.toObject();
	delete data._id;
	data._stats = {
		...data._stats ?? {},
		compendiumSource: uuid
	};
	foundry.utils.setProperty(data, "flags.dnd5e.sourceId", uuid);
	foundry.utils.setProperty(data, `flags.${MODULE_ID}.managed`, true);
	return foundry.utils.mergeObject(data, changes);
}
/**
* Adjust an origin before it runs, per the GM's options:
*  - a species from the other rule set drops its ability score increases (2024 characters get theirs from the background);
*  - flexible increases: background (2024) and species (2014) increases may go to any abilities, same total.
*/
function adjustOrigin(data, draft, ctx) {
	if (!["race", "background"].includes(data.type)) return data;
	const rules = data.system?.source?.rules || draft.rules;
	const advs = Object.entries(data.system?.advancement ?? {});
	for (const [id, a] of advs) {
		if (a.type !== "AbilityScoreImprovement") continue;
		if (data.type === "race" && rules !== draft.rules) {
			delete data.system.advancement[id];
			continue;
		}
		if (!ctx.flexibleAsi) continue;
		const c = a.configuration ?? {};
		const fixed = Object.values(c.fixed ?? {}).filter((v) => v);
		const points = (c.points ?? 0) + fixed.reduce((s, v) => s + v, 0);
		if (!points) continue;
		a.configuration = {
			...c,
			points,
			cap: Math.max(c.cap ?? 1, ...fixed, 1),
			fixed: Object.fromEntries(Object.keys(c.fixed ?? {}).map((k) => [k, 0])),
			locked: []
		};
	}
	if (Array.isArray(data.system?.advancement)) data.system.advancement = data.system.advancement.filter(Boolean);
	return data;
}
/** Stable key for one advancement at one level on one source item. */
function choiceKey(flow) {
	const item = flow.item;
	const src = item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? item.name;
	return `${src}|${flow.advancement.id}|${flow.level}`;
}
function tabFor(item) {
	if (item.type === "race") return "species";
	if (item.type === "background") return "background";
	if (item.type === "class" || item.type === "subclass") return "class";
	const origin = item.flags?.dnd5e?.advancementRoot ?? item.flags?.dnd5e?.advancementOrigin ?? "";
	const parent = item.actor?.items.get(origin.split(".")[0]);
	if (parent && parent !== item) return tabFor(parent);
	return "class";
}
/**
* Build the data one step should apply, and describe the decision it represents.
* Returns { data, choice } where choice is null for steps that need no player input.
*/
async function resolveStep(flow, draft, ctx) {
	const adv = flow.advancement;
	const level = flow.level;
	const key = choiceKey(flow);
	let picked = draft.choices?.[key];
	let classIdentifier = flow.item.type === "class" ? flow.item.identifier : flow.item.type === "subclass" ? flow.item.system.classIdentifier : null;
	let shownLevel = level;
	const tab = tabFor(flow.item);
	if (![
		"class",
		"subclass",
		"race",
		"background"
	].includes(flow.item.type) && tab === "class" && ctx.currentClass) {
		if (!level) shownLevel = ctx.currentClass.level;
		classIdentifier ??= ctx.currentClass.identifier;
	}
	const base = {
		key,
		tab,
		level: shownLevel,
		itemName: flow.item.name,
		itemType: flow.item.type,
		classIdentifier,
		itemUuid: flow.item._stats?.compendiumSource ?? null,
		title: adv.title || adv.constructor.metadata?.title || adv.constructor.typeName,
		type: adv.constructor.typeName,
		hint: adv.hint || ""
	};
	switch (adv.constructor.typeName) {
		case "HitPoints": {
			const isFirst = level === 1 && flow.item.isOriginalClass;
			const method = draft.hp?.method ?? "avg";
			let value = "avg";
			const fixed = draft.hp?.fixed?.[`${flow.item.identifier}-${level}`];
			if (isFirst) value = "max";
			else if (Number.isFinite(fixed)) value = fixed;
			else if (method === "max") value = adv.hitDieValue;
			else if (method === "roll" || method === "rollhalf") value = draft.hp?.rolls?.[`${flow.item.identifier}-${level}`] ?? "avg";
			return {
				data: { [level]: value },
				choice: null,
				info: {
					kind: "hp",
					level,
					value,
					die: adv.hitDieValue,
					classIdentifier: flow.item.identifier
				}
			};
		}
		case "ScaleValue": return {
			data: {},
			choice: null
		};
		case "Size": {
			const sizes = Array.from(adv.configuration.sizes ?? []);
			const size = sizes.includes(picked) ? picked : sizes[0] ?? "med";
			const choice = sizes.length > 1 ? {
				...base,
				kind: "size",
				count: 1,
				picked: picked ? [picked] : [],
				options: sizes.map((s) => ({
					value: s,
					label: CONFIG.DND5E.actorSizes[s]?.label ?? s
				}))
			} : null;
			return {
				data: { size },
				choice
			};
		}
		case "Trait": {
			const auto = await traitCached(adv, "automaticApplicationValue", [level, { initial: true }]);
			const chosen = new Set(auto?.chosen ?? []);
			const choiceCount = (adv.configuration.choices ?? []).reduce((n, c) => n + (c.count ?? 0), 0);
			if (!choiceCount) return {
				data: { chosen: [...chosen] },
				choice: null
			};
			const avail = await traitCached(adv, "availableChoices", [new Set(chosen)], [[...chosen].sort()]);
			if (!avail) return {
				data: { chosen: [...chosen] },
				choice: null
			};
			let options = flattenChoices(avail.choices);
			const dragon = flow.item.type === "race" && options.length && options.every((o) => o.value.startsWith("dr:")) ? pickedDragon(draft) : null;
			if (dragon && options.some((o) => o.value === `dr:${dragon.type}`)) {
				options = options.filter((o) => o.value === `dr:${dragon.type}`);
				picked = [`dr:${dragon.type}`];
				base.hint = `Set by your dragon (${dragon.name}).`;
			}
			const count = Math.min(choiceCount, options.length);
			if (!options.length || adv.configuration.choices.length === 1 && options.length <= choiceCount && !dragon) {
				options.forEach((o) => chosen.add(o.value));
				return {
					data: { chosen: [...chosen] },
					choice: null
				};
			}
			const allowed = new Set(options.map((o) => o.value));
			const picks = (picked ?? []).filter((v) => allowed.has(v)).slice(0, count);
			picks.forEach((p) => chosen.add(p));
			return {
				data: { chosen: [...chosen] },
				choice: {
					...base,
					kind: "trait",
					mode: adv.configuration.mode,
					count,
					picked: picks,
					options,
					grants: [...auto?.chosen ?? []].map((k) => ({
						value: k,
						label: dnd5e.documents.Trait.keyLabel(k) ?? k
					}))
				}
			};
		}
		case "ItemGrant": {
			const items = adv.configuration.items ?? [];
			const selected = items.filter((i) => !adv.configuration.optional || !i.optional).map((i) => i.uuid);
			const abilities = Array.from(adv.configuration.spell?.ability ?? []);
			const abilityKey = `${key.split("|")[0]}|spell-ability`;
			const abilityPick = draft.choices?.[abilityKey] ?? picked;
			const ability = abilities.includes(abilityPick) ? abilityPick : abilities[0];
			const swappable = ctx.swapOriginSpells && ["species", "background"].includes(base.tab);
			const swapFor = (u) => swappable ? draft.swaps?.[`${key}|${u}`] : null;
			const finalSelected = selected.map((u) => swapFor(u) || u);
			const docs = await Promise.all(items.map((i) => loadItem(swapFor(i.uuid) || i.uuid)));
			const originals = await Promise.all(items.map((i) => loadItem(i.uuid)));
			const grantInfo = {
				kind: "grant",
				key,
				tab: base.tab,
				level: base.level,
				title: base.title,
				itemName: base.itemName,
				classIdentifier,
				items: docs.map((d, n) => d && {
					uuid: d.uuid,
					name: d.name,
					img: d.img,
					type: d.type,
					...swappable && d.type === "spell" ? {
						swapKey: `${key}|${items[n].uuid}`,
						original: originals[n]?.name,
						originalUuid: items[n].uuid,
						swapped: !!swapFor(items[n].uuid),
						spellLevel: originals[n]?.system?.level ?? 0
					} : {}
				}).filter(Boolean)
			};
			const choice = abilities.length > 1 && !ctx.choices.has(abilityKey) ? {
				...base,
				key: abilityKey,
				kind: "ability",
				count: 1,
				picked: abilities.includes(abilityPick) ? [abilityPick] : [],
				title: `${base.title}: spellcasting ability`,
				options: abilities.map((a) => ({
					value: a,
					label: CONFIG.DND5E.abilities[a]?.label ?? a
				})),
				items: grantInfo.items
			} : null;
			return {
				data: {
					selected: finalSelected,
					ability
				},
				choice,
				info: grantInfo
			};
		}
		case "ItemChoice": {
			const cfg = adv.configuration;
			const count = cfg.choices?.[level]?.count ?? 0;
			if (!count) return {
				data: { selected: [] },
				choice: null
			};
			const pool = (cfg.pool ?? []).map((p) => p.uuid);
			const taken = new Set(Object.entries(adv.value?.added ?? {}).filter(([l]) => Number(l) !== level).flatMap(([, v]) => Object.values(v)));
			let options;
			if (!pool.length && cfg.type === "spell" && ctx.spellIndex) {
				const r = cfg.restriction ?? {};
				const lists = [...r.list ?? []].map((x) => x.split(":").pop());
				const slotMax = () => {
					const cls = classIdentifier ? adv.actor?.classes?.[classIdentifier] : null;
					const prog = cls?.spellcasting?.progression ?? cls?.system?.spellcasting?.progression;
					const L = level || cls?.system?.levels || 1;
					const byProg = {
						full: Math.min(9, Math.ceil(L / 2)),
						pact: Math.min(5, Math.ceil(L / 2)),
						half: L >= 17 ? 5 : L >= 13 ? 4 : L >= 9 ? 3 : L >= 5 ? 2 : 1,
						third: L >= 19 ? 4 : L >= 13 ? 3 : L >= 7 ? 2 : 1
					}[prog];
					if (byProg) return byProg;
					const sp = adv.actor?.system?.spells ?? {};
					let m = 0;
					for (let i = 1; i <= 9; i++) if ((sp[`spell${i}`]?.max ?? 0) > 0) m = i;
					return Math.max(m, (sp.pact?.max ?? 0) > 0 ? sp.pact.level : 0, 1);
				};
				const rl = String(r.level ?? "");
				const range = rl === "" ? null : rl === "available" ? [1, slotMax()] : rl.includes("-") ? rl.split("-").map(Number) : [Number(rl), Number(rl)];
				const schools = new Set(r.school ?? []);
				const known = new Set((adv.actor?.items ?? []).filter((i) => i.type === "spell").map((i) => i.name));
				options = (await ctx.spellIndex()).filter((sp) => (!range || sp.level >= range[0] && sp.level <= range[1]) && (!lists.length || lists.some((l) => sp.classes.has(l))) && (!schools.size || schools.has(sp.school)) && ctx.rulesOkEntry(sp) && !taken.has(sp.uuid) && !known.has(sp.name)).map((sp) => ({
					value: sp.uuid,
					label: sp.name,
					img: sp.img,
					uuid: sp.uuid,
					book: sp.book,
					spell: true,
					meta: [
						sp.level ? `Level ${sp.level}` : "Cantrip",
						CONFIG.DND5E.spellSchools[sp.school]?.label,
						[...lists.filter((l) => sp.classes.has(l))].map((l) => l.split("-").map((w) => w.capitalize()).join(" ")).join(", ")
					].filter(Boolean).join(" · ")
				}));
			} else if (!pool.length && cfg.type === "feat" && ctx.featOptions) {
				const upTo = Math.max(1, level, ctx.currentClass?.level ?? 0);
				options = (await ctx.featOptions(cfg.restriction?.subtype, cfg.restriction?.type)).filter((f) => !taken.has(f.uuid) && !((f.system?.prerequisites?.level ?? 0) > upTo)).map((f) => ({
					value: f.uuid,
					label: f.name,
					img: f.img,
					uuid: f.uuid,
					book: f.book
				}));
			} else {
				const reqLevel = classIdentifier && ["class", "subclass"].includes(flow.item.type) ? level : ctx.currentClass?.level ?? adv.actor?.system?.details?.level ?? level;
				const docs = (await Promise.all(pool.map(loadItem))).filter(Boolean).filter((d) => ctx.rulesOk(d) && !taken.has(d.uuid) && prereqsMet(d, adv.actor, reqLevel));
				options = docs.map((d) => ({
					value: d.uuid,
					label: d.name,
					img: d.img,
					uuid: d.uuid,
					book: d.system?.source?.book,
					...d.type === "spell" ? {
						spell: true,
						meta: [d.system.level ? `Level ${d.system.level}` : "Cantrip", CONFIG.DND5E.spellSchools[d.system.school]?.label].filter(Boolean).join(" · ")
					} : {}
				}));
			}
			const allowed = new Set(options.map((o) => o.value));
			const picks = (picked ?? []).filter((u) => allowed.has(u)).slice(0, count);
			const isSpell = cfg.type === "spell" || options.length > 0 && options.every((o) => o.spell);
			const choice = {
				...base,
				kind: "items",
				count,
				picked: picks,
				options,
				search: options.length > 12,
				autoOpen: cfg.type === "feat",
				isSpell
			};
			if (cfg.type === "spell" && !base.hint) {
				const r = cfg.restriction ?? {};
				const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
				const sch = [...r.school ?? []].map((k) => CONFIG.DND5E.spellSchools[k]?.label ?? k);
				const rl = String(r.level ?? "");
				const lv = rl === "0" ? "cantrip" : rl === "available" ? "any level you can cast" : /^0-(\d)$/.test(rl) ? `level ${rl.slice(2)} or lower` : /^(\d)-(\d)$/.test(rl) ? `level ${rl.replace("-", "–")}` : rl ? `level ${rl}` : "";
				choice.hint = [
					[...r.list ?? []].map((l) => cap(l.split(":").pop())).join(" or "),
					sch.join(" or "),
					lv
				].filter(Boolean).join(" · ") + (pool.length ? "" : options.length ? "" : " (no matching spells in your books)");
			}
			const abilities = Array.from(cfg.spell?.ability ?? []);
			const abilityKey = `${key.split("|")[0]}|spell-ability`;
			const abilityPick = draft.choices?.[abilityKey];
			const ability = abilities.includes(abilityPick) ? abilityPick : abilities[0];
			if (abilities.length > 1 && !ctx.choices.has(abilityKey)) {
				ctx.choices.set(abilityKey, {
					...base,
					key: abilityKey,
					kind: "ability",
					count: 1,
					picked: abilities.includes(abilityPick) ? [abilityPick] : [],
					title: `${base.itemName}: spellcasting ability`,
					options: abilities.map((a) => ({
						value: a,
						label: CONFIG.DND5E.abilities[a]?.label ?? a
					}))
				});
				ctx.timeline.push(ctx.choices.get(abilityKey));
			}
			return {
				data: {
					selected: picks,
					...ability ? { ability } : {}
				},
				choice
			};
		}
		case "AbilityScoreImprovement": {
			const cfg = adv.configuration;
			const locked = new Set(cfg.locked ?? []);
			const fixed = Object.entries(cfg.fixed ?? {}).filter(([, v]) => v);
			if (fixed.length && !cfg.points) return {
				data: {
					type: "asi",
					assignments: Object.fromEntries(fixed)
				},
				choice: null
			};
			const pick = picked ?? {};
			const abilities = Object.keys(CONFIG.DND5E.abilities).filter((a) => !locked.has(a));
			let data = {
				type: "asi",
				assignments: {}
			};
			if (pick.type === "feat" && pick.uuid) data = {
				type: "feat",
				uuid: pick.uuid
			};
			else {
				let left = cfg.points;
				for (const [a, v] of Object.entries(pick.assignments ?? {})) {
					const ab = adv.actor?.system.abilities[a];
					const room = ab ? Math.max(0, (ab.max ?? 20) - (ab.value ?? 0)) : Infinity;
					const n = Math.max(0, Math.min(Number(v) || 0, cfg.cap ?? 2, left, room));
					if (n && abilities.includes(a)) {
						data.assignments[a] = n;
						left -= n;
					}
				}
				for (const [a, v] of fixed) data.assignments[a] = (data.assignments[a] ?? 0) + v;
			}
			const spent = Object.values(data.assignments ?? {}).reduce((s, v) => s + v, 0) - fixed.reduce((s, [, v]) => s + v, 0);
			const feats = adv.allowFeat ? ctx.featsFor(flow.item) : [];
			return {
				data,
				choice: {
					...base,
					kind: "asi",
					count: 1,
					points: cfg.points,
					cap: cfg.cap ?? 2,
					abilities,
					picked: data.type === "feat" ? [data.uuid] : Object.keys(data.assignments ?? {}).length ? ["asi"] : [],
					done: data.type === "feat" || spent >= cfg.points,
					assignments: data.assignments ?? {},
					spent,
					allowFeat: adv.allowFeat,
					feats,
					featUuid: data.uuid ?? null,
					scores: Object.fromEntries(Object.keys(CONFIG.DND5E.abilities).map((a) => [a, adv.actor?.system.abilities[a]?.value]))
				}
			};
		}
		case "Subclass": {
			const options = ctx.subclassesFor(flow.item.identifier);
			const uuid = options.some((o) => o.value === picked) ? picked : null;
			return {
				data: uuid ? { uuid } : {},
				choice: {
					...base,
					kind: "subclass",
					count: 1,
					picked: uuid ? [uuid] : [],
					options
				}
			};
		}
		default: {
			const auto = await flow.getAutomaticApplicationValue?.();
			if (auto !== false) return {
				data: auto ?? {},
				choice: null
			};
			return {
				data: {},
				choice: {
					...base,
					kind: "unsupported",
					count: 0,
					picked: [],
					options: []
				}
			};
		}
	}
}
/** dnd5e's own prerequisite check (level, items such as a Pact Boon, repeatable); options without one pass. */
function prereqsMet(doc, actor, level) {
	try {
		if (actor && doc.system?.assertPrerequisites) return doc.system.assertPrerequisites(actor, { level }) === true;
	} catch (err) {}
	return !((doc.system?.prerequisites?.level ?? 0) > level);
}
function flattenChoices(selectChoices) {
	const out = [];
	const walk = (obj, group) => {
		for (const [value, c] of Object.entries(obj)) {
			if (c.children && !c.children.isEmpty) {
				if (!c.wildcard && !value.endsWith("*")) out.push({
					value,
					label: c.label,
					group
				});
				walk(c.children, c.label);
			} else if (!value.endsWith("*")) out.push({
				value,
				label: c.label,
				group
			});
		}
	};
	walk(selectChoices, null);
	return out.filter((o) => !out.some((x) => x !== o && x.value.startsWith(`${o.value}:`)));
}
/**
* Build choices with no slot on the sheet (a dragon type, a damage type, a terrain), written in a feature's text and
* flagged by the porter as `openChoice`. The answer is stored in the draft and written onto the feature on apply.
*/
/**
* What one open-choice option means, from the feature's own text: the paragraph led by a bold heading
* ("Fire's Burn (Fire Giant). ...") or the option's table row ("Red | Fire | 15 ft. cone").
*/
/** Foundry/dnd5e inline markup -> plain words ("[[/damage 1d10 fire average]]" -> "1d10 fire", "@UUID[...]{Shield}" -> "Shield"). */
function readable(text) {
	return String(text).replace(/\[\[\/\w+\s+([^\]]*?)\]\](\{([^}]*)\})?/g, (m, inner, _, lbl) => lbl ?? inner.replace(/\b(average|extended|type=|format=\w+)\b/g, "").replace(/\s+/g, " ").trim()).replace(/[@&]\w+\[[^\]]*\]\{([^}]*)\}/g, "$1").replace(/&Reference\[([^\]\s]+)[^\]]*\]/g, (m, k) => k.split("=").pop()).replace(/@\w+\[([^\]]*)\]/g, (m, k) => k.split(".").pop());
}
function optionText(html, option) {
	if (!html || !option) return "";
	html = readable(html);
	const div = document.createElement("div");
	div.innerHTML = html;
	const norm = (t) => String(t).replace(/[.:]\s*$/, "").trim().toLowerCase();
	const want = norm(option);
	for (const b of div.querySelectorAll("strong, b")) {
		if (norm(b.textContent) !== want) continue;
		const p = b.closest("p, li, div") ?? b.parentElement;
		const text = p.textContent.replace(b.textContent, "").trim();
		if (text) return `<p>${foundry.utils.escapeHTML(text)}</p>`;
	}
	for (const table of div.querySelectorAll("table")) {
		const heads = [...table.querySelectorAll("thead th, tr:first-child th")].map((th) => th.textContent.trim());
		for (const tr of table.querySelectorAll("tr")) {
			const cells = [...tr.querySelectorAll("td")].map((td) => td.textContent.trim());
			if (!cells.length || norm(cells[0]) !== want) continue;
			return `<p>${cells.slice(1).map((c, i) => `${heads[i + 1] ? `<strong>${foundry.utils.escapeHTML(heads[i + 1])}:</strong> ` : ""}${foundry.utils.escapeHTML(c)}`).join(" · ")}</p>`;
		}
	}
	return "";
}
function openChoices(actor, draft, ctx) {
	for (const item of actor?.items ?? []) {
		const oc = item.flags?.["content-porter"]?.entry?.openChoice;
		if (!oc) continue;
		const src = item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? item.name;
		const key = `open|${src}`;
		if (ctx.choices.has(key)) continue;
		const tab = tabFor(item);
		const origin = item.flags?.dnd5e?.advancementOrigin?.split(".")[0];
		const parent = origin ? actor.items.get(origin) : null;
		const granted = [...ctx.choices.values()].find((c) => c.featUuid === src || c.picked?.includes?.(src));
		const level = item.flags?.["content-porter"]?.entry?.level ?? granted?.level ?? (tab === "class" ? 1 : 0);
		const classIdentifier = parent?.type === "class" ? parent.identifier : parent?.type === "subclass" ? parent.system.classIdentifier : granted?.classIdentifier ?? null;
		const picked = draft.choices?.[key];
		const count = oc.count ?? 1;
		const choice = {
			key,
			tab,
			level,
			itemName: item.name,
			itemType: item.type,
			classIdentifier,
			title: item.name,
			type: "Open",
			hint: oc.prompt,
			kind: "open",
			count,
			options: (oc.options ?? []).map((o) => ({
				value: o,
				label: o,
				desc: optionText(item.system.description?.value ?? "", o)
			})),
			picked: Array.isArray(picked) ? picked : picked ? [picked] : []
		};
		ctx.choices.set(key, choice);
		ctx.timeline.push(choice);
	}
}
/**
* Drive one AdvancementManager to the end, supplying each step's data from the draft.
* @returns {Promise<Actor>}  The manager's clone (preview) once it reaches the end.
*/
function runManager(manager, draft, ctx, { commit = false } = {}) {
	return new Promise((resolve, reject) => {
		const cleanup = () => {
			Hooks.off("dnd5e.preAdvancementManagerComplete", hComplete);
			Hooks.off("dnd5e.preAdvancementManagerRender", hRender);
			Hooks.off("dnd5e.advancementManagerComplete", hDone);
		};
		const hComplete = Hooks.on("dnd5e.preAdvancementManagerComplete", (m) => {
			if (m !== manager) return;
			if (!commit) {
				cleanup();
				resolve(manager.clone);
				return false;
			}
		});
		const hDone = Hooks.on("dnd5e.advancementManagerComplete", (m) => {
			if (m !== manager) return;
			cleanup();
			resolve(manager.actor);
		});
		const hRender = Hooks.on("dnd5e.preAdvancementManagerRender", (m) => {
			if (m !== manager || !m.step?.error) return;
			cleanup();
			reject(new Error(`${m.step.flow?.advancement?.title ?? "A step"} (${m.step.flow?.item?.name ?? ""}, level ${m.step.flow?.level}): ${m.step.error.message}`));
			return false;
		});
		const patch = (flow) => {
			if (!flow || flow._cbPatched) return;
			flow._cbPatched = true;
			flow.getAutomaticApplicationValue = async () => {
				if (["class", "subclass"].includes(flow.item?.type)) ctx.currentClass = {
					level: flow.level,
					identifier: flow.item.type === "class" ? flow.item.identifier : flow.item.system.classIdentifier
				};
				try {
					const { data, choice, info } = await resolveStep(flow, draft, ctx);
					if (choice) {
						ctx.choices.set(choice.key, choice);
						ctx.timeline.push(choice);
					}
					if (info) {
						ctx.info.push(info);
						ctx.timeline.push(info);
					}
					return data;
				} catch (err) {
					ctx.errors.push(`${flow.item?.name}: ${err.message}`);
					return {};
				}
			};
		};
		const render = manager.render.bind(manager);
		manager.render = async (...args) => {
			manager.steps.forEach((s) => patch(s.flow));
			try {
				return await render(...args);
			} catch (err) {
				cleanup();
				reject(err);
			}
		};
		if (!manager.steps.length) {
			cleanup();
			return resolve(null);
		}
		manager.render(true).catch((err) => {
			cleanup();
			reject(err);
		});
	});
}
/** Abilities written to the actor before anything is applied. */
function baseUpdates(draft) {
	const out = {};
	for (const [a, v] of Object.entries(draft.base ?? {})) if (v) out[`system.abilities.${a}.value`] = Number(v);
	return out;
}
/** The ordered list of things to add: species, background, then each class. */
function plan(draft) {
	const out = [];
	if (draft.species) out.push({
		uuid: draft.species,
		link: "race"
	});
	if (draft.background) out.push({
		uuid: draft.background,
		link: "background"
	});
	for (const c of draft.classes ?? []) if (c.uuid && c.levels > 0) out.push({
		uuid: c.uuid,
		levels: c.levels,
		isClass: true
	});
	return out;
}
/**
* Run the draft on an in-memory copy of the actor.
* @returns {{actor: Actor, choices: object[], info: object[], errors: string[]}}
*/
async function preview(actor, draft, ctxExtra) {
	const ctx = {
		...ctxExtra,
		choices: new Map(),
		info: [],
		timeline: [],
		errors: []
	};
	let current = actor.clone({}, { keepId: true });
	const managed = current.items.filter((i) => isManaged(i)).map((i) => i.id);
	const baseline = actor.getFlag(MODULE_ID, "baseline");
	if (baseline) current.updateSource({ system: baseline }, {
		recursive: false,
		diff: false
	});
	for (const id of managed) current.items.delete(id);
	current.updateSource(baseUpdates(draft));
	current.reset();
	for (const step of plan(draft)) {
		try {
			const data = adjustOrigin(await itemData(step.uuid, step.isClass ? { system: { levels: step.levels } } : {}), draft, ctx);
			const mgr = AdvancementManager().forNewItem(current, data, { automaticApplication: true });
			const clone = await runManager(mgr, draft, ctx);
			if (clone) current = clone;
			else current.updateSource({ items: [data] });
			if (step.link) {
				const item = current.items.find((i) => i.type === step.link);
				if (item) current.updateSource({ [`system.details.${step.link}`]: item.id });
			}
			current.reset();
		} catch (err) {
			console.error(`${MODULE_ID} | preview`, err);
			ctx.errors.push(err.message);
		}
	}
	openChoices(current, draft, ctx);
	return {
		actor: current,
		choices: [...ctx.choices.values()],
		info: ctx.info,
		timeline: ctx.timeline,
		errors: ctx.errors
	};
}
function isManaged(item) {
	return MANAGED_TYPES.has(item.type) || !!item.flags?.["character-builder"]?.managed || !!item.flags?.dnd5e?.advancementOrigin;
}
/**
* Apply the draft to the real actor: remove what the builder added before, restore the baseline,
* then run each step through dnd5e for real.
*/
async function apply(actor, draft, ctxExtra, { keepInventory = false } = {}) {
	const ctx = {
		...ctxExtra,
		choices: new Map(),
		info: [],
		timeline: [],
		errors: []
	};
	const baseline = actor.getFlag(MODULE_ID, "baseline");
	const carried = (i) => keepInventory && INVENTORY.has(i.type) && !i.flags?.dnd5e?.advancementOrigin;
	const coin = keepInventory ? foundry.utils.deepClone(actor._source.system.currency ?? {}) : null;
	const toDelete = actor.items.filter((i) => isManaged(i) && !carried(i)).map((i) => i.id);
	if (toDelete.length) await actor.deleteEmbeddedDocuments("Item", toDelete, { isAdvancement: true });
	const reset = { ...baseUpdates(draft) };
	if (baseline) await actor.update({ system: baseline }, {
		recursive: false,
		diff: false
	});
	if (Object.keys(reset).length) await actor.update(reset);
	if (coin) await actor.update({ "system.currency": coin });
	await actor.update({ "system.details.originalClass": "" });
	for (const step of plan(draft)) {
		const data = adjustOrigin(await itemData(step.uuid, step.isClass ? { system: { levels: step.levels } } : {}), draft, ctx);
		const mgr = AdvancementManager().forNewItem(actor, data, { automaticApplication: true });
		const result = await runManager(mgr, draft, ctx, { commit: true });
		if (result === null) await actor.createEmbeddedDocuments("Item", [data]);
		if (step.link) {
			const item = actor.items.find((i) => i.type === step.link);
			if (item && actor.system.details[step.link]?.id !== item.id) await actor.update({ [`system.details.${step.link}`]: item.id });
		}
	}
	await actor.update({ "system.attributes.hp.value": actor.system.attributes.hp.max });
	if (ctx.errors.length) throw new Error(ctx.errors.join("; "));
	return actor;
}
/**
* The manager for one level: an existing class gains a level, or a new class is added at level 1.
* @param {object} target  { classId } for an existing class item, or { uuid } for a new class.
*/
async function levelManager(actor, target) {
	if (target.classId) return AdvancementManager().forLevelChange(actor, target.classId, 1, { automaticApplication: true });
	const data = await itemData(target.uuid, { system: { levels: 1 } });
	return AdvancementManager().forNewItem(actor, data, { automaticApplication: true });
}
/** Preview the next level on a copy: what it grants and which choices it asks for. */
async function previewLevelUp(actor, draft, target, ctxExtra) {
	const ctx = {
		...ctxExtra,
		choices: new Map(),
		info: [],
		timeline: [],
		errors: []
	};
	let clone = null;
	try {
		clone = await runManager(await levelManager(actor, target), draft, ctx);
	} catch (err) {
		console.error(`${MODULE_ID} | level up preview`, err);
		ctx.errors.push(err.message);
	}
	if (clone) {
		const had = new Set(actor.items.map((i) => i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId));
		openChoices({ items: clone.items.filter((i) => !had.has(i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId)) }, draft, ctx);
	}
	return {
		actor: clone ?? actor,
		choices: [...ctx.choices.values()],
		info: ctx.info,
		timeline: ctx.timeline,
		errors: ctx.errors
	};
}
/** Add the level to the real actor through dnd5e. */
async function applyLevelUp(actor, draft, target, ctxExtra) {
	const ctx = {
		...ctxExtra,
		choices: new Map(),
		info: [],
		timeline: [],
		errors: []
	};
	const mgr = await levelManager(actor, target);
	const result = await runManager(mgr, draft, ctx, { commit: true });
	if (result === null && target.uuid) await actor.createEmbeddedDocuments("Item", [await itemData(target.uuid, { system: { levels: 1 } })]);
	if (ctx.errors.length) throw new Error(ctx.errors.join("; "));
	return actor;
}
/** Write open-choice answers onto the features (name and description) after apply or level up. */
async function writeOpenChoices(actor, draft) {
	const updates = [];
	for (const item of actor.items) {
		const oc = item.flags?.["content-porter"]?.entry?.openChoice;
		if (!oc) continue;
		const src = item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? item.name;
		const ans = draft.choices?.[`open|${src}`];
		const list = (Array.isArray(ans) ? ans : ans ? [ans] : []).map((x) => String(x).trim()).filter(Boolean);
		if (!list.length) continue;
		const base = item.name.replace(/ \([^)]*\)$/, "");
		const desc = String(item.system.description?.value ?? "").replace(/^<p class="cb-choice-note">.*?<\/p>/, "");
		const name = `${base} (${list.join(", ")})`;
		const note = `<p class="cb-choice-note"><strong>Chosen:</strong> ${foundry.utils.escapeHTML(list.join(", "))}</p>`;
		if (item.name === name && String(item.system.description?.value ?? "").startsWith(note)) continue;
		updates.push({
			_id: item.id,
			name: `${base} (${list.join(", ")})`,
			"system.description.value": `<p class="cb-choice-note"><strong>Chosen:</strong> ${foundry.utils.escapeHTML(list.join(", "))}</p>${desc}`
		});
	}
	if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
	await syncAncestry(actor);
}
/** The dragon picked in the draft (an ancestry's open choice: "Red", "Gold"...), if any. */
function pickedDragon(draft) {
	for (const [key, v] of Object.entries(draft.choices ?? {})) {
		if (!key.startsWith("open|")) continue;
		const d = dragonNamed(Array.isArray(v) ? v[0] : v);
		if (d) return d;
	}
	return null;
}
/**
* A dragonborn's ancestry: the dragon picked (2014, Fizban's), else the damage type of the species' resistance pick
* (2024). Breath Weapon then deals only that type; in 2014 rules the dragon also sets the save and the shape (with only
* a damage type: Constitution for cold and poison, acid and lightning a line, cold and poison a cone, fire either).
* Draconic Ancestry is named for it. Rebuilt each time from the book's own item, so a retrained pick takes effect.
*/
async function syncAncestry(actor) {
	const race = actor.items.find((i) => i.type === "race");
	if (!race) return;
	const fromRace = (i) => String(i.flags?.dnd5e?.advancementOrigin ?? "").startsWith(`${race.id}.`);
	const porterId = (i) => String(i.flags?.["content-porter"]?.id ?? i.flags?.["content-porter"]?.entry?.id ?? "");
	const granted = actor.items.filter((i) => i.type === "feat" && fromRace(i));
	const dragon = granted.filter((i) => i.flags?.["content-porter"]?.entry?.openChoice).map((i) => dragonNamed(i.name.match(/\(([^)]*)\)$/)?.[1])).find(Boolean) ?? null;
	const picked = dragon ? [dragon.type] : Object.values(race.advancement?.byId ?? {}).filter((a) => a.constructor.typeName === "Trait").flatMap((a) => [...a.value?.chosen ?? []]).filter((k) => String(k).startsWith("dr:")).map((k) => k.slice(3));
	if (!picked.length) return;
	for (const item of granted) {
		const pid = porterId(item);
		if (pid.endsWith("draconic-ancestry") && !item.flags?.["content-porter"]?.entry?.openChoice) {
			const label = CONFIG.DND5E.damageTypes[picked[0]]?.label ?? picked[0];
			const name = `${item.name.replace(/ \([^)]*\)$/, "")} (${label})`;
			if (name !== item.name) await item.update({ name });
			continue;
		}
		if (!pid.endsWith("breath-weapon")) continue;
		const src = await fromUuid(item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? "").catch(() => null);
		const book = (src ?? item).toObject().system.activities ?? {};
		const want = {};
		for (const [id, act] of Object.entries(book)) {
			const parts = act.damage?.parts ?? [];
			const type = picked.find((t) => parts.some((p) => (p.types ?? []).includes(t)));
			if (!type) {
				want[id] = act;
				continue;
			}
			const saves = act.save?.ability ?? [];
			const rules2014 = saves.includes("dex") && saves.includes("con");
			if (rules2014) {
				const shape = act.target?.template?.type;
				const shapes = dragon?.shape ? [dragon.shape] : {
					acid: ["line"],
					lightning: ["line"],
					cold: ["cone"],
					poison: ["cone"],
					fire: ["line", "cone"]
				}[type];
				if (shapes && shape && !shapes.includes(shape)) continue;
				act.save.ability = [dragon?.save ?? (["cold", "poison"].includes(type) ? "con" : "dex")];
				if (shapes?.length === 1) act.name = "";
			}
			for (const p of parts) p.types = [type];
			want[id] = act;
		}
		const remove = item.system.activities.filter((a) => !(a.id in want)).map((a) => a.id);
		for (const id of remove) await item.deleteActivity(id);
		await item.update({ "system.activities": want });
	}
}
/**
* Change one earlier choice on the real actor: dnd5e's "modify choices" flow undoes the item's advancements from that
* level up, applies that level again (every step answered from the draft, which holds the new choice), and restores the
* later levels as they were. Items dnd5e removes and re-adds keep their data (uses spent, notes).
* @param {string} itemId  The actor's item the choice belongs to (class, subclass, species, background or feat).
* @param {number} level   The level of the choice on that item.
*/
async function applyRetrain(actor, draft, itemId, level, ctxExtra) {
	const ctx = {
		...ctxExtra,
		choices: new Map(),
		info: [],
		timeline: [],
		errors: []
	};
	const mgr = AdvancementManager().forModifyChoices(actor, itemId, level, { automaticApplication: true });
	if (!mgr.steps.length) throw new Error("Nothing to change at that level.");
	await runManager(mgr, draft, ctx, { commit: true });
	if (ctx.errors.length) throw new Error(ctx.errors.join("; "));
	return actor;
}
var AdvancementManager, MANAGED_TYPES, docCache, traitCache, TRAIT_CACHE_MAX, INVENTORY, DRAGONS, dragonNamed;
var init_engine = __esmMin((() => {
	init_util();
	AdvancementManager = () => dnd5e.applications.advancement.AdvancementManager;
	MANAGED_TYPES = new Set([
		"race",
		"background",
		"class",
		"subclass"
	]);
	docCache = new Map();
	traitCache = new Map();
	TRAIT_CACHE_MAX = 400;
	INVENTORY = new Set([
		"weapon",
		"equipment",
		"consumable",
		"tool",
		"loot",
		"container",
		"backpack"
	]);
	DRAGONS = {
		black: {
			type: "acid",
			shape: "line",
			save: "dex"
		},
		blue: {
			type: "lightning",
			shape: "line",
			save: "dex"
		},
		brass: {
			type: "fire",
			shape: "line",
			save: "dex"
		},
		bronze: {
			type: "lightning",
			shape: "line",
			save: "dex"
		},
		copper: {
			type: "acid",
			shape: "line",
			save: "dex"
		},
		gold: {
			type: "fire",
			shape: "cone",
			save: "dex"
		},
		green: {
			type: "poison",
			shape: "cone",
			save: "con"
		},
		red: {
			type: "fire",
			shape: "cone",
			save: "dex"
		},
		silver: {
			type: "cold",
			shape: "cone",
			save: "con"
		},
		white: {
			type: "cold",
			shape: "cone",
			save: "con"
		},
		amethyst: { type: "force" },
		crystal: { type: "radiant" },
		emerald: { type: "psychic" },
		sapphire: { type: "thunder" },
		topaz: { type: "necrotic" }
	};
	dragonNamed = (s) => {
		const k = String(s ?? "").trim().toLowerCase();
		return DRAGONS[k] ? {
			name: String(s).trim(),
			...DRAGONS[k]
		} : null;
	};
}));

// character-builder/scripts/abilities.mjs
function pointsSpent(scores) {
	return ABILITIES.reduce((n, a) => n + (POINT_COST[scores[a] ?? 8] ?? 0), 0);
}
/** Shared cell of two lines, or null when they don't cross. */
function intersection(a, b) {
	if (!LINES[a] || !LINES[b] || a === b) return null;
	const shared = LINES[a].cells.filter((c) => LINES[b].cells.includes(c));
	return shared.length === 1 ? shared[0] : null;
}
/** The six scores two crossing lines give: both lines, with the shared cell counted twice. */
function gridScores(grid, a, b) {
	if (intersection(a, b) === null) return null;
	return [...LINES[a].cells, ...LINES[b].cells].map((c) => grid[c]);
}
async function rollScores(count, flavor) {
	const rolls = [];
	for (let i = 0; i < count; i++) rolls.push(await new Roll("4d6kh3").evaluate());
	const totals = rolls.map((r) => r.total);
	await ChatMessage.create({
		speaker: ChatMessage.getSpeaker(),
		rolls: [...rolls],
		flavor,
		content: `<div class="cb-chat-roll"><strong>${flavor}</strong><div class="cb-chat-grid ${count === 9 ? "cb-nine" : ""}">${totals.map((t) => `<span>${t}</span>`).join("")}</div></div>`
	});
	return totals;
}
/**
* Scores the method produces (before assignment), and whether the current assignment is complete.
* @returns {{pool: number[]|null, scores: object, complete: boolean, problem: string|null}}
*/
function evaluate(ab) {
	const method = ab?.method ?? "pointbuy";
	const scores = { ...ab?.scores ?? {} };
	if (method === "pointbuy") {
		for (const a of ABILITIES) scores[a] ??= 8;
		const spent = pointsSpent(scores);
		return {
			pool: null,
			scores,
			complete: spent === 27,
			spent,
			problem: spent > 27 ? `${spent - 27} points over budget` : spent < 27 ? `${27 - spent} points left to spend` : null
		};
	}
	if (method === "manual") {
		const complete = ABILITIES.every((a) => Number(scores[a]) >= 1);
		return {
			pool: null,
			scores,
			complete,
			problem: complete ? null : "Enter all six scores"
		};
	}
	let pool = null;
	if (method === "array") pool = ARRAY;
	if (method === "roll") pool = ab?.rolled ?? null;
	if (method === "grid") pool = ab?.grid && ab?.lines?.length === 2 ? gridScores(ab.grid, ...ab.lines) : null;
	if (!pool) return {
		pool,
		scores: {},
		complete: false,
		problem: method === "grid" ? ab?.grid ? "Pick two crossing lines" : "Roll the grid" : "Roll your scores"
	};
	const assign = ab?.assign ?? {};
	const used = new Set();
	const out = {};
	for (const a of ABILITIES) {
		const i = assign[a];
		if (i === undefined || i === null || used.has(i) || pool[i] === undefined) continue;
		used.add(i);
		out[a] = pool[i];
	}
	const complete = ABILITIES.every((a) => out[a]);
	return {
		pool,
		scores: out,
		complete,
		problem: complete ? null : "Assign a score to every ability"
	};
}
var METHODS, ARRAY, POINT_COST, POINT_BUDGET, LINES;
var init_abilities = __esmMin((() => {
	init_util();
	METHODS = {
		pointbuy: {
			label: "Point Buy",
			icon: "fa-coins",
			hint: "Spend 27 points. Every score starts at 8; 15 is the highest you can buy."
		},
		array: {
			label: "Standard Array",
			icon: "fa-list-ol",
			hint: "Assign 15, 14, 13, 12, 10 and 8, one to each ability."
		},
		roll: {
			label: "Roll 4d6",
			icon: "fa-dice",
			hint: "Roll 4d6 six times, drop the lowest die each time, then assign the results. Rolled in chat so the table sees it."
		},
		grid: {
			label: "3×3 Grid",
			icon: "fa-table-cells",
			hint: "Roll nine scores into a 3×3 grid (4d6 drop lowest, in chat). Pick two lines that cross: rows, columns or diagonals. The shared score counts twice, giving six scores to assign."
		},
		manual: {
			label: "Manual",
			icon: "fa-pen",
			hint: "Type any scores. The GM decides whether this is allowed."
		}
	};
	ARRAY = [
		15,
		14,
		13,
		12,
		10,
		8
	];
	POINT_COST = {
		8: 0,
		9: 1,
		10: 2,
		11: 3,
		12: 4,
		13: 5,
		14: 7,
		15: 9
	};
	POINT_BUDGET = 27;
	LINES = {
		r0: {
			label: "Top row",
			cells: [
				0,
				1,
				2
			]
		},
		r1: {
			label: "Middle row",
			cells: [
				3,
				4,
				5
			]
		},
		r2: {
			label: "Bottom row",
			cells: [
				6,
				7,
				8
			]
		},
		c0: {
			label: "Left column",
			cells: [
				0,
				3,
				6
			]
		},
		c1: {
			label: "Middle column",
			cells: [
				1,
				4,
				7
			]
		},
		c2: {
			label: "Right column",
			cells: [
				2,
				5,
				8
			]
		},
		d0: {
			label: "Diagonal ↘",
			cells: [
				0,
				4,
				8
			]
		},
		d1: {
			label: "Diagonal ↙",
			cells: [
				2,
				4,
				6
			]
		}
	};
}));

// character-builder/scripts/spells.mjs
var spells_exports = /* @__PURE__ */ __exportAll({
	bookSpells: () => bookSpells,
	byRules: () => byRules,
	casterAt: () => casterAt,
	casters: () => casters,
	classSpellItems: () => classSpellItems,
	clearSpells: () => clearSpells,
	copyCost: () => copyCost,
	newPicksAt: () => newPicksAt,
	optionsFor: () => optionsFor,
	preparedFor: () => preparedFor,
	spellIndex: () => spellIndex,
	spellItems: () => spellItems,
	swapAllowance: () => swapAllowance,
	swapRule: () => swapRule
});
function clearSpells() {
	cache$1 = null;
}
/** Every spell in the visible Item compendiums, with the class lists it belongs to (one load shared by every caller). */
function spellIndex() {
	cache$1 ??= buildSpellIndex().catch((err) => {
		cache$1 = null;
		throw err;
	});
	return cache$1;
}
async function buildSpellIndex() {
	const disabled = new Set(game.settings.get("character-builder", "disabledPacks") ?? []);
	const out = [];
	const packs = game.packs.filter((pack) => pack.documentName === "Item" && !disabled.has(pack.collection) && !shadowed(pack) && !notABook(pack) && !pack.collection.startsWith("world.porter-pilot-") && (pack.visible || game.user.isGM));
	const indexes = await Promise.all(packs.map((pack) => pack.getIndex({ fields: ITEM_INDEX_FIELDS })));
	for (const [n, pack] of packs.entries()) {
		const index = indexes[n];
		for (const e of index) {
			if (e.type !== "spell") continue;
			const uuid = e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`;
			const classes = new Set(e.flags?.["content-porter"]?.classes ?? []);
			for (const list of dnd5e.registry?.spellLists?.forSpell?.(uuid) ?? []) {
				if (["class", "subclass"].includes(list.metadata?.type)) classes.add(list.metadata.identifier);
			}
			out.push({
				uuid,
				name: e.name,
				img: e.img,
				level: e.system?.level ?? 0,
				school: e.system?.school,
				rules: e.system?.source?.rules || (pack.collection.includes("24") ? "2024" : "2014"),
				book: e.system?.source?.book || pack.metadata.label,
				pack: pack.collection,
				classes,
				ritual: (e.system?.properties ?? []).includes?.("ritual"),
				concentration: (e.system?.properties ?? []).includes?.("concentration"),
				time: e.system?.activation?.type,
				range: e.system?.range
			});
		}
	}
	const best = new Map();
	for (const s of out) {
		const k = `${s.rules}|${s.name.toLowerCase()}`;
		const cur = best.get(k);
		if (!cur || cur.pack.startsWith("dnd5e.") && !s.pack.startsWith("dnd5e.")) {
			if (cur) cur.classes.forEach((c) => s.classes.add(c));
			best.set(k, s);
		} else s.classes.forEach((c) => cur.classes.add(c));
	}
	return [...best.values()].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}
/**
* Spellcasting for each casting class (or subclass) on the previewed actor.
* @returns {object[]} { key, identifier, name, level, ability, method, cantrips, spells, maxLevel, spellbook }
*/
function casters(actor, rules) {
	if (!actor) return [];
	const rd = actor.getRollData();
	const out = [];
	const slots = actor.system.spells ?? {};
	let maxSlot = 0;
	for (let i = 1; i <= 9; i++) if ((slots[`spell${i}`]?.max ?? 0) > 0) maxSlot = i;
	const pactLevel = (slots.pact?.max ?? 0) > 0 ? slots.pact.level : 0;
	for (const cls of Object.values(actor.classes ?? {})) {
		const sub = cls.subclass;
		const sc = cls.system.spellcasting;
		const subSc = sub?.system?.spellcasting;
		const source = sc?.progression && sc.progression !== "none" ? cls : subSc?.progression && subSc.progression !== "none" ? sub : null;
		if (!source) continue;
		const prog = source.system.spellcasting.progression;
		const ident = cls.identifier;
		const lists = [
			ident,
			...sub && source === sub ? [sub.identifier] : [],
			...sub?.flags?.["content-porter"]?.expandedClasses ?? []
		];
		const expanded = new Set((sub?.flags?.["content-porter"]?.expandedSpells ?? []).filter((x) => x.name && (x.level ?? 1) <= cls.system.levels).map((x) => x.name.toLowerCase()));
		const scales = {
			...rd.scale?.[ident] ?? {},
			...sub ? rd.scale?.[sub.identifier] ?? {} : {}
		};
		const num = (re) => {
			const keys = Object.keys(scales).sort((a, b) => (b === "cantrips") - (a === "cantrips"));
			for (const k of keys) if (re.test(k)) return Number(scales[k]?.value ?? scales[k]) || 0;
			return null;
		};
		const ability = source.system.spellcasting.ability || cls.system.spellcasting?.ability || "int";
		const abilityMod = mod(actor.system.abilities[ability]?.value ?? 10);
		const level = cls.system.levels;
		let cantrips = num(/cantrip/);
		let spells = num(/prepared|spells-known|^known/);
		if (spells === null) spells = formulaPrepared(prog, level, abilityMod);
		spells = Math.max(0, spells - secretsAt(rules, ident, level));
		const isWizard = ident === "wizard" || ident === "mage";
		const maxLevel = prog === "pact" ? pactLevel : classMaxSpellLevel(prog, level, rules);
		out.push({
			key: ident,
			identifier: ident,
			lists,
			expanded,
			name: source === sub ? `${cls.name} (${sub.name})` : cls.name,
			level,
			ability,
			method: prog === "pact" ? "pact" : "spell",
			cantrips: cantrips ?? 0,
			spells,
			spellbook: isWizard ? 6 + 2 * (level - 1) : null,
			maxLevel: Math.max(maxLevel, 0),
			rules,
			secrets: secretsAt(rules, ident, level)
		});
	}
	return out;
}
/** 2014 Bard: Magical Secrets (levels 10, 14, 18) picks 2 spells each from any list, and they count toward the
*  Spells Known column, so the Spells tab asks for that many fewer. */
function secretsAt(rules, ident, L) {
	if (rules !== "2014" || ident !== "bard") return 0;
	return 2 * [
		10,
		14,
		18
	].filter((l) => L >= l).length;
}
/**
* One casting class at a given class level, from its scale values at that level (for level-by-level plans).
* @returns {object|null}  { cantrips, spells, spellbook, maxLevel } at class level L.
*/
function casterAt(actor, rules, ident, L) {
	const cls = actor?.classes?.[ident];
	if (!cls || L < 1) return {
		cantrips: 0,
		spells: 0,
		spellbook: 0,
		maxLevel: 0
	};
	const sub = cls.subclass;
	const sc = cls.system.spellcasting;
	const subSc = sub?.system?.spellcasting;
	const source = sc?.progression && sc.progression !== "none" ? cls : subSc?.progression && subSc.progression !== "none" ? sub : null;
	if (!source) return null;
	const prog = source.system.spellcasting.progression;
	const scale = (re) => {
		const advs = [cls, sub].filter(Boolean).flatMap((item) => item.advancement?.byType?.ScaleValue ?? []).sort((a, b) => (b.identifier === "cantrips") - (a.identifier === "cantrips"));
		for (const adv of advs) {
			if (!re.test(adv.identifier)) continue;
			const v = adv.valueForLevel?.(L);
			return Number(v?.value ?? v) || 0;
		}
		return null;
	};
	const ability = source.system.spellcasting.ability || sc?.ability || "int";
	const abilityMod = mod(actor.system.abilities[ability]?.value ?? 10);
	let spells = scale(/prepared|spells-known|^known/);
	if (spells === null) spells = formulaPrepared(prog, L, abilityMod);
	spells = Math.max(0, spells - secretsAt(rules, ident, L));
	const isWizard = ident === "wizard" || ident === "mage";
	const maxLevel = prog === "pact" ? Math.min(5, Math.ceil(L / 2)) : classMaxSpellLevel(prog, L, rules);
	return {
		cantrips: scale(/cantrip/) ?? 0,
		spells,
		spellbook: isWizard ? 6 + 2 * (L - 1) : null,
		maxLevel: Math.max(maxLevel, 0)
	};
}
/** New picks a class gets on reaching class level L: { cantrips, spells, maxLevel } (spells = spellbook for wizards). */
function newPicksAt(actor, rules, ident, L) {
	const now = casterAt(actor, rules, ident, L);
	if (!now) return null;
	const before = casterAt(actor, rules, ident, L - 1) ?? {
		cantrips: 0,
		spells: 0,
		spellbook: 0
	};
	const n = (x) => x.spellbook ?? x.spells ?? 0;
	return {
		cantrips: Math.max(0, now.cantrips - before.cantrips),
		spells: Math.max(0, n(now) - n(before)),
		maxLevel: now.maxLevel
	};
}
/** 2014 prepared casters without a table column: half (paladin) or third of the level, rounded down, plus the ability
*  modifier, minimum 1; full casters use the whole level. Half casters have no spells before level 2. */
function formulaPrepared(prog, level, abilityMod) {
	if (prog === "half" && level < 2) return 0;
	const part = ["half", "artificer"].includes(prog) ? Math.floor(level / 2) : prog === "third" ? Math.floor(level / 3) : level;
	return Math.max(1, part + abilityMod);
}
/**
* Highest spell level a class can learn at its class level, from dnd5e's slot table.
* A single class's own table rounds its caster level UP (2014 Paladin 5 = caster level 3 = 2nd-level spells; Eldritch
* Knight 7 = 2nd-level spells). The 2014 multiclass rule rounds down, but that only sets shared slots, not what a class learns.
*/
function classMaxSpellLevel(prog, level, rules) {
	const casterLevel = prog === "full" ? level : prog === "half" ? rules === "2024" ? Math.ceil(level / 2) : level < 2 ? 0 : Math.ceil(level / 2) : prog === "artificer" ? Math.ceil(level / 2) : prog === "third" ? level < 3 ? 0 : Math.ceil(level / 3) : level;
	if (casterLevel < 1) return 0;
	const row = CONFIG.DND5E.SPELL_SLOT_TABLE?.[Math.min(casterLevel, 20) - 1] ?? [];
	return row.length;
}
/** Spells a caster may pick at a spell level. */
function optionsFor(index, caster, level) {
	return byRules(index.filter((s) => s.level === level && rulesAllowed("spell", s.rules, caster.rules) && (caster.lists.some((l) => s.classes.has(l)) || caster.expanded?.has(s.name.toLowerCase()))), caster.rules);
}
/**
* A class's leveled spells on the sheet that count toward its prepared limit in dnd5e: added by the class or by its
* subclass (a Savant's free spellbook spells, subclass spell choices). Always-prepared spells are left out.
*/
function classSpellItems(actor, caster) {
	const sub = actor.classes?.[caster.identifier]?.subclass?.identifier;
	const src = new Set([`class:${caster.identifier}`, ...sub ? [`subclass:${sub}`] : []]);
	return actor.items.filter((i) => i.type === "spell" && i.system.level > 0 && src.has(i.system.sourceItem) && i.system.prepared !== 2 && CONFIG.DND5E.spellcasting[i.system.method || "spell"]?.prepares);
}
/** A spellbook caster's whole book: the spells learned by level plus spells copied from scrolls and other books. */
function bookSpells(picks) {
	return [...new Set([...picks?.spells ?? [], ...picks?.copied ?? []])];
}
/**
* Prepared spells of a spellbook caster (Wizard): the player's choice, limited to spells still in the book and to the
* prepared limit; until the player chooses, the first spells in the book.
*/
function preparedFor(picks, caster) {
	const book = bookSpells(picks);
	const max = caster?.spells ?? 0;
	const chosen = Array.isArray(picks?.prepared) ? picks.prepared.filter((u) => book.includes(u)) : book;
	return new Set(chosen.slice(0, max));
}
/** Gold and hours to copy a spell into a spellbook (PHB: 50 gp and 2 hours per spell level). */
function copyCost(level) {
	return {
		gp: 50 * Math.max(level, 1),
		hours: 2 * Math.max(level, 1)
	};
}
/** Spell item data for the actor. */
async function spellItems(draft, casterList) {
	const out = [];
	for (const c of casterList) {
		const picks = draft.spells?.[c.key] ?? {};
		const book = c.spellbook != null;
		const prepared = book ? preparedFor(picks, c) : null;
		const cantrips = new Set(picks.cantrips ?? []);
		const uuids = [...picks.cantrips ?? [], ...book ? bookSpells(picks) : picks.spells ?? []];
		const docs = await Promise.all(uuids.map((u) => fromUuid(u)));
		for (const [n, uuid] of uuids.entries()) {
			const doc = docs[n];
			if (!doc) continue;
			const data = doc.toObject();
			delete data._id;
			data.system.method = c.method;
			data.system.prepared = !book || cantrips.has(uuid) || prepared.has(uuid) ? 1 : 0;
			data.system.sourceItem = `class:${c.identifier}`;
			data._stats = {
				...data._stats ?? {},
				compendiumSource: uuid
			};
			foundry.utils.setProperty(data, `flags.${MODULE_ID}.managed`, true);
			out.push(data);
		}
	}
	return out;
}
/** Spells allowed for a rule set, one per name: the character's own rule set's version first. */
function byRules(list, rules) {
	const best = new Map();
	for (const s of list) {
		const k = s.name.toLowerCase();
		const cur = best.get(k);
		if (!cur || cur.rules !== rules && s.rules === rules) best.set(k, s);
	}
	return [...best.values()];
}
/** The rules identity of a caster: its class, or "eldritch-knight" / "arcane-trickster" for the subclass casters. */
function swapIdent(caster) {
	const sub = caster.lists?.includes("wizard") && ["fighter", "rogue"].includes(caster.identifier) ? caster.identifier === "fighter" ? "eldritch-knight" : "arcane-trickster" : null;
	return sub ?? {
		mage: "wizard",
		priest: "cleric"
	}[caster.identifier] ?? caster.identifier;
}
/** What a caster may replace when it gains a level: { spell, cantrip } (booleans). */
function swapAllowance(caster) {
	const rules = caster.rules === "2024" ? 2024 : 2014;
	const ident = swapIdent(caster);
	const r = SWAP[rules][ident];
	return {
		spell: r?.[1] === "level",
		cantrip: rules === 2024 && !!caster.cantrips && (CANTRIP_SWAP_2024.has(ident) || [
			"eldritch-knight",
			"arcane-trickster",
			"monster-hunter"
		].includes(ident))
	};
}
/** Plain-language swap rule for a caster: { text, when: "level" | "rest" } or null. */
function swapRule(caster) {
	const rules = caster.rules === "2024" ? 2024 : 2014;
	const ident = swapIdent(caster);
	const r = SWAP[rules][ident];
	if (!r) return null;
	let text = r[0];
	if (rules === 2024 && CANTRIP_SWAP_2024.has(ident)) text += " You can also replace one cantrip when you gain a level.";
	if (rules === 2014 && caster.cantrips) text += " Cantrips are permanent (your GM may allow Cantrip Versatility at ability score levels).";
	return {
		text,
		when: r[1]
	};
}
var cache$1, SWAP, CANTRIP_SWAP_2024;
var init_spells = __esmMin((() => {
	init_util();
	init_books();
	cache$1 = null;
	SWAP = {
		2024: {
			bard: ["Whenever you gain a Bard level, you can replace one prepared spell.", "level"],
			sorcerer: ["Whenever you gain a Sorcerer level, you can replace one prepared spell.", "level"],
			warlock: ["Whenever you gain a Warlock level, you can replace one prepared spell.", "level"],
			"eldritch-knight": ["Whenever you gain a Fighter level, you can replace one prepared spell and one cantrip.", "level"],
			"arcane-trickster": ["Whenever you gain a Rogue level, you can replace one prepared spell and one cantrip (not Mage Hand).", "level"],
			"monster-hunter": ["Whenever you gain a Monster Hunter level, you can replace one prepared spell and one cantrip.", "level"],
			cleric: ["After a long rest you can change your whole prepared list.", "rest"],
			druid: ["After a long rest you can change your whole prepared list.", "rest"],
			wizard: ["After a long rest you can change which spellbook spells are prepared, and swap one cantrip.", "rest"],
			paladin: ["After a long rest you can replace one prepared spell.", "rest"],
			ranger: ["After a long rest you can replace one prepared spell.", "rest"],
			artificer: ["After a long rest you can change your prepared list.", "rest"]
		},
		2014: {
			bard: ["Whenever you gain a Bard level, you can replace one spell you know.", "level"],
			sorcerer: ["Whenever you gain a Sorcerer level, you can replace one spell you know.", "level"],
			warlock: ["Whenever you gain a Warlock level, you can replace one spell you know.", "level"],
			ranger: ["Whenever you gain a Ranger level, you can replace one spell you know.", "level"],
			"eldritch-knight": ["Whenever you gain a Fighter level, you can replace one spell you know.", "level"],
			"arcane-trickster": ["Whenever you gain a Rogue level, you can replace one spell you know.", "level"],
			cleric: ["After a long rest you can change your whole prepared list.", "rest"],
			druid: ["After a long rest you can change your whole prepared list.", "rest"],
			paladin: ["After a long rest you can change your whole prepared list.", "rest"],
			wizard: ["After a long rest you can change which spellbook spells are prepared.", "rest"],
			artificer: ["After a long rest you can change your prepared list.", "rest"]
		}
	};
	CANTRIP_SWAP_2024 = new Set([
		"bard",
		"cleric",
		"druid",
		"sorcerer",
		"warlock"
	]);
}));

// character-builder/scripts/describe.mjs
async function languageData() {
	if (!languages) {
		try {
			languages = await (await fetch(foundry.utils.getRoute(`modules/${MODULE_ID}/data/languages.json`))).json();
		} catch {
			languages = {};
		}
	}
	return languages;
}
async function pageHTML(uuid) {
	if (!uuid) return "";
	const page = await fromUuid(String(uuid).split("#")[0]).catch(() => null);
	return page?.text?.content ?? "";
}
async function itemDoc(uuid) {
	return uuid ? fromUuid(uuid).catch(() => null) : null;
}
/** Keep a description short: the first paragraphs up to about `max` characters of text. */
function short(html, max = 700) {
	const div = document.createElement("div");
	div.innerHTML = html;
	div.querySelectorAll("h1, h2, h3, img, table").forEach((e) => e.remove());
	let out = "";
	let n = 0;
	for (const p of div.children) {
		const t = p.textContent.trim();
		if (!t) continue;
		if (n && n + t.length > max) {
			out += "<p>…</p>";
			break;
		}
		out += p.outerHTML;
		n += t.length;
	}
	return out || div.innerHTML;
}
async function enrich(html) {
	if (!html) return "";
	const TE = foundry.applications.ux.TextEditor.implementation;
	return TE.enrichHTML(html, { secrets: false });
}
/**
* HTML describing one trait key ("skills:ath", "saves:con", "tool:art:smith", "weapon:mar:longsword", "armor:hvy:plate",
* "languages:standard:elvish") or "" when there is nothing useful to say.
*/
async function describeTrait(key) {
	if (!key) return "";
	if (cache.has(key)) return cache.get(key);
	const p = cache.set(key, build(key).catch((err) => {
		console.warn(`${MODULE_ID} | describe ${key}`, err);
		return "";
	})).get(key);
	return p;
}
async function build(key) {
	const C = CONFIG.DND5E;
	const parts = key.split(":");
	const kind = parts[0];
	const last = parts.at(-1);
	if (last === "*") return "";
	switch (kind) {
		case "skills": {
			const sk = C.skills[last];
			if (!sk) return "";
			const ab = C.abilities[sk.ability]?.label ?? sk.ability;
			return `<p><em>${ab} skill.</em></p>${short(await pageHTML(sk.reference))}`;
		}
		case "saves": {
			const ab = C.abilities[last]?.label ?? last;
			return `<p>Add your Proficiency Bonus to ${ab} saving throws.</p>`;
		}
		case "tool": {
			if (parts.length === 2 && C.toolTypes?.[last]) return `<p>Any one kind of ${C.toolTypes[last].toLowerCase?.() ?? last}.</p>`;
			const tool = C.tools?.[last];
			const doc = await itemDoc(tool?.id);
			if (!doc) return "";
			return short(await enrich(doc.system.description?.value ?? ""));
		}
		case "weapon": {
			if (parts.length === 2) return `<p>All ${(C.weaponProficiencies?.[last] ?? label$1(key)).toLowerCase()} weapons.</p>`;
			const doc = await itemDoc(C.weaponIds?.[last]);
			if (!doc) return "";
			const s = doc.system;
			const dmg = s.damage?.base ? `${s.damage.base.formula ?? ""} ${[...s.damage.base.types ?? []].map((t) => C.damageTypes[t]?.label ?? t).join("/")}` : "";
			const props = [...s.properties ?? []].map((pr) => C.itemProperties?.[pr]?.label ?? pr).filter(Boolean).join(", ");
			let html = `<p><strong>${doc.name}</strong>${dmg ? ` · ${dmg.trim()}` : ""}${props ? ` · ${props}` : ""}</p>`;
			const m = C.weaponMasteries?.[s.mastery];
			if (m) html += `<p><strong>Mastery: ${m.label}.</strong></p>${short(await pageHTML(m.reference), 400)}`;
			return html;
		}
		case "armor": {
			if (parts.length === 2) return `<p>${label$1(key)} armor.</p>`;
			const doc = await itemDoc(C.armorIds?.[last] ?? C.shieldIds?.[last]);
			if (!doc) return "";
			const a = doc.system.armor ?? {};
			return `<p><strong>${doc.name}</strong> · AC ${a.value ?? "?"}${a.dex != null ? ` (Dex max ${a.dex})` : ""}${doc.system.strength ? ` · Str ${doc.system.strength}` : ""}</p>`;
		}
		case "languages": {
			const data = await languageData();
			const slug = String(label$1(key)).slugify({ strict: true });
			const l = data[slug] ?? data[last];
			if (!l) return "";
			const bits = [
				l.origin && `<strong>Origin:</strong> ${l.origin}`,
				l.speakers?.length && `<strong>Typical speakers:</strong> ${l.speakers.join(", ")}`,
				l.script && `<strong>Script:</strong> ${l.script}`,
				l.type && `<em>${l.type.charAt(0).toUpperCase()}${l.type.slice(1)} language</em>`
			].filter(Boolean);
			return `<p>${bits.join(" · ")}</p>${l.note ? `<p>${l.note}</p>` : ""}`;
		}
		default: return "";
	}
}
/** A damage type by its label ("Fire") -> its rules text, or "". */
async function describeDamage(name) {
	const C = CONFIG.DND5E;
	const k = Object.keys(C.damageTypes).find((k) => C.damageTypes[k].label.toLowerCase() === String(name).toLowerCase());
	if (!k) return "";
	const key = `damage:${k}`;
	if (!cache.has(key)) cache.set(key, pageHTML(C.damageTypes[k].reference).then((h) => short(h, 400)).catch(() => ""));
	return cache.get(key);
}
/** dnd5e's own item tooltip for any item uuid (spells, feats, equipment). */
function itemTooltip(uuid) {
	if (!uuid) return "";
	const html = dnd5e.utils.loadingTooltip?.({ uuid }) ?? "";
	return html ? `data-tooltip-html="${foundry.utils.escapeHTML(html)}" data-tooltip-class="dnd5e2 dnd5e-tooltip item-tooltip document-tooltip" data-tooltip-direction="UP"` : "";
}
/** Hover descriptions for anything carrying data-desc (a trait key) or data-desc-damage (a damage type). */
function bindDescriptions(root) {
	root.addEventListener("pointerover", async (ev) => {
		const el = ev.target.closest("[data-desc], [data-desc-text], [data-desc-damage]");
		if (!el || el.contains(ev.relatedTarget) || el._cbTip) return;
		el._cbTip = true;
		const html = el.dataset.descText ?? (el.dataset.descDamage ? await describeDamage(el.dataset.descDamage) : await describeTrait(el.dataset.desc));
		el._cbTip = false;
		if (!html || !el.matches(":hover")) return;
		const box = document.createElement("div");
		box.className = "cb-tip";
		box.innerHTML = `<strong>${el.dataset.descTitle ?? el.textContent.trim()}</strong>${html}`;
		game.tooltip.activate(el, {
			html: box,
			cssClass: "cb-tooltip",
			direction: "UP"
		});
	});
	root.addEventListener("pointerout", (ev) => {
		const el = ev.target.closest("[data-desc], [data-desc-text], [data-desc-damage]");
		if (el && !el.contains(ev.relatedTarget) && game.tooltip.element === el) game.tooltip.deactivate();
	});
}
var cache, languages, label$1;
var init_describe = __esmMin((() => {
	init_util();
	cache = new Map();
	languages = null;
	label$1 = /* @__PURE__ */ __name((key) => dnd5e.documents.Trait.keyLabel(key) ?? key.split(":").pop(), "label");
}));

// character-builder/scripts/live.mjs
/** Tell the GM (and any watchers) what this builder shows. Throttled per actor. */
function broadcast(state) {
	const key = state.actorId;
	const payload = {
		type: "state",
		...state,
		userId: game.user.id,
		userName: game.user.name,
		at: Date.now()
	};
	const sig = JSON.stringify({
		...payload,
		at: 0
	});
	if (lastSent.get(key) === sig) return;
	lastSent.set(key, sig);
	liveState.set(key, payload);
	game.socket.emit(SOCKET$1, payload);
	Hooks.callAll(`${MODULE_ID}.live`, payload);
}
function receive(msg) {
	if (msg.type !== "state") return false;
	liveState.set(msg.actorId, msg);
	Hooks.callAll(`${MODULE_ID}.live`, msg);
	return true;
}
/** Builder status kept on the actor: draft, submitted, returned, approved, applied. */
function statusOf(actor) {
	const flag = actor.getFlag(MODULE_ID, "status");
	if (actor.getFlag("character-builder", "applied")) return flag || "applied";
	if (actor.items?.some((i) => i.type === "class") && ![
		"submitted",
		"returned",
		"approved"
	].includes(flag)) return "sheet";
	if (flag) return flag;
	if (!actor.getFlag("character-builder", "draft") && actor.system?.details?.level) return "sheet";
	return "draft";
}
/** Players who own the actor (not GMs). */
function playersOf(actor) {
	return game.users.filter((u) => !u.isGM && actor.testUserPermission(u, "OWNER"));
}
var SOCKET$1, liveState, lastSent, STATUS_LABEL;
var init_live = __esmMin((() => {
	init_util();
	SOCKET$1 = `module.${MODULE_ID}`;
	liveState = new Map();
	lastSent = new Map();
	STATUS_LABEL = {
		draft: "Building",
		submitted: "Waiting for GM",
		returned: "Sent back",
		approved: "Approved",
		applied: "In play",
		sheet: "Made on the sheet"
	};
}));

// character-builder/scripts/equipment.mjs
async function baseItem(uuid) {
	if (!baseIndex.has(uuid)) baseIndex.set(uuid, fromUuid(uuid));
	return baseIndex.get(uuid);
}
/** Items a category entry ("any martial weapon", "a gaming set", "a holy symbol") can become. */
async function categoryOptions(entry) {
	const C = CONFIG.DND5E;
	const key = entry.key ?? "";
	let ids = {};
	if (entry.type === "weapon") ids = C.weaponIds;
	else if (entry.type === "armor") ids = C.armorIds;
	else if (entry.type === "tool") ids = C.toolIds;
	else if (entry.type === "focus") ids = C.focusTypes[key]?.itemIds ?? {};
	if (ids[key]) return [await describe(ids[key])].filter(Boolean);
	const out = [];
	for (const d of await Promise.all(Object.values(ids).map(describe))) {
		if (!d) continue;
		const t = d.typeValue ?? "";
		const ok = entry.type === "focus" ? true : entry.type === "weapon" ? !key || key === "sim" && t.startsWith("simple") || key === "mar" && t.startsWith("martial") || t === key : entry.type === "armor" ? !key || t === key : entry.type === "tool" ? !key || t === key : false;
		if (ok) out.push(d);
	}
	return out.sort((a, b) => a.name.localeCompare(b.name));
}
async function describe(uuid) {
	const doc = await baseItem(uuid);
	if (!doc) return null;
	return {
		uuid: doc.uuid ?? uuid,
		name: doc.name,
		img: doc.img,
		typeValue: doc.system?.type?.value
	};
}
/** The class (original class only) and background that bring starting equipment. */
async function sources(draft, loadItem) {
	const out = [];
	const cls = draft.classes?.[0];
	if (cls?.uuid) out.push({
		key: "class",
		doc: await loadItem(cls.uuid)
	});
	if (draft.background) out.push({
		key: "background",
		doc: await loadItem(draft.background)
	});
	return out.filter((s) => s.doc).map((s) => ({
		...s,
		label: s.doc.name,
		entries: (s.doc.system.startingEquipment ?? []).filter((e) => !e.group).sort((a, b) => a.sort - b.sort),
		wealth: s.doc.system.wealth || ""
	}));
}
/** Walk the entries with the player's picks: { items: [{uuid, count}], currency: {gp: n}, open: number }. */
function resolve(entries, pick = {}) {
	const items = [];
	const currency = {};
	let open = 0;
	const walk = (list) => {
		for (const e of list) {
			if (e.type === "OR") {
				const kids = e.children;
				const chosen = kids.find((k) => k._id === pick.or?.[e._id]) ?? (kids.length === 1 ? kids[0] : null);
				if (!chosen) {
					open += 1;
					continue;
				}
				walk([chosen]);
			} else if (e.type === "AND") walk(e.children);
			else if (e.type === "linked") items.push({
				uuid: e.key,
				count: e.count || 1
			});
			else if (e.type === "currency") currency[e.key] = (currency[e.key] ?? 0) + (e.count || 0);
			else {
				const uuid = pick.cat?.[e._id];
				if (uuid) items.push({
					uuid,
					count: e.count || 1
				});
				else open += 1;
			}
		}
	};
	walk(entries);
	return {
		items,
		currency,
		open
	};
}
/** Item data and currency to add to the actor for the chosen equipment. */
async function equipmentData(srcs, draft) {
	const items = [];
	const currency = {};
	for (const s of srcs) {
		if (draft.skipped?.includes(`equip|${s.key}`)) continue;
		const pick = draft.equipment?.[s.key] ?? {};
		if (pick.mode === "gold") {
			const gp = Number(pick.gold ?? s.wealth);
			if (gp) currency.gp = (currency.gp ?? 0) + gp;
			continue;
		}
		const r = resolve(s.entries, pick);
		for (const [k, v] of Object.entries(r.currency)) currency[k] = (currency[k] ?? 0) + v;
		const docs = await Promise.all(r.items.map((it) => fromUuid(it.uuid)));
		for (const [n, it] of r.items.entries()) {
			const doc = docs[n];
			if (!doc) continue;
			const data = doc.toObject();
			delete data._id;
			data.system.quantity = (data.system.quantity ?? 1) * it.count;
			if (["weapon", "equipment"].includes(data.type) && ("equipped" in (data.system ?? {}) || data.type === "weapon")) data.system.equipped = true;
			data._stats = {
				...data._stats ?? {},
				compendiumSource: it.uuid
			};
			foundry.utils.setProperty(data, `flags.${MODULE_ID}.managed`, true);
			items.push(data);
		}
	}
	return {
		items,
		currency
	};
}
var baseIndex;
var init_equipment = __esmMin((() => {
	init_util();
	baseIndex = new Map();
}));

// character-builder/scripts/overview.mjs
/**
* Everything the overview shows, from a preview actor and its timeline.
* @param {Actor} a            The previewed actor.
* @param {object} result      The preview result ({ timeline }).
* @param {object} draft       The draft that produced it (for ASI/feat picks).
* @param {object[]} [ladder]  Character level -> class (plans), to order levels by character level.
*/
function summarize(a, result, draft, ladder = null, nameOf = () => null) {
	if (!a) return null;
	const sys = a.system;
	const classes = Object.values(a.classes ?? {});
	const skills = Object.entries(sys.skills ?? {}).filter(([, s]) => s.value >= 1).map(([k, s]) => ({
		name: CONFIG.DND5E.skills[k]?.label ?? k,
		expert: s.value >= 2
	})).sort((x, y) => x.name.localeCompare(y.name));
	const tools = Object.entries(sys.tools ?? {}).filter(([, t]) => t.value >= 1).map(([k, t]) => ({
		name: label("tool", k),
		expert: t.value >= 2
	}));
	const set = (v) => [...v?.value ?? []];
	const feats = a.items.filter((i) => i.type === "feat" && ["feat"].includes(i.system?.type?.value)).map((i) => i.name);
	const spells = {};
	for (const sp of a.items.filter((i) => i.type === "spell")) (spells[sp.system.level] ??= new Set()).add(sp.name);
	const rows = new Map();
	const keyOf = (ident, lvl) => `${ident ?? ""}|${lvl}`;
	for (const e of result?.timeline ?? []) {
		if (e.tab !== "class" || !e.level) continue;
		const k = keyOf(e.classIdentifier, e.level);
		const row = rows.get(k) ?? {
			ident: e.classIdentifier,
			level: e.level,
			gains: [],
			picks: []
		};
		if (e.kind === "grant") {
			for (const it of e.items ?? []) if (it.type !== "spell" && !row.gains.includes(it.name)) row.gains.push(it.name);
		} else if (e.kind === "asi") {
			const pick = draft?.choices?.[e.key];
			if (pick?.type === "feat" && pick.uuid) row.picks.push(`Feat: ${nameOf(pick.uuid) ?? "chosen feat"}`);
			else {
				const inc = Object.entries(pick?.assignments ?? e.assignments ?? {}).filter(([, v]) => v).map(([ab, v]) => `${signed(v)} ${abilityAbbr(ab)}`);
				if (inc.length) row.picks.push(`Ability scores: ${inc.join(", ")}`);
			}
		} else if (e.picked?.length) {
			const names = e.picked.map((v) => e.options?.find((o) => o.value === v)?.label ?? nameOf(v) ?? label("skills", v));
			row.picks.push(`${e.title}: ${names.join(", ")}`);
		}
		rows.set(k, row);
	}
	const className = (ident) => classes.find((c) => c.identifier === ident)?.name ?? "";
	let levels;
	if (ladder?.length) {
		levels = ladder.map((l) => ({
			charLevel: l.level,
			cls: className(l.ident),
			...rows.get(keyOf(l.ident, l.classLevel)) ?? {
				level: l.classLevel,
				gains: [],
				picks: []
			}
		}));
	} else {
		levels = [...rows.values()].sort((x, y) => x.ident === y.ident ? x.level - y.level : 0).map((r) => ({
			...r,
			cls: className(r.ident)
		}));
	}
	return {
		name: a.name,
		level: sys.details.level,
		classes: classes.map((c) => ({
			name: c.name,
			levels: c.system.levels,
			subclass: c.subclass?.name ?? null
		})),
		species: sys.details.race?.name ?? a.items.find((i) => i.type === "race")?.name ?? "",
		background: sys.details.background?.name ?? a.items.find((i) => i.type === "background")?.name ?? "",
		abilities: Object.fromEntries(ABILITIES.map((k) => [k, sys.abilities[k]?.value ?? 10])),
		saves: ABILITIES.filter((k) => sys.abilities[k]?.proficient),
		hp: sys.attributes.hp.max,
		ac: sys.attributes.ac.value,
		prof: sys.attributes.prof,
		speed: sys.attributes.movement?.speeds?.walk ?? sys.attributes.movement?.walk ?? 0,
		skills,
		tools,
		languages: set(sys.traits?.languages).map((k) => label("languages", k)),
		weapons: set(sys.traits?.weaponProf).map((k) => label("weapon", k)),
		armor: set(sys.traits?.armorProf).map((k) => label("armor", k)),
		resist: set(sys.traits?.dr),
		feats,
		spells,
		levels
	};
}
/** One overview column; `base` (the current build) marks what changed. */
function column(s, title, base = null) {
	if (!s) return `<div class="cb-ov-col"><h4>${esc(title)}</h4><p class="cb-hint"><i class="fa-solid fa-spinner fa-spin"></i> Working it out…</p></div>`;
	const diff = (v, b) => base && b !== undefined && v !== b ? `<em class="cb-ov-diff">${signed(v - b)}</em>` : "";
	const newIn = (list, baseList, fn = (x) => x) => list.map((x) => {
		const n = fn(x);
		const isNew = base && !baseList.map(fn).includes(n);
		return `<span class="cb-chip ${isNew ? "cb-ov-new" : ""}">${esc(n)}${x.expert ? ` <i class="fa-solid fa-star" data-tooltip="Expertise"></i>` : ""}</span>`;
	}).join("") || `<span class="cb-dimtext">None</span>`;
	const abil = ABILITIES.map((k) => `<div class="cb-ov-ab"><span>${abilityAbbr(k)}</span><strong>${s.abilities[k]}</strong><em>${signed(mod(s.abilities[k]))}</em>${diff(s.abilities[k], base?.abilities[k])}</div>`).join("");
	const classes = s.classes.map((c) => `${esc(c.name)} ${c.levels}${c.subclass ? ` <span class="cb-dimtext">(${esc(c.subclass)})</span>` : ""}`).join(" / ");
	const spellLv = Object.keys(s.spells).map(Number).sort((x, y) => x - y);
	const spells = spellLv.map((l) => `<div class="cb-ov-row"><span class="cb-ov-key">${l ? `Level ${l}` : "Cantrips"}</span><span>${[...s.spells[l]].sort().map((n) => {
		const isNew = base && !base.spells[l]?.has(n);
		return `<span class="cb-chip ${isNew ? "cb-ov-new" : ""}">${esc(n)}</span>`;
	}).join("")}</span></div>`).join("");
	const levels = s.levels.filter((l) => l.gains.length || l.picks.length).map((l) => `<div class="cb-ov-level">
      <span class="cb-level-num">${l.charLevel ?? l.level}</span>
      <div><strong>${esc(l.cls)} ${l.level}</strong>${l.gains.length ? `<div class="cb-dimtext">${esc(l.gains.join(", "))}</div>` : ""}
      ${l.picks.map((p) => `<div class="cb-ov-pick"><i class="fa-solid fa-check"></i> ${esc(p)}</div>`).join("")}</div></div>`).join("");
	return `<div class="cb-ov-col">
    <h4>${esc(title)}</h4>
    <div class="cb-ov-head"><strong>Level ${s.level}</strong> · ${classes || "No class"}</div>
    <div class="cb-dimtext">${esc([s.species, s.background].filter(Boolean).join(" · "))}</div>
    <div class="cb-ov-abils">${abil}</div>
    <div class="cb-ov-stats">
      <span><b>HP</b> ${s.hp}${diff(s.hp, base?.hp)}</span><span><b>AC</b> ${s.ac}${diff(s.ac, base?.ac)}</span>
      <span><b>Prof</b> ${signed(s.prof)}</span><span><b>Speed</b> ${s.speed} ft</span></div>
    <div class="cb-ov-row"><span class="cb-ov-key">Saves</span><span>${newIn(s.saves, base?.saves ?? [], (k) => abilityAbbr(k))}</span></div>
    <div class="cb-ov-row"><span class="cb-ov-key">Skills</span><span>${newIn(s.skills, base?.skills ?? [], (x) => x.name)}</span></div>
    ${s.tools.length || base?.tools.length ? `<div class="cb-ov-row"><span class="cb-ov-key">Tools</span><span>${newIn(s.tools, base?.tools ?? [], (x) => x.name)}</span></div>` : ""}
    <div class="cb-ov-row"><span class="cb-ov-key">Languages</span><span>${newIn(s.languages, base?.languages ?? [])}</span></div>
    <div class="cb-ov-row"><span class="cb-ov-key">Weapons</span><span>${newIn(s.weapons, base?.weapons ?? [])}</span></div>
    <div class="cb-ov-row"><span class="cb-ov-key">Armor</span><span>${newIn(s.armor, base?.armor ?? [])}</span></div>
    ${s.resist.length ? `<div class="cb-ov-row"><span class="cb-ov-key">Resistances</span><span>${newIn(s.resist.map((r) => CONFIG.DND5E.damageTypes[r]?.label ?? r), (base?.resist ?? []).map((r) => CONFIG.DND5E.damageTypes[r]?.label ?? r))}</span></div>` : ""}
    <div class="cb-ov-row"><span class="cb-ov-key">Feats</span><span>${newIn(s.feats, base?.feats ?? [])}</span></div>
    ${spells ? `<h5>Spells</h5>${spells}` : ""}
    ${levels ? `<h5>Level by level</h5><div class="cb-ov-levels">${levels}</div>` : ""}
  </div>`;
}
var label;
var init_overview = __esmMin((() => {
	init_util();
	label = (kind, k) => {
		try {
			return dnd5e.documents.Trait.keyLabel(`${kind}:${k}`) ?? k;
		} catch {
			return k;
		}
	};
}));

// character-builder/scripts/walkthrough.mjs
/** The steps. `tab`: switch to it first (skipped if the character doesn't have that tab). `target`: CSS selector to ring. */
function steps(app) {
	const has = (id) => app.tabIds.includes(id);
	const out = [
		{
			title: "Welcome to the Character Builder",
			text: "This is where you make your character and level them up. Everything saves as you go, so you can close the window and come back. This tour takes a minute; close it any time."
		},
		{
			target: ".cb-summary",
			title: "Your character at a glance",
			text: "The strip at the top updates as you choose: name, species, background, classes, hit points, AC and ability scores. A number flashes gold when a choice changes it."
		},
		{
			target: ".cb-tabs",
			title: "The tabs",
			text: "Work down the tabs in any order. A red number on a tab means choices are still open there. Your GM may leave a note on a tab: it shows as a speech bubble."
		},
		{
			tab: "home",
			target: ".cb-main",
			title: "Preferences",
			text: "Pick the rules (2014 or 2024, if your GM allows both) and how hit points are worked out. The books your GM has switched on decide what you can choose."
		},
		{
			tab: "class",
			target: ".cb-main",
			title: "Class",
			text: "Choose a class and your starting level, then the class's choices: subclass, skills, fighting style and so on. You can add a second class here to multiclass."
		},
		{
			tab: "background",
			target: ".cb-main",
			title: "Background",
			text: "Your background gives skills, tools, often a feat, and (in 2024 rules) the ability score increases. Open choices show as cards to pick from."
		},
		{
			tab: "species",
			target: ".cb-main",
			title: "Species",
			text: "Pick your species and any lineage or size choices. Species spells and traits show what they do on each option."
		},
		{
			tab: "abilities",
			target: ".cb-main",
			title: "Abilities",
			text: "Set your six ability scores with the methods your GM allows (point buy, standard array, rolling). Bonuses from your background or species are added for you."
		},
		{
			tab: "spells",
			target: ".cb-main",
			title: "Spells",
			text: "If you cast spells, choose cantrips and spells here. Click Read (the open book) or a spell's name to see the full spell beside the list; filters narrow it by level, school and more. The counter shows how many you can have."
		},
		{
			tab: "equipment",
			target: ".cb-main",
			title: "Equipment",
			text: "Take your class and background's starting equipment, or the gold instead."
		},
		{
			tab: "description",
			target: ".cb-main",
			title: "Description",
			text: "Name, portrait, appearance, personality and backstory. All optional, all editable later on the sheet."
		},
		{
			tab: "finish",
			target: ".cb-main",
			title: "Finish",
			text: app.needsApproval ? "Check the summary, then Submit to GM. Your GM approves the build or sends it back with notes on the tabs that need a change." : "Check the summary, then Apply to character: the builder fills in your sheet."
		}
	];
	if (has("plan")) out.push({
		tab: "plan",
		target: ".cb-main",
		title: "Plan",
		text: "Optional: sketch out future levels (which class, which feats and spells). Level Up then points out what you planned."
	});
	if (has("levelup")) out.push({
		tab: "levelup",
		target: ".cb-main",
		title: "Level Up",
		text: "Once your character is in play, level up here. A snapshot is saved before every level, so a level can be undone."
	});
	else out.push({
		target: ".cb-tabs",
		title: "After you're done",
		text: "Once your character is on the sheet, a Level Up tab appears here (and a Retrain tab if your GM allows retraining). Open the builder from your sheet whenever you gain a level."
	});
	if (has("retrain")) out.push({
		tab: "retrain",
		target: ".cb-main",
		title: "Retrain",
		text: "Change an earlier choice, such as a feat, a fighting style or a spell, as your GM's retraining rule allows."
	});
	out.push({
		target: ".cb-tour-btn",
		title: "That's it",
		text: "Press Walkthrough any time to see this again."
	});
	return out.filter((s) => !s.tab || has(s.tab));
}
var esc$1, Walkthrough;
var init_walkthrough = __esmMin((() => {
	esc$1 = /* @__PURE__ */ __name((s) => foundry.utils.escapeHTML(String(s ?? "")), "esc");
	Walkthrough = class {
		/** @param {object} app  the CharacterBuilder: needs element, tab, tabIds, needsApproval, showTab(id) */
		constructor(app) {
			this.app = app;
			this.steps = steps(app);
			this.i = 0;
			this.startTab = app.tab;
			this.onKey = (ev) => {
				if (ev.key === "Escape") {
					ev.stopPropagation();
					this.close();
				}
			};
		}
		async start() {
			document.addEventListener("keydown", this.onKey, true);
			await this.show();
		}
		async show() {
			const s = this.steps[this.i];
			if (s.tab && this.app.tab !== s.tab) {
				this.busy = true;
				this.layer?.querySelectorAll("[data-tour]").forEach((b) => b.disabled = true);
				try {
					await this.app.showTab(s.tab);
				} finally {
					this.busy = false;
				}
			}
			this.draw(s);
		}
		draw(s) {
			const root = this.app.element?.querySelector(".window-content");
			if (!root) return this.close();
			this.layer?.remove();
			const layer = this.layer = document.createElement("div");
			layer.className = `cb-tour ${s.target ? "" : "cb-tour-dim"}`;
			const target = s.target ? root.querySelector(s.target) : null;
			const box = root.getBoundingClientRect();
			let ring = "";
			if (target) {
				const r = target.getBoundingClientRect();
				ring = `<div class="cb-tour-ring" style="left:${r.left - box.left - 4}px;top:${r.top - box.top - 4}px;width:${r.width + 8}px;height:${r.height + 8}px"></div>`;
			}
			const last = this.i === this.steps.length - 1;
			layer.innerHTML = `${ring}<div class="cb-tour-card" role="dialog" aria-label="${esc$1(s.title)}">
      <div class="cb-tour-step">${this.i + 1} of ${this.steps.length}</div>
      <h3>${esc$1(s.title)}</h3><p>${esc$1(s.text)}</p>
      <div class="cb-tour-buttons">
        <button type="button" class="cui-btn cb-btn cb-ghost" data-tour="close">Close</button>
        <span class="cb-spacer"></span>
        ${this.i ? `<button type="button" class="cui-btn cb-btn" data-tour="back"><i class="fa-solid fa-arrow-left"></i> Back</button>` : ""}
        <button type="button" class="cui-btn cb-btn cb-primary" data-tour="${last ? "close" : "next"}">${last ? "Done" : `Next <i class="fa-solid fa-arrow-right"></i>`}</button>
      </div></div>`;
			root.append(layer);
			this.place(layer.querySelector(".cb-tour-card"), target, box);
			layer.addEventListener("click", (ev) => {
				const b = ev.target.closest("[data-tour]");
				if (!b || this.busy && b.dataset.tour !== "close") return;
				if (b.dataset.tour === "close") return this.close();
				this.i = Math.max(0, Math.min(this.steps.length - 1, this.i + (b.dataset.tour === "next" ? 1 : -1)));
				this.show();
			});
			layer.querySelector("[data-tour=next], [data-tour=close]:last-child")?.focus();
		}
		/** Put the card beside the target where there's room, else centred. */
		place(card, target, box) {
			const cw = card.offsetWidth;
			const ch = card.offsetHeight;
			const pad = 14;
			let left = (box.width - cw) / 2;
			let top = (box.height - ch) / 2;
			if (target) {
				const r = target.getBoundingClientRect();
				const tl = r.left - box.left;
				const tt = r.top - box.top;
				if (tl + r.width + pad + cw < box.width) {
					left = tl + r.width + pad;
					top = tt + 10;
				} else if (tt + r.height + pad + ch < box.height) {
					left = tl + 10;
					top = tt + r.height + pad;
				} else if (r.width > box.width * .5) {
					left = box.width - cw - 24;
					top = box.height - ch - 24;
				}
			}
			card.style.left = `${Math.max(8, Math.min(left, box.width - cw - 8))}px`;
			card.style.top = `${Math.max(8, Math.min(top, box.height - ch - 8))}px`;
		}
		/** Redraw after the builder re-renders (the ring follows the new layout). */
		refresh() {
			if (this.layer) this.draw(this.steps[this.i]);
		}
		close({ restoreTab = true } = {}) {
			document.removeEventListener("keydown", this.onKey, true);
			this.layer?.remove();
			this.layer = null;
			if (this.app.tour === this) this.app.tour = null;
			if (restoreTab && this.startTab && this.app.tab !== this.startTab && this.app.tabIds.includes(this.startTab)) this.app.showTab(this.startTab);
		}
	};
}));

// character-builder/scripts/randomize.mjs
/** n distinct items from a list, in random order. */
function sample(list, n, rng = Math.random) {
	const pool = [...list];
	const out = [];
	while (out.length < n && pool.length) out.push(pool.splice(randInt(pool.length, rng), 1)[0]);
	return out;
}
/** Can Randomize answer this choice? (Free-text steps and unsupported ones need a person.) */
function canFill(c) {
	if (c.kind === "asi") return true;
	if ([
		"trait",
		"items",
		"subclass",
		"ability",
		"size",
		"open"
	].includes(c.kind)) return (c.options?.length ?? 0) > 0;
	return false;
}
/**
* Answer one choice in `choices` (the draft's choices, keyed by choice key).
* Fill: only what's open (picks still on offer are kept). Reroll: a fresh answer.
* @returns {boolean} whether the stored answer changed
*/
function fillChoice(choices, c, { reroll = false, rng = Math.random } = {}) {
	if (!canFill(c)) return false;
	const before = JSON.stringify(choices[c.key] ?? null);
	const values = (c.options ?? []).map((o) => o.value);
	if (c.kind === "asi") {
		if (!reroll && c.done) return false;
		const cur = choices[c.key] ?? {};
		const feats = (c.feats ?? []).map((f) => f.value ?? f.uuid).filter(Boolean);
		const wantFeat = c.allowFeat && feats.length && (reroll ? rng() < .5 : cur.type === "feat" || !Object.keys(cur.assignments ?? {}).length && rng() < .5);
		if (wantFeat) {
			if (reroll || !cur.uuid) choices[c.key] = {
				type: "feat",
				uuid: randomOf(feats, rng)
			};
		} else {
			const asg = reroll ? {} : { ...cur.type === "asi" ? cur.assignments ?? {} : {} };
			let left = (c.points ?? 2) - Object.values(asg).reduce((s, v) => s + (Number(v) || 0), 0);
			const abilities = c.abilities?.length ? c.abilities : ABILITIES;
			while (left > 0) {
				const ok = abilities.filter((a) => (asg[a] ?? 0) < (c.cap ?? 2) && (Number(c.scores?.[a]) || 0) + (asg[a] ?? 0) < 20);
				if (!ok.length) break;
				const a = randomOf(ok, rng);
				asg[a] = (asg[a] ?? 0) + 1;
				left--;
			}
			choices[c.key] = {
				type: "asi",
				assignments: asg
			};
		}
	} else if ([
		"subclass",
		"ability",
		"size"
	].includes(c.kind)) {
		const cur = choices[c.key];
		if (reroll || !values.includes(Array.isArray(cur) ? cur[0] : cur)) choices[c.key] = randomOf(values, rng);
	} else {
		const count = Math.max(0, Number(c.count) || 0);
		const keep = reroll ? [] : (c.picked ?? []).filter((v) => values.includes(v)).slice(0, count);
		const add = sample(values.filter((v) => !keep.includes(v)), count - keep.length, rng);
		choices[c.key] = [...keep, ...add];
	}
	return JSON.stringify(choices[c.key] ?? null) !== before;
}
/** Point buy: spend what's left of the 27 points at random (from 8s on a reroll). */
function randomPointBuy(scores = {}, { reroll = false, rng = Math.random } = {}) {
	const out = Object.fromEntries(ABILITIES.map((a) => [a, reroll ? 8 : Math.min(15, Math.max(8, Number(scores[a]) || 8))]));
	const spent = () => ABILITIES.reduce((n, a) => n + POINT_COST[out[a]], 0);
	for (;;) {
		const left = 27 - spent();
		const ok = ABILITIES.filter((a) => out[a] < 15 && POINT_COST[out[a] + 1] - POINT_COST[out[a]] <= left);
		if (!ok.length) break;
		out[randomOf(ok, rng)]++;
	}
	return out;
}
/** Deal a pool of scores (by index) to the abilities: the unassigned ones only, or all of them on a reroll. */
function randomAssign(pool, assign = {}, { reroll = false, rng = Math.random } = {}) {
	const out = {};
	const used = new Set();
	if (!reroll) for (const a of ABILITIES) {
		const i = assign[a];
		if (i === undefined || i === null || used.has(i) || pool[i] === undefined) continue;
		out[a] = i;
		used.add(i);
	}
	const free = sample(pool.map((_, i) => i).filter((i) => !used.has(i)), pool.length, rng);
	for (const a of ABILITIES) if (out[a] === undefined && free.length) out[a] = free.shift();
	return out;
}
/** Two crossing lines of the 3×3 grid, at random. */
function randomLines(rng = Math.random) {
	const ids = Object.keys(LINES);
	const a = randomOf(ids, rng);
	return [a, randomOf(ids.filter((b) => intersection(a, b) !== null), rng)];
}
/**
* Pick spells for one caster at random. `pool(level)` lists the spells it can take at a level ({ uuid, name, level });
* `skip` holds names it already has from features; `keep` (on a reroll) uuids to keep, such as spells already on the
* sheet at level up. Returns the caster's new picks.
*/
function randomSpells(caster, picks = {}, pool, { reroll = false, skip = new Set(), keep = new Set(), rng = Math.random } = {}) {
	const next = { ...picks };
	const book = caster.spellbook != null;
	const kinds = [[
		"cantrips",
		caster.cantrips || 0,
		[0]
	], [
		"spells",
		caster.spellbook ?? caster.spells ?? 0,
		Array.from({ length: Math.max(0, caster.maxLevel || 0) }, (_, i) => i + 1)
	]];
	for (const [kind, max, levels] of kinds) {
		if (!max || !levels.length) continue;
		const cur = (picks[kind] ?? []).filter((u) => !reroll || keep.has(u));
		const other = new Set(kind === "spells" ? picks.copied ?? [] : []);
		const options = levels.flatMap((l) => pool(l)).filter((s) => !cur.includes(s.uuid) && !other.has(s.uuid) && !skip.has(s.name));
		next[kind] = [...cur, ...sample(options.map((s) => s.uuid), Math.max(0, max - cur.length), rng)];
	}
	if (book && (reroll || !Array.isArray(picks.prepared))) {
		const all = [...new Set([...next.spells ?? [], ...next.copied ?? []])];
		next.prepared = sample(all, Math.min(caster.spells ?? 0, all.length), rng);
	}
	return next;
}
var randInt, randomOf;
var init_randomize = __esmMin((() => {
	init_util();
	init_abilities();
	randInt = (n, rng = Math.random) => Math.floor(rng() * n);
	randomOf = (list, rng = Math.random) => list.length ? list[randInt(list.length, rng)] : undefined;
}));

// character-builder/scripts/plans.mjs
function readPlans(actor) {
	const raw = actor.getFlag(MODULE_ID, "plans");
	let p = null;
	if (typeof raw === "string") {
		try {
			p = JSON.parse(raw);
		} catch {
			p = null;
		}
	}
	return {
		active: p?.active ?? null,
		list: Array.isArray(p?.list) ? p.list : []
	};
}
function writePlans(actor, plans) {
	return actor.setFlag(MODULE_ID, "plans", JSON.stringify(plans));
}
function newPlan(name, draft) {
	return {
		id: foundry.utils.randomID(),
		name,
		created: Date.now(),
		levels: {},
		choices: {},
		spellsAt: {}
	};
}
/** The character level the draft (or applied build) is at. */
function draftLevel(draft) {
	return (draft.classes ?? []).reduce((n, c) => n + (c.levels ?? 0), 0);
}
/** Planned class per character level, from the level after the build up to the plan's last level. */
function plannedLevels(plan, from) {
	const out = [];
	const last = Math.max(0, ...Object.keys(plan?.levels ?? {}).map(Number));
	for (let l = from + 1; l <= last; l++) {
		if (!plan.levels[l]) break;
		out.push({
			level: l,
			uuid: plan.levels[l]
		});
	}
	return out;
}
/** The build at the end of the plan: today's classes plus every planned level (new classes in the order they're taken). */
function planClasses(draft, plan) {
	const classes = (draft.classes ?? []).map((c) => ({ ...c }));
	for (const { uuid } of plannedLevels(plan, draftLevel(draft))) {
		const c = classes.find((x) => x.uuid === uuid);
		if (c) c.levels += 1;
		else classes.push({
			uuid,
			levels: 1
		});
	}
	return classes;
}
/** Class level reached at each planned character level: [{ level, uuid, classLevel }]. */
function planLadder(draft, plan) {
	const counts = Object.fromEntries((draft.classes ?? []).map((c) => [c.uuid, c.levels]));
	return plannedLevels(plan, draftLevel(draft)).map((p) => ({
		...p,
		classLevel: counts[p.uuid] = (counts[p.uuid] ?? 0) + 1
	}));
}
/**
* A draft that runs the whole plan: the real build's picks, overlaid with the plan's picks.
* Spells: today's spells plus every level's planned spells.
*/
function planDraft(draft, plan) {
	const d = foundry.utils.deepClone(draft);
	d.classes = planClasses(draft, plan);
	d.choices = {
		...draft.choices ?? {},
		...foundry.utils.deepClone(plan.choices ?? {})
	};
	d.spells = foundry.utils.deepClone(draft.spells ?? {});
	for (const byClass of Object.values(plan.spellsAt ?? {})) {
		for (const [k, kinds] of Object.entries(byClass ?? {})) {
			d.spells[k] ??= {};
			for (const [kind, list] of Object.entries(kinds ?? {})) d.spells[k][kind] = [...new Set([...d.spells[k][kind] ?? [], ...list])];
		}
	}
	d.hp = { method: "avg" };
	return d;
}
/** Store back only what the plan adds: picks that differ from the real build. (Spells are written per level directly.) */
function syncPlan(plan, pd, draft) {
	const base = draft.choices ?? {};
	plan.choices = Object.fromEntries(Object.entries(pd.choices ?? {}).filter(([k, v]) => v !== undefined && JSON.stringify(base[k]) !== JSON.stringify(v)));
	delete plan.spells;
	plan.updated = Date.now();
}
/** Spells a plan picked for one caster at one character level: { cantrips: [], spells: [] }. */
function plannedSpellsAt(plan, level, key) {
	const p = plan?.spellsAt?.[level]?.[key] ?? {};
	return {
		cantrips: p.cantrips ?? [],
		spells: p.spells ?? []
	};
}
/** Every spell a plan picked for one caster before a character level, with the level it was planned for. */
function plannedSpellsBefore(plan, level, key) {
	const out = [];
	for (const [l, byClass] of Object.entries(plan?.spellsAt ?? {})) {
		if (Number(l) >= level) continue;
		for (const u of [...byClass?.[key]?.cantrips ?? [], ...byClass?.[key]?.spells ?? []]) out.push({
			uuid: u,
			level: Number(l)
		});
	}
	return out;
}
/** The values a plan picked for one choice key, as a flat list (feat uuids, trait keys, option uuids...). */
function plannedValues(plan, key) {
	const v = plan?.choices?.[key];
	if (v === undefined || v === null) return null;
	if (Array.isArray(v)) return v;
	if (typeof v === "string") return [v];
	if (v.type === "feat") return v.uuid ? [v.uuid] : [];
	return [];
}
var init_plans = __esmMin((() => {
	init_util();
}));

// character-builder/scripts/builder.mjs
var builder_exports = /* @__PURE__ */ __exportAll({
	CharacterBuilder: () => CharacterBuilder,
	emptyDraft: () => emptyDraft,
	readDraft: () => readDraft$1,
	refreshContent: () => refreshContent,
	writeDraft: () => writeDraft
});
/**
* The draft is stored as a JSON string: choice keys are compendium UUIDs, and Foundry would expand
* their dots into nested objects if they were saved as plain flag keys.
*/
function readDraft$1(actor) {
	const raw = actor.getFlag(MODULE_ID, "draft");
	if (typeof raw === "string") {
		try {
			return JSON.parse(raw);
		} catch {
			return null;
		}
	}
	return raw ? {
		...raw,
		choices: {}
	} : null;
}
function writeDraft(actor, draft) {
	return actor.setFlag(MODULE_ID, "draft", JSON.stringify(draft));
}
function emptyDraft(actor) {
	return {
		v: 1,
		rules: setting$1("allowedRules") === "2014" ? "2014" : "2024",
		species: null,
		background: null,
		classes: [],
		choices: {},
		skipped: [],
		abilities: { method: firstAllowedMethod() },
		base: {},
		hp: { method: setting$1("hpMethod") === "choice" ? "avg" : setting$1("hpMethod") ?? "avg" },
		details: {
			name: actor?.name ?? "",
			img: actor?.img ?? ""
		}
	};
}
function firstAllowedMethod() {
	const allowed = [...setting$1("abilityMethods") ?? Object.keys(METHODS)];
	return Object.keys(METHODS).find((m) => allowed.includes(m)) ?? "pointbuy";
}
function refreshContent() {
	clearContent();
	clearDocCache();
}
var ApplicationV2$3, DialogV2$1, LEVEL_TAB, PLAN_TAB, RETRAIN_TAB, TABS, validScores, RAND_TABS, KEEPS_RANDOM, HP_METHODS, CharacterBuilder;
var init_builder = __esmMin((() => {
	init_util();
	init_content();
	init_engine();
	init_abilities();
	init_spells();
	init_books();
	init_origins();
	init_describe();
	init_levelup();
	init_live();
	init_equipment();
	init_overview();
	init_languages();
	init_walkthrough();
	init_convert();
	init_randomize();
	init_plans();
	({ApplicationV2: ApplicationV2$3, DialogV2: DialogV2$1} = foundry.applications.api);
	LEVEL_TAB = {
		id: "levelup",
		label: "Level Up",
		icon: "fa-arrow-up-right-dots"
	};
	PLAN_TAB = {
		id: "plan",
		label: "Plan",
		icon: "fa-route"
	};
	RETRAIN_TAB = {
		id: "retrain",
		label: "Retrain",
		icon: "fa-arrows-rotate"
	};
	TABS = [
		{
			id: "home",
			label: "Preferences",
			icon: "fa-sliders"
		},
		{
			id: "class",
			label: "Class",
			icon: "fa-shield-halved"
		},
		{
			id: "background",
			label: "Background",
			icon: "fa-scroll"
		},
		{
			id: "species",
			label: "Species",
			icon: "fa-person"
		},
		{
			id: "abilities",
			label: "Abilities",
			icon: "fa-dice-d20"
		},
		{
			id: "spells",
			label: "Spells",
			icon: "fa-wand-sparkles"
		},
		{
			id: "equipment",
			label: "Equipment",
			icon: "fa-sack-dollar"
		},
		{
			id: "description",
			label: "Description",
			icon: "fa-feather"
		},
		{
			id: "finish",
			label: "Finish",
			icon: "fa-flag-checkered"
		}
	];
	validScores = (arr, n) => Array.isArray(arr) && arr.length === n && arr.every((v) => Number.isFinite(v));
	RAND_TABS = [
		"class",
		"background",
		"species",
		"abilities",
		"spells"
	];
	KEEPS_RANDOM = new Set([
		"tab",
		"expand",
		"read",
		"spell-level",
		"spell-copy-mode",
		"spell-filter-clear",
		"books",
		"tour",
		"rand-fill",
		"rand-all",
		"rand-undo",
		"ov-target",
		"adding-class"
	]);
	HP_METHODS = {
		avg: "Fixed (average)",
		max: "Maximum every level",
		roll: "Roll in chat",
		rollhalf: "Roll, at least half"
	};
	CharacterBuilder = class CharacterBuilder extends ApplicationV2$3 {
		static DEFAULT_OPTIONS = {
			classes: ["character-builder", "cui-app"],
			window: {
				title: "Character Builder",
				icon: "fa-solid fa-hat-wizard",
				resizable: true
			},
			position: {
				width: 1180,
				height: 820
			}
		};
		static #open = new Map();
		static open(actor, tab, { watch = false } = {}) {
			const key = watch ? `${actor.id}:watch` : actor.id;
			let app = this.#open.get(key);
			if (!app) {
				app = new CharacterBuilder({
					actor,
					watch,
					id: `character-builder-${actor.id}${watch ? "-watch" : ""}`
				});
				this.#open.set(key, app);
			}
			if (tab) app.tab = tab;
			return app.render({ force: true });
		}
		/** Every open builder for an actor (the player's own and any GM watchers on this client). */
		static instancesFor(actorId) {
			return [...this.#open.values()].filter((a) => a.actor.id === actorId);
		}
		constructor(options) {
			super(options);
			this.actor = options.actor;
			this.watch = !!options.watch;
			this.follow = true;
			this.draft = foundry.utils.mergeObject(emptyDraft(this.actor), readDraft$1(this.actor) ?? {}, { inplace: false });
			this.tab = this.actor.getFlag("character-builder", "applied") ? "levelup" : this.draft.classes.length ? "class" : "home";
			this.lu = {};
			this.result = null;
			this.busy = false;
			this.lists = {};
			this.search = {};
			this.expanded = new Set();
			this.descs = new Map();
			this.randomized = null;
			this.reader = null;
			this.spellFilter = {};
			this.flash = null;
			this.plans = readPlans(this.actor);
			this.planEdit = null;
			this.planDraft = null;
			this.planResult = null;
			this.#save = debounce(() => {
				if (!this.watch && !this.rt) writeDraft(this.actor, this.draft);
			}, 500);
			this.#savePlans = debounce(() => {
				if (!this.watch && this.actor.isOwner) writePlans(this.actor, this.plans);
			}, 500);
		}
		#savePlans;
		#randomizing = false;
		/** The Randomize buttons for this tab, and what the last one did (with Undo). */
		#randomBar() {
			if (this.watch || this.#planMode || this.rt) return "";
			const tab = this.tab;
			const ok = tab === "levelup" ? !!(this.lu?.target && this.lu.result) : RAND_TABS.includes(tab) && !this.isApplied && (tab !== "spells" || (this.casters ?? []).length);
			if (!ok) return "";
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
			if (tab === "levelup") return this.lu?.result?.choices ?? [];
			return (this.result?.choices ?? []).filter((c) => c.tab === tab);
		}
		/** Rebuild the preview without drawing (between Randomize rounds). */
		async #randCompute(tab) {
			if (tab !== "levelup") return this.#recompute(false);
			const t = this.lu.target;
			if (t.identifier && !this.subclassCache.has(t.identifier)) this.subclassCache.set(t.identifier, await options("subclass", this.draft.rules, { classIdentifier: t.identifier }));
			const r = await previewLevelUp(this.actor, this.draft, t, this.#ctx());
			this.lu.result = r;
			const now = casters(this.actor, this.draft.rules);
			this.lu.casters = casters(r.actor, this.draft.rules).filter((c) => {
				const b = now.find((x) => x.key === c.key);
				return !b || c.cantrips > b.cantrips || (c.spellbook ?? c.spells) > (b.spellbook ?? b.spells) || c.maxLevel > b.maxLevel;
			});
		}
		/**
		* Fill the rest ("fill") or reroll all ("all") on the current tab: the class, species or background itself when
		* there's none (or on a reroll), then its choices in rounds (a subclass or feat brings more), then spells.
		*/
		async #randomize(mode) {
			if (this.#randomizing) return;
			const reroll = mode === "all";
			const tab = this.tab;
			const d = this.draft;
			const before = foundry.utils.deepClone(d);
			const keys = new Set();
			const said = [];
			this.#randomizing = true;
			this.#markBusy();
			try {
				if (tab === "abilities") said.push(await this.#randomAbilities(reroll));
				else {
					if (tab === "class" && (reroll || !d.classes.length)) {
						const levels = d.classes.length ? d.classes.map((c) => c.levels) : [setting$1("startLevel") || 1];
						const picks = sample(this.lists.classes ?? [], levels.length);
						if (picks.length) {
							d.classes = picks.map((e, i) => ({
								uuid: e.uuid,
								levels: levels[i]
							}));
							said.push(`Picked ${picks.map((e) => e.name).join(" and ")}`);
						}
					} else if ((tab === "species" || tab === "background") && (reroll || !d[tab])) {
						const e = randomOf(this.lists[tab === "species" ? "species" : "backgrounds"] ?? []);
						if (e) {
							d[tab] = e.uuid;
							said.push(`Picked ${e.name}`);
						}
					}
					if (reroll) for (const c of this.#tabChoices(tab)) {
						delete d.choices[c.key];
						this.#setSkipped(c.key, false);
					}
					let filled = 0;
					for (let pass = 0; pass < 8; pass++) {
						await this.#randCompute(tab);
						let changed = false;
						for (const c of this.#tabChoices(tab)) {
							if (!canFill(c) || keys.has(c.key)) continue;
							if (!reroll && this.#todo(c) === 0) continue;
							if (fillChoice(d.choices, c, { reroll })) {
								changed = true;
								filled++;
							}
							keys.add(c.key);
						}
						if (!changed) break;
					}
					if (reroll) filled = keys.size;
					if (filled) said.push(`${reroll ? "rerolled" : "filled"} ${filled} choice${filled === 1 ? "" : "s"}`);
					if (tab === "spells" || tab === "levelup") {
						if (tab === "spells") await this.#randCompute(tab);
						const n = this.#randomSpells(tab, reroll);
						if (n) said.push(`picked ${n} spell${n === 1 ? "" : "s"}`);
					}
					const manual = this.#tabChoices(tab).filter((c) => !canFill(c) && c.kind !== "unsupported" && this.#todo(c) > 0).length;
					if (manual) said.push(`${manual} choice${manual === 1 ? "" : "s"} need${manual === 1 ? "s" : ""} writing in by hand`);
				}
			} catch (err) {
				console.error(err);
				ui.notifications.error("Randomize didn't finish; see the console (F12).");
			} finally {
				this.#randomizing = false;
			}
			const text = said.filter(Boolean).join(", ");
			this.randomized = {
				tab,
				before,
				keys,
				text: text ? `Randomize: ${text[0].toLowerCase()}${text.slice(1)}. Anything marked Random can be changed by hand.` : "Randomize: nothing was left to pick."
			};
			this.#save();
			if (tab === "levelup") {
				this.busy = false;
				return this.#queueRender();
			}
			return this.#recompute();
		}
		/** Random spells for the tab's casters (at level up, only the new level's; spells already on the sheet stay). */
		#randomSpells(tab, reroll) {
			const d = this.draft;
			const list = tab === "levelup" ? this.lu?.casters ?? [] : this.casters ?? [];
			const actor = tab === "levelup" ? this.lu?.result?.actor : this.result?.actor;
			const skip = new Set((actor?.items ?? []).filter((i) => i.type === "spell").map((i) => i.name));
			const keep = tab === "levelup" ? new Set(this.actor.items.filter((i) => i.type === "spell").map((i) => i._stats?.compendiumSource).filter(Boolean)) : new Set();
			let n = 0;
			for (const c of list) {
				if (reroll) this.#setSkipped(this.#spellSkipKey(c), false);
				else if (this.#isSkipped(this.#spellSkipKey(c))) continue;
				const cur = d.spells?.[c.key] ?? {};
				const next = randomSpells(c, cur, (l) => optionsFor(this.spellIdx ?? [], c, l), {
					reroll,
					skip,
					keep
				});
				for (const kind of ["cantrips", "spells"]) n += (next[kind] ?? []).filter((u) => !(cur[kind] ?? []).includes(u)).length;
				d.spells = {
					...d.spells ?? {},
					[c.key]: next
				};
			}
			return n;
		}
		/** Ability scores by the method already chosen. Returns what it did, in words. */
		async #randomAbilities(reroll) {
			const d = this.draft;
			const ab = foundry.utils.deepClone(d.abilities ?? {});
			const who = d.details?.name || this.actor.name;
			const m = ab.method ?? "pointbuy";
			if (!reroll && evaluate(ab).complete) return "";
			let text = "";
			if (m === "pointbuy") {
				ab.scores = randomPointBuy(ab.scores, { reroll });
				text = "spent the point buy at random";
			} else if (m === "array") {
				ab.assign = randomAssign(ARRAY, ab.assign, { reroll });
				text = "dealt out the standard array";
			} else if (m === "roll") {
				let rolled = false;
				if (!validScores(ab.rolled, 6) || reroll && game.user.isGM) {
					ab.rolled = await rollScores(6, `${who}: ability scores (4d6 drop lowest)`);
					ab.assign = {};
					rolled = true;
				}
				ab.assign = randomAssign(ab.rolled, ab.assign, { reroll });
				text = rolled ? "rolled the scores in chat and dealt them out" : "dealt out the rolled scores";
			} else if (m === "grid") {
				let rolled = false;
				if (!validScores(ab.grid, 9)) {
					ab.grid = await rollScores(9, `${who}: 3×3 ability grid`);
					ab.lines = [];
					ab.assign = {};
					rolled = true;
				}
				if (reroll || (ab.lines?.length ?? 0) < 2) {
					ab.lines = randomLines();
					ab.assign = {};
				}
				ab.assign = randomAssign(gridScores(ab.grid, ...ab.lines), ab.assign, { reroll });
				text = `${rolled ? "rolled the grid in chat, " : ""}picked two lines and dealt out the scores`;
			} else if (m === "manual") {
				const need = ABILITIES.filter((a) => reroll || !(Number(ab.scores?.[a]) >= 1));
				if (need.length) {
					const vals = await rollScores(need.length, `${who}: ability scores (4d6 drop lowest)`);
					ab.scores = { ...ab.scores ?? {} };
					need.forEach((a, i) => {
						ab.scores[a] = vals[i];
					});
				}
				text = need.length ? "rolled the scores in chat" : "";
			}
			d.abilities = ab;
			return text;
		}
		/** Put the build back as it was before the last Randomize. */
		async #randomUndo() {
			const r = this.randomized;
			if (!r) return;
			this.draft = r.before;
			this.randomized = null;
			this.#save();
			this.#markBusy();
			if (r.tab === "levelup") {
				await this.#randCompute("levelup");
				return this.#queueRender();
			}
			return this.#recompute();
		}
		get tabIds() {
			return this.#tabs().map((t) => t.id);
		}
		get needsApproval() {
			return !!setting$1("requireApproval") && !game.user.isGM && !["approved", "applied"].includes(statusOf(this.actor));
		}
		async showTab(id) {
			this.tab = id;
			this.keepScroll = false;
			await this.render();
		}
		/** The tabs this character shows: Level Up once applied, Plan once a class is chosen. */
		#tabs() {
			const out = [
				...this.isApplied ? [LEVEL_TAB] : [],
				...this.isApplied && (game.user.isGM || (setting$1("retraining") ?? "off") !== "off") ? [RETRAIN_TAB] : [],
				...TABS
			];
			if (this.draft.classes.length) out.splice(out.findIndex((t) => t.id === "class") + 1, 0, PLAN_TAB);
			return out;
		}
		get activePlan() {
			return this.plans.list.find((p) => p.id === this.plans.active) ?? null;
		}
		get editingPlan() {
			return this.plans.list.find((p) => p.id === this.planEdit) ?? null;
		}
		/** True while the Plan tab edits a plan: picks then go to the plan, not the build. */
		get #planMode() {
			return this.tab === "plan" && !!this.editingPlan && !!this.planDraft;
		}
		/** The draft that clicks write to. */
		get #src() {
			return this.#planMode ? this.planDraft : this.draft;
		}
		/** The preview the current tab shows. */
		get #shown() {
			if (this.#planMode) return this.planResult;
			if (this.lu?.target && this.tab === "levelup") return this.lu.result;
			return this.result;
		}
		#save;
		#bound = false;
		#runId = 0;
		get isApplied() {
			return !!this.actor.getFlag(MODULE_ID, "applied");
		}
		get title() {
			return `${this.watch ? "Watching" : "Character Builder"}: ${this.draft.details?.name || this.actor.name}`;
		}
		async _preFirstRender(context, options) {
			await super._preFirstRender?.(context, options);
			await this.#ensureBaseline();
			await this.#loadLists();
			await this.#recompute(false);
		}
		async #ensureBaseline() {
			if (this.watch || this.actor.getFlag("character-builder", "baseline")) return;
			if (!this.actor.isOwner) return;
			const sys = this.actor.toObject().system;
			await this.actor.setFlag(MODULE_ID, "baseline", sys);
			this.hadContent = this.actor.items.some((i) => isManaged(i));
		}
		/** Books or GM options changed: reload what the builder offers. */
		async reloadContent() {
			clearDocCache();
			await this.#loadLists();
			return this.#recompute();
		}
		async #loadLists() {
			const r = this.draft.rules;
			const [classes, species, backgrounds, feats] = await Promise.all([
				options("class", r),
				options("race", r),
				options("background", r),
				generalFeats(r)
			]);
			const excluded = new Set((setting$1("excludedSpecies") ?? []).map((n) => String(n).toLowerCase()));
			const speciesOk = species.filter((sp) => !isCustom(sp) && !excluded.has(sp.name.trim().toLowerCase()));
			if (setting$1("customSpecies")) speciesOk.unshift(...species.filter(isCustom));
			const bgs = setting$1("customBackground") ? [...backgrounds.filter(isCustom), ...backgrounds.filter((b) => !isCustom(b))] : backgrounds.filter((b) => !isCustom(b));
			this.lists = {
				classes,
				species: speciesOk,
				backgrounds: bgs,
				feats,
				rules: r
			};
			this.subclassCache = new Map();
			this.spellIdx = await spellIndex();
		}
		#ctx() {
			const rules = this.draft.rules;
			const all = this.lists;
			return {
				rules,
				flexibleAsi: !!setting$1("flexibleAsi"),
				swapOriginSpells: !!setting$1("swapOriginSpells"),
				rulesOk: (doc) => rulesAllowed(doc.type === "race" ? "race" : doc.type === "subclass" ? "subclass" : doc.type === "spell" ? "spell" : doc.type === "feat" ? "feat" : "other", rulesOfDoc(doc), rules),
				rulesOkEntry: (e) => rulesAllowed("spell", e.rules, rules),
				spellIndex: async () => byRules(await spellIndex(), rules),
				featOptions: async (subtype, type) => (await options("feat", rules)).filter((f) => (!subtype || f.system?.type?.subtype === subtype) && (!type || f.system?.type?.value === type)),
				featsFor: () => (all.feats ?? []).map((f) => ({
					value: f.uuid,
					label: f.name,
					img: f.img,
					book: f.book
				})),
				subclassesFor: (ident) => (this.subclassCache.get(ident) ?? []).map((s) => ({
					value: s.uuid,
					label: s.name,
					img: s.img,
					book: s.book,
					blurb: blurb(s.system?.description?.value)
				}))
			};
		}
		async #recompute(rerender = true) {
			const run = ++this.#runId;
			this.busy = true;
			if (rerender && this.rendered) this.#markBusy();
			for (const c of this.draft.classes) {
				const doc = await loadItem(c.uuid);
				const ident = doc?.system?.identifier;
				if (ident && !this.subclassCache.has(ident)) this.subclassCache.set(ident, await options("subclass", this.draft.rules, { classIdentifier: ident }));
			}
			this.draft.base = evaluate(this.draft.abilities).scores;
			let result;
			try {
				result = await preview(this.actor, this.draft, this.#ctx());
			} catch (err) {
				console.error(err);
				result = {
					actor: null,
					choices: [],
					info: [],
					timeline: [],
					errors: [err.message]
				};
			}
			if (run !== this.#runId) return;
			const lc = originLanguageChoice(result.actor, this.draft);
			if (lc) {
				result.choices.push(lc);
				result.timeline.push(lc);
				await addOriginLanguages(result.actor, this.draft, { preview: true });
			}
			const prev = this.result?.actor;
			this.result = result;
			this.casters = casters(result.actor, this.draft.rules);
			this.#releaseGrantedPicks(result.actor);
			try {
				this.equip = await sources(this.draft, loadItem);
			} catch (err) {
				console.error(err);
				this.equip = [];
			}
			this.flash = prev && result.actor ? this.#diff(prev, result.actor) : null;
			this.busy = false;
			if (rerender) this.#queueRender();
		}
		/** Spells a feature now grants (a subclass's domain spells, a feat's spell) free up the same pick on the Spells tab:
		*  the pick is released with a note, so the player chooses another instead of losing it at Apply. */
		#releaseGrantedPicks(actor) {
			const granted = new Set((actor?.items ?? []).filter((i) => i.type === "spell").map((i) => i.name));
			const nameOf = new Map((this.spellIdx ?? []).map((sp) => [sp.uuid, sp.name]));
			this.grantedNote = {};
			let changed = false;
			for (const [key, p] of Object.entries(this.draft.spells ?? {})) {
				for (const kind of [
					"cantrips",
					"spells",
					"copied"
				]) {
					const list = p?.[kind];
					if (!Array.isArray(list)) continue;
					const keep = list.filter((u) => !granted.has(nameOf.get(u)));
					if (keep.length === list.length) continue;
					(this.grantedNote[key] ??= []).push(...list.filter((u) => !keep.includes(u)).map((u) => nameOf.get(u)));
					p[kind] = keep;
					changed = true;
				}
				if (Array.isArray(p?.prepared)) p.prepared = p.prepared.filter((u) => !granted.has(nameOf.get(u)));
			}
			if (changed) this.#save();
		}
		#markBusy() {
			this.element?.querySelector(".cb-summary")?.classList.add("cb-busy");
		}
		/** Numbers that changed since the last preview, for the summary strip highlight. */
		#diff(a, b) {
			const out = {};
			const pick = (x) => ({
				hp: x.system.attributes.hp.max,
				ac: x.system.attributes.ac.value,
				speed: x.system.attributes.movement.speeds?.walk ?? x.system.attributes.movement.walk,
				init: x.system.attributes.init.total,
				...Object.fromEntries(ABILITIES.map((k) => [k, x.system.abilities[k].value]))
			});
			const pa = pick(a);
			const pb = pick(b);
			for (const k of Object.keys(pb)) if (pa[k] !== pb[k]) out[k] = true;
			return out;
		}
		/** Save the draft and rebuild the preview. */
		#changed({ lists = false } = {}) {
			if (!this.#randomizing) this.randomized = null;
			if (this.#planMode) {
				this.#syncPlan();
				this.#markBusy();
				this.#planPreviewSoon();
				return;
			}
			this.#save();
			if (this.tab === "levelup" && this.lu?.target) {
				this.#markBusy();
				this.#previewLevelSoon();
				return;
			}
			if (lists) {
				this.#loadLists().then(() => this.#recompute());
				return;
			}
			this.#markBusy();
			this.#recomputeSoon();
		}
		#recomputeSoon = debounce(() => this.#recompute(), 120);
		async _renderHTML() {
			const notes = this.actor.getFlag("character-builder", "notes") ?? {};
			const tabs = this.#tabs().map((t) => {
				const n = needsConversion(this.actor) ? 0 : this.#badge(t.id);
				const note = notes[t.id] ? `<i class="fa-solid fa-comment cb-tab-note" data-tooltip="Note from your GM"></i>` : "";
				return `<button type="button" class="cb-tab ${this.tab === t.id ? "active" : ""}" data-act="tab" data-tab="${t.id}">
        <i class="fa-solid ${t.icon}"></i><span>${t.label}</span>${note}${n ? `<b class="cb-badge">${n}</b>` : ""}</button>`;
			}).join("");
			let body = "";
			if (needsConversion(this.actor)) body = this.#convertPanel();
			else try {
				body = await this[`_tab_${this.tab}`]();
			} catch (err) {
				console.error(err);
				body = `<div class="cb-error">${esc(err.message)}</div>`;
			}
			const errors = (this.result?.errors ?? []).map((e) => `<div class="cb-error"><i class="fa-solid fa-triangle-exclamation"></i> ${esc(e)}</div>`).join("");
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
			if (m2 && top) m2.scrollTop = top;
			if (focus) {
				const el = content.querySelector(`[data-focus-key="${focus}"]`);
				if (el) {
					el.focus();
					try {
						el.setSelectionRange(caret, caret);
					} catch {}
				}
			}
			if (!this.#bound) {
				this.#bound = true;
				this.#bind(content);
			}
			if (this.tour) requestAnimationFrame(() => this.tour?.refresh());
			if (this.watch) content.querySelectorAll(".cb-main input:not([data-gm]), .cb-main select:not([data-gm]), .cb-main textarea:not([data-gm])").forEach((el) => el.disabled = true);
			else this.#broadcast();
		}
		/** Tell the GM what this builder shows: tab, open choices, a one-line summary. */
		#broadcast() {
			if (!this.actor.isOwner) return;
			const a = this.result?.actor;
			const tabs = this.#tabs();
			const open = tabs.reduce((n, t) => n + this.#badge(t.id), 0);
			const classes = a ? Object.values(a.classes ?? {}).map((c) => `${c.name} ${c.system.levels}`).join(" / ") : "";
			broadcast({
				actorId: this.actor.id,
				tab: this.tab,
				open,
				level: a?.system.details.level ?? 0,
				line: [
					a?.system.details.race?.name,
					a?.system.details.background?.name,
					classes
				].filter(Boolean).join(" · "),
				name: this.draft.details?.name || this.actor.name
			});
		}
		#watchBar() {
			if (!this.watch) return "";
			const live = liveState.get(this.actor.id);
			const who = playersOf(this.actor).map((u) => u.name).join(", ") || "No player";
			const seen = live && !live.closed ? `${esc(live.userName)} is on <strong>${esc(live.tab)}</strong>` : "The player's builder isn't open";
			const note = this.actor.getFlag("character-builder", "notes")?.[this.tab] ?? "";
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
			const classes = this.actor.items.filter((i) => i.type === "class").map((c) => `${c.name} ${c.system.levels}`).join(" / ");
			const origin = ["race", "background"].map((t) => this.actor.items.find((i) => i.type === t)?.name).filter(Boolean).join(", ");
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
      ${can ? `<button type="button" class="cui-btn cb-btn cb-primary cb-big" data-act="convert" data-gm><i class="fa-solid fa-right-to-bracket"></i> Convert to the builder</button>` : `<p class="cb-hint">The character's owner or the GM can convert it.</p>`}
    </section>`;
		}
		#noteBanner() {
			if (this.watch) return "";
			const note = this.actor.getFlag(MODULE_ID, "notes")?.[this.tab];
			const status = statusOf(this.actor);
			const sent = status === "returned" ? `<div class="cb-gm-banner"><i class="fa-solid fa-rotate-left"></i> Your GM sent this build back. Check the notes on each tab, then submit again.</div>` : "";
			return sent + (note ? `<div class="cb-gm-banner"><i class="fa-solid fa-comment"></i> <span><strong>GM:</strong> ${esc(note)}</span></div>` : "");
		}
		_onClose(options) {
			this.tour?.close({ restoreTab: false });
			CharacterBuilder.#open.delete(this.watch ? `${this.actor.id}:watch` : this.actor.id);
			if (!this.watch && this.actor.isOwner) broadcast({
				actorId: this.actor.id,
				tab: this.tab,
				closed: true,
				name: this.draft.details?.name || this.actor.name
			});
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
			for (let n = 0; n < passes; n++) {
				await this.#recompute(false);
				let added = false;
				for (const c of this.result.choices) {
					if (c.key in this.draft.choices) continue;
					const v = await answer(c, this.result.actor);
					if (v === undefined || v === null) continue;
					this.draft.choices[c.key] = v;
					added = true;
				}
				if (!added) break;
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
			if (flags.applied?.converted && userId !== game.user.id) {
				this.tab = "levelup";
				this.lu = {};
				this.hadContent = false;
			}
			if ("plans" in flags && (this.watch || userId !== game.user.id)) {
				this.plans = readPlans(this.actor);
				if (this.planEdit) {
					this.#openPlan(this.planEdit);
					return;
				}
			}
			if ("draft" in flags && (this.watch || userId !== game.user.id)) {
				this.draft = foundry.utils.mergeObject(emptyDraft(this.actor), readDraft$1(this.actor) ?? {}, { inplace: false });
				if (this.lists.rules !== this.draft.rules) return this.#loadLists().then(() => this.#recompute());
				return this.#recompute();
			}
			if (userId !== game.user.id) this.#queueRender();
		}
		/** The player's builder reported what it shows. */
		onLive(state) {
			if (!this.watch) return;
			if (this.follow && state.tab && !state.closed && state.tab !== this.tab) {
				this.tab = state.tab;
				this.keepScroll = false;
			}
			this.#queueRender();
		}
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
			const classes = a ? Object.values(a.classes ?? {}).map((c) => `${c.name} ${c.system.levels}${c.subclass ? ` (${c.subclass.name})` : ""}`).join(" / ") : "";
			const line = [
				species,
				bg,
				classes
			].filter(Boolean).join(" · ") || "A new adventurer";
			const stat = (k, label, value, tip) => `<div class="cb-stat ${f[k] ? "cb-flash" : ""}" ${tip ? `data-tooltip="${esc(tip)}"` : ""}><span>${label}</span><strong>${value ?? "—"}</strong></div>`;
			const abil = ABILITIES.map((k) => {
				const v = a?.system.abilities[k]?.value ?? this.draft.base?.[k] ?? "—";
				const base = this.draft.base?.[k];
				const bonus = typeof v === "number" && base ? v - base : 0;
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
			if (ac.armor) parts.push(`Armor ${ac.armor}`);
			else parts.push(`Base ${ac.base ?? 10}`);
			if (ac.dex) parts.push(`Dex ${signed(ac.dex)}`);
			if (ac.shield) parts.push(`Shield +${ac.shield}`);
			if (ac.bonus) parts.push(`Bonuses ${signed(ac.bonus)}`);
			return `AC ${ac.value} = ${parts.join(" + ")}`;
		}
		#hpTip() {
			const hp = (this.result?.info ?? []).filter((i) => i.kind === "hp");
			if (!hp.length) return "Choose a class to see hit points";
			const con = mod(this.result.actor?.system.abilities.con.value ?? 10);
			return hp.map((h) => `Level ${h.level}: ${h.value === "max" ? h.die : h.value === "avg" ? Math.floor(h.die / 2) + 1 : h.value} ${signed(con)} Con`).join("\n");
		}
		#openCount(tab) {
			return (this.result?.choices ?? []).filter((c) => c.tab === tab && this.#todo(c) > 0).length;
		}
		#isSkipped(key) {
			return (this.draft.skipped ?? []).includes(key);
		}
		#setSkipped(key, on) {
			const rest = (this.draft.skipped ?? []).filter((k) => k !== key);
			this.draft.skipped = on ? [...rest, key] : rest;
		}
		#spellSkipKey(c) {
			return `spells|${c.key}|${c.level}`;
		}
		/** Picks a choice still needs from the player: none once it's skipped. */
		#todo(c) {
			return this.#isSkipped(c.key) ? 0 : this.#remaining(c);
		}
		/** Skipping belongs to the real build: not to plans, a retrain in progress or a GM watching. */
		get #canSkip() {
			return !this.watch && !this.#planMode && !this.rt;
		}
		#skipButton(key) {
			return this.#canSkip ? `<button type="button" class="cb-link cb-skip" data-act="skip" data-key="${esc(key)}" data-tooltip="Leave this undecided. You can come back to it any time."><i class="fa-solid fa-forward"></i> Skip this decision</button>` : "";
		}
		/** What a skipped decision shows instead of its options. */
		#skippedNote(key, text) {
			return `<div class="cb-skipped-note"><span class="cb-hint">${text}</span>
      ${this.#canSkip ? `<button type="button" class="cui-btn cb-btn cb-mini-btn" data-act="unskip" data-key="${esc(key)}"><i class="fa-solid fa-rotate-left"></i> Decide now</button>` : ""}</div>`;
		}
		#remaining(c) {
			if (c.kind === "asi") return c.done ? 0 : 1;
			if (c.kind === "unsupported") return 0;
			return Math.max(0, (c.count ?? 0) - (c.picked?.length ?? 0));
		}
		#badge(tab) {
			const d = this.draft;
			if (tab === "class") return (d.classes.length ? 0 : 1) + this.#openCount("class");
			if (tab === "species") return (d.species ? 0 : 1) + this.#openCount("species");
			if (tab === "background") return (d.background ? 0 : 1) + this.#openCount("background");
			if (tab === "levelup") return this.lu?.target ? this.#luOpen() : canLevel(this.actor).ok ? 1 : 0;
			if (tab === "abilities") return evaluate(d.abilities).complete ? 0 : 1;
			if (tab === "spells") return (this.casters ?? []).reduce((n, c) => n + this.#spellsOpen(c), 0);
			if (tab === "equipment") return (this.equip ?? []).reduce((n, s) => n + this.#equipOpen(s), 0);
			if (tab === "description") return d.details?.name ? 0 : 1;
			return 0;
		}
		async _tab_home() {
			const d = this.draft;
			const allowed = setting$1("allowedRules") ?? "both";
			const rulesBtn = (r) => `<button type="button" class="cb-choice-card ${d.rules === r ? "picked" : ""}" data-act="rules" data-value="${r}" ${allowed !== "both" && allowed !== r ? "disabled" : ""}>
      <strong>${r} rules</strong><span>${r === "2024" ? "The revised Player's Handbook: origin feats from backgrounds, weapon mastery, species without ability bonuses." : "The original 5e rules: ability bonuses from your race, subraces, feats as an optional rule."}</span></button>`;
			const hpAllowed = setting$1("hpMethod") ?? "choice";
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
		#pickGrid(list, act, picked, { search, empty, extra } = {}) {
			const q = (this.search[act] ?? "").toLowerCase();
			const items = list.filter((e) => !q || e.name.toLowerCase().includes(q) || blurb(e.system?.description?.value, 400).toLowerCase().includes(q));
			const cards = items.map((e) => `<button type="button" class="cb-card ${picked === e.uuid ? "picked" : ""}" data-act="${act}" data-uuid="${e.uuid}">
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
			if (!doc) return `<div class="cb-error">This option is no longer available.</div>`;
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
			if (!doc) return "";
			const desc = await this.#desc(uuid);
			const close = `<button type="button" class="cb-reader-close" data-act="reader-close" data-tooltip="Close"><i class="fa-solid fa-xmark"></i></button>`;
			const src = [doc.system?.source?.book, doc.system?.source?.page ? `p.${doc.system.source.page}` : ""].filter(Boolean).join(" ");
			if (doc.type !== "spell") {
				return `${close}<div class="cb-reader-head"><img src="${esc(doc.img)}" alt=""><div><h3>${esc(doc.name)}</h3><span class="cb-dimtext">${esc(src)}</span></div></div>
        <div class="cb-rich">${desc}</div>`;
			}
			const sys = doc.system;
			const L = doc.labels ?? {};
			const school = CONFIG.DND5E.spellSchools[sys.school]?.label ?? "";
			const props = sys.properties ?? new Set();
			const has = (p) => props.has?.(p) ?? (Array.isArray(props) && props.includes(p));
			const comps = L.components?.vsm || [
				"vocal",
				"somatic",
				"material"
			].filter(has).map((p) => p[0].toUpperCase()).join(", ");
			const mat = sys.materials?.value ? ` (${sys.materials.value})` : "";
			const act = L.activation || [sys.activation?.value, CONFIG.DND5E.activityActivationTypes?.[sys.activation?.type]?.label ?? sys.activation?.type].filter(Boolean).join(" ");
			const range = L.range || [sys.range?.value, CONFIG.DND5E.movementUnits?.[sys.range?.units]?.label ?? CONFIG.DND5E.rangeTypes?.[sys.range?.units] ?? sys.range?.units].filter(Boolean).join(" ");
			const dur = L.duration || [sys.duration?.value, CONFIG.DND5E.timePeriods?.[sys.duration?.units] ?? sys.duration?.units].filter(Boolean).join(" ");
			const line = sys.level ? `Level ${sys.level} ${school}` : `${school} cantrip`;
			const tags = [has("concentration") ? `<span class="cb-tag">Concentration</span>` : "", has("ritual") ? `<span class="cb-tag">Ritual</span>` : ""].join("");
			const idx = (this.spellIdx ?? []).find((x) => x.uuid === uuid);
			const lists = idx ? [...idx.classes].map((c) => c.split("-").map((w) => w.capitalize()).join(" ")).sort().join(", ") : "";
			const row = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(String(v))}</dd></div>` : "";
			return `${close}<div class="cb-reader-head"><img src="${esc(doc.img)}" alt=""><div><h3>${esc(doc.name)}</h3><span class="cb-dimtext">${esc(line)}</span> ${tags}</div></div>
      <dl class="cb-reader-stats">${row("Casting time", act)}${row("Range", range)}${row("Components", comps + mat)}${row("Duration", dur)}${row("Spell lists", lists)}${row("Source", src)}</dl>
      <div class="cb-rich">${desc}</div>`;
		}
		async #desc(uuid) {
			if (!this.descs.has(uuid)) {
				const doc = await loadItem(uuid);
				const html = doc?.system?.description?.value ?? "";
				const rollData = this.result?.actor?.getRollData?.() ?? doc?.getRollData?.() ?? {};
				this.descs.set(uuid, await foundry.applications.ux.TextEditor.implementation.enrichHTML(html, {
					relativeTo: doc,
					rollData,
					secrets: false
				}));
			}
			return this.descs.get(uuid);
		}
		async _tab_class() {
			const d = this.draft;
			const pickGrid = (act, intro) => `<section class="cb-section"><h3>${intro}</h3>
        <p class="cb-hint">Your class decides your hit points, proficiencies and most of your abilities.</p>
        ${this.#pickGrid(this.lists.classes.filter((c) => !d.classes.some((x) => x.uuid === c.uuid)), act, null, {
				search: "Search classes",
				empty: `No ${d.rules} classes found. Ask your GM to add a book.`,
				extra: (e) => `<span><i class="fa-solid fa-heart"></i> ${esc(e.system?.hd?.denomination ?? "")}</span><span><i class="fa-solid fa-star"></i> ${esc((e.system?.primaryAbility?.value ?? []).map(abilityAbbr).join(" or "))}</span>`
			})}
      </section>`;
			if (!d.classes.length) return pickGrid("pick-class", "Choose a class");
			const cap = setting$1("levelCap") || 20;
			const total = d.classes.reduce((n, c) => n + c.levels, 0);
			const out = [];
			for (const [i, cls] of d.classes.entries()) {
				const doc = await loadItem(cls.uuid);
				const others = total - cls.levels;
				const levelOpts = Array.fromRange(Math.max(1, cap - others), 1).map((l) => `<option value="${l}" ${l === cls.levels ? "selected" : ""}>Level ${l}</option>`).join("");
				const hero = await this.#hero(cls.uuid, {
					change: i === 0 ? "clear-class" : null,
					remove: i > 0 ? i : null,
					meta: `<span><i class="fa-solid fa-heart"></i> Hit die ${esc(doc?.system?.hd?.denomination ?? "")}</span>
          <span><i class="fa-solid fa-star"></i> ${esc(Array.from(doc?.system?.primaryAbility?.value ?? []).map(abilityLabel).join(" or "))}</span>
          <label class="cb-level">Level <select data-act="class-level" data-index="${i}">${levelOpts}</select></label>
          ${i > 0 ? `<span class="cb-tag">Multiclass</span>` : ""}`
				});
				const levels = [];
				for (let l = 1; l <= cls.levels; l++) levels.push(await this.#levelBlock(l, doc?.system?.identifier, d.classes.length > 1 ? doc?.name : null));
				out.push(`<section class="cb-section">${hero}</section>${levels.join("")}`);
			}
			const allowMc = setting$1("allowMulticlass") !== false && total < cap;
			if (allowMc) {
				if (this.addingClass) out.push(pickGrid("add-class", "Add another class"));
				else out.push(`<section class="cb-section"><button type="button" class="cui-btn cb-btn" data-act="adding-class"><i class="fa-solid fa-plus"></i> Add another class (multiclass)</button>
        <span class="cb-hint">Level ${total} of ${cap}. Multiclass requirements are checked when the build is applied; the Level Up tab checks them for you.</span></section>`);
			}
			return out.join("");
		}
		async #booksSection() {
			const books = (await bookCatalog()).filter((b) => b.enabled && b.ruleSet === this.draft.rules);
			const cross = Object.entries(game.settings.get("character-builder", "crossRules") ?? {}).filter(([, v]) => v).map(([k]) => k);
			return `<section class="cb-section"><h3>Books <span class="cb-dimtext">${books.length} on for ${this.draft.rules} rules</span>
        <span class="cb-spacer"></span><button type="button" class="cui-btn cb-btn cb-ghost" data-act="books"><i class="fa-solid fa-book"></i> ${game.user.isGM ? "Choose books" : "See all books"}</button></h3>
      <div class="cb-chips">${books.map((b) => `<span class="cb-chip" data-tooltip="${esc(b.title)}">${esc(b.key)}</span>`).join("")}</div>
      ${cross.length ? `<p class="cb-hint">Your GM also allows ${cross.map((k) => CROSS_TYPES[k]?.toLowerCase() ?? k).join(", ")} from the other rule set.</p>` : ""}</section>`;
		}
		async #levelBlock(level, ident, className, charLevel = null) {
			const tl = this.#shown?.timeline ?? [];
			const info = this.#shown?.info ?? [];
			const entries = tl.filter((e) => e.tab === "class" && e.level === level && (!ident || !e.classIdentifier || e.classIdentifier === ident));
			const hp = info.find((i) => i.kind === "hp" && i.level === level && (!ident || i.classIdentifier === ident));
			const parts = [];
			if (hp && !this.#planMode && ["roll", "rollhalf"].includes(this.draft.hp.method) && hp.value !== "max") {
				const k = `${hp.classIdentifier}-${level}`;
				const rolled = this.draft.hp.rolls?.[k];
				parts.push(`<div class="cb-inline-row"><span><i class="fa-solid fa-heart"></i> Hit points (d${hp.die})</span>
        ${rolled ? `<strong>${rolled}</strong>` : `<button type="button" class="cui-btn cb-btn" data-act="roll-hp" data-key="${k}" data-die="${hp.die}"><i class="fa-solid fa-dice"></i> Roll</button>`}</div>`);
			}
			for (const e of entries) parts.push(await this.#entry(e));
			const open = entries.filter((e) => e.kind !== "grant" && (this.#planMode ? this.#remaining(e) : this.#todo(e)) > 0).length;
			return `<section class="cb-section cb-level-block">
      <h3><span class="cb-level-num">${charLevel ?? level}</span> ${charLevel ? `<span class="cb-dimtext">Level ${charLevel}</span> ` : ""}${className ? `${esc(className)} ` : ""}${charLevel ? level : `Level ${level}`}${open ? `<b class="cb-badge">${open}</b>` : ""}</h3>
      ${parts.join("") || `<p class="cb-hint">Nothing new at this level.</p>`}
    </section>`;
		}
		/** Open a plan in the Plan tab and run it to its last level. */
		async #openPlan(id) {
			this.planEdit = id;
			const p = this.editingPlan;
			if (!p) {
				this.planDraft = null;
				this.planResult = null;
				return this.#queueRender();
			}
			this.planDraft = planDraft(this.draft, p);
			this.planResult = null;
			this.keepScroll = true;
			this.#queueRender();
			return this.#planPreview();
		}
		#planPreviewSoon = debounce(() => this.#planPreview(), 150);
		async #planPreview() {
			const p = this.editingPlan;
			if (!p || !this.planDraft) return;
			const run = ++this.#planRun;
			this.planDraft.classes = planDraft(this.draft, p).classes;
			for (const c of this.planDraft.classes) {
				const doc = await loadItem(c.uuid);
				const ident = doc?.system?.identifier;
				if (ident && !this.subclassCache.has(ident)) this.subclassCache.set(ident, await options("subclass", this.draft.rules, { classIdentifier: ident }));
			}
			let r;
			try {
				r = await preview(this.actor, this.planDraft, this.#ctx());
				await addOriginLanguages(r.actor, this.draft, { preview: true });
			} catch (err) {
				console.error(err);
				r = {
					actor: null,
					choices: [],
					info: [],
					timeline: [],
					errors: [err.message]
				};
			}
			if (run !== this.#planRun) return;
			this.planResult = r;
			this.planCasters = r.actor ? casters(r.actor, this.draft.rules) : [];
			this.#queueRender();
		}
		#planRun = 0;
		/** Store the open plan's picks (only what differs from the build) and save. */
		#syncPlan() {
			const p = this.editingPlan;
			if (!p || !this.planDraft) return;
			syncPlan(p, this.planDraft, this.draft);
			this.#savePlans();
		}
		async #onPlanClick(act, el) {
			const plans = this.plans;
			const id = el.dataset.id;
			switch (act) {
				case "ov-target":
					this.ovTarget = id;
					return this.#queueRender();
				case "plan-new": {
					const p = newPlan(`Plan ${plans.list.length + 1}`, this.draft);
					const cap = setting$1("levelCap") || 20;
					const main = this.draft.classes[0]?.uuid;
					if (main) for (let l = draftLevel(this.draft) + 1; l <= cap; l++) p.levels[l] = main;
					plans.list.push(p);
					if (!plans.active) plans.active = p.id;
					this.#savePlans();
					return this.#openPlan(p.id);
				}
				case "plan-edit":
					this.planView = "edit";
					return this.#openPlan(id);
				case "plan-view":
					this.planView = el.dataset.view;
					this.keepScroll = false;
					return this.#queueRender();
				case "plan-close":
					this.planEdit = null;
					this.planDraft = null;
					this.planResult = null;
					this.keepScroll = false;
					return this.#queueRender();
				case "plan-active":
					plans.active = plans.active === id ? null : id;
					this.#savePlans();
					return this.#queueRender();
				case "plan-dup": {
					const src = plans.list.find((p) => p.id === id);
					if (!src) return;
					plans.list.push({
						...foundry.utils.deepClone(src),
						id: foundry.utils.randomID(),
						name: `${src.name} (copy)`,
						created: Date.now()
					});
					this.#savePlans();
					return this.#queueRender();
				}
				case "plan-delete": {
					const p = plans.list.find((x) => x.id === id);
					if (!p || !await DialogV2$1.confirm({
						classes: ["cui-app", "cui-dialog"],
						window: { title: "Delete plan?" },
						content: `<p>Delete the plan <strong>${esc(p.name)}</strong>? This can't be undone.</p>`
					})) return;
					plans.list = plans.list.filter((x) => x.id !== id);
					if (plans.active === id) plans.active = null;
					if (this.planEdit === id) {
						this.planEdit = null;
						this.planDraft = null;
						this.planResult = null;
					}
					this.#savePlans();
					return this.#queueRender();
				}
				case "plan-spell": {
					const p = this.editingPlan;
					if (!p) return;
					const { level, key, kind, uuid } = el.dataset;
					const max = Number(el.dataset.max);
					p.spellsAt ??= {};
					const slot = (p.spellsAt[level] ??= {})[key] ??= {
						cantrips: [],
						spells: []
					};
					const cur = slot[kind] ?? [];
					slot[kind] = cur.includes(uuid) ? cur.filter((x) => x !== uuid) : cur.length < max ? [...cur, uuid] : cur;
					p.updated = Date.now();
					this.planDraft.spells = planDraft(this.draft, p).spells;
					this.#savePlans();
					return this.#queueRender();
				}
				case "plan-fill": {
					const p = this.editingPlan;
					if (!p) return;
					const cap = setting$1("levelCap") || 20;
					const ladder = planLadder(this.draft, p);
					const start = (ladder.at(-1)?.level ?? draftLevel(this.draft)) + 1;
					for (let l = start; l <= cap; l++) p.levels[l] = el.dataset.uuid;
					this.#savePlans();
					return this.#openPlan(p.id);
				}
			}
		}
		/** Class name for a uuid from the class list (or the item itself). */
		async #className(uuid) {
			return this.lists.classes.find((c) => c.uuid === uuid)?.name ?? (await loadItem(uuid))?.name ?? "Unknown class";
		}
		/** "Fighter 5 / Wizard 15" for a plan's end state. */
		async #planSummary(p) {
			const counts = new Map(this.draft.classes.map((c) => [c.uuid, c.levels]));
			for (const { uuid } of plannedLevels(p, draftLevel(this.draft))) counts.set(uuid, (counts.get(uuid) ?? 0) + 1);
			const parts = [];
			for (const [u, n] of counts) parts.push(`${await this.#className(u)} ${n}`);
			const total = [...counts.values()].reduce((a, b) => a + b, 0);
			return {
				text: parts.join(" / "),
				total
			};
		}
		/** Every level of a plan with its class: today's levels (by class level), then the planned ones (by character level). */
		#fullLadder(p) {
			const identOf = (uuid) => this.lists.classes.find((c) => c.uuid === uuid)?.system?.identifier ?? fromUuidSync(uuid)?.system?.identifier;
			const out = [];
			for (const c of this.draft.classes) for (let l = 1; l <= c.levels; l++) out.push({
				level: null,
				uuid: c.uuid,
				classLevel: l,
				ident: identOf(c.uuid)
			});
			for (const l of p ? planLadder(this.draft, p) : []) out.push({
				...l,
				ident: identOf(l.uuid)
			});
			return out;
		}
		/** A plan run to its end, cached until the plan or the build changes; computed in the background. */
		#planSnapshot(p) {
			const sig = JSON.stringify([
				p.levels,
				p.choices,
				p.spellsAt,
				this.draft.classes,
				this.draft.choices,
				this.draft.species,
				this.draft.background
			]);
			this.ovCache ??= new Map();
			const hit = this.ovCache.get(p.id);
			if (hit?.sig === sig) return hit.result;
			if (hit?.pending === sig) return null;
			this.ovCache.set(p.id, {
				pending: sig,
				result: hit?.result ?? null
			});
			(async () => {
				const pd = planDraft(this.draft, p);
				for (const c of pd.classes) {
					const doc = await loadItem(c.uuid);
					const ident = doc?.system?.identifier;
					if (ident && !this.subclassCache.has(ident)) this.subclassCache.set(ident, await options("subclass", this.draft.rules, { classIdentifier: ident }));
				}
				let r = null;
				try {
					r = await preview(this.actor, pd, this.#ctx());
					await addOriginLanguages(r?.actor, this.draft, { preview: true });
				} catch (err) {
					console.error(err);
				}
				this.ovCache.set(p.id, {
					sig,
					result: r ? {
						...r,
						draft: pd
					} : null
				});
				this.#queueRender();
			})();
			return null;
		}
		#nameOf = (uuid) => {
			try {
				return fromUuidSync(uuid)?.name ?? null;
			} catch {
				return null;
			}
		};
		/** Current build next to one plan's end state. */
		#overview(p, planResult = null) {
			const cur = summarize(this.result?.actor, this.result, this.draft, this.#fullLadder(null), this.#nameOf);
			const pr = planResult ?? (p ? this.#planSnapshot(p) : null);
			const planned = p ? summarize(pr?.actor, pr, pr?.draft ?? planDraft(this.draft, p), this.#fullLadder(p), this.#nameOf) : null;
			const cols = [column(cur, "Current build")];
			if (p) cols.push(column(planned, `${p.name}${this.plans.active === p.id ? " (active)" : ""}`, cur));
			return `<div class="cb-ov ${p ? "cb-ov-two" : ""}">${cols.join("")}</div>`;
		}
		async _tab_plan() {
			const p = this.editingPlan;
			if (!p) return this.#planList();
			return this.#planEditor(p);
		}
		async #planList() {
			const plans = this.plans.list;
			const cards = [];
			for (const p of plans) {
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
      <p class="cb-lead">Map out your character to level ${setting$1("levelCap") || 20}: which class each level goes to, and the subclass, feats, options and spells you want. Keep as many plans as you like. The <strong>active</strong> plan is the one Level Up follows: it marks your planned class and picks, and can fill them in for you.</p>
      <div class="cb-pills"><button type="button" class="cui-btn cb-btn cb-primary" data-act="plan-new"><i class="fa-solid fa-plus"></i> New plan</button></div>
      </section>
      <section class="cb-section">${cards.join("") || `<p class="cb-empty">No plans yet.</p>`}</section>
      ${this.#overviewSection()}`;
		}
		#overviewSection() {
			const plans = this.plans.list;
			const target = plans.find((p) => p.id === this.ovTarget) ?? this.activePlan ?? plans[0] ?? null;
			const pills = plans.length ? `<div class="cb-pills"><span class="cb-dimtext">Compare with:</span>${plans.map((p) => `<button type="button" class="cb-pill ${target?.id === p.id ? "on" : ""}" data-act="ov-target" data-id="${p.id}">${esc(p.name)}</button>`).join("")}</div>` : "";
			return `<section class="cb-section"><h3>Build overview</h3>
      <p class="cb-hint">Your character today${target ? " next to where a plan ends up. What the plan adds is highlighted" : ""}.</p>${pills}
      ${this.#overview(target)}</section>`;
		}
		async #planEditor(p) {
			const cap = setting$1("levelCap") || 20;
			const cur = draftLevel(this.draft);
			const ladder = planLadder(this.draft, p);
			const last = ladder.at(-1)?.level ?? cur;
			const active = this.plans.active === p.id;
			const dupe = (n) => this.lists.classes.filter((c) => c.name === n).length > 1;
			const classOpts = (sel) => this.lists.classes.map((c) => `<option value="${c.uuid}" ${sel === c.uuid ? "selected" : ""}>${esc(c.name)}${dupe(c.name) ? ` (${esc(c.book ?? "")})` : ""}</option>`).join("");
			const rows = [];
			for (const l of ladder) {
				rows.push(`<div class="cb-ladder-row"><span class="cb-level-num">${l.level}</span>
        <select data-act="plan-level" data-level="${l.level}"><option value="">Stop the plan here</option>${classOpts(l.uuid)}</select>
        <span class="cb-dimtext">${esc(await this.#className(l.uuid))} ${l.classLevel}</span></div>`);
			}
			if (last < cap) rows.push(`<div class="cb-ladder-row cb-ladder-next"><span class="cb-level-num">${last + 1}</span>
        <select data-act="plan-level" data-level="${last + 1}"><option value="">Add level ${last + 1}…</option>${classOpts(null)}</select>
        ${ladder.length ? `<button type="button" class="cui-btn cb-btn cb-ghost" data-act="plan-fill" data-uuid="${ladder.at(-1).uuid}"><i class="fa-solid fa-angles-down"></i> ${esc(await this.#className(ladder.at(-1).uuid))} to level ${cap}</button>` : ""}</div>`);
			const warns = [];
			const seen = new Set(this.draft.classes.map((c) => c.uuid));
			for (const l of ladder) {
				if (seen.has(l.uuid)) continue;
				seen.add(l.uuid);
				const doc = await loadItem(l.uuid);
				if (!doc || !this.result?.actor) continue;
				const now = multiclassBlock(this.result.actor, doc);
				const end = this.planResult?.actor ? multiclassBlock(this.planResult.actor, doc) : now;
				if (end) warns.push(`Level ${l.level}, ${doc.name}: ${end}. Your plan never reaches it.`);
				else if (now) warns.push(`Level ${l.level}, ${doc.name}: ${now} today; make sure an ability increase gets you there before level ${l.level}.`);
			}
			const r = this.planResult;
			const blocks = [];
			if (r) {
				for (const l of ladder) {
					const doc = await loadItem(l.uuid);
					blocks.push(await this.#levelBlock(l.classLevel, doc?.system?.identifier, doc?.name, l.level));
					const ident = doc?.system?.identifier;
					const c = (this.planCasters ?? []).find((x) => x.key === ident);
					const np = c && r.actor ? newPicksAt(r.actor, this.draft.rules, ident, l.classLevel) : null;
					if (np && (np.cantrips || np.spells)) blocks.push(this.#planSpellBlock(p, l, c, np));
					for (const e of (r.timeline ?? []).filter((e) => e.tab && e.tab !== "class" && e.kind !== "hp" && e.level === l.level)) blocks.push(await this.#entry(e));
				}
			}
			const errors = (r?.errors ?? []).map((e) => `<div class="cb-error">${esc(e)}</div>`).join("");
			return `<section class="cb-section"><div class="cb-plan-head">
        <button type="button" class="cui-btn cb-btn cb-ghost" data-act="plan-close"><i class="fa-solid fa-arrow-left"></i> All plans</button>
        <input type="text" class="cb-plan-name" data-act="plan-name" value="${esc(p.name)}" data-focus-key="plan-name">
        <button type="button" class="cui-btn cb-btn ${active ? "cb-primary" : ""}" data-act="plan-active" data-id="${p.id}"><i class="fa-solid fa-${active ? "star" : "circle-check"}"></i> ${active ? "Active plan" : "Set active"}</button>
        <button type="button" class="cui-btn cb-btn ${this.planView === "overview" ? "cb-primary" : ""}" data-act="plan-view" data-view="${this.planView === "overview" ? "edit" : "overview"}"><i class="fa-solid fa-${this.planView === "overview" ? "pen" : "table-list"}"></i> ${this.planView === "overview" ? "Edit plan" : "Overview"}</button>
        <button type="button" class="cui-btn cb-btn cb-ghost" data-act="plan-delete" data-id="${p.id}"><i class="fa-solid fa-trash"></i></button>
      </div>
      ${this.planView === "overview" ? `</section><section class="cb-section"><h3>Overview</h3><p class="cb-hint">Today next to the end of this plan; what the plan adds is highlighted.</p>${this.#overview(p, r ? {
				...r,
				draft: this.planDraft
			} : null)}</section>` : `
      <p class="cb-hint">Your character is level ${cur}. Pick a class for each level up to ${cap}; the choices for every planned level appear below. Planned picks never change your character: Level Up only points them out${active ? "" : " once this plan is active"}.</p>
      ${warns.map((w) => `<div class="cb-plan-warn"><i class="fa-solid fa-triangle-exclamation"></i> ${esc(w)}</div>`).join("")}
      <div class="cb-ladder">${rows.join("")}</div></section>
      ${errors}
      ${r ? blocks.join("") || `<p class="cb-hint">Add a level to start planning.</p>` : `<p class="cb-hint"><i class="fa-solid fa-spinner fa-spin"></i> Working out your plan…</p>`}`}`;
		}
		/** The spells one planned level brings: pick exactly that level's new cantrips and spells. */
		#planSpellBlock(p, l, c, np) {
			const at = plannedSpellsAt(p, l.level, c.key);
			const idx = this.spellIdx ?? [];
			const elsewhere = new Map();
			const known = this.isApplied ? this.actor.items.filter((i) => i.type === "spell").map((i) => i._stats?.compendiumSource).filter(Boolean) : [...this.draft.spells?.[c.key]?.cantrips ?? [], ...this.draft.spells?.[c.key]?.spells ?? []];
			for (const u of known) elsewhere.set(u, "Known");
			for (const [lv, byClass] of Object.entries(p.spellsAt ?? {})) {
				if (Number(lv) === l.level) continue;
				for (const u of [...byClass?.[c.key]?.cantrips ?? [], ...byClass?.[c.key]?.spells ?? []]) elsewhere.set(u, `Level ${lv}`);
			}
			const kinds = [];
			if (np.cantrips) kinds.push({
				kind: "cantrips",
				label: "Cantrips",
				max: np.cantrips,
				levels: [0]
			});
			if (np.spells && np.maxLevel) kinds.push({
				kind: "spells",
				label: c.spellbook ? "Spellbook" : "Spells",
				max: np.spells,
				levels: Array.fromRange(np.maxLevel, 1)
			});
			if (!kinds.length) return "";
			const picked = [...at.cantrips, ...at.spells];
			const done = kinds.every((k) => (at[k.kind]?.length ?? 0) >= k.max);
			const counters = kinds.map((k) => `<span class="cb-status ${(at[k.kind]?.length ?? 0) >= k.max ? "done" : "todo"}">${k.label} ${at[k.kind]?.length ?? 0} / ${k.max}</span>`).join(" ");
			const chips = picked.map((u) => idx.find((x) => x.uuid === u)).filter(Boolean).map((sp) => `<span class="cb-chip cb-planned">${esc(sp.name)}${sp.level ? ` <em>${sp.level}</em>` : ""}</span>`).join("");
			const openKey = `planspells|${l.level}|${c.key}`;
			const open = this.expanded.has(openKey);
			let picker = "";
			if (open) {
				const pillKey = `${c.key}@${l.level}`;
				const allLevels = [...np.cantrips ? [0] : [], ...kinds.find((k) => k.kind === "spells")?.levels ?? []];
				const sel = allLevels.includes(this.spellLevel?.[pillKey]) ? this.spellLevel[pillKey] : allLevels[0];
				const kind = sel === 0 ? kinds.find((k) => k.kind === "cantrips") : kinds.find((k) => k.kind === "spells");
				const pills = allLevels.map((v) => `<button type="button" class="cb-pill ${sel === v ? "on" : ""}" data-act="spell-level" data-key="${pillKey}" data-value="${v}">${v === 0 ? "Cantrips" : `Level ${v}`}</button>`).join("");
				const q = (this.search[`plansp-${pillKey}`] ?? "").toLowerCase();
				const list = optionsFor(idx, c, sel).filter((sp) => !q || sp.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
				const mine = new Set(at[kind.kind] ?? []);
				const full = mine.size >= kind.max;
				const schools = CONFIG.DND5E.spellSchools ?? {};
				const rows = list.map((sp) => {
					const on = mine.has(sp.uuid);
					const other = elsewhere.get(sp.uuid);
					return `<div class="cb-option ${on ? "on" : ""}">
          <button type="button" class="cb-option-pick" data-act="plan-spell" data-level="${l.level}" data-key="${c.key}" data-kind="${kind.kind}" data-max="${kind.max}" data-uuid="${sp.uuid}" ${!on && full || other ? "disabled" : ""}>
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
		#luOpen() {
			const r = this.lu?.result;
			if (!r) return 0;
			const choices = r.choices.filter((c) => this.#todo(c) > 0).length;
			const spells = (this.lu.casters ?? []).reduce((n, c) => n + this.#spellsOpen(c), 0);
			return choices + spells;
		}
		/** Use up the player's level-up change (GMs and "anytime" don't count). */
		async #spendRetrain() {
			if (game.user.isGM || (setting$1("retraining") ?? "off") !== "levelup") return;
			await this.actor.setFlag(MODULE_ID, "retrainCredits", Math.max(0, (this.actor.getFlag("character-builder", "retrainCredits") ?? 0) - 1));
		}
		/** Apply the choice being changed to the sheet. */
		async #retrainApply() {
			const a = this.actor;
			const rt = this.rt;
			const c = (this.result?.choices ?? []).find((x) => x.key === rt?.key);
			if (!c || !this.#retrainAllowance().ok) return;
			const after = this.#pickedLabel(c);
			this.busy = true;
			this.#queueRender();
			try {
				await snapshot(a, `Before retraining ${rt.title}`);
				const hp = {
					value: a.system.attributes.hp.value,
					temp: a.system.attributes.hp.temp,
					max: a.system.attributes.hp.max
				};
				if (c.key === "origin|languages") {
					const strip = (v) => String(v).split(":").pop();
					const was = (rt.choices["origin|languages"] ?? []).map(strip);
					const now = (this.draft.choices["origin|languages"] ?? []).map(strip);
					const cur = new Set(a.system.traits.languages.value ?? []);
					for (const l of was) if (!now.includes(l)) cur.delete(l);
					for (const l of now) cur.add(l);
					await a.update({ "system.traits.languages.value": [...cur] });
				} else if (c.key.startsWith("open|")) {
					await writeOpenChoices(a, this.draft);
				} else {
					const [src, , lvl] = c.key.split("|");
					const item = a.items.find((i) => [
						"class",
						"subclass",
						"race",
						"background",
						"feat"
					].includes(i.type) && (i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId) === src);
					if (!item) throw new Error(`${c.itemName} isn't on the sheet.`);
					await applyRetrain(a, this.draft, item.id, Number(lvl) || 0, this.#ctx());
					await writeOpenChoices(a, this.draft);
				}
				const newMax = a.system.attributes.hp.max;
				const value = Math.clamp(hp.value + (newMax - hp.max), 0, newMax);
				if (a.system.attributes.hp.value !== value || (a.system.attributes.hp.temp ?? 0) !== (hp.temp ?? 0)) await a.update({
					"system.attributes.hp.value": value,
					"system.attributes.hp.temp": hp.temp ?? 0
				});
				await writeDraft(a, this.draft);
				await this.#spendRetrain();
				await log(a, `Retrained ${rt.title}: ${rt.label} → ${after}.`);
				ui.notifications.info(`${rt.title}: now ${after}.`);
				this.rt = null;
			} catch (err) {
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
			if (!old || !doc || !this.#retrainAllowance().ok) return;
			this.busy = true;
			this.#queueRender();
			try {
				await snapshot(a, `Before replacing ${old.name}`);
				const data = doc.toObject();
				delete data._id;
				Object.assign(data.system, {
					method: old.system.method,
					prepared: old.system.prepared,
					sourceItem: old.system.sourceItem
				});
				data._stats = {
					...data._stats ?? {},
					compendiumSource: sel.in
				};
				foundry.utils.setProperty(data, `flags.${MODULE_ID}.managed`, true);
				await a.createEmbeddedDocuments("Item", [data]);
				const was = old._stats?.compendiumSource;
				await old.delete();
				const p = this.draft.spells?.[key];
				if (p) {
					for (const k of [
						"cantrips",
						"spells",
						"copied",
						"prepared"
					]) if (Array.isArray(p[k])) p[k] = p[k].map((u) => u === was ? sel.in : u);
				}
				await writeDraft(a, this.draft);
				await this.#spendRetrain();
				await log(a, `Retrained a spell: ${old.name} → ${doc.name}.`);
				ui.notifications.info(`${old.name} replaced with ${doc.name}.`);
				this.rtSpell[key] = {};
			} catch (err) {
				console.error(err);
				ui.notifications.error(`The spell couldn't be replaced: ${err.message}`);
			}
			this.busy = false;
			await this.#recompute();
		}
		/** Whether this user may make a change now, and why not. */
		#retrainAllowance() {
			const mode = setting$1("retraining") ?? "off";
			if (game.user.isGM) return {
				ok: true,
				text: "As GM you can change any choice."
			};
			if (mode === "anytime") return {
				ok: true,
				text: "Your GM lets you change earlier choices at any time."
			};
			if (mode === "levelup") {
				const n = this.actor.getFlag("character-builder", "retrainCredits") ?? 0;
				return n > 0 ? {
					ok: true,
					text: "You can change one earlier choice for this level up."
				} : {
					ok: false,
					text: "You can change one earlier choice each time you level up. Level up first."
				};
			}
			return {
				ok: false,
				text: "Your GM hasn't turned on retraining."
			};
		}
		/** What a choice currently holds, in words. */
		#pickedLabel(c) {
			if (!c) return "";
			if (c.kind === "asi") {
				if (c.featUuid) return fromUuidSync(c.featUuid)?.name ?? "a feat";
				return Object.entries(c.assignments ?? {}).filter(([, v]) => v).map(([a, v]) => `${abilityAbbr(a)} +${v}`).join(", ") || "nothing yet";
			}
			const lab = (v) => c.options?.find((o) => o.value === v)?.label ?? fromUuidSync?.(v)?.name ?? String(v).split(":").pop();
			return (c.picked ?? []).map(lab).join(", ") || "nothing yet";
		}
		/** Choices that can be retrained: answered steps that belong to an item on the sheet (or the open and language steps). */
		#retrainable() {
			const out = [];
			for (const c of this.result?.choices ?? []) {
				if (["unsupported"].includes(c.kind) || c.key.endsWith("|spell-ability")) continue;
				if (this.#remaining(c) > 0 && c.key !== this.rt?.key) continue;
				const group = c.kind === "asi" ? "Ability score improvements and feats" : c.kind === "subclass" ? "Subclass" : c.kind === "trait" ? "Skills, tools and languages" : c.isSpell ? "Spells from features" : c.kind === "items" ? "Feats and class options" : "Other choices";
				out.push({
					c,
					group
				});
			}
			return out;
		}
		async _tab_retrain() {
			const allow = this.#retrainAllowance();
			const intro = `<section class="cb-section"><h3>Retrain</h3>
      <p class="cb-hint">Change an earlier choice. Everything else on your sheet stays as it is: equipment, gold, damage taken, spells. A snapshot is saved first so your GM can undo it.</p>
      <p class="cb-status ${allow.ok ? "done" : "todo"} cb-block">${esc(allow.text)}</p></section>`;
			if (this.rt) {
				const c = (this.result?.choices ?? []).find((x) => x.key === this.rt.key);
				const opened = (this.result?.choices ?? []).filter((x) => x.key !== this.rt.key && !this.rt.keys.has(x.key));
				const now = this.#pickedLabel(c);
				const changed = now !== this.rt.label;
				const ready = c && !this.#remaining(c) && !opened.some((x) => this.#remaining(x) > 0) && changed && !this.busy;
				const parts = [];
				if (c) parts.push(await this.#choice(c));
				for (const x of opened) parts.push(await this.#choice(x));
				return `${intro}<section class="cb-section"><h3>Changing: ${esc(this.rt.title)}</h3>
        <p class="cb-hint">Was <strong>${esc(this.rt.label)}</strong>${changed ? `; now <strong>${esc(now)}</strong>` : ""}.${opened.length ? " Your new pick brings choices of its own, below." : ""}</p>
        ${parts.join("")}
        <div class="cb-apply"><button type="button" class="cui-btn cb-btn cb-primary" data-act="rt-apply" ${ready ? "" : "disabled"}><i class="fa-solid fa-check"></i> Apply change</button>
          <button type="button" class="cui-btn cb-btn cb-ghost" data-act="rt-cancel">Cancel</button></div></section>`;
			}
			const groups = new Map();
			for (const r of this.#retrainable()) {
				if (!groups.has(r.group)) groups.set(r.group, []);
				groups.get(r.group).push(r.c);
			}
			const order = [
				"Subclass",
				"Ability score improvements and feats",
				"Feats and class options",
				"Spells from features",
				"Skills, tools and languages",
				"Other choices"
			];
			const sections = order.filter((g) => groups.has(g)).map((g) => `<section class="cb-section"><h3>${esc(g)}</h3><div class="cb-rt-list">
      ${groups.get(g).sort((a, b) => (a.level ?? 0) - (b.level ?? 0)).map((c) => `<div class="cb-rt-row">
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
			for (const c of casters(a, this.draft.rules)) {
				const mine = a.items.filter((i) => i.type === "spell" && i.system.sourceItem === `class:${c.identifier}` && i.flags?.["character-builder"]?.managed);
				if (!mine.length) continue;
				const sel = this.rtSpell?.[c.key] ?? {};
				const out = mine.find((i) => i.id === sel.out);
				const known = new Set(a.items.filter((i) => i.type === "spell").map((i) => i.name));
				const level = out?.system.level;
				const opts = out ? optionsFor(this.spellIdx ?? [], c, level).filter((sp) => !known.has(sp.name)) : [];
				blocks.push(`<div class="cb-rt-spell"><strong>${esc(c.name)}</strong>
        <select data-act="rt-spell-out" data-key="${esc(c.key)}"><option value="">Spell to replace…</option>
          ${mine.sort((x, y) => x.system.level - y.system.level || x.name.localeCompare(y.name)).map((i) => `<option value="${i.id}" ${sel.out === i.id ? "selected" : ""}>${esc(i.name)} (${i.system.level ? `level ${i.system.level}` : "cantrip"})</option>`).join("")}</select>
        <i class="fa-solid fa-arrow-right"></i>
        <select data-act="rt-spell-in" data-key="${esc(c.key)}" ${out ? "" : "disabled"}><option value="">New ${level ? `level ${level} spell` : "cantrip"}…</option>
          ${opts.map((sp) => `<option value="${sp.uuid}" ${sel.in === sp.uuid ? "selected" : ""}>${esc(sp.name)}</option>`).join("")}</select>
        ${sel.in ? `<button type="button" class="cb-option-more" data-act="read" data-uuid="${esc(sel.in)}" data-tooltip="Read"><i class="fa-solid fa-book-open"></i></button>` : ""}
        <button type="button" class="cui-btn cb-btn" data-act="rt-spell-apply" data-key="${esc(c.key)}" ${allow.ok && out && sel.in && !this.busy ? "" : "disabled"}>Replace</button></div>`);
			}
			if (!blocks.length) return "";
			return `<section class="cb-section"><h3>Class spells</h3><p class="cb-hint">Replace a spell with another of the same level from your class's list.</p>${blocks.join("")}</section>`;
		}
		async _tab_levelup() {
			const a = this.actor;
			const gate = canLevel(a);
			const classes = Object.values(a.classes ?? {});
			const level = a.system.details.level;
			const gm = game.user.isGM;
			const history = a.getFlag("character-builder", "history") ?? [];
			const gmTools = gm ? `<section class="cb-section"><h3>GM tools</h3>
      <div class="cb-pills">
        ${(setting$1("levelUpTrigger") ?? "xp") === "gm" ? `<button type="button" class="cui-btn cb-btn" data-act="lu-grant"><i class="fa-solid fa-gift"></i> Grant a level (${a.getFlag("character-builder", "levelGrants") ?? 0} waiting)</button>` : ""}
        ${setting$1("levelUpTrigger") === "gm" && a.getFlag("character-builder", "levelGrants") > 0 ? `<button type="button" class="cui-btn cb-btn" data-act="lu-takeback" data-tooltip="Removes one granted level that hasn't been used yet. The sheet doesn't change."><i class="fa-solid fa-arrow-turn-down"></i> Take back a level</button>` : ""}
        ${history.length ? `<button type="button" class="cui-btn cb-btn" data-act="lu-restore" data-index="${history.length - 1}"><i class="fa-solid fa-rotate-left"></i> Undo "${esc(history.at(-1).label)}"</button>` : ""}
      </div>
      ${history.length ? `<ul class="cb-history">${history.map((h, i) => `<li><span>${new Date(h.at).toLocaleString()}</span><strong>${esc(h.label)}</strong><em>level ${h.level}</em>
        <button type="button" class="cb-link" data-act="lu-restore" data-index="${i}">Restore</button></li>`).reverse().join("")}</ul>` : `<p class="cb-hint">No snapshots yet. One is saved before every level up.</p>`}
    </section>` : "";
			const changelog = (a.getFlag("character-builder", "log") ?? []).slice(-8).reverse();
			const logHtml = changelog.length ? `<section class="cb-section"><h3>Changelog</h3><ul class="cb-history">${changelog.map((l) => `<li><span>${new Date(l.at).toLocaleString()}</span><strong>${esc(l.text)}</strong><em>${esc(l.by)}</em></li>`).join("")}</ul></section>` : "";
			const plan = this.activePlan;
			const nextUuid = plan?.levels?.[level + 1] ?? null;
			if (!this.lu?.target) {
				const nextDoc = nextUuid ? await loadItem(nextUuid) : null;
				const planBanner = plan ? `<div class="cb-plan-banner"><i class="fa-solid fa-route"></i>
          <span>Your plan <strong>${esc(plan.name)}</strong>${nextDoc ? ` takes <strong>${esc(nextDoc.name)}</strong> at level ${level + 1}.` : ` has nothing for level ${level + 1} yet.`}</span>
          <button type="button" class="cb-link" data-act="tab" data-tab="plan">Open plans</button></div>` : `<p class="cb-hint"><i class="fa-solid fa-route"></i> Tip: make a plan on the <button type="button" class="cb-link" data-act="tab" data-tab="plan">Plan</button> tab and level up will point out what you planned.</p>`;
				const status = gate.ok ? `<p class="cb-status done cb-block"><i class="fa-solid fa-check"></i> Ready to reach level ${level + 1}.</p>` : `<p class="cb-status todo cb-block">${esc(gate.reason)}</p>`;
				const own = classes.map((c) => `<button type="button" class="cb-card ${nextUuid && c._stats?.compendiumSource === nextUuid ? "cb-planned" : ""}" data-act="lu-class" data-id="${c.id}" ${gate.ok || gm ? "" : "disabled"}>
          <img src="${esc(c.img)}" alt=""><div class="cb-card-body"><div class="cb-card-head"><strong>${esc(c.name)}</strong>${nextUuid && c._stats?.compendiumSource === nextUuid ? `<span class="cb-plan-tag"><i class="fa-solid fa-route"></i> Planned</span>` : ""}<span class="cb-book">${c.system.levels} → ${c.system.levels + 1}</span></div>
          <p>${c.subclass ? esc(c.subclass.name) : "Next level in this class"}</p></div></button>`).join("");
				let mc = "";
				if (setting$1("allowMulticlass") !== false) {
					const taken = new Set(classes.map((c) => c.identifier));
					const opts = [];
					const choices = this.lists.classes.filter((c) => !taken.has(c.system?.identifier));
					const docs = await Promise.all(choices.map((e) => loadItem(e.uuid)));
					for (const [n, e] of choices.entries()) {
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
			const t = this.lu.target;
			const r = this.lu.result;
			const name = t.name;
			const newLevel = t.classId ? (a.items.get(t.classId)?.system.levels ?? 0) + 1 : 1;
			const ident = t.identifier;
			const block = r ? await this.#levelBlock(newLevel, ident, name) : `<p class="cb-hint">Working out level ${level + 1}…</p>`;
			const other = (r?.timeline ?? []).filter((e) => e.tab && e.tab !== "class" && e.kind !== "hp");
			const otherHtml = await Promise.all(other.map((e) => this.#entry(e)));
			const spellParts = (this.lu.casters ?? []).map((c) => this.#casterBlock(c)).join("") + (r ? this.#swapBlock(r, t) : "");
			const before = a.system.attributes.hp.max;
			const after = r?.actor?.system?.attributes?.hp?.max ?? before;
			const open = this.#luOpen();
			const errors = (r?.errors ?? []).map((e) => `<div class="cb-error">${esc(e)}</div>`).join("");
			const planPicks = r ? this.#planPicksFor(r) : [];
			const idx = this.spellIdx ?? [];
			let spellPlanned = 0;
			let spellOpen = 0;
			const known = new Set(a.items.filter((i) => i.type === "spell").map((i) => i._stats?.compendiumSource));
			for (const c of this.lu.casters ?? []) {
				const ps = this.#luPlannedSpells(c);
				const have = new Set([...this.draft.spells?.[c.key]?.cantrips ?? [], ...this.draft.spells?.[c.key]?.spells ?? []]);
				for (const u of [...ps.now, ...ps.earlier.map((x) => x.uuid)]) {
					spellPlanned++;
					if (!have.has(u)) spellOpen++;
				}
			}
			const planCount = planPicks.length + spellPlanned;
			const notYet = planPicks.filter((pk) => JSON.stringify(this.draft.choices[pk.key] ?? null) !== JSON.stringify(pk.value)).length + spellOpen;
			const offPlan = plan && nextUuid && t.uuid !== nextUuid && a.items.get(t.classId)?._stats?.compendiumSource !== nextUuid;
			const planBar = plan ? `<div class="cb-plan-banner"><i class="fa-solid fa-route"></i>
        <span>${offPlan ? `Your plan <strong>${esc(plan.name)}</strong> takes a different class at this level; its picks for this class still show.` : `Following <strong>${esc(plan.name)}</strong>.`}
          ${!planCount ? "No planned picks for this level." : !notYet ? planCount > 1 ? `All ${planCount} planned picks are in.` : "Your planned pick is in." : `${planCount} planned pick${planCount > 1 ? "s are" : " is"} marked <span class="cb-plan-tag"><i class="fa-solid fa-route"></i> Planned</span>.`}</span>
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
			if (!t?.classId || !r?.actor) return null;
			const c = casters(r.actor, this.draft.rules).find((x) => x.identifier === t.identifier);
			if (!c) return null;
			const allow = swapAllowance(c);
			return allow.spell || allow.cantrip ? {
				c,
				allow
			} : null;
		}
		/** Spells this class already had before this level (so a swap never trades away a spell picked just now). */
		#knownBefore(c, kind) {
			const onSheet = new Set(this.actor.items.filter((i) => i.type === "spell" && i.system.sourceItem === `class:${c.identifier}`).map((i) => i._stats?.compendiumSource));
			return (this.draft.spells?.[c.key]?.[kind] ?? []).filter((u) => onSheet.has(u));
		}
		/** Level up: optional "replace one spell / one cantrip" for classes whose rules allow it on gaining a level. */
		#swapBlock(r, t) {
			const sc = this.#swapCaster(r, t);
			if (!sc) return "";
			const { c, allow } = sc;
			const idx = this.spellIdx ?? [];
			const byUuid = (u) => idx.find((x) => x.uuid === u);
			const cur = this.draft.luSwap?.[c.key] ?? {};
			const picks = this.draft.spells?.[c.key] ?? {};
			const taken = new Set([...picks.cantrips ?? [], ...picks.spells ?? []]);
			const onSheet = new Set(this.actor.items.filter((i) => i.type === "spell").map((i) => i.name.toLowerCase()));
			const rows = [];
			for (const kind of ["spells", "cantrips"]) {
				if (!(kind === "spells" ? allow.spell : allow.cantrip)) continue;
				const known = this.#knownBefore(c, kind).map(byUuid).filter(Boolean).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
				if (!known.length) continue;
				const sw = cur[kind] ?? {};
				const levels = kind === "cantrips" ? [0] : Array.fromRange(Math.max(c.maxLevel, 0), 1);
				const outOpts = known.map((sp) => `<option value="${sp.uuid}" ${sw.out === sp.uuid ? "selected" : ""}>${esc(sp.name)}${sp.level ? ` (${sp.level})` : ""}</option>`).join("");
				const inOpts = levels.map((l) => {
					const opts = optionsFor(idx, c, l).filter((sp) => !taken.has(sp.uuid) && !onSheet.has(sp.name.toLowerCase()) || sp.uuid === sw.in).sort((a, b) => a.name.localeCompare(b.name));
					if (!opts.length) return "";
					const body = opts.map((sp) => `<option value="${sp.uuid}" ${sw.in === sp.uuid ? "selected" : ""}>${esc(sp.name)}</option>`).join("");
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
			if (!rows.length) return "";
			const rule = swapRule(c);
			return `<section class="cb-section"><h3>${esc(c.name)}: swap a spell <span class="cb-dimtext">(optional)</span></h3>
      <p class="cb-hint"><i class="fa-solid fa-arrow-right-arrow-left"></i> ${esc(rule?.text ?? "")}</p>${rows.join("")}</section>`;
		}
		#previewLevelSoon = debounce(() => this.#previewLevel(), 120);
		/** The active plan's picks that apply to this level-up preview: [{ key, value }]. */
		#planPicksFor(r) {
			const plan = this.activePlan;
			if (!plan || !r) return [];
			return (r.choices ?? []).filter((c) => plan.choices?.[c.key] !== undefined && plan.choices[c.key] !== null).map((c) => ({
				key: c.key,
				value: plan.choices[c.key]
			}));
		}
		/**
		* At level up: this caster's planned spells for the level being reached, plus any planned for an
		* earlier level that weren't learned (so nothing in the plan gets lost). Uuids, not yet known.
		*/
		#luPlannedSpells(c) {
			const plan = this.activePlan;
			if (!plan || this.tab !== "levelup" || !this.lu?.target) return {
				now: [],
				earlier: []
			};
			const next = this.actor.system.details.level + 1;
			const known = new Set(this.actor.items.filter((i) => i.type === "spell").map((i) => i._stats?.compendiumSource));
			const idx = this.spellIdx ?? [];
			const ok = (u) => {
				const sp = idx.find((x) => x.uuid === u);
				return !!sp && !known.has(u) && sp.level <= c.maxLevel;
			};
			const at = plannedSpellsAt(plan, next, c.key);
			const now = [...at.cantrips, ...at.spells].filter(ok);
			const earlier = plannedSpellsBefore(plan, next, c.key).filter((x) => ok(x.uuid) && !now.includes(x.uuid));
			return {
				now,
				earlier
			};
		}
		/** Copy this level's planned spells (then earlier ones not learned yet) into the build, up to the counts. */
		#fillSpellsFromPlan(c) {
			const ps = this.#luPlannedSpells(c);
			const planned = [...ps.now, ...ps.earlier.map((x) => x.uuid)];
			if (!planned.length) return false;
			const idx = this.spellIdx ?? [];
			const d = this.draft;
			const cur = d.spells?.[c.key] ?? {};
			let changed = false;
			const next = { ...cur };
			for (const [kind, max] of [["cantrips", c.cantrips || 0], ["spells", c.spellbook ?? c.spells ?? 0]]) {
				const have = [...cur[kind] ?? []];
				for (const u of planned) {
					if (have.length >= max) break;
					const sp = idx.find((x) => x.uuid === u);
					if (!sp || have.includes(u) || kind === "cantrips" !== (sp.level === 0)) continue;
					have.push(u);
					changed = true;
				}
				next[kind] = have;
			}
			if (changed) {
				d.spells = {
					...d.spells ?? {},
					[c.key]: next
				};
				this.#setSkipped(this.#spellSkipKey(c), false);
			}
			return changed;
		}
		/** Fill this level's choices (and spells) from the active plan. Returns true if anything changed. */
		#fillFromPlan() {
			const r = this.lu?.result;
			let changed = false;
			for (const { key, value } of this.#planPicksFor(r)) {
				if (JSON.stringify(this.draft.choices[key] ?? null) === JSON.stringify(value)) continue;
				this.draft.choices[key] = foundry.utils.deepClone(value);
				this.#setSkipped(key, false);
				changed = true;
			}
			for (const c of this.lu?.casters ?? []) changed = this.#fillSpellsFromPlan(c) || changed;
			return changed;
		}
		async #previewLevel() {
			const t = this.lu?.target;
			if (!t) return;
			const run = ++this.#runId;
			if (t.identifier && !this.subclassCache.has(t.identifier)) this.subclassCache.set(t.identifier, await options("subclass", this.draft.rules, { classIdentifier: t.identifier }));
			const r = await previewLevelUp(this.actor, this.draft, t, this.#ctx());
			if (run !== this.#runId) return;
			this.lu.result = r;
			const now = casters(this.actor, this.draft.rules);
			this.lu.casters = casters(r.actor, this.draft.rules).filter((c) => {
				const b = now.find((x) => x.key === c.key);
				return !b || c.cantrips > b.cantrips || (c.spellbook ?? c.spells) > (b.spellbook ?? b.spells) || c.maxLevel > b.maxLevel;
			});
			if (this.lu.usePlan && (this.lu.planPasses ?? 0) < 4 && this.#fillFromPlan()) {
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
			if (!gate.ok && !game.user.isGM) return ui.notifications.warn(gate.reason);
			this.busy = true;
			this.#queueRender();
			try {
				const before = {
					ids: new Set(a.items.map((i) => i.id)),
					hp: a.system.attributes.hp.max,
					level: a.system.details.level
				};
				await snapshot(a, `Before level ${before.level + 1}`);
				await applyLevelUp(a, this.draft, t, this.#ctx());
				await writeOpenChoices(a, this.draft);
				const swapped = [];
				for (const [key, kinds] of Object.entries(this.draft.luSwap ?? {})) {
					for (const [kind, sw] of Object.entries(kinds ?? {})) {
						const list = this.draft.spells?.[key]?.[kind];
						if (!sw?.out || !sw?.in || !list?.includes(sw.out) || list.includes(sw.in)) continue;
						this.draft.spells[key][kind] = list.map((u) => u === sw.out ? sw.in : u);
						swapped.push({
							key,
							out: sw.out,
							in: sw.in
						});
					}
				}
				const have = new Set(a.items.filter((i) => i.type === "spell").map((i) => `${i.system.sourceItem}|${i._stats?.compendiumSource}`));
				const wanted = await spellItems(this.draft, casters(a, this.draft.rules));
				const fresh = wanted.filter((sd) => !have.has(`${sd.system.sourceItem}|${sd._stats?.compendiumSource}`));
				if (fresh.length) await a.createEmbeddedDocuments("Item", fresh);
				const prepOf = new Map(wanted.map((sd) => [`${sd.system.sourceItem}|${sd._stats?.compendiumSource}`, sd.system.prepared]));
				const prepUpd = a.items.filter((i) => i.type === "spell" && i.flags?.["character-builder"]?.managed).map((i) => ({
					i,
					want: prepOf.get(`${i.system.sourceItem}|${i._stats?.compendiumSource}`)
				})).filter((x) => x.want !== undefined && x.i.system.prepared !== x.want && x.i.system.prepared !== 2).map((x) => ({
					_id: x.i.id,
					"system.prepared": x.want
				}));
				if (prepUpd.length) await a.updateEmbeddedDocuments("Item", prepUpd);
				if (swapped.length) {
					const gone = a.items.filter((i) => i.type === "spell" && swapped.some((sw) => i.system.sourceItem === `class:${sw.key}` && i._stats?.compendiumSource === sw.out));
					const names = swapped.map((sw) => `${(this.spellIdx ?? []).find((x) => x.uuid === sw.out)?.name ?? "a spell"} for ${(this.spellIdx ?? []).find((x) => x.uuid === sw.in)?.name ?? "a spell"}`);
					if (gone.length) await a.deleteEmbeddedDocuments("Item", gone.map((i) => i.id));
					await log(a, `Swapped ${names.join(" and ")}.`);
				}
				delete this.draft.luSwap;
				if (t.classId) {
					const src = a.items.get(t.classId)?._stats?.compendiumSource;
					const dc = this.draft.classes.find((c) => c.uuid === src);
					if (dc) dc.levels += 1;
				} else this.draft.classes.push({
					uuid: t.uuid,
					levels: 1
				});
				await writeDraft(a, this.draft);
				if (gate.grant) await a.setFlag(MODULE_ID, "levelGrants", Math.max(0, (a.getFlag("character-builder", "levelGrants") ?? 1) - 1));
				if ((setting$1("retraining") ?? "off") === "levelup") await a.setFlag(MODULE_ID, "retrainCredits", 1);
				const gainedHp = a.system.attributes.hp.max - before.hp;
				if (gainedHp > 0) await a.update({ "system.attributes.hp.value": a.system.attributes.hp.value + gainedHp });
				const card = await levelCard(a, before, `${t.name} ${t.classId ? a.items.get(t.classId)?.system.levels : 1}`);
				await log(a, `Reached level ${card.level} (${t.name})${card.feats.length ? `: ${card.feats.join(", ")}` : ""}.`);
				ui.notifications.info(`${a.name} reached level ${card.level}.`);
				this.lu = {};
			} catch (err) {
				console.error(err);
				ui.notifications.error(`Level up failed: ${err.message}`);
			}
			this.busy = false;
			clearDocCache();
			await this.#recompute();
		}
		/** One timeline entry: granted features (as cards) or a choice. */
		async #entry(e) {
			if (e.kind === "grant") {
				return (await Promise.all(e.items.map((it) => this.#featureCard(it)))).join("");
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
			const orig = (this.spellIdx ?? []).find((sp) => sp.uuid === it.originalUuid) ?? (this.spellIdx ?? []).find((sp) => sp.name === it.original);
			const lists = orig ? [...orig.classes] : [];
			const opts = byRules((this.spellIdx ?? []).filter((sp) => sp.level === it.spellLevel && rulesAllowed("spell", sp.rules, this.draft.rules) && (!lists.length || lists.some((l) => sp.classes.has(l))) && sp.name !== it.original), this.draft.rules).sort((a, b) => a.name.localeCompare(b.name));
			const cur = this.draft.swaps?.[it.swapKey] ?? "";
			return `<div class="cb-swap"><i class="fa-solid fa-arrow-right-arrow-left"></i>
      <select data-act="swap-spell" data-key="${esc(it.swapKey)}">
        <option value="">Keep ${esc(it.original)}</option>
        ${opts.map((o) => `<option value="${o.uuid}" ${cur === o.uuid ? "selected" : ""}>${esc(o.name)} (${esc(o.book)})</option>`).join("")}
      </select>${lists.length ? `<span class="cb-dimtext">${lists.map((l) => l.capitalize()).join(", ")} ${it.spellLevel ? `level ${it.spellLevel}` : "cantrips"}</span>` : ""}</div>`;
		}
		/** At level up: the active plan's picks for this choice, as a Set (null when the plan says nothing). */
		#planned(c) {
			if (this.tab !== "levelup" || !this.lu?.target) return null;
			const v = plannedValues(this.activePlan, c.key);
			return v ? new Set(v) : null;
		}
		/** "Your plan: X [Use]" under a level-up choice whose picks differ from the plan. */
		async #planNote(c) {
			if (this.tab !== "levelup" || !this.lu?.target) return "";
			const raw = this.activePlan?.choices?.[c.key];
			if (raw === undefined || raw === null) return "";
			const cur = this.draft.choices?.[c.key];
			const same = JSON.stringify(cur ?? null) === JSON.stringify(raw);
			let label;
			if (c.kind === "asi") {
				if (raw.type === "feat") label = raw.uuid ? (await loadItem(raw.uuid))?.name ?? "a feat" : "a feat (not chosen yet)";
				else label = Object.entries(raw.assignments ?? {}).filter(([, v]) => v).map(([a, v]) => `${signed(v)} ${abilityAbbr(a)}`).join(", ") || "ability scores";
			} else {
				const vals = plannedValues(this.activePlan, c.key) ?? [];
				const names = [];
				for (const v of vals) names.push(c.options?.find((o) => o.value === v)?.label ?? (v.startsWith?.("Compendium.") ? (await loadItem(v))?.name : dnd5e.documents.Trait.keyLabel?.(v)) ?? v);
				label = names.join(", ");
			}
			if (!label) return "";
			return same ? `<div class="cb-plan-note ok"><i class="fa-solid fa-route"></i> Following your plan: ${esc(label)}</div>` : `<div class="cb-plan-note"><i class="fa-solid fa-route"></i> Your plan: <strong>${esc(label)}</strong>
          <button type="button" class="cui-btn cb-btn cb-mini-btn" data-act="lu-use-pick" data-key="${esc(c.key)}">Use</button></div>`;
		}
		async #choice(c) {
			const left = this.#remaining(c);
			if (left && !this.#planMode && !this.rt && this.#isSkipped(c.key)) return `<div class="cb-choice skipped">
      <div class="cb-choice-head"><strong>${esc(c.title)}</strong><span class="cb-from">${esc(c.itemName)}</span><span class="cb-status warn">Skipped</span></div>
      ${this.#skippedNote(c.key, "You skipped this decision.")}</div>`;
			const planned = this.#planned(c);
			const status = c.kind === "unsupported" ? `<span class="cb-status warn">Not supported yet</span>` : left ? `<span class="cb-status todo">Choose ${left}</span>` : `<span class="cb-status done"><i class="fa-solid fa-check"></i></span>`;
			let body = "";
			if (c.kind === "trait") body = await this.#traitChoice(c);
			else if (c.kind === "items" || c.kind === "subclass") body = await this.#itemChoice(c);
			else if (c.kind === "ability" || c.kind === "size") body = `<select data-act="choose-one" data-key="${esc(c.key)}">
        <option value="">Choose…</option>${c.options.map((o) => `<option value="${o.value}" ${c.picked.includes(o.value) ? "selected" : ""}>${esc(o.label)}${planned?.has(o.value) ? " (planned)" : ""}</option>`).join("")}</select>
        ${c.items?.length ? `<div class="cb-chips">${c.items.map((i) => `<span class="cb-chip"><img src="${esc(i.img)}" alt="">${esc(i.name)}</span>`).join("")}</div>` : ""}`;
			else if (c.kind === "asi") body = await this.#asiChoice(c);
			else if (c.kind === "open") body = await this.#openChoice(c);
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
			if (c.options.length) {
				const full = c.picked.length >= c.count;
				const isDamage = (o) => Object.values(CONFIG.DND5E.damageTypes).some((d) => d.label.toLowerCase() === o.value.toLowerCase());
				const descOf = async (o) => o.desc || (isDamage(o) ? await describeDamage(o.value) : "");
				const chips = c.options.map((o) => {
					const on = c.picked.includes(o.value);
					const tip = o.desc ? `data-desc-text="${esc(o.desc)}"` : isDamage(o) ? `data-desc-damage="${esc(o.value)}"` : "";
					return `<button type="button" class="cb-chip cb-toggle ${tip ? "cb-has-desc" : ""} ${on ? "on" : ""} ${this.#planned(c)?.has(o.value) ? "cb-planned" : ""}" data-act="${c.count > 1 ? "toggle" : "choose-open"}" data-key="${esc(c.key)}" data-value="${esc(o.value)}" data-count="${c.count}" ${tip} ${!on && full && c.count > 1 ? "disabled" : ""}>${on ? `<i class="fa-solid fa-check"></i>` : ""}${esc(o.label)}</button>`;
				}).join("");
				const picked = c.options.filter((o) => c.picked.includes(o.value));
				const descs = (await Promise.all(picked.map(descOf))).map((d, i) => d ? `<div class="cb-pick-desc"><strong>${esc(picked[i].label)}</strong>${d}</div>` : "").filter(Boolean);
				return `<div class="cb-chips">${chips}</div>${descs.length ? `<div class="cb-pick-descs">${descs.join("")}</div>` : ""}`;
			}
			return `<input type="text" class="cb-open-text" data-act="open-text" data-key="${esc(c.key)}" value="${esc(c.picked[0] ?? "")}" placeholder="Write your choice${c.count > 1 ? `s (${c.count}, separated by commas)` : ""}" data-focus-key="open-${esc(c.key)}">`;
		}
		async #traitChoice(c) {
			const full = c.picked.length >= c.count;
			const planned = this.#planned(c);
			const grants = c.grants?.length ? `<div class="cb-grants">Also gives: ${c.grants.map((g) => `<span class="cb-chip cb-has-desc" data-desc="${esc(g.value)}">${esc(g.label)}</span>`).join("")}</div>` : "";
			const groups = new Map();
			for (const o of c.options) (groups.get(o.group ?? "") ?? groups.set(o.group ?? "", []).get(o.group ?? "")).push(o);
			const html = [...groups.entries()].map(([g, opts]) => `${g ? `<div class="cb-group">${esc(g)}</div>` : ""}<div class="cb-chips">${opts.map((o) => {
				const on = c.picked.includes(o.value);
				return `<button type="button" class="cb-chip cb-toggle cb-has-desc ${on ? "on" : ""} ${planned?.has(o.value) ? "cb-planned" : ""}" data-act="toggle" data-key="${esc(c.key)}" data-value="${esc(o.value)}" data-desc="${esc(o.value)}" data-count="${c.count}" ${!on && full ? "disabled" : ""}>${on ? `<i class="fa-solid fa-check"></i>` : ""}${esc(o.label)}</button>`;
			}).join("")}</div>`).join("");
			const shown = [...c.picked.map((v) => c.options.find((o) => o.value === v) ?? {
				value: v,
				label: dnd5e.documents.Trait.keyLabel(v) ?? v
			})];
			const descs = (await Promise.all(shown.map((o) => describeTrait(o.value)))).map((d, i) => d ? `<div class="cb-pick-desc"><strong>${esc(shown[i].label)}</strong>${d}</div>` : "").filter(Boolean);
			return `${html}${grants}${descs.length ? `<div class="cb-pick-descs">${descs.join("")}</div>` : ""}`;
		}
		async #itemChoice(c) {
			const full = c.picked.length >= c.count;
			const planned = this.#planned(c);
			const cards = [];
			const skey = `items-${c.key}`;
			const q = (this.search[skey] ?? "").toLowerCase();
			let shown = c.search && q ? c.options.filter((o) => c.picked.includes(o.value) || o.label.toLowerCase().includes(q)) : c.options;
			if (planned) shown = [...shown].sort((a, b) => (planned.has(b.value) ? 1 : 0) - (planned.has(a.value) ? 1 : 0));
			for (const o of shown) {
				const on = c.picked.includes(o.value);
				const open = this.expanded.has(`${c.key}|${o.value}`) || c.autoOpen && on && !this.collapsed?.has(`${c.key}|${o.value}`);
				const desc = open && !c.isSpell ? await this.#desc(o.uuid ?? o.value) : "";
				cards.push(`<div class="cb-option ${on ? "on" : ""} ${open ? "open" : ""} ${planned?.has(o.value) ? "cb-planned" : ""}">
        <button type="button" class="cb-option-pick" data-act="${c.kind === "subclass" ? "choose-one" : "toggle"}" data-key="${esc(c.key)}" data-value="${esc(o.value)}" data-count="${c.count}" ${c.isSpell ? `data-read="${esc(o.uuid ?? o.value)}"` : ""} ${!on && full && c.kind !== "subclass" ? "disabled" : ""}>
          <i class="fa-${on ? "solid fa-circle-check" : "regular fa-circle"}"></i>
          <img src="${esc(o.img)}" alt=""><strong>${esc(o.label)}</strong>${o.meta ? `<span class="cb-dimtext">${esc(o.meta)}</span>` : ""}${o.book ? `<span class="cb-book">${esc(o.book)}</span>` : ""}</button>
        ${c.isSpell ? `<button type="button" class="cb-option-more ${this.reader === (o.uuid ?? o.value) ? "on" : ""}" data-act="read" data-uuid="${esc(o.uuid ?? o.value)}" data-tooltip="Read"><i class="fa-solid fa-book-open"></i></button>` : `<button type="button" class="cb-option-more" data-act="expand" data-open="${open ? 1 : 0}" data-uuid="${c.key}|${o.value}" data-tooltip="${open ? "Hide" : "Read"}"><i class="fa-solid fa-book-open"></i></button>`}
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
			const rows = c.abilities.map((a) => {
				const v = c.assignments[a] ?? 0;
				const score = c.scores?.[a] ?? "";
				return `<div class="cb-asi-row"><span>${abilityLabel(a)}</span><em>${score}</em>
        <button type="button" class="cb-mini" data-act="asi" data-key="${esc(c.key)}" data-ability="${a}" data-delta="-1" ${!v ? "disabled" : ""}><i class="fa-solid fa-minus"></i></button>
        <strong>${v ? signed(v) : "0"}</strong>
        <button type="button" class="cb-mini" data-act="asi" data-key="${esc(c.key)}" data-ability="${a}" data-delta="1" ${c.spent >= c.points || v >= c.cap ? "disabled" : ""}><i class="fa-solid fa-plus"></i></button></div>`;
			}).join("");
			let featPick = "";
			if (c.allowFeat) {
				const mode = `<div class="cb-pills cb-asi-mode">
        <button type="button" class="cb-pill ${isFeat ? "" : "on"}" data-act="asi-mode" data-key="${esc(c.key)}" data-value="asi"><i class="fa-solid fa-arrow-up"></i> Ability scores</button>
        <button type="button" class="cb-pill ${isFeat ? "on" : ""}" data-act="asi-mode" data-key="${esc(c.key)}" data-value="feat"><i class="fa-solid fa-star"></i> Take a feat</button></div>`;
				let inner = "";
				if (isFeat && pick.uuid) {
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
				} else if (isFeat) {
					const skey = `feat-${c.key}`;
					const q = (this.search[skey] ?? "").toLowerCase();
					const feats = (this.lists.feats ?? []).filter((f) => !q || f.name.toLowerCase().includes(q) || blurb(f.system?.description?.value, 400).toLowerCase().includes(q)).sort((a, b) => (planned?.has(b.uuid) ? 1 : 0) - (planned?.has(a.uuid) ? 1 : 0));
					inner = `<div class="cb-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Search ${this.lists.feats?.length ?? 0} feats" value="${esc(this.search[skey] ?? "")}" data-act="search" data-key="${esc(skey)}" data-focus-key="search-${esc(skey)}"></div>
          <div class="cb-grid cb-feat-grid">${feats.map((f) => `<button type="button" class="cb-card ${planned?.has(f.uuid) ? "cb-planned" : ""}" data-act="asi-feat-pick" data-key="${esc(c.key)}" data-value="${f.uuid}">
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
		async _tab_species() {
			const d = this.draft;
			if (!d.species) return `<section class="cb-section"><h3>Choose a species</h3>
      <p class="cb-hint">Species with lineages appear once per lineage, e.g. Elf (Drow).</p>
      ${this.#pickGrid(this.lists.species, "pick-species", null, {
				search: "Search species",
				empty: `No ${d.rules} species found.`
			})}</section>`;
			return this.#originTab("species", d.species, "clear-species");
		}
		async _tab_background() {
			const d = this.draft;
			if (!d.background) return `<section class="cb-section"><h3>Choose a background</h3>
      <p class="cb-hint">${d.rules === "2024" ? "Your background gives your ability score increases, an origin feat, skills, a tool and equipment." : "Your background gives skills, tools or languages, equipment and a feature."}</p>
      ${this.#pickGrid(this.lists.backgrounds, "pick-background", null, {
				search: "Search backgrounds",
				empty: `No ${d.rules} backgrounds found.`
			})}</section>`;
			return this.#originTab("background", d.background, "clear-background");
		}
		async #originTab(tab, uuid, change) {
			let hero = await this.#hero(uuid, { change });
			if (tab === "background" && isCustom(await loadItem(uuid))) hero += `<label class="cb-field cb-custom-name"><span>Name your background</span>
      <input type="text" data-act="bg-name" value="${esc(this.draft.details.backgroundName ?? "")}" placeholder="e.g. Deckhand of the Stormdagger fleet" data-focus-key="bg-name"></label>`;
			if (tab === "species" && isCustom(await loadItem(uuid))) hero += `<label class="cb-field cb-custom-name"><span>Name your species</span>
      <input type="text" data-act="species-name" value="${esc(this.draft.details.speciesName ?? "")}" placeholder="e.g. Tidekin" data-focus-key="species-name"></label>`;
			const entries = (this.result?.timeline ?? []).filter((e) => e.tab === tab);
			const now = [];
			const later = [];
			for (const e of entries) (e.level > 1 ? later : now).push(e);
			const parts = await Promise.all(now.map((e) => this.#entry(e)));
			let laterHtml = "";
			if (later.length) {
				const rows = await Promise.all(later.map(async (e) => `<div class="cb-later"><span class="cb-level-num">${e.level}</span><div>${await this.#entry(e)}</div></div>`));
				laterHtml = `<section class="cb-section"><h3>At higher levels</h3>${rows.join("")}</section>`;
			}
			return `<section class="cb-section">${hero}</section>
      <section class="cb-section"><h3>Traits and choices</h3>${parts.join("") || `<p class="cb-hint">Nothing to choose.</p>`}</section>${laterHtml}`;
		}
		async _tab_abilities() {
			const ab = this.draft.abilities;
			const allowed = [...setting$1("abilityMethods") ?? Object.keys(METHODS)];
			const methods = Object.entries(METHODS).filter(([k]) => allowed.includes(k)).map(([k, m]) => `<button type="button" class="cb-method ${ab.method === k ? "on" : ""}" data-act="method" data-value="${k}">
      <i class="fa-solid ${m.icon}"></i><strong>${m.label}</strong></button>`).join("");
			const ev = evaluate(ab);
			let body = "";
			if (ab.method === "pointbuy") body = this.#pointBuy(ev);
			else if (ab.method === "manual") body = this.#manual(ev);
			else if (ab.method === "grid") body = this.#grid(ab) + (ev.pool ? this.#assign(ev, ab) : "");
			else if (ab.method === "roll") body = (validScores(ab.rolled, 6) ? "" : `<button type="button" class="cui-btn cb-btn cb-primary" data-act="roll-scores"><i class="fa-solid fa-dice"></i> Roll six scores</button>`) + (ev.pool ? this.#assign(ev, ab) : "");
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
			const left = 27 - (ev.spent ?? 0);
			const rows = ABILITIES.map((a) => {
				const v = ev.scores[a] ?? 8;
				const next = POINT_COST[v + 1];
				return `<div class="cb-score">
        <span>${abilityLabel(a)}</span>
        <button type="button" class="cb-mini" data-act="pb" data-ability="${a}" data-delta="-1" ${v <= 8 ? "disabled" : ""}><i class="fa-solid fa-minus"></i></button>
        <strong>${v}</strong>
        <button type="button" class="cb-mini" data-act="pb" data-ability="${a}" data-delta="1" ${v >= 15 || next - POINT_COST[v] > left ? "disabled" : ""}><i class="fa-solid fa-plus"></i></button>
        <em>${POINT_COST[v]} pts</em></div>`;
			}).join("");
			return `<div class="cb-points"><strong>${left}</strong> of ${27} points left</div><div class="cb-scores">${rows}</div>`;
		}
		#manual(ev) {
			return `<div class="cb-scores">${ABILITIES.map((a) => `<div class="cb-score"><span>${abilityLabel(a)}</span>
      <input type="number" min="1" max="30" value="${ev.scores[a] ?? ""}" data-act="manual" data-ability="${a}" data-focus-key="manual-${a}"></div>`).join("")}</div>`;
		}
		#assign(ev, ab) {
			if (!ev.pool) return "";
			const used = new Map(Object.entries(ab.assign ?? {}).map(([a, i]) => [i, a]));
			const pool = ev.pool.map((v, i) => `<span class="cb-pool ${used.has(i) ? "used" : ""}">${v}</span>`).join("");
			const rows = ABILITIES.map((a) => {
				const cur = ab.assign?.[a];
				const opts = ev.pool.map((v, i) => `<option value="${i}" ${cur === i ? "selected" : ""} ${used.has(i) && used.get(i) !== a ? "disabled" : ""}>${v}</option>`).join("");
				return `<div class="cb-score"><span>${abilityLabel(a)}</span><select data-act="assign" data-ability="${a}"><option value="">—</option>${opts}</select></div>`;
			}).join("");
			return `<div class="cb-poolrow">Scores to assign: ${pool}</div><div class="cb-scores">${rows}</div>`;
		}
		#grid(ab) {
			if (!validScores(ab.grid, 9)) return `<button type="button" class="cui-btn cb-btn cb-primary" data-act="roll-grid"><i class="fa-solid fa-dice"></i> Roll the grid</button>`;
			const sel = ab.lines ?? [];
			const cells = new Set(sel.flatMap((l) => LINES[l]?.cells ?? []));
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
			const rows = ABILITIES.map((k) => {
				const base = this.draft.base?.[k];
				const total = a?.system.abilities[k]?.value;
				const bonus = base && total ? total - base : 0;
				return `<tr><th>${abilityLabel(k)}</th><td>${base ?? "—"}</td><td>${bonus ? signed(bonus) : ""}</td><td><strong>${total ?? "—"}</strong></td><td>${total ? signed(mod(total)) : ""}</td></tr>`;
			}).join("");
			return `<table class="cb-table"><thead><tr><th></th><th>Base</th><th>Bonus</th><th>Total</th><th>Mod</th></tr></thead><tbody>${rows}</tbody></table>`;
		}
		#spellsOpen(c) {
			if (this.#isSkipped(this.#spellSkipKey(c))) return 0;
			const p = this.#src.spells?.[c.key] ?? {};
			const want = (c.cantrips || 0) + (c.spellbook ?? c.spells ?? 0);
			const have = Math.min(c.cantrips || 0, p.cantrips?.length ?? 0) + Math.min(c.spellbook ?? c.spells ?? 0, p.spells?.length ?? 0);
			if (want > have) return 1;
			if (c.spellbook != null && Array.isArray(p.prepared) && preparedFor(p, c).size < Math.min(c.spells, bookSpells(p).length)) return 1;
			return 0;
		}
		async _tab_spells() {
			const list = this.casters ?? [];
			if (!list.length) return `<section class="cb-section"><h3>Spells</h3><p class="cb-hint">Your class doesn't cast spells${this.draft.classes.length ? " at this level" : " yet"}. Spells you get from your species or feats are listed on their tabs.</p></section>`;
			const always = (this.result?.actor?.items ?? []).filter((i) => i.type === "spell");
			const parts = [];
			for (const c of list) parts.push(this.#casterBlock(c));
			const alwaysHtml = always.length ? `<section class="cb-section"><h3>Spells you always have</h3><p class="cb-hint">From your species, background, feats or subclass. They don't count against your choices.</p>
      <div class="cb-chips">${always.map((i) => `<button type="button" class="cb-chip cb-chip-read" data-act="read" data-uuid="${esc(i._stats?.compendiumSource ?? i.uuid)}" data-tooltip="Read"><img src="${esc(i.img)}" alt="">${esc(i.name)}</button>`).join("")}</div></section>` : "";
			return parts.join("") + alwaysHtml;
		}
		#casterBlock(c) {
			const p = this.#src.spells?.[c.key] ?? {};
			const skipKey = this.#spellSkipKey(c);
			if (this.#isSkipped(skipKey)) {
				const n = (p.cantrips?.length ?? 0) + (p.spells?.length ?? 0);
				return `<section class="cb-section cb-skipped"><h3>${esc(c.name)} spells <span class="cb-status warn">Skipped</span></h3>
        ${this.#skippedNote(skipKey, `You skipped choosing these spells.${n ? ` The ${n} already picked ${n > 1 ? "are" : "is"} kept.` : ""}`)}</section>`;
			}
			const planSp = this.#luPlannedSpells(c);
			const plannedSet = new Set([...planSp.now, ...planSp.earlier.map((x) => x.uuid)]);
			const kinds = [];
			if (c.cantrips) kinds.push({
				kind: "cantrips",
				label: "Cantrips",
				max: c.cantrips,
				levels: [0]
			});
			const spellMax = c.spellbook ?? c.spells;
			const lvls = Array.fromRange(Math.max(c.maxLevel, 0), 1);
			if (spellMax && lvls.length) kinds.push({
				kind: "spells",
				label: c.spellbook ? "Spellbook" : "Spells",
				max: spellMax,
				levels: lvls
			});
			const isBook = c.spellbook != null;
			const counters = kinds.map((k) => {
				const n = p[k.kind]?.length ?? 0;
				return `<span class="cb-status ${n >= k.max ? "done" : "todo"}">${k.label} ${n} / ${k.max}</span>`;
			}).join(" ");
			const copyMode = isBook && !!this.copyMode?.[c.key];
			const sel = this.spellLevel?.[c.key] ?? (c.cantrips ? 0 : 1);
			const levelPills = [...c.cantrips ? [0] : [], ...lvls].map((l) => `<button type="button" class="cb-pill ${sel === l ? "on" : ""}" data-act="spell-level" data-key="${c.key}" data-value="${l}">${l === 0 ? "Cantrips" : `Level ${l}`}</button>`).join("") + (isBook && lvls.length ? `<button type="button" class="cb-pill cb-pill-alt ${copyMode ? "on" : ""}" data-act="spell-copy-mode" data-key="${c.key}" data-tooltip="Spells found on adventures (scrolls, other spellbooks), copied into your book">
          <i class="fa-solid fa-feather-pointed"></i> Copy a found spell</button>` : "");
			let kind = sel === 0 ? kinds.find((k) => k.kind === "cantrips") : kinds.find((k) => k.kind === "spells");
			if (copyMode && sel > 0) kind = {
				kind: "copied",
				label: "Copied",
				max: 999,
				levels: lvls
			};
			const q = (this.search[`spells-${c.key}`] ?? "").toLowerCase();
			const f = this.spellFilter[c.key] ?? {};
			const all = kind ? optionsFor(this.spellIdx ?? [], c, sel) : [];
			const opts = all.filter((s) => (!q || s.name.toLowerCase().includes(q)) && (!f.school || s.school === f.school) && (!f.book || s.book === f.book) && (!f.ritual || s.ritual) && (!f.conc || (f.conc === "yes" ? s.concentration : !s.concentration)) && (!f.list || (f.list === "expanded" ? c.expanded?.has(s.name.toLowerCase()) : s.classes.has(f.list)))).sort((a, b) => (plannedSet.has(b.uuid) ? 1 : 0) - (plannedSet.has(a.uuid) ? 1 : 0));
			const filters = kind ? this.#spellFilters(c, all, f, opts.length) : "";
			const picked = new Set(kind ? p[kind.kind] ?? [] : []);
			const full = kind && picked.size >= kind.max;
			const inBookOther = new Set(kind?.kind === "copied" ? p.spells ?? [] : kind?.kind === "spells" ? p.copied ?? [] : []);
			const schools = CONFIG.DND5E.spellSchools ?? {};
			const grantedNames = new Set((this.result?.actor?.items ?? []).filter((i) => i.type === "spell").map((i) => i.name));
			const rows = opts.map((s) => {
				const on = picked.has(s.uuid);
				const have = !on && grantedNames.has(s.name);
				const open = this.expanded.has(`spell|${s.uuid}`);
				return `<div class="cb-option ${on ? "on" : ""} ${open ? "open" : ""} ${plannedSet.has(s.uuid) ? "cb-planned" : ""}">
        <button type="button" class="cb-option-pick" data-act="spell-pick" data-key="${c.key}" data-kind="${kind.kind}" data-max="${kind.max}" data-uuid="${s.uuid}" ${!on && full || inBookOther.has(s.uuid) || have ? "disabled" : ""}>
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
			const schools = [...new Set(all.map((s) => s.school).filter(Boolean))].map((k) => [k, CONFIG.DND5E.spellSchools[k]?.label ?? k]).sort((a, b) => a[1].localeCompare(b[1]));
			const books = [...new Set(all.map((s) => s.book).filter(Boolean))].sort().map((b) => [b, b]);
			const lists = c.lists.length > 1 || c.expanded?.size ? sel("list", "List", [...c.lists.map((l) => [l, l.capitalize()]), ...c.expanded?.size ? [["expanded", "Expanded (subclass)"]] : []]) : "";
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
			if (!book.length) return "";
			const prep = preparedFor(p, c);
			const idx = this.spellIdx ?? [];
			const copied = new Set(p.copied ?? []);
			const gp = (p.copied ?? []).reduce((t, u) => t + copyCost(idx.find((x) => x.uuid === u)?.level ?? 1).gp, 0);
			const chips = book.map((u) => idx.find((x) => x.uuid === u)).filter(Boolean).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)).map((sp) => {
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
			if (!ps.now.length && !ps.earlier.length) return "";
			const have = new Set([...p.cantrips ?? [], ...p.spells ?? []]);
			const idx = this.spellIdx ?? [];
			const next = this.actor.system.details.level + 1;
			const chip = (u, lv) => {
				const sp = idx.find((x) => x.uuid === u);
				if (!sp) return "";
				const on = have.has(u);
				return `<span class="cb-chip cb-planned ${on ? "cb-plan-done" : ""}">${on ? `<i class="fa-solid fa-check"></i>` : ""}${esc(sp.name)}${sp.level ? ` <em>${sp.level}</em>` : ""}${lv ? ` <em>from level ${lv}</em>` : ""}</span>`;
			};
			const open = [...ps.now, ...ps.earlier.map((x) => x.uuid)].filter((u) => !have.has(u)).length;
			const nowHtml = ps.now.length ? `<span>Planned for level ${next}:</span> ${ps.now.map((u) => chip(u)).join("")}` : "";
			const earlierHtml = ps.earlier.length ? `<span>${ps.now.length ? "Also planned earlier, not learned yet:" : "Planned earlier, not learned yet:"}</span> ${ps.earlier.map((x) => chip(x.uuid, x.level)).join("")}` : "";
			return `<div class="cb-plan-note ${open ? "" : "ok"}"><i class="fa-solid fa-route"></i> ${nowHtml}${nowHtml && earlierHtml ? "<br>" : ""}${earlierHtml}
      ${open ? `<button type="button" class="cui-btn cb-btn cb-mini-btn" data-act="lu-use-spells" data-key="${esc(c.key)}">Use</button>` : ""}</div>`;
		}
		#equipOpen(s) {
			if (this.#isSkipped(`equip|${s.key}`)) return 0;
			const pick = this.draft.equipment?.[s.key] ?? {};
			if (pick.mode === "gold") return 0;
			if (!s.entries.length) return 0;
			return resolve(s.entries, pick).open ? 1 : 0;
		}
		async _tab_equipment() {
			const srcs = this.equip ?? [];
			if (!srcs.length) return `<section class="cb-section"><h3>Equipment</h3><p class="cb-hint">Choose a class and background first.</p></section>`;
			return (await Promise.all(srcs.map((s) => this.#equipBlock(s)))).join("");
		}
		async #equipBlock(s) {
			const skipKey = `equip|${s.key}`;
			if (this.#isSkipped(skipKey)) return `<section class="cb-section cb-skipped"><h3>${esc(s.label)} <span class="cb-status warn">Skipped</span></h3>
      ${this.#skippedNote(skipKey, this.isApplied ? "You skipped this starting equipment. This character is already in play, so add gear and gold on the character sheet." : "You skipped this starting equipment. No items or gold from here are added to the character.")}</section>`;
			const pick = this.draft.equipment?.[s.key] ?? {};
			const gold = pick.mode === "gold";
			const hasItems = s.entries.length > 0;
			const wealthNum = Number(s.wealth);
			const modes = `<div class="cb-pills">
      ${hasItems ? `<button type="button" class="cb-pill ${!gold ? "on" : ""}" data-act="equip-mode" data-key="${s.key}" data-value="items">Starting equipment</button>` : ""}
      ${s.wealth ? `<button type="button" class="cb-pill ${gold ? "on" : ""}" data-act="equip-mode" data-key="${s.key}" data-value="gold">Gold instead${wealthNum ? ` (${wealthNum} GP)` : ""}</button>` : ""}
    </div>`;
			let body = "";
			if (gold) {
				body = wealthNum ? `<p class="cb-hint">You start with ${wealthNum} GP and buy your own gear.</p>` : pick.gold ? `<p class="cb-hint">You rolled <strong>${pick.gold} GP</strong>.</p>` : `<button type="button" class="cui-btn cb-btn cb-primary" data-act="roll-wealth" data-key="${s.key}" data-formula="${esc(s.wealth.replace(/×|x/g, "*"))}"><i class="fa-solid fa-dice"></i> Roll ${esc(s.wealth)} GP</button>`;
			} else if (hasItems) body = await this.#equipEntries(s.key, s.entries, pick);
			else body = `<p class="cb-hint">No starting equipment listed.</p>`;
			return `<section class="cb-section"><h3 class="cb-skip-head"><span>${esc(s.label)}</span>${hasItems || s.wealth ? this.#skipButton(skipKey) : ""}</h3>${modes}${body}</section>`;
		}
		async #equipEntries(key, entries, pick) {
			const out = await Promise.all(entries.map((e) => this.#equipEntry(key, e, pick)));
			return `<div class="cb-equip">${out.join("")}</div>`;
		}
		async #equipEntry(key, e, pick) {
			if (e.type === "OR" && e.children.length === 1) return this.#equipEntries(key, e.children, pick);
			if (e.type === "OR") {
				const chosen = pick.or?.[e._id];
				const opts = e.children.map((k, i) => `<button type="button" class="cb-choice-card ${chosen === k._id ? "picked" : ""}" data-act="equip-or" data-key="${key}" data-entry="${e._id}" data-value="${k._id}">
          <strong>${String.fromCharCode(65 + i)}</strong><span>${k.label}</span></button>`).join("");
				return `<div class="cb-choice ${chosen ? "done" : "todo"}"><div class="cb-choice-head"><strong>Choose one</strong>${chosen ? `<span class="cb-status done"><i class="fa-solid fa-check"></i></span>` : `<span class="cb-status todo">Choose 1</span>`}</div>
          <div class="cb-grid cb-grid-2">${opts}</div>
          ${chosen ? await this.#equipEntries(key, e.children.filter((k) => k._id === chosen), pick) : ""}</div>`;
			} else if (e.type === "AND") return await this.#equipEntries(key, e.children, pick);
			else if (e.type === "linked") {
				const doc = await loadItem(e.key);
				return `<span class="cb-chip" ${itemTooltip(doc?.uuid)}><img src="${esc(doc?.img ?? "")}" alt="">${e.count > 1 ? `${e.count} × ` : ""}${esc(doc?.name ?? e.label)}</span>`;
			} else if (e.type === "currency") return `<span class="cb-chip"><i class="fa-solid fa-coins"></i> ${e.count} ${esc(e.key?.toUpperCase())}</span>`;
			else {
				const opts = await categoryOptions(e);
				const cur = pick.cat?.[e._id] ?? "";
				return `<label class="cb-cat ${cur ? "" : "todo"}"><span>${e.label}</span><select data-act="equip-cat" data-key="${key}" data-entry="${e._id}">
          <option value="">Choose…</option>${opts.map((o) => `<option value="${o.uuid}" ${cur === o.uuid ? "selected" : ""}>${esc(o.name)}</option>`).join("")}</select>
          ${cur ? `<span class="cb-chip" ${itemTooltip(cur)}><i class="fa-solid fa-circle-info"></i> ${esc(opts.find((o) => o.uuid === cur)?.name ?? "")}</span>` : ""}</label>`;
			}
		}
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
			if (!qs.length) return "";
			const answers = this.draft.details?.answers ?? {};
			const groups = [...new Set(qs.map((q) => q.set))];
			const answered = qs.filter((q) => answerFor(answers, q)).length;
			const body = groups.map((g) => {
				const list = qs.filter((q) => q.set === g);
				const n = list.filter((q) => answerFor(answers, q)).length;
				return `<details class="cb-questions" ${n || g === "From your GM" ? "open" : ""}><summary>${esc(g)} <span class="cb-dimtext">${n} of ${list.length} answered</span></summary>
        ${list.map((q) => {
					const i = qs.indexOf(q);
					return `<label class="cb-field"><span>${esc(q.text)}</span>
        <textarea rows="2" data-act="answer" data-index="${i}" data-focus-key="answer-${i}" placeholder="Optional">${esc(answerFor(answers, q))}</textarea></label>`;
				}).join("")}</details>`;
			}).join("");
			return `<section class="cb-section"><h3>Questions to think about <span class="cb-dimtext">${answered} answered · all optional</span></h3>
      <p class="cb-hint">There are no wrong answers and you don't have to answer any. A line or two is plenty; answered questions are added to your biography.</p>${body}</section>`;
		}
		async _tab_finish() {
			const d = this.draft;
			const checks = [
				[
					"class",
					"Class chosen",
					!!d.classes.length
				],
				[
					"species",
					"Species chosen",
					!!d.species
				],
				[
					"background",
					"Background chosen",
					!!d.background
				],
				[
					"abilities",
					"Ability scores set",
					evaluate(d.abilities).complete
				],
				[
					"description",
					"Name set",
					!!d.details?.name
				],
				[
					"spells",
					(this.casters ?? []).some((c) => this.#isSkipped(this.#spellSkipKey(c))) ? "Spells chosen or skipped" : "Spells chosen",
					!this.#badge("spells")
				],
				[
					"equipment",
					(this.equip ?? []).some((s) => this.#isSkipped(`equip|${s.key}`)) ? "Starting equipment chosen or skipped" : "Starting equipment chosen",
					!this.#badge("equipment")
				]
			];
			const open = (this.result?.choices ?? []).filter((c) => this.#todo(c) > 0);
			const skipped = [
				...(this.result?.choices ?? []).filter((c) => this.#remaining(c) > 0 && this.#isSkipped(c.key)).map((c) => ({
					tab: c.tab,
					label: `${c.itemName}: ${c.title}${c.level ? ` (level ${c.level})` : ""}`
				})),
				...(this.casters ?? []).filter((c) => this.#isSkipped(this.#spellSkipKey(c))).map((c) => ({
					tab: "spells",
					label: `${c.name} spells`
				})),
				...(this.equip ?? []).filter((s) => this.#isSkipped(`equip|${s.key}`)).map((s) => ({
					tab: "equipment",
					label: `${s.label}: starting equipment`
				}))
			];
			const skippedList = skipped.map((s) => `<li class="skipped"><i class="fa-solid fa-forward"></i><button type="button" class="cb-link" data-act="tab" data-tab="${s.tab}">${esc(s.label)}</button> <span class="cb-dimtext">skipped</span></li>`).join("");
			const list = checks.map(([tab, label, ok]) => `<li class="${ok ? "ok" : "todo"}"><i class="fa-solid ${ok ? "fa-circle-check" : "fa-circle-exclamation"}"></i>
      <button type="button" class="cb-link" data-act="tab" data-tab="${tab}">${label}</button></li>`).join("");
			const openList = open.map((c) => `<li class="todo"><i class="fa-solid fa-circle-exclamation"></i><button type="button" class="cb-link" data-act="tab" data-tab="${c.tab}">${esc(c.itemName)}: ${esc(c.title)}${c.level ? ` (level ${c.level})` : ""}</button></li>`).join("");
			const ready = checks.every((c) => c[2]) && !open.length && !(this.result?.errors ?? []).length;
			const rebuild = this.isApplied ? `<p class="cb-warn"><i class="fa-solid fa-circle-info"></i> This character is already in play. Applying again changes only what differs from the sheet (a pick, a roll, a spell); inventory, gold and HP stay. A different species, background or class rebuilds the features but still keeps the inventory. To add a level, use the <button type="button" class="cb-link" data-act="tab" data-tab="levelup">Level Up</button> tab instead.</p>` : "";
			const warn = rebuild + (this.hadContent ? `<p class="cb-warn"><i class="fa-solid fa-triangle-exclamation"></i> This character already had a class, species or background before the builder opened. Applying replaces them.</p>` : "");
			const status = statusOf(this.actor);
			const needsApproval = setting$1("requireApproval") && !game.user.isGM && !["approved", "applied"].includes(status);
			let action;
			if (this.watch) action = `<div class="cb-apply">
        <button type="button" class="cui-btn cb-btn cb-primary cb-big" data-act="gm-approve" data-gm><i class="fa-solid fa-check"></i> Approve</button>
        <button type="button" class="cui-btn cb-btn cb-big" data-act="gm-approve-apply" data-gm><i class="fa-solid fa-wand-magic-sparkles"></i> Approve and apply now</button>
        <button type="button" class="cui-btn cb-btn cb-ghost" data-act="gm-return" data-gm><i class="fa-solid fa-rotate-left"></i> Send back</button></div>`;
			else if (needsApproval) action = `<div class="cb-apply">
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
		#bind(root) {
			root.addEventListener("click", (ev) => this.#onClick(ev));
			root.addEventListener("change", (ev) => this.#onChange(ev));
			bindDescriptions(root);
			root.addEventListener("input", (ev) => {
				const el = ev.target;
				if (el.dataset.act === "search") {
					this.search[el.dataset.key] = el.value;
					this.#renderSoon();
				}
			});
		}
		#renderSoon = debounce(() => this.#queueRender(), 150);
		/** Foundry skips a render requested while one is running; queue it so the latest state always shows. */
		#rendering = false;
		#renderAgain = false;
		#queueRender() {
			if (this.#rendering) {
				this.#renderAgain = true;
				return;
			}
			this.#rendering = true;
			Promise.resolve(this.render()).catch((err) => console.error(err)).finally(() => {
				this.#rendering = false;
				if (this.#renderAgain) {
					this.#renderAgain = false;
					this.#queueRender();
				}
			});
		}
		async #onClick(ev) {
			const el = ev.target.closest("[data-act]");
			if (!el || el.tagName === "SELECT" || el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
			const act = el.dataset.act;
			const d = this.#src;
			if (act.startsWith("plan-")) return this.#onPlanClick(act, el);
			if (this.randomized && !KEEPS_RANDOM.has(act)) this.randomized = null;
			switch (act) {
				case "convert": {
					if (this.busy) return;
					this.busy = true;
					try {
						const r = await convertCharacter(this.actor);
						if (!r.ok) return;
						this.draft = foundry.utils.mergeObject(emptyDraft(this.actor), readDraft$1(this.actor) ?? {}, { inplace: false });
						this.hadContent = false;
						this.tab = "levelup";
						this.lu = {};
					} finally {
						this.busy = false;
					}
					await this.#loadLists();
					return this.#recompute();
				}
				case "skip":
				case "unskip":
					if (!this.#canSkip) return;
					this.#setSkipped(el.dataset.key, act === "skip");
					this.#save();
					return this.#queueRender();
				case "rand-fill": return this.#randomize("fill");
				case "rand-all": return this.#randomize("all");
				case "rand-undo": return this.#randomUndo();
				case "tour":
					this.tour?.close();
					this.tour = new Walkthrough(this);
					return this.tour.start();
				case "tab":
					this.tab = el.dataset.tab;
					this.keepScroll = false;
					if (this.tab === "plan" && this.planEdit) return this.#openPlan(this.planEdit);
					return this.#queueRender();
				case "rules": {
					if (d.rules === el.dataset.value) return;
					if ((d.classes.length || d.species || d.background) && !await DialogV2$1.confirm({
						classes: ["cui-app", "cui-dialog"],
						window: { title: "Change rule set?" },
						content: "<p>Changing the rule set clears your class, species, background and their choices.</p>"
					})) return;
					Object.assign(d, {
						rules: el.dataset.value,
						classes: [],
						species: null,
						background: null,
						choices: {},
						skipped: []
					});
					return this.#changed({ lists: true });
				}
				case "hp-method":
					d.hp.method = el.dataset.value;
					return this.#changed();
				case "pick-class":
					d.classes = [{
						uuid: el.dataset.uuid,
						levels: d.classes[0]?.levels ?? (setting$1("startLevel") || 1)
					}];
					this.keepScroll = false;
					return this.#changed();
				case "clear-class":
					d.classes = [];
					return this.#changed();
				case "adding-class":
					this.addingClass = true;
					return this.#queueRender();
				case "add-class":
					d.classes.push({
						uuid: el.dataset.uuid,
						levels: 1
					});
					this.addingClass = false;
					return this.#changed();
				case "remove-class":
					d.classes.splice(Number(el.dataset.index), 1);
					return this.#changed();
				case "lu-class": {
					const c = this.actor.items.get(el.dataset.id);
					this.lu = { target: {
						classId: c.id,
						identifier: c.identifier,
						name: c.name
					} };
					this.busy = true;
					this.#queueRender();
					return this.#previewLevel();
				}
				case "lu-new": {
					const doc = await loadItem(el.dataset.uuid);
					this.lu = { target: {
						uuid: el.dataset.uuid,
						identifier: doc?.system?.identifier,
						name: doc?.name
					} };
					this.busy = true;
					this.#queueRender();
					return this.#previewLevel();
				}
				case "rt-start": {
					const c = (this.result?.choices ?? []).find((x) => x.key === el.dataset.key);
					if (!c || !this.#retrainAllowance().ok) return;
					this.rt = {
						key: c.key,
						title: `${c.itemName}: ${c.title}`,
						label: this.#pickedLabel(c),
						choices: foundry.utils.deepClone(this.draft.choices ?? {}),
						keys: new Set((this.result?.choices ?? []).map((x) => x.key))
					};
					this.keepScroll = false;
					return this.#queueRender();
				}
				case "rt-cancel": {
					if (this.rt) this.draft.choices = this.rt.choices;
					this.rt = null;
					return this.#changed();
				}
				case "rt-apply": return this.#retrainApply();
				case "rt-spell-apply": return this.#retrainSpell(el.dataset.key);
				case "lu-clear":
					this.lu = {};
					delete this.draft.luSwap;
					this.#save();
					return this.#queueRender();
				case "lu-use-plan": {
					this.lu.usePlan = true;
					this.lu.planPasses = 0;
					if (this.#fillFromPlan()) {
						this.#save();
						this.#markBusy();
						return this.#previewLevel();
					}
					return this.#queueRender();
				}
				case "lu-use-pick": {
					const v = this.activePlan?.choices?.[el.dataset.key];
					if (v === undefined) return;
					this.draft.choices[el.dataset.key] = foundry.utils.deepClone(v);
					return this.#changed();
				}
				case "lu-use-spells": {
					const c = (this.lu?.casters ?? []).find((x) => x.key === el.dataset.key);
					if (c && this.#fillSpellsFromPlan(c)) {
						this.#save();
						return this.#queueRender();
					}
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
					const hist = this.actor.getFlag("character-builder", "history") ?? [];
					const h = hist[Number(el.dataset.index)];
					if (!h || !await DialogV2$1.confirm({
						classes: ["cui-app", "cui-dialog"],
						window: { title: "Restore snapshot?" },
						content: `<p>Put <strong>${esc(this.actor.name)}</strong> back to "${esc(h.label)}" (level ${h.level})? Everything since then is undone, including items and HP changes.</p>`
					})) return;
					await restore(this.actor, Number(el.dataset.index));
					this.draft = foundry.utils.mergeObject(emptyDraft(this.actor), readDraft$1(this.actor) ?? {}, { inplace: false });
					this.lu = {};
					ui.notifications.info(`${this.actor.name} restored to "${h.label}".`);
					return this.#recompute();
				}
				case "pick-species":
					d.species = el.dataset.uuid;
					this.keepScroll = false;
					return this.#changed();
				case "clear-species":
					d.species = null;
					return this.#changed();
				case "pick-background":
					d.background = el.dataset.uuid;
					this.keepScroll = false;
					return this.#changed();
				case "clear-background":
					d.background = null;
					return this.#changed();
				case "expand": {
					const k = el.dataset.uuid;
					if (el.dataset.open !== undefined) {
						if (el.dataset.open === "1") {
							this.expanded.delete(k);
							(this.collapsed ??= new Set()).add(k);
						} else {
							this.collapsed?.delete(k);
							this.expanded.add(k);
						}
					} else if (this.expanded.has(k)) this.expanded.delete(k);
					else this.expanded.add(k);
					if (k.startsWith("spell|") && this.expanded.has(k)) await this.#desc(k.slice(6));
					return this.#queueRender();
				}
				case "toggle": {
					const offered = new Set([...el.closest(".cb-main, .window-content")?.querySelectorAll("[data-act=\"toggle\"]") ?? []].filter((b) => b.dataset.key === el.dataset.key).map((b) => b.dataset.value));
					const cur = new Set((d.choices[el.dataset.key] ?? []).filter((x) => offered.has(x)));
					const v = el.dataset.value;
					if (el.dataset.read && !cur.has(v)) this.reader = el.dataset.read;
					if (cur.has(v)) cur.delete(v);
					else if (cur.size < Number(el.dataset.count)) cur.add(v);
					d.choices[el.dataset.key] = [...cur];
					return this.#changed();
				}
				case "books": return BooksWindow.open();
				case "asi-mode":
					d.choices[el.dataset.key] = el.dataset.value === "feat" ? {
						type: "feat",
						uuid: d.choices[el.dataset.key]?.uuid ?? null
					} : {
						type: "asi",
						assignments: {}
					};
					return this.#changed();
				case "asi-feat-pick":
					d.choices[el.dataset.key] = {
						type: "feat",
						uuid: el.dataset.value || null
					};
					return this.#changed();
				case "choose-open":
					d.choices[el.dataset.key] = (d.choices[el.dataset.key]?.[0] ?? d.choices[el.dataset.key]) === el.dataset.value ? [] : [el.dataset.value];
					return this.#changed();
				case "choose-one":
					d.choices[el.dataset.key] = d.choices[el.dataset.key] === el.dataset.value ? null : el.dataset.value;
					return this.#changed();
				case "asi": {
					const c = (this.#shown?.choices ?? []).find((x) => x.key === el.dataset.key);
					const pick = d.choices[el.dataset.key] ?? {
						type: "asi",
						assignments: {}
					};
					pick.type = "asi";
					pick.assignments ??= {};
					const a = el.dataset.ability;
					const next = (pick.assignments[a] ?? 0) + Number(el.dataset.delta);
					if (next < 0 || next > (c?.cap ?? 2)) return;
					pick.assignments[a] = next;
					d.choices[el.dataset.key] = pick;
					return this.#changed();
				}
				case "method":
					d.abilities = {
						...d.abilities,
						method: el.dataset.value,
						assign: {}
					};
					return this.#changed();
				case "pb": {
					const sc = { ...d.abilities.scores ?? {} };
					for (const a of ABILITIES) sc[a] ??= 8;
					sc[el.dataset.ability] = Math.min(15, Math.max(8, sc[el.dataset.ability] + Number(el.dataset.delta)));
					d.abilities.scores = sc;
					return this.#changed();
				}
				case "roll-scores": {
					if (validScores(d.abilities.rolled, 6) && !game.user.isGM) return;
					d.abilities.rolled = await rollScores(6, `${d.details.name || this.actor.name}: ability scores (4d6 drop lowest)`);
					d.abilities.assign = {};
					return this.#changed();
				}
				case "roll-grid": {
					if (validScores(d.abilities.grid, 9) && !game.user.isGM) return;
					d.abilities.grid = await rollScores(9, `${d.details.name || this.actor.name}: 3×3 ability grid`);
					d.abilities.lines = [];
					d.abilities.assign = {};
					return this.#changed();
				}
				case "grid-line": {
					const lines = [...d.abilities.lines ?? []];
					const v = el.dataset.value;
					const i = lines.indexOf(v);
					if (i >= 0) lines.splice(i, 1);
					else if (lines.length < 2 && (!lines.length || intersection(lines[0], v) !== null)) lines.push(v);
					d.abilities.lines = lines;
					d.abilities.assign = {};
					return this.#changed();
				}
				case "roll-hp": {
					const half = d.hp.method === "rollhalf";
					const r = await new Roll(half ? `{1d${el.dataset.die}, ${Math.floor(el.dataset.die / 2)}}kh` : `1d${el.dataset.die}`).evaluate();
					await r.toMessage({ flavor: `${d.details.name || this.actor.name}: hit points${half ? ` (at least ${Math.floor(el.dataset.die / 2)})` : ""}` });
					d.hp.rolls = {
						...d.hp.rolls ?? {},
						[el.dataset.key]: r.total
					};
					return this.#changed();
				}
				case "portrait": {
					const fp = new foundry.applications.apps.FilePicker.implementation({
						type: "image",
						current: d.details.img,
						callback: (path) => {
							d.details.img = path;
							this.#changed();
						}
					});
					return fp.browse();
				}
				case "apply": return this.#apply();
				case "gm-note": {
					const ta = this.element.querySelector(".cb-watch-note textarea");
					const notes = { ...this.actor.getFlag("character-builder", "notes") ?? {} };
					if (ta?.value?.trim()) notes[this.tab] = ta.value.trim();
					else delete notes[this.tab];
					await this.actor.unsetFlag(MODULE_ID, "notes");
					await this.actor.setFlag(MODULE_ID, "notes", notes);
					ui.notifications.info("Note sent.");
					return this.#queueRender();
				}
				case "submit": {
					await this.actor.setFlag(MODULE_ID, "status", "submitted");
					await log(this.actor, "Submitted the build for approval.");
					ChatMessage.create({
						content: `<p><i class="fa-solid fa-paper-plane"></i> <strong>${esc(game.user.name)}</strong> submitted <strong>${esc(this.draft.details?.name || this.actor.name)}</strong> for approval.</p>`,
						whisper: game.users.filter((u) => u.isGM).map((u) => u.id)
					});
					ui.notifications.info("Sent to your GM.");
					return this.#queueRender();
				}
				case "gm-approve":
				case "gm-approve-apply": {
					await this.actor.setFlag(MODULE_ID, "status", "approved");
					await log(this.actor, "GM approved the build.");
					if (act === "gm-approve-apply") return this.#apply();
					ui.notifications.info("Approved. The player can apply it now.");
					return this.#queueRender();
				}
				case "gm-return": {
					await this.actor.setFlag(MODULE_ID, "status", "returned");
					await log(this.actor, "GM sent the build back.");
					ui.notifications.info("Sent back to the player.");
					return this.#queueRender();
				}
				case "spell-level":
					this.spellLevel = {
						...this.spellLevel ?? {},
						[el.dataset.key]: Number(el.dataset.value)
					};
					return this.#queueRender();
				case "spell-copy-mode": {
					this.copyMode = {
						...this.copyMode ?? {},
						[el.dataset.key]: !this.copyMode?.[el.dataset.key]
					};
					if (this.copyMode[el.dataset.key] && !(this.spellLevel?.[el.dataset.key] > 0)) this.spellLevel = {
						...this.spellLevel ?? {},
						[el.dataset.key]: 1
					};
					return this.#queueRender();
				}
				case "spell-prep": {
					const { key, uuid } = el.dataset;
					const c = [...this.lu?.casters ?? [], ...this.casters ?? []].find((x) => x.key === key);
					const picks = d.spells?.[key] ?? {};
					const cur = [...preparedFor(picks, c)];
					const next = cur.includes(uuid) ? cur.filter((x) => x !== uuid) : cur.length < (c?.spells ?? 0) ? [...cur, uuid] : cur;
					d.spells = {
						...d.spells ?? {},
						[key]: {
							...picks,
							prepared: next
						}
					};
					if (this.#planMode) this.#syncPlan();
					else this.#save();
					return this.#queueRender();
				}
				case "spell-filter-clear": {
					this.spellFilter = {
						...this.spellFilter,
						[el.dataset.key]: {}
					};
					return this.#queueRender();
				}
				case "read": {
					this.reader = this.reader === el.dataset.uuid ? null : el.dataset.uuid;
					return this.#queueRender();
				}
				case "reader-close": {
					this.reader = null;
					return this.#queueRender();
				}
				case "spell-pick": {
					const { key, kind } = el.dataset;
					if (!(d.spells?.[key]?.[kind] ?? []).includes(el.dataset.uuid)) this.reader = el.dataset.uuid;
					const cur = d.spells?.[key]?.[kind] ?? [];
					const max = Number(el.dataset.max);
					const v = el.dataset.uuid;
					const next = cur.includes(v) ? cur.filter((x) => x !== v) : cur.length < max ? [...cur, v] : cur;
					d.spells = {
						...d.spells ?? {},
						[key]: {
							...d.spells?.[key] ?? {},
							[kind]: next
						}
					};
					if (this.#planMode) this.#syncPlan();
					else this.#save();
					return this.#queueRender();
				}
				case "equip-mode": {
					d.equipment = {
						...d.equipment ?? {},
						[el.dataset.key]: {
							...d.equipment?.[el.dataset.key] ?? {},
							mode: el.dataset.value
						}
					};
					this.#save();
					return this.#queueRender();
				}
				case "equip-or": {
					const cur = d.equipment?.[el.dataset.key] ?? {};
					d.equipment = {
						...d.equipment ?? {},
						[el.dataset.key]: {
							...cur,
							or: {
								...cur.or ?? {},
								[el.dataset.entry]: el.dataset.value
							}
						}
					};
					this.#save();
					return this.#queueRender();
				}
				case "roll-wealth": {
					const r = await new Roll(el.dataset.formula).evaluate();
					await r.toMessage({ flavor: `${d.details.name || this.actor.name}: starting gold` });
					const cur = d.equipment?.[el.dataset.key] ?? {};
					d.equipment = {
						...d.equipment ?? {},
						[el.dataset.key]: {
							...cur,
							mode: "gold",
							gold: r.total
						}
					};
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
			if (this.randomized && act && !["search", "spell-filter"].includes(act)) this.randomized = null;
			if (act === "plan-name") {
				const p = this.editingPlan;
				if (p) {
					p.name = el.value.trim() || p.name;
					this.#savePlans();
				}
				return;
			}
			if (act === "plan-level") {
				const p = this.editingPlan;
				if (!p) return;
				const lvl = Number(el.dataset.level);
				if (el.value) p.levels[lvl] = el.value;
				else for (const k of Object.keys(p.levels)) if (Number(k) >= lvl) delete p.levels[k];
				this.#savePlans();
				return this.#openPlan(p.id);
			}
			if (act === "class-level") {
				d.classes[Number(el.dataset.index ?? 0)].levels = Number(el.value);
				return this.#changed();
			}
			if (act === "rt-spell-out" || act === "rt-spell-in") {
				this.rtSpell ??= {};
				const cur = this.rtSpell[el.dataset.key] ?? {};
				this.rtSpell[el.dataset.key] = act === "rt-spell-out" ? { out: el.value || null } : {
					...cur,
					in: el.value || null
				};
				if (act === "rt-spell-in" && el.value) this.reader = el.value;
				return this.#queueRender();
			}
			if (act === "choose-one") {
				d.choices[el.dataset.key] = el.value || null;
				return this.#changed();
			}
			if (act === "assign") {
				d.abilities.assign = { ...d.abilities.assign ?? {} };
				if (el.value === "") delete d.abilities.assign[el.dataset.ability];
				else d.abilities.assign[el.dataset.ability] = Number(el.value);
				return this.#changed();
			}
			if (act === "manual") {
				d.abilities.scores = {
					...d.abilities.scores ?? {},
					[el.dataset.ability]: Number(el.value) || null
				};
				return this.#changed();
			}
			if (act === "follow") {
				this.follow = el.checked;
				return;
			}
			if (act === "answer") {
				const q = builderQuestions()[Number(el.dataset.index)];
				if (!q) return;
				const next = {
					...d.details.answers ?? {},
					[q.key]: el.value
				};
				if (q.legacy !== undefined) delete next[q.legacy];
				d.details.answers = next;
				this.#save();
				return;
			}
			if (act === "detail") {
				d.details[el.dataset.field] = el.value;
				this.#save();
				if (el.dataset.field === "name") {
					const h2 = this.element?.querySelector(".cb-summary h2");
					if (h2) h2.textContent = el.value || this.actor.name;
				}
				return;
			}
			if (act === "asi-feat-mode") {
				d.choices[el.dataset.key] = el.checked ? {
					type: "feat",
					uuid: null
				} : {
					type: "asi",
					assignments: {}
				};
				return this.#changed();
			}
			if (act === "open-text") {
				d.choices[el.dataset.key] = el.value.split(",").map((x) => x.trim()).filter(Boolean);
				return this.#changed();
			}
			if (act === "bg-name") {
				d.details.backgroundName = el.value;
				return this.#save();
			}
			if (act === "species-name") {
				d.details.speciesName = el.value;
				return this.#save();
			}
			if (act === "spell-filter") {
				const cur = { ...this.spellFilter[el.dataset.key] ?? {} };
				cur[el.dataset.field] = el.type === "checkbox" ? el.checked : el.value;
				this.spellFilter = {
					...this.spellFilter,
					[el.dataset.key]: cur
				};
				return this.#queueRender();
			}
			if (act === "lu-swap") {
				const { key, kind, part } = el.dataset;
				const cur = { ...d.luSwap?.[key]?.[kind] ?? {} };
				if (el.value) cur[part] = el.value;
				else delete cur[part];
				if (part === "out" && !el.value) delete cur.in;
				d.luSwap = {
					...d.luSwap ?? {},
					[key]: {
						...d.luSwap?.[key] ?? {},
						[kind]: cur
					}
				};
				this.#save();
				return this.#queueRender();
			}
			if (act === "swap-spell") {
				d.swaps = { ...d.swaps ?? {} };
				if (el.value) d.swaps[el.dataset.key] = el.value;
				else delete d.swaps[el.dataset.key];
				return this.#changed();
			}
			if (act === "asi-feat") {
				d.choices[el.dataset.key] = {
					type: "feat",
					uuid: el.value || null
				};
				return this.#changed();
			}
			if (act === "equip-cat") {
				const cur = d.equipment?.[el.dataset.key] ?? {};
				d.equipment = {
					...d.equipment ?? {},
					[el.dataset.key]: {
						...cur,
						cat: {
							...cur.cat ?? {},
							[el.dataset.entry]: el.value || null
						}
					}
				};
				this.#save();
				return this.#queueRender();
			}
		}
		async #apply() {
			let ch = null;
			if (this.isApplied) {
				try {
					ch = await this.#changes();
				} catch (err) {
					console.error(err);
					ch = null;
				}
			}
			const li = (t) => `<li>${esc(t)}</li>`;
			const content = ch ? ch.list.length ? `<p>These changes go on <strong>${esc(this.actor.name)}</strong>:</p><ul>${ch.list.map(li).join("")}</ul><p>Everything else stays as it is: inventory, gold, HP and spell slots.</p>` : `<p>Nothing in the build differs from <strong>${esc(this.actor.name)}</strong>'s sheet. Write the description fields again?</p>` : this.isApplied ? `<p>The species, background or classes changed, so <strong>${esc(this.actor.name)}</strong> is rebuilt from this draft. Inventory and gold stay; features and builder spells are replaced.</p>` : `<p>This writes the build to <strong>${esc(this.actor.name)}</strong>. Anything the builder added before is replaced.</p>`;
			if (!await DialogV2$1.confirm({
				classes: ["cui-app", "cui-dialog"],
				window: { title: "Apply to character?" },
				content
			})) return;
			this.busy = true;
			this.#queueRender();
			try {
				if (ch) await this.#applyChanges(ch);
				else await this.applyBuild();
				ui.notifications.info(ch ? `${this.actor.name}: ${ch.list.length ? `${ch.list.length} change${ch.list.length === 1 ? "" : "s"} applied` : "up to date"}.` : `${this.actor.name} is ready.`);
			} catch (err) {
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
			const a = this.actor;
			const d = this.draft;
			const r = this.result;
			if (!r?.actor || (r.errors ?? []).length) return null;
			const src = (i) => i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId ?? null;
			const shape = (act) => JSON.stringify([
				...["race", "background"].map((t) => {
					const i = act.items.find((x) => x.type === t);
					return i ? src(i) : null;
				}),
				...act.items.filter((i) => i.type === "class").map((i) => `${src(i)}@${i.system.levels}`).sort(),
				...act.items.filter((i) => i.type === "subclass").map(src).sort()
			]);
			if (shape(a) !== shape(r.actor)) return null;
			const list = [];
			const retrain = this.#retrainSteps();
			if (retrain === null) return null;
			for (const s of retrain) list.push(`${s.name}${s.level ? ` (level ${s.level})` : ""}: ${s.titles.join(", ")}`);
			const hp = this.#hpChanges();
			if (hp.length) list.push(`Hit points: ${hp.map((h) => h.name).join(", ")}`);
			const was = a.getFlag("character-builder", "appliedBase") ?? baseScores(a);
			const abil = ABILITIES.filter((k) => d.base?.[k] && Number(d.base[k]) !== Number(was[k]));
			if (abil.length) list.push(`Ability scores: ${abil.map((k) => `${abilityAbbr(k)} ${was[k]} → ${d.base[k]}`).join(", ")}`);
			const langs = this.#langChanges();
			if (langs.add.length || langs.remove.length) list.push(`Languages: ${[...langs.add.map((l) => `+${l}`), ...langs.remove.map((l) => `−${l}`)].join(", ")}`);
			const sp = await this.#spellChanges();
			if (sp.add.length) list.push(`Spells added: ${sp.add.map((x) => x.name).join(", ")}`);
			if (sp.remove.length) list.push(`Spells removed: ${sp.remove.map((x) => x.name).join(", ")}`);
			const open = this.#openChanges();
			for (const o of open) list.push(o);
			return { list };
		}
		/** Choices on the sheet that differ from the draft's: one entry per item and level, species first. */
		#retrainSteps() {
			const a = this.actor;
			const r = this.result;
			const canon = (v) => JSON.stringify(v, (k, x) => Array.isArray(x) ? [...x].map(String).sort() : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([, y]) => y !== null && y !== undefined && y !== 0).sort(([p], [q]) => p.localeCompare(q))) : x);
			const want = choicesFromItems(r.actor);
			const have = choicesFromItems(a);
			const src = (i) => i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId ?? null;
			const ORDER = [
				"race",
				"background",
				"class",
				"subclass",
				"feat"
			];
			const steps = new Map();
			const unfinished = new Set((r.choices ?? []).filter((c) => this.#remaining(c) > 0).map((c) => c.key));
			for (const [key, v] of Object.entries(want)) {
				if (unfinished.has(key) || canon(v) === canon(have[key])) continue;
				const [s, advId, lvl] = key.split("|");
				if (advId === "spell-ability") return null;
				const item = a.items.find((i) => ORDER.includes(i.type) && src(i) === s);
				const adv = item?.advancement?.byId?.[advId];
				if (!adv || adv.constructor.typeName === "Subclass") return null;
				const level = Number(lvl) || 0;
				const id = `${item.id}|${level}`;
				if (!steps.has(id)) steps.set(id, {
					itemId: item.id,
					name: item.name,
					level,
					order: ORDER.indexOf(item.type),
					titles: []
				});
				steps.get(id).titles.push(adv.title || adv.constructor.metadata?.title || adv.constructor.typeName);
			}
			return [...steps.values()].sort((x, y) => x.order - y.order || x.level - y.level);
		}
		/** Class hit points per level that differ from the draft's (a roll changed). */
		#hpChanges() {
			const out = [];
			const src = (i) => i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId ?? null;
			for (const item of this.actor.items.filter((i) => i.type === "class")) {
				const twin = this.result.actor.items.find((i) => i.type === "class" && src(i) === src(item));
				for (const adv of Object.values(item.advancement?.byId ?? {})) {
					if (adv.constructor.typeName !== "HitPoints") continue;
					const want = twin?.advancement?.byId?.[adv.id]?.value ?? {};
					const have = adv.value ?? {};
					const lv = Object.keys(want).filter((l) => Number(l) <= (item.system.levels ?? 0) && String(want[l]) !== String(have[l] ?? ""));
					if (lv.length) out.push({
						item,
						adv,
						value: Object.fromEntries(lv.map((l) => [l, want[l]])),
						name: `${item.name} ${lv.join(", ")}`
					});
				}
			}
			return out;
		}
		/** 2024 starting languages added or dropped since the last apply. */
		#langChanges() {
			const now = originLanguageKeys(this.draft);
			const was = this.actor.getFlag(MODULE_ID, "appliedLangs");
			const cur = new Set(this.actor.system.traits?.languages?.value ?? []);
			const label = (k) => CONFIG.DND5E.languages?.[k]?.label ?? Object.values(CONFIG.DND5E.languages ?? {}).map((g) => g.children?.[k]?.label ?? g.children?.[k]).find(Boolean) ?? k;
			const add = now.filter((k) => !cur.has(k));
			const remove = (was ?? []).filter((k) => !now.includes(k) && cur.has(k));
			return {
				add,
				remove,
				label,
				addLabels: add.map(label)
			};
		}
		/** Builder spells to add (picked, not on the sheet) and to remove (on the sheet, no longer picked). */
		async #spellChanges() {
			const a = this.actor;
			const d = this.draft;
			const src = (i) => i._stats?.compendiumSource ?? i.flags?.dnd5e?.sourceId ?? null;
			const sheet = a.items.filter((i) => i.type === "spell");
			const wanted = await spellItems(d, casters(a, d.rules));
			const add = wanted.filter((sd) => !sheet.some((i) => i.name === sd.name || src(i) === sd._stats?.compendiumSource));
			const ours = sheet.filter((i) => i.flags?.["character-builder"]?.managed && !i.flags?.dnd5e?.advancementOrigin);
			const remove = ours.filter((i) => !wanted.some((sd) => sd.name === i.name || sd._stats?.compendiumSource === src(i)));
			return {
				add,
				remove
			};
		}
		/** Open choices (a dragon, a favored enemy) whose answer differs from the feature's name on the sheet. */
		#openChanges() {
			const out = [];
			for (const item of this.actor.items) {
				if (!item.flags?.["content-porter"]?.entry?.openChoice) continue;
				const key = `open|${item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? item.name}`;
				const ans = this.draft.choices?.[key];
				const list = (Array.isArray(ans) ? ans : ans ? [ans] : []).map((x) => String(x).trim()).filter(Boolean);
				if (!list.length) continue;
				const base = item.name.replace(/ \([^)]*\)$/, "");
				if (item.name !== `${base} (${list.join(", ")})`) out.push(`${base}: ${list.join(", ")}`);
			}
			return out;
		}
		/** Put only what changed on a character already in play: dnd5e's change-a-choice per item and level, nothing rebuilt. */
		async #applyChanges() {
			const a = this.actor;
			const d = this.draft;
			await snapshot(a, "Before applying builder changes");
			const hp0 = {
				value: a.system.attributes.hp.value,
				temp: a.system.attributes.hp.temp,
				max: a.system.attributes.hp.max
			};
			const done = [];
			try {
				const seen = new Set();
				for (let i = 0; i < 30; i++) {
					const steps = this.#retrainSteps();
					if (steps === null) throw new Error("a choice changed that needs a full rebuild");
					if (!steps.length) break;
					const s = steps.find((x) => !seen.has(`${x.itemId}|${x.level}`));
					if (!s) throw new Error(`couldn't change ${steps.map((x) => x.name).join(", ")}`);
					seen.add(`${s.itemId}|${s.level}`);
					await applyRetrain(a, d, s.itemId, s.level, this.#ctx());
					done.push(`${s.name}${s.level ? ` ${s.level}` : ""}: ${s.titles.join(", ")}`);
				}
				for (const h of this.#hpChanges()) {
					await h.item.updateAdvancement(h.adv.id, { value: h.value });
					done.push(`HP ${h.name}`);
				}
				const was = a.getFlag("character-builder", "appliedBase") ?? baseScores(a);
				const abil = {};
				for (const k of ABILITIES) {
					if (!d.base?.[k] || Number(d.base[k]) === Number(was[k])) continue;
					abil[`system.abilities.${k}.value`] = (a._source.system.abilities?.[k]?.value ?? 10) + Number(d.base[k]) - Number(was[k]);
					done.push(`${abilityAbbr(k)} ${was[k]} → ${d.base[k]}`);
				}
				if (Object.keys(abil).length) await a.update(abil);
				const langs = this.#langChanges();
				if (langs.add.length || langs.remove.length) {
					const cur = new Set(a.system.traits.languages.value ?? []);
					for (const l of langs.remove) cur.delete(l);
					for (const l of langs.add) cur.add(l);
					await a.update({ "system.traits.languages.value": [...cur] });
					done.push(`languages ${[...langs.add.map((l) => `+${l}`), ...langs.remove.map((l) => `−${l}`)].join(" ")}`);
				}
				const open = this.#openChanges();
				await writeOpenChoices(a, d);
				done.push(...open);
				const sp = await this.#spellChanges();
				if (sp.remove.length) await a.deleteEmbeddedDocuments("Item", sp.remove.map((i) => i.id));
				if (sp.add.length) await a.createEmbeddedDocuments("Item", sp.add);
				if (sp.add.length) done.push(`+${sp.add.map((x) => x.name).join(", +")}`);
				if (sp.remove.length) done.push(`−${sp.remove.map((x) => x.name).join(", −")}`);
			} finally {
				const max = a.system.attributes.hp.max;
				const value = Math.clamp(hp0.value + (max - hp0.max), 0, max);
				if (a.system.attributes.hp.value !== value || (a.system.attributes.hp.temp ?? 0) !== (hp0.temp ?? 0)) await a.update({
					"system.attributes.hp.value": value,
					"system.attributes.hp.temp": hp0.temp ?? 0
				});
				if (done.length) await writeDraft(a, d);
			}
			await this.#writeDetails();
			await writeDraft(a, d);
			await this.#markApplied();
			await log(a, done.length ? `Builder changes applied by ${game.user.name}: ${done.join("; ")}.` : `Description updated by ${game.user.name}.`);
			this.applied = true;
		}
		/** Name, portrait, description and answers from the draft. The questions section is replaced, not added again. */
		async #writeDetails() {
			const d = this.draft;
			const det = d.details ?? {};
			const bgItem = this.actor.items.find((i) => i.type === "background");
			if (bgItem && isCustom(bgItem) && det.backgroundName?.trim() && bgItem.name !== det.backgroundName.trim()) await bgItem.update({ name: det.backgroundName.trim() });
			const spItem = this.actor.items.find((i) => i.type === "race");
			if (spItem && isCustom(spItem) && det.speciesName?.trim() && spItem.name !== det.speciesName.trim()) await spItem.update({ name: det.speciesName.trim() });
			const update = { name: det.name || this.actor.name };
			if (det.img) {
				update.img = det.img;
				update["prototypeToken.texture.src"] = det.img;
			}
			for (const k of [
				"alignment",
				"gender",
				"age",
				"height",
				"weight",
				"eyes",
				"hair",
				"appearance",
				"trait",
				"ideal",
				"bond",
				"flaw"
			]) {
				if (det[k] !== undefined) update[`system.details.${k}`] = det[k];
			}
			let bio = det.backstory !== undefined ? `<p>${esc(det.backstory).replace(/\n\n+/g, "</p><p>").replace(/\n/g, "<br>")}</p>` : String(this.actor.system.details.biography?.value ?? "");
			bio = bio.replace(/<h3>Questions<\/h3>[\s\S]*$/, "");
			const qs = builderQuestions();
			const answers = det.answers ?? {};
			if (qs.some((q) => String(answerFor(answers, q)).trim())) {
				bio += `<h3>Questions</h3>${qs.map((q) => {
					const ans = String(answerFor(answers, q)).trim();
					return ans ? `<p><strong>${esc(q.text)}</strong><br>${esc(ans).split("\n").join("<br>")}</p>` : "";
				}).join("")}`;
			}
			if (bio !== (this.actor.system.details.biography?.value ?? "")) update["system.details.biography.value"] = bio;
			await this.actor.update(update);
		}
		/** Mark the character applied, with what the next apply compares against. */
		async #markApplied() {
			await this.actor.update({ [`flags.${MODULE_ID}`]: {
				applied: {
					...this.actor.getFlag("character-builder", "applied") ?? {},
					at: Date.now(),
					by: game.user.id
				},
				status: "applied",
				appliedBase: { ...this.draft.base ?? {} },
				appliedLangs: originLanguageKeys(this.draft)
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
			const hp0 = inPlay ? {
				value: this.actor.system.attributes.hp.value,
				max: this.actor.system.attributes.hp.max
			} : null;
			if (inPlay) {
				equipment = false;
				await snapshot(this.actor, "Before rebuilding from the builder");
			}
			await writeDraft(this.actor, d);
			await apply(this.actor, d, this.#ctx(), { keepInventory: inPlay });
			await addOriginLanguages(this.actor, d);
			await writeOpenChoices(this.actor, d);
			const have = new Set(this.actor.items.filter((i) => i.type === "spell").map((i) => i.name));
			const spellData = (await spellItems(d, casters(this.actor, d.rules))).filter((sd) => !have.has(sd.name));
			const equip = equipment ? await equipmentData(this.equip ?? [], d) : {
				items: [],
				currency: {}
			};
			const add = [...spellData, ...equip.items];
			if (add.length) await this.actor.createEmbeddedDocuments("Item", add);
			const cur = this.actor.system.currency ?? {};
			const coin = {};
			for (const [k, v] of Object.entries(equip.currency)) coin[`system.currency.${k}`] = (cur[k] ?? 0) + v;
			if (Object.keys(coin).length) await this.actor.update(coin);
			if (hp0) {
				const max = this.actor.system.attributes.hp.max;
				await this.actor.update({ "system.attributes.hp.value": Math.clamp(hp0.value + (max - hp0.max), 0, max) });
			}
			await this.#writeDetails();
			await this.#markApplied();
			await log(this.actor, `Build ${inPlay ? "rebuilt" : "applied"} by ${game.user.name}.`);
			this.applied = true;
		}
	};
	Hooks.on("updateActor", (actor, changes, options, userId) => {
		const flags = changes.flags?.[MODULE_ID];
		if (!flags) return;
		for (const app of CharacterBuilder.instancesFor(actor.id)) app.onRemoteUpdate(flags, userId);
	});
	Hooks.on(`${MODULE_ID}.live`, (state) => {
		for (const app of CharacterBuilder.instancesFor(state.actorId)) app.onLive(state);
	});
}));

// character-builder/scripts/convert.mjs
/** A character with real class items that the builder doesn't manage yet. */
function needsConversion(actor) {
	return actor?.type === "character" && !actor.getFlag("character-builder", "applied") && actor.items.some((i) => i.type === "class");
}
/** The book entry an item came from: its recorded source if that still exists, else a match by identifier or name. */
async function findSource(item, rules) {
	const recorded = sourceOf(item);
	if (recorded) {
		const doc = await fromUuid(recorded).catch(() => null);
		if (doc && doc.type === item.type) return {
			uuid: recorded,
			how: "source"
		};
	}
	const all = (await contentIndex()).filter((e) => e.type === item.type);
	const ident = item.system?.identifier;
	const itemRules = item.system?.source?.rules || rules;
	const sameClass = (e) => item.type !== "subclass" || !item.system?.classIdentifier || e.system?.classIdentifier === item.system.classIdentifier;
	const byId = ident ? all.filter((e) => e.system?.identifier === ident && sameClass(e)) : [];
	const byName = all.filter((e) => norm(e.name) === norm(item.name) && sameClass(e));
	let pool = byId.length ? byId : byName;
	let how = byId.length ? "identifier" : "name";
	if (item.type === "race" && !pool.some((e) => e.rules === itemRules)) {
		const want = words(item.name);
		const same = all.filter((e) => e.rules === itemRules);
		const full = same.filter((e) => want.every((w) => words(e.name).includes(w)));
		const base = same.filter((e) => norm(e.name) && ` ${norm(item.name)} `.includes(` ${norm(e.name)} `)).sort((a, b) => norm(b.name).length - norm(a.name).length);
		if (full.length) {
			pool = full;
			how = "name";
		} else if (base.length) {
			pool = base.filter((e) => norm(e.name) === norm(base[0].name));
			how = `species (${base[0].name}, with ${item.name} as its lineage)`;
		}
	}
	if (!pool.length) return null;
	const order = setting$1("sourceOrder") ?? [];
	const book = bookKey(item.system?.source?.book);
	const rank = (e) => (e.rules === itemRules ? 0 : 100) + (book && bookKey(e.book) !== book ? 20 : 0) + (e.pack.startsWith("dnd5e.") ? 10 : 0) + Math.min(order.indexOf(e.pack) >>> 0, 9);
	const best = [...pool].sort((a, b) => rank(a) - rank(b))[0];
	return {
		uuid: best.uuid,
		how
	};
}
/**
* Whether the origin and class items are the books' own (recorded source, same advancements). A character imported
* from D&D Beyond or made by hand isn't: its items carry their own advancement data, which level ups can't build on,
* so conversion rebuilds it from the books instead, answering every choice from the sheet.
*/
async function isForeign(actor) {
	for (const item of actor.items.filter((i) => ORIGIN_TYPES.includes(i.type))) {
		const recorded = sourceOf(item);
		const doc = recorded ? await fromUuid(recorded).catch(() => null) : null;
		if (!doc || doc.type !== item.type) return true;
		const ids = Object.keys(item.advancement?.byId ?? {});
		if (ids.some((id) => !doc.advancement?.byId?.[id])) return true;
	}
	return false;
}
/** Advancement values -> draft choices, keyed as engine.choiceKey makes them (`<source>|<advancement id>|<level>`). */
function choicesFromItems(actor) {
	const choices = {};
	for (const item of actor.items) {
		const advs = Object.values(item.advancement?.byId ?? {});
		if (!advs.length) continue;
		const src = sourceOf(item) ?? item.name;
		for (const adv of advs) {
			const v = adv.value ?? {};
			const cfg = adv.configuration ?? {};
			const at = Number(adv.level ?? adv.levels?.[0] ?? 0);
			const key = (lvl) => `${src}|${adv.id}|${lvl}`;
			switch (adv.constructor.typeName) {
				case "Trait": {
					const chosen = [...v.chosen ?? []];
					const grants = new Set(cfg.grants ?? []);
					const picks = chosen.filter((k) => !grants.has(k));
					if (picks.length) choices[key(at)] = picks;
					break;
				}
				case "Size":
					if (v.size && (cfg.sizes?.size ?? cfg.sizes?.length ?? 0) > 1) choices[key(at)] = v.size;
					break;
				case "Subclass":
					if (v.uuid) choices[key(at)] = v.uuid;
					break;
				case "ItemGrant":
					if (v.ability && (cfg.spell?.ability?.size ?? cfg.spell?.ability?.length ?? 0) > 1) choices[`${src}|spell-ability`] = v.ability;
					break;
				case "ItemChoice": {
					for (const [lvl, added] of Object.entries(v.added ?? {})) {
						const uuids = Object.values(added ?? {}).filter(Boolean);
						if (uuids.length) choices[key(Number(lvl))] = uuids;
					}
					if (v.ability && (cfg.spell?.ability?.size ?? cfg.spell?.ability?.length ?? 0) > 1) choices[`${src}|spell-ability`] = v.ability;
					break;
				}
				case "AbilityScoreImprovement": {
					if (!v.type) break;
					if (v.type === "feat") {
						const uuid = Object.values(v.feat ?? {})[0];
						if (uuid) choices[key(at)] = {
							type: "feat",
							uuid
						};
					} else if (cfg.points) {
						const assignments = {};
						for (const [a, n] of Object.entries(v.assignments ?? {})) {
							const extra = (Number(n) || 0) - (Number(cfg.fixed?.[a]) || 0);
							if (extra > 0) assignments[a] = extra;
						}
						choices[key(at)] = {
							type: "asi",
							assignments
						};
					}
					break;
				}
			}
		}
	}
	return choices;
}
/** Every trait key an advancement put on the character (skills:arc, languages:orc, saves:dex...). */
function grantedTraits(actor) {
	const keys = new Set();
	for (const item of actor.items) {
		for (const adv of Object.values(item.advancement?.byId ?? {})) {
			if (adv.constructor.typeName === "Trait") for (const k of adv.value?.chosen ?? []) keys.add(k);
		}
	}
	return keys;
}
/** 2024 starting languages (the builder's own step): what the character knows beyond Common and its advancements. */
function originLanguages(actor, rules) {
	if (rules !== "2024") return null;
	const granted = new Set([...grantedTraits(actor)].filter((k) => k.startsWith("languages:")).map((k) => k.split(":").pop()));
	const standard = new Set(standardLanguages().map((o) => o.value.slice(10)));
	const extra = [...actor.system.traits?.languages?.value ?? []].filter((l) => l !== "common" && !granted.has(l) && standard.has(l));
	return extra.slice(0, 2).map((l) => `languages:${l}`);
}
/** The system data a full rebuild starts from: this character with the base scores and without what advancements gave. */
function baselineOf(actor, base, langs) {
	const sys = actor.toObject().system;
	for (const a of ABILITIES) if (sys.abilities?.[a]) sys.abilities[a].value = base[a];
	clearSenses(sys, { only0: true });
	const Trait = dnd5e.documents.Trait;
	const strip = new Set([
		...grantedTraits(actor),
		...langs ?? [],
		...langs ? ["languages:common"] : []
	]);
	for (const key of strip) {
		let path;
		try {
			path = Trait.changeKeyPath(key);
		} catch {
			continue;
		}
		if (!path?.startsWith("system.")) continue;
		path = path.slice(7);
		const cur = foundry.utils.getProperty(sys, path);
		if (Array.isArray(cur)) foundry.utils.setProperty(sys, path, cur.filter((v) => v !== key.split(":").pop()));
		else if (path.startsWith("tools.")) delete sys.tools?.[path.split(".")[1]];
		else if (typeof cur === "number") foundry.utils.setProperty(sys, path, 0);
	}
	return sys;
}
/** Scores before any ability score increase an advancement applied (species, background, class or feat). */
function baseScores(actor) {
	const base = Object.fromEntries(ABILITIES.map((a) => [a, actor.system.abilities[a]?.value ?? 10]));
	for (const item of actor.items) {
		for (const adv of Object.values(item.advancement?.byId ?? {})) {
			if (adv.constructor.typeName !== "AbilityScoreImprovement" || adv.value?.type === "feat") continue;
			for (const [a, n] of Object.entries(adv.value?.assignments ?? {})) if (a in base) base[a] -= Number(n) || 0;
		}
	}
	return base;
}
/**
* Convert the character. Returns { ok, notes[] }: notes name anything matched loosely or not found.
* @param {object} [options]
* @param {boolean} [options.quiet]  No notification (the caller reports).
*/
async function convertCharacter(actor, { quiet = false } = {}) {
	if (!needsConversion(actor)) return {
		ok: false,
		notes: ["Already managed by the builder, or has no class."]
	};
	if (!actor.isOwner) return {
		ok: false,
		notes: ["You don't own this character."]
	};
	const notes = [];
	const classes = actor.items.filter((i) => i.type === "class");
	const original = classes.some((c) => c.id === actor.system.details.originalClass) && actor.system.details.originalClass || classes.find((c) => c.flags?.ddbimporter?.isStartingClass)?.id;
	classes.sort((a, b) => (b.id === original) - (a.id === original));
	const rules = classes[0]?.system?.source?.rules || (setting$1("allowedRules") === "2014" ? "2014" : "2024");
	await snapshot(actor, "Before converting to the builder");
	if (await isForeign(actor)) return rebuildFromSheet(actor, {
		rules,
		classes,
		quiet
	});
	const found = new Map();
	const updates = [];
	for (const item of actor.items.filter((i) => ORIGIN_TYPES.includes(i.type))) {
		const src = await findSource(item, rules);
		if (!src) {
			notes.push(`${item.name}: not found in the books that are on; kept as it is.`);
			continue;
		}
		if (src.how !== "source") notes.push(`${item.name}: matched to the book entry by ${src.how}.`);
		found.set(item.id, src.uuid);
		if (sourceOf(item) !== src.uuid) {
			updates.push({
				_id: item.id,
				"_stats.compendiumSource": src.uuid,
				"flags.dnd5e.sourceId": src.uuid
			});
		}
	}
	if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
	const race = actor.items.find((i) => i.type === "race");
	const background = actor.items.find((i) => i.type === "background");
	const base = baseScores(actor);
	const choices = choicesFromItems(actor);
	const langs = originLanguages(actor, rules);
	if (langs?.length) choices[LANG_KEY] = langs;
	const draft = {
		v: 1,
		rules,
		species: race ? found.get(race.id) ?? null : null,
		background: background ? found.get(background.id) ?? null : null,
		classes: classes.filter((c) => found.has(c.id)).map((c) => ({
			uuid: found.get(c.id),
			levels: c.system.levels
		})),
		choices,
		abilities: {
			method: "manual",
			scores: { ...base }
		},
		base,
		hp: { method: setting$1("hpMethod") && setting$1("hpMethod") !== "choice" ? setting$1("hpMethod") : "avg" },
		details: {
			name: actor.name,
			img: actor.img
		},
		converted: true
	};
	const baseline = baselineOf(actor, base, langs);
	const zeroSenses = Object.entries(actor._source.system.attributes?.senses?.ranges ?? {}).filter(([, v]) => v === 0);
	if (zeroSenses.length) await actor.update(Object.fromEntries(zeroSenses.map(([k]) => [`system.attributes.senses.ranges.${k}`, null])));
	await actor.update({ [`flags.${MODULE_ID}`]: {
		draft: JSON.stringify(draft),
		baseline,
		status: "applied",
		applied: {
			at: Date.now(),
			by: game.user.id,
			converted: true
		}
	} });
	const { syncAncestry } = await Promise.resolve().then(() => (init_engine(), engine_exports));
	await syncAncestry(actor);
	const summary = [
		...classes.map((c) => `${c.name} ${c.system.levels}`),
		race?.name,
		background?.name
	].filter(Boolean).join(", ");
	await log(actor, `Converted from the sheet to the builder (${summary}).${notes.length ? ` ${notes.join(" ")}` : ""}`);
	if (!quiet) {
		ui.notifications.info(`${actor.name} now uses the Character Builder.`);
		for (const n of notes) ui.notifications.warn(`${actor.name}: ${n}`);
	}
	return {
		ok: true,
		notes
	};
}
/** Whether the sheet has a trait key ("skills:arc", "languages:standard:elvish", "tool:music:lute", "saves:dex"...). */
function sheetHas(sys, key, mode) {
	const parts = String(key).split(":");
	const last = parts.at(-1);
	const need = ["expertise", "forcedExpertise"].includes(mode) ? 2 : 1;
	const inSet = (v) => v instanceof Set ? v.has(last) : Array.isArray(v) ? v.includes(last) : false;
	switch (parts[0]) {
		case "skills": return (sys.skills?.[last]?.value ?? 0) >= need;
		case "tool": return (sys.tools?.[last]?.value ?? 0) >= need;
		case "saves": return !!sys.abilities?.[last]?.proficient;
		case "languages": return inSet(sys.traits?.languages?.value);
		case "armor": return inSet(sys.traits?.armorProf?.value);
		case "weapon": return inSet(mode === "mastery" ? sys.traits?.weaponProf?.mastery?.value : sys.traits?.weaponProf?.value);
		case "dr":
		case "di":
		case "dv":
		case "dm":
		case "ci": return inSet(sys.traits?.[parts[0]]?.value);
	}
	return false;
}
/** The sheet's own item a builder question belongs to, and its advancements of the same kind at the same level. */
function sheetItemFor(sheet, c, doc) {
	const same = sheet.items.filter((i) => i.type === c.itemType);
	if (["race", "background"].includes(c.itemType)) return same[0] ?? null;
	const ident = doc?.system?.identifier;
	return same.find((i) => ident && i.system?.identifier === ident) ?? same.find((i) => norm(i.name) === norm(c.itemName)) ?? (c.itemType === "subclass" && same.length === 1 ? same[0] : null);
}
function sheetAdvs(item, c, { anyLevel = false } = {}) {
	const advs = Object.values(item?.advancement?.byId ?? {}).filter((a) => a.constructor.typeName === c.type && (anyLevel || Number(a.level ?? 0) === Number(c.level ?? 0)));
	const titled = advs.filter((a) => norm(a.title) === norm(c.title));
	return titled.length ? titled : advs;
}
/** Answers the builder's questions from what the sheet has. */
function sheetAnswerer(sheet, notes) {
	const used = new Set();
	const spellNames = new Set(sheet.items.filter((i) => i.type === "spell").map((i) => norm(i.name)));
	const itemNames = new Set(sheet.items.filter((i) => i.type !== "spell").map((i) => norm(i.name)));
	const score = (a) => sheet.system.abilities[a]?.value ?? 0;
	return async (c) => {
		const doc = c.itemUuid ? await fromUuid(c.itemUuid).catch(() => null) : null;
		const item = sheetItemFor(sheet, c, doc);
		const advs = item ? sheetAdvs(item, c) : [];
		switch (c.kind) {
			case "trait": {
				const pref = new Set(advs.flatMap((a) => [...a.value?.chosen ?? []]).map((k) => traitId(k, c.mode)));
				const ok = (v) => !used.has(traitId(v, c.mode)) && sheetHas(sheet.system, v, c.mode);
				const values = c.options.map((o) => o.value).filter(ok);
				const picks = [...values.filter((v) => pref.has(traitId(v, c.mode))), ...values.filter((v) => !pref.has(traitId(v, c.mode)))].slice(0, c.count);
				picks.forEach((v) => used.add(traitId(v, c.mode)));
				return picks.length ? picks : undefined;
			}
			case "size": return c.options.some((o) => o.value === sheet.system.traits.size) ? sheet.system.traits.size : undefined;
			case "open": {
				const named = sheet.items.filter((i) => i.type !== "spell" && ![
					"weapon",
					"equipment",
					"consumable",
					"loot",
					"container",
					"tool"
				].includes(i.type)).map((i) => ` ${norm(i.name.replace(/[():]/g, " "))} `);
				let hits = c.options.filter((o) => named.some((n) => n.includes(` ${norm(o.label)} `)));
				if (!hits.length && c.options.every((o) => DRAGONS[norm(o.label)])) {
					const dr = sheet.system.traits?.dr?.value ?? new Set();
					const has = (t) => dr instanceof Set ? dr.has(t) : Array.isArray(dr) && dr.includes(t);
					const fits = c.options.filter((o) => has(DRAGONS[norm(o.label)].type));
					if (fits.length === 1) hits = fits;
					else if (fits.length) notes?.push(`${c.title}: the sheet's resistance fits ${fits.map((o) => o.label).join(", ")}; pick the dragon in the builder.`);
				}
				return hits.length ? c.count > 1 ? hits.slice(0, c.count).map((o) => o.value) : hits[0].value : undefined;
			}
			case "subclass": {
				const sub = sheet.items.find((i) => i.type === "subclass" && (!c.classIdentifier || !i.system.classIdentifier || i.system.classIdentifier === c.classIdentifier));
				if (!sub) return undefined;
				return (c.options.find((o) => norm(o.label) === norm(sub.name)) ?? c.options.find((o) => norm(o.label).includes(norm(sub.name)) || norm(sub.name).includes(norm(o.label))))?.value;
			}
			case "items": {
				const names = c.isSpell ? spellNames : itemNames;
				const pref = new Set(advs.flatMap((a) => Object.values(a.value?.added ?? {}).flatMap((added) => Object.entries(added ?? {}).map(([id, uuid]) => norm(nameOfRef(sheet, id, uuid))))).filter(Boolean));
				const free = (o) => !used.has(`item|${norm(o.label)}`);
				let picks = c.options.filter((o) => free(o) && (pref.has(norm(o.label)) || names.has(norm(o.label))));
				if (!picks.length && !c.isSpell && c.options.length <= 12) {
					const sheetList = [...names].map((n) => ` ${n} `);
					picks = c.options.filter((o) => free(o) && norm(o.label).length >= 4 && sheetList.some((n) => n.includes(` ${norm(o.label)} `) || ` ${norm(o.label)} `.includes(n)));
				}
				picks = picks.slice(0, c.count);
				picks.forEach((o) => used.add(`item|${norm(o.label)}`));
				return picks.length ? picks.map((o) => o.value) : undefined;
			}
			case "ability": {
				const all = item ? sheetAdvs(item, c, { anyLevel: true }) : [];
				const fromSheet = [...all, ...Object.values(item?.advancement?.byId ?? {})].map((a) => a.value?.ability).find((v) => c.options.some((o) => o.value === v));
				return fromSheet ?? c.options.map((o) => o.value).sort((a, b) => score(b) - score(a))[0];
			}
			case "asi": {
				for (const a of advs) {
					const v = a.value ?? {};
					if (v.type === "feat") {
						const [id, uuid] = Object.entries(v.feat ?? {})[0] ?? [];
						const name = norm(nameOfRef(sheet, id, uuid));
						const f = (c.feats ?? []).find((x) => norm(x.label) === name);
						if (f) return {
							type: "feat",
							uuid: f.value
						};
					}
					const assignments = Object.fromEntries(Object.entries(v.assignments ?? {}).filter(([, n]) => Number(n) > 0).map(([k, n]) => [k, Number(n)]));
					if (!Object.keys(assignments).length) continue;
					let left = (c.points ?? 0) - Object.values(assignments).reduce((s, n) => s + n, 0);
					if (left > 0) {
						const allowed = c.abilities ?? ABILITIES;
						const order = [...Object.keys(assignments), ...allowed.filter((a) => !(a in assignments))].filter((a) => allowed.includes(a)).sort((x, y) => (y in assignments) - (x in assignments) || score(y) - score(x));
						const gave = [];
						for (const ab of order) {
							while (left > 0 && (assignments[ab] ?? 0) < (c.cap ?? 2)) {
								assignments[ab] = (assignments[ab] ?? 0) + 1;
								left--;
								gave.push(ab.toUpperCase());
							}
						}
						notes?.push(`${c.title} (${c.itemName}): the sheet recorded ${Object.entries(v.assignments).filter(([, n]) => n).map(([k, n]) => `+${n} ${k.toUpperCase()}`).join(", ")}; ` + `the remaining point went to ${gave.join(", ")}. Ability scores are unchanged. Change it on the Retrain tab if it was spent elsewhere.`);
					}
					return {
						type: "asi",
						assignments
					};
				}
				return undefined;
			}
		}
		return undefined;
	};
}
/**
* Empty the character's own sense ranges (`only0`: just the zeros). dnd5e fills an empty one from the species
* (a dragonborn's 60 ft darkvision) but never one that is set, and D&D Beyond writes 0 for "none".
*/
function clearSenses(sys, { only0 = false } = {}) {
	const ranges = sys.attributes?.senses?.ranges;
	if (!ranges) return;
	for (const k of Object.keys(ranges)) if (!only0 || !ranges[k]) ranges[k] = null;
}
/** The sheet with every proficiency and language cleared: what the books give back comes from the rebuild. */
function bareBaseline(actor) {
	const sys = actor.toObject().system;
	for (const s of Object.values(sys.skills ?? {})) s.value = 0;
	for (const a of Object.values(sys.abilities ?? {})) a.proficient = 0;
	const t = sys.traits ?? {};
	if (t.languages) t.languages.value = [];
	if (t.armorProf) t.armorProf.value = [];
	if (t.weaponProf) {
		t.weaponProf.value = [];
		if (t.weaponProf.mastery) t.weaponProf.mastery.value = [];
	}
	for (const k of RESIST) if (t[k]) t[k].value = [];
	clearSenses(sys);
	sys.tools = {};
	if (sys.details) {
		sys.details.originalClass = "";
		sys.details.race = null;
		sys.details.background = null;
	}
	return sys;
}
/** Put back on the baseline what the sheet has and the rebuild doesn't give (a proficiency from a source outside the books). */
function keepExtras(baseline, sheet, built) {
	const kept = [];
	const S = sheet.system;
	const B = built.system;
	for (const [k, s] of Object.entries(S.skills ?? {})) {
		if ((s.value ?? 0) > (B.skills?.[k]?.value ?? 0)) {
			baseline.skills[k].value = s.value;
			kept.push(CONFIG.DND5E.skills[k]?.label ?? k);
		}
	}
	for (const [k, a] of Object.entries(S.abilities ?? {})) {
		if (a.proficient && !B.abilities?.[k]?.proficient) {
			baseline.abilities[k].proficient = a.proficient;
			kept.push(`${k.toUpperCase()} saves`);
		}
	}
	for (const [k, tool] of Object.entries(S.tools ?? {})) {
		if ((tool.value ?? 0) > (B.tools?.[k]?.value ?? 0)) {
			baseline.tools[k] = foundry.utils.deepClone(sheet.toObject().system.tools[k]);
			kept.push(k);
		}
	}
	for (const [k, v] of Object.entries(S.attributes?.senses?.ranges ?? {})) {
		if ((v ?? 0) > (B.attributes?.senses?.ranges?.[k] ?? 0) && baseline.attributes?.senses?.ranges) {
			baseline.attributes.senses.ranges[k] = v;
			kept.push(`${CONFIG.DND5E.senses[k]?.label ?? k} ${v} ft`);
		}
	}
	for (const path of [
		"languages",
		"armorProf",
		"weaponProf",
		...RESIST
	]) {
		const have = new Set(B.traits?.[path]?.value ?? []);
		for (const v of S.traits?.[path]?.value ?? []) {
			if (have.has(v)) continue;
			baseline.traits[path].value = [...new Set([...baseline.traits[path].value ?? [], v])];
			kept.push(v);
		}
	}
	return kept;
}
/** What differs between the sheet before and after: scores, proficiencies, languages, HP, features. */
function differences(sheet, actor) {
	const out = [];
	const S = sheet.system;
	const A = actor.system;
	for (const a of ABILITIES) if (S.abilities[a].value !== A.abilities[a].value) out.push(`${a.toUpperCase()} ${S.abilities[a].value} → ${A.abilities[a].value}`);
	for (const [k, s] of Object.entries(S.skills)) if ((s.value ?? 0) !== (A.skills[k]?.value ?? 0)) out.push(`${CONFIG.DND5E.skills[k]?.label ?? k} ${s.value} → ${A.skills[k]?.value ?? 0}`);
	const setDiff = (label, x, y) => {
		const a = new Set(x ?? []);
		const b = new Set(y ?? []);
		const lost = [...a].filter((v) => !b.has(v));
		const gained = [...b].filter((v) => !a.has(v));
		if (lost.length) out.push(`${label} lost: ${lost.join(", ")}`);
		if (gained.length) out.push(`${label} gained: ${gained.join(", ")}`);
	};
	setDiff("Languages", S.traits.languages.value, A.traits.languages.value);
	setDiff("Tools", Object.keys(S.tools ?? {}), Object.keys(A.tools ?? {}));
	setDiff("Saves", ABILITIES.filter((a) => S.abilities[a].proficient), ABILITIES.filter((a) => A.abilities[a].proficient));
	if (S.attributes.hp.max !== A.attributes.hp.max) out.push(`HP max ${S.attributes.hp.max} → ${A.attributes.hp.max}`);
	const feats = (x) => x.items.filter((i) => ["feat", "spell"].includes(i.type)).map((i) => `${i.type === "spell" ? "spell " : ""}${i.name}`);
	setDiff("Features", feats(sheet), feats(actor));
	return out;
}
async function rebuildFromSheet(actor, { rules, classes, quiet }) {
	const notes = [];
	const sheet = actor.clone({}, { keepId: true });
	const { CharacterBuilder } = await Promise.resolve().then(() => (init_builder(), builder_exports));
	const { casters, spellIndex, byRules } = await Promise.resolve().then(() => (init_spells(), spells_exports));
	const { isManaged } = await Promise.resolve().then(() => (init_engine(), engine_exports));
	const found = new Map();
	const missing = [];
	for (const item of sheet.items.filter((i) => ORIGIN_TYPES.includes(i.type))) {
		const src = await findSource(item, rules);
		if (!src) {
			missing.push(item);
			notes.push(`${item.name}: not in the books that are on, kept as it is.`);
			continue;
		}
		if (src.how !== "source") notes.push(`${item.name}: matched to the book's ${src.how === "identifier" || src.how === "name" ? `entry by ${src.how}` : src.how}.`);
		found.set(item.id, src.uuid);
	}
	const race = sheet.items.find((i) => i.type === "race");
	const background = sheet.items.find((i) => i.type === "background");
	const want = Object.fromEntries(ABILITIES.map((a) => [a, sheet.system.abilities[a]?.value ?? 10]));
	const draft = {
		v: 1,
		rules,
		species: race ? found.get(race.id) ?? null : null,
		background: background ? found.get(background.id) ?? null : null,
		classes: classes.filter((c) => found.has(c.id)).map((c) => ({
			uuid: found.get(c.id),
			levels: c.system.levels
		})),
		choices: {},
		abilities: {
			method: "manual",
			scores: { ...want }
		},
		base: { ...want },
		hp: { method: "avg" },
		details: {
			name: actor.name,
			img: actor.img
		},
		converted: true
	};
	const baseline = bareBaseline(actor);
	await actor.setFlag(MODULE_ID, "baseline", baseline);
	const app = new CharacterBuilder({
		actor,
		id: `character-builder-convert-${actor.id}`
	});
	let r = await app.answerFromSheet(draft, sheetAnswerer(sheet, notes));
	if (!r.actor) throw new Error(r.errors.join("; ") || "The rebuild failed.");
	const own = (i) => i.type === "feat" && !isManaged(i) && !i.flags?.["character-builder"]?.managed;
	const rebuilt = new Set(r.actor.items.filter((i) => i.type === "feat" && !own(i)).map((i) => norm(i.name)));
	const twice = actor.items.filter((i) => own(i) && rebuilt.has(norm(i.name))).map((i) => i.id);
	if (twice.length) {
		await actor.deleteEmbeddedDocuments("Item", twice);
		r = await app.refreshPreview();
	}
	for (let n = 0; n < 3; n++) {
		const got = Object.fromEntries(ABILITIES.map((a) => [a, r.actor.system.abilities[a].value]));
		if (ABILITIES.every((a) => got[a] === want[a])) break;
		const scores = Object.fromEntries(ABILITIES.map((a) => [a, app.draft.abilities.scores[a] + want[a] - got[a]]));
		app.draft.abilities = {
			method: "manual",
			scores
		};
		r = await app.refreshPreview();
	}
	const wantHp = sheet.system.attributes.hp.max;
	if (r.actor.system.attributes.hp.max !== wantHp) {
		const built = r.actor;
		const original = built.system.details.originalClass;
		const sheetRoll = (ident, lvl) => Number(Object.values(sheet.items.find((i) => i.type === "class" && i.system.identifier === ident)?.advancement?.byId ?? {}).find((a) => a.constructor.typeName === "HitPoints")?.value?.[lvl]);
		const slots = [];
		for (const cls of built.items.filter((i) => i.type === "class")) {
			const die = Number(String(cls.system.hd?.denomination ?? "d8").replace("d", "")) || 8;
			for (let lvl = 1; lvl <= cls.system.levels; lvl++) {
				if (lvl === 1 && cls.id === original) continue;
				const own = sheetRoll(cls.system.identifier, lvl);
				slots.push({
					key: `${cls.system.identifier}-${lvl}`,
					die,
					v: own >= 1 && own <= die ? own : Math.floor(die / 2) + 1
				});
			}
		}
		const method = app.draft.hp?.method ?? "avg";
		const fixed = () => Object.fromEntries(slots.map((s) => [s.key, s.v]));
		app.draft.hp = {
			method,
			fixed: fixed()
		};
		r = await app.refreshPreview();
		let delta = wantHp - r.actor.system.attributes.hp.max;
		for (let moved = true; delta && moved;) {
			moved = false;
			for (const s of slots) {
				if (!delta) break;
				const step = Math.sign(delta);
				if (s.v + step < 1 || s.v + step > s.die) continue;
				s.v += step;
				delta -= step;
				moved = true;
			}
		}
		app.draft.hp = {
			method,
			fixed: fixed()
		};
		r = await app.refreshPreview();
		if (r.actor.system.attributes.hp.max !== wantHp) notes.push(`HP: the sheet's maximum (${wantHp}) can't be reached with the hit dice; the rebuild has ${r.actor.system.attributes.hp.max}.`);
	}
	const idx = new Map(byRules(await spellIndex(), rules).map((s) => [norm(s.name), s]));
	const granted = new Set(r.actor.items.filter((i) => i.type === "spell" && (i.flags?.dnd5e?.advancementOrigin || i.flags?.["character-builder"]?.managed)).map((i) => norm(i.name)));
	const casterList = casters(r.actor, rules);
	const spells = {};
	const unmatched = [];
	const replaced = [];
	for (const c of casterList) {
		const sub = r.actor.classes?.[c.identifier]?.subclass?.identifier;
		const srcs = new Set([`class:${c.identifier}`, ...sub ? [`subclass:${sub}`] : []]);
		const mine = sheet.items.filter((i) => i.type === "spell" && !granted.has(norm(i.name)) && (srcs.has(i.system.sourceItem) || !i.system.sourceItem && casterList.length === 1));
		const picks = {
			cantrips: [],
			spells: []
		};
		for (const sp of mine) {
			const e = idx.get(norm(sp.name));
			if (!e) {
				unmatched.push(sp.name);
				continue;
			}
			replaced.push(sp.id);
			const list = e.level === 0 ? picks.cantrips : picks.spells;
			if (!list.includes(e.uuid)) list.push(e.uuid);
		}
		if (c.spellbook != null) picks.prepared = mine.filter((sp) => sp.system.prepared === 1).map((sp) => idx.get(norm(sp.name))?.uuid).filter(Boolean);
		spells[c.key] = picks;
	}
	app.draft.spells = spells;
	if (replaced.length) await actor.deleteEmbeddedDocuments("Item", replaced.filter((id) => actor.items.has(id)));
	if (unmatched.length) notes.push(`Spells not in the books that are on, kept as they are: ${unmatched.join(", ")}.`);
	r = await app.refreshPreview();
	const kept = keepExtras(baseline, sheet, r.actor);
	if (kept.length) notes.push(`Kept from the sheet (no book source gives them): ${kept.join(", ")}.`);
	await actor.setFlag(MODULE_ID, "baseline", baseline);
	r = await app.refreshPreview();
	const open = r.choices.filter((c) => c.kind === "asi" ? !c.done : c.kind !== "unsupported" && c.count > 0 && (c.picked?.length ?? 0) < c.count);
	if (open.length) notes.push(`Still to choose in the builder: ${open.map((c) => `${c.title} (${c.itemName})`).join("; ")}.`);
	await app.applyBuild({ equipment: false });
	if (missing.length) {
		const ids = new Set(missing.map((i) => i.id));
		const keep = sheet.items.filter((i) => ids.has(i.id) || ids.has(String(i.flags?.dnd5e?.advancementOrigin ?? "").split(".")[0])).filter((i) => !actor.items.has(i.id)).map((i) => i.toObject());
		if (keep.length) await actor.createEmbeddedDocuments("Item", keep, { keepId: true });
		for (const m of missing.filter((i) => ["race", "background"].includes(i.type))) await actor.update({ [`system.details.${m.type}`]: m.id });
	}
	const managedNames = new Set(actor.items.filter((i) => isManaged(i) || i.flags?.["character-builder"]?.managed).map((i) => `${i.type}|${norm(i.name)}`));
	const dupes = actor.items.filter((i) => ["feat", "spell"].includes(i.type) && !isManaged(i) && !i.flags?.["character-builder"]?.managed && managedNames.has(`${i.type}|${norm(i.name)}`)).map((i) => i.id);
	if (dupes.length) await actor.deleteEmbeddedDocuments("Item", dupes);
	await actor.update({ "system.attributes.hp.value": Math.min(sheet.system.attributes.hp.value, actor.system.attributes.hp.max) });
	const diff = differences(sheet, actor);
	if (diff.length) notes.push(`Changed by the rebuild: ${diff.join("; ")}.`);
	await actor.update({ [`flags.${MODULE_ID}`]: {
		status: "applied",
		applied: {
			at: Date.now(),
			by: game.user.id,
			converted: true,
			rebuilt: true
		}
	} });
	const summary = [
		...classes.map((c) => `${c.name} ${c.system.levels}`),
		race?.name,
		background?.name
	].filter(Boolean).join(", ");
	await log(actor, `Converted to the builder, rebuilt from the books (${summary}).${notes.length ? ` ${notes.join(" ")}` : ""}`);
	if (!quiet) {
		ui.notifications.info(`${actor.name} now uses the Character Builder.`);
		for (const n of notes) ui.notifications.warn(`${actor.name}: ${n}`, { permanent: n.startsWith("Changed") || n.startsWith("Still") });
	}
	return {
		ok: true,
		notes,
		rebuilt: true
	};
}
var ORIGIN_TYPES, sourceOf, norm, words, bookKey, traitId, nameOfRef, RESIST;
var init_convert = __esmMin((() => {
	init_util();
	init_content();
	init_levelup();
	init_languages();
	init_engine();
	ORIGIN_TYPES = [
		"class",
		"subclass",
		"race",
		"background"
	];
	sourceOf = (item) => item._stats?.compendiumSource ?? item.flags?.dnd5e?.sourceId ?? null;
	norm = (s) => String(s ?? "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
	words = (s) => String(s ?? "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
	bookKey = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").replace(/20(\d\d)$/, "$1");
	traitId = (key, mode) => {
		const p = String(key).split(":");
		return `${mode ?? ""}|${p[0]}:${p.at(-1)}`;
	};
	nameOfRef = (sheet, localId, uuid) => sheet.items.get(localId)?.name ?? (uuid ? fromUuidSync(uuid)?.name : null) ?? null;
	RESIST = [
		"dr",
		"di",
		"dv",
		"ci"
	];
}));

// character-builder/scripts/levelup.mjs
/** Ability requirement to multiclass into or out of a class: { mode: "any"|"all", list: [{str: 13}], text }. */
function prereqFor(classDoc) {
	const p = classDoc?.flags?.["content-porter"]?.entry?.multiclass?.prereq;
	if (p?.abilities && (p.abilities.any ?? p.abilities.all)?.length) {
		return {
			mode: p.abilities.any ? "any" : "all",
			list: p.abilities.any ?? p.abilities.all,
			text: p.text
		};
	}
	const pa = classDoc?.system?.primaryAbility;
	const vals = [...pa?.value ?? []];
	if (!vals.length) return null;
	return {
		mode: pa.all ? "all" : "any",
		list: vals.map((a) => ({ [a]: 13 })),
		text: `${vals.map(abilityLabel).join(pa.all ? " and " : " or ")} 13`
	};
}
function meets(actor, req) {
	if (!req) return true;
	const ok = (d) => Object.entries(d).every(([a, v]) => (actor.system.abilities[a]?.value ?? 0) >= v);
	return req.mode === "all" ? req.list.every(ok) : req.list.some(ok);
}
/** Why the actor can't multiclass into this class, or null if it can. */
function multiclassBlock(actor, classDoc) {
	const into = prereqFor(classDoc);
	if (!meets(actor, into)) return `Needs ${into.text}`;
	for (const cls of Object.values(actor.classes ?? {})) {
		const out = prereqFor(cls);
		if (!meets(actor, out)) return `Your ${cls.name} needs ${out.text} to multiclass`;
	}
	return null;
}
/** Whether the character may level up now: { ok, reason }. */
function canLevel(actor) {
	const level = actor.system.details.level ?? 0;
	const cap = setting$1("levelCap") || 20;
	if (level >= cap) return {
		ok: false,
		reason: `Level ${cap} is the campaign's cap.`
	};
	const mode = setting$1("levelUpTrigger") ?? "xp";
	if (mode === "anytime") return { ok: true };
	if (mode === "gm") {
		const grants = actor.getFlag("character-builder", "levelGrants") ?? 0;
		return grants > 0 ? {
			ok: true,
			grant: true
		} : {
			ok: false,
			reason: "Your GM hasn't granted a level yet."
		};
	}
	const xp = actor.system.details.xp?.value ?? 0;
	const need = CONFIG.DND5E.CHARACTER_EXP_LEVELS?.[level] ?? Infinity;
	return xp >= need ? { ok: true } : {
		ok: false,
		reason: `${need - xp} more XP to reach level ${level + 1} (${xp} / ${need}).`
	};
}
/** Levels this character can still be granted before the cap (its level plus grants already waiting). */
function grantRoom(actor) {
	const cap = setting$1("levelCap") || 20;
	return Math.max(0, cap - (actor.system.details.level ?? 0) - (actor.getFlag("character-builder", "levelGrants") ?? 0));
}
/** Grant `count` levels to each actor (GM only), up to the cap. Logs it and whispers the owners a card
*  with a button that opens the Level Up tab. Returns the names granted to and those skipped at the cap. */
async function grantLevels(actors, count = 1) {
	const granted = [];
	const capped = [];
	const converted = [];
	const failed = [];
	for (const actor of actors) {
		if (needsConversion(actor)) {
			const r = await convertCharacter(actor, { quiet: true }).catch((err) => ({
				ok: false,
				notes: [err.message]
			}));
			if (!r.ok) {
				failed.push(`${actor.name} (${r.notes.join(" ")})`);
				continue;
			}
			converted.push(actor.name);
			for (const n of r.notes) ui.notifications.warn(`${actor.name}: ${n}`);
		}
		const n = Math.min(count, grantRoom(actor));
		if (n < 1) {
			capped.push(actor.name);
			continue;
		}
		const waiting = (actor.getFlag("character-builder", "levelGrants") ?? 0) + n;
		await actor.setFlag(MODULE_ID, "levelGrants", waiting);
		await log(actor, n === 1 ? "GM granted a level." : `GM granted ${n} levels.`);
		granted.push(n === count ? actor.name : `${actor.name} (only ${n}, the cap)`);
		const owners = game.users.filter((u) => !u.isGM && actor.testUserPermission(u, "OWNER")).map((u) => u.id);
		const content = `<div class="cb-grant-card"><p><i class="fa-solid fa-arrow-up-right-dots"></i>
      <strong>${esc(actor.name)}</strong> can level up${waiting > 1 ? ` (${waiting} levels waiting)` : ""}.</p>
      <button type="button" class="cb-open-levelup" data-actor-id="${actor.id}"><i class="fa-solid fa-hat-wizard"></i> Level up now</button></div>`;
		await ChatMessage.create({
			content,
			speaker: { alias: "Character Builder" },
			whisper: [...owners, ...game.users.filter((u) => u.isGM).map((u) => u.id)]
		});
	}
	if (converted.length) ui.notifications.info(`Now using the Character Builder: ${converted.join(", ")}.`);
	if (failed.length) ui.notifications.error(`Not granted, couldn't convert: ${failed.join("; ")}.`);
	if (granted.length) ui.notifications.info(`Granted ${count === 1 ? "a level" : `${count} levels`} to ${granted.join(", ")}.`);
	if (capped.length) ui.notifications.warn(`At the level cap (counting levels already waiting): ${capped.join(", ")}.`);
	return {
		granted,
		capped
	};
}
/** Take back one granted level the character hasn't used yet (GM only). The sheet isn't touched: a level already
*  taken is undone from its snapshot on the Level Up tab. Returns the levels still waiting. */
async function takeBackLevel(actor) {
	if (!game.user.isGM) return;
	const waiting = actor.getFlag("character-builder", "levelGrants") ?? 0;
	if (waiting < 1) {
		ui.notifications.info(`${actor.name} has no granted levels waiting.`);
		return 0;
	}
	const left = waiting - 1;
	await actor.setFlag(MODULE_ID, "levelGrants", left);
	await log(actor, "GM took back a granted level.");
	ui.notifications.info(`Took back a level from ${actor.name}${left ? ` (${left} still waiting)` : ""}.`);
	return left;
}
async function snapshot(actor, label) {
	const data = actor.toObject();
	if (data.flags?.["character-builder"]) {
		delete data.flags[MODULE_ID].history;
		delete data.flags[MODULE_ID].log;
	}
	const hist = [...actor.getFlag("character-builder", "history") ?? []];
	hist.push({
		at: Date.now(),
		by: game.user.id,
		label,
		level: actor.system.details.level,
		data: JSON.stringify(data)
	});
	while (hist.length > HISTORY_MAX) hist.shift();
	await actor.setFlag(MODULE_ID, "history", hist);
}
/** Put the actor back exactly as a snapshot had it, and drop the snapshots after it. */
async function restore(actor, index) {
	const hist = [...actor.getFlag("character-builder", "history") ?? []];
	const entry = hist[index];
	if (!entry) return;
	const data = JSON.parse(entry.data);
	await actor.deleteEmbeddedDocuments("Item", actor.items.map((i) => i.id), { isAdvancement: true });
	await actor.update({
		name: data.name,
		img: data.img,
		system: data.system
	}, {
		recursive: false,
		diff: false
	});
	if (data.items?.length) await actor.createEmbeddedDocuments("Item", data.items, {
		keepId: true,
		isAdvancement: true
	});
	const own = data.flags?.["character-builder"] ?? {};
	for (const k of [
		"draft",
		"applied",
		"levelGrants"
	]) if (k in own) await actor.setFlag(MODULE_ID, k, own[k]);
	await actor.setFlag(MODULE_ID, "history", hist.slice(0, index));
	await log(actor, `Restored to "${entry.label}" (level ${entry.level}).`);
}
async function log(actor, text) {
	const list = [...actor.getFlag("character-builder", "log") ?? []];
	list.push({
		at: Date.now(),
		by: game.user.name,
		text
	});
	while (list.length > 200) list.shift();
	await actor.setFlag(MODULE_ID, "log", list);
}
/** Post the level-up card: new level, what was gained, HP. */
async function levelCard(actor, before, className) {
	const gained = actor.items.filter((i) => !before.ids.has(i.id));
	const feats = gained.filter((i) => ["feat", "subclass"].includes(i.type)).map((i) => i.name);
	const spells = gained.filter((i) => i.type === "spell").map((i) => i.name);
	const hp = (actor.system.attributes.hp.max ?? 0) - before.hp;
	const level = actor.system.details.level;
	const content = `<div class="cb-levelcard">
    <h3><i class="fa-solid fa-arrow-up-right-dots"></i> ${esc(actor.name)} reached level ${level}</h3>
    <p class="cb-levelcard-class">${esc(className)}${hp ? ` · <strong>+${hp} HP</strong>` : ""}</p>
    ${feats.length ? `<p><strong>Gained:</strong> ${feats.map(esc).join(", ")}</p>` : ""}
    ${spells.length ? `<p><strong>Spells:</strong> ${spells.map(esc).join(", ")}</p>` : ""}
  </div>`;
	await ChatMessage.create({
		speaker: ChatMessage.getSpeaker({ actor }),
		content
	});
	return {
		feats,
		spells,
		hp,
		level
	};
}
var HISTORY_MAX;
var init_levelup = __esmMin((() => {
	init_util();
	init_convert();
	HISTORY_MAX = 12;
}));

// character-builder/scripts/party.mjs
init_builder();
init_util();
const CLASS_ROLES = {
	barbarian: ["front-line", "damage"],
	fighter: ["front-line", "damage"],
	paladin: ["front-line", "support"],
	warrior: ["front-line", "damage"],
	deathknight: ["front-line", "control"],
	"death-knight": ["front-line", "control"],
	demonhunter: ["damage", "front-line"],
	"demon-hunter": ["damage", "front-line"],
	rogue: ["damage", "scout"],
	ranger: ["damage", "scout"],
	hunter: ["damage", "scout"],
	monk: ["damage", "scout"],
	"monster-hunter": ["damage", "front-line"],
	wizard: ["control", "damage"],
	sorcerer: ["damage", "control"],
	warlock: ["damage", "face"],
	mage: ["damage", "control"],
	evoker: ["damage", "support"],
	artificer: ["support", "control"],
	cleric: ["support", "front-line"],
	priest: ["support", "control"],
	druid: ["support", "control"],
	shaman: ["support", "damage"],
	bard: ["support", "face"]
};
const ROLES = {
	"front-line": "Front line",
	damage: "Damage",
	control: "Control",
	support: "Support",
	scout: "Scout",
	face: "Face"
};
const KEY_SKILLS = [
	"prc",
	"ste",
	"ins",
	"inv",
	"arc",
	"per",
	"ath",
	"med",
	"sur",
	"rel",
	"nat"
];
/** One member's coverage. */
function profile(actor, { planned = false } = {}) {
	const skills = {};
	for (const [k, v] of Object.entries(actor.system.skills ?? {})) if (v.value > 0) skills[k] = v.value;
	const tools = Object.entries(actor.system.tools ?? {}).filter(([, v]) => v.value > 0).map(([k]) => k);
	const langs = [...actor.system.traits?.languages?.value ?? []];
	const saves = ABILITIES.filter((a) => actor.system.abilities[a]?.proficient);
	const damage = new Set();
	let healing = false;
	const roles = new Set();
	const spells = [];
	for (const item of actor.items) {
		for (const act of item.system.activities ?? []) {
			if (act.type === "heal" && act.range?.units !== "self" && act.target?.affects?.type !== "self") healing = true;
			for (const part of act.damage?.parts ?? []) for (const t of part.types ?? []) damage.add(t);
		}
		if (item.type === "weapon") for (const t of item.system.damage?.base?.types ?? []) damage.add(t);
		if (item.type === "spell") spells.push(item.name);
		const tags = item.flags?.["content-porter"]?.tags ?? [];
		for (const t of tags) if (ROLES[t]) roles.add(t);
	}
	if (!roles.size) for (const c of Object.values(actor.classes ?? {})) for (const r of CLASS_ROLES[c.identifier] ?? []) roles.add(r);
	return {
		id: actor.id,
		name: actor.name,
		img: actor.img,
		planned,
		skills,
		tools,
		langs,
		saves,
		damage: [...damage],
		healing,
		roles: [...roles],
		spells
	};
}
/** The party's coverage and gaps from member profiles. */
function coverage(members) {
	const C = CONFIG.DND5E;
	const who = (list) => list.map((m) => m.name);
	const skillRows = Object.entries(C.skills).map(([k, s]) => ({
		key: k,
		label: s.label,
		have: members.filter((m) => m.skills[k]).map((m) => ({
			name: m.name,
			expert: m.skills[k] >= 2
		}))
	}));
	const toolKeys = new Set(members.flatMap((m) => m.tools));
	const tools = [...toolKeys].map((k) => ({
		key: k,
		label: dnd5e.documents.Trait.keyLabel(`tool:${k}`) ?? k,
		have: who(members.filter((m) => m.tools.includes(k)))
	}));
	const langKeys = new Set(members.flatMap((m) => m.langs));
	const langs = [...langKeys].map((k) => ({
		key: k,
		label: dnd5e.documents.Trait.keyLabel(`languages:${k}`) ?? k,
		have: who(members.filter((m) => m.langs.includes(k)))
	}));
	const saves = ABILITIES.map((a) => ({
		key: a,
		label: abilityAbbr(a),
		have: who(members.filter((m) => m.saves.includes(a)))
	}));
	const dmgKeys = new Set(members.flatMap((m) => m.damage));
	const damage = [...dmgKeys].map((k) => ({
		key: k,
		label: C.damageTypes[k]?.label ?? k,
		have: who(members.filter((m) => m.damage.includes(k)))
	}));
	const roles = Object.entries(ROLES).map(([k, label]) => ({
		key: k,
		label,
		have: who(members.filter((m) => m.roles.includes(k)))
	}));
	const spellCount = {};
	for (const m of members) for (const s of new Set(m.spells)) (spellCount[s] ??= []).push(m.name);
	const overlap = Object.entries(spellCount).filter(([, n]) => n.length > 1).map(([s, n]) => ({
		spell: s,
		have: n
	}));
	const gaps = [];
	if (members.length) {
		if (!toolKeys.has("thief")) gaps.push("No one has Thieves' Tools.");
		if (!members.some((m) => m.healing)) gaps.push("No healing beyond potions.");
		for (const k of KEY_SKILLS) if (!members.some((m) => m.skills[k])) gaps.push(`No one is proficient in ${C.skills[k]?.label}.`);
		for (const r of roles) if (!r.have.length) gaps.push(`No ${r.label.toLowerCase()} role.`);
		if (!langKeys.has("common")) gaps.push("Nobody speaks Common.");
	}
	return {
		skillRows,
		tools,
		langs,
		saves,
		damage,
		roles,
		overlap,
		gaps
	};
}

// character-builder/scripts/grants.mjs
init_util();
init_levelup();
init_content();
const { DialogV2 } = foundry.applications.api;
const MODES = CONST.ACTIVE_EFFECT_MODES;
async function grantDialog(actor) {
	const C = CONFIG.DND5E;
	const rules = actor.items.find((i) => i.type === "class")?.system?.source?.rules || "2024";
	const feats = await allFeats(rules);
	const subtype = (f) => CONFIG.DND5E.featureTypes?.feat?.subtypes?.[f.system?.type?.subtype] ?? "";
	const opt = (v, l) => `<option value="${esc(v)}">${esc(l)}</option>`;
	const skills = Object.entries(C.skills).map(([k, s]) => opt(k, s.label)).join("");
	const tools = Object.keys(C.toolIds ?? {}).map((k) => opt(k, dnd5e.documents.Trait.keyLabel(`tool:${k}`) ?? k)).join("");
	const langs = Object.entries(C.languages ?? {}).flatMap(([k, v]) => v.children ? Object.entries(v.children).map(([k2, v2]) => opt(k2, v2.label ?? v2)) : [opt(k, v.label ?? v)]).join("");
	const content = `<div class="cb-grant">
    <label class="cb-field"><span>Grant</span><select name="kind">
      <option value="feat">A feat</option><option value="item">An item (drop it below)</option>
      <option value="skill">Skill proficiency</option><option value="expertise">Skill expertise</option>
      <option value="tool">Tool proficiency</option><option value="language">Language</option><option value="ability">Ability score increase</option>
    </select></label>
    <label class="cb-field" data-for="feat"><span>Feat</span><select name="feat">${feats.map((f) => opt(f.uuid, `${f.name}${subtype(f) ? ` · ${subtype(f)}` : ""}${f.book ? ` (${f.book})` : ""}`)).join("")}</select></label>
    <label class="cb-field" data-for="item"><span>Item</span><input type="text" name="item" placeholder="Drag an item here, or paste its UUID"></label>
    <label class="cb-field" data-for="skill expertise"><span>Skill</span><select name="skill">${skills}</select></label>
    <label class="cb-field" data-for="tool"><span>Tool</span><select name="tool">${tools}</select></label>
    <label class="cb-field" data-for="language"><span>Language</span><select name="language">${langs}</select></label>
    <label class="cb-field" data-for="ability"><span>Ability</span><select name="ability">${ABILITIES.map((a) => opt(a, abilityLabel(a))).join("")}</select>
      <select name="amount">${opt(1, "+1")}${opt(2, "+2")}</select></label>
    <label class="cb-field"><span>Reason (shown in the changelog)</span><input type="text" name="reason" placeholder="e.g. Blessing of the Argent Dawn"></label>
  </div>`;
	const result = await DialogV2.prompt({
		classes: ["cui-app", "cui-dialog"],
		window: {
			title: `Grant to ${actor.name}`,
			icon: "fa-solid fa-gift"
		},
		content,
		render: (event, dialog) => {
			const root = dialog.element ?? dialog;
			const kind = root.querySelector("[name=\"kind\"]");
			const sync = () => root.querySelectorAll("[data-for]").forEach((el) => {
				el.hidden = !el.dataset.for.split(" ").includes(kind.value);
			});
			kind.addEventListener("change", sync);
			sync();
			const drop = root.querySelector("[name=\"item\"]");
			drop.addEventListener("dragover", (ev) => ev.preventDefault());
			drop.addEventListener("drop", (ev) => {
				ev.preventDefault();
				try {
					const data = JSON.parse(ev.dataTransfer.getData("text/plain"));
					if (data.uuid) drop.value = data.uuid;
				} catch {}
			});
		},
		ok: {
			label: "Grant",
			icon: "fa-solid fa-gift",
			callback: (event, button) => Object.fromEntries(new FormData(button.form))
		}
	});
	if (!result) return null;
	return applyGrant(actor, result);
}
async function grantsEffect(actor) {
	let eff = actor.effects.find((e) => e.getFlag(MODULE_ID, "grants"));
	if (!eff) [eff] = await actor.createEmbeddedDocuments("ActiveEffect", [{
		name: "GM Grants",
		img: "icons/sundries/gaming/chess-king-gold.webp",
		flags: { [MODULE_ID]: { grants: true } },
		changes: [],
		description: "<p>Proficiencies and ability increases granted by the GM.</p>"
	}]);
	return eff;
}
async function applyGrant(actor, g) {
	const reason = g.reason?.trim() || "no reason given";
	let what = "";
	if (g.kind === "feat" || g.kind === "item") {
		const uuid = g.kind === "feat" ? g.feat : g.item?.trim();
		const doc = uuid ? await fromUuid(uuid) : null;
		if (!doc || doc.documentName !== "Item") {
			ui.notifications.warn("That isn't an item.");
			return null;
		}
		const data = doc.toObject();
		delete data._id;
		data._stats = {
			...data._stats ?? {},
			compendiumSource: doc.uuid
		};
		foundry.utils.setProperty(data, `flags.${MODULE_ID}.grant`, {
			reason,
			by: game.user.name,
			at: Date.now()
		});
		await actor.createEmbeddedDocuments("Item", [data]);
		what = doc.name;
	} else {
		const eff = await grantsEffect(actor);
		const changes = [...eff.changes];
		if (g.kind === "skill") {
			changes.push({
				key: `system.skills.${g.skill}.value`,
				mode: MODES.UPGRADE,
				value: "1"
			});
			what = `${CONFIG.DND5E.skills[g.skill]?.label} proficiency`;
		}
		if (g.kind === "expertise") {
			changes.push({
				key: `system.skills.${g.skill}.value`,
				mode: MODES.UPGRADE,
				value: "2"
			});
			what = `${CONFIG.DND5E.skills[g.skill]?.label} expertise`;
		}
		if (g.kind === "tool") {
			changes.push({
				key: `system.tools.${g.tool}.value`,
				mode: MODES.UPGRADE,
				value: "1"
			});
			what = `${dnd5e.documents.Trait.keyLabel(`tool:${g.tool}`) ?? g.tool} proficiency`;
		}
		if (g.kind === "language") {
			changes.push({
				key: "system.traits.languages.value",
				mode: MODES.ADD,
				value: g.language
			});
			what = `the ${dnd5e.documents.Trait.keyLabel(`languages:${g.language}`) ?? g.language} language`;
		}
		if (g.kind === "ability") {
			changes.push({
				key: `system.abilities.${g.ability}.value`,
				mode: MODES.ADD,
				value: String(g.amount)
			});
			what = `+${g.amount} ${abilityLabel(g.ability)}`;
		}
		const last = changes.at(-1);
		if (g.kind !== "ability" && changes.slice(0, -1).some((c) => c.key === last.key && String(c.value) === String(last.value))) {
			ui.notifications.warn(`${actor.name} already has ${what} from a grant.`);
			return null;
		}
		await eff.update({ changes });
	}
	const list = [...actor.getFlag("character-builder", "grants") ?? []];
	list.push({
		at: Date.now(),
		by: game.user.name,
		kind: g.kind,
		what,
		reason
	});
	await actor.setFlag(MODULE_ID, "grants", list);
	await log(actor, `GM granted ${what} (${reason}).`);
	ui.notifications.info(`Granted ${what} to ${actor.name}.`);
	return what;
}

// character-builder/scripts/monitor.mjs
init_util();
init_live();
init_convert();
const { ApplicationV2: ApplicationV2$2 } = foundry.applications.api;
var BuilderMonitor = class BuilderMonitor extends ApplicationV2$2 {
	static DEFAULT_OPTIONS = {
		id: "character-builder-monitor",
		classes: [
			"character-builder",
			"cui-app",
			"cb-monitor"
		],
		window: {
			title: "Builder Monitor",
			icon: "fa-solid fa-eye",
			resizable: true
		},
		position: {
			width: 1040,
			height: 760
		}
	};
	static instance = null;
	static open() {
		if (!game.user.isGM) return ui.notifications.warn("The Builder Monitor is for the GM.");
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
		return game.actors.filter((a) => a.type === "character" && (a.getFlag("character-builder", "draft") || playersOf(a).length)).sort((a, b) => (statusOf(a) === "submitted" ? -1 : 0) - (statusOf(b) === "submitted" ? -1 : 0) || a.name.localeCompare(b.name));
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
		if (m) m.scrollTop = top;
		if (!this.#bound) {
			this.#bound = true;
			content.addEventListener("click", (ev) => this.#onClick(ev));
			content.addEventListener("change", (ev) => {
				if (ev.target.dataset.act === "planned") {
					this.includePlanned = ev.target.checked;
					this.render();
				}
			});
		}
	}
	_onRender(context, options) {
		super._onRender?.(context, options);
		clearInterval(this.#timer);
		this.#timer = setInterval(() => {
			if (this.tab === "builds") this.render();
		}, 15e3);
	}
	_onClose(options) {
		clearInterval(this.#timer);
		BuilderMonitor.instance = null;
		super._onClose?.(options);
	}
	#builds() {
		const list = this.actors();
		if (!list.length) return `<p class="cb-empty">No character builds yet. Players start one with <strong>Create Character</strong> in the Actors tab.</p>`;
		const cards = list.map((a) => {
			const live = liveState.get(a.id);
			const status = statusOf(a);
			const players = playersOf(a).map((u) => u.name).join(", ") || "Unassigned";
			const online = playersOf(a).some((u) => u.active);
			const ago = live?.at ? Math.max(0, Math.round((Date.now() - live.at) / 1e3)) : null;
			const activity = live && !live.closed ? `<span class="cb-live"><i class="fa-solid fa-circle"></i> On <strong>${esc(live.tab)}</strong> · ${ago < 60 ? `${ago}s ago` : `${Math.round(ago / 60)}m ago`}</span>` : `<span class="cb-dimtext">${online ? "Online, builder closed" : "Offline"}</span>`;
			const classes = Object.values(a.classes ?? {}).map((c) => `${c.name} ${c.system.levels}`).join(" / ");
			const line = live?.line || [a.system.details.race?.name, classes].filter(Boolean).join(" · ") || "Not started";
			const open = live?.open ?? null;
			const grants = (a.getFlag("character-builder", "grants") ?? []).length;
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
	async #party() {
		const list = this.actors().filter((a) => playersOf(a).length);
		const members = [];
		for (const a of list) {
			if (statusOf(a) === "applied" || a.system.details.level) {
				members.push(profile(a));
				continue;
			}
			if (!this.includePlanned) continue;
			const draft = a.getFlag(MODULE_ID, "draft");
			const cached = this.#partyCache.get(a.id);
			if (cached?.draft === draft) {
				if (cached.profile) members.push(cached.profile);
				continue;
			}
			let prof = null;
			try {
				const b = new CharacterBuilder({
					actor: a,
					watch: true,
					id: `cb-headless-${a.id}`
				});
				const pa = await b.computeHeadless();
				if (pa?.system.details.level) {
					prof = profile(pa, { planned: true });
					prof.name = a.name;
				}
			} catch (err) {
				console.warn(err);
			}
			this.#partyCache.set(a.id, {
				draft,
				profile: prof
			});
			if (prof) members.push(prof);
		}
		if (!members.length) return `<p class="cb-empty">No party members with a class yet.</p>`;
		const cov = coverage(members);
		const chips = (rows, fmt = (r) => r.label) => rows.map((r) => `<span class="cb-chip ${r.have.length ? "" : "cb-gap"}" data-tooltip="${esc((r.have.map?.((h) => h.name ?? h) ?? []).join(", ") || "Nobody")}">${esc(fmt(r))}${r.have.length ? ` <b>${r.have.length}</b>` : ""}</span>`).join("");
		const skillTable = `<table class="cb-table cb-cov"><thead><tr><th>Skill</th>${members.map((m) => `<th>${esc(m.name)}${m.planned ? " <em>(draft)</em>" : ""}</th>`).join("")}</tr></thead><tbody>
      ${cov.skillRows.map((r) => `<tr class="${r.have.length ? "" : "cb-gap-row"}"><th>${esc(r.label)}</th>${members.map((m) => {
			const v = m.skills[r.key];
			return `<td>${v >= 2 ? `<i class="fa-solid fa-star" data-tooltip="Expertise"></i>` : v ? `<i class="fa-solid fa-circle-check"></i>` : ""}</td>`;
		}).join("")}</tr>`).join("")}</tbody></table>`;
		return `<label class="cb-check"><input type="checkbox" data-act="planned" ${this.includePlanned ? "checked" : ""}> Include builds in progress</label>
      ${cov.gaps.length ? `<section class="cb-section"><h3>Gaps</h3><ul class="cb-gaps">${cov.gaps.map((g) => `<li><i class="fa-solid fa-triangle-exclamation"></i> ${esc(g)}</li>`).join("")}</ul></section>` : `<p class="cb-status done cb-block">No gaps found.</p>`}
      <section class="cb-section"><h3>Roles</h3><div class="cb-chips">${chips(cov.roles)}</div></section>
      <section class="cb-section"><h3>Saving throws</h3><div class="cb-chips">${chips(cov.saves)}</div></section>
      <section class="cb-section"><h3>Damage types</h3><div class="cb-chips">${chips(cov.damage)}</div>
        <p class="cb-hint">Healing: ${members.filter((m) => m.healing).map((m) => esc(m.name)).join(", ") || "<strong>nobody</strong>"}</p></section>
      <section class="cb-section"><h3>Tools</h3><div class="cb-chips">${chips(cov.tools) || `<span class="cb-hint">None</span>`}</div></section>
      <section class="cb-section"><h3>Languages</h3><div class="cb-chips">${chips(cov.langs) || `<span class="cb-hint">None</span>`}</div></section>
      <section class="cb-section"><h3>Skills</h3>${skillTable}</section>
      ${cov.overlap.length ? `<section class="cb-section"><h3>Spells more than one caster knows</h3><div class="cb-chips">${cov.overlap.map((o) => `<span class="cb-chip" data-tooltip="${esc(o.have.join(", "))}">${esc(o.spell)} <b>${o.have.length}</b></span>`).join("")}</div></section>` : ""}`;
	}
	async #onClick(ev) {
		const el = ev.target.closest("[data-act]");
		if (!el) return;
		const actor = el.dataset.id ? game.actors.get(el.dataset.id) : null;
		switch (el.dataset.act) {
			case "tab":
				this.tab = el.dataset.tab;
				return this.render();
			case "watch": return CharacterBuilder.open(actor, liveState.get(actor.id)?.tab, { watch: true });
			case "sheet": return actor?.sheet.render(true);
			case "grant": {
				await grantDialog(actor);
				return this.render();
			}
			case "convert": {
				await convertCharacter(actor);
				return this.render();
			}
			case "convert-all": {
				const list = this.actors().filter(needsConversion);
				const done = [];
				const flagged = [];
				for (const a of list) {
					const r = await convertCharacter(a, { quiet: true }).catch((err) => ({
						ok: false,
						notes: [err.message]
					}));
					if (r.ok) done.push(a.name);
					if (r.notes.length) flagged.push(`${a.name}: ${r.notes.join(" ")}`);
				}
				if (done.length) ui.notifications.info(`Now using the Character Builder: ${done.join(", ")}.`);
				for (const f of flagged) ui.notifications.warn(f);
				return this.render();
			}
			case "session-zero": {
				const on = !game.settings.get(MODULE_ID, "sessionZero");
				await game.settings.set(MODULE_ID, "sessionZero", on);
				if (on) {
					game.socket.emit(SOCKET$1, { type: "session-zero" });
					ui.notifications.info("Session zero: every player's builder is opening.");
				}
				return this.render();
			}
		}
	}
};
Hooks.on(`${MODULE_ID}.live`, () => BuilderMonitor.instance?.rendered && BuilderMonitor.instance.render());
Hooks.on("updateActor", (actor, changes) => {
	if (changes.flags?.["character-builder"] && BuilderMonitor.instance?.rendered) BuilderMonitor.instance.render();
});
Hooks.on("createActor", () => BuilderMonitor.instance?.rendered && BuilderMonitor.instance.render());

// character-builder/scripts/resources.mjs
const pending = new Map();
/** Point each flagged activity at the actor's matching feature. Returns the number of activities changed. */
async function linkResources(actor) {
	if (!actor?.isOwner) return 0;
	const byIdent = new Map();
	for (const it of actor.items) {
		const id = it.system?.identifier;
		if (id && it.type === "feat") (byIdent.get(id) ?? byIdent.set(id, []).get(id)).push(it);
	}
	const pick = (idents, spender) => {
		const rules = spender.system.source?.rules;
		const score = (it) => (it._source.system?.uses?.max ? 2 : 0) + (rules && it.system.source?.rules === rules ? 4 : 0);
		for (const ident of idents) {
			const list = (byIdent.get(ident) ?? []).filter((it) => it.id !== spender.id);
			if (list.length) return list.sort((a, b) => score(b) - score(a))[0];
		}
		return null;
	};
	const updates = [];
	for (const it of actor.items) {
		const map = it.flags?.["content-porter"]?.consumeFrom;
		if (!map) continue;
		const patch = {};
		for (const [actId, idents] of Object.entries(map)) {
			const act = it.system.activities?.get?.(actId);
			if (!act) continue;
			const source = pick([].concat(idents), it);
			if (!source) continue;
			const targets = act.consumption.targets.map((t) => t.toObject?.() ?? { ...t });
			const ours = (t) => !t.target || !actor.items.has(t.target) || [].concat(idents).includes(actor.items.get(t.target)?.system?.identifier);
			const i = targets.findIndex((t) => t.type === "itemUses" && ours(t));
			if (i < 0 || targets[i].target === source.id) continue;
			targets[i].target = source.id;
			patch[`system.activities.${actId}.consumption.targets`] = targets;
		}
		if (Object.keys(patch).length) updates.push({
			_id: it.id,
			...patch
		});
	}
	if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
	return updates.length;
}
function schedule(actor) {
	if (!actor || actor.documentName !== "Actor") return;
	clearTimeout(pending.get(actor.uuid));
	pending.set(actor.uuid, setTimeout(() => {
		pending.delete(actor.uuid);
		linkResources(actor).catch((err) => console.warn("character-builder | linking class resources failed", err));
	}, 250));
}
function registerResourceHooks() {
	Hooks.on("createItem", (item, options, userId) => {
		if (userId === game.user.id) schedule(item.parent);
	});
}

// character-builder/scripts/rounding.mjs
function registerSpellRounding() {
	Hooks.on("dnd5e.computeSpellProgression", (progression, actor, cls, spellcasting, count) => {
		if (spellcasting?.progression !== "half") return;
		const rules = cls?.system?.source?.rules;
		if (!["2014", "2024"].includes(rules)) return;
		const levels = spellcasting.levels ?? 0;
		progression.spell += rules === "2024" ? Math.ceil(levels / 2) : Math.floor(levels / 2);
		if (count === 1 && progression.spell) progression.spell = Math.ceil(levels / 2);
		return false;
	});
}

// character-builder/scripts/prepare.mjs
init_util();
init_spells();
const { ApplicationV2: ApplicationV2$1 } = foundry.applications.api;
const ONE_SWAP_2024 = new Set(["paladin", "ranger"]);
function readDraft(actor) {
	const raw = actor.getFlag(MODULE_ID, "draft");
	if (typeof raw === "string") {
		try {
			return JSON.parse(raw);
		} catch {
			return null;
		}
	}
	return null;
}
/** The rule set a character uses: the builder draft's, else its first class's. */
function rulesOf$1(actor) {
	return readDraft(actor)?.rules ?? Object.values(actor.classes ?? {})[0]?.system?.source?.rules ?? "2024";
}
/** Casters on this actor that prepare after a long rest, with how they may change: "all" | "one" | "book". */
function dailyCasters(actor) {
	if (!actor || actor.type !== "character") return [];
	const rules = rulesOf$1(actor);
	return casters(actor, rules).filter((c) => swapRule(c)?.when === "rest" && c.maxLevel > 0).map((c) => ({
		...c,
		mode: c.spellbook != null ? "book" : rules === "2024" && ONE_SWAP_2024.has(c.identifier) ? "one" : "all"
	}));
}
/** A class's spells on the sheet: { prepared: uuid[], always: Item[], book: uuid[], items: Map<uuid, Item> }. */
function sheetSpells(actor, c) {
	const mine = classSpellItems(actor, c);
	const items = new Map(mine.map((i) => [i._stats?.compendiumSource ?? i.uuid, i]));
	const always = actor.items.filter((i) => i.type === "spell" && i.system.level > 0 && i.system.prepared === 2);
	return {
		items,
		always,
		prepared: mine.filter((i) => i.system.prepared === 1).map((i) => i._stats?.compendiumSource ?? i.uuid),
		book: mine.map((i) => i._stats?.compendiumSource ?? i.uuid)
	};
}
var PrepareWindow = class PrepareWindow extends ApplicationV2$1 {
	static DEFAULT_OPTIONS = {
		classes: [
			"character-builder",
			"cui-app",
			"cb-prepare-window"
		],
		window: {
			title: "Prepare Spells",
			icon: "fa-solid fa-book-open",
			resizable: true
		},
		position: {
			width: 760,
			height: 720
		}
	};
	static open(actor) {
		if (!dailyCasters(actor).length) return ui.notifications.info(`${actor.name} has no class that prepares spells after a long rest.`);
		const id = `cb-prepare-${actor.id}`;
		const open = foundry.applications.instances.get(id);
		if (open) return open.render({ force: true });
		return new PrepareWindow({
			id,
			actor
		}).render({ force: true });
	}
	constructor(options) {
		super(options);
		this.actor = options.actor;
		this.sel = {};
		this.start = {};
		this.level = {};
		this.search = {};
		this.#bound = false;
	}
	#bound;
	get title() {
		return `Prepare Spells: ${this.actor.name}`;
	}
	async _prepareContext() {
		this.idx = await spellIndex();
		this.list = dailyCasters(this.actor);
		for (const c of this.list) {
			if (this.sel[c.key]) continue;
			const s = sheetSpells(this.actor, c);
			this.sel[c.key] = new Set(s.prepared);
			this.start[c.key] = new Set(s.prepared);
		}
		return {};
	}
	async _renderHTML() {
		const blocks = this.list.map((c) => this.#block(c)).join("");
		const changed = this.list.some((c) => !sameSet(this.sel[c.key], this.start[c.key]));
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
		const byUuid = (u) => this.idx.find((x) => x.uuid === u) ?? (s.items.get(u) ? {
			uuid: u,
			name: s.items.get(u).name,
			level: s.items.get(u).system.level,
			img: s.items.get(u).img
		} : null);
		const removed = [...start].filter((u) => !sel.has(u));
		const added = [...sel].filter((u) => !start.has(u));
		const full = sel.size >= c.spells;
		const oneLocked = c.mode === "one" && removed.length >= 1;
		const canAdd = (u) => !full && (c.mode !== "one" || added.length < 1 + Math.max(0, c.spells - start.size));
		const canDrop = (u) => !(c.mode === "one" && start.has(u) && removed.length >= 1 && !removed.includes(u));
		const rule = c.mode === "one" ? "You can replace one prepared spell after each long rest." : c.mode === "book" ? "Prepare spells from your spellbook. Spells you don't prepare stay in the book." : "Prepare any spells from your class list, of levels you can cast.";
		const chosen = [...sel].map(byUuid).filter(Boolean).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
		const chips = chosen.map((sp) => `<button type="button" class="cb-chip cb-prep on" data-act="toggle" data-key="${c.key}" data-uuid="${sp.uuid}" ${canDrop(sp.uuid) ? "" : "disabled"}
        data-tooltip="Unprepare"><i class="fa-solid fa-circle-check"></i>${esc(sp.name)} <em>${sp.level}</em>${start.has(sp.uuid) ? "" : ` <span class="cb-tag">new</span>`}</button>`).join("");
		const always = s.always.map((i) => `<span class="cb-chip"><i class="fa-solid fa-lock"></i>${esc(i.name)} <em>${i.system.level}</em></span>`).join("");
		let pool;
		const lvl = this.level[c.key] ?? 1;
		const q = (this.search[c.key] ?? "").toLowerCase();
		if (c.mode === "book") {
			const draft = readDraft(this.actor);
			const book = new Set([...s.book, ...bookSpells(draft?.spells?.[c.key])]);
			pool = [...book].map(byUuid).filter(Boolean);
		} else pool = optionsFor(this.idx, c, lvl);
		pool = pool.filter((sp) => sp.level > 0 && sp.level <= c.maxLevel && (!q || sp.name.toLowerCase().includes(q))).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
		const alwaysNames = new Set(s.always.map((i) => i.name.toLowerCase()));
		const rows = pool.map((sp) => {
			const on = sel.has(sp.uuid);
			const isAlways = alwaysNames.has(sp.name.toLowerCase());
			const disabled = isAlways || (on ? !canDrop(sp.uuid) : !canAdd(sp.uuid));
			return `<div class="cb-option ${on ? "on" : ""}"><button type="button" class="cb-option-pick" data-act="toggle" data-key="${c.key}" data-uuid="${sp.uuid}" ${disabled ? "disabled" : ""}>
        <i class="fa-${on ? "solid fa-circle-check" : "regular fa-circle"}"></i><img src="${esc(sp.img ?? "")}" alt=""><strong>${esc(sp.name)}</strong>
        <span class="cb-spell-meta">${c.mode === "book" ? `Level ${sp.level}` : ""}${sp.concentration ? ` <span class="cb-tag">C</span>` : ""}${sp.ritual ? ` <span class="cb-tag">R</span>` : ""}${isAlways ? ` <span class="cb-dimtext">always prepared</span>` : ""}</span>
        <span class="cb-book">${esc(sp.book ?? "")}</span></button></div>`;
		}).join("");
		const pills = c.mode === "book" ? "" : `<div class="cb-pills">${Array.fromRange(c.maxLevel, 1).map((l) => `<button type="button" class="cb-pill ${lvl === l ? "on" : ""}" data-act="level" data-key="${c.key}" data-value="${l}">Level ${l}</button>`).join("")}</div>`;
		const summary = removed.length || added.length ? `<p class="cb-hint">${removed.length ? `Dropping ${removed.map((u) => esc(byUuid(u)?.name ?? "?")).join(", ")}. ` : ""}${added.length ? `Adding ${added.map((u) => esc(byUuid(u)?.name ?? "?")).join(", ")}.` : ""}</p>` : "";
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
		if (m) m.scrollTop = top;
		if (focus) {
			const el = content.querySelector(`input[data-act="search"][data-key="${focus}"]`);
			el?.focus();
			el?.setSelectionRange(el.value.length, el.value.length);
		}
		if (this.#bound) return;
		this.#bound = true;
		content.addEventListener("click", (ev) => this.#onClick(ev));
		content.addEventListener("input", (ev) => {
			const el = ev.target;
			if (el.dataset.act !== "search") return;
			this.search[el.dataset.key] = el.value;
			this.render();
		});
	}
	async #onClick(ev) {
		const el = ev.target.closest("[data-act]");
		if (!el || el.disabled) return;
		const { act, key } = el.dataset;
		if (act === "level") {
			this.level[key] = Number(el.dataset.value);
			return this.render();
		}
		if (act === "toggle") {
			const sel = this.sel[key];
			const u = el.dataset.uuid;
			sel.has(u) ? sel.delete(u) : sel.add(u);
			return this.render();
		}
		if (act === "reset") {
			for (const k of Object.keys(this.sel)) this.sel[k] = new Set(this.start[k]);
			return this.render();
		}
		if (act === "save") return this.#save();
	}
	async #save() {
		const a = this.actor;
		const draft = readDraft(a);
		const create = [];
		const del = [];
		const upd = [];
		const lines = [];
		for (const c of this.list) {
			const sel = this.sel[c.key];
			const start = this.start[c.key];
			if (sameSet(sel, start)) continue;
			const s = sheetSpells(a, c);
			const name = (u) => this.idx.find((x) => x.uuid === u)?.name ?? s.items.get(u)?.name ?? "a spell";
			const removed = [...start].filter((u) => !sel.has(u));
			const added = [...sel].filter((u) => !start.has(u));
			if (c.mode === "book") {
				for (const [u, item] of s.items) {
					const want = sel.has(u) ? 1 : 0;
					if (item.system.prepared !== 2 && item.system.prepared !== want) upd.push({
						_id: item.id,
						"system.prepared": want
					});
				}
				for (const u of added.filter((u) => !s.items.has(u))) create.push(await spellData(u, c, 1));
				if (draft) draft.spells = {
					...draft.spells ?? {},
					[c.key]: {
						...draft.spells?.[c.key] ?? {},
						prepared: [...sel]
					}
				};
			} else {
				for (const u of removed) {
					const it = s.items.get(u);
					if (!it || it.system.prepared === 2) continue;
					if (it.flags?.["character-builder"]?.managed) del.push(it.id);
					else upd.push({
						_id: it.id,
						"system.prepared": 0
					});
				}
				for (const u of added) {
					const it = s.items.get(u);
					if (it) upd.push({
						_id: it.id,
						"system.prepared": 1
					});
					else create.push(await spellData(u, c, 1));
				}
				if (draft) draft.spells = {
					...draft.spells ?? {},
					[c.key]: {
						...draft.spells?.[c.key] ?? {},
						spells: [...sel]
					}
				};
			}
			lines.push(`${c.name}: ${removed.length ? `dropped ${removed.map(name).join(", ")}` : ""}${removed.length && added.length ? "; " : ""}${added.length ? `prepared ${added.map(name).join(", ")}` : ""}`);
		}
		if (del.length) await a.deleteEmbeddedDocuments("Item", del);
		if (upd.length) await a.updateEmbeddedDocuments("Item", upd);
		const made = create.filter(Boolean);
		if (made.length) await a.createEmbeddedDocuments("Item", made);
		if (draft) await a.setFlag(MODULE_ID, "draft", JSON.stringify(draft));
		if (lines.length) {
			const log = a.getFlag("character-builder", "log") ?? [];
			await a.setFlag(MODULE_ID, "log", [...log, {
				at: Date.now(),
				by: game.user.name,
				text: `Prepared spells. ${lines.join(". ")}.`
			}].slice(-200));
			ui.notifications.info(`${a.name}: prepared spells updated.`);
		}
		for (const c of this.list) this.start[c.key] = new Set(this.sel[c.key]);
		return this.render();
	}
};
async function spellData(uuid, c, prepared) {
	const doc = await fromUuid(uuid);
	if (!doc) return null;
	const data = doc.toObject();
	delete data._id;
	data.system.method = c.method;
	data.system.prepared = prepared;
	data.system.sourceItem = `class:${c.identifier}`;
	data._stats = {
		...data._stats ?? {},
		compendiumSource: uuid
	};
	foundry.utils.setProperty(data, `flags.${MODULE_ID}.managed`, true);
	return data;
}
function sameSet(a, b) {
	if (a.size !== b.size) return false;
	for (const x of a) if (!b.has(x)) return false;
	return true;
}
/** Long rest: open Prepare Spells for the character's player (or the GM when no player owner is online). */
function registerPrepareHooks() {
	Hooks.on("dnd5e.restCompleted", (actor, result) => {
		if (!result?.longRest || !dailyCasters(actor).length) return;
		const players = game.users.filter((u) => u.active && !u.isGM && actor.testUserPermission(u, "OWNER"));
		const me = players.length ? players.includes(game.user) && (game.user.character?.id === actor.id || players[0] === game.user) : game.user === game.users.activeGM;
		if (me) PrepareWindow.open(actor);
	});
}

// character-builder/scripts/preparation.mjs
init_util();
init_spells();
const PREPARED_COL = /^(prepared-spells|spells-prepared|prepared)$/;
const KNOWN_COL = /^(spells-known|known)$/;
/** The prepared-limit formula for a class or subclass item (plain data or document), or null when it doesn't cast. */
function formulaFor(item) {
	const sys = item.system ?? {};
	const sc = sys.spellcasting ?? {};
	if (!sc.progression || sc.progression === "none") return null;
	const ident = sys.identifier || item.name?.slugify?.({ strict: true });
	let scales = (item.advancement?.byType?.ScaleValue ?? []).map((a) => a.identifier).filter(Boolean);
	if (!scales.length) {
		const raw = item._source?.system?.advancement ?? sys.advancement;
		const advs = Array.isArray(raw) ? raw : Object.values(raw ?? {});
		scales = advs.filter((a) => a?.type === "ScaleValue").map((a) => a.configuration?.identifier || (a.title ?? "").slugify?.({ strict: true })).filter(Boolean);
	}
	const col = scales.find((s) => PREPARED_COL.test(s)) ?? scales.find((s) => KNOWN_COL.test(s));
	if (col) return `@scale.${ident}.${col}`;
	if (item.type === "subclass") return null;
	if (sc.progression === "pact") return null;
	const ab = sc.ability || "int";
	const lv = `@classes.${ident}.levels`;
	if (sc.progression === "full") return `max(1, ${lv} + @abilities.${ab}.mod)`;
	if (sc.progression === "half") return `min(${lv} - 1, 1) * max(1, floor(${lv} / 2) + @abilities.${ab}.mod)`;
	if (sc.progression === "artificer") return `max(1, floor(${lv} / 2) + @abilities.${ab}.mod)`;
	if (sc.progression === "third") return `max(1, floor(${lv} / 3) + @abilities.${ab}.mod)`;
	return null;
}
/** A character's cantrip with no method (granted by a feature or feat) or not prepared: the fix to apply, or null. */
function cantripFix(data, parent) {
	if (data.type !== "spell" || parent?.type !== "character") return null;
	const s = data.system ?? {};
	if ((s.level ?? 0) !== 0) return null;
	const method = s.method || "spell";
	if (!CONFIG.DND5E.spellcasting[method]?.prepares) return null;
	if (s.method && s.prepared) return null;
	return {
		"system.method": method,
		"system.prepared": s.prepared || 1
	};
}
/** dnd5e's own SRD 2014 half-caster formula (half level + mod) allows spells at level 1, where a 2014 Paladin or
*  Ranger has none: such formulas are replaced with formulaFor()'s. */
const LEGACY_HALF = /^@abilities\.\w+\.mod \+ floor\(@classes\.[\w-]+\.levels \/ 2\)$/;
function needsFormula(item) {
	const sc = item.system?.spellcasting;
	if (!["class", "subclass"].includes(item.type) || !sc?.progression || sc.progression === "none") return false;
	const f = sc.preparation?.formula ?? "";
	if (!f) return true;
	return sc.progression === "half" && item.system?.source?.rules === "2014" && LEGACY_HALF.test(f.trim());
}
/** A known caster's spell picked through a class feature (2014 Magical Secrets) is one of its spells known, so it is
*  prepared; one picked through its subclass (Additional Magical Secrets, an Aberrant Mind's psionic spells) doesn't
*  count against spells known, so it is always prepared. Daily preparers and spellbooks are left alone. */
function knownCasterFix(data, actor) {
	if (data.type !== "spell" || actor?.type !== "character") return null;
	const s = data.system ?? {};
	if (!(s.level > 0) || s.prepared || !["spell", "pact"].includes(s.method || "spell")) return null;
	const [kind, ident] = String(s.sourceItem ?? "").split(":");
	if (!["class", "subclass"].includes(kind) || !ident) return null;
	const cls = kind === "class" ? actor.classes?.[ident] : Object.values(actor.classes ?? {}).find((c) => c.subclass?.identifier === ident);
	if (!cls) return null;
	const sub = cls.subclass;
	const viaSub = !(cls.system.spellcasting?.progression && cls.system.spellcasting.progression !== "none") && sub;
	const rule = swapRule({
		rules: cls.system.source?.rules === "2024" ? "2024" : "2014",
		identifier: cls.identifier,
		lists: viaSub ? [
			cls.identifier,
			sub.identifier,
			...sub.flags?.["content-porter"]?.expandedClasses ?? []
		] : [cls.identifier],
		cantrips: 0
	});
	if (rule?.when !== "level") return null;
	return { "system.prepared": kind === "class" ? 1 : 2 };
}
function registerPreparationHooks() {
	Hooks.on("preCreateItem", (item, data) => {
		if (needsFormula(item)) {
			const f = formulaFor(item);
			if (f) item.updateSource({ "system.spellcasting.preparation.formula": f });
		}
		const cf = cantripFix(item, item.parent);
		if (cf) item.updateSource(cf);
		const kf = knownCasterFix(item, item.parent);
		if (kf) item.updateSource(kf);
	});
}
/** One-time repair (GM): blank formulas on compendium/world/actor class items, and unprepared cantrips on characters. */
async function repairPreparation() {
	if (game.user !== game.users.activeGM) return;
	const report = {
		packs: 0,
		world: 0,
		actorClasses: 0,
		cantrips: 0,
		overPrepared: 0,
		defense: 0
	};
	const fix = (docs) => docs.filter(needsFormula).map((d) => ({
		d,
		f: formulaFor(d)
	})).filter((x) => x.f).map((x) => ({
		_id: x.d.id,
		"system.spellcasting.preparation.formula": x.f
	}));
	for (const pk of game.packs.filter((p) => p.documentName === "Item" && (p.metadata.packageType === "world" || p.metadata.packageName === "owned-books"))) {
		const idx = await pk.getIndex({ fields: ["system.spellcasting.progression", "system.spellcasting.preparation.formula"] });
		const ids = idx.filter((e) => ["class", "subclass"].includes(e.type) && e.system?.spellcasting?.progression && e.system.spellcasting.progression !== "none" && !e.system.spellcasting.preparation?.formula).map((e) => e._id);
		if (!ids.length) continue;
		const docs = await pk.getDocuments({ _id__in: ids });
		const upd = fix(docs);
		if (!upd.length) continue;
		const wasLocked = pk.locked;
		if (wasLocked) await pk.configure({ locked: false });
		await Item.updateDocuments(upd, { pack: pk.collection });
		if (wasLocked) await pk.configure({ locked: true });
		report.packs += upd.length;
	}
	const wu = fix(game.items.contents);
	if (wu.length) {
		await Item.updateDocuments(wu);
		report.world += wu.length;
	}
	for (const a of game.actors.filter((a) => a.type === "character")) {
		const upd = fix(a.items.contents);
		report.actorClasses += upd.length;
		const cantrips = a.items.map((i) => ({
			i,
			f: cantripFix(i, a)
		})).filter((x) => x.f).map((x) => ({
			_id: x.i.id,
			...x.f
		}));
		report.cantrips += cantrips.length;
		const all = [...upd, ...cantrips];
		if (all.length) await a.updateEmbeddedDocuments("Item", all);
		report.defense = (report.defense ?? 0) + await fixDefense(a);
		const over = overPrepared(a);
		if (over.length) {
			await a.updateEmbeddedDocuments("Item", over);
			report.overPrepared += over.filter((u) => u["system.prepared"] === 0).length;
		}
	}
	if (Object.values(report).some(Boolean)) console.log(`${MODULE_ID} | preparation repair`, report);
	return report;
}
function overPrepared(actor) {
	let draft = null;
	try {
		draft = JSON.parse(actor.getFlag("character-builder", "draft") ?? "null");
	} catch {
		draft = null;
	}
	if (!draft) return [];
	const out = [];
	for (const c of casters(actor, draft.rules)) {
		if (c.spellbook == null) continue;
		const mine = classSpellItems(actor, c);
		if (mine.filter((i) => i.system.prepared === 1).length <= c.spells) continue;
		const picks = draft.spells?.[c.key] ?? {};
		const book = [...new Set([...bookSpells(picks), ...mine.map((i) => i._stats?.compendiumSource)])];
		const keep = preparedFor({
			spells: book,
			prepared: picks.prepared
		}, c);
		for (const i of mine) {
			const want = keep.has(i._stats?.compendiumSource) ? 1 : 0;
			if (i.system.prepared !== want) out.push({
				_id: i.id,
				"system.prepared": want
			});
		}
	}
	return out;
}
/** Defense (fighting style): +1 AC only while wearing armor. Copies imported before the fix gave a flat +1. */
const DEFENSE_IDS = new Set(["PHB24.feat.defense", "PHB14.option.defense"]);
const ARMOR_ONLY = "+1 * min(1, max(0, @attributes.ac.armor - 10))";
async function fixDefense(actor) {
	let n = 0;
	for (const item of actor.items) {
		if (!DEFENSE_IDS.has(item.flags?.["content-porter"]?.id)) continue;
		const upd = item.effects.filter((e) => e.changes.some((c) => c.key === "system.attributes.ac.bonus" && c.value.trim() === "+1")).map((e) => ({
			_id: e.id,
			changes: e.changes.map((c) => c.key === "system.attributes.ac.bonus" && c.value.trim() === "+1" ? {
				...c,
				value: ARMOR_ONLY
			} : c)
		}));
		if (upd.length) {
			await item.updateEmbeddedDocuments("ActiveEffect", upd);
			n += upd.length;
		}
	}
	return n;
}

// character-builder/scripts/browser-rules.mjs
init_util();
let advancingActor = null;
/** The character the browser was opened for: an open advancement window's actor, else the topmost open character
*  sheet (by the time the browser lists results it is itself the active window, so the sheet below it is the one used). */
function actorForBrowser(browser) {
	if (advancingActor) return advancingActor;
	let best = null;
	let z = -Infinity;
	for (const app of foundry.applications.instances.values()) {
		if (app === browser || !app.rendered) continue;
		const a = app.document ?? app.actor;
		if (a?.documentName !== "Actor" || a.type !== "character") continue;
		const zi = app.position?.zIndex ?? 0;
		if (zi > z) {
			z = zi;
			best = a;
		}
	}
	return best;
}
function rulesOf(actor) {
	try {
		const d = JSON.parse(actor.getFlag("character-builder", "draft") ?? "null");
		if (d?.rules) return d.rules;
	} catch {}
	return Object.values(actor.classes ?? {})[0]?.system?.source?.rules ?? (dnd5e.settings.rulesVersion === "legacy" ? "2014" : "2024");
}
function registerBrowserRules() {
	Hooks.on("renderAdvancementManager", (app) => {
		if (app.actor?.type === "character") advancingActor = app.actor;
	});
	Hooks.on("closeAdvancementManager", () => {
		advancingActor = null;
	});
	Hooks.once("ready", () => {
		const CB = dnd5e.applications?.CompendiumBrowser;
		if (!CB?.prototype?._prepareResultsContext) return console.warn(`${MODULE_ID} | Compendium Browser not found; rule-set filter off`);
		let activeRules = null;
		const fetch = CB.fetch;
		CB.fetch = function(...args) {
			const rules = activeRules;
			const res = fetch.apply(this, args);
			if (!rules) return res;
			const other = rules === "2024" ? "2014" : "2024";
			const cross = game.settings.get("character-builder", "crossRules") ?? {};
			const keep = (d) => d.system?.source?.rules !== other || !!cross[d.type];
			return Promise.resolve(res).then((list) => Array.isArray(list) ? list.filter(keep) : list);
		};
		const original = CB.prototype._prepareResultsContext;
		CB.prototype._prepareResultsContext = async function(context, options) {
			if (this._cbRules === undefined) {
				const actor = actorForBrowser(this);
				this._cbRules = actor ? rulesOf(actor) : null;
			}
			activeRules = this._cbRules;
			try {
				const out = await original.call(this, context, options);
				if (this._cbRules) out.hint = [this.options.hint, `Showing ${this._cbRules} content for this character.`].filter(Boolean).join(" ");
				return out;
			} finally {
				activeRules = null;
			}
		};
	});
}

// character-builder/scripts/progression.mjs
init_util();
const { ApplicationV2 } = foundry.applications.api;
/** dnd5e's standard curve, captured before any change. */
const STANDARD = [
	0,
	300,
	900,
	2700,
	6500,
	14e3,
	23e3,
	34e3,
	48e3,
	64e3,
	85e3,
	1e5,
	12e4,
	14e4,
	165e3,
	195e3,
	225e3,
	265e3,
	305e3,
	355e3
];
const levelCap = () => setting$1("levelCap") || 20;
/** The world's curve, 20 totals (index 0 = level 1). Levels past a custom curve's end keep the standard steps. */
function xpCurve() {
	const saved = (setting$1("xpCurve") ?? []).map(Number);
	if (!saved.length || saved.some((n) => !Number.isFinite(n))) return [...STANDARD];
	const out = saved.slice(0, 20);
	out[0] = 0;
	for (let i = out.length; i < 20; i++) out[i] = out[i - 1] + (STANDARD[i] - STANDARD[i - 1]);
	return out;
}
const isStandard = (curve) => curve.every((n, i) => n === STANDARD[i]);
function applyCurve() {
	CONFIG.DND5E.CHARACTER_EXP_LEVELS = xpCurve();
	for (const a of game.actors ?? []) if (a.type === "character") {
		a.reset();
		a.sheet?.rendered && a.sheet.render();
	}
}
function registerProgression() {
	Hooks.once("init", () => {
		game.settings.register(MODULE_ID, "xpCurve", {
			scope: "world",
			config: false,
			type: Array,
			default: [],
			onChange: applyCurve
		});
		game.settings.registerMenu(MODULE_ID, "progression", {
			name: "Level cap and XP",
			label: "Level cap and XP",
			icon: "fa-solid fa-stairs",
			hint: "The highest level characters can reach, and how much XP each level takes.",
			type: ProgressionWindow,
			restricted: true
		});
		CONFIG.DND5E.CHARACTER_EXP_LEVELS = xpCurve();
		const proto = CONFIG.Actor.dataModels?.character?.prototype;
		const orig = proto?.prepareDerivedData;
		if (orig) proto.prepareDerivedData = function(...args) {
			const r = orig.apply(this, args);
			const xp = this.details?.xp;
			if (xp && (this.details.level ?? 0) >= levelCap()) {
				xp.max = Infinity;
				xp.pct = 100;
			}
			return r;
		};
	});
	Hooks.once("ready", () => {
		CONFIG.DND5E.CHARACTER_EXP_LEVELS = xpCurve();
		if (levelCap() < 20 || !isStandard(xpCurve())) {
			for (const a of game.actors) if (a.type === "character") a.reset();
		}
	});
	const over = (actor, add) => !game.user.isGM && actor?.type === "character" && (actor.system.details.level ?? 0) + add > levelCap();
	Hooks.on("preCreateItem", (item, data) => {
		if (item.type !== "class" || !over(item.parent, item.system.levels ?? 1)) return;
		ui.notifications.warn(`Level ${levelCap()} is the campaign's cap.`);
		return false;
	});
	Hooks.on("preUpdateItem", (item, changes) => {
		const lv = changes.system?.levels;
		if (item.type !== "class" || lv == null || !over(item.parent, lv - (item.system.levels ?? 0))) return;
		ui.notifications.warn(`Level ${levelCap()} is the campaign's cap.`);
		return false;
	});
}
var ProgressionWindow = class ProgressionWindow extends ApplicationV2 {
	static DEFAULT_OPTIONS = {
		id: "character-builder-progression",
		classes: [
			"character-builder",
			"cui-app",
			"cb-progression"
		],
		window: {
			title: "Level Cap and XP",
			icon: "fa-solid fa-stairs",
			resizable: true
		},
		position: {
			width: 560,
			height: 720
		}
	};
	static open() {
		return new ProgressionWindow().render({ force: true });
	}
	/** Unsaved edits: { cap, curve }. */
	draft = null;
	#bound = false;
	#state() {
		this.draft ??= {
			cap: levelCap(),
			curve: xpCurve(),
			scale: .5
		};
		return this.draft;
	}
	async _renderHTML() {
		const { cap, curve, scale } = this.#state();
		const gm = game.user.isGM;
		const mode = setting$1("levelUpTrigger") ?? "xp";
		const errs = this.#errors();
		const rows = Array.fromRange(cap, 1).map((l) => {
			const total = curve[l - 1];
			const step = l > 1 ? total - curve[l - 2] : 0;
			const std = STANDARD[l - 1];
			return `<tr class="${l === cap ? "cb-cap-row" : ""}"><td>${l}${l === cap ? ` <span class="cb-dimtext">cap</span>` : ""}</td>
        <td>${l === 1 ? "0" : `<input type="number" min="0" step="1" data-lv="${l}" value="${total}" ${gm ? "" : "disabled"}>`}</td>
        <td class="cb-dimtext">${l === 1 ? "" : `+${step.toLocaleString()}`}</td>
        <td class="cb-dimtext">${std.toLocaleString()}</td></tr>`;
		}).join("");
		const note = mode === "xp" ? "Characters level up when they reach the XP below." : `Level-up is set to ${mode === "gm" ? "GM grants a level" : "Anytime"} (Module Settings → Level up when), so XP doesn't gate leveling, but the sheet's XP bar still uses this curve.`;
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
		for (let l = 2; l <= cap; l++) if (!(curve[l - 1] > curve[l - 2])) out.push(`Level ${l} must need more XP than level ${l - 1}.`);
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
		if (m) m.scrollTop = top;
		if (this.#bound || !game.user.isGM) return;
		this.#bound = true;
		content.addEventListener("change", (ev) => this.#onChange(ev));
		content.addEventListener("click", (ev) => this.#onClick(ev));
	}
	#onChange(ev) {
		const el = ev.target;
		const d = this.#state();
		const n = Number(el.value);
		if (el.dataset.lv) d.curve[Number(el.dataset.lv) - 1] = Math.max(0, Math.round(n) || 0);
		else if (el.dataset.field === "cap") d.cap = Math.clamp(Math.round(n) || 1, 1, 20);
		else if (el.dataset.field === "scale") {
			d.scale = n > 0 ? n : d.scale;
			return;
		}
		this.render();
	}
	async #onClick(ev) {
		const act = ev.target.closest("[data-act]")?.dataset.act;
		if (!act) return;
		const d = this.#state();
		const round = (n) => n < 1e3 ? Math.round(n / 25) * 25 : Math.round(n / 100) * 100;
		if (act === "standard") d.curve = [...STANDARD];
		else if (act === "scale") d.curve = STANDARD.map((n) => round(n * d.scale));
		else if (act === "stretch") {
			const span = Math.max(1, d.cap - 1);
			d.curve = Array.fromRange(20, 1).map((L) => {
				const x = Math.min(L - 1, span) * 19 / span;
				const i = Math.floor(x);
				const f = x - i;
				const v = i >= 19 ? STANDARD[19] : STANDARD[i] + f * (STANDARD[i + 1] - STANDARD[i]);
				return L > d.cap ? null : round(v);
			});
			for (let i = d.cap; i < 20; i++) d.curve[i] = d.curve[i - 1] + (STANDARD[19] - STANDARD[18]);
		} else if (act === "revert") this.draft = null;
		else if (act === "save") {
			if (this.#errors().length) return;
			if (d.cap !== levelCap()) await game.settings.set(MODULE_ID, "levelCap", d.cap);
			await game.settings.set(MODULE_ID, "xpCurve", isStandard(d.curve) ? [] : d.curve);
			ui.notifications.info(`Level cap ${d.cap}; XP curve ${isStandard(d.curve) ? "standard" : "custom"}.`);
			this.draft = null;
		}
		this.render();
	}
};

// character-builder/scripts/packs.mjs
const FLAG = "content-porter";
async function unpack(container) {
	const actor = container.parent;
	const contents = container.flags?.[FLAG]?.packContents;
	if (!actor || !contents?.length || container.type !== "container") return;
	if (actor.items.some((i) => i.system?.container === container.id)) return;
	const data = [];
	for (const c of contents) {
		const doc = await fromUuid(c.uuid);
		if (!doc) continue;
		const d = doc.toObject();
		delete d._id;
		d.system.container = container.id;
		d.system.quantity = c.quantity ?? 1;
		foundry.utils.setProperty(d, "_stats.compendiumSource", c.uuid);
		data.push(d);
	}
	if (data.length) await actor.createEmbeddedDocuments("Item", data, { cbUnpacked: true });
}
function registerPackHooks() {
	Hooks.on("createItem", (item, options, userId) => {
		if (userId !== game.user.id || options.cbUnpacked) return;
		unpack(item).catch((err) => console.warn("character-builder | unpacking", item.name, err));
	});
}

// character-builder/scripts/main.mjs
init_questions();
init_util();
init_levelup();
init_convert();
init_builder();
init_abilities();
init_live();
init_books();
init_spells();
init_origins();
registerResourceHooks();
registerSpellRounding();
registerPrepareHooks();
registerPreparationHooks();
registerBrowserRules();
registerProgression();
registerPackHooks();
const SOCKET = `module.${MODULE_ID}`;
const { SetField, StringField, NumberField } = foundry.data.fields;
if (!globalThis.__cuiFrameHook) {
	globalThis.__cuiFrameHook = true;
	Hooks.on("renderApplicationV2", (app, element) => {
		const el = element instanceof HTMLElement ? element : app.element;
		if (!el?.classList?.contains("cui-app")) return;
		el.querySelector(":scope > .window-content")?.classList.add("cui", "cui-window");
	});
}
Hooks.once("init", () => {
	const S = (key, data) => game.settings.register(MODULE_ID, key, {
		scope: "world",
		config: true,
		...data
	});
	S("allowedRules", {
		name: "Allowed rule sets",
		hint: "Which rules players can build with. Each character uses one.",
		type: String,
		choices: {
			both: "2014 and 2024",
			2024: "2024 only",
			2014: "2014 only"
		},
		default: "both"
	});
	S("abilityMethods", {
		name: "Ability score methods",
		hint: "Which methods players can use on the Abilities tab.",
		type: new SetField(new StringField({ choices: Object.fromEntries(Object.entries(METHODS).map(([k, m]) => [k, m.label])) })),
		default: [
			"pointbuy",
			"array",
			"roll",
			"grid"
		]
	});
	S("hpMethod", {
		name: "Hit points after level 1",
		type: String,
		choices: {
			choice: "Player's choice",
			avg: "Fixed (average)",
			max: "Maximum",
			roll: "Rolled in chat",
			rollhalf: "Rolled in chat, at least half the die"
		},
		default: "choice"
	});
	S("flexibleAsi", {
		name: "Flexible ability increases",
		hint: "Background (2024) and species (2014) ability increases can go to any abilities, keeping the same +2/+1 or +1/+1/+1 pattern.",
		type: Boolean,
		default: false
	});
	S("swapOriginSpells", {
		name: "Swappable origin spells",
		hint: "Spells granted by a species, lineage or background (e.g. an elf's cantrip) can be swapped for another spell of the same level from the same class lists.",
		type: Boolean,
		default: false
	});
	S("customBackground", {
		name: "Custom backgrounds",
		hint: "Players can build their own background: name it, pick any skills, tool, ability increases and (2024) origin feat.",
		type: Boolean,
		default: false,
		onChange: () => {
			for (const app of foundry.applications.instances.values()) if (app instanceof CharacterBuilder) app.reloadContent?.();
		}
	});
	S("customSpecies", {
		name: "Custom species",
		hint: "Players can build their own species: name it, pick its size, darkvision or a skill, and a feat (2024: an origin feat), plus +2 to an ability in 2014.",
		type: Boolean,
		default: false,
		onChange: () => {
			for (const app of foundry.applications.instances.values()) if (app instanceof CharacterBuilder) app.reloadContent?.();
		}
	});
	S("levelUpTrigger", {
		name: "Level up when",
		hint: "XP: when the character has enough XP. GM grant: when the GM grants a level from the builder. Anytime: whenever the player wants. GM grants: right-click a character → Grant a Level, or Grant Levels in the Actors tab for the whole party.",
		type: String,
		choices: {
			xp: "Enough XP",
			gm: "GM grants a level",
			anytime: "Anytime"
		},
		default: "gm"
	});
	S("retraining", {
		name: "Retraining",
		hint: "Players can change an earlier choice (a feat, ability increase, subclass, fighting style, invocation, skill, or spell) on the Retrain tab. The GM can always retrain. A snapshot is saved before each change.",
		type: String,
		choices: {
			off: "Off (GM only)",
			levelup: "One change each time they level up",
			anytime: "Anytime"
		},
		default: "off",
		onChange: () => {
			for (const app of foundry.applications.instances.values()) if (app instanceof CharacterBuilder) app.render();
		}
	});
	S("allowMulticlass", {
		name: "Allow multiclassing",
		hint: "Players can add a second class. Ability requirements are enforced.",
		type: Boolean,
		default: true
	});
	S("startLevel", {
		name: "Starting level",
		hint: "The level new builds start at.",
		type: new NumberField({
			min: 1,
			max: 20,
			integer: true
		}),
		default: 1
	});
	game.settings.register(MODULE_ID, "levelCap", {
		scope: "world",
		config: false,
		type: new NumberField({
			min: 1,
			max: 20,
			integer: true
		}),
		default: 20,
		onChange: () => {
			for (const a of game.actors) if (a.type === "character") {
				a.reset();
				a.sheet?.rendered && a.sheet.render();
			}
		}
	});
	S("requireApproval", {
		name: "GM approves builds",
		hint: "Players submit their finished build; the GM approves it (or sends it back with notes) before it goes on the sheet.",
		type: Boolean,
		default: false
	});
	game.settings.register(MODULE_ID, "allowedSpecies", {
		scope: "world",
		config: false,
		type: String,
		default: ""
	});
	game.settings.register(MODULE_ID, "excludedSpecies", {
		scope: "world",
		config: false,
		type: Array,
		default: [],
		onChange: () => {
			for (const app of foundry.applications.instances.values()) if (app instanceof CharacterBuilder) app.reloadContent?.();
		}
	});
	game.settings.registerMenu(MODULE_ID, "species", {
		name: "Playable species",
		label: "Species",
		icon: "fa-solid fa-person",
		hint: "Every species in the active books: untick the ones players can't choose.",
		type: SpeciesWindow,
		restricted: true
	});
	S("questionSets", {
		name: "Questions for players",
		hint: "Built-in question sets shown on the Description tab while players build. All optional; answered ones go into the biography.",
		type: new SetField(new StringField({ choices: Object.fromEntries(Object.entries(QUESTION_SETS).map(([k, v]) => [k, v.label])) })),
		default: ["general"]
	});
	S("questionnaire", {
		name: "Your own questions",
		hint: "Added after the sets above, separated by | (e.g. Where were you born? | Who do you owe a debt?).",
		type: String,
		default: ""
	});
	game.settings.register(MODULE_ID, "sessionZero", {
		scope: "world",
		config: false,
		type: Boolean,
		default: false
	});
	const refresh = () => {
		refreshContent();
		clearSpells();
		for (const app of foundry.applications.instances.values()) if (app instanceof CharacterBuilder) app.reloadContent?.();
	};
	game.settings.register(MODULE_ID, "disabledPacks", {
		scope: "world",
		config: false,
		type: Array,
		default: [],
		onChange: refresh
	});
	game.settings.register(MODULE_ID, "crossRules", {
		scope: "world",
		config: false,
		type: Object,
		default: {},
		onChange: refresh
	});
	game.settings.registerMenu(MODULE_ID, "books", {
		name: "Books & Sources",
		label: "Choose books",
		icon: "fa-solid fa-book",
		hint: "Which books the builder offers, and whether 2014 and 2024 content may mix.",
		type: BooksWindow,
		restricted: true
	});
	game.settings.register(MODULE_ID, "sourceOrder", {
		scope: "world",
		config: false,
		type: Array,
		default: []
	});
});
Hooks.once("ready", () => {
	game.modules.get(MODULE_ID).api = {
		open: (actor, tab) => CharacterBuilder.open(actor, tab),
		watch: (actor) => CharacterBuilder.open(actor, null, { watch: true }),
		monitor: () => BuilderMonitor.open(),
		grant: (actor) => grantDialog(actor),
		grantLevels,
		grantPartyLevels: () => grantPartyDialog(),
		takeBackLevel,
		convertCharacter,
		books: () => BooksWindow.open(),
		createCharacter,
		refreshContent,
		linkResources,
		prepare: (actor) => PrepareWindow.open(actor),
		dailyCasters,
		repairPreparation,
		progression: () => ProgressionWindow.open()
	};
	game.socket.on(SOCKET, onSocket);
	migrateAllowedSpecies().catch((err) => console.error(`${MODULE_ID} | species migration`, err));
	if (game.user === game.users.activeGM) ensureCustomOrigins().catch((err) => console.error(`${MODULE_ID} | custom origins`, err));
	repairPreparation().catch((err) => console.error(`${MODULE_ID} | preparation repair`, err));
	if (!game.user.isGM && game.settings.get("character-builder", "sessionZero")) openOwnBuilder();
});
async function createCharacter() {
	const name = `${game.user.name}'s Hero`;
	if (game.user.can("ACTOR_CREATE")) {
		const actor = await Actor.create({
			name,
			type: "character",
			img: "icons/svg/mystery-man.svg",
			ownership: {
				default: 0,
				[game.user.id]: 3
			},
			flags: { [MODULE_ID]: { draft: JSON.stringify(emptyDraft({ name })) } }
		});
		return CharacterBuilder.open(actor, "home");
	}
	if (!game.users.activeGM) return ui.notifications.warn("A GM needs to be online to create a character for you.");
	ui.notifications.info("Asking the GM to create your character…");
	game.socket.emit(SOCKET, {
		type: "create",
		userId: game.user.id,
		name
	});
}
/** Session zero: open this player's build in progress, or start a new one. Characters already in play
*  (applied, or made on the sheet) are never opened here: a blank builder over them would rebuild them. */
function openOwnBuilder() {
	if (game.user.isGM) return;
	const building = (a) => a?.type === "character" && a.isOwner && [
		"draft",
		"submitted",
		"returned",
		"approved"
	].includes(statusOf(a));
	const mine = building(game.user.character) ? game.user.character : game.actors.find(building);
	if (mine) return CharacterBuilder.open(mine);
	if (game.actors.some((a) => a.type === "character" && a.isOwner)) {
		return ui.notifications.info("Session zero is on. Use Create Character in the Actors tab to start a new character.");
	}
	return createCharacter();
}
async function onSocket(msg) {
	if (receive(msg)) return;
	if (msg.type === "session-zero") return openOwnBuilder();
	if (msg.type === "create" && game.user === game.users.activeGM) {
		const actor = await Actor.create({
			name: msg.name,
			type: "character",
			img: "icons/svg/mystery-man.svg",
			ownership: {
				default: 0,
				[msg.userId]: 3
			},
			flags: { [MODULE_ID]: { draft: JSON.stringify(emptyDraft({ name: msg.name })) } }
		});
		game.socket.emit(SOCKET, {
			type: "created",
			userId: msg.userId,
			actorId: actor.id
		});
	}
	if (msg.type === "created" && msg.userId === game.user.id) {
		for (let i = 0; i < 20; i++) {
			const actor = game.actors.get(msg.actorId);
			if (actor?.isOwner) return CharacterBuilder.open(actor, "home");
			await new Promise((r) => setTimeout(r, 150));
		}
	}
}
Hooks.on("renderActorDirectory", (app, html) => {
	const root = html instanceof HTMLElement ? html : html[0];
	if (!root || root.querySelector(".cb-create")) return;
	const btn = document.createElement("button");
	btn.type = "button";
	btn.className = "cb-create";
	btn.innerHTML = `<i class="fa-solid fa-hat-wizard"></i> Create Character`;
	btn.addEventListener("click", () => createCharacter());
	const actions = root.querySelector(".header-actions") ?? root.querySelector("header");
	actions?.append(btn);
	if (game.user.isGM) {
		const mon = document.createElement("button");
		mon.type = "button";
		mon.className = "cb-create cb-monitor-btn";
		mon.innerHTML = `<i class="fa-solid fa-eye"></i> Builder Monitor`;
		mon.addEventListener("click", () => BuilderMonitor.open());
		actions?.append(mon);
		if (gmGrants()) {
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
	if (actor?.type !== "character" || !actor.isOwner) return;
	const header = app.window?.header ?? app.element?.querySelector(".window-header");
	if (!header || header.querySelector(".cb-sheet-btn")) return;
	const btn = document.createElement("button");
	btn.type = "button";
	btn.className = "header-control icon fa-solid fa-hat-wizard cb-sheet-btn";
	btn.dataset.tooltip = "Character Builder";
	btn.setAttribute("aria-label", "Character Builder");
	btn.addEventListener("click", (ev) => {
		ev.preventDefault();
		ev.stopPropagation();
		CharacterBuilder.open(actor);
	});
	const close = header.querySelector("[data-action=\"close\"]");
	header.insertBefore(btn, close ?? null);
	if (dailyCasters(actor).length && !header.querySelector(".cb-prep-btn")) {
		const prep = document.createElement("button");
		prep.type = "button";
		prep.className = "header-control icon fa-solid fa-book-open cb-prep-btn";
		prep.dataset.tooltip = "Prepare Spells";
		prep.setAttribute("aria-label", "Prepare Spells");
		prep.addEventListener("click", (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			PrepareWindow.open(actor);
		});
		header.insertBefore(prep, btn);
	}
}
Hooks.on("renderCharacterActorSheet", addSheetButton);
Hooks.on("renderActorSheetV2", addSheetButton);
Hooks.on("getActorContextOptions", (app, options) => {
	options.push({
		name: "Character Builder",
		icon: "<i class=\"fa-solid fa-hat-wizard\"></i>",
		condition: (li) => {
			const a = game.actors.get(li.dataset.entryId ?? li.dataset.documentId);
			return a?.type === "character" && a.isOwner;
		},
		callback: (li) => CharacterBuilder.open(game.actors.get(li.dataset.entryId ?? li.dataset.documentId))
	});
	options.push({
		name: "Watch Build",
		icon: "<i class=\"fa-solid fa-eye\"></i>",
		condition: (li) => game.user.isGM && game.actors.get(li.dataset.entryId ?? li.dataset.documentId)?.type === "character",
		callback: (li) => CharacterBuilder.open(game.actors.get(li.dataset.entryId ?? li.dataset.documentId), null, { watch: true })
	});
	options.push({
		name: "Convert to Character Builder",
		icon: "<i class=\"fa-solid fa-right-to-bracket\"></i>",
		condition: (li) => {
			const a = game.actors.get(li.dataset.entryId ?? li.dataset.documentId);
			return needsConversion(a) && (game.user.isGM || a.isOwner);
		},
		callback: (li) => convertCharacter(game.actors.get(li.dataset.entryId ?? li.dataset.documentId))
	});
	options.push({
		name: "Grant a Level",
		icon: "<i class=\"fa-solid fa-arrow-up-right-dots\"></i>",
		condition: (li) => {
			const a = game.actors.get(li.dataset.entryId ?? li.dataset.documentId);
			return game.user.isGM && gmGrants() && a?.type === "character";
		},
		callback: (li) => grantLevels([game.actors.get(li.dataset.entryId ?? li.dataset.documentId)])
	});
	options.push({
		name: "Take Back a Level",
		icon: "<i class=\"fa-solid fa-arrow-turn-down\"></i>",
		condition: (li) => {
			const a = game.actors.get(li.dataset.entryId ?? li.dataset.documentId);
			return game.user.isGM && gmGrants() && a?.type === "character" && a.getFlag("character-builder", "levelGrants") > 0;
		},
		callback: (li) => takeBackLevel(game.actors.get(li.dataset.entryId ?? li.dataset.documentId))
	});
	options.push({
		name: "Grant (GM)",
		icon: "<i class=\"fa-solid fa-gift\"></i>",
		condition: (li) => game.user.isGM && game.actors.get(li.dataset.entryId ?? li.dataset.documentId)?.type === "character",
		callback: (li) => grantDialog(game.actors.get(li.dataset.entryId ?? li.dataset.documentId))
	});
});
const gmGrants = () => (setting$1("levelUpTrigger") ?? "xp") === "gm";
/** Player characters: characters a player owns. */
const partyCharacters = () => game.actors.filter((a) => a.type === "character" && game.users.some((u) => !u.isGM && a.testUserPermission(u, "OWNER")));
/** GM: grant levels to several characters at once (all player characters ticked by default). */
async function grantPartyDialog() {
	if (!game.user.isGM) return;
	const chars = partyCharacters();
	if (!chars.length) return ui.notifications.warn("No characters owned by a player yet.");
	const rows = chars.map((a) => {
		const room = grantRoom(a);
		const waiting = a.getFlag("character-builder", "levelGrants") ?? 0;
		const note = [
			`level ${a.system.details.level ?? 0}`,
			waiting ? `${waiting} waiting` : "",
			room ? "" : "at cap"
		].filter(Boolean).join(", ");
		return `<label class="cb-check"><input type="checkbox" name="actor" value="${a.id}" ${room ? "checked" : "disabled"}>
      <img src="${esc(a.img)}" width="24" height="24" style="vertical-align:middle;border:none"> ${esc(a.name)} <em>(${note})</em></label>`;
	}).join("");
	const content = `<div class="cb-grant">${rows}
    <label class="cb-field"><span>Levels</span><input type="number" name="count" min="1" max="19" step="1" value="1"></label></div>`;
	const result = await foundry.applications.api.DialogV2.prompt({
		classes: ["cui-app", "cui-dialog"],
		window: {
			title: "Grant Levels",
			icon: "fa-solid fa-arrow-up-right-dots"
		},
		content,
		ok: {
			label: "Grant",
			icon: "fa-solid fa-arrow-up-right-dots",
			callback: (event, button) => ({
				ids: [...button.form.querySelectorAll("[name=\"actor\"]:checked")].map((i) => i.value),
				count: Math.max(1, Number(button.form.elements.count.value) || 1)
			})
		},
		rejectClose: false
	});
	if (!result?.ids?.length) return;
	await grantLevels(result.ids.map((id) => game.actors.get(id)).filter(Boolean), result.count);
}
Hooks.on("renderChatMessageHTML", (message, html) => {
	for (const btn of html.querySelectorAll(".cb-open-levelup")) {
		const actor = game.actors.get(btn.dataset.actorId);
		if (!actor?.isOwner) {
			btn.remove();
			continue;
		}
		btn.addEventListener("click", (ev) => {
			ev.preventDefault();
			CharacterBuilder.open(actor, "levelup");
		});
	}
});

export { esc };
/* Stylesheet safety net (added to each bundle by Bundle-Modules.mjs from shared-ui/style-check.js; edit it there).
   The bundle carries a copy of the module's CSS. Foundry loads stylesheets with @import, and one that doesn't arrive is
   skipped silently; its copy is then put in, in the same cascade layer. The copy goes again if the real one turns up. */
((ID, CSS) => {
  const importRule = (file) => {
    const path = `modules/${ID}/${file}`;
    for ( const sheet of document.styleSheets ) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      for ( const rule of rules ) if ( rule instanceof CSSImportRule && rule.href.split(/[?#]/)[0].endsWith(path) ) return rule;
    }
    return null;
  };
  const arrived = (rule) => { try { return !!rule?.styleSheet?.cssRules.length; } catch { return false; } };
  const check = () => {
    for ( const [file, css] of Object.entries(CSS) ) {
      const id = `${ID}-copy-${file.split("/").pop().replace(/\W/g, "-")}`;
      const copy = document.getElementById(id);
      const rule = importRule(file);
      if ( arrived(rule) ) { copy?.remove(); continue; }
      if ( copy ) continue;
      const layer = rule ? rule.layerName : "modules";
      const el = document.createElement("style");
      el.id = id;
      el.textContent = layer ? `@layer ${layer} {\n${css}\n}` : css;
      document.head.append(el);
      console.warn(`${ID} | ${file} didn't arrive; using the copy in the bundle`);
    }
  };
  Hooks.once("setup", check);
  if ( document.readyState === "complete" ) check();
  else window.addEventListener("load", check, { once: true });
})("character-builder", {"styles/ui-kit.css":"/* ===================================================================================================================\n   Campaign UI kit (shared design system, \"Shared Design System - Design.md\", step 2).\n\n   THE SOURCE IS WoW/shared-ui/ui-kit.css. Install-Modules.ps1 copies it into every module that lists\n   \"styles/ui-kit.css\" in its module.json; don't edit the copies.\n\n   Tokens: Custom Sheets writes each player's look as --ui-* on :root. Without it, the campaign dark look below.\n   Put class \"cui\" on a window's content (or any container) and use the .cui-* components inside it.\n   Everything reads well in light and dark looks.\n   =================================================================================================================== */\n\n.cui {\n  --cui-bg: var(--ui-bg, #120e0a);\n  --cui-card: var(--ui-card, #1c1610);\n  --cui-header: var(--ui-header, #2a2117);\n  --cui-input: var(--ui-input, #0c0906);\n  --cui-text: var(--ui-text, #eadfc8);\n  --cui-muted: var(--ui-muted, #a99b82);\n  --cui-accent: var(--ui-accent, #c9a45c);\n  --cui-accent-text: var(--ui-accent-text, #1a1206);\n  --cui-border: var(--ui-border, #4a3c28);\n  --cui-line: var(--ui-line, rgba(234, 223, 200, 0.13));\n  --cui-good: var(--ui-good, #79b066);\n  --cui-bad: var(--ui-bad, #e0645a);\n  --cui-warn: var(--ui-warn, #e0a35a);\n  --cui-font: var(--ui-font-body, \"Signika\", sans-serif);\n  --cui-font-title: var(--ui-font-title, \"Palatino Linotype\", \"Book Antiqua\", Palatino, Georgia, serif);\n  --cui-radius: var(--ui-radius, 8px);\n  --cui-space: var(--ui-space, 1);\n  --cui-shadow: var(--ui-shadow, 0 6px 20px rgb(0 0 0 / .45));\n  --cui-texture: var(--ui-texture, linear-gradient(transparent, transparent));\n  --cui-gap: calc(8px * var(--cui-space));\n  --cui-soft: color-mix(in srgb, var(--cui-text) 7%, transparent);\n  --cui-softer: color-mix(in srgb, var(--cui-text) 4%, transparent);\n  color: var(--cui-text);\n  font-family: var(--cui-font);\n  font-size: calc(14px * var(--ui-scale, 1));\n  line-height: 1.4;\n}\n\n/* The window around it: give the app's .window-content the class \"cui cui-window\". */\n.cui.cui-window, .cui-window .window-content { background: var(--cui-texture), var(--cui-bg); }\n.application:has(> .window-content.cui) > .window-header, .application.cui-app > .window-header { background: var(--cui-header); color: var(--cui-text); border-bottom: 1px solid var(--cui-line); }\n\n/* Text */\n.cui h1, .cui h2, .cui h3, .cui h4, .cui .cui-title { font-family: var(--cui-font-title); color: var(--cui-text); border: 0; margin: 0; padding: 0; font-weight: 700; }\n.cui h2 { font-size: calc(1.35em * var(--ui-title-scale, 1)); }\n.cui h3 { font-size: calc(1.12em * var(--ui-title-scale, 1)); }\n.cui h4 { font-size: 0.82em; text-transform: uppercase; letter-spacing: .05em; color: var(--cui-muted); font-family: var(--cui-font); }\n.cui .cui-sub, .cui .cui-muted { color: var(--cui-muted); font-size: 0.9em; }\n.cui .cui-good { color: var(--cui-good); }\n.cui .cui-bad { color: var(--cui-bad); }\n.cui .cui-warn { color: var(--cui-warn); }\n.cui a.cui-link { color: var(--cui-accent); text-decoration: underline dotted; cursor: pointer; }\n.cui p { margin: 0; }\n.cui dd, .cui dt, .cui li, .cui td, .cui th, .cui label { color: inherit; }\n\n/* Layout helpers */\n.cui .cui-stack { display: flex; flex-direction: column; gap: var(--cui-gap); }\n.cui .cui-row { display: flex; align-items: center; gap: var(--cui-gap); flex-wrap: wrap; }\n.cui .cui-grow { flex: 1 1 auto; min-width: 0; }\n.cui .cui-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: var(--cui-gap); }\n.cui .cui-scroll { overflow: auto; min-height: 0; }\n.cui .cui-divider { height: 1px; background: var(--cui-line); border: 0; margin: 2px 0; }\n\n/* Tabs */\n.cui .cui-tabs { display: flex; gap: 2px; border-bottom: 1px solid var(--cui-border); flex-wrap: wrap; }\n.cui .cui-tab { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: var(--cui-radius) var(--cui-radius) 0 0; cursor: pointer;\n  color: var(--cui-muted); font-family: var(--cui-font-title); background: transparent; border: 0; }\n.cui .cui-tab:hover { color: var(--cui-text); background: var(--cui-softer); }\n.cui .cui-tab.active { color: var(--cui-text); background: var(--cui-card); box-shadow: inset 0 -3px 0 var(--cui-accent); }\n\n/* Cards */\n.cui .cui-card { display: flex; flex-direction: column; gap: var(--cui-gap); padding: calc(10px * var(--cui-space)) calc(12px * var(--cui-space));\n  border-radius: calc(var(--cui-radius) + 4px); background: var(--cui-card); border: 1px solid var(--cui-line); }\n.cui .cui-card.raised { box-shadow: var(--cui-shadow); }\n.cui .cui-card.accent { border-color: var(--cui-accent); }\n.cui .cui-card-head { display: flex; align-items: center; gap: 10px; margin: calc(-10px * var(--cui-space)) calc(-12px * var(--cui-space)) 0; padding: 8px 12px;\n  background: var(--cui-header); border-radius: calc(var(--cui-radius) + 4px) calc(var(--cui-radius) + 4px) 0 0; border-bottom: 1px solid var(--cui-line); }\n.cui .cui-card-head > .cui-grow { display: flex; flex-direction: column; }\n.cui .cui-icon { flex: 0 0 auto; width: 38px; height: 38px; border-radius: var(--cui-radius); display: grid; place-items: center; font-size: 18px;\n  color: var(--cui-accent); background: color-mix(in srgb, var(--cui-accent) 14%, transparent); border: 1px solid color-mix(in srgb, var(--cui-accent) 40%, transparent); }\n.cui .cui-icon img { width: 100%; height: 100%; object-fit: cover; border: 0; border-radius: inherit; }\n\n/* Stat tiles */\n.cui .cui-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: var(--cui-gap); }\n.cui .cui-stat { padding: 8px 10px; border-radius: var(--cui-radius); background: var(--cui-soft); }\n.cui .cui-stat > span { display: block; font-size: 0.8em; color: var(--cui-muted); }\n.cui .cui-stat > b { display: block; font-size: 1.35em; font-family: var(--cui-font-title); }\n\n/* Buttons */\n.cui .cui-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: auto; min-height: 30px; padding: 0 12px; margin: 0;\n  border-radius: var(--cui-radius); border: 1px solid var(--cui-border); background: var(--cui-card); color: var(--cui-text);\n  font: inherit; font-weight: 600; font-size: 0.92em; line-height: 1; cursor: pointer; white-space: nowrap; text-transform: none; letter-spacing: normal; box-shadow: none; }\n.cui .cui-btn:hover { border-color: var(--cui-accent); background: color-mix(in srgb, var(--cui-accent) 10%, var(--cui-card)); }\n.cui .cui-btn:focus-visible { outline: 2px solid var(--cui-accent); outline-offset: 1px; }\n.cui .cui-btn.primary { background: var(--cui-accent); border-color: var(--cui-accent); color: var(--cui-accent-text); }\n.cui .cui-btn.primary:hover { filter: brightness(1.08); }\n.cui .cui-btn.danger:hover { border-color: var(--cui-bad); color: var(--cui-bad); background: color-mix(in srgb, var(--cui-bad) 10%, var(--cui-card)); }\n.cui .cui-btn.ghost { background: transparent; border-color: transparent; color: var(--cui-muted); }\n.cui .cui-btn.ghost:hover { color: var(--cui-text); background: var(--cui-soft); }\n.cui .cui-btn.big { min-height: 38px; font-size: 1em; padding: 0 16px; }\n.cui .cui-btn.small { min-height: 24px; padding: 0 8px; font-size: 0.82em; }\n.cui .cui-btn.wide { width: 100%; }\n.cui .cui-btn.icon { width: 30px; padding: 0; }\n.cui .cui-btn:disabled, .cui .cui-btn[aria-disabled=true] { opacity: .45; cursor: default; filter: none; }\n\n/* Pills, tags, chips */\n.cui .cui-pill { display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px; border-radius: 99px; font-size: 0.8em; font-weight: 600;\n  background: var(--cui-soft); color: var(--cui-text); border: 1px solid var(--cui-line); white-space: nowrap; }\n.cui .cui-pill.accent { background: color-mix(in srgb, var(--cui-accent) 18%, transparent); border-color: color-mix(in srgb, var(--cui-accent) 50%, transparent); }\n.cui .cui-pill.good { background: color-mix(in srgb, var(--cui-good) 16%, transparent); border-color: color-mix(in srgb, var(--cui-good) 50%, transparent); color: var(--cui-good); }\n.cui .cui-pill.bad { background: color-mix(in srgb, var(--cui-bad) 14%, transparent); border-color: color-mix(in srgb, var(--cui-bad) 50%, transparent); color: var(--cui-bad); }\n.cui .cui-pill.warn { background: color-mix(in srgb, var(--cui-warn) 14%, transparent); border-color: color-mix(in srgb, var(--cui-warn) 50%, transparent); color: var(--cui-warn); }\n.cui .cui-chips { display: flex; flex-wrap: wrap; gap: 4px; }\n.cui .cui-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 99px; cursor: pointer; font-size: 0.88em;\n  border: 1px solid var(--cui-line); color: var(--cui-muted); background: transparent; }\n.cui .cui-chip:hover { color: var(--cui-text); }\n.cui .cui-chip.on { color: var(--cui-text); border-color: var(--cui-accent); background: color-mix(in srgb, var(--cui-accent) 14%, transparent); }\n\n/* Fields */\n.cui input[type=text], .cui input[type=number], .cui input[type=search], .cui input:not([type]), .cui select, .cui textarea {\n  background: var(--cui-input); color: var(--cui-text); border: 1px solid var(--cui-border); border-radius: calc(var(--cui-radius) - 2px); font: inherit; }\n.cui input:focus, .cui select:focus, .cui textarea:focus { outline: none; border-color: var(--cui-accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--cui-accent) 25%, transparent); }\n.cui input[type=checkbox], .cui input[type=radio], .cui input[type=range] { accent-color: var(--cui-accent); }\n.cui .cui-field { display: flex; flex-direction: column; gap: 3px; font-size: 0.9em; color: var(--cui-muted); }\n.cui .cui-field > input, .cui .cui-field > select, .cui .cui-field > textarea { color: var(--cui-text); }\n.cui .cui-form { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: var(--cui-gap); }\n.cui .cui-form .wide { grid-column: 1 / -1; }\n.cui .cui-check { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; color: var(--cui-text); }\n\n/* Progress bars */\n.cui .cui-bar { position: relative; height: 8px; border-radius: 99px; background: var(--cui-soft); overflow: hidden; }\n.cui .cui-bar > i { display: block; height: 100%; border-radius: inherit; background: var(--cui-accent); }\n.cui .cui-bar.good > i { background: var(--cui-good); }\n.cui .cui-bar.bad > i { background: var(--cui-bad); }\n.cui .cui-bar.tall { height: 16px; }\n.cui .cui-bar.tall > span { position: absolute; inset: 0; display: grid; place-items: center; font-size: 11px; font-weight: 700; color: var(--cui-text); }\n\n/* Lists and rows */\n.cui .cui-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }\n.cui .cui-item { display: flex; align-items: center; gap: var(--cui-gap); padding: 6px 10px; border-radius: var(--cui-radius); background: var(--cui-card); border: 1px solid var(--cui-line); }\n.cui .cui-item.selectable { cursor: pointer; }\n.cui .cui-item.selectable:hover { border-color: var(--cui-border); }\n.cui .cui-item.on { border-color: var(--cui-accent); background: color-mix(in srgb, var(--cui-accent) 12%, var(--cui-card)); }\n.cui .cui-item > img { width: 30px; height: 30px; border: 0; border-radius: 6px; }\n\n/* Have / need rows */\n.cui .cui-need { display: flex; align-items: center; gap: 8px; padding: 5px 9px; border-radius: var(--cui-radius); background: var(--cui-soft); }\n.cui .cui-need > span { flex: 1; }\n.cui .cui-need.ok > b, .cui .cui-need.ok > .fa-check { color: var(--cui-good); }\n.cui .cui-need.no > b, .cui .cui-need.no > .fa-xmark { color: var(--cui-bad); }\n\n/* Key / value facts */\n.cui .cui-facts { display: grid; grid-template-columns: auto 1fr; gap: 3px 12px; margin: 0; font-size: 0.92em; }\n.cui .cui-facts dt { color: var(--cui-muted); }\n.cui .cui-facts dd { margin: 0; }\n\n/* Tables */\n.cui table.cui-table { width: 100%; border-collapse: collapse; background: transparent; border: 0; }\n.cui table.cui-table thead, .cui table.cui-table tbody, .cui table.cui-table tr { background: transparent; border: 0; text-shadow: none; }\n.cui table.cui-table th { text-align: left; font-size: 0.8em; text-transform: uppercase; letter-spacing: .04em; color: var(--cui-muted); background: transparent; border-bottom: 1px solid var(--cui-border); padding: 4px 8px; }\n.cui table.cui-table td { padding: 5px 8px; border-bottom: 1px solid var(--cui-line); }\n.cui table.cui-table tr:nth-child(even) td { background: var(--cui-softer); }\n\n/* Empty states and notices */\n.cui .cui-empty { display: flex; gap: 14px; align-items: flex-start; padding: 16px; border-radius: calc(var(--cui-radius) + 4px); border: 1px dashed var(--cui-border); background: var(--cui-softer); }\n.cui .cui-empty > i { font-size: 24px; color: var(--cui-accent); }\n.cui .cui-empty h3 { margin-bottom: 4px; }\n.cui .cui-empty p { color: var(--cui-muted); }\n.cui .cui-notice { display: flex; gap: 8px; align-items: flex-start; padding: 8px 12px; border-radius: var(--cui-radius); border-left: 4px solid var(--cui-accent); background: var(--cui-soft); }\n.cui .cui-notice.warn { border-left-color: var(--cui-warn); }\n.cui .cui-notice.bad { border-left-color: var(--cui-bad); }\n.cui .cui-notice.good { border-left-color: var(--cui-good); }\n\n/* Toolbars and footers */\n.cui .cui-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 6px 0; }\n.cui .cui-toolbar > input[type=search] { flex: 1 1 160px; }\n.cui .cui-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding-top: 8px; border-top: 1px solid var(--cui-line); }\n.cui .cui-foot > .cui-grow { color: var(--cui-warn); }\n\n/* Folding sections */\n.cui details.cui-fold { border-radius: var(--cui-radius); background: var(--cui-card); border: 1px solid var(--cui-line); }\n.cui details.cui-fold > summary { cursor: pointer; padding: 7px 12px; font-family: var(--cui-font-title); color: var(--cui-text); }\n.cui details.cui-fold > summary > i { color: var(--cui-accent); width: 1.2em; }\n.cui details.cui-fold > .cui-fold-body { padding: 4px 12px 10px; display: flex; flex-direction: column; gap: 6px; }\n\n/* Dialogs: give a DialogV2 the classes \"cui-app cui-dialog\" (and the kit root on its content, see \"cui-window\" above)\n   and its form fields and footer buttons follow the kit. */\n.cui-dialog .window-content.cui { padding: calc(12px * var(--cui-space)); gap: var(--cui-gap); }\n.cui-dialog .cui .form-group > label, .cui-dialog .cui .hint { color: var(--cui-muted); }\n.cui-dialog .cui fieldset { border: 1px solid var(--cui-line); border-radius: var(--cui-radius); }\n.cui-dialog .cui fieldset > legend { color: var(--cui-muted); }\n.cui-dialog .cui .form-footer { gap: 8px; }\n.cui-dialog .cui .form-footer button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 32px; padding: 0 14px;\n  border-radius: var(--cui-radius); border: 1px solid var(--cui-border); background: var(--cui-card); color: var(--cui-text);\n  font: inherit; font-weight: 600; text-transform: none; letter-spacing: normal; box-shadow: none; cursor: pointer; }\n.cui-dialog .cui .form-footer button:hover { border-color: var(--cui-accent); background: color-mix(in srgb, var(--cui-accent) 10%, var(--cui-card)); }\n.cui-dialog .cui .form-footer button[autofocus], .cui-dialog .cui .form-footer button.default, .cui-dialog .cui .form-footer button[data-action=\"ok\"], .cui-dialog .cui .form-footer button[data-action=\"yes\"] {\n  background: var(--cui-accent); border-color: var(--cui-accent); color: var(--cui-accent-text); }\n","styles/builder.css":"/* Character Builder — one window, DDB-style. Scoped to .character-builder. */\n\n/* 0.2.0 shared design system: --cb-* read the player's look (the --ui-* tokens; this module's own cool dark and red\n   are the fallback). The Builder's second colour (gold) is now the theme's accent, so it has one highlight like the\n   other modules. Buttons are the kit's (cui-btn); the rest are the Builder's own pieces on these colours. */\n.character-builder {\n  --cb-bg: var(--ui-bg, #14161b);\n  --cb-panel: color-mix(in srgb, var(--ui-card, #1c1f26) 55%, var(--ui-bg, #14161b));\n  --cb-card: var(--ui-card, #232731);\n  --cb-card-hi: color-mix(in srgb, var(--ui-text, #e9e6df) 7%, var(--ui-card, #232731));\n  --cb-line: var(--ui-border, #343a47);\n  --cb-text: var(--ui-text, #e9e6df);\n  --cb-dim: var(--ui-muted, #a19c92);\n  --cb-accent: var(--ui-accent, #c53131);\n  --cb-accent-hi: color-mix(in srgb, var(--ui-accent, #c53131) 85%, #fff);\n  --cb-accent-text: var(--ui-accent-text, #fff);\n  --cb-gold: var(--ui-accent, #d6a84a);\n  --cb-gold-text: color-mix(in srgb, var(--ui-accent, #d6a84a) 60%, var(--ui-text, #e9e6df));\n  --cb-ok: var(--ui-good, #4caf7a);\n  --cb-todo: var(--ui-warn, #e0703c);\n  --cb-soft: color-mix(in srgb, var(--ui-text, #e9e6df) 6%, transparent);\n  --cb-radius: var(--ui-radius, 8px);\n  color: var(--cb-text);\n}\n.character-builder .window-content { padding: 0; background: var(--cb-bg); overflow: hidden; }\n/* Foundry gives every button a fixed height; the builder's buttons size to their content. */\n.character-builder .cb-root button { height: auto; min-height: 0; line-height: 1.25; }\n\n.cb-root {\n  display: grid;\n  grid-template-columns: 196px 1fr;\n  grid-template-rows: auto 1fr;\n  grid-template-areas: \"summary summary\" \"tabs main\";\n  height: 100%;\n  font-family: var(--font-primary, \"Signika\"), sans-serif;\n}\n\n/* ---------- summary strip ---------- */\n.cb-summary {\n  grid-area: summary;\n  position: relative;\n  display: flex; align-items: center; gap: 18px;\n  padding: 14px 20px;\n  background: linear-gradient(100deg, color-mix(in srgb, var(--cb-accent) 22%, var(--cb-bg)) 0%, color-mix(in srgb, var(--cb-accent) 8%, var(--cb-bg)) 40%, var(--cb-bg) 100%);\n  border-bottom: 2px solid var(--cb-accent);\n}\n.cb-portrait { width: 72px; height: 72px; border-radius: 50%; object-fit: cover; border: 2px solid var(--cb-gold); background: #000; flex: none; }\n.cb-ident { min-width: 0; flex: 1 1 auto; }\n.cb-ident h2 { margin: 0; border: none; font-size: 1.6em; font-weight: 700; color: var(--cb-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.cb-subline { color: var(--cb-gold-text); font-size: 0.95em; margin-top: 2px; }\n.cb-rules { color: var(--cb-dim); font-size: 0.8em; margin-top: 4px; }\n.cb-stats, .cb-abils { display: flex; gap: 6px; flex: none; }\n.cb-stat, .cb-abil {\n  display: flex; flex-direction: column; align-items: center; justify-content: center;\n  min-width: 54px; padding: 6px 8px; border-radius: var(--cb-radius);\n  background: var(--cb-soft); border: 1px solid var(--cb-line); transition: background 0.4s, border-color 0.4s;\n}\n.cb-stat span, .cb-abil span { font-size: 0.68em; letter-spacing: 0.08em; color: var(--cb-dim); text-transform: uppercase; }\n.cb-stat strong, .cb-abil strong { font-size: 1.25em; color: var(--cb-text); line-height: 1.2; }\n.cb-abil em { font-style: normal; font-size: 0.72em; color: var(--cb-dim); }\n.cb-flash { animation: cb-flash 1.2s ease-out; }\n@keyframes cb-flash { 0% { background: color-mix(in srgb, var(--cb-gold) 55%, transparent); border-color: var(--cb-gold); } 100% { background: var(--cb-soft); } }\n.cb-spinner { position: absolute; top: 10px; right: 12px; color: var(--cb-gold-text); opacity: 0; transition: opacity 0.2s; }\n.cb-summary.cb-busy .cb-spinner { opacity: 1; }\n\n/* ---------- tabs ---------- */\n.cb-tabs {\n  grid-area: tabs;\n  display: flex; flex-direction: column; gap: 2px;\n  padding: 12px 8px; background: var(--cb-panel); border-right: 1px solid var(--cb-line); overflow-y: auto;\n}\n.cb-tab {\n  display: flex; align-items: center; gap: 10px; width: 100%;\n  padding: 11px 12px; border: none; border-radius: var(--cb-radius);\n  background: transparent; color: var(--cb-dim); font-size: 1em; text-align: left; cursor: pointer;\n}\n.cb-tab i { width: 18px; text-align: center; }\n.cb-tab span { flex: 1; }\n.cb-tab:hover { background: var(--cb-card); color: var(--cb-text); }\n.cb-tab.active { background: var(--cb-accent); color: var(--cb-accent-text); box-shadow: 0 2px 8px color-mix(in srgb, var(--cb-accent) 35%, transparent); }\n.cb-badge {\n  display: inline-flex; align-items: center; justify-content: center;\n  min-width: 20px; height: 20px; padding: 0 6px; border-radius: 10px;\n  background: var(--cb-accent); color: var(--cb-accent-text); font-size: 0.75em; font-weight: 700;\n}\n.cb-tab.active .cb-badge { background: var(--cb-accent-text); color: var(--cb-accent); }\n\n/* ---------- main ---------- */\n.cb-main { grid-area: main; overflow-y: auto; padding: 18px 24px 40px; }\n.cb-section { margin-bottom: 20px; }\n.cb-section > h3 {\n  display: flex; align-items: center; gap: 10px;\n  margin: 0 0 10px; padding-bottom: 6px; border-bottom: 1px solid var(--cb-line);\n  font-size: 1.15em; color: var(--cb-text); font-weight: 600;\n}\n.cb-lead { font-size: 1.02em; line-height: 1.5; color: var(--cb-text); }\n.cb-hint { color: var(--cb-dim); font-size: 0.88em; margin: 4px 0 10px; }\n.cb-empty { color: var(--cb-dim); font-style: italic; }\n.cb-error, .cb-warn { padding: 8px 12px; border-radius: var(--cb-radius); margin-bottom: 10px; }\n.cb-error { background: color-mix(in srgb, var(--cb-accent) 18%, transparent); border: 1px solid var(--cb-accent); }\n.cb-warn { background: color-mix(in srgb, var(--cb-todo) 15%, transparent); border: 1px solid var(--cb-todo); }\n\n/* Buttons are the kit's (cui-btn); cb-btn keeps the Builder's sizes and variants. */\n.character-builder .cui-btn.cb-btn { min-height: 34px; padding: 0 14px; gap: 8px; font-size: 0.95em; font-weight: 600; }\n.character-builder .cui-btn.cb-primary { background: var(--cui-accent); border-color: var(--cui-accent); color: var(--cui-accent-text); }\n.character-builder .cui-btn.cb-primary:hover:not(:disabled) { filter: brightness(1.08); }\n.character-builder .cui-btn.cb-ghost { background: transparent; }\n.character-builder .cui-btn.cb-big { min-height: 42px; padding: 0 22px; font-size: 1.05em; }\n.character-builder .cui-btn:disabled { opacity: 0.45; cursor: not-allowed; }\n.cb-link { background: none; border: none; padding: 0; color: var(--cb-gold-text); cursor: pointer; text-decoration: underline; width: auto; font-size: inherit; }\n.cb-mini { width: 26px; height: 26px; padding: 0; border-radius: 50%; border: 1px solid var(--cb-line); background: var(--cb-card); color: var(--cb-text); cursor: pointer; flex: none; line-height: 1; }\n.cb-mini:hover:not(:disabled) { border-color: var(--cb-gold); }\n.cb-mini:disabled { opacity: 0.3; }\n.cb-pills { display: flex; flex-wrap: wrap; gap: 8px; }\n.cb-pill { width: auto; padding: 7px 14px; border-radius: 18px; border: 1px solid var(--cb-line); background: var(--cb-card); color: var(--cb-text); cursor: pointer; }\n.cb-pill.on { background: var(--cb-accent); border-color: var(--cb-accent); color: var(--cb-accent-text); }\n.cb-pill:disabled { opacity: 0.4; }\n\n/* ---------- cards ---------- */\n.cb-search { position: relative; margin-bottom: 12px; max-width: 360px; }\n.cb-search i { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--cb-dim); }\n.cb-search input { width: 100%; padding: 8px 10px 8px 32px; background: var(--cb-card); border: 1px solid var(--cb-line); border-radius: var(--cb-radius); color: var(--cb-text); height: auto; }\n.cb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 12px; }\n.cb-grid.cb-grid-2 { grid-template-columns: repeat(2, 1fr); }\n.cb-card, .cb-choice-card {\n  display: flex; gap: 12px; align-items: flex-start; width: 100%; height: 100%;\n  padding: 12px; border-radius: var(--cb-radius); border: 1px solid var(--cb-line);\n  background: var(--cb-card); color: var(--cb-text); text-align: left; cursor: pointer; transition: border-color 0.15s, transform 0.15s;\n}\n.cb-card:hover, .cb-choice-card:hover:not(:disabled) { border-color: var(--cb-gold); transform: translateY(-1px); }\n.cb-card.picked, .cb-choice-card.picked { border-color: var(--cb-accent); box-shadow: inset 0 0 0 1px var(--cb-accent); }\n.cb-choice-card { flex-direction: column; gap: 4px; }\n.cb-choice-card strong { font-size: 1.1em; }\n.cb-choice-card span { color: var(--cb-dim); font-size: 0.88em; line-height: 1.4; }\n.cb-choice-card:disabled { opacity: 0.4; cursor: not-allowed; }\n.cb-card img { width: 52px; height: 52px; border-radius: 6px; object-fit: cover; flex: none; border: 1px solid var(--cb-line); background: #000; }\n.cb-card-body { min-width: 0; flex: 1; }\n.cb-card-head { display: flex; align-items: baseline; gap: 8px; justify-content: space-between; }\n.cb-card-head strong, .cb-card-head h3 { color: var(--cb-text); margin: 0; border: none; }\n.cb-card-head h3 { font-size: 1.5em; }\n.cb-card p { margin: 6px 0 0; color: var(--cb-dim); font-size: 0.86em; line-height: 1.4; }\n.cb-card-meta { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 4px; font-size: 0.85em; color: var(--cb-gold-text); align-items: center; }\n.cb-book { font-size: 0.72em; padding: 2px 7px; border-radius: 10px; background: color-mix(in srgb, var(--cb-gold) 15%, transparent); color: var(--cb-gold-text); white-space: nowrap; flex: none; }\n.cb-tag { font-size: 0.7em; padding: 1px 6px; border-radius: 8px; background: color-mix(in srgb, #5a8cdc 20%, transparent); color: color-mix(in srgb, #5a8cdc 70%, var(--cb-text)); }\n\n.cb-hero {\n  display: flex; gap: 16px; align-items: flex-start; padding: 16px;\n  border-radius: var(--cb-radius); background: linear-gradient(135deg, color-mix(in srgb, var(--cb-accent) 10%, var(--cb-card)), var(--cb-card)); border: 1px solid var(--cb-line);\n}\n.cb-hero > img { width: 96px; height: 96px; border-radius: 8px; object-fit: cover; border: 1px solid var(--cb-gold); flex: none; }\n.cb-hero-body { flex: 1; min-width: 0; }\n.cb-level select { margin-left: 6px; width: auto; background: var(--cb-card); color: var(--cb-text); border: 1px solid var(--cb-line); }\n.cb-desc summary { cursor: pointer; color: var(--cb-dim); margin-top: 8px; }\n.cb-rich { font-size: 0.92em; line-height: 1.5; color: var(--cb-text); padding: 6px 2px; }\n.cb-rich p { margin: 0 0 8px; }\n.cb-rich table { font-size: 0.9em; }\n.cb-rich a.content-link { background: color-mix(in srgb, var(--cb-gold) 15%, transparent); color: var(--cb-gold-text); border-color: transparent; }\n\n/* ---------- level blocks & features ---------- */\n.cb-level-num {\n  display: inline-flex; align-items: center; justify-content: center; flex: none;\n  width: 28px; height: 28px; border-radius: 50%; background: var(--cb-accent); color: var(--cb-accent-text); font-size: 0.85em; font-weight: 700;\n}\n.cb-feature { border: 1px solid var(--cb-line); border-radius: var(--cb-radius); background: var(--cb-card); margin-bottom: 8px; overflow: hidden; }\n.cb-feature-head { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 12px; background: none; border: none; color: var(--cb-text); cursor: pointer; text-align: left; }\n.cb-feature-head img { width: 30px; height: 30px; border-radius: 4px; border: none; }\n.cb-feature-head strong { flex: 1; }\n.cb-feature-head i { color: var(--cb-dim); }\n.cb-feature .cb-rich { padding: 0 14px 10px 52px; }\n.cb-feature.open { border-color: var(--cb-gold); }\n.cb-later { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 8px; }\n.cb-later > div { flex: 1; }\n.cb-inline-row { display: flex; align-items: center; gap: 12px; padding: 8px 12px; border: 1px dashed var(--cb-line); border-radius: var(--cb-radius); margin-bottom: 8px; }\n.cb-inline-row span { flex: 1; }\n\n/* ---------- choices ---------- */\n.cb-choice { border-radius: var(--cb-radius); border: 1px solid var(--cb-line); background: var(--cb-panel); padding: 12px 14px; margin-bottom: 10px; border-left: 4px solid var(--cb-ok); }\n.cb-choice.todo { border-left-color: var(--cb-todo); }\n.cb-choice.skipped { border-left-color: var(--cb-line); }\n.character-builder .cb-skip { font-size: 0.8rem; color: var(--cb-dim); white-space: nowrap; flex: none; }\n.character-builder .cb-skip:hover { color: var(--cb-gold-text); }\n.cb-skip-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }\n.cb-skipped-note { display: flex; align-items: center; justify-content: space-between; gap: 12px; }\n.cb-skipped-note .cb-hint { margin: 0; }\n.cb-skipped-note .cb-btn { width: auto; flex: none; }\n.cb-checklist li.skipped i { color: var(--cb-dim); }\n.cb-choice-head { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }\n.cb-choice-head strong { font-size: 1.02em; color: var(--cb-text); }\n.cb-from { color: var(--cb-dim); font-size: 0.8em; flex: 1; }\n.cb-status { font-size: 0.8em; padding: 2px 10px; border-radius: 10px; white-space: nowrap; }\n.cb-status.todo { background: color-mix(in srgb, var(--cb-todo) 20%, transparent); color: var(--cb-todo); }\n.cb-status.done { background: color-mix(in srgb, var(--cb-ok) 20%, transparent); color: var(--cb-ok); }\n.cb-status.warn { background: rgba(160,160,160,0.2); color: var(--cb-dim); }\n.cb-status.cb-block { display: inline-block; margin-top: 10px; font-size: 0.9em; }\n.cb-group { font-size: 0.75em; text-transform: uppercase; letter-spacing: 0.06em; color: var(--cb-dim); margin: 8px 0 4px; }\n.cb-chips { display: flex; flex-wrap: wrap; gap: 6px; }\n.cb-chip { display: inline-flex; align-items: center; gap: 6px; width: auto; padding: 5px 11px; border-radius: 16px; border: 1px solid var(--cb-line); background: var(--cb-card); color: var(--cb-text); font-size: 0.88em; line-height: 1.2; }\n.cb-chip img { width: 18px; height: 18px; border: none; border-radius: 3px; }\n.cb-toggle { cursor: pointer; }\n.cb-toggle:hover:not(:disabled) { border-color: var(--cb-gold); }\n.cb-toggle.on { background: var(--cb-accent); border-color: var(--cb-accent); color: var(--cb-accent-text); }\n.cb-toggle:disabled { opacity: 0.35; cursor: not-allowed; }\n.cb-grants { margin-top: 8px; font-size: 0.85em; color: var(--cb-dim); display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }\n.cb-choice select { width: auto; min-width: 220px; background: var(--cb-card); color: var(--cb-text); border: 1px solid var(--cb-line); }\n\n.cb-options { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 6px; }\n.cb-option { position: relative; border: 1px solid var(--cb-line); border-radius: var(--cb-radius); background: var(--cb-card); }\n.cb-option.on { border-color: var(--cb-accent); background: color-mix(in srgb, var(--cb-accent) 14%, var(--cb-card)); }\n.cb-option.open { grid-column: 1 / -1; }\n.cb-option-pick { display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 40px 7px 10px; background: none; border: none; color: var(--cb-text); cursor: pointer; text-align: left; }\n.cb-option-pick i { color: var(--cb-dim); }\n.cb-option.on .cb-option-pick i { color: var(--cb-accent-hi); }\n.cb-option-pick img { width: 26px; height: 26px; border-radius: 4px; border: none; }\n.cb-option-pick strong { flex: 1; font-weight: 500; }\n.cb-option-pick:disabled { opacity: 0.4; cursor: not-allowed; }\n.cb-option-more { position: absolute; top: 5px; right: 6px; width: 28px; height: 28px; padding: 0; border: none; background: none; color: var(--cb-dim); cursor: pointer; }\n.cb-option-more:hover { color: var(--cb-gold-text); }\n.cb-option .cb-rich { padding: 0 14px 10px 44px; }\n\n.cb-asi { display: grid; grid-template-columns: repeat(3, minmax(160px, 1fr)); gap: 6px 18px; }\n.cb-asi-row { display: flex; align-items: center; gap: 8px; }\n.cb-asi-row span { flex: 1; }\n.cb-asi-row em { color: var(--cb-dim); font-style: normal; width: 22px; text-align: right; }\n.cb-asi-row strong { width: 24px; text-align: center; }\n.cb-asi-feat { margin-top: 10px; display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }\n.cb-check { display: flex; align-items: center; gap: 6px; }\n\n/* ---------- abilities ---------- */\n.cb-methods { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 4px; }\n.cb-method { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 120px; padding: 12px 8px; border-radius: var(--cb-radius); border: 1px solid var(--cb-line); background: var(--cb-card); color: var(--cb-text); cursor: pointer; }\n.cb-method i { font-size: 1.4em; color: var(--cb-gold-text); }\n.cb-method.on { border-color: var(--cb-accent); background: color-mix(in srgb, var(--cb-accent) 14%, var(--cb-card)); }\n.cb-method.on i { color: var(--cb-accent-hi); }\n.cb-scores { display: grid; grid-template-columns: repeat(3, minmax(200px, 1fr)); gap: 8px 20px; margin-top: 10px; }\n.cb-score { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: var(--cb-radius); background: var(--cb-card); border: 1px solid var(--cb-line); }\n.cb-score span { flex: 1; }\n.cb-score strong { font-size: 1.3em; width: 28px; text-align: center; }\n.cb-score em { font-style: normal; color: var(--cb-dim); font-size: 0.8em; width: 44px; text-align: right; }\n.cb-score input, .cb-score select { width: 80px; background: var(--cb-panel); color: var(--cb-text); border: 1px solid var(--cb-line); }\n.cb-points { font-size: 1.05em; margin-top: 6px; }\n.cb-points strong { color: var(--cb-gold-text); font-size: 1.3em; }\n.cb-poolrow { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 10px; color: var(--cb-dim); }\n.cb-pool { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 6px; background: var(--cb-card); border: 1px solid var(--cb-gold); color: var(--cb-text); font-weight: 700; font-size: 1.1em; }\n.cb-pool.used { opacity: 0.35; border-color: var(--cb-line); }\n\n.cb-gridwrap { display: inline-block; margin: 6px 0 10px; }\n.cb-gridlines-top { display: grid; grid-template-columns: 44px repeat(3, 70px) 44px; gap: 6px; margin-left: 0; align-items: end; }\n.cb-gridbody { display: flex; gap: 6px; }\n.cb-gridlines-left { display: grid; grid-template-rows: repeat(3, 70px); gap: 6px; width: 44px; }\n.cb-nine { display: grid; grid-template-columns: repeat(3, 70px); grid-template-rows: repeat(3, 70px); gap: 6px; }\n.cb-cell { position: relative; display: flex; align-items: center; justify-content: center; border-radius: 8px; background: var(--cb-card); border: 1px solid var(--cb-line); font-size: 1.6em; font-weight: 700; color: var(--cb-dim); transition: all 0.15s; }\n.cb-cell.in { color: var(--cb-text); border-color: var(--cb-gold); background: color-mix(in srgb, var(--cb-gold) 14%, var(--cb-card)); }\n.cb-cell.shared { border-color: var(--cb-accent); background: color-mix(in srgb, var(--cb-accent) 22%, var(--cb-card)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--cb-accent) 35%, transparent); }\n.cb-cell small { position: absolute; bottom: 3px; right: 6px; font-size: 0.45em; color: var(--cb-accent-hi); }\n.cb-line { width: 44px; height: 44px; padding: 0; border-radius: 50%; border: 1px solid var(--cb-line); background: var(--cb-card); color: var(--cb-dim); cursor: pointer; align-self: center; justify-self: center; }\n.cb-line.cb-d1 i { transform: scaleX(-1); }\n.cb-line:hover:not(:disabled) { border-color: var(--cb-gold); color: var(--cb-gold-text); }\n.cb-line.on { background: var(--cb-accent); border-color: var(--cb-accent); color: var(--cb-accent-text); }\n.cb-line:disabled { opacity: 0.25; cursor: not-allowed; }\n.cb-gridlines-top .cb-d0, .cb-gridlines-top .cb-d1 { width: 36px; height: 36px; }\n\n.cb-table { width: auto; min-width: 420px; border-collapse: collapse; background: transparent; }\n.cb-table th, .cb-table td { padding: 6px 14px; text-align: center; border-bottom: 1px solid var(--cb-line); }\n.cb-table tbody th { text-align: left; font-weight: 500; }\n.cb-table thead th { color: var(--cb-dim); font-size: 0.8em; text-transform: uppercase; }\n\n/* ---------- description & finish ---------- */\n.cb-desc-tab { display: flex; gap: 20px; align-items: flex-start; }\n.cb-portrait-pick { display: flex; flex-direction: column; gap: 8px; align-items: center; }\n.cb-portrait-pick img { width: 160px; height: 160px; object-fit: cover; border-radius: 10px; border: 2px solid var(--cb-gold); background: #000; }\n.cb-fields { flex: 1; display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px 16px; }\n.cb-field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; }\n.cb-field span { font-size: 0.8em; color: var(--cb-dim); text-transform: uppercase; letter-spacing: 0.05em; }\n.cb-field input, .cb-field select, .cb-field textarea { background: var(--cb-card); color: var(--cb-text); border: 1px solid var(--cb-line); border-radius: 6px; padding: 6px 8px; height: auto; }\n.cb-field textarea { resize: vertical; font-family: inherit; }\n.cb-checklist { list-style: none; padding: 0; margin: 0 0 16px; }\n.cb-checklist li { display: flex; align-items: center; gap: 10px; padding: 6px 0; }\n.cb-checklist li.ok i { color: var(--cb-ok); }\n.cb-checklist li.todo i { color: var(--cb-todo); }\n.cb-apply { display: flex; align-items: center; gap: 14px; margin-top: 10px; }\n\n/* ---------- outside the window ---------- */\n.cb-create { width: 100%; margin-top: 4px; }\n.cb-chat-roll .cb-chat-grid { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 4px; }\n.cb-chat-roll .cb-chat-grid.cb-nine { display: grid; grid-template-columns: repeat(3, 1fr); }\n.cb-chat-roll .cb-chat-grid span { text-align: center; padding: 4px; border: 1px solid #888; border-radius: 4px; font-weight: 700; font-size: 1.2em; }\n\n/* Round buttons keep their fixed size over the height:auto rule above. */\n.character-builder .cb-root .cb-mini { height: 26px; }\n.character-builder .cb-root .cb-line { height: 44px; }\n.character-builder .cb-root .cb-gridlines-top .cb-d0,\n.character-builder .cb-root .cb-gridlines-top .cb-d1 { height: 36px; }\n.character-builder .cb-root .cb-option-more { height: 28px; }\n\n/* ---------- spells & equipment ---------- */\n.cb-spell-meta { color: var(--cb-dim); font-size: 0.8em; white-space: nowrap; }\n.cb-equip { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px; }\n.cb-cat { display: inline-flex; align-items: center; gap: 8px; padding: 4px 8px; border-radius: 6px; border: 1px dashed var(--cb-line); }\n.cb-cat.todo { border-color: var(--cb-todo); }\n.cb-cat span { font-size: 0.85em; color: var(--cb-dim); }\n.cb-cat select { width: auto; min-width: 180px; background: var(--cb-card); color: var(--cb-text); border: 1px solid var(--cb-line); }\n.cb-choice-card > strong { font-size: 1em; color: var(--cb-gold-text); }\n\n/* ---------- level up ---------- */\n.cb-history { list-style: none; padding: 0; margin: 6px 0 0; }\n.cb-history li { display: flex; gap: 12px; align-items: baseline; padding: 6px 0; border-bottom: 1px solid var(--cb-line); }\n.cb-history li span { color: var(--cb-dim); font-size: 0.8em; width: 150px; flex: none; }\n.cb-history li strong { flex: 1; font-weight: 500; }\n.cb-history li em { color: var(--cb-dim); font-style: normal; font-size: 0.85em; }\n.cb-card:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }\n.cb-levelcard h3 { margin: 0 0 4px; font-size: 1.1em; border-bottom: 1px solid var(--cb-accent); }\n.cb-levelcard .cb-levelcard-class { margin: 0 0 4px; font-weight: 600; }\n\n/* ---------- GM: watch mode, notes, monitor ---------- */\n.cb-watchbar { border: 1px solid var(--cb-gold); background: color-mix(in srgb, var(--cb-gold) 8%, transparent); border-radius: var(--cb-radius); padding: 10px 12px; margin-bottom: 14px; }\n.cb-watch-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }\n.cb-watch-head > span:first-of-type { flex: 1; }\n.cb-watch-head i.fa-eye { color: var(--cb-gold-text); }\n.cb-watch-note { display: flex; gap: 8px; margin-top: 8px; align-items: stretch; }\n.cb-watch-note textarea { flex: 1; background: var(--cb-card); color: var(--cb-text); border: 1px solid var(--cb-line); border-radius: 6px; padding: 6px 8px; font-family: inherit; resize: vertical; }\n.cb-watch .cb-main [data-act]:not([data-gm]):not([data-act=\"tab\"]):not([data-act=\"expand\"]):not([data-act=\"spell-level\"]) { pointer-events: none; }\n.cb-watch .cb-main button:not([data-gm]):not([data-act=\"expand\"]):not([data-act=\"spell-level\"]) { cursor: default; }\n.cb-gm-banner { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; margin-bottom: 12px; border-radius: var(--cb-radius);\n  background: color-mix(in srgb, var(--cb-gold) 14%, transparent); border-left: 4px solid var(--cb-gold); }\n.cb-gm-banner i { color: var(--cb-gold-text); margin-top: 2px; }\n\n.cb-monitor .window-content { padding: 0; }\n.cb-mon { display: flex; flex-direction: column; height: 100%; background: var(--cb-bg); }\n.cb-mon .cb-main { padding: 14px 18px 30px; }\n.cb-mon-head { display: flex; align-items: center; gap: 10px; padding: 10px 18px; border-bottom: 2px solid var(--cb-accent); background: linear-gradient(100deg, color-mix(in srgb, var(--cb-accent) 22%, var(--cb-bg)), var(--cb-bg)); }\n.cb-spacer { flex: 1; }\n.cb-mon-grid { display: flex; flex-direction: column; gap: 8px; }\n.cb-mon-card { display: flex; gap: 12px; align-items: center; padding: 10px 12px; border-radius: var(--cb-radius); background: var(--cb-card); border: 1px solid var(--cb-line); border-left: 4px solid var(--cb-ok); }\n.cb-mon-card.submitted { border-left-color: var(--cb-todo); background: color-mix(in srgb, var(--cb-todo) 12%, var(--cb-card)); }\n.cb-mon-card.returned { border-left-color: var(--cb-gold); }\n.cb-mon-card.draft { border-left-color: #5a8fd6; }\n.cb-mon-card > img { width: 52px; height: 52px; border-radius: 50%; object-fit: cover; border: 2px solid var(--cb-gold); flex: none; }\n.cb-mon-body { flex: 1; min-width: 0; }\n.cb-mon-meta { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.85em; color: var(--cb-dim); margin-top: 4px; align-items: center; }\n.cb-mon-actions { display: flex; gap: 6px; flex: none; }\n.cb-live { color: var(--cb-ok); }\n.cb-live i { font-size: 0.6em; vertical-align: middle; animation: cb-pulse 1.6s infinite; }\n@keyframes cb-pulse { 50% { opacity: 0.3; } }\n.cb-dimtext { color: var(--cb-dim); }\n.cb-gaps { list-style: none; padding: 0; margin: 0; columns: 2; }\n.cb-gaps li { padding: 3px 0; color: var(--cb-todo); }\n.cb-chip.cb-gap { border-color: var(--cb-todo); color: var(--cb-todo); }\n.cb-chip b { color: var(--cb-gold-text); margin-left: 2px; }\n.cb-table.cb-cov td { text-align: center; color: var(--cb-ok); }\n.cb-table.cb-cov tr.cb-gap-row th { color: var(--cb-todo); }\n.cb-table.cb-cov th em { color: var(--cb-dim); font-weight: 400; }\n.cb-grant { display: flex; flex-direction: column; gap: 4px; min-width: 380px; }\n.cb-grant [hidden] { display: none !important; }\n.cb-monitor-btn { margin-top: 4px; }\n\n/* GM note marker on a side tab */\n.cb-tab i.cb-tab-note { width: auto; color: var(--cb-gold-text); font-size: 0.85em; }\n.cb-tab.active i.cb-tab-note { color: var(--cb-accent-text); }\n\n/* Feats at an ability score improvement */\n.cb-asi-mode { margin: 4px 0 10px; }\n.cb-feat-grid { max-height: 420px; overflow-y: auto; padding-right: 4px; }\n.cb-feat-hero { margin-top: 6px; }\n.cb-feat-hero .cb-rich { margin-top: 8px; max-height: none; }\n.cb-options-scroll { max-height: 420px; overflow-y: auto; padding-right: 4px; }\n.cb-option-pick .cb-dimtext { margin-left: 8px; font-size: 0.85em; }\n.cb-swap { display: flex; align-items: center; gap: 8px; padding: 6px 12px 10px 52px; color: var(--cb-dim); }\n.cb-swap select { flex: 0 1 280px; }\n\n/* ---------- Books & Sources ---------- */\n.cb-books .window-content { padding: 0; }\n.cb-books-wrap { height: 100%; display: flex; }\n.cb-books-wrap .cb-main { flex: 1; overflow-y: auto; padding: 16px 20px; }\n.cb-books .cb-section h3 { display: flex; align-items: center; gap: 8px; }\n.cb-books .cb-section h3 .cb-dimtext { font-size: 0.75em; font-weight: 400; }\n.cb-book-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 8px; }\n.cb-book-card { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border: 1px solid var(--cb-line);\n  border-radius: var(--cb-radius); background: var(--cb-card); cursor: pointer; transition: opacity 0.15s, border-color 0.15s; }\n.cb-book-card:hover { border-color: var(--cb-dim); }\n.cb-book-card.on { border-color: var(--cb-accent); }\n.cb-book-card:not(.on) { opacity: 0.55; }\n.cb-book-card input, .cb-book-card > i { margin-top: 3px; flex: none; }\n.cb-book-card > i.fa-circle-check { color: var(--cb-accent); }\n.cb-book-body { flex: 1; min-width: 0; }\n.cb-book-body .cb-card-head strong { white-space: normal; }\n.cb-book-body .cb-dimtext { font-size: 0.82em; line-height: 1.35; display: block; margin-top: 3px; }\n.cb-chip.cb-off { opacity: 0.55; }\n.cb-books .cb-chips .cb-check { margin: 0; }\n.cb-open-text { width: 100%; max-width: 420px; }\n.cb-choice-note { font-style: italic; }\n\n/* ---------- descriptions for choice options ---------- */\n.cb-has-desc { cursor: help; }\n.cb-toggle.cb-has-desc { cursor: pointer; }\n.cb-pick-descs { display: grid; gap: 6px; margin-top: 8px; }\n.cb-pick-desc { padding: 8px 10px; border-left: 3px solid var(--cb-accent); background: var(--cb-card); border-radius: 0 var(--cb-radius) var(--cb-radius) 0; font-size: 0.92em; }\n.cb-pick-desc > strong { display: block; margin-bottom: 2px; }\n.cb-pick-desc p { margin: 2px 0; }\n#tooltip.cb-tooltip { max-width: 360px; text-align: left; }\n#tooltip.cb-tooltip .cb-tip strong:first-child { display: block; margin-bottom: 4px; }\n#tooltip.cb-tooltip .cb-tip p { margin: 3px 0; }\n\n/* ---------- level plans ---------- */\n.cb-planned { position: relative; box-shadow: 0 0 0 2px var(--cb-gold) !important; }\n.cb-option.cb-planned::after {\n  content: \"Planned\"; position: absolute; top: -9px; right: 40px; padding: 1px 8px; border-radius: 8px;\n  font-size: 0.7em; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase;\n  background: var(--cb-gold); color: var(--cb-accent-text); pointer-events: none;\n}\n.cb-hint .cb-link, .cb-plan-banner .cb-link { display: inline; }\n.cb-toggle.cb-planned:not(.on) { border-color: var(--cb-gold); color: var(--cb-gold-text); }\n.cb-plan-tag { display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px; border-radius: 8px; font-size: 0.72em;\n  background: var(--cb-gold); color: var(--cb-accent-text); font-weight: 600; white-space: nowrap; }\n.cb-card .cb-plan-tag { margin-left: auto; margin-right: 6px; }\n.cb-plan-note { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 6px 0 8px; padding: 6px 10px; border-radius: var(--cb-radius);\n  background: color-mix(in srgb, var(--cb-gold) 12%, transparent); border: 1px solid color-mix(in srgb, var(--cb-gold) 45%, transparent); color: var(--cb-text); font-size: 0.9em; }\n.cb-plan-note > i { color: var(--cb-gold-text); }\n.cb-plan-note.ok { background: color-mix(in srgb, var(--cb-ok) 10%, transparent); border-color: color-mix(in srgb, var(--cb-ok) 40%, transparent); }\n.cb-plan-note.ok > i { color: var(--cb-ok); }\n.cb-plan-note em { font-style: normal; color: var(--cb-dim); font-size: 0.85em; }\n.cb-mini-btn { padding: 2px 10px; font-size: 0.85em; }\n.cb-plan-banner { display: flex; align-items: center; gap: 10px; margin: 0 0 12px; padding: 10px 14px; border-radius: var(--cb-radius);\n  background: linear-gradient(90deg, color-mix(in srgb, var(--cb-gold) 18%, transparent), color-mix(in srgb, var(--cb-gold) 4%, transparent)); border: 1px solid color-mix(in srgb, var(--cb-gold) 50%, transparent); }\n.cb-plan-banner > i { color: var(--cb-gold-text); font-size: 1.2em; }\n.cb-plan-banner > span { flex: 1; }\n.cb-plan-card { padding: 12px 14px; margin-bottom: 10px; border: 1px solid var(--cb-line); border-radius: var(--cb-radius); background: var(--cb-card); }\n.cb-plan-card.active { border-color: var(--cb-gold); box-shadow: inset 0 0 0 1px var(--cb-gold); }\n.cb-plan-card-head { display: flex; align-items: center; gap: 8px; font-size: 1.1em; }\n.cb-plan-card-head > i { color: var(--cb-gold-text); }\n.cb-plan-card p { margin: 4px 0; }\n.cb-plan-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }\n.cb-plan-name { flex: 1; font-size: 1.15em; padding: 6px 10px; background: var(--cb-bg); color: var(--cb-text); border: 1px solid var(--cb-line); border-radius: var(--cb-radius); }\n.cb-plan-warn { margin: 6px 0; padding: 6px 10px; border-radius: var(--cb-radius); background: color-mix(in srgb, var(--cb-todo) 15%, transparent); border: 1px solid color-mix(in srgb, var(--cb-todo) 45%, transparent); color: var(--cb-todo); font-size: 0.9em; }\n.cb-ladder { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 6px 14px; margin-top: 10px; }\n.cb-ladder-row { display: flex; align-items: center; gap: 8px; }\n.cb-ladder-row select { flex: 1; min-width: 0; }\n.cb-ladder-row .cb-dimtext { min-width: 90px; }\n.cb-ladder-next { grid-column: 1 / -1; }\n.cb-ladder-next .cb-level-num { opacity: 0.55; }\n.cb-chip.cb-plan-done { opacity: 0.75; }\n.cb-chip.cb-plan-done i { color: var(--cb-ok); }\n.cb-plan-spells .cb-btn { margin: 4px 0 6px; }\n.cb-plan-spells .cb-chips { margin: 4px 0; }\n.cb-plan-spells .cb-status { margin-left: 6px; }\n\n/* ---------- build overview ---------- */\n.cb-ov { display: grid; grid-template-columns: 1fr; gap: 14px; margin-top: 8px; }\n.cb-ov.cb-ov-two { grid-template-columns: 1fr 1fr; }\n.cb-ov-col { padding: 12px 14px; border: 1px solid var(--cb-line); border-radius: var(--cb-radius); background: var(--cb-card); min-width: 0; }\n.cb-ov-col h4 { margin: 0 0 6px; color: var(--cb-gold-text); font-size: 1.05em; }\n.cb-ov-col h5 { margin: 12px 0 6px; color: var(--cb-dim); text-transform: uppercase; letter-spacing: 0.06em; font-size: 0.75em; }\n.cb-ov-head { font-size: 1.05em; }\n.cb-ov-abils { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; margin: 10px 0; }\n.cb-ov-ab { display: flex; flex-direction: column; align-items: center; padding: 4px 0; border-radius: 6px; background: var(--cb-soft); border: 1px solid var(--cb-line); }\n.cb-ov-ab span { font-size: 0.68em; color: var(--cb-dim); letter-spacing: 0.08em; }\n.cb-ov-ab strong { font-size: 1.15em; }\n.cb-ov-ab em { font-style: normal; font-size: 0.75em; color: var(--cb-dim); }\n.cb-ov-diff { font-style: normal; font-size: 0.75em; font-weight: 700; color: var(--cb-ok); margin-left: 3px; }\n.cb-ov-stats { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-bottom: 8px; }\n.cb-ov-stats b { color: var(--cb-dim); font-weight: 600; margin-right: 3px; }\n.cb-ov-row { display: flex; gap: 8px; align-items: baseline; margin: 5px 0; }\n.cb-ov-key { flex: none; width: 82px; color: var(--cb-dim); font-size: 0.82em; }\n.cb-ov-row > span:last-child { display: flex; flex-wrap: wrap; gap: 4px; }\n.cb-ov-row .cb-chip { padding: 2px 8px; font-size: 0.8em; }\n.cb-chip.cb-ov-new { border-color: var(--cb-gold); color: var(--cb-gold-text); background: color-mix(in srgb, var(--cb-gold) 12%, transparent); }\n.cb-ov-levels { display: flex; flex-direction: column; gap: 6px; max-height: 420px; overflow-y: auto; padding-right: 4px; }\n.cb-ov-level { display: flex; gap: 8px; align-items: flex-start; font-size: 0.88em; }\n.cb-ov-level .cb-level-num { flex: none; transform: scale(0.85); }\n.cb-ov-pick { color: var(--cb-text); }\n.cb-ov-pick i { color: var(--cb-ok); font-size: 0.8em; margin-right: 3px; }\n\n/* Wizard: prepared spells from the spellbook, and copying found spells */\n.cb-prepared { margin: 10px 0 12px; padding: 10px 12px; border: 1px solid var(--cb-line); border-radius: 8px; background: var(--cb-card); }\n.cb-prepared .cb-inline-row { gap: 10px; align-items: center; }\n.cb-prepared .cb-hint { margin: 6px 0 8px; }\n.cb-chip.cb-prep { cursor: pointer; }\n.cb-chip.cb-prep.on { border-color: var(--cb-accent); background: color-mix(in srgb, var(--cb-accent) 22%, var(--cb-card)); }\n.cb-chip.cb-prep:disabled { opacity: 0.45; cursor: default; }\n.cb-chip.cb-prep em { color: var(--cb-gold-text); font-style: normal; font-size: 0.85em; }\n.cb-pill.cb-pill-alt { border-style: dashed; }\n.cb-pill.cb-pill-alt.on { border-style: solid; }\n\n/* Level up: replace a spell or cantrip */\n.cb-swap-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 6px 0; }\n.cb-swap-row > span { min-width: 120px; color: var(--cb-dim, inherit); }\n.cb-swap-row select { width: auto; min-width: 200px; max-width: 320px; }\n\n/* Prepare Spells window (daily preparation after a long rest) */\n.cb-prepare-window .window-content { padding: 0; }\n.cb-prepare-wrap { height: 100%; display: flex; }\n.cb-prepare-wrap .cb-main { flex: 1; overflow-y: auto; padding: 16px 20px; }\n.cb-prepare-window .cb-section h3 { display: flex; align-items: center; gap: 10px; }\n.cb-prepare-window .cb-section h3 .cb-status { font-size: 0.7em; }\n.cb-prepare-window .cb-chips { margin: 6px 0 10px; }\n.cb-prepare-window .cb-chip em { color: var(--cb-gold-text); font-style: normal; font-size: 0.85em; }\n.cb-prepare-window .cb-pills { margin: 8px 0; }\n\n/* Side reader: full spell (or item) text beside the lists, instead of hover tooltips that cover them */\n.cb-root.cb-has-reader { grid-template-columns: 196px 1fr 340px; grid-template-areas: \"summary summary summary\" \"tabs main reader\"; }\n.cb-reader { grid-area: reader; position: relative; overflow-y: auto; padding: 16px 18px 30px; border-left: 1px solid var(--cb-line); background: var(--cb-card); }\n.cb-reader-close { position: absolute; top: 8px; right: 8px; width: 28px; height: 28px; padding: 0; border: none; background: none; color: var(--cb-text); cursor: pointer; opacity: 0.7; }\n.cb-reader-close:hover { opacity: 1; }\n.cb-reader-head { display: flex; gap: 10px; align-items: center; margin: 0 26px 10px 0; }\n.cb-reader-head img { width: 44px; height: 44px; border: none; border-radius: 6px; flex: none; }\n.cb-reader-head h3 { margin: 0 0 2px; border: none; }\n.cb-reader-head .cb-tag { margin-left: 4px; }\n.cb-reader-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 12px; margin: 0 0 12px; padding: 10px 0; border-top: 1px solid var(--cb-line); border-bottom: 1px solid var(--cb-line); }\n.cb-reader-stats div { min-width: 0; }\n.cb-reader-stats dt { font-size: 0.75em; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.65; }\n.cb-reader-stats dd { margin: 0; overflow-wrap: anywhere; }\n.cb-option-more.on { color: var(--cb-accent); }\n.cb-chip.cb-chip-read { cursor: pointer; }\n\n/* Spell filters */\n.cb-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin: 8px 0 10px; }\n.cb-filter { display: inline-flex; align-items: center; gap: 6px; font-size: 0.9em; }\n.cb-filter > span { opacity: 0.7; }\n.cb-filter select { width: auto; min-width: 110px; max-width: 200px; }\n.cb-filter-check { gap: 4px; }\n\n/* Level cap and XP window */\n.cb-progression .window-content { padding: 0; }\n.cb-prog-wrap { display: flex; flex-direction: column; height: 100%; }\n.cb-prog-wrap .cb-main { flex: 1; overflow-y: auto; padding: 12px 16px; }\n.cb-prog-cap { display: inline-flex; align-items: center; gap: 8px; }\n.cb-prog-cap input { width: 70px; }\n.cb-prog-presets { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 6px 0 10px; }\n.cb-prog-presets input { width: 70px; }\n.cb-prog-table { width: 100%; border-collapse: collapse; }\n.cb-prog-table th { text-align: left; font-weight: 600; opacity: 0.75; padding: 4px 6px; }\n.cb-prog-table td { padding: 3px 6px; }\n.cb-prog-table input { width: 110px; }\n.cb-prog-table .cb-cap-row td { border-top: 1px solid var(--cb-todo, #e0703c); font-weight: 600; }\n.cb-prog-foot { display: flex; align-items: center; gap: 8px; padding: 10px 16px; border-top: 1px solid var(--cb-line); }\n\n/* Retrain tab */\n.cb-rt-list { display: flex; flex-direction: column; gap: 6px; }\n.cb-rt-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 6px 10px; border: 1px solid var(--cb-line); border-radius: var(--cb-radius); }\n.cb-rt-spell { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 6px 0; }\n.cb-rt-spell select { width: auto; min-width: 200px; }\n\n/* ---------- optional walkthrough (Walkthrough button at the bottom of the tabs) ---------- */\n.character-builder .window-content { position: relative; }\n.cb-tabs-fill { flex: 1 1 auto; }\n.cb-tab.cb-tour-btn { margin-top: 8px; border-top: 1px solid var(--cb-line); border-radius: 0 0 var(--cb-radius) var(--cb-radius); color: var(--cb-gold-text); }\n.cb-tab.cb-tour-btn:hover { color: var(--cb-text); }\n.cb-tour { position: absolute; inset: 0; z-index: 50; pointer-events: none; }\n.cb-tour.cb-tour-dim { background: rgba(0,0,0,0.55); }\n.cb-tour-ring {\n  position: absolute; border-radius: var(--cb-radius); border: 2px solid var(--cb-gold);\n  box-shadow: 0 0 0 9999px rgba(0,0,0,0.55), 0 0 18px color-mix(in srgb, var(--cb-gold) 60%, transparent); transition: all 0.25s ease;\n}\n.cb-tour-card {\n  position: absolute; width: 340px; max-width: calc(100% - 16px); pointer-events: auto;\n  padding: 14px 16px 12px; border-radius: var(--cb-radius); background: var(--cb-panel);\n  border: 1px solid var(--cb-gold); box-shadow: 0 8px 28px rgba(0,0,0,0.6); color: var(--cb-text);\n}\n.cb-tour-step { font-size: 0.75em; letter-spacing: 0.08em; text-transform: uppercase; color: var(--cb-dim); }\n.cb-tour-card h3 { margin: 2px 0 6px; border: none; color: var(--cb-text); font-size: 1.15em; }\n.cb-tour-card p { margin: 0 0 12px; line-height: 1.45; }\n.cb-tour-buttons { display: flex; align-items: center; gap: 6px; }\n\n/* ---------- Playable species window (GM) ---------- */\n.cb-species-bar { display: flex; align-items: center; gap: 10px; margin: 8px 0 12px; }\n.cb-species-bar .cb-search { flex: 0 1 260px; margin: 0; }\n.cb-species-card img { width: 36px; height: 36px; border-radius: 6px; object-fit: cover; flex: none; }\n.cb-species-card:not(.on) { opacity: 0.55; }\n\n/* ---------- questions to think about (Description tab) ---------- */\n.cb-questions { margin: 6px 0; border: 1px solid var(--cb-line); border-radius: var(--cb-radius); padding: 6px 12px; background: var(--cb-card); }\n.cb-questions > summary { cursor: pointer; font-weight: 600; color: var(--cb-text); padding: 4px 0; }\n.cb-questions > summary .cb-dimtext { font-weight: 400; margin-left: 6px; }\n.cb-questions .cb-field { margin: 8px 0; }\n\n/* Tables follow the look (Foundry's own stripes are made for its dark theme). */\n.character-builder table thead, .character-builder table tbody, .character-builder table tr { background: transparent; text-shadow: none; }\n.character-builder table tbody tr:nth-child(even) { background: var(--cb-soft); }\n.character-builder table th { color: var(--cb-dim); }\n.character-builder table td { color: var(--cb-text); }\n\n/* Randomize */\n.cb-randbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin: 0 0 12px; }\n.cb-rand-btns { display: flex; gap: 6px; margin-left: auto; }\n.cb-rand-note { flex: 1; display: flex; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 8px; font-size: 13px; background: rgba(160, 110, 255, 0.10); border: 1px solid rgba(160, 110, 255, 0.4); }\n.cb-rand-note > i { color: #b892ff; }\n.cb-rand-note > span { flex: 1; }\n.cb-rand-tag { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; color: #b892ff; background: rgba(160, 110, 255, 0.14); border: 1px solid rgba(160, 110, 255, 0.45); border-radius: 99px; padding: 0 7px; }\n"});
(globalThis.__campaignLoaded ??= {})["character-builder"] = "0.5.1";