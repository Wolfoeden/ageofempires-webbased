import {distance} from '../tal/world.js'
import {inside} from './wege.js'
import {stand} from './revier.js'

export const industry=k=>k==='mine'||k==='sawmill'
export const supplyRange=22
export const sourceType=k=>k==='mine'?'stone':'wood'
export function sources(g,b){
 const list=b.kind==='mine'?g.sites:g.trees
 return list.filter(o=>!o.cut&&distance(o,b)<=supplyRange)
}
// A remote forest is scenery until a player designates a tree. The game
// validates each point with the same rules as an individual timber order.
export function resourcePoints(g,b,points=[]){
 if(sources(g,b).length)return []
 if(b.kind==='mine'){
  // On high ground the mine opens its own rock face at an accessible edge.
  if(!g.surface||g.surface(b.x,b.z)*2.6<179)return []
  for(let i=0;i<12;i++){
   const x=b.x+5*Math.sin(i*Math.PI/6),z=b.z+5*Math.cos(i*Math.PI/6)
   if(inside({x,z})&&!g.blocked?.(Math.round(x),Math.round(z))&&
      !g.buildings.concat(g.rival?.buildings||[]).some(o=>distance(o,{x,z})<6))return [{x,z}]
  }
  return []
 }
 if(!Array.isArray(points))return []
 const out=[]
 for(const p of points.slice(0,40)){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))continue
  const d=distance(b,p)
  if(d<4||d>supplyRange||!stand(g,p)||out.some(t=>distance(t,p)<.5))continue
  out.push({x:p.x,z:p.z})
  if(out.length>=4)break
 }
 return out
}
export function openSite(g,b,points){
 for(const p of resourcePoints(g,b,points)){
  if(b.kind==='mine')g.sites.push({...p,id:g.next++,kind:'stone'})
  else g.trees.push({...p,id:g.next++,kind:'wood',h:4})
 }
}
