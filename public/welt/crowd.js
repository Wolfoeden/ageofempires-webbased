import {Mesh,iron,oak,blue,cream,dark,gilt,rgb} from '../tal/mesh.js'
import {walkH} from '../tal/world.js'

// Draw each uniform from a single static mesh. The moving buffer contains
// position, heading and a hit cue, never a copy of the soldier's triangles.
const shapes=new Map()
function uniform(u,far){
 const key=u.kind+(u.deployed?'-open':'')+(u.enemy?'-red':'-blue')+(far?'-far':'')
 if(shapes.has(key))return shapes.get(key)
 const m=new Mesh(140),mounted=u.kind==='knight'||u.kind==='rider'
 const dye=u.enemy?rgb(0xd04c36):blue
 const hat=u.kind==='worker'?gilt:u.kind==='monk'?cream:rgb(0xb3bfca)
 const base=mounted?.87:0
 if(u.kind==='catapult'||u.kind==='treb'){
  m.box(0,.15,0,1.9,.65,2.4,oak)
  m.box(0,.8,0,.8,u.deployed?3.5:1.55,1,dye,.42,0,-.8)
  m.box(0,u.deployed?3.9:2,-.8,1,.46,.91,iron)
 }else{
 if(mounted){
  m.box(0,.35,0,.78,.9,1.94,oak,.66)
  if(!far)m.box(0,1,.8,.44,.79,.52,dark,.31,0,.28)
 }
 if(!far)for(const side of [-1,1])m.box(.15*side,base,.09*side,.22,.78,.28,dark)
 m.box(0,base+(far?.12:.54),0,.74,far?1.32:.91,.48,dye,.56)
 m.box(0,base+1.45,.02,.46,.39,.45,hat,.31)
 if(!far){
  if(u.kind==='worker')m.box(0,1.56,0,.72,.07,.63,gilt)
  else if(u.kind==='archer'||u.kind==='bow')m.box(-.38,.6,.42,.09,1.32,.09,oak)
  else{
   m.box(-.32,base+.71,.33,.54,.73,.11,u.kind==='monk'?cream:iron)
   m.box(.4,base+.87,.28,.09,u.kind==='pike'?2.4:1.04,.09,hat,.06,0,.31)
  }
 }
 }
 const mesh=m.array.slice()
 for(let i=0;i<mesh.length;i+=7){
  mesh[i]*=2.6;mesh[i+1]*=2.6;mesh[i+2]*=2.6
  mesh[i+3]/=255;mesh[i+4]/=255;mesh[i+5]/=255;mesh[i+6]=-1
 }
 shapes.set(key,mesh)
 return mesh
}
export function collect(g,cam,people,instanced){
 const detail=[],batches=new Map()
 const many=people.length>140,tier=cam.tier||0
 const budget=instanced?[20,12,6,3][tier]:4
 const radius=(many?34:[105,77,52,35][tier])
 for(const u of people){
  if(u.hp===0)continue
  const x=4892+u.x*2.6,z=3392+u.z*2.6
  if(Math.abs(x-cam.x)>cam.d*3+100||Math.abs(z-cam.z)>cam.d*3+100)continue
  const y=walkH(g,u.x,u.z)*2.6+.14
  const [a,b,d]=cam.project(x,y+2,z)
  const margin=28+10*cam.focal/Math.max(1,d)
  if(d<1||a<-margin||b<-margin||a>cam.w+margin||b>cam.h+margin)continue
  if((d<radius&&detail.length<budget)||u.kind==='camp'||d<230&&detail.length<budget+4&&(u.kind==='catapult'||u.kind==='treb')){
   detail.push(u);continue
  }
  const mesh=uniform(u,d>(many?105:240)||people.length>4000||!instanced||tier>=2)
  let batch=batches.get(mesh)
  if(!batch)batches.set(mesh,batch=[])
  const hit=g.time-(u.flashCue??u.flash)<.18?1:0
  const bob=u.path?.length ? .105*Math.sin(u.walk||0) : 0
  batch.push(x,y+bob,z,Math.sin(u.angle||0),Math.cos(u.angle||0),hit)
 }
 return {detail,batches}
}
// Software fallback uses the same smaller uniforms and frustum.
export function expand(batches,m){
 for(const [mesh,poses] of batches)for(let k=0;k<poses.length;k+=6){
  const s=poses[k+3],c=poses[k+4]
  if(m.n+mesh.length>m.data.length){
   const next=new Float32Array(m.data.length*2)
   next.set(m.data);m.data=next
  }
  for(let i=0;i<mesh.length;i+=7){
   const j=m.n,p=m.data
   p[j]=(poses[k]-4892+c*mesh[i]+s*mesh[i+2])/2.6
   p[j+1]=(poses[k+1]-.14+mesh[i+1])/2.6
   p[j+2]=(poses[k+2]-3392-s*mesh[i]+c*mesh[i+2])/2.6
   p[j+3]=mesh[i+3]*255;p[j+4]=mesh[i+4]*255;p[j+5]=mesh[i+5]*255;p[j+6]=0
   m.n+=7
  }
 }
}
