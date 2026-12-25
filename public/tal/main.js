import {valley,ground,walkH,sin,cos,hypot,PI,atan2,clamp,min,max,floor,abs,round,plain,distance,shore,radius,bridge,river,fortR} from './world.js'
import {Mesh} from './mesh.js'
import {renderer,camera,pick,project,axes} from './render.js'
import {activity} from './life.js'
import {createClock,plan,start,command,cancel,recruit,names,tools,lookup} from './sim.js'
import {init,tell,$,icon,button,costText} from './ui.js'

const saveKey='falkenfurt:flusstal:1'
let g
try{const saved=JSON.parse(localStorage.getItem(saveKey));if(saved?.version===1&&saved.folk.length&&saved.buildings.length>=24)g=saved}catch{}
if(!g)g=valley()
const advance=createClock(g)
let canvas=$('view')
const ui=$('marks'),ctx=ui.getContext('2d'),map=$('map'),mm=map.getContext('2d'),dynamic=new Mesh(14000)
let engine
try{engine=renderer(canvas)}catch(err){
 const fresh=canvas.cloneNode()
 canvas.replaceWith(fresh);canvas=fresh
 const {software}=await import('./render.js')
 engine=software(fresh)
}
let cam=camera(innerWidth,innerHeight),scale=cam.scale,yaw=cam.yaw,paused=false,speed=1
let ids=[],focus=null,tool=null,panel='',formation='line',anchor=null,choice=null,pointer=null,mark=null
let ready=false,worker=null,building=false,revision=-1,rendered=-1,lastMap=-1,stale=true,lastSave=-1,saveError=false
let samples=0,since=0,prev=0,lastUi=0,ratio=1,keys=new Set(),press=null,pinch=null,edge=null,pan=null,zoomFocus=null,gesture=false
const fingers=new Map()
const menu=$('menu'),screen=$('game')
const now=()=>performance.now()
function save(){
 if(!ready)return
 try{localStorage.setItem(saveKey,JSON.stringify(g));lastSave=g.time}
 catch{if(!saveError)tell('Lokales Speichern ist hier nicht verfügbar.');saveError=true}
}
window.addEventListener('pagehide',save)
function fit(){
 const w=screen.clientWidth,h=screen.clientHeight,old=camera(cam.w,cam.h)
 scale*=camera(w,h).scale/old.scale;cam.scale=scale;cam.w=w;cam.h=h
 ratio=min(max(engine.software?1:1.26,devicePixelRatio||1),1.65,Math.sqrt((engine.software?1150000:2500000)/(w*h)))
 for(const el of engine.software&&photo&&worker?[ui]:[canvas,ui]){el.width=round(w*ratio);el.height=round(h*ratio)}
 ctx.setTransform(ratio,0,0,ratio,0,0);stale=true
}
function viewpoint(p){
 cam.x=clamp(p.x,-56,56);cam.z=clamp(p.z,-55,55)
}
function home(){
 cam=camera(cam.w,cam.h);scale=cam.scale;yaw=cam.yaw;zoomFocus=null
}
// In software mode, only the changing 64 px tiles are rasterised on the main
// thread. The world and full depth buffer stay in the scenery worker.
let photo=null,painting=false,shadow,desired='',changed=0,ms=0
function prepared({data}){
 if(data.raw){
  painting=false;photo=data
  canvas.width=data.w;canvas.height=data.h
  engine.bindFrame(data.raw,data.depth,shadow)
  delete data.raw;delete data.depth
  stale=true;return
 }
 building=false
 if(data.rev<revision)return
 if(worker&&engine.software)shadow=data.baked
 else engine.scene(data.meshes,data.baked)
 rendered=data.rev;stale=true;lastMap=-1
}
async function serial(){
 worker?.terminate();worker=null;building=true;revision=g.rev
 canvas.style.transform='';fit()
 const {prepare}=await import('./scenery.js')
 prepared({data:prepare(g)})
}
function request(){
 if(building||g.rev===rendered)return
 building=true;revision=g.rev
 if(worker)worker.postMessage({scene:g,cpu:!!engine.software})
 else serial()
}
function badge(t){
 $('query').hidden=!t
 $('query').innerHTML=t||''
 screen.classList.toggle('wide',!!t||!!panel)
}
const selected=()=>g.folk.filter(o=>ids.includes(o.id))
const cancelButton='<button data-act="cancel" class="cancel" aria-label="Abbrechen">'+icon('close')+'</button>'
function commands(){
 const box=$('panel')
 let html=''
 if(panel==='build'||panel==='earth'){
   const list=panel==='build'?['house','field','tower']:['raise','cut','level','clear']
   html=list.map(k=>button(k,k,names[k],costText(tools[k].cost))).join('')
 }
 if(panel==='army'){
   html=[['line','Linie'],['wedge','Keil'],['block','Block'],['stop','Halten']].map(([k,v])=>button(k,k,v)).join('')
 }
 if(panel==='keep')html=button('worker','people','Bauer','35 Nahrung')+button('knight','army','Ritter','65 Nahrung · 10 Stein')
 if(panel==='select')html=button('workers','people','Alle Bauern')+button('army','army','Alle Ritter')+button('none','close','Auswahl lösen')
 box.hidden=!html;box.innerHTML=html+(html?cancelButton:'')
 const title=tool?names[tool]:null
 canvas.classList.toggle('aim',!!tool||!!ids.length)
 if(tool){
   if(choice){
     const label=choice.error||[title,costText(choice.cost)].filter(Boolean).join(' · ')
     badge(cancelButton+'<span>'+label+'</span><button data-act="confirm" '+(choice.error?'disabled':'')+'>Los</button>')
   }else badge(cancelButton+'<span><b>'+title+'</b> · '+(tool==='wall'?anchor?'Endpunkt setzen':'Ziehen oder Startpunkt setzen':tool==='clear'?'Baum wählen':'Stelle wählen')+'</span>')
 }else if(ids.length){
   const crew=selected(),t=crew.every(u=>u.kind==='worker')?(crew.length===1?'Bauer':'Bauern'):crew.every(u=>u.kind==='knight')?'Ritter':'Einheiten'
   badge('<span><b>'+crew.length+' '+t+'</b> · Ziel wählen</span>'+cancelButton)
 }else if(focus){
   const h={keep:'Einheiten ausbilden',field:'Nahrung ernten',stone:'Stein gewinnen',wood:'Holz schlagen',mill:'Korn mahlen',well:'Waren abliefern',tower:'Übergang bewachen'}
   const text=['field','wood','stone'].includes(focus.kind)?'<button data-act="work">Bauer zuweisen</button>':h[focus.kind]||''
   badge('<b>'+names[focus.kind]+'</b>'+text+cancelButton)
 }else badge('')
 for(const b of document.querySelectorAll('nav button,#panel button')){
   const k=b.dataset.act,on=k===tool||k===panel||k===formation||k==='select'&&!tool&&!panel
   b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))
 }
}
function reset(){
 ids=[];focus=null;choice=null;anchor=null;tool=null;panel='';commands()
}
function choose(list){
 reset();ids=list.map(u=>u.id)
 if(list.length&&list.every(u=>u.kind==='knight'))panel='army'
 commands()
}
function order(p,site=null){
 const n=command(g,ids,p,site,formation)
 if(n)mark={...p,t:now()}
 else tell('Keine freie Einheit erreicht dieses Ziel.')
}
function setZoom(f,x=cam.w/2,y=cam.h/2){
 const base=camera(cam.w,cam.h).scale
 scale=clamp(scale*f,max(cam.w/136,cam.h/104),max(base*4.3,36))
 zoomFocus={x,y,p:pick(g,cam,x,y)}
}
function stay(at,x,y){
 const p=pick(g,cam,x,y)
 viewpoint({x:cam.x+at.x-p.x,z:cam.z+at.z-p.z})
}
function dispatch(k){
 if(!ready&&k!=='menu'&&k!=='close')return
 if(k==='home')home()
 if(k==='rot'){yaw+=PI/4;zoomFocus=null}
 if(k==='plus'||k==='minus')setZoom(k==='plus'?1.31:1/1.31)
 if(k==='menu'){menu.showModal();advance(now(),false);keys.clear();edge=null;save();samples=ms=since=0}
 if(k==='close'){menu.close();$('confirm').hidden=true}
 if(k==='new')$('confirm').hidden=false
 if(k==='cancelNew')$('confirm').hidden=true
 if(k==='restart'){
   try{localStorage.removeItem(saveKey)}catch{}
   ready=false;location.reload();return
 }
 if(k==='speed'){
  speed=speed===1?2:speed===2?.5:1
  document.querySelector('[data-act=speed]').textContent=String(speed).replace('.',',')+'×'
 }
 if(k==='pause'){
  paused=!paused;advance(now(),!paused)
  const b=document.querySelector('[data-act=pause]')
  b.innerHTML=icon(paused?'play':'pause');b.setAttribute('aria-label',paused?'Weiterspielen':'Pause')
  b.title=paused?'Weiterspielen':'Pause (Leertaste)';b.classList.toggle('on',paused)
  if(paused)save()
 }
 if(k==='cancel'||k==='none')reset()
 if(['build','earth','select'].includes(k)){
   panel=panel===k?'':k
   anchor=null;tool=null;choice=null;focus=null
   if(k==='select')ids=[]
 }
 if(k==='army'||k==='workers')choose(g.folk.filter(u=>u.kind===(k==='army'?'knight':'worker')))
 if(['block','line','wedge'].includes(k)){formation=k;tell('Formation gewählt. Tippe auf das Marschziel.')}
 if(k==='stop'){for(const u of selected()){u.path=[];u.job=null}tell('Die Ritter halten ihre Position.')}
 if(tools[k]){
   tool=tool===k?null:k;anchor=null;choice=null;focus=null;panel=''
   ids=selected().filter(u=>u.kind==='worker').map(u=>u.id)
 }
 if(k==='work'&&focus){
  const u=g.folk.filter(a=>a.kind==='worker'&&!a.task).sort((a,b)=>distance(a,focus)-distance(b,focus))[0]
  if(u&&command(g,[u.id],focus,focus)){tell('Ein Bauer ist unterwegs.');reset()}
  else tell('Kein Bauer verfügbar.')
 }
 if(k==='worker'||k==='knight'){
  const msg=recruit(g,k)
  tell(msg||names[k]+' verlässt die Burg.')
 }
 if(k==='confirm'&&choice){
  const fresh=plan(g,tool,choice.a,choice.b),msg=start(g,fresh,ids)
  if(msg)tell(msg)
  else{
   const j=g.jobs.at(-1)
   tell(names[tool]+' · '+j.crew.length+' Bauern unterwegs')
   reset();save()
  }
 }
 if(k.startsWith('cancel-'))cancel(g,Number(k.slice(7)))
 commands();hud()
}
function hud(){
 for(const k of ['food','wood','stone','people']){
  const value=String(k==='people'?g.folk.length:g.stock[k])
  if($(k).textContent!==value)$(k).textContent=value
 }
 const hours=9+g.time/45,read=n=>String(floor(n)).padStart(2,'0')
 $('clock').textContent=paused?'Pause':'Tag '+(1+floor(hours/24))+'  ·  '+read(hours%24)+':'+read(hours*60%60)
 const jobs=$('jobs')
 for(const b of [...jobs.children])if(!g.jobs.some(j=>'job'+j.id===b.id))b.remove()
 for(const j of g.jobs){
  let b=$('job'+j.id)
  if(!b){
   b=document.createElement('button');b.className='job';b.id='job'+j.id;b.dataset.act='cancel-'+j.id
   b.title=names[j.kind]+' abbrechen';b.innerHTML=names[j.kind]+' <span></span>'+icon('close')+'<i></i>';jobs.append(b)
  }
  const val=floor(j.done/j.total*100)+' %';b.querySelector('span').textContent=val;b.querySelector('i').style.width=val.replace(' ','')
 }
 if(g.time-lastSave>=9)save()
}
function at(p){return project(cam,p.x,walkH(g,p.x,p.z),p.z)}
function hit(x,y,objects,base){
 let found=null,score=1.1
 const heights={keep:7,church:4.7,house:2.5,mill:3.35,tower:4,wood:2.3,wall:1.26}
 for(const o of objects){
  if(o.cut||distance(o,cam)>(cam.w+cam.h)/cam.scale+32)continue
  const [u,v]=at(o),h=(heights[o.kind]??base)*cam.scale*cos(cam.pitch)
  const w=(radius[o.kind]||.59)*cam.scale
  const d=hypot((x-u)/max(15,w),(y-v+h)/max(18,h,w*.66))
  if(d<score){found=o;score=d}
 }
 return found
}
function landAt(x,y){
 let p=pick(g,cam,x,y)
 if(tool==='clear'){
  const tree=hit(x,y,g.trees,2)
  if(tree)p=plain(tree.x,tree.z)
 }
 return p
}
function destination(x,y,right=false,shift=false,double=false){
 if(!ready)return
 const p=landAt(x,y)
 if(tool){
  if(right){reset();return}
  if(tool==='wall'&&!anchor){anchor=p;choice=null}
  else choice=plan(g,tool,anchor||p,p)
  commands();return
 }
 const unit=hit(x,y,g.folk,.87)
 if(unit&&!right){
  if(double)choose(g.folk.filter(o=>o.kind===unit.kind&&distance(o,unit)<14))
  else if(shift)choose(ids.includes(unit.id)?selected().filter(u=>u!==unit):[...selected(),unit])
  else choose([unit])
  return
 }
 const b=hit(x,y,g.buildings,.32)||hit(x,y,g.sites,.52)||hit(x,y,g.trees,2)
 if(ids.length){
   const work=b&&['wood','stone','field'].includes(b.kind)&&selected().some(u=>u.kind==='worker')
   if(b&&!right&&!work&&!ids.some(id=>g.folk.find(u=>u.id===id)?.kind==='knight')){reset();focus=b;panel=b.kind==='keep'?'keep':'';commands();return}
   order(p,work?b:null);return
 }
 reset()
 if(b){focus=b;panel=b.kind==='keep'?'keep':'';commands()}
}

const pos=e=>({x:e.clientX,y:e.clientY})
const pair=()=>{
 const [a,b]=[...fingers.values()]
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:max(5,hypot(a.x-b.x,a.y-b.y)),a:atan2(a.y-b.y,a.x-b.x)}
}
function release(){
 fingers.clear();pinch=press=pan=edge=null;gesture=false
}
function bind(){
 screen.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b&&!b.disabled)dispatch(b.dataset.act)})
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onwheel=e=>{
   e.preventDefault();edge=null
   setZoom(Math.exp(clamp(-e.deltaY*(e.deltaMode===1?17:1)*.00186,-.38,.38)),e.clientX,e.clientY)
 }
 canvas.onpointerdown=e=>{
  if(menu.open)return
  const p=pos(e);canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,p)
  edge=null;zoomFocus=null;scale=cam.scale;yaw=cam.yaw
  if(fingers.size>1){
   const q=pair()
   pinch={...q,yaw,scale,p:pick(g,cam,q.x,q.y)};press=null;gesture=true;return
  }
  press={...p,world:pick(g,cam,p.x,p.y),yaw,pitch:cam.pitch,origin:{x:cam.x,z:cam.z},box:e.shiftKey||panel==='select',right:e.button===2,middle:e.button===1,moved:false}
 }
 canvas.onpointermove=e=>{
   const p=pos(e);pointer=p
   if(fingers.has(e.pointerId))fingers.set(e.pointerId,p)
   if(pinch&&fingers.size===2){
    const q=pair()
    scale=pinch.scale;setZoom(q.d/pinch.d,q.x,q.y);cam.scale=scale;zoomFocus=null
    yaw=cam.yaw=pinch.yaw+atan2(sin(q.a-pinch.a),cos(q.a-pinch.a));stay(pinch.p,q.x,q.y);return
   }
   if(!press){if(e.pointerType==='mouse'&&!gesture)edge=p;return}
   const x=p.x-press.x,y=p.y-press.y
   if(!press.moved&&hypot(x,y)<(e.pointerType==='touch'?10:5))return
   press.moved=true
   if(press.middle||press.right){
    cam.yaw=yaw=press.yaw-x*.006
    cam.pitch=clamp(press.pitch+y*.005,.44,1.43)
   }else if(tool==='wall'){
    if(!anchor)anchor=press.world
    choice=plan(g,tool,anchor,pick(g,cam,p.x,p.y))
   }else if(!press.box){
    const u=x/cam.scale,v=y/(cam.scale*sin(cam.pitch)),si=sin(cam.yaw),co=cos(cam.yaw)
    viewpoint({x:press.origin.x-u*co-v*si,z:press.origin.z+u*si-v*co})
   }
 }
 canvas.onpointerup=e=>{
   fingers.delete(e.pointerId)
   if(gesture){if(!fingers.size)release();return}
   if(!press)return
   const d=press;press=null
   if(d.moved){
    if(d.right||d.middle)return
    if(tool==='wall'){choice=plan(g,tool,anchor||d.world,pick(g,cam,e.clientX,e.clientY));commands()}
    else if(d.box){
      const inArea=(x,a,b)=>x>=min(a,b)&&x<=max(a,b)
      choose(g.folk.filter(o=>{const [x,y]=at(o);return inArea(x,d.x,e.clientX)&&inArea(y-cam.scale*.65,d.y,e.clientY)}))
    }
   }else if(!d.middle)destination(e.clientX,e.clientY,d.right,e.shiftKey)
   if(e.pointerType==='touch')pointer=null
 }
 canvas.onpointercancel=release
 canvas.onpointerleave=()=>{edge=null;pointer=null}
 canvas.ondblclick=e=>{if(!tool)destination(e.clientX,e.clientY,false,false,true)}
 const onMap=e=>{
   const r=map.getBoundingClientRect()
   viewpoint({x:(e.clientX-r.left)/r.width*140-70,z:(e.clientY-r.top)/r.height*140-70})
   edge=null;zoomFocus=null
 }
 map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);onMap(e)}
 map.onpointermove=e=>{if(e.buttons===1)onMap(e)}
 window.onkeydown=e=>{
  if(menu.open)return
  const k=e.key.toLowerCase();keys.add(k)
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  if(k==='escape')reset()
  const cmd={' ':'pause','b':'build','m':'wall','t':'earth','h':'home','enter':'confirm','+':'plus','-':'minus'}[k]
  if(cmd){e.preventDefault();dispatch(cmd)}
 }
 window.onkeyup=e=>keys.delete(e.key.toLowerCase())
 window.onblur=()=>{keys.clear();release()}
 window.onresize=fit
 document.addEventListener('visibilitychange',()=>{prev=now();advance(prev,false);if(document.hidden){save();samples=since=0}})
}
function move(dt){
 const key=(a,b)=>Number(keys.has(a)||keys.has(b))
 const u=key('e',']')-key('q','[')
 if(u)yaw+=dt*1.65*u
 if(abs(cam.yaw-yaw)>.0005)cam.yaw+=(yaw-cam.yaw)*(1-Math.exp(-dt*13))
 else cam.yaw=yaw
 if(abs(scale-cam.scale)>.009){
   cam.scale+=(scale-cam.scale)*(1-Math.exp(-dt*15))
   if(zoomFocus)stay(zoomFocus.p,zoomFocus.x,zoomFocus.y)
 }else cam.scale=scale
 const drift=(v,w)=>clamp((v-w+13)/13)-clamp((13-v)/13)
 const dx=key('d','arrowright')-key('a','arrowleft')+(edge&&!press?drift(edge.x,cam.w):0)
 const dz=key('s','arrowdown')-key('w','arrowup')+(edge&&!press?drift(edge.y,cam.h):0)
 if(dx||dz){
  const u=dt*560/cam.scale,v=cos(cam.yaw),w=sin(cam.yaw)
  zoomFocus=null
  viewpoint({x:cam.x+u*(dx*v+dz*w),z:cam.z+u*(dz*v-dx*w)})
 }
}
function ring(o,r,col,fill=false){
 ctx.lineWidth=1.8;ctx.strokeStyle=col;ctx.beginPath()
 for(let j=0;j<=32;j++){
   const a=j*PI/16,x=o.x+sin(a)*r,z=o.z+cos(a)*r,p=project(cam,x,max(.1,walkH(g,x,z))+.035,z)
   if(j===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1])
 }
 ctx.closePath();ctx.stroke()
 if(fill){ctx.fillStyle=col+'32';ctx.fill()}
}
function overlay(t){
 ctx.clearRect(0,0,cam.w,cam.h)
 if(tool){
   const a=pointer?landAt(pointer.x,pointer.y):null
   const q=choice||(a&&plan(g,tool,anchor||a,a))
   if(q){
    const col=q.error?'#ff785f':'#fff3a4'
    if(tool==='wall'){
     ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath()
     for(const [i,v] of [q.a,...q.parts,q.b].entries()){
       const [x,y]=project(cam,v.x,max(0,ground(g,v.x,v.z))+.22,v.z)
       if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)
     }
     ctx.stroke();ring(q.a,.54,col,true);ring(q.b,.54,col,true)
    }else{
      const R=tool==='clear'?1.1:radius[tool]||4.65
      ring(q.a,R,col,true)
    }
   }
 }else{
   if(focus)ring(focus,radius[focus.kind]||1.6,'#ffe297')
   for(const u of selected())ring(u,max(.64,8/cam.scale),'#fff2a1')
 }
 if(mark&&t-mark.t<1000){
   ctx.globalAlpha=clamp(1.3-(t-mark.t)*.0013);ring(mark,.52+(t-mark.t)*.0016,'#fff0ab');ctx.globalAlpha=1
 }
 if(press?.moved&&press.box&&pointer){
   ctx.fillStyle='#ffecbd37';ctx.strokeStyle='#ffecbd';ctx.lineWidth=1
   const p=[press.x,press.y,pointer.x-press.x,pointer.y-press.y];ctx.fillRect(...p);ctx.strokeRect(...p)
 }
}
const atlas=document.createElement('canvas')
atlas.width=map.width;atlas.height=map.height
function mini(){
 const w=map.width,h=map.height,u=w/140,v=h/140
 if(lastMap!==rendered){
  lastMap=rendered;const m=atlas.getContext('2d')
  for(let i=0;i<140;i++)for(let j=0;j<140;j++){
    const x=i-70,z=j-70,l=floor(min(16,ground(g,x,z))*3)
    m.fillStyle=shore(x,z)<0?'#487e83':'rgb('+(106+l)+','+(118+l*.81)+','+(71+l)+')'
    m.fillRect(i*u,j*v,u+1,v+1)
  }
  m.fillStyle='#253e2b'
  for(const a of g.trees)if(!a.cut)m.fillRect((a.x+70)*u,(a.z+70)*v,5,4)
  m.fillStyle='#ead393'
  for(const a of g.buildings)m.fillRect((a.x+70)*u-3,(a.z+70)*v-3,6,6)
 }
 mm.drawImage(atlas,0,0)
 mm.fillStyle='#9cd9ff'
 for(const a of g.folk)mm.fillRect((a.x+70)*u,(a.z+70)*v,3.8,3.8)
 mm.strokeStyle='#fff5cd';mm.lineWidth=3;mm.beginPath()
 for(const sign of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   const x=sign[0]*cam.w/(2*cam.scale),z=sign[1]*cam.h/(2*cam.scale*sin(cam.pitch))
   mm.lineTo((cam.x+x*cos(cam.yaw)+z*sin(cam.yaw)+70)*u,(cam.z-x*sin(cam.yaw)+z*cos(cam.yaw)+70)*v)
 }
 mm.closePath();mm.stroke()
}
function cpuFrame(t,light){
 const w=cam.w,h=cam.h
 const key=[round(cam.x*6),round(cam.z*6),round(cam.yaw*90),round(cam.pitch*90),round(cam.scale*5),w,h].join()
 if(desired!==key){desired=key;changed=t}
 const old=photo?.cam
 const refresh=!old||photo.rev!==rendered||old.w!==w||old.h!==h||abs(photo.light-light)>.046||
   abs(cam.yaw-old.yaw)>.001||abs(cam.pitch-old.pitch)>.001||abs(old.scale-cam.scale)>.04||distance(cam,old)*cam.scale>.7
 if(refresh&&!painting&&(!old||t-changed>55||t-(photo.time||0)>340)){
  worker.postMessage({cam,w:round(w*ratio),h:round(h*ratio),light,rev:rendered})
  painting=true
 }
 if(!old)return false
 if(!photo.time)photo.time=t
 const factor=cam.scale/old.scale,dx=old.x-cam.x,dz=old.z-cam.z
 const tx=cam.scale*(dx*cos(old.yaw)-dz*sin(old.yaw)),ty=cam.scale*sin(old.pitch)*(dx*sin(old.yaw)+dz*cos(old.yaw))
 canvas.style.transform=abs(tx)+abs(ty)<.1&&abs(1-factor)<.001?'':'translate('+tx+'px,'+ty+'px) scale('+factor+')'
 engine.animate(old,activity(dynamic,g,old),light)
 return true
}
function update(){
 const active=ready&&!paused&&!document.hidden&&!menu.open
 if(advance(now(),active,speed)){
  request()
  if(g.time-lastSave>=9)save()
 }
}
function frame(t){
 requestAnimationFrame(frame)
 if(document.hidden||menu.open||rendered<0){prev=t;return}
 const dt=clamp((t-prev)*.001,0,.34)
 if(!stale&&dt<(engine.software?.031:.013))return
 const begin=now();prev=t;move(min(dt,.075))
 update()
 const light=.5+.5*clamp(1.25+1.6*cos((g.time/45-4)/24*PI*2))
 if(engine.software&&worker){if(!cpuFrame(t,light))return}
 else engine.frame(cam,activity(dynamic,g,cam),g.time,light)
 overlay(t);stale=false;ms+=(now()-begin)
 if(!since)since=t
 samples++
 if(t-since>1250){
   const fps=round(1000*samples/(t-since))
   $('meter').textContent=(engine.software?'Software':'WebGL')+' · '+fps+(fps===1?' Bild/s':' Bilder/s')+' · '+round(ms/samples)+' ms Rechenzeit'+(saveError?'':' · Lokal gespeichert')
   samples=0;ms=0;since=t
 }
 if(t-lastUi>147||!ready){lastUi=t;hud();mini()}
 if(!ready){
  ready=true;update();save();$('curtain').style.opacity=0
  setTimeout(()=>$('curtain').hidden=true,510)
 }
}
init();fit();bind();commands();hud()
try{
 worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
 worker.onmessage=prepared;worker.onerror=serial
}catch{}
request();setInterval(update,1000/30);requestAnimationFrame(frame)
