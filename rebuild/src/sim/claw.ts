import type {Sim,SimItem,SimPlayer} from "./sim.js";
import {toWorld,toPlan,type PlacedShop} from "./shops.js";
import {DECK} from "./toy.js";
export const SLING=1<<10,COST=4;
export const craneHome=()=>({owner:-1,u:9,v:10,y:5.94,phase:0,open:.28,grip:1});
export type CraneState=ReturnType<typeof craneHome>;
export const contents:[string,number,number][]=[["cuddle_cub",9,10],["windup_buddy",12,10],["cuddle_cub",13.36,11.6],["windup_buddy",8.6,12.7],["cuddle_cub",10.3,14],["windup_buddy",12.7,13.7]];
/** where the king bear sits in the cabinet (`emitShop` puts him there: his place in the plan is the chute he comes down) */
export const KING:[number,number]=[11,12];
/** (RB39.3) the places in the pen: a toy still stood in one can only be won. The host has `protectedItem`; this is the same thing for a player's own machine, so the card doesn't offer what E won't give */
export const penPlaces=(shop:PlacedShop):[number,number][]=>[...contents.map(([,u,v])=>toWorld(shop,u,v)),toWorld(shop,...KING)];
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const smooth=(t:number)=>{const k=clamp(t,0,1);return k*k*(3-2*k)};
export class Crane {
 state=craneHome();
 stock:SimItem[]=[];
 private dx=0;private dz=0;private du=0;private dv=0;private ax=0;private az=0;
 private swayX=0;private swayZ=0;private x=9;private z=10;
 private until=0;private start=0;private stepAt=0;private directionAt=0;
 private prize?:SimItem;private rider?:SimPlayer;
 private low=1.94;private slip=false;private result="";
 constructor(readonly shop:PlacedShop){}
 protectedItem(it:SimItem){
   return this.prize===it || (it.state===0 && !it.cart && it.x===it.homeX && it.z===it.homeZ && this.stock.includes(it));
 }
 private send(sim:Sim,message=""){
   const s=this.state,q=(v:number)=>Math.round(v*100)/100;
   sim.emit({t:"crane",...s,u:q(s.u),v:q(s.v),y:q(s.y),open:q(s.open),grip:q(s.grip),message});
 }
 private near(p:SimPlayer){
   const m=p.move;
   if(!p.connected||m.knockT>0||p.jailT>0||p.pushing||Math.abs(m.y-DECK)>.62)return false;
   const [u,v]=toPlan(this.shop,m.x,m.z);return Math.hypot(u-11,v-3.72)<1.49;
 }
 enter(sim:Sim,p:SimPlayer){
   if(this.state.owner>=0||!this.near(p))return;
   this.state.owner=p.slot;this.until=sim.tick+60*30;this.send(sim);
 }
 command(sim:Sim,p:SimPlayer,cmd:number){
   const s=this.state;
   if(s.owner!==p.slot||s.phase||!Number.isInteger(cmd))return;
   if(cmd===10){this.finish(sim);return}
   if(!this.near(p))return;
   if(cmd===9){this.start=sim.tick;s.phase=1;this.result="";this.send(sim);return}
   if(cmd>=0&&cmd<9){this.dx=cmd%3-1;this.dz=Math.floor(cmd/3)-1;this.directionAt=sim.tick}
 }
 private finish(sim:Sim){
   const message=this.result;
   this.prize=undefined;this.rider=undefined;this.dx=this.dz=this.ax=this.az=this.du=this.dv=this.swayX=this.swayZ=0;
   this.x=9;this.z=10;Object.assign(this.state,craneHome());this.send(sim,message);this.result="";
 }
 tick(sim:Sim){
   const s=this.state;if(s.owner<0)return;
   const p=sim.players.get(s.owner);
   if(!s.phase){
     if(!p||!this.near(p)||sim.tick>=this.until){this.finish(sim);return}
     if(sim.tick-this.directionAt>18)this.dx=this.dz=0;
     const speed=.062/Math.max(1,Math.hypot(this.dx,this.dz));
     const vx=(this.dx*speed-this.du)*.19,vz=(this.dz*speed-this.dv)*.19;
     this.du+=vx;this.dv+=vz;
     this.x=clamp(this.x+this.du,8.32,13.68);this.z=clamp(this.z+this.dv,9.65,14.24);
     // Damped pendulum under an accelerating carriage, integrated at the host's 60 Hz.
     this.ax=(this.ax-.024*this.swayX-vx)*.94;this.az=(this.az-.024*this.swayZ-vz)*.94;
     this.swayX+=this.ax;this.swayZ+=this.az;
     s.u=this.x+this.swayX;s.v=this.z+this.swayZ;
     s.grip=clamp(1-Math.hypot(this.du,this.dv)*7-Math.hypot(this.swayX,this.swayZ),.18,1);
   }else{
     const n=sim.tick-this.start;
     if(n===1){
       this.x=s.u;this.z=s.v;
       let dist=.75;
       for(const it of this.stock){
         if(!this.protectedItem(it)||it.state!==0)continue;
         const [a,b]=toPlan(this.shop,it.x,it.z),r=Math.hypot(a-s.u,b-s.v);
         if(r<dist){this.prize=it;dist=r}
       }
       this.low=this.prize===this.stock[0]?2.93:2.22;
     }
     if(n<=49){s.y=5.94-(5.94-this.low)*smooth(n/49)}
     if(n===49){
       s.phase=2;
       for(const other of sim.players.values()){
         if(other===p||!other.connected||other.jailT||other.pushing||other.move.y<.85||other.move.y>2.4)continue;
         const [a,b]=toPlan(this.shop,other.move.x,other.move.z);
         if(Math.hypot(a-s.u,b-s.v)<.68){this.rider=other;this.prize=undefined;break}
       }
       if(this.prize){
         const [a,b]=toPlan(this.shop,this.prize.x,this.prize.z);
         this.slip=Math.hypot(a-s.u,b-s.v)>.49*s.grip || s.grip<.48;
       }
     }
     if(n>=49)s.open=.28-.48*smooth((n-49)/13);
     if(n>=62){
       s.phase=3;s.y=this.low+(5.94-this.low)*smooth((n-62)/46);
       const travel=smooth((n-108)/62);
       if(n>=108)s.phase=4;
       s.u=this.x+(8.36-this.x)*travel;s.v=this.z+(8.01-this.z)*travel;
       if(this.prize&&this.slip&&n>=83){
         const a=this.prize;a.x=a.homeX;a.z=a.homeZ;a.y=a.homeY;a.moved=sim.tick;
         this.prize=undefined;this.result="Slipped! Centre the ring and let the cable settle.";
       }
       const [x,z]=toWorld(this.shop,s.u,s.v);
       if(this.prize){
         const it=this.prize;
         it.x=x;it.z=z;it.y=1+s.y-this.low;it.moved=sim.tick;
         if(n>=170){it.rest=false;it.vy=0;this.result="Prize downstairs! Grab it at the gold chute.";this.prize=undefined}
       }
       if(this.rider){
         const m=this.rider.move;
         if(this.rider.jailT||!this.rider.connected)this.rider=undefined;
         else {Object.assign(m,{x,z,y:s.y-1.93,vx:0,vy:0,vz:0,grounded:false});
           if(n>=170){m.vz=2;this.rider=undefined;this.result="Special delivery! One airborne bandit."}}
       }
     }
     if(n>=170)s.open=.28;
     if(n>=181){if(!this.result)this.result="Empty claw! Aim the ring under a prize.";this.finish(sim);return}
   }
   if(sim.tick-this.stepAt>=4){this.stepAt=sim.tick;this.send(sim)}
 }
}
