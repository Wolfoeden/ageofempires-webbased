// One transient grid per army, shared by targeting, projectile splash and
// retaliation. Positions are stable between movement steps. Never persisted.
const stride=1024, cells=new WeakMap()
const coord=x=>Math.floor(x/8)
export function index(list){
 const bins=new Map(),ids=new Map()
 for(const o of list){
  if(!o.hp)continue
  ids.set(o.id,o)
  const k=coord(o.x)+coord(o.z)*stride
  let row=bins.get(k)
  if(!row)bins.set(k,row=[])
  row.push(o)
 }
 function around(u,r,visit){
  const right=coord(u.x+r),bottom=coord(u.z+r),left=coord(u.x-r)
  for(let z=coord(u.z-r);z<=bottom;z++){
   for(let x=left;x<=right;x++){
    const row=bins.get(x+z*stride)
    if(!row)continue
    for(const v of row){
     if(!v.hp)continue
     const d=(u.x-v.x)**2+(u.z-v.z)**2
     if(d<=r*r)visit(v,d)
    }
   }
  }
 }
 function closest(u,r,test,skip){
  let found,limit=r*r
  around(u,r,(v,d)=>{
   if(d<=limit&&v.id!==skip&&test(v)){limit=d;found=v}
  })
  return found
 }
 return {ids,around,closest}
}
export function localIndex(g){
 let entry=cells.get(g)
 if(!entry||entry.time!==g.time||entry.list!==g.folk){
  entry={time:g.time,list:g.folk,grid:index(g.folk)}
  cells.set(g,entry)
 }
 return entry.grid
}
