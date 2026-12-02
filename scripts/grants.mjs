// GM grants: feats, items, proficiencies and ability increases outside the normal rules.
// Items are added with a grant flag (the builder never removes them on rebuild). Proficiencies and
// ability increases live in one "GM Grants" effect on the actor, which survives rebuilds and level ups.

import { MODULE_ID, ABILITIES, abilityLabel, esc } from "./util.mjs";
import { log } from "./levelup.mjs";
import { allFeats } from "./content.mjs";

const { DialogV2 } = foundry.applications.api;
const MODES = CONST.ACTIVE_EFFECT_MODES;

export async function grantDialog(actor) {
  const C = CONFIG.DND5E;
  const rules = actor.items.find(i => i.type === "class")?.system?.source?.rules || "2024";
  const feats = await allFeats(rules);
  const subtype = f => CONFIG.DND5E.featureTypes?.feat?.subtypes?.[f.system?.type?.subtype] ?? "";
  const opt = (v, l) => `<option value="${esc(v)}">${esc(l)}</option>`;
  const skills = Object.entries(C.skills).map(([k, s]) => opt(k, s.label)).join("");
  const tools = Object.keys(C.toolIds ?? {}).map(k => opt(k, dnd5e.documents.Trait.keyLabel(`tool:${k}`) ?? k)).join("");
  const langs = Object.entries(C.languages ?? {}).flatMap(([k, v]) => v.children ? Object.entries(v.children).map(([k2, v2]) => opt(k2, v2.label ?? v2)) : [opt(k, v.label ?? v)]).join("");
  const content = `<div class="cb-grant">
    <label class="cb-field"><span>Grant</span><select name="kind">
      <option value="feat">A feat</option><option value="item">An item (drop it below)</option>
      <option value="skill">Skill proficiency</option><option value="expertise">Skill expertise</option>
      <option value="tool">Tool proficiency</option><option value="language">Language</option><option value="ability">Ability score increase</option>
    </select></label>
    <label class="cb-field" data-for="feat"><span>Feat</span><select name="feat">${feats.map(f => opt(f.uuid, `${f.name}${subtype(f) ? ` · ${subtype(f)}` : ""}${f.book ? ` (${f.book})` : ""}`)).join("")}</select></label>
    <label class="cb-field" data-for="item"><span>Item</span><input type="text" name="item" placeholder="Drag an item here, or paste its UUID"></label>
    <label class="cb-field" data-for="skill expertise"><span>Skill</span><select name="skill">${skills}</select></label>
    <label class="cb-field" data-for="tool"><span>Tool</span><select name="tool">${tools}</select></label>
    <label class="cb-field" data-for="language"><span>Language</span><select name="language">${langs}</select></label>
    <label class="cb-field" data-for="ability"><span>Ability</span><select name="ability">${ABILITIES.map(a => opt(a, abilityLabel(a))).join("")}</select>
      <select name="amount">${opt(1, "+1")}${opt(2, "+2")}</select></label>
    <label class="cb-field"><span>Reason (shown in the changelog)</span><input type="text" name="reason" placeholder="e.g. Blessing of the Argent Dawn"></label>
  </div>`;
  const result = await DialogV2.prompt({ classes: ["cui-app", "cui-dialog"],
    window: { title: `Grant to ${actor.name}`, icon: "fa-solid fa-gift" }, content,
    render: (event, dialog) => {
      const root = dialog.element ?? dialog;
      const kind = root.querySelector('[name="kind"]');
      const sync = () => root.querySelectorAll("[data-for]").forEach(el => { el.hidden = !el.dataset.for.split(" ").includes(kind.value); });
      kind.addEventListener("change", sync);
      sync();
      const drop = root.querySelector('[name="item"]');
      drop.addEventListener("dragover", ev => ev.preventDefault());
      drop.addEventListener("drop", ev => {
        ev.preventDefault();
        try { const data = JSON.parse(ev.dataTransfer.getData("text/plain")); if ( data.uuid ) drop.value = data.uuid; } catch { /* not a document */ }
      });
    },
    ok: { label: "Grant", icon: "fa-solid fa-gift", callback: (event, button) => Object.fromEntries(new FormData(button.form)) }
  });
  if ( !result ) return null;
  return applyGrant(actor, result);
}

async function grantsEffect(actor) {
  let eff = actor.effects.find(e => e.getFlag(MODULE_ID, "grants"));
  if ( !eff ) [eff] = await actor.createEmbeddedDocuments("ActiveEffect", [{ name: "GM Grants", img: "icons/sundries/gaming/chess-king-gold.webp",
    flags: { [MODULE_ID]: { grants: true } }, changes: [], description: "<p>Proficiencies and ability increases granted by the GM.</p>" }]);
  return eff;
}

export async function applyGrant(actor, g) {
  const reason = g.reason?.trim() || "no reason given";
  let what = "";
  if ( g.kind === "feat" || g.kind === "item" ) {
    const uuid = g.kind === "feat" ? g.feat : g.item?.trim();
    const doc = uuid ? await fromUuid(uuid) : null;
    if ( !doc || doc.documentName !== "Item" ) { ui.notifications.warn("That isn't an item."); return null; }
    const data = doc.toObject();
    delete data._id;
    data._stats = { ...(data._stats ?? {}), compendiumSource: doc.uuid };
    foundry.utils.setProperty(data, `flags.${MODULE_ID}.grant`, { reason, by: game.user.name, at: Date.now() });
    await actor.createEmbeddedDocuments("Item", [data]);
    what = doc.name;
  } else {
    const eff = await grantsEffect(actor);
    const changes = [...eff.changes];
    if ( g.kind === "skill" ) { changes.push({ key: `system.skills.${g.skill}.value`, mode: MODES.UPGRADE, value: "1" }); what = `${CONFIG.DND5E.skills[g.skill]?.label} proficiency`; }
    if ( g.kind === "expertise" ) { changes.push({ key: `system.skills.${g.skill}.value`, mode: MODES.UPGRADE, value: "2" }); what = `${CONFIG.DND5E.skills[g.skill]?.label} expertise`; }
    if ( g.kind === "tool" ) { changes.push({ key: `system.tools.${g.tool}.value`, mode: MODES.UPGRADE, value: "1" }); what = `${dnd5e.documents.Trait.keyLabel(`tool:${g.tool}`) ?? g.tool} proficiency`; }
    if ( g.kind === "language" ) { changes.push({ key: "system.traits.languages.value", mode: MODES.ADD, value: g.language }); what = `the ${dnd5e.documents.Trait.keyLabel(`languages:${g.language}`) ?? g.language} language`; }
    if ( g.kind === "ability" ) { changes.push({ key: `system.abilities.${g.ability}.value`, mode: MODES.ADD, value: String(g.amount) }); what = `+${g.amount} ${abilityLabel(g.ability)}`; }
    // The same proficiency granted twice adds nothing (ability increases do stack).
    const last = changes.at(-1);
    if ( g.kind !== "ability" && changes.slice(0, -1).some(c => c.key === last.key && String(c.value) === String(last.value)) ) {
      ui.notifications.warn(`${actor.name} already has ${what} from a grant.`);
      return null;
    }
    await eff.update({ changes });
  }
  const list = [...(actor.getFlag(MODULE_ID, "grants") ?? [])];
  list.push({ at: Date.now(), by: game.user.name, kind: g.kind, what, reason });
  await actor.setFlag(MODULE_ID, "grants", list);
  await log(actor, `GM granted ${what} (${reason}).`);
  ui.notifications.info(`Granted ${what} to ${actor.name}.`);
  return what;
}
