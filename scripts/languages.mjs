// 2024 starting languages: every character knows Common plus two standard languages (PHB 2024, character origins).
// Species and backgrounds don't grant these, so the builder asks for them as one step on the Species tab.

export const LANG_KEY = "origin|languages";

/** Standard languages as trait choice options ({ value: "languages:dwarvish", label }). */
export function standardLanguages() {
  const std = CONFIG.DND5E.languages?.standard;
  const kids = std?.children ?? {};
  return Object.entries(kids).map(([k, v]) => ({ value: `languages:${k}`, label: typeof v === "string" ? v : v?.label ?? k }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** The languages step for a previewed 2024 character, or null (2014 builds take languages from race and background). */
export function originLanguageChoice(actor, draft) {
  if ( draft?.rules !== "2024" || !actor ) return null;
  const known = new Set(actor.system?.traits?.languages?.value ?? []);
  const options = standardLanguages().filter(o => o.value !== "languages:common" && !known.has(o.value.slice(10)));
  const allowed = new Set(options.map(o => o.value));
  const picked = (draft.choices?.[LANG_KEY] ?? []).filter(v => allowed.has(v)).slice(0, 2);
  return { key: LANG_KEY, tab: "species", level: 0, kind: "trait", type: "Trait", count: 2, picked, options,
    title: "Languages", itemName: "Character origin", hint: "Every character knows Common and two standard languages of your choice.",
    grants: [{ value: "languages:common", label: "Common" }] };
}

/** Language keys the step adds: Common plus the picks. */
export function originLanguageKeys(draft) {
  if ( draft?.rules !== "2024" ) return [];
  return ["common", ...(draft.choices?.[LANG_KEY] ?? []).map(v => String(v).split(":").pop())];
}

/** Add them to a preview actor (in memory) or a real actor (saved). */
export async function addOriginLanguages(actor, draft, { preview = false } = {}) {
  const add = originLanguageKeys(draft);
  if ( !actor || !add.length ) return;
  const cur = [...(actor.system?.traits?.languages?.value ?? [])];
  const next = [...new Set([...cur, ...add])];
  if ( next.length === cur.length ) return;
  if ( preview ) { actor.updateSource({ "system.traits.languages.value": next }); actor.reset?.(); }
  else await actor.update({ "system.traits.languages.value": next });
}
