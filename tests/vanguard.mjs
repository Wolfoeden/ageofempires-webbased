import * as C from '../game/core.ts';
import assert from 'node:assert/strict';
const {empty,armyStrength,advance,tick,order,keep,troops,dist,centerOf,wallLine}=C;
const g=empty({size:4,civ:'rom',wealth:2});
const h=keep(g,0),p=g.p[0];p.age=4;p.stock.fill(20000);
const ok=cmd=>assert.equal(order(g,0,cmd),'');
const build=(kind,x,y)=>{
  const at=C.snap({x:h.x+x,y:h.y+y});
  ok({op:'build',kind,...at});const v=g.units.at(-1);
  advance(g,g.t+380);assert.equal(v.left,0);return v;
};
const a=build('field',244,431),b=build('field',340,479);
assert.ok(a.crop>0);assert.ok(b.crop>0);assert.equal(C.fieldYield(g,a,0),4);
const w=g.units.find(u=>u.plot===a.id);
assert.ok(w&&dist(a,w)<80);
const before=C.economy(g,0).rate[0];
ok({op:'stop',ids:[w.id]});assert.equal(C.economy(g,0).rate[0],before-4);
ok({op:'tend',id:a.id,ids:[w.id]});
const place=kind=>{
  for(let i=0;i<60;i++){
    const x=370*Math.cos(i*2.4),y=370*Math.sin(i*2.4);
    if(!C.place(g,kind,{x:h.x+x,y:h.y+y}))return build(kind,x,y);
  }
  throw Error(kind);
};
const church=place('church'),barracks=place('barracks');
ok({op:'buy',kind:'priest',base:church.id});
ok({op:'buy',kind:'legion',base:barracks.id});
advance(g,g.t+90);
const priest=g.units.find(v=>v.kind==='priest'),legion=g.units.find(v=>v.kind==='legion');
assert.ok(dist(priest,church)<138&&dist(legion,barracks)<138);
assert.ok(!troops(g,0).includes(priest));
Object.assign(legion,{x:a.x,y:a.y,hp:3});Object.assign(priest,{x:a.x+36,y:a.y});
ok({op:'heal',id:legion.id,ids:[priest.id]});tick(g);
assert.equal(legion.hp,19);assert.equal(legion.healed,g.t);
console.log('PASS: adjacent farms, harvest, reassigning, priest and legion deployment, targeted healing');
const u=C.snap({x:h.x-182,y:h.y+445}),v={x:u.x+320,y:u.y+96};
const wall=wallLine(u,v);assert.ok(wall.length>7);
for(let i=1;i<wall.length;i++){
  const q=wall[i];assert.ok(dist(q,wall[i-1])<=39.001);
  assert.ok(Math.abs((v.x-u.x)*(q.y-u.y)-(v.y-u.y)*(q.x-u.x))<.00001);
}
ok({op:'wall',a:u,b:v});const cost=p.stock[3];
ok({op:'wall',a:v,b:{x:v.x+32,y:v.y+144}});
assert.equal(cost-p.stock[3],12*(wallLine(v,{x:v.x+32,y:v.y+144}).length-1));
advance(g,g.t+600);const walls=g.units.filter(v=>v.kind==='wall');
assert.ok(walls.every(v=>!v.left));ok({op:'gate',id:walls[4].id});
assert.equal(walls[4].kind,'gate');
const baseDamage=C.damage(g,'ram',1,'wall',0);
ok({op:'doctrine',kind:'warden'});assert.ok(C.damage(g,'ram',1,'wall',0)<baseDamage);
const gold=p.stock[2];ok({op:'doctrine',kind:'campaign'});assert.equal(gold-p.stock[2],150);
assert.ok(C.damage(g,'ram',0,'wall',1)>baseDamage);
console.log('PASS: collinear walls, connected corners, automatic work queue, gates, doctrine effects');
for(const layout of ['duel','teams','trio','free']){
  const b=empty({mode:'battle',layout,civ:'rom'});
  for(const s of C.realms(b)){
    const list=troops(b,s);
    assert.equal(list.length,166);assert.equal(armyStrength(b,s).total,60640);
    for(const form of C.formations){
      const plan=C.formationPlan(b,list,{x:1152,y:960},form);
      assert.equal(new Set(plan.map(q=>q.v.id)).size,list.length);
      assert.ok(plan.every(q=>Number.isFinite(q.at.x)&&Number.isFinite(q.at.y)));
      if(form==='pincer')assert.ok(plan.filter(q=>q.route.length>=2).length>90);
    }
    assert.equal(order(b,s,{op:'send',attack:true,ids:list.map(u=>u.id),x:1152,y:960,formation:'wedge'}),'');
  }
  advance(b,250);assert.ok(b.p.every(p=>p.kills>0));assert.equal(b.p.reduce((n,p)=>p.kills+n,0),b.p.length*60640-b.units.reduce((n,v)=>v.hp+n,0));
  if(layout==='teams'){
    order(b,1,{op:'giveup'});assert.equal(b.winner,null);order(b,3,{op:'giveup'});assert.equal(b.winner,0);
  }
}
const sim=empty({mode:'battle',civ:'rom'});
order(sim,0,{op:'send',attack:true,ids:troops(sim,0).map(v=>v.id),...centerOf(troops(sim,1)),formation:'pincer'});
for(let i=0;i<2400&&sim.winner===null;i++){C.bot(sim);tick(sim)}
assert.notEqual(sim.winner,null);
console.log('PASS: five formation plans, multi-army encounters, alliance victory and full battle against AI');
