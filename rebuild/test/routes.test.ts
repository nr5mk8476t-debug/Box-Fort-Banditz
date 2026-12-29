// RB38.2: GETTING IT HOME. Every prize place in the city, with the widest and the longest thing it could hold: walked home with the real movement and the real hauling, out of the shop, along the streets, in at the fort's gate, all
// of it inside the fence, where it banks. At every step the WHOLE of it must be clear of everything solid. City with the square only: BFB_MAP=city BFB_SQUARE=1
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOT } from "../src/sim/loot.js";
import { facing, pool, slotOf } from "../src/sim/stockroll.js";
import { footClear } from "../src/sim/haul.js";
import { FINDS } from "../src/sim/finds.js";
import { LOOT_SPAWNS, MAP, YARD, yardArena } from "../src/sim/scene.js";
import { SQUARE } from "../src/sim/square.js";
import { ItemState, Sim } from "../src/sim/sim.js";
import { gateAt } from "../src/sim/gates.js";
import { inPlot } from "../src/sim/forts.js";

const skip = MAP !== "city" || !SQUARE;
const prizes = skip ? [] : LOOT_SPAWNS.filter((l) => slotOf(l)?.prize);
/** the two most awkward things a place can hold: the widest across its narrow way, and the longest */
const awkward = (kinds: number[]): number[] => {
  const narrow = (k: number) => Math.min(LOOT[k].size[0], LOOT[k].size[2]), long = (k: number) => Math.max(LOOT[k].size[0], LOOT[k].size[2]);
  const by = (f: (k: number) => number) => [...kinds].sort((a, b) => f(b) - f(a))[0];
  return [...new Set([by(narrow), by(long)])];
};

test("whatever a prize place rolls stands wholly clear there: not in a wall, a shelf or a counter", { skip }, () => {
  const arena = yardArena();
  assert.ok(prizes.length >= 20, `${prizes.length} places`);
  for (const l of prizes) for (const k of pool(slotOf(l)!).flat()) {
    const f = facing(slotOf(l)!, k);
    assert.notEqual(f, null, `${LOOT[k].id} in ${l.shop}`);
    assert.ok(footClear(arena, k, l.x, l.y, l.z, f!), `${LOOT[k].id} stands in something at ${l.shop} ${l.x.toFixed(1)}, ${l.z.toFixed(1)}`);
  }
});

/** walk this thing from where it is to that fort. Says how far it got, how often it was lost hold of, and whether any of it was ever in anything */
function home(sim: Sim, id: number, fort: number): { banked: boolean; snags: number; secs: number; inside: string } {
  const p = sim.players.get(fort)!, m = p.move, it = sim.item(id)!, nav = sim.cops.nav!, f = YARD.forts[fort], g = gateAt(fort);
  const stand = (): boolean => { for (const r of [1.3, 1.6, 1.9, 1.0]) for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, x = it.x + Math.sin(a) * r, z = it.z + Math.cos(a) * r; if (nav.free(x, z) && nav.path(x, z, g.x, g.z + g.out)) { m.x = x; m.z = z; m.y = it.y > 2 ? it.y : 0; m.vx = m.vz = 0; return true; } } return false; };
  let seq = p.ackSeq, act = p.actSeq, route: [number, number][] = [], ri = 0, snags = 0, t = 0;
  for (; t < 60 * 110; t++) {
    if (p.held !== id) {
      // (RB39: run over by a police car on its patrol, which no quiet city is rid of: up on their feet, and take hold again. That isn't the thing catching on a wall)
      const floored = m.knockT > 0; for (let n = 0; n < 400 && m.knockT > 0; n++, t++) { sim.pushInput(fort, { seq: ++seq, mx: 0, mz: 0, yaw: m.yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }); sim.step(); sim.drainEvents(); }
      if (t > 0 && !floored) snags++;
      if (snags > 2 || !stand()) return { banked: false, snags, secs: t / 60, inside: "" };
      for (let i = 0; i < 20 && p.held !== id; i++) { if (i === 0) sim.action(fort, { seq: ++act, k: "grab", item: id } as never); sim.pushInput(fort, { seq: ++seq, mx: 0, mz: 0, yaw: m.yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }); sim.step(); }
      if (p.held !== id) return { banked: false, snags: 99, secs: t / 60, inside: "" };
      route = [...(nav.path(m.x, m.z, g.x, g.z + g.out) ?? []), [g.x, g.z + g.out], [g.x, g.z - g.out * 2.2], [f.x, (f.z + g.z) / 2]]; ri = 0;
    }
    while (ri < route.length - 1 && Math.hypot(route[ri][0] - m.x, route[ri][1] - m.z) < 0.5) ri++;
    const yaw = Math.atan2(route[ri][0] - m.x, route[ri][1] - m.z), there = ri === route.length - 1 && Math.hypot(route[ri][0] - m.x, route[ri][1] - m.z) < 0.4;
    sim.pushInput(fort, { seq: ++seq, mx: 0, mz: there ? 0 : 1, yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false });
    sim.step();
    if (p.held === id && inPlot(f, m.x, m.z, 0.3) && inPlot(f, it.x, it.z, 0)) return { banked: true, snags, secs: t / 60, inside: "" };
    if (p.held === id && !footClear(sim.arena, it.kind, it.x, it.y, it.z, it.yaw, -0.02)) return { banked: false, snags, secs: t / 60, inside: `${it.x.toFixed(2)}, ${it.z.toFixed(2)}` };
    sim.drainEvents();
  }
  return { banked: false, snags, secs: t / 60, inside: "" };
}
/** nobody about: this is about walls, not about being caught */
function quiet(seed: number): Sim { const sim = new Sim(seed, undefined, true, false); for (const n of ["A", "B", "C", "D"]) sim.addPlayer(n); for (const c of sim.cops.list) { c.x = 170; c.z = 170; } (sim.staff as unknown as { step(): void }).step = () => {}; (sim.cops as unknown as { step(): void }).step = () => {}; sim.step(); return sim; }
const ground = prizes.filter((l) => l.y < 2);
for (let part = 0; part < 6; part++) test(`hauled home from every prize place on the ground, never in anything (${part + 1} of 6)`, { skip }, () => {
  ground.forEach((l, n) => {
    if (n % 6 !== part) return;
    awkward(pool(slotOf(l)!).flat()).forEach((k, i) => {
      const sim = quiet(3), it = sim.items.find((q) => q.slot?.prize && q.state === ItemState.World)!;
      it.kind = k; it.state = ItemState.World; it.x = l.x; it.y = l.y; it.z = l.z; it.yaw = facing(slotOf(l)!, k)!; it.rest = true;
      const fort = (n + i) % 4, r = home(sim, it.id, fort);
      assert.equal(r.inside, "", `${LOOT[k].id} from ${l.shop} was in something at ${r.inside}`);
      assert.ok(r.banked, `${LOOT[k].id} from ${l.shop} ${l.x.toFixed(0)}, ${l.z.toFixed(0)} to fort ${fort + 1}: ${r.snags} snags, ${r.secs.toFixed(0)} s, the thing is at ${it.x.toFixed(1)}, ${it.z.toFixed(1)}`);
      assert.ok(r.snags <= 1, `${LOOT[k].id} from ${l.shop} caught ${r.snags} times`);
    });
  });
});

test("out of every dumpster and every crate: the biggest there is has clear floor to land on, on nobody, in nothing", { skip }, () => {
  const sim = quiet(5), big = LOOT.map((k, i) => ({ k, i })).filter(({ k }) => k.carry === "drag" && k.shop === "finds").map(({ i }) => i);
  assert.ok(big.length >= 5);
  let none = 0, all = 0;
  for (const s of sim.finds) if (s.kind === "dumpster" || s.kind === "crate") for (const k of big) {
    all++;
    const a = sim.findSpot(s, k);
    if (!a) { none++; continue; }
    assert.ok(footClear(sim.arena, k, a.x, 0, a.z, a.yaw, 0.02), `${LOOT[k].id} from the ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
    assert.ok(Math.hypot(a.x - s.x, a.z - s.z) > FINDS[s.kind].r, "not in the bin");
    assert.ok(Math.hypot(a.x - s.x, a.z - s.z) < 5);
  }
  assert.equal(none, 0, `${none} of ${all} have nowhere to land`);
});

test("a real one, end to end: a fist, a statue, once; whoever is nearest hauls it off; the bin is empty and it is never in two places", { skip }, () => {
  const sim = quiet(9), n = sim.finds.findIndex((s) => s.kind === "dumpster" && Math.hypot(s.x, s.z) > 30), s = sim.finds[n], p = sim.players.get(0)!, m = p.move;
  sim.rig("bandit_statue");
  Object.assign(m, { x: s.x + Math.sin(s.yaw) * 1.35, z: s.z + Math.cos(s.yaw) * 1.35, y: 0, yaw: s.yaw + Math.PI });
  let seq = p.ackSeq, act = p.actSeq;
  const run = (k: number) => { for (let i = 0; i < k; i++) { sim.pushInput(0, { seq: ++seq, mx: 0, mz: 0, yaw: m.yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }); sim.step(); } };
  sim.action(0, { seq: ++act, k: "search", item: n } as never); run(20);
  const out = () => sim.items.filter((i) => LOOT[i.kind].id === "bandit_statue" && i.state !== ItemState.Gone);
  assert.equal(out().length, 1); const it = out()[0];
  let high = 0; for (let i = 0; i < 120; i++) { run(1); high = Math.max(high, it.y); assert.ok(footClear(sim.arena, it.kind, it.x, Math.max(0, it.y), it.z, it.yaw, -0.02)); }
  assert.ok(high > 0.5, "it hops out"); assert.ok(it.rest && it.y < 0.01, "and stands on the ground"); assert.equal(m.knockT, 0, "on nobody");
  sim.action(0, { seq: ++act, k: "search", item: n } as never); run(60); assert.equal(out().length, 1, "once");
  assert.deepEqual(sim.check(), []);
});
