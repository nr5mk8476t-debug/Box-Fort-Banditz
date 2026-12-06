// The seam between the game and the wire (RB1). The game only ever sees a `Link`: something that carries text and
// binary messages to the other side, in order. Today's links: an in-memory pair (the host's own player, and every
// headless test) and a WebRTC data channel (`rtc.ts`). A dedicated server later is a third kind of Link (a WebSocket)
// running the same HostSession: nothing above this file changes.
export type Wire = string | ArrayBuffer;

export interface Link {
  send(d: Wire): void;
  close(): void;
  onMessage: (d: Wire) => void;
  onClose: () => void;
  readonly open: boolean;
}

export const wireBytes = (d: Wire): number => (typeof d === "string" ? d.length : d.byteLength);

/** A clock tests drive by hand, so a "110 ms" link is exactly 110 ms on every run. */
export class VClock {
  now = 0;
  private q: { at: number; n: number; fn: () => void }[] = [];
  private n = 0;
  after(ms: number, fn: () => void) { this.q.push({ at: this.now + ms, n: this.n++, fn }); }
  advance(ms: number) {
    const end = this.now + ms;
    for (;;) {
      let best = -1;
      for (let i = 0; i < this.q.length; i++) {
        const e = this.q[i];
        if (e.at <= end && (best < 0 || e.at < this.q[best].at || (e.at === this.q[best].at && e.n < this.q[best].n))) best = i;
      }
      if (best < 0) break;
      const e = this.q.splice(best, 1)[0];
      this.now = e.at;
      e.fn();
    }
    this.now = end;
  }
}

class MemLink implements Link {
  peer!: MemLink;
  open = true;
  onMessage: (d: Wire) => void = () => {};
  onClose: () => void = () => {};
  constructor(private clock: VClock | null, private delay: number | (() => number)) {}
  send(d: Wire) {
    if (!this.open) return;
    const peer = this.peer;
    const deliver = () => { if (peer.open) peer.onMessage(d); };
    if (!this.clock) deliver();
    else this.clock.after(typeof this.delay === "number" ? this.delay : this.delay(), deliver);
  }
  close() {
    if (!this.open) return;
    this.open = false;
    const peer = this.peer;
    const tell = () => { if (peer.open) { peer.open = false; peer.onClose(); } };
    if (!this.clock) tell(); else this.clock.after(0, tell);
    this.onClose();
  }
}

/**
 * Two ends of one connection. Without a clock, messages arrive at once (the host's own player). With a clock, each
 * message takes `delayMs` (one way; a function gives jitter). Order is kept: a later message never overtakes.
 */
export function memoryPair(clock: VClock | null = null, delayMs: number | (() => number) = 0): [Link, Link] {
  let lastA = 0, lastB = 0;
  const ordered = (get: () => number, set: (v: number) => void) => () => {
    const d = typeof delayMs === "number" ? delayMs : delayMs();
    const at = Math.max(clock!.now + d, get());
    set(at);
    return at - clock!.now;
  };
  const a = new MemLink(clock, clock ? ordered(() => lastA, (v) => { lastA = v; }) : 0);
  const b = new MemLink(clock, clock ? ordered(() => lastB, (v) => { lastB = v; }) : 0);
  a.peer = b; b.peer = a;
  return [a, b];
}
