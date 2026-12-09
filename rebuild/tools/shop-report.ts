// Draws each shop's plan (an SVG) with its measurements, and writes the table: docs/rebuild/shops/.
// Run from rebuild/: npx tsx tools/shop-report.ts
import fs from "node:fs";
import path from "node:path";
import { SHOPS, solids, doorPoints } from "../src/sim/shops.ts";
import { NEW_SHOPS } from "../src/sim/shops3.ts";
import { STATION } from "../src/sim/station.ts";
// (`BFB_MAP=city npx tsx tools/shop-report.ts new` draws the third batch, RB11, into RB11-four-more.md)
const NEW = process.argv[2] === "new", BATCH = NEW ? [...NEW_SHOPS, STATION] : SHOPS; // (and the police station, RB12)
import { analyse, viewFan, posOf, cellOf, path as route, BODY, TWO_ABREAST, type ShopReport } from "../src/sim/shopcheck.ts";
import { LOOT, kindOf, mainMaterial, yieldText, CARRY, carryRadius, type Material } from "../src/sim/loot.ts";
import { walkRoute } from "../test/walk.ts";

const OUT = path.resolve(import.meta.dirname, "../../docs/rebuild/shops");
fs.mkdirSync(OUT, { recursive: true });
const S = 34, PAD = 2.6; // pixels a metre; margin (m)
const MATCOL: Record<Material, string> = { wood: "#b5793c", metal: "#7d8b96", electronics: "#3f8fd0", rubber: "#3a3a3a", luxury: "#d4a514" };
const FIXCOL: Record<string, string> = { wall: "#3a3640", shelf: "#b9a98a", rack: "#a98a5c", case: "#a9c4cf", counter: "#8c6a4a", bench: "#9a8f7c", table: "#b0a48f", island: "#9fc0cc", cabinet: "#b48fd0", bars: "#55505c", machine: "#c9ced4", seat: "#c98f8f", crate: "#c9a070" };
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function draw(rep: ShopReport, times: { in: number; outs: { name: string; t: number }[] }): string {
  const p = rep.plan, W = (p.W + PAD * 2) * S, H = (p.D + PAD * 2) * S + 150;
  const X = (u: number) => ((u + PAD) * S).toFixed(1), Y = (v: number) => ((p.D - v + PAD) * S + 40).toFixed(1); // (the street at the BOTTOM: you walk in up the page, so your right is the page's right)
  const o: string[] = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Verdana, sans-serif">`);
  o.push(`<rect width="${W}" height="${H}" fill="#f6f1e4"/>`);
  o.push(`<text x="12" y="24" font-size="18" font-weight="bold" fill="#2a2622">${esc(p.name)}</text>`);
  o.push(`<text x="12" y="40" font-size="11.5" fill="#2a2622">${p.tier}-end ${esc(p.kind)}, ${p.W} x ${p.D} m inside, ${esc(p.layout)}. The street is at the bottom (you walk in up the page); 1 square = 1 m.</text>`);
  o.push(`<rect x="${X(0)}" y="${Y(p.D)}" width="${p.W * S}" height="${p.D * S}" fill="#e9e3d2"/>`);
  for (const z of p.staff) o.push(`<rect x="${X(z.u)}" y="${Y(z.v + z.d)}" width="${z.w * S}" height="${z.d * S}" fill="#d9c9e6" opacity="0.7"/>`);
  for (let u = 0; u <= p.W; u++) o.push(`<line x1="${X(u)}" y1="${Y(0)}" x2="${X(u)}" y2="${Y(p.D)}" stroke="#00000012"/>`);
  for (let v = 0; v <= p.D; v++) o.push(`<line x1="${X(0)}" y1="${Y(v)}" x2="${X(p.W)}" y2="${Y(v)}" stroke="#00000012"/>`);
  // what the staff can see
  for (const post of [p.keeper, p.guard]) {
    if (!post) continue;
    const fan = viewFan(p, post);
    o.push(`<polygon points="${X(post.u)},${Y(post.v)} ${fan.map(([u, v]) => `${X(u)},${Y(v)}`).join(" ")}" fill="${post === p.guard ? "#e0503a" : "#f0b030"}" opacity="0.22"/>`);
  }
  // the way in to the centrepiece, and out by each door
  const g = rep.grid, ep = doorPoints(p, p.doors[0]), start = cellOf(g, ep.outside[0], ep.outside[1]);
  if (rep.centre.stand) {
    const stand = cellOf(g, rep.centre.stand[0], rep.centre.stand[1]);
    const line = (cells: number[], col: string) => o.push(`<polyline points="${cells.filter((_, i) => i % 3 === 0).map((k) => { const [u, v] = posOf(g, k); return `${X(u)},${Y(v)}`; }).join(" ")}" fill="none" stroke="${col}" stroke-width="2.5" stroke-dasharray="7 5" opacity="0.8"/>`);
    line(route(g, start, stand, BODY + 0.07).cells, "#2a7a3a");
    for (const e of rep.exits) {
      if (e.door === p.doors[0] || e.bulkyWidth < rep.bulkyNeeds) continue;
      const dp = doorPoints(p, e.door);
      line(route(g, stand, cellOf(g, dp.outside[0], dp.outside[1]), Math.max(BODY + 0.07, rep.bulkyNeeds / 2 - 0.25)).cells, "#b03a8a");
    }
  }
  for (const f of solids(p)) {
    o.push(`<rect x="${X(f.u)}" y="${Y(f.v + f.d)}" width="${(f.w * S).toFixed(1)}" height="${(f.d * S).toFixed(1)}" fill="${FIXCOL[f.kind]}" stroke="#2a2622" stroke-width="${f.kind === "wall" ? 0 : 1}"/>`);
    if (f.label) {
      const tall = f.d > f.w * 1.3, cx = (f.u + f.w / 2 + PAD) * S, cy = (p.D - f.v - f.d / 2 + PAD) * S + 40;
      o.push(`<text x="${cx}" y="${cy + 3}" font-size="9" text-anchor="middle" fill="#2a2622"${tall ? ` transform="rotate(-90 ${cx} ${cy})"` : ""}>${esc(f.label)} ${f.h}m</text>`);
    }
  }
  for (const d of p.doors) {
    const [u, v] = doorPoints(p, d).outside;
    o.push(`<text x="${X(u)}" y="${(+Y(v) + (d.side === "back" ? -2 : d.side === "front" ? 14 : 0)).toFixed(1)}" font-size="10" font-weight="bold" text-anchor="middle" fill="#a02a1a">${esc(d.kind.toUpperCase())} ${d.w} m</text>`);
  }
  const all = [...rep.loot, rep.centre];
  all.forEach((l, i) => {
    const k = LOOT[kindOf(l.spot.item)], r = l === rep.centre ? 11 : k.carry === "pocket" ? 6 : k.carry === "hands" ? 7.5 : 9;
    o.push(`<circle cx="${X(l.spot.u)}" cy="${Y(l.spot.v)}" r="${r}" fill="${MATCOL[mainMaterial(k)]}" stroke="${l.seenByKeeper || l.seenByGuard ? "#e0503a" : "#fff"}" stroke-width="2.5"/>`);
    o.push(`<text x="${X(l.spot.u)}" y="${(+Y(l.spot.v) + 3.5).toFixed(1)}" font-size="9" font-weight="bold" text-anchor="middle" fill="#fff">${i + 1}</text>`);
  });
  for (const post of [p.keeper, p.guard]) {
    if (!post) continue;
    o.push(`<circle cx="${X(post.u)}" cy="${Y(post.v)}" r="9" fill="${post === p.guard ? "#e0503a" : "#f0b030"}" stroke="#2a2622" stroke-width="2"/>`);
    o.push(`<text x="${X(post.u)}" y="${(+Y(post.v) + 4).toFixed(1)}" font-size="10" font-weight="bold" text-anchor="middle">${post === p.guard ? "G" : "K"}</text>`);
  }
  let y = (p.D + PAD * 2) * S + 48;
  const note = (t: string) => { o.push(`<text x="12" y="${y}" font-size="11" fill="#2a2622">${esc(t)}</text>`); y += 16; };
  note(`Main aisle (entrance to the ${p.joke}): ${rep.mainAisle.toFixed(2)} m at its tightest. Two players passing need ${TWO_ABREAST.toFixed(2)} m.`);
  for (const e of rep.exits) note(`${e.door.kind} door ${e.door.w} m: the way there is ${e.route.width.toFixed(2)} m wide; the centrepiece ${e.bulkyWidth >= rep.bulkyNeeds ? "fits out" : "does NOT fit out"} this way.`);
  note(`Walked with the game's movement: in ${times.in.toFixed(1)} s; out with the centrepiece ${times.outs.map((x) => `${x.name} ${x.t.toFixed(1)} s`).join(", ")}.`);
  note("Green: the way in. Purple: the centrepiece's way out. Yellow: what the keeper (K) sees; red: the guard (G). Purple floor: staff only.");
  note("Dots: loot by main material (brown wood, grey metal, blue electronics, black rubber, gold luxury). A red ring: staff can see it.");
  note(rep.problems.length ? `PROBLEMS: ${rep.problems.join("; ")}` : "Checks: no problems.");
  o.push("</svg>");
  return o.join("\n");
}

const md: string[] = ["# The first four shops: measured plans (RB2)", "", "Made by `rebuild/tools/shop-report.ts` from the plans in `rebuild/src/sim/shops.ts`. Don't edit by hand: change the plan and run it again.", ""];
if (NEW) { md[0] = "# Four more shops: measured plans (RB11)"; md[2] = md[2].replace("shops.ts", "shops3.ts"); }
for (const plan of BATCH) {
  const rep = analyse(plan), g = rep.grid, ep = doorPoints(plan, plan.doors[0]), start = cellOf(g, ep.outside[0], ep.outside[1]);
  const stand = cellOf(g, rep.centre.stand![0], rep.centre.stand![1]), tier = LOOT[kindOf(plan.centre.item)].carry;
  const times = { in: walkRoute(plan, g, route(g, start, stand, BODY + 0.07).cells, null), outs: [] as { name: string; t: number }[] };
  for (const e of rep.exits) {
    if (e.bulkyWidth < rep.bulkyNeeds) continue;
    const dp = doorPoints(plan, e.door);
    times.outs.push({ name: `by the ${e.door.kind} door`, t: walkRoute(plan, g, route(g, stand, cellOf(g, dp.outside[0], dp.outside[1]), Math.max(BODY + 0.07, carryRadius(LOOT[kindOf(plan.centre.item)]) - 0.25)).cells, tier) });
  }
  fs.writeFileSync(path.join(OUT, `${plan.id}.svg`), draw(rep, times));
  md.push(`## ${plan.name}`, "", `${plan.tier}-end ${plan.kind}. ${plan.W} x ${plan.D} m inside. ${plan.layout}. Centrepiece: "${plan.joke}".`, "", `![${plan.name}](${plan.id}.svg)`, "");
  md.push(`- Main aisle at its tightest: **${rep.mainAisle.toFixed(2)} m** (two abreast needs ${TWO_ABREAST.toFixed(2)} m).`);
  for (const e of rep.exits) md.push(`- ${e.door.kind} door, ${e.door.w} m (${e.door.name}): the way there is ${e.route.width.toFixed(2)} m wide; the centrepiece ${e.bulkyWidth >= rep.bulkyNeeds ? "fits out" : "does not fit out"} this way.`);
  md.push(`- Walked: in ${times.in.toFixed(1)} s; out with the centrepiece (${CARRY[tier].label}) ${times.outs.map((x) => `${x.name} ${x.t.toFixed(1)} s`).join(", ")}.`);
  md.push(`- Checks: ${rep.problems.length ? rep.problems.join("; ") : "no problems"}.`, "");
  md.push("| # | Loot | Carried | Cash | Salvage | Way there | Second way | Staff see it |", "|---|---|---|---|---|---|---|---|");
  [...rep.loot, rep.centre].forEach((l, i) => {
    const k = LOOT[kindOf(l.spot.item)];
    md.push(`| ${i + 1} | ${k.name}${l === rep.centre ? " (centrepiece)" : ""}${l.spot.optional ? " (optional dead end)" : ""} | ${k.carry} | $${k.cash} | ${yieldText(k.salvage)} | ${l.width.toFixed(2)} m wide, ${l.length.toFixed(0)} m | ${l.secondWay ? "yes" : "no"} | ${l.seenByGuard ? "guard" : l.seenByKeeper ? "keeper" : "no"} |`);
  });
  md.push("");
  console.log(`${plan.name}: main aisle ${rep.mainAisle.toFixed(2)} m; in ${times.in.toFixed(1)} s; out ${times.outs.map((x) => x.t.toFixed(1)).join("/")} s; ${rep.problems.length} problems`);
}
fs.writeFileSync(path.join(OUT, NEW ? "RB11-four-more.md" : "README.md"), md.join("\n") + "\n");
