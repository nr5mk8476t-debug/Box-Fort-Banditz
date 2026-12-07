// How the character moves, in numbers (RB5): run `npx tsx tools/move-report.ts` from rebuild/. Everything is measured
// with the real rules in THE GYM (test/gym.ts), so a change to a tuning number shows up here before anyone plays it.
import { Gym, GYM, KIND, GX, GZ } from "../test/gym.ts";
import { throwSpeed } from "../src/sim/sim.ts";
import { LOOT } from "../src/sim/loot.ts";
import { PLAYER } from "../../shared/src/constants.ts";

const f = (v: number, d = 2) => v.toFixed(d);
const rows: string[] = [];
const row = (what: string, value: string, note = "") => rows.push(`| ${what} | ${value} | ${note} |`);
const N = 0; // facing north (+z)

// ---- starting, stopping, turning
{
  const g = new Gym(); g.place(0, 0, -15, N);
  let t = 0; while (g.speed(0) < PLAYER.walkSpeed * 0.98 && t < 120) { g.run(1, { 0: () => ({ mz: 1 }) }); t++; }
  row("Standing to walking speed", `${f(t / 60)} s`, `${f(PLAYER.walkSpeed)} m/s`);
  const z0 = g.at(0).z; t = 0; while (g.speed(0) > 0.05 && t < 120) { g.run(1); t++; }
  row("Walking to a stop", `${f(t / 60)} s, ${f(g.at(0).z - z0)} m`, "");
}
{
  const g = new Gym(); g.place(0, 0, -15, N);
  let t = 0; while (g.speed(0) < PLAYER.sprintSpeed * 0.98 && t < 240) { g.run(1, { 0: () => ({ mz: 1, sprint: true }) }); t++; }
  row("Standing to a full sprint", `${f(t / 60)} s`, `${f(PLAYER.sprintSpeed)} m/s`);
  const z0 = g.at(0).z; t = 0; while (g.speed(0) > 0.05 && t < 120) { g.run(1); t++; }
  row("Sprint to a stop (the skid)", `${f(t / 60)} s, ${f(g.at(0).z - z0)} m`, "");
  g.seconds(1, { 0: () => ({ mz: 1, sprint: true }) });
  t = 0; while (g.move(0).vz > -PLAYER.walkSpeed * PLAYER.backwardFactor * 0.95 && t < 240) { g.run(1, { 0: () => ({ mz: -1 }) }); t++; }
  row("Full sprint to backing away", `${f(t / 60)} s`, "");
  const g2 = new Gym(); g2.place(0, 0, -15, N); g2.seconds(1.5, { 0: () => ({ mz: 1, sprint: true }) });
  t = 0; while (Math.abs(g2.move(0).vx) < PLAYER.sprintSpeed * 0.9 && t < 240) { g2.run(1, { 0: () => ({ mz: 1, sprint: true, yaw: Math.PI / 2 }) }); t++; }
  row("A 90 degree turn at a sprint", `${f(t / 60)} s`, "to 90% of full speed the new way");
}
// ---- the jump
{
  const g = new Gym(); g.place(0, 0, -15, N);
  let top = 0, t = 0; g.run(1, { 0: () => ({ jump: true }) });
  while (!g.move(0).grounded && t < 200) { g.run(1); top = Math.max(top, g.at(0).y); t++; }
  row("Jump", `${f(top)} m high, ${f((t + 1) / 60)} s in the air`, "");
  const g2 = new Gym(); g2.place(0, 0, -15, N); g2.seconds(1.5, { 0: () => ({ mz: 1, sprint: true }) });
  const z0 = g2.at(0).z; g2.run(1, { 0: () => ({ mz: 1, sprint: true, jump: true }) }); t = 0;
  while (!g2.move(0).grounded && t < 200) { g2.run(1, { 0: () => ({ mz: 1, sprint: true }) }); t++; }
  row("A running jump", `${f(g2.at(0).z - z0)} m long`, "");
}
// ---- the belly slide
const slide = (runFor: number, sprint: boolean) => {
  const g = new Gym(); g.place(0, 0, -18, N);
  g.seconds(runFor, { 0: () => ({ mz: 1, sprint }) });
  const v0 = g.speed(0), z0 = g.at(0).z;
  g.run(1, { 0: () => ({ mz: 1, sprint, crouch: true }) });
  const v1 = g.speed(0); let t = 1;
  while (g.move(0).slideT > 0 && t < 200) { g.run(1, { 0: () => ({ crouch: false }) }); t++; }
  return { v0, v1, dist: g.at(0).z - z0, t: t / 60, started: g.took("slip").length === 0 && v1 > v0 };
};
{
  const a = slide(1.5, true); row("Belly slide from a full sprint", `${f(a.dist)} m in ${f(a.t)} s`, `in at ${f(a.v0)} m/s, dive at ${f(a.v1)}`);
  const b = slide(0.22, true); row("Belly slide from a short run-up", `${f(b.dist)} m in ${f(b.t)} s`, `in at ${f(b.v0)} m/s, dive at ${f(b.v1)}`);
  const c = slide(0.05, true); row("The flop (sprint + crouch from nearly standing)", `${f(c.dist)} m in ${f(c.t)} s`, `in at ${f(c.v0)} m/s, flop at ${f(c.v1)}`);
  const g = new Gym(); g.place(0, 0, GYM.wallZ - 9, N); g.seconds(0.7, { 0: () => ({ mz: 1, sprint: true }) }); g.run(1, { 0: () => ({ mz: 1, sprint: true, crouch: true }) });
  let t = 0; while (!g.took("bonk").length && t < 120) { g.run(1); t++; }
  const back = g.speed(0); let u = 0; while (g.move(0).stumbleT > 0 && u < 200) { g.run(1); u++; }
  row("Belly slide into a wall", g.took("bonk").length ? `bonk: bounced back at ${f(back)} m/s, dazed ${f(u / 60)} s` : "NO BONK", `stopped ${f(GYM.wallZ - g.at(0).z)} m from the wall`);
}
// ---- throwing
for (const [name, kind] of [["a can of beans (pocket)", KIND.can], ["the toaster (hands)", KIND.toaster], ["THE GOLDEN DUCK (heave)", KIND.duck], ["the washer (drag)", KIND.washer]] as const) {
  for (const c of [0, 1]) {
    const g = new Gym(); g.place(0, 0, -15, N);
    const it = g.give(0, kind);
    g.do(0, { k: "throw", c, yaw: N, pitch: 0, pocket: true });
    let t = 0, top = 0; g.run(1);
    const first = it.z - GZ - g.at(0).z;
    while (!it.rest && t < 900) { g.run(1); top = Math.max(top, it.y); t++; }
    row(`Throw ${name}, ${c ? "full wind-up" : "a tap"}`, `${f(Math.hypot(it.x - GX, it.z - GZ + 15))} m, at rest after ${f(t / 60)} s`, `leaves at ${f(throwSpeed(kind, c))} m/s, ${f(first)} m in front; peak ${f(top)} m; ${LOOT[kind].carry}`);
  }
}
console.log("| What | Measured | Notes |\n|---|---|---|\n" + rows.join("\n"));
