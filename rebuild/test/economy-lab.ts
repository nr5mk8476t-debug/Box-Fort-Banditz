// BFB_MAP=city node --import tsx rebuild/test/economy-lab.ts
import {LOOT,MATERIALS,kindOf,autoPocket,CARRY} from "../src/sim/loot.js";
import {makeRng} from "../src/sim/sim.js";
import {LOOT_SPAWNS as slots,MAP} from "../src/sim/scene.js";
import {vacancies,retailRoll,rollKind,flexible} from "../src/sim/stockroll.js";
import {contents} from "../src/sim/claw.js";
import {FORT,MATCH} from "../src/sim/tune.js";
import {CLOCK} from "../src/sim/clock.js";
if(MAP!=="city")throw Error("Set BFB_MAP=city");
const N=5000,shops=["rivet","bass","bowl","bearly"], totals:Record<string,number>={},seen=new Set<number>();
const add=(k:string,n=1)=>totals[k]=(totals[k]||0)+n/N;
const parts=(i:number)=>MATERIALS.reduce((a,m)=>a+(LOOT[i].salvage[m]||0)*MATCH.mats[m],0);
for(let seed=1;seed<=N;seed++){
 const rng=makeRng(seed^0x5e1f),empty=vacancies(slots,makeRng(seed^0x395a));
 const stock=shops.map(()=>[] as number[]);
 for(const s of slots){
  if(empty.has(s))continue;
  const i=s.dept?rollKind(s.dept,s.shop,s.cls??"low",rng):flexible(s)?retailRoll(s,slots,rng):s.kind;
  stock[shops.indexOf(s.shop)]?.push(i);
 }
 for(const [id] of contents)stock[3].push(kindOf(id));
 stock.forEach((a,j)=>{for(const i of a){
  seen.add(i);const l=LOOT[i];add(shops[j],l.cash);add(shops[j]+" count");add(l.carry,l.cash);add(l.carry+" count");
  if(l.rarity===4)add("legendary"); for(const m of MATERIALS)add(m,l.salvage[m]||0);
 }});
 const all=stock.flat();if(all.some(i=>LOOT[i].rarity===4))add("jackpot");
 for(const m of MATERIALS)if(!all.some(i=>LOOT[i].salvage[m]))add("missing "+m);
 for(const count of [1,2,4])for(const policy of ["sell","scrap","mixed"]){
  const rand=makeRng(seed^761),left=stock.map(a=>a.slice()),key=count+" "+policy;
  for(let t=0;t<3*count;t++){
   const j=(t+seed)%4, a=left[j], sample:number[]=[];
   while(a.length&&sample.length<7)sample.push(a.splice(Math.floor(rand()*a.length),1)[0]);
   const value=(i:number)=> (policy==="scrap"?parts(i):policy==="sell"?LOOT[i].cash:Math.max(parts(i),LOOT[i].cash))*CARRY[LOOT[i].carry].speed;
   sample.sort((x,y)=>value(y)-value(x));let hands=false,pockets=0;
   for(const i of sample){
    if(autoPocket(i)&&pockets<4)pockets++;else if(!hands)hands=true;else{a.push(i);continue}
    if(policy==="sell"||policy==="mixed"&&LOOT[i].cash>=parts(i))add(key+" cash",LOOT[i].cash/count);
    else for(const m of MATERIALS)add(key+" units",(LOOT[i].salvage[m]||0)/count);
   }
  }
 }
}
for(const c of [1,2,4]){
 const n=totals[c+" sell cash"];totals[c+" per minute"]=n*60/CLOCK.day;
 FORT.cost.slice(1).forEach((v,i)=>totals[c+" trips L"+(i+2)]=Math.ceil(v*3/n));
}
console.log(JSON.stringify(Object.fromEntries(Object.entries(totals).map(([k,v])=>[k,+v.toFixed(4)]))));
console.log([...seen].map(i=>LOOT[i].id).sort().join(","));
