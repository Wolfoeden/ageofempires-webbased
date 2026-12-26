import {sin,cos,hypot,sqrt,abs,min,max,PI,atan2,floor,round,rng,clamp,walkH,ground,deck} from './world.js'
import {Mesh,rgb,mix,tint,stone,ash,cream,dark,oak,black,iron,gilt,blue,red,slate} from './mesh.js'
const brick=rgb(0xb05932),chalk=rgb(0xefe1c0),tiles=[0x94452c,0x985434,0x733e2c,0xaa5432,0x724539,0x8b5138].map(rgb)
function roof(m,x,y,z,w,h,d,c,hollow=false){
 const n=max(4,round(h*3.4))
 m.mat=c===slate?5:2
 if(hollow){
   // A narrow lip at the edge of each pitch leaves the actual gable exposed.
   for(const side of [-1,1]){
    const a=m.p(x+side*w*.5,y,z-d*.5),b=m.p(x+side*w*.5,y,z+d*.5),p=m.p(x,y+h,z+d*.5),q=m.p(x,y+h,z-d*.5)
    m.face(a,b,p,q,c,-side)
    m.mat=4
    m.box(x+side*(w*.5-.071),y-.123,z,.145,.153,d+.05,dark)
    for(const k of [-1,1])m.beam([x,y+h,z+k*d*.5],[x+side*w*.5,y,z+k*d*.5],.088,oak)
    m.mat=c===slate?5:2
   }
   m.box(x,y+h-.067,z,.19,.15,d+.14,tint(c,1.08));m.mat=0
   return
 }
 for(let k=0;k<n;k++){
   const r=(1-k/n)*w
   m.box(x,y+k*h/n,z,r,h/n+.035,d,tint(c,.93+.09*sin(k*7.7)),max(0,r-w/n-.084))
 }
 m.box(x,y+h-.04,z,.2,.16,d+.05,tint(c,1.24));m.mat=0
}
function door(m,x,y,z,w,h,gate=false){
 m.box(x,y,z,w+.32,h+.11,.12,dark);m.box(x,y,z+.08,w,h,.14,gate?black:oak)
 for(let i=0;i<6;i++)m.box(x+w*(i/6-.43),y,z+.16,.035,h,.04,dark)
 for(const i of [.22,.72])m.box(x,y+i*h,z+.17,w,.087,.05,black)
 m.box(x,y,z+.18,.073,h,.05,dark)
}
function windowPane(m,x,y,z,w=.56,h=.86){
 m.box(x,y-.07,z,w+.19,h+.14,.105,oak);m.box(x,y,z+.06,w,h,.08,black)
 m.box(x,y,z+.105,.056,h,.05,stone);m.box(x,y+h*.54,z+.105,w,.045,.05,stone)
 m.box(x,y-.1,z+.13,w+.28,.08,.23,ash)
}
function spire(m,x,y,z,r,h,col){
 m.mat=col===slate?5:2
 m.tube(x,y,z,r,.16,r,12,tint(col,.71))
 m.tube(x,y+.13,z,r,h*.24,r*.62,12,col)
 m.tube(x,y+.12+h*.24,z,r*.65,h*.76,.055,12,tint(col,1.16))
 m.mat=0;m.tube(x,y+h,z,.105,.36,.065,6,gilt)
}
function drum(m,x,y,z,r,h,cap=true){
 m.mat=1
 const n=12
 m.tube(x,y-1.6,z,r*1.14,2.4,r,n,ash);m.tube(x,y+.76,z,r,h-.76,r,n,stone)
 for(const l of [.95,h-1.1,h-.56])m.tube(x,y+l,z,r*1.06,.14,r*1.06,n,stone)
 m.tube(x,y+h-.62,z,r,.57,r*1.13,n,stone)
 m.tube(x,y+h-.05,z,r*1.12,.25,r*1.12,n,chalk)
 m.mat=0
 for(let i=0;i<n;i++){
   const a=2*PI*(i+.5)/n,u=sin(a)*r,v=cos(a)*r
   if(i%2===0)m.box(x+u*.955,y+h-2.7,z+v*.955,.23,1,.23,black)
   if(i%2)m.box(x+u*.957,y+h-4.45,z+v*.957,.17,.72,.17,dark)
   if(!cap)m.box(x+u,y+h+.18,z+v,.46,.64,.46,stone)
   m.box(x+u,y+h-.91,z+v,.28,.59,.28,ash)
 }
 if(cap)spire(m,x,y+h+.17,z,r*1.33,r*2.35,slate)
}
function wall(m,x,y,z,w,h,ramp=0){
 m.mat=1
 m.box(x,y-2,z,w,h+1.85,1.07,stone)
 m.box(x,y+h-.62,z,w,.16,1.22,ash)
 m.box(x,y+h-.18,z,w,.22,1.28,cream)
 m.mat=0
 const n=max(1,round(w/1.26))
 for(let i=0;i<n;i++){
   const s=x+w*((i+.5)/n-.5)
   m.box(s,y+h,z,w*.53/n,.67,1.12,stone);m.box(s,y+h+.62,z,w*.56/n,.09,1.16,chalk)
   if(!(i%2))m.box(s,y+h-1.74,z+.54,.11,.73,.02,dark)
 }
}
function castle(m){
 const {x,y,z}=m
 for(const sign of [-1,1]){
   wall(m,sign*3.5,0,4.35,4.7,3.55)
   m.at(x+sign*5.58,y,z,PI/2);wall(m,0,0,0,9,3.7);m.at(x,y,z)
 }
 wall(m,0,0,-4.25,11,4)
 m.mat=1;m.box(0,2.48,4.31,2.64,1.66,1.12,stone)
 m.box(0,3.96,4.34,3,.32,1.4,chalk);m.mat=0
 for(let j=-1;j<2;j++)m.box(j,4.21,4.32,.52,.62,1.17,stone)
 door(m,0,-.4,4.4,2.3,3,true)
 for(let i=0;i<=10;i++){
   const a=i/10*PI;m.box(1.13*cos(a),1.68+.98*sin(a),4.94,.39,.39,.27,chalk)
 }
 for(const i of [-1,1]){
   drum(m,5.4*i,-.26,4.18,1.37,5.71,i===-1)
   drum(m,5.45*i,-.26,-4.15,1.52,6.1,i===1)
   drum(m,1.96*i,.05,4.5,.87,4.71,false)
 }
 m.mat=1
 m.box(0,0,-.68,6.92,7.23,5.54,stone)
 m.box(0,4.8,-.68,7.1,.24,5.8,chalk)
 m.box(0,6.84,-.68,7.35,.47,5.94,cream)
 m.mat=3;m.box(0,7.22,-.68,7.78,3.405,5.54,stone,0)
 roof(m,0,7.22,-.68,7.94,3.48,6.3,slate,true)
 for(let j=-2;j<3;j++){
   windowPane(m,j*1.18,5.32,2.13,.46,1.17)
 }
 for(const i of [-1,1])for(let j=-2;j<=2;j++){
   m.box(i*3.47,5.34,-.6+j,.08,1.23,.38,black)
   m.box(i*3.48,1.1,-.6+j,.095,2.15,.22,ash)
 }
 drum(m,-2.61,0,-2.6,1.75,10.39,true);drum(m,2.99,0,1.21,.99,8.3,true)
 for(const j of [-1,1]){
   m.box(j*4,1.38,4.98,.61,1.88,.085,blue)
   m.box(j*4,2.6,5.035,.52,.075,.05,gilt);m.box(j*4,2.39,5.04,.09,.54,.04,gilt)
 }
}
function cottage(m,b,r){
 const church=b.kind==='church',w=church?4.7:3.26+r()*.61,d=church?6.6:3.59+r()*.8,h=church?4.69:2.28+r()*.97
 const col=church?slate:tiles[b.id%tiles.length],facade=tint(cream,.88+r()*.17)
 m.mat=1;m.box(0,-1.46,0,w+.12,2.11,d+.14,ash)
 m.mat=church?1:3;m.box(0,.61,0,w,h-.61,d,church?stone:facade)
 m.box(0,h-.19,0,w+.68,h*.78+.575,d,church?stone:facade,0);m.mat=0
 roof(m,0,h-.19,0,w+.86,h*.78+.66,d+.77,col,true)
 if(church){
   m.mat=1;m.box(0,-.64,d*.4,2.51,8.4,2.55,stone);m.box(0,6.07,d*.4,2.63,.24,2.76,chalk)
   m.mat=0
   for(const k of [-1,1]){
     for(let j=0;j<3;j++){
       const z=-2.71+j*1.71
       m.box(k*w*.51,0,z,.39,h-.1,.43,stone);m.box(k*w*.5,1.97,z+.88,.085,1.95,.49,dark)
     }
     m.box(.4*k,6.51,d*.4+1.28,.36,.96,.095,black)
     m.box(1.255,6.51,d*.4+.4*k,.095,.96,.36,black)
   }
   m.box(0,7.73,d*.4,2.95,.33,2.95,cream)
   spire(m,0,8,d*.4,1.97,4.42,slate);m.box(0,12.4,d*.4,.083,1.23,.083,gilt);m.box(0,13.12,d*.4,.74,.08,.083,gilt)
   door(m,0,.03,d*.4+1.28,1.46,2.83);return
 }
 for(const k of [-1,1]){
   const z=k*(d*.5+.043),x=k*(w*.5+.043)
   for(let j=-1;j<=1;j++){
     m.box(w*.49*j,.54,z,.135,h-.54,.133,dark)
     m.box(x,.54,d*.49*j,.13,h-.54,.135,dark)
   }
   for(const H of [.58,h-.28]){
     m.box(0,H,z,w+.09,.15,.13,dark);m.box(x,H,0,.15,.15,d+.08,dark)
   }
   m.beam([w*.46*k,.7,z], [0,h-.28,z],.081,oak)
   m.beam([x,.72,d*.44*k],[x,h-.31,0],.1,dark)
   m.beam([w*.46*k,h,z],[0,h*1.67,z],.123,dark)
   m.box(0,h-.16,z,.13,h*.81,.12,dark)
   m.box(x,1.15,d*.25*k,.19,.81,.61,black)
   windowPane(m,.58*k,h+.27,z,.36,.57)
 }
 door(m,-.68,-.11,d/2+.1,.94,2.19);windowPane(m,.84,1.12,d/2+.13)
 m.mat=1;m.box(.97,h+.22,-1.02,.54,h*.72+.62,.56,ash)
 m.box(.97,h*1.72+.77,-1.02,.7,.25,.71,brick);m.mat=0
 m.box(.97,h*1.72+1,-1.02,.37,.025,.42,black)
 if(b.id%2===0){
   for(const i of [-1,1])m.box(1.34*i,0,d*.5+1.17,.11,1.94,.11,oak)
   m.box(0,1.84,d*.5+.63,3.23,.19,1.52,col)
   m.tube(1.21,.03,d*.5+.62,.34,.78,.34,9,oak)
 }
}
function mill(m){
 m.mat=1;m.tube(0,-1.9,0,2,7.91,1.32,12,cream);m.mat=0
 m.tube(0,5.36,0,1.67,.43,1.67,12,oak)
 spire(m,0,5.76,0,2.06,2.49,rgb(0x96462d))
 door(m,0,-.04,1.76,.91,1.94)
 for(const x of [-1,1])m.box(x*1.46,3.1,0,.18,.89,.53,black)
}
export function sails(m,t){
 const a=t*.42
 for(let i=0;i<4;i++){
   const q=a+PI*i*.5,u=sin(q),v=cos(q),p=(r,k,off=0)=>m.p(u*r+v*k,4.62+v*r-u*k,2.24+off)
   m.beam([0,4.62,2.23],[4.11*u,4.62+4.11*v,2.23],.112,dark)
   m.face(p(1,0),p(4,0),p(4,-.79),p(1,-.38),chalk)
   for(let j=1;j<=4;j+=.5)m.face(p(j,0,.017),p(j+.047,0,.017),p(j+.047,-.27-j*.13,.017),p(j,-.27-j*.13,.017),oak)
 }
 m.box(0,4.39,2.13,.46,.46,.37,oak)
}
function field(m,b,r,g){
 const grain=b.id%3!==0,crop=rgb(grain?0xc1943a:0x789040)
 const p=(x,z,h=0)=>{
   const a=m.p(x,0,z);a[1]=ground(g,a[0],a[2])+h;return a
 }
 const strip=(x,z,w,d,h,c)=>{
  const a=p(x,z,h),b=p(x+w,z,h),e=p(x,z+d,h),u=p(x+w,z+d,h)
  m.tri(a,b,u,c);m.tri(a,u,e,c)
 }
 for(let i=0;i<18;i++){
   const x=(i-9)*.376,h=grain?.39:.18
   const c=tint(crop,.83+.27*r())
   for(let j=0;j<10;j++){
     const z=-3.27+j*.65
     strip(x,z,.38,.66,.08,tint(ash,.77))
     strip(x,z,.309,.67,.13,c)
     for(let k=0;k<6;k++){
       const u=x+r()*.24,v=z+r()*.61
       if(!g.surface){m.tri(p(u-.11,v,.11),p(u+.19,v+.07,.11),p(u+.12,v,h+.21*r()),tint(c,.73),c,tint(c,1.47));continue}
       const y=h+.28*r()+.108,tip=p(u+.055,v+.033,y)
       m.mat=8
       m.tri(p(u-.026,v,.11),p(u+.057,v+.035,.11),tip,tint(c,.61),tint(c,.86),tint(c,1.13))
       m.tri(p(u,v-.07,.118),p(u,v+.061,.118),p(u-.08,v-.071,y*.78),tint(c,.67),c,tint(c,1.29))
       if(grain){
        const glint=tint(c,1.34+.16*r())
        m.tri(p(u+.022,v+.033,y-.095),p(u+.079,v+.033,y-.095),p(u+.117,v+.054,y+.13),c,glint,glint)
        m.tri(p(u+.022,v+.033,y-.095),p(u+.049,v+.051,y+.099),p(u+.117,v+.054,y+.13),c,glint,glint)
       }
       m.mat=0
     }
   }
 }
 const post=(x,z)=>{const a=p(x,z);m.box(x,a[1]-m.y-.17,z,.105,1,.105,oak)}
 for(const side of [0,1])for(let i=0;i<=5;i++){
   const point=(k,h)=>side?p(-3.48+1.395*k,3.38,h):p(-3.48,-3.47+k*1.37,h)
   if(side)post(-3.48+1.395*i,3.38);else post(-3.48,-3.47+i*1.37)
   if(i)for(const y of [.34,.68])m.face(point(i,y),point(i-1,y),point(i-1,y+.079),point(i,y+.079),oak)
 }
}
function crossing(m){
 m.at(0,0,0)
 for(let i=0;i<26;i++){
   const x=16.75+i*.5,y=deck(x)
   m.mat=1;m.box(x,y-.67,0,.51,.65,3.82,tint(stone,i%2?1:.95))
   for(const k of [-1,1]){
    m.box(x,y-.5,k*1.87,.515,1.15,.42,stone)
    m.box(x,y+.63,k*1.87,.515,.14,.53,cream)
    if(i===5||i===20)m.box(x,-.81,k*1.87,1.19,y+1.99,1,ash)
   }
 }
 for(const x of [18.2,21,25,27.8])m.box(x,-2,0,1.52,deck(x)+1.55,4,ash)
 m.mat=0
}
export function buildModel(m,g,b){
 const {x,z,kind,a}=b,y=ground(g,x,z)
 m.at(x,y,z,a)
 const r=rng(754321*b.id)
 if(kind==='keep'){castle(m);if(g.tech?.yard)forecourt(m)}
 if(['barracks','forge','range','academy','workshop','stable'].includes(kind))guildHouse(m,b)
 if(kind==='sawmill'){
  m.box(0,-.55,0,4.7,.83,3.8,ash)
  for(const i of [-1,1])for(const j of [-1,1])m.box(i*1.95,.23,j*1.55,.21,2.52,.21,dark)
  roof(m,0,2.71,0,4.95,1.52,4.21,red)
  m.box(0,.35,-.65,4.13,1.93,1.52,oak)
  m.box(0,.49,.79,3.58,.51,.96,dark)
  for(let i=0;i<5;i++){
   const y=.44+(i>2?.41:0),x=i>2?i-3-.52:i-1
   m.beam([x*.54,y,.72],[x*.54,y,2.16],.24,oak,8)
   m.beam([x*.54,y,2.15],[x*.54,y,2.2],.2,cream,8)
  }
  for(const i of [-1,1])m.beam([i*1.9,1.54,1.55],[i*.94,2.58,1.55],.13,oak)
  m.box(0,1.69,1.57,2.5,.28,.06,iron)
 }
 if(kind==='mine'){
  for(let i=0;i<20;i++){
   const t=.69+4.91*i/20
   m.lump(Math.sin(t)*1.76,.53,Math.cos(t)*1.61,.91,1.1+r()*1.34,.9,tint(ash,.77+r()*.4),r)
  }
  m.box(0,-.17,.54,1.96,2.35,1.47,black)
  for(const i of [-1,1]){
   m.box(i*.98,-.21,1.49,.27,2.54,.36,oak)
   m.box(i*.43,.08,1.69,.105,.11,2.65,iron)
  }
  m.box(0,2.2,1.49,2.72,.38,.43,dark)
  for(let i=0;i<5;i++)m.box(0,.025,.75+i*.52,1.26,.08,.19,oak)
  m.box(0,.32,2.22,1.18,.54,.88,oak,1.36)
  for(let i=0;i<5;i++)m.lump(r()-.5,.82,2.2+r()*.48-.24,.26,.33,.31,stone,r)
 }
 if(kind==='hospital'||kind==='depot'){
  const hospital=kind==='hospital'
  m.box(0,-.36,0,4.24,.82,3.54,ash)
  m.box(0,.46,0,4,2.18,3.32,hospital?cream:oak)
  for(const j of [-1,1])for(const i of [-1,0,1]){
   m.box(i*1.94,.34,j*1.66,.15,2.38,.16,dark)
   if(i)m.box(i*1.22,1.38,j*1.67,.54,.79,.07,iron)
  }
  m.box(0,.42,1.69,1.23,1.88,.12,dark)
  roof(m,0,2.63,0,4.88,1.83,4.18,hospital?slate:red)
  if(hospital){
   for(const j of [-1,1]){
    m.box(0,2.17,j*1.81,1.02,1.32,.08,chalk)
    m.box(0,2.33,j*1.87,.23,1.01,.07,red);m.box(0,2.75,j*1.87,.78,.23,.09,red)
   }
  }else for(let i=0;i<3;i++){
   m.box(i-1,.24,2.1,.88,.79,.76,oak)
   m.box(i-1,.78,2.1,.91,.08,.8,iron)
  }
 }
 if(kind==='mill')mill(m)
 if(kind==='house'||kind==='church')cottage(m,b,r)
 if(kind==='field')field(m,b,r,g)
 if(kind==='tower')drum(m,0,-.15,0,1.55,6.15,!b.cannon)
 if(kind==='wall'){
   const {w}=b
   wall(m,0,0,0,w+.14,2.37)
 }
 if(kind==='well'){
   m.tube(0,-.3,0,1,1.18,1,12,ash);m.tube(0,.86,0,1.08,.12,1.08,12,stone);m.tube(0,.98,0,.83,.03,.83,12,iron)
   for(const i of [-1,1])m.box(i*.83,.8,0,.12,1.83,.12,oak)
   roof(m,0,2.46,0,2.58,.82,1.87,red)
 }
 if(kind==='stall'){
   for(const i of [-1,1])for(const j of [-1,1])m.box(i*1.1,0,j*.67,.073,1.96,.073,dark)
   m.box(0,0,0,2.24,.82,1.2,oak)
   if(!g.surface)for(let i=-3;i<=3;i++)m.box(i*.36,1.98,0,.361,.17,1.81,i%2?chalk:b.id%2?blue:red)
   for(let i=-5;i<=5;i++)m.lump(i*.185,.86,0,.15,.18,.3,i%3?gilt:red,r)
 }
}
export function buildings(g){
 const m=new Mesh(24000)
 crossing(m)
 for(const b of g.buildings)buildModel(m,g,b)
 return m
}

// Workshops share the valley's timber framing and masonry, with a different
// silhouette and working equipment for each site.
function guildHouse(m,b){
 const k=b.kind,school=k==='academy',hall=k==='barracks',smith=k==='forge',shop=k==='workshop',stable=k==='stable'
 const col=school?slate:hall?red:stable?tiles[1]:shop?tiles[4]:tiles[0]
 if(k==='range'){
  for(let i=-1;i<2;i++){
   const x=i*2
   m.box(x,-.3,-1.7,.15,2,.19,oak)
   for(let j=0;j<4;j++){
    const rr=.81-j*.2,z=-1.52+j*.05
    for(let n=0;n<16;n++){
     const a=n*PI/8,c=a+PI/8
     m.tri(m.p(x,1.42,z),m.p(x+rr*cos(a),1.42+rr*sin(a),z),m.p(x+rr*cos(c),1.42+rr*sin(c),z),j%2?red:cream)
    }
   }
   for(const s of [-1,1])m.beam([x,1.31,-1.51],[x+s*.21,1.46,0],.027,oak)
   m.box(x,.02,1.8,1.65,.08,.23,cream)
  }
  m.box(0,-.8,-2.14,6.65,3.54,.46,oak)
  roof(m,0,2.7,-2.14,7,.68,1.22,slate)
  for(const s of [-1,1]){
    m.box(s*3,-.25,-2,.15,4.35,.15,dark)
    m.box(s*3.3,3.45,-2,.69,.58,.04,blue)
  }
  return
 }
 const w=shop?6:school?6.25:4.7,h=school?5:shop?3.7:3,d=4
 m.box(0,-1.9,-.6,w+.25,2.46,d+.18,ash)
 m.box(0,.52,-.6,w,h-.52,d,school?stone:cream)
 for(const i of [-1,1]){
  m.box(i*(w/2-.04),.51,1.42,.21,h-.5,.2,oak)
  m.box(i*(w/2-.04),.51,-2.6,.21,h-.5,.2,oak)
  m.box(i*w/2,.66,-.6,.15,h-.66,.16,dark)
  for(const z of [-1.6,.43])m.box(i*(w/2),1.25,z,.15,1.02,.58,black)
  m.beam([i*(w/2),.6,1.52],[i*1.04,h-.23,1.52],.108,oak)
  if(!shop&&!stable)windowPane(m,i*(w/2-.74),1.34,1.49)
 }
 m.box(0,h-.33,-.6,w+.23,.23,d+.25,dark)
 m.box(0,h-.14,-.6,w,2.15,d,cream,0)
 roof(m,0,h-.15,-.6,w+.66,2.61,d+.69,col)
 if(school){
   for(const i of [-1,1]){
    drum(m,3.01*i,0,-1.81,.9,5.6)
    windowPane(m,i*1.78,3.15,1.5,.65,1.15)
    for(const j of [1,2])m.tube(i*j*.95,0,2.21,.2,3.15,.2,8,chalk)
   }
   m.box(0,3.02,2.03,4.75,.28,1.82,chalk)
   m.box(0,3.27,2.03,4.63,1.04,1.82,slate,.1)
   for(let i=0;i<4;i++)m.box(0,i*.16,3-i*.24,4.45,.16,.53,stone)
   m.tube(0,6.68,-.6,.88,1.39,.88,8,stone);spire(m,0,8,-.6,1.22,2.54,slate)
   door(m,0,.4,1.48,1.62,2.4)
 }else if(shop||stable){
   for(const i of [-1,1]){
     door(m,i*w*.228,.04,1.5,w*.38,h-.48,true)
     m.box(i*w*.46,0,2.67,.17,2.42,.17,oak)
     m.box(i*w*.23,.02,2.67,w*.39,.95,.18,oak)
     m.beam([i*w*.045,.15,2.78],[i*w*.414,.84,2.78],.065,cream)
     if(stable){
      m.box(i*1.22,1.06,2.2,.54,.87,.61,i>0?oak:ash,.47,0,.55)
      m.box(i*1.22,1.72,2.96,.5,.5,.9,i>0?oak:ash)
      m.box(i*1.22,1.7,3.4,.51,.22,.21,dark)
      for(const s of [-1,1])m.box(i*1.22+s*.18,2.16,2.71,.12,.32,.14,oak,.04)
     }else{
       m.beam([i*1.7,1.75,2.2],[i*1.7,1.75,2.48],.7,oak,12)
       m.beam([i*1.7,1.75,2.48],[i*1.7,1.75,2.57],.31,iron,10)
       m.beam([i*2.7,0,3],[i*.85,4,1.7],.15,oak)
     }
   }
   m.box(0,2.36,2.02,w+.42,.21,1.94,col)
   if(shop){
    m.beam([-2.8,0,-1.8],[-2.8,8.2,-1.8],.23,dark)
    m.beam([-3,8.1,-1.8],[-2.8,8.1,3],.24,oak)
    m.beam([-2.8,6,-1.8],[-2.8,8,1.8],.14,oak)
    m.beam([-2.8,8,2.86],[-2.8,4.1,2.86],.045,dark)
    m.box(-2.8,3.6,2.86,.68,.59,.65,iron)
   }
 }else{
  door(m,0,-.04,1.51,1.54,2.43)
  if(smith){
    m.box(1.69,.06,.33,1.39,6.46,1.36,ash,.81)
    m.box(1.69,6.47,.33,1.2,.25,1.15,brick)
    m.box(1.69,0,2.04,1.25,.84,1.1,ash)
    m.box(1.69,.79,2,.81,.21,.76,red)
    for(let i=-1;i<=1;i++)m.tube(1.69+i*.24,.94,2,.18,i===0?.73:.51,.01,6,gilt)
    m.tube(-1.6,0,2.65,.41,.8,.42,8,oak)
    m.box(-1.6,.8,2.65,.76,.44,.51,iron,1.34)
  }else{
    for(const s of [-1,1]){
     m.tube(s*2.35,-.3,2.65,.14,5.29,.14,8,oak)
     m.box(s*2.35,3.04,2.81,.88,1.85,.052,blue)
     m.box(s*2.35,3.84,2.86,.84,.098,.052,gilt)
     for(let i=0;i<4;i++)m.beam([s*(1+i*.36),0,2.41],[s*(1+i*.47),2.95,2.14],.053,oak)
     m.box(s*1.8,1.08,2.55,2.1,.16,.19,dark)
    }
   }
 }
}
function forecourt(m){
 const {x,y,z}=m
 for(const s of [-1,1]){
  m.at(x+s*4.25,y,z+6.53,PI/2);wall(m,0,0,0,4.55,1.65)
  m.at(x,y,z);wall(m,s*2.83,0,8.57,2.97,1.78)
  drum(m,s*4.25,.02,8.52,.83,3,false)
  m.box(s*1.39,0,8.5,.41,2.87,.95,ash)
  m.box(s*2.45,.65,9.12,.52,1.23,.09,blue)
 }
 m.box(0,2.51,8.52,3.2,.59,1.09,stone)
 roof(m,0,3,8.52,3.91,.96,1.54,slate)
 m.box(0,-.07,6.72,7.77,.12,3.71,ash)
}
