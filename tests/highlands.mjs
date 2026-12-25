import assert from 'node:assert/strict';
import * as C from '../game/core.ts';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const {empty,place,snap,order,keep,room,advance,tick,dist,solid,high,stats}=C;
const town=empty({wealth:2,civ:'perser',size:4}),b=keep(town,0);
town.p[0].stock.fill(200000);
const cmd=data=>order(town,0,data),ok=data=>assert.equal(cmd(data),'');
const buy=(kind,base)=>ok({op:'buy',kind,base});
const spots=[];
for(let radius=242;radius<1700&&spots.length<48;radius+=153){
 for(let j=0;j<Math.floor(radius/25);j++){
   const a=snap({x:b.x+Math.cos(j*2.39)*radius,y:b.y+Math.sin(j*2.39)*radius});
   if(!place(town,'barracks',a)&&!place(town,'house',a)&&!place(town,'market',a)&&!place(town,'range',a)&&spots.every(v=>dist(v,a)>168))spots.push(a);
 }
}
assert.ok(spots.length>=40);
assert.ok(cmd({op:'buy',kind:'guard'}));
assert.equal(room(town,0),Infinity);
function build(kind){
  const spot=spots.shift();
  ok({op:'build',kind,x:spot.x+6.78,y:spot.y-3.25});
  const v=town.units.at(-1);
  assert.deepEqual({x:v.x,y:v.y},spot);
  return v;
}
const a=build('barracks'),d=build('barracks'),bow=build('range');
assert.ok(cmd({op:'buy',kind:'guard',base:a.id}));
advance(town,230);
for(const v of [a,d,bow])assert.equal(v.left,0);
assert.ok(cmd({op:'buy',kind:'guard',base:bow.id}));
assert.ok(cmd({op:'buy',kind:'guard',base:99999}));
ok({op:'rally',base:a.id,at:spots[0]});
ok({op:'rally',base:d.id,at:spots[1]});
buy('guard',a.id);buy('guard',d.id);buy('spear',a.id);buy('age2',0);
const p=town.p[0];
advance(town,269);
assert.deepEqual(p.queue.map(q=>q.left),[1,1,40,131]);
tick(town);
const recruits=town.units.filter(u=>u.born===270);
assert.equal(recruits.length,2);
for(const [i,base] of [a,d].entries()){
 assert.ok(dist(recruits[i],base)<135);
 assert.deepEqual(recruits[i].goal,base.rally);
}
const before=p.stock[0],id=p.queue[0].id;
ok({op:'cancel',id});
assert.equal(p.stock[0],before+C.costs.spear[0]);assert.ok(cmd({op:'cancel',id}));
assert.equal(p.queue[0].kind,'age2');
advance(town,405);
assert.equal(p.age,2);
buy('drill',a.id);buy('fletching',bow.id);buy('age3',0);
assert.ok(cmd({op:'buy',kind:'drill',base:d.id}));
advance(town,653);assert.equal(p.age,3);
buy('age4',0);buy('guard',d.id);assert.equal(p.queue.at(-1).total,30);
advance(town,960);assert.equal(p.age,4);assert.equal(p.hp,C.maxHP(p));
assert.ok(p.tech.includes('drill')&&p.tech.includes('fletching'));
console.log('PASS: grid, independent recruitment, per-producer rally, stale orders, research and four ages');
const market=build('market');
assert.ok(cmd({op:'trade',item:1,sell:true}));advance(town,1220);
assert.equal(market.left,0);
const gold=p.stock[2],wood=p.stock[1];
ok({op:'trade',item:1,sell:true});
assert.equal(p.stock[2],gold+60);assert.equal(p.stock[1],wood-100);
assert.ok(cmd({op:'trade',item:2,sell:false}));
for(let i=0;i<30;i++){
 build('house');advance(town,town.t+42);
}
assert.ok(C.mine(town,0).filter(u=>C.building(u.kind)).length>32);
for(let i=0;i<80;i++)buy('guard',i%2?a.id:d.id);
advance(town,town.t+1240);
const army=C.troops(town,0);
assert.ok(army.length>80);
ok({op:'send',ids:army.map(u=>u.id),attack:true,...keep(town,1)});
assert.ok(army.every(u=>u.goal));
assert.ok(town.units.every(u=>!solid(town,u)));
console.log('PASS: trading, 34 buildings, 80 pending orders and a single command for',army.length,'soldiers');
for(const size of [1,2,3,4,5])for(const map of ['tal','furt'])for(let seed=1;seed<=15;seed++){
  const g=empty({map,size},seed),home=keep(g,1);
  for(const z of g.nodes)assert.ok(!solid(g,z,30));
  for(const z of g.land){
    if(z.type===1||z.type===3)assert.ok(place(g,'tower',z));
    const q=C.ground(g,C.project(g,z));assert.ok(dist(q,z)<.02);
  }
  g.units=g.units.slice(0,1);
  const a=g.units[0];
  assert.equal(order(g,0,{op:'send',ids:[a.id],...home,attack:true}),'');
  for(let i=0;i<1500&&g.p[1].hp===C.BASE;i++){
    tick(g);assert.ok(!solid(g,a));
  }
  assert.ok(g.p[1].hp<C.BASE);
}
const h=empty({size:4}),hill=h.land.find(v=>v.type===2);
h.units=[h.units[2],h.units[10]];
Object.assign(h.units[0],{x:hill.x,y:hill.y});const slope=Array.from({length:36},(_,i)=>({x:hill.x+192*Math.cos(i),y:hill.y+192*Math.sin(i)}))
  .find(v=>C.height(h,hill)>C.height(h,v)+25&&!solid(h,v));
assert.ok(slope);Object.assign(h.units[1],slope);
tick(h);assert.equal(h.units[1].hp,stats.guard.life-Math.round(1.25*stats.bow.damage));
console.log('PASS: 150 seeded crossings, blocked mountain/lake sites and hill damage');

// Exercise the input controller separately from the browser and the network.
const src=readFileSync('game/client.ts','utf8').replace(/^import \{(.*)\} from '.\/core';/m,(_,args)=>'const {'+args.replace(/type \w+,?/g,'')+'}=C;').replace(/^import .*$/gm,'').replaceAll('export ','');
const win={devicePixelRatio:1};
const Duel=Function('C','Image','window','draw','minimap','visible',stripTypeScriptTypes(src)+';return Duel')(C,class{},win,()=>{},()=>{},()=>true);
const noop=()=>{},ui=new Duel(town.opt,null,null,noop,noop,noop,noop);
ui.g=town;ui.clock=town.t;ui.stamp=performance.now();ui.cam={x:390,y:220,w:900,h:600,scale:1};
const el={width:900,height:600,clientWidth:900,clientHeight:600,getBoundingClientRect:()=>({left:0,top:0})};
ui.bind(el,{getContext:noop});
const context={resetTransform:noop,clearRect:noop,setTransform:noop,save:noop,beginPath:noop,rect:noop,clip:noop,restore:noop};
const move=(x,y,pointerType='mouse')=>el.onpointermove({isPrimary:true,clientX:x,clientY:y,pointerType});
move(899,599);ui.frame(context,110);
assert.ok(ui.cam.x>390&&ui.cam.y>220);
const x=ui.cam.x;el.onpointerleave();ui.frame(context,160);assert.equal(ui.cam.x,x);
move(1,1,'touch');ui.frame(context,200);assert.equal(ui.cam.x,x);
move(1,1);ui.frame(context,250);assert.ok(ui.cam.x<x);
ui.resetPan();ui.release(C.ground(town,{x:a.x,y:C.project(town,a).y-38}),false,false);assert.equal(ui.ui.focus,a.id);
ui.buy('guard');assert.equal(p.queue.at(-1).base,a.id);
ui.release(spots[0],true,false);assert.deepEqual(a.rally,spots[0]);
console.log('PASS: mouse edge scrolling, pointer exit, touch isolation, barracks click and recruitment');

const battlefield=empty({mode:'battle',layout:'shared',civ:'rom'});
ui.g=battlefield;ui.side=0;ui.clear();Object.assign(ui.cam,{x:0,y:0,w:2304,h:1920,scale:.4});
el.setPointerCapture=noop;
const tap=v=>{
 const e={isPrimary:true,clientX:v.x*.4,clientY:v.y*.4,pointerType:'touch',pointerId:5,button:0};
 el.onpointerdown(e);el.onpointerup(e);
};
tap(battlefield.units.find(u=>u.side===0&&u.wing===-1));assert.equal(ui.ui.chosen.length,20);
tap(battlefield.units.find(u=>u.side===0&&!u.wing));assert.equal(ui.ui.chosen.length,126);
ui.chooseAll();ui.form('pincer');tap(C.troops(battlefield,1)[50]);
assert.ok(C.troops(battlefield,0).some(u=>u.route?.length>2));
ui.g=empty({map:'tal',civ:'rom'});ui.clear();ui.cam.scale=1;
const v=ui.g.units[0];
ui.release(C.ground(ui.g,{x:v.x,y:C.project(ui.g,v).y-22}),false,false);
assert.equal(ui.ui.chosen.length,3);
ui.form('line');ui.release({x:v.x+223,y:v.y+40},false,false);
assert.ok(C.troops(ui.g,0).every(u=>u.goal&&u.formation==='line'));
console.log('PASS: touch on wings, group selection, pincer attack and field movement');

{
 ui.g=empty({mode:'sandbox',size:4});ui.clear();ui.clock=500;
 Object.assign(ui.cam,{x:190,y:230,w:900,h:600,scale:1});
 ui.selectWorkers();assert.equal(ui.ui.workersTab,true);ui.tool('level');
 const touch=(pointerId,clientX)=>({pointerId,isPrimary:pointerId===1,clientX,clientY:290,pointerType:'touch',button:0});
 el.onpointerdown(touch(1,270));el.onpointerdown(touch(2,570));
 el.onpointermove(touch(2,720));el.onpointerup(touch(2,720));el.onpointerup(touch(1,270));
 assert.equal(ui.cam.scale,1.5);assert.equal(ui.ui.plan,null);assert.equal(ui.dragging,false);
 const home=C.keep(ui.g,0),a={x:home.x+244,y:home.y+431},b={x:home.x+436,y:home.y+431};
 ui.release(a,false,false);ui.release(b,false,false);
 assert.equal(ui.ui.plan.kind,'level');assert.ok(C.dist(ui.ui.plan.a,ui.ui.plan.b)>150);
 ui.startWorks();assert.equal(ui.g.earth.sites.length,1);assert.equal(ui.ui.tool,null);
 assert.equal(ui.g.units.filter(v=>v.site).length,1);
 console.log('PASS: pinch zoom without accidental work order, selected worker levels a strip');
}
