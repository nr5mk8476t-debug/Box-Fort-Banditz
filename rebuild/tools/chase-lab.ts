// RB43: HOW DO THE POLICE CARS DRIVE? Blake, playing: "police vehicles have been observed shaking at intersections", and "a police vehicle was observed stuttering behind a parked car".
//   CALLS: somebody wanted keeps turning up in different places; every tick of both cars is looked at: snapping round, turning one way then the other, standing in other cars, getting nowhere.
//   PARKED: a car stands still in the road of a police car on its beat, and of one on a call: what does it do about it?
//   BFB_MAP=city BFB_SQUARE=1 npx tsx tools/chase-lab.ts [minutes] [seed]
import { Sim } from "../src/sim/sim.js"; import { CAR_COUNT, carsTouch, beatAt, CARS, type CarAt } from "../src/sim/cars.js"; import { CarMode, type PoliceCar } from "../src/sim/squad.js"; import { onRoad } from "../src/sim/city.js";
const turn = (a: number, b: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return d; };
class Watch { was = new Map<number, { x: number; z: number; yaw: number; sign: number; flips: number[]; ax: number; az: number; at: number }>(); n = { secs: 0, snaps: 0, shakes: 0, jumps: 0, inCars: 0, stuck: 0, off: 0, metres: 0 }; eg: string[] = []; hit?: number;
  look(sim: Sim, c: PoliceCar) { const w = this.was.get(c.id), t = sim.tick; if (!w) { this.was.set(c.id, { x: c.x, z: c.z, yaw: c.yaw, sign: 0, flips: [], ax: c.x, az: c.z, at: t }); return; }
    const d = Math.hypot(c.x - w.x, c.z - w.z), dy = turn(w.yaw, c.yaw); this.n.secs += 1 / 60; this.n.metres += d; if (d > 0.45) { this.n.jumps++; this.eg.push(`jump ${d.toFixed(1)} tick ${t} car ${c.id} mode ${c.mode} at ${c.x.toFixed(1)},${c.z.toFixed(1)}`); }
    if (Math.abs(dy) > 0.35) { this.n.snaps++; if (this.eg.length < 8) this.eg.push(`snap ${(dy * 57.3).toFixed(0)} deg, tick ${t} car ${c.id} mode ${c.mode} at ${c.x.toFixed(1)},${c.z.toFixed(1)}`); }
    if (Math.abs(dy) > 0.03) { const s = Math.sign(dy); if (w.sign && s !== w.sign) { w.flips.push(t); w.flips = w.flips.filter((f) => t - f < 120); if (w.flips.length >= 6) { this.n.shakes++; w.flips = []; if (this.eg.length < 14) this.eg.push(`SHAKING tick ${t} car ${c.id} mode ${c.mode} at ${c.x.toFixed(1)},${c.z.toFixed(1)}`); } } w.sign = s; }
    const a: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 }; for (let i = 0; i < CAR_COUNT; i++) if (carsTouch(sim.cars.at(i, t, a), c as unknown as CarAt, 0.94)) { this.n.inCars += 1 / 60; if (t - (this.hit ?? -999) > 120) this.eg.push(`touches car ${i} (going ${sim.cars.v[i].toFixed(1)}) tick ${t} car ${c.id} mode ${c.mode} v ${c.v?.toFixed(1)} side ${c.side?.toFixed(1)} squeeze ${c.squeeze} at ${c.x.toFixed(1)},${c.z.toFixed(1)}; it is at ${a.x.toFixed(1)},${a.z.toFixed(1)}`); this.hit = t; break; }
    if (c.mode !== CarMode.Parked && !onRoad(c.x, c.z) && this.n.off++ % 30 === 0) this.eg.push(`off tick ${t} car ${c.id} mode ${c.mode} side ${c.side.toFixed(1)} at ${c.x.toFixed(1)},${c.z.toFixed(1)}`);
    if (c.mode === CarMode.Stopped || c.mode === CarMode.Parked || Math.hypot(c.x - w.ax, c.z - w.az) > 1.5) { w.ax = c.x; w.az = c.z; w.at = t; } else if (t - w.at === 1500) { this.n.stuck++; this.eg.push(`STUCK 25 s, tick ${t} car ${c.id} mode ${c.mode} at ${c.x.toFixed(1)},${c.z.toFixed(1)}`); }
    w.x = c.x; w.z = c.z; w.yaw = c.yaw; } }
const round = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(1)]));
export function calls(mins: number, seed: number) {
  const sim = new Sim(seed), p = sim.addPlayer("Blake")!, W = new Watch(); let r = seed * 7919 + 1; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, arrive: number[] = [], from = new Map<number, number>(); let sent = 0;
  const SP = [[16, 22], [72, 40], [40, 78], [-78, 20], [-20, -78], [120, 60], [-60, -120], [90, 8], [8, 100], [-8, -40], [132, -70], [-132, 30], [60, 66], [-66, -60]];
  let at = 0; for (let t = 0; t < mins * 3600; t++) { if (t % 1500 === 0) { at = Math.floor(rnd() * SP.length); } p.heat = 5; p.jailT = 0; p.move.knockT = 0;
    // (somebody running about a little: what they were last seen doing keeps changing)
    const [bx, bz] = SP[at], k = t / 60; p.move.x = bx + Math.sin(k * 0.7) * 9; p.move.z = bz + Math.cos(k * 0.45) * 9; p.move.y = 0;
    sim.step(); for (const e of sim.drainEvents() as { t: string; how?: string; car?: number }[]) if (e.t === "pcar") { if (e.how === "called" || e.how === "spotted") { sent++; from.set(e.car!, t); } else if (e.how === "stopped") arrive.push((t - (from.get(e.car!) ?? t)) / 60); }
    for (const c of sim.squad.cars) W.look(sim, c); }
  arrive.sort((a, b) => a - b); return { ...round(W.n), sent, arrived: arrive.length, "median seconds to get there": +(arrive[arrive.length >> 1] ?? 0).toFixed(1), eg: W.eg };
}
/** something stands in the road `ahead` metres in front of a police car: a car that never moves again */
export function parked(call: boolean, secs = 40, seed = 3) {
  const sim = new Sim(seed), c = sim.squad.cars[0], W = new Watch(), a: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 }; for (let t = 0; t < 60; t++) sim.step();
  beatAt(0, c.off + ((sim.tick / 60) * CARS.speed) + 24, a); const at = sim.cars.at.bind(sim.cars), P = { ...a }; sim.cars.at = (i, t, out) => { if (i !== 0) return at(i, t, out); out.x = P.x; out.z = P.z; out.yaw = P.yaw; out.colour = 1; return out; }; sim.cars.v[0] = 0; const step = sim.cars.step.bind(sim.cars); sim.cars.step = (t) => { step(t); sim.cars.v[0] = 0; };
  let p = null; if (call) { p = sim.addPlayer("Blake")!; } let passed = -1, lurches = 0, wasV = 0; const x0 = c.x, z0 = c.z;
  for (let t = 0; t < secs * 60; t++) { if (p) { p.heat = 5; p.jailT = 0; p.move.knockT = 0; p.move.x = P.x + Math.sin(P.yaw) * 45; p.move.z = P.z + Math.cos(P.yaw) * 45; } const bx = c.x, bz = c.z; sim.step(); sim.drainEvents(); W.look(sim, c); const v = Math.hypot(c.x - bx, c.z - bz) * 60; if (wasV < 0.3 && v >= 0.3) lurches++; wasV = v; const f = (c.x - P.x) * Math.sin(P.yaw) + (c.z - P.z) * Math.cos(P.yaw); if (passed < 0 && f > 4.5) passed = t / 60; }
  return { ...round(W.n), "set off again": lurches, "past it after (s)": +passed.toFixed(1), moved: +Math.hypot(c.x - x0, c.z - z0).toFixed(0), eg: W.eg.slice(0, 6) };
}
if (process.argv[1]?.endsWith("chase-lab.ts")) { const m = Number(process.argv[2] ?? 8), s = Number(process.argv[3] ?? 1); console.log("CALLS", JSON.stringify(calls(m, s), null, 1)); console.log("PARKED, on its beat", JSON.stringify(parked(false))); console.log("PARKED, on a call", JSON.stringify(parked(true))); }
if (process.env.TRACE) { const [a, b, id] = process.env.TRACE.split(",").map(Number), sim0 = Sim.prototype.step; Sim.prototype.step = function (this: Sim) { sim0.call(this); if (this.tick >= a && this.tick <= b) { const c = this.squad.cars[id]; console.log(this.tick, c.mode, "s", c.s.toFixed(2), "/", c.line?.len.toFixed(1), "v", c.v.toFixed(2), "side", c.side.toFixed(2), "out", c.out, "yaw", (c.yaw * 57.3).toFixed(1), c.x.toFixed(2), c.z.toFixed(2)); } }; if (process.env.P) parked(false); else calls(8, 1); }
