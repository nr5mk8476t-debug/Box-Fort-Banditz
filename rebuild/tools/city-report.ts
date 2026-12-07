// TRASHINGTON 350, drawn and measured (RB6): run `npx tsx tools/city-report.ts` from rebuild/. Writes the map
// (docs/rebuild/city350/map.svg) and the walked distances and times (docs/rebuild/city350/README.md) from the plan in
// src/sim/city.ts. Paces are measured with the game's real movement code; routes go round the buildings.
import { writeFileSync, mkdirSync } from "node:fs";
import { buildCity, routes, CITY, OPEN, type Plot, type LotKind } from "../src/sim/city.ts";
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
const dests = plan.plots.filter((p) => p.kind === "shop" || p.kind === "landmark");
const table = plan.forts.map((f) => routes(plan, f.gate, dests.map((d) => d.door)));
const stat = (p: Plot) => { const i = dests.indexOf(p), ds = table.map((r) => r[i]); return { near: Math.min(...ds), far: Math.max(...ds) }; };
const secs = (m: number, v: number) => Math.round(m / v);

// ---- the map
const S = 3, H = CITY.half, px = (x: number) => ((x + H) * S).toFixed(1), pz = (z: number) => ((H - z) * S).toFixed(1), W = H * 2 * S;
const TIER = { low: "#8fd08a", mid: "#ffd166", high: "#ff8a5c" } as const;
const FILL: Record<LotKind, string> = {
  shop: "", landmark: "#b08be0", terrace: "#c9a98a", flats: "#b9a6a0", shut: "#bfb39a", garage: "#a8a8a2", works: "#9aa3ad",
  carpark: "#8c8a93", green: "#9ed486", allotments: "#b6c77a", playground: "#f2c078", yard: "#b99a6b", court: "#d98f6a",
};
const LABEL: Partial<Record<LotKind, string>> = { carpark: "car park", green: "green", allotments: "allotments", playground: "playground", yard: "scrapyard", court: "ball court" };
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W + 96}" font-family="Trebuchet MS, sans-serif">\n<rect width="${W}" height="${W + 96}" fill="#fffaf0"/>\n<clipPath id="city"><rect width="${W}" height="${W}"/></clipPath>\n<g clip-path="url(#city)">\n<rect width="${W}" height="${W}" fill="#d9d2c4"/>\n`;
// streets (alleys are simply the gaps between lots)
for (const r of plan.roads) svg += `<line x1="${px(r.ax)}" y1="${pz(r.az)}" x2="${px(r.bx)}" y2="${pz(r.bz)}" stroke="#5b5964" stroke-width="${(r.w * S).toFixed(1)}"/>\n`;
const circ = (rad: number, fill: string) => `<circle cx="${px(0)}" cy="${pz(0)}" r="${(rad * S).toFixed(1)}" fill="${fill}"/>\n`;
svg += circ(CITY.pavement, "#d9d2c4") + circ(CITY.roadOut, "#5b5964") + circ(CITY.kerb, "#8fc97a") + circ(CITY.plaza, "#e6dcc3");
for (const p of plan.plots) {
  const open = OPEN.has(p.kind), fill = p.kind === "shop" ? TIER[p.tier!] : FILL[p.kind], big = p.kind === "shop" || p.kind === "landmark";
  svg += `<polygon points="${p.poly.map(([x, z]) => `${px(x)},${pz(z)}`).join(" ")}" fill="${fill}" stroke="#1b1420" stroke-width="${big ? 2.6 : open ? 0.6 : 1.1}" ${open ? 'stroke-dasharray="3 3"' : ""}/>\n`;
  if (big) {
    const words = p.name.split(/ (?=&)|(?<=,) | (?=OF )| (?=[A-Z-]{5,})/);
    words.forEach((w, i) => { svg += `<text x="${px(p.cx)}" y="${(Number(pz(p.cz)) + (i - (words.length - 1) / 2) * (p.kind === "landmark" ? 15 : 11) + 4).toFixed(1)}" font-size="${p.kind === "landmark" ? 13 : 9}" font-weight="700" text-anchor="middle" fill="#1b1420">${w.replace(/&/g, "&amp;")}</text>\n`; });
    svg += `<circle cx="${px(p.door.x)}" cy="${pz(p.door.z)}" r="3.4" fill="#1b1420"/>\n`;
  } else if (open && p.area > 260) svg += `<text x="${px(p.cx)}" y="${(Number(pz(p.cz)) + 3).toFixed(1)}" font-size="7.5" font-style="italic" text-anchor="middle" fill="#1b1420">${LABEL[p.kind]}</text>\n`;
}
// street names, along each street, at the spot furthest from the middle that is still on the map
for (const r of plan.roads) {
  if (!r.name) continue;
  const mx = (r.ax + r.bx) / 2, mz = (r.az + r.bz) / 2, dx = r.bx - r.ax, dz = r.bz - r.az, len = Math.hypot(dx, dz);
  const best = { x: mx, z: mz };
  let a = -Math.atan2(dz, dx) * 180 / Math.PI; if (a > 90) a -= 180; if (a < -90) a += 180;
  void len;
  svg += `<text x="${px(best.x)}" y="${pz(best.z)}" font-size="8" fill="#fff" font-weight="700" text-anchor="middle" dominant-baseline="middle" transform="rotate(${a.toFixed(1)} ${px(best.x)} ${pz(best.z)})">${r.name}</text>\n`;
}
const COL = ["#ff5a3c", "#2fb6ff", "#ffd23c", "#9b5cff"];
for (const f of plan.forts) svg += `<circle cx="${px(f.x)}" cy="${pz(f.z)}" r="${(f.r * S).toFixed(1)}" fill="${COL[f.slot]}" stroke="#1b1420" stroke-width="2"/>\n<text x="${px(f.x)}" y="${(Number(pz(f.z)) + 4).toFixed(1)}" font-size="10" font-weight="700" text-anchor="middle">FORT ${f.slot + 1}</text>\n`;
for (const s of plan.stalls) svg += `<rect x="${(Number(px(s.x)) - 8).toFixed(1)}" y="${(Number(pz(s.z)) - 5).toFixed(1)}" width="16" height="10" fill="#fff" stroke="#1b1420"/>\n<text x="${px(s.x)}" y="${(Number(pz(s.z)) + 2.5).toFixed(1)}" font-size="5.5" font-weight="700" text-anchor="middle">${s.name}</text>\n`;
for (const d of plan.districts) svg += `<text x="${px(d.sx * 96)}" y="${pz(d.sz * 168)}" font-size="15" font-weight="700" text-anchor="middle" fill="#1b1420" stroke="#fffaf0" stroke-width="4" paint-order="stroke">${d.name}</text>\n`;
for (const d of [50, 100, 150]) svg += `<circle cx="${px(0)}" cy="${pz(0)}" r="${d * S}" fill="none" stroke="#1b142044" stroke-dasharray="4 6"/>\n`;
svg += `</g>\n<text x="14" y="${W + 26}" font-size="17" font-weight="700">TRASHINGTON 350 (the plan, v3)</text>\n<text x="${W - 14}" y="${W + 26}" font-size="11" text-anchor="end">black dots: front doors. Dashed rings: 50, 100, 150 m from the middle. Dashed outlines: open places you can cut across.</text>\n`;
const key: [string, string][] = [["low shop", TIER.low], ["mid shop", TIER.mid], ["high shop", TIER.high], ["landmark", FILL.landmark], ["terraces", FILL.terrace], ["flats", FILL.flats], ["shut shops", FILL.shut], ["garages", FILL.garage], ["works", FILL.works], ["car park", FILL.carpark], ["green", FILL.green], ["allotments", FILL.allotments], ["playground", FILL.playground], ["scrapyard", FILL.yard], ["ball court", FILL.court]];
key.forEach(([t, c], i) => { const x = 14 + (i % 8) * 130, y = W + 44 + Math.floor(i / 8) * 22; svg += `<rect x="${x}" y="${y}" width="15" height="13" fill="${c}" stroke="#1b1420"/>\n<text x="${x + 21}" y="${y + 11}" font-size="11.5">${t}</text>\n`; });
svg += `</svg>\n`;
writeFileSync(`${OUT}/map.svg`, svg);

// ---- the write-up
const row = (p: Plot) => { const s = stat(p); return `| ${p.name} | ${plan.districts.find((d) => d.id === p.quarter)!.name} | ${p.kind === "landmark" ? "landmark" : p.tier} | ${Math.round(s.near)} m | ${Math.round(s.far)} m | ${secs(s.near, PACE.empty)} s | ${secs(s.near, PACE.heave)} s | ${secs(s.near, PACE.drag)} s |`; };
const order = { low: 0, mid: 1, high: 2 } as Record<string, number>, rank = (p: Plot) => (p.kind === "landmark" ? 3 : order[p.tier!]);
const sorted = [...dests].sort((a, b) => rank(a) - rank(b) || a.quarter.localeCompare(b.quarter));
const group = (k: number) => dests.filter((p) => rank(p) === k).map((p) => stat(p).near), avg = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const built = plan.plots.filter((p) => !OPEN.has(p.kind)).reduce((a, p) => a + p.area, 0), open = plan.plots.filter((p) => OPEN.has(p.kind));
// each fort's own list of trips, nearest first: the fairness table
const perFort = table.map((r) => r.slice().sort((a, b) => a - b));
const total = perFort.map((r) => r.reduce((a, b) => a + b, 0));
const md = `# Trashington 350: the plan (v3), measured

Made by \`npx tsx tools/city-report.ts\` (from \`rebuild/\`) out of \`rebuild/src/sim/city.ts\`. Change the plan there and run
it again. The picture is \`map.png\` (\`map.svg\`). This is a PLAN to agree, not yet the map the game loads.

v3. Blake on v1 (a mirrored grid): "too boxy... the grey bits aren't being used". On v2 (four districts on four
different street patterns): "too much angles... honestly I was happy with the other one, just add a little bit of
irregular stuff, I just don't want every building to be square." So: v1's straight streets, with the irregularity in
the lots (alleys a few degrees off square, corners cut off, fronts set back), and places where blank lots were.

## The neighbourhoods
${plan.districts.map((d) => `- **${d.name}** (${d.id}): ${d.blurb}. ${plan.plots.filter((p) => p.quarter === d.id).length} lots.`).join("\n")}

## The numbers
- **Size:** ${CITY.half * 2} x ${CITY.half * 2} m. Buildings cover ${Math.round(built / (CITY.half * 2) ** 2 * 100)}%; open places ${Math.round(open.reduce((a, p) => a + p.area, 0) / (CITY.half * 2) ** 2 * 100)}%; the rest is streets, alleys and the roundabout.
- **Lots:** ${plan.plots.filter((p) => p.kind === "shop").length} shops, ${plan.plots.filter((p) => p.kind === "landmark").length} landmarks, ${plan.plots.filter((p) => !OPEN.has(p.kind) && p.kind !== "shop" && p.kind !== "landmark").length} blocks of homes and businesses, ${open.length} open places (car parks, greens, allotments, playgrounds, scrapyards, ball courts).
- **The roundabout:** a market plaza ${CITY.plaza * 2} m across with the four stalls; the forts' ring from ${CITY.fortsIn} to ${CITY.fortsOut} m out (each fort's plot is ${CITY.fortsOut - CITY.fortsIn} m across); the road from ${CITY.kerb} to ${CITY.roadOut} m.
- **How fast you cover ground** over a long run, measured with the game's movement code (stamina running out and
  coming back): empty-handed ${PACE.empty.toFixed(1)} m/s; a hands thing ${PACE.hands.toFixed(1)}; a heave ${PACE.heave.toFixed(1)}; a drag ${PACE.drag.toFixed(1)}.

## From the nearest fort's gate to each front door (routes go round the buildings)
| Place | District | Tier | Nearest fort | Furthest fort | Out, empty | Home with a heave | Home dragging |
|---|---|---|---|---|---|---|---|
${sorted.map(row).join("\n")}

**From your nearest fort, on average:** a low shop ${Math.round(avg(group(0)))} m (${Math.round(Math.min(...group(0)))} to ${Math.round(Math.max(...group(0)))}), mid ${Math.round(avg(group(1)))} m (${Math.round(Math.min(...group(1)))} to ${Math.round(Math.max(...group(1)))}), high ${Math.round(avg(group(2)))} m (${Math.round(Math.min(...group(2)))} to ${Math.round(Math.max(...group(2)))}), a landmark ${Math.round(avg(group(3)))} m (${Math.round(Math.min(...group(3)))} to ${Math.round(Math.max(...group(3)))}).

## Is it fair?
Each fort's sixteen trips added up (every shop and landmark once): ${total.map((t, i) => `fort ${i + 1}: ${Math.round(t)} m`).join("; ")}. The best-placed fort
walks ${((1 - Math.min(...total) / Math.max(...total)) * 100).toFixed(1)}% less than the worst-placed one. The forts sit close together in the middle, so the differences
between districts are shared by everyone; what differs is which district is on your doorstep. The tests fail if any
fort's total is more than 6% off another's, or if any tier is out of order in any district.
`;
writeFileSync(`${OUT}/README.md`, md);
console.log(md.split("\n").slice(9));
