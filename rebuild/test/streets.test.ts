import {test} from "node:test";
import assert from "node:assert/strict";
import {Gym,KIND} from "./gym.ts";
import {autoPocket,kindOf,LOOT,POCKETS} from "../src/sim/loot.ts";
import {ItemState,throwSpeed} from "../src/sim/sim.ts";
import {cycle,phase,crossingWait,redAhead} from "../src/sim/signals.ts";
import {CAR_COUNT,Traffic} from "../src/sim/cars.ts";

test("bulky loot cannot be stashed, swapped or picked up into a pocket",()=>{
  const gym=new Gym(),p=gym.sim.players.get(0)!;
  gym.place(0,0,0);
  const duck=gym.give(0,KIND.duck);
  for(const id of ["bowling_ball","bowling_pin","timber_offcuts"]) {
    const item=gym.give(0,kindOf(id));
    assert.equal(item.state,ItemState.Pocket);
  }
  for(const item of [0,1,9]) gym.do(0,{k:"pocket",item});
  assert.equal(duck.state,ItemState.Held);
  assert.equal(p.held,duck.id);
  assert.equal(p.pockets.length,3);
  assert.equal(gym.give(0,KIND.washer).state,ItemState.World);
  assert.deepEqual(gym.sim.check(),[]);
});
test("small loot swaps at capacity and rejects overflow",()=>{
  const gym=new Gym(),p=gym.sim.players.get(0)!;
  gym.place(0,0,0);
  const first=gym.give(0,KIND.can);
  for(let i=1;i<POCKETS;i++) gym.give(0,KIND.can);
  const held=gym.give(0,kindOf("old_camera")); // (RB38.1: it was a toaster, which is carried in the hand now)
  gym.do(0,{k:"pocket",item:0});
  assert.equal(p.held,held.id);
  assert.equal(gym.give(0,kindOf("bowling_ball")).state,ItemState.World);
  gym.do(0,{k:"pocket",item:1});
  assert.equal(p.held,first.id);
  assert.equal(p.pockets[0],held.id);
  assert.deepEqual(gym.sim.check(),[]);
});
test("pocket preference does not shrink trolley cargo or erase throw weight",()=>{
  const ball=kindOf("football");
  assert.ok(autoPocket(ball));
  assert.equal(LOOT[ball].carry,"pocket");
  for(const c of [0,.5,1]){
    assert.ok(throwSpeed(KIND.can,c)>throwSpeed(KIND.toaster,c));
    assert.ok(throwSpeed(KIND.toaster,c)>throwSpeed(KIND.washer,c));
    const tier=LOOT.filter(l=>l.carry==="pocket").sort((a,b)=>Math.max(...a.size)-Math.max(...b.size));
    assert.ok(throwSpeed(kindOf(tier[0].id),c)>throwSpeed(kindOf(tier.at(-1)!.id),c));
  }
});
test("perpendicular phases never overlap and walkers have time to finish",()=>{
  for(let t=0;t<cycle;t+=.25) {
    assert.ok(!phase(t,true)||!phase(t,false));
    const wait=crossingWait(67.3,5.9,76.7,5.9,t,8);
    assert.equal(phase(t+wait,true),2);
    assert.notEqual(phase(t+wait+7.99,true),0);
  }
  assert.ok(redAhead(62,2,Math.PI/2,60*17));
  assert.ok(!redAhead(62,2,Math.PI/2,0));
  assert.ok(!redAhead(70,2,Math.PI/2,60*17));
});
test("a moving fleet queues at signal lines and releases after a phase change",()=>{
  const cars=new Traffic(),empty=new Float32Array(0),stopped=new Set<number>(),resumed=new Set<number>();
  const c={x:0,z:0,yaw:0,colour:0};
  for(let tick=1;tick<=60*cycle*4;tick++){
    cars.decide(tick,empty,empty,0,()=>false);
    cars.step(tick);
    for(let i=0;i<CAR_COUNT;i++){
      cars.at(i,tick,c);
      if(cars.v[i]===0 && redAhead(c.x,c.z,c.yaw,tick))stopped.add(i);
      if(stopped.has(i)&&cars.v[i]>.95)resumed.add(i);
    }
  }
  assert.ok(stopped.size>=4);
  assert.ok(resumed.size>=4);
});
