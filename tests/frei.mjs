import {DatabaseSync} from 'node:sqlite'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {guild,fresh,surface} from '../game/bund.ts'
import {face,contestOrder,contestStep,position,perspective} from '../public/welt/contest.js'
import {landscape,camera} from '../public/welt/world.js'
import {meshes,attach,X,Z,U} from '../public/welt/realm.js'
import {camps} from '../public/welt/wege.js'
import {distance} from '../public/tal/world.js'
import {plan} from '../public/tal/sim.js'
import {protect} from '../public/welt/siege.js'
const db=new DatabaseSync(':memory:')
db.exec(await readFile(new URL('../drizzle/0000_duels.sql',import.meta.url),'utf8'))
const env={prepare(sql){
 const query=db.prepare(sql)
 return {bind(...args){return {first:()=>query.get(...args),run:()=>({meta:query.run(...args)})}}}
}}
let now=Date.now()
const actual=Date.now
Date.now=()=>now
const room=crypto.randomUUID(),seats=Array.from({length:5},()=>crypto.randomUUID())
const play=async(n,data={})=>(await guild(env,{room,key:seats[n],...data})).json()
try{
 const first=await play(0,{create:true,contest:true})
 assert.equal(first.game.rival.buildings.length,0)
 const source=first.game.buildings[0]
 now+=1000
 const placed=await play(0,{cmd:{op:'build',k:'center',p:{x:source.x+10,z:source.z+30}},token:'unique'})
 assert.equal(placed.issue,'')
 assert.equal(placed.game.jobs.length,1)
 assert(Math.abs(placed.game.time-1)<.001)
 for(let i=1;i<4;i++)assert.equal((await play(i)).online,i+1)
 assert((await play(4)).error)
 const home=(await play(0)).game
 assert.equal(home.rival.folk.length,30)
 assert.equal(home.rival.buildings.filter(b=>b.kind==='keep').length,3)
 const other=await play(3)
 assert(!seats.some(key=>JSON.stringify(other).includes(key)))
 assert.equal(other.game.jobs.length,0)
 assert.equal(other.game.rival.jobs.length,1)
 assert.notEqual(home.buildings[0].x,other.game.buildings[0].x)
 assert((await play(3,{cmd:{op:'queue',id:source.id,k:'worker'},token:'foreign'})).issue)
 assert.equal((await play(0,{cmd:{op:'queue',id:source.id,k:'worker'},token:'new'})).issue,'')
 for(let i=0;i<18;i++){now+=1900;await play(i%4)}
 const stable=(await play(0)).game
 assert.equal(stable.folk.length,11)
 assert(stable.buildings.some(o=>o.kind==='center'))
 const dest=stable.rival.buildings.find(o=>o.kind==='house')
 const strike={cmd:{op:'attack',ids:stable.folk.filter(o=>o.kind==='knight').map(o=>o.id),id:dest.id},token:'go'}
 assert.equal((await play(0,strike)).issue,'')
 now+=600
 const moving=(await play(0)).game
 assert(moving.folk.some(o=>o.target===dest.id&&o.path.length))
 now+=50000
 const resume=await play(0)
 assert.equal(resume.online,1)
 assert.equal(resume.game.buildings[0].id,source.id)
 assert.equal((await play(3)).game.contest.side,3)
 console.log('PASS: independent starts, private seats, solo construction, shared world, remote attack, persistent ownership')
 const map=await landscape(async path=>gunzipSync(await readFile(new URL('../public/welt/'+path,import.meta.url))))
 const display=attach(moving,map),draw=meshes()
 for(const p of [display.buildings[0],dest]){
  const pose={x:X+p.x*U,z:Z+p.z*U,d:141,a:.38,p:.72}
  const [town,actors]=draw(display,camera(map,pose,390,844))
  assert(town.ranges.length&&actors.length&&town.every(Number.isFinite)&&actors.every(Number.isFinite))
 }
 console.log('PASS: four rendered realms with independently moving workers and armies')
}finally{Date.now=actual}
const world=[]
for(let i=0;i<4;i++)world.push(position(await fresh(),world,0))
const [a,b,c,d]=world
await surface(a);face(world)
const keep=b.buildings[0],near={x:keep.x+3,z:keep.z-16}
assert.equal(plan(a,'house',near).error,'')
assert.equal(plan(a,'house',keep).error.length>0,true)
a.tech.charter=true
assert.equal(plan(a,'castle',{x:90,z:-36}).error,'')
const wait=n=>{for(let i=0;i<20*n;i++)contestStep(world,.05)}
const target=b.buildings.find(o=>o.kind==='house')
const u={kind:'catapult',id:a.next++,x:target.x,z:target.z-25,deployed:true,walk:0,path:[],timer:0}
a.folk.push(u);protect(a)
b.boats.push({id:b.next++,kind:'boat',x:0,z:0,hp:100,path:[],home:-1})
face(world)
for(const enemy of [b.boats.pop(),b.folk[0],c.folk[0],d.buildings[4],target]){
 assert.equal(contestOrder(a,{op:'attack',ids:[u.id],id:enemy.id}),'')
}
wait(12)
assert.equal(target.hp,0)
assert(b.buildings[0].hp>0)
const center={id:b.next++,kind:'center',x:keep.x+27,z:keep.z}
b.buildings.push(center);protect(b)
keep.hp=0;wait(1)
assert.equal(contestOrder(b,{op:'queue',id:center.id,k:'worker'}),'')
wait(6)
assert(b.folk.some(o=>o.origin===center.id))
assert.equal(a.contest.winner,undefined)
assert.equal(perspective(a).rival.buildings.find(t=>t.id===keep.id).hp,0)
console.log('PASS: build near a rival, target all three realms, destroy a house and rebuild after losing a keep')

// More than nine kilometres from one shore of the playable map to the other.
// The target deliberately falls between navigation cells.
{
 const start={x:-1830,z:1000},p={x:1634.26,z:1000.27}
 const [builder,ambush]=await Promise.all([fresh(),fresh()])
 const realms=[position(builder,[],.22)]
 realms.push(position(ambush,realms,.41))
 await surface(builder);face(realms)
 const only=builder.folk[0]
 Object.assign(only,start,{job:null,path:[],timer:0})
 const count=builder.buildings.length
 const cost=builder.stock.wood
 const command={op:'build',ids:[only.id],k:'house',p}
 assert.equal(contestOrder(builder,command),'')
 assert.equal(builder.jobs[0].crew.length,1)
 assert(distance(only,p)*2.6>9000)
 const interceptor=ambush.folk.find(o=>o.kind==='knight')
 Object.assign(interceptor,{...start,x:start.x+1})
 assert.equal(contestOrder(ambush,{op:'attack',ids:[interceptor.id],id:only.id}),'')
 for(let i=0;i<200;i++)contestStep(realms,.05)
 assert(!builder.folk.includes(only))
 assert.equal(builder.jobs.length,0)
 assert.equal(builder.buildings.length,count)
 assert(builder.stock.wood>=cost)
 console.log('PASS: mounted interception kills the sole builder in transit, cancels and refunds the unbuilt house')
 const u=builder.folk[0]
 Object.assign(u,start,{job:null,path:[],timer:0,load:null})
 ambush.folk=ambush.folk.filter(o=>o!==interceptor)
 face(realms)
 assert.equal(contestOrder(builder,{...command,ids:[u.id]}),'')
 let reached=false
 for(let i=0;i<2400*10&&builder.jobs.length;i++){
   contestStep(realms,.1)
   if(distance(u,p)<=3.2)reached=true
   if(!reached){
    assert.equal(builder.jobs[0]?.done,0)
    assert.equal(builder.buildings.length,count)
   }
 }
 assert(reached)
 assert.equal(builder.buildings.length,count+1)
 assert.equal(builder.buildings.at(-1).x,p.x)
 assert.equal(builder.buildings.at(-1).z,p.z)
 console.log('PASS: 9.0 km real map crossing, no construction before arrival, exact unsnapped site after arrival')
}
