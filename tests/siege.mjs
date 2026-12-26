import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {camera,landscape} from '../public/welt/world.js'
import {clean,all,execute,advance,troops,studies} from '../public/welt/rules.js'
import {found,attach,meshes,home} from '../public/welt/realm.js'
import {plan} from '../public/tal/sim.js'
import {fresh,surface,guild} from '../game/bund.ts'
import {DatabaseSync} from 'node:sqlite'

const m=await landscape(async path=>gunzipSync(await readFile(new URL('../public/welt/'+path,import.meta.url))))
const g=clean(found(m))
const server=await fresh()
await surface(server)
for(let x=-66;x<=66;x+=2)for(let z=-67;z<68;z+=2)assert(Math.abs(server.surface(x,z)-g.surface(x,z))<.001)
assert.deepEqual(server.trees,g.trees)
console.log('PASS: shared server terrain and trees match the rendered village')
const tick=(sec)=>{for(let i=0;i<sec*20;i++)advance(g,.05)}
const go=c=>assert.equal(execute(g,c),'',JSON.stringify(c))
const build=(k,x,z)=>{
 go({op:'build',k,p:{x,z}})
 tick(50)
 assert.equal(g.jobs.length,0,k)
 assert.equal(g.buildings.at(-1).kind,k)
 return g.buildings.at(-1)
}
const host=k=>g.buildings.find(o=>o.kind===all[k].at)
const doWork=k=>{
 const id=host(k).id
 go({op:'queue',id,k})
 tick(all[k].seconds+.1)
 if(all[k].unit)assert.equal(g.folk.at(-1).origin,id)
 else if(k!=='mount')assert.equal(g.tech[k],true)
}
const locked=k=>assert(execute(g,{op:'queue',id:host(k).id,k}))
locked('charter')
assert(plan(g,'academy',{x:18,z:0}).error)
build('barracks',-27,3)
doWork('charter')
const tower=build('tower',-6,-23)
locked('mount')
build('academy',-22,-14)
locked('powder')
build('forge',-32,-12)
doWork('steel')
doWork('crown')
locked('cannon')
doWork('powder')
const before=g.stock.wood
go({op:'queue',k:'cannon',id:host('cannon').id})
locked('cannon')
go({op:'refund',id:g.queue[0].id})
assert.equal(g.stock.wood,before)
doWork('cannon')
doWork('mount');assert(tower.cannon)
locked('mount')
doWork('masonry');go({op:'trade',k:'stone'});doWork('yard')
assert(g.tech.yard)
console.log('PASS: prerequisites, resources, cancellation, cannon tower and courtyard')
for(let i=0;i<4;i++)go({op:'trade',k:'stone'})
const p={x:-25,z:-29},b={x:4,z:-29},bend={x:-12,z:-37}
const curved=plan(g,'wall',p,b,bend)
assert.equal(curved.error,'')
assert(curved.parts.some(o=>o.z< -36.8))
assert(curved.parts.length>plan(g,'wall',p,b).parts.length)
for(const [i,l] of curved.parts.entries())if(i){
 const h=curved.parts[i-1]
 assert(Math.hypot((h.x+Math.cos(h.a)*h.w/2)-(l.x-Math.cos(l.a)*l.w/2),(h.z-Math.sin(h.a)*h.w/2)-(l.z+Math.sin(l.a)*l.w/2))<.001)
}
go({op:'build',k:'wall',p,b,bend});tick(90)
assert.equal(g.buildings.filter(o=>o.kind==='wall').length,curved.parts.length)
console.log('PASS: seamless curved segments and length pricing')
g.stock={food:5000,wood:5000,stone:5000}
doWork('gears');build('workshop',-35,3)
locked('treb');doWork('lever')
build('range',-31,13)
build('stable',-17,-21)
build('church',3,-16)
for(const k of Object.keys(studies))if(!g.tech[k])doWork(k)
for(const k of Object.keys(troops))doWork(k)
const [cat,treb]=g.folk.slice(-2)
assert.equal(cat.kind,'catapult');assert.equal(treb.kind,'treb')
const target={x:-27,z:-2}
const fire={op:'fire',ids:[treb.id],p:target}
assert(execute(g,fire))
go({op:'fire',ids:[cat.id],p:target});assert(g.shots.length)
go({op:'deploy',ids:[treb.id],on:true})
tick(1);assert(!treb.deployed)
const saved=clean(attach(JSON.parse(JSON.stringify(g)),m))
for(let i=0;i<65;i++)advance(saved,.05)
assert(saved.folk.at(-1).deployed)
tick(3);go(fire);assert(treb.deployed)
const move={op:'move',ids:[treb.id],p:target}
assert(execute(g,move))
go({op:'deploy',ids:[treb.id],on:false});tick(4);go(move)
assert(treb.path.length)
console.log('PASS: all buildings, technologies and troops, portable artillery and save recovery')
const draw=meshes()
go({op:'raid',k:'storm'})
tick(1)
const [town,army]=draw(g,camera(m,home,1024,768))
assert(town.every(Number.isFinite)&&army.every(Number.isFinite))
let shot=false
for(let i=0;i<1800&&g.raid;i++){
 tick(.1)
 if(g.shots.some(s=>s.kind==='shell'))shot=true
}
assert(shot);assert.equal(g.raid,null);assert.equal(g.victories,1)
go({op:'raid',k:'siege'});tick(1)
assert(g.raid.foes.find(v=>v.kind==='camp'))
go({op:'withdraw'});tick(1)
assert(!g.raid);assert.equal(g.victories,1)
console.log('PASS: combat models, tower projectiles, second wave, victory and withdrawal')
const db=new DatabaseSync(':memory:')
db.exec(await readFile(new URL('../drizzle/0000_duels.sql',import.meta.url),'utf8'))
const env={prepare(sql){
 const query=db.prepare(sql)
 return {bind(...args){return {first:()=>query.get(...args),run:()=>({meta:query.run(...args)})}}}
}}
let now=Date.now()
const realTime=Date.now
Date.now=()=>now
const room=crypto.randomUUID(),seats=Array.from({length:5},()=>crypto.randomUUID())
const play=async(n,data={})=>{
 const response=await guild(env,{room,key:seats[n],...data})
 return response.json()
}
assert((await play(0)).error)
const first=await play(0,{create:true})
assert.equal(first.online,1)
for(let i=1;i<4;i++)assert.equal((await play(i)).online,i+1)
assert((await play(4)).error)
const queue={cmd:{op:'queue',k:'worker',id:1},token:'a'}
const [one,two]=await Promise.all([play(0,queue),play(1,{cmd:{op:'queue',id:2,k:'rotation'},token:'b'})])
assert(!one.error&&!two.error)
assert.equal((await play(0,queue)).game.queue.length,2)
assert(!JSON.stringify(two).includes(seats[0]))
for(let j=0;j<5;j++){now+=1900;await play(1)}
const other=await play(2)
assert.equal(other.game.folk.length,11)
assert(other.game.tech.rotation)
assert.equal((await play(3,{cmd:{op:'raid',k:'raid'},token:'x'})).game.raid.foes.length,6)
assert.equal((await play(1)).game.raid.kind,'raid')
now+=19000
assert.equal((await play(4)).online,1)
Date.now=realTime
console.log('PASS: four seats, concurrent orders, deduplication, persistence, co-op raids and seat expiry')


