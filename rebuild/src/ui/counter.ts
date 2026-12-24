// (RB30) THE COUNTERS YOU BUY AT with number keys, your hands still free and the city still going on behind: DODGY DAVE's forts, BIG BACKPACK BARRY's gear
// and the man in the coat's tricks. Pictures first, a few words, and always: what it does, what it costs you, whether you can have it and why not.
import { GEAR, GEAR_FX, TRICKS, TROLLEY, SHOP_SIZE, TRICK_FX } from "../sim/gear.js";
import { FORT } from "../sim/tune.js";
import { FORT_MAX } from "../sim/forts.js";
import { stepOf, WEALTH, pathOf } from "../sim/wealth.js";
import { icon, money, MAT_LABEL } from "./icons.js";
import { fortPic } from "../render/portraits.js";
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

export interface CounterState { cash: number; level: number; building: boolean; mats: Partial<Record<string, number>>; gear: number; hands: boolean; pushing: boolean; stock: readonly number[] }
const head = (ic: string, name: string, says: string, cash: number, cls: string) => `<i class="tape ta"></i><header class="${cls}">${icon(ic)}<div><h2>${name}</h2><p>"${says}"</p></div><span class="purse">${icon("cash")}<b>${money(cash)}</b></span></header>`;

/** DODGY DAVE: where you are, what is next, exactly what is missing, and the six steps */
export function daveHtml(s: CounterState): string {
  const lv = s.level, m = missing(s), top = lv >= FORT_MAX, now = stepOf(lv), nx = top ? null : stepOf(lv + 1), need = FORT.parts[lv] ?? {}, path = pathOf(lv + 1) ?? null;
  const track = Array.from({ length: FORT_MAX }, (_, i) => { const L = i + 1, st = L < lv ? "done" : L === lv ? (s.building ? "busy" : "here") : L === lv + 1 ? (s.building ? "busy" : m.ok ? "ready" : "wanting") : "locked"; return `<li class="${st}">${fortPic(L)}<b>${st === "done" || st === "here" ? icon("tick") : st === "locked" ? icon("lock") : st === "busy" ? icon("hammer") : L}</b><small>${L === lv ? "YOURS" : st === "busy" ? "BUILDING" : st === "ready" ? "READY" : st === "wanting" ? "NEXT" : ""}</small></li>`; }).join("");
  const row = (ic: string, label: string, have: string, want: string, gap: string) => `<li class="${gap ? "short" : "ok"}">${icon(ic)}<span>${label}</span><b>${have} / ${want}</b><em>${gap ? gap + " more" : icon("tick")}</em></li>`;
  return head("build", "DODGY DAVE", top ? "I've got nothing left to teach that building." : s.building ? "Two minutes. Seconds. One of those." : "Building permit? Never heard of one.", s.cash, "dave")
    + `<div class="dave-main"><figure class="now">${fortPic(lv)}<figcaption><small>YOU HAVE · LEVEL ${lv}</small><b>${now.name}</b><span>${now.gives.map((g) => icon("tick") + g).join("<br>")}</span></figcaption></figure>`
    + (top ? `<figure class="next"><div class="bigword">${icon("crown")}<b>MAXIMUM LEVEL</b><span>${WEALTH.level <= lv ? `Now get ${money(WEALTH.cash)} together.` : ""}</span></div></figure></div>`
      : `<div class="chev">${icon("arrow", "right")}</div><figure class="next ${m.ok ? "ready" : ""}">${fortPic(lv + 1)}<figcaption><small>NEXT · LEVEL ${lv + 1}${path ? ` · ${path.name}` : ""}</small><b>${nx!.name}</b><span>${nx!.gives.map((g) => icon("up") + g).join("<br>")}</span></figcaption></figure></div>
      <ul class="needs">${row("cash", "Cash", money(s.cash), money(FORT.cost[lv]), m.cash ? money(m.cash) : "")}${(Object.keys(need) as Material[]).map((k) => row(k, MAT_LABEL[k], String(s.mats[k] ?? 0), String(need[k]), m.parts[k] ? String(m.parts[k]) : "")).join("")}</ul>
      <div class="go ${m.ok && !s.building ? "" : "no"}">${s.building ? `${icon("hammer")}HAMMERING...` : m.ok ? `<kbd>1</kbd>BUILD IT` : m.cash && Object.keys(m.parts).length ? "NOT YET: CASH AND MATERIALS SHORT" : m.cash ? "NOT YET: MORE CASH" : `NOT YET: SCRAP SOME JUNK AT STEVE'S`}</div>`)
    + `<ol class="track">${track}</ol><footer>It goes up at your own fort. <kbd>E</kbd> closes</footer>`;
}

/** BIG BACKPACK BARRY */
export function barryHtml(s: CounterState): string {
  const item = (id: string, name: string, price: number, left: number, key: number, slot: "carry" | "move" | "wheels", own: boolean) => {
    const t = tradeOffs(id), poor = s.cash < price, worn = slot === "wheels" ? null : GEAR.find((g, i) => g.slot === slot && s.gear & (1 << i) && g.id !== id), no = own ? "YOURS" : left <= 0 ? "SOLD OUT" : poor ? `${money(price - s.cash)} SHORT` : "";
    return `<div class="row ware ${own ? "own" : no ? "no" : ""}">${icon(id)}<div><b class="name">${name}</b><span class="good">${icon("up")}${t.good}</span>${t.bad ? `<span class="bad">${icon("warn")}${t.bad}</span>` : ""}${worn && !own ? `<span class="swap">${icon("cross")}Replaces your ${worn.name.toLowerCase()}</span>` : ""}</div><div class="deal"><span class="price">${money(price)}</span>${no ? `<em>${no}</em>` : `<span class="buy"><kbd>${key}</kbd>BUY</span>`}</div></div>`;
  };
  const of = (slot: "carry" | "move") => GEAR.map((g, i) => (g.slot === slot ? item(g.id, g.name, g.price, s.stock[i] ?? g.stock, i + 1, slot, (s.gear & (1 << i)) !== 0) : "")).join("");
  return head("backpack", "BIG BACKPACK BARRY", "You can never have too much stuff to put your stuff in.", s.cash, "barry")
    + `<div class="cols"><section><h4>${icon("bag")}CARRYING <small>one at a time, all match</small></h4>${of("carry")}<h4>${icon("trolley")}WHEELS <small>stays in the street</small></h4>${item("trolley", TROLLEY.name, TROLLEY.price, s.stock[SHOP_SIZE] ?? TROLLEY.stock, 8, "wheels", false)}</section><section><h4>${icon("shoes")}MOVING <small>one at a time, all match</small></h4>${of("move")}</section></div><footer>Fresh stock each morning. <kbd>E</kbd> closes</footer>`;
}
/** the man in the coat */
export function tricksHtml(s: CounterState): string {
  return head("peel", "DIRTY TRICKS", "You never saw me.", s.cash, "dirty") + `<div class="cols one">${s.hands ? `<p class="warnline">${icon("hand")}Your hands are full. Put that down first (G).</p>` : ""}${TRICKS.map((g, i) => { const left = s.stock[GEAR.length + i] ?? g.stock, no = left <= 0 ? "SOLD OUT" : s.cash < g.price ? `${money(g.price - s.cash)} SHORT` : s.hands ? "HANDS FULL" : "", t = tradeOffs(g.id); return `<div class="row ware ${no ? "no" : ""}">${icon(g.id)}<div><b class="name">${g.name}</b><span class="good">${icon("up")}${t.good}</span><span class="bad">${icon("warn")}${t.bad}</span></div><div class="deal"><span class="price">${money(g.price)}</span>${no ? `<em>${no}</em>` : `<span class="buy"><kbd>${i + 1}</kbd>BUY</span>`}</div></div>`; }).join("")}</div><footer>One use each, and it goes in your hands. <kbd>E</kbd> closes</footer>`;
}
