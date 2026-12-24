// (RB30) THE COUNTERS YOU BUY AT with number keys, your hands still free and the city still going on behind: DODGY DAVE's forts, BIG BACKPACK BARRY's gear
// and the man in the coat's tricks. Pictures first, a few words, and always: what it does, what it costs you, whether you can have it and why not.
import { nice } from "./quips.js";
import { GEAR, GEAR_FX, TRICKS, TROLLEY, SHOP_SIZE, TRICK_FX } from "../sim/gear.js";
import { FORT } from "../sim/tune.js";
import { FORT_MAX } from "../sim/forts.js";
import { stepOf, WEALTH, pathOf } from "../sim/wealth.js";
import { SNARES, SNARE_ROOM, snareCount } from "../sim/snares.js";
import { icon, money, MAT_LABEL } from "./icons.js";
import { missing } from "./guide.js";
import type { Material } from "../sim/loot.js";

const pct = (n: number) => Math.round(n * 100) + "%";
/** what a thing does for you and what it costs you, from the game's own numbers */
export function tradeOffs(id: string): { good: string; bad: string; how: string } {
  const g = GEAR_FX;
  switch (id) {
    case "backpack": return { good: `+${g.pockets - 4} pockets`, bad: "", how: "Always on. Small loot just goes in." };
    case "sack": return { good: "+1 pocket", bad: `${pct(1 - g.sackSlow)} slower with all five full`, how: "Always on." };
    case "belt": return { good: `Heavy loot slows you ${pct(g.beltEase)} less. Sprint with a two-hander`, bad: "", how: "Always on." };
    case "shoes": return { good: `Sprinting tires you ${pct(g.shoesSave)} less`, bad: "", how: "Always on. SHIFT to sprint." };
    case "springs": return { good: `Jump ${(g.jump * g.jump).toFixed(1)}x as high`, bad: "", how: "Always on. SPACE to jump." };
    case "pads": return { good: `Belly slide ${pct(g.slideSpeed - 1)} faster and ${pct(g.slideTime - 1)} longer`, bad: "", how: "SHIFT + C while you run." };
    case "skates": return { good: `${pct(g.skateFast - 1)} faster on roads and pavements`, bad: `${pct(1 - g.skateSlow)} slower on grass. Hard to stop`, how: "Always on." };
    case "trolley": return { good: `One big thing and ${TROLLEY.hands} hand-sized`, bad: "A punch tips it. Anyone can take it", how: "R takes or lets go of the handle. E puts loot in." };
    case "sling": return { good: "Heavy loot slows you less", bad: "", how: "Always on." };
    case "peel": return { good: "Whoever steps on it goes over and spills their loot", bad: "You included", how: "Hold CLICK to throw, or G to drop it. Used once." };
    case "marbles": return { good: `A slippery floor for ${TRICK_FX.marblesFor} seconds`, bad: "For you too", how: "Hold CLICK to throw it. Used once." };
    case "chicken": return { good: "Floors whoever is in front of you", bad: "One wallop only", how: "CLICK to swing. Used once." };
    case "horn": return { good: "Everyone near you staggers and drops what they hold", bad: "Fills your hands", how: "CLICK to blast. Used once." };
  }
  return { good: "", bad: "", how: "" };
}

const photo = (lv: number) => `<i class="pict p-fort${lv}"></i>`;
export interface CounterState { cash: number; level: number; /** (RB33) what security is fitted (snares.ts) */ snares?: number; building: boolean; mats: Partial<Record<string, number>>; gear: number; hands: boolean; pushing: boolean; stock: readonly number[] }
const head = (ic: string, name: string, says: string, cash: number, cls: string) => `<i class="tape ta"></i><header class="${cls}">${icon(ic)}<div><h2>${name}</h2><p>"${says}"</p></div><span class="purse">${icon("cash")}<b>${money(cash)}</b></span></header>`;

/** DODGY DAVE: where you are, what is next, exactly what is missing, and the six steps */
export function daveHtml(s: CounterState): string {
  const lv = s.level, m = missing(s), top = lv >= FORT_MAX, now = stepOf(lv), nx = top ? null : stepOf(lv + 1), need = FORT.parts[lv] ?? {}, path = pathOf(lv + 1) ?? null;
  const track = Array.from({ length: FORT_MAX }, (_, i) => { const L = i + 1, st = L < lv ? "done" : L === lv ? (s.building ? "busy" : "here") : L === lv + 1 ? (s.building ? "busy" : m.ok ? "ready" : "wanting") : "locked"; return `<li class="${st}">${photo(L)}<b>${st === "done" || st === "here" ? icon("tick") : st === "locked" ? icon("lock") : st === "busy" ? icon("hammer") : L}</b><small>${L === lv ? "Yours" : st === "busy" ? "Building" : st === "ready" ? "Ready" : st === "wanting" ? "Next" : ""}</small></li>`; }).join("");
  const row = (ic: string, label: string, have: string, want: string, gap: string) => `<li class="${gap ? "short" : "ok"}">${icon(ic)}<span>${label}</span><b>${have} / ${want}</b><em>${gap ? gap + " more" : icon("tick")}</em></li>`;
  return head("build", "Dodgy Dave", top ? "I've got nothing left to teach that building." : s.building ? "Two minutes. Seconds. One of those." : "Building permit? Never heard of one.", s.cash, "dave")
    + `<div class="dave-main"><figure class="now">${photo(lv)}<figcaption><small>You have · level ${lv}</small><b>${nice(now.name)}</b><span>${now.gives.map((g) => icon("tick") + g).join("<br>")}</span></figcaption></figure>`
    + (top ? `<figure class="next"><div class="bigword">${icon("crown")}<b>Maximum level</b><span>${WEALTH.level <= lv ? `Now get ${money(WEALTH.cash)} together.` : ""}</span></div></figure></div>`
      : `<div class="chev">${icon("arrow", "right")}</div><figure class="next ${m.ok ? "ready" : ""}">${photo(lv + 1)}<figcaption><small>Next · level ${lv + 1}${path ? ` · ${nice(path.name)}` : ""}</small><b>${nice(nx!.name)}</b><span>${nx!.gives.map((g) => icon("up") + g).join("<br>")}</span></figcaption></figure></div>
      <ul class="needs">${row("cash", "Cash", money(s.cash), money(FORT.cost[lv]), m.cash ? money(m.cash) : "")}${(Object.keys(need) as Material[]).map((k) => row(k, MAT_LABEL[k], String(s.mats[k] ?? 0), String(need[k]), m.parts[k] ? String(m.parts[k]) : "")).join("")}</ul>
      <div class="go ${m.ok && !s.building ? "" : "no"}">${s.building ? `${icon("hammer")}Hammering...` : m.ok ? `<kbd>1</kbd>Build it` : m.cash && Object.keys(m.parts).length ? "Not yet. Short of cash and materials." : m.cash ? "Not yet. More cash." : `Not yet. Scrap some junk at Steve's.`}</div>`)
    + `<ol class="track">${track}</ol><footer>It goes up at your own fort. <kbd>2</kbd> Home security · <kbd>E</kbd> closes</footer>`;
}

/** DODGY DAVE'S other page: what he can fit to keep people out at night. Each one says how a thief gets past it, because a thief will be told too. */
export function securityHtml(s: CounterState): string {
  const mask = s.snares ?? 0, room = SNARE_ROOM[s.level] ?? 1, used = snareCount(mask), next = SNARE_ROOM.findIndex((n) => n > room);
  const card = (i: number) => {
    const w = SNARES[i], own = (mask & (1 << i)) !== 0, gaps = (Object.keys(w.parts) as Material[]).filter((m) => (s.mats[m] ?? 0) < w.parts[m]!);
    const no = own ? "Fitted" : used >= room ? "No room" : s.cash < w.price ? `${money(w.price - s.cash)} short` : gaps.length ? `Need ${gaps.map((m) => MAT_LABEL[m].toLowerCase()).join(", ")}` : "";
    return `<div class="row ware snare ${own ? "own" : no ? "no" : ""}"><i class="snarepic" style="background-position:${50 * (i % 3)}% ${i > 2 ? 100 : 0}%"></i><div><b class="name">${w.name}</b><span class="good">${icon("up")}${w.does}</span><span class="bad">${icon("eye")}${w.past}</span></div><div class="deal"><span class="price">${money(w.price)}</span><span class="mats">${(Object.keys(w.parts) as Material[]).map((m) => `${icon(m)}${w.parts[m]}`).join(" ")}</span>${no ? `<em>${no}</em>` : `<span class="buy"><kbd>${i + 1}</kbd> Fit it</span>`}</div></div>`;
  };
  return head("build", "Dodgy Dave", "None of this is legal. That's the guarantee.", s.cash, "dave")
    + `<h4>Home security <small>works at night, on everyone but you, all match</small></h4><div class="cols"><section>${card(0)}${card(1)}</section><section>${card(2)}${card(3)}</section></div>`
    + `<p class="room">${used} of ${room} fitted.${next > 0 && used >= room ? ` A level ${next} fort has room for ${SNARE_ROOM[next]}.` : ""}</p><footer><kbd>5</kbd> Back to the fort · <kbd>E</kbd> closes</footer>`;
}

/** BIG BACKPACK BARRY */
export function barryHtml(s: CounterState): string {
  const item = (id: string, name: string, price: number, left: number, key: number, slot: "carry" | "move" | "wheels", own: boolean) => {
    const t = tradeOffs(id), poor = s.cash < price, worn = slot === "wheels" ? null : GEAR.find((g, i) => g.slot === slot && s.gear & (1 << i) && g.id !== id), no = own ? "Yours" : left <= 0 ? "Sold out" : poor ? `${money(price - s.cash)} short` : "";
    return `<div class="row ware ${own ? "own" : no ? "no" : ""}">${icon(id)}<div><b class="name">${nice(name)}</b><span class="good">${icon("up")}${t.good}</span>${t.bad ? `<span class="bad">${icon("warn")}${t.bad}</span>` : ""}${worn && !own ? `<span class="swap">${icon("cross")}Replaces your ${worn.name.toLowerCase()}</span>` : ""}</div><div class="deal"><span class="price">${money(price)}</span>${no ? `<em>${no}</em>` : `<span class="buy"><kbd>${key}</kbd> Buy</span>`}</div></div>`;
  };
  const of = (slot: "carry" | "move") => GEAR.map((g, i) => (g.slot === slot ? item(g.id, g.name, g.price, s.stock[i] ?? g.stock, i + 1, slot, (s.gear & (1 << i)) !== 0) : "")).join("");
  return head("backpack", "Big Backpack Barry", "You can never have too much stuff to put your stuff in.", s.cash, "barry")
    + `<div class="cols"><section><h4>${icon("bag")}Carrying <small>one at a time, all match</small></h4>${of("carry")}<h4>${icon("trolley")}Wheels <small>stays in the street</small></h4>${item("trolley", TROLLEY.name, TROLLEY.price, s.stock[SHOP_SIZE] ?? TROLLEY.stock, 8, "wheels", false)}</section><section><h4>${icon("shoes")}Moving <small>one at a time, all match</small></h4>${of("move")}</section></div><footer>Fresh stock each morning. <kbd>E</kbd> closes</footer>`;
}
/** the man in the coat */
export function tricksHtml(s: CounterState): string {
  return head("peel", "Dirty tricks", "You never saw me.", s.cash, "dirty") + `<div class="cols one">${s.hands ? `<p class="warnline">${icon("hand")}Your hands are full. Put that down first (G).</p>` : ""}${TRICKS.map((g, i) => { const left = s.stock[GEAR.length + i] ?? g.stock, no = left <= 0 ? "Sold out" : s.cash < g.price ? `${money(g.price - s.cash)} short` : s.hands ? "Hands full" : "", t = tradeOffs(g.id); return `<div class="row ware ${no ? "no" : ""}">${icon(g.id)}<div><b class="name">${nice(g.name)}</b><span class="good">${icon("up")}${t.good}</span><span class="bad">${icon("warn")}${t.bad}</span></div><div class="deal"><span class="price">${money(g.price)}</span>${no ? `<em>${no}</em>` : `<span class="buy"><kbd>${i + 1}</kbd> Buy</span>`}</div></div>`; }).join("")}</div><footer>One use each, and it goes in your hands. <kbd>E</kbd> closes</footer>`;
}
