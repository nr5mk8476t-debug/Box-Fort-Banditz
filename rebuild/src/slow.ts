// (RB36) IS THIS COMPUTER STRUGGLING? A friend on an old laptop won't go looking for a graphics setting: they'll think the game is bad. So when it has been slow for a
// while, it says so once and says what to change. It never changes how the game looks by itself.
export const SLOW = {
  /** under this many frames a second... */ fps: 42,
  /** ... in this many seconds out of the last `of` */ secs: 12, of: 15,
  /** a frame longer than this (ms) isn't slowness: the window was hidden, or something loaded */ gap: 1000,
};
export class SlowWatch {
  private n = 0; private ms = 0; private last: boolean[] = []; private said = new Set<number>();
  /** forget what has been seen (the menu, a pause, a hidden window, a new setting) */
  reset() { this.n = this.ms = 0; this.last.length = 0; }
  /** one frame, `ms` after the one before, at this graphics preset (2 high, 1, 0). What to tell them, or null */
  frame(ms: number, preset: number): string | null {
    if (ms > SLOW.gap || ms <= 0) { this.n = this.ms = 0; return null; }
    this.n++; this.ms += ms; if (this.ms < 1000) return null;
    this.last.push(this.n * 1000 / this.ms < SLOW.fps); this.n = this.ms = 0; if (this.last.length > SLOW.of) this.last.shift();
    if (this.last.filter(Boolean).length < SLOW.secs || this.said.has(preset)) return null;
    this.said.add(preset); this.last.length = 0;
    return preset === 0 ? "Still running slowly. Close other tabs and programs, or let somebody else host." : `Running slowly? Press ESC, then Settings: ${preset === 2 ? "Balanced" : "Performance"} graphics is quicker.`;
  }
}
