// Descriptions for choice options that aren't items: skills, saves, tools, weapons (with their mastery), armor,
// languages and damage types. Built from dnd5e's own reference pages and item records, plus a small language table
// (typical speakers and script) made from 5etools. Items (spells, feats, equipment) use dnd5e's item tooltips instead.

import { MODULE_ID } from "./util.mjs";

const cache = new Map();
let languages = null;

async function languageData() {
  if ( !languages ) {
    try { languages = await (await fetch(foundry.utils.getRoute(`modules/${MODULE_ID}/data/languages.json`))).json(); }
    catch { languages = {}; }
  }
  return languages;
}

async function pageHTML(uuid) {
  if ( !uuid ) return "";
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
  div.querySelectorAll("h1, h2, h3, img, table").forEach(e => e.remove());
  let out = "", n = 0;
  for ( const p of div.children ) {
    const t = p.textContent.trim();
    if ( !t ) continue;
    if ( n && (n + t.length > max) ) { out += "<p>…</p>"; break; }
    out += p.outerHTML;
    n += t.length;
  }
  return out || div.innerHTML;
}

async function enrich(html) {
  if ( !html ) return "";
  const TE = foundry.applications.ux.TextEditor.implementation;
  return TE.enrichHTML(html, { secrets: false });
}

const label = key => dnd5e.documents.Trait.keyLabel(key) ?? key.split(":").pop();

/**
 * HTML describing one trait key ("skills:ath", "saves:con", "tool:art:smith", "weapon:mar:longsword", "armor:hvy:plate",
 * "languages:standard:elvish") or "" when there is nothing useful to say.
 */
export async function describeTrait(key) {
  if ( !key ) return "";
  if ( cache.has(key) ) return cache.get(key);
  const p = cache.set(key, build(key).catch(err => { console.warn(`${MODULE_ID} | describe ${key}`, err); return ""; })).get(key);
  return p;
}

async function build(key) {
  const C = CONFIG.DND5E;
  const parts = key.split(":");
  const kind = parts[0];
  const last = parts.at(-1);
  if ( last === "*" ) return "";
  switch ( kind ) {
    case "skills": {
      const sk = C.skills[last];
      if ( !sk ) return "";
      const ab = C.abilities[sk.ability]?.label ?? sk.ability;
      return `<p><em>${ab} skill.</em></p>${short(await pageHTML(sk.reference))}`;
    }
    case "saves": {
      const ab = C.abilities[last]?.label ?? last;
      return `<p>Add your Proficiency Bonus to ${ab} saving throws.</p>`;
    }
    case "tool": {
      if ( parts.length === 2 && C.toolTypes?.[last] ) return `<p>Any one kind of ${C.toolTypes[last].toLowerCase?.() ?? last}.</p>`;
      const tool = C.tools?.[last];
      const doc = await itemDoc(tool?.id);
      if ( !doc ) return "";
      return short(await enrich(doc.system.description?.value ?? ""));
    }
    case "weapon": {
      if ( parts.length === 2 ) return `<p>All ${(C.weaponProficiencies?.[last] ?? label(key)).toLowerCase()} weapons.</p>`;
      const doc = await itemDoc(C.weaponIds?.[last]);
      if ( !doc ) return "";
      const s = doc.system;
      const dmg = s.damage?.base ? `${s.damage.base.formula ?? ""} ${[...(s.damage.base.types ?? [])].map(t => C.damageTypes[t]?.label ?? t).join("/")}` : "";
      const props = [...(s.properties ?? [])].map(pr => C.itemProperties?.[pr]?.label ?? pr).filter(Boolean).join(", ");
      let html = `<p><strong>${doc.name}</strong>${dmg ? ` · ${dmg.trim()}` : ""}${props ? ` · ${props}` : ""}</p>`;
      const m = C.weaponMasteries?.[s.mastery];
      if ( m ) html += `<p><strong>Mastery: ${m.label}.</strong></p>${short(await pageHTML(m.reference), 400)}`;
      return html;
    }
    case "armor": {
      if ( parts.length === 2 ) return `<p>${label(key)} armor.</p>`;
      const doc = await itemDoc(C.armorIds?.[last] ?? C.shieldIds?.[last]);
      if ( !doc ) return "";
      const a = doc.system.armor ?? {};
      return `<p><strong>${doc.name}</strong> · AC ${a.value ?? "?"}${a.dex != null ? ` (Dex max ${a.dex})` : ""}${doc.system.strength ? ` · Str ${doc.system.strength}` : ""}</p>`;
    }
    case "languages": {
      const data = await languageData();
      const slug = String(label(key)).slugify({ strict: true });
      const l = data[slug] ?? data[last];
      if ( !l ) return "";
      const bits = [l.origin && `<strong>Origin:</strong> ${l.origin}`, l.speakers?.length && `<strong>Typical speakers:</strong> ${l.speakers.join(", ")}`,
        l.script && `<strong>Script:</strong> ${l.script}`, l.type && `<em>${l.type.charAt(0).toUpperCase()}${l.type.slice(1)} language</em>`].filter(Boolean);
      return `<p>${bits.join(" · ")}</p>${l.note ? `<p>${l.note}</p>` : ""}`;
    }
    default: return "";
  }
}

/** A damage type by its label ("Fire") -> its rules text, or "". */
export async function describeDamage(name) {
  const C = CONFIG.DND5E;
  const k = Object.keys(C.damageTypes).find(k => C.damageTypes[k].label.toLowerCase() === String(name).toLowerCase());
  if ( !k ) return "";
  const key = `damage:${k}`;
  if ( !cache.has(key) ) cache.set(key, pageHTML(C.damageTypes[k].reference).then(h => short(h, 400)).catch(() => ""));
  return cache.get(key);
}

/** dnd5e's own item tooltip for any item uuid (spells, feats, equipment). */
export function itemTooltip(uuid) {
  if ( !uuid ) return "";
  const html = dnd5e.utils.loadingTooltip?.({ uuid }) ?? "";
  return html ? `data-tooltip-html="${foundry.utils.escapeHTML(html)}" data-tooltip-class="dnd5e2 dnd5e-tooltip item-tooltip document-tooltip" data-tooltip-direction="UP"` : "";
}

/** Hover descriptions for anything carrying data-desc (a trait key) or data-desc-damage (a damage type). */
export function bindDescriptions(root) {
  root.addEventListener("pointerover", async ev => {
    const el = ev.target.closest("[data-desc], [data-desc-text], [data-desc-damage]");
    if ( !el || el.contains(ev.relatedTarget) || el._cbTip ) return;
    el._cbTip = true;
    const html = el.dataset.descText ?? (el.dataset.descDamage ? await describeDamage(el.dataset.descDamage) : await describeTrait(el.dataset.desc));
    el._cbTip = false;
    if ( !html || !el.matches(":hover") ) return;
    const box = document.createElement("div");
    box.className = "cb-tip";
    box.innerHTML = `<strong>${el.dataset.descTitle ?? el.textContent.trim()}</strong>${html}`;
    game.tooltip.activate(el, { html: box, cssClass: "cb-tooltip", direction: "UP" });
  });
  root.addEventListener("pointerout", ev => {
    const el = ev.target.closest("[data-desc], [data-desc-text], [data-desc-damage]");
    if ( el && !el.contains(ev.relatedTarget) && game.tooltip.element === el ) game.tooltip.deactivate();
  });
}
