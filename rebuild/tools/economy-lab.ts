// (RB31.2) THE ECONOMY LAB: thousands of pretend six-round matches. It replaces tools/wealth-lab.ts, which had three faults (docs/rebuild/RB31.2-economy.md).
//   BFB_MAP=city BFB_SQUARE=1 node --import tsx tools/economy-lab.ts [part] [matches]      (from rebuild/)   part: all | raids | skill | target | plans | shops | trips | what-if
// REAL: the stock (the match's own code, seed by seed, restocked each morning, shared by everybody), prices, materials, walking distances (the police's map of the
// streets), pockets and carrying speeds, banking time, the bell, fort costs and bonuses, the win.
// PRETEND, all of it in PEOPLE and RISK below so it can be argued with: how fast and how well people choose, how often a trip goes wrong, how a robbery goes.
// Nobody here bumps into anybody by accident, gets bored, or laughs. It is not a record of people playing.
import * as stockroll from "../src/sim/stockroll.js";
import { LOOT, MATERIALS, CARRY, POCKETS, autoPocket } from "../src/sim/loot.js";
import { makeRng } from "../src/sim/sim.js";
import { LOOT_SPAWNS as SLOTS, MAP, PLACED, YARD, yardArena } from "../src/sim/scene.js";
import { toWorld } from "../src/sim/shops.js";
import { FORT, MATCH } from "../src/sim/tune.js";
import { RAID, SAFE } from "../src/sim/raid.js";
import { SNARES, SNARE_ROOM } from "../src/sim/snares.js";
import { WEALTH, payout, partsShort, partsWorth } from "../src/sim/wealth.js";
import { GEAR, TROLLEY } from "../src/sim/gear.js";
import { Nav } from "../src/sim/cops.js";
import { PLAYER } from "../../shared/src/constants.js";
if (MAP !== "city") throw Error("Set BFB_MAP=city (and BFB_SQUARE=1)");

/** seconds to find and take one thing; how many things they weigh up at a time; how often a trip ends with everything lost, and the seconds that costs */
export const PEOPLE = { new: { take: 5, see: 4, lose: 0.22, down: 22 }, usual: { take: 3.8, see: 6, lose: 0.13, down: 16 }, good: { take: 3, see: 9, lose: 0.07, down: 12 } } as const;
/** A robbery: how long someone lies in wait; how often they meet their mark in that time; how often they win the fight; how often the police see it; the way home afterwards (m) */
export const RISK = { wait: 45, meet: 0.55, win: 0.5, seen: 0.15, home: 60, jail: 25, beaten: 6 };
/**
 * (RB33.1) NIGHT RAIDS, step by step. REAL: the forts' distances from each other, what stands on show, pockets and one heavy thing, the seconds a lift takes, three a night, banking it, what the traps
 * cost and how many a level has room for. PRETEND (all here): how often a trap gets somebody of each skill, what it costs them, how likely the owner is to be about, and how often that spoils it.
 */
export const RAIDS = { dusk: RAID.pennyShuts as boolean, secs: RAID.secs as number, safe: SAFE, room: SNARE_ROOM, keen: 0.8,
  /** traps everybody buys: none, one, or all there is room for */ guard: 0 as 0 | 1 | 2, /** how likely an owner is to be near enough to do something */ about: 0.25,
  /** does an owner lock up their dearest things (1), or whatever comes to hand (0)? */ careful: 0.7,
  /** a trap goes off under them this often, by skill */ caught: { new: 0.7, usual: 0.4, good: 0.15 } as Record<string, number>,
  /** the owner, if about: spoils one lift; gets it back off them on the way home; how much surer the bell makes the first */ spoil: 0.35, chase: 0.25, bell: 0.15 };
/** the average over a run (a sprint can't be held); seconds at a counter; metres from a fort to the clock tower */
const RUN = PLAYER.walkSpeed * 1.3, COUNTER = 5, SQUARE_WALK = 25;
/** pushing a trolley, there and back: its speed on hard ground against a run (grass is much worse), and how much oftener it is tipped or wheeled off */
const cart = () => TROLLEY.speed * 0.95, CART_LOSE = 0.05;
export const CLOCKS = { day: 180, night: 90, prep: 27, rounds: 6 }, ROUND = CLOCKS.day + CLOCKS.night + CLOCKS.prep, OPEN = CLOCKS.day + CLOCKS.night, END = CLOCKS.rounds * ROUND - CLOCKS.prep;

export type Plan = "upgrade at once" | "upgrade steadily" | "gear first" | "sell only" | "materials first" | "dear things only" | "far shops" | "trolley" | "robs people" | "goes for level 6" | "bad start" | "raids at night";
export interface Who { plan: Plan; skill: keyof typeof PEOPLE }
export const shops = ["rivet", "bass", "bowl", "bearly"];
const nav = new Nav(yardArena(), YARD.half), len = (a: [number, number], b: [number, number]) => { const w = nav.path(a[0], a[1], b[0], b[1]); if (!w) return Math.hypot(a[0] - b[0], a[1] - b[1]) * 1.3; let n = 0, [x, z] = a; for (const [px, pz] of w) { n += Math.hypot(px - x, pz - z); x = px; z = pz; } return n; };
export const DIST = YARD.forts.map((f) => shops.map((id) => { const s = PLACED.find((p) => p.plan.id === id)!; return len([f.x, f.z], toWorld(s, s.plan.doors[0].at, -1)); }));

// ---- one morning's stock, by the match's own code. (The second half is for running this same lab against RB31.1's rules, for the comparison.)
type Any = Record<string, any>; const S = stockroll as Any;
const mine = SLOTS.filter((s) => shops.includes(s.shop) && !(s.shop === "bearly" && s.centre)); // (the claw machine's prizes are won, not taken)
export function morning(rng: () => number, empty: Set<(typeof SLOTS)[number]>): number[][] {
  const out = shops.map(() => [] as number[]), here = mine.filter((s) => !empty.has(s));
  if (S.fillAll) { const m = S.fillAll(here, rng) as Map<(typeof SLOTS)[number], number>; for (const s of here) { const k = m.get(s) ?? s.kind; if (k >= 0) out[shops.indexOf(s.shop)].push(k); } }
  else for (const s of here) out[shops.indexOf(s.shop)].push(s.dept ? S.rollKind(s.dept, s.shop, s.cls ?? "low", rng) : S.flexible(s) ? S.retailRoll(s, SLOTS, rng) : s.kind);
  return out;
}

export interface P { who: Who; seat: number; t: number; cash: number; lv: number; spent: number; bank: number[]; mats: Record<string, number>; gear: number; pack: boolean; cart: boolean; earned: number; at: number[]; shop: Record<string, number>; mins: Record<string, number>; perRound: number[]; trips: number; good: number; lostWorth: number; parts: number; fort: number; hunt: number; hunting: number; robbed: number; /** things lifted from forts, and what they were worth */ lifted: number; liftedWorth: number; raidTries: number; raidWins: number; raidSecs: number; robbedOf: number; /** traps fitted (SNARES' bits) */ sec: number }
export interface Result { winner: number; how: "rich" | "time"; at: number; players: P[]; worth: number[]; /** who was richest after two rounds */ ahead: number }
const cash = (k: number) => LOOT[k].cash, value = (l: number[]) => l.reduce((n, k) => n + cash(k), 0);
const price = (id: string) => GEAR.find((g) => g.id === id)!.price;

/** `six`: (what if) the cash a LEVEL 6 fort would need instead */
export interface Target { cash: number; level: number; six?: number }
const won = (p: P, T: Target) => p.lv >= T.level && p.cash >= (p.lv >= 6 && T.six ? T.six : T.cash);
export function match(seed: number, who: Who[], T: Target = { cash: WEALTH.cash, level: WEALTH.level }): Result {
  const rng = makeRng(seed ^ 0x5e1f), dice = makeRng(seed ^ 0x761), empty = (S.vacancies as (a: unknown, r: () => number) => Set<(typeof SLOTS)[number]>)(SLOTS, makeRng(seed ^ 0x395a));
  const stock = morning(rng, empty), full = stock.map((s) => s.length); let today = 0;
  const ps: P[] = who.map((w, seat) => ({ who: w, seat, t: dice() * 6, cash: 0, lv: 1, spent: 0, bank: [], mats: {}, gear: 0, pack: false, cart: false, earned: 0, at: [0, 0, 0, 0, 0, 0, 0], shop: {}, mins: {}, perRound: [0, 0, 0, 0, 0, 0], trips: 0, good: 0, lostWorth: 0, parts: 0, fort: 0, hunt: -1, hunting: 0, robbed: 0, lifted: 0, liftedWorth: 0, raidTries: 0, raidWins: 0, raidSecs: 0, robbedOf: 0, sec: 0 })); let ahead = -1;
  const taken = ps.map(() => 0), show: number[] = [];
  const worth = (p: P) => p.cash + value(p.bank) + MATERIALS.reduce((n, m) => n + (p.mats[m] ?? 0) * MATCH.mats[m], 0) + p.gear * MATCH.gear + p.spent * FORT.worth;
  const cheap = value([...Array(LOOT.length).keys()].filter((k) => LOOT[k].rarity === 1 && LOOT[k].cash > 0)) / Math.max(1, LOOT.filter((k) => k.rarity === 1 && k.cash > 0).length); // (what an uncommon thing fetches: the yardstick, whatever scale prices are on)
  for (;;) {
    const p = ps.reduce((b, q) => (q.t < b.t ? q : b)), P0 = PEOPLE[p.who.skill], i = p.seat;
    if (p.t >= END) break;
    const r = Math.floor(p.t / ROUND), start = r * ROUND, bell = start + OPEN, shut = r === CLOCKS.rounds - 1 ? END : start + ROUND; // (after the last bell there is no preparation: nothing more can be sold or built)
    if (p.t >= bell) { if (RAIDS.dusk && p.bank.length && p.t < shut) { p.t = Math.max(p.t, bell); if (sellAndBuild(p, r, start, shut, T)) return { winner: i, how: "rich", at: p.t, players: ps, worth: ps.map(worth), ahead }; } p.t = start + ROUND + dice() * 6; continue; }
    if (r > today) { today = r; taken.fill(0); if (r === 2) { const w = ps.map(worth); ahead = w.indexOf(Math.max(...w)); } const f = morning(rng, empty); stock.forEach((s, k) => { while (s.length < full[k] && f[k].length) s.push(f[k].splice(Math.floor(rng() * f[k].length), 1)[0]); }); }
    const plan: Plan = p.who.plan === "bad start" ? "upgrade at once" : p.who.plan, left = bell - p.t;
    // ---- lying in wait for somebody coming home (it costs the time whether or not they come)
    if (plan === "robs people" && ps.length > 1 && r > 0 && left > 90 && dice() < 0.5) { p.hunt = p.t; p.hunting = p.t + RISK.wait; p.t += RISK.wait; continue; }
    // ---- (RB33) at night: is anything worth lifting on somebody's shelves? (Their dearest things are in the safe, as many as it holds.)
    if (p.t - start > CLOCKS.day && plan === "raids at night" && ps.length > 1) {
      const locked = (q: P) => { const l = [...q.bank].sort((a, b) => cash(b) - cash(a)), out: number[] = []; for (let k = 0; k < RAIDS.safe[q.lv] && l.length; k++) out.push(l.splice(dice() < RAIDS.careful ? 0 : Math.floor(dice() * l.length), 1)[0]); return l; };
      const free = POCKETS + (p.pack ? 2 : 0), haul = (l: number[], most: number) => { const small = l.filter(autoPocket).slice(0, free), big = l.find((k) => !autoPocket(k)); return [...small, ...(big === undefined ? [] : [big])].sort((a, b) => cash(b) - cash(a)).slice(0, most); };
      const best = ps.filter((q) => q !== p && taken[q.seat] < RAID.perNight).map((q) => ({ q, take: haul(locked(q), RAID.perNight - taken[q.seat]), far: 14 + Math.hypot(YARD.forts[i].x - YARD.forts[q.seat].x, YARD.forts[i].z - YARD.forts[q.seat].z) })).sort((a, b) => value(b.take) / b.far - value(a.take) / a.far)[0];
      const need = best ? (2 * best.far) / RUN + best.take.length * RAIDS.secs + MATCH.bank + 6 : 1e9; if (best) show.push(value(best.take));
      if (best && best.take.length && left > need && value(best.take) > 40 && dice() < RAIDS.keen) {
        const { q, take, far } = best, sec = q.sec, slip = () => dice() < RAIDS.caught[p.who.skill], from = p.t; let t = far / RUN, about = RAIDS.about, floored = false; const got: number[] = []; p.raidTries++;
        if (sec & 1 && slip()) t += 7; // (thrown out, and in again)
        if (sec & 2 && slip()) about = Math.min(1, about + RAIDS.bell);
        if (sec & 4) t += slip() ? 4 : 0.5; if (sec & 8 && slip()) { t += 3; floored = true; }
        if (!floored || dice() < 0.6) for (const k of take) { t += RAIDS.secs + 1; if (dice() < about * RAIDS.spoil * (RAIDS.secs / 5)) { t += RISK.beaten; break; } got.push(k); }
        const heavy = got.find((k) => !autoPocket(k)); t += far / (RUN * (heavy === undefined ? 1 : CARRY[LOOT[heavy].carry].speed / (CARRY[LOOT[heavy].carry].noSprint ? 1.3 : 1)));
        if (got.length && dice() < about * RAIDS.chase) { got.length = 0; t += RISK.beaten; } // (floored on the way home: it goes back)
        p.t += t + MATCH.bank; p.raidSecs += p.t - from; if (p.t > bell) { got.length = 0; p.t = bell; }
        for (const k of got) q.bank.splice(q.bank.indexOf(k), 1); taken[q.seat] += got.length; p.lifted += got.length; p.liftedWorth += value(got); if (got.length) p.raidWins++; q.lostWorth += value(got); q.robbedOf += value(got); p.bank.push(...got); if (got.length) p.good++; continue; } }
    const lack = partsShort(p.lv, p.mats) as Record<string, number>, building = plan !== "sell only" && p.lv < T.level, next = p.lv < 6 ? FORT.cost[p.lv] : Infinity;
    const has = (k: number) => MATERIALS.reduce((n, m) => n + (lack[m] ? stock[k].filter((x) => LOOT[x].salvage[m]).length : 0), 0);
    // ---- which shop: the best pickings for the walk, as far as anyone can guess from outside
    const guess = shops.map((_, k) => { const slots = POCKETS + (p.pack ? 2 : 0) + (p.cart ? 3 : 0), avg = value(stock[k]) / Math.max(1, stock[k].length), n = Math.min(slots + 1, stock[k].length); return { k, v: (avg * 1.5 * n) / ((2 * DIST[i][k]) / RUN + 25 + n * P0.take) * (0.7 + dice() * 0.6) * (building && p.cash >= next * 0.6 ? 1 + Math.min(3, has(k) * 0.5) : plan === "materials first" ? 1 + Math.min(4, has(k) * 0.6) : 1) * (plan === "far shops" && k > 0 ? 1.8 : 1) }; });
    const pick = guess.sort((a, b) => b.v - a.v)[0].k, out0 = DIST[i][pick] / RUN, trip = p.cart ? out0 / cart() : out0;
    if (left < trip * 2 + 24) { p.t = bell; continue; }
    // ---- inside: the best of what they notice, into pockets, one big thing in their arms (the trolley: one big thing and three small ones ride)
    const pockets = POCKETS + (p.pack ? 2 : 0) + (p.cart ? TROLLEY.hands : 0), got: number[] = []; let big = -1, t = trip;
    const wants = (k: number) => (building || (plan === "goes for level 6" && p.lv === 5) ? MATERIALS.reduce((n, m) => n + Math.min(lack[m] ?? 0, LOOT[k].salvage[m] ?? 0), 0) : 0) * cheap * (plan === "materials first" ? 0.8 : 0.35);
    const ease = (k: number) => (autoPocket(k) ? 1 : p.cart ? 0.95 : 0.8 * CARRY[LOOT[k].carry].speed + 0.1), like = (k: number) => cash(k) * ease(k) + wants(k);
    while (t < left - trip * 1.6 - 16 && stock[pick].length) {
      const seen = Array.from({ length: Math.min(P0.see, stock[pick].length) }, () => Math.floor(dice() * stock[pick].length)), smalls = got.filter(autoPocket).length;
      const ok = seen.filter((j) => { const k = stock[pick][j]; return !(plan === "dear things only" && LOOT[k].rarity < 2 && t < trip + 40) && (autoPocket(k) ? smalls < pockets : big < 0); });
      t += P0.take; if (!ok.length) { if ((big >= 0 && smalls >= pockets) || t > trip + 50) break; continue; }
      const [k] = stock[pick].splice(ok.sort((a, b) => like(stock[pick][b]) - like(stock[pick][a]))[0], 1); got.push(k); if (!autoPocket(k)) { big = k; if (!p.cart) break; } // (arms full: home. Pockets first, big thing last)
      if (got.filter(autoPocket).length >= pockets && dice() < 0.75) break;
    }
    const back = trip / (big < 0 || p.cart ? 1 : Math.min(1, CARRY[LOOT[big].carry].speed / (CARRY[LOOT[big].carry].noSprint ? 1.3 : 1))), home = p.t + t + back; p.trips++; p.mins[shops[pick]] = (p.mins[shops[pick]] ?? 0) + (t + back + MATCH.bank) / 60;
    // ---- somebody waiting for them on the way?
    const thief = ps.find((q) => q !== p && q.hunting > 0 && home - back < q.hunting && home > q.hunt);
    if (thief && got.length && dice() < RISK.meet) {
      thief.hunting = 0; const met = Math.max(thief.hunt, home - back / 2);
      if (dice() < RISK.win) {
        const room = got.filter(autoPocket).slice(0, POCKETS + (thief.pack ? 2 : 0)), heavy = got.find((k) => !autoPocket(k)), all = heavy === undefined ? room : [...room, heavy], safe = met + RISK.home / RUN + MATCH.bank;
        p.lostWorth += value(got); p.robbed++;
        if (dice() < RISK.seen) thief.t = Math.max(thief.t, met + RISK.jail); else { thief.t = Math.max(thief.t, safe); if (safe <= bell) { thief.bank.push(...all); thief.good++; sellAndBuild(thief, r, start, shut, T); } }
        p.t = met + P0.down * 0.5 + back / 2; continue;
      }
      thief.t = Math.max(thief.t, met + RISK.beaten);
    }
    // ---- or it goes wrong some other way: staff, a cop, a rival, the claw of fate
    const lose = P0.lose + (p.who.plan === "bad start" && r < 2 ? 0.35 : 0) + (ps.length > 1 && worth(p) === Math.max(...ps.map(worth)) ? 0.03 : 0) + (LOOT[big]?.rarity >= 3 ? 0.05 : 0) + (p.cart ? CART_LOSE : 0);
    if (dice() < lose) { p.lostWorth += value(got); p.t = p.t + t + back * 0.5 + P0.down; continue; }
    if (home + MATCH.bank > bell) { p.lostWorth += value(got); p.t = bell; continue; } // (not banked at the bell is lost)
    p.t = home + MATCH.bank; p.good++; p.bank.push(...got); for (const k of got) p.shop[shops[pick]] = (p.shop[shops[pick]] ?? 0) + cash(k);
    if (sellAndBuild(p, r, start, shut, T)) return { winner: i, how: "rich", at: p.t, players: ps, worth: ps.map(worth), ahead };
    const rich = ps.find((q) => won(q, T)); if (rich) return { winner: rich.seat, how: "rich", at: rich.t, players: ps, worth: ps.map(worth), ahead };
  }
  const w = ps.map(worth); return { winner: w.indexOf(Math.max(...w)), how: "time", at: END, players: ps, worth: w, ahead };
}
/** At the square: scrap what the next level needs, sell the rest, then spend. Every counter takes time, and none of it happens once the clock says no. True: they have won. */
function sellAndBuild(p: P, r: number, _start: number, shut: number, T: Target): boolean {
  const plan: Plan = p.who.plan === "bad start" ? "upgrade at once" : p.who.plan, six = plan === "goes for level 6", building = plan !== "sell only" && (p.lv < T.level || (six && p.lv < 6));
  if (RAIDS.dusk && p.lv < 6 && p.t - _start > CLOCKS.day && p.t - _start < OPEN) return false; // (PENNY has gone home)
  const own = p.lv >= 6, walk = own ? 3 : SQUARE_WALK / RUN; if (p.t + walk + COUNTER > shut) return false; p.t += walk + COUNTER;
  if (building) {
    const s = partsShort(p.lv, p.mats) as Record<string, number>, per = (k: number, m: string) => cash(k) / Math.min(s[m] ?? 0, (LOOT[k].salvage as Record<string, number>)[m]);
    for (const m of MATERIALS) while ((s[m] ?? 0) > 0) {
      const c = p.bank.filter((k) => LOOT[k].salvage[m] && LOOT[k].rarity < 4).sort((a, b) => per(a, m) - per(b, m))[0]; if (c === undefined || (LOOT[c].rarity === 3 && p.lv < 4)) break;
      p.bank.splice(p.bank.indexOf(c), 1); for (const q of MATERIALS) { const n = LOOT[c].salvage[q] ?? 0; p.mats[q] = (p.mats[q] ?? 0) + n; p.parts += n; if (s[q]) s[q] -= n; }
    }
  }
  const money = payout(p.bank.map(cash), p.lv, p.bank.map((k) => LOOT[k].rarity)).total; p.cash += money; p.earned += money; p.perRound[r] += money; p.bank = [];
  if (won(p, T)) return true;
  const buy = (cost: number): boolean => { if (p.cash < cost || p.t + COUNTER > shut) return false; p.cash -= cost; p.gear += cost; p.t += COUNTER; return true; };
  // (traps: once the fort is worth guarding, and never the last dollar)
  if (RAIDS.guard) for (let n = 0; n < SNARES.length; n++) { const w = SNARES[[3, 0, 2, 1][n]], bit = 1 << [3, 0, 2, 1][n]; let have = 0; for (let b = 0; b < 4; b++) have += (p.sec >> b) & 1; if (have >= (RAIDS.guard === 1 ? 1 : RAIDS.room[p.lv]) || p.lv < 2) break; if (!(p.sec & bit) && p.cash > w.price * 2.5 && buy(w.price)) p.sec |= bit; }
  if (plan === "trolley" && !p.cart && p.lv >= 2 && buy(TROLLEY.price)) p.cart = true;
  if (!p.pack && plan !== "sell only" && plan !== "trolley" && (plan === "gear first" || p.lv >= 3) && buy(price("backpack"))) p.pack = true;
  if (plan !== "sell only" && !(plan === "gear first" && !p.pack)) for (;;) {
    if (p.lv >= (six ? 6 : T.level) || p.t + COUNTER > shut) break; const c = FORT.cost[p.lv];
    if (p.cash < (plan === "upgrade steadily" ? c * 1.6 : c) || Object.values(partsShort(p.lv, p.mats)).some((n) => n! > 0)) break;
    for (const [m, n] of Object.entries(FORT.parts[p.lv] ?? {})) p.mats[m] -= n!; p.cash -= c; p.spent += c + partsWorth(p.lv); p.fort += c; p.lv++; p.t += COUNTER; p.at[p.lv] = p.t;
  }
  return won(p, T);
}

// ================================================================================================= the tables
const mmss = (s: number) => (s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : "-"), sorted = (a: number[]) => [...a].sort((x, y) => x - y), at = (a: number[], q: number) => sorted(a)[Math.min(a.length - 1, Math.floor(a.length * q))] ?? 0, med = (a: number[]) => at(a, 0.5), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const $ = (n: number) => "$" + Math.round(n).toLocaleString("en-AU"), pct = (a: number, b: number) => `${Math.round((100 * a) / Math.max(1, b))}%`, round = (t: number) => Math.floor(t / ROUND) + 1;
if (process.argv[1]?.endsWith("economy-lab.ts")) {
  const part = process.argv[2] ?? "all", N = Number(process.argv[3]) || 1000, on = (x: string) => part === "all" || part === x;
  const out = (r: (string | number)[]) => console.log("| " + r.join(" | ") + " |"), head = (r: string[]) => { console.log(""); out(r); out(r.map(() => "---")); };
  const run = (who: (s: number) => Who[], T?: Target, n = N) => Array.from({ length: n }, (_, s) => match(s + 1, who(s), T)), same = (n: number, skill: Who["skill"], plan: Plan = "upgrade at once") => () => Array.from({ length: n }, () => ({ plan, skill })), every = (rs: Result[]) => rs.flatMap((r) => r.players);
  const mixed = () => [{ plan: "upgrade at once", skill: "good" }, { plan: "upgrade steadily", skill: "usual" }, { plan: "upgrade at once", skill: "usual" }, { plan: "upgrade at once", skill: "new" }] as Who[];
  const GROUPS: [string, (s: number) => Who[]][] = [...([1, 2, 4] as const).flatMap((n) => (["new", "usual", "good"] as const).map((k) => [`${n} ${k}`, same(n, k)] as [string, (s: number) => Who[]])), ["4 mixed", mixed]];
  if (on("skill")) {
    head(["Players", "Won by FILTHY RICH", "Typical win (round)", "First / last tenth of wins", "Sold a trip", "Sold a round, each", "Trips made / got home", "Lost, each", "On gear", "On forts", "Materials", "Level 2", "3", "4", "5"]);
    for (const [name, who] of GROUPS) { const rs = run(who), rich = rs.filter((r) => r.how === "rich"), w = rich.map((r) => r.at), ps = every(rs), when = (l: number) => { const a = ps.map((p) => p.at[l]).filter(Boolean); return a.length < ps.length * 0.05 ? "-" : `R${round(med(a))}${a.length < ps.length * 0.9 ? ` (${pct(a.length, ps.length)})` : ""}`; };
      out([name, pct(rich.length, rs.length), w.length ? `${mmss(med(w))} (${round(med(w))})` : "-", w.length ? `${mmss(at(w, 0.1))} / ${mmss(at(w, 0.9))}` : "-", $(mean(ps.map((p) => p.earned / Math.max(1, p.good)))), $(mean(ps.map((p) => p.earned / (Math.min(p.t, END) / ROUND)))), `${mean(ps.map((p) => p.trips)).toFixed(1)} / ${mean(ps.map((p) => p.good)).toFixed(1)}`, $(mean(ps.map((p) => p.lostWorth))), $(mean(ps.map((p) => p.gear))), $(mean(ps.map((p) => p.fort))), mean(ps.map((p) => p.parts)).toFixed(0), when(2), when(3), when(4), when(5)]); }
    const four = run(same(4, "usual")), rs = four.filter((r) => r.how === "rich"); console.log(`\nWhich round it is won in (four usual players): ${[1, 2, 3, 4, 5, 6].map((k) => `R${k} ${pct(rs.filter((r) => round(r.at) === k).length, four.length)}`).join(", ")}, time runs out ${pct(four.length - rs.length, four.length)}. Match length: ${mmss(med(four.map((r) => r.at)))} (middle), ${mmss(at(four.map((r) => r.at), 0.1))} to ${mmss(at(four.map((r) => r.at), 0.9))} (four fifths of them).`);
    console.log(`Wins by fort: ${[0, 1, 2, 3].map((k) => pct(four.filter((r) => r.winner === k).length, four.length)).join(", ")}. Sold a round: ${[0, 1, 2, 3, 4, 5].map((k) => $(mean(every(four).filter((p) => p.t > k * ROUND).map((p) => p.perRound[k])))).join(", ")}.`);
  }
  if (on("target")) {
    const list = [...new Set([1200, 1500, 1800, 2000, 2500, 3000, 4000, 5000, 6000, WEALTH.cash])].sort((a, b) => a - b); head(["Cash to win", ...["1 usual", "2 usual", "4 new", "4 usual", "4 good", "4 mixed"]]);
    for (const c of list) out([$(c) + (c === WEALTH.cash ? " (now)" : ""), ...["1 usual", "2 usual", "4 new", "4 usual", "4 good", "4 mixed"].map((g) => { const rs = run(GROUPS.find((x) => x[0] === g)![1], { cash: c, level: WEALTH.level }, Math.min(N, 600)), w = rs.filter((r) => r.how === "rich").map((r) => r.at); return `${pct(w.length, rs.length)}, ${w.length ? `R${round(med(w))}` : "-"}`; })]);
  }
  if (on("rounds")) { // which round it is won in, for a few targets
    head(["Cash to win", "Four who play", "R1", "R2", "R3", "R4", "R5", "R6", "Time runs out", "Half of matches last"]);
    for (const c of [1500, 2000, 2500, 3000]) for (const g of ["4 new", "4 usual", "4 good", "4 mixed"]) { const rs = run(GROUPS.find((x) => x[0] === g)![1], { cash: c, level: WEALTH.level }), w = rs.filter((r) => r.how === "rich"); out([$(c), g.slice(2), ...[1, 2, 3, 4, 5, 6].map((k) => pct(w.filter((r) => round(r.at) === k).length, rs.length)), pct(rs.length - w.length, rs.length), `${mmss(at(rs.map((r) => r.at), 0.25))} to ${mmss(at(rs.map((r) => r.at), 0.75))}`]); }
  }
  if (on("six")) { // level six: as it is, and if a Tycoon needed less cash
    head(["One who goes for level 6, against three who don't", "Wins", "... by FILTHY RICH", "Level 6 reached", "Typical win"]);
    for (const six of [undefined, 1500, 1250, 1000, 750]) { const rs = Array.from({ length: N }, (_, s) => { const seat = s % 4, who = same(4, "usual")() as Who[]; who[seat] = { plan: "goes for level 6", skill: "usual" }; return { r: match(s + 1, who, { cash: WEALTH.cash, level: WEALTH.level, six }), seat }; }), w = rs.filter((x) => x.r.winner === x.seat); out([six ? `a TYCOON would need only ${$(six)}` : "as it is", pct(w.length, N), pct(w.filter((x) => x.r.how === "rich").length, N), pct(rs.filter((x) => x.r.players[x.seat].lv === 6).length, N), mmss(med(w.map((x) => x.r.at)))]); }
  }
  if (on("plans")) {
    head(["One player's plan, against three who upgrade at once", "Wins", "... by FILTHY RICH", "Worth at the end", "Level", "Lost to others and the law"]);
    for (const plan of ["upgrade at once", "upgrade steadily", "gear first", "sell only", "materials first", "dear things only", "far shops", "trolley", "robs people", "goes for level 6", "bad start"] as Plan[]) { const rs = Array.from({ length: N }, (_, s) => { const seat = s % 4, who = same(4, "usual")() as Who[]; who[seat] = { plan, skill: "usual" }; return { r: match(s + 1, who), seat }; }), win = rs.filter((x) => x.r.winner === x.seat); out([plan, pct(win.length, N), pct(win.filter((x) => x.r.how === "rich").length, N), $(mean(rs.map((x) => x.r.worth[x.seat]))), mean(rs.map((x) => x.r.players[x.seat].lv)).toFixed(1), $(mean(rs.map((x) => x.r.players[x.seat].lostWorth)))]); }
    console.log("\n(25% would be fair.)");
  }
  if (on("raids")) {
    const was = structuredClone(RAIDS), NEW_SAFE = [0, 2, 2, 2, 3, 3, 4], NEW_ROOM = [0, 1, 1, 2, 2, 3, 3];
    const row = (name: string, o: Partial<typeof RAIDS>, skill: Who["skill"] = "usual", raiders = 1) => { Object.assign(RAIDS, structuredClone(was), o); const seat = (s: number) => s % 4, rs = Array.from({ length: N }, (_, s) => match(s + 1, Array.from({ length: 4 }, (_, k) => ({ plan: k === seat(s) || raiders === 4 ? "raids at night" : "upgrade at once", skill: k === seat(s) ? skill : "usual" })) as Who[])), me = rs.map((r, s) => r.players[seat(s)]), oth = rs.flatMap((r, s) => r.players.filter((_, k) => k !== seat(s))), sum = (f: (p: P) => number, l = me) => l.reduce((n, p) => n + f(p), 0), w = rs.map((r) => r.at);
      const mins = (p: P) => Object.values(p.mins).reduce((a, b) => a + b, 0), shopped = (p: P) => Object.values(p.shop).reduce((a, b) => a + b, 0);
      out([name, sum((p) => p.raidTries) ? (sum((p) => p.raidTries) / rs.length).toFixed(1) : "0", pct(sum((p) => p.raidWins), sum((p) => p.raidTries)), $(sum((p) => p.liftedWorth) / Math.max(1, sum((p) => p.raidTries))), `${(sum((p) => p.raidSecs) / Math.max(1, sum((p) => p.raidTries))).toFixed(0)} s`, $(sum((p) => p.liftedWorth) / Math.max(0.01, sum((p) => p.raidSecs) / 60)), $(sum(shopped) / Math.max(0.01, sum(mins))), pct(rs.filter((r, s) => r.winner === seat(s)).length, rs.length), $(sum((p) => p.robbedOf, oth) / oth.length), mmss(med(w)), pct(rs.filter((r) => r.winner === r.ahead).length, rs.length)]); Object.assign(RAIDS, structuredClone(was)); };
    head(["Who raids, and against what", "Raids tried", "Came home with something", "Worth a try", "A try takes", "Raiding, a minute", "Shops, a minute", "Raider wins (25% is even)", "Each owner loses", "Match", "Richest after 2 rounds wins"]);
    row("nobody", { keen: 0 }); for (const [n, g] of [["no traps", 0], ["one trap each", 1], ["every trap they have room for", 2]] as const) for (const k of ["new", "usual", "good"] as const) row(`a ${k === "new" ? "new" : k === "usual" ? "usual" : "good"} raider, ${n}`, { guard: g }, k);
    for (const secs of [5, 4, 3.5]) row(`${secs} s a lift, every trap`, { guard: 2, secs }); row("owners who guard it", { guard: 2, about: 0.7 }); row("owners who never look", { guard: 2, about: 0 }); row("owners who lock up any old thing", { guard: 2, careful: 0 });
    for (const secs of [5, 4]) row(`the smaller safe and fewer traps, ${secs} s`, { guard: 2, safe: NEW_SAFE, room: NEW_ROOM, secs }); row("everybody raids, as it is", { guard: 2 }, "usual", 4); row("everybody raids, smaller safe, 4 s", { guard: 2, safe: NEW_SAFE, room: NEW_ROOM, secs: 4 }, "usual", 4);
    console.log("\nOne raider against three who only shop, unless it says so. How often a trap catches somebody and how often an owner is about are guesses.");
  }
  if (on("shops")) {
    const four = run(same(4, "usual")), ps = every(four), sum = (f: (p: P) => Record<string, number>, k: string) => ps.reduce((n, p) => n + (f(p)[k] ?? 0), 0), all = shops.reduce((n, k) => n + sum((p) => p.shop, k), 0), open = Array.from({ length: 400 }, (_, s) => morning(makeRng(s ^ 0x5e1f), (S.vacancies as (a: unknown, r: () => number) => Set<(typeof SLOTS)[number]>)(SLOTS, makeRng(s ^ 0x395a))));
    head(["Shop", "Things out", "Worth a morning", "Average thing", "Fit a pocket", "Share of all income", "Banked a minute there", "Walk from each fort (s)"]);
    shops.forEach((k, i) => { const l = open.map((m) => m[i]), flat = l.flat(); out([k, mean(l.map((x) => x.length)).toFixed(0), $(mean(l.map(value))), $(mean(flat.map(cash))), pct(flat.filter(autoPocket).length, flat.length), pct(sum((p) => p.shop, k), all), $(sum((p) => p.shop, k) / Math.max(1, sum((p) => p.mins, k))), DIST.map((d) => (d[i] / RUN).toFixed(0)).join(" / ")]); });
  }
  if (on("trips")) {
    // one trip to each shop, on a fresh morning, carried four ways: what comes home, and dollars a minute
    head(["What you carry", ...shops]);
    const ways: [string, (l: number[]) => { take: number[]; slow: number; secs: number }][] = [["Four pockets", (l) => ({ take: l.filter(autoPocket).slice(0, 4), slow: 1, secs: 4 * 3.8 })], ["Six pockets (backpack)", (l) => ({ take: l.filter(autoPocket).slice(0, 6), slow: 1, secs: 6 * 3.8 })], ["One big thing, pockets empty", (l) => { const b = l.filter((k) => !autoPocket(k)).slice(0, 1); return { take: b, slow: b[0] === undefined ? 1 : CARRY[LOOT[b[0]].carry].speed / 1.3, secs: 6 }; }], ["Four pockets and one big thing", (l) => { const b = l.filter((k) => !autoPocket(k)).slice(0, 1); return { take: [...l.filter(autoPocket).slice(0, 4), ...b], slow: b[0] === undefined ? 1 : CARRY[LOOT[b[0]].carry].speed / 1.3, secs: 5 * 3.8 }; }], ["The trolley (four pockets, three more, one big)", (l) => ({ take: [...l.filter(autoPocket).slice(0, 7), ...l.filter((k) => !autoPocket(k)).slice(0, 1)], slow: 1, secs: 8 * 3.8 + 8 })]];
    for (const [name, how] of ways) out([name, ...shops.map((_, i) => { const got = Array.from({ length: 400 }, (_, s) => { const l = morning(makeRng(s * 31 + 7), new Set())[i], d = makeRng(s + 99), seen = l.filter(() => d() < 0.45).sort((a, b) => cash(b) - cash(a)), x = how(seen), walk = mean(DIST.map((r) => r[i])) / RUN; return { v: value(x.take), t: walk + x.secs + walk / x.slow + MATCH.bank + 10 }; }); return `${$(mean(got.map((g) => g.v)))}, ${$((60 * mean(got.map((g) => g.v))) / mean(got.map((g) => g.t)))} a min`; })]);
  }
}
