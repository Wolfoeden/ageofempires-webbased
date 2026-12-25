import {sin,cos,hypot,sqrt,abs,min,max,PI,atan2,floor,round,rng,clamp,smooth,noise,ground,walkH,width,river,fortR,shore,roadDist,radius} from './world.js'
import {Mesh,mix,rgb,tint,ash,stone,dark,oak} from './mesh.js'
const grass=rgb(0x84934a),moss=rgb(0x536d35),sand=rgb(0xc5ac71),earth=rgb(0x9a814f),grey=rgb(0x897f69)
export function surface(g,x,z){
 const bank=shore(x,z),d=fortR(x,z),dist=roadDist(x,z)
 const a=noise(.18*x,.18*z),b=noise(.92*x,.92*z),c=noise(x*.064,z*.064)
 let col=mix(moss,grass,smooth(.74*a+.54*c+.31*b-.11))
 col=mix(col,sand,clamp(c*.43+a*.59-.53)*.94)
 if(d<12&&z<-.5)col=mix(col,grey,clamp((12-d)/3)*.65)
 if(bank<1.6)col=mix(col,bank<.32?sand:moss,smooth(1.48-bank))
 if(dist<1.12&&bank>.16)col=mix(col,mix(earth,sand,.71*a+.26*b),smooth(.64-dist+b*.87))
 for(const o of g.buildings){
   if(abs(x-o.x)>6||abs(z-o.z)>6||o.kind==='wall')continue
   const l=hypot(x-o.x,z-o.z)-radius[o.kind]
   if(l<1.21)col=mix(col,earth,smooth(.91-l)*.68)
 }
 for(const e of g.edits)if(abs(x-e.x)<6&&abs(z-e.z)<6)col=mix(col,earth,smooth((5.1-hypot(x-e.x,z-e.z))/3)*.57)
 return tint(col,.92+b*.13)
}
export function terrain(g){
 const m=new Mesh(126000),r=rng(3325)
 const coords=[]
 for(let i=-110;i<-50;i+=2.5)coords.push(i)
 for(let i=-50;i<50;i+=.5)coords.push(i)
 for(let i=50;i<=110;i+=2.5)coords.push(i)
 const N=coords.length,rows=[]
 const shade=(x,z,h)=>{
   const a=(ground(g,x+.35,z)-ground(g,x-.35,z))/.7,b=(ground(g,x,z+.35)-ground(g,x,z-.35))/.7
   const light=(1+.85*a-.43*b)/sqrt(1+a*a+b*b)
   return tint(surface(g,x,z),(.66+.39*max(-.22,light))*(.95+.1*r()))
 }
 for(let j=0;j<N;j++){
   const row=[]
   for(let i=0;i<N;i++){
    const x=coords[i],z=coords[j],h=ground(g,x,z)
    row.push([[x,h,z],shade(x,z,h)])
   }
   rows.push(row)
 }
 m.mat=3
 for(let j=1;j<N;j++)for(let i=1;i<N;i++){
   const a=rows[j-1][i-1],b=rows[j-1][i],c=rows[j][i],d=rows[j][i-1]
   m.tri(a[0],d[0],c[0],a[1],d[1],c[1]);m.tri(a[0],c[0],b[0],a[1],c[1],b[1])
 }
 return m
}
export function stream(){
 const m=new Mesh(5300)
 m.mat=4
 const water=rgb(0x328482),foam=rgb(0x94c3a9)
 for(let j=-155;j<156;j++){
   const z=j*.5,u=z+.5
   function point(z,k){
    const w=width(z)*sqrt(1+(-.22+.59*cos(.134*z)-.056*max(0,z-7))**2)
    return [river(z)+w*k,.02,z]
   }
   const bands=[-1.42,-.97,-.89,-.58,0,.58,.89,.97,1.42]
   const W=(x,z)=>mix(tint(water,.75+.29*noise(z*.31,x*3)),foam,abs(x)**5*.7)
   for(let i=1;i<bands.length;i++){
    const a=bands[i-1],b=bands[i],A=point(z,a),B=point(u,a),C=point(u,b),D=point(z,b)
    m.tri(A,B,C,W(a,z),W(a,u),W(b,u));m.tri(A,C,D,W(a,z),W(b,u),W(b,z))
   }
 }
 return m
}
const green=[0x3e6036,0x597432,0x809039,0x948334,0x688034,0x455b2b,0xb16b26,0x924022,0xb7a235,0x557638].map(rgb)
const needles=[0x204633,0x274938,0x304c2e,0x3a5e3a,0x3c5633].map(rgb)
function tree(m,o,near){
 const r=rng(o.id*1183),h=o.h
 m.mat=5
 m.tube(0,-.26,0,h*.046,h*.78,h*.017,near?5:3,dark)
 if(o.form>.42){
   const c=needles[floor(r()*5)],n=near?6:3
   for(let i=0;i<n;i++){
     const v=i/n,d=h*(.24-.151*v),b=h*(.17+.77*v)
     const u=tint(c,.73+v*.54)
     const p=m.p(0,b+h*(.46-.18*v),0),l=near?17:7,pts=[]
     for(let j=0;j<l;j++){
       const a=j/l*2*PI+v,e=d*(.76+r()*.43)
       pts.push(m.p(sin(a)*e,b-r()*(near?.9:.44),cos(a)*e))
     }
     for(let j=0;j<l;j++)m.face(pts[j],pts[(j+1)%l],p,null,tint(u,.83+r()*.3))
   }
 }else{
   const c=green[floor(r()*green.length)],n=near?15:4
   for(let i=0;i<n;i++){
     const a=i*2.39,d=i?(.12+.18*r())*h:0,x=sin(a)*d,z=cos(a)*d,y=h*(i?.46+.31*r():.84),s=h*(near?.135+.098*r():.31)
     if(near&&i&&i<5)m.beam([0,h*.22,0],[x,y,z],h*.024,oak,3)
     m.lump(x,y,z,s,s*1.1,s,tint(c,.68+.46*r()+(i?0:.18)),r,near?7:4)
   }
 }
 m.mat=0
}
export function woods(g){
 const m=new Mesh(154000)
 for(const o of g.trees)if(!o.cut){m.at(o.x,ground(g,o.x,o.z),o.z);tree(m,o,hypot(o.x,o.z)<38)}
 return m
}
export function detail(g){
 const m=new Mesh(54000),r=rng(3349)
 for(let j=0;j<144;j++){
   const a=j*2.399,d=6.9+r()*4.86,x=-12+d*1.16*sin(a),z=-10+d*cos(a)
   if(z>-9&&abs(x+10+sin(z*.36)*1.5)<4.4||roadDist(x,z)<1.9)continue
   const y=ground(g,x,z),u=.7+r()*1.84
   m.lump(x,y-.81,z,u,1.36+r()*1.88,u*.75,tint(ash,.65+r()*.48),r,7)
 }
 for(const o of g.sites)for(let k=0;k<14;k++){
   const d=r()*1.66,x=o.x+sin(2.4*k)*d,z=o.z+cos(2.4*k)*d,u=.36+r()*.61
   m.lump(x,ground(g,x,z),z,u,u*(1.56-.5*d),u*.84,tint(stone,.55+r()*.4),r)
 }
 for(let i=0;i<950;i++){
   const x=r()*84-42,z=r()*68-34,d=roadDist(x,z),bank=shore(x,z),y=ground(g,x,z)
   if(d<-.19||bank<.49||fortR(x,z)<7||g.buildings.some(o=>abs(o.x-x)<radius[o.kind]&&abs(o.z-z)<radius[o.kind]))continue
   if(d<.6){
    for(let k=0;k<5;k++)m.lump(x+r()*.48,y+.042,z+r()*.36,.122,.066,.094,tint(stone,.71+r()*.33),r,4)
   }else if(d>2&&noise(.23*x,.23*z)>.54||bank<1.6){
    const c=green[floor(r()*6)]
    for(let k=0;k<4;k++){
      const u=r()*.53+.21;m.lump(x+r()*.69,y+.19,z+r()*.66,u,u*.91,u,tint(c,.67+r()*.39),r,5)
    }
   }
 }
 for(let i=0;i<690;i++){
   const z=r()*102-51,x=river(z)+(r()>.5?1:-1)*(width(z)+r()*3-1.5),d=.15+r()**3*.62
   if(abs(z)<2.33||shore(x,z)<-1.6)continue
   m.lump(x,ground(g,x,z),z,d,d*.73,d*.88,tint(ash,.7+r()*.46),r,4)
 }
 const flower=[0xffe6aa,0xf5c03e,0xe68843,0xe0b73d,0xf6f0ca].map(rgb)
 for(let j=0;j<14500;j++){
   const x=r()*94-47,z=r()*81-40,y=ground(g,x,z)
   const d=roadDist(x,z),b=shore(x,z)
   if(b<-.3||d<.19||fortR(x,z)<7||g.buildings.some(o=>abs(o.x-x)<radius[o.kind]&&abs(o.z-z)<radius[o.kind]))continue
   const f=noise(x*.53,z*.53)
   if(f<.36&&b>1.3)continue
   const c=tint(b<.6?rgb(0xa6a049):grass,.69+f*.42+r()*.22)
   const h=(.09+r()**2*.29)*(b<1.04?2.16:1)
   for(let i=-1;i<=1;i++){
     const X=x+i*.075
     m.tri([X-.062,y-.064,z],[X+.065,y-.064,z],[X+.08*i,y+h*r(),z+.035],tint(c,.63),c,tint(c,1.37))
   }
   if(f>.69&&r()<.4){
     const u=flower[floor(r()*5)]
     m.tri([x-.087,y+h,z],[x+.09,y+h,z],[x,y+h+.13,z-.13],u)
   }
 }
 return m
}
