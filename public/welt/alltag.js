import {ground,sin,cos,max,smooth} from '../tal/world.js'
import {rgb,tint,cream,iron,oak,dark,gilt,black,red} from '../tal/mesh.js'
import {chimney} from '../tal/baukunst.js'
import {lookup} from '../tal/sim.js'

const feathers=[0xf1dfc2,0xa75a32,0x423730,0xc28341,0xeccf9d].map(rgb)
const rust=rgb(0xb73824),blue=rgb(0x356779),leaf=rgb(0x95ad4a),apron=rgb(0xceb68d)
function hen(m,x,y,z,t,i){
 const n=t*.46+i*3.1,pause=sin(n*2.9)
 const a=n+.72*pause*.4
 const step=sin(t*12+i)*.11*(.62+pause*.32),peck=max(0,cos(t*3.7+i))**4
 const body=feathers[i%5],tail=i===1||i===2?black:tint(body,.66)
 m.at(x,y,z,-a)
 for(const s of [-1,1])m.beam([.068*s,.203,0],[.082*s,.014,s*step],.029,gilt)
 const h=.14+Math.abs(step)*.31,neck=.38-.29*peck
 m.tube(0,h,0,.117,.137,.198,6,body)
 m.tube(0,h+.137,0,.198,.117,.086,6,body,0,-.038)
 m.tube(0,h+.113,.1,.111,neck-.107,.072,6,body,0,.103+peck*.13)
 m.tube(0,h+neck-.066,.205+peck*.13,.09,.133,.071,6,body)
 m.tube(0,h+neck+.055,.205+peck*.13,.047,.067,.012,5,rust)
 m.beam([0,h+neck,.25+peck*.13],[0,h+neck-.03,.36+peck*.13],.041,gilt)
 for(const s of [-1,1])m.beam([0,h+.129,-.099],[.069*s,h+.34,-.31],.076,tail)
}
// The stall keepers stay behind the tables. They are part of the market
// model, never inserted into the selectable population.
function vendor(m,g,b,t){
 const a=b.a||0,x=b.x-.86*sin(a),z=b.z-.86*cos(a),y=ground(g,x,z)
 t+=b.id*4.48
 const q=.12*sin(t*.71),lean=.094+.071*sin(t*1.83)
 m.at(x,y,z,a)
 const cloth=b.id%2?blue:rust,face=rgb(0xcc8d62)
 for(const i of [-1,1])m.beam([i*.125,.67,0],[i*.168,.068,0],.122,dark)
 m.tube(0,.29,0,.285,.568,.217,7,cloth)
 m.tube(0,.85,0,.214,.44,.293,7,cloth,q,lean)
 m.box(0,.61,.189,.313,.473,.064,apron,.374,q,lean)
 m.tube(q,1.235,lean,.091,.296,.166,7,face)
 m.tube(q,1.482,lean-.032,.171,.16,.188,7,b.id%2?cream:dark)
 m.tube(q,1.637,lean-.032,.192,.134,.072,7,b.id%2?cream:cloth)
 for(const i of [-1,1]){
  const hand=[.347*i+q+.17*sin(t*1.85+i),1.019+.21*max(0,sin(t*1.91+i)),.538+lean]
  const elbow=[i*.363+q,.987+.128*cos(t*1.67+i),lean+.164]
  m.beam([q+i*.184,1.216,lean],elbow,.103,cloth)
  m.beam(elbow,hand,.079,cream)
  m.tube(hand[0],hand[1]-.061,hand[2],.067,.14,.08,5,face)
  if(i===1)m.tube(hand[0],hand[1]+.027,hand[2]+.051,.095,.123,.064,6,b.id%2?leaf:gilt)
 }
}
// Small puffs of chaff, wood chips and stone follow the two beats of a
// gathering cycle. Nothing here changes the economic clock.
function chaff(m,g,u){
 if(u.kind!=='worker'||u.task||!u.job||u.load||u.path.length||!(u.timer<0))return
 const elapsed=(-u.timer%.86)-.51
 if(elapsed<0||elapsed>.34)return
 const kind=lookup(g,u.job)?.kind,c=kind==='wood'?oak:kind==='field'?gilt:iron
 m.at(u.x,ground(g,u.x,u.z),u.z,u.angle)
 for(let j=0;j<6;j++){
  const p=j*2.4+u.id,dy=elapsed*(2.5+sin(p)-6*elapsed)
  const x=.08+cos(p)*elapsed*1.6,z=1.09+sin(p)*elapsed,y=(kind==='wood'?1.06:.45)+dy
  const w=(.34-elapsed)*.128
  m.tri(m.p(x-w,y,z),m.p(x+w,y+w,z),m.p(x+w*cos(p),y+2*w,z+w),tint(c,1.21))
 }
}
// Extra pass of soft shadow and chimney sprites. UVs occupy the two spare
// colour components so the data retains the standard seven-float stride.
export function bustle(m,g,cam,hidden){
 const effects=[],t=g.time
 function quad(x,y,z,r,opacity,smoke=0){
  const u=cam.cx??1,v=cam.cz||0
  for(const [a,b] of corners){
   const X=x+r*(smoke?a*u+b*cam.ux:a*.87+b*.52)
   const Z=z+r*(smoke?a*v+b*cam.uz:-a*.52+b*.87)
   const Y=smoke?y+b*cam.l*r:ground(g,X,Z)+.029
   effects.push(4892+X*2.6,Y*2.6,3392+Z*2.6,a,b,opacity,smoke)
  }
 }
 for(const u of g.folk.concat(g.raid?.foes||[])){
  if(u.hp===0)continue
  const scale=['catapult','treb','rider'].includes(u.kind)?1.84:1
  quad(u.x+.51*scale,0,u.z-.3*scale,1.26*scale,.52)
  quad(u.x,0,u.z,.56*scale,.61)
  if(cam.d<110)chaff(m,g,u)
 }
 const keep=g.buildings[0]
 for(let i=0;i<5;i++){
  const n=t*.46+i*3.1,a=n+.72*sin(n*2.9)*.4
  const x=keep.x+10+(i<3?-6.65:-15.05)+1.15*cos(a),z=keep.z+9+(i<3?2.45:3.71)+1.01*sin(a)
  if(g.buildings.some(b=>b.id>10&&Math.hypot(x-b.x,z-b.z)<2.7))continue
  hen(m,x,ground(g,x,z),z,t,i)
  quad(x+.107,0,z-.06,.5,.5)
 }
 for(const b of g.buildings){
  if(b.hp===0||hidden?.has(b.id))continue
  if(b.kind==='stall')vendor(m,g,b,t)
  const flue=chimney(g,b)
  if(!flue||Math.hypot(cam.x-4892-flue.x*2.6,cam.z-3392-flue.z*2.6)>cam.d*1.53+40)continue
  const tick=t*(b.kind==='forge'?3.9:2.86)+b.id*1.575
  for(let i=0;i<14;i++){
   const k=Math.floor(tick)-i,f=(tick-k)/14,seed=k*1.61
   const x=flue.x+f*f*2.62+f*.42*sin(seed+f*6)
   const z=flue.z-f*.68+.21*sin(seed+f*9)*f
   const y=flue.y+f*4.55
   const alpha=(1-f)*(.39+.059*sin(seed))*smooth(14*f)
   quad(x,y,z,.266+f*1.31,alpha,1)
  }
 }
 return new Float32Array(effects)
}
const corners=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]
