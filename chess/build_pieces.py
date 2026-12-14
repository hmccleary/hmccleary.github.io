"""Builds pieces.js (piece sets as data URIs) from pieces/<set>/<wK..bP>.svg.
Sets come from the lichess-org/lila repository (public/piece):
cburnett (Colin M.L. Burnett, GPLv2+), merida (Armando Hernandez Marroquin, GPLv2+),
alpha (Eric Bentzen, free for personal use), california (Jerry S., CC BY-NC-SA 4.0),
maestro (sadsnake1, CC BY-NC-SA 4.0)."""
import base64, json, os
here = os.path.dirname(os.path.abspath(__file__))
SETS = ["cburnett", "merida", "alpha", "california", "maestro"]
out = {}
for s in SETS:
    out[s] = {p: "data:image/svg+xml;base64," + base64.b64encode(open(os.path.join(here, "pieces", s, p + ".svg"), "rb").read()).decode()
              for p in [c + t for c in "wb" for t in "KQRBNP"]}
open(os.path.join(here, "pieces.js"), "w").write("window.REPLINE_PIECES=" + json.dumps(out, separators=(",", ":")) + ";\n")
print(os.path.getsize(os.path.join(here, "pieces.js")), "bytes")
