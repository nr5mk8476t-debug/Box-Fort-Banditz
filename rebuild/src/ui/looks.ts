// (RB31.4) THREE WAYS HOW TO WIN COULD LOOK, for Blake to choose between: ?look=a (a vintage printed manual), ?look=b (industrial cardboard), ?look=c (an urban street
// directory). CONCEPTS: only this page and the folder round it are drawn this way. Same layout, same facts, same buttons in all three; what differs is the print. Without
// ?look= nothing here is used. The brief: docs/rebuild/RB31.4-ui-brief.md. When he has picked, the other two go and this becomes the one style.
import { FORT, MATCH } from "../sim/tune.js";
import { stepOf, WEALTH } from "../sim/wealth.js";
import { fortPic } from "../render/portraits.js";
import { money } from "./icons.js";
import type { Worth } from "../sim/wealth.js";

export type Look = "" | "a" | "b" | "c";
export const LOOK: Look = ((typeof location === "undefined" ? "" : new URLSearchParams(location.search).get("look") ?? "").match(/^[abc]$/)?.[0] ?? "") as Look;

// ---- one hand drew all of these: a 1.7 line, square-on, no shine
const line = (d: string) => `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const LINE = {
  bag: line("M6.500 9.500h11l1 10.500h-13zM9 9.500V7.700a3 3 0 0 1 6 0v1.800M9 13.500h6"),
  fort: line("M4 20V8.500h3v2h3v-2h4v2h3v-2h3V20zM10 20v-4.500a2 2 0 0 1 4 0V20"),
  flag: line("M6.500 21V4M6.500 5h10.500l-2.500 3.500L17 12H6.500"),
  mark: line("M7.500 4h9v16l-4.500-3.800L7.500 20z"),
  tick: line("M5 12.800 9.800 17.500 19 7"),
  go: line("M5 12h13M13 7l5 5-5 5"),
};
export const NAV: Record<string, string> = { stuff: LINE.bag, fort: LINE.fort, win: LINE.flag };

/** the pictures for the paths to come: one set, one line, three tones (--p1 light, --p2 middle, --p3 the accent), one ground */
const plate = (inside: string) => `<svg class="plate" viewBox="0 0 200 104" aria-hidden="true"><g>${inside}</g></svg>`, G = "M12 92.500h176";
const ROCKET = plate(`<path class="g" d="${G}"/><path class="h" d="M118 20c22-10 44-8 60 4" stroke-dasharray="4 5"/><circle class="p1" cx="172" cy="22" r="8"/><path class="h" d="M168 20a3 3 0 0 0 4 3M174 25.500h.1"/>
  <path class="p2" d="M34 70h30v22H34zM30 92V80"/><path class="p1" d="M34 70l6-7h30l-6 7M64 70l6-7v22l-6 7"/><path class="h" d="M49 70v8"/>
  <path class="p2" d="M86 74 72 92h16zM118 74l14 18h-16z"/><path class="p1" d="M86 44h32v48H86z"/><path class="p3" d="M86 44c1-15 8-25 16-32 8 7 15 17 16 32z"/><circle class="p2" cx="102" cy="57" r="6.500"/><path class="h" d="M91 74h22M91 79h22M91 84h22M86 68h32"/>
  <path class="p1" d="m79 33 13 4-1.500 5-13-4z"/><path d="M142 92V40M154 92V40M142 48h12M142 57h12M142 66h12M142 75h12M142 84h12M142 44l-24 6"/><path class="h" d="M98 97.500h8"/>`);
const MAYOR = plate(`<path class="g" d="${G}"/><path class="p1" d="M26 24h38v50H26z" transform="rotate(-3 45 49)"/><g transform="rotate(-3 45 49)"><path class="p2" d="M35 56V43c0-13 20-13 20 0v13z"/><path class="ink" d="M34 41h22v6H34z"/><path class="h" d="M41 44h.1M49 44h.1M42 51.500q3 2 6 0M31 62h28M35 67h20"/></g><path class="h" d="M45 74v18"/>
  <path class="p2" d="M80 46h44l-5 46H85z"/><path class="p3" d="M75 38h54v8H75z"/><path class="p1" d="M91 56h22v20H91z"/><path class="h" d="M96 62h12M96 66h12M96 70h7"/><path d="M106 38c0-10 2-14 9-17"/><path class="p1" d="m113 17 7 3-3.500 7.500-7-3z"/>
  <path class="p1" d="M146 80h34v12h-34z"/><path class="p2" d="M151 68h30v12h-30z"/><path class="h" d="M163 80v5M167 68v4"/><path class="p3" d="M158 56c0-7 16-7 16 0v6h4v4h-24v-4h4z"/>`);
const COLLECT = plate(`<path class="g" d="${G}"/><path class="p2" d="M40 20h120v72H40z"/><path class="p1" d="M46 26h108v54H46z"/><path d="M46 53h108M82 26v54M118 26v54"/><path class="p3" d="M40 14h120v6H40zM40 84h120v8H40z"/>
  <path class="p3" d="M54 49c-3-6 3-9 6-7 0-7 9-8 11-3l3 1.500-3 2c4 3 2 7-1 7z"/><path class="h" d="M65.500 39.500h.1"/><path class="p2" d="M94 49h12l-1.500-3.500c5-4 4-9-1-12v-2.500h-7v2.500c-5 3-6 8-1 12z"/>
  <path class="h" stroke-dasharray="2.500 3" d="M127 35h18v14h-18zM55 62h18v14H55zM91 62h18v14H91zM127 62h18v14h-18z"/><path class="h" d="M134.500 40.500q1.500-2.500 3 0c0 1.500-1.500 1.500-1.500 3M62.500 67.500q1.500-2.500 3 0c0 1.500-1.500 1.500-1.500 3M98.500 67.500q1.500-2.500 3 0c0 1.500-1.500 1.500-1.500 3M134.500 67.500q1.500-2.500 3 0c0 1.500-1.500 1.500-1.500 3"/><path class="p1" d="m22 62 12-4 3 9-12 4z"/><path class="h" d="M35 60l5-5"/>`);
const NEXT: [string, string, string][] = [["Cardboard Empire", "Construct a rocket and escape Trashington.", ROCKET], ["Mayor of Trashington", "Win over the crowd. Mind the paperwork.", MAYOR], ["Ultimate Collector", "Six unique treasures. One cabinet.", COLLECT]];
/** the one line under the picture: where each print keeps its joke */
const CAPTION: Record<Look, [string, string]> = { "": ["", ""], a: ["Fig. 5", "Some tape required."], b: ["Contents", "May settle in transit."], c: ["E5", "No through road."] };

export function winLook(s: { cash: number; level: number; rounds: number; tracking: boolean }, scoring: boolean, v: Worth): string {
  const go = Math.max(0, WEALTH.cash - s.cash), up = Math.max(0, WEALTH.level - s.level), left = [go ? money(go) : "", up ? `${up} fort level${up > 1 ? "s" : ""}` : ""].filter(Boolean).join(" and "), link = (op: string, t: string) => `<button type="button" class="vl" data-do="${op}">${t}${LINE.go}</button>`, name = stepOf(WEALTH.level).name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  const row = (n: string, have: string, of: string, bar: string, ok: boolean) => `<div class="vr ${ok ? "ok" : ""}"><dt>${n}</dt><dd><b>${have}</b> / ${of}${ok ? LINE.tick : ""}</dd>${bar}</div>`;
  const cash = `<div class="vb" role="presentation"><i style="width:${Math.min(100, (100 * s.cash) / WEALTH.cash).toFixed(1)}%"></i></div>`, lv = `<div class="vb seg" role="presentation">${Array.from({ length: WEALTH.level }, (_, i) => `<i class="${i < s.level ? "on" : ""}"></i>`).join("")}</div>`;
  const tally = (n: string, x: number, how: string) => `<tr><th>${n}</th><td>${how}</td><td>${money(x)}</td></tr>`;
  const foot = scoring ? `<section class="vs"><div><h3>How scoring works</h3><p>If nobody is Filthy Rich ${s.rounds ? `by the end of round ${s.rounds}` : "at the end"}, whoever is worth the most wins.</p><p>Dead level at the top is settled by a rubber duck: first to keep it in their own fort for ${MATCH.duck} seconds.</p>${link("ends", "Back to the other paths")}</div><table>${tally("Cash", v.cash, "All of it")}${tally("Banked loot", v.stash, "Its price")}${tally("Materials", v.mats, "A little each")}${tally("Gear", v.gear, `${Math.round(MATCH.gear * 100)}% of its price`)}${tally("Fort", v.fort, FORT.worth === 1 ? "What went into it" : `${FORT.worth} times what went into it`)}<tr class="sum"><th>You, today</th><td></td><td>${money(v.total)}</td></tr></table></section>`
    : `<section class="vn">${NEXT.map(([n, t, p]) => `<article>${p}<div><h3>${n}</h3><p>${t}</p><small>Coming soon</small></div></article>`).join("")}</section>`;
  return `<div class="vp"><section class="vm"><figure>${fortPic(WEALTH.level)}<figcaption><b>${CAPTION[LOOK][0]}</b><span>${name}</span><em>${CAPTION[LOOK][1]}</em></figcaption></figure>
    <div class="vi"><p class="ve">Victory paths</p><h2>Filthy Rich</h2><p class="vt">Build a Level ${WEALTH.level} fort and hold ${money(WEALTH.cash)} in cash before your rivals do.</p><dl>${row("Cash", money(s.cash), money(WEALTH.cash), cash, !go)}${row("Fort level", String(s.level), String(WEALTH.level), lv, !up)}</dl><p class="vw">${left ? `${left} remaining` : "Nothing left to do. Congratulations, probably."}</p>
    <div class="vd"><button type="button" class="vk ${s.tracking ? "on" : ""}" data-do="trackgoal" aria-pressed="${s.tracking}">${s.tracking ? LINE.tick : LINE.mark}${s.tracking ? "Tracking" : "Track goal"}</button>${link("tab:fort", "View next fort")}${scoring ? "" : link("ends", "How scoring works")}</div></div></section>${foot}</div>`;
}
