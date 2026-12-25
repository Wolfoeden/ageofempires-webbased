import * as C from '../game/core.ts';
import assert from 'node:assert/strict';
const g=C.empty({map:'tal',civ:'goten',size:8,mode:'realm',wealth:2},9417);
const p=g.p[0],base=C.keep(g,0);p.age=4;p.stock.fill(90000);
const send=cmd=>assert.equal(C.order(g,0,cmd),'',JSON.stringify(cmd));
const next=(dt=260)=>C.advance(g,g.t+dt);
function add(kind,at){
  send({op:'build',kind,x:at.x,y:at.y});
  return g.units.at(-1);
}
const hill=g.land.find(z=>z.type===2&&C.dist(z,base)<590&&!C.place(g,'town',z)&&C.height(g,z)>58);
assert.ok(hill);const town=add('town',hill);
assert.ok(C.height(g,town)>58);
next(440);assert.equal(town.left,0);
send({op:'buy',kind:'worker',base:town.id});next(40);
assert.ok(C.dist(g.units.at(-1),town)<148);
assert.ok(C.districtBlock(g,town,'trade'));
function near(kind){
 for(let d=184;d<=396;d+=38)for(let i=0;i<36;i++){
  const a={x:town.x+d*Math.cos(i),y:town.y+d*Math.sin(i)};
  if(!C.place(g,kind,a)&&C.dist(C.snap(a),town)<405)return add(kind,a);
 }
 throw Error(kind);
}
const market=near('market'),church=near('church'),fort=near('fort');
next(560);
for(const v of [market,church,fort])assert.equal(v.left,0);
assert.equal(C.settlement(g,town).level,2);
const before=C.economy(g,0).rate[2];
send({op:'district',base:town.id,kind:'trade'});
assert.equal(C.economy(g,0).rate[2],before+6);
assert.ok(C.order(g,0,{op:'district',base:town.id,kind:'shrine'}));
assert.ok(C.order(g,0,{op:'buy',base:fort.id,kind:'rider'}));
send({op:'buy',base:fort.id,kind:'thane'});send({op:'buy',base:church.id,kind:'medicine'});
next(130);const warrior=g.units.find(v=>v.kind==='thane');
assert.ok(warrior);assert.ok(C.damage(g,'bow',1,'thane')<C.damage(g,'bow',1,'guard'));
Object.assign(warrior,{x:church.x+80,y:church.y,hp:30});next(10);assert.ok(warrior.hp>=42);
assert.equal(C.civItem('perser','rider'),true);assert.equal(C.civItem('perser','thane'),false);
console.log('PASS: highland settlement, local villager, village development, trade income, unique troops, church healing');
let line=[];
for(let i=0;i<90;i++){
 const a=C.snap({x:base.x-280,y:base.y-110-i*16}),b={x:a.x+128,y:a.y+64};
 const sites=C.wallLine(a,b);if(sites.every(v=>!C.place(g,'wall',v))){line=sites;break}
}
assert.equal(line.length,5);const stone=p.stock[3];
send({op:'wall',a:line[0],b:line.at(-1)});
assert.equal(p.stock[3],stone-line.length*12);next(650);
const walls=g.units.filter(u=>u.kind==='wall');
assert.equal(walls.length,5);assert.ok(walls.every(u=>!u.left));
send({op:'remove',id:walls[2].id});const gate=add('gate',walls[2]);next(500);assert.equal(gate.left,0);
const restored=JSON.parse(JSON.stringify(g));next(25);C.advance(restored,g.t);assert.deepEqual(g,restored);
g.p[1].hp=0;C.tick(g);assert.equal(g.winner,null);assert.equal(p.crowns,1);assert.ok(C.peace(g));assert.ok(g.p[1].hp>0);
g.t=90*24*60*60*10;C.tick(g);assert.equal(g.winner,null);
console.log('PASS: paid wall chain, construction, removal, gate, save roundtrip and endless reigns');
for(const size of [8,10])for(const map of ['tal','furt']){
 const game=C.empty({size,map,mode:'siege'},1391);
 const unit=game.units[0];game.units=[unit];const target=C.keep(game,1);
 C.order(game,0,{op:'send',ids:[unit.id],attack:true,...target});
 for(let i=0;i<3300&&game.p[1].hp===C.BASE;i++)C.tick(game);
 assert.ok(game.p[1].hp<C.BASE);
}
console.log('PASS: end-to-end marches on both large map sizes');
