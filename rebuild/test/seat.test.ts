// RB38.2: coming back gets you your own bandit (seat.ts, net/host.ts). The review's case: a window shut by accident in a room that is NOT full was given a brand new bandit, and its old token was thrown away.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Seats, type SeatBox, type SeatLocks } from "../src/seat.js";
import { HostSession } from "../src/net/host.js";
import { ClientSession } from "../src/net/client.js";
import { memoryPair } from "../src/net/transport.js";
import { yardArena } from "../src/sim/scene.js";

/** one browser: storage every window shares, and its locks. A window has storage of its own, which a copied tab copies */
class Browser {
  all = new Map<string, string>(); taken = new Set<string>(); now = 1e12; locking = true;
  static box(m: Map<string, string>): SeatBox { return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; }
  window(own = new Map<string, string>()) {
    const mine = new Set<string>(), B = this;
    const locks: SeatLocks = { request: async (name, _o, cb) => { if (B.taken.has(name)) { await cb(null); return; } B.taken.add(name); mine.add(name); await cb({}); if (mine.delete(name)) B.taken.delete(name); } };
    const seats = new Seats(Browser.box(own), Browser.box(this.all), this.locking ? locks : undefined, () => this.now, async () => { await new Promise((r) => setTimeout(r, 0)); });
    return { seats, own, /** it goes: `told` = with time to say so (a crash has none) */ gone(code: string, token: string, told = true) { if (told) seats.shut(code, token); for (const n of mine) B.taken.delete(n); mine.clear(); } };
  }
}
class Room {
  host = new HostSession({ seed: 5, stock: false }); arena = yardArena(); t = 0;
  tick(n: number) { for (let i = 0; i < n; i++) { this.t += 1000 / 60; this.host.tick(); } }
  async join(w: ReturnType<Browser["window"]>, name = "Bandit") {
    const [a, b] = memoryPair(); this.host.accept(b); const had = await w.seats.offer("ABCD"), c = new ClientSession(a, this.arena, { name, ...had }, () => this.t);
    for (let i = 0; i < 20 && c.status === "hello"; i++) { await new Promise((r) => setTimeout(r, 0)); this.tick(1); }
    if (c.status === "live") w.seats.sat("ABCD", c.token); else if (c.status === "full") w.seats.none("ABCD"); return { c, link: a };
  }
}
const people = (r: Room) => [...r.host.sim.players.values()].length;

for (const locking of [true, false]) test(`a window shut by accident gets its own bandit back in a room with seats to spare, and in a full one${locking ? "" : " (a browser with no locks)"}`, async () => {
  for (const others of [1, 3]) {
    const B = new Browser(), r = new Room(); B.locking = locking; for (let i = 0; i < others; i++) await r.join(new Browser().window(), "Mate");
    const w = B.window(), a = await r.join(w, "Tyson"), slot = a.c.slot; r.host.sim.players.get(slot)!.cash = 345;
    a.link.close(); r.tick(30); w.gone("ABCD", a.c.token);
    const w2 = B.window(), b = await r.join(w2, "Tyson");
    assert.equal(b.c.status, "live"); assert.equal(b.c.slot, slot); assert.equal(b.c.token, a.c.token); assert.ok(b.c.back); assert.equal(r.host.sim.players.get(slot)!.cash, 345); assert.equal(people(r), others + 1, "nobody new sat down");
  }
});
test("a refresh gets it back; so does a window whose computer never had time to say goodbye", async () => {
  const B = new Browser(), r = new Room(), w = B.window(), a = await r.join(w); a.link.close(); w.gone("ABCD", a.c.token);
  const same = B.window(w.own), b = await r.join(same); assert.equal(b.c.slot, a.c.slot); assert.ok(b.c.back);
  b.link.close(); same.gone("ABCD", b.c.token, false); const c = await r.join(B.window()); assert.equal(c.c.slot, a.c.slot); assert.ok(c.c.back); assert.equal(people(r), 1);
});
test("two windows open at once are two bandits: neither takes the other's seat, and a copied tab sits down as somebody new", async () => {
  const B = new Browser(), r = new Room(), w = B.window(), a = await r.join(w), b = await r.join(B.window()), copy = await r.join(B.window(new Map(w.own)));
  assert.equal(new Set([a.c.slot, b.c.slot, copy.c.slot]).size, 3); r.tick(30); assert.equal(a.c.status, "live"); assert.equal(b.c.status, "live"); assert.ok(!copy.c.back);
});
test("two shut, two opened: each gets one of the two back, never the same one", async () => {
  const B = new Browser(), r = new Room(), ws = [B.window(), B.window()], cs = [await r.join(ws[0]), await r.join(ws[1])]; cs.forEach((c, i) => { c.link.close(); ws[i].gone("ABCD", c.c.token); });
  const back = await Promise.all([r.join(B.window()), r.join(B.window())]); // (at the same moment)
  assert.deepEqual(back.map((x) => x.c.slot).sort(), cs.map((x) => x.c.slot).sort()); assert.ok(back.every((x) => x.c.back)); assert.equal(people(r), 2);
  const f = new Room(), D = new Browser(), w = [D.window(), D.window()], c = [await f.join(w[0]), await f.join(w[1])]; await f.join(new Browser().window()); await f.join(new Browser().window()); c.forEach((x, i) => { x.link.close(); w[i].gone("ABCD", x.c.token); }); // (and in a full room)
  const again = await Promise.all([f.join(D.window()), f.join(D.window())]); assert.ok(again.every((x) => x.c.status === "live" && x.c.back)); assert.equal(people(f), 4);
});
test("a seat the host has let go: a new bandit, and the dead token is forgotten; no answer at all: nothing is", async () => {
  const B = new Browser(), r = new Room(), w = B.window(), a = await r.join(w); a.link.close(); w.gone("ABCD", a.c.token); r.tick(121 * 60); assert.equal(people(r), 0);
  const w2 = B.window(); await w2.seats.offer("ABCD"); assert.ok(B.all.get("rb.seats.ABCD")!.includes(a.c.token), "asked, and not answered yet"); w2.gone("ABCD", "x", false);
  const b = await r.join(B.window()); assert.equal(b.c.status, "live"); assert.ok(!b.c.back); assert.ok(!B.all.get("rb.seats.ABCD")!.includes(a.c.token)); assert.ok(B.all.get("rb.seats.ABCD")!.includes(b.c.token));
  assert.deepEqual((await B.window().seats.offer("WXYZ")).spares, [], "another room is another matter");
});
