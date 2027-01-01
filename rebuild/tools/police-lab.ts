// RB39.5: ARE THE POLICE ALL RIGHT? Whole matches of four rivals, and every step of every policeman and shop guard in them looked at: stood in something solid, walked through a wall, jumped, run on the spot while after somebody, grabbed or
// zapped anybody through a wall or a floor, gone on chasing somebody already in the cell, a police car that isn't getting anywhere.
//   BFB_MAP=city BFB_SQUARE=1 npx tsx tools/police-lab.ts [matches] [first seed]
import { footSd } from "../../shared/src/arena.js"; import { Sim } from "../src/sim/sim.js"; import { CLOCK } from "../src/sim/clock.js"; import { Crew, PEOPLE } from "../src/sim/rival.js"; import { CopMode } from "../src/sim/cops.js"; import { StaffMode } from "../src/sim/staff.js"; import { COPS, STAFF } from "../src/sim/tune.js";
/** `n` matches from this seed on: what was seen, and how often */
export function patrol(n: number, seed: number) {
const bad: Record<string, { n: number; eg: string[] }> = {}, say = (k: string, eg: string) => { const b = (bad[k] ??= { n: 0, eg: [] }); b.n++; if (b.eg.length < 6) b.eg.push(eg); };
const tot = { mins: 0, sent: 0, busts: 0, lost: 0, miss: 0 };
for (let g = 0; g < n; g++) {
  Object.assign(CLOCK, { day: 180, night: 90, prep: 27, start: 5, rounds: 6, end: 0, sudden: 0 }); const sim = new Sim(seed + g), crew = new Crew(sim, 4, "usual", PEOPLE.map((_, i) => PEOPLE[(i + g) % 4])), arena = sim.arena;
  const inside = (x: number, z: number) => { let d = 9; for (const b of arena.boxes) if (!b.off && b.y + b.h / 2 > 0.6 && b.y - b.h / 2 < 1.4 && Math.abs(b.x - x) < b.w / 2 + 1 && Math.abs(b.z - z) < b.d / 2 + 1) d = Math.min(d, footSd(b, x, z).d); return d; };
  type T = { x: number; z: number; mode: number; ax: number; az: number; at: number; still: number }; const was = new Map<string, T>(); let last = new Map<number, { x: number; y: number; z: number; jail: number }>();
  while (!sim.over && sim.tick < 60 * 2400) {
    crew.step(); sim.step(); const e = sim.drainEvents(); crew.hear(e);
    for (const x of e) { if (x.t === "bust") { tot.busts++; const c = sim.cops.list[x.cop], p = last.get(x.p); if (c && p) { if (Math.abs(p.y) > 1.6) say("nicked through a floor", `match ${seed + g} tick ${sim.tick}`); if (sim.walled(c.x, c.z, p.x, p.z, 1.0)) say("nicked through a wall", `match ${seed + g} tick ${sim.tick} cop ${c.id}`); if (Math.hypot(c.x - p.x, c.z - p.z) > COPS.grabReach + 0.6) say("nicked from too far", `${Math.hypot(c.x - p.x, c.z - p.z).toFixed(1)} m`); } } else if (x.t === "cop") { if (x.how === "sent") tot.sent++; else if (x.how === "lost") tot.lost++; else if (x.how === "miss") tot.miss++; } }
    last = new Map([...sim.players.values()].map((p) => [p.slot, { x: p.move.x, y: p.move.y, z: p.move.z, jail: p.jailT }]));
    const watch = (id: string, q: { x: number; z: number; mode: number; route: unknown[] }, away: boolean, after: boolean, where: string, resting: boolean) => {
      const w = was.get(id); if (away) { was.delete(id); return; } if (!w) { was.set(id, { x: q.x, z: q.z, mode: q.mode, ax: q.x, az: q.z, at: sim.tick, still: 0 }); return; }
      const d = Math.hypot(q.x - w.x, q.z - w.z); if (d > 0.35) say(`${where} jumped`, `match ${seed + g} tick ${sim.tick} ${id} ${d.toFixed(1)} m, mode ${w.mode} to ${q.mode}, ${w.x.toFixed(1)},${w.z.toFixed(1)}`);
      if (d > 0.01 && sim.tick % 5 === 0) { const s = inside(q.x, q.z); if (s < 0.08) say(`${where} walking in something solid`, `match ${seed + g} tick ${sim.tick} ${id} mode ${q.mode} at ${q.x.toFixed(1)},${q.z.toFixed(1)} (${s.toFixed(2)})`); }
      // after somebody and getting nowhere: under half a metre in four seconds, though moving or meant to be
      if (after && !resting) { if (Math.hypot(q.x - w.ax, q.z - w.az) > 0.5) { w.ax = q.x; w.az = q.z; w.at = sim.tick; } else if (sim.tick - w.at === 240) say(`${where} stuck`, `match ${seed + g} tick ${sim.tick} ${id} mode ${q.mode} at ${q.x.toFixed(1)},${q.z.toFixed(1)} route ${q.route.length}`); } else { w.ax = q.x; w.az = q.z; w.at = sim.tick; }
      w.x = q.x; w.z = q.z; w.mode = q.mode; };
    for (const c of sim.cops.list) { const p = c.target >= 0 ? sim.players.get(c.target) : undefined, up = !!p && p.move.y > 1.6; watch("cop " + c.id, c, c.mode === CopMode.Ride, c.mode === CopMode.Sent || c.mode === CopMode.Chase || c.mode === CopMode.Back, "a cop", c.rest > 0 || up); if (p && p.jailT > 60 && c.mode !== CopMode.Down) say("still after somebody in the cell", `match ${seed + g} tick ${sim.tick} cop ${c.id} mode ${c.mode}`); }
    for (const q of sim.staff.list) { if (q.role === "driver") continue; const p = q.target >= 0 ? sim.players.get(q.target) : undefined; watch("staff " + q.id, q, false, q.mode === StaffMode.Chase || q.mode === StaffMode.Back, "a guard", (!!p && p.move.y > 1.6) || (q.guard && q.mode === StaffMode.Chase && !q.angry && q.t < STAFF.radio) || q.puff > 0 || (p !== undefined && Math.hypot(p.move.x - q.x, p.move.z - q.z) < 2.2)); } // (on his radio: two robberies one after the other keep him at it for five seconds)
    for (const v of sim.squad.cars) { const id = "car " + v.id, w = was.get(id); if (v.mode === 1 || v.mode === 3) { if (!w || Math.hypot(v.x - w.x, v.z - w.z) > 0.5) was.set(id, { x: v.x, z: v.z, mode: v.mode, ax: 0, az: 0, at: sim.tick, still: 0 }); else if (sim.tick - w.at === 1320) say("a police car stuck", `match ${seed + g} tick ${sim.tick} mode ${v.mode} at ${v.x.toFixed(1)},${v.z.toFixed(1)}`); } else was.delete(id); }
  }
  tot.mins += sim.tick / 3600;
}
return { bad, tot };
}
if (process.argv[1]?.endsWith("police-lab.ts")) {
  const [n = 1, seed = 1] = process.argv.slice(2).map(Number), { bad, tot } = patrol(n, seed);
  console.log(JSON.stringify(tot)); for (const [k, v] of Object.entries(bad).sort((a, b) => b[1].n - a[1].n)) console.log(`${k}: ${v.n}\n   ${v.eg.join("\n   ")}`); if (!Object.keys(bad).length) console.log("nothing wrong");
}
