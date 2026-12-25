import {sin,cos,hypot,sqrt,abs,min,max,PI,atan2,floor,round,rng,clamp} from './world.js'
export const rgb=n=>[(n>>>16)&255,(n>>8)&255,n&255]
export const tint=(c,s)=>[c[0]*s,c[1]*s,c[2]*s]
export const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const sun=[-.85,1,.43],lit=(a,b,c,flip=1)=>{
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
 const i=y*w-z*v,j=z*u-x*w,k=x*v-y*u,l=flip/(sqrt(i*i+j*j+k*k)||1)
 const dot=(-.85*i+j+.43*k)*l*.724
 return .69+.09*j*l+.39*max(0,dot)+.085*dot
}
export class Mesh{
 constructor(n=10000){this.data=new Float32Array(n*21);this.n=0;this.mat=0;this.at(0,0,0)}
 at(x,y,z,a=0){this.x=x;this.y=y;this.z=z;this.c=cos(a);this.s=sin(a);return this}
 p(x,y,z){return [this.x+this.c*x+this.s*z,this.y+y,this.z-this.s*x+this.c*z]}
 vertex(p,c){
   const f=this.data,i=this.n
   f[i]=p[0];f[i+1]=p[1];f[i+2]=p[2];f[i+3]=c[0];f[i+4]=c[1];f[i+5]=c[2];f[i+6]=this.mat;this.n+=7
 }
 tri(a,b,c,col,d=col,e=col){
   if(this.n+21>this.data.length){const f=new Float32Array(this.data.length*2);f.set(this.data);this.data=f}
   this.vertex(a,col);this.vertex(b,d);this.vertex(c,e)
 }
 face(a,b,c,d,col,flip=1){
   const q=tint(col,lit(a,b,c,flip))
   this.tri(a,b,c,q);if(d)this.tri(a,c,d,q)
 }
 // Rectangular building or timber with optional ridge width and lateral displacement.
 box(x,y,z,w,h,d,col,top=w,shift=0,drift=0){
   const a=this.p(x-w/2,y,z-d/2),b=this.p(x+w/2,y,z-d/2),c=this.p(x+w/2,y,z+d/2),e=this.p(x-w/2,y,z+d/2)
   const f=this.p(x-top/2+shift,y+h,z-d/2+drift),g=this.p(x+top/2+shift,y+h,z-d/2+drift),i=this.p(x+top/2+shift,y+h,z+d/2+drift),j=this.p(x-top/2+shift,y+h,z+d/2+drift)
   this.face(e,c,i,j,col);this.face(c,b,g,i,col);this.face(b,a,f,g,col);this.face(a,e,j,f,col)
   if(top>0)this.face(j,i,g,f,col)
 }
 tube(x,y,z,r,h,t,n,col,dx=0,dz=0){
   const center=this.p(x+dx,y+h,z+dz)
   let a=this.p(x,y,z+r),b=this.p(x+dx,y+h,z+t+dz)
   for(let j=1;j<=n;j++){
     const v=j*2*PI/n,s=sin(v),c=cos(v)
     const u=this.p(x+s*r,y,z+c*r),w=this.p(x+dx+s*t,y+h,z+dz+c*t)
     this.face(a,u,w,t?b:null,col)
     if(t)this.tri(b,w,center,tint(col,1.12))
     a=u;b=w
   }
 }
 beam(a,b,r,col,n=4){
   const p=this.p(...a),q=this.p(...b),x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],l=hypot(x,y,z)||1,h=hypot(x,z)||1
   const u=abs(y/l)>.999?[1,0,0]:[z/h,0,-x/h]
   const v=[y*u[2]/l,(z*u[0]-x*u[2])/l,-y*u[0]/l]
   let A,B
   for(let i=0;i<=n;i++){
     const ang=(i+.5)*PI*2/n,s=sin(ang)*r,c=cos(ang)*r
     const U=p.map((t,j)=>t+s*u[j]+c*v[j]),V=q.map((t,j)=>t+s*u[j]+c*v[j])
     if(i)this.face(A,U,V,B,col,-1)
     A=U;B=V
   }
 }
 lump(x,y,z,r,h,d,col,random,n=6){
   const t=this.p(x+r*(random()-.5)*.49,y+h,z),b=this.p(x,y-h*.85,z)
   const ps=[]
   for(let i=0;i<n;i++){
     const a=PI*2*(i+.22*random())/n,l=.8+random()*.36
     ps.push(this.p(x+r*l*sin(a),y+h*(random()-.5)*.67,z+d*l*cos(a)))
   }
   for(let i=0;i<n;i++){
     const p=ps[i],q=ps[(i+1)%n]
     this.face(p,q,t,null,tint(col,.9+random()*.22));this.face(q,p,b,null,tint(col,.75))
   }
 }
 get array(){return this.data.subarray(0,this.n)}
}
export const stone=rgb(0xb8a489),ash=rgb(0x73695a),cream=rgb(0xecd6a7),dark=rgb(0x382621),oak=rgb(0x744426),black=rgb(0x241e1b),iron=rgb(0x526372),gilt=rgb(0xf1ba4e),blue=rgb(0x306196),red=rgb(0xa44223),slate=rgb(0x42546a)
