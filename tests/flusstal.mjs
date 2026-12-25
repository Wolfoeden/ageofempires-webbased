import assert from 'node:assert/strict'
import {valley,walkH,ground,shore,bridge,distance} from '../public/tal/world.js'
import {project,pick,camera,software} from '../public/tal/render.js'
import {plan,start,cancel,recruit,route,command,step,createClock} from '../public/tal/sim.js'
import {Mesh} from '../public/tal/mesh.js'
import {activity} from '../public/tal/life.js'
import {prepare} from '../public/tal/scenery.js'
let g=valley()
const run=s=>{for(let i=0;i<Math.round(30*s);i++)step(g,1/30)}
const p=(x,z)=>({x,z})
assert.equal(g.folk.length,24)
assert.equal(g.folk.filter(o=>o.kind==='worker').length,20)
const before={...g.stock}
run(50)
for(const k of Object.keys(before))assert(g.stock[k]>before[k],k)
assert.equal(g.folk.filter(o=>o.job).length,20)
console.log('PASS: working village and deliveries',g.stock)
const ids=g.folk.filter(u=>u.kind==='knight').map(u=>u.id)
for(const [i,f] of ['line','block','wedge'].entries()){
 assert.equal(command(g,ids,p(i%2?-6:37,7),null,f),4)
 let crossing=false
 for(let n=0;n<800;n++){
  step(g,.033)
  for(const u of g.folk.filter(o=>o.kind==='knight')){
    if(shore(u.x,u.z)<-1){assert(bridge(u.x,u.z));crossing=true}
  }
 }
 assert(crossing)
 assert(g.folk.filter(o=>o.kind==='knight').every(o=>!o.path.length))
}
console.log('PASS: formations cross the bridge in both directions')
const place=(k,a,b=a)=>{
 const q=plan(g,k,a,b)
 assert(!q.error,q.error)
 const why=start(g,q)
 assert(!why,why)
 return q
}
const job=place('field',p(38,11))
run(1)
assert(g.jobs.length)
g=JSON.parse(JSON.stringify(g))
run(45);assert.equal(g.jobs.length,0);assert.equal(g.buildings.at(-1).kind,'field')
const raised=p(-34,-12),base=ground(g,raised.x,raised.z)
place('raise',raised);run(36)
assert(ground(g,raised.x,raised.z)>base+1.5)
place('cut',raised);run(35)
assert(Math.abs(ground(g,raised.x,raised.z)-base)<.02)
place('level',raised);run(35)
place('field',raised);run(42)
const a=p(18,9),b=p(31,8),amount=g.stock.stone
place('wall',a,b);cancel(g,g.jobs[0].id);assert.equal(g.stock.stone,amount)
const fence=place('wall',a,b)
run(65);assert.equal(g.jobs.length,0)
const walls=g.buildings.filter(o=>o.kind==='wall')
assert.equal(walls.length,fence.parts.length)
assert(walls.some(o=>shore(o.x,o.z)<-2))
assert(walls.every(o=>Math.abs((o.x-18)+(o.z-9)*13)<.001))
assert(plan(g,'house',p(-12,-10)).error)
const tree=g.trees.find(o=>o.x===-8&&o.z===20)
place('clear',tree);run(42);assert(tree.cut)
assert(!recruit(g,'worker'));assert(!recruit(g,'knight'));assert.equal(g.folk.length,26)
console.log('PASS: restart during work, hill, harvest, continuous wall across river, refund, logging and recruitment')
for(const [w,h] of [[1440,900],[390,824],[845,390]]){
 const cam=camera(w,h)
 for(const yaw of [0,.9,1.8,3.8,6.1]){
   cam.yaw=yaw
   for(const p of [{x:2,z:5},{x:11,z:5},{x:23,z:.4}]){
    const [x,y]=project(cam,p.x,walkH(g,p.x,p.z),p.z)
    assert(distance(pick(g,cam,x,y),p)<.06)
   }
 }
}
const {meshes,baked}=prepare(g)
assert(meshes.every(m=>m.data.length===m.n&&m.n%21===0&&m.data.every(Number.isFinite)))
assert(baked.some(v=>v>100))
const cam=camera(480,270),dynamic=activity(new Mesh(),g,cam)
let frame
const e=software({width:480,height:270,getContext:()=>({createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData:im=>frame=im.data.slice()})})
e.scene(meshes,baked);e.frame(cam,dynamic,g.time,1)
const pixels=frame;run(.5);e.frame(cam,activity(dynamic,g,cam),g.time,1)
assert(pixels.some((v,i)=>v!==frame[i]))
console.log('PASS: terrain picking for mouse and touch sizes, valid 3D meshes, depth buffer, animated second frame')

const surface=new Uint8ClampedArray(cam.w*cam.h*4)
let changed=0
const putImageData=(im,x,y)=>{
 const width=Math.min(cam.w-x,im.width)
 changed+=width*Math.min(cam.h-y,im.height)
 for(let row=0;row<Math.min(cam.h-y,im.height);row++){
   const k=row*im.width*4
   surface.set(im.data.subarray(k,k+width*4),4*((row+y)*cam.w+x))
 }
}
const worker=software({getContext:()=>null})
worker.scene(meshes,baked)
const {raw,depth}=worker.background(cam,cam.w,cam.h,1)
const display=software({width:cam.w,height:cam.h,getContext:()=>({createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData})})
display.bindFrame(raw,depth,baked)
for(let i=0;i<5;i++){
 changed=0;display.animate(cam,dynamic,1)
 assert.deepEqual(surface,frame)
 run(.23);e.frame(cam,activity(dynamic,g,cam),g.time,1)
}
console.log('PASS: cached landscape and partial screen updates match five complete 3D frames')

{
 const slow=valley(),fast=structuredClone(slow)
 const low=createClock(slow),high=createClock(fast)
 for(let i=0;i<=30;i++)low(i*1000,true)
 for(let i=0;i<=1800;i++)high(i*1000/60,true)
 assert.deepEqual(slow,fast)
 assert(Math.abs(slow.time-30)<1e-6)
 low(30000,false)
 low(350000,true)
 assert.deepEqual(slow,fast)
 assert.equal(low(351000,true,2),120)
 assert.equal(low(352000,true,.5),30)
 console.log('PASS: identical village at 1 and 60 fps, no catch-up on resume, speed controls')
}
