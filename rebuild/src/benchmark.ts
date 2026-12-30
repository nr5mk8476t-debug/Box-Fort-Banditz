import * as THREE from "three"
import { summary,type Sample } from './stats.js'
import { stops } from './route.js'
import { settings } from './settings.js'
import release from './release.json'
import { BUDGET } from './budget.js'
import type { View } from './render/view.js'
import './bench.css'
declare const __SOURCE__:string
export const seed=241
const heap=()=>((performance as Performance & {memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize||0)/1048576||null
const fmt=(n?:number|null)=>n==null?'—':n.toLocaleString('en-AU',{maximumFractionDigits:1})
const $=(id:string)=>document.getElementById(id)!
const target=60,TOTAL=stops.length*20
const keep=()=>['square','stream','arch','future'].map(k=>[k,new URLSearchParams(location.search).get(k)]).filter(([,v])=>v!==null).map(([k,v])=>'&'+k+'='+v).join('')
const go=(run:boolean)=>location.replace((run?'?map=city&benchmark=1':'?map=city')+keep())
export function benchmark(view:View,loadMs:number,start:()=>void,stop:()=>void,audio:()=>boolean,ready:Promise<unknown>=Promise.resolve(),slow:()=>unknown=()=>null){
 const root=document.createElement('section')
 root.id='stress';document.body.append(root)
 const mascot=document.querySelector('#boot svg')?.cloneNode(true)
 const renderer=view.renderer,canvas=renderer.domElement,gl=renderer.getContext() as WebGL2RenderingContext
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 const debug=gl.getExtension('WEBGL_debug_renderer_info')
 const gpuName=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):''
 const software=gpuName?/SwiftShader|llvmpipe|software|WARP|basic render/i.test(gpuName):null
 const rows:Sample[][]=stops.map(()=>[]),events:Record<string,number>[]=stops.map(()=>({}))
 const errors=new Set<string>(),waiting:{q:WebGLQuery,row:Sample}[]=[]
 let prepared=0
 let active=false,done=false,prep=0,warm=0,epoch=0,last=0,drawAt=0,n=0,beginHeap=heap(),pending:Sample|null=null
 let query:WebGLQuery|null=null,disjoint=0,initial='',lastUI=0
 const flags=()=>[innerWidth,innerHeight,canvas.width,canvas.height,devicePixelRatio]
 let dims=flags()
 const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
 const menuReady=performance.now()
 const intro=view.perf()
 const resources=()=>({...renderer.info.memory,programs:renderer.info.programs?.length??null})
 const initialResources=resources()
 root.innerHTML='<div class="sheet intro"><small>DEVELOPER TOOLS &nbsp; / &nbsp; RB28</small><h2>The Trashington<br>Stress Test</h2><p>Nine stops. Four bandits. One very nervous forklift.</p><p>Keep this tab visible for a short warm-up and three timed minutes. Results stay on this device.</p><button id="run241">START TEST</button> <button class="plain" id="back241">RETURN TO MENU</button></div>'
 if(mascot)root.firstElementChild!.prepend(mascot)
 // (RB30) as the menu does: nothing starts until every shader and model is on the graphics card. (It used to start at once, and the first stop paid for it.)
 const run=$('run241') as HTMLButtonElement,label=run.textContent;run.disabled=true;run.textContent='GETTING READY…'
 void ready.then(()=>{run.disabled=false;run.textContent=label})
 $('back241').onclick=()=>go(false)
 $('run241').onclick=()=>{
  prep=performance.now();dims=flags();initial=JSON.stringify(dims);beginHeap=heap()
  root.className='live'
  root.innerHTML='<aside><small id="stage">CHECKING FORKLIFT INSURANCE…</small><b id="readings">Preparing city</b><progress id="bar241" max="'+TOTAL+'"></progress><span id="time241"></span> <button id="cancel241">CANCEL</button></aside>'
  $('cancel241').onclick=()=>end('Cancelled')
  active=true
  if(document.hidden||view.failedModels) return end(document.hidden?'Hidden tab':'Asset load failed')
  try{start()}catch{end('Could not start simulation')}
 }
 addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(active)end('Cancelled');else go(false)}
  if(e.key==='Escape')e.preventDefault()
 },true)
 document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)end('Hidden tab')})
 canvas.addEventListener('webglcontextlost',()=>end('WebGL context lost'))
 addEventListener('error',()=>{if(active)end('Runtime or asset error')},true)
 addEventListener('unhandledrejection',()=>{if(active)end('Unhandled loading or game error')})
 const card=()=>(view.held.buffers+view.held.pictures+view.held.surfaces)/1048576
 const loads=()=>view.stream.log.filter(e=>epoch&&e.at>=epoch)
 const tidy=(e:ReturnType<typeof loads>[number])=>({shop:e.shop,triangles:e.triangles,workMs:e.ms,worstFrameMs:e.worst,frames:e.frames,metresToSpare:e.spare,putThere:e.jump})
 /** (RB29.2) the worst moment: where the camera was and what was in the picture, so it can be looked into afterwards */
 let most:{stage:number;triangles:number;calls:number;eye:number[];parts:[string,number,number][]}={stage:0,triangles:0,calls:0,eye:[],parts:[]}
 function census(stage:number,triangles:number,calls:number){
  const c=view.camera,f=new THREE.Vector3();c.getWorldDirection(f)
  const by=new Map<string,[number,number]>(),fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
  view.scene.traverseVisible(o=>{const m=o as THREE.InstancedMesh;if(!m.isMesh||!m.layers.test(c.layers))return
   if(m.frustumCulled&&!m.isInstancedMesh){if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();if(!fr.intersectsObject(m))return}
   const g=m.geometry,k=(m.name||((m as any).isSkinnedMesh?'bean':m.parent?.name||'?')).replace(/:.*/,''),e=by.get(k)??[0,0]
   e[0]+=Math.round(Math.min(g.drawRange.count,g.index?g.index.count:g.getAttribute('position').count)/3)*(m.isInstancedMesh?m.count:1);e[1]++;by.set(k,e)})
  return{stage,triangles,calls,eye:[c.position.x,c.position.y,-c.position.z,c.position.x+f.x*20,c.position.y+f.y*20,-c.position.z-f.z*20,c.fov].map(v=>+v.toFixed(2)),parts:[...by].map(([k,v])=>[k,...v] as [string,number,number]).sort((a,b)=>b[1]-a[1]).slice(0,26)}
 }
 const timings={host:0,ticks:0,physics:0,npc:0}
 function poll(){
  if(!ext)return
  const invalid=gl.getParameter(ext.GPU_DISJOINT_EXT)
  if(invalid)disjoint++
  while(waiting.length&&(invalid||gl.getQueryParameter(waiting[0].q,gl.QUERY_RESULT_AVAILABLE))){
   const {q,row}=waiting.shift()!
   if(!invalid)row.gpu=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
   gl.deleteQuery(q)
  }
 }
 function before(now:number,live:boolean){
  if(!active)return
  if(innerWidth!==dims[0]||innerHeight!==dims[1]||canvas.width!==dims[2]||canvas.height!==dims[3]||devicePixelRatio!==dims[4]){end('Resolution changed');return}
  if(!live){if(warm||performance.now()-prep>12000)end('Incomplete local simulation');return}
  if(!warm){warm=now;prepared=performance.now()-prep}
  if(!epoch&&now-warm>=5000)epoch=now
  if(pending){
   pending.ms=now-last
   if(pending.ms>0)rows[n].push(pending)
   else errors.add('Non-monotonic frame clock')
   pending=null
  }
  poll()
  if(epoch&&now-epoch>=TOTAL*1000){end();return}
  last=now
  const t=epoch?(now-epoch)/1000:0
  n=Math.floor(t/20)
  if(now-lastUI>250){
   lastUI=now
   const recent=rows[n].slice(-30),dt=recent.reduce((a,b)=>a+b.ms,0)/recent.length
   $('stage').textContent=epoch?(n+1)+'/'+stops.length+'   '+stops[n]:'Warm-up • counting cardboard…'
   $('readings').textContent=(recent.length?fmt(1000/dt)+' FPS · '+fmt(dt)+' ms':'Warming up')+' · '+renderer.info.render.calls+' calls · '+fmt(renderer.info.render.triangles)+' tris'
   ;($('bar241') as HTMLProgressElement).value=t
   $('time241').textContent=Math.floor(t/TOTAL*100)+'% · '+Math.ceil(TOTAL-t)+'s left'
  }
  return t
 }
 function beginDraw(){
  if(!active||!epoch)return
  drawAt=performance.now()
  if(ext&&waiting.length<12){query=gl.createQuery();if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query)}
 }
 function after(cpuStart:number){
  if(!active)return
  const now=performance.now()
  if(query)gl.endQuery(ext.TIME_ELAPSED_EXT)
  if(epoch){
   const info=renderer.info
   if(info.render.triangles>most.triangles+4000)most=census(n,info.render.triangles,info.render.calls)
   pending={ms:0,heap:rows[n].length%60===0?heap():null,card:rows[n].length%60===0?card():null,stream:view.stream.frameMs,calls:info.render.calls,triangles:info.render.triangles,geometry:info.memory.geometries,textures:info.memory.textures,
    programs:info.programs?.length??null,meshes:rows[n].length%60===0?view.perf().meshes:null,submit:now-drawAt,cpu:now-cpuStart,gpu:null,...timings}
   if(query)waiting.push({q:query,row:pending})
   query=null
  }
  timings.host=timings.ticks=timings.physics=timings.npc=0
 }
 function end(reason?:string){
  if(done)return
  done=true;active=false
  if(reason)errors.add(reason)
  const ending=heap(),finalResources=resources()
  if(query&&!gl.isContextLost()){gl.endQuery(ext.TIME_ELAPSED_EXT);gl.deleteQuery(query)}
  if(!gl.isContextLost())for(const p of waiting)gl.deleteQuery(p.q)
  waiting.length=0
  stop()
  const data=rows.flat(),overall=summary(data)
  const stages=stops.map((name,i)=>({name,events:events[i],stats:summary(rows[i])}))
  if(!overall||overall.elapsedMs<TOTAL*1000||stages.some(s=>!s.stats||!s.stats.hostTicks))errors.add('Incomplete route')
  if(!events[1].slide)errors.add('No street slide')
  if(!events[2].grab||!events[2].throw)errors.add('Hardware interaction missed')
  if(!events[3].play||!events[3].amp)errors.add('Instrument or amp response missed')
  if((events[4].throw??0)<4)errors.add('Incomplete lane throws')
  if(!loads().length)errors.add('No shop loaded')
  if(!events[5].punch||!events[5].throw)errors.add('No fight response')
  const worst=stages.filter(s=>s.stats).sort((a,b)=>a.stats!.fps-b.stats!.fps)[0]
  const spike=stages.find(s=>s.stats?.worstMs===overall?.worstMs)
  const {fov,night,pratfall,reducedMotion,screenShake,muted,masterVolume,sfxVolume,ambienceVolume}=settings
  const config={graphics:["Performance","Balanced","High"][settings.graphics],dayCycle:true,resolution:JSON.parse(initial||JSON.stringify(flags())),scale:renderer.getPixelRatio(),fov,night,pratfall,reducedMotion,screenShake,muted,masterVolume,sfxVolume,ambienceVolume,audio:audio(),antialias:gl.getContextAttributes()?.antialias,software}
  const report={slowFrames:slow(),worstView:{...most,stage:stops[most.stage]},scenarioSetup:'Four max-level forts, full display slots. Seeded city, scripted steering and camera cuts. Street sprint, hardware throw and forklift patrol, instruments and amp, four lane throws, four-way brawl.',game:release.version,commit:__SOURCE__,benchmark:'RB27.1',seed,valid:!errors.size,issues:[...errors],localPlayers:4,network:'In-memory solo host, no live network',secondsPerStage:20,config,
   browser:navigator.userAgent.match(/(?:Chrome|Firefox|Version)\/[\d.]+/)?.[0]??null,os:navigator.userAgent.match(/Windows|Android|Mac OS|Linux|iPhone/)?.[0]??null,
   frameLimit:'Browser display sync possible. No explicit game cap. Refresh rate unknown.',targetFps:target,
   overall,stages,slowest:worst?.name,largestSpikeAt:spike?.name,
   shops:{streamed:view.stream.enabled,loads:loads().filter(e=>e.what==='load').map(tidy),unloads:loads().filter(e=>e.what==='unload').map(tidy)},
   memory:{heapBudgetMiB:BUDGET.heapMB,cardBudgetMiB:BUDGET.gpuMB,cardMiB:{meshes:view.held.buffers/1048576,pictures:view.held.pictures/1048576,surfaces:view.held.surfaces/1048576,shopInsides:view.stream.bytes/1048576},initialResources,finalResources,startMiB:beginHeap,endMiB:ending,postStopMiB:null as number|null},
   loadMs:{page:nav?.loadEventEnd||null,menuReady,cityReady:loadMs,assets:intro.assetLoadMs,build:intro.buildMs,preparation:warm?prepared:null,warmup:epoch?epoch-warm:null,
    slowResources:performance.getEntriesByType('resource').filter(e=>e.duration>250).map(e=>Math.round(e.duration))},
   gpuTimerAvailable:!!ext,disjoint,notes:['Resolution = viewport width, height, buffer width, height, DPR. Scale = buffer / CSS.','FPS = frames / elapsed seconds. Lows invert mean slowest ceil(1% or 0.1%) intervals, min 100 or 1000 samples. Intervals follow the frame that opened them.',
   'CPU times overlap. Host includes bots. Physics includes movement and item processing. NPC timing covers staff and police. Submission includes view updates. GPU samples asynchronous, null if unavailable.',
   'Visible mesh traversal sampled every 60 frames before frustum rejection. Resource counts are not VRAM. Card memory = what the page asked for: buffers, pictures and surfaces, without the driver\'s own. Heap sampled every 60 frames, browser-reported JS, no forced GC. Post-stop includes results and city.',
   'Ball throws use loot physics. No scored lanes or rack knockdown in this build. Forklift runs its existing patrol. Audio CPU unavailable. Local only.']}
  const obs:string[]=[]
  if(overall){
   if(overall.heapMiB&&overall.heapMiB.peak>BUDGET.heapMB)obs.push('Sampled JS heap exceeds '+BUDGET.heapMB+' MiB. This includes diagnostics.')
   if(overall.calls.peak>BUDGET.draws)obs.push('Peak calls exceed '+BUDGET.draws+'.')
   if(overall.triangles.peak>BUDGET.triangles)obs.push('Peak triangles exceed 700,000.')
   if(overall.p99>BUDGET.frameP99Ms)obs.push('P99 exceeds 20 ms.')
   if(overall.msPerFrame.gpu&&overall.msPerFrame.gpu.avg>1000/target)obs.push('Sampled GPU time exceeds the frame target. GPU pressure is possible.')
   if(overall.msPerFrame.client!.avg>1000/target)obs.push('Client CPU time exceeds the frame target. Check submission and simulation.')
  }
  const st=overall?.streaming
  if(st?.whileLoading&&st.otherwise)obs.push('Shops loading: '+fmt(st.whileLoading.avgMs)+' ms a frame (worst '+fmt(st.whileLoading.worstMs)+'), against '+fmt(st.otherwise.avgMs)+' ms (worst '+fmt(st.otherwise.worstMs)+') otherwise. '+loads().filter(e=>e.what==='load').length+' loads, '+loads().filter(e=>e.what==='unload').length+' unloads.')
  if(overall?.cardMiB)obs.push('Peak memory: '+fmt(overall.heapMiB?.peak)+' MiB in the browser, '+fmt(overall.cardMiB.peak)+' MiB on the graphics card.')
  if(software)obs.push('Software rendering detected. Do not use this run to rate your graphics card.')
  const historyKey='bfb.stress.271'
  let history:typeof report[]=[]
  try{history=JSON.parse(localStorage.getItem(historyKey)||'[]')}catch{}
  if(!Array.isArray(history))history=[]
  const prior=history[0]
  if(prior?.memory&&prior.overall)obs.push(JSON.stringify(prior.config)!==JSON.stringify(config)?'Settings changed. Avoid direct comparison.':'Previous local run • '+prior.game+' · '+fmt(prior.overall?.fps)+' FPS · end heap '+fmt(prior.memory?.endMiB)+' MiB.')
  const colour=(v?:number|null)=>v==null?'grey':v>=target?'green':v>=target*.8?'orange':'red'
  const box=(label:string,value:string)=>'<div><small>'+label+'</small><b>'+value+'</b></div>'
  root.className=''
  root.innerHTML='<div class="sheet results"><small class="'+(report.valid?'green':'red')+'">'+(report.valid?'VALID LOCAL RUN':'INVALID • '+[...errors].join(' / '))+'</small><h2>Trashington Stress Test Results</h2><div class="numbers">'+box('Average FPS',fmt(overall?.fps))+box('1% low',fmt(overall?.low1))+box('Mean frame',fmt(overall?.avgMs)+' ms')+box('Peak calls',fmt(overall?.calls.peak))+box('Peak triangles',fmt(overall?.triangles.peak))+box('Worst spike',fmt(overall?.worstMs)+' ms')+'</div><p>Slowest • '+(worst?.name??'—')+' &nbsp; / &nbsp; Largest spike • '+(spike?.name??'—')+'</p><table><thead><tr><th>Location</th><th>FPS</th><th>1% low</th><th>P99 ms</th><th>Calls ↑</th><th>Tris ↑</th></tr></thead><tbody>'+stages.map(({name,stats:s})=>'<tr><td>'+name+'</td><td class="'+colour(s?.fps)+'">'+fmt(s?.fps)+'</td><td>'+fmt(s?.low1)+'</td><td>'+fmt(s?.p99)+'</td><td>'+fmt(s?.calls.peak)+'</td><td>'+fmt(s?.triangles.peak)+'</td></tr>').join('')+'</tbody></table><p>60 FPS target · green ≥60 / orange ≥48 / red below 48 / grey unavailable. Display sync may cap FPS.</p><p id="observations"></p><label class="ask241"><input type="checkbox" id="card241"> Put my graphics card\'s name in what I copy</label><p>Nothing is sent anywhere. Press COPY RESULTS and paste it to whoever asked for it.</p><div class="actions"><button id="copy241">COPY RESULTS</button><button id="save241">DOWNLOAD REPORT</button><button id="again241">RUN AGAIN</button><button id="packed241">'+(new URLSearchParams(location.search).get('future')?'TEST TODAY\'S CITY':'TEST THE PACKED CITY')+'</button><button id="menu241" class="plain">RETURN TO MENU</button></div><textarea id="manual241" hidden aria-label="Select and copy report"></textarea></div>'
  $('observations').textContent=obs.join(' ')||'No measured budget overrun. Averages alone cannot identify a bottleneck.'
  /** (RB39.5) the part a person reads: the same words on the screen, in the clipboard and in the file. The name of the graphics card goes in only if they tick the box */
  const card241=()=>($('card241') as HTMLInputElement|null)?.checked&&gpuName?gpuName:null
  const plain=()=>overall?[
   'Average '+fmt(overall.fps)+' FPS, and '+fmt(overall.low1)+' in the slowest 1% of frames'+(software?' (drawn in software: not a graphics card)':''),
   'Long frames: '+(overall.overMs[33.33]??0)+' over 33 ms, '+(overall.overMs[50]??0)+' over 50, '+(overall.overMs[100]??0)+' over 100. The worst was '+fmt(overall.worstMs)+' ms'+(spike?', at '+spike.name:''),
   'Steadiness: half of all frames within '+fmt(overall.medianMs)+' ms, 95% within '+fmt(overall.p95)+', 99% within '+fmt(overall.p99),
   'Most in one picture: '+fmt(overall.triangles.peak)+' triangles, '+fmt(overall.calls.peak)+' draws',
   'Memory: '+fmt(overall.heapMiB?.peak)+' MiB in the browser at most, '+fmt(overall.cardMiB?.peak)+' MiB on the graphics card',
   'Picture: '+canvas.width+' x '+canvas.height+', '+config.graphics+' graphics'+(new URLSearchParams(location.search).get('future')?', THE PACKED FUTURE CITY':', today\'s city'),
   'Browser: '+(report.browser??'?')+' on '+(report.os??'?')+(card241()?' • '+card241():''),
   ...stages.filter(s=>s.stats).map(s=>'  '+s.name+': '+fmt(s.stats!.fps)+' FPS, slowest 1% '+fmt(s.stats!.low1))
  ].join('\n'):'The route did not finish.'
  const json=()=>JSON.stringify({...report,graphicsCard:card241()??undefined,summary:plain(),observations:obs},(_,v)=>typeof v==='number'?+v.toFixed(4):v,2)
  $('again241').onclick=()=>location.reload()
  $('menu241').onclick=()=>go(false)
  $('packed241').onclick=()=>location.replace('?map=city&benchmark=1'+(new URLSearchParams(location.search).get('future')?'':'&future=1')) // (RB39.5: fifteen more shops and four landmarks in stand-ins: will tomorrow's city run on this computer?)
  $('copy241').onclick=async()=>{
   const value='TRASHINGTON STRESS TEST • '+release.version+'\n'+plain()+'\n\n'+$('observations').textContent+'\n\nEVERYTHING ELSE (for whoever is reading the numbers)\n'+json()
   try{await navigator.clipboard.writeText(value);$('copy241').textContent='COPIED!'}catch{
    const box=$('manual241') as HTMLTextAreaElement;box.hidden=false;box.value=value;box.select();box.scrollIntoView();$('copy241').textContent='PRESS CTRL/CMD + C'
   }
  }
  $('save241').onclick=()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json()],{type:'application/json'}));a.download='Trashington-'+release.version+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  rows.forEach(r=>r.length=0);data.length=0
  setTimeout(()=>{report.memory.postStopMiB=heap();if(report.valid)try{localStorage.setItem(historyKey,JSON.stringify([report,...history.slice(0,2)]))}catch{}},300)
 }
 return {before,beginDraw,after,end,timings,get done(){return done},event(k:string){if(epoch&&active)events[n][k]=(events[n][k]||0)+1}}
}