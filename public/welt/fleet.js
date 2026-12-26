import {btn,row,desc} from './panels.js'
import {distance} from '../tal/world.js'
import {vessels,seats} from './marine.js'

export const shipName=o=>vessels[o.role||'fisher'].name
export const passengers=g=>g.boats.reduce((n,o)=>n+(o.aboard?.length||0),0)
const ports=g=>g.buildings.filter(b=>b.kind==='harbor'&&b.hp!==0)
const label=(g,o)=>'Hafen '+(ports(g).indexOf(o)+1)
const load=o=>o.aboard.length+' / '+seats+' an Bord'
function status(g,o){
 if(o.role==='transport')return load(o)
 if(o.role==='merchant'){
  const dest=ports(g).find(b=>b.id===o.line?.via)
  return dest?label(g,dest)+' · '+o.line.stone+' Stein':'Ohne Route'
 }
 return o.cargo?'12 Nahrung':o.fish?'Beim Fischen':'Bereit'
}
export function navalPanel(g,o){
 if(o.kind==='harbor'){
  const fleet=g.boats.filter(s=>s.home===o.id&&s.hp!==0)
  return row(...Object.entries(vessels).map(([k,s])=>btn('ship-'+k,s.name,s.wood+' Holz')))+
   desc('Platz für '+seats+' Einheiten pro Transport. Handel zwischen zwei eigenen Häfen bringt Stein.')+
   (fleet.length?'<div class="rank">'+row(...fleet.map(s=>btn('boat-'+s.id,shipName(s),status(g,s))))+'</div>':'')
 }
 if(o.kind==='fish'){
  const fisher=g.boats.some(s=>!s.role&&s.hp!==0)
  const port=ports(g).sort((a,b)=>distance(a,o)-distance(b,o))[0]
  return desc('Jeder Fang bringt 12 Nahrung.')+row(fisher?btn('fish','Boot zuweisen'):port?btn('inspect-'+port.id,'Zum Hafen'):btn('construct-harbor','Hafen bauen'))
 }
 const home=ports(g).find(b=>b.id===o.home)
 const back=home?[btn('port','Zum Hafen')]:[]
 if(o.role==='transport'){
  const waiting=o.boarding?.ids.length
  const hint=o.landing?'Unterwegs zum Landungsplatz.':waiting?waiting+' auf dem Weg zum Schiff.':
   o.aboard.length?'Wasser als Kursziel wählen oder am flachen Ufer aussteigen.':'Einheiten auswählen und zum Schiff schicken. Es wartet am Ufer.'
  return desc(load(o)+' · '+hint)+(back.length?row(...back):'')
 }
 if(o.role==='merchant'){
  const options=ports(g).filter(b=>b!==home)
  const hint=o.line?o.line.stone+' Stein je Rundfahrt.':!home?'Heimathafen verloren. Wähle einen neuen Hafen.':options.length?'Wähle den Zielhafen.':'Baue einen zweiten Hafen am selben Fluss.'
  return desc(hint)+row(...back,...options.map(b=>{
   const active=o.line?.via===b.id
   const gap=Math.round(distance(b,home||o)*2.6)
   return btn('lineport-'+b.id,label(g,b),active?'Handelsziel':gap+' m',active?'on':'',active)
  }))
 }
 return desc((o.cargo?'12 Nahrung an Bord. ':o.fish?'Beim Fischen. ':'')+'Wasser oder Fischschwarm wählen.')+row(...back,btn('autofish','Fischen'))
}
export function shipAction(a,k,focus,send){
 if(a==='ship')send({op:'ship',id:focus.id,k},vessels[k].name+' gebaut.')
 else send({op:'lineport',id:focus.id,port:+k},'Zielhafen gewählt.')
}
export function navalMap(g,focus,boat,fish,p,ids,send){
 if(boat?.role==='transport'&&ids.length){
  send({op:'board',id:boat.id,ids},'Zum Transportschiff.');return true
 }
 if(focus?.kind!=='boat'||focus.enemy||boat)return false
 if(!focus.role&&fish)send({op:'sail',id:focus.id,fish:fish.id},'Fischer unterwegs.')
 else if(g.wet(p.x,p.z))send({op:'sail',id:focus.id,p},'Kurs gesetzt.')
 else if(focus.role==='transport'&&focus.aboard.length)send({op:'land',id:focus.id,p},'Ufer angesteuert.')
 else return false
 return true
}
