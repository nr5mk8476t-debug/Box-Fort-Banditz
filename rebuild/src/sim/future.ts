// RB29.2: THE FINISHED CITY, IN STAND-INS. Blake: can the game carry five more shops in each class, four landmarks and everything else that is coming? Rather
// than guess, `?future=1` opens every plot that is waiting (with the older floor plans), adds the shops that are missing, and turns the four landmarks into
// halls you can walk into. Each is stuffed to the FULL allowance a finished one would get (budget.ts ALLOW): detail, loot and staff. It is a load test,
// not a design: nothing here is meant to be looked at, and none of it is in the ordinary game.
import type { Decor, Fixture, LootSpot, ShopPlan } from "./shops.js";
type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
const g = globalThis as unknown as G;
export const FUTURE: boolean = (typeof g.location?.search === "string" ? new URLSearchParams(g.location.search).get("future") : g.process?.env?.BFB_FUTURE) === "1";
/** what a stand-in is filled up to: triangles inside (a decor box is 12, or 24 with its outline), things to take, and people */
export const FILL = { low: { tris: 80_000, loot: 26 }, mid: { tris: 80_000, loot: 26 }, high: { tris: 100_000, loot: 26 }, hall: { tris: 200_000, loot: 45 } };

/** the same shop at the detail of a finished one */
export function stuffed(p: ShopPlan, to = FILL[p.tier]): ShopPlan {
  const decor: Decor[] = [...(p.decor ?? [])], loot: LootSpot[] = [...p.loot], F = p.fixtures.filter((f) => f.kind !== "wall" && !f.y && f.h > 0.6 && f.w * f.d < 40), room = F.reduce((n, f) => n + (f.w + f.d) * 2 * f.h, 0) || 1, boxes = Math.round(to.tris / 16);
  const PAINT = [0x8e2f2a, 0x2c5f5c, 0xc08a3a, 0x34496e, 0x5a3a5e, 0x3f6a45, 0xb8a070, 0x7a4a34];
  const inner: [number, Fixture, number][] = [];
  F.forEach((f, i) => { // goods on every face of every fixture, two thirds of them plain and a third with an outline
    const n = Math.round((boxes * (f.w + f.d) * 2 * f.h) / room), round = 2 * (f.w + f.d), rows = Math.max(1, Math.round(f.h / 0.34)), per = Math.max(1, Math.ceil(n / rows)), s = Math.min(0.26, (round / per) * 0.8);
    for (let k = 0; k < n; k++) { let t = ((k % per) / per) * round; const y = 0.05 + (Math.floor(k / per) * f.h) / rows, side = t < f.w ? 0 : (t -= f.w) < f.d ? 1 : (t -= f.d) < f.w ? 2 : ((t -= f.w), 3), a = 0.1;
      const uu = side === 1 ? f.u + f.w : side === 3 ? f.u - a : f.u + Math.min(t, f.w - s), vv = side === 0 ? f.v - a : side === 2 ? f.v + f.d : f.v + Math.min(t, f.d - s); if (uu < 0.1 || vv < 0.1 || uu > p.W - 0.25 || vv > p.D - 0.25) { inner.push([k, f, i]); continue; } // (not through the shop's wall)
      decor.push({ u: uu, v: vv, w: side % 2 ? a : s, d: side % 2 ? s : a, y, h: Math.min(0.28, (f.h / rows) * 0.85), color: PAINT[(k * 7 + i) % PAINT.length], ink: k % 3 === 0 }); } });
  for (const [k, f, i] of inner) decor.push({ u: f.u + 0.1 + ((k * 0.37) % Math.max(0.1, f.w - 0.35)), v: f.v + 0.1 + ((k * 0.23) % Math.max(0.1, f.d - 0.35)), w: 0.16, d: 0.16, y: f.h + 0.01, h: 0.2, color: PAINT[(k + i) % PAINT.length], ink: k % 3 === 0 }); // (what would have faced the wall goes on top, so the count is the same)
  for (let k = 0; loot.length < to.loot && F.length; k++) { const f = F[k % F.length], q = Math.floor(k / F.length); loot.push({ u: f.u + f.w * (0.2 + 0.3 * (q % 3)), v: f.v + f.d * (0.25 + 0.5 * (Math.floor(q / 3) % 2)), y: f.h + 0.02, item: p.loot[k % p.loot.length].item, optional: true }); }
  const at = (u: number, v: number, name: string) => ({ u, v, face: [0, -1] as [number, number], name });
  return { ...p, decor, loot, guard: p.guard ?? at(p.W * 0.3, 1.2, "a stand-in guard"), cashier: p.cashier ?? at(p.W * 0.6, 1.2, "a stand-in cashier") };
}
/** a landmark: one enormous hall of display islands, with a floor of its own */
function hall(id: string, name: string, W: number, D: number, items: string[]): ShopPlan {
  const fixtures: Fixture[] = [], loot: LootSpot[] = [];
  for (let u = 3; u < W - 4; u += 6) for (let v = 5; v < D - 4; v += 5) { fixtures.push({ kind: "island", u, v, w: 2.4, d: 1.4, h: 1.0, label: "STAND-IN" }); if (loot.length < FILL.hall.loot) loot.push({ u: u + 1.2, v: v + 0.7, y: 1.02, item: items[loot.length % items.length] }); }
  const post = (u: number, v: number, n: string) => ({ u, v, face: [0, -1] as [number, number], name: n });
  return stuffed({ id, name, tier: "high", kind: "landmark", layout: "one hall", W, D, doors: [{ side: "front", at: W / 2, w: 5, kind: "entrance", name: "entrance" }, { side: "front", at: W * 0.15, w: 3, kind: "entrance", name: "second entrance" }], fixtures, loot, centre: loot[0], joke: "STAND-IN",
    keeper: post(W / 2 + 4, 2, "a stand-in keeper"), guard: post(W * 0.25, D / 2, "a stand-in guard"), hand: post(W * 0.75, D / 2, "a stand-in guard"), manager: post(W / 2, D - 2, "a stand-in guard"), cashier: post(W / 2 - 4, 2, "a stand-in clerk"), staff: [], shed: 9, paint: 0x6a3028 } as ShopPlan, FILL.hall);
}
const POSH = ["sculptural_lamp", "designer_chair", "premium_fittings", "designer_cabinet"];
/** the four landmarks, and where each one's front corner stands: see PlacedShop */
export const HALLS: { plan: ShopPlan; xEast: number; zFront: number; turn: 0 | 1 | 2 | 3 }[] = FUTURE ? [
  { plan: hall("museum", "THE DUSTY RELIC", 74, 31, POSH), xEast: 94, zFront: 137, turn: 2 }, { plan: hall("bank", "THE BIG PIGGY BANK", 31, 31, POSH), xEast: -168.5, zFront: 137, turn: 2 },
  { plan: hall("casino", "LUCKY DUCK CASINO", 64, 31, POSH), xEast: 137, zFront: -104, turn: 1 }, { plan: hall("ballet", "THE BANKRUPT BALLET", 68, 31, POSH), xEast: -137, zFront: -168.5, turn: 3 },
  { plan: stuffed({ ...hall("hotel", "THE FIFTEENTH SHOP", 30, 22, POSH), decor: undefined, tier: "high" } as ShopPlan), xEast: 50, zFront: -142, turn: 0 }, // (the reserved plots hold fourteen; the fifteenth stands on the hotel's)
] : [];
