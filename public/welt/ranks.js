// Marching orders face the point of travel, regardless of camera rotation.
// Keep the original indices so callers can skip an unreachable slot safely.
export function ranks(list,p,formation='line',facing=null,anchorFront=false){
 const n=list.length
 if(n<=1)return n?[{x:p.x,z:p.z}]:[]
 let dx=0,dz=0
 for(const u of list){dx+=p.x-u.x;dz+=p.z-u.z}
 if(facing!=null){dx=Math.sin(facing);dz=Math.cos(facing)}
 const length=Math.hypot(dx,dz)
 if(length<.1){dx=0;dz=-1}else{dx/=length;dz/=length}
 const width=formation==='line'?Math.min(n,Math.max(16,Math.ceil(Math.sqrt(n)*2))):Math.ceil(Math.sqrt(n))
 const priority={knight:0,rider:0,pike:0,guard:0,archer:1,bow:1,monk:2,worker:2,catapult:3,treb:3}
 const order=list.map((u,i)=>({i,role:priority[u.kind]??1,side:u.z*dx-u.x*dz,front:u.x*dx+u.z*dz}))
 order.sort((a,b)=>a.role-b.role||b.front-a.front)
 const slots=[]
 for(let first=0;first<n;){
   const wedge=formation==='wedge'&&n<=24
   const row=wedge?Math.ceil(first/2):Math.floor(first/width)
   const size=Math.min(n-first,wedge?(first===0?1:2):width)
   const line=order.slice(first,first+size).sort((a,b)=>a.side-b.side)
   for(let j=0;j<size;j++){
    const side=wedge?(j?row:-row)*1.45:(j-(size-1)/2)*1.55
    const back=row*1.6+(formation==='wedge'&&!wedge?Math.abs(side)*.84:0)
    slots[line[j].i]={x:p.x-side*dz-back*dx,z:p.z+side*dx-back*dz}
   }
   first+=size
 }
 if(facing!=null&&!anchorFront){
  const cx=slots.reduce((a,b)=>a+b.x,0)/n,cz=slots.reduce((a,b)=>a+b.z,0)/n
  for(const s of slots){s.x+=p.x-cx;s.z+=p.z-cz}
 }
 return slots
}

export function clearOrders(u){
 u.auto=false;u.thrust=false;u.target=null
 delete u.striking;delete u.pursuit;delete u.repath
 delete u.via;delete u.assault;delete u.guardAt;delete u.hold;delete u.contact
 delete u.assailant;delete u.respondBy;delete u.refuse;delete u.flank
}
