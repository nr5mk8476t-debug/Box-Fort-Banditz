// RB39.5: WHAT THE POLICE HOLD. (Three findings of an outside review, each reproduced here before it was fixed, and their neighbours.) A thing is the police's while they hold it and its shop's again the moment they don't; nobody
// keeps gear they were nicked with, however many bags there are; nothing in the evidence room stands in anything else, and everything in it can be got out. City with the square: BFB_MAP=city BFB_SQUARE=1.
import { test } from "node:test"; import assert from "node:assert/strict"; import { MAP, PLACED, YARD, LOOT_SPAWNS } from "../src/sim/scene.js"; import { SQUARE } from "../src/sim/square.js"; import { ItemState, Sim, type SimItem } from "../src/sim/sim.js"; import { LOOT, kindOf } from "../src/sim/loot.js"; import { starsOf } from "../src/sim/cops.js"; import { toWorld, toPlan } from "../src/sim/shops.js"; import { GEAR } from "../src/sim/gear.js"; import { BIT } from "../src/sim/gear.js"; import { hauled } from "../src/sim/haul.js";
import { home, quiet } from "./helpers-route.js"; import { FINDS } from "../src/sim/finds.js"; import { slotOf, pool } from "../src/sim/stockroll.js"; import { footClear } from "../src/sim/haul.js";
const skip = MAP !== "city" || !SQUARE, still = { mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false }, POLICE = PLACED.findIndex((s) => s.plan.id === "police");
export function town(seed = 9) {
  const sim = new Sim(seed, undefined, true, false); for (const n of ["A", "B", "C", "D"]) sim.addPlayer(n); for (const k of ["cops", "squad"] as const) (sim[k] as unknown as { step(): void }).step = () => {}; const P = (s: number) => sim.players.get(s)!; const seq = [0, 0, 0, 0];
  const run = (secs: number) => { for (let i = 0; i < Math.round(secs * 60); i++) { for (let s = 0; s < 4; s++) if (P(s).connected) sim.pushInput(s, { ...still, seq: ++seq[s], yaw: P(s).move.yaw }); sim.step(); sim.drainEvents(); } };
  const at = (s: number, x: number, z: number, y = 0) => { const m = P(s).move; m.x = x; m.z = z; m.y = y; m.vx = m.vy = m.vz = 0; }, away = (s: number) => at(s, 0, 60 + s * 2);
  const act = (s: number, k: string, item = 0, o: object = {}) => sim.action(s, { seq: P(s).actSeq + 1, k, item, ...o } as never);
  /** it is theirs, as if just picked up (and the staff have had their chance to notice) */
  const take = (s: number, it: SimItem) => { const p = P(s), big = hauled(it.kind); it.state = big ? ItemState.Held : ItemState.Pocket; it.owner = s; it.rest = false; it.taken = true; if (big) p.held = it.id; else p.pockets.push(it.id); p.invRev++; sim.staff.took(sim as never, s, it.id); };
  const bank = (s: number) => { const f = YARD.forts[s].mat; at(s, f.x, f.z); (sim as unknown as { bank(p: unknown): void }).bank(P(s)); };
  return { sim, P, run, at, away, act, take, bank };
}
/** stood in front of the shop's keeper, with this thing of theirs taken in plain view: how many stars */
function seen(t: ReturnType<typeof town>, shop: string, it: SimItem, slot = 0): number { const s = PLACED.find((q) => q.plan.id === shop)!, k = s.plan.keeper, [x, z] = toWorld(s, k.u + k.face[0] * 2, k.v + k.face[1] * 2); for (const st of t.sim.staff.list) { st.mode = 0; st.x = st.homeX; st.z = st.homeZ; st.yaw = st.homeYaw; } t.at(slot, x, z); t.P(slot).heat = 0; t.take(slot, it); return starsOf(t.P(slot).heat); }
const morning = (t: ReturnType<typeof town>) => { t.sim.restockShops(); };
for (const shop of ["tock", "crust"]) test(`${shop}: fresh stock where confiscated stock once stood is the SHOP's, and its staff mind`, { skip }, () => {
  const t = town(), it = t.sim.items.find((i) => i.slot?.shop === shop && !i.slot.prize && i.state === ItemState.World)!; assert.equal(seen(t, shop, it), 1, "to begin with");
  t.sim.bust(0, 0); t.run(0.1); t.P(0).jailT = 0; t.away(0); t.take(0, it); t.bank(0); assert.equal(it.state, ItemState.Gone); morning(t); assert.equal(it.state, ItemState.World); assert.equal(seen(t, shop, it, 1), 1, "after the police have had what stood there before");
});
test("nicked with gear on, twelve times over: it is never still yours", { skip }, () => { const t = town(); for (let k = 0; k < 12; k++) { const p = t.P(k % 4); p.owned = p.gear = BIT.shoes; t.sim.bust(k % 4, 0); t.run(0.1); p.jailT = 0; assert.equal(p.owned & BIT.shoes, 0, `arrest ${k + 1}`); t.act(k % 4, "wear", 1 + GEAR.findIndex((g) => g.id === "shoes")); assert.equal(p.gear, 0); } });
test("twelve big things confiscated: nothing stands in anything", { skip }, () => { const t = town(), bigs = t.sim.items.filter((i) => hauled(i.kind) && i.state === ItemState.World).slice(0, 12); for (const it of bigs) { t.take(0, it); t.sim.bust(0, 0); t.P(0).jailT = 0; t.away(0); }
  t.run(1); const st = PLACED[POLICE], out = t.sim.items.filter((i) => { const [u, v] = toPlan(st, i.x, i.z); return i.state === ItemState.World && u > 14 && v > 14.6; }); for (const a of out) for (const b of out) if (a.id < b.id) { const r = (i: SimItem) => Math.min(LOOT[i.kind].size[0], LOOT[i.kind].size[2]) / 2; assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > r(a) + r(b) || Math.abs(a.y - b.y) > 0.3, `${LOOT[a.kind].id} in ${LOOT[b.kind].id}`); } void kindOf; });
// ---- whose it is, whatever has happened to it
const RIGHT: Record<string, string[]> = { low: ["stan", "sole", "snip"], mid: ["rivet", "bass", "bowl"], high: ["tock", "crust"] };
for (const [cls, shops] of Object.entries(RIGHT)) for (const id of shops) test(`${cls}, ${id}: nicked with it, got back by somebody else, nicked again, banked by a third, restocked, three mornings running: always the police's in evidence, always the shop's on its shelf`, { skip }, () => {
  const t = town(11), shop = PLACED.findIndex((s) => s.plan.id === id), mine = t.sim.items.filter((i) => i.slot?.shop === id && !i.slot.drop); assert.ok(mine.length > 3);
  for (let day = 0; day < 3; day++) {
    const out = mine.filter((i) => i.state === ItemState.World), best = [...out].sort((a, b) => LOOT[b.kind].rarity - LOOT[a.kind].rarity)[0]; // (the best thing it has, and two others)
    for (const it of new Set([best, out[0], out[out.length - 1]])) {
      assert.equal(t.sim.staff.shopOf(it), shop, "on its shelf");
      t.away(0); t.take(0, it); t.sim.bust(0, 0); t.P(0).jailT = 0; t.away(0); assert.equal(t.sim.staff.shopOf(it), POLICE, "in evidence"); assert.ok(it.held);
      const r = t.sim.impound.of(it.id)!; assert.ok(r && r.at >= 0, "put out"); t.at(1, it.x, it.z); t.take(1, it); t.run(0.6); assert.equal(t.sim.staff.shopOf(it), POLICE, "in somebody's hands, still in the building"); assert.equal(t.sim.impound.of(it.id), undefined, "off the books");
      t.sim.bust(1, 0); t.P(1).jailT = 0; t.away(1); assert.equal(t.sim.impound.records.filter((q) => q.item === it.id).length, 1, "on the books once, not twice");
      t.take(2, it); t.away(2); t.run(0.6); assert.equal(it.held, false, "out of the building: nobody's evidence"); assert.notEqual(t.sim.staff.shopOf(it), POLICE); t.bank(2); assert.equal(it.state, ItemState.Gone); assert.equal(t.P(2).bank.length > 0, true);
      assert.deepEqual(t.sim.check(), []);
    }
    morning(t); for (const it of mine) { assert.equal(t.sim.staff.shopOf(it), shop); assert.ok(!it.held); }
  }
  const it = mine.find((i) => i.state === ItemState.World && !i.slot!.prize)!; (t.sim.staff as unknown as { warned: Map<number, number> }).warned.set(shop * 4 + 3, t.sim.tick); /* (RB43: told once already) */ const r = seen(t, id, it, 3); assert.equal(r > 0, cls !== "low", "and the shop still minds, in its own way");
});
test("the pools: a banana peel, a wanted thing, a find, a raid's loan and a lockpick start afresh, whoever had the last one", { skip }, () => {
  const t = town(), any = t.sim as unknown as { renew(i: SimItem): void; idle(i: SimItem): boolean }, it = t.sim.items.find((i) => i.state === ItemState.World && !i.slot?.prize)!; Object.assign(it, { held: true, taken: true, night: true, gear: 7, fortAt: 5, armAt: 9, laidBy: 2, by: 1 });
  t.sim.impound.add(it.id, 0, 0, "small"); any.renew(it); assert.deepEqual([it.held, it.taken, it.night, it.gear, it.fortAt, it.armAt, it.laidBy, it.by, it.stolen], [false, false, false, 0, 0, 0, -1, -1, undefined]); assert.equal(t.sim.impound.of(it.id), undefined);
  it.state = ItemState.Gone; assert.ok(any.idle(it)); it.held = true; assert.ok(!any.idle(it), "in the police's back room isn't free for the taking");
});
test("a new match is a new police station", { skip }, () => { const t = town(); t.P(0).gear = t.P(0).owned = BIT.shoes; t.sim.bust(0, 0); assert.equal(t.sim.impound.records.length, 1); const n = town(10); assert.equal(n.sim.impound.records.length, 0); assert.ok(n.sim.items.every((i) => !i.held)); });
/** stood in the middle of the room's side of something in there */
const beside = (t: ReturnType<typeof town>, s: number, it: SimItem, along = 0) => { const st = PLACED[POLICE], [u, v] = toPlan(st, it.x, it.z), [x, z] = toWorld(st, u > 22 ? u - 1 : u < 16 ? u + 1 : u - 1.1, v + along); t.at(s, x, z); };
// ---- gear
const everyBit = GEAR.map((_, i) => 1 << i);
test("ten nickings with different gear, every bag of it on the books, handed out once each, and what comes back is what went in", { skip }, () => {
  const t = town(), put: number[] = []; for (let k = 0; k < 10; k++) { const p = t.P(k % 4), g = everyBit[k % everyBit.length] | (k % 3 ? 0 : everyBit[(k + 1) % everyBit.length]); p.owned = p.gear = g; t.sim.bust(k % 4, 0); p.jailT = 0; put.push(g); t.away(k % 4); assert.equal(p.owned, 0); assert.equal(p.gear, 0); assert.equal(t.sim.impound.records.length, k + 1); t.run(0.55); assert.deepEqual(t.sim.check(), []); }
  assert.equal(t.sim.items.filter((i) => i.gear && i.state === ItemState.World).length, 4, "four bags out"); assert.equal(t.sim.impound.back.length, 6, "six in the back");
  // one player takes the lot: two off the bench, some at the hatch, and what is in the back is put out once they have gone
  const got: number[] = []; const push = (t.sim as unknown as { events: { push(e: unknown): number } }).events; void push; const hatch = t.sim.spotAt.findIndex((s) => s.kind === "hatch"), h = t.sim.spotAt[hatch];
  for (let guard = 0; guard < 60 && t.sim.impound.records.length; guard++) { const p = t.P(3); p.owned = p.gear = 0; p.jailT = 0;
    if (t.sim.impound.back.length) { t.at(3, h.x, h.z); t.act(3, "spot", hatch); t.run(0.8); } else { const bag = t.sim.items.find((i) => i.gear && i.state === ItemState.World)!; beside(t, 3, bag); t.act(3, "grab", bag.id); t.run(0.8); }
    if (p.owned) got.push(p.owned); }
  assert.equal(t.sim.impound.records.length, 0); assert.deepEqual([...got].sort((a, b) => a - b), [...put].sort((a, b) => a - b)); assert.deepEqual(t.sim.check(), []);
});
test("all four nicked in the same moment, hauling, pockets and packs full: everything they had is on the books, nothing twice, nothing left on them", { skip }, () => {
  const t = town(21), loose = t.sim.items.filter((i) => i.state === ItemState.World && !hauled(i.kind) && i.slot), big = t.sim.items.filter((i) => i.state === ItemState.World && hauled(i.kind) && i.slot); const had: number[] = [];
  for (let s = 0; s < 4; s++) { const p = t.P(s); p.owned = p.gear = everyBit.reduce((a, b) => (a | b), 0) & (BIT.shoes | BIT.backpack); for (let k = 0; k < 5; k++) { const it = loose[s * 5 + k]; t.take(s, it); had.push(it.id); } t.take(s, big[s]); had.push(big[s].id); }
  for (let s = 0; s < 4; s++) t.sim.bust(s, s); for (let s = 0; s < 4; s++) { const p = t.P(s); assert.deepEqual([p.held, p.pockets.length, p.gear, p.owned, p.haul], [0, 0, 0, 0, undefined]); assert.equal(p.nicked!.kinds.length, 6); assert.equal(p.nicked!.gear, BIT.shoes | BIT.backpack); }
  const books = t.sim.impound.records; assert.equal(books.length, 28); assert.equal(new Set(books.map((r) => r.item)).size, 28); for (const id of had) assert.ok(t.sim.impound.of(id)); assert.deepEqual(t.sim.check(), []);
  t.sim.bust(0, 0); assert.equal(books.length, 28, "nobody is nicked twice for one thing");
});
test("dropping out the moment you're nicked, or the moment you have it back: one of it, somewhere", { skip }, () => {
  const t = town(), p = t.P(0); p.owned = p.gear = BIT.shoes; t.sim.bust(0, 0); t.sim.setConnected(0, false); t.run(1); assert.equal(p.owned, 0); assert.equal(t.sim.impound.records.length, 1); t.sim.setConnected(0, true); t.run(0.2); assert.equal(p.owned, 0); assert.deepEqual(p.nicked, { kinds: [], gear: BIT.shoes, why: "" });
  const bag = t.sim.items.find((i) => i.gear && i.state === ItemState.World)!; p.jailT = 0; beside(t, 0, bag); t.act(0, "grab", bag.id); t.run(0.3); assert.equal(p.owned, BIT.shoes); assert.equal(t.sim.impound.records.length, 0); t.sim.setConnected(0, false); t.run(1); t.sim.setConnected(0, true); assert.equal(p.owned, BIT.shoes); assert.equal(t.sim.items.filter((i) => i.gear).length, 0);
});
test("two reach for one bag: one of them has it, and the other hasn't", { skip }, () => { const t = town(); t.P(0).owned = t.P(0).gear = BIT.shoes; t.sim.bust(0, 0); t.P(0).jailT = 0; t.away(0); const bag = t.sim.items.find((i) => i.gear && i.state === ItemState.World)!; for (const s of [1, 2]) { beside(t, s, bag, (s - 1.5) * 0.5); t.act(s, "grab", bag.id); } t.run(0.5); assert.equal(t.P(1).owned + t.P(2).owned, BIT.shoes); });
// ---- room for it
type Rect = { x: number; z: number; yaw: number; w: number; d: number; y: number; h: number };
const rect = (i: SimItem): Rect => ({ x: i.x, z: i.z, yaw: i.yaw, w: LOOT[i.kind].size[0] / 2, d: LOOT[i.kind].size[2] / 2, y: i.y, h: LOOT[i.kind].size[1] });
/** do two footprints overlap (by more than a centimetre), at the same height? */
function clash(a: Rect, b: Rect): boolean {
  if (a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01) return false;
  for (const o of [a, b]) for (const q of [0, Math.PI / 2]) { const ax = Math.cos(o.yaw + q), az = -Math.sin(o.yaw + q), ext = (r: Rect) => Math.abs(Math.cos(r.yaw) * ax - Math.sin(r.yaw) * az) * r.w + Math.abs(Math.sin(r.yaw) * ax + Math.cos(r.yaw) * az) * r.d; if (Math.abs((a.x - b.x) * ax + (a.z - b.z) * az) > ext(a) + ext(b) - 0.01) return false; }
  return true;
}
/** the big things a bandit can be nicked with */ const BIGS = LOOT.map((_, i) => i).filter((i) => hauled(i));
test("every big thing in the game, in every bay beside every other: in nothing and on nobody's toes", { skip }, () => {
  assert.ok(BIGS.length > 40); for (let n = 0; n < BIGS.length; n++) { const sim = quiet(4), its = sim.items.filter((i) => i.slot && i.state === ItemState.World).slice(0, 6), big = [...BIGS].sort((a, b) => Math.max(LOOT[b].size[0], LOOT[b].size[2]) - Math.max(LOOT[a].size[0], LOOT[a].size[2]));
    its.forEach((it, k) => { it.kind = BIGS[(n + (k ? k * 7 : 0)) % BIGS.length]; if (n < 6 && k !== n) it.kind = big[k]; const p = sim.players.get(k % 4)!; p.held = it.id; it.state = ItemState.Held; it.owner = p.slot; sim.bust(p.slot, 0); p.jailT = 0; });
    assert.equal(sim.impound.back.length, 0); for (const a of its) { assert.ok(footClear(sim.arena, a.kind, a.x, a.y, a.z, a.yaw, 0.02), `${LOOT[a.kind].id} in a wall or a shelf`); for (const b of its) if (a.id < b.id) assert.ok(!clash(rect(a), rect(b)), `${LOOT[a.kind].id} in ${LOOT[b.kind].id}`); } }
});
/** and the ones there really are in the city (the others are kept for old tests and pictures) */ const LIVE = new Set(LOOT_SPAWNS.flatMap((l) => [l.kind, ...(slotOf(l) ? pool(slotOf(l)!).flat() : [])])), REAL = BIGS.filter((k) => LIVE.has(k) || ["finds", "hot", "street"].includes(LOOT[k].shop));
const widest = (f: (s: readonly number[]) => number) => [...REAL].sort((a, b) => f(LOOT[b].size) - f(LOOT[a].size))[0], WORST = [...new Set([widest((s) => Math.min(s[0], s[2])), widest((s) => Math.max(s[0], s[2])), widest((s) => s[1])])];
for (let bay = 0; bay < 6; bay++) test(`bay ${bay + 1}: the widest, the longest and the tallest of them hauled out of the evidence room, out of the building and away`, { skip }, () => {
  WORST.forEach((kind, n) => { const sim = quiet(3), its = sim.items.filter((i) => i.slot && i.state === ItemState.World).slice(0, bay + 1); its.forEach((it, k) => { it.kind = k === bay ? kind : kindOf("rubber_duck"); const p = sim.players.get(3)!; p.held = it.id; it.state = ItemState.Held; it.owner = 3; sim.bust(3, 0); p.jailT = 0; p.move.x = 0; p.move.z = 60; }); const it = its[bay]; assert.equal(sim.impound.of(it.id)!.at, sim.impound.places.findIndex((q) => q.sort === "big") + bay);
    for (const o of its) if (o !== it) { sim.impound.drop(sim.impound.of(o.id)!); o.state = ItemState.Gone; o.held = false; } const r = home(sim, it.id, (bay + n) % 4, (x, z) => { const [u, v] = toPlan(PLACED[POLICE], x, z); return u < -3 || v < -3 || u > 27 || v > 25; }); assert.equal(r.inside, ""); assert.ok(r.banked && r.snags <= 1, `${LOOT[kind].id}: ${r.snags} snags, ${r.secs.toFixed(0)} s, at ${it.x.toFixed(1)}, ${it.z.toFixed(1)}`); });
});
test("forty things confiscated: every place full, the rest at the hatch, and every one of them can be had back", { skip }, () => {
  const t = town(31), all = t.sim.items.filter((i) => i.slot && i.state === ItemState.World), small = all.filter((i) => !hauled(i.kind)).slice(0, 28), big = all.filter((i) => hauled(i.kind)).slice(0, 12), ids = new Set<number>();
  for (const it of [...small, ...big]) { t.take(0, it); t.sim.bust(0, 0); t.P(0).jailT = 0; t.away(0); ids.add(it.id); } t.run(0.6); const I = t.sim.impound; assert.equal(I.records.length, 40); assert.equal(I.back.length, 40 - 14 - 6); assert.deepEqual(t.sim.check(), []);
  assert.deepEqual(t.sim.heldNow().b, [14, 0, 6]); const hatch = t.sim.spotAt.findIndex((s) => s.kind === "hatch"), h = t.sim.spotAt[hatch], back = new Set<number>(); let asks = 0;
  // from outside the room, nothing
  t.away(1); t.act(1, "spot", hatch); t.run(0.6); assert.equal(I.records.length, 40);
  while (I.records.length && asks++ < 200) { const p = t.P(1); t.at(1, h.x, h.z); t.act(1, "spot", hatch); t.run(0.7); if (!p.held && !p.pockets.length) { const it = t.sim.item(I.records.find((r) => r.at >= 0)!.item)!; beside(t, 1, it); t.act(1, "grab", it.id); t.run(0.7); } for (const id of [p.held, ...p.pockets].filter(Boolean)) back.add(id); t.away(1); t.P(1).move.y = 0; const was = [p.held, ...p.pockets].filter(Boolean); p.held = 0; p.pockets = []; p.haul = undefined; for (const id of was) { const it = t.sim.item(id)!; it.state = ItemState.Gone; it.sold = true; it.respawnT = Infinity; it.owner = -1; } t.run(0.6); }
  assert.equal(back.size, 40, `${asks} goes`); for (const id of ids) assert.ok(back.has(id)); assert.deepEqual(t.sim.check(), []);
});
test("at the bell the shops' things in evidence are gone, back room and all; the bags of gear are kept", { skip }, () => {
  const t = town(41), it = t.sim.items.find((i) => i.slot && !hauled(i.kind) && i.state === ItemState.World)!; t.P(0).owned = t.P(0).gear = BIT.shoes; t.take(0, it); t.sim.bust(0, 0); const I = t.sim.impound; assert.equal(I.records.length, 2);
  for (const r of I.records) if (r.sort === "gear") assert.ok(t.sim.item(r.item)!.held); (t.sim as unknown as { forfeit(i: SimItem): void }).forfeit(it); assert.equal(I.records.length, 1); assert.equal(I.records[0].sort, "gear"); morning(t); assert.equal(t.sim.staff.shopOf(it), PLACED.findIndex((s) => s.plan.id === it.slot!.shop));
});

// ==== RB41: four findings of an outside review of RB39.5, each reproduced first
const street = (t: ReturnType<typeof town>) => t.sim as unknown as { found: SimItem[]; findRoom(r: number): SimItem | null; findSpot(...a: unknown[]): unknown; search(p: unknown, n: number): boolean; rig(w: string | number): void; stuckIn(n: number): { loot: number } | undefined; refillFinds(): void; askHatch(p: unknown, n: number): void; tick: number };
const FULL = 400;
/** every spare thing the streets have, lying about somewhere of nobody's, and as many as there may ever be */
function litter(t: ReturnType<typeof town>) { const g = street(t); for (let k = 0; k < FULL; k++) { const it = g.findRoom(4); if (!it) break; Object.assign(it, { kind: kindOf("lonely_sock"), state: ItemState.World, x: 0.5 * (k % 40) - 10, y: 0, z: 150, rest: true, owner: -1, moved: t.sim.tick, serial: 9000 + k }); } assert.equal(g.findRoom(0), null, "no room left anywhere"); return g.found; }
test("RB41 (1): what the police hold is never made way for, however long it has stood there with nobody near; honest litter is", { skip }, () => {
  const t = town(), g = street(t), all = litter(t), mine = all.slice(0, 20); for (let s = 0; s < 4; s++) { for (const it of mine.slice(s * 5, s * 5 + 5)) t.take(s, it); t.sim.bust(s, 0); t.P(s).jailT = 0; t.away(s); }
  t.run(1); const books = t.sim.impound.records.filter((r) => r.item).map((r) => `${r.item}:${r.at}`); assert.equal(books.length, 20); assert.ok(t.sim.impound.back.length > 0, "and some in the back");
  for (const it of all) it.moved = -1e6; const was = new Map(mine.map((i) => [i.id, i.serial])), got = new Set<number>(); let n = 0;
  for (;;) { const it = g.findRoom(0); if (!it) break; assert.ok(!mine.includes(it), `item ${it.id} is evidence`); got.add(it.id); it.moved = t.sim.tick; if (++n > FULL) break; }
  assert.ok(got.size > 10, `honest litter is still cleared up (${got.size})`); t.run(1); assert.deepEqual(t.sim.impound.records.filter((r) => r.item).map((r) => `${r.item}:${r.at}`), books); for (const i of mine) { assert.equal(i.serial, was.get(i.id)); assert.ok(i.held); } assert.deepEqual(t.sim.check(), []);
});
test("RB41 (1): nor anything in a basket, on a plot, being banked, in a bag of gear, in somebody's hands, or being grabbed for", { skip }, () => {
  const t = town(), g = street(t), all = litter(t); for (const it of all) it.moved = -1e6; const free = () => { const it = g.findRoom(0); return it?.id; }, first = all.find((i) => i.id === free())!; const f = YARD.forts[1];
  for (const [what, bad, good] of [["in a basket", { cart: 1 }, { cart: 0 }], ["being banked", { fortAt: 5 }, { fortAt: 0 }], ["gear", { gear: 1 }, { gear: 0 }], ["somebody's", { owner: 2 }, { owner: -1 }], ["the police's", { held: true }, { held: false }], ["on a plot", { x: f.x, z: f.z }, { x: first.x, z: first.z }]] as const) { Object.assign(first, bad); assert.notEqual(free(), first.id, what); Object.assign(first, good); assert.equal(free(), first.id, `not ${what} any more`); }
});
const nth = (t: ReturnType<typeof town>, kind: string, k = 0) => t.sim.finds.map((f, i) => [f, i] as const).filter(([f]) => f.kind === kind)[k][1];
const blocked = (t: ReturnType<typeof town>, on: boolean) => { const g = street(t) as unknown as Record<string, unknown>; if (on) g.findSpot = () => null; else delete g.findSpot; };
const fist = (t: ReturnType<typeof town>, s: number, n: number) => { const f = t.sim.finds[n], r = FINDS[f.kind].r + 0.75, S = t.sim as unknown as { findAt: number[]; search(p: unknown, n: number): boolean }; t.sim.drainEvents(); S.findAt[n] = -1e6; for (const da of [0, 0.6, -0.6, 1.2, -1.2, 3.14]) { const a = f.yaw + da; t.at(s, f.x + Math.sin(a) * r, f.z + Math.cos(a) * r, (f as { y?: number }).y ?? 0); t.P(s).move.yaw = t.P(s).punchYaw = a + Math.PI; if (S.search(t.P(s), n)) break; } return t.sim.drainEvents().find((e) => e.t === "find") as unknown as { n: number; loot: number; again: boolean; stuck?: boolean } | undefined; };
test("RB41 (2): a jackpot that can't come out stays in the dumpster it is in, and comes out of that one, for whoever goes back", { skip }, () => {
  const t = town(), g = street(t), d = nth(t, "dumpster"), c = nth(t, "crate"), gold = kindOf("golden_bag"), epic = LOOT.findIndex((l) => l.rarity === 3 && l.carry === "drag"); assert.ok(gold >= 0 && epic >= 0);
  blocked(t, true); g.rig(LOOT[gold].id); let e = fist(t, 0, d); assert.deepEqual([e?.loot, e?.again, e?.stuck], [-1, true, true]); g.rig(LOOT[epic].id); e = fist(t, 1, c); assert.ok(e?.stuck, JSON.stringify(e)); assert.equal(g.stuckIn(d)?.loot, gold); assert.equal(g.stuckIn(c)?.loot, epic); assert.ok(!t.sim.searched[d] && !t.sim.searched[c]);
  // everybody else goes through every bin and vending machine there is: nothing in them that has no business there
  blocked(t, false); let looked = 0; t.sim.finds.forEach((f, n) => { if (f.kind !== "bin" && f.kind !== "vending") return; const q = fist(t, 2 + (n % 2), n); looked++; assert.notEqual(q?.loot, gold); if (q && q.loot >= 0 && f.kind === "bin") assert.ok(LOOT[q.loot].rarity < 4, `${LOOT[q.loot].name} out of a bin`); }); assert.ok(looked > 20);
  blocked(t, true); assert.ok(fist(t, 0, d)?.stuck, "still jammed, still in there"); assert.equal(g.stuckIn(d)?.loot, gold); blocked(t, false);
  assert.equal(fist(t, 3, d)?.loot, gold, "somebody else gets it"); assert.equal(fist(t, 0, d)?.loot ?? -1, -1, "once"); assert.equal(fist(t, 1, c)?.loot, epic); assert.equal(g.stuckIn(d), undefined); assert.deepEqual(t.sim.check(), []);
});
test("RB41 (2): the same with nowhere left to put anything; and it is gone with the rubbish in the morning, and in a new match", { skip }, () => {
  const t = town(), g = street(t), d = nth(t, "dumpster", 1); litter(t); g.rig("golden_bag"); { const e = fist(t, 0, d); assert.ok(e?.stuck, JSON.stringify(e)); } assert.ok(g.stuckIn(d)); for (const it of g.found) it.moved = -1e6; assert.equal(fist(t, 1, d)?.loot, kindOf("golden_bag"));
  const e = nth(t, "dumpster", 2); blocked(t, true); g.rig("golden_bag"); fist(t, 0, e); assert.ok(g.stuckIn(e)); g.refillFinds(); assert.equal(g.stuckIn(e), undefined); assert.equal(street(town(10)).stuckIn(e), undefined);
});
test("RB41 (3): the hatch gives you the thing you asked for or says why not, and never another; one of a thing goes to one person", { skip }, () => {
  const t = town(), h = t.sim.spotAt.find((s) => s.kind === "hatch")!, g = street(t), I = t.sim.impound; const bigs = t.sim.items.filter((i) => hauled(i.kind) && i.state === ItemState.World).slice(0, 9), small = t.sim.items.filter((i) => LOOT[i.kind].carry === "pocket" && i.state === ItemState.World && i.slot).slice(0, 18);
  for (const it of [...bigs, ...small]) { t.take(0, it); t.sim.bust(0, 0); t.P(0).jailT = 0; t.away(0); } t.run(0.6); const list = t.sim.heldNow().l; assert.equal(list.length, I.back.length); assert.ok(list.some((r) => hauled(r[1])) && list.some((r) => !hauled(r[1])));
  const ask = (s: number, n: number) => { t.P(s).spotT = 0; t.sim.drainEvents(); t.act(s, "evidence", n); return t.sim.drainEvents().filter((e) => e.t === "hatch" || e.t === "grab") as unknown as { t: string; why?: string; kind?: number }[]; };
  const big = list.filter((r) => hauled(r[1])), sm = list.filter((r) => !hauled(r[1]));
  assert.deepEqual(ask(1, big[0][0]), [], "from across town: nothing at all"); t.at(1, h.x, h.z); let e = ask(1, big[0][0]); assert.equal(e[0].t, "grab"); assert.equal(e[0].kind, big[0][1]);
  e = ask(1, big[1][0]); assert.deepEqual([e[0].t, e[0].why], ["hatch", "full"], "hands full: told so, and nothing else handed over"); assert.equal(t.P(1).pockets.length, 0); assert.ok(I.back.some((r) => r.n === big[1][0]));
  e = ask(1, sm[0][0]); assert.equal(e[0].kind, sm[0][1], "a pocket is free"); t.at(2, h.x, h.z); e = ask(2, sm[0][0]); assert.deepEqual([e[0].t, e[0].why], ["hatch", "gone"], "somebody else had it"); assert.equal(t.P(2).pockets.length, 0);
  t.sim.bust(2, 0); assert.deepEqual(ask(2, sm[1][0]), [], "not from the cell"); assert.deepEqual(ask(1, 1e6)[0].why, "gone"); void g; assert.deepEqual(t.sim.check(), []);
});
test("RB41 (4): the slate is clean after an arrest, after cooling off and for a new face; and what the card says is what happens", { skip }, () => {
  const t = town(), it = t.sim.items.find((i) => i.slot?.shop === "tock" && !i.slot.prize && i.state === ItemState.World)!, card = (s: number) => t.sim.staff.knownThings(s, t.sim.items, t.P(s).heat); assert.equal(seen(t, "tock", it), 1);
  { const p = t.P(0); p.pockets = p.pockets.filter((i) => i !== it.id); if (p.held === it.id) p.held = 0; Object.assign(it, { state: ItemState.World, owner: -1 }); assert.ok(card(0).includes(it.id), "while you are wanted for it they know"); t.take(0, it); assert.equal(starsOf(t.P(0).heat), 1, "and one theft is one star"); }
  t.sim.bust(0, 0); assert.deepEqual(card(0), []); t.P(0).jailT = 0; t.away(0); t.run(0.6); assert.equal(starsOf(t.P(0).heat), 0); assert.deepEqual(card(0), []);
  // the evidence guard watches it go: a star, and now it IS known
  const guard = t.sim.staff.list.find((s) => PLACED[s.shop].plan.id === "police" && s.guard)!; t.at(0, guard.x + Math.sin(guard.yaw) * 1.5, guard.z + Math.cos(guard.yaw) * 1.5); t.take(0, it); assert.ok(t.P(0).heat > 0, "a fresh offence is a fresh star");
  // cooled off, then wanted for something else: last time's thing is not "known"
  t.P(0).heat = 0; t.away(0); t.run(0.1); t.P(0).heat = 2; assert.deepEqual(t.sim.staff.knownThings(0, [{ id: it.id, serial: it.serial, state: 0 }], 2), []);
});

