import {prepare} from './scenery.js'
import {software} from './render.js'
let raster
self.onmessage=({data})=>{
 if(data.scene){
   const result=prepare(data.scene)
   if(!data.cpu){
    self.postMessage(result,[...result.meshes.map(m=>m.data.buffer),result.baked.buffer])
    return
   }
   raster=software({getContext:()=>null})
   raster.scene(result.meshes,result.baked)
   self.postMessage({rev:result.rev,baked:result.baked})
   return
 }
 const {cam,w,h,light,rev}=data
 const frame=raster.background(cam,w,h,light)
 self.postMessage({cam,w,h,light,rev,...frame},[frame.raw.buffer,frame.depth.buffer])
}
