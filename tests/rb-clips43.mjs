// RB43: short silent films, drawn frame by frame (true speed, however slowly this machine draws). node tests/rb-clips43.mjs <dir> [tape,movers,skate,dispatch,gilded,under]   (preview on 4183, or BASE=)   SIZE=640x360 FPS=20
import { chromium } from "playwright"; import { execFileSync } from "node:child_process"; import { mkdirSync, mkdtempSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const OUT = process.argv[2] ?? "clips", want = (process.argv[3] ?? "tape,movers,skate,dispatch,gilded,under").split(","), FPS = +(process.env.FPS ?? 20), [w, h] = (process.env.SIZE ?? "640x360").split("x").map(Number); mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
// a film of the city from a camera: eye(t) = [x, y, z, looking at x, y, z, angle]
const SHOTS = {
  tape: { secs: 21, odd: ["tape", 20, 60, 0.5] }, movers: { secs: 15, odd: ["movers", 20, 60, 0.3] }, skate: { secs: 8, odd: ["skate", 20, 60, 0.6] },
  dispatch: { secs: 6, before: async (ev) => { await ev(() => { window.__rb.place(0, 40, 131); window.__rb.heat(window.__rb.slot(), 5); }); }, eye: () => [7, 3.4, 91, -7, 1, 84, 70] },
  gilded: { secs: 12, eye: (t) => { const z = -66 - t * 5; return [-35, 1.7, z, -35 + Math.sin(t * 0.9) * 1.6, 1.9, z - 9, 80]; } },
  under: { secs: 8, eye: (t) => { const z = 72 - t * 4.2; return [-52.7, 1.7, z, -52.7 + Math.sin(t * 0.9) * 1.2, 1.7, z - 9, 80]; } },
};
for (const name of want) { const c = SHOTS[name], p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), dir = mkdtempSync(join(tmpdir(), "clip-")); p.setDefaultTimeout(120000);
  const ev = (f, a) => p.evaluate(f, a); await p.goto(`${process.env.BASE ?? "http://localhost:4183"}/?solo&test=1&map=city&clock=manual&bots=0&odd=1&name=Blake&night=0`); await p.waitForFunction(() => window.__rb?.status() === "live"); await p.waitForFunction(() => window.__rb.warmed?.() ?? true);
  await ev(() => window.__rb.advance(12)); await p.addStyleTag({ content: "#hud{visibility:hidden!important}body>*:not(canvas):not(script){visibility:hidden!important}" });
  let s = null, at = null; if (c.odd) s = await ev(([id, x, z, l]) => window.__rb.oddPut(id, x, z, 0, l), c.odd); await c.before?.(ev);
  for (let k = 0; k < c.secs * FPS; k++) { let eye = c.eye?.(k / FPS);
    if (s) { const g = (await ev(() => window.__rb.oddWho())) ?? s, d = 5.5; // (the camera stands off the wall and follows whoever it is, a little behind them)
      if (name === "tape") { const r = s.roofs, mx = (r.x0 + r.x1) / 2, mz = (r.z0 + r.z1) / 2, l = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), ux = (r.x1 - r.x0) / l, uz = (r.z1 - r.z0) / l; const t = k / FPS, q = t < 7 ? -3 : t < 9 ? 0 : 3; eye = t < 9 ? [mx - uz * 9 + ux * 5, 1.9, mz + ux * 9 + uz * 5, mx + ux * (q - 1), r.y0 * 0.95, mz + uz * (q - 1), 66] : [mx - uz * 9 - ux * 5, 1.9, mz + ux * 9 - uz * 5, mx + ux * 5, r.y1 * (t > 14 ? 0.4 : 0.95), mz + uz * 5, 66]; }
      else { at = at ? [at[0] + (g.x - at[0]) * 0.12, at[1] + (g.z - at[1]) * 0.12] : [g.x, g.z]; eye = [at[0] - s.nx * d + s.ux * 1.5, 1.9, at[1] - s.nz * d + s.uz * 1.5, at[0], 1.2, at[1], 66]; } }
    await ev(([q, n]) => { window.__rb.spectate(q); window.__rb.advance(n); }, [eye, Math.round(60 / FPS)]); await p.screenshot({ path: join(dir, `${String(k).padStart(4, "0")}.jpg`), type: "jpeg", quality: 86, timeout: 90000 }); }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "%04d.jpg"), "-pix_fmt", "yuv420p", "-crf", "24", "-movflags", "+faststart", join(OUT, `${name}.mp4`)]); rmSync(dir, { recursive: true }); await p.context().close(); console.log(name, "done"); }
await b.close();
