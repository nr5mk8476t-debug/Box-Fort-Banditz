// RB38.2: SHUT THE TAB, OPEN THE LINK AGAIN. Real browser windows (one browser for the host, one shared by the friend's windows, as at home). In a room with seats to spare and in a full one: a shut tab, a refresh, a copied tab,
// two tabs open at once, two shut and two opened. node tests/rb-tab-net.mjs   (room server 2567, preview 4183) DRAW=0
import { chromium } from "playwright";
const BASE = process.env.BASE ?? "http://localhost:4183", LAG = process.env.LATENCY ? `&lag=${process.env.LATENCY}` : "";
let fails = 0; const bad = [];
const ok = (y, m, got) => { if (!y) fails++; console.log(`  ${y ? "ok  " : "FAIL"} ${m}${y || got === undefined ? "" : ": " + JSON.stringify(got)}`); };
const b = await chromium.launch({ executablePath: process.env.PW_CHROME ?? "/opt/pw-browsers/chromium", args: ["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const fresh = () => b.newContext({ viewport: { width: 320, height: 180 } });
const page = async (ctx, u) => { const p = await ctx.newPage(); p.setDefaultTimeout(110000); p.on("pageerror", (e) => bad.push(String(e))); await p.addInitScript(() => localStorage.setItem("bfb.rb.settings.v1", JSON.stringify({ graphics: 0, sunlight: false }))); await p.goto(`${BASE}/?${u}&map=city&test=1${LAG}${process.env.DRAW === "1" ? "" : "&draw=0"}`); return p; };
const until = (p, f, a, t = 120000) => p.waitForFunction(f, a, { timeout: t, polling: 100 }).then(() => true, () => false);
const live = (p) => until(p, () => window.__rb?.status() === "live" && __rb.slot() >= 0);
const slot = (p) => p.evaluate(() => __rb.slot());
const A = await page(await fresh(), "host=1&name=Ann&rounds=6&ready=1"); ok(await until(A, () => window.__rb?.code && __rb.status() === "live"), "a room");
const code = await A.evaluate(() => __rb.code), join = (ctx, name) => page(ctx, `join=${code}&name=${name}`);
const seated = () => A.evaluate(() => __rb.roster().map((r) => [r.slot, r.name, r.connected]));
const cash = (s) => A.evaluate((s) => __rb.hostSim().players.find((p) => p.slot === s)?.cash, s);

const home = await fresh();
let B = await join(home, "Bob"); ok(await live(B), "Bob comes in: two of four seats taken");
const seat = await slot(B); await A.evaluate((s) => __rb.cash(s, 321), seat); await A.waitForTimeout(300); const had = await cash(seat);
await B.close({ runBeforeUnload: false }); await A.waitForTimeout(1500);
B = await join(home, "Bob"); ok(await live(B), "shuts his tab, opens the link again");
ok(await slot(B) === seat, "his own seat, with empty ones to spare", [await slot(B), seat]); ok(await cash(seat) === had && had >= 321, "and his own money", [await cash(seat), had]); ok((await seated()).length === 2, "nobody new sat down", await seated());
await B.reload(); ok(await live(B) && await slot(B) === seat, "a refresh: the same seat", await slot(B)); ok((await seated()).length === 2, "still two people", await seated());

// a second window while the first is open is a second bandit, and leaves the first alone
let B2 = await join(home, "Bee"); ok(await live(B2) && await slot(B2) !== seat, "a second tab, the first still open: another bandit"); await A.waitForTimeout(1500);
ok(await B.evaluate(() => __rb.status()) === "live" && await slot(B) === seat, "the first tab still has its own");
const seat2 = await slot(B2), D = await join(await fresh(), "Dee"); ok(await live(D), "a fourth: the room is full", await D.evaluate(() => [window.__rb?.status(), window.__rb?.code, document.body.innerText.slice(0, 200)]));
const E = await join(home, "Eve"); ok(await until(E, () => window.__rb?.status() === "full"), "a fifth is told so, and takes nobody's seat"); await E.close(); ok((await seated()).every((r) => r[2]), "all four still there", await seated());

// both of the shared browser's tabs shut in a full room, both opened again at once
await B.close(); await B2.close(); await A.waitForTimeout(1500);
const [X, Y] = await Promise.all([join(home, "Bob"), join(home, "Bee")]); ok(await live(X) && await live(Y), "two tabs shut in a full room, two opened at the same moment: both back in", await Promise.all([X, Y].map((p) => p.evaluate(() => [__rb.status(), document.body.innerText.slice(0, 160)]))));
const got = [await slot(X), await slot(Y)].sort(); ok(JSON.stringify(got) === JSON.stringify([seat, seat2].sort()), "the two seats they had, one each", [got, [seat, seat2]]);
await A.waitForTimeout(2500); ok(await X.evaluate(() => __rb.status()) === "live" && await Y.evaluate(() => __rb.status()) === "live", "and neither pushes the other out"); ok((await seated()).length === 4 && (await seated()).every((r) => r[2]), "four people, all there", await seated());
ok(!bad.length, "no page errors", bad.slice(0, 2)); console.log(fails ? fails + " FAILED" : "ALL OK"); await b.close(); process.exit(fails ? 1 : 0);
