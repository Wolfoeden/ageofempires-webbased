import {sin,cos,hypot,sqrt,abs,min,max,PI,atan2,floor,round,rng,clamp,smooth,ground,walkH,radius,plain,bridge,shore,distance,fortR,segment} from './world.js'
import {Mesh,mix,rgb,tint,ash,stone,dark,oak,black,blue,iron,red,gilt,cream} from './mesh.js'
import {sails,buildModel} from './town.js'
import {lookup} from './sim.js'
const mail=rgb(0x9ca6ad),light=rgb(0xedd9a2),skin=rgb(0xca8452),wool=[0x90391e,0x366687,0xc89039,0x9c623a,0xc8b188].map(rgb)
function banner(m,x,y,z,t,h,s=1){
 m.tube(x,y,z,.041*s,h,.04*s,4,oak)
 m.tube(x,y+h,z,.124*s,.25*s,0,6,gilt)
 const p=(j,d)=>m.p(x+s*j,y+h-.17+s*(.128*sin(4*j-t*3)+.04*j-d),z+s*.21*sin(4*j-3.7*t))
 for(let i=0;i<10;i++){
  const a=i*.19,b=a+.197
  const side=(u,w,c)=>m.face(p(a,u),p(b,u),p(b,w),p(a,w),c)
  side(0,1.02,blue);side(.39,.55,gilt)
  if(i===3)side(0,1.02,gilt)
 }
}
function figure(m,g,u,t){
 const knight=u.kind==='knight',walking=u.path.length>0,job=!!u.task||!walking&&u.job&&!u.load
 const stride=walking?sin(u.walk):0,sweep=job&&!walking?.5+.5*cos(u.id+t*5.2):0
 const y=.035+.045*abs(stride)-.092*sweep+.014*sin(t*3+u.id)
 const cloth=knight?blue:wool[u.id%5],angle=u.angle
 const site=lookup(g,u.job)
 const floorY=walkH(g,u.x,u.z)
 m.at(u.x,floorY,u.z,angle)
 // Contact shadow, legs with a planted stance and a lifted trailing foot.
 m.tube(0,.026,0,.39,.009,.39,8,rgb(0x52432a))
 for(const k of [-1,1]){
   const dy=walking?.155*max(0,k*cos(u.walk)):0
   const foot=[.145*k,.096+dy,.31*k*stride],knee=[.13*k,.44+y+dy*.39,.115+.19*k*stride+dy]
   m.beam([.126*k,y+.84,0],knee,.128,knight?iron:dark)
   m.beam(knee,foot,.112,dark)
   m.box(foot[0],foot[1]-.069,foot[2]+.057,.195,.143,.302,black)
 }
 m.tube(0,y+.61,0,.307,.36,.225,7,cloth)
 m.tube(0,y+.92,0,.246,.48,.325,7,knight?mail:cloth,0,sweep*.12)
 m.tube(0,y+.91,0,.264,.098,.26,7,dark)
 m.box(0,y+.94,.256,.106,.08,.019,gilt)
 const hz=.134*sweep
 m.tube(0,y+1.35,hz,.141,.35,.19,7,skin)
 if(knight){
   m.tube(0,y+1.49,hz,.209,.267,.217,8,mail)
   m.tube(0,y+1.756,hz,.214,.16,.03,8,mail)
   m.box(0,y+1.611,hz+.2,.325,.061,.035,black)
   m.box(0,y+1.51,hz+.22,.053,.202,.04,mail)
   m.beam([0,y+1.84,0],[0,y+2.01,-.21],.081,blue)
   m.box(0,y+.61,-.3,.52,.78,.073,blue,.59,0,.085)
 }else{
   const c=u.id%3===0?dark:gilt
   m.tube(0,y+1.648,hz,.271,.063,.272,7,c)
   m.tube(0,y+1.69,hz,.19,.146,.094,7,c)
 }
 for(const k of [-1,1]){
   const shoulder=[k*.26,y+1.327,hz],elbow=[k*.383,y+1.032,.05-k*.16*stride+hz]
   let hand=[k*.32,y+.867,-k*.32*stride+.141]
   const strike=u.thrust&&k===1?.5+.5*sin(u.id*9+t*6):0
   if(knight)hand=[k*.373,y+1.08+.17*strike,.365+.45*strike]
   else if(u.load)hand=[k*.25,y+1.12,.486]
   else if(job&&!walking){
    elbow[1]+=.41*(1-sweep);hand=[k*.094,y+1.61-.727*sweep,.424+sweep*.14]
   }
   m.beam(shoulder,elbow,.133,knight?iron:cloth);m.beam(elbow,hand,.09,knight?mail:cream)
   m.box(hand[0],hand[1]-.075,hand[2],.14,.158,.146,knight?iron:skin)
   if(k===1&&knight){
    if(u.thrust){
     const tip=[.38,y+1.56-.36*strike,1.52+.58*strike]
     m.beam([.38,y+.79,-.56+.42*strike],tip,.055,oak)
     m.beam(tip,[.38,tip[1],tip[2]+.32],.1,mail)
    }else m.beam([.4,.15,.37],[.4,2.77,.35],.039,oak);if(!u.thrust)m.tube(.4,2.72,.35,.098,.43,.01,4,mail)
    m.box(-.38,y+.68,.48,.62,.825,.082,blue);m.box(-.38,y+1.02,.531,.57,.082,.026,gilt)
    m.box(-.38,y+.71,.534,.081,.735,.026,gilt)
   }else if(k===1&&job&&!walking&&!u.load){
    const Y=hand[1]+.67-1.22*sweep,Z=hand[2]+.29+.33*sweep
    m.beam(hand,[.08,Y,Z],.046,oak)
    m.box(.081,Y-.112,Z,.31,.192,.102,iron)
   }
 }
 if(u.load){
   m.box(0,y+1.056,.405,.62,.36,.354,u.load==='food'?gilt:u.load==='wood'?oak:ash)
   for(const k of [-1,1])m.box(.18*k,y+1.05,.406,.043,.389,.39,dark)
 }
}
function works(m,g,j){
 const f=j.done/j.total
 for(const [i,p] of j.parts.entries()){
  const y=ground(g,p.x,p.z)
  m.at(p.x,y,p.z,p.a)
  if(j.kind==='wall'&&i<j.parts.length*f){
    m.box(0,-1.7,0,p.w+.09,1.8+2.12*clamp(j.parts.length*f-i),1.04,stone)
  }else if(j.kind==='house'||j.kind==='tower'){
    m.box(0,-1,0,3.8,1+f*2.9,3.8,ash)
    for(const k of [-1,1])for(const s of [-1,1])m.box(k*1.93,-.2,s*1.94,.127,2+f*3,.127,oak)
    for(let i=0;i<1+f*3;i++)m.box(0,.82+i,1.97,4,.13,.14,oak)
  }else{
    m.tube(0,-.17,0,.06,1.43,.059,5,oak);m.box(.24,1,0,.46,.25,.053,gilt)
    if(j.kind!=='wall')for(let k=0;k<8*f;k++)m.tube(sin(2.4*k)*1.57,-.19,cos(2.4*k)*1.47,.65,.71,.18,6,oak)
  }
 }
}
export function activity(m,g,cam){
 m.n=0;m.mat=0
 const t=g.time
 for(const b of g.buildings){
  if(b.kind==='mill'){m.at(b.x,ground(g,b.x,b.z),b.z,b.a);sails(m,t)}
  if(b.kind==='keep'){
    m.at(b.x,ground(g,b.x,b.z),b.z)
    banner(m,-2.61,14.6,-2.6,t,2.53,1.45)
    banner(m,5.4,5.52,4.18,t,2.4,.92)
  }
  if(b.kind==='tower'){
    m.at(b.x,ground(g,b.x,b.z),b.z,b.a)
    banner(m,0,9.71,0,t,2.11,1.1)
  }
 }
 for(const j of g.jobs)works(m,g,j)
 for(const u of g.folk)if(distance(u,cam)<(cam.w+cam.h)/cam.scale+5){
   const begin=m.n;figure(m,g,u,t)
   if(u.enemy)for(let k=begin;k<m.n;k+=7)if(m.data[k+5]>m.data[k+3]*1.3){m.data[k+3]=181;m.data[k+4]=53;m.data[k+5]=37}
 }
 // Swallows circle over the river.
 for(let i=0;i<6;i++){
   const k=t*.28+i*.54,x=13+cos(k)*15,z=sin(k)*8+6
   m.at(x,(g.surface?ground(g,x,z):0)+9+sin(i+2*t)*.35+i*.4,z,-k)
   for(let v of [-1,1])m.tri(m.p(0,0,.22),m.p(v*.54,.2*sin(t*9+i),-.1),m.p(0,0,-.13),dark)
 }
 return m
}


