import * as THREE from "three";
import {Picture} from "./picture.js";
import {toWorld,type PlacedShop} from "../sim/shops.js";

// Single batched decal mesh. Coordinates are in metres in the shop's local plan.
export function bowlArt(shop:PlacedShop) {
  const c=document.createElement("canvas"); c.width=2048; c.height=1024;
  const g=c.getContext("2d")!, pos:number[]=[], uv:number[]=[];
  const dark="#21142f",hot="#ff347f",blue="#41e5ff",cream="#fff3c9",gold="#ffbe33";
  const panel=(x:number,y:number,w:number,h:number,u:number,v:number,bottom:number,width:number,height:number,face=0)=>{
    // face 0 faces the entrance, 1 faces left, -1 right, 2 is floor.
    for(const i of [0,1,2,0,2,3]){
      const a=i===1||i===2?1:0,b=i>=2?1:0;
      const [X,Z]=toWorld(shop,u+(Math.abs(face)===1?0:a*width),v+(face===2?b*height:face===1?-a*width:face===-1?a*width:0));
      pos.push(X,bottom+(face===2?0:b*height),-Z);
      uv.push((x+1+(w-2)*a)/2048,1-(y+1+(h-2)*(1-b))/1024);
    }
  };
  const rect=(x:number,y:number,w:number,h:number,col:string)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  const ellipse=(x:number,y:number,w:number,h:number,col:string)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();};
  const poly=(pts:number[],col:string)=>{g.fillStyle=col;g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill();};
  const text=(word:string,x:number,y:number,size:number,w:number,col=cream,line=7)=>{
    g.font=size+'px Bungee, "Arial Black", sans-serif';g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";
    g.lineWidth=line;g.strokeStyle=dark;g.fillStyle=col;if(line)g.strokeText(word,x,y,w);g.fillText(word,x,y,w);
  };
  const burst=(x:number,y:number,r:number,n:number,col:string)=>{
    const p:number[]=[];for(let i=0;i<n*2;i++){const a=i*Math.PI/n,t=i%2?.48*r:r;p.push(x+Math.cos(a)*t,y+Math.sin(a)*t);}poly(p,col);
  };
  // Die-cut two-line sign.
  g.save();g.translate(514,155);g.transform(1,-.049,-.19,1,0,0);
  for(const [dy,col] of [[15,hot],[0,cream]] as const){
    text("BOWL",33,-58+dy,127,555,col,22);
    text("MOVEMENT",0,54+dy,122,923,col,21);
  }
  g.restore();panel(0,0,1024,320,7.9,-1.24,5.55,11.7,3.8); // (RB43: on the brickwork over the middle arch)
  // Pin deck mural.
  g.save();g.translate(1024,0);g.beginPath();g.rect(0,0,1024,256);g.clip();
  rect(0,0,1024,256,"#62266e");
  for(let i=0;i<11;i++){
    const x=i*115-90;
    poly([x,224,x+95,56,x+67,121,x+163,21,x+77,167,x+95,112],i%2?blue:hot);
    burst(x+44,35+(i%3)*30,12,4,gold);
  }
  burst(512,120,255,15,hot);burst(512,120,204,12,gold);
  for(const side of [-1,1]){
    g.save();g.translate(512+side*158,92);g.rotate(side*1.06);
    ellipse(0,17,29,58,dark);ellipse(0,17,24,53,cream);rect(-13,-59,26,53,cream);ellipse(0,-57,17,20,cream);
    for(const y of [-36,-23])rect(-13,y,26,8,"#ed3156");g.restore();
  }
  ellipse(512,118,107,107,dark);ellipse(512,118,100,100,"#473486");
  ellipse(491,92,74,67,"#6954af");ellipse(478,49,23,8,"#b59ce8");
  poly([609,98,677,49,654,98,680,123,608,115],dark);
  poly([404,75,505,97,615,62,610,118,553,151,508,133,467,153,417,132],dark);
  for(const i of [-1,1]){ellipse(508+i*46,113,24,15,cream);ellipse(508+i*40,111,7,12,dark);}
  poly([445,82,506,110,572,78,573,97,508,119,445,102],dark);
  poly([475,168,583,136,550,183,507,187],cream);
  for(let i=0;i<4;i++)rect(512+i*13,158-i*4,3,16,dark);
  for(let i=0;i<6;i++)text(String(i+1),85+171*i,220,57,83,cream,10);
  g.restore();panel(1024,0,1024,256,1,19.88,.91,12,2.22);
  // Shop-window stickers share the unused strip below the carpet swatch.
  for(let i=0;i<3;i++){
    burst(80+i*164,930,73,5,dark);
    burst(80+i*164,930,59,5,[gold,hot,blue][i]);
  }
  for(const u of [5.5,18.5])for(let i=0;i<4;i++){
    const size=i%2?.36:.6;
    panel(i%3*164,850,160,160,u+(i-1.5)*1.83-size/2,-.26,1.42+.45*(i%2),size,size);
  }
  // Cosmic carpet. The same patch repeats across the floor.
  rect(0,330,512,512,"#372056");
  for(let i=0;i<56;i++){
    const x=19+(i*151)%472,y=351+(i*107)%465,col=[hot,blue,gold,"#a14eae"][i%4];
    if(i%3===0)burst(x,y,17,5,col);
    else if(i%3===1)poly([x-17,y,x+4,y-16,x,y-2,x+17,y-7,x-9,y+16,x-5,y],col);
    else ellipse(x,y,4,4,col);
  }
  for(let u=0;u<24;u+=4)for(let v=0;v<22;v+=5.5)panel(0,330,512,512,u,v,.029,4,5.5,2);
  // Six varnished maple decks, staggered seams and luminous reflections.
  rect(520,330,244,685,"#b4673f");
  for(let i=0;i<14;i++){
    const x=520+i*17.45;
    rect(x,330,16.6,685,["#f4c576","#eeb270","#f9ce85","#efb964"][i%4]);
    for(let k=0;k<5;k++)rect(x,330+(i*117+k*151)%685,16,1,"#b97643");
    rect(x+6,342+i*8,3,144,"#ffffff32");
  }
  for(let i=-3;i<=3;i++){const x=642+i*29,y=430+Math.abs(i)*14;poly([x-8,y+14,x,y,x+8,y+14],dark);}
  rect(520,602,244,6,"#bc353f");
  for(let i=0;i<6;i++)panel(520,330,244,685,1.18+i*2,8.78,.052,1.64,11.19,2);
  // Scoreboards, screen graphics, and the bar marquee.
  for(let i=0;i<6;i++){
    const x=788+(i%3)*406,y=335+Math.floor(i/3)*204;
    rect(x,y,400,194,dark);rect(x+6,y+6,388,182,i%2?hot:blue);rect(x+11,y+11,378,172,"#312955");
    text("LANE 0"+(i+1),x+111,y+43,38,177,cream,0);
    text(String(98+i*11),x+335,y+43,41,87,gold,0);
    for(let a=0;a<10;a++)for(let b=0;b<2;b++){
      rect(x+21+a*36,y+73+b*51,34,48,b?"#a72d78":"#254f86");
      text((i+a+b)%4===0?"X":String(1+(i*7+a*5+b)%9),x+38+a*36,y+99+b*51,25,30,cream,0);
    }
    panel(x,y,400,194,1.77+4*Math.floor(i/2)+(i%2)*1.25,9.38,2.145,1.21,.69);
  }
  rect(788,754,820,246,dark);rect(795,762,806,229,hot);rect(802,770,792,213,"#822946");
  for(let i=0;i<23;i++)for(const y of [787,966])ellipse(814+i*35,y,8,8,gold);
  text("THE GUTTER BAR",1198,882,93,762,cream,14);
  panel(788,754,820,246,22.91,13.24,2.14,5.13,.89,1);
  rect(1622,754,400,246,"#150f38");
  for(let i=0;i<48;i++)ellipse(1630+i*71%378,765+i*59%212,2,2,cream);
  for(let i=0;i<3;i++)for(const [y,row] of ["001000100","011111110","110111011","111111111","010000010","101000101"].entries())
    for(let k=0;k<9;k++)if(row[k]==="1")rect(1644+i*124+k*12,828+y*12,12,12,[hot,blue,gold][i]);
  text("INSERT COIN",1822,953,30,328,cream,0);
  for(const [u,face,n] of [[.84,-1,5],[4.61,1,4],[6.19,-1,4]])for(let i=0;i<n;i++)panel(1622,754,400,246,u,(n===5?1.9:2.65)+i*(n===5?1:.9)+face*.36,1.074,.72,.52,face);
  const geom=new THREE.BufferGeometry();
  geom.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));geom.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  const mat=new THREE.MeshBasicMaterial({alphaTest:.45,side:THREE.DoubleSide}),mesh=new THREE.Mesh(geom,mat);
  const [cx,cz]=toWorld(shop,12,11);new Picture(c,mat,cx,-cz);
  mesh.name="Bowl Movement artwork";return mesh;
}
