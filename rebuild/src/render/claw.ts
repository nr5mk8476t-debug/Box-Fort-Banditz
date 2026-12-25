import * as T from "three";
import {Geo,trs,withInk,inkLast,farAway,LINE_GONE} from "./geo.js";
import {DECK as H, shelves, rails, slabs} from "../sim/toy.js";
import {toWorld,type PlacedShop} from "../sim/shops.js";
import {Picture} from "./picture.js";
import type {CraneState} from "../sim/claw.js";

const red=0xc32238, scarlet=0xf03a36, ink=0x251927, gold=0xffb632, butter=0xffedaf, aqua=0x18898a, green=0x65bd55, cream=0xffedd3, navy=0x19334c;
const colors=[red,0x558fcb,gold,0x8a61b2,green,0xed7992,0x3bc6b7,0xf48436];
const cube=new T.BoxGeometry().toNonIndexed(), sphere=new T.SphereGeometry(.5,9,6).toNonIndexed(),ball=new T.IcosahedronGeometry(.5,0).toNonIndexed(),pipe=new T.CylinderGeometry(.5,.5,1,10).toNonIndexed();
const titles=["ROBO RUMBLE","DINO DASH","BOX FORT BANDITZ","BOLT BOT","SKY RACERS","CUDDLE CLUB","STAR PILOT","JUNKYARD RACERS","MOON QUEST","PIXEL PALS","FORT BUILDER","TURBO TRUCKS"];
// A single shared atlas for hundreds of box faces, shelf tickets and signs.
function artwork(){
 const canvas=document.createElement("canvas");canvas.width=2048;canvas.height=2048;
 const ctx=canvas.getContext("2d")!, slots=new Map<string,number[]>();
 const hex=(n:number)=>"#"+n.toString(16).padStart(6,"0");
 const rect=(x:number,y:number,w:number,h:number,c:number)=>{ctx.fillStyle=hex(c);ctx.fillRect(x,y,w,h)};
 const text=(s:string,x:number,y:number,size:number,c:number,width:number,edge=0)=>{
   ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="1000 "+size+"px Bungee, Impact, sans-serif";ctx.lineJoin="round";
   if(edge){ctx.lineWidth=edge;ctx.strokeStyle=hex(ink);ctx.strokeText(s,x,y,width)}
   ctx.fillStyle=hex(c);ctx.fillText(s,x,y,width);
 };
 let boxes=0,labels=0;
 function label(s:string,bg=navy,fg=butter,kind=-1){
   const key=s+"|"+bg+"|"+fg+"|"+kind;
   if(slots.has(key))return slots.get(key)!;
   const w=kind>=0?256:512,h=kind>=0?256:128;
   // Reserve two rows for the twelve square covers. Stack short signs at their true height.
   const i=kind>=0?boxes++:labels++, per=2048/w;
   const x=i%per*w,y=(kind>=0?0:512)+Math.floor(i/per)*h;
   if(y+h>(kind>=0?512:2048))throw new Error("Toy atlas exhausted");
   ctx.save();ctx.translate(x,y);
   rect(0,0,w,h,ink);rect(5,5,w-10,h-10,bg);
   if(kind>=0){
     ctx.save();ctx.translate(128,154);
     for(let i=0;i<12;i++){ctx.rotate(Math.PI/6);ctx.fillStyle="#ffffff30";ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-18,-98);ctx.lineTo(7,-98);ctx.fill()}
     ctx.restore();
     const c=colors[(kind+3)%8];
     const shape=(x:number,y:number,w:number,h:number,c:number)=>{rect(x-4,y-4,w+8,h+8,ink);rect(x,y,w,h,c)};
     if(kind%3===0){
       shape(106,75,43,12,red);shape(67,89,122,63,c);shape(86,154,85,53,c);
       for(const a of [0,1]){shape(88+57*a,106,20,21,butter);shape(51+a*133,155,20,43,gold);shape(87+50*a,209,28,17,ink)}
       rect(109,172,42,12,gold);
     }else if(kind%3===1){
       shape(76,96,94,44,c);shape(40,136,175,54,c);rect(94,100,60,31,cream);shape(48,175,42,33,ink);shape(155,175,42,33,ink);rect(48,147,155,8,butter);
     }else{
       for(const [x,y,r] of [[76,106,30],[180,106,30],[128,151,68],[128,177,32],[102,142,7],[154,142,7],[128,166,10]]){
         ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=hex(r<20?ink:r===32?cream:c);ctx.fill();ctx.strokeStyle=hex(ink);ctx.lineWidth=5;ctx.stroke()
       }
     }
     text(s,128,39,36,butter,234,8);rect(8,230,240,17,ink);text("★   ★   ★      "+(kind+3)+"+",129,238,12,cream,220);
   } else {rect(10,10,w-20,4,fg);rect(10,h-14,w-20,4,fg);text(s,w/2,h/2+3,s.length>10?76:84,fg,w-38,fg===ink?0:7)}
   ctx.restore();
   const slot=[(x+2)/2048,1-(y+h-2)/2048,(x+w-2)/2048,1-(y+2)/2048];slots.set(key,slot);return slot;
 }
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
 return {mat,label,done:(x:number,z:number)=>new Picture(canvas,mat,x,z)}; // (once every label is painted)
}
export function buildClaw(scene:T.Scene,shop:PlacedShop,paint:T.Material){
 const [x,z]=toWorld(shop,0,0),root=new T.Group();root.position.set(x,0,-z);scene.add(root);
 const outside=new T.Group(),inside=new T.Group(),upper=new T.Group(),machine=new T.Group();root.add(outside,inside,upper,machine);
 const atlas=artwork();
 let g=new Geo(),flat=new Geo(),pts:number[]=[],uv:number[]=[];
 function bake(target:T.Object3D,w=.023){
   if(g.triangles) target.add(new T.Mesh(inkLast(withInk(g.build(),w)),paint));
   if(flat.triangles)target.add(new T.Mesh(flat.build(),paint));
   if(pts.length){const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pts,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));target.add(new T.Mesh(geo,atlas.mat))}
   g=new Geo();flat=new Geo();pts=[];uv=[];
 }
 const shade=new T.Color();
 function part(shape:T.BufferGeometry,u:number,v:number,y:number,w:number,h:number,d:number,c:number,rz=0,rx=0,ry=0,plain=false,glow=false){
   (plain?flat:g).add(shape,trs(-u,y,v,rx,ry,rz,w,h,d),{color:shade.setHex(c),alpha:glow?0:1,flat:true});
 }
 const b=(u:number,v:number,y:number,w:number,h:number,d:number,c:number,rot=0,plain=false)=>part(cube,u,v,y,w,h,d,c,rot,0,0,plain);
 const o=(u:number,v:number,y:number,w:number,h:number,d:number,c:number,plain=false)=>part(sphere,u,v,y,w,h,d,c,0,0,0,plain);
 const dot=(u:number,v:number,y:number,r:number,c:number)=>part(ball,u,v,y,r,r,r,c,0,0,0,true,true);
 function card(u:number,v:number,y:number,w:number,h:number,s:string,bg=navy,fg=butter,face=0,kind=-1){
   const [l,t,r,a]=atlas.label(s,bg,fg,kind);
   for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
     pts.push(-u-i*w*.5*Math.cos(face),y+j*h*.5,v+i*w*.5*Math.sin(face));uv.push(i<0?l:r,j<0?t:a);
   }
 }
 const pi=Math.PI;
 function bear(u:number,v:number,y:number,k:number,c:number,head=false){
   const p=(dx:number,dz:number,dy:number,w:number,h:number,d:number,color:number)=>o(u+dx*k,v+dz*k,y+dy*k,w*k,h*k,d*k,color,k<.65);
   if(!head){p(0,0,-.57,.76,.84,.61,c);p(0,-.27,-.58,.45,.51,.16,cream)}
   for(const a of [-1,1]){
     p(a*.38,0,.29,.35,.38,.3,c);p(a*.38,-.12,.29,.2,.22,.1,0xffbc76);
     if(!head){p(a*.365,0,-.53,.25,.5,.3,c);p(a*.23,-.13,-.94,.32,.25,.42,c)}
   }
   p(0,0,0,1,.83,.72,c);p(0,-.31,-.105,.52,.33,.22,cream);p(0,-.426,-.05,.16,.11,.1,ink);
   for(const a of [-1,1]){
     p(a*.19,-.33,.05,.084,.105,.07,ink);p(a*.12,-.34,-.385,.28,.2,.15,red);
     if(k>1)b(u+a*.195*k,v-.34*k,y+.137*k,.19*k,.04*k,.04*k,ink,-a*.33);
   }
   p(0,-.39,-.38,.13,.13,.12,scarlet);
 }
 function robot(u:number,v:number,y:number,s:number,c:number){
  const box=(a:number,h:number,w:number,d:number,l:number,col:number,z=0)=>b(u+s*a,v+s*z,y+s*h,s*w,s*d,s*l,col,0,s<.5);
  box(0,.45,.53,.46,.4,c);box(0,.84,.68,.4,.45,c);box(0,.46,.35,.15,.03,gold,-.21);
  for(const a of [-1,1]){box(.15*a,.88,.111,.12,.07,butter,-.235);box(a*.34,.43,.14,.36,.21,red);box(a*.17,.12,.2,.22,.32,navy)}
  box(0,1.12,.04,.17,.04,ink);dot(u,v,y+1.23*s,s*.13,scarlet);
 }
 function rocket(u:number,v:number,y:number,k:number){
  o(u,v,y,.64*k,1.52*k,.64*k,cream);o(u,v,y+.56*k,.53*k,.62*k,.53*k,red);
  for(const a of [-1,1])b(u+a*.31*k,v,y-.51*k,.2*k,.6*k,.2*k,red,-a*.4);
  o(u,v-.29*k,y+.12*k,.38*k,.38*k,.14*k,gold);o(u,v-.37*k,y+.12*k,.25*k,.25*k,.09*k,navy)
 }
 function carton(u:number,v:number,y:number,k:number){
  b(u,v,y+k*.41,k,k*.82,k*.86,0xc78b4f);b(u,v,y+k*.83,k*.18,.025,k*.87,0xf6c980,0,true);
  card(u,v-k*.438,y+k*.39,k*.74,k*.33,"RESTOCK",0xf6c980,ink)
 }
 // Red brick, shopfront glazing, two rows of showcases.
 for(const y of [3.64,8.34])b(11,0,y,22.5,1,.6,0x98382b);
 for(const u of [.42,8.84,13.16,21.58])b(u,0,5.73,1.1,5.2,.62,0x98382b);
 for(const u of [11])b(u,0,6.08,3.55,4.3,.45,0x87322c);
 for(const y of [3.18,4.24,7.82,8.72])b(11,-.39,y,22.7,.17,.57,red);
 for(let j=0;j<6;j++)for(let n=0;n<24;n++)b(.24+n*.936+(j%2)*.35,-.317,8.01+j*.124,.88,.097,.04,[0xb64c36,0xa43b2b,0x92332b][(j+n)%3],0,true);
 for(const side of [-1,1])b(11+side*11.13,10,5.97,.32,5.6,20.6,0x9d372e);
 b(11,20.17,5.97,22,.31+5.3,.34,0xa64432);
 b(11,10,8.82,22.6,.24,20.6,0x63332c);
 for(const u of [.45,8.96,13.04,21.55]){
   b(u,-.47,4.1,.47,8.2,.54,aqua);b(u,-.51,.33,.66,.68,.72,red);
   for(const h of [2.92,3.38,7.63])b(u,-.52,h,.68,.22,.74,gold)
 }
 const glass=new T.MeshBasicMaterial({transparent:true,opacity:.135,color:0x83e6ff,side:T.DoubleSide,depthWrite:false});
 const pane=new T.PlaneGeometry();
 function windowPane(group:T.Group,u:number,v:number,y:number,w:number,h:number,angle=0){
   const m=new T.Mesh(pane,glass);m.position.set(-u,y,v);m.scale.set(w,h,1);m.rotation.y=angle;group.add(m)
 }
 for(const u of [4.86,17.14]){
   for(const [y,h] of [[1.8,2.6],[6,3.52]]){
     windowPane(outside,u,-.39,y,8,h);
     for(let i=-2;i<=2;i++)b(u+i*1.97,-.45,y,.09,h,.16,aqua);
     b(u,-.42,y-h/2,8.2,.18,.39,aqua);
     b(u,.24,y-h/2+.08,8,.14,1.18,red);
     for(let i=-3;i<=3;i++){
       const a=u+i*1.08,base=y-h/2+.17;
       if(i===0)rocket(a,.28,base+.95,1.1);
       else if(i%2===0)bear(a,.26,base+.97,.9,0xc4793c);
       else robot(a,.24,base,i===1?1.32:.94,colors[i+4]);
     }
   }
   for(let i=0;i<12;i++){
    const a=u+(i-5.5)*.68,c=i%2?cream:scarlet;
    part(cube,a,-1,3.31,.685,.12,1.75,c,0,-.41,0,true);
    o(a,-1.78,2.98,.69,.5,.19,c,true);
   }
   b(u,-.34,.25,8,.5,.25,red);
   for(const d of [-2,2])card(u+d,-.6,1.16,1.03,.45,d<0?"$9.99":"$19.99",gold,ink)
 }
 b(11,-.91,4.36,11.2,1.98,.76,red);
 card(11,-1.315,4.37,10.96,1.87,"BEARLY LEGAL",0x991e2d,0xffcf55);
 for(const y of [3.37,5.34])for(let i=0;i<23;i++)dot(5.65+i*.486,-1.37,y,.155,butter);
 bear(11,-.88,6.76,3.62,0xad6434,true);
 for(const a of [-1,1]){
   o(11+a*2.06,-1.25,5.48,1.36,.94,.98,0xb67845);
   for(let i=-1;i<=1;i++)o(11+a*2.06+i*.33,-1.61,5.44,.35,.46,.5,0xe8a165);
   b(11+a*1.77,-.58,1.39,.16,2.8,.28,red);
   b(11+a*1.65,-.72,1.07,.07,.61,.11,gold)
 }
 card(11,-1.01,2.99,2.45,.69,"TOYS",red,gold);
 function gumball(u:number,v:number){
   b(u,v,.42,.56,.84,.56,scarlet);b(u,v-.31,.53,.31,.28,.12,navy);
   for(let i=0;i<42;i++){const t=i*2.4,l=i/42*2-1,r=.39*Math.sqrt(1-l*l);dot(u+Math.sin(t)*r,v+Math.cos(t)*r,1.23+l*.39,.155,colors[i%8])}
   o(u,v,1.67,.68,.18,.68,red);dot(u,v,1.83,.19,gold)
 }
 gumball(8.62,-.94);gumball(13.38,-.94);
 carton(1.2,-1.08,0,.86);carton(2.14,-.94,0,.67);
 b(17.2,-1,.18,2.33,.33,.91,red);o(17.2,-1,.89,2.35,.83,.85,cream);o(16.26,-1,.89,.74,.75,.75,scarlet);o(17,-1.38,.95,.47,.47,.13,navy);
 bake(outside,.032);

 // Interior kit: the same printed stock on facing and side aisles.
 function bookcase(u:number,v:number,w:number,d:number,h:number,y:number,n:number){
   const side=d>w,L=Math.max(w,d),D=Math.min(w,d),x=u+w/2,z=v+d/2;
   // Open toy bays alternate with boxed games. All parts share the floor's static batch.
   const family=n%5;
   const rows=family===0?Math.max(2,Math.floor(h/.56)):Math.max(1,Math.floor(h/.88)),dh=h/rows;
   const span=(a:number,bz:number,cy:number,ww:number,hh:number,dd:number,c:number)=>b(x+(side?bz:a),z+(side?a:bz),y+cy,side?dd:ww,hh,side?ww:dd,c,0,true);
   span(0,0,h/2,L,h,.095,0x592732);
   for(const dir of [-1,1])span(dir*(L/2-.055),0,h/2,.11,h+.1,D+.04,red);
   for(let j=0;j<=rows;j++){
     span(0,0,j*dh+.03,L,.093,D,red);
     if(j===rows)break;
     const count=Math.floor(L/(family===0 ? .49 : 1.05)),step=(L-.15)/count;
     for(const dir of [-1,1]){
       if((side&&((x<1&&dir<0)||(x>20&&dir>0)))||(!side&&z>18&&dir>0))continue;
       for(let i=0;i<count;i++){
         const a=(i-(count-1)/2)*step,k=(i*7+j*5+n*3+Math.floor(i/3))%12;
         const cy=j*dh+.087+(dh-.12)*.47, ht=(dh-.13)*(.88+.055*(k%3)),dep=D*.465;
         if(family){
           const face=dir*D*.25, c=colors[k%8], base=j*dh+.095;
           const toy=(dx:number,dy:number,off:number,W:number,H:number,Z:number,tint:number)=>span(a+dx,face+dir*off,base+dy,W,H,Z,tint);
           if(family===1){ // racing toasters
             toy(0,.2,0,.71,.17,.25,c);toy(.09,.34,0,.32,.16,.22,butter);
             for(const t of [-1,1]) toy(t*.22,.105,.11,.16,.18,.09,ink);
           }else if(family===2){ // rockets
             toy(0,.28,0,.22,.5,.22,cream);toy(0,.58,0,.15,.15,.16,c);
             toy(0,.34,.115,.105,.1,.025,navy);
             for(const t of [-1,1])toy(t*.16,.1,0,.11,.19,.19,c);
           }else if(family===3){ // square frogs in shades
             toy(0,.23,0,.54,.38,.27,c);toy(0,.29,.14,.48,.105,.025,ink);
             for(const t of [-1,1])toy(t*.16,.47,0,.13,.13,.18,c);
             toy(0,.16,.14,.21,.045,.02,butter);
           }else{ // tiny robot army
             toy(0,.2,0,.32,.33,.2,c);toy(0,.49,0,.48,.21,.26,navy);
             for(const t of [-1,1]){ toy(t*.115,.5,.14,.07,.075,.035,gold); toy(t*.23,.25,0,.085,.23,.15,c); }
           }
           continue;
         }
         span(a,dir*D*.23,cy,step*.95,ht,D*.435,colors[k%8]);
         const f=side?dir*pi/2:dir===1?pi:0;
         const tag=(pos:number,off:number,ty:number,tw:number,th:number,str:string,bg:number,fg:number,id=-1)=>card(x+(side?off:pos),z+(side?pos:off),ty+y,tw,th,str,bg,fg,f,id);
         tag(a,dir*dep,cy,step*.95,ht,titles[k],colors[k%8],cream,k);
         if(i%3===1)tag(a,dir*(D*.5+.015),j*dh+.04,.32,.112,["$4.99","$12.99","$7.99"][j%3],gold,ink);
       }
     }
   }
 }
 for(let i=0;i<22;i++)for(let j=0;j<20;j++)b(i+.5,j+.5,.03,.993,.014,.993,(i+j)%2?0x68b9b4:0xffe7bd,0,true);
 shelves.forEach(([u,v,w,d,h,y],n)=>{if(!y)bookcase(u,v,w,d,h,y,n)});
 for(const [u,v,w,h] of [[2.5,4.5,3,.6],[18.5,16.5,3,.6],[10,18.9,6,.65],[19.7,3.62,2,1]]){
   b(u,v,h*.5,w,h,1,red);b(u,v,h-.055,w+.05,.1,1.05,gold);card(u,v-.52,h*.48,w*.88,h*.59,u===19.7?"STITCH BAR":u===10?"HONK DEPARTMENT":u<10?"TOAST WITH WHEELS":"DISCO POND",aqua,cream);
 }
 card(19.7,4.15,.56,1.9,.51,"SLING / 4 FABRIC",navy,gold,pi);
 for(const u of [8.35,13.45]){
   b(u,5,.38,1.21,.77,1.5,0xae7247);
   for(let i=0;i<4;i++)b(u,4.22,.15+i*.19,1.23,.039,.04,navy,0,true);
   card(u,4.18,.54,1.03,.4,u<10?"WIND-UPS":"PLUSH PALS",gold,ink);
   for(let i=0;i<4;i++){
     const x=u+(i%2-.5)*.56,z=4.61+Math.floor(i/2)*.61;
     if(u<10)robot(x,z,.79,.56+(i%3)*.11,colors[(i+1)%8]);else bear(x,z,1.27+i*.055,.5,colors[i+3])
   }
 }
 carton(5,6,0,.86);carton(5.13,6,.72,.59);
 card(6.1,2.46,2.14,1.98,.57,"BOT GARAGE",red,butter);
 card(14.6,2.46,1.94,1.85,.56,"GAME NIGHT",aqua,butter);
 // Inflatable lane and ball pit, tucked under the balcony.
 for(let n=0;n<5;n++)b(1.5+n,11,.1,.96,.18,4,n%2?gold:red);
 for(const u of [1,5.8])for(const v of [9,12.8]){b(u,v,.71,.31,1.42,.35,0x824fc7);o(u,v,1.52,.49,.51,.49,gold)}
 card(3.5,8.95,.32,3.7,.44,"BOUNCE EXPRESS",0x643399);
 for(let i=0;i<48;i++)part(ball,18.8+i%4*.53,8.65+Math.floor(i/4)*.46,.22,.52,.5,.52,colors[(i*5+Math.floor(i/4))%8],0,0,0,true);
 for(const u of [18.47,20.73])b(u,11.2,.19,.16,.38,5.68,aqua);
 for(let i=0;i<14;i++){const y=(i+1)*.28;b(16.8,5+i*.5,y,2.81,.06,.09,gold,0,true);for(const a of [15.42,18.17]){b(a,5.15+i*.5,y+.48,.086,.97,.086,red,0,true);b(a,5.15+i*.5,y+.98,.15,.1,.55,gold,0,true)}}
 card(16.78,4.83,.34,2.52,.58,"CLAW CONTROL ↑",red,cream);
 for(const u of [1,6.44,15.48,21])for(const v of [2.26,15.78,19.5]){
   b(u,v,1.87,.24,3.74,.24,aqua);b(u,v,3.56,.51,.34,.51,gold)
 }
 bake(inside,.019);
 for(const [u,v,w,d] of slabs){
   b(u+w/2,v+d/2,H-.11,w,.22,d,0xaa4a30);
   b(u+w/2,v+d/2,H-.26,w+.04,.1,d+.02,aqua);
   for(let j=0;j<Math.floor(d);j++)b(u+w/2,v+j+.5,H+.005,w,.015,.97,j%2?0xc67e44:0xd48e53,0,true)
 }
 for(const [u,v,w,d] of rails){
   const side=d>w,n=Math.ceil(Math.max(w,d)/.32);
   for(const h of [.13,.94])b(u+w/2,v+d/2,H+h,w+.08,.15,d+.08,red);
   for(let j=0;j<=n;j++){
     const x=u+(side?.05:w*j/n),z=v+(side?d*j/n:.05);
     b(x,z,H+.5,.077,.91,.077,red,0,true);if(j%6===0)dot(x,z,H+1.07,.18,gold)
   }
 }
 for(const u of [6.6,15.4])b(u,10.3,H-.08,.2,.25,10.6,red);
 b(11,5,H-.09,8.9,.26,.16,red);
 shelves.forEach(([u,v,w,d,h,y],n)=>{if(y)bookcase(u,v,w,d,h,y,n)});
 for(const [u,v,w] of [[3.45,5.43,2.5],[18.5,16.95,3]]){
   b(u,v,H+.49,w,.98,.86,navy);b(u,v,H+.95,w+.03,.09,.88,gold);
   card(u,v-.45,H+.61,w*.86,.46,"COLLECTIBLES",red)
 }
 for(let i=0;i<6;i++){robot(2+i*1.04,1.51,H+1.53,.85,colors[i]);rocket(14.5+i*1.09,1.47,H+2.07,.72)}
 for(const v of [2.6,7.9,13.2,18.5])b(11,v,8.51,22,.38,.32,0x512929);
 for(const u of [3,11,19])for(const v of [3,9,16]){
   if(u===11&&v===9)continue;
   b(u,v,8.04,.05,1.28,.05,ink);
   part(pipe,u,v,7.4,.91,.31,.91,gold);part(pipe,u,v,7.23,.83,.07,.83,butter,0,0,0,true,true);
 }
 card(11,19.12,7.72,7.9,1.33,"TOYS & COLLECTIBLES",red,cream);
 // Propeller biplane, suspended above the entrance.
 b(8.6,6.83,7.66,.031,2.1,.03,ink);
 o(8.6,6.83,6.66,2.53,.58,.59,scarlet);
 for(const h of [6.34,7.04])b(8.65,6.83,h,.74,.1,3.22,cream);
 for(const v of [5.56,8.1])b(8.7,v,6.69,.09,.66,.08,red);
 b(7.31,6.83,6.64,.12,1.55,.1,navy,.24);b(9.72,6.83,6.94,.46,.67,.09,gold,.35);
 b(11,4.76,H+.45,2.47,.89,.72,red);b(11,4.7,H+.96,2.61,.17,.87,gold);
 b(10.32,4.71,H+1.24,.08,.48,.08,ink);o(10.32,4.71,H+1.49,.32,.32,.32,red);
 part(pipe,11.63,4.69,H+1.1,.43,.16,.43,scarlet);
 card(11,4.377,H+.59,2.25,.48,"THE BIG SQUEEZE",navy,gold);
 card(11,5.15,H+.44,2.24,.56,"CONTROLS",navy,gold,pi);
 bake(upper,.019);
 // The cabinet and a clear line of sight down from the console.
 b(11,11.95,.5,7.1,1,6.2,red);
 for(const y of [.13,1,3.42]){
   for(const u of [7.55,14.45])b(u,11.95,y,.22,.18,6.22,gold);
   for(const v of [8.85,15.05])b(11,v,y,7.1,.18,.2,gold)
 }
 for(const u of [7.55,14.45])for(const v of [8.85,15.05]){
   b(u,v,3.54,.24,6.98,.24,red);
   for(const y of [1.11,3.42,6.68])b(u,v,y,.38,.4,.38,gold)
 }
 windowPane(machine,11,8.85,2.23,6.75,2.3);
 for(const u of [7.55,14.45])windowPane(machine,u,11.95,2.25,6,2.33,pi/2);
 for(const u of [8.75,13.25])windowPane(machine,u,15,2.22,2.45,2.32);
 for(const u of [7.55,14.45])b(u,11.95,6.75,.34,.25,6.43,navy);
 b(11,8.76,3.36,6.95,.89,.32,red);
 card(11,8.55,3.32,6.65,.81,"THE BIG SQUEEZE",0xae1426,0xffc53e);
 for(let i=0;i<17;i++)dot(7.84+i*.395,8.54,3.84,.159,butter);
 b(8.39,8.77,.51,1.48,.79,.27,ink);card(8.4,8.59,.66,1.35,.38,"PRIZE",gold,ink);
 card(11.48,8.69,.57,4.1,.49,"PLAY UPSTAIRS  →",red,cream);
 for(let i=0;i<120;i++)part(ball,7.96+i%12*.55,9.26+Math.floor(i/12)*.59,1.015,.56,.43,.55,colors[(i*7+Math.floor(i/12)*3)%8],0,0,0,true);
 bake(machine,.031);
 // Moving train: a rectangular circuit at the lip of the opening.
 for(const v of [5.32,15.34])b(11,v,4.17,8.66,.1,.26,navy);
 for(const u of [6.8,15.2])b(u,10.33,4.17,.26,.1,10,navy);
 bake(upper);
 const cars:T.Group[]=[];
 for(let i=0;i<4;i++){
   const car=new T.Group();upper.add(car);cars.push(car);
   b(0,0,.31,1.08,.4,.45,i%2?red:aqua);b(0,0,.62,.97,.3,.43,butter);b(0,0,.82,1.15,.14,.53,red);
   for(const a of [-1,1]){
     b(.23*a,0,.63,.3,.24,.46,navy);
     part(pipe,.31*a,0,.15,.31,.58,.31,gold,0,pi/2);
   }
   if(!i){b(-.34,0,1.04,.14,.37,.14,ink);b(-.34,0,1.22,.27,.08,.27,gold)}
   bake(car,.018)
 }
 const bridge=new T.Group(),head=new T.Group(),aim=new T.Group(),fingers:T.Group[]=[];
 machine.add(bridge,head,aim);
 b(0,0,0,6.93,.19,.23,navy);b(0,0,.12,6.9,.11,.25,red);bake(bridge);
 part(pipe,0,0,0,.64,.36,.64,gold);part(pipe,0,0,.24,.48,.21,.48,red);bake(head);
 const cable=new T.Mesh(new T.CylinderGeometry(.04,.04,1,6),new T.MeshBasicMaterial({color:ink}));machine.add(cable);
 for(let i=0;i<3;i++){
   const f=new T.Group();f.rotation.y=i*pi*2/3;head.add(f);fingers.push(f);
   b(.31,0,-.33,.14,.72,.15,0xc4d2dc,-.52);b(.39,0,-.78,.14,.43,.16,0x9caaba,.57);
   b(.22,0,-.975,.35,.11,.16,scarlet);bake(f,.025)
 }
 const ring=new T.Mesh(new T.RingGeometry(.46,.53,36),new T.MeshBasicMaterial({color:0xfff466,side:T.DoubleSide,depthTest:false,transparent:true,opacity:.9}));
 ring.rotation.x=-pi/2;ring.renderOrder=99;aim.add(ring);
 const [cx,cz]=toWorld(shop,11,10),picture=atlas.done(cx,-cz);
 let last=0;
 return {picture,frame(tick:number,camera:T.Camera,state:CraneState,me:number,seen:[boolean,boolean]=[true,true]){
   const d=(x-11-camera.position.x)**2+(-z+10-camera.position.z)**2;
   root.visible=d<160*160&&seen[0];if(!root.visible)return;
   for(const m of outside.children)farAway((m as T.Mesh).geometry,d>LINE_GONE*LINE_GONE); // (RB29.2: its outlines are under a pixel from there)
   inside.visible=upper.visible=machine.visible=d<46*46&&seen[1];
   if(!inside.visible)return;
   const f=1-Math.exp(-Math.max(0,tick-last)*.41);last=tick;
   head.position.lerp(new T.Vector3(-state.u,state.y,state.v),f||.18);
   bridge.position.set(-11,6.75,head.position.z);
   cable.position.set(head.position.x,(head.position.y+6.75)/2,head.position.z);cable.scale.y=Math.max(.01,6.75-head.position.y);
   for(const finger of fingers)finger.rotation.z=state.open;
   aim.visible=state.owner===me && me>=0 && !state.phase;aim.position.set(-state.u,1.3,state.v);
   for(let i=0;i<4;i++){
     const t=(tick*.027+36.8-i*1.32)%36.8;
     const u=t<8.4?6.8+t:t<18.4?15.2:t<26.8?15.2-(t-18.4):6.8;
     const v=t<8.4?5.32:t<18.4?5.32+t-8.4:t<26.8?15.32:15.32-(t-26.8);
     cars[i].position.set(-u,4.24,v);cars[i].rotation.y=t<8.4?0:t<18.4?pi/2:t<26.8?pi:-pi/2;
   }
 }};
}
