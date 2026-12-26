// (RB37) BROCK B. BOXMAN, close up: the newsreader in the corner of a TNN flash, under the clock. Blake: "an overly serious television presenter reporting on incredibly petty crimes... his expressions
// should communicate the ridiculous nature of each event... lightweight". One small drawing, painted a dozen times a second while he's on and never otherwise: a face made of a few moving parts.
export type Mood = "smug" | "shock" | "suspicious" | "panic" | "sad" | "thrilled";
interface Face { /** eyebrows: how high (px), how far they tip in (+ = cross, - = worried); the two of them different by this much */ brow: number; tip: number; odd: number; /** eyelids: 0 shut to 1.5 staring; pupils' size; where they look */ lid: number; pupil: number; look: number; /** mouth at rest: width, how far open, how it curves (+ = up) */ wide: number; open: number; curve: number; /** head: tilt, bob, shake */ tilt: number; bob: number; shake: number; sweat?: boolean; blush?: boolean }
const FACES: Record<Mood, Face> = {
  smug: { brow: 0, tip: 0.1, odd: 9, lid: 0.55, pupil: 1, look: 0.35, wide: 1, open: 0, curve: 5, tilt: -0.05, bob: 1, shake: 0 },
  shock: { brow: -15, tip: -0.12, odd: 0, lid: 1.45, pupil: 0.6, look: 0, wide: 0.6, open: 17, curve: 0, tilt: 0, bob: 0.4, shake: 0 },
  suspicious: { brow: 6, tip: 0.3, odd: -7, lid: 0.42, pupil: 1, look: -0.9, wide: 0.7, open: 0, curve: -2, tilt: 0.09, bob: 0.6, shake: 0 },
  panic: { brow: -11, tip: -0.4, odd: 0, lid: 1.35, pupil: 0.5, look: 0, wide: 1.15, open: 10, curve: -5, tilt: 0, bob: 2.4, shake: 1.6, sweat: true },
  sad: { brow: -2, tip: -0.42, odd: 0, lid: 0.7, pupil: 1.1, look: 0.1, wide: 0.75, open: 0, curve: -8, tilt: 0.06, bob: 0.5, shake: 0 },
  thrilled: { brow: -10, tip: -0.05, odd: 0, lid: 1.2, pupil: 1.25, look: 0, wide: 1.2, open: 9, curve: 9, tilt: -0.03, bob: 3, shake: 0, blush: true },
};
const INK = "#1f1720";
/** where he is in it: a beat of dead-pan, the reaction, then he reads it out; between sentences his mouth shuts. Pure, so a test can hold him to it */
export function pose(mood: Mood, t: number, still = false): { face: Face; mouth: number; blink: number; nod: number } {
  const f = FACES[mood], base = FACES.smug, k = still ? 1 : Math.max(0, Math.min(1, (t - 0.22) / 0.16)), over = still ? 0 : k * Math.max(0, 1 - (t - 0.38) / 0.35) * 0.35, m = k + over, mix = (a: number, b: number) => a + (b - a) * m;
  const face = { ...f, brow: mix(2, f.brow), tip: mix(0.06, f.tip), odd: mix(0, f.odd), lid: mix(0.9, f.lid), pupil: mix(1, f.pupil), look: mix(0, f.look), wide: mix(0.9, f.wide), open: mix(0, f.open), curve: mix(base.curve * 0.2, f.curve), tilt: mix(0, f.tilt) } as Face;
  const reads = !still && t > 0.95 && t < 4.6 && (t % 1.9) < 1.5, beat = Math.floor(t * 8.5), mouth = reads ? [0.2, 1, 0.45, 0.85, 0.1, 0.7, 0.35][(beat * 5 + (beat >> 2)) % 7] : 0, blink = !still && ((t + 0.4) % 2.7) < 0.12 ? 0.06 : 1, nod = still ? 0 : reads ? Math.sin(t * 8.5) * 0.9 : 0;
  return { face, mouth, blink, nod };
}
export class Brock {
  readonly cv: HTMLCanvasElement; private readonly g: CanvasRenderingContext2D; private since = 0; private frame = -1; mood: Mood = "smug"; on = false; /** how often he has been painted (a test watches that he rests) */ paints = 0; still = false;
  constructor() { this.cv = document.createElement("canvas"); this.cv.width = 232; this.cv.height = 208; this.cv.className = "brock"; this.cv.setAttribute("aria-hidden", "true"); this.g = this.cv.getContext("2d")!; }
  start(mood: Mood, now: number) { this.mood = mood; this.since = now; this.frame = -1; this.on = true; }
  stop() { this.on = false; }
  step(now: number) { if (!this.on) return; const t = (now - this.since) / 1000, n = this.still ? 0 : Math.floor(t * 12); if (n === this.frame) return; this.frame = n; this.paint(this.still ? 1 : t); }
  private paint(t: number) {
    this.paints++; const g = this.g, { face: f, mouth, blink, nod } = pose(this.mood, t, this.still), W = 232, H = 208, ln = (w: number) => { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = g.lineCap = "round"; }, path = (p: number[], c: string, w = 6) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = c; g.fill(); if (w) { ln(w); g.stroke(); } };
    // the studio: a blue flat with the city drawn on it, crooked
    g.fillStyle = "#23479e"; g.fillRect(0, 0, W, H); g.fillStyle = "#1b3a86"; for (const [x, w, h] of [[0, 34, 70], [38, 26, 104], [68, 40, 58], [150, 30, 92], [184, 24, 62], [210, 30, 112]]) { g.fillRect(x, 150 - h, w, h + 60); } g.fillStyle = "#f0c64a"; for (const [x, y] of [[46, 62], [54, 80], [158, 74], [166, 96], [218, 54], [222, 78], [10, 96]]) g.fillRect(x, y, 6, 8);
    const shake = f.shake ? Math.sin(t * 47) * f.shake : 0; g.save(); g.translate(W / 2 + shake, 206);
    // suit, collar, a tie that has been ironed on
    path([-92, 8, -84, -30, -40, -46, 40, -46, 84, -30, 92, 8], "#7c2a35"); path([-26, -46, 0, -18, 26, -46], "#f3ead2", 5); path([-9, -30, 9, -30, 12, 6, -12, 6], "#e0a52c", 5); path([-40, -46, -14, -8, -34, 6], "#642029", 5); path([40, -46, 14, -8, 34, 6], "#642029", 5);
    g.translate(0, -44 + Math.sin(t * 2.6) * f.bob + nod); g.rotate(f.tilt + (this.still ? 0 : Math.sin(t * 1.3) * 0.012));
    // the box he is: a front, a lit side, a flap sticking up, tape down the middle, a crease
    path([-58, 2, -61, -112, 55, -116, 59, 0], "#cf9a5c", 7); path([55, -116, 73, -106, 74, -8, 59, 0], "#a87440", 6); path([26, -116, 34, -136, 66, -130, 56, -115], "#dcae72", 5); g.fillStyle = "#e9d9a8"; g.fillRect(-10, -113, 20, 20); g.strokeStyle = "#a87440"; g.lineWidth = 3; g.beginPath(); g.moveTo(-54, -20); g.lineTo(54, -23); g.stroke();
    // the hair: drawn on, expensively
    g.beginPath(); g.moveTo(-68, -78); g.quadraticCurveTo(-74, -136, -8, -138); g.quadraticCurveTo(62, -142, 66, -88); g.quadraticCurveTo(44, -106, 8, -100); g.quadraticCurveTo(-34, -92, -52, -106); g.quadraticCurveTo(-54, -88, -68, -78); g.fillStyle = "#3b2418"; g.fill(); ln(6); g.stroke(); g.beginPath(); g.moveTo(-40, -124); g.quadraticCurveTo(0, -134, 40, -120); ln(4); g.strokeStyle = "#6b4630"; g.stroke();
    if (f.blush) { g.fillStyle = "#e07a5a88"; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * 42, -38, 11, 7, 0, 0, 7); g.fill(); } }
    // eyes that do the work
    for (const e of [-1, 1]) { const x = e * 25, y = -62, h = Math.max(1.5, 13 * f.lid * blink); g.beginPath(); g.ellipse(x, y, 17, h, 0, 0, 7); g.fillStyle = "#fffaf0"; g.fill(); ln(4.5); g.stroke(); if (h > 4) { g.save(); g.clip(); g.fillStyle = INK; g.beginPath(); g.arc(x + f.look * 7, y + 1, 7.2 * f.pupil, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + f.look * 7 + 2.5, y - 2, 2.1 * f.pupil, 0, 7); g.fill(); g.restore(); }
      g.save(); g.translate(x, y - 21 + f.brow + (e > 0 ? -f.odd : f.odd * 0.25) - mouth * 1.4); g.rotate(e * f.tip); path([-20, 5, -17, -5, 17, -7, 21, 3], "#3b2418", 3); g.restore(); }
    // the jaw
    const open = f.open + mouth * 11, w = 27 * f.wide * (1 - mouth * 0.12), my = -20; if (open < 2.5) { g.beginPath(); g.moveTo(-w, my - f.curve * 0.4); g.quadraticCurveTo(0, my + f.curve * 1.5, w, my - f.curve * (f.odd ? 1 : 0.4)); ln(6); g.stroke(); } else { g.beginPath(); g.moveTo(-w, my - f.curve * 0.5); g.quadraticCurveTo(0, my - f.curve * 0.2 - 3, w, my - f.curve * 0.5); g.quadraticCurveTo(w * 0.8, my + open * 1.35 + f.curve * 0.6, 0, my + open * 1.45 + f.curve * 0.6); g.quadraticCurveTo(-w * 0.8, my + open * 1.35 + f.curve * 0.6, -w, my - f.curve * 0.5); g.fillStyle = "#5d1f26"; g.fill(); ln(5); g.stroke(); g.save(); g.clip(); g.fillStyle = "#fffaf0"; g.fillRect(-w, my - f.curve * 0.5 - 6, w * 2, 9 + open * 0.12); g.restore(); }
    if (f.sweat) { const d = (t * 1.1) % 1; g.fillStyle = "#a8def5"; ln(3); for (const [x, k] of [[-64, 0], [70, 0.5]]) { const y = -96 + ((d + k) % 1) * 46; g.beginPath(); g.moveTo(x, y - 9); g.quadraticCurveTo(x + 7, y + 5, x, y + 6); g.quadraticCurveTo(x - 7, y + 5, x, y - 9); g.fill(); g.stroke(); } }
    g.restore();
  }
}
