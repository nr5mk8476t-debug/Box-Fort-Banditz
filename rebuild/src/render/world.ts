// The yard, drawn (RB1): every hand-placed part of the scene goes into ONE merged mesh in the chosen look (painted
// cardboard), plus one small mesh for the two signs. The sim's z axis points the other way from three.js's (the
// shared movement code came from a left-handed engine), so everything drawn is mirrored in z here and nowhere else:
// use `rz()` for positions and `ryaw()` for headings.
import * as THREE from "three";
import { YARD_PARTS, YARD_POOLS, PLACED, type Mat, type Part } from "../sim/scene.js";
import { toWorld, WALL_H } from "../sim/shops.js";
import { DRESS_PARTS, IDENTITY } from "./dress.js";

/** everything drawn as part of the map: the plans' own pieces, and the dressing on top of them */
export const ALL_PARTS: Part[] = [...YARD_PARTS, ...DRESS_PARTS];
import { cutOut, finish, Geo, hash3, inkSteps, pack, skim, trs, tileSteps, unbury, type Lump } from "./geo.js";
import { ARCH } from "../sim/archi.js";

/** Two geometries with the same attributes, as one. */
export function join(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(a.attributes)) {
    const A = a.getAttribute(name), B = b.getAttribute(name), arr = new Float32Array(A.array.length + B.array.length);
    arr.set(A.array as Float32Array, 0); arr.set(B.array as Float32Array, A.array.length);
    out.setAttribute(name, new THREE.BufferAttribute(arr, A.itemSize));
  }
  a.dispose(); b.dispose();
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}

/** (RB39.5) any number of them as one, in one go. (Two at a time, a block of the city was copied five times over on its way to the graphics card, and four of those were rubbish the same moment) */
export function joinAll(l: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (l.length === 1) return l[0]; const out = new THREE.BufferGeometry();
  for (const name of Object.keys(l[0].attributes)) { const size = l[0].getAttribute(name).itemSize, arr = new Float32Array(l.reduce((n, g) => n + g.getAttribute(name).array.length, 0)); let at = 0; for (const g of l) { const A = g.getAttribute(name).array as Float32Array; arr.set(A, at); at += A.length; } out.setAttribute(name, new THREE.BufferAttribute(arr, size)); }
  for (const g of l) g.dispose(); out.computeBoundingSphere(); out.computeBoundingBox(); return out;
}
export const rz = (z: number) => -z;
/** a model faces +z; this turns it to face the sim's heading */
export const ryaw = (yaw: number) => Math.PI - yaw;
/** (RB43.8) which way something is from somebody facing `yaw`, as a BONE turns: for `Pose.glance` and `Pose.toward`. The picture is a mirror of the map, so it is minus what the map says. Until this was written down, pedestrians looked away from whatever caught their eye, and whoever was hauling a thing reached out on the other side from it */
export const aside = (yaw: number, dx: number, dz: number): number => { const a = yaw - Math.atan2(dx, dz); return Math.atan2(Math.sin(a), Math.cos(a)); };

/** The yard's paint, chosen to sit with the workshop's fort (assets/src/fort.py) and ground. */
const PAINT: Record<Mat, number> = {
  // flat, bold colour (the original game's way): no grain, no grime
  grass: 0x6cc24a, dirt: 0xc79a5e, paving: 0xcfc8ba, road: 0x5c5964, cardboard: 0xd9a55c, cardboardDark: 0xb98440, tape: 0xf2e6c0, wood: 0xb5733a, woodDark: 0x8a5226,
  metal: 0x9aa9b5, canvasRed: 0xe0452f, canvasWhite: 0xf7efdc, leaf: 0x4fae45, leafDark: 0x3a8f3e, trunk: 0x80542e, rubber: 0x34323c, sofa: 0xa85a8f,
  gold: 0xf2bd2c, glass: 0xffe08a, black: 0x1b1420, white: 0xf7f2e6, peel: 0xffdb2e, flagRed: 0xe0452f, sign: 0xffffff,
  wallLow: 0x8a3a30, wallMid: 0x3f5f80, wallHigh: 0x3f3d52, floor: 0xd8d2c4, staffFloor: 0xbba8d6,
  shelf: 0xc9b089, counter: 0x8a5a3a, bench: 0xa39884, island: 0x8fc7d9, machine: 0xe1e5ea, seat: 0xd98a8a, crate: 0xcfa468,
  // the city
  paver: 0xb4573c, townBrick: 0x8a3b2b, stone: 0x4d4a58, clapboard: 0x4f6f6c, tiles: 0x3f6f72, whitewash: 0x8f4a38,
  brick: 0x9a4a34, brickDark: 0x7a342c, render: 0x6a4458, concrete: 0xb9b4ac, tin: 0x8fa3b3, roof: 0x4a4352, tarmac: 0x77747f, soil: 0x8a6240, sand: 0xe8cf8a, courtRed: 0xd9714a, kerb: 0xe4ddcf, window: 0x2c3a52, door: 0x5a3a2a,
};
const WONK = 0, LEAN = 0, VARY = 0.03, CELL = 4;
/** which painted surface each material gets (look.ts `painted`): the original game's wall and ground textures */
const PATTERN: Partial<Record<Mat, number>> = {
  brick: 1, brickDark: 1, wallLow: 1, whitewash: 2, wallMid: 2, concrete: 3, tiles: 4, tin: 5, clapboard: 6, stone: 7, wallHigh: 7, render: 8,
  townBrick: 21, paver: 20, grass: 9, paving: 10, kerb: 0, road: 11, tarmac: 11, roof: 12, dirt: 13, soil: 13, wood: 14, woodDark: 14, cardboard: 0,
};
/** the map is cut into squares this size (m): each is its own mesh, so the ones behind you or out of sight aren't drawn */
export const CHUNK = 32;
/** the ink's width on the world (m): thick, as in the original */
const INK_BOLD = 0.11;
const INK = 0.052; // (RB10, Blake: "emphasize more with the black outlining": half as thick again)

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function patch(x: number, z: number): number { // soft low-frequency blotches
  const f = (gx: number, gz: number) => hash3(gx, 0, gz, 7);
  const sx = x / 5, sz = z / 5, x0 = Math.floor(sx), z0 = Math.floor(sz), tx = smooth(0, 1, sx - x0), tz = smooth(0, 1, sz - z0);
  return (f(x0, z0) * (1 - tx) + f(x0 + 1, z0) * tx) * (1 - tz) + (f(x0, z0 + 1) * (1 - tx) + f(x0 + 1, z0 + 1) * tx) * tz;
}

/** An upright shape on a convex outline (world x, z corners), as geometry about (cx, cz): its sides, and its top. */
function prismGeometry(poly: [number, number][], cx: number, cz: number, h: number, topOnly: boolean): THREE.BufferGeometry {
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [];
  // (drawn z is the sim's z turned round; put the corners in anticlockwise order as seen from above in drawn space)
  let pts = poly.map(([x, z]) => [x - cx, -(z - cz)] as [number, number]);
  let area = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area > 0) pts = pts.reverse(); // (x right, z toward the viewer: anticlockwise from above is NEGATIVE area here)
  const tri = (a: number[], b: number[], c: number[], n: number[]) => { pos.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { nrm.push(...n); uv.push(0, 0); } };
  const y0 = -h / 2, y1 = h / 2;
  for (let i = 1; i < pts.length - 1; i++) tri([pts[0][0], y1, pts[0][1]], [pts[i][0], y1, pts[i][1]], [pts[i + 1][0], y1, pts[i + 1][1]], [0, 1, 0]);
  if (!topOnly) for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez) || 1, n = [ez / l, 0, -ex / l];
    tri([a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n); tri([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** how near (m, to its edge) you must be before a shop's INSIDE is drawn: its stock, fittings and floor (RB7) */
export const INSIDE_REACH = 34;
/** (RB27.1) and what stands in a shop's display windows, which is always loaded: that is what the windows are FOR */
export const SHOW_REACH = 62;
/** about how wide (m) one area of a big shop's inside is */
const AREA = 11;
/** how deep (m) behind the glass counts as the window display */
const SHOW_DEPTH = 1.5;
/** (RB29) where a picture is on the architect's sheet (set by the view once the sheet is painted; without it those pieces are left out) */
let ART_AT: ((name: string) => [number, number, number, number] | undefined) | null = null;
export const setArt = (f: typeof ART_AT) => { ART_AT = f; };
/** the pictures are gathered by blocks this size (m): a draw each, so the ones behind you cost nothing */
const ART_CELL = 48;
type SignRect = (p: Part) => [number, number, number, number];
/** each shop's inside floor, as a box on the map, and how far into the shop a spot is (for its window displays) */
const ROOMS = () => PLACED.map((s) => { const [ax, az] = toWorld(s, 0.02, 0.02), [bx, bz] = toWorld(s, s.plan.W - 0.02, s.plan.D - 0.02), [ox, oz] = toWorld(s, 0, 0), [vx, vz] = toWorld(s, 0, 1);
  return { x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz), windows: !!s.plan.windows?.length, deep: (x: number, z: number) => (x - ox) * (vx - ox) + (z - oz) * (vz - oz) }; });
/** which mesh a part belongs to: `shop3`, `loft3` (its mezzanine), `show3` (its window display), or a square of the map */
function cellOf(p: Part, rooms: ReturnType<typeof ROOMS>): string {
  const loft = p.layer === "loft", room = !loft && (p.layer || p.mat.startsWith("wall") || p.y > WALL_H - 0.2) ? -1 : rooms.findIndex((r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 && !(p.flat && (p.x - p.w / 2 < r.x0 - 0.6 || p.x + p.w / 2 > r.x1 + 0.6 || p.z - p.d / 2 < r.z0 - 0.6 || p.z + p.d / 2 > r.z1 + 0.6))); // (RB26.1: a whole block's pavement whose middle happens to be in the shop is NOT the shop's: it vanished with the inside, and you saw the sky through the ground)
  if (room < 0) return `${Math.floor(p.x / CHUNK)},${Math.floor(p.z / CHUNK)}`;
  return `${loft ? "loft" : rooms[room].windows && !p.flat && Math.max(p.w, p.d) < 4 && rooms[room].deep(p.x, p.z) < SHOW_DEPTH ? "show" : "shop"}${room}`;
}
interface Bins { art?: Geo; main: Geo; ground: Geo; bold: Geo; roof: Geo; far: Geo; signs: Geo }
/** what turns one part into triangles, in the right one of these heaps */
function painter(signRect: SignRect) {
  const col = new THREE.Color();
  const cube=new THREE.BoxGeometry().toNonIndexed(), noBack=cutOut(cube,0,30), noFront=join(cutOut(cube,0,24),cutOut(cube,30,36)), local=new THREE.Vector3(), scale=new THREE.Vector3();
  const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), hex = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), cone = new THREE.ConeGeometry(0.5, 1, 8), ball = new THREE.SphereGeometry(0.5, 10, 6), blob = new THREE.SphereGeometry(0.5, 8, 5), /** (RB38) a bulb, a knob: nothing over a foot across */ bead = new THREE.SphereGeometry(0.5, 7, 4), plane = new THREE.PlaneGeometry(1, 1);
  return (p: Part, idx: number, { art, main, ground, bold, roof, far, signs }: Bins) => {
    if (p.hidden) return;
    if (p.shape === "art") { if (art && ART_AT) { const r = ART_AT(p.art!); if (r) art.add(plane, trs(p.x, p.y, rz(p.z), 0, Math.PI - (p.ry ?? 0), 0).scale(new THREE.Vector3(p.w, p.h, 1)), { color: col.setHex(p.color ?? 0xffffff), alpha: p.glow ? 0 : 1, ownUv: r, flat: true }); } return; }
    // which mesh it goes in: the far skyline, the roofs (hidden for plan views), or the map; and with an outline or not
    const geo = p.layer === "far" ? far : p.layer === "roof" ? roof : p.noInk ? ground : p.bold ? bold : main;
    const h = (s: number) => hash3(p.x, p.y, p.z, idx * 7 + s);
    const wonkK = p.wonk ?? 1, flat = !!p.flat;
    const lean = flat || !wonkK ? 0 : LEAN * wonkK;
    const wallOf = p.tag && p.mat.startsWith("wall") ? IDENTITY[p.tag]?.wall : undefined;
    col.setHex(p.color ?? p.hue ?? wallOf ?? PAINT[p.mat]).multiplyScalar((p.tint ?? 1) * (1 + (h(1) - 0.5) * 2 * VARY));
    const shade = (v: THREE.Vector3, c: THREE.Color) => {
      if (flat && p.w * p.d > 60) c.multiplyScalar(0.94 + 0.12 * patch(v.x, v.z)); // big ground sheets: the faintest patchiness
    };
    if (p.data) col.setRGB(p.data[0], p.data[1], p.data[2]); // (not a colour: what the shader needs to draw this window or door)
    const base = { color: col, alpha: p.pat ? 1 - p.pat * 0.01 : p.glow ? 0 : 1 - (p.color === undefined ? PATTERN[p.mat] ?? 0 : 0) * 0.01, shade, faceUv: !!p.pat };
    const m = trs(p.x, p.y, rz(p.z), -(p.rx ?? 0) + (h(4) - 0.5) * lean, p.shape === "sign" ? Math.PI - (p.ry ?? 0) : -(p.ry ?? 0), (p.rz ?? 0) + (h(5) - 0.5) * lean);
    if (p.shape === "sign") {
      signs.add(plane, m.clone().scale(new THREE.Vector3(p.w, p.h, 1)), { color: col.setHex(0xffffff), alpha: p.glow ? 0 : 1, ownUv: signRect(p) });
      return;
    }
    if (p.shape === "prism" && p.poly) {
      const g = prismGeometry(p.poly, p.x, p.z, p.h, flat);
      (flat ? ground : geo).add(g, trs(p.x, p.y, rz(p.z), 0, 0, 0), { ...base, flat: true });
      g.dispose();
      return;
    }
    if (p.shape === "box" && flat && (p.w > CELL * 1.2 || p.d > CELL * 1.2)) {
      // a ground sheet: its top only, cut into cells so the painted blotches have vertices to live in
      const nx = Math.ceil(p.w / CELL), nz = Math.ceil(p.d / CELL);
      const top = new THREE.PlaneGeometry(p.w, p.d, nx, nz).rotateX(-Math.PI / 2);
      ground.add(top, m.clone().multiply(trs(0, p.h / 2, 0)), base);
      top.dispose();
      return;
    }
    if (p.shape === "box" && p.pat && p.noInk && p.d <= 0.16) {
      // (RB18) a window pane, a door or a shop's glass: only its two faces are ever seen, so that is all that's drawn
      // (4 triangles, not 12: there are thousands of them)
      const sc = new THREE.Vector3(p.w, p.h, 1);
      ground.add(plane, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, p.d / 2)).scale(sc), { ...base, flat: true });
      ground.add(plane, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -p.d / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)).scale(sc), { ...base, flat: true });
      return;
    }
    if (p.shape === "box") {
      // Scale one expanded cube instead of building and expanding thousands of boxes.
      // (RB29: and leave off the face that is flat against its wall)
      const back = p.out && !WONK ? local.set(0,0,1).transformDirection(m).dot(scale.set(p.out[0],0,rz(p.out[1]))) : 0;
      const g = WONK ? new THREE.BoxGeometry(p.w,p.h,p.d) : back > 0.5 ? noBack : back < -0.5 ? noFront : cube;
      if (!WONK) m.scale(scale.set(p.w,p.h,p.d));
      const amp = WONK * wonkK, ax = Math.min(amp, p.w * 0.16), ay = Math.min(amp, p.h * 0.16), az = Math.min(amp, p.d * 0.16);
      const warp = amp > 0 && !flat ? (v: THREE.Vector3) => {
        const c = (v.x > 0 ? 1 : 0) + (v.y > 0 ? 2 : 0) + (v.z > 0 ? 4 : 0);
        v.x += (h(10 + c) - 0.5) * 2 * ax; v.y += (h(20 + c) - 0.5) * 2 * ay; v.z += (h(30 + c) - 0.5) * 2 * az;
      } : undefined;
      (flat ? ground : geo).add(g, m, { ...base, flat: true, warp });
      if(WONK) g.dispose();
      return;
    }
    (flat ? ground : geo).add(p.shape === "cyl" ? cyl : p.shape === "hex" ? hex : p.shape === "cone" ? cone : p.shape === "blob" ? blob : p.shape === "bead" ? bead : ball, m.clone().scale(new THREE.Vector3(p.w, p.h, p.d)), { ...base, flat: p.shape !== "ball" && p.shape !== "blob" && p.shape !== "bead" && p.shape !== "cyl" });
  };
}
/** (RB27.1) One shop's inside, not built yet: which of the map's parts it is, and how to build it a bit at a time. */
export interface Inside { key: string; room: number; loft: boolean; x: number; z: number; r: number; parts: number; steps: () => Generator<void, THREE.BufferGeometry[]> }
export interface Yard { chunks: THREE.BufferGeometry[]; reach: number[]; signs: THREE.BufferGeometry; /** the roofs and upper floors, by blocks of the city */ roof: THREE.BufferGeometry[]; far: THREE.BufferGeometry; insides: Inside[]; /** (RB29) the architect's pictures, by blocks */ art: THREE.BufferGeometry[] }
/** The map as meshes. `whole` = every shop's inside too, straight away (a fort, a handful of props); otherwise they come back as `insides`, to be streamed. */
export const buildYard = (signRect: SignRect, parts: Part[] = ALL_PARTS, whole = false): Yard => finish(yardSteps(signRect, parts, whole));
/** (RB43.1) ... at load: with a breath every so often, so that the loading card keeps moving and the browser can clear up after us as we go */
export async function yardBuilt(signRect: SignRect, parts: Part[]): Promise<Yard> {
  const job = yardSteps(signRect, parts, false); let since = performance.now();
  for (let r = job.next(); ; r = job.next()) { if (r.done) return r.value; if (performance.now() - since > 60) { await new Promise<void>((go) => setTimeout(go, 0)); since = performance.now(); } }
}
/** (RB35.1) the same, a bit at a time: a fort going up in the middle of a match was one lump of 35 ms */
function* yardSteps(signRect: SignRect, parts: Part[], whole: boolean): Generator<void, Yard> {
  const rooms = ROOMS(), put = painter(signRect), signs = new Geo(), roofs = new Map<string, Geo>(), far = new Geo();
  const over = (p: Part): Geo => { const k = `${Math.floor(p.x / 70)},${Math.floor(p.z / 70)}${p.clean ? " clean" : ""}`; let g = roofs.get(k); if (!g) roofs.set(k, (g = new Geo())); return g; };
  // the map's own pieces, by the square they stand in: [outlined things, flat ground, heavy-lined things]
  const cells = new Map<string, Bins>(), lists = new Map<string, number[]>(), later = new Map<string, number[]>();
  const fine = new Map<string, Geo>(), arts = new Map<string, Geo>(), none = { main: signs, ground: signs, bold: signs, roof: signs, far, signs };
  for (let idx = 0; idx < parts.length; idx++) { const p = parts[idx]; if (idx % 48 === 47) yield;
    if (p.hidden) continue;
    if (p.shape === "art") { const k = `${Math.floor(p.x / ART_CELL)},${Math.floor(p.z / ART_CELL)}`; let a = arts.get(k); if (!a) arts.set(k, (a = new Geo())); put(p, idx, { ...none, art: a }); continue; }
    let key = cellOf(p, rooms);
    if (!whole && p.shape !== "sign" && (key.startsWith("shop") || key.startsWith("loft"))) { const l = later.get(key); if (l) l.push(idx); else later.set(key, [idx]); continue; }
    // (RB29.2) what stands at street level is a mesh of its own: a far block whose rooftops show over the others needn't bring its pavements and bins
    if (ARCH && !whole && !p.layer && p.shape !== "sign" && /^-?\d/.test(key) && p.y + p.h / 2 + (p.rx || p.rz ? Math.max(p.w, p.d) / 2 : 0) < 3.35) key += ",low";
    // (RB43.1) only which square it belongs to, for now: its triangles are made when that square's turn comes, so one square's raw shapes are in memory at a time and not the whole city's
    const l = lists.get(key); if (l) l.push(idx); else lists.set(key, [idx]);
  }
  const fill = (key: string, idx: number) => { const p = parts[idx];
    let c = cells.get(key); if (!c) cells.set(key, (c = { main: new Geo(), ground: new Geo(), bold: new Geo(), roof: far, far, signs }));
    if (p.layer === "roof") c.roof = over(p);
    if (ARCH && p.noInk && !p.flat && !p.glow && p.h > 0.04 && [p.w, p.h, p.d].sort((a, b) => a - b)[1] < 0.5) { let f = fine.get(key); if (!f) fine.set(key, (f = new Geo())); put(p, idx, { ...c, ground: f }); return; } // (thin strips and little blocks: nothing to see from a long way off)
    put(p, idx, c);
  };
  // everything standing gets the thick ink outline (in the same mesh); the ground sheets and floor paint don't
  // (RB17: and the big shapes get a HEAVY one: about twice as thick)
  const keys=[...lists.keys()];
  const chunks: THREE.BufferGeometry[] = [];
  for (const key of keys) {
    { let n = 0; for (const idx of lists.get(key)!) { fill(key, idx); if (++n % 48 === 47) yield; } lists.delete(key); }
    const { main: m, ground: g, bold: b } = cells.get(key)!;
    // Drop the growable JS buffers as each chunk becomes typed vertex data.
    cells.delete(key);
    if (ARCH) { // (RB29) in the order they can be left off as you get further away: the shapes | heavy outlines and little pieces | thin outlines (see `thinOut`)
      const size = (x: THREE.BufferGeometry) => x.getAttribute("position").count, street = /^-?\d/.test(key), [shapes, lines] = skim(yield* inkSteps(m.build(), INK), street); yield; const [big, heavy] = skim(yield* inkSteps(b.build(), INK_BOLD), street), bits = fine.get(key)?.build(); yield; // (RB38: and nothing that lies face down on the ground)
      const soil = g.build(), far = size(shapes) + size(soil) + size(big), mid = far + size(heavy) + (bits ? size(bits) : 0); yield; for (const x of [m, g, b]) x.clear(); { const f = fine.get(key); if (f) { f.clear(); fine.delete(key); } }
      const all = joinAll([shapes, soil, big, heavy, ...(bits ? [bits] : []), lines]); all.userData.far = far; all.userData.body = mid; chunks.push(whole ? all : pack(all)); yield; continue;
    }
    const thin = join(yield* inkSteps(m.build(), INK), g.build()), heavy = b.build(); chunks.push(heavy.getAttribute("position").count ? join(thin, yield* inkSteps(heavy, INK_BOLD)) : thin); yield;
  }
  const reach = keys.map((k) => (k.startsWith("show") ? SHOW_REACH : k.startsWith("shop") || k.startsWith("loft") ? INSIDE_REACH : 0));
  const insides = [...later].map(([key, ids]): Inside => {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const i of ids) { const p = parts[i], w = p.ry || p.rx || p.rz ? Math.max(p.w, p.h, p.d) : 0; [[p.x, w || p.w], [p.y, w || p.h], [p.z, w || p.d]].forEach(([c, s], k) => { lo[k] = Math.min(lo[k], c - s / 2); hi[k] = Math.max(hi[k], c + s / 2); }); }
    return { key, room: +key.slice(4), loft: key.startsWith("loft"), x: (lo[0] + hi[0]) / 2, z: (lo[2] + hi[2]) / 2, r: Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2, parts: ids.length,
      steps: function* () {
        // (a big shop is cut into areas, each its own mesh, so the half of it behind you isn't drawn: nothing looks different)
        const big = ids.length > 1000, nx = big ? Math.max(1, Math.round((hi[0] - lo[0]) / AREA)) : 1, nz = big ? Math.max(1, Math.round((hi[2] - lo[2]) / AREA)) : 1, areas = new Map<number, number[]>(), out: THREE.BufferGeometry[] = [];
        const cut = (v: number, k: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(((v - lo[k]) / (hi[k] - lo[k])) * n)));
        for (const i of ids) { const a = cut(parts[i].z, 2, nz) * nx + cut(parts[i].x, 0, nx), l = areas.get(a); if (l) l.push(i); else areas.set(a, [i]); }
        for (const l of areas.values()) {
          const spare = new Geo(), c: Bins = { main: new Geo(), ground: new Geo(), bold: new Geo(), roof: spare, far: spare, signs: spare }; // (nothing in a shop is roof or skyline)
          for (const i of l) { put(parts[i], i, c); yield; }
          out.push(...yield* tileSteps([[c.main, INK], [c.ground, 0], [c.bold, INK_BOLD]])); for (const g of [c.main, c.ground, c.bold]) g.clear();
        }
        return out;
      } };
  });
  const roof: THREE.BufferGeometry[] = []; for (const [k, g] of roofs) { if (!g.triangles) continue; const raw = g.build(); g.clear(); const r = k.endsWith("clean") ? raw : yield* inkSteps(raw, INK); roof.push(whole ? r : pack(r)); yield; }
  const yard: Yard = { chunks, reach, signs: signs.build(), roof, far: far.build(), insides, art: [...arts.values()].filter((g) => g.triangles).map((g) => g.build()) };
  // (RB34: the shops' insides are built much later, from this same place, and would keep all this scratch paper alive for the whole match: 37 MB)
  for (const g of [signs, far, ...fine.values(), ...arts.values(), ...roofs.values()]) g.clear(); fine.clear(); arts.clear(); roofs.clear(); cells.clear();
  return yard;
}

/** (RB23.1) a handful of parts as ONE outlined mesh and its signs: something that changes in a match (a fort's level) */
export const buildLoose = (parts: Part[], signRect: (p: Part) => [number, number, number, number]): { geo: THREE.BufferGeometry; signs: THREE.BufferGeometry } => finish(looseSteps(parts, signRect));
export function* looseSteps(parts: Part[], signRect: (p: Part) => [number, number, number, number]): Generator<void, { geo: THREE.BufferGeometry; signs: THREE.BufferGeometry }> {
  const y = yield* yardSteps(signRect, parts, true);
  let geo = y.chunks[0] ?? new THREE.BufferGeometry();
  for (let i = 1; i < y.chunks.length; i++) { const g = join(geo, y.chunks[i]); geo.dispose(); y.chunks[i].dispose(); geo = g; yield; }
  for (const g of y.roof) g.dispose(); y.far.dispose();
  // (RB38) and nothing of it that is inside something else of it
  const lumps: Lump[] = []; for (const p of parts) if (p.shape === "box" && !p.hidden && !p.rx && !p.rz && Math.min(p.w, p.h, p.d) > 0.05) { const tilt = p.wonk === 0 || p.flat ? 0 : LEAN * (p.wonk ?? 1) * Math.max(p.w, p.h, p.d) * 0.5, k = 0.003 + tilt, a = p.ry ?? 0; if (Math.min(p.w, p.h, p.d) / 2 > k) lumps.push({ x: p.x, y: p.y, z: rz(p.z), w: p.w / 2 - k, h: p.h / 2 - k, d: p.d / 2 - k, c: Math.cos(a), s: Math.sin(a) }); }
  geo = yield* unbury(geo, lumps); yield;
  return { geo, signs: y.signs };
}

/** Night: warm pools of lantern light painted on the ground (one additive mesh, no real lights). */
export function buildPools(extra: { x: number; z: number; r: number }[] = []): THREE.Mesh {
  const pos: number[] = [], colr: number[] = [];
  const warm = new THREE.Color(0xffb85a).multiplyScalar(0.5);
  for (const p of [...YARD_POOLS, ...extra]) {
    const N = 20, y = 0.03;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
      pos.push(p.x, y, rz(p.z), p.x + Math.cos(a1) * p.r, y, rz(p.z + Math.sin(a1) * p.r), p.x + Math.cos(a0) * p.r, y, rz(p.z + Math.sin(a0) * p.r));
      colr.push(warm.r, warm.g, warm.b, 0, 0, 0, 0, 0, 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide }));
  mesh.renderOrder = 2;
  return mesh;
}

/** The sky: one dome with the gradient in its vertices, plus cut-out clouds by day, stars and a moon by night. */
export function buildSky(topC: THREE.Color, hor: THREE.Color, night: boolean, dusk = false): THREE.Mesh {
  const g = new THREE.SphereGeometry(380, 24, 12).toNonIndexed();
  const P = g.getAttribute("position"), c = new THREE.Color();
  const pos: number[] = [], colr: number[] = [];
  for (let i = 0; i < P.count; i++) {
    c.copy(hor).lerp(topC, smooth(-0.02, 0.5, P.getY(i) / 380));
    pos.push(P.getX(i), P.getY(i), P.getZ(i)); colr.push(c.r, c.g, c.b);
  }
  g.dispose();
  const blob = (az: number, el: number, w: number, hgt: number, colour: THREE.Color, sides = 7) => {
    const R = 360, cx = Math.cos(el) * Math.sin(az) * R, cy = Math.sin(el) * R, cz = Math.cos(el) * Math.cos(az) * R;
    const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), up = new THREE.Vector3(-Math.sin(el) * Math.sin(az), Math.cos(el), -Math.sin(el) * Math.cos(az));
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
      const pt = (a: number) => [cx + right.x * Math.cos(a) * w + up.x * Math.sin(a) * hgt, cy + up.y * Math.sin(a) * hgt, cz + right.z * Math.cos(a) * w + up.z * Math.sin(a) * hgt];
      pos.push(cx, cy, cz, ...pt(a0), ...pt(a1));
      for (let k = 0; k < 3; k++) colr.push(colour.r, colour.g, colour.b);
    }
  };
  if (!night) {
    const cloud = new THREE.Color(dusk ? 0xffc2a0 : 0xfbf3dc);
    if (dusk) blob(-1.0, 0.07, 26, 26, new THREE.Color(0xffe08a), 12); // (the low sun)
    for (let i = 0; i < 16; i++) {
      const az = i * 0.4 + hash3(i, 0, 0, 1) * 0.3, el = 0.1 + hash3(i, 1, 0, 2) * 0.34, w = 22 + hash3(i, 2, 0, 3) * 26;
      blob(az, el, w, w * 0.34, cloud); blob(az + 0.07, el + 0.035, w * 0.6, w * 0.3, cloud, 6); blob(az - 0.08, el + 0.015, w * 0.55, w * 0.26, cloud, 6);
    }
  } else {
    const star = new THREE.Color(0xfff6d0), moon = new THREE.Color(0xfff2c8);
    for (let i = 0; i < 170; i++) { const s = 0.6 + hash3(i, 7, 0, 6) * 0.8; blob(hash3(i, 5, 0, 4) * Math.PI * 2, 0.05 + hash3(i, 6, 0, 5) * 1.3, s, s, star, 4); }
    blob(Math.PI - 0.42, 0.36, 17, 17, moon, 9);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}
