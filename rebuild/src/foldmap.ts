// (RB31.3) THE FOLDING MAP: Trashington, drawn by your bandit on cream paper and taped to three bits of a delivery box (the board itself: render/held.ts). The streets,
// buildings, squares, shops and names all come from the city's own plan. What it knows it shows; it never shows loot, or where anybody else is, and it never draws
// a route: a pin gets a bearing and a distance. The paper is painted ONCE; what moves (you, the pin) is drawn over a copy of it, only while the map is up.
import { LIST } from "./sim/economy.js";
import { MAT_LABEL, iconUrl } from "./ui/icons.js";
import { classAt, RING } from "./sim/city.js";
import { PLAYER_COLORS } from "../../shared/src/constants.js";
import { MERCHANTS, padOf, SQUARE, SQ, SQ_ROAD, LAWNS, octagon } from "./sim/square.js";
import { CITY_PLAN, PLACED, YARD } from "./sim/scene.js";
import { toWorld } from "./sim/shops.js";
import type { Shape } from "./render/boardart.js";
import { icon } from "./ui/icons.js";
import pinArt from "./art/pin.webp"; import towerArt from "./art/clock-tower.webp"; import fortArt from "./art/fort.webp"; import pencilArt from "./art/pencil.webp";
import "./foldmap.css";

export type Tier = "low" | "mid" | "high";
export interface Site { x: number; z: number; name: string; kind: "shop" | "police" | "landmark" | "square" | "fort" | "merchant"; open: boolean; /** (RB33.1) a shop: how grand it is, and the two materials its goods have most of; a merchant: what they do, and which one */ tier?: Tier; made?: string[]; does?: string; who?: string }
/** a shop's two commonest materials, from everything it could ever stock (never what is in it today, or where) */
function madeOf(id: string): string[] { const n: Record<string, number> = {}; for (const g of LIST) if (g.shop === id) for (const [m, k] of Object.entries(g.parts)) n[m] = (n[m] ?? 0) + (k ?? 0); return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([m]) => m); }
const TIER: Record<Tier, [string, string]> = { low: ["Low-end", "#93c069"], mid: ["Mid-range", "#74acd6"], high: ["High-end", "#b58be8"] }, DOES: Record<string, string> = { sell: "Buys your loot", scrap: "Turns loot into materials", build: "Builds your fort, fits its security", gear: "Bags, boots and wheels" };
/** (RB35.1, Blake: "subtle colours to help players identify different areas... gentle paper shading") each class of district: the ground, three shades of building, and the pencil over it. The pencil is there so it can
 *  be told without the colour: plain, slanting lines, crossed lines */
const WASH: Record<Tier, { ground: string; built: string[]; hatch: number }> = { low: { ground: "#cfcf9c", built: ["#b3ba82", "#a9b078", "#bcc48d"], hatch: 0 }, mid: { ground: "#c3cdc8", built: ["#9fb6bf", "#95adb8", "#abbfc6"], hatch: 1 }, high: { ground: "#cfbfcf", built: ["#b7a1c0", "#ae97b8", "#c0acc8"], hatch: 2 } };
export interface Pin { x: number; z: number; name: string }
export interface MapNow { x: number; z: number; yaw: number; slot: number; /** PENNY has gone home till the bell */ pennyShut?: boolean; pin: Pin | null; goal: { x: number; z: number; title: string } | null; /** (RB35.1) the wanted thing: which shop, or roughly where it was seen (`r` metres out) */ hot?: { x: number; z: number; r: number; name: string } | null; /** (RB42) something going on: where, and what to write on it */ also?: { x: number; z: number; r: number; name: string } | null }
const INK = "#1b1420", PAPER = "#f8ecc9", EDGE = "#6f4828", ROAD = "#fffdf3", GRASS = "#9ccc62", HALF = 175, HEAD = '"Lilita One", Impact, sans-serif', TEXT = 'Nunito, "Trebuchet MS", sans-serif', PX = 4;
const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
/** which way, and how far */
export const bearing = (dx: number, dz: number): string => `${Math.round(Math.hypot(dx, dz))} m ${COMPASS[Math.round(((Math.atan2(dx, dz) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8]}`;

/** every place worth a name, from the plan */
export function sitesOf(): Site[] {
  const plan = CITY_PLAN; if (!plan) return []; const out: Site[] = PLACED.map((s) => { const [x, z] = toWorld(s, s.plan.W / 2, s.plan.D / 2); return { x, z, name: s.plan.name, kind: s.plan.civic ? "police" as const : "shop" as const, open: true, ...(s.plan.civic ? {} : { tier: s.plan.tier as Tier, made: madeOf(s.plan.id) }) }; });
  if (YARD.drop) out.push({ x: YARD.drop.x, z: YARD.drop.z, name: "FELL OFF A LORRY", kind: "shop", open: true, tier: "low", made: madeOf("rivet") });
  if (SQUARE) for (const m of MERCHANTS) { const p = padOf(m); out.push({ x: p.x, z: p.z, name: m.name, kind: "merchant", open: true, does: DOES[m.id], who: m.id }); }
  for (const p of plan.plots) if (p.kind === "landmark") out.push({ x: p.cx, z: p.cz, name: p.name, kind: "landmark", open: false });
  if (SQUARE) out.push({ x: 0, z: 0, name: "CENTRAL SQUARE", kind: "square", open: true });
  return out;
}
/** the streets on their paper, once: north up, PX pixels a metre */
let baked: HTMLCanvasElement | null = null;
function bake(): HTMLCanvasElement {
  if (baked) return baked; const plan = CITY_PLAN!, cv = document.createElement("canvas"), n = HALF * 2 * PX; cv.width = cv.height = n; const c = cv.getContext("2d")!; c.fillStyle = PAPER; c.fillRect(0, 0, n, n); c.setTransform(PX, 0, 0, -PX, n / 2, n / 2); c.lineJoin = c.lineCap = "round";
  let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, shape = (p: readonly (readonly [number, number])[]) => { c.beginPath(); for (const [x, z] of p) c.lineTo(x, z); c.closePath(); };
  // the ground between the streets, then its buildings, a little different in tone, each with a pencilled edge
  for (const [t, r] of [["high", HALF], ["mid", RING[1]], ["low", RING[0]]] as [Tier, number][]) { c.fillStyle = WASH[t].ground; c.fillRect(-r, -r, r * 2, r * 2); }
  for (const lot of plan.plots) { const built = lot.kind !== "park" as string; shape(lot.poly); c.fillStyle = lot.kind === "shop" ? "#f0a860" : lot.kind === "landmark" ? "#e8c04e" : built ? WASH[classAt(lot.cx, lot.cz)].built[Math.floor(rnd() * 3)] : GRASS; c.fill(); c.strokeStyle = EDGE; c.lineWidth = lot.kind === "shop" || lot.kind === "landmark" ? 0.9 : 0.45; c.stroke(); }
  // (faint pencil over each district's ring: one way for the middle one, both ways for the outer)
  for (const [t, r, inner] of [["high", HALF, RING[1]], ["mid", RING[1], RING[0]]] as [Tier, number, number][]) { c.save(); c.beginPath(); c.rect(-r, -r, r * 2, r * 2); c.rect(-inner, -inner, inner * 2, inner * 2); c.clip("evenodd"); c.beginPath(); for (let x = -r * 3; x < r; x += 5.5) { c.moveTo(x, -r); c.lineTo(x + r * 2, r); if (WASH[t].hatch > 1) { c.moveTo(x, r); c.lineTo(x + r * 2, -r); } } c.strokeStyle = "rgba(70,40,60,.13)"; c.lineWidth = 0.45; c.stroke(); c.restore(); }
  for (const edge of [true, false]) for (const w of plan.roads) { c.strokeStyle = edge ? EDGE : ROAD; c.lineWidth = w.w + (edge ? 1.5 : 0); c.beginPath(); c.moveTo(w.ax, w.az); c.lineTo(w.bx, w.bz); c.stroke(); }
  if (SQUARE) {
    const box = (x0: number, x1: number, z0: number, z1: number, col: string, ink = 0) => { c.fillStyle = col; c.fillRect(x0, z0, x1 - x0, z1 - z0); if (ink) { c.strokeStyle = EDGE; c.lineWidth = ink; c.strokeRect(x0, z0, x1 - x0, z1 - z0); } };
    box(-SQ_ROAD[0], SQ_ROAD[0], -SQ_ROAD[1], SQ_ROAD[1], ROAD, 0.8); box(-SQ.park[0], SQ.park[0], -SQ.park[1], SQ.park[1], "#f3b877", 0.7);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const a = x > 0 ? SQ.gap : -SQ.gap - SQ.plotW, b = z > 0 ? SQ.band : -SQ.band - SQ.plotD; box(a, a + SQ.plotW, b, b + SQ.plotD, GRASS, 0.7); }
    for (const [a, b, d, e] of LAWNS) box(a, b, d, e, GRASS); shape(octagon(0.4)); c.fillStyle = "#2f7a4e"; c.fill(); c.strokeStyle = INK; c.lineWidth = 0.7; c.stroke();
  }
  // the streets' names, small, along them
  c.setTransform(1, 0, 0, 1, 0, 0); c.font = `900 ${3.5 * PX}px ${TEXT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#8a5b33";
  for (const w of plan.roads) { if (!w.name) continue; const len = Math.hypot(w.bx - w.ax, w.bz - w.az), long = Math.abs(w.bx - w.ax) < Math.abs(w.bz - w.az), wide = c.measureText(w.name.toUpperCase()).width / PX; if (len < wide + 8) continue; // (clear of every crossing: a name never runs into the one it crosses)
    const cross = plan.roads.filter((o) => (Math.abs(o.bx - o.ax) < Math.abs(o.bz - o.az)) !== long).map((o) => (long ? (o.az - w.az) / (w.bz - w.az) : (o.ax - w.ax) / (w.bx - w.ax))), room = (wide / 2 + 6) / len, fits = (k: number) => k > room && k < 1 - room && cross.every((q) => Math.abs(q - k) > room), spots: number[] = [];
    for (const want of len > 200 ? [0.2, 0.8] : [0.5]) { let best = -1; for (let k = 0.04; k < 0.97; k += 0.02) if (fits(k) && (best < 0 || Math.abs(k - want) < Math.abs(best - want))) best = k; if (best >= 0 && !spots.includes(best)) spots.push(best); }
    for (const k of spots) { c.save(); c.translate(n / 2 + (w.ax + (w.bx - w.ax) * k) * PX, n / 2 - (w.az + (w.bz - w.az) * k) * PX); if (long) c.rotate(-Math.PI / 2); c.fillText(w.name.toUpperCase(), 0, 0); c.restore(); } }
  baked = cv; return cv;
}
const art = (src: string) => { const i = new Image(); i.src = src; return i; }, A = { pin: art(pinArt), tower: art(towerArt), fort: art(fortArt), sell: art(iconUrl("sell")), scrap: art(iconUrl("scrap")), build: art(iconUrl("build")), gear: art(iconUrl("backpack")), police: art(iconUrl("police")) };

/** the lettering and the drawings are here: the paper can be painted */
export const artReady = Promise.all([document.fonts?.load('20px "Lilita One"'), document.fonts?.load('900 20px Nunito'), document.fonts?.load('20px Bungee'), ...Object.values(A).map((i) => i.decode())]).catch(() => {});

export interface View { x: number; z: number; k: number }
/** where the map's own window is on the board, and the notes beside it (px from the board picture's corner) */
export function panes(s: Shape) { const r = Math.round(s.rim * 1.45), W = s.w - r * 2, H = s.bh - r * 2; return { x: r, y: s.top + r, w: W, h: H, mapW: Math.round(W * 0.7) }; }
/** (RB37) an owner's mark on their colour: a crown, a diamond, a clover, a bolt (sim/fortyard.ts `EMBLEMS`, the same as over their gate) */
export function emblemOn(c: CanvasRenderingContext2D, slot: number, x: number, y: number, r: number) {
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = PLAYER_COLORS[slot % 4]; c.fill(); c.strokeStyle = INK; c.lineWidth = r * 0.24; c.stroke(); c.fillStyle = slot % 4 === 3 ? INK : "#fff3d6"; const p = (l: number[]) => { c.beginPath(); for (let i = 0; i < l.length; i += 2) c.lineTo(x + l[i] * r, y + l[i + 1] * r); c.closePath(); c.fill(); }, o = (a: number, b: number, q: number) => { c.beginPath(); c.arc(x + a * r, y + b * r, q * r, 0, 7); c.fill(); };
  switch (slot % 4) { case 0: p([-0.58, 0.42, -0.62, -0.36, -0.28, 0, 0, -0.52, 0.28, 0, 0.62, -0.36, 0.58, 0.42]); break; case 1: p([0, -0.62, 0.5, 0, 0, 0.62, -0.5, 0]); break; case 2: o(-0.3, 0.02, 0.3); o(0.3, 0.02, 0.3); o(0, -0.36, 0.3); p([-0.1, 0, 0.1, 0, 0.18, 0.62, -0.18, 0.62]); break; default: p([0.16, -0.66, -0.44, 0.1, -0.04, 0.1, -0.16, 0.66, 0.46, -0.14, 0.04, -0.14]); }
}
/** the paper and everything on it that stays put. `live`: what moves, if this is the real thing and not the picture on the folding board */
export function paint(c: CanvasRenderingContext2D, w: number, h: number, v: View, sites: readonly Site[], live: MapNow | null, over = -1) {
  const k = (h / (HALF * 2)) * v.k, X = (x: number) => w / 2 + (x - v.x) * k, Y = (z: number) => h / 2 - (z - v.z) * k, plan = CITY_PLAN!;
  c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.imageSmoothingQuality = "high"; c.drawImage(bake(), X(-HALF), Y(HALF), HALF * 2 * k, HALF * 2 * k); c.strokeStyle = EDGE; c.lineWidth = 2; c.strokeRect(X(-HALF), Y(HALF), HALF * 2 * k, HALF * 2 * k);
  const u = Math.max(0.72, h / 620), tag = (t: string, x: number, y: number, size: number, col: string, back = "", font = HEAD) => { c.font = `400 ${size}px ${font}`; c.textAlign = "center"; c.textBaseline = "middle"; if (back) { const tw = c.measureText(t).width + size * 0.7; c.fillStyle = back; c.strokeStyle = INK; c.lineWidth = Math.max(1.5, size * 0.13); c.beginPath(); c.roundRect(x - tw / 2, y - size * 0.68, tw, size * 1.36, size * 0.3); c.fill(); c.stroke(); } else { c.strokeStyle = PAPER; c.lineWidth = size * 0.26; c.lineJoin = "round"; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y + size * 0.05); };
  for (const d of plan.districts) { const x = X(d.sx * 74), y = Y(d.sz * 160); if (x > 0 && x < w && y > 0 && y < h) { c.globalAlpha = 0.86; tag(d.name, x, y, 19 * u, "#8a3b22"); c.globalAlpha = 1; } }
  if (live) { const f = YARD.forts[live.slot]; if (f) { c.beginPath(); c.arc(X(f.x), Y(f.z), 27 * u * Math.min(1.5, Math.sqrt(v.k)), 0, 7); c.globalAlpha = 0.5; c.fillStyle = PLAYER_COLORS[live.slot % 4]; c.fill(); c.globalAlpha = 1; c.lineWidth = 3 * u; c.strokeStyle = INK; c.stroke(); } }
  for (const [i, f] of YARD.forts.entries()) { const mine = live ? i === live.slot : false, z = (mine ? 38 : 25) * u * Math.min(1.5, Math.sqrt(v.k)), a = A.fort; if (a.complete && a.width) { c.globalAlpha = mine || !live ? 1 : 0.72; c.drawImage(a, X(f.x) - z / 2, Y(f.z) - z / 2, z, z * (a.height / a.width)); c.globalAlpha = 1; } 
    { const r = 8.2 * u * Math.min(1.5, Math.sqrt(v.k)); emblemOn(c, i, X(f.x) + z * 0.4, Y(f.z) - z * 0.36, r); } // (RB37: whose it is, by colour AND by their mark)
    if (mine) tag("HOME", X(f.x), Y(f.z) + z * 0.72, 14 * u, INK, PLAYER_COLORS[i % 4]); }
  { const a = A.tower, z = 46 * u * Math.min(1.7, Math.sqrt(v.k)); if (SQUARE && a.complete && a.width) c.drawImage(a, X(0) - (z * a.width) / a.height / 2, Y(0) - z * 0.72, (z * a.width) / a.height, z); }
  const close = v.k > 1.7;
  sites.forEach((p, i) => { const x = X(p.x), y = Y(p.z); if (p.kind === "merchant" && !close && i !== over && !(live?.pin && live.pin.x === p.x && live.pin.z === p.z)) return; if (p.kind === "square" || p.kind === "fort" || x < -20 || y < -20 || x > w + 20 || y > h + 20) return; const big = i === over ? 1.18 : 1, r = 11.5 * u * big;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = p.kind === "police" ? "#2f6fd0" : p.kind === "landmark" ? "#ffcf3a" : p.kind === "merchant" ? "#57b06a" : TIER[p.tier ?? "low"][1]; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4 * u; c.stroke(); c.font = `400 ${13 * u * big}px ${HEAD}`; c.textAlign = "center"; c.textBaseline = "middle"; const pic = p.kind === "merchant" ? A[p.who as "sell"] : p.kind === "police" ? A.police : null; if (pic?.complete && pic.width) { c.beginPath(); c.arc(x, y, r * 1.25, 0, 7); c.fillStyle = "#fff8e2"; c.fill(); c.stroke(); const z = r * 1.9; c.drawImage(pic, x - z / 2, y - z / 2, z, z); } else { c.fillStyle = INK; c.fillText(String(i + 1), x, y + u); }
    if (i === over || (v.k > 1.7 && (p.kind !== "merchant" || v.k > 3.2 || (live?.pin?.x === p.x && live.pin.z === p.z)))) tag(p.name, x, y + 22 * u, 13 * u, INK, "#fff8e2"); });
  if (!live) return;
  if (live.also) { const x = X(live.also.x), y = Y(live.also.z), r = Math.max(live.also.r * k, 17 * u); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = "rgba(255,106,46,.3)"; c.fill(); c.setLineDash([7 * u, 5 * u]); c.lineWidth = 2.6 * u; c.strokeStyle = "#c8351f"; c.stroke(); c.setLineDash([]); tag(live.also.name, x, y - r - 9 * u, 12 * u, "#ffe89a", INK); }
  if (live.hot) { const x = X(live.hot.x), y = Y(live.hot.z), r = Math.max(live.hot.r * k, 17 * u); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = "rgba(255,206,46,.3)"; c.fill(); c.setLineDash([7 * u, 5 * u]); c.lineWidth = 2.6 * u; c.strokeStyle = "#b9780a"; c.stroke(); c.setLineDash([]); tag("WANTED", x, y - r - 9 * u, 12 * u, "#ffe89a", INK); }
  // the way the guide is sending you: a pencilled star, plainly not your own pin
  if (live.goal && !(live.hot && live.hot.x === live.goal.x && live.hot.z === live.goal.z)) { const x = Math.max(12, Math.min(w - 12, X(live.goal.x))), y = Math.max(12, Math.min(h - 12, Y(live.goal.z))), r = 13 * u; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y - r * 1.7 + Math.sin(a) * q); } c.closePath(); c.fillStyle = "#ffd62e"; c.fill(); c.lineWidth = 2.4 * u; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); }
  if (live.pin) { const x = X(live.pin.x), y = Y(live.pin.z), r = 17 * u; c.strokeStyle = "#d3271c"; c.lineCap = "round"; for (const [o, t, l] of [[0, 0.3, 2.8], [1.6, 0.9, 1.6]]) { c.lineWidth = l * u; c.beginPath(); for (let a = 0; a <= 6.7; a += 0.3) c.lineTo(x + Math.cos(a + t) * (r + o + Math.sin(a * 3) * 1.3), y + Math.sin(a + t) * (r * 0.86 + o + Math.cos(a * 2) * 1.2)); c.stroke(); } const p = A.pin; if (p.complete && p.width) { const z = 34 * u; c.drawImage(p, x - (z * p.width) / p.height / 2, y - z, (z * p.width) / p.height, z); } }
  // YOU: over everything, in a pale ring, the point the way you face
  { const x = X(live.x), y = Y(live.z); c.beginPath(); c.arc(x, y, 19 * u, 0, 7); c.fillStyle = "rgba(255,253,243,.62)"; c.fill(); c.strokeStyle = "#0f7fc0"; c.lineWidth = 2.2 * u; c.stroke(); }
  c.save(); c.translate(X(live.x), Y(live.z)); c.rotate(live.yaw); const z = 16.5 * u; c.beginPath(); c.moveTo(0, -z); c.lineTo(z * 0.72, z * 0.76); c.lineTo(0, z * 0.4); c.lineTo(-z * 0.72, z * 0.76); c.closePath(); c.lineJoin = "round"; c.lineWidth = 5.5 * u; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2; c.fillStyle = "#35c2ff"; c.fill(); c.restore();
}
/** the notes down the side: the same on the folding board and on the page */
export const HOME_VIEW: View = { x: 0, z: 0, k: 1 };
/** the paper as it is on the board while it folds: no moving things, no buttons */
export function boardPaper(c: CanvasRenderingContext2D, s: Shape) {
  const p = panes(s), sites = sitesOf(); c.save(); c.translate(p.x, p.y); c.beginPath(); c.roundRect(0, 0, p.w, p.h, 6); c.fillStyle = PAPER; c.fill(); c.strokeStyle = "#5a3a1e"; c.lineWidth = 2; c.stroke(); c.save(); c.beginPath(); c.rect(1, 1, p.mapW, p.h - 2); c.clip(); paint(c, p.mapW, p.h, HOME_VIEW, sites, null); c.restore();
  const m = p.mapW + (p.w - p.mapW) / 2, u = p.h / 620; c.translate(m, 34 * u); c.rotate(-0.035); c.font = `400 ${31 * u}px ${HEAD}`; c.textAlign = "center"; c.fillStyle = INK; c.fillText("TRASHINGTON", 0, 8 * u); c.restore(); creases(c, s, p);
}
/** two folds in the paper */
export function creases(c: CanvasRenderingContext2D, s: Shape, p: ReturnType<typeof panes>) { for (const k of [1, 2]) { const x = (s.w * k) / 3, g = c.createLinearGradient(x - 9, 0, x + 9, 0); g.addColorStop(0, "rgba(120,80,40,0)"); g.addColorStop(0.48, "rgba(120,80,40,.2)"); g.addColorStop(0.5, "rgba(80,46,18,.5)"); g.addColorStop(0.52, "rgba(255,255,255,.32)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(x - 9, p.y, 18, p.h); } }

export interface Desk { close(): void; pin(p: Pin | null): void; /** go after the wanted thing (again: stop) */ after(): void; sound(what: "pencil" | "rub" | "tap"): void }
export function createMap(desk: Desk) {
  const el = document.createElement("section"); el.id = "fold-map"; el.hidden = true; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Map of Trashington");
  el.innerHTML = `<canvas class="paper" tabindex="0" aria-label="The map. Click a place to pin it. The wheel zooms, drag to move it."></canvas><div class="notes"><h2>TRASHINGTON</h2><ol></ol><div class="far"></div><div class="keys"></div></div><canvas class="folds" aria-hidden="true"></canvas><div class="key" aria-hidden="true">${(Object.keys(TIER) as Tier[]).map((t) => `<span><i class="${t}"></i>${TIER[t][0]}</span>`).join("")}</div><div class="tools"><button type="button" data-m="in" aria-label="Zoom in">+</button><button type="button" data-m="out" aria-label="Zoom out">−</button><button type="button" data-m="me" aria-label="Re-centre the map on you">RE-<br>CENTRE</button></div><svg class="north" viewBox="0 0 60 84" aria-label="North is up"><path d="M31 6 C28 26 30 46 30 74 M31 5 L20 24 M31 5 L43 23" fill="none" stroke="#1b1420" stroke-width="5" stroke-linecap="round"/><text x="30" y="84" text-anchor="middle" font-size="24" font-family="Lilita One" fill="#b3271c">N</text></svg><button type="button" class="shut" data-m="exit"><kbd>M</kbd> FOLD IT UP</button>`;
  document.body.append(el);
  const cv = el.querySelector<HTMLCanvasElement>(".paper")!, folds = el.querySelector<HTMLCanvasElement>(".folds")!, list = el.querySelector("ol")!, far = el.querySelector<HTMLElement>(".far")!, sites = sitesOf();
  let on = false, s: Shape | null = null, view: View = { ...HOME_VIEW }, now: MapNow | null = null, over = -1, last = "", drag: { x: number; y: number; vx: number; vz: number; far: boolean } | null = null, dpr = 1, size = [1, 1], drawn = 0, lastFar = "";
  /** the directory, in the order somebody new would want it: home, the four at the clock tower, the shops (with how grand), the police, and what isn't open yet */
  const row = (p: Site, i: number) => `<li><button type="button" data-site="${i}" class="${p.kind} ${p.tier ?? ""}"><i>${p.kind === "square" ? icon("clock") : p.kind === "merchant" ? icon(p.who === "gear" ? "backpack" : p.who!) : p.kind === "police" ? icon("police") : i + 1}</i><span>${p.name}</span>${p.kind === "merchant" ? `<em data-who="${p.who}">Open</em>` : p.tier ? `<em>${TIER[p.tier][0]}</em>` : ""}</button></li>`, part = (t: string, ks: Site["kind"][]) => { const l = sites.map((p, i) => [p, i] as const).filter(([p]) => ks.includes(p.kind)); return l.length ? `<li class="part">${t}</li>` + l.map(([p, i]) => row(p, i)).join("") : ""; };
  list.innerHTML = `<li><button type="button" data-home="1" class="home"><i>${icon("home")}</i><span>YOUR FORT</span></button></li>` + part("The clock tower", ["merchant"]) + part("Shops", ["shop", "police"]) + part("Not open yet", ["landmark"]);
  const scale = () => (size[1] / (HALF * 2)) * view.k, clamp = () => { view.k = Math.max(1, Math.min(4, view.k)); const k = scale(), mx = Math.max(0, HALF - size[0] / 2 / k + 14), mz = Math.max(0, HALF - size[1] / 2 / k); view.x = Math.max(-mx, Math.min(mx, view.x)); view.z = Math.max(-mz, Math.min(mz, view.z)); };
  /** the window's pixels to the city's metres. The canvas's own box is asked, so any interface size, zoom or screen gives the same answer */
  const world = (px: number, py: number): [number, number] => { const r = cv.getBoundingClientRect(), k = scale(); return [view.x + ((px - r.left) * (size[0] / r.width) - size[0] / 2) / k, view.z - ((py - r.top) * (size[1] / r.height) - size[1] / 2) / k]; };
  const nearest = (x: number, z: number): number => { let b = -1, bd = 17 / scale(); sites.forEach((p, i) => { if (p.kind === "merchant" && view.k <= 1.7) return; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = i; } }); return b; };
  const zoom = (f: number, px?: number, py?: number) => { const a = px === undefined ? null : world(px, py!); view.k *= f; clamp(); if (a) { const b = world(px!, py!); view.x += a[0] - b[0]; view.z += a[1] - b[1]; } clamp(); last = ""; };
  function drop(x: number, z: number, i: number) {
    const p = now?.pin; if (p && Math.hypot(p.x - x, p.z - z) < 20 / scale()) { desk.pin(null); desk.sound("rub"); return; }
    if (Math.abs(x) > HALF || Math.abs(z) > HALF) return; const site = sites[i], home = YARD.forts.findIndex((f) => Math.hypot(f.x - x, f.z - z) < 14 / scale() + 3);
    desk.pin(site ? { x: site.x, z: site.z, name: site.name } : home >= 0 && home === now?.slot ? { x: YARD.forts[home].x, z: YARD.forts[home].z, name: "HOME" } : { x, z, name: "YOUR PIN" }); desk.sound("pencil");
  }
  cv.addEventListener("pointerdown", (e) => { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, vx: view.x, vz: view.z, far: false }; try { cv.setPointerCapture(e.pointerId); } catch { /* (a pretend pointer) */ } });
  cv.addEventListener("pointermove", (e) => {
    if (drag) { const r = cv.getBoundingClientRect(), k = scale() * (r.width / size[0]), dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 5) drag.far = true; if (drag.far) { view.x = drag.vx - dx / k; view.z = drag.vz + dy / k; clamp(); last = ""; } }
    const [x, z] = world(e.clientX, e.clientY), i = nearest(x, z); if (i !== over) { over = i; last = ""; } cv.style.cursor = drag?.far ? "grabbing" : i >= 0 ? "pointer" : "crosshair";
  });
  cv.addEventListener("pointerup", (e) => { const d = drag; drag = null; if (!on || !d || d.far || e.button !== 0) return; const [x, z] = world(e.clientX, e.clientY); drop(x, z, nearest(x, z)); });
  cv.addEventListener("pointercancel", () => { drag = null; }); cv.addEventListener("pointerleave", () => { if (!drag && over >= 0) { over = -1; last = ""; } });
  cv.addEventListener("wheel", (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.22 : 1 / 1.22, e.clientX, e.clientY); }, { passive: false });
  const recentre = () => { if (now) { view.x = now.x; view.z = now.z; view.k = Math.max(view.k, 1.9); clamp(); last = ""; } };
  el.onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("button"); if (!b || !on) return; const m = b.dataset.m, i = b.dataset.site;
    if (m === "exit") desk.close(); else if (m === "in") zoom(1.4); else if (m === "out") zoom(1 / 1.4); else if (m === "me") recentre(); else if (m === "clear") { desk.pin(null); desk.sound("rub"); } else if (m === "after") { desk.after(); desk.sound("pencil"); }
    if (b.dataset.home && now) { const f = YARD.forts[now.slot]; if (f) drop(f.x, f.z, -1); return; }
    if (i !== undefined) { const p = sites[Number(i)]; drop(p.x, p.z, Number(i)); } if (m && m !== "exit" && m !== "clear" && m !== "after") desk.sound("tap"); };
  list.addEventListener("pointerover", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-site]"); const i = b ? Number(b.dataset.site) : -1; if (i !== over) { over = i; last = ""; } }); list.addEventListener("pointerleave", () => { over = -1; last = ""; });
  return {
    get open() { return on; }, el, sites,
    show(shape: Shape) { on = true; el.hidden = false; el.style.opacity = "0"; view = { ...HOME_VIEW }; over = -1; lastFar = ""; this.fit(shape); },
    /** laid on the board of this shape */
    fit(shape: Shape) { s = shape; last = ""; const p = panes(s), P = (x: HTMLElement, a: number, b: number, w: number, h: number) => { x.style.left = a + "px"; x.style.top = b + "px"; x.style.width = w + "px"; x.style.height = h + "px"; }; P(el, s.x, s.y, s.w, s.h); el.style.setProperty("--u", (p.h / 620).toFixed(3) + "px"); dpr = Math.min(2, devicePixelRatio || 1); size = [p.mapW, p.h];
      P(cv, p.x, p.y, p.mapW, p.h); cv.width = Math.round(p.mapW * dpr); cv.height = Math.round(p.h * dpr); P(folds, 0, 0, s.w, s.h); folds.width = Math.round(s.w); folds.height = Math.round(s.h); creases(folds.getContext("2d")!, s, p); P(el.querySelector<HTMLElement>(".notes")!, p.x + p.mapW, p.y, p.w - p.mapW, p.h); },
    hide() { if (!on) return; on = false; drag = null; now = null; },
    /** out of the way (the board has gone) */
    gone() { if (!on && !el.hidden) { el.hidden = true; } },
    key(e: KeyboardEvent) { const step = 40 / scale(), w = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[e.code]; if (w) { view.x += w[0] * step; view.z += w[1] * step; clamp(); last = ""; e.preventDefault(); } else if (e.code === "Equal" || e.code === "NumpadAdd") zoom(1.3); else if (e.code === "Minus" || e.code === "NumpadSubtract") zoom(1 / 1.3); },
    /** draw it, if anything on it has moved */
    update(n: MapNow) {
      if (!on || !s) return; now = n; const key = [n.x.toFixed(1), n.z.toFixed(1), n.yaw.toFixed(2), n.slot, !!n.pennyShut, n.pin?.x, n.pin?.z, n.goal?.x, n.goal?.z, n.goal?.title, n.hot?.x, n.hot?.z, n.also?.x, n.also?.z, view.x.toFixed(2), view.z.toFixed(2), view.k.toFixed(3), over].join(); if (key === last) return; last = key; drawn++;
      const c = cv.getContext("2d")!; c.setTransform(dpr, 0, 0, dpr, 0, 0); paint(c, size[0], size[1], view, sites, n, over);
      const p = n.pin, at0 = p ? sites.find((q) => q.x === p.x && q.z === p.z) : undefined, line = (q: Site) => q.kind === "shop" ? `${TIER[q.tier!][0]} business` : q.kind === "merchant" ? (q.who === "sell" && n.pennyShut ? "Closed until morning" : q.does!) : q.kind === "landmark" ? "Not open yet" : q.kind === "police" ? "Best avoided" : "The middle of everything";
      // what you picked: what it is, how far, what its goods are mostly made of. Never what is on its shelves
      const html = (p ? `<div class="pinned ${at0?.who === "sell" && n.pennyShut ? "off" : ""}"><img src="${pinArt}" alt=""><span><b>${p.name}</b>${at0 ? `${line(at0)}<br>` : ""}${bearing(p.x - n.x, p.z - n.z)} of you${at0?.made?.length ? `<br>Mostly ${at0.made.map((m) => MAT_LABEL[m].toLowerCase()).join(" and ")}` : ""}</span><button type="button" data-m="clear">CLEAR</button></div>` : `<p class="hint"><img src="${pencilArt}" alt=""><span>Click a place to go there. Click anywhere to pin it.</span></p>`) + (n.goal ? `<p class="quest"><i>★</i><span><b>${n.goal.title}</b>${bearing(n.goal.x - n.x, n.goal.z - n.z)}</span></p>` : "") + (n.hot && !(n.goal && n.goal.x === n.hot.x && n.goal.z === n.hot.z) ? `<p class="quest"><i>★</i><span><b>Wanted: ${n.hot.name}</b><button type="button" data-m="after">GO AFTER IT</button></span></p>` : "");
      { const em = list.querySelector<HTMLElement>('[data-who="sell"]'), t = n.pennyShut ? "Shut" : "Open"; if (em && em.textContent !== t) { em.textContent = t; em.classList.toggle("shut", !!n.pennyShut); } }
      if (html !== lastFar) { lastFar = html; far.innerHTML = html; const at = n.pin ? sites.findIndex((q) => q.x === n.pin!.x && q.z === n.pin!.z) : -1; for (const b of list.querySelectorAll<HTMLElement>("[data-site]")) b.classList.toggle("on", Number(b.dataset.site) === at); }
    },
    /** for tests: where a place on the map is in the window; what the view is; how often it has been drawn */
    look: () => ({ view: { ...view }, drawn, over, size, open: on }), where: (x: number, z: number) => { const r = cv.getBoundingClientRect(), k = scale(); return [r.left + (size[0] / 2 + (x - view.x) * k) * (r.width / size[0]), r.top + (size[1] / 2 - (z - view.z) * k) * (r.height / size[1])]; }, at: world,
  };
}
