// RB42: the part of the match that MAKES the trouble in sim/trouble.ts happen. Only the host runs it. It keeps what is on (`on`, sent whenever `rev` moves), and puts everything back as it was when something ends, however it ends.
import { DISTRICTS, BOOMS, CRAZES, MAINS, SITES, TROUBLE, TROUBLES, TROUBLING, crazePays, districtOf, lorrySolids, mascotAt, pickSite, planTrouble, rollGolden, troubleNo, type Planned, type Trouble, type TroubleId } from "./trouble.js";
import { CLOCK, scavengeLeft, type TimeOfDay } from "./clock.js";
import { LOOT, type Material } from "./loot.js";
import { PLACED, YARD } from "./scene.js";
import { toWorld } from "./shops.js";
import { SIM_HZ } from "../../../shared/src/constants.js";
import type { Sim, SimEvent, SimItem, SimPlayer } from "./sim.js";
const HZ = SIM_HZ, WORLD = 0; // (ItemState.World)

/** what the match lends it: its private parts, by name, so that nothing else can reach them */
export interface Keys { say(e: SimEvent): void; rng(seed: number): () => number; idleOnShelf(it: SimItem): boolean; unsearch(n: number, got: { loot: number; coins: number; gag: number }): void; stillThere(n: number): boolean; fling(p: SimPlayer, vx: number, vy: number, vz: number): void; bump(p: SimPlayer, dx: number, dz: number): void; lights(shop: number, dark: boolean): void }
export class Troublemaker {
  on: Trouble[] = []; rev = 1; plan: Planned[] = []; /** (tests, the report) everything that has happened, and what could not */ readonly log: { id: TroubleId; round: number; ok: boolean; moved: number }[] = [];
  private rnd: () => number; private next = 0; private near: number[] = [0, 0, 0, 0]; private readonly used = new Set<number>(); private readonly usedMain = new Set<number>(); private readonly was = new Map<number, boolean>(); private readonly thrown = new Map<number, number>(); private drops: { at: number; it: SimItem; n: number }[] = [];
  private readonly boom = new Map<number, { part: number; had: number }>(); private readonly crazed = new Map<number, number>(); private golden = -1; private started = false;
  constructor(private readonly sim: Sim, private readonly k: Keys) { this.rnd = k.rng((sim.seed * 57 + 29) >>> 0); }
  private find(id: TroubleId): Trouble | undefined { const n = troubleNo(id); return this.on.find((t) => t.def === n && this.sim.tick < t.until); }

  step(tod: TimeOfDay) {
    const s = this.sim, live = tod.phase === "day" || tod.phase === "night"; if (!this.started && live) { this.started = true; this.plan = planTrouble(this.rnd, CLOCK.rounds, CLOCK.day, CLOCK.night, Math.max(1, s.players.size), TROUBLING.only); }
    // over, one way or another: put back what it changed
    if (this.on.length) { const over = this.on.filter((t) => s.tick >= t.until || !live); if (over.length) { this.on = this.on.filter((t) => !over.includes(t)); for (const t of over) this.ended(t); this.rev++; } }
    if (!live) { this.drops.length = 0; return; }
    while (this.next < this.plan.length) { const p = this.plan[this.next], night = TROUBLES[p.def].when === "night"; if (p.round < tod.day || (p.round === tod.day && !night && tod.phase === "night")) { this.next++; continue; } if (p.round > tod.day || night !== (tod.phase === "night") || tod.into < p.at) break; this.next++; this.start(TROUBLES[p.def].id, p.secs, tod); }
    for (let i = this.drops.length - 1; i >= 0; i--) if (s.tick >= this.drops[i].at) { this.drop(this.drops[i]); this.drops.splice(i, 1); }
    const main = this.find("burst"); if (main) for (const p of s.players.values()) { const dx = p.move.x - main.x, dz = p.move.z - main.z, d = Math.hypot(dx, dz), B = TROUBLE.burst; if (!p.connected || d > B.r || p.move.y > 0.6 || p.move.knockT > 0 || p.jailT > 0 || s.tick < (this.thrown.get(p.slot) ?? 0)) continue; this.thrown.set(p.slot, s.tick + B.again * HZ); const a = d > 0.2 ? Math.atan2(dx, dz) : this.rnd() * 6.283; this.k.fling(p, p.move.vx * 0.5 + Math.sin(a) * B.out, B.up, p.move.vz * 0.5 + Math.cos(a) * B.out); this.k.say({ t: "whoosh", p: p.slot }); }
    const bear = this.find("mascot"); if (bear) { const M = TROUBLE.mascot, at = mascotAt((s.tick - bear.from) / HZ); for (const p of s.players.values()) { if (!p.connected || p.jailT > 0 || p.move.knockT > 0 || p.move.y > 1.2 || s.tick < (this.thrown.get(p.slot) ?? 0) || Math.hypot(p.move.x - at.x, p.move.z - at.z) > M.r) continue; this.thrown.set(p.slot, s.tick + M.again * HZ); this.k.bump(p, Math.sin(at.yaw) * M.shove, Math.cos(at.yaw) * M.shove); this.k.say({ t: "bearhug", p: p.slot }); } }
    if (this.golden >= 0 && !this.k.stillThere(this.golden)) { const t = this.find("golden"); this.golden = -1; if (t) { t.until = s.tick; } }
  }
  /** make it happen now (the plan, or a test). False: it couldn't, and nothing has been changed */
  start(id: TroubleId, secs: number, tod?: TimeOfDay): boolean {
    const s = this.sim, def = troubleNo(id), t: Trouble = { def, from: s.tick, until: s.tick + Math.round(secs * HZ), x: 0, z: 0, arg: -1, much: 0 }; let ok = false, moved = 0;
    if (id === "delivery" || id === "moving") { const goods = this.pickGoods(id); if (goods.length >= 3) { const at = pickSite(this.rnd, YARD.forts, this.near, this.used); this.used.add(at); const S = SITES[at], left = tod ? scavengeLeft(tod) : secs; t.x = S.x; t.z = S.z; t.arg = at; t.until = s.tick + Math.round(Math.max(secs, left) * HZ); /* (the lorry stays till the bell: so may what fell out of it) */ goods.forEach((it, n) => this.drops.push({ at: s.tick + Math.round((3 + n * 0.55) * HZ), it, n })); moved = goods.length; ok = true; } }
    else if (id === "scrap") { t.arg = Math.floor(this.rnd() * BOOMS.length); t.much = Math.round(TROUBLE.boom[Math.floor(this.rnd() * 3)] * 100); this.boom.clear(); ok = true; }
    else if (id === "panic") { // (something people HAVE: more of it banked than anything else counts for more, but not only)
      const have = CRAZES.map((c, i) => ({ i, n: 1 + s.items.filter((it) => LOOT[it.kind].shop === c && it.state === WORLD && !it.sold).length + 6 * [...s.players.values()].reduce((q, p) => q + p.bank.filter((r) => LOOT[r.kind].shop === c).length, 0) })).filter((c) => c.n > 4 && PLACED.some((p) => p.plan.id === CRAZES[c.i])); if (have.length) { let w = this.rnd() * have.reduce((q, c) => q + c.n, 0); t.arg = have[have.length - 1].i; for (const c of have) { w -= c.n; if (w <= 0) { t.arg = c.i; break; } } t.much = Math.round(TROUBLE.panic[Math.floor(this.rnd() * 3)] * 100); this.crazed.clear(); ok = true; } }
    else if (id === "mustgo") { const l = PLACED.map((p, i) => ({ i, p })).filter(({ p }) => !p.plan.civic && !p.plan.unmanned && s.items.filter((it) => it.slot?.shop === p.plan.id && this.k.idleOnShelf(it)).length >= 5); if (l.length) { const doors = l.map(({ p }) => { const [x, z] = toWorld(p, p.plan.doors[0].at, -1); return { x, z }; }), n = pickSite(this.rnd, YARD.forts, this.near, new Set(), doors); t.arg = l[n].i; t.x = doors[n].x; t.z = doors[n].z; ok = true; } }
    else if (id === "golden") { const F = YARD.finds ?? [], l = F.map((f, i) => ({ f, i, x: f.x, z: f.z })).filter(({ f, x, z }) => f.kind === "dumpster" && YARD.forts.every((q) => Math.hypot(q.x - x, q.z - z) > 35) && ![...s.players.values()].some((p) => Math.hypot(p.move.x - x, p.move.z - z) < 14)); if (l.length) { const n = pickSite(this.rnd, YARD.forts, this.near, new Set(), l), c = l[n]; this.golden = c.i; this.k.unsearch(c.i, rollGolden(this.rnd)); // (told as a neighbourhood: a guess fourteen metres out)
        const a = this.rnd() * 6.283, d = 6 + this.rnd() * 8; t.x = c.x + Math.sin(a) * d; t.z = c.z + Math.cos(a) * d; t.arg = districtOf(c.x, c.z); t.until = Math.max(t.until, s.tick + (tod ? Math.round(scavengeLeft(tod) * HZ) : 0)); ok = true; } }
    else if (id === "blackout") { const d = Math.floor(this.rnd() * 4), Q = DISTRICTS[d]; t.x = Q.x; t.z = Q.z; t.arg = d; this.was.clear(); PLACED.forEach((p, i) => { const [x, z] = toWorld(p, p.plan.W / 2, p.plan.D / 2); if (p.plan.civic || districtOf(x, z) !== d) return; this.was.set(i, s.dark[i]); this.k.lights(i, true); }); ok = this.was.size > 0; }
    else if (id === "burst") { const l = pickSite(this.rnd, YARD.forts, this.near, this.usedMain, MAINS); this.usedMain.add(l); t.x = MAINS[l].x; t.z = MAINS[l].z; t.arg = l; ok = true; }
    else if (id === "mascot") ok = PLACED.some((p) => p.plan.id === "bearly");
    this.log.push({ id, round: tod?.day ?? 0, ok, moved }); if (!ok) return false; this.on.push(t); this.rev++; this.k.say({ t: "trouble", how: "start", ...t }); return true;
  }
  private ended(t: Trouble) { const id = TROUBLES[t.def].id; if (id === "blackout") { for (const [i, d] of this.was) this.k.lights(i, d); this.was.clear(); } if (id === "golden") this.golden = -1; this.k.say({ t: "trouble", how: "end", ...t }); }
  /** the match is over, or starting again: everything back where it was */
  clear() { for (const t of this.on.splice(0)) this.ended(t); this.drops.length = 0; this.rev++; }
  /** ONE GOOD THING AND A FEW SMALL ONES, off shelves nobody is anywhere near. Only what is on show and hasn't been touched; never the last thing a shop has; never more than its share of everything the shops hold */
  private pickGoods(id: TroubleId): SimItem[] {
    const s = this.sim, all = s.items.filter((it) => this.k.idleOnShelf(it)), total = all.reduce((n, it) => n + LOOT[it.kind].cash, 0), free = all.filter((it) => ![...s.players.values()].some((p) => p.connected && Math.hypot(p.move.x - it.x, p.move.z - it.z) < TROUBLE.near)), left: Record<string, number> = {}; for (const it of all) left[it.slot!.shop] = (left[it.slot!.shop] ?? 0) + 1;
    let room = total * TROUBLE.share; const out: SimItem[] = [], take = (l: SimItem[]) => { l = l.filter((it) => LOOT[it.kind].cash <= room && left[it.slot!.shop] > 3 && !out.includes(it)); if (!l.length) return; const it = l[Math.floor(this.rnd() * l.length)]; out.push(it); room -= LOOT[it.kind].cash; left[it.slot!.shop]--; };
    const big = free.filter((it) => it.slot!.prize && LOOT[it.kind].carry === "drag"), epic = this.rnd() < (id === "delivery" ? 0.35 : 0.1); if (epic) take(big.filter((it) => LOOT[it.kind].rarity === 3)); if (!out.length) take(big.filter((it) => LOOT[it.kind].rarity === 2)); if (!out.length) return []; if (id === "moving") take(big.filter((it) => LOOT[it.kind].rarity === 2));
    const small = free.filter((it) => LOOT[it.kind].carry === "pocket" && !it.slot!.prize); for (let i = 0; i < TROUBLE.small; i++) take(small); return out;
  }
  /** out of the back it comes (unless somebody has got to it on its shelf in the meantime: then it is theirs, and one fewer falls out) */
  private drop(d: { it: SimItem; n: number }) {
    const s = this.sim, t = this.find("delivery") ?? this.find("moving"), it = d.it; if (!t || !this.k.idleOnShelf(it) || [...s.players.values()].some((p) => p.connected && Math.hypot(p.move.x - it.x, p.move.z - it.z) < 6)) return;
    const S = SITES[t.arg], dx = S.long === "x" ? S.out : 0, dz = S.long === "z" ? S.out : 0, bulky = LOOT[it.kind].carry === "drag", side = bulky ? (d.n ? -1.25 : 0.45) : ((d.n % 2) * 2 - 1) * (0.45 + (d.n >> 1) * 0.42), far = bulky ? 2.2 : 1.1 + (d.n % 3) * 0.7; it.x = S.x + dx * far + dz * side; it.z = S.z + dz * far + dx * side; it.y = 0.9; it.vx = dx * 0.7; it.vz = dz * 0.7; it.vy = 1.4; it.spin = 1.5; it.yaw = this.rnd() * 6; it.rest = false; it.moved = s.tick; it.by = -1; this.k.say({ t: "spill", item: it.id, kind: it.kind });
  }
  /** the lorry is in your way */
  solids(out: { x: number; z: number; r?: number }[]) { for (const t of this.on) if (TROUBLES[t.def].id === "delivery" || TROUBLES[t.def].id === "moving") out.push(...lorrySolids(t)); }
  /** nobody in that shop minds what you take, just now */
  free(shop: string): boolean { const t = this.find("mustgo"); return !!t && PLACED[t.arg]?.plan.id === shop; }
  /** the power is off there: its switch does nothing */
  dead(shop: number): boolean { return this.was.has(shop); }
  /** what a sale is worth on top, because everybody wants one (only told: `pay` counts it) */
  extra(slot: number, kinds: readonly number[], pay = false): number { const t = this.find("panic"); if (!t) return 0; const had = this.crazed.get(slot) ?? 0, n = crazePays(kinds, t.arg, t.much, had); if (pay && n) this.crazed.set(slot, had + n); return n; }
  /** more of the one material, for scrapping it now. The odd fractions are kept until the next one, so it comes to the same whether they are brought one at a time or in a barrow */
  scrap(slot: number, parts: Partial<Record<Material, number>>): { m: Material; n: number } | null { const t = this.find("scrap"), m = t ? BOOMS[t.arg] : undefined; if (!t || !m || !parts[m]) return null; const b = this.boom.get(slot) ?? { part: 0, had: 0 }; this.boom.set(slot, b); b.part += (parts[m]! * t.much) / 100; const n = Math.min(Math.floor(b.part + 1e-9), TROUBLE.units - b.had); if (n <= 0) return null; b.part -= n; b.had += n; return { m, n }; }
}
