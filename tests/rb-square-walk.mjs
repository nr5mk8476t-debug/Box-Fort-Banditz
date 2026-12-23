// RB28: a short first-person walk round the square, frame-exact (the clock is stepped by hand, 20 pictures a second of game time), as a silent mp4.
// Usage: node tests/rb-square-walk.mjs <dir> <part 0..3 | join>   (preview on 4183; run the four parts side by side, then join; needs ffmpeg)
import { chromium } from "playwright"; import { execFileSync } from "node:child_process"; import { mkdirSync, writeFileSync } from "node:fs"; import { join } from "node:path";
const OUT = process.argv[2], PART = process.argv[3], BASE = process.env.BASE ?? "http://localhost:4183", W = 960, H = 540, P = Math.PI; mkdirSync(OUT, { recursive: true });
if (PART === "join") { writeFileSync(join(OUT, "list.txt"), [0, 1, 2, 3].map((i) => `file 'part${i}.mp4'`).join("\n")); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(OUT, "list.txt"), "-c", "copy", join(OUT, "walk.mp4")]); process.exit(0); }
// [x, z, looking at x, z, pitch, seconds to get here from the last]
const WAY = [
  { fort: 1, hour: 10, way: [[-16.4, 17, 0, 0, 0.16, 0], [-15.6, 11.6, 0, 0, 0.18, 1.4], [-7, 10.6, 0, 0, 0.12, 1.4], [-0.5, 10.2, 0, 0, 0.1, 1], [0, 9.2, 0, 0, 0.02, 1.7]] },
  { fort: 1, hour: 10, give: true, way: [[5, 10.6, 0, 0, 0.12, 0], [10.4, 5, 0, 0, 0.1, 1.2], [9.4, 0, 0, 0, 0, 1.1], [9.4, 0, 0, 0, 0, 0.7], [11, -7, 0, 0, 0.1, 1.2], [9.6, -9.6, 0, 0, 0.05, 1.3]] },
  { fort: 6, hour: 18.7, way: [[6, -13, 0, 0, 0.2, 0], [0, -14, 0, 0, 0.16, 1.2], [0, -9.4, 0, 0, 0, 1.2], [-1, -14, 16, -20, 0.14, 1.3], [-8, -13, 18, 14, 0.14, 1.6]] },
  { fort: 6, hour: 23, way: [[-12, -8, 0, 0, 0.2, 0], [-9.6, 0, 0, 0, 0, 1.8], [-13, 1, 0, 0, 0.24, 1], [-24, 1.5, 0, 0, 0.16, 1.8], [-27, 1.5, 0, 0, 0.13, 0.9]] },
][Number(PART)];
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), page = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=2&rounds=0&fort=${WAY.fort}&hour=${WAY.hour}&night=${WAY.hour > 20 ? 1 : 0}&name=Blake`); await page.waitForFunction(() => window.__rb?.status() === "live" && window.__rb.warmed(), null, { timeout: 120000 });
await page.addStyleTag({ content: "#hud,#perf,#banner,#label,#clock,#toasts{display:none!important}" });
await page.evaluate((f) => { const r = window.__rb; if (f > 1) for (const s of [0, 1, 2]) r.stashGive(s, 60); r.place(1, 10.2, 1.2, 0); r.place(2, -1, -9.6, 0); r.skip(90); }, WAY.fort);
const way = WAY.way, ease = (k) => k * k * (3 - 2 * k), dir = join(OUT, "p" + PART); mkdirSync(dir, { recursive: true }); let n = 0, yaw0 = null;
for (let i = 1; i < way.length; i++) { const a = way[i - 1], c = way[i], N = Math.max(1, Math.round(c[5] * 20)); for (let k = 0; k < N; k++) { const t = ease(k / N), m = (j) => a[j] + (c[j] - a[j]) * t, x = m(0), z = m(1); let yaw = Math.atan2(m(2) - x, m(3) - z); if (yaw0 !== null) while (yaw - yaw0 > P) yaw -= 2 * P; if (yaw0 !== null) while (yaw0 - yaw > P) yaw += 2 * P; yaw0 = yaw;
  await page.evaluate(([x, z, y, p]) => { const r = window.__rb; r.place(r.slot(), x, z, 0); r.look(y, p); r.drive({ yaw: y, pitch: p }); r.skip(2); r.advance(1); }, [x, z, yaw, m(4)]); await page.screenshot({ path: join(dir, String(n++).padStart(4, "0") + ".jpg"), type: "jpeg", quality: 90 }); } }
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "20", "-i", join(dir, "%04d.jpg"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", join(OUT, `part${PART}.mp4`)]); console.log("part", PART, n, "pictures"); await b.close();
