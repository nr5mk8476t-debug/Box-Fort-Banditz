// RB38.1 (Blake, section 8.6): TEN WAYS OF MAKING A LIVING. Matches between computer bandits: one of them only ever plays one way, the other three play as they usually do, and the odd one out sits at each fort in turn. What it earns, where the
// time goes, how far the fort gets, and how often it wins (one in four would be fair). It is played with the real rules, sent as a player's presses would be; but they are machines: see "what they can't tell you" in docs/rebuild/RB38.1-polish.md.
//   BFB_MAP=city BFB_SQUARE=1 npx tsx tools/ways-lab.ts <way 1..10> <matches> <first seed>    one JSON line a match
import { PLACED } from "../src/sim/scene.js"; import { toWorld } from "../src/sim/shops.js";
import { Sim } from "../src/sim/sim.js"; import { CLOCK } from "../src/sim/clock.js"; import { Crew, PEOPLE, type Person, type Skill } from "../src/sim/rival.js"; import { showSecs } from "../src/sim/broadcast.js"; import { LOOT } from "../src/sim/loot.js"; import { BIT } from "../src/sim/gear.js";
const plain: Person = { name: "Test Subject", raid: 0.3, guard: 0.1, security: 0.5, temper: 0.3, bag: 0.6, greed: 0.3, build: 0.3, enough: 1e9, early: 17, hot: 0.5, dirty: 0.2, safe: 90 };
export const WAYS: { name: string; who: Partial<Person>; skill?: Skill }[] = [
  { name: "street scavenger", who: { hot: 0, raid: 0, way: { only: "street" } } },
  { name: "small shops", who: { hot: 0, raid: 0, way: { only: "small" } } },
  { name: "major stores", who: { hot: 0, raid: 0, way: { only: "major" } } },
  { name: "heavy things", who: { hot: 0, raid: 0, way: { hands: "big" } } },
  { name: "pocketfuls", who: { hot: 0, raid: 0, bag: 1, way: { hands: "pocket" } } },
  { name: "fort first", who: { build: 1, greed: 0, security: 1 } },
  { name: "thief", who: { raid: 1, temper: 1, dirty: 0.8, build: 0 } },
  { name: "mixed trips", who: {} },
  { name: "beginner", who: { bag: 0, build: 0, greed: 0, enough: 60, early: 35, security: 0.2 }, skill: "easy" },
  { name: "night shift", who: { hot: 0, raid: 0.4, way: { night: true } } },
  // (RB38.2: is the bag what makes pockets pay?)
  { name: "pocketfuls no bag", who: { hot: 0, raid: 0, bag: 0, way: { hands: "pocket" } } },
  { name: "mixed with bag", who: { bag: 1 } },
  // (and somebody who takes pocketfuls and a prize like anybody, but thinks only of the money: what a mixed trip is worth against hauling alone)
  { name: "mixed for cash", who: { hot: 0, raid: 0, build: -1 } },
  // (RB39: 14 to 16, living out of the small shops of one class: what a long walk to the posh end is worth)
  ...(["low", "mid", "high"] as const).map((tier) => ({ name: `small ${tier} shops`, who: { hot: 0, raid: 0, way: { only: "small" as const, tier } } })),
];
const [w, n, seed] = [Number(process.argv[2]) - 1, Number(process.argv[3] ?? 4), Number(process.argv[4] ?? 1)], way = WAYS[w];
for (let g = 0; g < n; g++) {
  Object.assign(CLOCK, { day: 180, night: 90, prep: showSecs(4), start: 5, rounds: 6, end: 0, sudden: 0 }); const me = (seed + g) % 4, others = PEOPLE.slice(0, 3), who = [0, 1, 2, 3].map((s) => (s === me ? { ...plain, ...way.who } : others[(s + g) % 3]));
  const sim = new Sim(seed + g), crew = new Crew(sim, 4, "usual", who), T = { travel: 0, jail: 0, floor: 0, fight: 0, carry: 0, inside: 0, all: 0 }, lv: number[] = [], earned: number[] = [], mats: number[] = [], gear: string[] = [], trips: number[] = [], legends = { n: 0 }, big = { n: 0, cash: 0 }; let busy = 0, lastBank = -1e9; if (way.skill) (crew.rivals[me] as { skill: Skill }).skill = way.skill;
  if (process.env.GIVE) { const b = BIT[process.env.GIVE as keyof typeof BIT], p = sim.players.get(me)!; p.owned |= b; p.gear |= b; } // (GIVE=skates: given, not bought, from the first morning: what is it worth to somebody?)
  const got = () => sim.ledger.reduce((a, l) => a + (l.slot === me ? l.cash : 0), 0), mark = () => { lv.push(sim.fortLv[me]); earned.push(got()); const p = sim.players.get(me)!; mats.push(Object.values(p.mats).reduce((a, b) => a + b, 0) + Object.values(p.matsUsed).reduce((a, b) => a + b, 0)); };
  while (!sim.over && sim.tick < 60 * 2400) { crew.step(); sim.step(); const e = sim.drainEvents(); crew.hear(e); const p = sim.players.get(me)!, m = p.move;
    for (const x of e) { if (x.t === "punch" && x.hit >= 0 && (x.by === me || x.hit === me)) busy = sim.tick + 120; if (x.t === "phase" && x.to === "prep") mark(); if (x.t === "buy" && x.by === me) gear.push(String(x.gear)); if (x.t === "fitted" && x.slot === me) gear.push(x.what); if (x.t === "bank" && x.by === me) { const worth = x.kinds.reduce((a, k) => a + LOOT[k].cash, 0); if (sim.tick - lastBank > 60 * 12) trips.push(worth); else trips[trips.length - 1] += worth; lastBank = sim.tick; for (const k of x.kinds) { if (LOOT[k].rarity === 4 && LOOT[k].shop !== "hot") legends.n++; if (LOOT[k].carry === "drag") { big.n++; big.cash += LOOT[k].cash; } } } }
    if (sim.tick % 15 || (sim.phase !== "day" && sim.phase !== "night")) continue; T.all++; if (p.jailT > 0) { T.jail++; continue; } if (m.knockT > 0) { T.floor++; continue; } if (sim.tick < busy) T.fight++; if (p.held && LOOT[sim.item(p.held)!.kind].carry !== "pocket") T.carry++;
    if (PLACED.some((q) => { const [a, b] = toWorld(q, 0, 0), [c, d] = toWorld(q, q.plan.W, q.plan.D); return m.x > Math.min(a, c) && m.x < Math.max(a, c) && m.z > Math.min(b, d) && m.z < Math.max(b, d); })) T.inside++; else if (Math.hypot(m.vx, m.vz) > 1) T.travel++; }
  mark(); const o = sim.over as unknown as { how: string; winner: number; secs: number; scores: { slot: number; total: number }[] } | null, share = (k: number) => +(k / Math.max(1, T.all)).toFixed(3);
  console.log(JSON.stringify({ way: way.name, seed: seed + g, seat: me, how: o?.how, won: o?.winner === me, mins: +((o?.secs ?? 0) / 60).toFixed(1), place: (o?.scores ?? []).findIndex((s) => s.slot === me) + 1, total: o?.scores.find((s) => s.slot === me)?.total ?? 0, earned, lv, mats, gear, trips, legends: legends.n, big, busts: sim.players.get(me)!.tally.arrests, banked: sim.players.get(me)!.tally.banked, share: { travel: share(T.travel), jail: share(T.jail), floor: share(T.floor), fight: share(T.fight), carry: share(T.carry), inside: share(T.inside) }, bad: sim.check().length }));
}
