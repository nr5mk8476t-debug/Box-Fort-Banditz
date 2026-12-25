// WHERE IS THAT? (RB35.1) A place in words, for the news and the guide: "Central Square", "Rivet Hardware", "Stain Way". Words a player can look for, never a position.
import { CITY_PLAN, PLACED, YARD } from "./scene.js";
import { toWorld } from "./shops.js";
import { SQUARE, SQ } from "./square.js";

let shops: { x: number; z: number; r: number; name: string }[] | null = null;
/** `fort`: how to say whose fort it is, by its slot */
export function placeNear(x: number, z: number, fort: (slot: number) => string): string {
  shops ??= PLACED.map((s) => { const [a, b] = toWorld(s, s.plan.W / 2, s.plan.D / 2); return { x: a, z: b, r: Math.max(s.plan.W, s.plan.D) / 2 + 9, name: s.plan.name }; });
  let best = "", bd = Infinity; for (const s of shops) { const d = Math.hypot(s.x - x, s.z - z) - s.r; if (d < 0 && d < bd) { bd = d; best = s.name; } } if (best) return best;
  const f = YARD.forts.findIndex((q) => Math.hypot(q.x - x, q.z - z) < 11); if (f >= 0) return fort(f);
  if (SQUARE && Math.abs(x) < SQ.park[0] && Math.abs(z) < SQ.park[1]) return "CENTRAL SQUARE";
  for (const w of CITY_PLAN?.roads ?? []) { if (!w.name) continue; const dx = w.bx - w.ax, dz = w.bz - w.az, t = Math.max(0, Math.min(1, ((x - w.ax) * dx + (z - w.az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(w.ax + dx * t - x, w.az + dz * t - z); if (d < bd) { bd = d; best = w.name; } }
  return best || "TRASHINGTON";
}
