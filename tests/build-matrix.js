// Character Builder build matrix (GM macro "Character Builder: Build Matrix").
// Drives the real builder window the way a player would: a temporary character, every open choice filled (rotating
// through the options so different subclasses, feats and spells get used), the Finish tab's ready check, Apply, then
// checks on the sheet. The character is deleted afterwards unless args.keep is set.
//
// args: { builds: [{ name, rules, classes: [{ uuid, levels }], species?, background?, seed?, hp? }], keep?: bool }
// returns: [{ name, ok, problems: [], notes: [], summary }]

const M = "character-builder";
const P = "/modules/character-builder/scripts/";
const { readDraft, writeDraft, emptyDraft, CharacterBuilder } = await import(P + "builder.mjs");
const { casters, optionsFor, classSpellItems, spellIndex } = await import(P + "spells.mjs");
const { categoryOptions, sources: equipSources } = await import(P + "equipment.mjs");
const { options: contentOptions } = await import(P + "content.mjs");
const { ARRAY } = await import(P + "abilities.mjs");
// Background tabs throttle setTimeout to about once a minute; a MessageChannel yield isn't throttled.
const yieldNow = () => new Promise(r => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); });
const wait = async ms => { const end = Date.now() + ms; do await yieldNow(); while ( Date.now() < end ); };
const builds = scope?.builds ?? [];
const keep = !!scope?.keep;
const out = [];

// Content Porter ids ("PHB24.class.wizard") to compendium UUIDs.
const byPid = new Map();
for ( const pk of game.packs.filter(p => p.documentName === "Item" && (p.metadata.packageType === "world" || p.metadata.packageName === "owned-books")) ) {
  for ( const e of await pk.getIndex({ fields: ["flags.content-porter.id"] }) ) {
    const pid = e.flags?.["content-porter"]?.id;
    if ( pid ) byPid.set(pid, e.uuid);
  }
}
const U = x => x?.startsWith?.("Compendium.") ? x : byPid.get(x) ?? x;
for ( const b of builds ) {
  b.classes = b.classes.map(c => ({ ...c, uuid: U(c.uuid ?? c.id) }));
  if ( b.species ) b.species = U(b.species);
  if ( b.background ) b.background = U(b.background);
  if ( b.subclass ) b.subclass = U(b.subclass);
}

const pickN = (opts, n, seed, skip = new Set()) => {
  const pool = opts.filter(o => !skip.has(o.value));
  const res = [];
  for ( let i = 0; i < pool.length && res.length < n; i++ ) res.push(pool[(seed + i) % pool.length].value);
  return res;
};

async function waitIdle(app, ms = 30000) {
  const t0 = Date.now();
  await wait(150);
  while ( app.busy && Date.now() - t0 < ms ) await wait(100);
  await wait(150);
}

async function fillEquipment(entries, pick, seed) {
  for ( const e of entries ) {
    if ( e.type === "OR" ) {
      const kid = e.children[(seed) % e.children.length];
      pick.or = { ...(pick.or ?? {}), [e._id]: kid._id };
      await fillEquipment([kid], pick, seed);
    } else if ( e.type === "AND" ) await fillEquipment(e.children, pick, seed);
    else if ( !["linked", "currency"].includes(e.type) ) {
      const opts = await categoryOptions(e);
      if ( opts.length ) pick.cat = { ...(pick.cat ?? {}), [e._id]: opts[seed % opts.length].uuid };
    }
  }
  return pick;
}

for ( const b of builds ) {
  const res = { name: b.name, ok: false, problems: [], notes: [], summary: {}, t: {} };
  const T0 = Date.now(); const mark = k => res.t[k] = Math.round((Date.now() - T0) / 100) / 10;
  out.push(res);
  let actor = null, app = null;
  const errs = [];
  const origErr = ui.notifications.error.bind(ui.notifications);
  ui.notifications.error = (msg, o) => { errs.push(String(msg)); return origErr(msg, o); };
  const origWarn = ui.notifications.warn.bind(ui.notifications);
  ui.notifications.warn = (msg, o) => { errs.push(`warn: ${msg}`); return origWarn(msg, o); };
  const consoleErrs = [];
  const origConsole = console.error;
  console.error = (...a) => { consoleErrs.push(a.map(x => x?.message ?? String(x)).join(" ").slice(0, 300)); return origConsole(...a); };
  const DialogV2 = foundry.applications.api.DialogV2;
  const origConfirm = DialogV2.confirm;
  try {
    const seed = b.seed ?? 0;
    actor = await Actor.create({ name: `Matrix: ${b.name}`, type: "character" });
    // Draft: rule set, species, background, classes, standard array with the class's main ability first.
    const d = emptyDraft(actor);
    d.rules = b.rules;
    const species = b.species ?? (await contentOptions("race", b.rules))[seed % 7]?.uuid;
    const bgs = (await contentOptions("background", b.rules)).filter(x => !x.flags?.[M]?.custom);
    d.species = species;
    d.background = b.background ?? bgs[seed % bgs.length]?.uuid;
    d.classes = b.classes.map(c => ({ uuid: c.uuid, levels: c.levels }));
    const cls = await fromUuid(b.classes[0].uuid);
    // 2014 classes carry no primaryAbility: the PHB's quick-build main ability.
    const MAIN = { barbarian: "str", bard: "cha", cleric: "wis", druid: "wis", fighter: "str", monk: "dex", paladin: "str", ranger: "dex",
      rogue: "dex", sorcerer: "cha", warlock: "cha", wizard: "int", artificer: "int" };
    const prim = [...(cls.system.primaryAbility?.value ?? [])].length ? [...cls.system.primaryAbility.value] : [MAIN[cls.system.identifier] ?? "str"];
    const order = [...new Set([...prim, "con", "dex", "wis", "str", "cha", "int"])];
    d.abilities = { method: "array", assign: Object.fromEntries(order.map((a, i) => [a, i])) };
    d.hp = { method: b.hp ?? "avg" };
    d.details = { name: `Matrix: ${b.name}`, img: actor.img };
    d.choices = {};
    d.spells = {};
    d.equipment = {};
    await writeDraft(actor, d);
    await game.modules.get(M).api.open(actor, "finish");
    await wait(300);
    app = CharacterBuilder.instancesFor(actor.id)[0];
    await waitIdle(app);
    mark("open");

    // Fill open choices until none are left (a subclass or feat can open new ones).
    let rounds = 0;
    for ( ; rounds < 15; rounds++ ) {
      const dr = foundry.utils.deepClone(app.draft);
      let changed = false;
      let asiDone = false;
      const chs = [...(app.result?.choices ?? [])].sort((x, y) => (x.level ?? 0) - (y.level ?? 0));
      for ( const c of chs ) {
        const left = c.kind === "asi" ? (c.done ? 0 : 1) : c.kind === "unsupported" ? 0 : Math.max(0, (c.count ?? 0) - (c.picked?.length ?? 0));
        if ( !left ) continue;
        changed = true;
        const s = seed + (c.level ?? 0);
        if ( c.kind === "asi" && asiDone ) continue;   // one per round, so each sees the scores the last one left
        if ( c.kind === "asi" && b.feat && !dr.choices.__featUsed ) {
          // A build that takes a set feat at its first ability score improvement.
          dr.choices[c.key] = { type: "feat", uuid: U(b.feat) };
          dr.choices.__featUsed = true;
          asiDone = true;
          continue;
        }
        if ( c.kind === "asi" ) {
          asiDone = true;
          // +2 to the best ability still under 19, else +1 to two.
          const sc = c.scores ?? {};
          const ab = [...(c.abilities ?? [])].sort((x, y) => order.indexOf(x) - order.indexOf(y));
          const a1 = ab.find(a => (sc[a] ?? 10) <= 18 - (c.points > 1 ? 0 : 1));
          const asg = {};
          if ( c.points >= 2 && a1 ) asg[a1] = Math.min(2, c.cap ?? 2, c.points);
          let leftPts = c.points - Object.values(asg).reduce((x, y) => x + y, 0);
          for ( const a of ab ) { if ( leftPts <= 0 ) break; if ( asg[a] || (sc[a] ?? 10) >= 20 ) continue; asg[a] = 1; leftPts--; }
          dr.choices[c.key] = { type: "asi", assignments: asg };
        } else if ( c.kind === "subclass" ) dr.choices[c.key] = c.options.find(o => b.subclass && o.value === b.subclass)?.value ?? c.options[(b.subclassSeed ?? seed) % c.options.length]?.value ?? null;
        else if ( ["size", "ability"].includes(c.kind) ) dr.choices[c.key] = c.options[0]?.value;
        else if ( c.kind === "open" ) dr.choices[c.key] = c.options.length ? pickN(c.options, c.count, s) : Array.from({ length: c.count }, (_, i) => `Matrix choice ${i + 1}`);
        else {
          const have = new Set(c.picked ?? []);
          const grants = new Set((c.grants ?? []).map(g => g.value));
          dr.choices[c.key] = [...have, ...pickN(c.options, left, s, new Set([...have, ...grants]))];
          if ( (dr.choices[c.key].length) < c.count ) res.notes.push(`${c.itemName}: ${c.title} has only ${c.options.length} options for ${c.count} picks`);
        }
      }
      // Spells: cantrips and spells (spellbook for wizards), spread across the spell levels the class can cast.
      const idx = app.spellIdx ?? await spellIndex();
      for ( const c of app.casters ?? [] ) {
        const p = dr.spells[c.key] ?? {};
        const want = c.spellbook ?? c.spells ?? 0;
        if ( (p.cantrips?.length ?? 0) >= (c.cantrips || 0) && (p.spells?.length ?? 0) >= want ) continue;
        changed = true;
        const always = new Set((app.result?.actor?.items ?? []).filter(i => i.type === "spell").map(i => i.name));
        const can = optionsFor(idx, c, 0).filter(sp => !always.has(sp.name));
        p.cantrips = can.slice(seed % Math.max(1, can.length - c.cantrips)).slice(0, c.cantrips || 0).map(sp => sp.uuid);
        const byLevel = Array.fromRange(Math.max(c.maxLevel, 0), 1).map(l => optionsFor(idx, c, l).filter(sp => !always.has(sp.name)));
        const picks = [];
        for ( let i = 0; picks.length < want && i < 60; i++ ) {
          const l = byLevel.length - 1 - (i % Math.max(byLevel.length, 1));
          const list = byLevel[l] ?? [];
          const sp = list[(seed + Math.floor(i / byLevel.length)) % Math.max(list.length, 1)];
          if ( sp && !picks.includes(sp.uuid) ) picks.push(sp.uuid);
        }
        p.spells = picks;
        if ( picks.length < want ) res.notes.push(`${c.name}: only ${picks.length} of ${want} spells available`);
        dr.spells[c.key] = p;
      }
      // Equipment: the class's and background's starting packages, first option of each choice.
      for ( const s of app.equip ?? [] ) {
        if ( dr.equipment[s.key] ) continue;
        changed = true;
        dr.equipment[s.key] = await fillEquipment(s.entries, {}, seed);
      }
      if ( !changed ) break;
      await writeDraft(actor, dr);
      await app.onRemoteUpdate({ draft: true }, "matrix");
      await waitIdle(app);
    }

    mark("filled"); res.t.rounds = rounds;
    // Finish tab: ready check as the player sees it.
    app.tab = "finish";
    await app.render();
    await wait(300);
    const todo = [...app.element.querySelectorAll(".cb-checklist li.todo")].map(li => li.textContent.trim());
    if ( todo.length ) res.problems.push(`not ready: ${todo.join("; ")}`);
    if ( app.result?.errors?.length ) res.problems.push(`preview errors: ${app.result.errors.join("; ")}`);
    const expectCasters = (app.casters ?? []).map(c => ({ key: c.key, identifier: c.identifier, name: c.name, cantrips: c.cantrips, spells: c.spells, spellbook: c.spellbook, maxLevel: c.maxLevel }));

    // Apply (the confirm dialog answered yes).
    DialogV2.confirm = async () => true;
    app.element.querySelector("[data-act=apply]")?.click();
    const t0 = Date.now();
    await wait(500);
    while ( !app.applied && Date.now() - t0 < 90000 && !errs.some(e => !e.startsWith("warn")) ) await wait(250);
    DialogV2.confirm = origConfirm;
    await waitIdle(app);
    if ( !app.applied ) res.problems.push(`apply failed: ${errs.join("; ") || "timed out"}`);

    mark("applied");
    // Sheet checks.
    actor = game.actors.get(actor.id);
    const sys = actor.system;
    const L = b.classes.reduce((n, c) => n + c.levels, 0);
    res.summary = { level: sys.details.level, hp: sys.attributes.hp.max, ac: sys.attributes.ac.value, prof: sys.attributes.prof,
      classes: actor.items.filter(i => i.type === "class").map(i => `${i.name} ${i.system.levels}`).join(" / "),
      subclasses: actor.items.filter(i => i.type === "subclass").map(i => i.name).join(", "),
      species: actor.items.find(i => i.type === "race")?.name, background: actor.items.find(i => i.type === "background")?.name,
      feats: actor.items.filter(i => i.type === "feat" && i.system.type?.value === "feat").map(i => i.name).join(", "),
      abilities: Object.fromEntries(Object.entries(sys.abilities).map(([k, v]) => [k, v.value])),
      items: actor.items.size, spells: actor.items.filter(i => i.type === "spell").length,
      slots: Array.fromRange(9, 1).map(l => sys.spells[`spell${l}`]?.max ?? 0).filter(Boolean).join("/"),
      pact: sys.spells.pact?.max ? `${sys.spells.pact.max}x L${sys.spells.pact.level}` : "" };
    if ( sys.details.level !== L ) res.problems.push(`level ${sys.details.level}, expected ${L}`);
    if ( sys.attributes.prof !== Math.ceil(L / 4) + 1 ) res.problems.push(`proficiency +${sys.attributes.prof}`);
    for ( const c of b.classes ) {
      const doc = await fromUuid(c.uuid);
      const item = actor.items.find(i => i.type === "class" && i._stats?.compendiumSource === c.uuid);
      if ( !item ) { res.problems.push(`${doc.name} missing`); continue; }
      if ( item.system.levels !== c.levels ) res.problems.push(`${doc.name} at ${item.system.levels}, expected ${c.levels}`);
      // Subclass when its level is reached.
      const subAdv = doc.advancement.byType.Subclass?.[0];
      const subLevel = subAdv?.level ?? null;
      const sub = actor.items.find(i => i.type === "subclass" && i.system.classIdentifier === doc.identifier);
      if ( subLevel && c.levels >= subLevel && !sub ) res.problems.push(`${doc.name}: no subclass at level ${c.levels}`);
      // Every fixed grant from the class and subclass up to its level is on the sheet.
      const have = new Set(actor.items.contents.flatMap(i => [i._stats?.compendiumSource, i.flags?.dnd5e?.sourceId, i.name]).filter(Boolean));
      const subDoc = sub ? await fromUuid(sub._stats?.compendiumSource) : null;
      for ( const src of [doc, subDoc].filter(Boolean) ) for ( const g of src.advancement.byType.ItemGrant ?? [] ) {
        if ( g.level > c.levels ) continue;
        for ( const it of g.configuration.items ?? [] ) if ( !it.optional && !have.has(it.uuid) && !have.has(fromUuidSync(it.uuid)?.name) ) res.problems.push(`${src.name} L${g.level}: missing ${fromUuidSync(it.uuid)?.name ?? it.uuid}`);
      }
      // ASIs taken.
      const asis = (doc.advancement.byType.AbilityScoreImprovement ?? []).filter(a => a.level <= c.levels);
      const asiDone = asis.filter(a => Object.keys(a.value?.assignments ?? {}).length || a.value?.feat);
      const asiOnActor = (item.advancement.byType.AbilityScoreImprovement ?? []).filter(a => a.level <= c.levels && (Object.keys(a.value?.assignments ?? {}).length || Object.keys(a.value?.feat ?? {}).length));
      if ( asiOnActor.length !== asis.length ) res.problems.push(`${doc.name}: ${asiOnActor.length} of ${asis.length} ability score improvements applied`);
      // HP: level 1 maximum, average after (no bonuses from feats/species counted).
      const hd = Number(String(doc.system.hd?.denomination ?? doc.system.hitDice ?? "d8").replace("d", ""));
      res.summary.hitDie = hd;
    }
    const conMod = sys.abilities.con.mod;
    const firstHd = res.summary.hitDie;
    let expHp = 0;
    b.classes.forEach((c, n) => {
      const hd = Number(String(fromUuidSync(c.uuid)?.system?.hd?.denomination ?? "d8").replace("d", ""));
      for ( let l = 1; l <= c.levels; l++ ) expHp += (n === 0 && l === 1 ? hd : hd / 2 + 1) + conMod;
    });
    res.summary.expectedHp = expHp;
    if ( sys.attributes.hp.max !== expHp ) res.notes.push(`HP ${sys.attributes.hp.max} vs ${expHp} from class and Con alone`);
    if ( sys.attributes.hp.value !== sys.attributes.hp.max ) res.problems.push(`HP ${sys.attributes.hp.value} / ${sys.attributes.hp.max} after apply`);

    // Spells: what the sheet has against what the builder asked for.
    for ( const c of casters(actor, b.rules) ) {
      const exp = expectCasters.find(x => x.key === c.key);
      if ( !exp ) { res.problems.push(`${c.name}: caster on sheet but not in builder`); continue; }
      const mine = classSpellItems(actor, c);
      const cantrips = actor.items.filter(i => i.type === "spell" && i.system.level === 0 && i.system.sourceItem === `class:${c.identifier}`).length;
      if ( cantrips < (exp.cantrips || 0) ) res.problems.push(`${c.name}: ${cantrips} cantrips, expected ${exp.cantrips}`);
      else if ( cantrips > (exp.cantrips || 0) ) res.notes.push(`${c.name}: ${cantrips} cantrips (${exp.cantrips} picks plus feature cantrips)`);
      // Every pick on the Spells tab reached the sheet.
      const dpicks = JSON.parse(actor.getFlag(M, "draft") ?? "{}").spells?.[c.key] ?? {};
      const names = new Set(actor.items.filter(i => i.type === "spell").map(i => i.name));
      const lost = [...(dpicks.cantrips ?? []), ...(dpicks.spells ?? [])].map(u => fromUuidSync(u)?.name).filter(n => n && !names.has(n));
      if ( lost.length ) res.problems.push(`${c.name}: picks not on the sheet: ${lost.join(", ")}`);
      const prepared = mine.filter(i => i.system.prepared === 1).length;
      const book = exp.spellbook != null;
      const want = exp.spells + (c.secrets ?? 0);   // 2014 Bard: Magical Secrets picks count toward spells known
      if ( book && mine.length < exp.spellbook ) res.problems.push(`${c.name}: ${mine.length} spells in book, expected ${exp.spellbook}`);
      if ( !book && mine.length !== want && !res.notes.some(n => n.startsWith(c.name)) ) res.problems.push(`${c.name}: ${mine.length} spells, expected ${want}`);
      if ( prepared > want ) res.problems.push(`${c.name}: ${prepared} prepared, limit ${want}`);
      const tooHigh = mine.filter(i => i.system.level > exp.maxLevel).map(i => i.name);
      if ( tooHigh.length ) res.problems.push(`${c.name}: spells above level ${exp.maxLevel}: ${tooHigh.join(", ")}`);
      // dnd5e's own "Prepared X / Y".
      const clsItem = actor.classes[c.identifier];
      const casting = x => x?.system?.spellcasting?.progression && x.system.spellcasting.progression !== "none";
      const sheetMax = [clsItem, clsItem?.subclass].filter(casting).map(x => x.system.spellcasting.preparation?.max).find(v => v != null);
      if ( sheetMax != null && sheetMax !== want ) res.problems.push(`${c.name}: sheet limit ${sheetMax}, builder ${want}`);
      if ( exp.maxLevel > 0 && !(sys.spells[`spell${exp.maxLevel}`]?.max > 0) && !(sys.spells.pact?.max > 0) ) res.problems.push(`${c.name}: no level ${exp.maxLevel} slots`);
      res.summary[`${c.key}Spells`] = `${cantrips}c ${mine.length}s ${prepared}p / ${want}${book ? ` book ${exp.spellbook}` : ""} max L${exp.maxLevel}`;
    }
    for ( const x of expectCasters ) if ( !casters(actor, b.rules).some(c => c.key === x.key) ) res.problems.push(`${x.name}: builder caster missing on sheet`);
    // Unfilled open choices written onto features.
    const openLeft = actor.items.filter(i => i.flags?.["content-porter"]?.entry?.openChoice && !/\(.+\)$/.test(i.name)).map(i => i.name);
    if ( openLeft.length ) res.problems.push(`open choices not written: ${openLeft.join(", ")}`);
    // The sheet renders.
    try { await actor.sheet.render({ force: true }); await wait(600); await actor.sheet.close(); }
    catch(e) { res.problems.push(`sheet: ${e.message}`); }
    const realErrs = errs.filter(e => !e.startsWith("warn"));
    if ( realErrs.length ) res.problems.push(`notifications: ${realErrs.join("; ")}`);
    const warns = errs.filter(e => e.startsWith("warn"));
    if ( warns.length ) res.notes.push(...new Set(warns));
    if ( consoleErrs.length ) res.notes.push(`console: ${[...new Set(consoleErrs)].slice(0, 3).join(" | ")}`);
    mark("checked");
    res.ok = !res.problems.length;
  } catch(err) {
    res.problems.push(`crash: ${err.message}`);
    res.stack = err.stack?.split("\n").slice(0, 4).join(" | ");
  } finally {
    DialogV2.confirm = origConfirm;
    ui.notifications.error = origErr;
    ui.notifications.warn = origWarn;
    console.error = origConsole;
    try { await app?.close(); } catch {}
    if ( actor && !keep ) await actor.delete();
  }
  // Progress for long runs (the CLI stops waiting after two minutes): read the macro's flag.
  if ( scope?.runId ) await this.setFlag("world", "matrix", JSON.stringify({ runId: scope.runId, total: builds.length, results: out }));
}
return out;
