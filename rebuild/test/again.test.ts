// RB39.5: AGAIN, AGAIN, AGAIN. Ten matches in the same room without anybody leaving, each one left in as bad a state as four bandits can manage (nicked with gear on, traps down, a fort robbed, lights off, forts built, a trolley out, things in the
// police's back room), and then the next one has to begin exactly as it would have if it were the first ever played: every thing on every shelf, whose it is, every wall, every pocket. City with the square: BFB_MAP=city BFB_SQUARE=1.
import { test } from "node:test"; import assert from "node:assert/strict"; import { Match, idle } from "./harness.js"; import { CLOCK } from "../src/sim/clock.js"; import { MAP, YARD } from "../src/sim/scene.js"; import { SQUARE } from "../src/sim/square.js"; import { ItemState, Sim } from "../src/sim/sim.js"; import { BIT } from "../src/sim/gear.js"; import { hauled } from "../src/sim/haul.js";
const skip = MAP !== "city" || !SQUARE;
/** everything about how a match stands, in one line of text each */
const print = (s: Sim): string[] => [
  ...s.items.map((i) => `thing ${i.id}: ${[i.kind, i.state, i.owner, i.x.toFixed(2), i.y.toFixed(2), i.z.toFixed(2), i.yaw.toFixed(2), !!i.held, !!i.taken, !!i.night, i.gear ?? 0, !!i.sold, i.cart ?? 0, i.laidBy, s.staff.shopOf(i)].join()}`),
  ...[...s.players.values()].map((p) => `player ${p.slot}: ${JSON.stringify([p.cash, p.bank, p.mats, p.gear, p.owned, p.held, p.pockets, p.heat, p.jailT, p.picks, p.pushing, p.nicked ?? 0, p.move.x.toFixed(2), p.move.z.toFixed(2)])}`),
  `shared: ${JSON.stringify([s.stock, s.fortLv, s.snares, s.raided, [...s.smashed], s.dark, s.findBits, s.hot.state, s.fork.mode, s.trolleys.map((t) => [t.id, t.state, t.load]), s.hoists, s.impound.records, s.over, s.tick])}`,
  `walls: ${s.arena.boxes.length} ${s.arena.boxes.map((b) => (b.off ? 0 : 1)).join("")}`,
  ...s.staff.list.map((q) => `staff ${q.id}: ${[q.mode, q.target, q.x, q.z, q.grudge].join()}`), ...s.cops.list.map((q) => `cop ${q.id}: ${[q.mode, q.target, q.x, q.z].join()}`) ];
test("ten rematches: every one begins as if it were the first", { skip }, () => {
  const old = { ...CLOCK }; try {
    // (each seed once, in a room where nothing has happened yet)
    const plan = { rounds: 3, prep: 12, start: 1, day: 60, night: 45 }, seeds = Array.from({ length: 10 }, (_, i) => 500 + i * 37), fresh = seeds.map((seed) => { const m = new Match(seed, 120, true, plan); for (const n of ["A", "B", "C", "D"]) m.join(n); m.run(3); return print(m.host.sim); });
    const m = new Match(77, 120, true, plan); for (const n of ["A", "B", "C", "D"]) m.join(n, 30); m.run(80);
    seeds.forEach((seed, round) => {
      const s = m.host.sim, P = (k: number) => s.players.get(k)!; m.run(60);
      // ---- a mess
      const out = s.items.filter((i) => i.slot && i.state === ItemState.World), big = out.filter((i) => hauled(i.kind)), small = out.filter((i) => !hauled(i.kind)); for (let k = 0; k < 4; k++) { const p = P(k); p.gear = p.owned = BIT.shoes | BIT.backpack; p.cash = 900; p.spent -= 900; for (const it of small.splice(0, 4)) { it.state = ItemState.Pocket; it.owner = k; p.pockets.push(it.id); } const b = big.shift()!; b.state = ItemState.Held; b.owner = k; p.held = b.id; p.invRev++; }
      for (let k = 0; k < 4; k++) s.bust(k, k); s.setFort(round % 4, 5); s.snares[1] = 7; s.fortRev++; s.dark[4] = true; s.spotRev++; s.staff.list[0].mode = 1; s.staff.list[0].target = 0; { const t = s.trolleys[0]; t.state = 1; t.x = 30; t.z = 3; t.moved = s.tick; s.cartRev++; } P(2).bank.push({ id: 90001, kind: out[0].kind, serial: 90001 }); s.stashRev++; if (round % 3 === 1) (s as unknown as { finish(w: number): void }).finish(2);
      m.brains = m.brains.map((_, k) => (c) => ({ ...idle(k * 1.5 + c.me.yaw), mz: 1, sprint: k % 2 === 0 })); m.run(90); m.brains = m.brains.map(() => (c) => idle(c.me.yaw)); if (round % 2) { m.links[3].close(); m.run(10); m.clients.pop(); m.links.pop(); m.brains.pop(); m.join("D", 30, undefined); m.run(20); } // (somebody drops out for good, and somebody new takes a chair)
      m.host.rematch(false, seed); m.run(3); assert.notEqual(m.host.sim, s); const now = print(m.host.sim), want = fresh[round]; const wrong = now.filter((l, i) => l !== want[i] && !(l.startsWith("player") && m.host.sim.players.size !== 4)); assert.deepEqual(wrong.slice(0, 4), [], `match ${round + 2}: not as fresh (${want.find((l, i) => l !== now[i])})`); assert.deepEqual(m.host.sim.check(), []);
    }); void YARD;
  } finally { Object.assign(CLOCK, old); }
});
