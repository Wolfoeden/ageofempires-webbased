import {sign} from './wappen.js'
import {all,hosts,completed,trainingTime,studies,troops,ready,price,missing,engine} from './rules.js'
import {names,tools} from '../tal/sim.js'
import {scenarios,reach} from './siege.js'
import {roomURL,room,recent} from './friends.js'
export const btn=(action,title,detail='',cls='',disabled=false)=>'<button data-action="'+action+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+title+(detail?'<em>'+detail+'</em>':'')+'</button>'
export const row=(...buttons)=>'<div class="row">'+buttons.join('')+'</div>'
export const desc=text=>'<p>'+text+'</p>'
const group=(key,labels,i)=>'<div class="tabs">'+labels.map((v,j)=>btn(key+'-'+j,v,'',i===j?'on':'')).join('')+'</div>'
export const buildSets=[['house','field','center','harbor'],['wall','tower','castle','battery'],['barracks','range','stable','forge','workshop'],['church','academy','monument','wonder'],['level','raise','cut','clear']]
const category=['Dorf','Wehrbau','Heer','Kultur','Land']
export const section=k=>buildSets.findIndex(a=>a.includes(k))
export const buildList=(g,i)=>{
 const buttons=buildSets[i].map(k=>{
  const item=tools[k],need=item.req&&!g.tech[item.req]
  const cost=Object.entries(item.cost).map(([v,n])=>n+' '+({wood:'Holz',stone:'Stein'})[v]).join(' · ')
  const task={level:'Fläche glätten',raise:'Hügel formen',cut:'Boden senken',clear:'32 Holz gewinnen'}
  const detail=need?'Erst '+studies[item.req].name:task[k]||cost+(k==='wall'?' je Teil':'')
  return btn(need?'find-'+item.req:'place-'+k,sign(k)+'<span>'+item.name+'<em>'+detail+'</em></span>','',need?'locked':'')
 })
 return group('tab',category,i)+'<div class="catalog">'+buttons.join('')+'</div>'
}
const paths=[
 ['charter','steel','crown','powder','cannon','mount'],
 ['rotation','saw','quarry','masonry','yard','mercy'],
 ['drill','mail','fletch','horses','gears','lever','sights']
]
export const pathFor=k=>Math.max(0,paths.findIndex(l=>l.includes(k)))
export function techTree(g,i){
 let body=group('branch',['Pulver & Krone','Dorf & Burg','Heer & Geräte'],i)
 body+='<div class="research">'
 for(const k of paths[i]){
  const t=all[k],b=g.buildings.find(o=>o.hp!==0&&hosts(o,t)&&(k!=='mount'||!o.cannon)),need=missing(g,t)
  const q=g.queue.find(q=>q.k===k),done=g.tech[k]
  const label=done?'Erforscht':q?'In Arbeit':!b?'Bauen':need.length?'Ansehen':'Öffnen'
  const detail=q?names[t.at]+' · '+Math.ceil(q.left)+' s':need.length?'Fehlt noch · '+need.join(', '):names[t.at]
  body+='<div class="study '+(done?'learned':need.length?'waiting':'')+'"><div><strong>'+t.name+'</strong><span>'+detail+'</span>'+desc(t.info)+'</div>'+btn(!b?'construct-'+t.at:'inspect-'+(q?.at||b?.id),label,'','',!!done)+'</div>'
 }
 return body+'</div>'
}
export function school(g,b){
 let body='',catalogue=Object.entries(all).filter(([,t])=>hosts(b,t))
 const queue=g.queue.filter(o=>o.at===b.id)
 if(b.hp===0)return desc('Dieses Gebäude fällt bis zum Ende des Gefechts aus.')
 if(b.kind==='center')body+=desc('Bildet Bauern aus und nimmt Ernte, Holz und Stein aus der Umgebung an.')
 if(b.kind==='monument')body+=desc('Bauern arbeiten und bauen im markierten Umkreis 30 % schneller.')
 if(b.kind==='wonder')body+=desc('Deine Gebäude bilden Truppen in der halben Zeit aus.')
 if(b.kind==='castle')body+=desc('Reichweite '+reach(g,b)+' · '+(b.citadel?'Zitadelle':b.rampart?'Ringmauer':'Burg'))
 if(b.kind==='keep')body+=desc(g.tech.yard?'Der Vorhof schützt die Burg und stellt eine zweite Wache.':'Die Burg vergibt Stadtrecht und Kronrecht.')
 if(b.kind==='tower')body+=desc((b.cannon?'Sprenggeschosse':'Pfeile')+' · Reichweite '+reach(g,b))
 if(queue.length){
   body+='<div class="queue">'+queue.map((q,i)=>btn('refund-'+q.id,all[q.k].name+' ×',i?'Wartet':Math.ceil(q.left)+' s · Erstatten')).join('')+'</div>'
 }
 if(!catalogue.length)return body
 const cards=catalogue.map(([k,t])=>{
   const done=completed(g,b,k),need=missing(g,t,b),locked=ready(g,b,k)
   const status=done?'Erforscht':need.length?'Fehlt · '+need.join(', '):locked||price(t.cost)+' · '+trainingTime(g,t)+' s'
   return '<div class="study"><div><strong>'+t.name+'</strong>'+desc(t.info)+'</div>'+btn('order-'+k,done?'Fertig':t.unit?'Ausbilden':k==='mount'?'Nachrüsten':k==='yard'||t.local?'Ausbauen':'Erforschen',status,done?'done':'',!!locked)+'</div>'
 })
 body+=cards.join('')
 if(catalogue.some(([,t])=>t.unit))body+=row(btn('rally',b.rally?'Sammelpunkt versetzen':'Sammelpunkt setzen'))
 if(b.kind==='stall')body+=row(btn('trade-wood','25 Holz','40 Nahrung'),btn('trade-stone','25 Stein','40 Nahrung'),btn('trade-food','25 Nahrung','40 Holz'))
 return body
}
export function armyList(g,ids,formation){
 const list=g.folk.filter(o=>o.kind!=='worker'&&o.hp!==0)
 const chosen=list.filter(u=>ids.includes(u.id))
 let body=''
 const options=Object.keys(troops).filter(k=>list.some(o=>o.kind===k))
 if(options.length>1)body+=row(btn('select-all','Alle'),...options.map(k=>btn('select-'+k,names[k]+' · '+list.filter(u=>u.kind===k).length,'',chosen.every(u=>u.kind===k)?'on':'')))
 if(chosen.length){
  const u=chosen[0],t=troops[u.kind]
  body+=desc(chosen.length===1?t.info+' · Reichweite '+reach(g,u):'Tippe auf ein Ziel oder einen Gegner.')
  const machines=chosen.filter(o=>engine(o.kind))
  if(machines.length){
   const busy=machines.find(o=>o.setup)
   if(busy)body+=desc('Umbau · '+Math.ceil(busy.setup)+' s')
   body+=row(btn('deploy','Aufbauen','','',!machines.some(o=>!o.deployed&&!o.setup)),btn('pack','Abbauen','','',!machines.some(o=>o.deployed&&!o.setup)),btn('aim','Ziel beschießen','','primary',!machines.some(o=>(o.deployed||o.kind==='catapult')&&!o.setup)))
  }
  body+=row(...Object.entries({line:'Linie',block:'Block',wedge:'Keil'}).map(([k,v])=>btn('form-'+k,v,'',k===formation?'on':'')))
 }
 body+=row(btn('train','Ausbilden'),btn('construct-battery','Feldkatapult'),btn('sortie',g.contest?'Andere Reiche':'Feldzug'))
 return body
}
export function training(g){
 return desc('Wähle die Ausbildungsstätte. Die Truppe erscheint vor ihrem Gebäude.')+row(...['barracks','range','stable','church','workshop'].map(k=>{
  const b=g.buildings.find(o=>o.hp!==0&&o.kind===k)
  return btn(b?'inspect-'+b.id:'construct-'+k,names[k],b?'Öffnen':'Bauen')
 }))
}
export function battles(g,online){
 if(g.raid)return desc('Deine Gebäude und Truppen werden nach dem Gefecht wiederhergestellt.')+row(btn('front','Zur Front'),btn('army','Heer führen'),btn('withdraw','Rückzug'))
 return desc('Verteidige dein eigenes Reich oder greife das Lager an. Nach dem Kampf werden alle Verluste wiederhergestellt.')+Object.entries(scenarios).map(([k,v])=>'<div class="study"><div><strong>'+v.name+'</strong>'+desc(v.desc)+'</div>'+btn('raid-'+k,'Starten','+'+v.bonus+' je Rohstoff')+'</div>').join('')+row(btn('friends','Zusammen spielen'),...(!online?[btn('war','Rangliste · 1 gegen 1')]:[]))
}
export function company(shared){
 if(shared)return desc(shared.g.contest?'Jeder Gast gründet sein eigenes Reich. Wer den Link hat, kann der Welt beitreten und angreifen.':'Bis zu vier Personen teilen sich Vorräte, Forschung und Befehle.')+
 '<input aria-label="Einladungslink" id="invite" readonly value="'+roomURL(room)+'">'+row(btn('copy','Link kopieren','','primary'),btn('leave','Zum eigenen Dorf'))+
 (shared.g.contest?row(btn('sortie','Reiche auf der Karte')):'')
 return '<div class="study"><div><strong>Gemeinsames Reich</strong>'+desc('Zu zweit, zu dritt oder zu viert dasselbe Dorf führen.')+'</div>'+btn('create','Gründen')+'</div>'+
 '<div class="study"><div><strong>Freie Welt</strong>'+desc('Bis zu vier eigene Reiche. Frei siedeln und kämpfen.')+'</div>'+btn('create-versus','Öffnen','','primary')+'</div>'+
 desc('Du erhältst einen Einladungslink. Dein eigenes Dorf bleibt erhalten.')+(recent()?row(btn('resume','Letzte Partie öffnen')):'')
}
