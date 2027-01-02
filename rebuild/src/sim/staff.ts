// SHOP STAFF THAT REACT (RB8, Blake: "depends on the class"). The host runs them; they are part of the match's rules.
//
//   What they notice: you TAKING something while they can see you, or CARRYING something of theirs in your hands
//   through the shop in their sight. What's in your pockets is hidden once it's in there.
//   LOW shops:  the keeper comes after you himself. If he reaches you he knocks what you're carrying out of your
//               hands. He gives up when you drop his stock, get out of his shop, or after a few seconds.
//   MID shops:  the keeper stays put and calls it in: your HEAT goes up (the cops, when they exist, come for heat).
//   HIGH shops: the alarm goes off (more heat) and the GUARD comes after you.
//   Anyone chasing you can be punched: they sit down for a few seconds.
//
// They see with the same eyes the floorplan checks use (shopcheck.sees) and walk the same grid (shopcheck.path), so a
// keeper can only go where a player can. No engine imports.
import { DARK } from "./shops6.js";
import { LOOT } from "./loot.js";
import { PLACED, KEEPERS } from "./scene.js";
import { toWorld, toPlan, inYard, holdSpots, UPPER, type PlacedShop } from "./shops.js";
import { gridOf, nearest, pieces, way, cellOf, posOf, sees, BODY, type Grid } from "./shopcheck.js";
import { COPS, STAFF } from "./tune.js"; import { starsOf } from "./cops.js";
import { SIM_DT } from "../../../shared/src/constants.js";

export const StaffMode = { Post: 0, Chase: 1, Back: 2, Down: 3, /** (RB22.5) under the counter */ Duck: 4, /** (RB43) stood over something he has got back */ Gloat: 5 } as const;
export type StaffMode = (typeof StaffMode)[keyof typeof StaffMode];
export interface StaffState {
  id: number; shop: number; guard: boolean;
  /** (RB22.5) what they are: it decides what they do about trouble */
  role: "keeper" | "guard" | "hand" | "cashier" | "manager" | "driver" | /** (RB39) works upstairs: sees that floor, and down over the rail, and rings the police. Never leaves it */ "aloft";
  /** (RB22.5) after someone whatever they carry (they were hit, or this is the manager), and how long this has gone on (s) */
  angry: boolean; rage: number;
  /** who floored them (a slot, or -1): what they do about it when they get up depends on who they are */
  grudge: number;
  /** (RB18) they work the shop's YARD: they watch and chase out there, and the others only indoors */
  yard: boolean;
  homeX: number; homeZ: number; homeYaw: number;
  x: number; z: number; yaw: number;
  /** (RB39) the floor they stand on (m) */
  y: number;
  mode: StaffMode;
  /** who they're after (a slot, or -1), and seconds: into the chase, or left on the floor */
  target: number; t: number;
  route: [number, number][]; ri: number; repath: number;
  /** (RB43) a way across the city he has asked for; seconds left of a tackle, and of getting his breath back after one that missed; how long he has been out in the street */
  /** (RB43) what he is standing over (an item) */ prize: number; /** (RB43.8) going straight at them; and not to, until this tick */ line: boolean; wary: number; ask: [number, number] | null; lunge: number; puff: number; out: number;
  /** (RB43.1) WHICH thing it is he stands over (ids are used again), and who has robbed him since: he can't leave it, but he hasn't forgotten */ serial: number; next: number;
  /** the last tick anything about them changed (what the host needs to send) */
  moved: number;
}
/** what the staff need from the match (the Sim gives it) */
export interface StaffHost {
  tick: number;
  players: Map<number, { slot: number; connected: boolean; held: number; pockets: number[]; heat: number; jailT?: number; invRev: number; blame?: string; callAt?: number; move: { x: number; y: number; z: number; knockT: number; immuneT?: number } }>;
  item(id: number): { id: number; serial: number; kind: number; homeX: number; homeZ: number; state?: number; cart?: number } | undefined;
  emit(e: StaffEvent): void;
  /** he has got them: down they go, and (RB43) he takes back what is his shop's. What he took (a kind), or -1 */
  nab(slot: number, shop?: number, /** out: the big thing left on the floor for him to stand over */ big?: { item: number }): number | void;
  /** (RB43) he has stood over it long enough: it is his shop's again. What it was, or -1 if it has gone from under him */
  reclaim?(itemId: number, slot: number): number;
  /** (RB43) the city's streets, for a shopkeeper who has run out of his shop after somebody. None on a map without them */
  street?: { clear(ax: number, az: number, bx: number, bz: number): boolean };
  /** (RB22.5) put this player on the floor for a moment (false: they can't be, just now) */
  shove(slot: number, secs: number, keep?: boolean): boolean;
  /** (RB38) the bell under a counter: does a policeman on his beat near enough to hear it come? */
  bell?(x: number, z: number): boolean;
  /** (RB39) is there something solid (a floor, a wall) between an eye and a spot? Only asked when one of the two is upstairs */
  blocked?(ex: number, ey: number, ez: number, tx: number, ty: number, tz: number): boolean;
  /** (RB43.1) ... and between a pair of hands and a bandit: railings count */
  between?(ex: number, ey: number, ez: number, tx: number, ty: number, tz: number): boolean;
  /** (RB42) EVERYTHING MUST GO: are they past caring in that shop, just now? */
  past?(shop: string): boolean;
  /** (RB39) somebody is looking straight at this wanted player: the police still know where they are */
  spotting?(slot: number): void;
  /** (RB20) the shops whose lights are off */
  dark?: boolean[];
}
export type StaffEvent =
  | { t: "spotted"; staff: number; p: number; how: "chase" | "call" | "alarm" | "bell" | /** (RB43) a medium shop's first word about something small */ "warn" | /** (RB43.1) he is standing over somebody else's */ "busy"; shop: string }
  | { t: "nab"; staff: number; p: number; /** (RB22.5) the manager's handsaw */ saw?: boolean; /** (RB43) what he took back, and for which shop */ kind?: number; shop?: string; /** (RB43) he is standing over it: not gone yet */ guards?: boolean }
  | { t: "reclaim"; staff: number; p: number; kind: number; shop: string }
  | { t: "lunge"; staff: number; p: number }
  | { t: "duck"; staff: number }
  | { t: "outrage"; staff: number; p: number; shop: string }
  | { t: "bop"; by: number; staff: number };

interface Room { s: PlacedShop; grid: Grid | null; x0: number; x1: number; z0: number; z1: number; /** (RB39) the foot of its stairs */ foot: [number, number] | null }

/** (RB39.2) how serious it is to be seen taking one of these from this shop: the one rule the staff go by */
function offence(plan: PlacedShop["plan"], kind: number) { const posh = plan.tier === "high" && !!plan.nook, big = kind >= 0 && LOOT[kind].carry === "drag", prize = posh && big; return { prize, cls: posh && !prize ? "mid" as const : plan.tier, size: prize || (plan.tier === "mid" && !plan.nook && big) ? 2 : 1, /** something you have to haul */ big }; }
/** (RB39.2) what the card on a thing says BEFORE you take it: what happens if one of the staff sees you. `stars`: for a bandit who isn't wanted. Null: there's nobody to mind. (The words follow `witness`; `test/risk.test.ts` steals one of each in every shop and compares) */
export function riskOf(plan: PlacedShop["plan"], kind: number): { stars: number; how: "chase" | "bell" | "call" | "alarm" | "warn"; after: boolean; /** (RB43) the stars you get if you are SEEN OFF with it: he tries himself first */ later?: number } | null {
  if (plan.unmanned) return null; if (plan.minds) return plan.minds === "bell" ? { stars: 0, how: "bell", after: false } : { stars: starsOf(STAFF.heatCall), how: "call", after: false };
  const { cls, prize, big } = offence(plan, kind), after = (cls === "mid" && big) || cls === "low" || !!plan.guard || plan.id === "bearly" || !!plan.handChases;
  if (cls === "mid" && plan.tier === "mid" && big && !plan.guard && !plan.handChases) return { stars: 0, how: "chase", after: true, later: starsOf(STAFF.heatCall) };
  if (cls === "mid" && plan.tier === "mid" && !big) return { stars: 0, how: "warn", after: !!plan.handChases || !!plan.guard || plan.id === "bearly" };
  return cls === "low" ? { stars: 0, how: "chase", after } : { stars: starsOf(Math.max(prize ? COPS.stars[1] : 0, cls === "high" ? STAFF.heatAlarm : STAFF.heatCall)), how: cls === "high" ? "alarm" : "call", after };
}

export class Staff {
  readonly list: StaffState[] = [];
  private rooms: Room[];
  /** per shop, per player: the tick until which nothing more is said about them (`quiet`), and how serious what was last said was (`loud`: 1 something small, 2 a posh small shop's prize). Only something WORSE is worth interrupting for (RB39.2) */
  private quiet: number[][]; private loud: number[][];
  /** (RB39.2) which stolen things each bandit has already been reported for. One theft is one offence: being looked at with it for a minute isn't ten. Wiped once they aren't wanted any more */
  private booked: Set<number>[] = [new Set(), new Set(), new Set(), new Set()];

  constructor(placed: PlacedShop[] = PLACED, posts = KEEPERS) {
    this.rooms = placed.map((s) => {
      const [ax, az] = toWorld(s, 0, 0), [bx, bz] = toWorld(s, s.plan.W, s.plan.D);
      return { s, grid: null, x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz), foot: holdSpots(s)?.[0] ?? null };
    });
    this.quiet = placed.map(() => [0, 0, 0, 0]); this.loud = placed.map(() => [0, 0, 0, 0]);
    // (RB22.7) every shop's floor grid is made NOW, as the match is made, not in the middle of the first chase there
    // (RIVET's took 12.6 ms: most of a frame). It is kept by plan, so later matches don't make it again.
    for (const r of this.rooms) { r.grid = gridOf(r.s.plan); pieces(r.grid, BODY * 0.8); } // (RB39.5: and which of its floor hangs together: `nearest`)
    posts.forEach((k, id) => {
      const shop = placed.findIndex((s) => s.plan.id === k.shop);
      if (shop >= 0) this.list.push({ id, shop, guard: k.guard, role: k.role ?? (k.guard ? "guard" : k.yard ? "hand" : "keeper"), angry: false, rage: 0, grudge: -1, yard: !!k.yard, homeX: k.x, homeZ: k.z, homeYaw: k.yaw, y: k.y ?? 0, x: k.x, z: k.z, yaw: k.yaw, mode: StaffMode.Post, target: -1, t: 0, route: [], ri: 0, repath: 0, prize: 0, serial: 0, next: -1, ask: null, line: false, wary: 0, lunge: 0, puff: 0, out: 0, moved: 0 });
    });
  }
  /** which shop's floor a point is on (-1 = none) */
  shopAt(x: number, z: number, margin = 0): number {
    return this.rooms.findIndex((r) => x > r.x0 - margin && x < r.x1 + margin && z > r.z0 - margin && z < r.z1 + margin);
  }
  /** (RB39.5) whose this thing is, asked afresh each time: the police's while they hold it, else the shop's where its shelf is. (It used to be worked out once and kept. A fresh cake on a shelf whose last cake had been confiscated was "the
   *  police's", and the shop let you walk out with it; the wanted thing, and a lockpick on a floor, belonged to wherever the last one had been) */
  shopOf(it: { homeX: number; homeZ: number; held?: boolean }): number { return it.held ? this.police : this.shopAt(it.homeX, it.homeZ, 0.4); }
  /** (RB39.5) which of these things, lying about, this bandit has already been reported for (the card on them says so) */
  knownThings(slot: number, items: readonly { id: number; serial: number; state: number }[], heat = 1): number[] { const mine = this.booked[slot]; return mine?.size && heat > 0 ? items.filter((it) => it.state === 0 && mine.has(it.serial)).map((it) => it.id) : []; }
  /** (RB41) the slate is clean: nicked, or cooled off, or somebody new in the seat. It used to be wiped only when the NEXT theft was written on it: so the card on a thing in the evidence room said they knew about it already, and taking it was a fresh star; and a
   *  punch after the stars had gone brought last week's theft back with it, forgiven */
  forget(slot: number) { this.booked[slot]?.clear(); }
  private readonly police = PLACED.findIndex((s) => s.plan.id === "police");
  private shopOfItem(h: StaffHost, id: number): number { const it = h.item(id); return it ? this.shopOf(it) : -1; }
  private grid(shop: number): Grid { const r = this.rooms[shop]; return (r.grid ??= gridOf(r.s.plan)); }
  /** is this player carrying this shop's goods, in their hands (or, with `pockets`, anywhere on them)? */
  private carrying(h: StaffHost, p: { held: number; pockets: number[] }, shop: number, pockets: boolean): boolean {
    if (p.held && this.shopOfItem(h, p.held) === shop) return true;
    return pockets && p.pockets.some((id) => this.shopOfItem(h, id) === shop);
  }
  /** (RB18) is that spot on this member of staff's side of the shop? A shop with no yard is all one side. `slack`: how far over the line still counts. */
  private theirs(st: StaffState, x: number, z: number, slack = 0): boolean {
    const r = this.rooms[st.shop], plan = r.s.plan;
    if (!plan.yards || st.role === "manager") return true; // (the manager goes wherever in his shop you do)
    const [u, v] = toPlan(r.s, x, z);
    return st.yard ? inYard(plan, u, v, slack) : !inYard(plan, u, v, -slack);
  }
  /** can this member of staff see that spot (from where they stand, the way they face)? */
  private canSee(h: StaffHost, st: StaffState, m: { x: number; y: number; z: number }, far = 1): boolean {
    const { x, z } = m;
    // (RB39) one of them upstairs: what counts is the line between an eye and a chest, and what floor, wall or stair is in its way. No floor hides you from somebody who can see over the rail; none lets anybody see through it
    if (st.y > 1 || m.y > UPPER) {
      const dx = x - st.x, dz = z - st.z, d = Math.hypot(dx, dz); if (d > STAFF.range * far) return false;
      if (d > 1) { let a = Math.atan2(dx, dz) - st.yaw; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; if (Math.abs(a) > STAFF.fov / 2) return false; }
      return !!h.blocked && !h.blocked(st.x, st.y + 1.55, st.z, x, m.y + 1.15, z);
    }
    const r = this.rooms[st.shop], [u, v] = toPlan(r.s, st.x, st.z), [pu, pv] = toPlan(r.s, x, z);
    const [fu, fv] = toPlan({ ...r.s, xEast: 0, zFront: 0 }, Math.sin(st.yaw), Math.cos(st.yaw));
    return sees(r.s.plan, { u, v, face: [fu, fv], name: "" }, pu, pv, 1.2, STAFF.fov, STAFF.range * far);
  }

  /** (RB43) is one of them standing over this thing? */
  guarding(itemId: number): StaffState | undefined { return this.list.find((s) => s.mode === StaffMode.Gloat && s.prize === itemId); }
  /** (RB43) is anybody who works there, and would do something about it, looking at this spot just now? (What anyone can see for themselves by looking at them: the computer's bandits ask) */
  watched(h: StaffHost, x: number, z: number): boolean { const shop = this.shopAt(x, z, 0.3); if (shop < 0) return false; const at = { x, y: 0, z }; for (const st of this.list) if (st.shop === shop && st.mode !== StaffMode.Down && st.mode !== StaffMode.Duck && st.role !== "cashier" && this.canSee(h, st, at, h.dark?.[shop] ? DARK.sight : 1)) return true; return this.rooms[shop].s.plan.minds === "camera"; }
  /** A player has just taken this item into their hands or a pocket. */
  took(h: StaffHost, slot: number, itemId: number) {
    const shop = this.shopOfItem(h, itemId), p = h.players.get(slot);
    if (shop < 0 || !p) return;
    // (only a thing still in its own shop: picking your dropped loot up in the street is nobody's business)
    if (this.shopAt(p.move.x, p.move.z, 0.5) !== shop) return;
    this.witness(h, p.slot, shop, itemId);
  }
  /** (RB39.2) heat for this theft, unless it has been booked already. A prize out of a posh small shop is never less than two stars */
  private book(h: StaffHost, p: { slot: number; heat: number; invRev: number; blame?: string; callAt?: number }, itemId: number, heat: number, least = 0, posh = false): boolean {
    const mine = this.booked[p.slot], key = h.item(itemId)?.serial ?? itemId; if (p.heat <= 0) mine.clear(); if (mine.has(key)) return false; mine.add(key);
    if (p.heat <= 0) p.callAt = (h.tick ?? 0) + Math.round((posh ? COPS.answerPosh : COPS.answer) * 60); // (RB39.5: it takes the station this long to pick up the telephone. Your stars are up at once)
    p.heat = Math.min(STAFF.heatMax, Math.max(least, p.heat + heat)); p.blame = "shop:" + (PLACED[this.shopOfItem(h, itemId)]?.plan.id ?? ""); p.invRev++; return true;
  }
  private warned = new Map<number, number>();
  /** If any of the shop's staff can see this player with this thing right now, they react. */
  private witness(h: StaffHost, slot: number, shop: number, itemId: number) {
    const p = h.players.get(slot)!, thing = h.item(itemId), plan = this.rooms[shop].s.plan; if (h.past?.(plan.id)) return;
    // (RB39) in a posh SMALL shop the alarm is for the good thing. Somebody seen pocketing a watch strap gets a telephone call: one star, as in any smart shop. (RB39.2: it goes by the thing just TAKEN, not by whatever else is in their hands)
    const { prize, cls, size, big } = offence(plan, thing?.kind ?? -1);
    const again = p.heat > 0 && this.booked[slot].has(thing?.serial ?? itemId);
    if (h.tick < this.quiet[shop][slot] && size <= this.loud[shop][slot] && !(again && plan.nook)) return;
    const crew = this.list.filter((st) => st.shop === shop && st.mode !== StaffMode.Down && st.mode !== StaffMode.Duck && st.role !== "cashier");
    const far = h.dark?.[shop] ? DARK.sight : 1; // (and with the lights off they see less far)
    const seen = crew.filter((st) => this.theirs(st, p.move.x, p.move.z) && this.canSee(h, st, p.move, far));
    const mind = this.rooms[shop].s.plan.minds, till = mind ? crew.find((st) => st.role === "keeper") ?? seen.find((st) => st.role === "aloft") : undefined;
    if (mind === "camera" && till && !h.dark?.[shop] && !seen.length && p.move.y <= UPPER) seen.push(till); // (the camera never blinks. Whoever is on the till has to be on their feet to do anything about it)
    if (!seen.length) return;
    // (RB43.1) one who is standing over something he has just won back stays there, whoever else is helping themselves: he sees it, he shouts, he rings for somebody, and he remembers. (He used to run off after the second thief and leave it: two friends could rob any keeper blind)
    const free = (st: StaffState) => st.mode !== StaffMode.Gloat, kept = seen.find((st) => !free(st)) ?? (this.rooms[shop].s.plan.minds ? undefined : crew.find((st) => !free(st))); if (kept && kept.grudge !== slot) kept.next = slot;
    // (already reported for this very thing: nothing more to tell anybody. But a small shop's guard comes straight after them again: he has called it in once)
    if (again && plan.nook && !mind) { const g = crew.find((st) => st.guard); if (g && free(g) && g.mode !== StaffMode.Chase) { this.chase(h, g, slot); g.t = STAFF.radio; } return; }
    this.quiet[shop][slot] = h.tick + Math.round((cls === "mid" && !big ? STAFF.calmMid : STAFF.calm) * 60); this.loud[shop][slot] = size;
    if (mind && till) {
      till.yaw = Math.atan2(p.move.x - till.x, p.move.z - till.z); till.moved = h.tick;
      if (mind === "camera") { if (!this.book(h, p, itemId, STAFF.heatCall)) return; } else h.bell?.(till.x, till.z);
      h.emit({ t: "spotted", staff: till.id, p: slot, how: mind === "camera" ? "call" : "bell", shop: plan.id }); this.trouble(h, shop, slot, p.move.x, p.move.z, null); return;
    }
    // who goes after them: the guard if there is one, else (a low shop) the keeper
    const chaser = seen.find((st) => st.guard && free(st)) ?? crew.find((st) => st.guard && free(st)) ?? (cls === "low" || plan.id==="bearly" || (cls === "mid" && big) ? // (RB43: a medium shop rings the police about a small thing; for a big one its keeper comes after you as well)
        seen.find((st) => free(st) && !st.guard && st.role !== "manager" && st.role !== "aloft") : undefined)
      ?? (plan.handChases ? crew.find((st) => st.yard && free(st)) : undefined); // (the mechanic: the police are called AND he comes after you)
    // (RB43) a MEDIUM shop, and something small: the first time in a minute is a warning. The next one rings the police
    if (plan.tier === "mid" && !big && !again) { const k = shop * 4 + slot, was = this.warned.get(k) ?? -1e9; this.warned.set(k, h.tick); if (h.tick - was > STAFF.warned * 60) { this.quiet[shop][slot] = h.tick + Math.round(STAFF.calm * 60); if (chaser && chaser.mode !== StaffMode.Chase) this.chase(h, chaser, slot); h.emit({ t: "spotted", staff: (chaser ?? seen[0]).id, p: slot, how: "warn", shop: plan.id }); return; } }
    // (RB43) ... and something BIG: he comes after you himself first. Get away from him with it, and THEN he rings the police
    // (RB43.1: unless he is already after somebody else. His mind was changed for him, and the first thing was never heard of again)
    if (plan.tier === "mid" && big && !again && chaser && !chaser.guard && chaser.role !== "hand" && !(chaser.mode === StaffMode.Chase && chaser.target !== slot)) { if (chaser.mode !== StaffMode.Chase) this.chase(h, chaser, slot); chaser.prize = itemId; h.emit({ t: "spotted", staff: chaser.id, p: slot, how: "chase", shop: plan.id }); this.trouble(h, shop, slot, p.move.x, p.move.z, null, true); return; }
    if (cls === "low" && !chaser && kept) { kept.yaw = Math.atan2(p.move.x - kept.x, p.move.z - kept.z); kept.moved = h.tick; h.emit({ t: "spotted", staff: kept.id, p: slot, how: "busy", shop: plan.id }); return; }
    const told = cls === "low" || this.book(h, p, itemId, cls === "high" ? STAFF.heatAlarm : STAFF.heatCall, prize ? COPS.stars[1] : 0, plan.tier === "high" && !!plan.nook);
    if (chaser && chaser.mode !== StaffMode.Chase) this.chase(h, chaser, slot);
    if (!told) return; // (the big shops: their guard is after them again, and that's all)
    h.emit({ t: "spotted", staff: (chaser ?? seen[0]).id, p: slot, how: cls === "low" ? "chase" : cls === "mid" ? "call" : "alarm", shop: plan.id });
    this.trouble(h, shop, slot, p.move.x, p.move.z, null, big);
  }
  private chase(h: StaffHost, st: StaffState, slot: number) { st.prize = 0; st.line = false; st.wary = 0; st.mode = StaffMode.Chase; st.lunge = st.puff = st.out = 0; st.ask = null; st.target = slot; st.t = 0; st.repath = 0; st.route = []; st.moved = h.tick; }
  /** (RB22.5) Trouble in the shop (a theft that was seen, or somebody hit): the cashier gets under the counter, and a
   *  manager who can SEE the one who did it comes after them with his handsaw (Blake: "If the manager sees you, he will
   *  chase you with a handsaw"). Returns whether any of the staff saw who did it (`not`: the one it happened to). */
  trouble(h: StaffHost, shop: number, slot: number, x: number, z: number, not: StaffState | null, /** (RB43) worth a manager getting his saw out for: somebody hit, or something big going out of the door */ big = true): boolean {
    const p = h.players.get(slot); let saw = false;
    const far = h.dark?.[shop] ? DARK.sight : 1;
    // (whichever way they face, nobody misses it happening within arm's length of them)
    const beside = (st: StaffState) => !!p && Math.abs(st.y - p.move.y) < 1.5 && Math.hypot(st.x - p.move.x, st.z - p.move.z) < STAFF.beside && this.theirs(st, p.move.x, p.move.z);
    for (const st of this.list) {
      if (st.shop !== shop || st === not || st.mode === StaffMode.Down) continue;
      if (st.role === "cashier") {
        if (st.mode !== StaffMode.Duck && Math.hypot(st.x - x, st.z - z) < STAFF.duckNear) { if (p && (beside(st) || this.canSee(h, st, p.move, far))) saw = true; st.mode = StaffMode.Duck; st.t = STAFF.duck; st.moved = h.tick; h.emit({ t: "duck", staff: st.id }); }
        continue;
      }
      if (st.mode === StaffMode.Duck || !p || !(beside(st) || this.canSee(h, st, p.move, far))) continue;
      saw = true;
      if (st.mode === StaffMode.Gloat) { st.next = slot; continue; }
      if (big && st.role === "manager" && !(st.mode === StaffMode.Chase && st.target === slot)) this.outrage(h, st, slot);
    }
    return saw;
  }
  private outrage(h: StaffHost, st: StaffState, slot: number) {
    st.lunge = st.puff = st.out = 0; st.ask = null;
    st.mode = StaffMode.Chase; st.target = slot; st.t = 0; st.rage = 0; st.angry = true; st.repath = 0; st.route = []; st.moved = h.tick;
    h.emit({ t: "outrage", staff: st.id, p: slot, shop: this.rooms[st.shop].s.plan.id });
  }
  /** can they be punched right now? (not when already down, nor under the counter) */
  hittable(st: StaffState): boolean { return st.mode !== StaffMode.Down && st.mode !== StaffMode.Duck; }
  /** (RB22.5) A PUNCH landed on one of them (not a slide, a trap or a dropped car): down they go, the others react,
   *  and it says whether any of the staff saw who did it. */
  punched(h: StaffHost, st: StaffState, by: number): boolean {
    const p = h.players.get(by);
    this.floor(h, st, by);
    return p ? this.trouble(h, st.shop, by, st.x, st.z, st) : false;
  }

  /** A punch landed on them: down they go. */
  floor(h: StaffHost, st: StaffState, by: number) {
    // (RB22.5) what they do about it when they get up. One who was only doing their job when you hit them comes after
    // you; one you floored in the middle of a chase has had enough, EXCEPT the manager, who is never done (until his
    // rage runs out).
    st.grudge = st.role === "manager" ? (by >= 0 ? by : st.target) : st.mode === StaffMode.Chase || st.mode === StaffMode.Gloat ? -1 : by;
    if (st.role !== "manager" || st.mode !== StaffMode.Chase) st.rage = 0;
    st.next = -1; st.mode = StaffMode.Down; st.prize = 0; st.t = STAFF.down; st.target = -1; st.ask = null; st.lunge = 0; st.angry = false; st.route = []; st.moved = h.tick;
    h.emit({ t: "bop", by, staff: st.id });
  }

  private walk(h: StaffHost, st: StaffState, tx: number, tz: number, speed: number): boolean {
    const dx = tx - st.x, dz = tz - st.z, d = Math.hypot(dx, dz), step = speed * SIM_DT;
    if (d < 1e-4) return true;
    st.yaw = Math.atan2(dx, dz);
    if (d <= step) { st.x = tx; st.z = tz; st.moved = h.tick; return true; }
    st.x += (dx / d) * step; st.z += (dz / d) * step; st.moved = h.tick;
    return false;
  }
  /** (RB43) nothing on the floor between him and there: no counter, no shelf. (You can't tackle somebody over a counter) */
  private open(h: StaffHost, st: StaffState, x: number, z: number, away: boolean): boolean { if (away) return h.street!.clear(st.x, st.z, x, z); const r = this.rooms[st.shop], g = this.grid(st.shop), [u, v] = toPlan(r.s, st.x, st.z), [tu, tv] = toPlan(r.s, x, z), n = Math.max(1, Math.ceil(Math.hypot(tu - u, tv - v) / 0.12)); for (let k = 0; k <= n; k++) if (!(g.clear[cellOf(g, u + ((tu - u) * k) / n, v + ((tv - v) * k) / n)] >= BODY * 0.8)) return false; return true; }
  /** (RB43.1) can he actually lay hands on them from where he stands? Not over a counter, through a cabinet, a window or a wall. (It went by distance alone.) A box or a stool is low enough to grab somebody over */
  private reaches(h: StaffHost, st: StaffState, m: { x: number; y: number; z: number }): boolean { return !h.between || !h.between(st.x, st.y + 0.8, st.z, m.x, m.y + 0.8, m.z); }
  /** plan a way across the shop floor to a spot (false: there isn't one) */
  private plan(st: StaffState, x: number, z: number): boolean {
    const r = this.rooms[st.shop], g = this.grid(st.shop), [u, v] = toPlan(r.s, st.x, st.z), [tu, tv] = toPlan(r.s, x, z);
    let a = cellOf(g, u, v), b = cellOf(g, tu, tv), cells = way(g, a, b, BODY * 0.8, 1.0), whole = true;
    // (RB39.5: pressed into a corner, up on a table, or a stride outside: there is no way to exactly there. They used to set off in a straight line instead, and the pawnbroker came through his own counter and the front wall. As near as they can walk, now)
    if (!cells) { whole = false; const from = nearest(g, a, a, BODY * 0.8, 1.2), to = from < 0 ? -1 : nearest(g, b, from, BODY * 0.8); if (to >= 0) { a = from; b = to; cells = way(g, a, b, BODY * 0.8, 1.0); } }
    st.route = []; st.ri = 0;
    if (!cells) return false;
    for (let i = 4; i < cells.length; i += 4) st.route.push(toWorld(r.s, ...posOf(g, cells[i])));
    st.route.push(whole ? [x, z] : toWorld(r.s, ...posOf(g, b)));
    return true;
  }
  private follow(h: StaffHost, st: StaffState, speed: number): boolean {
    let left = speed; // (RB43: what is left of the step at one corner goes on the next. He lost the rest of it every metre, and ran about a fifth slower than he was told to)
    while (st.ri < st.route.length) {
      const [x, z] = st.route[st.ri], d = Math.hypot(x - st.x, z - st.z);
      if (!this.walk(h, st, x, z, left)) return false;
      st.ri++; left -= d / SIM_DT; if (left < 0.01 && st.ri < st.route.length) return false;
    }
    return true;
  }

  /** (RB27.1) at most two routes are worked out in one step, whoever is asking: a shop full of angry staff all planning at once was a 21 ms step */
  private plans = 0;
  step(h: StaffHost) {
    for (const p of h.players.values()) if (p.heat <= 0) this.forget(p.slot);
    this.plans = 2;
    for (const st of this.list) {
      const room = this.rooms[st.shop];
      if (st.mode === StaffMode.Post) {
        // a look round every so often: anyone walking about with our stock in their hands?
        if ((h.tick + st.id * 3) % STAFF.lookEvery) continue;
        for (const p of h.players.values()) {
          if (!p.connected || p.move.knockT > 0 || this.shopAt(p.move.x, p.move.z, 0.3) !== st.shop) continue;
          if (this.carrying(h, p, st.shop, false)) this.witness(h, p.slot, st.shop, p.held);
          if (p.heat > 0 && p.move.y > UPPER && h.spotting && this.canSee(h, st, p.move, h.dark?.[st.shop] ? DARK.sight : 1)) h.spotting(p.slot); // (RB39: up there in plain view is no place to wait for the police to forget you. Out of their sight, it still is)
        }
      } else if (st.mode === StaffMode.Down) {
        if ((st.t -= SIM_DT) > 0) continue;
        st.mode = st.role === "aloft" ? StaffMode.Post : StaffMode.Back; st.route = []; st.moved = h.tick;
        // (RB22.5) back on their feet: the shopkeeper, the guard, the yard hand and the manager come after whoever did
        // it, if they're still about; the cashier gets under the counter; a keeper who doesn't chase calls it in
        const g = h.players.get(st.grudge), plan = room.s.plan; st.grudge = -1;
        if (st.role === "cashier") { st.mode = StaffMode.Duck; st.t = STAFF.duck; h.emit({ t: "duck", staff: st.id }); continue; }
        if (!g || !g.connected || this.shopAt(g.move.x, g.move.z, STAFF.leash) !== st.shop) continue;
        if (st.role === "manager") { if (st.rage < STAFF.sawGiveUp) { const r = st.rage; this.outrage(h, st, g.slot); st.rage = r; } }
        else if (st.role === "aloft" || (st.role === "keeper" && plan.tier === "high")) { g.heat = Math.min(STAFF.heatMax, g.heat + STAFF.heatCall); g.blame = "hit"; g.invRev++; h.emit({ t: "spotted", staff: st.id, p: g.slot, how: "call", shop: plan.id }); }
        else if (this.theirs(st, g.move.x, g.move.z, 1.5)) { st.mode = StaffMode.Chase; st.target = g.slot; st.t = 0; st.angry = true; st.repath = 0; }
      } else if (st.mode === StaffMode.Gloat) {
        // (RB43.1) THE RULE: he stands over it until his time is up, somebody floors him (`floor`), or it isn't there any more (swept up at the bell, or that thing's life is over). Nothing else moves him
        const it = h.item(st.prize) as { x: number; z: number; serial: number; state?: number } | undefined, there = !!it && (it.state ?? 0) === 0 && it.serial === st.serial;
        if (there && (it.x || it.z)) { const dx = it.x - st.x, dz = it.z - st.z; if (Math.hypot(dx, dz) > 0.9) this.walk(h, st, it.x - dx * 0.2, it.z - dz * 0.2, STAFF.walk); st.yaw = Math.atan2(dx, dz); } if (h.tick % 6 === 0) st.moved = h.tick;
        if (there && (st.t -= SIM_DT) > 0) continue; const kind = there ? h.reclaim?.(st.prize, st.grudge) ?? -1 : -1; if (kind >= 0) h.emit({ t: "reclaim", staff: st.id, p: st.grudge, kind, shop: room.s.plan.id });
        const n = h.players.get(st.next); st.prize = st.serial = 0; st.grudge = st.next = -1; st.mode = StaffMode.Back; st.route = []; st.t = 0; st.moved = h.tick;
        if (n && n.connected && !n.jailT && this.shopAt(n.move.x, n.move.z, STAFF.leash) === st.shop && this.carrying(h, n, st.shop, true)) this.chase(h, st, n.slot); // (and now, you)
      } else if (st.mode === StaffMode.Duck) {
        if ((st.t -= SIM_DT) <= 0) { st.mode = StaffMode.Post; st.moved = h.tick; }
      } else if (st.mode === StaffMode.Chase) {
        const p = h.players.get(st.target);
        st.t += SIM_DT; st.rage += SIM_DT;
        const saw = st.role === "manager";
        const tier = room.s.plan.tier, away = !!p && (this.shopAt(p.move.x, p.move.z, 0.1) !== st.shop || this.shopAt(st.x, st.z, 0.1) !== st.shop), far = p ? Math.hypot(Math.max(room.x0 - p.move.x, 0, p.move.x - room.x1), Math.max(room.z0 - p.move.z, 0, p.move.z - room.z1)) : 99;
        if (away) st.out += SIM_DT;
        // (RB43: out into the street after them, so far and for so long. Blake: "shopkeepers currently allow players to escape with merchandise too easily")
        const roams = !!h.street && p !== undefined && p.move.y < 1.4 && st.y < 1, gone = !p || !p.connected || (away ? !roams || far > STAFF.street[tier] || st.out > STAFF.streetFor[tier] : this.shopAt(p.move.x, p.move.z, STAFF.leash) !== st.shop) || (!away && !this.theirs(st, p.move.x, p.move.z, 1.5));
        // (an ordinary chase ends when you drop their stock; an ANGRY one, when their temper does)
        const over = (): boolean => saw ? st.rage > STAFF.sawGiveUp : st.angry ? st.t > STAFF.grudge : st.t > STAFF.giveUp || (st.t > 0.6 && !this.carrying(h, p!, st.shop, true));
        if (gone || over()) { const it = st.prize; st.prize = 0; if (it && p && p.connected && p.jailT === 0 && (p.held === it || p.pockets.includes(it)) && this.book(h, p, it, STAFF.heatCall)) h.emit({ t: "spotted", staff: st.id, p: p.slot, how: "call", shop: room.s.plan.id });
          st.ask = null; st.lunge = st.puff = 0; st.mode = StaffMode.Back; st.target = -1; st.angry = false; st.route = []; st.moved = h.tick; continue; }
        // (RB39) the guard of a SMALL shop is never two steps from anything in it: he calls it in first, looking straight at you, and then he comes. (Without it machines were caught in a second and a half, 14 times in 15)
        if (st.guard && room.s.plan.nook && !st.angry && st.t < STAFF.radio) { st.yaw = Math.atan2(p!.move.x - st.x, p!.move.z - st.z); if (h.tick % 6 === 0) st.moved = h.tick; continue; }
        if (!st.angry && !room.s.plan.nook && st.t < STAFF.react[tier]) { st.yaw = Math.atan2(p!.move.x - st.x, p!.move.z - st.z); if (h.tick % 6 === 0) st.moved = h.tick; continue; }
        // (RB39) they don't do stairs: they wait at the bottom of them
        const above = p!.move.y > UPPER && room.foot, [gx, gz] = above || [p!.move.x, p!.move.z];
        const d = Math.hypot(p!.move.x - st.x, p!.move.z - st.z);
        if (above && Math.hypot(gx - st.x, gz - st.z) < 0.3) { st.yaw = Math.atan2(p!.move.x - st.x, p!.move.z - st.z); if (h.tick % 6 === 0) st.moved = h.tick; continue; }
        // (RB43) missed: he stands there with his hands on his knees
        if (st.puff > 0) { st.puff -= SIM_DT; st.yaw = Math.atan2(p!.move.x - st.x, p!.move.z - st.z); if (h.tick % 6 === 0) st.moved = h.tick; continue; }
        const T = STAFF.tackle, top = (saw ? STAFF.sawSpeed : room.s.plan.id === "bearly" ? STAFF.speed * 1.14 : STAFF.run[tier]);
        if (st.lunge <= 0 && d < T.from && d > STAFF.reach && Math.abs(p!.move.y) < 1.4 && p!.move.knockT <= 0 && this.open(h, st, p!.move.x, p!.move.z, away)) { st.lunge = T.secs; h.emit({ t: "lunge", staff: st.id, p: p!.slot }); }
        if (d < STAFF.reach && Math.abs(p!.move.y) < 1.4 && p!.move.knockT <= 0 && (p!.move.immuneT ?? 0) <= 0 && !p!.jailT && this.reaches(h, st, p!.move)) { // (RB43.1: nor somebody who is only just getting up: a second one waits his turn)
          const big = { item: 0 }, took = h.nab(p!.slot, st.shop, big);
          h.shove(p!.slot, saw ? STAFF.sawDown : STAFF.shove, STAFF.takes !== "none"); // (and you're on the floor for it. RB43.1: and that is all. `nab` has settled what you lose: going down for it used to cost you something else as well)
          h.emit({ t: "nab", staff: st.id, p: p!.slot, ...(saw ? { saw: true } : {}), ...(typeof took === "number" && took >= 0 ? { kind: took, shop: room.s.plan.id, ...(big.item ? { guards: true } : {}) } : {}) }); st.lunge = st.out = 0; st.ask = null;
          st.mode = big.item ? StaffMode.Gloat : StaffMode.Back; st.prize = big.item; st.serial = big.item ? h.item(big.item)?.serial ?? 0 : 0; st.next = -1; st.grudge = big.item ? p!.slot : st.grudge; st.target = -1; st.angry = false; st.route = []; st.t = big.item ? STAFF.gloat : 0; st.moved = h.tick;
          this.quiet[st.shop][p!.slot] = h.tick + Math.round(STAFF.calm * 60);
          continue;
        }
        if (st.lunge > 0) { // (in the air, near enough: he goes the way he jumped)
          st.lunge -= SIM_DT; if (this.open(h, st, p!.move.x, p!.move.z, away)) this.walk(h, st, p!.move.x, p!.move.z, top * T.boost); if (st.lunge <= 0) { st.lunge = 0; st.puff = T.puff; st.route = []; } continue; }
        if (away) { // (across the city: the way is asked for, in turn with everybody else's)
          // (RB43.8: squeezing round his own door frame, the straight line was clear one step and not the next. Each time it was, he threw his way round it away; each time it wasn't, he waited for a new one; and he stood there jittering for the rest of the chase. Now, once the line has let him down, he goes by the way he was given for a moment before he trusts it again, and asks for one at once if he hasn't got one)
          const straight = h.tick >= st.wary && h.street!.clear(st.x, st.z, p!.move.x, p!.move.z); if (straight) { st.route = []; st.ri = 0; st.ask = null; st.line = true; this.walk(h, st, p!.move.x, p!.move.z, top); }
          else { if (st.line) { st.line = false; st.wary = h.tick + 40; st.repath = 0; } if (!st.ask && (--st.repath <= 0 || (st.ri >= st.route.length && st.repath < 18))) { st.repath = 24; st.ask = [p!.move.x, p!.move.z]; } this.follow(h, st, top); }
          continue; }
        if ((--st.repath <= 0 || st.ri >= st.route.length) && this.plans-- > 0) { st.repath = STAFF.repathEvery; if (!this.plan(st, gx, gz)) { st.route = []; st.yaw = Math.atan2(gx - st.x, gz - st.z); st.moved = h.tick; } } // (no way at all: he stands and shakes his fist)
        this.follow(h, st, top);
      } else { // on the way back to their post
        if (h.street && (this.shopAt(st.x, st.z, 0.1) !== st.shop || st.out > 0)) { // (RB43: home by the street and in at his own door)
          if (st.out >= 0 && !st.ask && !st.route.length) { st.ask = [st.homeX, st.homeZ]; st.out = -1; } else if (st.out < 0 && !st.ask && st.ri >= st.route.length && Math.hypot(st.x - st.homeX, st.z - st.homeZ) > 0.4) st.out = 0.01;
          if (!st.ask && this.follow(h, st, STAFF.walk * 1.5) && this.shopAt(st.x, st.z, 0.1) === st.shop) { st.out = 0; st.route = []; } continue; }
        if (st.out < 0) { if (this.follow(h, st, STAFF.walk * 1.5)) { st.out = 0; st.route = []; } continue; }
        if (!st.route.length && this.plans-- <= 0) continue; // (their turn comes in a step or two)
        if (!st.route.length && !this.plan(st, st.homeX, st.homeZ)) st.route = [[st.homeX, st.homeZ]];
        if (this.follow(h, st, STAFF.walk)) { st.mode = StaffMode.Post; st.x = st.homeX; st.z = st.homeZ; st.yaw = st.homeYaw; st.route = []; st.moved = h.tick; }
      }
      void room;
    }
  }
}
