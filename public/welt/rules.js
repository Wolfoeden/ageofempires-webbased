import {stand} from './revier.js'
import {step,plan,start,command,cancel,route,tools,names,lookup} from '../tal/sim.js'
import {distance,radius,ground} from '../tal/world.js'
import {clearOrders} from './ranks.js'
import {battleOrder,defend,challenge,fire} from './siege.js'
import {inside} from './wege.js'
import {wildInit,wildStep,wildCommand} from './wild.js'

// The same catalogue drives availability, costs, production and the
// technology view in the browser. A new centre can take over civic duties.
const study=(at,name,info,cost,need=[],seconds=7)=>({at,name,info,cost,need,seconds})
export const studies={
 charter:study('keep','Stadtrecht','Schaltet Universität, Kirche und Stallung frei.',{food:55,wood:20},['@barracks']),
 rotation:study('mill','Fruchtwechsel','10 statt 6 Nahrung pro Ernte.',{food:30,wood:15}),
 saw:study('stall','Rahmensäge','9 statt 5 Holz pro Fuhre.',{food:25}),
 quarry:study('stall','Steinwinden','8 statt 4 Stein pro Fuhre.',{food:30,wood:20},['saw']),
 steel:study('forge','Federstahl','Nahkämpfer +5 Schaden. Ermöglicht Ritter und Armbrüste.',{food:40,stone:15}),
 mail:study('forge','Kettenpanzer','Eigene Bodentruppen erleiden 25 % weniger Schaden.',{food:65,stone:20},['steel']),
 drill:study('barracks','Waffenübung','Fußtruppen greifen 25 % schneller an.',{food:45},['steel']),
 fletch:study('range','Langbogen','Schützen und Wachtürme gewinnen 4 Reichweite.',{wood:30,food:25}),
 horses:study('stable','Steigbügel','Reiter und Ritter +35 Lebenspunkte.',{food:55,wood:15}),
 mercy:study('church','Heilkunde','Priester heilen doppelt so schnell.',{food:45,wood:25}),
 gears:study('forge','Getriebebau','Schaltet die Belagerungswerkstatt frei.',{wood:35,stone:10},['charter']),
 masonry:study('academy','Mauerwerk','Mauern und Türme +50 % Haltbarkeit. Erlaubt einen Vorhof.',{wood:30,stone:20}),
 yard:study('keep','Burgvorhof','Baut die Turmburg zur Hauptburg mit Vorhof aus. +350 Trefferpunkte und eine zweite Salve.',{wood:40,stone:45},['masonry'],12),
 crown:study('keep','Kronrecht','Eröffnet schwere Artillerie und Pulverwaffen.',{food:85,wood:35},['charter','steel','@academy']),
 lever:study('workshop','Gegengewicht','Schaltet den zerlegbaren Tribok frei.',{wood:40,stone:20},['crown']),
 powder:study('academy','Schwarzpulver','Voraussetzung für gegossene Geschütze.',{food:50,stone:15},['crown']),
 cannon:study('academy','Geschützguss','Rüste einzelne Wachtürme mit Kanonen aus.',{wood:40,stone:25},['powder'],10),
 sights:study('workshop','Richtschraube','Belagerungsgeräte verursachen 35 % mehr Schaden.',{wood:35,stone:15},['lever'])
}
const troop=(at,kind,info,cost,hp,damage,reach,speed,delay,need=[],seconds=4)=>({at,name:names[kind],info,cost,hp,damage,reach,speed,delay,need,seconds,unit:true})
export const troops={
 worker:troop('keep','worker','Arbeitet auf Feldern, im Wald und im Steinbruch.',{food:35},60,0,0,2.73,1),
 guard:troop('barracks','guard','Hält die Front mit Schwert und Schild.',{food:35,wood:5},110,15,1.9,3.15,1),
 pike:troop('barracks','pike','Dreifacher Schaden gegen Reiter.',{food:25,wood:15},85,12,3,3,1.1),
 archer:troop('range','archer','Schnelle Pfeile aus der zweiten Reihe.',{food:25,wood:20},55,10,14,3,.94),
 bow:troop('range','bow','Bolzen durchdringen schwere Rüstung.',{food:35,wood:25},65,27,16,2.7,1.5,['steel','fletch']),
 rider:troop('stable','rider','Schnell und stark gegen Schützen.',{food:55,wood:15},110,16,2.4,5.9,1),
 knight:troop('stable','knight','Schwere Garde mit hoher Rüstung.',{food:65,stone:10},175,23,2.3,3.76,1.2,['steel']),
 monk:troop('church','monk','Heilt automatisch Verwundete in der Nähe.',{food:45,wood:10},65,0,12,3,1),
 catapult:troop('workshop','catapult','Feuert auf Rädern. Aufgebaut stärker und weiter.',{wood:55,stone:20},105,46,19,2.3,3.6,[],7),
 treb:troop('workshop','treb','Zum Schießen aufbauen. 40 Reichweite.',{wood:85,stone:30},130,115,40,1.65,5.5,['lever'],10)
}
export const mount=study('tower','Turmkanone','Sprengschaden und 24 Reichweite.',{wood:25,stone:35},['cannon'],6)
export const queueLimit=15
export const upgrades={
 stoneDeck:{...study('bridge','Steinbrücke','Breitere Fahrbahn, 30 % schneller und 450 zusätzliche Trefferpunkte.',{wood:20,stone:65},[],14),local:true},
 rampart:{...study('castle','Ringmauer','Verstärkt diese Burg um 300 Trefferpunkte und eine zusätzliche Pfeilsalve.',{wood:45,stone:75},['masonry'],12),local:true},
 citadel:{...study('castle','Zitadelle','Ein hoher Bergfried bringt 400 Trefferpunkte und 5 zusätzliche Reichweite.',{wood:70,stone:120},['crown'],18),local:true}
}
export const all={...studies,...troops,...upgrades,mount}
export const hosts=(b,t)=>b.kind===t.at||b.kind==='center'&&(t===troops.worker||t===studies.charter||t===studies.crown)||b.kind==='keep'&&t.at==='castle'&&!!t.local
export const completed=(g,b,k)=>k==='mount'?!!b.cannon:all[k]?.local?!!b[k]:!!g.tech[k]
export const engine=k=>k==='treb'||k==='catapult'
export const clean=g=>{
 g.tech??={};g.queue??=[];g.shots??=[];g.victories??=0
 wildInit(g)
 return g
}
export const byId=(g,id)=>g.buildings.find(o=>o.id===id)
export function missing(g,item,b){
 const wanted=[]
 if(!g.buildings.some(host=>host.hp!==0&&hosts(host,item)))wanted.push(names[item.at])
 if(item===upgrades.rampart&&b?.kind==='keep'&&!g.tech.yard)wanted.push(studies.yard.name)
 if(item===upgrades.citadel&&!b?.rampart)wanted.push(upgrades.rampart.name)
 for(const k of item.need)if(k.startsWith('@')){
  if(!g.buildings.some(b=>b.hp!==0&&b.kind===k.slice(1)))wanted.push(names[k.slice(1)])
 }else if(!g.tech[k])wanted.push(studies[k].name)
 return wanted
}
export const goods={food:'Nahrung',wood:'Holz',stone:'Stein'}
export const price=cost=>Object.entries(cost).map(([k,v])=>v+' '+goods[k]).join(' · ')
function pay(g,cost,refund=false){
 if(!refund)for(const k in cost)if(g.stock[k]<cost[k])return 'Es fehlen '+(cost[k]-g.stock[k])+' '+goods[k]+'.'
 for(const k in cost)g.stock[k]+=cost[k]*(refund?1:-1)
 return ''
}
export function ready(g,b,k){
 if(!Object.hasOwn(all,k))return 'Unbekannter Auftrag.'
 const item=all[k]
 if(!b||!hosts(b,item))return 'Wähle das passende Gebäude.'
 if(b.hp===0)return 'Das Gebäude ist außer Gefecht.'
 if(!item.unit&&completed(g,b,k))return 'Bereits abgeschlossen.'
 if(!item.unit&&g.queue.some(q=>q.k===k&&(!(k==='mount'||item.local)||q.at===b.id)))return 'Bereits in Arbeit.'
 const need=missing(g,item,b)
 if(need.length)return 'Benötigt '+need.join(' und ')+'.'
 if(g.queue.filter(q=>q.at===b.id).length>=queueLimit)return 'Alle 15 Plätze belegt.'
 return ''
}
function enqueue(g,b,k,count=1){
 if(count!==1&&!(count===5&&Object.hasOwn(troops,k)))return 'Ungültige Anzahl.'
 if(count===5){
  // A single, idempotent network order. Fill only the slots the player
  // can still pay for. Never charge for the rejected part of a batch.
  let added=0
  for(;added<count;added++){
   const error=enqueue(g,b,k)
   if(error&&!added)return error
   if(error)break
  }
  notice(g,added+' × '+names[k]+' in Ausbildung.')
  return ''
 }
 const error=ready(g,b,k)||pay(g,all[k].cost)
 if(error)return error
 const duration=trainingTime(g,all[k])
 g.queue.push({id:g.next++,at:b.id,k,left:duration,duration})
 return ''
}
export const trainingTime=(g,t)=>t.seconds/(t.unit&&g.buildings.some(b=>b.kind==='wonder'&&b.hp!==0)?2:1)
export function notice(g,msg){g.event={n:(g.event?.n||0)+1,msg}}
function complete(g,b,q){
 const k=q.k,item=all[k]
 if(item.unit){
  // Choose an accessible exit on this specific building, then march to the flag.
  const gate={x:b.x,z:b.z+(radius[b.kind]||2)+3}
  const goal=b.rally||(validPoint(g,gate)?gate:{x:b.x,z:b.z-(radius[b.kind]||2)-3})
  const u={id:g.next++,kind:k,x:b.x,z:b.z,angle:0,walk:0,path:[],timer:0,job:null,task:null,speed:item.speed,origin:b.id}
  const angle=Math.atan2(goal.x-b.x,goal.z-b.z)
  for(let i=0;i<16;i++){
   const a=angle+i*Math.PI/8,r=radius[b.kind]+1.25
   const pt={x:b.x+r*Math.sin(a),z:b.z+r*Math.cos(a)}
   if(!validPoint(g,pt))continue
   const path=route(g,pt,pt)
   if(path&&distance(path.at(-1)||pt,pt)<1){u.x=pt.x;u.z=pt.z;break}
  }
  g.folk.push(u)
  if(k!=='treb')command(g,[u.id],goal)
  else if(b.rally)command(g,[u.id],goal)
 }else{
   if(k==='mount')b.cannon=true
   else if(item.local)b[k]=true
   else g.tech[k]=true
   if(item.local||['yard','mount'].includes(k)){g.finished=k;g.rev++}
   for(const o of [...g.buildings,...g.folk])if(o.hp>0&&o.maxHp){
    const amount=item.local&&o===b?(k==='stoneDeck'?450:k==='rampart'?300:400):k==='yard'&&o.kind==='keep'?350:k==='masonry'&&['wall','tower'].includes(o.kind)?o.maxHp/2:k==='horses'&&['knight','rider'].includes(o.kind)?35:0
    o.hp+=amount;o.maxHp+=amount
   }
 }
 notice(g,item.name+(item.unit?' ausgebildet.':' abgeschlossen.'))
}
export function advance(g,dt){
 step(g,dt)
 wildStep(g,dt)
 if(g.queue.length){
  const busy=new Set()
  for(const q of g.queue.slice()){
   const b=byId(g,q.at)
   if(!b||busy.has(q.at)||b.hp===0)continue
   busy.add(q.at);q.left-=dt
   if(q.left<=0){g.queue.splice(g.queue.indexOf(q),1);complete(g,b,q)}
  }
 }
 if(g.enginesChanging){
   g.enginesChanging=false
   for(const u of g.folk)if(u.setup){
    u.setup=Math.max(0,u.setup-dt)
    if(u.setup)g.enginesChanging=true
    else{u.deployed=!u.deployed;notice(g,names[u.kind]+(u.deployed?' ist einsatzbereit.':' ist fahrbereit.'))}
   }
 }
 if(!g.contest&&(g.raid||g.shots.length))defend(g,dt)
}
const validPoint=(g,p)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&(g.surface?inside(p):Math.max(Math.abs(p.x),Math.abs(p.z))<=68)
const point=p=>({x:p.x,z:p.z})
export function execute(g,c){
 if(!c||typeof c!=='object')return 'Ungültiger Befehl.'
 const {op,k,id,p,b,bend}=c,building=byId(g,id)
 const ids=Array.isArray(c.ids)?c.ids.filter(Number.isInteger):[]
 const list=g.folk.filter(o=>ids.includes(o.id)&&o.hp!==0)
 if((op==='build'&&k==='clear'||op==='timber')&&g.surface&&validPoint(g,p)){
  const tree=stand(g,p)
  if(tree&&tree.id===g.next){
   g.trees.push(tree);g.next++
   const error=op==='timber'?execute(g,{op:ids.length?'move':'gather',p:point(p),id:tree.id,ids}):start(g,plan(g,k,point(p)),ids)
   if(error)g.trees.pop()
   return error
  }
  if(op==='timber')return tree?execute(g,{op:ids.length?'move':'gather',p:point(p),id:tree.id,ids}):'Wähle einen Baum am Waldrand.'
 }
 switch(op){
 case 'build': {
  if(!Object.hasOwn(tools,k)||!validPoint(g,p)||b&&!validPoint(g,b)||bend&&!validPoint(g,bend))return 'Ungültiger Bauplatz.'
  const job=plan(g,k,point(p),b?point(b):point(p),bend?point(bend):null)
  return start(g,job,ids)
 }
 case 'cancel':cancel(g,id);return ''
 case 'queue':return enqueue(g,building,k,c.count)
 case 'refund':{
  const q=g.queue.find(o=>o.id===id)
  if(!q)return 'Auftrag ist bereits beendet.'
  g.queue.splice(g.queue.indexOf(q),1)
  return pay(g,all[q.k].cost,true)
 }
 case 'rally':
  if(!building||building.hp===0||!validPoint(g,p))return 'Kein Sammelpunkt möglich.'
  building.rally=point(p);return ''
 case 'trade':{
  if(!Object.hasOwn(goods,k)||!g.buildings.some(b=>b.kind==='stall'&&b.hp!==0))return 'Kein Markt.'
  const from=k==='food'?'wood':'food'
  const error=pay(g,{[from]:40})
  if(error)return error
  g.stock[k]+=25;return ''
 }
 case 'gather':{
   const site=lookup(g,id)
   if(!site||!['field','wood','stone'].includes(site.kind))return 'Keine Quelle.'
   const u=g.folk.filter(o=>o.kind==='worker'&&!o.task&&o.hp!==0).sort((a,b)=>Number(!!a.job)-Number(!!b.job)||distance(a,site)-distance(b,site))[0]
   return u&&command(g,[u.id],site,site)?'':'Kein freier Bauer kann das Ziel erreichen.'
 }
 case 'assign':{
   const sites=k==='food'?g.buildings.filter(b=>b.kind==='field'&&b.hp!==0):k==='wood'?g.trees.filter(t=>!t.cut):k==='stone'?g.sites:[]
   let n=0
   const assigned=new Map()
   for(const u of g.folk)if(u.job&&u.hp!==0)assigned.set(u.job,(assigned.get(u.job)||0)+1)
   for(const u of list){
    if(u.kind!=='worker'||u.task)continue
    const cost=s=>distance(s,u)+9*(assigned.get(s.id)||0)
    const site=sites.reduce((best,s)=>!best||cost(s)<cost(best)?s:best,null)
    if(site&&command(g,[u.id],site,site)){n++;assigned.set(site.id,(assigned.get(site.id)||0)+1)}
   }
   return n?'':'Kein freier Bauer oder keine erreichbare Quelle.'
 }
 case 'move':{
   if(!validPoint(g,p))return 'Außerhalb des Tals.'
   const site=id&&lookup(g,id)
   if(id&&(!site||!['field','wood','stone'].includes(site.kind)))return 'Kein Arbeitsort.'
   return command(g,ids,p,site||null,k)?'':'Kein Weg zum Ziel oder Gerät noch aufgestellt.'
 }
 case 'deploy':{
  let n=0
  for(const u of list)if(engine(u.kind)&&!u.setup&&!!u.deployed!==!!c.on){
   clearOrders(u);u.path=[];u.setup=u.kind==='treb'?3.5:1.75;u.target=null;g.enginesChanging=true;n++
  }
  return n?'':'Kein passendes Gerät bereit.'
 }
 case 'fire':return validPoint(g,p)?fire(g,list,point(p)):'Ungültiges Ziel.'
 case 'attack':case 'assault':case 'stop':case 'form':
  return battleOrder(g,op,list,id,validPoint(g,p)?point(p):null,k)
 case 'raid':return challenge(g,k)
 case 'withdraw':if(g.raid){g.raid.withdraw=true;return ''}break
 }
 return wildCommand(g,c)
}
