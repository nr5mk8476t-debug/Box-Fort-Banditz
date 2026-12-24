// RB33.1: what is in your hand, from one fixed camera and the same moments every time, so before and after can be laid side by side; and how much of each thing the glove hides.
// Usage: node tests/rb-held-things.mjs <dir>  (preview on 4183, or BASE=). SIZE=1280x720 THINGS=power_drill,... ONLY=hold,throw,run,near
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
const OUT = process.argv[2] ?? "held", BASE = process.env.BASE ?? "http://localhost:4183", [w, h] = (process.env.SIZE ?? "960x540").split("x").map(Number), only = (process.env.ONLY ?? "hold,throw,run").split(",");
const THINGS = (process.env.THINGS ?? "power_drill,claw_hammer,rubber_duck,tool_set,bowling_ball,crt_tv,guitar,trick_chicken").split(","); mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), errors = [], report = {};
async function open() {
  const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage(); page.setDefaultTimeout(120000); page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((f) => localStorage.setItem("bfb.rb.settings.v1", JSON.stringify({ fov: f, guide: 0, graphics: 0, sunlight: false })), Number(process.env.FOV ?? 90));
  await page.goto(`${BASE}/?solo&test=1&clock=manual&bots=0&hud=0&name=Blake&map=city&hour=11`); await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
  const ev = (f, a) => page.evaluate(f, a), adv = (n) => ev((n) => __rb.advance(n), n), Y = 2.2, still = { yaw: Y, mz: 0, mx: 0, sprint: false, crouch: false, jump: false };
  await adv(40); return { page, ev, adv, still, Y, snap: (n) => page.screenshot({ path: `${OUT}/${n}.png`, timeout: 120000 }), reset: async () => { await ev((y) => { __rb.act("drop"); __rb.place(0, 19, 0); __rb.look(y, -0.02); __rb.drive({ yaw: y, mz: 0, mx: 0, sprint: false, crouch: false, jump: false }); }, Y); await adv(60); } };
}
const take = async (g, id) => { await g.reset(); await g.ev((id) => __rb.give(0, id), id); await g.adv(12); if (await g.ev(() => !__rb.inv().held && __rb.inv().pockets.length > 0)) await g.page.keyboard.press("Digit1"); await g.adv(40); if (!(await g.ev(() => __rb.inv().held))) console.log("  not in hand:", id); };
const job = {
  async hold() { const g = await open(), quick = await g.ev(() => !!__rb.heldKind); await take(g, "crt_tv"); for (const id of THINGS) { if (quick) { await g.ev((id) => __rb.heldKind(id), id); await g.adv(24); } else await take(g, id); await g.snap(`hold-${id}`); if (await g.ev(() => !!__rb.seenShare)) report[id] = await g.ev(() => __rb.seenShare()); } },
  async throw() { const g = await open(); for (const id of (process.env.THROW ?? "power_drill,bowling_ball,crt_tv").split(",")) { await take(g, id); await g.ev(() => __rb.charge(true)); for (const [n, k] of [[8, "1-begin"], [16, "2-half"], [36, "3-full"]]) { await g.adv(n); await g.snap(`throw-${id}-${k}`); if (await g.ev(() => !!__rb.seenShare)) report[`${id} ${k}`] = await g.ev(() => __rb.seenShare()); } await g.ev(() => __rb.charge(false)); for (const [n, k] of [[2, "4-release"], [3, "5-follow"], [6, "6-after"]]) { await g.adv(n); await g.snap(`throw-${id}-${k}`); } } },
  async run() { const g = await open(); await g.reset(); await g.snap("arms-0-rest"); await g.ev((o) => __rb.drive(o), { ...g.still, mz: 1 }); await g.adv(30); for (let i = 0; i < 4; i++) { await g.adv(8); await g.snap(`arms-1-walk-${i}`); } await g.reset(); await g.ev((o) => __rb.drive(o), { ...g.still, mz: 1, sprint: true }); await g.adv(36); for (let i = 0; i < 6; i++) { await g.adv(5); await g.snap(`arms-2-run-${i}`); } },
  async near() { const g = await open(); for (const id of ["power_drill", "crt_tv"]) { await take(g, id); const s = await g.ev(() => { const s = __rb.sites().find((x) => x.id === "rivet"); return s; }); await g.ev((s) => { __rb.place(0, s.x, s.z); }, s); await g.adv(30); await g.snap(`near-${id}`); } },
};
await Promise.all(only.map((n) => job[n]().catch((e) => { errors.push(n + ": " + String(e).slice(0, 300)); })));
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1)); if (Object.keys(report).length) console.log(report); console.log(errors.length ? "ERRORS " + errors.slice(0, 4).join(" | ") : "done"); await browser.close();
