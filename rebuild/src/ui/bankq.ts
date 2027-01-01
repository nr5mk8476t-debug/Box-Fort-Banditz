// (RB37) WHAT IS ON ITS WAY INTO YOUR STASH: a small card at the bottom left, one line a thing, each with its own count. Blake: "each individual item should retain its own banking timer...
// keep it visible in a compact form while they are banking... do not require me to stand inside my fort". The host keeps the counts (Sim.banking); this only shows them.
import { LOOT } from "../sim/loot.js";
import { RARITY } from "../sim/rarity.js";
import { SIM_HZ } from "../../../shared/src/constants.js";
import { lootPic } from "../render/portraits.js";
import { icon, money } from "./icons.js";
import { nice } from "./quips.js";
export interface Row { kind: number; n: number; ready: number }
/** things of one kind that go in within a second or so of each other share a line */
export function group(list: readonly [number, number, number][]): Row[] {
  const out: Row[] = []; for (const [, kind, ready] of list) { const same = out.find((r) => r.kind === kind && Math.abs(r.ready - ready) < SIM_HZ * 1.2); if (same) { same.n++; same.ready = Math.min(same.ready, ready); } else out.push({ kind, n: 1, ready }); }
  return out.sort((a, b) => a.ready - b.ready);
}
export const SHOWN = 3;
export class BankQueue {
  private done: { kind: number; n: number; until: number }[] = []; private text = ""; private bars: HTMLElement[] = [];
  constructor(private readonly el: HTMLElement) {}
  /** they are in: a tick beside each for a moment */
  banked(kinds: readonly number[], now: number) { for (const kind of kinds) { const d = this.done.find((x) => x.kind === kind && x.until > now + 900); if (d) d.n++; else this.done.push({ kind, n: 1, until: now + 1300 }); } }
  clear() { this.done.length = 0; this.trip = null; this.slip = null; }
  /** (RB41) THE RECEIPT. A delivery is everything that goes in before the queue is empty: when the last of it is in, one slip for the lot, stamped. It says what the things WOULD fetch: nothing has been sold, and it says that too */
  private trip: { n: number; big: number; worth: number; best: number; extra: string } | null = null; private slip: { html: string; until: number; keep?: boolean } | null = null; /** the slip has just been stamped (for the noise of it) */ onSlip: (rarity: number, worth: number) => void = () => {};
  delivered(kinds: readonly number[], worth: number, extra = "") { const t = (this.trip ??= { n: 0, big: 0, worth: 0, best: 0, extra: "" }); for (const k of kinds) { t.n++; if (LOOT[k].carry !== "pocket") t.big++; t.best = Math.max(t.best, LOOT[k].rarity); } t.worth += worth; t.extra ||= extra; }
  private stamp(now: number) { const t = this.trip!; this.trip = null; const say = t.best >= 4 ? "LEGENDARY DELIVERY." : t.extra || (t.worth >= 700 ? "THE NEIGHBOURS HAVE QUESTIONS." : t.worth >= 400 ? "THAT'S A GOOD HAUL." : t.big && t.best >= 3 ? "HOW DID THAT FIT THROUGH THE GATE?" : "");
    this.slip = { until: now + (say ? 5200 : 3600), html: `<div class="receipt"><b class="secured">SECURED</b><h4>${icon("fort")}Delivery</h4><p>${t.n} ${t.n === 1 ? "thing" : "things"} in your stash${t.big ? `, ${t.big === t.n ? (t.n === 1 ? "a big one" : "all big") : `${t.big} big`}` : ""}</p><p class="worth">would sell for <b>${money(t.worth)}</b></p>${say ? `<p class="say">${say}</p>` : ""}</div>` }; this.onSlip(t.best, t.worth); }
  /** (RB43) a shopkeeper has his thing back: the same slip, and a stamp you don't want */
  taken(kind: number, shop: string, now: number, n: number) { const SAY = ["NICE TRY.", "HE KEPT THE RECEIPT. YOU DIDN'T.", "NO REFUNDS. NO EXCHANGES. NO YOU.", "IT'S GONE OUT THE BACK.", "HE IS VERY PLEASED WITH HIMSELF."];
    this.slip = { keep: true, until: now + 4600, html: `<div class="receipt"><b class="secured taken">CONFISCATED</b><h4>${lootPic(kind)}${nice(shop)}</h4><p>took back the <b>${nice(LOOT[kind].name.replace(/ \(.*/, ""))}</b>.</p><p class="say">${SAY[n % SAY.length]}</p></div>` }; }
  /** `secs`: how long a thing takes; `paused`: nothing counts just now */
  draw(list: readonly [number, number, number][], tick: number, now: number, secs: number, shown: boolean, worth = 0) {
    if (this.trip && !list.length) this.stamp(now); if (this.slip && (this.slip.until < now || (list.length && !this.slip.keep))) this.slip = null; const all = list.length, big = list.filter((r) => LOOT[r[1]].carry !== "pocket").length;
    this.done = this.done.filter((d) => d.until > now); const rows = group(list), max = SHOWN, ticks = this.done.slice(0, max), live = rows.slice(0, max - ticks.length + (ticks.length === max ? 1 : 0)), more = rows.slice(live.length).reduce((n, r) => n + r.n, 0);
    const line = (kind: number, n: number, end: string, cls: string) => `<li class="${cls}" style="--rare:${RARITY[LOOT[kind].rarity].css}">${lootPic(kind)}<span>${nice(LOOT[kind].name.replace(/ \(.*/, ""))}${n > 1 ? ` <em>x${n}</em>` : ""}</span><b>${end}</b><i><u></u></i></li>`;
    const html = shown && this.slip?.keep ? this.slip.html : shown && (rows.length || ticks.length) ? `<h4>${icon("fort")}Banking</h4>${all > 1 ? `<p class="sum">${all - big ? `${all - big} small` : ""}${all - big && big ? ", " : ""}${big ? `${big} big` : ""} &middot; <b>${money(worth)}</b></p>` : ""}<ul>${ticks.map((d) => line(d.kind, d.n, icon("tick"), "in")).join("")}${live.map((r) => line(r.kind, r.n, `${Math.max(0, Math.ceil((r.ready - tick) / SIM_HZ))}s`, "")).join("")}</ul>${more ? `<small>and ${more} more. TAB shows them.</small>` : ""}` : shown && this.slip ? this.slip.html : "";
    if (html !== this.text) { this.text = html; this.el.innerHTML = html; this.el.classList.toggle("hidden", !html); this.bars = [...this.el.querySelectorAll<HTMLElement>("li:not(.in) u")]; }
    live.forEach((r, i) => { const b = this.bars[i]; if (b) b.style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - (r.ready - tick) / (secs * SIM_HZ))).toFixed(3)})`; });
  }
}
