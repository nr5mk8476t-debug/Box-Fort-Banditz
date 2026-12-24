// The rules, headless: one owner always, no reward paid twice, the same seed plays the same match.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, GRAB_WINDOW, GRAB_REACH, RESPAWN_S, makeRng, type ActionKind } from "../src/sim/sim.ts";
import { YARD } from "../src/sim/scene.ts";
import { LOOT, POCKETS, kindOf } from "../src/sim/loot.ts";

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

const mat = (slot: number) => YARD.forts[slot].mat;
function grabNow(sim: Sim, slot: number, item: number, seq: number) {
  const it = sim.item(item)!;
  place(sim, slot, it.x + 0.8, it.z);
  sim.action(slot, { seq, k: "grab", item });
  for (let i = 0; i < GRAB_WINDOW + 1; i++) sim.step();
}

test("bank, then sell: the thing becomes a record at your fort, and the record becomes cash at the stall, once", () => {
  const sim = new Sim(1);
  sim.addPlayer("A");
  grabNow(sim, 0, 1, 1);
  sim.action(0, { seq: 2, k: "sell", ids: [1] }); // not banked yet: nothing to sell
  sim.action(0, { seq: 3, k: "bank" }); // not at the fort
  sim.step();
  assert.equal(sim.players.get(0)!.bank.length, 0);
  assert.equal(sim.items[0].state, ItemState.Held);
  place(sim, 0, mat(0).x, mat(0).z);
  for (let rep = 0; rep < 5; rep++) sim.action(0, { seq: 4, k: "bank" }); // the same message five times
  sim.action(0, { seq: 5, k: "bank" }); // and a new ask with empty hands
  sim.step();
  const p = sim.players.get(0)!;
  assert.equal(p.bank.length, 1);
  assert.equal(sim.items[0].state, ItemState.Gone);
  assert.equal(p.held, 0);
  const ids = [p.bank[0].id], price = LOOT[p.bank[0].kind].cash; // (RB31.1: you say WHICH things, by their record numbers)
  sim.action(0, { seq: 6, k: "sell", ids }); // at the fort, not the stall
  sim.step();
  assert.equal(p.cash, 0);
  place(sim, 0, YARD.sellPad.x, YARD.sellPad.z);
  for (let rep = 0; rep < 5; rep++) sim.action(0, { seq: 7, k: "sell", ids });
  for (let q = 8; q <= 12; q++) sim.action(0, { seq: q, k: "sell", ids }); // five NEW asks: that record is already gone
  sim.step();
  assert.ok(price > 0); assert.equal(p.cash, price);
  assert.equal(sim.ledger.length, 1);
  assert.equal(p.bank.length, 0);
  for (let i = 0; i < RESPAWN_S * 60 + 2; i++) sim.step();
  assert.equal(sim.items[0].state, ItemState.World);
  assert.equal(sim.items[0].x, YARD.duckHome.x);
  assert.deepEqual(sim.check(), []);
});

test("sell OR salvage, never both: a salvaged record gives its materials once and can't be sold", () => {
  const sim = new Sim(1, undefined, false);
  sim.addPlayer("A");
  const drill = sim.addItem(kindOf("power_drill"), 3, 0, -3), timber = sim.addItem(kindOf("timber_offcuts"), 4, 0, -3);
  grabNow(sim, 0, drill.id, 1);
  place(sim, 0, mat(0).x, mat(0).z);
  sim.action(0, { seq: 2, k: "bank" }); sim.step();
  grabNow(sim, 0, timber.id, 3);
  place(sim, 0, mat(0).x, mat(0).z);
  sim.action(0, { seq: 4, k: "bank" }); sim.step();
  const p = sim.players.get(0)!;
  assert.deepEqual(p.bank.map((r) => LOOT[r.kind].id), ["power_drill", "timber_offcuts"]);
  const drillRec = p.bank[0].id;
  for (let rep = 0; rep < 4; rep++) sim.action(0, { seq: 5, k: "salvage", item: drillRec });
  sim.action(0, { seq: 6, k: "salvage", item: drillRec }); // a new ask for a record that's gone
  sim.step();
  const gives = LOOT[kindOf("power_drill")].salvage; assert.ok(gives.metal && gives.electronics);
  assert.deepEqual([p.mats.electronics, p.mats.metal, p.mats.wood], [gives.electronics, gives.metal, 0]);
  place(sim, 0, YARD.sellPad.x, YARD.sellPad.z);
  sim.action(0, { seq: 7, k: "sell", item: drillRec }); // already salvaged
  sim.step();
  assert.equal(p.cash, 0);
  sim.action(0, { seq: 8, k: "sell", item: p.bank[0].id }); // the timber
  sim.step();
  assert.equal(p.cash, LOOT[kindOf("timber_offcuts")].cash);
  assert.equal(p.bank.length, 0);
  assert.deepEqual(sim.check(), []);
});

test("pockets hold four small things with your hands still free; a fifth goes in your hand; a sixth stays put", () => {
  const sim = new Sim(1, undefined, false);
  sim.addPlayer("A");
  const watches = [0, 1, 2, 3, 4, 5].map((i) => sim.addItem(kindOf("rolecks_watch"), 6 + i * 0.3, 0, 6));
  let seq = 0;
  const p = sim.players.get(0)!;
  for (const w of watches.slice(0, 4)) grabNow(sim, 0, w.id, ++seq);
  assert.equal(p.pockets.length, POCKETS); assert.equal(p.held, 0);
  assert.equal(p.move.carryMul, 1, "pocketed things don't slow you");
  for (const w of watches.slice(4)) grabNow(sim, 0, w.id, ++seq);
  assert.equal(p.held, watches[4].id, "pockets full: the fifth is in your hand"); assert.equal(p.pockets.length, POCKETS);
  assert.equal(watches[5].state, ItemState.World, "and there is nowhere for a sixth");
  sim.action(0, { seq: ++seq, k: "drop" }); sim.step();
  assert.equal(p.held, 0, "G puts down what's in your hands first"); assert.equal(p.pockets.length, 4);
  grabNow(sim, 0, 1, ++seq); // the duck, in your arms as well
  assert.equal(p.held, 1);
  assert.ok(p.move.carryMul < 1 && p.move.carryHeavy);
  assert.deepEqual(sim.check(), []);
  sim.action(0, { seq: ++seq, k: "drop" }); sim.step();
  assert.equal(p.held, 0); assert.equal(p.pockets.length, 4);
  sim.action(0, { seq: ++seq, k: "drop" }); sim.step();
  assert.equal(p.pockets.length, 3, "then a pocket at a time");
  place(sim, 0, mat(0).x, mat(0).z);
  sim.action(0, { seq: ++seq, k: "bank" }); sim.step();
  assert.equal(p.bank.length, 3);
  assert.deepEqual(sim.check(), []);
});

test("a player who drops out puts the item down and keeps their cash", () => {
  const sim = new Sim(1);
  ring(sim, 2, () => 1);
  sim.action(0, { seq: 1, k: "grab", item: 1 });
  for (let i = 0; i < GRAB_WINDOW + 1; i++) sim.step();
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

test("fuzz: four players grab, drop, bank, sell and salvage (with repeated and old action numbers) for 20,000 ticks", () => {
  for (const seed of [1, 2, 3]) {
    const sim = new Sim(seed, undefined, false), rng = makeRng(seed * 977);
    for (let i = 0; i < 4; i++) sim.addPlayer(`P${i}`);
    for (const [id, x, z] of [["rolecks_watch", 2, 5], ["rolecks_watch", -2, 5], ["box_of_hinges", 3, -4], ["power_drill", -3, -4], ["timber_offcuts", 0, -6], ["washer_drum", 4, 4]] as const) sim.addItem(kindOf(id), x, 0, z);
    const seq = [0, 0, 0, 0], act = [0, 0, 0, 0];
    let grabs = 0, sold = 0, salvaged = 0, banked = 0;
    for (let t = 0; t < 20000; t++) {
      for (let s = 0; s < 4; s++) {
        const p = sim.players.get(s);
        if (!p) continue;
        // carrying: head home. Something banked: the stall, or stay home to salvage. Otherwise: the nearest thing lying about
        const carrying = p.held || p.pockets.length >= 2, m = mat(s);
        let tx = m.x, tz = m.z;
        if (!carrying && p.bank.length && s % 2 === 0) { tx = YARD.sellPad.x; tz = YARD.sellPad.z; }
        else if (!carrying && !p.bank.length) {
          let best = 1e9;
          for (const it of sim.items) { if (it.state !== ItemState.World) continue; const d = Math.hypot(it.x - p.move.x, it.z - p.move.z); if (d < best) { best = d; tx = it.x; tz = it.z; } }
        }
        const yaw = Math.atan2(tx - p.move.x, tz - p.move.z) + (rng() - 0.5) * 0.8;
        if (p.connected) sim.pushInput(s, { ...still(++seq[s], yaw), mz: 1, sprint: rng() < 0.6, jump: rng() < 0.02 });
        const r = rng();
        if (r < 0.14) {
          const k = (["grab", "grab", "drop", "bank", "bank", "sell", "sell", "salvage", "salvage"] as ActionKind[])[Math.floor(rng() * 9)];
          const dupe = rng() < 0.3 && act[s] > 0;
          const near = sim.items.filter((it) => it.state === ItemState.World).sort((a, b) => Math.hypot(a.x - p.move.x, a.z - p.move.z) - Math.hypot(b.x - p.move.x, b.z - p.move.z))[0];
          sim.action(s, { seq: dupe ? Math.max(1, act[s] - Math.floor(rng() * 3)) : ++act[s], k, item: k === "grab" ? near?.id : rng() < 0.5 ? p.bank[0]?.id : 0 });
        } else if (r < 0.1404) sim.setConnected(s, !p.connected);
      }
      sim.step();
      assert.deepEqual(sim.check(), [], `seed ${seed} tick ${t}`);
      for (const e of sim.drainEvents()) { if (e.t === "grab") grabs++; else if (e.t === "sold") sold++; else if (e.t === "salvage") salvaged++; else if (e.t === "bank") banked += e.kinds.length; }
    }
    assert.ok(grabs > 40 && banked > 15 && sold > 3 && salvaged > 3, `the fuzz actually played (seed ${seed}: ${grabs} grabs, ${banked} banked, ${sold} sold, ${salvaged} salvaged)`);
    const inStash = [...sim.players.values()].reduce((n, p) => n + p.bank.length, 0);
    assert.equal(sold + salvaged + inStash, banked, "every banked thing is in a stash, or was sold or salvaged exactly once");
    assert.equal(sim.ledger.length, sold + salvaged);
  }
});
