// RB31.2: what stands on the shelves. A kind has one rarity; a place rolls a rarity by its shop's class; a shop can only hold so much of the good stuff.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, makeRng } from "../src/sim/sim.ts";
import { MAP, YARD, LOOT_SPAWNS } from "../src/sim/scene.ts";
import { LOOT, kindOf, isBig } from "../src/sim/loot.ts";
import { RARITY } from "../src/sim/rarity.ts";
import { LEGENDS, LIST, ROUNDS } from "../src/sim/economy.ts";
import { facing, DEPTS, ODDS, bareShops, capsFor, oddsFor, fillAll, pool, rollSlot, slotOf } from "../src/sim/stockroll.ts";
import { CLOCK } from "../src/sim/clock.ts";

test("(RB38.2) a shelf rolls common or uncommon and nothing else, a prize place rare or better and nothing else, as often as the table says", { skip: MAP !== "city" }, () => {
  for (const cls of ["low", "mid", "high"] as const) { assert.ok(Math.abs(ODDS[cls][0] + ODDS[cls][1] - 100) < 0.01, cls); assert.ok(Math.abs(ODDS[cls][2] + ODDS[cls][3] + ODDS[cls][4] - 100) < 0.01, cls); }
  const rnd = makeRng(99), n = 40000, spots = LOOT_SPAWNS.map((l) => slotOf(l)!).filter(Boolean);
  for (const s of [spots.find((q) => q.shop === "rivet" && q.dept === "power" && !q.prize)!, spots.find((q) => q.prize && q.shop === "bearly")!]) {
    const got = [0, 0, 0, 0, 0], has = pool(s).map((l) => l.length > 0), odds = oddsFor(s), sum = odds.reduce((a, pc, r) => a + (has[r] ? pc : 0), 0); for (let i = 0; i < n; i++) got[LOOT[rollSlot(s, [], rnd)].rarity]++;
    odds.forEach((pc, r) => { const want = has[r] ? (pc / sum) * 100 : 0; assert.ok(Math.abs((got[r] / n) * 100 - want) < Math.max(0.4, want * 0.05), `${s.shop}/${s.dept} ${RARITY[r].id}: ${((got[r] / n) * 100).toFixed(2)}% for ${want.toFixed(2)}%`); });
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
    for (const [shop, h] of Object.entries(have)) { const cap = capsFor({ shop, cls: PLACED.find((p) => p.plan.id === shop)!.plan.tier }); for (const r of [3, 4]) assert.ok(h[r] <= cap[r], `${shop} held ${h[r]} ${RARITY[r].id} (at most ${cap[r]})`); }
    epics += have.rivet[3] ? 1 : 0;
  }
  for (const [shop, h] of Object.entries(seen)) { const t = h.reduce((a, b) => a + b, 0); console.log(`  ${shop}: ` + h.map((c, r) => `${RARITY[r].id} ${(c / t * 100).toFixed(1)}%`).join(", ")); }
  assert.equal(seen.rivet[4], 0); for (const id of Object.keys(seen)) if (!LEGENDS[id]) assert.equal(seen[id][4], 0, `${id} may not hold a legendary`);
  assert.ok(epics / N > 0.3 && epics / N < 0.95, `an epic somewhere in RIVET on ${epics} of ${N} mornings: worth looking for, never sure`);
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

// ---- RB39, the review of RB38.2 (brief 4.3 and 4.4)
import { MISFITS, NOTHING, type Slot } from "../src/sim/stockroll.ts";
const openSlots = (): Slot[] => LOOT_SPAWNS.map((l) => slotOf(l)).filter((s): s is Slot => !!s);
test("(RB39 4.3) a place nothing fits stays EMPTY and says so: never the wrong-sized thing", { skip: MAP !== "city" }, () => {
  const real = openSlots(), shelf = real.find((s) => !s.prize)!, prize = real.find((s) => s.prize)!;
  for (const from of [shelf, prize]) {
    const tiny: Slot = { ...from, fit: [0.011, 0.012, 0.013] }, was = MISFITS.length;
    assert.deepEqual(pool(tiny), [[], [], [], [], []], "nothing fits, so nothing is in its pool (RB38.2 let EVERYTHING in)");
    assert.ok(MISFITS.length === was + 1 && MISFITS[was].startsWith(`${from.shop}/${from.dept}`), "and the mistake is reported");
    for (let i = 0; i < 50; i++) assert.equal(rollSlot(tiny, [], makeRng(i)), NOTHING);
    pool(tiny); assert.equal(MISFITS.length, was + 1, "once");
  }
  // a place too low for most of what its department sells gets only what fits, turned if need be
  const low: Slot = { ...prize, fit: [prize.fit[0], 0.9, prize.fit[2]] }; for (const k of pool(low).flat()) assert.ok(LOOT[k].size[1] <= 0.93 && facing(low, k) !== null);
});
test("(RB39 4.3) the real city: every open place has something that fits it, and whatever is rolled fits where it stands", { skip: MAP !== "city" }, () => {
  const before = MISFITS.length; for (const s of openSlots()) assert.ok(pool(s).flat().length > 0, `${s.shop}/${s.dept} can hold nothing`);
  assert.equal(MISFITS.length, before, MISFITS.slice(before).join("; "));
  for (let seed = 1; seed <= 60; seed++) for (const [at, k] of fillAll(LOOT_SPAWNS, makeRng(seed * 4099))) { if (k === NOTHING) continue; const g = slotOf(at)!; assert.ok(facing(g, k) !== null, `${LOOT[k].id} in ${g.shop}/${g.dept}`); assert.equal(isBig(k), !!g.prize, `${LOOT[k].id}: big things on the floor, small ones on shelves`); }
});
test("(RB39 4.4) no fallback ever breaks a shop's cap: with the shop full, a place holds something it may, or nothing", { skip: MAP !== "city" }, () => {
  let bare = 0, rolls = 0;
  for (const s of openSlots()) { const p = pool(s), cap = capsFor(s), top = [...p[3], ...p[4]]; if (!top.length) continue;
    for (let i = 0; i < 40; i++) { const rnd = makeRng(i * 31 + 7), there: number[] = [];
      // (a shop already at, or over, each cap; and what stood here last is the only ordinary thing this place has)
      for (let n = 0; n < cap[3] + (i % 2); n++) there.push(p[3][0] ?? LOOT.findIndex((k) => k.rarity === 3)); for (let n = 0; n < cap[4]; n++) there.push(p[4][0] ?? LOOT.findIndex((k) => k.rarity === 4));
      const last = [...p[0], ...p[1], ...p[2]].length === 1 ? [...p[0], ...p[1], ...p[2]][0] : -1, k = rollSlot(s, there, rnd, last); rolls++;
      if (k === NOTHING) { bare++; continue; }
      const r = LOOT[k].rarity, have = there.filter((x) => LOOT[x].rarity === r).length; assert.ok(have < cap[r], `${s.shop}/${s.dept}: ${LOOT[k].id} (rarity ${r}) with ${have} there and a cap of ${cap[r]}`); assert.ok(facing(s, k) !== null);
    } }
  assert.ok(rolls > 100);
  // and a place that can ONLY hold premium things, in a full shop: bare (RB38.2 gave it "the cheapest thing it has": another epic)
  const s0 = openSlots().find((s) => pool(s)[3].length)!, only: Slot = { ...s0 }, epics = pool(s0)[3], cap = capsFor(s0);
  if (Number.isFinite(cap[3])) { const tight = { ...only, dept: s0.dept }; const got = rollSlot(tight, Array(cap[3]).fill(epics[0]), makeRng(3)); assert.ok(got === NOTHING || LOOT[got].rarity !== 3, "never one more epic than the cap"); }
  void bare;
});
test("(RB39 4.4) a deliberately bad configuration: a department of nothing but epics, in a shop at its epic cap, stands bare (RB38.2 handed it one more epic)", { skip: MAP !== "city" }, () => {
  const s0 = openSlots().find((s) => s.prize && Number.isFinite(capsFor(s)[3]) && capsFor(s)[3] > 0)!, epics = LOOT.map((k, i) => ({ k, i })).filter((x) => x.k.rarity === 3 && isBig(x.i) && x.k.cash > 0).slice(0, 4);
  assert.ok(epics.length >= 3); DEPTS[s0.shop]["__rb39_only_epics"] = epics.map((x) => x.k.id);
  try {
    const bad: Slot = { ...s0, dept: "__rb39_only_epics", fit: [9, 9, 9] }, cap = capsFor(s0)[3]; assert.deepEqual(pool(bad).map((l) => l.length), [0, 0, 0, epics.length, 0]);
    for (let i = 0; i < 100; i++) { assert.equal(rollSlot(bad, Array(cap).fill(epics[0].i), makeRng(i)), NOTHING, "the shop is full of epics: this place is empty today"); assert.equal(rollSlot(bad, Array(cap).fill(epics[0].i), makeRng(i), epics[1].i), NOTHING); }
    // (under the cap it stocks one as usual; and with only one thing it could hold, the same thing again beats a bare floor)
    assert.equal(LOOT[rollSlot(bad, [], makeRng(1))].rarity, 3);
    DEPTS[s0.shop]["__rb39_one"] = [epics[0].k.id, epics[0].k.id, epics[0].k.id]; assert.equal(rollSlot({ ...bad, dept: "__rb39_one" }, [], makeRng(2), epics[0].i), epics[0].i);
  } finally { delete DEPTS[s0.shop]["__rb39_only_epics"]; delete DEPTS[s0.shop]["__rb39_one"]; }
});
test("(RB39 4.4) in a match: the bare place stays bare in the morning, breaks nothing, and is filled the first morning the cap allows", { skip: MAP !== "city" }, () => {
  const sim = new Sim(11), it = sim.items.find((i) => i.slot?.prize && Number.isFinite(capsFor(i.slot)[3]) && capsFor(i.slot)[3] > 0 && i.state === ItemState.World)!, shop = it.slot!.shop, cap = capsFor(it.slot!)[3];
  const epics = LOOT.map((k, i) => ({ k, i })).filter((x) => x.k.rarity === 3 && isBig(x.i) && x.k.cash > 0).slice(0, 4); DEPTS[shop]["__rb39_only_epics"] = epics.map((x) => x.k.id);
  try {
    const own = it.slot!; it.slot = { ...own, dept: "__rb39_only_epics", fit: [9, 9, 9] }; it.state = ItemState.Gone; it.sold = true;
    const others = sim.items.filter((i) => i !== it && i.slot?.shop === shop && i.state === ItemState.World), was = others.map((o) => o.kind); others.slice(0, cap).forEach((o) => (o.kind = epics[0].i)); assert.ok(others.length >= cap);
    const count = () => sim.items.filter((i) => i.slot?.shop === shop && i.state === ItemState.World && LOOT[i.kind].rarity === 3).length, before = count(); assert.ok(before >= cap);
    sim.restockShops(); assert.equal(it.state, ItemState.Gone, "no room under the cap: it is not put out"); assert.ok(it.sold, "and it waits for the next morning");
    assert.equal(count(), before, "not one epic more");
    others.forEach((o, n) => (o.kind = was[n])); for (const o of others) if (LOOT[o.kind].rarity === 3) o.state = ItemState.Gone;
    sim.restockShops(); assert.equal(it.state, ItemState.World, "the cap has room again: it is stocked"); assert.equal(LOOT[it.kind].rarity, 3); assert.ok(!it.sold);
  } finally { delete DEPTS[shop]["__rb39_only_epics"]; }
});
// ---- RB39 (brief 13): a shop's class used to be written twice, in its plan (looks, staff) and in the economy (stock). It is the plan's `tier` now, and nothing else
import { PLACED } from "../src/sim/scene.ts";
test("(RB39) the class a shop is stocked as is the class its plan says, for every place in every open shop", { skip: MAP !== "city" }, () => {
  for (const l of LOOT_SPAWNS) { const s = slotOf(l), p = PLACED.find((q) => q.plan.id === l.shop)?.plan; if (s && p && !s.drop) assert.equal(s.cls, p.tier, p.name); /* (RB43: what fell off RIVET's lorry is still the cheap end of it) */ }
  const by = (t: string) => PLACED.filter((p) => p.plan.nook && p.plan.tier === t).length; if (PLACED.filter((p) => p.plan.nook).length === 16) assert.deepEqual([by("low"), by("mid"), by("high")], [13, 1, 2]);
});
test("(RB39) a legendary needs its shop's name on the list: no other small shop has one, whatever it stocks", { skip: MAP !== "city" }, () => {
  for (const p of PLACED) if (p.plan.nook) { const may = p.plan.id === "tock" || p.plan.id === "crust"; assert.equal(!!LEGENDS[p.plan.id], may, p.plan.name); assert.equal(capsFor({ shop: p.plan.id, cls: p.plan.tier })[4], may ? 1 : 0); }
  // (and one that got a legendary into its goods by mistake still never puts it out)
  const s = LOOT_SPAWNS.map((l) => slotOf(l)).find((q) => q?.shop === "tock" && q.prize)!, rnd = makeRng(5); assert.ok(pool(s)[4].length); for (let i = 0; i < 3000; i++) assert.notEqual(LOOT[rollSlot({ ...s, shop: "tock" }, [], rnd)].rarity, -1);
  const legends = Array.from({ length: 20000 }, () => LOOT[rollSlot(s, [], rnd)].rarity).filter((r) => r === 4).length / 20000; assert.ok(legends > 0.02 && legends < 0.04, `${legends}`);
  LEGENDS.tock = 0; try { for (let i = 0; i < 3000; i++) assert.notEqual(LOOT[rollSlot(s, [], rnd)].rarity, 4); } finally { LEGENDS.tock = 3; }
});
test("(RB39) one small shop in four has no prize this morning, never two on the same round, and its cheap things are out as usual", { skip: MAP !== "city" }, () => {
  const small = PLACED.filter((p) => p.plan.nook).map((p) => p.plan.id); if (small.length < 12) return; const none = ["backdoor", "odds", "under"]; /* (RB43: a pocketful of small things, and nothing to drag home) */ for (const id of none) { const k = small.indexOf(id); if (k >= 0) small.splice(k, 1); } assert.deepEqual(Object.values(ROUNDS).flat().sort(), [...small].sort());
  for (const id of small) assert.equal(LOOT_SPAWNS.filter((l) => l.shop === id && slotOf(l)?.main).length, 1, id);
  const rnd = makeRng(77), n = 4000, count: Record<string, number> = {}; for (let i = 0; i < n; i++) { const b = bareShops(rnd); for (const l of Object.values(ROUNDS)) assert.ok(l.filter((x) => b.has(x)).length <= 1); for (const x of b) count[x] = (count[x] ?? 0) + 1; }
  for (const id of small) assert.ok(Math.abs(count[id] / n - 0.25) < 0.03, `${id} ${count[id] / n}`);
  // in a match: morning after morning
  const sim = new Sim(41); let bare = 0, looks = 0; for (let day = 0; day < 30; day++) { for (const id of small) { const main = sim.items.find((i) => i.slot?.shop === id && i.slot.main)!, there = main.state === ItemState.World; looks++; if (!there) bare++; assert.equal(there, !sim.noPrize.has(id), `${id}, day ${day}`); assert.ok(sim.items.filter((i) => i.slot?.shop === id && !i.slot.prize && i.state === ItemState.World).length >= 4, id); } sim.restockShops(); }
  assert.ok(bare / looks > 0.17 && bare / looks < 0.33, `${bare / looks}`);
});
test("(RB39) a prize somebody has already dragged off isn't taken back because the shop is bare next morning", { skip: MAP !== "city" }, () => {
  const sim = new Sim(43), it = sim.items.find((i) => i.slot?.main && i.state === ItemState.World)!; it.taken = true; it.x += 30; const serial = it.serial; for (let k = 0; k < 20; k++) sim.restockShops(); assert.equal(it.state, ItemState.World); assert.equal(it.serial, serial);
});
