// The host and the players over links with exact latency: prediction, the fair grab, no double rewards, reconnecting.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOT } from "../src/sim/loot.ts";
import { Match, idle, walk, yawTo, TICK_MS } from "./harness.ts";
import { ItemState, makeRng } from "../src/sim/sim.ts";
import { YARD } from "../src/sim/scene.ts";
import { memoryPair } from "../src/net/transport.ts";

const hostMove = (m: Match, slot: number) => m.host.sim.players.get(slot)!.move;
function place(m: Match, slot: number, x: number, z: number) { const s = hostMove(m, slot); s.x = x; s.z = z; s.vx = s.vz = 0; }
const duck = (m: Match) => m.host.sim.items[0];

for (const rtt of [0, 110, 250]) {
  test(`prediction at ${rtt} ms: ten seconds of running, jumping, sliding and climbing with no correction at all`, () => {
    const m = new Match();
    const c = m.join("Blake", rtt / 2);
    m.seconds(0.5);
    assert.equal(c.status, "live");
    const rng = makeRng(11);
    let yaw = 0, t = 0;
    m.brains[0] = () => {
      t++;
      if (t % 45 === 0) yaw += (rng() - 0.5) * 2.5;
      return { mx: rng() < 0.2 ? 1 : 0, mz: 1, yaw, pitch: 0, sprint: t % 200 > 60, jump: rng() < 0.04, crouch: rng() < 0.03, dodge: rng() < 0.01 };
    };
    m.seconds(10);
    assert.equal(c.stats.corrections, 0, `corrections (largest ${c.stats.maxCorrection.toFixed(4)} m)`);
    m.brains[0] = (cl) => idle(cl.me.yaw);
    m.seconds(1.5);
    const h = hostMove(m, 0);
    assert.ok(Math.hypot(h.x - c.me.x, h.z - c.me.z, h.y - c.me.y) < 1e-9, "host and player agree on where the player is");
    assert.ok(Math.hypot(h.x - YARD.spawns[0].x, h.z - YARD.spawns[0].z) > 3, "and the player really went somewhere");
    assert.deepEqual(m.problems, []);
  });
}

test("a banana peel: you're flat on your back on both machines at the same step, with no correction, and drop the duck", () => {
  const m = new Match();
  const c = m.join("Blake", 55);
  m.seconds(0.5);
  place(m, 0, duck(m).x + 1, duck(m).z);
  m.seconds(0.3);
  c.act("grab", 1);
  m.seconds(0.5);
  assert.equal(duck(m).owner, 0);
  const peel = YARD.peels[0];
  place(m, 0, peel.x, peel.z + 3);
  m.seconds(0.5);
  const n0 = c.stats.corrections;
  m.brains[0] = () => walk(Math.PI); // south, over the peel
  let knockedAt = -1;
  for (let t = 0; t < 90 && knockedAt < 0; t++) { m.run(1); if (c.me.knockT > 0) knockedAt = t; }
  assert.ok(knockedAt >= 0, "the player's own machine saw the slip at once");
  m.seconds(0.5);
  assert.ok(hostMove(m, 0).knockT > 0, "and so did the host");
  assert.equal(duck(m).state, ItemState.World, "the duck went flying");
  assert.ok(c.events.some((e) => e.t === "slip" && e.p === 0));
  const at = { x: hostMove(m, 0).x, z: hostMove(m, 0).z };
  m.seconds(0.4);
  assert.ok(Math.hypot(hostMove(m, 0).x - at.x, hostMove(m, 0).z - at.z) < 0.3, "you can't walk while you're down");
  m.seconds(1.5);
  assert.ok(Math.hypot(hostMove(m, 0).x - at.x, hostMove(m, 0).z - at.z) > 2, "then you're up and away (immune: no second slip on the same peel)");
  assert.equal(c.stats.corrections, n0, "no correction");
  assert.deepEqual(m.problems, []);
});

test("a pushed player (something the client couldn't predict) is corrected once and agrees again", () => {
  const m = new Match();
  const c = m.join("Blake", 55);
  m.seconds(0.5);
  m.brains[0] = () => walk(0);
  m.seconds(1);
  hostMove(m, 0).x += 1.5; // a shove
  m.seconds(1);
  assert.ok(c.stats.corrections >= 1);
  m.brains[0] = (cl) => idle(cl.me.yaw);
  m.seconds(1);
  const h = hostMove(m, 0);
  assert.ok(Math.hypot(h.x - c.me.x, h.z - c.me.z) < 1e-9);
});

test("the fair window: the host (0 ms) and a player on 110 ms grab together; the closer hand wins, not the faster wire", () => {
  for (const guestCloser of [true, false]) {
    const m = new Match(4);
    const a = m.join("Host", 0), b = m.join("Guest", 55);
    m.seconds(0.5);
    const it = duck(m);
    place(m, 0, it.x - (guestCloser ? 1.6 : 0.9), it.z);
    place(m, 1, it.x + (guestCloser ? 0.9 : 1.6), it.z);
    m.seconds(0.5);
    a.act("grab", 1); b.act("grab", 1); // the same moment on both screens; the guest's arrives 55 ms later
    assert.equal(a.pendingGrab, 1);
    m.seconds(0.6);
    assert.equal(it.state, ItemState.Held);
    assert.equal(it.owner, guestCloser ? 1 : 0);
    // both screens agree with the host
    for (const c of [a, b]) {
      const v = c.view().items[0];
      assert.equal(v.owner, it.owner);
      assert.equal(c.pendingGrab, 0);
      assert.equal(c.events.filter((e) => e.t === "grab").length, 1);
    }
    assert.equal(b.events.some((e) => e.t === "lost" && e.p === 1), !guestCloser);
    assert.deepEqual(m.problems, []);
  }
});

test("the window stretches for a slow connection: a friend on 360 ms still wins the race they were closer for", () => {
  const m = new Match(4);
  const a = m.join("Host", 0), b = m.join("Guest", 180);
  m.seconds(3.5); // long enough for the host to have measured the friend's round trip
  assert.ok(m.host.sim.grabWindow > 12 && m.host.sim.grabWindow <= 24, `window ${m.host.sim.grabWindow} ticks`);
  const it = duck(m);
  place(m, 0, it.x - 1.6, it.z); place(m, 1, it.x + 0.9, it.z);
  m.seconds(1);
  a.act("grab", 1); b.act("grab", 1);
  m.seconds(1.2);
  assert.equal(it.owner, 1);
  assert.deepEqual(m.problems, []);
  // and with only fast players the window is back to its 0.15 s
  const m2 = new Match(4);
  m2.join("Host", 0); m2.join("Guest", 55);
  m2.seconds(3.5);
  assert.equal(m2.host.sim.grabWindow, 9);
});

test("300 races at random latencies and timings: always exactly one owner, and every screen agrees", () => {
  const rng = makeRng(2026);
  const wins = [0, 0, 0];
  for (let trial = 0; trial < 300; trial++) {
    const m = new Match(trial + 1);
    const lat = [0, Math.floor(rng() * 150), Math.floor(rng() * 150)];
    const cs = lat.map((l, i) => m.join(`P${i}`, i === 0 ? 0 : () => l / 2 + rng() * 8)); // jitter too
    m.seconds(0.4);
    const it = duck(m);
    cs.forEach((_, i) => { const a = rng() * Math.PI * 2, r = 0.6 + rng() * 1.6; place(m, i, it.x + Math.cos(a) * r, it.z + Math.sin(a) * r); });
    m.seconds(0.4);
    // each presses E at their own moment within a quarter of a second
    const at = cs.map(() => Math.floor(rng() * 15));
    for (let t = 0; t < 60; t++) {
      cs.forEach((c, i) => { if (at[i] === t) c.act("grab", 1); });
      m.run(1);
    }
    const holders = [...m.host.sim.players.values()].filter((p) => p.held === 1);
    assert.equal(holders.length, 1, `trial ${trial}: ${holders.length} holders`);
    assert.equal(it.owner, holders[0].slot);
    for (const c of cs) assert.equal(c.view().items[0].owner, it.owner, `trial ${trial}: a screen disagrees`);
    assert.deepEqual(m.problems, [], `trial ${trial}`);
    wins[it.owner]++;
  }
  assert.ok(wins.every((w) => w > 50), `nobody is shut out by their latency (wins ${wins}; the host is slot 0)`);
});

test("no duplicate rewards over the wire: bank and sell each sent five times, and replayed after a reconnect, pay once", () => {
  const m = new Match();
  const c = m.join("Blake", 55);
  m.seconds(0.5);
  place(m, 0, duck(m).x + 1, duck(m).z);
  m.seconds(0.3);
  c.act("grab", 1);
  m.seconds(0.5);
  assert.equal(duck(m).owner, 0);
  assert.equal(c.inv.held, 1, "the player's own inventory says what's in their hands");
  const fort = YARD.forts[0].mat;
  place(m, 0, fort.x, fort.z);
  m.seconds(0.3);
  const bankSeq = c.act("bank");
  for (let i = 0; i < 5; i++) m.links[0].send(JSON.stringify({ t: "a", s: bankSeq, k: "bank" }));
  m.seconds(0.5);
  assert.equal(m.host.sim.players.get(0)!.bank.length, 1);
  assert.equal(c.inv.bank.length, 1);
  place(m, 0, YARD.sellPad.x, YARD.sellPad.z);
  m.seconds(0.3);
  const what = c.inv.bank[0], price = LOOT[what.kind].cash, seq = c.act("sell", what.id);
  const again = JSON.stringify({ t: "a", s: seq, k: "sell", i: what.id, item: what.id });
  for (let i = 0; i < 5; i++) m.links[0].send(again); // a stuck key, a resend, a cheat: the same ask again
  m.seconds(0.5);
  assert.equal(m.host.sim.players.get(0)!.cash, price);
  assert.equal(c.inv.cash, price);
  // drop the connection, come back in the same seat, and replay the old ask
  const token = c.token;
  c.drop();
  m.seconds(1);
  const c2 = m.join("Blake", 55, token);
  m.seconds(0.5);
  assert.equal(c2.status, "live");
  assert.equal(c2.back, true);
  m.links[1].send(again);
  m.seconds(4);
  assert.equal(m.host.sim.players.get(0)!.cash, price);
  assert.equal(m.host.sim.ledger.length, 1);
  assert.equal(c2.view().players[0].cash, price);
  assert.equal(c2.inv.cash, price, "and the inventory comes back with the seat");
  assert.deepEqual(m.problems, []);
});

test("reconnect: the seat, place and cash are kept; the item in hand is put down; moving works again", () => {
  const m = new Match(1, 5);
  const a = m.join("Host", 0), b = m.join("Guest", 55);
  m.seconds(0.5);
  assert.deepEqual([a.slot, b.slot], [0, 1]);
  place(m, 1, duck(m).x + 1, duck(m).z);
  m.seconds(0.3);
  b.act("grab", 1);
  m.seconds(0.5);
  assert.equal(duck(m).owner, 1);
  const before = { ...hostMove(m, 1) }, token = b.token;
  b.drop();
  m.seconds(1);
  assert.equal(b.status, "closed");
  assert.equal(duck(m).state, ItemState.World, "the duck is put down for the others");
  assert.equal(a.roster.find((r) => r.slot === 1)!.connected, false, "the host's screen shows them as away");
  const b2 = m.join("Guest", 55, token);
  m.seconds(0.5);
  assert.equal(b2.status, "live");
  assert.equal(b2.slot, 1);
  assert.ok(Math.hypot(b2.me.x - before.x, b2.me.z - before.z) < 0.5, "back where they were");
  assert.equal(a.roster.find((r) => r.slot === 1)!.connected, true);
  m.brains[2] = () => walk(Math.PI);
  m.seconds(1);
  assert.ok(Math.hypot(hostMove(m, 1).x - before.x, hostMove(m, 1).z - before.z) > 3, "and they can move again");
  assert.equal(b2.stats.corrections, 0);
  assert.deepEqual(m.problems, []);
});

test("a seat nobody comes back to is freed after the hold; a made-up token gets a new seat; a fifth player is told it's full", () => {
  const m = new Match(1, 2);
  const a = m.join("A"), b = m.join("B");
  m.seconds(0.3);
  b.drop();
  m.seconds(1);
  assert.equal(m.host.sim.players.size, 2, "held");
  m.seconds(1.5);
  assert.equal(m.host.sim.players.size, 1, "freed");
  assert.equal(a.roster.length, 1);
  const c = m.join("C", 0, "not-a-real-token");
  m.seconds(0.2);
  assert.equal(c.slot, 1);
  const rest = [m.join("D"), m.join("E"), m.join("F")];
  m.seconds(0.2);
  assert.deepEqual(rest.map((r) => r.status), ["live", "live", "full"]);
});

test("two links claiming one seat: the newer one has it, the older one is closed", () => {
  const m = new Match();
  const a = m.join("A", 20);
  m.seconds(0.3);
  const a2 = m.join("A", 20, a.token);
  m.seconds(0.3);
  assert.equal(a2.status, "live");
  assert.equal(a.status, "closed");
  assert.equal(m.host.sim.players.size, 1);
  assert.equal(m.host.sim.players.get(0)!.connected, true);
});

test("network budget: under 30 KB/s a player, both ways, with four players moving", () => {
  const m = new Match();
  const cs = [0, 30, 55, 80].map((l, i) => m.join(`P${i}`, l));
  m.seconds(0.5);
  cs.forEach((_, i) => { m.brains[i] = (c) => walk(yawTo(c.me.x, c.me.z, 0, 0) + 0.6, true); });
  const in0 = cs.map((c) => c.stats.in), out0 = cs.map((c) => c.stats.out);
  m.seconds(10);
  cs.forEach((c, i) => {
    const down = (c.stats.in - in0[i]) / 10 / 1024, up = (c.stats.out - out0[i]) / 10 / 1024;
    assert.ok(down < 30 && up < 30, `P${i}: ${down.toFixed(1)} KB/s down, ${up.toFixed(1)} KB/s up`);
    console.log(`    P${i}: ${down.toFixed(2)} KB/s down, ${up.toFixed(2)} KB/s up`);
  });
});

test("a stocked map (37 things on shelves): a player hears about all of them, still under budget, and a late joiner too", () => {
  const m = new Match(1, 120, true);
  const a = m.join("A", 20);
  m.seconds(2);
  assert.equal(a.items.length, m.host.sim.items.length);
  assert.ok(a.items.length > 30);
  const in0 = a.stats.in;
  m.brains[0] = (c) => walk(yawTo(c.me.x, c.me.z, 0, 0) + 0.6, true);
  m.seconds(10);
  const down = (a.stats.in - in0) / 10 / 1024;
  assert.ok(down < 30, `${down.toFixed(1)} KB/s down`);
  console.log(`    stocked map: ${down.toFixed(2)} KB/s down for one player`);
  const b = m.join("B", 55);
  m.seconds(1);
  assert.equal(b.items.length, m.host.sim.items.length);
  assert.deepEqual(m.problems, []);
});

test("links keep order under jitter (a later message never overtakes)", () => {
  const m = new Match();
  const rng = makeRng(5);
  const [a, b] = memoryPair(m.clock, () => rng() * 80);
  const got: string[] = [];
  b.onMessage = (d) => got.push(d as string);
  for (let i = 0; i < 200; i++) { a.send(String(i)); m.clock.advance(TICK_MS / 3); }
  m.clock.advance(500);
  assert.deepEqual(got, Array.from({ length: 200 }, (_, i) => String(i)));
});

test("smooth on a fast screen: at 144 frames a second the camera moves the same amount every frame (not in 60 Hz jumps)", () => {
  for (const hz of [144, 75, 240]) {
    const m = new Match();
    const c = m.join("Blake", 55);
    m.seconds(0.5);
    const frame = 1 / hz, out = { x: 0, y: 0, z: 0 };
    let acc = 0, hostAcc = 0, last = { x: c.me.x, z: c.me.z }, lastRaw = { x: c.me.x, z: c.me.z };
    const drawn: number[] = [], raw: number[] = [];
    for (let f = 0; f < hz * 2.4; f++) {
      m.clock.advance(frame * 1000);
      hostAcc += frame;
      while (hostAcc >= 1 / 60) { m.host.tick(); hostAcc -= 1 / 60; }
      acc += frame;
      while (acc >= 1 / 60) { c.input(walk(Math.PI)); acc -= 1 / 60; } // (south, down the open yard)
      c.renderPos(acc * 60, frame, out);
      if (f > hz) { // (after getting up to speed)
        drawn.push(Math.hypot(out.x - last.x, out.z - last.z));
        raw.push(Math.hypot(c.me.x - lastRaw.x, c.me.z - lastRaw.z));
      }
      last = { x: out.x, z: out.z }; lastRaw = { x: c.me.x, z: c.me.z };
    }
    const spread = (a: number[]) => (Math.max(...a) - Math.min(...a)) / (a.reduce((s, v) => s + v, 0) / a.length);
    assert.ok(spread(drawn) < 0.02, `${hz} Hz: drawn movement varies by ${(spread(drawn) * 100).toFixed(1)}% frame to frame`);
    assert.ok(spread(raw) > 0.5, `${hz} Hz: (the unblended steps vary by ${(spread(raw) * 100).toFixed(0)}%: that was the stutter)`);
    console.log(`    ${hz} Hz: frame-to-frame movement varies ${(spread(drawn) * 100).toFixed(2)}% blended, ${(spread(raw) * 100).toFixed(0)}% unblended`);
  }
});
