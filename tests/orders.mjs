import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFile} from 'node:fs/promises'
import {inView,boxGesture,bearing,mergeSelection} from '../public/welt/selection.js'
import {camera,landscape} from '../public/welt/world.js'
import {found,home,project,X,Z,U} from '../public/welt/realm.js'
import {clean,execute,advance} from '../public/welt/rules.js'
import {stronghold} from '../public/welt/burgen.js'
import {Mesh} from '../public/tal/mesh.js'

const map=await landscape(async path=>gunzipSync(await readFile(new URL('../public/welt/'+path,import.meta.url))))
const g=clean(found(map))
g.stock={food:10000,stone:10000,wood:10000}
const hosts=[[g.buildings[0],'worker']]
for(const [kind,k] of [['barracks','guard'],['barracks','guard'],['stable','rider'],['workshop','catapult'],['center','worker']]){
 const b={id:g.next++,kind,x:30,z:30}
 hosts.push([b,k]);g.buildings.push(b)
}
for(const [host,k] of hosts){
 const train=count=>execute(g,{op:'queue',id:host.id,k,count})
 for(let i=0;i<4;i++)assert.equal(train(1),'')
 for(let i=0;i<3;i++)assert.equal(train(5),'')
 assert.equal(g.queue.filter(q=>q.at===host.id).length,15)
 const before={...g.stock}
 assert.match(train(1),/15/)
 assert(train(50))
 assert.deepEqual(g.stock,before)
}
advance(g,.1)
assert.equal(g.queue.filter(q=>q.left<q.duration).length,hosts.length)
assert.equal(execute(g,{op:'refund',id:g.queue[0].id}),'')
assert.equal(execute(g,{op:'queue',id:hosts[0][0].id,k:'worker'}),'')
console.log('PASS: 15 slots per training site, partial batches, separate concurrent training, refunds and rejected overbooking')
const keep=g.buildings[0]
const mesh=new Mesh(14000)
assert(stronghold(mesh,g,keep))
const tower=mesh.array
assert(tower.every(Number.isFinite))
const width=v=>{
 let a=Infinity,b=-Infinity
 for(let i=0;i<v.length;i+=7){a=Math.min(a,v[i]);b=Math.max(b,v[i])}
 return b-a
}
const {buildModel}=await import('../public/tal/town.js')
g.tech.yard=true
const full=new Mesh(16000)
buildModel(full,g,keep)
assert(width(tower)<.75*width(full.array))
console.log('PASS: small starting keep and visibly larger upgraded forecourt')
const a={x:51,z:52},b={x:-21,z:42}
assert(Math.abs(Math.cos(bearing(a,b)-bearing(b,a))+1)<1e-8)
const frame=[],box=boxGesture(b=>frame.push(b),5)
const event=(clientX,clientY,pointerType='touch')=>({clientX,clientY,pointerType,pointerId:1})
const wait=()=>new Promise(resolve=>setTimeout(resolve,14))
box.begin(event(210,400))
assert.equal(box.move(event(220,425)),false)
await wait()
assert.equal(box.finish(event(245,400)),null)
box.begin(event(210,400));await wait()
assert.equal(box.move(event(195,330)),true)
assert.deepEqual(box.finish(event(100,300)),{x:100,y:300,w:110,h:100})
box.begin(event(210,400));box.cancel();await wait()
assert.equal(frame.at(-1),null)
box.begin(event(200,120,'mouse'))
assert.equal(box.move(event(10,100,'mouse')),true)
assert.deepEqual(box.finish(event(10,100,'mouse')),{x:10,y:100,w:190,h:20})
console.log('PASS: opposing views, mouse box, long touch, early pan and cancelled gesture')

// Exercise the command controller with the real projection, simulation
// and terrain. No network connections, global village save or browser.
const elements=new Map(),storage=new Map()
function element(id){
 if(!elements.has(id))elements.set(id,{children:[],dataset:{},classList:{toggle(){}},querySelector(){},getContext(){return {}},replaceChildren(){this.innerHTML=''},setAttribute(){}})
 return elements.get(id)
}
globalThis.document={getElementById:element,querySelector:element,querySelectorAll:()=>[],addEventListener(){}}
globalThis.location={hash:''}
globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
globalThis.addEventListener=()=>{}
globalThis.setInterval=()=>{}
const {kingdom}=await import('../public/welt/game.js')
let c=camera(map,home,1200,820)
const game=await kingdom(map,()=>{},()=>{},()=>c,()=>false)
const v=game.g
const soldiers=[]
for(const [offset,n] of [[-480,5],[760,10],[0,15]]){
 for(let i=0;i<n;i++)soldiers.push({id:v.next++,kind:'guard',x:offset+5+i%5*1.6,z:10+Math.floor(i/5)*1.6,hp:110,maxHp:110,angle:0,path:[],timer:0,walk:0})
}
v.folk=soldiers
const screen=(cam,u)=>project(cam,v,u,1)
const shown=inView(c,v.folk,screen)
assert.equal(shown.length,15)
assert.equal(mergeSelection([shown[0].id],shown,true).length,15)
const act=action=>element('realm').onclick({target:{closest:s=>s==='button'?{dataset:{action}}:null}})
const toolbar=()=>element('orders').innerHTML
await act('army')
assert.match(element('tray').innerHTML,/Alle im Bild<em>15/)
await act('scope-1')
assert.match(element('tray').innerHTML,/Alle im Reich<em>30/)
await act('scope-0');await act('select-guard')
assert.equal(element('tray').hidden,true)
assert.equal(element('dock').hidden,true)
assert.match(toolbar(),/<b>15</)
const [x,y]=screen(c,shown[0])
game.click(c,x,y,false)
assert.match(toolbar(),/<b>1</)
game.click(c,x,y,false)
assert.match(toolbar(),/<b>15</)
game.group(1,true)
game.click(c,600,390,false,{right:true})
assert(shown.every(u=>u.path.length))
assert(soldiers.slice(0,15).every(u=>!u.path.length))
await act('halt')
assert(shown.every(u=>u.hold&&!u.path.length))
game.selectBox(c,{x:x-3,y:y-3,w:6,h:6},false)
assert.match(toolbar(),/<b>1</)
game.group(1,false)
assert.match(toolbar(),/<b>15</)
await act('drawer-form')
assert.match(element('tray').innerHTML,/Kompakte Reihen/)
await act('form-wedge')
assert.match(toolbar(),/Keil/)
assert(element('tray').hidden)
game.shortcut('x')
game.click(c,610,440,false)
assert(shown.every(u=>u.assault))
const foe={...shown[0],x:15,z:16,id:987654,enemy:true}
v.raid={foes:[foe],elapsed:0}
const [ex,ey]=screen(c,foe)
game.click(c,ex,ey,false,{right:true})
assert(shown.every(u=>u.target===foe.id))
assert(soldiers.slice(0,15).every(u=>!u.path.length&&!u.target))
await act('halt')
game.click(c,ex,ey,false,{finger:true})
assert(shown.every(u=>u.target===foe.id))
console.log('PASS: select 15 local swordsmen, leave the 5 + 10 at home, compact toolbar, control group, moves, stop, formation, attack-move, mouse and touch targets')

// Exercise the actual command drawer rather than only testing rule helpers.
v.raid=null;v.stock={food:10000,stone:10000,wood:10000}
const worker=()=>({id:v.next++,kind:'worker',x:10,z:5,path:[],timer:0,walk:0,angle:0})
const idle=worker(),busy=worker()
busy.job=v.buildings[5].id;v.folk.push(idle,busy)
await act('work')
assert.match(element('tray').innerHTML,/Untätig <b>1/)
await act('assign-stone')
assert(v.sites.some(o=>o.id===idle.job))
assert.equal(busy.job,v.buildings[5].id)
const add=()=>({id:v.next++,kind:'barracks',x:19,z:14})
const one=add(),two=add()
v.buildings.push(one,two)
await act('army');await act('train');await act('network-barracks')
assert.match(element('tray').innerHTML,/2 von 2 ausgewählt/)
await act('levy-guard-5')
assert.equal(v.queue.length,5)
await act('host-'+one.id)
await act('levy-guard-1')
assert.equal(v.queue.at(-1).at,two.id)
await act('flags')
game.click(c,560,418,false,{finger:true})
assert(two.rally&&!one.rally)
await act('build')
assert.match(element('tray').innerHTML,/Sägewerk/)
assert.match(element('tray').innerHTML,/Bergwerk/)
await act('place-raise')
const [ax,ay]=project(c,v,{x:-5,z:16}),[bx,by]=project(c,v,{x:6,z:25})
game.selectBox(c,{ax,ay,bx,by},false)
assert.match(element('tray').innerHTML,/Stellen/)
await act('confirm')
assert(v.jobs.some(j=>j.area&&j.kind==='raise'))
console.log('PASS command drawer filters, multi-site selection, rally and two-corner terrain order')
