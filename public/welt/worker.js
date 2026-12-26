import {camera,restore} from './world.js'
import {raster} from './cpu.js'

import {attach,meshes} from './realm.js'
let frame,g
const draw=meshes()
self.onmessage=({data})=>{
 if(data.assets){
   g=restore(data.model)
   frame=raster(g,data.assets)
   return
 }
 const state=data.state&&attach(data.state,g)
 const c=camera(g,data.pose,data.w,data.h)
 const pixels=frame(c,data.fast,state?draw(state,c,data.battle):null)
 self.postMessage({pixels,w:data.w,h:data.h},[pixels.buffer])
}



