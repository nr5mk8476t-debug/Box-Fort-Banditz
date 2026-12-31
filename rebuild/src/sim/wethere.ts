// RB42: is it wet where they are? The host and everybody's own machine ask the same thing of the same clock, so a slide on a wet pavement goes as far on both.
import { WETGROUND } from "./gear.js";
import { MAP, PLACED } from "./scene.js";
import { inShop, toPlan } from "./shops.js";
import { WEATHER, WET, skyAt } from "./wet.js";
/** under some shop's roof */
export const indoors = (x: number, z: number): boolean => PLACED.some((p) => { const [u, v] = toPlan(p, x, z); return inShop(p.plan, u, v); });
export function wetHere(seed: number, tick: number, m: { x: number; z: number; slideT: number }): number { return (WEATHER.on || WEATHER.force >= 0) && m.slideT > 0 && MAP === "city" && skyAt(seed, tick).wet > WET.from && !indoors(m.x, m.z) ? WETGROUND : 0; }
