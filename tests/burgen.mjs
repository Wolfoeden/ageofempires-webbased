import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {landscape} from '../public/welt/world.js'
import {found,attach} from '../public/welt/realm.js'
import {clean,execute,advance,completed,ready,trainingTime,troops} from '../public/welt/rules.js'
import {protect,reach,arrowCount,highGround,fight} from '../public/welt/siege.js'
import {plan} from '../public/tal/sim.js'
import {activity} from '../public/tal/life.js'
import {distance} from '../public/tal/world.js'
import {Mesh} from '../public/tal/mesh.js'
import {stronghold} from '../public/welt/burgen.js'

const map=await landscape(async path=>gunzipSync(await readFile(new URL('../public/welt/'+path,import.meta.url))))
const g=clean(found(map))
g.stock={food:3000,wood:3000,stone:3000}
g.folk=g.folk.slice(0,3)
for(const u of g.folk)u.job=null
const tick=s=>{for(let i=0;i<Math.round(s*20);i++)advance(g,.05)}
const go=c=>assert.equal(execute(g,c),'',JSON.stringify(c))
const queue=(b,k)=>go({op:'queue',id:b.id,k})
const mesh=new Mesh()
function draw(b){
 mesh.n=0
 assert(stronghold(mesh,g,b))
 assert(mesh.n>0&&mesh.array.every(Number.isFinite))
 return mesh.n
}
function build(k,x,z,seconds=50){
 go({op:'build',k,p:{x,z}})
 activity(mesh,g,{x,z,w:150,h:150,scale:1,near:true})
 assert(mesh.n&&mesh.array.every(Number.isFinite))
 tick(seconds)
 assert(!g.jobs.length,k+' unfinished')
 const out=k==='battery'?g.folk.at(-1):g.buildings.at(-1)
 assert.equal(out.kind,k==='battery'?'catapult':k)
 return out
}
assert(plan(g,'castle',{x:90,z:-36}).error)
assert(plan(g,'battery',{x:77,z:-42}).error)
const center=build('center',90,-16,75)
draw(center)
assert(g.folk.every(u=>distance(u,center)<9))
queue(center,'worker')
tick(6)
const settler=g.folk.at(-1)
assert.equal(settler.origin,center.id)
assert(distance(settler,center)<10)
const field=build('field',89,-5)
const farmer=g.folk.find(u=>u.job===field.id)
assert(farmer)
const stock=g.stock.food
for(let i=0;i<160;i++){
 tick(.1)
 assert(distance(farmer,center)<18)
}
assert(g.stock.food>stock)
console.log('PASS: an outlying town centre trains a farmer and accepts local grain')

const keep=g.buildings[0]
Object.assign(g.tech,{charter:true,gears:true,masonry:true})
const fort=build('castle',90,-36),second=build('castle',105,-15)
const base=draw(fort)
protect(g)
assert.equal(fort.hp,650)
assert(highGround(g,fort))
assert.equal(reach(g,fort),20)
assert(ready(g,keep,'rampart'))
assert(ready(g,fort,'citadel'))
queue(fort,'rampart')
assert(ready(g,fort,'rampart'))
assert(!ready(g,second,'rampart'))
queue(keep,'yard')
tick(13)
const stage=draw(fort)
assert(stage>base)
assert.equal(fort.hp,950)
assert.equal(arrowCount(fort,g),2)
assert(completed(g,fort,'rampart')&&!completed(g,second,'rampart'))
assert(ready(g,fort,'citadel'))
g.tech.crown=true
queue(fort,'citadel')
queue(keep,'rampart')
tick(19)
assert(draw(fort)>stage)
assert.equal(fort.hp,1350)
assert.equal(second.hp,650)
assert.equal(reach(g,fort),25)
assert.equal(arrowCount(keep,g),3)
assert.equal(keep.hp,1220)
const ring=draw(keep)
queue(keep,'citadel')
tick(19)
assert(draw(keep)>ring)
assert.equal(keep.hp,1620)
const restored=clean(attach(JSON.parse(JSON.stringify(g)),map))
assert(restored.buildings.find(o=>o.id===fort.id).citadel)
console.log('PASS: fort upgrades are local, gated, modelled in 3D and preserved when saved')

const cat=build('battery',77,-42)
assert(cat.deployed)
assert(!g.buildings.some(o=>o.kind==='battery'))
assert.equal(reach(g,cat),30)
assert(plan(g,'battery',cat).error)
go({op:'fire',ids:[cat.id],p:{x:77,z:-71}})
assert.equal(g.shots[0].kind,'rock')
go({op:'deploy',ids:[cat.id],on:false})
tick(2)
go({op:'move',ids:[cat.id],p:{x:77,z:-54}})
tick(8)
assert(Math.abs(cat.z+54)<1)
go({op:'deploy',ids:[cat.id],on:true})
tick(2)
assert(cat.deployed)
console.log('PASS: farmers assemble deployable artillery, with +3 range on high ground')

const monument=build('monument',97,-19)
draw(monument)
const wonder=build('wonder',110,-30,65)
draw(wonder)
assert(plan(g,'wonder',{x:126,z:-30}).error)
assert.equal(trainingTime(g,troops.worker),troops.worker.seconds/2)
queue(center,'worker')
tick(2.1)
assert.equal(g.folk.at(-1).origin,center.id)
const worker=g.folk.at(-1)
go({op:'build',k:'house',ids:[worker.id],p:{x:90,z:-25}})
for(let i=0;i<160&&!g.jobs[0].done;i++)tick(.05)
const before=g.jobs[0].done
assert(before>0)
tick(1)
assert(Math.abs(g.jobs[0].done-before-1.3)<.0001)
console.log('PASS: monument gives nearby labour a 30% bonus. The unique wonder halves training time')

const guard={kind:'guard',id:g.next++,x:129,z:-26,angle:0,timer:0,path:[],walk:0}
g.folk=[guard]
const enemy={id:10000010,kind:'castle',x:142,z:-26,hp:650}
g.contest={side:0};g.rival={buildings:[enemy],folk:[],tech:{},rev:1}
go({op:'attack',ids:[guard.id],id:enemy.id})
for(let i=0;i<80;i++){
 fight(g,{pvp:true,foes:[enemy]},.1)
 tick(.1)
}
assert(enemy.hp>0&&enemy.hp<650)
assert(distance(guard,enemy)>6.1)
console.log('PASS: melee troops can approach and damage a hostile castle from its perimeter')

{
 const v=clean(found(map))
 v.contest={side:0}
 v.stock={food:700,wood:880,stone:530}
 v.folk=v.folk.slice(0,3)
 for(const u of v.folk)u.job=null
 const boat={kind:'boat',id:v.next++,x:40,z:40}
 v.boats.push(boat)
 protect(v)
 for(const o of [...v.folk,...v.buildings,boat])assert(o.hp>0)
 const target={kind:'guard',id:10000055,hp:100,x:v.folk[0].x+1,z:v.folk[0].z}
 const keep=v.buildings[0]
 keep.hp=0;v.rev++
 for(const b of v.buildings)if(['stall','field'].includes(b.kind))b.hp=0
 const posts=v.folk.map(u=>u.path.slice())
 fight(v,{foes:[target],pvp:true},.1)
 assert.equal(target.hp,100)
 assert.deepEqual(v.folk.map(u=>u.path),posts)
 assert.equal(v.shots.length,0)
 assert(execute(v,{op:'trade',k:'wood'}))
 assert(execute(v,{op:'assign',k:'food',ids:[v.folk[0].id]}))
 assert(execute(v,{op:'queue',id:keep.id,k:'worker'}))
 v.boats=[]
 const c=v.folk[0]
 Object.assign(c,{x:keep.x+9.4,z:keep.z+14.7,load:'wood',amount:3})
 advance(v,.05)
 assert.equal(v.stock.wood,880)
 assert.equal(c.load,'wood')
 assert.equal(execute(v,{op:'build',k:'center',p:{x:keep.x,z:keep.z}}),'')
 for(let i=0;i<800;i++)advance(v,.05)
 const post=v.buildings.at(-1)
 assert.equal(post.kind,'center')
 assert.equal(v.stock.wood,880-95+3)
 assert.equal(execute(v,{op:'queue',id:post.id,k:'worker'}),'')
 for(let i=0;i<120;i++)advance(v,.05)
 assert.equal(v.folk.at(-1).origin,post.id)
 const other=clean(found(map))
 other.contest={side:1};other.boats=[boat]
 protect(other)
 other.folk[0].id+=10000000
 other.buildings[1].id+=10000000
 v.rival={...other,owner:()=>other}
 v.folk.push(guard)
 for(const o of [boat,other.folk[0],other.buildings[1]]){
  assert.equal(execute(v,{op:'attack',ids:[guard.id],id:o.id}),'')
  assert.equal(guard.target,o.id)
 }
 console.log('PASS: attackable civilians, fishing boats and economy. A surviving crew can rebuild without the original keep')
}
