import samples from './plateau.js'
import {clean,advance,execute} from '../public/welt/rules.js'

// Only the playable part of the valley is needed by the simulation server.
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
 const raw=await patch(),h=new Float32Array(raw.buffer,0,area).slice(),wet=raw.subarray(area*4,area*5)
 const x0=4892-1560*3,z0=3392-1060*3,u=2.6
 let done=0
 function apply(){
  while(done<g.edits.length){
   const e=g.edits[done++],x=x0+u*e.x,z=z0+u*e.z
   for(let j=Math.round(z/3)-5;j<=Math.round(z/3)+5;j++)for(let i=Math.round(x/3)-5;i<=Math.round(x/3)+5;i++){
    const p=j*N+i,t=Math.max(0,Math.min(1,(Math.hypot(i*3-x,j*3-z)/u-1.7)/3))
    if(t===1||wet[p])continue
    h[p]=Math.min(226,Math.max(165,h[p]+(e.kind==='level'?e.y*u-h[p]:e.dy*u*.56)*(1-t*t*(3-2*t))))
   }
  }
 }
 apply()
 g.surface=(x:number,z:number)=>{
  const a=(x0+x*u)/3,b=(z0+z*u)/3,i=Math.floor(a),j=Math.floor(b),k=i+j*N
  const p=h[k]+(a-i)*(h[k+1]-h[k]),q=h[k+N]+(a-i)*(h[k+N+1]-h[k+N])
  return (p+(q-p)*(b-j))/u
 }
 g.blocked=(x:number,z:number)=>wet[Math.round((x0+x*u)/3)+N*Math.round((z0+z*u)/3)]||Math.hypot(g.surface(x+1,z)-g.surface(x-1,z),g.surface(x,z+1)-g.surface(x,z-1))>.96
 return apply
}
interface Seat {key:string,last:number,seen:string[],error:string}
interface Packet {room:string,key:string,create?:boolean,token?:string,cmd?:{op:string,k?:string}}
interface State {g:Awaited<ReturnType<typeof fresh>>,seats:Seat[],last:number}
export async function guild(db:D1Database,q:Packet){
 const room='ff:friends:'+q.room
 const reply=(value:object,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}})
 if(q.cmd&&(!q.token||typeof q.token!=='string'||q.token.length>44||typeof q.cmd.op!=='string'||q.cmd.k!=null&&typeof q.cmd.k!=='string'||JSON.stringify(q.cmd).length>8192))return reply({error:'Ungültiger Befehl.'},400)
 if(q.create){
   const data:State={g:await fresh(),seats:[],last:Date.now()}
   await db.prepare('INSERT OR IGNORE INTO duels (room,blue,created,state) VALUES (?,?,?,?)').bind(room,'friends',0,JSON.stringify(data)).run()
 }
 for(let attempt=0;attempt<7;attempt++){
   const row=await db.prepare('SELECT state,revision FROM duels WHERE room=?').bind(room).first<{state:string,revision:number}>()
   if(!row)return reply({error:'Dieser Link führt zu keinem gemeinsamen Reich.'},404)
   const now=Date.now(),data:State=JSON.parse(row.state),g=data.g
   data.seats=data.seats.filter(s=>now-s.last<18000||s.key===q.key)
   let seat=data.seats.find(s=>s.key===q.key)
   if(!seat){
    if(data.seats.length>=4)return reply({error:'Alle vier Plätze sind gerade belegt.'},409)
    data.seats.push(seat={key:q.key,last:now,seen:[],error:''})
   }
   seat.last=now
   const apply=await surface(g)
   // Only server time advances the village. A dormant world pauses.
   const elapsed=Math.max(0,Math.min(2500,now-data.last))
   const ticks=Math.floor(elapsed/50)
   for(let i=0;i<ticks;i++){advance(g,.05);apply()}
   data.last=now-elapsed+50*ticks
   if(q.cmd&&q.token&&!seat.seen.includes(q.token)){
     seat.error=execute(g,q.cmd)
     seat.seen.push(q.token)
     if(seat.seen.length>25)seat.seen.shift()
   }
   const state=JSON.stringify(data)
   if(state.length>1850000)return reply({error:'Das Reich ist zu groß für den gemeinsamen Speicher.'},409)
   const updated=await db.prepare('UPDATE duels SET state=?,revision=revision+1 WHERE room=? AND revision=?').bind(state,room,row.revision).run()
   if(updated.meta.changes)return reply({v:row.revision+1,game:g,online:data.seats.length,issue:q.cmd?seat.error:''})
 }
 return reply({error:'Die Mitspieler geben gerade Befehle. Neuer Versuch folgt.'},503)
}

