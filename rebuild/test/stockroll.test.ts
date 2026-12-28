// RB31.2: what stands on the shelves. A kind has one rarity; a place rolls a rarity by its shop's class; a shop can only hold so much of the good stuff.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, makeRng } from "../src/sim/sim.ts";
import { MAP, YARD, LOOT_SPAWNS } from "../src/sim/scene.ts";
import { LOOT, kindOf } from "../src/sim/loot.ts";
import { RARITY } from "../src/sim/rarity.ts";
import { CAPS, CLASS, LIST } from "../src/sim/economy.ts";
import { facing, DEPTS, ODDS, capsFor, fillAll, pool, rollSlot, slotOf } from "../src/sim/stockroll.ts";
import { CLOCK } from "../src/sim/clock.ts";

test("(RB38.2) a shelf rolls common or uncommon and nothing else, a prize place rare or better and nothing else, as often as the table says", { skip: MAP !== "city" }, () => {
  for (const cls of ["low", "mid", "high"] as const) { assert.ok(Math.abs(ODDS[cls][0] + ODDS[cls][1] - 100) < 0.01, cls); assert.ok(Math.abs(ODDS[cls][2] + ODDS[cls][3] + ODDS[cls][4] - 100) < 0.01, cls); }
  const rnd = makeRng(99), n = 40000, spots = LOOT_SPAWNS.map((l) => slotOf(l)!).filter(Boolean);
  for (const s of [spots.find((q) => q.shop === "rivet" && q.dept === "power" && !q.prize)!, spots.find((q) => q.prize && q.shop === "bearly")!]) {
    const got = [0, 0, 0, 0, 0], has = pool(s).map((l) => l.length > 0), sum = ODDS[s.cls].reduce((a, pc, r) => a + (has[r] ? pc : 0), 0); for (let i = 0; i < n; i++) got[LOOT[rollSlot(s, [], rnd)].rarity]++;
    ODDS[s.cls].forEach((pc, r) => { const want = has[r] ? (pc / sum) * 100 : 0; assert.ok(Math.abs((got[r] / n) * 100 - want) < Math.max(0.4, want * 0.05), `${s.shop}/${s.dept} ${RARITY[r].id}: ${((got[r] / n) * 100).toFixed(2)}% for ${want.toFixed(2)}%`); });
    for (let r = 0; r < 5; r++) if (s.prize ? r < 2 : r > 1) assert.equal(got[r], 0);
  }
  assert.equal(ODDS.low[4], 0, "a corner shop never has a legendary");
  assert.equal(new Set(RARITY.map((r) => r.symbol)).size, 5, "a symbol each, not only a colour");
});
test("every department has something everyday, and only its own shop's things", () => {
  for (const [shop, depts] of Object.entries(DEPTS)) for (const [dept, ids] of Object.entries(depts)) {
    if (ids.length === 1) continue; // (the claw machine's one prize)
    if (!["prize", "big", "cabinet", "pin", "heavy"].includes(dept)) assert.ok(ids.some((id) => LOOT[kindOf(id)].rarity <= 1), `${shop}/${dept} has nothing everyday`); // (those are for the floor)
    for (const id of ids) assert.ok(LOOT[kindOf(id)].cash > 0, `${id} has no price`);
  }
  const n = Object.values(DEPTS.rivet).flat().length; assert.ok(n >= 60, `RIVET has ${n} kinds`);
});
test("a place gets only what belongs there and fits there; the shop never holds more of the good stuff than it may", { skip: MAP !== "city" }, () => {
  const seen: Record<string, number[]> = {}, N = 400; let epics = 0;
  for (let s = 1; s <= N; s++) {
    const m = fillAll(LOOT_SPAWNS, makeRng(s * 7919)), have: Record<string, number[]> = {}, places: Record<string, number> = {};
    for (const [at, k] of m) { const g = slotOf(at)!; assert.ok((g.prize ? Object.values(DEPTS[g.shop]).flat() : DEPTS[g.shop][g.dept]).includes(LOOT[k].id), `${LOOT[k].id} in ${g.shop}/${g.dept}`); assert.ok(pool(g).flat().includes(k), `${LOOT[k].id} doesn't fit`);
      (have[g.shop] ??= [0, 0, 0, 0, 0])[LOOT[k].rarity]++; (seen[g.shop] ??= [0, 0, 0, 0, 0])[LOOT[k].rarity]++; places[g.shop] = (places[g.shop] ?? 0) + 1; }
    for (const [shop, h] of Object.entries(have)) { const cls = CLASS[shop] ?? "low", cap = capsFor(cls); for (const r of [3, 4]) assert.ok(h[r] <= cap[r], `${shop} held ${h[r]} ${RARITY[r].id} (at most ${cap[r]})`); }
    epics += have.rivet[3] ? 1 : 0;
  }
  for (const [shop, h] of Object.entries(seen)) { const t = h.reduce((a, b) => a + b, 0); console.log(`  ${shop}: ` + h.map((c, r) => `${RARITY[r].id} ${(c / t * 100).toFixed(1)}%`).join(", ")); }
  assert.equal(seen.rivet[4], 0); assert.equal(CAPS.low.legendary, 0);
  assert.ok(epics / N > 0.3 && epics / N < 0.75, `an epic somewhere in RIVET on ${epics} of ${N} mornings: worth looking for, never sure`);
});
test("the same seed is the same stock, another seed is another", { skip: MAP !== "city" }, () => {
  const stock = (seed: number) => new Sim(seed).items.filter((i) => i.slot).map((i) => [i.homeX, i.homeZ, i.kind]);
  assert.deepEqual(stock(1), stock(1)); assert.notDeepEqual(stock(1), stock(2)); assert.ok(stock(1).length > 80);
});
test("only what was taken comes back in the morning: a new thing, of the same department, never the same kind", { skip: MAP !== "city" }, () => {
  const sim = new Sim(4); sim.addPlayer("A");
  const p = sim.players.get(0)!, slot = sim.items.find((i) => i.slot?.shop === "rivet" && LOOT[i.kind].carry === "pocket")!, other = sim.items.find((i) => i !== slot && i.slot && i.state === ItemState.World)!, was = [other.serial, other.kind];
  let seq = 0; const run = (n: number) => { for (let i = 0; i < n; i++) { seq++; sim.pushInput(0, { seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }); sim.step(); sim.drainEvents(); } };
  const serials = new Set<number>(); let last = -1;
  for (let morning = 0; morning < 6; morning++) {
    assert.notEqual(slot.kind, last, "not the same thing in the same place"); last = slot.kind; serials.add(slot.serial);
    if (LOOT[slot.kind].carry === "pocket") { slot.state = ItemState.Pocket; p.pockets = [slot.id]; } else { slot.state = ItemState.Held; p.held = slot.id; }
    slot.owner = 0; slot.rest = false;
    const f = YARD.forts[0].mat; p.move.x = f.x; p.move.z = f.z; run(2); sim.action(0, { seq: ++seq, k: "bank" } as never); run(3); assert.equal(slot.state, ItemState.Gone);
    const len = (CLOCK.day + CLOCK.night) * 60; run(len - (sim.tick % len) + 3);
    assert.equal(slot.state, ItemState.World, `restocked on morning ${morning + 2}`); assert.ok(DEPTS.rivet[slot.slot!.dept].includes(LOOT[slot.kind].id));
  }
  assert.equal(serials.size, 6, "a new thing each morning"); assert.equal(p.bank.length, 6); assert.deepEqual([other.serial, other.kind], was, "what nobody took is still there");
});
test("a full shop rolls down, never over its cap", { skip: MAP !== "city" }, () => {
  const s = slotOf(LOOT_SPAWNS.find((l) => slotOf(l)?.shop === "bass" && pool(slotOf(l)!)[3].length)!)!, epic = pool(s)[3][0];
  for (let i = 0; i < 500; i++) { const r = LOOT[rollSlot(s, [epic, epic], makeRng(i))].rarity; assert.ok(r === 2 || r === 4, `rarity ${r}`); }
  assert.equal(LIST.length, new Set(LIST.map((g) => g.id)).size, "one line a thing");
});

test("RB36: a thing may go on a shelf sideways, or a finger's breadth over; never through the shelf above", { skip: MAP !== "city" }, () => {
  const s = LOOT_SPAWNS.map((l) => slotOf(l)!).filter(Boolean), at = (dept: string) => s.find((q) => q.shop === "rivet" && q.dept === dept)!, k = (id: string) => kindOf(id);
  assert.equal(facing(at("hand"), k("claw_hammer")), 0); assert.equal(facing(at("hand"), k("tool_set")), Math.PI / 2); assert.equal(facing(at("fixings"), k("cement_mixer")), null);
  for (const q of s) for (const kind of pool(q).flat()) { const f = facing(q, kind); if (f === null) continue; const [w, h, d] = LOOT[kind].size; assert.ok(h <= q.fit[1] + 0.031 && (f ? d : w) <= q.fit[0] + 0.051 && (f ? w : d) <= q.fit[2] + 0.051); }
});
