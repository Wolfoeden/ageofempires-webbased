// The orchard belongs to the scenery. Builders can still use every patch of
// meadow. Omit a group as soon as its footprint has a building or an earthwork.
import {ground,rng,radius} from '../tal/world.js'
import {rgb,tint,oak,dark} from '../tal/mesh.js'
const {cos,sin,hypot}=Math
const foliage=[0x728a47,0x758639,0x5e7339,0x475f35,0x86a346,0x98a353,0x67934a,0xa59243,0x947d38,0xaf7030].map(rgb)
function cluster(m,r,x,y,z,w,c,detail){
 m.mat=7
 // Irregular rings keep the branch tips distinct from every viewing angle.
 // Vertex colours form a continuous volume with warm upper leaves.
 const n=detail>6?8:6,h=w*(.78+r()*.21)
 const lower=m.p(x,y-h*.78,z),upper=m.p(x,y+h,z)
 const base=tint(c,.44),sun=tint(c,1.29)
 let prev
 for(let row=0;row<3;row++){
  const band=[]
  for(let i=0;i<n;i++){
   const a=(i+.28*row+.28*r())*Math.PI*2/n
   const radius=w*([.68,.97,.72][row])*(.84+r()*.36)
   const q=m.p(x+sin(a)*radius,y+h*((row-1)*.52+.08+(r()-.5)*.37),z+cos(a)*radius)
   const f=.82+.246*row-.13+.17*(r()-.5)+.19*((lower[0]-q[0])+.59*(q[2]-lower[2]))/w
   band.push([q,tint(c,f)])
  }
  for(let i=0;i<n;i++){
   const j=(i+1)%n,[A,ca]=band[i],[B,cb]=band[j]
   if(!row)m.tri(lower,B,A,base,cb,ca)
   else{
    const [P,cp]=prev[i],[Q,cq]=prev[j]
    m.tri(A,P,Q,ca,cp,cq)
    m.tri(A,Q,B,ca,cq,cb)
   }
   if(row===2)m.tri(A,B,upper,ca,cb,sun)
  }
  prev=band
 }
 // Overhanging leaves along the silhouette, shaded against their own crown.
 m.mat=10
 for(let i=0;i<detail*4;i++){
   const a=2.4*i,f=r()*1.64-.73,k=w*Math.sqrt(1-f*f)
   const dx=k*sin(a),dz=k*cos(a),l=w*(.19+.23*r())
   const X=x+dx,Z=z+dz,Y=y+f*h
   const color=tint(c,.82+f*.41+.25*r()+.14*cos(a))
   m.tri(m.p(X-l*cos(a),Y-l*.48,Z+l*sin(a)),m.p(X+l*cos(a),Y-l*.4,Z-l*sin(a)),m.p(X+dx*.13,Y+l,Z+dz*.13),tint(color,.67),color,tint(color,1.17))
 }
 m.mat=0
}
function appleTree(m,r,h,c,near){
 const k=h/6,lean=(r()-.5)*k*.8
 m.mat=4
 m.tube(0,-.3,0,.32*k,2.38*k,.19*k,6,dark,lean,0)
 for(let i=0;i<5;i++){
   const a=i*2.39+lean,top=i===4
   const d=(top?.29:1.04+r()*.56)*k
   const x=d*sin(a)+lean,z=d*cos(a),y=h*(top?.82:.48+.19*r())
   m.mat=4;m.beam([lean*.76,1.51*k,0],[x,y,z],k*.143,oak)
   cluster(m,r,x,y,z,k*(1.23+r()*.65),tint(c,.78+.06*i),near?12:5)
 }
 if(near)for(let i=0;i<4;i++){
   const a=2.39*i
   const s=.26+r()*.32
   cluster(m,r,sin(a)*k*.75,.34*s,cos(a)*k*.75,s,tint(c,.83),1)
 }
}
export function copses(m,g){
 const taken=[...g.sites,...g.buildings,...g.trees.filter(t=>!t.cut),...g.edits]
 function room(x,z,size){
   for(const o of taken){
    if(Math.abs(x-o.x)>size+8||Math.abs(z-o.z)>size+8)continue
    if(hypot(x-o.x,z-o.z)<(radius[o.kind]||1.7)+size)return false
   }
   return !g.blocked?.(x,z)
 }
 const r=rng(7742)
 // Sheltered orchards and thickets at the edge of the clearing. Preserve
 // open breaks for the quarry, the meadow and the footway to the timber.
 const groups=[[-19,-10,5,6],[-25,-3,5,5],[-31,8,7,6],[-27,20,6,6],[-11,25,5,4],
  [9,-19,8,9],[26,-4,6,6],[24,4,4,4],[-1,-23,10,7],[-19,-24,8,10],[-33,-18,8,7],
  [17,-33,10,8],[-46,-6,9,10],[43,-17,9,10],[36,19,6,7],[-37,31,9,6],[3,-47,10,11],[-29,-48,13,12]]
 const tree=(x,z,h,k,near=false)=>{
   const seed=r()*32768|0
   if(!room(x,z,h*.23+.48))return
   m.at(x,ground(g,x,z),z,rng(seed)()*6.28)
   appleTree(m,rng(seed+70),h,foliage[k],near);m.finish()
 }
 for(const a of [[-18.7,-2.5,5.6,4],[-23.2,.7,4.2,0],[4.3,-4.8,5.4,1],[12.9,-6.2,6.1,4],[12.3,6.1,5,7],[-4.8,13.7,4.1,6],[-1.4,-9.6,5.4,7],[20,-19.8,5.4,5],[0,-15,6.1,9],[-30,16,5.3,9],[-4.5,-17,6.4,4],[-22.4,-7.2,6,9]])tree(...a,true)
 for(const [x,z,range,n] of groups){
   const col=r()*6|0
   for(let j=0;j<n;j++){
    const a=2.4*j,d=range*Math.sqrt(r()*.98)
    tree(x+sin(a)*d,z+cos(a)*d,3.8+r()*5.4,r()<.54?col:r()*r()*10|0)
   }
 }
 for(const [x,z,range] of [...groups,[-18,1,3],[11,-4,4],[4,-9,4],[-4,14,1.4],[-25,12,2],[-12,16,2],[13,7,3]]){
   for(let i=0;i<range*2+4;i++){
    const a=2.39*i,d=range*(.4+r()*.91),X=x+d*sin(a),Z=z+d*cos(a)
    const w=.38+r()*.83,k=r()*7|0
    if(!room(X,Z,w+.22)||X>9&&Z>2&&Z<4)continue
    m.at(X,ground(g,X,Z),Z)
    cluster(m,rng(i+33),0,.41*w,0,w,foliage[k],3);m.finish()
   }
 }
}
// Meadow margins, wild poppies and oxeye daisies. These use the actual
// wear mask, so blossoms never sit in the middle of the threshing floor.
export function meadow(m,g,light){
 const r=rng(47636)
 const flowers=[0xfaf2d1,0xc64822,0xf0c048,0xecc47b,0x9ba4c7].map(rgb)
 for(let i=0;i<580;i++){
  const X=r()*64-34,Z=r()*46-21
  if(i%80===0)m.finish()
  const bloom=r()<.27,color=flowers[r()*5|0],grass=tint(foliage[4],.74+r()*.48)
  for(let j=0;j<10;j++){
   const x=X+(r()-.5)*2.1,z=Z+(r()-.5)*1.47
   const idx=4*((512+x*7|0)+(512+z*7|0)*1024)
   if(light[idx+1]>80||light[idx+3]>35||light[idx]>162)continue
   const y=ground(g,x,z)-.028,h=.11+.195*r(),base=tint(grass,.5)
   m.at(x,y,z,r()*6.28)
   for(let b=0;b<2;b++){
     const v=b?.09:-.086
     m.tri(m.p(0,0,v),m.p(.088,0,.026+v),m.p(v*1.41,h,v*1.66),base,base,grass)
   }
   if(bloom&&j<7){
     const q=m.p(.126,h,.15)
     m.tri(m.p(.063,h,.107),m.p(.198,h+.02,.134),m.p(.09,h+.077,.17),color,color,color)
     m.tri(q,m.p(.16,h+.045,.225),m.p(.086,h+.031,.22),color,color,color)
   }
  }
 }
 m.finish()
}
// A footprint texture, shared by the software and GPU terrain. Trails run
// from the gate and stalls to the crops and resource sites. Their feathery
// edges and disconnected grass islands are resolved in ground space.
export function footpaths(g,stamp){
 const lane=(w,wear,points)=>{
   for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(hypot(u-x,v-z)*4)
    for(let j=0;j<n;j++){
     const f=j/n,a=x+(u-x)*f,b=z+(v-z)*f
     stamp(a,b,w*(1+.11*sin(a*1.57+b*.68)),1,wear-14*cos(b*.97+a*.56))
    }
   }
 }
 stamp(-1.5,3.7,5.9,1,218);stamp(-6.3,2,4,1,183)
 lane(2.2,249,[[-10,-5],[-10,-1.1],[-9.3,.77],[-7,2],[-1,3],[2,4],[5,4],[7,4.5]])
 lane(1.6,234,[[-17.9,6],[-16.4,4.6],[-13.3,2.1],[-9.3,.77]])
 lane(1.32,205,[[-24,-8],[-20.2,-4],[-16.8,0],[-13.3,2.1]])
 lane(1.23,227,[[-19.5,10],[-17.6,7.3],[-13.1,5.6],[-10.6,5.2],[-7.6,4],[-3,3.1]])
 lane(1.03,222,[[-12.6,8.2],[-11.8,6.1],[-10.6,5.2]])
 lane(1.33,218,[[-.1,-3],[.75,.4],[.6,3],[.1,6],[1.3,8.2],[4.5,10.1],[9,9.7]])
 lane(1.48,210,[[2,4],[5.3,1],[8,-1.45],[9.3,-4.4],[9.1,-6]])
 lane(1.06,177,[[7,-1],[11,-3],[13,-6.3],[17,-10]])
 lane(1.12,181,[[2.6,9.1],[4.2,12.7],[8.6,16.3],[11.3,19]])
 lane(.92,162,[[5.9,14.4],[10,14.3],[14,16.2]])
 for(const b of g.buildings){
  const r=radius[b.kind]||1
  stamp(b.x,b.z,r*1.29,0,131)
  stamp(b.x,b.z,r*1.39,1,b.kind==='field'?182:129)
  stamp(b.x,b.z,r*1.24,3,200)
  if(b.id>10&&!['wall','field','tower'].includes(b.kind)){
   const a=b.a||0
   stamp(b.x+sin(a)*r,b.z+cos(a)*r,2.55,1,201)
  }
 }
 for(const b of g.sites)stamp(b.x,b.z,3.42,1,183)
}
