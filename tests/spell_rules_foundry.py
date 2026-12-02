"""Run the in-memory Foundry test (macro "Character Builder: Spell Rules Test") and compare with the rulebook.
Usage: python character-builder/tests/spell_rules_foundry.py <macro id>"""
import json, subprocess, sys
C = lambda b, c, L: (f"{b}.class.{c}", L)
S = lambda b, s: (f"{b}.subclass.{s}", 0)
BUILDS = [  # name, rules, items, expected slots, pact, expected casters {key: (cantrips, spells, spellbook, maxLevel)}
    ("Paladin 5 (2014)", "2014", [C("PHB14", "paladin", 5)], [4, 2], "", {"paladin": (0, 5, None, 2)}),
    ("Paladin 5 (2024)", "2024", [C("PHB24", "paladin", 5)], [4, 2], "", {"paladin": (0, 6, None, 2)}),
    ("Ranger 1 (2014)", "2014", [C("PHB14", "ranger", 1)], [], "", {"ranger": (0, 0, None, 0)}),
    ("Eldritch Knight 7 (2014)", "2014", [C("PHB14", "fighter", 7), S("PHB14", "fighter-eldritch-knight")], [4, 2], "", {"fighter": (2, 5, None, 2)}),
    ("Eldritch Knight 3 (2024)", "2024", [C("PHB24", "fighter", 3), S("PHB24", "fighter-eldritch-knight")], [2], "", {"fighter": (2, 3, None, 1)}),
    ("Arcane Trickster 3 (2014)", "2014", [C("PHB14", "rogue", 3), S("PHB14", "rogue-arcane-trickster")], [2], "", {"rogue": (2, 3, None, 1)}),
    ("Arcane Trickster 10 (2024)", "2024", [C("PHB24", "rogue", 10), S("PHB24", "rogue-arcane-trickster")], [4, 3], "", {"rogue": (3, 7, None, 2)}),
    ("Wizard 1 (2014)", "2014", [C("PHB14", "wizard", 1)], [2], "", {"wizard": (3, 4, 6, 1)}),
    ("Wizard 1 (2024)", "2024", [C("PHB24", "wizard", 1)], [2], "", {"wizard": (3, 4, 6, 1)}),
    ("Wizard 5 (2024)", "2024", [C("PHB24", "wizard", 5)], [4, 3, 2], "", {"wizard": (4, 9, 14, 3)}),
    ("Cleric 5 (2014)", "2014", [C("PHB14", "cleric", 5)], [4, 3, 2], "", {"cleric": (4, 8, None, 3)}),
    ("Bard 4 (2014)", "2014", [C("PHB14", "bard", 4)], [4, 3], "", {"bard": (3, 7, None, 2)}),
    ("Sorcerer 3 (2024)", "2024", [C("PHB24", "sorcerer", 3)], [4, 2], "", {"sorcerer": (4, 6, None, 2)}),
    ("Warlock 5 (2024)", "2024", [C("PHB24", "warlock", 5)], [], "2x L3", {"warlock": (3, 6, None, 3)}),
    ("Paladin 5 / Wizard 3 (2014)", "2014", [C("PHB14", "paladin", 5), C("PHB14", "wizard", 3)], [4, 3, 2], "",
     {"paladin": (0, 5, None, 2), "wizard": (3, 6, 10, 2)}),
    ("Paladin 5 / Wizard 3 (2024)", "2024", [C("PHB24", "paladin", 5), C("PHB24", "wizard", 3)], [4, 3, 3], "",
     {"paladin": (0, 6, None, 2), "wizard": (3, 6, 10, 2)}),
    ("Ranger 3 / Paladin 3 (2014)", "2014", [C("PHB14", "ranger", 3), C("PHB14", "paladin", 3)], [3], "",
     {"ranger": (0, 3, None, 1), "paladin": (0, 4, None, 1)}),
    ("Ranger 3 / Paladin 3 (2024)", "2024", [C("PHB24", "ranger", 3), C("PHB24", "paladin", 3)], [4, 3], "",
     {"ranger": (0, 4, None, 1), "paladin": (0, 4, None, 1)}),
    ("Warlock 3 / Sorcerer 3 (2014)", "2014", [C("PHB14", "warlock", 3), C("PHB14", "sorcerer", 3)], [4, 2], "2x L2",
     {"warlock": (2, 4, None, 2), "sorcerer": (4, 4, None, 2)}),
    ("Eldritch Knight 3 / Wizard 2 (2014)", "2014", [C("PHB14", "fighter", 3), S("PHB14", "fighter-eldritch-knight"), C("PHB14", "wizard", 2)], [4, 2], "",
     {"fighter": (2, 3, None, 1), "wizard": (3, 5, 8, 1)}),
]
SP = lambda *n: [f"PHB24.spell.{x}" for x in n]
PICKS = {  # build name -> (draft picks, expected {spell name: prepared})
    "Wizard 1 (2024)": ({"wizard": {"cantrips": SP("light", "mage-hand", "ray-of-frost"),
                                    "spells": SP("detect-magic", "feather-fall", "mage-armor", "magic-missile", "sleep", "thunderwave"),
                                    "copied": SP("shield"),
                                    "prepared": SP("mage-armor", "magic-missile", "shield", "sleep", "thunderwave")}},
                        {"Light": 1, "Mage Hand": 1, "Ray of Frost": 1, "Mage Armor": 1, "Magic Missile": 1, "Shield": 1, "Sleep": 1,
                         "Detect Magic": 0, "Feather Fall": 0, "Thunderwave": 0}),
}
mid = sys.argv[1]
args = {"builds": [{"name": n, "rules": r, "classes": items, **({"picks": PICKS[n][0]} if n in PICKS else {})} for n, r, items, *_ in BUILDS]}
p = subprocess.run(["fvtt-world-cli", "macro", "execute", "--macro-id", mid, "--args-json", json.dumps(args), "--timeout-ms", "110000", "--json"],
                   capture_output=True, text=True, encoding="utf-8", shell=True)
d = json.loads(p.stdout)
if not d.get("ok"):
    sys.exit(f"macro failed: {d.get('error')}")
res = {r["name"]: r for r in d["result"]["returned"]}
bad = 0
for n, r, items, slots, pact, exp in BUILDS:
    g = res.get(n, {})
    if g.get("error"):
        print(f"ERROR {n}: {g['error']}"); bad += 1; continue
    got_c = {c["key"]: (c["cantrips"], c["spells"], c["spellbook"], c["maxLevel"]) for c in g["casters"]}
    probs = []
    if g["slots"] != slots: probs.append(f"slots {g['slots']} vs {slots}")
    if g["pact"] != pact: probs.append(f"pact {g['pact']!r} vs {pact!r}")
    for k, v in exp.items():
        if got_c.get(k) != v: probs.append(f"{k} (cantrips, spells, book, max) {got_c.get(k)} vs {v}")
        # The sheet's "Prepared X / Y" limit must equal the builder's number (warlocks: pact casters still get a list size).
        if g.get("sheetMax", {}).get(k) != v[1]: probs.append(f"{k} sheet prepared limit {g.get('sheetMax', {}).get(k)} vs {v[1]}")
    if n in PICKS:
        got_w = {w["name"]: w["prepared"] for w in g.get("written") or []}
        if got_w != PICKS[n][1]: probs.append(f"prepared {got_w} vs {PICKS[n][1]}")
    print(("FAIL " if probs else "ok   ") + n + ("  " + "; ".join(probs) if probs else ""))
    bad += bool(probs)
print(f"{len(BUILDS) - bad}/{len(BUILDS)} builds match")
sys.exit(1 if bad else 0)
