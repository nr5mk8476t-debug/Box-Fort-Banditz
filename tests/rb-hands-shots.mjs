// RB5: the gloves at every supported view angle and screen shape. One sheet per screen shape (16:9, 21:9, 4:3): a row
// for each view angle (70, 90, 110 degrees), a column for each pose (standing, sprinting, carrying a toaster, carrying
// THE GOLDEN DUCK, winding up a throw, a punch landing, a belly slide).
// Usage: node tests/rb-hands-shots.mjs <dir>   (rebuild preview on 4183; needs ffmpeg)
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = process.argv[2] ?? "hands", BASE = process.env.BASE ?? "http://localhost:4183", E = Math.PI / 2;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const still = { mz: 0, mx: 0, sprint: false, crouch: false, jump: false };

for (const [shape, w, h] of [["16x9", 960, 540], ["21x9", 1260, 540], ["4x3", 720, 540]]) {
  const dir = mkdtempSync(join(tmpdir(), "rbhands-"));
  let n = 0;
  for (const fov of [70, 90, 110]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript((f) => { localStorage.setItem("bfb.rb.settings.v1", JSON.stringify({ fov: f })); }, fov);
    const page = await ctx.newPage();
    await page.goto(`${BASE}/?solo&test=1&clock=manual&bots=0&hud=0&name=Blake`);
    await page.waitForFunction(() => window.__rb?.status() === "live");
    const ev = (fn, a) => page.evaluate(fn, a), adv = (t) => page.evaluate((x) => window.__rb.advance(x), t);
    const shot = () => page.screenshot({ path: join(dir, `f${String(n++).padStart(3, "0")}.jpg`), type: "jpeg", quality: 88 });
    const reset = async () => { await ev(() => window.__rb.place(window.__rb.slot(), -9, -3)); await ev((y) => { window.__rb.look(y, -0.05); window.__rb.drive({ yaw: y, mz: 0, mx: 0, sprint: false, crouch: false, jump: false }); }, E); await adv(30); };
    await adv(40);
    await reset(); await shot(); // standing
    await ev((y) => window.__rb.drive({ yaw: y, mz: 1, sprint: true }), E); await adv(33); await shot(); // sprinting
    await reset(); await ev(() => window.__rb.give(window.__rb.slot(), "toaster")); await adv(40); await shot(); // carrying a toaster
    await ev(() => window.__rb.charge(true)); await adv(30); await shot(); // winding up
    await ev(() => window.__rb.charge(false)); await adv(60);
    await ev(() => window.__rb.give(window.__rb.slot(), "rubber_duck")); await adv(40); await shot(); // carrying the duck
    await ev(() => window.__rb.act("drop")); await adv(40);
    await reset(); await ev(() => window.__rb.punch()); await adv(10); await shot(); // a punch, as it lands
    await adv(60);
    await ev((y) => window.__rb.drive({ yaw: y, mz: 1, sprint: true }), E); await adv(40);
    await ev((y) => window.__rb.drive({ yaw: y, mz: 1, sprint: true, crouch: true }), E); await adv(1);
    await ev((y) => window.__rb.drive({ yaw: y, ...{ mz: 0, mx: 0, sprint: false, crouch: false, jump: false } }), E); await adv(16); await shot(); // mid belly slide
    await ctx.close();
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "1", "-i", join(dir, "f%03d.jpg"), "-vf", `scale=${Math.round(w / 2)}:-1,tile=7x3`, "-frames:v", "1", join(OUT, `hands-${shape}.jpg`)]);
  console.log(`  hands-${shape}.jpg`);
}
void still;
await browser.close();
