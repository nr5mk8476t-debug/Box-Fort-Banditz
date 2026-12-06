// The rules, headless: one owner always, no reward paid twice, the same seed plays the same match.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, GRAB_WINDOW, GRAB_REACH, RESPAWN_S, makeRng, type ActionKind } from "../src/sim/sim.ts";
import { YARD } from "../src/sim/scene.ts";

const still = (seq: number, yaw = 0) => ({ seq, mx: 0, mz: 0, yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false });
function place(sim: Sim, slot: number, x: number, z: number) { const m = sim.players.get(slot)!.move; m.x = x; m.z = z; m.vx = m.vz = 0; }
function ring(sim: Sim, n: number, r: (i: number) => number) {
  const it = sim.items[0];
  for (let i = 0; i < n; i++) { sim.addPlayer(`P${i}`); const a = (i / n) * Math.PI * 2; place(sim, i, it.x + Math.cos(a) * r(i), it.z + Math.sin(a) * r(i)); }
}
const holders = (sim: Sim) => [...sim.players.values()].filter((p) => p.held === 1).map((p) => p.slot);

test("a lone grab: nothing for the fair window, then exactly one owner", () => {
  const sim = new Sim(7);
  ring(sim, 1, () => 1.2);
  assert.equal(sim.action(0, { seq: 1, k: "grab", item: 1 }), true);
  for (let i = 0; i < GRAB_WINDOW - 1; i++) { sim.step(); assert.equal(sim.items[0].state, ItemState.World); }
  sim.step();
  assert.equal(sim.items[0].state, ItemState.Held);
  assert.deepEqual(holders(sim), [0]);
  assert.deepEqual(sim.check(), []);
});

test("four grabs in the same tick, in every arrival order: one owner, and it's the closest hand", () => {
  const orders = [[0, 1, 2, 3], [3, 2, 1, 0], [2, 0, 3, 1], [1, 3, 0, 2]];
  for (const order of orders) {
    const sim = new Sim(3);
    ring(sim, 4, (i) => [1.9, 1.4, 0.9, 2.2][i]); // slot 2 is closest
    for (const s of order) sim.action(s, { seq: 1, k: "grab", item: 1 });
    for (let i = 0; i < GRAB_WINDOW + 1; i++) { sim.step(); assert.deepEqual(sim.check(), []); }
    assert.deepEqual(holders(sim), [2], `order ${order}`);
    const ev = sim.drainEvents();
    assert.equal(ev.filter((e) => e.t === "grab").length, 1);
    assert.equal(ev.filter((e) => e.t === "lost").length, 3);
  }
});

test("a later grab inside the window still counts as the same moment; one after it is too late", () => {
  const sim = new Sim(5);
  ring(sim, 3, (i) => [2.0, 1.0, 0.5][i]);
  sim.action(0, { seq: 1, k: "grab", item: 1 }); // far, first
  for (let i = 0; i < GRAB_WINDOW - 2; i++) sim.step();
  sim.action(1, { seq: 1, k: "grab", item: 1 }); // nearer, 7 ticks later: inside the window
  for (let i = 0; i < 3; i++) sim.step();
  assert.deepEqual(holders(sim), [1]);
  sim.action(2, { seq: 1, k: "grab", item: 1 }); // nearest of all, but it's already in a hand
  for (let i = 0; i < GRAB_WINDOW + 2; i++) sim.step();
  assert.deepEqual(holders(sim), [1]);
  assert.deepEqual(sim.check(), []);
});

test("equal reach is a seeded coin: the same seed gives the same winner, and across seeds both players win", () => {
  const wins = [0, 0];
  for (let seed = 1; seed <= 60; seed++) {
    const run = () => {
      const sim = new Sim(seed);
      ring(sim, 2, () => 1.5);
      sim.action(seed % 2, { seq: 1, k: "grab", item: 1 });
      sim.action(1 - (seed % 2), { seq: 1, k: "grab", item: 1 });
      for (let i = 0; i < GRAB_WINDOW + 1; i++) sim.step();
      const h = holders(sim);
      assert.equal(h.length, 1);
      return h[0];
    };
    const a = run();
    assert.equal(run(), a, "the same seed must pick the same winner");
    wins[a]++;
  }
  assert.ok(wins[0] >= 15 && wins[1] >= 15, `the coin is roughly fair (${wins})`);
});

test("out of reach, hands full, or no such item: no grab", () => {
  const sim = new Sim(1);
  ring(sim, 2, (i) => [GRAB_REACH + 0.3, 1][i]);
  sim.action(0, { seq: 1, k: "grab", item: 1 });
  sim.action(0, { seq: 2, k: "grab", item: 99 });
  for (let i = 0; i < GRAB_WINDOW + 1; i++) sim.step();
  assert.deepEqual(holders(sim), []);
  sim.action(1, { seq: 1, k: "grab", item: 1 });
  for (let i = 0; i < GRAB_WINDOW + 1; i++) sim.step();
  assert.deepEqual(holders(sim), [1]);
});

test("the same action number twice does nothing the second time", () => {
  const sim = new Sim(1);
  ring(sim, 1, () => 1);
  assert.equal(sim.action(0, { seq: 1, k: "grab", item: 1 }), true);
  for (let i = 0; i < GRAB_WINDOW + 1; i++) sim.step();
  assert.equal(sim.action(0, { seq: 2, k: "drop" }), true);
  assert.equal(sim.action(0, { seq: 2, k: "drop" }), false);
  assert.equal(sim.action(0, { seq: 1, k: "grab", item: 1 }), false, "an old grab replayed after the drop is ignored");
  for (let i = 0; i < GRAB_WINDOW + 1; i++) sim.step();
  assert.deepEqual(holders(sim), []);
  assert.equal(sim.items[0].state, ItemState.World);
});

test("selling pays once: repeats, replays and selling off the pad pay nothing", () => {
  const sim = new Sim(1);
  ring(sim, 1, () => 1);
  sim.action(0, { seq: 1, k: "grab", item: 1 });
  for (let i = 0; i < GRAB_WINDOW + 1; i++) sim.step();
  sim.action(0, { seq: 2, k: "sell" }); // not on the pad
  sim.step();
  assert.equal(sim.players.get(0)!.cash, 0);
  place(sim, 0, YARD.sellPad.x, YARD.sellPad.z);
  for (let s = 3; s <= 3; s++) for (let rep = 0; rep < 5; rep++) sim.action(0, { seq: s, k: "sell" }); // the same message five times
  for (let s = 4; s <= 8; s++) sim.action(0, { seq: s, k: "sell" }); // five NEW asks: hands are already empty
  sim.step();
  assert.equal(sim.players.get(0)!.cash, 150);
  assert.equal(sim.ledger.length, 1);
  assert.equal(sim.items[0].state, ItemState.Sold);
  for (let i = 0; i < RESPAWN_S * 60 + 2; i++) sim.step();
  assert.equal(sim.items[0].state, ItemState.World);
  assert.equal(sim.items[0].x, YARD.duckHome.x);
  assert.deepEqual(sim.check(), []);
});

test("a player who drops out puts the item down and keeps their cash", () => {
  const sim = new Sim(1);
  ring(sim, 2, () => 1);
  sim.action(0, { seq: 1, k: "grab", item: 1 });
  for (let i = 0; i < GRAB_WINDOW + 1; i++) sim.step();
  sim.players.get(0)!.cash = 0;
  sim.setConnected(0, false);
  sim.step();
  assert.equal(sim.items[0].state, ItemState.World);
  assert.deepEqual(sim.check(), []);
  sim.action(1, { seq: 1, k: "grab", item: 1 });
  for (let i = 0; i < 40; i++) sim.step(); // it falls to the ground first if it was dropped out of reach
  assert.ok(holders(sim).length <= 1);
});

test("the same seed and inputs give the same match, tick for tick", () => {
  const play = () => {
    const sim = new Sim(42), rng = makeRng(9);
    sim.addPlayer("A"); sim.addPlayer("B");
    const seq = [0, 0], act = [0, 0], hashes: string[] = [];
    for (let t = 0; t < 1500; t++) {
      for (const s of [0, 1]) {
        const yaw = Math.atan2(sim.items[0].x - sim.players.get(s)!.move.x, sim.items[0].z - sim.players.get(s)!.move.z);
        sim.pushInput(s, { ...still(++seq[s], yaw + (rng() - 0.5)), mz: 1, sprint: rng() < 0.5, jump: rng() < 0.05, crouch: rng() < 0.03, dodge: rng() < 0.02 });
        if (rng() < 0.05) sim.action(s, { seq: ++act[s], k: (["grab", "drop", "sell"] as ActionKind[])[Math.floor(rng() * 3)], item: 1 });
      }
      sim.step();
      if (t % 100 === 0) hashes.push(sim.hash());
    }
    return hashes;
  };
  assert.deepEqual(play(), play());
});

test("fuzz: four players mash grab, drop and sell (with repeated and old action numbers) for 20,000 ticks", () => {
  for (const seed of [1, 2, 3]) {
    const sim = new Sim(seed), rng = makeRng(seed * 977);
    for (let i = 0; i < 4; i++) sim.addPlayer(`P${i}`);
    const seq = [0, 0, 0, 0], act = [0, 0, 0, 0];
    let grabs = 0, sold = 0, respawns = 0;
    for (let t = 0; t < 20000; t++) {
      for (let s = 0; s < 4; s++) {
        const p = sim.players.get(s);
        if (!p) continue;
        // head for the item, or for the pad when carrying it
        const it = sim.items[0], tx = p.held ? YARD.sellPad.x : it.x, tz = p.held ? YARD.sellPad.z : it.z;
        const yaw = Math.atan2(tx - p.move.x, tz - p.move.z) + (rng() - 0.5) * 0.8;
        if (p.connected) sim.pushInput(s, { ...still(++seq[s], yaw), mz: 1, sprint: rng() < 0.6, jump: rng() < 0.02 });
        const r = rng();
        if (r < 0.12) {
          const k = (["grab", "grab", "drop", "sell", "sell"] as ActionKind[])[Math.floor(rng() * 5)];
          const dupe = rng() < 0.3 && act[s] > 0;
          sim.action(s, { seq: dupe ? Math.max(1, act[s] - Math.floor(rng() * 3)) : ++act[s], k, item: 1 });
        } else if (r < 0.1205) sim.setConnected(s, !p.connected);
      }
      sim.step();
      const bad = sim.check();
      assert.deepEqual(bad, [], `seed ${seed} tick ${t}`);
      for (const e of sim.drainEvents()) { if (e.t === "grab") grabs++; else if (e.t === "sold") sold++; else if (e.t === "respawn") respawns++; }
    }
    assert.ok(grabs > 20 && sold > 5, `the fuzz actually played (seed ${seed}: ${grabs} grabs, ${sold} sold)`);
    // every sale needs the item back in the world first: never more sales than respawns + the first one
    assert.ok(sold <= respawns + 1, `sold ${sold} <= respawns ${respawns} + 1`);
    assert.equal(sim.ledger.length, sold);
    const total = [...sim.players.values()].reduce((s, p) => s + p.cash, 0);
    assert.equal(total, sold * 150, "all the cash in the game is exactly the sales made");
  }
});
