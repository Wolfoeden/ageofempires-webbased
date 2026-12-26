import {troops,engine,notice} from './rules.js'
import {distance,radius} from '../tal/world.js'
import {route} from '../tal/sim.js'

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
  for(const b of g.buildings)if(b.hp==null)hp(b,durability[b.kind]||220)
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
  if(u.auto||u.hp===0)u.path=[]
  delete u.hp;delete u.maxHp;delete u.target;delete u.auto;delete u.thrust;delete u.cool;delete u.aim
 }
 g.raid=null;g.shots=[]
}
function launch(g,u,o,damage,kind,splash=0){
 const d=distance(u,o),seconds=kind==='arrow'?Math.max(.15,d/34):Math.max(.36,d/18)
 const height=stronghold(u)?(u.citadel?11:8):u.kind==='tower'||u.kind==='camp'?6:u.kind==='treb'?4:1.55
 g.shots.push({x:u.x,z:u.z,y:height,tx:o.x,tz:o.z,kind,splash,damage,pierce:u.kind==='bow',id:o.id,enemy:!!u.enemy,start:g.time,seconds})
 u.fired=g.time
}
function hit(g,u,damage){
 if(!u||!u.hp)return
 if(!u.enemy&&troops[u.kind]&&g.tech.mail)damage*=.75
 if(u.kind==='knight')damage*=.82
 u.hp=Math.max(0,u.hp-damage)
 if(!u.hp&&fort(u)){g.finished='breach';g.rev++}
 u.flash=g.time
}
export function reach(g,u){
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
   u.path=[];shoot(g,u,p);fired++
 }
 return fired?'':error
}
function nearest(u,list,max=Infinity){
 let target
 for(const o of list)if(o.hp>0){
   const d=distance(u,o)
   if(d<=max){target=o;max=d}
 }
 return target
}
// Approach a structure from the attacker's side. Never route a melee unit to
// the centre of an occupied building. Adjacent walls can be attacked directly.
function approach(g,u,o,size){
 if(!size)return route(g,u,o)
 const a=Math.atan2(u.x-o.x,u.z-o.z),r=size+1
 for(const turn of [0,.62,-.62,1.56,-1.56,Math.PI]){
  const path=route(g,u,{x:o.x+r*Math.sin(a+turn),z:o.z+r*Math.cos(a+turn)})
  if(path?.length&&distance(path.at(-1),o)<=size+reach(g,u))return path
 }
 return null
}
export function fight(g,r,dt){
 protect(g)
 const keep=g.buildings.find(o=>o.kind==='keep')
 const solids=g.buildings.filter(o=>fort(o)&&o.hp>0)
 const friends=g.folk.filter(o=>o.hp>0)
 for(const b of solids){
  if(b.kind==='wall'||b.cool>g.time)continue
  const o=nearest(b,r.foes,reach(g,b))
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
  u.thrust=false
  if(u.kind==='worker'||u.setup||u.kind==='treb'&&!u.deployed)continue
  if(u.kind==='monk'){
   const v=nearest(u,friends.filter(o=>o.hp<o.maxHp&&o.hp>0),12)
   if(v&&!(u.cool>g.time)){
    v.hp=Math.min(v.maxHp,v.hp+(g.tech.mercy?34:17))
    v.healed=g.time;u.cool=g.time+1;u.angle=Math.atan2(v.x-u.x,v.z-u.z)
   }
   continue
  }
  if(u.path.length&&!u.auto)continue
  let o=r.foes.find(v=>v.id===u.target&&v.hp>0)
  if(!o){u.target=null;o=nearest(u,r.foes,Math.max(14,reach(g,u)+2))}
  if(!o)continue
  const size=o.kind==='camp'?2.8:radius[o.kind]||0
  const d=distance(u,o)-size
  if(d>reach(g,u)){
   if(!u.deployed&&(!u.repath||g.time>=u.repath||u.pursuit!==o.id)){
    u.path=approach(g,u,o,size)||[];u.rev=g.rev;u.auto=true;u.repath=g.time+1;u.pursuit=o.id
   }
   continue
  }
  u.path=[];u.thrust=true;u.angle=Math.atan2(o.x-u.x,o.z-u.z)
  if(u.cool>g.time)continue
  if(engine(u.kind)){shoot(g,u,o);continue}
  const ranged=spec.reach>4
  let damage=spec.damage+(!ranged&&g.tech.steel?5:0)
  if(u.kind==='pike'&&horse(o))damage*=3
  if(horse(u)&&o.kind==='archer')damage*=2
  if(ranged)launch(g,u,o,damage,'arrow')
  else hit(r.pvp?(g.rival.owner?.(o)||g.rival):g,o,damage)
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
  u.thrust=gap<=range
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
  if(engine(u.kind))shoot(g,u,o)
  else if(range>4)launch(g,u,o,spec.damage*.8,'arrow')
  else hit(g,o,spec.damage*.78)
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
    if(o.id===s.id||s.splash&&d<s.splash)hit(g,o,s.damage*(s.pierce&&o.kind==='knight'?1/.82:1)*(o.id===s.id?1:1-.55*d/s.splash))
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


