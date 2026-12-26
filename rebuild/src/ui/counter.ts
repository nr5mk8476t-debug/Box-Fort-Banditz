// (RB30; RB37: everything on them is a button) THE COUNTERS YOU BUY AT. The mouse is free, the number keys still work, and the city goes on behind: DODGY DAVE's forts, BIG BACKPACK BARRY's gear
// and the man in the coat's tricks. Pictures first, a few words, and always: what it does, what it costs you, whether you can have it and why not.
import { nice } from "./quips.js";
import { GEAR, GEAR_FX, TRICKS, TROLLEY, SHOP_SIZE, TRICK_FX } from "../sim/gear.js";
import { FORT } from "../sim/tune.js";
import { FORT_MAX } from "../sim/forts.js";
import { goodsFrom, stepOf, WEALTH, pathOf } from "../sim/wealth.js";
import { SNARES, SNARE_ROOM, snareCount } from "../sim/snares.js";
import { GATES } from "../sim/gates.js";
import { lootPic } from "../render/portraits.js";
import { icon, money, MAT_LABEL } from "./icons.js";
import { missing } from "./guide.js";
import { LOOT, type Material } from "../sim/loot.js";
import type { Rec } from "../sim/sim.js";

const pct = (n: number) => Math.round(n * 100) + "%";
/** what a thing does for you and what it costs you, from the game's own numbers */
export function tradeOffs(id: string): { good: string; bad: string; how: string } {
  const g = GEAR_FX;
  switch (id) {
    case "backpack": return { good: `+${g.pockets - 4} pockets`, bad: "", how: "Always on. Small loot just goes in." };
    case "sack": return { good: `+${g.sackPockets - 4} pockets`, bad: `${pct(g.sackSlow)} slower for each thing past the fourth`, how: "The big bag, for long trips." };
    case "belt": return { good: `Heavy loot slows you ${pct(g.beltEase)} less. Sprint with a two-hander`, bad: "Dragging is still slow going", how: "For moving big things FAST." };
    case "shoes": return { good: `Sprinting tires you ${pct(g.shoesSave)} less`, bad: "", how: "Always on. SHIFT to sprint." };
    case "springs": return { good: `Jump ${(g.jump * g.jump).toFixed(1)}x as high`, bad: "", how: "Always on. SPACE to jump." };
    case "pads": return { good: `Belly slide ${pct(g.slideSpeed - 1)} faster and ${pct(g.slideTime - 1)} longer`, bad: "", how: "SHIFT + C while you run." };
    case "skates": return { good: `${pct(g.skateFast - 1)} faster on roads and pavements`, bad: `${pct(1 - g.skateSlow)} slower on grass. Hard to stop`, how: "Always on." };
    case "trolley": return { good: `One big thing and ${TROLLEY.hands} hand-sized`, bad: "A punch tips it. Anyone can take it", how: "R takes or lets go of the handle. E puts loot in." };
    case "sling": return { good: `Heavy loot tires you ${pct(g.slingSave)} less`, bad: "You're no quicker, and still can't sprint", how: "For moving big things FAR." };
    case "peel": return { good: "Whoever steps on it goes over and spills their loot", bad: "You included", how: "Hold CLICK to throw, or G to drop it. Used once." };
    case "marbles": return { good: `A slippery floor for ${TRICK_FX.marblesFor} seconds`, bad: "For you too", how: "Hold CLICK to throw it. Used once." };
    case "chicken": return { good: "Floors whoever is in front of you", bad: "One wallop only", how: "CLICK to swing. Used once." };
    case "horn": return { good: "Everyone near you staggers and drops what they hold", bad: "Fills your hands", how: "CLICK to blast. Used once." };
  }
  return { good: "", bad: "", how: "" };
}

const photo = (lv: number) => `<i class="pict p-fort${lv}"></i>`;
export interface CounterState { cash: number; level: number; /** (RB33) what security is fitted (snares.ts) */ snares?: number; building: boolean; mats: Partial<Record<string, number>>; gear: number; /** (RB37) everything that's theirs, on or off */ owned: number; /** (RB37) are the forts private (a match), and how many lockpicks have they? */ locks?: boolean; /** what they have banked: Dave may want some of it whole */ bank?: readonly Rec[]; /** Dave has asked "out of the safe?" and is waiting */ sure?: boolean; /** the fort in the picture (0: the next one) */ peek?: number; picks?: number; hands: boolean; pushing: boolean; stock: readonly number[] }
const head = (ic: string, name: string, says: string, cash: number, cls: string, tabs = "") => `<i class="tape ta"></i><button type="button" class="shutit" data-do="close" aria-label="Close" title="Close (E or Esc)">${icon("cross")}</button><header class="${cls}">${icon(ic)}<div><h2>${name}</h2><p>"${says}"</p></div>${tabs}<span class="purse">${icon("cash")}<b>${money(cash)}</b></span></header>`;
/** the button on a row, or why there isn't one. `key`: the number that presses it too */
const press = (op: string, key: number, text: string, no: string, own = false) => no ? `<em class="${own ? "mine" : ""}">${no}</em>` : `<button type="button" class="buy" data-do="${op}"><kbd>${key}</kbd> ${text}</button>`;

/** DODGY DAVE's two pages */
const daveTabs = (on: "fort" | "safe") => `<nav class="davetabs" role="tablist"><button type="button" role="tab" data-do="book:0" aria-selected="${on === "fort"}" class="${on === "fort" ? "on" : ""}">${icon("build")}Building</button><button type="button" role="tab" data-do="book:1" aria-selected="${on === "safe"}" class="${on === "safe" ? "on" : ""}">${icon("lock")}Home security</button></nav>`;
export function daveHtml(s: CounterState, tracked = false): string {
  const bank = s.bank ?? [], lv = s.level, m = missing({ ...s, stash: bank.map((r) => r.kind) }), top = lv >= FORT_MAX, need = FORT.parts[lv] ?? {}, path = pathOf(lv + 1) ?? null, goods = goodsFrom(lv, bank), locked = goods.some((g) => g.rec && (g.rec.safe || g.rec.favourite));
  const show = s.peek || (top ? lv : lv + 1), step = stepOf(show), next = show === lv + 1;
  const track = Array.from({ length: FORT_MAX }, (_, i) => { const L = i + 1, st = L < lv ? "done" : L === lv ? (s.building ? "busy" : "here") : L === lv + 1 ? (s.building ? "busy" : m.ok ? "ready" : "wanting") : "locked"; return `<li class="${st} ${L === show ? "on" : ""}"><button type="button" data-do="peek:${L}" aria-label="Look at level ${L}, ${nice(stepOf(L).name)}">${photo(L)}<b>${st === "done" || st === "here" ? icon("tick") : st === "locked" ? icon("lock") : st === "busy" ? icon("hammer") : L}</b><small>${L === lv ? "Yours" : st === "busy" ? "Building" : st === "ready" ? "Ready" : st === "wanting" ? "Next" : ""}</small></button></li>`; }).join("");
  const row = (ic: string, label: string, have: string, want: string, gap: string) => `<li class="${gap ? "short" : "ok"}">${icon(ic)}<span>${label}</span><b>${have} / ${want}</b><em>${gap ? gap + " more" : icon("tick")}</em></li>`;
  const list = `<ul class="needs">${row("cash", "Cash", money(s.cash), money(FORT.cost[lv]), m.cash ? money(m.cash) : "")}${(Object.keys(need) as Material[]).map((k) => row(k, MAT_LABEL[k], String(s.mats[k] ?? 0), String(need[k]), m.parts[k] ? String(m.parts[k]) : "")).join("")}${goods.map((g) => `<li class="thing ${g.rec ? "ok" : "short"}">${g.rec ? lootPic(g.rec.kind) : icon("crate")}<span>${g.rec ? nice(LOOT[g.rec.kind].name) : `1 ${g.want.name}`}<small>${g.rec ? (g.rec.safe ? "in your safe" : g.rec.favourite ? "marked not for sale" : "banked. He keeps it") : g.want.hint}</small></span><em>${g.rec ? icon("tick") : "find one"}</em></li>`).join("")}</ul>`;
  const why = m.cash ? "More cash first" : Object.keys(m.parts).length ? "Scrap some junk at Steve's" : m.goods.length ? `He wants ${m.goods[0].name.toLowerCase()}, whole` : "";
  return head("build", "Dodgy Dave", top ? "I've got nothing left to teach that building." : s.building ? "Two minutes. Seconds. One of those." : "Building permit? Never heard of one.", s.cash, "dave", daveTabs("fort"))
    + `<div class="plans"><figure class="model"><canvas class="fortview" data-level="${show}" width="720" height="500" aria-label="${nice(step.name)}, as it would stand on your plot. Drag to turn it"></canvas><small class="turnit">Drag to turn it</small></figure>
      <section><p class="which">${show === lv ? "You have" : next ? "Next" : show < lv ? "Built over" : "Later"} &middot; level ${show}${next && path ? ` &middot; ${nice(path.name)}` : ""}</p><h3>${nice(step.name)}</h3><p class="gives">${step.gives.map((g) => icon(show <= lv ? "tick" : "up") + g).join("<br>")}</p>
      ${next && !top ? list : show > lv ? `<p class="secret">${icon("lock")}What it costs is Dave's business, for now.</p>` : top ? `<p class="secret">${icon("crown")}Nothing grander to build. ${WEALTH.level <= lv ? `Now get ${money(WEALTH.cash)} together.` : ""}</p>` : ""}
      <div class="gos">${top || !next ? (top ? "" : `<button type="button" class="aside" data-do="peek:0">${icon("arrow", "right")}Back to what's next</button>`) : m.ok && !s.building ? `<button type="button" class="go ${s.sure ? "sure" : ""}" data-do="build"><kbd>1</kbd>${locked ? (s.sure ? "Yes, use it" : "Build it...") : "Build it"}</button>` : `<div class="go no">${s.building ? `${icon("hammer")}Hammering...` : why}</div>`}${top || !next || s.building ? "" : `<button type="button" class="aside" data-do="track">${icon(tracked ? "tick" : "star")}${tracked ? "Tracking" : "Track this"}</button>`}</div>${s.sure && locked ? `<p class="warnline">${icon("warn")}That takes something out of your safe, or that you marked not for sale. Press it again if you're sure.</p>` : ""}</section></div>`
    + `<ol class="track">${track}</ol><footer>It goes up at your own fort. Anything he uses, he keeps.</footer>`;
}

/** DODGY DAVE'S other page: what he can fit to keep people out. Each one says how a thief gets past it, because a thief will be told too. */
export function securityHtml(s: CounterState): string {
  const mask = s.snares ?? 0, room = SNARE_ROOM[s.level] ?? 1, used = snareCount(mask), next = SNARE_ROOM.findIndex((n) => n > room);
  const card = (i: number) => {
    const w = SNARES[i], own = (mask & (1 << i)) !== 0, gaps = (Object.keys(w.parts) as Material[]).filter((m) => (s.mats[m] ?? 0) < w.parts[m]!);
    const no = own ? "Fitted" : used >= room ? "No room" : s.cash < w.price ? `${money(w.price - s.cash)} short` : gaps.length ? `Need ${gaps.map((m) => `${w.parts[m]} ${MAT_LABEL[m].toLowerCase()}`).join(", ")}` : "";
    return `<div class="row ware snare ${own ? "own" : no ? "no" : ""}"><i class="pict snarepic p-${w.id}" role="img" aria-label="What it does to somebody"></i><div><b class="name">${w.name}</b><span class="good">${icon("up")}${w.does}</span><span class="bad">${icon("eye")}${w.past}</span></div><div class="deal"><span class="price">${money(w.price)}</span><span class="mats">${(Object.keys(w.parts) as Material[]).map((m) => `${icon(m)}${w.parts[m]}`).join(" ")}</span>${press(`snare:${i + 1}`, i + 1, "Fit it", no, own)}</div></div>`;
  };
  return head("build", "Dodgy Dave", "None of this is legal. That's the guarantee.", s.cash, "dave", daveTabs("safe"))
    + `<div class="cols">${[0, 1].map((c) => `<section>${SNARES.map((_, i) => (i % 2 === c ? card(i) : "")).join("")}</section>`).join("")}</div>`
    + `<p class="room">${used} of ${room} fitted.${next > 0 && used >= room ? ` A level ${next} fort has room for ${SNARE_ROOM[next]}.` : " They work on everyone but you, all match."}</p>`;
}

/** BIG BACKPACK BARRY */
export function barryHtml(s: CounterState): string {
  const item = (id: string, name: string, price: number, left: number, key: number, slot: "carry" | "move" | "wheels", bit: number) => {
    const t = tradeOffs(id), own = (s.owned & bit) !== 0, on = (s.gear & bit) !== 0, worn = slot === "wheels" ? null : GEAR.find((g, i) => g.slot === slot && s.gear & (1 << i) && g.id !== id), no = on ? "You're wearing it" : left <= 0 && !own ? "Sold out" : !own && s.cash < price ? `${money(price - s.cash)} short` : slot === "wheels" && s.pushing ? "You've got one" : "";
    return `<div class="row ware ${on ? "own" : no ? "no" : ""}">${icon(id)}<div><b class="name">${nice(name)}</b><span class="good">${icon("up")}${t.good}</span>${t.bad ? `<span class="bad">${icon("warn")}${t.bad}</span>` : ""}${worn && !on ? `<span class="swap">${icon("arrow")}${own ? "Swap for" : "Goes on instead of"} your ${worn.name.toLowerCase()}. You keep both</span>` : ""}</div><div class="deal"><span class="price">${own ? "Yours" : money(price)}</span>${own && !on ? press(`wear:${id}`, key, "Wear it", "") : press(slot === "wheels" ? "trolley" : `gear:${key}`, key, "Buy", no, on)}</div></div>`;
  };
  const of = (slot: "carry" | "move") => GEAR.map((g, i) => (g.slot === slot ? item(g.id, g.name, g.price, s.stock[i] ?? g.stock, i + 1, slot, 1 << i) : "")).join("");
  return head("backpack", "Big Backpack Barry", "You can never have too much stuff to put your stuff in.", s.cash, "barry")
    + `<div class="cols"><section><h4>${icon("bag")}Carrying <small>wear one at a time</small></h4>${of("carry")}<h4>${icon("trolley")}Wheels <small>stays in the street</small></h4>${item("trolley", TROLLEY.name, TROLLEY.price, s.stock[SHOP_SIZE] ?? TROLLEY.stock, 8, "wheels", 0)}</section><section><h4>${icon("shoes")}Moving <small>wear one at a time</small></h4>${of("move")}</section></div><footer>What you buy is yours all match. Change what you wear in My Stuff.</footer>`;
}
/** SHIFTY PETE, the man in the coat */
export function tricksHtml(s: CounterState): string {
  return head("peel", "Shifty Pete", "You never saw me.", s.cash, "dirty") + `<div class="cols one">${s.hands ? `<p class="warnline">${icon("hand")}Your hands are full. Put that down first (G).</p>` : ""}${TRICKS.map((g, i) => { const left = s.stock[GEAR.length + i] ?? g.stock, no = left <= 0 ? "Sold out" : s.cash < g.price ? `${money(g.price - s.cash)} short` : s.hands ? "Hands full" : "", t = tradeOffs(g.id); return `<div class="row ware ${no ? "no" : ""}">${icon(g.id)}<div><b class="name">${nice(g.name)}</b><span class="good">${icon("up")}${t.good}</span><span class="bad">${icon("warn")}${t.bad}</span></div><div class="deal"><span class="price">${money(g.price)}</span>${press(`trick:${i + 1}`, i + 1, "Buy", no)}</div></div>`; }).join("")}${s.locks ? (() => { const left = s.stock[SHOP_SIZE + 1] ?? 0, no = (s.picks ?? 0) >= GATES.carry ? `You have ${GATES.carry}` : left <= 0 ? "Sold out" : s.cash < GATES.price ? `${money(GATES.price - s.cash)} short` : ""; return `<div class="row ware ${no ? "no" : ""}">${icon("lockpick")}<div><b class="name">Lockpick</b><span class="good">${icon("up")}Opens one rival's gate for ${GATES.open} seconds</span><span class="bad">${icon("warn")}Gone once it works. ${left} left today</span></div><div class="deal"><span class="price">${money(GATES.price)}</span>${press("lockpick", TRICKS.length + 1, "Buy", no)}</div></div>`; })() : ""}</div><footer>One use each, and it goes in your hands.</footer>`;
}
