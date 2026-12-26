// RB33: HOME SECURITY in the page. Pictures of all four at three levels by night, DAVE's order book, and a play check: walk into each at a rival's fort.
// Usage: node tests/rb-snare-shots.mjs <dir>   (preview on 4183, or BASE=). ONLY=look,dave,play  SIZE=1280x720
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const OUT = process.argv[2] ?? "snares", BASE = process.env.BASE ?? "http://localhost:4183", ONLY = (process.env.ONLY ?? "look,dave,play,penny").split(","), [W, H] = (process.env.SIZE ?? "1280x720").split("x").map(Number);
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let ok = true; const errors = [], check = (what, good, note = "") => { console.log(`  ${good ? "ok  " : "FAIL"} ${what}${note ? ` (${note})` : ""}`); if (!good) ok = false; };
async function open(extra = "") {
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage(); page.setDefaultTimeout(120000); page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&name=Blake&rounds=2&ready=0&day=2&dark=240${extra}`);
  await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 });
  const ev = (fn, a) => page.evaluate(fn, a), go = (n) => ev((n) => window.__rb.advance(n), n);
  // (a shout is on the screen for well under a second: write each one down as it appears)
  await ev(() => { window.said = []; for (const id of ["pops", "toasts"]) new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) window.said.push(n.textContent); }).observe(document.getElementById(id), { childList: true }); });
  await ev(() => window.__rb.skip(200)); await go(10);
  return { page, ev, go, shot: (name) => page.screenshot({ path: join(OUT, name + ".png"), timeout: 120000 }) };
}
const job = { async look() {
  const { page, ev, go, shot } = await open("&visit=0");
  await page.addStyleTag({ content: "#hud,#perf,#banner,#label,#prompt{visibility:hidden!important}" });
  for (const lv of [1, 2, 3, 5, 6]) {
    await ev((lv) => { window.__rb.fortSet(1, lv); window.__rb.snareSet(1, 15); }, lv); await go(20);
    const f = await ev(() => { const f = window.__rb.fortAt(1); return { a: f.at(-2.4, 11.4), b: f.at(0.3, 3.5), c: f.at(-1.4, 1.5), d: f.at(-0.6, -4) }; });
    await ev((c) => window.__rb.spectate(c), [f.a[0], 2.3, f.a[1], f.b[0], 0.6, f.b[1], 62]); await go(6); await shot(`look-${lv}`);
    if (lv > 2) { const g = await ev(() => { const f = window.__rb.fortAt(1); return [f.at(1.4, 3.4), f.at(-1.2, -2.4)]; }); await ev((c) => window.__rb.spectate(c), [g[0][0], 1.9, g[0][1], g[1][0], 0.4, g[1][1], 72]); await go(6); await shot(`inside-${lv}`); }
  }
  const p = await ev(() => window.__rb.perf()); console.log("  cost of the last view:", p.draws, "draws,", p.triangles, "triangles");
}, async dave() {
  const { page, ev, go, shot } = await open();
  await ev(() => { window.__rb.cash(0, 500); window.__rb.mats(0, { rubber: 2, metal: 2 }); }); await ev(() => window.__rb.fortSet(0, 3));
  await page.waitForFunction(() => window.__rb.warmed()); // (his photographs are taken while the game gets ready)
  const at = await ev(() => { const p = window.__rb.map().buildPad; return { x: p.x, z: p.z, yaw: Math.atan2(-p.x, -p.z) }; }); await ev((a) => window.__rb.place(0, a.x, a.z, 0), at); await ev((a) => window.__rb.look(a.yaw, 0), at); await go(20);
  await page.keyboard.press("KeyE"); await go(6); await page.keyboard.press("Digit2"); await go(40); await page.waitForTimeout(700); await shot("dave-security");
  const fits = await ev(() => { const s = document.querySelector("#shop"), r = s.getBoundingClientRect(); return { h: s.scrollHeight - s.clientHeight, top: r.top, bottom: innerHeight - r.bottom, text: s.innerText }; });
  check("the page fits the screen", fits.h <= 1 && fits.top >= 0 && fits.bottom >= 0, JSON.stringify([fits.h, fits.top, fits.bottom])); check("all five are on it", /Unwelcome/.test(fits.text) && /Divorce/.test(fits.text) && /Sticky/.test(fits.text) && /Boxing Day/.test(fits.text) && /Padlock/.test(fits.text));
  await page.keyboard.press("Digit1"); await go(20); await page.keyboard.press("Digit3"); await go(30);
  check("the mat is fitted and the tape isn't (no fabric)", (await ev(() => window.__rb.snares()[0])) === 1); await page.keyboard.press("Digit4"); await go(30);
  check("the glove goes on too", (await ev(() => window.__rb.snares()[0])) === 9); await page.keyboard.press("Digit2"); await go(20); check("and that's all there is room for at level 3", (await ev(() => window.__rb.snares()[0])) === 9); await shot("dave-fitted");
  check("the books balance", (await ev(() => window.__rb.check())).length === 0); await page.keyboard.press("Digit6"); await go(5); check("6 goes back to the fort", /Next/.test(await ev(() => document.querySelector("#shop").innerText)));
}, async penny() {
  const { page, ev, go, shot } = await open("&prep=20"); await ev(() => window.__rb.stashGive(0, ["guitar", "power_drill"]));
  const at = await ev(() => { const p = window.__rb.map().sellPad; return { x: p.x, z: p.z, yaw: Math.atan2(-p.x, -p.z) }; }); await ev((a) => { window.__rb.place(0, a.x * 1.12, a.z * 1.12, 0); window.__rb.look(a.yaw, 0.02); }, at); await go(20);
  const prompt = () => ev(() => document.querySelector("#prompt").textContent); await page.waitForTimeout(400); await go(20); check("at night her prompt says she has gone home", /GONE HOME/i.test(await prompt()), await prompt()); await shot("penny-night");
  await page.keyboard.press("KeyE"); await go(6); check("and E sells nothing", (await ev(() => window.__rb.inv().bank.length)) === 2 && /opens at the bell/i.test(await ev(() => window.said.join(" | "))));
  for (let i = 0; i < 40 && (await ev(() => window.__rb.match().tod.phase)) === "night"; i++) await ev(() => window.__rb.skip(400)); await ev((a) => { window.__rb.place(0, a.x * 1.12, a.z * 1.12, 0); window.__rb.look(a.yaw, 0.02); }, at); await go(20); await page.waitForTimeout(400); await go(20);
  check("at the bell she is back", /SELL TO PENNY/i.test(await prompt()), await prompt()); await shot("penny-bell");
}, async play() {
  const { page, ev, go, shot } = await open();
  await ev(() => { window.__rb.fortSet(1, 3); window.__rb.snareSet(1, 15); window.__rb.letIn(0, 1, 900); }); await go(20);
  const f = await ev(() => { const f = window.__rb.fortAt(1), a = f.at(0, 0), b = f.at(0, 1); return { gate: f.at(0, 9.3), tape: f.at(window.__rb.patch("tape", 3).u, window.__rb.patch("tape", 3).v + 1.3), glove: f.at(window.__rb.patch("glove", 3).u, window.__rb.patch("glove", 3).v + 1.4), yaw: Math.atan2(a[0] - b[0], a[1] - b[1]) }; });
  const shaders = () => ev(() => window.__rb.stage.renderer.info.programs.length); await page.waitForFunction(() => window.__rb.warmed()); await go(5); const s0 = await shaders();
  const put = async (p) => { await ev((a) => { window.__rb.place(0, a[0][0], a[0][1], 0); window.__rb.look(a[1], -0.12); }, [p, f.yaw]); await go(6); }, me = () => ev(() => { const p = window.__rb.me(); return [p.x, p.z]; }), text = () => ev(() => window.said.splice(0).join(" | "));
  await put(f.gate); await shot("play-gate"); const from = await me(); await page.keyboard.down("KeyW"); await go(26); await page.keyboard.up("KeyW"); await go(10); await shot("play-mat"); const said = await text(); await go(40); const to = await me();
  check("the mat threw me out", Math.hypot(to[0] - from[0], to[1] - from[1]) < 6 && /BOING|welcome mat/i.test(said));
  await put(f.tape); const t0 = await me(); await page.keyboard.down("KeyW"); await go(34); const t1 = await me(); await shot("play-tape"); await page.keyboard.up("KeyW"); const far = Math.hypot(t1[0] - t0[0], t1[1] - t0[1]); check("and the bell gave me away", /knows you're here/i.test(await text())); check("half a second of walking onto the tape gets me nowhere much", far < 2.6, far.toFixed(1) + " m");
  await put(f.glove); await page.keyboard.down("KeyW"); for (let i = 0; i < 40 && !(await ev(() => window.__rb.me().knockT > 0)); i++) await go(1); await page.keyboard.up("KeyW"); await go(5); await shot("play-glove"); await go(16); await shot("play-glove-after"); check("no shader was built for any of it", (await shaders()) === s0); { const heard = await text(); check("the glove got me", /CHRISTMAS|free gift/i.test(heard), JSON.stringify([heard, await ev(() => { const p = window.__rb.me(), f = window.__rb.fortAt(1).at(0, 0); return [p.x - f[0], p.z - f[1], p.knockT]; })])); } check("the books balance", (await ev(() => window.__rb.check())).length === 0);
} };
await Promise.all(ONLY.map(async (n) => { try { await job[n](); } catch (e) { ok = false; console.log("ERR", n, String(e).slice(0, 400)); } }));
check("no page errors", !errors.length, errors.slice(0, 3).join(" | ")); await browser.close(); console.log(ok ? "ALL OK" : "BAD"); process.exit(ok ? 0 : 1);
