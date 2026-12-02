"""Offline check of the Character Builder's spell numbers (scripts/spells.mjs casterAt/classMaxSpellLevel) against the rulebook tables.

Reads class/subclass scale values from porter-batches, replays the builder's logic, and compares per class level 1-20:
cantrips known, spells known/prepared (or spellbook size), highest spell level. Ability modifier is fixed at +3.

Usage: python character-builder/tests/spell_rules_check.py [--builder-js]   (exit code 1 when anything differs)
"""
import ast
import glob
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BATCHES = os.path.join(HERE, "..", "..", "porter-batches")
MOD = 3

# ---------------------------------------------------------------- reference tables (PHB 2014 / PHB 2024 / TCE / EFA)
R = lambda *v: list(v)
CANTRIPS = {
    "bard": [2] * 3 + [3] * 6 + [4] * 11, "cleric": [3] * 3 + [4] * 6 + [5] * 11, "druid": [2] * 3 + [3] * 6 + [4] * 11,
    "sorcerer": [4] * 3 + [5] * 6 + [6] * 11, "warlock": [2] * 3 + [3] * 6 + [4] * 11, "wizard": [3] * 3 + [4] * 6 + [5] * 11,
    "artificer": [2] * 9 + [3] * 4 + [4] * 7, "eldritch-knight": [0] * 2 + [2] * 7 + [3] * 11,
    "arcane-trickster": [0] * 2 + [2] * 7 + [3] * 11,   # picks: the table's 3/4 include Mage Hand, which is granted
    "paladin": [0] * 20, "ranger": [0] * 20,
}
KNOWN_2014 = {
    "bard": R(4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22),
    "sorcerer": R(2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15),
    "warlock": R(2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15),
    "ranger": R(0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11),
    "eldritch-knight": R(0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13),
}
KNOWN_2014["arcane-trickster"] = KNOWN_2014["eldritch-knight"]
PREP_2014 = {  # formula classes: prepared = level part + mod (min 1); paladin from level 2
    "cleric": lambda L: max(1, L + MOD), "druid": lambda L: max(1, L + MOD), "wizard": lambda L: max(1, L + MOD),
    "paladin": lambda L: 0 if L < 2 else max(1, L // 2 + MOD), "artificer": lambda L: max(1, L // 2 + MOD),
}
FULL24 = R(4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22)
HALF24 = R(2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15)
PREP_2024 = {
    "bard": FULL24, "cleric": FULL24, "druid": FULL24,
    "sorcerer": R(2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22),
    "wizard": R(4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25),
    "warlock": R(2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15),
    "paladin": HALF24, "ranger": HALF24, "artificer": HALF24,
    "eldritch-knight": R(0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13),
}
PREP_2024["arcane-trickster"] = PREP_2024["eldritch-knight"]


def max_level_ref(kind, L, rules):
    if kind == "full":
        return min(9, math.ceil(L / 2))
    if kind == "pact":
        return min(5, math.ceil(L / 2))
    if kind == "half":
        if rules == "2014" and L < 2:
            return 0
        return [0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5][L]
    if kind == "artificer":
        return [0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5][L]
    if kind == "third":
        return 0 if L < 3 else 1 if L < 7 else 2 if L < 13 else 3 if L < 19 else 4
    raise KeyError(kind)


KIND = {"bard": "full", "cleric": "full", "druid": "full", "sorcerer": "full", "wizard": "full", "warlock": "pact", "paladin": "half",
        "ranger": "half", "artificer": "artificer", "eldritch-knight": "third", "arcane-trickster": "third"}

# ---------------------------------------------------------------- builder replay (keep in step with scripts/spells.mjs)
SLOT_ROWS = [len(r) for r in [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
                              [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
                              [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1],
                              [4, 3, 3, 3, 3, 2, 2, 1, 1]]]


def builder_max_level(prog, L, rules):
    """Mirror of classMaxSpellLevel()."""
    r24 = rules == "2024"
    if prog == "full":
        cl = L
    elif prog == "half":
        cl = math.ceil(L / 2) if r24 else (0 if L < 2 else BUILDER_HALF14(L))
    elif prog == "artificer":
        cl = math.ceil(L / 2)
    elif prog == "third":
        cl = 0 if L < 3 else BUILDER_THIRD14(L)
    else:
        cl = L
    return 0 if cl < 1 else SLOT_ROWS[min(cl, 20) - 1]


BUILDER_HALF14 = lambda L: math.ceil(L / 2)
BUILDER_THIRD14 = lambda L: math.ceil(L / 3)


def scale_at(scales, rx, L):
    for s in scales:
        if re.search(rx, s["id"]):
            v = s.get("values") or {}
            best = None
            for k, val in sorted(((int(k), val) for k, val in v.items())):
                if k <= L:
                    best = val
            return int(best or 0) if not isinstance(best, dict) else int(best.get("value", 0))
    return None


def load():
    ents = []
    for f in glob.glob(os.path.join(BATCHES, "*", "batches", "*.json")):
        try:
            d = json.load(open(f, encoding="utf-8"))
        except Exception:
            continue
        if isinstance(d, dict):
            ents += [e for e in d.get("entries", []) if isinstance(e, dict) and e.get("type") in ("class", "subclass")]
    return ents


def lit(v):
    return ast.literal_eval(v) if isinstance(v, str) else v


def builder_numbers(cls_scales, sub_scales, prog, ident, L, rules):
    scales = (cls_scales or []) + (sub_scales or [])
    spells = scale_at(scales, r"prepared|spells-known|^known", L)
    if spells is None:
        half = L // 2 if prog in ("half", "artificer") else L // 3 if prog == "third" else L
        spells = 0 if prog == "half" and L < 2 else max(1, half + MOD)
    exact = [s for s in scales if s["id"] == "cantrips"]
    cantrips = scale_at(exact or scales, r"cantrip", L) or 0
    book = 6 + 2 * (L - 1) if ident in ("wizard", "mage") else None
    ml = min(5, math.ceil(L / 2)) if prog == "pact" else builder_max_level(prog, L, rules)
    return cantrips, spells, book, ml


def main():
    ents = load()
    by_id = {e["id"]: e for e in ents}
    rows, bad = [], 0
    targets = []
    for e in ents:
        if e["type"] == "class" and e["id"].split(".")[0] in ("PHB14", "PHB24", "TCE", "EFA") and lit(e.get("spellcasting")):
            targets.append((e, None, e["identifier"]))
        if e["type"] == "subclass" and lit(e.get("spellcasting")) and e["id"].split(".")[0] in ("PHB14", "PHB24"):
            parent = next((c for c in ents if c["type"] == "class" and c["identifier"] == e["parentClass"] and c["id"].split(".")[0] == e["id"].split(".")[0]), None)
            targets.append((parent, e, e["identifier"]))
    for cls, sub, key in targets:
        rules = (sub or cls).get("rules") or ("2024" if "24" in cls["id"] else "2014")
        sc = lit((sub or cls)["spellcasting"])
        prog = sc["progression"]
        name = (sub or cls)["id"]
        ref_kind = KIND[key]
        for L in range(1, 21):
            if sub and L < 3:
                continue
            c, s, book, ml = builder_numbers(lit(cls.get("scales")), lit(sub.get("scales")) if sub else [], prog, cls["identifier"], L, rules)
            if key == "wizard" and rules == "2014":
                exp_s = None   # 2014 wizard: spellbook is the pick; prepared is formula (checked separately)
            elif rules == "2014":
                exp_s = KNOWN_2014[key][L - 1] if key in KNOWN_2014 else PREP_2014[key](L)
            else:
                exp_s = PREP_2024[key][L - 1]
            exp = {"cantrips": CANTRIPS[key][L - 1], "spells": exp_s, "maxLevel": max_level_ref(ref_kind, L, rules),
                   "spellbook": 6 + 2 * (L - 1) if key == "wizard" else None}
            got = {"cantrips": c, "spells": s, "maxLevel": ml, "spellbook": book}
            if key == "wizard" and rules == "2014":
                exp["spells"] = PREP_2014["wizard"](L)
            if key == "artificer" and rules == "2024" and L >= 14:
                pass
            diffs = {k: (got[k], exp[k]) for k in exp if exp[k] is not None and got[k] != exp[k]}
            if diffs:
                bad += 1
                rows.append(f"{name:45} L{L:<2} " + ", ".join(f"{k} builder {g} vs rules {x}" for k, (g, x) in diffs.items()))
    print("\n".join(rows) if rows else "all spell numbers match")
    print(f"{len(targets)} casters checked, {bad} class-levels differ")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
