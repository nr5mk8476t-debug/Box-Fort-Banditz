import {test} from "node:test";
import assert from "node:assert/strict";
import {Sim,walled} from "../src/sim/sim.ts";
import {props,MAP,LOOT_SPAWNS} from "../src/sim/scene.ts";
import {LOOT,kindOf,POCKETS} from "../src/sim/loot.ts";
import {retailRoll,rollRarity,specials} from "../src/sim/stockroll.ts";
import {Gym} from "./gym.ts";
import {procLoot} from "../src/render/proc.ts";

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
test("different pads per seed, reproducible rolls, no guaranteed legendary",{skip:MAP!=="city"},()=>{
 const stock=(seed:number)=>new Sim(seed).items.filter(i=>i.display).map(i=>[i.homeX,i.homeZ,i.kind]);
 const shop=new Sim(188),it=shop.items.find(i=>i.display)!;
 const held=shop.items.find(i=>i.display && i!==it)!;
 const before=[held.serial,held.kind], old=it.serial;
 it.sold=true;it.state=2;
 assert.equal(shop.restockShops(),1);
 assert.notEqual(it.serial,old);
 assert.deepEqual([held.serial,held.kind],before);
 const a=stock(1);assert.ok(a.length>30);assert.deepEqual(a,stock(1));
 assert.notDeepEqual(a.map(i=>i.slice(0,2)),stock(2).map(i=>i.slice(0,2)));
 for(const id of specials) assert.ok(procLoot(LOOT[id].id));
 for(const l of LOOT_SPAWNS) if(!l.dept)assert.ok(LOOT[l.kind].rarity<4);
 const pad=LOOT_SPAWNS.find(s=>s.shop==="bearly"&&!s.centre)!;
 assert.equal(LOOT[retailRoll(pad,LOOT_SPAWNS,()=>.999999)].cash,2600);
 for(const [cls,n] of [["low",1],["mid",4],["high",10]] as const){
   let count=0;for(let i=0;i<10000;i++)if(rollRarity(cls,(i+.5)/10000)===4)count++;
   assert.equal(count,n);
 }
});