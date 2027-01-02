// RB43.4: WHAT BUCK SAYS WHILE THEY WAIT. The host decides, once, for everybody; each remark at most once a lobby, half a minute between any two, and nothing said about something that has stopped being true. Pure: a test can run an hour of it in a moment. It never has any say in when the match starts.
import { SIM_HZ } from "../../../shared/src/constants.js";
export const LOBBY = { /** the joke about the host, this long after the last thing that happened (s) */ host: 20, /** the sandwich, this long into the lobby (s) */ sandwich: 75, /** between the end of one remark and the next (s) */ apart: 30, /** people who come and go together are one piece of news (s) */ settle: 1.5, /** and after this long it isn't news (s) */ stale: 6, /** how long each takes (s): src/cues/manifest.json */ long: 8 };
export type Remark = "lobby.host" | "lobby.sandwich" | "lobby.join" | "lobby.leave" | "lobby.full";
/** told to everybody: which, the tick it begins on, and who it is about (they don't hear about themselves) */
export interface Talk { id: Remark; at: number; who: number }
export class LobbyTalk {
  private readonly said = new Set<Remark>(); private here: Set<number> | null = null; private since = 0; private over = -1e9; private news: { id: "lobby.join" | "lobby.leave"; at: number; who: number } | null = null; private full = -1; private stir = 0;
  /** `here`: who is really connected, computer bandits that will compete included. Returns something to say, now and then */
  step(tick: number, here: readonly number[]): Talk | null {
    const t = tick / SIM_HZ, now = new Set(here); if (!this.here) { this.here = now; this.since = this.stir = t; if (now.size === 4) this.full = t; return null; }
    const came = here.filter((s) => !this.here!.has(s)), went = [...this.here].filter((s) => !now.has(s)); this.here = now;
    if (came.length || went.length) { this.stir = t; this.news = came.length && went.length ? null : { id: came.length ? "lobby.join" : "lobby.leave", at: t, who: came.length === 1 ? came[0] : -1 }; } this.full = now.size === 4 ? (this.full < 0 ? t : this.full) : -1;
    if (this.news && t - this.news.at > LOBBY.stale) this.news = null; if (t < this.over) return null;
    const say = (id: Remark, who = -1): Talk | null => { if (this.said.has(id)) return null; this.said.add(id); this.news = null; this.over = t + LOBBY.long; this.quiet = t + LOBBY.long + LOBBY.apart; return { id, at: tick + 18, who }; };
    if (this.full >= 0 && t - this.full >= LOBBY.settle && !this.said.has("lobby.full")) return say("lobby.full"); if (t < this.quiet) return null;
    if (this.news && t - this.news.at >= LOBBY.settle) { const n = this.news; this.news = null; const r = say(n.id, n.who); if (r) return r; }
    if (t - this.stir >= LOBBY.host && !this.said.has("lobby.host")) return say("lobby.host"); if (t - this.since >= LOBBY.sandwich && t - this.stir >= LOBBY.host) return say("lobby.sandwich"); return null;
  }
  private quiet = -1e9;
}
