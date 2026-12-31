#!/usr/bin/env python3
"""RB41: adds up the matches tools/scarcity-lab.ts played. python3 tools/scarcity-report.py <dir of plan-seed.jsonl>  -> a markdown table.
Every number is per match or per player unless it says otherwise; +- is half the width of a 95% interval of the mean over matches."""
import glob, json, math, os, sys
from statistics import mean, stdev, median
rows = {}
for f in sorted(glob.glob(os.path.join(sys.argv[1], "*.jsonl"))):
    for l in open(f):
        if l.strip(): r = json.loads(l); rows.setdefault(r["plan"], []).append(r)
ci = lambda v: 1.96 * stdev(v) / math.sqrt(len(v)) if len(v) > 1 else 0
avg = lambda v, d=1: f"{mean(v):.{d}f} ± {ci(v):.{d}f}"
flat = lambda R, k: [mean(r[k]) for r in R]
def lead(r): m = sorted(r["earned"], reverse=True); return m[0] / max(1, sum(m))
def lv(n): 
    def f(R):
        v = [r["lvAt"][s][n] for r in R for s in range(4) if len(r["lvAt"][s]) > n and r["lvAt"][s][n]]
        return f"{median(v)/60:.1f} min ({len(v)*100//(4*len(R))}% get there)" if v else "nobody"
    return f
T = [("matches", lambda R: str(len(R))),
 ("won by getting rich / by the bell", lambda R: f"{sum(r['how']=='rich' for r in R)} / {sum(r['how']!='rich' for r in R)}"),
 ("length (min)", lambda R: avg([r["mins"] for r in R])),
 ("earned, each player ($)", lambda R: avg(flat(R, "earned"), 0)),
 ("the winner's share of all the money", lambda R: avg([100*lead(r) for r in R], 0) + "%"),
 ("players who earn under $500", lambda R: avg([sum(e < 500 for e in r["earned"]) for r in R])),
 ("fort 3 reached (median)", lv(3)), ("fort 5 reached (median)", lv(5)),
 ("shops gone into, each", lambda R: avg(flat(R, "visits"))), ("different shops, each", lambda R: avg(flat(R, "places"))),
 ("left with nothing (% of visits)", lambda R: avg([100*sum(r["empty"])/max(1, sum(r["visits"])) for r in R])+"%"),
 ("things picked up, each", lambda R: avg(flat(R, "took"), 0)), ("trips home, each", lambda R: avg(flat(R, "homes"))),
 ("a trip home is worth ($)", lambda R: avg([sum(r["home$"])/max(1, sum(r["homes"])) for r in R], 0)),
 ("big things got home, each", lambda R: avg(flat(R, "bigHome"))),
 ("salvaged at Steve's, each", lambda R: avg(flat(R, "scrapped"))),
 ("from bins and finds, each", lambda R: avg(flat(R, "street"))),
 ("longest wait between two things (s)", lambda R: avg(flat(R, "dry"), 0)),
 ("prizes still standing at nightfall", lambda R: avg(flat(R, "left"))),
 ("arrived for a prize that had just gone", lambda R: avg([r["late"] for r in R])),
 ("two players in one shop", lambda R: avg([r["sameShop"] for r in R])), ("met in the street", lambda R: avg([r["meets"] for r in R])),
 ("near somebody hauling a prize", lambda R: avg([r["eyeing"] for r in R])),
 ("arrests, each", lambda R: avg(flat(R, "busts"))), ("rules broken (sim.check)", lambda R: str(sum(r["bad"] for r in R)))]
P = sorted(rows); print("| | " + " | ".join(P) + " |\n|---|" + "---|" * len(P))
for name, f in T: print(f"| {name} | " + " | ".join(f(rows[p]) for p in P) + " |")
