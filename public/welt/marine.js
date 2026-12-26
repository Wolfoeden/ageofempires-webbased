// Ships follow the same navigable channels as the fishing fleet. Occupants
// are removed from the land simulation until the hull reaches its destination.
import {distance} from '../tal/world.js'
import {route,command} from '../tal/sim.js'
import {clearOrders} from './ranks.js'
import {inside} from './wege.js'
const {abs,min,max,round,sin,cos,hypot}=Math
const within=(x,z)=>x>=-1880&&z>=-1303&&x<=1661&&z<=1056
const navigable=(g,x,z,r=.86)=>within(x,z)&&g.wet(x,z)&&g.wet(x-r,z)&&g.wet(x+r,z)&&g.wet(x,z-r)&&g.wet(x,z+r)
const offset=(p,a,r)=>({x:p.x+sin(a)*r,z:p.z+cos(a)*r})
const bank=b=>offset(b,b.a,7.3)
function event(g,msg){g.event={n:(g.event?.n||0)+1,msg}}

function clearWater(g,a,b){
 const n=Math.ceil(distance(a,b)/.8)
 for(let i=1;i<=n;i++)if(!navigable(g,a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false
 return true
}
// Search only the waterway, in four-metre hops. The final segments, including
// the bends skipped by straightening, are checked against the actual shore.
function channel(g,a,b){
 const goal={x:b.x,z:b.z}
 if(!navigable(g,b.x,b.z)||!navigable(g,a.x,a.z))return null
 if(clearWater(g,a,b))return [goal]
 const open=[],seen=new Set(),cost=new Map()
 function push(p){
  let i=open.length
  while(i>0){
   const j=(i-1)>>1
   if(open[j].score<=p.score)break
   open[i]=open[j];i=j
  }
  open[i]=p
 }
 function pop(){
  const p=open[0],last=open.pop()
  if(open.length){
   let i=0
   while(2*i+1<open.length){
    let j=2*i+1
    if(open[j+1]?.score<open[j].score)j++
    if(open[j].score>=last.score)break
    open[i]=open[j];i=j
   }
   open[i]=last
  }
  return p
 }
 push({i:0,j:0,key:0,x:a.x,z:a.z,len:0,score:0})
 while(open.length&&seen.size<24000){
  const u=pop()
  if(seen.has(u.key))continue
  seen.add(u.key)
  if(distance(u,b)<=6&&clearWater(g,u,b)){
   const out=[goal]
   for(let p=u;p.prev;p=p.prev)if(!clearWater(g,p.prev,out.at(-1)))out.push({x:p.x,z:p.z})
   return out.reverse()
  }
  for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
   const i=u.i+di,j=u.j+dj,key=i+j*2048,len=u.len+(di*dj?5.657:4)
   if(seen.has(key)||cost.get(key)<=len)continue
   const x=a.x+i*4,z=a.z+j*4
   if(!navigable(g,x,z)||!clearWater(g,u,{x,z}))continue
   cost.set(key,len)
   push({i,j,key,x,z,len,prev:u,score:len+1.12*hypot(b.x-x,b.z-z)})
  }
 }
 return null
}

export {within,navigable,offset,bank,event,channel,clearWater}

export const seats=8
export const vessels={
 fisher:{name:'Fischerboot',wood:45},
 transport:{name:'Transportschiff',wood:70},
 merchant:{name:'Handelsschiff',wood:85}
}
const living=(o,id)=>o.id===id&&o.hp!==0
const port=(g,id)=>g.buildings.find(o=>o.kind==='harbor'&&living(o,id))
const nearer=p=>(a,b)=>distance(p,a)-distance(p,b)
const at=p=>({x:p.x,z:p.z})
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&inside(p)
function mooring(g,b){
 const p=bank(b)
 for(const i of [0,1,-1,2,-2,3,-3]){
  const q={x:p.x+Math.cos(b.a)*i*3.1,z:p.z-Math.sin(b.a)*i*3.1}
  if(clearWater(g,p,q)&&!g.boats.some(s=>distance(s,q)<2.9))return q
 }
 return p
}
export function launchShip(g,c){
 const b=port(g,c.id)
 if(!b)return 'Kein nutzbarer Hafen.'
 const k=c.k
 if(k!=='merchant'&&k!=='transport')return 'Unbekannter Schiffstyp.'
 const price=vessels[k].wood
 if(g.stock.wood<price)return 'Es fehlen '+(price-g.stock.wood)+' Holz.'
 const p=bank(b)
 if(!navigable(g,p.x,p.z))return 'Die Hafeneinfahrt ist blockiert.'
 const boat={...mooring(g,b),id:g.next++,kind:'boat',role:k,home:b.id,angle:b.a,path:[]}
 if(k==='transport')boat.aboard=[]
 else{
  // Try the closest destination first. The captain can change routes later.
  const second=g.buildings.filter(o=>o.kind==='harbor'&&o.hp!==0&&o!==b).sort(nearer(b))[0]
  if(second)openLine(g,boat,second)
 }
 g.stock.wood-=price;g.boats.push(boat)
 return ''
}

function openLine(g,o,dest){
 if(!dest)return 'Kein eigener Zielhafen.'
 const home=port(g,o.home)
 if(!home){
  const approach=channel(g,o,bank(dest))
  if(!approach)return 'Der Hafen liegt an einem anderen Gewässer.'
  o.home=dest.id;o.path=approach;o.line=null
  return ''
 }
 if(dest===home)return 'Wähle einen zweiten Hafen.'
 const start=bank(home),end=bank(dest)
 const path=channel(g,start,end)
 if(!path)return 'Kein durchgehender Wasserweg zwischen den Häfen.'
 const approach=channel(g,o,start)
 if(!approach)return 'Keine Verbindung zum Heimathafen.'
 // Pay once per complete round trip. Changing a route forfeits that trip.
 const stone=min(90,max(1,round(distance(start,end)*.28)))
 o.path=approach
 o.line={via:dest.id,path:[start,...path],stone,out:false,wait:0}
 return ''
}
function trading(g,o,dt){
 const line=o.line
 if(!line)return
 if(!port(g,o.home)||!port(g,line.via)){
  o.line=null;o.path=[]
  event(g,'Ein Hafen ist gefallen. Die Handelsroute ruht.')
  return
 }
 if(o.path.length)return
 line.wait+=dt
 if(line.wait<2)return
 line.wait=0
 if(!line.out){
  if(line.returning)g.stock.stone+=line.stone
  o.path=line.path.slice(1)
 }else{
  o.path=line.path.slice(0,-1).reverse()
  line.returning=true
 }
 line.out=!line.out
}

// Choose a dry, unoccupied point and a berth directly beside it. Validate
// both again at arrival because a wall may have gone up during the voyage.
function free(g,p){
 if(!inside(p,1)||g.blocked(p.x,p.z)||g.wet(p.x,p.z))return false
 const dest=route(g,p,p)?.at(-1)
 return dest&&distance(dest,p)<.01
}
const directions=[[1,0],[0,1],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]
function gangplank(g,q,r){
 // Require an uninterrupted walk from the first patch of dry land.
 // A generic snap to the shore could place soldiers behind a palisade.
 if(!free(g,q))return false
 let onWater=false
 for(let i=1;i<8;i++){
  const p={x:round(q.x+(r.x-q.x)*i/8),z:round(q.z+(r.z-q.z)*i/8)}
  if(g.wet(p.x,p.z))onWater=true
  else if(onWater||!free(g,p))return false
 }
 return true
}
function shore(g,p){
 const candidates=[]
 for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++){
  const q={x:round(p.x)+i,z:round(p.z)+j}
  if(distance(q,p)>16||g.wet(q.x,q.z)||g.blocked(q.x,q.z))continue
  candidates.push(q)
 }
 for(const q of candidates.sort(nearer(p))){
  for(const [dx,dz] of directions)for(const d of [2,3,4]){
   const f=d/(dx&&dz?Math.SQRT2:1)
   const r={x:q.x+dx*f,z:q.z+dz*f}
   if(!navigable(g,r.x,r.z,1.3)||abs(g.surface(q.x,q.z)-g.surface(r.x,r.z))>1.45)continue
   if(!gangplank(g,q,r))continue
   return {land:q,water:r}
  }
 }
}
function board(g,o,ids){
 if(!Array.isArray(ids)||!ids.length)return 'Wähle zuerst Einheiten.'
 if(o.aboard.length>=seats)return 'Das Schiff ist voll.'
 const site=shore(g,o)
 if(!site)return 'Fahre zum Einsteigen näher ans Ufer.'
 const path=channel(g,o,site.water)
 if(!path)return 'Kein Wasserweg zum Anleger.'
 const crew=g.folk.filter(u=>ids.includes(u.id)&&u.hp!==0&&!u.deployed&&!u.setup&&!u.task).sort(nearer(o))
 const waiting=[]
 for(const u of crew){
  if(!command(g,[u.id],site.land))continue
  waiting.push(u.id)
  if(waiting.length+o.aboard.length===seats)break
 }
 if(!waiting.length)return 'Keine ausgewählte Einheit erreicht den Anleger.'
 o.path=path;o.landing=null;o.boarding={...site.land,ids:waiting}
 return ''
}
function land(g,o,p){
 if(!o.aboard.length)return 'Das Schiff ist leer.'
 if(!valid(p)||g.wet(p.x,p.z))return 'Wähle einen Platz am Ufer.'
 const site=shore(g,p)
 if(!site)return 'Wähle einen flachen, unbebauten Uferabschnitt.'
 const path=channel(g,o,site.water)
 if(!path)return 'Kein Wasserweg zum Zielufer.'
 o.path=path;o.boarding=null;o.landing=site.land
 return ''
}
function loading(g,o){
 const b=o.boarding
 b.ids=b.ids.filter(id=>{
  const u=g.folk.find(v=>living(v,id))
  if(!u||u.task||u.deployed||u.setup||u.hunt||u.job||u.target||u.assault||u.hold)return false
  if(u.path.length)return distance(u.path.at(-1),b)<1
  if(distance(u,b)>1)return false
  if(o.path.length)return true
  if(!gangplank(g,b,o))return false
  clearOrders(u)
  g.folk.splice(g.folk.indexOf(u),1)
  o.aboard.push(u)
  return false
 })
 if(!b.ids.length){
  o.boarding=null
  event(g,o.aboard.length?o.aboard.length+' von '+seats+' Plätzen belegt.':'Niemand hat den Anleger erreicht.')
 }
}
function unloading(g,o){
 const p=o.landing
 o.landing=null
 if(!gangplank(g,p,o)){event(g,'Ufer blockiert. Wähle einen anderen Landeplatz.');return}
 // Fan out on the reachable side of the waterline, never across a wall.
 const targets=[]
 for(const [x,z] of [[0,0],...directions,...directions.map(([x,z])=>[2*x,2*z]),...directions.map(([x,z])=>[3*x,3*z])]){
  const q={x:p.x+x,z:p.z+z}
  if(free(g,q)&&route(g,p,q)?.length===1)targets.push(q)
  if(targets.length>=o.aboard.length)break
 }
 if(!targets.length)targets.push(at(p))
 o.aboard.forEach((u,i)=>{
  Object.assign(u,at(p),{angle:o.angle,rev:g.rev,path:[targets[i%targets.length]]})
  g.folk.push(u)
 })
 o.aboard=[]
 event(g,'Landung abgeschlossen.')
}
export function shipOrder(g,c){
 const o=g.boats.find(o=>living(o,c.id))
 if(!o?.role)return 'Kein passendes Schiff.'
 if(c.op==='lineport'&&o.role==='merchant')return openLine(g,o,port(g,c.port))
 if(c.op==='board'&&o.role==='transport')return board(g,o,c.ids)
 if(c.op==='land'&&o.role==='transport')return land(g,o,c.p)
 if(c.op!=='sail'||c.fish!=null)return 'Dieser Schiffstyp kann das nicht.'
 if(!valid(c.p)||!navigable(g,c.p.x,c.p.z))return 'Wähle einen freien Wasserweg.'
 const path=channel(g,o,c.p)
 if(!path)return 'Kein Wasserweg zum Ziel.'
 o.line=null;o.boarding=null;o.landing=null;o.path=path
 return ''
}
export function shipStep(g,o,dt){
 if(o.role==='merchant')trading(g,o,dt)
 if(o.boarding)loading(g,o)
 if(o.landing&&!o.path.length)unloading(g,o)
}
