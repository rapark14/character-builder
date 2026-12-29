"""Run given builds (JSON file) through the matrix macro. python run_builds.py <macro id> <builds.json> [--keep] [--only 0:10]

One build per call, sent on stdin (a long list doesn't fit on a Windows command line), printed as each one finishes.
"""
import json, shutil, subprocess, sys
mid, f = sys.argv[1], sys.argv[2]; keep = "--keep" in sys.argv
builds = json.load(open(f, encoding="utf-8"))
if "--only" in sys.argv:
    a, b = sys.argv[sys.argv.index("--only") + 1].split(":"); builds = builds[int(a or 0):int(b) if b else None]
exe = shutil.which("fvtt-world-cli")
def run(build):
    line = {"id": "b", "command": "macro.execute", "params": {"macroId": mid, "scope": {"args": {"builds": [build], "keep": keep}}, "timeoutMs": 110000}}
    p = subprocess.run([exe, "--timeout-ms", "115000", "exec", "--stdin"], input=json.dumps(line) + "\n", capture_output=True, text=True, encoding="utf-8")
    out = [json.loads(l) for l in p.stdout.splitlines() if l.startswith("{")]
    if out and out[0].get("ok") and out[0]["result"].get("returned"): return out[0]["result"]["returned"][0]
    return {"name": build["name"], "ok": False, "problems": ["no result: " + json.dumps(out[0].get("error") if out else p.stderr)[:400]], "notes": [], "summary": {}}
res = []
for b in builds:
    x = run(b); res.append(x)
    print(("PASS " if x["ok"] else "FAIL ") + x["name"], "|", "; ".join(x["problems"]), "|", "; ".join(x["notes"]), "|", json.dumps(x["summary"])[:300], flush=True)
print(f"{sum(x['ok'] for x in res)}/{len(res)} passed")
json.dump(res, open(f.replace(".json", "-results.json"), "w", encoding="utf-8"), indent=1)
