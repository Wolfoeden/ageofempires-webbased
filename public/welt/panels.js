import {industry,sources} from './industry.js'
import {sign} from './wappen.js'
import {queueLimit,all,hosts,completed,trainingTime,studies,troops,ready,price,missing,engine} from './rules.js'
import {names,tools} from '../tal/sim.js'
import {scenarios,reach} from './siege.js'
import {roomURL,room,recent} from './friends.js'
export const btn=(action,title,detail='',cls='',disabled=false)=>'<button data-action="'+action+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+title+(detail?'<em>'+detail+'</em>':'')+'</button>'
export const row=(...buttons)=>'<div class="row">'+buttons.join('')+'</div>'
export const desc=text=>'<p>'+text+'</p>'
const group=(key,labels,i)=>'<div class="tabs">'+labels.map((v,j)=>btn(key+'-'+j,v,'',i===j?'on':'')).join('')+'</div>'
export const buildSets=[['house','field','center','sawmill','mine','depot','mill','stall','harbor','bridge'],['wall','tower','castle','battery'],['barracks','range','stable','forge','workshop'],['church','hospital','academy','monument','wonder'],['level','raise','cut','clear']]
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
 ['rotation','saw','quarry','masonry','yard','mercy','granary','carts','cranes','surgery'],
 ['drill','mail','fletch','horses','gears','lever','sights','muster','remount']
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
 if(industry(b.kind)){
  const sites=sources(g,b)
  const ids=new Set(sites.map(o=>o.id))
  body+=desc((b.kind==='mine'?'Stein':'Holz')+' · +2 pro Lieferung. '+sites.length+' Quellen im Umkreis von 57 m · '+g.folk.filter(o=>ids.has(o.job)).length+' Bauern an diesen Quellen.')
  body+=row(btn('staff-1','1 Untätigen','','',!sites.length),btn('staff-5','Bis zu 5 Untätige','','',!sites.length))
 }
 if(b.kind==='hospital')body+=desc('Verwundete erholen sich nach drei Sekunden ohne Treffer im Umkreis von 16. Heilung pro Sekunde · '+(g.tech.surgery?12:6))
 if(b.kind==='depot')body+=desc('Nimmt Holz, Nahrung und Stein in der Nähe der Arbeitsplätze an.')
 if(b.kind==='center')body+=desc('Bildet Bauern aus und nimmt Ernte, Holz und Stein aus der Umgebung an.')
 if(b.kind==='monument')body+=desc('Bauern arbeiten und bauen im markierten Umkreis 30 % schneller.')
 if(b.kind==='wonder')body+=desc('Deine Gebäude bilden Truppen in der halben Zeit aus.')
 if(b.kind==='castle')body+=desc('Reichweite '+reach(g,b)+' · '+(b.citadel?'Zitadelle':b.rampart?'Ringmauer':'Burg'))
 if(b.kind==='keep')body+=desc(b.citadel?'Zitadelle · Drei Salven':b.rampart?'Ringmauer · Als Nächstes Zitadelle':g.tech.yard?'Hauptburg · Als Nächstes Ringmauer':'Turmburg · Erforsche Mauerwerk an der Universität, um den Vorhof auszubauen.')
 if(b.kind==='bridge')body+=desc(b.stoneDeck?'Breite Fahrbahn · 30 % schneller über den Fluss.':'Alle überqueren den Fluss hier 15 % schneller.')
 if(b.kind==='tower')body+=desc((b.cannon?'Sprenggeschosse':'Pfeile')+' · Reichweite '+reach(g,b))
 const trains=catalogue.some(([,t])=>t.unit)
 if(trains){
  const count=facilities(g,b.kind).length
  if(count>1)body+=row(btn('network-'+b.kind,'Gemeinsam ausbilden',count+' Standorte'))
 }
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
 if(drawer==='form')return row(btn('via','Über Flanke angreifen','Erst Anmarschpunkt, dann Ziel wählen'))+'<div class="stances">'+Object.entries(formations).map(([k,[title,detail]])=>btn('form-'+k,pict(k)+'<span>'+title+'<em>'+detail+'</em></span>','',formation===k?'on':'')).join('')+'</div>'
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
const labels={idle:'Untätig',all:'Alle verfügbaren',food:'Nahrung',wood:'Holz',stone:'Stein',walk:'Unterwegs',hunt:'Jagd'}
export function assignments(n){
 return '<div class="alloc">'+['food','wood','stone'].map((k,i)=>btn('assign-'+k,['Nahrung','Holz','Stein'][i],'', '',!n)).join('')+'</div>'
}
export function laborPanel(groups,key){
 const n=groups[key].length
 return '<div class="duty">'+Object.entries(labels).map(([k,v])=>btn('duty-'+k,v+' <b>'+groups[k].length+'</b>','',key===k?'on':'',!groups[k].length&&k!=='idle')).join('')+'</div>'+
  '<div class="slots"><span>'+labels[key]+' · '+n+'</span><span>Baustelle · '+groups.build.length+'</span></div>'+
  assignments(n)+row(btn('laborpick','Auswählen','','',!n),btn('laborfind','Zeigen','','',!n),btn('network-keep','Bauern ausbilden'))
}
export const family=k=>k==='center'?'keep':k
export const facilities=(g,k)=>g.buildings.filter(b=>b.hp!==0&&family(b.kind)===family(k))
export const channel=k=>['keep','center','barracks','stable','workshop','church','range'].includes(k)
const schools={keep:'Bauern',barracks:'Kasernen',range:'Schießplätze',stable:'Stallungen',church:'Kirchen',workshop:'Werkstätten'}
export function training(g){
 return '<div class="armylist">'+Object.entries(schools).map(([k,name])=>{
  const sites=facilities(g,k)
  return sites.length?btn('network-'+k,name,sites.length):btn('construct-'+(k==='keep'?'center':k),name,'Bauen')
 }).join('')+'</div>'
}
export function recruitment(g,kind,selection){
 const sites=facilities(g,kind)
 const active=sites.filter(b=>selection.has(b.id))
 const slots=new Map()
 for(const q of g.queue)slots.set(q.at,(slots.get(q.at)||0)+1)
 const room=active.reduce((a,b)=>a+queueLimit-(slots.get(b.id)||0),0)
 const cards=Object.entries(troops).filter(([,t])=>t.at===family(kind)).map(([k,t])=>{
  const need=missing(g,t),locked=!room||!!need.length
  const canPay=Math.min(room,...Object.entries(t.cost).map(([r,n])=>Math.floor(g.stock[r]/n)))
  return '<div class="drill"><strong>'+t.name+'</strong><span>'+(need.length?'Erst '+need.join(', '):price(t.cost)+' je Einheit')+'</span>'+
   '<div>'+[1,5,15,'fill'].map(n=>btn('levy-'+k+'-'+n,n==='fill'?'Max. '+canPay:'+'+n,'','',locked||!canPay)).join('')+'</div></div>'
 }).join('')
 return '<div class="slots"><span>'+active.length+' von '+sites.length+' ausgewählt</span><b>'+room+' Plätze frei</b></div>'+
  '<div class="duty">'+btn('toggleall',active.length===sites.length?'Keine':'Alle')+sites.map((b,i)=>btn('host-'+b.id,(i+1)+' · '+(slots.get(b.id)||0)+'/15','',selection.has(b.id)?'on':'')).join('')+'</div>'+
  cards+row(btn('flags','Sammelpunkt setzen','','',!active.length),btn('train','Gebäude wechseln'))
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
