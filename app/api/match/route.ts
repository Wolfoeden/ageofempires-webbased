import {env} from "../../../database.mjs";
import {advance, empty, order, end, type Order, type State, type Side} from "../../../game/core.ts";

interface Duel {room:string,blue:string,red:string|null,created:number,started:number|null,state:string,revision:number,blue_seq:number,red_seq:number}
const uuid=(s:unknown)=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(s);
const response=(body:object,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const err=(error:string,status=400)=>response({error},status);
const lifetime=90*60*1000;
export async function POST(req: Request){
  if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>65536)return err('Ungültige Anfrage.');
  let payload;
  try{const raw=await req.text();if(raw.length>65536)return err('Anfrage zu groß.');payload=JSON.parse(raw)}catch{return err('Ungültige Anfrage.')}
  const {act,room:code,key,revision,cmd,seq,opt}=payload||{};
  const room='s2:'+code;
  if(!uuid(key)||!uuid(code)||!['create','peek','join','sync','order','cancel'].includes(act))return err('Ungültiger Link.');
  const db=env.DB;
  const now=Date.now();
  if(act==='create'){
    const initial=empty(opt,Math.floor(Math.random()*4294967296));
    await db.batch([
      db.prepare('DELETE FROM duels WHERE room IN (SELECT room FROM duels WHERE created > 0 AND created < ? LIMIT 50)').bind(now-lifetime),
      db.prepare('INSERT OR IGNORE INTO duels (room,blue,created,state) VALUES (?,?,?,?)').bind(room,key,initial.opt.minutes?now:0,JSON.stringify(initial))
    ]);
  }
  for(let tries=0;tries<5;tries++){
    const row=await db.prepare("SELECT * FROM duels WHERE room=?").bind(room).first<Duel>();
    if(!row||row.created>0&&row.created<now-lifetime)return err('Dieser Raum ist geschlossen oder abgelaufen.',404);
    if(act==='peek')return response({opt:JSON.parse(row.state).opt,full:!!row.red});
    if(act==='join'&&!row.red&&key!==row.blue){
      const start=Date.now()+3200;
      const init=JSON.parse(row.state);
      if(payload.civ==='perser'||payload.civ==='goten')init.p[1].civ=payload.civ;
      if(!init.opt.minutes)init.presence={at:now,ms:now-start,last:[now,now]};
      await db.prepare('UPDATE duels SET red=?,started=?,state=?,revision=revision+1 WHERE room=? AND red IS NULL').bind(key,start,JSON.stringify(init),room).run();
      continue;
    }
    const side:Side|-1=row.blue===key?0:row.red===key?1:-1;
    if(side===-1)return err(row.red?'Dieses Duell ist bereits voll.':'Du bist noch nicht beigetreten.',403);
    if(act==='cancel'&&!row.red&&side===0){
      const result=await db.prepare('DELETE FROM duels WHERE room=? AND red IS NULL').bind(room).run();
      if(result.meta.changes)return response({closed:true});continue;
    }
    if(!row.started||!row.red)return response({waiting:true,side,opt:JSON.parse(row.state).opt});
    let clock=Math.floor((Date.now()-row.started)/100);
    const field=side?'red_seq':'blue_seq';
    const pending=act==='order'&&Number.isSafeInteger(seq)&&seq>row[field];
    const g:State&{presence?:{at:number,ms:number,last:[number,number]}}=JSON.parse(row.state);
    g.p[0].civ??='goten';g.p[1].civ??='perser';
    // Untimed worlds accrue simulation time only during overlapping heartbeats.
    // Store the active elapsed time, never an unbounded offline catch-up.
    let waitingPeer=false,heartbeat=false;
    const pulse=g.presence;
    if(pulse){
      const until=Math.min(...pulse.last)+5000;
      pulse.ms+=Math.max(0,Math.min(until,now)-pulse.at);
      pulse.at=now;
      heartbeat=now-pulse.last[side]>=1700||now>until&&pulse.last[side]<=until-5000;
      pulse.last[side]=now;
      waitingPeer=now>pulse.last[side?0:1]+5000;
      clock=Math.floor(pulse.ms/100);
    }
    // Continue open rooms on their existing terrain. Convert their pending orders once.
    if(!g.land){
      g.land=[];
      for(const player of g.p){
        const legacy=player as typeof player&{study?:typeof player.queue[number]};
        if(legacy.study)player.queue.push(legacy.study);
        delete legacy.study;
        for(const q of player.queue){q.id=g.next++;q.total=q.left}
      }
    }
    const save=g.winner===null&&(heartbeat||clock-g.t>=50);
    if(!pending&&!save&&revision===row.revision)return response({waitingPeer,clock,side,revision,seq:row[field]});
    advance(g,Math.min(clock,end(g)));
    let note='';
    if(pending){
      if(seq!==row[field]+1)return err('Befehle nicht synchron.',409);
      if(clock<0)note='Das Duell beginnt gleich.';
      else if(waitingPeer&&cmd?.op!=='giveup')note='Warte auf die Rückkehr des Mitspielers.';
      else note=order(g,side,cmd as Order);
    }
    if(save||pending){
      const updated=await db.prepare('UPDATE duels SET state=?,revision=revision+1,'+field+'=? WHERE room=? AND revision=?')
        .bind(JSON.stringify(g),pending?seq:row[field],room,row.revision).run();
      if(!updated.meta.changes)continue;
      row.revision++;if(pending) row[field]=seq;
    }
    delete g.presence;
    return response({g,waitingPeer,clock,side,revision:row.revision,seq:row[field],note});
  }
  return err('Die Verbindung wird wiederhergestellt.',503);
}
