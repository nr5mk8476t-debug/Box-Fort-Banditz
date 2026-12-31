// WHAT STANDS ON THE SHELVES (RB22.3b; RB31.2 rewrote it). Every place in an open shop belongs to a DEPARTMENT. When a match is made, and each morning
// for whatever was taken, a place rolls a rarity by its shop's class and gets something of that rarity from its own department that fits there.
// The table is only half of it: a shop also has a most it may hold of each premium rarity (economy.ts CAPS), so a big shop isn't a gold mine because it
// is big. A rarity a department hasn't got, or the shop is full of, is simply left out of the roll. The host rolls; everybody is told what is there.
import { LOOT, isBig, kindOf } from "./loot.js";
import type { LootSpawn } from "./parts.js";
import { ALSO, BARE, CAPS, LEGENDS, LIST, ODDS, ROUNDS, SMALL_BARE, type ShopClass } from "./economy.js";
export type { ShopClass } from "./economy.js";
export { ODDS } from "./economy.js";

import { DELIVERY } from "./scarcity.js";
/** shop -> department -> what it can stock */
export const DEPTS: Record<string, Record<string, string[]>> = {};
const deptOf = new Map<string, string>();
for (const g of LIST) { ((DEPTS[g.shop] ??= {})[g.dept] ??= []).push(g.id); deptOf.set(g.shop + "/" + g.id, g.dept); }

for (const [shop, depts] of Object.entries(ALSO)) for (const [dept, ids] of Object.entries(depts)) ((DEPTS[shop] ??= {})[dept] ??= []).push(...ids); // (RB38: second hand)

/** one place on a shelf or a floor */
export interface Slot { /** (RB38.2) a PRIZE place: on the floor, for something you haul. Any other is a shelf, for something you pocket */ prize?: boolean; /** (RB39) a small shop's best place: bare one morning in four */ main?: boolean; /** (RB37) on the pavement, not in the shop */ drop?: boolean; shop: string; dept: string; cls: ShopClass; /** the biggest thing that fits here */ fit: [number, number, number]; /** (the claw machine's prizes and the like never change) */ }
const slots = new WeakMap<LootSpawn, Slot | null>();
/** which place this is, or null for a fixed thing (the police's evidence, the claw machine's king cub, a shop that isn't open) */
export function slotOf(s: LootSpawn): Slot | null {
  let g = slots.get(s); if (g !== undefined) return g;
  const id = LOOT[s.kind].id, dept = s.shop === "bearly" && s.centre ? undefined : s.dept && DEPTS[s.shop]?.[s.dept] ? s.dept : deptOf.get(s.shop + "/" + id), d = LOOT[s.kind], big = isBig(s.kind), give = big ? 0.02 : 0.2;
  g = dept && DEPTS[s.shop]?.[dept] ? { shop: s.shop, dept, cls: s.cls ?? "low", ...(s.main ? { main: true } : {}), ...(big ? { prize: true } : {}), ...(s.drop ? { drop: true } : {}), fit: d.size.map((x, i) => (big ? (i === 1 ? 2.1 : (s.room ? s.room[i ? 1 : 0] : x) + give) : s.room && i !== 1 ? s.room[i ? 1 : 0] : x + give)) as [number, number, number] } : null;
  slots.set(s, g); return g;
}
/** (RB36) how much over a place's size a thing may be (m: the sizes are a guess from what stood there first, with room to spare), and which way round it goes there: 0 as it
 *  comes, a quarter turn if it only fits sideways, null if it doesn't fit at all */
const OVER = 0.05, TALL = 0.03; // (shelves have one above them)
export function facing(s: Slot, kind: number): number | null {
  const [w, h, d] = LOOT[kind].size, [W, H, D] = s.fit; if (h > H + TALL) return null;
  return w <= W + OVER && d <= D + OVER ? 0 : d <= W + OVER && w <= D + OVER ? Math.PI / 2 : null;
}
const pools = new Map<string, number[][]>();
/** (RB39) places whose shop sells nothing that fits them: a mistake in the data, said out loud while developing (`tools/prizes.ts`, `test/stockroll.test.ts`) and left EMPTY in a match */
export const MISFITS: string[] = [];
/** no thing at all: the place stands empty (`rollSlot`'s answer when nothing it may stock fits, or the shop is full of every rarity this place could hold) */
export const NOTHING = -1;
/** a place's kinds, sorted into the five rarities. What doesn't fit is left out, ALWAYS (RB39, the review: when nothing fitted, everything was let in, so a grand piano could stand in a shelf) */
export function pool(s: Slot): number[][] {
  const key = `${s.shop}/${s.dept}/${s.fit}/${!!s.prize}`; let p = pools.get(key); if (p) return p;
  let all = DEPTS[s.shop][s.dept].map(kindOf).filter((k) => isBig(k) === !!s.prize);
  // (RB38.2: a prize place whose own department has only one or two such things may have any the shop sells: it should be worth looking again tomorrow)
  if (s.prize && all.filter((k) => facing(s, k) !== null).length < 3) all = [...new Set([...all, ...Object.values(DEPTS[s.shop]).flat().map(kindOf).filter(isBig)])];
  const fits = all.filter((k) => facing(s, k) !== null);
  if (!fits.length) { const m = `${s.shop}/${s.dept} (${s.prize ? "prize" : "shelf"}, fit ${s.fit.map((v) => v.toFixed(2)).join(" x ")}): nothing the shop sells fits`; if (!MISFITS.includes(m)) { MISFITS.push(m); if (typeof process !== "undefined" && process.env?.BFB_STOCK_WARN) console.warn("[stock] " + m); } }
  p = [[], [], [], [], []]; for (const k of fits) p[LOOT[k].rarity].push(k); pools.set(key, p); return p;
}
/** the most of each rarity this shop may hold at once (a legendary only where LEGENDS says so by name) */
export const capsFor = (s: { shop: string; cls: ShopClass }): number[] => [Infinity, Infinity, Infinity, CAPS[s.cls].epic, LEGENDS[s.shop] ? 1 : 0];
/** the chance (%) of each rarity in one place of this shop */
export const oddsFor = (s: { shop: string; cls: ShopClass }): number[] => [...ODDS[s.cls].slice(0, 4), LEGENDS[s.shop] ?? 0];
/** (RB39) which small shops have nothing in their best place this morning: at most one of each round */
export function bareShops(rnd: () => number): Set<string> {
  const out = new Set<string>(); for (const l of Object.values(ROUNDS)) { const a = rnd(), b = rnd(); if (a < SMALL_BARE * l.length) out.add(l[Math.floor(b * l.length)]); } return out;
}

/** Fill one place. `there`: the kinds standing in the shop now; `last`: what stood here before (never the same again). `rnd`: the match's own dice. */
export function rollSlot(s: Slot, there: readonly number[], rnd: () => number, last = -1, /** (RB41) this shop has had a delivery */ rich = false): number {
  const p = pool(s), cap = capsFor(s), odds = oddsFor(s); if (rich && s.prize) { cap[3]++; odds[2] *= DELIVERY.rare; odds[3] *= DELIVERY.epic; } const have = [0, 0, 0, 0, 0]; for (const k of there) have[LOOT[k].rarity]++;
  const open = p.map((l, r) => (have[r] < cap[r] ? (s.prize && l.length === 1 ? l : l.filter((k) => k !== last)) : [])), // (RB38.2: a prize place may have only one rare thing it can hold; ruling that out handed it an epic every other morning)
    w = open.map((l, r) => (l.length ? odds[r] : 0)), sum = w.reduce((a, b) => a + b, 0);
  // (RB39, the review: this used to hand back the cheapest thing in the whole pool, which in a place that holds only epics is an epic: one more than the shop's cap. Now: what stood here before, if the cap still has
  //  room for its rarity (the same thing again beats an empty floor); else NOTHING. The place is tried again next morning.)
  if (!sum) { const again = p.map((l, r) => (have[r] < cap[r] ? l : [])).flat(); return again.length ? again.sort((a, b) => LOOT[a].cash - LOOT[b].cash)[0] : NOTHING; }
  let at = rnd() * sum, r = 0; while (r < 4 && at >= w[r]) at -= w[r++];
  // (something the shop hasn't got out already, if it can)
  const l = open[r], share = l.map((k) => 1 / (1 + 3 * there.filter((x) => x === k).length)), total = share.reduce((a, b) => a + b, 0); let v = rnd() * total, i = 0; while (i < l.length - 1 && v >= share[i]) v -= share[i++];
  return l[i];
}
/** every kind any open place can roll (so their models are loaded) */
export const rollable = (spawns: readonly LootSpawn[]): number[] => [...new Set(spawns.flatMap((s) => { const g = slotOf(s); return g ? pool(g).flat() : []; }))];

/** (RB38) SUDS & DUDS, in the north-east (and once the other small shop in the EAST): a third of its places are bare. The big shops worth the most are over there too, and with every small shop alike the two western forts won 38 matches in 100 between them, not 50.
 *  The four in the west are stocked like any other shop (docs/rebuild/RB38-every-street.md) */
const THIN = new Set(["suds"]); 
/** (RB38.1) and DESPERATE MEASURES, which stands between the two northern forts, has three bare places, not one. Thinning all four in the west was tried: the south-western fort then won 12 matches in 104 (tools/rival-lab.ts), because
 *  the other three are what it lives on */
const LEAN = new Set(["pawn"]);
/** (RB38.1) and the two in the south-west have none bare, and the lorry, up north, sheds two things now, not eight (at eight it was worth $370 a match to each northern fort and $100 to each southern one): with the minute of selling between rounds gone, each sale is ten metres further for the southern forts (PENNY's counter
 *  faces north) */
const FULL = new Set(["battery", "reel"]);
/** Which places stand empty this match (a sixth of each shop's), so no two matches look the same. Never a shop's big piece, a car's wheel or a tool chest's load. */
export function vacancies(spawns: readonly LootSpawn[], random: () => number): Set<LootSpawn> {
  const shops = new Map<string, LootSpawn[]>(), empty = new Set<LootSpawn>();
  for (const s of spawns) if (slotOf(s) && !s.centre && !s.chest && !s.drop && !isBig(s.kind) && s.hoist === undefined) { const l = shops.get(s.shop); if (l) l.push(s); else shops.set(s.shop, [s]); }
  for (const l of shops.values()) for (let i = THIN.has(l[0].shop) ? Math.floor(l.length / 3) : LEAN.has(l[0].shop) ? 3 : FULL.has(l[0].shop) ? 0 : l.length >= 4 ? Math.max(1, Math.floor(l.length / 6)) : 0; i > 0; i--) empty.add(l.splice(Math.floor(random() * l.length), 1)[0]);
  // (RB38.2) and a fifth of the prize places in a shop with several
  const big = new Map<string, LootSpawn[]>(); for (const s of spawns) if (slotOf(s)?.prize && !s.centre && !s.drop) big.set(s.shop, [...(big.get(s.shop) ?? []), s]);
  for (const l of big.values()) for (let i = Math.round(l.length * BARE); i > 0 && l.length > 1; i--) empty.add(l.splice(Math.floor(random() * l.length), 1)[0]);
  return empty;
}
/** A whole morning's stock for these places (the match's opening, and the simulator's) */
export function fillAll(spawns: readonly LootSpawn[], rnd: () => number, bare: ReadonlySet<string> = new Set()): Map<LootSpawn, number> {
  const out = new Map<LootSpawn, number>(), there: Record<string, number[]> = {};
  // (in a shuffled order: the caps must not favour whichever end of the shop is listed first)
  const order = spawns.filter((s) => slotOf(s)); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  for (const s of order) { if (s.main && bare.has(s.shop)) { out.set(s, NOTHING); continue; } const k = rollSlot(slotOf(s)!, (there[s.shop] ??= []), rnd); if (k !== NOTHING) there[s.shop].push(k); out.set(s, k); } // (NOTHING: the place is bare this morning)
  return out;
}

/** (RB37) THE STAPLES: what a fort needs whole is always about, whoever has been in. At least this many of each stand in the shops every morning (the count is of anything on that want's list) */
export const STAPLES: { level: number; least: number; stock: readonly string[] }[] = [{ level: 2, least: 6, stock: ["power_drill", "impact_driver"] }, { level: 3, least: 5, stock: ["angle_grinder", "nail_gun"] }];
/** (RB37) FELL OFF A LORRY: where the pile is, what sort of thing lies in each place, and what stood there first. (RB38.2) It was up north until the prizes went into the small
 *  shops: the south-western fort then won 9 matches in 120. It lies along RIVET's own wall now, across the road from both southern forts and nearest the one with least: two small things, and one worth dragging home.
 *  (RB39) And north again: STAN'S, SNIP HAPPENS, SOLE SURVIVOR and FLASH all went where the south and the east had least, and the north-western fort then won 3 matches in 52. With it behind that fort, the south-western one won 5 in 39 instead: so it lies between the two western ones, on the avenue: on the south pavement, because from the north one the north-western fort had most of it.
 *  (RB39.2) Twenty metres on, round the corner of the roundabout. In 288 matches on 60 seeds, with the four characters changing seats, the two western forts shared it equally and the north-western one, which also has CHEAP THRILLS and the pawnbroker, won 94 to the others' 59 to 71. The same 96 matches with it here: 24, 21, 25, 26 (`tools/fair-lab.ts`). Don't move it for less evidence than that */
export const DROP = { x: -44.2, z: -32.4, places: [[-0.8, 0.08, "power"], [0.8, -0.08, "power"], [3.2, 0, "heavy"]] as [number, number, string][], first: ["power_drill", "angle_grinder", "air_compressor"] };
/** the places to change, and to what: ordinary things in the wanted thing's own shop and department first, then anywhere else in that shop it fits. `list`: what stands in each open place now */
export function staples(list: readonly { slot: Slot; kind: number }[], count: (level: number) => number, fits: (level: number, kind: number) => boolean, rnd: () => number): Map<number, number> {
  const out = new Map<number, number>(); for (const s of STAPLES) { let n = count(s.level), turn = Math.floor(rnd() * s.stock.length);
    for (let guard = 0; n < s.least && guard < 40; guard++) { const id = s.stock[turn++ % s.stock.length], kind = kindOf(id), g = LIST.find((x) => x.id === id)!, spare = list.map((x, i) => ({ x, i })).filter(({ x, i }) => !out.has(i) && x.slot.shop === g.shop && LOOT[x.kind].rarity <= 1 && !STAPLES.some((t) => fits(t.level, x.kind)) && facing(x.slot, kind) !== null), own = spare.filter(({ x }) => x.slot.dept === g.dept), from = own.length ? own : spare;
      if (!from.length) continue; out.set(from[Math.floor(rnd() * from.length)].i, kind); n++; } }
  return out;
}
