// RB35.1: BAD WEATHER ON THE LINE. Four bandits on the city, three of them a real distance away: 30, 80 and 150 ms there and back, with jitter, and packets lost. The game's channel is ordered and
// reliable, so a lost packet is never missing: it is LATE, and everything behind it waits its turn. That is what is imitated here (`rough`). They scrap over loot and the wanted thing for a while, one
// line goes silent for three seconds, and at the end every machine must agree with the host about everything. City only. This is code talking to code: not a test of anybody's broadband.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Match, TICK_MS, idle } from "./harness.ts";
import { ItemState, makeRng } from "../src/sim/sim.ts";
import { HostSession } from "../src/net/host.ts";
import { MAP, YARD } from "../src/sim/scene.ts";
import { CLOCK } from "../src/sim/clock.ts";
import { HOT } from "../src/sim/hot.ts";
import { LOOT } from "../src/sim/loot.ts";

const skip = MAP !== "city", PLAIN = { ...CLOCK };
/** one way, ms: half the round trip, a bit of jitter, and one message in `lose` held up by a resend (a round trip and a fifth of a second) */
const rough = (rtt: number, jitter: number, lose: number, seed: number) => { const r = makeRng(seed); return () => rtt / 2 + r() * jitter + (lose && r() < lose ? rtt + 200 : 0); };
for (const [name, jitter, lose] of [["a clear day", 4, 0], ["jitter and 2% of packets lost", 25, 0.02]] as const) test(`four of them, ${name}: one owner for everything, nothing made twice, nobody paid twice, and they all agree at the end`, { skip }, () => {
  Object.assign(CLOCK, PLAIN, { end: 0, sudden: 0 });
  try {
    const m = new Match(); m.host = new HostSession({ seed: 5, stock: true, match: { rounds: 2, start: 1, day: 150, night: 60, prep: 20 } }); const sim = m.host.sim, rng = makeRng(77); let silent = 0;
    const out = rough(80, jitter, lose, 3), lines = [0, rough(30, jitter, lose, 2), () => out() + Math.max(0, silent - m.clock.now), rough(150, jitter, lose, 4)], C = lines.map((l, i) => m.join("ABCD"[i], l)), P = (s: number) => sim.players.get(s)!, dir = [0, 0, 0, 0]; const at = { x: 0, z: 18 }; let grabs = 0;
    C.forEach((c, i) => { m.brains[i] = () => (rng() < 0.05 && (dir[i] = Math.hypot(P(i).move.x - at.x, P(i).move.z - at.z) > 3 ? Math.atan2(at.x - P(i).move.x, at.z - P(i).move.z) + rng() - 0.5 : rng() * 6.3), { ...idle(dir[i]), mz: rng() < 0.9 ? 1 : 0, sprint: rng() < 0.5, jump: rng() < 0.02, dodge: rng() < 0.008 }); });
    const bad: string[] = [], step = (s: number) => { for (let i = 0; i < s * 60; i++) { m.clock.advance(TICK_MS); m.host.tick(); C.forEach((c, j) => { if (c.status === "live") c.input(m.brains[j](c, m)); }); if (sim.tick % 30 === 0) for (const b of sim.check()) bad.push(b); } };
    step(HOT.after[1] + 3); assert.ok(C.every((c) => c.status === "live")); assert.equal(sim.hot.state as number, 1);
    // the wanted thing and an armful of loot, in the street, and all four round it
    const pile = [sim.items.find((i) => i.kind === sim.hot.kind && i.state === ItemState.World)!, ...sim.items.filter((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && !i.loan).slice(0, 12)], was = C.map((c) => c.stats.corrections);
    pile.forEach((it, k) => { it.x = at.x + Math.cos(k * 1.9) * (1 + (k % 4)); it.z = at.z + Math.sin(k * 1.9) * (1 + (k % 4)); it.y = 0; it.rest = true; it.moved = sim.tick; }); step(0.3);
    for (let s = 0; s < 110; s++) {
      if (s === 36) silent = m.clock.now + 3000;
      if (s % 30 === 0) for (let i = 0; i < 4; i++) { const v = P(i).move; v.x = at.x + (i - 1.5) * 1.3; v.z = at.z + 1.5; v.vx = v.vz = 0; }
      C.forEach((c, i) => { const near = c.items.filter((t) => t.state === ItemState.World && Math.hypot(t.x - c.me.x, t.z - c.me.z) < 2).sort((a, b) => Math.hypot(a.x - c.me.x, a.z - c.me.z) - Math.hypot(b.x - c.me.x, b.z - c.me.z))[0]; if (near && rng() < 0.8) { grabs++; c.act("grab", near.id); if (rng() < 0.4) c.act("grab", near.id); } else if (rng() < 0.12 && c.canPunch()) c.punch(rng() * 6.3); else if (rng() < 0.06) c.act("drop"); void i; });
      step(1 / 3); const who = [...sim.players.values()].filter((p) => p.held === pile[0].id || p.pockets.includes(pile[0].id)); assert.ok(who.length <= 1); if (who.length && sim.hot.state === 2) assert.equal(sim.hot.by, who[0].slot, "the news has the right name");
    }
    // everyone home, and what they carry banks: each thing once, the reward once
    for (let i = 0; i < 4; i++) { m.brains[i] = () => idle(0); const v = P(i).move, f = YARD.forts[i].mat; v.x = f.x; v.z = f.z; v.vx = v.vz = 0; v.knockT = 0; } step(0.5);
    // (and one more each, from the floor at home, so everybody has something to bank however the scrap went)
    const spare = sim.items.filter((i) => i.state === ItemState.World && i.rest && !i.loan && !i.cart && LOOT[i.kind].carry === "pocket").slice(0, 4); spare.forEach((it, i) => { const v = P(i).move; it.x = v.x + 0.6; it.z = v.z; it.y = 0; it.moved = sim.tick; }); step(1.2); C.forEach((c, i) => c.act("grab", spare[i].id)); step(13);
    if (YARD.scrapPad) { for (let i = 0; i < 4; i++) { const v = P(i).move; v.x = YARD.scrapPad.x + (i - 1.5) * 0.3; v.z = YARD.scrapPad.z; v.y = 0; v.vx = v.vz = 0; } step(0.5); } for (const c of C) { const ids = P(c.slot).bank.map((r) => r.id); for (const id of [...ids.slice(0, 3), ...ids.slice(0, 3)]) c.trade("salvage", [id], true); } step(3);
    const paid = sim.ledger.length; assert.deepEqual(bad, []); assert.ok(grabs >= 40 && paid >= 3, `${grabs} ${paid}`);
    for (const c of C) { const p = P(c.slot); assert.equal(c.inv.cash, p.cash); assert.deepEqual(c.inv.bank.map((r) => [r.id, r.kind]), p.bank.map((r) => [r.id, r.kind])); assert.deepEqual(c.inv.mats, p.mats); assert.equal(c.hot.state, sim.hot.state); assert.equal(c.hot.by, sim.hot.by); assert.ok(Math.hypot(c.me.x - p.move.x, c.me.z - p.move.z) < 0.02, `${c.slot} is ${Math.hypot(c.me.x - p.move.x, c.me.z - p.move.z).toFixed(3)} m out`); assert.deepEqual(c.items.filter((i) => i.owner >= 0).map((i) => i.id), C[0].items.filter((i) => i.owner >= 0).map((i) => i.id)); }
    console.log(`# ${name}: corrections in half a minute's scrap (each place reset is one): ${C.map((c, i) => c.stats.corrections - was[i]).join(" / ")}; grabs asked for ${grabs}`);
  } finally { Object.assign(CLOCK, PLAIN); }
});
