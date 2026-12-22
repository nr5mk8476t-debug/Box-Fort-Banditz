import { test } from "node:test";
import assert from "node:assert/strict";
import { extension } from "../src/render/haymaker.ts";
import { Gym } from "./gym.ts";
import { PUNCH } from "../src/sim/tune.ts";
import { Match } from "./harness.ts";

function setup() {
  const g = new Gym(2);
  g.place(0, 0, 0); g.place(1, 0, 1.3);
  return g;
}

test("haymaker has a dodge window, a stronger shove and one strike", () => {
  const g = setup();
  g.do(0, { k:"wind", c:1 }); g.seconds(0.8);
  g.do(0, { k:"punch", yaw:0, c:1 });
  g.run(3);
  assert.equal(g.took("punch").length, 0);
  g.run(1);
  assert.equal(g.sim.players.get(1)!.hits, 1);
  assert.ok(g.speed(1) > PUNCH.shove);
  assert.equal(g.move(1).knockT, 0);
  assert.equal(g.took("swing").length, 1);
  const dodge = setup();
  dodge.do(0,{k:"wind",c:1}); dodge.seconds(0.8);
  dodge.do(0,{k:"punch",yaw:0,c:1}); dodge.run(3);
  dodge.place(1,3,1); dodge.run(10);
  assert.equal(dodge.sim.players.get(1)!.hits,0);
});

test("glove moves on frame one, peaks at contact and settles before recovery", () => {
  assert.equal(extension(0), 0);
  assert.ok(extension(1/60) > 0.35);
  assert.equal(extension(4/60), 1);
  assert.equal(extension(0.5), 0);
});

test("unearned, interrupted and cancelled charges cannot deliver extra force", () => {
  for (const mode of ["fake","early","cancel","stumble"]) {
    const g = setup();
    if (mode !== "fake") g.do(0,{k:"wind", c:1});
    if (mode === "stumble") g.move(0).stumbleT = 0.25;
    g.run(mode === "early" ? 5 : 49);
    if (mode === "cancel") g.do(0,{k:"wind", c:0});
    assert.equal(g.took("swing").length,0);
    g.do(0,{k:"punch",yaw:0,c:1}); g.run(7);
    assert.equal(g.took("punch").length,1);
    assert.ok(g.speed(1) <= PUNCH.shove);
  }
});

test("slow trip versus two-player tumble, only one collision", () => {
  for (const speed of [7,12]) {
    const g = setup(); g.place(1,0,0.92);
    const m=g.move(0); m.vz=speed; m.slideT=0.6; m.crouching=true;
    g.run(6);
    assert.equal(g.took("bowl").length,1);
    assert.ok(g.move(1).knockT>0);
    assert.equal(m.knockT>0,speed===12);
  }
});

test("both clients see the heavy swing over a delayed connection", () => {
  const m=new Match(), a=m.join("Ann",55), b=m.join("Bob",55);
  m.seconds(0.8); a.windFist(true); m.seconds(0.8);
  assert.ok(a.punch(0,true)); m.seconds(0.6);
  for (const client of [a,b]) assert.ok(client.events.some(e=>e.t==="swing" && e.heavy));
});
