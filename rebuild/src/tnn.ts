// RB28: THE TRASHINGTON NEWS NETWORK. One picture (640 x 296) shared by the clock tower's four screens, painted only when
// something on it changes and only when somebody is near enough to see it; and the newsroom that decides what is news.
//
// Blake's rules: at least 45 s between stories, but BIG news jumps the queue and small news is dropped while the desk is
// busy; everyone gets a small banner too; it says WHAT happened, never where, nor exactly how much anybody has.
import * as THREE from "three";
import type { Mood } from "./ui/brock.js";
const W = 640, H = 296, INK = "#211923", FONT = 'Bungee, Impact, "Arial Black", sans-serif', TEXT = 'Nunito, "Trebuchet MS", sans-serif';

export class TnnScreen {
  readonly texture: THREE.CanvasTexture; private g: CanvasRenderingContext2D; private back: HTMLCanvasElement;
  /** what the ident says underneath: the round and the time left in it */
  line = "TRASHINGTON NEWS NETWORK"; sub = ""; /** the story on air */ story: Story | null = null; /** the last seconds of a phase, counted down in very big numbers (0 = none) */ count = 0;
  private shown = ""; private mouth = 0; private snow = 0; /** how many times it has been painted (tests: it must not be every frame) */ paints = 0;
  constructor() {
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; this.g = cv.getContext("2d")!;
    const b = (this.back = document.createElement("canvas")); b.width = W; b.height = H; const g = b.getContext("2d")!, r = g.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 380); r.addColorStop(0, "#2f6be8"); r.addColorStop(0.6, "#1c40bd"); r.addColorStop(1, "#112a86"); g.fillStyle = r; g.fillRect(0, 0, W, H);
    g.translate(W / 2, H / 2); for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); g.fillStyle = i % 2 ? "#ffffff12" : "#0a1c6a26"; g.beginPath(); g.moveTo(0, 0); g.lineTo(420, -42); g.lineTo(420, 42); g.fill(); }
    this.texture = new THREE.CanvasTexture(cv); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.flipY = false; this.texture.generateMipmaps = false; this.texture.minFilter = THREE.LinearFilter; this.paint();
  }
  cut(s: Story | null) { this.story = s; this.snow = performance.now() + 240; }
  /** each frame: does the picture need painting again? */
  draw(near: boolean) {
    if (!near) return; const now = performance.now(), talk = this.story ? Math.floor(now / 190) % 3 : 0, fuzz = now < this.snow ? Math.floor(now / 60) : 0, key = `${this.line}|${this.sub}|${this.count}|${this.story?.head}|${this.count ? 0 : talk}|${fuzz}`;
    if (key === this.shown) return; this.shown = key; this.mouth = talk; this.paint(fuzz); this.texture.needsUpdate = true;
  }
  private words(s: string, x: number, y: number, size: number, col: string, wide: number, edge = 0, font = FONT) { const g = this.g; g.font = `${font === FONT ? 400 : 900} ${size}px ${font}`; const w = g.measureText(s).width; if (w > wide) g.font = `${font === FONT ? 400 : 900} ${Math.floor((size * wide) / w)}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; if (edge) { g.lineWidth = edge; g.strokeStyle = INK; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
  private paint(fuzz = 0) {
    const g = this.g; this.paints++; g.drawImage(this.back, 0, 0); const s = this.count ? null : this.story;
    if (this.count) { g.fillStyle = this.count % 2 ? "#c8261e" : "#8f1713"; g.fillRect(0, 0, W, H); this.words(String(this.count), W / 2, 122, 210, "#ffd62e", 600, 22); g.fillStyle = INK; g.fillRect(0, 232, W, 64); this.words(this.line.replace(/ +[\d:]+$/, "") + " ENDS", W / 2, 265, 34, "#ffffff", 600); }
    else if (!s) {
      g.save(); g.translate(W / 2, 118); g.transform(1, 0, -0.12, 1, 0, 0); this.words("TNN", 4, 8, 190, "#8a5a08", 560, 26); this.words("TNN", 0, 0, 190, "#ffd62e", 560, 12); g.restore();
      g.fillStyle = INK; g.fillRect(0, 224, W, 72); g.fillStyle = "#c8261e"; g.fillRect(0, 224, W, 5); this.words(this.line, W / 2, this.sub ? 249 : 262, 30, "#ffffff", 600); if (this.sub) this.words(this.sub, W / 2, 279, 18, "#ffd62e", 600, 0, TEXT);
    } else {
      this.brock(150, 128); g.fillStyle = INK; g.fillRect(292, 20, 330, 150); g.fillStyle = s.big ? "#c8261e" : "#1f3fb5"; g.fillRect(298, 26, 318, 34); this.words(s.big ? "BREAKING NEWS" : s.tag ?? "NEWS, PROBABLY", 457, 44, 22, "#ffd62e", 300);
      g.fillStyle = "#f4e4bc"; g.fillRect(298, 62, 318, 102); this.icon(s.icon, 457, 114);
      g.fillStyle = "#c8261e"; g.fillRect(0, 190, W, 58); g.fillStyle = INK; g.fillRect(0, 186, W, 5); this.words(s.head, W / 2, 220, 32, "#ffffff", 610, 6); g.fillStyle = "#ffd62e"; g.fillRect(0, 248, W, 48); this.words(s.sub, W / 2, 273, 23, INK, 610, 0, TEXT);
    }
    if (fuzz) for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? "#ffffff66" : "#0a1c6a77"; g.fillRect((Math.sin(fuzz * 7 + i * 3.3) * 0.5 - 0.1) * W, ((i * 37 + fuzz * 53) % H), W * 0.8, 3 + (i % 4) * 2); }
  }
  /** BROCK B. BOXMAN: a cardboard box with a jaw, an expensive drawn-on haircut, and no idea */
  private brock(x: number, y: number) {
    const g = this.g, box = (a: number, b: number, w: number, h: number, c: string, l = 6) => { g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = l; g.lineJoin = "round"; g.beginPath(); g.rect(a, b, w, h); g.fill(); if (l) g.stroke(); }, open = this.mouth;
    g.fillStyle = "#7a2f3a"; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 96, 200); g.quadraticCurveTo(x - 90, y + 34, x - 34, y + 30); g.lineTo(x + 34, y + 30); g.quadraticCurveTo(x + 90, y + 34, x + 96, 200); g.fill(); g.stroke();
    box(x - 62, y - 84, 124, 118, "#d3a468"); g.fillStyle = "#b98a50"; g.fillRect(x - 59, y - 12, 118, 5); g.fillStyle = "#f2e6c0"; g.fillRect(x - 12, y - 81, 24, 22);
    g.fillStyle = "#3a2418"; g.beginPath(); g.moveTo(x - 70, y - 58); g.quadraticCurveTo(x - 66, y - 112, x + 6, y - 108); g.quadraticCurveTo(x + 76, y - 110, x + 68, y - 60); g.quadraticCurveTo(x + 30, y - 86, x - 18, y - 74); g.quadraticCurveTo(x - 50, y - 70, x - 70, y - 58); g.fill(); g.stroke();
    for (const e of [-1, 1]) { g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x + e * 27, y - 34, 15, 13, 0, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x + e * 27 + 3, y - 33, 6, 0, 7); g.fill(); g.lineWidth = 7; g.beginPath(); g.moveTo(x + e * 14, y - 52 - (open === 1 ? 4 : 0)); g.lineTo(x + e * 42, y - 56 - (open === 1 ? 4 : 0)); g.stroke(); }
    g.fillStyle = "#ffffff"; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y + 10, 26, 4 + open * 6, 0, 0, 7); g.fill(); g.stroke();
    box(x - 128, 168, 256, 24, "#1f3fb5"); this.words("BROCK B. BOXMAN", x, 180, 15, "#ffffff", 230);
  }
  private icon(k: Story["icon"], x: number, y: number) {
    const g = this.g, p = (a: number[], c: string) => { g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < a.length; i += 2) g.lineTo(x + a[i], y + a[i + 1]); g.closePath(); g.fill(); g.stroke(); }, o = (a: number, b: number, r: number, s: number, c: string) => { g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.ellipse(x + a, y + b, r, s, 0, 0, 7); g.fill(); g.stroke(); };
    if (k === "fort") { p([-70, 40, -70, -8, -50, -8, -50, -24, -30, -24, -30, -8, -10, -8, -10, -24, 10, -24, 10, -8, 30, -8, 30, -24, 50, -24, 50, -8, 70, -8, 70, 40], "#d3a468"); p([-16, 40, -16, 10, 16, 10, 16, 40], INK); p([0, -26, 0, -48, 34, -38, 4, -28], "#c8261e"); }
    else if (k === "crown") p([-56, 34, -62, -30, -28, 2, 0, -40, 28, 2, 62, -30, 56, 34], "#ffd62e");
    else if (k === "loot") { o(0, 6, 44, 36, "#ffd62e"); p([-26, -18, 0, -46, 26, -18], "#fff2a8"); for (let i = 0; i < 6; i++) { const a = i * 1.047; g.lineWidth = 6; g.strokeStyle = "#e07a1f"; g.beginPath(); g.moveTo(x + Math.cos(a) * 56, y + 4 + Math.sin(a) * 40); g.lineTo(x + Math.cos(a) * 76, y + 4 + Math.sin(a) * 48); g.stroke(); } }
    else if (k === "cops") { p([-80, 26, -80, -4, -46, -8, -26, -32, 30, -32, 52, -8, 82, -4, 82, 26], "#ffffff"); p([-6, -34, -6, -46, 22, -46, 22, -34], "#c8261e"); for (const e of [-46, 48]) o(e, 28, 15, 15, "#3a3640"); }
    else if (k === "fork") { p([-60, 26, -60, -8, -14, -8, -14, -40, 24, -40, 24, 26], "#f2c230"); p([34, 34, 34, -44, 42, -44, 42, 28, 84, 28, 84, 34], "#55606e"); for (const e of [-44, 8]) o(e, 30, 14, 14, "#3a3640"); }
    else if (k === "van") { p([-80, 28, -80, -36, 30, -36, 62, -6, 82, 0, 82, 28], "#2f8f5a"); for (const e of [-46, 46]) o(e, 30, 15, 15, "#3a3640"); }
    else { o(0, 0, 42, 42, "#f4e4bc"); g.lineWidth = 8; g.beginPath(); g.moveTo(x, y - 26); g.lineTo(x, y); g.lineTo(x + 20, y + 10); g.stroke(); }
  }
}

export interface Story { head: string; sub: string; /** what Brock says with it (his voice is noise: this is the caption) */ says: string; icon: "fort" | "crown" | "loot" | "cops" | "fork" | "van" | "clock"; big?: boolean; tag?: string; /** (RB37) the look on Brock's face; the thing itself, or whose doing it was, in the picture */ mood?: Mood; kind?: number; who?: number; /** (RB33.1) it is only true in this part of the round: when that is over it is pulled, on air or not */ when?: string; /** (RB35.1) you have just been told this yourself: it goes on the tower's screens, not across yours as well */ tower?: boolean; /** the line under the headline is something you need to know: the banner says that, and Brock's remark is left to the tower */ fact?: boolean }
/** the desk: what goes out, and when */
export const DESK = { gap: 38, onAir: 6, bigGap: 3, stale: 60 };
export class Newsroom {
  private queue: { s: Story; at: number }[] = []; private endsAt = 0; private lastEnd = -1e9; onAir: Story | null = null;
  constructor(private readonly show: (s: Story | null) => void) {}
  /** `weight`: 0 = only if the desk is idle, 1 = it can wait its turn, 2 = BREAKING: next */
  report(s: Story, weight: 0 | 1 | 2, now: number) {
    if (weight === 0 && (this.onAir || this.queue.length || now - this.lastEnd < DESK.gap)) return;
    if (this.onAir?.head === s.head || this.queue.some((q) => q.s.head === s.head)) return;
    s.big = weight === 2; if (weight === 2) this.queue.unshift({ s, at: now }); else { this.queue.push({ s, at: now }); if (this.queue.length > 3) this.queue.splice(this.queue.findIndex((q) => !q.s.big), 1); }
  }
  /** `now` in seconds */
  step(now: number) {
    if (this.onAir) { if (now < this.endsAt) return; this.onAir = null; this.lastEnd = now; this.show(null); }
    while (this.queue.length && now - this.queue[0].at > DESK.stale) this.queue.shift(); // (yesterday's news)
    const n = this.queue[0]; if (!n || now - this.lastEnd < (n.s.big ? DESK.bigGap : DESK.gap)) return;
    this.queue.shift(); this.onAir = n.s; this.endsAt = now + DESK.onAir; this.show(n.s);
  }
  /** the round has moved on: nothing that was only true before goes out, or stays out ("Good morning" at midnight) */
  turn(phase: string) { this.queue = this.queue.filter((q) => !q.s.when || q.s.when === phase); if (this.onAir?.when && this.onAir.when !== phase) { this.onAir = null; this.lastEnd = -1e9; this.show(null); } }
  clear() { this.queue.length = 0; this.onAir = null; this.lastEnd = -1e9; this.show(null); }
}
