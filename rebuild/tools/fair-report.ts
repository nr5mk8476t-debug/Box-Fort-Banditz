// RB37: is every corner of the square as good as the next? Walks from each fort's gate to every open shop, the counters, SHIFTY PETE, by the police's own map of the city, and what stands
// in each shop of a morning.   BFB_MAP=city BFB_SQUARE=1 npx tsx tools/fair-report.ts
import { Sim, ItemState } from "../src/sim/sim.ts";
import { PLACED, YARD, yardArena } from "../src/sim/scene.ts";
import { toWorld } from "../src/sim/shops.ts";
import { Nav } from "../src/sim/cops.ts";
import { fortFrame } from "../src/sim/forts.ts";
import { LOOT } from "../src/sim/loot.ts";
import { fitsWant, goodsOf } from "../src/sim/wealth.ts";
import { CORNER } from "../src/sim/square.ts";

type P2 = [number, number];
const nav = new Nav(yardArena(), YARD.half), names = CORNER.map(([x, z]) => (z > 0 ? "north" : "south") + "-" + (x < 0 ? "west" : "east"));
const SEEDS = 24, shops = PLACED.filter((s) => !s.plan.civic), stock = shops.map(() => ({ cash: 0, n: 0, goods: [0, 0, 0] }));
for (let k = 1; k <= SEEDS; k++) {
  const sim = new Sim(k * 7, yardArena());
  shops.forEach((s, j) => {
    const a = toWorld(s, 0, 0), b = toWorld(s, s.plan.W, s.plan.D), e = stock[j];
    for (const i of sim.items) {
      if (i.state !== ItemState.World || LOOT[i.kind].cash <= 0) continue;
      if (i.x < Math.min(a[0], b[0]) - 0.5 || i.x > Math.max(a[0], b[0]) + 0.5 || i.z < Math.min(a[1], b[1]) - 0.5 || i.z > Math.max(a[1], b[1]) + 0.5) continue;
      e.n++; e.cash += LOOT[i.kind].cash; [2, 3, 4].forEach((lv, g) => { if (fitsWant(goodsOf(lv)[0], i.kind)) e.goods[g]++; });
    }
  });
}
const walk = (from: P2, to: P2): number => { let p = from, n = 0; const w = nav.path(from[0], from[1], to[0], to[1]); if (!w) return NaN; for (const q of w) { n += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q as P2; } return n; };
const gates = YARD.forts.map((f) => fortFrame(f).at(0, 9) as P2), m = (x: number) => x.toFixed(0) + " m", avg = (x: number, d = 0) => (x / SEEDS).toFixed(d);
console.log(["shop", "a morning's stock", ...names].join(" | "));
const rows = shops.map((s, j) => {
  const o = 1.2, at = s.plan.doors.map((d) => toWorld(s, d.side === "left" ? -o : d.side === "right" ? s.plan.W + o : d.at, d.side === "front" ? -o : d.side === "back" ? s.plan.D + o : d.at) as P2), e = stock[j];
  const d = gates.map((g) => Math.min(...at.map((a) => walk(g, a)).filter((x) => !Number.isNaN(x))));
  console.log([`${s.plan.name} (${s.plan.tier})`, `${avg(e.n)} things, $${avg(e.cash)}; drills ${avg(e.goods[0], 1)}, building gear ${avg(e.goods[1], 1)}, treasures ${avg(e.goods[2], 1)}`, ...d.map(m)].join(" | ")); return d;
});
for (const [name, p] of [["PENNY", YARD.sellPad], ["SCRAPPY STEVE", YARD.scrapPad!], ["DODGY DAVE", YARD.buildPad!], ["BARRY", YARD.buyPad!], ["SHIFTY PETE", YARD.tricksPad!]] as const) console.log([name, "", ...gates.map((g) => m(walk(g, [p.x, p.z])))].join(" | "));
console.log("\nnearest shop:", names.map((n, i) => `${n} ${m(Math.min(...rows.map((r) => r[i])))}`).join(", "));
console.log("money within reach (each shop's stock over its distance + 40 m):", names.map((n, i) => `${n} ${rows.reduce((t, r, j) => t + stock[j].cash / SEEDS / (r[i] + 40), 0).toFixed(1)}`).join(", "));
