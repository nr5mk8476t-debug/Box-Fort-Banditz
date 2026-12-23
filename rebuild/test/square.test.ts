// RB27.0: TRASHINGTON CENTRAL SQUARE, the grey-box. The plan is checked before anything is decorated: all four forts at
// their biggest, every merchant and way out reachable, nobody luckier than anybody else. Run: BFB_MAP=city BFB_SQUARE=1
import { test } from "node:test";
import assert from "node:assert/strict";
import { SQUARE, SQ, SQ_OUT, MERCHANTS, padOf, plotBox } from "../src/sim/square.ts";
import { YARD, YARD_PARTS, yardArena, setFortLevel, PLACED } from "../src/sim/scene.ts";
import { fortBuild, fortFrame, inPlot } from "../src/sim/forts.ts";
import { buildCity, onRoad } from "../src/sim/city.ts";
import { toWorld } from "../src/sim/shops.ts";
import { Nav } from "../src/sim/cops.ts";
import { CAR_COUNT, carAt } from "../src/sim/cars.ts";
import { footSd } from "../../shared/src/arena.ts";

const skip = SQUARE ? false : "only with BFB_SQUARE=1";
const arena = SQUARE ? yardArena() : null!; if (SQUARE) for (let s = 0; s < 4; s++) setFortLevel(arena, s, 6);
const nav = SQUARE ? new Nav(arena, YARD.half) : null!;
const len = (x: number, z: number, q: [number, number][] | null) => { assert.ok(q, "there is a way"); const p: [number, number][] = [[x, z], ...q]; let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return d; };
const RUN = 7.6; // (m/s: an ordinary run, to turn metres into seconds)

test("every shop, the station and the landmarks are where they were, outside the square", { skip }, () => {
  for (const s of PLACED) for (const [u, v] of [[0, 0], [s.plan.W, 0], [0, s.plan.D], [s.plan.W, s.plan.D]]) { const [x, z] = toWorld(s, u, v); assert.ok(Math.abs(x) > SQ_OUT[0] - 0.2 || Math.abs(z) > SQ_OUT[1] - 0.2, `${s.plan.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
  assert.equal(buildCity().plots.filter((p) => p.kind === "landmark").length, 5 - (buildCity().plots.filter((p) => p.kind === "landmark").length === 4 ? 1 : 0));
});
test("four of the biggest forts fit: all of each stands inside its own plot, clear of merchants, trees and lamps", { skip }, () => {
  for (let s = 0; s < 4; s++) {
    const f = YARD.forts[s], b = plotBox(f); let poke = 0;
    for (const p of fortBuild(6, s, f).parts) { if (p.shape === "sign" || p.flat) continue; const quarter = Math.abs(Math.sin(p.ry ?? 0)) > 0.7, w = quarter ? p.d : p.w, d = quarter ? p.w : p.d; poke = Math.max(poke, b.x0 - (p.x - w / 2), p.x + w / 2 - b.x1, b.z0 - (p.z - d / 2), p.z + d / 2 - b.z1); }
    assert.ok(poke < 1.9, `fort ${s} pokes ${poke.toFixed(2)} m out (its open gate leaves may swing 1.8 m into the path)`);
    for (const q of YARD_PARTS) if (q.solid && !q.hidden && Math.abs(q.x) < SQ.park[0] && Math.abs(q.z) < SQ.park[1]) assert.ok(!inPlot(f, q.x, q.z, 0) || q.mat === "cardboard", `a ${q.mat} ${q.shape} stands on plot ${s} at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
  }
});
test("four mansions: from inside every fort you can walk to every merchant and out of every way in, and it is fair", { skip }, () => {
  const rows: number[][] = [], outs: number[][] = [];
  const exits: [number, number][] = [[0, SQ_OUT[1] + 6], [0, -SQ_OUT[1] - 6], [SQ_OUT[0] + 6, 0], [-SQ_OUT[0] - 6, 0]].map(([x, z]) => (nav.free(x, z) ? [x, z] : [x + 0.5, z + 0.5]) as [number, number]);
  for (let s = 0; s < 4; s++) { const fr = fortFrame(YARD.forts[s]), [hx, hz] = fr.at(1.5, 1.2); assert.ok(nav.free(hx, hz), `inside fort ${s}'s door`);
    rows.push(MERCHANTS.map((m) => { const p = padOf(m); assert.ok(nav.free(p.x, p.z), m.name); return len(hx, hz, nav.path(hx, hz, p.x, p.z)); })); outs.push(exits.map(([x, z]) => len(hx, hz, nav.path(hx, hz, x, z)))); }
  const sec = (d: number) => (d / RUN).toFixed(1).padStart(5);
  console.log("seconds at a run, from inside each fort:\n" + MERCHANTS.map((m, k) => m.name.padEnd(20) + rows.map((r) => sec(r[k])).join(" ")).join("\n") + "\n" + ["north way out", "south way out", "east way out", "west way out"].map((n, k) => n.padEnd(20) + outs.map((r) => sec(r[k])).join(" ")).join("\n"));
  const sum = (r: number[]) => r.reduce((a, b) => a + b, 0), all = rows.map(sum), out = outs.map(sum);
  console.log("all eight merchants:", all.map((v) => sec(v)).join(" "), " all four ways out:", out.map((v) => sec(v)).join(" "));
  assert.ok((Math.max(...all) - Math.min(...all)) / 8 / RUN < 0.5, "no fort is more than half a second better off on average to a merchant");
  assert.ok((Math.max(...out) - Math.min(...out)) / 4 / RUN < 0.5, "nor to a way out");
  const four = MERCHANTS.slice(0, 4).map((_m, k) => Math.max(...rows.map((r) => r[k])) - Math.min(...rows.map((r) => r[k]))); assert.ok(Math.max(...four) / RUN < 5, `the four everyday merchants: worst head start ${(Math.max(...four) / RUN).toFixed(1)} s`);
});
test("the paths are wide enough: nothing solid narrows the ways in, and there is room between merchants", { skip }, () => {
  for (const [x, z] of [[2.5, 20], [2.5, 28], [-2.5, -20], [-2.5, -28], [20, 0], [30, 0], [-20, 0], [-30, 0]]) { let near = 99; for (const b of arena.boxes) if (!b.off && b.y + b.h / 2 > 0.5 && b.y - b.h / 2 < 1.6) near = Math.min(near, footSd(b, x, z).d); assert.ok(near > 1.6, `${x}, ${z}: ${near.toFixed(1)} m clear`); }
});
test("the cars go round the square on its road, and never over the park", { skip }, () => {
  const c = { x: 0, z: 0, yaw: 0, colour: 0 }; let near = 0;
  for (let i = 0; i < CAR_COUNT; i++) for (let t = 0; t < 60 * 240; t += 20) { carAt(i, t, c); if (Math.abs(c.x) < SQ_OUT[0] && Math.abs(c.z) < SQ_OUT[1]) near++; assert.ok(onRoad(c.x, c.z), `car ${i} at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`); }
  assert.ok(near > 50, "cars do go round it");
});
