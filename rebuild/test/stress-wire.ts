// Run with BFB_MAP=city via tsx. In-memory transport, no external services.
import { Match,walk } from './harness.ts'
import { encodeSnapshot } from '../src/net/codec.ts'
import assert from 'node:assert/strict'
for(const lag of [0,55]){
 const m=new Match(241)
 for(let j=0;j<4;j++){
  m.join('Bot'+j,lag)
  m.brains[j]=()=>walk(j+Math.floor(m.host.sim.tick/90),true)
 }
 m.seconds(2)
 const c=m.clients[0],{in:down,out:up,snaps}=c.stats
 const times:number[]=[],bytes:number[]=[]
 const tick=m.host.tick.bind(m.host)
 m.host.tick=()=>{const start=performance.now();tick();times.push(performance.now()-start)}
 for(let i=0;i<1200;i++){
  m.run(1)
  if(i%3===0)bytes.push(encodeSnapshot(m.host.sim,0,false).byteLength)
 }
 assert.equal(m.problems.length,0);assert.ok(m.clients.every(c=>c.status==='live'))
 times.sort((a,b)=>a-b)
 const avg=(xs:number[])=>xs.reduce((a,b)=>a+b)/xs.length
 console.log(JSON.stringify({rttMs:2*lag,hostTickMs:avg(times),p99:times[1187],snapshots:c.stats.snaps-snaps,downKiB:(c.stats.in-down)/20480,upKiB:(c.stats.out-up)/20480,meanDeltaBytes:avg(bytes),peakDeltaBytes:Math.max(...bytes)}))
}