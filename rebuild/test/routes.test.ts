// RB38.2: GETTING IT HOME. Every prize place in the city, with the widest and the longest thing it could hold: walked home with the real movement and the real hauling, out of the shop, along the streets, in at the fort's gate, all
// of it inside the fence, where it banks. At every step the WHOLE of it must be clear of everything solid. City with the square only: BFB_MAP=city BFB_SQUARE=1
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOT } from "../src/sim/loot.js";
import { facing, pool, slotOf } from "../src/sim/stockroll.js";
import { footClear } from "../src/sim/haul.js";
import { FINDS } from "../src/sim/finds.js";
import { LOOT_SPAWNS, MAP, yardArena } from "../src/sim/scene.js";
import { SQUARE } from "../src/sim/square.js";
import { ItemState } from "../src/sim/sim.js";

import { awkward, home, quiet } from "./helpers-route.js";
const skip = MAP !== "city" || !SQUARE;
const prizes = skip ? [] : LOOT_SPAWNS.filter((l) => slotOf(l)?.prize);
test("whatever a prize place rolls stands wholly clear there: not in a wall, a shelf or a counter", { skip }, () => {
  const arena = yardArena();
  assert.ok(prizes.length >= 20, `${prizes.length} places`);
  for (const l of prizes) for (const k of pool(slotOf(l)!).flat()) {
    const f = facing(slotOf(l)!, k);
    assert.notEqual(f, null, `${LOOT[k].id} in ${l.shop}`);
    assert.ok(footClear(arena, k, l.x, l.y, l.z, f!), `${LOOT[k].id} stands in something at ${l.shop} ${l.x.toFixed(1)}, ${l.z.toFixed(1)}`);
  }
});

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
