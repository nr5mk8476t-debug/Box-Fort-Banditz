// RB38.1, STAGE A: what a review of the code suspected, each made to happen (city with the square). Bins that lose what they rolled; E that punches the wrong person; prices that disagree with the till.
import { test } from "node:test"; import assert from "node:assert/strict";
import { Sim, ItemState, neverDoubles, type SimEvent } from "../src/sim/sim.ts"; import { MAP, YARD, yardArena } from "../src/sim/scene.ts"; import { SQUARE } from "../src/sim/square.ts"; import { CLOCK } from "../src/sim/clock.ts"; import { LOOT, kindOf } from "../src/sim/loot.ts";
import { FIND, FINDS, GAGS } from "../src/sim/finds.ts"; import { goodsFrom, paysFor, saleValue } from "../src/sim/wealth.ts"; import { encodeSnapshot, decodeSnapshot } from "../src/net/codec.ts"; import { CROWD_COUNT } from "../src/sim/crowd.ts"; import { CopMode } from "../src/sim/cops.ts"; import { PUNCH } from "../src/sim/tune.ts";
const skip = MAP !== "city" || !SQUARE, PLAIN = { ...CLOCK }, finds = YARD.finds ?? [];
function clocked<T>(c: Partial<typeof CLOCK>, fn: () => T): T { Object.assign(CLOCK, PLAIN, c); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }
const C = { day: 200, night: 60, prep: 4, start: 0, rounds: 3 };
function setup(n = 2, seed = 5) {
  const sim = new Sim(seed, yardArena()), ev: SimEvent[] = []; for (let i = 0; i < n; i++) sim.addPlayer("ABCD"[i]); let seq = 0;
  const P = (s: number) => sim.players.get(s)!, run = (k: number) => { for (let i = 0; i < k; i++) { sim.step(); ev.push(...sim.drainEvents()); } }, act = (s: number, a: object) => sim.action(s, { seq: ++seq, ...a } as never);
  const put = (s: number, x: number, z: number) => { Object.assign(P(s).move, { x, z, y: 0, vx: 0, vz: 0, knockT: 0, immuneT: 0, stumbleT: 0 }); P(s).punchCd = 0; P(s).heat = 0; P(s).jailT = 0; };
  const front = (s: number, i: number, d = 0.75, side = 0) => { const f = finds[i], r = FINDS[f.kind].r + d; put(s, f.x + Math.sin(f.yaw) * r + Math.cos(f.yaw) * side, f.z + Math.cos(f.yaw) * r - Math.sin(f.yaw) * side); const m = P(s).move; m.yaw = Math.atan2(f.x - m.x, f.z - m.z); };
  const until = (ph: string) => { while (sim.phase !== ph) run(1); }; return { sim, ev, P, run, act, put, front, until, of: <T extends SimEvent["t"]>(t: T) => ev.filter((e) => e.t === t) as Extract<SimEvent, { t: T }>[] };
}
const bin = (kind: string, not: number[] = []) => finds.findIndex((f, i) => f.kind === kind && !not.includes(i));

test("the street's pool is full: nothing that was rolled is ever lost, the pool stops growing, and good things lie where they fell", { skip }, () => clocked(C, () => {
  const t = setup(); t.until("day"); let made = 0; const n = bin("dumpster"); // (RB41: one left alone: a bin that jams keeps what it rolled, so what turns up in it later is that)
  for (let i = 0; i < finds.length; i++) { if (finds[i].kind === "washer" || i === n) continue; t.sim.rig("good_watch"); t.front(0, i); t.act(0, { k: "search", item: i }); t.run(12); if (t.sim.searched[i]) made++; for (const it of t.sim.items) if (it.find && it.state === ItemState.World) it.rest = true; }
  const lying = t.sim.items.filter((i) => i.find && i.state === ItemState.World); assert.equal(lying.length, made, "every one that opened gave its watch"); assert.equal(made, FIND.most - FIND.spare); assert.equal(t.of("find").filter((e) => !e.again && e.loot < 0).length, 0, "none came up empty because there was no room");
  // ... and still a legendary one has somewhere to go
  assert.ok(!t.sim.searched[n]); t.sim.rig("golden_bag"); t.front(0, n); t.act(0, { k: "search", item: n }); t.run(12); assert.ok(t.sim.searched[n]); assert.equal(t.sim.items.filter((i) => i.find && i.state === ItemState.World && LOOT[i.kind].id === "golden_bag").length, 1);
  assert.ok(t.sim.items.filter((i) => i.find).length <= FIND.most); assert.deepEqual(t.sim.check(), []);
  t.until("prep"); t.until("day"); assert.equal(t.sim.items.filter((i) => i.find && i.state === ItemState.World).length, 0, "swept up at the bell"); assert.ok(t.sim.items.filter((i) => i.find).length <= FIND.most);
}));
test("four at once, four bins: four things", { skip }, () => clocked(C, () => {
  const t = setup(4); t.until("day"); const four = finds.map((f, i) => ({ f, i })).filter((q) => q.f.kind === "crate").slice(0, 4); let k = 0; for (const it of t.sim.items) if (it.find) { it.state = ItemState.World; it.kind = kindOf("good_watch"); it.rest = true; it.moved = 0; it.x = 100 + (k++ % 9); it.z = 100; it.y = 0; }
  four.forEach((q, s) => t.front(s, q.i)); const was = t.sim.items.filter((i) => i.find && i.state === ItemState.World).length; four.forEach((q, s) => { t.sim.rig("power_drill"); t.act(s, { k: "search", item: q.i }); }); t.run(12); assert.equal(four.filter((q) => t.sim.searched[q.i]).length, 4); const e = t.of("find").filter((x) => !x.again); assert.equal(e.length, 4); assert.equal(t.sim.items.filter((i) => i.find && i.state === ItemState.World).length - was, e.filter((x) => x.loot >= 0).length);
}));
test("E on a bin hits the bin: not the policeman beside it, not the rival in front of it, not a pedestrian; a CLICK still hits whoever is there", { skip }, () => clocked(C, () => {
  const t = setup(); t.until("day"); const a = bin("dumpster"), f = finds[a];
  const cop = t.sim.cops.list.find((c) => c.car < 0)!; const beside = () => { t.front(0, a, 0.9); const m = t.P(0).move; cop.mode = CopMode.Beat; cop.x = m.x + Math.sin(m.yaw) * 0.7 + Math.cos(m.yaw) * 0.25; cop.z = m.z + Math.cos(m.yaw) * 0.7 - Math.sin(m.yaw) * 0.25; cop.pause = 60; t.put(1, m.x + Math.sin(m.yaw) * 0.6 - Math.cos(m.yaw) * 0.3, m.z + Math.cos(m.yaw) * 0.6 + Math.sin(m.yaw) * 0.3); };
  beside(); t.act(0, { k: "search", item: a }); t.run(12); assert.ok(t.sim.searched[a]); assert.notEqual(cop.mode, CopMode.Down); assert.equal(t.P(1).hits, 0); assert.equal(t.P(0).heat, 0); assert.equal(t.of("npc").length, 0);
  beside(); t.act(0, { k: "punch", yaw: t.P(0).move.yaw }); t.run(12); assert.ok(cop.mode === CopMode.Down || t.P(1).hits > 0, "a click hits somebody");
  // already empty: a thud and no more. Too far off, through a wall, facing the wrong way, no such bin: nothing at all
  const b = bin("bin"), n0 = t.of("find").length; t.front(0, b, 4); t.act(0, { k: "search", item: b }); t.run(12); t.act(0, { k: "search", item: 9999 }); t.act(0, { k: "search", item: -3 }); t.run(12); assert.equal(t.of("find").length, n0); assert.ok(!t.sim.searched[b]);
  t.front(0, a); t.act(0, { k: "search", item: a }); t.run(12); assert.equal(t.of("find").at(-1)!.again, true); void f; void CROWD_COUNT; void PUNCH;
}));
test("two at the same bin: one thing between them, with E as with a fist", { skip }, () => clocked(C, () => {
  const t = setup(); t.until("day"); const a = bin("dumpster"); t.sim.rig("gold_gnome"); t.front(0, a, 0.75, -0.6); t.front(1, a, 0.75, 0.6); t.act(0, { k: "search", item: a }); t.act(1, { k: "search", item: a }); t.run(15); assert.equal(t.of("find").filter((e) => !e.again).length, 1); assert.equal(t.sim.items.filter((i) => i.find && i.state === ItemState.World).length, 1);
}));
test("what the card promises is what Penny pays: every kind of thing, by day, by night, dropped, passed on, in a trolley, banked", { skip }, () => clocked({ ...C, day: 2, night: 120 }, () => {
  const t = setup(); const seen = (id: number) => decodeSnapshot(encodeSnapshot(t.sim, 0))!.items.find((i) => i.id === id)!, says = (id: number) => { const i = seen(id); return LOOT[i.kind].cash * (i.night || (!i.taken && !i.flat && t.sim.phase === "night") ? 2 : 1); }; // (what main.ts `nightly` works from)
  const loose = (id: string, find: boolean) => { const it = find ? t.sim.items.find((i) => i.find && i.state === ItemState.Gone)! : t.sim.items.find((i) => i.slot && i.state === ItemState.World && !i.taken && i.kind !== kindOf(id))!; Object.assign(it, { kind: kindOf(id), state: ItemState.World, x: t.P(0).move.x + 0.6, z: t.P(0).move.z, y: 0, rest: true, owner: -1, taken: false, night: false }); return it; };
  const grab = (s: number, it: { id: number }) => { t.act(s, { k: "grab", item: it.id }); t.run(30); };
  t.until("night"); t.run(5); for (const [id, find, x] of [["claw_hammer", false, 2], ["good_watch", true, 2], ["mayors_watch", true, 1]] as const) {
    t.put(0, 0, 60); const it = loose(id, find), promised = says(it.id); assert.equal(promised, LOOT[kindOf(id)].cash * x, id); assert.equal(neverDoubles(it), x === 1); grab(0, it); assert.equal(it.owner, 0, id); assert.equal(says(it.id), promised, "in your hand"); t.act(0, { k: "drop" }); t.run(60);
    if (it.state === ItemState.World) { t.put(1, it.x, it.z - 0.6); t.put(0, 30, 60); grab(1, it); } assert.equal(says(it.id), promised, "in somebody else's"); it.state = ItemState.Gone; it.owner = -1; for (const p of [t.P(0), t.P(1)]) { p.held = 0; p.pockets = []; }
  }
  // the wanted thing never doubles either (it used to say it would)
  const hot = t.sim.items.find((i) => LOOT[i.kind].shop === "hot")!; assert.ok(neverDoubles(hot)); assert.ok(decodeSnapshot(encodeSnapshot(t.sim, 0))!.items.find((i) => i.id === hot.id)!.flat);
}));
test("the banking note says what they'll sell for, a mixed lot too", { skip }, () => clocked({ ...C, day: 2, night: 120 }, () => {
  const t = setup(); t.until("night"); const f = YARD.forts[0].mat; t.put(0, f.x, f.z); const three = t.sim.items.filter((i) => i.slot && i.state === ItemState.World).slice(0, 3); three.forEach((it, i) => { it.kind = kindOf(["claw_hammer", "power_drill", "good_watch"][i]); it.state = ItemState.Pocket; it.owner = 0; it.taken = true; it.night = i === 1; }); t.P(0).pockets = three.map((i) => i.id); t.run(11 * 60);
  const e = t.of("bank"); assert.equal(e.flatMap((x) => x.kinds).length, 3); const worth = e.reduce((n, x) => n + x.worth, 0); assert.equal(worth, t.P(0).bank.reduce((n, r) => n + saleValue(r), 0)); assert.equal(worth, paysFor(t.P(0).bank, 1).total); assert.equal(worth, LOOT[kindOf("claw_hammer")].cash + 2 * LOOT[kindOf("power_drill")].cash + LOOT[kindOf("good_watch")].cash);
}));
test("a fort upgrade takes the ordinary drill, not the one worth double; whichever came first", () => {
  const d = kindOf("power_drill"); assert.equal(goodsFrom(2, [{ id: 1, kind: d, night: true }, { id: 2, kind: d }])[0].rec!.id, 2); assert.equal(goodsFrom(2, [{ id: 1, kind: d }, { id: 2, kind: d, night: true }])[0].rec!.id, 1);
});
test("RB38.1: a peel out of a bin is a real one: it lies in wait, floors whoever steps on it (the one who let it out too), and the dealer always has some left to sell", { skip }, () => clocked(C, () => {
  const sim = new Sim(4); sim.addPlayer("A"); const bins = YARD.finds!.map((f, n) => ({ f, n })).filter((x) => x.f.kind === "bin"); let peels = 0, q = 0; const ev: any[] = []; const step = (n: number) => { for (let i = 0; i < n; i++) { sim.pushInput(0, { seq: ++q, mx: 0, mz: 0, yaw: sim.players.get(0)!.move.yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }); sim.step(); ev.push(...sim.drainEvents()); } };
  step(5); for (const { f, n } of bins.slice(0, 16)) { sim.rig(GAGS.indexOf("peel") as never); const m = sim.players.get(0)!.move; m.knockT = m.immuneT = 0; m.x = f.x + Math.sin(f.yaw) * 0.9; m.z = f.z + Math.cos(f.yaw) * 0.9; m.vx = m.vz = 0; m.yaw = f.yaw + Math.PI; sim.action(0, { seq: 1e4 + n, k: "search", item: n } as never); step(30); }
  peels = sim.items.filter((i) => LOOT[i.kind].id === "trick_peel" && i.state === ItemState.World).length; assert.ok(peels >= 1, "some peels got out"); assert.ok(sim.items.filter((i) => LOOT[i.kind].id === "trick_peel" && i.state === ItemState.Gone).length >= 2, "and there are some left");
  const it = sim.items.find((i) => LOOT[i.kind].id === "trick_peel" && i.state === ItemState.World)!, m = sim.players.get(0)!.move; step(70); m.knockT = m.immuneT = 0; m.x = it.x; m.z = it.z; m.y = 0; ev.length = 0; step(4); assert.ok(ev.some((e) => e.t === "trap" && e.p === 0 && e.by === 0), "over they go"); assert.equal(it.state, ItemState.Gone); assert.deepEqual(sim.check(), []);
}));
test("RB38.1: knocked down halfway into a bin, and your next punch is an ordinary punch again", { skip }, () => clocked(C, () => {
  const t = setup(2), n = finds.findIndex((f) => f.kind === "dumpster"); t.run(5); t.front(0, n); t.run(1); t.act(0, { k: "search", item: n }); t.run(1); assert.ok((t.P(0).searching ?? 0) > 0);
  (t.sim as unknown as { knock(p: unknown, s: number): void }).knock(t.P(0), 0.2); t.run(20); t.put(0, 0, -19); t.put(1, 0, -17.9); const was = t.P(1).hits; t.P(0).move.yaw = 0; t.act(0, { k: "punch", yaw: 0 }); t.run(14); assert.equal(t.P(1).hits, was + 1, "it landed on a nose");
}));
test("RB38.2: looking in a bin with E isn't an attack: it leaves your protection alone; a punch at the same bin ends it", { skip }, () => clocked(C, () => {
  const t = setup(); t.until("day"); const a = bin("bin"), b = bin("bin", [a]);
  t.front(0, a); t.P(0).move.immuneT = PUNCH.immune; t.act(0, { k: "search", item: a }); t.run(12); assert.ok(t.sim.searched[a]); assert.ok(t.P(0).move.immuneT > 1.5);
  t.front(0, b); t.P(0).move.immuneT = PUNCH.immune; t.act(0, { k: "punch", yaw: t.P(0).move.yaw }); t.run(2); assert.equal(t.P(0).move.immuneT, 0);
}));
