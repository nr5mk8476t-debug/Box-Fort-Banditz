// RB39: every new thing the six new shops sell, as a table for the docs. BFB_MAP=city BFB_SQUARE=1 npx tsx tools/goods-list.ts
import { LOOT } from "../src/sim/loot.js";
for (const s of ["stan", "sole", "snip", "flash", "tock", "crust"]) { const l = (LOOT as any[]).filter((k) => k.shop === s); console.log(`\n**${s}** (${l.length})\n`); for (const [n, r] of ["common", "uncommon", "rare", "epic", "legendary"].entries()) { const q = l.filter((k) => k.rarity === n); if (q.length) console.log(`- ${r}: ${q.map((k) => `${k.name} $${k.cash}`).join(", ")}`); } }
