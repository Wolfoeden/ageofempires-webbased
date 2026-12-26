import {execute} from './rules.js'
import {clearOrders} from './ranks.js'

// A route job contains only ownership-checked soldiers, never the live save.
// Superseding an order for one wing must leave the other wing intact.
export function planner(g,submit,finish){
 const latest=new WeakMap(),prior=new WeakMap()
 let serial=0
 return function plan(cmd){
  if(!cmd.ids?.length)return false
  const tag=++serial,selection=new Set(cmd.ids),group=[]
  for(const u of g.folk)if(selection.has(u.id)){
   latest.set(u,tag)
   if(u.hp!==0&&!u.deployed&&!u.setup&&!u.task)group.push(u)
  }
  if(group.length<48||!['move','assault','form'].includes(cmd.op)||cmd.id!=null||
     group.some(u=>u.kind==='worker')){
   for(const u of group)prior.delete(u)
   return false
  }
  const rev=g.rev
  const folk=group.map(({id,x,z,kind,angle})=>({id,x,z,kind,angle}))
  const sent=submit({rev,folk,cmd},result=>{
   const live=new Set(g.folk)
   const eligible=group.filter(u=>latest.get(u)===tag&&live.has(u)&&u.hp!==0&&!u.deployed&&!u.task&&!u.setup)
   if(!eligible.length)return
   if(!result||g.rev!==rev){
    const retry={...cmd,ids:eligible.map(u=>u.id)}
    if(!plan(retry))finish(execute(g,retry))
    return
   }
   const routes=new Map(result.routes.map(row=>[row.id,row]))
   for(const u of eligible){
    const route=routes.get(u.id)
    const old=prior.get(u)
    prior.delete(u)
    if(!route){
     if(old){clearOrders(u);Object.assign(u,old)}
     continue
    }
    clearOrders(u)
    u.path=route.path;u.rev=rev;u.hunt=null
    if(route.via)u.via=route.via
    if(route.assault)u.assault=route.assault
   }
   finish(result.error)
  })
  if(!sent)return false
  // Anchor starts until results arrive. Delayed paths cannot cut corners
  // through a wall crossed by an earlier marching order.
  for(const u of group){
   if(!prior.has(u)){
    const {path,hold,auto,target,via,assault,guardAt,pursuit}=u
    prior.set(u,{path,hold,auto,target,via,assault,guardAt,pursuit})
   }
   clearOrders(u);u.path=[];u.hold=true
  }
  return true
 }
}
export function computeRoutes(state,{rev,folk,cmd}){
 if(state?.rev!==rev)return null
 state.folk=folk
 for(const u of folk)u.path=[]
 const error=execute(state,cmd)
 state.folk=[]
 const routes=[]
 for(const {id,path,via,assault} of folk)if(path.length)routes.push({id,path,via,assault})
 return {routes,error}
}
