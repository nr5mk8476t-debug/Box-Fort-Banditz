# RB39.2: adds up tools/fair-lab.ts. python3 tools/fair-report.py <file.jsonl> [...]
import json, sys, math, statistics as st, collections as C
for f in sys.argv[1:]:
    R = [json.loads(l) for l in open(f) if l[0] == '{']; n = len(R); F = ['NW', 'NE', 'SE', 'SW']; W = C.Counter(r['win'] for r in R); w = [W.get(i, 0) for i in range(4)]; e = sum(w) / 4; chi = sum((x - e) ** 2 / e for x in w) if e else 0
    # (upper tail of chi-squared with three degrees of freedom)
    p = math.erfc(math.sqrt(chi / 2)) + math.sqrt(2 * chi / math.pi) * math.exp(-chi / 2)
    print(f"== {f.split('/')[-1]}: {n} matches, {len({r['seed'] for r in R})} seeds; minutes median {st.median(r['mins'] for r in R)}; {dict(C.Counter(r['how'] for r in R))}; books wrong {sum(r['bad'] > 0 for r in R)}")
    print("   wins", dict(zip(F, w)), f"(chance alone does this or worse {p*100:.0f} times in 100); by character", dict(C.Counter(r['who'][r['win']] for r in R if r['win'] >= 0)))
    for k, name in (('earned', 'earned $'), ('lv', 'fort level'), ('taken', 'prizes taken'), ('home', 'prizes home'), ('pockets', 'pocket things home'), ('nabs', 'caught by staff'), ('busts', 'arrests'), ('jail', 'seconds in jail')):
        v = [[r[k][i] for r in R] for i in range(4)]; m = [st.mean(x) for x in v]; se = [st.stdev(x) / math.sqrt(n) if n > 1 else 0 for x in v]; print(f"   {name:20s}", '  '.join(f"{F[i]} {m[i]:7.1f} ±{se[i]:.1f}" for i in range(4)), f"  widest gap {(max(m)-min(m))/max(1e-9,max(m))*100:.0f}%")
    H = C.defaultdict(list); [H[h['shop']].append(h) for r in R for h in r['hauls']]; V = C.Counter(); [V.update(r['visits']) for r in R]; T = sum(sum(sum(v) for v in r['from'].values()) for r in R)
    print("   shop         visits  prizes taken  got home  average $  what stopped the rest"); 
    for s in sorted(set(H) | set(V), key=lambda s: -V[s]):
        l = H[s]; c = C.Counter(h['end'] for h in l); print(f"   {s:12s} {V[s]/n:5.1f}  {len(l)/n:8.2f}   {c['home']/len(l)*100 if l else 0:6.0f}%  {st.mean(h['cash'] for h in l) if l else 0:8.0f}   {', '.join(f'{k} {v/len(l)*100:.0f}%' for k, v in c.most_common() if k != 'home')}   | share of all money {sum(sum(r['from'].get(s, [0])) for r in R)/T*100:.1f}%")
