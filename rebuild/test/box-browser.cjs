const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const server=await (await import('vite')).preview({preview:{host:'127.0.0.1',port:4432}});
 let browser;
 try{
 browser=await chromium.launch({executablePath:process.env.BRAVE||"C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",headless:true,args:["--enable-unsafe-swiftshader","--disable-extensions","--no-first-run"]});
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 const root=server.resolvedUrls.local[0]+'?map=city';
 await page.goto(root+'&test=1&solo=1&rounds=0&bots=0&clock=manual');
 await page.waitForFunction(()=>window.__rb?.mode==='solo');
 const step=async(n=21)=>page.evaluate(n=>window.__rb.skip(n),n);
 const key=async k=>{await page.keyboard.press(k);await step()};
 const click=async k=>{await page.click('[data-do="'+k+'"]',{timeout:7000});await step()};
 await step(60);
 await page.evaluate(()=>{const a=window.__rb,m=a.map().forts[0].mat;a.place(0,m.x,m.z);a.skip(20);
 for(const name of ['guitar','cuddle_cub','box_of_screws','tax_goose','claw_teddy','cuddle_cub','power_drill','bowling_shoes','laser_level','snare_drum']){
 a.give(0,name);a.skip(24);a.act("bank");a.skip(12)}
 a.give(0,'bag_of_bolts');a.skip(16);a.give(0,'cello');a.skip(20)});
 const state=()=>page.evaluate(()=>window.__rb.inv());const carried=await state();
 await key('Tab');await page.locator('#lootbox').waitFor({timeout:4000});
 const snap=async name=>{await page.waitForTimeout(350);await page.screenshot({path:'../'+name+'.png'});console.log(name,await page.locator('#lootbox').innerText().then(s=>s.slice(-420)))};
 console.log('open',await page.locator('#lootbox').innerText().then(s=>s.slice(0,220)));const first=await page.locator('#lootbox .view').first().getAttribute('data-do');
 await click('star');await click('one');await snap('inventory');
 const initial=await state();assert.equal(initial.held,carried.held);assert.deepEqual(initial.pockets,carried.pockets);assert(initial.bank.some(r=>r.favourite));
 await click('trade');assert.equal((await state()).bank.length,initial.bank.length);await snap('scrap');await page.waitForTimeout(450);
 await click('trade');assert.equal((await state()).bank.length,initial.bank.length-1);
 await key('Escape');await page.evaluate(()=>{const a=window.__rb,m=a.map().sellPad;a.place(0,m.x,m.z);a.skip(25)});
 await key('Tab');
 await page.selectOption('#lootbox [data-sort]','cash');
 const buttons=await page.locator('#lootbox .tick').evaluateAll(xs=>xs.map(x=>x.dataset.do));
 for(const k of buttons.slice(0,2))await click(k);
 await snap('sale');await click('trade');assert((await state()).cash>initial.cash);
 await page.setViewportSize({width:1280,height:720});await key('Tab');await key('Tab');
 console.log('layout',await page.evaluate(()=>[...document.querySelectorAll('#lootbox aside,#lootbox main')].map(e=>[e.clientWidth,e.scrollWidth])));
 const before=await state();
 await page.selectOption("#lootbox [data-filter]","pocket");
 assert.deepEqual((await state()).bank,before.bank);
 await page.selectOption("#lootbox [data-filter]","");
 console.log("large fixture",await page.evaluate(()=>{
   const a=window.__rb,v=a.inv(),original=v.bank;
   v.bank=Array.from({length:1000},(_,id)=>({...original[id%original.length],id:id+100}));
   a.skip(20);const node=document.querySelector("#lootbox .bins"),count=node.children.length;
   const durations=[];for(let i=0;i<20;i++){
    const start=performance.now();document.querySelector("#lootbox [data-sort]").dispatchEvent(new Event("change",{bubbles:true}));document.querySelector("#lootbox article").getBoundingClientRect();durations.push(performance.now()-start)
   }
   const bins=document.querySelector("#lootbox .bins");a.skip(21);
   const stable=bins===document.querySelector("#lootbox .bins");v.bank=original;
   return {count,stable,meanMs:durations.reduce((x,y)=>x+y,0)/20,heapMiB:performance.memory?.usedJSHeapSize/1048576};
 }));
 await page.goto(root+"&solo=1&rounds=0&bots=0");
 await page.waitForSelector("#hud",{timeout:12000});
 await page.keyboard.press("Tab");await page.waitForSelector("#lootbox article",{timeout:5000});
 await page.keyboard.press("Tab");await page.waitForSelector("#lootbox",{state:"hidden"});
 await page.waitForTimeout(800);
 assert.equal(await page.locator("#pause").isVisible(),false);
 assert.equal(errors.length,0);console.log("PASS",first);
 }finally{await browser?.close();server.httpServer.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
