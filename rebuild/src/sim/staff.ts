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
import { PLACED, KEEPERS } from "./scene.js";
import { toWorld, toPlan, inYard, type PlacedShop } from "./shops.js";
import { makeGrid, path, cellOf, posOf, sees, BODY, type Grid } from "./shopcheck.js";
import { STAFF } from "./tune.js";
import { SIM_DT } from "../../../shared/src/constants.js";

export const StaffMode = { Post: 0, Chase: 1, Back: 2, Down: 3 } as const;
export type StaffMode = (typeof StaffMode)[keyof typeof StaffMode];
export interface StaffState {
  id: number; shop: number; guard: boolean;
  /** (RB18) they work the shop's YARD: they watch and chase out there, and the others only indoors */
  yard: boolean;
  homeX: number; homeZ: number; homeYaw: number;
  x: number; z: number; yaw: number;
  mode: StaffMode;
  /** who they're after (a slot, or -1), and seconds: into the chase, or left on the floor */
  target: number; t: number;
  route: [number, number][]; ri: number; repath: number;
  /** the last tick anything about them changed (what the host needs to send) */
  moved: number;
}
/** what the staff need from the match (the Sim gives it) */
export interface StaffHost {
  tick: number;
  players: Map<number, { slot: number; connected: boolean; held: number; pockets: number[]; heat: number; invRev: number; move: { x: number; y: number; z: number; knockT: number } }>;
  item(id: number): { id: number; homeX: number; homeZ: number } | undefined;
  emit(e: StaffEvent): void;
  /** knock what this player carries out of their hands */
  nab(slot: number): void;
  /** (RB20) the shops whose lights are off */
  dark?: boolean[];
}
export type StaffEvent =
  | { t: "spotted"; staff: number; p: number; how: "chase" | "call" | "alarm"; shop: string }
  | { t: "nab"; staff: number; p: number }
  | { t: "bop"; by: number; staff: number };

interface Room { s: PlacedShop; grid: Grid | null; x0: number; x1: number; z0: number; z1: number }

export class Staff {
  readonly list: StaffState[] = [];
  private rooms: Room[];
  /** per shop, per player: the tick until which a fresh alarm isn't raised again */
  private quiet: number[][];
  private itemShop = new Map<number, number>();

  constructor(placed: PlacedShop[] = PLACED, posts = KEEPERS) {
    this.rooms = placed.map((s) => {
      const [ax, az] = toWorld(s, 0, 0), [bx, bz] = toWorld(s, s.plan.W, s.plan.D);
      return { s, grid: null, x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) };
    });
    this.quiet = placed.map(() => [0, 0, 0, 0]);
    posts.forEach((k, id) => {
      const shop = placed.findIndex((s) => s.plan.id === k.shop);
      if (shop >= 0) this.list.push({ id, shop, guard: k.guard, yard: !!k.yard, homeX: k.x, homeZ: k.z, homeYaw: k.yaw, x: k.x, z: k.z, yaw: k.yaw, mode: StaffMode.Post, target: -1, t: 0, route: [], ri: 0, repath: 0, moved: 0 });
    });
  }
  /** which shop's floor a point is on (-1 = none) */
  shopAt(x: number, z: number, margin = 0): number {
    return this.rooms.findIndex((r) => x > r.x0 - margin && x < r.x1 + margin && z > r.z0 - margin && z < r.z1 + margin);
  }
  private shopOfItem(h: StaffHost, id: number): number {
    let s = this.itemShop.get(id);
    if (s === undefined) { const it = h.item(id); s = it ? this.shopAt(it.homeX, it.homeZ, 0.4) : -1; this.itemShop.set(id, s); }
    return s;
  }
  /** this thing belongs to another shop now (the police's evidence shelf) */
  rehome(id: number, shop: number) { this.itemShop.set(id, shop); }
  private grid(shop: number): Grid { const r = this.rooms[shop]; return (r.grid ??= makeGrid(r.s.plan)); }
  /** is this player carrying this shop's goods, in their hands (or, with `pockets`, anywhere on them)? */
  private carrying(h: StaffHost, p: { held: number; pockets: number[] }, shop: number, pockets: boolean): boolean {
    if (p.held && this.shopOfItem(h, p.held) === shop) return true;
    return pockets && p.pockets.some((id) => this.shopOfItem(h, id) === shop);
  }
  /** (RB18) is that spot on this member of staff's side of the shop? A shop with no yard is all one side. `slack`: how far over the line still counts. */
  private theirs(st: StaffState, x: number, z: number, slack = 0): boolean {
    const r = this.rooms[st.shop], plan = r.s.plan;
    if (!plan.yards) return true;
    const [u, v] = toPlan(r.s, x, z);
    return st.yard ? inYard(plan, u, v, slack) : !inYard(plan, u, v, -slack);
  }
  /** can this member of staff see that spot (from where they stand, the way they face)? */
  private canSee(st: StaffState, x: number, z: number, far = 1): boolean {
    const r = this.rooms[st.shop], [u, v] = toPlan(r.s, st.x, st.z), [pu, pv] = toPlan(r.s, x, z);
    const [fu, fv] = toPlan({ ...r.s, xEast: 0, zFront: 0 }, Math.sin(st.yaw), Math.cos(st.yaw));
    return sees(r.s.plan, { u, v, face: [fu, fv], name: "" }, pu, pv, 1.2, STAFF.fov, STAFF.range * far);
  }

  /** A player has just taken this item into their hands or a pocket. */
  took(h: StaffHost, slot: number, itemId: number) {
    const shop = this.shopOfItem(h, itemId), p = h.players.get(slot);
    if (shop < 0 || !p) return;
    // (only a thing still in its own shop: picking your dropped loot up in the street is nobody's business)
    if (this.shopAt(p.move.x, p.move.z, 0.5) !== shop) return;
    this.witness(h, p.slot, shop);
  }
  /** If any of the shop's staff can see this player right now, they react. */
  private witness(h: StaffHost, slot: number, shop: number) {
    const p = h.players.get(slot)!;
    if (h.tick < this.quiet[shop][slot]) return;
    const crew = this.list.filter((st) => st.shop === shop && st.mode !== StaffMode.Down);
    if (p.move.y > 2.4) return; // (RB20) up on a mezzanine: out of sight from the shop floor
    const far = h.dark?.[shop] ? DARK.sight : 1; // (and with the lights off they see less far)
    const seen = crew.filter((st) => this.theirs(st, p.move.x, p.move.z) && this.canSee(st, p.move.x, p.move.z, far));
    if (!seen.length) return;
    this.quiet[shop][slot] = h.tick + Math.round(STAFF.calm * 60);
    const plan = this.rooms[shop].s.plan, cls = plan.tier;
    // who goes after them: the guard if there is one, else (a low shop) the keeper
    const chaser = seen.find((st) => st.guard) ?? crew.find((st) => st.guard) ?? (cls === "low" ? seen.find((st) => !st.guard) : undefined)
      ?? (plan.handChases ? crew.find((st) => st.yard) : undefined); // (the mechanic: the police are called AND he comes after you)
    if (cls !== "low") { p.heat = Math.min(STAFF.heatMax, p.heat + (cls === "high" ? STAFF.heatAlarm : STAFF.heatCall)); p.invRev++; }
    if (chaser && chaser.mode !== StaffMode.Chase) { chaser.mode = StaffMode.Chase; chaser.target = slot; chaser.t = 0; chaser.repath = 0; chaser.route = []; chaser.moved = h.tick; }
    h.emit({ t: "spotted", staff: (chaser ?? seen[0]).id, p: slot, how: cls === "low" ? "chase" : cls === "mid" ? "call" : "alarm", shop: plan.id });
  }

  /** A punch landed on them: down they go. */
  floor(h: StaffHost, st: StaffState, by: number) {
    st.mode = StaffMode.Down; st.t = STAFF.down; st.target = -1; st.route = []; st.moved = h.tick;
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
  /** plan a way across the shop floor to a spot (false: there isn't one) */
  private plan(st: StaffState, x: number, z: number): boolean {
    const r = this.rooms[st.shop], g = this.grid(st.shop), [u, v] = toPlan(r.s, st.x, st.z), [tu, tv] = toPlan(r.s, x, z);
    const way = path(g, cellOf(g, u, v), cellOf(g, tu, tv), BODY * 0.8, undefined, 1.0);
    st.route = []; st.ri = 0;
    if (!way.ok) return false;
    for (let i = 4; i < way.cells.length; i += 4) st.route.push(toWorld(r.s, ...posOf(g, way.cells[i])));
    st.route.push([x, z]);
    return true;
  }
  private follow(h: StaffHost, st: StaffState, speed: number): boolean {
    while (st.ri < st.route.length) {
      const [x, z] = st.route[st.ri];
      if (!this.walk(h, st, x, z, speed)) return false;
      st.ri++;
      if (st.ri < st.route.length) return false; // (one corner a tick: they don't teleport along a tight bend)
    }
    return true;
  }

  step(h: StaffHost) {
    for (const st of this.list) {
      const room = this.rooms[st.shop];
      if (st.mode === StaffMode.Post) {
        // a look round every so often: anyone walking about with our stock in their hands?
        if ((h.tick + st.id * 3) % STAFF.lookEvery) continue;
        for (const p of h.players.values()) {
          if (!p.connected || p.move.knockT > 0 || this.shopAt(p.move.x, p.move.z, 0.3) !== st.shop) continue;
          if (this.carrying(h, p, st.shop, false)) this.witness(h, p.slot, st.shop);
        }
      } else if (st.mode === StaffMode.Down) {
        if ((st.t -= SIM_DT) <= 0) { st.mode = StaffMode.Back; st.route = []; st.moved = h.tick; }
      } else if (st.mode === StaffMode.Chase) {
        const p = h.players.get(st.target);
        st.t += SIM_DT;
        const gone = !p || !p.connected || this.shopAt(p.move.x, p.move.z, STAFF.leash) !== st.shop || !this.theirs(st, p.move.x, p.move.z, 1.5);
        if (gone || st.t > STAFF.giveUp || (st.t > 0.6 && !this.carrying(h, p!, st.shop, true))) { st.mode = StaffMode.Back; st.target = -1; st.route = []; st.moved = h.tick; continue; }
        const d = Math.hypot(p!.move.x - st.x, p!.move.z - st.z);
        if (d < STAFF.reach && p!.move.knockT <= 0) {
          h.nab(p!.slot);
          h.emit({ t: "nab", staff: st.id, p: p!.slot });
          st.mode = StaffMode.Back; st.target = -1; st.route = []; st.t = 0; st.moved = h.tick;
          this.quiet[st.shop][p!.slot] = h.tick + Math.round(STAFF.calm * 60);
          continue;
        }
        if (--st.repath <= 0 || st.ri >= st.route.length) { st.repath = STAFF.repathEvery; if (!this.plan(st, p!.move.x, p!.move.z)) st.route = [[p!.move.x, p!.move.z]]; }
        this.follow(h, st, STAFF.speed);
      } else { // on the way back to their post
        if (!st.route.length && !this.plan(st, st.homeX, st.homeZ)) st.route = [[st.homeX, st.homeZ]];
        if (this.follow(h, st, STAFF.walk)) { st.mode = StaffMode.Post; st.x = st.homeX; st.z = st.homeZ; st.yaw = st.homeYaw; st.route = []; st.moved = h.tick; }
      }
      void room;
    }
  }
}
