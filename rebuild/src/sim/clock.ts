// The match's clock (RB8, Blake: "3 minutes of day and 1 minute 30 for night time"). Day is for robbing shops; night is
// for raiding forts (later). It is worked out from the match's tick, so every player sees the same time with nothing
// extra sent: a 35 minute match is nearly eight days.
export const CLOCK = { day: 180, night: 90 };
export interface TimeOfDay { /** which day (1 = the first) */ day: number; night: boolean; /** seconds into this day or night, and left of it */ into: number; left: number }
export function timeOfDay(tick: number): TimeOfDay {
  const t = Math.max(0, tick) / 60, len = CLOCK.day + CLOCK.night, at = t % len, night = at >= CLOCK.day;
  const into = night ? at - CLOCK.day : at;
  return { day: Math.floor(t / len) + 1, night, into, left: (night ? CLOCK.night : CLOCK.day) - into };
}
/** "DAY 2 · 1:07" */
export function clockText(tod: TimeOfDay): string {
  const s = Math.ceil(tod.left);
  return `${tod.night ? "NIGHT" : "DAY"} ${tod.day} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
