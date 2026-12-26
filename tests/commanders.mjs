import assert from 'node:assert/strict'
import {clean,execute,advance,trainingTime,troops} from '../public/welt/rules.js'
import {workforce} from '../public/welt/labor.js'
import {step} from '../public/tal/sim.js'
import {Mesh} from '../public/tal/mesh.js'
import {buildModel} from '../public/tal/town.js'
import {encodeOrder,decodeOrder,packView,unpackView} from '../public/welt/packets.js'
import {encodeState,decodeState} from '../game/room-state.js'

function realm(){
 const g=clean({time:0,next:1,rev:0,folk:[],boats:[],edits:[],buildings:[],jobs:[],sites:[],trees:[],surface:()=>0,blocked:()=>false,stock:{wood:10000,stone:10000,food:10000}})
 const add=(arr,kind,x,z=0)=>{const u={id:g.next++,kind,x,z,walk:0,angle:0,path:[],timer:0};arr.push(u);return u}
 add(g.buildings,'keep',-40)
 const work=()=>add(g.folk,'worker',0)
 const cmd=c=>assert.equal(execute(g,c),'',JSON.stringify(c))
 const run=n=>{for(let i=0;i<20*n;i++)advance(g,.05)}
 return {g,add,work,cmd,run}
}
{
 const {g,add,work,cmd}=realm()
 const a=work(),b=work(),c=work(),d=work(),e=work()
 b.task=7;c.load='wood';e.path=[{x:3,z:2}]
 const site=add(g.sites,'stone',7)
 const ids=workforce(g).idle.map(o=>o.id)
 assert.deepEqual(ids,[a.id,d.id])
 d.job=add(g.trees,'wood',-6).id
 cmd({op:'assign',scope:'idle',ids,k:'stone'})
 assert.equal(a.job,site.id)
 assert.notEqual(d.job,site.id)
 assert.equal(c.load,'wood')
 assert(execute(g,{op:'gather',id:site.id,count:'idle'}))
 assert.equal(e.path.length,1)
 console.log('PASS idle dispatch rechecks work, loads, construction, motion and concurrent reassignment')
}
{
 const {g,add,cmd,run}=realm()
 const a=add(g.buildings,'barracks',10),b=add(g.buildings,'barracks',-10)
 const ids=[a.id,b.id,b.id,1,999]
 cmd({op:'reinforce',ids,k:'guard',count:5})
 assert.equal(g.queue.filter(q=>q.at===a.id).length,3)
 cmd({op:'flags',ids:[a.id,b.id],p:{x:4,z:28}})
 assert.deepEqual(b.rally,a.rally)
 cmd({op:'reinforce',ids,k:'guard',count:'fill'})
 assert.equal(g.queue.length,30)
 assert.equal(g.stock.food,10000-35*30)
 run(4.1)
 assert.deepEqual(g.folk.map(u=>u.origin),[a.id,b.id])
 assert(g.folk.every(u=>u.path.at(-1)?.z===28))
 g.stock.food=35
 cmd({op:'reinforce',ids,k:'guard',count:15})
 assert.equal(g.queue.length,29)
 assert.equal(g.stock.food,0)
 assert(execute(g,{op:'reinforce',ids,k:'muster',count:'fill'}))
 g.tech.muster=true;assert.equal(trainingTime(g,troops.guard),3)
 console.log('PASS 2 queues, shared flag, 15 slots each, exact payment, limited funds and technology')
}
{
 const {g,work,cmd,run,add}=realm()
 const u=work()
 for(const x of [3,6,9,16])add(g.trees,'wood',x)
 const p={x:1,z:-2},b={x:12,z:2},trees=g.trees.slice(0,3).map(({x,z})=>({x,z}))
 const order={op:'area',k:'clear',p,b,trees}
 cmd(order);assert.equal(g.stock.wood,10000)
 run(32)
 assert.equal(g.jobs.length,0);assert.equal(g.stock.wood,10096)
 assert(!g.trees[3].cut)
 assert(execute(g,order))
 assert(execute(g,{...order,trees:[{x:16,z:0}]}))
 cmd({op:'area',k:'level',p,b:{x:10,z:7}})
 const job=g.jobs[0]
 assert.equal(job.parts.length,4)
 cmd({op:'cancel',id:job.id});assert(!g.edits.length)
 cmd({op:'area',k:'raise',p,b:{x:10,z:7}})
 run(60);assert.equal(g.edits.length,4)
 assert(!u.task)
 console.log('PASS area visits, 3 cuts, no double reward, boundaries, cancellation and 4 earthworks')
}
for(const [kind,k] of [['sawmill','wood'],['mine','stone']]){
 const {g,work,add,cmd,run}=realm()
 const u=work()
 add(k==='wood'?g.trees:g.sites,k,6)
 cmd({op:'build',k:kind,p:{x:0,z:0}})
 run(30)
 const b=g.buildings.at(-1)
 assert.equal(b.kind,kind)
 const mesh=new Mesh()
 buildModel(mesh,g,b)
 assert(mesh.n>0&&mesh.array.every(Number.isFinite))
 const stock=g.stock[k]
 cmd({op:'staff',id:b.id,count:1})
 assert.equal(u.job,(k==='wood'?g.trees:g.sites)[0].id)
 run(16)
 assert(g.stock[k]>stock)
 assert.equal((g.stock[k]-stock)%(k==='wood'?7:6),0)
 console.log('PASS',kind,'construction, geometry, workforce and delivery bonus')
}
{
 const {g,add,cmd,run}=realm()
 const u=add(g.folk,'guard',0),v=add(g.folk,'guard',0,1)
 u.path=[{x:7,z:0}]
 v.path=Array.from({length:70},(_,i)=>({x:(i+1)/10,z:1}))
 for(let i=0;i<21;i++)step(g,.05)
 assert(Math.abs(u.x-v.x)<1e-8)
 cmd({op:'assault',ids:[u.id],p:{x:20,z:0},via:{x:3,z:11}})
 run(4);assert(u.z>10)
 run(10);assert.equal(u.x,20);assert(!u.via)
 console.log('PASS same pace with 1 or 70 waypoints, flank before objective')
}
{
 const ids=Array.from({length:10000},(_,i)=>30000001+i*3)
 const order=encodeOrder({op:'stop',ids})
 assert(JSON.stringify(order).length<60000)
 assert.deepEqual(decodeOrder(order).ids,ids)
 assert.equal(decodeOrder({deltas:[1,-1]}),null)
 const g={folk:ids.map(id=>({id,kind:'guard',x:3,z:4,path:[],hp:15,maxHp:20,angle:1.123,walk:0,assault:{x:3,z:4}})),rival:{folk:[{kind:'worker',id:42,x:1,z:0,path:[1],side:0}]}}
 const restored=unpackView(JSON.parse(JSON.stringify(packView(g))))
 assert.equal(restored.folk[494].id,ids[494])
 assert.equal(restored.rival.folk[0].enemy,true)
 const state=await encodeState(g)
 assert(state.startsWith('gz1:'))
 assert.deepEqual(await decodeState(state),g)
 assert.deepEqual(await decodeState('{"time":2}'),{time:2})
 console.log('PASS 10k selection, compact snapshots, old JSON and compressed state')
}
