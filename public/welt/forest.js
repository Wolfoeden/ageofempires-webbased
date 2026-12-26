import {abs,min,max,floor,rand,clamp} from './world.js'

// One immutable instance buffer per 192 m block. Move and rotate the camera
// in the shader. Keep an LRU of nearby blocks instead of repacking all trees.
export function forest(gl,g){
 const blocks=new Map(),side=192
 let revision,enemyRev,tick=0
 function upload(i,j){
  let n=0
  for(let z=j*2;z<j*2+2;z++)for(let x=i*2;x<i*2+2;x++)n+=g.trees[z*96+x].length
  if(!n)return {}
  const data=new Float32Array(n*2)
  let k=0
  for(let z=j*2;z<j*2+2;z++)for(let x=i*2;x<i*2+2;x++){
   const cell=z*96+x,t=g.trees[cell]
   for(let q=0;q<t.length;q+=4){
    const id=cell*12345+q
    if(g.cuts?.has(id))continue
    const a=x*96+t[q]*96/255,b=z*96+t[q+1]*96/255
    const pine=t[q+2]>=128,f=clamp(t[q+3]/(pine?201:252),.45,1.03),warm=rand(id+143)
    data[k++]=a;data[k++]=g.height(a,b);data[k++]=b;data[k++]=(t[q+2]&127)*.25
    data[k++]=(pine?0:4)+floor(rand(id+621)*4)
    data[k++]=f*(.92+warm*.20);data[k++]=f*(.97+.1*rand(id));data[k++]=f*(1.02-warm*.14)
   }
  }
  if(!k)return {}
  const buffer=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,k),gl.STATIC_DRAW)
  return {buffer,count:k/8}
 }
 return function select(c,reach){
  if(g.revision!==revision||g.enemyRev!==enemyRev){
   revision=g.revision;enemyRev=g.enemyRev
   for(const b of blocks.values())if(b.buffer)gl.deleteBuffer(b.buffer)
   blocks.clear()
  }
  tick++
  const list=[]
  if(c.d>reach*1.65)return list
  const lim=reach+177
  for(let j=max(0,floor((c.ez-lim)/side));j<=min(31,floor((c.ez+lim)/side));j++)
   for(let i=max(0,floor((c.ex-lim)/side));i<=min(47,floor((c.ex+lim)/side));i++){
    const dx=(i+.5)*side-c.ex,dz=(j+.5)*side-c.ez
    if(dx*dx+dz*dz>lim*lim)continue
    const [lo,hi]=g.limits(i*side,j*side,side)
    const dy=(lo+hi)*.5-c.ey,r=Math.hypot(136,(hi-lo)*.5)+46
    const d=dx*c.fx+dz*c.fz-dy*c.k
    if(d<-r||d>reach+r||abs(dx*c.cx+dz*c.cz)>c.rx*d+r*Math.sqrt(1+c.rx*c.rx)||abs(dx*c.ux+dz*c.uz+dy*c.l)>c.ry*d+r*Math.sqrt(1+c.ry*c.ry))continue
    const id=j*48+i
    let b=blocks.get(id)
    if(!b){b=upload(i,j);blocks.set(id,b)}
    b.tick=tick;b.depth=d
    if(b.buffer)list.push(b)
   }
  if(blocks.size>330)for(const [id,b] of blocks)if(b.tick<tick-3){
   if(b.buffer)gl.deleteBuffer(b.buffer)
   blocks.delete(id)
  }
  return list.sort((a,b)=>a.depth-b.depth)
 }
}
