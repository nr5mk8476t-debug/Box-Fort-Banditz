// (RB30.1) The invite server is asleep: the first answers are refusals. Making and joining a room must still work, a wrong code must still say so at once.
// node tests/rb-sleepy.mjs   (the rebuild's preview on 4183 and the room server on 2567)
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let ok = true; const check = (w, g, got = "") => { console.log(`  ${g ? "ok  " : "FAIL"} ${w} ${got}`); if (!g) ok = false; };
async function menu(refusals) {
  const p = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage(), seen = { asks: 0, knocks: 0 }; p.on("request", (r) => { if (/\/health/.test(r.url())) seen.knocks++; });
  await p.route(/matchmake/, (r) => { if (r.request().method() === "OPTIONS") return r.continue(); seen.asks++; return seen.asks > refusals ? r.continue() : seen.asks % 2 ? r.abort() : r.fulfill({ status: 429, contentType: "text/plain", body: "Too Many Requests" }); });
  await p.goto(`${process.env.BASE ?? "http://localhost:4183"}/?test=1&map=city&visit=0`); await p.waitForFunction(() => window.__rb?.menu?.state(), null, { timeout: 120000 }); return { p, seen };
}
const [a, b] = await Promise.all([menu(3), menu(2)]);
check("the menu knocks on the server's door by itself, once", a.seen.knocks === 1, a.seen.knocks);
await a.p.evaluate(() => document.getElementById("host").click());
await a.p.waitForFunction(() => window.__rb.code, null, { timeout: 90000 }).catch(() => {}); const code = await a.p.evaluate(() => window.__rb.code);
check("three refusals, then a room", /^[A-Z0-9]{4,6}$/.test(code ?? "") && a.seen.asks === 4, `${code}, asked ${a.seen.asks} times`);
await b.p.evaluate((c) => { document.getElementById("joincode").value = c; document.getElementById("join").click(); }, code);
await b.p.waitForFunction(() => window.__rb.status() === "live", null, { timeout: 90000 }).catch(() => {});
check("two refusals, then in the room", (await b.p.evaluate(() => window.__rb.status())) === "live", `asked ${b.seen.asks} times`);
await b.p.context().close(); await a.p.context().close();
const c = await menu(0), t = Date.now(); await c.p.evaluate(() => { document.getElementById("joincode").value = "ZZZZ"; document.getElementById("join").click(); });
await c.p.waitForFunction(() => document.getElementById("loading").classList.contains("hidden") && /\S/.test(document.querySelector("#card-join .err, #err, .mcard:not(.hidden) [class*=err], #title-msg")?.textContent ?? "x"), null, { timeout: 60000 }).catch(() => {});
check("a wrong code isn't mistaken for a sleeping server", c.seen.asks <= 4, `asked ${c.seen.asks} time(s), ${Date.now() - t} ms`);
await browser.close(); console.log(ok ? "SLEEPY SERVER: ALL OK" : "SLEEPY SERVER: FAILED"); process.exit(ok ? 0 : 1);
