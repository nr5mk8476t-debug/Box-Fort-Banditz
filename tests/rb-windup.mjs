// RB33.1: everything that can happen between winding up a throw and letting go. Nothing may be thrown that shouldn't be, vanish, double, or leave the power bar up. (preview on 4183) node tests/rb-windup.mjs
import { chromium } from "playwright";
const BASE = process.env.BASE ?? "http://localhost:4183", b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 480, height: 270 } })).newPage(), errs = []; page.on("pageerror", (e) => errs.push(e.message)); page.setDefaultTimeout(90000); let bad = 0; const ok = (v, what, more = "") => { console.log(v ? "  ok  " : "  FAIL", what, v ? "" : JSON.stringify(more)); if (!v) bad++; };
await page.goto(`${BASE}/?solo&test=1&clock=manual&bots=0&name=Blake&map=city&rounds=2&ready=0&day=400&dark=30&prep=5`); await page.waitForFunction(() => window.__rb?.status() === "live"); const ev = (f, a) => page.evaluate(f, a), adv = (n) => ev((n) => { if (n > 2) __rb.skip(n - 2); __rb.advance(Math.min(2, n)); }, n); console.log("  up");
const state = () => ev((id) => { const h = __rb.hostSim(), it = h.items.filter((i) => i.id === id)[0]; return { box: __rb.board().want === "folder", chart: __rb.board().want === "map", want: __rb.board().want, bar: document.getElementById("charge").style.display === "block", held: h.players[0].held, pockets: h.players[0].pockets, it, problems: h.problems }; }, ball);
let ball = 0;
/** a fresh ball in your hands, half wound up (once the last throw's cooldown, or lying on your back, is over) */
async function wind() {
  await ev(() => { __rb.act("drop"); __rb.place(0, 19, 0); __rb.look(2.2, 0); __rb.drive({ yaw: 2.2, mz: 0, mx: 0, sprint: false, crouch: false, jump: false }); }); await adv(120); ball = await ev(() => __rb.give(0, "bowling_ball")); await adv(30);
  if ((await state()).held !== ball) { await page.keyboard.press("Digit1"); await adv(15); } if ((await state()).held !== ball) return false;
  for (let i = 0; i < 10; i++) { await ev(() => __rb.charge(true)); await adv(20); if ((await state()).bar) return true; } return false;
}
const cases = [
  ["let go: it's thrown", () => ev(() => __rb.charge(false)), (s) => !s.held && s.it.owner !== 0, 6],
  ["right click: you keep it", () => ev(() => document.querySelector("canvas").dispatchEvent(new MouseEvent("mousedown", { button: 2, bubbles: true }))), (s) => s.held === ball, 10],
  ["TAB while winding up: refused, still winding", () => page.keyboard.press("Tab"), (s) => s.held === ball && s.bar && !s.box, 10, () => ev(() => document.querySelector("canvas").dispatchEvent(new MouseEvent("mousedown", { button: 2, bubbles: true })))],
  ["M while winding up: refused, still winding", () => page.keyboard.press("KeyM"), (s) => s.held === ball && s.bar && !s.chart, 10, () => ev(() => document.querySelector("canvas").dispatchEvent(new MouseEvent("mousedown", { button: 2, bubbles: true })))],
  ["putting it down with G", () => page.keyboard.press("KeyG"), (s) => !s.held && s.it.owner !== 0, 20],
  ["knocked flat: it falls, once", () => ev(() => __rb.floor(0)), (s) => !s.held && !s.pockets && s.it.owner !== 0, 20, () => ev(() => __rb.advance(100))],
  ["nicked: it's evidence, not a throw", () => ev(() => __rb.nick(0)), (s) => !s.held && !s.pockets && s.it.owner !== 0, 20],
];
for (const [what, act, want, n, after] of cases) {
  if (!(await wind())) { ok(false, `${what} (couldn't wind up)`, await state()); continue; }
  await act(); await adv(n); const s = await state(); ok(want(s) && (!s.bar || /winding up/.test(what)) && !s.problems.length, what, s); const c = await ev((id) => __rb.hostSim().items.filter((i) => i.id === id).length, ball); if (c !== 1) ok(false, "there is one ball", c); if (after) { await after(); await adv(20); }
}
ok(await ev(() => __rb.jail(0)) > 0, "and you're in a cell"); ok(!errs.length, "no page errors", errs); console.log(bad ? "SOMETHING FAILED" : "ALL OK"); await b.close(); process.exit(bad ? 1 : 0);
