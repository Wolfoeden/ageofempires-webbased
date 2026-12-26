import {sign} from './wappen.js'
import {queueLimit,all,hosts,completed,trainingTime,studies,troops,ready,price,missing,engine} from './rules.js'
import {names,tools} from '../tal/sim.js'
import {scenarios,reach} from './siege.js'
import {roomURL,room,recent} from './friends.js'
export const btn=(action,title,detail='',cls='',disabled=false)=>'<button data-action="'+action+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+title+(detail?'<em>'+detail+'</em>':'')+'</button>'
export const row=(...buttons)=>'<div class="row">'+buttons.join('')+'</div>'
export const desc=text=>'<p>'+text+'</p>'
const group=(key,labels,i)=>'<div class="tabs">'+labels.map((v,j)=>btn(key+'-'+j,v,'',i===j?'on':'')).join('')+'</div>'
export const buildSets=[['house','field','center','harbor','bridge'],['wall','tower','castle','battery'],['barracks','range','stable','forge','workshop'],['church','academy','monument','wonder'],['level','raise','cut','clear']]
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
 if(b.kind==='keep')body+=desc(b.citadel?'Zitadelle · Drei Salven':b.rampart?'Ringmauer · Als Nächstes Zitadelle':g.tech.yard?'Hauptburg · Als Nächstes Ringmauer':'Turmburg · Erforsche Mauerwerk an der Universität, um den Vorhof auszubauen.')
 if(b.kind==='bridge')body+=desc(b.stoneDeck?'Breite Fahrbahn · 30 % schneller über den Fluss.':'Alle überqueren den Fluss hier 15 % schneller.')
 if(b.kind==='tower')body+=desc((b.cannon?'Sprenggeschosse':'Pfeile')+' · Reichweite '+reach(g,b))
 const trains=catalogue.some(([,t])=>t.unit)
 if(trains)body+='<div class="slots"><span>Warteschlange</span><b>'+queue.length+' / '+queueLimit+'</b></div>'
 if(queue.length){
   body+='<div class="queue">'+queue.map((q,i)=>btn('refund-'+q.id,all[q.k].name+' ×',i?'Wartet':Math.ceil(q.left)+' s · Erstatten')).join('')+'</div>'
 }
 if(!catalogue.length)return body
 const cards=catalogue.map(([k,t])=>{
   const done=completed(g,b,k),need=missing(g,t,b),locked=ready(g,b,k)
   const status=done?'Erforscht':need.length?'Fehlt · '+need.join(', '):locked||price(t.cost)+' · '+trainingTime(g,t)+' s'
   return '<div class="study"><div><strong>'+t.name+'</strong>'+desc(t.info)+'</div>'+'<div class="buy">'+btn('order-'+k,done?'Fertig':t.unit?'Ausbilden':k==='mount'?'Nachrüsten':k==='yard'||t.local?'Ausbauen':'Erforschen',status,done?'done':'',!!locked)+(t.unit?btn('batch-'+k,'+5','','five',!!locked):'')+'</div></div>'
 })
 body+=cards.join('')
 if(trains)body+=row(btn('rally',b.rally?'Sammelpunkt versetzen':'Sammelpunkt setzen'))
 if(b.kind==='stall')body+=row(btn('trade-wood','25 Holz','40 Nahrung'),btn('trade-stone','25 Stein','40 Nahrung'),btn('trade-food','25 Nahrung','40 Holz'))
 return body
}
export function armyList(g,list,world,groups){
 const options=Object.keys(troops).filter(k=>list.some(o=>o.kind===k))
 let body=group('scope',['Im Bild','Ganzes Reich'],world?1:0)
 body+=list.length?'<div class="armylist">'+btn('select-all',world?'Alle im Reich':'Alle im Bild',String(list.length),'primary')+
  options.map(k=>btn('select-'+k,names[k],String(list.filter(u=>u.kind===k).length))).join('')+'</div>':
  desc(world?'Noch keine Truppen ausgebildet.':'Hier sind keine Truppen zu sehen.')
 if(groups.some(n=>n))body+=row(...groups.flatMap((n,i)=>n?[btn('recall-'+(i+1),'Trupp '+(i+1),n+' Einheiten')]:[]))
 body+=row(btn('train','Ausbilden'),btn('construct-battery','Feldkatapult'),btn('sortie',g.contest?'Andere Reiche':'Feldzug'))
 return body
}

const formations={
 line:['Linie','Breite Front, viele Kämpfer nebeneinander.',[[4,13],[10,13],[16,13],[22,13],[28,13]]],
 block:['Block','Kompakte Reihen für schmale Wege.',[[9,7],[16,7],[23,7],[9,14],[16,14],[23,14],[9,21],[16,21],[23,21]]],
 wedge:['Keil','Spitze voraus, die Flanken folgen versetzt.',[[16,5],[10,12],[22,12],[4,19],[28,19]]]
}
const icons={
 attack:'<path d="M5 22 23 4l4-1-1 5L8 25M5 14l10 10M6 4l5 2 4 5m5 5 7 7m-1-9-9 10"/>',
 stop:'<path d="M8 5h16v16H8z" fill="currentColor" stroke="none"/>',
 locate:'<circle cx="16" cy="13" r="8"/><path d="M16 1v6m0 12v6M4 13h6m12 0h6"/>',
 cancel:'<path d="M8 5l16 16M24 5 8 21"/>'
}
function pict(k){
 const content=formations[k]?formations[k][2].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.35" fill="currentColor" stroke="none"/>').join(''):icons[k]
 return '<svg viewBox="0 0 32 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">'+content+'</svg>'
}
export function commandBar(units,form,mode,drawer){
 const worker=units.every(o=>o.kind==='worker'),engines=units.some(o=>engine(o.kind))
 const action=(a,icon,title,on=false)=>btn(a,icon+'<span>'+title+'</span>','',on?'on':'')
 const count=action('drawer-group','<b>'+units.length+'</b>',worker?'Bauern':'Trupp',drawer==='group')
 const close='<button data-action="clear" aria-label="Auswahl aufheben">'+pict('cancel')+'</button>'
 return count+(worker?
  action('build',sign('build'),'Bauen')+action('drawer-work',sign('work'),'Arbeit',drawer==='work')+action('locate',pict('locate'),'Zeigen'):
  action('attackmode',pict('attack'),'Angriff',mode==='assault')+
  action('halt',pict('stop'),'Halt')+action('drawer-form',pict(form),formations[form][0],drawer==='form')+
  (engines?action('drawer-gear',sign('battery'),'Gerät',drawer==='gear'||mode==='aim'):''))+close
}
export function orderDrawer(g,units,formation,drawer,groups){
 if(drawer==='form')return '<div class="stances">'+Object.entries(formations).map(([k,[title,detail]])=>btn('form-'+k,pict(k)+'<span>'+title+'<em>'+detail+'</em></span>','',formation===k?'on':'')).join('')+'</div>'
 if(drawer==='group'){
  const kinds=[...new Set(units.map(o=>o.kind))]
  return row(...kinds.map(k=>btn('filter-'+k,names[k]+' · '+units.filter(o=>o.kind===k).length)),btn('locate','Zeigen'))+
   desc('Auswahl als Trupp speichern')+row(...groups.slice(0,4).map((n,i)=>btn('savegroup-'+(i+1),String(i+1),n?'Ersetzen':'Frei')))+
   (g.rival?row(...g.rival.buildings.filter(b=>b.kind==='keep').map(b=>btn('watch-'+b.id,'Reich '+(b.side+1),'Ansehen'))):'')
 }
 if(drawer==='gear'){
  const machines=units.filter(o=>engine(o.kind)),busy=machines.find(o=>o.setup)
  return desc(busy?'Umbau läuft · '+Math.ceil(busy.setup)+' s':'Aufgestellt schießen Katapulte weiter. Triböke brauchen einen festen Stand.')+
   row(btn('deploy','Aufstellen','Zum Feuern','',!machines.some(o=>!o.deployed&&!o.setup)),btn('pack','Einpacken','Zum Bewegen','',!machines.some(o=>o.deployed&&!o.setup)),btn('aim','Beschießen','Ziel wählen','primary',!machines.some(o=>(o.deployed||o.kind==='catapult')&&!o.setup)))
 }
 return ''
}
export function training(g){
 return desc('Wähle die Ausbildungsstätte. Die Truppe erscheint vor ihrem Gebäude.')+row(...['barracks','range','stable','church','workshop'].map(k=>{
  const all=g.buildings.filter(o=>o.hp!==0&&o.kind===k)
  return all.length?all.map((b,i)=>btn('inspect-'+b.id,names[k]+(all.length>1?' '+(i+1):''),g.queue.filter(q=>q.at===b.id).length+' / '+queueLimit)).join(''):btn('construct-'+k,names[k],'Bauen')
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
