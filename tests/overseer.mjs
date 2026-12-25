import * as C from '../game/core.ts';
import assert from 'node:assert/strict';
const {empty,order,keep,tick,advance,height,solid,project,ground,snap,dist,place,relief}=C;
const g=empty({mode:'sandbox',size:4}),home=keep(g,0);
const pt=(x,y)=>snap({x:home.x+x,y:home.y+y});
const a=pt(244,431),b=pt(436,431);
const run=(kind,a,b=a,ids=[])=>{
 const msg=order(g,0,{op:'shape',kind,a,b,ids});assert.equal(msg,'',kind+' '+msg);
 const work=g.earth.sites.at(-1),start=g.t;
 while(g.earth.sites.includes(work)&&g.t-start<1000)tick(g);
 assert.equal(work.work,work.total,kind+' incomplete');
 return work;
};
assert.equal(C.mine(g,1).length,0);
const base=height(g,a);
const other=empty(g.opt,g.seed);
run('raise',a,b);
assert.ok(height(g,a)>base+50);assert.equal(height(other,a),base);
assert.ok(C.high(g,a));assert.ok(!place(g,'tower',a));
const restored=JSON.parse(JSON.stringify(g));
for(let x=a.x-240;x<a.x+251;x+=13)for(let y=a.y-246;y<a.y+245;y+=23){
 const point={x,y};assert.equal(height(restored,point),height(g,point));
 assert.ok(dist(ground(g,project(g,point)),point)<.04);
}
run('cut',a,b);assert.ok(height(g,a)<20);
run('level',a,b);assert.ok(!place(g,'field',a));
run('road',a,b);assert.equal(C.surfaceSpeed(g,a),1.35);
run('plant',a);assert.ok(place(g,'field',a));
run('clear',a);assert.equal(place(g,'field',a),'');
assert.ok(order(g,0,{op:'work',ids:[4],node:g.nodes.length-1}));
const r=run('raise',b,b,[4]);assert.ok(r);
assert.equal(order(g,0,{op:'shape',kind:'cut',a:b,b,ids:[4]}),'');
let j=g.earth.sites[0];assert.ok(order(g,1,{op:'recall',id:j.id}));
assert.equal(order(g,0,{op:'recall',id:j.id}),'');assert.equal(g.units[3].site,0);
assert.ok(order(g,0,{op:'shape',kind:'cut',a:home,b:home,ids:[]}));
assert.ok(order(g,0,{op:'shape',kind:'bogus',a,b,ids:[]}));
for(let i=0;i<50;i++){C.bot(g);tick(g)}assert.equal(C.mine(g,1).length,0);
console.log('PASS: supervised terrain, road speed, forests, fields, protected foundations, cancellation, save and projection');
for(const kind of ['lake','ridge','river','wood']){
 const q=empty({size:2,wealth:2,map:kind==='river'?'furt':'tal'});
 const c={x:q.w/2,y:q.h/2};
 q.land=[];q.nodes=q.nodes.slice(0,8);
 if(kind==='wood')q.nodes.push({...c,item:1,rich:false});
 if(kind==='lake'||kind==='ridge')q.land.push({...c,type:kind==='lake'?3:1,r:124,flip:false});
 const l=snap({x:c.x-235,y:c.y}),r=snap({x:c.x+235,y:c.y});
 const msg=order(q,0,{op:'wall',a:l,b:r});assert.equal(msg,'',kind+' '+msg);
 advance(q,750);
 const chain=q.units.filter(u=>u.kind==='wall');
 assert.ok(chain.length>=11);assert.ok(chain.every(v=>!v.left),kind+' failed '+chain.filter(v=>v.left).length);
 if(kind==='lake'||kind==='ridge')assert.ok(solid(q,c));
}
console.log('PASS: continuous finished wall spans over lake, rock, wood and river');
for(const kind of ['worker','guard']){
 const q=empty({size:2}),u=q.units.find(v=>v.kind===kind),enemy=C.troops(q,1).find(v=>v.kind==='bow');
 q.units=[u,enemy];q.land=[];
 Object.assign(u,{x:1100,y:820,job:-1,goal:null});
 Object.assign(enemy,{x:1285,y:820,hp:15});
 tick(q);assert.ok(u.retort===enemy.id);
 advance(q,42);assert.equal(enemy.hp,0);assert.ok(u.x>1200);
}
const q=empty({size:2}),u=q.units[0],attacker=C.troops(q,1)[2];
q.units=[u,attacker];q.land=[];
Object.assign(u,{x:1100,y:820});Object.assign(attacker,{x:1285,y:820});
assert.equal(order(q,0,{op:'stance',ids:[u.id],hold:true}),'');advance(q,17);
assert.equal(u.x,1100);assert.ok(u.hp<C.stats.guard.life);
console.log('PASS: targeted retaliation against distant archers and hold stance');
