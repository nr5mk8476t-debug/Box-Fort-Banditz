import { test } from "node:test";
import assert from "node:assert/strict";
import { bridgeVolume, deadlineBeat, depositCue, enginePitch, pickupNotes } from "../src/mix.ts";
test("pickup signatures rise in pitch and length for each tier",()=>{
  assert.deepEqual(pickupNotes.map(n=>n.length),[1,2,3,4,5]);
  pickupNotes.forEach((n,i)=>{if(i)assert.ok(n[0]>pickupNotes[i-1][0]);});
});
test("no double tick within a second, no false deposit after an interruption",()=>{
  assert.deepEqual([1,420,421,480,481,541,601].map(t=>depositCue(1,t,10,60)),[0,0,3,3,2,1,0]);
  assert.equal(depositCue(0,541,10,60),0);
  assert.equal(depositCue(540,541,10,60),0);
});
test("the deadline score has a clean start and stop, no replay between frames",()=>{
  assert.deepEqual([31,30,29.95,29.75,10,0,-1].map(deadlineBeat),[-1,0,0,1,80,-1,-1]);
});
test("an approaching car rises in pitch and a stopped car idles",()=>{
  assert.ok(enginePitch(1,1)>enginePitch(1,-1));
  assert.ok(enginePitch(0,0)<enginePitch(1,0));
  assert.equal(enginePitch(-1,0),enginePitch(0,0));
});
test("existing silent effects preferences carry over and saved channels stay independent",()=>{
  assert.deepEqual(bridgeVolume({sfxVolume:0}),{voiceVolume:0,ambienceVolume:0});
  assert.deepEqual(bridgeVolume({sfxVolume:.5,voiceVolume:0,ambienceVolume:1}),{voiceVolume:0,ambienceVolume:1});
});
test("day and night stay quiet until the final thirty seconds",()=>{
  for(const seconds of [31,60,90,180,270]) assert.equal(deadlineBeat(seconds),-1);
  assert.equal(deadlineBeat(.01),119);
});
