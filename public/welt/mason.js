// The render thread keeps the last complete town until walls, paths and
// the shadow atlas for the next revision are all ready together.
import {restore} from './world.js'
import {attach,structures} from './realm.js'
import {computeRoutes} from './pathwork.js'
let map,state
self.onmessage=({data})=>{
 if(data.model){
  map=restore(data.model)
  map.applied=data.applied
  return
 }
 if(data.job){
  self.postMessage({token:data.token,result:computeRoutes(state,data.job)})
  return
 }
 state=attach(data.state,map)
 const mesh=structures(state,data.focus)
 const {groups,shade}=mesh
 self.postMessage({mesh,groups,shade,center:shade.center},[mesh.buffer,shade.buffer])
}
