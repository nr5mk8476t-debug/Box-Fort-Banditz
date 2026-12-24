// LOOT RARITY (RB22.3, Blake): "players enter a shop and immediately understand which items are collectible". Five
// rarities in ascending value, each with its colour, and a SYMBOL and a word so it never depends on colour alone.
// A thing's rarity belongs to its KIND: named one by one in economy.ts for the open shops, else from what it is worth.
export type Rarity = 0 | 1 | 2 | 3 | 4;
export const RARITY: { id: string; name: string; colour: number; css: string; symbol: string; /** worth up to this much ($) */ upTo: number }[] = [
  { id: "common", name: "COMMON", colour: 0x59e66b, css: "#59E66B", symbol: "●", upTo: 30 },
  { id: "uncommon", name: "UNCOMMON", colour: 0x429cff, css: "#429CFF", symbol: "◆", upTo: 80 },
  { id: "rare", name: "RARE", colour: 0xff63cf, css: "#FF63CF", symbol: "▲", upTo: 200 },
  { id: "epic", name: "EPIC", colour: 0xff4545, css: "#FF4545", symbol: "✚", upTo: 500 },
  { id: "legendary", name: "LEGENDARY", colour: 0xffd438, css: "#FFD438", symbol: "★", upTo: Infinity },
];
/** the rarity of a thing worth this much */
export function rarityFor(cash: number): Rarity { if (!(cash > 0)) return 0; for (let r = 0; r < 4; r++) if (cash <= RARITY[r].upTo) return r as Rarity; return 4; }
