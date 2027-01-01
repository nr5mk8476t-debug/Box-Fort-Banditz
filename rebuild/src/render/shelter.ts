// RB43.1: WHAT KEEPS THE RAIN OFF, besides a shop's own roof: awnings, canopies, stall roofs, the rooms over an archway. Blake: "awnings do not provide appropriate rain protection". Worked out once from what is really hanging there (every thin flat thing overhead), into the same little
// map of the city the rain already looks at (weather.ts): so it stops under each of them and goes on falling a hand's breadth outside, and no drop is ever asked anything twice. Only the picture and the noise: the ground under an awning is as slippery as it was (sim/wethere.ts is the rule).
import type { Part } from "../sim/parts.js";
export interface Cover { x: number; z: number; hw: number; hd: number; ry: number; /** its underside (m) */ y: number; poly?: [number, number][] }
/** everything overhead that a person could stand under */
export function covers(parts: readonly Part[]): Cover[] {
  const out: Cover[] = []; for (const p of parts) {
    if (p.shape === "prism" && p.poly && p.solid && p.y - p.h / 2 > 2 && p.h > 1.5) { out.push({ x: p.x, z: p.z, hw: p.w / 2, hd: p.d / 2, ry: 0, y: p.y - p.h / 2, poly: p.poly }); continue; }
    if (p.shape !== "box" && p.shape !== "prism") continue; const low = p.y - p.h / 2; if (low < 1.85 || low > 3.7 || p.h > 0.35 || Math.min(p.w, p.d) < 0.24 || p.w * p.d < 0.28 || Math.abs(p.rz ?? 0) > 0.5 || Math.abs(p.rx ?? 0) > 1) continue; if (p.layer === "loft") continue;
    out.push({ x: p.x, z: p.z, hw: p.w / 2, hd: (p.d / 2) * Math.cos(p.rx ?? 0), ry: p.ry ?? 0, y: low }); }
  return out;
}
const inPoly = (l: [number, number][], x: number, z: number) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/** put them on the map: `n` squares a side, `half` metres either way; the height of the lowest thing over each square, 16 to the metre (0 = open sky). Every other number of `into`, starting with the second */
export function paintCovers(l: readonly Cover[], into: Uint8Array, n: number, half: number) {
  const k = n / (2 * half); for (const c of l) { const r = Math.hypot(c.hw, c.hd) + 0.3, s = Math.sin(c.ry), q = Math.cos(c.ry), h = Math.min(255, Math.max(1, Math.round(c.y * 16)));
    for (let j = Math.max(0, Math.floor((c.z - r + half) * k)); j <= Math.min(n - 1, (c.z + r + half) * k); j++) for (let i = Math.max(0, Math.floor((c.x - r + half) * k)); i <= Math.min(n - 1, (c.x + r + half) * k); i++) { const x = (i + 0.5) / k - half, z = (j + 0.5) / k - half, dx = x - c.x, dz = z - c.z; if (c.poly ? !inPoly(c.poly, x, z) : Math.abs(dx * q - dz * s) > c.hw + 0.1 || Math.abs(dx * s + dz * q) > c.hd + 0.1) continue; const at = (j * n + i) * 2 + 1; if (!into[at] || h < into[at]) into[at] = h; } }
}
