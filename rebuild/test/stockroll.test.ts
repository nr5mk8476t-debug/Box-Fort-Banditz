// RB22.3b: what a shelf slot gets (Blake: rarity belongs to the KIND; slots roll a rarity at each restock from his
// table; merchandise stays appropriate to its department; "legendary items remain genuinely exciting").
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, makeRng } from "../src/sim/sim.ts";
import { MAP, YARD } from "../src/sim/scene.ts";
import { LOOT, kindOf, PAY } from "../src/sim/loot.ts";
import { RARITY, rarityFor } from "../src/sim/rarity.ts";
import { DEPTS, ODDS, WILD, TABLES, rollKind, rollRarity } from "../src/sim/stockroll.ts";
import { RIVET } from "../src/sim/shops4.ts";
import { CLOCK } from "../src/sim/clock.ts";

test("rarity follows from what a thing is worth, not from how big it is", () => {
  assert.deepEqual([10, 30, 31, 80, 81, 200, 201, 500, 501].map(rarityFor), [0, 0, 1, 1, 2, 2, 3, 3, 4]);
  assert.equal(LOOT[kindOf("box_of_screws")].rarity, 0);
  assert.equal(LOOT[kindOf("toolbox")].rarity, 1);
  assert.equal(LOOT[kindOf("impact_driver")].rarity, 2);
  assert.equal(LOOT[kindOf("generator")].rarity, 3);
  assert.equal(LOOT[kindOf("golden_spanner")].rarity, 4);
  assert.equal(LOOT[kindOf("timber_plank")].rarity, 1, "a two-handed plank is big, and only uncommon");
  assert.ok(LOOT[kindOf("gold_tap")].rarity > LOOT[kindOf("cement_bag")].rarity, "a tap in your pocket outranks a bag of cement");
  for (const r of RARITY) assert.ok(r.symbol && r.name && r.css, "each has a symbol and a word, not only a colour");
  assert.equal(new Set(RARITY.map((r) => r.symbol)).size, 5);
});

test("the odds are his table, and a roll lands where the table says", () => {
  for (const cls of ["low", "mid", "high"] as const) assert.ok(Math.abs(ODDS[cls].reduce((a, b) => a + b, 0) - 100) < 0.01, cls);
  const rnd = makeRng(99), n = 200000, got = [0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) got[rollRarity("low", rnd())]++;
  ODDS.low.forEach((pc, r) => assert.ok(Math.abs((got[r] / n) * 100 - pc) < Math.max(0.12, pc * 0.04), `${RARITY[r].id}: ${((got[r] / n) * 100).toFixed(2)}% for ${pc}%`));
});

test("a department only ever stocks its own things, and every department has something common", () => {
  const rnd = makeRng(3);
  for (const dept of Object.keys(DEPTS)) {
    const mine = new Set([...DEPTS[dept], ...(WILD.rivet ?? [])].map(kindOf));
    assert.ok(DEPTS[dept].some((id) => LOOT[kindOf(id)].rarity <= 1), `${dept} has everyday stock`);
    for (let i = 0; i < 4000; i++) assert.ok(mine.has(rollKind(dept, "rivet", "low", rnd)), `${dept} stocked something that isn't its own`);
    for (const id of DEPTS[dept]) assert.ok(LOOT[kindOf(id)].cash > 0, `${id} has a price`);
  }
  // the shelf departments only hold things that go on a shelf
  for (const dept of Object.keys(DEPTS)) if (dept !== "heavy") for (const id of DEPTS[dept]) assert.ok(["pocket", "hands"].includes(LOOT[kindOf(id)].carry), `${id} is too big for a shelf`);
});

test("RIVET HARDWARE: ten departments' worth of slots, each stocked from its own department; the golden spanner is the prize", () => {
  const slots = RIVET.loot.filter((l) => l.dept);
  assert.ok(slots.length >= 34, `${slots.length} slots`);
  assert.deepEqual([...new Set(slots.map((l) => l.dept))].sort(), ["electrical", "fixings", "garden", "hand", "heavy", "paint", "plumbing", "power", "rope"]);
  assert.equal(RIVET.centre.dept, "trophy", "the cabinet's spanner is rolled each morning");
  assert.ok(RIVET.loot.some((l) => l.item === "hardwood_board") && RIVET.loot.some((l) => l.item === "timber_plank"), "timber in the yard");
});

test("in a match: every slot holds one of its department's things; a banked one is re-rolled at the morning restock; how often each rarity turns up", { skip: MAP !== "city" }, () => {
  // across many matches' opening stock
  const seen = [0, 0, 0, 0, 0], prizes = new Map<string, number>(); let slotsPer = 0, withWild = 0;
  const N = 150;
  for (let seed = 1; seed <= N; seed++) {
    const sim = new Sim(seed), slots = sim.items.filter((i) => i.slot && !TABLES[i.slot.dept]);
    const prize = sim.items.find((i) => i.slot && TABLES[i.slot.dept])!; prizes.set(LOOT[prize.kind].id, (prizes.get(LOOT[prize.kind].id) ?? 0) + 1);
    slotsPer = slots.length;
    for (const it of slots) { assert.ok([...DEPTS[it.slot!.dept], ...(WILD[it.slot!.shop] ?? [])].includes(LOOT[it.kind].id), `${LOOT[it.kind].id} in ${it.slot!.dept}`); seen[LOOT[it.kind].rarity]++; }
    if (slots.some((i) => LOOT[i.kind].rarity === 4)) withWild++;
  }
  const total = seen.reduce((a, b) => a + b, 0);
  console.log(`  ${slotsPer} rolled slots a match; over ${N} matches' opening stock: ` + seen.map((c, r) => `${RARITY[r].id} ${((c / total) * 100).toFixed(1)}%`).join(", ") + `; a hidden legendary in ${withWild} of ${N} openings`);
  assert.ok(seen[0] / total > 0.5 && seen[0] / total < 0.85, "mostly common");
  assert.ok(seen[2] / total > 0.05 && seen[2] / total < 0.12, "rare is about his 8%");
  // (RB22.4b, the review: epic was 0.1% against his 1.8%, and rarer than legendary)
  assert.ok(seen[3] / total > 0.009 && seen[3] / total < 0.03, `epic is about his 1.8%: ${((seen[3] / total) * 100).toFixed(2)}%`);
  assert.ok(seen[4] < seen[3], "legendary is rarer than epic");
  // the trophy cabinet: silver most mornings, the diamond one hardly ever; worth about $270 before the match's prices (PAY), not $650 every time
  const worth = [...prizes].reduce((n, [id, c]) => n + LOOT[kindOf(id)].cash * c, 0) / N;
  console.log(`  the trophy cabinet over ${N} openings: ` + [...prizes].sort((a, b) => b[1] - a[1]).map(([id, c]) => `${id} ${c}`).join(", ") + `; worth $${worth.toFixed(0)} on average`);
  assert.ok((prizes.get("silver_spanner") ?? 0) > (prizes.get("golden_spanner") ?? 0), "silver is the usual one");
  assert.ok(worth / PAY > 230 && worth / PAY < 460, `$${worth.toFixed(0)}`);
  assert.ok(withWild / N < 0.25, "a hidden legendary is a rare morning, not every match's opening");
  // one match: empty a slot, restock, it is refilled from the same department with a new serial
  const sim = new Sim(4); sim.addPlayer("A");
  const p = sim.players.get(0)!, slot = sim.items.find((i) => i.slot && LOOT[i.kind].carry === "pocket")!;
  let seq = 0; const run = (n: number) => { for (let i = 0; i < n; i++) { seq++; sim.pushInput(0, { seq, mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }); sim.step(); sim.drainEvents(); } };
  const kinds = new Set<number>(), serials = new Set<number>();
  for (let morning = 0; morning < 6; morning++) {
    kinds.add(slot.kind); serials.add(slot.serial);
    // put it straight into their pocket and bank it (the taking itself is ownership.test's business)
    slot.state = ItemState.Pocket; slot.owner = 0; p.pockets = [slot.id]; slot.rest = false;
    const f = YARD.forts[0].mat; p.move.x = f.x; p.move.z = f.z; run(2);
    sim.action(0, { seq: ++seq, k: "bank" } as never); run(3);
    assert.equal(slot.state, ItemState.Gone);
    const len = (CLOCK.day + CLOCK.night) * 60; run(len - (sim.tick % len) + 3);
    assert.equal(slot.state, ItemState.World, `restocked on morning ${morning + 2}`);
    assert.ok(DEPTS[slot.slot!.dept].includes(LOOT[slot.kind].id) || (WILD.rivet ?? []).includes(LOOT[slot.kind].id));
  }
  assert.equal(serials.size, 6, "a new thing each morning");
  assert.ok(kinds.size >= 2, "and not always the same kind of thing");
  assert.equal(p.bank.length, 6);
});

test("every shelf department can give every rarity up to epic, and the cabinet's table adds up", () => {
  for (const dept of Object.keys(DEPTS)) { if (dept === "heavy") continue;
    for (const r of [0, 1, 2, 3]) assert.ok(DEPTS[dept].some((id) => LOOT[kindOf(id)].rarity === r), `${dept} has nothing ${RARITY[r].id}`); }
  assert.equal(TABLES.trophy.reduce((n, t) => n + t[1], 0), 100);
  const rnd = makeRng(8), got = new Map<string, number>(), n = 40000;
  for (let i = 0; i < n; i++) { const id = LOOT[rollKind("trophy", "rivet", "low", rnd)].id; got.set(id, (got.get(id) ?? 0) + 1); }
  for (const [id, pc] of TABLES.trophy) assert.ok(Math.abs((got.get(id) ?? 0) / n * 100 - pc) < 1, `${id}: ${((got.get(id) ?? 0) / n * 100).toFixed(1)}% for ${pc}%`);
});
