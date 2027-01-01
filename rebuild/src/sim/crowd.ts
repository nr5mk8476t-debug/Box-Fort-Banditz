import { crossingWait, cycle } from "./signals.js";
// THE PASSERS-BY (RB6; hittable from RB10, Blake: "I also want NPCs to be able to be hit"). They stroll the pavements
// round each block. Where each one is comes from the match's tick, so every player sees the same person in the same
// place and nothing is sent... until one is HIT: the host says who and when (one small event), and from then on that
// walker's own clock is behind by the time they spent on the floor, the same on every machine.
import { MAP, PLACED, YARD, yardArena } from "./scene.js";
import { toWorld, inYard } from "./shops.js";
import { makeGrid, standFor, posOf } from "./shopcheck.js";
import { onRoad } from "./city.js";
import { PROPS, SQUARE } from "./square.js";
import { Nav } from "./cops.js";
import { Walks } from "./walks.js";
// Still to come (with the cops): a walker who's been hit, or who sees a theft, calling it in.

export const CROWD = {
  /** floored for this long, then up and on their way */
  down: 3.5,
  /** how near a sliding player has to pass to take their legs out */
  bowl: 0.95,
  /** back on their feet, they glare at whoever did it for this long */
  angry: 5,
  /** (RB13) a fright: anyone this near a knock-down hurries off along the pavement this much faster, for this long */
  scareNear: 9, fleeSpeed: 2, flee: 4,
  /** (RB22.5, Blake: "npcs from the streets who sometimes just path in, browse a bit then exit") the shops whose
   *  customers walk round the shelves (the rest still stand inside the door); how many shelves they look at, how long
   *  at each (s), and how much of all shop visits go to these shops */
  browse: ["rivet", "pawn", "suds", "reel", "grind", "battery", "cheap", "sole", "stan", "snip", "tock", "crust", "gilded", "under", "odds", "backdoor"] as string[], shelves: [2, 4], look: [5, 12], share: 0.42,
  /** (RB13) hit one where another passer-by this near can see, and it's reported: heat +1, at most once every so many seconds */
  witness: 14, heat: 1, heatEvery: 4,
};
// ---- THEIR DAYS (RB17, Blake: "all the pedestrians are just in line, and they look like they have no soul or life...
// each NPC practically has their own pathing"). Every pedestrian has a day of their own, worked out once from their
// number: somewhere to start, then errand after errand: walk to a place by the pavements and the crossings (their own
// side of the pavement, their own pace), stop on the way to stand about, look in a window when they get there, pop
// into a shop and browse, and at last walk home to start again. Some go about in pairs and stop to chat.
// A day is a list of stretches on the pedestrian's OWN clock, so where anyone is still comes from the match's tick
// alone: every machine works out the same days and nothing is sent.
/** what they're doing: walking, stood about, looking in a window, inside a shop, chatting with the one they're with */
export const Doing = { Walk: 0, Stand: 1, Window: 2, Shop: 3, Chat: 4, /** (RB41) sat on a bench */ Sit: 5, /** stood reading the paper (whoever has one) */ Read: 6 } as const;
interface Seg { t0: number; t1: number; x0: number; z0: number; x1: number; z1: number; yaw: number; doing: number; /** (RB41) stood waiting to cross */ kerb?: boolean }
interface Day { segs: Seg[]; total: number; v: number; look: number }
export const CROWD_COUNT = 84;
/** how many of them go about in pairs (two each) */
const PAIRS = 12;
let DAYS: Day[] | null = null;
function days(): Day[] {
  if (DAYS) return DAYS;
  DAYS = [];
  if (MAP !== "city") { for (let i = 0; i < CROWD_COUNT; i++) DAYS.push({ segs: [{ t0: 0, t1: 1, x0: 0, z0: -9999, x1: 0, z1: -9999, yaw: 0, doing: Doing.Stand }], total: 1, v: 0, look: i }); return DAYS; }
  const nav = new Nav(yardArena(), YARD.half), walks = new Walks(nav), N = walks.nodes;
  // (RB18, Blake: "avoid pedestrians stopping on roads": nobody starts, ends or pauses at a place that's on the tarmac)
  const live = walks.live.filter((n) => !onRoad(N[n].x, N[n].z));
  // the shops a pedestrian can pop into: a spot outside the door, a spot inside, and the pavement they're reached from
  const shops: { node: number; out: [number, number]; in: [number, number]; /** (RB38) the other places to stand just inside: everybody used to stand on the one spot, and two of them could be the same person */ ins: [number, number][]; /** (RB22.5) where to stand to look at each shelf, and the shelf */ at?: [number, number, number, number][] }[] = [];
  for (const s of PLACED) {
    if (s.plan.civic) continue;
    const d = s.plan.doors[0], out = toWorld(s, d.at, -1.7) as [number, number];
    // (RB39: nor stand where a prize stands. One was found inside the pawnbroker's clock)
    const inPrize = (x: number, z: number) => s.plan.loot.some((l) => { if (!l.room || (l.y ?? 0) > 1) return false; const q = toWorld(s, l.u, l.v); return Math.abs(x - q[0]) < l.room[0] / 2 + 0.32 && Math.abs(z - q[1]) < l.room[1] / 2 + 0.32; });
    let inn: [number, number] | null = null; const ins: [number, number][] = [];
    for (const [du, dv] of [[1.3, 2.8], [-1.3, 2.8], [0, 3.4], [2.2, 2.2], [-2.2, 2.2]]) { const q = toWorld(s, d.at + du, dv) as [number, number]; if (nav.free(q[0], q[1]) && !inPrize(q[0], q[1]) && nav.clearLine(out[0], out[1], q[0], q[1])) { inn ??= q; ins.push(q); } }
    if (!inn || !nav.free(out[0], out[1])) continue;
    const node = live.slice().sort((a, b) => Math.hypot(N[a].x - out[0], N[a].z - out[1]) - Math.hypot(N[b].x - out[0], N[b].z - out[1])).slice(0, 6).find((n) => nav.clearLine(N[n].x, N[n].z, out[0], out[1]));
    if (node === undefined) continue;
    // (RB22.5) a shop people BROWSE: every place the plan says you stand to reach a thing indoors, with the thing it faces
    let at: [number, number, number, number][] | undefined;
    if (CROWD.browse.includes(s.plan.id)) {
      at = [];
      const g = makeGrid(s.plan);
      for (const spot of s.plan.loot) {
        const c = standFor(g, spot); if (c < 0 || (spot.y ?? 0) > 1.9) continue;
        const stand = posOf(g, c); if (inYard(s.plan, stand[0], stand[1]) || (!s.plan.nook && stand[1] <= 2.3 /* (a pair: the other one is a step to the side, and past the door too) */)) continue;
        const [x, z] = toWorld(s, stand[0], stand[1]), [tx, tz] = toWorld(s, spot.u, spot.v);
        if (nav.free(x, z) && !inPrize(x, z) && Math.hypot(x - inn[0], z - inn[1]) > (s.plan.nook ? 0.7 : 3)) at.push([x, z, tx, tz]);
      }
    }
    shops.push({ node, out, in: inn, ins, ...(at?.length ? { at } : {}) });
  }
  // (RB39: with twelve small shops to look round, the big hardware shop still gets the crowd a big shop has: it goes in the hat three times)
  // (RB40: the places prizes stand, all of them: the other half of a pair minds them too)
  const PRIZES = PLACED.flatMap((q) => q.plan.loot.filter((l) => l.room && (l.y ?? 0) <= 1).map((l) => { const at = toWorld(q, l.u, l.v), turned = ((q.turn ?? 0) & 1) === 1; return [at[0], at[1], l.room![turned ? 1 : 0] / 2 + 0.34, l.room![turned ? 0 : 1] / 2 + 0.34]; })), prize = (x: number, z: number) => PRIZES.some((r) => Math.abs(x - r[0]) < r[2] && Math.abs(z - r[1]) < r[3]);
  /** (RB41) somewhere to sit: each end of every bench in the square, the clear ground in front of it to get up onto, and the pavement it is reached from */
  const seats: { node: number; front: [number, number]; at: [number, number]; yaw: number }[] = [];
  if (SQUARE) for (const b of PROPS) if (b.kind === "bench") for (const e of [-0.5, 0.5]) { const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), at: [number, number] = [b.x + fz * e + fx * 0.06, b.z - fx * e + fz * 0.06], front: [number, number] = [b.x + fz * e + fx * 0.95, b.z - fx * e + fz * 0.95]; if (!nav.free(front[0], front[1]) || onRoad(front[0], front[1])) continue; const node = live.slice().sort((p, q) => Math.hypot(N[p].x - at[0], N[p].z - at[1]) - Math.hypot(N[q].x - at[0], N[q].z - at[1])).slice(0, 4).find((n) => nav.path(N[n].x, N[n].z, front[0], front[1], 60000)); if (node !== undefined) seats.push({ node, front, at, yaw: b.yaw }); }
  const taken = new Set<number>(); // (a seat belongs to one person's day: nobody sits on anybody)
  const browsing = shops.filter((s) => s.at).flatMap((s) => (s.at!.length > 24 ? [s, s, s] : [s]));
  const make = (i: number, side: number, chatty: boolean): Day => {
    let seed = (Math.imul(i + 1, 2654435761) ^ 0x9e3779b9) >>> 0;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const v = 1.1 + rnd() * 0.65, segs: Seg[] = [];
    const home = live[Math.floor(rnd() * live.length)];
    let t = 0, x = N[home].x, z = N[home].z, yaw = 0, cur = home;
    const walkTo = (bx: number, bz: number) => { const d = Math.hypot(bx - x, bz - z); if (d < 0.05) return; yaw = Math.atan2(bx - x, bz - z); segs.push({ t0: t, t1: t + d / v, x0: x, z0: z, x1: bx, z1: bz, yaw, doing: Doing.Walk }); t += d / v; x = bx; z = bz; };
    const stop = (secs: number, doing: number, face = yaw) => { segs.push({ t0: t, t1: t + secs, x0: x, z0: z, x1: x, z1: z, yaw: face, doing }); t += secs; };
    /** which way is the nearest wall from here (to look in its window)? */
    const wallYaw = (): number => { for (const r of [1.6, 2.4, 3.4]) for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; if (!nav.free(x + Math.sin(a) * r, z + Math.cos(a) * r)) return a; } return yaw + Math.PI / 2; };
    const along = (to: number) => { // by the pavements to another place on the map, keeping to their own side of them
      const path = walks.route(cur, to);
      for (let k = 1; k < path.length; k++) {
        const a = N[path[k - 1]], b = N[path[k]], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = ((b.z - a.z) / l) * side, nz = (-(b.x - a.x) / l) * side;
        const off = nav.clearLine(a.x + nx, a.z + nz, b.x + nx, b.z + nz) && nav.clearLine(x, z, a.x + nx, a.z + nz);
        walkTo(a.x + (off ? nx : 0), a.z + (off ? nz : 0));
        const endX=b.x+(off?nx:0),endZ=b.z+(off?nz:0);
        const wait=crossingWait(x,z,endX,endZ,t,Math.hypot(endX-x,endZ-z)/v);
        if(wait && !onRoad(x,z)) { stop(wait,Doing.Stand,Math.atan2(endX-x,endZ-z)); segs[segs.length-1].kerb=true; }
        walkTo(endX,endZ);
        if (k < path.length - 1 && rnd() < 0.32 && !onRoad(x, z) && !onRoad(x + 1.1, z) && !onRoad(x - 1.1, z) && !onRoad(x, z + 1.1) && !onRoad(x, z - 1.1)) stop(3 + rnd() * 9, chatty ? Doing.Chat : rnd() < 0.35 ? Doing.Read : Doing.Stand, chatty ? yaw : yaw + (rnd() - 0.5) * 2.4);
      }
      cur = to;
    };
    /** across a shop floor to a spot, round the shelves (false: no way there) */
    const wayTo = (ax: number, az: number, bx: number, bz: number): [number, number][] | null => {
      const way = nav.path(ax, az, bx, bz, 60000), out: [number, number][] = []; if (!way) return null;
      // (straight lines between the corners that matter: the furthest point of the way still in a clear line, each time. RB38: in a tight little shop there may be none, and then nobody goes)
      let k = 0, px = ax, pz = az;
      while (k < way.length) { let far = -1; for (let j = way.length - 1; j >= k; j--) if (nav.clearLine(px, pz, way[j][0], way[j][1])) { far = j; break; } if (far < 0) return null; [px, pz] = way[far]; out.push([px, pz]); k = far + 1; }
      return out;
    };
    const stroll = (bx: number, bz: number): boolean => { const l = wayTo(x, z, bx, bz); if (l) for (const [a, b] of l) walkTo(a, b); return !!l; };
    const errands = 4 + Math.floor(rnd() * 3);
    for (let e = 0; e < errands; e++) {
      const r = rnd();
      if (shops.length && r < 0.34) { // pop into a shop
        const sh = browsing.length && rnd() < CROWD.share ? browsing[Math.floor(rnd() * browsing.length)] : shops[Math.floor(rnd() * shops.length)];
        along(sh.node); walkTo(sh.out[0], sh.out[1]); walkTo(sh.in[0], sh.in[1]);
        if (sh.at) { // in, round a few shelves, a look at each, and out the way they came
          const n = CROWD.shelves[0] + Math.floor(rnd() * (CROWD.shelves[1] - CROWD.shelves[0] + 1));
          for (let k = 0; k < n; k++) {
            const [bx, bz, tx, tz] = sh.at[Math.floor(rnd() * sh.at.length)];
            if (!wayTo(bx, bz, sh.in[0], sh.in[1]) || !stroll(bx, bz)) continue; // (never anywhere they can't get back from)
            stop(CROWD.look[0] + rnd() * (CROWD.look[1] - CROWD.look[0]), Doing.Shop, Math.atan2(tx - x, tz - z));
          }
          stroll(sh.in[0], sh.in[1]);
        } else { const q = sh.ins[(i * 3 + e) % sh.ins.length]; if (q !== sh.in && nav.clearLine(x, z, q[0], q[1])) walkTo(q[0], q[1]); stop(14 + rnd() * 26, Doing.Shop, yaw + (rnd() - 0.5) * 2); walkTo(sh.in[0], sh.in[1]); }
        walkTo(sh.out[0], sh.out[1]); walkTo(N[sh.node].x, N[sh.node].z);
      } else if (!chatty && r > 0.68 && seats.length > taken.size && !segs.some((g) => g.doing === Doing.Sit)) { // a sit down in the square, and home by the way they came
        let k = Math.floor(rnd() * seats.length); while (taken.has(k)) k = (k + 1) % seats.length; taken.add(k); const s = seats[k]; along(s.node); if (stroll(s.front[0], s.front[1])) { segs.push({ t0: t, t1: t + 0.5, x0: x, z0: z, x1: s.at[0], z1: s.at[1], yaw: s.yaw, doing: Doing.Walk }); t += 0.5; x = s.at[0]; z = s.at[1]; stop(28 + rnd() * 32, Doing.Sit, s.yaw); segs.push({ t0: t, t1: t + 0.5, x0: x, z0: z, x1: s.front[0], z1: s.front[1], yaw: s.yaw, doing: Doing.Walk }); t += 0.5; x = s.front[0]; z = s.front[1]; stroll(N[s.node].x, N[s.node].z); }
      } else {
        let to = cur;
        for (let k = 0; k < 8; k++) { const q = live[Math.floor(rnd() * live.length)], d = Math.hypot(N[q].x - x, N[q].z - z); if (d > 25 && d < 150) { to = q; break; } }
        along(to);
        if (chatty) stop(8 + rnd() * 16, Doing.Chat); else stop(7 + rnd() * 16, Doing.Window, wallYaw());
      }
    }
    along(home); walkTo(N[home].x, N[home].z);
    if (!segs.length) stop(5, Doing.Stand);
    // Leave the route's own duration intact. A walker rests at home between
    // errands until the same signal phase, so repeat journeys stay in sync.
    stop(1 + rnd()*4,Doing.Stand);
    return { segs, total: Math.ceil(t/cycle)*cycle, v, look: i };
  };
  for (let i = 0; i < CROWD_COUNT; i++) {
    const pair = i < PAIRS * 2;
    if (pair && i % 2) { // the other half of a pair: the same day, a step to one side, and turned to face them when they stop to chat
      const lead = DAYS[i - 1], shift = (sg: Seg, px: number, pz: number): [number, number] => { const qx = px + Math.cos(sg.yaw) * 1.05, qz = pz - Math.sin(sg.yaw) * 1.05; return nav.free(qx, qz) ? [qx, qz] : [px, pz]; };
      let px = 0, pz = 0, first = true;
      const segs = lead.segs.map((sg) => {
        if (sg.doing !== Doing.Walk) { const [qx, qz] = first ? shift(sg, sg.x0, sg.z0) : [px, pz]; first = false; px = qx; pz = qz; return { ...sg, x0: qx, z0: qz, x1: qx, z1: qz, yaw: sg.doing === Doing.Chat ? sg.yaw + Math.PI /* face to face */ : sg.yaw }; }
        // (never through a wall. RB40: and never onto the very spot the other one is on, which is where they used to end up whenever there was no room on their right: they try the left, then a step behind, then a step ahead, and only then fall in step)
        let [ax, az] = first ? shift(sg, sg.x0, sg.z0) : [px, pz]; first = false; const c = Math.cos(sg.yaw), n = Math.sin(sg.yaw); let to: [number, number] | null = null;
        const ways: [number, number][] = [[c, -n], [-c, n], [-n, -c], [n, c], [c - n, -n - c], [-c - n, n - c]];
        for (const [far, onlyClear] of [[1.05, true], [0.8, true]] as const) for (const [ux, uz] of ways) { if (to) break; const qx = sg.x1 + ux * far, qz = sg.z1 + uz * far; if (nav.free(qx, qz) && !prize(qx, qz) && !onRoad(qx, qz) === !onRoad(sg.x1, sg.z1) && nav.clearLine(ax, az, qx, qz) && (!onlyClear || nav.clearLine(sg.x1, sg.z1, qx, qz))) to = [qx, qz]; }
        if (!to) { to = [sg.x1, sg.z1]; if (!nav.clearLine(ax, az, to[0], to[1])) { ax = sg.x0; az = sg.z0; } }
        const [bx, bz] = to; px = bx; pz = bz;
        return { ...sg, x0: ax, z0: az, x1: bx, z1: bz, yaw: Math.atan2(bx - ax, bz - az) };
      });
      DAYS.push({ segs, total: lead.total, v: lead.v, look: i * 7 + 3 });
    } else {
      const d = make(i, pair ? -0.42 : -0.95 + ((i * 0.618) % 1) * 1.9, pair);
      if (pair) for (const sg of d.segs) if (sg.doing === Doing.Chat) sg.yaw += Math.PI / 2; // (turned toward the one beside them)
      DAYS.push(d);
    }
  }
  return DAYS;
}
/** every stretch of every day (the tests check nobody walks through a wall) */
export const crowdDays = (): { x0: number; z0: number; x1: number; z1: number; doing: number }[][] => days().map((d) => d.segs);
export interface WalkerAt { x: number; z: number; yaw: number; down: boolean; speed: number; look: number; /** how they feel: 0 calm, 1 scared, 2 angry */ mood?: number; /** what they're doing (Doing) */ doing?: number; /** (RB43.1) held up by something in their way: for how long now (s) */ wait?: number }
/** (RB43.1) something standing where people walk: a stopped car, a family of ducks. Half its length along `yaw`, half its width */
export interface InTheWay { x: number; z: number; yaw: number; hl: number; hw: number }
/** ... how near they stop to it (m), how long they stand before they look again (ticks), and how long they'll put up with it altogether (s) before they climb over the bonnet, and how long they then wait for nothing at all (s) */
export const WAIT = { near: 0.3, look: 48, most: 7, over: 7 };

export class Crowd {
  /** seconds each walker's clock is behind (the time they've spent floored), and the tick they're down until */
  private behind = new Float32Array(CROWD_COUNT);
  private downUntil = new Int32Array(CROWD_COUNT);
  private hx = new Float32Array(CROWD_COUNT); private hz = new Float32Array(CROWD_COUNT); private hyaw = new Float32Array(CROWD_COUNT);
  /** a fright: the tick it began (-1 = none), and the seconds of hurrying already behind them */
  private fleeAt = new Int32Array(CROWD_COUNT).fill(-1); private ahead = new Float32Array(CROWD_COUNT);
  /** a new match: nobody has been knocked over or frightened yet */
  /** (RB43.1) waiting for something to get out of their way: until this tick, and since when */
  private holdUntil = new Int32Array(CROWD_COUNT); private holdFrom = new Int32Array(CROWD_COUNT).fill(-9999); private fedUp = new Int32Array(CROWD_COUNT);
  reset() { this.fedUp.fill(0); this.holdUntil.fill(0); this.holdFrom.fill(-9999); this.behind.fill(0); this.downUntil.fill(0); this.hx.fill(0); this.hz.fill(0); this.hyaw.fill(0); this.fleeAt.fill(-1); this.ahead.fill(0); }
  private fleeing(i: number, tick: number) { return this.fleeAt[i] >= 0 && tick < this.fleeAt[i] + CROWD.flee * 60; }

  /** how far through their day they are (s), and which stretch of it that is */
  private now(i: number, tick: number, run = 0): { s: number; lo: number } {
    const w = days()[i];
    // (everyone starts somewhere different in their day; the two of a pair start at the same point of theirs)
    let s = (cycle * Math.floor(w.total / cycle * (((i < PAIRS * 2 ? i >> 1 : i) * 0.37) % 1)) + tick / 60 - this.behind[i] + this.ahead[i] + run) % w.total; if (s < 0) s += w.total;
    // (which stretch of their day: a binary search of its times)
    let lo = 0, hi = w.segs.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (w.segs[m].t0 <= s) lo = m; else hi = m - 1; }
    NOWAT.s = s; NOWAT.lo = lo; return NOWAT;
  }
  at(i: number, tick: number, out: WalkerAt): WalkerAt {
    const w = days()[i];
    out.look = w.look;
    if (tick < this.downUntil[i]) { out.x = this.hx[i]; out.z = this.hz[i]; out.yaw = this.hyaw[i]; out.down = true; out.speed = 0; out.mood = 1; out.wait = 0; return out; }
    // (a fright puts their own clock ahead: the extra ground they cover while hurrying)
    const run = this.fleeAt[i] >= 0 ? Math.max(0, Math.min(CROWD.flee, (tick - this.fleeAt[i]) / 60)) * (CROWD.fleeSpeed - 1) : 0, flee = this.fleeing(i, tick);
    out.mood = flee ? 1 : this.downUntil[i] > 0 && tick < this.downUntil[i] + CROWD.angry * 60 ? 2 : 0;
    const held = tick < this.holdUntil[i], { s, lo } = this.now(i, tick, held ? run + (this.holdUntil[i] - tick) / 60 : run);
    out.wait = held ? Math.max(0.01, (tick - this.holdFrom[i]) / 60) : 0;
    const g = w.segs[lo], k = g.t1 > g.t0 ? Math.min(1, (s - g.t0) / (g.t1 - g.t0)) : 0;
    out.x = g.x0 + (g.x1 - g.x0) * k; out.z = g.z0 + (g.z1 - g.z0) * k; out.yaw = g.yaw; out.doing = g.doing;
    out.down = false; out.speed = g.doing === Doing.Walk && !held ? w.v * (flee ? CROWD.fleeSpeed : 1) : 0;
    return out;
  }
  /** (RB43.1) somebody stands still for this many ticks from this one. The same call, with the same tick, on every machine */
  hold(i: number, tick: number, ticks: number) { const from = Math.max(tick, this.holdUntil[i]), to = tick + ticks; if (to <= from) return; if (tick > this.holdUntil[i] + 20) this.holdFrom[i] = tick; this.behind[i] += (to - from) / 60; this.holdUntil[i] = to; }
  /** whatever they were waiting for, they aren't now */
  private unhold(i: number, tick: number) { if (tick < this.holdUntil[i]) { this.behind[i] -= (this.holdUntil[i] - tick) / 60; this.holdUntil[i] = tick; } }
  /** (the host, a few of them each tick) who is about to walk into something standing in their way? They are held, and the list says who. A pair waits together. Nobody waits for ever: then it's over the bonnet */
  waits(tick: number, things: readonly InTheWay[], ids: number[]): number[] {
    ids.length = 0; if (!things.length) return ids;
    for (let i = tick % 6; i < CROWD_COUNT; i += 6) {
      const w = this.at(i, tick, TMP); if (w.down || (w.speed <= 0 && !(tick < this.holdUntil[i])) || (tick < this.holdUntil[i] && this.holdUntil[i] - tick > 8)) continue; const x = w.x, z = w.z, seen = (w.wait ?? 0), fx = Math.sin(w.yaw), fz = Math.cos(w.yaw), v = days()[i].v; if (tick < this.fedUp[i]) continue; if (seen > WAIT.most) { this.fedUp[i] = tick + WAIT.over * 60; if (i < PAIRS * 2) this.fedUp[i ^ 1] = this.fedUp[i]; continue; }
      for (const t of things) { const dx = x - t.x, dz = z - t.z, r = t.hl + 2; if (dx * dx + dz * dz > r * r) continue; const sx = Math.sin(t.yaw), sz = Math.cos(t.yaw), into = (d: number, m: number) => Math.abs((dx + fx * d) * sx + (dz + fz * d) * sz) < t.hl + m && Math.abs((dx + fx * d) * sz - (dz + fz * d) * sx) < t.hw + m;
        if (into(0, 0) || !(into(v * 0.3, WAIT.near) || into(v * 0.7, WAIT.near))) continue; // (already in it, as when it pulls up on top of somebody: on they go)
        this.hold(i, tick, WAIT.look); ids.push(i); if (i < PAIRS * 2) { const o = i ^ 1; this.hold(o, tick, WAIT.look); ids.push(o); } break; }
    }
    return ids;
  }
  /** (RB43.1) everything that has happened to them so far, for somebody who has only just come in (they used to see everybody who had ever been knocked over somewhere else) */
  save(): number[][] { const out: number[][] = []; for (let i = 0; i < CROWD_COUNT; i++) if (this.behind[i] || this.ahead[i] || this.fleeAt[i] >= 0) out.push([i, this.behind[i], this.ahead[i], this.fleeAt[i], this.downUntil[i], this.hx[i], this.hz[i], this.hyaw[i], this.holdUntil[i], this.holdFrom[i]]); return out; }
  load(l: readonly number[][]) { this.reset(); for (const [i, b, a, f, d, x, z, y, h, hf] of l) { this.behind[i] = b; this.ahead[i] = a; this.fleeAt[i] = f; this.downUntil[i] = d; this.hx[i] = x; this.hz[i] = z; this.hyaw[i] = y; this.holdUntil[i] = h; this.holdFrom[i] = hf; } }
  /** Give walker `i` a fright at this tick (false: on the floor, or already running). The same call on every machine. */
  scare(i: number, tick: number): boolean {
    if (i < 0 || i >= CROWD_COUNT || tick < this.downUntil[i] || this.fleeing(i, tick)) return false;
    this.unhold(i, tick);
    if (this.fleeAt[i] >= 0) this.ahead[i] += CROWD.flee * (CROWD.fleeSpeed - 1); // (the last fright's ground is theirs to keep)
    // (RB41) sat down, reading the paper or looking in a window: never mind that now, they are off (somebody waiting at a kerb still waits: it is a road)
    const was = this.now(i, tick), g = days()[i].segs[was.lo]; if (g.doing !== Doing.Walk && !g.kerb) this.ahead[i] += Math.max(0, g.t1 - was.s);
    this.fleeAt[i] = tick;
    return true;
  }
  /** Knock walker `i` over at this tick (false: already on the floor). The same call, with the same tick, on every machine. */
  hit(i: number, tick: number): boolean {
    if (i < 0 || i >= CROWD_COUNT || tick < this.downUntil[i]) return false;
    const p = this.at(i, tick, TMP); this.unhold(i, tick);
    // (a fright cut short: keep only the ground covered so far)
    if (this.fleeAt[i] >= 0) { this.ahead[i] += Math.max(0, Math.min(CROWD.flee, (tick - this.fleeAt[i]) / 60)) * (CROWD.fleeSpeed - 1); this.fleeAt[i] = -1; }
    this.hx[i] = p.x; this.hz[i] = p.z; this.hyaw[i] = p.yaw;
    this.downUntil[i] = tick + Math.round(CROWD.down * 60);
    this.behind[i] += CROWD.down;
    return true;
  }
}
const NOWAT = { s: 0, lo: 0 };
const TMP: WalkerAt = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 };
