// (RB30) THE RESULTS: who won, how, what everybody really did, and three big buttons. Every number is the host's own count (sim/tally.ts).
import type { Over } from "../sim/sim.js";
import { awards, newTally } from "../sim/tally.js";
import { LOOT } from "../sim/loot.js";
import { icon, money } from "./icons.js";
import { fortPic } from "../render/portraits.js";
import { lootPic } from "../render/portraits.js";
import { FORT_NAMES } from "../sim/forts.js";
import { WEALTH } from "../sim/wealth.js";
import "./results.css";
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const mins = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function resultsHtml(o: Over, me: number, colours: readonly string[], host: boolean): string {
  const name = (slot: number) => esc(o.scores.find((s) => s.slot === slot)?.name ?? "?"), draw = o.winner < 0, w = o.scores.find((s) => s.slot === o.winner), mine = o.winner === me, T = (slot: number) => o.tally[slot] ?? newTally();
  const title = draw ? "A DRAW. NOBODY'S HAPPY" : mine ? (o.how === "rich" ? "YOU ARE FILTHY RICH!" : "YOU WIN!") : `${name(o.winner)} ${o.how === "rich" ? "IS FILTHY RICH" : "WINS"}`;
  const how = draw ? "Level to the last dollar" : o.how === "rich" ? `Fort level ${WEALTH.level} and ${money(WEALTH.cash)} in cash` : o.how === "duck" ? "Sudden death: got THE GOLDEN DUCK home" : "Time ran out: the richest bandit wins";
  const list = awards(o.scores.map((s) => ({ slot: s.slot, tally: T(s.slot) }))), lv = w ? o.levels[w.slot] ?? 1 : 1, best = w ? T(w.slot).best : -1;
  // (why you lost, in one line: the gap that mattered)
  const my = o.scores.find((s) => s.slot === me), gap = !draw && !mine && my && w ? (o.how === "rich" ? `You had ${money(my.cash)} in cash and a level ${o.levels[me] ?? 1} fort.` : o.how === "time" ? `You were worth ${money(my.total)}: ${money(w.total - my.total)} short.` : "The duck chose somebody else.") : "";
  const col = (label: string, ic: string, f: (slot: number) => string) => ({ label, ic, f });
  const cols = [col("Cash", "cash", (s) => money(o.scores.find((x) => x.slot === s)!.cash)), col("Fort", "fort", (s) => "Lv " + (o.levels[s] ?? 1)), col("Earned", "sell", (s) => money(T(s).earned)), col("Sold", "bag", (s) => String(T(s).sold)), col("Banked", "home", (s) => String(T(s).banked)), col("Scrapped", "scrap", (s) => String(T(s).scrapped)), col("Legendary", "star", (s) => String(T(s).legends)), col("Knock-outs", "fist", (s) => String(T(s).kos)), col("Floored", "dizzy", (s) => String(T(s).downs)), col("Nicked", "cuffs", (s) => String(T(s).arrests))];
  return `<article><i class="tape ta"></i><header class="${mine ? "won" : ""}">${icon(draw ? "duck" : o.how === "rich" ? "moneybag" : o.how === "duck" ? "duck" : "trophy")}<div><h2>${title}</h2><p>${how} &nbsp;·&nbsp; ${icon("clock")} ${mins(o.secs)}</p></div></header>
    ${gap ? `<p class="gap">${gap}</p>` : ""}
    <div class="res"><section class="poster">${fortPic(lv)}<b>${w ? FORT_NAMES[lv] : "TRASHINGTON"}</b>${best >= 0 ? `<div class="bestof">${lootPic(best)}<span><small>DEAREST THING BANKED</small>${esc(LOOT[best].name)}<br>${money(LOOT[best].cash)}</span></div>` : ""}</section>
    <section class="tablewrap"><table><tr><th></th>${cols.map((c) => `<th title="${c.label}">${icon(c.ic)}<small>${c.label}</small></th>`).join("")}${o.how === "rich" ? "" : `<th>${icon("trophy")}<small>Worth</small></th>`}</tr>${o.scores.map((s) => `<tr class="${s.slot === o.winner ? "win" : ""}${s.slot === me ? " me" : ""}"><td><span class="dot" style="background:${colours[s.slot]}"></span>${esc(s.name)}</td>${cols.map((c) => `<td>${c.f(s.slot)}</td>`).join("")}${o.how === "rich" ? "" : `<td><b>${money(s.total)}</b></td>`}</tr>`).join("")}</table>
    ${o.how === "rich" ? "" : `<p class="fine">Worth = cash + stash + materials + part of your gear + your fort at one and a half times what went into it.</p>`}
    <div class="awards">${list.map((a, i) => `<div class="award a${i % 3}">${icon(a.icon)}<div><b>${a.title}</b><span><i class="dot" style="background:${colours[a.slot]}"></i>${name(a.slot)}</span><small>${a.why}</small></div></div>`).join("") || `<p class="fine">Nobody did anything worth an award. Remarkable.</p>`}</div></section></div>
    <footer>${host ? `<button id="btn-rematch" class="btn btn-go">REMATCH</button><button id="btn-lobby" class="btn">RETURN TO LOBBY</button>` : `<span class="waiting">${icon("prep")}Waiting for the host to start another...</span>`}<button id="btn-tomenu" class="btn btn-quiet">MAIN MENU</button></footer></article>`;
}
