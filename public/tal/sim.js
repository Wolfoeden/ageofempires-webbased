import {industry,openSite,sourceType} from '../welt/industry.js'
import {planBridge,bridgeBlocks,approaches,deckSpeed,washedOut} from '../welt/bruecken.js'
import {ranks,clearOrders} from '../welt/ranks.js'
import {inside as inValley,march,ford} from '../welt/wege.js'
import {harborSite} from '../welt/wild.js'
import {stand} from '../welt/revier.js'
import {sin,cos,hypot,sqrt,abs,min,max,PI,atan2,floor,round,rng,clamp,smooth,ground,walkH,radius,plain,bridge,shore,distance,fortR,segment,roadDist} from './world.js'
export const tools={
 sawmill:{name:'Sägewerk',cost:{wood:55,stone:10}},
 mine:{name:'Bergwerk',cost:{wood:70,stone:20}},
 depot:{name:'Lagerhaus',cost:{wood:55,stone:15}},
 hospital:{name:'Lazarett',cost:{wood:80,stone:55},req:'mercy'},
 mill:{name:'Windmühle',cost:{wood:60,stone:15}},
 stall:{name:'Marktstand',cost:{wood:30}},
 center:{name:'Dorfzentrum',cost:{wood:95,stone:40}},
 castle:{name:'Burg',cost:{wood:80,stone:155},req:'charter'},
 battery:{name:'Feldkatapult',cost:{wood:65,stone:25},req:'gears'},
 monument:{name:'Denkmal',cost:{wood:25,stone:65},req:'charter'},
 wonder:{name:'Weltwunder',cost:{wood:340,stone:480},req:'crown'},
 bridge:{name:'Holzbrücke',cost:{wood:80,stone:15}},
 harbor:{name:'Hafen',cost:{wood:70,stone:15}},
 barracks:{name:'Kaserne',cost:{wood:45,stone:10}},
 range:{name:'Schießplatz',cost:{wood:55}},
 forge:{name:'Schmiede',cost:{wood:40,stone:20}},
 stable:{name:'Stallung',cost:{wood:55,stone:15},req:'charter'},
 church:{name:'Kirche',cost:{wood:35,stone:35},req:'charter'},
 workshop:{name:'Belagerungswerkstatt',cost:{wood:65,stone:20},req:'gears'},
 academy:{name:'Universität',cost:{wood:70,stone:30},req:'charter'},
 wall:{name:'Mauer',cost:{stone:5}},house:{name:'Haus',cost:{wood:35,stone:10}},field:{name:'Feld',cost:{wood:18}},tower:{name:'Wachturm',cost:{wood:20,stone:46}},
 raise:{name:'Anheben',cost:{}},cut:{name:'Abtragen',cost:{}},level:{name:'Ebnen',cost:{}},clear:{name:'Roden',cost:{}}
}
export const names={boat:'Fischerboot',deer:'Reh',boar:'Wildschwein',lion:'Berglöwe',fish:'Fischschwarm',pike:'Speerträger',guard:'Schwertkämpfer',archer:'Bogenschütze',bow:'Armbrustschütze',rider:'Reiter',monk:'Priester',catapult:'Katapult',treb:'Tribok',worker:'Bauer',knight:'Ritter',mill:'Windmühle',keep:'Falkenfurt',stall:'Marktstand',wood:'Wald',stone:'Steinbruch',well:'Dorfbrunnen',church:'Kirche',...Object.fromEntries(Object.entries(tools).map(([k,v])=>[k,v.name]))}
export const lookup=(g,id)=>g.buildings.find(o=>o.id===id&&o.hp!==0)||g.sites.find(o=>o.id===id)||g.trees.find(o=>o.id===id&&!o.cut)
const M=137,half=68,cells=M*M,grid=new WeakMap()
const ix=(x,z)=>clamp(round(x)+half,0,M-1)+clamp(round(z)+half,0,M-1)*M
const point=k=>plain(k%M-half,floor(k/M)-half)
function navigation(g){
 let v=grid.get(g)
 if(!v||g.surface&&v.edits!==g.edits.length){
   const land=new Uint8Array(cells),cost=new Float32Array(cells)
   for(let i=0;i<cells;i++){
    const {x,z}=point(i)
    land[i]=g.blocked?g.blocked(x,z):!bridge(x,z)&&(shore(x,z)<.49||fortR(x,z)<10.3&&!(z>-6&&abs(x+11)<2.2))
    cost[i]=g.blocked?1:roadDist(x,z)<.35?.78:1
   }
   grid.set(g,v={land,cost,rev:-1,edits:g.edits.length})
 }
 if(v.rev!==g.rev){
   v.rev=g.rev;v.closed=v.land.slice()
   for(const b of g.buildings)if(b.hp!==0&&b.kind!=='field'&&(b.kind!=='keep'||g.blocked)){
     const r=b.kind==='wall'?(b.w*.5+.42):radius[b.kind]+.16
     for(let i=floor(b.x-r);i<=b.x+r;i++)for(let j=floor(b.z-r);j<=b.z+r;j++)
      if(hypot(i-b.x,j-b.z)<r)v.closed[ix(i,j)]=1
   }
 }
 return v
}
function nearest(v,p,limit=9){
 const start=ix(p.x,p.z)
 if(!v.closed[start])return start
 let k=-1,best=limit+.1
 for(let x=round(p.x)-limit;x<=p.x+limit;x++)for(let z=round(p.z)-limit;z<=p.z+limit;z++){
   const j=ix(x,z)
   if(!v.closed[j]){
     const d=hypot(x-p.x,z-p.z);if(d<best){best=d;k=j}
   }
 }
 return k
}
// Weighted A* with diagonal clearance and straightening between visible waypoints.
const dirs=[-1,1,-M,M,-M-1,-M+1,M-1,M+1]
function lineClear(v,a,b){
 const n=Math.ceil(distance(a,b)*2)
 for(let i=1;i<n;i++)if(v.closed[ix(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n)])return false
 return true
}
export function route(g,u,target){
 if(g.surface&&g.blocked)return march(g,u,target)
 const v=navigation(g),from=nearest(v,u),to=nearest(v,target)
 if(from<0||to<0)return null
 const finish=point(to)
 if(lineClear(v,u,finish))return [finish]
 const open=[from],dist=new Float32Array(cells).fill(1e6),prev=new Int32Array(cells),seen=new Uint8Array(cells),score=new Float32Array(cells)
 dist[from]=0
 while(open.length){
  let k=0
  for(let i=1;i<open.length;i++)if(score[open[i]]<score[open[k]])k=i
  const p=open[k];open[k]=open[open.length-1];open.pop()
  if(p===to){
   const path=[]
   for(let n=p;n!==from;n=prev[n])path.push(point(n))
   const result=[]
   let a=u
   for(let i=path.length-1;i>=0;i--){
     while(i>0&&lineClear(v,a,path[i-1]))i--
     result.push(a=path[i])
   }
   return result
  }
  seen[p]=1
  for(let j=0;j<dirs.length;j++){
    const q=p+dirs[j]
    if(q<0||q>=cells||v.closed[q]||seen[q]||abs(p%M-q%M)>1)continue
    if(j>=4&&(v.closed[p+dirs[j%2]]||v.closed[p+(j<6?-M:M)]))continue
    const d=dist[p]+v.cost[q]*(j<4?1:1.415)
    if(d>=dist[q])continue
    if(dist[q]===1e6)open.push(q)
    prev[q]=p;dist[q]=d;score[q]=d+.79*hypot(q%M-to%M,floor(q/M)-floor(to/M))
  }
 }
 return null
}
function go(g,u,target){
 const path=route(g,u,target)
 if(!path)return false
 u.path=path;u.rev=g.rev;return true
}
export function command(g,ids,p,site=null,formation='line'){
 const wanted=new Set(ids)
 const list=g.folk.filter(u=>wanted.has(u.id)&&!u.task&&!u.deployed&&!u.setup&&u.hp!==0)
 const slots=site?null:ranks(list,p,formation)
 let count=0
 for(let i=0;i<list.length;i++)if(sendUnit(g,list[i],site||slots[i],site))count++
 return count
}
export function sendUnit(g,u,goal,site=null){
 if(u.task||u.deployed||u.setup||u.hp===0||site&&u.kind!=='worker'||!go(g,u,goal))return false
 if(u.load)g.stock[u.load]+=u.amount
 clearOrders(u);u.hunt=null;u.load=null;u.job=site?.id||null;u.timer=site?1.64:0
 return true
}
// A quadratic arc with the chosen midpoint on the curve. Resample by arc
// length, so the blocks touch and their price follows the actual wall length.
function trace(a,b,bend){
 if(!bend)return [a,b]
 const c={x:2*bend.x-(a.x+b.x)*.5,z:2*bend.z-(a.z+b.z)*.5}
 const pts=[a],ds=[0]
 for(let i=1;i<=80;i++){
  const t=i/80,r=1-t
  pts.push(plain(a.x*r*r+2*r*t*c.x+b.x*t*t,a.z*r*r+2*r*t*c.z+b.z*t*t))
  ds.push(ds[i-1]+distance(pts[i-1],pts[i]))
 }
 const len=ds[80],n=Math.min(49,max(1,Math.ceil(len/1.76))),out=[a]
 for(let i=1,j=1;i<n;i++){
  const s=i*len/n
  while(j<80&&ds[j]<s)j++
  const u=(s-ds[j-1])/(ds[j]-ds[j-1]||1)
  out.push(plain(pts[j-1].x*(1-u)+pts[j].x*u,pts[j-1].z*(1-u)+pts[j].z*u))
 }
 return out.concat(b)
}
export function plan(g,kind,a,b=a,bend=null){
 const arc=kind==='wall'&&bend?trace(a,b,bend):null
 const len=distance(a,b),n=arc?arc.length-1:kind==='wall'?max(1,Math.ceil(len/1.82)):1
 const parts=[],cost={}
 for(const [k,v] of Object.entries(tools[kind].cost))cost[k]=v*n
 const out={kind,a,b,parts,cost,error:''}
 const fail=txt=>{out.error=txt;return out}
 if(!kind||!Number.isFinite(len)||n>48)return fail('Wähle einen kürzeren Abschnitt.')
 if(tools[kind].req&&!g.tech?.[tools[kind].req])return fail('Erst die nötige Forschung abschließen.')
 if(kind==='wonder'&&[...g.buildings,...g.jobs].some(o=>o.kind==='wonder'&&o.hp!==0))return fail('Ein Weltwunder pro Reich.')
 if(kind!=='wall'&&len>.0001)return fail('Wähle einen einzelnen Bauplatz.')
 if(kind==='bridge')return planBridge(g,out,radius)
 if(arc&&len<2)return fail('Wähle zwei verschiedene Enden.')
 const earth=['level','raise','cut'].includes(kind)
 let target
 if(kind==='clear'){
  target=g.trees.find(o=>!o.cut&&distance(o,a)<1.46)
  if(!target&&g.surface)target=stand(g,a)
  if(!target)return fail('Wähle einen Baum aus.')
  out.target=target.id
 }
 for(let i=0;i<n;i++){
   if(arc){
     const u=arc[i],v=arc[i+1]
     parts.push({x:(u.x+v.x)/2,z:(u.z+v.z)/2,kind,w:distance(u,v),a:atan2(u.z-v.z,v.x-u.x)})
     continue
   }
   const t=(i+.5)/n
   parts.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,kind,w:len/n||1.8,a:len?atan2(a.z-b.z,b.x-a.x):.22})
 }
 for(const p of parts){
   if(!g.surface&&(abs(p.x)>65||abs(p.z)>65))return fail('Zu nah am Talrand.')
   if(!g.blocked&&bridge(p.x,p.z))return fail('Die Brücke muss begehbar bleiben.')
   const r=earth?(g.surface?4.7:3.1):kind==='wall'?.52:kind==='clear'?0:radius[kind]
   if(kind!=='clear'&&bridgeBlocks(g,p,r))return fail('Der Brückenzugang muss frei bleiben.')
   if(g.surface&&!inValley(p,r))return fail('Zu nah am Kartenrand.')
   if(kind==='harbor'){
    const error=harborSite(g,p)
    if(error)return fail(error)
   }
   if(g.blocked&&!earth&&kind!=='wall'&&kind!=='harbor'&&g.blocked(round(p.x),round(p.z)))return fail('Zu steil oder nicht begehbar.')
   if(!g.blocked&&!['wall','clear'].includes(kind)&&shore(p.x,p.z)<r+.4)return fail('Halte Abstand zum Ufer.')
   if(earth&&g.wet?.(p.x,p.z))return fail('Wähle Land zum Formen.')
   if(g.tech?.yard&&kind!=='clear'&&g.buildings.some(o=>o.kind==='keep'&&o.hp!==0&&p.z>=o.z+5-r&&p.z<=o.z+9.5+r&&abs(p.x-o.x)<5+r))return fail('Hier steht der Burghof.')
   if(g.rival){
    if(g.rival.buildings.some(o=>o.hp!==0&&distance(p,o)<(radius[o.kind]||1)+r+.4))return fail('Hier steht ein gegnerisches Gebäude.')
    if(g.rival.jobs.some(j=>j.parts.some(q=>distance(p,q)<(radius[j.kind]||2)+r)))return fail('Gegnerische Baustelle.')
   }
   if(kind!=='clear'){
    if(!earth&&g.folk.some(o=>o.deployed&&distance(o,p)<r+1.25))return fail('Hier steht ein Geschütz.')
    if(g.buildings.some(o=>o.hp!==0&&distance(p,o)<radius[o.kind]+r-(o.kind==='wall'&&kind==='wall'?.95:0)))return fail('Hier steht schon ein Bauwerk.')
    if(g.surface&&kind!=='wall'&&g.sites.some(o=>distance(o,p)<r+1.3))return fail('Halte Abstand zum Steinbruch.')
    if(kind!=='wall'&&kind!=='harbor'&&!earth&&g.trees.some(o=>!o.cut&&distance(o,p)<r+.44))return fail('Rode erst die Bäume.')
    if(!earth&&kind!=='wall'&&kind!=='harbor'){
     if(g.wet&&[[r,0],[-r,0],[0,r],[0,-r]].some(([x,z])=>g.wet(p.x+x,p.z+z)))return fail('Halte Abstand zum Ufer.')
     const heights=[[r,0],[-r,0],[0,r],[0,-r],[0,0]].map(([x,z])=>ground(g,p.x+x,p.z+z))
     if(max(...heights)-min(...heights)>1.25)return fail('Der Hang ist zu steil. Ebne ihn zuerst.')
    }
   }
   if(g.jobs.some(j=>j.parts.some(q=>distance(p,q)<(radius[j.kind]||2)+r)))return fail('Hier wird schon gearbeitet.')
 }
 for(const k in cost)if(cost[k]>g.stock[k])return fail('Zu wenig '+(k==='wood'?'Holz':'Stein')+'.')
 return out
}
export function start(g,work,ids=[]){
 if(work.error)return work.error
 const {kind,a,b,parts,cost}=work
 const available=g.folk.filter(u=>u.kind==='worker'&&u.hp!==0)
 const wanted=new Set(ids),selected=available.filter(u=>wanted.has(u.id))
 const hands=(selected.length?selected:available).filter(u=>!u.task).sort((l,r)=>distance(l,a)-distance(r,a))
 const id=g.next++,crew=[]
 for(const u of hands){
  const spot=parts[work.area?0:min(parts.length-1,crew.length)]
  let path
  if(kind==='bridge'){
   // Only the first builder chooses a bank. Other workers join that crew.
   for(const bank of work.bank?[work.bank]:approaches(spot,u)){
    const offset=[0,-1,1][crew.length],pt=plain(bank.x+(spot.a?offset:0),bank.z+(spot.a?0:offset))
    const attempt=route(g,u,pt)
    if(!attempt||distance(attempt.at(-1)||u,bank)>2.6)continue
    path=attempt;work.bank=bank
    spot.reverse=spot.a?bank.z>spot.z:bank.x>spot.x
    break
   }
   if(!path)continue
  }else{
   const offset=crew.length*2.39
   const to=parts.length===1?plain(spot.x+sin(offset)*1.15,spot.z+cos(offset)*1.15):spot
   path=route(g,u,to)
   if(!path||kind!=='wall'&&distance(path.at(-1)||u,spot)>3.2)continue
  }
  u.path=path;u.rev=g.rev
  u.task=id;u.blockedAt=null;u.hunt=null;crew.push(u.id)
  if(crew.length>=min(5,parts.length+2))break
 }
 if(!crew.length)return 'Kein freier Bauer kann diese Stelle erreichen.'
 for(const k in cost)g.stock[k]-=cost[k]
 const labor={battery:13,center:26,castle:44,monument:18,wonder:96,harbor:20,bridge:26}
 g.jobs.push({...work,id,crew,done:0,total:work.area?parts.length*(kind==='clear'?4:6):kind==='wall'?2.15*parts.length: labor[kind]||(radius[kind]&&kind!=='field'?16:8)})
 return ''
}
function end(g,j,ok){
 g.jobs=g.jobs.filter(o=>o!==j)
 if(ok){
   const {kind,a}=j
   if(g.surface)g.finished=kind
   if(j.area){
    let done=0
    for(const p of j.parts){
     if(p.skip)continue
     if(kind==='clear'){
      let tree=g.trees.find(o=>distance(p,o)<.38)
      if(!tree)tree=stand(g,p)
      if(!tree||tree.cut||g.rival?.trees?.some(o=>o.cut&&distance(o,p)<.38))continue
      if(tree.id===g.next){g.next++;g.trees.push(tree)}
      tree.cut=true;g.stock.wood+=32
     }else{
      g.edits.push({kind,x:p.x,z:p.z,y:j.level,dy:kind==='raise'?1.72:-1.72})
     }
     done++
    }
    g.finished='area'
    g.event={n:(g.event?.n||0)+1,msg:names[kind]+' · '+done+' von '+j.parts.length+(kind==='clear'?' Bäumen · +'+(done*32)+' Holz':' Stellen bearbeitet')}
   }else if(kind==='clear'){
    const o=lookup(g,j.target);if(o)o.cut=true
    g.stock.wood+=32
   }else if(kind==='battery'){
    const {x,z}=j.parts[0]
    // The completed engine is the same movable unit the workshop builds.
    g.folk.push({id:g.next++,kind:'catapult',x,z,angle:PI,walk:0,path:[],timer:0,job:null,task:null,speed:2.3,deployed:true})
   }else if(['level','raise','cut'].includes(kind)){
    g.edits.push({kind,x:a.x,z:a.z,y:ground(g,a.x,a.z),dy:kind==='raise'?1.72:-1.72})
   }else{
    for(const p of j.parts){
      const b={...p,id:g.next++}
      if(kind==='bridge'){
       b.hp=b.maxHp=300
       for(const end of approaches(b,b))for(const t of g.trees)if(!t.cut&&distance(t,end)<3.9)t.cut=true
      }
      g.buildings.push(b)
      if(industry(kind))openSite(g,b,j.points)
      if(kind==='wall'||kind==='harbor')for(const o of g.trees)if(!o.cut&&distance(o,p)<(kind==='harbor'?radius.harbor+.45:1.25))o.cut=true
    }
   }
   if(kind==='house'&&g.surface){
     const u={id:g.next++,kind:'worker',x:a.x,z:a.z+2.7,angle:0,path:[],timer:0,walk:0,task:null,job:null}
     g.folk.push(u)
   }
   g.rev++
 }else for(const k in j.cost)g.stock[k]+=j.cost[k]
 for(const u of g.folk)if(u.task===j.id){
    u.task=null;u.path=[]
    if(ok&&u.load&&distance(j.a,g.buildings[0])>70){g.stock[u.load]+=u.amount;u.load=null;u.amount=0}
    if(g.surface&&u.job&&!lookup(g,u.job))u.job=g.trees.find(t=>!t.cut)?.id||null
    // A travelling crew stays available at a remote construction site.
    if(ok&&u.job&&distance(u,lookup(g,u.job)||u)>70)u.job=null
    if(j.kind==='field'&&ok&&u.id===j.crew[0])u.job=g.buildings.at(-1).id
    if(ok&&(['center','castle','battery','wonder','monument','harbor','hospital','depot','sawmill','mine','mill','stall'].includes(j.kind)||g.surface&&j.kind==='house'&&distance(j.a,g.buildings[0])>70)){
      const {x,z}=j.parts[0],r=radius[j.kind]+1.25
      const a=atan2(u.x-x,u.z-z)
      for(let i=0;i<8;i++){
        const dest=plain(x+r*sin(a+i*PI/4),z+r*cos(a+i*PI/4))
        if(g.blocked?.(dest.x,dest.z))continue
        if(go(g,u,dest)&&u.path.length)break
      }
    }
    u.timer=0
 }
}
export function cancel(g,id){const j=g.jobs.find(v=>v.id===id);if(j)end(g,j,false)}
export function recruit(g,kind){
 const price=kind==='worker'?35:65
 if(g.stock.food<price)return 'Zu wenig Nahrung.'
 if(kind==='knight'&&g.stock.stone<10)return 'Zu wenig Stein.'
 g.stock.food-=price;if(kind==='knight')g.stock.stone-=10
 const id=g.next++;g.folk.push({id,kind,x:-11,z:g.blocked?-2:-4,angle:0,path:[],timer:0,walk:0,task:null,job:null,load:null})
 command(g,[id],plain(-9+(id%4),2));return ''
}
function walk(g,u,dt){
 // Carry leftover time across waypoints. Splitting a route into short
 // segments must not make a unit slower than its neighbour.
 const speed=(u.speed||(u.kind==='knight'?3.76:2.73))*(u.kind==='worker'&&g.tech?.carts?1.15:1)
 while(dt>0&&u.path.length){
  const p=u.path[0],d=distance(u,p)
  if(d<1e-7){if(u.via&&distance(p,u.via)<.01)delete u.via;u.path.shift();continue}
  const slope=clamp((walkH(g,p.x,p.z)-walkH(g,u.x,u.z))/d,0,1.3)
  const pace=speed*(g.surface?deckSpeed(g,u.x,u.z):roadDist(u.x,u.z)<.25?1.26:1)/(1+.58*slope)
  const f=min(1,pace*dt/d)
  u.angle=atan2(p.x-u.x,p.z-u.z)
  u.walk+=f*d*3.18;u.x+=(p.x-u.x)*f;u.z+=(p.z-u.z)*f
  if(f<1)return
  if(u.via&&distance(p,u.via)<.01)delete u.via
  dt-=d/pace;u.path.shift()
 }
}
// Pre-index the few buildings affecting economy. Rebuild once after construction.
const economy=new WeakMap()
function district(g){
 let d=economy.get(g)
 if(!d||d.rev!==g.rev||d.size!==g.buildings.length){
   const keep=g.buildings.find(o=>o.kind==='keep')
   const home=g.surface&&keep?{x:keep.x+9.4,z:keep.z+14.7}:{x:-.6,z:5.7}
   const depots=g.buildings.filter(b=>industry(b.kind)||b.kind==='center'||b.kind==='depot'||b.kind==='mill'&&g.tech?.granary)
   if(!g.contest||keep&&keep.hp!==0)depots.push({...home,keep})
   else depots.push(...g.buildings.filter(b=>b.kind==='stall'))
   d={rev:g.rev,size:g.buildings.length,hospitals:g.buildings.filter(b=>b.kind==='hospital'),monuments:g.buildings.filter(b=>b.kind==='monument'),depots}
   economy.set(g,d)
 }
 return d
}
function deliver(g,u,depots){
 const places=depots.filter(o=>(!industry(o.kind)||u.load===sourceType(o.kind))&&(o.kind!=='mill'||u.load==='food')&&o.hp!==0&&o.keep?.hp!==0).sort((a,b)=>distance(a,u)-distance(b,u))
 for(const b of places){
  const r=radius[b.kind]||0
  if(distance(u,b)<=r+2.4){
   g.stock[u.load]+=u.amount+(industry(b.kind)?2:0);u.load=null;u.timer=0
   return true
  }
  const a=atan2(u.x-b.x,u.z-b.z)
  for(let i=0;i<(r?4:1);i++){
   const angle=a+i*PI/2
   const point=r?plain(b.x+(r+1)*sin(angle),b.z+(r+1)*cos(angle)):b
   const path=route(g,u,point)
   if(path?.length&&distance(path.at(-1),b)<=r+2.4){
     u.path=path;u.rev=g.rev;return false
   }
  }
 }
 // No reachable depot. Keep the load and wait for a gap in the blockade.
 u.unloadAfter=g.time+2
 return false
}
export function step(g,dt){
 g.time+=dt
 const {depots,monuments,hospitals}=district(g)
 if(hospitals.length&&g.time>=(g.nextHeal||0)){
  g.nextHeal=g.time+1
  for(const u of g.folk)if(u.hp>0&&u.hp<u.maxHp&&!u.striking&&g.time-(u.flash??-10)>=3&&
    u.kind!=='treb'&&u.kind!=='catapult'&&hospitals.some(b=>b.hp!==0&&distance(b,u)<=16)){
   u.hp=min(u.maxHp,u.hp+(g.tech.surgery?12:6));u.healed=g.time
  }
 }
 const rate=p=>monuments.some(m=>m.hp!==0&&distance(m,p)<=25)?1.3:1
 for(const u of g.folk){
   if(u.hp===0)continue
   if(g.contest&&u.rev!==g.rev){
     const bank=washedOut(g,u)
     if(!u.path.length)u.rev=g.rev
     if(bank&&!ford(u.x,u.z)){u.path=[bank];u.rev=g.rev;clearOrders(u)}
   }
   if(u.path.length){
     if(u.rev!==g.rev){const end=u.path.at(-1)
       if(u.via){
        const first=route(g,u,u.via),last=first&&route(g,first.at(-1)||u,end)
        u.path=last?first.concat(last):[]
       }else u.path=route(g,u,end)||[]
       u.rev=g.rev}
     if(u.path.length){walk(g,u,dt);continue}
   }
   if(u.task){
    const j=g.jobs.find(j=>j.id===u.task)
    if(!j){u.task=null;continue}
    const k=min(j.parts.length-1,floor(j.done/j.total*j.parts.length)),p=j.bank||j.parts[k]
    if(j.area){
     if(distance(u,p)<=3.2){
      u.angle=atan2(p.x-u.x,p.z-u.z)
      j.done+=dt*rate(p)*(g.tech?.cranes?1.3:1)
     }else if(u.areaPart!==k||u.areaJob!==j.id||u.areaRev!==g.rev){
      u.areaPart=k;u.areaJob=j.id;u.areaRev=g.rev
      const path=route(g,u,p)
      if(path?.length&&distance(path.at(-1),p)<=3.2){u.path=path;u.rev=g.rev}
     }
     continue
    }
    if(j.kind!=='wall'&&distance(u,p)>3.2){
     // A change of terrain or a new wall can cut a route after departure.
     // Only a living worker within reach can advance a foundation.
     if(u.blockedAt!==g.rev){u.blockedAt=g.rev;go(g,u,p)}
     continue
    }
    if(u.at!==k||u.working!==j.id){
      u.at=k;u.working=j.id
      if(distance(u,p)>2.6&&go(g,u,p))continue
    }
    const facing=j.bank?j.parts[0]:p
    u.angle=atan2(facing.x-u.x,facing.z-u.z);j.done+=dt*rate(p)*(g.tech?.cranes?1.3:1)
    continue
   }
   if(!u.job&&!u.load)continue
   if(u.load&&(u.unloadAfter>g.time||!deliver(g,u,depots)))continue
   const o=lookup(g,u.job)
   if(!o){u.job=null;continue}
   u.timer-=dt*rate(o)
   if(u.timer<=0){
    const d=distance(u,o)
    if(d>(o.kind==='field'?3.3:2.35)){
      const a=u.id*2.39,r=o.kind==='field'?2:1.15
      const approach=route(g,u,plain(o.x+sin(a)*r,o.z+cos(a)*r))
      const path=approach&&distance(approach.at(-1)||u,o)<(o.kind==='field'?3.3:2.35)?approach:route(g,u,o)
      if(!path||distance(path.at(-1)||u,o)>3.3)u.job=null
      else u.path=path
      u.timer=0;continue
    }
    u.angle=atan2(o.x-u.x,o.z-u.z)
    if(u.timer< -1.72){
     u.load=o.kind==='field'?'food':o.kind;u.amount=u.load==='food'?(g.tech?.rotation?10:6):u.load==='wood'?(g.tech?.saw?9:5):(g.tech?.quarry?8:4)
     u.timer=0
    }
   }
 }
 for(const j of g.jobs.slice()){
  if(j.area&&j.done<j.total){
   const k=floor(j.done/j.total*j.parts.length)
   const hands=g.folk.filter(o=>o.task===j.id&&o.hp!==0)
   if(hands.length&&hands.every(u=>!u.path.length&&u.areaPart===k&&u.areaJob===j.id&&u.areaRev===g.rev&&distance(u,j.parts[k])>3.2)){
    j.parts[k].skip=true;j.done=(k+1)*j.total/j.parts.length+1e-7
   }
  }
  if(j.done>=j.total)end(g,j,true)
  else if(g.contest&&!g.folk.some(u=>u.task===j.id&&u.hp!==0)){
    end(g,j,false)
    g.event={n:(g.event?.n||0)+1,msg:names[j.kind]+' abgebrochen. Der Bautrupp ist gefallen. Material erstattet.'}
  }
 }
}

// Run the village on a fixed clock, even when rendering is delayed. Discard
// suspended time and cap work after a long stall to avoid a catch-up spiral.
export function createClock(g,advanceStep=step){
 let last=null,debt=0
 return function advance(t,active,speed=1){
  if(!active||last===null){last=active?t:null;debt=0;return 0}
  debt+=clamp((t-last)/1000,0,2)*speed
  last=t
  const steps=floor(debt*60+1e-8)
  debt-=steps/60
  for(let i=0;i<steps;i++)advanceStep(g,1/60)
  return steps
 }
}






