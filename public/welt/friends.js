import {encodeOrder,unpackView} from './packets.js'
// The link grants shared control of one new realm. Personal saves and
// ladder credentials never cross into the room.
const keyName='ff:friends:key'
const getKey=()=>{
 let key=localStorage.getItem(keyName)
 if(!key){key=crypto.randomUUID();localStorage.setItem(keyName,key)}
 return key
}
export const room=new URLSearchParams(location.hash.slice(1)).get('bund')
export const roomURL=id=>location.origin+'/welt?team=1#bund='+id
export const recent=()=>{try{return localStorage.getItem('ff:last:bund')}catch{return null}}
async function post(id,data){
 const r=await fetch('/api/match',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({act:'guild',key:getKey(),room:id,compact:true,...data}),signal:AbortSignal.timeout(9000)})
 const answer=await r.json()
 if(!r.ok||!answer.game)throw Error(answer.error||'Gemeinsames Spiel nicht erreichbar.')
 unpackView(answer.game)
 return answer
}
export async function makeRoom(contest=false){
 const id=crypto.randomUUID()
 await post(id,{create:true,contest})
 localStorage.setItem('ff:last:bund',id)
 sessionStorage.setItem('ff:newRoom',id)
 location.assign(roomURL(id))
}
export async function friends(changed,note){
 if(!room)return null
 const first=await post(room,{})
 localStorage.setItem('ff:last:bund',room)
 let timer,busy=false,online=first.online,last=performance.now(),move=[],broken=false
 let cadence=first.game.contest?380:590
 let serverTime=first.game.time,correction=0
 const backlog=[]
 async function read(){
  if(busy||document.hidden&&!backlog.length)return
  clearTimeout(timer);busy=true
  const head=backlog[0],started=performance.now()
  try{
   const next=await post(room,head||{})
   if(head)backlog.shift()
   online=next.online;broken=false
   const old=new Map()
   const prior=first.game
   for(const list of [prior.folk,prior.raid?.foes,prior.rival?.folk,prior.boats,prior.rival?.boats]){
    if(list)for(const u of list)old.set(u.id,u)
   }
   const state=next.game
   const lists=[state.folk,state.raid?.foes,state.rival?.folk,state.boats,state.rival?.boats]
   move=[]
   const now=performance.now()
   // Smooth network jitter with one clock per snapshot. Command bursts
   // may contain no new simulation time, so don't reset cadence on them.
   const delta=(next.game.time-serverTime)*1000
   serverTime=next.game.time
   // The server owns combat. Slew the display clock through normal timing
   // errors rather than rewinding hit flashes and projectile arcs on receipt.
   const gap=now-last
   correction=serverTime-prior.time
   if(Math.abs(correction)<.8)next.game.time=prior.time
   else correction=0
   if(!head&&delta>100&&gap<1750)cadence=.75*cadence+.25*gap
   const duration=Math.min(1250,Math.max(165,cadence*1.08))
   for(const units of lists)if(units)for(const u of units){
    const from=old.get(u.id)
    // A hit can arrive near the end of the network update. Start each
    // new visual strike once, keeping the server combat clock unchanged.
    if(u.flash!=null||u.fired!=null)for(const field of ['flash','fired']){
     if(u[field]!=null)u[field+'Cue']=from?.[field]===u[field]?from[field+'Cue']:next.game.time
    }
    if(from&&(u.x-from.x)**2+(u.z-from.z)**2<100){
     // Blend the pose on the same timeline as the feet. Stop an old swing
     // at delivery instead of winding the tool backwards through the load.
     const swing=from.job===u.job&&from.timer<=0&&u.timer<0&&!u.path?.length&&!u.load
     const turn=(u.angle||0)-(from.angle||0)
     if(!swing&&u.x===from.x&&u.z===from.z&&!turn&&u.walk===from.walk)continue
     move.push({u,x:from.x,z:from.z,dx:u.x-from.x,dz:u.z-from.z,
       stride:from.walk||0,travel:(u.walk||0)-(from.walk||0),
       facing:from.angle||0,turn:Math.atan2(Math.sin(turn),Math.cos(turn)),
       work:swing?from.timer:u.timer,elapsed:swing?u.timer-from.timer:0,
       duration,approach:swing?Math.max(0,Math.min(.94,1+1000*(u.timer-from.timer)/duration)):0})
     u.x=from.x;u.z=from.z;u.walk=from.walk;u.angle=from.angle
     if(swing)u.timer=from.timer
    }
   }
   Object.assign(first.game,next.game)
   last=now
   if(next.issue)note(next.issue)
   else if(head?.msg)note(head.msg,1900)
  }catch(e){
   if(!broken)note('Verbindung unterbrochen. Versuche erneut zu verbinden.',4000)
   broken=true;online=0
  }finally{
   busy=false
   // Target a period between starts. Waiting a second full interval after
   // every response made slow connections fall even further behind.
   const period=first.game.raid||first.game.contest?365:575
   const wait=Math.max(110,period-(performance.now()-started))
   timer=setTimeout(read,broken?2800:backlog.length?0:wait)
   if(!broken)changed()
  }
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)read()})
 timer=setTimeout(read,600)
 return {
  g:first.game,get online(){return online},
  send(cmd,msg){backlog.push({cmd:encodeOrder(cmd),msg,token:crypto.randomUUID()});read()},
  animate(t){
   const dt=Math.min(.09,Math.max(0,(t-(this.prev||t))*.001))
   const shift=Math.max(-dt*.2,Math.min(dt*.2,correction))
   first.game.time+=dt+shift
   correction-=shift
   this.prev=t
   if(!move.length)return
   const elapsedMs=Math.max(0,t-last),duration=move[0].duration
   const f=Math.min(1,elapsedMs/duration)
   // During a late poll, ease the last part of a moving stride into the
   // confirmed endpoint. Never predict a position through an obstacle.
   const tail=Math.max(0,elapsedMs-.85*duration)
   const travelFraction=tail?1-.15*Math.exp(-tail/(duration*.15)):f
   const settled=elapsedMs>=duration*1.6
   for(const {u,x,z,dx,dz,stride,travel,facing,turn,work,elapsed,approach} of move){
    const arrival=approach>0&&travel>.2
    const walk=arrival?Math.min(1,f/approach):!settled&&u.path?.length?travelFraction:f
    u.x=x+dx*walk;u.z=z+dz*walk
    u.walk=stride+travel*walk;u.angle=facing+turn*Math.min(1,f*3)
    u.approaching=arrival&&walk<1
    if(elapsed)u.timer=work+elapsed*(arrival?Math.max(0,(f-approach)/(1-approach)):f)
   }
   if(settled)move=[]
  }
 }
}
