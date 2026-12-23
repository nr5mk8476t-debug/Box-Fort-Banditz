export type Sample = {
 ms:number; calls:number; triangles:number; cpu:number; host:number; ticks:number;
 physics:number; npc:number; submit:number; gpu:number|null; meshes:number|null;
 heap:number|null; card?:number|null; stream?:number; geometry:number; textures:number; programs:number|null
}
export function summary(rows:Sample[]){
 if(!rows.length)return null
 const sorted=rows.map(r=>r.ms).sort((a,b)=>a-b)
 const sum=(v:number[])=>v.reduce((a,b)=>a+b,0)
 const mean=(v:number[])=>sum(v)/v.length
 const p=(q:number)=>sorted[Math.ceil(q*sorted.length)-1]
 const median=(v:number[])=> (v[Math.floor(v.length/2)]+v[Math.floor((v.length-1)/2)])/2
 const low=(n:number)=>rows.length<n?null:1000/mean(sorted.slice(-Math.ceil(rows.length/n)))
 const metric=(key:keyof Sample)=>{
  const v=rows.map(r=>r[key]).filter((x):x is number=>x!==null)
  return v.length?{avg:mean(v),peak:v.reduce((a,b)=>Math.max(a,b)),samples:v.length}:null
 }
 const elapsed=sum(sorted), ticks=sum(rows.map(r=>r.ticks))
 return {frames:rows.length,elapsedMs:elapsed,fps:1000*rows.length/elapsed,medianFps:median(sorted.map(ms=>1000/ms)),low1:low(100),low01:low(1000),
 avgMs:mean(sorted),medianMs:median(sorted),p95:p(.95),p99:p(.99),worstMs:p(1),
 overMs:Object.fromEntries([16.67,33.33,50,100].map(t=>[t,sorted.filter(x=>x>t).length])),
 calls:metric('calls')!,triangles:metric('triangles')!,visibleMeshes:metric('meshes'),geometry:metric('geometry'),
 textures:metric('textures'),programs:metric('programs'),heapMiB:metric('heap'),cardMiB:metric('card'),streaming:streaming(rows),hostTicks:ticks,
 meanHostTickMs:ticks?sum(rows.map(r=>r.host))/ticks:null,
 msPerFrame:{client:metric('cpu'),hostWithBots:metric('host'),movementAndPhysics:metric('physics'),staffPolice:metric('npc'),viewSubmission:metric('submit'),gpu:metric('gpu')}}
}
/** (RB27.1) the frames in which a shop's inside was being built, sent or let go, set beside all the others */
function streaming(rows:Sample[]){
 const on=rows.filter(r=>(r.stream??0)>.15),off=rows.filter(r=>(r.stream??0)<=.15)
 const of=(l:Sample[])=>{const s=l.map(r=>r.ms).sort((a,b)=>a-b);return s.length?{frames:s.length,avgMs:s.reduce((a,b)=>a+b,0)/s.length,p99:s[Math.ceil(.99*s.length)-1],worstMs:s[s.length-1]}:null}
 return on.length?{whileLoading:of(on),otherwise:of(off),workMs:{avg:on.reduce((a,r)=>a+r.stream!,0)/on.length,worst:Math.max(...on.map(r=>r.stream!))}}:null
}
