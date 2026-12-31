// RB42: how trouble (sim/trouble.ts) is TOLD: what Brock says, the card in the corner, the pin on the map. It decides nothing.
import { BOOMS, CRAZE, CRAZES, DISTRICTS, TROUBLE, TROUBLES, type Trouble, type TroubleId } from "./sim/trouble.js";
import { PLACED } from "./sim/scene.js";
import type { Story } from "./tnn.js";
const MAT = { wood: "WOOD", metal: "METAL", electronics: "ELECTRONICS", rubber: "RUBBER", fabric: "FABRIC", luxury: "LUXURY" } as Record<string, string>;
export const idOf = (t: Trouble): TroubleId => TROUBLES[t.def].id;
const nice = (s: string) => s.replace(/(^|[ '&-])(\w)/g, (_, a: string, b: string) => a + b.toUpperCase());
export const craze = (t: Trouble): string => CRAZE[CRAZES[t.arg]] ?? "things", boom = (t: Trouble): string => MAT[BOOMS[t.arg]] ?? "SCRAP", shopName = (t: Trouble): string => PLACED[t.arg]?.plan.name ?? "A SHOP";
/** the news of it. `near`: roughly where, in words; `pick` chooses among lines */
export function newsOf(t: Trouble, near: string, pick: <T>(l: T[]) => T): Story {
  const base = (head: string, sub: string, says: string, icon: Story["icon"], mood: Story["mood"]): Story => ({ fact: true, head, sub, says, icon, mood, when: TROUBLES[t.def].when, tag: TROUBLES[t.def].news === "local" ? "Local news" : undefined }) as Story;
  switch (idOf(t)) {
    case "delivery": return base("DELIVERY DISASTER", `A DODGY DELIVERIES lorry has come open near ${near}`, pick(["The company says your parcel is 'near a neighbour'.", "They promised it would arrive. They didn't say in how many pieces."]), "van", "shock");
    case "moving": return base("MOVING DAY", `Somebody's furniture is on the pavement near ${near}`, pick(["The removal men have gone for lunch. It is ten in the morning.", "MOST OF IT REMOVALS has removed most of it."]), "van", "smug");
    case "scrap": return base(`${boom(t)} BOOM`, `Scrappy Steve gives ${t.much}% more ${boom(t).toLowerCase()} for a minute or so`, pick(["Experts can't explain it. Steve won't.", "If it was once part of a bridge, please put it back."]), "clock", "thrilled");
    case "panic": return base("PANIC BUYING", `Penny Pincher is paying ${t.much}% more for ${craze(t)}`, pick([`Residents are asked to stop hoarding ${craze(t)}. Residents have declined.`, "There is no shortage. There is now a shortage."]), "crown", "panic");
    case "mustgo": return base("EVERYTHING MUST GO", `The staff at ${nice(shopName(t).toLowerCase())} have stopped caring`, pick(["'Take it,' said the manager, who meant for money.", "It is a closing down sale. It is their ninth."]), "loot", "shock");
    case "golden": return base("A GOLDEN DUMPSTER", `Something valuable has been thrown away near ${near}`, pick(["Police ask the public not to look. The public is looking.", "One person's rubbish is another person's pension."]), "loot", "thrilled");
    case "blackout": return base(`NO POWER IN ${DISTRICTS[t.arg].name}`, "Shop staff there can't see past their own noses", pick(["Residents are asked to stay calm and stop unplugging things.", "The power company blames a squirrel. The squirrel has a lawyer."]), "clock", "panic");
    case "burst": return base("BURST WATER MAIN", `There's a fountain near ${near} that wasn't there before`, pick(["It is not a bath. We have had to say this before.", "The council calls it a 'water feature'."]), "clock", "shock");
    case "mascot": return base("THE BEAR IS LOOSE", "Bearly Legal's mascot is running round Central Square", pick(["Nobody knows who is in the costume. Nobody has been in the costume since Tuesday.", "Do not approach it. Do not hug it. It will hug you."]), "cops", "panic");
  }
}
/** what the card in the corner says: a name, what it means for you, and the icon */
export function cardOf(t: Trouble, near: string): { title: string; line: string; icon: string; clock: boolean } {
  switch (idOf(t)) {
    case "delivery": return { title: "Delivery disaster", line: `Loot on the ground near ${near}`, icon: "car", clock: false };
    case "moving": return { title: "Moving day", line: `Furniture on the pavement near ${near}`, icon: "crate", clock: false };
    case "scrap": return { title: `${nice(boom(t).toLowerCase())} boom`, line: `+${t.much}% ${boom(t).toLowerCase()} at Steve's (up to ${TROUBLE.units} extra)`, icon: "scrap", clock: true };
    case "panic": return { title: "Panic buying", line: `Penny pays +${t.much}% for ${craze(t)} (up to $${TROUBLE.cap} extra)`, icon: "sell", clock: true };
    case "mustgo": return { title: "Everything must go", line: `Nobody minds at ${nice(shopName(t).toLowerCase())}`, icon: "shop", clock: true };
    case "golden": return { title: "Golden dumpster", line: `Somewhere near ${near}`, icon: "star", clock: false };
    case "blackout": return { title: "Power cut", line: `${nice(DISTRICTS[t.arg].name.toLowerCase())}: staff can hardly see`, icon: "bolt", clock: true };
    case "burst": return { title: "Burst water main", line: `Near ${near}. It throws you`, icon: "warn", clock: true };
    case "mascot": return { title: "The bear is loose", line: "Mind yourself in Central Square", icon: "dizzy", clock: true };
  }
}
/** where the map should put its ring: a place, or a guess at one */
export function ringOf(t: Trouble): { x: number; z: number; r: number } | null { const id = idOf(t); return id === "delivery" || id === "moving" || id === "burst" ? { x: t.x, z: t.z, r: 7 } : id === "golden" ? { x: t.x, z: t.z, r: 20 } : id === "mustgo" ? { x: t.x, z: t.z, r: 9 } : null; }
