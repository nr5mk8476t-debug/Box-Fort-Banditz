// RB29: THE ARCHITECT'S SHEET. Every painted piece of a Trashington building on ONE picture: windows with their stone and shadows, shopfronts, doors,
// friezes, ironwork you can see through, old adverts and council notices. A window drawn here is 2 triangles; the same thing as boxes was about 30.
// The picture's alpha is a code, not a fade: 0 = nothing there (you see the wall, or straight through a railing), about 0.6 = LAMPLIGHT (glows after dark), 1 = paint.
import * as THREE from "three";
export type Rect = [number, number, number, number];
const W = 2048, H = 2560, INK = "#1c1520";
export interface ArchArt { texture: THREE.CanvasTexture; at: Record<string, Rect> }
/** the stonework of each class of street: [trim, its shaded side, its light edge, the window's own timber] */
const TRIM = { low: ["#9c8062", "#6d5644", "#b99a78", "#4a3a34"], mid: ["#c9a878", "#94764f", "#e6cb9c", "#1f4a42"], high: ["#d9bd8a", "#a58450", "#f3dfb2", "#123a30"] } as const;
type Cls = keyof typeof TRIM;
export function archArt(): ArchArt {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d")!, at: Record<string, Rect> = {};
  const FONT = 'Bungee, Impact, "Arial Black", sans-serif', SERIF = '900 1px Georgia, "Times New Roman", serif', HAND = '"Patrick Hand", "Comic Sans MS", sans-serif';
  const box = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const inked = (x: number, y: number, w: number, h: number, c: string, l = 6) => { box(x, y, w, h, INK); box(x + l, y + l, w - l * 2, h - l * 2, c); };
  const poly = (p: number[], c: string, l = 0) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = c; g.fill(); if (l) { g.lineWidth = l; g.lineJoin = "round"; g.strokeStyle = INK; g.stroke(); } };
  const line = (p: number[], c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const oval = (x: number, y: number, a: number, b: number, c: string, l = 0) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); if (l) { g.lineWidth = l; g.strokeStyle = INK; g.stroke(); } };
  const text = (s: string, x: number, y: number, size: number, c: string, wide = 9999, font = FONT, edge = 0) => { g.font = font === SERIF ? SERIF.replace("1px", size + "px") : `${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText(s).width, k = Math.min(1, wide / w); g.save(); g.translate(x, y); g.scale(k, 1); if (edge) { g.lineJoin = "round"; g.lineWidth = edge; g.strokeStyle = INK; g.strokeText(s, 0, 0); } g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); };
  // ---- a packer: the free oblongs left on the sheet; each picture takes the corner of the tightest one, and what is left over is cut in two
  let free: [number, number, number, number][] = [[0, 0, W, H]];
  const spot = (name: string, w: number, h: number, draw: () => void) => {
    let k = -1, best = Infinity; free.forEach((f, i) => { if (f[2] >= w && f[3] >= h) { const q = Math.min(f[2] - w, f[3] - h) + f[1] * 0.01; if (q < best) { best = q; k = i; } } });
    if (k < 0) { console.warn("the architect's sheet is full at", name); return; }
    const [x, y, fw, fh] = free[k]; free.splice(k, 1); if (fw - w > fh - h) free.push([x + w, y, fw - w, fh], [x, y + h, w, fh - h]); else free.push([x, y + h, fw, fh - h], [x + w, y, fw - w, h]); free = free.filter((f) => f[2] > 60 && f[3] > 60);
    at[name] = [(x + 1) / W, (y + 1) / H, (x + w - 1) / W, (y + h - 1) / H]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(); g.restore();
  };
  /** make a rectangle (or any path) of what has been painted glow at night: its alpha drops to the lamp's */
  const glowing = (path: () => void) => { g.save(); g.globalCompositeOperation = "destination-out"; g.globalAlpha = 0.4; g.fillStyle = "#000"; g.beginPath(); path(); g.fill(); g.restore(); };
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // ------------------------------------------------------------------------------------------------ WINDOWS: 256 x 384 for 1.9 x 2.85 m
  type Head = "flat" | "arch" | "round" | "ped";
  const glass = (lit: boolean, path: () => void, kind: number) => {
    g.save(); g.beginPath(); path(); g.clip(); const v = g.createLinearGradient(0, 60, 0, 330);
    if (lit) { v.addColorStop(0, "#ffce6b"); v.addColorStop(1, "#f29b3c"); } else { v.addColorStop(0, "#31506a"); v.addColorStop(0.55, "#22384e"); v.addColorStop(1, "#1a2a3d"); }
    g.fillStyle = v; g.fillRect(0, 0, 256, 384);
    if (kind === 0) { for (const s of [-1, 1]) poly([128 + s * 76, 40, 128 + s * 24, 40, 128 + s * 40, 150, 128 + s * 62, 250, 128 + s * 76, 330], lit ? "#c2562f" : "#5a3142"); } // curtains
    else if (kind === 1) { box(40, 40, 176, 105, lit ? "#e8c27a" : "#7b7260"); for (let y = 58; y < 145; y += 17) line([44, y, 212, y], lit ? "#b98a48" : "#575040", 3); } // a blind half down
    else if (kind === 2) { if (lit) { oval(140, 235, 24, 26, "#6b3a1c"); poly([104, 330, 112, 268, 168, 268, 178, 330], "#6b3a1c"); } else { poly([84, 330, 78, 300, 100, 296, 110, 262, 126, 262, 126, 300, 150, 330], "#101a28"); line([78, 300, 60, 270], "#101a28", 7); } } // somebody (or the cat)
    else if (kind === 3) { box(92, 288, 70, 42, lit ? "#a4502c" : "#6a3a30"); for (let k = 0; k < 5; k++) oval(100 + k * 14, 274 - (k % 2) * 12, 15, 17, lit ? "#4f7a34" : "#2f5a3a"); }
    if (!lit) { g.globalAlpha = 0.3; poly([60, 330, 150, 60, 184, 60, 94, 330], "#b8d8ea"); poly([112, 330, 202, 60, 212, 60, 122, 330], "#b8d8ea"); g.globalAlpha = 1; }
    g.restore();
  };
  const win = (name: string, cls: Cls, head: Head, lit: boolean, kind: number, o: { box?: boolean; bars?: boolean; broke?: boolean; paint?: string } = {}) => spot(name + (lit ? "+" : ""), 256, 384, () => {
    const [st, dk, lt, wood0] = TRIM[cls], wood = o.paint ?? wood0, L = 46, R = 210, top = head === "flat" ? 62 : head === "ped" ? 84 : 96, bot = 326;
    const opening = (m: number) => () => { if (head === "arch") { g.moveTo(L - m, bot + m); g.lineTo(L - m, top - m * 0.6); g.quadraticCurveTo(128, top - 48 - m, R + m, top - m * 0.6); g.lineTo(R + m, bot + m); } else if (head === "round") { g.moveTo(L - m, bot + m); g.lineTo(L - m, 120); g.arc(128, 120, 82 + m, Math.PI, 0); g.lineTo(R + m, bot + m); } else g.rect(L - m, top - m, R - L + m * 2, bot - top + m * 2); g.closePath(); };
    const fill = (m: number, c: string) => { g.beginPath(); opening(m)(); g.fillStyle = c; g.fill(); };
    // the stone round it, with an ink line outside, a lit edge on the left and top, a shaded one on the right
    if (cls === "low") { fill(12, INK); fill(6, dk); } else { fill(cls === "high" ? 34 : 26, INK); fill(cls === "high" ? 28 : 20, st); g.save(); g.beginPath(); opening(cls === "high" ? 28 : 20)(); g.clip(); box(R + 2, 0, 60, 384, dk); box(0, 0, L - (cls === "high" ? 18 : 12), 384, lt); if (cls === "high") for (let y = 120, k = 0; y < bot; y += 34, k++) { line([L - 28, y, L, y], dk, 3); line([R, y, R + 28, y], INK, 3); } g.restore(); fill(7, INK); }
    if (head === "flat") { inked(L - 30, 20, R - L + 60, 40, st); box(L - 24, 26, R - L + 48, 8, lt); if (cls !== "low") poly([112, 14, 144, 14, 138, 64, 118, 64], lt, 5); else { line([L + 30, 30, L + 44, 54], dk, 3); line([L + 44, 40, L + 60, 40], dk, 3); } }
    if (head === "arch") { g.save(); g.beginPath(); g.moveTo(L - 26, top); g.quadraticCurveTo(128, top - 74, R + 26, top); g.lineTo(R, top + 4); g.quadraticCurveTo(128, top - 40, L, top + 4); g.closePath(); g.fillStyle = cls === "mid" ? "#a8482f" : st; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.clip(); for (let k = -5; k <= 5; k++) line([128 + k * 17, top - 70, 128 + k * 14, top + 10], "#5e2418", 4); g.restore(); poly([110, 34, 146, 34, 139, 78, 117, 78], st, 6); }
    if (head === "round") { for (let k = 1; k < 8; k++) { const a = Math.PI + (k * Math.PI) / 8; line([128 + Math.cos(a) * 86, 120 + Math.sin(a) * 86, 128 + Math.cos(a) * 108, 120 + Math.sin(a) * 108], dk, 4); } poly([106, 2, 150, 2, 142, 48, 114, 48], lt, 6); }
    if (head === "ped") { poly([L - 40, 62, 128, 6, R + 40, 62], st, 6); poly([L - 6, 54, 128, 22, R + 6, 54], dk); oval(128, 44, 10, 8, "#d9a542", 3); inked(L - 40, 58, R - L + 80, 20, lt, 4); }
    glass(lit, opening(0), kind);
    if (lit) glowing(opening(0));
    // the sash: its timber, a dark line each side, the shadow the head throws
    g.save(); g.beginPath(); opening(0)(); g.clip(); g.globalAlpha = lit ? 0.18 : 0.4; box(L, 0, R - L, top + 26, INK); g.globalAlpha = 1; const bar = (a: number[], w: number) => { line(a, INK, w + 7); line(a, wood, w); };
    if (o.broke) { poly([L, bot, L, 200, 96, 236, 150, 190, R, 230, R, bot], "#0f1520"); line([L, 200, 96, 236, 150, 190, R, 230], "#9fc0d0", 4); for (const [y, a] of [[250, -0.12], [292, 0.07]]) { g.save(); g.translate(128, y); g.rotate(a); inked(-100, -17, 200, 34, "#8a6242", 4); g.restore(); } }
    else { bar([L, 198, R, 198], 12); bar([128, 0, 128, bot], 7); if (cls === "high") { bar([L, 112, R, 112], 5); } }
    g.restore(); g.beginPath(); opening(-4)(); g.lineWidth = 9; g.strokeStyle = wood; g.stroke(); g.beginPath(); opening(0)(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    if (o.bars) for (let x = L + 16; x < R; x += 22) line([x, top + 4, x, bot - 4], INK, 6);
    // the sill, its brackets, and the grime under it
    inked(L - 34, bot, R - L + 68, 26, st); box(L - 28, bot + 5, R - L + 56, 7, lt); if (cls !== "low") for (const x of [L - 14, R - 8]) poly([x, bot + 24, x + 22, bot + 24, x + 16, bot + 46, x + 6, bot + 46], dk, 4); else { g.globalAlpha = 1; for (const x of [70, 150, 188]) poly([x, bot + 24, x + 9, bot + 24, x + 5, bot + 34 + (x % 20)], "#3a2a26"); }
    if (o.box) { inked(L - 14, bot - 26, R - L + 28, 34, cls === "high" ? "#123a30" : "#8a4f2c"); for (let k = 0; k < 9; k++) { oval(L + k * 20, bot - 34 - (k % 2) * 8, 15, 14, k % 3 ? "#4f9a44" : "#3a7a3a", 3); if (k % 2 === 0) oval(L + 6 + k * 20, bot - 44, 7, 7, ["#ff6a5a", "#ffd23a", "#ffffff"][k % 3], 2); } }
  });
  for (const lit of [false, true]) { win("lowA", "low", "flat", lit, 1); win("lowB", "low", "flat", lit, 2); win("midA", "mid", "arch", lit, 0); win("midB", "mid", "flat", lit, 2, { box: true }); }
  for (const lit of [false, true]) { win("midC", "mid", "arch", lit, 1, { paint: "#7a2a26" }); win("highA", "high", "round", lit, 0); win("highB", "high", "ped", lit, 0); win("lowC", "low", "flat", lit, 3, { broke: !lit, bars: lit }); }

  // ------------------------------------------------------------------------------------------------ SHOP WINDOWS: 512 x 384 for about 3 x 2.2 m
  const shopWin = (name: string, frame: string, lt: string, back: [string, string], goods: () => void) => spot(name, 512, 336, () => {
    box(0, 0, 512, 336, INK); box(8, 8, 496, 320, frame); box(8, 8, 496, 8, lt); box(22, 66, 468, 250, INK); const v = g.createLinearGradient(0, 70, 0, 310); v.addColorStop(0, back[0]); v.addColorStop(1, back[1]); g.fillStyle = v; g.fillRect(28, 72, 456, 238);
    // small panes along the top
    for (let k = 0; k < 6; k++) { box(22 + k * 78.5, 20, 74, 42, INK); box(27 + k * 78.5, 25, 64, 32, k % 2 ? "#e0a94c" : "#cf8f3c"); }
    g.save(); g.beginPath(); g.rect(28, 72, 456, 238); g.clip(); goods(); g.globalAlpha = 0.17; poly([60, 310, 190, 72, 250, 72, 120, 310], "#ffffff"); poly([300, 310, 430, 72, 452, 72, 322, 310], "#ffffff"); g.globalAlpha = 1; g.restore();
    glowing(() => { g.rect(28, 72, 456, 238); for (let k = 0; k < 6; k++) g.rect(27 + k * 78.5, 25, 64, 32); }); box(252, 66, 8, 250, INK); box(254, 72, 4, 240, frame);
  });
  const shelf = (y: number, c = "#6a3f22") => { box(28, y, 456, 9, INK); box(28, y + 2, 456, 5, c); };
  shopWin("shopJunk", "#3f5a4a", "#6a8a74", ["#c98f45", "#8a5528"], () => { for (const y of [166, 240]) shelf(y); for (let k = 0; k < 10; k++) { const x = 34 + k * 45, c = ["#b8402c", "#2f6f9a", "#d9a542", "#4f7a34", "#7a3f7a"][k % 5]; inked(x, 126 - (k % 3) * 9, 36, 40 + (k % 3) * 9, c, 4); inked(x + 3, 196, 32, 44, ["#d98a3a", "#5a8a8a", "#a0402f"][k % 3], 4); oval(x + 18, 284, 18, 22, ["#7a4a8a", "#c8a23a", "#3f7a5a"][k % 3], 4); } g.save(); g.translate(256, 112); g.rotate(-0.07); inked(-150, -28, 300, 56, "#e0412c"); text("CLOSING DOWN", 0, -8, 30, "#ffe27a", 270); text("(SINCE 1987)", 0, 15, 17, "#fff", 270); g.restore(); });
  shopWin("shopFood", "#7a2a26", "#b0503c", ["#f3b65c", "#c8752f"], () => { shelf(188); shelf(262); for (let k = 0; k < 8; k++) { oval(62 + k * 56, 172, 25, 16, "#c9853c", 4); line([48 + k * 56, 166, 74 + k * 56, 172], "#8a4f1c", 3); poly([40 + k * 56, 262, 48 + k * 56, 226, 76 + k * 56, 226, 84 + k * 56, 262], ["#f0c8a0", "#a8402f", "#f2e0b0"][k % 3], 4); oval(62 + k * 56, 222, 9, 9, "#c8261e", 3); } for (let k = 0; k < 6; k++) { line([70 + k * 76, 72, 70 + k * 76, 92], INK, 4); poly([58 + k * 76, 92, 82 + k * 76, 92, 78 + k * 76, 148, 62 + k * 76, 148], "#9a3a2a", 4); } });
  shopWin("shopPosh", "#103d32", "#d9a542", ["#5a2438", "#2f1220"], () => { for (const s of [-1, 1]) poly([256 + s * 230, 72, 256 + s * 120, 72, 256 + s * 200, 170, 256 + s * 216, 310, 256 + s * 230, 310], "#8a2436", 4); for (const [x, h] of [[128, 60], [256, 90], [384, 60]]) { inked(x - 40, 310 - h, 80, h, "#e6d2a6", 5); oval(x, 298 - h, 34, 9, "#8a2436", 4); } oval(256, 184, 26, 28, "#ffe06a", 5); poly([232, 162, 256, 128, 280, 162], "#fff2b0", 5); poly([104, 236, 112, 206, 144, 206, 152, 236], "#c9a227", 5); line([114, 206, 128, 186, 142, 206], INK, 5); oval(384, 214, 24, 24, "#d9a542", 5); oval(384, 214, 13, 13, "#f7ebc9", 3); for (let k = 0; k < 7; k++) oval(90 + k * 56, 96 + Math.sin(k * 0.9) * 8, 5, 5, "#ffe9a8"); });
  spot("shutter", 512, 336, () => { box(0, 0, 512, 336, INK); for (let y = 8; y < 328; y += 20) { box(8, y, 496, 18, "#6a727c"); box(8, y, 496, 5, "#8d97a3"); box(8, y + 14, 496, 4, "#454c56"); } g.save(); g.translate(256, 180); g.rotate(-0.09); text("BANDITZ", 0, 0, 92, "#ff5a8a", 440, FONT, 18); g.restore(); text("back in 5 mins", 380, 292, 30, "#f3e6c8", 200, HAND); });

  // ------------------------------------------------------------------------------------------------ DOORS: 256 x 448 for 1.55 x 2.7 m
  const door = (name: string, cls: Cls, c: string, lt: string, no: string, extra: () => void) => spot(name, 256, 448, () => {
    const [st, dk, l2] = TRIM[cls]; inked(4, 4, 248, 444, st, 6); box(10, 10, 12, 432, l2); box(230, 10, 16, 438, dk); box(34, 34, 188, 414, INK); // stone, then the dark of the doorway
    inked(44, 44, 168, 82, "#ffc65a", 6); for (let k = 1; k < 5; k++) line([128, 122, 128 + Math.cos(Math.PI + (k * Math.PI) / 5) * 100, 122 + Math.sin(Math.PI + (k * Math.PI) / 5) * 100], INK, 5); glowing(() => g.rect(50, 50, 156, 70));
    inked(44, 132, 168, 316, c, 5); box(50, 137, 156, 6, lt); for (const s of [0, 1]) for (const [y, h] of [[156, 128], [300, 118]]) { inked(60 + s * 74, y, 62, h, dkOf(c), 4); box(66 + s * 74, y + 6, 50, 5, lt); } line([128, 134, 128, 446], INK, 5); oval(140, 292, 8, 8, "#e8bd4a", 3); oval(116, 292, 8, 8, "#e8bd4a", 3);
    inked(100, 12, 56, 26, "#d9a542", 4); text(no, 128, 26, 20, INK, 46); extra();
  });
  const dkOf = (c: string) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.72).toString(16).padStart(2, "0")).join("");
  door("doorLow", "low", "#5e3b2a", "#8a5c40", "13", () => { g.save(); g.translate(92, 210); g.rotate(-0.1); inked(-34, -40, 68, 80, "#f2e2b0", 3); text("BELL", 0, -16, 20, INK, 60, HAND); text("BROKEN.", 0, 4, 20, INK, 60, HAND); text("SHOUT", 0, 24, 20, "#b3271b", 60, HAND); g.restore(); });
  door("doorMid", "mid", "#1f5a50", "#4a8a7c", "27", () => { oval(128, 200, 1, 1, INK); }); door("doorHigh", "high", "#6a1f2a", "#a8404a", "1", () => { for (const x of [84, 172]) { oval(x, 214, 17, 17, "#d9a542", 4); oval(x, 214, 9, 9, dkOf("#6a1f2a"), 3); } });

  // ------------------------------------------------------------------------------------------------ FRIEZES: 512 x 96 for about 3 x 0.56 m: they sit under a cornice and repeat
  const frieze = (name: string, base: string, dk: string, lt: string, unit: (x: number) => void, step: number) => spot(name, 512, 96, () => { box(0, 0, 512, 96, INK); box(0, 5, 512, 86, base); box(0, 5, 512, 6, lt); box(0, 74, 512, 5, dk); for (let x = step / 2; x < 512; x += step) unit(x); });
  frieze("friezeLow", "#6d4a36", "#3f2a20", "#93674a", (x) => { inked(x - 13, 28, 26, 48, "#5a3a2a", 4); }, 64);
  frieze("friezeMid", "#235248", "#12332c", "#4f8a7a", (x) => { poly([x - 17, 8, x + 17, 8, x + 17, 34, x + 4, 72, x - 12, 72, x - 17, 40], "#c9a878", 5); oval(x + 42, 42, 17, 17, "#1a4038", 4); oval(x + 42, 42, 7, 7, "#d9a542"); }, 85.33);
  frieze("friezeRed", "#7a2a26", "#4a1714", "#b0503c", (x) => { poly([x - 17, 8, x + 17, 8, x + 17, 34, x + 4, 72, x - 12, 72, x - 17, 40], "#c9a878", 5); inked(x + 24, 26, 38, 34, "#5e1f1c", 4); }, 85.33);
  frieze("friezeHigh", "#123a30", "#0a241e", "#d9a542", (x) => { poly([x - 19, 8, x + 19, 8, x + 16, 40, x + 6, 76, x - 6, 76, x - 16, 40], "#e2c078", 5); oval(x + 51, 42, 24, 22, "#d9a542", 5); poly([x + 38, 50, x + 38, 32, x + 45, 41, x + 51, 28, x + 57, 41, x + 64, 32, x + 64, 50], "#123a30"); }, 102.4);

  // ------------------------------------------------------------------------------------------------ IRONWORK you can see through: 512 x 160 for about 2.6 x 0.85 m
  const rail = (name: string, c: string, draw: () => void) => spot(name, 512, 160, () => { g.strokeStyle = c; draw(); });
  rail("railLow", "#241d26", () => { for (const y of [10, 146]) line([0, y, 512, y], "#2a222c", 15); for (let x = 14; x < 512; x += 37) line([x, 10, x, 146], "#2a222c", 9); line([0, 78, 512, 78], "#5a3322", 7); });
  rail("railMid", "#1c1520", () => { for (const y of [10, 146]) line([0, y, 512, y], INK, 15); for (let k = 0; k < 8; k++) { const x = 32 + k * 64; line([x - 32, 10, x - 32, 146], INK, 9); g.lineWidth = 8; g.strokeStyle = INK; g.beginPath(); g.arc(x, 58, 19, 0, 7); g.stroke(); g.beginPath(); g.arc(x, 104, 19, 0, 7); g.stroke(); } });
  rail("railHigh", "#103d32", () => { for (const y of [12, 144]) { line([0, y, 512, y], INK, 20); line([0, y, 512, y], "#d9a542", 9); } for (let k = 0; k < 6; k++) { const x = 42 + k * 85; for (const [w, c] of [[17, INK], [8, "#1a6350"]] as const) { line([x - 42, 12, x - 42, 144], c, w); g.lineWidth = w; g.strokeStyle = c; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, 134); g.bezierCurveTo(x + s * 44, 120, x + s * 36, 56, x + s * 12, 60); g.bezierCurveTo(x + s * 2, 64, x + s * 12, 88, x + s * 22, 80); g.stroke(); } } oval(x, 40, 11, 14, "#d9a542", 5); } });
  spot("stair", 512, 384, () => { for (const o of [0, 74]) { line([18, 366 - o, 494, 92 - o], INK, 15); } for (let k = 0; k <= 11; k++) { const x = 26 + k * 42, y = 362 - k * 24.2; line([x - 14, y, x + 26, y], INK, 10); if (k % 2) line([x + 6, y, x + 6, y - 72], INK, 6); } });
  spot("washing", 512, 192, () => { line([0, 14, 130, 26, 256, 30, 390, 26, 512, 14], INK, 6); const hang = (x: number, p: number[], c: string) => poly(p.map((v, i) => (i % 2 ? v + 28 : v + x)), c, 6); hang(60, [-34, 0, 34, 0, 46, 28, 28, 34, 28, 96, -28, 96, -28, 34, -46, 28], "#c8402c"); hang(168, [-30, 0, 30, 0, 34, 120, 6, 120, 0, 46, -6, 120, -34, 120], "#355c93"); hang(270, [-36, 0, 36, 0, 28, 34, 6, 40, 0, 60, -6, 40, -28, 34], "#f0d9a8"); text("!", 270, 46, 20, "#c8402c"); hang(360, [-14, 0, 14, 0, 14, 60, 30, 78, 18, 92, -14, 78], "#5f9a4a"); hang(440, [-34, 0, 34, 0, 34, 88, -34, 88], "#d9a542"); });
  for (const [name, c] of [["Red", "#b8342a"], ["Green", "#1f6a50"], ["Navy", "#2b4a86"], ["Amber", "#d07a26"]] as const) spot("valance" + name, 512, 72, () => { for (let k = 0; k < 10; k++) { const x = k * 51.2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 51.2, 0); g.lineTo(x + 51.2, 34); g.quadraticCurveTo(x + 25.6, 84, x, 34); g.closePath(); g.fillStyle = k % 2 ? "#f3e2b8" : c; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); } });
  // ------------------------------------------------------------------------------------------------ OLD ADVERTS painted on the brick: 512 x 384, worn through in places
  const ghost = (name: string, c: string, draw: () => void) => spot(name, 512, 320, () => { box(6, 6, 500, 308, c); g.lineWidth = 9; g.strokeStyle = "#e6cb9c"; g.strokeRect(24, 24, 464, 272); draw(); g.globalCompositeOperation = "destination-out"; for (let k = 0; k < 120; k++) { const x = rnd() * 512, y = Math.round((rnd() * 320) / 14) * 14, w = 10 + rnd() * 40; g.fillStyle = "#000"; g.fillRect(x, y, w, 7); } for (let k = 0; k < 16; k++) g.fillRect(rnd() * 512, rnd() < 0.5 ? 0 : 296, 20 + rnd() * 60, 26); g.globalCompositeOperation = "source-over"; });
  ghost("adSoap", "#234a5c", () => { text("GRIMSBY'S", 256, 84, 62, "#f0c860", 430, SERIF); text("ELBOW SOAP", 256, 152, 58, "#f3e2b8", 430, SERIF); text("for gentlemen with elbows", 256, 206, 28, "#e6cb9c", 420, SERIF); text("EST. 1904", 256, 256, 30, "#f0c860", 300, SERIF); });
  ghost("adRacc", "#7a2a26", () => { oval(130, 164, 74, 66, "#8b8791", 7); for (const s of [-1, 1]) { poly([130 + s * 64, 124, 130 + s * 58, 84, 130 + s * 26, 108], "#8b8791", 6); oval(130 + s * 28, 154, 26, 19, "#29242e"); oval(130 + s * 26, 154, 9, 9, "#fff"); } oval(130, 188, 12, 9, INK); text("TRASHINGTON", 340, 110, 34, "#f3e2b8", 270); text("RACCOONS", 340, 160, 48, "#ffd23a", 270, FONT, 9); text("LAST WON: 1911", 340, 212, 25, "#f3e2b8", 250); });
  // ------------------------------------------------------------------------------------------------ PLAQUES AND NOTICES: 256 x 160 for about 1 x 0.62 m
  const note = (name: string, c: string, ink: string, lines: [string, number, string?][], brass = false) => spot(name, 256, 160, () => { inked(2, 2, 252, 156, c, 6); if (brass) { g.lineWidth = 3; g.strokeStyle = ink; g.strokeRect(15, 15, 226, 130); for (const x of [22, 234]) for (const y of [22, 138]) oval(x, y, 4, 4, ink); } const tall = lines.reduce((n, l) => n + l[1] * 1.15, 0); let y = 80 - tall / 2; for (const [s, z, k] of lines) { y += z * 0.575; text(s, 128, y, z, k ?? ink, 212, brass ? SERIF : FONT); y += z * 0.575; } });
  note("plaque1904", "#b98a3a", "#3a2410", [["STRUCTURALLY", 27], ["ACCEPTABLE", 27], ["SINCE 1904", 31]], true); note("plaqueDave", "#d9c08a", "#3a2a1a", [["BUILDING", 25], ["INSPECTED BY", 21], ["DODGY DAVE", 32, "#b3271b"]]);
  note("council", "#2b4f7a", "#f3e6c8", [["CITY COUNCIL", 25, "#ffd23a"], ["WE'RE GETTING", 24], ["AROUND TO IT", 24]]); note("noslide", "#c8351f", "#fff3d6", [["NO LOITERING,", 24], ["LOOTING OR", 24], ["BELLY SLIDING", 25, "#ffd23a"]]);
  note("mayors", "#5a6a4a", "#f0e0b4", [["THIS BUILDING HAS", 20], ["SURVIVED", 32], ["THREE MAYORS", 26]], true); note("rent", "#e8c65a", "#2a2018", [["ROOM TO LET", 32], ["NO DUCKS.", 23], ["(WE KNOW WHY)", 20]]); note("vote", "#a83a6a", "#fff3d6", [["VOTE McMONEY", 29, "#ffe27a"], ["HE'S ALREADY", 20], ["SPENT IT", 28]]); note("scaffold", "#f2a42c", "#2a2018", [["REPAIRS BY 1998", 27], ["(DATE MAY BE", 20], ["DECORATIVE)", 20]]);
  // ------------------------------------------------------------------------------------------------ small things
  // graffiti, sprayed straight on the brick (nothing behind it)
  const tag = (name: string, words: string, c: string, lean: number) => spot(name, 448, 118, () => { g.translate(224, 62); g.rotate(lean); text(words, 0, 0, 58, c, 400, FONT, 12); for (const x of [-120, 30, 150]) line([x, 26, x, 40 + rnd() * 12], c, 5); });
  tag("tagDuck", "DUCK 4 MAYOR", "#ffd23a", -0.05); tag("tagArt", "NOT ART", "#ff5a8a", 0.04); tag("tagBins", "BIN DAY IS A LIE", "#6fe0c0", -0.03);
  spot("papers", 128, 224, () => { inked(2, 2, 124, 220, "#1f4f9a", 6); text("DAILY", 64, 32, 26, "#ffd23a", 100); text("SCRAP", 64, 56, 26, "#ffd23a", 100); inked(14, 78, 100, 82, "#efe2c4", 4); text("DUCK", 64, 100, 26, INK, 88); text("DENIES", 64, 124, 22, INK, 88); text("IT ALL", 64, 145, 20, INK, 88); inked(40, 176, 48, 22, "#c9c3b8", 4); });
  const hang = (name: string, c: string, draw: () => void) => spot(name, 224, 224, () => { oval(112, 112, 108, 108, "#c9983f", 7); oval(112, 112, 88, 88, c, 6); draw(); });
  hang("hangBoot", "#5a2f3a", () => { poly([80, 50, 124, 50, 124, 116, 164, 134, 164, 160, 76, 160], "#e0a94c", 6); }); hang("hangFish", "#1f4f5a", () => { oval(104, 112, 48, 28, "#e6d2a6", 6); poly([146, 112, 178, 84, 178, 140], "#e6d2a6", 6); oval(80, 104, 6, 6, INK); }); hang("hangHat", "#1a4a3a", () => { inked(72, 54, 80, 84, "#2a2430", 5); inked(48, 132, 128, 18, "#2a2430", 5); box(77, 108, 70, 14, "#c8351f"); });
  hang("hangTea", "#7a2a26", () => { poly([66, 84, 142, 84, 132, 146, 78, 146], "#f0d9a8", 6); g.lineWidth = 9; g.strokeStyle = INK; g.beginPath(); g.arc(148, 110, 17, -1.3, 1.4); g.stroke(); line([92, 72, 86, 56, 94, 42], "#f0d9a8", 6); line([118, 72, 112, 56, 120, 42], "#f0d9a8", 6); });
  const texture = new THREE.CanvasTexture(cv); texture.colorSpace = THREE.SRGBColorSpace; texture.flipY = false; texture.anisotropy = 4; return { texture, at };
}
