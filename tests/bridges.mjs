import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {serverTerrain} from '../game/terrain.js'
import {landscape} from '../public/welt/world.js'
import {found} from '../public/welt/realm.js'
import {fords} from '../public/welt/wege.js'
import {bridgeHit,bridgeOutline,approaches,bridgeModel,deckSpeed} from '../public/welt/bruecken.js'
import {plan,start,step,route,command} from '../public/tal/sim.js'
import {distance,walkH} from '../public/tal/world.js'
import {Mesh} from '../public/tal/mesh.js'
import {clean,execute,advance} from '../public/welt/rules.js'
import {protect} from '../public/welt/siege.js'
import {face,contestOrder,contestStep} from '../public/welt/contest.js'

const map=await landscape(async path=>gunzipSync(await readFile(new URL('../public/welt/'+path,import.meta.url))))
const client=found(map)
function fresh(id=1){
 return {next:id,time:0,rev:1,edits:[],buildings:[],folk:[],jobs:[],sites:[],trees:[],stock:{wood:500,stone:300,food:200}}
}
const g=fresh()
await serverTerrain(g)
clean(g)
const tap={x:-321,z:51.18}
const site=plan(g,'bridge',tap).parts[0]
const [west,east]=approaches(site,{x:-500,z:51})
assert(!site.a&&site.z===tap.z)
for(const p of [...fords,tap,{x:123.18,z:237}]){
 const a=plan(g,'bridge',p),b=plan(client,'bridge',p)
 assert.equal(a.error,'')
 assert.equal(b.error,'')
 assert.deepEqual(a.parts,b.parts)
 const part=a.parts[0]
 assert.equal(bridgeOutline(part).length,4)
 assert(bridgeHit(part,p))
 for(const end of approaches(part,p))assert(!g.water(end.x,end.z))
}
assert(plan(g,'bridge',{x:0,z:0}).error)
assert(plan(g,'bridge',tap,east).error)
assert(plan({...g,stock:{wood:0,stone:0}},'bridge',tap).error)
console.log('PASS: identical bridge placements on the real server and client terrain at eleven fords and on unmarked water')

const farmer=(g,p)=>({id:g.next++,kind:'worker',...p,walk:0,angle:0,path:[],timer:0})
const u=farmer(g,{x:west.x-14,z:west.z})
g.folk.push(u)
assert(route(g,west,east).length>1)
const job=plan(g,'bridge',tap)
assert.equal(start(g,job,[u.id]),'')
assert.deepEqual(g.jobs[0].bank,west)
assert.equal(g.stock.wood,420)
assert(plan(g,'bridge',tap).error)
assert(plan(g,'tower',west).error)
for(let i=0;i<60;i++)step(g,.05)
assert.equal(g.jobs[0].done,0)
for(let i=0;i<260;i++)step(g,.05)
assert(g.jobs[0].done>0&&distance(u,west)<2.6)
assert(route(g,west,east).length>1)
const partial=new Mesh()
bridgeModel(partial,g,site,.36)
for(let i=0;i<410;i++)step(g,.05)
assert.equal(g.jobs.length,0)
const bridge=g.buildings[0],timber=new Mesh()
bridgeModel(timber,g,bridge)
assert.equal(bridge.hp,300)
assert(timber.n>partial.n&&timber.array.every(Number.isFinite))
assert.equal(route(g,west,east).length,1)
assert.equal(deckSpeed(g,bridge.x,bridge.z),1.15)
assert(walkH(g,bridge.x,bridge.z)>g.surface(bridge.x,bridge.z)+2)
assert(g.water(bridge.x,bridge.z)&&g.blocked(bridge.x,bridge.z))
assert(command(g,[u.id],east))
let crossed=false
for(let i=0;i<500;i++){
 step(g,.05)
 if(Math.abs(u.x-bridge.x)<1&&walkH(g,u.x,u.z)>g.surface(u.x,u.z)+2)crossed=true
}
assert(crossed&&distance(u,east)<1)
assert.equal(execute(g,{op:'queue',id:bridge.id,k:'stoneDeck'}),'')
for(let i=0;i<310;i++)advance(g,.05)
const stone=new Mesh()
bridgeModel(stone,g,bridge)
assert.equal(bridge.hp,750)
assert(bridge.stoneDeck&&stone.n!==timber.n&&stone.array.every(Number.isFinite))
assert.equal(deckSpeed(g,bridge.x,bridge.z),1.3)
assert.equal(route(g,{...west,z:54},{...east,z:54}).length,1)
console.log('PASS: solo crew builds from shore, walks the new route, and upgrades to a broader and faster masonry span')

const a=fresh(),b=fresh(10000000)
await serverTerrain(a)
a.contest={side:0};b.contest={side:1}
const v=farmer(a,east),r={...farmer(b,west),kind:'guard'}
a.folk.push(v);b.folk.push(r)
face([a,b])
protect(a);protect(b)
const tick=n=>{for(let i=0;i<n;i++)contestStep([a,b],.05)}
assert.equal(contestOrder(a,{op:'build',k:'bridge',p:tap,ids:[v.id]}),'')
assert.deepEqual(a.jobs[0].bank,east)
tick(550)
const built=a.buildings[0]
assert.equal(built.hp,300)
assert.equal(route(b,west,east).length,1)
assert(plan(b,'bridge',tap).error&&plan(b,'wall',west).error)
assert.equal(contestOrder(b,{op:'move',ids:[r.id],p:east}),'')
tick(450)
assert(distance(r,east)<1)
assert.equal(contestOrder(a,{op:'queue',k:'stoneDeck',id:built.id}),'')
tick(300)
assert.equal(built.maxHp,750)
assert.equal(built.hp,750)
assert.equal(deckSpeed(b,built.x,built.z),1.30)
assert(contestOrder(a,{op:'queue',k:'stoneDeck',id:built.id}))
assert.equal(contestOrder(b,{op:'move',ids:[r.id],p:west}),'')
tick(130)
assert(g.water(r.x,r.z))
built.hp=0
tick(240)
assert(!b.water(r.x,r.z))
assert(route(a,west,east).length>1)
assert(route(b,west,east).length>1)
assert.equal(plan(b,'bridge',tap).error,'')
console.log('PASS: opposing soldiers share the bridge, the owner upgrades 300 to 750 HP, collapse returns stranded walkers to shore and closes both routes')
