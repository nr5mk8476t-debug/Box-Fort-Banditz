// A3: a short clip of the main menu: the camera move, a gag, the signs under the pointer. FRAME-EXACT like
// tests/rb-clips.mjs: the menu's clock is stepped by hand, two steps a picture (30 pictures a second), so the clip
// plays at true speed however slowly this machine draws. SILENT: this browser cannot record the sound.
// Usage: node tests/rb-menu-clip.mjs <dir>   (preview on 4183; needs ffmpeg)
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const OUT = process.argv[2] ?? "clips", BASE = process.env.BASE ?? "http://localhost:4183", W = 1280, H = 720;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const dir = mkdtempSync(join(tmpdir(), "menuclip-"));
let n = 0;
const part = async (visit, sky, gag, secs, hovers) => {
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
  await page.goto(`${BASE}/?test=1&map=city&clock=manual&visit=${visit}&sky=${sky}`);
  await page.waitForFunction(() => window.__rb?.menu?.state(), null, { timeout: 120000 });
  // (the logo's own animations run on the real clock, which is ten times too fast here: held still for the clip)
  await page.addStyleTag({ content: ".mm-logo, .mm-logo * { animation: none !important }" });
  await page.evaluate(() => window.__rb.advance(30));
  for (let f = 0; f < secs * 30; f++) {
    if (f === 45) await page.evaluate((g) => window.__rb.menu.play(g), gag);
    const h = hovers[f]; if (h) { if (h === "off") await page.mouse.move(W * 0.7, H * 0.5); else await page.hover(h); }
    await page.evaluate(() => window.__rb.advance(2));
    await page.screenshot({ path: join(dir, `f${String(n++).padStart(5, "0")}.png`) });
  }
  await page.context().close();
};
await part(3, "day", 6, 17, { 150: "#m-play", 190: "#m-join", 225: "#m-custom", 260: "#btn-how", 300: "off" });
await part(0, "dusk", 7, 13, { 240: "#m-play", 300: "off" });
await part(4, "night", 5, 8, {});
await browser.close();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", join(dir, "f%05d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "24", join(OUT, "main-menu.mp4")]);
console.log(`${n} pictures -> ${join(OUT, "main-menu.mp4")}`);
