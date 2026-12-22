// Bowl Movement. Local u runs left to right, v from the street to the pin deck.
// The shop plan still owns all collision and the actual removable stock.
import { P, type Part } from "../sim/parts.js";
import { toWorld, type PlacedShop } from "../sim/shops.js";
const plum=0x552664,ink=0x201532,red=0xe63556,cream=0xffefcc,pink=0xff388c,
  cyan=0x31e7fc,gold=0xffc434,purple=0x833ba3;
const neon={noInk:true,glow:true}, clean={noInk:true}, roof={layer:"roof" as const};
const colours=[pink,cyan,gold,0x91df46,purple];
export function bowlDress(s:PlacedShop, parts:Part[]) {
  function put(u:number,v:number,y:number,w:number,d:number,h:number,color:number,o:Partial<Part>={},shape:Part["shape"]="box") {
    const [x,z]=toWorld(s,u,v);
    parts.push(P(shape,x,y,z,w,h,d,"white",{wonk:0,color,...o}));
  }
  function sign(u:number,v:number,y:number,w:number,h:number,text:string,ry=0,board="#32173e",fg="#fff4c7") {
    put(u,v,y,w,.01,h,cream,{text,board,ink:fg,ry,glow:true},"sign");
  }
  // Exterior, stepped parapet and the giant crash sculpture.
  put(12,11,4.97,24.52,22.5,3.58,plum,roof);
  put(12,11,6.79,24.9,22.85,.24,ink,roof);
  put(12,-.31,5.05,14,.35,4.25,0x782952,roof);
  put(12,-.34,7.26,14.3,.55,.21,pink,roof);
  for(const side of [-1,1]) {
    for(const off of [8.35,10.65]) {
      const u=12+off*side;
      put(u,-.31,5.24,1.6,.12,1.89,ink);
      put(u,-.39,5.24,1.35,.04,1.64,0x5f568a,clean);
      put(u,-.43,5.39,1.43,.06,.095,ink,clean);
      put(u,-.41,4.27,1.84,.32,.14,0xbc496d);
    }
    const theta=.63*side;
    const pin=(t:number,w:number,h:number,c:number,shape:Part["shape"])=>put(10.1+side*2.15+Math.sin(theta)*t,-.42,6.68+Math.cos(theta)*t,w,w,h,c,{rz:theta},shape);
    pin(0,1.44,2.8,cream,"ball");pin(1.14,.72,1.7,cream,"cyl");
    pin(2.06,1.03,1.19,cream,"ball");
    for(const t of [1.02,1.36])pin(t,.76,.16,red,"cyl");
    for(let n=0;n<5;n++) put(10.1+side*(2.05+.45*n),-1.33+.12*n,6.28+(n*7%5)*.49,.66,.38,.36,n%2?0xb33c45:0xf36347,{rz:side*(n*.32-.7)});
  }
  put(10.1,-.8,7.7,4.55,3.75,4.55,0x4a338d,{bold:true},"ball");
  for(const [u,y] of [[-.68,.56],[.52,.65],[-.25,-.41]])put(10.1+u,-2.55,7.7+y,.52,.22,.56,ink,{},"ball");
  put(9,-2.04,8.97,.7,.15,.27,0xccbfff,{...neon,rz:.6},"ball");
  for(const u of [5.5,18.5]) {
    for(let i=-2;i<=2;i++)put(u+i*1.83,-.21,1.54,.09,.28,2.07,ink);
    for(const y of [.52,2.56])put(u,-.23,y,9.36,.34,.13,red);
    for(const y of [3.18,3.48])put(u,-.62,y,11.6,.13,.105,cyan,neon);
  }
  put(12,-1,2.74,5.65,1.94,.38,ink);
  put(12,-2,2.86,5.72,.07,.11,pink,neon);
  for(let i=0;i<15;i++)put(9.47+.36*i,-2,2.64,.145,.14,.145,gold,neon,"hex");
  for(const u of [10.62,13.38])put(u,-.36,1.2,.13,.16,2.4,pink,neon);
  // Suspended ceiling, long neon runners and wall trim.
  put(12,11,3.15,24,22,.09,ink,roof);
  for(let i=0;i<12;i++) {
    const u=1+2*i;
    put(u,11,3.05,.28,21.8,.09,0x120d23,clean);
    for(let k=0;k<3;k++)put(u,4+7*k,2.99,.117,6.64,.045,(i+k)%2?cyan:pink,neon);
  }
  for(const u of [.04,23.96])for(const y of [.2,2.49,2.68])put(u,11,y,.052,22,.082,y===2.49?cyan:pink,neon);
  for(let i=0;i<6;i++){
    const u=2+2*i;
    put(u,19.94,.43,1.78,.09,.86,ink);
    for(const x of [u-.9,u+.9])put(x,19.87,.43,.055,.1,.85,pink,neon);
    put(u,19.87,.86,1.85,.1,.046,gold,neon);
    for(const x of [u-.91,u+.91])put(x,15,.046,.175,9.94,.045,ink,clean);
    // The other four head pins are real loot, not duplicated props.
    for(let row=(i===2||i===3?0:1);row<4;row++)for(let k=0;k<=row;k++){
      const a=u+.208*(k-row/2),b=19.2+.203*row;
      put(a,b,.164,.144,.144,.22,cream,clean,"hex");
      put(a,b,.308,.081,.081,.112,red,clean,"hex");
      put(a,b,.387,.113,.113,.098,cream,clean,"hex");
    }
  }
  for(const u of [3,7,11]){
    put(u,9.49,2.88,.095,.1,.39,ink);
    put(u,9.49,2.49,2.61,.19,.83,ink);
    put(u,9.5,.28,.56,1.4,.5,plum);
    put(u,10,.55,.62,.55,.45,purple);
    put(u,9.71,.6,.39,.07,.24,ink,clean);
    for(const x of [u-.179,u+.179])put(x,9.39,.57,.055,1.12,.065,cream,clean);
    for(let i=0;i<2;i++)put(u,8.99+i*.292,.684,.264,.264,.264,colours[(u+i)%5],{},"ball");
  }
  for(const u of [3,10]){
    put(u,7.96,.215,3.2,.68,.34,ink);
    for(let i=-1;i<=1;i++){
      put(u+i*1.05,7.97,.485,1.02,.7,.22,red);
      put(u+i*1.05,7.7,.79,1.02,.19,.53,red);
      put(u+i*1.05,7.7,1.055,1.01,.2,.045,cream,clean);
    }
  }
  // Cabinets face out of both sides of the island. Each has its own control deck.
  for(const [u,side,count] of [[.45,1,5],[5,-1,4],[5.8,1,4]]){
    for(let i=0;i<count;i++){
      const v=(count===5?1.9:2.65)+i*(count===5?1:.9),c=colours[i];
      put(u,v,.94,.715,.86,1.86,plum);
      put(u+side*.36,v,1.33,.035,.78,.63,ink);
      put(u+side*.04,v,1.81,.84,.86,.18,c,neon);
      put(u+side*.31,v,.94,.44,.84,.13,c);
      put(u+side*.444,v-.16,1.055,.048,.048,.18,ink,clean);
      put(u+side*.444,v-.16,1.16,.095,.095,.095,red,{},"ball");
      for(const j of [0,1])put(u+side*.438,v+.09+j*.14,1.034,.077,.077,.046,j?gold:cyan,neon,"hex");
    }
  }
  // Shoe hire, red lacquer counter, snack shelves and prize case.
  for(const [u,v,w,d] of [[18.4,3.45,5.6,.9],[20.85,10.7,.9,5],[16.2,10.4,1.6,1.6],[16.2,14.2,1.6,1.6]]){
    const h=w===d?.8:1;
    put(u,v,h*.46,w-.1,d-.1,h*.92,red);
    put(u,v,h-.06,w,d,.12,gold);
    put(u,v,.18,w,d,.065,cyan,neon);
  }
  sign(18.4,3.94,.61,3,.46,"SHOE HIRE",Math.PI);
  for(const [v,w,label] of [[2.9,4.6,"RENTALS"],[10.7,5,"SNACKS"],[17.3,4.6,"PRIZES"]] as const) {
    put(23.88,v,1.14,.17,w,2.28,ink);
    for(let i=0;i<4;i++){
      put(23.62,v,.24+i*.47,.63,w,.08,purple);
      for(let j=0;j<9;j++){
        if(v>15 && i===1)continue;
        const z=v+(j-4)*.47,c=colours[(i+j)%5];
        if(v<5){put(23.57,z,.385+i*.47,.42,.28,.16,c,clean);put(23.57,z,.316+i*.47,.43,.29,.054,cream,clean);}
        else if(v<15)put(23.57,z,.43+i*.47,.21,.21,.32,c,clean,"hex");
        else put(23.57,z,.45+i*.47,.31,.35,.34,c,{},"ball");
      }
    }
    sign(23.24,v,2.14,2.44,.37,label,Math.PI/2);
  }
  for(let i=0;i<4;i++){
    const v=8.87+1.22*i;
    put(20.84,v,2.78,.044,.044,.55,ink);
    put(20.84,v,2.45,.53,.53,.34,gold,{},"cone");
    put(20.84,v,2.27,.41,.41,.065,cream,neon,"hex");
  }
  put(13.4,15,1.215,.24,10,.06,cyan,neon);
  sign(18.6,21.93,2.69,1.56,.46,"EXIT",0,"#07834c","#ffffff");
}
