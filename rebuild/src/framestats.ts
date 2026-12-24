// (RB30) A whole match's frame times in a fixed amount of memory: counted into tenth-of-a-millisecond buckets, so percentiles and the 1% and 0.1%
// lows come out right (to 0.1 ms) however long the match was. Pure: tested by test/stutter.test.ts.
export interface FrameStats { frames: number; fps: number; low1: number; low01: number; mean: number; median: number; p95: number; p99: number; worst: number; /** frames over 16.67, 33.33, 50 and 100 ms */ over: [number, number, number, number]; /** the most frames over 16.67 ms in a row */ streak: number }
const STEP = 0.1, N = 5000;
export class FrameCounter {
  private readonly bins = new Uint32Array(N + 1); private readonly sums = new Float64Array(N + 1);
  frames = 0; private total = 0; private worst = 0; private readonly over = [0, 0, 0, 0]; private run = 0; private streak = 0;
  /** a running idea of the usual frame (it takes no notice of the odd slow one) */
  typical = 0;
  clear() { this.bins.fill(0); this.sums.fill(0); this.over.fill(0); this.frames = this.total = this.worst = this.run = this.streak = this.typical = 0; }
  add(ms: number) {
    const b = Math.min(N, Math.floor(ms / STEP)); this.bins[b]++; this.sums[b] += ms;
    this.frames++; this.total += ms; if (ms > this.worst) this.worst = ms;
    if (ms > 16.67) { this.over[0]++; if (++this.run > this.streak) this.streak = this.run; if (ms > 33.33) this.over[1]++; if (ms > 50) this.over[2]++; if (ms > 100) this.over[3]++; } else this.run = 0;
    this.typical = this.typical ? this.typical + Math.max(-0.05, Math.min(0.05, ms - this.typical)) : ms;
  }
  private at(q: number): number { let n = Math.ceil(q * this.frames); for (let i = 0; i <= N; i++) { n -= this.bins[i]; if (n <= 0) return this.sums[i] / this.bins[i]; } return this.worst; }
  /** 1000 / the mean of the slowest `share` of the frames */
  private low(share: number): number { let n = Math.max(1, Math.ceil(this.frames * share)); const most = n; let sum = 0; for (let i = N; i >= 0 && n > 0; i--) { const c = this.bins[i]; if (!c) continue; const k = Math.min(n, c); sum += (this.sums[i] / c) * k; n -= k; } return 1000 / (sum / most); }
  summary(): FrameStats | null {
    if (!this.frames) return null;
    return { frames: this.frames, fps: (1000 * this.frames) / this.total, low1: this.low(0.01), low01: this.low(0.001), mean: this.total / this.frames, median: this.at(0.5), p95: this.at(0.95), p99: this.at(0.99), worst: this.worst, over: [...this.over] as FrameStats["over"], streak: this.streak };
  }
}
