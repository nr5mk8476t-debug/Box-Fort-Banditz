const root=require('node:path').resolve(process.argv[2]||'.')
const {SCREW_LOOSE:plan}=require(root+'/rebuild/src/sim/shops.ts')
const {stockFixture}=require(root+'/rebuild/src/render/stock.ts')
const {LOOT}=require(root+'/rebuild/src/sim/loot.ts')
const fs=require('fs'), z=require('zlib')
const parts=[]
const t={
 box(u,v,w,d,y,h,c,opt){parts.push([0,8-u-w/2,y+h/2,-2-v-d/2,w,h,d,c])},
 round(u,v,y,d,h,c,a='y'){parts.push([{y:1,u:2,v:3}[a],8-u,y,-2-v,d,h,d,c])}
}
plan.fixtures.forEach((f,i)=>{
 if(['shelf','rack'].includes(f.kind))stockFixture(t,{plan},f,i,0xf79425)
})
const slots=[...plan.loot,plan.centre].map(l=>{
 const k=LOOT.find(x=>x.id==l.item)
 fs.copyFileSync(root+'/assets/viewer/public/models/loot/'+l.item+'.glb','godot/assets/loot/'+l.item+'.glb')
 return {...l,name:k.name,cash:k.cash,size:k.size,rarity:k.rarity}
})
const raw=Buffer.from(JSON.stringify(parts.map(p=>p.map(n=>Math.round(n*10000)/10000))))
fs.writeFileSync('godot/assets/shop.json',JSON.stringify({fixtures:plan.fixtures,slots,bytes:raw.length,stock:z.deflateSync(raw).toString('base64')})+'\n')
console.log(parts.length,slots.map(s=>[s.name,s.cash,s.rarity]),fs.statSync('godot/assets/shop.json').size)
