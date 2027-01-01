// RB43.2: THE PICTURE COMES ON. A moment of dead channel before TNN cuts in: grey snow, one soft line rolling down it, and TNN NEWS, crisp, on top. Four little tiles of noise are made once and shown in turn, a dozen times a second and only while it is up: nothing is made while you play.
// The words are ordinary text over it (they must be readable at once); the snow is low in contrast and never fills the screen. With REDUCED MOTION it is one still tile.
const W = 132, H = 28, TILES = 4; let tiles: HTMLCanvasElement[] | null = null;
function make(): HTMLCanvasElement[] { return tiles ??= Array.from({ length: TILES }, (_, k) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, d = g.createImageData(W, H); let s = 7919 * (k + 1); for (let i = 0; i < W * H; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; const v = 52 + ((s >> 12) % 74); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return c; }); }
export class Snow {
  readonly el: HTMLElement; private readonly g: CanvasRenderingContext2D; private frame = -1; private since = 0; on = false; static paints = 0;
  constructor() { make(); this.el = document.createElement("span"); this.el.className = "snow"; this.el.setAttribute("aria-hidden", "true"); const c = document.createElement("canvas"); c.width = W; c.height = H; this.g = c.getContext("2d")!; this.g.imageSmoothingEnabled = false; const b = document.createElement("b"); b.innerHTML = "TNN <i>NEWS</i>"; this.el.append(c, b); }
  start(now: number, still: boolean) { this.on = true; this.since = now; this.frame = -1; this.el.classList.toggle("still", still); this.step(now, still); }
  stop() { this.on = false; }
  step(now: number, still: boolean) {
    if (!this.on) return; const n = still ? 0 : Math.floor((now - this.since) / 80); if (n === this.frame) return; this.frame = n; Snow.paints++; const g = this.g; g.drawImage(make()[n % TILES], ((n * 37) % 23) - 22, 0, W + 24, H); if (still) return;
    const y = ((now - this.since) / 620) * (H + 8) % (H + 8) - 4; g.fillStyle = "rgba(235,235,235,.22)"; g.fillRect(0, y, W, 2); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(0, y + 2, W, 3);
  }
}
