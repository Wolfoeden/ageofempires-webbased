import assert from 'node:assert/strict'
import {fresh,surface} from '../game/bund.ts'
import {clean,advance,execute} from '../public/welt/rules.js'
import {snapHarbor} from '../public/welt/wild.js'
import {bank,seats,vessels} from '../public/welt/marine.js'
import {wildModels} from '../public/welt/wildModel.js'
import {Mesh} from '../public/tal/mesh.js'
import {distance} from '../public/tal/world.js'
import {position,face,perspective,contestStep,contestOrder} from '../public/welt/contest.js'

let g=await fresh()
await surface(g)
clean(g)
for(const u of g.folk){u.job=null;u.path=[]}
const tick=seconds=>{for(let i=0;i<seconds*20;i++)advance(g,.05)}
const go=c=>assert.equal(execute(g,c),'',JSON.stringify(c))
const save=async()=>{
 g=JSON.parse(JSON.stringify(g))
 await surface(g)
 clean(g)
}
const build=(x,z)=>{
 go({op:'build',k:'harbor',p:snapHarbor(g,{x,z})})
 tick(220)
 const b=g.buildings.at(-1)
 assert.equal(b.kind,'harbor')
 return b
}
function draw(o){
 const state=JSON.stringify(o),mesh=new Mesh()
 wildModels(mesh,g,{x:4892+o.x*2.6,z:3392+o.z*2.6,d:39})
 assert(mesh.n>0&&mesh.array.every(Number.isFinite))
 assert.equal(JSON.stringify(o),state)
 return mesh.array
}
g.stock.wood=700
const near=build(-58,-132)
const wood=g.stock.wood
assert(execute(g,{op:'ship',k:'unknown',id:near.id}))
go({op:'ship',k:'transport',id:near.id})
assert.equal(g.stock.wood,wood-vessels.transport.wood)
let ship=g.boats[0]
const id=ship.id,landing={x:-40,z:-200}
assert(execute(g,{op:'fish',id:g.fish[0].id}))
assert(execute(g,{op:'sail',id,fish:g.fish[0].id}))
assert(execute(g,{op:'land',id,p:landing}))
assert(execute(g,{op:'board',id,ids:[]}))
const raid=[g.folk[0],g.folk.at(-1)]
const ids=raid.map(u=>u.id),n=g.folk.length
go({op:'board',id,ids})
tick(1)
assert.equal(ship.aboard.length,0)
assert(raid.every(u=>u.path.length))
tick(210)
assert.deepEqual(ship.aboard.map(u=>u.id).sort(),ids.slice().sort())
assert.equal(g.folk.length,n-2)
assert(execute(g,{op:'move',ids,p:{x:1,z:1}}))
assert(execute(g,{op:'land',id,p:{x:NaN,z:0}}))
assert(execute(g,{op:'land',id,p:{x:0,z:0}}))
go({op:'land',id,p:landing})
tick(5)
assert.equal(ship.aboard.length,2)
assert(distance(ship,bank(near))>15)
await save()
ship=g.boats[0]
draw(ship)
for(let i=0;i<400&&ship.aboard.length;i++){
 tick(.05)
 assert(g.wet(ship.x,ship.z))
}
tick(1)
assert.equal(ship.aboard.length,0)
assert.equal(g.folk.length,n)
for(const uid of ids){
 const u=g.folk.find(v=>uid===v.id)
 assert(distance(u,landing)<5&&!g.wet(u.x,u.z))
}
console.log('PASS: selected troops and farmers walk to a ferry, cross the river, survive save/load and disembark on dry ground')

const far=build(-40,-200)
go({op:'ship',id:near.id,k:'merchant'})
let merchant=g.boats.at(-1)
const stone=g.stock.stone,reward=merchant.line.stone
assert.equal(merchant.line.via,far.id)
assert(execute(g,{op:'lineport',id:merchant.id,port:near.id}))
assert(execute(g,{op:'board',id:merchant.id,ids}))
tick(16)
assert.equal(g.stock.stone,stone)
draw(merchant)
await save()
merchant=g.boats.at(-1)
tick(17)
assert.equal(g.stock.stone,stone+reward)
tick(28)
assert.equal(g.stock.stone,stone+reward*2)
go({op:'sail',id:merchant.id,p:bank(near)})
assert(!merchant.line)
go({op:'lineport',id:merchant.id,port:far.id})
g.buildings.at(-1).hp=0
tick(90)
assert(!merchant.line&&!merchant.path.length)
assert.equal(g.stock.stone,stone+reward*2)
assert(execute(g,{op:'lineport',id:merchant.id,port:far.id}))
console.log('PASS: merchant earns stone for completed round trips only, changes course, and stops after a port is destroyed')

const a=position(await fresh(),[],.15),b=position(await fresh(),[a],.64)
await surface(a)
face([a,b])
const harbor={...near,id:a.next++,hp:250}
a.buildings.push(harbor)
a.rev++;face([a,b])
assert.equal(contestOrder(a,{op:'ship',id:harbor.id,k:'transport'}),'')
const ferry=a.boats[0]
for(const [i,u] of a.folk.entries())Object.assign(u,{x:-58+i,z:-122,job:null,path:[]})
const all=a.folk.map(u=>u.id)
assert(contestOrder(b,{op:'board',id:ferry.id,ids:[b.folk[0].id]}))
assert(contestOrder(a,{op:'board',id:ferry.id,ids:[b.folk[0].id]}))
assert.equal(contestOrder(a,{op:'board',id:ferry.id,ids:all}),'')
for(let i=0;i<500;i++)contestStep([a,b],.05)
assert.equal(ferry.aboard.length,seats)
assert.equal(a.folk.length,all.length-seats)
assert(contestOrder(a,{op:'board',id:ferry.id,ids:all}))
assert.equal(perspective(b).rival.boats[0].aboard,undefined)
ferry.hp=0
contestStep([a,b],.05)
assert(!a.boats.length)
assert.equal(a.folk.length,all.length-seats)
console.log('PASS: two realms enforce boat ownership, passenger capacity, manifest privacy and loss at sea')

// Exercise the browser order adapters with a fresh ship and a real bank.
globalThis.location={hash:''}
const {navalPanel,shipAction,navalMap,passengers}=await import('../public/welt/fleet.js')
delete globalThis.location
const dock=g.buildings.find(o=>o.id===near.id)
const menu=navalPanel(g,dock)
for(const k of Object.keys(vessels))assert(menu.includes('data-action="ship-'+k+'"'))
shipAction('ship','transport',dock,go)
const transport=g.boats.at(-1),pick=g.folk.at(-1)
assert(navalMap(g,null,transport,null,transport,[pick.id],go))
tick(210)
assert.equal(passengers(g),1)
assert(navalMap(g,transport,null,null,landing,[],go))
tick(4)
const rig=draw(transport)
g.buildings.push({kind:'bridge',w:40,x:transport.x,z:transport.z,stoneDeck:true,a:0})
const folded=draw(transport)
assert(folded.length<rig.length)
g.buildings.pop()
// An enemy or allied wall completed during the crossing blocks the landing.
g.buildings.push({kind:'wall',...transport.landing,w:1.75})
g.rev++
tick(22)
assert.equal(passengers(g),1)
g.buildings.pop()
g.rev++
assert(navalMap(g,transport,null,null,landing,[],go))
tick(4)
assert.equal(passengers(g),0)
console.log('PASS: all ship controls, unit embark order, mast lowered under a bridge, landing and population count')
