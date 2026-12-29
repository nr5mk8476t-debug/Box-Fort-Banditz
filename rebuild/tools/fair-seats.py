# who earned what from where, by fort: python3 tools/fair-seats.py <file.jsonl>...   (each seed is one sample: its four matches share a city)
import json,sys
R=[json.loads(l) for f in sys.argv[1:] for l in open(f)]
N=['NW','NE','SE','SW'];n=len(R);print(n,list(R[0].keys()))
from collections import defaultdict
m=defaultdict(lambda:[0]*4)
for r in R:
  for h in r['hauls']:
    if h['end']=='home': m[h['shop']][h['by']]+=h['cash']
print('hauled $ home per match by seat');tot=[0]*4
for k,v in sorted(m.items(),key=lambda t:-sum(t[1])): print(f'{k:9}',*(f'{x/n:7.0f}' for x in v)); tot=[a+b for a,b in zip(tot,v)]
print('total    ',*(f'{x/n:7.0f}' for x in tot))
print('earned   ',*(f"{sum(r['earned'][s] for r in R)/n:7.0f}" for s in range(4)))
print('wins     ',*(f"{sum(r['win']==s for r in R):7}" for s in range(4)), ' rich:',*(sum(r['win']==s and r['how']=='rich' for r in R) for s in range(4)))
# earned excluding own char: paired by seed (each seat held each char once)
import statistics as st
by=defaultdict(list)
for r in R: by[r['seed']].append(r)
for s in range(4):
  d=[sum(r['earned'][s] for r in g)/len(g)-sum(sum(r['earned']) for r in g)/len(g)/4 for g in by.values()]
  print(N[s],f'{st.mean(d):+.0f} ± {st.stdev(d)/len(d)**.5:.0f} against the table, over {len(d)} seeds')
f=defaultdict(lambda:[0]*4)
for r in R:
  for k,v in r['from'].items():
    for s in range(4): f[k][s]+=v[s]
print('ALL money by source')
for k,v in sorted(f.items(),key=lambda t:-sum(t[1])): print(f'{k:9}',*(f'{x/n:7.0f}' for x in v))
