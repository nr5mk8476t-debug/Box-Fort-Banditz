import { LOOT } from "./sim/loot.js";
import { TRICKS } from "./sim/gear.js";
import { MATCH } from "./sim/tune.js";
import { PLAYER, SIM_HZ } from "../../shared/src/constants.js";

const tooLate = "Too late for the next deposit";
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

export function homeGuide(dx:number, dz:number, yaw:number, left:number, bankAt:number, tick:number, speedScale=1, atHome=false) {
  const angle = Math.atan2(dx,dz) - yaw;
  const distance = Math.round(Math.hypot(dx,dz));
  const remaining = Math.max(0, MATCH.bank - (bankAt ? (tick-bankAt)/SIM_HZ : 0));
  // A direct walk to the centre plus a buffer for corners. Never declare
  // defeat based on travel estimates: the fence is closer and players can sprint.
  const travel = Math.ceil(distance / (PLAYER.walkSpeed * Math.max(.1, speedScale)));
  const leaveBy = MATCH.bank + Math.max(15, travel + 5);
  const warning = left <= remaining ? tooLate :
    !atHome && !bankAt && left <= leaveBy ? "Head home now" : "";
  return { angle, distance, remaining:Math.ceil(remaining), warning };
}

export function depositHint(home:boolean, down:boolean, reset:boolean, warning:string) {
  if (warning === tooLate) return warning;
  if (home && down) return "Stand up to restart";
  if (reset && !home) return "Timer reset · get back inside";
  return warning;
}
