// (RB30) WHAT EACH BANDIT REALLY DID, for the results at the end: counted by the host from the match's own events as they happen (never from what a
// player's machine says), and the silly awards given out for it. An award is only ever for something that was counted, and never for a nought.
import { isBig, LOOT } from "./loot.js";
import type { SimEvent } from "./sim.js";

export interface Tally {
  /** money from PENNY (with the bonus), and how much of it was the bonus; the most cash held at once */
  earned: number; bonus: number; peak: number;
  /** things sold, scrapped, and banked in the fort; the dearest thing banked (a loot kind, -1: none) */
  sold: number; scrapped: number; banked: number; best: number; legends: number;
  /** other bandits floored, times floored, times nicked, times flattened by a vehicle (or a piano), own traps stepped on, pedestrians hit */
  kos: number; downs: number; arrests: number; splats: number; ownGoal: number; bystanders: number;
  /** spent on the fort, and on gear and tricks */
  fort: number; gear: number;
  /** (RB32) things lifted from rivals' forts, and lost from their own */
  raids: number; robbed: number; /** (RB33) people their home security caught, and times they were caught */ caught: number; snared: number;
  /** (RB38.1, for the round-up on the news) bins and boxes gone through, what fell out of them (coins; things), enormous things got home, metres on foot, seconds on the floor */
  searches: number; coins: number; finds: number; bulky: number; metres: number; floor: number;
}
export const newTally = (): Tally => ({ earned: 0, bonus: 0, peak: 0, sold: 0, scrapped: 0, banked: 0, best: -1, legends: 0, kos: 0, downs: 0, arrests: 0, splats: 0, ownGoal: 0, bystanders: 0, fort: 0, gear: 0, raids: 0, robbed: 0, caught: 0, snared: 0, searches: 0, coins: 0, finds: 0, bulky: 0, metres: 0, floor: 0 });

/** count one event. `of(slot)`: that bandit's tally, if they are in the match */
export function count(e: SimEvent, of: (slot: number) => Tally | undefined) {
  const by = "by" in e ? of((e as { by: number }).by) : undefined;
  switch (e.t) {
    case "sold": if (by) { by.sold++; by.earned += e.cash; by.bonus += e.bonus ?? 0; } break;
    case "salvage": if (by) by.scrapped++; break;
    case "trade": if (by) { if (e.cash) { by.sold += e.count; by.earned += e.cash; by.bonus += e.bonus ?? 0; } else by.scrapped += e.count; } break;
    case "bank": if (by) for (const k of e.kinds) { by.banked++; if (isBig(k)) by.bulky++; if (LOOT[k].rarity === 4) by.legends++; if (by.best < 0 || LOOT[k].cash > LOOT[by.best].cash) by.best = k; } break;
    case "punch": if (e.ko && e.hit >= 0) { if (by) by.kos++; const v = of(e.hit); if (v) v.downs++; } break;
    case "hit": if (e.ko) { const v = of(e.p); if (v) v.downs++; if (e.p === e.by) { if (by) by.ownGoal++; } else if (by) by.kos++; } break;
    case "bowl": { const v = of(e.p); if (v) v.downs++; if (by) { by.kos++; if (e.both) by.downs++; } break; }
    case "trap": if (e.p >= 0) { const v = of(e.p); if (v) v.downs++; if (e.p === e.by) { if (by) by.ownGoal++; } else if (by) by.kos++; } break;
    case "splat": { const v = of(e.p); if (v) { v.splats++; v.downs++; } break; }
    case "npc": if (by) by.bystanders++; break;
    case "bust": { const v = of(e.p); if (v) v.arrests++; break; }
    case "snare": { if (e.what === "bell") break; const o = of(e.from), v = of(e.p); if (o) o.caught++; if (v) v.snared++; break; }
    case "raid": { if (by) by.raids++; const v = of(e.from); if (v) v.robbed++; break; }
    case "find": if (by && !e.again) { by.searches++; by.coins += e.coins; if (e.loot >= 0) by.finds++; } break;
    case "fort": if (by) by.fort += e.cost; break;
  }
}

export interface Award { slot: number; title: string; why: string; icon: string }
/** up to `most` awards: each for whoever did the most of it, nobody twice while somebody has none */
export function awards(players: { slot: number; tally: Tally }[], most = 4): Award[] {
  const n = (k: number, one: string, many = one + "s") => `${k} ${k === 1 ? one : many}`;
  const list: { key: (t: Tally) => number; from: number; title: string; why: (v: number, t: Tally) => string; icon: string }[] = [
    { key: (t) => (t.best >= 0 && LOOT[t.best].rarity === 4 ? LOOT[t.best].cash : 0), from: 1, title: "FINDERS KEEPERS", why: (_v, t) => `Got home with ${LOOT[t.best].name}`, icon: "star" },
    { key: (t) => t.caught, from: 2, title: "HOME SWEET HOME", why: (v) => `Their front yard flattened ${n(v, "visitor")}`, icon: "fort" },
    { key: (t) => t.snared, from: 3, title: "CAN'T READ A DOORMAT", why: (v) => `Walked into ${n(v, "trap")}`, icon: "dizzy" },
    { key: (t) => t.raids, from: 2, title: "THE NIGHT SHIFT", why: (v) => `Lifted ${n(v, "thing")} from other people's forts`, icon: "moon" },
    { key: (t) => t.robbed, from: 3, title: "OPEN HOUSE", why: (v) => `Burgled ${n(v, "time")}. Lovely about it`, icon: "home" },
    { key: (t) => t.arrests, from: 1, title: "ON FIRST NAME TERMS WITH THE SERGEANT", why: (v) => `Nicked ${n(v, "time")}`, icon: "cuffs" },
    { key: (t) => t.kos, from: 2, title: "PEOPLE PERSON", why: (v) => `Floored ${n(v, "bandit")}`, icon: "fist" },
    { key: (t) => t.splats, from: 2, title: "ROAD SAFETY AMBASSADOR", why: (v) => `Flattened ${n(v, "time")}`, icon: "car" },
    { key: (t) => t.ownGoal, from: 1, title: "OWN WORST ENEMY", why: (v) => `Caught by their own mischief ${n(v, "time")}`, icon: "peel" },
    { key: (t) => t.bystanders, from: 3, title: "MENACE TO THE PAVEMENT", why: (v) => `Bothered ${n(v, "pedestrian")}`, icon: "walker" },
    { key: (t) => t.scrapped, from: 5, title: "STEVE'S FAVOURITE", why: (v) => `Fed the shredder ${n(v, "thing")}`, icon: "scrap" },
    { key: (t) => t.sold, from: 10, title: "CAR BOOT SALE LEGEND", why: (v) => `Sold ${n(v, "thing")} that weren't theirs`, icon: "cash" },
    { key: (t) => t.downs, from: 4, title: "FLOOR INSPECTOR", why: (v) => `Checked the ground ${n(v, "time")}`, icon: "dizzy" },
    { key: (t) => t.gear, from: 1500, title: "ALL THE GEAR, NO IDEA", why: (v) => `Spent $${v.toLocaleString("en-AU")} at Barry's`, icon: "bag" },
    { key: (t) => t.bonus, from: 500, title: "PENNY'S PET", why: (v) => `$${v.toLocaleString("en-AU")} in bonuses`, icon: "bonus" },
  ];
  const out: Award[] = [], has = new Map<number, number>();
  for (const round of [0, 1]) for (const a of list) {
    if (out.length >= most || out.some((o) => o.title === a.title)) continue;
    let top: { slot: number; tally: Tally } | null = null, v = 0, level = false;
    for (const p of players) { const x = a.key(p.tally); if (x > v) { top = p; v = x; level = false; } else if (x === v) level = true; }
    if (!top || v < a.from || (level && players.length > 1) || (has.get(top.slot) ?? 0) > round) continue;
    has.set(top.slot, (has.get(top.slot) ?? 0) + 1); out.push({ slot: top.slot, title: a.title, why: a.why(v, top.tally), icon: a.icon });
  }
  return out;
}
