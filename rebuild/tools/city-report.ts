// TRASHINGTON 350, drawn and measured (RB6): run `npx tsx tools/city-report.ts` from rebuild/. Writes the map
// (docs/rebuild/city350/map.svg) and the walked distances and times (docs/rebuild/city350/README.md) from the plan in
// src/sim/city.ts. Paces are measured with the game's real movement code; routes go round the buildings.
import { writeFileSync, mkdirSync } from "node:fs";
import { buildCity, routes, CITY, type Plot } from "../src/sim/city.ts";
import { makeMoveState, stepMovement } from "../../shared/src/movement.ts";
import { CARRY } from "../src/sim/loot.ts";
import type { ArenaLayout } from "../../shared/src/arena.ts";

const OUT = "../docs/rebuild/city350";
mkdirSync(OUT, { recursive: true });
const plan = buildCity();

// ---- how fast you really cover ground over a long run (stamina runs out and comes back)
function pace(carryMul: number, heavy: boolean): number {
  const arena = { halfSize: 5000, boxes: [], spawns: [] } as unknown as ArenaLayout, s = makeMoveState(0, -4000, 0);
  s.carryMul = carryMul; s.carryHeavy = heavy;
  for (let t = 0; t < 60 * 90; t++) stepMovement(s, { seq: t + 1, mx: 0, mz: 1, yaw: 0, pitch: 0, sprint: true, jump: false, crouch: false, dodge: false }, arena);
  return (s.z + 4000) / 90;
}
const PACE = { empty: pace(1, false), hands: pace(CARRY.hands.speed, false), heave: pace(CARRY.heave.speed, true), drag: pace(CARRY.drag.speed, true) };

// ---- distances from each fort's gate
const dests = plan.plots.filter((p) => p.kind !== "filler");
const table = plan.forts.map((f) => routes(plan, f.gate, dests.map((d) => d.door)));
const stat = (p: Plot) => { const i = dests.indexOf(p), ds = table.map((r) => r[i]); return { near: Math.min(...ds), far: Math.max(...ds), all: ds }; };
const secs = (m: number, v: number) => Math.round(m / v);

// ---- the map
const S = 2.6, H = CITY.half, px = (x: number) => ((x + H) * S).toFixed(1), pz = (z: number) => ((H - z) * S).toFixed(1), W = H * 2 * S;
const TIER = { low: "#8fd08a", mid: "#ffd166", high: "#ff8a5c" } as const;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W + 70}" font-family="Trebuchet MS, sans-serif">\n<rect width="${W}" height="${W + 70}" fill="#fffaf0"/>\n<rect width="${W}" height="${W}" fill="#cfc9bd"/>\n`;
const r = (p: { x0: number; z0: number; x1: number; z1: number }, fill: string, extra = "") => `<rect x="${px(p.x0)}" y="${pz(p.z1)}" width="${((p.x1 - p.x0) * S).toFixed(1)}" height="${((p.z1 - p.z0) * S).toFixed(1)}" fill="${fill}" ${extra}/>\n`;
// roads: the avenues, the ring streets, the roundabout
svg += r({ x0: -3.5, z0: -H, x1: 3.5, z1: H }, "#5b5964") + r({ x0: -H, z0: -3.5, x1: H, z1: 3.5 }, "#5b5964");
for (const d of CITY.ring) for (const s of [1, -1]) svg += r({ x0: -d - 3, z0: s * d - 3, x1: d + 3, z1: s * d + 3 }, "#5b5964") + r({ x0: s * d - 3, z0: -d - 3, x1: s * d + 3, z1: d + 3 }, "#5b5964");
const circ = (rad: number, fill: string) => `<circle cx="${px(0)}" cy="${pz(0)}" r="${(rad * S).toFixed(1)}" fill="${fill}"/>\n`;
svg += circ(CITY.pavement, "#cfc9bd") + circ(CITY.roadOut, "#5b5964") + circ(CITY.kerb, "#8fc97a") + circ(CITY.plaza, "#e6dcc3");
for (const p of plan.plots) {
  const fill = p.kind === "landmark" ? "#b08be0" : p.kind === "shop" ? TIER[p.tier!] : "#a9a195";
  svg += r(p, fill, `stroke="#1b1420" stroke-width="${p.kind === "filler" ? 0.8 : 2}"`);
  if (p.kind !== "filler") {
    const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, words = p.name.split(/ (?=&)|(?<=,) | (?=[A-Z]{4,})/);
    words.forEach((w, i) => { svg += `<text x="${px(cx)}" y="${(Number(pz(cz)) + (i - (words.length - 1) / 2) * 11 + 3).toFixed(1)}" font-size="${p.kind === "landmark" ? 12 : 8.5}" font-weight="700" text-anchor="middle" fill="#1b1420">${w.replace(/&/g, "&amp;")}</text>\n`; });
    svg += `<circle cx="${px(p.door.x)}" cy="${pz(p.door.z)}" r="3" fill="#1b1420"/>\n`;
  }
}
const COL = ["#ff5a3c", "#2fb6ff", "#ffd23c", "#9b5cff"];
for (const f of plan.forts) svg += `<circle cx="${px(f.x)}" cy="${pz(f.z)}" r="${(f.r * S).toFixed(1)}" fill="${COL[f.slot]}" stroke="#1b1420" stroke-width="2"/>\n<text x="${px(f.x)}" y="${(Number(pz(f.z)) + 4).toFixed(1)}" font-size="10" font-weight="700" text-anchor="middle">FORT ${f.slot + 1}</text>\n`;
for (const s of plan.stalls) svg += `<rect x="${(Number(px(s.x)) - 7).toFixed(1)}" y="${(Number(pz(s.z)) - 5).toFixed(1)}" width="14" height="10" fill="#fff" stroke="#1b1420"/>\n<text x="${px(s.x)}" y="${(Number(pz(s.z)) + 2.5).toFixed(1)}" font-size="5.5" font-weight="700" text-anchor="middle">${s.name}</text>\n`;
// rings every 50 m, a scale, a key
for (const d of [50, 100, 150]) svg += `<circle cx="${px(0)}" cy="${pz(0)}" r="${d * S}" fill="none" stroke="#1b142055" stroke-dasharray="4 5"/>\n<text x="${(Number(px(0)) + d * S * 0.707 + 3).toFixed(1)}" y="${(Number(pz(0)) - d * S * 0.707).toFixed(1)}" font-size="9" fill="#1b1420">${d} m</text>\n`;
svg += `<text x="14" y="${W + 24}" font-size="15" font-weight="700">TRASHINGTON 350 (the plan)</text>\n`;
[["low-tier shop", TIER.low], ["mid-tier shop", TIER.mid], ["high-tier shop", TIER.high], ["landmark (top-tier heist)", "#b08be0"], ["housing and shut shops (gaps between: 3.2 m alleys)", "#a9a195"]].forEach(([t, c], i) => { svg += `<rect x="${14 + i * 135}" y="${W + 38}" width="14" height="12" fill="${c}" stroke="#1b1420"/>\n<text x="${33 + i * 135}" y="${W + 48}" font-size="11">${t}</text>\n`; });
svg += `<text x="${W - 260}" y="${W + 24}" font-size="11">black dots: front doors. Dashed rings: 50, 100, 150 m from the middle.</text>\n<line x1="${W - 150}" y1="${W - 18}" x2="${W - 150 + 50 * S}" y2="${W - 18}" stroke="#1b1420" stroke-width="3"/>\n<text x="${W - 150}" y="${W - 24}" font-size="10">50 m</text>\n</svg>\n`;
writeFileSync(`${OUT}/map.svg`, svg);

// ---- the write-up
const row = (p: Plot) => { const s = stat(p); return `| ${p.name} | ${p.quarter} | ${p.kind === "landmark" ? "landmark" : p.tier} | ${Math.round(s.near)} m | ${Math.round(s.far)} m | ${secs(s.near, PACE.empty)} s | ${secs(s.near, PACE.hands)} s | ${secs(s.near, PACE.heave)} s | ${secs(s.near, PACE.drag)} s |`; };
const order = { low: 0, mid: 1, high: 2 } as Record<string, number>;
const sorted = [...dests].sort((a, b) => (a.kind === "landmark" ? 3 : order[a.tier!]) - (b.kind === "landmark" ? 3 : order[b.tier!]) || a.quarter.localeCompare(b.quarter));
const avg = (k: (p: Plot) => boolean) => { const l = dests.filter(k).map((p) => stat(p).near); return l.reduce((a, b) => a + b, 0) / l.length; };
const fair = dests.filter((p) => p.kind === "landmark").map((p) => stat(p));
const built = plan.plots.reduce((a, p) => a + (p.x1 - p.x0) * (p.z1 - p.z0), 0);
const md = `# Trashington 350: the plan, measured

Made by \`npx tsx tools/city-report.ts\` (from \`rebuild/\`) out of \`rebuild/src/sim/city.ts\`. Change the plan there and run
it again. The picture is \`map.svg\`. This is a PLAN to agree, not yet the map the game loads.

## The numbers
- **Size:** ${CITY.half * 2} x ${CITY.half * 2} m. Built on: ${Math.round(built / (CITY.half * 2) ** 2 * 100)}% (the rest is road, pavement, alleys and the roundabout).
- **Plots:** ${plan.plots.filter((p) => p.kind === "shop").length} shops, ${plan.plots.filter((p) => p.kind === "landmark").length} landmarks, ${plan.plots.filter((p) => p.kind === "filler").length} blocks of housing and shut shops, ${plan.alleys.length} alleys.
- **The roundabout:** a market plaza ${CITY.plaza * 2} m across with the four stalls; the forts' ring from ${CITY.fortsIn} to ${CITY.fortsOut} m out (each fort's plot is ${CITY.fortsOut - CITY.fortsIn} m across); the road from ${CITY.kerb} to ${CITY.roadOut} m.
- **How fast you cover ground** over a long run, measured with the game's movement code (stamina running out and
  coming back): empty-handed ${PACE.empty.toFixed(1)} m/s; a hands thing ${PACE.hands.toFixed(1)}; a heave ${PACE.heave.toFixed(1)}; a drag ${PACE.drag.toFixed(1)}.

## From the nearest fort's gate to each front door (routes go round the buildings)
| Place | Quarter | Tier | Nearest fort | Furthest fort | Out, empty | Home with a hands thing | Home with a heave | Home dragging |
|---|---|---|---|---|---|---|---|---|
${sorted.map(row).join("\n")}

**Average trip from your nearest fort:** low shop ${Math.round(avg((p) => p.tier === "low"))} m, mid ${Math.round(avg((p) => p.tier === "mid"))} m, high ${Math.round(avg((p) => p.tier === "high"))} m, landmark ${Math.round(avg((p) => p.kind === "landmark"))} m.

## Is it fair?
Every fort has one landmark in its own quarter and three further away. For each landmark, the nearest fort is
${Math.round(Math.min(...fair.map((s) => s.near)))} to ${Math.round(Math.max(...fair.map((s) => s.near)))} m away and the furthest ${Math.round(Math.min(...fair.map((s) => s.far)))} to ${Math.round(Math.max(...fair.map((s) => s.far)))} m: the four quarters are mirror images, so no fort is better placed
than another. Because the forts sit close together in the middle, the "home" advantage on a landmark is only about
${Math.round(avg((p) => p.kind === "landmark") ? Math.max(...fair.map((s) => s.far - s.near)) : 0)} m.
`;
writeFileSync(`${OUT}/README.md`, md);
console.log(md.split("\n").slice(6, 40).join("\n"));
