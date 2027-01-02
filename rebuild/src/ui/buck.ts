// RB43.1: BUCK BOXLEY, close up. TNN's lead presenter: mid forties, a jaw like a cash register, hair that has never been wrong, and a navy suit. "He believes he is one of the most respected journalists in America. He spends his career reporting on stolen rubber ducks."
// (Blake, 2027-01-01: "I kind of like the 2d buck Boxley look". A sculpted one was tried for a day: commit 4224265. This is the drawing, and it is cheaper: no second 3D canvas.)
// One small drawing, painted a dozen and a half times a second while he is on and never otherwise. His mouth goes by the recording (buck/voice.ts `mouthNow`: 0 when nothing is coming out of it); his eyebrows go by the news.
export type Mood = "smug" | "shock" | "suspicious" | "panic" | "sad" | "thrilled" | /** professional; leaning in; can't stop smiling */ "news" | "chase" | "money" | /** (RB43.5) Gary */ "offended" | /** (RB43.3) his composure, and what becomes of it: one eyebrow; lost; trying not to laugh; not trying; wishing he were elsewhere; a look at Linda; clearing his throat; the professional again */ "brow" | "confused" | "stifle" | "laugh" | "embarrassed" | "side" | "throat" | "compose";
interface Face { /** eyebrows: up (px), tipped in (+ = cross, - = worried), the two of them different by */ brow: number; tip: number; odd: number; /** eyelids 0 shut to 1.5 staring; pupils; where he looks */ lid: number; pupil: number; look: number; /** mouth at rest: how wide, open, curved (+ = up), and how much of those teeth */ wide: number; open: number; curve: number; teeth: number; /** head: tilt, bob, shake; how near the camera he leans */ tilt: number; bob: number; shake: number; lean: number; /** drops of it, once it's over a half */ sweat: number }
const F = (o: Partial<Face>): Face => ({ brow: 0, tip: 0.08, odd: 0, lid: 0.85, pupil: 1, look: 0, wide: 1, open: 0, curve: 5, teeth: 0, tilt: 0, bob: 0.8, shake: 0, lean: 0, sweat: 0, ...o });
const FACES: Record<Mood, Face> = {
  news: F({ odd: 3, curve: 6, teeth: 0.5, tilt: -0.02 }),
  smug: F({ odd: 9, lid: 0.58, look: 0.35, curve: 8, teeth: 0.7, tilt: -0.05 }),
  chase: F({ brow: 3, tip: 0.24, lid: 1, curve: 0, wide: 0.95, tilt: 0.03, bob: 1.8, lean: 1 }),
  shock: F({ brow: -14, tip: -0.12, lid: 1.45, pupil: 0.6, wide: 0.6, open: 15, curve: 0, bob: 0.4, lean: -0.5 }),
  suspicious: F({ brow: 4, tip: 0.26, odd: -8, lid: 0.45, look: -0.9, wide: 0.72, curve: -2, tilt: 0.08, bob: 0.5 }),
  panic: F({ brow: -10, tip: -0.36, lid: 1.35, pupil: 0.55, wide: 1.1, open: 9, curve: -5, bob: 2.2, shake: 1.5, sweat: 1 }),
  sad: F({ brow: -2, tip: -0.38, lid: 0.72, pupil: 1.1, look: 0.1, wide: 0.78, curve: -7, tilt: 0.05, bob: 0.4 }),
  thrilled: F({ brow: -9, tip: -0.04, lid: 1.15, pupil: 1.2, wide: 1.2, open: 7, curve: 10, teeth: 1, tilt: -0.03, bob: 2.6 }),
  money: F({ brow: -5, tip: 0.02, odd: 4, lid: 0.95, pupil: 1.25, wide: 1.25, open: 5, curve: 12, teeth: 1, tilt: -0.05, bob: 1.6, lean: 0.4 }),
  brow: F({ brow: 1, tip: 0.04, odd: 15, lid: 0.72, curve: 2, tilt: -0.06, bob: 0.3 }),
  confused: F({ brow: -5, tip: -0.2, odd: 10, lid: 1.05, pupil: 0.85, look: 0.5, wide: 0.66, open: 3, curve: -2, tilt: 0.11, bob: 0.4 }),
  stifle: F({ brow: -7, tip: -0.16, lid: 0.5, pupil: 1.1, look: -0.2, wide: 0.55, curve: 9, tilt: 0.03, bob: 0.6, shake: 1.1, sweat: 0.6 }),
  laugh: F({ brow: -9, tip: -0.2, lid: 0.16, wide: 1.3, open: 15, curve: 13, teeth: 1, tilt: -0.09, bob: 5.5, shake: 0.8 }),
  embarrassed: F({ brow: -8, tip: -0.3, lid: 1.3, pupil: 0.62, look: 0.75, wide: 0.8, curve: 3, tilt: 0.05, bob: 0.2, lean: -0.4, sweat: 1 }),
  side: F({ brow: -2, odd: 7, lid: 0.95, pupil: 0.9, look: 1.25, wide: 0.7, curve: -1, tilt: -0.02, bob: 0.1 }),
  throat: F({ brow: 2, tip: 0.1, lid: 0.3, wide: 0.5, open: 4, curve: -1, tilt: 0.02, bob: 1.4, lean: -0.3 }),
  offended: F({ brow: 5, tip: 0.3, odd: 7, lid: 0.6, pupil: 0.8, wide: 0.72, curve: -6, tilt: 0.05, bob: 0.3, lean: 0.9 }),
  compose: F({ brow: 1, tip: 0.12, odd: 2, lid: 0.8, curve: 3, tilt: 0, bob: 0.2, lean: 0.3 }),
};
/** (RB43.2) the punchline is out: he looks straight at you, says nothing, and one eyebrow goes up */
const DRY: Face = F({ brow: 1, tip: 0.02, odd: 11, lid: 0.66, look: 0, curve: 1, teeth: 0, tilt: -0.07, bob: 0, lean: 0.5 });
export const MOODS_OF_BUCK = Object.keys(FACES) as Mood[];
const INK = "#1f1720", SKIN = "#eeb27d", SHADE = "#cf8a57", HAIR = "#4b2a18", GLOSS = "#87532f", NAVY = "#1f2f66", LAPEL = "#2f4690";
/** where his face is at `t` (s): a beat of professional calm, then the reaction. Pure, so a test can hold him to it */
export function pose(mood: Mood, t: number, mouth: number, still = false, /** seconds into the look at the end (below 0 = still talking) */ dry = -1): { face: Face; mouth: number; blink: number; nod: number; round: boolean } {
  const f = FACES[mood], base = FACES.news, k = still ? 1 : Math.max(0, Math.min(1, (t - 0.18) / 0.16)), over = still ? 0 : k * Math.max(0, 1 - (t - 0.34) / 0.35) * 0.3, m = k + over, mix = (a: number, b: number) => a + (b - a) * m, face = {} as Face;
  for (const q of Object.keys(f) as (keyof Face)[]) face[q] = mix(base[q], f[q]);
  // (RB43.2) a quick lift of the eyebrows on the first word, and on any word he leans on; a small tilt that goes with the sentence; and at the end, the look
  if (!still) { face.brow -= 7 * Math.max(0, 1 - Math.abs(t - 0.14) / 0.14) + Math.max(0, mouth - 0.72) * 9; face.tilt += Math.sin(t * 1.9) * 0.028 + Math.sin(t * 0.83) * 0.018; face.lean += mouth > 0.85 ? 0.35 : 0; }
  if (dry >= 0) { const d = still ? 1 : Math.min(1, dry / 0.07); for (const q of Object.keys(DRY) as (keyof Face)[]) face[q] = face[q] + (DRY[q] - face[q]) * d; }
  // (now and then a word comes out round: an O rather than an AH)
  return { face, mouth, blink: !still && dry < 0 && ((t + 0.9) % 3.1) < 0.12 ? 0.06 : 1, nod: still ? 0 : mouth * Math.sin(t * 9) * 1.6, round: Math.sin(t * 5.3) > 0.55 };
}
/** the man, in a 232 x 208 frame, his collar at the bottom */
export function paintBuck(g: CanvasRenderingContext2D, mood: Mood, t: number, talk: number, still = false, bare = false, dry = -1) {
  const { face: f, mouth, blink, nod, round } = pose(mood, t, talk, still, dry), W = 232, H = 208;
  const ln = (w: number, c = INK) => { g.lineWidth = w; g.strokeStyle = c; g.lineJoin = g.lineCap = "round"; }, shape = (d: string, c: string, w = 6) => { const p = new Path2D(d); g.fillStyle = c; g.fill(p); if (w) { ln(w); g.stroke(p); } }, line = (d: string, w: number, c = INK) => { ln(w, c); g.stroke(new Path2D(d)); };
  if (!bare) { // the studio: the city at night behind a green and gold iron window
    g.fillStyle = "#23479e"; g.fillRect(0, 0, W, H); g.fillStyle = "#1a3680"; for (const [x, w, h] of [[0, 34, 70], [38, 26, 104], [68, 40, 58], [150, 30, 92], [184, 24, 62], [210, 30, 112]]) g.fillRect(x, 150 - h, w, h + 60); g.fillStyle = "#f0c64a"; for (const [x, y] of [[46, 62], [54, 80], [158, 74], [166, 96], [218, 54], [222, 78], [10, 96]]) g.fillRect(x, y, 6, 8);
    shape(`M0 0H${W}V16Q${W / 2} -4 0 16Z`, "#1f5a45", 5); line(`M0 12Q${W / 2} -8 ${W} 12`, 3, "#e0b040"); for (const x of [7, W - 7]) { g.fillStyle = "#1f5a45"; g.fillRect(x - 7, 0, 14, H); line(`M${x + (x < 50 ? 7 : -7)} 14V${H}`, 5); line(`M${x} 18V${H}`, 3, "#e0b040"); }
  }
  g.save(); g.translate(W / 2 + (f.shake && !still ? Math.sin(t * 47) * f.shake : 0), H + 4); const s = 1 + f.lean * 0.05; g.scale(s, s);
  // shoulders like a wardrobe; the suit, the shirt, the tie, the pin
  shape("M-112 20C-112 -22 -94 -38 -48 -50L48 -50C94 -38 112 -22 112 20Z", NAVY, 7); shape("M-34 -52L0 -4L34 -52L30 -66H-30Z", "#fbf7ee", 5); shape("M-10 -46L10 -46L6 -34L15 8L-15 8L-6 -34Z", "#d5281f", 5); line("M-5 -33L6 -36", 3, "#8f1713");
  shape("M-48 -52L-34 -54L-8 2L-42 14L-58 -18L-44 -22Z", LAPEL, 5); shape("M48 -52L34 -54L8 2L42 14L58 -18L44 -22Z", LAPEL, 5); shape("M-64 -16h17v9h-17z", "#f3c437", 3); line("M-60 -11.500h9", 2.500, "#7d5606");
  // the head
  g.translate(0, -50 + (still ? 0 : Math.sin(t * 2.4) * f.bob) + nod); g.rotate(f.tilt + (still ? 0 : Math.sin(t * 1.25) * 0.012)); const drop = f.open * 0.35 + mouth * 9; // (the jaw goes down when he talks)
  shape("M-24 14L-22 -22H22L24 14Q0 22 -24 14Z", SHADE, 5); // neck
  for (const e of [-1, 1]) { g.save(); g.scale(e, 1); shape("M51 -74Q69 -82 67 -62Q65 -42 52 -48Z", SKIN, 5.500); line("M58 -68Q62 -64 57 -56", 3, SHADE); g.restore(); }
  shape(`M-50 -112C-56 -84 -55 -62 -54 -44C-54 -30 -56 ${-22 + drop * 0.6} -47 ${-6 + drop}L-32 ${7 + drop}Q0 ${13 + drop} 32 ${7 + drop}L47 ${-6 + drop}C56 ${-22 + drop * 0.6} 54 -30 54 -44C55 -62 56 -84 50 -112Z`, SKIN, 7);
  { g.save(); const p = new Path2D(`M50 -112C56 -84 55 -62 54 -44C54 -30 56 ${-22 + drop * 0.6} 47 ${-6 + drop}L32 ${7 + drop}Q20 ${11 + drop} 10 ${11 + drop}C34 ${2 + drop} 42 -20 41 -50C41 -78 42 -96 40 -112Z`); g.fillStyle = SHADE; g.globalAlpha = 0.55; g.fill(p); g.restore(); line(`M-3 ${2 + drop}Q0 ${5 + drop} 3 ${2 + drop}`, 4, SHADE); } // (the lit side, and the dimple)
  // the hair: swept back, a wave at the front, grey nowhere (he has people for that)
  shape("M-57 -84C-66 -112 -58 -138 -28 -143C-6 -154 42 -152 56 -130C66 -116 62 -98 56 -82C54 -96 50 -104 42 -108C22 -116 -8 -106 -22 -112C-36 -116 -46 -106 -50 -98Z", HAIR, 7); shape("M-40 -113C-36 -136 -6 -139 30 -128C10 -131 -16 -128 -22 -113Z", GLOSS, 0); line("M-4 -141C20 -144 40 -138 49 -126", 4, GLOSS); line("M-50 -96C-44 -112 -38 -117 -22 -112", 5);
  // the eyes do the work, and the eyebrows do the eyes' work
  for (const e of [-1, 1]) { const x = e * 23, y = -66, h = Math.max(1.5, 11.5 * f.lid * blink); g.beginPath(); g.ellipse(x, y, 14, h, 0, 0, 7); g.fillStyle = "#fffdf6"; g.fill(); ln(4.500); g.stroke(); if (h > 4) { g.save(); g.clip(); g.fillStyle = "#3f78b8"; g.beginPath(); g.arc(x + f.look * 6, y + 0.5, 7.4, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(x + f.look * 6, y + 0.5, 4.3 * f.pupil, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + f.look * 6 + 2.2, y - 2.4, 1.9, 0, 7); g.fill(); g.restore(); if (f.lid < 0.8) line(`M${x - 14} ${y - h * 0.5}Q${x} ${y - h * 1.25} ${x + 14} ${y - h * 0.5}`, 4.500); }
    g.save(); g.translate(x, y - 19 + f.brow + (e > 0 ? -f.odd : f.odd * 0.25) - mouth * 2.2); g.rotate(-e * f.tip); shape("M-20 5C-16 -6 2 -9 19 -3C21 0 20 4 17 5C4 1 -8 1 -20 5Z", HAIR, 3.500); g.restore(); }
  shape("M-4 -56C-10 -42 -13 -38 -8 -34C-3 -31 6 -31 10 -35", SKIN, 0); line("M-3 -56C-8 -44 -14 -38 -8 -34C-3 -31 5 -31 9 -35", 4.500);
  // the mouth, and the teeth
  const my = -14 + drop * 0.15, open = f.open * (1 - mouth * 0.5) + mouth * (round ? 15 : 19), w = 26 * f.wide * (round && mouth > 0.25 ? 0.62 : 1 - mouth * 0.06), c = f.curve;
  if (open < 2.6) { if (f.teeth > 0.55) { const d = `M${-w} ${my - c * 0.55}Q0 ${my + c * 0.5} ${w} ${my - c * 0.55}Q${w * 0.6} ${my + c * 1.3 + 3} 0 ${my + c * 1.35 + 3}Q${-w * 0.6} ${my + c * 1.3 + 3} ${-w} ${my - c * 0.55}Z`; shape(d, "#ffffff", 5); } else line(`M${-w} ${my - c * 0.4}Q0 ${my + c * 1.4} ${w} ${my - c * (f.odd ? 1 : 0.4)}`, 5.500); }
  else { const top = my - c * 0.5, d = `M${-w} ${top}Q0 ${my - c * 0.15 - 3} ${w} ${top}Q${w * 0.86} ${my + open * 1.15 + c * 0.5} 0 ${my + open * 1.25 + c * 0.5}Q${-w * 0.86} ${my + open * 1.15 + c * 0.5} ${-w} ${top}Z`; shape(d, "#6a1d24", 5); g.save(); g.clip(new Path2D(d)); g.fillStyle = "#ffffff"; g.fillRect(-w, top - 8, w * 2, 12 + open * 0.16 + c * 0.2); if (open > 9) { g.fillStyle = "#d9605f"; g.beginPath(); g.ellipse(0, my + open * 1.3 + c * 0.5, w * 0.6, open * 0.42, 0, 0, 7); g.fill(); } g.restore(); ln(5); g.stroke(new Path2D(d)); }
  if (f.sweat > 0.5) { const d = (t * 1.1) % 1; g.fillStyle = "#a8def5"; ln(3); for (const [x, k] of [[-64, 0], [66, 0.5]]) { const y = -96 + ((d + k) % 1) * 46; const p = new Path2D(`M${x} ${y - 9}Q${x + 7} ${y + 5} ${x} ${y + 6}Q${x - 7} ${y + 5} ${x} ${y - 9}Z`); g.fill(p); g.stroke(p); } }
  g.restore();
  if (!bare) { line(`M206 ${H - 32}Q225 ${H - 33} 224 ${H - 18}Q222 ${H - 5} 206 ${H - 7}`, 10); line(`M206 ${H - 32}Q225 ${H - 33} 224 ${H - 18}Q222 ${H - 5} 206 ${H - 7}`, 4, "#f4e4bc"); shape(`M156 ${H + 4}V${H - 42}H208V${H + 4}Z`, "#f4e4bc", 5); line(`M160 ${H - 41}H204`, 3, "#5a2f1a"); g.fillStyle = "#c8261e"; g.font = '900 9px "Nunito", sans-serif'; g.textAlign = "center"; g.fillText("WORLD'S", 182, H - 27); g.fillText("BEST", 182, H - 17); g.fillText("JOURNALIST", 182, H - 7, 44); }
}
export class Buck {
  readonly cv: HTMLCanvasElement; private readonly g: CanvasRenderingContext2D; private since = 0; private frame = -1; private dried = 0; mood: Mood = "news"; on = false; /** how often he has been painted (a test watches that he rests) */ static paints = 0; still = false;
  /** how wide his mouth is just now: whoever is playing the recording says */
  constructor(private readonly mouth: () => number = () => 0) { this.cv = document.createElement("canvas"); this.cv.width = 464; this.cv.height = 416; this.cv.className = "buck"; this.cv.setAttribute("aria-hidden", "true"); this.g = this.cv.getContext("2d")!; this.g.scale(2, 2); }
  start(mood: Mood, now: number) { this.mood = mood; this.since = now; this.frame = -1; this.on = true; this.dried = 0; }
  /** (RB43.3) his face changes in the middle of a line (the cue sheet says when) */
  turnTo(mood: Mood, now: number) { if (mood === this.mood) return; this.mood = mood; this.since = now - 180; this.frame = -1; }
  /** he has finished: the look into the camera */
  dry(now: number) { this.dried = now; this.frame = -1; }
  stop() { this.on = false; }
  step(now: number) { if (!this.on) return; const t = (now - this.since) / 1000, m = this.mouth(), n = this.still ? Math.round(m * 4) : Math.floor(t * (m > 0 || this.dried ? 24 : 12)) * 10 + Math.round(m * 4); if (n === this.frame) return; this.frame = n; this.paint(this.still ? 1 : t, m, this.dried ? (now - this.dried) / 1000 : -1); }
  paint(t: number, m: number, dry = -1) { Buck.paints++; paintBuck(this.g, this.mood, t, m, this.still, false, dry); }
}
