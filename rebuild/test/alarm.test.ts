// RB39.2 (Blake's review, findings 1 and 2): THE ALARM IN A POSH SMALL SHOP. One star for something small, two for the prize, whatever order they are taken in; one theft is one offence, however long they look at you with it.
// City with the square: BFB_MAP=city BFB_SQUARE=1. What is counted is STARS (what the player sees), not the number behind them.
import { test } from "node:test"; import assert from "node:assert/strict";
import { MAP, PLACED } from "../src/sim/scene.js"; import { SQUARE } from "../src/sim/square.js"; import { ItemState, Sim, type SimItem } from "../src/sim/sim.js"; import { StaffMode, riskOf } from "../src/sim/staff.js"; import { COPS, STAFF } from "../src/sim/tune.js"; import { starsOf } from "../src/sim/cops.js"; import { toWorld } from "../src/sim/shops.js"; import { UPSTAIRS } from "../src/sim/shops8.js"; import { LOOT } from "../src/sim/loot.js";
const skip = MAP !== "city" || !SQUARE || !PLACED.some((p) => p.plan.id === "crust"), POSH = ["tock", "crust"] as const;
type Spotted = { t: string; staff: number; p: number; how: string };
/** a shop, two bandits stood in it, the police sent far away. `at`: where the first stands (u, v, y) */
function scene(id: string, at?: [number, number, number?]) {
  const sim = new Sim(9, undefined, true, false); for (const n of ["A", "B"]) sim.addPlayer(n); const n = PLACED.findIndex((p) => p.plan.id === id), s = PLACED[n], crew = sim.staff.list.filter((q) => q.shop === n), hold: (() => void)[] = [];
  (sim.cops as unknown as { step(): void }).step = () => {}; (sim.squad as unknown as { step(): void } | undefined ?? { step() {} }).step = () => {}; const k = s.plan.keeper, spot = at ?? [k.u + k.face[0] * 2, k.v + k.face[1] * 2], stand = (slot: number, u: number, v: number, y = 0) => { const [x, z] = toWorld(s, u, v), m = sim.players.get(slot)!.move; hold[slot] = () => { m.x = x; m.z = z; m.y = y; m.vx = m.vy = m.vz = 0; m.knockT = 0; }; hold[slot](); };
  stand(0, spot[0], spot[1], spot[2]); stand(1, -40, -40); const run = (secs: number) => { const out: Spotted[] = []; for (let i = 0; i < Math.round(secs * 60); i++) { for (const h of hold) h(); sim.step(); out.push(...(sim.drainEvents().filter((e) => e.t === "spotted") as unknown as Spotted[])); } return out; };
  const mine = (prize: boolean): SimItem => sim.items.find((i) => i.slot?.shop === id && !!i.slot.prize === prize && i.state === ItemState.World)!;
  /** it is in their hands or a pocket, by the same call the game makes when somebody has just picked something up */
  const take = (slot: number, prize: boolean, it = mine(prize)) => { const p = sim.players.get(slot)!; it.state = prize ? ItemState.Held : ItemState.Pocket; it.owner = slot; if (prize) p.held = it.id; else p.pockets.push(it.id); sim.staff.took(sim as never, slot, it.id); return sim.drainEvents().filter((e) => e.t === "spotted") as unknown as Spotted[]; };
  const drop = (slot: number) => { const p = sim.players.get(slot)!, it = sim.item(p.held)!; p.held = 0; it.state = ItemState.World; it.owner = -1; it.rest = true; return it; };
  return { sim, crew, run, take, drop, stand, stars: (slot = 0) => starsOf(sim.players.get(slot)!.heat), heat: (slot = 0) => sim.players.get(slot)!.heat, p: (slot = 0) => sim.players.get(slot)!, guard: crew.find((q) => q.guard)! };
}
for (const id of POSH) {
  test(`${id}: something small is one star, the prize straight off is two`, { skip }, () => {
    const a = scene(id), e = a.take(0, false); assert.deepEqual(e.map((x) => x.how), ["call"]); assert.equal(a.stars(), 1);
    const b = scene(id), f = b.take(0, true); assert.deepEqual(f.map((x) => x.how), ["alarm"]); assert.equal(b.stars(), 2);
  });
  test(`${id}: something small and THEN the prize, at once: the alarm goes all the same, and it is two stars, no more`, { skip }, () => {
    for (const wait of [0, 0.5, 3, 5.9, 8]) { const t = scene(id); t.take(0, false); t.run(wait); const e = t.take(0, true); assert.deepEqual(e.map((x) => x.how), ["alarm"], `${wait} s later`); assert.equal(t.stars(), 2, `${wait} s later`); }
  });
  test(`${id}: one theft is one offence: held in front of them for half a minute, or let go of and taken hold of again, it is still two stars`, { skip }, () => {
    const t = scene(id); t.guard.mode = StaffMode.Down; t.guard.t = 1e9; t.take(0, true); const e = t.run(30); assert.equal(t.stars(), 2, `${t.heat()} behind it`); assert.equal(e.length, 0, `${e.length} more alarms`);
    for (let k = 0; k < 4; k++) { const it = t.drop(0); t.run(STAFF.calm + 0.5); t.take(0, true, it); } assert.equal(t.stars(), 2, `${t.heat()} after four more goes at the same thing`);
  });
  test(`${id}: something small pocketed while the prize is in tow is something small`, { skip }, () => { const t = scene(id); t.guard.mode = StaffMode.Down; t.guard.t = 1e9; t.take(0, true); const h = t.heat(); t.run(STAFF.calm + 0.5); const e = t.take(0, false); assert.deepEqual(e.map((x) => x.how), ["call"]); assert.equal(t.heat(), h + STAFF.heatCall); });
  test(`${id}: two bandits, two offences, each their own`, { skip }, () => {
    const t = scene(id), k = PLACED.find((s) => s.plan.id === id)!.plan.keeper; t.stand(1, k.u + k.face[0] * 2.4, k.v + k.face[1] * 2.4); t.take(0, false); assert.deepEqual([t.stars(0), t.stars(1)], [1, 0]); const e = t.take(1, true); assert.equal(e[0]?.how, "alarm"); assert.equal(e[0].p, 1); assert.deepEqual([t.stars(0), t.stars(1)], [1, 2]); });
  test(`${id}: nobody sees, nobody knows`, { skip }, () => { const t = scene(id); for (const c of t.crew) { c.mode = StaffMode.Down; c.t = 1e9; } assert.equal(t.take(0, true).length, 0); assert.equal(t.stars(), 0); });
  test(`${id}: somebody already wanted: the prize is never fewer than two stars, adds what an alarm adds, and never goes past the most there is`, { skip }, () => {
    for (let h = 0; h <= STAFF.heatMax; h++) { const t = scene(id); t.p().heat = h; t.take(0, true); assert.equal(t.heat(), Math.min(STAFF.heatMax, Math.max(COPS.stars[1], h + STAFF.heatAlarm)), `from ${h}`); assert.ok(t.stars() >= 2); }
  });
  test(`${id}: the guard's moment on his radio is given once: no more of it for taking the prize after something small, or for letting go and taking hold again`, { skip }, () => {
    const t = scene(id); t.take(0, true); assert.equal(t.guard.mode, StaffMode.Chase); t.run(1.5); const was = t.guard.t; assert.ok(was > 1.4); const it = t.drop(0); t.run(1.2); t.take(0, true, it); t.run(0.1); const mode = t.guard.mode as number; assert.ok(mode === StaffMode.Chase || mode === StaffMode.Gloat, "after them again at once"); assert.ok(mode === StaffMode.Gloat || t.guard.t >= STAFF.radio, `${t.guard.t.toFixed(2)} s in: he doesn't stop to call it in twice`); assert.equal(t.stars(), 2);
  });
}
test("tock, upstairs: the watchmaker sees both; and through a floor nobody sees either", { skip }, () => {
  const t = scene("tock", [3.8, 7.6, UPSTAIRS.y]); t.take(0, false); assert.equal(t.stars(), 1); assert.equal(t.take(0, true)[0]?.how, "alarm"); assert.equal(t.stars(), 2);
  const q = scene("tock", [2.4, 10.1]); for (const c of q.crew) if (c.role !== "aloft") { c.mode = StaffMode.Down; c.t = 1e9; } assert.equal(q.take(0, true).length, 0, "through the gallery's floor"); assert.equal(q.stars(), 0);
});
test("the other shops are as they were: a low one chases (no stars), a bell brings a policeman (no stars), a mid-range one gives a warning first (RB43), a camera is one star, and one theft held in view isn't reported twice", { skip }, () => {
  const want: Record<string, [string, number]> = { stan: ["chase", 0], sole: ["chase", 0], pawn: ["chase", 0], snip: ["bell", 0], flash: ["bell", 0], reel: ["bell", 0], battery: ["call", 1], rivet: ["warn", 0], bowl: ["warn", 0], bass: ["warn", 0] };
  for (const [id, [how, stars]] of Object.entries(want)) { const t = scene(id), e = t.take(0, false); assert.equal(e[0]?.how, how, id); assert.equal(t.stars(), stars, id); }
  const t = scene("bass"); t.take(0, true); assert.equal(t.heat(), 0, "(RB43) he comes after you himself first"); t.run(30); assert.ok(t.heat() <= 1, "a guitar held for half a minute in front of them"); void LOOT;
});
test("the card on a thing says what being seen with it means, and it is what happens, in every shop with somebody in it", { skip }, () => {
  let seen = 0; for (const p of PLACED) for (const prize of [false, true]) {
    if (p.plan.unmanned) { assert.equal(riskOf(p.plan, 0), null); continue; }
    const t = scene(p.plan.id), it = t.sim.items.find((i) => i.slot?.shop === p.plan.id && !!i.slot.prize === prize && i.state === ItemState.World); if (!it) continue;
    const r = riskOf(p.plan, it.kind)!, e = t.take(0, prize, it); if (!e.length) { console.log(`(${p.plan.id}: nobody could see that spot)`); continue; } seen++;
    assert.equal(e[0].how, r.how, `${p.plan.id} ${prize}`); assert.equal(t.stars(), r.stars, `${p.plan.id} ${prize}: stars`); t.run(0.1);
    if (r.how !== "bell") assert.equal(t.crew.some((c) => c.mode === StaffMode.Chase), r.after, `${p.plan.id} ${prize}: somebody comes after you`);
  }
  assert.ok(seen >= 24, `${seen} thefts compared`);
});
