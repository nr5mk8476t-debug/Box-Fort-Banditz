// RB38.2: every prize place in the city, and everything it could hold: does the whole of it stand clear there? BFB_MAP=city BFB_SQUARE=1 npx tsx tools/prizes.ts
import { LOOT_SPAWNS, yardArena, PLACED } from "../src/sim/scene.js";
import { LOOT } from "../src/sim/loot.js";
import { facing, pool, slotOf, MISFITS } from "../src/sim/stockroll.js";
import { footClear, inInto } from "../src/sim/haul.js";
import { nearBoxes } from "../../shared/src/arena.js";
const arena = yardArena(); void PLACED;
for (const l of LOOT_SPAWNS) { const s = slotOf(l); if (!s?.prize) continue; const kinds = pool(s).flat(); console.log(`${s.shop}/${s.dept} ${l.x.toFixed(1)}, ${l.y.toFixed(1)}, ${l.z.toFixed(1)} fit ${s.fit.map((v) => v.toFixed(1))}: ${kinds.map((k) => LOOT[k].id).join(" ")}`);
  for (const k of kinds) { const f = facing(s, k); if (f === null) { console.log("    doesn't fit: " + LOOT[k].id); continue; } if (!footClear(arena, k, l.x, l.y, l.z, f)) { const S = LOOT[k].size; const into = nearBoxes(arena, l.x, l.z, 2).filter((b) => b.y + b.h / 2 > l.y + 0.42 && b.y - b.h / 2 < l.y + S[1]).map((b) => [inInto(b, l.x, l.z, f, S[0] / 2, S[2] / 2), b] as const).filter(([d]) => d > 0.004); console.log(`    ${LOOT[k].id} is in something: ${into.map(([d, b]) => `${d.toFixed(2)} into a ${b.w.toFixed(1)}x${b.h.toFixed(1)}x${b.d.toFixed(1)} at ${(b.x - l.x).toFixed(1)}, ${(b.z - l.z).toFixed(1)}`).join("; ")}`); } } }

// (RB39) and every place, shelf or floor, that nothing its shop sells fits: left empty in a match, and a mistake in the data
for (const l of LOOT_SPAWNS) { const s = slotOf(l); if (s) pool(s); }
if (MISFITS.length) { console.log(`\n${MISFITS.length} PLACES NOTHING FITS:`); for (const m of MISFITS) console.log("    " + m); process.exitCode = 1; } else console.log("\nevery open place has something that fits it");
