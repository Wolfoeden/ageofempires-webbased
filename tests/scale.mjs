import {face,contestStep} from '../public/welt/contest.js'
import {protect} from '../public/welt/siege.js'
import {actors} from '../public/welt/realm.js'
import {troops} from '../public/welt/rules.js'
import assert from 'node:assert/strict'

// Fixed, open ground. Includes target search, healing, arrows and casualties,
// not terrain generation, network, DOM, WebGL drawing or storage.
const n=Number(process.argv[2]||1000),width=Math.ceil(Math.sqrt(n*2))
const world=[0,1].map(side=>{
 const g={contest:{side},tech:{},time:0,next:side*1e7+1,rev:0,folk:[],boats:[],edits:[],buildings:[],jobs:[],sites:[],trees:[],surface:()=>0,blocked:()=>false}
 for(let i=0;i<n;i++){
  const kind=i%33===0?'monk':i%4?'guard':'archer'
  const x=(i%width-width/2)*1.5,z=(side?-1:1)*(.8+Math.floor(i/width)*1.5)
  g.folk.push({id:g.next++,kind,x,z,walk:0,angle:0,path:[],timer:0,speed:troops[kind].speed})
 }
 protect(g)
 return g
})
face(world)
const t=performance.now()
for(let i=0;i<60;i++)contestStep(world,.05)
const elapsed=performance.now()-t
const remaining=world.map(g=>g.folk.length)
console.log(n,'per side, 3s simulated in',elapsed.toFixed(1),'ms, left:',remaining,'bytes',JSON.stringify(world).length)
assert(remaining.every(count=>count<n&&count>0))
if(n<=1200||process.argv[3]){
 const g=world[0];g.wild=null;g.buildings.push({id:42,x:0,z:0,kind:"keep"})
 const cam={x:4892,z:3392,d:245,focal:900,instanced:true,project:(x,y,z)=>[x-4400,z-3000,245],w:1080,h:720}
 const start=performance.now()
 const mesh=actors(g,cam,null,new Set())
 console.log("dynamic triangles",mesh.length/21,"instances",[...mesh.batches.values()].reduce((s,v)=>s+v.length/6,0),"generated in",(performance.now()-start).toFixed(1),"ms")
}
const {encodeState,decodeState}=await import('../game/room-state.js')
const {packView}=await import('../public/welt/packets.js')
const {perspective}=await import('../public/welt/contest.js')
const saved=await encodeState(world)
const decoded=await decodeState(saved)
assert.deepEqual(decoded.map(g=>g.folk.length),remaining)
console.log('stored bytes',saved.length,'view bytes',JSON.stringify(packView(perspective(world[0]))).length)
