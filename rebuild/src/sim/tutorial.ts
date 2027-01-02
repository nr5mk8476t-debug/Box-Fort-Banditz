// RB43.3, RB43.5: WHAT THE SHOW BEFORE A MATCH SAYS, AND WHEN. SIXTY SECONDS, all of it: fifty of tutorial in seven scenes, one story (a bandit steals a television, nearly loses it, gets it home, banks it and is paid), and the last ten are the countdown (sim/preshow.ts). Every number in it is the game's own (read, never typed).
// The times are Blake's pack's (assets/audio/tnn60/cues.json; test/tutorial.test.ts holds this to it, line by line), in seconds from the start of the show. How each scene LOOKS is src/intro.ts; the words, the faces and the files are src/cues/manifest.json.
import { WEALTH } from "./wealth.js"; import { MATCH } from "./tune.js";
/** [the line in the cue sheet, when it starts (s, from the start of the show)] */
export type Line = readonly [string, number];
export interface SceneDef { id: "welcome" | "loot" | "police" | "bank" | "trade" | "rivals" | "win"; head: string; /** when it begins (s, from the start of the show) and how long it is */ from: number; secs: number; lines: readonly Line[]; /** [key, what it does]: the game's own keys */ keys: [string, string][] }
/** the keys of this game (main.ts reads the same codes; they can't be changed yet, and if that day comes this is the one place the tutorial asks) */
export const KEYS = { take: "E", walk: "W A S D", run: "SHIFT", punch: "CLICK", dodge: "Q", drop: "G", slide: "SHIFT + C" };
/** the whole show; the tutorial's part of it; the countdown's (s) */
export const SHOW = { all: 60, tutorial: 50, count: 10 } as const;
export const TUTORIAL = (): SceneDef[] => [
  { id: "welcome", head: "", from: 0, secs: 7, lines: [["t60.tnn_flash", 0], ["t60.welcome", 1.05], ["t60.anchor", 2.48], ["t60.mother", 5.61]], keys: [] },
  { id: "loot", head: "STEAL EVERYTHING!", from: 7, secs: 8, lines: [["t60.pockets", 7.15], ["t60.big_stuff", 9.16], ["t60.drag_home", 10.03], ["t60.removal_business", 11.19]], keys: [[KEYS.take, "take it"], [KEYS.walk, "drag big things home"]] },
  { id: "police", head: "DON'T GET CAUGHT!", from: 15, secs: 7, lines: [["t60.locals", 15.1], ["t60.run_dodge_slide", 16.94], ["t60.accommodation", 18.86]], keys: [[KEYS.run, "run"], [KEYS.dodge, "dodge"], [KEYS.slide, "slide"]] },
  { id: "bank", head: "GET IT HOME!", from: 22, secs: 7, lines: [["t60.bank_ten_seconds", 22.1], ["t60.beautiful", 26.36], ["t60.just_beautiful", 27.32]], keys: [["", `inside your fence for ${MATCH.bank} seconds`]] },
  { id: "trade", head: "GET PAID!", from: 29, secs: 8, lines: [["t60.trade_upgrade", 29.1], ["t60.look", 33.97], ["t60.property", 34.98]], keys: [[KEYS.take, "talk at a counter"]] },
  { id: "rivals", head: "TRUST NOBODY!", from: 37, secs: 5, lines: [["t60.rivals", 37.25], ["t60.gary", 39.86]], keys: [[KEYS.punch, "punch"]] },
  { id: "win", head: "BECOME FILTHY RICH!", from: 42, secs: 8, lines: [["t60.level_five", 42.1], ["t60.cash", 43.42], ["t60.win", 45.26], ["t60.final_bell", 46.34]], keys: [["", `level ${WEALTH.level} and $${WEALTH.cash.toLocaleString("en-US")} cash, both at once`]] },
];
export const tutorialSecs = (): number => TUTORIAL().reduce((n, s) => n + s.secs, 0);
/** which scene it is, and how far into it, `t` seconds after the show began (null: the tutorial is over) */
export function sceneAt(scenes: readonly SceneDef[], t: number): [number, number] | null { const T = Math.max(0, t); for (let i = 0; i < scenes.length; i++) if (T < scenes[i].from + scenes[i].secs) return [i, T - scenes[i].from]; return null; }
/** every line of the tutorial, in order */
export const LINES: readonly Line[] = TUTORIAL().flatMap((s) => s.lines);
/** every line the show can't do without */
export const NEEDS: readonly string[] = LINES.map((l) => l[0]);
