import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {landscape,camera,visible,places,geometry,restore,grove} from '../public/welt/world.js'
import {raster} from '../public/welt/cpu.js'
const g=await landscape(async path=>gunzipSync(await readFile(new URL('../public/welt/'+path,import.meta.url))))
assert.equal(g.y.length,3072*2048)
assert.equal(g.trees.length,6144)
assert.equal(g.trees.reduce((a,t)=>a+t.length/4,0),513954)
assert.equal(g.height(2052,1434),102)
assert(g.wet[g.index(2052,1434)]>0)
assert(g.height(1854,1392)>120)
assert(g.wet[g.index(1854,1392)]===0)
assert(g.height(5076,3228)>190)
assert(g.height(4086,3606)<61)
assert.deepEqual(restore(g).height(1742,2823),g.height(1742,2823))
console.log('PASS: full-resolution landscape, forest, lake, island, promontory and river')
for(const [w,h] of [[1440,820],[393,852],[792,360]]){
 for(const [name,p] of Object.entries(places)){
   const c=camera(g,p,w,h)
   const pos=c.project(p.x,c.top,p.z),v=c.cast(w/2,h/2)
   assert(Math.abs(pos[0]-w/2)<.01&&Math.abs(pos[1]-h/2)<.01)
   assert(v&&Math.hypot(v.x-p.x,v.z-p.z)<1,name+' '+JSON.stringify(v))
   const patches=visible(c,g,.265)
   assert(patches.some(([x,z,r])=>p.x>=x&&p.x<=x+r&&p.z>=z&&p.z<=z+r))
   assert(patches.length<1300)
   let n=0
   grove(g,c,1700,()=>n++)
   if(name==='lake'||name==='shore')assert(n>15)
 }
}
console.log('PASS: six camera stops, ground ray and clipping on portrait, landscape and desktop')
for(let i=0;i<100;i++){
 const c=camera(g,{x:(i*773)%9200,z:(i*311)%6100,d:24+(i*419)%1834,a:i*.923,p:.14+i%4*.25},1280,790)
 assert(c.ey>=g.surface(c.ex,c.ez)+.7)
 const [x,z,r]=visible(c,g,.58)[0]
 assert(geometry(g,x,z,r,12).every(Number.isFinite))
}
const flat=(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4).fill(91)})
const img=flat(3072,2048)
const render=raster(g,{krone:img,erde:img,fels:flat(512,512),laube:flat(1792,896)})
for(const m of [true,false]){
 const f=render(camera(g,places.shore,312,202),m)
 assert(f.length===312*202*4&&new Set(f).size>10)
}
console.log('PASS: terrain clearance over 100 orbits and two software quality levels')
