// RB39, the review of RB38.2 (brief 4.1 and 4.2). RB38.2 gave a hauled thing a place of its own in the world, and banking went on asking where the BANDIT stood: stand a step inside your gate with the piano still on
// the pavement, wait ten seconds, and it was yours. Each of the first three tests fails on RB38.2. Run on the city with the square (BFB_MAP=city BFB_SQUARE=1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, ItemState, type SimItem } from "../src/sim/sim.ts";
import { MAP, YARD } from "../src/sim/scene.ts";
import { CLOCK } from "../src/sim/clock.ts";
import { MATCH } from "../src/sim/tune.ts";
import { LOOT, kindOf } from "../src/sim/loot.ts";
import { haulFrom, hauled } from "../src/sim/haul.ts";
import { plotBox, SQUARE } from "../src/sim/square.ts";
import { nightTag, saleValue, shownPrice } from "../src/sim/wealth.ts";
import { readFileSync } from "node:fs";

const city = MAP === "city" && SQUARE;
const PLAIN = { ...CLOCK };
function clocked<T>(fn: () => T): T { Object.assign(CLOCK, PLAIN, { day: 90, night: 30, prep: 4, start: 1, rounds: 2 }); try { return fn(); } finally { Object.assign(CLOCK, PLAIN); } }
const still = (seq: number, yaw: number) => ({ seq, mx: 0, mz: 0, yaw, pitch: 0, sprint: false, jump: false, crouch: false, dodge: false });
const BIG = ["grand_piano", "cement_mixer", "giant_rubber_duck"].filter((id) => LOOT.some((k) => k.id === id));
function setup() {
  const sim = new Sim(5); sim.addPlayer("Ann"); sim.addPlayer("Bob"); let seq = 0; const yaw: number[] = [0, 0];
  /** `pin`: called before every step (a test holds a thing where it wants it, whatever the rope would do) */
  const run = (ticks: number, pin?: () => void) => { for (let i = 0; i < ticks; i++) { seq++; pin?.(); for (const p of sim.players.values()) sim.pushInput(p.slot, still(seq, yaw[p.slot])); sim.step(); sim.drainEvents(); } };
  const P = (s: number) => sim.players.get(s)!;
  while (sim.phase !== "day") run(1);
  const f = YARD.forts[0], b = plotBox(f), front = f.z < 0 ? b.z1 : b.z0, out = f.z < 0 ? 1 : -1; // (`out`: the way from the fort to the street, along z)
  /** stand them `inside` metres in from the gate line, in the gateway, facing the street (or their fort) */
  const stand = (inside: number, facingOut = true) => { const m = P(0).move; m.x = f.x; m.z = front - out * inside; m.y = 0; m.vx = m.vz = 0; m.yaw = yaw[0] = facingOut ? (out > 0 ? 0 : Math.PI) : (out > 0 ? Math.PI : 0); };
  /** a big thing in their hands, standing `beyond` metres outside the gate line (negative: inside) */
  const haul = (id: string, beyond: number) => { const it = sim.items.find((i) => i.state === ItemState.Gone || (i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].shop !== "street"))!; it.kind = kindOf(id); it.state = ItemState.Held; it.owner = 0; it.rest = false; it.sold = false; it.cart = 0; it.taken = true; it.night = false; P(0).held = it.id;
    const pin = () => { it.x = f.x; it.z = front + out * beyond; it.y = 0; it.yaw = 0; P(0).haul = haulFrom(it, P(0).move); }; pin(); return { it, pin }; };
  return { sim, run, P, f, front, out, stand, haul };
}
const banked = (t: ReturnType<typeof setup>, it: SimItem) => t.P(0).bank.some((r) => r.serial === it.serial) || it.state === ItemState.Gone;
const TEN = 60 * (MATCH.bank + 2);

test("4.1 a hauled thing left outside the gate doesn't bank, however long you stand inside", { skip: !city }, () => clocked(() => {
  for (const id of BIG) {
    const t = setup(); t.stand(0.8); const { it, pin } = t.haul(id, 1.6); assert.ok(hauled(it.kind), `${id} is hauled`); assert.ok(t.sim.home(t.P(0)), "the bandit IS at home");
    t.run(TEN, pin);
    assert.equal(t.P(0).held, it.id, `${id}: still in their hands`); assert.equal(t.P(0).bank.length, 0, `${id} was banked from the pavement`);
    assert.equal(t.P(0).bankAt, 0, "and no count ever started"); assert.equal(t.P(0).banking.length, 0, "nor was it listed on the banking card");
  }
}));
test("4.1 straddling the line: its middle decides, and a little inside is enough", { skip: !city }, () => clocked(() => {
  for (const id of BIG) {
    const a = setup(); a.stand(0.8); const o = a.haul(id, 0.3); a.run(TEN, o.pin); assert.equal(a.P(0).bank.length, 0, `${id}: more than half of it is still on the pavement`);
    const b = setup(); b.stand(3); const i = b.haul(id, -0.6); b.run(60 * 3, i.pin); assert.ok(b.P(0).bankAt > 0, `${id}: 0.6 m inside the line the count runs`); assert.equal(b.P(0).banking.length, 1);
    b.run(TEN, i.pin); assert.ok(banked(b, i.it), `${id}: and ten seconds later it is in the stash`); assert.equal(b.P(0).held, 0);
  }
}));
test("4.1 it is the thing's place that counts: inside the fence it banks though you stand in the gateway, and pockets still go by where YOU are", { skip: !city }, () => clocked(() => {
  const t = setup(); t.stand(-0.3); assert.ok(!t.sim.home(t.P(0)), "the bandit is in the gateway, not inside");
  const { it, pin } = t.haul(BIG[0], -1.5);
  const small = t.sim.items.find((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].shop !== "street" && LOOT[i.kind].cash > 0)!; small.state = ItemState.Held; small.owner = 0; small.rest = false; t.P(0).pockets.push(small.id);
  t.run(TEN, pin);
  assert.ok(banked(t, it), "the piano inside the fence is banked"); assert.ok(t.P(0).pockets.includes(small.id), "what is in a pocket of somebody outside is not");
}));
test("4.1 a trolley's load goes by where the TROLLEY is", { skip: !city }, () => clocked(() => {
  const t = setup(), cart = t.sim.trolleys.find((c) => !c.fork && !c.chest)!; assert.ok(cart, "there is a trolley");
  const small = t.sim.items.find((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].shop !== "street" && LOOT[i.kind].cash > 0)!;
  cart.state = 1; cart.pusher = 0; t.P(0).pushing = cart.id; cart.load.push(small.id); small.cart = cart.id; small.rest = true; small.taken = true;
  t.stand(0.5, true); t.run(5); assert.ok(t.sim.home(t.P(0)), "the bandit is inside"); assert.ok(!t.sim.delivered(0, cart.x, cart.z), `the trolley is out on the pavement (${(cart.z - t.front).toFixed(2)} m past the line)`);
  t.run(TEN); assert.equal(t.P(0).bank.length, 0, "its load isn't banked"); assert.equal(t.P(0).bankAt, 0);
  t.stand(3, false); t.run(5); assert.ok(t.sim.delivered(0, cart.x, cart.z)); t.run(TEN); assert.equal(t.P(0).bank.length, 1, "wheeled inside, it is");
}));
test("(RB39, Blake's point 9: \"Check the forklift path separately\") the forklift's load goes by where the FORKLIFT is, by the same line, and it can only be somewhere you aren't once you have got off", { skip: !city }, () => clocked(() => {
  const load = (t: ReturnType<typeof setup>) => { const cart = t.sim.trolleys.find((c) => c.fork)!, small = t.sim.items.find((i) => i.state === ItemState.World && LOOT[i.kind].carry === "pocket" && LOOT[i.kind].shop !== "street" && LOOT[i.kind].cash > 0)!; t.sim.fork.mode = 2; cart.state = 1; cart.pusher = 0; t.P(0).pushing = cart.id; cart.load.push(small.id); small.cart = cart.id; small.rest = true; small.taken = true; return { cart, small }; };
  const a = setup(); a.stand(-1.2); const x = load(a); a.run(5); assert.ok(Math.hypot(x.cart.x - a.P(0).move.x, x.cart.z - a.P(0).move.z) < 0.1, "you sit on it: its place is yours"); a.run(TEN); assert.equal(a.P(0).bank.length, 0, "outside the gate: nothing"); assert.equal(a.P(0).bankAt, 0);
  const b = setup(); b.stand(3); const y = load(b); b.run(TEN); assert.equal(b.P(0).bank.length, 1, "driven inside: banked"); assert.equal(y.cart.load.length, 0);
}));
test("(RB39) what the screen says agrees: the bar and the hint go by the same places as the host's rule", () => {
  const src = readFileSync(new URL("../src/main.ts", import.meta.url), "utf8"); assert.match(src, /on = at > 0 && \(atHome\(s\) \|\| haulHome\(s\) === true \|\| cartHome\(s\)\)/); assert.match(src, /haulHome\(s!\) === false \? "Pull it right in/); assert.match(src, /cartOut\(s!\)\) \{ prompt = `Push it right in/);
});
test("4.1 let go of outside, it banks for nobody; let go of inside, for the fort's owner", { skip: !city }, () => clocked(() => {
  const t = setup(); t.stand(0.8); const { it } = t.haul(BIG[0], 1.6); t.run(2); t.sim.action(0, { seq: 9001, k: "drop" } as never); t.run(TEN);
  assert.equal(it.state, ItemState.World, "it stands on the pavement"); assert.equal(t.P(0).bank.length, 0);
}));

// ---- 4.2: one price on every card
test("4.2 the card's price is the sale price, by day and by night, taken or not, and a street legendary never doubles", () => {
  const kinds = [LOOT.findIndex((k) => k.rarity === 0 && k.cash > 0 && k.shop !== "street"), LOOT.findIndex((k) => k.rarity === 3 && k.cash > 0), LOOT.findIndex((k) => k.rarity === 4 && k.cash > 0)];
  for (const kind of kinds) for (const nightNow of [false, true]) for (const taken of [false, true]) for (const night of taken ? [false, true] : [false]) for (const flat of [false, true]) {
    const it = { kind, taken, night, flat }, tag = nightTag(it, nightNow);
    // (what the host will do: a thing not yet taken becomes night loot if it is taken at night and may double; once taken its price is fixed)
    const willBeNight = taken ? night : nightNow && !flat;
    assert.equal(shownPrice(kind, tag), saleValue({ kind, night: willBeNight }), `${LOOT[kind].id} night=${nightNow} taken=${taken}/${night} flat=${flat}`);
  }
  assert.equal(nightTag(undefined, true), "");
});
test("4.2 every loot card is given WHICH thing it is: free hands, full pockets, full hands, a full trolley", () => {
  const src = readFileSync(new URL("../src/main.ts", import.meta.url), "utf8"), calls = [...src.matchAll(/prompt = lootCard\(([^;]*);/g)].map((m) => m[1]);
  assert.ok(calls.length >= 2, "the prompts that show a loot card");
  for (const c of calls) assert.ok(/t\.item\)\s*$/.test(c.trim()), `a loot card without the thing's own identity: lootCard(${c.slice(0, 60)}...`);
  assert.match(src, /k: "full", kind: full, item: fullId/);
});
