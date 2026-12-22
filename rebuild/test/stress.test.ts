import {test} from 'node:test'
import assert from 'node:assert/strict'
import {summary,type Sample} from '../src/stats.ts'
const frame=(ms:number):Sample=>({ms,calls:250,triangles:700000,cpu:1,host:1,ticks:1,physics:.3,npc:.1,submit:.5,gpu:null,meshes:null,heap:null,geometry:40,textures:20,programs:3})
test('intervals count stalls, thresholds and insufficient samples',()=>{
 const s=summary([10,10,20,40,60,110].map(frame))!
 assert.equal(s.fps,24);assert.equal(s.medianMs,30);assert.equal(s.p99,110)
 assert.deepEqual(Object.values(s.overMs).sort((a,b)=>a-b),[1,2,3,4])
 assert.equal(s.low1,null);assert.equal(s.msPerFrame.gpu,null);assert.equal(summary([]),null)
})
test('slowest intervals averaged before inversion',()=>{
 const s=summary([...Array(990).fill(10),...Array(9).fill(50),150].map(frame))!
 assert.equal(s.low1,1000/60);assert.equal(s.low01,1000/150)
})