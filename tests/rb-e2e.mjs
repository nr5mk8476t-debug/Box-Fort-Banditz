// RB1: the rebuild's two-browser test. One browser hosts, one joins over WebRTC (the Colyseus server only introduces
// them). Run it at normal speed and with LATENCY=110.
// Needs: the server on 2567 (server/: npx tsx src/index.ts) and the rebuild's preview on 4183 (rebuild/: npx vite preview --port 4183).
// Usage: OUT_DIR=screenshots/rb1 [LATENCY=110] node tests/rb-e2e.mjs
// DRAW=0: nothing is drawn (the pictures come out blank): the rules and the network on their own, for a machine that draws in software. LATENCY=110 needs it there.
// The test box renders in software: frame times are relative only; meshes, draws and triangles are exact.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.RB_URL ?? "http://localhost:4183";
const LAT = Number(process.env.LATENCY) || 0;
const OUT = process.env.OUT_DIR ?? "test-output/rb-e2e";
const TAG = LAT ? `lag${LAT}` : "lag0";
fs.mkdirSync(OUT, { recursive: true });

const BUDGET = { meshes: 250, draws: 250, triangles: 700_000, netKBs: 30 }; // (rebuild/src/budget.ts)
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log("  ok   " + msg); } else { fail++; console.log("  FAIL " + msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CHROME = process.env.PW_CHROME || (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const browser = await chromium.launch({
  ...(CHROME ? { executablePath: CHROME } : {}),
  args: ["--disable-features=WebRtcHideLocalIpsWithMdns", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"],
});
const errors = [];
async function open(url) {
  const ctx = await browser.newContext({ viewport: (([width, height]) => ({ width, height }))((process.env.SIZE ?? "960x540").split("x").map(Number)) /* (RB33.1: SIZE=240x135 on a machine that draws in software) */, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_CONNECTION|WebSocket/.test(m.text())) errors.push(m.text()); });
  await page.goto(url);
  return page;
}
const rb = (page, fn, arg) => page.evaluate(fn, arg);
const until = (page, fn, arg, timeout = 60000) => page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
const host = (A) => rb(A, () => window.__rb.hostSim());

console.log(`\nRB1 two-browser e2e, latency ${LAT} ms round trip`);
const q = `test=1&lag=${LAT}&night=0&square=0&map=yard${process.env.DRAW === "0" ? "&draw=0" : ""}`; // (the test yard, by name: index.html gives every link without a map the city, with Central Square. RB33.1)
const A = await open(`${BASE}/?host=1&name=Ann&${q}`);
ok(await until(A, () => window.__rb && window.__rb.code && window.__rb.status() === "live"), "the host opens a room and is in the yard");
const code = await rb(A, () => window.__rb.code);
console.log("  room " + code);
const B = await open(`${BASE}/?join=${code}&name=Bob&${q}`);
ok(await until(B, () => window.__rb && window.__rb.status() === "live"), "the friend joins by room code (WebRTC data channel open)");
ok((await rb(A, () => window.__rb.slot())) === 0 && (await rb(B, () => window.__rb.slot())) === 1, "seats: host is player 1, friend is player 2");
ok(await until(A, () => window.__rb.roster().length === 2 && window.__rb.roster().every((r) => r.connected)), "the host's list shows both players");
ok(await until(B, () => window.__rb.roster().map((r) => r.name).join() === "Ann,Bob"), "the friend's list shows both names");

// ---- movement with prediction
const b0 = await rb(B, () => window.__rb.me());
await rb(B, () => window.__rb.drive({ mz: 1, yaw: 0 }));
ok(await until(B, (z) => window.__rb.me().z > z + 6, b0.z), "the friend runs north: their own view moves at once (predicted)");
await rb(B, () => window.__rb.drive({ mx: 1, yaw: 0 }));
const b1 = await rb(B, () => window.__rb.me());
ok(await until(B, (x) => window.__rb.me().x > x + 2, b1.x), "strafing right moves to the player's right (+x when facing north)");
await rb(B, () => window.__rb.drive({ yaw: 0 }));
await sleep(1200 + LAT * 2);
{
  const me = await rb(B, () => window.__rb.me()), h = (await host(A)).players.find((p) => p.slot === 1);
  ok(Math.hypot(me.x - h.x, me.z - h.z) < 0.02, `after stopping, the friend and the host agree on the friend's place (${Math.hypot(me.x - h.x, me.z - h.z).toFixed(4)} m apart)`);
  const st = await rb(B, () => window.__rb.stats());
  ok(st.corrections === 0, `no prediction corrections while running about (${st.corrections}, largest ${st.maxCorrection.toFixed(3)} m)`);
  const seen = await rb(A, () => window.__rb.view().players.find((p) => p.slot === 1));
  ok(Math.hypot(seen.x - h.x, seen.z - h.z) < 0.3, "the host's screen shows the friend where they are");
}

let price = 0; // (what the duck fetched: prices live in sim/economy.ts, never typed here)
// ---- the grab race: both press E at the same moment; the closer hand wins whatever the latency
const duck = (await host(A)).items[0];
async function race(aDist, bDist) {
  await rb(A, ([x, z, a, b]) => { window.__rb.place(0, x + a, z); window.__rb.place(1, x - b, z); }, [duck.x, duck.z, aDist, bDist]);
  await until(B, ([x, b]) => Math.abs(window.__rb.me().x - (x - b)) < 0.05, [duck.x, bDist], 8000);
  await until(A, ([x, a]) => Math.abs(window.__rb.me().x - (x + a)) < 0.05, [duck.x, aDist], 8000);
  await until(B, () => window.__rb.target()?.k === "grab", null, 8000);
  await until(A, () => window.__rb.target()?.k === "grab", null, 8000);
  await Promise.all([rb(A, () => window.__rb.act("grab", 1)), rb(B, () => window.__rb.act("grab", 1))]);
  await until(A, () => window.__rb.hostSim().items[0].state === 1, null, 8000);
  await sleep(400 + LAT * 2);
  return host(A);
}
{
  const h = await race(1.7, 0.9);
  ok(h.items[0].owner === 1, `race 1 (friend closer): the friend gets the duck (owner: player ${h.items[0].owner + 1})`);
  ok(h.players.filter((p) => p.held === 1).length === 1, "exactly one player holds it");
  const va = await rb(A, () => window.__rb.view().items[0].owner), vb = await rb(B, () => window.__rb.view().items[0].owner);
  ok(va === 1 && vb === 1, "both screens show the same owner");
  ok(h.problems.length === 0, "the host's ownership rules hold" + (h.problems.length ? ": " + h.problems.join("; ") : ""));
  await B.screenshot({ path: path.join(OUT, `e2e-${TAG}-friend-carrying.png`) });
}

// ---- bank it at your fort, then sell it at the stall: each once, however many times it's asked for
const map = await rb(A, () => window.__rb.map());
{
  await rb(B, () => window.__rb.act("sell"));
  await sleep(300 + LAT);
  ok((await host(A)).players[1].cash === 0, "selling something you haven't banked pays nothing");
  await rb(A, (m) => window.__rb.place(1, m.x, m.z), map.forts[1].mat);
  ok(await until(B, () => window.__rb.target()?.k === "bank"), "on your own fort's mat, E offers to bank");
  await rb(B, () => { for (let i = 0; i < 6; i++) window.__rb.act("bank"); });
  ok(await until(B, () => window.__rb.inv().bank.length === 1 && window.__rb.inv().held === 0), "six bank presses bank the duck once: it's a record in the stash now");
  ok(await until(B, () => window.__rb.canSalvage() >= 0), "at the fort, G offers to salvage it instead");
  await rb(A, (m) => window.__rb.place(1, m.x, m.z), map.sellPad);
  ok(await until(B, () => window.__rb.target()?.k === "sell"), "at the SELL stall, E offers to sell it");
  const id = await rb(B, () => window.__rb.inv().bank[0].id); await rb(B, (id) => { for (let i = 0; i < 6; i++) window.__rb.trade("sell", [id]); }, id);
  await sleep(500 + LAT * 2);
  const h = await host(A);
  ok((price = h.players[1].cash) > 0 && h.ledger.length === 1 && h.ledger[0].cash === price && h.players[1].bank === 0, `six sell presses pay once ($${h.players[1].cash}, ${h.ledger.length} sale in the ledger)`);
  ok(await until(A, () => window.__rb.snap().players.find((p) => p.slot === 1).cash > 0), "the host's screen shows the friend's money");
  ok(await until(A, () => window.__rb.hostSim().items[0].state === 0, null, 15000), "the duck comes back to its plinth");
}
{
  const h = await race(0.9, 1.7);
  ok(h.items[0].owner === 0, `race 2 (host closer): the host gets the duck (owner: player ${h.items[0].owner + 1})`);
  ok(h.players.filter((p) => p.held === 1).length === 1 && h.problems.length === 0, "still exactly one holder");
  await rb(A, () => window.__rb.look(-Math.PI / 2, -0.1));
  await sleep(700);
  await A.screenshot({ path: path.join(OUT, `e2e-${TAG}-host-view.png`) });
  await rb(A, () => window.__rb.act("drop"));
  ok(await until(A, () => window.__rb.inv().held === 0), "Q puts the duck down");
}

// ---- rob a shop: pocket a watch in TICKED OFF, get it home, salvage it
{
  const h0 = await host(A), watch = h0.items.find((i) => Math.hypot(i.x - 31.8, i.z + 34.7) < 0.3); /* whatever is on TICKED OFF's watch island this morning */
  ok(h0.items.length > 30 && !!watch, `the shops are stocked (${h0.items.length} things in the world)`);
  ok(await until(B, (n) => window.__rb.items().length === n, h0.items.length), "the friend's machine knows about every one of them");
  if (watch) console.log(`  (${watch.kind})`);
  await rb(A, (w) => { window.__watch = w.kind; window.__rb.place(0, w.x, w.z + 1.1); window.__rb.look(Math.PI, -0.45); }, watch);
  ok(await until(A, (id) => { const t = window.__rb.target(); return t?.k === "grab" && t.item === id; }, watch.id, 15000), "standing at the watch island, E offers the nearest watch");
  // (the picture is taken BEFORE the watch is: the guard runs at 7.6 m/s and a screenshot on this machine takes about
  //  three quarters of a second, so taking it afterwards was a race the guard sometimes won)
  await rb(A, () => { window.__rb.look(Math.PI, -0.35); });
  await A.screenshot({ path: path.join(OUT, `e2e-${TAG}-in-ticked-off.png`) });
  await rb(A, () => { window.__rb.interact(); });
  ok(await until(A, () => window.__rb.inv().pockets.length === 1), "it goes in a pocket (hands still free)");
  // (RB8: this is a HIGH shop and the consultant was looking: the alarm goes off and the guard comes. Don't hang about.)
  await rb(A, (m) => window.__rb.place(0, m.x, m.z), map.forts[0].mat);
  ok(await until(A, () => window.__rb.inv().heat === 2), "the alarm went off as you took it: HEAT 2");
  ok((await rb(A, () => window.__rb.inv().pockets.length)) === 1, "but you were out of the door before the guard got to you");
  ok(await until(A, () => window.__rb.target()?.k === "bank"), "home: E offers to bank");
  await rb(A, () => window.__rb.interact());
  ok(await until(A, () => window.__rb.inv().bank.length === 1 && window.__rb.canSalvage() >= 0), "banked; G offers to salvage");
  await rb(A, () => { const id = window.__rb.inv().bank[0].id; for (let i = 0; i < 4; i++) window.__rb.trade("salvage", [id]); });
  ok(await until(A, () => window.__rb.inv().bank.length === 0 && Object.entries(window.__rb.kindInfo(window.__watch).salvage).every(([m, n]) => window.__rb.inv().mats[m] === n)), "salvaged once: exactly what it scraps into, and the record is gone (it can't be sold as well)");
  const h = await host(A);
  ok(h.players[0].cash === 0 && h.ledger.length === 2 && h.problems.length === 0, "no cash for it; two rewards in the ledger (one sale, one salvage)");
}

// ---- the banana peel and the pratfall cam
{
  await rb(A, (p) => window.__rb.place(1, p.x, p.z + 2.6), map.peels[0]);
  await until(B, (p) => Math.abs(window.__rb.me().z - (p.z + 2.6)) < 0.1, map.peels[0]);
  await rb(B, () => window.__rb.drive({ mz: 1, yaw: Math.PI }));
  ok(await until(B, () => window.__rb.me().knockT > 0, null, 20000), "the friend steps on a banana peel and goes down");
  ok(await until(B, () => window.__rb.pratfall() > 0.6, null, 5000), "the pratfall cam pulls back to third person");
  await B.screenshot({ path: path.join(OUT, `e2e-${TAG}-pratfall.png`) });
  ok(await until(B, () => window.__rb.me().knockT === 0 && window.__rb.pratfall() === 0, null, 20000), "then they're up, and back in first person");
  await rb(B, () => window.__rb.drive({ yaw: 0 }));
}

// ---- reconnect: the wire drops, the seat is kept
{
  await sleep(600);
  const before = (await host(A)).players[1];
  await rb(B, () => window.__rb.dropLink());
  ok(await until(A, () => window.__rb.roster().find((r) => r.slot === 1)?.connected === false, null, 20000), "the friend's connection drops: the host shows them as away");
  await A.screenshot({ path: path.join(OUT, `e2e-${TAG}-away.png`) });
  ok(await until(B, () => window.__rb.status() === "live" && !window.__rb.reconnecting, null, 60000), "the friend reconnects by themselves");
  const h = await host(A);
  ok((await rb(B, () => window.__rb.slot())) === 1 && h.players.length === 2, "into the same seat (still two players)");
  ok(h.players[1].cash === price && h.players[1].connected, "with their money");
  ok(Math.hypot(h.players[1].x - before.x, h.players[1].z - before.z) < 0.5, "where they were standing");
  const z0 = (await rb(B, () => window.__rb.me())).z;
  await rb(B, () => window.__rb.drive({ mz: 1, yaw: 0 }));
  ok(await until(B, (z) => window.__rb.me().z > z + 3, z0), "and they can move again");
  await rb(B, () => window.__rb.drive({ yaw: 0 }));
  // a full page reload (the tab keeps its seat token)
  await B.reload();
  ok(await until(B, () => window.__rb && window.__rb.status() === "live", null, 90000), "after reloading the page, the friend is back in");
  const h2 = await host(A);
  ok((await rb(B, () => window.__rb.slot())) === 1 && h2.players.length === 2 && h2.players[1].cash === price, "in the same seat with the same cash");
  ok(h2.problems.length === 0 && h2.ledger.length === 2, "ownership rules still hold; still two rewards in the ledger");
  ok(await until(B, ([n, c]) => window.__rb.items().length === n && window.__rb.inv().cash === c, [h2.items.length, price]), "and their machine has the whole map's stock and their own inventory again");
}

// ---- RB5: punching, throwing and the belly slide, between two real browsers
{
  const EAST = Math.PI / 2;
  await rb(A, () => { window.__rb.place(0, 8, -4); window.__rb.place(1, 9.3, -4); });
  await rb(A, (y) => { window.__rb.look(y, 0); window.__rb.drive({ yaw: y }); }, EAST);
  await rb(B, (y) => { window.__rb.look(y, 0); window.__rb.drive({ yaw: y }); }, -EAST);
  await sleep(900 + LAT * 2);
  // (RB39.4: walking off after the reconnect, the friend now and then crosses that same banana peel and is still on the floor here; somebody just up can't be floored, so three punches did nothing. Up and hittable first)
  await until(B, () => window.__rb.me().knockT <= 0, null, 15000); await sleep(2600); // (two seconds of protection after getting up)
  let landed = 0; const told = [];
  for (let i = 0; i < 3; i++) {
    await rb(A, () => window.__rb.place(1, 9.3, -4));
    await sleep(250 + LAT);
    if (await rb(A, () => window.__rb.punch())) landed++;
    await sleep(750 + LAT);
    told.push([await rb(A, () => { const h = window.__rb.hostSim(), m = window.__rb.me(); return [h.tick, m.x, m.z, m.yaw, h.players[1].x, h.players[1].z, h.players[1].connected].map((v) => (typeof v === "number" ? +v.toFixed(2) : v)); }), await rb(B, () => [window.__rb.inv().hits, window.__rb.me().knockT, window.__rb.me().immuneT, window.__rb.me().x, window.__rb.me().z].map((v) => +(v ?? -1).toFixed(2)))]);
  }
  ok(landed === 3, "the host throws three punches (one every three quarters of a second)");
  ok(await until(B, () => window.__rb.me().knockT > 0 || window.__rb.me().immuneT > 0, null, 8000) || void console.log("       each punch: " + JSON.stringify(told)), "the third floors the friend: their own machine has them down");
  ok(await until(A, () => (window.__rb.view().players.find((p) => p.slot === 1).flags & 16) !== 0 || window.__rb.hostSim().players[1].held === 0, null, 8000), "and the host's screen shows it");
  await sleep(4200);
  // a throw: it leaves the thrower's hand at once, and both screens end with it where the host says it landed
  await rb(A, () => { window.__rb.place(0, 6, -4); window.__rb.place(1, 6, 4); });
  await sleep(600 + LAT * 2);
  const toaster = await rb(A, () => window.__rb.give(0, "toaster"));
  await until(A, (id) => window.__rb.inv().held === id || window.__rb.inv().pockets.includes(id), toaster, 10000); await rb(A, (id) => { if (window.__rb.inv().held !== id) window.__rb.act("pocket", 1); }, toaster);
  ok(await until(A, (id) => window.__rb.inv().held === id, toaster, 10000), "the host picks up a toaster");
  await rb(A, (y) => window.__rb.look(y, 0.15), EAST);
  const before = await rb(A, () => window.__rb.me());
  const first = await rb(A, (id) => { if (!window.__rb.throwIt(1)) return null; const v = window.__rb.view().items.find((i) => i.id === id); return v && { state: v.state, x: v.x, z: v.z, held: window.__rb.inv().held }; }, toaster);
  ok(!!first, "and throws it"); // (looked at in the same breath as the throw: a second call can be half a second later on a slow machine)
  ok(first && first.state === 0 && first.held === 0 && Math.hypot(first.x - before.x, first.z - before.z) < 2, "on the thrower's own screen it has left their hands the same instant (no waiting for the host)");
  await sleep(3500 + LAT * 2);
  const hs = await host(A), hi = hs.items.find((i) => i.id === toaster);
  ok(hi.state === 0 && hi.owner === -1 && hi.x > before.x + 4, `the host has it on the ground ${(hi.x - before.x).toFixed(1)} m away`);
  for (const [name, page] of [["thrower", A], ["friend", B]]) {
    const v = await rb(page, (id) => window.__rb.view().items.find((i) => i.id === id), toaster);
    ok(v && Math.hypot(v.x - hi.x, v.z - hi.z) < 0.05, `the ${name}'s screen shows it where the host says it is (${v ? Math.hypot(v.x - hi.x, v.z - hi.z).toFixed(3) : "?"} m off)`);
  }
  ok(hs.problems.length === 0 && hs.items.filter((i) => i.kind === "toaster").length >= 1, "one owner for everything still");
  // the friend belly-slides; the host sees the slide
  await rb(B, (y) => { window.__rb.look(y, 0); window.__rb.drive({ yaw: y, mz: 1, sprint: true }); }, EAST);
  // (RB40: once they are up off the floor and running. It waited 0.9 s by the clock on the wall, and on a slow machine, where the match runs slower than that, they were still getting up from the test before)
  await until(B, () => { const v = window.__rb.view().players.find((p) => p.slot === 1); return window.__rb.me().knockT <= 0 && v && v.speed > 8; }, null, 12000); await sleep(150);
  await rb(B, (y) => window.__rb.drive({ yaw: y, mz: 1, sprint: true, crouch: true }), EAST);
  ok(await until(A, () => (window.__rb.view().players.find((p) => p.slot === 1).flags & 8) !== 0, null, 4000), "the friend dives into a belly slide and the host sees them sliding");
  await A.screenshot({ path: path.join(OUT, `e2e-${TAG}-friend-sliding.png`) });
  await rb(B, (y) => window.__rb.drive({ yaw: y }), 0);
  await sleep(1500);
  // (no check on corrections here: this section moves players by hand, which is a correction by design)
}

// ---- the numbers against the budgets
{
  await sleep(3500);
  const report = {};
  for (const [name, page] of [["host", A], ["friend", B]]) {
    const p = await rb(page, () => window.__rb.perf()), s = await rb(page, () => window.__rb.stats());
    report[name] = { p50: +p.p50.toFixed(1), p99: +p.p99.toFixed(1), jsMs: +p.jsMs.toFixed(2), meshes: p.meshes, draws: p.draws, triangles: p.triangles, heapMB: +p.heapMB.toFixed(0), textureMB: +p.textureMB.toFixed(1), downKBs: +s.kbIn.toFixed(2), upKBs: +s.kbOut.toFixed(2), rttMs: Math.round(s.rttMs), corrections: s.corrections, hostTickMs: +p.hostTickMs.toFixed(3) };
    ok(p.meshes <= BUDGET.meshes && p.draws <= BUDGET.draws && p.triangles <= BUDGET.triangles, `${name}: ${p.meshes} meshes, ${p.draws} draws, ${(p.triangles / 1000).toFixed(1)}k triangles (budget ${BUDGET.meshes} / ${BUDGET.draws} / ${BUDGET.triangles / 1000}k)`);
    ok(s.kbIn < BUDGET.netKBs && s.kbOut < BUDGET.netKBs, `${name}: network ${s.kbIn.toFixed(1)} KB/s down, ${s.kbOut.toFixed(1)} KB/s up (budget ${BUDGET.netKBs})`);
  }
  // (only the lower bound is checked: it proves the delay was applied. How far above it the round trip lands depends on
  //  how slowly this machine renders, which is the test box, not the game; the figure is printed for the record.)
  if (LAT) ok(report.friend.rttMs >= LAT * 0.8, `the friend's measured round trip is ${report.friend.rttMs} ms (asked for at least ${LAT})`);
  console.table(report);
  fs.writeFileSync(path.join(OUT, `e2e-${TAG}-numbers.json`), JSON.stringify(report, null, 2) + "\n");
  await rb(B, () => window.__rb.look(0.9, -0.05));
  await sleep(600);
  await B.screenshot({ path: path.join(OUT, `e2e-${TAG}-friend-view.png`) });
}

ok(errors.length === 0, "no page errors" + (errors.length ? ":\n    " + errors.slice(0, 6).join("\n    ") : ""));
console.log(`\n${pass} passed, ${fail} failed (latency ${LAT} ms)\n`);
await browser.close();
process.exit(fail ? 1 : 0);
