import {test} from "node:test";
import assert from "node:assert/strict";
import {Sim} from "../src/sim/sim.ts";
import {MAP,PLACED,YARD} from "../src/sim/scene.ts";
import {toWorld} from "../src/sim/shops.ts";
import {SLING,COST,penPlaces} from "../src/sim/claw.ts";
import {kindOf,LOOT} from "../src/sim/loot.ts";
const skip=MAP!=="city";
function setup(){
 const sim=new Sim(241,undefined,true,false),p=sim.addPlayer("Tester")!;
 const shop=PLACED.find(s=>s.plan.id==="bearly")!;
 const at=(u:number,v:number)=>{[p.move.x,p.move.z]=toWorld(shop,u,v);};
 const press=(what:string)=>sim.action(p.slot,{seq:p.actSeq+1,k:"spot",item:sim.spotAt.findIndex(x=>x.what===what)});
 return {sim,p,shop,at,press};
}

function play(){
 const run=setup(),{sim,p,at,press}=run;
 const cmd=(item:number)=>sim.action(p.slot,{seq:p.actSeq+1,k:"crane",item});
 const wait=(n:number)=>{for(let i=0;i<n;i++)sim.step()};
 const state=sim.crane!.state;
 const start=()=>{at(11,3.7);p.move.y=3.92;p.move.grounded=true;press("claw")};
 return {...run,cmd,wait,state,start};
}
test("Remote, downstairs and duplicate control attempts rejected, claw delivers a grabbable prize",{skip},()=>{
 const {sim,p,shop,at,press,cmd,wait,state,start}=play();
 const it=sim.crane!.stock[1];assert.equal(sim.canTake(p,it),false);
 press("claw");at(11,3.7);press("claw");assert.equal(state.owner,-1);
 start();assert.equal(state.owner,p.slot);
 const rival=sim.addPlayer("Rival")!;
 sim.action(rival.slot,{k:"crane",seq:1,item:9});assert.equal(state.phase,0);
 cmd(9);wait(75);assert.ok(it.y>1);
 cmd(9);wait(110);assert.equal(state.owner,-1);
 assert.equal(sim.canTake(p,it),true);
 const [x,z]=toWorld(shop,8.36,8.01);assert.ok(Math.hypot(it.x-x,it.z-z)<.35);
 wait(50);at(8.36,7.4);p.move.y=0;
 sim.action(p.slot,{seq:p.actSeq+1,k:"grab",item:it.id});wait(18);
 assert.ok(p.held===it.id||p.pockets.includes(it.id));
});
test("X/Z motion, swing, slip and early exit",{skip},()=>{
 const {sim,start,state,cmd,wait}=play();start();
 cmd(8);wait(8);assert.ok(state.u>9&&state.v>10&&state.grip<.7);
 cmd(9);wait(185);assert.equal(state.owner,-1);assert.ok(sim.crane!.stock.every(i=>!sim.canTake(sim.players.get(0)!,i)));
 start();cmd(10);assert.equal(state.owner,-1);
});
test("Claw lifts and releases an intruder",{skip},()=>{
 const {sim,shop,wait,cmd,start}=play();start();
 const other=sim.addPlayer("Intruder")!;
 [other.move.x,other.move.z]=toWorld(shop,9,10);other.move.y=1;
 cmd(9);wait(110);assert.ok(other.move.y>3.5);
 for(let seq=1;seq<=155;seq++){sim.pushInput(other.slot,{seq,mx:0,mz:0,yaw:0,pitch:0});sim.step()}
 assert.ok(other.move.grounded && other.move.y<1.5);
});
test("Sling requires four fabric and cannot charge twice",{skip},()=>{
 const {sim,p,at,press}=setup();at(19.7,4.7);
 p.mats.fabric=3;press("sling");assert.equal(p.gear&SLING,0);
 p.mats.fabric=8;sim.tick=60;press("sling");assert.equal(p.gear&SLING,SLING);
 sim.tick=120;press("sling");assert.equal(p.mats.fabric,4);assert.equal(p.matsUsed.fabric,4);
});
test("Bounce lane launches a grounded player",{skip},()=>{
 const {sim,p,at}=setup();at(3,10);p.move.grounded=true;sim.step();assert.ok(p.move.vy>5);
});

test("Two banked cubs salvage into exactly one sling",{skip},()=>{
 const {sim,p,at,press}=setup();
 const mat=YARD.scrapPad??YARD.forts[p.slot].mat; // (RB37: STEVE scraps)
 p.move.x=mat.x;p.move.z=mat.z;
 for(const id of [10001,10002]){
   p.bank.push({kind:kindOf("cuddle_cub"),serial:id,id});
   sim.action(p.slot,{seq:p.actSeq+1,k:"salvage",item:id});
 }
 const soft=2*LOOT[kindOf("cuddle_cub")].salvage.fabric!; assert.equal(p.mats.fabric,soft); p.move.x+=20; // (away from STEVE, who sews too)
 press("sling");assert.equal(p.mats.fabric,soft);
 at(19.7,4.7);press("sling");
 assert.equal(p.mats.fabric,soft-COST);assert.equal(p.gear&SLING,SLING);
});
test("(RB39.3) what a player's own machine calls 'in the pen' is what the host won't let them take, and a toy the claw has let go of isn't",{skip},()=>{
 const {sim,p,shop}=setup(),pen=penPlaces(shop),inPen=(i:{x:number;z:number})=>pen.some(([x,z])=>Math.abs(x-i.x)<.03&&Math.abs(z-i.z)<.03);
 assert.equal(pen.length,sim.crane!.stock.length);
 for(const it of sim.items)assert.equal(inPen(it),sim.crane!.protectedItem(it),LOOT[it.kind].id);
 const won=sim.crane!.stock[1];won.x+=1;assert.equal(inPen(won),false);assert.equal(sim.canTake(p,won),true);
});
