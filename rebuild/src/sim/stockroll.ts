// WHAT A SHELF SLOT GETS (RB22.3b). Blake: rarity belongs to the KIND of thing; "randomise eligible loot positions and
// rarities during restocking while keeping merchandise appropriate to each department"; "even a basic hardware shop
// could occasionally contain something incredibly valuable".
// A loot spot in a plan can name a DEPARTMENT instead of being one fixed thing. When the match starts, and at every
// morning's restock, each such slot rolls a rarity (the shop's class sets the odds: his table) and gets a thing of that
// rarity from its department. A department with nothing that rare gives the next rarity down (then up).
import { LOOT, kindOf } from "./loot.js";
import type { LootSpawn } from "./parts.js";
import type { Rarity } from "./rarity.js";

export type ShopClass = "low" | "mid" | "high";
/** the chance (%) of each rarity, common .. legendary, by the shop's class: Blake's starting table */
export const ODDS: Record<ShopClass, [number, number, number, number, number]> = {
  low: [65.19, 25, 8, 1.8, 0.01],
  mid: [35.96, 39, 20, 5, 0.04],
  high: [10, 25, 40, 24.9, 0.1],
};
/** what each department can put on a shelf (things small enough to stand on one), or on the floor (`heavy`) */
export const DEPTS: Record<string, string[]> = {
  plumbing: ["brass_fittings", "copper_pipe", "gold_tap", "shower_set"],
  electrical: ["extension_lead", "box_of_batteries", "cable_reel", "circuit_tester", "power_station"],
  power: ["battery_pack", "power_drill", "impact_driver", "combo_kit"],
  hand: ["claw_hammer", "screwdriver_set", "toolbox", "laser_level", "tool_set"],
  fixings: ["box_of_screws", "box_of_hinges", "bag_of_bolts", "metal_brackets", "drill_bits", "anchor_kit", "titanium_fasteners"],
  paint: ["paint_tin", "roller_kit", "paint_sprayer", "spray_system"],
  garden: ["garden_hose", "sprinkler", "rubber_boots", "hedge_shears", "leaf_blower", "chainsaw"],
  rope: ["rubber_straps", "rope_coil", "metal_chain", "hand_winch", "chain_hoist"],
  heavy: ["cement_bag", "arc_welder", "generator"],
};
/** A slot with a table of its OWN: `dept` names it, and the shop's class doesn't come into it. (RB22.4b, the review:
 *  a guaranteed $650 golden spanner every morning in the cheapest district "becomes the optimal route every game".
 *  Which spanner is in the cabinet is rolled: [thing, chances in 100].) */
export const TABLES: Record<string, [string, number][]> = {
  trophy: [["silver_spanner", 55], ["platinum_spanner", 44.99], ["golden_spanner", 0.008], ["diamond_spanner", 0.002]],
};
/** a shop's hidden treasure: a LEGENDARY roll in any of its departments gives one of these ("somebody put it back on the wrong shelf") */
export const WILD: Record<string, string[]> = { rivet: ["golden_plunger", "golden_toilet"] };

/** which rarity a roll of 0..1 lands on, for a shop of this class */
export function rollRarity(cls: ShopClass, r: number): Rarity {
  const o = ODDS[cls]; let at = r * (o[0] + o[1] + o[2] + o[3] + o[4]);
  for (let i = 0; i < 5; i++) { if (at < o[i]) return i as Rarity; at -= o[i]; }
  return 0;
}
const pools = new Map<string, number[][]>();
/** a department's kinds, sorted into the five rarities */
function pool(dept: string): number[][] {
  let p = pools.get(dept);
  if (!p) { p = [[], [], [], [], []]; for (const id of DEPTS[dept] ?? []) { const k = kindOf(id); p[LOOT[k].rarity].push(k); } pools.set(dept, p); }
  return p;
}
/** Fill one slot: `rnd` is the match's own generator (the same on every run of the same seed). Returns a loot kind. */
export function rollKind(dept: string, shop: string, cls: ShopClass, rnd: () => number): number {
  const table = TABLES[dept];
  if (table) { let at = rnd() * table.reduce((n, t) => n + t[1], 0); for (const [id, w] of table) { if (at < w) return kindOf(id); at -= w; } return kindOf(table[0][0]); }
  const want = rollRarity(cls, rnd()), p = pool(dept), pick = (a: number[]) => a[Math.floor(rnd() * a.length)];
  const wild = WILD[shop];
  if (want === 4 && wild?.length) return kindOf(wild[Math.floor(rnd() * wild.length)]);
  for (let r = want; r >= 0; r--) if (p[r].length) return pick(p[r]);
  for (let r = want + 1; r < 5; r++) if (p[r].length) return pick(p[r]);
  throw new Error("an empty department: " + dept);
}
/** every kind any department can roll (so their models are loaded) */
export const rollable = (): number[] => [...Object.values(DEPTS).flat(), ...Object.values(WILD).flat(), ...Object.values(TABLES).flat().map((t) => t[0])].map(kindOf);


const extras=["panic_button","mystery_egg","spy_bug","tiny_trophy","tax_goose"];
const toys=["squeak_bean","turbo_toast","cuddle_cub","windup_buddy","disco_frog","sir_honks"];
export const specials=[...extras,...toys].map(kindOf);
export function flexible(s:LootSpawn) {
  return !s.centre && !s.chest && s.hoist===undefined && s.shop!=="police" && !!s.cls
    && (!!s.dept || ["hands","pocket"].includes(LOOT[s.kind].carry));
}
// Shuffle which display pads are stocked without moving furniture, mechanisms or prizes.
export function vacancies(spawns:LootSpawn[],random:()=>number){
  const shops=new Map<string,LootSpawn[]>(), empty=new Set<LootSpawn>();
  for(const s of spawns) if(flexible(s)){
    if(!shops.has(s.shop)) shops.set(s.shop,[]);
    shops.get(s.shop)!.push(s);
  }
  for(const slots of shops.values()){
    const n=slots.length>=4 ? Math.max(1,Math.floor(slots.length/6)) : 0;
    for(let i=0;i<n;i++) empty.add(slots.splice(Math.floor(random()*slots.length),1)[0]);
  }
  return empty;
}
const choices=new WeakMap<LootSpawn,number[][]>();
export function retailRoll(s:LootSpawn,all:LootSpawn[],random:()=>number){
  let tiers=choices.get(s);
  if(!tiers){
    tiers=[[],[],[],[],[kindOf("tax_goose")]];
    const bear=s.shop==="bearly", size=LOOT[s.kind].size;
    const pool=bear?toys.map(kindOf):all.filter(l=>l.shop===s.shop && !l.dept && flexible(l)).map(l=>l.kind);
    for(const k of new Set(pool)){
      const d=LOOT[k];
      if(d.rarity<4 && (bear||d.size.every((v,i)=>v<=size[i]+.09))) tiers[d.rarity].push(k);
    }
    for(let i=0;i<4;i++) if(!tiers[i].length) tiers[i].push(kindOf(extras[i]));
    choices.set(s,tiers);
  }
  const a=tiers[rollRarity(s.cls!,random())];
  return a[Math.floor(random()*a.length)];
}
