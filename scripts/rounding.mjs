// Half-caster spell slots by each class's own rule set.
//
// dnd5e picks one rounding for the whole world: half casters (Paladin, Ranger) round UP in a modern (2024) world and
// DOWN only when the world uses legacy rules. This table mixes 2014 and 2024 characters, so a 2014 Ranger 1 got a
// spell slot and a 2014 Paladin 5 / Wizard 3 got 2024 multiclass slots. This hook decides per class item instead:
//   2014 class: round down when multiclassing; a single class rounds up from level 2 (no slots at level 1).
//   2024 class: round up.
// Classes without a rules version fall through to dnd5e's default.

export function registerSpellRounding() {
  Hooks.on("dnd5e.computeSpellProgression", (progression, actor, cls, spellcasting, count) => {
    if ( spellcasting?.progression !== "half" ) return;
    const rules = cls?.system?.source?.rules;
    if ( !["2014", "2024"].includes(rules) ) return;
    const levels = spellcasting.levels ?? 0;
    progression.spell += rules === "2024" ? Math.ceil(levels / 2) : Math.floor(levels / 2);
    // dnd5e's own single-class rule: a lone half caster uses its own table (rounded up), once it has any slots.
    if ( (count === 1) && progression.spell ) progression.spell = Math.ceil(levels / 2);
    return false;
  });
}
