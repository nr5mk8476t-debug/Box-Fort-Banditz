// (RB41) THE PROPERTY HATCH: what the police have had no room to put out, a line for each, and you click the one you want. The host gives you that one or says why not (`Sim.askHatch`); it never hands over something else.
import { lootPic } from "../render/portraits.js"; import { icon, money } from "./icons.js"; import { nice } from "./quips.js"; import { LOOT } from "../sim/loot.js"; import { hauled } from "../sim/haul.js"; import { autoPocket } from "../sim/loot.js"; import { RARITY } from "../sim/rarity.js";
export interface HatchState { list: readonly (readonly [number, number, number, number])[]; pockets: number; room: number; hands: boolean; pushing: boolean; gear: (bits: number) => string; worth: (kind: number, night: boolean) => number }
/** why you can't have this one just now ("" = you can). The same questions the host asks, in the same order (`Sim.hatch`, `canTake`) */
export function hatchNo(s: HatchState, kind: number): string { if (kind < 0) return ""; if (s.pushing) return "Let go of the trolley"; if (autoPocket(kind) && s.pockets < s.room) return ""; return s.hands ? (autoPocket(kind) ? "Pockets full" : "Your hands are full") : ""; }
const row = (s: HatchState, [n, kind, night, bits]: HatchState["list"][number], i: number): string => {
  const no = hatchNo(s, kind), get = no ? `<em>${no}</em>` : `<button type="button" class="buy" data-do="evidence:${n}">${i < 9 ? `<kbd>${i + 1}</kbd> ` : ""}Take it</button>`;
  if (kind < 0) return `<li class="hatchrow" style="--rare:#1f6fb5">${icon("backpack")}<div><b>A bag of gear</b><small>${s.gear(bits)}. Goes straight on. Nobody minds</small></div>${get}</li>`;
  const k = LOOT[kind], r = RARITY[k.rarity]; return `<li class="hatchrow" style="--rare:${r.css}">${lootPic(kind)}<div><b>${nice(k.name)}</b><small><i>${r.name}</i> &middot; ${hauled(kind) ? "you'll have to haul it" : autoPocket(kind) ? "pocket" : "both hands"} &middot; ${money(s.worth(kind, !!night))}${night ? " (taken at night)" : ""}</small></div>${get}</li>`; };
export function hatchHtml(s: HatchState): string {
  const minds = s.list.some((r) => r[1] >= 0);
  return `<i class="tape ta"></i><button type="button" class="shutit" data-do="close" aria-label="Close" title="Close (E or Esc)">${icon("cross")}</button><header class="hatch">${icon("lock")}<div><h2>Property hatch</h2><p>"Form 27B. No? Go on then."</p></div></header>`
    + (s.list.length ? `<ul class="hatchlist">${s.list.map((r, i) => row(s, r, i)).join("")}</ul><footer>${minds ? "The evidence guard minds if he sees you. It's his now." : "They let you have your gear back."}</footer>` : `<p class="secret">Nothing in the back. It's all out on the shelves and in the bays.</p>`);
}
