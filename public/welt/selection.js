// Screen-space selection is evaluated at release. The world can move while
// a finger is held, and the same projection is used for rings and picking.
export function inView(c,units,screen,box={x:0,y:0,w:c.w,h:c.h}){
 return units.filter(o=>{
  if(o.hp===0||o.task)return false
  const [x,y,z]=screen(c,o)
  return z>0&&x>=box.x&&x<=box.x+box.w&&y>=box.y&&y<=box.y+box.h
 })
}
export function mergeSelection(prev,list,add,toggle=false){
 const ids=new Set(add?prev:[])
 for(const o of list){
  if(toggle&&add&&ids.has(o.id))ids.delete(o.id)
  else ids.add(o.id)
 }
 return [...ids]
}
export const bearing=(origin,other)=>Math.atan2(other.x-origin.x,origin.z-other.z)
export function roster(g,ids){
 const selected=new Set(ids)
 return g.folk.filter(o=>!o.task&&o.hp!==0&&selected.has(o.id))
}
export function rectangle(x0,y0,x,y){
 return {x:Math.min(x0,x),y:Math.min(y0,y),w:Math.abs(x-x0),h:Math.abs(y-y0)}
}
// A second contact always cancels selection, even after the long press.
// A finger that starts moving first pans until lifted.
export function boxGesture(frame,delay=330){
 let start,hold,active=false
 function cancel(){
  clearTimeout(hold);start=null;active=false;frame(null)
 }
 function show(x,y){
  active=true;frame(rectangle(start.x,start.y,x,y),true)
 }
 return {
  cancel,
  begin(e){
   cancel()
   start={x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse',id:e.pointerId}
   if(start.touch)hold=setTimeout(()=>show(start.x,start.y),delay)
  },
  move(e){
   if(!start||start.id!==e.pointerId)return false
   const gap=Math.hypot(e.clientX-start.x,e.clientY-start.y)
   if(!active&&gap<(start.touch?10:5))return true
   if(start.touch&&!active){cancel();return false}
   show(e.clientX,e.clientY)
   return true
  },
  finish(e,oriented=false){
   if(!start||start.id!==e.pointerId)return null
   const b=rectangle(start.x,start.y,e.clientX,e.clientY)
   if(oriented)Object.assign(b,{ax:start.x,ay:start.y,bx:e.clientX,by:e.clientY})
   const result=active||(!start.touch&&Math.hypot(b.w,b.h)>=5)?b:null
   cancel()
   return result
  }
 }
}
