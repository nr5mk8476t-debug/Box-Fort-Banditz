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

test("two rounds of four rivals: everybody steals, banks, sells and builds; there are raids; the books balance to the end; and nobody is faster than a player can be", { skip }, () => clocked({ day: 140, night: 80, prep: 20, start: 2, rounds: 2 }, () => { let raids = 0; for (const seed of [11, 12, 13, 14, 15, 16]) { if (raids) break; CLOCK.end = CLOCK.sudden = 0; /* (whether anybody raids is a matter of chance: everything else must hold in every match) */
  const sim = new Sim(seed), crew = new Crew(sim, 4); [...sim.players.values()].forEach((p) => { p.picks = 1; }); /* (RB37: a lockpick each: two rounds are too short to earn one) */ const n: Record<string, number> = {}, by = new Map<number, Set<string>>(); let fastest = 0, bell = 0; assert.equal(crew.rivals.length, 4);
  while (!sim.over) { crew.step(); const was = [...sim.players.values()].map((p) => [p.move.x, p.move.z, p.jailT, p.move.knockT, p.move.stumbleT]); sim.step(); const e: SimEvent[] = sim.drainEvents(); crew.hear(e);
    if (e.some((x) => x.t === "phase")) bell = sim.tick; for (const x of e) { n[x.t] = (n[x.t] ?? 0) + 1; if ("by" in x && typeof x.by === "number" && x.by >= 0) { const s = by.get(x.by) ?? new Set(); s.add(x.t); by.set(x.by, s); } }
    [...sim.players.values()].forEach((p, i) => { if (was[i][2] === 0 && p.jailT === 0 && was[i][3] === 0 && p.move.knockT === 0 && was[i][4] === 0 && p.move.grounded && sim.tick > bell + 2) { /* (at the bell the match stands people on their own mat) */ const v = Math.hypot(p.move.x - was[i][0], p.move.z - was[i][1]) * 60; if (v < 40) fastest = Math.max(fastest, v); } }); // (a jump of metres is the match putting them back at their forts at the bell)
    if (sim.tick % 600 === 0) assert.deepEqual(sim.check(), [], `at ${sim.tick}`); }
  assert.deepEqual(sim.check(), []); for (const r of crew.rivals) { const did = by.get(r.slot)!; assert.ok(did.has("grab") && did.has("bank"), `${r.person.name} took something home`); assert.ok(did.has("trade") || did.has("sold") || did.has("salvage"), `${r.person.name} sold or scrapped something`); /* (RB39.2: "trade" is both, over STEVE's counter; this map has no STEVE and calls scrapping "salvage". One short match in twelve, somebody is robbed down to that) */ }
  assert.ok(sim.fortLv.reduce((a, b) => a + b, 0) >= 6, `forts ${sim.fortLv}`) /* (RB38.2: two of the four have built by then. A level wants a drill, or a prize, brought home whole) */; raids += n.lift ?? 0; assert.ok(crew.rivals.reduce((k, r) => k + r.deeds.stuck, 0) <= 2, "they find their way");
  assert.ok(fastest < PLAYER.sprintSpeed * 1.35, `nobody cheats: ${fastest.toFixed(1)} m/s`);
  } assert.ok(raids > 0, "somebody had a go at a rival's shelf");
}));

test("in a solo match they sit down after you; they leave the lobby's clock alone; a rematch starts them afresh; and a real bandit always gets the seat", { skip }, () => clocked({}, () => {
  let t = 0; const arena = yardArena(), host = new HostSession({ seed: 5, match: { rounds: 2, start: 1, day: 60, night: 40, prep: 10 } }); host.rivals = { n: 3, skill: "usual" };
  const join = (name: string) => { const [a, b] = memoryPair(); host.accept(b); return new ClientSession(a, arena, { name }, () => t); }, tick = (n: number) => { for (let i = 0; i < n; i++) { t += 1000 / 60; host.tick(); } };
  tick(5); assert.equal(host.sim.players.size, 0, "nobody sits down in an empty room"); const me = join("Blake"); tick(60);
  assert.equal(me.slot, 0); assert.deepEqual(me.roster.map((r) => r.name), ["Blake", ...PEOPLE.slice(0, 3).map((p) => p.name)]); assert.ok(me.roster.every((r) => r.connected));
  const home = host.crew!.rivals.map((r) => { const m = host.sim.players.get(r.slot)!.move; return [m.x, m.z]; }); tick(400); assert.ok(host.crew!.rivals.every((r, i) => { const m = host.sim.players.get(r.slot)!.move; return Math.hypot(m.x - home[i][0], m.z - home[i][1]) > 5; }), "off they go");
  const friend = join("Tyson"); tick(30); assert.equal(friend.slot, 3); assert.equal(host.crew!.rivals.length, 2); assert.equal(host.sim.players.size, 4); assert.equal(host.sim.cops!.guests.filter((g) => !host.sim.staff.list.includes(g as never)).length, 2); /* (RB43: shop staff ask the police for their way round the streets too) */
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
  const t = scene(who); t.sim.setFort(0, 5); t.p.cash = WEALTH.cash - worth("power_drill", 5); /* (RB43: exactly the drill short. It was a flat $40, and a drill only fetches $27: they won, when they did, by nicking something else on the way) */ t.bank("power_drill"); t.run(60, () => !!t.sim.over); assert.equal(t.sim.over?.how, "rich", PEOPLE[who].name); assert.equal(t.p.gear, 0); assert.ok(!t.ev.some((e) => e.t === "buy" || e.t === "fitted"));
} }));
test("a sale that only wins because of the fort's bonus: it knows, because it asks the counter's own sum", { skip }, () => clocked({}, () => {
  const lone = LOOT[kindOf("copper_boiler")].cash, real = worth("copper_boiler", 5); assert.ok(real > lone); const t = scene(); t.sim.setFort(0, 5); t.p.cash = WEALTH.cash - real; t.bank("copper_boiler"); t.run(60, () => !!t.sim.over); assert.equal(t.sim.over?.how, "rich");
}));
test("the next fort can be built now: that before a bag, and a bag never out of the money for the fort", { skip }, () => clocked({}, () => {
  const t = scene(); t.sim.setFort(0, 2); t.p.cash = FORT.cost[2] + 5; t.bank("power_drill"); for (const m of Object.keys(t.p.mats)) t.p.mats[m as never] = 20 as never; t.run(40, () => t.ev.some((e) => e.t === "fort" || e.t === "buy")); assert.equal(t.ev.find((e) => e.t === "fort" || e.t === "buy")?.t, "fort");
  const u = scene(); u.sim.setFort(0, 4); u.p.cash = FORT.cost[4] - 20; for (const m of Object.keys(u.p.mats)) u.p.mats[m as never] = 20 as never; u.run(8); assert.ok(u.p.cash >= FORT.cost[4] - 20, "twenty dollars short of a fort is no time for shopping"); assert.ok(FORT.cost[4] > GEAR[0].price);
}));
test("a dear thing banked goes in the safe, with empty hands and before anything else; a dearer one takes a cheaper one's place; the careless leave the cheap things out", { skip }, () => clocked({}, () => {
  const t = scene(1, { day: 4, night: 170 }), [x, z] = fortFrame(YARD.forts[0]).at(1, 5.4); t.run(5.2); t.p.move.x = x; t.p.move.z = z; t.r.job = { k: "wait", until: 0 }; t.p.bank = []; t.bank("claw_hammer", "table_saw", "power_drill", "cement_mixer"); t.run(4); const safe = () => t.p.bank.filter((r) => r.safe).map((r) => LOOT[r.kind].id).sort(); assert.deepEqual(safe(), ["cement_mixer", "table_saw"]); assert.equal(SAFE[1], 2);
  const v = scene(0, { day: 4, night: 170 }); v.run(5.2); v.p.move.x = x; v.p.move.z = z; v.r.job = { k: "wait", until: 0 }; v.p.bank = []; v.bank("claw_hammer"); v.run(3); assert.equal(v.p.bank.filter((r) => r.safe).length, 0);
  const n = scene(3, { day: 4, night: 170 }); n.run(5.2); n.p.move.x = x; n.p.move.z = z; n.r.job = { k: "wait", until: 0 }; n.p.bank = []; n.bank("garden_hose"); n.run(3); assert.equal(n.p.bank.filter((r) => r.safe).length, 1);
}));
test("no time for another trip: it stays in, and nothing is lost at the bell", { skip }, () => clocked({}, () => {
  const t = scene(1, { day: 20, night: 15, prep: 20 }); t.run(34); const f = YARD.forts[0]; assert.ok(Math.hypot(t.p.move.x - f.x, t.p.move.z - f.z) < 30, "not halfway across town"); t.run(4); assert.ok(t.ev.filter((e) => e.t === "phase").every((e) => !(e as { lost?: number[] }).lost?.[0]));
}));
test("a level 6 fort sells at home, at night, with Penny's till shut", { skip }, () => clocked({}, () => {
  const t = scene(1, { day: 3, night: 170 }); t.sim.setFort(0, 6); t.p.cash = WEALTH.cash - 400; t.run(5); assert.equal(t.sim.phase, "night"); t.r.job = { k: "wait", until: 0 }; t.bank("tool_set", "gold_tape"); t.run(30, () => !!t.sim.over); assert.equal(t.sim.over?.how, "rich");
}));
test("robbed while it's about: it goes after the thief, and has its things back off the ground", { skip }, () => clocked({}, () => { for (const seed of [9, 10, 11, 12]) { /* (RB36: in 9 and 11 it was working out the way to a shop at the time, and used to go there instead) */
  const t = scene(2, { day: 4, night: 170 }, seed), thief = t.sim.addPlayer("Thief")!, f = YARD.forts[0], fr = fortFrame(f); const [x, z] = fr.at(1, 5.4); t.run(5.2); t.p.move.x = x; t.p.move.z = z; t.r.job = { k: "wait", until: 0 }; t.p.bank = []; t.bank("gold_tape");
  // (the thief has it: as the match itself would leave things after five seconds at the shelf)
  const it = t.sim.items.find((i) => i.loan && i.state === ItemState.Gone)!; t.p.bank = []; it.kind = kindOf("tool_set"); it.state = ItemState.Held; it.owner = thief.slot; it.serial = 424242; thief.held = it.id; thief.move.x = x + 4; thief.move.z = z + 2;
  const e = { t: "raid", by: thief.slot, from: 0, kind: it.kind, left: 2 } as SimEvent; t.crew.hear([e]); t.run(1); assert.equal(t.r.job.k, "chase"); for (let i = 0; i < 25 && !t.p.held; i++) t.run(1); assert.ok(t.p.held === it.id || t.p.bank.some((r) => r.kind === it.kind) || t.p.pockets.includes(it.id), `it has it back (${seed})`);
} }));
test("four of them are four different people", { skip }, () => { assert.equal(new Set(PEOPLE.map((p) => [p.raid, p.greed, p.build, p.enough, p.safe].join())).size, 4); assert.ok(PEOPLE[1].greed > PEOPLE[3].greed && PEOPLE[0].raid > PEOPLE[2].raid && PEOPLE[2].build > PEOPLE[1].build && PEOPLE[3].early > PEOPLE[1].early); });

test("RB35.1, WHOSE FORT: handed out in the order given, everybody moves round one for a rematch, rivals fill what's left, and nobody ever shares or goes without", { skip }, () => clocked({}, () => {
  let t = 0; const host = new HostSession({ seed: 5, order: [2, 0, 3, 1], match: { rounds: 2, start: 1, day: 60, night: 40, prep: 10 } }); host.rivals = { n: 3, skill: "usual" }; const links: ReturnType<typeof memoryPair>[] = [];
  const join = (name: string) => { const l = memoryPair(); links.push(l); host.accept(l[1]); return new ClientSession(l[0], yardArena(), { name }, () => t); }, tick = (n: number) => { for (let i = 0; i < n; i++) { t += 1000 / 60; host.tick(); } };
  const a = join("Blake"); tick(30); assert.equal(a.slot, 2); assert.deepEqual([...host.sim.players.keys()].sort(), [0, 1, 2, 3]); const b = join("Tyson"); tick(30); assert.equal(host.crew!.rivals.length, 2); assert.ok(b.slot !== 2 && b.slot >= 0); assert.equal(new Set(a.roster.map((r) => r.slot)).size, 4); const was = b.slot;
  host.rematch(); const a2 = new ClientSession(links[0][0], yardArena(), { name: "Blake", token: a.token }, () => t), b2 = new ClientSession(links[1][0], yardArena(), { name: "Tyson", token: b.token }, () => t); tick(60); assert.equal(a2.slot, 3); assert.equal(b2.slot, (was + 1) % 4); assert.equal(host.sim.players.size, 4); assert.equal(host.sim.players.get(3)!.name, "Blake"); assert.ok(a2.roster.every((r) => r.connected)); assert.deepEqual(host.sim.check(), []);
}));

/* RB36: they throw things, and some of them buy a chicken */
import { GEAR as GOODS, TRICKS } from "../src/sim/gear.ts"; import { PEOPLE as WHO } from "../src/sim/rival.ts";
test("after somebody who hit them, with rubbish in their pockets: they wind up first, throw it, and hit about as often as they should; good loot stays where it is", { skip }, () => clocked({}, () => {
  let threw = 0, hits = 0, soonest = 1e9; for (let k = 0; k < 6; k++) { const t = scene(2, { day: 170 }, 20 + k), q = t.sim.addPlayer("Blake")!, me = t.p; t.run(1.1); assert.equal(me.pockets.length, 0); const give = (id: string) => { const it = t.sim.items.find((i) => i.kind === kindOf(id) && i.state === ItemState.World) ?? t.sim.items.find((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket")!; it.kind = kindOf(id); it.state = ItemState.Pocket; it.owner = me.slot; it.rest = false; me.pockets.push(it.id); me.invRev++; };
    give(k === 5 ? "gold_tape" : "claw_hammer"); const cheap = LOOT[kindOf(k === 5 ? "gold_tape" : "claw_hammer")].cash <= 35; assert.equal(cheap, k !== 5);
    me.move.x = -3.5; me.move.z = 16; q.move.x = 3.5; q.move.z = 16; q.move.immuneT = 0; const t0 = t.sim.tick; t.r.job = { k: "chase", who: q.slot, until: t.sim.tick + 240 }; let at = 0; t.run(3, () => { if (!at && t.ev.some((e) => e.t === "throw" && e.by === me.slot)) at = t.sim.tick; return t.ev.some((e) => e.t === "hit" && e.p === q.slot); });
    if (k === 5) { assert.equal(at, 0, "nobody throws gold"); continue; } if (at) { threw++; soonest = Math.min(soonest, at - t0); } if (t.ev.some((e) => e.t === "hit" && e.p === q.slot && e.by === me.slot)) hits++; assert.deepEqual(t.sim.check(), []); }
  assert.ok(threw >= 4, `threw ${threw} of 5`); assert.ok(soonest >= 40, `wound up for ${soonest} ticks`); assert.ok(hits >= 3, `a sharp one hits somebody standing still: ${hits} of ${threw}`);
}));
test("the chicken: bought down the alley like anybody's, kept in the hand while shopping, used on whoever has it coming, and nobody walks home for ever because of it", { skip }, () => clocked({}, () => {
  const n = GOODS.length + 1 + TRICKS.findIndex((x) => x.id === "chicken"), t = scene(0, { day: 170 }, 11) /* (seed 9 now walks it under RIVET's forklift) */, q = t.sim.addPlayer("Blake")!; t.run(2); t.p.cash = 60; t.r.job = { k: "chicken" }; t.run(60, () => t.p.held > 0); assert.ok(t.p.held > 0, "it got one"); assert.equal(t.p.cash, 60 - TRICKS.find((x) => x.id === "chicken")!.price); void n;
  t.r.job = { k: "home" }; t.run(3); assert.notEqual(t.r.job.k, "home", "a chicken isn't loot"); const got = t.p.pockets.length + t.p.bank.length; t.run(70, () => t.p.pockets.length + t.p.bank.length > got); assert.ok(t.p.pockets.length + t.p.bank.length > got, "it goes on stealing with it in its hand"); assert.ok(t.p.held > 0);
  q.move.x = t.p.move.x + 2; q.move.z = t.p.move.z; t.r.job = { k: "chase", who: q.slot, until: t.sim.tick + 600 }; t.run(10, () => t.ev.some((e) => e.t === "use")); assert.ok(t.ev.some((e) => e.t === "use" && e.by === t.p.slot)); assert.equal(t.r.deeds.wallops, 1); assert.deepEqual(t.sim.check().filter((x) => !/ledger/.test(x)), [], "(the sixty dollars were the test's own)"); void WHO;
}));

/* RB37: a wind-up belongs to one throw at one person */
test("a wind-up never outlives what interrupted it: a fall, a stagger, a lost job, somebody else, another thing; and one good wallop ends a chase", { skip }, () => clocked({}, () => {
  const t = scene(2), r = t.r as unknown as { windAt: number; windOn: number; windIt: number; throwAt: number; job: unknown; drop(): void; lob(sim: Sim, p: unknown, q: unknown, d: number): void; calm: number }, me = t.p, q = t.sim.addPlayer("One")!, q2 = t.sim.addPlayer("Two")!, junk = t.sim.items.filter((i) => i.state === 0 && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].cash > 0 && LOOT[i.kind].cash <= 20).slice(0, 2);
  junk.forEach((i) => { i.state = 3 as never; i.owner = me.slot; i.rest = false; }); me.pockets = [junk[0].id]; me.move.x = -3; me.move.z = 16; q.move.x = 3; q.move.z = 16; q2.move.x = 3; q2.move.z = 18; const wind = (at: unknown) => { r.throwAt = 0; me.throwCd = 0; r.lob(t.sim, me, at, 6); return r.windAt; };
  const again = (how: string, spoil: () => void) => { r.windAt = 0; const first = wind(q); assert.ok(first > t.sim.tick, how); spoil(); assert.ok(r.windAt === 0 || r.windAt > first || r.windOn !== q.slot, `${how}: still wound up`); };
  again("dropped the job", () => r.drop()); again("somebody else", () => { t.sim.tick += 30; wind(q2); }); again("another thing on top", () => { t.sim.tick += 30; me.pockets.push(junk[1].id); wind(q); }); again("they fell over", () => { q.move.knockT = 1; wind(q); q.move.knockT = 0; });
  for (const [how, set] of [["floored", () => { me.move.knockT = 0.5; }], ["staggered", () => { me.move.stumbleT = 0.3; }], ["in the cell", () => { me.jailT = 60; }]] as const) { r.windAt = 0; wind(q); set(); t.r.step(t.sim); assert.equal(r.windAt, 0, how); me.move.knockT = me.move.stumbleT = 0; me.jailT = 0; }
  t.r.job = { k: "chase", who: q.slot, until: t.sim.tick + 900 } as never; t.r.hear(t.sim, { t: "punch", by: me.slot, hit: q.slot, ko: true, blocked: false, item: 0 } as never); assert.notEqual((t.r.job as { k: string }).k, "chase"); t.r.hear(t.sim, { t: "punch", by: q.slot, hit: me.slot, ko: false, blocked: false, item: 0 } as never); assert.equal((t.r as unknown as { grudge: number }).grudge, -1, "that was settled a moment ago");
}));
