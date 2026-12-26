import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {guild} from '../game/bund.ts'
import {encodeOrder,unpackView} from '../public/welt/packets.js'
import {decodeState} from '../game/room-state.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_duels.sql','utf8'))
const env={prepare(sql){
 const stmt=db.prepare(sql)
 return {bind(...args){return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}}
}}
const now=Date.now
let clock=now()
Date.now=()=>clock
try{
 const room=crypto.randomUUID(),keys=[crypto.randomUUID(),crypto.randomUUID()]
 async function play(i,body={}){
  const res=await guild(env,{room,key:keys[i],compact:true,...body})
  assert.equal(res.status,200)
  const {game,issue}=await res.json()
  assert(!issue,issue)
  return unpackView(game)
 }
 await play(0,{create:true,contest:true});await play(1)
 const row=()=>db.prepare('SELECT state FROM duels WHERE room=?').get('ff:friends:'+room).state
 const data=await decodeState(row())
 for(const g of [data.g,...data.world]){
  const keep=g.buildings[0]
  g.folk=Array.from({length:1000},(_,i)=>({id:g.next++,kind:'guard',walk:0,angle:0,timer:0,path:[],x:keep.x+i%32-10,z:keep.z+10+Math.floor(i/32),speed:3.15}))
 }
 db.prepare('UPDATE duels SET state=? WHERE room=?').run(JSON.stringify(data),'ff:friends:'+room)
 const cmd=encodeOrder({op:'stop',ids:data.world[0].folk.map(u=>u.id)})
 const start=performance.now()
 const b=await play(1,{cmd,token:crypto.randomUUID()})
 clock+=350
 const a=await play(0)
 const saved=await decodeState(row())
 assert(saved.world[0].folk.every(u=>u.hold))
 assert(saved.g.folk.every(u=>!u.hold))
 assert.equal(b.folk.length,1000);assert.equal(a.rival.folk.length,1000)
 assert(a.rival.folk.every(u=>u.enemy&&u.side===1))
 assert(b.rival.folk.every(u=>u.enemy&&u.side===0))
 console.log('PASS 2 seats, 2000 people, compact views, orders from side 2 and persistence. Two local requests in',Math.round(performance.now()-start),'ms')
}finally{Date.now=now;db.close()}
