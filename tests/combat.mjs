import assert from 'node:assert/strict'
import {face,contestOrder,contestStep,perspective} from '../public/welt/contest.js'
import {protect} from '../public/welt/siege.js'
import {ranks} from '../public/welt/ranks.js'
import {troops} from '../public/welt/rules.js'
import {distance} from '../public/tal/world.js'

// Exercise the real contest loop on an unobstructed grassland, independent
// of the particular terrain seed or the player's economic simulation.
function field(n=2){
 const realms=Array.from({length:n},(_,side)=>({
   contest:{side},tech:{},time:0,next:side*1e7+1,rev:0,folk:[],boats:[],edits:[],buildings:[],
   jobs:[],sites:[],trees:[],surface:()=>0,blocked:()=>false
 }))
 function unit(side,kind,x,z=0){
  const g=realms[side]
  const u={id:g.next++,kind,x,z,walk:0,angle:0,path:[],timer:0,speed:troops[kind].speed}
  g.folk.push(u)
  protect(g);face(realms)
  return u
 }
 const send=(op,units,options={})=>assert.equal(contestOrder(realms[0],{op,ids:units.map(u=>u.id),...options}),'')
 const run=seconds=>{for(let i=0;i<Math.round(seconds*20);i++)contestStep(realms,.05)}
 return {realms,unit,send,run}
}
{
 const {unit,send,run,realms}=field(3)
 const allies=[unit(0,'guard',0,1),unit(0,'guard',0,-1),unit(0,'guard',0,2)]
 const far=unit(0,'guard',300),reserve=unit(0,'guard',0,4)
 const focus=unit(1,'guard',24),other=unit(1,'guard',24,2),worker=unit(1,'worker',22)
 unit(2,'guard',23,2)
 send('attack',allies,{id:focus.id})
 assert.deepEqual(new Set(allies.map(u=>u.target)),new Set([focus.id,other.id]))
 assert(!reserve.target&&!far.target)
 assert(contestOrder(realms[0],{op:'attack',ids:[worker.id],id:focus.id}))
 assert(contestOrder(realms[0],{op:'attack',ids:[allies[0].id],id:reserve.id}))
 run(.2)
 assert(allies.every(u=>u.path.length)&&!far.path.length&&!reserve.path.length)
 send('move',allies,{p:{x:-25,z:0}})
 run(10)
 assert(allies.every(u=>!u.target&&!u.auto&&u.x===-25))
 console.log('PASS: selected troops engage a nearby squad in one realm, and retreat overrides the attack')
}
{
 const {unit,send,run}=field()
 const soldier=unit(0,'knight',0),foe=unit(1,'guard',17)
 foe.hp=10;foe.hold=true
 send('assault',[soldier],{p:{x:42,z:0}})
 run(4.1)
 assert.equal(foe.hp,0)
 assert(soldier.fired>0&&foe.flash===soldier.fired)
 assert(soldier.x<20&&soldier.path.length>0)
 run(9)
 assert.equal(soldier.x,42)
 assert(!soldier.auto&&!soldier.assault)
 console.log('PASS: attack-move interrupts the march, records the melee hit, then resumes to the chosen point')
}
{
 const {unit,run,send,realms}=field()
 const guard=unit(0,'knight',0),far=unit(0,'guard',-200),victim=unit(0,'worker',3)
 const bow=unit(1,'archer',16)
 bow.hp=8
 assert.equal(contestOrder(realms[1],{op:'attack',ids:[bow.id],id:victim.id}),'')
 run(.8)
 assert.equal(victim.hp,victim.maxHp-10)
 assert.equal(guard.pursuit,bow.id)
 assert(guard.x>0&&!far.path.length)
 run(4)
 assert.equal(bow.hp,0)
 run(5)
 assert(distance(guard,{x:0,z:0})<1)
 const bystander=unit(1,'worker',3)
 run(3)
 assert.equal(bystander.hp,0) // Hostile workers are valid automatic targets.
 send('assault',[guard],{p:{x:31,z:0}})
 run(1)
 send('stop',[guard])
 const marker=guard.x
 const threat=unit(1,'guard',marker+7)
 threat.hold=true
 run(1)
 assert.equal(guard.x,marker)
 threat.x=marker+1
 run(.2)
 assert.equal(guard.striking,threat.id)
 assert(guard.thrust&&threat.hp<threat.maxHp)
 console.log('PASS: escort retaliates against distant archers, returns to its post and holds when stopped')
}
{
 const {unit,realms,run,send}=field()
 const group=Array.from({length:9},(_,i)=>unit(0,i===0?'archer':'pike',-i,-i))
 const p={x:100,z:-4}
 const line=ranks(group,p,'line'),block=ranks(group,p,'block'),wedge=ranks(group,p,'wedge')
 assert(line.every(v=>v.x===p.x))
 assert.equal(new Set(block.map(v=>v.x)).size,3)
 assert.equal(new Set(wedge.map(v=>v.x)).size,5)
 assert(block[0].x<block[1].x)
 const reserve=unit(0,'pike',400)
 send('form',[...group,reserve],{p:{x:-4,z:-4},k:'block'})
 run(6)
 assert.equal(reserve.x,400)
 assert.equal(new Set(group.map(u=>u.z)).size,3)
 assert.equal(new Set(group.map(u=>u.x)).size,3)
 assert(contestOrder(realms[0],{op:'assault',ids:[group[0].id],p:{x:NaN,z:0}}))
 console.log('PASS: formations follow travel direction with ranged back ranks, local regrouping leaves a remote garrison alone')
}
{
 const {realms,unit}=field()
 const [a,b]=realms
 b.boats.push({id:b.next++,kind:'boat',aboard:[{secret:true}],boarding:{},line:{}})
 b.buildings.push({id:b.next++,kind:'bridge',stoneDeck:true,x:10,z:5,a:0,w:8})
 unit(1,'archer',5)
 const snap=perspective(a)
 assert.equal(snap.rival.boats[0].aboard,undefined)
 assert.equal(snap.rival.boats[0].boarding,undefined)
 assert.equal(snap.rival.boats[0].line,undefined)
 assert.equal(snap.rival.buildings[0].hp,750)
 console.log('PASS: enemy passenger and trade manifests stay private, stone bridge protection restored')
}
{
 const {unit,run}=field()
 const guard=unit(0,'guard',-.6,-.6)
 for(let i=0;i<64;i++)unit(1,'archer',500+i*3)
 const intruder=unit(1,'guard',.5,.5)
 run(.2)
 assert.equal(guard.striking,intruder.id)
 assert.equal(intruder.striking,guard.id)
 console.log('PASS: large army patrols find threats across adjacent sector boundaries')
}
{
 const {unit,run,realms,send}=field()
 const [a,b]=realms
 a.blocked=x=>x>9
 const ship={kind:'boat',id:b.next++,x:20,z:0,path:[]}
 b.boats.push(ship);protect(b)
 const archer=unit(0,'archer',-10)
 send('attack',[archer],{id:ship.id})
 run(7)
 assert(archer.x<=9&&ship.hp<ship.maxHp)
 console.log('PASS: archer attacks an offshore ship from a reachable firing position on the bank')
}
