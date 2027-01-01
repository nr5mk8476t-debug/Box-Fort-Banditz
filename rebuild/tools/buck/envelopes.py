#!/usr/bin/env python3
# RB43.1, RB43.2 (Take 2): BUCK BOXLEY's clips, measured once, here, so that nothing has to listen to him while you play: how long each really is, how loud, and a mouth track (16 numbers a second, 0 shut to 9 wide). Checks every file against the manifest's fingerprint as it goes.
#   python3 rebuild/tools/buck/envelopes.py      (from the repository's root; needs ffmpeg)   writes rebuild/src/sim/buckclips.ts
import hashlib, json, math, struct, subprocess
D = 'assets/audio/rb43-2/'; RATE, HZ = 16000, 16; M = json.load(open(D + 'manifest.json')); out = []; bad = []
for c in M['clips']:
    f = D + c['file']
    if hashlib.sha256(open(f, 'rb').read()).hexdigest() != c['sha256']: bad.append(c['id'] + ' is not the file in the manifest')
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True).stdout; n = len(raw) // 2
    if n < RATE // 2: bad.append(c['id'] + ' does not decode'); continue
    x = struct.unpack('<%dh' % n, raw[:n * 2]); step = RATE // HZ; rms = [math.sqrt(sum(v * v for v in x[i:i + step]) / step) / 32768 for i in range(0, n - step, step)]
    loud = sorted(rms)[int(len(rms) * 0.9)]; floor = sorted(rms)[int(len(rms) * 0.08)]; env = ''.join(str(max(0, min(9, round(9 * ((r - floor * 1.3) / max(1e-6, loud - floor)) ** 0.8 if r > floor * 1.3 else 0)))) for r in rms)
    active = [r for r in rms if r > loud * 0.2]; level = math.sqrt(sum(r * r for r in active) / len(active)); ms = round(n / RATE * 1000)
    if abs(ms - c['durationMs']) > 160: bad.append(f"{c['id']} is {ms} ms, the manifest says {c['durationMs']}")
    out.append({'id': c['id'], 'event': c['event'], 'says': c['subtitle'], 'ms': ms, 'shared': c['scope'] == 'shared', 'rank': c['priority'], 'db': round(20 * math.log10(level), 1), 'env': env})
mid = sorted(o['db'] for o in out)[len(out) // 2]
for o in out: o['gain'] = round(min(1.8, max(0.55, 10 ** ((mid - o['db']) / 20))), 2); del o['db']
open('rebuild/src/sim/buckclips.ts', 'w').write('// Written by tools/buck/envelopes.py from assets/audio/tnn/buck-v1/manifest.json. Don\'t edit it by hand.\nexport interface Clip { id: string; /** what it is about */ event: string; /** word for word */ says: string; ms: number; /** the host picks it, for everybody */ shared: boolean; rank: string; /** his mouth, 16 numbers a second, 0 to 9 */ env: string; /** to bring them all to one loudness */ gain: number }\nexport const CLIPS: Clip[] = [\n' + ',\n'.join('  ' + json.dumps(o, ensure_ascii=False) for o in out) + ',\n];\n')
print(len(out), 'clips;', 'gains', min(o['gain'] for o in out), 'to', max(o['gain'] for o in out), '; longest', max(o['ms'] for o in out), 'ms;', 'all as the manifest says' if not bad else bad)
