import { PLACED, YARD } from "../src/sim/scene.js"; import * as S from "../src/sim/scene.js"; import { LIST } from "../src/sim/economy.js"; import { LOOT } from "../src/sim/loot.js";
console.log(LIST.filter(g=>/tv|telev|telly|screen/i.test(g.id+g.name)).map(g=>[g.id,g.name,g.shop,g.carry,g.cash,g.rarity,LOOT.find(l=>l.id===g.id)?.size]));
console.log(LIST.filter(g=>["stan","plug","pawn","cheap","rivet"].includes(g.shop)&&g.carry==="pocket").slice(0,14).map(g=>g.id).join(" "));
const near=(x:number,z:number)=>{for(const p of (S as any).yardParts?.()??[]){}}; console.log(Object.keys(S).join());
