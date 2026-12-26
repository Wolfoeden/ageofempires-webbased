import {passes} from './wege.js'
export const W=9216,H=6144,X=3072,Y=2048
export const {abs,sqrt,sin,cos,hypot,min,max,floor,ceil,round,exp,PI,atan2,log2}=Math
export const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n))
export const mix=(a,b,u)=>a+(b-a)*u
export const smooth=(a,b,u)=>{u=clamp((u-a)/(b-a));return u*u*(3-2*u)}
export const reflect=(x,n)=>n-abs(abs(x)%(n*2)-n)
export function rand(i){i=Math.imul(i^(i>>>16),0x7feb352d);i=Math.imul(i^(i>>>15),0x846ca68b);return ((i^i>>>16)>>>8)/16777216}
export const places={
 bend:{label:'Flussschleife',x:4820,z:3125,d:2520,a:.17,p:.615},
 lake:{label:'Bergsee',x:1930,z:1280,d:1150,a:-.39,p:.59},
 high:{label:'Hochland',x:5075,z:3235,d:478,a:1.04,p:.36},
 shore:{label:'Flussufer',x:4058,z:3526,d:159,a:.35,p:.328},
 forest:{label:'Waldsaum',x:2560,z:2785,d:376,a:-1.35,p:.31},
 all:{label:'Gesamtkarte',x:W/2,z:H/2,d:9700,a:0,p:PI/2}
}
async function load(path){
 const r=await fetch(new URL(path,import.meta.url))
 if(!r.ok)throw Error(path)
 const stream=r.body.pipeThrough(new DecompressionStream('gzip'))
 return new Uint8Array(await new Response(stream).arrayBuffer())
}
export async function landscape(reader=load,progress=()=>{}){
 const y=new Float32Array(X*Y),wet=new Uint8Array(X*Y),trees=new Array(96*64)
 async function ground(i){
   const b=await reader('h'+i+'.dat'),n=b.length>>1
   if(n!==256*X)throw Error('Geländedaten')
   const t=new Uint16Array(n)
   for(let j=0;j<n;j++){
     let h=b[j]+256*b[j+n]
     if(j%X)h+=t[j-1]
     if(j>=X)h+=t[j-X]-(j%X?t[j-X-1]:0)
     t[j]=h
     y[i*n+j]=t[j]*.025-10
   }
   progress()
 }
 async function grove(i){
   const b=await reader('wald'+i+'.dat');let j=0
   for(let k=i*1536;k<(i+1)*1536;k++){
     const n=b[j]+256*b[j+1];j+=2
     trees[k]=b.subarray(j,j+4*n);j+=4*n
   }
   if(j!==b.length)throw Error('Wald')
   progress()
 }
 const river=reader('fluss.dat')
 await Promise.all([...Array.from({length:8},(_,i)=>ground(i)),...Array.from({length:4},(_,i)=>grove(i))])
 const data=await river,b=new DataView(data.buffer,data.byteOffset,data.byteLength)
 for(let j=0;j<b.byteLength;){
   const p=b.getUint32(j,true),n=b.getUint16(j+4,true);j+=6
   for(let v=p;v<p+n;v++){
    const level=b.getUint16(j,true)*.01;j+=2
    wet[v]=clamp(round((level-y[v])*4),1,255)
    y[v]=level
   }
 }
 progress()
 passes(y,wet)
 // Conservative vertical bounds used for terrain and forest culling.
 const boxes=new Map()
 for(let j=0;j<64;j++)for(let i=0;i<96;i++){
   let l=Infinity,r=-Infinity
   for(let v=j*32;v<=min(Y-1,j*32+32);v++){
    const end=v*X+min(X-1,i*32+32)
    for(let k=v*X+i*32;k<=end;k++){l=min(l,y[k]);r=max(r,y[k])}
   }
   boxes.set(96*i+96*j*10000,[l,r])
 }
 return restore({y,wet,trees,boxes})
}

export function restore({y,wet,trees,boxes}){
 function height(x,z){
   x=clamp(x/3,0,X-1.00001);z=clamp(z/3,0,Y-1.00001)
   let i=x|0,j=z|0,p=j*X+i
   return mix(mix(y[p],y[p+1],x-i),mix(y[p+X],y[p+X+1],x-i),z-j)
 }
 function surface(x,z){return height(reflect(x,W),reflect(z,H))}
 function index(x,z){return clamp(round(x/3),0,X-1)+clamp(round(z/3),0,Y-1)*X}
 function limits(x,z,s){
   x=round(reflect(x+s/2,W)-s/2);z=round(reflect(z+s/2,H)-s/2)
   if(s>3072||x<0||z<0)return [-2,1150]
   const key=s*1e8+x+z*10000,got=boxes.get(key)
   if(got)return got
   if(s<=96)return boxes.get(x+z*10000)||[-1,1140]
   let l=Infinity,r=-Infinity
   for(let a=0;a<4;a++){
    const [u,v]=limits(x+(a&1)*s/2,z+(a>>1)*s/2,s/2)
    l=min(l,u);r=max(r,v)
   }
   const range=[l,r];boxes.set(key,range);return range
 }
 return {boxes,y,wet,trees,height,index,surface,limits}
}

export function camera(g,pose,w,h){
 const {x,z,d,p,a}=pose,s=sin(a),c=cos(a),u=sin(p),v=cos(p)
 const top=g.height(x,z)+(1-smooth(12.5,26,d))*1.78
 const ex=x-d*s*v,ez=z+d*c*v
 // A steep mountain between the orbit and its target lifts the eye, never the land.
 let lift=0
 for(let i=1;i<=38;i++){
  const t=i/38
  const y=g.surface(mix(x,ex,t),mix(z,ez,t))
  lift=max(lift,(y-top+min(5,d*.035)*t)/t-d*u)
 }
 const ey=top+d*u+lift,range=hypot(d*v,d*u+lift)
 const k=(ey-top)/range,l=d*v/range
 const focal=min(w*1.04,h*1.08)
 const rx=w/(2*focal),ry=h/(2*focal)
 const far=max(d*2.7,7350)
 const cx=c,cz=s,fx=s*l,fz=-c*l,ux=s*k,uz=-c*k
 function project(X,Y,Z){
  const q=X-ex,r=Y-ey,t=Z-ez,depth=q*fx-r*k+t*fz
  return [w*.5+(q*c+t*s)*focal/depth,h*.5-(q*ux+r*l+t*uz)*focal/depth,depth]
 }
 function ray(px,py){
   const A=(px-w*.5)/focal,B=(h*.5-py)/focal
   return [fx+A*c+B*ux,-k+B*l,fz+A*s+B*uz]
 }
 function cast(px,py){
   const [dx,dy,dz]=ray(px,py)
   let start=0,end=far
   for(const [a,b,size] of [[ex,dx,W],[ez,dz,H]]){
    if(abs(b)<1e-8){if(a<0||a>size)return null;continue}
    const p=-a/b,q=(size-a)/b;start=max(start,min(p,q));end=min(end,max(p,q))
   }
   if(dy<0)start=max(start,(ey-1140)/-dy)
   let t=start,prev=start
   for(let i=0;t<=end&&i<900;i++){
     const dist=ey+dy*t-g.height(ex+t*dx,ez+t*dz)
     if(dist<=0){
      for(let j=0;j<12;j++){
       const mid=(prev+t)*.5
       if(ey+dy*mid>g.height(ex+dx*mid,ez+dz*mid))prev=mid
       else t=mid
      }
      return {x:ex+dx*t,z:ez+dz*t,y:ey+dy*t,d:t}
     }
     prev=t;t+=max(1.6,min(125,dist*.28))
   }
   return null
 }
 return {x,z,ex,ey,ez,cx,cz,fx,fz,ux,uz,k,l,w,h,d,p,a,far,rx,ry,focal,range,project,ray,cast,top}
}

// The same tile selection feeds the hardware renderer and the CPU fallback.
export function visible(cam,g,detail){
 const {ex,ey,ez,cx,cz,fx,fz,k,l,ux,uz,rx,ry,far}=cam
 const out=[]
 function visit(x,z,s){
   const [lo,hi]=g.limits(x,z,s),r=s*.5
   const a=x+r-ex,b=(lo+hi)*.5-ey,c=z+r-ez
   const depth=a*fx-b*k+c*fz,side=abs(a*cx+c*cz),up=abs(a*ux+c*uz+b*l)
   const size=sqrt(s*s*.5+(hi-lo)*(hi-lo)*.25)+3
   if(depth+size<1||depth-size>far||side>depth*rx+size*sqrt(1+rx*rx)||up>depth*ry+size*sqrt(1+ry*ry))return
   if(s>96&&s>max(1,depth-size*.77)*detail){
     const u=s*.5
     visit(x,z,u);visit(x+u,z,u);visit(x,z+u,u);visit(x+u,z+u,u)
   }else out.push([x,z,s,depth])
 }
 for(let z=floor((ez-far)/3072)*3072;z<ez+far;z+=3072)
  for(let x=floor((ex-far)/3072)*3072;x<ex+far;x+=3072){
   if(x<-6144||z<-6144||x>=W+6144||z>=H+6144)continue
   visit(x,z,3072)
  }
 out.sort((a,b)=>a[3]-b[3])
 return out
}
export function geometry(g,x,z,size,n=32){
 const L=n+3,verts=new Float32Array(L*L*4),u=size/n
 let j=0
 for(let b=-1;b<=n+1;b++)for(let a=-1;a<=n+1;a++){
   const X=x+clamp(a,0,n)*u,Z=z+clamp(b,0,n)*u
   const tx=reflect(X,W),tz=reflect(Z,H),m=g.index(tx,tz)
   const skirt=a<0||b<0||a>n||b>n
   verts[j++]=X;verts[j++]=g.height(tx,tz)-(skirt?min(260,2.4*u+1):0);verts[j++]=Z
   verts[j++]=g.wet[m]?1:0
 }
 return verts
}
export function elements(n=32){
 const L=n+3,I=new Uint16Array((L-1)*(L-1)*6)
 let k=0
 for(let j=0;j<L-1;j++)for(let i=0;i<L-1;i++){
   const p=j*L+i
   I[k++]=p;I[k++]=p+L;I[k++]=p+1;I[k++]=p+1;I[k++]=p+L;I[k++]=p+L+1
 }
 return I
}
export function grove(g,cam,reach,each){
 const {ex,ey,ez,cx,cz,fx,fz,k,l,ux,uz,rx,ry}=cam
 for(let j=max(0,floor((ez-reach)/96));j<=min(63,floor((ez+reach)/96));j++)
  for(let i=max(0,floor((ex-reach)/96));i<=min(95,floor((ex+reach)/96));i++){
   const cell=j*96+i,t=g.trees[cell]
   if(t.length===0)continue
   const D=i*96+48-ex,E=j*96+48-ez
   if(D*D+E*E>(reach+74)**2)continue
   const [low,high]=g.limits(i*96,j*96,96),r=(high-low)*.5+95
   const h=(low+high)*.5-ey,depth=D*fx+E*fz-h*k
   if(depth < -r||depth>reach+r||abs(D*cx+E*cz)>rx*depth+r*(1+rx)||abs(D*ux+h*l+E*uz)>ry*depth+r*(1+ry))continue
   for(let q=0;q<t.length;q+=4){
    if(g.cuts?.size&&g.cuts.has(cell*12345+q))continue
    let x=i*96+t[q]*96/255,z=j*96+t[q+1]*96/255
    const a=x-ex,c=z-ez
    if(a*a+c*c>reach*reach)continue
    const h=(t[q+2]&127)*.25,y=g.height(x,z),b=y+h*.5-ey
    const d=a*fx-b*k+c*fz
    if(d<-h||d>reach||abs(a*cx+c*cz)>rx*d+h*2||abs(a*ux+c*uz+b*l)>ry*d+h*2)continue
    const pine=t[q+2]>=128
    each(x,y,z,h,pine,t[q+3],cell*12345+q,d)
   }
  }
}
