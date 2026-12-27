// RB38.1: FOUR PLAYERS DOING ANYTHING AT ALL. Random actions with random numbers in them (most of them nonsense: things they can't reach, shops they aren't at, negative and enormous ids, the same message twice), at speed, through
// whole rounds, day and night. It asserts what must always be true: nothing is ever in two places, nobody goes into debt, nothing is NaN, the books balance. An exploit that makes something out of nothing shows up here.
import test from "node:test";
import assert from "node:assert/strict";
import { CLOCK, timeOfDay } from "../src/sim/clock.js";
import { ItemState, Sim } from "../src/sim/sim.js";
import { LOOT } from "../src/sim/loot.js";
import { MAP, YARD, yardArena } from "../src/sim/scene.js";
const KINDS = ["grab", "pocket", "drop", "bank", "lift", "snare", "safe", "unsafe", "sell", "salvage", "favourite", "wind", "punch", "search", "throw", "buy", "wear", "unwear", "use", "push", "hoist", "spot", "fortUp", "gate", "gateOff", "craft", "pickStart", "pick", "crane"];
if (MAP === "city" && YARD.finds) for (const seed of [11, 12, 13]) test(`random actions, seed ${seed}: the books balance, nobody is in debt, nothing is in two places`, () => {
  const old = { ...CLOCK }; Object.assign(CLOCK, { day: 40, night: 25, rounds: 3, start: 1 }); try {
    const sim = new Sim(seed, yardArena()); let r = seed * 7919; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, pick = <T,>(l: readonly T[]): T => l[Math.floor(rnd() * l.length)];
    for (let i = 0; i < 4; i++) sim.addPlayer("P" + i); const seq = [0, 0, 0, 0], act = [0, 0, 0, 0], did = new Map<string, number>(); const still = [0, 0, 0, 0]; let left = false;
    const pads = [YARD.sellPad, YARD.scrapPad, YARD.buyPad, YARD.buildPad, ...YARD.forts].filter(Boolean) as { x: number; z: number }[]; let most = 0;
    for (let t = 0; t < 60 * 200 && !sim.over; t++) {
      for (let s = 0; s < 4; s++) { const p = sim.players.get(s); if (!p?.connected) continue; const m = p.move;
        if (rnd() < (t < still[s] && (p.held || p.pockets.length > 2) ? 0 : 0.02) && m.knockT <= 0) { const w = rnd(), thing = pick(sim.items.filter((i) => i.state === ItemState.World)), to = p.held || p.pockets.length > 2 ? YARD.forts[s] : w < 0.6 ? thing : w < 0.85 ? pick(pads) : w < 0.88 ? sim.players.get(Math.floor(rnd() * 4))?.move : pick(sim.finds as unknown as { x: number; z: number }[]); if (to && Number.isFinite(to.x)) { m.x = to.x + rnd() - 0.5; m.z = to.z + rnd() - 0.5; m.y = 0; still[s] = t + 660; if (to === thing) sim.action(s, { seq: ++act[s], k: "grab", item: thing.id } as never); } }
        sim.pushInput(s, { seq: ++seq[s], mx: t < still[s] ? 0 : rnd() * 2 - 1, mz: t < still[s] ? 0 : rnd() * 2 - 1, yaw: rnd() * 7, pitch: rnd() - 0.5, sprint: rnd() < 0.5, jump: rnd() < 0.05, crouch: rnd() < 0.05, dodge: rnd() < 0.02 });
        if (rnd() < 0.14) { const at = [YARD.sellPad, YARD.scrapPad, YARD.buyPad, YARD.buildPad].findIndex((q) => !!q && (q.x - m.x) ** 2 + (q.z - m.z) ** 2 < 16), k = at >= 0 && rnd() < 0.6 ? pick([["sell"], ["salvage"], ["buy", "wear", "unwear"], ["fortUp", "snare"]][at]) : pick(KINDS), near = sim.items.filter((i) => i.state === ItemState.World && (i.x - m.x) ** 2 + (i.z - m.z) ** 2 < 6), n = rnd() < 0.5 && near.length ? pick(near).id : rnd() < 0.8 ? Math.floor(rnd() * 14) : pick([-1, 0, 1e9, NaN, 0.5, 65536, sim.items.length]);
          const recs = [...sim.players.values()].flatMap((q) => q.bank.map((x) => x.id)), trade = k === "sell" || k === "salvage" || k === "favourite" || k === "safe" || k === "unsafe"; const a = { seq: ++act[s], k, item: trade && recs.length ? pick(recs) : n, yaw: rnd() * 7, pitch: rnd() - 0.3, c: rnd() < 0.5 ? 1 : rnd() * 3 - 1, pocket: rnd() < 0.5, confirm: rnd() < 0.5, pin: Math.floor(rnd() * 5), t: rnd() * 5, ids: trade ? (rnd() < 0.5 && recs.length ? [pick(recs), pick(recs)] : undefined) : [Math.floor(rnd() * 4), Math.floor(rnd() * 5), pick(sim.items).kind, Math.floor(rnd() * 9)], at: seq[s] } as never;
          const was = p.cash; sim.action(s, a); const got = p.cash; sim.action(s, a); assert.equal(p.cash, got, `${k}: the same message twice is the same as once`); if (got !== was) did.set(k, (did.get(k) ?? 0) + 1); }
        if (rnd() < 0.0008) { p.cash += 300; p.spent -= 300; } assert.ok(p.cash >= 0 && Number.isInteger(p.cash), `cash is ${p.cash}`); assert.ok(Number.isFinite(m.x + m.y + m.z + m.vx + m.vz), "nobody is nowhere"); }
      if (t === 60 * 90) { sim.removePlayer(3); left = true; }
      sim.step(); sim.drainEvents(); if (t % 20 === 0) { const bad = sim.check(); assert.deepEqual(bad, [], `tick ${t} (${timeOfDay(sim.tick).phase})`); for (const i of sim.items) if (i.state !== ItemState.Gone) assert.ok(Number.isFinite(i.x + i.y + i.z) && i.y > -1.5, `${LOOT[i.kind].id} is at ${i.x}, ${i.y}, ${i.z}`); }
      most = Math.max(most, ...[...sim.players.values()].map((p) => p.pockets.length)); }
    assert.ok(left && did.size >= 1 && most >= 2, `it really did things: ${[...did].map(([k, n]) => k + " " + n)}, most in pockets ${most}`); console.log("   cash moved by:", [...did].map(([k, n]) => `${k} ${n}`).join(", "));
  } finally { Object.assign(CLOCK, old); } });
