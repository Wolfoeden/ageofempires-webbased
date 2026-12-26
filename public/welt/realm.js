import {bustle} from './alltag.js'
import {adorn} from '../tal/baukunst.js'
import {yards} from '../tal/hof.js'
import {copses,footpaths,meadow} from './haine.js'
import {ground,rng,radius,distance} from '../tal/world.js'
import {Mesh,rgb,stone,oak,ash,tint} from '../tal/mesh.js'
import {buildModel} from '../tal/town.js'
import {activity} from '../tal/life.js'
import {command,tools,route} from '../tal/sim.js'
import {hypot,abs,min,max,round,smooth,clamp} from './world.js'
export const X=4892,Z=3392,U=2.6
export const home={x:X-15,z:Z-1,d:132,p:.68,a:.32}
export const field={x:X+178,z:Z-148,d:101,p:.84,a:0}
export const local=p=>({x:(p.x-X)/U,z:(p.z-Z)/U})
export const project=(cam,g,p,dy=0)=>cam.project(X+p.x*U,(ground(g,p.x,p.z)+dy)*U,Z+p.z*U)
export const key='ff:reich:plateau:1'
// The terrain is personal to this valley. Replay an ordered history against
// the original height samples, once per renderer, including on restore.
export function syncLandscape(g,m){
 if(m.revision===g.rev)return
 m.revision=g.rev
 m.cuts=new Set(g.trees.filter(t=>t.cut).map(t=>t.seed??treeSeed(m,t)))
 const first=m.applied||0
 if(g.edits.length===first)return
 for(const e of g.edits.slice(first)){
  const x=X+e.x*U,z=Z+e.z*U
  for(let j=round(z/3)-5;j<=round(z/3)+5;j++)for(let i=round(x/3)-5;i<=round(x/3)+5;i++){
   const k=i+3072*j
   const f=1-smooth(1.7,4.7,hypot(i*3-x,j*3-z)/U)
   if(!f||m.wet[k])continue
   const a=m.y[k],delta=e.kind==='level'?e.y*U-a:e.dy*U*.56
   m.y[k]=clamp(a+delta*f,165,226)
  }
 }
 m.applied=g.edits.length
 for(const k of m.boxes.keys())if(k>96e8)m.boxes.delete(k)
 for(let j=33;j<38;j++)for(let i=49;i<54;i++){
  const box=m.boxes.get(i*96+j*960000)
  if(box){box[0]=min(164,box[0]);box[1]=max(227,box[1])}
 }
}
function treeSeed(m,t){
 const x=X+t.x*U,z=Z+t.z*U
 const i=Math.floor(x/96),j=Math.floor(z/96),n=j*96+i,b=m.trees[n]
 for(let k=0;k<b.length;k+=4)if(abs(i*96+b[k]*96/255-x)<.01&&abs(j*96+b[k+1]*96/255-z)<.01)return n*12345+k
}
export function attach(g,m){
 syncLandscape(g,m)
 g.surface=(x,z)=>m.height(X+x*U,Z+z*U)/U
 g.blocked=(x,z)=>m.wet[m.index(X+x*U,Z+z*U)]||Math.hypot(g.surface(x+1,z)-g.surface(x-1,z),g.surface(x,z+1)-g.surface(x,z-1))>.96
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
export function toWorld(m){
 const a=m.data
 for(let i=0;i<m.n;i+=7){
   a[i]=X+a[i]*U;a[i+1]=a[i+1]*U+.14;a[i+2]=Z+a[i+2]*U
   a[i+3]/=255;a[i+4]/=255;a[i+5]/=255;a[i+6]=-1-a[i+6]
 }
 return m.array.slice()
}
// Bake footprints and cast shadows into local ground coordinates. The texture
// follows the height surface and stays stationary during camera movement.
function groundLight(g,vertices){
 const n=1024,light=new Uint8Array(n*n*4),k=7
 const stamp=(x,z,r,channel,intensity)=>{
  x=n/2+k*x;z=n/2+k*z;r*=k
  for(let j=max(1,Math.floor(z-r));j<=min(n-2,z+r);j++)
   for(let i=max(1,Math.floor(x-r));i<=min(n-2,x+r);i++){
    const d=((i-x)**2+(j-z)**2)/(r*r),q=(j*n+i)*4+channel
    light[q]=max(light[q],intensity*(1-smooth(.22,1,d)))
   }
 }
 footpaths(g,stamp)
 for(const t of g.trees)if(!t.cut){
  stamp(t.x+t.h*.29,t.z-t.h*.18,t.h*.52,0,213)
 }
 const pts=new Float32Array(6),heights=new Float32Array(3)
 for(let a=0;a<vertices.length;a+=21){
  for(let j=0;j<3;j++){
   const h=a+j*7,x=vertices[h],z=vertices[h+2]
   const y=max(0,vertices[h+1]-ground(g,x,z)+.054)
   heights[j]=vertices[h+1]*U+.14
   pts[j*2]=512+k*(x+y*.92);pts[j*2+1]=512+k*(z-y*.55)
  }
  const x=pts[0],z=pts[1],b=pts[2],c=pts[3],d=pts[4],e=pts[5]
  const dx=b-x,dz=c-z,ex=d-x,ez=e-z,det=dx*ez-ex*dz
  if(abs(det)<.01)continue
  const x0=max(1,Math.ceil(min(x,b,d))),x1=min(1022,max(x,b,d)),z0=max(1,Math.ceil(min(z,c,e))),z1=min(1022,max(z,c,e))
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const u=((i-x)*ez-(j-z)*ex)/det,v=(dx*(j-z)-dz*(i-x))/det
   if(u>=0&&v>=0&&u+v<=1){
    const l=(j*n+i)*4,level=(heights[0]*(1-u-v)+heights[1]*u+heights[2]*v-164)*2.65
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
export function structures(g){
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
 for(const b of g.buildings){
  if(b.hp===0){
   const rnd=rng(b.id)
   m.at(b.x,ground(g,b.x,b.z),b.z)
   for(let j=0;j<7;j++)m.lump(rnd()*1.8-.9,.2,rnd()-.5,.42,.3,.38,ash,rnd)
  }else {buildModel(m,g,b);adorn(m,g,b)}
  m.finish(b.id,b.kind!=='field')
 }
 const r=rng(141)
 for(const s of g.sites){
  m.at(s.x,ground(g,s.x,s.z),s.z)
  for(let j=0;j<12;j++)m.lump(r()*2.9-1.45,.24,r()*2.9-1.45,.3+r()*.84,.32+r()*.98,.71,tint(stone,.62+.45*r()),r)
 }
 m.finish(0,false)
 yards(m,g)
 copses(m,g)
 m.finish()
 const shade=groundLight(g,m.array)
 meadow(m,g,shade)
 const mesh=toWorld(m);mesh.groups=groups;mesh.shade=shade
 return mesh
}
const live=new Mesh(9200)
export function actors(g,cam,battle,hidden){
 const s=local(cam)
 const data=battle?.units?.length?{...g,folk:g.folk.concat(battle.units.filter(u=>u.hp>0).map(u=>({
   x:(field.x-X)/U+u.x,z:(field.z-Z)/U+u.z,id:u.id+50000,enemy:u.team===1,kind:'knight',walk:g.time*8,thrust:battle.approach<=0,angle:(u.team?0:Math.PI)+(battle.approach<=0?(u.team?-1:1)*u.x*.064:0),path:u.move?[1]:[],timer:0
 })))}:g
 activity(live,data,{...s,w:150,h:150,scale:1,near:cam.d<89,hidden})
 const effects=cam.d<385?bustle(live,g,cam,hidden):null
 const result=toWorld(live)
 result.effects=effects
 return result
}
function screenRanges(mesh,c){
 const hidden=new Set(),ranges=[]
 if(c.d<230)for(const o of mesh.groups){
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
export function meshes(){
 let rev=-1,staticMesh,shade
 return (g,cam,battle)=>{
   if(!g||cam.d>3100||hypot(cam.x-X,cam.z-Z)>cam.d*1.62+370)return null
   if(rev!==g.rev){staticMesh=structures(g);shade=staticMesh.shade;rev=g.rev}
   const hidden=screenRanges(staticMesh,cam)
   return [staticMesh,cam.d<790?actors(g,cam,battle,hidden):null,shade]
 }
}
