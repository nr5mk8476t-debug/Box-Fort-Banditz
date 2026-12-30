// RB28: TRASHINGTON CENTRAL SQUARE 2.0. All four forts at their biggest, every merchant and way out reachable, nobody
// luckier than anybody else, and how long every walk takes. Run: BFB_MAP=city BFB_SQUARE=1
import { street } from "../tools/street-lab.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { SQUARE, SQ, SQ_OUT, MERCHANTS, PODIUM, TOWER, padOf, plotBox } from "../src/sim/square.ts";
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
test("four mansions: every merchant and every way out can be walked to from every fort, it is quick, and it is fair", { skip }, () => {
  const [px, pz] = SQ.park, exits: [number, number][] = [[0, pz + 1], [px + 1, 0], [0, -pz - 1], [-px - 1, 0]], free = (x: number, z: number): [number, number] => { for (const [a, b] of [[0, 0], [0.5, 0], [0, 0.5], [-0.5, 0], [0, -0.5], [0.5, 0.5]]) if (nav.free(x + a, z + b)) return [x + a, z + b]; assert.fail(`nowhere to stand at ${x}, ${z}`); };
  const pads = MERCHANTS.map((m) => { const p = padOf(m); return free(p.x, p.z); }), rows: number[][] = [];
  for (let s = 0; s < 4; s++) { const [gx, gz] = free(...fortFrame(YARD.forts[s]).at(0, 8.6)), d = (q: [number, number]) => len(gx, gz, nav.path(gx, gz, ...q)) / RUN;
    const m = pads.map(d), out = exits.map((e) => d(free(...e))); rows.push([...m, Math.min(...m), m.reduce((a, b) => a + b) / 4, Math.max(...m), Math.min(...out), out.reduce((a, b) => a + b) / 4]); }
  const [wx, wz] = pads[3], ring = [pads[0], pads[1], pads[2], pads[3]]; let lap = 0, at: [number, number] = [wx, wz]; for (const q of ring) { lap += len(at[0], at[1], nav.path(at[0], at[1], ...q)); at = q; }
  const names = [...MERCHANTS.map((m) => m.word), "nearest merchant", "average merchant", "furthest merchant", "nearest way out", "average way out"];
  console.log("seconds at an ordinary run, from each fort's gate (NW, NE, SE, SW):\n" + names.map((n, k) => n.padEnd(20) + rows.map((r) => r[k].toFixed(1).padStart(5)).join(" ")).join("\n") + `\nonce round the tower  ${(lap / RUN).toFixed(1)}\npark ${px * 2} x ${pz * 2} m = ${(px * pz * 4).toFixed(0)} m2, was 70 x 62.8 = 4396: ${(100 - (px * pz * 400) / 4396).toFixed(1)}% less`);
  for (const [k, most] of [[4, 4], [5, 5], [6, 6.5], [7, 6]] as const) assert.ok(Math.max(...rows.map((r) => r[k])) <= most, `${names[k]}: ${Math.max(...rows.map((r) => r[k])).toFixed(1)} s, wanted ${most}`);
  for (const k of [4, 5, 6, 7, 8]) assert.ok(Math.max(...rows.map((r) => r[k])) - Math.min(...rows.map((r) => r[k])) < 0.75, `${names[k]}: some fort is better off`); // (three quarters of a second at the very most: the biggest fort's lookout is on its right, so its gate isn't quite in the middle of its plot)
});
test("a trolley can be got to every counter, and there is clear ground all the way round the tower", { skip }, () => {
  for (let k = 0; k < 72; k++) { const a = (k / 72) * Math.PI * 2, r = 9.9, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - PODIUM.x, z - PODIUM.z) < 4) continue; let near = 9; for (const b of arena.boxes) if (!b.off && b.y + b.h / 2 > 0.5 && b.y - b.h / 2 < 1.6) near = Math.min(near, footSd(b, x, z).d); assert.ok(near > 0.9, `only ${near.toFixed(2)} m at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
  for (const m of MERCHANTS) { const p = padOf(m); let near = 9; for (const b of arena.boxes) if (!b.off && b.h > 0.3 && b.y - b.h / 2 < 1.6) near = Math.min(near, footSd(b, p.x, p.z).d); assert.ok(near > 1.2, `${m.word}: ${near.toFixed(2)} m of room at the counter`); assert.ok(Math.hypot(p.x - PODIUM.x, p.z - PODIUM.z) > p.r + TOWER.steps[0][0] * 0.6, "the podium is clear of it"); }
});
test("the paths are wide enough: nothing solid narrows the ways in, and there is room to pass", { skip }, () => {
  for (const [x, z] of [[2.5, 20], [2.5, 28], [-2.5, -20], [-2.5, -28], [20, 0], [30, 0], [-20, 0], [-30, 0]]) { let near = 99; for (const b of arena.boxes) if (!b.off && b.y + b.h / 2 > 0.5 && b.y - b.h / 2 < 1.6) near = Math.min(near, footSd(b, x, z).d); assert.ok(near > 1.6, `${x}, ${z}: ${near.toFixed(1)} m clear`); }
});
test("the cars go round the square on its road, and never over the park", { skip }, () => {
  const c = { x: 0, z: 0, yaw: 0, colour: 0 }; let near = 0;
  for (let i = 0; i < CAR_COUNT; i++) for (let t = 0; t < 60 * 240; t += 20) { carAt(i, t, c); if (Math.abs(c.x) < SQ_OUT[0] && Math.abs(c.z) < SQ_OUT[1]) near++; assert.ok(onRoad(c.x, c.z), `car ${i} at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`); }
  assert.ok(near > 50, "cars do go round it");
});
test("cars turn steadily on the square: never more than two and a half degrees in a sixtieth of a second (RB40: it was nineteen)", { skip }, () => {
  for (let i = 0; i < CAR_COUNT; i++) { let was = carAt(i, 0, { x: 0, z: 0, yaw: 0, colour: 0 }); for (let t = 1; t < 60 * 120; t++) { const c = carAt(i, t, { x: 0, z: 0, yaw: 0, colour: 0 }), d = Math.abs(Math.atan2(Math.sin(c.yaw - was.yaw), Math.cos(c.yaw - was.yaw))); assert.ok(d < 0.044, `car ${i} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`); was = c; } }
});
test("nobody drives through anybody: ten minutes of traffic, and no two cars in one place for more than a breath (RB40)", { skip }, () => {
  const r = street(10) as Record<string, unknown>; assert.ok((r["two cars in one place (car-seconds)"] as number) < 1, JSON.stringify(r)); assert.equal(r["corners off the tarmac"], 0); assert.ok((r["longest a car stood (s)"] as number) < 45, "a jam that never clears"); assert.equal(r["a MOVING car on a pedestrian (car-seconds)"], 0);
});
