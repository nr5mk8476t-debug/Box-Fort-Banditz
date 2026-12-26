// RB28: a play-through of the clock tower with real keys: sell, scrap, craft, build, buy, the news, the clock, a lost graphics card.
// Usage: node tests/rb-square-play.mjs <dir>   (preview on 4183)
import { chromium } from "playwright"; import { mkdirSync } from "node:fs"; import { join } from "node:path";
const OUT = process.argv[2] ?? "square-play", BASE = process.env.BASE ?? "http://localhost:4183", PART = process.env.PART ?? "all"; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), bad = []; page.on("pageerror", (e) => bad.push(String(e))); page.on("console", (m) => { if (m.type() === "error" && !/ReadPixels|favicon/.test(m.text())) bad.push(m.text()); });
let ok = true; const check = (w, good, more = "") => { console.log(`  ${good ? "ok  " : "FAIL"} ${w}${more !== "" ? `  (${more})` : ""}`); if (!good) ok = false; };
const ev = (f, a) => page.evaluate(f, a), adv = (n) => ev((n) => { if (n > 4) window.__rb.skip(n - 3); window.__rb.advance(Math.min(n, 3)); }, n) /* (only the last few frames are drawn) */, P = Math.PI;
const open = async (q) => { await page.goto(`${BASE}/?solo&test=1&map=city&clock=manual&bots=0&name=Blake&${q}${process.env.ARCH ? "&arch=" + process.env.ARCH : ""}${process.env.EXTRA ?? ""}`); await page.waitForFunction(() => window.__rb?.status() === "live", null, { timeout: 120000 }); await page.waitForFunction(() => window.__rb.warmed(), null, { timeout: 90000 }); await adv(20); };
const stand = async (x, z, yaw) => { await ev(([x, z, yaw]) => { const r = window.__rb; r.place(r.slot(), x, z, 0); r.look(yaw, 0); r.drive({ yaw, pitch: 0 }); }, [x, z, yaw]); await adv(24); };
const key = async (k) => { await page.keyboard.press(k); await adv(14); }, prompt = () => page.locator("#prompt").textContent(), inv = () => ev(() => window.__rb.inv()), shot = (n) => page.screenshot({ path: join(OUT, n + ".png") });
const AT = { sell: [0, 9.4, P], scrap: [9.4, 0, -P / 2], build: [0, -9.4, 0], gear: [-9.4, 0, P / 2] };
if (PART === "all" || PART === "stash") {
  await open("rounds=0&hour=10"); const slot = await ev(() => window.__rb.slot());
  await stand(...AT.sell); check("nothing to sell: Penny says so", /SELL TO PENNY/.test(await prompt()) && /stash is empty/.test(await prompt()));
  await ev((s) => window.__rb.stashGive(s, 6), slot); await adv(20); const had = (await inv()).bank.length; check("the prompt says what your stash is worth", had > 0 && /\$[\d,]+ in your stash/.test(await prompt()), await prompt());
  await key("e"); check("E opens PENNY PINCHER's till", /penny pincher/i.test(await page.locator("#lootbox").textContent())); await shot("play-1-sell");
  await page.locator("#lootbox .tick").first().click(); await adv(4); const sell = page.locator('#lootbox [data-do="trade"]'); await sell.click(); await page.waitForTimeout(400); await adv(4); if (await sell.count() && /really/i.test(await sell.textContent())) await sell.click(); await adv(20);
  const a = await inv(); check("sold: cash up, stash down", a.cash > 0 && a.bank.length < had, `$${a.cash}, ${a.bank.length} left`); await key("Tab");
  await stand(0, 9.4, 0); check("back to the counter: no till", !/SELL TO PENNY/.test(await prompt()));
  await stand(...AT.scrap); check("STEVE's prompt: SCRAP WITH STEVE, and the sling", /SCRAP WITH STEVE/.test(await prompt()) && /PADDED SLING/.test(await prompt()), await prompt());
  await key("e"); check("E opens SCRAPPY STEVE's", /scrappy steve/i.test(await page.locator("#lootbox").textContent())); await page.locator("#lootbox .tick").first().click(); await adv(4); const cut = page.locator('#lootbox [data-do="trade"]'); await cut.click(); await page.waitForTimeout(400); await adv(4); if (await cut.count() && /really/i.test(await cut.textContent())) await cut.click(); await adv(30); await shot("play-2-scrap");
  const c = await inv(); check("scrapped: parts up, cash the same", Object.values(c.mats).some((n) => n > 0) && c.cash === a.cash, JSON.stringify(c.mats)); await key("Tab"); await adv(20); await shot("play-3-shredder");
}
if (PART === "all" || PART === "shops") {
  await open("rounds=0&hour=10"); const slot = await ev(() => window.__rb.slot()); await ev((s) => { window.__rb.cash(s, 5000); window.__rb.mats(s, { wood: 9, metal: 9 }); }, slot); await adv(12);
  await stand(...AT.build); check("DAVE's prompt: BUILD WITH DAVE and the price", /BUILD WITH DAVE/.test(await prompt()) && /next:/.test(await prompt()), await prompt());
  await key("e"); await shot("play-4-build"); const cash0 = (await inv()).cash; await key("1"); await key("1"); const cash1 = (await inv()).cash; check("paid Dave once, for two presses", cash1 < cash0, `$${cash0 - cash1}`);
  await adv(200); const lv = await ev(() => window.__rb.fortLv()); check("the fort went up one level", (Array.isArray(lv) ? lv[slot] : lv) === 2, JSON.stringify(lv)); check("one bill only", (await inv()).cash === cash1);
  await stand(...AT.gear); check("BARRY's prompt: GEAR FROM BARRY", /GEAR FROM BARRY/.test(await prompt()), await prompt()); await key("e"); await shot("play-5-gear"); await key("1"); check("bought a bag from Barry", (await inv()).gear !== 0);
  { const n = await ev(() => window.__rb.trolleys?.()?.filter?.((t) => t.state > 0).length ?? 0); await key("8"); await adv(20); const t = await ev(() => window.__rb.trolleys()); check("and a trolley", (Array.isArray(t) ? t : []).filter((t) => t.state > 0).length > n); }
  { const s0 = await ev(() => window.__rb.me()); await page.mouse.click(640, 360); await adv(8); check("a click in the shop isn't a punch", !(await ev(() => window.__rb.events?.()?.some?.((e) => e.t === "punch") ?? false)) && Math.abs((await ev(() => window.__rb.me())).x - s0.x) < 0.2); }
  await stand(0, 0 - 20, 0); check("walk away: the card shuts", (await page.locator("#shop").getAttribute("class")).includes("hidden"));
}
if (PART === "all" || PART === "card") { // a lost graphics card
  await open("rounds=0&hour=10");
  await stand(3, -21, -0.1); await shot("play-6-before-card"); const t0 = await ev(() => window.__rb.perf().triangles); await ev(() => window.__rb.loseCard()); await page.waitForTimeout(2500); await adv(40); await shot("play-7-after-card"); const t1 = await ev(() => window.__rb.perf().triangles); check("the tower comes back after a lost graphics card", Math.abs(t1 - t0) / t0 < 0.08, `${t0} then ${t1} triangles`);
}
if (PART === "all" || PART === "clock") {
  await open("rounds=2&ready=3&day=30&dark=14&prep=14"); await stand(0, -19, 0);
  const phase = () => ev(() => window.__rb.match()), hold = async (secs) => { for (let i = 0; i < secs; i += 2) await ev(() => window.__rb.skip(119)); };
  await hold(5); const seen = new Set(), pics = {}; let banner = 0;
  for (let t = 0; t < 125; t += 2) { await hold(2); const m = await phase(), p = m.tod.phase; if (!pics[p]) { pics[p] = 1; await shot("clock-" + p); } const h = await page.locator("#tnn").evaluate((e) => (e.classList.contains("hidden") ? "" : e.textContent)); if (h) { seen.add(h); if (!banner++) await shot("clock-news"); } if (p === "over" || p === "sudden") { await hold(4); await shot("clock-end"); break; } }
  check("the match went through its phases", ["day", "night", "prep"].every((p) => pics[p]), Object.keys(pics).join(" ")); check("TNN had something to say", seen.size >= 1, [...seen].join(" | ").slice(0, 400));
}
check("no errors", !bad.length, [...new Set(bad)].slice(0, 4).join(" / ")); console.log(ok ? "ALL OK" : "SOMETHING FAILED"); await b.close(); process.exit(ok ? 0 : 1);
