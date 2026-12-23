import { LOOT,MATERIALS,MATERIAL_NAME,mainMaterial,yieldText,type Yield } from "./sim/loot.js";
import { RARITY } from "./sim/rarity.js";
import type { Rec } from "./sim/sim.js";
import type { ClientSession } from "./net/client.js";
import "./box.css";
import { SQUARE } from "./sim/square.js";
type Mode="sell"|"salvage"|"inspect";
const symbols={wood:"🪵",metal:"⚙️",rubber:"🛞",electronics:"🔋",luxury:"💎",fabric:"🧵"};
const uses={wood:"Frames & basic builds",metal:"Tools & reinforcement",rubber:"Mobility & traps",electronics:"Gadgets & security",luxury:"Prestige upgrades",fabric:"Bags & protection"};
const art:Record<string,string>={guitar:"🎸",grand_piano:"🎹",cello:"🎻",stealth_tuba:"🎺",snare_drum:"🥁",drum_pad:"🥁",speaker_cabinet:"🔊",amplifier:"🔊",sheet_music:"🎼",arcade_joystick:"🕹️",arcade_cabinet:"🕹️",bowling_ball:"🎳",bowling_pin:"🎳",the_golden_pin:"🎳",claw_teddy:"🧸",cuddle_cub:"🧸",king_cub:"🧸",tax_goose:"🪿",sir_honks:"🪿",claw_hammer:"🔨",screwdriver_set:"🪛",paint_tin:"🪣",tiny_trophy:"🏆",turbo_toast:"🏎️",disco_frog:"🐸",rubber_boots:"🥾",bowling_shoes:"👟",toolbox:"🧰",mystery_egg:"🥚",spy_bug:"🐞",squeak_bean:"🫘"};
const icon=(k:number)=>art[LOOT[k].id]??(/spanner/.test(LOOT[k].id)?"🔧":symbols[mainMaterial(LOOT[k])]);
export function quote(rows:Rec[]){
 const parts:Yield={};let cash=0,guard=false;
 for(const r of rows){const d=LOOT[r.kind];cash+=d.cash;guard ||= !!r.favourite||d.rarity===4;
  for(const m of MATERIALS)if(d.salvage[m])parts[m]=(parts[m]??0)+d.salvage[m]!;
 }
 return {cash,parts,guard};
}
export function createBox(close:()=>void){
 const el=document.createElement("section");el.id="lootbox";el.hidden=true;el.setAttribute("role","dialog");el.setAttribute("aria-label","My loot");document.body.append(el);
 const chosen=new Set<number>();
 let inspect=0,sort="rarity",filter="",armed=false,mode:Mode="inspect",last="",current:ClientSession|undefined;
 let armedAt=0,pending=0,notice="",timer=0,place="";
 const b=(key:string,name:string,cls="",disabled=false)=>'<button type="button" data-do="'+key+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+name+'</button>';
 const item=(k:number)=>'<span class="thumb">'+icon(k)+'</span>'+LOOT[k].name;
 function draw(){
  if(!current||el.hidden)return;
  const s=current,v=s.inv;
  const scroll=el.querySelector(".bins")?.scrollTop||0;
  const hand=s.items.find(i=>i.id===v.held&&v.held>0)?.kind;
  const carried=hand===undefined?v.pockets:[hand,...v.pockets];
  const stash=v.bank, groups=new Map<number,Rec[]>();
  for(const r of stash){
   const d=LOOT[r.kind];if(filter&&filter!==d.carry&&!(filter==="star"&&r.favourite))continue;
   if(!groups.has(r.kind))groups.set(r.kind,[]);groups.get(r.kind)!.push(r);
  }
  const kinds=[...groups.keys()].sort((a,b)=>{const x=LOOT[a],y=LOOT[b];return (sort==="rarity"?y.rarity-x.rarity:sort==="material"?mainMaterial(x).localeCompare(mainMaterial(y)):0)||y.cash-x.cash||x.name.localeCompare(y.name)});
  const visible=kinds.flatMap(k=>groups.get(k)!);
  const focus=visible.find(r=>r.id===inspect)??visible[0];inspect=focus?.id??0;
  const rows=stash.filter(r=>chosen.has(r.id)),q=quote(rows);
  const d=focus&&LOOT[focus.kind],siblings=focus?groups.get(focus.kind)!:[];
  const action=mode==="sell"?"Sell":mode==="salvage"?"Scrap":"Inspect";
  const options=(list:string[][],value:string)=>list.map(([k,v])=>'<option value="'+k+'" '+(k===value?"selected":"")+'>'+v+'</option>').join("");
  const title=mode==="sell"?SQUARE?"Penny Pincher":"Sal’s sell stall":mode==="salvage"?place==="steve"?"Scrappy Steve":"Fort workbench":"My loot";
  const value=(a:number[])=>a.reduce((n,k)=>n+LOOT[k].cash,0);
  el.innerHTML=`<article>
   <header><strong>${title}</strong><span>FORT LV ${s.forts[s.slot]??1} &nbsp; / &nbsp; $${v.cash} CASH</span>${b("exit","✕ &nbsp; TAB")}</header>
   <div class="tray"><aside><h3>On me · $${value(carried)}</h3>
   <small>HANDS</small><div class="hand">${hand===undefined?"Free hands":item(hand)}</div>
   <small>POCKETS · ${v.pockets.length} / ${capacity}</small>
   ${Array.from({length:capacity},(_,i)=>'<div class="pocket-bin"><em>'+(i+1)+'</em>'+(i<v.pockets.length?item(v.pockets[i]):'—')+'</div>').join("")}
   <p>${penalty}</p><small>Unbanked • drop on KO</small></aside>
   <main><h3>Fort stash · ${stash.length} / $${value(stash.map(r=>r.kind))}</h3>
    <div class="tools"><select aria-label="Sort stash" data-sort>${options([["rarity","Rarity ↓"],["cash","Price ↓"],["material","Material A–Z"]],sort)}</select>
    <select aria-label="Filter stash" data-filter>${options([["","All items"],["star","★ Favourites"],["pocket","Pocket"],["hands","Hand carry"],["heave","Two hands"],["drag","Dragged"]],filter)}</select>${b("clear","Clear")}</div>
    <div class="bins">${kinds.map(k=>{const a=groups.get(k)!,l=LOOT[k],n=a.filter(r=>chosen.has(r.id)).length;
    return `<div class="bin ${focus?.kind===k?"focus":""}" style="--grade:${RARITY[l.rarity].css}">${b("pick:"+k,n?"✓ "+n:"＋","tick")}${b("view:"+k,item(k)+' <b>×'+a.length+'</b>'+(a.some(r=>r.favourite)?" ★":"")+'<small>'+RARITY[l.rarity].name+' · $'+l.cash+' each</small>',"view")}</div>`}).join("")||'<div class="empty">'+(stash.length?"Nothing in this category":"Nothing banked yet.<br>Bring loot back to your fort.")+'</div>'}</div></main>
   <aside class="receipt"><h3>Claim ticket</h3>${focus?`
    <div class="piece">${icon(focus.kind)}</div><b>${d.name}</b>
    <small>${RARITY[d.rarity].name} · $${d.cash} · ${d.carry}</small>
    <p>${yieldText(d.salvage)}</p>
    <div class="tools">${b("prev","‹","",siblings.length<2)} <b>${siblings.indexOf(focus)+1} / ${siblings.length}</b> ${b("next","›","",siblings.length<2)}${b("star",focus.favourite?"★ Saved":"☆ Star")}</div>
    ${b("one",chosen.has(inspect)?"− Remove selection":"+ Select this one","wide")}`:"Select a stash item to inspect it."}
   <div class="total"><div class="consume">${[...new Set(rows.map(r=>r.kind))].map(k=>LOOT[k].name+" ×"+rows.filter(r=>r.kind===k).length).join(" · ")}</div><b>${rows.length} selected · $${q.cash}</b><div>${yieldText(q.parts)||"No scrap selected"}</div></div>
   ${q.guard?'<strong>★ Favourite or legendary</strong>':""}
   ${mode==="inspect"?(SQUARE?"<p>Sell to Penny Pincher. Scrap at Scrappy Steve’s, or at your fort.</p>":"<p>Sell at the market. Scrap at your fort.</p>"):b("trade",(armed?"Confirm ":"")+action+" "+rows.length+(mode==="sell"?" for $"+q.cash:" for parts"),armed?"wide danger":"wide go",!rows.length||!!pending)}
   <small>${mode==="inspect"?"Stars protect against quick trades.":mode==="sell"?"Sale consumes selection. No parts.":"Scrap consumes selection. No cash."}</small></aside></div>
   <footer>${MATERIALS.map(m=>`<div><span>${symbols[m]}</span> <b>${v.mats[m]} ${MATERIAL_NAME[m]}</b><small>${uses[m]}</small></div>`).join("")}</footer>
   ${notice?'<div class="stamp">'+notice+'</div>':""}</article>`;
  el.querySelector(".bins")!.scrollTop=scroll;
 }
 function flash(msg:string){
  clearTimeout(timer);notice=msg;draw();timer=window.setTimeout(()=>{notice="";el.querySelector(".stamp")?.remove()},1450);
 }
 el.onchange=e=>{const t=e.target as HTMLSelectElement;if(t.hasAttribute("data-sort"))sort=t.value;else{filter=t.value;chosen.clear()}armed=false;draw()};
 el.onclick=e=>{
  const button=(e.target as HTMLElement).closest("button");if(!button||!current)return;
  const [op,id]=button.dataset.do!.split(":"),k=Number(id);
  if(op==="exit"){close();return}
  if(pending)return;
  const stash=current.inv.bank,focus=stash.find(r=>r.id===inspect);
  const group=stash.filter(r=>r.kind===(op==="pick"||op==="view"?k:focus?.kind)&&(filter!=="star"||r.favourite));
  if(op!=="trade")armed=false;
  if(op==="view"||op==="pick")inspect=group[0]?.id??0;
  if(op==="pick"||op==="one"){
   const a=op==="pick"?group:group.filter(r=>r.id===inspect),remove=a.every(r=>chosen.has(r.id));
   if(!remove&&new Set([...chosen,...a.map(r=>r.id)]).size>64){flash("64 per trade");return}
   for(const r of a)if(remove)chosen.delete(r.id);else chosen.add(r.id);
  }
  if((op==="next"||op==="prev")&&focus)inspect=group[(group.indexOf(focus)+(op==="next"?1:group.length-1))%group.length].id;
  if(op==="star"&&focus)current.act("favourite",focus.id);
  if(op==="clear")chosen.clear();
  if(op==="trade"&&mode!=="inspect"&&chosen.size){
   const rows=stash.filter(r=>chosen.has(r.id));if(rows.length!==chosen.size)return;
   const q=quote(rows);
   if(q.guard&&!armed){armedAt=performance.now();armed=true;draw();return}
   if(armed&&performance.now()-armedAt<350)return;
   pending=performance.now();current.trade(mode,[...chosen],armed);armed=false;
  }
  draw();
 };
 let lastInv:ClientSession["inv"]|undefined,capacity=4,penalty="";
 return {
  get open(){return !el.hidden},
  show(){chosen.clear();filter="";inspect=0;last="";armed=false;pending=0;notice="";el.hidden=false},
  hide(){el.hidden=true;current=undefined;el.replaceChildren();clearTimeout(timer)},
  receipt(msg:string){if(!el.hidden){chosen.clear();pending=0;flash(msg)}},
  update(s:ClientSession,where:Mode,cap:number,weight:string,at=""){
   if(el.hidden)return;
   place=at;
   const signature=[at,s.inv.held,s.inv.bank.length,s.forts[s.slot],where,cap,weight].join("/");
   const dirty=last!==signature;
   const changed=current!==s||dirty||lastInv!==s.inv;
   current=s;capacity=cap;penalty=weight;
   if(pending&&performance.now()-pending>2400){pending=0;flash("Check stash & location")}
   if(!changed)return;
   lastInv=s.inv;last=signature;
   if(where!==mode){chosen.clear();mode=where}
   if(chosen.size){const live=new Set(s.inv.bank.map(r=>r.id));if([...chosen].some(id=>!live.has(id)))chosen.clear()}
   if(armed&&chosen.size===0)armed=false;draw();
  }
 };
}

