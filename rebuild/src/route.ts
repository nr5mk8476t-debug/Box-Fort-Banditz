import { PLACED, YARD } from './sim/scene.js'
import { toWorld, toYaw } from './sim/shops.js'
import { FORT_MAX, fortBuild, shelfSized } from './sim/forts.js'
import { LOOT,kindOf } from './sim/loot.js'
import { forkliftWorld } from './sim/sim.js'
import { CLOCK } from './sim/clock.js'
import { ItemState } from './sim/sim.js'
import { hauled } from './sim/haul.js'
import type { HostSession } from './net/host.js'
import type { ClientSession,RawInput } from './net/client.js'

export const stops=['Central marketplace','Busy streets','Rivet Hardware','Bass & Disorder','Bowl Movement','Absolute chaos','In and out of the shops','Round the clock tower','Police, heavy loot, after dark']
type Bot={s:ClientSession;script:Partial<RawInput>|null}
export function route(host:HostSession,player:ClientSession,bots:Bot[]){
 const sim=host.sim, clients=[player,...bots.map(b=>b.s)]
 if(sim.players.size!==4||YARD.forts.length!==4)throw Error('Four players and forts required')
 const shops=['rivet','bass','bowl'].map(id=>PLACED.find(p=>p.plan.id===id)!)
 if(shops.some(s=>!s))throw Error('Missing shop')
 const loot=LOOT.map((_,i)=>i).filter(i=>i>0)
 const stash=YARD.forts.map((f,i)=>{
  sim.setFort(i,FORT_MAX)
  const slots=fortBuild(FORT_MAX,i,f).slots
  return [true,false].flatMap(small=>{
   const kinds=loot.filter(k=>shelfSized(k)===small)
   return (small?slots.small:slots.big).map((_,j)=>kinds[(j+i)%kinds.length])
  })
 })
 const music=player.spotAt.map((s,n)=>({...s,n})).filter(s=>s.shop===PLACED.indexOf(shops[1])&&s.y===0)
 const instruments=music.filter(s=>s.kind==='play')
 const amp=music.find(s=>s.kind==='amp')
 if(!amp||!instruments.length)throw Error('Music shop incomplete')
 const placed=new Set<string>()
 const once=(key:string,fn:()=>void)=>{if(!placed.has(key)){placed.add(key);fn()}}
 function warp(slot:number,x:number,z:number,yaw:number){
  const pose={x,z,y:0,vx:0,vy:0,vz:0,yaw,pitch:0}
  Object.assign(sim.players.get(slot)!.move,pose)
  Object.assign(clients[slot].me,pose)
 }
 function hand(slot:number,id:string,angle:number){
  const p=sim.players.get(slot)!
  const it=sim.addItem(kindOf(id),p.move.x+.6*Math.sin(angle),.25,p.move.z+.6*Math.cos(angle))
  it.moved=sim.tick
  clients[slot].act('grab',it.id)
 }
 let lastStash=-1
 return (seconds:number)=>{
  if(player.stashRev!==lastStash){
   player.stash=stash
   lastStash=++player.stashRev
  }
  const i=Math.min(stops.length-1,Math.floor(seconds/20)), t=seconds-20*i
  let camera:number[]|null=null, yaw=0,pitch=-.08
  const input:Partial<RawInput>={}
  if(i===0){
   const a=t*.137,r=85-t*3.7
   camera=[Math.sin(a)*r,57-t*2.52,Math.cos(a)*r,0,1,Math.max(0,t-15)*-4,68]
  }else if(i===1){
   once('street',()=>warp(0,5.6,-110,0))
   if(t>=8)once('corner',()=>warp(0,0,-39,Math.PI/2))
   if(t>=13)once('avenue',()=>warp(0,45,5.4,Math.PI/2))
   yaw=Math.PI/2*Math.min(1,Math.max(0,(t-7.6)*2.5))
   Object.assign(input,{mz:1,sprint:true,jump:t>2&&t<2.28||t>15&&t<15.3,crouch:t>5&&t<5.7||t>17&&t<17.3})
  }else if(i<=4){
   const shop=shops[i-2], u=shop.plan.doors[0].at
   const at=(u:number,v:number,a=0)=>{yaw=toYaw(Math.sin(a),Math.cos(a),shop);warp(0,...toWorld(shop,u,v),yaw)}
   once('entry'+i,()=>at(u,-3))
   yaw=toYaw(0,1,shop)
   input.mz=t<2.4?.82:0
   if(i===2){
    if(t>=2.4&&t<12){input.mz=t<7?.6:0;yaw+=Math.sin((t-2.4)*1.4)*1.18;pitch=-.26}
    if(t>=7)once('shelf',()=>at(10,9,Math.PI/2))
    if(t>=7.6)once('drill',()=>hand(0,'power_drill',yaw))
    if(t>=9)once('throw',()=>player.throwIt(.8,yaw,.1))
    if(t>=12){
     const fork=forkliftWorld(sim.tick)!
     once('fork',()=>warp(0,fork.x,fork.z,fork.yaw))
     camera=[fork.x+5,3.4,fork.z+4,fork.x,1,fork.z,66]
    }
   }else if(i===3){
    if(t>=2.4&&t<16){
     const j=Math.floor((t-2.4)/3.4)
     const spot=j===3?amp:instruments[j%instruments.length]
     once('music'+j,()=>warp(0,spot.x,spot.z,spot.yaw))
     yaw=toYaw(spot.what==='keys'?-1:1,.12,shop)+.55*Math.sin(t*2)
     pitch=-.32
     if(t>3+j*3.4)once('play'+j,()=>player.act('spot',spot.n))
    }else if(t>=16){
     once('exit',()=>at(7,5,Math.PI));yaw=toYaw(0,-1,shop);input.mz=.8
    }
   }else if(t>=2.4){
    const j=Math.floor((t-2.4)/4.4),u=[12,10,4,2][j]
    once('lane'+j,()=>at(u,10.7))
    pitch=-.17+.11*Math.sin(t*1.4)
    if(t>3+4.4*j)once('ball'+j,()=>hand(0,'bowling_ball',yaw))
    if(t>4+4.4*j)once('roll'+j,()=>player.throwIt(.65,yaw,-.16))
   }
  }else if(i===6){
   // (RB27.1) THE STREAMING STOP: a bandit busy in each of four different shops at once (the host's worst case), while the
   // camera sweeps down out of the sky to one door after another at 13 m/s, flat-out running speed: every shop's inside
   // has to load on the way in, and the one before it is let go
   const four=['rivet','bass','bowl','bearly'].map(id=>PLACED.find(p=>p.plan.id===id)!).filter(Boolean)
   once('spread',()=>{clients.forEach((_,j)=>{const s=four[j%four.length];warp(j,...toWorld(s,s.plan.W/2,s.plan.D/2),0)});bots.forEach((b,j)=>b.script={yaw:j,mz:1,sprint:true})})
   bots.forEach((b,j)=>{if(b.script)b.script={yaw:t*(1.1+j*.3),mz:1,sprint:true}})
   const r=Math.floor(t/2);once('mess'+r,()=>{const j=1+r%3;if(r%2)clients[j].throwIt(.7,t,.1);else hand(j,'power_drill',t)})
   Object.assign(input,{mz:.6});yaw=t*1.3
   const k=Math.min(four.length-1,Math.floor(t/5)),s=four[k],away=65-(t%5)*13
   const door=toWorld(s,s.plan.doors[0].at,-1.5-away),into=toWorld(s,s.plan.doors[0].at,4)
   camera=[door[0],1.8+away*.42,door[1],into[0],1.4,into[1],78]
  }else if(i===8){
   // (RB39.5) NIGHT, and everything the police do at once: an evidence room with every place in it full; then a grand piano hauled down a street of shops with a squad after you; then along the small shops with their lamps on
   const st=PLACED.find(p=>p.plan.id==='police')!
   once('dusk',()=>{if(!CLOCK.rounds)CLOCK.day=Math.max(5,sim.tick/60-2);bots.forEach(b=>b.script={mz:0})
    const l=sim.items.filter(it=>it.slot&&it.state===ItemState.World&&!it.held),big=l.filter(it=>hauled(it.kind)).slice(0,8),little=l.filter(it=>!hauled(it.kind)).slice(0,16)
    for(let k=0;k<4;k++){const s=1+k%3,p=sim.players.get(s)!;p.jailT=0;p.gear=p.owned=1<<(k%3);p.held=0;p.pockets=[...big.splice(0,2),...little.splice(0,4)].map(it=>{it.state=ItemState.Pocket;it.owner=s;it.rest=false;return it.id});sim.bust(s,0)}})
   if(t<7){const a=-.9+t*.26,[x,z]=toWorld(st,17.6+Math.sin(t*.5)*1.5,19.2),[tx,tz]=toWorld(st,17.6+Math.cos(a)*8,18+Math.sin(a)*8);once('visit',()=>warp(0,...toWorld(st,15.6,17.8),0));camera=[x,1.6,z,tx,1.1,tz,86]}
   else if(t<14){
    once('piano',()=>{warp(0,5.6,-110,0);const p=sim.players.get(0)!,it=sim.addItem(kindOf('grand_piano'),5.6,0,-108.6);it.moved=sim.tick;clients[0].act('grab',it.id);p.heat=5;p.callAt=0;p.invRev++
     sim.cops.list.filter(c=>c.car<0).slice(0,5).forEach((c,k)=>{c.x=4.4+k*.8;c.z=-133-k*2;c.mode=2;c.target=0;c.t=0;c.route=[];c.ask=null;c.moved=sim.tick})})
    input.mz=1;yaw=0;pitch=-.12
   }else{const s=['tock','stan','crust'].map(id=>PLACED.find(p=>p.plan.id===id)!)[Math.min(2,Math.floor((t-14)/2))],q=((t-14)%2)/2,[x,z]=toWorld(s,s.plan.doors[0].at-5+q*7,-4.2),[tx,tz]=toWorld(s,s.plan.doors[0].at+q*2,2);camera=[x,1.7,z,tx,1.9,tz,82]}
  }else if(i===7){
   // (RB28) THE SQUARE AT EYE LEVEL: a bandit at every merchant, you walk right round the tower between them, then look out over
   // the forts of loot
   const pads=[YARD.sellPad,YARD.scrapPad??YARD.sellPad,YARD.buildPad??YARD.sellPad,YARD.buyPad??YARD.sellPad]
   once('counters',()=>{pads.forEach((p,j)=>{if(j)warp(j,p.x,p.z,Math.atan2(-p.x,-p.z))});bots.forEach(b=>b.script={mz:0});warp(0,3,12,0)})
   const a=t/14*Math.PI*2,x=Math.sin(a)*13,z=Math.cos(a)*13
   if(t<14)camera=[x,1.6,z,Math.sin(a+.7)*4,3.4,Math.cos(a+.7)*4,90]
   else camera=[Math.sin(t)*3+9,1.6,-22+(t-14)*1.5,-6,4,4,90]
   const r=Math.floor(t/1.5);once('poke'+r,()=>{const j=1+r%3;if(r%2)clients[j].punch(t);else hand(j,'power_drill',t)})
  }else{
   const k=Math.floor(t/5),beat=t%5
   once('brawl'+k,()=>{
    clients.forEach((_,j)=>warp(j,j<2?-1:1,14+(j%2)*(j===3?5:1.25),j%2?Math.PI:0))
    hand(2,k%2?'power_drill':'arcade_cabinet',0)
   })
   bots.forEach((b,j)=>b.script={yaw:j===1?0:Math.PI,mz:j===2&&k%2===1&&beat<1.5?1:0,sprint:true,crouch:j===2&&k%2===1&&beat>.38&&beat<.7})
   if(beat>1.2)once('toss'+k,()=>clients[2].throwIt(.9,0,.08))
   const r=Math.floor(t*1.6)
   once('hit'+r,()=>clients[r%2].punch(r%2?Math.PI:0,r%3===0))
   camera=[Math.sin(t*.62)*6,2.5,15+Math.cos(t*.62)*6,0,1,15,68]
  }
  return {camera,input,yaw,pitch}
 }
}