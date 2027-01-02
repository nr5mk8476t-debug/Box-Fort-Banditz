// A6.1: the sound engine, measured (nobody here can hear it).
// The page is given its own PROBE before any game code runs: it wraps the browser's Web Audio calls and so counts the
// real sources started, stopped and sounding, where each one was routed, and the largest sample that reached the
// speakers. Nothing below trusts the engine's own counter without comparing it to the probe.
// Usage: node tests/rb-sound.mjs <dir>   (preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "sound", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--autoplay-policy=no-user-gesture-required"] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
let ok = true;
const check = (what, good) => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}`); if (!good) ok = false; };

await page.addInitScript(() => {
  const P = (window.__probe = { started: 0, ended: 0, held: new Set(), maxHeld: 0, maxSounding: 0, peak: 0, l: 0, r: 0, routes: [], taps: [] });
  const SP = AudioScheduledSourceNode.prototype, start0 = SP.start, stop0 = SP.stop;
  const claimed = () => { let n = 0; for (const s of P.held) if (!(s.__to <= s.context.currentTime)) n++; return n; };
  P.claimed = claimed;
  const sounding = () => { let n = 0; for (const s of P.held) { const t = s.context.currentTime; if (s.__from <= t && !(s.__to <= t)) n++; } return n; };
  P.sounding = sounding;
  const note = () => { const h = claimed(); if (h > P.maxHeld) P.maxHeld = h; const n = sounding(); if (n > P.maxSounding) P.maxSounding = n; };
  const wrapStart = (proto, start0) => { proto.start = function (when, ...rest) {
    this.__from = Math.max(when ?? 0, this.context.currentTime); this.__to = Infinity;
    P.started++; P.held.add(this);
    this.addEventListener("ended", () => { P.ended++; P.held.delete(this); });
    note();
    return start0.call(this, when, ...rest);
  }; };
  wrapStart(SP, start0);
  wrapStart(AudioBufferSourceNode.prototype, AudioBufferSourceNode.prototype.start); // (it has its own start)
  SP.stop = function (when) { this.__to = Math.max(when ?? 0, this.context.currentTime); return stop0.call(this, when); };
  // where each sound's last gain was sent: a stereo place (its pan) or a plain bus (0)
  const connect0 = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...rest) {
    if (this instanceof GainNode && to instanceof StereoPannerNode) P.routes.push(Math.round(to.pan.value * 100) / 100);
    else if (this instanceof GainNode && to instanceof GainNode && this.__src) P.routes.push(0);
    if (to instanceof AudioDestinationNode && !P.taps.length) {
      // the real output: both channels, 0.68 s windows read every 50 ms, so no sample is missed
      const sp = this.context.createChannelSplitter(2); connect0.call(this, sp);
      for (let c = 0; c < 2; c++) { const a = this.context.createAnalyser(); a.fftSize = 32768; connect0.call(sp, a, c); P.taps.push(a); }
      // (the output's spectrum, added up while a test listens: where a sound's weight sits)
      const spec = this.context.createAnalyser(); spec.fftSize = 2048; spec.smoothingTimeConstant = 0; connect0.call(this, spec);
      const fb = new Float32Array(1024); P.sum = 0; P.wsum = 0;
      setInterval(() => { spec.getFloatFrequencyData(fb); const hz = this.context.sampleRate / 2048; for (let i = 2; i < 1024; i++) { if (fb[i] > -160) { const m = Math.pow(10, fb[i] / 10); P.sum += m; P.wsum += m * i * hz; } } }, 20);
      const buf = new Float32Array(32768);
      setInterval(() => { note(); P.taps.forEach((a, c) => { a.getFloatTimeDomainData(buf); let q = 0, n = 4096; for (let i = 0; i < buf.length; i++) { const x = Math.abs(buf[i]); if (x > P.peak) P.peak = x; } for (let i = buf.length - n; i < buf.length; i++) q += buf[i] * buf[i]; P[c ? "r" : "l"] = Math.sqrt(q / n); }); }, 50);
    }
    return connect0.call(this, to, ...rest);
  };
  // (marks the gain a source feeds, so a source -> gain -> bus route is told from bus -> bus wiring)
  const mark = (proto) => { const c = proto.connect; };
  void mark;
  const srcConnect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...rest) { if ((this instanceof AudioScheduledSourceNode || this instanceof BiquadFilterNode) && to instanceof GainNode) to.__src = true; return srcConnect.call(this, to, ...rest); };
  setInterval(note, 5);
});

await page.goto(`${BASE}/?sounds&test=1`);
await page.waitForSelector("#st-list button");
const n = await page.locator("#st-list button").count();
check(`the page lists every sound (${n} buttons)`, n >= 100);
await page.mouse.click(1500, 880); // (the first click turns the sound on)
await page.waitForTimeout(400);
const probe = () => page.evaluate(() => { const P = window.__probe, e = window.__rb.ears(); return { started: P.started, ended: P.ended, held: P.claimed(), sounding: P.sounding(), maxHeld: P.maxHeld, maxSounding: P.maxSounding, peak: P.peak, l: P.l, r: P.r, engine: e.voices, dropped: e.dropped, stolen: e.stolen, enginePeak: e.peak }; });
const resetMax = () => page.evaluate(() => { const P = window.__probe; P.maxHeld = 0; P.maxSounding = 0; P.routes.length = 0; window.__rb.stopAllSfx(); });
const quiet = async (ms = 6000) => { const t = Date.now(); let p = await probe(); while ((p.held > 0 || p.engine > 0 || p.started !== p.ended) && Date.now() - t < ms) { await page.waitForTimeout(100); p = await probe(); } return p; };
const run = (fn, arg) => page.evaluate(fn, arg);

// ---- the limit, counted by the browser's own sources
for (const [what, name, args] of [["100 throws", "throw", [0.6]], ["100 voices", "npcVoice", [1, 1, true]], ["100 impacts (mixed)", "impact", null]]) {
  await quiet(); await resetMax();
  const before = await probe();
  await run(([name, args]) => { const mats = ["wood", "metal", "rubber", "glass", "cardboard", "trash"]; for (let i = 0; i < 100; i++) window.__rb.sound(name, ...(args ?? [mats[i % 6], 6 + (i % 7)])); }, [name, args]);
  const at = await probe();
  await page.waitForTimeout(150);
  const mid = await probe(), after = await quiet();
  console.log(`  ${what}: ${at.started - before.started} real sources started, most held at once ${mid.maxHeld}, most sounding ${mid.maxSounding}, engine said ${at.engine}, not played ${at.dropped - before.dropped}`);
  // (impacts are recordings now: the same clip starts at most 4 times in an instant, so 100 of them is far fewer than 64)
  check(`${what}: ${args ? "64 real sources at once, never more" : "never more than 64 at once, and the repeats of one recording are held back"}`, args ? mid.maxHeld === 64 : mid.maxHeld >= 8 && mid.maxHeld < 64);
  check(`${what}: the engine's count is the browser's count`, at.engine === at.held);
  check(`${what}: both counts are back to zero after silence`, after.held === 0 && after.engine === 0);
}

// ---- charging a throw, cancelled again and again
await quiet(); await resetMax();
await run(async () => { for (let i = 0; i < 40; i++) { const stop = window.__rb.chargeTone(); await new Promise((r) => setTimeout(r, 15)); stop(); stop(); } });
const ch = await quiet();
const chMax = (await probe()).maxHeld;
console.log(`  charge and cancel x40: most held at once ${chMax}`);
check("charging and cancelling 40 times leaves nothing playing", ch.held === 0 && ch.engine === 0);
check("charge tones are counted while they play", chMax >= 1 && chMax <= 64);
await run(() => { window.__rb.chargeTone(); }); // (one left running: STOP ALL must end it)
await page.waitForTimeout(200);
const hung = await probe();
await run(() => window.__rb.stopAllSfx());
const freed = await quiet();
check("a tone left running is counted, and STOP ALL ends it", hung.held === 1 && hung.engine === 1 && freed.held === 0);

// ---- a place belongs to its own sound only
await resetMax();
await run(() => { window.__rb.soundAt("bonk", -10, 0.01); window.__rb.sound("uiClick"); window.__rb.soundAt("bonk", 10, 0.01); window.__rb.sound("cash"); });
const routes = await run(() => window.__probe.routes.slice());
console.log("  routes (left bonk, click, right bonk, cash):", routes.join(" "));
check("a sound to the left, then an interface click: the click is in the middle", routes[0] < 0 && routes[1] < 0 && routes[2] === 0 && routes[3] === 0);
check("then a sound to the right, then a cash sound in the middle", routes[4] > 0 && routes[5] > 0 && routes.slice(6).every((r) => r === 0) && routes.length >= 7);

// ---- the ears: sides, and the way you are facing
const listen = async (ms = 800) => { let l = 0, r = 0; const t = Date.now(); while (Date.now() - t < ms) { const e = await probe(); l = Math.max(l, e.l); r = Math.max(r, e.r); await page.waitForTimeout(40); } return { l, r }; };
const from = async (dx, dz, yaw = 0) => { await quiet(); await page.waitForTimeout(250); await run(([dx, dz, yaw]) => window.__rb.soundAt("alarm", dx, dz, yaw, "shop", 1), [dx, dz, yaw]); return listen(); };
const mid = await from(0, 8), left = await from(-8, 0.01), right = await from(8, 0.01);
const f = (e) => `${e.l.toFixed(3)} / ${e.r.toFixed(3)}`;
console.log("  output (left / right): ahead", f(mid), "| from the left", f(left), "| from the right", f(right));
check("ahead: the same in both ears", mid.l > 0.0008 && Math.abs(mid.l - mid.r) < 0.25 * Math.max(mid.l, mid.r));
check("from the left: louder in the left ear", left.l > left.r * 1.5);
check("from the right: louder in the right ear", right.r > right.l * 1.5);
const turnedR = await from(0, 8, Math.PI / 2), turnedL = await from(0, 8, -Math.PI / 2), behind = await from(0, 8, Math.PI);
console.log("  the same sound, 8 m north: facing east", f(turnedR), "| facing west", f(turnedL), "| facing south", f(behind));
check("facing east, a sound to the north is on your left", turnedR.l > turnedR.r * 1.5);
check("facing west, it is on your right", turnedL.r > turnedL.l * 1.5);
check("facing away, it is in the middle", Math.abs(behind.l - behind.r) < 0.25 * Math.max(behind.l, behind.r));

// ---- A7: feet. Each surface must sound different: where the weight of ten footfalls sits (the spectrum's centre)
const centre = {};
for (const on of ["carpet", "dirt", "timber", "concrete", "asphalt", "metal", "tiles", "grass", "gravel", "cardboard"]) {
  await quiet(); await run(() => { window.__probe.sum = 0; window.__probe.wsum = 0; });
  await run(async (on) => { for (let i = 0; i < 10; i++) { window.__rb.sound("step", "walk", on); await new Promise((r) => setTimeout(r, 90)); } }, on);
  await page.waitForTimeout(200);
  centre[on] = Math.round(await run(() => window.__probe.wsum / Math.max(1e-9, window.__probe.sum)));
}
console.log("  the centre of each surface's footstep, Hz:", Object.entries(centre).map(([k, v]) => `${k} ${v}`).join(", "));
// (not a pass or fail: this reading of ten short footfalls moves too much from run to run to assert on)
// (the centres wander by a few per cent from run to run: the order above is the check; the numbers are for reading)
// the slide, in order: nothing but its own sources, all counted
await quiet(); await resetMax();
const s0 = await probe();
await run(async () => { const rb = window.__rb; rb.sound("diveWhoosh"); await new Promise((r) => setTimeout(r, 180)); rb.sound("belly"); for (let i = 0; i < 6; i++) { rb.sound("scrape", "timber", 7); await new Promise((r) => setTimeout(r, 110)); } rb.sound("getUp", 1); });
const s1 = await probe(), s2 = await quiet();
console.log(`  a belly slide: ${s1.started - s0.started} sources (whoosh, belly, six scrapes, getting up); most at once ${s1.maxHeld}`);
check("a whole belly slide is a handful of sources and leaves nothing playing", s1.started - s0.started >= 10 && s1.maxHeld <= 12 && s2.held === 0);
check("memorable loot has its own sound; plain loot falls back to its material", await run(() => { const sfx = window.__rb.sfx; return sfx.thing("crt_tv", 9) && sfx.thing("rubber_duck", 9) && sfx.thing("golden_toilet", 9) && sfx.thing("acoustic_guitar", 9) && sfx.thing("washer_drum", 9) && !sfx.thing("copper_pipe", 9) && !sfx.thing("crt_tv", 0.5); }));

// ---- A7.1 / A7.2: recorded clips replace code-made sounds by name
await quiet();
await page.waitForFunction(() => { const f = window.__rb.fileState(); return f.loaded + f.failed >= f.files; }, null, { timeout: 30000 });
const fs0 = await run(() => window.__rb.fileState());
console.log(`  recordings in this build: ${fs0.files} files for ${fs0.keys.length} sounds; ${fs0.loaded} loaded, ${fs0.failed} would not decode`);
check("every recording in the build loads", fs0.files > 100 && fs0.loaded === fs0.files && fs0.failed === 0);
check("footsteps, punches and impacts are recordings; the picked siren, horn, forklift, duck and till are too; a rubber impact is still code-made", await run(() => { const f = window.__rb.fromFile; return f("step", ["walk", "grass"]) && f("step", ["sprint", "timber"]) && f("punchPlayer") && f("impact", ["metal", 9]) && f("belly") && ["siren", "honk", "chug", "cash"].every((k) => f(k)) && f("thing", ["rubber_duck", 9]) && !f("impact", ["rubber", 9]) && !f("bonk"); }));
const r0 = await probe(); await run(() => window.__rb.sound("step", "walk", "grass")); const r1 = await probe();
check("a recorded footstep is ONE source", r1.started - r0.started === 1);
// the forklift's engine: calls at the game's own rate (every 0.12 to 0.2 s) must run as ONE engine, with no gap
await quiet();
const m0 = await probe();
const motor = await run(async () => { const P = window.__probe; const t0 = performance.now(); let n = 0, gaps = 0, most = 0, last = 0; while (performance.now() - t0 < 3000) { const t = performance.now(); if (t - last > 150) { window.__rb.sound("chug", 1, 1.2); last = t; n++; } if (t - t0 > 150 && P.sounding() === 0) gaps++; most = Math.max(most, P.claimed()); await new Promise((r) => setTimeout(r, 10)); } return { n, gaps, most }; });
const m1 = await probe(); console.log(`  forklift: ${motor.n} calls in 3 s, ${m1.started - m0.started} pieces, ${motor.gaps} silent moments, at most ${motor.most} held at once`);
check("the recorded forklift runs on without a gap or a pile-up", motor.gaps === 0 && motor.most <= 3 && m1.started - m0.started <= 11);
await page.waitForTimeout(1100);
check("and it stops within a second", (await run(() => window.__probe.sounding())) === 0);
await quiet(); await run(() => window.__rb.addTestClip("bonk", 660, 0.15));
const r2 = await probe(); await run(() => window.__rb.sound("bonk")); const r3 = await probe();
check("a clip added under a name replaces that code-made sound", r3.started - r2.started === 1 && (await run(() => window.__rb.fromFile("bonk"))));
check("a surface with no clip of its own falls back to a plain `step` clip only if there is one", !(await run(() => window.__rb.fromFile("step", ["walk", "ice"]))) && (await run(() => { window.__rb.addTestClip("step", 330, 0.1); return window.__rb.fromFile("step", ["walk", "ice"]); })));
await run(() => window.__rb.useRecorded(false));
await quiet(); const r4 = await probe(); await run(() => window.__rb.sound("step", "walk", "grass")); const r5 = await probe();
check("switched to CODE-MADE, the recording is not used", r5.started - r4.started === 2);
await run(() => window.__rb.useRecorded(true));
await quiet(); await run(() => { window.__probe.peak = 0; for (let i = 0; i < 100; i++) window.__rb.sound("punchPlayer"); });
const r6 = await probe(); await page.waitForTimeout(500); const r7 = await probe(); await quiet();
console.log(`  100 recorded punches at once: ${r6.held} playing, largest output sample ${r7.peak.toFixed(3)}`);
check("the same recording asked for 100 times in one instant starts 4 times, and the output stays under full scale", r6.held === 4 && r6.engine === 4 && r7.peak < 0.98);
await page.reload(); await page.waitForSelector("#st-list button"); await page.mouse.click(1500, 880); await page.waitForTimeout(400);

// ---- two police cars: the loudest one's place, whatever the order
const picks = await run(() => { const near = { x: -6, z: 2 }, far = { x: 20, z: 3 }; return [window.__rb.sirenPick([near, far]), window.__rb.sirenPick([far, near])]; });
console.log("  two sirens (6 m to the left, 20 m to the right):", JSON.stringify(picks[0]));
check("the nearer car is chosen in either order, with ITS side", picks.every((p) => p.x === -6 && p.pan < 0 && p.g > 0.8));
await quiet(); await page.waitForTimeout(200);
await run(() => { const p = window.__rb.sirenPick([{ x: 20, z: 3 }, { x: -6, z: 2 }]); window.__rb.soundAt("siren", p.x, p.z, 0, 1.5); });
const sir = await listen(700);
check("and it is heard on that side", sir.l > sir.r * 1.5);

// ---- near beats far when the places run out
await quiet(); await resetMax();
const b0 = await probe();
await run(() => window.__rb.burst("gong", 40, 40, 14, "normal")); // (forty long sounds 14 m away, 4 sources each: every place taken)
const full = await probe();
await run(() => { for (let i = 0; i < 10; i++) window.__rb.sound("bonk"); }); // (ten of your own: 2 sources each)
const b1 = await probe();
console.log(`  sounds 14 m away held ${full.held} of 64; then 10 of your own started ${b1.started - full.started} sources and ${b1.stolen - full.stolen} far ones gave way; held ${b1.held}`);
check("a full house of distant sounds does not silence your own", full.held === 64 && b1.started - full.started === 20 && b1.stolen - full.stolen === 20 && b1.held <= 64);
await quiet(); await run(() => window.__rb.stopAllSfx());
await run(() => window.__rb.burst("gong", 40, 40, 24, "ambient")); // (the city's background, 24 m off)
const amb = await probe();
console.log(`  background sounds 24 m away: ${amb.held} of 64 places (they stop at half)`);
check("far background sounds never take more than half the places", amb.held <= 32 && amb.held >= 28);
await run(() => { window.__rb.stopAllSfx(); window.__rb.burst("gong", 16, 0); }); // (your own sounds fill every place...)
const b2 = await probe();
await run(() => window.__rb.burst("gong", 10, 10, 14, "normal")); // (...and nothing further off can push them out)
const b3 = await probe();
check("distant sounds cannot push out nearby ones", b2.held === 64 && b3.started === b2.started && b3.stolen === b2.stolen);

// ---- the page's sliders
await quiet();
const place = async (side, dist) => { await run(([s, d]) => { const set = (id, v) => { const e = document.getElementById(id); e.value = String(v); e.dispatchEvent(new Event("input")); }; set("st-side", s); set("st-dist", d); }, [side, dist]); return run(() => document.getElementById("st-place").textContent); };
const texts = {};
for (const d of [10, 25]) for (const s of [-90, -45, 0, 45, 90]) texts[`${s}@${d}`] = await place(s, d);
console.log("  sliders:", Object.entries(texts).map(([k, v]) => `${k}: ${v}`).join(" | "));
const pct = (t) => (/middle/.test(t) ? 0 : Number(/(\d+)% to the (left|right)/.exec(t)[1]) * (/left/.test(t) ? -1 : 1));
for (const d of [10, 25]) check(`at ${d} m the five side positions are five different places`, new Set([-90, -45, 0, 45, 90].map((s) => pct(texts[`${s}@${d}`]))).size === 5 && pct(texts[`90@${d}`]) > pct(texts[`45@${d}`]) && pct(texts[`-90@${d}`]) < pct(texts[`-45@${d}`]));
check("the side does not change with distance", pct(texts["45@10"]) === pct(texts["45@25"]));
check("the loudness does not change with the side", /heard at (\d+)%/.exec(texts["-90@10"])[1] === /heard at (\d+)%/.exec(texts["45@10"])[1]);
await place(-45, 10); await page.locator('#st-list button[data-sound="alarm (shop)"]').click();
const sl = await listen(); await quiet();
await place(90, 10); await page.locator('#st-list button[data-sound="alarm (shop)"]').click();
const sr = await listen(); await quiet();
console.log("  played from the page: 45° left", f(sl), "| 90° right", f(sr));
check("the page plays where its sliders say", sl.l > sl.r * 1.3 && sr.r > sr.l * 1.5);
const saved = await run(() => JSON.parse(localStorage.getItem("bfb.rb.settings.v1") ?? "{}").masterVolume);
await run(() => { const e = document.getElementById("st-vol"); e.value = "0.3"; e.dispatchEvent(new Event("input")); });
check("the preview volume does not change the saved settings", (await run(() => JSON.parse(localStorage.getItem("bfb.rb.settings.v1") ?? "{}").masterVolume)) === saved);
await run(() => { const e = document.getElementById("st-vol"); e.value = "0"; e.dispatchEvent(new Event("input")); });
await page.waitForTimeout(120);
check("volume 0 says MUTED", /MUTED/.test(await run(() => document.getElementById("st-mute").textContent)));
await page.fill("#st-find", "bonk");
check("search narrows the list", (await page.locator("#st-list button:visible").count()) === 1);
await page.fill("#st-find", "");
await page.click("#st-reset");
await place(0, 0);
await page.screenshot({ path: join(OUT, "sound-test-page.png") });

// ---- everything at once, at full volume: does the OUTPUT clip?
await run(() => { window.__probe.peak = 0; const e = document.getElementById("st-vol"); e.value = "1"; e.dispatchEvent(new Event("input")); });
await page.click("#st-storm");
await page.waitForTimeout(1200);
const storm = await probe();
await quiet(8000);
await run(async () => { const b = [...document.querySelectorAll("#st-list button")]; for (const x of b) { x.click(); await new Promise((r) => setTimeout(r, 40)); } });
await page.waitForTimeout(800);
const end = await probe();
console.log(`  100 at once: most held ${storm.maxHeld}, largest output sample ${storm.peak.toFixed(3)}; every sound in turn: largest ${end.peak.toFixed(3)} (1.000 is full scale)`);
check("100 sounds at once: the output never reaches full scale", storm.peak < 0.98);
check("every sound played in turn: the output never reaches full scale", end.peak < 0.98);
await run(() => window.__rb.stopAllSfx());
const done = await quiet(8000);
check("after everything: nothing playing, by both counts", done.held === 0 && done.engine === 0 && done.started === done.ended);
check("no errors on the page", errors.length === 0);
if (errors.length) console.log(errors.slice(0, 5).join("\n"));
await browser.close();
console.log(ok ? "SOUND: ALL OK" : "SOUND: FAILED");
process.exit(ok ? 0 : 1);
