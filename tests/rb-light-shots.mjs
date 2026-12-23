// RB26.1: the same views by hour of the day, with the new lighting and with the classic look, and what each costs.
// Usage: node tests/rb-light-shots.mjs <dir>   (preview on 4183). HOURS=8,12,18.6,22  ONLY=street,shop  SUN=0 = classic
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "light", BASE = process.env.BASE ?? "http://localhost:4183", ONLY = process.env.ONLY?.split(",");
const HOURS = (process.env.HOURS ?? "11").split(",").map(Number), SUN = process.env.SUN ?? "1";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errors = [], costs = [];
for (const h of HOURS) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (!/ReadPixels/.test(m.text()) && (m.type() === "error" || /shader|WebGL/i.test(m.text()))) errors.push(m.text().slice(0, 900)); });
  await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&night=${h < 5.5 || h > 20 ? 1 : 0}&hour=${h}&sun=${SUN}&name=Blake`);
  await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 180000 });
  await page.addStyleTag({ content: "#hud,#perf,#banner,#label,#shop,#clock{display:none!important}" });
  const ev = (f, a) => page.evaluate(f, a);
  await ev(() => window.__rb.advance(40));
  const shot = async (name) => { await page.screenshot({ path: join(OUT, `${name}-${h}${SUN === "0" ? "-classic" : ""}.png`) }); const p = await ev(() => window.__rb.perf()); costs.push({ hour: h, name, draws: p.draws, triangles: p.triangles }); };
  const cam = async (name, c) => { if (ONLY && !ONLY.includes(name)) return; await ev((x) => window.__rb.spectate(x), c); await ev(() => window.__rb.advance(4)); await shot(name); };
  const eyes = async (name, x, z, yaw, pitch = 0) => { if (ONLY && !ONLY.includes(name)) return; await ev(() => window.__rb.spectate(null)); await ev(([x, z, yaw, pitch]) => { window.__rb.place(window.__rb.slot(), x, z); window.__rb.look(yaw, pitch); window.__rb.drive({ yaw, pitch }); }, [x, z, yaw, pitch]); await ev(() => window.__rb.advance(40)); await shot(name); };
  await cam("roundabout", [58, 46, -66, 0, 0, 0, 58]);
  await cam("park", [30, 9, -34, 10, 1, -8, 62]);
  await eyes("street", 50, -3, Math.PI / 2, 0.05);
  await eyes("avenue", 3, -60, 0, 0.1);
  await eyes("fort", 14, -19.5, -0.6, 0.05);
  // inside each shop, a couple of metres in from its door, looking in; and back out through the door
  for (const id of ["rivet", "bass", "bearly", "bowl"]) {
    if (ONLY && !ONLY.includes(id) && !ONLY.includes(id + "-out")) continue;
    const s = await ev((id) => { const q = window.__rb.shopSite(id); return q ?? null; }, id); if (!s) { console.log("no site for", id); continue; }
    const at = (u, v) => [s.x0 + s.ux * u + s.vx * v, s.z0 + s.uz * u + s.vz * v], door = Number(process.env.DOOR ?? { rivet: 5, bass: 7, bearly: 11, bowl: 12 }[id]);
    const [ix, iz] = at(door, 2.2), yaw = Math.atan2(s.vx, s.vz); await eyes(id, ix, iz, yaw, 0.02); await eyes(id + "-out", ...at(door, 7), yaw + Math.PI, 0.02);
  }
  // people: beside a pedestrian who is out in the open, and a cop, from a bean's height
  if (!ONLY || ONLY.includes("people")) {
    const w = await ev(() => window.__rb.walkers()), c = await ev(() => window.__rb.cops()), near = (a, l) => l.filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 7).length;
    const best = [...w].sort((a, b) => near(b, w) - near(a, w))[0], cop = c.find((x) => x.mode !== 5) ?? c[0];
    for (const [name, p] of [["people", best], ["cop", cop]]) { const f = [Math.sin(p.yaw ?? 0), Math.cos(p.yaw ?? 0)]; await ev((x) => window.__rb.spectate(x), [p.x + f[0] * 5 + f[1] * 2, 2.1, p.z + f[1] * 5 - f[0] * 2, p.x, 0.9, p.z, 55]); await ev(() => window.__rb.advance(3)); await shot(name); }
  }
  await page.context().close();
}
console.table(costs);
console.log(errors.length ? "ERRORS\n" + [...new Set(errors)].slice(0, 6).join("\n") : "no errors on the page");
await browser.close();
process.exit(errors.length ? 1 : 0);
