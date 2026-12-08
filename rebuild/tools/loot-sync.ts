// The loot catalogue has ONE source for what a thing is: the asset workshop's assets/viewer/public/models/loot/loot.json
// (id, name, carry tier, what it scraps into, its shop). This tool copies those facts into the game, with each model's
// real size read from its .glb, as rebuild/src/sim/loot-data.json. Run it whenever the workshop changes its loot:
//   (from rebuild/)  npx tsx tools/loot-sync.ts
// The game adds only what the workshop doesn't decide: the cash value (rebuild/src/sim/loot.ts).
import fs from "node:fs";
import path from "node:path";

const DIR = path.resolve(import.meta.dirname, "../../assets/viewer/public/models/loot");
const OUT = path.resolve(import.meta.dirname, "../src/sim/loot-data.json");

interface Theirs { id: string; name: string; tier: string; scrap: Record<string, number>; shop: string; shopTier?: string; centrepiece?: boolean; tris?: number }
const raw = JSON.parse(fs.readFileSync(path.join(DIR, "loot.json"), "utf8"));
const list: Theirs[] = Array.isArray(raw) ? raw : Array.isArray(raw.items) ? raw.items : Object.entries(raw).map(([id, v]) => ({ id, ...(v as object) })) as Theirs[];

/** the model's bounding box, from the glb's own header (no 3D library needed) */
function sizeOf(file: string): [number, number, number] | null {
  if (!fs.existsSync(file)) return null;
  const b = fs.readFileSync(file), len = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + len).toString());
  const acc = j.accessors[j.meshes[0].primitives[0].attributes.POSITION];
  return [0, 1, 2].map((i) => Math.round((acc.max[i] - acc.min[i]) * 100) / 100) as [number, number, number];
}

// (RB11) things the game has put on shelves before the workshop has modelled them: tools/loot-wanted.json. The
// workshop's own entry wins as soon as it has one.
const wanted = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "loot-wanted.json"), "utf8")) as Record<string, Omit<Theirs, "id"> & { size: [number, number, number] }>;
const assumed = new Map<string, [number, number, number]>();
for (const [id, w] of Object.entries(wanted)) { if (id.startsWith("_") || list.some((t) => t.id === id)) continue; list.push({ id, ...w }); assumed.set(id, w.size); }

const MAT: Record<string, string> = { wood: "wood", metal: "metal", electronic: "electronics", electronics: "electronics", rubber: "rubber", luxury: "luxury" };
const out = [];
let missing = 0;
for (const t of list) {
  const size = sizeOf(path.join(DIR, `${t.id}.glb`));
  if (!size) { missing++; console.warn(`no model for ${t.id}`); }
  const salvage: Record<string, number> = {};
  for (const [m, n] of Object.entries(t.scrap ?? {})) { if (!MAT[m]) throw new Error(`${t.id}: unknown material "${m}"`); salvage[MAT[m]] = n; }
  if (!["pocket", "hands", "heave", "drag"].includes(t.tier)) throw new Error(`${t.id}: unknown carry tier "${t.tier}"`);
  out.push({ id: t.id, name: t.name, carry: t.tier, salvage, shop: t.shop, shopTier: t.shopTier ?? "low", centre: !!t.centrepiece, size: size ?? assumed.get(t.id) ?? [0.4, 0.4, 0.4], model: !!size, tris: t.tris ?? 0 });
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(`${out.length} loot kinds written to ${path.relative(process.cwd(), OUT)} (${missing} without a model)`);
