import {found,attach,syncLandscape,key,local,project,X,Z,U,field} from './realm.js'
import {tools,names,plan,createClock,lookup} from '../tal/sim.js'
import {radius,distance} from '../tal/world.js'
import {places} from './world.js'
import {$} from './ui.js'
import {campaign} from './war.js'

import {execute,clean,advance as evolve,price,goods as res,studies,engine,all} from './rules.js'
import {scenarios,reach} from './siege.js'
import {friends,makeRoom,roomURL,recent,room} from './friends.js'
import {btn,row,desc,buildList,section,school,training,armyList,techTree,battles,company,pathFor} from './panels.js'
const title=g=>{
 const n=g.buildings.filter(b=>b.kind!=='wall').length-10
 const ranks=['Weiler','Dorf','Marktflecken','Stadt','Residenz','Königreich']
 const i=Math.min(ranks.length-1,Math.floor(Math.sqrt(Math.max(0,n)/2)))
 return [ranks[i],i===ranks.length-1?'Dein Reich ist erblüht.':(2*(i+1)**2-n)+(2*(i+1)**2-n===1?' Bauwerk':' Bauwerke')+' bis zum Rang „'+ranks[i+1]+'“.']
}

export async function kingdom(map,jump,touch){
 const tray=$('tray'),hint=$('hint'),marks=$('marks'),ctx=marks.getContext('2d')
 let g,saveWarning=false,shared,tab=0,branch=0,mode='',bend=null,creating=false
 function note(text,ms=3300){
  clearTimeout(note.timer);hint.hidden=false;hint.textContent=text
  note.timer=setTimeout(()=>hint.hidden=true,ms)
 }
 try{shared=await friends(()=>{update();touch()},note)}catch(e){
   $('boot').querySelector('strong').textContent='Gemeinsames Reich'
   $('message').textContent=e.message
   $('retry').hidden=false
   const home=document.createElement('a');home.textContent='Zum eigenen Dorf';home.href='/welt';$('boot').append(home)
   throw e
 }
 if(shared)g=attach(shared.g,map)
 else try{
  const data=JSON.parse(localStorage.getItem(key))
  if(data?.version===1&&Array.isArray(data.folk))g=attach(data,map)
 }catch{}
 if(!g){g=found(map);note('Deine Bauern ernten bereits. Wähle Bauen und lege ein drittes Feld an.',7500)}
 clean(g)
 places.front={x:X-10*U,z:Z-27*U,d:193,p:.9,a:0}
 let lastEvent=g.event?.n||0
 function save(){
  if(shared)return
  try{localStorage.setItem(key,JSON.stringify(g))}
  catch{if(!saveWarning){saveWarning=true;note('Speichern im Browser nicht möglich. Dein Fortschritt gilt nur für diese Sitzung.',7000)}}
 }
 const clock=createClock(g,evolve)
 const pause=()=>{clock(0,false);save()}
 addEventListener('pagehide',pause)
 setInterval(()=>{if(!document.hidden)save()},6000)
 $('realm').hidden=false;$('spots').hidden=true
 Object.assign($('switch'),{href:'/welt.html?frei=1',title:'Tal ohne Siedlung erkunden'})
 $('switch').setAttribute('aria-label',$('switch').title)
 let far=false,panel='',kind='',ids=[],formation='line',anchor=null,pointer=null,chosen=null,focus=null,rev=g.rev,lastUI=-1000
 if(shared&&sessionStorage.getItem('ff:newRoom')===room){panel='friends';sessionStorage.removeItem('ff:newRoom')}
 const war=campaign({jump,note,btn,row,changed(active){
  if(active){reset();panel='war'}
  update();touch()
 }})
 function reset(){
  panel='';kind='';anchor=null;pointer=null;chosen=null;ids=[];focus=null;mode='';bend=null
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
 const order=()=>chosen?plan(g,kind,anchor||chosen,chosen,bend):null
 function send(command,msg=''){
   if(shared){shared.send(command,msg);return true}
   const error=execute(g,command)
   if(error)note(error)
   else {save();if(msg)note(msg,1900)}
   return !error
 }
 const header=document.querySelector('header p')
 const set=(el,v)=>{if(el.textContent!==String(v))el.textContent=v}
 function update(){
  const [rank,next]=title(g)
  set(header,(g.tech.crown?'Kronland':g.tech.charter?'Stadtrecht':rank)+' · Tag '+(1+Math.floor(g.time/300)))
  if(shared)$('company').lastChild.textContent=shared.online?shared.online+'/4 · Einladen':'Verbinde …'
  $('combat').hidden=!g.raid
  if(g.raid){
   const keep=g.buildings.find(o=>o.kind==='keep')
   set($('combat'),'Burg '+Math.ceil(keep.hp/keep.maxHp*100)+' % · '+g.raid.foes.length+' Gegner · '+Math.max(0,300-Math.floor(g.raid.elapsed))+' s')
  }
  if(focus)focus=lookup(g,focus.id)||focus
  if(panel==='army')ids=ids.filter(id=>g.folk.some(o=>o.id===id&&o.hp!==0))
  if(war.fighting)$('company').disabled=true
  else $('company').disabled=false
  for(const k in res)set($(k),g.stock[k])
  set($('folk'),g.folk.length)
  for(const el of $('dock').children){
    el.classList.toggle('on',(panel==='sortie'?'war':panel)===el.dataset.action)
    el.disabled=war.fighting&&el.dataset.action!=='war'
  }
  tray.hidden=!panel
  if(!panel){if(tray.firstChild)tray.replaceChildren();return}
  let heading='',body=''
  if(panel==='build'){
   if(!kind){
    heading='Bauplatz wählen'
    body=desc(next)+buildList(g,tab)
    for(const job of g.jobs)body+=row(btn('undo-'+job.id,names[job.kind]+' · '+Math.floor(100*job.done/job.total)+' %','Abbrechen und Material zurückholen'))
   }else{
    heading=names[kind]
    const job=order()
    body='<p>'+(job?.error||(job?(price(job.cost)||'Bauern beauftragen')+' · Tippe zum Versetzen erneut.':kind==='wall'?(anchor?'Endpunkt wählen.':'Startpunkt wählen. Zwei Punkte ergeben eine gerade Mauer.'):kind==='clear'?'Tippe auf einen Baum. Du erhältst 32 Holz.':kind==='level'?'Das Gelände wird an die Höhe der Mitte angepasst.':'Freie Fläche im Baugebiet antippen.'))+'</p>'
    if(job&&kind==='wall'){
      if(mode==='bend')body=desc(job.error||'Wähle die Mitte des Bogens. '+price(job.cost))
      body+=row(btn('bend','Biegen','',mode==='bend'?'on':''),btn('straight','Gerade','',!bend&&mode!=='bend'?'on':''))
    }
    body+=row(btn('back','Zurück'),...(anchor?[btn('restart','Neu ansetzen')]:[]),...(job?[btn('confirm','Auftrag geben','','primary',!!job.error)]:[]))
   }
  }else if(panel==='work'||panel==='army'){
   heading=panel==='work'?ids.length+' Bauern':ids.length===1?names[g.folk.find(u=>u.id===ids[0]).kind]:ids.length+' im Heer'
   if(panel==='work'){
     const units=g.folk.filter(u=>ids.includes(u.id))
     const count=k=>units.filter(u=>lookup(g,u.job)?.kind===k).length
     body='<p>Wähle eine Arbeit oder tippe direkt auf das Ziel.</p>'+row(...['food','wood','stone'].map(k=>btn('assign-'+k,res[k],count(k==='food'?'field':k)+' zugeteilt')),btn('farmer','Bauer +','35 Nahrung'))
   }else{
     body=armyList(g,ids,formation)
     if(mode==='aim')body=desc('Tippe auf das Ziel im goldenen Kreis.')+row(btn('disarm','Abbrechen'))
   }
  }else if(panel==='detail'){
    heading=focus.cannon?'Kanonenturm':names[focus.kind]
    if(mode==='rally')body=desc('Tippe auf den neuen Sammelpunkt.')+row(btn('disarm','Abbrechen'))
    else if(['field','wood','stone'].includes(focus.kind))body=desc(g.folk.filter(u=>u.job===focus.id).length+' Bauern zugeteilt')+row(btn('gather','Bauer zuweisen'))
    else body=school(g,focus)||desc(({house:'Beim Bau ist ein Bauer eingezogen.',wall:'Blockiert den Weg der Angreifer.',well:'Wasser für dein Dorf'})[focus.kind]||'')+row(btn('build','Weiterbauen'))
  }else if(panel==='tech'){
   heading='Forschung';body=techTree(g,branch)
  }else if(panel==='train'){
   heading='Ausbildung';body=training(g)
  }else if(panel==='sortie'){
   heading=g.raid?scenarios[g.raid.kind].name:'Feldzüge · '+g.victories+' Siege'
   body=battles(g,shared)
  }else if(panel==='friends'){
   heading=shared?'Gemeinsames Reich · '+shared.online+'/4':'Zusammen spielen'
   body=creating?desc('Das Reich wird gegründet …'):company(shared)
  }else if(panel==='travel'){
   heading='Das Flusstal'
   body=row(...['all','bend','lake','high','forest','shore'].map(k=>btn('go-'+k,places[k].label)))
  }else if(panel==='war'){
   const content=war.content()
   heading=content.heading;body=content.body
  }
  tray.dataset.panel=panel
  const html='<h3>'+heading+'</h3>'+body+(war.fighting?'':btn('close','×'))
  if(tray.dataset.last!==html||!tray.firstChild){
    const sc=tray.querySelector('.rank')?.scrollTop||0,scroll=tray.scrollTop
    const expanded=tray.querySelector('details')?.open
    tray.innerHTML=html;tray.dataset.last=html;tray.scrollTop=scroll
    if(expanded&&tray.querySelector('details'))tray.querySelector('details').open=true
    const list=tray.querySelector('.rank');if(list)list.scrollTop=sc
  }
 }
 function advance(t){
  if(shared)shared.animate(t);else clock(t,true)
  if(g.rev!==rev){
   const b=g.buildings.at(-1)
   rev=g.rev;syncLandscape(g,map);save();touch()
   const k=g.finished||b.kind
   if(!all[k]&&k!=='breach')note(({raise:'Gelände angehoben.',cut:'Boden abgetragen.',clear:'Baum gefällt. 32 Holz erhalten.',level:'Fläche geebnet.'})[k]||names[k]+' fertig.'+(k==='house'?' Ein Bauer ist eingezogen.':''))
  }
  if(g.event&&lastEvent!==g.event.n){lastEvent=g.event.n;note(g.event.msg);save()}
  if(t-lastUI>240){lastUI=t;update()}
 }
 $('realm').onclick=async e=>{
  const action=e.target.closest('button')?.dataset.action
  if(!action)return
  hint.hidden=true
  let [a,k]=action.split('-')
  if(a==='war'&&e.target.closest('#dock'))a='sortie'
  if(a==='crown'){war.send(action.slice(6));return}
  if(war.fighting){jump('field');return}
  if(a==='close'){close();return}
  if(a!=='war')war.hide()
  if(a==='home'||a==='go'){reset();jump(a==='home'?'home':k)}
  if(['build','work','army','travel','war','tech','train','sortie','friends'].includes(a)){
   const same=a===panel&&!kind&&(e.target.closest('#dock')||a==='friends')
   reset()
   if(!same){
     panel=a
     if(a==='work')select(workers())
     if(a==='army')select(g.folk.filter(o=>o.kind!=='worker'&&o.hp!==0))
     if(a==='war')war.open()
     if((a==='build'||a==='work'||a==='army')&&far)jump('home')
   }else war.hide()
  }
  if(a==='place'||a==='construct'){
   reset()
   const req=tools[k].req
   if(req&&!g.tech[req]){panel='tech';branch=pathFor(req);note('Zuerst '+studies[req].name+' erforschen.')}
   else {panel='build';kind=k;tab=section(k);if(far)jump('home')}
  }
  if(a==='tab')tab=+k
  if(a==='branch')branch=+k
  if(a==='find'){reset();panel='tech';branch=pathFor(k);note('Zuerst '+studies[k].name+' erforschen.')}
  if(a==='inspect'){
    reset();focus=lookup(g,+k)
    if(focus){
      panel='detail'
      places.inspect={x:X+focus.x*U,z:Z+focus.z*U+12,d:107,a:.17,p:.79};jump('inspect')
    }
  }
  if(a==='order')send({op:'queue',id:focus.id,k},all[k].name+' in Auftrag gegeben.')
  if(a==='refund')send({op:'refund',id:+k},'Auftrag erstattet.')
  if(a==='farmer')send({op:'queue',id:g.buildings.find(o=>o.kind==='keep').id,k:'worker'},'Bauer wird ausgebildet.')
  if(a==='trade')send({op:'trade',k},'Handel abgeschlossen.')
  if(a==='rally'||a==='aim')mode=a
  if(a==='disarm')mode=''
  if(a==='deploy'||a==='pack')send({op:'deploy',on:a==='deploy',ids},a==='deploy'?'Aufbau läuft.':'Abbau läuft.')
  if(a==='select')select(g.folk.filter(o=>o.kind!=='worker'&&o.hp!==0&&(k==='all'||o.kind===k)))
  if(a==='undo')send({op:'cancel',id:+k})
  if(a==='back'||a==='restart'){if(a==='back')kind='';anchor=pointer=chosen=bend=null;mode=''}
  if(a==='bend')mode='bend'
  if(a==='straight'){bend=null;mode=''}
  if(a==='confirm'&&chosen){
   if(send({op:'build',k:kind,p:anchor||chosen,b:chosen,bend,ids},'Bauauftrag erteilt.'))reset()
  }
  if(a==='form')formation=k
  if(a==='assign'&&send({op:'assign',ids,k},'Arbeit zugewiesen.'))reset()
  if(a==='gather'&&send({op:'gather',id:focus.id},'Bauer unterwegs.'))reset()
  if(a==='raid'&&send({op:'raid',k})){reset();jump('front')}
  if(a==='front'){reset();jump('front')}
  if(a==='withdraw'){send({op:'withdraw'});reset();jump('home')}
  if(a==='copy'){
   try{await navigator.clipboard.writeText(roomURL(room));note('Einladungslink kopiert.')}
   catch{$('invite').select();note('Markierten Link kopieren.')}
  }
  if(a==='resume'&&recent())location.assign(roomURL(recent()))
  if(a==='leave')location.assign('/welt')
  if(a==='create'&&!creating){
   creating=true;update();save()
   try{await makeRoom()}catch(e){creating=false;note(e.message)}
  }
  update();save();touch()
 }
 function click(c,x,y,shift){
   if(war.fighting)return true
   const pt=target(c,x,y)
   if(mode==='aim'||mode==='rally'){
    if(pt&&send(mode==='aim'?{op:'fire',ids,p:pt}:{op:'rally',id:focus.id,p:pt},mode==='aim'?'Feuer!':'Sammelpunkt gesetzt.'))mode=''
    update();return true
   }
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
    if(mode==='bend'){bend=pt;mode=''}
    else if(kind==='wall'&&!anchor)anchor=pt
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
   if(panel==='army'&&g.raid){
    const foe=pick(g.raid.foes,o=>o.kind==='camp'?3:1,20)
    if(foe){send({op:'attack',ids,id:foe.id},'Angriff!');return true}
   }
   const u=pick(g.folk.filter(o=>o.hp!==0),()=>1,13)
   if(u){
     if(u.task){reset();panel='build'}
     else {
       const old=ids
       const group=shift&&panel===(u.kind==='worker'?'work':'army')
       reset();panel=u.kind==='worker'?'work':'army'
       ids=group?(old.includes(u.id)?old.filter(i=>i!==u.id):old.concat(u.id)):[u.id]
     }
   }else{
     const obj=pick(g.buildings,o=>({keep:4,house:2,tower:4,mill:2,academy:3,forge:2,stable:2,workshop:2,barracks:2,church:4,range:1}[o.kind]||0),9)||pick(g.sites,()=>.6,11)||pick(g.trees,o=>o.h*.45,12)
     if(ids.length&&(!obj||!Object.values(all).some(t=>t.at===obj.kind))){
      const site=panel==='work'&&['field','wood','stone'].includes(obj?.kind)?obj:null
      send({op:'move',ids,p:pt,k:formation,id:site?.id},site?'Arbeit zugewiesen.':'Unterwegs.')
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
   for(const u of g.folk)if(ids.includes(u.id)&&engine(u.kind))ring(u,reach(g,u),'#ffdf82')
   if(focus?.kind==='tower')ring(focus,reach(g,focus),'#ffdf82')
   if(focus?.rally){line([focus,focus.rally],'#ffea94',2);ring(focus.rally,.86,'#fff')}
   for(const u of [...g.buildings,...g.folk,...(g.raid?.foes||[])]){
    if(u.hp==null&&!u.setup&&!g.queue.some(q=>q.at===u.id))continue
    const [x,y,z]=project(c,g,u,({tower:10,keep:15,camp:9,church:12,treb:6}[u.kind]|| (radius[u.kind]?7:2.6)))
    if(z<=0)continue
    const q=g.queue.find(q=>q.at===u.id)
    ctx.fillStyle='#192124';ctx.fillRect(x-14,y,28,5)
    ctx.fillStyle=q||u.setup?'#ffcd75':u.enemy?'#ff897a':'#83d3b1'
    ctx.fillRect(x-13,y+1,26*(q?1-q.left/all[q.k].seconds:u.setup?1-u.setup/(u.kind==='treb'?3.5:1.75):u.hp/u.maxHp),3)
   }
   if(!kind)return
   const p=chosen||pointer
   for(let i=-65;i<=65;i+=5)for(let k=0;k<2;k++){
    const pts=Array.from({length:27},(_,j)=>k?{x:i,z:j*5-65}:{x:j*5-65,z:i})
    line(pts,Math.abs(i)===65?'#ebd199':'#fff4d838')
   }
   if(anchor)ring(anchor,.9,'#ffec92')
   if(!p)return
   const job=plan(g,kind,anchor||p,p,bend)
   const color=job.error?'#ff6957':'#9affc4'
   if(['raise','cut','level'].includes(kind))ring(p,4.7,color)
   if(kind==='wall'&&anchor)line([anchor,...job.parts,p],color,5)
   for(const b of job.parts)line(square(b,kind==='wall'?.56:radius[kind]||1.7),color,1.7,color+'5c')
 }
 return {g,advance,overlay,pause,click,hover,close,get battle(){return war.battle}}
}









