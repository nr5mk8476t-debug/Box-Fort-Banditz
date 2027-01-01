// The match's clock (RB8, Blake: "3 minutes of day and 1 minute 30 for night time"). Day is for robbing shops; night is
// for raiding forts (later). It is worked out from the match's tick, so every player sees the same time with nothing
// extra sent.
//
// RB23.0, THE MATCH (Blake, 2026-12-18: a winnable match first; "3 minute days and 1 minute 30 nights"; richest after
// the last round wins). With `rounds` set, a ROUND is day + night + PREPARATION (everyone back at their forts: sell,
// salvage, buy), after a short countdown before the first morning. The match is OVER when the last round's night ends.
// The host sets these numbers as it opens the room and tells each player who joins; with `rounds` 0 (tests, and the
// yard) the clock is the plain day and night it always was.
export const CLOCK = { day: 180, night: 90, /** seconds of TNN's round-up after each night (RB38.1; it used to be a minute of preparation: 0 = none) */ prep: 0, /** the countdown before the first morning (s) */ start: 0, /** how many rounds a match is (0 = it never ends) */ rounds: 0,
  /** (RB23.0.2) SUDDEN DEATH: seconds added after the last night when the richest are level (0 = none). The host sets
   *  it at that moment and tells everyone; the clock then says `sudden` for that long before `over`. */ sudden: 0,
  /** (RB43.3) 1 while the show before the match is on (sim/preshow.ts): the clock is held, as in the lobby, but nobody moves */ pre: 0,
  /** (RB30) the second a match was WON (0: it hasn't been): from then the clock says `over`, however many rounds were left */ end: 0 };
/** (RB30) THE LOBBY: the countdown before the first morning is held here until the host presses START (seconds: longer than anyone will wait) */
export const HOLD = 1e6;
export const holding = (): boolean => CLOCK.start >= HOLD;
export type Phase = "ready" | "day" | "night" | "prep" | "sudden" | "over";
export interface TimeOfDay { /** which day (1 = the first): the ROUND, in a match */ day: number; /** dark: the night, and the preparation after it */ night: boolean; /** seconds into this stretch, and left of it */ into: number; left: number; phase: Phase }
export function timeOfDay(tick: number): TimeOfDay {
  const raw = Math.max(0, tick) / 60;
  if (raw < CLOCK.start) return { day: 1, night: false, into: raw, left: CLOCK.start - raw, phase: "ready" };
  const t = raw - CLOCK.start, len = CLOCK.day + CLOCK.night + CLOCK.prep;
  if (CLOCK.end && raw >= CLOCK.end) { const at = Math.max(0, CLOCK.end - CLOCK.start); return { day: Math.min(CLOCK.rounds || 1, Math.floor(at / len) + 1), night: at % len >= CLOCK.day, into: 0, left: 0, phase: "over" }; }
  if (CLOCK.rounds > 0 && t >= CLOCK.rounds * len - CLOCK.prep) {
    const past = t - (CLOCK.rounds * len - CLOCK.prep);
    if (past < CLOCK.sudden) return { day: CLOCK.rounds, night: true, into: past, left: CLOCK.sudden - past, phase: "sudden" };
    return { day: CLOCK.rounds, night: true, into: 0, left: 0, phase: "over" };
  }
  const at = t % len, day = Math.floor(t / len) + 1;
  if (at < CLOCK.day) return { day, night: false, into: at, left: CLOCK.day - at, phase: "day" };
  if (at < CLOCK.day + CLOCK.night) return { day, night: true, into: at - CLOCK.day, left: CLOCK.day + CLOCK.night - at, phase: "night" };
  return { day, night: true, into: at - CLOCK.day - CLOCK.night, left: len - at, phase: "prep" };
}
/** nobody moves: the countdown before the first morning, while the news is on between rounds, and once the match is over */
export const frozenAt = (tick: number): boolean => { if (!CLOCK.rounds && !CLOCK.start) return false; const p = timeOfDay(tick).phase; return (p === "ready" && (!holding() || CLOCK.pre > 0)) || p === "prep" || p === "over"; }; // (in the lobby you can run about)
/** seconds until scavenging stops (the end of this round's night): what the 60, 30 and 10 second warnings count */
export function scavengeLeft(tod: TimeOfDay): number { return tod.phase === "day" ? tod.left + CLOCK.night : tod.phase === "night" ? tod.left : 0; }
/** "DAY 2 · 1:07"; in a match "ROUND 2/6 · DAY · 1:07" */
export function clockText(tod: TimeOfDay): string {
  const s = Math.ceil(tod.left), time = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  if (!CLOCK.rounds) return `${tod.night ? "NIGHT" : "DAY"} ${tod.day} · ${time}`;
  if (tod.phase === "over") return "MATCH OVER";
  if (tod.phase === "sudden") return `SUDDEN DEATH · ${time}`;
  if (tod.phase === "ready" && holding()) return CLOCK.pre ? "TNN LIVE" : "WAITING TO START";
  if (tod.phase === "ready") return `GET READY · ${Math.ceil(tod.left)}`;
  return `ROUND ${tod.day}/${CLOCK.rounds} · ${tod.phase === "day" ? "DAY" : tod.phase === "night" ? "NIGHT" : "TNN"} · ${time}`;
}
