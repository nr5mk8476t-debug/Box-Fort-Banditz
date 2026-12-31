import { SQUARE, SQ, SQ_ROAD, LAWNS, octagon } from "./sim/square.js";
import { CITY_PLAN, PLACED, YARD } from "./sim/scene.js";
import { toWorld } from "./sim/shops.js";
import { CITY } from "./sim/city.js";

// North up. Bake the street geometry once, then crop it around the player.
export function cityMap() {
  const plan = CITY_PLAN;
  if (!plan) return;
  const paper = document.createElement("canvas"), map = document.createElement("canvas");
  paper.width = paper.height = 1400;
  map.id = "street-map";
  map.setAttribute("aria-label","Trashington · M unfolds the big map");
  document.getElementById("hud")!.append(map);
  const bg = paper.getContext("2d")!, c = map.getContext("2d")!;
  bg.setTransform(4,0,0,-4,700,700);
  bg.fillStyle="#659572"; bg.fillRect(-175,-175,350,350);
  for (const lot of plan.plots) {
    bg.beginPath();
    for (const [x,z] of lot.poly) bg.lineTo(x,z);
    bg.closePath(); bg.fillStyle=lot.kind==="shop"?"#b9825e":"#405263"; bg.fill();
  }
  bg.lineCap="round";
  for (const edge of [true,false]) for (const r of plan.roads) {
    bg.strokeStyle=edge?"#263143":"#f1dab0"; bg.lineWidth=r.w+(edge?1.6:0);
    bg.beginPath(); bg.moveTo(r.ax,r.az); bg.lineTo(r.bx,r.bz); bg.stroke();
  }
  if (SQUARE) { for (const [w,h,col] of [[SQ_ROAD[0],SQ_ROAD[1],"#f1dab0"],[SQ.park[0],SQ.park[1],"#ce8a52"]] as const) { bg.fillStyle=col; bg.fillRect(-w,-h,w*2,h*2); } bg.fillStyle="#629468"; for (const x of [-1,1]) for (const z of [-1,1]) bg.fillRect(x>0?SQ.gap:-SQ.gap-SQ.plotW, z>0?SQ.band:-SQ.band-SQ.plotD, SQ.plotW, SQ.plotD); for (const [a,b,c,d] of LAWNS) bg.fillRect(a,c,b-a,d-c); bg.fillStyle="#1f5a45"; bg.beginPath(); octagon(0.4).forEach(([x,z],i)=>i?bg.lineTo(x,z):bg.moveTo(x,z)); bg.fill(); }
  else for(const [r,col] of [[CITY.roadOut,"#f1dab0"],[CITY.kerb,"#629468"],[CITY.plaza,"#ce8a52"]] as const){
    bg.fillStyle=col; bg.beginPath(); bg.arc(0,0,r,0,Math.PI*2); bg.fill();
  }
  const sites = PLACED.map(s=>{
    const [x,z]=toWorld(s,s.plan.W/2,s.plan.D/2);
    return {x,z,name:s.plan.name,land:!!s.plan.civic};
  });
  for(const p of plan.plots) if(p.kind==="landmark") sites.push({x:p.cx,z:p.cz,name:p.name,land:true});
  sites.push({x:0,z:0,name:"CENTRAL SQUARE",land:true});
  sites.sort((a,b)=>Number(a.land)-Number(b.land)||a.name.localeCompare(b.name));
  let last=-Infinity, prevPin="", prevX=NaN, prevZ=NaN, prevYaw=NaN, prevSlot=-1;
  return (now:number,x:number,z:number,yaw:number,slot:number,pin:{x:number;z:number}|null=null,goal:{x:number;z:number}|null=null,hot:{x:number;z:number;r:number}|null=null,/** (RB42) trouble: a ring in another colour */ also:{x:number;z:number;r:number}|null=null)=>{
    if (now-last<90) return;
    const marks=`${pin?.x},${pin?.z},${goal?.x},${goal?.z},${hot?.x},${hot?.z},${also?.x},${also?.z}`;
    if (prevPin===marks && prevSlot===slot && prevX===x && prevZ===z && prevYaw===yaw) return;
    prevX=x; prevZ=z; prevYaw=yaw; prevSlot=slot;
    last=now; prevPin=marks;
    const w=320, h=320;
    if(map.width!==w){map.width=w;map.height=h}
    const scale=3.1, X=(a:number)=>h/2+(a-x)*scale, Y=(a:number)=>h/2-(a-z)*scale;
    c.fillStyle="#1d2030";c.fillRect(0,0,w,h);
    c.save();c.beginPath();c.rect(0,0,h,h);c.clip();
    c.drawImage(paper,X(-175),Y(175),350*scale,350*scale);
    const ink="#191727", gold="#ffce41", cream="#fff2cf";
    function tag(px:number,py:number,str:string,col:string,size:number){
      c.font="900 "+size+"px Nunito,sans-serif";c.textAlign="center";c.textBaseline="middle";
      const width=c.measureText(str).width+12;
      c.fillStyle=ink;c.beginPath();c.roundRect(px-width/2,py-size*.67,width,size*1.34,6);c.fill();
      c.fillStyle=col;c.fillText(str,px,py+1);
    }
    for(const [i,f] of YARD.forts.entries()) if(X(f.x)>31 && X(f.x)<h-31 && Y(f.z)>40 && Y(f.z)<h-42) tag(X(f.x),Y(f.z),i===slot?"HOME":"F"+(i+1),i===slot?"#94ff99":cream,17);
    let nearest=Infinity, name="";
    sites.forEach((p,i)=>{
      const d=Math.hypot(x-p.x,z-p.z);
      if(d<nearest){nearest=d;name=p.name}
      const px=X(p.x),py=Y(p.z);
      if(px<18||py<38||px>h-18||py>h-42)return;
      tag(px,py,String(i+1),p.land?gold:"#84e9ff",19);
    });
    // (RB35.1) the wanted thing: a ring as wide as the guess is good, in the news's yellow
    for(const [ring,fill,edge] of [[also,"rgba(255,106,46,.26)","#ff6a2e"],[hot,"rgba(255,214,46,.24)","#ffd62e"]] as const) if(ring && ring.r && Math.abs(X(ring.x)-160)<190 && Math.abs(Y(ring.z)-160)<190){c.beginPath();c.arc(X(ring.x),Y(ring.z),ring.r*scale,0,7);c.fillStyle=fill;c.fill();c.lineWidth=3;c.strokeStyle=edge;c.setLineDash([9,6]);c.stroke();c.setLineDash([]);}
    // (RB31.3) where the guide is sending you (a star) and your own pin (red): at the edge if they're further off
    for(const [m,own] of [[goal,false],[pin,true]] as const){ if(!m)continue; const a=Math.max(20,Math.min(h-20,X(m.x))),b=Math.max(24,Math.min(h-48,Y(m.z)));
      c.beginPath(); if(own){c.arc(a,b-13,10,Math.PI*.85,Math.PI*.15);c.lineTo(a,b+6);c.closePath();}else for(let i=0;i<10;i++){const t=i*Math.PI/5-Math.PI/2,r=i%2?6:13;c.lineTo(a+Math.cos(t)*r,b+Math.sin(t)*r)} c.closePath();
      c.lineWidth=5;c.strokeStyle=ink;c.lineJoin="round";c.stroke();c.fillStyle=own?"#ff3b2a":"#ffd62e";c.fill(); if(own){c.beginPath();c.arc(a,b-13,3.6,0,7);c.fillStyle="#fff";c.fill()} }
    c.save();c.translate(X(x),Y(z));c.rotate(yaw);
    c.beginPath();c.moveTo(0,-17);c.lineTo(12,12);c.lineTo(0,7);c.lineTo(-12,12);c.closePath();
    c.lineWidth=4;c.strokeStyle=ink;c.stroke();c.fillStyle=gold;c.fill();c.restore();c.restore();
    tag(24,23,"N",cream,18);
    tag(160,298,name,cream,Math.min(19,437/name.length));
  }
}
