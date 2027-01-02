// The pieces a map is made of (RB6: split out of scene.ts so the yard and the city can both be built from them):
// what a part is, and how a SHOP is turned from its measured plan into parts, staff posts and stock.
// No engine imports here: the headless tests use this file too.
import { KING } from "./claw.js"; import { solids, floorRects, inYard, toWorld, toYaw, unturned, swing, swingPart, WALL_H, WALL_T, PACK_COLOUR, type PlacedShop, type ShopPlan } from "./shops.js";
import { kindOf } from "./loot.js";
import type { FindSpot } from "./finds.js";

/** A surface, by name. The renderer decides what a name looks like. */
export type Mat =
  | "grass" | "dirt" | "paving" | "road" | "cardboard" | "cardboardDark" | "tape" | "wood" | "woodDark" | "metal"
  | "canvasRed" | "canvasWhite" | "leaf" | "leafDark" | "trunk" | "rubber" | "sofa" | "gold" | "glass"
  | "black" | "white" | "peel" | "flagRed" | "sign"
  // the city (RB6): what buildings and open places are made of
  | /** (RB29) small Victorian brick */ "townBrick" | "paver" | "stone" | "clapboard" | "tiles" | "whitewash"
  | "brick" | "brickDark" | "render" | "concrete" | "tin" | "roof" | "tarmac" | "soil" | "sand" | "courtRed" | "kerb" | "window" | "door"
  // the grey-box shops
  | "wallLow" | "wallMid" | "wallHigh" | "floor" | "staffFloor" | "shelf" | "counter" | "bench" | "island" | "machine" | "seat" | "crate";

export interface Part {
  shape: /** (RB29) a flat picture off the architect's sheet (render/archiart.ts): `art` names it, `ry` is the way it faces, `color` tints it, `glow` = its glass is lit after dark */ "art" | /** (RB29) a cheap ball, 64 triangles: shrubs, bin bags */ "bead" | "blob" | "box" | "cyl" | "cone" | "ball" | "sign" | "prism" | /** (RB19.1) a six-sided cylinder: a tin, a bottle, a coil. A quarter of a `cyl`'s triangles. */ "hex";
  x: number; y: number; z: number; // centre
  w: number; h: number; d: number; // full sizes
  rx?: number; ry?: number; rz?: number;
  mat: Mat;
  tint?: number;
  /** blocks movement (axis-aligned boxes only) */
  solid?: boolean;
  smash?: number; // parts sharing one breakable collider
  /** lit from inside at night */
  glow?: boolean;
  /** how wonky this piece may be drawn (0 = straight; default 1) */
  wonk?: number;
  /** collision only: never drawn */
  hidden?: boolean;
  /** ground-level piece: no ground shading */
  flat?: boolean;
  /** an exact colour instead of the surface's usual one; no outline; which layer it's drawn in; which shop it belongs to */
  /** (RB17) a HEAVY outline: building silhouettes, roof edges, awnings, big signs (Blake's three weights of line) */
  bold?: boolean;
  /** (RB40) no outline, even up among the roofs (where `noInk` has never counted) */
  clean?: boolean;
  /** (RB17) a wall's own colour that KEEPS its material's painted pattern (`color` loses it) */
  hue?: number;
  color?: number; noInk?: boolean; layer?: "roof" | "far" | /** (RB20) inside a shop but above its ceiling line (a mezzanine and what stands on it): drawn with the shop's inside, hidden with the roofs */ "loft"; tag?: string;
  /** a "prism": an upright shape on this outline (world x, z corners of a convex polygon). x, z, w, d are its bounds. */
  poly?: [number, number][];
  /** drawn by the shader as a window (15 dark, 16 lit), a shopfront's glass (17), a door (18) or a striped awning (19); `data` = [its own random number, its style 0..7 / 8, how pale its frame is] */
  pat?: number; data?: [number, number, number];
  art?: string;
  /** (RB29) fixed to a wall that faces this way: the face against the wall is never seen, and is not drawn */ out?: [number, number];
  /** a sign's words, and its paint: board colour and letter colour */
  text?: string; board?: string; ink?: string;
}
export interface Pool { x: number; z: number; r: number }

export interface KeeperPost { shop: string; name: string; guard: boolean; x: number; z: number; yaw: number; /** (RB18) they work the shop's yard, not its inside */ yard?: boolean; /** (RB22.5) */ role?: "cashier" | "manager" | "driver" | "aloft"; /** (RB39) the floor they stand on */ y?: number }
export interface LootSpawn { /** (RB38.2) the floor there is for a prize here (LootSpot.room) */ room?: [number, number]; /** (RB22.3b) a slot of this department, in a shop of this class: its thing is rolled */ dept?: string; cls?: "low" | "mid" | "high"; kind: number; x: number; y: number; z: number; shop: string; centre: boolean; /** (RB39) a small shop's best place, the one that is sometimes bare (economy.ts SMALL_BARE) */ main?: boolean; /** (RB37) not in the shop at all: on the pavement up north, where it fell off the lorry (`DROP`) */ drop?: boolean; /** (RB19) it rides on this hoist of its shop */ hoist?: number; /** (RB19) it starts on the shop's roller tool chest */ chest?: boolean }

export const P = (shape: Part["shape"], x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat, o: Partial<Part> = {}): Part =>
  ({ shape, x, y, z, w, h, d, mat, ...o });


/** Where a map's fixed places are: the same for the yard and the city. */
export interface MapMeta {
  /** (RB38) every bin, dumpster, box, crate and vending machine you can search (finds.ts) */
  finds?: FindSpot[];
  /** (RB43.7) every run of chain-link, [ax, az, bx, bz]: it rattles if you run into it */
  wire?: [number, number, number, number][];
  half: number;
  forts: { x: number; z: number; mat: { x: number; z: number; r: number } }[];
  spawns: { x: number; z: number; yaw: number }[];
  sellPad: { x: number; z: number; r: number };
  /** (RB37) FELL OFF A LORRY: the pile of deliveries on the south-west corner of the roundabout (RB39.2) */
  drop?: { x: number; z: number };
  /** (RB28) Central Square: SCRAPPY STEVE's and DODGY DAVE's counters */
  scrapPad?: { x: number; z: number; r: number }; buildPad?: { x: number; z: number; r: number };
  /** (RB15) the BUY stall: where you stand to buy, and where its keeper stands (none on the yard map) */
  buyPad?: { x: number; z: number; r: number }; buyKeeper?: { x: number; z: number; yaw: number };
  /** (RB15) DIRTY TRICKS, down an alley: where you stand to buy, and where the dealer stands */
  tricksPad?: { x: number; z: number; r: number }; tricksKeeper?: { x: number; z: number; yaw: number };
  duckHome: { x: number; z: number };
  peels: { x: number; z: number }[];
  streetN: number; shopFront: number; laneN: number; south: number; east: number;
}
/** what a map builder collects */
export interface Out { parts: Part[]; pools: Pool[]; keepers: KeeperPost[]; loot: LootSpawn[] }
export const makeOut = (): Out => ({ parts: [], pools: [], keepers: [], loot: [] });
export const signPart = (x: number, y: number, z: number, w: number, h: number, ry: number, text: string, board = "#f1e2b6", ink = "#2a2622", o: Partial<Part> = {}): Part =>
  P("sign", x, y, z, w, h, 0.02, "sign", { ry, text, board, ink, ...o });

/** (RB40) the police station's brick */
export const CIVIC_BRICK = 0x7f3529;
const WALLMAT: Record<ShopPlan["tier"], Mat> = { low: "wallLow", mid: "wallMid", high: "wallHigh" };
/** One shop, from its plan: floor, walls and fixtures (grey boxes: the dressing goes on top), signs, staff posts, stock. */
export function emitShop(placed: PlacedShop, out: Out) {
  // (built as if the shop faced north, then swung to where it really stands: see PlacedShop.turn)
  const s = unturned(placed), mine = makeOut();
  buildShop(s, mine);
  const q = ((placed.turn ?? 0) * Math.PI) / 2;
  // (counted on from the last shop's grates, NOT from how many pieces the city has: a player whose city is dressed differently must still agree which grate broke)
  const offset=out.parts.reduce((m,p)=>Math.max(m,p.smash??0),9999)-9999;
  for (const p of mine.parts) {
    if(p.smash) p.smash+=offset;
    out.parts.push(swingPart(placed,p));
  }
  for (const p of mine.pools) { [p.x, p.z] = swing(placed, p.x, p.z); out.pools.push(p); }
  for (const k of mine.keepers) { [k.x, k.z] = swing(placed, k.x, k.z); k.yaw -= q; out.keepers.push(k); }
  for (const l of mine.loot) { [l.x, l.z] = swing(placed, l.x, l.z); out.loot.push(l); }
}
function buildShop(s: PlacedShop, out: Out) {
  const add = (...p: Part[]) => { out.parts.push(...p); };
  const sign = (...a: Parameters<typeof signPart>) => add(signPart(...a));
  const { pools, keepers, loot } = out;
    const p = s.plan;
    const [cx] = toWorld(s, p.W / 2, p.D / 2);
    // (its top is 13 mm clear of the yard under it and of the tiles over it)
    for (const r of floorRects(p)) { const [x, z] = toWorld(s, r.u + r.w / 2, r.v + r.d / 2); add(P("box", x, 0.017, z, r.w, 0.012, r.d, r.yard ? "soil" : p.boards ? "wood" : "floor", { flat: true, wonk: 0, ...(r.yard ? { hue: 0x9a9384 } : p.boards ? { hue: p.ground } : p.shed ? { color: p.ground ?? 0x8b8e94 } : {}) })); }
    if (!p.nook && !p.civic) for (const r of p.staff) { const [x, z] = toWorld(s, r.u + r.w / 2, r.v + r.d / 2); add(P("box", x, 0.02, z, r.w - 0.1, 0.012, r.d - 0.1, "staffFloor", { flat: true, wonk: 0 })); }
    for (const f of solids(p)) {
      const [x, z] = toWorld(s, f.u + f.w / 2, f.v + f.d / 2);
      const mat: Mat = f.kind === "pack" ? "crate" : f.kind === "wall" ? (p.civic ? "townBrick" : WALLMAT[p.tier]) : f.kind === "rack" || f.kind === "case" ? "shelf" : f.kind === "table" ? "bench" : f.kind === "cabinet" ? "machine" : f.kind === "step" ? "floor" : (f.kind as Mat);
      const y0 = f.y ?? 0;
      // (RB39) a small shop's wall along a lane is the building's own brick, not its shopfront's paint
      if (p.nook && f.kind === "wall" && f.u === -WALL_T && !y0 && f.d > f.w && !p.windows?.some((w) => w.side)) { add(P("box", x, f.h / 2, z, f.w, f.h, f.d, p.doors.some((d) => d.side === "left") ? "brick" : mat, { solid: true, wonk: 0, tag: p.id, ...(p.doors.some((d) => d.side === "left") ? { hue: 0x7a4232 } : { color: p.paint }) })); continue; }
      // (RB21) a front wall with display windows in it: all of it is solid, but only the piers, the wall under each sill
      //  and the wall over each head are drawn
      if (f.kind === "wall" && p.windows && f.v === -WALL_T && (f.w > f.d || !p.windows.some((w) => w.side)) && !y0 && f.h >= WALL_H) {
        add(P("box", x, f.h / 2, z, f.w, f.h, f.d, "metal", { solid: true, hidden: true, tag: p.id }));
        const piece = (a: number, b: number, lo: number, hi: number) => { if (b - a < 0.02 || hi - lo < 0.02) return; const [px, pz] = toWorld(s, (a + b) / 2, f.v + f.d / 2); add(P("box", px, (lo + hi) / 2, pz, b - a, hi - lo, f.d, mat, { wonk: 0, tag: p.id, ...(p.civic ? { noInk: true, hue: CIVIC_BRICK } : {}), ...(p.paint !== undefined ? (p.id === "rivet" ? { mat: "brick" as Mat, hue: p.paint } : { color: p.paint }) : {}) })); };
        let a = f.u;
        for (const w of p.windows.filter((q) => !q.side).sort((m, n) => m.at - n.at)) { const w0 = Math.max(f.u, w.at - w.w / 2), w1 = Math.min(f.u + f.w, w.at + w.w / 2); if (w1 <= w0) continue; piece(a, w0, 0, f.h); piece(w0, w1, 0, w.sill); piece(w0, w1, w.head, f.h); a = w1; }
        piece(a, f.u + f.w, 0, f.h);
        continue;
      }
      if (f.kind === "wall" && f.u === -WALL_T && !y0 && f.d > f.w && p.windows?.some((w) => w.side === "left")) { // (RB38: a corner shop's other glass)
        add(P("box", x, f.h / 2, z, f.w, f.h, f.d, "metal", { solid: true, hidden: true, tag: p.id }));
        const piece = (a: number, b: number, lo: number, hi: number) => { if (b - a < 0.02 || hi - lo < 0.02) return; const [px, pz] = toWorld(s, f.u + f.w / 2, (a + b) / 2); add(P("box", px, (lo + hi) / 2, pz, f.w, hi - lo, b - a, mat, { wonk: 0, tag: p.id, ...(p.paint !== undefined ? { color: p.paint } : {}) })); };
        let a = f.v; for (const w of p.windows.filter((q) => q.side === "left").sort((m, n) => m.at - n.at)) { const w0 = Math.max(f.v, w.at - w.w / 2), w1 = Math.min(f.v + f.d, w.at + w.w / 2); if (w1 <= w0) continue; piece(a, w0, 0, f.h); piece(w0, w1, 0, w.sill); piece(w0, w1, w.head, f.h); a = w1; } piece(a, f.v + f.d, 0, f.h);
        continue;
      }
      // (a cell's bars and the like: solid, drawn by the dressing. RB19.1: in a shed (the hardware store, the mechanic's)
      //  the shelving is too: the dressing builds real steel shelving with real stock on it, not a block)
      const drawn = (p.id==="bowl" && f.kind!=="wall") || f.kind === "bars" || f.kind === "fence" || f.kind === "lumber" || f.kind === "hoist" || f.kind === "tyres" || f.kind === "drum" || f.kind === "chest" || f.kind === "tyrerack" || f.kind === "prop" || f.kind === "inst" || !!f.unseen || (!!p.civic && f.kind !== "wall" && f.kind !== "step")
        || (!!p.shed && (f.kind === "shelf" || f.kind === "rack" || f.kind === "case" || f.kind === "crate" || f.kind === "bench" || f.kind === "counter"));
      if (drawn) add(P("box", x, y0 + f.h / 2, z, f.w, f.h, f.d, "metal", { solid: true, hidden: true, tag: p.id }));
      else add(P("box", x, y0 + f.h / 2, z, f.w, f.h, f.d, mat, { solid: true, ...(p.civic && f.kind === "wall" ? { hue: CIVIC_BRICK } : {}), ...(p.id==="bearly" && f.kind==="wall"?{pat:1}:{}), wonk: f.kind === "wall" || f.kind === "step" || f.kind === "pack" ? 0 : 0.5, tag: p.id, ...(p.civic && f.kind === "step" ? { color: 0x4b3020 } : {}), ...(y0 >= 1.9 ? { layer: p.shed ? "loft" as const : "roof" as const } : {}), ...(f.kind === "wall" && p.paint !== undefined ? (p.id === "rivet" ? { mat: "brick" as Mat, hue: p.paint } : { color: p.paint }) : {}), ...(f.kind === "pack" ? { color: PACK_COLOUR[f.style ?? 0] } : {}), ...(f.color !== undefined ? { color: f.color } : {}) }));
      if (p.id!=="bowl" && !p.nook && !p.civic && f.label && !(drawn && (f.kind === "crate" || f.kind === "bench" || f.kind === "counter"))) { // its name, painted on both long sides
        const tall = f.h >= 1.7, alongU = f.w >= f.d, len = Math.min((alongU ? f.w : f.d) - 0.2, 0.3 + f.label.length * 0.2), y = y0 + (tall ? f.h + 0.24 : Math.min(f.h - 0.22, 1.55)), off = tall ? 0.02 : (alongU ? f.d : f.w) / 2 + 0.03; // (tall shelving: an aisle sign standing on top)
        const bd = p.shed && tall ? p.sign?.board ?? "#f4efe2" : "#f4efe2", ik = p.shed && tall ? p.sign?.ink ?? "#3a3640" : "#3a3640", sh = p.shed && tall ? 0.46 : 0.32;
        if (alongU) { sign(x, y + (sh - 0.32) / 2, z + off, len, sh, 0, f.label, bd, ik); sign(x, y + (sh - 0.32) / 2, z - off, len, sh, Math.PI, f.label, bd, ik); }
        else { sign(x + off, y + (sh - 0.32) / 2, z, len, sh, Math.PI / 2, f.label, bd, ik); sign(x - off, y + (sh - 0.32) / 2, z, len, sh, -Math.PI / 2, f.label, bd, ik); }
      }
    }
    // a lintel over every doorway, the shop's name over the entrance, a word over the other doors
    for (const d of p.doors) {
      const along = d.side === "front" || d.side === "back";
      const [u, v] = d.side === "front" ? [d.at, -WALL_T / 2] : d.side === "back" ? [d.at, p.D + WALL_T / 2] : d.side === "left" ? [-WALL_T / 2, d.at] : [p.W + WALL_T / 2, d.at];
      const [x, z] = toWorld(s, u, v);
      if (inYard(p, d.side === "left" ? 0.1 : d.side === "right" ? p.W - 0.1 : d.at, along ? (d.side === "front" ? 0.1 : p.D - 0.1) : d.at)) continue; // (a yard's gate: no lintel, the dressing hangs its sign)
      if (p.id === "gilded") continue; // (RB43: a great arch, not a lintel)
      add(P("box", x, 2.75, z, along ? d.w : WALL_T, WALL_H - 2.3, along ? WALL_T : d.w, p.civic ? "townBrick" : WALLMAT[p.tier], { wonk: 0, tag: p.id, ...(p.civic ? { noInk: true, hue: CIVIC_BRICK } : {}), ...(p.paint !== undefined ? (p.id === "rivet" ? { mat: "brick" as Mat, hue: p.paint } : { color: p.paint }) : {}) }));
      if (p.nook && d.kind === "entrance") continue; // (RB43: a way through, not a vent)
      if (d.side === "back" && !p.civic && p.id !== "police") {
        // One collider and one replicated break ID per grate, including both visible faces.
        const smash=10000+out.parts.length; // remapped when this shop joins the map
        add(P("box",x,1.15,z,d.w,2.3,WALL_T,"metal",{solid:true,smash,wonk:0,color:0x233645}));
        for(const side of [-1,1]) {
          const face=z+side*(WALL_T/2+.032);
          for(let j=0;j<9;j++) add(P("box",x,.19+j*.24,face,d.w-.15,.127,.076,"metal",
            {smash,wonk:0,color:j===4?0xff9d20:0x8096a0}));
          for(const edge of [-1,1]) add(P("box",x+edge*(d.w/2-.06),1.15,face,.105,2.3,.09,"metal",{smash,wonk:0,color:0xffab22}));
          sign(x,2.72,z+side*(WALL_T/2+.03),Math.min(d.w,2.3),.43,side<0?Math.PI:0,"SMASH VENT","#142836","#ffcb44");
        }
      } else if (d.kind !== "entrance") {
        const word = d.kind === "loading" || d.kind === "roller" ? "LOADING" : d.kind === "staff" ? (p.civic ? "STAFF. NOT YOU." : "STAFF ONLY") : "SIDE DOOR";
        const o = WALL_T / 2 + 0.03;
        if (d.side === "back") sign(x, 2.75, z - o - (p.civic ? 0.13 : 0), p.civic ? 2.3 : 1.5, 0.4, Math.PI, word, p.civic ? "#163a2e" : "#3a3640", "#f4efe2");
        else if (d.side === "left") sign(x + o, 2.75, z, 1.5, 0.4, Math.PI / 2, word, "#3a3640", "#f4efe2");
        else if (d.side === "right") sign(x - o, 2.75, z, 1.5, 0.4, -Math.PI / 2, word, "#3a3640", "#f4efe2");
      }
    }
    const tierInk = p.tier === "low" ? "#c8351f" : p.tier === "mid" ? "#1f6fb5" : "#8a6a12";
    if (p.civic) sign(cx, 4.02, s.zFront + WALL_T + 0.1, 6.0, 0.62, 0, p.name, p.sign!.board, p.sign!.ink, { glow: true }); // (RB40: one line on the band between its floors, between the two big piers)
    else if (!p.shed && p.id!=="bowl") sign(cx, WALL_H + 0.75, s.zFront + WALL_T + 0.06, Math.min(p.W + 0.4, 2 + p.name.length * 0.62), 1.3, 0, p.name, p.sign?.board ?? "#f4efe2", p.sign?.ink ?? tierInk, { glow: true });
    if (!p.shed && p.id!=="bowl") add(P("box", cx, WALL_H + 0.75, s.zFront + WALL_T / 2, Math.min(p.W + 0.6, 2.3 + p.name.length * 0.62), 1.5, 0.12, "woodDark", { wonk: 0.3 }));
    pools.push({ x: toWorld(s, p.doors[0].at, 0)[0], z: s.zFront + 2.2, r: 3.6 });
    // the centrepiece's joke, on a board above it
    const js = p.nook ? 0.72 : 1, jh = ((0.5 + p.joke.length * 0.17) * js) / 2 + 0.12, [jx, jz] = toWorld(s, p.nook ? Math.max(jh, Math.min(p.W - jh, p.centre.u)) : p.centre.u, p.centre.v), // (RB38.1: in a small shop the board stops at the walls)
      jy = p.jokeY ?? ((p.centre.y ?? 0) > 1.9 ? p.centre.y! + 2.3 : 2.55); // (RB20: a centrepiece upstairs has its board upstairs)
    if (p.id!=="bowl" && p.id!=="bearly" && !p.jokeOwn) sign(jx, jy, jz, (0.5 + p.joke.length * 0.17) * js, 0.42 * js, 0, p.joke, "#ffe27a", "#2a2622");
    if (p.id!=="bowl" && p.id!=="bearly" && !p.jokeOwn) sign(jx, jy, jz - 0.01, (0.5 + p.joke.length * 0.17) * js, 0.42 * js, Math.PI, p.joke, "#ffe27a", "#2a2622");
    // who stands where, and what's on the shelves
    for (const post of [p.keeper, p.guard, p.hand, p.cashier, p.manager, p.driver, p.aloft]) {
      if (!post || p.unmanned) continue;
      const [x, z] = toWorld(s, post.u, post.v);
      keepers.push({ shop: p.id, name: post.name, guard: post === p.guard, x, z, yaw: toYaw(post.face[0], post.face[1]), ...(post === p.hand || post === p.driver ? { yard: true } : {}), ...(post === p.cashier ? { role: "cashier" as const } : post === p.manager ? { role: "manager" as const } : post === p.driver ? { role: "driver" as const } : post === p.aloft ? { role: "aloft" as const, y: p.aloft.y } : {}) });
    }
    const best = p.loot.filter((l) => l.dept === "prize").pop();
    for (const l of [...p.loot, p.centre]) { // The plan measures the reachable prize chute. Stock begins in the cabinet.
      const cabinet=l.item==="king_cub";
      const [x,z]=cabinet?toWorld(s,...KING):toWorld(s,l.u,l.v); loot.push({ kind: kindOf(l.item), x, y: cabinet?1:l.y ?? 0, z, shop: p.id, centre: l === p.centre, cls:p.tier, ...(l.dept ? { dept: l.dept } : {}), ...(l.room ? { room: l.room } : {}), ...(p.nook && l === best ? { main: true } : {}), ...(l.hoist !== undefined ? { hoist: l.hoist } : {}), ...(l.chest ? { chest: true } : {}) }); }
}
