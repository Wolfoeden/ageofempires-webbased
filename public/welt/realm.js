import {collect,expand} from './crowd.js'
import {bridgeModel} from './bruecken.js'
import {stronghold} from './burgen.js'
import {fordMarkers} from './wege.js'
import {clearGround} from './revier.js'
import {harborModel,wildModels} from './wildModel.js'
import {bustle} from './alltag.js'
import {adorn} from '../tal/baukunst.js'
import {yards} from '../tal/hof.js'
import {copses,footpaths,meadow} from './haine.js'
import {walkH,ground,rng,radius,distance} from '../tal/world.js'
import {Mesh,rgb,stone,oak,ash,tint} from '../tal/mesh.js'
import {buildModel} from '../tal/town.js'
import {activity} from '../tal/life.js'
import {command,tools,route} from '../tal/sim.js'
import {hypot,abs,min,max,round,smooth,clamp} from './world.js'
export const X=4892,Z=3392,U=2.6
export const home={x:X-15,z:Z-1,d:132,p:.68,a:.32}
export const field={x:X+178,z:Z-148,d:101,p:.84,a:0}
export const local=p=>({x:(p.x-X)/U,z:(p.z-Z)/U})
export const project=(cam,g,p,dy=0)=>cam.project(X+p.x*U,((p.kind==='boat'?ground:walkH)(g,p.x,p.z)+dy)*U,Z+p.z*U)
export const key='ff:reich:plateau:1'
// The terrain is personal to this valley. Replay an ordered history against
// the original height samples, once per renderer, including on restore.
export function syncLandscape(g,m){
 if(m.revision===g.rev&&m.enemyRev===g.rival?.rev)return
 m.enemyRev=g.rival?.rev
 m.revision=g.rev
 m.cuts=new Set(g.trees.filter(t=>t.cut).map(t=>t.seed??treeSeed(m,t)))
 clearGround(g,m)
 const first=m.applied||0
 if(g.edits.length===first)return
 for(const e of g.edits.slice(first)){
  const x=X+e.x*U,z=Z+e.z*U
  for(let j=round(z/3)-5;j<=round(z/3)+5;j++)for(let i=round(x/3)-5;i<=round(x/3)+5;i++){
   if(i<0||j<0||i>=3072||j>=2048)continue
   const k=i+3072*j
   const f=1-smooth(1.7,4.7,hypot(i*3-x,j*3-z)/U)
   if(!f||m.wet[k])continue
   const a=m.y[k],delta=e.kind==='level'?e.y*U-a:e.dy*U*.56
   const y=m.y[k]=clamp(a+delta*f,0,1139)
   // Tile boundaries share a sample. Expand all touched leaf bounds.
   for(let v=Math.floor((j-1)/32);v<=Math.floor(j/32);v++)
    for(let u=Math.floor((i-1)/32);u<=Math.floor(i/32);u++){
     const box=m.boxes.get(u*96+v*960000)
     if(box){box[0]=min(y-1,box[0]);box[1]=max(y+1,box[1])}
    }
  }
 }
 m.applied=g.edits.length
 for(const k of m.boxes.keys())if(k>96e8)m.boxes.delete(k)
}
function treeSeed(m,t){
 const x=X+t.x*U,z=Z+t.z*U
 const i=Math.floor(x/96),j=Math.floor(z/96),n=j*96+i,b=m.trees[n]
 for(let k=0;k<b.length;k+=4)if(abs(i*96+b[k]*96/255-x)<.01&&abs(j*96+b[k+1]*96/255-z)<.01)return n*12345+k
}
export function attach(g,m){
 syncLandscape(g,m)
 g.surface=(x,z)=>m.height(X+x*U,Z+z*U)/U
 g.water=g.wet=(x,z)=>!!m.wet[m.index(X+x*U,Z+z*U)]
 g.blocked=(x,z)=>g.water(x,z)||Math.hypot(g.surface(x+1,z)-g.surface(x-1,z),g.surface(x,z+1)-g.surface(x,z-1))>.96
 return g
}
export function found(m){
 const g=attach({version:1,next:1,time:0,stock:{food:230,wood:290,stone:175},buildings:[],folk:[],edits:[],trees:[],jobs:[],sites:[],rev:0},m)
 for(const [kind,x,z,a=0] of [['keep',-10,-9,0],['mill',-19,4,.28],['house',0,-4,.59],['house',6,7,-.38],['house',9,-7,.14],['field',-20,12,.18],['field',-12,10,.18],['well',2,3],['stall',-4,5,.31],['stall',-1,0,-.24]]){
   g.buildings.push({id:g.next++,kind,x,z,a})
 }
 for(const [x,z] of [[17,-10],[21,-16],[-26,-9],[30,6]])g.sites.push({kind:'stone',x,z,id:g.next++})
 for(let j=33;j<38;j++)for(let i=49;i<54;i++){
  const t=m.trees[j*96+i]
  for(let k=0;k<t.length;k+=4){
   const {x,z}=local({x:i*96+t[k]*96/255,z:j*96+t[k+1]*96/255})
   if(abs(x)>64||abs(z)>64||g.blocked(round(x),round(z)))continue
   g.trees.push({x,z,seed:(j*96+i)*12345+k,id:g.next++,kind:'wood',h:(t[k+2]&127)*.25/U})
  }
 }
 g.trees.sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))
 const sites=[g.buildings[5],g.buildings[6],g.trees[0],g.trees[2],g.sites[0],g.sites[2],g.buildings[6],g.trees[4]]
 for(let i=0;i<10;i++){
   const k=i>=8
   g.folk.push({id:g.next++,x:k?7+i-8:-8+i*1.35,z:k?2:1+(i%2),kind:k?'knight':'worker',angle:0,walk:0,job:sites[i]?.id||null,task:null,path:[],timer:0})
 }
 return g
}
export function freeSite(g,kind){
 const sites=(kind==='food'?g.buildings.filter(b=>b.kind==='field'):kind==='wood'?g.trees.filter(o=>!o.cut):g.sites)
 return sites.slice(0,12).sort((a,b)=>g.folk.filter(o=>o.job===a.id).length-g.folk.filter(o=>o.job===b.id).length)[0]
}
export function assign(g,ids,kind){
 let n=0
 for(const id of ids){
  const site=freeSite(g,kind)
  if(site)n+=command(g,[id],site,site)
 }
 return n
}
export function toWorld(m,borrow=false){
 const a=m.data
 for(let i=0;i<m.n;i+=7){
   a[i]=X+a[i]*U;a[i+1]=a[i+1]*U+.14;a[i+2]=Z+a[i+2]*U
   a[i+3]/=255;a[i+4]/=255;a[i+5]/=255;a[i+6]=-1-a[i+6]
 }
 return borrow?m.array:m.array.slice()
}
// Bake footprints and cast shadows into local ground coordinates. The texture
// follows the height surface and stays stationary during camera movement.
function groundLight(g,vertices,focus){
 const n=1024,light=new Uint8Array(n*n*4),k=7
 const ox=focus.x,oz=focus.z,h=ground(g,ox,oz)*U
 light.center=[X+ox*U,h,Z+oz*U]
 const stamp=(x,z,r,channel,intensity)=>{
  x=n/2+k*x;z=n/2+k*z;r*=k
  for(let j=max(1,Math.floor(z-r));j<=min(n-2,z+r);j++)
   for(let i=max(1,Math.floor(x-r));i<=min(n-2,x+r);i++){
    const d=((i-x)**2+(j-z)**2)/(r*r),q=(j*n+i)*4+channel
    light[q]=max(light[q],intensity*(1-smooth(.22,1,d)))
   }
 }
 const relative=b=>({...b,x:b.x-ox,z:b.z-oz})
 footpaths({buildings:g.buildings.concat(g.rival?.buildings||[]).map(relative),sites:g.sites.concat(g.rival?.sites||[]).map(relative)},stamp,focus.village)
 for(const t of g.trees)if(!t.cut){
  stamp(t.x-ox+t.h*.29,t.z-oz-t.h*.18,t.h*.52,0,213)
 }
 const pts=new Float32Array(6),heights=new Float32Array(3)
 for(let a=0;a<vertices.length;a+=21){
  if(abs(vertices[a]-ox)>102||abs(vertices[a+2]-oz)>102)continue
  for(let j=0;j<3;j++){
   const h=a+j*7,x=vertices[h],z=vertices[h+2]
   const y=max(0,vertices[h+1]-ground(g,x,z)+.054)
   heights[j]=vertices[h+1]*U+.14
   pts[j*2]=512+k*(x-ox+y*.92);pts[j*2+1]=512+k*(z-oz-y*.55)
  }
  const x=pts[0],z=pts[1],b=pts[2],c=pts[3],d=pts[4],e=pts[5]
  const dx=b-x,dz=c-z,ex=d-x,ez=e-z,det=dx*ez-ex*dz
  if(abs(det)<.01)continue
  const x0=max(1,Math.ceil(min(x,b,d))),x1=min(1022,max(x,b,d)),z0=max(1,Math.ceil(min(z,c,e))),z1=min(1022,max(z,c,e))
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const u=((i-x)*ez-(j-z)*ex)/det,v=(dx*(j-z)-dz*(i-x))/det
   if(u>=0&&v>=0&&u+v<=1){
    const l=(j*n+i)*4,level=(heights[0]*(1-u-v)+heights[1]*u+heights[2]*v-h+29)*2.65
    light[l]=250
    light[l+2]=max(light[l+2],min(255,level))
   }
  }
 }
 for(const stride of [4,4096]){
   const src=light.slice()
   for(let i=8192;i<light.length-8192;i+=4)light[i]=(src[i-2*stride]+4*src[i-stride]+6*src[i]+4*src[i+stride]+src[i+2*stride])>>4
 }
 return light
}
export function structures(g,focus={x:0,z:0,village:true}){
 const m=new Mesh(115000),groups=[]
 let start=0
 // Delimit each object once. Nearby roofs, branches and haystacks can
 // then be cut away as complete objects, without clipping individual faces.
 m.finish=(id=0,solid=true)=>{
  if(m.n===start)return
  const p=m.data
  let l=Infinity,r=-Infinity,a=Infinity,b=-Infinity,u=Infinity,v=-Infinity
  for(let i=start;i<m.n;i+=7){
   l=min(l,p[i]);r=max(r,p[i]);a=min(a,p[i+1]);b=max(b,p[i+1]);u=min(u,p[i+2]);v=max(v,p[i+2])
  }
  groups.push({solid,id,start,end:m.n,x:X+(r+l)*U*.5,y:(a+b)*U*.5,z:Z+(u+v)*U*.5,
   width:(r-l)*U*.5,height:(b-a)*U*.5,depth:(v-u)*U*.5,r:U*.5*hypot(r-l,b-a,v-u)})
  start=m.n
 }
 for(const b of g.buildings.concat(g.rival?.buildings||[])){
  const estate=b.enemy?{...g,tech:{yard:b.yard}}:g
  if(b.hp===0){
   const rnd=rng(b.id)
   m.at(b.x,ground(g,b.x,b.z),b.z)
   for(let j=0;j<7;j++)m.lump(rnd()*1.8-.9,.2,rnd()-.5,.42,.3,.38,ash,rnd)
  }else if(b.kind==='harbor')harborModel(m,g,b)
  else if(b.kind==='bridge')bridgeModel(m,g,b)
  else if(!stronghold(m,estate,b)){buildModel(m,estate,b);adorn(m,estate,b)}
  if(b.enemy)for(let k=start;k<m.n;k+=7)if(m.data[k+5]>m.data[k+3]*1.23){
   const f=m.data[k+5];m.data[k+3]=f*1.14;m.data[k+4]=f*.38;m.data[k+5]=f*.31
  }
  m.finish(b.id,b.kind!=='field')
 }
 const r=rng(141)
 for(const s of g.sites.concat(g.rival?.sites||[])){
  m.at(s.x,ground(g,s.x,s.z),s.z)
  for(let j=0;j<12;j++)m.lump(r()*2.9-1.45,.24,r()*2.9-1.45,.3+r()*.84,.32+r()*.98,.71,tint(stone,.62+.45*r()),r)
 }
 m.finish(0,false)
 yards(m,g)
 copses(m,g)
 m.finish()
 fordMarkers(m,g)
 m.finish(0,false)
 const shade=groundLight(g,m.array,focus)
 if(focus.village)meadow(m,g,shade,focus)
 const mesh=toWorld(m);mesh.groups=groups;mesh.shade=shade
 return mesh
}
const live=new Mesh(9200)
export function actors(g,cam,battle,hidden){
 const s=local(cam)
 const data=g.rival?{...g,folk:g.folk.concat(g.rival.folk),jobs:g.jobs.concat(g.rival.jobs),shots:g.shots.concat(g.rival.shots)}:battle?.units?.length?{...g,folk:g.folk.concat(battle.units.filter(u=>u.hp>0).map(u=>({
   x:(field.x-X)/U+u.x,z:(field.z-Z)/U+u.z,id:u.id+50000,enemy:u.team===1,kind:'knight',walk:g.time*8,thrust:battle.approach<=0,angle:(u.team?0:Math.PI)+(battle.approach<=0?(u.team?-1:1)*u.x*.064:0),path:u.move?[1]:[],timer:0
 })))}:g
 const {detail,batches}=collect(g,cam,data.folk,cam.instanced)
 const near=o=>abs(o.x-s.x)<cam.d*1.25+32&&abs(o.z-s.z)<cam.d*1.25+32
 const buildings=g.buildings.filter((b,i)=>!i||near(b))
 const close={...data,buildings,folk:detail}
 if(data.raid){
  const foes=data.raid.foes.filter(o=>o.hp!==0&&near(o))
  const extra=collect(g,cam,foes,cam.instanced)
  for(const [mesh,poses] of extra.batches){
   const dest=batches.get(mesh)
   if(dest){for(const value of poses)dest.push(value)}
   else batches.set(mesh,poses)
  }
  close.raid={...data.raid,foes:extra.detail}
 }
 if(data.shots?.length){
  // Stable order keeps the same projectiles visible throughout their arc.
  const limit=cam.tier>=2?40:88
  close.shots=[]
  for(const shot of data.shots){
   if(g.time-shot.start>shot.seconds||g.time<shot.start)continue
   if(!near(shot)&&!near({x:shot.tx,z:shot.tz}))continue
   close.shots.push(shot)
   if(close.shots.length>=limit)break
  }
 }
 activity(live,close,{...s,w:150,h:150,scale:1,near:cam.d<89,hidden})
 const effects=cam.d<((cam.tier||0)>1?100:230)?bustle(live,close,cam,hidden):null
 if(!cam.instanced)expand(batches,live)
 if(g.wild)wildModels(live,g,cam)
 const result=toWorld(live,true)
 if(cam.instanced)result.batches=batches
 result.effects=effects
 return result
}
function screenRanges(mesh,c){
 const hidden=new Set(),ranges=[]
 if(c.d<1200)for(const o of mesh.groups){
  const x=o.x-c.ex,y=o.y-c.ey,z=o.z-c.ez,d=x*c.fx+z*c.fz-c.k*y
  if(d<-o.r||abs(x*c.cx+z*c.cz)>c.rx*d+o.r*(1+c.rx)||abs(x*c.ux+z*c.uz+c.l*y)>c.ry*d+o.r*(1+c.ry))continue
  if(o.solid&&c.d<49&&d<c.d*.78&&o.height>1.3){
    let lo=0,hi=c.d*.89
    for(const [a,b,r] of [[x,c.fx,o.width],[y,-c.k,o.height],[z,c.fz,o.depth]]){
     if(abs(b)<1e-6){if(abs(a)>r)hi=-1;continue}
     const t=a/b,span=r/abs(b)
     lo=max(lo,t-span);hi=min(hi,t+span)
    }
    if(hi>lo){if(o.id)hidden.add(o.id);continue}
  }
  if(ranges.at(-1)===o.start)ranges[ranges.length-1]=o.end
  else ranges.push(o.start,o.end)
 }
 else ranges.push(0,mesh.length)
 mesh.ranges=ranges
 return hidden
}
export function meshes(model,wake){
 let rev=-1,staticMesh,shade,focus,worker,busy=false,failed=false
 const tasks=new Map()
 let token=0
 function fallback(){
   worker?.terminate();worker=null;failed=true;busy=false;rev=-1;wake()
   for(const done of tasks.values())done(null)
   tasks.clear()
 }
 function refresh(g){
   if(busy)return
   if(model&&!failed&&typeof Worker!=='undefined'){
     try{
       if(!worker){
         worker=new Worker(new URL('./mason.js',import.meta.url),{type:'module'})
         worker.onerror=fallback
         worker.onmessage=({data})=>{
           if(data.token){
            const done=tasks.get(data.token)
            tasks.delete(data.token)
            done?.(data.result)
            return
           }
           staticMesh=data.mesh;shade=data.shade
           staticMesh.groups=data.groups;shade.center=data.center
           busy=false;wake()
         }
         const {y,wet,boxes,trees,applied}=model
         worker.postMessage({model:{y,wet,boxes,trees},applied})
       }
       const town=({buildings,sites,trees,rev})=>({buildings,sites,trees,rev})
       const state={...town(g),edits:g.edits,contest:g.contest,tech:g.tech,rival:g.rival&&town(g.rival)}
       worker.postMessage({state,focus})
       busy=true;rev=g.rev
       return
     }catch{fallback()}
   }
   staticMesh=structures(g,focus);shade=staticMesh.shade;rev=g.rev
 }
 function draw(g,cam,battle){
   if(!g||cam.d>3100)return null
   const here=local(cam)
   if(!focus||cam.d<550&&distance(here,focus)>63){
    let best=55,spot
    for(const b of g.buildings.concat(g.rival?.buildings||[])){
     const d=distance(here,b)
     if(b.kind==='keep'&&d<54){spot={x:b.x+10,z:b.z+9,village:true};break}
     if(d<best){best=d;spot=b}
    }
    if(!focus||spot&&distance(spot,focus)>29){focus=spot||{x:0,z:0,village:!g.contest};rev=-1}
   }
   if(rev!==g.rev)refresh(g)
   if(!staticMesh)return null
   const hidden=screenRanges(staticMesh,cam)
   return [staticMesh,cam.d<790?actors(g,cam,battle,hidden):null,shade]
 }
 draw.submit=(job,done)=>{
   if(!worker||job.rev!==rev)return false
   worker.postMessage({job,token:++token})
   tasks.set(token,done)
   return true
 }
 return draw
}
