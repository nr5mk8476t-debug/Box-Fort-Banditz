// RB38.1: THE TRASHINGTON NEWS NETWORK'S ROUND-UP (Blake's brief, section 7), instead of a minute of menus. When the bell goes everybody stops, and for about half a minute BUCK BOXLEY tells the city what its bandits have been up to: a few
// real numbers each, one line that is TRUE, and an award or two when somebody has earned it. The HOST decides all of it, once, at the bell: who is on and in what order, every number, every word, when it starts and when the
// morning comes. Everybody's screen shows the same thing at the same tick. Nothing here changes what anybody owns.
import { LOOT, isBig } from "./loot.js";
import { FORT_NAMES } from "./forts.js";
import { plotBox } from "./square.js";
import type { Tally } from "./tally.js";
import type { Mood } from "../ui/buck.js";

/** seconds: the opening, each bandit, the countdown to the morning; and the most one bandit is given when somebody has left since */
export const SHOW = { /** (RB43.2: it was 2 and 5. "Time's up!" has to be finished, and then TNN's long jingle and his opening line) */ open: 7, each: 6, close: 4, cap: 7 };
/** how long the whole thing is, for this many bandits (31 seconds for four: RB43 gave everybody a second more, so that the camera can stop before it moves on). On your own there is nobody to read it to you, so it moves along. */
export const showSecs = (n: number): number => SHOW.open + Math.max(1, n) * (n <= 1 ? 6 : SHOW.each) + SHOW.close;
/** one bandit's bit. `line`: what BUCK says; `money`: what they took this round; `best`: the dearest thing they got home (a loot kind; -1: nothing, or it is locked away and nobody's business) */
export interface Report { slot: number; name: string; fort: string; level: number; /** (RB43) it went up this round */ up?: boolean; money: number; banked: number; kos: number; extra: [string, string]; best: number; line: string; mood: Mood; /** (RB43.1) BUCK says this one out loud: the recording (`line` is then word for word what he says) */ clip?: string }
export interface RoundAward { slot: number; title: string; why: string; icon: string }
/** `at`: the tick it starts on; `secs`: how long it is; `per`: seconds a bandit */
export interface Broadcast { round: number; rounds: number; at: number; secs: number; per: number; open: string; /** (RB43.1) the recording he opens with */ clip?: string; reports: Report[]; awards: RoundAward[]; close: string; /** who is richest, and the best fort */ lead: number }
export type Part = { part: "open" | "report" | "close"; i: number; /** seconds into this part, and left of the whole show */ t: number; left: number };
export function partAt(b: Broadcast, tick: number): Part {
  const s = (tick - b.at) / 60, left = Math.max(0, b.secs - s), n = b.reports.length;
  if (s < SHOW.open) return { part: "open", i: 0, t: Math.max(0, s), left };
  const i = Math.floor((s - SHOW.open) / b.per); if (i < n) return { part: "report", i, t: s - SHOW.open - i * b.per, left };
  return { part: "close", i: 0, t: s - SHOW.open - n * b.per, left };
}

/** (RB43, Blake: "allow a player to move around their own fort while their achievements are being showcased") whose turn it is to show off at this tick, or -1: not for the first moment, and stood still again just before the picture changes */
export function starOf(b: Broadcast | null | undefined, tick: number): number { if (!b || tick < b.at) return -1; const p = partAt(b, tick); return p.part === "report" && p.t > 0.35 && p.t < b.per - 0.4 ? b.reports[p.i].slot : -1; }
/** ... and they stay inside their own fence, whatever they jump off: no head start on the morning. Changes `m` in place */
export function penIn(f: { x: number; z: number }, m: { x: number; z: number; vx: number; vz: number }, pad = 0.75) { const b = plotBox(f); if (m.x < b.x0 + pad) { m.x = b.x0 + pad; m.vx = Math.max(0, m.vx); } if (m.x > b.x1 - pad) { m.x = b.x1 - pad; m.vx = Math.min(0, m.vx); } if (m.z < b.z0 + pad) { m.z = b.z0 + pad; m.vz = Math.max(0, m.vz); } if (m.z > b.z1 - pad) { m.z = b.z1 - pad; m.vz = Math.min(0, m.vz); } }

/** what a line may be about: this round's numbers, and nothing else */
export interface Facts { slot: number; name: string; r: Tally; money: number; worth: number; lost: number; level: number; cash: number; round: number; last: boolean; best: number; /** the rival they lifted from or floored most, if any */ others: string[] }
/** a thing's name as somebody would say it: "TAPE PLAYER (EATS TAPES)" is a tape player */
const plain = (k: number) => LOOT[k].name.replace(/\s*\(.*?\)/g, "").toLowerCase().replace(/\b(crt|dj|rc|vhs|tv|ii|iii)\b/g, (x) => x.toUpperCase());
const an = (k: number) => { const n = plain(k); return (/^(the|mr|mrs|sir|dr) /i.test(n) || /[^s]s$/i.test(n) ? "" : /^[aeiou]/i.test(n) ? "an " : "a ") + n; };
const num = (n: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n] ?? String(n);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1), $ = (n: number) => "$" + Math.round(n).toLocaleString("en-AU"), km = (m: number) => (m >= 1000 ? (m / 1000).toFixed(1) + " km" : Math.round(m / 10) * 10 + " metres");
/** [how newsworthy, when it is true, what he says, the face he pulls] */
type Line = [number, (f: Facts) => boolean, (f: Facts) => string, Mood];
const big = (f: Facts) => f.best >= 0 && isBig(f.best), rare = (f: Facts) => (f.best >= 0 ? LOOT[f.best].rarity : 0), id = (f: Facts) => (f.best >= 0 ? LOOT[f.best].id : "");
export const LINES: Line[] = [
  // the once-in-a-match things
  [10, (f) => rare(f) >= 4, (f) => `${f.name} got ${an(f.best)} home. I have been in news for thirty years and I have a mug.`, "shock"],
  [10, (f) => id(f) === "cement_mixer", (f) => `${f.name} has acquired a cement mixer. Nobody knows why.`, "suspicious"],
  [10, (f) => id(f) === "grand_piano", (f) => `${f.name} got a grand piano home without a van, a permit, or lessons.`, "shock"],
  [10, (f) => id(f) === "rubber_duck", (f) => `${f.name} was seen leaving with a rubber duck the size of a sofa. It looked happy to go.`, "thrilled"],
  [9, (f) => id(f) === "tax_goose", (f) => `${f.name} now owns the goose. The goose has not commented.`, "suspicious"],
  [9, (f) => f.r.legends >= 2, (f) => `${cap(num(f.r.legends))} legendary items in one round for ${f.name}. The rest of you should be ashamed.`, "thrilled"],
  [9, (f) => f.r.arrests >= 3, (f) => `Police have given ${f.name} a loyalty card. ${cap(num(f.r.arrests))} arrests, and the next one is free.`, "smug"],
  [9, (f) => f.r.arrests >= 1 && f.money + f.worth < 40, (f) => `${cap(num(f.r.arrests))} arrest${f.r.arrests === 1 ? "" : "s"}, ${$(f.money)} earned, and an outstanding commitment to absolutely nothing. ${f.name}, everybody.`, "sad"],
  [8, (f) => f.r.arrests === 2, (f) => `${f.name} was arrested twice. The second time, they brought their own handcuffs.`, "smug"],
  [6, (f) => f.r.arrests === 1, (f) => `Police describe ${f.name} as approximately one cardboard box tall, and already in custody once today.`, "smug"],
  [5, (f) => f.r.arrests === 1, (f) => `${f.name} had a short stay at the station. Two stars. The bench was firm.`, "smug"],
  // the floor
  [9, (f) => f.r.floor >= 40, (f) => `${f.name} spent ${Math.round(f.r.floor)} seconds of the round unconscious. Doctors call it a nap.`, "sad"],
  [8, (f) => f.r.floor >= 22, (f) => `${f.name} spent much of the round lying down. We hope they found what they were looking for.`, "sad"],
  [7, (f) => f.r.downs >= 5, (f) => `${f.name} was knocked over ${num(f.r.downs)} times. The pavement has asked for some space.`, "sad"],
  [6, (f) => f.r.downs >= 3 && f.r.kos === 0, (f) => `${cap(num(f.r.downs))} knock-downs for ${f.name}, all of them received.`, "sad"],
  [8, (f) => f.r.splats >= 2, (f) => `${f.name} was run over ${num(f.r.splats)} times. Drivers are asking for the bandit to be more visible.`, "panic"],
  [6, (f) => f.r.splats === 1, (f) => `${f.name} met a vehicle today, briefly and from underneath.`, "panic"],
  [8, (f) => f.r.ownGoal >= 1, (f) => `${f.name} was caught in a trap. Investigators say the trap belonged to ${f.name}.`, "suspicious"],
  [7, (f) => f.r.snared >= 2, (f) => `${f.name} set off ${num(f.r.snared)} pieces of home security. The sign did say.`, "smug"],
  // fists
  [9, (f) => f.r.kos >= 6, (f) => `${cap(num(f.r.kos))} knock-outs for ${f.name}. Witnesses are being very careful how they describe them.`, "panic"],
  [7, (f) => f.r.kos >= 4, (f) => `${f.name} floored ${num(f.r.kos)} people. ${f.name} says they all walked into it.`, "suspicious"],
  [6, (f) => f.r.kos >= 2 && f.r.downs >= 2, (f) => `${f.name} gave ${num(f.r.kos)} black eyes and took ${num(f.r.downs)} home. Good for the economy.`, "smug"],
  [4, (f) => f.r.kos === 1, (f) => `${f.name} won exactly one fight. It will be mentioned for years.`, "smug"],
  [8, (f) => f.r.bystanders >= 5, (f) => `${cap(num(f.r.bystanders))} pedestrians would like a word with ${f.name}. The word is "ow".`, "shock"],
  [5, (f) => f.r.bystanders >= 2, (f) => `${f.name} bumped into ${num(f.r.bystanders)} members of the public. None of them were asked.`, "suspicious"],
  // bins
  [9, (f) => f.r.searches >= 8 && f.best >= 0, (f) => `${f.name} punched ${num(f.r.searches)} bins and somehow still came home with ${an(f.best)}.`, "shock"],
  [9, (f) => f.r.searches >= 5 && f.r.coins < 12 && f.r.finds === 0, (f) => `${f.name} fought ${num(f.r.searches)} bins today. Despite considerable effort, the bins won.`, "sad"],
  [7, (f) => f.r.searches >= 6, (f) => `One bandit's rubbish is another bandit's retirement plan. ${f.name} went through ${num(f.r.searches)} lots of it.`, "suspicious"],
  [5, (f) => f.r.searches >= 3 && f.r.coins > 0, (f) => `${f.name} found ${$(f.r.coins)} by hitting street furniture. Economists are furious.`, "smug"],
  // raids
  [9, (f) => f.r.raids >= 3, (f) => `${f.name} visited the neighbours last night and left with ${num(f.r.raids)} of their things. They forgot to leave a card.`, "suspicious"],
  [7, (f) => f.r.raids >= 1, (f) => `${f.name} popped next door to borrow something. It has not been returned, because it was not borrowed.`, "suspicious"],
  [8, (f) => f.r.robbed >= 3, (f) => `${f.name} was burgled ${num(f.r.robbed)} times. The fort is made of cardboard. We did raise this.`, "sad"],
  [6, (f) => f.r.robbed >= 1, (f) => `Something is missing from ${f.name}'s fort tonight, apart from the roof insulation.`, "sad"],
  [7, (f) => f.r.caught >= 2, (f) => `${f.name}'s front garden flattened ${num(f.r.caught)} visitors. Lovely flowers, though.`, "smug"],
  // heavy things
  [8, (f) => f.r.bulky >= 3, (f) => `${f.name} moved ${num(f.r.bulky)} enormous objects by hand. A physiotherapist is standing by.`, "shock"],
  [7, (f) => big(f), (f) => `${f.name} dragged ${an(f.best)} the whole way home. Experts are still asking how it got through the door.`, "suspicious"],
  [5, (f) => f.r.banked >= 10, (f) => `${f.name} got ${num(f.r.banked)} things home. Experts are still investigating the size of those pockets.`, "suspicious"],
  // money
  [9, (f) => f.money >= 900, (f) => `${$(f.money)} in one round for ${f.name}. This network would like to be friends.`, "thrilled"],
  [7, (f) => f.money >= 450, (f) => `${f.name} made ${$(f.money)} today and paid tax on none of it.`, "smug"],
  [8, (f) => f.r.gear >= 250 && f.money < f.r.gear, (f) => `${f.name} spent ${$(f.r.gear)} on equipment and earned ${$(f.money)} with it. Barry says thank you.`, "smug"],
  [8, (f) => f.r.fort > 0 && f.level >= 5, (f) => `${f.name}'s fort has columns now. Cardboard columns, holding up cardboard. Magnificent.`, "thrilled"],
  [6, (f) => f.r.fort > 0, (f) => `${f.name} has moved up in the world, to ${cap(FORT_NAMES[f.level].toLowerCase())}. The council has not been told.`, "smug"],
  [5, (f) => f.r.scrapped >= 5, (f) => `${f.name} fed ${num(f.r.scrapped)} perfectly good things to Steve's shredder. Steve cried a little. Happy tears.`, "sad"],
  [6, (f) => f.lost >= 3, (f) => `The bell caught ${f.name} with ${num(f.lost)} things still in hand. They belong to the pavement now.`, "sad"],
  [5, (f) => f.lost >= 1 && f.lost < 3, (f) => `So close. ${f.name} was still holding the goods when the bell went.`, "sad"],
  [4, (f) => rare(f) === 3, (f) => `Local businesses confirm that ${an(f.best)} is missing. ${f.name} confirms that it isn't.`, "smug"],
  // getting about, and not getting about
  [6, (f) => f.r.metres >= 1900, (f) => `${f.name} ran ${km(f.r.metres)} this round. Mostly away from things.`, "panic"],
  [3, (f) => f.r.metres >= 1100, (f) => `${f.name} covered ${km(f.r.metres)} on foot. The shoes are cardboard too.`, "smug"],
  [8, (f) => f.r.metres < 60 && f.r.banked === 0, (f) => `${f.name} has barely moved. We're told this is a strategy.`, "suspicious"],
  [7, (f) => f.r.banked === 0 && f.money <= 0 && f.r.metres >= 200, (f) => `${f.name} went out all day and all night and came home with nothing. Fresh air, though.`, "sad"],
  [3, (f) => f.r.banked >= 3 && f.r.arrests === 0 && f.r.downs === 0, (f) => `A quiet, professional round from ${f.name}. We tried to get footage. They were gone.`, "suspicious"],
  [2, (f) => f.r.banked >= 1 && (f.r.banked > 1 || f.best >= 0), (f) => `${f.name} brought home ${f.r.banked === 1 ? an(f.best) : num(f.r.banked) + " things"} this round. The shops would like ${f.r.banked === 1 ? "it" : "them"} back.`, "smug"],
  [2, (f) => f.r.banked >= 1, (f) => `Local shops have asked ${f.name} to stop coming in. ${f.name} has asked them to restock.`, "smug"],
  [2, (f) => f.r.banked >= 1 && f.best >= 0, (f) => `The pick of ${f.name}'s round: ${an(f.best)}. Our viewers can judge.`, "smug"],
  [1, () => true, (f) => `${f.name} is still at large. Mostly because nobody is looking.`, "smug"],
  [1, () => true, (f) => `We asked ${f.name} for a comment. We got a glove over the lens.`, "suspicious"],
  [1, () => true, (f) => `${f.name} has asked to remain anonymous. Anyway, that's ${f.name}.`, "smug"],
  [1, () => true, (f) => `And ${f.name}. There is always ${f.name}.`, "sad"],
];
/** the truest, most newsworthy thing to say about them that nobody has heard yet this match (`used`: the lines already read out). `dice`: 0..1, to choose between two as good as each other */
export function lineFor(f: Facts, used: Set<number>, dice: number): { text: string; mood: Mood } {
  let list = LINES.map((l, i) => ({ l, i })).filter((x) => x.l[1](f)); const fresh = list.filter((x) => !used.has(x.i)); if (fresh.length) list = fresh;
  const top = Math.max(...list.map((x) => x.l[0])), near = list.filter((x) => x.l[0] >= top - 1), pick = near[Math.min(near.length - 1, Math.floor(dice * near.length))];
  used.add(pick.i); return { text: pick.l[2](f), mood: pick.l[3] };
}

const AWARDS: { title: string; key: (f: Facts) => number; from: number; why: (v: number, f: Facts) => string; icon: string }[] = [
  { title: "DUMPSTER DIVER", key: (f) => f.r.searches, from: 5, why: (v) => `Went through ${v} bins and boxes`, icon: "scrap" },
  { title: "PROFESSIONAL FLOOR INSPECTOR", key: (f) => Math.round(f.r.floor), from: 15, why: (v) => `${v} seconds spent lying down`, icon: "dizzy" },
  { title: "PUBLIC NUISANCE", key: (f) => f.r.arrests, from: 2, why: (v) => `Arrested ${v} times in one round`, icon: "cuffs" },
  { title: "HEAVY LIFTER", key: (f) => f.r.bulky, from: 2, why: (v) => `Got ${v} enormous things home`, icon: "slow" },
  { title: "STICKY FINGERS", key: (f) => f.r.raids, from: 2, why: (v) => `Lifted ${v} things from rivals' forts`, icon: "moon" },
  { title: "BAD INVESTMENT", key: (f) => (f.money < f.r.gear * 0.5 ? f.r.gear : 0), from: 200, why: (v, f) => `Spent ${$(v)} on equipment, made ${$(f.money)}`, icon: "bag" },
  { title: "FREQUENT FLYER", key: (f) => f.r.splats, from: 2, why: (v) => `Launched by traffic ${v} times`, icon: "car" },
  { title: "WRONG PLACE, WRONG TIME", key: (f) => (f.r.robbed && f.r.arrests ? f.r.robbed + f.r.arrests : 0), from: 2, why: (_v, f) => `Burgled ${f.r.robbed === 1 ? "once" : f.r.robbed + " times"} and arrested ${f.r.arrests === 1 ? "once" : f.r.arrests + " times"}`, icon: "warn" },
  { title: "CARDBOARD TYCOON", key: (f) => f.money, from: 400, why: (v) => `Made ${$(v)} in one round`, icon: "cash" },
];
/** at most one or two a round, only for something that really happened, never for a tie, and not the same one again and again (`given`: how often each has been handed out this match) */
export function roundAwards(all: Facts[], given: Map<string, number>, most = 2): RoundAward[] {
  const can = AWARDS.map((a, i) => { let who = -1, v = 0, level = false; for (const f of all) { const x = a.key(f); if (x > v) { v = x; who = f.slot; level = false; } else if (x === v) level = true; } return { a, i, who, v, level, times: given.get(a.title) ?? 0 }; })
    .filter((x) => x.who >= 0 && x.v >= x.a.from && !x.level).sort((x, y) => x.times - y.times || x.i - y.i), out: RoundAward[] = [];
  for (const x of can) { if (out.length >= most || x.times >= 2 || out.some((o) => o.slot === x.who)) continue; given.set(x.a.title, x.times + 1); out.push({ slot: x.who, title: x.a.title, why: x.a.why(x.v, all.find((f) => f.slot === x.who)!), icon: x.a.icon }); }
  return out;
}
/** two numbers that fit everybody, and one that is whatever they did most of */
export function extraFor(f: Facts): [string, string] {
  const r = f.r, list: [number, string, string][] = [[r.arrests * 3, "Arrests", String(r.arrests)], [r.raids * 2.5, "Lifted from rivals", String(r.raids)], [r.searches * 0.8, "Bins searched", String(r.searches)], [r.floor / 10, "Time on the floor", Math.round(r.floor) + " s"], [r.bulky * 2, "Huge things moved", String(r.bulky)], [r.metres / 700, "Distance run", km(r.metres)]];
  const best = list.reduce((a, b) => (b[0] > a[0] ? b : a)); return [best[1], best[2]];
}
export const OPENERS = ["Good evening. I'm Buck Boxley, and these are your criminals.", "This is TNN. Lock your doors. Actually, it's a bit late for that.", "Welcome back. Crime is up, and so are my ratings.", "You're watching TNN, the only network that hasn't been stolen.", "Good evening. If you own a shop, look away now."];
export const CLOSERS = ["Back to the streets. Try to look innocent.", "The shops have restocked. They never learn.", "That's the news. Mind how you go, and what you go with.", "More crime after this short sunrise.", "One round left. Whatever you were saving it for, this is it."];
