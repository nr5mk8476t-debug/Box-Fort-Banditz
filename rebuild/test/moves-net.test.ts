// RB5 over the wire: your own throw shows at once and matches the host's; punches and slides reach the other players;
// nothing is duplicated when two people want the same thing in flight, with latency and jitter.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Match, idle, walk, yawTo } from "./harness.ts";
import { ItemState, makeRng, itemRadius } from "../src/sim/sim.ts";
import { PLAYER } from "../../shared/src/constants.ts";
import { kindOf } from "../src/sim/loot.ts";
import { FLAG } from "../src/net/codec.ts";
import { PUNCH } from "../src/sim/tune.ts";

const hostP = (m: Match, slot: number) => m.host.sim.players.get(slot)!;
function place(m: Match, slot: number, x: number, z: number, yaw = 0) { const s = hostP(m, slot).move; s.x = x; s.z = z; s.vx = s.vz = 0; s.yaw = yaw; }
const duck = (m: Match) => m.host.sim.items[0];
/** an open bit of the yard, clear of the peels, the plinth and the forts */
const AT = { x: 9, z: -6 };

for (const [name, lag] of [["no lag", 0], ["110 ms", 55], ["110 ms with jitter", 55]] as const) {
  test(`your own throw (${name}): it leaves your hand the same tick, flies the path the host flies, and hands over without a jump`, () => {
    const m = new Match();
    duck(m).kind = kindOf("toolbox"); // (RB38.2: something you throw. What is hauled is shoved along the ground, and the host moves it)
    const rng = makeRng(5);
    const c = m.join("Blake", name.includes("jitter") ? () => lag + rng() * 40 : lag);
    m.seconds(0.6);
    place(m, 0, duck(m).x, duck(m).z - 1, 0);
    m.seconds(0.6);
    c.act("grab", duck(m).id);
    m.seconds(1);
    assert.equal(c.inv.held, duck(m).id, "holding the duck");
    // run, then throw on the move
    m.brains[0] = () => walk(Math.PI, false);
    m.seconds(0.5);
    const id = duck(m).id;
    assert.ok(c.throwIt(1, Math.PI, 0.1));
    assert.equal(c.inv.held, 0, "hands empty at once");
    const seen = () => c.view().items.find((i) => i.id === id)!;
    const first = seen();
    assert.equal(first.state, ItemState.World, "drawn loose the same tick it was thrown");
    const d0 = Math.hypot(first.x - c.me.x, first.z - c.me.z);
    assert.ok(d0 > PLAYER.radius && d0 < 2, `starts ${d0.toFixed(2)} m in front (not teleported)`);
    // watch it every tick until long after it lands: the picture never jumps
    let last = first, worst = 0, hostAtRest: { x: number; z: number } | null = null;
    m.brains[0] = (cl) => idle(cl.me.yaw);
    for (let t = 0; t < 300; t++) {
      m.run(1);
      const v = seen();
      worst = Math.max(worst, Math.hypot(v.x - last.x, v.y - last.y, v.z - last.z));
      last = v;
      if (duck(m).rest && !hostAtRest) hostAtRest = { x: duck(m).x, z: duck(m).z };
    }
    assert.ok(hostAtRest, "the host's duck came to rest");
    assert.ok(worst < 0.36, `largest move of the picture in one tick: ${worst.toFixed(3)} m (a toolbox thrown at a run is doing about 20 m/s when it lands: 0.33)`);
    assert.ok(Math.hypot(last.x - hostAtRest!.x, last.z - hostAtRest!.z) < 0.02, "and it ends exactly where the host says it is");
    assert.equal(duck(m).state, ItemState.World);
    assert.deepEqual(m.problems, []);
  });
}

test("a throw the host refuses (knocked down before it arrives) snaps back to the truth without a duplicate", () => {
  const m = new Match();
  const a = m.join("Ann", 60), b = m.join("Bob", 60);
  m.seconds(0.6);
  place(m, 0, duck(m).x, duck(m).z - 1, 0); place(m, 1, AT.x + 12, AT.z, 0);
  m.seconds(0.4);
  a.act("grab", duck(m).id); m.seconds(1);
  // the host floors Ann (as a rival's slide would) on the very tick she throws
  hostP(m, 0).move.knockT = 1.0; hostP(m, 0).move.immuneT = 2;
  assert.ok(a.throwIt(1, 0, 0));
  m.seconds(3);
  const drawn = a.view().items.filter((i) => i.kind === duck(m).kind);
  assert.equal(drawn.length, 1, "one duck on screen");
  assert.ok(Math.hypot(drawn[0].x - duck(m).x, drawn[0].z - duck(m).z) < 0.05, "where the host says");
  assert.deepEqual(m.problems, []);
  void b;
});

test("what the other player sees: a punch's wind-up and result, a slide, a knockdown; 110 ms with jitter", () => {
  const m = new Match();
  const rng = makeRng(9);
  const a = m.join("Ann", () => 55 + rng() * 30), b = m.join("Bob", () => 55 + rng() * 30);
  m.seconds(0.6);
  place(m, 0, AT.x, AT.z, 0); place(m, 1, AT.x, AT.z + 1.3, Math.PI);
  m.seconds(0.5);
  for (let i = 0; i < 3; i++) {
    place(m, 1, AT.x, AT.z + 1.3, Math.PI);
    m.seconds(0.2);
    assert.ok(a.punch(yawTo(a.me.x, a.me.z, AT.x, AT.z + 1.3)), `punch ${i + 1} allowed`);
    assert.ok(!a.punch(0), "not twice at once");
    m.seconds(PUNCH.cooldown + 0.15);
    assert.equal(b.inv.hits, (i + 1) % 3, "defender sees confirmed strike count");
  }
  m.seconds(0.4);
  const got = b.events.filter((e) => e.t === "swing" || e.t === "punch");
  assert.equal(got.filter((e) => e.t === "swing").length, 3, "Bob was told about three wind-ups");
  const lands = got.filter((e) => e.t === "punch") as any[];
  assert.equal(lands.length, 3);
  assert.ok(lands.every((e) => e.hit === 1) && lands[2].ko && !lands[0].ko, "three hits, the third a knockdown");
  assert.ok(b.me.knockT > 0 || b.me.immuneT > 0, "Bob's own machine has him down");
  const bobOnAnn = a.view().players.find((p) => p.slot === 1)!;
  assert.ok(bobOnAnn.flags & FLAG.knocked, "Ann sees Bob on the floor");
  // a slide, seen from the other side
  m.seconds(4);
  place(m, 0, AT.x - 8, AT.z + 8, Math.PI / 2);
  let t = 0, sawSlide = false;
  m.brains[0] = () => ({ ...walk(Math.PI / 2, true), crouch: t++ === 40 });
  for (let i = 0; i < 120; i++) { m.run(1); if (b.view().players.find((p) => p.slot === 0)!.flags & FLAG.sliding) sawSlide = true; }
  assert.ok(sawSlide, "Bob saw Ann belly-slide");
  assert.deepEqual(m.problems, []);
});

test("two players grab a thrown thing as it lands, on laggy links: one owner, and both screens agree", () => {
  const m = new Match();
  const rng = makeRng(21);
  const a = m.join("Ann", () => 40 + rng() * 40), b = m.join("Bob", () => 70 + rng() * 40), c = m.join("Cy", 20);
  m.seconds(0.6);
  // (seats are handed out as the hellos arrive, so ask each player which is theirs)
  place(m, c.slot, duck(m).x, duck(m).z - 1, 0); m.seconds(0.4);
  c.act("grab", duck(m).id); m.seconds(1);
  place(m, c.slot, AT.x, AT.z, 0); place(m, a.slot, AT.x - 0.8, AT.z + 2.2, 0); place(m, b.slot, AT.x + 0.8, AT.z + 2.2, 0);
  m.seconds(0.5);
  assert.ok(c.throwIt(0, 0, 0.2));
  m.seconds(0.9);
  a.act("grab", duck(m).id); b.act("grab", duck(m).id);
  m.seconds(2);
  const holders = [0, 1, 2].filter((s) => hostP(m, s).held === duck(m).id);
  assert.equal(holders.length, 1, "exactly one holder");
  assert.ok(holders[0] === a.slot || holders[0] === b.slot, "one of the two who reached for it");
  for (const cl of [a, b, c]) assert.equal(cl.view().items.find((i) => i.id === duck(m).id)!.owner, holders[0], "every screen shows the same owner");
  assert.deepEqual(m.problems, []);
  void itemRadius;
});

test("a slow renderer cannot stretch punch cooldown beyond host game time", () => {
  const m = new Match(), a = m.join("Ann");
  m.seconds(0.5);
  assert.ok(a.punch(0));
  const hostOnly = (ticks: number) => {
    for (let i = 0; i < ticks; i++) { m.clock.advance(1000 / 60); m.host.tick(); }
  };
  hostOnly(12);
  assert.equal(a.canPunch(), false);
  hostOnly(30);
  assert.ok(a.canPunch(), "ready from snapshots even with no rendered inputs");
});
