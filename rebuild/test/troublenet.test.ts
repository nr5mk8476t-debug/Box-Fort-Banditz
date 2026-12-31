// RB42: trouble and weather over the wire. Everybody is told the same, somebody who joins late as well; nobody's own machine walks them through the lorry; and a rematch starts with a clean street and new clouds.
import { test } from "node:test"; import assert from "node:assert/strict"; import { Match } from "./harness.ts"; import { MAP } from "../src/sim/scene.ts"; import { SQUARE } from "../src/sim/square.ts"; import { CLOCK, timeOfDay } from "../src/sim/clock.ts"; import { SITES, TROUBLING, lorrySolids } from "../src/sim/trouble.ts"; import { WEATHER } from "../src/sim/wet.ts";
const skip = MAP !== "city" || !SQUARE, PLAIN = { ...CLOCK };
test("three of them, 0, 60 and 140 ms away, and a fourth who comes late: one lorry, in one place, solid on every screen; swept away for a rematch", { skip }, () => {
  TROUBLING.on = true; WEATHER.on = true; try {
    const m = new Match(5, 120, true, { rounds: 3, start: 1, day: 90, night: 30, prep: 4 }), A = m.join("A", 0), B = m.join("B", 30), C = m.join("C", 70); m.run(150); const sim = m.host.sim; assert.ok(sim.trouble); sim.trouble!.plan = []; assert.ok(sim.trouble!.start("delivery", 60, timeOfDay(sim.tick))); m.seconds(8);
    const S = sim.trouble!.on[0]; for (const c of [A, B, C]) { assert.equal(c.troubles.length, 1); assert.deepEqual([c.troubles[0].x, c.troubles[0].z, c.troubles[0].from], [S.x, S.z, S.from]); assert.equal(c.skySeed, sim.seed); }
    const D = m.join("D", 40); m.seconds(1); assert.equal(D.troubles.length, 1, "told on the way in");
    // C, a long way away, runs at the lorry from the side for three seconds: never inside it, on the host or on their own screen
    const site = SITES[S.arg], [q] = lorrySolids(S), side = site.long === "x" ? [0, 1] : [1, 0], P = sim.players.get(C.slot)!; Object.assign(P.move, { x: q.x + side[0] * 2, z: q.z + side[1] * 2, y: 0, vx: 0, vz: 0 }); m.run(40); m.goTo(2, q.x, q.z, 0.05); let least = 9, shown = 9; for (let i = 0; i < 180; i++) { m.run(1); least = Math.min(least, Math.hypot(P.move.x - q.x, P.move.z - q.z)); shown = Math.min(shown, Math.hypot(C.me.x - q.x, C.me.z - q.z)); } assert.ok(least > 1.2 && shown > 1.1, `${least.toFixed(2)} on the host, ${shown.toFixed(2)} on their screen`);
    assert.deepEqual(m.problems, []);
    m.host.rematch(); m.host.sim.trouble!.plan = []; m.seconds(3); for (const c of m.clients) { assert.equal(c.troubles.length, 0, "a clean street"); assert.equal(c.skySeed, m.host.sim.seed); }
  } finally { Object.assign(CLOCK, PLAIN); TROUBLING.on = false; WEATHER.on = false; WEATHER.force = -1; }
});
