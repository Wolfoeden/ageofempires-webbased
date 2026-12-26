import {index} from './sectors.js'
// One persistent valley. A seat owns only its economy, queue and orders.
// No fixed capital zone, territory ownership, match timer or victory tile.
import {camps} from './wege.js'
import {distance} from '../tal/world.js'
import {fight,protect,struck} from './siege.js'
import {advance,execute,clean,troops} from './rules.js'
export function position(g,others,roll=Math.random()){
 const free=camps.filter(p=>others.every(s=>[...s.buildings,...s.folk,...s.jobs.map(j=>j.a)].every(o=>distance(p,o)>38)))
 if(!free.length)return null
 const p=free[Math.floor(roll*free.length)],side=others.length,base=side*10000000
 g.contest={side}
 g.time=others[0]?.time||0
 g.stock={food:360,wood:490,stone:300}
 g.next+=base
 for(const o of [...g.buildings,...g.folk,...g.sites]){
  o.id+=base;o.x+=p.x;o.z+=p.z
  if(o.job)o.job+=base
 }
 g.trees=g.trees.slice(0,7).map((t,i)=>({kind:'wood',id:t.id+base,x:p.x+15+i*1.65,z:p.z+9+Math.sin(i)*2,h:5+i%3,orchard:true}))
 protect(g)
 const rev=(others[0]?.rev||0)+1
 for(const o of [...others,g])o.rev=rev
 return g
}
const kinds=['buildings','folk','jobs','boats','shots','trees','sites']
function refresh(g){
 const r=g.rival,others=g.realms.filter(o=>o!==g)
 for(const key of kinds)r[key]=others.length===1?others[0][key]:others.flatMap(o=>o[key])
 r.rev=g.rev
}
export function face(world){
 const a=world[0]
 for(const g of world){
  if(g!==a){
   for(const k of ['surface','blocked','water','wet','edits'])g[k]=a[k]
  }
  Object.defineProperties(g,{
   realms:{value:world,configurable:true},
   rival:{value:{owner:o=>world[Math.floor(o.id/10000000)]},configurable:true}
  })
  refresh(g)
  if(g!==a){g.wild=a.wild;g.fish=a.fish}
  clean(g)
 }
}
export function contestOrder(g,c){
 if(['raid','withdraw'].includes(c.op))return 'In der freien Welt führst du dein Heer direkt auf der Karte.'
 return execute(g,c)
}
function impacts(g,world,targets){
 g.shots=g.shots.filter(s=>{
  if(g.time-s.start<s.seconds)return true
  for(const other of world)if(other!==g){
   if(!targets.has(other))targets.set(other,index(other.folk.concat(other.buildings,other.boats)))
   const grid=targets.get(other)
   const damageAt=(o,d)=>{
    let damage=s.damage*(o.id===s.id?1:1-.55*Math.sqrt(d)/s.splash)
    if(troops[o.kind]&&other.tech.mail)damage*=.75
    if(o.kind==='knight'&&!s.pierce)damage*=.82
    o.hp=Math.max(0,o.hp-damage);struck(other,o,s.from)
   }
   const direct=grid.ids.get(s.id)
   if(direct?.hp)damageAt(direct,0)
   if(s.splash)grid.around({x:s.tx,z:s.tz},s.splash,(o,d)=>{
    if(o!==direct)damageAt(o,d)
   })
  }
  return false
 })
}
function casualties(g){
 g.folk=g.folk.filter(u=>u.hp!==0)
 g.boats=g.boats.filter(o=>o.hp!==0)
 for(const b of g.buildings)if(b.hp===0&&!b.ruin){
  b.ruin=true
  g.queue=g.queue.filter(q=>q.at!==b.id)
  g.finished='breach';g.rev++
 }
}
export function contestStep(world,dt){
 const a=world[0],rev=a.rev
 for(const g of world){advance(g,dt);protect(g)}
 const targets=new Map()
 for(const g of world)if(g.shots.length)impacts(g,world,targets)
 a.interval=(a.interval||0)+dt
 if(a.interval>=.09999){
  a.turn=((a.turn||0)+1)%world.length
  for(let i=0;i<world.length;i++){
   const g=world[(i+a.turn)%world.length]
   refresh(g)
   fight(g,{pvp:true,foes:[...g.rival.folk,...g.rival.buildings,...g.rival.boats].filter(o=>o.hp>0)},a.interval)
  }
  a.interval=0
 }
 for(const g of world)casualties(g)
 const next=Math.max(...world.map(g=>g.rev))
 if(next!==rev)for(const g of world){
  g.rev=next;refresh(g)
  for(const u of g.folk)if(u.path.length)u.rev=-1
 }
}
export function perspective(g){
 refresh(g)
 const r=g.rival,enemy=o=>({...o,enemy:true,side:r.owner(o).contest.side,path:o.path?.length?[1]:[],target:null,via:undefined,assault:undefined,guardAt:undefined,pursuit:undefined,contact:undefined,assailant:undefined,refuse:undefined})
 return {...g,rival:{buildings:r.buildings.map(b=>({...enemy(b),yard:!!r.owner(b).tech.yard})),sites:r.sites,folk:r.folk.map(enemy),boats:r.boats.map(o=>({...enemy(o),aboard:undefined,boarding:undefined,landing:undefined,line:undefined})),
   jobs:r.jobs.map(({kind,parts,total,done,id})=>({kind,parts,total,done,id})),trees:r.trees,shots:r.shots}}
}
