// Getting a big thing home with the real movement and the real hauling (used by routes.test.ts and evidence.test.ts).
import { LOOT } from "../src/sim/loot.js"; import { footClear } from "../src/sim/haul.js"; import { YARD } from "../src/sim/scene.js"; import { Sim } from "../src/sim/sim.js"; import { gateAt } from "../src/sim/gates.js"; import { inPlot } from "../src/sim/forts.js";
/** the two most awkward things a place can hold: the widest across its narrow way, and the longest */
export const awkward = (kinds: number[]): number[] => {
  const narrow = (k: number) => Math.min(LOOT[k].size[0], LOOT[k].size[2]), long = (k: number) => Math.max(LOOT[k].size[0], LOOT[k].size[2]);
  const by = (f: (k: number) => number) => [...kinds].sort((a, b) => f(b) - f(a))[0];
  return [...new Set([by(narrow), by(long)])];
};

/** walk this thing from where it is to that fort. Says how far it got, how often it was lost hold of, and whether any of it was ever in anything */
export function home(sim: Sim, id: number, fort: number, /** far enough (left out: banked) */ done?: (x: number, z: number) => boolean, /** by this way first */ via?: [number, number]): { banked: boolean; snags: number; secs: number; inside: string } {
  const p = sim.players.get(fort)!, m = p.move, it = sim.item(id)!, nav = sim.cops.nav!, f = YARD.forts[fort], g = gateAt(fort);
  const stand = (): boolean => { for (const r of [1.3, 1.6, 1.9, 1.0]) for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, x = it.x + Math.sin(a) * r, z = it.z + Math.cos(a) * r; if (nav.free(x, z) && nav.path(x, z, ...(via ?? [g.x, g.z + g.out] as [number, number]))) { m.x = x; m.z = z; m.y = it.y > 2 ? it.y : 0; m.vx = m.vz = 0; return true; } } return false; };
  let seq = p.ackSeq, act = p.actSeq, route: [number, number][] = [], ri = 0, snags = 0, t = 0;
  for (; t < 60 * 110; t++) {
    if (p.held !== id) {
      // (RB39: run over by a police car on its patrol, which no quiet city is rid of: up on their feet, and take hold again. That isn't the thing catching on a wall)
      const floored = m.knockT > 0; for (let n = 0; n < 400 && m.knockT > 0; n++, t++) { sim.pushInput(fort, { seq: ++seq, mx: 0, mz: 0, yaw: m.yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }); sim.step(); sim.drainEvents(); }
      if (t > 0 && !floored) snags++;
      if (snags > 2 || !stand()) return { banked: false, snags, secs: t / 60, inside: "" };
      for (let i = 0; i < 20 && p.held !== id; i++) { if (i === 0) sim.action(fort, { seq: ++act, k: "grab", item: id } as never); sim.pushInput(fort, { seq: ++seq, mx: 0, mz: 0, yaw: m.yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }); sim.step(); }
      if (p.held !== id) return { banked: false, snags: 99, secs: t / 60, inside: "" };
      route = via ? [...(nav.path(m.x, m.z, ...via) ?? []), via, [via[0] * 2 - m.x, via[1] * 2 - m.z]] : [...(nav.path(m.x, m.z, g.x, g.z + g.out) ?? []), [g.x, g.z + g.out], [g.x, g.z - g.out * 2.2], [f.x, (f.z + g.z) / 2]]; ri = 0;
    }
    while (ri < route.length - 1 && Math.hypot(route[ri][0] - m.x, route[ri][1] - m.z) < 0.5) ri++;
    const yaw = Math.atan2(route[ri][0] - m.x, route[ri][1] - m.z), there = ri === route.length - 1 && Math.hypot(route[ri][0] - m.x, route[ri][1] - m.z) < 0.4;
    sim.pushInput(fort, { seq: ++seq, mx: 0, mz: there ? 0 : 1, yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false });
    sim.step();
    if (done && p.held === id && done(it.x, it.z)) return { banked: true, snags, secs: t / 60, inside: "" };
    if (p.held === id && inPlot(f, m.x, m.z, 0.3) && inPlot(f, it.x, it.z, 0)) return { banked: true, snags, secs: t / 60, inside: "" };
    if (p.held === id && !footClear(sim.arena, it.kind, it.x, it.y, it.z, it.yaw, -0.02)) return { banked: false, snags, secs: t / 60, inside: `${it.x.toFixed(2)}, ${it.z.toFixed(2)}` };
    sim.drainEvents();
  }
  return { banked: false, snags, secs: t / 60, inside: "" };
}
/** nobody about: this is about walls, not about being caught */
export function quiet(seed: number): Sim { const sim = new Sim(seed, undefined, true, false); for (const n of ["A", "B", "C", "D"]) sim.addPlayer(n); for (const c of sim.cops.list) { c.x = 170; c.z = 170; } (sim.staff as unknown as { step(): void }).step = () => {}; (sim.cops as unknown as { step(): void }).step = () => {}; sim.step(); return sim; }
