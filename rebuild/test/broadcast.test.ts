// RB38.1, stage C: TNN's round-up. The host writes it once from what was really counted; everybody is shown the same; nothing can be done, gained or lost while it's on; and nothing BROCK says is ever untrue.
import test from "node:test";
import assert from "node:assert/strict";
import { CLOCK } from "../src/sim/clock.js";
import { extraFor, LINES, lineFor, partAt, roundAwards, SHOW, showSecs, starOf, type Broadcast, type Facts } from "../src/sim/broadcast.js";
import { newTally, type Tally } from "../src/sim/tally.js";
import { ItemState } from "../src/sim/sim.js";
import { LOOT, isBig } from "../src/sim/loot.js";
import { MAP, YARD, yardArena } from "../src/sim/scene.js";
import { sightBlocked } from "../src/sim/sim.js";
import { fortFrame, inPlot } from "../src/sim/forts.js";
import { HostSession } from "../src/net/host.js";
import { ClientSession } from "../src/net/client.js";
import { memoryPair } from "../src/net/transport.js";
const skip = MAP !== "city", PLAIN = { ...CLOCK };
const facts = (r: Partial<Tally>, more: Partial<Facts> = {}): Facts => ({ slot: 0, name: "Ann", r: { ...newTally(), ...r }, money: 0, worth: 0, lost: 0, level: 1, cash: 0, round: 1, last: false, best: -1, others: [], ...more });
const kind = (id: string) => LOOT.findIndex((k) => k.id === id);

test("how long: 35 seconds for four, less for fewer, and every second of it belongs to somebody", () => {
  assert.deepEqual([1, 2, 3, 4].map(showSecs), [17, 23, 29, 35]);
  const b = { at: 600, secs: 31, per: 5, reports: [0, 1, 2, 3].map((slot) => ({ slot })) } as unknown as Broadcast, seen: string[] = [];
  for (let t = 600; t < 600 + 31 * 60; t++) { const p = partAt(b, t), k = p.part + p.i; if (seen[seen.length - 1] !== k) seen.push(k); assert.ok(p.t >= 0 && p.left > 0); } assert.deepEqual(seen, ["open0", "report0", "report1", "report2", "report3", "close0"]);
});
test("a line is only ever said when it is true, says a real number, and isn't said twice while there is another", () => {
  // (a round in which nothing happened: nothing that claims something did)
  for (let d = 0; d < 1; d += 0.05) { const l = lineFor(facts({}), new Set(), d).text; assert.ok(!/arrest|unconscious|knock|punched|\$\d|bins|burgled|dragged/i.test(l), l); }
  const used = new Set<number>(), said = new Set<string>(); for (let i = 0; i < 8; i++) said.add(lineFor(facts({ banked: 4, kos: 4, downs: 3, searches: 6, coins: 9, arrests: 1, metres: 1300 }, { best: kind("power_drill"), money: 200 }), used, (i * 0.37) % 1).text); assert.equal(said.size, 8, "eight rounds, eight lines");
  assert.match(lineFor(facts({ banked: 1, bulky: 1 }, { best: kind("cement_mixer") }), new Set(), 0).text, /cement mixer/i); assert.match(lineFor(facts({ floor: 47.4 }), new Set(), 0).text, /47 seconds/);
  // every line, wherever it is true: whole words, no holes, no "undefined", short enough for two lines on the screen
  let n = 0; const S: Partial<Tally>[] = [{}, { banked: 1 }, { banked: 5, bulky: 3, metres: 2300 }, { arrests: 1 }, { arrests: 2, banked: 1 }, { arrests: 4 }, { floor: 60, downs: 6, splats: 3 }, { splats: 1, downs: 1 }, { downs: 3 }, { kos: 7, downs: 2 }, { kos: 1 }, { bystanders: 7 }, { bystanders: 2 }, { searches: 9, banked: 1 }, { searches: 6 }, { searches: 3, coins: 30 }, { raids: 4 }, { raids: 1 }, { robbed: 4 }, { robbed: 1 }, { caught: 3 }, { snared: 3 }, { ownGoal: 1 }, { gear: 400 }, { fort: 300 }, { scrapped: 7 }, { legends: 2, banked: 2 }, { metres: 1400 }, { banked: 12 }];
  const hit = new Set<number>(); for (const r of S) for (const id of ["power_drill", "cement_mixer", "grand_piano", "rubber_duck", "tax_goose", "gold_record", "drumsticks", "gold_award", ""]) for (const m of [{}, { money: 1000, level: 6 }, { money: 500 }, { lost: 1 }, { lost: 5 }]) LINES.forEach((l, i) => { const f = facts(r, { best: id ? kind(id) : -1, ...m }); if (!l[1](f)) return; hit.add(i); const t = l[2](f); n++; assert.ok(!/undefined|NaN|null|\s\s|a a |an an /.test(t) && t.length < 150 && /^[A-Z$0-9]/.test(t) && !/\u2014/.test(t), t); });
  assert.equal(hit.size, LINES.length, `every line can be true some time: ${LINES.map((_, i) => i).filter((i) => !hit.has(i))}`); assert.ok(LINES.length >= 45 && n > 500, `${LINES.length} lines`);
});
test("awards: for something that happened, never for a tie, two at the most, not the same one all night; and the fourth number is whatever they did most of", () => {
  const given = new Map<string, number>(); assert.deepEqual(roundAwards([facts({}), facts({}, { slot: 1 })], given), []);
  assert.deepEqual(roundAwards([facts({ searches: 9 }), facts({ searches: 9 }, { slot: 1 })], given), []); const all = [facts({ searches: 9, floor: 20 }), facts({ arrests: 3 }, { slot: 1, name: "Bob" })];
  const a = roundAwards(all, given); assert.equal(a.length, 2); assert.equal(new Set(a.map((x) => x.slot)).size, 2); for (let i = 0; i < 6; i++) roundAwards(all, given); assert.ok([...given.values()].every((v) => v <= 2)); assert.deepEqual(extraFor(facts({ arrests: 3 })), ["Arrests", "3"]);
});
test("the whole thing, through the host: everybody is told the same, the numbers are the host's, nobody can do anything, and somebody who left is not on", { skip }, () => {
  const old = { ...CLOCK }; try {
    let t = 0; const host = new HostSession({ seed: 5, match: { rounds: 3, start: 0, day: 20, night: 6 } }), join = (name: string) => { const [a, b] = memoryPair(); host.accept(b); return new ClientSession(a, yardArena(), { name }, () => t); };
    const A = join("Ann"), B = join("Bob"), C = join("Cat"), all = [A, B, C], step = (n: number) => { for (let i = 0; i < n; i++) { t += 1000 / 60; host.tick(); for (const c of all) c.input({ mx: 0, mz: 1, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }); } };
    step(30); const sim = host.sim; 
    const p = sim.players.get(A.slot)!, it = sim.items.find((i) => i.state === ItemState.World && isBig(i.kind) && LOOT[i.kind].cash > 0 && i.slot)!; it.state = ItemState.Held; it.owner = p.slot; it.rest = false; p.held = it.id; const f = YARD.forts[p.slot]; p.move.x = f.x; p.move.z = f.z; for (let i = 0; i < 60 * 13; i++) { p.move.x = f.x; p.move.z = f.z; step(1); } assert.equal(p.bank.length, 1);
    while (sim.phase !== "prep") step(1); step(4); assert.equal(CLOCK.prep, showSecs(3), "as long as there are bandits to talk about"); const b = sim.show!; assert.ok(b && b.reports.length === 3); for (const c of all) assert.deepEqual(c.tnn, JSON.parse(JSON.stringify(b)), "the same show on every screen");
    const mine = b.reports.find((r) => r.slot === p.slot)!; assert.equal(mine.banked, 1); assert.equal(mine.best, it.kind); assert.equal(mine.level, 1); assert.equal(b.reports[2].slot, p.slot, "the one to beat goes last");
    // (frozen, and deaf to everything... except that whoever's fort is on the screen may run about inside their own fence: RB43)
    const own = () => [...sim.players.values()].map((q) => [q.cash, q.bank.length, q.spent, q.pockets.length, q.held]), was = own(), at = new Map([...sim.players.values()].map((q) => [q.slot, [q.move.x, q.move.z]])), danced = new Set<number>();
    for (let k = 0; k < 60 * 26; k++) { if (k % 30 === 0) for (const c of all) for (const act of ["punch", "grab", "throw", "sell", "buy", "fortUp", "search", "lift", "safe", "snare", "salvage", "gate"]) c.act(act as never, p.bank[0].id); const on = starOf(b, sim.tick + 1); t += 1000 / 60; host.tick(); for (const c of all) c.input({ mx: Math.sin(k / 40), mz: Math.cos(k / 40), yaw: k / 90, pitch: 0, sprint: true, jump: k % 70 < 3, crouch: k % 200 > 160, dodge: k % 130 === 0 });
      for (const q of sim.players.values()) { const w = at.get(q.slot)!, d = Math.hypot(q.move.x - w[0], q.move.z - w[1]); if (d > 0.02 && on === q.slot) danced.add(q.slot); const home = sim.arena.spawns[q.slot]; if (on !== q.slot) assert.ok(d < 0.6 || Math.hypot(q.move.x - home.x, q.move.z - home.z) < 0.05, `player ${q.slot} moved ${d.toFixed(2)} m out of turn`); at.set(q.slot, [q.move.x, q.move.z]); assert.ok(inPlot(YARD.forts[q.slot], q.move.x, q.move.z, 0.3), "out of their own plot"); } }
    assert.equal(danced.size, 3, "everybody had a go"); assert.deepEqual(own(), was); assert.deepEqual(sim.check(), []); for (const c of all) { const q = sim.players.get(c.slot)!; assert.ok(Math.hypot(c.me.x - q.move.x, c.me.z - q.move.z) < 0.7, "and each screen agrees where they ended up"); }
    while ((sim.phase as string) !== "day") step(1); assert.equal(sim.show, null); { const z = p.move.z; step(40); assert.ok(Math.abs(p.move.z - z) > 0.5, "and off they go"); }
    host.sim.setConnected(C.slot, false); while (sim.phase !== "prep") step(1); assert.equal(sim.show!.reports.length, 2, "nobody reads the news about somebody who has left"); assert.ok(sim.show!.per <= SHOW.cap); assert.ok(SHOW.open + sim.show!.per * 2 + SHOW.close <= sim.show!.secs); assert.equal(sim.show!.reports.find((r) => r.slot === p.slot)!.banked, 0, "this round's numbers, not the match's");
    while ((sim.phase as string) !== "over") step(1); assert.ok(sim.over, "after the last night: the results, not the news");
  } finally { Object.assign(CLOCK, old, PLAIN); }
});
test("the camera goes round every fort without passing through anything, and always has the fort in front of it", { skip }, async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/ui/show.ts", import.meta.url), "utf8"); assert.match(src, /export function sweepFor/); // (the function itself is run in the page's own test: it lives with the page's styles)
  const arena = yardArena(); for (const f of YARD.forts) { const fr = fortFrame(f); let clear = 0; for (const off of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) { let ok = true; for (let i = 0; i <= 8; i++) { const a = fr.yaw + off - 0.36 + i * 0.09, r = 11.5; if (sightBlocked(arena, f.x + Math.sin(a) * r, 9, f.z + Math.cos(a) * r, f.x + Math.sin(a) * 8, 3, f.z + Math.cos(a) * 8)) ok = false; } if (ok) clear++; } assert.ok(clear > 0, `the fort at ${f.x}, ${f.z} can be filmed`); }
});
test("somebody's connection drops while they haul a piano, and again in the middle of the news: the piano stays in the street, they come back to the same show, and nothing is doubled", { skip }, () => {
  const old = { ...CLOCK }; try { let t = 0; const host = new HostSession({ seed: 9, match: { rounds: 3, start: 0, day: 12, night: 5 } }), arena = yardArena(), links: ReturnType<typeof memoryPair>[] = [];
    const join = (name: string, token?: string) => { const l = memoryPair(); links.push(l); host.accept(l[1]); return new ClientSession(l[0], arena, { name, token }, () => t); }; const A = join("Ann"), B = join("Bob"), step = (n: number) => { for (let i = 0; i < n; i++) { t += 1000 / 60; host.tick(); } }; step(30); const sim = host.sim, b = sim.players.get(B.slot)!;
    const it = sim.items.find((i) => i.state === ItemState.World && LOOT[i.kind].carry === "drag" && LOOT[i.kind].cash > 0)!; it.state = ItemState.Held; it.owner = b.slot; it.rest = false; b.held = it.id; b.move.x = 0; b.move.z = -19; step(20); assert.ok(b.haul, "hauling it");
    links[1][0].close(); step(30); assert.equal(b.connected, false); assert.equal(b.held, 0); assert.equal(it.state, ItemState.World); assert.ok(Math.hypot(it.x, it.z + 19) < 5, "left where they were"); assert.deepEqual(sim.check(), []);
    while (sim.phase !== "prep") step(1); step(60); assert.equal(sim.show!.reports.length, 1); const B2 = join("Bob", B.token); step(30); assert.equal(B2.slot, B.slot); assert.deepEqual(B2.tnn, JSON.parse(JSON.stringify(sim.show)), "back in the middle of the same show"); links[2][0].close(); step(10); assert.deepEqual(sim.check(), []);
    while ((sim.phase as string) !== "day") step(1); assert.equal(sim.players.size, 2, "their seat is kept"); void A;
    // (and a rematch starts with nothing of the old one in it)
    host.rematch(); step(5); assert.equal(host.sim.show, null); assert.ok(host.sim.searched.every((x) => !x)); assert.ok([...host.sim.players.values()].every((p) => p.cash === 0 && !p.bank.length && !p.owned && p.round.banked === 0)); while (host.sim.phase !== "prep") step(1); assert.equal(host.sim.show!.round, 1);
  } finally { Object.assign(CLOCK, old, PLAIN); } });
