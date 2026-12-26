import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {gunzipSync} from 'node:zlib'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {governor,frameSize} from '../public/welt/pace.js'
import {landscape,camera} from '../public/welt/world.js'
import {attach,found,home,structures} from '../public/welt/realm.js'
import {planner} from '../public/welt/pathwork.js'
import {execute,clean} from '../public/welt/rules.js'
import {forest} from '../public/welt/forest.js'
const adapt=governor()
assert.equal(adapt(90),0)
for(let i=0;i<75;i++)adapt(35)
assert.equal(adapt(35),3)
for(let i=0;i<420;i++)adapt(16)
assert.equal(adapt(16),2)
assert(frameSize(1920,1080,2,2)[0]<frameSize(1920,1080,2,0)[0])
const world=await landscape(async path=>gunzipSync(await readFile(new URL('../public/welt/'+path,import.meta.url))))
const g=clean(found(world))
let writes=0,deleted=0
const select=forest({createBuffer(){return {}},bindBuffer(){},bufferData(){writes++},deleteBuffer(){deleted++}},world)
const c=camera(world,home,1080,704)
select(c,1550);const first=writes
select(c,1550);assert(first>0&&writes===first)
world.revision++;select(c,1550);assert.equal(deleted,first)
world.revision=g.rev
console.log('PASS adaptive resolution and forest reuse/invalidation')
const url=new URL('../public/welt/mason.js',import.meta.url)
const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(`
 import {parentPort} from 'node:worker_threads'
 globalThis.self={postMessage:(data,transfer)=>parentPort.postMessage(data,transfer)}
 await import('${url}')
 parentPort.on('message',data=>self.onmessage({data}))
`)))
try{
 const {y,wet,boxes,trees}=world
 worker.postMessage({model:{y,wet,boxes,trees},applied:0})
 const state=()=>({rev:g.rev,tech:g.tech,buildings:g.buildings,edits:g.edits,sites:g.sites,trees:g.trees})
 const focus={x:0,z:0,village:true}
 for(let i=0;i<2;i++){
  if(i){g.edits.push({kind:'raise',x:10,z:5,dy:1.72});g.rev++;attach(g,world)}
  worker.postMessage({state:state(),focus})
  const [data]=await once(worker,'message')
  const mesh=structures(g,focus)
  assert.equal(data.mesh.length,mesh.length)
  assert.deepEqual(data.mesh.subarray(0,200),mesh.subarray(0,200))
  assert.deepEqual(data.center,mesh.shade.center)
  assert.deepEqual(data.groups,mesh.groups)
 }
 console.log('PASS background town and shadows match after terrain changes')
 g.folk=Array.from({length:1000},(_,i)=>({id:9000+i,x:-210+i%32,z:-414+Math.floor(i/32),kind:'guard',path:[],hp:10,angle:0}))
 let done,issue
 const send=planner(g,(job,callback)=>{worker.postMessage({job,token:5});done=callback;return true},err=>issue=err)
 const ids=g.folk.map(u=>u.id),before=performance.now()
 assert(send({op:'assault',k:'block',ids,p:{x:-135,z:-359}}))
 const cost=performance.now()-before
 const stop={op:'stop',ids:ids.slice(0,5)}
 assert(!send(stop))
 execute(g,stop)
 const [{token,result}]=await once(worker,'message')
 assert.equal(token,5)
 const t=performance.now()
 done(result)
 console.log('Dispatch',cost.toFixed(2),'ms, background',(t-before-cost).toFixed(2),'ms, apply',(performance.now()-t).toFixed(2),'ms')
 assert.equal(issue,'')
 assert(g.folk.slice(0,5).every(o=>!o.path.length&&o.hold))
 assert.equal(result.routes.length,1000)
 assert(g.folk.filter(o=>o.path.length&&o.assault).length===995)
 console.log('PASS 1,000 troops receive routes, newer stop wins for a subgroup')
}finally{await worker.terminate()}

// A deliberately late snapshot and a shorter gap on the next poll.
let now=10,poll
globalThis.location={hash:'#bund=demo'}
globalThis.performance={now:()=>now}
globalThis.document={hidden:false,addEventListener(){}}
globalThis.localStorage={getItem:()=>42,setItem(){}}
globalThis.setTimeout=f=>{poll=f}
globalThis.clearTimeout=()=>{}
let step=0
globalThis.fetch=async()=>({ok:true,json:async()=>({online:2,game:{
 time:step*.35,contest:{},folk:[{id:1,x:step++,z:0,walk:0,angle:0,path:[1]}]
}})})
const {friends}=await import('../public/welt/friends.js')
const shared=await friends(()=>{},msg=>assert.fail(msg))
shared.animate(now)
let x=0
now+=350
for(const duration of [350,510,290]){
 const before=shared.g.time
 await poll()
 assert(shared.g.time>=before)
 for(let dt=0;dt<duration;dt+=16){
  shared.animate(now+dt)
  const next=shared.g.folk[0].x
  assert(next>=x&&next<=step-1&&next-x<.12)
  x=next
 }
 now+=duration
}
console.log('PASS delayed snapshots move forward without teleporting')
