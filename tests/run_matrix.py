"""Run the build matrix (macro "Character Builder: Build Matrix") and write a checklist.
Usage: python run_matrix.py <macro id> [--rules 2024|2014] [--class name] [--levels 1,3,5] [--keep] [--out file]"""
import json, subprocess, sys, argparse, time, os
ap = argparse.ArgumentParser()
ap.add_argument("mid"); ap.add_argument("--rules"); ap.add_argument("--cls"); ap.add_argument("--levels", default="1,3,5,11,12")
ap.add_argument("--keep", action="store_true"); ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "build-matrix-results.json"))
ap.add_argument("--extra")  # json list of extra builds
a = ap.parse_args()

def cli(args, inp=None, timeout=600):
    p = subprocess.run(["fvtt-world-cli", *args], input=inp, capture_output=True, text=True, encoding="utf-8", shell=True, timeout=timeout)
    return json.loads(p.stdout) if p.stdout.strip().startswith("{") else {"ok": False, "error": p.stderr or p.stdout}

def run(builds):
    run_id = f"r{time.time():.0f}"
    cli(["--timeout-ms", "15000", "macro", "execute", "--macro-id", a.mid, "--args-json", json.dumps({"builds": builds, "keep": a.keep, "runId": run_id}),
         "--macro-timeout-ms", "300000", "--json"])
    t0 = time.time()
    while time.time() - t0 < 1800:
        time.sleep(5)
        m = cli(["macro", "get", "--macro-id", a.mid, "--json"])
        raw = (((m.get("result") or {}).get("macro") or {}).get("flags") or {}).get("world", {}).get("matrix")
        if not raw: continue
        st = json.loads(raw)
        if st.get("runId") == run_id and len(st["results"]) >= st["total"]:
            return st["results"]
    return [{"name": b["name"], "ok": False, "problems": ["timed out"]} for b in builds]

CLASSES = {"2024": "PHB24", "2014": "PHB14"}
NAMES = ["barbarian", "bard", "cleric", "druid", "fighter", "monk", "paladin", "ranger", "rogue", "sorcerer", "warlock", "wizard"]
levels = [int(x) for x in a.levels.split(",")]
builds = []
for rules, book in CLASSES.items():
    if a.rules and a.rules != rules: continue
    for i, n in enumerate(NAMES):
        if a.cls and a.cls != n: continue
        uuid = f"Compendium.world.{book.lower()}-classes.Item.{n}"
        for j, L in enumerate(levels):
            builds.append({"name": f"{n.capitalize()} {L} ({rules})", "rules": rules, "cls": n, "book": book, "level": L, "seed": i + j})
if a.extra: builds += json.loads(a.extra)
print(len(builds), "builds")
for b in builds:
    if "classes" not in b:
        b["classes"] = [{"id": f"{b['book']}.class.{b['cls']}", "levels": b["level"]}]
results = []
t0 = time.time()
i = 0
while i < len(builds):
    chunk = builds[i:i + 6]
    r = run(chunk)
    results += r
    for x in r:
        print(("PASS " if x.get("ok") else "FAIL ") + x["name"], "|", "; ".join(x.get("problems", []))[:400], ("| notes: " + "; ".join(x.get("notes", []))[:300]) if x.get("notes") else "")
    i += 6
prev = []
if os.path.exists(a.out):
    prev = [x for x in json.load(open(a.out, encoding="utf-8")) if x["name"] not in {r["name"] for r in results}]
json.dump(prev + results, open(a.out, "w", encoding="utf-8"), indent=1)
print(f"{sum(1 for x in results if x.get('ok'))}/{len(results)} pass in {time.time()-t0:.0f}s")
