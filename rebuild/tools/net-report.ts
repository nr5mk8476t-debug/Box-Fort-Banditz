// RB22.7: what a city match costs on the wire and on the host, measured with four players over a 110 ms link (the test
// harness: real host, real client sessions, real messages, a virtual clock). From rebuild/:
//   BFB_MAP=city npx tsx tools/net-report.ts
import { Match, idle, walk } from "../test/harness.ts";
import { PLACED, YARD } from "../src/sim/scene.ts";
import { toWorld } from "../src/sim/shops.ts";
import { FORK_ID } from "../src/sim/gear.ts";

const m = new Match(3);
// what the host sends, by kind of message (bytes): wrapped round the host's own send
const kinds = new Map<string, number>();
{ const h = m.host as unknown as { send(link: unknown, d: unknown): void }, send = h.send.bind(h);
  h.send = (link, d) => { const k = typeof d === "string" ? String((JSON.parse(d) as { t: string }).t) : d instanceof ArrayBuffer ? "snapshot (binary)" : String((d as { t: string }).t); const n = d instanceof ArrayBuffer ? d.byteLength : typeof d === "string" ? d.length : JSON.stringify(d).length; kinds.set(k, (kinds.get(k) ?? 0) + n); send(link, d); }; }
const split = (secs: number) => [...kinds].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, n]) => `${k} ${(n / 4 / secs / 1024).toFixed(2)}`).join(", ");
const cs = [0, 1, 2, 3].map((i) => m.join("P" + i, 55));
m.seconds(2);
const sim = m.host.sim, P = (s: number) => sim.players.get(s)!;
const rivet = PLACED.find((s) => s.plan.id === "rivet")!;
const rows: string[] = [];
function measure(name: string, secs: number, each?: (tick: number) => void) {
  kinds.clear();
  const in0 = cs.map((c) => c.stats.in), out0 = cs.map((c) => c.stats.out), corr0 = cs.map((c) => c.stats.corrections);
  let host = 0, worst = 0;
  for (let i = 0; i < secs * 60; i++) { each?.(i); for (const p of sim.players.values()) p.heat = 0; const t0 = performance.now(); m.run(1); const d = performance.now() - t0; host += d; worst = Math.max(worst, d); }
  const down = cs.map((c, i) => (c.stats.in - in0[i]) / secs / 1024), up = cs.map((c, i) => (c.stats.out - out0[i]) / secs / 1024);
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(`${name}: kB/s to each player, by message: ${split(secs)}`);
  rows.push(`| ${name} | ${avg(down).toFixed(1)} | ${Math.max(...down).toFixed(1)} | ${avg(up).toFixed(1)} | ${(host / (secs * 60)).toFixed(2)} | ${worst.toFixed(1)} | ${cs.reduce((n, c, i) => n + c.stats.corrections - corr0[i], 0)} |`);
}
// 1. everyone stood at home
measure("four players standing at their forts", 20);
// 2. everyone running round the roundabout
cs.forEach((_, i) => { m.brains[i] = (c) => { const a = Math.atan2(c.me.x, c.me.z) + 0.25; return walk(Math.atan2(Math.sin(a) * 20 - c.me.x, Math.cos(a) * 20 - c.me.z), true); }; });
measure("all four running round the roundabout", 20);
// 3. all four in RIVET: one punches the shopkeeper every few seconds (staff chase, the cashier ducks, customers flee)
cs.forEach((_, i) => { const [x, z] = toWorld(rivet, 9 + i * 1.5, 8); const q = P(i).move; q.x = x; q.z = z; q.vx = q.vz = 0; m.brains[i] = (c) => idle(c.me.yaw); });
m.seconds(1);
const keeper = sim.staff.list.find((s) => s.role === "keeper" && PLACED[s.shop] === rivet)!;
measure("all four in RIVET, the staff set off every 6 s", 24, (i) => { if (i % 360 === 30) { sim.staff.floor(sim, keeper, 0); sim.staff.trouble(sim, keeper.shop, 0, keeper.x, keeper.z, keeper); } });
// 4. one drives the loaded forklift round the block; the others stand on the pavement watching
const kev = sim.staff.list.find((s) => s.role === "driver")!, fork = sim.trolleys.find((t) => t.fork)!;
sim.staff.floor(sim, kev, -1); m.seconds(0.4);
{ const q = P(0).move; q.x = fork.x + 1.2; q.z = fork.z; q.knockT = 0; } m.seconds(0.3); cs[0].act("push"); m.seconds(0.6);
if (P(0).pushing !== FORK_ID) throw new Error("not in the seat");
{ const q = P(0).move; q.x = -60; q.z = -2; } cs.slice(1).forEach((_, i) => { const q = P(i + 1).move; q.x = -40 + i * 4; q.z = -9; q.vx = q.vz = 0; });
let dir = 1; m.brains[0] = (c) => { if (c.me.x > -22) dir = -1; if (c.me.x < -60) dir = 1; return walk(dir > 0 ? Math.PI / 2 : -Math.PI / 2); };
kev.mode = 0 as never;
measure("one drives the forklift up and down the avenue, three watch", 20);
console.log("| What is going on | down, each (kB/s) | down, worst | up, each (kB/s) | host tick (ms) | worst tick | corrections |\n|---|---|---|---|---|---|---|\n" + rows.join("\n"));
console.log(`\nproblems the rules' own check found: ${m.problems.length}${m.problems.length ? ": " + m.problems.slice(0, 3).join(" / ") : ""}`);
void YARD;
