import {guild} from "../../../game/bund.ts";
import {royal} from "../../../game/crown.ts";
import {env} from "../../../database.mjs";
import {seats, advance, empty, order, end, type Order, type State, type Side} from "../../../game/core.ts";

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
  if(act==='guild'&&uuid(key)&&uuid(code))return guild(env.DB,payload);
  if(act==='crown'&&uuid(key))return royal(env.DB,payload);
  const room='s2:'+code;
  if(!uuid(key)||!uuid(code)||!['create','peek','join','sync','order','cancel'].includes(act))return err('Ungültiger Link.');
  const db=env.DB;
  let now=Date.now();
  if(act==='create'){
    if(opt?.mode==='sandbox')return err('Freies Spiel ist für eine Person.');
    const initial=empty(opt,Math.floor(Math.random()*4294967296));
    await db.batch([
      db.prepare('DELETE FROM duels WHERE room IN (SELECT room FROM duels WHERE created > 0 AND created < ? LIMIT 50)').bind(now-lifetime),
      db.prepare('INSERT OR IGNORE INTO duels (room,blue,created,state) VALUES (?,?,?,?)').bind(room,key,initial.opt.minutes?now:0,JSON.stringify(initial))
    ]);
  }
  for(let tries=0;tries<5;tries++){
    const row=await db.prepare("SELECT * FROM duels WHERE room=?").bind(room).first<Duel>();
    if(!row||row.created>0&&row.created<now-lifetime)return err('Dieser Raum ist geschlossen oder abgelaufen.',404);
    now=Date.now();
    const g:State&{lobby?:{keys:(string|null)[],seq:number[]},presence?:{at:number,ms:number,last:number[]}}=JSON.parse(row.state);
    const plan=seats(g.opt);
    const lobby=g.lobby??={keys:plan.map((_,i)=>i===0?row.blue:i===1?row.red:null),seq:plan.map((_,i)=>i===0?row.blue_seq:i===1?row.red_seq:0)};
    const taken=lobby.keys.map(Boolean),slot=lobby.keys.indexOf(key);
    const info={opt:g.opt,taken,civs:g.p.map(p=>p.civ)};
    if(act==='peek')return response({...info,full:taken.every(Boolean)});
    if(act==='join'&&slot<0){
      const choice=payload.slot??taken.indexOf(false);
      if(!Number.isInteger(choice)||choice<1||choice>=plan.length||taken[choice])
        return err(taken.every(Boolean)?'Alle Plätze sind belegt.':'Dieser Platz ist belegt. Wähle einen freien Platz.',409);
      const seat=plan[choice];
      if(!plan.some((v,i)=>v===seat&&taken[i])){
        if(['rom','goten','perser'].includes(payload.civ))g.p[seat].civ=payload.civ;
        if(g.opt.mode==='battle')for(const v of g.units)if(v.side===seat&&['guard','legion','thane'].includes(v.kind))v.kind=g.p[seat].civ==='rom'?'legion':g.p[seat].civ==='goten'?'thane':'guard';
      }
      lobby.keys[choice]=key;
      const start=lobby.keys.every(Boolean)?now+3200:null;
      if(start&&!g.opt.minutes)g.presence={at:now,ms:now-start,last:g.p.map(()=>now)};
      await db.prepare('UPDATE duels SET red=?,started=?,state=?,revision=revision+1 WHERE room=? AND revision=? AND started IS NULL').bind(lobby.keys[1],start,JSON.stringify(g),room,row.revision).run();
      continue;
    }
    if(slot<0)return err('Dieser Zugang gehört zu keinem Spielplatz.',403);
    const side=plan[slot];
    if(act==='cancel'&&!row.started){
      if(slot===0){
        const result=await db.prepare('DELETE FROM duels WHERE room=? AND started IS NULL').bind(room).run();
        if(result.meta.changes)return response({closed:true});continue;
      }
      lobby.keys[slot]=null;
      const result=await db.prepare('UPDATE duels SET red=?,state=?,revision=revision+1 WHERE room=? AND revision=? AND started IS NULL').bind(lobby.keys[1],JSON.stringify(g),room,row.revision).run();
      if(result.meta.changes)return response({closed:true});continue;
    }
    if(!row.started)return response({waiting:true,side,slot,...info});
    let clock=Math.floor((now-row.started)/100);
    const pending=act==='order'&&Number.isSafeInteger(seq)&&seq>lobby.seq[slot];
    g.p[0].civ??='goten';g.p[1].civ??='perser';
    // Untimed worlds accrue simulation time only during overlapping heartbeats.
    // Store the active elapsed time, never an unbounded offline catch-up.
    let waitingPeer=false,heartbeat=false;
    const pulse=g.presence;
    if(pulse){
      const active=pulse.last.filter((_,i)=>!g.p[i].out);
      const until=Math.min(...active)+5000;
      pulse.ms+=Math.max(0,Math.min(until,now)-pulse.at);
      pulse.at=now;
      heartbeat=now-pulse.last[side]>=1700||now>until&&pulse.last[side]<=until-5000;
      pulse.last[side]=now;
      waitingPeer=pulse.last.some((last,i)=>!g.p[i].out&&now>last+5000);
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
    if(!pending&&!save&&revision===row.revision)return response({waitingPeer,clock,side,revision,seq:lobby.seq[slot]});
    advance(g,Math.min(clock,end(g)));
    let note='';
    if(pending){
      if(seq!==lobby.seq[slot]+1)return err('Befehle nicht synchron.',409);
      if(clock<0)note='Das Duell beginnt gleich.';
      else if(waitingPeer&&cmd?.op!=='giveup')note='Warte auf die Rückkehr des Mitspielers.';
      else note=order(g,side,cmd as Order);
    }
    if(save||pending){
      if(pending)lobby.seq[slot]=seq;
      const updated=await db.prepare('UPDATE duels SET state=?,revision=revision+1,blue_seq=?,red_seq=? WHERE room=? AND revision=?')
        .bind(JSON.stringify(g),lobby.seq[0],lobby.seq[1],room,row.revision).run();
      if(!updated.meta.changes)continue;
      row.revision++;
    }
    delete g.presence;delete g.lobby;
    return response({g,slot,waitingPeer,clock,side,revision:row.revision,seq:lobby.seq[slot],note});
  }
  return err('Die Verbindung wird wiederhergestellt.',503);
}


