// RB35: THE WANTED THING. City only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, type SimEvent } from "../src/sim/sim.ts";
import { MAP, PLACED, YARD } from "../src/sim/scene.ts";
import { CLOCK } from "../src/sim/clock.ts";
import { HOT, HOTS } from "../src/sim/hot.ts";
import { LOOT, kindOf } from "../src/sim/loot.ts";
import { procLoot } from "../src/render/proc.ts";
import { nextStep, type Facts } from "../src/ui/guide.ts";
import { HostSession } from "../src/net/host.ts"; import { ClientSession } from "../src/net/client.ts"; import { memoryPair } from "../src/net/transport.ts"; import { yardArena } from "../src/sim/scene.ts";

const skip = MAP !== "city", PLAIN = { ...CLOCK };
function clocked<T>(c: Partial<typeof CLOCK>, fn: () => T): T { Object.assign(CLOCK, PLAIN, { end: 0, sudden: 0 }, c); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }
const DAY = { day: 120, night: 40, prep: 6, start: 0, rounds: 3 };
function setup(seed = 5) {
  const sim = new Sim(seed); sim.addPlayer("A"); sim.addPlayer("B"); const ev: Extract<SimEvent, { t: "hot" }>[] = []; let seq = 0;
  const run = (s: number) => { for (let i = 0; i < s * 60; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, { seq, mx: 0, mz: 0, yaw: 0, pitch: 0 } as never); sim.step(); for (const e of sim.drainEvents()) if (e.t === "hot") ev.push(e); } };
  const P = (s: number) => sim.players.get(s)!, it = () => sim.items.find((i) => i.kind === sim.hot.kind && i.state !== ItemState.Gone)!, put = (s: number, x: number, z: number) => { const m = P(s).move; m.x = x; m.z = z; m.y = 0; m.vx = m.vz = 0; m.knockT = m.immuneT = 0; };
  const take = (s: number) => { const i = it(); for (let a = 0; a < 12 && P(s).held !== i.id; a++) { put(s, i.x + Math.sin(a * 0.52) * 1.1, i.z + Math.cos(a * 0.52) * 1.1); sim.action(s, { seq: ++seq + 100000, k: "grab", item: i.id } as never); run(0.4); } return P(s).held === i.id; };
  return { sim, ev, run, P, it, put, take, how: () => ev.map((e) => e.how).filter((h) => h !== "seen") };
}

test("one a round, 25 seconds in, on clear floor in an open shop that can be walked to; six different things before any comes twice; each has a model and somebody to say something", { skip }, () => clocked({ ...DAY, day: 90, night: 5, prep: 2, rounds: 6 }, () => {
  const t = setup(), kinds: number[] = []; for (let r = 0; r < 6; r++) { const from = t.ev.length; t.run(HOT.after - 2); assert.equal(t.ev.length, from, "not yet"); t.run(4); assert.equal(t.ev.at(-1)!.how, "up"); const h = t.sim.hot, i = t.it(); assert.equal(h.state, 1); assert.ok(!PLACED[h.shop].plan.civic); assert.ok(i.rest && i.y === 0); kinds.push(h.kind); t.run(97 - HOT.after - 2); assert.equal(t.ev.at(-1)!.how, "gone"); assert.equal(t.sim.hot.state, 4); assert.ok(!t.it(), "nobody wanted it: it is taken away"); assert.deepEqual(t.sim.check(), []); }
  assert.equal(new Set(kinds).size, 6); for (const h of HOTS) { assert.ok(procLoot(h.id)); assert.equal(LOOT[kindOf(h.id)].carry, "heave"); assert.ok(h.says.length > 10); }
}));
test("taken: everyone hears who; rough sightings, never dead on; home: the reward once and the thing in the stash; a rival who picks it up off the floor is news too", { skip }, () => clocked(DAY, () => {
  const t = setup(); t.run(27); assert.ok(t.take(0)); assert.deepEqual(t.how(), ["up", "taken"]); assert.equal(t.sim.hot.by, 0);
  t.put(0, 0, 40); t.run(HOT.every * 3 + 1); const seen = t.ev.filter((e) => e.how === "seen"); assert.ok(seen.length >= 3); for (const e of seen) assert.ok(Math.hypot(e.x - 0, e.z - 40) <= HOT.rough + 0.01); assert.ok(new Set(seen.map((e) => e.x)).size > 1);
  t.sim.shove(0, 1); t.run(1.5); assert.equal(t.P(0).held, 0, "knocked down: it falls"); assert.ok(t.take(1)); assert.equal(t.sim.hot.by, 1); assert.deepEqual(t.how(), ["up", "taken", "taken"]);
  const f = YARD.forts[1].mat, cash = t.P(1).cash; t.put(1, f.x, f.z); t.run(11); assert.equal(t.how().at(-1), "home"); assert.equal(t.P(1).cash, cash + HOT.bounty); assert.equal(t.P(1).bank.length, 1); assert.equal(LOOT[t.P(1).bank[0].kind].cash, HOT.worth); t.run(5); assert.equal(t.P(1).cash, cash + HOT.bounty, "once"); assert.deepEqual(t.sim.check(), []);
}));
test("still out at the bell: gone, from your arms or the street, and nobody is paid; no wanted things in a sandbox", { skip }, () => { clocked({ ...DAY, day: 100, night: 10 }, () => { const t = setup(8); t.run(27); assert.ok(t.take(0)); t.put(0, 0, 40); while (t.sim.phase !== "prep") t.run(0.5); assert.equal(t.how().at(-1), "gone"); assert.equal(t.P(0).held, 0); assert.equal(t.P(0).cash, 0); assert.ok(!t.it()); assert.deepEqual(t.sim.check(), []); }); clocked({ rounds: 0 }, () => { const t = setup(); t.run(40); assert.equal(t.ev.length, 0); }); });
test("over the wire: a late joiner knows about it too; and the guide says the right thing to each of them", { skip }, () => clocked({}, () => {
  let now = 0; const host = new HostSession({ seed: 5, match: { rounds: 2, start: 1, day: 120, night: 40, prep: 10 } }), join = (name: string) => { const [a, b] = memoryPair(); host.accept(b); return new ClientSession(a, yardArena(), { name }, () => now); }, tick = (n: number) => { for (let i = 0; i < n; i++) { now += 1000 / 60; host.tick(); } };
  const a = join("A"); tick(60 * 28); assert.equal(a.hot.state, 1); const b = join("B"); tick(70); assert.deepEqual(b.hot, a.hot);
  const base: Facts = { phase: "day", rounds: 6, left: 100, walk: 5, cash: 0, level: 1, mats: {}, carried: [], stash: [], full: false, home: false, banking: 0, jail: 0, stars: 0, did: { grab: true, bank: true, sell: true, scrap: true, build: true } }, hot = { name: "THE GOLD THING", shop: "RIVET", who: null, mine: false, out: false, fresh: true, pays: 100 };
  assert.match(nextStep({ ...base, hot })!.title, /^WANTED/); assert.match(nextStep({ ...base, hot: { ...hot, out: true, who: "Vicky" } })!.title, /STOP VICKY/); assert.match(nextStep({ ...base, carried: [kindOf("hot_toilet")], hot: { ...hot, out: true, mine: true } })!.title, /GET IT HOME/); assert.notEqual(nextStep({ ...base, left: 20, hot })!.id, "hot", "too late to start"); assert.equal(nextStep({ ...base, stars: 3, hot })!.id, "hide");
}));
