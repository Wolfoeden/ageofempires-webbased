import {distance} from '../tal/world.js'
import {plan} from '../tal/sim.js'
import {inside} from './wege.js'
import {stand} from './revier.js'

export const landscapeTool=k=>['clear','level','cut','raise'].includes(k)
export const corners=(a,b)=>[a,{x:b.x,z:a.z},b,{x:a.x,z:b.z}]
const within=(p,a,b)=>(p.x-a.x)*(p.x-b.x)<=0&&(p.z-a.z)*(p.z-b.z)<=0
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&inside(p)
const tile=(x,n)=>Math.max(0,Math.min(95,Math.floor((4892+x*2.6)/96)))+96*Math.max(0,Math.min(63,Math.floor((3392+n*2.6)/96)))

// Clients already have the four forest strips. Read just the intersected
// cells. The server independently checks bounds, forest zones and jobs.
export function treesIn(g,map,a,b){
 const list=[]
 const first=tile(Math.min(a.x,b.x),Math.min(a.z,b.z))
 const last=tile(Math.max(a.x,b.x),Math.max(a.z,b.z))
 for(let i=first%96;i<=last%96;i++)for(let j=Math.floor(first/96);j<=Math.floor(last/96);j++){
  const n=i+96*j,t=map.trees[n]
  for(let k=0;k<t.length;k+=4){
   if(map.cuts?.has(n*12345+k))continue
   const pt={x:(i*96+t[k]*96/255-4892)/2.6,z:(j*96+t[k+1]*96/255-3392)/2.6}
   if(within(pt,a,b))list.push(pt)
   if(list.length>128)return list
  }
 }
 for(const o of g.trees)if(!o.cut&&o.orchard&&within(o,a,b))list.push({x:o.x,z:o.z})
 return list
}
export function areaPlan(g,kind,a,b,trees,map){
 const fail=error=>({error,parts:[],cost:{}})
 if(!landscapeTool(kind)||!g.surface||!valid(a)||!valid(b))return fail('Wähle zwei Ecken im Tal.')
 const w=Math.abs(a.x-b.x),h=Math.abs(a.z-b.z)
 if(w>48||h>48)return fail('Wähle höchstens 124 m je Seite.')
 if(w<.4||h<.4)return fail('Ziehe eine größere Fläche auf.')
 const parts=[],middle={x:(a.x+b.x)/2,z:(a.z+b.z)/2}
 let skipped=0
 if(kind==='clear'){
  if(map)trees=treesIn(g,map,a,b)
  if(!Array.isArray(trees)||trees.length>128)return fail('Zu viele Bäume. Teile den Wald in kleinere Flächen.')
  for(const p of trees){
   if(!valid(p)||!within(p,a,b))return fail('Baum außerhalb der Auswahl.')
   const tree=g.trees.find(o=>!o.cut&&distance(o,p)<.01)||stand(g,p)
   if(!tree||!within(tree,a,b)||parts.some(q=>distance(q,tree)<.38)||
      g.rival?.trees?.some(o=>o.cut&&distance(o,tree)<.38)||
      g.jobs.concat(g.rival?.jobs||[]).some(j=>j.parts.some(q=>distance(q,tree)<.5))){
    skipped++;continue
   }
   parts.push({x:tree.x,z:tree.z,kind})
  }
 }else{
  const columns=Math.ceil(w/5),rows=Math.ceil(h/5)
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
   const p={x:a.x+(b.x-a.x)*(i+.5)/columns,z:a.z+(b.z-a.z)*(j+.5)/rows}
   if(plan(g,kind,p).error){skipped++;continue}
   parts.push({...p,kind})
  }
 }
 if(!parts.length)return fail(kind==='clear'?'Keine fällbaren Bäume in der Fläche.':'Keine freie Landfläche. Wasser und Bauwerke bleiben geschützt.')
 // Walk a short continuous route starting at the first corner.
 const ordered=[]
 let current=a
 while(parts.length){
  let k=0
  for(let i=1;i<parts.length;i++)if(distance(current,parts[i])<distance(current,parts[k]))k=i
  ordered.push(current=parts.splice(k,1)[0])
 }
 return {kind,area:true,a:ordered[0],b,parts:ordered,level:g.surface(middle.x,middle.z),skipped,error:'',cost:{}}
}
