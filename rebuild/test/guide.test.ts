// (RB30) The guide: one sensible next step wherever a match stands, in whatever order it is played.
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextStep, Steady, missing, helps, victory, words, type Facts } from "../src/ui/guide.ts";
import { LOOT, kindOf } from "../src/sim/loot.ts";
import { FORT_COST, FORT_PARTS, WIN } from "../src/sim/economy.ts";
const base: Facts = { phase: "day", rounds: 6, left: 200, walk: 10, cash: 0, level: 1, mats: {}, carried: [], stash: [], full: false, home: false, banking: 0, jail: 0, stars: 0, did: { grab: false, bank: false, sell: false, scrap: false, build: false } };
const did = (...k: (keyof Facts["did"])[]) => ({ ...base.did, ...Object.fromEntries(k.map((x) => [x, true])) }), id = (f: Partial<Facts>) => nextStep({ ...base, ...f })?.id, drill = kindOf("power_drill"), plank = kindOf("timber_plank");
const all = { wood: 99, metal: 99, electronics: 99, rubber: 99, fabric: 99, luxury: 99 };
test("a first match, step by step", () => {
  assert.equal(id({ phase: "ready" }), "ready"); assert.equal(id({}), "find"); assert.equal(id({ aiming: true }), "pick");
  assert.equal(id({ carried: [drill], did: did("grab") }), "home"); assert.equal(id({ carried: [drill], did: did("grab"), home: true, banking: 6 }), "bank");
  assert.equal(id({ stash: [drill], did: did("grab", "bank") }), "sell"); assert.equal(id({ stash: [plank], cash: 300, did: did("grab", "bank", "sell") }), "scrap");
  assert.equal(id({ cash: 300, mats: all, did: did("grab", "bank", "sell", "scrap") }), "build"); assert.equal(id({ cash: 700, level: 2, mats: all, stash: [drill], did: did("grab") }), "build"); assert.equal(id({ cash: 700, level: 2, mats: all, did: did("grab") }), "goods", "RB37: and the thing Dave wants whole");
  assert.equal(nextStep({ ...base, cash: 700, level: 2, mats: all, stash: [drill] })!.title, "BEGIN YOUR WEALTH EMPIRE"); assert.equal(id({ level: 5, cash: 9000, did: did("grab") }), "rich");
});
test("the urgent things come first, and nothing sends you out when you can't take anything", () => {
  assert.equal(nextStep({ ...base, carried: [drill], left: 15, did: did("grab", "bank") })!.urgent, true); assert.equal(id({ jail: 9, carried: [] }), "jail"); assert.equal(id({ phase: "prep", stash: [drill] }), "sell"); assert.equal(id({ phase: "prep" }), "wait");
  assert.equal(id({ stars: 2, did: did("grab") }), "hide"); assert.equal(id({ phase: "sudden", tied: true }), "duck"); assert.equal(nextStep({ ...base, over: true }), null); assert.equal(id({ lobby: true, phase: "ready" }), "lobby");
});
test("the sums are done for them", () => {
  assert.deepEqual(missing({ cash: FORT_COST[3] - 250, level: 3, mats: { ...all, electronics: 1 }, stash: [plank] }), { cash: 250, parts: { electronics: FORT_PARTS[3].electronics! - 1 }, goods: [], ok: false, max: false }); assert.equal(missing({ cash: 0, level: 6, mats: {} }).max, true);
  assert.deepEqual(helps([drill], 2, { wood: 9 }), { metal: Math.min(FORT_PARTS[2].metal!, LOOT[drill].salvage.metal ?? 0) }, "only what is needed, no more than is needed"); assert.equal(words({ wood: 3, metal: 2, luxury: 1 }), "3 wood, 2 metal and 1 luxury scrap");
  assert.match(victory(WIN.cash, 4).line, /reach fort level 5/); assert.match(victory(WIN.cash - 500, 5).line, /\$500 to go/); assert.equal(victory(WIN.cash, 5).line, "FILTHY RICH!");
  const f = { ...base, cash: 5000, level: 4, mats: { wood: 9, metal: 9, fabric: 9 }, stash: [], did: did("grab", "sell") }; assert.equal(nextStep(f)!.want, "electronics");
});
import { scene, note, PARTY } from "../src/ui/party.ts";
test("the celebration: about ten seconds, everything lands, the money loops, and the bag is the last laugh", () => {
  assert.ok(PARTY.length >= 8 && PARTY.length <= 12); assert.equal(scene(0).fly, 0); assert.equal(scene(3).fly, 1); assert.equal(scene(2).glasses, null); assert.equal(scene(5).glasses, 0); assert.equal(scene(5.2).crown, 0); assert.equal(scene(6).down, false); assert.equal(scene(PARTY.bag).down, true); assert.equal(scene(10).caption, 4);
  const o = { x: 0, y: 0, z: 0, a: 0, b: 0 }; for (let i = 0; i < PARTY.notes; i++) for (let t = 5; t < 11; t += 0.5) { note(i, t, o); assert.ok(o.y <= 7 && Math.abs(o.x) < 5 && Math.abs(o.z) < 4); }
});
test("RB32, RB37: a break-in at your fort beats everything; then getting it back; a rival's gate only for somebody with a lockpick; else the night shift", () => {
  const night = { phase: "night" as const, left: 80, did: did("grab", "bank") };
  assert.equal(id({ ...night, robbing: [{ who: "Bob", what: "Power Drill" }], carried: [drill] }), "robbing"); assert.equal(nextStep({ ...base, ...night, robbing: [{ who: "Bob", what: "Power Drill" }] })!.go, "home");
  assert.equal(id({ ...night, chase: { who: "Bob", what: "Power Drill" }, stash: [drill] }), "chase");
  assert.equal(id({ ...night, shut: true, target: { who: "Ann", worth: 500 }, stash: [drill] }), "raid"); assert.equal(id({ ...night, target: { who: "Ann", worth: 40 }, stash: [drill] }), "sell", "not for pocket money");
  assert.equal(id({ ...night, target: { who: "Ann", worth: 500 }, left: 20 }), "steal", "not with the bell about to go"); assert.equal(id({ ...night, phase: "day", target: { who: "Ann", worth: 500 } }), "raid", "RB37: a lockpick works by day too"); assert.equal(id(night), "night", "no pick (no target): the shops, at double"); assert.doesNotMatch(JSON.stringify(nextStep({ ...base, ...night })), /raid|rival/i);
  assert.equal(id({ ...night, target: { who: "Ann", worth: 500 }, carried: [drill] }) === "raid", false, "get home with what you have first");
});

test("RB33: with PENNY gone home nobody is sent to her; close to the win you're told to guard what you have; at the bell, to sell it", () => {
  const night = { phase: "night" as const, left: 60, shut: true, did: did("grab", "bank") };
  assert.notEqual(id({ ...night, stash: [drill] }), "sell"); assert.equal(id({ ...night, stash: [drill], level: 6 }) , "sell", "her cousin is in");
  assert.equal(id({ ...night, level: 5, cash: 1990, stash: [drill], stashPay: 60 }), "guard"); assert.equal(id({ ...night, shut: false, phase: "prep", level: 5, cash: 1990, stash: [drill], stashPay: 60 }), "winning");
  assert.notEqual(id({ ...night, last: true, level: 5, cash: 1990, stash: [drill], stashPay: 60 }), "guard", "there is no bell to sell at");
  assert.equal(id({ ...night, track: { fort: false, goal: false, errand: "penny" } }), "shut");
});

test("RB33.1: a shut PENNY is never the way to go, whatever asked for her: a FIND button, with loot on you, with a full stash; a level 6 fort is told to sell at home; two thieves are both named", () => {
  const night = { phase: "night" as const, left: 60, shut: true, did: did("grab", "bank") }, find = { track: { fort: false, goal: false, errand: "penny" as const } };
  for (const more of [{}, { carried: [drill] }, { stash: [drill] }, { carried: [drill], stash: [drill] }]) { const g = nextStep({ ...base, ...night, ...find, ...more })!; assert.notEqual(g.go, "penny", JSON.stringify(more)); }
  assert.match(nextStep({ ...base, ...night, ...find, last: true })!.line, /net worth/); assert.doesNotMatch(nextStep({ ...base, ...night, ...find, last: true })!.line, /bell/);
  const six = nextStep({ ...base, ...night, ...find, level: 6, stash: [drill] })!; assert.equal(six.go, "penny"); assert.match(six.line, /your fort/);
  const two = nextStep({ ...base, ...night, robbing: [{ who: "Tyson", what: "Power Drill" }, { who: "Jack", what: "Electric Guitar" }] })!; assert.match(two.line, /2 bandits/); assert.match(two.line, /Tyson, Power Drill/); assert.match(two.line, /Jack, Electric Guitar/);
});

/* RB35.1 (Blake's review, part 4): what matters most comes first */
const hotUp = { name: "THE GOLD THING", shop: "RIVET", who: null, mine: false, out: false, fresh: true, pays: 100 }, rich = { level: WIN.level, cash: WIN.cash - 50, stash: [kindOf("power_drill")], did: did("grab", "bank", "sell", "scrap", "build") };
test("RB35.1: a sale that wins beats the wanted thing, a break-in, a FIND button and a full load; Penny shut, it's guarded, not promised", () => {
  assert.equal(id({ ...rich, hot: hotUp }), "winning"); assert.equal(id({ ...rich, hot: hotUp, track: { fort: true, goal: true, errand: "dave" } }), "winning"); assert.equal(id({ ...rich, carried: [drill], full: true }), "winning"); assert.equal(id({ ...rich, stars: 3 }), "winning");
  assert.equal(id({ ...rich, level: 6, phase: "night", shut: true, robbing: [{ who: "Bob", what: "Drill" }] }), "winning", "her cousin is still buying"); assert.equal(id({ ...rich, phase: "night", shut: true, robbing: [{ who: "Bob", what: "Drill" }] }), "robbing");
  const g = nextStep({ ...base, ...rich, phase: "night", shut: true })!; assert.equal(g.id, "guard"); assert.doesNotMatch(g.title + g.line, /YOU WIN/); assert.equal(id({ ...rich, cash: WIN.cash - 50, stashPay: 49, stash: [drill], hot: hotUp }), "hot", "a dollar short isn't a win");
  assert.equal(id({ level: WIN.level - 1, cash: WIN.cash + FORT_COST[WIN.level - 1], mats: { wood: 99, metal: 99, electronics: 99, rubber: 99, fabric: 99, luxury: 99 }, stash: [kindOf("tool_set")], hot: hotUp, did: did("grab") }), "winbuild");
});
test("RB35.1: the order: danger, the bell, police, the wanted thing in your arms, what you asked for, the fort, the town", () => {
  const all: Partial<Facts> = { did: did("grab", "bank", "sell", "scrap"), hot: hotUp, track: { fort: false, goal: false, errand: "barry" }, stash: [plank, plank, plank], cash: 0 };
  assert.equal(id({ ...all, phase: "night", chase: { who: "Bob", what: "x" }, stars: 3, carried: [drill] }), "chase"); assert.equal(id({ ...all, carried: [drill], left: 20, stars: 3 }), "home"); assert.equal(id({ ...all, carried: [drill], stars: 3 }), "hide");
  assert.equal(id({ ...all, carried: [drill], hot: { ...hotUp, mine: true, out: true } }), "hotmine"); assert.equal(id(all), "errand", "their own choice, whatever is on the news"); assert.equal(id({ ...all, carried: [drill] }), "errand"); assert.equal(id({ ...all, track: undefined }), "sell"); assert.equal(id({ ...all, track: undefined, stash: [] }), "hot");
  const back = { ...all, chase: undefined }; assert.equal(id({ ...back, phase: "day" }), "errand", "and it's still there when the trouble is over"); assert.equal(id({ ...all, track: { fort: false, goal: false, errand: "hot" } }), "hot", "GO AFTER IT, from the map");
  assert.match(nextStep({ ...base, did: did("grab"), hot: { ...hotUp, out: true, who: "Tyson", near: "Rivet Hardware", ago: 6 } })!.line, /near Rivet Hardware, 6 s ago/);
});
test("RB35.1: a flicker doesn't take the card; something urgent does at once; the words stay up to date", () => {
  const s = new Steady(), g = (i: string, urgent = false, line = "") => ({ id: i, icon: "x", title: i, line, urgent }); assert.equal(s.step(g("sell"), 0)!.id, "sell"); assert.equal(s.step(g("hot"), 0.1)!.id, "sell"); assert.equal(s.step(g("sell", false, "new"), 0.2)!.line, "new"); assert.equal(s.step(g("hot"), 0.3)!.id, "sell"); assert.equal(s.step(g("hot"), 1.1)!.id, "hot"); assert.equal(s.step(g("robbing", true), 1.2)!.id, "robbing"); assert.equal(s.step(null, 1.3), null);
});
