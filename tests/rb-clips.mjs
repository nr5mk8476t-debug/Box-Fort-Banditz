// RB5: short gameplay clips of the belly slide, the wall bonk, punching and throwing, in first person and from a
// camera beside the action. FRAME-EXACT: the game runs on a clock this script steps by hand (?clock=manual), one drawn
// frame for every two simulation steps (30 pictures a second of game time), so the clip plays at true speed however
// slowly this machine draws. Each clip is also saved as a strip of stills (for the changelog and for checking by eye).
//
// Usage: node tests/rb-clips.mjs <dir> [clip names...]   (rebuild preview on 4183; needs ffmpeg)
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = process.argv[2] ?? "clips", ONLY = process.argv.slice(3);
const BASE = process.env.BASE ?? "http://localhost:4183", W = 960, H = 540;
mkdirSync(OUT, { recursive: true });
const E = Math.PI / 2, N = 0, S = Math.PI;

const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

/** One clip: a fresh solo match with a sparring dummy, `script` drives it; every call to `rec(n)` records n pictures. */
async function clip(name, script) {
  if (ONLY.length && !ONLY.includes(name)) return;
  const t0 = Date.now();
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${BASE}/?solo&test=1&clock=manual&bots=1&hud=0&name=Blake`);
  await page.waitForFunction(() => window.__rb?.status() === "live");
  const dir = mkdtempSync(join(tmpdir(), "rbclip-"));
  let n = 0;
  const g = {
    page,
    ev: (fn, arg) => page.evaluate(fn, arg),
    /** run the game without recording */
    skip: (ticks) => page.evaluate((t) => window.__rb.advance(t), ticks),
    /** record `frames` pictures (two simulation steps each) */
    rec: async (frames) => { for (let i = 0; i < frames; i++) { await page.evaluate(() => window.__rb.advance(2)); await page.screenshot({ path: join(dir, `f${String(n++).padStart(4, "0")}.jpg`), type: "jpeg", quality: 82 }); } },
    drive: (d) => page.evaluate((x) => window.__rb.drive(x), d),
    look: (yaw, pitch = 0) => page.evaluate(([y, p]) => window.__rb.look(y, p), [yaw, pitch]),
    place: (slot, x, z) => page.evaluate(([s, a, b]) => window.__rb.place(s, a, b), [slot, x, z]),
    /** watch from a fixed camera (x, y, z looking at tx, ty, tz), or null for your own eyes */
    cam: (c) => page.evaluate((x) => window.__rb.spectate(x), c),
    bot: (script) => page.evaluate((x) => window.__rb.botScript(0, x), script),
  };
  await g.skip(40);
  await script(g);
  if (errors.length) console.log(`  ${name}: page errors`, errors);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", join(dir, "f%04d.jpg"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-movflags", "+faststart", join(OUT, `${name}.mp4`)]);
  // a strip of eight stills across the clip
  const step = Math.max(1, Math.floor(n / 8));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", join(dir, "f%04d.jpg"), "-vf", `select='not(mod(n\\,${step}))',scale=480:-1,tile=4x2`, "-frames:v", "1", join(OUT, `${name}.jpg`)]);
  console.log(`  ${name}: ${n} frames (${(n / 30).toFixed(1)} s) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await page.context().close();
}

// an open stretch of the yard: run east along z = -3 (clear of the plinth, the stall and the banana peels)
const lane = { x0: -9, z: -3 };
const still = { mz: 0, mx: 0, sprint: false, crouch: false, jump: false };

/** sprint east and dive; `cam` = a camera beside the lane (or null: first person) */
const slide = (cam) => async (g) => {
  await g.place(0, lane.x0, lane.z); await g.look(E); await g.drive({ yaw: E, ...still }); await g.skip(20);
  await g.cam(cam);
  await g.drive({ yaw: E, mz: 1, sprint: true }); await g.rec(18);
  await g.drive({ yaw: E, mz: 1, sprint: true, crouch: true }); await g.rec(1);
  await g.drive({ yaw: E, mz: 1, sprint: true, crouch: false }); await g.rec(40);
  await g.drive({ yaw: E, ...still }); await g.rec(12);
};
await clip("slide-first-person", slide(null));
await clip("slide-side-view", slide([-1.5, 1.2, -8.2, -1.5, 0.6, -3, 60]));

/** the flop: sprint + crouch from a standstill */
await clip("flop-side-view", async (g) => {
  await g.place(0, -5, lane.z); await g.look(E); await g.drive({ yaw: E, ...still }); await g.skip(20);
  await g.cam([-3, 1.3, -8.5, -3, 0.7, -3, 55]);
  await g.rec(8);
  await g.drive({ yaw: E, mz: 1, sprint: true, crouch: true }); await g.rec(1);
  await g.drive({ yaw: E, mz: 1, sprint: true }); await g.rec(30);
});

/** belly-first into the yard's east fence */
const bonk = (cam) => async (g) => {
  const map = await g.ev(() => window.__rb.map());
  void map;
  await g.place(0, 3.5, -8.6); await g.look(E); await g.drive({ yaw: E, ...still }); await g.skip(20);
  await g.cam(cam);
  await g.drive({ yaw: E, mz: 1, sprint: true }); await g.rec(12);
  await g.drive({ yaw: E, mz: 1, sprint: true, crouch: true }); await g.rec(1);
  await g.drive({ yaw: E, ...still }); await g.rec(45);
};
await clip("bonk-first-person", bonk(null));
await clip("bonk-side-view", bonk([7.5, 1.5, -14.2, 9, 0.7, -8.6, 60]));

/** three punches on the dummy: the third floors him */
const punches = (cam) => async (g) => {
  await g.place(0, 2, -3); await g.look(E); await g.drive({ yaw: E, ...still });
  const b = (await g.ev(() => window.__rb.bots()))[0];
  await g.place(b.slot, 3.35, -3); await g.bot({ yaw: -E });
  await g.skip(30);
  await g.cam(cam);
  await g.rec(8);
  for (let i = 0; i < 3; i++) {
    await g.place(b.slot, 3.35, -3);
    await g.ev(() => window.__rb.punch()); await g.rec(18);
  }
  await g.rec(40);
};
await clip("punch-first-person", punches(null));
await clip("punch-side-view", punches([2.7, 1.3, -7.2, 2.7, 0.95, -3, 52]));

/** wind up and throw the toaster, then a can from a pocket at the dummy */
const throws = (cam) => async (g) => {
  await g.place(0, -2, -3); await g.look(E, 0.12); await g.drive({ yaw: E, pitch: 0.12, ...still });
  const b = (await g.ev(() => window.__rb.bots()))[0];
  await g.place(b.slot, 5.5, -3); await g.bot({ yaw: -E });
  await g.skip(20);
  await g.ev(() => window.__rb.give(window.__rb.slot(), "canned_beans")); await g.skip(30);
  await g.ev(() => window.__rb.give(window.__rb.slot(), "toaster")); await g.skip(30);
  await g.cam(cam);
  await g.rec(8);
  await g.ev(() => window.__rb.charge(true)); await g.rec(21);
  await g.ev(() => window.__rb.charge(false)); await g.rec(45);
  await g.look(E, 0.06); await g.drive({ yaw: E, pitch: 0.06, ...still });
  await g.ev(() => window.__rb.charge(true)); await g.rec(21);
  await g.ev(() => window.__rb.charge(false)); await g.rec(50);
};
await clip("throw-first-person", throws(null));
await clip("throw-side-view", throws([1.5, 2.2, -11, 1.5, 0.9, -3, 58]));

/** bowling: a belly slide into the dummy */
await clip("bowling-side-view", async (g) => {
  await g.place(0, lane.x0, lane.z); await g.look(E); await g.drive({ yaw: E, ...still });
  const b = (await g.ev(() => window.__rb.bots()))[0];
  await g.place(b.slot, 2.5, -3); await g.bot({ yaw: -E });
  await g.skip(30);
  await g.cam([0, 1.6, -10, 0.5, 0.7, -3, 60]);
  await g.drive({ yaw: E, mz: 1, sprint: true }); await g.rec(16);
  await g.drive({ yaw: E, mz: 1, sprint: true, crouch: true }); await g.rec(1);
  await g.drive({ yaw: E, ...still }); await g.rec(60);
});

await browser.close();
