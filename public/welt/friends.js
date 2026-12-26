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
 const r=await fetch('/api/match',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({act:'guild',key:getKey(),room:id,...data}),signal:AbortSignal.timeout(9000)})
 const answer=await r.json()
 if(!r.ok||!answer.game)throw Error(answer.error||'Gemeinsames Spiel nicht erreichbar.')
 return answer
}
export async function makeRoom(){
 const id=crypto.randomUUID()
 await post(id,{create:true})
 localStorage.setItem('ff:last:bund',id)
 sessionStorage.setItem('ff:newRoom',id)
 location.assign(roomURL(id))
}
export async function friends(changed,note){
 if(!room)return null
 const first=await post(room,{})
 localStorage.setItem('ff:last:bund',room)
 let timer,busy=false,online=first.online,last=performance.now(),move=[],broken=false
 const backlog=[]
 async function read(){
  if(busy||document.hidden&&!backlog.length)return
  clearTimeout(timer);busy=true
  const head=backlog[0]
  try{
   const next=await post(room,head||{})
   if(head)backlog.shift()
   online=next.online;broken=false
   const old=[...first.game.folk,...(first.game.raid?.foes||[])]
   const units=[...next.game.folk,...(next.game.raid?.foes||[])]
   move=[]
   const now=performance.now()
   for(const u of units){
    const from=old.find(o=>o.id===u.id)
    if(from&&Math.hypot(u.x-from.x,u.z-from.z)<10){
     move.push([u,from.x,from.z,u.x,u.z,Math.min(850,Math.max(120,now-last))])
     u.x=from.x;u.z=from.z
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
   timer=setTimeout(read,broken?2800:backlog.length?0:first.game.raid?300:740)
   if(!broken)changed()
  }
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)read()})
 timer=setTimeout(read,600)
 return {
  g:first.game,get online(){return online},
  send(cmd,msg){backlog.push({cmd,msg,token:crypto.randomUUID()});read()},
  animate(t){
   first.game.time+=Math.min(.08,Math.max(0,(t-(this.prev||t))*.001))
   this.prev=t
   for(const [u,x,z,a,b,d] of move){
    const f=Math.max(0,Math.min(1,(t-last)/d));u.x=x+(a-x)*f;u.z=z+(b-z)*f
   }
  }
 }
}


