import {sin,cos,hypot,sqrt,abs,min,max,PI,atan2,floor,round,rng,clamp,smooth,ground,walkH,radius,plain,bridge,shore,distance,fortR,segment,roadDist} from './world.js'
export const tools={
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
export const names={pike:'Speerträger',guard:'Schwertkämpfer',archer:'Bogenschütze',bow:'Armbrustschütze',rider:'Reiter',monk:'Priester',catapult:'Katapult',treb:'Tribok',worker:'Bauer',knight:'Ritter',mill:'Windmühle',keep:'Falkenfurt',stall:'Marktstand',wood:'Wald',stone:'Steinbruch',well:'Dorfbrunnen',church:'Kirche',...Object.fromEntries(Object.entries(tools).map(([k,v])=>[k,v.name]))}
export const lookup=(g,id)=>g.buildings.find(o=>o.id===id)||g.sites.find(o=>o.id===id)||g.trees.find(o=>o.id===id&&!o.cut)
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
 const list=g.folk.filter(u=>ids.includes(u.id)&&!u.task&&!u.deployed&&!u.setup&&u.hp!==0)
 let count=0
 list.forEach((u,i)=>{
   const w=formation==='line'?min(8,list.length):Math.ceil(sqrt(list.length))
   const lx=i%w-(min(w,list.length-floor(i/w)*w)-1)*.5
   const goal=site?site:formation==='wedge'?plain(p.x+(i%2?1:-1)*Math.ceil(i*.5)*1.34,p.z+Math.ceil(i*.5)*1.34):plain(p.x+1.23*lx,p.z+1.28*floor(i/w))
   if(site&&u.kind!=='worker'||!go(g,u,goal))return
   if(u.load)g.stock[u.load]+=u.amount
   u.auto=false;u.target=null;u.load=null;u.job=site?.id||null;u.timer=site?1.64:0;count++
 })
 return count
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
 if(arc&&len<2)return fail('Wähle zwei verschiedene Enden.')
 const earth=['level','raise','cut'].includes(kind)
 let target
 if(kind==='clear'){
  target=g.trees.find(o=>!o.cut&&distance(o,a)<1.46)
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
   if(abs(p.x)>65||abs(p.z)>65)return fail(g.blocked?'Außerhalb deines Baugebiets.':'Zu nah am Talrand.')
   if(!g.blocked&&bridge(p.x,p.z))return fail('Die Brücke muss begehbar bleiben.')
   const r=earth?(g.surface?4.7:3.1):kind==='wall'?.52:kind==='clear'?0:radius[kind]
   if(g.blocked&&!earth&&kind!=='wall'&&g.blocked(round(p.x),round(p.z)))return fail('Zu steil oder nicht begehbar.')
   if(!g.blocked&&!['wall','clear'].includes(kind)&&shore(p.x,p.z)<r+.4)return fail('Halte Abstand zum Ufer.')
   if(earth&&g.surface){
    const y=ground(g,p.x,p.z)*2.6
    if(y<168||y>222)return fail('Hier endet das bearbeitbare Gelände.')
   }
   if(g.surface&&p.z>=-4-r&&p.z<=.5+r&&abs(p.x+10)<5+r&&kind!=='clear')return fail('Lass Platz für den Burghof.')
   if(kind!=='clear'){
    if(g.buildings.some(o=>distance(p,o)<radius[o.kind]+r-(o.kind==='wall'&&kind==='wall'?.95:0)))return fail('Hier steht schon ein Bauwerk.')
    if(g.surface&&kind!=='wall'&&g.sites.some(o=>distance(o,p)<r+1.3))return fail('Halte Abstand zum Steinbruch.')
    if(kind!=='wall'&&!earth&&g.trees.some(o=>!o.cut&&distance(o,p)<r+.44))return fail('Rode erst die Bäume.')
    if(!earth&&kind!=='wall'){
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
 const selected=g.folk.filter(u=>u.kind==='worker'&&ids.includes(u.id))
 const hands=(selected.length?selected:g.folk.filter(u=>u.kind==='worker')).filter(u=>!u.task).sort((l,r)=>distance(l,a)-distance(r,a))
 const id=g.next++,crew=[]
 for(const u of hands){
  const spot=parts[min(parts.length-1,crew.length)]
  const offset=crew.length*2.39
  const to=parts.length===1?plain(spot.x+sin(offset)*1.15,spot.z+cos(offset)*1.15):spot
  const path=route(g,u,to)
  if(!path||kind!=='wall'&&distance(path.at(-1)||u,spot)>3.2)continue
  u.path=path;u.rev=g.rev
  u.task=id;crew.push(u.id)
  if(crew.length>=min(5,parts.length+2))break
 }
 if(!crew.length)return 'Kein freier Bauer kann diese Stelle erreichen.'
 for(const k in cost)g.stock[k]-=cost[k]
 g.jobs.push({...work,id,crew,done:0,total:kind==='wall'?2.15*parts.length:radius[kind]&&kind!=='field'?16:8})
 return ''
}
function end(g,j,ok){
 g.jobs=g.jobs.filter(o=>o!==j)
 if(ok){
   const {kind,a}=j
   if(g.surface)g.finished=kind
   if(kind==='clear'){
    const o=lookup(g,j.target);if(o)o.cut=true
    g.stock.wood+=32
   }else if(['level','raise','cut'].includes(kind)){
    g.edits.push({kind,x:a.x,z:a.z,y:ground(g,a.x,a.z),dy:kind==='raise'?1.72:-1.72})
   }else{
    for(const p of j.parts){
      g.buildings.push({...p,id:g.next++})
      if(kind==='wall')for(const o of g.trees)if(!o.cut&&distance(o,p)<1.25)o.cut=true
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
    if(g.surface&&u.job&&!lookup(g,u.job))u.job=g.trees.find(t=>!t.cut)?.id||null
    if(j.kind==='field'&&ok&&u.id===j.crew[0])u.job=g.buildings.at(-1).id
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
 const p=u.path[0],d=distance(u,p)
 if(!d){u.path.shift();return}
 const slope=clamp((walkH(g,p.x,p.z)-walkH(g,u.x,u.z))/d,0,1.3)
 const speed=(u.speed|| (u.kind==='knight'?3.76:2.73))*(!g.blocked&&roadDist(u.x,u.z)<.25?1.26:1)/(1+.58*slope)
 const f=min(1,speed*dt/d)
 u.angle=atan2(p.x-u.x,p.z-u.z)
 u.walk+=f*d*3.18;u.x+=(p.x-u.x)*f;u.z+=(p.z-u.z)*f
 if(f===1)u.path.shift()
}
export function step(g,dt){
 g.time+=dt
 for(const u of g.folk){
   if(u.hp===0)continue
   if(u.path.length){
     if(u.rev!==g.rev){const end=u.path.at(-1);u.path=route(g,u,end)||[];u.rev=g.rev}
     if(u.path.length){walk(g,u,dt);continue}
   }
   if(u.task){
    const j=g.jobs.find(j=>j.id===u.task)
    if(!j){u.task=null;continue}
    const k=min(j.parts.length-1,floor(j.done/j.total*j.parts.length)),p=j.parts[k]
    if(distance(u,p)>3.2&&j.kind!=='wall'&&u.working===j.id){
     if(u.rev!==g.rev)go(g,u,p)
     continue
    }
    if(u.at!==k||u.working!==j.id){
      u.at=k;u.working=j.id
      if(distance(u,p)>2.6&&go(g,u,p))continue
    }
    u.angle=atan2(p.x-u.x,p.z-u.z);j.done+=dt
    continue
   }
   if(!u.job&&!u.load)continue
   if(u.load){
     const barn={x:-.6,z:5.7}
     if(distance(u,barn)>2.4){if(!go(g,u,barn))u.load=null;continue}
     g.stock[u.load]+=u.amount;u.load=null;u.timer=0
   }
   const o=lookup(g,u.job)
   if(!o){u.job=null;continue}
   u.timer-=dt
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
 for(const j of g.jobs.slice())if(j.done>=j.total)end(g,j,true)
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






