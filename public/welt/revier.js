import {woodland} from './waldrand.js'
import {radius,distance} from '../tal/world.js'
import {inside,camps,ramps} from './wege.js'

// Keep the plateau, the three entrances and the starting clearings free. At
// home the few lumber sites assigned to existing villagers remain in place.
export const summit={x:90,z:-36,r:31}
function cleared(g,p){
 if(distance(p,summit)<45)return true
 if(g.contest&&camps.some(c=>distance(p,c)<32))return true
 for(const a of ramps){
  const u=a.bx-a.ax,v=a.bz-a.az
  const t=Math.max(0,Math.min(1,((p.x-a.ax)*u+(p.z-a.az)*v)/(u*u+v*v)))
  if(Math.hypot(p.x-a.ax-u*t,p.z-a.az-v*t)<12)return true
 }
 return false
}
// Index the individual terrain trees lazily. Neither saved games nor
// multiplayer packets should contain half a million scenery instances.
export function clearGround(g,m){
 const cuts=m.cuts,byCell=new Map()
 const add=(p,r)=>{
  const x=4892+p.x*2.6,z=3392+p.z*2.6
  for(let i=Math.max(0,Math.floor((x-r*2.6)/96));i<=Math.min(95,Math.floor((x+r*2.6)/96));i++)
  for(let j=Math.max(0,Math.floor((z-r*2.6)/96));j<=Math.min(63,Math.floor((z+r*2.6)/96));j++){
    const n=j*96+i
    if(!byCell.has(n))byCell.set(n,[])
    byCell.get(n).push([x,z,r*2.6])
  }
 }
 add(summit,45)
 for(const ramp of ramps)for(let t=0;t<=20;t++)add({x:ramp.ax+(ramp.bx-ramp.ax)*t/20,z:ramp.az+(ramp.bz-ramp.az)*t/20},13)
 if(g.contest)for(const p of camps)add(p,32)
 for(const b of g.buildings.concat(g.rival?.buildings||[]))add(b,(radius[b.kind]||1)+.52)
 for(const b of g.trees.concat(g.rival?.trees||[]))if(b.cut)add(b,.38)
 for(const [cell,list] of byCell){
   const t=m.trees[cell]
   for(let q=0;q<t.length;q+=4){
    const x=(cell%96)*96+t[q]*96/255,z=Math.floor(cell/96)*96+t[q+1]*96/255
    if(list.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r))cuts.add(cell*12345+q)
   }
 }
}
export function localTrees(g,m,p){
 const x=4892+p.x*2.6,z=3392+p.z*2.6,out=[]
 for(let i=Math.max(0,Math.floor((x-40)/96));i<=Math.min(95,Math.floor((x+40)/96));i++)
 for(let j=Math.max(0,Math.floor((z-40)/96));j<=Math.min(63,Math.floor((z+40)/96));j++){
  const n=i+96*j,t=m.trees[n]
  for(let k=0;k<t.length;k+=4){
   const seed=n*12345+k
   if(m.cuts.has(seed))continue
   const x=(i*96+t[k]*96/255-4892)/2.6,z=(j*96+t[k+1]*96/255-3392)/2.6
   if(Math.hypot(p.x-x,p.z-z)>14)continue
   out.push(g.trees.find(b=>b.seed===seed)||{kind:'wood',seed,x,z,h:(t[k+2]&127)*.25/2.6})
  }
 }
 return out
}
export function stand(g,p){
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!inside(p)||!woodland(p.x,p.z)||cleared(g,p))return
 if(g.buildings.concat(g.rival?.buildings||[]).some(b=>distance(p,b)<(radius[b.kind]||1)+.5))return
 if(g.rival?.trees?.some(t=>t.cut&&distance(p,t)<.38))return
 const tree=g.trees.find(t=>distance(p,t)<.38)
 if(tree)return tree.cut?undefined:tree
 return {x:p.x,z:p.z,h:4,kind:'wood',id:g.next}
}
