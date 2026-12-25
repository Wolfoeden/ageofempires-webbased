import {type Tool,toolLabel,stroke,crew,checkWorks,type Civ,type Formation,formationLabel,allied,realms,centerOf,military,rival,barrierKind,canTrain,height,ground,project,high,snap,needs,producer,solid,terrainNames,empty,advance,tick,order,bot,troops,keep,dist,fit,building,labels,blocked,resources,mine,other,peace,eras,place,type Building,type Side,type State,type Point,type Order,type Options,type Item,type Entity} from './core';
import {draw,visible,minimap,type Scene,type Art,type Cam} from './paint';

export type Session={room:string,key:string};
export type Snap={slot?:number,taken?:boolean[],civs?:Civ[],waitingPeer?:boolean,opt?:Options,full?:boolean,g?:State,side:Side,revision:number,clock:number,seq:number,note?:string,waiting?:boolean,closed?:boolean};
export class RoomError extends Error {}
export async function server(user:Session,act:string,params:object={}):Promise<Snap>{
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8500);
  try{
    const r=await fetch('/api/match',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...user,act,...params}),signal:ctrl.signal});
    if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Der Spielserver antwortet nicht.');
    const d=await r.json() as Snap & {error?:string};if(!r.ok){
      if(r.status>=400&&r.status<500)throw new RoomError(d.error||'Raum nicht verfügbar.');
      throw Error(d.error||'Server nicht erreichbar.');
    }
    return d;
  }finally{clearTimeout(timer)}
}
export type Hud={chosen:number,army:number,build:Building|null,winner:number|null,wait:number,online:boolean};
export const initial:Hud={chosen:0,army:3,build:null,winner:null,wait:0,online:true};
export class Duel{
  waitingPeer=false;g:State;side:Side;user:Session|null;live=true;paused=false;online=true;clock=0;stamp=performance.now();rev=-1;sequence=0;
  pending:{seq:number,cmd:Order}[]=[];running=false;timer=0;last=0;
  ui:Scene={formation:"block",chosen:[],drag:null,mark:null,build:null,rally:false,hover:null,focus:0};positions=new Map<number,Point>();
  push:(h:Hud)=>void;hint:(s:string)=>void;fail:(s:string)=>void;sound:(type:string)=>void;
  cam:Cam={x:0,y:0,w:0,h:0,scale:0};el!:HTMLCanvasElement;map!:HTMLCanvasElement;
  zoomTarget=0;zoomPoint={x:.5,y:.5};panX=0;panY=0;dragging=false;
  edge=true;pointer:Point|null=null;menu=false;screenEdge:Point|null=null;
  resetPan(){this.zoomTarget=0;this.panX=this.panY=0;this.dragging=false;this.screenEdge=null;this.keys.clear();this.pointer=null;this.ui.hover=null;this.ui.drag=null}
  keys=new Set<string>();groups:Record<string,number[]>={};lastFrame=0;
  art:Art={rome:new Image(),ground:new Image(),houses:new Image(),nodes:new Image(),rocks:new Image(),shops:new Image(),castle:new Image(),civ:new Image(),men:new Image()};
  age=1;alarm=0;hp=2100;prevChoice=0;
  constructor(opt:Options,user:Session|null,snap:Snap|null,push:Duel['push'],hint:Duel['hint'],fail:Duel['fail'],sound:Duel['sound']){
    this.g=snap?.g||empty(opt,Math.floor(Math.random()*4294967296));this.art.rome.src='/roma.webp';this.art.civ.src='/reiche.webp';this.art.men.src='/gefolge.webp';this.art.rocks.src='/gebirge.webp';this.art.shops.src='/werkstatt.webp';this.art.castle.src='/burgen.webp';this.art.ground.src="/"+this.g.opt.map+".webp";this.art.houses.src="/siedlung.webp";this.art.nodes.src="/lager.webp";this.user=user;this.side=snap?.side||0;
    this.waitingPeer=!!snap?.waitingPeer;this.clock=snap?.clock??-20;this.rev=snap?.revision??-1;this.sequence=snap?.seq||0;
    this.push=push;this.hint=hint;this.fail=fail;this.sound=sound;
    if(user)this.schedule(300);
  }
  schedule(ms:number){if(this.live&&this.user&&!this.running){clearTimeout(this.timer);this.timer=window.setTimeout(()=>this.sync(),ms)}}
  async sync(){
    if(!this.live||!this.user||this.running)return;
    const cmd=this.pending[0],start=performance.now();
    this.running=true;
    try{
      const data=await server(this.user,cmd?'order':'sync',{revision:this.rev,...cmd});
      if(!this.live)return;
      this.online=true;
      this.waitingPeer=!!data.waitingPeer;this.clock=data.clock+Math.min(3,(performance.now()-start)/200);this.stamp=performance.now();
      this.rev=data.revision;
      this.sequence=Math.max(this.sequence,data.seq);
      this.pending=this.pending.filter(p=>p.seq>data.seq);
      if(data.g){
        this.g=data.g;
        for(const p of this.pending)order(this.g,this.side,p.cmd);
      }
      if(data.note)this.hint(data.note);
      if(this.g.winner!==null&&!this.pending.length){this.last=0;this.notify();this.running=false;return}
    }catch(e){
      if(e instanceof RoomError){if(this.live)this.fail(e.message);this.stop();return}
      this.online=false;
    }
    this.running=false;
    this.schedule(!this.online?1400:this.pending.length?5:document.hidden?2500:480);
  }
  stop(){this.live=false;clearTimeout(this.timer)}
  moment(){return this.clock+(!this.paused&&!this.waitingPeer?(performance.now()-this.stamp)/100:0)}
  pause(flag:boolean){this.menu=flag;if(flag)this.resetPan();if(this.user||flag===this.paused)return;this.clock=this.moment();this.stamp=performance.now();this.paused=flag}
  notify(){
    const units=mine(this.g,this.side),p=this.g.p[this.side];
    this.ui.chosen=this.ui.chosen.filter(id=>units.some(v=>v.id===id));
    if(this.ui.focus>0&&!this.g.units.some(u=>u.id===this.ui.focus&&visible(this.g,this.side,u)))this.ui.focus=0;
    const winner=this.user&&(this.pending.length||!this.online)?null:this.g.winner;
    if(this.age!==p.age){this.age=p.age;this.hint('Neue Stufe · '+eras[p.age]);this.sound('buy')}
    if(this.hp>p.hp&&this.alarm<this.g.t){this.alarm=this.g.t+110;this.hint('Deine Burg wird angegriffen!');this.sound('bad')}
    this.hp=p.hp;
    this.push({chosen:this.ui.chosen.length,army:troops(this.g,this.side).length,build:this.ui.build,winner,wait:Math.max(0,Math.ceil(-this.moment()/10)),online:this.online});
  }
  center(p:Point){
    const c=this.cam,g=this.g;
    c.x=c.w>g.w?(g.w-c.w)/2:fit(p.x-c.w/2,0,g.w-c.w);
    c.y=c.h>g.h?(g.h-c.h)/2:fit(p.y-c.h/2,0,g.h-c.h);
  }
  home(){this.center(this.g.opt.mode==='battle'?{x:this.g.w/2,y:this.g.h/2}:keep(this.g,this.side))}
  zoom(factor:number,fx=.5,fy=.5){
    const c=this.cam,g=this.g,el=this.el;
    const cx=c.x+c.w*fx,cy=c.y+c.h*fy;
    const min=Math.min(el.clientWidth/g.w,el.clientHeight/g.h);
    c.scale=fit(c.scale*factor,min,Math.max(1.7,min));
    c.w=el.clientWidth/c.scale;c.h=el.clientHeight/c.scale;
    this.center({x:cx+c.w*(.5-fx),y:cy+c.h*(.5-fy)});
  }
  frame(c:CanvasRenderingContext2D,now:number){
    const t=this.moment(),n=Math.floor(t),el=this.el,g=this.g;
    if(this.user)advance(g,Math.min(n,g.t+5,Math.floor(this.clock)+35));
    else{
      if(n-g.t>20){this.clock=g.t+1;this.stamp=performance.now()}
      const until=Math.min(n,g.t+3);
      while(g.t<until&&g.winner===null){bot(g);tick(g)}
    }
    const ratio=Math.min(1.65,Math.sqrt(2950000/Math.max(1,el.clientWidth*el.clientHeight)),window.devicePixelRatio||1),cam=this.cam;
    if(!el.clientWidth||!el.clientHeight)return;
    if(!cam.scale||el.width!==Math.round(el.clientWidth*ratio)||el.height!==Math.round(el.clientHeight*ratio)){
      el.width=Math.round(el.clientWidth*ratio);el.height=Math.round(el.clientHeight*ratio);
      const fresh=!cam.scale||g.opt.mode==='battle';
      if(fresh)cam.scale=g.opt.mode==='battle'?Math.min(el.clientWidth/(g.p.length>2?1950:1320),el.clientHeight/(g.p.length>2?2070:1680)):fit(Math.min(el.clientWidth/1260,el.clientHeight/805),.57,1.3);
      this.zoom(1);if(fresh)this.home();
    }
    const dt=Math.min(40,now-this.lastFrame),step=dt*.83/cam.scale;this.lastFrame=now;
    const pt=this.pointer,outer=this.screenEdge;
    if(!this.menu&&!this.paused&&!this.dragging){
      if(this.zoomTarget){
        const delta=Math.log(this.zoomTarget/cam.scale),before=cam.scale;
        this.zoom(Math.exp(delta*(1-Math.exp(-dt/53))),this.zoomPoint.x,this.zoomPoint.y);
        if(Math.abs(delta)<.002||Math.abs(cam.scale-before)<.00001)this.zoomTarget=0;
      }
      const edge=(x:number,w:number)=>{
        if(!this.edge||!pt||x<0||x>w)return 0;
        const radius=Math.min(27,w*.07);
        return (Math.max(0,1-(w-x)/radius)-Math.max(0,1-x/radius))*1.45;
      };
      const dx=pt?edge(pt.x,el.clientWidth):this.edge?outer?.x||0:0,dy=pt?edge(pt.y,el.clientHeight):this.edge?outer?.y||0:0;
      const on=(key:string)=>+this.keys.has(key);
      const tx=dx+on('ArrowRight')-on('ArrowLeft'),ty=dy+on('ArrowDown')-on('ArrowUp');
      const blend=1-Math.exp(-dt/57);
      this.panX=tx?this.panX+(tx-this.panX)*blend:0;this.panY=ty?this.panY+(ty-this.panY)*blend:0;
      if(this.panX||this.panY)this.center({x:cam.x+cam.w/2+this.panX*step,y:cam.y+cam.h/2+this.panY*step});
      if(pt&&(this.ui.build||this.ui.tool||this.ui.chosen.length>1))this.ui.hover=ground(g,{x:cam.x+pt.x/cam.scale,y:cam.y+pt.y/cam.scale});
    }
    const z=cam.scale*ratio;
    c.resetTransform();c.clearRect(0,0,el.width,el.height);
    c.setTransform(z,0,0,z,-z*cam.x,-z*cam.y);
    c.save();if(g.opt.mode!=='battle'){c.beginPath();c.rect(0,0,g.w,g.h);c.clip()}
    draw(c,g,this.side,this.ui,t-n,now,this.positions,cam,this.art);c.restore();
    if(now-this.last>125){this.last=now;this.notify();if(g.opt.mode!=='battle')minimap(this.map.getContext('2d')!,g,this.side,cam,this.art)}
  }
  dispatch(cmd:Order):boolean{
    if(!this.live||this.paused||this.g.winner!==null||this.moment()<0)return false;
    if(this.waitingPeer&&cmd.op!=='giveup'){this.hint('Die Welt pausiert, bis alle Reiche besetzt sind.');return false}
    if(this.user&&(!this.online||this.pending.length>=14)){this.hint('Bitte kurz auf den Server warten.');return false}
    const msg=order(this.g,this.side,cmd);
    if(msg){this.hint(msg);this.sound('bad');return false}
    if(this.user){this.pending.push({seq:++this.sequence,cmd});this.schedule(0)}
    this.sound(cmd.op==='buy'||cmd.op==='build'?'buy':'tap');
    this.notify();return true;
  }
  tool(kind:Tool|null){
    this.ui.focus=0;this.ui.anchor=null;this.ui.build=null;this.ui.rally=false;this.ui.drag=null;
    this.ui.plan=null;this.ui.tool=kind;this.notify();
  }
  startWorks(){
    const plan=this.ui.plan;if(!plan)return;
    const ids=crew(this.g,this.side,this.ui.chosen,plan.a).map(u=>u.id);
    const reason=checkWorks(this.g,this.side,plan);
    if(reason||!ids.length){this.hint(reason||'Keine freien Bauern in der Auswahl.');return}
    if(this.dispatch({op:'shape',...plan,ids})){
      this.mark(plan.a);this.ui.chosen=[];this.tool(null);
      this.hint(toolLabel[plan.kind]+' · '+ids.length+(ids.length===1?' Bauer unterwegs':' Bauern unterwegs'));
    }
  }
  buy(k:Item){
    this.ui.tool=null;this.ui.plan=null;
    if(building(k)){
      const why=blocked(this.g,this.side,k);if(why){this.hint(why);return}
      this.ui.rally=false;this.ui.anchor=null;this.ui.build=this.ui.build===k?null:k;this.ui.hover=null;this.notify();
    }else{
      const selected=this.g.units.find(u=>u.id===this.ui.focus&&u.side===this.side&&building(u.kind)&&canTrain(u.kind,k));
      const base=selected?.id??producer(this.g,this.side,k);
      if(this.dispatch({op:'buy',kind:k,base})){
        this.hint((selected?labels[selected.kind]:needs[k]?labels[needs[k]!]:'Burg')+' · '+labels[k]+' in Auftrag gegeben.');
      }
    }
  }
  productionBase(){
    const a=this.g.units.find(u=>u.id===this.ui.focus&&u.side===this.side);
    return a&&['barracks','works','stable','range','town','fort','church'].includes(a.kind)?a.id:0;
  }
  setRally(at:Point|null){
    const base=this.productionBase(),u=this.g.units.find(u=>u.id===base);
    if(this.dispatch({op:'rally',at,base}))this.hint((u?labels[u.kind]:'Burg')+(at?' · Sammelpunkt gesetzt.':' · Sammelpunkt entfernt.'));
    this.ui.rally=false;this.notify();
  }
  selectCastle(){if(this.g.opt.mode==="battle")return;this.clear();this.ui.focus=-1;this.sound('tap');this.notify()}
  choose(list:Entity[]){
    this.ui.tool=null;this.ui.plan=null;this.ui.build=null;this.ui.anchor=null;this.ui.rally=false;this.ui.focus=0;this.ui.chosen=list.map(v=>v.id);this.ui.workersTab=list.length>0&&list.every(v=>v.kind==='worker');
    if(list.length)this.sound('tap');this.notify();
  }
  chooseAll(){
    this.choose(troops(this.g,this.side));
    if(!this.ui.chosen.length)this.hint('Bilde zuerst Soldaten aus.');
  }
  wing(group:number){
    this.choose(troops(this.g,this.side).filter(v=>group===2?!!v.wing:v.wing===group));
  }
  form(kind:Formation){
    if(!this.ui.chosen.length)this.chooseAll();
    this.ui.formation=kind;this.notify();
    this.hint(formationLabel[kind]+' · '+(kind==='pincer'?'Gegner antippen oder Angriff wählen':'Ziel auf der Karte wählen'));
  }
  nextTown(){
    const centers=mine(this.g,this.side).filter(v=>v.kind==='town');
    if(!centers.length){this.hint('Ab der Grafschaft kannst du Dorfzentren gründen.');return}
    const town=centers[(centers.findIndex(t=>t.id===this.ui.focus)+1)%centers.length];
    this.clear();this.ui.focus=town.id;this.center(project(this.g,town));this.notify();
  }
  selectWorkers(){
    const all=mine(this.g,this.side).filter(u=>u.kind==='worker'&&!u.site);
    if(!all.length){this.hint('Kein Bauer verfügbar.');return}
    const next=all.findIndex(w=>w.id===this.ui.chosen[0])+1;
    this.choose([all[next%all.length]]);
  }
  assign(index:number){
    const g=this.g,s=this.side,a=g.nodes[index];
    const available=mine(g,s).filter(u=>u.kind==='worker'&&!u.site);if(!a||a.felled){this.hint('Dieses Vorkommen gibt es nicht mehr.');return}
    let list=available.filter(u=>this.ui.chosen.includes(u.id));
    if(!list.length)list=available.filter(u=>u.job!==index).sort((l,r)=>dist(l,a)-dist(r,a)).slice(0,1);
    if(!list.length){this.hint('Kein weiterer Bauer verfügbar.');return}
    if(this.dispatch({op:'work',ids:list.map(u=>u.id),node:index}))this.hint(resources[a.item]+' · '+list.length+' zugeteilt');
  }
  mark(p:Point){this.ui.mark={x:p.x,y:p.y,start:performance.now()}}
  send(p:Point,attack:boolean,focus?:number){
    if(!this.ui.chosen.length)this.chooseAll();
    if(!this.ui.chosen.length)return;
    if(this.dispatch({op:'send',ids:[...this.ui.chosen],x:p.x,y:p.y,attack,focus,formation:this.ui.formation}))this.mark(p);
  }
  attack(){
    const list=troops(this.g,this.side).filter(u=>this.ui.chosen.includes(u.id));
    if(list.length)this.choose(list);else this.chooseAll();
    if(!this.ui.chosen.length)return;
    const g=this.g,s=this.side,from=centerOf(list.length?list:troops(g,s));
    if(g.opt.mode==='battle'){
      const goals=realms(g).filter(t=>!allied(g,s,t)&&!g.p[t].out).map(t=>centerOf(troops(g,t)));
      const closest=goals.sort((a,b)=>dist(from,a)-dist(from,b))[0];if(closest)this.send(closest,true);
    }else this.send(keep(g,rival(g,s,from)),true);
    if(peace(this.g))this.hint('Marschbefehl erteilt. Bis zum Ende der Friedenszeit ruhen die Waffen.');
  }
  clear(){this.choose([])}
  release(p:Point,right:boolean,shift:boolean){
    const s=this.side,box=this.ui.drag,g=this.g;this.ui.drag=null;
    if(this.ui.tool){
      if(right){this.tool(null);return}
      const kind=this.ui.tool,prev=this.ui.plan,pointTool=kind==='clear'||kind==='plant';
      this.ui.plan=stroke(g,kind,pointTool?p:prev?.a||p,p);
      this.notify();return;
    }
    if(this.ui.build){
      if(right){this.ui.build=null;this.notify();return}
      const kind=this.ui.build;
      if(kind==='wall'){
        if(!this.ui.anchor){
          const msg=place(g,kind,p);if(msg&&!mine(g,s).some(v=>barrierKind(v.kind)&&dist(v,snap(p))<21)){this.hint(msg);return}
          this.ui.anchor=snap(p);this.hint('Wähle das Mauerende.');this.notify();return;
        }
        if(this.dispatch({op:'wall',a:this.ui.anchor,b:snap(p)})){
          this.ui.anchor=shift?snap(p):null;if(!shift)this.ui.build=null;this.notify();
        }
        return;
      }
      if(this.dispatch({op:'build',kind,...snap(p),ids:[...this.ui.chosen]})){
        this.hint(labels[kind]+' · Ein Bauer ist unterwegs.');
        if(!shift)this.ui.build=null;this.notify();
      }
      return;
    }
    if(this.ui.rally){this.setRally(right?null:p);return}
    if(right&&(this.ui.focus===-1||this.productionBase())){this.setRally(p);return}
    const own=mine(g,s),army=own.filter(v=>!building(v.kind));
    if(box&&dist(project(g,box.a),project(g,box.b))*this.cam.scale>6&&!right){
      const a=project(g,box.a),b=project(g,box.b);
      const selection=army.filter(v=>(v.x-a.x)*(v.x-b.x)<=0&&(project(g,v).y-21-a.y)*(project(g,v).y-21-b.y)<=0);
      this.choose(army.filter(v=>selection.includes(v)||shift&&this.ui.chosen.includes(v.id)));return;
    }
    if(g.opt.mode==='battle'){
      const v=g.units.slice().sort((a,b)=>dist(a,p)-dist(b,p))[0];
      if(v&&dist(v,p)<Math.max(31,16/this.cam.scale)){
        if(v.side===s&&!right){
          if(shift)this.choose(army.filter(a=>this.ui.chosen.includes(a.id)!==(a===v)));else this.wing(v.wing??0);
          return;
        }
        if(!allied(g,s,v.side)){this.send(this.ui.formation==='pincer'?centerOf(troops(g,v.side)):p,true);return}
      }
      if(this.ui.chosen.length)this.send(p,right||shift);else this.hint('Wähle zuerst einen Verband.');
      return;
    }
    const item=g.units.filter(u=>u.side===s||visible(g,s,u)).map(v=>({v,d:dist(project(g,p),{x:v.x,y:project(g,v).y-(v.kind==="field"?0:barrierKind(v.kind)?15:building(v.kind)?38:23)})/(v.kind==="field"?55:barrierKind(v.kind)?24:building(v.kind)?63:Math.max(28,16/this.cam.scale))})).sort((a,b)=>a.d-b.d)[0];
    const target=item&&item.d<1?item.v:null;
    const node=g.nodes.findIndex(n=>!n.felled&&(dist(n,p)<64||n.item===1&&dist({x:n.x,y:n.y-53},p)<62));
    const working=own.some(v=>v.kind==='worker'&&this.ui.chosen.includes(v.id));
    if(target&&working&&target.kind==='field'&&target.side===s){
      if(this.dispatch({op:'tend',id:target.id,ids:this.ui.chosen}))this.hint('Bauer bewirtschaftet das Feld.');return;
    }
    if(target&&allied(g,s,target.side)&&!building(target.kind)&&own.some(v=>v.kind==='priest'&&v!==target&&this.ui.chosen.includes(v.id))){
      if(this.dispatch({op:'heal',id:target.id,ids:this.ui.chosen}))this.hint('Pfarrer begleitet '+labels[target.kind]+'.');return;
    }
    if(node>=0&&(working&&(!target||target.kind!=='worker'||right)||right&&!this.ui.chosen.length||!target&&!this.ui.chosen.length)){this.assign(node);return}
    if(target&&target.side===s&&!right&&!building(target.kind)){
      const ids=this.ui.chosen;
      if(!shift&&military(target.kind)){
        const group=new Set([target]),soldiers=army.filter(v=>military(v.kind));
        for(const a of group)for(const v of soldiers)if(!group.has(v)&&dist(a,v)<81)group.add(v);
        this.choose([...group]);return;
      }
      this.choose(shift?army.filter(v=>ids.includes(v.id)!==(v===target)):[target]);return;
    }
    if(target&&!allied(g,target.side,s)&&this.ui.chosen.length){this.send(target,true,target.id);return}
    if(target&&!right){this.clear();this.ui.focus=target.id;this.hint(labels[target.kind]+' · '+target.hp+' LP');this.notify();return}
    const base=keep(g,s),enemy=keep(g,rival(g,s,p));
    if(g.opt.mode!=='sandbox'&&dist(p,{x:enemy.x,y:enemy.y-37})<129){this.send(enemy,true);return}
    if(dist(p,{x:base.x,y:base.y-44})<118&&!right){this.selectCastle();return}
    if(!this.ui.chosen.length&&right){this.clear();return}
    if(!this.ui.chosen.length&&!right){
      this.clear();const z=solid(g,p);
      if(node>=0)this.assign(node);
      else if(z)this.hint(terrainNames[z.type]+' · Unpassierbar');
      else if(high(g,p))this.hint('Anhöhe · +25 % Schaden auf Ziele im Tal');
      return;
    }
    this.send(p,shift||g.flags.some(f=>dist(p,f)<110));
  }
  bind(el:HTMLCanvasElement,map:HTMLCanvasElement){
    this.el=el;this.map=map;
    const c=this.cam;
    let press:Point|null=null,pan=false,origin={x:0,y:0},down:Point|null=null,drawing=false;
    const fingers=new Map<number,Point>();
    let pinch:{a:Point,span:number,scale:number}|null=null;
    const pair=()=>{
      const [x,y]=[...fingers.values()],r=el.getBoundingClientRect();
      return {x:(x.x+y.x)/2-r.left,y:(x.y+y.y)/2-r.top,span:Math.max(1,dist(x,y))};
    };
    const pos=(e:PointerEvent|MouseEvent):Point=>{const r=el.getBoundingClientRect();return ground(this.g,{x:fit(c.x+(e.clientX-r.left)/c.scale,0,this.g.w),y:fit(c.y+(e.clientY-r.top)/c.scale,0,this.g.h)})};
    el.oncontextmenu=e=>e.preventDefault();
    el.onwheel=e=>{e.preventDefault();const r=el.getBoundingClientRect();this.zoomPoint={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};this.zoomTarget=fit((this.zoomTarget||c.scale)*Math.exp(-fit(e.deltaY*(e.deltaMode===1?18:1),-180,180)*.0019),.012,2.1)};
    el.onpointerdown=e=>{
      if(this.paused||this.menu)return;
      el.setPointerCapture(e.pointerId);this.zoomTarget=0;
      if(e.pointerType==='touch'){
        fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(fingers.size>1){
          const q=pair();pinch={a:{x:c.x+q.x/c.scale,y:c.y+q.y/c.scale},span:q.span,scale:c.scale};
          press=null;this.ui.drag=null;this.dragging=true;return;
        }
      }
      if(!e.isPrimary)return;
      this.dragging=true;drawing=false;down=pos(e);
      this.pointer=null;press={x:e.clientX,y:e.clientY};pan=false;origin={x:c.x+c.w/2,y:c.y+c.h/2};
      const p=pos(e);this.ui.hover=p;if(e.pointerType!=='touch'&&e.button===0&&!this.ui.tool&&!this.ui.build&&!this.ui.rally)this.ui.drag={a:p,b:p};
    };
    el.onpointermove=e=>{
      if(pinch&&fingers.has(e.pointerId)&&fingers.size>=2){
        fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        const q=pair();
        this.zoom((pinch.scale/c.scale)*q.span/pinch.span);
        this.center({x:pinch.a.x+c.w/2-q.x/c.scale,y:pinch.a.y+c.h/2-q.y/c.scale});return;
      }
      if(!e.isPrimary)return;
      if(this.ui.build||this.ui.tool||this.ui.chosen.length>1)this.ui.hover=pos(e);
      if(!press){
        if(e.pointerType==='mouse'&&!e.buttons&&!this.menu){
          const rect=el.getBoundingClientRect();
          this.pointer={x:e.clientX-rect.left,y:e.clientY-rect.top};
        }
        return;
      }
      const dx=press.x-e.clientX,dy=press.y-e.clientY;
      if(down&&e.pointerType!=='touch'&&e.buttons===1&&Math.hypot(dx,dy)>6&&(this.ui.tool||this.ui.build==='wall')){
        drawing=true;
        if(this.ui.tool)this.ui.plan=stroke(this.g,this.ui.tool,down,pos(e));
        else this.ui.anchor=snap(down);
      }else if((e.pointerType==='touch'||e.buttons===4||e.buttons===2)&&Math.hypot(dx,dy)>6){pan=true;this.center({x:origin.x+dx/c.scale,y:origin.y+dy/c.scale})}
      else if(this.ui.drag)this.ui.drag.b=pos(e);
    };
    el.onpointerup=e=>{
      fingers.delete(e.pointerId);
      this.dragging=fingers.size>0;
      if(pinch){if(!fingers.size)pinch=null;press=null;return}
      if(!press||!e.isPrimary)return;
      press=null;if(e.pointerType==='touch')this.ui.hover=null;
      if(drawing&&this.ui.tool&&down){this.ui.plan=stroke(this.g,this.ui.tool,down,pos(e));this.notify()}
      else if(!pan&&e.button!==1)this.release(pos(e),e.button===2,e.shiftKey);
      else this.ui.drag=null;
      down=null;drawing=false;
    };
    el.onpointercancel=()=>{fingers.clear();pinch=null;press=null;this.dragging=false;this.ui.drag=null};
    el.onpointerleave=()=>{this.ui.hover=null;this.pointer=null};
    el.ondblclick=e=>{
      if(this.ui.tool||this.ui.build||this.ui.chosen.length!==1||this.g.opt.mode==='battle')return;
      const own=mine(this.g,this.side),u=own.find(v=>v.id===this.ui.chosen[0]);
      if(u&&dist(pos(e),u)<85)this.choose(own.filter(v=>v.kind===u.kind));
    };
    const mini=(e:PointerEvent)=>{const r=map.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*this.g.w,y:(e.clientY-r.top)/r.height*this.g.h}};
    map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);if(e.button===2&&(this.productionBase()||this.ui.focus===-1||this.ui.rally))this.setRally(ground(this.g,mini(e)));else if(e.button===2)this.send(ground(this.g,mini(e)),true);else this.center(mini(e))};
    map.onpointermove=e=>{if(e.buttons===1)this.center(mini(e))};
    map.oncontextmenu=e=>e.preventDefault();
  }
}
