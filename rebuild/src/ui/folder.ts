// (RB31) THE CARDBOARD FOLDER's three pages, as text for the page: MY STUFF, MY FORT, HOW TO WIN. Pure: given how things stand, they say it. Nothing here
// decides anything; the numbers come from the same shared rules the host uses (payout, needsOf, worthOf), so the folder, the HUD and the counters agree.
// box.ts owns the window itself: opening, clicking, keys and the tills.
import { NIGHT } from "../sim/economy.js";
import { CARRY, LOOT, MATERIALS } from "../sim/loot.js";
import { RARITY } from "../sim/rarity.js";
import { GEAR, TRICKS, wearNo } from "../sim/gear.js";
import { COST, SLING } from "../sim/claw.js";
import { FORT, MATCH } from "../sim/tune.js";
import { FORT_MAX } from "../sim/forts.js";
import { SAFE } from "../sim/raid.js";
import { SNARE_ROOM, snareCount } from "../sim/snares.js";
import { goodsFrom, offer as paysFor, stashValue, PRIVATE_SALE, snareWorth, spentOn, stepOf, WEALTH, worthOf } from "../sim/wealth.js";
import type { Rec } from "../sim/sim.js";
import { bigPic, lootPic } from "../render/portraits.js";
import { icon, MAT_LABEL, money, rarityIcon } from "./icons.js";
export const SEW = COST;
import { tradeOffs } from "./counter.js";
import { victory, words, type Place } from "./guide.js";
import { bestScrap, isMat, needsOf, readyFor, starry, wanted, type Need, type Track } from "./track.js";
import { FORT_LINE, nice, quip } from "./quips.js";

export type Tab = "stuff" | "fort" | "win";
export const TABS: { id: Tab; icon: string; name: string }[] = [{ id: "stuff", icon: "backpack", name: "My Stuff" }, { id: "fort", icon: "castle", name: "My Fort" }, { id: "win", icon: "trophy", name: "How to Win" }];
export type From = "pocket" | "held" | "cart" | "bank" | "gear";
/** what is on the inspection card: a loot kind, or a piece of gear by its id */
export interface Sel { from: From; id: number | string }
export interface Stand {
  cash: number; level: number; /** (RB33) home security fitted (snares.ts) */ snares?: number; building: boolean; mats: Partial<Record<string, number>>;
  pockets: readonly number[]; cap: number; /** the kind in your hands (0: nothing) */ held: number; /** what you're pushing, and what is on it */ cart: { name: string; kinds: readonly number[] } | null;
  bank: readonly Rec[]; /** (RB37) what is banking, soonest first */ queue?: readonly number[]; /** (RB37) which pockets hold night loot (bits); the one in your hands is; what all of it on you would sell for */ nights?: number; heldNight?: boolean; onMe?: number; gear: number; /** (RB37) every piece of gear that is theirs, on or off */ owned?: number; sling: boolean; /** at STEVE's, who could sew them a sling, or bend them a lockpick */ sew?: boolean; bend?: boolean; track: Track; rounds: number; /** (RB33.1) PENNY has gone home till the bell; loose things banking on their plot */ pennyShut?: boolean; lying?: number; /** inside their own fence: what they carry is banking */ home?: boolean; /** (RB35.1) ... and the next of it is in, in this many seconds (0: nothing is on its way) */ banking?: number;
}
/** a name without its small print: "MECHANIC'S TOOL SET (247 pieces, 3 missing)" won't fit a card */
export const short = (k: number) => nice(LOOT[k].name.replace(/\s*\(.*$/, ""));
export const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export const btn = (op: string, inside: string, cls = "", off = false, label = "") => `<button type="button" data-do="${op}" class="${cls}" ${off ? "disabled" : ""} ${label ? `aria-label="${esc(label)}"` : ""}>${inside}</button>`;
const star = (say = "Needed for your fort") => `<span class="wish" title="${say}">${icon("star", "", say)}</span>`;
export const needs = (s: Stand): Need[] => needsOf(s.level, s.cash, s.mats, s.bank.map((r) => r.kind), [...s.pockets, ...(s.held ? [s.held] : []), ...(s.cart?.kinds ?? [])]);
/** what PENNY would really give for these, with your fort's bonus: the host's own sum */
/** plain kinds: nothing known about when they were taken */
export const pays = (kinds: readonly number[], level: number) => paysFor(kinds.map((kind) => ({ kind })), level);

// ---- (RB31.5) a scrapbook the bandit really made: photographs of him (staged in the real city: tools/art/photos.ts) taped to the back of a poster, a builder's quote, his own
// jeans pockets, price tags, marker pen. Two voices: PRINT is a fact (Fira), MARKER is him. Every texture is made by tools/art/paper.py.
/** a picture or a pen drawing (src/art), by name: box.css knows where each one is */
export const pict = (name: string, say = "", cls = "") => `<i class="pict p-${name} ${cls}" ${say ? `role="img" aria-label="${esc(say)}"` : `aria-hidden="true"`}></i>`;
/** a photograph, printed with a white edge he can write on, and taped down */
const photo = (name: string, says: string, about: string, notes = "", cls = "") => `<figure class="print ${cls}">${pict(name, about)}<figcaption>${says}</figcaption>${notes}<i class="duct a"></i><i class="duct b"></i></figure>`;
const head = (t: string, art: string, extra = "") => `<h3 class="hd">${pict(art)}<b>${t}</b>${extra}</h3>`;
const PLACES: Partial<Record<Place, string>> = { penny: "Find Penny", steve: "Find Steve", dave: "Find Dave", barry: "Find Barry", shop: "Find a shop", home: "Head home" };
/** shows the way there: never does the business from here. `go`: the one thing to do; otherwise a quiet line of words with an arrow */
export const find = (s: Stand, p: Place, cls = "") => { if (p === "penny" && s.pennyShut && s.level < PRIVATE_SALE) return btn("go:penny", `${icon("moon")}<span>Penny's shut</span>`, `${cls.includes("go") ? "main" : "link"}`, true, "She opens again in the morning"); const on = s.track.errand === p; return btn("go:" + p, `<span>${on ? "Showing the way" : PLACES[p]}</span>${icon(on ? "tick" : "go")}`, `${cls.includes("go") ? "main" : "link"} ${on ? "on" : ""}`, false, on ? `Stop showing the way: ${PLACES[p]}` : PLACES[p]); };
const link = (op: string, t: string, cls = "") => btn(op, `<span>${t}</span>${icon("go")}`, `link ${cls}`);
const tracker = (op: string, on: boolean, name: string) => btn(op, `${icon(on ? "tick" : "mark")}<span>${on ? "Tracking" : name}</span>`, `main trackit ${on ? "on" : ""}`, false, on ? "Stop tracking" : name);

/** one thing, in a slot or a grid */
/** (RB37) taken on the night shift: PENNY pays double. The same mark everywhere (`n`: only so many of them were) */
export const moon = (n = 0): string => `<span class="moon" title="Night loot: Penny pays double">${icon("moon")}×${NIGHT.pays}${n ? `<small>${n}</small>` : ""}</span>`;
export function thing(kind: number, o: { op: string; on?: boolean; many?: number; key?: number | string; star?: boolean; fav?: boolean; /** how many of them are in the safe */ safe?: number; /** (RB37) how many were taken at night */ nights?: number; extra?: string; price?: boolean }): string {
  const d = LOOT[kind];
  return `<div class="bin r${d.rarity} ${o.on ? "focus" : ""}" style="--rare:${RARITY[d.rarity].css}" data-do="${o.op}" data-kind="${kind}" tabindex="0" role="button" aria-label="${esc(d.name)}, ${RARITY[d.rarity].name.toLowerCase()}, ${money(d.cash)}${o.star ? ", needed for your fort" : ""}">${lootPic(kind)}<span class="gem">${rarityIcon(d.rarity)}</span>${o.key ? `<kbd>${o.key}</kbd>` : ""}${(o.many ?? 1) > 1 ? `<span class="many">×${o.many}</span>` : ""}${o.star ? star() : ""}${o.safe ? `<span class="fav safe">${icon("lock", "", `${o.safe} of ${o.many ?? 1} protected`)}${o.safe < (o.many ?? 1) ? `<b>${o.safe}</b>` : ""}</span>` : o.fav ? `<span class="fav">${icon("heart", "", "Not for sale")}</span>` : ""}${o.nights ? moon(o.nights < (o.many ?? 1) ? o.nights : 0) : ""}<b class="nm">${esc(short(kind))}</b>${o.price === false ? "" : `<span class="pr">${money(d.cash * (o.nights && o.nights === (o.many ?? 1) ? NIGHT.pays : 1))}</span>`}${o.extra ?? ""}</div>`;
}
/** the stash, one entry a kind: only the picture is grouped, each thing keeps its own number */
export function group(bank: readonly Rec[]): Map<number, Rec[]> { const m = new Map<number, Rec[]>(); for (const r of bank) { const l = m.get(r.kind); if (l) l.push(r); else m.set(r.kind, [r]); } return m; }

// ------------------------------------------------------------------------------------------------- MY STUFF
export const isTrick = (kind: number) => LOOT[kind].shop === "dirty_tricks";
/** what gear does, in two or three words, for its card */
const BRIEF: Record<string, string> = { backpack: "+2 pockets", sack: "+4 pockets", belt: "Quicker with big loot", shoes: "Sprint for longer", springs: "Jump higher", pads: "Better belly slide", skates: "Quick on roads", sling: "Hauling tires you less" };
export interface Worn { id: string; name: string; slot: string }
export const wornOf = (s: Stand): Worn[] => [...GEAR.filter((_, i) => s.gear & (1 << i)).map((g) => ({ id: g.id, name: g.name, slot: g.slot as string })), ...(s.sling ? [{ id: "sling", name: "PADDED SLING", slot: "sling" }] : [])];
/** (RB37) theirs, but not on: it waits in the bag drawer and costs nothing to put back on */
export const spareOf = (s: Stand): Worn[] => { const own = (s.owned ?? s.gear) & ~s.gear; return [...GEAR.filter((_, i) => own & (1 << i)).map((g) => ({ id: g.id, name: g.name, slot: g.slot as string })), ...(own & SLING ? [{ id: "sling", name: "PADDED SLING", slot: "sling" }] : [])]; };
/** the first thing worth looking at */
export function firstSel(s: Stand): Sel | null {
  if (s.held) return { from: "held", id: s.held }; if (s.cart?.kinds.length) return { from: "cart", id: s.cart.kinds[0] }; if (s.pockets.length) return { from: "pocket", id: s.pockets[0] };
  if (s.bank.length) return { from: "bank", id: [...group(s.bank).keys()].sort((a, b) => LOOT[b].cash - LOOT[a].cash)[0] }; const w = wornOf(s)[0]; return w ? { from: "gear", id: w.id } : null;
}
/** is it still there to be looked at? */
export const still = (s: Stand, x: Sel): boolean => x.from === "gear" ? [...wornOf(s), ...spareOf(s)].some((w) => w.id === x.id) : x.from === "bank" ? s.bank.some((r) => r.kind === x.id) : x.from === "held" ? s.held === x.id : x.from === "cart" ? !!s.cart?.kinds.includes(x.id as number) : s.pockets.includes(x.id as number);

export const SORTS: [string, string][] = [["cash", "Dearest first"], ["rarity", "Rarest first"], ["need", "Useful first"], ["type", "How it's carried"], ["new", "Newest first"]];
export function sorted(m: Map<number, Rec[]>, sort: string, list: readonly Need[]): number[] {
  const newest = (k: number) => Math.max(...m.get(k)!.map((r) => r.id)), size: Record<string, number> = { pocket: 0, hands: 1, heave: 2, drag: 3 };
  return [...m.keys()].sort((p, q) => { const x = LOOT[p], y = LOOT[q]; return (sort === "rarity" ? y.rarity - x.rarity : sort === "need" ? wanted(q, list).length - wanted(p, list).length : sort === "type" ? size[x.carry] - size[y.carry] : sort === "new" ? newest(q) - newest(p) : 0) || y.cash - x.cash || x.name.localeCompare(y.name); });
}
/** (RB35.1) said again every second while you watch, without the page being made again (box.ts) */
export const bankingText = (secs = 0): string => (secs > 0 ? `Banked in ${Math.ceil(secs)} s. You needn't wait.` : `${MATCH.bank} seconds on your side of the fence, with or without you.`);
const value = (kinds: readonly number[]) => kinds.reduce((n, k) => n + LOOT[k].cash, 0);

export function stuffPage(s: Stand, sel: Sel | null, sort: string): string {
  const list = needs(s), loot = s.pockets.filter((k) => !isTrick(k)), at = (f: From, id: number | string) => sel?.from === f && sel.id === id, want = (k: number) => starry(k, list);
  const nothing = !s.pockets.length && !s.held && !s.cart?.kinds.length && !s.bank.length, worn = wornOf(s), risk = s.onMe ?? value([...loot, ...(s.held && !isTrick(s.held) ? [s.held] : []), ...(s.cart?.kinds ?? [])]), n = Math.max(s.cap, s.pockets.length);
  const pockets = `<section class="pk">${head("Pockets", "backpack", `<em>${s.pockets.length} / ${s.cap}</em>`)}
    <div class="slots n${n}">${Array.from({ length: n }, (_, i) => { const k = s.pockets[i]; return k ? thing(k, { op: `see:pocket:${k}`, on: at("pocket", k), star: want(k), price: false, key: i + 1, nights: (s.nights ?? 0) & (1 << i) ? 1 : 0 }) : `<div class="bin empty" aria-label="Empty pocket"><kbd>${i + 1}</kbd></div>`; }).join("")}</div></section>`;
  const row = (k: number, f: From, says: string) => `<div class="big-one ${at(f, k) ? "focus" : ""}" style="--rare:${RARITY[LOOT[k].rarity].css}" data-do="see:${f}:${k}" data-kind="${k}" tabindex="0" role="button" aria-label="${esc(LOOT[k].name)}">${lootPic(k)}<div><small>${says}</small><b>${esc(short(k))}</b></div>${f === "held" && s.heldNight ? moon() : ""}${want(k) ? star() : ""}</div>`;
  const heavy = s.held || s.cart?.kinds.length ? `<section class="hv">${s.held ? row(s.held, "held", LOOT[s.held].carry === "drag" ? "Dragging" : LOOT[s.held].carry === "heave" ? "In both hands" : "In your hand") : ""}${(s.cart?.kinds ?? []).map((k) => row(k, "cart", nice(s.cart!.name))).join("")}</section>` : "";
  // (RB37) EQUIPMENT: one place each for a bag or belt, for your feet, and over your shoulder; under them, what is yours and not on
  const spare = spareOf(s), place = (slot: string, pic: string, none: string) => { const w = worn.find((x) => x.slot === slot); return w ? `<div class="gearcard ${at("gear", w.id) ? "focus" : ""}" data-do="see:gear:${w.id}" tabindex="0" role="button" aria-label="${nice(w.name)}, wearing it. ${tradeOffs(w.id).good}">${icon(w.id)}<b>${nice(w.name)}</b><small>${BRIEF[w.id] ?? ""}</small></div>` : `<div class="gearcard none">${icon(pic)}<b>${none}</b></div>`; };
  const gear = `<section class="eq"><h3 class="hd"><b>Equipment</b></h3><div class="worns">${place("carry", "backpack", "No bag")}${place("move", "shoes", "Own shoes")}${place("sling", "sling", "No sling")}</div>${spare.length ? `<div class="spares"><small>In your bag drawer</small>${spare.map((w) => `<div class="spare ${at("gear", w.id) ? "focus" : ""}" data-do="see:gear:${w.id}" tabindex="0" role="button" aria-label="${nice(w.name)}, yours, not on" title="${nice(w.name)}">${icon(w.id)}</div>`).join("")}</div>` : ""}</section>`;
  const line = risk ? `<p class="risk ${s.home ? "ok" : ""}">${icon(s.home ? "home" : "warn")}<span>${s.home ? `Banking ${money(risk)} of loot. <b data-banking>${bankingText(s.banking)}</b>${s.queue?.length ? ` <span class="queue">In this order: ${s.queue.slice(0, 8).map((k) => esc(short(k))).join(", ")}${s.queue.length > 8 ? ` and ${s.queue.length - 8} more` : ""}.</span>` : ""}` : `Carrying ${money(risk)} of loot. Lost if you're caught with it.`}</span></p>` : "";
  const m = group(s.bank), order = sorted(m, sort, list);
  const bank = `<section class="bk">${head("Banked", "crate", s.bank.length ? `<em>${s.bank.length}</em><span class="safe">${icon("lock")}Protected ${s.bank.filter((r) => r.safe).length}/${SAFE[s.level]} · <b title="What PENNY would pay for all of it">${money(paysFor(s.bank, s.level).total)}</b></span><select data-sort aria-label="Sort banked loot">${SORTS.map(([k, t]) => `<option value="${k}" ${k === sort ? "selected" : ""}>${t}</option>`).join("")}</select>` : "")}
    ${s.bank.length ? `<div class="bins">${order.map((k) => { const a = m.get(k)!; return thing(k, { op: `see:bank:${k}`, on: at("bank", k), many: a.length, star: want(k), fav: a.some((r) => r.favourite), safe: a.filter((r) => r.safe).length, nights: a.filter((r) => r.night).length, price: false }); }).join("")}</div>`
      : `<p class="bare">Nothing yet. Bring loot inside your fence, or throw it over: ${MATCH.bank} seconds and it's banked.</p>`}</section>`;
  const start = `<section class="start"><ol><li>${pict("shop")}<b>Find a shop.</b><span>Look for a coloured outline.</span></li><li>${pict("grab")}<b>Press <kbd>E</kbd> to take it.</b><span>Fill your pockets, then drag one big thing home.</span></li><li>${pict("castle")}<b>Bring it home.</b><span>${MATCH.bank} seconds inside your fence and it's banked.</span></li></ol></section>`;
  return `<div class="two stuff"><main><div class="onyou">${pockets}${gear}</div>${heavy}${line}${nothing ? start : bank}</main><aside class="inspect">${sel ? inspect(s, sel, list) : emptyCard(s)}</aside></div>`;
}
const emptyCard = (s: Stand) => `${photo("broke", "well, that's embarrassing.", "The bandit with both pockets turned out, and a moth", "", "small")}<h2>Nothing. Not a thing.</h2><p>Find a shop to get started.</p><div class="acts">${find(s, "shop", "go")}${link("tab:win", "How to win")}</div>`;

/** what a thing does, if it does anything a plank wouldn't. Only what the game really has in it */
const BLURB: Record<string, string> = { bowling_ball: "Hold CLICK to throw it. It hits like a bowling ball, because it is one.", rubber_duck: "In sudden death, whoever gets it home wins the match." };
function says(k: number): string {
  const d = LOOT[k], t = TRICKS.find((x) => x.loot === d.id); if (t) { const o = tradeOffs(t.id); return `${o.good}. ${o.how}`; }
  if (BLURB[d.id]) return BLURB[d.id];
  return d.carry === "pocket" ? "" : d.carry === "hands" ? "Hold CLICK to throw it at somebody. Right click if you change your mind." : d.carry === "heave" ? "" : "Drag it home. A trolley makes it easier. A padded sling saves your breath.";
}
const CARRYING: Record<string, string> = { pocket: "Fits in a pocket.", hands: "Takes one hand.", heave: "Takes both hands.", drag: "Has to be dragged." };
/** (RB33.1) one thing into the safe, one thing out: two buttons and a count, because three drills are three things and take three places */
function safeRow(s: Stand, mine: readonly Rec[]): string {
  const inn = mine.filter((r) => r.safe).length, room = SAFE[s.level] - s.bank.filter((r) => r.safe).length;
  return `<div class="saferow"><p>${icon("lock")}<b>Protected ${inn} / ${mine.length}</b><small>${s.home ? (room > 0 ? `${room} place${room === 1 ? "" : "s"} left` : "Safe is full") : "Change it at home"}</small></p><div>${btn("safe", "Protect one", "link", !s.home || room <= 0 || inn >= mine.length, "Put one in the safe: nobody can steal it at night")}${inn ? btn("unsafe", "Remove one", "link", !s.home, "Take one out of the safe") : ""}</div></div>`;
}
/** the right-hand side: one thing, big, and what it's worth to you */
export function inspect(s: Stand, sel: Sel, list: readonly Need[]): string {
  if (sel.from === "gear") {
    const id = String(sel.id), on = wornOf(s).find((x) => x.id === id), w = on ?? spareOf(s).find((x) => x.id === id), t = tradeOffs(id); if (!w) return emptyCard(s);
    // (what is on now in the same place, side by side with this one)
    const rival = on ? undefined : wornOf(s).find((x) => x.slot === w.slot), r = rival ? tradeOffs(rival.id) : null, no = wearNo(s.gear, s.pockets.length, id, !on);
    return `<div class="portrait gearshot">${icon(id)}</div><h2>${nice(w.name)}</h2><p class="kind">${on ? "Wearing it" : "Yours. Not on"}</p><div class="does"><p class="good">${icon("up")}${t.good}</p>${t.bad ? `<p class="bad">${icon("warn")}${t.bad}</p>` : ""}<p>${t.how}</p></div>
      ${r ? `<div class="versus"><small>You have on: ${nice(rival!.name)}</small><p class="good">${icon("up")}${r.good}</p>${r.bad ? `<p class="bad">${icon("warn")}${r.bad}</p>` : ""}</div>` : ""}
      ${no ? `<p class="helps no">${icon("warn")}<span>${no}</span></p>` : ""}<p class="quip">${on ? "Get nicked and what you're wearing goes to the evidence room." : "Safe at home until you put it on."}</p><div class="acts">${btn(on ? `unwear:${id}` : `wear:${id}`, `<span>${on ? "Unequip" : rival ? "Swap" : "Equip"}</span>`, "main", !!no)}${on && spareOf(s).some((x) => x.slot === w.slot) ? link(`see:gear:${spareOf(s).find((x) => x.slot === w.slot)!.id}`, "Compare") : ""}</div>`;
  }
  const k = Number(sel.id), d = LOOT[k], dark = sel.from === "bank" ? s.bank.filter((r) => r.kind === k && r.night).length : sel.from === "held" ? Number(!!s.heldNight) : s.pockets.some((p, i) => p === k && (s.nights ?? 0) & (1 << i)) ? 1 : 0, pay = paysFor([{ kind: k, night: dark > 0 }], s.level), use = wanted(k, list), slow = Math.round((1 - CARRY[d.carry].speed) * 100), mine = s.bank.filter((r) => r.kind === k), fav = mine.find((r) => r.favourite), trick = isTrick(k), talk = says(k), joke = quip(k);
  const big = bigPic(k, (url) => { for (const el of document.querySelectorAll<HTMLElement>(`.portrait [data-big="${k}"]`)) { el.style.backgroundImage = `url(${url})`; el.classList.add("sharp"); } });
  const row = (name: string, v: string, cls = "") => `<li class="${cls}"><span>${name}</span><b>${v}</b></li>`;
  return `<div class="portrait r${d.rarity}"><div class="bigpic ${big ? "sharp" : ""}" data-big="${k}" ${big ? `style="background-image:url(${big})"` : ""}>${big ? "" : lootPic(k)}</div>${trick ? "" : `<div class="ticket" title="What Penny pays you"><b>${money(pay.total)}</b></div>`}</div>
    <h2>${esc(short(k))}</h2><p class="kind r${d.rarity}">${trick ? "Dirty trick" : `${rarityIcon(d.rarity)}${nice(RARITY[d.rarity].name)}`}${sel.from === "bank" ? `<em>${mine.length > 1 ? `You have ${mine.length}` : ""}</em>${btn("star", icon(fav ? "heart" : "heartOff"), "heart", false, fav ? "Not for sale. Press to change your mind" : "Mark it not for sale: never picked with the rest")}` : ""}</p>${joke ? `<p class="quip">${joke}</p>` : ""}
    ${trick ? "" : `<ul class="facts">${dark ? row(`${icon("moon")}Night loot${dark < mine.length ? ` (${dark} of ${mine.length})` : ""}`, "", "cash") + row("Base value", money(d.cash)) + row("Night bonus", `+${money(pay.base - d.cash)}`, "cash") + row("Sell value", money(pay.total), "cash") : ""}${pay.total > pay.base ? row("Your fort's bonus", `+${money(pay.total - pay.base)}`, "cash") : ""}${MATERIALS.filter((m) => d.salvage[m]).map((m) => row(`${icon(m)}${MAT_LABEL[m]}`, String(d.salvage[m]), use.includes(m) ? "want" : "")).join("")}</ul>
    <p class="trans">${sel.from === "bank" ? "" : CARRYING[d.carry]}${slow > 0 && sel.from !== "bank" ? ` ${slow}% slower${CARRY[d.carry].noSprint ? ", no sprinting" : ""}.` : ""}</p>`}
    ${talk ? `<p class="talk">${talk}</p>` : ""}${use.length ? `<p class="helps">${icon("star")}<span>Needed for your next fort.</span></p>` : ""}
    ${sel.from === "bank" ? safeRow(s, mine) : ""}<div class="acts">${sel.from === "bank" ? (use.length ? find(s, "steve", "go") : find(s, "penny", "go")) : trick || s.home ? "" : find(s, "home", "go")}</div>`;
}

// ------------------------------------------------------------------------------------------------- MY FORT
/** the list, one line a requirement: what you have, what it wants, and exactly how much is still to find */
export const needRow = (n: Need): string => n.id === "thing" ? `<li class="${n.done ? "done" : "short"} thing" title="${n.hint}">${n.kind ? lootPic(n.kind) : icon("crate")}<b>${n.kind ? nice(LOOT[n.kind].name) : n.name}</b><span>${n.done ? "banked, whole" : n.hint}</span><em>${n.done ? icon("tick", "", "done") : n.carried ? "On you. Bank it" : "Find one"}</em></li>` : `<li class="${n.done ? "done" : "short"}">${icon(n.id === "cash" ? "cash" : n.id)}<b>${n.id === "cash" ? "Cash" : MAT_LABEL[n.id]}</b><span>${n.id === "cash" ? `${money(n.have)} / ${money(n.want)}` : `${n.have} / ${n.want}`}</span><em>${n.done ? icon("tick", "", "done") : `${n.id === "cash" ? money(n.left) : n.left} more`}</em></li>`;

/** what your fort does for you tonight */
const fitted = (s: Stand) => `<ul class="gives now"><li>${icon("lock")}Safe: ${s.bank.filter((r) => r.safe).length} of ${SAFE[s.level]} places used</li><li>${icon("warn")}Home security: ${snareCount(s.snares ?? 0)} of ${SNARE_ROOM[s.level]} fitted</li></ul>`;
/** (RB33.1, Blake: "an element of discovery") only the NEXT level has a price and a list. Later ones show what they look like and what they do; what they cost is for whoever remembers it from last time. */
export function fortPage(s: Stand, peek: number): string {
  const lv = s.level, top = lv >= FORT_MAX, show = peek || (top ? FORT_MAX : lv + 1), step = stepOf(show), list = needs(s), ready = readyFor(list), next = show === lv + 1;
  const strip = `<ol class="steps">${Array.from({ length: FORT_MAX }, (_, i) => { const L = i + 1, st = L < lv ? "past" : L === lv ? "here" : L === lv + 1 ? "next" : "later"; return `<li class="${st} ${L === show ? "on" : ""}" data-do="peek:${L}" tabindex="0" role="button" aria-label="Level ${L}, ${nice(stepOf(L).name)}${st === "here" ? ": your fort now" : ""}"><b>${L}</b><small>${st === "here" ? "You" : st === "next" ? "Next" : ""}</small></li>`; }).join("")}</ol>`;
  const left = `<main>${photo("fort" + show, FORT_LINE[show], `${nice(step.name)}, and what went wrong there`)}${strip}</main>`;
  const gives = `<ul class="gives">${step.gives.map((t) => `<li>${icon(show <= lv ? "tick" : "up")}${t.replace("WEALTH", "Filthy Rich").replace("WIN", "win").replace("EPIC and LEGENDARY", "epic and legendary")}</li>`).join("")}</ul>`, over = (t: string) => `<p class="over">${t}</p>`;
  let right: string;
  if (top && show === FORT_MAX) right = `${over(`Level ${FORT_MAX}. As high as it goes.`)}<h2>Maximum fort level</h2>${gives}<p class="then">Now finish getting Filthy Rich.</p>${richRows(s)}<div class="acts">${tracker("trackgoal", s.track.goal, "Track goal")}${s.bank.length ? find(s, "penny") : find(s, "shop")}</div>`;
  else if (!next) right = `${over(show === lv ? `Level ${lv}. This one's yours.` : show < lv ? `Level ${show}. Built over.` : `Level ${show}. Build level ${show - 1} first.`)}<h2>${nice(step.name)}</h2>${gives}${show > lv ? `<p class="secret">${icon("lock")}${show === lv + 2 ? "Plans available after your next upgrade." : "Dave hasn't worked out the price yet."}</p>` : show === lv ? fitted(s) : ""}<div class="acts">${top ? "" : link("peek:0", "What's next")}</div>`;
  else {
    const miss = list.filter((n) => !n.done), inStash = s.bank.map((r) => r.kind).filter((k) => !s.bank.find((r) => r.kind === k)?.favourite), k = miss.some(isMat) ? bestScrap(list, inStash) : -1, on = k < 0 ? bestScrap(list, [...s.pockets, ...(s.held ? [s.held] : []), ...(s.cart?.kinds ?? [])]) : -1, cash = list[0], kept = new Set(goodsFrom(lv, s.bank).flatMap((g) => (g.rec ? [g.rec.id] : []))), spare = s.bank.filter((r) => !kept.has(r.id)); // (RB37: what Dave wants whole is never offered to Penny)
    const tip = s.building || ready ? "" : k >= 0 ? `Scrap your ${title(k)}! That's ${words(gets(k, list))}.` : on >= 0 ? `It's in your pockets! Scrap the ${title(on)} for ${words(gets(on, list))}.` : !cash.done && spare.length ? `${kept.size ? "The rest of your" : "Your"} stash is worth ${money(paysFor(spare, lv).total)} at Penny's.` : "";
    right = `${over(`Level ${lv} ${icon("go")} ${lv + 1}`)}<h2>${nice(step.name)}</h2>${gives}<ul class="list">${list.map(needRow).join("")}</ul>
      ${s.building ? `<p class="ready">${icon("hammer")}Dave is building it now.</p>` : ready ? `<p class="ready">${icon("tick")}Upgrade ready! Dave will do the rest.</p>` : tip ? `<p class="tip">${tip}</p>` : ""}
      <div class="acts">${s.building ? "" : ready ? find(s, "dave", "go") + btn("trackfort", `<span>${s.track.fort ? "Tracking" : "Track upgrade"}</span>${s.track.fort ? icon("tick") : ""}`, `link ${s.track.fort ? "on" : ""}`) : tracker("trackfort", s.track.fort, "Track upgrade") + (k >= 0 ? find(s, "steve") : !cash.done && spare.length ? find(s, "penny") : find(s, "shop"))}</div>`;
  }
  return `<div class="two fortpg">${left}<aside><p class="dave"><b>Dodgy Dave</b> Building, mostly<span>Quote No. ${String(show * 7 + 100).padStart(5, "0")}</span></p>${right}</aside></div>`;
}
export const title = (k: number) => LOOT[k].name.replace(/\s*\(.*$/, "").toLowerCase().replace(/^the /, "").replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const gets = (k: number, list: readonly Need[]) => Object.fromEntries(wanted(k, list).map((m) => [m, Math.min(LOOT[k].salvage[m]!, list.find((n) => n.id === m)!.left)]));

// ------------------------------------------------------------------------------------------------- HOW TO WIN
/** the two halves of the win, apart: a full purse never hides an unfinished fort */
function richRows(s: Stand): string {
  const w = victory(s.cash, s.level), row = (ok: boolean, pic: string, name: string, have: string, bar: string) => `<div class="goalrow ${ok ? "done" : ""}">${pict(pic)}<p><b>${name}</b><span>${have}${ok ? icon("tick", "", "done") : ""}</span></p>${bar}</div>`;
  return `<div class="rich2">${row(w.cashOk, "banknote", "Cash", `${money(s.cash)} / ${money(WEALTH.cash)}`, `<div class="meter"><i style="clip-path:inset(0 ${(100 - Math.max(w.share > 0 ? 4 : 0, Math.min(100, w.share * 100))).toFixed(1)}% 0 0)"></i></div>`)}${row(w.levelOk, "castle", "Fort level", `${s.level} / ${WEALTH.level}`, `<div class="meter seg">${Array.from({ length: WEALTH.level }, (_, i) => `<span><i class="${i < s.level ? "on" : ""}"></i></span>`).join("")}</div>`)}</div>`;
}
const SOON: [string, string, string, string][] = [["Cardboard", "Empire", "Build a ridiculous rocket and escape Trashington.", "rocket"], ["Mayor of", "Trashington", "Build your campaign and win over the crowd.", "podium"], ["Ultimate", "Collector", "Find six unique treasures hidden across Trashington.", "chest"]];
export const worthNow = (s: Stand) => worthOf(s.cash, stashValue(s.bank), s.mats, GEAR.reduce((n, g, i) => n + ((s.owned ?? s.gear) & (1 << i) ? g.price : 0), 0), spentOn(s.level) + snareWorth(s.snares ?? 0));
export function winPage(s: Stand, more: boolean): string {
  const w = victory(s.cash, s.level), v = worthNow(s), line = (name: string, n: number, how: string) => `<li><b>${name}</b><small>${how}</small><span>${money(n)}</span></li>`;
  const goal = `<h2 class="under">Filthy Rich</h2><p class="goal">Reach fort level ${WEALTH.level} and hold ${money(WEALTH.cash)}.</p>${richRows(s)}<div class="acts">${tracker("trackgoal", s.track.goal, "Track goal")}${s.level < WEALTH.level ? link("tab:fort", "Next fort") : w.cashOk ? "" : s.bank.length ? find(s, "penny") : find(s, "shop")}</div>${link("ends", "How scoring works", "tiny")}`;
  const ends = `<h2 class="mid under">If time runs out</h2><p class="goal">${s.rounds ? `After round ${s.rounds}, the` : "The"} richest bandit wins.</p><ul class="tally">${line("Cash", v.cash, "all of it")}${line("Banked loot", v.stash, "its price")}${line("Materials", v.mats, "a bit each")}${line("Gear", v.gear, `${Math.round(MATCH.gear * 100)}% of its price`)}${line("Fort", v.fort, FORT.worth === 1 ? "what went into it" : `${FORT.worth} times what went into it`)}<li class="sum"><b>You, right now</b><small></small><span>${money(v.total)}</span></li></ul><p class="tip">Dead level? First to keep the Golden Duck home for ${MATCH.duck} seconds.</p>${btn("ends", `<i class="flip">${icon("go")}</i><span>Back</span>`, "link tiny")}`;
  const soon = `<section class="soon"><i class="stamp2" role="img" aria-label="Coming soon"></i>${SOON.map(([a, b, says, pic]) => `<button type="button" data-do="soon" class="path" aria-label="${a} ${b}, coming soon. ${says}">${pict(pic)}<b>${a}<br>${b}</b><span class="tip">${says}</span></button>`).join("")}</section>`;
  return `<div class="winpg"><section class="hero">${photo("fort" + WEALTH.level, FORT_LINE[WEALTH.level], `The bandit lying flat under an enormous bag of money outside the ${nice(stepOf(WEALTH.level).name)}`, `<i class="ringme"></i><span class="note">me, soon</span>`)}<div class="how">${more ? ends : goal}</div></section>${soon}</div>`;
}
