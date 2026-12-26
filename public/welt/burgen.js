// Local stonework and timber halls. Each building keeps its own footprint
// through every upgrade so that an existing road or house never moves.
import {ground} from '../tal/world.js'
import {rgb,tint,ash,stone,dark,oak,black,blue,red,slate,gilt,cream} from '../tal/mesh.js'
import {buildModel} from '../tal/town.js'
import {adorn} from '../tal/baukunst.js'
const {sin,cos,PI}=Math,sides=[-1,1]
const chalk=rgb(0xebe0c5),iron=rgb(0x515354),patina=rgb(0x467c79),bronze=rgb(0x907144),tile=rgb(0xb45130)

// A local turntable for repeating details around towers, aligned to the site.
function turn(m){
 const {x,y,z,c,s}=m,a=Math.atan2(s,c)
 return (t=0,dx=0,dz=0)=>m.at(x+c*dx+s*dz,y,z-s*dx+c*dz,a+t)
}
function lancet(m,x,y,z,w,h,col=black){
 m.box(x,y-.05,z,w+.14,h+.09,.08,cream)
 m.box(x,y+h,z,w+.14,w*.74,.08,cream,0)
 m.box(x,y,z+.04,w,h,.05,col)
 m.box(x,y+h-.01,z+.04,w,w*.61,.05,col,0)
 m.box(x,y-.096,z+.055,w+.24,.091,.16,stone)
}
function pennant(m,x,y,z,w){
 m.box(x,y,z,w*.14,w*.52,.06,blue,w)
 m.box(x,y+w*.51,z,w,w*1.35,.06,blue)
 m.box(x,y+.91*w,z+.051,.098*w,.74*w,.05,gilt)
 m.box(x,y+1.26*w,z+.051,.65*w,.098*w,.05,gilt)
 m.box(x,y+1.86*w,z,1.22*w,.065,.09,bronze)
}
function pitch(m,y,z,w,h,d,col){
 const material=col===slate?5:2
 for(const side of sides){
  m.mat=material
  const lip=side*w/2
  m.face(m.p(lip,y,z-d/2),m.p(lip,y,z+d/2),m.p(0,y+h,z+d/2),m.p(0,y+h,z-d/2),col,-side)
  m.mat=4
  m.box(lip,y-.118,z,.122,.153,d+.05,dark)
  for(const end of sides)m.beam([0,y+h,z+end*d/2],[lip,y,z+end*d/2],.085,col===slate?cream:oak)
 }
 m.mat=material
 m.box(0,y+h-.064,z,.182,.153,d+.107,tint(col,1.05))
 m.mat=0
}
function steeple(m,x,y,z,r,h,col=slate){
 m.mat=5
 m.tube(x,y,z,r,.14,r,12,tint(col,.71))
 m.tube(x,y+.11,z,r,h*.28,r*.56,12,col)
 m.tube(x,y+.11+h*.28,z,r*.57,h*.72,.035,12,tint(col,1.08))
 m.mat=0
 m.tube(x,y+h,z,.092,.47,.03,8,gilt)
}
function portal(m,z){
 m.box(0,0,z,1.78,2.1,.17,black)
 m.box(0,2.09,z,1.78,.72,.17,black,0)
 for(const i of sides){
  m.box(i*.405,0,z+.079,.778,2.09,.084,oak)
  m.box(i*.996,-.21,z,.28,2.34,.32,cream)
  for(const y of [.37,1.63])m.box(i*.402,y,z+.136,.715,.094,.069,iron)
  m.box(i*.135,1,z+.15,.103,.119,.09,gilt)
  m.beam([i,2.1,z+.04],[0,2.97,z+.04],.194,cream)
 }
 m.box(0,2.73,z+.076,.24,.373,.36,stone,.42)
}
function hall(m){
 const back=turn(m)
 m.mat=1
 m.box(0,-1.23,-.33,6.17,1.89,4.76,ash)
 m.box(0,.64,-.33,5.92,2.22,4.48,stone)
 m.mat=3
 m.box(0,2.86,-.33,6.12,1.74,4.69,cream)
 m.mat=4
 for(const y of [2.78,4.43])m.box(0,y,-.33,6.36,.196,4.89,dark)
 back(PI/2,0,-.33)
 m.mat=3
 m.box(0,4.56,0,4.69,2.35,6.11,chalk,0)
 for(const s of sides){
  back(s*PI/2,0,-.33)
  m.mat=4
  for(const i of [-1,0,1])m.box(i*2.28,2.87,3.072,.141,1.63,.151,dark)
  for(const i of sides){
   m.beam([i*2.38,4.45,3.09],[0,6.86,3.09],.108,dark)
   m.beam([i*2.26,3.01,3.09],[i*1.74,4.4,3.09],.085,oak)
   lancet(m,i,3.21,3.117,.51,.72)
   lancet(m,i*.94,1.21,2.95,.49,.79)
  }
  m.box(0,4.58,3.089,.144,2.29,.135,dark)
 }
 pitch(m,4.4,0,5.63,2.71,6.92,tile)
 back()
 m.mat=0
 for(const s of sides){
  back(s>0?0:PI,0,-.33)
  for(let i=-2;i<3;i++){
   const x=i*1.211
   lancet(m,x,3.197,2.354,.44,.7)
   m.box(x,3.196,2.42,.044,.77,.033,ash)
   for(const j of sides)m.box(x+j*.603,2.851,2.367,.127,1.67,.147,dark)
   if(i)m.beam([x-.52,2.98,2.401],[x-.4,3.48,2.401],.055,oak)
  }
 }
 back()
 portal(m,1.907)
 m.mat=4
 for(const x of [-2.57,-1.16,1.16,2.57]){
  m.box(x,-.64,2.94,.153,3.2,.163,oak)
  m.beam([x,1.83,2.94],[x-Math.sign(x)*.59,2.39,2.94],.096,oak)
  m.box(x,-.39,2.94,.343,.84,.334,ash,.286)
 }
 m.box(0,2.391,2.919,5.85,.158,.218,dark)
 m.mat=2
 for(let i=0;i<5;i++)m.box(0,2.45+i*.115,3.098-i*.296,6.271,.141,.32,red)
 m.mat=1
 for(let i=0;i<3;i++)m.box(0,-.43,3.68-i*.318,2.22,.563+i*.212,.356,stone)
 m.box(0,-.41,2.3,5.65,1.03,1.31,stone)
 m.mat=0
 // Open timber bell cage above the roof.
 m.box(0,6.22,-.33,1.55,1.08,1.592,cream)
 m.box(0,7.2,-.33,1.728,.2,1.742,dark)
 for(const s of sides)for(const j of sides)m.box(s*.645,7.31,j*.645-.33,.139,1.437,.143,oak)
 m.tube(0,7.655,-.33,.457,.49,.221,10,bronze)
 m.tube(0,7.62,-.33,.471,.1,.47,10,gilt)
 m.box(0,7.493,-.33,.129,1.3,.118,bronze)
 steeple(m,0,8.62,-.33,1.29,1.914,patina)
}
function parapet(m,w,h,d){
 m.mat=1
 m.box(0,-1.47,d,w,h+1.47,.74,stone)
 m.box(0,h-.51,d,w+.07,.14,.83,ash)
 m.box(0,h-.13,d,w+.16,.17,.89,chalk)
 m.mat=0
 const n=Math.round(w/1.04)
 for(let i=0;i<n;i++){
  const x=w*((i+.5)/n-.5)
  m.box(x,h,d,.575,.62,.77,stone)
  m.box(x,h+.56,d,.608,.106,.8,chalk)
  if(i%2===0)m.box(x,h-1.566,d+.364,.109,.64,.04,black)
 }
}
function turret(m,x,z,r,h,cap){
 m.mat=1
 m.tube(x,-1.53,z,r*1.18,2.56,r,12,ash)
 m.tube(x,1.01,z,r,h-1.01,r,12,stone)
 m.tube(x,h-.76,z,r,.52,r*1.145,12,stone)
 m.tube(x,h-.259,z,r*1.134,.25,r*1.134,12,chalk)
 m.mat=0
 for(let i=0;i<8;i++){
  const a=PI*.25*i,p=x+sin(a)*r,q=z+cos(a)*r
  if(i%2===0)m.box(p,h-2.37,q,.162,.883,.162,black)
  if(!cap)m.box(p,h,q,.433,.615,.436,stone)
 }
 if(cap)steeple(m,x,h,z,r*1.44,2.89)
}
function fortress(m,b){
 const back=turn(m)
 // The outpost starts as a single guardhouse with a stair tower.
 m.mat=1
 m.box(0,-1.65,-.31,6.52,2.87,4.934,ash,6.06)
 m.box(0,1.184,-.31,6.06,5.26,4.934,stone)
 m.box(0,4.033,-.31,6.26,.17,5.08,chalk)
 m.box(0,6.093,-.31,6.41,.4,5.3,cream)
 m.box(0,6.42,-.31,6.13,2.57,5,stone,0)
 pitch(m,6.41,-.31,6.94,2.87,5.89,slate)
 m.mat=0
 portal(m,2.195)
 for(let i=0;i<4;i++){
  back(i*PI*.5,0,-.31)
  const d=i%2?3.03:2.477
  for(const s of sides){
   lancet(m,1.33*s,4.45,d,.497,1.02)
   m.box(1.91*s,1.896,d,.139,.938,.083,black)
  }
  if(!(i%2)){
   lancet(m,0,4.45,d,.48,1.02)
   pennant(m,0,6.727,d+.062,.84)
   for(const s of sides)lancet(m,s*.919,6.692,d+.042,.287,.583)
  }
 }
 back()
 turret(m,-2.62,-2.22,1.243,7.8,true)
 turret(m,2.6,1.95,.975,5.925,false)
 if(!b.rampart)return
 for(let i=1;i<4;i++){back(i*PI*.5);parapet(m,i===2?8.23:7.02,3.266,i===2?3.42:4.08)}
 back()
 for(const s of sides){
  turret(m,s*3.938,-3.285,.938,4.87,false)
  turret(m,s*3.938,3.285,.938,4.57,b.citadel)
  back(0,s*2.51,0)
  parapet(m,2.97,3.27,3.42)
  back()
  pennant(m,s*2.369,1.213,3.85,.78)
 }
 m.box(0,2.67,3.42,2.78,1.045,.91,stone)
 portal(m,3.787)
 if(b.citadel)turret(m,1.66,-1.81,1.714,11.02,true)
}
function seat(m,b){
 // Strengthen the existing forecourt with a flanking wall, roofed turrets
 // and a second high tower. The original castle's pennants stay visible.
 const back=turn(m)
 for(const s of sides){
  back(s*PI/2)
  parapet(m,7.3,4.18,6.12)
  back()
  // The old gate towers remain inside the new stone cladding.
  m.mat=1
  m.tube(s*4.25,-1.43,8.52,1.255,5.51,1.169,12,stone)
  m.tube(s*4.25,4.035,8.52,1.229,.203,1.229,12,cream)
  m.mat=0
  m.box(s*4.25,2.184,9.717,.167,.943,.091,black)
  steeple(m,s*4.25,4.195,8.52,1.51,2.678)
 }
 if(b.citadel){
  turret(m,2.531,-2.714,1.694,11.846,true)
  m.tube(-5.45,5.961,-4.15,1.93,.84,1.966,12,cream)
  steeple(m,-5.45,6.79,-4.15,2.084,3.82)
 }
}
function memorial(m){
 m.mat=1
 m.tube(0,-1.1,0,1.86,1.27,1.73,12,ash)
 m.tube(0,.16,0,1.49,.22,1.49,12,stone)
 m.tube(0,.38,0,1.18,.18,1.18,12,chalk)
 m.box(0,.53,0,1.389,1.06,1.389,stone,1.16)
 m.tube(0,1.57,0,1.01,.26,1.01,8,cream)
 m.tube(0,1.82,0,.584,2.188,.493,8,chalk)
 m.tube(0,3.948,0,.549,.418,.914,8,stone)
 m.mat=0
 m.box(0,.786,.663,.891,.61,.087,bronze)
 m.tube(0,4.302,0,.893,.161,.893,8,gilt)
 // The valley falcon, with separate bronze flight feathers.
 m.tube(0,4.463,0,.35,1.14,.186,8,patina,0,.302)
 m.tube(0,5.426,.292,.191,.341,.105,7,bronze)
 m.beam([0,5.61,.347],[0,5.492,.637],.088,gilt)
 for(const i of sides){
  m.beam([i*.161,5.3,.08],[i*.819,5.61,.114],.205,patina)
  for(let j=0;j<5;j++)m.beam([i*.621,5.542-j*.092,.093],[i*(1.584-j*.133),6.052-.249*j,.124-j*.14],.101,j===0?gilt:patina)
 }
}
function rotunda(m){
 const back=turn(m)
 m.mat=1
 m.tube(0,-1.45,0,6.36,1.68,6.18,24,ash)
 for(let i=0;i<4;i++)m.tube(0,.22+i*.199,0,6.08-i*.277,.22,6.08-i*.277,24,stone)
 m.tube(0,.98,0,3.554,6.25,3.554,24,cream)
 m.tube(0,5.23,0,5.264,.293,5.264,24,stone)
 m.tube(0,5.508,0,5.336,.261,5.336,24,chalk)
 m.mat=5;m.tube(0,5.75,0,5.41,1.332,3.266,24,patina)
 m.mat=1;m.tube(0,7.049,0,3.457,3.366,3.457,24,stone)
 m.tube(0,10.367,0,3.639,.425,3.639,24,chalk)
 m.mat=0
 for(let i=0;i<12;i++){
  back(i*PI/6)
  if(i%3===0)portal(m,3.507)
  else lancet(m,0,1.758,3.51,.817,2.116,iron)
  lancet(m,0,7.611,3.427,.914,1.538,patina)
  m.box(0,7.616,3.499,.077,1.82,.095,gilt)
  back((i+.5)*PI/6)
  m.tube(0,.706,4.716,.517,.776,.413,8,ash)
  m.tube(0,1.48,4.716,.337,3.503,.265,8,chalk)
  m.tube(0,4.82,4.716,.309,.475,.58,8,cream)
  m.tube(0,7.13,3.463,.196,3.116,.157,8,chalk)
  if(i%3===1){
   m.tube(0,5.46,4.603,.616,2.184,.533,8,cream)
   steeple(m,0,7.638,4.603,.893,2.133,slate)
  }
 }
 back()
 // A ribbed copper cupola with gilded ridges and an open lantern.
 const dome=(i,j)=>[sin(i*PI/6)*3.926*cos(j*PI/12),10.828+4.357*sin(j*PI/12),cos(i*PI/6)*3.926*cos(j*PI/12)]
 m.tube(0,10.74,0,3.951,.146,3.951,24,gilt)
 for(let j=0;j<6;j++){
  const [,,r]=dome(0,j),[,y,q]=dome(0,j+1)
  m.tube(0,dome(0,j)[1],0,r,y-dome(0,j)[1],q,24,tint(patina,1+.067*j))
  for(let i=0;i<12;i++)m.beam(dome(i,j),dome(i,j+1),.064,gilt)
 }
 m.tube(0,14.903,0,1.14,.34,1.14,12,cream)
 for(let i=0;i<6;i++)m.tube(sin(i*PI/3)*.755,15.2,cos(i*PI/3)*.755,.119,1.688,.111,6,chalk)
 steeple(m,0,16.861,0,1.172,2.1,bronze)
}
// The old foundations remain reserved for the forecourt. The starting
// tower has an oak hoarding and a narrow slate roof above a stone hall.
function towerHouse(m){
 const back=turn(m)
 m.mat=1
 m.box(0,-1.8,0,6.42,2.52,5.51,ash,5.89)
 m.box(0,.71,0,5.89,4.26,5.51,stone)
 m.box(0,4.72,0,6.16,.22,5.76,chalk)
 m.mat=3
 m.box(0,4.94,0,6.44,1.77,6,cream)
 m.box(0,6.68,0,6.44,3.04,6,cream,0)
 pitch(m,6.64,0,7.44,3.41,6.84,slate)
 for(let i=0;i<4;i++){
  back(i*PI/2)
  const d=i%2?3.22:3
  m.mat=4
  for(const y of [4.93,6.53])m.box(0,y,d,12.41-d*2,.18,.23,dark)
  for(const j of [-2,-1,0,1,2]){
   const x=j*1.35
   m.box(x,4.96,d,.145,1.6,.176,oak)
   m.beam([x,4.15,d-.31],[x,4.96,d+.054],.125,dark)
   if(j<2)lancet(m,x+.68,5.29,d+.018,.46,.74)
  }
  for(const j of sides)lancet(m,j*1.97,2.29,d-.24,.33,.79)
  if(i%2===0)pennant(m,0,7.06,d+.035,.87)
 }
 back()
 portal(m,2.79)
 turret(m,-2.61,-2.6,1.25,7.74,true)
 for(const i of sides){
  m.box(i*2.39,-.9,3.17,.23,1.89,.23,oak)
  m.beam([i*2.39,.24,3.17],[i*2.39,1.04,2.74],.07,dark)
 }
 m.mat=0
}
export function stronghold(m,g,b){
 const k=b.kind
 if(k==='keep'&&!g.tech?.yard&&!b.rampart){
  m.at(b.x,ground(g,b.x,b.z),b.z,b.a)
  towerHouse(m)
  return true
 }
 if(k==='keep'&&b.rampart){
  buildModel(m,g,b);adorn(m,g,b)
 }else if(!['center','castle','monument','wonder'].includes(k))return false
 m.at(b.x,ground(g,b.x,b.z),b.z,b.a)
 m.mat=0
 if(k==='keep')seat(m,b)
 if(k==='center')hall(m)
 if(k==='castle')fortress(m,b)
 if(k==='monument')memorial(m)
 if(k==='wonder')rotunda(m)
 m.mat=0
 return true
}
