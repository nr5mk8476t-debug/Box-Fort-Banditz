// (RB31.3) THE BATTERED BIT OF BOX your bandit holds up: its front, its back and its loose bit of tape, drawn once each to the size they'll be on the screen
// (so a pixel of the picture is a pixel of the window), then put on the board's leaves (held.ts). The words, the paper and the buttons are the page's own (box.css):
// nothing here is ever read.
import { LOOK } from "../ui/looks.js";
// (RB31.4: the concepts are printed on a quieter board: thinner lines, the brief's cardboard, lower tabs)
const Q = !!LOOK;
export const INK = Q ? "#292720" : "#1b1420", CARD = Q ? "#c59a66" : "#dba362", CARD2 = Q ? "#b98a57" : "#c98d4b", FLUTE = Q ? "#5f4327" : "#6a4020";
export interface Shape { /** the whole picture: tabs, board and the tag at the bottom (px on screen) */ x: number; y: number; w: number; h: number; /** the board itself, inside it */ top: number; bh: number; tag: number; /** its cut corners, its rim */ cut: number; rim: number }

/** where the board stands in a window of this size: the same sum for the picture, the page on it and the gloves */
export function shapeOf(vw: number, vh: number): Shape {
  const w = Math.round(Math.min(vw * 0.775, vh * 1.38)), bh = Math.round(Math.min(vh * 0.815, w * 0.74)), tabs = Math.round(bh * (Q ? 0.092 : 0.132)), tag = Math.round(bh * 0.066), h = tabs + bh + tag;
  return { x: Math.round((vw - w) / 2), y: Math.max(2, Math.round((vh - h) / 2)), w, h, top: tabs, bh, tag, cut: Math.round(w * 0.034), rim: Math.max(16, Math.round(w * 0.0245)) };
}
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const sheet = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext("2d")!] as const; };
type C = CanvasRenderingContext2D;
/** the outline of the board, `d` px inside its edge */
function outline(c: C, s: Shape, d: number) {
  const k = s.cut * (1 - d / (s.cut * 5)), l = d, r = s.w - d, t = s.top + d, b = s.top + s.bh - d;
  c.beginPath(); c.moveTo(l + k, t); c.lineTo(r - k, t); c.lineTo(r, t + k); c.lineTo(r, b - k); c.lineTo(r - k, b); c.lineTo(l + k, b); c.lineTo(l, b - k); c.lineTo(l, t + k); c.closePath();
}
export const TABS_AT = Q ? ([[0.05, 0.275], [0.283, 0.508], [0.516, 0.741]] as const) : ([[0.05, 0.365], [0.352, 0.655], [0.642, 0.95]] as const);
/** a tab's outline: a trapezium with round shoulders, its foot in the board (also the page's: box.ts) */
export function tabPath(w: number, h: number): string { if (Q) return `M0 ${h} L7 9 Q8 1 16 1 L${w - 16} 1 Q${w - 8} 1 ${w - 7} 9 L${w} ${h} Z`; const s = h * 0.42, r = h * 0.2; return `M0 ${h} L${s - r * 0.45} ${r * 1.1} Q${s} 0 ${s + r} 0 L${w - s - r} 0 Q${w - s} 0 ${w - s + r * 0.45} ${r * 1.1} L${w} ${h} Z`; }

function grain(c: C, w: number, h: number, y: number) {
  // the box's flutes show through as faint upright bands; a few scuffs and creases
  for (let x = 0; x < w; x += 9) { c.fillStyle = `rgba(110,64,20,${0.035 + rnd() * 0.035})`; c.fillRect(x, y, 3.5, h); }
  for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(${rnd() < 0.5 ? "255,226,170" : "96,54,18"},${0.12 + rnd() * 0.16})`; c.lineWidth = 1 + rnd() * 1.6; const a = rnd() * w, b = y + rnd() * h, l = 10 + rnd() * 46; c.beginPath(); c.moveTo(a, b); c.lineTo(a + l * (rnd() - 0.3), b + l * (rnd() - 0.5) * 0.5); c.stroke(); }
}
/** the cut edge: a dark gap with the corrugation running along it */
function flutes(c: C, s: Shape, d: number, band: number) {
  outline(c, s, d); c.fillStyle = FLUTE; c.fill();
  c.save(); outline(c, s, d); c.clip(); c.strokeStyle = "#dca866"; c.lineWidth = Math.max(1.5, band * 0.24); c.lineJoin = "round";
  const run = (x0: number, y0: number, x1: number, y1: number) => { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(l / (band * 1.15))), ux = (x1 - x0) / l, uy = (y1 - y0) / l; c.beginPath(); for (let i = 0; i <= n; i++) { const o = i % 2 ? band * 0.86 : band * 0.14, a = (i / n) * l; c.lineTo(x0 + ux * a - uy * o, y0 + uy * a + ux * o); } c.stroke(); };
  const l = d, r = s.w - d, t = s.top + d, b = s.top + s.bh - d, k = s.cut; run(r, t + k, r, b - k); run(r - k, b, l + k, b); run(l, b - k, l, t + k); run(l, t + k, l + k, t); run(r - k, t, r, t + k); run(r, b - k, r - k, b); run(l + k, b, l, b - k);
  c.restore();
}
/** a torn strip of tape: `duct` = woven grey, else cream masking tape */
export function tape(c: C, x: number, y: number, w: number, h: number, turn: number, duct = true) {
  c.save(); c.translate(x, y); c.rotate(turn); c.beginPath(); const n = 5; c.moveTo(-w / 2, -h / 2); c.lineTo(w / 2, -h / 2);
  for (let i = 1; i <= n; i++) c.lineTo(w / 2 + (i % 2 ? -h * 0.1 : h * 0.06), -h / 2 + (h * i) / n); c.lineTo(-w / 2, h / 2); for (let i = n - 1; i >= 0; i--) c.lineTo(-w / 2 + (i % 2 ? h * 0.1 : -h * 0.06), -h / 2 + (h * i) / n); c.closePath();
  c.fillStyle = duct ? (Q ? "#9a9b9c" : "#a7a9b2") : Q ? "#e6d8b6" : "#efe0b4"; c.fill(); c.save(); c.clip();
  if (duct) { c.fillStyle = "rgba(255,255,255,.34)"; c.fillRect(-w / 2, -h * 0.36, w, h * 0.17); c.strokeStyle = "rgba(60,62,74,.2)"; c.lineWidth = 1; for (let a = -w / 2; a < w / 2; a += 4) { c.beginPath(); c.moveTo(a, -h / 2); c.lineTo(a, h / 2); c.stroke(); } for (let a = -h / 2; a < h / 2; a += 4) { c.beginPath(); c.moveTo(-w / 2, a); c.lineTo(w / 2, a); c.stroke(); } c.fillStyle = "rgba(40,42,54,.22)"; c.fillRect(-w / 2, h * 0.28, w, h * 0.3); }
  else { c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-w / 2, -h * 0.4, w, h * 0.2); c.fillStyle = "rgba(140,100,40,.14)"; for (let a = -w / 2; a < w / 2; a += 7) c.fillRect(a, -h / 2, 2, h); }
  c.restore(); if (Q) { c.strokeStyle = "rgba(41,39,32,.55)"; c.lineWidth = 1; } else { c.strokeStyle = INK; c.lineWidth = Math.max(1.6, h * 0.085); } c.lineJoin = "round"; c.stroke(); c.restore();
}

/** THE FRONT. `tabs`: three dividers along the top (the folder), one wide one (a till), or none (the map) */
export function front(s: Shape, dpr: number, tabs: 3 | 1 | 0, paper?: (c: C) => void): HTMLCanvasElement {
  seed = 7; const [cv, c] = sheet(s.w * dpr, s.h * dpr); c.scale(dpr, dpr); const line = Q ? Math.max(1.8, s.w * 0.0021) : Math.max(3, s.w * 0.0046), band = s.rim * 0.42;
  const tab = (a: number, b: number) => { const w = (b - a) * s.w, h = s.top + line * 2; c.save(); c.translate(a * s.w, line); const p = new Path2D(tabPath(w, h)); c.fillStyle = CARD2; c.fill(p); c.strokeStyle = INK; c.lineWidth = line; c.stroke(p); c.restore(); };
  if (tabs === 3) for (const [a, b] of TABS_AT) tab(a, b); else if (tabs === 1) tab(0.05, 0.95);
  if (tabs !== 0) { const w = s.w * 0.25, h = s.tag + s.rim * 1.2, x = (s.w - w) / 2, y = s.top + s.bh - s.rim * 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w * 0.985, y + h * 0.4); c.lineTo(x + w * 0.9, y + h - line); c.lineTo(x + w * 0.1, y + h - line); c.lineTo(x + w * 0.015, y + h * 0.4); c.closePath(); c.fillStyle = CARD; c.fill(); c.strokeStyle = INK; c.lineWidth = line; c.lineJoin = "round"; c.stroke(); }
  c.lineJoin = "round"; outline(c, s, line / 2); c.fillStyle = INK; c.fill(); flutes(c, s, line, band);
  outline(c, s, line + band); c.fillStyle = CARD; c.fill(); c.save(); c.clip(); const g = c.createLinearGradient(0, s.top, s.w * 0.4, s.top + s.bh); g.addColorStop(0, "rgba(255,221,160,.35)"); g.addColorStop(1, "rgba(120,66,20,.16)"); c.fillStyle = g; c.fillRect(0, s.top, s.w, s.bh); grain(c, s.w, s.bh, s.top); c.restore();
  outline(c, s, line + band); c.strokeStyle = "#3b2312"; c.lineWidth = Math.max(1.4, line * 0.45); c.stroke();
  if (tabs) { // (the foot of the tag is in front of the rim)
    const w = s.w * 0.235, x = (s.w - w) / 2, y = s.top + s.bh - line - band - 2; c.fillStyle = CARD; c.fillRect(x, y, w, line + band + s.tag * 0.25); }
  // the spine: a crease down the middle, and the same split mended three times
  if (tabs) { const m = s.w / 2; c.strokeStyle = "rgba(70,36,10,.5)"; c.lineWidth = 2; c.beginPath(); c.moveTo(m, s.top + line + band); c.lineTo(m, s.top + s.bh - line - band); c.stroke(); }
  else for (const m of [s.w / 3, (s.w * 2) / 3]) { c.strokeStyle = "rgba(70,36,10,.5)"; c.lineWidth = 2; c.beginPath(); c.moveTo(m, s.top + line + band); c.lineTo(m, s.top + s.bh - line - band); c.stroke(); }
  paper?.(c);
  const r = s.rim, B = s.top + s.bh;
  if (tabs) { tape(c, s.w * 0.5, s.top + r * 0.62, r * 3.6, r * 1.02, 0.03); tape(c, s.w * 0.508, s.top + r * 0.8, r * 3.0, r * 0.8, -0.1); tape(c, s.w * 0.495, s.top + r * 0.5, r * 2.3, r * 0.7, 0.16);
    tape(c, r * 0.9, B - s.cut * 1.25, r * 2.6, r * 0.95, -Math.PI / 4 - 0.1); tape(c, s.w - r * 0.75, s.top + s.bh * 0.36, r * 2.2, r * 0.9, Math.PI / 2 + 0.12); tape(c, s.w * 0.27, B - r * 0.55, r * 3.2, r * 0.8, -0.03, false); }
  else { for (const [k, y, t] of [[1, s.top + r * 0.6, 0.04], [2, s.top + r * 0.6, -0.06], [1, B - r * 0.6, -0.05], [2, B - r * 0.62, 0.07]]) tape(c, (s.w * k) / 3, y, r * 3, r * 0.95, t); tape(c, r, s.top + s.bh * 0.3, r * 2, r * 0.8, Math.PI / 2 - 0.1, false); tape(c, s.w - r, s.top + s.bh * 0.62, r * 2, r * 0.8, Math.PI / 2 + 0.13, false); }
  return cv;
}
/** THE BACK: an old delivery box, the right way up for somebody else. Small: it's only ever seen moving */
export function back(s: Shape, map: boolean): HTMLCanvasElement {
  seed = 23; const k = Math.min(1, 700 / s.w), [cv, c] = sheet(s.w * k, s.h * k); c.scale(k, k); const line = Math.max(4, s.w * 0.0055);
  outline(c, s, line / 2); c.fillStyle = INK; c.fill(); flutes(c, s, line, s.rim * 0.3); outline(c, s, line + s.rim * 0.3); c.fillStyle = CARD2; c.fill(); c.save(); c.clip(); grain(c, s.w, s.bh, s.top); c.restore();
  const say = (t: string, x: number, y: number, size: number, turn: number) => { c.save(); c.translate(x, y); c.rotate(turn); c.font = `400 ${size}px Bungee, Impact, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "rgba(60,28,10,.72)"; c.fillText(t, 0, 0); c.restore(); };
  const arrow = (x: number, y: number, z: number) => { c.save(); c.translate(x, y); c.rotate(Math.PI); c.fillStyle = "rgba(60,28,10,.72)"; c.beginPath(); c.moveTo(0, -z); c.lineTo(z * 0.7, -z * 0.1); c.lineTo(z * 0.28, -z * 0.1); c.lineTo(z * 0.28, z * 0.8); c.lineTo(-z * 0.28, z * 0.8); c.lineTo(-z * 0.28, -z * 0.1); c.lineTo(-z * 0.7, -z * 0.1); c.closePath(); c.fill(); c.restore(); };
  const n = map ? 3 : 2; for (let i = 0; i < n; i++) { const x = (s.w * (i + 0.5)) / n, y = s.top + s.bh * 0.5; say(i % 2 ? "FRAGILE-ISH" : "THIS WAY UP", x, y + s.bh * 0.12, s.w * (map ? 0.036 : 0.05), Math.PI + 0.03); arrow(x - s.w * 0.07, y - s.bh * 0.1, s.w * 0.045); arrow(x + s.w * 0.07, y - s.bh * 0.1, s.w * 0.045); }
  tape(c, s.w * 0.24, s.top + s.bh * 0.2, s.w * 0.2, s.rim * 1.6, -0.3); tape(c, s.w * 0.75, s.top + s.bh * 0.82, s.w * 0.17, s.rim * 1.5, 0.2); tape(c, s.w * 0.5, s.top + s.bh * 0.5, s.rim * 1.8, s.bh * 0.5, 0.02);
  return cv;
}
/** the flap of silver tape that won't stick */
export function flap(s: Shape, dpr: number): HTMLCanvasElement { const w = s.rim * 2.5, h = s.rim * 1.15, [cv, c] = sheet(w * dpr, h * dpr); c.scale(dpr, dpr); tape(c, w / 2, h / 2, w * 0.92, h * 0.82, 0); return cv; }
