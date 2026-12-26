// RB37: what the NIGHT SHIFT costs the host: day against night, then night with everybody wanted, then night with a break-in at every fort. Four players walking about.
// Usage (rebuild/): BFB_MAP=city BFB_SQUARE=1 npx tsx tools/night-bench.ts     Runs on RB36 too (it has no night shift), for a before and after. A step has 16.7 ms.
import { Sim } from "../src/sim/sim.js"; import { CLOCK } from "../src/sim/clock.js"; import { YARD } from "../src/sim/scene.js"; import { fortFrame } from "../src/sim/forts.js"; import { encodeSnapshot } from "../src/net/codec.js";
type Any = Record<string, any>;
const run = (name: string, night: boolean, heat: number, raid: boolean) => {
  Object.assign(CLOCK, { day: night ? 1 : 900, night: 900, prep: 5, start: 0, rounds: 2 }); const sim = new Sim(5) as Sim & Any; for (const n of ["A", "B", "C", "D"]) sim.addPlayer(n);
  const P = (s: number) => sim.players.get(s)!, ms: number[] = []; let police = 0, on = false; { const c = sim.cops as Any, was = c.step.bind(c); c.step = (...a: any[]) => { const t = performance.now(), r = was(...a); if (on) police += performance.now() - t; return r; }; }
  for (let t = 0; t < 60 * 45; t++) {
    for (let s = 0; s < 4; s++) { const p = P(s), m = p.move; p.jailT = 0; p.heat = heat; if (t % 600 === 0) { const a = s * 1.57 + t; m.x = Math.sin(a) * 60; m.z = Math.cos(a) * 60; m.y = 0; m.knockT = 0; } if (raid && t % 420 === 5) { const [x, z] = fortFrame(YARD.forts[(s + 1) % 4]).at(0, 10); m.x = x; m.z = z; m.y = 0; sim.grant?.(s, (s + 1) % 4, 6); } sim.pushInput(s, { seq: t + 1, mx: 0, mz: 1, yaw: raid && t % 420 < 200 ? Math.atan2(YARD.forts[(s + 1) % 4].x - m.x, YARD.forts[(s + 1) % 4].z - m.z) : t / 90 + s, pitch: 0, sprint: true }); }
    on = t > 900; const a = performance.now(); sim.step(); const d = performance.now() - a; sim.drainEvents(); if (on) ms.push(d);
  }
  ms.sort((a, b) => a - b); const q = (p: number) => ms[Math.min(ms.length - 1, Math.floor(ms.length * p))].toFixed(3); console.log(`| ${name} | ${sim.cops.about ?? sim.cops.list.filter((c: Any) => c.mode !== 8 && !(c.car >= 0)).length} | ${q(0.5)} | ${q(0.99)} | ${ms[ms.length - 1].toFixed(2)} | ${(police / ms.length).toFixed(3)} | ${encodeSnapshot(sim, 0, false).byteLength} |`);
};
console.log("| | police about | step, middle (ms) | 99% | worst | of that, police | snapshot (bytes) |\n|---|---|---|---|---|---|---|");
run("(warming up)", false, 0, false); run("day", false, 0, false); run("night", true, 0, false); run("night, four players on three stars", true, 6, false); run("night, everybody breaking in", true, 0, true);
