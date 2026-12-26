import {found,attach,syncLandscape,assign,key,local,project,X,Z,U,field} from './realm.js'
import {tools,names,plan,start,command,cancel,recruit,createClock,lookup} from '../tal/sim.js'
import {radius,distance} from '../tal/world.js'
import {places} from './world.js'
import {$} from './ui.js'
import {campaign} from './war.js'

const btn=(action,title,detail='',cls='',disabled=false)=>'<button data-action="'+action+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+title+(detail?'<em>'+detail+'</em>':'')+'</button>'
const row=(...buttons)=>'<div class="row">'+buttons.join('')+'</div>'
const res={wood:'Holz',food:'Nahrung',stone:'Stein'}
const price=cost=>Object.entries(cost).map(([k,v])=>v+' '+res[k]).join(' · ')
const title=g=>{
 const n=g.buildings.filter(b=>b.kind!=='wall').length-10
 const ranks=['Weiler','Dorf','Marktflecken','Stadt','Residenz','Königreich']
 const i=Math.min(ranks.length-1,Math.floor(Math.sqrt(Math.max(0,n)/2)))
 return [ranks[i],i===ranks.length-1?'Dein Reich ist erblüht.':(2*(i+1)**2-n)+(2*(i+1)**2-n===1?' Bauwerk':' Bauwerke')+' bis zum Rang „'+ranks[i+1]+'“.']
}
const groupNames={work:'Bauern',army:'Ritter'}
const formationNames={line:'Linie',block:'Block',wedge:'Keil'}

export function kingdom(map,jump,touch){
 const tray=$('tray'),hint=$('hint'),marks=$('marks'),ctx=marks.getContext('2d')
 let g,saveWarning=false
 function note(text,ms=3300){
  clearTimeout(note.timer);hint.hidden=false;hint.textContent=text
  note.timer=setTimeout(()=>hint.hidden=true,ms)
 }
 try{
  const data=JSON.parse(localStorage.getItem(key))
  if(data?.version===1&&Array.isArray(data.folk))g=attach(data,map)
 }catch{}
 if(!g){g=found(map);note('Deine Bauern ernten bereits. Wähle Bauen und lege ein drittes Feld an.',7500)}
 function save(){
  try{localStorage.setItem(key,JSON.stringify(g))}
  catch{if(!saveWarning){saveWarning=true;note('Speichern im Browser nicht möglich. Dein Fortschritt gilt nur für diese Sitzung.',7000)}}
 }
 const clock=createClock(g)
 const pause=()=>{clock(0,false);save()}
 addEventListener('pagehide',pause)
 setInterval(()=>{if(!document.hidden)save()},6000)
 $('realm').hidden=false;$('spots').hidden=true
 Object.assign($('switch'),{href:'/welt.html?frei=1',title:'Tal ohne Siedlung erkunden'})
 $('switch').setAttribute('aria-label',$('switch').title)
 let far=false,panel='',kind='',ids=[],formation='line',anchor=null,pointer=null,chosen=null,focus=null,rev=g.rev,lastUI=-1000
 const war=campaign({jump,note,btn,row,changed(active){
  if(active){reset();panel='war'}
  update();touch()
 }})
 function reset(){
  panel='';kind='';anchor=null;pointer=null;chosen=null;ids=[];focus=null
 }
 function close(){
  if(war.fighting){jump('field');return}
  reset();war.hide();update()
 }
 const workers=()=>g.folk.filter(o=>o.kind==='worker'&&!o.task)
 const select=(list)=>{ids=list.map(u=>u.id)}
 const target=(c,x,y)=>{
   const p=c.cast(x,y)
   if(!p)return null
   const {x:a,z:b}=local(p)
   return {x:Math.round(a),z:Math.round(b)}
 }
 const order=()=>chosen?plan(g,kind,anchor||chosen,chosen):null
 const header=document.querySelector('header p')
 const set=(el,v)=>{if(el.textContent!==String(v))el.textContent=v}
 function update(){
  const [rank,next]=title(g)
  set(header,rank+' · Tag '+(1+Math.floor(g.time/300)))
  for(const k in res)set($(k),g.stock[k])
  set($('folk'),g.folk.length)
  for(const el of $('dock').children){
    el.classList.toggle('on',panel===el.dataset.action)
    el.disabled=war.fighting&&el.dataset.action!=='war'
  }
  tray.hidden=!panel
  if(!panel){if(tray.firstChild)tray.replaceChildren();return}
  let heading='',body=''
  if(panel==='build'){
   if(!kind){
    heading='Bauplatz wählen'
    body='<p>'+next+'</p>'+row(...['field','house','tower','wall'].map(k=>btn('place-'+k,tools[k].name,price(tools[k].cost)+(k==='wall'?' / Stück':''))))
    body+=row(...['level','raise','cut','clear'].map(k=>btn('place-'+k,tools[k].name)))
    for(const job of g.jobs)body+=row(btn('undo-'+job.id,names[job.kind]+' · '+Math.floor(100*job.done/job.total)+' %','Abbrechen und Material zurückholen'))
   }else{
    heading=names[kind]
    const job=order()
    body='<p>'+(job?.error||(job?(price(job.cost)||'Bauern beauftragen')+' · Tippe zum Versetzen erneut.':kind==='wall'?(anchor?'Endpunkt wählen.':'Startpunkt wählen. Zwei Punkte ergeben eine gerade Mauer.'):kind==='clear'?'Tippe auf einen Baum. Du erhältst 32 Holz.':kind==='level'?'Das Gelände wird an die Höhe der Mitte angepasst.':'Freie Fläche im Baugebiet antippen.'))+'</p>'
    body+=row(btn('back','Zurück'),...(anchor?[btn('restart','Neu ansetzen')]:[]),...(job?[btn('confirm','Auftrag geben','','primary',!!job.error)]:[]))
   }
  }else if(panel==='work'||panel==='army'){
   heading=ids.length+' '+groupNames[panel]
   if(panel==='work'){
     const units=g.folk.filter(u=>ids.includes(u.id))
     const count=k=>units.filter(u=>lookup(g,u.job)?.kind===k).length
     body='<p>Wähle eine Arbeit oder tippe direkt auf das Ziel.</p>'+row(...['food','wood','stone'].map(k=>btn('assign-'+k,res[k],count(k==='food'?'field':k)+' zugeteilt')),btn('new-worker','Bauer +','35 Nahrung'))
   }else{
     body='<p>Formation wählen und auf das Marschziel tippen.</p>'+row(...Object.entries(formationNames).map(([k,v])=>btn('form-'+k,v,'',k===formation?'on':'')),btn('new-knight','Ritter +','65 Nahrung · 10 Stein'))
   }
  }else if(panel==='detail'){
    heading=names[focus.kind]
    if(focus.kind==='keep')body='<p>'+next+'</p>'+row(btn('new-worker','Bauer +','35 Nahrung'),btn('new-knight','Ritter +','65 Nahrung · 10 Stein'))
    else if(['field','wood','stone'].includes(focus.kind))body='<p>'+g.folk.filter(u=>u.job===focus.id).length+' Bauern zugeteilt</p>'+row(btn('gather','Bauer zuweisen'))
    else body='<p>'+({house:'Beim Einzug erhältst du einen weiteren Bauern.',tower:'Wachturm der Talgarde',wall:'Mauerabschnitt',well:'Wasser für dein Dorf',stall:'Hier liefern die Bauern ihre Ernte ab.',mill:'Windmühle des Flusstals'}[focus.kind]||'')+'</p>'+row(btn('build','Weiterbauen'))
  }else if(panel==='travel'){
   heading='Das Flusstal'
   body=row(...['all','bend','lake','high','forest','shore'].map(k=>btn('go-'+k,places[k].label)))
  }else if(panel==='war'){
   const content=war.content()
   heading=content.heading;body=content.body
  }
  const html='<h3>'+heading+'</h3>'+body+(war.fighting?'':btn('close','×'))
  if(tray.dataset.last!==html||!tray.firstChild){
    const sc=tray.querySelector('.rank')?.scrollTop||0
    const expanded=tray.querySelector('details')?.open
    tray.innerHTML=html;tray.dataset.last=html
    if(expanded&&tray.querySelector('details'))tray.querySelector('details').open=true
    const list=tray.querySelector('.rank');if(list)list.scrollTop=sc
  }
 }
 function advance(t){
  clock(t,true)
  if(g.rev!==rev){
   const b=g.buildings.at(-1)
   rev=g.rev;syncLandscape(g,map);save();touch()
   const k=g.finished||b.kind
   note(({raise:'Gelände angehoben.',cut:'Boden abgetragen.',clear:'Baum gefällt. 32 Holz erhalten.',level:'Fläche geebnet.'})[k]||names[k]+' fertig.'+(k==='house'?' Ein Bauer ist eingezogen.':''))
  }
  if(t-lastUI>240){lastUI=t;update()}
 }
 $('realm').onclick=e=>{
  const action=e.target.closest('button')?.dataset.action
  if(!action)return
  hint.hidden=true
  const [a,k]=action.split('-')
  if(a==='crown'){war.send(action.slice(6));return}
  if(war.fighting){jump('field');return}
  if(a==='close'){close();return}
  if(a!=='war')war.hide()
  if(a==='home'||a==='go'){reset();jump(a==='home'?'home':k)}
  if(['build','work','army','travel','war'].includes(a)){
   const same=a===panel&&!kind
   reset()
   if(!same){
     panel=a
     if(a==='work')select(workers())
     if(a==='army')select(g.folk.filter(o=>o.kind==='knight'))
     if(a==='war')war.open()
     if((a==='build'||a==='work'||a==='army')&&far)jump('home')
   }else war.hide()
  }
  if(a==='place'){kind=k;pointer=null;chosen=null;anchor=null}
  if(a==='undo')cancel(g,+k)
  if(a==='back'||a==='restart'){if(a==='back')kind='';anchor=pointer=chosen=null}
  if(a==='confirm'&&chosen){
   const error=start(g,order(),ids)
   if(error)note(error)
   else {note('Bauauftrag erteilt.');reset()}
  }
  if(a==='form')formation=k
  if(a==='new'){
    const error=recruit(g,k)
    if(error)note(error)
    else {reset();panel=k==='worker'?'work':'army';ids=[g.folk.at(-1).id];note(k==='worker'?'Wähle die Aufgabe für deinen neuen Bauern.':'Ritter vor der Burg bereit.')}
  }
  if(a==='assign'){
    const n=assign(g,ids,k);note(n?n+' Bauern sammeln '+res[k]+'.':'Kein freier Bauer oder keine erreichbare Quelle.')
    if(n)reset()
  }
  if(a==='gather'){
    const unit=workers().sort((a,b)=>Number(!!a.job)-Number(!!b.job)||distance(a,focus)-distance(b,focus))[0]
    if(unit&&command(g,[unit.id],focus,focus)){note('Bauer unterwegs.');reset()}
    else note('Kein freier Bauer kann das Ziel erreichen.')
  }
  update();save();touch()
 }
 function click(c,x,y,shift){
   if(war.fighting)return true
   const pt=target(c,x,y)
   if(kind){
    if(!pt||Math.max(Math.abs(pt.x),Math.abs(pt.z))>66||c.d>820){note('Dein Baugebiet liegt rund um die Burg.');jump('home');return true}
    if(kind==='clear'){
     const tree=g.trees.filter(o=>!o.cut).map(o=>{
       const [tx,ty,d]=project(c,g,o,o.h*.45)
       return {o,dist:d>0?Math.hypot(tx-x,ty-y):Infinity}
     }).sort((a,b)=>a.dist-b.dist)[0]
     if(tree&&tree.dist<35){pt.x=tree.o.x;pt.z=tree.o.z}
    }
    pointer=pt
    if(kind==='wall'&&!anchor)anchor=pt
    else chosen=pt
    update();return true
   }
   if(!pt||c.d>790||Math.max(Math.abs(pt.x),Math.abs(pt.z))>69){
     if(ids.length){note('Dein Ziel liegt außerhalb des Heimatgebiets.');return true}
     return false
   }
   function pick(list,dy,limit){
    let best,d=Infinity
    for(const o of list){
      if(o.cut)continue
      const [a,b,z]=project(c,g,o,dy(o)),r=Math.max(limit,(radius[o.kind]||.87)*U*c.focal/z)
      const dd=Math.hypot(a-x,b-y)
      if(z>0&&dd<r&&dd<d){best=o;d=dd}
    }
    return best
   }
   const u=pick(g.folk,()=>1,13)
   if(u){
     if(u.task){reset();panel='build'}
     else {
       const old=ids
       const group=shift&&panel===(u.kind==='worker'?'work':'army')
       reset();panel=u.kind==='worker'?'work':'army'
       ids=group?(old.includes(u.id)?old.filter(i=>i!==u.id):old.concat(u.id)):[u.id]
     }
   }else{
     const obj=pick(g.buildings,o=>({keep:4,house:2,tower:4,mill:2}[o.kind]||0),9)||pick(g.sites,()=>.6,11)||pick(g.trees,o=>o.h*.45,12)
     if(ids.length){
      const site=panel==='work'&&['field','wood','stone'].includes(obj?.kind)?obj:null
      const n=command(g,ids,pt,site,formation)
      if(n){note(site?'Arbeit zugewiesen.':'Unterwegs.',1250);save()}
      else note('Ziel nicht erreichbar.')
     }else if(obj){
       reset();focus=obj;panel='detail'
     }else{
       if(panel){close();return true}
       return false
     }
   }
   war.hide();update();return true
 }
 function hover(c,x,y){if(kind&&!chosen){pointer=target(c,x,y);touch()}}
 function overlay(c){
   far=c.d>395||Math.hypot(c.x-X,c.z-Z)>150
   if(marks.width!==c.w||marks.height!==c.h){marks.width=c.w;marks.height=c.h}
   ctx.clearRect(0,0,c.w,c.h)
   if(c.d>820)return
   const line=(pts,col,width=1,fill='')=>{
    ctx.beginPath()
    for(const p of pts){
      const [x,y,z]=project(c,g,p,.16)
      if(z<=0)return
      ctx.lineTo(x,y)
    }
    ctx.lineWidth=width;ctx.strokeStyle=col
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    ctx.stroke()
   }
   const ring=(u,r,col)=>line(Array.from({length:25},(_,i)=>({x:u.x+Math.sin(i*Math.PI/12)*r,z:u.z+Math.cos(i*Math.PI/12)*r})),col,1.8)
   const square=(p,r)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({x:p.x+a*r,z:p.z+b*r}))
   for(const u of g.folk)if(ids.includes(u.id))ring(u,.84,'#ffec92')
   if(focus)ring(focus,radius[focus.kind]||1,'#ffec92')
   if(war.battle)for(const u of war.battle.units)if(u.hp>0){
    const p={x:(field.x-X)/U+u.x,z:(field.z-Z)/U+u.z}
    const [x,y,d]=project(c,g,p,2.1)
    if(d>0){
     ctx.fillStyle='#192124';ctx.fillRect(x-9,y,18,4)
     ctx.fillStyle=u.team?'#ff8b79':'#8bd6ff';ctx.fillRect(x-8,y+1,16*u.hp/100,2)
    }
   }
   if(!kind)return
   const p=chosen||pointer
   for(let i=-65;i<=65;i+=5)for(let k=0;k<2;k++){
    const pts=Array.from({length:27},(_,j)=>k?{x:i,z:j*5-65}:{x:j*5-65,z:i})
    line(pts,Math.abs(i)===65?'#ebd199':'#fff4d838')
   }
   if(anchor)ring(anchor,.9,'#ffec92')
   if(!p)return
   const job=plan(g,kind,anchor||p,p)
   const color=job.error?'#ff6957':'#9affc4'
   if(['raise','cut','level'].includes(kind))ring(p,4.7,color)
   if(kind==='wall'&&anchor)line([anchor,p],color,4)
   for(const b of job.parts)line(square(b,kind==='wall'?.56:radius[kind]||1.7),color,1.7,color+'5c')
 }
 return {g,advance,overlay,pause,click,hover,close,get battle(){return war.battle}}
}





