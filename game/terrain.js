import a from './terrain0.js'
import b from './terrain1.js'
import c from './terrain2.js'
import d from './terrain3.js'
const {min,max,hypot,floor,round,fround}=Math
const X=4892,Z=3392,U=2.6,N=3072
const clamp=(v,n)=>max(0,min(n,v))
const mix=(a,b,t)=>a+(b-a)*t
const bit=(data,i)=>!!(data[i>>3]&(1<<(i&7)))
async function unpack(){
 const raw=atob(a+b+c+d),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 const stream=new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'))
 const data=new Uint8Array(await new Response(stream).arrayBuffer())
 let pos=0
 const take=n=>data.subarray(pos,pos+=n)
 const water=take(N*2048/8),blocked=take(3544*2364/8)
 const decode=(w,h)=>{
   const n=w*h,lo=take(n),hi=take(n),p=new Uint16Array(n)
   for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
    const v=lo[k]+(hi[k]<<8),delta=(v>>1)^-(v&1)
    p[k]=delta+(i?p[k-1]:0)+(j?p[k-w]:0)-(i&&j?p[k-w-1]:0)
   }
   return p
 }
 const local=decode(426,426),far=decode(1024,683)
 function height(x,z){
   if(x>=1420&&x<1846&&z>=920&&z<1346)return fround(local[(x-1420)+(z-920)*426]/40-10)
   const a=min(1023,x/3),b=min(682,z/3),i=min(1022,floor(a)),j=min(681,floor(b)),p=i+1024*j
   return mix(mix(far[p],far[p+1],a-i),mix(far[p+1024],far[p+1025],a-i),b-j)/8-10
 }
 return {height,water,blocked}
}
// Immutable across rooms. Player earthworks touch only a few samples,
// stored in a fresh sparse overlay for the life of each request.
let tables
export async function serverTerrain(g){
 const {height,water,blocked}=tables||(tables=await unpack())
 const changed=new Map(),edited=new Set()
 const sample=(i,j)=>changed.get(i+j*N)??height(i,j)
 let done=0
 function apply(){
   while(done<g.edits.length){
     const e=g.edits[done++],x=X+e.x*U,z=Z+e.z*U
     for(let j=round(z/3)-5;j<=round(z/3)+5;j++)for(let i=round(x/3)-5;i<=round(x/3)+5;i++){
       const p=j*N+i,t=clamp((hypot(i*3-x,j*3-z)/U-1.7)/3,1)
       if(t===1||i<0||i>=N||j<0||j>=2048||bit(water,p))continue
       const h=sample(i,j),dy=e.kind==='level'?e.y*U-h:e.dy*U*.56
       changed.set(p,fround(clamp(h+dy*(1-t*t*(3-2*t)),1139)))
     }
     for(let i=round(e.x)-8;i<=round(e.x)+8;i++)for(let j=round(e.z)-8;j<=round(e.z)+8;j++)edited.add(i+j*4096)
   }
 }
 apply()
 g.water=g.wet=(x,z)=>bit(water,clamp(round((X+U*x)/3),3071)+N*clamp(round((Z+U*z)/3),2047))
 g.surface=(x,z)=>{
   const a=clamp((X+x*U)/3,3070.99999),b=clamp((Z+z*U)/3,2046.99999),i=floor(a),j=floor(b)
   return mix(mix(sample(i,j),sample(i+1,j),a-i),mix(sample(i,j+1),sample(i+1,j+1),a-i),b-j)/U
 }
 g.blocked=(x,z)=>{
   if(Number.isInteger(x)&&Number.isInteger(z)&&!edited.has(x+4096*z)){
     if(x< -1881||x>1661||z< -1304||z>1057)return true
     return bit(blocked,(x+1881)+(z+1304)*3544)
   }
   return g.water(x,z)||hypot(g.surface(x+1,z)-g.surface(x-1,z),g.surface(x,z+1)-g.surface(x,z-1))>.96
 }
 return apply
}
