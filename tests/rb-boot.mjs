// RB39.2: WHEN THE GAME CAN'T START, what does it say? No WebGL; a file that never arrives; an unexpected error; and RETRY after each. Then a graphics card lost in the middle of a game: given back, and not.
// node tests/rb-boot.mjs <dir>   (preview on 4183, or BASE=)
import { chromium } from "playwright"; import { mkdirSync } from "node:fs";
const OUT = process.argv[2] ?? "boot", BASE = process.env.BASE ?? "http://localhost:4183"; mkdirSync(OUT, { recursive: true }); let fails = 0;
const ok = (y, m, got) => { if (!y) fails++; console.log(`  ${y ? "ok  " : "FAIL"} ${m}${y || got === undefined ? "" : ": " + JSON.stringify(got)}`); };
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), HERE = `${BASE}/?solo&test=1&map=city&bots=0&rivals=0&name=B`;
const card = (p) => p.evaluate(() => { const q = document.getElementById("boot"); return q ? { head: q.querySelector("strong").textContent, says: q.querySelector("p").textContent, retry: !q.querySelector("button").hidden, kind: window.bootFailure?.kind, said: window.bootFailure?.said } : null; });
const alive = (p) => p.waitForFunction(() => window.__rb?.status() === "live" && !document.getElementById("boot"), null, { timeout: 90000 }).then(() => true, () => false), failed = (p) => p.waitForFunction(() => window.bootFailure, null, { timeout: 60000 }).then(() => true, () => false);
const one = async (name, want, rig, unrig) => {
  const c = await b.newContext({ viewport: { width: 1000, height: 640 } }), p = await c.newPage(), log = []; p.on("console", (m) => { if (m.type() === "error") log.push(m.text()); });
  await rig(p); await p.goto(HERE + "&draw=0").catch(() => {}); ok(await failed(p), `${name}: it gives up`); const q = await card(p);
  ok(q?.kind === want, `${name}: and knows it is "${want}"`, q); ok(q?.retry, "  with a RETRY button"); ok(want === "network" ? /connection/i.test(q?.says) : !/connection/i.test(q?.says), "  the connection is blamed only when it's to blame", q?.says);
  ok(log.some((l) => l.includes("couldn't start (" + want)), "  the technical part is in the console", log.slice(0, 2)); ok(!/THREE|TypeError|null/.test(q?.says ?? ""), "  and not on the screen", q?.says); await p.screenshot({ path: `${OUT}/${name.replace(/\W+/g, "-")}.png` });
  await unrig(p); await p.click("#boot button"); ok(await alive(p), `${name}: put right, RETRY starts the game`);
  const n = await p.evaluate(() => ({ views: document.querySelectorAll("canvas#view").length, sessions: window.__rb?.roster().length, fail: !!window.bootFailure })); ok(n.views === 1 && n.sessions === 1 && !n.fail, "  one picture, one bandit, nothing left over", n); await c.close();
};
const MAIN = /assets\/index-.*\.js/;
await Promise.all([
  one("no webgl", "graphics", (p) => p.addInitScript(() => { if (sessionStorage.getItem("fixed")) return; const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; }), (p) => p.evaluate(() => sessionStorage.setItem("fixed", "1"))),
  one("a file that never arrives", "network", (p) => p.route(MAIN, (r) => r.abort()), (p) => p.unroute(MAIN)),
  one("a surprise", "other", (p) => p.route(MAIN, (r) => r.fulfill({ contentType: "text/javascript", body: "const box = null; box.fold();" })), (p) => p.unroute(MAIN)),
]);
const p = await b.newPage({ viewport: { width: 640, height: 360 } }); await p.goto(HERE); ok(await alive(p), "a game in progress");
const lose = (back) => p.evaluate((back) => { const e = __rb.stage.renderer.getContext().getExtension("WEBGL_lose_context"); window.ext = e; e.loseContext(); if (back) setTimeout(() => e.restoreContext(), 500); }, back), told = () => p.evaluate(() => document.getElementById("lostcard")?.textContent ?? "");
await lose(true); await p.waitForTimeout(6500); ok(!(await told()), "the graphics card is lost and given back: nobody is bothered", await told()); ok(await p.evaluate(() => !__rb.stage.renderer.getContext().isContextLost()), "  and it is really back");
await lose(false); await p.waitForTimeout(6000); ok(/RELOAD/.test(await told()), "lost and NOT given back: it says so"); await p.screenshot({ path: `${OUT}/lost-card.png` }).catch(() => {});
await p.evaluate(() => window.ext.restoreContext()); await p.waitForTimeout(2500); ok(!(await told()), "it comes back late after all: the notice goes away");
console.log(fails ? `${fails} FAILED` : "ALL OK"); await b.close(); process.exit(fails ? 1 : 0);
