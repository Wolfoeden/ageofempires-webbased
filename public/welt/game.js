import {planner} from './pathwork.js'
import {industry,sources,resourcePoints,supplyRange} from './industry.js'
import {treesIn,landscapeTool,areaPlan,corners} from './landwork.js'
import {workforce} from './labor.js'
import {family,channel,facilities,laborPanel,assignments,recruitment} from './panels.js'
import {inView,mergeSelection,bearing,roster} from './selection.js'
import {bridgeHit,bridgeOutline} from './bruecken.js'
import {shipName,navalPanel,navalMap,shipAction,passengers} from './fleet.js'
import {commandBar,orderDrawer} from './panels.js'
import {battleMarks} from './signals.js'
import {inside,fords} from './wege.js'
import {localTrees} from './revier.js'
import {wildlife,snapHarbor} from './wild.js'
import {sign} from './wappen.js'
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

export async function kingdom(map,jump,touch,camera,atHome,submit){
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
 if(!g)g=found(map)
 clean(g)
 const at=(p,d=149)=>({x:X+p.x*U,z:Z+p.z*U,d,a:.09,p:.82})
 let facing=null
 function orient(){
  if(!g.contest)return
  const keep=g.buildings[0]
  const target=g.rival.buildings.filter(b=>b.kind==='keep').sort((a,b)=>distance(a,keep)-distance(b,keep))[0]
  const home=at({x:keep.x+6,z:keep.z+10},125)
  home.a=bearing(keep,target||{x:0,z:0})
  Object.assign(places.home,home)
  const rotate=target&&facing===false&&atHome()
  facing=!!target
  if(rotate)jump('home')
 }
 orient()
 for(const b of $('dock').children)b.insertAdjacentHTML('afterbegin',sign(b.dataset.action))
 $('homeland').onclick=()=>{reset();jump('home');update()}
 const nearest=(items,p)=>items.slice().sort((a,b)=>distance(a,p)-distance(b,p))[0]
 const watercourse=()=>nearest(g.fish,g.buildings[0])
 const rivals=()=>g.rival?[...g.rival.folk,...g.rival.buildings,...g.rival.boats].filter(o=>o.hp!==0):[]
 const otherName=o=>'Reich '+(o.side+1)
 const named=o=>o.kind==='boat'?shipName(o):o.kind==='bridge'&&o.stoneDeck?'Steinbrücke':o.kind==='keep'?(o.citadel?'Zitadelle':(o.enemy?o.yard:g.tech.yard)?'Hauptburg':'Turmburg'):names[o.kind]
 const showAt=(p,d)=>{places.locate={...at(p,d),a:camera().a};jump('locate')}
 places.front={x:X-10*U,z:Z-27*U,d:193,p:.9,a:0}
 let lastEvent=g.event?.n||0
 function save(){
  if(shared)return
  if(g.folk.length>300&&!document.hidden&&!save.immediate){
   if(save.pending)return
   save.pending=setTimeout(()=>{save.pending=null;save.immediate=true;save();save.immediate=false},650)
   return
  }
  try{localStorage.setItem(key,JSON.stringify(g))}
  catch{if(!saveWarning){saveWarning=true;note('Speichern im Browser nicht möglich. Dein Fortschritt gilt nur für diese Sitzung.',7000)}}
 }
 const clock=createClock(g,evolve)
 const pause=()=>{clock(0,false);save.immediate=true;save();save.immediate=false}
 addEventListener('pagehide',pause)
 setInterval(()=>{if(!document.hidden)save()},6000)
 $('realm').hidden=false;$('spots').hidden=true
 Object.assign($('switch'),{href:'/welt.html?frei=1',title:'Tal ohne Siedlung erkunden'})
 $('switch').setAttribute('aria-label',$('switch').title)
 const orders=$('orders'),dock=$('dock')
 let drawer='',world=false,previous=null,signal=null,recallAt=0,recallSlot=0
 const stored='ff:trupp:1:'+(room||'solo')
 const groups=Array.from({length:9},()=>[])
 try{
  const saved=JSON.parse(localStorage.getItem(stored))
  groups.forEach((v,i)=>{if(Array.isArray(saved?.[i]))groups[i]=saved[i].filter(Number.isInteger)})
 }catch{}
 let area=false
 let duty='idle',schoolKind='',schools=new Set(),via=null
 let panel='',kind='',ids=[],formation='line',anchor=null,pointer=null,chosen=null,focus=null,rev=g.rev,lastUI=-1000
 if(shared&&sessionStorage.getItem('ff:newRoom')===room){panel='friends';sessionStorage.removeItem('ff:newRoom')}
 const war=campaign({jump,note,btn,row,changed(active){
  if(active){reset();panel='war'}
  update();touch()
 }})
 function reset(){
  area=false;duty='idle';schoolKind='';schools.clear();via=null
  panel='';kind='';anchor=null;pointer=null;chosen=null;ids=[];focus=null;mode='';bend=null;drawer='';world=false;previous=null
 }
 function close(){
  if(panel==='squad'&&(drawer||mode)){via=null;drawer=mode='';update();touch();return}
  if(war.fighting){jump('field');return}
  reset();war.hide();update()
 }
 function openSchools(k,selection){
  reset();schoolKind=family(k)
  const sites=facilities(g,k)
  if(!sites.length){note('Baue zuerst ein Dorfzentrum.');return}
  schools=new Set(selection||sites.map(b=>b.id))
  panel='network'
 }
 function setFlags(p){
  if(send({op:'flags',ids:[...schools],p},'Gemeinsamer Sammelpunkt gesetzt.'))mode=''
  update()
 }
 const heightOf=o=>['knight','rider'].includes(o.kind)?1.65:1
 const screen=(c,u)=>project(c,g,u,heightOf(u))
 const visible=(c,box)=>inView(c,g.folk,screen,box)
 const soldiers=()=> (world?g.folk:visible(camera())).filter(o=>o.kind!=='worker'&&o.hp!==0)
 const groupSizes=()=>groups.map(list=>list.length?roster(g,list).length:0)
 const use=(list,add=false,toggle=false)=>{
   const next=mergeSelection(panel==='squad'?ids:[],list,add,toggle)
   reset();war.hide()
   ids=next
   if(ids.length)panel='squad'
   update();touch()
 }
 function selectBox(c,box,add){
  if(war.fighting)return
  if(kind&&area){
   const a=target(c,box.ax??box.x,box.ay??box.y)
   const b=target(c,box.bx??box.x+box.w,box.by??box.y+box.h)
   if(a&&b){anchor=a;chosen=pointer=b;update();touch()}
   return
  }
  if(kind)return
  if(box.w+box.h<9){box.x-=17;box.y-=17;box.w=34;box.h=34}
  use(visible(c,box),add)
 }
 function group(n,save,add=false){
   if(war.fighting)return
   if(save){
    if(panel!=='squad'||!ids.length){note('Wähle zuerst die Einheiten für diesen Trupp.');return}
    groups[n-1]=ids.slice()
    try{localStorage.setItem(stored,JSON.stringify(groups))}catch{}
    drawer='';note('Trupp '+n+' · '+ids.length+' gespeichert',1500)
    update();return
   }
   const list=roster(g,groups[n-1])
   if(!list.length){note('Mit Strg + '+n+' speicherst du einen Trupp.');return}
   use(list,add)
   if(recallSlot===n&&performance.now()-recallAt<450)showAt(list[0],110)
   recallAt=performance.now();recallSlot=n
 }
 function shortcut(key){
  if(war.fighting||panel!=='squad')return false
  if(key===' '){const u=roster(g,ids)[0];if(u)showAt(u,110);return true}
  if(!roster(g,ids).some(u=>u.kind!=='worker'))return false
  if(key==='x'){setAttack();return true}
  if(key==='g'){halt();return true}
  return false
 }
 function setAttack(){
  via=null;mode=mode==='assault'?'':'assault';drawer=''
  if(mode)note('Angriffsmarsch · Auf dem Weg werden Gegner angegriffen.',2200)
  else hint.hidden=true
  update()
 }
 function halt(){
  via=null
  if(send({op:'stop',ids})){mode=drawer='';signal=null;hint.hidden=true}
  update()
 }
 const orderMap=p=>{
   if(panel==='network')setFlags(local(p))
   else if(panel==='squad'&&ids.length)dispatch(local(p))
   else if(rallyHost())send({op:'rally',id:focus.id,p:local(p)},'Sammelpunkt gesetzt.')
 }
 function dispatch(p,enemy,site){
   if(mode==='via'){
    if(!p||!inside(p))return
    via={x:p.x,z:p.z};mode='assault'
    note('Anmarsch markiert · Jetzt das Angriffsziel wählen.')
    update();touch();return
   }
   if(via&&enemy){p={x:enemy.x,z:enemy.z};enemy=null}
   const attack=!!enemy||mode==='assault'
   const cmd=enemy?{op:'attack',ids,id:enemy.id}:site&&site.id==null?{op:'timber',ids,p:site}:
    {op:attack?'assault':'move',ids,p,k:formation,id:site?.id}
   if(via&&attack)cmd.via=via
   if(send(cmd)){
    via=null
    signal={point:enemy||p,attack,at:performance.now()}
    drawer=mode='';hint.hidden=true
   }
   update();touch()
 }
 const rallyHost=()=>focus&&!focus.enemy&&['keep','center','barracks','stable','workshop','church','range'].includes(focus.kind)

 const target=(c,x,y)=>{
   const p=c.cast(x,y)
   if(!p)return null
   const {x:a,z:b}=local(p)
   const pt={x:a,z:b}
   return kind==='harbor'?snapHarbor(g,pt):pt
 }
 let preview
 function order(){
  if(!chosen)return null
  if(!area)return plan(g,kind,anchor||chosen,chosen,bend)
  if(!preview||preview.rev!==g.rev||preview.a!==anchor||preview.b!==chosen||preview.k!==kind||preview.jobs!==g.jobs){
   preview={rev:g.rev,a:anchor,b:chosen,k:kind,jobs:g.jobs,job:areaPlan(g,kind,anchor,chosen,null,map)}
  }
  return preview.job
 }
 function localSources(){
  const {x,z}=chosen,b={x,z,kind},near=sources(g,b)
  if(near.length)return near
  const points=kind==='sawmill'?treesIn(g,map,{x:x-22,z:z-22},{x:x+22,z:z+22}).sort((u,v)=>distance(u,b)-distance(v,b)):[]
  return resourcePoints(g,b,points)
 }
 const schedulePaths=submit&&!shared&&planner(g,submit,error=>{
   if(error)note(error)
   save();touch()
 })
 function send(command,msg=''){
   if(shared){shared.send(command,msg);return true}
   if(schedulePaths&&schedulePaths(command))return true
   const error=execute(g,command)
   if(error)note(error)
   else {save();if(msg)note(msg,1900)}
   return !error
 }
 const header=document.querySelector('header p')
 const set=(el,v)=>{if(el.textContent!==String(v))el.textContent=v}
 function update(){
  const [rank]=title(g)
  if(facing===false&&g.rival?.buildings.length)orient()
  set(header,(g.contest?'Reich '+(g.contest.side+1):g.tech.crown?'Kronland':g.tech.charter?'Stadtrecht':rank)+' · Tag '+(1+Math.floor(g.time/300)))
  if(shared)set($('company').lastChild,shared.online?shared.online+'/4 · Einladen':'Verbinde …')
  $('combat').hidden=!g.raid
  if(g.raid){
   const keep=g.buildings.find(o=>o.kind==='keep')
   set($('combat'),'Burg '+Math.ceil(keep.hp/keep.maxHp*100)+' % · '+g.raid.foes.length+' Gegner · '+Math.max(0,300-Math.floor(g.raid.elapsed))+' s')
  }
  if(focus){
   const item=focus.enemy?rivals().find(o=>o.id===focus.id):lookup(g,focus.id)||[...g.boats,...g.wild,...g.fish].find(o=>o.id===focus.id)
   if(item&&!item.dead)focus=item
   else if(focus.id!=null)reset()
  }
  const active=panel==='squad'
  const units=active?roster(g,ids):[]
  if(active){
   ids=units.map(o=>o.id)
   if(!ids.length)reset()
   else if(units.every(u=>u.kind==='worker')&&drawer!=='work'&&drawer!=='group')mode=drawer=''
  }
  const compact=panel==='squad'
  dock.hidden=compact;orders.hidden=!compact
  if(compact){
   const bar=commandBar(units,formation,mode,drawer)
   if(orders.dataset.last!==bar){orders.innerHTML=bar;orders.dataset.last=bar}
  }
  $('viewer').classList.toggle('aiming',!!kind||['aim','assault','rally','via','flags'].includes(mode))
  if(war.fighting)$('company').disabled=true
  else $('company').disabled=false
  for(const k in res)set($(k),g.stock[k])
  set($('folk'),g.folk.length+passengers(g))
  for(const el of $('dock').children){
    const active=(['army','sortie','war','train'].includes(panel)?'army':panel)===el.dataset.action
    el.classList.toggle('on',active)
    el.setAttribute('aria-pressed',String(active))
    el.disabled=war.fighting&&el.dataset.action!=='war'
  }
  tray.hidden=!panel||compact&&!drawer||mode==='flags'
  if(tray.hidden){if(tray.firstChild)tray.replaceChildren();return}
  let heading='',body=''
  if(panel==='build'){
   if(!kind){
    heading='Bauen'
    body=buildList(g,tab)
    for(const job of g.jobs){
     const crew=g.folk.filter(o=>o.task===job.id),leader=nearest(crew,job.a)
     const label=job.done?Math.floor(100*job.done/job.total)+' %':crew.some(o=>o.path.length)?'Unterwegs':'Warten auf Zugang'
     const gap=leader?Math.round(distance(leader,job.a)*U):0
     body+=row(btn('site-'+job.id,names[job.kind],label),btn('crew-'+job.id,'Bautrupp',gap>1000?(gap/1000).toFixed(1).replace('.',',')+' km':gap+' m'),btn('undo-'+job.id,'Abbrechen','Erstatten'))
    }
   }else{
    heading=names[kind]
    const job=order()
    body='<p>'+(job?.error||(job?(price(job.cost)||'Bauern beauftragen')+' · Tippe zum Versetzen erneut.':kind==='wall'?(anchor?'Endpunkt wählen.':'Startpunkt wählen. Zwei Punkte ergeben eine gerade Mauer.'):kind==='clear'?'Tippe auf einen Baum. Du erhältst 32 Holz.':kind==='level'?'Das Gelände wird an die Höhe der Mitte angepasst.':kind==='bridge'?'Tippe in den Fluss. Die Bauern bauen vom Ufer aus.':kind==='harbor'?'Flaches Ufer antippen. Der Steg richtet sich zum Wasser aus.':kind==='battery'?'Bauern errichten hier ein schussbereites Katapult.':'Freien Boden antippen.'))+'</p>'
    if(industry(kind)&&!job?.error){
     const n=chosen?localSources().length:0
     body=desc((kind==='mine'?'Am Steinbruch oder auf einer Anhöhe bauen.':'Am Waldrand bauen.')+(chosen?(n?' '+n+' Quellen in Reichweite.':' Keine Quelle in Reichweite.'):'')+' +2 je Lieferung.')
    }
    if(landscapeTool(kind)){
     if(area)body=desc(job?.error||(job?
      (kind==='clear'?job.parts.length+' Bäume · bis zu '+job.parts.length*32+' Holz':job.parts.length+' Stellen'+(kind==='level'?' · Höhe der Mitte':''))+(job.skipped?' · '+job.skipped+' ausgelassen':''):
      anchor?'Gegenüberliegende Ecke wählen.':'Fläche aufziehen oder zwei Ecken antippen. Auf dem Handy kurz halten und ziehen.'))
     body='<div class="tabs">'+btn('land-point','Einzeln','',area?'':'on')+btn('land-area','Fläche','',area?'on':'')+'</div>'+body
    }
    if(kind==='bridge'&&!job)body+=row(btn('cross','Nächste Furt'))
    if(kind==='harbor'&&!job)body+=row(btn('bank','Zum nächsten Fischgrund'))
    if(job&&kind==='wall'){
      if(mode==='bend')body=desc(job.error||'Wähle die Mitte des Bogens. '+price(job.cost))
      body+=row(btn('bend','Biegen','',mode==='bend'?'on':''),btn('straight','Gerade','',!bend&&mode!=='bend'?'on':''))
    }
    body+=row(btn('back','Zurück'),...(anchor?[btn('restart','Neu ansetzen')]:[]),...(job?[btn('confirm','Auftrag geben','','primary',!!job.error)]:[]))
   }
  }else if(panel==='work'){
   heading='Bauern'
   body=laborPanel(workforce(g),duty)
  }else if(panel==='network'){
   heading=schoolKind==='keep'?'Bauern ausbilden':names[schoolKind]+' · Nachschub'
   const valid=new Set(facilities(g,schoolKind).map(b=>b.id))
   for(const id of schools)if(!valid.has(id))schools.delete(id)
   body=valid.size?recruitment(g,schoolKind,schools):row(btn('train','Zur Ausbildung'))
  }else if(panel==='army'){
   heading='Heer'
   body=armyList(g,soldiers(),world,groupSizes())
  }else if(panel==='squad'){
   heading=({group:'Auswahl',form:'Aufstellung',gear:'Belagerungsgeräte',work:'Arbeit zuweisen'})[drawer]
   if(drawer==='work'){
     const idle=workforce(g).idle
     body=desc(units.length+' ausgewählt')+assignments(units.length)+row(btn('work','Bauern filtern',idle.length+' untätig'),btn('network-keep','Bauern ausbilden'))
   }else body=orderDrawer(g,units,formation,drawer,groupSizes())
  }else if(panel==='detail'){
    heading=(focus.enemy?otherName(focus)+' · ':'')+(focus.cannon?'Kanonenturm':named(focus))
    if(focus.enemy)body=desc(Math.ceil(focus.hp)+' von '+Math.ceil(focus.maxHp)+' Trefferpunkten')+row(btn('army','Trupp auswählen'))
    else if(['harbor','boat','fish'].includes(focus.kind)&&focus.hp!==0)body=navalPanel(g,focus)
    else if(wildlife[focus.kind])body=desc(wildlife[focus.kind].food+' Nahrung · '+(focus.kind==='lion'?'Zwei Bauern nötig':'Ein Bauer genügt'))+row(btn('hunt','Jagen','','primary'))
    else if(mode==='rally')body=desc('Tippe auf den neuen Sammelpunkt.')+row(btn('disarm','Abbrechen'))
    else if(['field','wood','stone'].includes(focus.kind))body=desc(g.folk.filter(u=>u.job===focus.id).length+' Bauern zugeteilt')+row(btn('gather','1 Untätigen'),btn('gather-idle','Alle Untätigen',workforce(g).idle.length+' verfügbar'))
    else body=school(g,focus)||desc(({house:'Beim Bau ist ein Bauer eingezogen.',wall:'Blockiert den Weg der Angreifer.',well:'Wasser für dein Dorf'})[focus.kind]||'')+row(btn('build','Weiterbauen'))
  }else if(panel==='tech'){
   heading='Forschung';body=techTree(g,branch)
  }else if(panel==='train'){
   heading='Ausbildung';body=training(g)
  }else if(panel==='sortie'){
   heading=g.contest?'Freie Welt':g.raid?scenarios[g.raid.kind].name:'Feldzüge · '+g.victories+' Siege'
   body=g.contest?desc('Wähle eine Burg, um sie auf der Karte zu sehen.')+row(...g.rival.buildings.filter(b=>b.kind==='keep').map(b=>btn('rival-'+b.id,otherName(b),b.hp?named(b):'Ruine')),btn('friends','Einladen')):battles(g,shared)
  }else if(panel==='friends'){
   heading=shared?(g.contest?'Freie Welt':'Gemeinsames Reich')+' · '+shared.online+'/4 online':'Mitspielen'
   body=creating?desc('Das Reich wird gegründet …'):company(shared)
  }else if(panel==='travel'){
   heading='Das Flusstal'
   body=row(btn('go-home','Heimat'),btn('go-all','Gesamtkarte'),btn('go-high','Hochland'),btn('bank','Fischgrund'),btn('cross','Nächste Furt'),btn('go-lake','Bergsee'))+
    row(...g.buildings.filter(b=>b.hp!==0&&['center','castle','harbor'].includes(b.kind)).map(b=>btn('inspect-'+b.id,names[b.kind])))+
    (g.contest?row(...g.rival.buildings.filter(b=>b.kind==='keep').map(b=>btn('rival-'+b.id,otherName(b),b.hp?named(b):'Ruine'))):'')
  }else if(panel==='war'){
   const content=war.content()
   heading=content.heading;body=content.body
  }
  if(tray.dataset.panel!==panel)tray.scrollTop=0
  tray.dataset.panel=panel
  tray.dataset.placing=kind?'yes':'no'
  const html='<h3>'+heading+'</h3>'+body+(war.fighting?'':'<button data-action="close" aria-label="Schließen">×</button>')
  if(tray.dataset.last!==html||!tray.firstChild){
    const queueScroll=tray.querySelector('.queue')?.scrollLeft||0
    const sc=tray.querySelector('.rank')?.scrollTop||0,scroll=tray.scrollTop
    const expanded=tray.querySelector('details')?.open
    tray.innerHTML=html;tray.dataset.last=html;tray.scrollTop=scroll
    if(expanded&&tray.querySelector('details'))tray.querySelector('details').open=true
    const list=tray.querySelector('.rank');if(list)list.scrollTop=sc
    const queue=tray.querySelector('.queue');if(queue)queue.scrollLeft=queueScroll
  }
 }
 function advance(t){
  if(shared)shared.animate(t);else clock(t,true)
  if(g.rev!==rev){
   const b=g.buildings.at(-1)
   rev=g.rev;syncLandscape(g,map);save();touch()
   const k=g.finished||b.kind
   if(!all[k]&&k!=='breach'&&names[k])note(({raise:'Gelände angehoben.',cut:'Boden abgetragen.',clear:'Baum gefällt. 32 Holz erhalten.',level:'Fläche geebnet.'})[k]||names[k]+' fertig.'+(k==='house'?' Ein Bauer ist eingezogen.':''))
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
  if(a==='clear'){reset();update();touch();return}
  if(a==='scope')world=!!Number(k)
  if(a==='drawer'){via=null;drawer=drawer===k?'':k;mode=''}
  if(a==='attackmode')setAttack()
  if(a==='via'){
   drawer='';via=null;mode='via'
   note('Flanke · Wähle den Punkt, über den dein Heer anmarschiert.')
  }
  if(a==='duty')duty=k
  if(a==='laborpick'||a==='laborfind'){
   const crew=workforce(g)[duty]
   if(!crew.length){note('Diese Gruppe ist inzwischen leer.');return}
   use(crew)
   if(a==='laborfind')showAt(crew[0],95)
  }
  if(a==='network')openSchools(k)
  if(a==='toggleall'){
   const sites=facilities(g,schoolKind)
   schools=new Set(sites.length===schools.size?[]:sites.map(b=>b.id))
  }
  if(a==='host'){
   if(schools.has(+k))schools.delete(+k)
   else schools.add(+k)
  }
  if(a==='levy'){
   const amount=action.split('-')[2]
   send({op:'reinforce',ids:[...schools],k,count:amount==='fill'?'fill':+amount})
  }
  if(a==='flags'){mode='flags';note('Sammelpunkt für alle gewählten Standorte setzen.')}
  if(a==='halt')halt()
  if(a==='recall'||a==='savegroup')group(+k,a==='savegroup')
  if(a==='filter')use(roster(g,ids).filter(o=>o.kind===k))
  if(a!=='war')war.hide()
  if(a==='bank'||a==='cross'){
   const point=a==='bank'?watercourse():nearest(fords,g.buildings[0])
   if(!kind)reset()
   if(point)showAt(point,a==='bank'?142:265)
  }
  if(a==='rival'){
   const point=g.rival.buildings.find(o=>o.id===+k)
   reset()
   if(point)showAt(point,202)
  }
  if(a==='locate'){
    const u=g.folk.find(o=>ids.includes(o.id))
    if(u){showAt(u,95);drawer=''}
  }
  if(a==='watch'){
   const point=g.rival?.buildings.find(b=>b.id===+k)
   if(point){drawer='';showAt(point,202)}
  }
  if(a==='home'||a==='go'){reset();jump(a==='home'?'home':k)}
  if(['build','work','army','travel','war','tech','train','sortie','friends'].includes(a)){
   const same=a===panel&&!kind&&(e.target.closest('#dock')||a==='friends')
   const crew=panel==='squad'&&a==='build'?ids:[]
   reset()
   if(!same){
     ids=crew
     panel=a
     if(a==='war')war.open()

   }else war.hide()
  }
  if(a==='place'||a==='construct'){
   const crew=panel==='build'?ids:[]
   reset();ids=crew
   const req=tools[k].req
   if(req&&!g.tech[req]){panel='tech';branch=pathFor(req);note('Zuerst '+studies[req].name+' erforschen.')}
   else {panel='build';kind=k;area=landscapeTool(k);tab=section(k)}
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
  if(a==='order'||a==='batch'){
   const count=all[k].unit&&(a==='batch'||e.shiftKey)?5:1
   send({op:'queue',id:focus.id,k,count})
  }
  if(a==='refund')send({op:'refund',id:+k},'Auftrag erstattet.')
  if(a==='staff')send({op:'staff',id:focus.id,count:+k})
  if(a==='hunt'&&send({op:'hunt',id:focus.id,ids},'Jagd begonnen.'))reset()
  if(a==='ship'||a==='lineport')shipAction(a,k,focus,send)
  if(a==='fish')send({op:'fish',id:focus.id},'Fischer unterwegs.')
  if(a==='boat'||a==='port'){
    const o=a==='boat'?g.boats.find(o=>o.id===+k):lookup(g,focus.home)
    if(o){focus=o;showAt(o,89)}
  }
  if(a==='autofish'){
    const fish=nearest(g.fish,focus)
    if(fish)send({op:'sail',id:focus.id,fish:fish.id},'Fischer unterwegs.')
  }
  if(a==='trade')send({op:'trade',k},'Handel abgeschlossen.')
  if(a==='rally'||a==='aim'){
    mode=a;drawer=''
    if(a==='aim')note('Tippe auf das Ziel im goldenen Kreis.')
  }
  if(a==='disarm')mode=''
  if((a==='deploy'||a==='pack')&&send({op:'deploy',on:a==='deploy',ids},a==='deploy'?'Gerät wird aufgestellt.':'Gerät wird eingepackt.'))drawer=''
  if(a==='select')use(soldiers().filter(o=>k==='all'||o.kind===k))
  if(a==='site'||a==='crew'){
    const job=g.jobs.find(o=>o.id===+k)
    const p=a==='site'?job?.a:g.folk.find(o=>o.task===+k)
    if(p){showAt(p,110);reset()}
  }
  if(a==='undo')send({op:'cancel',id:+k})
  if(a==='land'){area=k==='area';anchor=chosen=pointer=null}
  if(a==='back'||a==='restart'){area=a==='restart'&&area;if(a==='back')kind='';anchor=pointer=chosen=bend=null;mode=''}
  if(a==='bend')mode='bend'
  if(a==='straight'){bend=null;mode=''}
  if(a==='confirm'&&chosen){
   if(area){
    const job=order()
    if(!job||job.error){note(job?.error||'Wähle eine Fläche.');return}
    const trees=kind==='clear'?job.parts.map(({x,z})=>({x,z})):undefined
    if(send({op:'area',k:kind,p:anchor,b:chosen,trees,ids},'Fläche beauftragt.'))reset()
   }else if(send({op:'build',k:kind,points:industry(kind)?localSources().slice(0,4).map(({x,z})=>({x,z})):undefined,p:anchor||chosen,b:chosen,bend,ids},'Bauauftrag erteilt.'))reset()
  }
  if(a==='form'){
    formation=k;drawer=''
    const chosenIds=new Set(ids),selected=roster(g,ids),u=visible(camera()).find(o=>chosenIds.has(o.id)&&o.kind!=='worker')||selected.find(o=>o.kind!=='worker')
    if(u&&ids.length>1)send({op:'form',ids,k,p:{x:u.x,z:u.z}})
  }
  if(a==='assign'){
   const scope=panel==='work'?duty:undefined
   const crew=scope?workforce(g)[scope].map(u=>u.id):ids
   if(crew.length&&send({op:'assign',ids:crew,scope,k}))reset()
  }
  if(a==='gather'&&send(focus.id==null?{op:'timber',p:{x:focus.x,z:focus.z},count:k}:{op:'gather',id:focus.id,count:k}))reset()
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
   try{await makeRoom(k==='versus')}catch(e){creating=false;note(e.message)}
  }
  update();save();touch()
 }
 function click(c,x,y,shift,{right=false,finger=false}={}){
   if(war.fighting)return true
   if(right&&(kind||mode==='rally'||mode==='aim')){close();return true}
   let pt=target(c,x,y)
   if(mode==='flags'){if(pt)setFlags(pt);return true}
   if(mode==='via'||via){if(pt)dispatch(pt);return true}
   if(mode==='aim'||mode==='rally'){
    if(pt&&send(mode==='aim'?{op:'fire',ids,p:pt}:{op:'rally',id:focus.id,p:pt},mode==='aim'?'Feuer!':'Sammelpunkt gesetzt.'))mode=''
    update();return true
   }
   if(kind){
    if(!pt||!inside(pt)){note('Wähle eine Stelle auf der Karte.');return true}
    if(c.d>820)showAt(pt,190)
    if(area){
     pointer=pt
     if(!anchor)anchor=pt
     else chosen=pt
     update();touch();return true
    }
    if(kind==='clear'){
     const tree=localTrees(g,map,pt).concat(g.trees.filter(o=>!o.cut&&o.orchard)).map(o=>{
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
   const active=panel==='squad'&&ids.length
   const directed=right||finger||mode==='assault'
   function pick(list,dy,limit){
    let best,d=Infinity
    for(const o of list){
      if(o.cut||o.hp===0)continue
      const [a,b,z]=project(c,g,o,dy(o)),r=Math.max(limit,(radius[o.kind]||.87)*U*c.focal/z)
      const dd=Math.hypot(a-x,b-y)
      if(z>0&&dd<r&&dd<d){best=o;d=dd}
    }
    return best
   }
   const height=o=>({keep:4,castle:4,center:2,house:2,tower:4,mill:2,academy:3,forge:2,stable:2,workshop:2,barracks:2,church:4,range:1,wonder:5,harbor:1,field:0}[o.kind]??heightOf(o))
   const pickRadius=c.d>790?5:finger?20:11
   const foes=g.raid?.foes||rivals()
   const enemy=pick(foes,height,pickRadius)||(pt&&foes.find(o=>bridgeHit(o,pt)))
   const u=pick(g.folk,heightOf,pickRadius)
   const army=active&&roster(g,ids).some(o=>o.kind!=='worker')
   if(enemy&&army&&directed){
    dispatch(enemy,enemy);return true
   }
   if(u&&!right&&mode!=='assault'){
    if(u.task){reset();panel='build';update();return true}
    const now=performance.now()
    const double=previous&&now-previous.at<360&&previous.kind===u.kind&&Math.hypot(x-previous.x,y-previous.y)<(finger?30:14)
    use(double?visible(c).filter(o=>o.kind===u.kind):[u],shift,!double)
    previous=double?null:{at:now,kind:u.kind,x,y}
    return true
   }
   previous=null
   if(!pt||!inside(pt))return false
   if(right&&panel==='network'){setFlags(pt);return true}
   if(right&&rallyHost()){
    send({op:'rally',id:focus.id,p:pt},'Sammelpunkt gesetzt.');return true
   }
   const fish=pick(g.fish,()=>.13,pickRadius),boat=pick(g.boats,()=>.74,pickRadius)
   if(directed&&navalMap(g,focus,boat,fish,pt,ids,send)){
    if(active&&boat?.role==='transport'){reset();focus=boat;panel='detail'}
    update();return true
   }
   if(c.d>790){
    if(directed&&active)dispatch(pt)
    else if(!right)showAt(pt,260)
    return true
   }
   const animal=pick(g.wild.filter(o=>!o.dead),()=>1,pickRadius)
   if(directed&&active){
    if(army){dispatch(pt);return true}
    if(animal){send({op:'hunt',id:animal.id,ids},'Jagd begonnen.');return true}
    const site=pick(g.buildings.filter(b=>b.kind==='field'),height,10)||pick(g.sites,()=>.6,11)||pick(g.trees,o=>o.h*.45,12)||pick(localTrees(g,map,pt),o=>o.h*.45,10)
    dispatch(pt,null,site)
    return true
   }
   if(right)return true
   const obj=(g.contest&&enemy)||boat||pick(g.buildings,height,10)||g.buildings.find(o=>bridgeHit(o,pt))||animal||fish||pick(g.sites,()=>.6,11)||pick(g.trees,o=>o.h*.45,12)||pick(localTrees(g,map,pt),o=>o.h*.45,10)
   if(obj&&!obj.enemy&&channel(obj.kind)&&shift&&(panel==='network'&&schoolKind===family(obj.kind)||rallyHost()&&family(focus.kind)===family(obj.kind))){
    const selected=new Set(panel==='network'?schools:[focus.id])
    if(selected.has(obj.id))selected.delete(obj.id)
    else selected.add(obj.id)
    openSchools(obj.kind,selected)
   }else if(obj){reset();focus=obj;panel='detail'}
   else if(panel){reset()}
   else return false
   war.hide();update();return true
 }
 function hover(c,x,y){if(kind&&!chosen){pointer=target(c,x,y);touch()}}
 let selectedIds,chosenSet
 function overlay(c){

   if(marks.width!==c.w||marks.height!==c.h){marks.width=c.w;marks.height=c.h}
   ctx.clearRect(0,0,c.w,c.h)
   if(selectedIds!==ids){selectedIds=ids;chosenSet=new Set(ids)}
   const selected=chosenSet
   const mass=g.folk.length+(g.rival?.folk.length||0)>350
   if(c.d>420){
    for(const o of [...g.buildings,...g.folk,...rivals(),...g.boats,...g.jobs.map(j=>j.a)]){
     if(o.hp===0)continue
     const [a,b,d]=project(c,g,o,1)
     if(d<1)continue
     if(a<0||b<0||a>c.w||b>c.h)continue
     if(mass&&!radius[o.kind]){
      ctx.fillStyle=selected.has(o.id)?'#ffe08a':o.enemy?'#f97660':'#8accff'
      ctx.fillRect(a-1,b-1,3,3);continue
     }
     const r=['castle','center','keep'].includes(o.kind)?4:1.75
     ctx.fillStyle=o.enemy?'#ff785f':'#9ddaff';ctx.strokeStyle='#191515';ctx.lineWidth=1.5
     ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.stroke();ctx.fill()
    }
   }
   battleMarks(ctx,c,g,project,signal,ids,selected)
   if(c.d>820&&!kind)return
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
   const picked=ids.length?g.folk.filter(o=>selected.has(o.id)):[]
   if(ids.length>36){
    ctx.fillStyle='#ffec92'
    for(const u of picked){
     const [a,b,d]=project(c,g,u)
     if(d>0&&a>=0&&b>=0&&a<c.w&&b<c.h)ctx.fillRect(a-2,b,5,2)
    }
   }else for(const u of picked)ring(u,.84,'#ffec92')
   if(via)ring(via,1.9,'#ffb566')
   if(panel==='network')for(const b of g.buildings)if(schools.has(b.id))ring(b,radius[b.kind]||2,'#ffec92')
   if(focus)ring(focus,radius[focus.kind]||1,'#ffec92')
   if(war.battle)for(const u of war.battle.units)if(u.hp>0){
    const p={x:(field.x-X)/U+u.x,z:(field.z-Z)/U+u.z}
    const [x,y,d]=project(c,g,p,2.1)
    if(d>0){
     ctx.fillStyle='#192124';ctx.fillRect(x-9,y,18,4)
     ctx.fillStyle=u.team?'#ff8b79':'#8bd6ff';ctx.fillRect(x-8,y+1,16*u.hp/100,2)
    }
   }
   if(ids.length<40)for(const u of picked)if(engine(u.kind))ring(u,reach(g,u),'#ffdf82')
   if(focus&&!focus.enemy&&['tower','castle','keep'].includes(focus.kind))ring(focus,reach(g,focus),'#ffdf82')
   if(industry(focus?.kind))ring(focus,supplyRange,'#ffec92')
   if(focus?.kind==='hospital')ring(focus,16,'#a5e5bb')
   if(focus?.kind==='monument')ring(focus,25,'#ffdf82')
   if(panel==='squad'&&picked.some(u=>u.kind==='worker')||focus?.kind==='boat')for(const o of g.fish)if(distance(o,local(c))<100)ring(o,1.9,'#a4f6f7')
   // One readable route with the destination of every formation slot.
   // Hundreds of overlapping paths used to obscure the fighters.
   let drawn=0
   for(const u of picked)if(u.path.length){
    const color=u.assault||u.target!=null?'#ff8b67':'#ffeba0'
    if(ids.length<=4||!drawn){
     line([u,...u.path],color+'b0',1.5)
     drawn++
    }
    if(ids.length>128&&u.id%Math.ceil(ids.length/128))continue
    const [x,y,z]=project(c,g,u.path.at(-1),.18)
    if(z>0){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fill()}
   }
   if(focus?.rally){line([focus,focus.rally],'#ffea94',2);ring(focus.rally,.86,'#fff')}
   const queues=new Map()
   for(const q of g.queue)if(!queues.has(q.at))queues.set(q.at,q)
   const labels=mass?[g.buildings,g.boats,g.rival?.buildings||[],ids.length<=20?picked:[],focus&&!radius[focus.kind]&&!selected.has(focus.id)?[focus]:[],g.enginesChanging?g.folk.filter(u=>u.setup):[]]:[g.buildings,g.folk,g.boats,g.raid?.foes||rivals()]
   for(const list of labels)for(const u of list){
    if(mass&&!radius[u.kind]&&!u.setup&&!(ids.length<=20&&selected.has(u.id))&&u!==focus)continue
    if((u.hp==null||u.hp===0||u.hp===u.maxHp&&!u.enemy&&!selected.has(u.id))&&!u.setup&&!queues.has(u.id))continue
    const [x,y,z]=project(c,g,u,({tower:10,keep:(u.enemy?u.yard:g.tech.yard)?15:11,camp:9,church:12,treb:6,knight:3.5,rider:3.5,bridge:2}[u.kind]|| (radius[u.kind]?7:2.6)))
    if(z<=0||x< -15||x>c.w+15||y< -6||y>c.h+6)continue
    const q=queues.get(u.id)
    ctx.fillStyle='#192124';ctx.fillRect(x-14,y,28,5)
    ctx.fillStyle=q||u.setup?'#ffcd75':u.enemy?'#ff897a':'#83d3b1'
    ctx.fillRect(x-13,y+1,26*(q?1-q.left/(q.duration||all[q.k].seconds):u.setup?1-u.setup/(u.kind==='treb'?3.5:1.75):u.hp/u.maxHp),3)
   }
   for(const j of g.jobs){
    if(j.done===0)line(j.kind==='bridge'?bridgeOutline(j.parts[0]):square(j.a,radius[j.kind]||1.7),'#fff1c8cc',1.8,'#458ac42e')
    if(panel==='build'&&!kind){
     const leader=g.folk.find(o=>o.task===j.id&&o.path.length)
     if(leader)line([leader,...leader.path],'#ffda82ad',1.5)
    }
   }
   if(!kind)return
   const p=chosen||pointer
   // The plot is the pointer's actual point on the terrain, without cell
   // snapping. The outline shows the footprint, not an artificial build zone.
   if(anchor)ring(anchor,.9,'#ffec92')
   if(!p)return
   if(area){
    if(anchor){
     const job=chosen&&order()
     const color=job?.error?'#ff785f':'#9affc4'
     line(corners(anchor,p),color,2.4,color+'35')
     if(job)for(const part of job.parts){
      const [x,y,z]=project(c,g,part,.48)
      if(z>0){ctx.fillStyle=color;ctx.fillRect(x-2,y-2,5,5)}
     }
    }
    return
   }
   const job=plan(g,kind,anchor||p,p,bend)
   const color=job.error?'#ff6957':'#9affc4'
   if(industry(kind))ring(p,supplyRange,'#ffec92')
   if(['raise','cut','level'].includes(kind))ring(p,4.7,color)
   if(kind==='wall'&&anchor)line([anchor,...job.parts,p],color,5)
   for(const b of job.parts)line(kind==='bridge'?bridgeOutline(b):square(b,kind==='wall'?.56:radius[kind]||1.7),color,1.7,color+'5c')
 }
 return {g,advance,overlay,pause,click,hover,close,selectBox,orderMap,shortcut,group,
  get canSelect(){return !war.fighting&&(!kind||area)&&!mode},get battle(){return war.battle}}
}
