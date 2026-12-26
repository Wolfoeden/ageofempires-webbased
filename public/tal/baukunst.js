// Fixed architectural details. All positions are in the same local metres as
// the buildings. Only the chimney outlet is also needed by the moving scene.
import {ground,rng,PI,sin,cos} from './world.js'
import {rgb,tint,cream,stone,ash,slate,dark,oak,black,gilt} from './mesh.js'

const sides=[-1,1], flax=rgb(0xdac597), plank=rgb(0xa37042), chestnut=rgb(0x583524)
const wheat=rgb(0xc8933f), indigo=rgb(0x345570), tile=rgb(0x90412b), ember=rgb(0xffc267)
const shutters=[0x3c685f,0x714734,0x466079,0x67452c,0x4e663c,0x863e26].map(rgb)
const leaf=rgb(0x537238), bloom=rgb(0xc44126), light=rgb(0xffe6a1), copper=rgb(0x887147)
function cottageSize(id){
 const r=rng(754321*id)
 return [3.26+r()*.61,3.59+r()*.8,2.28+r()*.97]
}
export function chimney(g,b){
 if(b.hp===0 || (b.kind!=='house'&&b.kind!=='forge'))return null
 const smith=b.kind==='forge',a=b.a||0,x=smith?1.69:.97,z=smith?.33:-1.02
 return {x:b.x+cos(a)*x+sin(a)*z,z:b.z-sin(a)*x+cos(a)*z,
  y:ground(g,b.x,b.z)+(smith?6.74:cottageSize(b.id)[2]*1.72+1.12)}
}

// A trompe-l'oeil inset with actual projecting ledges. Small hinges, blooms,
// seed heads and similar details stay untextured for readability at a distance.
function pane(m,x,y,z,w,h,glazing=false){
 m.box(x,y-.07,z,w+.14,h+.14,.12,chestnut)
 m.box(x,y,z+.065,w,h,.064,glazing?ember:black)
 m.box(x,y,z+.11,.039,h,.039,plank)
 m.box(x,y+h*.61,z+.11,w,.044,.039,plank)
 m.box(x,y-.107,z+.091,w+.24,.088,.24,oak)
}
function flowers(m,x,y,z,r){
 m.box(x,y-.16,z,.85,.2,.29,chestnut,.96)
 m.box(x,y-.035,z,.99,.066,.32,plank)
 for(let i=0;i<6;i++){
  const u=x-.4+i*.16,v=y+.066+.08*r(),q=z+.13*r()
  m.lump(u,v,q,.18,.16,.15,tint(leaf,.68+.58*r()),r,4)
  m.lump(u,v+.115,q+.045,.074,.082,.08,i===2?light:bloom,r,4)
 }
}
function lantern(m,x,y,z){
 m.beam([x,y+.29,z-.23],[x,y+.29,z+.04],.035,chestnut)
 m.tube(x,y+.10,z,.151,.19,.015,5,black)
 m.tube(x,y-.15,z,.084,.257,.122,5,ember)
 m.tube(x,y-.19,z,.114,.05,.101,5,black)
 for(const i of sides)m.beam([x+i*.07,y-.15,z],[x+i*.112,y+.11,z],.015,black)
}
function sack(m,x,y,z,h){
 m.tube(x,y,z,.22,h*.65,.31,7,flax)
 m.tube(x,y+h*.64,z,.313,h*.29,.064,7,flax,.04)
 m.tube(x+.04,y+h*.90,z,.085,.043,.075,6,oak)
 m.tube(x+.04,y+h*.94,z,.073,h*.14,.12,6,flax)
}
function dormer(m,x,eaves,z,w,mat,c){
 const depth=mat===5?1.828:1.168
 m.mat=3
 m.box(x,eaves-.45,z-depth*.5,w,1.26,depth,cream)
 m.box(x,eaves+.8,z-depth*.5,w,.49,depth,cream,0)
 m.mat=4
 m.box(x,eaves-.06,z,w+.08,.094,.16,dark)
 for(const j of sides){
  m.box(x+j*(w/2-.04),eaves,z,.09,.81,.11,chestnut)
  m.beam([x+j*(w/2+.116),eaves+.72,z+.12],[x,eaves+1.32,z+.12],.086,chestnut)
 }
 m.mat=mat
 m.box(x,eaves+.72,z-depth*.5,w+.3,.7,depth+.28,c,.026)
 m.box(x,eaves+1.37,z-depth*.5,.1,.114,depth+.35,tint(c,1.27))
 m.mat=0
 pane(m,x,eaves+.124,z+.041,.43,.48)
}
function house(m,b,y){
 const [w,d,h]=cottageSize(b.id),r=rng(b.id*3083),paint=shutters[(b.id*5+1)%6]
 const eave=h-.19, peak=1.78*h+.47, front=d/2, z=front+.41
 m.mat=4
 // Deep shadow boards below the tile courses, gable bargeboards and finials.
 for(const j of sides){
  m.box(j*(w/2+.137),eave-.094,0,.371,.12,d+.706,chestnut)
  for(const k of sides){
   m.beam([j*(w/2+.29),eave-.06,k*z],[j*.035,peak-.23,k*z],.052,plank)
  }
  for(let i=0;i<=5;i++)m.box(j*(w/2+.13),eave-.163,d*(i/5-.5),.44,.138,.097,dark)
  m.box(0,peak-.18,z*j,.108,.41,.11,chestnut)
 }
 m.mat=0
 // Stone threshold and a bronze latch. Keep the entrance free.
 m.box(-.68,-.17,front+.345,1.43,.26,.467,ash)
 m.box(-.68,.083,front+.295,1.29,.061,.291,stone)
 m.box(-.42,1.06,front+.29,.133,.182,.056,copper)
 m.tube(-.42,1.11,front+.346,.055,.073,.06,6,gilt)
 if(b.id%2===0){
  // Strengthen the existing porch with a header and diagonal braces.
  m.box(0,1.76,front+1.35,3.17,.145,.12,dark)
  for(const j of sides){
   m.beam([j*1.34,1.24,front+1.17],[j*.82,1.8,front+1.17],.079,chestnut)
   m.tube(1.21,.39+j*.24,front+.62,.358,.062,.358,9,black)
  }
  lantern(m,-1.34,1.384,front+1.393)
 }else{
  lantern(m,-1.398,1.683,front+.339)
  flowers(m,.84,.945,front+.359,r)
 }
 // Brick flue and weathering at the cap.
 const cap=h*1.72+1.024
 m.mat=1
 m.box(.97,cap-.45,-1.02,.58,.122,.59,tile)
 m.box(.97,cap-.04,-1.02,.62,.094,.62,chestnut)
 m.mat=0
 m.box(.97,cap+.044,-1.02,.429,.026,.419,black)
 // Side walls are local gables rotated around the same centre as the roof.
 for(const j of sides){
  m.at(b.x,y,b.z,(b.a||0)+j*PI/2)
  const side=w/2,x=-d/4
  pane(m,x,1.11,side+.12,.605,.83,j===-1&&b.id%3===0)
  for(const k of sides){
   const u=x+k*.568
   m.box(u,1.076,side+.18,.332,.91,.11,paint)
   for(const v of [1.223,1.81])m.box(u,v,side+.24,.354,.065,.04,tint(paint,.66))
  }
  if(j===1&&b.id%2===0)flowers(m,x,.926,side+.315,r)
  if(j<0&&b.id%3!==1)dormer(m,.26,eave+.59,side+.029,1.12,2,tile)
  if(j>0&&b.id%3===1)dormer(m,-.83,eave+.68,side+.029,1.09,2,tile)
 }
 // Louvred hay hatch and second living-room window on the rear elevation.
 m.at(b.x,y,b.z,(b.a||0)+PI)
 m.box(.813,1.055,front+.105,.8,.966,.113,chestnut)
 for(let i=0;i<6;i++)m.box(.813,1.1+.138*i,front+.18,.755,.102,.107,paint)
 pane(m,-.818,1.12,front+.121,.56,.81,b.id%2===1)
 if(b.id%2===1)flowers(m,-.818,.95,front+.334,r)
 m.beam([0,h+.579,front+.11],[0,peak-.28,front+.14],.081,dark)
 m.box(0,h+.243,front+.148,1.71,.104,.129,chestnut)
 // Short hooks below the ridge and timber braces on the back of the house.
 for(const k of sides)m.beam([k*.84,h+.29,front+.137],[k*.165,h+.95,front+.146],.06,oak)
}
function windmill(m,b,y){
 // The gallery clears the plane of the turning sails by 20 cm.
 const N=12,point=(i,r,h)=>[r*sin(i*2*PI/N),h,r*cos(i*2*PI/N)]
 m.mat=4
 m.tube(0,2.52,0,1.966,.158,1.966,N,chestnut)
 for(let i=0;i<N;i++){
  const rail=point(i,1.89,3.349)
  m.beam(point(i,1.621,1.879),point(i,1.9,2.536),.083,oak)
  m.beam(point(i,1.89,2.636),rail,.063,chestnut)
  m.beam(rail,point(i+1,1.89,3.349),.069,plank)
  m.beam(point(i,1.89,2.958),point(i+1,1.89,2.958),.036,oak)
  m.beam(point(i,1.489,4.935),point(i,1.65,5.403),.071,chestnut)
 }
 m.tube(0,5.675,0,1.74,.117,1.74,N,plank)
 m.mat=0
 m.tube(0,7.53,0,.465,.118,.41,N,copper)
 m.tube(0,.01,0,1.89,.38,1.813,N,ash)
 for(const j of sides){
  m.at(b.x,y,b.z,(b.a||0)+PI/2*j)
  pane(m,0,3.113,1.496,.471,.966)
  pane(m,-.37,1.02,1.756,.434,.71,j===1)
 }
 m.at(b.x,y,b.z,(b.a||0)+PI)
 m.box(0,2.67,1.477,.91,1.79,.179,dark)
 for(let j=0;j<5;j++)m.box((j-2)*.14,2.71,1.592,.125,1.66,.08,oak)
 m.beam([-.34,2.929,1.66],[.34,4.07,1.66],.062,chestnut)
 m.at(b.x,y,b.z,b.a)
 m.beam([0,4.62,1.27],[0,4.62,2.178],.309,dark,8)
 m.box(0,1.956,1.759,1.23,.138,.42,oak)
 m.box(0,-.139,1.905,1.17,.23,.452,ash)
 sack(m,-.896,.012,1.732,.83)
 sack(m,-1.312,.01,1.41,.63)
}
function fortress(m,b,y){
 // Portcullis and a pair of tall hanging lamps.
 m.mat=4
 for(let i=-5;i<=5;i++){
  const x=i*.193
  m.box(x,-.205,4.916,.183,1.954+.804*Math.sqrt(1-x*x),.098,i%2?dark:chestnut)
 }
 m.mat=0
 for(const j of sides){
  m.box(j*.52,.31,4.987,1.01,.113,.082,black)
  m.box(j*.52,1.479,4.987,1.01,.113,.082,black)
  for(const x of [.16,.88])for(const h of [.348,1.517])m.box(x*j,h,5.029,.056,.056,.059,copper)
  for(let i=0;i<5;i++){
   m.mat=1
   m.box(j*1.142,i*.34,4.934,.338,.317,.3,i%2?stone:cream)
   m.mat=0
  }
  lantern(m,j*1.958,2.296,5.527)
 }
 // A high stone gable and a gilded shield between arched windows.
 for(const j of sides){
  m.at(b.x,y,b.z,(b.a||0)+(j<0?PI:0))
  const z=j>0?2.104:3.47, edge=z+.4
  for(const i of sides){
   m.beam([i*3.688,7.18,edge],[0,10.431,edge],.076,cream)
   pane(m,i*1.19,7.71,z+.033,.384,.837)
   m.box(i*1.19,8.48,z+.041,.633,.406,.152,ash,0)
   m.box(i*1.19,8.483,z+.123,.377,.269,.048,black,0)
  }
  m.box(0,8.126,z+.119,.068,1.091,.102,copper,1.124)
  m.box(0,9.206,z+.118,1.129,.486,.109,copper)
  m.box(0,8.226,z+.187,.046,1.017,.059,indigo,1.024)
  m.box(0,9.238,z+.187,1.023,.387,.059,indigo)
  m.box(0,8.68,z+.227,.108,.882,.042,gilt)
  m.box(0,9.197,z+.229,.811,.114,.046,gilt)
  if(j<0)for(let i=-1;i<3;i++)pane(m,i*1.18,5.32,z,.488,1.17,i===0)
  m.at(b.x,y,b.z,(b.a||0)+j*PI/2)
  dormer(m,j===1?1.312:.775,7.883,3.441,1.31,5,slate)
 }
}
// A high ridge and a scalloped valance shade the produce.
function market(m,b){
 const cloth=b.id%2?indigo:tile, r=rng(b.id*979)
 m.mat=4
 m.box(0,2.38,0,2.821,.096,.11,chestnut)
 for(const j of sides){
  m.box(1.1*j,.814,0,.097,1.61,.12,dark)
  m.box(0,1.899,.695*j,2.64,.119,.097,chestnut)
  for(const k of sides)m.beam([j*1.1,1.953,.717*k],[j*1.1,2.407,0],.07,chestnut)
  m.box(0,.733,j*.636,2.33,.124,.092,plank)
  for(let i=0;i<8;i++)m.box((i-3.5)*.274,.077,j*.599,.246,.619,.07,i%2?plank:tint(plank,.928))
 }
 m.mat=0
 for(let i=-3;i<=3;i++){
  const x=i*.378,c=i%2?cream:cloth
  for(const k of sides){
   const u=x-.189,v=x+.189,z=k*.936
   const left=m.p(u,1.878,z),right=m.p(v,1.878,z)
   m.face(left,right,m.p(v,2.498,0),m.p(u,2.498,0),c,k)
   m.face(left,right,m.p(v,1.741,z),m.p(u,1.741,z),c,-k)
   m.face(m.p(u,1.741,z),m.p(v,1.741,z),m.p(x+.074,1.674,z),m.p(x-.074,1.674,z),c,-k)
  }
 }
 for(const i of sides){
  m.box(0,.822,i*.474,.88,.094,.084,plank)
  m.box(.77*i,.822,.04,.624,.216,.79,chestnut)
  for(let j=0;j<7;j++){
   const x=.766*i+.197*sin(4*j),z=.04+.267*cos(4*j)
   m.lump(x,1.099+.038*r(),z,.121,.098,.128,i>0?leaf:j%2?wheat:bloom,r,5)
  }
 }
 if(b.id%2===0)lantern(m,1.095,1.53,.929)
}
function well(m){
 m.beam([-.99,1.916,0],[1.14,1.916,0],.133,chestnut,8)
 m.beam([-.349,1.916,0],[.26,1.916,0],.188,flax,9)
 m.beam([1.019,1.916,0],[1.019,1.541,.15],.059,black)
 m.beam([1.019,1.541,.15],[1.24,1.541,.15],.067,oak)
 m.beam([.139,1.959,.12],[.139,1.477,.12],.022,flax)
 m.tube(.139,1.101,.12,.171,.249,.23,8,plank)
 m.tube(.139,1.289,.12,.224,.059,.239,8,black)
 for(const j of sides){
  m.beam([.139,1.487,.12],[.139+.198*j,1.32,.12],.022,dark)
  m.beam([.83*j,2.04,0],[.42*j,2.471,0],.062,oak)
  m.box(0,2.427,.914*j,2.591,.12,.098,dark)
 }
}
export function adorn(m,g,b){
 const y=ground(g,b.x,b.z)
 m.at(b.x,y,b.z,b.a)
 m.mat=0
 switch(b.kind){
  case 'house':house(m,b,y);break
  case 'mill':windmill(m,b,y);break
  case 'keep':fortress(m,b,y);break
  case 'stall':market(m,b);break
  case 'well':well(m);break
 }
 m.mat=0
 m.at(b.x,y,b.z,b.a)
}
