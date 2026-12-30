// (RB39.5) THE ARREST SLIP: while you're in the cell, what you were nicked for, what they took, where it is and how long you've got. It is written from what the host says (`inv.nick`, `inv.jail`), so it is the same slip after you
// drop out and come back. The lock-picking screen, when it is open, covers it.
import { lootPic } from "../render/portraits.js"; import { icon } from "./icons.js";
export interface Nick { kinds: number[]; gear: number; why: string }
const FOR: Record<string, string> = { hit: "Hitting somebody who was only walking past", rob: "Robbing another bandit, in front of an officer", fork: "Driving off in a forklift", vandal: "Wilful damage to a bin", cop: "Assaulting an officer. He's fine. He's telling everyone", horn: "Deafening an officer of the law", break: "Escaping from this very cell" };
/** the charge, in words. `shopName`: a shop's name from its id */
export const charge = (why: string, shopName: (id: string) => string): string => why.startsWith("shop:") ? (why === "shop:police" ? "Stealing from the police. From the POLICE" : `Leaving ${shopName(why.slice(5)) || "a shop"} without paying`) : FOR[why] ?? "Looking like that in public";
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export function slip(n: Nick, secs: number, gear: string[], shopName: (id: string) => string, esc: (s: string) => string): string {
  const k = n.kinds.length;
  return `<h4>${icon("cuffs")}BUSTED</h4><p class="why">${esc(charge(n.why, shopName))}.</p>`
    + (k ? `<p>${icon("crate")}<b>${count(k, "item", "items")} confiscated</b></p><div class="took">${n.kinds.slice(0, 7).map((q) => lootPic(q)).join("")}${k > 7 ? `<em>+${k - 7}</em>` : ""}</div>` : "")
    + (gear.length ? `<p>${icon("pocket")}<b>${count(gear.length, "piece", "pieces")} of gear confiscated</b></p><p class="gear">${esc(gear.join(", "))}</p>` : "")
    + (k || gear.length ? `<p class="where">Property taken to POLICE EVIDENCE: the room past the bars. The guard thinks it's his now.</p>` : `<p class="where">You had nothing on you. They were very disappointed.</p>`)
    + `<p class="out">${icon("clock")}Release in <b>${Math.ceil(secs)}</b> ${Math.ceil(secs) === 1 ? "second" : "seconds"}</p>`;
}
export class Slip {
  private text = ""; constructor(private readonly el: HTMLElement) {}
  draw(html: string) { if (html === this.text) return; this.text = html; this.el.innerHTML = html; this.el.classList.toggle("hidden", !html); document.body.classList.toggle("nicked", !!html); }
}
