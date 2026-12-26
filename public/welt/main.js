import {governor,frameSize} from './pace.js'
import {boxGesture} from './selection.js'
import {W,H,places,landscape,clamp,sin,cos,min,max,exp,abs,round,PI,atan2,hypot,smooth,mix,camera} from './world.js'
import {$,spots,hud} from './ui.js'

import {home,field,meshes} from './realm.js'
import {kingdom} from './game.js'
const free=new URLSearchParams(location.search).get('frei')==='1'
let play
const closest=free?24:12.5
let objects=meshes()
let tier=matchMedia('(pointer:coarse)').matches?1:0
const measure=governor(tier)
let view=$('view'),game,draw,worker,ctx,busy=false,pending,renderMode='WebGL 2',framePending=false
let pose={...places.bend},goal={...pose},name='bend',zoomLock=null
const keys=new Set(),contacts=new Map(),quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
let gesture,wasTap=-1e6,lastX=0,lastY=0,last=0,dirty=true,still=0,lastPaint=0,lastHud=0
const now=()=>performance.now()
const width=()=>view.clientWidth||innerWidth,height=()=>view.clientHeight||innerHeight
const here=(p=pose)=>camera(game,p,width(),height())
const fit=()=>min(1.04*width(),1.08*height())*max(W/width(),H/height())*1.27
const shortest=t=>atan2(sin(t),cos(t))
const progress=()=>$('boot').querySelector('progress').value++
const reveal=()=>{
 const screen=$('boot')
 if(!screen.classList.contains('done')){
  screen.classList.add('done')
  setTimeout(()=>screen.hidden=true,350)
  view.focus({preventScroll:true})
 }
}
function fail(err){
 console.error(err);$('boot').hidden=false;$('boot').classList.remove('done')
 if(!$('boot').querySelector('a'))$('message').textContent='Das Tal konnte nicht geladen werden.'
 $('retry').hidden=false
}
$('retry').onclick=()=>location.reload()

async function textures(){
 const pairs=await Promise.all(['erde','krone','laube','fels'].map(async key=>{
   const files=key==='erde'||key==='krone'?[key+'0.webp',key+'1.webp']:[key+(key==='fels'?'.png':'.webp')]
   const imgs=await Promise.all(files.map(async file=>{
    const i=new Image();i.src='/welt/'+file;await i.decode();progress();return i
   }))
   const w=imgs[0].naturalWidth,h=imgs[0].naturalHeight,buf=document.createElement('canvas')
   buf.width=w;buf.height=h*imgs.length
   const c=buf.getContext('2d',{willReadFrequently:true})
   imgs.forEach((v,i)=>c.drawImage(v,0,i*h))
   const data=c.getImageData(0,0,w,buf.height).data
   buf.width=buf.height=1
   return [key,{width:w,height:h*imgs.length,data}]
 }))
 return Object.fromEntries(pairs)
}
function resize(w,h){
 if(view.width!==w||view.height!==h){view.width=w;view.height=h}
}
function display({data}){
 const {w,h,pixels}=data
 resize(w,h);ctx.putImageData(new ImageData(pixels,w,h),0,0);busy=false
 reveal()
 if(pending){pending=null;touch()}
 else if(still&&now()-last>29)schedule()
 else if(play&&pose.d<800)schedule()
}
let local=null
function post(data){
 if(busy){pending=true;return}
 busy=true
 if(worker)worker.postMessage(data)
 else {const c=camera(game,data.pose,data.w,data.h);display({data:{...data,pixels:local(c,data.fast,objects(play?.g,c,play?.battle))}})}
}
async function start(){
 const [g,images]=await Promise.all([landscape(undefined,progress),textures()])
 game=g
 const gl=view.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
 if(gl){
  try{
   const {gpu}=await import('./gpu.js')
   draw=gpu(gl,g,images)
   objects=meshes(g,touch)
  }catch(e){
   console.warn(e)
   const canvas=view.cloneNode(false)
   view.replaceWith(canvas);view=canvas
  }
 }
 if(!draw){
  renderMode='Software-3D'
  ctx=view.getContext('2d',{alpha:false})
  try{
   worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
   worker.onmessage=display;worker.onerror=fail
   const {y,wet,trees,boxes}=g
   worker.postMessage({model:{y,wet,trees,boxes},assets:images},Object.values(images).map(a=>a.data.buffer))
  }catch{
   worker?.terminate();worker=null
   local=(await import('./cpu.js')).raster(game,images)
  }
 }else{
   view.addEventListener('webglcontextlost',event=>{
    event.preventDefault();fail('WebGL')
   })
 }
 progress()
 $('mode').textContent=renderMode+' · 9,216 × 6,144 km · Freie Erkundung'
 if(!free){
   places.home=width()<height()?{...home,d:116,p:.635}:home
   places.field=field;name='home'
   pose={...places.home};goal={...pose}
   play=await kingdom(g,jump,touch,()=>here(),()=>name==='home'&&!gesture,objects.submit)
   if(play.g.contest){pose={...places.home};goal={...pose}}
   $('mode').textContent=renderMode+' · 9,216 × 6,144 km · Falkenfurt'
   setInterval(()=>{if(!document.hidden&&now()-last>85)schedule()},96)
 }else document.querySelectorAll('.playHelp').forEach(el=>el.hidden=true)
 bind();tick()
}

function present(t,moving){
 const w=width(),h=height()
 if(draw){
  const [a,b]=frameSize(w,h,devicePixelRatio,tier)
  resize(a,b)
  const c=camera(game,pose,a,b)
  c.instanced=true;c.tier=tier;c.moving=moving
  const state=play?.g,battle=play?.battle
  c.battle=!!(battle||state?.raid||state?.rival?.folk?.length||state?.shots?.length||
    state&&(state.folk.length+(state.rival?.folk.length||0)>100))
  const scene=objects(state,c,battle)
  if(play&&!scene&&c.d<=3100)return
  draw(c,quiet?0:t*.001,tier>0,scene);reveal()
 }else{
  if(busy){pending=true;return}
  const mass=(play?.g.folk.length||0)+(play?.g.rival?.folk.length||0)>300
  const fast=moving||mass
  const scale=min(1.15,Math.sqrt((fast?132000:play?580000:1300000)/(w*h)))
  const a=round(w*scale),b=round(h*scale)
  const {surface,blocked,wet,water,...state}=play?.g||{}
  post({pose:{...pose},fast,w:a,h:b,state:play?state:null,battle:play?.battle})
 }
 $('viewer').classList.toggle('closeup',!!play&&pose.d<65)
 const camera2d=here()
 play?.overlay(camera2d)
 if(t-lastHud>110||!lastHud){hud(camera2d,name,play?.g);lastHud=t}
 lastPaint=t
}
function bounded(p){
 p.x=clamp(p.x,0,W);p.z=clamp(p.z,0,H);p.d=clamp(p.d,closest,fit())
 p.p=clamp(p.p,max(.135+.21*(1-smooth(closest,29,p.d)),smooth(3300,fit(),p.d)*1.48),PI*.5)
}
function schedule(){
 if(!framePending){framePending=true;requestAnimationFrame(()=>{framePending=false;tick()})}
}
function touch(){
 dirty=true
 if(game)schedule()
}
function adjust(dx,dz){
 const c=cos(goal.a),s=sin(goal.a)
 goal.x+=dx*c-dz*s;goal.z+=dx*s+dz*c
 zoomLock=null;name=''
}
function lock(target,px,py){
 if(!target)return
 const c=here(),p=c.cast(px,py)
 if(p&&hypot(target.x-p.x,target.z-p.z)<pose.d*.7){
  const u=clamp(target.x-p.x,-pose.d*.22,pose.d*.22),v=clamp(target.z-p.z,-pose.d*.22,pose.d*.22)
  goal.x=pose.x+=u;goal.z=pose.z+=v
 }
}
function tick(){
 if(!game||$('info').open||document.hidden)return
 const t=now(),dt=min(.09,max(0,t-last)*.001)
 if(last&&draw&&lastPaint&&last===lastPaint&&(play&&pose.d<800||t<still))tier=measure(t-last)
 last=t
 play?.advance(t)
 const k=(a,b)=>Number(keys.has(a)||keys.has(b))
 const dx=k('d','arrowright')-k('a','arrowleft'),dz=k('s','arrowdown')-k('w','arrowup')
 if(dx||dz){
  const speed=goal.d*dt*(keys.has('shift')?1.28:.53)
  adjust(dx*speed,dz*speed)
 }
 if(keys.size){
  goal.a+=(k('e','right')-k('q','left'))*dt*1.35
  goal.p+=(k('r','r')-k('f','f'))*dt*1.01
  goal.d*=exp((k('-','out')-k('+','in'))*dt*1.85)
  zoomLock=null;name=''
 }
 bounded(goal)
 const f=quiet||gesture?1:1-exp(-max(.003,dt)*18)
 const old={...pose}
 for(const a of ['x','z','a','d','p']){
   const diff=goal[a]-pose[a]
   pose[a]=abs(diff)<(a==='a'||a==='p'?.00025:.056)?goal[a]:mix(pose[a],goal[a],f)
 }
 if(zoomLock){
   lock(zoomLock.target,zoomLock.x,zoomLock.y)
   if(pose.d===goal.d&&pose.p===goal.p)zoomLock=null
 }
 bounded(pose)
 const moved=['x','z','d','p','a'].some(a=>old[a]!==pose[a])
 if(moved||keys.size)still=t+120
 const anim=t<still
 // Reduced motion suppresses decorative movement and camera inertia.
 // Unit movement and incoming fire still follow the display refresh.
 const live=play&&pose.d<800
 const due=draw?(live||(!quiet&&t-lastPaint>32)):live&&t-lastPaint>(pose.d<195?30:47)
 if(dirty||moved||(anim&&keys.size)||(!anim&&still)||due){
  present(t,anim)
  if(!anim)still=0
  dirty=false
 }
 if(anim||keys.size||moved||(draw?(live||!quiet):live&&!busy))schedule()
}
function jump(k){
 const spot=places[k]
 name=k;zoomLock=null
 Object.assign(goal,spot,{a:pose.a+shortest(spot.a-pose.a)})
 if(k==='all')goal.d=fit()*.94
 touch()
}
function zoom(v,x=width()/2,y=height()/2){
 const point=here().cast(x,y)
 zoomLock=point&&v<1?{target:point,x,y}:null
 goal.d=clamp(goal.d*v,closest,fit());name='';touch()
}
function track(){
 const [f,s]=contacts.values()
 if(!f){gesture=null;return}
 const [x,y,b]=f
 if(!s){gesture={x,y,turn:b,at:here().cast(x,y)};return}
 const dx=s[0]-x,dy=s[1]-y
 gesture={x:x+dx/2,y:y+dy/2,d:hypot(dx,dy),a:atan2(dy,dx)}
}
function drag(e){
 if(!contacts.has(e.pointerId)||!gesture)return
 const prev=gesture
 const entry=contacts.get(e.pointerId)
 entry[0]=e.clientX;entry[1]=e.clientY
 const u=sin(pose.p),ratio=pose.d/min(width()*1.04,height()*1.08)
 const dx=e.clientX-prev.x,dz=e.clientY-prev.y
 name='';zoomLock=null
 if(contacts.size>=2){
   track()
   goal.d*=max(1,prev.d)/max(1,gesture.d)
   goal.a-=shortest(gesture.a-prev.a)
   goal.p+=(gesture.y-prev.y)*.0042
   if(!prev.anchor)prev.anchor=here().cast(prev.x,prev.y)
   gesture.anchor=prev.anchor
   if(gesture.anchor){
    zoomLock={target:gesture.anchor,x:gesture.x,y:prev.originY??prev.y}
    gesture.originY=zoomLock.y
   }else adjust((prev.x-gesture.x)*ratio,0)
 }else if(prev.turn){
   goal.a+=dx*.006;goal.p+=dz*.005
   gesture.x=e.clientX;gesture.y=e.clientY
 }else{
   adjust(-dx*ratio,-dz*ratio/max(.23,u))
   gesture.x=e.clientX;gesture.y=e.clientY
 }
 touch()
}
function showHUD(visible){
 $('hud').hidden=!visible;$('show').hidden=visible
}
function bind(){
 const map=$('map')
 const frame=$('lasso')
 const box=boxGesture(b=>{
   frame.hidden=!b
   if(b)Object.assign(frame.style,{left:b.x+'px',top:b.y+'px',width:Math.max(4,b.w)+'px',height:Math.max(4,b.h)+'px'})
 })
 const menu=()=>!$('hud').hidden
 const current=()=>here()
 const release=e=>{contacts.delete(e.pointerId);track()}
 const cancel=e=>{box.cancel();release(e)}
 const pointOnMap=e=>{
   const b=$('marker').getBoundingClientRect()
   return {x:(e.clientX-b.left)/b.width*W,z:(e.clientY-b.top)/b.height*H}
 }
 for(const b of spots)b.onclick=()=>jump(b.dataset.place)
 $('help').onclick=()=>{keys.clear();play?.pause();$('info').showModal()}
 $('info').onclose=()=>{last=0;touch()}
 $('hide').onclick=()=>showHUD(false);$('show').onclick=()=>showHUD(true)
 $('expand').hidden=!document.fullscreenEnabled
 $('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('expand').hidden=true}}
 $('north').onclick=()=>{goal.a=pose.a+shortest(-pose.a);zoomLock=null;touch()}
 $('tilt').onclick=()=>{goal.p=goal.p>1.35?.32:goal.p<.53?.81:PI/2;zoomLock=null;touch()}
 for(const b of document.querySelectorAll('[data-move]')){
  let at=null
  const key=b.dataset.move
  b.onpointerdown=e=>{
    b.setPointerCapture(e.pointerId);at=now();keys.add(key);touch()
  }
  b.onlostpointercapture=()=>keys.delete(key)
  b.onclick=e=>{
   if(e.detail&&at&&now()-at>166)return
   if(key==='in'||key==='out')zoom(key==='in'?.68:1/.68)
   else {goal.a+=key==='left'?-.39:.39;name='';touch()}
  }
 }
 function locate(e){
   Object.assign(goal,pointOnMap(e))
   if(goal.d>3400){goal.d=1830;goal.p=.81}
   name='';zoomLock=null;touch()
 }
 map.oncontextmenu=e=>e.preventDefault()
 map.onpointerdown=e=>{
  if(e.button===2&&play){play.orderMap(pointOnMap(e));touch();return}
  map.setPointerCapture(e.pointerId);locate(e)
 }
 map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))locate(e)}
 map.onclick=e=>{if(!e.detail)jump('all')}
 view.addEventListener('wheel',e=>{
  e.preventDefault()
  const n=e.deltaMode?e.deltaY*22:e.deltaY
  zoom(exp(clamp(n*(e.ctrlKey?.009:.0019),-.59,.59)),e.clientX,e.clientY)
 },{passive:false})
 view.oncontextmenu=e=>e.preventDefault()
 view.ondblclick=e=>e.preventDefault()
 view.onpointerdown=e=>{
  view.setPointerCapture(e.pointerId)
  contacts.set(e.pointerId,[e.clientX,e.clientY,e.button===2||e.altKey,e.clientX,e.clientY,now()])
  if(contacts.size>1){
   box.cancel()
   for(const f of contacts.values())f[5]=-1e8
  }else if(menu()&&play?.canSelect&&e.button===0&&!e.altKey)box.begin(e)
  track()
 }
 view.onpointermove=e=>{
   if(box.move(e))return
   if(contacts.size===1){
    const a=contacts.get(e.pointerId)
    if(a&&a[5]>-1e7){
     if(hypot(a[3]-e.clientX,a[4]-e.clientY)<(e.pointerType==='mouse'?5:10))return
     a[5]=-1e8
    }
   }
   drag(e)
   if(!gesture&&e.pointerType==='mouse')play?.hover(here(),e.clientX,e.clientY)
 }
 view.onpointerup=e=>{
   const a=contacts.get(e.pointerId)
   if(!a)return
   const x=e.clientX,y=e.clientY
   const b=box.finish(e,true),finger=e.pointerType!=='mouse'
   if(b){
     if(menu())play?.selectBox(current(),b,e.shiftKey)
     wasTap=0;touch()
   }else if(!e.altKey&&e.button!==1&&a[5]>-1e7&&hypot(x-a[3],y-a[4])<(finger?11:6)){
     if(!menu())showHUD(true)
     else if(play?.click(here(),x,y,e.shiftKey,{finger,right:e.button===2})){wasTap=0;touch()}
     else if(a[2])wasTap=0
     else if(now()-wasTap<340&&hypot(x-lastX,y-lastY)<26){
        const hit=here().cast(x,y)
        if(hit){
         goal.x=hit.x;goal.z=hit.z;goal.d*=.38;goal.p=min(goal.p,.80)
         name='';zoomLock=null;touch()
        }
        wasTap=0
     }else{wasTap=now();lastX=x;lastY=y}
   }
   release(e)
 }
 view.onpointercancel=cancel
 view.onlostpointercapture=e=>{if(contacts.has(e.pointerId))cancel(e)}
 const press=e=>e.key==='='?'+':e.key.toLowerCase()
 addEventListener('keydown',e=>{
  if($('info').open||e.target.matches('input,textarea,[contenteditable=true]'))return
  const key=press(e)
  if(play&&/^[1-9]$/.test(key)&&!e.altKey&&!e.metaKey){
    e.preventDefault()
    if(!e.repeat)play.group(+key,e.ctrlKey,e.shiftKey)
    return
  }
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(key==='escape')box.cancel()
  if(!e.repeat&&play?.shortcut(key)){e.preventDefault();touch();return}
  if(['w','a','s','d','r','f','q','e','+','-','shift','arrowleft','arrowup','arrowright','arrowdown'].includes(key)){
    e.preventDefault();keys.add(key);touch()
  }else if(!e.repeat){
    if(key==='h')showHUD($('hud').hidden)
    if(key==='t')$('tilt').click()
    if(key==='escape'){showHUD(true);play?.close()}
    if(key==='home')jump(play?'home':'bend')
    if(/^[1-6]$/.test(key))jump(spots[+key-1].dataset.place)
  }
 })
 addEventListener('keyup',e=>keys.delete(press(e)))
 addEventListener('blur',()=>{box.cancel();keys.clear();contacts.clear();gesture=null})
 addEventListener('resize',()=>{if(name==='all')goal.d=fit()*.94;touch()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=0;touch()}else play?.pause()})
}
start().catch(fail)
