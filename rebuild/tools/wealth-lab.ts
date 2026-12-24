// (RB30) THE MATCH LAB: thousands of pretend six-round matches, to see whether FILTHY RICH can be won, when, and by whom.
//   BFB_MAP=city BFB_SQUARE=1 node --import tsx tools/wealth-lab.ts [matches]        (from rebuild/; `md` as a second word prints the tables for the doc)
// REAL: the city's stock (rolled by the match's own code, seed by seed, restocked each morning), its prices and materials, the walking distances
// (the police's map of the streets), carrying rules, the fort costs, the selling bonus (wealth.ts), the clock. PRETEND, and written down here so it
// can be argued with: how long it takes to pick a thing up, how well someone chooses, how often a trip goes wrong. Nobody walks into anyone.
import { PAY, LOOT, MATERIALS, CARRY, POCKETS, autoPocket } from "../src/sim/loot.js";
import { makeRng } from "../src/sim/sim.js";
import { LOOT_SPAWNS as SLOTS, MAP, PLACED, YARD, yardArena } from "../src/sim/scene.js";
import { vacancies, retailRoll, rollKind, flexible } from "../src/sim/stockroll.js";
import { toWorld } from "../src/sim/shops.js";
import { FORT, MATCH } from "../src/sim/tune.js";
import { WEALTH, payout, partsShort, partsWorth } from "../src/sim/wealth.js";
import { GEAR } from "../src/sim/gear.js";
import { Nav } from "../src/sim/cops.js";
import { PLAYER } from "../../shared/src/constants.js";
if (MAP !== "city") throw Error("Set BFB_MAP=city");

/** how people play: seconds to find and take one thing, how many things they weigh up at a time, how often a trip ends with it all lost, and the seconds that costs */
export const SKILL = { new: { take: 5, see: 4, lose: 0.22, down: 22 }, usual: { take: 3.8, see: 6, lose: 0.13, down: 16 }, good: { take: 3, see: 9, lose: 0.07, down: 12 } } as const;
/** a sprint can't be held: the average over a run (m/s); and seconds at a counter */
const RUN = PLAYER.walkSpeed * 1.3, COUNTER = 5;
export type Plan = "sell only" | "upgrade at once" | "upgrade steadily" | "gear first" | "dear things only" | "robs the leader" | "bad start";
export interface Who { plan: Plan; skill: keyof typeof SKILL }
const shops = ["rivet", "bass", "bowl", "bearly"], nav = new Nav(yardArena(), YARD.half);
const len = (a: [number, number], b: [number, number]) => { const w = nav.path(a[0], a[1], b[0], b[1]); if (!w) return Math.hypot(a[0] - b[0], a[1] - b[1]) * 1.3; let n = 0, [x, z] = a; for (const [px, pz] of w) { n += Math.hypot(px - x, pz - z); x = px; z = pz; } return n; };
export const DIST = YARD.forts.map((f) => shops.map((id) => { const s = PLACED.find((p) => p.plan.id === id)!; return len([f.x, f.z], toWorld(s, s.plan.doors[0].at, -1)); }));
const units = (k: number) => MATERIALS.reduce((n, m) => n + (LOOT[k].salvage[m] ?? 0), 0);

interface P { who: Who; t: number; cash: number; lv: number; spent: number; bank: number[]; mats: Record<string, number>; gear: number; earned: number; at: number[]; shop: Record<string, number>; perRound: number[]; won: number; lost: number }
export interface Result { winner: number; how: "rich" | "time"; at: number; players: P[]; worth: number[] }
export function match(seed: number, who: Who[], T = { target: WEALTH.cash, cost: FORT.cost, level: WEALTH.level }): Result {
  const rng = makeRng(seed ^ 0x5e1f), dice = makeRng(seed ^ 0x761), empty = vacancies(SLOTS, makeRng(seed ^ 0x395a)), day = 180, night = 90, prep = 30, rounds = 6, round = day + night + prep;
  const fill = () => { const stock = shops.map(() => [] as number[]); for (const s of SLOTS) { if (empty.has(s)) continue; const i = shops.indexOf(s.shop); if (i < 0) continue; stock[i].push(s.dept ? rollKind(s.dept, s.shop, s.cls ?? "low", rng) : flexible(s) ? retailRoll(s, SLOTS, rng) : s.kind); } return stock; }; // (the claw machine's prizes are left out: they are won, not taken)
  const stock = fill(), full = stock.map((s) => s.length); let today = 0;
  const ps: P[] = who.map((w) => ({ who: w, t: dice() * 6, cash: 0, lv: 1, spent: 0, bank: [], mats: {}, gear: 0, earned: 0, at: [0, 0, 0, 0, 0, 0, 0], shop: {}, perRound: [0, 0, 0, 0, 0, 0], won: 0, lost: 0 }));
  const end = rounds * round - prep;
  const worth = (p: P) => p.cash + p.bank.reduce((n, k) => n + LOOT[k].cash, 0) + MATERIALS.reduce((n, m) => n + (p.mats[m] ?? 0) * MATCH.mats[m], 0) + p.gear * MATCH.gear + p.spent * FORT.worth;
  const need = (p: P) => (p.lv < 6 ? T.cost[p.lv] : Infinity);
  for (;;) {
    // whoever is free first goes next
    const i = ps.reduce((b, p, k) => (p.t < ps[b].t ? k : b), 0), p = ps[i], S = SKILL[p.who.skill];
    if (p.t >= end) break;
    const r = Math.floor(p.t / round), into = p.t - r * round;
    if (into >= day + night) { p.t = (r + 1) * round + dice() * 6; continue; } // (nobody is always first out of the gate)
    if (r > today) { today = r; const f = fill(); for (let k = 0; k < 4; k++) while (stock[k].length < full[k]) stock[k].push(f[k].splice(Math.floor(rng() * f[k].length), 1)[0]); }
    // (if all that stands between them and the next level is a material, they go where it is: the screen tells them)
    const lack = partsShort(p.lv, p.mats), stuckFor = (k: number) => (p.who.plan !== "sell only" && p.lv < T.level && p.cash >= need(p) * 0.6 ? Math.min(3, MATERIALS.reduce((n, m) => n + (lack[m] ? stock[k].filter((x) => LOOT[x].salvage[m] && LOOT[x].cash < 60 * PAY).length : 0), 0) * 0.6) : 0);
    // which shop: the best pickings for the walk, as far as anyone can tell from outside
    const left = day + night - into, pick = shops.map((_, k) => ({ k, v: (stock[k].reduce((n, x) => n + LOOT[x].cash, 0) / 9 + 60) / (DIST[i][k] / RUN + 30) * (0.75 + dice() * 0.5) * (1 + stuckFor(k)) })).sort((a, b) => b.v - a.v)[0].k;
    const bad = p.who.plan === "bad start" && r < 2, trip = DIST[i][pick] / RUN;
    if (left < trip * 2 + 18) { p.t = (r + 1) * round - prep; continue; }
    // inside: take the best of what they notice, four pockets and one pair of hands (two more pockets with the backpack)
    const pockets = POCKETS + (p.gear ? 2 : 0), got: number[] = []; let hands = -1, t = trip;
    const aims = p.who.plan !== "sell only" && (p.lv < T.level || (p.lv === 5 && p.cash >= T.cost[5] && tooLate(p, T, end))), short = partsShort(p.lv, p.mats), wants = (k: number) => (!aims ? 0 : MATERIALS.reduce((n, m) => n + Math.min(short[m] ?? 0, LOOT[k].salvage[m] ?? 0), 0));
    while (t < left - trip * 1.4 - 12 && stock[pick].length) {
      const n = Math.min(S.see, stock[pick].length), seen = Array.from({ length: n }, () => Math.floor(dice() * stock[pick].length));
      const ok = seen.filter((j) => { const k = stock[pick][j]; if (p.who.plan === "dear things only" && LOOT[k].cash < 60 && t < 40) return false; return autoPocket(k) ? got.filter((x) => autoPocket(x)).length < pockets : hands < 0; });
      t += S.take;
      if (!ok.length) { if (hands >= 0 && got.length >= pockets) break; if (t > trip + 45) break; continue; }
      const j = ok.sort((a, b) => LOOT[stock[pick][b]].cash * CARRY[LOOT[stock[pick][b]].carry].speed + wants(stock[pick][b]) * 25 * PAY - LOOT[stock[pick][a]].cash * CARRY[LOOT[stock[pick][a]].carry].speed - wants(stock[pick][a]) * 25 * PAY)[0], [k] = stock[pick].splice(j, 1);
      if (autoPocket(k)) got.push(k); else { got.push(k); hands = k; }
      if (hands >= 0 && got.length > pockets) break;
    }
    const slow = hands < 0 ? 1 : LOOT[hands].carry === "hands" ? 0.92 : (LOOT[hands].carry === "heave" ? 0.78 : 0.55) / 1.3;
    t += trip / slow;
    // it goes wrong: staff, a cop, a rival (the leader is robbed more, and by whoever makes a living of it)
    const lead = Math.max(...ps.map(worth)) === worth(p) && ps.length > 1, thief = ps.find((q) => q !== p && q.who.plan === "robs the leader");
    const lose = S.lose + (bad ? 0.35 : 0) + (lead && ps.length > 1 ? 0.03 : 0) + (lead && thief ? 0.12 : 0);
    if (dice() < lose) { p.lost++; if (lead && thief && dice() < 0.5) { thief.bank.push(...got.slice(0, 3)); thief.t += 6; } p.t += t * 0.7 + S.down; continue; }
    if (process.env.TRACE) console.log(`t ${p.t.toFixed(0)} ${shops[pick]} trip ${trip.toFixed(1)} s, away ${t.toFixed(0)} s, ${got.map((k) => LOOT[k].id + " " + LOOT[k].cash).join(", ")} | L${p.lv} $${p.cash} short ${JSON.stringify(partsShort(p.lv, p.mats))}`);
    p.t += t + MATCH.bank; p.bank.push(...got); for (const k of got) p.shop[shops[pick]] = (p.shop[shops[pick]] ?? 0) + LOOT[k].cash;
    // the square: scrap what the next level needs from the cheapest things that have it, sell the rest, then spend
    p.t += (20 * 1.25) / RUN + COUNTER; // (one counter; another, below, is a few steps)
    if (aims) {
      const s = partsShort(p.lv, p.mats);
      for (const m of MATERIALS) while ((s[m] ?? 0) > 0) { const c = p.bank.filter((k) => LOOT[k].salvage[m]).sort((a, b) => LOOT[a].cash / LOOT[a].salvage[m]! - LOOT[b].cash / LOOT[b].salvage[m]!)[0]; if (c === undefined || LOOT[c].cash > 30 * PAY * units(c)) break; p.bank.splice(p.bank.indexOf(c), 1); for (const q of MATERIALS) { p.mats[q] = (p.mats[q] ?? 0) + (LOOT[c].salvage[q] ?? 0); s[q] = (s[q] ?? 0) - (LOOT[c].salvage[q] ?? 0); } }
    }
    const money = payout(p.bank.map((k) => LOOT[k].cash), p.lv, p.bank.map((k) => LOOT[k].rarity)).total; p.cash += money; p.earned += money; p.perRound[r] += money; p.bank = [];
    const gearPrice = GEAR.find((g) => g.id === "backpack")!.price;
    if (!p.gear && p.who.plan !== "sell only" && (p.who.plan === "gear first" || p.lv >= 3) && p.cash >= gearPrice) { p.gear = gearPrice; p.cash -= gearPrice; p.t += COUNTER; }
    if (p.who.plan !== "sell only" && !(p.who.plan === "gear first" && !p.gear)) for (;;) {
      const c = need(p), room = p.who.plan === "upgrade steadily" ? c * 1.6 : c;
      if (p.lv >= T.level && !(p.lv === 5 && p.cash >= c && (worthSix(p, T, end) || tooLate(p, T, end)))) break;
      if (p.cash < room || Object.values(partsShort(p.lv, p.mats)).some((n) => n! > 0)) break;
      for (const [m, n] of Object.entries(FORT.parts[p.lv] ?? {})) p.mats[m] -= n!; p.cash -= c; p.spent += c + partsWorth(p.lv); p.lv++; p.at[p.lv] = p.t; p.t += COUNTER;
    }
    if (p.lv >= T.level && p.cash >= T.target && p.t <= end) { p.won = p.t; return { winner: i, how: "rich", at: p.t, players: ps, worth: ps.map(worth) }; }
  }
  const w = ps.map(worth);
  return { winner: w.indexOf(Math.max(...w)), how: "time", at: end, players: ps, worth: w };
}
/** would level six pay for itself before the end, at the rate they are earning? */
const worthSix = (p: P, T: { cost: number[] }, end: number) => { const rate = p.earned / Math.max(60, p.t), togo = Math.max(0, end - p.t) * rate; return togo * (WEALTH.bonus[6] - WEALTH.bonus[5]) / (1 + WEALTH.bonus[5]) > T.cost[5]; };

/** ... or is $25,000 out of reach now, so that it counts for more built than kept? */
const tooLate = (p: P, T: { target: number }, end: number) => p.t > 900 && p.cash + (p.earned / Math.max(60, p.t)) * (end - p.t) * 1.15 < T.target;
const mmss = (s: number) => (s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : "never"), med = (a: number[]) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
if (process.argv[1]?.endsWith("wealth-lab.ts")) {
  const N = Number(process.argv[2]) || 600, out = (r: (string | number)[]) => console.log("| " + r.join(" | ") + " |"), head = (r: string[]) => { out(r); out(r.map(() => "---")); };
  const run = (who: Who[], n = N) => Array.from({ length: n }, (_, s) => match(s + 1, who));
  const every = (rs: Result[]) => rs.flatMap((r) => r.players);
  console.log(`\nWhole city, one morning: $${Math.round(mean(Array.from({ length: 200 }, (_, s) => { const rng = makeRng(s ^ 0x5e1f), e = vacancies(SLOTS, makeRng(s ^ 0x395a)); return SLOTS.reduce((n, x) => n + (e.has(x) || !shops.includes(x.shop) ? 0 : LOOT[x.dept ? rollKind(x.dept, x.shop, x.cls ?? "low", rng) : flexible(x) ? retailRoll(x, SLOTS, rng) : x.kind].cash), 0); })))} on the shelves.\n`);
  head(["Players", "Skill", "FILTHY RICH before time", "Won at (median)", "Fastest / slowest tenth", "Sold a round, each", "A minute", "Level 3", "Level 5"]);
  for (const n of [1, 2, 4]) for (const skill of ["new", "usual", "good"] as const) {
    const rs = run(Array.from({ length: n }, () => ({ plan: "upgrade at once", skill }))), rich = rs.filter((r) => r.how === "rich"), ps = every(rs), w = rich.map((r) => r.at).sort((a, b) => a - b);
    out([n, skill, `${Math.round((100 * rich.length) / rs.length)}%`, mmss(med(rich.map((r) => r.at))), `${mmss(w[Math.floor(w.length * 0.1)] ?? 0)} / ${mmss(w[Math.floor(w.length * 0.9)] ?? 0)}`, "$" + Math.round(mean(ps.map((p) => p.earned / (Math.min(p.t, 1770) / 300)))), "$" + Math.round(mean(ps.map((p) => p.earned / (Math.min(p.t, 1770) / 60)))), mmss(med(ps.map((p) => p.at[3]).filter(Boolean))), mmss(med(ps.map((p) => p.at[5]).filter(Boolean)))]);
  }
  console.log("\nOne of each plan against three who upgrade as soon as they can (all play equally well):\n");
  head(["Plan", "Wins the match", "... by FILTHY RICH", "Net worth at the end", "Level reached", "Trips lost"]);
  for (const plan of ["upgrade at once", "sell only", "upgrade steadily", "gear first", "dear things only", "robs the leader", "bad start"] as Plan[]) {
    const rs = Array.from({ length: N }, (_, s) => { const seat = s % 4, who: Who[] = Array.from({ length: 4 }, () => ({ plan: "upgrade at once", skill: "usual" })); who[seat] = { plan, skill: "usual" }; return { r: match(s + 1, who), seat }; });
    const won = rs.filter((x) => x.r.winner === x.seat);
    out([plan, `${Math.round((100 * won.length) / N)}%`, `${Math.round((100 * won.filter((x) => x.r.how === "rich").length) / N)}%`, "$" + Math.round(mean(rs.map((x) => x.r.worth[x.seat]))), mean(rs.map((x) => x.r.players[x.seat].lv)).toFixed(1), mean(rs.map((x) => x.r.players[x.seat].lost)).toFixed(1)]);
  }
  const four = run(Array.from({ length: 4 }, () => ({ plan: "upgrade at once", skill: "usual" })));
  const seats = [0, 1, 2, 3].map((k) => Math.round((100 * four.filter((r) => r.winner === k).length) / N)); console.log(`\nWins by fort (four equal players): ${seats.join("%, ")}%.`);
  const by: Record<string, number> = {}; for (const p of every(four)) for (const k in p.shop) by[k] = (by[k] ?? 0) + p.shop[k]; const all = Object.values(by).reduce((a, b) => a + b, 0); console.log("Where the money comes from: " + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((100 * v) / all)}%`).join(", ") + ".");
  console.log("Sold a round, each (four usual players): " + [0, 1, 2, 3, 4, 5].map((r) => "$" + Math.round(mean(every(four).map((p) => p.perRound[r])))).join(", ") + ".");
  console.log("\nWhat each level has to sell to pay for itself by its bonus alone:\n"); head(["Level", "Cost", "Bonus", "Sales to break even"]);
  for (let l = 3; l <= 6; l++) out([l, "$" + FORT.cost[l - 1], `${WEALTH.bonus[l] * 100}%`, "$" + Math.round(FORT.cost[l - 1] / (WEALTH.bonus[l] - WEALTH.bonus[l - 1]))]);
}
