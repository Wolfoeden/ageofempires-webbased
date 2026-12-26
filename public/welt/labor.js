// Use the same definition in the UI and when accepting a delayed online order.
export function duty(g,u,places){
 if(u.kind!=='worker'||u.hp===0)return null
 if(u.task)return 'build'
 if(u.hunt)return 'hunt'
 if(u.load)return u.load
 if(u.job){
  const k=places.get(u.job)
  if(k)return k==='field'?'food':k
 }
 return u.path.length?'walk':'idle'
}
export function workforce(g){
 const sites=new Map()
 for(const b of g.buildings)if(b.kind==='field'&&b.hp!==0)sites.set(b.id,b.kind)
 for(const o of g.sites)sites.set(o.id,o.kind)
 for(const t of g.trees)if(!t.cut)sites.set(t.id,'wood')
 const groups={all:[],idle:[],wood:[],food:[],stone:[],build:[],walk:[],hunt:[]}
 for(const u of g.folk){
  const k=duty(g,u,sites)
  if(!k)continue
  if(k!=='build')groups.all.push(u)
  groups[k]?.push(u)
 }
 return groups
}
