// THE GYM (RB5): a small course for testing how moving, sliding, punching and throwing behave TOGETHER, headless.
// It sits far from the yard (so no banana peels, forts or shops get in the way) and has one of everything the brief
// asks for: open floor, a long wall, a thin wall, a corner, a narrow doorway, a kerb, a flight of low steps (the
// engine has boxes, not true slopes: a "slope" is steps under the step-up height), and a ledge to climb.
import type { ArenaLayout, Box } from "../../shared/src/arena.ts";
import { Sim, type Action, type SimEvent } from "../src/sim/sim.ts";
import { kindOf } from "../src/sim/loot.ts";
import type { MoveInput } from "../../shared/src/movement.ts";

/** the gym's origin: everything below is relative to it (x to the east, z to the north) */
export const GX = 120, GZ = 120;
const box = (x: number, y0: number, z: number, w: number, h: number, d: number): Box => ({ x: GX + x, y: y0 + h / 2, z: GZ + z, w, h, d, kind: "crate" } as Box);

export const GYM = {
  /** a long wall across the north: its south face is at z = 20 */
  wallZ: 20,
  /** a thin (20 cm) wall to the west, its east face at x = -20: fast throws must not get through it */
  thinX: -20,
  /** a wall along x = 12 from z = -10 to 10 with a doorway 1.3 m wide centred on z = 0 */
  doorX: 12, doorW: 1.3,
  /** a kerb: a 15 cm platform from z = -20 southwards (its edge faces north) */
  kerbZ: -20, kerbH: 0.15,
  /** low steps going up to the east from x = 24: 8 of them, 12 cm each, half a metre deep */
  stepsX: 24, stepRise: 0.12, stepRun: 0.5, steps: 8,
  /** a 1 m ledge to climb at x = -10..-6, z = 8..12 */
  ledge: { x: -8, z: 10, h: 1.0 },
};

export function gymArena(): ArenaLayout {
  const b: Box[] = [];
  b.push(box(0, 0, GYM.wallZ + 0.25, 60, 3, 0.5)); // the long wall
  b.push(box(GYM.thinX - 0.1, 0, 0, 0.2, 3, 30)); // the thin wall
  const half = GYM.doorW / 2;
  b.push(box(GYM.doorX, 0, -(half + 10) / 2 - half / 2, 0.3, 3, 10 - half)); // doorway, south jamb
  b.push(box(GYM.doorX, 0, (half + 10) / 2 + half / 2, 0.3, 3, 10 - half)); // doorway, north jamb
  b.push(box(0, 0, GYM.kerbZ - 5, 60, GYM.kerbH, 10)); // the kerb
  for (let i = 0; i < GYM.steps; i++) b.push(box(GYM.stepsX + GYM.stepRun * (i + 0.5), 0, 0, GYM.stepRun, GYM.stepRise * (i + 1), 6));
  b.push(box(GYM.stepsX + GYM.stepRun * GYM.steps + 3, 0, 0, 6, GYM.stepRise * GYM.steps, 6)); // the landing at the top
  b.push(box(GYM.ledge.x, 0, GYM.ledge.z, 4, GYM.ledge.h, 4));
  // the corner: two walls meeting at (-12, -12), open to the north-east
  b.push(box(-12.25, 0, -8, 0.5, 3, 8));
  b.push(box(-8, 0, -12.25, 8, 3, 0.5));
  const spawns = [0, 1, 2, 3].map((i) => ({ x: GX + i * 2 - 3, z: GZ, yaw: 0 }));
  return { halfSize: 200, southZ: -200, boxes: b, spawns } as ArenaLayout;
}

export const KIND = { can: kindOf("canned_beans"), chicken: kindOf("rubber_chicken"), drill: kindOf("power_drill"), duck: kindOf("rubber_duck"), washer: kindOf("perfectly_balanced"), toaster: kindOf("toaster"), /** two hands (RB31.2: nearly everything small fits a pocket now) */ tv: kindOf("crt_tv") };

/** A gym with `n` players standing in a row, and nothing else in it. */
export class Gym {
  sim = new Sim(7, gymArena(), false, false); // keep city cars off the isolated test course
  events: SimEvent[] = [];
  private seq: number[] = [];
  private act: number[] = [];
  problems: string[] = [];
  constructor(n = 1) { for (let i = 0; i < n; i++) { this.sim.addPlayer("P" + i); this.seq.push(0); this.act.push(0); } }

  move(slot: number) { return this.sim.players.get(slot)!.move; }
  /** put a player somewhere (gym coordinates), standing still, facing `yaw` */
  place(slot: number, x: number, z: number, yaw = 0) { const m = this.move(slot); m.x = GX + x; m.z = GZ + z; m.y = 0; m.vx = m.vy = m.vz = 0; m.yaw = yaw; m.grounded = true; }
  /** a thing on the floor (gym coordinates) */
  item(kind: number, x: number, z: number, y = 0) { return this.sim.addItem(kind, GX + x, y, GZ + z); }
  /** put a thing straight into a player's hands (or a pocket) */
  give(slot: number, kind: number) {
    const m = this.move(slot), it = this.sim.addItem(kind, m.x, 0, m.z + 0.5);
    this.do(slot, { k: "grab", item: it.id });
    this.run(12);
    return it;
  }
  do(slot: number, a: Omit<Action, "seq">) { this.sim.action(slot, { ...a, seq: ++this.act[slot] }); }

  /** Run `n` ticks. Each player's input comes from `inputs[slot]` (default: stand still, keep facing). */
  /** keep a player's stick here until told otherwise (`run` with inputs of its own wins) */
  hold(slot: number, o: Partial<MoveInput>) { this.held[slot] = o; if (o.yaw !== undefined) this.move(slot).yaw = o.yaw; }
  private held: Partial<MoveInput>[] = [];
  run(n: number, inputs: Record<number, (tick: number) => Partial<MoveInput>> = {}) {
    for (let t = 0; t < n; t++) {
      for (const p of this.sim.players.values()) {
        const o = inputs[p.slot]?.(t) ?? this.held[p.slot] ?? {};
        this.sim.pushInput(p.slot, { mx: 0, mz: 0, yaw: p.move.yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false, ...o, seq: ++this.seq[p.slot] });
      }
      this.sim.step();
      this.events.push(...this.sim.drainEvents());
      const bad = this.sim.check();
      if (bad.length) this.problems.push(`tick ${this.sim.tick}: ${bad.join("; ")}`);
    }
  }
  seconds(s: number, inputs: Record<number, (tick: number) => Partial<MoveInput>> = {}) { this.run(Math.round(s * 60), inputs); }
  speed(slot: number) { const m = this.move(slot); return Math.hypot(m.vx, m.vz); }
  /** gym coordinates of a player */
  at(slot: number) { const m = this.move(slot); return { x: m.x - GX, y: m.y, z: m.z - GZ }; }
  took(t: SimEvent["t"]) { return this.events.filter((e) => e.t === t); }
}
