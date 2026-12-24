import {test} from "node:test";
import assert from "node:assert/strict";
import {Sim,walled} from "../src/sim/sim.ts";
import {props} from "../src/sim/scene.ts";
import {kindOf,POCKETS} from "../src/sim/loot.ts";
import {Gym} from "./gym.ts";

test("each vent blocks, then a charged strike opens only that grate",()=>{
 const vents=props.filter(p=>p.smash!>=10000);
 assert.ok(vents.length);
 const sim=new Sim(97,undefined,false,false),p=sim.addPlayer("Tester")!;
 let seq=0;
 // Include the .9 second haymaker cooldown before winding up again.
 const run=(n:number)=>{for(let i=0;i<n;i++)sim.step()};
 for(const b of vents){
   const dx=b.w<b.d?1:0,dz=1-dx,yaw=Math.atan2(dx,dz);
   const blocked=()=>walled(sim.arena,b.x-dx*.45,b.z-dz*.45,b.x+dx*.45,b.z+dz*.45,.85);
   assert.ok(blocked());
   if(!seq){
     Object.assign(p.move,{x:b.x-dx*.92,z:b.z-dz*.92,y:0,yaw});
     sim.action(p.slot,{seq:++seq,k:"punch",c:0,yaw});run(55);
     assert.ok(blocked(),"a tap cannot break the vent");
   }
   Object.assign(p.move,{x:b.x-dx*.92,z:b.z-dz*.92,y:0,yaw,vx:0,vy:0,vz:0});
   sim.action(p.slot,{seq:++seq,k:"wind",c:1});run(50);
   sim.action(p.slot,{seq:++seq,k:"punch",c:1,yaw});run(80);
   assert.ok(sim.smashed.has(b.smash!),"vent "+JSON.stringify([b,p.heavySwing,p.move.x,p.move.z,p.move.y,p.punchCd,sim.smashed.size]));
   assert.equal(blocked(),false);
 }
 assert.equal(sim.smashed.size,vents.length);
 console.log(vents.length+" vents tested");
});
test("auto-pocket, equip, re-pack, full pocket fallback and oversized refusal",()=>{
 const g=new Gym(),p=g.sim.players.get(0)!,a=g.give(0,kindOf("spy_bug"));
 assert.deepEqual(p.pockets,[a.id]);
 g.do(0,{k:"pocket",item:1});g.run(2);assert.equal(p.held,a.id);
 g.do(0,{k:"pocket",item:0});g.run(2);assert.equal(p.held,0);
 while(p.pockets.length<POCKETS){const n=p.pockets.length;g.give(0,kindOf("panic_button"));assert.equal(p.pockets.length,n+1)}
 const b=g.give(0,kindOf("mystery_egg"));assert.equal(p.held,b.id);
 assert.equal(p.pockets.length,POCKETS);
 const h=new Gym(),bird=h.give(0,kindOf("tax_goose"));
 h.do(0,{k:"pocket",item:0});h.run(2);assert.equal(h.sim.players.get(0)!.held,bird.id);
});
