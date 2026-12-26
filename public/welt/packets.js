// Sorted deltas keep large selections inside the HTTP envelope even with
// high realm IDs and losses. Never expand an attacker-controlled interval.
export function encodeOrder(cmd){
 if(!Array.isArray(cmd.ids)||cmd.ids.length<256)return cmd
 const ids=[...new Set(cmd.ids)].sort((a,b)=>a-b)
 const deltas=ids.map((n,i)=>n-(ids[i-1]||0))
 return {...cmd,ids:undefined,deltas}
}
export function decodeOrder(cmd){
 if(cmd.deltas===undefined)return cmd
 if(!Array.isArray(cmd.deltas)||cmd.ids!==undefined||cmd.deltas.length>20000)return null
 const ids=[]
 let id=0
 for(const d of cmd.deltas){
  if(!Number.isSafeInteger(d)||d<1||d>=40000000-id)return null
  ids.push(id+=d)
 }
 const {deltas,...order}=cmd
 return {...order,ids}
}

// Transport only the fields needed to draw and select a person. Keep
// complete paths for small games, only key points for large formations.
const fields=['id','kind','x','z','angle','walk','hp','maxHp','side','job','task','timer','load','hunt','deployed','setup','target','striking','flash','fired','healed','thrust','assault','via']
const approx=n=>Math.round(n*100)/100
function pack(u){
 const row=[u.id,u.kind,approx(u.x),approx(u.z),approx(u.angle||0),approx(u.walk||0),u.hp,u.maxHp]
 for(let i=8;i<fields.length;i++){
  const value=u[fields[i]]
  if(value!=null&&value!==false)row[i]=value
 }
 const path=u.path||[]
 row.push(path.length>4?[path[0],path.at(-1)]:path)
 return row
}
export function packView(g){
 if(g.folk.length+(g.rival?.folk.length||0)<300)return g
 const packed={...g,packed:1,folk:g.folk.map(pack)}
 if(g.rival)packed.rival={...g.rival,folk:g.rival.folk.map(pack)}
 return packed
}
export function unpackView(g){
 if(g.packed!==1)return g
 function read(row,enemy){
  const u={enemy,path:row.pop()}
  for(let i=0;i<row.length;i++)if(row[i]!=null)u[fields[i]]=row[i]
  return u
 }
 g.folk=g.folk.map(r=>read(r,false))
 if(g.rival)g.rival.folk=g.rival.folk.map(r=>read(r,true))
 delete g.packed
 return g
}
