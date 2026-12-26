// RB33.1: what a night of Fort Wars costs the HOST: four level 6 forts, every trap, sixty things banked in each, two thieves always at it, loose loot raining on every plot, people running into traps.
// Usage (rebuild/): BFB_MAP=city BFB_SQUARE=1 npx tsx tools/fortwar-bench.ts     Runs on older commits too, for a before and after.
import { Sim } from "../src/sim/sim.js"; import { CLOCK } from "../src/sim/clock.js"; import { YARD } from "../src/sim/scene.js"; import { fortFrame } from "../src/sim/forts.js"; import { kindOf, LOOT } from "../src/sim/loot.js"; import { liftable, onShow } from "../src/sim/raid.js";
Object.assign(CLOCK, { day: 1, night: 400, prep: 5, start: 0, rounds: 2 });
const KINDS = ["power_drill", "claw_hammer", "guitar", "nail_box", "padlock", "cowbell", "toy_car", "amplifier"].map(kindOf);
for (const [name, busy] of [["an empty night", false], ["Fort Wars", true]] as const) {
  const sim = new Sim(5); for (const n of ["A", "B", "C", "D"]) sim.addPlayer(n); let seq = 0, rec = 50000; const P = (s: number) => sim.players.get(s)!;
  if (busy) for (let s = 0; s < 4; s++) { sim.setFort(s, 6); (sim.snares as number[])[s] = 15; for (let i = 0; i < 60; i++) P(s).bank.push({ id: ++rec, kind: KINDS[i % KINDS.length], serial: ++sim.serials }); } sim.stashRev++;
  const loose = sim.items.filter((i) => i.state === 0 && !i.cart && LOOT[i.kind].shop === "rivet").slice(0, 32), ms: number[] = [];
  for (let t = 0; t < 60 * 40; t++) {
    if (busy && t > 80) { if (t % 600 === 81) for (const s of [1, 2, 3]) (sim as unknown as { grant?(a: number, b: number, c: number): void }).grant?.(s, 0, 60); // (RB37: a fort is locked)
      if (t % 20 === 0) { const it = loose[(t / 20) % loose.length], f = YARD.forts[(t / 20) % 4]; if (it.state === 0) { it.x = f.mat.x + ((t / 20) % 5) * 0.3; it.z = f.mat.z; it.y = 1.5; it.rest = false; it.moved = sim.tick; } }
      if (t % 330 === 1) for (const s of [1, 2]) { sim.raided.fill(0); const show = liftable(6, 0, YARD.forts[0], onShow(P(0).bank)), at = show[s]; const m = P(s).move; m.x = at.at.x + 0.9; m.z = at.at.z; m.y = 0; m.knockT = m.immuneT = 0; sim.action(s, { seq: ++seq, k: "lift", ids: [0, s, at.kind] } as never); }
      if (t % 200 === 7) { const m = P(3).move, [x, z] = fortFrame(YARD.forts[0]).at(0, 9); m.x = x; m.z = z; m.y = 0; m.knockT = m.immuneT = 0; }
    }
    for (let s = 0; s < 4; s++) sim.pushInput(s, { seq: t + 1, mx: 0, mz: busy && s === 3 ? 1 : 0, yaw: Math.atan2(YARD.forts[0].x - P(3).move.x, YARD.forts[0].z - P(3).move.z), pitch: 0 });
    const a = performance.now(); sim.step(); const d = performance.now() - a; sim.drainEvents(); if (t > 600) ms.push(d);
  }
  ms.sort((a, b) => a - b); const q = (p: number) => ms[Math.floor(ms.length * p)].toFixed(3); console.log(`${name}: middle ${q(0.5)} ms a step, 95% ${q(0.95)}, 99% ${q(0.99)}, worst ${ms[ms.length - 1].toFixed(2)} (a step has 16.7)`);
}
