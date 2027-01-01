// RB38.1: TNN'S ROUND-UP, as you see it: the host wrote it (sim/broadcast.ts), this draws it. One camera (yours) goes round each bandit's real fort; BUCK BOXLEY reads his line; a plate says who, what fort, and four numbers. The page is only
// touched when the picture changes, once a second for the countdown, and a dozen times a second for Buck's face. Layout and look: show.css.
import { partAt, type Broadcast, type Part } from "../sim/broadcast.js";
import type { ArenaLayout } from "../../../shared/src/arena.js";
import { LOOT } from "../sim/loot.js";
import { Buck } from "./buck.js"; import { settings } from "../settings.js";
import { icon, money } from "./icons.js";
import { lootPic } from "../render/portraits.js";
import "./show.css";

/** WHERE THE CAMERA GOES. Worked out once for each fort, from the map's own solid things: a short sweep in front of it, high enough to see over the fence, that never passes through anything and always has the fort in view. */
export interface Sweep { a0: number; a1: number; r: number; h: number }
export function sweepFor(arena: ArenaLayout, f: { x: number; z: number }, front: number, blocked: (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => boolean): Sweep {
  let best: Sweep = { a0: front - 0.3, a1: front + 0.3, r: 13, h: 9.5 }, top = -Infinity;
  const inside = (x: number, y: number, z: number) => arena.boxes.some((b) => y < b.y + b.h / 2 + 0.6 && y > b.y - b.h / 2 - 0.6 && Math.abs(x - b.x) < b.w / 2 + 0.9 && Math.abs(z - b.z) < b.d / 2 + 0.9);
  for (const mid of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) for (const r of [15.5, 13.5, 11.5]) for (const h of [7.2, 9]) {
    let bad = 0; const half = 0.36; for (let i = 0; i <= 8; i++) { const a = front + mid - half + (i / 8) * half * 2, x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r; if (inside(x, h, z)) bad += 3; if (blocked(x, h, z, f.x + Math.sin(a) * 8, 3, f.z + Math.cos(a) * 8)) bad += 1; }
    const score = -bad * 10 - Math.abs(mid) * 1.2 + r * 0.6 - (h > 8 ? 0.8 : 0); if (score > top) { top = score; best = { a0: front + mid - half, a1: front + mid + half, r, h }; }
  }
  return best;
}
/** the picture at `k` (0..1 of a bandit's time): in from a little higher, round, and to rest */
export function shot(s: Sweep, f: { x: number; z: number }, k: number, still: boolean, tall: number, aspect = 1.78): number[] { // (a phone held upright, or a narrow window, sees it from a little further back)
  // (RB43, Blake: "a slower partial orbit followed by a short, stable presentation angle": it eases round for the first two thirds and then holds still while you read)
  const go = Math.min(1, k / 0.66), e = still ? 1 : 1 - (1 - go) ** 2.4, a = s.a0 + (s.a1 - s.a0) * (still ? 0.72 : 0.1 + e * 0.62), drop = still ? 0 : (1 - e) * 1.1, far = 1 + Math.max(0, 1.5 - aspect) * 0.3;
  return [f.x + Math.sin(a) * s.r * far, s.h * far + drop, f.z + Math.cos(a) * s.r * far, f.x, tall, f.z, 56];
}

const WIRE = ["PIGEONS DENY INVOLVEMENT", "LOCAL DUCK STILL AT LARGE, STILL LARGE", "MAYOR: \"THE FORTS ARE A PHASE\"", "TRAFFIC: YES", "WEATHER: SOME", "SHOPKEEPERS ASKED TO COUNT THEIR FORKLIFTS", "CARDBOARD PRICES UP AGAIN", "MISSING: ONE CEMENT MIXER. SENTIMENTAL VALUE", "POLICE SEEK FOUR BOXES IN CONNECTION WITH EVERYTHING", "TNN: FIRST WITH THE NEWS, SECOND WITH THE FACTS"];
export const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const $ = (id: string) => document.getElementById(id)!;
export class Show {
  private key = ""; private secs = -1; on = false; private line = "";
  /** `buck`: the man himself. There is only one of him: he comes here from under the clock */
  constructor(private readonly root: HTMLElement, readonly buck: Buck, /** (RB43.2) how far he has got with this recording, and the snow that comes before him */ private readonly stage: (clip: string | undefined) => "sting" | "speech" | "off" = () => "off", private readonly snow: () => HTMLElement | null = () => null) {} private want: string | undefined; private look = ""; private partAt = 0;
  /** draw where the show is up to; says which part it is in, and whether it has only just begun. `mine`: what is only your business (what the bell cost you) */
  step(b: Broadcast, tick: number, now: number, colours: readonly string[], me: number, mine: string): { part: Part; fresh: boolean } {
    const p = partAt(b, tick), key = `${b.round}:${p.part}:${p.i}`; let fresh = false;
    if (!this.on) { this.on = true; this.key = ""; this.secs = -1; this.root.innerHTML = `<div class="bar up"><span class="bug"><b>TNN</b><em>Trashington News Network</em></span><span class="live"><i></i>LIVE</span><span class="when"><b>Round ${b.round} of ${b.rounds} is over</b><em id="sh-left"></em></span></div><div id="sh-main"></div><div class="reader"><div class="desk"></div><p id="sh-line"></p></div><div class="wire"><b>JUST IN</b><div><span>${this.wire(b.round)}</span></div></div>`; this.root.querySelector(".desk")!.append(this.buck.cv); this.root.classList.remove("hidden"); }
    if (key !== this.key) { this.key = key; fresh = true; const r = p.part === "report" ? b.reports[p.i] : null;
      $("sh-main").innerHTML = r ? this.plate(b, p.i, colours, me) : p.part === "open" ? `<div class="title"><small>Tonight on TNN</small><h2>The Round-Up</h2>${mine ? `<p class="mine">${icon("fort")}${esc(mine)}</p>` : ""}</div>` : this.closing(b, colours, me);
      this.line = r ? r.line : p.part === "open" ? b.open : b.close; /* (RB43.1.1) at the desk only when he has something recorded to say. The rest is written news, and nobody sits there with his mouth shut beside it */ const voiced = !!(r ? r.clip : p.part === "open" ? b.clip : undefined) && settings.tnnMode > 1; this.want = voiced ? (r ? r.clip : b.clip) : undefined; this.look = ""; this.partAt = now; if (!voiced) $("sh-line").textContent = this.line; $("sh-line").classList.remove("in"); void $("sh-line").offsetWidth; $("sh-line").classList.add("in"); }
    // (RB43.2) the set comes on with the jingle, he is in colour with his first word; and if for any reason he isn't coming, it is written news like the rest
    { const at = this.stage(this.want), look = !this.want ? "written" : at === "speech" ? "on" : at === "sting" ? "tuning" : this.look === "on" ? "on" : now - this.partAt > 3200 ? "written" : this.look || "wait"; if (look !== this.look) { this.look = look; const d = this.root.querySelector<HTMLElement>(".reader")!, s = this.snow(); if (s && look === "tuning") d.append(s); d.classList.toggle("written", look === "written"); d.classList.toggle("tuning", look === "tuning"); d.classList.toggle("calm", settings.stillHands || settings.reducedMotion); d.classList.toggle("waiting", look === "wait"); const l = $("sh-line"); l.textContent = look === "on" ? (settings.tnnSubtitles ? `"${this.line}"` : "") : look === "written" ? this.line : ""; l.classList.remove("in"); void l.offsetWidth; l.classList.add("in"); } }
    const left = Math.ceil(p.left); if (left !== this.secs) { this.secs = left; $("sh-left").textContent = `Morning in ${left}`; const n = document.getElementById("sh-count"); if (n) n.textContent = String(left); }
    this.buck.step(now); return { part: p, fresh };
  }
  hide() { if (!this.on) return; this.on = false; this.buck.stop(); this.root.classList.add("hidden"); this.root.innerHTML = ""; }
  private wire(round: number): string { const n = WIRE.length; return [0, 1, 2, 3, 4].map((i) => WIRE[(round * 5 + i) % n]).join("<i></i>"); }
  private plate(b: Broadcast, i: number, colours: readonly string[], me: number): string {
    const r = b.reports[i], tile = (what: string, v: string) => `<li><small>${what}</small><b>${v}</b></li>`;
    // (RB43: whose fort, which level, and two or three numbers, big enough to read from a sofa)
    const third: [string, string] | null = r.kos > 0 && r.extra[0] !== "Knock-outs" && r.kos >= 2 ? ["Knock-outs", String(r.kos)] : r.extra[1] !== "0" ? r.extra : r.kos ? ["Knock-outs", String(r.kos)] : null;
    return `<div class="plate" style="--who:${colours[r.slot % 4]}"><header><h2>${esc(r.name)}${r.slot === me ? "<em>you</em>" : ""}</h2></header><div class="fortline">${icon("fort")}<p><b>FORT LEVEL ${r.level}</b><small>${r.fort}</small></p>${r.up ? "<i>NEW!</i>" : ""}</div><ul>${tile("Made this round", (r.money < 0 ? "-" : "") + money(Math.abs(r.money)))}${tile("Things got home", String(r.banked))}${third ? tile(third[0], third[1]) : ""}</ul></div>` +
      (r.best >= 0 ? `<div class="find"><small>Best thing they got home</small>${lootPic(r.best)}<b>${LOOT[r.best].name}</b></div>` : "") + (r.slot === me ? `<div class="star-hint"><b>YOU'RE ON TV!</b> Run about. Jump. Belly slide.</div>` : "");
  }
  private closing(b: Broadcast, colours: readonly string[], me: number): string {
    const name = (s: number) => esc(b.reports.find((r) => r.slot === s)?.name ?? ""), last = b.round + 1 >= b.rounds;
    return `<div class="closing"><div class="next"><small>${last ? "The last round starts in" : `Round ${b.round + 1} starts in`}</small><b id="sh-count"></b>${b.reports.length > 1 ? `<p style="--who:${colours[b.lead % 4]}"><i></i>${b.lead === me ? "You are the one to beat" : `${name(b.lead)} is the one to beat`}</p>` : ""}</div>${b.awards.map((a) => `<div class="gong" style="--who:${colours[a.slot % 4]}">${icon(a.icon)}<div><small>${name(a.slot)}</small><b>${a.title}</b><p>${a.why}</p></div></div>`).join("")}</div>`;
  }
}
