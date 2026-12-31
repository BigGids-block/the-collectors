#!/usr/bin/env python3
"""Build site/proof.json from editorial/proof/grades-*.txt.

One line per story:  index-or-id | grade 1-4 | who recorded the result | safe to say | don't claim | outcome | tags
  grade    4 on the public record, 3 seen from outside, 2 the brand's own numbers, 1 no measured result
  outcome  $ sales, users or money   b something people did or said in a poll   v attention only   0 nothing measured
  tags     c next to no paid media, e names an enemy, w admits a weakness or unflattering truth, p the public takes part,
           a an act or object rather than an advert, n barely mentions the product, r takes on a rival by name
"""
import glob, json, os, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
S = json.load(open(os.path.join(root, "site", "stories.json")))
ids = {s["id"] for s in S}
out, bad = {}, []
for f in sorted(glob.glob(os.path.join(root, "editorial", "proof", "grades-*.txt"))):
    for n, line in enumerate(open(f), 1):
        line = line.rstrip("\n")
        if not line or line.startswith("#"):
            continue
        p = [x.strip() for x in line.split("|")]
        if len(p) != 7:
            bad.append(f"{f}:{n} has {len(p)} fields"); continue
        if p[0] not in ids:
            bad.append(f"{f}:{n} unknown story {p[0]}"); continue
        if p[0] in out: bad.append(f"{f}:{n} {p[0]} graded twice")
        if p[1] not in "1234" or p[5] not in "$bv0" or set(p[6]) - set("cewpanr"): bad.append(f"{f}:{n} bad codes")
        if (p[1] == "1") != (p[5] == "0") and p[5] == "0" and p[1] != "3": bad.append(f"{f}:{n} grade {p[1]} with outcome 0")
        out[p[0]] = {"g": int(p[1]), "by": p[2], "say": p[3], "not": p[4], "o": p[5], "t": p[6]}
bad += [f"no grade for {i}" for i in ids if i not in out]
if bad: sys.exit("\n".join(bad))
json.dump({s["id"]: out[s["id"]] for s in S}, open(os.path.join(root, "site", "proof.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "stories graded")
