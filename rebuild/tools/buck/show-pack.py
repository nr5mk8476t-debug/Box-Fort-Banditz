#!/usr/bin/env python3
# RB43.4: the show's recordings (BUCK, Voice A), measured once, here, so that nothing has to listen to him while you play: for every cue in src/cues/manifest.json marked `recorded`, how long the file really is, a mouth track (16 numbers a second, 0 shut to 9 wide) and the gain that brings them all to one loudness.
# The words, the captions' times and his faces are written by hand in the manifest (the word times came from an offline aligner, checked against the silences).     python3 rebuild/tools/buck/show-pack.py   (from the repository's root; needs ffmpeg)
import json, math, struct, subprocess
P = 'rebuild/src/cues/manifest.json'; M = json.load(open(P)); D = M['folder'] + '/'; RATE, HZ = 16000, 16; done = []
for c in M['cues']:
    if c['status'] != 'recorded': c.pop('env', None); c.pop('gain', None); continue
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', D + c['file'], '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True, check=True).stdout; n = len(raw) // 2; x = struct.unpack('<%dh' % n, raw[:n * 2]); step = RATE // HZ
    rms = [math.sqrt(sum(v * v for v in x[i:i + step]) / step) / 32768 for i in range(0, n - step + 1, step)]; s = sorted(rms); loud, floor = s[int(len(s) * .9)], min(s[int(len(s) * .08)], s[int(len(s) * .9)] * .05)
    real = round(n / RATE * 1000); c['ms'] = c['ms'] if abs(c['ms'] - real) < 70 else real; # (an mp3 carries a few hundredths of a second of nothing at its end: the sheet's own length stands)
    c['env'] = ''.join(str(max(0, min(9, round(9 * ((r - floor * 1.3) / max(1e-6, loud - floor)) ** .8 if r > max(.004, floor * 1.3) else 0)))) for r in rms) if c['says'][:1] != '[' else ''
    act = [r for r in rms if r > loud * .2]; done.append((c, 20 * math.log10(math.sqrt(sum(r * r for r in act) / len(act)))))
mid = sorted(d for _, d in done)[len(done) // 2]
for c, d in done: c['gain'] = round(min(1.6, max(.6, 10 ** ((mid - d) / 20))), 2)
json.dump(M, open(P, 'w'), ensure_ascii=False, indent=1); open(P, 'a').write('\n'); print(len(done), 'recorded;', ', '.join(f"{c['id']} {c['ms']} ms x{c['gain']}" for c, _ in done))
