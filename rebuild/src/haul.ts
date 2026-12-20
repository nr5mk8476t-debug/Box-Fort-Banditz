import { LOOT } from "./sim/loot.js";
import { TRICKS } from "./sim/gear.js";
import { MATCH } from "./sim/tune.js";
import { SIM_HZ } from "../../shared/src/constants.js";

const weapons = new Set<string>(TRICKS.map(t => t.loot));
export function haul(kinds: readonly number[]) {
  let count = 0, value = 0;
  for (const k of kinds) {
    const item = LOOT[k];
    if (!item || weapons.has(item.id)) continue;
    count++;
    value += item.cash;
  }
  return { count, value };
}

export function homeGuide(dx:number, dz:number, yaw:number, left:number, bankAt:number, tick:number) {
  const angle = Math.atan2(dx,dz) - yaw;
  const distance = Math.round(Math.hypot(dx,dz));
  const remaining = Math.max(0, MATCH.bank - (bankAt ? (tick-bankAt)/SIM_HZ : 0));
  const warning = left <= remaining ? "Too late for the next deposit" :
    !bankAt && left <= MATCH.bank + 15 ? "Head home now" : "";
  return { angle, distance, remaining:Math.ceil(remaining), warning };
}
