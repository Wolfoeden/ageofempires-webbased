// Playable coordinates use the original village as their origin. The mirrored
// landscape beyond these bounds is a backdrop, never part of a path.
import {openSpan,bridgeHit} from './bruecken.js'
import {radius,rng,smooth,clamp} from '../tal/world.js'
import {oak,stone,tint,cream} from '../tal/mesh.js'
const {abs,ceil,round,hypot,min,max}=Math
const X=4892,Z=3392,U=2.6
export const inside=(p,r=0)=>p&&p.x>=-X/U+r&&p.x<=(9213-X)/U-r&&p.z>=-Z/U+r&&p.z<=(6141-Z)/U-r
const span=([ax,az,bx,bz])=>({ax,az,bx,bz,x:(ax+bx)/2,z:(az+bz)/2})
// Naturally clear meadows, clockwise from the north.
export const camps=[[-190,-415],[390,-495],[1000,-60],[600,320],[140,650],[-570,690],[-1180,290],[-890,-260]].map(([x,z])=>({x,z}))
export const ramps=[[12,-176,126,-137],[10,96,124,54],[-193,25,-91,-46]].map(span)
export const fords=[
 [-570,-428,-533,-428],
 [-700,-544,-700,-514],
 [-355,-264,-355,-233],
 [-152,-137,-152,-93],
 [-339,80,-281,80],
 [38,-230,38,-208],
 [130,214,130,252],
 [488,-382,515,-382],
 [695,-612,722,-612],
 [426,449,507,449],
 [218,772,281,772]
].map(span)
export function ford(x,z){
 for(const f of fords)if(abs(x-f.x)<=abs(f.ax-f.x)+4&&abs(z-f.z)<=abs(f.az-f.z)+4)return true
 return false
}
// Cut three gently curved passes into the cliffs. The centre supports several
// ranks abreast, with a much steeper bank on either side. Modify the height
// samples themselves before the terrain renderer computes culling bounds.
export function passes(y,wet){
 const height=(x,z)=>y[round((X+x*U)/3)+3072*round((Z+z*U)/3)]
 const paths=ramps.map(({ax,az,bx,bz})=>{
   const dx=bx-ax,dz=bz-az,d=hypot(dx,dz),a=height(ax,az),b=height(bx,bz)
   return (x,z,h)=>{
     const p=((x-ax)*dx+(z-az)*dz)/d,t=clamp(p/d)
     if(p< -11||p>d+11)return h
     const offset=((z-az)*dx-(x-ax)*dz)/d-3.1*Math.sin(t*2*Math.PI)-(az< -100?6.6*Math.sin(t*Math.PI):0)
     const edge=smooth((15-abs(offset))/9)*smooth((11+min(0,p,d-p))/11)
     // Ease only the ends to keep the middle of the climb below 48%.
     const rise=t<.07?t*t/.14:t>.93?.93-(1-t)**2/.14:t-.035
     return h+edge*(a+(b-a)*rise/.93-h)
   }
 })
 for(const c of camps){
   const a=round((X+c.x*U)/3),b=round((Z+c.z*U)/3),h=round(height(c.x,c.z)*8)/8
   for(let j=b-43;j<=b+43;j++)for(let i=a-43;i<=a+43;i++){
     const k=i+j*3072,d=hypot((i*3-X)/U-c.x,(j*3-Z)/U-c.z)
     if(d<48&&!wet[k])y[k]=round((y[k]+(h-y[k])*smooth((48-d)/13))*40)/40
   }
 }
 for(let i=1420;i<=1790;i++)for(let j=921;j<=1280;j++){
   const k=i+j*3072
   if(wet[k])continue
   const x=(i*3-X)/U,z=(j*3-Z)/U
   let h=y[k]
   for(const path of paths)h=path(x,z,h)
   y[k]=round(h*40)/40
 }
}
// Two lines of pale bollards and scattered gravel mark the passable water.
export function fordMarkers(m,g){
 if(!g.water)return
 const rand=rng(182),bridges=g.buildings.concat(g.rival?.buildings||[]).filter(o=>o.kind==='bridge'&&o.hp!==0)
 for(const {ax,az,bx,bz} of fords){
   const n=ceil(hypot(bx-ax,bz-az)/3.2)
   for(let j=0;j<=n;j++){
     const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n
     for(const side of [-1,1]){
       const u=x+(ax===bx?side*3.9:0),v=z+(az===bz?side*3.9:0)
       if(bridges.some(b=>bridgeHit(b,{x:u,z:v},.52)))continue
       m.at(u,g.surface(u,v),v)
       m.mat=4
       const h=j&&j<n?.62:1.75
       m.box(0,-.55,0,.24,h+.55,.24,oak)
       m.box(0,h-.19,0,.25,.14,.25,cream)
     }
     m.mat=0
     for(let i=0;i<4;i++){
       const t=rand()*6.5-3.25,u=x+(ax===bx?t:rand()),v=z+(az===bz?t:rand())
       if(bridges.some(b=>bridgeHit(b,{x:u,z:v},.52)))continue
       m.at(u,g.surface(u,v),v)
       m.lump(0,-.12,0,.56,.14+.14*rand(),.43,tint(stone,.84+rand()*.45),rand,4)
     }
   }
   m.finish(0,false)
 }
}

// Cache only terrain samples touched by orders. A full grid would spend tens
// of megabytes on empty wilderness on every phone and every room request.
const cache=new WeakMap()
const key=(x,z)=>x+z*4096
function navigation(g){
 let v=cache.get(g)
 if(!v||v.edits!==g.edits.length){
   v={edits:g.edits.length,pages:new Map(),rev:-1,rival:-1}
   cache.set(g,v)
 }
 if(v.rev!==g.rev||v.rival!==g.rival?.rev){
   v.rev=g.rev;v.rival=g.rival?.rev
   v.walls=new Set();v.decks=new Set();v.trails=[]
   for(const b of [...g.buildings,...(g.rival?.buildings||[])]){
    if(b.hp===0||b.kind==='field')continue
    if(b.kind==='bridge'){openSpan(b,(x,z)=>v.decks.add(key(x,z)));continue}
    const r=b.kind==='wall'?max(1.05,(b.w||1.8)*.5+.45):(radius[b.kind]||1.1)+.16
    for(let i=ceil(b.x-r);i<=b.x+r;i++)for(let j=ceil(b.z-r);j<=b.z+r;j++){
     if((i-b.x)**2+(j-b.z)**2<=r*r)v.walls.add(key(i,j))
    }
   }
 }
 const {pages,walls,decks}=v
 function clear(x,z){
   if(x< -1881||x>1661||z< -1304||z>1057||walls.has(key(x,z)))return false
   if(decks.size&&decks.has(key(x,z)))return true
   const chunk=(x>>5)+(z>>5)*128
   let map=pages.get(chunk)
   if(!map)pages.set(chunk,map=new Uint8Array(1024))
   const i=(x&31)+(z&31)*32
   if(!map[i])map[i]=g.blocked(x,z)&&!(g.water?.(x,z)&&ford(x,z))?2:1
   return map[i]===1
 }
 function near(p){
   const x=round(p.x),z=round(p.z)
   if(clear(x,z))return {x,z}
   let best=9.01,result
   for(let i=x-9;i<=x+9;i++)for(let j=z-9;j<=z+9;j++){
     const d=(i-p.x)**2+(j-p.z)**2
     if(d<best*best&&clear(i,j)){best=Math.sqrt(d);result={x:i,z:j}}
   }
   return result
 }
 // Traverse each intersected cell. At a grid corner both side cells must
 // be open, otherwise smoothing a diagonal could slip through two walls.
 function line(x,z,a,b){
   const dx=abs(a-x),dz=abs(b-z),sx=Math.sign(a-x),sz=Math.sign(b-z)
   let tx=dz,tz=dx
   while(x!==a||z!==b){
     if(tx===tz){
       if(!clear(x+sx,z)||!clear(x,z+sz))return false
       x+=sx;z+=sz;tx+=2*dz;tz+=2*dx
     }else if(tx<tz){x+=sx;tx+=2*dz}
     else {z+=sz;tz+=2*dx}
     if(!clear(x,z))return false
   }
   return true
 }
 return {near,line,trails:v.trails}
}
const dirs=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
// Two searches meet across the valley. Starting from both sides of a
// cliff keeps the search from spending its entire budget against one face.
function frontier(target){
 const nodes=new Map(),heap=[]
 function push(x,z,d,prev){
   const id=key(x,z),last=nodes.get(id)
   if(last&&last.d<=d)return
   const dx=abs(x-target.x),dz=abs(z-target.z),weight=max(dx,dz)+min(dx,dz)*.414
   const node={x,z,d,prev,cost:d+weight*1.35}
   nodes.set(id,node)
   let i=heap.length
   while(i){
     const j=(i-1)>>1
     if(heap[j].cost<=node.cost)break
     heap[i]=heap[j];i=j
   }
   heap[i]=node
 }
 function pop(){
   while(heap.length){
     const node=heap[0],tail=heap.pop()
     if(heap.length){
       let i=0
       for(let j=1;j<heap.length;j=i*2+1){
         if(j+1<heap.length&&heap[j+1].cost<heap[j].cost)j++
         if(heap[j].cost>=tail.cost)break
         heap[i]=heap[j];i=j
       }
       heap[i]=tail
     }
     if(nodes.get(key(node.x,node.z))===node)return node
   }
 }
 return {nodes,push,pop}
}
function connect(nav,a,b){
 const chain=[],result=[]
 for(let p=a;p;p=p.prev)chain.push({x:p.x,z:p.z})
 chain.reverse()
 for(let p=b.prev;p;p=p.prev)chain.push({x:p.x,z:p.z})
 let q=chain[0]
 for(let i=1;i<chain.length;i++){
   // Verify long straight stretches in logarithmic probes rather than
   // walking the same prefix once per crossed cell. Every accepted segment
   // still goes through the full diagonal and obstruction check.
   let jump=1
   while(i+jump<chain.length&&nav.line(q.x,q.z,chain[i+jump].x,chain[i+jump].z)){
    i+=jump;jump*=2
   }
   for(jump>>=1;jump;jump>>=1){
    const t=chain[i+jump]
    if(t&&nav.line(q.x,q.z,t.x,t.z))i+=jump
   }
   result.push(q=chain[i])
 }
 return result
}
function search(nav,a,b,stride,budget){
 const front=frontier(b),back=frontier(a)
 const A=round(a.x/stride)*stride,B=round(a.z/stride)*stride,C=round(b.x/stride)*stride,D=round(b.z/stride)*stride
 const fine=(x,z)=>stride>1&&(max(abs(x-A),abs(z-B))<stride*2||max(abs(x-C),abs(z-D))<stride*2)
 front.push(a.x,a.z,0,null)
 back.push(b.x,b.z,0,null)
 while(budget-->0){
   const forward=budget%2,side=forward?front:back,other=forward?back:front,node=side.pop()
   if(!node)break
   const {x,z,d}=node
   const there=other.nodes.get(key(x,z))
   if(there)return forward?connect(nav,node,there):connect(nav,there,node)
   // Fine detail at both ends handles village streets. Travel across open
   // country uses a coarser lattice with the exact same collision checks.
   const near=fine(x,z)
   const step=near?1:stride
   for(let i=0;i<8;i++){
     const [dx,dz]=dirs[i],u=x+dx*step,v=z+dz*step
     if(near&&!fine(u,v)&&(u%stride||v%stride))continue
     const cost=d+step*(i<4?1:1.414),last=side.nodes.get(key(u,v))
     if(last&&last.d<=cost)continue
     if(nav.line(x,z,u,v))side.push(u,v,cost,node)
   }
 }
 return null
}
export function march(g,u,p){
 if(!inside(p)||!Number.isFinite(u?.x)||!Number.isFinite(u?.z))return null
 const nav=navigation(g),a=nav.near(u),b=nav.near(p)
 if(!a||!b)return null
 const join=(p,q)=>nav.line(p.x,p.z,q.x,q.z)
 if(join(a,b))return [b]
 const length=max(abs(a.x-b.x),abs(a.z-b.z))
 if(length>20){
   // A column usually shares its long middle section. Recheck both
   // approaches for each member so a wall still separates nearby orders.
   for(const path of nav.trails){
     const last=path.length-1,span=Math.min(32,length*.32)
     if(abs(path[0].x-a.x)+abs(path[0].z-a.z)>span||abs(path[last].x-b.x)+abs(path[last].z-b.z)>span)continue
     // A flank can join one bend later or split one bend earlier.
     let i=join(a,path[1])?1:join(a,path[0])?0:-1
     if(i<0)continue
     const j=join(path[last-1],b)?last-1:join(path[last],b)?last:-1
     if(j>=i)return [...path.slice(i,j+1),b]
   }
 }
 const path=(length<112&&search(nav,a,b,1,6500))||search(nav,a,b,6,32000)||search(nav,a,b,3,20000)
 if(path&&length>20){
   nav.trails.unshift([a,...path])
   if(nav.trails.length>72)nav.trails.pop()
 }
 return path
}
