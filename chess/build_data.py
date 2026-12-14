"""Builds data.js (slim copy of the repertoire) for the trainer page.
Run: python3 build_data.py  (from anywhere)"""
import json, os
here = os.path.dirname(os.path.abspath(__file__))
src = json.load(open(os.path.join(here, "..", "repertoire", "opening_lines.json")))
out = []
for o in src["openings"]:
    out.append(dict(id=o["id"], name=o["name"], eco=o["eco"], side=o["side"],
        root=o["root_moves_san"], desc=o["description"],
        lines=[dict(id=l["id"], name=l["name"], san=l["moves_san"], uci=l["moves_uci"], notes=l["notes"]) for l in o["lines"]]))
with open(os.path.join(here, "data.js"), "w") as f:
    f.write("window.REPLINE_DATA=" + json.dumps(out, separators=(",", ":"), ensure_ascii=False) + ";\n")
print(sum(len(o["lines"]) for o in out), "lines")
