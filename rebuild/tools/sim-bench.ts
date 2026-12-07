// What the rules cost the host's CPU (RB5): run `npx tsx tools/sim-bench.ts` from rebuild/. Times one simulation step
// of the real yard with four players moving, for: nothing loose; then 10, 40 and 85 things in the air or bouncing at
// once (the worst case: every stocked thing in the map thrown together). Also the bytes a snapshot takes in each case.
// Run under tsx these are upper bounds (it defeats some of V8's optimisations); the browser is faster.
import { Sim, ItemState } from "../src/sim/sim.ts";
import { encodeSnapshot } from "../src/net/codec.ts";

function run(loose: number) {
  const sim = new Sim(5);
  for (let i = 0; i < 4; i++) sim.addPlayer("P" + i);
  let seq = 0;
  const step = (n: number) => {
    for (let t = 0; t < n; t++) {
      for (const p of sim.players.values()) sim.pushInput(p.slot, { seq: seq + 1, mx: 0, mz: 1, yaw: (t / 90) * (p.slot + 1), pitch: 0, sprint: t % 200 > 100, jump: t % 97 === 0, crouch: false, dodge: false });
      seq++;
      sim.step();
      sim.drainEvents();
    }
  };
  step(120);
  const toss = () => { let n = 0; for (const it of sim.items) { if (n >= loose || it.state !== ItemState.World) continue; it.rest = false; it.vx = (n % 7) - 3; it.vz = (n % 5) - 2; it.vy = 6 + (n % 4); it.by = -1; n++; } };
  let ms = 0, bytes = 0, ticks = 0, snaps = 0;
  for (let round = 0; round < 12; round++) {
    toss();
    const t0 = performance.now();
    step(90);
    ms += performance.now() - t0; ticks += 90;
    for (let k = 0; k < 30; k++) { bytes += encodeSnapshot(sim, 0, false).byteLength; snaps++; }
  }
  const moving = sim.items.filter((i) => i.state === ItemState.World && !i.rest).length;
  return { loose, usPerTick: (ms / ticks) * 1000, snapBytes: Math.round(bytes / snaps), stillMoving: moving, problems: sim.check().length };
}
run(10); // warm up
console.log("| Loose things thrown at once | Host step | Share of a 16.7 ms tick | Snapshot (just after) |\n|---|---|---|---|");
for (const n of [0, 10, 40, 85]) { const r = run(n); console.log(`| ${n} | ${r.usPerTick.toFixed(0)} µs | ${(r.usPerTick / 16667 * 100).toFixed(1)}% | ${r.snapBytes} bytes |`); }
