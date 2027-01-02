// RB43.8: WHAT IT SOUNDS LIKE TO DRAG IT. What a thing is made of picks the recording, by name where the scrap it gives would mislead; how far it has really moved decides when the next one comes, and never before the last has finished. Things on wheels have sounds of their own (main.ts). Pure, and tested (test/drags.test.ts).
import { LOOT } from "./sim/loot.js"; import { onWheels } from "./sim/haul.js";
export type Stuff = "tv" | "steel" | "wood" | "plastic" | "cloth";
/** named, because the scrap would say something else. null = none of the recordings is right (stone, china, rubber), so it keeps the old scrape */
export const NAMED: Record<string, Stuff | null> = {};
const name = (s: Stuff | null, ids: string) => { for (const id of ids.split(" ")) NAMED[id] = s; };
name("tv", "big_telly crt_tv telly_cabinet arcade_cabinet pinball_table server_rack amplifier speaker_cabinet premium_speaker hifi_amp claw_machine robot_butler old_jukebox neighbour_remover smart_home_system dud_amp dead_cabinet film_processor studio_camera big_espresso coffee_robot");
name("plastic", "beige_tower crt_monitor keyboard hot_blower hot_toaster projector riot_shield golden_plunger windup_buddy hood_dryer spray_system combo_kit traffic_light");
name("cloth", "king_cub sir_honks giant_giraffe tax_goose golden_bag the_overnight_bag monogram_suitcase emergency_doughnut ugly_chair armchair slightly_haunted_recliner hot_case golf_bag cement_bag");
name("wood", "grand_piano cello guitar bass_guitar grandfather_clock tall_clock posh_clock steamer_trunk packing_crate wooden_pallet pallet lumber_stack timber_plank hardwood_board drum_kit designer_cabinet designer_chair rocking_horse croquembouche hot_chair");
name("steel", "locked_safe crated_engine gold_gnome bandit_statue golden_clock star_clock the_golden_pin chrome_pin brass_washstand posh_bath diamond_spanner golden_spanner platinum_spanner gold_gramophone barber_chair time_is_money");
name(null, "rubber_duck huge_duck tyre giant_boot acoustic_foam stone_lady floor_vase mayor_bust golden_toilet hot_toilet wedding_cake diamond_pigeon");
const MADE: Record<string, Stuff> = { metal: "steel", electronics: "tv", wood: "wood", fabric: "cloth" };
/** what this sort of thing drags like. Nothing = on wheels, or none of the recordings */
export function stuffOf(kind: number): Stuff | null { const k = LOOT[kind]; if (!k || onWheels(kind)) return null; if (k.id in NAMED) return NAMED[k.id]; const made = (Object.entries(k.salvage) as [string, number][]).filter(([m]) => m !== "luxury").sort((a, b) => b[1] - a[1])[0]?.[0]; return made ? MADE[made] ?? null : null; }
export const DRAG: Record<Stuff, { cue: string; /** how far it goes before the next one (m), and the quiet after one (s): from, to */ far: number; rest: [number, number]; /** how loud (dB) */ db: number }> = {
  plastic: { cue: "drag_light_plastic", far: 0.9, rest: [0.15, 0.4], db: -15 }, cloth: { cue: "drag_fabric", far: 0.8, rest: [0.1, 0.35], db: -13 }, wood: { cue: "drag_wood_crate", far: 0.9, rest: [0.15, 0.45], db: -10 }, tv: { cue: "drag_heavy_tv", far: 1.1, rest: [0.3, 0.7], db: -9 }, steel: { cue: "drag_steel_safe", far: 1.25, rest: [0.35, 0.8], db: -8 },
};
/** on anything soft it is a duller noise, and a quieter one */
export const SOFT = new Set(["grass", "wetgrass", "leaves", "dirt", "carpet"]);
export const MOVING = { /** slower than this is standing still (m/s) */ slow: 0.4, full: 4.5, /** stood still this long and the noise goes (s) */ still: 0.12, out: 0.09 };
export interface Pull { /** play it: this cue, this loud (dB), dulled or not */ cue: string; db: number; soft: boolean }
interface One { owner: number; floor: string; far: number; free: number; still: number; going: boolean; seen: number }
/** decides when. `begin` = the sound has started and lasts this long; the caller keeps the voice and stops it when told */
export class Drags {
  private readonly on = new Map<number, One>();
  /** once a frame for each thing being hauled. `moved`: how far since last frame (m). Returns something to play, "stop", or nothing */
  step(id: number, kind: number, owner: number, speed: number, moved: number, floor: string, t: number, dice = Math.random): Pull | "stop" | null {
    const s = stuffOf(kind); if (!s) return null; let o = this.on.get(id), stop = false; if (o && o.owner !== owner) { this.on.delete(id); o = undefined; stop = true; } if (!o) this.on.set(id, (o = { owner, floor, far: 1e9, free: 0, still: t, going: false, seen: t })); o.seen = t; if (stop) return "stop";
    if (speed < MOVING.slow) { if (o.going && t - o.still > MOVING.still) { o.going = false; o.far = 1e9; return "stop"; } return null; } o.still = t; o.going = true;
    const d = DRAG[s]; o.far += Math.min(moved, 0.5); if (SOFT.has(floor) !== SOFT.has(o.floor)) { o.floor = floor; o.far = 1e9; } if (t < o.free || o.far < d.far) return null;
    o.far = 0; o.free = t + d.rest[0] + dice() * (d.rest[1] - d.rest[0]); const soft = SOFT.has(floor), k = Math.min(1, speed / MOVING.full); return { cue: d.cue, db: d.db + (soft ? -4 : 0) - 6 * (1 - k), soft };
  }
  /** what was asked for lasts this long (s): nothing more until it is over */
  lasts(id: number, secs: number) { const o = this.on.get(id); if (o) o.free += secs; }
  /** let go, sold, banked, taken: which ones weren't there this frame */
  gone(t: number): number[] { const l: number[] = []; for (const [id, o] of this.on) if (o.seen < t) { this.on.delete(id); l.push(id); } return l; }
  clear() { this.on.clear(); } get count() { return this.on.size; }
}
