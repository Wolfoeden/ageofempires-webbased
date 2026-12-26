import {encodeState,decodeState} from './room-state.js'
import {decodeOrder,packView} from '../public/welt/packets.js'
import {position,face,contestOrder,contestStep,perspective} from '../public/welt/contest.js'
import samples from './plateau.js'
import {serverTerrain} from './terrain.js'
import {clean,advance,execute} from '../public/welt/rules.js'

// Legacy starter village, including the original tree and worker IDs.
let base:Uint8Array|undefined
async function patch(){
 if(!base){
  const packed=Uint8Array.from(atob(samples),c=>c.charCodeAt(0))
  const stream=new Response(packed).body!.pipeThrough(new DecompressionStream('gzip'))
  base=new Uint8Array(await new Response(stream).arrayBuffer())
 }
 return base
}
const N=144,area=N*N
export async function fresh(){
 const raw=await patch()
 return clean(JSON.parse(new TextDecoder().decode(raw.subarray(area*5))))
}
export async function surface(g:Awaited<ReturnType<typeof fresh>>){
 return serverTerrain(g)
}
interface Seat {key:string,last:number,seen:string[],error:string}
interface Packet {compact?:boolean,room:string,key:string,create?:boolean,contest?:boolean,token?:string,cmd?:{op:string,k?:string}}
interface State {world?:Awaited<ReturnType<typeof fresh>>[],g:Awaited<ReturnType<typeof fresh>>,seats:Seat[],last:number}
export async function guild(db:D1Database,q:Packet){
 const room='ff:friends:'+q.room
 const reply=(value:object,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}})
 if(q.cmd&&(!q.token||typeof q.token!=='string'||q.token.length>44||typeof q.cmd.op!=='string'||q.cmd.k!=null&&typeof q.cmd.k!=='string'||JSON.stringify(q.cmd).length>60000))return reply({error:'Ungültiger Befehl.'},400)
 const cmd=q.cmd&&decodeOrder(q.cmd)
 if(q.cmd&&!cmd)return reply({error:'Ungültige Gruppe.'},400)
 if(q.create){
   const data:State={g:await fresh(),seats:[],last:Date.now()}
   if(q.contest===true){
    position(data.g,[])
    data.world=[]
   }
   await db.prepare('INSERT OR IGNORE INTO duels (room,blue,created,state) VALUES (?,?,?,?)').bind(room,'friends',0,JSON.stringify(data)).run()
 }
 for(let attempt=0;attempt<7;attempt++){
   const row=await db.prepare('SELECT state,revision FROM duels WHERE room=?').bind(room).first<{state:string,revision:number}>()
   if(!row)return reply({error:'Dieser Link führt zu keinem gemeinsamen Reich.'},404)
   const now=Date.now(),data:State=await decodeState(row.state),{g:a,world}=data
   if(!world)data.seats=data.seats.filter(s=>now-s.last<18000||s.key===q.key)
   let seat=data.seats.find(s=>s.key===q.key)
   if(!seat){
    if(data.seats.length>=4)return reply({error:'Alle vier Plätze sind gerade belegt.'},409)
    if(world&&data.seats.length){
     const newRealm=position(await fresh(),[a,...world])
     if(!newRealm)return reply({error:'Kein freier Startplatz in dieser Welt.'},409)
     world.push(newRealm)
    }
    data.seats.push(seat={key:q.key,last:now,seen:[],error:''})
   }
   seat.last=now
   const online=data.seats.filter(s=>now-s.last<18000).length
   const realms=world?[a,...world]:null
   const g=realms?realms[data.seats.indexOf(seat)]:a
   const apply=await surface(a)
   if(realms)face(realms)
   else clean(g)
   // Only server time advances the village. A dormant world pauses.
   const elapsed=Math.max(0,Math.min(2500,now-data.last))
   const ticks=Math.floor(elapsed/50)
   for(let i=0;i<ticks;i++){
    if(realms)contestStep(realms,.05)
    else advance(g,.05)
    apply()
   }
   data.last=now-elapsed+50*ticks
   if(cmd&&q.token&&!seat.seen.includes(q.token)){
     seat.error=realms?contestOrder(g,cmd):execute(g,cmd)
     seat.seen.push(q.token)
     if(seat.seen.length>25)seat.seen.shift()
   }
   const state=await encodeState(data)
   if(state.length>1850000)return reply({error:'Das Reich ist zu groß für den gemeinsamen Speicher.'},409)
   const updated=await db.prepare('UPDATE duels SET state=?,revision=revision+1 WHERE room=? AND revision=?').bind(state,room,row.revision).run()
   if(updated.meta.changes){
    const game=realms?perspective(g):g
    return reply({v:row.revision+1,game:q.compact===true?packView(game):game,online,issue:q.cmd?seat.error:''})
   }
 }
 return reply({error:'Die Mitspieler geben gerade Befehle. Neuer Versuch folgt.'},503)
}

