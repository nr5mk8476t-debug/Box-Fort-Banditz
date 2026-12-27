// RB38.1: knock-downs (five ways down, one way up) and hauling (from outside, and through your own eyes), in the real page. Usage: node tests/rb-combat-shots.mjs <dir>   (preview on 4183, or BASE=)  PART=falls,haul,own  THINGS=id,id
import { chromium } from "playwright"; import { mkdirSync } from "node:fs"; import { join } from "node:path";
const OUT = process.argv[2] ?? "combat", BASE = process.env.BASE ?? "http://localhost:4183", PART = (process.env.PART ?? "falls,haul,own").split(","); mkdirSync(OUT, { recursive: true });
const THINGS = (process.env.THINGS ?? "grand_piano,cement_mixer,arcade_cabinet,neighbour_remover,mid_life_crisis,slightly_haunted_recliner,armchair,crt_tv,golden_toilet,cello").split(",");
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }); const errs = [];
const page = await (await b.newContext({ viewport: { width: +(process.env.W ?? 800), height: +(process.env.H ?? 450) } })).newPage(); page.setDefaultTimeout(90000); page.on("pageerror", (e) => errs.push(String(e)));
await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=1&rivals=0&name=Blake`); await page.waitForFunction(() => window.__rb?.status() === "live");
const ev = (f, a) => page.evaluate(f, a), go = (n) => n > 0 && ev((n) => __rb.quick(n), n), shot = async (n) => { await go(1); await page.screenshot({ path: join(OUT, n + ".png") }); };
if (process.env.CLEAN !== "0") await page.addStyleTag({ content: "#hud,#tnn,#toasts,#pop{visibility:hidden!important}" });
await go(30); const X = +(process.env.X ?? 0), Z = +(process.env.Z ?? -34);
if (PART.includes("falls")) for (const f of (process.env.FALLS ?? "0,1,2,3,4").split(",").map(Number)) {
  await ev(([x, z]) => { __rb.place(0, x, z); __rb.look(0, 0); __rb.spectate([x + 2.6, 1.5, z + 3, x, 0.75, z, 60]); }, [X, Z]); await go(200); await ev((f) => __rb.floor(0, 4, f), f); let at = 0;
  for (const t of [8, 20, 34, 60, 200, 215, 232, 250, 275]) { await go(t - at - 1); at = t; await shot(`fall-${f}-${String(t).padStart(3, "0")}`); }
  await go(140); }
if (PART.includes("own") || PART.includes("haul")) for (const id of THINGS) {
  await ev(([id, x, z]) => { __rb.spectate(null); __rb.place(0, x, z); __rb.look(0.4, -0.15); __rb.give(0, id); }, [id, X, Z]); await go(45);
  if (PART.includes("own")) { await shot(`own-${id}`); await ev(() => __rb.look(1.9, -0.1)); await go(8); await shot(`own-${id}-turn`); await ev(() => __rb.look(0.4, -0.55)); await go(40); await shot(`own-${id}-down`); await ev(() => __rb.look(0.4, 0)); }
  if (PART.includes("haul")) { await ev(([x, z]) => __rb.spectate([x + 3.4, 1.9, z + 3.6, x, 0.8, z + 0.4, 60]), [X, Z]); await go(20); await shot(`haul-${id}`); await ev(() => __rb.spectate(null)); }
  await ev(() => __rb.floor(0, 0.1)); await go(260);
}
console.log(errs.length ? "ERRORS " + errs.slice(0, 2).join(" | ") : "done"); await b.close();
