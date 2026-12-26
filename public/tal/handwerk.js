// The rig is driven by distance travelled and by the actual gather timer.
// Coordinates are metres, with positive Z in the direction of the work.
import {walkH,sin,cos,PI,max,min,sqrt,smooth,clamp} from './world.js'
import {rgb,tint,mix,oak,dark,black,iron,stone,cream} from './mesh.js'
import {lookup} from './sim.js'

const dyes=[0x476d7e,0x993b2b,0x507360,0xb2752d,0x434e72,0x905042,0x456776,0x92612f].map(rgb)
const skin=[0xc58356,0xe5a46f,0xb87349,0xe3aa7a,0xd39865].map(rgb)
const hair=[0x66371c,0x412d22,0x9c5e28,0x513624,0x56372b,0x7d4824].map(rgb)
const straw=rgb(0xe4b859),wheat=rgb(0xe9b84c),linen=rgb(0xf4e4bc),hide=rgb(0x754028)
const buckle=rgb(0xc39545),slate=rgb(0x808689),edge=rgb(0xc0c7ca),boot=rgb(0x432d24)
const sides=[-1,1]
const unit=a=>a-Math.floor(a)
const panel=(m,x,y,z,w,h,col,top=w,dz=0)=>m.face(
 m.p(x-w/2,y,z),m.p(x+w/2,y,z),m.p(x+top/2,y+h,z+dz),m.p(x-top/2,y+h,z+dz),col)

// A two-segment arm. Project the elbow's natural resting direction onto
// the plane normal to the reach, so both hands follow the same rigid haft.
function sleeve(m,k,a,b,cloth,face,detail){
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=x*x+y*y+z*z
 const q=(k*.64*x-.76*y-.46*z)/max(.001,d)
 const X=k*.64-q*x,Y=-.76-q*y,Z=-.46-q*z
 const r=sqrt(max(.002,.105-.25*d)/max(.01,X*X+Y*Y+Z*Z))
 const joint=[a[0]+x*.5+X*r,a[1]+y*.5+Y*r,a[2]+z*.5+Z*r]
 m.beam(a,joint,.115,cloth,detail?5:4)
 m.beam(joint,b,.077,face)
 if(detail)m.beam(mix(a,joint,.79),mix(joint,b,.25),.11,linen,5)
 m.box(b[0],b[1]-.063,b[2],.129,.137,.142,face,.136)
}

function faceAndHat(m,id,face,cloth,detail){
 const locks=hair[id%hair.length],style=id%4
 m.tube(0,-.139,0,.125,.253,.179,detail?8:5,face)
 if(detail)m.tube(0,.026,-.036,.176,.118,.15,8,locks)
 if(detail){
  m.box(0,-.055,-.118,.241,.15,.076,locks)
  const nose=tint(face,1.05)
  m.box(0,-.057,.154,.059,.067,.055,nose,.038,0,-.019)
  for(const k of sides){
   panel(m,k*.064,-.004,.157,.041,.026,black)
   m.box(k*.15,-.065,.016,.047,.08,.063,face)
  }
  if(id%3===0||style===2){
   panel(m,0,-.187,.125,.091,.119,locks,.253,.023)
   for(const k of sides)panel(m,k*.042,-.079,.163,.099,.039,locks,.08,.008)
  }else panel(m,0,-.097,.142,.065,.01,hide)
 }
 if(style===0||style===3){
  // Wide woven brim, a pinched crown and a wool band.
  m.tube(0,.053,0,.291,.05,.193,detail?10:7,straw)
  m.tube(0,.10,0,.192,.148,.115,8,straw,.017,-.024)
  if(detail)m.tube(0,.096,0,.201,.054,.173,8,cloth,.006,-.007)
 }else if(style===1){
  m.tube(0,.01,-.018,.181,.116,.201,7,linen,0,-.039)
  m.tube(0,.125,-.057,.201,.103,.073,7,linen,0,-.024)
  m.box(.009,-.15,-.187,.099,.236,.065,linen,.14,-.041,-.044)
 }else{
  m.tube(0,.045,-.012,.191,.076,.218,8,tint(cloth,.72))
  m.tube(0,.12,-.012,.217,.092,.117,8,cloth,.064,-.046)
 }
}

function cargo(m,kind,y,z,detail){
 if(kind==='wood'){
  // Keep the pale end-grain visible from both sides of the bundle.
  for(const [dy,dz] of [[0,-.104],[0,.104],[.16,0]]){
   m.beam([-.445,y+dy,z+dz],[.445,y+dy,z+dz],.134,oak)
   for(const k of sides){
    const p=(a,b)=>m.p(.446*k,y+dy+a,z+dz+b),w=.094
    m.face(p(-w,-w),p(-w,w),p(w,w),p(w,-w),straw,-k)
   }
  }
  if(detail)for(const k of sides){
   const q=(a,b)=>[k*.253,y+a,z+b]
   m.beam(q(-.063,k*.216),q(.261,k*.066),.025,dark,3)
   m.beam(q(-.063,-k*.216),q(.261,-k*.066),.025,dark,3)
  }
 }else{
  const food=kind==='food',n=detail?7:5
  m.tube(0,y-.123,z,.218,.221,.329,n,hide)
  if(detail)m.tube(0,y+.082,z,.344,.039,.34,n,buckle)
  for(let i=0;i<(detail?6:3);i++){
   const a=i*2.39,x=.187*sin(a),dz=.181*cos(a)
   if(food){
    const h=.25+(i%3)*.07
    const base=m.p(x,y+.088,z+dz),top=m.p(x*1.62,y+.125+h,z+dz*1.62)
    for(const dir of [a,a+PI/2]){
     const p=k=>m.p(1.37*x+k*.072*cos(dir),y+h,z+dz*1.37+k*.072*sin(dir))
     m.face(base,p(1),top,p(-1),i%2?straw:wheat)
    }
   }else m.tube(x,y+.101,z+dz,.147,.147-.023*(i%3),0,5,i%2?slate:stone,-.033,.026)
  }
 }
}

// Instantaneous tool frame. The blade points along the tangent during
// the power stroke. A pick bites the ground, an axe cuts into the trunk.
function tool(m,kind,a,spread,y,z){
 const c=cos(a),s=sin(a)
 const p=(length,offset=0,width=0)=>[spread+width,y+c*length-s*offset,z+s*length+c*offset]
 const length=kind==='hammer'? .415:kind==='wood'? .711:.838
 m.beam(p(-.27),p(length+.04),.048,oak)
 if(kind==='hammer'){
  m.beam(p(length,-.161),p(length,.163),.105,iron)
  m.beam(p(length,.113),p(length,.16),.116,edge)
 }else if(kind==='wood'){
  m.beam(p(length,-.087),p(length,.079),.094,iron)
  for(const k of sides){
   const q=(d,l,x)=>m.p(...p(length+l,d,k*x))
   m.face(q(.04,-.058,.061),q(.04,.081,.061),q(.239,.124,.012),q(.24,-.151,.012),iron,k)
   m.face(q(.2,-.139,.027),q(.2,.117,.027),q(.243,.124,.013),q(.243,-.153,.013),edge,k)
  }
 }else if(kind==='stone'){
  m.beam(p(length,-.162),p(length,.169),.073,iron)
  for(const k of sides)m.beam(p(length,k*.147),p(length-.083,k*.309),.048,edge)
 }else{
  m.beam(p(length,0,-.179),p(length,0,.179),.043,iron)
  const q=(d,x)=>m.p(...p(length-d*.34,d,x))
  m.face(q(0,-.151),q(0,.151),q(.17,.185),q(.17,-.185),slate)
  m.face(q(.17,-.185),q(.17,.185),q(.195,.18),q(.195,-.18),edge)
 }
 return p
}

export function craftsman(m,g,u,t,detail=true){
 const id=u.id,cloth=dyes[id%8],face=skin[id%5]
 const walking=u.path.length>0||u.approaching,job=u.task&&g.jobs.find(o=>o.id===u.task)
 const load=!job&&u.load
 const site=!walking&&!job&&!load&&u.job&&lookup(g,u.job)
 const work=walking?null:job?job.kind==='clear'?'wood':
  ['cut','level','raise','field'].includes(job.kind)?'field':'hammer':site?.kind
 const action=!!work,quiet=!(action||walking||load),field=work==='field',axe=work==='wood',build=work==='hammer'
 const time=t+id*1.673,breath=sin(time*2.3)
 const cycle=unit(job?t*(build?1.54:1.13)+id*.381:-(u.timer||0)/.86)
 // Lift slowly, accelerate into the cut, pause at contact and draw back.
 const raise=smooth(cycle/.337),fall=smooth((cycle-.352)/.27),back=smooth((cycle-.715)/.285)
 const punch=action?fall-back:0,lift=action?raise-fall:0
 const bend=action?(field? .27:.115)+(field? .373:build? .139:axe? .238:.407)*punch-.136*lift:load? .088:walking? .129:.021
 const phase=unit((u.walk||0)*.184),stride=walking?cos(phase*2*PI):0
 const bob=walking? .036-.068*stride*stride:0
 const y=.854+bob+.011*breath-.078*punch+(id%3-1)*.025
 const dx=walking?-.031*sin(phase*2*PI):.017*sin(time*1.47)
 const chestZ=.446*sin(bend),shoulder=y+.052+.446*cos(bend)
 const base=walkH(g,u.x,u.z)
 m.at(u.x,base,u.z,u.angle)
 for(const k of sides){
  const step=unit(phase+(k===1?0:.5))
  const swing=walking?max(0,step*2-1):0,up=sin(swing*PI)
  const z=walking? .42*(step<=.5?1-4*step:2*smooth(swing)-1):k*(action? .177:.044)
  const x=k*(action? .164:.126)
  const h=up*.182+(detail?clamp(walkH(g,u.x+x*m.c+z*m.s,u.z+z*m.c-x*m.s)-base,-.16,.16):0)
  const ankle=[x,h+.107,z],knee=[k*.136,y*.508+h*.531,.086+.49*z+up*.145+punch*.095]
  m.beam([dx+k*.113,y,.007],knee,.123,dark)
  m.beam(knee,ankle,.095,boot)
  if(detail&&!load)m.beam(mix(ankle,knee,.38),mix(ankle,knee,.692),.114,hide)
  m.box(x,h+.011,z+.056,.159,.124,.283,boot,.14,0,-.049)
 }
 // Wool overtunic and its narrow hem, linen apron, belt and pouch.
 m.tube(dx,y-.25,-.011,.292,.315,.207,detail?8:5,cloth,0,.019)
 m.tube(dx,y+.045,.006,.219,shoulder-y-.047,.25,detail?8:5,cloth,0,chestZ)
 if(detail){
  m.tube(dx,y-.246,-.011,.299,.045,.287,8,tint(cloth,.73))
  if(id%2)panel(m,dx,y-.274,.29,.315,.362,cream,.228,-.044)
  if(!load)m.box(dx-.202,y-.088,.14,.121,.159,.131,hide,.094)
  panel(m,dx,y+.061,.245,.097,.066,buckle)
 }
 m.tube(dx,y+.044,.014,.235,.088,.235,detail?8:5,dark,0,.029*sin(bend))
 if(detail)m.tube(dx,shoulder-.039,chestZ,.232,.111,.117,8,id%2?linen:tint(cloth,.66),0,.068*sin(bend))
 const headY=shoulder+.203*cos(bend),headZ=chestZ+.187*sin(bend)
 const cargoY=y+.225,cargoZ=.532
 if(load)cargo(m,load,cargoY,cargoZ,detail)
 const tilt=field?1.617+fall*.611-back*.611-lift*.45:1.067+(axe? .442:build? .553:1.081)*punch-(build? .948:1.151)*lift
 const handY=y+.327+lift*.419-punch*(field? .319:build? .113:.148)
 const handZ=.488+chestZ*.86-.091*lift-(field? .213*punch:0)
 const shaft=action&&tool(m,work,tilt,build? .233:.069+.065*sin(cycle*PI*2),handY,handZ)
 for(const k of sides){
  const a=[dx+k*.215,shoulder-.025,chestZ+k*stride*.046]
  let b
  if(load)b=[k*.284,cargoY-.054,cargoZ-.026]
  else if(action&&(!build||k===1))b=shaft(k*.123)
  else b=[k*.326+dx,y-.049+.082*stride*stride+.017*breath,.117-k*.322*stride+.19*sin(bend)]
  sleeve(m,k,a,b,cloth,face,detail)
 }
 const look=quiet? .52*sin(time*.95)*cos(time*.38):.067*sin(time*2.29)
 const angle=u.angle+look
 m.at(u.x+dx*m.c+headZ*m.s,base+headY,u.z+headZ*m.c-dx*m.s,angle)
 const start=m.n
 faceAndHat(m,id,face,cloth,detail)
 if(detail){
  // Nodding around the neck also tips the brim and attached coif.
  const pitch=action? .165+.36*punch:load? .105:.041*breath
  const c=cos(pitch),s=sin(pitch),v=m.data
  for(let i=start;i<m.n;i+=7){
   const z=(v[i]-m.x)*m.s+(v[i+2]-m.z)*m.c,h=v[i+1]-m.y
   const dz=z*(c-1)+h*s
   v[i]+=dz*m.s;v[i+1]+=h*(c-1)-z*s;v[i+2]+=dz*m.c
  }
 }
}
