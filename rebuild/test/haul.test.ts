import {test} from "node:test";
import assert from "node:assert/strict";
import {homeGuide,haul,depositHint} from "../src/haul.ts";
import {LOOT} from "../src/sim/loot.ts";
import {TRICKS} from "../src/sim/gear.ts";
import {MATCH} from "../src/sim/tune.ts";
import {SIM_HZ} from "../../shared/src/constants.ts";
test("home compass follows facing and measures straight-line distance",()=>{
  assert.equal(homeGuide(3,4,0,60,0,0).distance,5);
  assert.equal(homeGuide(1,0,Math.PI/2,60,0,0).angle,0);
  assert.equal(homeGuide(0,1,Math.PI/2,60,0,0).angle,-Math.PI/2);
});
test("a second item can bank later and leaving resets the countdown",()=>{
  const t=7*SIM_HZ;
  assert.equal(homeGuide(0,0,0,12,SIM_HZ,t).remaining,MATCH.bank-6);
  assert.equal(homeGuide(0,0,0,12,t,t).remaining,MATCH.bank);
  assert.equal(homeGuide(0,0,0,12,0,t).remaining,MATCH.bank);
});
test("warnings account for time already banked",()=>{
  assert.equal(homeGuide(1,1,0,26,0,0).warning,"");
  assert.match(homeGuide(1,1,0,25,0,0).warning,/Head home/);
  assert.match(homeGuide(1,1,0,9,0,0).warning,/Too late/);
  assert.equal(homeGuide(0,0,0,9,60,300).warning,"");
});
test("count duplicate loot but ignore missing stock and Dirty Tricks",()=>{
  const dirty=TRICKS.map(t=>LOOT.findIndex(l=>l.id===t.loot));
  const k=LOOT.findIndex((l,i)=>l.cash>0 && !dirty.includes(i));
  assert.deepEqual(haul([k,k,...dirty,-1]),{count:2,value:2*LOOT[k].cash});
});

test("long routes and bulky loads trigger earlier warnings without predicting failure",()=>{
  assert.equal(homeGuide(80,0,0,32,0,0).warning,"");
  assert.equal(homeGuide(80,0,0,32,0,0,.5).warning,"Head home now");
  assert.equal(homeGuide(180,0,0,32,0,0).warning,"Head home now");
  assert.equal(homeGuide(3,0,0,18,0,0,1,true).warning,"");
});
test("an interrupted deposit gives a useful action unless time is up",()=>{
  assert.match(depositHint(false,false,true,"Head home now"),/Timer reset/);
  assert.equal(depositHint(true,true,false,""),"Stand up to restart");
  const late=homeGuide(0,0,0,MATCH.bank,0,0).warning;
  assert.match(depositHint(true,true,false,late),/Too late/);
  assert.equal(depositHint(true,false,true,""),"");
});
