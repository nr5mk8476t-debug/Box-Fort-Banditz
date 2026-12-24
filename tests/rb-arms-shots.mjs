// RB31.3: your own arms, from one fixed camera and the same moments every time (so before and after can be laid side by side).
// Usage: node tests/rb-arms-shots.mjs <dir>   (rebuild preview on 4183; needs ffmpeg). SIZE=1280x720, FOV=90, ONLY=idle,run
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
const OUT = process.argv[2] ?? "arms", BASE = process.env.BASE ?? "http://localhost:4183", [w, h] = (process.env.SIZE ?? "1280x720").split("x").map(Number), only = process.env.ONLY?.split(",");
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage(), errors = []; page.on("pageerror", (e) => errors.push(e.message));
await page.addInitScript((f) => localStorage.setItem("bfb.rb.settings.v1", JSON.stringify({ fov: f })), Number(process.env.FOV ?? 90));
await page.goto(`${BASE}/?solo&test=1&clock=manual&bots=0&hud=0&name=Blake&map=city&hour=11`); await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 90000 });
const ev = (f, a) => page.evaluate(f, a), adv = (n) => ev((n) => __rb.advance(n), n), Y = 2.2, still = { yaw: Y, mz: 0, mx: 0, sprint: false, crouch: false, jump: false };
const spot = await ev(() => { const f = __rb.map().forts[0]; return [f.x * 0.5, f.z * 0.5]; });
const reset = async () => { await ev(([s, y]) => { __rb.act("drop"); __rb.place(0, 19, 0); __rb.look(y, -0.02); __rb.drive({ yaw: y, mz: 0, mx: 0, sprint: false, crouch: false, jump: false }); void s; }, [spot, Y]); await adv(70); };
const snap = async (n) => { await page.screenshot({ path: `${OUT}/${n}.png` }); console.log("  " + n); }, want = (n) => !only || only.includes(n);
await adv(40);
if (want("idle")) { await reset(); await snap("1-idle"); }
if (want("walk")) { await reset(); await ev((o) => __rb.drive(o), { ...still, mz: 1 }); await adv(26); await snap("2-walk"); }
if (want("run")) { await reset(); await ev((o) => __rb.drive(o), { ...still, mz: 1, sprint: true }); for (let i = 0; i < 4; i++) { await adv(i ? 6 : 34); await snap("3-run-" + (i + 1)); } }
if (want("jump")) { await reset(); await ev((o) => __rb.drive(o), { ...still, jump: true }); await adv(6); await snap("4-jump-a"); await ev((o) => __rb.drive(o), still); await adv(16); await snap("4-jump-b"); }
if (want("punch")) { await reset(); await ev(() => __rb.punch()); for (const [i, n] of [[4, "a"], [4, "b"], [6, "c"], [8, "d"]]) { await adv(i); await snap("5-punch-" + n); } }
if (want("carry")) { await reset(); await ev(() => __rb.give(0, "crt_tv")); await adv(40); await snap("6-carry"); await ev(() => __rb.charge(true)); await adv(30); await snap("6-wind-up"); await ev(() => __rb.charge(false)); await adv(4); await snap("6-throw"); }
if (want("slide")) { await reset(); await ev((o) => __rb.drive(o), { ...still, mz: 1, sprint: true }); await adv(40); await ev((o) => __rb.drive(o), { ...still, mz: 1, sprint: true, crouch: true }); await adv(1); await ev((o) => __rb.drive(o), still); await adv(16); await snap("7-slide"); }
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-pattern_type", "glob", "-i", `${OUT}/?-*.png`, "-vf", "scale=480:-1,tile=4x5:padding=4", "-frames:v", "1", `${OUT}/sheet.jpg`]);
if (errors.length) console.log("ERRORS", errors.slice(0, 3)); await browser.close();
