// RB34: RIVAL BANDITS. City only: they play by the match's own rules, a whole match of them adds up, and the seat is yours if you want it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, type SimEvent } from "../src/sim/sim.ts";
import { MAP, YARD } from "../src/sim/scene.ts";
import { CLOCK } from "../src/sim/clock.ts";
import { Crew, PEOPLE } from "../src/sim/rival.ts";
import { HostSession } from "../src/net/host.ts";
import { ClientSession } from "../src/net/client.ts";
import { memoryPair } from "../src/net/transport.ts";
import { yardArena } from "../src/sim/scene.ts";
import { PLAYER } from "../../shared/src/constants.ts";

const skip = MAP !== "city", PLAIN = { ...CLOCK };
function clocked<T>(c: Partial<typeof CLOCK>, fn: () => T): T { Object.assign(CLOCK, PLAIN, { end: 0, sudden: 0 }, c); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }

test("two rounds of four rivals: everybody steals, banks, sells and builds; there are raids; the books balance to the end; and nobody is faster than a player can be", { skip }, () => clocked({ day: 120, night: 80, prep: 20, start: 2, rounds: 2 }, () => {
  const sim = new Sim(11), crew = new Crew(sim, 4), n: Record<string, number> = {}, by = new Map<number, Set<string>>(); let fastest = 0; assert.equal(crew.rivals.length, 4);
  while (!sim.over) { crew.step(); const was = [...sim.players.values()].map((p) => [p.move.x, p.move.z, p.jailT, p.move.knockT, p.move.stumbleT]); sim.step(); const e: SimEvent[] = sim.drainEvents(); crew.hear(e);
    for (const x of e) { n[x.t] = (n[x.t] ?? 0) + 1; if ("by" in x && typeof x.by === "number" && x.by >= 0) { const s = by.get(x.by) ?? new Set(); s.add(x.t); by.set(x.by, s); } }
    [...sim.players.values()].forEach((p, i) => { if (was[i][2] === 0 && p.jailT === 0 && was[i][3] === 0 && p.move.knockT === 0 && was[i][4] === 0 && p.move.grounded) { const v = Math.hypot(p.move.x - was[i][0], p.move.z - was[i][1]) * 60; if (v < 40) fastest = Math.max(fastest, v); } }); // (a jump of metres is the match putting them back at their forts at the bell)
    if (sim.tick % 600 === 0) assert.deepEqual(sim.check(), [], `at ${sim.tick}`); }
  assert.deepEqual(sim.check(), []); for (const r of crew.rivals) { const did = by.get(r.slot)!; assert.ok(did.has("grab") && did.has("bank"), `${r.person.name} took something home`); assert.ok(did.has("trade") || did.has("sold"), `${r.person.name} sold something`); }
  assert.ok(sim.fortLv.reduce((a, b) => a + b, 0) >= 7, `forts ${sim.fortLv}`); assert.ok((n.lift ?? 0) > 0, "somebody had a go at a rival's shelf"); assert.ok(crew.rivals.reduce((k, r) => k + r.deeds.stuck, 0) <= 2, "they find their way");
  assert.ok(fastest < PLAYER.sprintSpeed * 1.35, `nobody cheats: ${fastest.toFixed(1)} m/s`);
}));

test("in a solo match they sit down after you; they leave the lobby's clock alone; a rematch starts them afresh; and a real bandit always gets the seat", { skip }, () => clocked({}, () => {
  let t = 0; const arena = yardArena(), host = new HostSession({ seed: 5, match: { rounds: 2, start: 1, day: 60, night: 40, prep: 10 } }); host.rivals = { n: 3, skill: "usual" };
  const join = (name: string) => { const [a, b] = memoryPair(); host.accept(b); return new ClientSession(a, arena, { name }, () => t); }, tick = (n: number) => { for (let i = 0; i < n; i++) { t += 1000 / 60; host.tick(); } };
  tick(5); assert.equal(host.sim.players.size, 0, "nobody sits down in an empty room"); const me = join("Blake"); tick(60);
  assert.equal(me.slot, 0); assert.deepEqual(me.roster.map((r) => r.name), ["Blake", ...PEOPLE.slice(0, 3).map((p) => p.name)]); assert.ok(me.roster.every((r) => r.connected));
  const home = host.crew!.rivals.map((r) => { const m = host.sim.players.get(r.slot)!.move; return [m.x, m.z]; }); tick(400); assert.ok(host.crew!.rivals.every((r, i) => { const m = host.sim.players.get(r.slot)!.move; return Math.hypot(m.x - home[i][0], m.z - home[i][1]) > 5; }), "off they go");
  const friend = join("Tyson"); tick(30); assert.equal(friend.slot, 3); assert.equal(host.crew!.rivals.length, 2); assert.equal(host.sim.players.size, 4); assert.equal(host.sim.cops!.guests.length, 2);
  host.rematch(); let again = 0; me.onRematch = () => { again++; }; tick(30); assert.equal(host.crew!.rivals.length, 2, "two seats were left"); assert.equal(host.sim.players.size, 4); assert.deepEqual(host.sim.check(), []); void again; void YARD;
}));
