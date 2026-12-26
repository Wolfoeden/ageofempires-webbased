// Small, non-interactive details. All geometry is baked with the buildings.
// Use the building's local axes so these stay attached to their own yard.
import {ground,radius,rng} from './world.js'
import {rgb,tint,cream,oak,dark,blue} from './mesh.js'

const {sin,cos,PI,abs,hypot}=Math
const [wood,pale,cut,bark,hoop,straw,twine,linen,brick,leaf,sage,earth]=
 [0x96643a,0xb78953,0xe3b678,0x56372a,0x393133,0xd4a048,0x79492b,
  0xe9dab9,0xa44b31,0x4c6734,0x93aa65,0x60432d].map(rgb)
const pair=[-1,1]

function barrel(m,x,z,s=1,y=0,open=false){
 const ring=(h,r,t,d,c)=>m.tube(x,y+h*s,z,r*s,d*s,t*s,9,c)
 ring(-.04,.34,.407,.54,wood)
 ring(.498,.407,.34,.49,tint(wood,1.08))
 for(const h of [.075,.46,.88]){
  const r=h===.46?.425:.37
  ring(h,r,r,.06,hoop)
 }
 ring(.987,.338,.338,.021,open?dark:pale)
 if(open)ring(1.007,.29,.29,.009,rgb(0x627c79))
}

function flowers(m,r,x,z){
 m.tube(x,-.06,z,.17,.4,.27,7,brick)
 m.tube(x,.31,z,.3,.085,.3,7,rgb(0xca7453))
 m.tube(x,.392,z,.245,.02,.245,7,earth)
 for(let i=0;i<9;i++){
  const a=i*2.39,b=x+.23*sin(a),d=z+.25*cos(a),h=.5+r()*.33
  m.lump(b,h-.087,d,.16,.18,.13,tint(leaf,.9+r()*.4),r,4)
  m.lump(b,h+.075,d,.074,.073,.08,i%4?rgb(0xd35233):cream,r,4)
 }
}

function bench(m){
 for(const s of pair){
  m.box(s*.61,-.12,0,.13,.54,.39,bark)
  m.box(0,.41,s*.12,1.7,.095,.226,s>0?pale:wood)
 }
 m.box(0,.17,0,1.42,.09,.11,oak)
}

// End-grain on short lengths of split wood, braced against two stakes.
function logs(m,r){
 for(const s of pair)m.box(s*.91,-.15,.28,.086,1,.086,bark)
 for(let j=0;j<4;j++)for(let i=0;i<6-j;i++){
  const x=(i-(5-j)*.5)*.291,y=.081+j*.262,z=.42+r()*.12
  m.beam([x,y,-.44],[x,y,z],.153,tint(bark,.85+r()*.48),6)
  const c=tint(cut,.65+r()*.46)
  for(const s of pair){
   const b=s<0?-.44:z
   let prev=m.p(x,y+.13,b)
   for(let h=1;h<=6;h++){
    const a=PI/3*h,p=m.p(x+.13*sin(a),y+.13*cos(a),b)
    m.tri(prev,p,m.p(x,y,b),c)
    prev=p
   }
  }
 }
}

function produce(m,r,c){
 m.tube(0,-.055,0,.25,.415,.385,9,pale)
 m.tube(0,.29,0,.39,.066,.401,9,oak)
 m.tube(0,.355,0,.357,.03,.35,9,earth)
 for(let i=0;i<13;i++){
  const a=i*2.4,f=.275-i*.019
  m.lump(f*cos(a),.395+.012*i,f*sin(a),.097,.103,.097,tint(c,.83+r()*.4),r,5)
 }
}

// Hoop, spokes and axle, including a dark iron tyre around each rim.
function wheel(m,s){
 const p=(a,r,t)=>m.p(s*(.85+t),.5+sin(a)*r,-.15+cos(a)*r)
 for(let i=0;i<12;i++){
  const a=i*PI/6,b=a+PI/6
  m.face(p(a,.535,-.063),p(a,.535,.063),p(b,.535,.063),p(b,.535,-.063),hoop,-s)
  m.face(p(a,.452,.063),p(a,.535,.063),p(b,.535,.063),p(b,.452,.063),pale,-s)
  m.face(p(a,.452,-.063),p(a,.535,-.063),p(b,.535,-.063),p(b,.452,-.063),oak,s)
  if(i<5){
   const y=.475*sin(i*PI/5),z=.475*cos(i*PI/5)
   m.beam([s*.85,.5+y,-.15+z],[s*.85,.5-y,-.15-z],.042,wood)
  }
 }
 m.beam([s*.78,.5,-.15],[s*.995,.5,-.15],.125,bark,7)
 m.box(s*1,.46,-.15,.05,.083,.086,pale)
}

function handcart(m,r){
 m.box(0,.41,-.15,1.8,.17,.19,dark)
 m.box(0,.57,0,1.37,.11,1.89,oak)
 for(const s of pair){
  wheel(m,s)
  for(const t of pair)m.box(s*.637,.55,t*.79,.09,.81,.086,bark)
  for(let i=0;i<3;i++){
   const h=.68+.22*i
   m.box(s*.7,h,0,.065,.185,1.9,i%2?wood:pale)
   m.box(0,h,s*.9,1.34,.194,.062,tint(wood,.96+i*.09))
  }
  m.beam([s*.54,.47,.49],[s*.46,.018,2.44],.072,wood)
 }
 for(let i=0;i<8;i++){
  const x=i%2?.28:-.28,z=(i%6-2.5)*.28
  m.lump(x,i>=6?1.32:1,z,.35,.47,.38,tint(linen,.71+r()*.25),r,7)
 }
}

function hay(m,r){
 m.tube(0,-.13,0,1.08,1.13,1.02,10,tint(straw,.85))
 m.tube(0,.89,0,1.16,1.49,.12,10,straw)
 m.tube(0,2.18,0,.066,.47,.061,6,bark)
 for(let i=0;i<96;i++){
  const a=i*2.4,s=sin(a),c=cos(a),y=1.48+r()*.84,k=.12+(2.38-y)*.68
  const p=(t,d,h)=>m.p(t*s+c*d,h,t*c-s*d)
  const col=tint(straw,.76+r()*.58)
  m.tri(p(k,.01,y),p(1.13,-.073,1),p(1.16,.076,.69+r()*.35),col,tint(col,.78),col)
 }
 for(let i=0;i<3;i++){
  const x=1.12+i*.39,z=.25+(i%2)*.49
  m.tube(x,-.076,z,.34,.71,.12,7,straw)
  m.tube(x,.63,z,.119,.44,.225,7,tint(straw,1.25))
  m.tube(x,.57,z,.16,.094,.137,7,twine)
 }
 m.beam([-.67,.03,1.17],[-.34,2.12,.43],.052,pale)
 for(let i=-1;i<=1;i++)m.beam([-.68,.57,1.005],[-.68+i*.185,-.04,1.24],.024,hoop)
}

// An irregular woven windbreak. Thin double-sided slats give the silhouette
// of basket weave without building a solid cylinder for every strand.
function hurdle(m,x,z,dx,dz,n){
 const l=hypot(dx,dz),u=-dz/l,v=dx/l
 for(let i=0;i<=n;i++){
  const a=x+dx*i/n,b=z+dz*i/n
  m.box(a,-.135,b,.085,.88+.055*sin(i*19.56),.085,wood)
  if(!i)continue
  for(let j=0;j<6;j++){
   const f=(i+j)%2?.051:-.051,h=.055+j*.099+.018*sin(i*PI*.5)
   const p=(t,y)=>m.p(a-dx*t/n+u*f*(1-2*t),h+y-.021*cos(PI*i*.5)*t,b-dz*t/n+v*f*(1-2*t))
   m.face(p(0,0),p(1,0),p(1,.083),p(0,.083),j%2?pale:wood)
  }
 }
}

function kitchen(m,r){
 for(const s of pair){
  m.box(s*.81,-.19,0,1.32,.29,3.54,earth)
  for(let j=0;j<5;j++){
   const x=s>0?.81:-.81,z=(j-2)*.65
   for(const k of pair){
    const u=x+k*.31+(r()-.5)*.092,v=z+r()*.1
    if(s>0){
     m.lump(u,.28,v,.221,.218,.221,tint(sage,.85+r()*.36),r,5)
     for(let i=0;i<7;i++){
      const a=i*2.4,h=.29+r()*.135
      const p=(t,d,y)=>m.p(u+sin(a)*t+cos(a)*d,y,v+cos(a)*t-sin(a)*d)
      m.tri(p(.07,0,.1),p(.285,-.13,h-.057),p(.24,.16,h),leaf,sage,tint(leaf,1.24))
     }
    }else{
     for(let i=0;i<11;i++){
      const a=i*2.4
      m.tri(m.p(u-.12,.099,v),m.p(u+.12,.099,v+.08),
       m.p(u+.31*sin(a),.36+.32*r(),v+.28*cos(a)),leaf,leaf,tint(sage,1+r()*.49))
     }
    }
   }
  }
 }
 hurdle(m,-1.62,-1.94,3.24,0,5)
 hurdle(m,1.62,-1.94,0,3.88,6)
 hurdle(m,1.62,1.94,-1.17,0,2)
 hurdle(m,-1.62,1.94,1.05,0,2)
 flowers(m,r,-1.54,2.23)
}

function laundry(m){
 for(const s of pair)m.box(1.86*s,-.14,0,.091,2.39,.09,bark)
 const rope=x=>1.85+.083*x*x
 for(let j=-4;j<4;j++){
  const x=j*.465
  m.beam([x,rope(x),0],[x+.465,rope(x+.465),0],.021,twine)
 }
 for(const [x,w,h,c] of [[-1.28,.6,.77,linen],[-.37,.92,1.22,cream],[.49,.47,.68,blue],[1.23,.74,1,linen]]){
  const pt=(i,t)=>{
   const q=x+w*(i/6-.5),f=sin(i*2.66+x)
   return m.p(q+.05*t*f,rope(q)-h*t-.044*t*f,.047*f+t*.18)
  }
  for(let j=0;j<6;j++)for(const [a,b,col] of [[0,.81,c],[.81,.87,c===blue?cream:brick],[.87,1,c]]){
   m.mat=9;m.face(pt(j,a),pt(j,b),pt(j+1,b),pt(j+1,a),col);m.mat=0
  }
  for(const s of pair)m.box(x+s*w*.41,rope(x+s*w*.41)-.064,0,.042,.125,.061,pale)
 }
 barrel(m,-1.49,.51,.55,0,true)
}

function supplies(m){
 m.box(-.38,-.1,0,.91,.85,.85,wood)
 for(const i of pair){
  m.box(-.38+i*.4,-.085,0,.074,.872,.91,oak)
  m.box(-.38,i*.34+.32,0,.93,.084,.9,bark)
 }
 m.beam([-.73,.053,.44],[-.029,.652,.44],.05,pale)
 barrel(m,.55,0,.94)
}

// Reject scenery under new buildings, on steep ground or in a standing
// tree. These objects deliberately never change the game's pathfinding.
export function yards(m,g){
 m.mat=0
 const clear=[...g.buildings,...g.sites,...g.trees.filter(t=>!t.cut)]
 let decorated=0
 for(const b of g.buildings){
  if(b.hp===0)continue
  const a=b.a||0,c=cos(a),s=sin(a),r=rng(b.id*73)
  function put(dx,dz,angle,extent,draw){
   const x=b.x+c*dx+s*dz,z=b.z+c*dz-s*dx,y=ground(g,x,z)
   for(const p of clear){
    if(p===b)continue
    const skip=extent+(radius[p.kind]||1)
    if(abs(p.x-x)<skip&&abs(p.z-z)<skip&&hypot(p.x-x,p.z-z)<skip)return
   }
   for(const i of pair){
    if(abs(ground(g,x+i*extent,z)-y)>.14||abs(ground(g,x,z+i*extent)-y)>.14)return
   }
   m.at(x,y-.054,z,a+angle)
   draw(m,r)
   m.finish?.()
  }
  switch(b.kind){
   case 'house':
    if(++decorated>24)break
    if(b.id===4){
     put(4.31,-.34,0,2.38,kitchen)
     put(5.64,2.77,0,1.96,laundry)
     put(2.77,2.56,-PI/2,.83,bench)
    }else if(b.id===5){
     put(0,-4.88,0,2.36,kitchen)
     put(-2.87,.21,-PI/2,1.07,logs)
     put(-1.42,2.83,0,.41,(m,r)=>flowers(m,r,0,0))
    }else{
     put(2.99,-.65,PI/2,1.05,logs)
     if(b.id%2)put(1.25,2.98,0,.42,(m,r)=>flowers(m,r,0,0))
     if(b.id===3)put(2.76,1.58,PI/2,.88,bench)
    }
    break
   case 'mill':
    put(-4.46,-.75,.41,2.31,handcart)
    put(2.44,.39,0,.68,m=>{
     barrel(m,0,.25,.93)
     barrel(m,.51,-.246,.71)
    })
    put(-2.27,.68,-.32,.42,(m,r)=>produce(m,r,straw))
    break
   case 'field':
    if(b.id===7)put(-2.47,4.78,.09,1.75,hay)
    if(b.id===6)put(-5.09,.54,PI/2,1.75,hay)
    break
   case 'keep':
    if(!g.tech?.yard)put(-3.48,5.51,0,.92,supplies)
    put(-7.59,1.98,-PI/2,1,logs)
    break
   case 'stall':
    put(b.id%2?1.51:-1.57,b.id%2?.67:.14,.12,.43,(m,r)=>produce(m,r,b.id%2?brick:sage))
    if(b.id%2)put(-1.49,-.25,0,.4,m=>barrel(m,0,0,.69))
    break
   case 'well':
    put(-.33,1.22,0,.29,m=>{
     barrel(m,0,0,.52,0,true)
     for(const i of pair)m.beam([i*.18,.45,0],[0,.77,0],.024,hoop)
    })
  }
 }
}
