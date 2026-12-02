"""Run given builds (JSON file) through the matrix macro. python run_builds.py <macro id> <builds.json> [--keep]"""
import json, sys, time, subprocess
mid, f = sys.argv[1], sys.argv[2]; keep = "--keep" in sys.argv
def cli(args):
    p = subprocess.run(["fvtt-world-cli", *args], capture_output=True, text=True, encoding="utf-8", shell=True)
    return json.loads(p.stdout) if p.stdout.strip().startswith("{") else {}
builds = json.load(open(f)); run_id = f"r{time.time():.0f}"
cli(["--timeout-ms", "15000", "macro", "execute", "--macro-id", mid, "--args-json", json.dumps({"builds": builds, "keep": keep, "runId": run_id}), "--macro-timeout-ms", "300000", "--json"])
while True:
    time.sleep(5)
    raw = (((cli(["macro", "get", "--macro-id", mid, "--json"]).get("result") or {}).get("macro") or {}).get("flags") or {}).get("world", {}).get("matrix")
    st = json.loads(raw) if raw else {}
    if st.get("runId") == run_id and len(st["results"]) >= st["total"]: break
for x in st["results"]:
    print(("PASS " if x["ok"] else "FAIL ") + x["name"], "|", "; ".join(x["problems"]), "|", "; ".join(x["notes"]), "|", json.dumps(x["summary"])[:300])
json.dump(st["results"], open(f.replace(".json", "-results.json"), "w"), indent=1)
