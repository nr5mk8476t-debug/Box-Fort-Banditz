// (RB37) WHAT IS ON ITS WAY INTO YOUR STASH: a small card at the bottom left, one line a thing, each with its own count. Blake: "each individual item should retain its own banking timer...
// keep it visible in a compact form while they are banking... do not require me to stand inside my fort". The host keeps the counts (Sim.banking); this only shows them.
import { LOOT } from "../sim/loot.js";
import { RARITY } from "../sim/rarity.js";
import { SIM_HZ } from "../../../shared/src/constants.js";
import { lootPic } from "../render/portraits.js";
import { icon } from "./icons.js";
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
  clear() { this.done.length = 0; }
  /** `secs`: how long a thing takes; `paused`: nothing counts just now */
  draw(list: readonly [number, number, number][], tick: number, now: number, secs: number, shown: boolean) {
    this.done = this.done.filter((d) => d.until > now); const rows = group(list), max = SHOWN, ticks = this.done.slice(0, max), live = rows.slice(0, max - ticks.length + (ticks.length === max ? 1 : 0)), more = rows.slice(live.length).reduce((n, r) => n + r.n, 0);
    const line = (kind: number, n: number, end: string, cls: string) => `<li class="${cls}" style="--rare:${RARITY[LOOT[kind].rarity].css}">${lootPic(kind)}<span>${nice(LOOT[kind].name.replace(/ \(.*/, ""))}${n > 1 ? ` <em>x${n}</em>` : ""}</span><b>${end}</b><i><u></u></i></li>`;
    const html = shown && (rows.length || ticks.length) ? `<h4>${icon("fort")}Banking</h4><ul>${ticks.map((d) => line(d.kind, d.n, icon("tick"), "in")).join("")}${live.map((r) => line(r.kind, r.n, `${Math.max(0, Math.ceil((r.ready - tick) / SIM_HZ))}s`, "")).join("")}</ul>${more ? `<small>and ${more} more. TAB shows them.</small>` : ""}` : "";
    if (html !== this.text) { this.text = html; this.el.innerHTML = html; this.el.classList.toggle("hidden", !html); this.bars = [...this.el.querySelectorAll<HTMLElement>("li:not(.in) u")]; }
    live.forEach((r, i) => { const b = this.bars[i]; if (b) b.style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - (r.ready - tick) / (secs * SIM_HZ))).toFixed(3)})`; });
  }
}
