// WHOSE SEAT IS THIS? (RB38.2) The host keeps a dropped player's seat for two minutes, for whoever has that seat's token. This is where a browser keeps its tokens, so that coming back gets you YOUR bandit, in a full room or
// one with chairs to spare, and never somebody else's who is still sitting in it.
//   This window's own token lives in sessionStorage: a refresh keeps it, a shut window loses it.
//   Every token this browser holds for a room is also listed in localStorage, for the window you open next.
//   Which windows are still OPEN is asked of the browser itself (Web Locks: a window holds its seat's lock until it goes, however it goes). A token whose window is open is never offered. A copied tab, which wakes up holding
//   the first one's token, finds it taken and sits down as somebody new.
//   Nothing is forgotten until the host has answered: a line that fails tells us nothing.
export interface SeatBox { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
export interface SeatLocks { request(name: string, opts: { ifAvailable: true }, cb: (lock: unknown) => Promise<void> | void): Promise<unknown> }
interface Kept { t: string; /** when it was last known to be in use (ms) */ at: number; /** its window told us it was going */ shut?: boolean }
const KEEP = 3 * 3600_000, MOST = 8, OWN = "rb.seat.", ALL = "rb.seats.";
export class Seats {
  private held = new Map<string, () => void>(); private offered: string[] = [];
  constructor(private own: SeatBox, private all: SeatBox, private locks: SeatLocks | undefined, private now: () => number = () => Date.now(), private wait: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))) {}
  private list(code: string): Kept[] { try { const l = JSON.parse(this.all.getItem(ALL + code) ?? "[]") as Kept[]; return Array.isArray(l) ? l.filter((k) => k && typeof k.t === "string" && this.now() - k.at < KEEP) : []; } catch { return []; } }
  private write(code: string, l: Kept[]) { try { if (l.length) this.all.setItem(ALL + code, JSON.stringify(l.slice(0, MOST))); else this.all.removeItem(ALL + code); } catch { /* private window: no harm done */ } }
  private mine(code: string): string { try { return this.own.getItem(OWN + code) ?? ""; } catch { return ""; } }
  /** take a token's lock: false = another window has it. (A browser with no locks: true) */
  private take(t: string): Promise<boolean> {
    if (this.held.has(t) || !this.locks) return Promise.resolve(true);
    return new Promise((ok) => { this.locks!.request("bfb.seat." + t, { ifAvailable: true }, (lock) => { if (!lock) { ok(false); return; } return new Promise<void>((free) => { this.held.set(t, free); ok(true); }); }).catch(() => ok(true)); });
  }
  private drop(t: string) { this.held.get(t)?.(); this.held.delete(t); }
  /** what to say to the host of this room: this window's own seat, and those of windows that have gone, the latest first */
  async offer(code: string): Promise<{ token?: string; spares: string[] }> {
    let token = this.mine(code);
    // (a refresh: the page before this one may still be on its way out)
    if (token) { let got = false; for (let i = 0; i < 12 && !(got = await this.take(token)); i++) await this.wait(125); if (!got) { token = ""; try { this.own.removeItem(OWN + code); } catch { /* fine */ } } }
    // (two shut, two opened at the same instant: the other window is ASKING with all of them, and lets go of what it doesn't get. A token whose window said goodbye and which is held all the same is one of those: wait for it)
    const spares: string[] = []; for (let i = 0; i < 40; i++) { let asked = false; for (const k of this.list(code).sort((a, b) => b.at - a.at)) if (k.t !== token && (this.locks || k.shut)) { if (await this.take(k.t)) spares.push(k.t); else asked ||= !!k.shut; } if (token || spares.length || !asked) break; await this.wait(200); }
    this.offered = token ? [token, ...spares] : spares; return { token: token || undefined, spares };
  }
  /** the host has sat us down with this token: it is ours, and any it passed over on the way to it are nobody's now */
  sat(code: string, token: string) {
    const i = this.offered.indexOf(token), dead = new Set(i < 0 ? this.offered : this.offered.slice(0, i)); const old = this.mine(code); if (old && old !== token) dead.add(old); for (const t of [...this.offered, old]) if (t && t !== token) this.drop(t); this.offered = [];
    void this.take(token); try { this.own.setItem(OWN + code, token); } catch { /* fine */ }
    this.write(code, [{ t: token, at: this.now() }, ...this.list(code).filter((k) => k.t !== token && !dead.has(k.t))]);
  }
  /** the host has no seat for us, and knew none of the tokens we had */
  none(code: string) { const dead = new Set(this.offered); for (const t of this.offered) this.drop(t); this.offered = []; if (dead.has(this.mine(code))) try { this.own.removeItem(OWN + code); } catch { /* fine */ } this.write(code, this.list(code).filter((k) => !dead.has(k.t))); }
  /** this window is going (or has only gone to sleep) */
  shut(code: string, token: string, gone = true) { const l = this.list(code), k = l.find((x) => x.t === token); if (k) { k.at = this.now(); k.shut = gone || undefined; } else l.unshift({ t: token, at: this.now(), ...(gone ? { shut: true } : {}) }); this.write(code, l); }
}
