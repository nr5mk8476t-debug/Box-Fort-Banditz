// RB43.3: WHAT THE TUTORIAL SAYS, as data. Seven short scenes, one story: a bandit steals a television, nearly loses it, gets it home, banks it and is paid. Every number in it is the game's own (read, never typed). How each scene LOOKS is src/intro.ts.
import { WEALTH } from "./wealth.js"; import { MATCH } from "./tune.js";
export interface SceneDef { id: "welcome" | "loot" | "police" | "bank" | "trade" | "rivals" | "win"; /** the line in the cue sheet */ cue: string; head: string; /** how long (s): never less than the line takes */ secs: number; /** [key, what it does]: the game's own keys */ keys: [string, string][] }
/** the keys of this game (main.ts reads the same codes; they can't be changed yet, and if that day comes this is the one place the tutorial asks) */
export const KEYS = { take: "E", walk: "W A S D", run: "SHIFT", punch: "CLICK", dodge: "Q", drop: "G" };
export const TUTORIAL = (): SceneDef[] => [
  { id: "welcome", cue: "intro.welcome", head: "", secs: 7.6, keys: [] },
  { id: "loot", cue: "intro.loot", head: "STEAL EVERYTHING!", secs: 7.6, keys: [[KEYS.take, "take it. Small things go in a pocket"], [KEYS.walk, "drag big things home"]] },
  { id: "police", cue: "intro.police", head: "DON'T GET CAUGHT!", secs: 6.8, keys: [[KEYS.run, "run"], [KEYS.dodge, "dodge"]] },
  { id: "bank", cue: "intro.bank", head: "GET IT HOME!", secs: 7.4, keys: [["", `inside your fence, ${MATCH.bank} seconds`]] },
  { id: "trade", cue: "intro.trade", head: "SELL • SCRAP • CRAFT • BUY", secs: 9, keys: [[KEYS.take, "talk to whoever is behind a counter"]] },
  { id: "rivals", cue: "intro.rivals", head: "WATCH YOUR BACK!", secs: 5.6, keys: [[KEYS.punch, "punch"], ["", "hold it for a bigger one"]] },
  { id: "win", cue: "intro.win", head: "BECOME FILTHY RICH!", secs: 9.2, keys: [["", `fort level ${WEALTH.level} and $${WEALTH.cash.toLocaleString("en-US")} cash, both at once`]] },
];
/** every line the show can't do without */
export const NEEDS: readonly string[] = [...TUTORIAL().map((s) => s.cue), "ready.prompt", "ready.all"];
