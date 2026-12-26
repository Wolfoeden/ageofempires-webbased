// Fixed habitat anchors sampled from this valley's height field. Only a
// handful of moving herds and shoals are part of the shared save.
import {distance,radius} from '../tal/world.js'
import {command,route} from '../tal/sim.js'
import {camps} from './wege.js'
const {abs,atan2,cos,hypot,min,max,round,sin,PI}=Math
const TAU=2*PI
export const wildlife={
 deer:{name:'Reh',food:24,hp:3},
 boar:{name:'Wildschwein',food:42,hp:6},
 lion:{name:'Berglöwe',food:55,hp:9}
}
const thickets=[[21,18],[36,-21],[60,-60],[-336,39],[-891,-234],[-1149,-792],[117,6],[1299,552],[858,714],[618,27],[15,-516],[18,987],[123,462],[-1101,171],[867,-297],[930,90],[-510,-204],[1560,951],[-1641,351],[381,-426],[570,723],[498,-732],[-291,465],[-729,513],[-1809,-321],[1548,123],[-1380,-447],[318,927],[-378,1032],[-1743,-735],[-732,84],[1038,-822],[-1416,1017],[-1503,645],[-702,999],[-1824,93],[-741,-729]]
const ridges=[[-36,-594],[21,-654],[-1020,-897],[447,-1089],[1530,-636],[1155,-1185],[1041,-831],[15,-1077],[1614,-159],[-1692,-954],[774,-1251]]
const shoals=[[-60,-135],[-321,51],[-1140,-816],[-714,-534],[441,534],[264,687],[123,237],[-555,-450],[-1215,-657],[-999,-654],[-1341,-849],[306,-336],[-159,171],[-621,-300],[408,897],[-834,-636],[318,264],[-441,-246],[663,-522],[513,-396],[-150,-273],[426,357],[141,-267],[-222,-72],[-1209,-954],[-1449,-942],[783,-708],[-15,219],[480,1041],[-993,-801],[891,-834],[-1266,-1161],[918,-1110],[270,837],[-291,-267]]
// At each meadow's nearest accessible bank, the camera can frame both the
// shoal and dry ground. A tap on the fish itself can snap to a valid quay.
const shoreFish=[[-158,-276],[506,-400],[663,-512],[458,353],[239,683],[-171,203],[-626,-291],[-632,-297]]
const near=p=>(a,b)=>distance(a,p)-distance(b,p)
const within=(x,z)=>x>=-1880&&z>=-1303&&x<=1661&&z<=1056
const navigable=(g,x,z,r=.86)=>within(x,z)&&g.wet(x,z)&&g.wet(x-r,z)&&g.wet(x+r,z)&&g.wet(x,z-r)&&g.wet(x,z+r)
const offset=(p,a,r)=>({x:p.x+sin(a)*r,z:p.z+cos(a)*r})
const bank=b=>offset(b,b.a,7.3)
const fish=(g,p)=>({kind:'fish',id:g.next++,x:p.x,z:p.z})
function event(g,msg){g.event={n:(g.event?.n||0)+1,msg}}

export function wildInit(g){
 g.boats??=[]
 if(!g.wet||!g.surface||!g.blocked)return
 if(!g.fish)g.fish=shoals.concat(shoreFish).filter(([x,z])=>navigable(g,x,z)).map(([x,z])=>fish(g,{x,z}))
 if(g.wild)return
 g.wild=[]
 function animal(x,z,kind){
  if(g.blocked(x,z)||g.buildings.concat(g.rival?.buildings||[]).some(b=>distance(b,{x,z})<1+(radius[b.kind]||1)))return
  const i=g.wild.length,hp=wildlife[kind].hp
  g.wild.push({x,z,id:g.next++,kind,home:[x,z],angle:i*2.39%TAU,hp,maxHp:hp})
 }
 thickets.forEach(([x,z],i)=>{
  const kind=i%3===1?'boar':'deer'
  animal(x,z,kind)
  if(i%4===0)animal(x+3,z+2,kind)
 })
 for(const [x,z] of ridges)animal(x,z,'lion')
 // All potential camps have a pair of feeding grounds at the same distance,
 // regardless of the order in which kingdoms join the shared world.
 if(g.contest)for(const {x,z} of camps){
  animal(x+22,z+18,'deer')
  animal(x-28,z-16,'boar')
 }
}

// The warehouse stands on land. Pick the quay direction with the widest
// contiguous water ahead, rejecting cliffs, isolated puddles and river tips.
export function harborSite(g,p){
 const invalid='Setze den Hafen an ein flaches Ufer mit Platz für den Steg.'
 if(!g.wet||!within(p.x,p.z)||g.wet(p.x,p.z)||g.blocked(p.x,p.z))return invalid
 let best=0
 const h=g.surface(p.x,p.z)
 for(let i=0;i<24;i++){
  const a=i*TAU/24
  const shore=offset(p,a,3.8)
  if(!g.wet(shore.x,shore.z)||abs(g.surface(shore.x,shore.z)-h)>1.65)continue
  const dry=offset(p,a,-1.7)
  if(g.blocked(dry.x,dry.z)||abs(g.surface(dry.x,dry.z)-h)>.85)continue
  let score=0
  for(const d of [4.8,6,7.3,9,11,14,18,23]){
   const q=offset(p,a,d)
   if(!navigable(g,q.x,q.z,d<9?1.1:1.55))break
   score++
  }
  if(score>=5&&score>best){best=score;p.a=a}
 }
 return best?'':invalid
}
export function snapHarbor(g,p,range=6){
 if(!p||!g.wet)return p
 let best=range+.01,site=p
 const x=round(p.x),z=round(p.z)
 for(let r=0;r<=range&&r<=best;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
  if(max(abs(i),abs(j))!==r)continue
  const q={x:x+i,z:z+j},d=distance(p,q)
  if(d<best&&!harborSite(g,q)){best=d;site=q}
 }
 return site
}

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

function launch(g,id){
 const b=g.buildings.find(o=>o.kind==='harbor'&&o.id===id&&o.hp!==0)
 if(!b)return 'Kein nutzbarer Hafen.'
 if(g.stock.wood<45)return 'Für ein Fischerboot brauchst du 45 Holz.'
 const p=bank(b)
 if(!navigable(g,p.x,p.z))return 'Die Hafeneinfahrt ist blockiert.'
 let site
 // Prefer existing shoals; a new quay also reveals a local fishing ground.
 for(const s of g.fish.slice().sort(near(p))){
  if(distance(p,s)>45)break
  if(distance(p,s)>6&&!g.boats.some(o=>o.hp!==0&&o.fish===s.id)&&clearWater(g,p,s)){site=s;break}
 }
 if(!site){
  let spare
  for(const d of [17,11,7,4,3])for(let i=0;i<12&&!site;i++){
   const q=offset(p,b.a+((i%2?1:-1)*Math.ceil(i/2))*PI/12,d)
   if(navigable(g,q.x,q.z,1.35)&&clearWater(g,p,q)){
    const shoal=g.fish.find(s=>distance(q,s)<4.2)
    if(shoal){if(!spare&&clearWater(g,p,shoal))spare=shoal;continue}
    site=fish(g,q);g.fish.push(site)
   }
  }
  site??=spare
 }
 if(!site)return 'Der Steg braucht mehr Platz auf dem Wasser.'
 g.stock.wood-=45
 g.boats.push({...p,kind:'boat',id:g.next++,home:id,angle:b.a,cargo:0,fish:site.id,path:[{x:site.x,z:site.z}],net:0})
 return ''
}
function sail(g,c){
 const site=c.fish!=null?g.fish.find(f=>f.id===c.fish):null
 if((c.op==='fish'||c.fish!=null)&&!site)return 'Kein Fischschwarm am Ziel.'
 const boat=c.op==='fish'?g.boats.filter(o=>o.hp!==0).sort(near(site))[0]:g.boats.find(o=>o.id===c.id&&o.hp!==0)
 if(!boat)return 'Baue im Hafen ein Fischerboot.'
 const p=site||c.p
 if(!Number.isFinite(p?.x)||!Number.isFinite(p?.z)||!navigable(g,p.x,p.z))return 'Wähle eine freie Stelle auf dem Wasser.'
 let home=g.buildings.find(b=>b.id===boat.home&&b.hp!==0)
 if(site&&!home){
  home=g.buildings.filter(b=>b.kind==='harbor'&&b.hp!==0).sort(near(boat)).find(b=>channel(g,boat,bank(b)))
  if(!home)return 'Zum Fischen brauchst du einen erreichbaren Hafen.'
 }
 const path=channel(g,boat,p)
 if(!path)return 'Kein durchgehender Wasserweg zum Ziel.'
 if(home)boat.home=home.id
 boat.path=path;boat.fish=site?.id??null;boat.net=0
 return ''
}

function fishing(g,boat,dt){
 const b=g.buildings.find(o=>o.id===boat.home&&o.hp!==0)
 // A razed dock stops the delivery cycle. The boat can still be sailed
 // manually and retasked once another quay is reachable.
 if(!b&&boat.fish!=null){boat.path=[];boat.net=0;boat.fish=null}
 if(boat.path.length){
  const p=boat.path[0],length=distance(boat,p),f=min(1,dt*4.4/(length||.00001))
  boat.angle=atan2(p.x-boat.x,p.z-boat.z)
  boat.x+=(p.x-boat.x)*f;boat.z+=(p.z-boat.z)*f
  if(f===1)boat.path.shift()
  return
 }
 if(!b)return
 const port=bank(b)
 if(boat.cargo&&distance(boat,port)<1){g.stock.food+=boat.cargo;boat.cargo=0}
 const site=g.fish.find(o=>o.id===boat.fish)
 if(!site)return
 if(!boat.cargo&&distance(boat,site)<1){
  boat.net+=dt
  if(boat.net<4.2)return
  boat.cargo=12;boat.net=0
 }
 const path=channel(g,boat,boat.cargo?port:site)
 if(path)boat.path=path
 else {boat.fish=null;event(g,'Der Wasserweg zum Fischgrund ist versperrt.')}
}

function hunt(g,c){
 const o=g.wild.find(a=>!a.dead&&a.id===c.id)
 if(!o)return 'Das Wild ist fort.'
 if(g.realms?.some(r=>r!==g&&r.folk.some(u=>u.hp!==0&&u.hunt===o.id)))return 'Ein anderes Reich jagt dieses Tier bereits.'
 const ids=Array.isArray(c.ids)?c.ids:[]
 const crew=g.folk.filter(u=>u.kind==='worker'&&!u.task&&u.hp!==0&&(!ids.length?!u.hunt:ids.includes(u.id))).sort(near(o))
 const need=o.kind==='lion'?2:1,ready=[]
 for(const u of crew){
  const way=route(g,u,o)
  if(!way||distance(way.at(-1)||u,o)>3.5)continue
  ready.push(u)
  if(ready.length>=max(need,min(ids.length,4)))break
 }
 if(ready.length<need)return need===2?'Für einen Berglöwen müssen zwei Bauern gemeinsam jagen.':'Kein freier Bauer erreicht das Wild.'
 for(const u of ready){
  const job=u.job
  if(!command(g,[u.id],o))continue
  u.hunt=o.id;u.oldJob=job
 }
 return ''
}
function release(u){
 u.hunt=null;u.job=u.oldJob||null;u.oldJob=null
}
function roaming(g,o,dt){
 const [x,z]=o.home
 if(o.dead){
  if(g.time>=o.dead){delete o.dead;o.x=x;o.z=z;o.hp=o.maxHp}
  return
 }
 const crew=g.folk.filter(u=>u.hunt===o.id&&!u.task&&u.hp!==0)
 if(crew.length){
  o.moving=false
  if(o.kind==='lion'&&crew.length<2){crew.forEach(release);o.hp=o.maxHp;return}
  let nearby=0
  for(const u of crew){
   const d=distance(o,u)
   if(d<3.6){u.path=[];u.angle=atan2(o.x-u.x,o.z-u.z);nearby++}
   else if(!u.path.length){
    const path=route(g,u,o)
    if(!path||distance(path.at(-1)||u,o)>3.5){release(u);continue}
    u.path=path;u.rev=g.rev
   }
  }
  if(nearby>=(o.kind==='lion'?2:1)&&!(o.next>g.time)){
   const hunter=crew.slice().sort(near(o))[0]
   o.angle=atan2(hunter.x-o.x,hunter.z-o.z);o.hp-=nearby;o.next=g.time+1.2
   if(o.hp<=0){
    o.dead=g.time+155
    crew.forEach(release)
    hunter.load='food';hunter.amount=wildlife[o.kind].food
    event(g,wildlife[o.kind].name+' erlegt. Die Jagd bringt '+hunter.amount+' Nahrung ins Dorf.')
   }
  }
  return
 }
 o.hp=o.maxHp
 const phase=g.time*.21+o.id*2.39
 if(sin(phase)>.12){o.moving=false;return}
 const a=phase*.55+o.id
 const p={x:x+sin(a)*4,z:z+cos(a*1.41)*3}
 const d=distance(p,o),f=min(1,dt*.94/(d||1)),q={x:o.x+(p.x-o.x)*f,z:o.z+(p.z-o.z)*f}
 const occupied=b=>abs(b.x-q.x)<9&&abs(b.z-q.z)<9&&distance(q,b)<.6+(radius[b.kind]||1)
 o.moving=d>.06&&!g.blocked(q.x,q.z)&&!g.buildings.some(occupied)&&!g.rival?.buildings.some(occupied)
 if(o.moving){o.angle=atan2(p.x-o.x,p.z-o.z);o.x=q.x;o.z=q.z}
}

export function wildCommand(g,c){
 if(!g.wet)return 'Hier fehlt die Landschaft.'
 wildInit(g)
 switch(c.op){
  case 'hunt':return hunt(g,c)
  case 'ship':return launch(g,c.id)
  case 'sail':return sail(g,c)
  case 'fish':return sail(g,{op:'fish',fish:c.id})
  default:return 'Ungültiger Befehl.'
 }
}

export function wildStep(g,dt){
 if(!g.wet)return
 if(!g.wild)wildInit(g)
 for(const boat of g.boats)if(boat.hp!==0)fishing(g,boat,dt)
 if(g.realms&&g.realms[0]!==g)return
 g.tracks=(g.tracks||0)+dt
 if(g.tracks+1e-8<.1)return
 // One shared herd, one simulation tick, one successful claimant. Rewards
 // belong to the realm whose villagers performed the hunt.
 const hunts=new Map()
 for(const realm of g.realms||[g])for(const u of realm.folk)if(u.hunt&&u.hp!==0)hunts.set(u.hunt,realm)
 for(const o of g.wild)roaming(hunts.get(o.id)||g,o,g.tracks)
 g.tracks=0
}
