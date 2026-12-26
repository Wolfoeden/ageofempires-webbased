import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {fresh,surface} from '../game/bund.ts'
import {landscape,camera} from '../public/welt/world.js'
import {position,face,perspective,contestStep,contestOrder} from '../public/welt/contest.js'
import {found,attach} from '../public/welt/realm.js'
import {clean,advance,execute} from '../public/welt/rules.js'
import {harborSite,snapHarbor} from '../public/welt/wild.js'
import {wildModels,harborModel} from '../public/welt/wildModel.js'
import {camps} from '../public/welt/wege.js'
import {distance} from '../public/tal/world.js'
import {Mesh} from '../public/tal/mesh.js'

const map=await landscape(async path=>gunzipSync(await readFile(new URL('../public/welt/'+path,import.meta.url))))
const nearby=p=>(a,b)=>distance(a,p)-distance(b,p)
let g=clean(found(map))
const tick=seconds=>{for(let i=0;i<seconds*20;i++)advance(g,.05)}
const go=c=>assert.equal(execute(g,c),'',JSON.stringify(c))
for(const u of g.folk)u.job=null
const deer=g.wild.find(o=>o.kind==='deer')
const boar=g.wild.find(o=>o.kind==='boar')
const lion=g.wild.find(o=>o.kind==='lion')
assert(g.surface(lion.x,lion.z)>=100)
assert(g.fish.length>10&&g.fish.every(o=>g.wet(o.x,o.z)))
const initial=g.stock.food
assert(execute(g,{op:'hunt',id:lion.id,ids:[g.folk[0].id]}))
go({op:'hunt',id:deer.id})
tick(45)
assert(deer.dead)
assert.equal(g.stock.food,initial+24)
assert(execute(g,{op:'hunt',id:deer.id}))
go({op:'hunt',id:boar.id,ids:[g.folk[0].id]})
tick(1)
go({op:'move',ids:[g.folk[0].id],p:{x:1,z:1}})
tick(2)
assert(!g.folk[0].hunt&&!boar.dead)
console.log('PASS: hunting delivers food once, checks lion crews and respects new orders')

assert(harborSite(g,{x:0,z:0}))
const p=snapHarbor(g,{x:-58,z:-132})
assert.equal(harborSite(g,p),'')
go({op:'build',k:'harbor',p})
tick(200)
assert(!deer.dead)
const port=g.buildings.at(-1),wood=g.stock.wood
assert.equal(port.kind,'harbor')
go({op:'ship',id:port.id})
assert.equal(g.stock.wood,wood-45)
const boat=g.boats[0],food=g.stock.food
assert(execute(g,{op:'fish'}))
assert(execute(g,{op:'sail',id:boat.id,p:{x:0,z:0}}))
tick(18)
assert(g.stock.food>=food+12)
const bend=g.fish.find(s=>s.x===-321)
go({op:'sail',id:boat.id,fish:bend.id})
assert(boat.path.length>1)
g=clean(attach(JSON.parse(JSON.stringify(g)),map))
const restored=g.boats[0]
for(let i=0;i<5000&&distance(restored,bend)>1;i++){
 tick(.05)
 assert(g.wet(restored.x,restored.z))
}
assert(distance(restored,bend)<=1)
const mesh=new Mesh(),state=JSON.stringify(g)
harborModel(mesh,g,port)
for(const focus of [restored,deer,boar,lion,port]){
 const cam=camera(map,{x:4892+focus.x*2.6,z:3392+focus.z*2.6,a:.6,p:.55,d:30},460,780)
 const before=mesh.n
 wildModels(mesh,g,cam)
 assert(mesh.n>before)
}
assert(mesh.array.every(Number.isFinite))
assert.equal(JSON.stringify(g),state)
console.log('PASS: shore construction, automatic fishing, river navigation, saved routes and 3D models')

const world=[]
for(let i=0;i<4;i++)world.push(position(await fresh(),world,0))
await surface(world[0])
face(world)
for(const [i,realm] of world.entries()){
 const prey=realm.wild.filter(o=>o.kind==='deer').sort(nearby(realm.buildings[0]))[0]
 assert.equal(realm.wild,world[0].wild)
 assert.equal(contestOrder(realm,{op:'hunt',id:prey.id}),'')
 assert(contestOrder(world[(i+1)%4],{op:'hunt',id:prey.id}))
 const shoal=realm.fish.slice().sort(nearby(realm.buildings[0]))[0]
 assert.equal(contestOrder(realm,{op:'build',k:'harbor',p:snapHarbor(g,shoal)}),'')
}
for(let i=4;i<camps.length;i++){
 const realm=position(await fresh(),[],i/camps.length)
 await surface(realm);face([realm])
 const shoal=realm.fish.slice().sort(nearby(realm.buildings[0]))[0]
 assert.equal(contestOrder(realm,{op:'build',k:'harbor',p:snapHarbor(g,shoal)}),'')
}
for(let i=0;i<220*20;i++)contestStep(world,.05)
for(const realm of world){
 const b=realm.buildings.at(-1)
 assert.equal(b.kind,'harbor')
 assert.equal(contestOrder(realm,{op:'ship',id:b.id}),'')
}
for(let i=0;i<20;i++)contestStep(world,.05)
for(const realm of world){
 const other=perspective(realm).rival.boats
 assert.equal(other.length,3)
 assert(other.every(o=>o.enemy))
}
const lost=world[1].boats[0],sunk=world[2].boats[0]
world[1].buildings.at(-1).hp=0
sunk.hp=0
contestStep(world,.05)
assert(!lost.fish&&!lost.path.length)
assert(!world[2].boats.length)
assert(contestOrder(world[1],{op:'sail',id:lost.id,fish:world[1].fish[0].id}))
console.log('PASS: four realms share prey, see rival boats and stop fishing on harbor or boat loss')
