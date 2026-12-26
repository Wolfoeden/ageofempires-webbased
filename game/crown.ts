// The ladder, queue and live matches share one versioned snapshot. A single
// compare-and-swap resolves a challenge and both players' scores atomically.
type Profile={id:string,key:string,name:string,last:number,ready:boolean,lock:number,w:number,l:number,points:number,result:string}
type Bout={a:string,b:string,start:number,turn:number,orders:number[],last:number[],hp:number[][]}
export type Ladder={people:Profile[],bouts:Bout[]}
type RequestData={key:string,op:string,target?:string,stance?:number}
const names=['Eichen','Bären','Erlen','Tannen','Falken','Wolf','Raben','Kranich','Rot','Hohen','Stein','Silber','Linden','Dorn','Buchen','Adler']
const suffix=['fels','berg','wald','hain','au','bach','furt','tal','wacht','heim','stein','burg']
const ranks=['Bronze','Silber','Gold','Platin','Diamant','Smaragd','Elite','Meister']
const alive=(p:Profile,t:number)=>p.ready&&t-p.last<14000&&p.lock<=t
const account=(p:Profile)=>({id:p.id,name:p.name,rank:ranks[Math.min(7,Math.floor(p.points/100))],points:p.points,w:p.w,l:p.l})
const sum=(list:number[])=>list.reduce((a,b)=>a+b,0)
const health=()=>Array.from({length:10},()=>100)
const side=(m:Bout,id:string)=>m.a===id?0:m.b===id?1:-1
// Simultaneous one-second exchanges. Shield beats charge, wings beat shield,
// charge beats wings. Injured ranks lose their striking power.
function resolve(l:Ladder,m:Bout,now:number){
 const elapsed=Math.min(53,Math.floor((now-m.start)/1000))
 const total=()=>m.hp.map(sum)
 while(m.turn<elapsed&&total().every(Boolean)){
  m.turn++
  if(m.turn<=6)continue
  const damage=[0,1].map(s=>{
   const style=m.orders[s],enemy=m.orders[1-s],advantage=(style-enemy+3)%3
   const force=m.hp[s].filter(v=>v>0).length
   return Math.round((advantage===1?3.5:advantage===2?1.5:2.5)*force)
  })
  for(let s=0;s<2;s++){
   const h=m.hp[1-s]
   const targets=(m.orders[s]===2?[0,9,1,8,2,7,3,6,4,5]:[4,5,3,6,2,7,1,8,0,9]).filter(i=>h[i]>0)
   for(let i=0;i<damage[s];i++){
    const j=targets[(i+m.turn)%Math.min(3,targets.length)]
    h[j]=Math.max(0,h[j]-1)
   }
  }
 }
 const [a,b]=total()
 if(a&&b&&elapsed<53)return
 const people=[m.a,m.b].map(id=>l.people.find(p=>p.id===id)!)
 people.forEach((p,s)=>{
  const won=s===0?a>b:b>a
  const delta=a===b?0:won?25:-Math.min(15,p.points)
  p.result=(a===b?'Unentschieden':won?'Sieg':'Niederlage')+' gegen '+people[1-s].name+' · '+(delta>0?'+':'')+delta+' Punkte'
  p.points+=delta
  if(a!==b){if(won)p.w++;else p.l++}
  p.lock=m.start+1000*m.turn+30000;p.ready=false
 })
 l.bouts.splice(l.bouts.indexOf(m),1)
}
function scene(m:Bout,s:number,now:number,l:Ladder){
 const t=(now-m.start)/1000,other=1-s
 return {
  foe:l.people.find(p=>p.id===(s===0?m.b:m.a))!.name,
  seconds:Math.ceil(53-t),approach:Math.ceil(6-t),stance:m.orders[s],enemy:m.orders[other],
  cooldown:Math.max(0,Math.ceil((m.last[s]+3200-now)/1000)),
  units:[s,other].flatMap((f,team)=>m.hp[f].map((hp,i)=>{
    const living=m.hp[f].map((v,n)=>v>0?n:-1).filter(n=>n>=0)
    const row=(living.indexOf(i)-(living.length-1)/2)*(f?1:-1),edge=Math.abs(row)/4.5
    const style=m.orders[f],front=style===0?edge*2.7:style===1?.7:(1-edge)*2.1
    const distance=Math.max(0,6-Math.max(0,t))*1.78
    const fight=Math.min(1,Math.max(0,(t-5)/2))
    const x=row*(style===2?2.36:style===1?1.62:1.9)*(1-fight)+row*1.49*fight
    const wrap=style===2?edge**3*1.28:0
    const z=.9+front*(1-fight)+distance+fight*(Math.sin(t*2+i)*.16-wrap)
    return {id:i+team*10,team,x:s?-x:x,z:(team?-1:1)*z,hp,move:t>=0&&t<6}
  }))
 }
}
export function change(l:Ladder,q:RequestData,t:number){
 for(const m of l.bouts.slice())resolve(l,m,t)
 let p=l.people.find(a=>a.key===q.key)
 if(!p){
   if(q.op!=='watch')return {error:'Feldzug erneut öffnen.'}
   // Discard only unused visitor slots. Keep every rated result.
   l.people=l.people.filter(a=>a.result||a.w||a.l||a.last>t-86400000)
   if(l.people.length>=600)return {error:'Die Testliga ist belegt.'}
   const id=crypto.randomUUID(),i=parseInt(id.slice(0,6),16)
   p={id,key:q.key,name:names[i%16]+suffix[(i>>4)%suffix.length]+' · '+id.slice(-4),last:t,ready:false,lock:0,w:0,l:0,points:0,result:''}
   l.people.push(p)
 }
 const me=p
 if(t-me.last>=14000)me.ready=false
 me.last=t
 let match=l.bouts.find(m=>side(m,me.id)>=0),message=''
 if(!match){
   if(q.op==='ready'&&me.lock<=t)me.ready=true
   if(q.op==='leave')me.ready=false
   if(q.op==='attack'){
     const enemy=l.people.find(o=>o.id===q.target)
     if(!enemy||enemy===p||!alive(enemy,t)||!alive(me,t))message='Dieses Duell ist nicht mehr verfügbar.'
     else{
       me.ready=enemy.ready=false
       match={a:me.id,b:enemy.id,start:t+5000,turn:0,orders:[0,0],hp:[health(),health()],last:[0,0]}
       l.bouts.push(match)
     }
   }
 }
 if(match&&q.op==='order'&&[0,1,2].includes(q.stance!)){
   const s=side(match,me.id)
   if(t-match.last[s]>=3200&&match.orders[s]!==q.stance){match.orders[s]=q.stance!;match.last[s]=t}
 }
 return {me:account(me),message,result:me.result,ready:alive(me,t),lock:Math.max(0,Math.ceil((me.lock-t)/1000)),
   battle:match?scene(match,side(match,me.id),t,l):null,
   online:l.people.filter(o=>o!==me&&alive(o,t)).slice(0,20).map(account),
   top:l.people.filter(o=>o.w+o.l>0).sort((a,b)=>b.points-a.points||b.w-a.w).slice(0,10).map(account)}
}
export async function royal(db:D1Database,q:RequestData){
 const room='ff:tal:league:1'
 const reply=(value:object,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}})
 if(!['watch','ready','attack','leave','order'].includes(q.op))return reply({error:'Ungültiger Befehl.'},400)
 for(let i=0;i<7;i++){
   const row=await db.prepare('SELECT state,revision FROM duels WHERE room=?').bind(room).first<{state:string,revision:number}>()
   if(!row){
    await db.prepare('INSERT OR IGNORE INTO duels (room,blue,created,state) VALUES (?,?,?,?)').bind(room,'league',0,'{"people":[],"bouts":[]}').run()
    continue
   }
   const state:Ladder=JSON.parse(row.state),answer=change(state,q,Date.now())
   if(answer.error)return reply(answer,409)
   const result=await db.prepare('UPDATE duels SET state=?,revision=revision+1 WHERE room=? AND revision=?').bind(JSON.stringify(state),room,row.revision).run()
   if(result.meta.changes)return reply(answer)
 }
 return reply({error:'Die Liste wird gerade aktualisiert.'},503)
}

