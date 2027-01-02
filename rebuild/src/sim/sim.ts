// The rebuild's rules engine: small, deterministic, engine-free. The host runs it; tests run it headless.
//
//  - Movement is the shared, tested `stepMovement` (the same code predicts on each client).
//  - A thing you can steal follows ONE ownership state machine, and only this file moves it between states:
//        WORLD -> HELD or POCKET (one player) -> WORLD (dropped)
//        HELD or POCKET -> banked at your fort: the thing leaves the world and becomes a RECORD in your stash
//        a RECORD -> SOLD at the SELL stall (cash) or SALVAGED at your fort (materials). Never both.
//  - Simultaneous grabs are settled in a short FAIR WINDOW (Blake, RB1): grabs landing within it count as the same
//    moment; the closest hand wins, then a seeded coin. Exactly one owner, always.
//  - Every action carries the sender's sequence number and is applied at most once (no double rewards).
//  - RB5: a loose thing is a small physics body (the old game's tested `stepItem`: a bouncing sphere that goes to
//    sleep). THROWING and PUNCHING are actions like the rest: the host decides who was hit. A thing in the air has
//    no owner; it can be caught (grabbed) like anything else lying about.
import { Troublemaker } from "./troublemaker.js"; import { TROUBLING, duckFamily, type Trouble } from "./trouble.js"; import { wetHere } from "./wethere.js";
import { HOT, HOTS, NO_HOT, type HotNews } from "./hot.js";
import { pennyShut, recordAt, inReach, liftable, onShow, RAID, SAFE, type Lift } from "./raid.js";
import { GATES, LOCKPICK, atGate, gateLock, lockedTo, overLine, putOut, type Pass } from "./gates.js";
import { FIND, FINDS, findFace, GAGS, packBits, rollFind } from "./finds.js";
import { SNARES, SNARE_FX, SNARE_ROOM, STUCK, snareBit, snareCount, inFrame, onPatch, patchOf, stuckAt, type SnareId } from "./snares.js";
import { footClear, hauled, haulFrom, haulRest, haulStep, onWheels, roomFor, stepBig, type Haul } from "./haul.js";
import { snareWorth, PRIVATE_SALE, paysFor, saleValue, stashValue, fitsWant, goodsFrom, goodsOf, partsShort, partsWorth, wealthOf, worthOf } from "./wealth.js";
import { HostDesk, remarks } from "./buck.js"; import { Editor } from "./editor.js";
import { CLOSERS, extraFor, lineFor, OPENERS, penIn, roundAwards, SHOW, starOf, type Broadcast, type Facts as RoundFacts } from "./broadcast.js";
import { count, newTally, type Tally } from "./tally.js";
import { sanitizeInput, makeMoveState, groundHeightAt, stepMovement, type MoveInput, type MoveState } from "../../../shared/src/movement.js";
import { nearBoxes, footSd, type ArenaLayout } from "../../../shared/src/arena.js";
import { stepItem, type ItemBody } from "../../../shared/src/itemPhysics.js";
import { SIM_DT, SIM_HZ, PLAYER } from "../../../shared/src/constants.js";
import { PUNCH, THROW, SLIDE, STAFF, COPS, TASER, MATCH, FORT } from "./tune.js";
import { inPlot, fortFrame, FORT_MAX, PLOT , FORT_NAMES } from "./forts.js";
import { Cops, CopMode, type Cop, type CopEvent } from "./cops.js";
import { CarMode, Squad, policeSolids } from "./squad.js";
import { STATION, CELL, EVIDENCE, RELEASE } from "./station.js"; import { Impound, ownerLetter, type Held } from "./evidence.js";
import { Crane, contents, type CraneState, COST, SLING } from "./claw.js";
import { floorRects, toWorld, toPlan, toYaw } from "./shops.js";
import { timeOfDay, frozenAt, scavengeLeft, CLOCK, type Phase, type TimeOfDay } from "./clock.js";
import { GEAR, GEAR_FX, loadOn, pocketsWith, wearing, BIT, gearBit, TRICKS, TRICK_FX, SHOP_SIZE , TROLLEY, PUSHING, CHEST_ID, CHEST_LIFT, FORK_ID, FORK, DRIVING, LADEN, forkSolids, cartFits } from "./gear.js";
import { SLIP } from "./rules.js";
import { newLockRun, lockPress, type LockRun } from "../../../shared/src/lockpick.js";
import { PLACED, props, removeProp } from "./scene.js";
import { FORKLIFT, forkliftIn } from "./shops4.js";
import { HOIST, HOIST_CAR, hoistsIn, hoistY, hoistSettled, type HoistAt, type HoistState } from "./shops5.js";
import type { Solid } from "./rules.js";
import { AMP, PLAY, CRUSH, spotsIn, type SpotAt } from "./shops6.js";
import { LOOT_PLANS, OWN_CUT, STOCKING, cutOf, filled, type Stocking } from "./scarcity.js";
import { facing, fillAll, staples, STAPLES, rollSlot, slotOf, vacancies, bareShops, NOTHING, type Slot } from "./stockroll.js";
/** (RB18) where RIVET HARDWARE's forklift is at a tick (null on a map without the shop) */
const RIVET_SHOP = PLACED.find((s) => s.plan.id === "rivet");
export const forkliftWorld = (tick: number) => (RIVET_SHOP ? forkliftIn(RIVET_SHOP, tick) : null);
import { Staff, StaffMode, type StaffState, type StaffEvent } from "./staff.js";
import { YARD, LOOT_SPAWNS, yardArena, MAP, setFortLevel } from "./scene.js";
import { CARS, CAR_COUNT, BRAKE, Traffic, type CarAt, type PoliceAt } from "./cars.js";
import { onRoad } from "./city.js";
import { atCounter, SQUARE } from "./square.js";
import { Crowd, CROWD, CROWD_COUNT, type InTheWay, type WalkerAt } from "./crowd.js";
import { stepPlayer } from "./rules.js";
import { fitsPocket, autoPocket, isBig, LOOT, MATERIALS, DUCK, kindOf, mainMaterial, type Material } from "./loot.js";

export { SIM_DT, SIM_HZ };
export const MAX_PLAYERS = 4;
/** grabs this close together in time are "simultaneous" (ticks: 9 = 0.15 s) */
export const GRAB_WINDOW = 9;
/** the window stretches to cover the slowest player's connection (set by the host from measured round trips), up to 0.4 s */
export const GRAB_WINDOW_MAX = 24;
/** how far your hands reach (m, feet to item, on the ground plane) */
export const GRAB_REACH = 2.4;
/** how long before a banked thing is back on its shelf (s): the duck, and shop stock */
export const RESPAWN_S = 3;
export const RESTOCK_S = 45;
/** where a carried thing sits: in front of you, its base this far up */
export const CARRY_AT = { heave: { fwd: 0.8, up: 0.5 }, hands: { fwd: 0.55, up: 0.9 } };
const MAX_INPUTS_PER_TICK = 6;
const INPUT_ALLOWANCE = 24;

/** (RB37) the padded sling's number for the `wear` action (the gear is numbered from 1) */
export const WEAR_SLING = 90;
export const ItemState = { World: 0, Held: 1, Gone: 2, Pocket: 3 } as const;
export type ItemState = (typeof ItemState)[keyof typeof ItemState];

export interface SimItem {
  rebounded?: boolean; // only a hard return may hit the thrower
  id: number; kind: number; state: ItemState;
  /** the carrier's slot, or -1 */
  owner: number;
  /** y is the BASE of the thing (its model's origin); the physics ball's centre is `itemRadius` above it */
  x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number; spin: number;
  /** who threw it (their slot) while it can still hit someone, else -1; ticks since it was let go */
  by: number; air: number;
  homeX: number; homeY: number; homeZ: number;
  /** (RB23.0.1) the tick this thing came to rest in its carrier's own fort: it banks ten seconds after THAT, whatever else is carried (0 = not there) */
  fortAt?: number; /** (RB33.1) ... and whose fort that is: the count never carries over to somebody else's */ fortOf?: number;
  respawnT: number;
  /** (RB22.4) this individual thing's own number; and: it was banked out of a shop, so its place stays empty until the morning's restock */
  serial: number; sold?: boolean;
  /** (RB22.3b) it stands in a department's slot: its kind is rolled at each restock */
  slot?: Slot;
  /** still where it was put (on its shelf): no gravity */
  rest: boolean;
  /** (RB15) who last had it in their hands; the tick from which it is a trap underfoot (0 = it isn't one) */
  laidBy: number; armAt: number;
  /** riding in a shopping trolley (its id; 0 or missing = not) */
  cart?: number;
  /** (a BAG OF CONFISCATED GEAR) the gear in it: whoever picks it up puts it on */
  gear?: number;
  /** (RB39.5) the police claim it: in the evidence room, or on somebody who hasn't got it out of the building yet */
  held?: boolean;
  /** (RB37) has anybody had it off its shelf since it was put there; and was that at night? Decided once, by the host, the first time a hand is laid on it: nothing changes it afterwards but new stock */
  taken?: boolean; night?: boolean;
  /** (RB37) taken off a fort's shelf: whose, by whom, and when (while that is fresh it is the first thing to fall out of a pocket, and its owner is told where it is) */
  stolen?: { from: number; by: number; at: number };
  /** (RB32) a thing lifted from somebody's fort: lent out of the raid's own pool, so it never goes back on a shop's shelf */
  loan?: boolean;
  /** (RB38) it came out of a bin (finds.ts): out of a pool too, but the first hand on it counts as the first hand on anything */
  find?: boolean;
  /** the last tick anything about it changed (what the host needs to send) */
  moved: number;
}
/** A banked thing: no longer in the world, just a line in your stash. */
export interface Rec { /** (RB37) first taken at night: PENNY pays double for it */ night?: boolean; favourite?: boolean; /** (RB32) in the owner's safe: not on show, and nobody can lift it */ safe?: boolean; id: number; kind: number; /** (RB22.4) which individual thing it was: no two things in the match share one */ serial: number }
export interface SimPlayer {
  /** (RB43) was just on the television, running about in their own yard */ starred?: boolean;
  slot: number; name: string; move: MoveState;
  queue: MoveInput[]; allowance: number;
  ackSeq: number; actSeq: number;
  /** the item in your hands (0 = empty), and the contents of your pockets */
  held: number; pockets: number[];
  /** materials that went into a sling or a fort (the books must balance) */ matsUsed: Record<Material, number>; bank: Rec[]; mats: Record<Material, number>; cash: number;
  /** how badly the law wants you (0..5): shops that call it in raise it */
  heat: number;
  /** ticks left in the holding cell (0 = free) */
  jailT: number;
  /** (RB39.5) what was taken off them the last time they were nicked */ nicked?: { kinds: number[]; gear: number; why: string };
  /** (RB39.5) what they are wanted for: the last thing that put a star on them ("shop:tock", "hit", "rob", "fork", "vandal", "cop", "horn", "break") */ blame?: string; /** (RB39.5) the tick the police pick up the telephone (a shop has just rung about you) */ callAt?: number;
  /** the cell's lock, once you've started on it, and the tick its clock started */
  lock: LockRun | null; lockT0: number;
  /** (RB37) LOCKPICKS on them; the way in they have right now; whose gate `lock` is on (undefined: the cell's) and where they stood; the tick they may try a gate again */
  picks: number; pass: Pass | null; lockOn?: { fort: number; x: number; z: number }; pickAt: number;
  /** the tick they were first where they shouldn't be with no way in (0: they aren't) */ trespass: number;
  /** what is on its way into their stash: [item, kind, the tick it goes in] */ banking: [number, number, number][];
  /** the tick before which nothing more is reported about you */
  seenT: number;
  /** (RB15) what you've bought at the BUY stall (sim/gear.ts bits), and what you've spent there */
  gear: number; /** (RB37) every piece of gear that is theirs, on or off (`gear` is what they have on) */ owned: number; spent: number;
  /** (RB23.1) what they have paid to build their fort up */
  fortSpent: number;
  /** (RB30) what the materials that went into it are worth; which cash milestone the news has had (0..5); what they have done (for the results) */
  fortParts: number; mark: number; tally: Tally;
  /** the shopping trolley whose handle they have (its id; 0 = none) */
  pushing: number;
  /** (RB23.0) the tick their loot started going into the fort (0 = it isn't), and what they have banked this round ($) */
  /** (RB38.1) this round's own tally, what they had ever earned when it began, and what they had ever spent on gear */ round: Tally & { worth?: number }; roundFrom: number; roundGear: number;
  /** (RB38.1) still can't be floored for this long, though they gave their protection up (PUNCH.steady) */ steadyT: number;
  /** (RB38.1) where the thing they are hauling is, round them (sim/haul.ts) */ haul?: Haul;
  /** (RB38.1) the fist on its way is for this bin and nobody's nose (its number and one; 0 = an ordinary punch) */ searching?: number;
  /** (RB44) how long they have been standing at home with something in a pocket (steps) */ homeT?: number; bankAt: number; took: number; /** (RB33.1) how many loose things are banking on their plot */ lying: number;
  /** (RB32) what they are lifting from a rival's fort right now */ lift?: Lift | null;
  /** bumped whenever pockets, stash, materials or cash change (the host sends your inventory when it moves) */
  invRev: number;
  connected: boolean;
  claiming: number;
  /** ticks until the fist lands (0 = no punch on its way), where it was aimed, seconds until the next one */
  windAt?: number; heavySwing?: boolean;
  punchT: number; punchYaw: number; punchCd: number; throwCd: number; /** (RB20) the tick they can next use a spot on */ spotT: number;
  /** punches taken lately, and the seconds left before they're forgotten */
  hits: number; hitT: number;
  /** throws and punches waiting for the input they were made on (so the host throws from where YOU were) */
  deferred: { a: Action; until: number }[];
}
export type ActionKind = "evidence" | "favourite" | "crane" | "grab" | "pocket" | "drop" | "bank" | "sell" | "salvage" | "wind" | "punch" | "throw" | "pickStart" | "pick" | "buy" | "use" | "push" | "hoist" | "spot" | "fortUp" | "lift" | "safe" | "unsafe" | "wear" | "unwear" | "snare" | "gate" | "gateOff" | "craft" | "search";
/**
 * `item` is an item id for grab, a record id for sell and salvage (explicit, never by position).
 * A punch or a throw says where you were looking, how long you wound up (`c`, 0..1), and the number of the movement
 * input it was made on (`at`). A throw with empty hands and `pocket` set takes the last thing you pocketed.
 */
export interface Action { ids?: number[]; confirm?: boolean; seq: number; k: ActionKind; item?: number; yaw?: number; pitch?: number; c?: number; at?: number; pocket?: boolean; /** a lock-pick press: which pin, and when on the lock's own clock (s) */ pin?: number; t?: number }
export type SimEvent =
  | ({t:"crane";message:string} & CraneState)
  | { t: "grab"; item: number; kind: number; by: number; rivals: number[] }
  | { t: "lost"; item: number; p: number; to: number }
  | { t: "drop"; item: number; by: number; /** (RB44) set down at home, to bank by itself */ home?: boolean }
  | { t: "bank"; by: number; kinds: number[]; /** (RB38.1) what PENNY's price for them comes to, night prices and all, before any fort bonus */ worth: number }
  | { t: "sold"; by: number; kind: number; cash: number; /** (RB30) of which the fort's bonus */ bonus?: number; /** (RB42) and what a run on something added */ craze?: number }
  | { t:"trade"; by:number; count:number; cash:number; bonus?:number; parts:Partial<Record<Material,number>> }
  | { t: "salvage"; by: number; kind: number }
  | { t: "wear"; by: number; /** which (its bit) */ gear: number; on: boolean }
  | { t: "respawn"; item: number }
  | { t: "slip"; p: number }
  /** (RB38.2) what they were hauling caught on something, or went over an edge */
  | { t: "snag"; by: number; item: number; kind: number; why: "stuck" | "fell" }
  /** a fist is on its way (everyone sees the wind-up), then what it did: who it hit (-1 = nobody), or what it booted */
  | { t: "swing"; by: number; heavy?: boolean }
  | { t: "punch"; by: number; hit: number; ko: boolean; heavy?: boolean; strikes?: number; spilled?: number; /** (RB38.1) which way they went down (the look of it only: bean.ts FALLS) */ fall?: number; blocked: boolean; item: number }
  | { t: "throw"; by: number; item: number; kind: number; speed: number }
  /** a thrown thing hit a player; a thing hit the ground or a wall hard enough to hear */
  | { t: "hit"; ko?: boolean; item: number; kind: number; p: number; by: number; speed: number }
  | { t: "thud"; item: number; kind: number; speed: number }
  | { t: "bonk"; p: number }
  | { t: "bowl"; both?: boolean; by: number; p: number }
  /** shop staff: they saw you, they knocked it out of your hands, you punched one */
  | StaffEvent
  /** the police (RB12): a cop's doings, a bust (how many things went to the evidence room), a release */
  | CopEvent
  /** the cell's lock: a player starts on it (the lock's seed and the tick its clock starts), and what a press did */
  | { t: "lock"; p: number; seed: number; tick: number; /** (RB37) a fort's gate, not the cell */ gate?: number; tough?: boolean }
  | { t: "lockr"; p: number; r: "guard" | "solved" }
  /** (RB13) passers-by take fright (every machine starts them running at the same tick); a crime was seen and reported */
  | { t: "scare"; ids: number[]; tick: number }
  /** (RB38) somebody hit something you can search: `n` in the map's list. `loot` a kind or -1, `coins` in their hand, `gag` which surprise or -1; `again`: it was empty already */
  | { t: "find"; n: number; by: number; loot: number; coins: number; gag: number; again: boolean; /** (RB41) there IS something in it, and nowhere for it to come out */ stuck?: boolean }
  | { t: "seen"; p: number; why: "hit" | "rob" | "fork" | "vandal"; by: "cop" | "walker" | "staff" }
  /** (RB15) the BUY stall: somebody bought something (its number in GEAR); the morning's restock */
  | { t: "buy"; by: number; gear: number }
  | { t: "restock" }
  /** (RB22.4) morning: this many emptied shop shelves were filled again */
  | { t: "stocked"; n: number }
  /** (RB41) a shop has had a delivery (TNN says so, some mornings): the dearest thing in it */
  | { t: "delivery"; shop: number; kind: number }
  /** (RB42) something has started happening, or stopped; a thing has fallen off a lorry; a burst main, or the bear, has got somebody */
  | ({ t: "trouble"; how: "start" | "end" } & Trouble) | { t: "spill"; item: number; kind: number } | { t: "whoosh"; p: number } | { t: "bearhug"; p: number }
  /** (RB23.0) the match moves on: to the day, the night, the preparation or its end. `lost`: how many things each
   *  player was still carrying when scavenging stopped (they are gone); `took`: what each banked this round ($) */
  | { t: "phase"; to: Phase; round: number; lost?: number[]; took?: number[]; /** loose loot swept up at the bell */ swept?: number }
  | ({ t: "over" } & Over)
  /** (RB30) the news: this bandit has just got to a quarter, half, three quarters, nine tenths or all of the cash for the first time (1..5) */
  | { t: "rich"; slot: number; mark: number; level: number }
  /** (RB32) NIGHT RAIDS: somebody has their hands on a thing in `from`'s fort; they let go (or were made to); it is theirs to run with */
  /** (RB33) home security: one was fitted; one caught somebody (or rang) */
  | { t: "fitted"; slot: number; what: SnareId; cost: number }
  /** (RB37) a gate: somebody starts on its lock / picks it / makes a mess of it / gives up; their time is up; they are put out on the pavement */
  | { t: "gate"; how: "start" | "open" | "fail" | "off" | "shut" | "out"; p: number; fort: number }
  | { t: "pickgot"; by: number; how: "bought" | "found" | "made"; have: number }
  | { t: "snare"; what: SnareId; p: number; from: number; spilled: number }
  | { t: "lift"; by: number; from: number; kind: number }
  | { t: "liftoff"; by: number; from: number; kind: number; why: "moved" | "hit" | "gone" | "bell" | "shut" }
  | { t: "raid"; /** (RB37) the very thing, so its owner can be told where IT is */ item: number; by: number; from: number; kind: number; left: number }
  /** (RB35) THE WANTED THING: announced, taken (by somebody new), seen about, got home, gone at the bell */
  | ({ t: "hot"; how: "up" | "taken" | "dropped" | "seen" | "home" | "gone" } & HotNews)
  | { t: "sudden"; tied: number[]; secs: number; x: number; z: number }
  /** (RB31.2) two are FILTHY RICH in the same instant, to the dollar: the next to pull ahead wins */
  | { t: "deadheat"; tied: number[] }
  /** (RB22.6) the forklift: its driver is off it; somebody has driven it away; it is back at work */
  | { t: "fork"; how: "off" | "stolen" | "back"; by: number }
  /** (RB22.4b) a shop's prize was lifted from its cabinet: the shop announces it */
  | { t: "prize"; by: number; kind: number; shop: string }
  /** (RB15) the shopping trolley: something was put in one; one went over (punched by whom, or -1 and `car` = run into) */
  | { t: "stow"; by: number; item: number; kind: number; cart: number }
  | { t: "tip"; id: number; by: number; car: boolean; x: number; z: number }
  /** somebody took a bag of confiscated gear off the evidence shelf and put it on */
  | { t: "regear"; by: number; gear: number }
  /** (RB39.5) nothing at the hatch they could take (`left`: how much is in the back) */
  | { t: "hatch"; by: number; left: number; /** (RB41) nothing there; somebody got it first; no room for it; hands on a trolley */ why: "none" | "gone" | "full" | "push" }
  /** (RB15) DIRTY TRICKS: somebody went over on a peel or the marbles (laid by whom); a chicken was swung or a horn blown */
  | { t: "trap"; p: number; what: "peel" | "marbles"; by: number; cop: number }
  | { t: "use"; by: number; what: "chicken" | "horn"; hit: boolean; x: number; z: number }
  /** run over (RB9): which car */
  | { t: "splat"; p: number; car: number }
  /** (RB41) a driver has had enough */
  | { t: "hoot"; car: number }
  /** (RB19) a hoist's button was pressed: its car is on its way down (or up) */
  | { t: "hoist"; n: number; up: boolean; by: number }
  /** (RB23.1) a fort is being built up to level `to` (paid for by `by`); and, `FORT.build` seconds later, it stands */
  | { t: "fort"; slot: number; to: number; by: number; cost: number }
  | { t: "fortup"; slot: number; level: number }
  /** (RB19.1) the last wheel came off a car on the floor: it drops onto its brake discs */
  | { t: "sag"; n: number }
  /** (RB20) the music shop: an instrument was played; the lights were flicked; the big amp was turned up (it goes off on tick `go`) and went off */
  | { t: "play"; n: number; by: number; start?:number; won?:boolean }
  | { t: "lights"; shop: number; on: boolean; by: number }
  | { t: "amp"; n: number; by: number; go: number }
  | { t: "blast"; n: number; hit: number[] }
  /** a passer-by knocked over (RB10): which one, by whom, how, and the tick (every machine floors them at the same moment) */
  | /** (RB43.1) these pedestrians stand and wait: something is in their way */ { t: "wait"; ids: number[]; tick: number }
  | /** (RB43.1) BUCK BOXLEY, to everybody: which recording (sim/buck.ts), and which announcement of this match it is */ { t: "buck"; clip: string; n: number; tick: number; /** (RB43.3) a report from the one news desk (editor.ts): the tick it starts on, the last one worth starting it on, and how much it matters (1 breaking, 2 news, 3 for fun) */ at?: number; exp?: number; w?: 1 | 2 | 3 }
  | /** it isn't true any more: whoever hasn't begun it, don't */ { t: "buckoff"; n: number }
  | { t: "npc"; id: number; by: number; how: "punch" | "slide" | "trap"; tick: number; x: number; z: number };

/** A shopping trolley (RB15): 0 = not in the world yet, 1 = on its wheels, 2 = on its side. */
/** (RB23.0) how a player stands when the match ends: cash in hand, what their stash would sell for, and both */
/** (RB23.0.2) NET WORTH: cash, what the stash would sell for, what the materials are worth, and a share of the gear worn */
/** how a match ended. `how`: FILTHY RICH, time ran out (the richest), or THE GOLDEN DUCK; `secs`: how long it took; `tally`: what each bandit did, by slot */
export interface Over { scores: Score[]; winner: number; tied?: number[]; /** settled by THE GOLDEN DUCK */ duck?: boolean; how: "rich" | "time" | "duck"; secs: number; tally: Record<number, Tally>; levels: number[] }
export interface Score { slot: number; name: string; cash: number; stash: number; mats: number; gear: number; /** (RB23.1) what their fort cost */ fort: number; total: number }
export interface Trolley { /** (RB19) the mechanic's tool chest: things ride on its lid */ chest?: boolean; /** (RB22.6) RIVET's forklift with its driver off it; `r`: how wide it is to walk into */ fork?: boolean; r?: number; id: number; state: 0 | 1 | 2; x: number; y: number; z: number; yaw: number; pusher: number; tipT: number; vx: number; vz: number; load: number[]; moved: number }
/** Where a pushed trolley is: ahead of its pusher, pulled back toward them until it's clear of the walls. The host and the pusher's own machine both use this. */
export function trolleySpot(arena: ArenaLayout, x: number, y: number, z: number, yaw: number, out: { x: number; z: number } = { x: 0, z: 0 }): { x: number; z: number } {
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  out.x = x; out.z = z;
  for (let d = TROLLEY.ahead; d > 0.3; d -= 0.17) {
    const tx = x + sx * d, tz = z + sz * d;
    if (clearOf(arena, tx, y + 0.5, tz, TROLLEY.r)) { out.x = tx; out.z = tz; break; }
  }
  return out;
}
interface Claim { slot: number; dist: number }
interface Contest { item: number; closeTick: number; claims: Claim[] }

/** Is a ball of this size clear of every wall here? */
export function clearOf(arena: ArenaLayout, x: number, y: number, z: number, r: number): boolean {
  if (y - r < -0.01) return false;
  for (const b of nearBoxes(arena, x, z, r + 0.5)) {
    if (b.poly) { const q = Math.max(footSd(b, x, z).d, 0), dy = Math.max(Math.abs(y - b.y) - b.h / 2, 0); if (q * q + dy * dy < r * r) return false; continue; } // (RB23.1: its real outline)
    const dx = Math.max(Math.abs(x - b.x) - b.w / 2, 0), dy = Math.max(Math.abs(y - b.y) - b.h / 2, 0), dz = Math.max(Math.abs(z - b.z) - b.d / 2, 0);
    if (dx * dx + dy * dy + dz * dz < r * r) return false;
  }
  return true;
}
/** (RB23.1) the part of the line from (ox, oz) along (dx, dz) that is inside an outline (anticlockwise, as `polyBox` makes them): [from, to] as shares of the line, or null */
const CLIP = [0, 0];
export function clipPoly(poly: [number, number][], ox: number, oz: number, dx: number, dz: number): number[] | null {
  let t0 = 0, t1 = 1;
  for (let i = 0, n = poly.length; i < n; i++) {
    const a = poly[i], c = poly[i + 1 === n ? 0 : i + 1], nx = c[1] - a[1], nz = -(c[0] - a[0]); // (outward)
    const num = (ox - a[0]) * nx + (oz - a[1]) * nz, den = dx * nx + dz * nz;
    if (Math.abs(den) < 1e-12) { if (num > 0) return null; continue; }
    const t = -num / den;
    if (den < 0) { if (t > t0) t0 = t; } else if (t < t1) t1 = t;
    if (t0 > t1) return null;
  }
  CLIP[0] = t0; CLIP[1] = t1; return CLIP;
}
/** Is there a wall between these two points (at this height)? */
export function walled(arena: ArenaLayout, x0: number, z0: number, x1: number, z1: number, y: number): boolean {
  const dx = x1 - x0, dz = z1 - z0;
  for (const b of nearBoxes(arena, (x0 + x1) / 2, (z0 + z1) / 2, Math.sqrt(dx * dx + dz * dz) / 2 + 0.5)) {
    if (y < b.y - b.h / 2 || y > b.y + b.h / 2) continue;
    if (b.poly) { if (clipPoly(b.poly, x0, z0, dx, dz)) return true; continue; }
    let t0 = 0, t1 = 1;
    const slab = (o: number, d: number, lo: number, hi: number) => {
      if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
      let a = (lo - o) / d, c = (hi - o) / d;
      if (a > c) { const t = a; a = c; c = t; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      return t0 <= t1;
    };
    if (slab(x0, dx, b.x - b.w / 2, b.x + b.w / 2) && slab(z0, dz, b.z - b.d / 2, b.z + b.d / 2)) return true;
  }
  return false;
}
/**
 * Where a thing let go by this player starts (its BASE): `reach` metres along (dx, dy, dz) from height `fromY` at the
 * player, pulled back toward them until it's clear of the walls. So nothing is ever let go inside (or beyond) a wall.
 */
export function looseStart(arena: ArenaLayout, m: MoveState, kind: number, fromY: number, dx: number, dy: number, dz: number, reach: number): { x: number; y: number; z: number } {
  const r = itemRadius(kind), lim = arena.halfSize - 1;
  let x = m.x, y = Math.max(r, fromY), z = m.z;
  for (const d of [reach, reach * 0.6, reach * 0.3, 0]) {
    const cx = m.x + dx * d, cy = Math.max(r, fromY + dy * d), cz = m.z + dz * d;
    if (d === 0 || (clearOf(arena, cx, cy, cz, r) && !walled(arena, m.x, m.z, cx, cz, cy))) { x = cx; y = cy; z = cz; break; }
  }
  return { x: Math.max(-lim, Math.min(lim, x)), y: y - r, z: Math.max((arena.southZ ?? -lim) + 1, Math.min(lim, z)) };
}
/**
 * (RB22.4, Blake: "prevent picking up items through shelving or walls") Is something solid between an eye and a thing?
 * A straight line from the eye to just above the thing's base, tested against every solid box EXCEPT the ones the
 * thing itself stands in (a shelf holds its stock: you reach into it, not through it). The host and each player's
 * own machine ask the same question, so what is offered is what can be taken.
 */
export function sightBlocked(arena: ArenaLayout, ex: number, ey: number, ez: number, tx: number, ty: number, tz: number, camera = false, /** (RB39) railings are no wall to an eye */ rails = false): boolean {
  const dx = tx - ex, dy = ty - ey, dz = tz - ez;
  for (const b of nearBoxes(arena, (ex + tx) / 2, (ez + tz) / 2, Math.sqrt(dx * dx + dz * dz) / 2 + 0.5)) {
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y - b.h / 2, y1 = b.y + b.h / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, m = 0.08;
    if (b.poly) { // (RB23.1) a wall that isn't square to the map: its real outline. (Shelves are plain boxes: the rule below is theirs.)
      if (ey > y0 && ey < y1 && footSd(b, ex, ez).d < 0) { if (camera) return true; continue; }
      if (ty > y0 - 0.3 && ty < y1 + 0.3 && footSd(b, tx, tz).d < m) continue;
      const c = clipPoly(b.poly, ex, ez, dx, dz); if (!c) continue;
      let a0 = c[0], a1 = c[1];
      if (Math.abs(dy) < 1e-9) { if (ey < y0 || ey > y1) continue; }
      else { let p = (y0 - ey) / dy, q = (y1 - ey) / dy; if (p > q) { const t = p; p = q; q = t; } a0 = Math.max(a0, p); a1 = Math.min(a1, q); if (a0 > a1) continue; }
      return true;
    }
    if (rails && y0 > 1.9 && b.h < 1.2 && Math.min(b.w, b.d) < 0.12) continue;
    if (ex > x0 && ex < x1 && ez > z0 && ez < z1 && ey > y0 && ey < y1) { if (camera) return true; continue; }
    // What the thing stands IN or ON. On top of it, under it or leaning against it: this box isn't in the way (the
    // others still are). INSIDE it (a thing on a shelf: the shelf is one solid box) is the case that matters
    // (RB22.4b, the review: "steal through double-sided shelving"): you may reach in from the thing's OWN face, so
    // the line may run through the box only about as far as the thing sits back from its nearest face.
    let deep = -1;
    if (tx > x0 - m && tx < x1 + m && tz > z0 - m && tz < z1 + m && ty > y0 - 0.3 && ty < y1 + 0.3) {
      const within = tx > x0 && tx < x1 && tz > z0 && tz < z1 && ty > y0 && ty < y1 - 0.02;
      if (!within) continue;
      deep = Math.min(tx - x0, x1 - tx, tz - z0, z1 - tz) + REACH_IN;
    }
    let t0 = 0, t1 = 1, hit = true;
    for (const [o, d, lo, hi] of [[ex, dx, x0, x1], [ey, dy, y0, y1], [ez, dz, z0, z1]]) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { hit = false; break; } continue; }
      let a = (lo - o) / d, c = (hi - o) / d;
      if (a > c) { const t = a; a = c; c = t; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      if (t0 > t1) { hit = false; break; }
    }
    if (!hit) continue;
    if (deep < 0) return true;
    if ((t1 - t0) * Math.sqrt(dx * dx + dz * dz) > deep) return true; // (it's on the far side of this shelf)
  }
  return false;
}
/** how much further than a thing's own depth on its shelf a reach may pass through that shelf (m): room for reaching in at an angle */
export const REACH_IN = 0.3;
/** where a player's eye is, for reaching */
export const eyeOf = (m: MoveState): number => m.y + (m.slideT > 0 ? PLAYER.slideEyeHeight : m.crouching ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight);
/** the point of a thing that a reach is aimed at: a little above its base */
export const reachPoint = (kind: number, y: number): number => y + Math.min(0.3, LOOT[kind].size[1] / 2);
/** Everything about a throw the instant it leaves: the host uses this, and so does the thrower's own machine to show it at once. */
export function throwStart(arena: ArenaLayout, m: MoveState, kind: number, yaw: number, pitch: number, c: number) {
  const tier = LOOT[kind].carry, big = tier === "heave" || tier === "drag";
  const speed = throwSpeed(kind, c), d = throwDir(kind, yaw, pitch);
  const eye = m.y + (m.slideT > 0 ? PLAYER.slideEyeHeight : m.crouching ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight) - 0.15;
  // a heave leaves from your chest, an arm's length out; anything else from beside your head
  const o = looseStart(arena, m, kind, big ? m.y + 0.8 : eye, d.x, big ? 0 : d.y, d.z, big ? PLAYER.radius + itemRadius(kind) + 0.2 : THROW.reach);
  return { x: o.x, y: o.y, z: o.z, vx: d.x * speed + m.vx * THROW.inherit, vy: d.y * speed, vz: d.z * speed + m.vz * THROW.inherit, speed };
}

/** A small seeded generator (mulberry32): the same seed gives the same match on every machine. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NEUTRAL = (seq: number, m: MoveState): MoveInput => ({ seq, mx: 0, mz: 0, yaw: m.yaw, pitch: m.pitch, sprint: false, jump: false, crouch: false, dodge: false });
const noMats = (): Record<Material, number> => ({ wood: 0, metal: 0, electronics: 0, rubber: 0, luxury: 0, fabric: 0 });
const inRing = (m: MoveState, c: { x: number; z: number; r: number }) => { const dx = m.x - c.x, dz = m.z - c.z; return dx * dx + dz * dz <= c.r * c.r; };

/** A loose thing is a ball for collisions: half its height (so it rests with its base on the floor), within reason. */
export const itemRadius = (kind: number): number => Math.max(0.08, Math.min(0.45, LOOT[kind].size[1] / 2));
/** how hard a thrown thing hits (0..1): by how it's carried; (RB38.2) and what fills most of a pocket counts as much as something that needed a hand to itself used to */
export const heft = (kind: number): number => { const k = LOOT[kind]; return k.carry === "pocket" && k.size[0] * k.size[1] * k.size[2] > 0.006 ? THROW.mass.hands : THROW.mass[k.carry]; };
export const itemBounce = (kind: number): number => THROW.bounce[mainMaterial(LOOT[kind])] ?? 0.3;
/** how fast a throw leaves your hands: `c` is how long you wound up (0..1) */
export function throwSpeed(kind: number, c: number): number {
  const [lo, hi] = THROW.speed[LOOT[kind].carry];
  // Carry class supplies the weight band. Within it, smaller models leave faster.
  const span = Math.max(...LOOT[kind].size);
  const compact = 1 + 0.22 / (1 + 3 * span);
  return (lo + (hi - lo) * Math.max(0, Math.min(1, c))) * compact;
}
/** The way a throw goes: where you look, lobbed up a little. A two-handed heave always goes forward and up. */
export function throwDir(kind: number, yaw: number, pitch: number): { x: number; y: number; z: number } {
  const big = LOOT[kind].carry === "heave" || LOOT[kind].carry === "drag";
  const p = big ? 0.32 : Math.max(-1.4, Math.min(1.4, pitch)) + THROW.lob, c = Math.cos(p);
  return { x: Math.sin(yaw) * c, y: Math.sin(p), z: Math.cos(yaw) * c };
}

/** (RB38.1) what is never worth double, whenever it is first taken: the host's rule, and what the card on everybody's screen goes by */
export const neverDoubles = (it: { loan?: boolean; find?: boolean; kind: number }): boolean => !!it.loan && !(it.find && LOOT[it.kind].rarity < 4);

export class Sim {
  tick = 0;
  readonly arena: ArenaLayout;
  readonly players = new Map<number, SimPlayer>();
  readonly items: SimItem[] = [];
  private contests: Contest[] = [];
  /** the fair window right now, in ticks (GRAB_WINDOW..GRAB_WINDOW_MAX) */
  grabWindow = GRAB_WINDOW;
  private rng: () => number;
  private events: SimEvent[] = [];
  private nextRec = 1;
  /** the passers-by (RB10: they can be knocked over) */
  readonly crowd = new Crowd();
  /** (RB43.1) what BUCK BOXLEY tells the whole city */ readonly buck: HostDesk; /** (RB43.3) ... and the one who decides what is news, for everybody */ readonly editor: Editor; private newsSeen = 0; private tipN = 0;
  private walker: WalkerAt = { x: 0, z: 0, yaw: 0, down: false, speed: 0, look: 0 };
  private floor(i: number, by: number, how: "punch" | "slide" | "trap") {
    const w = this.crowd.at(i, this.tick, this.walker), x = w.x, z = w.z;
    if (!this.crowd.hit(i, this.tick)) return;
    this.events.push({ t: "npc", id: i, by, how, tick: this.tick, x, z });
    // (RB13) the others nearby take fright; and if one of them (or a cop) saw who did it, it's reported
    const near = this.fright(x, z, i), p = this.players.get(by);
    if (!p) return;
    let saw = near.some((j) => { const o = this.crowd.at(j, this.tick, this.walker); return !walled(this.arena, o.x, o.z, p.move.x, p.move.z, 1.3); });
    if (!saw) for (let j = 0; j < CROWD_COUNT && !saw; j++) { if (j === i) continue; const o = this.crowd.at(j, this.tick, this.walker); saw = !o.down && Math.hypot(o.x - x, o.z - z) < CROWD.witness && !walled(this.arena, o.x, o.z, p.move.x, p.move.z, 1.3); }
    const cop = this.cops.anySees(this, p);
    if (saw || cop >= 0) this.report(p, CROWD.heat, "hit", cop >= 0 ? "cop" : "walker");
  }
  /** Everyone on the pavement near (x, z) takes fright (the ones who did are returned; everybody is told). */
  private fright(x: number, z: number, not = -1, near = CROWD.scareNear): number[] {
    const ids: number[] = [];
    if (MAP !== "city") return ids;
    for (let j = 0; j < CROWD_COUNT; j++) {
      if (j === not) continue;
      const o = this.crowd.at(j, this.tick, this.walker);
      if (!o.down && Math.abs(o.x - x) < near && Math.abs(o.z - z) < near && this.crowd.scare(j, this.tick)) ids.push(j);
    }
    if (ids.length) this.events.push({ t: "scare", ids, tick: this.tick });
    return ids;
  }
  /** (RB22.5) A punch on one of a shop's staff: down they go, the shop reacts (staff.ts), the pedestrians nearby take
   *  fright, and (Blake: "+1 star if seen") it is reported if another member of staff, a pedestrian or a cop saw it. */
  private hitStaff(p: SimPlayer, st: StaffState) {
    const self = st.mode === StaffMode.Chase || st.mode === StaffMode.Gloat, x = st.x, z = st.z, staffSaw = this.staff.punched(this, st, p.slot);
    const near = this.fright(x, z);
    const walker = near.some((j) => { const o = this.crowd.at(j, this.tick, this.walker); return !walled(this.arena, o.x, o.z, p.move.x, p.move.z, 1.3); });
    const cop = this.cops.anySees(this, p);
    if ((!self && (staffSaw || walker)) || cop >= 0) this.report(p, CROWD.heat, "hit", cop >= 0 ? "cop" : staffSaw ? "staff" : "walker");
  }
  /** (the staff's `shove`) */
  /** `keep`: (RB43) he has had what he came for: nothing else falls out of their pockets */
  shove(slot: number, secs: number, keep = false): boolean { const p = this.players.get(slot); return !!p && this.knock(p, secs, false, keep); }
  /** Somebody saw that: heat goes up (not more than once every few seconds for the same player). */
  private report(p: SimPlayer, heat: number, why: "hit" | "rob" | "fork" | "vandal", by: "cop" | "walker" | "staff") {
    if (p.jailT > 0 || this.tick < p.seenT) return;
    p.seenT = this.tick + Math.round(CROWD.heatEvery * SIM_HZ);
    p.heat = Math.min(COPS.heatMax, p.heat + heat); p.blame = why; p.callAt = 0; p.invRev++;
    this.events.push({ t: "seen", p: p.slot, why, by });
  }
  /** the shops' keepers and guards (RB8) */
  readonly staff = new Staff();
  /** the police (RB12): made with the match (they need its walls) */
  readonly cops: Cops;
  /** the police cars (RB16) */
  readonly squad: Squad;
  /** A taser lands: flat on your back, and what you carry goes flying. False if nothing can floor you just now. */
  zap(slot: number): boolean {
    const p = this.players.get(slot);
    if (!p || !this.knock(p, TASER.down)) return false;
    p.move.vx *= 0.2; p.move.vz *= 0.2;
    return true;
  }
  night = false;
  /** (RB39.5) everything the police hold */
  readonly impound = new Impound(PLACED.find((s) => s.plan === STATION));
  /** in the back: out of the world, but not free for anybody else's use (`idle`) */
  private putBack(r: Held) { r.at = -1; this.impound.rev++; const it = this.item(r.item), h = this.impound.at; if (!it || !h) return; const [x, z] = toWorld(h, EVIDENCE.hatch.u, EVIDENCE.hatch.v); it.state = ItemState.Gone; it.owner = -1; it.cart = 0; it.by = -1; it.sold = false; it.respawnT = Infinity; it.rest = true; it.x = x; it.y = -20; it.z = z; it.vx = it.vy = it.vz = 0; it.spin = 0; it.fortAt = 0; it.armAt = 0; it.moved = this.tick; }
  /** put out whatever there is a place for, oldest first. The wanted thing never waits in the back: somebody has to be able to go after it */
  private evidenceOut() {
    const I = this.impound; for (const r of [...I.back].sort((a, b) => Number(b.item === this.hotItem?.id) - Number(a.item === this.hotItem?.id) || a.n - b.n)) { if (!r.item && r.sort === "gear") { const bag = this.bags.find((q) => this.idle(q)); if (bag) { r.item = bag.id; bag.gear = r.gear; bag.held = true; bag.laidBy = r.by; } } /* (its turn for a bag) */ const it = this.item(r.item); if (!it) continue; let at = I.room(r.sort);
      if (at < 0 && it === this.hotItem) { const make = I.records.find((q) => q.sort === r.sort && q.at >= 0); if (make) { at = make.at; this.putBack(make); } }
      if (at < 0) continue; const p = I.places[at]; r.at = at; I.rev++; it.state = ItemState.World; it.x = p.x; it.y = p.y; it.z = p.z; it.yaw = r.sort === "big" ? this.evidenceYaw(it.kind, p) : Math.PI / 2; it.rest = true; it.moved = this.tick; }
  }
  private evidenceYaw(kind: number, p: { x: number; z: number }): number { const s = LOOT[kind].size, along = toYaw(0, 1, this.impound.at!) + (s[0] > s[2] ? Math.PI / 2 : 0); /* (the long way of it down the bay) */ for (const a of [along, along + Math.PI, along + Math.PI / 2, along - Math.PI / 2]) if (footClear(this.arena, kind, p.x, 0, p.z, a, 0.03)) return a; return 0; }
  /** is anybody in the evidence room to see it done? */
  private watched(): boolean { return [...this.players.values()].some((p) => p.connected && p.jailT <= 0 && this.impound.inRoom(p.move.x, p.move.z)); }
  /** Each half second: what has been taken off its place is off the books; what has left the building is nobody's evidence; and with nobody in the room to see it happen, empty places are filled from the back. */
  private evidenceStep() {
    const I = this.impound; if (!I.at || this.tick % 30) return;
    for (const r of [...I.records]) { const it = this.item(r.item); if (!it || r.at < 0) continue; const p = I.places[r.at]; if (!it.held || it.state !== ItemState.World || it.cart || Math.abs(it.x - p.x) + Math.abs(it.z - p.z) > 0.05) { if (!it.gear) I.drop(r); else if (it.state !== ItemState.World || !this.watched()) this.putBack(r); } } // (a bag of gear knocked off the lockers is still a bag of gear: it is tidied away, when nobody is looking, and put out again)
    for (const it of this.items) if (it.held && !I.of(it.id)) { const by = it.owner >= 0 ? this.players.get(it.owner)?.move : it; if (it.state === ItemState.Gone || !by || !I.indoors(by.x, by.z)) { it.held = false; I.rev++; } }
    if (I.back.length && !this.watched()) this.evidenceOut();
  }
  /** what every player is told about it (the `held` message): whose each thing is by the staff's own rule, and what is in the back */
  heldNow(): { /** (RB41) what is in the back, in the order it came: [its number in the book, what it is (-1: gear), taken at night, the gear] */ l: [number, number, number, number][]; o: string; b: [number, number, number]; k: number; g: [number, number, number][] } {
    const I = this.impound, back = I.back, n = (s: string) => back.filter((r) => r.sort === s).length; let o = ""; for (const it of this.items) o += ownerLetter(this.staff.shopOf(it));
    return { l: back.slice(0, 24).map((r) => { const it = this.item(r.item); return [r.n, r.sort === "gear" ? -1 : it?.kind ?? 0, it?.night ? 1 : 0, r.gear]; }), o, b: [n("small"), n("gear"), n("big")], k: back.length ? (back[0].sort === "gear" ? -1 : this.item(back[0].item)?.kind ?? 0) : 0, g: I.records.filter((r) => r.sort === "gear" && r.at >= 0).map((r) => [r.item, r.by, r.gear]) };
  }
  /** (RB41) THE HATCH: ask for one thing by its number in the book (0: whatever is next). You get that thing or you are told why not; never something else. (It used to offer the first and hand over the first you had room for.) As taking anything else in there: if the
   *  guard sees, he minds. Gear goes straight on. */
  private hatch(p: SimPlayer, n = 0) {
    const I = this.impound, r = n ? I.back.find((q) => q.n === n) : I.back[0], no = (why: "none" | "gone" | "full" | "push") => { this.events.push({ t: "hatch", by: p.slot, left: I.back.length, why }); }; if (!r) return no(n ? "gone" : "none"); const it = this.item(r.item);
    if (r.sort === "gear") { I.drop(r); this.regear(p, r.gear); if (it) { it.gear = 0; this.spent(it); } return; }
    if (!it) return no("gone"); if (p.pushing) return no("push"); if (!this.canTake(p, it)) return no("full"); I.drop(r); this.unclaim(p);
    it.x = p.move.x; it.y = p.move.y; it.z = p.move.z; if (hauled(it.kind)) { const at = roomFor(this.arena, it.kind, p.move.x, p.move.y, p.move.z, p.move.yaw, 0.9); if (at) { it.x = at.x; it.z = at.z; it.yaw = at.yaw; } }
    it.owner = p.slot; it.rest = false; it.laidBy = p.slot; it.moved = this.tick; this.freeHands(p, it.kind);
    if ((autoPocket(it.kind) && p.pockets.length < this.pocketsOf(p)) || p.held !== 0) { it.state = ItemState.Pocket; p.pockets.push(it.id); } else { it.state = ItemState.Held; p.held = it.id; }
    p.invRev++; this.carry(p); this.events.push({ t: "grab", item: it.id, kind: it.kind, by: p.slot, rivals: [] }); this.staff.took(this, p.slot, it.id);
  }
  /** asking for one by number: only from in front of it, on your feet */
  private askHatch(p: SimPlayer, n: number) { const s = this.spotAt.find((q) => q.kind === "hatch"), m = p.move; if (!s || n <= 0 || m.knockT > 0 || p.jailT > 0 || this.tick < p.spotT || Math.hypot(m.x - s.x, m.z - s.z) > PLAY.reach || Math.abs(m.y - s.y) > 1.2) return; p.spotT = this.tick + Math.round(PLAY.every * SIM_HZ); this.hatch(p, n); }
  /** a bag of confiscated gear: you put it on (it replaces what you had of each sort). (RB37: it is yours now, and so is what you had on: anything your pockets are too full for stays off) */
  private regear(w: SimPlayer, gear: number) {
    w.owned |= gear; for (const bit of [...GEAR.map((_, i) => 1 << i), SLING]) if (gear & bit) { const next = wearing(w.gear, bit); if (w.pockets.length <= pocketsWith(next)) w.gear = next; }
    w.invRev++; this.gearRev++; this.carry(w); this.events.push({ t: "regear", by: w.slot, gear });
  }
  /** free to be used for something else: out of the world, and not because the police have it in the back */
  private idle(it: SimItem): boolean { return it.state === ItemState.Gone && !it.held && !this.impound.of(it.id); }
  /** (RB41) lying about, and nobody's in any way at all: the ONLY things that may be made way for. Not the police's (out on a shelf in the evidence room, where nobody comes for a minute and a half, was the one place this used to go wrong), not in a basket or on the
   *  forks, not on anybody's plot or on its way into a stash, not in the middle of being grabbed, not a bag of somebody's gear, not the wanted thing */
  private abandoned(it: SimItem): boolean { return it.state === ItemState.World && it.rest && it.owner < 0 && !it.held && !this.impound.of(it.id) && !it.gear && !it.cart && !it.fortAt && it !== this.hotItem && this.plotAt(it.x, it.z) < 0 && !this.contests.some((c) => c.item === it.id); }
  /** (RB39.5) nothing of what this thing was a moment ago: a new one, in the same place in the list. EVERY way a thing is used again goes through here */
  private renew(it: SimItem) { const r = this.impound.of(it.id); if (r) this.impound.drop(r); it.held = false; it.taken = it.night = false; it.gear = 0; it.stolen = undefined; it.fortAt = 0; it.fortOf = undefined; it.armAt = 0; it.by = -1; it.laidBy = -1; it.spin = 0; it.vx = it.vy = it.vz = 0; }
  walled(x0: number, z0: number, x1: number, z1: number, y: number) { return walled(this.arena, x0, z0, x1, z1, y); }
  /** Nicked: what you carry goes to the evidence room, your heat is wiped, and you're put in the holding cell. */
  bust(slot: number, cop: number) {
    const p = this.players.get(slot), st = PLACED.find((s) => s.plan === STATION);
    if (!p || !st || p.jailT > 0) return;
    this.unclaim(p);
    const ids = [p.held, ...p.pockets].filter((id) => id > 0), kinds = ids.map((id) => this.item(id)!.kind), gear = p.gear; p.nicked = { kinds, gear, why: p.blame ?? "" };
    // (RB39.5: everything they take is a RECORD first (sim/evidence.ts). Whether there is a place on a shelf for it, or a bag, changes nothing about whether they have it)
    p.held = 0; p.pockets = []; p.haul = undefined; p.invRev++;
    for (const id of ids) { const it = this.item(id)!; this.unload(it); it.owner = -1; it.held = true; this.putBack(this.impound.add(id, 0, slot, hauled(it.kind) ? "big" : "small")); }
    // (RB15, Blake: "Being nicked costs you your gear": it's bagged up and put with the rest. There were four bags, and the fifth bandit to be nicked with gear on kept it: a review's finding)
    if (gear) { p.owned &= ~gear; p.gear = 0; this.gearRev++; const bag = this.bags.find((q) => q.state === ItemState.Gone && !q.held); if (bag) { bag.gear = gear; bag.held = true; bag.laidBy = slot; } this.putBack(this.impound.add(bag?.id ?? 0, gear, slot, "gear")); }
    this.evidenceOut();
    this.carry(p);
    p.heat = 0; this.staff.forget(slot); p.punchT = 0; p.deferred.length = 0; p.queue.length = 0;
    const [cu, cv] = CELL.spots[slot % CELL.spots.length], [x, z] = toWorld(st, cu, cv), m = p.move;
    m.x = x; m.z = z; m.y = 0; m.vx = m.vy = m.vz = 0; m.knockT = 0; m.stumbleT = 0; m.slideT = 0; m.dodgeT = 0; m.mantleT = 0; m.grounded = true;
    p.hits = p.hitT = 0;
    p.jailT = Math.round(COPS.jail * SIM_HZ); p.lock = null;
    this.cops.callOff(this, slot);
    this.events.push({ t: "bust", p: slot, cop, lost: ids.length, kinds, gear });
  }
  /** Out of the cell: by the front doors (time served), or the back (the lock picked: still wanted). */
  setFree(slot: number, how: "served" | "picked") {
    const p = this.players.get(slot), st = PLACED.find((s) => s.plan === STATION);
    if (!p || !st || p.jailT <= 0) return;
    const [u, v] = how === "served" ? RELEASE.front : RELEASE.back, [x, z] = toWorld(st, u + (slot - 1.5) * 0.9, v), m = p.move;
    m.x = x; m.z = z; m.y = 0; m.vx = m.vy = m.vz = 0; m.grounded = true;
    p.jailT = 0; p.lock = null; p.queue.length = 0; p.invRev++;
    if (how === "picked") { p.heat = Math.max(p.heat, COPS.breakoutHeat); p.blame = "break"; }
    this.events.push({ t: "free", p: slot, how });
  }
  private body: ItemBody = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, spin: 0, resting: false };
  /** every reward ever given (tests check nothing is paid twice): cash from a sale, or materials from salvage */
  readonly ledger: { tick: number; slot: number; rec: number; kind: number; cash: number; salvaged: boolean; /** (RB42) and what a scrap boom put on top */ boom?: { m: Material; n: number } }[] = [];

  /** `stock: false` leaves the shops empty (tests that only want the duck). */
  constructor(readonly seed = 1, arena: ArenaLayout = yardArena(), stock = true, private readonly trafficEnabled = true) {
    this.editor = new Editor(makeRng(seed * 61 + 29), (r) => this.events.push({ t: "buck", clip: r.clip, n: r.n, tick: this.tick, at: r.at, exp: r.exp, w: r.w }), (n) => this.events.push({ t: "buckoff", n }));
    this.buck = new HostDesk(makeRng(seed * 53 + 11), (c, n) => { this.editor.busy(this.tick, c.ms / 1000 + 6); this.events.push({ t: "buck", clip: c.id, n, tick: this.tick }); }, (event, w, life, fits) => this.editor.tip(event, w, `desk:${event}:${++this.tipN}`, { after: 1, life, fits }));
    this.arena = arena;
    this.rng = makeRng(seed);
    this.stockRng = makeRng((seed ^ 0x5e1f) >>> 0);
    this.cops = new Cops(arena, YARD.half);
    this.squad = new Squad(this.cops);
    if (this.cops.list.length) { this.street = { clear: (ax, az, bx, bz) => this.cops.clear(ax, az, bx, bz) }; this.cops.guests.push(...this.staff.list.filter((s) => s.y < 1 && s.role !== "driver" && s.role !== "cashier")); }
    if (MAP === "city") this.crowd.at(0, 0, this.walker); // (RB30: everybody's day is worked out now, not in the middle of the match's first step: 120 ms)
    this.addItem(kindOf(DUCK), YARD.duckHome.x, groundHeightAt(YARD.duckHome.x, YARD.duckHome.z, arena.boxes, 50), YARD.duckHome.z);
    if (MAP === "city" && SQUARE) { const d = this.items[0]; d.state = ItemState.Gone; d.respawnT = Infinity; d.sold = false; } // (RB43: it isn't in the city until it is needed)
    const chestLoad: SimItem[] = [];
    // (RB31.2) the opening stock: every open place rolled at once, under each shop's caps
    const retail = MAP === "city" && stock, empty = retail ? vacancies(LOOT_SPAWNS, makeRng(seed ^ 0x395a)) : undefined, here = LOOT_SPAWNS.filter((l) => !empty?.has(l)), rolled = retail || LOOT_SPAWNS.some((l) => l.dept) ? fillAll(here, this.stockRng, retail ? (this.noPrize = bareShops(this.stockRng)) : undefined) : new Map<(typeof here)[number], number>();
    if (stock) for (const l of here) {
      const got = rolled.get(l), bare = got === NOTHING, it = this.addItem(bare ? l.kind : got ?? l.kind, l.x, l.y, l.z), slot = rolled.has(l) ? slotOf(l) : null;
      if (slot) { it.slot = slot; it.yaw = facing(slot, it.kind) ?? 0; this.places[l.shop] = (this.places[l.shop] ?? 0) + 1; }
      if (bare) { it.state = ItemState.Gone; it.sold = true; it.respawnT = Infinity; it.serial = 0; } // (RB39: nothing it may hold this morning. It is tried again with the morning's restock, like a place that was sold out of)
      if (l.shop === "bearly" && l.centre) this.crane?.stock.push(it);
      if (l.chest) chestLoad.push(it);
      if (l.hoist !== undefined) { // (a wheel on a car on a hoist: it rides with the car)
        const sh = PLACED.findIndex((s) => s.plan.id === l.shop), k = this.hoistAt.findIndex((h) => h.shop === sh && h.n === l.hoist);
        if (k >= 0) { this.riders.push({ it, k }); it.y = it.homeY = this.hoistAt[k].up0 ? HOIST.top : 0; it.yaw = this.hoistAt[k].yaw; }
      }
    }
    if(stock&&this.crane)for(const [name,u,v] of contents){
      const [x,z]=toWorld(this.crane.shop,u,v);
      this.crane.stock.push(this.addItem(kindOf(name),x,1,z));
    }
    if (retail) { this.scarceDice = makeRng((seed * 29 + 11) >>> 0); this.thin(); this.topUp(); }
    // (RB15) the weapons DIRTY TRICKS sells: a box of each, out of the world until somebody pays for one
    if (SQUARE && MAP === "city") for (let i = 0; i < GATES.found; i++) { this.pickDice = makeRng(this.seed * 23 + 9); const it = this.addItem(kindOf(LOCKPICK), 0, -20, 0); it.state = ItemState.Gone; it.respawnT = Infinity; this.loosePicks.push(it); }
    if (this.cops.list.length) for (let i = 0; i < 4; i++) { const it = this.addItem(kindOf("confiscated_gear"), 0, -20, 0); it.state = ItemState.Gone; it.respawnT = Infinity; this.bags.push(it); }
    if (YARD.buyPad) for (let i = 0; i < TROLLEY.pool; i++) this.trolleys.push({ id: i + 1, state: 0, x: 0, y: 0, z: 0, yaw: 0, pusher: -1, tipT: 0, vx: 0, vz: 0, load: [], moved: 0 });
    // (RB19) the mechanic's roller tool chest: a trolley that starts in his workshop with his tools on it
    { const sh = PLACED.find((s) => s.plan.chest);
      if (sh && this.trolleys.length === TROLLEY.pool) { const c = sh.plan.chest!, [x, z] = toWorld(sh, c.u, c.v), t: Trolley = { id: CHEST_ID, chest: true, state: 1, x, y: 0, z, yaw: toYaw(c.face[0], c.face[1], sh), pusher: -1, tipT: 0, vx: 0, vz: 0, load: [], moved: 0 };
        this.trolleys.push(t); this.cartsOut++; for (const it of chestLoad) this.stow(t, it); }
      // (RB29.2: his shop has been off the map since the roster changed, and with it, by accident, went the forklift, whose place in the list comes after the chest's. The place is kept.)
      else if (!sh && this.trolleys.length === TROLLEY.pool) this.trolleys.push({ id: CHEST_ID, chest: true, state: 0, x: 0, y: -20, z: 0, yaw: 0, pusher: -1, tipT: 0, vx: 0, vz: 0, load: [], moved: 0 }); }
    // (RB22.6) RIVET's forklift: a trolley nobody can see until its driver is knocked off it
    { const d = this.staff.list.find((st) => st.role === "driver");
      if (d && RIVET_SHOP && this.trolleys.length === TROLLEY.pool + 1) { this.driver = d; this.forkT = { id: FORK_ID, fork: true, r: FORK.r, state: 0, x: 0, y: 0, z: 0, yaw: 0, pusher: -1, tipT: 0, vx: 0, vz: 0, load: [], moved: 0 }; this.trolleys.push(this.forkT); } }
    if (this.matchOn && MAP === "city") for (let i = 0; i < RAID.pool; i++) { const it = this.addItem(kindOf("power_drill"), 0, -20, 0); it.state = ItemState.Gone; it.respawnT = Infinity; it.loan = true; this.loans.push(it); }
    if (this.matchOn && MAP === "city" && TROUBLING.on && CLOCK.rounds) this.trouble = this.makeTrouble();
    if (this.matchOn && MAP === "city") { const it = this.addItem(kindOf(HOTS[0].id), 0, -20, 0); it.state = ItemState.Gone; it.respawnT = Infinity; it.loan = true; this.hotItem = it; this.hotDice = makeRng(this.seed * 17 + 3); }
    if (this.finds.length) { this.findDice = makeRng(this.seed * 41 + 13); for (let i = 0; i < FIND.pool; i++) { const it = this.addItem(kindOf("lonely_sock"), 0, -20, 0); it.state = ItemState.Gone; it.respawnT = Infinity; it.loan = it.find = true; this.found.push(it); } }
    if (YARD.tricksPad) for (const t of TRICKS) for (let i = 0; i < t.stock + 2; i++) { const it = this.addItem(kindOf(t.loot), YARD.tricksPad.x, -20, YARD.tricksPad.z); it.state = ItemState.Gone; it.respawnT = Infinity; this.tricks.push(it); }
  }

  // ------------------------------------------------------------------------------------------------- NIGHT RAIDS (RB32: sim/raid.ts)
  /** spare things: one is lent out for each thing lifted from a fort, and comes back when that is banked or lost */
  private readonly loans: SimItem[] = [];
  // ------------------------------------------------------------------------------------------------- WHAT'S IN THERE? (RB38; the rules' reasons are in finds.ts)
  /** (for the simulator) where each banked thing came from: a shop, "street" (a bin) or "lorry" */ readonly origin = new Map<number, string>();
  readonly finds = YARD.finds ?? []; readonly searched: boolean[] = this.finds.map(() => false); findRev = 1; private findDice: () => number = () => 0; private readonly found: SimItem[] = []; private findAt: number[] = this.finds.map(() => -1e6); private findSerial = 800000;
  /** (RB41) what was found in a thing and couldn't come out (no room in front of it, or none anywhere): it is still in THERE, for the next fist on that one, whoever's. There was one of these for the whole city, so a jackpot stuck in a dumpster came out of the next bin
   *  anybody hit. Gone in the morning, with the rubbish */
  private readonly jammed = new Map<number, { loot: number; coins: number; gag: number }>(); /** (tests) */ stuckIn(n: number) { return this.jammed.get(n); }
  private rigged: { loot: number; coins: number; gag: number } | null = null; /** (tests and pictures) what the next one has in it */ rig(what: string | number) { this.rigged = typeof what === "number" ? { loot: -1, coins: 0, gag: what } : { loot: kindOf(what), coins: 0, gag: -1 }; }
  /** a fist lands: is there something here to search? The host's word on what comes out, once, for whoever's fist it was. (Two fists in one step: the first is served, the second hits an empty one) */
  /** (RB38.1) E on something you can search: the same fist, meant for THAT and nothing else. Whoever is standing about is left alone */
  private searchStart(p: SimPlayer, n: number) {
    const f = this.finds[n]; if (!f || !this.freeFist(p)) return; const m = p.move, [x, z] = findFace(f, m.x, m.z); if (Math.hypot(x - m.x, z - m.z) > PUNCH.reach + 0.3) return;
    p.windAt = undefined; p.heavySwing = false; p.punchCd = PUNCH.cooldown; p.punchT = Math.max(1, Math.round(PUNCH.windup * SIM_HZ)); p.punchYaw = Math.atan2(f.x - m.x, f.z - m.z); p.searching = n + 1;
    this.events.push({ t: "swing", by: p.slot, heavy: false });
  }
  private search(p: SimPlayer, only = -1): boolean {
    if (!this.finds.length) return false; const m = p.move; let n = -1, best = Infinity;
    for (let i = 0; i < this.finds.length; i++) { const s = this.finds[i]; if ((only >= 0 && i !== only) || Math.abs(s.x - m.x) > 3 || Math.abs(s.z - m.z) > 3) continue; const [x, z] = findFace(s, m.x, m.z), sc = this.inFist(p, x, m.y, z); if (sc >= 0 && sc < best) { best = sc; n = i; } }
    if (n < 0) return false; const s = this.finds[n], f = FINDS[s.kind], shut = this.matchOn && this.phase !== "day" && this.phase !== "night";
    if (this.searched[n] || shut) { if (this.tick - this.findAt[n] > FIND.again * SIM_HZ) { this.findAt[n] = this.tick; this.events.push({ t: "find", n, by: p.slot, loot: -1, coins: 0, gag: -1, again: true }); } return true; }
    const got = this.jammed.get(n) ?? this.rigged ?? rollFind(s.kind, this.findDice), loot = got.loot, it = loot >= 0 ? this.findRoom(LOOT[loot].rarity) : null; if (!this.jammed.has(n)) this.rigged = null;
    // (RB38.1: nowhere to put it, which takes sixty-odd good things left lying about at once: what was rolled is KEPT for the next fist, and it isn't searched. A find is never thrown away)
    if (loot >= 0 && !it) { this.jammed.set(n, got); this.findAt[n] = this.tick; this.events.push({ t: "find", n, by: p.slot, loot: -1, coins: 0, gag: -1, again: true, stuck: true }); return true; }
    // (RB38.2) something you would have to haul: it hops out onto clear floor in front, big enough for all of it, never into a wall or on top of anybody. With somebody in the way of every such place, it stays in there for the next go
    const room = it !== null && isBig(loot) ? this.findSpot(s, loot) : undefined; if (room === null) { this.jammed.set(n, got); this.findAt[n] = this.tick; this.events.push({ t: "find", n, by: p.slot, loot: -1, coins: 0, gag: -1, again: true, stuck: true }); return true; }
    this.jammed.delete(n); this.searched[n] = true; this.findAt[n] = this.tick; this.findRev++;
    if (it) { { const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), side = this.findDice() - 0.5, big = isBig(loot), a = big ? Math.sign(side) * 2.1 : side * 2.2; // (a big thing goes off to one side: straight out, it went through whoever had hit it)
      it.kind = loot; it.serial = ++this.serials; it.state = ItemState.World; it.owner = it.by = it.laidBy = -1; it.cart = 0; it.fortAt = 0; it.taken = it.night = false; it.stolen = undefined; it.x = s.x + fx * (f.r + LOOT[loot].size[2] / 2); it.z = s.z + fz * (f.r + LOOT[loot].size[2] / 2); it.y = f.h; it.yaw = s.yaw;
      it.vx = fx * FIND.out + fz * a; it.vz = fz * FIND.out - fx * a; it.vy = big ? FIND.up * 0.9 : FIND.up; it.spin = (this.findDice() * 2 - 1) * 7; it.air = 0; it.rebounded = false; it.rest = false; it.respawnT = Infinity; it.moved = this.tick;
      if (room) { it.x = room.x; it.z = room.z; it.yaw = room.yaw; it.y = 0.5; it.vx = it.vz = it.spin = 0; it.vy = 3.4; } } }
    // (RB38.1) a banana peel, a real one, out of the dirty tricks nobody has bought: it lands in front of the bin and lies in wait. None to spare, or somebody at a counter: old newspapers instead
    let gag = got.gag; if (GAGS[gag] === "peel") { const free = this.tricks.filter((t) => this.idle(t) && LOOT[t.kind].id === "trick_peel"), x = s.x + Math.sin(s.yaw) * (f.r + 1.0), z = s.z + Math.cos(s.yaw) * (f.r + 1.0), t = free[0]; if (free.length < 3 || walled(this.arena, s.x + Math.sin(s.yaw) * (f.r + 0.15), s.z + Math.cos(s.yaw) * (f.r + 0.15), x, z, 0.3)) gag = GAGS.indexOf("papers"); else { t.state = ItemState.World; t.owner = t.by = -1; t.laidBy = p.slot; t.cart = 0; t.x = x; t.z = z; t.y = 0; t.yaw = s.yaw; t.vx = t.vy = t.vz = 0; t.rest = true; t.armAt = this.tick + SIM_HZ; t.moved = this.tick; } }
    if (got.coins) { p.cash += got.coins; p.invRev++; this.ledger.push({ tick: this.tick, slot: p.slot, rec: ++this.findSerial, kind: 0, cash: got.coins, salvaged: false }); }
    this.events.push({ t: "find", n, by: p.slot, loot, coins: got.coins, gag, again: false });
    // the police: one who SEES you break into a vending machine minds; one who only hears the bang (after dark, or any time for a vending machine) comes to look
    const cop = f.minds ? this.cops.anySees(this, p) : -1; if (cop >= 0) { const c = this.cops.list.find((q) => q.id === cop)!; if (Math.hypot(c.x - m.x, c.z - m.z) < f.minds) this.report(p, 1, "vandal", "cop"); }
    if (f.hears && (f.minds || this.phase === "night")) this.cops.hearken(s.x, s.z, f.hears);
    return true;
  }
  /** where a big thing out of this bin can stand: in front of it, all of it clear, on nobody and on nothing else that is lying there */
  findSpot(s: { x: number; z: number; yaw: number; kind: keyof typeof FINDS }, loot: number): { x: number; z: number; yaw: number } | null {
    const S = LOOT[loot].size, r = Math.hypot(S[0], S[2]) / 2, d = FINDS[s.kind].r + 0.25, x = s.x + Math.sin(s.yaw) * d, z = s.z + Math.cos(s.yaw) * d;
    const near = this.items.filter((i) => i.state === ItemState.World && isBig(i.kind) && Math.abs(i.x - x) < 5 && Math.abs(i.z - z) < 5);
    return roomFor(this.arena, loot, x, 0, z, s.yaw, 0.3, (px, pz) => Math.hypot(px - s.x, pz - s.z) > FINDS[s.kind].r + Math.min(S[0], S[2]) / 2 && ![...this.players.values()].some((q) => Math.hypot(q.move.x - px, q.move.z - pz) < Math.min(r, 0.9) + PLAYER.radius) && !near.some((i) => Math.hypot(i.x - px, i.z - pz) < r + 0.4));
  }
  /** (RB38, StaffHost) a shop's bell: the nearest policeman on his beat comes to see */
  /** (RB39) between an eye and a spot: floors, walls, stairs */
  blocked(ex: number, ey: number, ez: number, tx: number, ty: number, tz: number): boolean { return sightBlocked(this.arena, ex, ey, ez, tx, ty, tz, false, true); }
  between(ex: number, ey: number, ez: number, tx: number, ty: number, tz: number): boolean { return sightBlocked(this.arena, ex, ey, ez, tx, ty, tz); }
  /** (RB39) somebody has a wanted player in plain view: the police know where they are, and nothing cools */
  spotting(slot: number) { const k = this.cops.known[slot], p = this.players.get(slot); if (!k || !p || p.heat <= 0) return; k.x = p.move.x; k.z = p.move.z; k.seen = this.tick; }
  bell(x: number, z: number): boolean { return this.cops.hearken(x, z, 70); }
  /** somewhere to put it: a spare one, or the oldest that has lain about untouched with nobody near */
  private findRoom(rarity: number): SimItem | null {
    const free = this.found.find((i) => this.idle(i)); if (free) return free; let old: SimItem | null = null;
    // (RB38.1: not one on anybody's plot, waiting to be banked or not; and rare things and better are never made way for)
    for (const i of this.found) if (this.abandoned(i) && this.tick - i.moved > FIND.keep * SIM_HZ && LOOT[i.kind].rarity < 2 && (!old || i.moved < old.moved) && ![...this.players.values()].some((q) => Math.hypot(q.move.x - i.x, q.move.z - i.z) < 12)) old = i;
    if (old || this.found.length >= FIND.most - (rarity >= 3 ? 0 : FIND.spare)) return old;
    const it = this.addItem(kindOf("lonely_sock"), 0, -20, 0); it.state = ItemState.Gone; it.respawnT = Infinity; it.loan = it.find = true; this.found.push(it); return it;
  }
  /** morning: most of what was searched has been filled again */
  private refillFinds() { let n = 0; this.jammed.clear(); for (let i = 0; i < this.searched.length; i++) if (this.searched[i] && this.findDice() < FIND.refill) { this.searched[i] = false; n++; } if (n) this.findRev++; }
  get findBits(): string { return packBits(this.searched); }
  /** (RB35) THE WANTED THING: what everyone has been told (it moves on `hotRev`), the one item it is made of, and the order they come in */
  hot: HotNews = { ...NO_HOT }; hotRev = 1; private hotItem: SimItem | null = null; private hotNext = 0; private hotDice = makeRng(1); private hotOrder: number[] = [];
  private hotSay(how: "up" | "taken" | "dropped" | "seen" | "home" | "gone") { this.hotRev++; this.events.push({ t: "hot", how, ...this.hot }); }
  /** clear floor in one of the shops, away from the door and the shelves, that can be walked to, with room round it to be chased. Every shop has its turn before any has another (RB35.1) */
  private hotPlace(): { shop: number; x: number; z: number } | null {
    const r = this.hotDice, was = this.hot.shop;
    if (!this.hotShops.length) { this.hotShops = PLACED.map((_, i) => i).filter((i) => !PLACED[i].plan.civic).map((i) => [r(), i]).sort((a, b) => a[0] - b[0]).map((a) => a[1]); if (this.hotShops.length > 1 && this.hotShops.at(-1) === was) this.hotShops.unshift(this.hotShops.pop()!); }
    for (let n = this.hotShops.length; n > 0; n--) { const i = this.hotShops.pop()!, s = PLACED[i], fl = floorRects(s.plan), d = s.plan.doors[0], [dx, dz] = toWorld(s, d.at, -1);
      for (let k = 0; k < 200; k++) { const q = fl[Math.floor(r() * fl.length)], u = q.u + 1 + r() * Math.max(0, q.w - 2), v = q.v + 1 + r() * Math.max(0, q.d - 2); if (Math.hypot(u - d.at, v) < 5) continue;
        const [x, z] = toWorld(s, u, v); if (!this.cops.free(x, z) || !clearOf(this.arena, x, 0.9, z, 0.6) || !this.cops.together(x, z, dx, dz) || this.items.some((o) => o.state === ItemState.World && Math.abs(o.x - x) < 0.8 && Math.abs(o.z - z) < 0.8)) continue;
        let room = 0; for (let a = 0; a < 8; a++) if (this.cops.free(x + Math.sin(a * 0.785) * 1.4, z + Math.cos(a * 0.785) * 1.4)) room++; if (room < 4) continue; // (a corner nobody can get round isn't a chase)
        return { shop: i, x, z }; } }
    return null;
  }
  private hotShops: number[] = []; private hotWhen = 0; private hotDay = 0; /** the last sighting; the last time new hands were announced; who everyone was last told has it (-1: nobody); since when it has lain about */ private hotSeen = 0; private hotTold = 0; private hotWho = -1; private hotLies = 0; private hotOwed = false;
  /** roughly where it is, now */
  private hotLook(it: SimItem) { const h = this.hot, at = it.owner >= 0 ? this.players.get(it.owner)!.move : it, a = this.hotDice() * 6.283, d = Math.sqrt(this.hotDice()) * HOT.rough; this.hotSeen = h.at = this.tick; this.hotOwed = false; h.x = at.x + Math.sin(a) * d; h.z = at.z + Math.cos(a) * d; }
  private hotStep(tod: TimeOfDay) {
    const it = this.hotItem, h = this.hot; if (!it) return;
    if (tod.phase === "day" && this.hotDay !== tod.day) { this.hotDay = tod.day; this.hotWhen = HOT.after[0] + this.hotDice() * (HOT.after[1] - HOT.after[0]); }
    if (tod.phase === "day" && this.hotNext !== tod.day && tod.day >= HOT.from && tod.into >= this.hotWhen) { this.hotNext = tod.day; if (scavengeLeft(tod) < HOT.least || !this.idle(it)) return; const at = this.hotPlace(); if (!at) return;
      if (!this.hotOrder.length) this.hotOrder = HOTS.map((_, i) => i).sort(() => this.hotDice() - 0.5); const w = HOTS[this.hotOrder.pop()!];
      this.renew(it); it.kind = kindOf(w.id); it.serial = ++this.serials; it.state = ItemState.World; it.x = it.homeX = at.x; it.z = it.homeZ = at.z; it.y = it.homeY = 0; it.yaw = 0; it.vx = it.vy = it.vz = 0; it.spin = 0; it.by = it.owner = it.laidBy = -1; it.rest = true; it.cart = 0; it.fortAt = 0; it.moved = this.tick;
      this.hot = { state: 1, kind: it.kind, shop: at.shop, by: -1, x: at.x, z: at.z, at: this.tick }; this.hotWho = -1; this.hotSay("up"); return; }
    if (h.state !== 1 && h.state !== 2) return;
    const cart = it.cart ? this.trolleys[it.cart - 1] : undefined, by = it.owner >= 0 ? it.owner : cart ? cart.pusher : -1;
    if (h.state === 1) { if (by < 0) return; h.state = 2; h.by = this.hotWho = by; this.hotTold = this.tick; this.hotLook(it); this.hotSay("taken"); return; }
    // (RB35.1) who has it is always true, at once; so is where it was last seen, near enough. SAYING so waits for the scuffle to settle
    if (by !== h.by) { h.by = by; this.hotRev++; if (by < 0) this.hotLies = this.tick; this.hotOwed = true; }
    if (this.hotOwed && this.tick - this.hotSeen >= HOT.fresh * SIM_HZ) { this.hotLook(it); this.hotRev++; } // (too soon after the last? Then as soon as it isn't)
    if (by >= 0 && by !== this.hotWho && this.tick - this.hotTold >= HOT.hush * SIM_HZ) { this.hotWho = by; this.hotTold = this.tick; this.hotSay("taken"); return; }
    if (by < 0 && this.hotWho >= 0 && it.rest && this.tick - this.hotLies >= HOT.lying * SIM_HZ && this.tick - this.hotTold >= HOT.hush * SIM_HZ) { this.hotWho = -1; this.hotTold = this.tick; /* (RB43: "it is lying in the road" counts as news too: five seconds between any two) */ this.hotSay("dropped"); return; }
    if (this.tick - this.hotSeen >= HOT.every * SIM_HZ) { this.hotLook(it); this.hotSay("seen"); }
  }
  /** it is in somebody's stash: the reward, once */
  private hotHome(p: SimPlayer) { const h = this.hot; if (h.state !== 2 && h.state !== 1) return; h.state = 3; h.by = p.slot; p.cash += HOT.bounty; this.ledger.push({ tick: this.tick, slot: p.slot, rec: 700000 + this.hotNext, kind: h.kind, cash: HOT.bounty, salvaged: false }); this.hotSay("home"); }
  /** goes up when somebody starts or stops lifting, or a night's count changes: everyone is told (the `raids` message) */
  raidRev = 1;
  /** how many things have gone from each fort tonight */
  readonly raided: number[] = YARD.forts.map(() => 0);
  /** put things straight into a stash (solo: so there is something on the dummy's shelves to practise on) */
  stockUp(slot: number, kinds: readonly number[], upTo: number) { const p = this.players.get(slot); if (!p) return; for (const kind of kinds) { if (p.bank.length >= upTo) break; p.bank.push({ id: this.nextRec++, kind, serial: ++this.serials }); } p.invRev++; this.stashRev++; }
  /** E on something on a rival's shelf: `ids` = whose fort, which place on show, and what the thief saw there */
  private liftStart(p: SimPlayer, a: Action) {
    const [from, n, kind] = Array.isArray(a.ids) ? a.ids : [], q = this.players.get(from), f = YARD.forts[from], m = p.move;
    if (!this.matchOn || (this.phase !== "night" && this.phase !== "day") || MAP !== "city" || !this.letIn(p, from) || !q || !f || from === p.slot || !q.connected || p.lift || p.jailT > 0 || m.knockT > 0 || p.pushing || p.claiming) return;
    if (this.raided[from] >= RAID.perNight || this.fortJobs.some((j) => j.slot === from) || !this.loans.some((it) => this.idle(it))) return;
    const shown = liftable(this.fortLv[from], from, f, onShow(q.bank)), at = shown[n], rec = recordAt(shown, n, q.bank);
    if (!at || !rec || at.kind !== kind || !inReach(m.x, m.y, m.z, at.at, kind) || !this.hasRoom(p, kind)) return;
    if (sightBlocked(this.arena, m.x, eyeOf(m), m.z, at.at.x, reachPoint(kind, at.at.y), at.at.z)) return; // (not through the fort's wall)
    for (const o of this.players.values()) if (o.lift && o.lift.rec === rec.id) return; // (no two thieves on one thing)
    p.lift = { from, n, rec: rec.id, level: this.fortLv[from], kind, at: this.tick, x: m.x, z: m.z }; p.invRev++; this.raidRev++;
    this.events.push({ t: "lift", by: p.slot, from, kind });
  }
  // ------------------------------------------------------------------------------------------------- the gates (RB37; the reasons are in gates.ts)
  private readonly loosePicks: SimItem[] = []; private pickDice = makeRng(9);
  /** goes up when a gate opens or shuts, or somebody starts on one: everyone is told (the `gates` message) */
  gateRev = 1;
  /** each morning, a lockpick or two on the floor of some shop or other */
  private layPicks() {
    for (const it of this.loosePicks) { if (it.state === ItemState.World) this.spent(it); if (!this.locksOn) continue; const r = this.pickDice, was = this.hotDice; this.hotDice = r; const keep = this.hotShops; this.hotShops = []; const at = this.hotPlace(); this.hotShops = keep; this.hotDice = was; if (!at) continue;
      it.serial = ++this.serials; it.state = ItemState.World; it.x = it.homeX = at.x; it.z = it.homeZ = at.z; it.y = it.homeY = 0; it.yaw = r() * 6; it.vx = it.vy = it.vz = 0; it.spin = 0; it.by = it.owner = it.laidBy = -1; it.rest = true; it.cart = 0; it.fortAt = 0; it.moved = this.tick; }
  }
  /** SHIFTY PETE's, under the counter */
  private buyPick(p: SimPlayer) {
    const pad = YARD.tricksPad, k = SHOP_SIZE + 1; if (!this.locksOn || !pad || !inRing(p.move, pad) || p.jailT > 0 || p.picks >= GATES.carry || (this.stock[k] ?? 0) <= 0 || p.cash < GATES.price) return;
    p.cash -= GATES.price; p.spent += GATES.price; this.stock[k]--; this.shopRev++; p.picks++; p.invRev++; this.events.push({ t: "pickgot", by: p.slot, how: "bought", have: p.picks });
  }
  /** SCRAPPY STEVE bends one out of what you've scrapped */
  private craftPick(p: SimPlayer) {
    const pad = YARD.scrapPad, c = GATES.craft; if (!this.locksOn || !pad || !inRing(p.move, pad) || p.jailT > 0 || p.picks >= GATES.carry || p.mats.metal < c.metal || p.mats.electronics < c.electronics) return;
    for (const m of ["metal", "electronics"] as const) { p.mats[m] -= c[m]; p.matsUsed[m] += c[m]; } p.picks++; p.invRev++; this.events.push({ t: "pickgot", by: p.slot, how: "made", have: p.picks });
  }
  /** could they start on that gate's lock? */
  canPick(p: SimPlayer, fort: number): boolean {
    const m = p.move, q = this.players.get(fort); return this.locksOn && (this.phase === "day" || this.phase === "night") && !!YARD.forts[fort] && fort !== p.slot && !!q?.connected && p.picks > 0 && !p.lockOn && p.jailT <= 0 && m.knockT <= 0 && m.stumbleT <= 0 && !p.pushing && this.tick >= p.pickAt && !this.letIn(p, fort) && m.y < 0.6 && atGate(fort, m.x, m.z);
  }
  private gateStart(p: SimPlayer, fort: number) {
    if (!this.canPick(p, fort)) return; const seed = 1 + Math.floor(this.rng() * 1e9), tough = !!(this.snares[fort] & snareBit("lock"));
    p.lock = gateLock(seed, tough); p.lockT0 = this.tick; p.lockOn = { fort, x: p.move.x, z: p.move.z }; this.gateRev++;
    this.events.push({ t: "lock", p: p.slot, seed, tick: this.tick, gate: fort, tough }); this.events.push({ t: "gate", how: "start", p: p.slot, fort });
  }
  private gateOff(p: SimPlayer, how: "fail" | "off") { const l = p.lockOn; if (!l) return; p.lockOn = undefined; p.lock = null; if (how === "fail") p.pickAt = this.tick + GATES.retry * SIM_HZ; this.gateRev++; this.events.push({ t: "gate", how, p: p.slot, fort: l.fort }); }
  private gateOpen(p: SimPlayer) {
    const fort = p.lockOn!.fort; p.lockOn = undefined; p.lock = null; p.picks--; p.pass = { fort, until: this.tick + GATES.open * SIM_HZ }; p.trespass = 0; p.invRev++; this.gateRev++;
    this.events.push({ t: "gate", how: "open", p: p.slot, fort });
  }
  /** test and preview hook: this player may go into that fort for so long */
  grant(slot: number, fort: number, secs: number = GATES.open) { const p = this.players.get(slot); if (p) { p.pass = { fort, until: this.tick + Math.round(secs * SIM_HZ) }; p.trespass = 0; this.gateRev++; } }
  private gateStep() {
    if (!this.locksOn) return;
    for (const p of this.players.values()) {
      const m = p.move, l = p.lockOn;
      if (l && (!p.connected || p.jailT > 0 || m.knockT > 0 || m.stumbleT > 0 || !this.players.get(l.fort)?.connected || (this.phase !== "day" && this.phase !== "night") || Math.hypot(m.x - l.x, m.z - l.z) > GATES.drift || this.tick - p.lockT0 > GATES.go * SIM_HZ)) this.gateOff(p, "off");
      if (p.pass && this.tick >= p.pass.until) { const fort = p.pass.fort; p.pass = null; this.gateRev++; this.events.push({ t: "gate", how: "shut", p: p.slot, fort }); }
      // INSIDE WITH NO BUSINESS THERE, however they came to be: time to walk out (nothing stops them), and then they are stood on the pavement
      let at = -1; for (let s = 0; s < YARD.forts.length; s++) if (s !== p.slot && !this.letIn(p, s) && overLine(s, m.x, m.z)) at = s;
      if (at < 0 || p.jailT > 0) { p.trespass = 0; continue; }
      if (!p.trespass) p.trespass = this.tick;
      if (this.tick - p.trespass < GATES.leave * SIM_HZ || m.knockT > 0) continue;
      const out = putOut(at, p.slot); if (p.pushing) this.letGo(p); this.unclaim(p); m.x = out.x; m.z = out.z; m.y = 0; m.vx = m.vy = m.vz = 0; m.slideT = 0; m.dodgeT = 0; m.mantleT = 0; m.grounded = true; p.trespass = 0;
      this.events.push({ t: "gate", how: "out", p: p.slot, fort: at });
    }
  }
  /** could they carry one of these away? (the same rule as picking one up) */
  /** (RB38.2: a small thing in your hand never stops you taking hold of a big one: it goes in a pocket, or on the floor) */
  private hasRoom(p: SimPlayer, kind: number): boolean { return !p.held || (fitsPocket(kind) ? p.pockets.length < this.pocketsOf(p) : fitsPocket(this.item(p.held)!.kind)); }
  private freeHands(p: SimPlayer, kind: number) { if (!p.held || fitsPocket(kind)) return; const h = this.item(p.held)!; p.held = 0; if (p.pockets.length < this.pocketsOf(p)) { h.state = ItemState.Pocket; p.pockets.push(h.id); } else this.release(p, h, -0.8); p.invRev++; }
  private liftOff(p: SimPlayer, why: "moved" | "hit" | "gone" | "bell" | "shut") { const l = p.lift; if (!l) return; p.lift = null; p.invRev++; this.raidRev++; this.events.push({ t: "liftoff", by: p.slot, from: l.from, kind: l.kind, why }); }
  private raidStep() {
    for (const p of this.players.values()) {
      const l = p.lift; if (!l) continue; const m = p.move, q = this.players.get(l.from);
      if ((this.phase !== "night" && this.phase !== "day") || this.over) { this.liftOff(p, "bell"); continue; }
      if (!this.letIn(p, l.from)) { this.liftOff(p, "shut"); continue; }
      if (!p.connected || m.knockT > 0 || m.stumbleT > 0 || p.jailT > 0) { this.liftOff(p, "hit"); continue; }
      if (Math.hypot(m.x - l.x, m.z - l.z) > RAID.drift) { this.liftOff(p, "moved"); continue; }
      // (RB33.1) THAT ONE, or nothing: sold, scrapped, locked up or gone with somebody else, and it is never swapped for another like it. A fort going up round it, or hands on a trolley, ends it too.
      const rec = q?.connected ? q.bank.find((r) => r.id === l.rec && !r.safe) : undefined;
      if (!q || !rec || p.pushing || this.fortLv[l.from] !== l.level || this.fortJobs.some((j) => j.slot === l.from) || !this.hasRoom(p, l.kind) || this.raided[l.from] >= RAID.perNight) { this.liftOff(p, "gone"); continue; }
      if (this.tick - l.at < RAID.secs * SIM_HZ) continue;
      const it = this.loans.find((x) => this.idle(x)); if (!it) { this.liftOff(p, "gone"); continue; }
      // it changes hands in one go: off the owner's books, into the thief's arms
      p.lift = null; this.raidRev++; q.bank.splice(q.bank.indexOf(rec), 1); q.invRev++; this.stashRev++; this.raided[l.from]++;
      this.renew(it); it.kind = l.kind; it.serial = rec.serial; it.taken = true; it.night = !!rec.night; it.owner = p.slot; it.respawnT = 0; it.sold = false; it.rest = false; it.gear = 0; it.cart = 0; it.fortAt = 0; it.x = m.x; it.y = m.y + 0.8; it.z = m.z; it.vx = it.vy = it.vz = 0; it.spin = 0; it.by = -1; it.laidBy = p.slot; it.armAt = 0; it.moved = this.tick;
      this.freeHands(p, it.kind);
      if (hauled(it.kind)) { const at = roomFor(this.arena, it.kind, m.x, m.y, m.z, m.yaw, 0.9); if (at) { it.x = at.x; it.z = at.z; it.yaw = at.yaw; } it.y = m.y; } // (RB38.2: off its shelf and onto clear floor beside them, not into the wall)
      if ((autoPocket(it.kind) && p.pockets.length < this.pocketsOf(p)) || p.held !== 0) { it.state = ItemState.Pocket; p.pockets.push(it.id); } else { it.state = ItemState.Held; p.held = it.id; }
      p.invRev++; this.carry(p);
      it.stolen = { from: l.from, by: p.slot, at: this.tick };
      this.events.push({ t: "raid", item: it.id, by: p.slot, from: l.from, kind: l.kind, left: RAID.perNight - this.raided[l.from] });
    }
  }
  /** the owner, at home, puts ONE banked thing in the safe, or takes one out: two different asks, so a double press never undoes itself */
  private safeKeep(p: SimPlayer, id: number, into: boolean) {
    const r = p.bank.find((x) => x.id === id); if (!r || !!r.safe === into || !this.home(p) || p.jailT > 0 || p.move.knockT > 0) return;
    if (!into) delete r.safe;
    else {
      if (p.bank.filter((x) => x.safe).length >= SAFE[this.fortLv[p.slot] ?? 1]) return;
      // (not out from under a thief's hands: chase them off first)
      for (const o of this.players.values()) if (o.lift?.rec === r.id) return;
      r.safe = true;
    }
    p.invRev++; this.stashRev++;
  }
  addItem(kind: number, x: number, y: number, z: number): SimItem {
    const it: SimItem = { id: this.items.length + 1, kind, state: ItemState.World, owner: -1, x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, spin: 0, by: -1, air: 0, homeX: x, homeY: y, homeZ: z, serial: ++this.serials, respawnT: 0, rest: true, laidBy: -1, armAt: 0, moved: 0 };
    this.items.push(it);
    return it;
  }
  item(id: number): SimItem | undefined { return this.items[id - 1]; }

  // ------------------------------------------------------------------------------------------------- players
  addPlayer(name: string, seat?: number): SimPlayer | null {
    let slot = seat ?? 0;
    while (this.players.has(slot)) slot++;
    if (slot >= MAX_PLAYERS) return null;
    const sp = this.arena.spawns[slot % this.arena.spawns.length];
    const p: SimPlayer = { slot, name, move: makeMoveState(sp.x, sp.z, sp.yaw), queue: [], allowance: INPUT_ALLOWANCE, bankAt: 0, steadyT: 0, took: 0, lying: 0, fortParts: 0, mark: 0, tally: newTally(), round: newTally(), roundFrom: 0, roundGear: 0, ackSeq: 0, actSeq: 0, held: 0, pockets: [], bank: [], matsUsed: noMats(), mats: noMats(), cash: 0, heat: 0, jailT: 0, lock: null, lockT0: 0, picks: 0, pass: null, pickAt: 0, trespass: 0, banking: [], seenT: 0, gear: 0, owned: 0, pushing: 0, spent: 0, fortSpent: 0, invRev: 1, connected: true, claiming: 0, punchT: 0, punchYaw: 0, punchCd: 0, throwCd: 0, spotT: 0, hits: 0, hitT: 0, deferred: [] };
    this.players.set(slot, p); this.staff.forget(slot);
    return p;
  }
  /** A lost connection: the seat (place, cash, stash) is kept; whatever was carried is put down so nobody's stuck waiting. */
  setConnected(slot: number, on: boolean) {
    const p = this.players.get(slot);
    if (!p || p.connected === on) return;
    p.connected = on;
    p.queue.length = 0; p.deferred.length = 0; p.punchT = 0; p.windAt = undefined;
    if (!on) { this.putDownAll(p); this.unclaim(p); this.cops.callOff(this, slot); }
  }
  removePlayer(slot: number) {
    const p = this.players.get(slot);
    if (!p) return;
    this.putDownAll(p); this.unclaim(p); this.letGo(p);
    this.players.delete(slot);
  }

  // ------------------------------------------------------------------------------------------------- inputs
  pushInput(slot: number, raw: Partial<MoveInput>) {
    const p = this.players.get(slot);
    if (!p || !p.connected) return;
    const inp = sanitizeInput(raw);
    if (!inp) return;
    const lastQueued = p.queue.length ? p.queue[p.queue.length - 1].seq : p.ackSeq;
    if (inp.seq <= lastQueued) return; // old or repeated: each input moves you once
    if (p.queue.length >= 120) p.queue.shift();
    p.queue.push(inp);
  }

  // ------------------------------------------------------------------------------------------------- actions
  /** Apply an action at most once. Returns whether it was NEW (an old or repeated sequence number does nothing). */
  action(slot: number, a: Action): boolean {
    const p = this.players.get(slot);
    if (!p || !p.connected || !a || !Number.isInteger(a.seq)) return false;
    if (a.seq <= p.actSeq) return false;
    p.actSeq = a.seq;
    // a throw or a punch waits (a few ticks at most) for the movement input it was made on, so it leaves from where
    // the player saw themselves standing, not from where the host had them a moment earlier
    const at = Number(a.at) | 0;
    if ((a.k === "throw" || a.k === "punch") && at > p.ackSeq && at - p.ackSeq <= 90 && p.deferred.length < 4) { p.deferred.push({ a, until: this.tick + 30 }); return true; }
    this.apply(p, a);
    return true;
  }
  private apply(p: SimPlayer, a: Action) {
    if (this.over) return; // (RB30: the match is won: no more business of any kind)
    const n = Number(a.item) | 0;
    if (this.staged) return; // (RB43.3)
    if (this.matchOn && this.phase === "prep") return; // (RB38.1: the news is on. Nobody does anything, and nothing anybody presses is saved up for later)
    // (RB23.0) the countdown, the preparation and the end: no taking, hitting, throwing or dirty tricks. The market still trades.
    if (this.matchOn && this.phase !== "day" && this.phase !== "night" && this.phase !== "sudden" && (a.k === "grab" || a.k === "wind" || a.k === "punch" || a.k === "search" || a.k === "throw" || a.k === "use" || a.k === "push" || a.k === "hoist" || a.k === "spot" || a.k === "evidence" || a.k === "lift")) return;
    if (a.k === "crane") this.crane?.command(this,p,n);
    else if (a.k === "grab") this.claim(p, n);
    else if (a.k === "pocket") this.swapPocket(p, n);
    else if (a.k === "drop") this.putDown(p);
    else if (a.k === "bank") { if (!this.matchOn) this.bank(p); } // (in a match it banks itself: ten seconds stood in your fort)
    else if (a.k === "lift") this.liftStart(p, a);
    else if (a.k === "snare") this.fitSnare(p, n);
    else if (a.k === "safe") this.safeKeep(p, n, true);
    else if (a.k === "unsafe") this.safeKeep(p, n, false);
    else if (a.k === "sell" || a.k === "salvage" || a.k === "favourite") this.trade(p,a);
    else if (a.k === "wind") {
      // Never trust a client duration. The host measures the hold in simulation ticks.
      p.windAt = a.c === 1 && this.freeFist(p) ? this.tick : undefined;
    }
    else if (a.k === "punch") this.swing(p, Number(a.yaw), a.c === 1);
    else if (a.k === "search") this.searchStart(p, n);
    else if (a.k === "throw") this.throwIt(p, a);
    else if (a.k === "buy") this.buy(p, n);
    else if (a.k === "wear" || a.k === "unwear") this.wear(p, n, a.k === "wear");
    else if (a.k === "use") this.use(p, Number(a.yaw));
    else if (a.k === "push") this.push(p);
    else if (a.k === "hoist") this.pressHoist(p, n);
    else if (a.k === "spot") this.useSpot(p, n);
    else if (a.k === "evidence") this.askHatch(p, n);
    else if (a.k === "fortUp") this.fortUp(p, a.confirm === true);
    else if (a.k === "gate") this.gateStart(p, n);
    else if (a.k === "gateOff") this.gateOff(p, "off");
    else if (a.k === "craft") this.craftPick(p);
    else if (a.k === "pickStart") { // E in the cell: a fresh lock every time you start on it
      if (p.jailT <= 0) return;
      const seed = 1 + Math.floor(this.rng() * 1e9);
      p.lockOn = undefined; p.lock = newLockRun(seed); p.lockT0 = this.tick;
      this.events.push({ t: "lock", p: p.slot, seed, tick: this.tick });
    } else if (a.k === "pick") { // the host replays the press on its own copy of the lock, at the time the player says (never in the future)
      const t = Number(a.t), now = (this.tick - p.lockT0) / SIM_HZ;
      if ((p.jailT <= 0 && !p.lockOn) || !p.lock || !Number.isFinite(t) || t < 0 || t > now + 0.75) return;
      const r = lockPress(p.lock, Math.floor(Number(a.pin)), t);
      if (r === "guard" || r === "solved") this.events.push({ t: "lockr", p: p.slot, r });
      if (p.lockOn) { if (r === "solved") this.gateOpen(p); else if (r === "guard") this.gateOff(p, "fail"); return; }
      if (r === "solved") this.setFree(p.slot, "picked");
    }
  }

  private dist(p: SimPlayer, it: SimItem): number {
    const dx = p.move.x - it.x, dz = p.move.z - it.z;
    return Math.sqrt(dx * dx + dz * dz);
  }
  /** Is there room for this thing: a free pocket for small things, empty hands for the rest? */
  canTake(p: SimPlayer, it: SimItem): boolean {
    if (LOOT[it.kind].id === LOCKPICK) return p.picks < GATES.carry;
    if (this.locksOn && it.state === ItemState.World) { const s = this.plotAt(it.x, it.z); if (s >= 0 && !this.letIn(p, s)) return false; } // (RB37: not over somebody's fence)
    if (this.crane?.protectedItem(it)) return false; if (this.staff.guarding(it.id)) return false;
    if (autoPocket(it.kind) && (p.pockets.length < this.pocketsOf(p) || (!p.held && !p.pushing))) return true;
    // (pushing a trolley: your hands are on the handle, so it goes in the basket if there's room)
    const t = this.cartOf(p);
    if (t) return it.cart !== t.id && this.room(t, it.kind);
    return this.hasRoom(p, it.kind);
  }
  /** how many pockets this player has (the BACKPACK adds two) */
  pocketsOf(p: SimPlayer): number {
    return pocketsWith(p.gear);
  }
  // Zero packs the current item. A numbered slot swaps atomically, including at capacity.
  private swapPocket(p: SimPlayer, slot: number) {
    if (p.pushing || p.jailT > 0 || p.move.knockT > 0 || p.move.mantleT > 0 || p.deferred.length) return;
    const i = slot === 0 ? p.pockets.length : slot - 1;
    if (i < 0 || i >= this.pocketsOf(p) || i > p.pockets.length) return;
    const out = p.pockets[i] || 0, held = p.held;
    if ((!out && !held) || (held && !fitsPocket(this.item(held)!.kind))) return;
    this.unclaim(p);
    if (held) {
      this.item(held)!.state = ItemState.Pocket;
      p.pockets[i] = held;
    } else p.pockets.splice(i, 1);
    p.held = out;
    if (out) this.item(out)!.state = ItemState.Held;
    p.invRev++;
    this.carry(p);
  }
  /** the BUY stall's stock today (by GEAR's order), the day it was last filled, and a count that moves when it changes */
  readonly stock: number[] = [...GEAR.map((g) => g.stock), ...TRICKS.map((t) => t.stock), TROLLEY.stock, GATES.stock];
  /** the bags the police put confiscated gear in (out of the world until needed) */
  private bags: SimItem[] = [];
  /** every weapon there is (in the world or not) */
  private tricks: SimItem[] = [];
  private trickOf(it: SimItem | undefined): string { return it && LOOT[it.kind].shop === "dirty_tricks" ? TRICKS.find((t) => kindOf(t.loot) === it.kind)!.id : ""; }
  /** a weapon is used up: out of the world, back in the dealer's box */
  private spent(it: SimItem) { this.renew(it); it.state = ItemState.Gone; it.owner = -1; it.by = -1; it.respawnT = Infinity; it.armAt = 0; it.rest = true; it.vx = it.vy = it.vz = 0; it.moved = this.tick; }
  /** DIRTY TRICKS: pay, and it's in your hands (they have to be empty) */
  private buyTrick(p: SimPlayer, n: number) {
    const t = TRICKS[n - 1 - GEAR.length], pad = YARD.tricksPad, k = n - 1;
    if (!t || !pad || !inRing(p.move, pad) || p.jailT > 0 || p.held || p.pushing || this.stock[k] <= 0 || p.cash < t.price) return;
    const it = this.tricks.find((x) => this.idle(x) && LOOT[x.kind].id === t.loot);
    if (!it) return;
    this.unclaim(p);
    p.cash -= t.price; p.spent += t.price; this.stock[k]--; this.shopRev++;
    it.state = ItemState.Held; it.owner = p.slot; it.laidBy = p.slot; it.armAt = 0; it.rest = false; it.respawnT = Infinity; it.moved = this.tick;
    p.held = it.id; p.invRev++;
    this.carry(p);
    this.events.push({ t: "buy", by: p.slot, gear: k });
  }
  /** CLICK with a chicken or a horn in your hands: its one use. */
  private use(p: SimPlayer, yaw: number) {
    const it = this.item(p.held), what = this.trickOf(it), m = p.move;
    if (!it || (what !== "chicken" && what !== "horn") || m.knockT > 0 || p.jailT > 0) return;
    let hit = false; this.bare(p); // (a weapon is a weapon: no hiding behind your own protection while you use one)
    if (what === "chicken") {
      // one wallop: whoever is nearest in front (a player, a cop, staff on a chase, a pedestrian) goes down
      p.punchYaw = Number.isFinite(yaw) ? yaw : m.yaw;
      const R = TRICK_FX.chickenReach;
      let best = Infinity, who: (() => void) | null = null;
      const tryIt = (sc: number, f: () => void) => { if (sc >= 0 && sc < best) { best = sc; who = f; } };
      for (const o of this.players.values()) if (o !== p && o.connected && o.move.knockT <= 0) tryIt(this.inFist(p, o.move.x, o.move.y, o.move.z, R), () => { if (this.knock(o, TRICK_FX.chickenDown)) { o.move.vx += Math.sin(p.punchYaw) * 4; o.move.vz += Math.cos(p.punchYaw) * 4; } });
      for (const c of this.cops.list) if (c.mode !== CopMode.Down && c.mode !== CopMode.Ride) tryIt(this.inFist(p, c.x, m.y, c.z, R), () => this.cops.floor(this, c, p.slot));
      for (const st of this.staff.list) if (this.staff.hittable(st) && Math.abs(st.y - m.y) < 1.3 && Math.abs(st.x - m.x) < 4 && Math.abs(st.z - m.z) < 4) tryIt(this.inFist(p, st.x, m.y, st.z, R), () => this.hitStaff(p, st));
      if (MAP === "city") for (let i = 0; i < CROWD_COUNT; i++) { const w = this.crowd.at(i, this.tick, this.walker); if (w.down || Math.abs(w.x - m.x) > 4 || Math.abs(w.z - m.z) > 4) continue; tryIt(this.inFist(p, w.x, m.y, w.z, R), () => this.floor(i, p.slot, "punch")); }
      if (who) { (who as () => void)(); hit = true; }
    } else {
      // one blast: everyone near staggers and drops what they hold; pedestrians take fright; a cop in earshot can't grab for a moment
      for (const o of this.players.values()) {
        if (o === p || !o.connected || o.move.knockT > 0 || Math.hypot(o.move.x - m.x, o.move.z - m.z) > TRICK_FX.hornR) continue;
        o.move.stumbleT = Math.max(o.move.stumbleT, TRICK_FX.hornStagger); o.punchT = 0;
        if (o.held) { const h = this.item(o.held)!; this.unclaim(o); o.held = 0; o.invRev++; this.release(o, h, 0, 2.6); this.carry(o); }
        hit = true;
      }
      this.fright(m.x, m.z, -1, TRICK_FX.hornScare);
      if (this.cops.deafen(this, m.x, m.z, TRICK_FX.hornR, TRICK_FX.hornCop, p.slot)) { hit = true; p.heat = Math.min(COPS.heatMax, p.heat + TRICK_FX.heat); p.blame = "horn"; p.invRev++; }
    }
    this.unclaim(p);
    p.held = 0; p.invRev++;
    this.spent(it);
    this.carry(p);
    this.events.push({ t: "use", by: p.slot, what, hit, x: m.x, z: m.z });
  }
  /** Peels and marbles lying about: whoever steps on one goes over. Cops too. */
  private traps() {
    for (const it of this.tricks) {
      if (it.state !== ItemState.World || !it.armAt) continue;
      const what = this.trickOf(it) as "peel" | "marbles";
      if (what === "marbles" && this.tick > it.armAt + TRICK_FX.marblesFor * SIM_HZ) { this.spent(it); continue; }
      if (this.tick < it.armAt || atCounter(it.x, it.z)) continue; // (RB28: nothing goes off at a merchant's counter)
      const r = what === "peel" ? TRICK_FX.peelR : TRICK_FX.marblesR;
      let sprung = false;
      if (!this.truce) for (const p of this.players.values()) {
        const m = p.move;
        if (!p.connected || !m.grounded || m.knockT > 0 || m.immuneT > 0 || p.jailT > 0 || Math.abs(m.y - it.y) > 0.5 || Math.hypot(m.x - it.x, m.z - it.z) > r) continue;
        if (what === "marbles" && m.vx * m.vx + m.vz * m.vz < 4) continue; // (tiptoe over the marbles and you're fine)
        if (!this.knock(p, TRICK_FX.down)) continue;
        m.vx *= SLIP.skid; m.vz *= SLIP.skid;
        this.events.push({ t: "trap", p: p.slot, what, by: it.laidBy, cop: -1 });
        sprung = true;
        if (what === "peel") break;
      }
      if (!(sprung && what === "peel")) for (const c of this.cops.list) {
        if (c.mode === CopMode.Down || c.mode === CopMode.Ride || Math.hypot(c.x - it.x, c.z - it.z) > r) continue;
        this.cops.floor(this, c, it.laidBy, true); // (no helmet helps with a banana peel)
        this.events.push({ t: "trap", p: -1, what, by: it.laidBy, cop: c.id });
        sprung = true;
        if (what === "peel") break;
      }
      // (RB15, Blake: "Pedestrians slip on peels and marbles") they go over like anyone, and it's yours to answer for if it's seen
      if (!(sprung && what === "peel") && MAP === "city" && (this.tick + it.id) % 3 === 0) for (let i = 0; i < CROWD_COUNT; i++) {
        const w = this.crowd.at(i, this.tick, this.walker);
        if (w.down || Math.abs(w.x - it.x) > r || Math.abs(w.z - it.z) > r) continue;
        this.floor(i, it.laidBy, "trap");
        sprung = true;
        if (what === "peel") break;
      }
      if (sprung && what === "peel") this.spent(it);
    }
  }
  private stockDay = 1; shopRev = 1;
  /** moves whenever anybody's gear changes (everyone is told what everyone wears) */
  gearRev = 1;
  /** At the BUY stall: pay for a piece of gear. One carrying item and one movement item: a new one replaces the old. */
  private buy(p: SimPlayer, n: number) {
    const g = GEAR[n - 1], pad = YARD.buyPad;
    if (n > GEAR.length && n <= SHOP_SIZE) { this.buyTrick(p, n); return; }
    if (n === SHOP_SIZE + 1) { this.buyTrolley(p); return; }
    if (n === SHOP_SIZE + 2) { this.buyPick(p); return; }
    if (!g || !pad || !inRing(p.move, pad) || p.jailT > 0) return;
    const bit = 1 << (n - 1);
    if (p.owned & bit || this.stock[n - 1] <= 0 || p.cash < g.price) return;
    // (RB37) it's yours for the match, and what you had on is still yours. It goes straight on, unless your pockets are too full for the change
    const next = wearing(p.gear, bit); p.owned |= bit; if (p.pockets.length <= pocketsWith(next)) p.gear = next;
    p.cash -= g.price; p.spent += g.price; p.invRev++; this.gearRev++;
    this.stock[n - 1]--; this.shopRev++;
    this.carry(p);
    this.events.push({ t: "buy", by: p.slot, gear: n - 1 });
  }
  /** (RB37) put on, or take off, a piece of gear that is yours (its number in GEAR, from 1; WEAR_SLING for the sling). Nothing is ever dropped for it: with too much in your pockets the answer is no */
  private wear(p: SimPlayer, n: number, on: boolean) {
    const bit = n === WEAR_SLING ? SLING : n > 0 && n <= GEAR.length ? 1 << (n - 1) : 0; if (!bit || !(p.owned & bit) || p.jailT > 0 || p.move.knockT > 0 || !!(p.gear & bit) === on) return;
    const next = on ? wearing(p.gear, bit) : p.gear & ~bit; if (p.pockets.length > pocketsWith(next)) return;
    p.gear = next; p.invRev++; this.gearRev++; this.carry(p); this.events.push({ t: "wear", by: p.slot, gear: bit, on });
  }

  // ------------------------------------------------------------------------------------------------- trolleys (RB15 stage 3)
  /** the shopping trolleys (a pool made with the match), and a count that moves when one's state, pusher or load changes */
  readonly trolleys: Trolley[] = [];
  cartRev = 1;
  /** a player's gear, with what their hands are on: a trolley's handle, or the forklift's wheel (and whether its forks are full) */
  /** (RB37) are the forts private? In a match on the city, always; but not in SUDDEN DEATH: whoever has the duck can't shut the gate on everybody else */
  get locksOn(): boolean { return SQUARE && MAP === "city" && this.matchOn && !this.over && this.phase !== "sudden"; }
  /** may this player TAKE things in that fort now? (their own, or one whose gate they have just picked) */
  letIn(p: SimPlayer, fort: number): boolean { return fort === p.slot || !this.locksOn || (!!p.pass && p.pass.fort === fort && this.tick < p.pass.until); }
  gearOf(p: SimPlayer): number {
    const locks = this.locksOn ? lockedTo(p.slot, p.pass && this.tick < p.pass.until ? p.pass.fort : -1) : 0;
    if (!p.pushing) return p.gear | locks;
    const t = this.trolleys[p.pushing - 1];
    if (!t.fork) return p.gear | PUSHING | locks;
    return p.gear | locks | DRIVING | (t.load.some((id) => isBig(this.item(id)!.kind)) ? LADEN : 0);
  }
  private cartOf(p: SimPlayer): Trolley | undefined { return p.pushing ? this.trolleys[p.pushing - 1] : undefined; }
  /** Is there room in this trolley for a thing of this kind: one heavy thing, three hand-sized? */
  room(t: Trolley, kind: number): boolean {
    // (RB22.7: `cartFits` in gear.ts is the ONE rule: loading, the prompt on screen and `check()` all ask it)
    return t.state === 1 && cartFits(t, t.load.map((id) => LOOT[this.item(id)!.kind].carry), LOOT[kind].carry);
  }
  /** put everything in the basket where it sits */
  private seat(t: Trolley) {
    const sx = Math.sin(t.yaw), sz = Math.cos(t.yaw);
    let h = 0;
    for (const id of t.load) {
      const it = this.item(id)!, s = t.fork ? FORK.seats[isBig(it.kind) ? 0 : ++h] : TROLLEY.seats[isBig(it.kind) ? 0 : ++h];
      it.x = t.x + sx * s[2] + sz * s[0]; it.z = t.z + sz * s[2] - sx * s[0]; it.y = t.y + s[1] + (t.chest ? CHEST_LIFT : 0); it.yaw = t.yaw; it.moved = this.tick;
    }
  }
  /** A thing goes in a trolley. It stays a thing in the world (anyone can lift it out), but it rides with the trolley. */
  private stow(t: Trolley, it: SimItem) {
    it.state = ItemState.World; it.owner = -1; it.rest = true; it.vx = it.vy = it.vz = 0; it.spin = 0; it.by = -1; it.armAt = 0; it.cart = t.id;
    t.load.push(it.id); this.cartRev++;
    this.seat(t);
  }
  private unload(it: SimItem) {
    if (!it.cart) return;
    const t = this.trolleys[it.cart - 1];
    t.load = t.load.filter((id) => id !== it.id); it.cart = 0; this.cartRev++;
    this.seat(t);
  }
  private letGo(p: SimPlayer) {
    const t = this.cartOf(p);
    if (!t) return;
    t.pusher = -1; t.moved = this.tick; p.pushing = 0; p.invRev++; this.cartRev++;
  }
  /** (RB22.7) Off the forklift: you are stood beside it, on whichever side has room for you (then behind it, then in
   *  front), clear of walls, of other players and of anything else on wheels. With nowhere to stand you stay in the
   *  seat's place and walk out. Without this you were left standing INSIDE it and shoved out by its own solid. */
  private stepOff(p: SimPlayer, t: Trolley) {
    const m = p.move, sx = Math.sin(t.yaw), sz = Math.cos(t.yaw), R = PLAYER.radius + 0.06;
    const spots: [number, number][] = [[sz * 1.25, -sx * 1.25], [-sz * 1.25, sx * 1.25], [-sx * 2.0, -sz * 2.0], [sx * 2.4, sz * 2.4]];
    for (const [dx, dz] of spots) {
      const x = t.x + dx, z = t.z + dz;
      if (!clearOf(this.arena, x, m.y + 0.9, z, R) || walled(this.arena, t.x, t.z, x, z, m.y + 0.9)) continue;
      let free = true;
      for (const o of this.players.values()) if (o !== p && o.connected && Math.hypot(o.move.x - x, o.move.z - z) < PLAYER.radius * 2) free = false;
      for (const c of this.trolleys) if (c !== t && c.state !== 0 && Math.hypot(c.x - x, c.z - z) < (c.r ?? TROLLEY.r) + R) free = false;
      for (const id of t.load) { const it = this.item(id)!; if (Math.hypot(it.x - x, it.z - z) < 0.5 && it.y < 1.6) free = false; }
      if (!free) continue;
      m.x = x; m.z = z; m.vx = m.vz = 0;
      return;
    }
  }
  /** Over it goes (a punch, a car): its pusher staggers, everything in it spills, and it lies there a while. */
  private tip(t: Trolley, by: number, vx = 0, vz = 0): boolean {
    if (t.state !== 1) return false;
    const p = this.players.get(t.pusher);
    if (p) { this.letGo(p); p.move.stumbleT = Math.max(p.move.stumbleT, TROLLEY.stagger); }
    t.pusher = -1;
    t.load.forEach((id, k) => {
      const it = this.item(id)!, a = t.yaw + 1.3 + k * 1.7 + this.rng(), sp = 1.4 + this.rng() * 1.6;
      it.cart = 0; it.rest = false; it.y += 0.15; it.vx = Math.sin(a) * sp + vx * 0.45; it.vz = Math.cos(a) * sp + vz * 0.45; it.vy = 2.4 + this.rng() * 1.2;
      it.spin = (this.rng() * 2 - 1) * 6; it.by = -1; it.air = 0; it.moved = this.tick;
    });
    t.load = []; t.state = 2; t.tipT = Math.round(TROLLEY.tipped * SIM_HZ); t.vx = vx; t.vz = vz; t.moved = this.tick; this.cartRev++;
    this.events.push({ t: "tip", id: t.id, by, car: vx !== 0 || vz !== 0, x: Math.round(t.x * 10) / 10, z: Math.round(t.z * 10) / 10 });
    return true;
  }
  /** R: let go of the handle; or, by a trolley, put what you hold in it; or, hands empty, take its handle. Anyone's trolley: there are no owners. */
  private push(p: SimPlayer) {
    if (p.pushing) { const was = this.cartOf(p); this.letGo(p); if (was?.fork) this.stepOff(p, was); return; }
    const m = p.move;
    if (m.knockT > 0 || p.jailT > 0 || m.slideT > 0 || m.mantleT > 0 || m.y > TROLLEY.step) return;
    let best: Trolley | null = null, bd = Infinity;
    for (const t of this.trolleys) {
      if (t.state !== 1 || t.pusher >= 0 || Math.abs(t.y - m.y) > 1) continue;
      const d = Math.sqrt((t.x - m.x) * (t.x - m.x) + (t.z - m.z) * (t.z - m.z));
      if (d < (t.fork ? FORK.reach : TROLLEY.reach) && d < bd && !walled(this.arena, m.x, m.z, t.x, t.z, m.y + 1.0)) { bd = d; best = t; }
    }
    if (!best) return;
    this.unclaim(p);
    if (p.held) { // hands full: in it goes, if there's room
      const it = this.item(p.held)!;
      if (!this.room(best, it.kind)) return;
      p.held = 0; p.invRev++;
      this.stow(best, it);
      this.carry(p);
      this.events.push({ t: "stow", by: p.slot, item: it.id, kind: it.kind, cart: best.id });
      return;
    }
    p.punchT = 0;
    best.pusher = p.slot; p.pushing = best.id; p.invRev++; this.cartRev++;
    if (best.fork) { // (RB22.6) up into the seat: you are where it is, facing the way it faces
      m.x = best.x; m.z = best.z; m.vx = m.vz = 0; best.moved = this.tick;
      if (this.fork.mode === 1) {
        this.fork.mode = 2; this.fork.rev++; this.events.push({ t: "fork", how: "stolen", by: p.slot });
        // (RB22.7, Blake: "Stealing the forklift while witnessed generates wanted heat. Stealing it unseen allows the
        //  player to escape unnoticed.") Seen by the shop's staff (KEV, on the floor, doesn't count), a pedestrian or a
        //  cop: one star. It happens once a theft: getting off and on again, or taking it from the thief, is free.
        const staffSaw = this.driver ? this.staff.trouble(this, this.driver.shop, p.slot, best.x, best.z, this.driver) : false;
        let walker = false;
        if (MAP === "city") for (let j = 0; j < CROWD_COUNT && !walker; j++) { const o = this.crowd.at(j, this.tick, this.walker); walker = !o.down && Math.hypot(o.x - m.x, o.z - m.z) < CROWD.witness && !walled(this.arena, o.x, o.z, m.x, m.z, 1.3); }
        const cop = this.cops.anySees(this, p);
        if (staffSaw || walker || cop >= 0) this.report(p, 1, "fork", cop >= 0 ? "cop" : staffSaw ? "staff" : "walker");
      }
    }
    if (best.chest && best.load.length) this.staff.took(this, p.slot, best.load[0]); // (wheeling the shop's tools out: the staff may see it)
  }
  /** RITA's dearest thing: it's wheeled out beside you (and your hands are on it, if they were empty). */
  private buyTrolley(p: SimPlayer) {
    const pad = YARD.buyPad, k = SHOP_SIZE, m = p.move;
    if (!pad || !inRing(m, pad) || p.jailT > 0 || p.pushing || m.knockT > 0 || this.stock[k] <= 0 || p.cash < TROLLEY.price) return;
    // (RB22.7, the review: with the three trolleys out, the FOURTH purchase found the forklift, which waits in the same
    //  list with its state at 0 while KEV drives it, and sold it for $300.) Only the pool's own trolleys are for sale.
    const t = this.trolleys.find((x) => x.state === 0 && x.id <= TROLLEY.pool && !x.fork && !x.chest);
    if (!t) return;
    p.cash -= TROLLEY.price; p.spent += TROLLEY.price; p.invRev++; this.stock[k]--; this.shopRev++;
    const o = trolleySpot(this.arena, m.x, m.y, m.z, m.yaw);
    this.cartsOut++;
    t.state = 1; t.x = o.x; t.z = o.z; t.y = m.y; t.yaw = m.yaw; t.load = []; t.vx = t.vz = 0; t.tipT = 0; t.pusher = -1; t.moved = this.tick; this.cartRev++;
    if (!p.held) { this.unclaim(p); t.pusher = p.slot; p.pushing = t.id; }
    this.events.push({ t: "buy", by: p.slot, gear: k });
  }
  /** how many shopping trolleys RITA still has to sell (the pool's, not yet in the world) */
  trolleysLeft(): number { let n = 0; for (const t of this.trolleys) if (t.state === 0 && t.id <= TROLLEY.pool && !t.fork && !t.chest) n++; return n; }
  private cartAt = { x: 0, z: 0 };
  private solidList: Solid[] = [];
  private static NONE: Solid[] = [];
  /** the trolleys that are in this player's way: every one in the world but the one they push */
  private solidsFor(p: SimPlayer): Solid[] {
    const stood = this.squad.cars.some((c) => c.mode === 2 || c.mode === 4); if (!this.cartsOut && !this.carsDown && !this.trouble?.on.length && !stood) return Sim.NONE;
    const out = this.solidList; out.length = 0; if (stood) for (const c of this.squad.cars) if (c.mode === 2 || c.mode === 4) policeSolids(c, out); /* (RB43: a police car that isn't going anywhere is a thing in the street. You used to walk through it) */ this.trouble?.solids(out);
    for (const t of this.trolleys) if (t.state !== 0 && t.id !== p.pushing) { if (t.fork) forkSolids(t, out); else out.push(t); }
    if (this.carsDown) this.hoistAt.forEach((h, k) => { if (hoistY(this.hoists[k], this.tick) < HOIST.low) out.push(...h.discs); });
    return out;
  }

  // ------------------------------------------------------------------------------------------------- the music shop (RB20)
  /** every thing you can USE on the map: instruments, the lights switch, the big amp */
  readonly spotAt: SpotAt[] = spotsIn(PLACED);
  /** the shops whose lights are off (their staff see less far) */
  readonly dark: boolean[] = PLACED.map(() => false);
  spotRev = 1;
  /** an amp that has been turned up: the tick it goes off on (0 = it isn't about to), who did it, and when it can go again */
  private amps = new Map<number, { go: number; by: number; again: number }>();
  private ampsHot = 0;
  private readonly arcade = PLACED.find(s=>s.plan.id==="bearly");
  readonly crane = this.arcade ? new Crane(this.arcade) : undefined;
  private arcadeStep() {
    const room=this.arcade;
    if(!room)return;
    this.crane?.tick(this);
    for (const p of this.players.values()) {
      const m=p.move;
      if (!p.connected || p.jailT || m.knockT || !m.grounded || p.pushing) continue;
      const [u,v]=toPlan(room,m.x,m.z);
      if (u>1 && u<6 && v>9 && v<13 && m.y<.5) {
        m.vy=8; m.grounded=false;
        m.vz=(v<11?-1:1)*8;
      }
      if (u>18.4 && u<21 && v>8.4 && v<14 && m.y<.5) {m.vx*=.8; m.vz*=.8;}
    }
  }
  /** E at a spot. */
  private useSpot(p: SimPlayer, n: number) {
    const s = this.spotAt[n], m = p.move;
    if (!s || m.knockT > 0 || p.jailT > 0 || this.tick < p.spotT) return;
    const steve = s.what === "sling" && !!YARD.scrapPad && inRing(m, YARD.scrapPad); // (RB28: SCRAPPY STEVE sews the padded sling too, for the same fabric)
    if (!steve && (Math.hypot(m.x - s.x, m.z - s.z) > PLAY.reach || Math.abs(m.y - s.y) > 1.2)) return;
    p.spotT = this.tick + Math.round(PLAY.every * SIM_HZ);
    if (s.what==="claw" || s.what==="sling") {
      if (!steve && (!this.arcade || this.staff.shopAt(m.x,m.z,0)!==s.shop)) return;
      if (s.what==="sling") {
        if (p.owned & SLING || p.mats.fabric<COST) return;
        p.mats.fabric-=COST; p.matsUsed.fabric+=COST; p.gear|=SLING; p.owned|=SLING;
        this.gearRev++; p.invRev++; this.carry(p);
      } else {
        this.crane?.enter(this,p);
        return;
      }
    }
    if (s.kind === "hatch") this.hatch(p);
    else if (s.kind === "play") this.events.push({ t: "play", n, by: p.slot });
    else if (s.kind === "lights" && this.trouble?.dead(s.shop)) return; else if (s.kind === "lights") { this.dark[s.shop] = !this.dark[s.shop]; this.spotRev++; this.events.push({ t: "lights", shop: s.shop, on: !this.dark[s.shop], by: p.slot }); }
    else {
      const a = this.amps.get(n) ?? { go: 0, by: -1, again: 0 };
      if (a.go || this.tick < a.again) return;
      a.go = this.tick + Math.round(AMP.warn * SIM_HZ); a.by = p.slot; this.amps.set(n, a); this.ampsHot++;
      this.events.push({ t: "amp", n, by: p.slot, go: a.go });
    }
  }
  /** can this amp be turned up right now? */
  ampReady(n: number): boolean { const a = this.amps.get(n); return !a || (!a.go && this.tick >= a.again); }
  /** The big amp goes off: everybody in front of it, on its floor and in its shop, goes over (but not whoever turned it up). */
  private ampStep() {
    if (!this.ampsHot) return;
    for (const [n, a] of this.amps) {
      if (!a.go || this.tick < a.go) continue;
      a.go = 0; a.again = this.tick + Math.round(AMP.again * SIM_HZ); this.ampsHot--;
      const s = this.spotAt[n], fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), cos = Math.cos(AMP.half);
      const inWay = (x: number, y: number, z: number) => {
        const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz);
        return Math.abs(y - s.y) < 1.6 && d < AMP.range && (d < 0.9 || (dx * fx + dz * fz) / d >= cos) && this.staff.shopAt(x, z, 0) === s.shop;
      };
      const hit: number[] = [];
      for (const p of this.players.values()) {
        const m = p.move;
        if (!p.connected || p.slot === a.by || !inWay(m.x, m.y, m.z) || !this.knock(p, AMP.down)) continue;
        m.vx = fx * AMP.shove; m.vz = fz * AMP.shove; hit.push(p.slot);
      }
      for (const st of this.staff.list) if (st.mode !== StaffMode.Down && inWay(st.x, st.y, st.z)) this.staff.floor(this, st, a.by);
      for (const c of this.cops.list) if (c.mode !== CopMode.Down && c.mode !== CopMode.Ride && inWay(c.x, 0, c.z)) this.cops.floor(this, c, a.by, true);
      this.events.push({ t: "blast", n, hit });
    }
  }
  /** A heavy thing is coming down fast: whoever is under it is flattened. */
  private crush(it: SimItem, top: number) {
    const size = LOOT[it.kind].size, reach = Math.min(1.1, Math.max(size[0], size[2]) / 2) + PLAYER.radius, r2 = reach * reach;
    const under = (x: number, y: number, z: number) => { const dx = x - it.x, dz = z - it.z; return dx * dx + dz * dz <= r2 && it.y > y + 0.3 && it.y < y + 1.7 && top > y; };
    for (const p of this.players.values()) {
      const m = p.move;
      if (!p.connected || !under(m.x, m.y, m.z) || !this.knock(p, CRUSH.down)) continue;
      this.events.push({ t: "splat", p: p.slot, car: -3 });
    }
    for (const st of this.staff.list) if (st.mode !== StaffMode.Down && under(st.x, st.y, st.z)) this.staff.floor(this, st, it.by);
    for (const c of this.cops.list) if (c.mode !== CopMode.Down && c.mode !== CopMode.Ride && under(c.x, 0, c.z)) this.cops.floor(this, c, it.by, true);
    if (MAP === "city" && it.y < 1.7) for (let i = 0; i < CROWD_COUNT; i++) { const w = this.crowd.at(i, this.tick, this.walker); if (!w.down && under(w.x, 0, w.z) && this.crowd.hit(i, this.tick)) this.events.push({ t: "npc", id: i, by: it.by, how: "trap", tick: this.tick, x: w.x, z: w.z }); }
  }

  // ------------------------------------------------------------------------------------------------- the hoists (RB19)
  /** every car hoist on the map (the mechanic's), and which way each is going */
  readonly hoistAt: HoistAt[] = hoistsIn(PLACED);
  readonly hoists: HoistState[] = this.hoistAt.map((h) => ({ up: h.up0, at: -1e6 }));
  hoistRev = 1;
  /** the wheels still on the cars */
  private riders: { it: SimItem; k: number }[] = [];
  /** how many cars are down or on their way (so most ticks cost nothing) */
  private carsDown = this.hoistAt.filter((h) => !h.up0).length;
  private hoistBusy = 0;
  /** E at a hoist's button: its car comes down (fast) or goes back up (slowly). Nothing happens while it is moving. */
  private pressHoist(p: SimPlayer, k: number) {
    const at = this.hoistAt[k], h = this.hoists[k];
    if (!at || p.move.knockT > 0 || p.jailT > 0 || !hoistSettled(h, this.tick)) return;
    if (Math.hypot(p.move.x - at.bx, p.move.z - at.bz) > HOIST.reach) return;
    h.up = !h.up; h.at = this.tick; this.hoistRev++; this.hoistBusy = Math.round((HOIST.rise + HOIST.warn) * SIM_HZ) + 4;
    this.carsDown = this.hoists.filter((x, i) => !x.up || !hoistSettled(x, this.tick) || hoistY(x, this.tick) < HOIST.low || i === k).length;
    this.events.push({ t: "hoist", n: k, up: h.up, by: p.slot });
  }
  /** how many of a car's wheels are still on it */
  wheelsOn(k: number): number { let n = 0; for (const r of this.riders) if (r.k === k && r.it.state === ItemState.World && r.it.x === r.it.homeX && r.it.z === r.it.homeZ) n++; return n; }
  /** A thing was just taken: if it was a car's last wheel, the car settles onto its discs. */
  private wheelOff(it: SimItem) {
    const r = this.riders.find((x) => x.it === it);
    if (r && this.wheelsOn(r.k) === 0) this.events.push({ t: "sag", n: r.k });
  }
  /** Every tick while one is moving: its wheels ride with it; on the way down it flattens whoever is under it. */
  private hoistStep() {
    if (this.hoistBusy <= 0) return;
    this.hoistBusy--;
    for (const r of this.riders) { const it = r.it; if (it.state === ItemState.World && it.rest && it.x === it.homeX && it.z === it.homeZ) { const y = hoistY(this.hoists[r.k], this.tick); if (y !== it.y) { it.y = it.homeY = y; it.moved = this.tick; } } }
    this.hoistAt.forEach((at, k) => {
      const h = this.hoists[k];
      if (h.up) return;
      const y = hoistY(h, this.tick), was = hoistY(h, this.tick - 1);
      if (!(was >= HOIST.low && y < HOIST.low)) return;
      const fx = Math.sin(at.yaw), fz = Math.cos(at.yaw);
      const under = (x: number, z: number) => { const dx = x - at.x, dz = z - at.z; return Math.abs(dx * fx + dz * fz) < HOIST_CAR.halfLen + 0.1 && Math.abs(dx * fz - dz * fx) < HOIST_CAR.halfW + 0.1; };
      for (const p of this.players.values()) {
        const m = p.move;
        if (!p.connected || m.y > HOIST.low || !under(m.x, m.z)) continue;
        const side = (m.x - at.x) * fz - (m.z - at.z) * fx >= 0 ? 1 : -1;
        if (m.knockT <= 0 && this.knock(p, HOIST.down)) this.events.push({ t: "splat", p: p.slot, car: -2 });
        m.vx = fz * side * HOIST.shove; m.vz = -fx * side * HOIST.shove; // (spat out sideways from under it)
      }
      for (const st of this.staff.list) if (st.mode !== StaffMode.Down && under(st.x, st.z)) this.staff.floor(this, st, -1);
      // (Blake: "a dropped car should flatten anyone") cops and pedestrians too
      for (const c of this.cops.list) if (c.mode !== CopMode.Down && c.mode !== CopMode.Ride && under(c.x, c.z)) this.cops.floor(this, c, -1, true);
      if (MAP === "city") for (let i = 0; i < CROWD_COUNT; i++) { const w = this.crowd.at(i, this.tick, this.walker); if (!w.down && under(w.x, w.z) && this.crowd.hit(i, this.tick)) this.events.push({ t: "npc", id: i, by: -1, how: "trap", tick: this.tick, x: w.x, z: w.z }); }
    });
    if (this.hoistBusy === 0) this.carsDown = this.hoists.filter((x) => !x.up).length;
  }
  /** how many trolleys are in the world */
  private cartsOut = 0;
  /** Every tick: a pushed trolley goes where its pusher goes (and is let go of when they can't hold on); a tipped one slides, then is stood up. */
  private carts() {
    for (const t of this.trolleys) {
      if (t.state === 0) continue;
      // (Blake: a belly slide tips it too) a fast slide into one that's on its wheels
      if (t.state === 1) for (const s of this.players.values()) {
        const m = s.move;
        if (t.fork || !s.connected || m.slideT <= 0 || s.pushing === t.id || m.vx * m.vx + m.vz * m.vz < TROLLEY.slideSpeed * TROLLEY.slideSpeed) continue;
        const dx = t.x - m.x, dz = t.z - m.z;
        if (dx * dx + dz * dz > TROLLEY.slideReach * TROLLEY.slideReach || dx * m.vx + dz * m.vz <= 0) continue;
        this.tip(t, s.slot); m.vx *= 0.5; m.vz *= 0.5;
        break;
      }
      if (t.state !== 1 && t.pusher >= 0) continue;
      if (t.pusher >= 0) {
        const p = this.players.get(t.pusher), m = p?.move;
        if (!p || !m || p.pushing !== t.id) { t.pusher = -1; this.cartRev++; continue; }
        // (knocked down, nicked, hands full, gone, or up a step: stairs are no place for a trolley)
        if (!p.connected || m.knockT > 0 || p.jailT > 0 || p.held || m.y > TROLLEY.step) { this.letGo(p); continue; }
        const o = t.fork ? ((this.cartAt.x = m.x), (this.cartAt.z = m.z), this.cartAt) : trolleySpot(this.arena, m.x, m.y, m.z, m.yaw, this.cartAt);
        if (Math.abs(o.x - t.x) + Math.abs(o.z - t.z) + Math.abs(m.yaw - t.yaw) > 1e-4) { t.x = o.x; t.z = o.z; t.y = m.y; t.yaw = m.yaw; t.moved = this.tick; this.seat(t); }
      } else if (t.state === 2) {
        if (t.vx || t.vz) { // skidding along on its side
          const nx = t.x + t.vx * SIM_DT, nz = t.z + t.vz * SIM_DT, lim = this.arena.halfSize - 1.5;
          if (Math.abs(nx) < lim && Math.abs(nz) < lim && clearOf(this.arena, nx, t.y + 0.5, nz, TROLLEY.r)) { t.x = nx; t.z = nz; t.yaw += 0.12; } else t.vx = t.vz = 0;
          t.vx *= TROLLEY.drag; t.vz *= TROLLEY.drag;
          if (t.vx * t.vx + t.vz * t.vz < 0.2) t.vx = t.vz = 0;
          t.moved = this.tick;
        }
        if (--t.tipT <= 0 && !t.vx && !t.vz) { t.state = 1; t.moved = this.tick; this.cartRev++; }
      }
    }
  }

  private claim(p: SimPlayer, itemId: number) {
    const it = this.item(itemId);
    if (!it || it.state !== ItemState.World || p.claiming || p.move.knockT > 0 || !this.canTake(p, it)) return;
    const d = this.dist(p, it);
    if (d > GRAB_REACH || Math.abs(p.move.y - it.y) > 2.2) return;
    if (sightBlocked(this.arena, p.move.x, eyeOf(p.move), p.move.z, it.x, reachPoint(it.kind, it.y), it.z)) return; // (not through a wall or a shelf)
    let c = this.contests.find((x) => x.item === itemId);
    if (!c) { c = { item: itemId, closeTick: this.tick + this.grabWindow, claims: [] }; this.contests.push(c); }
    c.claims.push({ slot: p.slot, dist: d });
    p.claiming = itemId;
  }
  private unclaim(p: SimPlayer) {
    if (!p.claiming) return;
    const c = this.contests.find((x) => x.item === p.claiming);
    if (c) c.claims = c.claims.filter((x) => x.slot !== p.slot);
    p.claiming = 0;
  }

  private settle(c: Contest) {
    const it = this.item(c.item)!;
    const live: Claim[] = [];
    for (const cl of c.claims) {
      const p = this.players.get(cl.slot);
      if (p) p.claiming = 0;
      // (still able, still near: a metre of grace for the 150 ms they kept running; and still in SIGHT: nobody is awarded a
      //  thing they have since put a wall or a shelf in front of. RB22.4b)
      if (p && p.connected && p.move.knockT <= 0 && this.canTake(p, it) && this.dist(p, it) <= GRAB_REACH + 1
        && !sightBlocked(this.arena, p.move.x, eyeOf(p.move), p.move.z, it.x, reachPoint(it.kind, it.y), it.z)) live.push(cl);
    }
    if (it.state !== ItemState.World || !live.length) return;
    // the closest hand wins; hands within a centimetre of each other toss the match's seeded coin
    let best = live[0].dist;
    for (const cl of live) if (cl.dist < best) best = cl.dist;
    const top = live.filter((cl) => cl.dist <= best + 0.01).sort((a, b) => a.slot - b.slot);
    const win = top.length === 1 ? top[0] : top[Math.floor(this.rng() * top.length)];
    const w = this.players.get(win.slot)!;
    it.owner = w.slot; it.vx = it.vy = it.vz = 0; it.spin = 0; it.by = -1; it.rest = false; it.moved = this.tick;
    it.laidBy = w.slot; it.armAt = 0;
    // (RB38.1) snatching something with somebody else right there is part of the fight: it ends your protection
    if (w.move.immuneT > 0) for (const o of this.players.values()) if (o !== w && o.connected && (o.move.x - it.x) ** 2 + (o.move.z - it.z) ** 2 < 25) { this.bare(w); break; }
    if (!it.taken && (!it.loan || it.find) && LOOT[it.kind].cash > 0) { it.taken = true; it.night = this.matchOn && this.phase === "night" && !neverDoubles(it); } // (RB38: a LEGENDARY out of a bin is never doubled: at two thousand dollars one punch would win the match)
    if (LOOT[it.kind].rarity >= 3 && it.slot && Math.hypot(it.x - it.homeX, it.z - it.homeZ) < 0.05) this.events.push({ t: "prize", by: w.slot, kind: it.kind, shop: it.slot.shop }); // (an epic or better, off its shelf: news)
    this.unload(it);
    if (LOOT[it.kind].id === LOCKPICK) { // (RB37) not loot: a tool. Straight onto your belt
      w.picks++; w.invRev++; this.spent(it); this.events.push({ t: "pickgot", by: w.slot, how: "found", have: w.picks });
      for (const r of live) if (r.slot !== w.slot) this.events.push({ t: "lost", item: it.id, p: r.slot, to: w.slot });
      return;
    }
    if (it.gear) { // a bag of confiscated gear: you put it on (it replaces what you had of each sort), and the bag is done with
      this.regear(w, it.gear);
      { const r = this.impound.of(it.id); if (r) this.impound.drop(r); } // (off the books the same moment it is on you: never in two places)
      it.gear = 0; this.spent(it);
      for (const r of live) if (r.slot !== w.slot) this.events.push({ t: "lost", item: it.id, p: r.slot, to: w.slot });
      return;
    }
    const cart = this.cartOf(w);
    if (cart && (!autoPocket(it.kind) || w.pockets.length >= this.pocketsOf(w))) { // (hands on a trolley's handle: straight into the basket)
      this.stow(cart, it);
      this.events.push({ t: "stow", by: w.slot, item: it.id, kind: it.kind, cart: cart.id });
      this.staff.took(this, w.slot, it.id); this.wheelOff(it);
      for (const r of live) if (r.slot !== w.slot) this.events.push({ t: "lost", item: it.id, p: r.slot, to: w.slot });
      return;
    }
    this.freeHands(w, it.kind);
    if ((autoPocket(it.kind) && w.pockets.length < this.pocketsOf(w)) || w.held !== 0) { it.state = ItemState.Pocket; w.pockets.push(it.id); } // (a pocket, or the sack)
    else { it.state = ItemState.Held; w.held = it.id; }
    w.invRev++;
    this.carry(w);
    const rivals = live.filter((cl) => cl.slot !== w.slot).map((cl) => cl.slot);
    this.events.push({ t: "grab", item: it.id, kind: it.kind, by: w.slot, rivals });
    this.staff.took(this, w.slot, it.id); this.wheelOff(it);
    for (const r of rivals) this.events.push({ t: "lost", item: it.id, p: r, to: w.slot });
  }

  /** What's in your hands slows you (the client predicts with the same numbers: they ride in the move state). */
  private carry(p: SimPlayer) {
    const tier = p.held ? LOOT[this.item(p.held)!.kind].carry : null, l = loadOn(tier, p.gear, p.pockets.length, !!p.held && onWheels(this.item(p.held)!.kind)); if (tier !== "drag") p.haul = undefined;
    p.move.carryMul = l.speed; p.move.carryHeavy = l.heavy;
    p.move.handsFull = !!tier;
  }

  /** Let a carried thing go: it becomes a loose physics body again (see `looseStart` for where it starts). */
  private loose(p: SimPlayer, it: SimItem, fromY: number, dx: number, dy: number, dz: number, reach: number, vx: number, vy: number, vz: number, by = -1) {
    const o = looseStart(this.arena, p.move, it.kind, fromY, dx, dy, dz, reach);
    it.state = ItemState.World; it.owner = -1; it.rest = false; it.moved = this.tick;
    it.x = o.x; it.y = o.y; it.z = o.z;
    it.vx = vx; it.vy = vy; it.vz = vz; it.yaw = p.move.yaw; it.spin = 0; it.by = by; it.air = 0; it.rebounded = false;
  }
  /** Put down, or spilled: out in front of you (`spread` fans several things out), with a little hop if `pop`. */
  private release(p: SimPlayer, it: SimItem, spread = 0, pop = 0) {
    if (hauled(it.kind)) { this.setDown(p, it); return; }
    const m = p.move, a = m.yaw + spread, sx = Math.sin(a), sz = Math.cos(a);
    this.loose(p, it, m.y + 0.75, sx, 0, sz, 0.9, m.vx * 0.5 + sx * pop * 0.6, pop, m.vz * 0.5 + sz * pop * 0.6);
    this.events.push({ t: "drop", item: it.id, by: p.slot });
  }
  /** (RB38.2) What was being hauled is let go of, however that comes about (put down, knocked out, a slip, a lost line): it stands exactly where it was, on the ground, facing the way it did, for whoever has it next.
   *  It is never thrown about like something out of a pocket. `over`: it has gone over an edge, and falls */
  private setDown(p: SimPlayer, it: SimItem, over = false) {
    const h = p.haul; p.haul = undefined; it.state = ItemState.World; it.owner = -1; it.by = -1; it.spin = 0; it.air = 0; it.rebounded = false; it.vx = it.vy = it.vz = 0; it.moved = this.tick;
    if (h) { it.x = h.x; it.y = h.y; it.z = h.z; it.yaw = h.yaw; }
    if (over) { it.rest = false; it.by = p.slot; const v = Math.hypot(p.move.vx, p.move.vz) || 1, k = Math.min(1.2, v) / v; it.vx = p.move.vx * k; it.vz = p.move.vz * k; }
    else { it.y = haulRest(this.arena, it.kind, it); it.rest = true; if (this.matchOn && Math.abs(it.x) < 60 && Math.abs(it.z) < 60) this.strays.add(it.id); }
    this.events.push({ t: "drop", item: it.id, by: p.slot });
  }
  /** Q: put down what's in your hands, or (hands empty) the last thing you pocketed. */
  private putDown(p: SimPlayer) {
    const id = p.held || p.pockets[p.pockets.length - 1];
    const it = id ? this.item(id) : undefined;
    if (!it) return;
    if (p.held === id) p.held = 0; else p.pockets.pop();
    this.release(p, it);
    p.invRev++;
    this.carry(p);
  }
  /** (RB44, Blake: "the player should be able to leave while the loot continues its banking countdown... do not require players to stand inside their fort doing nothing for ten seconds") YOU'RE HOME: what is in your pockets goes on the
   *  ground beside you, one thing after another, and banks there by itself (a loose thing inside your fence always did). It is really there: a thief who gets in can have it. What is in your hands is yours to let go of. Tricks stay in your pocket */
  private unpack(p: SimPlayer, home: boolean): number {
    if (!home || !p.move.grounded || p.move.slideT > 0 || !p.pockets.length) { p.homeT = 0; return 0; }
    p.homeT = (p.homeT ?? 0) + 1; if (p.homeT < MATCH.unpack.wait || (p.homeT - MATCH.unpack.wait) % MATCH.unpack.every) return 0;
    let n = p.pockets.length - 1; while (n >= 0 && this.trickOf(this.item(p.pockets[n]))) n--; if (n < 0) return 0;
    const it = this.item(p.pockets[n])!, k = ((p.homeT - MATCH.unpack.wait) / MATCH.unpack.every) % 5; p.pockets.splice(n, 1); const m = p.move, a = m.yaw + (k - 2) * 0.42, sx = Math.sin(a), sz = Math.cos(a); this.loose(p, it, m.y + 0.6, sx, 0, sz, 0.85, sx * 0.25, 0.3, sz * 0.25);
    if (MAP === "city" && this.plotAt(it.x, it.z) !== p.slot) { it.x = m.x; it.z = m.z; } this.strays.add(it.id); this.events.push({ t: "drop", item: it.id, by: p.slot, home: true }); p.invRev++; this.carry(p); return it.id;
  }
  private putDownAll(p: SimPlayer) {
    let k = 0;
    for (const id of [p.held, ...p.pockets]) { const it = id ? this.item(id) : undefined; if (it) this.release(p, it, (k++ - 1) * 0.7); }
    if (p.held || p.pockets.length) p.invRev++;
    p.held = 0; p.pockets = [];
    this.carry(p);
  }

  /** What's in your hands, and one thing from a pocket, goes flying (a slip, a knockdown). */
  freshlyStolen(it: SimItem): boolean { return !!it.stolen && this.tick - it.stolen.at < RAID.fresh * SIM_HZ && it.stolen.by === it.owner; }
  private spill(p: SimPlayer) {
    // (RB37: a thing stolen in the last little while is the first out of a pocket: no hiding it behind a cheap one picked up since)
    const hot = p.pockets.findIndex((id) => this.freshlyStolen(this.item(id)!)), at = hot >= 0 ? hot : p.pockets.length - 1, ids = [p.held, p.pockets[at]].filter((id) => id > 0);
    p.held = 0; if (at >= 0) p.pockets.splice(at, 1);
    ids.forEach((id, k) => this.release(p, this.item(id)!, k ? 1.2 : 0, 3.2));
    if (ids.length) p.invRev++;
    this.carry(p);
  }
  /** Shop staff reach you: what you're carrying is knocked out of your hands and you stagger. */
  nab(slot: number, shop = -1, big?: { item: number }): number {
    const p = this.players.get(slot);
    if (!p) return -1;
    this.unclaim(p);
    // (RB43, Blake: "successfully confiscated merchandise is removed from active circulation") what is THEIRS he takes back, and it is off the market until the shop next fills its shelves. Another shop's things, and what you bought, are none of his business
    const mine = STAFF.takes === "none" || shop < 0 ? [] : [p.held, ...p.pockets].filter((id) => id > 0 && id !== this.hotItem?.id && this.staff.shopOf(this.item(id)!) === shop && !this.item(id)!.gear).sort((a, b) => Number(b === p.held) - Number(a === p.held) || saleValue(this.item(b)!) - saleValue(this.item(a)!)), took = STAFF.takes === "all" ? mine : mine.slice(0, 1), first = took.length ? this.item(took[0])!.kind : -1;
    for (const id of took) { const it = this.item(id)!; if (big && id === p.held && hauled(it.kind)) big.item = id; else this.takeBack(p, it); } // (something you were hauling is left where it fell, with him standing over it: see `reclaim`)
    // (RB43.1) ONE tackle, ONE thing. What you were HAULING stands where it was (you can't hold on to a piano lying down): his, and he stands over it; or somebody else's, and it is there when you get up. What is in your pockets, and a small thing in your hand, is not touched.
    // (It went through `spill` as well, and then through the knock-down's: a boot stitcher and somebody else's tape player, or two things of no interest to him at all)
    if (STAFF.takes === "none") this.spill(p); else { const held = p.held ? this.item(p.held)! : null; if (held && hauled(held.kind)) { p.held = 0; this.setDown(p, held); p.invRev++; } this.carry(p); }
    p.punchT = 0;
    p.move.stumbleT = Math.max(p.move.stumbleT, STAFF.stagger);
    return first;
  }
  /** (RB43) nobody has knocked him off it: it goes back where it came from, by way of the back door */
  reclaim(itemId: number, slot: number): number { const it = this.item(itemId), p = this.players.get(slot); if (!it || it.state !== ItemState.World || it.cart || it.held) return -1; const kind = it.kind; this.takeBack(p, it); return kind; } // (RB43.1: whether or not the thief is still in the room. It was left lying there for anybody if they had gone)
  /** (RB43) a shop has one of its things back: nobody's, and nowhere, till the morning */
  private takeBack(p: SimPlayer | undefined, it: SimItem) {
    if (!p) { /* (they have left the match) */ } else if (p.held === it.id) { p.held = 0; p.haul = undefined; } else p.pockets = p.pockets.filter((id) => id !== it.id);
    this.unload(it); it.state = ItemState.Gone; it.owner = -1; it.by = -1; it.sold = true; it.serial = 0; it.respawnT = Infinity; it.rest = true; it.vx = it.vy = it.vz = 0; it.moved = this.tick; if (p) { p.bankAt = 0; p.invRev++; } this.retaken++;
  }
  /** how many things shops have taken back this match (the labs count it) */
  retaken = 0;
  /** (RB43) the streets, for a shopkeeper who has run out after somebody */
  street?: { clear(ax: number, az: number, bx: number, bz: number): boolean };
  emit(e: SimEvent) { this.events.push(e); }
  /** Knock a player over. Nothing can knock them down again until they've been back up for a while. */
  private knock(p: SimPlayer, time: number, scatter = false, keep = false) {
    const m = p.move;
    if (m.knockT > 0 || m.immuneT > 0 || p.steadyT > 0) return false; // (RB38.1: `steadyT`: hit out the moment you're up and you can be hit back, but it still takes them a second to have you over again)
    this.unclaim(p);
    if (scatter) {
      // One launch per existing item. World physics handles walls and landing.
      // (RB38.1: what was in your hands, and a couple of things from your pockets, the freshly stolen ones first; not every last thing you had)
      const out = [...p.pockets].reverse().sort((a, b) => Number(this.freshlyStolen(this.item(b)!)) - Number(this.freshlyStolen(this.item(a)!))).slice(0, PUNCH.spill);
      const ids = p.held ? [p.held, ...out] : out;
      p.held = 0; p.pockets = p.pockets.filter((id) => !out.includes(id)); p.bankAt = 0;
      ids.forEach((id, i) => {
        const it = this.item(id)!;
        if (hauled(it.kind)) { this.setDown(p, it); return; } // (RB38.2, the review: "a piano snapped a metre toward its owner and launched upward")
        const angle = m.yaw + 0.43 + i * 2 * Math.PI / ids.length;
        const x = Math.sin(angle), z = Math.cos(angle), speed = 2.6 + (i % 3) * 0.42;
        this.loose(p, it, m.y + 0.9, x, 0, z, 0.45, x * speed, 6.6 + (i % 3) * 0.7, z * speed);
        it.spin = (i % 2 ? -1 : 1) * (8 + i);
        this.events.push({ t: "drop", item: id, by: p.slot });
      });
      this.carry(p);
    } else if (!keep) this.spill(p);
    if (p.hits || scatter) p.invRev++;
    m.knockT = time; m.immuneT = time + PUNCH.immune; m.slideT = 0; m.dodgeT = 0; m.mantleT = 0;
    p.punchT = 0; p.hits = 0; p.hitT = 0;
    return true;
  }

  /** (RB38.1) you've gone for somebody, or for their loot: whatever was left of your own protection is over */
  private bare(p: SimPlayer) { if (p.move.immuneT > 0 && p.move.knockT <= 0) { p.steadyT = Math.max(0, PUNCH.steady - (PUNCH.immune - p.move.immuneT)); p.move.immuneT = 0; p.invRev++; } }
  private combatHit(p: SimPlayer): boolean {
    p.hits = p.hitT > 0 ? p.hits + 1 : 1;
    p.hitT = PUNCH.window;
    if (p.hits >= PUNCH.count) { if (this.knock(p, PUNCH.down, true)) return true; p.hits = PUNCH.count - 1; }
    p.invRev++;
    return false;
  }

  /** Left click with empty hands: the fist is on its way (everyone sees the wind-up) and lands a moment later. */
  private freeFist(p: SimPlayer): boolean {
    const m = p.move;
    return !p.held && !p.pushing && !p.jailT && p.punchCd <= 0 && !p.punchT && m.knockT <= 0 && m.stumbleT <= 0 && m.slideT <= 0 && m.mantleT <= 0;
  }
  private swing(p: SimPlayer, yaw: number, charged: boolean) {
    const m = p.move, start = p.windAt;
    p.windAt = undefined;
    if (!this.freeFist(p)) return; p.searching = 0; // (a bin you were knocked down in the middle of is forgotten: a click is for noses)
    const heavy = charged && start !== undefined && this.tick - start >= Math.round(PUNCH.chargeTime * SIM_HZ);
    p.heavySwing = heavy;
    p.punchCd = heavy ? PUNCH.haymakerCooldown : PUNCH.cooldown;
    p.punchT = Math.max(1, Math.round((heavy ? PUNCH.haymakerWindup : PUNCH.windup) * SIM_HZ));
    p.punchYaw = Number.isFinite(yaw) ? yaw : m.yaw;
    this.bare(p); // (RB38.2: the moment you swing, whether or not it lands. A click that throws no punch costs nothing)
    this.events.push({ t: "swing", by: p.slot, heavy });
  }
  /** Is (x, y, z) in front of this player's fist: in reach, inside the cone, about the same height, no wall between? */
  private inFist(p: SimPlayer, x: number, y: number, z: number, reach = 1): number {
    const m = p.move, dx = x - m.x, dz = z - m.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d > PUNCH.reach * reach || Math.abs(y - m.y) > PUNCH.tall) return -1;
    let ang = Math.atan2(dx, dz) - p.punchYaw;
    while (ang > Math.PI) ang -= Math.PI * 2;
    while (ang < -Math.PI) ang += Math.PI * 2;
    if (Math.abs(ang) > PUNCH.cone && d > 0.6) return -1;
    if (walled(this.arena, m.x, m.z, x, z, m.y + 1.0)) return -1;
    return d + Math.abs(ang) * 1.5;
  }
  /** The fist lands: ONE target at most (the nearest in front), once. */
  readonly smashed = new Set<number>();
  private smash(p:SimPlayer, yaw:number, reach:number) {
    const m = p.move, fx = Math.sin(yaw), fz = Math.cos(yaw);
    let hit: typeof props[number] | undefined, closest = reach;
    for (const b of props) {
      if (this.smashed.has(b.smash!) || m.y > b.h - .1) continue;
      const x = b.x-m.x, z = b.z-m.z, d = x*fx+z*fz;
      if (d <= 0 || d > closest || Math.abs(x*fz-z*fx) > .18 + (Math.abs(fz)*b.w+Math.abs(fx)*b.d)/2) continue;
      const edge = Math.max(0,d - (Math.abs(fx)*b.w+Math.abs(fz)*b.d)/2 - .04);
      if (walled(this.arena,m.x,m.z,m.x+fx*edge,m.z+fz*edge,.43)) continue;
      hit=b; closest=d;
    }
    if (!hit) return false;
    this.smashed.add(hit.smash!); removeProp(this.arena,hit.smash!);
    this.fortRev++;
    return true;
  }
  private landPunch(p: SimPlayer) {
    const m = p.move;
    const only = (p.searching ?? 0) - 1; p.searching = 0;
    if (m.knockT > 0 || p.held) return;
    if (only >= 0) { this.search(p, only); this.events.push({ t: "punch", by: p.slot, hit: -1, ko: false, blocked: false, item: 0 }); return; }
    if (p.heavySwing && this.smash(p,p.punchYaw,2.1)) return;
    let best: SimPlayer | null = null, score = Infinity;
    for (const o of this.players.values()) {
      if (o === p || !o.connected || o.move.knockT > 0) continue;
      const sc = this.inFist(p, o.move.x, o.move.y, o.move.z);
      if (sc >= 0 && sc < score) { score = sc; best = o; }
    }
    // (RB22.5, Blake: "every NPC punchable") any member of staff can be punched, at their post or after you (nearer than any player in front of you)
    { let hit: StaffState | null = null, s2 = score;
      for (const st of this.staff.list) { if (!this.staff.hittable(st) || Math.abs(st.y - m.y) > 1.3 || Math.abs(st.x - m.x) > 3 || Math.abs(st.z - m.z) > 3) continue; const sc = this.inFist(p, st.x, m.y, st.z); if (sc >= 0 && sc < s2) { s2 = sc; hit = st; } }
      if (hit) { this.bare(p); this.hitStaff(p, hit); this.events.push({ t: "punch", by: p.slot, hit: -1, ko: false, blocked: false, item: 0 }); return; } }
    // a cop in the way of your fist sits down (and you're wanted for it)
    { let hit: Cop | null = null, s2 = score;
      for (const c of this.cops.list) { if (c.mode === CopMode.Down || c.mode === CopMode.Ride || Math.abs(c.x - m.x) > 3 || Math.abs(c.z - m.z) > 3) continue; const sc = this.inFist(p, c.x, m.y, c.z); if (sc >= 0 && sc < s2) { s2 = sc; hit = c; } }
      if (hit) { this.bare(p); this.cops.floor(this, hit, p.slot); this.events.push({ t: "punch", by: p.slot, hit: -1, ko: false, blocked: false, item: 0 }); return; } }
    // a shopping trolley in the way goes over, and what's in it goes everywhere
    if (!best) {
      let hit: Trolley | null = null, s4 = Infinity;
      for (const t of this.trolleys) { if (t.state !== 1 || t.fork) continue; const sc = this.inFist(p, t.x, t.y, t.z); if (sc >= 0 && sc < s4) { s4 = sc; hit = t; } }
      if (hit) { this.tip(hit, p.slot); this.events.push({ t: "punch", by: p.slot, hit: -1, ko: false, blocked: false, item: 0 }); return; }
    }
    // a passer-by in the way of your fist goes down too (the city only: they're not in the yard)
    if (!best && MAP === "city") {
      let hit = -1, s3 = Infinity;
      for (let i = 0; i < CROWD_COUNT; i++) { const w = this.crowd.at(i, this.tick, this.walker); if (w.down || Math.abs(w.x - m.x) > 3 || Math.abs(w.z - m.z) > 3) continue; const sc = this.inFist(p, w.x, m.y, w.z); if (sc >= 0 && sc < s3) { s3 = sc; hit = i; } }
      if (hit >= 0) { this.bare(p); this.floor(hit, p.slot, "punch"); this.events.push({ t: "punch", by: p.slot, hit: -1, ko: false, blocked: false, item: 0 }); return; }
    }
    if (!best && this.search(p)) { this.events.push({ t: "punch", by: p.slot, hit: -1, ko: false, blocked: false, item: 0 }); return; }
    if (!best) {
      // nobody there: boot the nearest loose thing in front of you (not the big stuff)
      let bit: SimItem | null = null; score = Infinity;
      for (const it of this.items) {
        if (it.state !== ItemState.World || it.cart) continue;
        const c = LOOT[it.kind].carry;
        if (c === "heave" || c === "drag") continue;
        const sc = this.inFist(p, it.x, it.y - 0.6, it.z);
        if (sc >= 0 && sc < score) { score = sc; bit = it; }
      }
      if (bit) {
        const fx = Math.sin(p.punchYaw), fz = Math.cos(p.punchYaw);
        bit.rest = false; const punt = PUNCH.punt * (p.heavySwing ? 1.7 : 1); bit.vx = fx * punt; bit.vz = fz * punt; bit.vy = PUNCH.puntUp * (p.heavySwing ? 1.5 : 1); bit.spin = (this.rng() * 2 - 1) * 9; bit.by = p.slot; bit.air = 0; bit.rebounded = false; bit.moved = this.tick;
      }
      this.events.push({ t: "punch", by: p.slot, hit: -1, ko: false, blocked: false, item: bit ? bit.id : 0 });
      return;
    }
    const v = best.move;
    if (v.immuneT > 0) { this.events.push({ t: "punch", by: p.slot, hit: best.slot, ko: false, blocked: true, item: 0 }); return; }
    const dx = v.x - m.x, dz = v.z - m.z, l = Math.max(0.01, Math.sqrt(dx * dx + dz * dz));
    const force = p.heavySwing ? PUNCH.haymakerShove : PUNCH.shove;
    v.vx += (dx / l) * force; v.vz += (dz / l) * force;
    v.stumbleT = Math.max(v.stumbleT, PUNCH.flinch);
    const loot = Math.min(PUNCH.spill, best.pockets.length) + Number(!!best.held); this.bare(p);
    const ko = this.combatHit(best);
    if (ko) {
      p.punchCd = PUNCH.afterKo;
      this.fright(v.x, v.z);
      if (loot && this.cops.anySees(this, p) >= 0) this.report(p, 1, "rob", "cop");
    }
    this.events.push({ t: "punch", by: p.slot, hit: best.slot, ko, heavy: p.heavySwing, strikes: ko ? PUNCH.count : best.hits, spilled: ko ? loot : 0, fall: ko ? this.tick % 5 : undefined, blocked: false, item: 0 });
  }

  /** Throw what's in your hands (or, hands empty and `pocket` set, the last thing you pocketed). */
  private throwIt(p: SimPlayer, a: Action) {
    const m = p.move;
    if (p.throwCd > 0 || m.knockT > 0 || m.mantleT > 0) return;
    const id = p.held || (a.pocket ? p.pockets[p.pockets.length - 1] : 0);
    const it = id ? this.item(id) : undefined;
    if (!it) return;
    this.unclaim(p); this.bare(p);
    if (p.held === id) p.held = 0; else p.pockets.pop();
    p.invRev++;
    const tier = LOOT[it.kind].carry, big = tier === "heave" || tier === "drag";
    const yaw = Number.isFinite(a.yaw) ? Number(a.yaw) : m.yaw, pitch = Number.isFinite(a.pitch) ? Number(a.pitch) : 0;
    const t = throwStart(this.arena, m, it.kind, yaw, pitch, Number.isFinite(a.c) ? Number(a.c) : 0), h = hauled(it.kind) ? p.haul : undefined;
    if (hauled(it.kind)) { it.yaw = h?.yaw ?? it.yaw; t.x = h?.x ?? it.x; t.y = h?.y ?? it.y; t.z = h?.z ?? it.z; t.vy = Math.min(t.vy, 1.2); p.haul = undefined; } // (RB38.2: too big to throw: a shove, from where it stands)
    it.state = ItemState.World; it.owner = -1; it.rest = false; it.moved = this.tick;
    it.x = t.x; it.y = t.y; it.z = t.z; it.vx = t.vx; it.vy = t.vy; it.vz = t.vz; it.by = p.slot; it.air = 0; it.rebounded = false;
    const speed = t.speed;
    if (!hauled(it.kind)) it.yaw = yaw; it.spin = hauled(it.kind) ? 0 : (this.rng() * 2 - 1) * (big ? 3 : 9);
    if (THROW.stagger[tier]) m.stumbleT = Math.max(m.stumbleT, THROW.stagger[tier]);
    p.throwCd = THROW.cooldown;
    this.carry(p);
    this.events.push({ t: "throw", by: p.slot, item: it.id, kind: it.kind, speed });
  }

  /** At your own fort's mat: everything you carry leaves the world and becomes records in your stash. */
  /** `only`: just these things (a match banks each thing when its own ten seconds are up) */
  /** `lying`: loose things on their own plot (they needn't be there for those) */
  private bank(p: SimPlayer, only?: Set<number>, lying: readonly number[] = []) {
    const here = this.home(p) || !!only; if (!here && !lying.length) return; // (RB39: in a match `only` is the list `matchStep` has already judged, thing by thing, each by its own place)
    // (a weapon from DIRTY TRICKS isn't loot: it stays on you)
    // (and whatever is in the trolley you're pushing goes in with it)
    const cart = here ? this.cartOf(p) : undefined, wheeled = cart ? cart.load.filter((id) => !this.trickOf(this.item(id)) && (!only || only.has(id))) : [];
    const ids = [...new Set([...(here ? [p.held, ...p.pockets] : []), ...wheeled, ...lying])].filter((id) => id > 0 && !this.trickOf(this.item(id)) && (!only || only.has(id)));
    if (!ids.length) return;
    for (const id of ids) if (this.item(id)!.cart) this.unload(this.item(id)!);
    const kinds: number[] = []; let worth = 0;
    for (const id of ids) {
      const it = this.item(id)!;
      it.state = ItemState.Gone; it.owner = -1; it.moved = this.tick; it.fortAt = 0; it.held = false;
      // (RB22.4, Blake: "its shelf should remain depleted until the appropriate restocking event") a shop's thing is
      //  gone until the shops restock in the morning; a street thing turns up again in a moment, as before
      const street = LOOT[it.kind].shop === "street";
      it.respawnT = street && !it.loan ? RESPAWN_S : Infinity; it.sold = !street && !it.loan;
      this.origin.set(this.nextRec, it.find ? "street" : it.slot?.drop ? "lorry" : it.slot?.shop ?? LOOT[it.kind].shop);
      p.bank.push({ id: this.nextRec++, kind: it.kind, serial: it.serial, ...(it.night ? { night: true } : {}) }); this.stashRev++;
      it.serial = street && !it.loan ? ++this.serials : 0; // (what comes back is another one)
      kinds.push(it.kind); worth += saleValue(p.bank[p.bank.length - 1]);
      if (it === this.hotItem) this.hotHome(p);
    }
    // (weapons stay where they were: on you)
    const gone = new Set(ids);
    if (gone.has(p.held)) p.held = 0;
    p.pockets = p.pockets.filter((id) => !gone.has(id)); p.invRev++;
    this.carry(p);
    p.took += worth; this.events.push({ t: "bank", by: p.slot, kinds, worth });
  }
  // Validate the entire request against this seat before committing any rewards.
  private trade(p:SimPlayer,a:Action) {
    if(this.over || p.jailT>0 || p.move.knockT>0) return;
    const ids=a.ids===undefined?[a.item]:a.ids;
    if(!Array.isArray(ids)||!ids.length||ids.length>64||ids.some(id=>!Number.isSafeInteger(id)||!id||id<1)) return;
    const wanted=new Set(ids);
    if(wanted.size!==ids.length)return;
    const rows=p.bank.filter(r=>wanted.has(r.id));
    if(rows.length!==ids.length)return;
    if(a.k==="favourite"){
      if(rows.length!==1)return;
      if(rows[0].favourite)delete rows[0].favourite;else rows[0].favourite=true;
      p.invRev++;return;
    }
    const sell=a.k==="sell";
    const own=(this.fortLv[p.slot]??1)>=PRIVATE_SALE&&this.home(p);
    if(sell&&!own&&MAP==="city"&&pennyShut(this.phase,this.matchOn))return; // (RB33: she has gone home)
    if(sell?!inRing(p.move,YARD.sellPad)&&!(own):YARD.scrapPad?!inRing(p.move,YARD.scrapPad):!this.home(p))return; // (RB37, Blake: scrapping is SCRAPPY STEVE's and nobody else's. Only the old test maps, which have no Steve, still scrap at home)
    if(rows.some(r=>r.favourite||LOOT[r.kind].rarity===4)&&a.confirm!==true)return;
    // (RB30: the fort's bonus is worked out here, once, on the whole sale: sim/wealth.ts)
    const paid=sell?paysFor(rows,this.fortLv[p.slot]??1):null,bonus=paid?paid.bonus+paid.premium:0;let cash=paid?.total??0;
    const parts:Partial<Record<Material,number>>={};
    for(const r of rows){
      const d=LOOT[r.kind];
      if(!sell)for(const m of MATERIALS)if(d.salvage[m])parts[m]=(parts[m]??0)+d.salvage[m]!;
    }
    if(sell?cash<=0:!Object.keys(parts).length)return;
    const craze=sell?this.trouble?.extra(p.slot,rows.map(r=>r.kind),true)??0:0,boom=sell?null:this.trouble?.scrap(p.slot,parts)??null;cash+=craze;if(boom)parts[boom.m]=(parts[boom.m]??0)+boom.n; // (RB42: a run on something; a scrap boom)
    p.bank=p.bank.filter(r=>!wanted.has(r.id));
    p.cash+=cash;
    for(const m of MATERIALS)p.mats[m]+=parts[m]??0;
    rows.forEach((r,i)=>this.ledger.push({tick:this.tick,slot:p.slot,rec:r.id,kind:r.kind,cash:sell?saleValue(r)+(i?0:bonus+craze):0,salvaged:!sell,...(boom&&!i?{boom}:{})}));
    this.stashRev++;p.invRev++;
    if(rows.length>1||boom)this.events.push({t:"trade",by:p.slot,count:rows.length,cash,parts,...(craze?{craze}:{}),...(boom?{boom}:{}),...(bonus?{bonus}:{})});
    else if(sell)this.events.push({t:"sold",by:p.slot,kind:rows[0].kind,cash,...(craze?{craze}:{}),...(bonus?{bonus}:{})});
    else this.events.push({t:"salvage",by:p.slot,kind:rows[0].kind});
  }

  /** every individual thing ever stocked has its own serial number */
  serials = 0;
  /** the stock's own dice (so what the shelves hold doesn't shift anything else that is random) */
  private stockRng: () => number = makeRng(0x5e1f);
  private restockAt = 0;
  /** how many places each open shop has */
  private readonly places: Record<string, number> = {};
  /** (RB30) the lobby is over: everybody stands at their own fort, facing the way they'd start a match */
  lineUp() {
    for (const p of this.players.values()) {
      const sp = this.arena.spawns[p.slot % this.arena.spawns.length], m = p.move;
      Object.assign(m, makeMoveState(sp.x, sp.z, sp.yaw)); p.queue.length = 0; p.deferred.length = 0; p.invRev++;
    }
  }
  /** MORNING: every shop shelf that was emptied (its thing banked) gets fresh stock: a new individual thing in that place. */
  /** (RB39) the small shops whose best place stands empty this morning */
  noPrize: ReadonlySet<string> = new Set();
  /** (RB41) how this match is stocked (sim/scarcity.ts), which shops had a delivery this morning, and dice of its own (so plan A throws exactly what it always threw) */
  readonly stocking: Stocking = LOOT_PLANS[STOCKING.plan]; deliveries: string[] = []; private scarceDice = makeRng(1); private lastRich: string[] = [];
  private newsAt = 0;
  /** (RB42) things that happen (sim/trouble.ts, sim/troublemaker.ts). Null: this match has none */
  readonly trouble: Troublemaker | null = null; past(shop: string): boolean { return !!this.trouble?.free(shop); }
  private makeTrouble(): Troublemaker { return new Troublemaker(this, { rng: makeRng, say: (e) => { this.events.push(e); },
    idleOnShelf: (it) => !!it.slot && it.state === ItemState.World && !it.sold && !it.taken && !it.cart && it.rest && !it.gear && it !== this.hotItem && !this.impound.of(it.id) && this.rationed(it) && Math.hypot(it.x - it.homeX, it.z - it.homeZ) < 0.05 && !this.contests.some((c) => c.item === it.id),
    unsearch: (n, got) => { this.searched[n] = false; this.jammed.set(n, got); this.findRev++; }, stillThere: (n) => !this.searched[n],
    fling: (p, vx, vy, vz) => { Object.assign(p.move, { vx, vy, vz, grounded: false }); p.move.y += 0.05; }, bump: (p, dx, dz) => { p.move.vx = dx; p.move.vz = dz; p.move.stumbleT = Math.max(p.move.stumbleT, 0.5); },
    lights: (i, dark) => { if (this.dark[i] !== dark) { this.dark[i] = dark; this.spotRev++; } } }); }
  /** one delivery of the morning's, at most, and not every morning: what is really standing in there, dearest first, and only if it is worth the walk. The other shop's you find for yourself */
  private deliveryNews() { this.newsAt = 0; if (!this.deliveries.length || this.scarceDice() < 0.3) return; const best = this.items.filter((i) => i.slot?.prize && i.state === ItemState.World && !i.taken && this.deliveries.includes(i.slot.shop) && LOOT[i.kind].rarity >= 2).sort((a, b) => LOOT[b.kind].cash - LOOT[a.kind].cash)[0]; if (best) this.events.push({ t: "delivery", shop: PLACED.findIndex((p) => p.plan.id === best.slot!.shop), kind: best.kind }); }
  /** is anything kept back at all? (RB44: RIVET is, in a match) */
  private get rationing(): boolean { const S = this.stocking; return !!(S.shelf || S.prize || S.deliver) || (this.matchOn && Object.keys(OWN_CUT).length > 0); }
  /** the places a plan has a say over */
  private rationed(it: SimItem): boolean { return !!it.slot && !it.slot.drop && !it.loan && !this.riders.some((q) => q.it === it) && LOOT[it.kind].shop !== "police"; }
  /** which shops have a delivery this morning: never the ones that had yesterday's */
  private pickDeliveries() { const S = this.stocking; this.deliveries = []; if (!S.deliver) return; const l = [...new Set(this.items.filter((i) => i.slot?.prize && this.rationed(i)).map((i) => i.slot!.shop))].filter((q) => !this.lastRich.includes(q)); for (let k = 0; k < S.deliver && l.length; k++) this.deliveries.push(l.splice(Math.floor(this.scarceDice() * l.length), 1)[0]); this.lastRich = this.deliveries; }
  /** opening time on the first day: the plan's share of every shop's places is cleared, and the deliveries put out */
  private thin() {
    const S = this.stocking; if (!this.rationing) return; this.pickDeliveries(); const R = this.scarceDice;
    for (const [prize, l] of this.shelves()) { const rich = prize && this.deliveries.includes(l[0].slot!.shop), out = l.filter((i) => !i.sold); if (rich) { for (const it of l) this.putOutRich(it, true); continue; } for (let n = out.length - filled(l.length, cutOf(S, l[0].slot!.shop, prize, this.matchOn), R); n > 0; n--) { const it = out.splice(Math.floor(R() * out.length), 1)[0]; it.sold = true; it.serial = 0; it.state = ItemState.Gone; it.respawnT = Infinity; } }
  }
  /** every shop's shelves, and every shop's prize places */
  private shelves(): [boolean, SimItem[]][] { const m = new Map<string, SimItem[]>(); for (const i of this.items) if (this.rationed(i)) { const k = `${i.slot!.shop}/${i.slot!.prize ? 1 : 0}`; m.set(k, [...(m.get(k) ?? []), i]); } return [...m].map(([k, l]) => [k.endsWith("1"), l]); }
  /** the bare places that are to be filled this morning */
  private rations(): Set<SimItem> {
    const S = this.stocking, out = new Set<SimItem>(), R = this.scarceDice; this.pickDeliveries();
    for (const [prize, l] of this.shelves()) { const bare = l.filter((i) => i.sold && i.state === ItemState.Gone), rich = prize && this.deliveries.includes(l[0].slot!.shop), want = rich ? l.length : filled(l.length, cutOf(S, l[0].slot!.shop, prize, this.matchOn), R); for (let n = want - (l.length - bare.length); n > 0 && bare.length; n--) out.add(bare.splice(Math.floor(R() * bare.length), 1)[0]); }
    return out;
  }
  /** one place, rolled afresh and put out (false: nothing it may hold) */
  private putOutRich(it: SimItem, rich: boolean): boolean {
    this.renew(it); it.sold = false; it.serial = ++this.serials; it.respawnT = 0;
    const k = rollSlot(it.slot!, this.items.filter((o) => o !== it && o.slot?.shop === it.slot!.shop && o.state === ItemState.World && !o.sold).map((o) => o.kind), this.stockRng, it.kind, rich); if (k === NOTHING) { it.sold = true; it.serial = 0; it.state = ItemState.Gone; it.respawnT = Infinity; return false; }
    it.kind = k; it.state = ItemState.World; it.x = it.homeX; it.y = it.homeY; it.z = it.homeZ; it.yaw = facing(it.slot!, k) ?? 0; it.by = it.owner = -1; it.rest = true; it.moved = this.tick; return true;
  }
  restockShops(): number {
    this.restockAt = 0;
    // (RB22.6) a forklift left lying about the city is back in the yard by morning (one that's being driven stays stolen)
    if (this.forkT && this.fork.mode !== 0 && this.forkT.pusher < 0) this.forkBack();
    let n = 0; const bare = this.noPrize = bareShops(this.stockRng);
    // (RB39) a small shop with nothing in its best place this morning: what stood there untouched was sold before you were up. What somebody has moved is theirs
    for (const it of this.items) if (it.slot?.main && bare.has(it.slot.shop) && it.state === ItemState.World && !it.sold && !it.taken && Math.hypot(it.x - it.homeX, it.z - it.homeZ) < 0.05) { it.sold = true; it.serial = 0; it.state = ItemState.Gone; it.respawnT = Infinity; it.moved = this.tick; }
    const ration = this.rationing ? this.rations() : null; // (RB41: which places are filled today. Plan A: all of them)
    for (const it of this.items) {
      if (!it.sold || it.state !== ItemState.Gone || (it.slot?.main && bare.has(it.slot.shop) && !this.deliveries.includes(it.slot.shop))) continue;
      if (ration && this.rationed(it) && !ration.has(it)) continue;
      this.renew(it); it.sold = false; it.serial = ++this.serials; it.respawnT = 0;
      if (it.slot) { const k = rollSlot(it.slot, this.items.filter((o) => o !== it && o.slot?.shop === it.slot!.shop && o.state === ItemState.World && !o.sold).map((o) => o.kind), this.stockRng, it.kind, this.deliveries.includes(it.slot.shop)); // (fresh stock: never the same thing in the same place again)
        if (k === NOTHING) { it.sold = true; it.serial = 0; continue; } it.kind = k; } // (RB39: the shop is full of all this place could hold. It stays bare till tomorrow, rather than break a cap)
      it.taken = it.night = false; it.state = ItemState.World; it.x = it.homeX; it.y = it.homeY; it.z = it.homeZ; it.yaw = it.slot ? facing(it.slot, it.kind) ?? 0 : 0; it.vx = it.vy = it.vz = 0; it.spin = 0; it.by = -1; it.owner = -1; it.rest = true; it.moved = this.tick;
      n++;
    }
    this.topUp();
    if (n) this.events.push({ t: "stocked", n });
    return n;
  }
  /** (RB37) what the forts want whole is always about: an ordinary thing or two on the hardware shop's shelves becomes one, before anybody is in to see */
  private topUp() {
    const at = this.items.filter((i) => i.slot && i.state === ItemState.World && !i.sold && Math.hypot(i.x - i.homeX, i.z - i.homeZ) < 0.05), wants = (level: number, kind: number) => goodsOf(level).some((w) => fitsWant(w, kind));
    // (the pile up north always has one of each: that is what it is for)
    { const pile = at.filter((i) => i.slot!.drop); for (const s of STAPLES) { if (pile.some((i) => wants(s.level, i.kind))) continue; const i = pile.filter((x) => !STAPLES.some((q) => wants(q.level, x.kind)) && x.slot!.dept === "power")[0] ?? pile.find((x) => !STAPLES.some((q) => wants(q.level, x.kind))); if (i) { i.kind = kindOf(s.stock[Math.floor(this.stockRng() * 2)]); i.yaw = 0; i.moved = this.tick; } } }
    for (const [n, kind] of staples(at.map((i) => ({ slot: i.slot!, kind: i.kind })), (level) => this.items.filter((i) => i.state === ItemState.World && !i.sold && wants(level, i.kind)).length, wants, this.stockRng)) { const it = at[n]; it.kind = kind; it.yaw = facing(it.slot!, kind) ?? 0; it.moved = this.tick; }
  }

  // ------------------------------------------------------------------------------------------------- the step
  profile?: {physics:number;npc:number};
  step() {
    const tProfile=this.profile?performance.now():0;
    this.tick++;
    // (RB43.3) THE SHOW BEFORE THE MATCH: the city is a stage set. Nobody moves, no policeman walks, nothing is rolled, earned or counted; what anybody presses is thrown away, not saved up
    if (this.staged) { for (const p of this.players.values()) { const last = p.queue.length ? p.queue[p.queue.length - 1].seq : p.ackSeq; p.queue.length = p.deferred.length = 0; if (last > p.ackSeq) p.ackSeq = last; p.allowance = INPUT_ALLOWANCE; } return; }
    if (!this.over) this.fortStep(); // (RB23.1: a fort that is finished stands before anyone moves)
    this.hoistStep(); // (before anyone moves: a car on its way down catches whoever is under it, THEN it is in the way)
    for (const p of this.players.values()) {
      if (!p.connected) { stepMovement(p.move, NEUTRAL(p.ackSeq, p.move), this.arena); continue; } // settles to a stop
      p.allowance = Math.min(INPUT_ALLOWANCE, p.allowance + 1);
      let n = 0;
      while (p.queue.length && n < MAX_INPUTS_PER_TICK && p.allowance >= 1) {
        let inp = p.queue.shift()!;
        const star = this.matchOn && !this.over && SQUARE && this.phase === "prep" && starOf(this.show, this.tick) === p.slot && inPlot(YARD.forts[p.slot], p.move.x, p.move.z, 0.3); // (RB43: their minute of fame)
        if (star) p.starred = true; else if (p.starred) this.backstage(p); // (and back where the morning finds everybody, once the camera has gone)
        if (this.matchOn && !star && (frozenAt(this.tick) || this.over)) inp = { ...inp, mx: 0, mz: 0, sprint: false, jump: false, crouch: false, dodge: false };
        const body = p.move;
        if (body.slideT > 0 && body.vx*body.vx + body.vz*body.vz > 100 && !this.truce)
          this.smash(p,Math.atan2(body.vx,body.vz),1.52);
        const wasX = body.x, wasZ = body.z;
        const ev = stepPlayer(p.move, inp, this.arena, this.gearOf(p) | (this.snaresOn && stuckAt(YARD.forts, this.fortLv, this.snares, p.slot, p.move.x, p.move.y, p.move.z) ? STUCK : 0) | wetHere(this.seed, this.tick, p.move), this.solidsFor(p)); if (star) penIn(YARD.forts[p.slot], p.move);
        if (ev === "slip") { // what's in your hands goes flying, and one thing from a pocket
          this.unclaim(p);
          this.spill(p);
          p.punchT = 0;
          this.events.push({ t: "slip", p: p.slot });
        } else if (ev === "bonk") this.events.push({ t: "bonk", p: p.slot });
        if (this.matchOn && !star) { const d = Math.sqrt((body.x - wasX) ** 2 + (body.z - wasZ) ** 2); if (d < 1) { p.tally.metres += d; p.round.metres += d; } }
        p.ackSeq = inp.seq;
        p.allowance--; n++;
        while (p.deferred.length && p.deferred[0].a.at! <= p.ackSeq) this.apply(p, p.deferred.shift()!.a);
      }
      while (p.deferred.length && p.deferred[0].until <= this.tick) this.apply(p, p.deferred.shift()!.a);
      if (p.windAt !== undefined && (this.truce || !this.freeFist(p))) p.windAt = undefined;
      if (p.punchCd > 0) p.punchCd -= SIM_DT;
      if (p.throwCd > 0) p.throwCd -= SIM_DT;
      if (p.steadyT > 0) p.steadyT -= SIM_DT;
      if (p.move.knockT > 0 && this.matchOn) { p.tally.floor += SIM_DT; p.round.floor += SIM_DT; }
      if (p.hitT > 0 && (p.hitT -= SIM_DT) <= 0) { p.hits = 0; p.invRev++; }
      if (p.punchT > 0 && --p.punchT === 0) this.landPunch(p);
    }
    // BOWLING: a fast belly slide into someone who's standing takes their legs out
    for (const a of this.players.values()) {
      const m = a.move, sp = Math.sqrt(m.vx * m.vx + m.vz * m.vz);
      if (!a.connected || m.slideT <= 0 || sp < SLIDE.bowlSpeed || this.truce) continue; // (you can still slide about in the preparation: it just floors nobody)
      for (const b of this.players.values()) {
        const v = b.move;
        if (b === a || !b.connected || v.knockT > 0 || v.slideT > 0 || Math.abs(v.y - m.y) > 1) continue;
        const dx = v.x - m.x, dz = v.z - m.z, d = Math.sqrt(dx * dx + dz * dz);
        if (d > SLIDE.bowlReach + (a.gear & BIT.pads ? GEAR_FX.bowlReach : 0) || dx * m.vx + dz * m.vz <= 0) continue;
        if (sightBlocked(this.arena, m.x, m.y + 0.42, m.z, v.x, v.y + 0.42, v.z)) continue;
        this.bare(a); if (!this.knock(b, SLIDE.bowlDown)) continue; // (RB38.2: going for somebody's legs is going for them, even if it's them who can't be floored)
        const both = sp >= SLIDE.tumbleSpeed && this.knock(a, 0.8);
        v.vx = m.vx * 0.5; v.vz = m.vz * 0.5;
        m.vx *= SLIDE.bowlKeep; m.vz *= SLIDE.bowlKeep;
        this.events.push({ t: "bowl", by: a.slot, p: b.slot, both });
        break;
      }
    }
    if (this.contests.length) {
      const due = this.contests.filter((c) => c.closeTick <= this.tick);
      if (due.length) {
        this.contests = this.contests.filter((c) => c.closeTick > this.tick);
        for (const c of due) this.settle(c);
      }
    }
    for (const it of this.items) {
      if (it.state === ItemState.Held || it.state === ItemState.Pocket) {
        const p = this.players.get(it.owner);
        if (!p) { it.state = ItemState.World; it.owner = -1; it.rest = false; it.vx = it.vy = it.vz = 0; it.by = -1; it.moved = this.tick; continue; }
        const at = it.state === ItemState.Pocket ? { fwd: 0, up: 0.6 } : LOOT[it.kind].carry === "hands" ? CARRY_AT.hands : { fwd: CARRY_AT.heave.fwd, up: Math.max(0.12, Math.min(CARRY_AT.heave.up, 1.25 - LOOT[it.kind].size[1])) }; // (RB38.1: a tall thing is held lower, at its own size: you see who has got it)
        // (RB38.1) and what is too big to pick up is hauled along the ground
        if (it.state === ItemState.Held && hauled(it.kind)) { const h = haulStep(this.arena, (p.haul ??= haulFrom(it, p.move)), p.move, it.kind, SIM_DT, p.slot); it.x = h.x; it.y = h.y; it.z = h.z; it.yaw = h.yaw; it.moved = this.tick;
          if (h.lost) { const why = h.lost; p.held = 0; p.invRev++; this.setDown(p, it, why === "fell"); this.carry(p); this.events.push({ t: "snag", by: p.slot, item: it.id, kind: it.kind, why }); } continue; }
        it.x = p.move.x + Math.sin(p.move.yaw) * at.fwd; it.z = p.move.z + Math.cos(p.move.yaw) * at.fwd;
        it.y = p.move.y + at.up; it.yaw = p.move.yaw; it.moved = this.tick;
      } else if (it.state === ItemState.World) {
        if (it.rest) continue;
        this.stepLoose(it);
      } else if ((it.respawnT -= SIM_DT) <= 0) {
        this.renew(it); it.state = ItemState.World; it.x = it.homeX; it.y = it.homeY; it.z = it.homeZ; it.yaw = it.slot ? facing(it.slot, it.kind) ?? 0 : 0; it.vx = it.vy = it.vz = 0; it.spin = 0; it.by = -1; it.rest = true; it.moved = this.tick;
        this.events.push({ t: "respawn", item: it.id });
      }
    }
    if (this.restockAt && this.tick >= this.restockAt) this.restockShops();
    if (this.newsAt && this.tick >= this.newsAt) this.deliveryNews();
    if (MAP === "city") { this.brakes(); if (this.trafficEnabled) this.traffic(); this.skittles(); this.forkStep(); }
    if (this.trolleys.length) this.carts();
    if (this.tricks.length) this.traps();
    this.ampStep();
    this.arcadeStep();
    const tStaff=this.profile?performance.now():0;
    this.staff.step(this); this.evidenceStep();
    if(this.profile){this.profile.physics+=tStaff-tProfile;this.profile.npc+=performance.now()-tStaff}
    const tod = timeOfDay(this.tick);
    if (this.matchOn && !this.over) this.matchStep(tod.phase, tod.day);
    this.wealthCheck();
    if (this.matchOn) this.buck.step({ seed: this.seed, tick: this.tick, round: tod.day, phase: this.over ? "over" : tod.phase, left: scavengeLeft(tod), bandits: this.tick % 30 === 15 ? [...this.players.values()].filter((p) => p.connected).map((p) => ({ slot: p.slot, level: this.fortLv[p.slot] ?? 1, cash: p.cash })) : [], over: this.over?.how ?? null });
    if (this.matchOn && MAP === "city" && !this.over) this.newsDesk(tod.phase);
    this.night = MAP === "city" && tod.night;
    if (tod.day !== this.stockDay) { if (this.stockDay) { this.restockAt = this.tick + 1; this.refillFinds(); }
      this.stockDay = tod.day; GEAR.forEach((g, i) => { this.stock[i] = g.stock; }); this.stock[SHOP_SIZE] = Math.min(TROLLEY.stock, this.trolleysLeft()); this.stock[SHOP_SIZE + 1] = GATES.stock; this.shopRev++; this.events.push({ t: "restock" }); } // (the BUY stall: fresh stock each morning)
    const tPolice=this.profile?performance.now():0;
    this.cops.step(this);
    this.squad.step(this, MAP === "city" ? { cars: this.cars, n: CROWD_COUNT, px: this.pedX, pz: this.pedZ, junk: this.roadJunk() } : undefined);
    if(this.profile)this.profile.npc+=performance.now()-tPolice
    // (Blake, RB14: a cop who merely SEES you with loot does nothing. Cops come when a shop calls it in or your heat is up.)
    for (const p of this.players.values()) if (p.jailT > 0 && --p.jailT === 0) { p.jailT = 1; this.setFree(p.slot, "served"); }
  }

  /** (RB18) RIVET HARDWARE's forklift, on its loop round the lumber yard: in its way = knocked flat, as by a (slow) car. */
  // ---- THE MATCH (RB23.0): rounds of day, night and preparation; the richest when the last night ends wins
  /** is this a match with rounds (the clock says so when the match is made)? */
  // (a new match starts with no sudden death on its clock, whatever the last one in this page ended with)
  readonly matchOn = ((CLOCK.sudden = 0), (CLOCK.end = 0), CLOCK.rounds > 0);
  phase: Phase = this.matchOn ? "ready" : "day";
  /** how the match ended (null until it has) */
  private fortIds = new Set<number>();
  /** loose things inside somebody's fence (put here when they move: only what has just been let go of, thrown or tipped is ever looked at, not the whole city) */
  private readonly strays = new Set<number>();
  /** whose plot is this spot on? (-1: nobody's) */
  /** (RB39) is a thing standing HERE delivered to this fort? Its own middle, inside that fence (in a match on the city; anywhere else there are no fences, and the bandit's own place decides, as it always did) */
  delivered(slot: number, x: number, z: number): boolean { const p = this.players.get(slot); return this.matchOn && MAP === "city" ? this.plotAt(x, z) === slot : !!p && this.home(p); }
  private plotAt(x: number, z: number): number { for (let s = 0; s < YARD.forts.length; s++) { const f = YARD.forts[s]; if (Math.abs(x - f.x) < 20 && Math.abs(z - f.z) < 20 && inPlot(f, x, z)) return s; } return -1; }
  /** the loose loot banking at each fort: on the ground, or in a trolley nobody else has hold of */
  private looseAtHome(): number[][] {
    const out: number[][] = [];
    if (MAP !== "city") return out;
    for (const t of this.trolleys) if (t.state !== 0 && t.load.length && Math.abs(t.x) < 60 && Math.abs(t.z) < 60) for (const id of t.load) this.strays.add(id);
    for (const id of this.strays) {
      const it = this.item(id)!, cart = it.cart ? this.trolleys[it.cart - 1] : undefined, slot = it.state === ItemState.World ? this.plotAt(it.x, it.z) : -1;
      if (slot < 0) { this.strays.delete(id); continue; }
      if (this.trickOf(it) || it.gear || it.y > 3 || (cart && cart.pusher >= 0 && cart.pusher !== slot) || Math.hypot(it.x - it.homeX, it.z - it.homeZ) < 0.05) continue; // (a thing still in its own place in the world isn't a delivery)
      (out[slot] ??= []).push(id);
    }
    return out;
  }
  /** (RB23.0.1) no player may floor another outside scavenging (the countdown, the preparation, the end) */
  /** (RB43.3) is the show before the match on? From START to GO */
  get staged(): boolean { return CLOCK.pre > 0 && timeOfDay(this.tick).phase === "ready"; }
  get truce(): boolean { return this.matchOn && this.phase !== "day" && this.phase !== "night" && this.phase !== "sudden"; }
  /** `winner` is a slot, or -1 for a draw (`tied`: the slots level at the top) */
  over: Over | null = null;
  /** (RB23.0.2) SUDDEN DEATH is on: who is level, and when each of them got THE GOLDEN DUCK home (0: they haven't) */
  sudden: { tied: number[]; home: number[] } | null = null;
  /** what a player is worth: the cash they hold and what their stash would fetch at the stall */
  scoreOf(p: SimPlayer): Score {
    const w = worthOf(p.cash, stashValue(p.bank), p.mats, GEAR.reduce((n, g) => n + (p.owned & gearBit(g.id) ? g.price : 0), 0), p.fortSpent + p.fortParts);
    return { slot: p.slot, name: p.name, ...w };
  }

  // ------------------------------------------------------------------------------------------------- the forts' levels (RB23.1)
  /** each fort's level, 1 to 6 (the map's walls follow it: `setFortLevel`) */
  readonly fortLv: number[] = YARD.forts.map(() => 1);
  /** (RB23.2) goes up whenever anyone's stash changes: what is on display in the forts is sent again */
  stashRev = 1;
  fortRev = 1;
  /** forts being built: each becomes `to` at tick `at` */
  private fortJobs: { slot: number; to: number; at: number }[] = [];
  /** is this player AT HOME? In a match on the city that is anywhere inside their fence (Blake); otherwise on the mat. */
  /** is that fort going up a level at this moment? */
  fortBusy(slot: number): boolean { return this.fortJobs.some((j) => j.slot === slot); }
  home(p: SimPlayer): boolean {
    const f = YARD.forts[p.slot];
    return !!f && (this.matchOn && MAP === "city" ? inPlot(f, p.move.x, p.move.z) : inRing(p.move, f.mat));
  }
  /** E at your own UPGRADES board: pay, and the hammering starts */
  private fortUp(p: SimPlayer, sure = false) {
    const f = YARD.forts[p.slot], lv = this.fortLv[p.slot];
    if (MAP !== "city" || !f || this.over || lv >= FORT_MAX || p.jailT > 0 || p.move.knockT > 0 || this.fortJobs.some((j) => j.slot === p.slot)) return;
    const cost = FORT.cost[lv];
    if (!inRing(p.move, YARD.buildPad ?? fortFrame(f).pad) || p.cash < cost) return; // (RB28, Blake: you pay DODGY DAVE; it is built at your fort)
    if (Object.keys(partsShort(lv, p.mats)).length) return; // (RB30: and it takes materials)
    // (RB37) and THINGS, whole: all of them or none. Nothing out of the safe, or marked not for sale, unless they have said yes to that; and nothing somebody has their hands on
    const goods = goodsFrom(lv, p.bank); if (goods.some((g) => !g.rec || ((g.rec.safe || g.rec.favourite) && !sure) || [...this.players.values()].some((o) => o.lift?.rec === g.rec!.id))) return;
    for (const g of goods) { p.bank.splice(p.bank.indexOf(g.rec!), 1); p.fortParts += saleValue(g.rec!); } if (goods.length) this.stashRev++;
    for (const m of MATERIALS) { const n = FORT.parts[lv]?.[m] ?? 0; p.mats[m] -= n; p.matsUsed[m] += n; }
    p.cash -= cost; p.fortSpent += cost; p.fortParts += partsWorth(lv); p.invRev++;
    this.fortJobs.push({ slot: p.slot, to: lv + 1, at: this.tick + Math.round(FORT.build * SIM_HZ) });
    this.events.push({ t: "fort", slot: p.slot, to: lv + 1, by: p.slot, cost });
  }
  // ------------------------------------------------------------------------------------------------- home security (RB33; the rules' reasons are in snares.ts)
  /** what is fitted at each fort (snareBit) */
  readonly snares: number[] = YARD.forts.map(() => 0);
  /** the tick each fort's mat and glove are ready again; and who each fort's bell has already rung for */
  private snareRest = YARD.forts.map(() => ({ mat: 0, glove: 0 }));
  private rung = YARD.forts.map(() => [] as number[]);
  /** they work at night, while the forts are open: nobody is thrown out of a market fort by day */
  get snaresOn(): boolean { return MAP === "city" && this.matchOn && (this.phase === "night" || this.phase === "day") && !this.over; }
  /** at DAVE's: pay, and it is fitted there and then */
  private fitSnare(p: SimPlayer, n: number) {
    const w = SNARES[n - 1], f = YARD.forts[p.slot], bit = 1 << (n - 1);
    if (MAP !== "city" || !w || !f || this.over || p.jailT > 0 || p.move.knockT > 0 || this.snares[p.slot] & bit || snareCount(this.snares[p.slot]) >= SNARE_ROOM[this.fortLv[p.slot]]) return;
    if (!inRing(p.move, YARD.buildPad ?? fortFrame(f).pad) || p.cash < w.price || MATERIALS.some((m) => p.mats[m] < (w.parts[m] ?? 0))) return;
    for (const m of MATERIALS) { const k = w.parts[m] ?? 0; p.mats[m] -= k; p.matsUsed[m] += k; }
    p.cash -= w.price; p.fortSpent += w.price; p.fortParts += snareWorth(bit) - w.price; p.invRev++;
    this.snares[p.slot] |= bit; this.fortRev++;
    this.events.push({ t: "fitted", slot: p.slot, what: w.id, cost: w.price });
  }
  private snareStep() {
    YARD.forts.forEach((f, slot) => {
      const mask = this.snares[slot]; if (!mask) return;
      const lv = this.fortLv[slot], rest = this.snareRest[slot], fr = fortFrame(f);
      for (const p of this.players.values()) {
        const m = p.move;
        if (p.slot === slot || !p.connected || p.jailT > 0) continue;
        const inside = inPlot(f, m.x, m.z);
        // THE BELL: once a visit, for anybody in the plot who isn't creeping
        if (mask & snareBit("bell") && inside) {
          const last = this.rung[slot][p.slot] ?? 0;
          if (last && this.tick - last < SNARE_FX.bellRest * SIM_HZ) this.rung[slot][p.slot] = this.tick; // (still here, or back too soon: she has said it once)
          else if (!m.crouching) { this.rung[slot][p.slot] = this.tick; this.events.push({ t: "snare", what: "bell", p: p.slot, from: slot, spilled: 0 }); }
        }
        if (m.knockT > 0 || m.y > 0.4 || Math.abs(m.x - f.x) > 12 || Math.abs(m.z - f.z) > 12) continue;
        const [u, v] = inFrame(f, m.x, m.z);
        // (RB33.1) WHEELS are no way round it. The mat throws whoever is pushing a trolley and the trolley stays where it was; it can't shift a forklift. The glove takes a driver clean out of the seat.
        // (Neither can be ducked or hopped with your hands on a handle: that is the price of the trolley.)
        const cart = this.cartOf(p), off = () => { if (cart) { this.letGo(p); if (cart.fork) this.stepOff(p, cart); } };
        // THE MAT: only on your way IN (it would be a lift home for a thief on the way out)
        if (mask & snareBit("mat") && !cart?.fork && this.tick >= rest.mat && m.grounded && m.vx * fr.fx + m.vz * fr.fz < -0.5 && onPatch(patchOf("mat", lv), u, v)) {
          rest.mat = this.tick + Math.round(SNARE_FX.matRest * SIM_HZ);
          off(); this.unclaim(p); m.slideT = 0; m.dodgeT = 0; m.mantleT = 0;
          m.vx = fr.fx * SNARE_FX.matOut; m.vz = fr.fz * SNARE_FX.matOut; m.vy = SNARE_FX.matUp; m.grounded = false; m.stumbleT = Math.max(m.stumbleT, SNARE_FX.matFlail);
          this.events.push({ t: "snare", what: "mat", p: p.slot, from: slot, spilled: 0 }); continue;
        }
        // THE GLOVE: at chest height, so anybody low goes under it
        if (mask & snareBit("glove") && this.tick >= rest.glove && !m.crouching && onPatch(patchOf("glove", lv), u, v)) {
          const had = p.pockets.length + Number(!!p.held);
          if (m.immuneT > 0) continue; off();
          if (!this.knock(p, SNARE_FX.gloveDown, true)) continue;
          rest.glove = this.tick + Math.round(SNARE_FX.gloveRest * SIM_HZ);
          m.vx = fr.fx * SNARE_FX.gloveShove; m.vz = fr.fz * SNARE_FX.gloveShove;
          this.events.push({ t: "snare", what: "glove", p: p.slot, from: slot, spilled: had });
        }
      }
    });
  }
  private fortStep() {
    for (let i = this.fortJobs.length - 1; i >= 0; i--) { const j = this.fortJobs[i]; if (this.tick >= j.at) { this.fortJobs.splice(i, 1); this.setFort(j.slot, j.to); } }
  }
  /** is a body standing here inside something solid (from its shins to its head)? */
  private stuck(x: number, y: number, z: number, r: number, tall = 1.6): boolean {
    for (const b of nearBoxes(this.arena, x, z, r + 0.5)) {
      if (y + tall < b.y - b.h / 2 || y + 0.05 > b.y + b.h / 2) continue;
      if (footSd(b, x, z).d < r - 0.03) return true;
    }
    return false;
  }
  /** The fort stands at this level NOW: its walls are solid, the police know the way round it, and nobody and nothing is left inside a wall. */
  setFort(slot: number, level: number) {
    const f = YARD.forts[slot];
    if (MAP !== "city" || !f) return;
    level = Math.max(1, Math.min(FORT_MAX, level | 0));
    this.fortLv[slot] = level; this.fortRev++;
    setFortLevel(this.arena, slot, level);
    this.cops.refit(f.x - PLOT.r1, f.z - PLOT.r1, f.x + PLOT.r1, f.z + PLOT.r1);
    const yard = fortFrame(f).yard;
    let k = 0;
    const spot = () => { const a = k++ * 2.4, r = k === 1 ? 0 : 0.9; return { x: yard.x + Math.cos(a) * r, z: yard.z + Math.sin(a) * r }; };
    for (const p of this.players.values()) {
      const m = p.move;
      if (p.jailT > 0 || !inPlot(f, m.x, m.z, -1.5) || !this.stuck(m.x, m.y, m.z, PLAYER.radius)) continue;
      const s = spot(); m.x = s.x; m.z = s.z; m.y = 0; m.vx = m.vy = m.vz = 0; m.slideT = 0; m.dodgeT = 0; m.mantleT = 0; m.grounded = true;
    }
    for (const it of this.items) {
      if (it.state !== ItemState.World || it.cart || !inPlot(f, it.x, it.z, -1.5) || !this.stuck(it.x, it.y, it.z, 0.12, 0.3)) continue;
      const s = spot(); it.x = s.x; it.z = s.z; it.y = 0; it.vx = it.vy = it.vz = 0; it.rest = true; it.moved = this.tick;
    }
    for (const t of this.trolleys) {
      if (t.state === 0 || t.pusher >= 0 || !inPlot(f, t.x, t.z, -1.5) || !this.stuck(t.x, t.y, t.z, 0.4, 1)) continue;
      const s = spot(); t.x = s.x; t.z = s.z; t.moved = this.tick;
    }
    this.events.push({ t: "fortup", slot, level });
  }
  // ------------------------------------------------------------------------------------------------- THE NEWS (RB38.1: sim/broadcast.ts has the words and the reasons)
  /** the round-up on everybody's screen between rounds (null: it isn't on) */
  show: Broadcast | null = null;
  private readonly said = new Set<number>(); private readonly given = new Map<string, number>();
  private freshRound(p: SimPlayer) { p.round = newTally(); p.roundFrom = p.cash + p.spent + p.fortSpent; p.roundGear = p.spent; }
  /** what each of them did this round, as counted; before anything is put away */
  private facts(): RoundFacts[] {
    const best = new Map<number, number>();
    // (the dearest thing they got home. What is in somebody's SAFE is their business: it is never named)
    for (const p of this.players.values()) best.set(p.slot, p.round.best >= 0 && !p.bank.some((r) => r.safe && r.kind === p.round.best) ? p.round.best : -1);
    return [...this.players.values()].filter((p) => p.connected).map((p) => ({ slot: p.slot, name: p.name, r: { ...p.round, gear: p.spent - p.roundGear }, money: p.cash + p.spent + p.fortSpent - p.roundFrom, worth: p.round.worth ?? 0, lost: 0, level: this.fortLv[p.slot] ?? 1, cash: p.cash, round: 0, last: false, best: best.get(p.slot)!, others: [] }));
  }
  private backstage(p: SimPlayer) { p.starred = false; const sp = this.arena.spawns[p.slot % this.arena.spawns.length], m = p.move; m.x = sp.x; m.z = sp.z; m.y = 0; m.vx = m.vy = m.vz = 0; m.knockT = m.stumbleT = m.slideT = m.dodgeT = m.mantleT = 0; m.grounded = true; if (sp.yaw !== undefined) m.yaw = sp.yaw; }
  private broadcast(facts: RoundFacts[], round: number) {
    if (!facts.length) { this.show = null; return; }
    const worth = new Map(this.standings().map((x) => [x.slot, x.total])), order = [...facts].sort((a, b) => worth.get(a.slot)! - worth.get(b.slot)! || a.slot - b.slot), rng = makeRng(this.seed * 131 + round * 17); // (the one to beat goes last)
    const secs = CLOCK.prep, per = Math.min(SHOW.cap, (secs - SHOW.open - SHOW.close) / order.length); // (however many there are, everybody gets a turn: friends who turned up in round four make it quicker, never cut off)
    const reports = order.map((f) => { const l = lineFor(f, this.said, rng()); return { slot: f.slot, name: f.name, fort: FORT_NAMES[f.level], level: f.level, up: f.r.fort > 0, money: f.money, banked: f.r.banked, kos: f.r.kos, extra: extraFor(f), best: f.best, line: l.text, mood: l.mood } as Broadcast["reports"][number]; });
    // (RB43.1) BUCK BOXLEY has a remark recorded for some of it. What he says IS the line then
    const said = remarks(order, worth, this.buck.hat, round, per); said.forEach((c, i) => { if (c) { reports[i].line = c.says; reports[i].clip = c.id; } }); const hello = order.length > 1 ? this.buck.hat.pull("recap", round, true) : null; if (hello) this.buck.hat.used(hello, round);
    this.show = { round, rounds: CLOCK.rounds, at: this.tick, secs, per, open: hello ? hello.says : OPENERS[(round - 1 + this.seed) % OPENERS.length], ...(hello ? { clip: hello.id } : {}), reports, awards: roundAwards(facts, this.given), close: round + 1 >= CLOCK.rounds ? CLOSERS[4] : CLOSERS[(round - 1 + this.seed) % 4], lead: order[order.length - 1].slot };
    this.showRev++;
  }
  showRev = 1;

  private matchStep(phase: Phase, round: number) {
    this.trouble?.step(timeOfDay(this.tick)); if (phase === "day" || phase === "night") this.hotStep(timeOfDay(this.tick));
    // BANKING: stood in your own fort with loot on you (or on what you push or drive), each thing goes in by itself
    // ten seconds after IT got there (RB23.0.1: one clock for the lot let a thing grabbed at 9.5 s bank at 10).
    // Step out, or get knocked down, and every count starts again.
    if (phase === "day" || phase === "night") {
      // (RB33.1) AND LOOSE LOOT inside a fence, whoever threw it there and wherever its owner has gone: it is the fort owner's in ten seconds unless somebody picks it up first. One count a thing, and the
      // same count whether it is in their hands or on their grass, as long as it never leaves the plot.
      const inFort = new Set<number>(), loose = this.looseAtHome();
      for (const p of this.players.values()) {
        const fort = YARD.forts[p.slot], cart = this.cartOf(p), lying = p.connected ? loose[p.slot] ?? [] : [];
        const home = p.connected && !!fort && this.home(p) && p.move.knockT <= 0 && p.jailT <= 0;
        // (RB39, the review: "the player stands inside while the merchandise remains outside and still receives banking progress". It did: everything went by where the BANDIT stood.)
        // What is ON you (pockets, a thing in your hands) goes by where you stand. What has a place of its OWN goes by that place: a thing you are hauling by its own middle, a trolley's load by the trolley. One line
        // for all of them, the same one a thing let go of is judged by (`plotAt`): its middle inside your fence. So a piano half through the gate isn't home, and one that is in counts though you stand in the gateway.
        const up = p.connected && !!fort && p.move.knockT <= 0 && p.jailT <= 0, ids: number[] = [];
        const down = this.unpack(p, home && this.matchOn); if (down) lying.push(down); if (home) for (const id of p.pockets) ids.push(id);
        if (up && p.held) { const it = this.item(p.held)!; if (hauled(it.kind) ? this.delivered(p.slot, it.x, it.z) : home) ids.push(p.held); }
        if (up && cart && this.delivered(p.slot, cart.x, cart.z)) /* (the forklift too: in its seat your place is its place, so this is the same line for all of them) */ for (const id of cart.load) ids.push(id);
        for (let i = ids.length - 1; i >= 0; i--) if (!(ids[i] > 0) || this.trickOf(this.item(ids[i]))) ids.splice(i, 1);
        for (const id of lying) if (!ids.includes(id)) ids.push(id);
        const dep = lying.length; if (dep !== p.lying) { p.lying = dep; p.invRev++; }
        if (!ids.length && p.banking.length) { p.banking = []; p.invRev++; }
        if (!ids.length) { if (p.bankAt) { p.bankAt = 0; p.invRev++; } continue; }
        const ripe = new Set<number>();
        let first = 0;
        for (const id of ids) {
          const it = this.item(id)!;
          if (!it.fortAt || it.fortOf !== p.slot) { it.fortAt = this.tick; it.fortOf = p.slot; this.fortIds.add(id); }
          if (this.tick - it.fortAt >= MATCH.bank * SIM_HZ) ripe.add(id); else { inFort.add(id); if (!first || it.fortAt < first) first = it.fortAt; }
        }
        const list = ids.filter((id) => !ripe.has(id)).map((id) => { const it = this.item(id)!; return [id, it.kind, it.fortAt! + MATCH.bank * SIM_HZ] as [number, number, number]; }).sort((a, b) => a[2] - b[2]); // (RB37: the queue on their screen)
        if (list.length !== p.banking.length || list.some((r, i) => r[0] !== p.banking[i][0] || r[2] !== p.banking[i][2])) { p.banking = list; p.invRev++; }
        if (ripe.size) this.bank(p, ripe, lying);
        // (the bar on screen counts the thing that goes in next)
        if (p.bankAt !== first) { p.bankAt = first; p.invRev++; }
      }
      // (a thing that has left its carrier's fort, or their hands, starts again next time)
      for (const id of this.fortIds) if (!inFort.has(id)) { const it = this.item(id); if (it) it.fortAt = 0; this.fortIds.delete(id); }
    }
    // SUDDEN DEATH: the first of the level bandits to hold THE GOLDEN DUCK in their own fort for five seconds wins
    if (phase === "sudden" && this.sudden && !this.over) {
      const duck = this.items.find((i) => LOOT[i.kind].id === DUCK);
      for (const slot of this.sudden.tied) {
        const p = this.players.get(slot), fort = YARD.forts[slot];
        const has = !!p && !!duck && p.connected && !!fort && this.home(p) && p.move.knockT <= 0 && (p.held === duck.id || p.pockets.includes(duck.id));
        if (!has) { this.sudden.home[slot] = 0; if (p && p.bankAt) { p.bankAt = 0; p.invRev++; } continue; }
        if (!this.sudden.home[slot]) { this.sudden.home[slot] = this.tick; p!.bankAt = this.tick; p!.invRev++; }
        else if (this.tick - this.sudden.home[slot] >= MATCH.duck * SIM_HZ) { this.finish(slot); return; }
      }
    }
    this.raidStep(); this.gateStep();
    if (this.snaresOn) this.snareStep();
    if (phase === this.phase) return;
    if (phase === "day") { this.show = null; for (const p of this.players.values()) this.freshRound(p); this.raided.fill(0); this.raidRev++; this.layPicks(); } // (RB37: so many a round, day and night together)
    if (phase === "over" && this.over) { this.phase = phase; return; } // (the duck already settled it)
    const was = this.phase; this.phase = phase;
    if (phase === "prep" || phase === "over") {
      this.tallyUp(); const show = phase === "prep" ? this.facts() : [];
      // SCAVENGING IS OVER. (Blake: what you still carry is LOST: "avoid allowing the end-of-round teleport to become a
      // free loot delivery service".) Everyone is stood back at their own fort with empty hands, no stars, out of jail.
      const lost = [0, 0, 0, 0], took = [0, 0, 0, 0];
      for (const p of this.players.values()) {
        took[p.slot] = p.took; p.took = 0; p.bankAt = 0;
        if (p.jailT > 0) this.setFree(p.slot, "served");
        const cart = this.cartOf(p);
        const ids = [p.held, ...p.pockets, ...(cart ? cart.load : [])].filter((id) => id > 0 && !this.trickOf(this.item(id)));
        if (cart) { for (const id of [...cart.load]) if (!this.trickOf(this.item(id))) this.unload(this.item(id)!); this.letGo(p); }
        this.unclaim(p);
        for (const id of ids) this.forfeit(this.item(id)!);
        lost[p.slot] = ids.length;
        if (p.held && !this.trickOf(this.item(p.held))) p.held = 0;
        p.pockets = p.pockets.filter((id) => !!this.trickOf(this.item(id)));
        this.carry(p);
        const sp = this.arena.spawns[p.slot % this.arena.spawns.length], m = p.move;
        m.x = sp.x; m.z = sp.z; m.y = 0; m.vx = m.vy = m.vz = 0; m.knockT = 0; m.stumbleT = 0; m.slideT = 0; m.dodgeT = 0; m.mantleT = 0; m.immuneT = 0; m.grounded = true; if (sp.yaw !== undefined) m.yaw = sp.yaw;
        p.haul = undefined; p.steadyT = 0; p.searching = 0; p.windAt = undefined; p.deferred.length = 0; // (nothing half done is finished while everybody watches the news)
        p.heat = 0; p.punchT = 0; p.hits = p.hitT = 0; p.invRev++;
      }
      if (this.forkT && this.fork.mode !== 0) this.forkBack();
      // (RB23.0.1) AND WHAT WAS LEFT LYING ABOUT: a shop's thing dropped in the street, thrown over a fence or parked in a
      // trolley is gone too (back on its shelf with the morning's restock). Otherwise dropping it a second before the
      // bell kept it: a stockpile outside your fort, and no risk in carrying.
      let swept = 0;
      for (const it of this.items) {
        if (it.state !== ItemState.World || this.trickOf(it) || (LOOT[it.kind].shop === "street" && !it.loan) || it.gear) continue;
        const off = Math.hypot(it.x - it.homeX, it.z - it.homeZ) > 0.05; // (a wheel on a raised car is still in its place)
        if (!off && !it.cart) continue; // (still on its shelf)
        if (it.cart) this.unload(it);
        this.forfeit(it); swept++;
      }
      for (const r of this.impound.back) { const it = this.item(r.item); if (it && r.sort !== "gear" && !this.trickOf(it)) { this.forfeit(it); swept++; } } // (RB39.5: and what is in the back goes the same way as what is out on the shelf. Gear stays: it is somebody's)
      if (this.hotItem && (this.hot.state === 1 || this.hot.state === 2)) { if (this.hotItem.state !== ItemState.Gone) this.forfeit(this.hotItem); this.hot = { ...this.hot, state: 4, by: -1 }; this.hotSay("gone"); }
      if (phase === "prep") { for (const f of show) f.lost = lost[f.slot]; this.broadcast(show, round); }
      this.events.push({ t: "phase", to: phase, round, lost, took, swept });
      if (phase === "over") {
        if (was === "sudden") { this.finish(-1); return; } // (nobody got the duck home in time: a draw after all)
        // (RB23.0.1) level at the top is not settled by the order they joined in. (RB23.0.2, Blake: "Golden Duck sudden death".)
        const scores = this.standings(), tied = scores.filter((x) => x.total === scores[0]?.total).map((x) => x.slot);
        if (tied.length > 1) { this.suddenStart(tied); return; }
        this.finish(scores.length ? scores[0].slot : -1);
      }
      return;
    }
    void was;
    this.events.push({ t: "phase", to: phase, round }); if (phase === "day") this.newsAt = this.tick + 8 * SIM_HZ;
  }
  /** (RB43.3) what has happened since the last step, and how things stand, for the news desk */
  private newsFloor: Parameters<Editor["step"]>[0] | null = null;
  private newsDesk(phase: Phase) {
    const people = [...this.players.values()].filter((p) => p.connected).map((p) => ({ slot: p.slot, name: p.name, x: p.move.x, z: p.move.z, heat: p.heat, level: this.fortLv[p.slot] ?? 1, worth: this.tick % 30 === 7 ? this.scoreOf(p).total : 0, held: p.held ? this.item(p.held)?.kind ?? -1 : -1, jailed: p.jailT > 0 }));
    const f = { seed: this.seed, tick: this.tick, phase, left: scavengeLeft(timeOfDay(this.tick)) || Infinity, people, stuck: this.tick % 30 === 7 ? this.cars.standing(this.tick) : [] };
    this.newsFloor = f; for (; this.newsSeen < this.events.length; this.newsSeen++) this.editor.hear(this.events[this.newsSeen], f); this.editor.step(f); this.newsSeen = this.events.length;
  }
  private standings(): Score[] { return [...this.players.values()].map((p) => this.scoreOf(p)).sort((a, b) => b.total - a.total || a.slot - b.slot); }
  /** the match is over: `winner` is a slot, or -1 for a draw */
  private finish(winner: number, how: Over["how"] = this.sudden && winner >= 0 ? "duck" : "time") {
    const scores = this.standings(), top = scores.filter((x) => x.total === scores[0]?.total).map((x) => x.slot), duck = how === "duck";
    if (duck || how === "rich") { const i = scores.findIndex((x) => x.slot === winner); if (i > 0) scores.unshift(scores.splice(i, 1)[0]); } // (the winner heads the board, whatever the others are worth)
    // (the clock says OVER from here, for everyone: at the last bell it does by itself; a match won early, or in sudden death, stops it)
    const secs = this.tick / SIM_HZ;
    if (this.sudden) CLOCK.sudden = Math.min(CLOCK.sudden, Math.max(0.001, timeOfDay(this.tick).into));
    if (how === "rich") CLOCK.end = secs;
    this.tallyUp();
    const tally: Record<number, Tally> = {}; for (const p of this.players.values()) tally[p.slot] = { ...p.tally, gear: p.spent };
    this.over = { scores, winner, tied: winner < 0 && top.length > 1 ? top : undefined, duck: duck || undefined, how, secs: Math.max(0, secs - CLOCK.start), tally, levels: [...this.fortLv] };
    this.phase = "over";
    for (const p of this.players.values()) { if (p.bankAt) { p.bankAt = 0; p.invRev++; } p.punchT = 0; p.windAt = undefined; p.deferred.length = 0; this.unclaim(p); }
    this.events.push({ t: "over", ...this.over });
  }
  /** (RB30) the events up to here, counted into everyone's tally (each is counted once) */
  private counted = 0;
  private tallyUp() { for (; this.counted < this.events.length; this.counted++) { const e = this.events[this.counted]; count(e, (slot) => this.players.get(slot)?.tally); if (this.matchOn) { count(e, (slot) => this.players.get(slot)?.round); if (e.t === "bank") { const p = this.players.get(e.by); if (p) p.round.worth = (p.round.worth ?? 0) + e.worth; } } } }
  /**
   * (RB30) FILTHY RICH? Looked at once a step, after every sale and every fort finished that step: fort level 5 and $25,000 in cash, both at once.
   * It is won that instant, while there is business to be done (day, night or the preparation; not once the last bell has gone).
   * Two in the same sixtieth of a second: the one with more cash; still level, the higher fort; still level, nobody yet.
   */
  private heatTold = false;
  private wealthCheck() {
    if (!this.matchOn || this.over || (this.phase !== "day" && this.phase !== "night" && this.phase !== "prep")) return;
    const won: SimPlayer[] = [];
    for (const p of this.players.values()) {
      if (p.cash > p.tally.peak) p.tally.peak = p.cash;
      const w = wealthOf(p.cash, this.fortLv[p.slot] ?? 1);
      if (w.mark > p.mark) { p.mark = w.mark; this.events.push({ t: "rich", slot: p.slot, mark: w.mark, level: w.level }); }
      if (w.won) won.push(p);
    }
    if (!won.length) return;
    const best = (p: SimPlayer) => p.cash * 10 + (this.fortLv[p.slot] ?? 1); won.sort((a, b) => best(b) - best(a));
    // (as rich and as grand as each other in the same sixtieth of a second: nobody wins on a dead heat. The next to pull ahead does; if the bell goes first, THE GOLDEN DUCK settles it)
    const level = won.filter((p) => best(p) === best(won[0]));
    if (level.length > 1) { if (!this.heatTold) { this.heatTold = true; this.events.push({ t: "deadheat", tied: level.map((p) => p.slot) }); } return; }
    this.finish(won[0].slot, "rich");
  }
  /** SUDDEN DEATH: the level bandits are back at their forts (everyone is: the bell has just gone), THE GOLDEN DUCK is in
   *  the middle of the market, and for ninety seconds anything goes. */
  private suddenStart(tied: number[]) {
    CLOCK.sudden = MATCH.sudden;
    this.sudden = { tied, home: [0, 0, 0, 0] };
    this.phase = "sudden";
    const duck = this.items.find((i) => LOOT[i.kind].id === DUCK);
    if (duck) {
      for (const p of this.players.values()) { if (p.held === duck.id) { p.held = 0; this.carry(p); p.invRev++; } if (p.pockets.includes(duck.id)) { p.pockets = p.pockets.filter((id) => id !== duck.id); p.invRev++; } }
      duck.state = ItemState.World; duck.serial ||= ++this.serials; duck.owner = -1; duck.cart = 0; duck.x = YARD.duckHome.x; duck.z = YARD.duckHome.z; duck.y = duck.homeY; duck.vx = duck.vy = duck.vz = 0; duck.rest = true; duck.respawnT = 0; duck.moved = this.tick; duck.by = -1;
    }
    this.events.push({ t: "sudden", tied, secs: MATCH.sudden, x: YARD.duckHome.x, z: YARD.duckHome.z });
  }
  /** a thing its carrier has lost for good: a shop's goes back on its shelf with the morning's restock, a street thing turns up again */
  private forfeit(it: SimItem) {
    this.renew(it);
    const street = LOOT[it.kind].shop === "street";
    it.state = ItemState.Gone; it.owner = -1; it.cart = 0; it.rest = true; it.vx = it.vy = it.vz = 0; it.moved = this.tick;
    it.respawnT = street && !it.loan ? RESPAWN_S : Infinity; it.sold = !street && !it.loan;
  }
  /** (RB22.6) THE FORKLIFT. 0 = at work: its driver is on it and it is where the yard's loop says, `lag` ticks behind
   *  the clock (the time it has spent stopped). 1 = stopped where he was knocked off it. 2 = somebody has driven it off.
   *  Out of mode 0 it is trolley FORK_ID: loaded, banked and sent to everyone as trolleys are. */
  readonly fork = { mode: 0 as 0 | 1 | 2, lag: 0, x: 0, z: 0, yaw: 0, since: 0, rev: 0 };
  private forkT: Trolley | null = null;
  private driver: StaffState | null = null;
  /** take whatever is on it off, onto the ground beside it */
  private forkEmpty(t: Trolley) {
    t.load.forEach((id, k) => { const it = this.item(id)!, a = t.yaw + 1.6 + k * 1.3; it.cart = 0; it.rest = false; it.y = t.y + 0.3; it.vx = Math.sin(a) * 1.5; it.vz = Math.cos(a) * 1.5; it.vy = 1.5; it.by = -1; it.air = 0; it.moved = this.tick; });
    t.load = [];
  }
  /** back to work: off the map as a trolley, on the loop again from where the loop was when it stopped */
  private forkBack() {
    const t = this.forkT!, f = this.fork;
    const p = this.players.get(t.pusher); if (p) this.letGo(p);
    this.forkEmpty(t);
    if (t.state !== 0) this.cartsOut--;
    t.state = 0; t.pusher = -1; t.moved = this.tick; this.cartRev++;
    f.lag += this.tick - f.since; f.mode = 0; f.rev++;
    this.events.push({ t: "fork", how: "back", by: -1 });
  }
  private forkStep() {
    const t = this.forkT, d = this.driver, f = this.fork;
    if (!t || !d) { this.forklift(this.tick); return; }
    if (f.mode === 0) {
      const at = forkliftWorld(this.tick - f.lag)!;
      if (d.mode === StaffMode.Post) { d.x = at.x; d.z = at.z; d.yaw = at.yaw; this.forklift(this.tick - f.lag); return; }
      // he is off it (knocked off, or gone after a thief): it stops where it is, and from now on it is a thing in the yard
      f.mode = 1; f.x = at.x; f.z = at.z; f.yaw = at.yaw; f.since = this.tick; f.rev++;
      t.state = 1; t.x = at.x; t.z = at.z; t.y = 0; t.yaw = at.yaw; t.pusher = -1; t.load = []; t.tipT = 0; t.vx = t.vz = 0; t.moved = this.tick; this.cartsOut++; this.cartRev++;
      d.homeX = at.x; d.homeZ = at.z; d.homeYaw = at.yaw;
      // (he lands beside it, not under it)
      for (const side of [1, -1]) { const x = at.x + Math.cos(at.yaw) * 1.25 * side, z = at.z - Math.sin(at.yaw) * 1.25 * side; if (clearOf(this.arena, x, 0.9, z, 0.36)) { d.x = x; d.z = z; break; } }
      this.events.push({ t: "fork", how: "off", by: d.grudge });
      return;
    }
    // out of his hands. He climbs back on when he is at his post (where it stopped) and it is still there with nobody on it
    const home = t.state === 1 && t.pusher < 0 && Math.abs(t.x - f.x) + Math.abs(t.z - f.z) < 0.8;
    if (home && d.mode === StaffMode.Post) { this.forkBack(); return; }
    const p = this.players.get(t.pusher);
    if (p && t.state === 1) this.forkHits(p, t);
  }
  /** (Blake: "it knocks people flat. And everyone, yes.") Driven at more than a crawl, the forklift floors whoever it
   *  drives into: rivals, pedestrians, staff and cops on foot. A pedestrian or a cop where it's seen is reported as any hit is. */
  private forkHits(p: SimPlayer, t: Trolley) {
    const m = p.move, v2 = m.vx * m.vx + m.vz * m.vz;
    if (v2 < FORK.hit * FORK.hit) return;
    const v = Math.sqrt(v2), dx0 = m.vx / v, dz0 = m.vz / v, fx = Math.sin(t.yaw), fz = Math.cos(t.yaw);
    // (in its way = inside its outline, and on the side it is moving toward)
    // (RB22.7: and with no wall between them and the machine: its outline reaches a little past a thin wall it is pressed against)
    const inWay = (x: number, z: number, r: number): boolean => { const dx = x - t.x, dz = z - t.z; if (dx * dx0 + dz * dz0 < 0.15) return false; return Math.abs(dx * fx + dz * fz) < FORK.halfLen + r && Math.abs(dx * fz - dz * fx) < FORK.halfW + r && !walled(this.arena, t.x, t.z, x, z, 0.9); };
    for (const o of this.players.values()) {
      const om = o.move;
      if (o === p || !o.connected || om.knockT > 0 || om.immuneT > 0 || om.y > 1.4 || o.jailT > 0 || !inWay(om.x, om.z, PLAYER.radius)) continue;
      if (!this.knock(o, FORK.down)) continue;
      om.immuneT = FORK.down + CARS.grace;
      om.vx = dx0 * FORK.launch; om.vz = dz0 * FORK.launch; om.vy = FORK.up; om.grounded = false;
      this.events.push({ t: "splat", p: o.slot, car: -1 });
    }
    for (const st of this.staff.list) if (this.staff.hittable(st) && st.y < 1 && Math.abs(st.x - t.x) < 3 && Math.abs(st.z - t.z) < 3 && inWay(st.x, st.z, 0.3)) this.hitStaff(p, st);
    for (const c of this.cops.list) if (c.mode !== CopMode.Down && c.mode !== CopMode.Ride && Math.abs(c.x - t.x) < 3 && Math.abs(c.z - t.z) < 3 && inWay(c.x, c.z, 0.3)) this.cops.floor(this, c, p.slot, true);
    for (let i = 0; i < CROWD_COUNT; i++) { const w = this.crowd.at(i, this.tick, this.walker); if (!w.down && Math.abs(w.x - t.x) < 3 && Math.abs(w.z - t.z) < 3 && inWay(w.x, w.z, 0.3)) this.floor(i, p.slot, "slide"); }
  }
  private forklift(tick: number) {
    const at = forkliftWorld(tick);
    if (!at || !at.moving) return;
    const fx = Math.sin(at.yaw), fz = Math.cos(at.yaw);
    for (const p of this.players.values()) {
      const m = p.move;
      if (!p.connected || m.knockT > 0 || m.immuneT > 0 || m.y > 1.4) continue;
      const dx = m.x - at.x, dz = m.z - at.z, along = dx * fx + dz * fz, across = dx * fz - dz * fx;
      if (Math.abs(along) > FORKLIFT.halfLen + PLAYER.radius || Math.abs(across) > FORKLIFT.halfW + PLAYER.radius) continue;
      if (!this.knock(p, FORKLIFT.down)) continue;
      m.immuneT = FORKLIFT.down + CARS.grace;
      const side = across >= 0 ? 1 : -1;
      m.vx = fx * FORKLIFT.launch + fz * side * 2; m.vz = fz * FORKLIFT.launch - fx * side * 2; m.vy = FORKLIFT.up; m.grounded = false;
      this.events.push({ t: "splat", p: p.slot, car: -1 });
    }
  }

  /** A fast belly slide through a passer-by takes their legs out (bowling, as with players). */
  private skittles() {
    for (const p of this.players.values()) {
      const m = p.move;
      if (!p.connected || m.slideT <= 0 || m.vx * m.vx + m.vz * m.vz < SLIDE.bowlSpeed * SLIDE.bowlSpeed) continue;
      for (let i = 0; i < CROWD_COUNT; i++) { const w = this.crowd.at(i, this.tick, this.walker); if (!w.down && Math.abs(w.x - m.x) < CROWD.bowl && Math.abs(w.z - m.z) < CROWD.bowl) this.floor(i, p.slot, "slide"); }
    }
  }
  private car: CarAt = { x: 0, z: 0, yaw: 0, colour: 0 };
  /** the traffic's brakes (RB18): cars stop for pedestrians */
  readonly cars = new Traffic();
  private carsSet = false;
  private pedX = new Float32Array((CROWD_COUNT + 2) * 2); private pedZ = new Float32Array((CROWD_COUNT + 2) * 2);
  private junk: [number, number, number][] = [];
  /** (RB41) what is lying in the road that a car would mind: anything big enough to haul, and trolleys. Looked at twice a second */
  private roadJunk(): readonly [number, number, number][] { if (this.tick % 30) return this.junk; this.junk = []; for (const i of this.items) if (i.state === ItemState.World && i.rest && !i.cart && i.y < 0.5 && isBig(i.kind) && onRoad(i.x, i.z)) this.junk.push([i.x, i.z, Math.max(LOOT[i.kind].size[0], LOOT[i.kind].size[2]) / 2]); for (const t of this.trolleys) if (t.state !== 0 && t.pusher < 0 && onRoad(t.x, t.z)) this.junk.push([t.x, t.z, t.fork ? 0.9 : 0.45]); return this.junk; }
  private brakes() {
    for (let i = 0; i < CROWD_COUNT; i++) {
      let w = this.crowd.at(i, this.tick, this.walker); this.pedX[i * 2] = w.x; this.pedZ[i * 2] = w.z; this.polite[i] = (w.wait ?? 0) > 0 ? 1 : 0;
      w = this.crowd.at(i, this.tick + BRAKE.soon, this.walker); this.pedX[i * 2 + 1] = w.x; this.pedZ[i * 2 + 1] = w.z;
    }
    /* (RB43) and the ducks: the first and the last of them, now and in a moment */ { const f = TROUBLING.on && this.phase === "day" ? duckFamily(this.seed, this.tick) : null; for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) { const d = f?.[k ? 5 : 0], a = (CROWD_COUNT + k) * 2 + j; this.pedX[a] = d ? d.x : 9999; this.pedZ[a] = d ? d.z + (j ? Math.cos(d.yaw) * d.v * 0.9 : 0) : 9999; } }
    this.cars.decide(this.tick, this.pedX, this.pedZ, CROWD_COUNT + 2, onRoad, this.squad.onRoad() as unknown as PoliceAt[], this.roadJunk(), this.polite);
    for (const i of this.cars.hoots.splice(0)) this.events.push({ t: "hoot", car: i });
    // (RB22.5) the match's first tick: a car that finds a pedestrian already under its nose STARTS stopped (it was
    // "moving" only because every car starts at speed, and it drove through them for half a second)
    if (!this.carsSet) { this.carsSet = true; for (let i = 0; i < CAR_COUNT; i++) if (!this.cars.go[i]) this.cars.v[i] = 0; }
    this.cars.step(this.tick);
    // (RB43.1) ... and people wait for cars: the ones standing where they were about to walk, the police's too; and for the ducks
    { const l = this.inWay; let n = 0; const put = (x: number, z: number, yaw: number, hl: number, hw: number) => { const t = l[n] ?? (l[n] = { x: 0, z: 0, yaw: 0, hl: 0, hw: 0 }); n++; t.x = x; t.z = z; t.yaw = yaw; t.hl = hl; t.hw = hw; };
      for (let i = 0; i < CAR_COUNT; i++) if (this.cars.v[i] < 0.12) { const c = this.cars.at(i, this.tick, this.car); put(c.x, c.z, c.yaw, CARS.halfLen, CARS.halfW); }
      for (const c of this.squad.cars) if (c.mode !== CarMode.Parked && !Squad.rolling(c)) put(c.x, c.z, c.yaw, CARS.halfLen, CARS.halfW);
      if (TROUBLING.on && this.phase === "day") { const f = duckFamily(this.seed, this.tick); if (f) for (const d of f) put(d.x, d.z, 0, 0.2, 0.2); }
      l.length = n; const ids = this.crowd.waits(this.tick, l, this.waiting); if (ids.length) this.events.push({ t: "wait", ids: ids.slice(), tick: this.tick }); }
  }
  private readonly polite = new Uint8Array(CROWD_COUNT + 2); private inWay: InTheWay[] = []; private waiting: number[] = [];
  /** The city's cars (sim/cars.ts): anyone in the way of one is thrown, drops what they carry, and is floored. */
  private traffic() {
    const n = CAR_COUNT + this.squad.cars.length;
    for (let i = 0; i < n; i++) {
      // (the police cars count too, numbered after the traffic; one that has pulled up hurts nobody)
      const pc = i >= CAR_COUNT ? this.squad.cars[i - CAR_COUNT] : null;
      if (pc && !Squad.rolling(pc)) continue;
      const c = pc ?? this.cars.at(i, this.tick, this.car), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      if (!pc && this.cars.v[i] < 0.25) continue; // (a car that has stopped for a pedestrian hurts nobody)
      for (const p of this.players.values()) {
        const m = p.move;
        if (!p.connected || m.knockT > 0 || m.immuneT > 0 || m.y > 1.4) continue;
        const dx = m.x - c.x, dz = m.z - c.z, along = dx * fx + dz * fz, across = dx * fz - dz * fx;
        if (Math.abs(along) > CARS.halfLen + PLAYER.radius || Math.abs(across) > CARS.halfW + PLAYER.radius) continue;
        if (!this.knock(p, CARS.down)) continue;
        m.immuneT = CARS.down + CARS.grace;
        const side = across >= 0 ? 1 : -1;
        m.vx = fx * CARS.launch + fz * side * 2.5; m.vz = fz * CARS.launch - fx * side * 2.5; m.vy = CARS.up; m.grounded = false;
        this.events.push({ t: "splat", p: p.slot, car: i });
        this.fright(m.x, m.z);
      }
      for (const t of this.trolleys) { // (Blake: "cars send it flying")
        if (t.state !== 1 || t.fork) continue; // (a forklift is too heavy for that: the car knocks its driver off instead, as it would anyone)
        const dx = t.x - c.x, dz = t.z - c.z, along = dx * fx + dz * fz, across = dx * fz - dz * fx;
        if (Math.abs(along) > CARS.halfLen + TROLLEY.r || Math.abs(across) > CARS.halfW + TROLLEY.r) continue;
        const side = across >= 0 ? 1 : -1;
        this.tip(t, -1, fx * TROLLEY.launch + fz * side * 2, fz * TROLLEY.launch - fx * side * 2);
      }
    }
  }

  /** One step of a loose thing: gravity, bounces, friction, sleep; and whether it just hit somebody. */
  private stepLoose(it: SimItem) {
    const r = itemRadius(it.kind), b = this.body;
    b.x = it.x; b.y = it.y + r; b.z = it.z; b.vx = it.vx; b.vy = it.vy; b.vz = it.vz; b.rot = it.yaw; b.spin = it.spin; b.resting = false;
    const huge = hauled(it.kind); let res; if (huge) { b.y = it.y; res = stepBig(this.arena, it.kind, b, SIM_DT); b.y += r; } else res = stepItem(b, r, itemBounce(it.kind), this.arena, SIM_DT); // (RB38.2: a piano isn't a ball)
    if (it.by >= 0 && res.impact >= THROW.hitSpeed && it.vx * b.vx + it.vz * b.vz < 0) it.rebounded = true;
    it.x = b.x; it.y = b.y - r; it.z = b.z; it.vx = b.vx; it.vy = b.vy; it.vz = b.vz; it.yaw = b.rot; it.spin = b.spin;
    it.moved = this.tick; it.air++;
    if (this.matchOn && Math.abs(it.x) < 60 && Math.abs(it.z) < 60) this.strays.add(it.id); // (is it on somebody's plot? `looseAtHome` says)
    if (res.outOfBounds) { // over the fence: it turns up back where it came from
      // (RB39.5: but a thing with no shelf of its own (out of a bin, off a rival's shelf, a bag of gear, a weapon) would have "turned up" twenty metres under the city. It lands inside the edge instead)
      if (it.loan || it.gear || this.trickOf(it)) { const lim = this.arena.halfSize - 3, hx = Math.max(-lim, Math.min(lim, it.x)), hz = Math.max(-lim, Math.min(lim, it.z)), at = roomFor(this.arena, it.kind, hx, 0, hz, it.yaw, 0); it.x = at?.x ?? hx; it.z = at?.z ?? hz; it.y = 0; it.vx = it.vy = it.vz = 0; it.rest = true; it.by = -1; return; }
      it.state = ItemState.Gone; it.owner = -1; it.by = -1; it.respawnT = RESPAWN_S;
      return;
    }
    if (res.impact > 3.5) this.events.push({ t: "thud", item: it.id, kind: it.kind, speed: Math.round(res.impact * 10) / 10 });
    if (b.resting) {
      it.rest = true; it.by = -1; it.vx = it.vy = it.vz = 0; it.spin = 0;
      const what = this.trickOf(it); // (a peel or the marbles, come to rest: a trap, once the moment's grace is up)
      if (what === "peel" || what === "marbles") it.armAt = this.tick + Math.round(TRICK_FX.arm * SIM_HZ);
      return;
    }
    // (RB20) a heavy thing coming DOWN fast flattens whoever is under it, whoever let go of it
    if (it.vy < -CRUSH.speed && !(it.find && it.by < 0)) { /* (RB38: not a thing leaping out of a bin: nobody is flattened for looking) */ const tier = LOOT[it.kind].carry; if (tier === "drag" || tier === "heave") this.crush(it, b.y + r); }
    if (it.by < 0) return;
    const sp = Math.sqrt(it.vx * it.vx + it.vy * it.vy + it.vz * it.vz);
    if (sp < THROW.hitSpeed) { if (it.air > 20) it.by = -1; return; } // too slow to hurt anyone now
    for (const p of this.players.values()) {
      const m = p.move;
      if ((p.slot === it.by && !it.rebounded) || !p.connected) continue;
      const lo = m.y + 0.3, hi = m.y + (m.knockT > 0 || m.slideT > 0 ? 0.5 : m.crouching ? 0.9 : 1.4);
      const cy = Math.max(lo, Math.min(hi, b.y)), dx = b.x - m.x, dy = b.y - cy, dz = b.z - m.z, reach = r + PLAYER.radius;
      if (dx * dx + dy * dy + dz * dz > reach * reach) continue;
      // ONE hit: it bounces off them and can't hit anyone else on this throw
      const by = it.by, hl = Math.max(0.01, Math.sqrt(it.vx * it.vx + it.vz * it.vz)), nx = it.vx / hl, nz = it.vz / hl;
      it.by = -1;
      it.vx *= -0.25; it.vz *= -0.25; it.vy = Math.max(it.vy, 2);
      let ko = false;
      if (m.knockT <= 0 && m.immuneT <= 0) {
        const mass = heft(it.kind);
        m.vx += nx * (2 + 6 * mass); m.vz += nz * (2 + 6 * mass);
        if (mass > 0.3) m.stumbleT = Math.max(m.stumbleT, 0.3);
        ko = this.combatHit(p);
      }
      this.events.push({ t: "hit", item: it.id, kind: it.kind, p: p.slot, by, ko, speed: Math.round(sp * 10) / 10 });
      return;
    }
    // (RB16) a cop in the way: a hand-sized thing or bigger floors him, unless it comes at a riot shield
    if (heft(it.kind) > 0.3 && b.y < 1.9) for (const c of this.cops.list) {
      if (c.mode === CopMode.Down || c.mode === CopMode.Ride) continue;
      const dx = b.x - c.x, dz = b.z - c.z, reach = r + PLAYER.radius;
      if (dx * dx + dz * dz > reach * reach) continue;
      const by = it.by, shield = this.cops.shielded(c, it.vx, it.vz);
      it.by = -1;
      it.vx *= shield ? -0.55 : -0.25; it.vz *= shield ? -0.55 : -0.25; it.vy = Math.max(it.vy, shield ? 3 : 2);
      if (shield) this.events.push({ t: "cop", cop: c.id, p: by, how: "clang" });
      else this.cops.floor(this, c, by);
      this.events.push({ t: "thud", item: it.id, kind: it.kind, speed: Math.round(sp * 10) / 10 });
      break;
    }
  }

  /** The events since the last call (the host sends them on). */
  drainEvents(): SimEvent[] {
    this.tallyUp(); this.counted = 0; if (this.newsFloor) for (; this.newsSeen < this.events.length; this.newsSeen++) this.editor.hear(this.events[this.newsSeen], this.newsFloor); this.newsSeen = 0; // (RB43.3: and what happened after the desk had looked)
    const e = this.events;
    this.events = [];
    return e;
  }

  /** The rules that must hold after every tick, whatever the players did. Returns what's broken (empty = fine). */
  check(): string[] {
    const bad: string[] = [];
    const ps = [...this.players.values()];
    for (const it of this.items) {
      const hands = ps.filter((p) => p.held === it.id), pockets = ps.filter((p) => p.pockets.includes(it.id));
      const carriers = hands.length + pockets.length;
      if (it.state === ItemState.Held) {
        if (hands.length !== 1 || pockets.length) bad.push(`item ${it.id} is HELD with ${hands.length} hands and ${pockets.length} pockets on it`);
        else if (hands[0].slot !== it.owner) bad.push(`item ${it.id}: owner ${it.owner} but slot ${hands[0].slot} holds it`);
      } else if (it.state === ItemState.Pocket) {
        if (pockets.length !== 1 || hands.length) bad.push(`item ${it.id} is POCKETED by ${pockets.length} players (and in ${hands.length} hands)`);
        else if (pockets[0].slot !== it.owner) bad.push(`item ${it.id}: owner ${it.owner} but it's in slot ${pockets[0].slot}'s pocket`);
      } else {
        if (carriers) bad.push(`item ${it.id} is not carried, yet ${carriers} player(s) carry it`);
        if (it.owner !== -1) bad.push(`item ${it.id} is not carried, yet has owner ${it.owner}`);
      }
    }
    for (const t of this.trolleys) {
      const pusher = ps.filter((p) => p.pushing === t.id);
      if (pusher.length > 1 || (pusher.length === 1) !== (t.pusher >= 0) || (pusher.length && pusher[0].slot !== t.pusher)) bad.push(`trolley ${t.id}: pusher ${t.pusher}, but ${pusher.length} player(s) say they push it`);
      if (t.state !== 1 && (t.pusher >= 0 || t.load.length)) bad.push(`trolley ${t.id} isn't on its wheels, yet it is pushed or loaded`);
      const tiers = t.load.map((id) => LOOT[this.item(id)!.kind].carry);
      // (each thing aboard must fit with the ones before it, by the same rule that let it on: a trolley's, the tool chest's or the forklift's)
      if (tiers.some((c, k) => !cartFits(t, tiers.slice(0, k), c))) bad.push(`trolley ${t.id} is overloaded: ${tiers.join(", ")}`);
      if (new Set(t.load).size !== t.load.length) bad.push(`trolley ${t.id} lists a thing twice: ${t.load.join(", ")}`);
      for (const id of t.load) { const it = this.item(id)!; if (it.state !== ItemState.World || it.cart !== t.id) bad.push(`item ${id} is listed in trolley ${t.id} but isn't riding in it`); }
    }
    for (const it of this.items) if (it.cart && !this.trolleys[it.cart - 1]?.load.includes(it.id)) bad.push(`item ${it.id} says it rides in trolley ${it.cart}, which doesn't have it`);
    // (RB39.5) the police: a thing is on their books once, and it is theirs; what they show is out in the world, in its own place; what they don't isn't anywhere else
    { const I = this.impound, on = new Set<number>(), at = new Set<number>(); for (const r of I.records) { const it = this.item(r.item); if (r.item) { if (on.has(r.item)) bad.push(`evidence: item ${r.item} is on the books twice`); on.add(r.item); if (!it?.held && it?.owner === -1) bad.push(`evidence: item ${r.item} is on the books, and isn't held`); if (r.at < 0 && it && it.state !== ItemState.Gone) bad.push(`evidence: item ${r.item} is in the back, and in state ${it.state}`); } else if (r.at >= 0) bad.push("evidence: gear with no bag is on show");
      if (r.at >= 0) { if (at.has(r.at)) bad.push(`evidence: two things in place ${r.at}`); at.add(r.at); } if ((r.sort === "gear") !== r.gear > 0) bad.push(`evidence: record ${r.n} is ${r.sort} with gear ${r.gear}`); }
      for (const it of this.items) if (it.gear && !on.has(it.id)) bad.push(`item ${it.id} is a bag of gear nobody has a record of`); }
    const recs = new Set<number>();
    for (const p of ps) {
      if (p.pockets.length > this.pocketsOf(p)) bad.push("Pocket capacity exceeded for " + p.slot);
      if (p.gear & ~p.owned) bad.push(`slot ${p.slot} wears something it doesn't own`);
      for (const slot of ["carry", "move"] as const) if (GEAR.filter((g, i) => g.slot === slot && p.gear & (1 << i)).length > 1) bad.push(`slot ${p.slot} has two ${slot} items`);
      if (new Set(p.pockets).size !== p.pockets.length) bad.push(`slot ${p.slot} has the same thing in two pockets`);
      const paid = this.ledger.filter((l) => l.slot === p.slot).reduce((s, l) => s + l.cash, 0);
      if (paid - p.spent - p.fortSpent !== p.cash) bad.push(`slot ${p.slot}: cash ${p.cash} but the ledger says ${paid} earned, ${p.spent} spent and ${p.fortSpent} built`);
      if (p.cash < 0) bad.push(`slot ${p.slot} is in debt`);
      for (const m of MATERIALS) {
        const got = this.ledger.filter((l) => l.slot === p.slot && l.salvaged).reduce((s, l) => s + (LOOT[l.kind].salvage[m] ?? 0) + (l.boom?.m === m ? l.boom.n : 0), 0);
        if (got !== p.mats[m] + p.matsUsed[m]) bad.push(`slot ${p.slot}: ${p.mats[m]} ${m} but the ledger says ${got}`);
      }
      if (snareCount(this.snares[p.slot] ?? 0) > SNARE_ROOM[this.fortLv[p.slot] ?? 1]) bad.push(`slot ${p.slot}'s fort has more fitted than it has room for`);
      if (p.bank.filter((r) => r.safe).length > SAFE[this.fortLv[p.slot] ?? 1]) bad.push(`slot ${p.slot}'s safe is overfull`);
      for (const r of p.bank) { if (recs.has(r.id)) bad.push(`record ${r.id} is in two stashes`); recs.add(r.id); }
    }
    for (const l of this.ledger) if (recs.has(l.rec)) bad.push(`record ${l.rec} was paid out and is still in a stash`);
    if (new Set(this.ledger.map((l) => l.rec)).size !== this.ledger.length) bad.push("a record was paid out twice");
    return bad;
  }

  /** A fingerprint of the whole state (two runs of the same seed and inputs must match). */
  hash(): string {
    const r = (v: number) => Math.round(v * 1e6) / 1e6;
    const ps = [...this.players.values()].map((p) => [p.slot, r(p.move.x), r(p.move.y), r(p.move.z), r(p.move.vx), r(p.move.vz), p.held, p.pockets.join("."), p.bank.length, p.cash, p.ackSeq, p.actSeq]);
    const is = this.items.map((i) => [i.id, i.state, i.owner, r(i.x), r(i.y), r(i.z), r(i.vx), r(i.vy), r(i.vz)]);
    const cs = [...this.cops.list.map((c) => [c.id, c.mode, c.target, r(c.x), r(c.z)]), ...this.squad.cars.map((c) => [c.mode, c.target, r(c.x), r(c.z)])];
    const ts = this.trolleys.map((t) => [t.state, t.pusher, r(t.x), r(t.z), t.load.join(".")]);
    return JSON.stringify([this.tick, ps, is, cs, ts, this.hoists.map((h) => [h.up, h.at]), this.fortLv, this.snares, [...this.smashed]]);
  }
}
