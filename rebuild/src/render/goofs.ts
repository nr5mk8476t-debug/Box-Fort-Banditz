// RB26.2, THE SILLY SKY (Blake: "a really goofy like duck cloud, or just really goofy clouds"; "it would be funny if the
// moon was a silly duck as well, and it's smoking a joint"). Two pictures made once at load:
//   - the CLOUDS: shapes built of fat sausages, stored as how deep inside we are and which way the surface faces, so
//     the sky's own light shades them exactly like every other cloud;
//   - the MOON: a sleepy duck, drawn like the rest of the game (flat colour, thick ink), its smoke added by the sky.
import * as THREE from "three";

/** a sausage: from (x, y) to (x2, y2), `r` fat; and a mark: a dark spot or stroke on the face of the cloud */
type S = [number, number, number, number, number];
const ball = (x: number, y: number, r: number): S => [x, y, x, y, r];
interface Goof { name: string; body: S[]; marks: S[] }
/** drawn in a square from -1 to 1 each way (x right, y up) */
export const GOOFS: Goof[] = [
  { name: "duck", body: [[-0.42, -0.34, 0.3, -0.34, 0.36], [-0.62, -0.14, -0.86, 0.12, 0.13], ball(0.05, -0.12, 0.34), ball(0.38, 0.36, 0.33), [0.66, 0.3, 0.93, 0.27, 0.1], [0.66, 0.24, 0.86, 0.17, 0.08], [0.34, 0.7, 0.24, 0.8, 0.05], [-0.3, -0.2, 0.0, -0.16, 0.22]], marks: [ball(0.47, 0.45, 0.065), [-0.38, -0.22, 0.02, -0.3, 0.022]] },
  { name: "toilet", body: [[-0.52, 0.22, -0.52, 0.66, 0.2], [-0.36, 0.22, -0.36, 0.66, 0.2], [-0.2, 0.02, 0.5, 0.02, 0.17], [-0.1, -0.2, 0.36, -0.16, 0.26], [0.02, -0.5, 0.18, -0.5, 0.24], [-0.16, -0.76, 0.34, -0.76, 0.13], [-0.14, 0.3, 0.02, 0.72, 0.1], [0.02, 0.4, 0.08, 0.72, 0.1]], marks: [[-0.2, 0.0, 0.52, 0.0, 0.022], ball(-0.6, 0.62, 0.045)] },
  { name: "bum", body: [ball(-0.34, -0.08, 0.47), ball(0.34, -0.08, 0.47), [-0.36, 0.3, 0.36, 0.3, 0.25], [-0.44, -0.5, -0.46, -0.78, 0.2], [0.44, -0.5, 0.46, -0.78, 0.2]], marks: [[0.0, 0.2, 0.0, -0.44, 0.026], [-0.03, 0.26, 0.03, 0.26, 0.03]] },
  { name: "muscle", body: [[-0.78, -0.42, 0.1, -0.44, 0.25], ball(-0.2, -0.16, 0.33), [0.3, -0.42, 0.42, 0.3, 0.19], ball(0.24, -0.46, 0.25), ball(0.38, 0.52, 0.25), [0.2, 0.6, 0.22, 0.52, 0.12], [0.24, 0.72, 0.52, 0.72, 0.1]], marks: [[-0.4, -0.02, -0.08, 0.02, 0.018], [0.2, 0.52, 0.4, 0.5, 0.018], [0.22, 0.62, 0.42, 0.62, 0.018]] },
  { name: "moustache", body: [ball(0, 0.02, 0.66), ball(-0.64, 0.02, 0.15), ball(0.64, 0.02, 0.15), [-0.2, 0.66, 0.1, 0.78, 0.09], ball(0.0, 0.02, 0.17)], marks: [ball(-0.25, 0.26, 0.085), ball(0.25, 0.26, 0.085), [-0.38, 0.42, -0.16, 0.46, 0.035], [0.16, 0.46, 0.38, 0.42, 0.035], [-0.04, -0.16, -0.3, -0.24, 0.085], [0.04, -0.16, 0.3, -0.24, 0.085], [-0.3, -0.24, -0.44, -0.12, 0.045], [0.3, -0.24, 0.44, -0.12, 0.045]] },
  { name: "sausage dog", body: [[-0.6, -0.1, 0.46, -0.1, 0.21], [0.5, 0.04, 0.62, 0.24, 0.16], ball(0.64, 0.3, 0.2), [0.74, 0.24, 0.92, 0.2, 0.08], [0.54, 0.34, 0.46, 0.06, 0.09], [-0.6, -0.28, -0.6, -0.48, 0.09], [-0.42, -0.28, -0.42, -0.48, 0.09], [0.3, -0.28, 0.3, -0.48, 0.09], [0.46, -0.28, 0.46, -0.48, 0.09], [-0.74, 0.02, -0.92, 0.26, 0.055]], marks: [ball(0.7, 0.35, 0.036), ball(0.96, 0.22, 0.042)] },
];
export const GOOF_COLS = 3, GOOF_ROWS = 2;

/** r = how far inside (0.5 = the edge), g and b = which way it faces, a = a mark on it */
export function goofTexture(cell = 192): THREE.DataTexture {
  const W = cell * GOOF_COLS, H = cell * GOOF_ROWS, D = new Uint8Array(W * H * 4);
  const near = (s: S, x: number, y: number, o: number[]) => { const dx = s[2] - s[0], dy = s[3] - s[1], l = dx * dx + dy * dy, t = l ? Math.min(1, Math.max(0, ((x - s[0]) * dx + (y - s[1]) * dy) / l)) : 0; o[0] = x - s[0] - dx * t; o[1] = y - s[1] - dy * t; return Math.hypot(o[0], o[1]); };
  const o = [0, 0];
  GOOFS.forEach((shape, n) => {
    // fluff: smaller balls sat all along each fat sausage, so it is a CLOUD of a duck and not a balloon of one
    const g = { ...shape, body: [...shape.body] };
    shape.body.forEach((s, k) => { if (s[4] < 0.15) return; const l = Math.hypot(s[2] - s[0], s[3] - s[1]), round = Math.PI * 2 * s[4] + 2 * l, m = Math.max(6, Math.round(round / (s[4] * 0.95 + 0.09))), dx = l ? (s[2] - s[0]) / l : 1, dy = l ? (s[3] - s[1]) / l : 0;
      for (let i = 0; i < m; i++) { let t = (i / m) * round; const half = Math.PI * s[4], side = t < l ? 0 : t < l + half ? 1 : t < 2 * l + half ? 2 : 3; let x: number, y: number;
        if (side === 0) { x = s[0] + dx * t - dy * s[4]; y = s[1] + dy * t + dx * s[4]; } else if (side === 2) { t -= l + half; x = s[2] - dx * t + dy * s[4]; y = s[3] - dy * t - dx * s[4]; }
        else { const a = (side === 1 ? t - l : t - 2 * l - half) / s[4], c = Math.cos(a), q = Math.sin(a), e = side === 1 ? 1 : -1, bx = side === 1 ? s[2] : s[0], by = side === 1 ? s[3] : s[1]; x = bx + e * (-dy * c + dx * q) * s[4]; y = by + e * (dx * c + dy * q) * s[4]; }
        const w = 0.5 + 0.5 * Math.sin(i * 12.9 + k * 7.7 + n * 3.1), r = s[4] * (0.30 + 0.12 * w) + 0.035; g.body.push(ball(x + (s[0] + (s[2] - s[0]) * 0.5 - x) * 0.06 - (s[4] ? (x - (s[0] + s[2]) / 2) * 0.05 : 0), y + (s[1] + (s[3] - s[1]) * 0.5 - y) * 0.1, r)); } });
    const X = (n % GOOF_COLS) * cell, Y = Math.floor(n / GOOF_COLS) * cell;
    for (let j = 0; j < cell; j++) for (let i = 0; i < cell; i++) {
      const x = ((i + 0.5) / cell) * 2.2 - 1.1, y = ((j + 0.5) / cell) * 2.2 - 1.1; let best = -9, fx = 0, fy = 0, mark = -9;
      for (const s of g.body) { const d = s[4] - near(s, x, y, o); if (d > best) { best = d; fx = o[0] / s[4]; fy = o[1] / s[4]; } }
      for (const s of g.marks) mark = Math.max(mark, s[4] - near(s, x, y, o));
      const at = ((Y + j) * W + X + i) * 4, B = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
      D[at] = B(0.5 + best * 2.5); D[at + 1] = B(fx * 0.5 + 0.5); D[at + 2] = B(fy * 0.5 + 0.5); D[at + 3] = B(0.5 + mark * 12);
    }
  });
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

/** where the glowing end of the moon's smoke is, in its picture's own square (-1 to 1): the sky puffs its smoke from there */
export const EMBER: [number, number] = [0.79, 0.0];
export function moonTexture(size = 512): THREE.CanvasTexture {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; const g = cv.getContext("2d")!, k = size / 512, INK = "#1b1420";
  g.scale(k, k); g.lineJoin = g.lineCap = "round"; g.lineWidth = 11; g.strokeStyle = INK;
  const oval = (x: number, y: number, rx: number, ry: number, fill: string, ink = true, turn = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (ink) g.stroke(); };
  // three daft feathers on top
  for (const [x, y, t] of [[196, 78, -0.55], [228, 60, -0.1], [260, 74, 0.4]]) oval(x, y, 15, 42, "#fbfaf5", true, t);
  // the moon himself, with a paler side and his craters
  oval(228, 262, 174, 174, "#fbfaf5");
  g.save(); g.beginPath(); g.arc(228, 262, 168, 0, Math.PI * 2); g.clip();
  g.fillStyle = "#c5cde0"; g.beginPath(); g.arc(228, 262, 176, 0, Math.PI * 2); g.arc(262, 236, 178, 0, Math.PI * 2, true); g.fill();
  for (const [x, y, r] of [[118, 214, 24], [104, 300, 15], [156, 374, 22], [300, 392, 15], [186, 134, 13], [330, 160, 11]]) { oval(x, y, r, r * 0.86, "#b3bcd2", false); oval(x + 3, y + 4, r * 0.74, r * 0.6, "#dbe1ee", false); }
  g.restore();
  // sleepy eyes: half shut, a little pink, looking nowhere in particular
  for (const x of [186, 292]) {
    oval(x, 214, 43, 47, "#ffffff"); g.save(); g.beginPath(); g.ellipse(x, 214, 38, 42, 0, 0, Math.PI * 2); g.clip();
    g.strokeStyle = "#f08a86"; g.lineWidth = 4; for (const [a, b, c, d] of [[-38, 14, -20, 20], [-34, 28, -16, 27], [38, 16, 20, 21], [33, 30, 16, 28]]) { g.beginPath(); g.moveTo(x + a, 214 + b); g.lineTo(x + c, 214 + d); g.stroke(); }
    oval(x + 5, 231, 15, 17, INK, false); oval(x + 10, 225, 5, 5, "#fff", false);
    g.fillStyle = "#c5cde0"; g.fillRect(x - 60, 150, 120, 64); g.restore();
    g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(x - 42, 215); g.lineTo(x + 42, 212); g.stroke();
  }
  // the smoke: a fat, badly rolled cartoon one, stuck out of the corner of the bill
  g.save(); g.translate(330, 306); g.rotate(-0.36); g.beginPath(); g.moveTo(0, -11); g.lineTo(118, -19); g.lineTo(134, 0); g.lineTo(118, 19); g.lineTo(0, 11); g.closePath(); g.fillStyle = "#fbf4e2"; g.fill(); g.stroke();
  g.lineWidth = 5; for (const x of [34, 66, 92]) { g.beginPath(); g.moveTo(x, -12); g.lineTo(x + 9, 13); g.stroke(); }
  g.beginPath(); g.moveTo(112, -18); g.lineTo(136, -10); g.lineTo(140, 6); g.lineTo(114, 18); g.closePath(); g.fillStyle = "#ff6a2a"; g.fill(); g.lineWidth = 9; g.stroke(); g.restore();
  // the bill: big, orange and pleased with itself
  g.lineWidth = 11; g.beginPath(); g.moveTo(140, 296); g.bezierCurveTo(176, 250, 222, 276, 240, 270); g.bezierCurveTo(262, 274, 310, 250, 348, 292); g.bezierCurveTo(352, 316, 300, 330, 242, 330); g.bezierCurveTo(184, 332, 134, 322, 140, 296); g.closePath(); g.fillStyle = "#ff9a2e"; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(166, 326); g.bezierCurveTo(196, 366, 290, 366, 322, 322); g.bezierCurveTo(290, 334, 200, 336, 166, 326); g.closePath(); g.fillStyle = "#e57a1c"; g.fill(); g.stroke();
  oval(222, 288, 5, 7, INK, false); oval(258, 288, 5, 7, INK, false);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  return t;
}
