// RB43.3, RB43.4: WHAT THE TUTORIAL IS, as data. Seven scenes, one story: a bandit steals a television, nearly loses it, gets it home, banks it and is paid. Every number in it is the game's own (read, never typed). How each scene LOOKS is src/intro.ts; what Buck says, and when each word of it comes, is src/cues/manifest.json.
// The lengths are made to fit HIM, and never the other way about: `secs` is at least `at` + the recording + a moment to breathe (test/tutorial.test.ts holds them to it).
import { WEALTH } from "./wealth.js"; import { MATCH } from "./tune.js";
export interface SceneDef { id: "welcome" | "loot" | "police" | "bank" | "trade" | "rivals" | "win"; /** the line in the cue sheet */ cue: string; head: string; /** how long (s) */ secs: number; /** his first word, this far into it (s) */ at: number; /** [key, what it does]: the game's own keys */ keys: [string, string][] }
/** the keys of this game (main.ts reads the same codes; they can't be changed yet, and if that day comes this is the one place the tutorial asks) */
export const KEYS = { take: "E", walk: "W A S D", run: "SHIFT", punch: "CLICK", dodge: "Q", drop: "G" };
export const TUTORIAL = (): SceneDef[] => [
  { id: "welcome", cue: "intro.welcome", head: "", secs: 20.4, at: 2.0, keys: [] },
  { id: "loot", cue: "intro.loot", head: "STEAL EVERYTHING!", secs: 20, at: 0.4, keys: [[KEYS.take, "take it. Small things go in a pocket"], [KEYS.walk, "drag big things home"]] },
  { id: "police", cue: "intro.police", head: "DON'T GET CAUGHT!", secs: 20, at: 0.4, keys: [[KEYS.run, "run"], [KEYS.dodge, "dodge"]] },
  { id: "bank", cue: "intro.bank", head: "GET IT HOME!", secs: 20.2, at: 0.4, keys: [["", `inside your fence, ${MATCH.bank} seconds`]] },
  { id: "trade", cue: "intro.trade", head: "SELL • SCRAP • CRAFT • BUY", secs: 24.1, at: 0.4, keys: [[KEYS.take, "talk to whoever is behind a counter"]] },
  { id: "rivals", cue: "intro.rivals", head: "WATCH YOUR BACK!", secs: 17.6, at: 0.4, keys: [[KEYS.punch, "punch"], ["", "hold it for a bigger one"]] },
  { id: "win", cue: "intro.win", head: "BECOME FILTHY RICH!", secs: 22.3, at: 0.4, keys: [["", `fort level ${WEALTH.level} and $${WEALTH.cash.toLocaleString("en-US")} cash, both at once`]] },
];
export const tutorialSecs = (): number => TUTORIAL().reduce((n, s) => n + s.secs, 0);
/** which scene it is, and how far into it, `t` seconds after the tutorial began (null: it is over) */
export function sceneAt(scenes: readonly SceneDef[], t: number): [number, number] | null { let at = Math.max(0, t); for (let i = 0; i < scenes.length; i++) { if (at < scenes[i].secs) return [i, at]; at -= scenes[i].secs; } return null; }
/** (RB43.4) "Today, FOUR ambitious young entrepreneurs": only heard when there are four of them. From, to (s, in the recording: both ends are in a silence), and what is written instead */
export const FOUR = { cue: "intro.welcome", gap: [7.5, 14.0] as const, says: "Today, some ambitious young entrepreneurs are competing to become the richest bandit in the city." };
/** every line the show can't do without */
export const NEEDS: readonly string[] = [...TUTORIAL().map((s) => s.cue), "ready.all"];
