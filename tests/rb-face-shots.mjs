// RB13: close-ups of the new faces in each mood, and the station's MOST WANTED board. Usage: node tests/rb-face-shots.mjs <dir>  (preview on 4183)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "faces", BASE = process.env.BASE ?? "http://localhost:4183";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&hud=0&night=0&name=Blake`);
await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
const ev = (fn, arg) => page.evaluate(fn, arg), adv = (t) => ev((x) => window.__rb.advance(x), t);
await adv(30);
const staff = await ev(() => window.__rb.staff()), slot = await ev(() => window.__rb.slot());
await ev(([s]) => window.__rb.place(s, 0, 0), [slot]);
/** a close-up of whoever stands at (x, z), from the way they face */
const face = async (name, who, mood, y = 0) => {
  const [dx, dz] = who.front ?? [0, 0];
  await ev((m) => window.__rb.mood(m), mood);
  await ev((c) => window.__rb.spectate(c), [who.x + dx * 1.5, y + 1.5, who.z + dz * 1.5, who.x, y + 1.36, who.z, 24]);
  await adv(30);
  await page.screenshot({ path: join(OUT, `${name}-${mood}.png`) });
};
const shops = (await ev(() => window.__rb.map())).shops;
const posts = await ev(() => window.__rb.posts());
const front = (s) => { const k = posts[s.id]; return { ...s, front: [Math.sin(k.yaw), Math.cos(k.yaw)] }; };
for (const id of ["police", "ballsup", "handbags", "bowl"]) {
  const who = staff.find((s) => s.shop === id && !s.guard);
  if (!who) continue;
  for (const mood of id === "police" ? ["calm", "scared", "angry", "dizzy"] : ["calm", "angry"]) await face(`face-${id}`, front(who), mood);
}
// the wanted board, with somebody on it
await ev(() => window.__rb.mood(""));
await ev(([s]) => window.__rb.heat(s, 3), [slot]);
await adv(40);
const st = shops.find((s) => s.id === "police");
await ev((c) => window.__rb.spectate(c), [st.door[0] - 4.2, 1.7, st.door[1] + 6.6, st.door[0] - 9, 1.75, st.door[1] + 6.6, 50]);
await adv(10);
await page.screenshot({ path: join(OUT, "wanted-board.png") });
console.log(errors.length ? errors : "no page errors");
await browser.close();
