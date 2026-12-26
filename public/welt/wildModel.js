import {rgb,tint,cream,oak,dark,black,blue,red,iron,stone,gilt,slate} from '../tal/mesh.js'
import {ground} from '../tal/world.js'
import {bridgeHit} from './bruecken.js'
import {X,Z,U} from './realm.js'
const {cos,sin,abs,min,max,hypot,PI}=Math
const TAU=2*PI,sides=[-1,1]
const hemp=rgb(0xd0a76e),plank=rgb(0xa3673b),canvas=rgb(0xf9ecc7),sea=rgb(0x2d6872),foam=rgb(0xc5ede1),scales=rgb(0x89b3ba),skin=rgb(0xcb8d5a)
const fur={deer:rgb(0xb2652e),boar:rgb(0x604231),lion:rgb(0xc78d47)}
const mane=rgb(0x3e3027),hoof=rgb(0x382a23)

// Loft through elliptical cross sections along the spine. Narrow shoulders,
// haunches, withers and snouts all have their own profile.
function shape(m,rows,color,n=8){
 let prev
 for(const [z,y,w,h] of rows){
  const ring=[]
  for(let i=0;i<n;i++){
   const a=TAU*(i+.5)/n
   ring.push(m.p(sin(a)*w,y+cos(a)*h,z))
  }
  if(prev)for(let i=0;i<n;i++){
   const j=(i+1)%n
   m.face(prev[i],ring[i],ring[j],prev[j],color)
  }
  prev=ring
 }
}

function animal(m,g,o,t,detail){
 const {x,z,kind,angle}=o
 const deer=kind==='deer',lion=kind==='lion',boar=kind==='boar'
 const coat=fur[kind],bone=lion?cream:hemp
 const phase=t*5+o.id,walk=o.moving?1:0
 const feed=!walk&&o.hp===o.maxHp?max(0,sin(t*.83+o.id))**2:0
 const y=ground(g,x,z)
 m.at(x,y,z,angle)
 const back=(deer?.94:lion?.76:.59)+.025*walk*sin(phase*2)+.012*sin(t*3+o.id)
 const girth=deer?.31:lion?.34:.41,length=lion?.91:deer?.73:.79
 // The foot samples nearby relief. Fore and rear knees fold in opposite
 // directions; diagonal pairs move together at a trot.
 for(const side of sides)for(const fore of sides){
  const f=side*fore,step=sin(phase)*f*walk
  const dx=side*girth*.61,dz=fore*length*.72
  const h=ground(g,x+dx*m.c+dz*m.s,z+dz*m.c-dx*m.s)-y
  const foot=[dx,.076+min(.26,max(-.25,h))+.114*max(0,cos(phase)*f)*walk,dz+.235*step]
  const joint=[dx,back*.45+foot[1]*.45,dz+.14*step-fore*.116]
  const thigh=[dx*.91,back,dz*.91]
  const width=deer?.067:lion?.097:.103
  m.beam(thigh,joint,width*1.52,coat,5)
  m.beam(joint,foot,width,lion?coat:tint(coat,.64))
  m.box(dx,foot[1]-.06,foot[2]+.03,width*2,.115,width*2.7,lion?hemp:hoof,width*1.4)
 }
 const depth=boar?.48:.35
 shape(m,[[-length,back,0,0],[-length*.75,back+.02,girth,depth],[-.1,back,girth*.97,depth*.94],[length*.57,back+.04,girth,depth*1.14],[length,back+.03,girth*.54,depth*.68],[length+.08,back,0,0]],coat)
 const hy=back+(deer?.65:lion?.27:.064)-(deer?.94:lion?.48:.31)*feed
 const hz=length+(deer?.155:lion?.19:.115)+feed*.25
 const snout=deer?.49:lion?.38:.63
 const ny=hy-(deer?.15:lion?.099:.18)-feed*.12
 if(deer){
  m.beam([0,back,.45],[0,hy,hz],.196,coat,7)
  m.beam([0,back,.61],[0,hy-.1,hz+.09],.103,hemp,6)
  m.beam([0,back+.09,-.59],[.04*sin(t*3),back+.28,-.85],.093,cream)
 }else if(lion){
  m.beam([0,back,.62],[0,hy,hz],.267,coat,7)
  const tip=.25*sin(2*t+o.id)
  let a=[0,back+.13,-.61]
  for(let i=1;i<=6;i++){
   const f=i/6
   const b=[tip*f,.18+(back-.05)*(1-f)**2+.22*f**7,-.66-1.42*f]
   m.beam(a,b,i===6?.074:.063,i===6?dark:coat,5);a=b
  }
 }else{
  m.box(0,back+.33,.155,.31,.197,.846,mane,.036)
  m.beam([0,back+.15,-.66],[.068*sin(t*3),back-.12,-.9],.036,black)
 }
 shape(m,[[hz-.26,hy,0,0],[hz-.074,hy,deer?.216:.31,deer?.198:.287],[hz+.128,hy,.22,.216],[hz+snout,ny,.108,.103],[hz+snout+.02,ny,0,0]],coat)
 m.box(0,ny-.06,hz+snout,deer?.148:.21,.135,.091,boar?rgb(0xb87562):black,.15)
 for(const s of sides){
  const x=s*(deer?.102:.164)
  m.tube(x,hy+.104,hz-.062,.105,lion?.168:.223,.024,5,lion?dark:coat,s*.084,-.047)
  if(boar)m.beam([s*.102,ny-.049,hz+.39],[s*.222,ny+.104,hz+.52],.044,canvas)
  if(deer&&!(o.id%2)){
   const fork=[s*.19,hy+.46,hz-.098]
   m.beam([s*.084,hy+.13,hz],fork,.039,plank)
   m.beam(fork,[s*.25,hy+.64,hz-.19],.028,bone)
   m.beam(fork,[s*.24,hy+.588,hz+.046],.025,bone)
  }
  if(!detail)continue
  m.box(s*(deer?.194:.225),hy+.01,hz+.105,.056,.059,.071,black)
  if(lion){
   m.box(s*.068,ny-.12,hz+snout-.09,.128,.116,.14,cream)
   m.beam([s*.171,hy-.014,hz+.156],[s*.167,hy-.078,hz+.213],.024,dark)
  }
  if(deer)for(let i=0;i<5;i++){
   const h=.058+(i%2)*.08
   m.box(s*(girth-.037),back+h,-.5+i*.145,.047,.046,.054,cream)
  }
 }
}

function barrel(m,x,y,z){
 m.tube(x,y,z,.253,.401,.309,9,plank)
 m.tube(x,y+.4,z,.309,.345,.258,9,plank)
 for(const h of [.12,.59])m.tube(x,y+h,z,.289,.055,.293,9,iron)
}

export function harborModel(m,g,b){
 const {x,z,a}=b,y=ground(g,x,z)
 m.at(x,y,z,a)
 const water=m.p(0,0,5),level=ground(g,water[0],water[2])-y+.47
 const deck=d=>.31+(level-.31)*min(1,max(0,(d-1)/2.8))
 m.mat=4
 // Broad planked head, two pairs of mooring piles and sagging rope.
 for(let i=0;i<17;i++){
  const d=.65+i*.263,h=deck(d)
  m.box(0,h-.156,d,2.1+(i>11?1.19:0),.16,.253,tint(plank,.96+.085*sin(i*7)))
 }
 for(const s of sides){
  for(const d of [1.29,3.47,4.76]){
   const h=deck(d),x=s*(d>4?1.43:.967)
   m.tube(x,h-2.7,d,.133,3.39,.118,8,dark)
   m.tube(x,h+.5,d,.15,.117,.148,7,hemp)
   m.tube(x,h+.68,d,.121,.043,.115,7,plank)
  }
  let rope
  for(let j=0;j<=5;j++){
   const u=j/5,d=1.29+u*2.18
   const p=[s*.969,deck(d)+.548-.161*sin(u*PI),d]
   if(rope)m.beam(rope,p,.026,hemp)
   rope=p
  }
 }
 m.mat=1;m.box(0,-1.7,-.47,3.72,2,2.99,stone)
 m.mat=3;m.box(0,.3,-.48,3.49,2.29,2.75,cream)
 m.box(0,2.58,-.48,3.49,1.36,2.75,cream,0)
 m.mat=4
 for(const s of sides){
  for(const d of [-1.826,-.477,.884])m.box(s*1.741,.15,d,.122,2.47,.15,dark)
  for(const d of [-1.867,.921]){
   m.beam([0,2.53,d],[s*1.7,3.97-1.31,d],.084,dark)
   m.box(s*.738,.27,d,.14,2.3,.141,dark)
   m.beam([s*.68,2.54,d],[s*1.709,.386,d],.061,oak)
   m.box(0,2.526,d,3.48,.142,.133,dark)
  }
  m.box(s*1.768,1.12,-.99,.052,.934,.619,black)
  m.box(s*1.806,1.12,-.99,.057,.936,.064,oak)
  m.box(s*1.816,1.56,-.99,.064,.076,.754,oak)
  m.mat=5
  m.face(m.p(s*2.04,2.54,-2.16),m.p(s*2.04,2.54,1.19),m.p(0,4.064,1.19),m.p(0,4.064,-2.16),slate,-s)
  m.mat=4
  m.box(s*2.023,2.423,-.485,.125,.158,3.49,dark)
  for(const d of [-2.167,1.197])m.beam([s*2.057,2.48,d],[0,4.043,d],.077,oak)
 }
 m.box(0,3.985,-.476,.181,.18,3.55,dark)
 m.box(0,.28,.916,1.31,1.98,.067,black)
 m.box(0,2.286,.982,1.524,.18,.174,dark)
 m.box(0,2.71,.931,.502,.521,.063,black)
 for(const s of sides)m.box(s*.459,.298,1.012,.358,1.904,.065,plank)
 m.mat=0
 barrel(m,1.289,.307,.691);barrel(m,1.126,level,4.206)
 m.tube(-1.437,level,4.747,.051,2.397,.047,6,oak)
 m.tri(m.p(-1.43,level+2.35,4.747),m.p(-.387,level+2.16,4.86),m.p(-1.43,level+1.93,4.747),blue)
 m.tube(-1.437,level+2.38,4.747,.112,.228,.027,6,gilt)
}

function ripples(m,t,r,spread,col){
 for(let j=0;j<2;j++){
  const f=(t*.78+j*.5)%1
  const p=(a,w)=>m.p(sin(a)*(r+f*spread+w),.008,cos(a)*(r+f*spread+w)*.72)
  for(let i=0;i<18;i++)if(i%3!==1){
   const a=i*TAU/18+t*.29,b=a+.338,w=.055*(1-f)
   m.tri(p(a,0),p(a,w),p(b,w),col)
   m.tri(p(a,0),p(b,w),p(b,0),col)
  }
 }
}

function shoal(m,g,site,t,detail,boats){
 const {x,z}=site,water=ground(g,x,z)
 m.at(x,water,z)
 ripples(m,t,1.22,1.61,foam)
 for(let i=0;i<(detail?7:4);i++){
  const a=i*2.39+t*(.63+i*.016),r=.56+i*.218
  const speed=t*.87+i*.351
  const leap=max(0,sin(speed))**18
  const u=x+sin(a)*r,v=z+cos(a)*r
  if(boats.some(b=>abs(u-b.x)<2.6&&abs(v-b.z)<2.6&&abs((u-b.x)*cos(b.angle)-(v-b.z)*sin(b.angle))<1.09))continue
  m.at(u,water+.034+leap*.34,v,a+PI/2)
  const tail=.128*sin(t*13+i)
  shape(m,[[-.356,0,0,0],[-.12,.071,.091,.137],[.19,.079,.114,.154],[.38,.05,0,0]],i%3?scales:rgb(0xd7b67e),5)
  m.tri(m.p(0,.013,-.27),m.p(tail,.151,-.482),m.p(tail,-.099,-.423),sea)
  if(detail){
   m.tri(m.p(0,.143,.029),m.p(0,.255,-.071),m.p(0,.121,-.207),iron)
   m.box(0,.113,.195,.202,.045,.049,black)
  }
 }
}

// The mast pivots about the thwart before a bridge. Transform only the
// rigging, leaving the crew, hull, animation clock and waterline untouched.
function lowerMast(m,first,y,fold){
 if(!fold)return
 const tilt=fold*1.43,c=cos(tilt),s=sin(tilt)
 for(let j=first;j<m.n;j+=7){
  const h=m.data[j+1]-y
  const z=(m.data[j]-m.x)*m.s+(m.data[j+2]-m.z)*m.c
  const offset=z*(c-1)-h*s
  m.data[j]+=m.s*offset;m.data[j+2]+=m.c*offset
  m.data[j+1]=y+h*c+z*s
 }
}
function squareSail(m,o,t,height,cloth,sailing,detail,fold){
 const first=m.n
 const drop=sailing?height*.51*(1-fold)+.58*fold:.58,wide=height*.347
 m.beam([0,.52,0],[0,height+.34,0],.082,oak,7)
 if(!fold)for(const side of sides){
  m.beam([0,height,0],[.74*side,.86,-1.47],.021,hemp)
  m.beam([0,height,0],[0,.87,side*2.85],.021,hemp)
 }
 const sail=(u,v)=>{
  const belly=sin(v*PI)*(.34+.037*sin(t*3.1+u*5))*(sailing?1:.4)
  return [wide*(2*u-1)*(1-.14*v),height-v*drop-.13*sin(u*PI),.063+belly-.28*u]
 }
 const n=detail?5:3
 for(let i=0;i<7;i++){
  const color=i===0||i===6||i===3?cloth:canvas
  for(let j=0;j<n;j++){
   const a=j/n,b=(j+1)/n,u=i/7,v=(i+1)/7
   m.face(m.p(...sail(u,a)),m.p(...sail(u,b)),m.p(...sail(v,b)),m.p(...sail(v,a)),color)
  }
 }
 m.beam(sail(-.04,0),sail(1.04,0),.052,dark)
 if(!fold)for(const side of [0,1])m.beam(sail(side,1),[side?1:-1,.93,2.1],.018,hemp)
 const sway=.12*sin(t*4+o.id)
 m.tri(m.p(0,height+.38,0),m.p(-1.06,height+.13,-.31+sway),m.p(0,height-.014,0),gilt)
 lowerMast(m,first,m.y+.59,fold)
}

function cog(m,g,o,t,detail,fold){
 const ferry=o.role==='transport',sailing=o.path.length>0,cloth=o.enemy?red:blue
 const y=ground(g,o.x,o.z)+.037*sin(t*2.5+o.id)
 m.at(o.x,y,o.z,o.angle)
 const draft=ferry?.69:.96
 const hull=[[-3.48,.13,1.3],[-2.81,.85,1.12],[-1.85,1.14,draft+.12],[0,1.22,draft],[1.84,1.13,draft+.09],[2.67,.88,1.02],[3.57,.026,1.52]]
 m.mat=4
 for(let i=1;i<hull.length;i++){
  const [a,r,h]=hull[i-1],[b,s,k]=hull[i]
  for(const side of sides){
   const p=(z,w,y,f)=>m.p(side*w*(.64+.36*f),-.33+(y+.33)*f,z)
   const colors=detail?[dark,oak,plank,oak,ferry?cloth:sea]:[oak,ferry?cloth:sea]
   for(let j=0;j<colors.length;j++){
    const f=j/colors.length,l=(j+1)/colors.length
    m.face(p(a,r,h,f),p(a,r,h,l),p(b,s,k,l),p(b,s,k,f),colors[j],side)
   }
   m.beam([side*r,h,a],[side*s,k,b],.067,hemp)
  }
  m.face(m.p(-r*.89,.494,a),m.p(-s*.89,.494,b),m.p(s*.89,.494,b),m.p(r*.89,.494,a),plank)
 }
 m.beam([0,1.18,-3.23],[0,-.17,-3.84],.104,oak)
 m.beam([0,.86,3.33],[0,1.89,3.66],.095,plank)
 m.mat=0
 squareSail(m,o,t,ferry?4.65:5.48,ferry?cloth:sea,sailing,detail,fold)
 if(ferry){
  // The number of visible passengers matches the actual manifest.
  const n=o.aboard?.length||0
  for(const s of sides)for(let i=0;i<4;i++){
   const z=-1.87+i*1.23
   if(sailing){
    const stroke=t*4.9+o.id
    const blade=[s*2.43,.144+.17*cos(stroke),z+.75*sin(stroke)]
    m.beam([s*.72,.854,z],blade,.046,oak)
    if(detail)m.beam(blade,[s*2.71,blade[1]-.12,blade[2]+.16*sin(stroke)],.11,plank)
   }
   const x=s*1.18
   m.beam([x,.66,z],[x+.09*s,.66,z],.314,i%2?cloth:canvas,9)
   if(detail)m.beam([x+.09*s,.66,z],[x+.165*s,.66,z],.124,gilt,7)
   if(2*i+Number(s>0)>=n)continue
   const wood=o.aboard[2*i+Number(s>0)].kind==='worker'
   m.tube(.62*s,.51,z,.214,.52,.245,6,wood?hemp:cloth)
   m.tube(.62*s,1.03,z,.161,.242,.152,6,skin)
   m.tube(.62*s,1.24,z,wood?.286:.18,.166,.064,7,wood?hemp:iron)
  }
 }else{
  // High stern castle over the tiller, with bound bales and iron-hooped casks.
  m.box(0,.52,-2.16,1.43,.73,1.34,dark,1.96)
  m.box(0,1.25,-2.16,2.02,.16,1.54,plank)
  for(const s of sides){
   m.box(.96*s,1.41,-2.16,.11,.44,1.54,cloth)
   m.box(.96*s,1.85,-2.16,.15,.07,1.56,hemp)
   for(const z of [-.65,.76]){
    m.tube(.52*s,.51,z,.321,.43,.392,8,plank)
    m.tube(.52*s,.94,z,.392,.37,.316,8,oak)
    if(detail)for(const h of [.66,1.14])m.tube(.52*s,h,z,.375,.047,.375,8,iron)
   }
  }
  m.box(0,.51,1.78,1.36,.74,.94,hemp)
  if(detail)for(const s of sides)m.box(s*.393,.49,1.78,.084,.783,.965,dark)
 }
 const stern=ferry?.57:1.41
 m.tube(0,stern,-2.54,.21,.65,.25,6,cloth)
 m.tube(0,stern+.65,-2.54,.15,.26,.15,6,skin)
 m.tube(0,stern+.91,-2.54,.22,.11,.164,7,cloth)
 if(sailing)for(const s of sides)for(let i=0;i<5;i++){
  const f=(t*1.21+i*.2)%1,d=-1.86-f*2.36,w=.94+f*1.12
  m.tri(m.p(s*w,.041,d),m.p(s*(w+.46),.038,d-.91),m.p(s*(w+.39),.045,d-.53),foam)
 }
}

function barque(m,g,o,t,detail,fold){
 const sailing=o.path.length>0,net=o.net>0
 const cloth=o.enemy?red:blue
 const y=ground(g,o.x,o.z)+.037*sin(t*2.5+o.id)
 m.at(o.x,y,o.z,o.angle)
 const hull=[[-2.23,.12,.691],[-1.53,.624,.556],[-.62,.814,.489],[.71,.846,.49],[1.493,.592,.558],[2.394,.016,.916]]
 m.mat=4
 for(let i=1;i<hull.length;i++){
  const [a,r,h]=hull[i-1],[b,s,k]=hull[i]
  for(const side of sides){
   const p=(z,w,y,f)=>m.p(w*side*(.66+.34*f),-.291+(y+.291)*f,z)
   for(let j=0;j<4;j++){
    const f=j/4,l=f+.25
    m.face(p(a,r,h,f),p(a,r,h,l),p(b,s,k,l),p(b,s,k,f),j===3?sea:j===2?plank:oak,side)
   }
   m.beam([side*r,h,a],[side*s,k,b],.067,hemp)
  }
  m.face(m.p(-r*.89,.241,a),m.p(-s*.89,.241,b),m.p(s*.89,.241,b),m.p(r*.89,.241,a),oak)
 }
 for(const d of [-1.05,.05,1.03])m.box(0,.381,d,1.475,.097,.241,plank)
 m.beam([0,.78,-1.85],[0,-.17,-2.47],.087,oak)
 const first=m.n
 m.tube(0,.24,.446,.09,3.97,.048,7,oak)
 m.mat=0
 const unfurl=sailing?1-.74*fold:.26
 const sail=(u,v)=>{
  const w=(u-.5)*(1.96+.592*v)
  const belly=sin(v*PI)*unfurl*(.367+.058*sin(t*3+u))
  return [w,3.86-.43*u-v*unfurl*1.98,.467+w*.348+belly]
 }
 m.beam(sail(0,0),sail(1,0),.05,dark)
 for(let i=0;i<7;i++){
  const a=i/7,b=(i+1)/7
  for(let j=0;j<4;j++){
   const h=j/4,k=(j+1)/4
   m.face(m.p(...sail(a,h)),m.p(...sail(a,k)),m.p(...sail(b,k)),m.p(...sail(b,h)),i===1||i===5?cloth:canvas)
  }
 }
 m.tri(m.p(0,4.18,.451),m.p(-.67,4.11,.132+.057*sin(t*4)),m.p(0,3.91,.448),gilt)
 if(!fold)for(const s of sides)m.beam([0,4.071,.446],[s*.49,.583,s*1.671],.019,hemp)
 lowerMast(m,first,y+.46,fold)
 // The skipper looks over the starboard gunwale when the net is down.
 const pull=net?.65+.25*sin(t*4):0
 m.tube(.15+.089*pull,.438,-1.092,.236,.717,.289,7,cloth,pull*.27,.039)
 m.tube(.15+.349*pull,1.136,-1.053,.145,.288,.179,7,skin)
 m.tube(.15+.349*pull,1.376,-1.053,.265,.123,.179,7,hemp)
 m.tube(.15+.349*pull,1.456,-1.053,.169,.112,.111,7,hemp)
 for(const s of sides){
  const hand=[.176+pull*.585+s*.106,.724+pull*.124,-.72+s*.109]
  m.beam([.146+.289*pull+s*.192,1.04,-1.02],hand,.09,cloth)
  if(detail){
   m.box(.15+.349*pull+s*.065,1.284,-.904,.034,.036,.031,black)
   m.box(hand[0],hand[1]-.06,hand[2],.151,.14,.133,skin)
   m.beam([.167+s*.133,.56,-1.02],[.157+s*.176,.324,-.611],.094,dark)
  }
 }
 if(net){
  for(let i=-3;i<=3;i++){
   const z=-.43+i*.321
   m.beam([.726,.787,-.748],[1.91,.022,z],.019,hemp,3)
   m.tube(1.91,-.017,z,.07,.124,.063,5,hemp)
   if(i<3)m.beam([1.91,.022,z],[1.91,.022,z+.321],.024,hemp,3)
  }
 }
 if(o.cargo){
  m.box(0,.259,1.06,1.009,.374,.678,plank)
  for(let i=0;i<4;i++)m.tube(-.284+i*.19,.563,1.119,.09,.16,.067,5,scales,0,-.245)
 }
 if(sailing)for(const s of sides)for(let i=0;i<4;i++){
  const f=(i*.25+t*1.04)%1,w=.53+f*.79,d=-1.42-1.85*f
  m.tri(m.p(s*w,.009,d),m.p(s*(w+.335),.013,d-.723),m.p(s*(w+.29),.014,d-.517),foam)
 }
 if(detail&&!fold)m.beam([0,4.09,.446],[0,.748,-1.957],.02,hemp)
}

export function wildModels(m,g,cam){
 const x=(cam.x-X)/U,z=(cam.z-Z)/U,reach=min(293,cam.d*.94+36)
 const visible=o=>abs(x-o.x)<reach&&abs(z-o.z)<reach&&hypot(x-o.x,z-o.z)<reach
 m.mat=0
 const boats=(g.boats||[]).concat(g.rival?.boats||[]).filter(o=>o.hp!==0&&visible(o))
 for(const o of g.wild||[])if(!o.dead&&visible(o))animal(m,g,o,g.time,cam.d<122)
 for(const o of g.fish||[])if(visible(o))shoal(m,g,o,g.time,cam.d<170,boats)
 if(boats.length){
  const spans=g.buildings.concat(g.rival?.buildings||[]).filter(o=>o.kind==='bridge'&&o.hp!==0)
  for(const o of boats){
   let fold=0
   for(const b of spans)if(bridgeHit(b,o,16)){
    const gap=b.a?abs(b.x-o.x):abs(b.z-o.z)
    fold=max(fold,min(1,(16-gap)/8))
   }
   const draw=o.role?cog:barque
   draw(m,g,o,g.time,cam.d<153,fold)
  }
 }
 for(const u of g.folk.concat(g.rival?.folk||[]))if(u.hunt&&visible(u)){
  const prey=g.wild.find(o=>o.id===u.hunt)
  if(!prey||prey.dead)continue
  const reach=(!u.path.length?max(0,sin((prey.next-g.time)*PI/1.2))||0:0)
  m.at(u.x,ground(g,u.x,u.z),u.z,u.angle)
  m.beam([.318,.766,-.544],[.318,.901,1.74+1.16*reach],.037,oak)
  m.beam([.318,.901,1.74+1.16*reach],[.318,.91,2.077+1.16*reach],.076,iron)
 }
}
