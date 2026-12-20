import {test} from "node:test";
import assert from "node:assert/strict";
import {makeMoveState,stepMovement} from "../../shared/src/movement.ts";
import {type ArenaLayout,nearBoxes} from "../../shared/src/arena.ts";
import {MAP,props,yardArena} from "../src/sim/scene.ts";
import {Sim} from "../src/sim/sim.ts";
import release from "../src/release.json";
const input = {seq:1,mx:0,mz:1,yaw:0,pitch:0,sprint:true,jump:true,crouch:false,dodge:false};
function course():ArenaLayout {
  return {halfSize:20,spawns:[],boxes:[{kind:"crate",x:0,y:.45,z:.7,w:4,h:.9,d:.25}]};
}
test("sprint vault crosses narrow fence, preserves speed and lands",()=>{
  const a=course(), m=makeMoveState(0,0);
  stepMovement(m,input,a);
  assert.ok(m.mantleT>0 && m.vz>7);
  for(let i=0;i<45;i++) stepMovement(m,{...input,jump:false},a);
  assert.ok(m.grounded && m.z>3 && m.y===0);
});
test("no sprint vault through a wall, under a low roof, or with full hands",()=>{
  for(const mode of ["wall","roof","hands","winded"]) {
    const a=course(), m=makeMoveState(0,0);
    if(mode==="wall") a.boxes.push({kind:"crate",x:0,y:2,z:1.7,w:4,h:4,d:.15});
    if(mode==="roof") a.boxes.push({kind:"crate",x:0,y:2,z:.7,w:4,h:.2,d:2});
    m.handsFull=mode==="hands"; m.winded=mode==="winded";
    stepMovement(m,input,a);
    assert.ok(!m.mantleT || m.vz<7);
  }
});
test("carrying heavy stock costs stamina and stopping restores it",()=>{
  const m=makeMoveState(0,0),a=course(); a.boxes=[];m.carryHeavy=true;m.carryMul=.65;
  for(let i=0;i<60;i++)stepMovement(m,{...input,jump:false},a);
  assert.ok(m.stamina<.98);
  for(let i=0;i<150;i++)stepMovement(m,{...input,jump:false,mz:0},a);
  assert.equal(m.stamina,1);
});
test("city haymakers open a path through bushes and benches only in this match",{skip:MAP!=="city"},()=>{
  for(const wood of [false,true]){
    const b=props.find(b=>(b.mat==="woodDark")===wood)!;
    const sim=new Sim(5,yardArena(),false,false),p=sim.addPlayer("test")!;
    const solid=(a:ArenaLayout)=>nearBoxes(a,b.x,b.z,2).some(box=>box.x===b.x&&box.z===b.z);
    assert.ok(solid(sim.arena));
    p.move.x=b.x;p.move.z=b.z-1.45;
    sim.action(p.slot,{seq:1,k:"wind",c:1});
    for(let i=0;i<48;i++)sim.step();
    sim.action(p.slot,{seq:2,k:"punch",c:1,yaw:0});
    for(let i=0;i<18;i++)sim.step();
    assert.ok(sim.smashed.has(b.smash!)); assert.ok(!solid(sim.arena)); assert.ok(solid(yardArena()));
  }
});
test("the release shown in What's New has a version, title and player instructions",()=>{
  assert.match(release.version,/^RB\d+\.\d+/);
  assert.ok(release.title && release.notes.length && release.notes.every(row=>row.length===2 && row.every(x=>x.trim())));
});
test("a fast slide breaks through a hedge and a slow slide leaves it intact",{skip:MAP!=="city"},()=>{
  const b=props[0];
  for(const speed of [7,12]){
    const sim=new Sim(42,yardArena(),false,false),p=sim.addPlayer("Slider")!;
    Object.assign(p.move,{x:b.x,z:b.z-1.35,vz:speed,slideT:.4});
    sim.pushInput(0,{...input,jump:false,crouch:true}); sim.step();
    assert.equal(sim.smashed.has(b.smash!),speed>10);
  }
});
