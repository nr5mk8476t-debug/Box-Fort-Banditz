// RB22.7: the two things the measurements changed. (1) Staff find their way with `way` (A*), not the floorplan
// checker's `path`: it must open the same squares and find a way as short. (2) A cop on his beat is sent four times
// a second, not twenty: a player's machine must still know where every cop is, and at once when one is after them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAP, PLACED } from "../src/sim/scene.ts";
import { gridOf, makeGrid, path, way, cellOf, BODY, CELL } from "../src/sim/shopcheck.ts";
import { makeRng } from "../src/sim/sim.ts";
import { Match } from "./harness.ts";

test("`way` finds a way wherever `path` does, never a longer one to speak of, in every shop", () => {
  let pairs = 0, found = 0;
  for (const s of PLACED) {
    const g = gridOf(s.plan), rnd = makeRng(7 + pairs);
    assert.equal(g, gridOf(s.plan), "a plan's grid is made once");
    assert.deepEqual(Array.from(g.clear.slice(0, 500)), Array.from(makeGrid(s.plan).clear.slice(0, 500)));
    for (let k = 0; k < 14; k++) {
      const a = cellOf(g, rnd() * s.plan.W, rnd() * s.plan.D), b = cellOf(g, rnd() * s.plan.W, rnd() * s.plan.D);
      const old = path(g, a, b, BODY * 0.8, undefined, 1.0), cells = way(g, a, b, BODY * 0.8, 1.0);
      pairs++;
      assert.equal(!!cells, old.ok, `${s.plan.name}: one finds a way and the other doesn't`);
      if (!cells) continue;
      found++;
      let len = 0; for (let i = 1; i < cells.length; i++) len += (Math.abs((cells[i] % g.w) - (cells[i - 1] % g.w)) && Math.abs(Math.floor(cells[i] / g.w) - Math.floor(cells[i - 1] / g.w)) ? 1.414 : 1) * CELL;
      assert.ok(len <= old.length * 1.02 + 0.05, `${s.plan.name}: ${len.toFixed(2)} m against ${old.length.toFixed(2)} m`);
      assert.ok(cells[0] === a && cells[cells.length - 1] === b);
    }
  }
  assert.ok(found > PLACED.length * 4, `${found} of ${pairs} pairs have a way`);
});

test("cops on their beats, sent four times a second: a player's machine is never far out, and a cop who is after you is sent every time", { skip: MAP !== "city" }, () => {
  const m = new Match(4), c = m.join("A", 55);
  m.seconds(2);
  const sim = m.host.sim;
  let worst = 0, n = 0;
  for (let i = 0; i < 60 * 12; i++) {
    m.run(1);
    for (const cop of sim.cops.list) { if (cop.mode !== 0) continue; const v = c.cops.get(cop.id); if (!v) continue; n++; worst = Math.max(worst, Math.hypot(v.x - cop.x, v.z - cop.z)); }
  }
  assert.ok(n > 1000, "the machine knows the cops");
  // (a walk of 3 m/s heard a quarter of a second late, plus the 55 ms on the wire: under a metre and a bit)
  assert.ok(worst < 1.5, `at most ${worst.toFixed(2)} m out`);
  // a chase: sent with every snapshot
  const p = sim.players.get(0)!; p.heat = 3;
  m.seconds(4);
  const after = sim.cops.list.filter((x) => x.mode !== 0 && x.mode !== 8);
  assert.ok(after.length > 0, "somebody is coming");
  let chase = 0;
  for (let i = 0; i < 120; i++) { p.heat = 3; m.run(1); for (const cop of after) { if (cop.mode === 0 || cop.mode === 8) continue; const v = c.cops.get(cop.id)!; chase = Math.max(chase, Math.hypot(v.x - cop.x, v.z - cop.z)); } }
  assert.ok(chase < 1.6, `a cop on the move is ${chase.toFixed(2)} m out at most`);
});
