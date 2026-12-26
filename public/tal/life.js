import {bridgeModel} from '../welt/bruecken.js'
import {craftsman} from './handwerk.js'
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
  const a=i*.19,b=(i+1)*.19
  const side=(u,w,c)=>m.face(p(a,u),p(b,u),p(b,w),p(a,w),c)
  if(i===3)side(0,1.02,gilt)
  else {side(0,.39,blue);side(.39,.55,gilt);side(.55,1.02,blue)}
 }
}
function figure(m,g,u,t){
 if(u.kind==='catapult'||u.kind==='treb'){machinery(m,g,u,t);return}
 if(u.kind==='camp'){
  buildModel(m,g,{...u,kind:'tower',a:0})
  m.at(u.x,walkH(g,u.x,u.z),u.z)
  for(const i of [-1,1]){
   m.box(i*2.1,-.25,1.1,2.27,2.82,1.35,oak)
   m.box(i*2.1,2.55,1.1,2.61,1.68,1.7,red,0)
   banner(m,i*2.1,3.51,1.1,t,2.57)
  }
  return
 }
 const knight=!['worker','monk','archer','bow'].includes(u.kind),walking=u.path.length>0,job=!!u.task||!walking&&u.job&&!u.load
 const stride=walking?sin(u.walk):0,sweep=job&&!walking?.5+.5*cos(u.id+t*5.2):0
 const hitAge=t-(u.flashCue??u.flash)
 const recoil=hitAge<.29?sin(PI*clamp(hitAge/.29)):0
 const y=.035+.045*abs(stride)-.092*sweep+.014*sin(t*3+u.id)-.16*recoil
 const cloth=u.kind==='monk'?cream:knight?blue:u.kind==='worker'?wool[u.id%5]:blue,angle=u.angle
 const site=lookup(g,u.job)
 const floorY=walkH(g,u.x,u.z)
 m.at(u.x,floorY,u.z,angle)
 // Contact shadow, legs with a planted stance and a lifted trailing foot.
 if(!g.surface)m.tube(0,.026,0,.39,.009,.39,8,rgb(0x52432a))
 if(u.kind==='rider'||u.kind==='knight'){horse(m,u,t);m.at(u.x,floorY+1.01,u.z,angle)}
 if(u.kind==='monk')m.tube(0,.105,0,.49,.97,.266,9,cream)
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
 const hz=.134*sweep-.21*recoil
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
   const age=t-(u.firedCue??u.fired)
   const strike=k!==1?0:age>=0&&age<.57?sin(PI*Math.sqrt(age/.57))**2:u.thrust&&u.fired==null?.5+.5*sin(u.id*9+t*6):0
   if(strike){elbow[1]+=.31*strike;elbow[2]+=.35*strike}
   if(knight)hand=[k*.373,y+1.08+.17*strike,.365+.45*strike]
   else if(u.load)hand=[k*.25,y+1.12,.486]
   else if(job&&!walking){
    elbow[1]+=.41*(1-sweep);hand=[k*.094,y+1.61-.727*sweep,.424+sweep*.14]
   }
   m.beam(shoulder,elbow,.133,knight?iron:cloth);m.beam(elbow,hand,.09,knight?mail:cream)
   m.box(hand[0],hand[1]-.075,hand[2],.14,.158,.146,knight?iron:skin)
   if(k===1&&knight){
    if(u.kind==='guard'){
     const tip=[.52,2.24-strike*.91,.72+strike*1.26]
     m.beam(hand,tip,.084,mail);m.beam([.15,hand[1]+.09,hand[2]],[.68,hand[1]+.09,hand[2]],.054,gilt)
    }else if(u.thrust){
     const tip=[.38,y+1.56-.36*strike,1.52+.58*strike]
     m.beam([.38,y+.79,-.56+.42*strike],tip,.055,oak)
     m.beam(tip,[.38,tip[1],tip[2]+.32],.1,mail)
    }else m.beam([.4,.15,.37],[.4,2.77,.35],.039,oak);if(!u.thrust&&u.kind!=='guard')m.tube(.4,2.72,.35,.098,.43,.01,4,mail)
    if(u.kind!=='pike'){
    m.box(-.38,y+.68,.48,.62,.825,.082,blue);m.box(-.38,y+1.02,.531,.57,.082,.026,gilt)
    m.box(-.38,y+.71,.534,.081,.735,.026,gilt)}
   }else if(k===1&&u.kind==='monk'){
    m.tube(.32,0,.18,.06,2.38,.064,6,oak);m.box(.32,2.04,.18,.55,.093,.09,gilt)
   }else if(k===1&&['archer','bow'].includes(u.kind)){
    const cross=u.kind==='bow',pull=clamp((t-(u.firedCue??u.fired)||0)*2.8)
    for(const i of [-1,1]){
     const p=[cross?i*.76:.32,cross?1.12:1.12+i*.82,.36]
     m.beam(p,[.32,1.12,.86],.069,oak)
     m.beam(p,[.24,1.15,.42-.53*pull],.018,cream)
    }
    m.beam([.24,1.15,.4-.55*pull],[.29,1.15,1.87-.55*pull],cross?.09:.028,iron)
    m.box(0,1.54,.22,.32,.058,.065,black)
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
 if(!j.done)return
 const f=j.done/j.total
 if(j.kind==='bridge')return bridgeModel(m,g,j.parts[0],f)
 for(const [i,p] of j.parts.entries()){
  const y=ground(g,p.x,p.z)
  m.at(p.x,y,p.z,p.a)
  if(j.kind==='wall'&&i<j.parts.length*f){
    m.box(0,-1.7,0,p.w+.09,1.8+2.12*clamp(j.parts.length*f-i),1.04,stone)
  }else if(j.kind==='battery'){
    const lift=.51+1.29*f
    for(const side of [-1,1]){
      m.box(.67*side,.23,0,.24,.31,3.54,oak)
      for(const sign of [-1,1]){
       const z=sign*1.21
       if(f>.23)m.beam([.58*side,.41,z],[1.04*side,.41,z],.41,oak,10)
       m.beam([.67*side,.51,z],[.58*side,lift,0],.123,oak)
      }
    }
    if(f>.55)m.beam([-.85,lift,0],[.85,lift,0],.15,iron)
    if(f>.72)m.beam([0,lift-.4,.81],[0,lift+.99,-2.16],.155,oak)
  }else if(['castle','center','wonder','monument','harbor'].includes(j.kind)){
    const r=radius[j.kind]*.69,h=1+f*(j.kind==='wonder'?8:j.kind==='castle'?5:3)
    m.mat=1
    m.box(0,-1.15,0,1.94*r,1.25+f*h*.79,1.72*r,stone)
    m.mat=4
    for(const s of [-1,1]){
     for(const i of [-1,0,1])m.box(i*r,-.39,s*r,.13,h+1.36,.13,oak)
     m.box(0,h-.23,s*r,r*2.15,.16,.51,oak)
     for(const i of [-1,1]){
      m.beam([i*r,-.14,s*r],[0,h-.12,s*r],.082,dark)
      m.box(s*r,h-.28,0,.15,.13,r*2,oak)
     }
    }
    m.mat=0
  }else if(['house','tower','academy','workshop','forge','barracks','church','stable','range'].includes(j.kind)){
    for(const side of [-1,1]){
      m.box(0,-.45,side*1.77,3.75,.61+f*.42,.23,ash)
      m.box(side*1.77,-.45,0,.23,.61+f*.42,3.52,ash)
      m.beam([1.94,.08,side*1.94],[-1.94,1.62+f*.88,side*1.94],.083,oak)
      m.box(side*1.93,1.66,0,.13,.14,4,oak)
    }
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
  if(b.hp===0||cam.hidden?.has(b.id))continue
  if(b.kind==='mill'){m.at(b.x,ground(g,b.x,b.z),b.z,b.a);sails(m,t)}
  if(b.kind==='keep'){
    m.at(b.x,ground(g,b.x,b.z),b.z)
    if(g.surface&&!g.tech?.yard&&!b.rampart)banner(m,-2.61,10.64,-2.6,t,2.17,1.16)
    else{
     banner(m,-2.61,14.6,-2.6,t,2.53,1.45)
     banner(m,5.4,5.52,4.18,t,2.4,.92)
    }
  }
  if(b.kind==='castle'){
    m.at(b.x,ground(g,b.x,b.z),b.z,b.a)
    banner(m,-2.62,10.744,-2.22,t,2.184,1.03)
    if(b.citadel)banner(m,1.66,13.997,-1.81,t,2.78,1.28)
  }
  if(b.kind==='tower'){
    m.at(b.x,ground(g,b.x,b.z),b.z,b.a)
    banner(m,0,9.71,0,t,2.11,1.1)
  }
 }
 for(const j of g.jobs)works(m,g,j)
 effects(m,g,t)
 for(const u of g.folk.concat(g.raid?.foes||[]))if(u.hp!==0&&distance(u,cam)<(cam.w+cam.h)/cam.scale+5){
   const begin=m.n
   if(g.surface&&u.kind==='worker')craftsman(m,g,u,t,cam.near)
   else figure(m,g,u,t)
   if(t-u.healed<.5){
    m.at(u.x,walkH(g,u.x,u.z)+2.57,u.z)
    m.box(0,.24,0,.73,.16,.13,rgb(0x79f6a4));m.box(0,0,0,.16,.69,.14,rgb(0x79f6a4))
   }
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



function machinery(m,g,u,t){
 const big=u.kind==='treb',w=big?1.31:.87,h=big?4.65:1.75
 const f=u.setup?u.setup/(big?3.5:1.75):0
 const open=u.deployed?1-f:f
 const rig=big?open:.48+.52*open
 const lift=rig*(h-.52)+.62
 const kick=Math.max(0,1-(t-(u.fired??-8))*2.35)
 m.at(u.x,walkH(g,u.x,u.z),u.z,u.angle)
 for(const i of [-1,1]){
  m.box(i*w*.74,.51,0,.24,.31,3.98*w,oak)
  for(const s of [-1,1]){
   const z=w*s*1.35
   m.beam([i*w*.73,.54,z],[i*(w+.25),.54,z],.46,oak,10)
   m.beam([i*(w+.25),.54,z],[i*(w+.31),.54,z],.22,iron,8)
   m.beam([i*w*.74,.76,z],[i*.54,lift,0],.142,oak)
   if(open>.01)m.beam([i*w*.73,.67,z],[i*w*(.75+open*.83),.09,z],.113,dark)
  }
  m.box(0,.51,1.3*w*i,1.55*w,.25,.21,oak)
 }
 m.beam([-.83,lift,0],[.83,lift,0],.14,iron,7)
 const a=-.1+rig*(big?.98:.61)+kick*.93,l=big?5.4:2.45
 const p=[0,lift+sin(a)*l,-cos(a)*l],q=[0,lift-sin(a)*l*.36,cos(a)*l*.36]
 m.beam(p,q,.17,oak)
 if(big){
   m.beam(q,[0,q[1]-.54,q[2]],.075,dark)
   m.box(0,q[1]-.91,q[2],.91,.73,.77,ash)
   m.beam(p,[.16,p[1]-.91,p[2]],.034,dark)
 }else m.tube(p[0],p[1]-.12,p[2],.21,.36,.48,8,iron)
 if(!kick)m.tube(0,p[1]+(big?-.97:.2),p[2],.29,.34,.21,7,ash)
}
function horse(m,u,t){
 const stride=u.path.length?sin(u.walk):0
 m.box(0,1.04,0,.71,.75,2.1,oak,.77)
 for(const s of [-1,1])for(const i of [-1,1]){
  const z=s*.81+i*stride*.36
  m.beam([.25*i,1.14,.74*s],[i*.23,.17,z],.124,dark)
  m.box(.23*i,.06,z,.18,.18,.24,black)
 }
 m.box(0,1.44,.79,.64,.96,.62,oak,.45,0,.43)
 m.box(0,2.14,1.43,.51,.51,.93,oak)
 m.box(0,2.05,1.84,.49,.32,.27,dark)
 for(const i of [-1,1]){
   m.box(.17*i,2.56,1.13,.14,.33,.14,dark,.06)
   m.box(.34*i,1.12,-.17,.094,.72,1.15,blue)
 }
 m.beam([0,1.57,-1.02],[0,.54,-1.46],.132,dark)
}
function effects(m,g,t){
 for(const b of g.buildings)if(b.cannon&&b.hp!==0){
  m.at(b.x,ground(g,b.x,b.z)+6.23,b.z,b.aim??b.a)
  m.box(0,.16,.2,1.21,.66,1.58,oak)
  m.beam([0,.81,-.83],[0,1.27,2.28],.47,iron,10)
  m.beam([0,1.21,2.11],[0,1.3,2.38],.55,ash,10)
  m.beam([0,1.29,2.36],[0,1.31,2.42],.354,black,10)
  if(t-b.fired<.26)m.tube(0,1.1,2.94,.76,1,.05,7,gilt)
 }
 for(const s of g.shots||[]){
  const f=clamp((t-s.start)/s.seconds),x=s.x+(s.tx-s.x)*f,z=s.z+(s.tz-s.z)*f
  const y=(walkH(g,s.x,s.z)+s.y)*(1-f)+(walkH(g,s.tx,s.tz)+.67)*f+(s.kind==='arrow'?5:s.kind==='shell'?10:31)*f*(1-f)
  m.at(x,y,z,atan2(s.tx-s.x,s.tz-s.z))
  if(s.kind==='arrow')m.beam([0,0,-.7],[0,0,.54],.058,dark)
  else{
   m.tube(0,-.32,0,.22,.38,.43,8,black);m.tube(0,.06,0,.43,.31,.14,8,iron)
   m.beam([0,.06,-1.3],[0,0,-.27],.11,gilt)
  }
 }
}
