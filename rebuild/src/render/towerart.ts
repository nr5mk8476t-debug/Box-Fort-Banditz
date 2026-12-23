// RB28: every painted thing on the TNN CLOCK TOWER EXCHANGE, on ONE sheet: the clock's dial, the merchants' oval signs, their
// cards, charts and permits, the council's noticeboard, the chalk on the ground, the bunting's badges. One picture, one material.
import * as THREE from "three";
import { CLOCK } from "../sim/clock.js";
export type Rect = [number, number, number, number];
const W = 2048, H = 1536, INK = "#211923", CREAM = "#f4e4bc", GOLD = "#d9a542", PALE = "#f2cb67", GREEN = "#103d32";
export interface TowerArt { texture: THREE.CanvasTexture; at: Record<string, Rect>; /** paint the dial again if the round's lengths have changed */ dial(): void }
export function towerArt(): TowerArt {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d")!, at: Record<string, Rect> = {};
  const FONT = 'Bungee, Impact, "Arial Black", sans-serif', HAND = '"Patrick Hand", "Comic Sans MS", "Trebuchet MS", sans-serif';
  const text = (s: string, x: number, y: number, size: number, col: string, wide = 9999, font = FONT, edge = 0) => { g.font = `${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; if (edge) { g.lineJoin = "round"; g.lineWidth = edge; g.strokeStyle = INK; g.strokeText(s, x, y, wide); } g.fillStyle = col; g.fillText(s, x, y, wide); };
  const box = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, oval = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, Math.PI * 2); g.fill(); };
  const poly = (p: number[], c: string) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const line = (p: number[], c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const spot = (name: string, x: number, y: number, w: number, h: number, draw: (cx: number, cy: number) => void) => { at[name] = [(x + 1) / W, (y + 1) / H, (x + w - 1) / W, (y + h - 1) / H]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); draw(x + w / 2, y + h / 2); g.restore(); };
  /** the three characters the city puts on everything instead of an eagle: a box, a crown, a bandit's mask */
  const badge = (what: "box" | "crown" | "mask", x: number, y: number, s: number, c = INK) => {
    if (what === "box") { poly([x - s, y - s * 0.55, x, y - s * 0.95, x + s, y - s * 0.55, x + s, y + s * 0.6, x, y + s, x - s, y + s * 0.6], c); line([x - s, y - s * 0.55, x, y - s * 0.15, x + s, y - s * 0.55], "#ffffff88", s * 0.12); line([x, y - s * 0.15, x, y + s], "#ffffff88", s * 0.12); }
    else if (what === "crown") poly([x - s, y + s * 0.6, x - s, y - s * 0.5, x - s * 0.45, y + s * 0.02, x, y - s * 0.75, x + s * 0.45, y + s * 0.02, x + s, y - s * 0.5, x + s, y + s * 0.6], c);
    else { oval(x, y, s * 1.1, s * 0.5, c); for (const e of [-1, 1]) oval(x + e * s * 0.45, y, s * 0.26, s * 0.18, "#ffffff"); }
  };

  // ---- THE DIAL. One turn of the big hand is one ROUND: the day, the night and the preparation are painted round the edge.
  let was = "";
  const dial = () => {
    const key = [CLOCK.day, CLOCK.night, CLOCK.prep].join(); if (key === was) return; was = key;
    spot("dial", 0, 0, 512, 512, (x, y) => {
      box(0, 0, 512, 512, CREAM); oval(x, y, 254, 254, INK); oval(x, y, 246, 246, "#f7ebc9"); oval(x + 18, y + 26, 200, 196, "#f1dfb2"); oval(x, y, 196, 196, "#f7ebc9");
      const all = CLOCK.day + CLOCK.night + CLOCK.prep || 1; let a = -Math.PI / 2;
      for (const [secs, c] of [[CLOCK.day, "#f0b73a"], [CLOCK.night, "#27407f"], [CLOCK.prep, "#5f9a76"]] as const) { if (!secs) continue; const b = a + (secs / all) * Math.PI * 2; g.beginPath(); g.arc(x, y, 236, a, b); g.arc(x, y, 208, b, a, true); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
        const m = (a + b) / 2, mx = x + Math.cos(m) * 222, my = y + Math.sin(m) * 222; if (c === "#f0b73a") { oval(mx, my, 9, 9, "#fff3c0"); } else if (c === "#27407f") { oval(mx, my, 9, 9, "#fff3c0"); oval(mx + 5, my - 3, 8, 8, c); } else oval(mx, my, 6, 6, "#e8ffd9"); a = b; }
      for (let k = 0; k < 60; k++) { const t = (k / 60) * Math.PI * 2, r0 = k % 5 ? 196 : 186; line([x + Math.cos(t) * r0, y + Math.sin(t) * r0, x + Math.cos(t) * 204, y + Math.sin(t) * 204], INK, k % 5 ? 3 : 8); }
      ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((n, k) => { const t = (k / 12) * Math.PI * 2 - Math.PI / 2; g.save(); g.translate(x + Math.cos(t) * 152, y + Math.sin(t) * 152); g.rotate(t + Math.PI / 2); g.font = '900 50px Georgia, "Times New Roman", serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeText(n, 0, 0); g.fillText(n, 0, 0); g.restore(); });
      badge("crown", x, y - 78, 20, "#b98a2f"); text("TRASHINGTON", x, y + 74, 20, "#6a4a2a", 150); text("MUNICIPAL TIME", x, y + 96, 13, "#6a4a2a", 150);
    });
    if (texture) texture.needsUpdate = true;
  };
  // ---- the merchants' signs: cream ovals with a gold rim, big black letters
  const sign = (word: string, i: number, tilt = 0) => spot(word, 512 + (i % 2) * 512, Math.floor(i / 2) * 192, 512, 192, (x, y) => { box(x - 256, y - 96, 512, 192, "#e9d3a0"); oval(x, y, 250, 92, "#fbeecb"); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, 236, 80, 0, 0, Math.PI * 2); g.stroke(); g.save(); g.translate(x, y + 6); g.rotate(tilt); text(word, 0, 0, 118, INK, 390); g.restore(); });
  sign("SELL", 0, -0.045); sign("SCRAP", 1); sign("BUILD", 2, 0.02); sign("GEAR", 3);
  const plate = (name: string, sub: string, i: number, c: string) => spot(name, 1536, i * 96, 512, 96, (x, y) => { box(x - 256, y - 48, 512, 96, INK); box(x - 250, y - 42, 500, 84, c); box(x - 242, y - 34, 484, 68, "#00000022"); text(name, x, y - 9, 44, "#fff3d6", 460, FONT, 7); text(sub, x, y + 26, 21, PALE, 460, FONT, 4); });
  plate("PENNY PINCHER", "TOP PRICES (FOR ME)", 0, "#5d2f78"); plate("SCRAPPY STEVE", "IF IT EXISTS, I'LL SHRED IT", 1, "#1a5688"); plate("DODGY DAVE", "BUILDER, PROBABLY", 2, "#9a2a1b"); plate("BIG BACKPACK BARRY", "CARRY MORE. REGRET NOTHING", 3, "#a85312");
  // ---- paper: cards, charts, plans, the council's board
  const paper = (name: string, x: number, y: number, w: number, h: number, c: string, draw: (cx: number, cy: number) => void) => spot(name, x, y, w, h, (cx, cy) => { box(x, y, w, h, INK); box(x + 4, y + 4, w - 8, h - 8, c); draw(cx, cy); });
  const note = (name: string, i: number, c: string, lines: [string, number, string?][]) => paper(name, (i % 8) * 256, 512 + Math.floor(i / 8) * 256, 256, 256, c, (x, y) => { const tall = lines.reduce((n, l) => n + l[1] * 1.12, 0); let yy = y - tall / 2; for (const [s, size, col] of lines) { text(s, x, yy + size * 0.56, size, col ?? INK, 232, size > 40 ? FONT : HAND); yy += size * 1.12; } });
  note("cardA", 0, "#fff3c4", [["TEDDY", 34], ["$4", 74, "#b3271b"], ["final offer", 32]]); note("cardB", 1, "#fff3c4", [["GOLD?", 40], ["DOUBT IT", 46, "#b3271b"]]); note("nochange", 2, "#f7c9d2", [["NO CHANGE", 42], ["NO REFUNDS", 40], ["NO EYE CONTACT", 32]]);
  note("newspaper", 3, "#e8e0cf", [["THE DAILY SCRAP", 26], ["DUCK STILL", 44], ["MISSING", 44], ["council 'baffled', has lunch", 21]]);
  note("yields", 4, "#dfeefb", [["WHAT IT MAKES", 30], ["sofa > wood", 27], ["telly > bits", 27], ["duck > SQUEAK", 27], ["Kevin > no", 27]]); note("danger", 5, "#ffd23a", [["DANGER", 50, "#b3271b"], ["KEEP FINGERS", 32], ["(you'll want them)", 25]]);
  paper("blueprint", 6 * 256, 512, 256, 256, "#2f62b0", (x, y) => { for (let k = -110; k <= 110; k += 22) { line([x + k, y - 120, x + k, y + 120], "#ffffff22", 1.5); line([x - 120, y + k, x + 120, y + k], "#ffffff22", 1.5); } line([x - 80, y + 60, x - 80, y - 10, x - 60, y - 10, x - 60, y - 30, x - 40, y - 30, x - 40, y - 10, x + 30, y - 14, x + 30, y - 40, x + 80, y - 34, x + 84, y + 60, x - 80, y + 60], "#ffffff", 5); line([x - 14, y + 60, x - 14, y + 20, x + 16, y + 20, x + 16, y + 60], "#ffffff", 5); text("FORT v7 (FINAL) (2)", x, y - 88, 22, "#ffffff", 220, HAND); text("not to scale. or code", x, y + 92, 20, "#ffffff", 220, HAND); });
  note("permit", 7, "#f3ead2", [["BUILDING PERMIT", 28], ["EXPIRED", 56, "#b3271b"], ["1987", 34]]);
  note("packlist", 8, "#ffe3b8", [["PACK LIST", 36], ["rope. snacks.", 28], ["spare backpack", 28], ["backpack for the", 28], ["spare backpack", 28]]); note("sale", 9, "#ff8a2a", [["SOLES!", 60, "#fff3d6"], ["they go under feet", 27, "#fff3d6"]]);
  note("council1", 10, "#eaf3d8", [["COUNCIL NOTICE", 28], ["The bins are now", 28], ["art. Do not", 28], ["empty the art.", 28]]); note("council2", 11, "#fbe3e3", [["LOST", 60, "#b3271b"], ["one golden duck", 28], ["answers to 'QUACK'", 25]]); note("council3", 12, "#dfe7fb", [["VOTE McMONEY", 32], ["He's Already", 32], ["Printed The Signs", 28]]);
  note("raccoons", 13, "#24408a", [["GO", 40, "#ffd02e"], ["RACCOONS!", 46, "#ffffff"], ["est. behind the bins", 23, "#ffd02e"]]);
  spot("emblem", 14 * 128 + 0, 768, 256, 256, (x, y) => { box(x - 128, y - 128, 256, 256, "#7a4a26"); for (const e of [-1, 1]) for (let k = 0; k < 7; k++) { const t = -0.9 + k * 0.33; g.save(); g.translate(x + e * Math.cos(t) * 88, y + Math.sin(t) * 88); g.rotate(e * (t + 0.6)); oval(0, 0, 26, 11, GOLD); g.restore(); } badge("box", x, y - 4, 40, PALE); badge("crown", x, y - 62, 24, PALE); });
  // ---- the bunting: red, white and blue, with a box, a crown and a mask instead of anybody's eagle
  (["#c8352b", "#f7f0e0", "#2b4fa8"] as const).forEach((c, i) => spot("flag" + i, i * 192, 1024, 192, 192, (x, y) => { box(x - 96, y - 96, 192, 192, c); box(x - 96, y - 96, 192, 22, i === 1 ? "#c8352b" : "#f7f0e0"); badge((["box", "crown", "mask"] as const)[i], x, y - 22, i === 2 ? 40 : 34, i === 1 ? "#2b4fa8" : "#f7f0e0"); }));
  // ---- chalk on the bricks (drawn on a tile of the bricks' own red, so it sits on them)
  const chalk = (name: string, x: number, draw: (cx: number, cy: number) => void) => spot(name, x, 1216, 320, 320, (cx, cy) => { box(x, 1216, 320, 320, "#a9543a"); g.globalAlpha = 0.85; draw(cx, cy); g.globalAlpha = 1; });
  chalk("hopscotch", 0, (x, y) => { [[0, 3], [0, 2], [-0.5, 1], [0.5, 1], [0, 0], [-0.5, -1], [0.5, -1], [0, -2]].forEach(([a, b], k) => { const s = 46, px = x + a * s, py = y + b * s * 0.95; g.strokeStyle = ["#f4e9d8", "#ffd6e6", "#cfe6ff"][k % 3]; g.lineWidth = 5; g.strokeRect(px - s / 2 + 2, py - s / 2 + 2, s - 4, s - 4); text(String(k + 1), px, py, 28, "#f4e9d8", 40, HAND); }); });
  chalk("chalkduck", 320, (x, y) => { const c = "#ffe9a6"; line([x - 90, y + 20, x - 60, y + 70, x + 40, y + 74, x + 90, y + 20, x + 40, y + 6, x + 30, y - 20], c, 7); g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.arc(x + 50, y - 50, 40, 0, Math.PI * 2); g.stroke(); line([x + 90, y - 54, x + 128, y - 44, x + 90, y - 34], "#ffb37a", 7); oval(x + 60, y - 58, 6, 6, c); text("WANTED", x - 20, y + 116, 40, "#f4e9d8", 260, HAND); });
  chalk("arrow", 640, (x, y) => { line([x - 100, y, x + 90, y - 6], "#f4e9d8", 12); line([x + 50, y - 44, x + 96, y - 6, x + 54, y + 38], "#f4e9d8", 12); text("crime", x - 10, y - 50, 52, "#cfe6ff", 260, HAND); text("(that way)", x, y + 70, 34, "#f4e9d8", 260, HAND); });
  // ---- the notice on the podium's front, and TNN's little plates
  spot("podium", 960, 1024, 512, 160, (x, y) => { box(x - 256, y - 80, 512, 160, INK); box(x - 248, y - 72, 496, 144, "#24408a"); text("PUBLIC SPEAKING", x, y - 20, 46, "#ffd02e", 460, FONT, 8); text("THE PUBLIC MAY LEAVE AT ANY TIME", x, y + 34, 23, "#ffffff", 460); });
  spot("staffonly", 1472, 1024, 256, 160, (x, y) => { box(x - 128, y - 80, 256, 160, GREEN); box(x - 120, y - 72, 240, 144, "#205a48"); text("STAFF ONLY", x, y - 14, 34, PALE, 220); text("AND KEVIN", x, y + 28, 24, CREAM, 220); });
  spot("tnnplate", 1728, 1024, 320, 160, (x, y) => { box(x - 160, y - 80, 320, 160, INK); box(x - 152, y - 72, 304, 144, "#1f3fb5"); text("TNN", x, y - 12, 84, "#ffd02e", 280, FONT, 12); text("IF IT'S NEWS, WE'RE LATE", x, y + 50, 19, "#ffffff", 290); });
  spot("cream", 1980, 1500, 32, 32, (x, y) => box(x - 16, y - 16, 32, 32, "#fff1c9"));
  let texture: THREE.CanvasTexture | null = null; dial();
  texture = new THREE.CanvasTexture(cv); texture.colorSpace = THREE.SRGBColorSpace; texture.flipY = false; texture.anisotropy = 8;
  return { texture, at, dial };
}
