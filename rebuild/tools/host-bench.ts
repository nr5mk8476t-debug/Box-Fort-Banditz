// RB27.1: WHAT THE HOST PAYS, on the real city: `BFB_MAP=city BFB_SQUARE=1 npx tsx tools/host-bench.ts` from rebuild/. Four players, in five
// situations up to the worst one there is: each in a DIFFERENT shop, robbing it, throwing its stock about, wanted at three stars, with the
// staff after them. One simulation step has 16.7 ms; the budget is 2. Also what a step's parts cost, and the messages to each player.
// (Run under tsx these are upper bounds: it defeats some of V8's optimisations.)
import { Sim, ItemState } from "../src/sim/sim.ts";
import { PLACED } from "../src/sim/scene.ts";
import { toWorld } from "../src/sim/shops.ts";
import { encodeSnapshot } from "../src/net/codec.ts";

type Any = Record<string, any>;
const PARTS: [string, (s: Any) => [Any, string]][] = [["pedestrians braking the cars", (s) => [s, "brakes"]], ["cars hitting players", (s) => [s, "traffic"]], ["staff", (s) => [s.staff, "step"]], ["police", (s) => [s.cops, "step"]], ["police cars", (s) => [s.squad, "step"]], ["loose things", (s) => [s, "stepLoose"]], ["slides into pedestrians", (s) => [s, "skittles"]], ["traps", (s) => [s, "traps"]], ["trolleys", (s) => [s, "carts"]], ["the forklift", (s) => [s, "forkStep"]]];
export function run(name: string, o: { shops?: boolean; loose?: number; heat?: number; ticks?: number }) {
  const sim = new Sim(5) as unknown as Sim & Any, cost: Record<string, number> = {}, times: number[] = [];
  for (let i = 0; i < 4; i++) sim.addPlayer("P" + i);
  const P = [...sim.players.values()], inside = ["rivet", "bass", "bowl", "bearly"].map((id) => PLACED.find((p) => p.plan.id === id)).filter(Boolean) as typeof PLACED;
  const put = () => { if (o.shops) P.forEach((p, i) => { const s = inside[i % inside.length], [x, z] = toWorld(s, s.plan.W / 2, s.plan.D / 2); p.move.x = x; p.move.z = z; p.move.y = 0; p.jailT = 0; }); };
  put();
  for (const [k, f] of PARTS) { const [obj, m] = f(sim); if (!obj || typeof obj[m] !== "function") continue; const old = obj[m].bind(obj); cost[k] = 0; obj[m] = (...a: any[]) => { const t = performance.now(), r = old(...a); cost[k] += performance.now() - t; return r; }; }
  let seq = 0; const N = o.ticks ?? 1500, warm = 300;
  for (let t = 0; t < N + warm; t++) {
    if (t % 180 === 0) put();
    if (o.heat) for (const p of P) p.heat = Math.max(p.heat, o.heat);
    if (o.loose && t % 60 === 0) P.forEach((p, i) => { let n = 0; for (const it of sim.items) { if (n >= o.loose! / 4) break; if (it.state !== ItemState.World || Math.hypot(it.x - p.move.x, it.z - p.move.z) > 16) continue; it.rest = false; it.vx = (n % 7) - 3; it.vz = (n % 5) - 2; it.vy = 5 + (n % 4); it.by = i; n++; } });
    for (const p of P) sim.pushInput(p.slot, { seq: seq + 1, mx: 0, mz: 1, yaw: (t / 50) * (p.slot + 1), pitch: 0, sprint: t % 200 > 100, jump: t % 97 === 0, crouch: false, dodge: false });
    if (o.shops && t % 45 === 0) for (const p of P) sim.staff.trouble?.(sim, sim.staff.shopAt(p.move.x, p.move.z), p.slot, p.move.x, p.move.z, null);
    seq++;
    if (t === warm) for (const k in cost) cost[k] = 0;
    const t0 = performance.now(); sim.step(); const d = performance.now() - t0; sim.drainEvents(); if (t >= warm) times.push(d);
  }
  times.sort((a, b) => a - b); const q = (k: number) => times[Math.min(times.length - 1, Math.floor(times.length * k))], mean = times.reduce((a, b) => a + b, 0) / times.length;
  return { name, mean, p50: q(0.5), p99: q(0.99), max: q(1), cost: Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, v / N])), bytes: encodeSnapshot(sim, 0, false).byteLength, problems: sim.check().length };
}
export const CASES: [string, Parameters<typeof run>[1]][] = [["four strolling round the square", {}], ["four in four shops", { shops: true }], ["... and wanted, three stars each", { shops: true, heat: 6 }], ["... and 40 things flying", { shops: true, heat: 6, loose: 40 }], ["... and 120 things flying", { shops: true, heat: 6, loose: 120 }]];
if (process.argv[1]?.endsWith("host-bench.ts")) {
  run("warm up", { shops: true, loose: 40, ticks: 400 });
  const rows = CASES.map(([n, o]) => run(n, o)), us = (n: number) => (n * 1000).toFixed(0);
  console.log("| Situation | Mean step | 99th | Worst | Of 16.7 ms | Snapshot |\n|---|---|---|---|---|---|");
  for (const r of rows) console.log(`| ${r.name} | ${us(r.mean)} µs | ${us(r.p99)} µs | ${(r.max).toFixed(1)} ms | ${((r.mean / 16.667) * 100).toFixed(1)}% | ${r.bytes} bytes |${r.problems ? " PROBLEMS " + r.problems : ""}`);
  console.log("\n| Part (µs a step) | " + rows.map((r) => r.name).join(" | ") + " |\n|---|" + rows.map(() => "---|").join(""));
  for (const k of Object.keys(rows[0].cost)) console.log(`| ${k} | ${rows.map((r) => us(r.cost[k])).join(" | ")} |`);
}
