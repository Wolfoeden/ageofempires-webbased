import {index,localIndex} from './sectors.js'
import {troops,engine,notice} from './rules.js'
import {distance,radius} from '../tal/world.js'
import {route} from '../tal/sim.js'
import {ranks,clearOrders} from './ranks.js'

export const scenarios={
 raid:{name:'Wolfsbanner',desc:'Halte den Nordpass gegen sechs Plünderer.',bonus:30},
 storm:{name:'Eiserne Schar',desc:'Zwei Wellen mit Reitern und Katapulten.',bonus:70},
 siege:{name:'Roter Bergfried',desc:'Zerstöre das Lager im Norden. Es schickt Verstärkung.',bonus:100}
}
const stronghold=b=>b.kind==='keep'||b.kind==='castle'
export const fort=b=>stronghold(b)||b.kind==='tower'||b.kind==='wall'
export const arrowCount=(b,g)=>1+Number(b.kind==='keep'&&!!g.tech.yard)+Number(!!b.rampart)
export function highGround(g,u){
 return !!g.surface&&g.surface(u.x,u.z)*2.6>179
}
const horse=u=>['rider','knight'].includes(u.kind)
const hp=(o,n)=>{o.maxHp=n;o.hp=n;o.cool=0}
export function protect(g){
 for(const b of g.buildings)if(fort(b)&&b.hp==null){
  const total=stronghold(b)?
    (b.kind==='castle'?650:g.tech.yard?920:570)+(b.rampart?300:0)+(b.citadel?400:0):
    (b.kind==='tower'?220:130)*(g.tech.masonry?1.5:1)
  hp(b,total)
 }
 for(const u of g.folk)if((g.contest||u.kind!=='worker')&&u.hp==null)hp(u,troops[u.kind].hp+(horse(u)&&g.tech.horses?35:0))
 if(g.contest){
  for(const b of g.buildings)if(b.hp==null)hp(b,b.kind==='bridge'?(b.stoneDeck?750:300):durability[b.kind]||220)
  for(const boat of g.boats||[])if(boat.hp==null)hp(boat,100)
 }
}
const durability={field:85,well:110,stall:135,house:165,mill:235,center:415,monument:310,harbor:285,wonder:890}
function wave(g,types,offset=0){
 types.forEach((kind,i)=>{
  const u={kind,id:g.next++,x:-10+offset+(i-(types.length-1)/2)*3.1,z:-47-(i%2)*2,enemy:true,path:[],walk:0,angle:0,timer:0}
  hp(u,troops[kind].hp*.88);g.raid.foes.push(u)
 })
}
export function challenge(g,k){
 if(g.raid||!Object.hasOwn(scenarios,k))return 'Es läuft bereits ein Gefecht.'
 g.raid={kind:k,foes:[],wave:1,elapsed:0,next:24}
 protect(g)
 if(k==='siege'){
  const camp={id:g.next++,kind:'camp',x:-10,z:-55,enemy:true,angle:0}
  hp(camp,620);g.raid.foes.push(camp)
  wave(g,['guard','archer','pike','archer'])
 }else if(k==='storm')wave(g,['rider','rider','guard','pike','archer','catapult','guard','rider'])
 else wave(g,['pike','guard','archer','guard','pike','guard'])
 notice(g,scenarios[k].name+' im Norden!')
 return ''
}
function end(g,won){
 const raid=g.raid
 if(g.buildings.some(o=>o.hp===0)){g.finished='breach';g.rev++}
 if(won){
  const n=scenarios[raid.kind].bonus
  g.victories++;g.stock.food+=n;g.stock.stone+=n;g.stock.wood+=n
  notice(g,'Sieg! Je '+n+' Nahrung, Holz und Stein erbeutet.')
 }else notice(g,'Rückzug. Burg und Heer sind wiederhergestellt.')
 for(const u of [...g.folk,...g.buildings]){
  if(u.kind==='bridge'){u.hp=u.maxHp;continue}
  if(u.auto||u.hp===0)u.path=[]
  clearOrders(u)
  delete u.hp;delete u.maxHp;delete u.target;delete u.auto;delete u.thrust;delete u.cool;delete u.aim
 }
 g.raid=null;g.shots=[]
}
function launch(g,u,o,damage,kind,splash=0){
 const d=distance(u,o),seconds=kind==='arrow'?Math.max(.15,d/34):Math.max(.36,d/18)
 const height=stronghold(u)?(u.citadel?11:8):u.kind==='tower'||u.kind==='camp'?6:u.kind==='treb'?4:1.55
 g.shots.push({from:u.id,x:u.x,z:u.z,y:height,tx:o.x,tz:o.z,kind,splash,damage,pierce:u.kind==='bow',id:o.id,enemy:!!u.enemy,start:g.time,seconds})
 u.fired=g.time
}
// Incoming fire identifies the actual attacker, including siege engines
// outside the normal sight radius. A small escort can protect civilians.
export function struck(g,u,from){
 u.flash=g.time
 if(from==null||u.enemy)return
 if(combatant(u)){
  u.assailant=from;u.respondBy=g.time+7
  // Fighters already engaged at the front handle their own opponent.
  if(u.pursuit!=null||u.target!=null)return
 }
 localIndex(g).around(u,9,v=>{
  if(!combatant(v)||v.respondBy>g.time||v.pursuit!=null||v.target!=null)return
  v.assailant=from;v.respondBy=g.time+7
 })
}
function hit(g,u,damage,from){
 if(!u||!u.hp)return
 if(!u.enemy&&troops[u.kind]&&g.tech.mail)damage*=.75
 if(u.kind==='knight')damage*=.82
 u.hp=Math.max(0,u.hp-damage)
 if(!u.hp&&(fort(u)||u.kind==='bridge')){g.finished='breach';g.rev++}
 struck(g,u,from)
}
export function reach(g,u){
 if(troops[u.kind]?.reach<=4)return troops[u.kind].reach
 const hill=highGround(g,u)?3:0
 if(stronghold(u))return 17+(u.citadel?5:0)+hill
 if(u.kind==='tower')return (u.cannon?24:g.tech.fletch?20:16)+hill
 if(u.kind==='camp')return 18
 if(u.kind==='catapult'&&u.deployed)return 27+hill
 const base=troops[u.kind]?.reach||0
 return base+(!u.enemy&&['archer','bow'].includes(u.kind)&&g.tech.fletch?4:0)+(engine(u.kind)||['archer','bow'].includes(u.kind)?hill:0)
}
function shoot(g,u,o){
 const spec=troops[u.kind]
 let damage=spec.damage*(g.tech.sights&&!u.enemy?1.35:1)*(u.kind==='catapult'&&u.deployed?1.55:1)
 if(u.enemy)damage*=.7
 launch(g,u,o,damage,'rock',u.kind==='treb'?5:3.7)
 u.angle=Math.atan2(o.x-u.x,o.z-u.z)
 u.cool=g.time+spec.delay
}
export function fire(g,list,p){
 let fired=0,error='Kein schussbereites Gerät.'
 for(const u of list.filter(o=>engine(o.kind))){
   if(u.setup||u.kind==='treb'&&!u.deployed){error='Den Tribok zuerst aufbauen.';continue}
   if(u.cool>g.time){error='Das Gerät lädt nach.';continue}
   if(distance(u,p)>reach(g,u)){error='Ziel außerhalb der goldenen Reichweite.';continue}
   clearOrders(u);u.path=[];shoot(g,u,p);fired++
 }
 return fired?'':error
}
const combatant=u=>troops[u.kind]?.damage>0
const civilian=u=>u.kind==='worker'||u.kind==='monk'
const wounded=u=>u.hp<u.maxHp
const acquire=(grid,u,r,skip)=>grid.closest(u,r,combatant,skip)||grid.closest(u,r,civilian,skip)
const xy=o=>({x:o.x,z:o.z})
const extent=o=>o.kind==='camp'?2.8:radius[o.kind]||0
const ready=u=>!u.setup&&(u.kind!=='treb'||u.deployed)
const armed=u=>combatant(u)&&ready(u)

// All four commands operate strictly on the validated owned list supplied
// by execute(). Never grow a selection by type, distance or home building.
export function battleOrder(g,op,list,id,p,k,via){
 const army=list.filter(u=>u.kind!=='worker'&&!u.task&&!u.setup&&u.hp!==0)
 if(!army.length)return 'Wähle einsatzbereite Truppen.'
 if(op==='stop'){
  for(const u of army){clearOrders(u);u.path=[];u.hunt=null;u.hold=true}
  return ''
 }
 if(op==='attack'){
  const r=g.rival
  const foes=g.raid?.foes||(g.contest&&r?[...r.buildings,...r.folk,...(r.boats||[])]:[])
  const focus=foes.find(o=>o.id===id&&o.hp!==0)
  if(!focus)return 'Kein Angriffsziel.'
  const fighters=army.filter(armed)
  if(!fighters.length)return army.some(u=>u.kind==='treb')?'Baue den Tribok zuerst auf.':'Wähle Kämpfer für den Angriff.'
  // Multiple soldiers engage the same nearby hostile squad. Never redirect
  // a direct order onto a civilian, a building or a different kingdom.
  const options=fighters.length>1&&combatant(focus)?
   foes.filter(v=>v.hp!==0&&combatant(v)&&Math.floor(v.id/1e7)===Math.floor(id/1e7)&&distance(v,focus)<=7):[focus]
  const load=new Map()
  let cursor=0
  for(const u of fighters){
   let target=focus
   if(load.size&&options.length>1){
    let best=Infinity
    // Bound the work even when thousands of troops share the same tile.
    for(let i=0;i<Math.min(24,options.length);i++){
     const v=options[(cursor+i)%options.length]
     const d=distance(u,v)
     if(u.deployed&&d>reach(g,u))continue
     const score=d+(load.get(v.id)||0)*4+(v===focus?0:1.75)
     if(score<best){best=score;target=v}
    }
   }
   cursor=(cursor+17)%options.length
   const slot=load.get(target.id)||0
   load.set(target.id,slot+1)
   clearOrders(u);u.path=[];u.hunt=null;u.target=target.id;u.auto=true
   if(slot)u.flank=(slot%2?1:-1)*Math.ceil(slot/2)
  }
  return ''
 }
 if(op==='assault'&&!p)return 'Wähle ein Ziel im Tal.'
 const mobile=army.filter(u=>!u.deployed)
 if(!mobile.length)return 'Packe die Geschütze zuerst ein.'
 let group=mobile,angle=null
 if(op==='form'){
  const anchor=p||mobile[0]
  group=mobile.filter(u=>distance(u,anchor)<=80)
  if(group.length<2)return 'Wähle mindestens zwei Truppen am selben Ort.'
  let x=0,z=0,s=0,c=0
  for(const u of group){x+=u.x;z+=u.z;s+=Math.sin(u.angle||0);c+=Math.cos(u.angle||0)}
  p={x:x/group.length,z:z/group.length};angle=Math.atan2(s,c)
 }
 const stage=via?ranks(group,via,k):null
 const facing=via?Math.atan2(p.x-via.x,p.z-via.z):angle
 const slots=ranks(group,p,k,facing,!!via)
 let sent=0
 for(let i=0;i<group.length;i++){
  const u=group[i],first=stage&&route(g,u,stage[i])
  if(stage&&!first)continue
  const path=route(g,first?.at(-1)||u,slots[i])
  if(!path)continue
  clearOrders(u);u.path=first?first.concat(path):path;u.rev=g.rev;u.hunt=null
  if(first?.length)u.via=xy(first.at(-1))
  if(op==='assault'&&armed(u))u.assault=xy(path.at(-1)||slots[i])
  sent++
 }
 return sent?'':'Kein Weg zum Ziel.'
}

// A move order always takes precedence so retreating soldiers can escape.
// A guard returns to its post. An assault resumes its original slot after
// combat. The pursuit radius is tied to first contact, not to a fleeing foe.
function engage(g,u,byId,units,range){
 if(u.via){
  if(distance(u,u.via)>.1&&u.path.length&&!u.assailant)return null
  delete u.via
 }
 if(u.target!=null){
  const commanded=byId.get(u.target)
  if(commanded?.hp>0)return commanded
  clearOrders(u);u.path=[]
 }
 if(u.path.length&&!u.auto&&!u.assault)return null
 if(u.assault&&!u.auto&&!u.path.length)delete u.assault
 const post=u.guardAt||u
 const radius=u.hold||u.deployed?range:Math.max(range,u.assault?15:10)
 const skip=u.refuse?.until>g.time&&u.refuse.rev===g.rev?u.refuse.id:null
 const offender=u.respondBy>=g.time&&byId.get(u.assailant)
 const threat=offender?.hp>0&&offender.id!==skip&&distance(post,offender)<=48&&
  (!(u.hold||u.deployed)||distance(u,offender)<=range+extent(offender))
 let foe=threat?offender:byId.get(u.pursuit)
 if(!threat&&(!foe?.hp||foe.id===skip||distance(post,foe)>radius+2||((u.hold||u.deployed)&&distance(u,foe)>range))){
  // Stagger idle patrols in large armies. Incoming damage bypasses the stagger.
  if(!u.guardAt&&!threat&&g.folk.length>500&&(Math.round(g.time*10)+u.id)%4)return null
  foe=acquire(units,post,radius,skip)
  if(!foe&&u.assault)foe=units.closest(post,radius,fort,skip)
 }
 if(foe){
  if(!u.guardAt)u.guardAt=xy(u)
  return foe
 }
 if(u.guardAt){
  const resume=u.assault||u.guardAt
  u.path=distance(u,resume)>.6?route(g,u,resume)||[]:[]
  u.rev=g.rev;u.auto=false
  delete u.guardAt;delete u.pursuit;delete u.contact;delete u.repath
 }
 return null
}
function chase(g,u,o,size){
 if(u.deployed||u.hold)return
 // Re-routing every tick to a stationary castle is very expensive on
 // long orders. Only refresh on a real change, a lost path or a new foe.
 if(u.pursuit===o.id&&(u.repath>g.time||u.path.length&&u.contact&&distance(o,u.contact)<1.1))return
 const path=approach(g,u,o,size)
 u.rev=g.rev;u.auto=true;u.pursuit=o.id;u.contact=xy(o)
 u.path=path||[]
 if(!u.target&&path){
  // Do not turn a short defensive reaction into a detour across the map.
  let d=0,last=u
  for(const p of path){d+=distance(p,last);last=p}
  if(d>Math.max(28,distance(u,o)*2.1))u.path=[]
 }
 if(!u.path.length){
  // The target may be behind a wall or on the other side of a river.
  // Resume the player's route instead of retrying every simulation tick.
  if(u.target){
   clearOrders(u);notice(g,'Kein Weg zum Angriffsziel.')
  }
  u.refuse={id:o.id,until:g.time+6,rev:g.rev}
  return
 }
 u.repath=g.time+(distance(u,o)>40?2:.4)
}

function nearest(u,list,max=Infinity,skip=null){
 let target,limit=max*max
 for(const o of list)if(o.hp>0&&o.id!==skip){
   const d=(u.x-o.x)**2+(u.z-o.z)**2
   if(d<=limit){target=o;limit=d}
 }
 return target
}
// Approach a structure from the attacker's side. Never route a melee unit to
// the centre of an occupied building. Adjacent walls can be attacked directly.
function approach(g,u,o,size){
 const range=reach(g,u)
 if(!size&&!u.flank&&range<=4)return route(g,u,o)
 const a=Math.atan2(u.x-o.x,u.z-o.z),r=size+(range>4?range-1:1)
 // Spread a direct charge along the exposed face. Archers seek a firing
 // position on land, including when their target is a ship in deep water.
 const turn=Math.max(-1.25,Math.min(1.25,(u.flank||0)*1.6/r))
 for(const shift of [turn,.62,-.62,1.56,-1.56,Math.PI]){
  const path=route(g,u,{x:o.x+r*Math.sin(a+shift),z:o.z+r*Math.cos(a+shift)})
  if(path?.length&&distance(path.at(-1),o)<=size+range)return path
  if(!path&&distance(u,o)>90)break
 }
 return null
}
export function fight(g,r,dt){
 protect(g)
 const keep=g.buildings.find(o=>o.kind==='keep')
 const solids=g.buildings.filter(o=>fort(o)&&o.hp>0)
 const friends=g.folk.filter(o=>o.hp>0)
 const units=index(r.foes),byId=units.ids
 for(const b of solids){
  if(b.kind==='wall'||b.cool>g.time)continue
  const o=acquire(units,b,reach(g,b))||units.closest(b,reach(g,b),()=>true)
  if(!o)continue
  b.aim=Math.atan2(o.x-b.x,o.z-b.z)
  if(b.cannon)launch(g,b,o,78,'shell',4.3)
  else{
   for(let i=0;i<arrowCount(b,g);i++)launch(g,b,o,16,'arrow')
  }
  b.cool=g.time+(b.cannon?2.45:1.4)
 }
 for(const u of friends){
  const spec=troops[u.kind]
  if(!u.hp)continue
  u.thrust=false;u.striking=null
  if(u.kind==='worker'||u.setup||u.kind==='treb'&&!u.deployed)continue
  if(u.kind==='monk'){
   if(u.cool>g.time)continue
   const v=localIndex(g).closest(u,12,wounded)
   if(v&&!(u.cool>g.time)){
    v.hp=Math.min(v.maxHp,v.hp+(g.tech.mercy?34:17))
    v.healed=g.time;u.cool=g.time+1;u.angle=Math.atan2(v.x-u.x,v.z-u.z)
   }
   continue
  }
  const range=reach(g,u),o=engage(g,u,byId,units,range)
  if(!o)continue
  const size=extent(o)
  if(distance(u,o)>range+size){
   chase(g,u,o,size)
   continue
  }
  u.path=[];u.auto=true;u.pursuit=o.id
  u.thrust=true;u.striking=o.id;u.angle=Math.atan2(o.x-u.x,o.z-u.z)
  if(u.cool>g.time)continue
  u.fired=g.time
  if(engine(u.kind)){shoot(g,u,o);continue}
  const ranged=spec.reach>4
  let damage=spec.damage+(!ranged&&g.tech.steel?5:0)
  if(u.kind==='pike'&&horse(o))damage*=3
  if(horse(u)&&o.kind==='archer')damage*=2
  if(ranged)launch(g,u,o,damage,'arrow')
  else hit(r.pvp?(g.rival.owner?.(o)||g.rival):g,o,damage,u.id)
  u.cool=g.time+spec.delay*(g.tech.drill&&['guard','pike'].includes(u.kind)?.8:1)
 }
 if(r.pvp)return
 for(const u of r.foes){
  if(u.hp<=0)continue
  const camp=u.kind==='camp',spec=troops[u.kind]
  const target=nearest(u,friends,camp?18:12)||(!camp&&keep)
  if(!target)continue
  let o=target
  // Intercept the march at the first fortification on this line of approach.
  const dx=target.x-u.x,dz=target.z-u.z,d=Math.hypot(dx,dz)||.01
  let best=d
  if(!camp)for(const b of solids){
    const x=b.x-u.x,z=b.z-u.z,q=(x*dx+z*dz)/d
    if(q>0&&q<best&&Math.abs(x*dz-z*dx)/d<radius[b.kind]+.57){o=b;best=q}
  }
  const range=reach(g,u),gap=distance(u,o)-(radius[o.kind]||0)
  u.angle=Math.atan2(o.x-u.x,o.z-u.z)
  u.thrust=gap<=range;u.striking=u.thrust?o.id:null
  if(camp){
   if(g.time>=u.cool){launch(g,u,o,13,'arrow');u.cool=g.time+1.6}
   continue
  }
  if(gap>range){
   const length=Math.min(gap-range+.01,spec.speed*.64*dt)
   u.x+=length*Math.sin(u.angle);u.z+=length*Math.cos(u.angle)
   u.walk+=length*3.1;u.path=[1];continue
  }
  u.path=[]
  if(g.time<u.cool)continue
  u.fired=g.time
  if(engine(u.kind))shoot(g,u,o)
  else if(range>4)launch(g,u,o,spec.damage*.8,'arrow')
  else hit(g,o,spec.damage*.78,u.id)
  u.cool=g.time+spec.delay
 }
}
export function defend(g,dt){
 const r=g.raid
 if(g.shots.length){
  g.shots=g.shots.filter(s=>{
   if(g.time-s.start<s.seconds)return true
   if(!r)return false
   const list=s.enemy?[...g.folk,...g.buildings]:r.foes
   for(const o of list){
    if(o.hp<=0||!o.hp)continue
    const d=Math.hypot(o.x-s.tx,o.z-s.tz)
    if(o.id===s.id||s.splash&&d<s.splash)hit(g,o,s.damage*(s.pierce&&o.kind==='knight'?1/.82:1)*(o.id===s.id?1:1-.55*d/s.splash),s.from)
   }
   return false
  })
 }
 if(!r)return
 r.elapsed+=dt;r.debt=(r.debt||0)+dt
 if(r.debt<.09999)return
 const delta=r.debt;r.debt=0
 fight(g,r,delta)
 r.foes=r.foes.filter(o=>o.hp>0)
 if(r.withdraw||g.buildings.find(b=>b.kind==='keep').hp<=0||r.elapsed>300){end(g,false);return}
 if(r.kind==='siege'&&!r.foes.some(o=>o.kind==='camp')){end(g,true);return}
 if(r.elapsed>r.next&&(r.kind==='storm'&&r.wave===1||r.kind==='siege'&&r.foes.length<18)){
   r.wave++;r.next=r.elapsed+28
   wave(g,r.kind==='storm'?['knight','pike','catapult','archer','archer','knight']:['rider','pike','guard','archer'],r.wave%2?7:-7)
   notice(g,'Verstärkung aus dem Norden!')
 }
 if(!r.foes.length&&(r.kind!=='storm'||r.wave>1))end(g,true)
}


