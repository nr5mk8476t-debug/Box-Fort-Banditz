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
import { toWorld } from "../src/sim/shops.ts"; import { placeNear } from "../src/sim/places.ts"; import { HostSession } from "../src/net/host.ts"; import { ClientSession } from "../src/net/client.ts"; import { memoryPair } from "../src/net/transport.ts"; import { yardArena } from "../src/sim/scene.ts";

const skip = MAP !== "city", PLAIN = { ...CLOCK };
function clocked<T>(c: Partial<typeof CLOCK>, fn: () => T): T { Object.assign(CLOCK, PLAIN, { end: 0, sudden: 0 }, c); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }
const DAY = { day: 120, night: 40, prep: 6, start: 0, rounds: 3 };
function setup(seed = 5) {
  const sim = new Sim(seed); sim.addPlayer("A"); sim.addPlayer("B"); const ev: Extract<SimEvent, { t: "hot" }>[] = []; let seq = 0;
  const run = (s: number) => { for (let i = 0; i < s * 60; i++) { seq++; for (const p of sim.players.values()) sim.pushInput(p.slot, { seq, mx: 0, mz: 0, yaw: 0, pitch: 0 } as never); sim.step(); for (const e of sim.drainEvents()) if (e.t === "hot") ev.push(e); } };
  const P = (s: number) => sim.players.get(s)!, it = () => sim.items.find((i) => i.kind === sim.hot.kind && i.state !== ItemState.Gone)!, put = (s: number, x: number, z: number) => { P(s).jailT = 0; /* (a policeman may have had him meanwhile: this lifts him straight out of the cell) */ const m = P(s).move; m.x = x; m.z = z; m.y = 0; m.vx = m.vz = 0; m.knockT = m.immuneT = 0; };
  const take = (s: number) => { const i = it(); for (let a = 0; a < 12 && P(s).held !== i.id; a++) { put(s, i.x + Math.sin(a * 0.52) * 1.1, i.z + Math.cos(a * 0.52) * 1.1); sim.action(s, { seq: ++seq + 100000, k: "grab", item: i.id } as never); run(0.4); } return P(s).held === i.id; };
  return { sim, ev, run, P, it, put, take, how: () => ev.map((e) => e.how).filter((h) => h !== "seen") };
}

test("one a round, at a moment that changes from round to round, on clear floor in an open shop that can be walked to; six different things before any comes twice; each has a model and somebody to say something", { skip }, () => clocked({ ...DAY, day: 130, night: 5, prep: 2, rounds: 6 }, () => {
  const t = setup(), kinds: number[] = [], when = new Set<number>(), shops: number[] = []; for (let r = 0; r < 6; r++) { const from = t.ev.length; const [a, b] = HOT.after; t.run(a - 1); assert.equal(t.ev.length, from, "not yet"); let s = a - 1; while (t.ev.length === from && s <= b + 1) { t.run(1); s++; } assert.ok(s <= b + 1); when.add(s); assert.equal(t.ev.at(-1)!.how, "up"); shops.push(t.sim.hot.shop); const h = t.sim.hot, i = t.it(); assert.equal(h.state, 1); assert.ok(!PLACED[h.shop].plan.civic); assert.ok(i.rest && i.y === 0); kinds.push(h.kind); t.run(137 - s); assert.equal(t.ev.at(-1)!.how, "gone"); assert.equal(t.sim.hot.state, 4); assert.ok(!t.it(), "nobody wanted it: it is taken away"); assert.deepEqual(t.sim.check(), []); }
  assert.equal(new Set(kinds).size, 6); assert.ok(when.size >= 4, "not at the same moment"); const open = PLACED.filter((x) => !x.plan.civic).length; assert.equal(new Set(shops.slice(0, Math.min(6, open))).size, Math.min(6, open), "every shop has its turn"); shops.forEach((x, i) => assert.ok(!i || x !== shops[i - 1], "never the same shop twice running")); for (const h of HOTS) { assert.ok(procLoot(h.id)); assert.equal(LOOT[kindOf(h.id)].carry, "heave"); assert.ok(h.says.length > 10); }
}));
test("taken: everyone hears who; rough sightings, never dead on; home: the reward once and the thing in the stash; a rival who picks it up off the floor is news too", { skip }, () => clocked(DAY, () => {
  const t = setup(); t.run(HOT.after[1] + 1); assert.ok(t.take(0)); assert.deepEqual(t.how(), ["up", "taken"]); assert.equal(t.sim.hot.by, 0);
  t.put(0, 0, 18); t.run(HOT.every * 3 + 1); const seen = t.ev.filter((e) => e.how === "seen"); assert.ok(seen.length >= 3); for (const e of seen) assert.ok(Math.hypot(e.x - 0, e.z - 18) <= HOT.rough + 0.01); assert.ok(new Set(seen.map((e) => e.x)).size > 1);
  t.sim.shove(0, 1); t.run(1.5); assert.equal(t.P(0).held, 0, "knocked down: it falls"); assert.ok(t.take(1)); assert.equal(t.sim.hot.by, 1); assert.deepEqual(t.how(), ["up", "taken", "taken"]);
  const f = YARD.forts[1].mat, cash = t.P(1).cash; t.put(1, f.x, f.z); t.run(11); assert.equal(t.how().at(-1), "home"); assert.equal(t.P(1).cash, cash + HOT.bounty); assert.equal(t.P(1).bank.length, 1); assert.equal(LOOT[t.P(1).bank[0].kind].cash, HOT.worth); t.run(5); assert.equal(t.P(1).cash, cash + HOT.bounty, "once"); assert.deepEqual(t.sim.check(), []);
}));
test("still out at the bell: gone, from your arms or the street, and nobody is paid; no wanted things in a sandbox", { skip }, () => { clocked({ ...DAY, day: 100, night: 10 }, () => { const t = setup(8); t.run(HOT.after[1] + 1); assert.ok(t.take(0)); t.put(0, 0, 18); while (t.sim.phase !== "prep") t.run(0.5); assert.equal(t.how().at(-1), "gone"); assert.equal(t.P(0).held, 0); assert.equal(t.P(0).cash, 0); assert.ok(!t.it()); assert.deepEqual(t.sim.check(), []); }); clocked({ rounds: 0 }, () => { const t = setup(); t.run(60); assert.equal(t.ev.length, 0); }); });
test("over the wire: a late joiner knows about it too; and the guide says the right thing to each of them", { skip }, () => clocked({}, () => {
  let now = 0; const host = new HostSession({ seed: 5, match: { rounds: 2, start: 1, day: 120, night: 40, prep: 10 } }), join = (name: string) => { const [a, b] = memoryPair(); host.accept(b); return new ClientSession(a, yardArena(), { name }, () => now); }, tick = (n: number) => { for (let i = 0; i < n; i++) { now += 1000 / 60; host.tick(); } };
  const a = join("A"); tick(60 * 57); assert.equal(a.hot.state, 1); const b = join("B"); tick(70); assert.deepEqual(b.hot, a.hot);
  const base: Facts = { phase: "day", rounds: 6, left: 100, walk: 5, cash: 0, level: 1, mats: {}, carried: [], stash: [], full: false, home: false, banking: 0, jail: 0, stars: 0, did: { grab: true, bank: true, sell: true, scrap: true, build: true } }, hot = { name: "THE GOLD THING", shop: "RIVET", who: null, mine: false, out: false, fresh: true, pays: 100 };
  assert.match(nextStep({ ...base, hot })!.title, /^WANTED/); assert.match(nextStep({ ...base, hot: { ...hot, out: true, who: "Vicky" } })!.title, /VICKY HAS/); assert.match(nextStep({ ...base, carried: [kindOf("hot_toilet")], hot: { ...hot, out: true, mine: true } })!.title, /GET IT HOME/); assert.notEqual(nextStep({ ...base, left: 20, hot })!.id, "hot", "too late to start"); assert.equal(nextStep({ ...base, stars: 3, hot })!.id, "hide");
}));

/* RB35.1 (Blake's review, part 3): new hands, dropped, nicked, wheeled, gone: what everyone is told is always so */
const near = (t: ReturnType<typeof setup>, x: number, z: number) => Math.hypot(t.sim.hot.x - x, t.sim.hot.z - z) <= HOT.rough + 2; // (it falls a step or two from them)
test("new hands far from the shop: whose it is and roughly where, that instant, not at the next sighting", { skip }, () => clocked(DAY, () => {
  const t = setup(); t.run(HOT.after[1] + 1); assert.ok(t.take(0)); t.put(0, 0, 18); t.run(8); assert.ok(!near(t, 0, 18), "(the last sighting is still the old one)");
  t.sim.shove(0, 1); t.run(0.1); assert.equal(t.sim.hot.by, -1, "dropped: he hasn't got it any more, at once"); assert.ok(near(t, 0, 18)); t.run(1.4); const rev = t.sim.hotRev; assert.ok(t.take(1)); assert.equal(t.sim.hot.by, 1); assert.ok(t.sim.hotRev > rev, "and everyone is sent it"); assert.ok(near(t, 0, 18)); assert.equal(t.how().at(-1), "taken"); assert.equal(t.sim.hot.at <= t.sim.tick, true);
}));
test("left lying: it is news once, and whoever had it isn't blamed for it any more; the same bandit picking it up again is news again", { skip }, () => clocked(DAY, () => {
  const t = setup(); t.run(HOT.after[1] + 1); assert.ok(t.take(0)); t.run(6); t.put(0, 0, 18); t.sim.shove(0, 1); t.put(0, 0, -18); t.run(HOT.lying + 2); assert.deepEqual(t.how(), ["up", "taken", "dropped"]); assert.equal(t.sim.hot.by, -1); t.run(4); assert.equal(t.how().length, 3); assert.ok(t.take(0)); t.run(1); assert.deepEqual(t.how(), ["up", "taken", "dropped", "taken"]);
}));
test("back and forth, ten times in half a minute: the books follow every change, the news doesn't repeat itself, sightings are neither starved nor a tracker, and one reward is paid", { skip }, () => clocked({ ...DAY, day: 160 }, () => {
  const t = setup(); t.run(HOT.after[1] + 1); assert.ok(t.take(0)); const from = t.sim.tick, ev0 = t.ev.length, ats = new Set<number>([t.sim.hot.at]); let turns = 0;
  for (let k = 0; k < 12; k++) { const a = k % 2, b = 1 - a; if (t.P(a).held !== t.it().id) continue; t.sim.shove(a, 1); t.run(1.2); ats.add(t.sim.hot.at); if (t.take(b)) { turns++; assert.equal(t.sim.hot.by, b); } ats.add(t.sim.hot.at); t.run(0.6); ats.add(t.sim.hot.at); assert.equal(t.sim.items.filter((i) => i.kind === t.sim.hot.kind && i.state !== ItemState.Gone).length, 1, "there is one of it"); }
  const secs = (t.sim.tick - from) / 60; assert.ok(turns >= 8, `turns ${turns}`); const said = t.ev.slice(ev0).filter((e) => e.how === "taken" || e.how === "dropped").length; assert.ok(said <= secs / HOT.hush + 1, `${said} announcements in ${secs.toFixed(0)} s`);
  const l = [...ats].sort((a, b) => a - b); for (let i = 1; i < l.length; i++) { const gap = (l[i] - l[i - 1]) / 60; assert.ok(gap >= HOT.fresh - 0.02 && gap <= HOT.every + 0.1, `sightings ${gap.toFixed(1)} s apart`); }
  if (t.sim.hot.by < 0) assert.ok(t.take(0)); /* (somebody else, the shop's own people or a car, may have had the last word: whoever picks it up takes it home) */ const w = t.sim.hot.by, f = YARD.forts[w].mat, cash = t.P(w).cash; t.put(w, f.x, f.z); t.run(12); assert.equal(t.P(w).cash, cash + HOT.bounty); assert.equal(t.how().filter((h) => h === "home").length, 1); assert.deepEqual(t.sim.check(), []);
}));
test("nicked with it: it's in the police station, and nobody has it; gone from the match with it: it's in the street", { skip }, () => clocked(DAY, () => {
  const t = setup(); t.run(HOT.after[1] + 1); assert.ok(t.take(0)); t.run(4); t.put(0, 0, 18); t.sim.bust(0, 0); t.run(3); assert.equal(t.sim.hot.by, -1); const st = PLACED.find((s) => s.plan.civic)!; assert.ok(((c) => near(t, c[0], c[1]) || Math.hypot(t.sim.hot.x - c[0], t.sim.hot.z - c[1]) < 30)(toWorld(st, st.plan.W / 2, st.plan.D / 2))); assert.equal(t.how().at(-1), "dropped");
  const u = setup(6); u.run(HOT.after[1] + 1); assert.ok(u.take(1)); u.run(4); u.put(1, 0, 18); u.run(0.2); u.sim.setConnected(1, false); u.run(4); assert.equal(u.sim.hot.by, -1); assert.equal(u.how().at(-1), "dropped"); assert.ok(u.it(), "still there to be had"); assert.deepEqual(u.sim.check(), []);
}));
test("in a trolley: whoever pushes it has it; let go and nobody does; somebody else takes the handle and it's theirs", { skip }, () => clocked(DAY, () => {
  const t = setup(); t.run(HOT.after[1] + 1); assert.ok(t.take(0)); const c = t.sim.trolleys[0]; t.put(0, 0, 18); c.state = 1; c.x = 0; c.z = 19; c.y = 0; let n = 500000; const act = (s: number, k: string) => { t.sim.action(s, { seq: ++n, k, yaw: 0 } as never); t.run(0.3); };
  act(0, "push"); assert.ok(t.it().cart, "in the trolley"); assert.equal(t.sim.hot.by, -1); act(0, "push"); assert.equal(c.pusher, 0); assert.equal(t.sim.hot.by, 0); act(0, "push"); assert.equal(c.pusher, -1); assert.equal(t.sim.hot.by, -1); t.put(0, 0, -18); t.put(1, 0, 18); act(1, "push"); assert.equal(c.pusher, 1); assert.equal(t.sim.hot.by, 1); assert.deepEqual(t.sim.check(), []);
}));
test("a place in words is somewhere a player can look for", { skip }, () => { const fort = (i: number) => `fort ${i}`; assert.equal(placeNear(-26, -52, fort), "RIVET HARDWARE"); assert.equal(placeNear(YARD.forts[2].x, YARD.forts[2].z, fort), "fort 2"); for (let x = -160; x <= 160; x += 20) for (let z = -160; z <= 160; z += 20) assert.ok(placeNear(x, z, fort).length > 3); });
