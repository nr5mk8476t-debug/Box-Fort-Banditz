// (RB30) THE HUD: built once, then only ever touched where something has CHANGED (every setter remembers what it last wrote), so a frame in which
// nothing happens to you costs the page nothing. It is told how things stand; it knows no rules. Layout and look: hud.css.
import { hauled, onWheels } from "../sim/haul.js"; import { GEAR_FX } from "../sim/gear.js";
import { NIGHT } from "../sim/economy.js";
import { moon } from "./folder.js";
import { icon, layIcons, matChip, MAT_LABEL, money, rarityIcon } from "./icons.js";
import { lootPic } from "../render/portraits.js";
import { LOOT, MATERIALS, CARRY } from "../sim/loot.js";
import { RARITY } from "../sim/rarity.js";
import { WEALTH, shownPrice } from "../sim/wealth.js";
import { PUNCH } from "../sim/tune.js";
import { GEAR, TRICKS } from "../sim/gear.js";
import type { Goal } from "./guide.js";
import type { Need } from "./track.js";
import "./hud.css";

export interface Rival { slot: number; name: string; colour: string; cash: number; level: number; me: boolean; away: boolean }
export interface HudState {
  who: Rival[]; cash: number; level: number; rounds: number; room: string;
  phase: string; round: number; left: number; night: boolean; clock: string;
  stars: number; jail: number; hits: number; /** (RB38.1) just got up: can't be floored again yet; (RB38.2) for this long (s) */ safe?: number; slow: number; noSprint: boolean; winded: boolean;
  hand: number; pockets: readonly number[]; /** (RB37) which of them were taken at night (bits; the hand is bit 8) */ nights?: number; cap: number; pushing: string;
  gear: number; sling: boolean; mats: Record<string, number>; stash: number; /** (RB33.1) loose things banking on their plot */ lying: number;
  goal: Goal | null; far: number | null; showGuide: boolean;
  /** (RB35.1) seconds on the page's own clock; at a merchant's counter, or working the bench: the materials matter now */
  now: number; dealing: boolean;
  /** (RB31) nobody has started the match yet; the SCORES key is down; what they are tracking (nothing: null) */
  lobby: boolean; scores: boolean; wish: Wish | null;
}
export interface WishRow { icon: string; name: string; have: string; done: boolean }
export interface Wish { icon: string; title: string; rows: WishRow[]; folded: boolean; ready: boolean }
export const wishRows = (list: readonly Need[]): WishRow[] => list.map((n) => ({ icon: n.id === "thing" ? "crate" : n.id, name: n.id === "cash" ? "Cash" : n.id === "thing" ? n.name! : MAT_LABEL[n.id], have: n.id === "cash" ? `${money(n.have)} / ${money(n.want)}` : n.id === "thing" ? (n.done ? "banked" : n.carried ? "on you" : "find one") : `${n.have} / ${n.want}`, done: n.done }));
const byId = (id: string) => document.getElementById(id)!;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const mmss = (s: number) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };

export class Hud {
  private last = new Map<string, string>(); private cashShown = -1; private goalId = ""; private levelShown = 0;
  /** (RB35.1) WHAT IS ON SCREEN IS WHAT MATTERS NOW. The longer word for a step goes once it has been read; the six materials come out when one changes, or at a counter (a tracked fort's list has its own) */
  static READ = 14; static MATS = 7; private read = new Map<string, number>(); private lastNow = 0; private matKey = ""; private matsTill = -1;
  /** how many times the page was really touched (a test watches this) */
  writes = 0;
  constructor() {
    layIcons();
    const slot = (n: number, id: string, wrap = "") => `<div class="slot-wrap" ${wrap ? `id="${wrap}"` : ""}><kbd>${n}</kbd><div id="${id}" class="slot"></div></div>`;
    byId("me-card").innerHTML = `<i class="tape"></i><div class="me-top"><span id="me-face">${FACE}</span><b id="me-name"></b><span id="me-level">${icon("fort")}<b></b></span></div>
      <div id="me-cash">${icon("cash")}<b>$0</b><em id="cash-pop"></em></div>
      <div id="rich"><div class="rich-bar"><i></i><u style="left:25%"></u><u style="left:50%"></u><u style="left:75%"></u></div><div class="rich-needs"><span id="need-cash"></span><span id="need-fort"></span></div></div>
      <div id="lead" class="hidden"><kbd>Z</kbd><span></span></div><div id="lp-code-row" class="hidden">Room <b id="lp-code"></b> <button id="btn-copy" class="btn btn-tiny">COPY LINK</button></div>`;
    byId("standings").innerHTML = `<i class="tape"></i><h3>${icon("trophy")}SCORES</h3><ul id="roster"></ul><small>Cash and fort level. What everyone is worth is counted up at the end.</small>`;
    byId("timebox").innerHTML = `<span id="time-icon"></span><div><small id="time-round"></small><b id="time-left"></b></div>`;
    byId("goal").innerHTML = `<i class="tape"></i><span id="goal-icon"></span><div><b id="goal-title"></b><span id="goal-line"></span><small id="goal-hint"></small></div><span id="goal-way"><svg class="ic" id="goal-arrow" viewBox="0 0 64 64" aria-hidden="true"><use href="#ic-arrow"/></svg><small id="goal-far"></small></span>`;
    byId("pockets").innerHTML = `<div class="slot-wrap hand-wrap"><div id="slot-hand" class="slot hand"></div></div>` + [0, 1, 2, 3].map((i) => slot(i + 1, "slot-" + i)).join("") + [4, 5, 6, 7].map((i) => slot(i + 1, "slot-" + i, "wrap-" + i)).join("");
    byId("ko-meter").innerHTML = `<div class="ko-row">${icon("fist")}<span id="ko-pips"></span><b id="ko-count"></b></div><div class="fuse"><i id="ko-time"></i></div>`;
  }
  private put(id: string, key: string, value: string, fn: (el: HTMLElement) => void) { const k = id + key; if (this.last.get(k) === value) return false; this.last.set(k, value); this.writes++; fn(byId(id)); return true; }
  private html(id: string, h: string) { return this.put(id, "#", h, (el) => { el.innerHTML = h; }); }
  private text(id: string, t: string) { return this.put(id, "'", t, (el) => { el.textContent = t; }); }
  private cls(id: string, c: string, on: boolean) { return this.put(id, "." + c, String(on), (el) => { el.classList.toggle(c, on); }); }
  /** (for a new match, or a new page of the test) forget what was shown */
  reset() { this.last.clear(); this.read.clear(); this.matKey = ""; this.matsTill = -1; this.lastNow = 0; this.cashShown = -1; this.goalId = ""; this.levelShown = 0; }

  draw(s: HudState) {
    const past = Math.max(0, Math.min(1, s.now - this.lastNow)); this.lastNow = s.now;
    const me = s.who.find((w) => w.me);
    // ---- top left: you, your cash, your fort, how near you are to winning; the others under it
    this.text("me-name", me?.name ?? ""); this.put("me-card", "--me", me?.colour ?? "#fff", (el) => el.style.setProperty("--me", me?.colour ?? "#fff"));
    this.put("me-level", "lv", String(s.level), (el) => { el.querySelector("b")!.textContent = String(s.level); el.setAttribute("aria-label", "Fort level " + s.level); if (this.levelShown && s.level > this.levelShown) bump(el); this.levelShown = s.level; });
    if (s.cash !== this.cashShown) {
      const d = s.cash - this.cashShown, el = byId("me-cash"), first = this.cashShown < 0; this.cashShown = s.cash; this.writes++;
      el.querySelector("b")!.textContent = money(s.cash);
      if (!first && d) { bump(el); const p = byId("cash-pop"); p.textContent = (d > 0 ? "+" : "−") + money(Math.abs(d)); p.className = ""; void p.offsetWidth; p.className = d > 0 ? "up" : "down"; }
    }
    const cashOk = s.cash >= WEALTH.cash, levelOk = s.level >= WEALTH.level;
    this.cls("rich", "hidden", !s.rounds);
    if (s.rounds) {
      this.put("rich", "bar", String(Math.floor(Math.min(1, s.cash / WEALTH.cash) * 200)), (el) => { (el.querySelector(".rich-bar i") as HTMLElement).style.width = Math.min(100, (100 * s.cash) / WEALTH.cash) + "%"; });
      this.html("need-cash", `${icon(cashOk ? "tick" : "moneybag")}${money(WEALTH.cash)}`); this.cls("need-cash", "ok", cashOk);
      this.html("need-fort", `${levelOk ? icon("tick") : "+ "}fort ${WEALTH.level} to win`); this.cls("need-fort", "ok", levelOk);
      this.cls("rich", "close", s.cash >= WEALTH.cash * 0.75);
    }
    this.html("roster", s.who.map((w) => `<li class="${w.away ? "away" : ""}${w.me ? " me" : ""}"><span class="dot" style="background:${w.colour}"></span><span class="who">${esc(w.name)}${w.me ? ' <span class="tag">YOU</span>' : ""}${w.away ? " (away)" : ""}</span><span class="lv">${icon("fort")}${w.level}</span><span class="cash">${money(w.cash)}</span></li>`).join(""));
    this.cls("standings", "hidden", !s.scores);
    // (one quiet line instead of a table: who is in front, and the key that shows everybody)
    const top = s.who[0], alone = s.who.length < 2; this.cls("lead", "hidden", alone || s.lobby);
    if (!alone) this.put("lead", "who", top.me ? (top.cash > s.who[1].cash ? "me" : "-") : `${top.slot} ${top.cash}`, (el) => { el.querySelector("span")!.textContent = top.cash === s.who[1].cash ? "Nobody is in front" : top.me ? "You have the most cash" : `${top.name}: ${money(top.cash)}`; });
    this.cls("lp-code-row", "hidden", !s.room || !s.lobby); this.text("lp-code", s.room);
    // ---- top middle: the round and the clock
    this.text("clock", s.clock); this.cls("clock", "hidden", !s.clock);
    this.cls("timebox", "hidden", !s.clock);
    if (s.clock) {
      const kind = s.phase === "day" ? "sun" : s.phase === "night" ? "moon" : s.phase === "prep" ? "prep" : s.phase === "sudden" ? "duck" : s.phase === "over" ? "trophy" : "clock";
      this.html("time-icon", icon(kind)); this.text("time-round", s.phase === "over" ? "MATCH OVER" : s.phase === "sudden" ? "SUDDEN DEATH" : s.phase === "ready" ? "GET READY" : (s.rounds ? `ROUND ${s.round} OF ${s.rounds}` : `DAY ${s.round}`) + (s.phase === "prep" ? " · SELL UP" : s.phase === "night" ? " · NIGHT" : ""));
      this.text("time-left", s.phase === "over" ? "" : s.left > 5999 ? "—" : mmss(s.left)); this.cls("timebox", "night", s.night); this.cls("timebox", "final", (s.phase === "night" || s.phase === "sudden") && s.left <= 30);
    }
    // ---- top right: the one thing to do next
    const g = s.showGuide ? s.goal : null; this.cls("goal", "hidden", !g);
    if (g) {
      const changed = g.id !== this.goalId; this.goalId = g.id;
      this.html("goal-icon", icon(g.icon)); this.text("goal-title", g.title); this.text("goal-line", g.line); const seen = g.hint ? (this.read.get(g.id) ?? 0) + past : 0; if (g.hint) this.read.set(g.id, seen); this.text("goal-hint", g.hint ?? ""); this.cls("goal-hint", "hidden", !g.hint || seen > Hud.READ); this.cls("goal", "urgent", !!g.urgent);
      this.cls("goal-way", "hidden", s.far === null); if (s.far !== null) this.text("goal-far", Math.round(s.far) + " m");
      if (changed) bump(byId("goal"));
    }
    // ---- under it: what they are tracking, small, and rolled up if they like
    const w = s.showGuide ? s.wish : null; this.cls("wish", "hidden", !w);
    if (w) { this.html("wish", `<h4>${icon("star")}<b>${esc(w.title)}</b><kbd>J</kbd></h4>${w.ready ? `<p>${icon("tick")}UPGRADE READY!</p>` : w.folded ? `<p>${w.rows.filter((r) => r.done).length} of ${w.rows.length} done</p>` : `<ul>${w.rows.map((r) => `<li class="${r.done ? "ok" : ""}">${icon(r.icon)}<span>${r.name}</span><b>${r.done ? icon("tick", "", "done") : r.have}</b></li>`).join("")}</ul>`}`); this.cls("wish", "ready", w.ready); }
    // ---- bottom left: what is wrong with you
    this.html("status", [s.stars ? `<span class="st wanted" title="Wanted">${icon("star").repeat(s.stars)}${icon("starOff").repeat(3 - s.stars)}</span>` : "", s.jail > 0 ? `<span class="st jailed">${icon("cuffs")}${mmss(s.jail)}</span>` : "", s.safe ? `<span class="st safe" title="Coming round: nobody can floor you yet. Swing at anybody and it ends">${icon("dizzy")}${(Math.ceil(s.safe * 10) / 10).toFixed(1)}</span>` : "", s.slow > 0 ? `<span class="st heavy">${icon("slow")}${s.slow}% SLOWER${s.noSprint ? " · NO SPRINT" : ""}</span>` : "", s.pushing ? `<span class="st">${icon("trolley")}${s.pushing}</span>` : ""].join(""));
    this.cls("ko-meter", "hidden", !s.hits); if (s.hits) { this.html("ko-pips", Array.from({ length: PUNCH.count }, (_, i) => `<i class="${i < s.hits ? "hit" : ""}"></i>`).join("")); this.text("ko-count", s.hits >= PUNCH.count - 1 ? "LAST CHANCE" : `HIT ${s.hits} OF ${PUNCH.count}`); this.cls("ko-meter", "danger", s.hits >= PUNCH.count - 1); }
    // ---- bottom middle: your hands and your pockets
    this.loot("slot-hand", s.hand, true, ((s.nights ?? 0) >> 8) & 1);
    for (let i = 0; i < 8; i++) this.loot("slot-" + i, s.pockets[i] ?? 0, false, ((s.nights ?? 0) >> i) & 1);
    for (let i = 4; i < 8; i++) this.cls("wrap-" + i, "hidden", s.cap <= i);
    // ---- bottom right: what you wear, and what is in your fort
    const worn = GEAR.filter((_, i) => s.gear & (1 << i));
    this.html("kit-gear", worn.map((w) => `<span class="worn" title="${w.name}">${icon(w.id)}</span>`).join("") + (s.sling ? `<span class="worn" title="PADDED SLING">${icon("sling")}</span>` : ""));
    this.html("kit-mats", MATERIALS.map((m) => matChip(m, s.mats[m] ?? 0, s.mats[m] ? "" : "none")).join(""));
    { const key = MATERIALS.map((m) => s.mats[m] ?? 0).join(); if (key !== this.matKey) { if (this.matKey) this.matsTill = s.now + Hud.MATS; this.matKey = key; } this.cls("kit-mats", "away", !(s.dealing || s.now < this.matsTill)); }
    this.cls("stash", "away", !s.stash && !s.lying);
    this.html("stash", `<kbd>TAB</kbd>${icon("fort")}<b>${s.stash}</b> in your stash${s.lying ? ` &middot; <b>${s.lying}</b> banking` : ""}`);
  }
  private loot(id: string, kind: number, hand: boolean, night = 0) {
    const k = kind ? LOOT[kind] : null, trick = k ? TRICKS.find((t) => t.loot === k.id) : undefined;
    this.put(id, "k", kind + (night ? "n" : ""), (el) => {
      el.classList.toggle("filled", !!k); el.style.setProperty("--rare", k ? RARITY[k.rarity].css : "transparent"); el.setAttribute("aria-label", k ? k.name : "empty");
      el.innerHTML = k ? `${lootPic(kind)}${trick || !k.cash ? "" : `<span class="gem">${rarityIcon(k.rarity)}</span>`}${night ? moon() : ""}${hand ? `<span class="nm">${esc(k.name)}</span>` : ""}` : hand ? `${icon("hand", "ghost")}` : `${icon("pocket", "ghost")}`;
      if (k) bump(el);
    });
  }
  /** every frame, and cheap: which way the arrow points */
  turn(rad: number) { const d = Math.round((rad * 180) / Math.PI / 3) * 3; this.put("goal-arrow", "r", String(d), (el) => { el.style.transform = `rotate(${d}deg)`; }); }
}
/** a little jump, to say "this changed" */
export function bump(el: HTMLElement) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }

/** the bandit's face, in their colour */
const FACE = `<svg class="ic" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#1b1420" stroke-width="4.5" stroke-linejoin="round"><path fill="#f6d3a8" d="M10 34c0-20 44-20 44 0v14c0 14-44 14-44 0z"/><path fill="var(--me)" d="M8 26C8 4 56 4 56 26l3 5H5z"/><path fill="#1b1420" d="M8 32h48v12c-8 6-16 4-20-1h-8c-4 5-12 7-20 1z"/><circle fill="#fff" cx="22" cy="37" r="5" stroke="none"/><circle fill="#fff" cx="42" cy="37" r="5" stroke="none"/></g></svg>`;

/** what stops a thing being light work, in an icon and a few words */
export function carryWords(kind: number): { icon: string; words: string } {
  const c = CARRY[LOOT[kind].carry], wheels = hauled(kind) && onWheels(kind), pct = Math.round((1 - (wheels ? GEAR_FX.wheels : c.speed)) * 100);
  return LOOT[kind].carry === "pocket" ? { icon: "pocket", words: "Fits a pocket" } : LOOT[kind].carry === "hands" ? { icon: "hand", words: `One hand · ${pct}% slower` } : LOOT[kind].carry === "heave" ? { icon: "hands2", words: `Two hands · ${pct}% slower · no sprint` } : { icon: "drag", words: `${wheels ? "Wheel" : "Drag"} it · ${pct}% slower · no sprint` };
}
/** THE CARD for the thing you're looking at. `act`: what the key does (already drawn). `need`: materials it gives that your next fort wants. `more`: they've been looking a while: say the rest. */
export function lootCard(kind: number, act: string, need: Partial<Record<string, number>>, more: boolean, tracked = false, /** (RB37) it is night loot already; or it would be, taken now */ night: "" | "is" | "now" = "", /** (RB39.2) what happens if the staff see you take it: only in its own shop, and only while nobody has */ risk: { stars: number; how: string; after: boolean; later?: number } | null = null): string {
  const k = LOOT[kind], r = RARITY[k.rarity], c = carryWords(kind), wants = Object.keys(need);
  return `<div class="lootcard r${k.rarity}" style="--rare:${r.css}"><div class="lc-top">${lootPic(kind)}<div><div class="lc-name">${tracked && wants.length ? icon("star", "lc-star") : ""}${esc(k.name)}</div><div class="lc-rare">${rarityIcon(k.rarity)}${r.name}</div></div><div class="lc-cash">${icon("cash")}<b>${money(shownPrice(kind, night))}</b>${night ? moon() : ""}</div></div>`
    + `<div class="lc-row">${MATERIALS.filter((m) => k.salvage[m]).map((m) => matChip(m, "×" + k.salvage[m], need[m] ? "want" : "")).join("")}</div>`
    + (tracked && wants.length ? `<div class="lc-row lc-need">${icon("star")}NEEDED FOR YOUR FORT</div>` : "")
    + (night && more ? `<div class="lc-row lc-night">${icon("moon")}${night === "is" ? "Night loot" : "Night shift"}: ${money(k.cash)} + ${money(k.cash * (NIGHT.pays - 1))} night bonus</div>` : "")
    + (more ? `<div class="lc-row lc-carry">${icon(c.icon)}${c.words}</div>${wants.length && !tracked ? `<div class="lc-row lc-want">${icon("build")}Your next fort needs this</div>` : ""}` : k.carry === "heave" || k.carry === "drag" ? `<div class="lc-row lc-carry">${icon(c.icon)}${c.words}</div>` : "")
    + (risk ? `<div class="lc-row lc-risk">${icon("eye")}<span>IF SEEN: ${riskWords(risk)}</span></div>` : "")
    + `<div class="lc-act">${act}</div></div>`;
}
/** (RB39.2) in as few words as it takes. The stars are the ones the WANTED sign shows (never the gold star, which means "your fort needs this") */
export function riskWords(r: { stars: number; how: string; after: boolean; later?: number }): string {
  return r.how === "known" ? "they know about this one, and they'll have it back" : r.how === "warn" ? "a warning first, then the police" : r.how === "chase" ? (r.later ? `he comes after you, then <b class="no">${"★".repeat(r.later)}</b> if you get away` : "they come after you") : r.how === "bell" ? "a policeman comes to look" : `<b class="no">${"★".repeat(r.stars)}</b> ${r.how === "alarm" ? "alarm and the guard" : r.after ? "police, and a chase" : "on the police's list"}`;
}
