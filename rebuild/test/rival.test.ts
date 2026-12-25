// RB34: RIVAL BANDITS. City only: they play by the match's own rules, a whole match of them adds up, and the seat is yours if you want it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ItemState, Sim, type SimEvent } from "../src/sim/sim.ts";
import { MAP, YARD } from "../src/sim/scene.ts";
import { CLOCK } from "../src/sim/clock.ts";
import { Crew, PEOPLE } from "../src/sim/rival.ts";
import { HostSession } from "../src/net/host.ts";
import { ClientSession } from "../src/net/client.ts";
import { memoryPair } from "../src/net/transport.ts";
import { yardArena } from "../src/sim/scene.ts";
import { PLAYER } from "../../shared/src/constants.ts";

const skip = MAP !== "city", PLAIN = { ...CLOCK };
function clocked<T>(c: Partial<typeof CLOCK>, fn: () => T): T { Object.assign(CLOCK, PLAIN, { end: 0, sudden: 0 }, c); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }

test("two rounds of four rivals: everybody steals, banks, sells and builds; there are raids; the books balance to the end; and nobody is faster than a player can be", { skip }, () => clocked({ day: 120, night: 80, prep: 20, start: 2, rounds: 2 }, () => {
  const sim = new Sim(11), crew = new Crew(sim, 4), n: Record<string, number> = {}, by = new Map<number, Set<string>>(); let fastest = 0; assert.equal(crew.rivals.length, 4);
  while (!sim.over) { crew.step(); const was = [...sim.players.values()].map((p) => [p.move.x, p.move.z, p.jailT, p.move.knockT, p.move.stumbleT]); sim.step(); const e: SimEvent[] = sim.drainEvents(); crew.hear(e);
    for (const x of e) { n[x.t] = (n[x.t] ?? 0) + 1; if ("by" in x && typeof x.by === "number" && x.by >= 0) { const s = by.get(x.by) ?? new Set(); s.add(x.t); by.set(x.by, s); } }
    [...sim.players.values()].forEach((p, i) => { if (was[i][2] === 0 && p.jailT === 0 && was[i][3] === 0 && p.move.knockT === 0 && was[i][4] === 0 && p.move.grounded) { const v = Math.hypot(p.move.x - was[i][0], p.move.z - was[i][1]) * 60; if (v < 40) fastest = Math.max(fastest, v); } }); // (a jump of metres is the match putting them back at their forts at the bell)
    if (sim.tick % 600 === 0) assert.deepEqual(sim.check(), [], `at ${sim.tick}`); }
  assert.deepEqual(sim.check(), []); for (const r of crew.rivals) { const did = by.get(r.slot)!; assert.ok(did.has("grab") && did.has("bank"), `${r.person.name} took something home`); assert.ok(did.has("trade") || did.has("sold"), `${r.person.name} sold something`); }
  assert.ok(sim.fortLv.reduce((a, b) => a + b, 0) >= 7, `forts ${sim.fortLv}`); assert.ok((n.lift ?? 0) > 0, "somebody had a go at a rival's shelf"); assert.ok(crew.rivals.reduce((k, r) => k + r.deeds.stuck, 0) <= 2, "they find their way");
  assert.ok(fastest < PLAYER.sprintSpeed * 1.35, `nobody cheats: ${fastest.toFixed(1)} m/s`);
}));

test("in a solo match they sit down after you; they leave the lobby's clock alone; a rematch starts them afresh; and a real bandit always gets the seat", { skip }, () => clocked({}, () => {
  let t = 0; const arena = yardArena(), host = new HostSession({ seed: 5, match: { rounds: 2, start: 1, day: 60, night: 40, prep: 10 } }); host.rivals = { n: 3, skill: "usual" };
  const join = (name: string) => { const [a, b] = memoryPair(); host.accept(b); return new ClientSession(a, arena, { name }, () => t); }, tick = (n: number) => { for (let i = 0; i < n; i++) { t += 1000 / 60; host.tick(); } };
  tick(5); assert.equal(host.sim.players.size, 0, "nobody sits down in an empty room"); const me = join("Blake"); tick(60);
  assert.equal(me.slot, 0); assert.deepEqual(me.roster.map((r) => r.name), ["Blake", ...PEOPLE.slice(0, 3).map((p) => p.name)]); assert.ok(me.roster.every((r) => r.connected));
  const home = host.crew!.rivals.map((r) => { const m = host.sim.players.get(r.slot)!.move; return [m.x, m.z]; }); tick(400); assert.ok(host.crew!.rivals.every((r, i) => { const m = host.sim.players.get(r.slot)!.move; return Math.hypot(m.x - home[i][0], m.z - home[i][1]) > 5; }), "off they go");
  const friend = join("Tyson"); tick(30); assert.equal(friend.slot, 3); assert.equal(host.crew!.rivals.length, 2); assert.equal(host.sim.players.size, 4); assert.equal(host.sim.cops!.guests.length, 2);
  host.rematch(); let again = 0; me.onRematch = () => { again++; }; tick(30); assert.equal(host.crew!.rivals.length, 2, "two seats were left"); assert.equal(host.sim.players.size, 4); assert.deepEqual(host.sim.check(), []); void again; void YARD;
}));

/* RB35.1 (Blake's review, part 6): money sense. One rival in a situation, and what it does about it */
import { kindOf, LOOT } from "../src/sim/loot.ts"; import { payout, WEALTH } from "../src/sim/wealth.ts"; import { FORT } from "../src/sim/tune.ts"; import { GEAR } from "../src/sim/gear.ts"; import { SAFE } from "../src/sim/raid.ts"; import { fortFrame } from "../src/sim/forts.ts";
function scene(who = 1, clock: Partial<typeof CLOCK> = {}, seed = 9) {
  Object.assign(CLOCK, { day: 180, night: 90, prep: 60, start: 1, rounds: 6 }, clock);
  const sim = new Sim(seed), crew = new Crew(sim, 1, "sharp", [PEOPLE[who]]), r = crew.rivals[0], p = sim.players.get(r.slot)!, ev: SimEvent[] = []; let rec = 90000;
  const run = (s: number, until?: () => boolean) => { for (let i = 0; i < s * 60 && !(until?.()); i++) { crew.step(); sim.step(); const e = sim.drainEvents(); crew.hear(e); ev.push(...e); } };
  const bank = (...ids: string[]) => { for (const id of ids) p.bank.push({ id: rec++, kind: kindOf(id), serial: rec }); p.invRev++; sim.stashRev++; };
  return { sim, crew, r, p, ev, run, bank, home: () => sim.home(p) };
}
const worth = (id: string, lv: number) => payout([LOOT[kindOf(id)].cash], lv, [LOOT[kindOf(id)].rarity]).total;
test("one sale from winning, with money for a backpack in hand: it sells, wins, and buys nothing", { skip }, () => clocked({}, () => { for (const who of [0, 1, 2, 3]) {
  const t = scene(who); t.sim.setFort(0, 5); t.p.cash = WEALTH.cash - 40; t.bank("power_drill"); t.run(60, () => !!t.sim.over); assert.equal(t.sim.over?.how, "rich", PEOPLE[who].name); assert.equal(t.p.gear, 0); assert.ok(!t.ev.some((e) => e.t === "buy" || e.t === "fitted"));
} }));
test("a sale that only wins because of the fort's bonus: it knows, because it asks the counter's own sum", { skip }, () => clocked({}, () => {
  const lone = LOOT[kindOf("claw_hammer")].cash, real = worth("claw_hammer", 5); assert.ok(real > lone); const t = scene(); t.sim.setFort(0, 5); t.p.cash = WEALTH.cash - real; t.bank("claw_hammer"); t.run(60, () => !!t.sim.over); assert.equal(t.sim.over?.how, "rich");
}));
test("the next fort can be built now: that before a bag, and a bag never out of the money for the fort", { skip }, () => clocked({}, () => {
  const t = scene(); t.sim.setFort(0, 2); t.p.cash = FORT.cost[2] + 5; for (const m of Object.keys(t.p.mats)) t.p.mats[m as never] = 20 as never; t.run(40, () => t.ev.some((e) => e.t === "fort" || e.t === "buy")); assert.equal(t.ev.find((e) => e.t === "fort" || e.t === "buy")?.t, "fort");
  const u = scene(); u.sim.setFort(0, 4); u.p.cash = FORT.cost[4] - 20; for (const m of Object.keys(u.p.mats)) u.p.mats[m as never] = 20 as never; u.run(8); assert.ok(u.p.cash >= FORT.cost[4] - 20, "twenty dollars short of a fort is no time for shopping"); assert.ok(FORT.cost[4] > GEAR[0].price);
}));
test("a dear thing banked goes in the safe, with empty hands and before anything else; a dearer one takes a cheaper one's place; the careless leave the cheap things out", { skip }, () => clocked({}, () => {
  const t = scene(1, { day: 4, night: 170 }), [x, z] = fortFrame(YARD.forts[0]).at(1, 5.4); t.run(5.2); t.p.move.x = x; t.p.move.z = z; t.r.job = { k: "wait", until: 0 }; t.p.bank = []; t.bank("claw_hammer", "gold_tape", "power_drill", "tool_set"); t.run(4); const safe = () => t.p.bank.filter((r) => r.safe).map((r) => LOOT[r.kind].id).sort(); assert.deepEqual(safe(), ["gold_tape", "tool_set"]); assert.equal(SAFE[1], 2);
  const v = scene(0, { day: 4, night: 170 }); v.run(5.2); v.p.move.x = x; v.p.move.z = z; v.r.job = { k: "wait", until: 0 }; v.p.bank = []; v.bank("claw_hammer"); v.run(3); assert.equal(v.p.bank.filter((r) => r.safe).length, 0);
  const n = scene(3, { day: 4, night: 170 }); n.run(5.2); n.p.move.x = x; n.p.move.z = z; n.r.job = { k: "wait", until: 0 }; n.p.bank = []; n.bank("garden_hose"); n.run(3); assert.equal(n.p.bank.filter((r) => r.safe).length, 1);
}));
test("no time for another trip: it stays in, and nothing is lost at the bell", { skip }, () => clocked({}, () => {
  const t = scene(1, { day: 20, night: 15, prep: 20 }); t.run(34); const f = YARD.forts[0]; assert.ok(Math.hypot(t.p.move.x - f.x, t.p.move.z - f.z) < 30, "not halfway across town"); t.run(4); assert.ok(t.ev.filter((e) => e.t === "phase").every((e) => !(e as { lost?: number[] }).lost?.[0]));
}));
test("a level 6 fort sells at home, at night, with Penny's till shut", { skip }, () => clocked({}, () => {
  const t = scene(1, { day: 3, night: 170 }); t.sim.setFort(0, 6); t.p.cash = WEALTH.cash - 400; t.run(5); assert.equal(t.sim.phase, "night"); t.r.job = { k: "wait", until: 0 }; t.bank("tool_set", "gold_tape"); t.run(30, () => !!t.sim.over); assert.equal(t.sim.over?.how, "rich");
}));
test("robbed while it's about: it goes after the thief, and has its things back off the ground", { skip }, () => clocked({}, () => {
  const t = scene(2, { day: 4, night: 170 }), thief = t.sim.addPlayer("Thief")!, f = YARD.forts[0], fr = fortFrame(f); const [x, z] = fr.at(1, 5.4); t.run(5.2); t.p.move.x = x; t.p.move.z = z; t.r.job = { k: "wait", until: 0 }; t.p.bank = []; t.bank("gold_tape");
  // (the thief has it: as the match itself would leave things after five seconds at the shelf)
  const it = t.sim.items.find((i) => i.loan && i.state === ItemState.Gone)!; t.p.bank = []; it.kind = kindOf("tool_set"); it.state = ItemState.Held; it.owner = thief.slot; it.serial = 424242; thief.held = it.id; thief.move.x = x + 4; thief.move.z = z + 2;
  const e = { t: "raid", by: thief.slot, from: 0, kind: it.kind, left: 2 } as SimEvent; t.crew.hear([e]); t.run(1); assert.equal(t.r.job.k, "chase"); for (let i = 0; i < 25 && !t.p.held; i++) t.run(1); assert.ok(t.p.held === it.id || t.p.bank.some((r) => r.kind === it.kind) || t.p.pockets.includes(it.id), "it has it back");
}));
test("four of them are four different people", { skip }, () => { assert.equal(new Set(PEOPLE.map((p) => [p.raid, p.greed, p.build, p.enough, p.safe].join())).size, 4); assert.ok(PEOPLE[1].greed > PEOPLE[3].greed && PEOPLE[0].raid > PEOPLE[2].raid && PEOPLE[2].build > PEOPLE[1].build && PEOPLE[3].early > PEOPLE[1].early); });

test("RB35.1, WHOSE FORT: handed out in the order given, everybody moves round one for a rematch, rivals fill what's left, and nobody ever shares or goes without", { skip }, () => clocked({}, () => {
  let t = 0; const host = new HostSession({ seed: 5, order: [2, 0, 3, 1], match: { rounds: 2, start: 1, day: 60, night: 40, prep: 10 } }); host.rivals = { n: 3, skill: "usual" }; const links: ReturnType<typeof memoryPair>[] = [];
  const join = (name: string) => { const l = memoryPair(); links.push(l); host.accept(l[1]); return new ClientSession(l[0], yardArena(), { name }, () => t); }, tick = (n: number) => { for (let i = 0; i < n; i++) { t += 1000 / 60; host.tick(); } };
  const a = join("Blake"); tick(30); assert.equal(a.slot, 2); assert.deepEqual([...host.sim.players.keys()].sort(), [0, 1, 2, 3]); const b = join("Tyson"); tick(30); assert.equal(host.crew!.rivals.length, 2); assert.ok(b.slot !== 2 && b.slot >= 0); assert.equal(new Set(a.roster.map((r) => r.slot)).size, 4); const was = b.slot;
  host.rematch(); const a2 = new ClientSession(links[0][0], yardArena(), { name: "Blake", token: a.token }, () => t), b2 = new ClientSession(links[1][0], yardArena(), { name: "Tyson", token: b.token }, () => t); tick(60); assert.equal(a2.slot, 3); assert.equal(b2.slot, (was + 1) % 4); assert.equal(host.sim.players.size, 4); assert.equal(host.sim.players.get(3)!.name, "Blake"); assert.ok(a2.roster.every((r) => r.connected)); assert.deepEqual(host.sim.check(), []);
}));
