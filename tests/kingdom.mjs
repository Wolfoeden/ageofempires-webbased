import {DatabaseSync} from "node:sqlite";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
import * as core from '../game/core.ts';

// Test the route in process against the migration and SQLite without opening network ports.
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0000_duels.sql','utf8'));
class Statement {
  constructor(sql){this.sql=db.prepare(sql)}
  bind(...params){this.params=params;return this}
  async first(){return this.sql.get(...this.params)}
  async run(){return {meta:this.sql.run(...this.params)}}
}
const DB={prepare(sql){return new Statement(sql)},batch(stmts){return Promise.all(stmts.map(s=>s.run()))}};
let now=Date.now();
const source=readFileSync('app/api/match/route.ts','utf8')
  .replace(/^import .*$/gm,'').replace('export async function POST','async function POST');
const post=Function('env','Date','core','const {seats,advance,empty,order,end}=core;'+stripTypeScriptTypes(source)+';return POST;')({DB},{now:()=>now},core);
const uid=()=>crypto.randomUUID();
const blue=uid(),red=uid(),other=uid();let room=uid();
async function request(key,act,extra={},expected=200){
  const res=await post(new Request('https://duell.test/api/match',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({room,key,act,...extra})}));
  const json=await res.json();
  if(expected)assert.equal(res.status,expected,JSON.stringify(json).slice(0,120));
  assert.ok(!JSON.stringify(json).includes(key));
  return json;
}
const options={civ:'goten',size:4,map:'furt',peace:60,minutes:20,mode:'flags',wealth:2,limit:80,fog:true,ai:2};
const setup=await request(blue,'create',{opt:options});
assert.deepEqual(setup.opt,options);
assert.deepEqual((await request(other,'peek')).opt,options);
const [a,b]=await Promise.all([request(red,'join',{},0),request(other,'join',{},0)]);
assert.equal([a,b].filter(s=>s.g).length,1);const guest=a.g?red:other;
assert.equal((await request(guest,'sync')).side,1);
assert.deepEqual((await request(blue,'sync')).g,(await request(guest,'sync')).g);
console.log('PASS: host settings, invite preview, concurrent joins, third player rejected');
now+=4000;
const g=(await request(blue,'sync')).g;
assert.equal(g.w*g.h,core.W*core.H*16);
const build={seq:1,cmd:{op:'build',kind:'house',x:core.keep(g,0).x+330.34,y:g.h/2-3.1}};
await Promise.all([request(blue,'order',build),request(guest,'order',{seq:1,cmd:{op:'buy',kind:'worker'}})]);
await request(blue,'order',build);
now+=24000;
const host=await request(blue,'sync'),client=await request(guest,'sync');
assert.deepEqual(host.g,client.g);
assert.equal(host.g.units.length,22);
assert.equal(core.room(host.g,0),24);
assert.equal(host.g.units.filter(v=>v.kind==='house')[0].x,core.snap(build.cmd).x);
const rejected=await request(blue,'order',{seq:2,cmd:build.cmd});
assert.ok(rejected.note);
assert.ok((await request(blue,'order',{seq:3,cmd:{...build.cmd,x:g.w/2}})).note);
assert.ok((await request(blue,'order',{seq:4,cmd:{op:'send',ids:[11,12,13],attack:true,x:260,y:455}})).note);
console.log('PASS: free placement, food, duplicate prevention, reconnect, water and overlap blocking, unit ownership');
const c=core.keep(g,0),r=core.keep(g,1);
await request(guest,'order',{seq:2,cmd:{op:'send',ids:[11,12,13],attack:true,...c}});
await request(blue,'order',{seq:5,cmd:{op:'send',ids:[1,2,3],...r,attack:true}});
for(let i=0;i<42;i++){
  now+=1900;
  const [x,y]=await Promise.all([request(blue,'sync'),request(guest,'sync')]);
  assert.deepEqual(x.g,y.g);
  if(i<14)assert.equal(x.g.units[0].hp,core.stats.guard.life);
}
console.log('PASS: peace timer and 42 synchronized battle snapshots');
await request(guest,'order',{seq:3,cmd:{op:'giveup'}});
assert.equal((await request(blue,'sync')).g.winner,0);
room=uid();
await request(blue,'create');assert.ok((await request(blue,'cancel')).closed);await request(red,'join',{},404);
for(const size of [1,2,3,4,5])for(let s of [0,1])for(let f of [0,1]){
 const g=core.empty({map:'furt',size,wealth:2}),b=core.keep(g,s);
 g.units=g.units.filter(u=>u.side===s)
 let x=core.mid(g)+(s?-242:242), y=g.flags[f].y;
 for(let n=0;n<40&&core.place(g,'tower',{x,y});n++)y+=10;
 const msg=core.order(g,s,{op:'build',kind:'tower',x,y});assert.equal(msg,'');
 const builder=g.units.find(u=>u.site);
 let crossed=0;
 for(let i=0;i<680;i++){core.tick(g);if(Math.abs(builder.x-g.w/2)<74){crossed++;assert.ok(Math.abs(g.flags[f].y-builder.y)<30)}if(!builder.site)break}
 assert.ok(crossed>0);assert.equal(g.units.at(-1).left,0);
}
console.log('PASS: 20 cross-river work parties across both seats and bridges and five sizes');
const town=core.empty();town.p[0].stock.fill(2000);
const buy=kind=>core.order(town,0,{op:'buy',kind});
assert.ok(buy('bow'));assert.ok(buy('horse'));assert.ok(buy('age3'));
assert.equal(buy('age2'),'');core.advance(town,180);
assert.equal(town.p[0].age,2);
assert.equal(buy('tools'),'');core.advance(town,290);
assert.deepEqual(core.economy(town,0).rate,[9,6,3,3]);
assert.equal(buy('age3'),'');core.advance(town,550);
assert.equal(town.p[0].age,3);assert.equal(town.p[0].hp,2600);
assert.ok(core.damage(town,'ram',0,'castle')>core.damage(town,'ram',0,'guard')*5);
assert.ok(core.damage(town,'spear',0,'horse')>core.damage(town,'spear',0,'guard')*2);
const flags=core.empty({mode:'flags',size:3,map:'tal',minutes:5});
for(let i=0;i<2;i++)Object.assign(flags.units[i],{x:flags.flags[i].x,y:flags.flags[i].y});
core.advance(flags,2050);assert.equal(flags.winner,0);assert.equal(flags.reason,'Fahnensieg');
for(let size of [1,2,3,4,5])for(const map of ['furt','tal']){
 const g=core.empty({size,map,minutes:5,peace:60,mode:'siege'});
 core.advance(g,3000);assert.equal(g.winner,2);
}
console.log('PASS: upgrades, troop prerequisites, counters, flag victory and tied siege games on all ten maps');

room=uid();
const world={...options,civ:'perser',mode:'realm',size:8,minutes:0};
const game=await request(blue,'create',{opt:world});
assert.equal(game.opt.minutes,0);
const on=await request(red,'join',{civ:'goten'});
assert.equal(on.g.p[1].civ,'goten');assert.equal(on.g.p[0].civ,'perser');
now+=3600;
const startWorld=await request(blue,'sync');
assert.ok(startWorld.g.t>0);
await request(red,'sync');
const workerJob=await request(blue,'order',{seq:1,cmd:{op:'buy',kind:'worker'}});
assert.equal(workerJob.g.p[0].queue.length,1);
now+=120*86400000;
const paused=await request(blue,'sync');
assert.equal(paused.waitingPeer,true);assert.ok(paused.clock-workerJob.clock<=50);
now+=60000;
assert.equal((await request(blue,'sync')).clock,paused.clock);
const back=await request(red,'sync');
assert.equal(back.waitingPeer,false);assert.equal(back.g.p[0].queue.length,0);
now+=2500;
const resumed=await request(blue,'sync');
assert.equal(resumed.clock,back.clock+25);assert.equal(resumed.g.winner,null);
assert.deepEqual((await request(red,'sync')).g,resumed.g);
console.log('PASS: independent civilization choices, simulated 120-day absence, paused server, both seats resume the same world');

for(const layout of Object.keys(core.layouts)){
  room=uid();
  const plan=core.layouts[layout].seats,players=plan.map(()=>uid());
  const invite=await request(players[0],'create',{opt:{layout,mode:'realm',size:3,wealth:2}});
  assert.equal(invite.taken.length,plan.length);
  if(plan.length>2){
    assert.ok((await request(other,'join',{slot:2})).waiting);
    assert.ok((await request(other,'cancel')).closed);
    assert.equal((await request(uid(),'peek')).taken[2],false);
  }
  await Promise.all(players.slice(1).reverse().map((key,i)=>request(key,'join',{slot:players.length-i-1,civ:'rom'})));
  await request(uid(),'join',{},409);
  await request(uid(),'sync',{},403);
  const clients=await Promise.all(players.map(key=>request(key,'sync')));
  assert.deepEqual(clients.map(v=>v.side),plan);
  for(const client of clients){
    assert.deepEqual(client.g,clients[0].g);
    for(const key of players)assert.ok(!JSON.stringify(client).includes(key));
    assert.equal(client.g.p[0].civ,'goten');
    assert.equal(client.g.p[1].civ,'rom');
  }
  now+=3700;
  const results=await Promise.all(players.map(key=>request(key,'order',{seq:1,cmd:{op:'buy',kind:'worker'}})));
  assert.ok(results.every(x=>x.seq===1&&!x.note));
  const snapshot=(await request(players[0],'sync')).g;
  snapshot.p.forEach((v,s)=>assert.equal(v.queue.length,plan.filter(i=>i===s).length));
  for(let n=0;n<3;n++){
    now+=2300;
    for(const id of core.realms(snapshot))assert.equal((await request(players[plan.lastIndexOf(id)],'sync')).waitingPeer,false);
  }
  assert.equal((await request(players[0],'sync')).waitingPeer,false);
  await request(players[0],'order',{seq:1,cmd:{op:'giveup'}});
  assert.ok(!(await request(players[0],'sync')).g.p[0].out);
}
console.log('PASS: all nine layouts, simultaneous seats and independent order counters, privacy and shared presence');

{
 room=uid();
 await request(blue,'create',{opt:{mode:'realm',layout:'joint',size:4}});
 await request(other,'join',{slot:1});await request(red,'join',{slot:2});
 now+=3700;
 const {g}=await request(other,'sync'),home=core.keep(g,0);
 const pt=core.snap({x:home.x+244,y:home.y+431}),before=core.height(g,pt);
 const result=await request(other,'order',{seq:1,cmd:{op:'shape',kind:'raise',a:pt,b:pt,ids:[]}});
 assert.ok(!result.note,result.note);assert.ok(result.g.earth.sites.length);
 let world;
 for(let i=0;i<20;i++){
   now+=1900;
   world=(await request(blue,'sync')).g;
   const rival=(await request(red,'sync')).g;
   assert.deepEqual(rival.earth,world.earth);
   if(!world.earth.sites.length)break;
 }
 assert.equal(world.earth.sites.length,0);assert.ok(core.height(world,pt)>before+50);
 assert.deepEqual((await request(other,'sync')).g.earth,world.earth);
 console.log('PASS: teammate orders earthwork, all three players see the same finished hill');
}
