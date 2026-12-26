import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {landscape,camera} from '../public/welt/world.js'
import {found,attach,syncLandscape,assign,meshes,home,field,local,project} from '../public/welt/realm.js'
import {step,start,plan,recruit,cancel,command} from '../public/tal/sim.js'
import {change} from '../game/crown.ts'
const map=await landscape(async path=>gunzipSync(await readFile(new URL('../public/welt/'+path,import.meta.url))))
let g=found(map)
const run=sec=>{for(let i=0;i<sec*30;i++)step(g,1/30)}
const before={...g.stock}
run(90)
for(const k in before)assert(g.stock[k]>before[k],k)
assert(g.trees.length>5)
for(const [w,h] of [[1440,840],[389,849],[796,380]]){
 const c=camera(map,home,w,h)
 for(const target of g.buildings){
  const [x,y]=project(c,g,target)
  const p=local(c.cast(x,y))
  assert(Math.hypot(p.x-target.x,p.z-target.z)<.2)
 }
}
console.log('PASS: income and picking on real plateau')
assert(plan(g,'house',{x:0,z:-4}).error)
assert(plan(g,'field',{x:2000,z:0}).error)
for(const [kind,x,z,b] of [['field',-4,14],['house',6,16],['tower',-24,0],['wall',-20,-24,{x:11,z:-18}]]){
 const prev=g.buildings.length
 const job=plan(g,kind,{x,z},b)
 assert.equal(start(g,job),'',kind+' '+job.error)
 run(1)
 g=attach(JSON.parse(JSON.stringify(g)),map)
 run(120)
 assert.equal(g.jobs.length,0,kind)
 assert.equal(g.buildings.length,prev+job.parts.length)
}
assert.equal(g.folk.length,11)
const cash=g.stock.wood
assert.equal(start(g,plan(g,'house',{x:0,z:20})),'')
cancel(g,g.jobs[0].id);assert.equal(cash,g.stock.wood)
assert.equal(recruit(g,'knight'),'')
assert.equal(assign(g,[g.folk[0].id],'wood'),1)
assert.equal(command(g,g.folk.filter(o=>o.kind==='knight').map(o=>o.id),{x:1,z:17},null,'wedge'),3)
const p={x:-29,z:17},initial=g.surface(p.x,p.z)
const work=(kind,o)=>{
 const job=plan(g,kind,o)
 assert.equal(start(g,job),'',kind+' '+job.error)
 run(90);assert.equal(g.jobs.length,0,kind)
 syncLandscape(g,map)
}
work('raise',p)
assert(g.surface(p.x,p.z)>initial+.7)
const restored=await landscape(async path=>gunzipSync(await readFile(new URL('../public/welt/'+path,import.meta.url))))
const restoredGame=attach(JSON.parse(JSON.stringify(g)),restored)
assert.equal(restoredGame.surface(p.x,p.z),g.surface(p.x,p.z))
work('cut',p);assert(Math.abs(g.surface(p.x,p.z)-initial)<.03)
work('level',p)
const tree=g.trees.find(t=>!t.cut)
work('clear',tree)
assert(tree.cut&&map.cuts.has(tree.seed))
console.log('PASS: hills persist in world height samples, flattening, logging and resource reassignment')
const l={people:[],bouts:[]}
const a=crypto.randomUUID(),b=crypto.randomUUID(),d=crypto.randomUUID()
let now=100000
const post=(key,op='watch',target,stance)=>change(l,{key,op,target,stance},now)
const id=post(a).me.id
post(b);post(d)
assert(!post(b,'ready').online.length)
assert(!post(b,'attack',id).battle)
post(a,'ready')
now+=15000
post(b,'ready')
assert(!post(b,'attack',id).battle)
post(a,'ready')
const res=post(b,'attack',id)
assert(res.battle)
assert(!JSON.stringify(res).includes(a))
assert(!JSON.stringify(res).includes(b))
assert(!post(d,'ready').online.length)
assert(!post(d,'attack',id).battle)
assert.equal(post(a,'order',null,1).battle.stance,1)
assert.equal(post(a,'order',null,2).battle.stance,1)
now+=15000
const battle=post(a).battle
assert.equal(battle.units.length,20)
const draw=meshes()
for(const spot of [home,field]){
 const m=draw(g,camera(map,spot,1100,800),battle)
 assert(m.every(buf=>buf.length>0&&buf.every(Number.isFinite)))
}
now+=44000
assert.equal(post(a).me.w,1)
assert.equal(post(b).me.l,1)
assert.equal(post(a).me.points,25)
assert.equal(post(b).top[0].id,id)
assert.equal(post(a,'ready').ready,false)
assert.equal(l.bouts.length,0)
console.log('PASS: construction, work resumption, recruits, online expiry, simultaneous battle, rating and protection')

// Rendering must leave both the solo save and the shared simulation intact.
{
 const test=found(map),drawScene=meshes()
 const poses=[{...home,d:116},{x:4858.2,z:3415,d:16.4,p:.41,a:-.42},{x:4891,z:3402,d:12.5,p:.36,a:.59}]
 const loads=new Set(),jobs=new Set()
 let cached,changed
 for(let j=0;j<90;j++){
  for(let n=0;n<12;n++)step(test,1/60)
  const c=camera(map,poses[j%poses.length],j%2?390:1440,j%2?844:840)
  const before=JSON.stringify(test)
  const [town,folk,shade]=drawScene(test,c)
  assert.equal(JSON.stringify(test),before)
  assert(folk.length&&folk.every(Number.isFinite)&&folk.effects.every(Number.isFinite))
  if(cached)assert.equal(town,cached)
  else {
   assert(town.every(Number.isFinite)&&shade.length===4*1024*1024)
   assert(shade.some((x,i)=>i%4===2&&x>0))
   assert(town.groups.length>50)
   cached=town
  }
  assert(town.ranges.length&&!(town.ranges.length%2))
  for(let i=0;i<town.ranges.length;i++){
    const a=town.ranges[i]
    assert(a%21===0&&a>=0&&a<=town.length)
    if(i>0)assert(a>town.ranges[i-1])
  }
  // Wheat and field workers must remain visible together at minimum range.
  if(j%3===1){
   const b=town.groups.find(o=>o.id===7)
   assert(town.ranges.some((a,i,r)=>i%2===0&&a<=b.start&&r[i+1]>=b.end))
  }
  for(const u of test.folk){
   if(u.load)loads.add(u.load)
   if(u.timer<0&&!u.path.length)jobs.add(u.job)
  }
  if(j===0)changed=folk
  if(j===6)assert(folk.some((n,k)=>n!==changed[k]))
 }
 assert.deepEqual(loads,new Set(['food','wood','stone']))
 assert(jobs.size>=5)
 console.log('PASS: working poses and loads, field sightline, camera culling, effect buffers and save isolation')
}

