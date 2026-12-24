// (RB31) THE CARDBOARD FOLDER's three pages, as text for the page: MY STUFF, MY FORT, HOW TO WIN. Pure: given how things stand, they say it. Nothing here
// decides anything; the numbers come from the same shared rules the host uses (payout, needsOf, worthOf), so the folder, the HUD and the counters agree.
// box.ts owns the window itself: opening, clicking, keys and the tills.
import { CARRY, LOOT, MATERIALS, type Material } from "../sim/loot.js";
import { RARITY } from "../sim/rarity.js";
import { GEAR, TRICKS } from "../sim/gear.js";
import { FORT, MATCH } from "../sim/tune.js";
import { FORT_MAX } from "../sim/forts.js";
import { payout, spentOn, stepOf, WEALTH, worthOf } from "../sim/wealth.js";
import type { Rec } from "../sim/sim.js";
import { bigPic, fortPic, lootPic } from "../render/portraits.js";
import { icon, MAT_LABEL, money, rarityIcon } from "./icons.js";
import { tradeOffs } from "./counter.js";
import { victory, words, type Place } from "./guide.js";
import { bestScrap, needsOf, readyFor, wanted, type Need, type Track } from "./track.js";
import * as art from "./art.js";
import { LOOK, winLook } from "./looks.js";

export type Tab = "stuff" | "fort" | "win";
export const TABS: { id: Tab; icon: string; name: string }[] = [{ id: "stuff", icon: "backpack", name: "MY STUFF" }, { id: "fort", icon: "fort", name: "MY FORT" }, { id: "win", icon: "trophy", name: "HOW TO WIN" }];
export type From = "pocket" | "held" | "cart" | "bank" | "gear";
/** what is on the inspection card: a loot kind, or a piece of gear by its id */
export interface Sel { from: From; id: number | string }
export interface Stand {
  cash: number; level: number; building: boolean; mats: Partial<Record<string, number>>;
  pockets: readonly number[]; cap: number; /** the kind in your hands (0: nothing) */ held: number; /** what you're pushing, and what is on it */ cart: { name: string; kinds: readonly number[] } | null;
  bank: readonly Rec[]; gear: number; sling: boolean; track: Track; rounds: number; /** inside their own fence: what they carry is banking */ home?: boolean;
}
/** a name without its small print: "MECHANIC'S TOOL SET (247 pieces, 3 missing)" won't fit a card */
export const short = (k: number) => LOOT[k].name.replace(/\s*\(.*$/, "").toUpperCase();
export const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export const btn = (op: string, inside: string, cls = "", off = false, label = "") => `<button type="button" data-do="${op}" class="${cls}" ${off ? "disabled" : ""} ${label ? `aria-label="${esc(label)}"` : ""}>${inside}</button>`;
const star = (say = "Needed for your fort") => `<span class="wish" title="${say}">${icon("star", "", say)}</span>`;
export const needs = (s: Stand): Need[] => needsOf(s.level, s.cash, s.mats, s.bank.map((r) => r.kind), [...s.pockets, ...(s.held ? [s.held] : []), ...(s.cart?.kinds ?? [])]);
/** what PENNY would really give for these, with your fort's bonus: the host's own sum */
export const pays = (kinds: readonly number[], level: number) => payout(kinds.map((k) => LOOT[k].cash), level, kinds.map((k) => LOOT[k].rarity));

// ---- (RB31.3) the look of Blake's three reference pictures (docs/rebuild/refs/folder): a heading between two green strokes, a brushed banner, little rays
const head = (t: string, extra = "") => `<h3 class="hd"><i></i><b>${t}</b>${extra}<i></i></h3>`;
const brush = (t: string, cls = "") => `<p class="brush ${cls}"><span>${t}</span></p>`;
const rays = (inside: string, cls = "") => `<div class="rays ${cls}"><svg class="ray" viewBox="0 0 24 40" aria-hidden="true"><path d="M21 8 7 3M19 20H3M21 32 7 37"/></svg>${inside}<svg class="ray" viewBox="0 0 24 40" aria-hidden="true"><path d="M3 8 17 3M5 20h16M3 32l14 5"/></svg></div>`;
const tapes = (n: number) => Array.from({ length: n }, (_, i) => `<i class="mask m${i}"></i>`).join("");
const PLACES: Partial<Record<Place, string>> = { penny: "FIND PENNY", steve: "FIND STEVE", dave: "FIND DODGY DAVE", barry: "FIND BARRY", shop: "FIND A SHOP", home: "HEAD HOME" };
const PLACE_ICON: Partial<Record<Place, string>> = { penny: "sell", steve: "scrap", dave: "build", barry: "backpack", shop: "shop", home: "home" };
/** shows the way there: never does the business from here */
export const find = (s: Stand, p: Place, cls = "") => { const on = s.track.errand === p; return btn("go:" + p, `${icon(on ? "tick" : PLACE_ICON[p]!)}<span>${on ? "SHOWING THE WAY" : PLACES[p]}</span>`, `find ${on ? "on" : ""} ${cls}`, false, on ? `Stop showing the way: ${PLACES[p]}` : PLACES[p]); };
const tracker = (op: string, on: boolean, name: string) => btn(op, `<i class="bigstar" aria-hidden="true"></i><span>${on ? "TRACKING" : name}</span>${on ? "<small>press to stop</small>" : ""}`, `trackit ${on ? "on" : ""}`, false, on ? `Stop tracking` : name);

/** one thing, in a slot or a grid */
export function thing(kind: number, o: { op: string; on?: boolean; many?: number; key?: number | string; star?: boolean; fav?: boolean; extra?: string; price?: boolean }): string {
  const d = LOOT[kind];
  return `<div class="bin r${d.rarity} ${o.on ? "focus" : ""}" style="--rare:${RARITY[d.rarity].css}" data-do="${o.op}" data-kind="${kind}" tabindex="0" role="button" aria-label="${esc(d.name)}, ${RARITY[d.rarity].name.toLowerCase()}, ${money(d.cash)}${o.star ? ", needed for your fort" : ""}">${lootPic(kind)}<span class="gem">${rarityIcon(d.rarity)}</span>${o.key ? `<kbd>${o.key}</kbd>` : ""}${(o.many ?? 1) > 1 ? `<span class="many">×${o.many}</span>` : ""}${o.star ? star() : ""}${o.fav ? `<span class="fav">${icon("heart", "", "Kept safe")}</span>` : ""}<b class="nm">${esc(short(kind))}</b>${o.price === false ? "" : `<span class="pr">${money(d.cash)}</span>`}${o.extra ?? ""}</div>`;
}
/** the stash, one entry a kind: only the picture is grouped, each thing keeps its own number */
export function group(bank: readonly Rec[]): Map<number, Rec[]> { const m = new Map<number, Rec[]>(); for (const r of bank) { const l = m.get(r.kind); if (l) l.push(r); else m.set(r.kind, [r]); } return m; }

// ------------------------------------------------------------------------------------------------- MY STUFF
export const isTrick = (kind: number) => LOOT[kind].shop === "dirty_tricks";
export interface Worn { id: string; name: string; slot: string }
export const wornOf = (s: Stand): Worn[] => [...GEAR.filter((_, i) => s.gear & (1 << i)).map((g) => ({ id: g.id, name: g.name, slot: g.slot as string })), ...(s.sling ? [{ id: "sling", name: "PADDED SLING", slot: "sling" }] : [])];
/** the first thing worth looking at */
export function firstSel(s: Stand): Sel | null {
  if (s.held) return { from: "held", id: s.held }; if (s.cart?.kinds.length) return { from: "cart", id: s.cart.kinds[0] }; if (s.pockets.length) return { from: "pocket", id: s.pockets[0] };
  if (s.bank.length) return { from: "bank", id: [...group(s.bank).keys()].sort((a, b) => LOOT[b].cash - LOOT[a].cash)[0] }; const w = wornOf(s)[0]; return w ? { from: "gear", id: w.id } : null;
}
/** is it still there to be looked at? */
export const still = (s: Stand, x: Sel): boolean => x.from === "gear" ? wornOf(s).some((w) => w.id === x.id) : x.from === "bank" ? s.bank.some((r) => r.kind === x.id) : x.from === "held" ? s.held === x.id : x.from === "cart" ? !!s.cart?.kinds.includes(x.id as number) : s.pockets.includes(x.id as number);

export const SORTS: [string, string][] = [["cash", "Dearest first"], ["rarity", "Rarest first"], ["need", "Useful first"], ["type", "How it's carried"], ["new", "Newest first"]];
export function sorted(m: Map<number, Rec[]>, sort: string, list: readonly Need[]): number[] {
  const newest = (k: number) => Math.max(...m.get(k)!.map((r) => r.id)), size: Record<string, number> = { pocket: 0, hands: 1, heave: 2, drag: 3 };
  return [...m.keys()].sort((p, q) => { const x = LOOT[p], y = LOOT[q]; return (sort === "rarity" ? y.rarity - x.rarity : sort === "need" ? wanted(q, list).length - wanted(p, list).length : sort === "type" ? size[x.carry] - size[y.carry] : sort === "new" ? newest(q) - newest(p) : 0) || y.cash - x.cash || x.name.localeCompare(y.name); });
}
const value = (kinds: readonly number[]) => kinds.reduce((n, k) => n + LOOT[k].cash, 0);

export function stuffPage(s: Stand, sel: Sel | null, sort: string): string {
  const list = needs(s), loot = s.pockets.filter((k) => !isTrick(k)), at = (f: From, id: number | string) => sel?.from === f && sel.id === id, want = (k: number) => wanted(k, list).length > 0;
  const nothing = !s.pockets.length && !s.held && !s.cart?.kinds.length && !s.bank.length, worn = wornOf(s), risk = value([...loot, ...(s.held && !isTrick(s.held) ? [s.held] : []), ...(s.cart?.kinds ?? [])]);
  const pockets = `<section class="pk">${head("POCKETS", `<em>${s.pockets.length} / ${s.cap}</em>`)}
    <div class="slots n${Math.max(s.cap, s.pockets.length)}">${Array.from({ length: Math.max(s.cap, s.pockets.length) }, (_, i) => { const k = s.pockets[i]; return k ? thing(k, { op: `see:pocket:${k}`, on: at("pocket", k), star: want(k), price: false }) : `<div class="bin empty" aria-label="Empty pocket"></div>`; }).join("")}</div>${risk ? `<p class="risk">${icon("warn")}<b>CARRYING ${money(risk)} OF LOOT</b> ${s.home ? "banking now: stay inside your fence" : "not yours till it's home"}</p>` : ""}</section>`;
  const row = (k: number, f: From, says: string) => `<div class="big-one ${at(f, k) ? "focus" : ""}" style="--rare:${RARITY[LOOT[k].rarity].css}" data-do="see:${f}:${k}" data-kind="${k}" tabindex="0" role="button" aria-label="${esc(LOOT[k].name)}">${lootPic(k)}<div><small>${says}</small><b>${esc(short(k))}</b><span>${rarityIcon(LOOT[k].rarity)}${RARITY[LOOT[k].rarity].name}${LOOT[k].cash ? ` · ${money(LOOT[k].cash)}` : ""}${CARRY[LOOT[k].carry].speed < 0.99 && f === "held" ? ` · ${icon("slow")}slows you down` : ""}</span></div>${want(k) ? star() : ""}</div>`;
  const heavy = s.held || s.cart?.kinds.length ? `<section class="hv">${s.held ? row(s.held, "held", LOOT[s.held].carry === "drag" ? "DRAGGING" : LOOT[s.held].carry === "heave" ? "IN BOTH HANDS" : "IN YOUR HAND") : ""}${(s.cart?.kinds ?? []).map((k) => row(k, "cart", s.cart!.name)).join("")}</section>` : "";
  const gear = `<section class="eq">${head("EQUIPPED")}<div class="worns">${worn.map((w) => `<div class="gearcard ${at("gear", w.id) ? "focus" : ""}" data-do="see:gear:${w.id}" tabindex="0" role="button" aria-label="${w.name}, equipped">${icon(w.id)}<b>${w.name}</b></div>`).join("")}${worn.some((w) => w.slot === "carry") ? "" : `<div class="gearcard none">${icon("backpack")}<b>No bag yet</b></div>`}${worn.some((w) => w.slot === "move") ? "" : `<div class="gearcard none">${icon("shoes")}<b>Ordinary shoes</b></div>`}${worn.length < 2 ? find(s, "barry", "small") : ""}</div></section>`;
  const m = group(s.bank), order = sorted(m, sort, list);
  const bank = `<section class="bk">${head("BANKED LOOT", s.bank.length ? `<em>${s.bank.length}</em>` : "")}
    ${s.bank.length ? `<div class="vault"><div class="bins">${order.map((k) => { const a = m.get(k)!; return thing(k, { op: `see:bank:${k}`, on: at("bank", k), many: a.length, star: want(k), fav: a.some((r) => r.favourite), price: false }); }).join("")}</div><div class="ways"><p class="safe">${icon("lock")}SAFE · worth <b>${money(pays(s.bank.map((r) => r.kind), s.level).total)}</b></p>${find(s, "penny", "go")}${find(s, "steve")}<select data-sort aria-label="Sort banked loot">${SORTS.map(([k, n]) => `<option value="${k}" ${k === sort ? "selected" : ""}>${n}</option>`).join("")}</select></div></div>`
      : `<div class="bare">${art.noStash}<div><b>YOUR FORT IS EMPTY!</b><p>Bring loot home and stay inside your fence for ${MATCH.bank} seconds. It banks itself.</p></div></div>`}</section>`;
  const start = `<section class="start">${head("HOW IT WORKS")}<ol><li><i>1</i>${icon("shop")}<b>Find a shop.</b><span>Look for a coloured outline.</span></li><li><i>2</i>${icon("hand")}<b>Press <kbd>E</kbd> to take it.</b><span>Small things go in a pocket.</span></li><li><i>3</i>${icon("home")}<b>Bring it home.</b><span>${MATCH.bank} seconds inside your fence and it's yours.</span></li></ol></section>`;
  return `<div class="two stuff"><main>${pockets}${heavy}${gear}${nothing ? start : bank}</main><aside class="inspect">${sel ? inspect(s, sel, list) : emptyCard(s)}</aside></div>`;
}
const emptyCard = (s: Stand) => `<div class="photo sky">${tapes(2)}${art.noLoot}</div><h2>NOTHING IN YOUR POCKETS!</h2><p class="joke">Well, that's embarrassing.</p><p>Find something worth pinching.</p><div class="plan"><b>${icon("trophy")}THE PLAN</b><p>Get a level ${WEALTH.level} fort and ${money(WEALTH.cash)} in cash. Then you win.</p>${btn("tab:win", `<span>SHOW ME</span>`, "find small")}</div><div class="acts">${find(s, "shop", "go")}</div>`;

/** what a thing does, if it does anything a plank wouldn't. Only what the game really has in it */
const BLURB: Record<string, string> = { bowling_ball: "Hold CLICK to throw it. It hits like a bowling ball, because it is one.", rubber_duck: "In sudden death, whoever gets it home wins the match." };
function says(k: number): string {
  const d = LOOT[k], t = TRICKS.find((x) => x.loot === d.id); if (t) { const o = tradeOffs(t.id); return `${o.good}. ${o.how}`; }
  if (BLURB[d.id]) return BLURB[d.id];
  return d.carry === "pocket" ? "" : d.carry === "hands" ? "Hold CLICK to throw it at somebody." : d.carry === "heave" ? "Both hands full: no sprinting, no punching." : "Drag it home. A trolley or a padded sling makes it easier.";
}
const CARRYING: Record<string, [string, string]> = { pocket: ["pocket", "Fits in a pocket"], hands: ["hand", "One hand"], heave: ["hands2", "Two hands"], drag: ["drag", "You have to drag it"] };
/** the right-hand card */
export function inspect(s: Stand, sel: Sel, list: readonly Need[]): string {
  if (sel.from === "gear") {
    const id = String(sel.id), w = wornOf(s).find((x) => x.id === id), t = tradeOffs(id); if (!w) return emptyCard(s);
    return `<div class="photo sky gearshot">${tapes(2)}${art.hills}${rays(icon(id))}</div><h2>${w.name}</h2>${brush("EQUIPPED")}<div class="does"><p class="good">${icon("up")}${t.good}</p>${t.bad ? `<p class="bad">${icon("warn")}${t.bad}</p>` : ""}<p>${t.how}</p></div>
      <p class="small">${id === "sling" ? "Steve sews it out of fabric. It lasts all match." : `One ${w.slot === "carry" ? "bag or belt" : "pair"} at a time: buying another replaces it. Get nicked and it goes to the evidence room.`}</p><div class="acts">${id === "sling" ? "" : find(s, "barry")}</div>`;
  }
  const k = Number(sel.id), d = LOOT[k], pay = pays([k], s.level), use = wanted(k, list), c = CARRYING[d.carry], slow = Math.round((1 - CARRY[d.carry].speed) * 100), mine = s.bank.filter((r) => r.kind === k), fav = mine.find((r) => r.favourite), trick = isTrick(k), talk = says(k);
  const big = bigPic(k, (url) => { for (const el of document.querySelectorAll<HTMLElement>(`.photo [data-big="${k}"]`)) { el.style.backgroundImage = `url(${url})`; el.classList.add("sharp"); } });
  const all = list.every((n) => n.id === "cash" || n.done || (d.salvage[n.id as Material] ?? 0) >= n.left);
  return `<div class="photo sky r${d.rarity}" style="--rare:${RARITY[d.rarity].css}">${tapes(2)}${art.hills}${rays(`<div class="bigpic ${big ? "sharp" : ""}" data-big="${k}" ${big ? `style="background-image:url(${big})"` : ""}>${big ? "" : lootPic(k)}</div>`)}${use.length ? star() : ""}</div>
    <h2>${esc(short(k))}</h2>${short(k).length < d.name.length ? `<p class="joke">${esc(d.name.slice(short(k).length).trim())}</p>` : ""}${trick ? brush("DIRTY TRICK") : brush(`${rarityIcon(d.rarity)}${RARITY[d.rarity].name}`, `rare r${d.rarity}`)}
    ${trick ? "" : `<div class="worth"><p class="sellfor">${icon("coins")}<span>Sell <b>${money(pay.total)}</b>${pay.total > pay.base ? `<small>${money(pay.base)} + ${money(pay.total - pay.base)} fort bonus</small>` : ""}</span></p><p class="scrapfor"><i>${MATERIALS.filter((m) => d.salvage[m]).map((m) => icon(m)).join("")}</i><span>Scrap <b>${MATERIALS.filter((m) => d.salvage[m]).map((m) => `<q class="${use.includes(m) ? "want" : ""}">${d.salvage[m]} ${MAT_LABEL[m]}</q>`).join(" + ") || "nothing"}</b></span></p></div>
    <p class="trans">${icon(c[0])}<b>${c[1]}</b>${slow > 0 ? `<span>${slow}% slower${CARRY[d.carry].noSprint ? ", no sprinting" : ""}</span>` : ""}${mine.length > 1 && sel.from === "bank" ? `<em>you have ${mine.length}</em>` : ""}</p>`}
    ${use.length ? rays(`<p class="helps">${icon("star")}<span><b>Helps your fort</b>Scrap it for ${words(Object.fromEntries(use.map((m) => [m, Math.min(d.salvage[m]!, list.find((n) => n.id === m)!.left)])))}.${all ? " That's all you need!" : ""}</span></p>`, "gold") : ""}
    ${talk ? `<p class="talk">${talk}</p>` : ""}
    <div class="acts">${sel.from === "bank" ? (use.length ? find(s, "steve", "go") : find(s, "penny", "go")) + btn("star", `${icon(fav ? "heart" : "heartOff")}<span>${fav ? "KEPT SAFE" : "KEEP SAFE"}</span>`, `quiet ${fav ? "on" : ""}`, false, fav ? "Stop keeping it safe" : "Keep it safe: never picked with the rest") : trick ? "" : s.home ? `<p class="ready">${icon("home")}BANKING NOW</p>` : find(s, "home", "go")}</div>`;
}

// ------------------------------------------------------------------------------------------------- MY FORT
/** the list, one line a requirement: the same here and (small) on the HUD */
export const needRow = (n: Need): string => `<li class="${n.done ? "done" : "short"}">${icon(n.id)}<b>${n.id === "cash" ? "Cash" : MAT_LABEL[n.id]}</b><span>${n.id === "cash" ? `${money(n.have)} / ${money(n.want)}` : `${n.have} / ${n.want}`}</span><em aria-label="${n.done ? "done" : "still needed"}">${n.done ? icon("tick") : ""}</em></li>`;
/** the shortfall, as you'd say it: "Need 2 more Metal and $50" */
const shortfall = (l: readonly Need[]) => { const w = l.map((n) => (n.id === "cash" ? `${money(n.left)} more` : `${n.left} more ${MAT_LABEL[n.id]}`)); return `Need ${w.length > 1 ? `${w.slice(0, -1).join(", ")} and ${w[w.length - 1]}` : w[0]}`; };

export function fortPage(s: Stand, peek: number): string {
  const lv = s.level, top = lv >= FORT_MAX, show = peek || (top ? FORT_MAX : lv + 1), step = stepOf(show), list = needs(s), ready = readyFor(list), next = show === lv + 1;
  const strip = `<ol class="steps">${Array.from({ length: FORT_MAX }, (_, i) => { const L = i + 1, st = L < lv ? "past" : L === lv ? "here" : L === lv + 1 ? "next" : "later"; return `<li class="${st} ${L === show ? "on" : ""}" data-do="peek:${L}" tabindex="0" role="button" aria-label="Level ${L}, ${stepOf(L).name}">${fortPic(L)}<b>${st === "past" ? icon("tick") : st === "later" ? icon("lock") : L}</b><small>${st === "here" ? "YOU" : st === "next" ? "NEXT" : ""}</small></li>`; }).join("")}</ol>`;
  const left = `<main><figure class="photo fortshot">${tapes(4)}${fortPic(show)}${show > lv + 1 ? `<span class="ribbon">${icon("lock")}LATER</span>` : show === lv ? `<span class="ribbon mine">${icon("home")}YOURS</span>` : ""}<figcaption><b>${step.gives[0]}</b>${step.gives.slice(1).map((t) => `<span>${icon(show <= lv ? "tick" : "up")}${t}</span>`).join("")}</figcaption></figure>${strip}</main>`;
  const head = (a: string) => `<h2>${step.name}</h2>${a}`;
  let right: string;
  if (top && show === FORT_MAX) { const w = victory(s.cash, lv);
    right = `${head(brush("MAXIMUM FORT LEVEL"))}<p class="joke">Definitely up to building regulations.</p><p>Your cardboard empire is complete. Now finish becoming Filthy Rich!</p>${richRows(s)}<p class="still"><b>${w.line}</b></p><div class="acts">${s.bank.length ? find(s, "penny", "go") : find(s, "shop", "go")}${tracker("trackgoal", s.track.goal, "TRACK GOAL")}</div>`; }
  else if (!next) right = `${head(show === lv ? brush(`LEVEL ${lv}: YOURS NOW`) : show < lv ? brush(`LEVEL ${show}: BUILT OVER`) : brush(`LEVEL ${show}`, "later") + `<p class="lv">${icon("lock")} build level ${show - 1} first</p>`)}${show > lv ? `<p class="small">It will take:</p><ul class="list later">${needsOf(show - 1, 0, {}).map((n) => `<li>${icon(n.id)}<b>${n.id === "cash" ? "Cash" : MAT_LABEL[n.id]}</b><span>${n.id === "cash" ? money(n.want) : n.want}</span></li>`).join("")}</ul>` : ""}<div class="acts">${top ? "" : btn("peek:0", `${icon("arrow", "left")}<span>BACK TO WHAT'S NEXT</span>`, "find")}</div>`;
  else {
    const miss = list.filter((n) => !n.done), inStash = s.bank.map((r) => r.kind).filter((k) => !s.bank.find((r) => r.kind === k)?.favourite), k = miss.some((n) => n.id !== "cash") ? bestScrap(list, inStash) : -1, on = k < 0 ? bestScrap(list, [...s.pockets, ...(s.held ? [s.held] : []), ...(s.cart?.kinds ?? [])]) : -1, cash = list[0];
    const tip = s.building ? "" : ready ? "" : k >= 0 ? `<p class="quest">${icon("scrap")}<span><b>YOU MAY ALREADY HAVE IT</b>Scrap your ${title(k)} for ${words(gives(k, list))}. It's in your stash.</span></p>` : on >= 0 ? `<p class="quest">${icon("home")}<span><b>IT'S IN YOUR POCKETS</b>Get your ${title(on)} home, then scrap it for ${words(gives(on, list))}.</span></p>` : !cash.done && s.bank.length ? `<p class="quest">${icon("sell")}<span><b>SELL SOMETHING</b>Your stash is worth ${money(pays(s.bank.map((r) => r.kind), lv).total)} at Penny's.</span></p>` : "";
    right = `${head(brush(`LEVEL ${lv} ${icon("arrow", "right")} ${lv + 1}`))}<ul class="list">${list.map(needRow).join("")}</ul>
      ${s.building ? `<p class="ready">${icon("hammer")}DAVE IS BUILDING IT NOW</p>` : ready ? rays(`<p class="need ready">UPGRADE READY!</p>`, "gold") : rays(`<p class="need">${shortfall(miss)}</p>`, "gold")}${tip}
      <div class="acts">${s.building ? "" : ready ? find(s, "dave", "go") : k >= 0 ? find(s, "steve", "go") : !cash.done && s.bank.length ? find(s, "penny", "go") : find(s, "shop", "go")}${tracker("trackfort", s.track.fort, "TRACK UPGRADE")}</div>`;
  }
  return `<div class="two fortpg">${left}<aside>${right}</aside></div>`;
}
export const title = (k: number) => LOOT[k].name.replace(/\s*\(.*$/, "").toLowerCase().replace(/^the /, "").replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const gives = (k: number, list: readonly Need[]) => Object.fromEntries(wanted(k, list).map((m) => [m, Math.min(LOOT[k].salvage[m]!, list.find((n) => n.id === m)!.left)]));

// ------------------------------------------------------------------------------------------------- HOW TO WIN
/** the two halves of the win, apart: a full purse never hides an unfinished fort */
function richRows(s: Stand): string {
  const w = victory(s.cash, s.level), bar = (ok: boolean, ic: string, name: string, have: string, share: number) => `<div class="goalrow ${ok ? "done" : ""}">${icon(ic)}<div><p><b>${name}</b><span>${have}</span></p><div class="rich-bar"><i style="width:${Math.max(share > 0 ? 4 : 0, Math.min(100, share * 100))}%"></i></div></div><em>${ok ? icon("tick", "", "Done") : `${Math.min(99, Math.floor(share * 100))}%`}</em></div>`;
  return `<div class="rich2">${bar(w.cashOk, "cash", "Cash", `${money(s.cash)} / ${money(WEALTH.cash)}`, w.share)}${bar(w.levelOk, "fort", "Fort", w.levelOk ? `LEVEL ${s.level}` : `LEVEL ${s.level} / ${WEALTH.level}`, s.level / WEALTH.level)}</div>`;
}
const SOON: { name: string; says: string; pic: string }[] = [
  { name: "CARDBOARD EMPIRE", says: "Build a ridiculous rocket and escape Trashington.", pic: art.rocket },
  { name: "MAYOR OF TRASHINGTON", says: "Build your campaign and win over the crowd.", pic: art.mayor },
  { name: "ULTIMATE COLLECTOR", says: "Find six unique treasures hidden across Trashington.", pic: art.chest },
];
export const worthNow = (s: Stand) => worthOf(s.cash, value(s.bank.map((r) => r.kind)), s.mats, GEAR.reduce((n, g, i) => n + (s.gear & (1 << i) ? g.price : 0), 0), spentOn(s.level));
export function winPage(s: Stand, more: boolean): string {
  if (LOOK) return winLook({ cash: s.cash, level: s.level, rounds: s.rounds, tracking: s.track.goal }, more, worthNow(s));
  const w = victory(s.cash, s.level), won = w.cashOk && w.levelOk;
  const hero = `<section class="hero"><div class="mansion">${fortPic(WEALTH.level)}${art.loot}</div><div class="how">${rays(`<h2>FILTHY RICH</h2>`)}${brush(`Reach Level ${WEALTH.level} and hold ${money(WEALTH.cash)}`, "broad")}${richRows(s)}<p class="line">${w.line}</p>${rays(tracker("trackgoal", s.track.goal, "TRACK GOAL"), "gold")}<div class="also">${won ? "" : s.level < WEALTH.level ? btn("tab:fort", `${icon("fort")}<span>MY NEXT FORT</span>`, "find") : s.bank.length ? find(s, "penny") : find(s, "shop")}${btn("ends", `${icon("clock")}<span>IF TIME RUNS OUT</span>`, `find ${more ? "on" : ""}`)}</div></div></section>`;
  const v = worthNow(s), line = (ic: string, name: string, n: number, how: string) => `<li>${icon(ic)}<b>${name}</b><small>${how}</small><span>${money(n)}</span></li>`;
  const ends = `<section class="ends"><div><h3>WHAT IF TIME RUNS OUT?</h3><p>${s.rounds ? `After round ${s.rounds}, ` : "At the end, "}the bandit who is <b>worth the most</b> wins. That counts everything:</p><p class="small">Exactly level at the top? SUDDEN DEATH: first of them to hold THE GOLDEN DUCK in their own fort for ${MATCH.duck} seconds.</p>${btn("ends", `${icon("arrow", "left")}<span>BACK</span>`, "find")}</div><ul>${line("cash", "Cash", v.cash, "all of it")}${line("bag", "Banked loot", v.stash, "its price")}${line("metal", "Materials", v.mats, "a bit each")}${line("backpack", "Gear", v.gear, `${Math.round(MATCH.gear * 100)}% of what it cost`)}${line("fort", "Your fort", v.fort, `${FORT.worth} times what went into it`)}<li class="sum">${icon("trophy")}<b>YOU'RE WORTH</b><small>right now</small><span>${money(v.total)}</span></li></ul></section>`;
  const soon = `<section class="soon">${SOON.map((x) => `<article>${rays(x.pic, "gold")}<b>${x.name}</b><p class="says">${x.says}</p><span class="ribbon2">Coming Soon</span></article>`).join("")}</section>`;
  return `<div class="winpg">${hero}${more ? ends : soon}</div>`;
}
