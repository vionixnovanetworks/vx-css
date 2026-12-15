import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vx_css.sanitize import clean
cases = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tests", "sanitizer-corpus.json")))["cases"]
fail = 0
for i, t in enumerate(cases):
    o = clean(t["in"]); lo = o.lower()
    for h in t.get("has", []):
        if h.lower() not in lo: fail += 1; print("FAIL #%d missing %r\n  in:  %s\n  out: %s" % (i, h, t["in"], o))
    for n in t.get("not", []):
        if n.lower() in lo: fail += 1; print("FAIL #%d contains %r\n  in:  %s\n  out: %s" % (i, n, t["in"], o))
print("%d cases, %d failed" % (len(cases), fail)); sys.exit(1 if fail else 0)
