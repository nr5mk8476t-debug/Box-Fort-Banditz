import {test} from "node:test";
import assert from "node:assert/strict";
import {Sim} from "../src/sim/sim.ts";
import {LOOT,MATERIALS,kindOf} from "../src/sim/loot.ts";
import {YARD} from "../src/sim/scene.ts";
test("trade IDs are seat-bound, atomic and never fall back to the first row",()=>{
 const sim=new Sim(42),p=sim.addPlayer("A")!,other=sim.addPlayer("B")!;
 const kinds=["guitar","cuddle_cub","tax_goose","box_of_screws"].map(kindOf);
 p.bank=kinds.map((kind,i)=>({kind,id:i+1,serial:1000+i}));
 const pad=YARD.sellPad;let seq=0;
 const send=(k:"sell"|"salvage"|"favourite",ids?:number[],confirm=false)=>sim.action(0,{seq:++seq,k,ids,confirm});
 Object.assign(p.move,{x:pad.x,z:pad.z});Object.assign(other.move,{x:pad.x,z:pad.z});
 sim.action(1,{seq:1,k:"sell",ids:[1]});
 send("sell");send("sell",[]);send("sell",[0]);send("sell",[1,1]);send("sell",[2,99]);send("sell",[3]);send("salvage",[2]);
 send("favourite",[1]);send("sell",[1,2]);assert.equal(p.bank[0].favourite,true);
 assert.equal(sim.ledger.length,0);assert.equal(other.cash,0);
 send("sell",[1,4],true);send("sell",[1,4],true);
 assert.deepEqual(p.bank.map(r=>r.id),[2,3]);assert.equal(p.cash,LOOT[kinds[0]].cash+LOOT[kinds[3]].cash);
 const home=YARD.scrapPad??YARD.forts[0].mat;Object.assign(p.move,{x:home.x,z:home.z});
 send("sell",[2]);send("salvage",[1,2]);send("salvage",[2,3]);assert.equal(p.bank.length,2);
 p.move.knockT=1;send("salvage",[2],true);assert.equal(p.bank.length,2);p.move.knockT=0;
 send("salvage",[2,3],true);send("salvage",[3],true);
 for(const m of MATERIALS)assert.equal(p.mats[m],(LOOT[kinds[1]].salvage[m]??0)+(LOOT[kinds[2]].salvage[m]??0));
 assert.equal(p.bank.length,0);assert.equal(sim.ledger.length,4);
});
test("every priced item has valid economic fields",()=>{
 assert.equal(MATERIALS.length,6);
 for(const d of LOOT){
  assert.ok(Number.isSafeInteger(d.cash)&&d.cash>=0&&d.rarity>=0&&d.rarity<=4,d.id);
  for(const [key,n] of Object.entries(d.salvage))assert.ok(MATERIALS.some(m=>m===key)&&Number.isSafeInteger(n)&&n>=0,d.id);
 }
});
import {Match} from "./harness.ts";
test("110ms: private favourites, replicated shelf, replay and stale batch safety",()=>{
 const m=new Match(455),a=m.join("A",55),b=m.join("B",55);m.seconds(1);
 const sim=m.host.sim,p=sim.players.get(0)!;
 Object.assign(p.move,{x:YARD.sellPad.x,z:YARD.sellPad.z});
 const kind=kindOf("guitar");
 p.bank.push({kind,id:123,serial:901},{kind,id:124,serial:902});p.invRev++;sim.stashRev++;m.seconds(.5);
 assert.deepEqual(b.stash[0],[kind,kind]);assert.equal(b.inv.bank.length,0);
 a.act("favourite",123);m.seconds(.5);assert.equal(a.inv.bank[0].favourite,true);
 a.trade("sell",[123,124],false);m.seconds(.5);assert.equal(a.inv.cash,0);
 a.trade("sell",[123],true);a.trade("sell",[123,124],true);m.seconds(.5);
 assert.equal(a.inv.cash,LOOT[kind].cash);assert.deepEqual(a.inv.bank.map(r=>r.id),[124]);
 assert.deepEqual(b.stash[0],[kind]);assert.equal(sim.ledger.length,1);assert.deepEqual(m.problems,[]);
});
