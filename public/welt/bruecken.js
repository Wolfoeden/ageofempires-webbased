// The map keeps its water mask. Only a completed span opens cells for
// walkers above it, including units from other kingdoms.
const {abs,min,max,round,ceil,PI}=Math
const banks=b=>b.a?[{x:b.x,z:b.z-b.w/2},{x:b.x,z:b.z+b.w/2}]:[{x:b.x-b.w/2,z:b.z},{x:b.x+b.w/2,z:b.z}]
const width=b=>b.stoneDeck?3.85:2.55
const extentX=b=>b.a?width(b):b.w/2
const extentZ=b=>b.a?b.w/2:width(b)
export function bridgeHit(b,p,r=0){
 return b.kind==='bridge'&&b.hp!==0&&abs(p.x-b.x)<=extentX(b)+r&&abs(p.z-b.z)<=extentZ(b)+r
}
export function bridgeOutline(b){
 const dx=extentX(b),dz=extentZ(b)
 return [{x:b.x-dx,z:b.z-dz},{x:b.x+dx,z:b.z-dz},{x:b.x+dx,z:b.z+dz},{x:b.x-dx,z:b.z+dz}]
}
function overlaps(b,p,r){
 // Reserve space for the future wider stone deck on both banks.
 const dx=b.a?3.85:b.w/2+1,dz=b.a?b.w/2+1:3.85
 return abs(b.x-p.x)<dx+(p.kind==='bridge'?(p.a?3.85:p.w/2+1):r)&&
        abs(b.z-p.z)<dz+(p.kind==='bridge'?(p.a?p.w/2+1:3.85):r)
}
export function bridgeBlocks(g,p,r){
 const hit=b=>b.kind==='bridge'&&b.hp!==0&&overlaps(b,p,r)
 return [g,g.rival].some(realm=>realm&&(realm.buildings.some(hit)||realm.jobs?.some(j=>j.kind==='bridge'&&hit(j.parts[0]))))
}
// Find two safe landings on either side of the tap. Integer samples use
// exactly the same collision mask on the server and in the browser.
function crossing(g,point,vertical){
 const dx=vertical?0:1,dz=1-dx
 const x=round(point.x),z=round(point.z)
 function landing(sign){
  const u=dx*sign,v=dz*sign
  for(let i=1;i<=110;i++){
   const a=x+u*i,b=z+v*i
   if(g.water(a,b))continue
   // Refuse to tunnel through a cliff or connect isolated patches of land.
   for(let j=0;j<=5;j++){
    const p=a+u*j,q=b+v*j
    if(!g.blocked(p,q)&&!g.blocked(p+u,q+v)&&!g.blocked(p+u+dz,q+v+dx)&&!g.blocked(p+u-dz,q+v-dx))return i+j+1
   }
   return null
  }
 }
 const l=landing(-1),r=landing(1)
 if(!l||!r||l+r<7||l+r>112)return null
 const b={kind:'bridge',w:l+r,x:dx?x+(r-l)/2:point.x,z:dz?z+(r-l)/2:point.z,a:vertical?-PI/2:0}
 for(const p of banks(b))if(p.x< -1876||p.x>1656||p.z< -1299||p.z>1052)return null
 return b
}
export function planBridge(g,out,radius){
 const fail=msg=>{out.error=msg;return out}
 const p=out.a
 if(!g.water||!g.water(round(p.x),round(p.z)))return fail('Tippe auf das Wasser zwischen zwei flachen Ufern.')
 const spans=[crossing(g,p,0),crossing(g,p,1)].filter(Boolean).sort((a,b)=>a.w-b.w)
 if(!spans.length)return fail('Suche einen schmaleren Flussabschnitt mit flachen Ufern.')
 const b=spans[0]
 out.parts.push(b)
 const obstacle=o=>o.hp!==0&&overlaps(b,o,o.kind==='harbor'?8:radius[o.kind]||1)
 for(const realm of [g,g.rival]){
  if(!realm)continue
  if(realm.buildings.some(obstacle)||realm.jobs?.some(j=>j.parts.some(obstacle))||
   realm.sites?.some(obstacle)||realm.folk?.some(u=>u.deployed&&obstacle(u)))return fail('Die Brücke und beide Zugänge brauchen freien Platz.')
 }
 for(const k in out.cost)if(g.stock[k]<out.cost[k])return fail(k==='wood'?'Zu wenig Holz.':'Zu wenig Stein.')
 return out
}
export function approaches(b,u){
 const pair=banks(b)
 if(b.a?u.z>b.z:u.x>b.x)pair.reverse()
 return pair
}
export function openSpan(b,add){
 const x=extentX(b)-(b.a?.45:0),z=extentZ(b)-(b.a?0:.45)
 for(let i=ceil(b.x-x);i<=b.x+x;i++)for(let j=ceil(b.z-z);j<=b.z+z;j++)add(i,j)
}
// The geometry and the walking surface share the same crown and approaches.
function profile(g,b){
 const [p,q]=banks(b)
 const l=g.surface(p.x,p.z)+.13,r=g.surface(q.x,q.z)+.13,rise=min(b.stoneDeck?4.1:3.25,b.w*.135)
 return t=>l+(r-l)*t+4*rise*t*(1-t)
}
const decks=new WeakMap()
function onSpan(g,x,z){
 if(!g.buildings)return
 let entry=decks.get(g.buildings)
 if(!entry||entry.rev!==g.rev||entry.rival!==g.rival?.rev||entry.surface!==g.surface){
  const spans=[]
  for(const list of [g.buildings,g.rival?.buildings||[]])for(const b of list){
   if(b.kind==='bridge'&&b.hp!==0)spans.push({b,h:profile(g,b)})
  }
  decks.set(g.buildings,entry={rev:g.rev,rival:g.rival?.rev,surface:g.surface,spans})
 }
 for(const span of entry.spans)if(bridgeHit(span.b,{x,z}))return span
}
export function deckHeight(g,x,z){
 const span=onSpan(g,x,z)
 if(span){
  const {h,b}=span
  return h(.5+(b.a?z-b.z:x-b.x)/b.w)
 }
}
export function deckSpeed(g,x,z){
 const span=onSpan(g,x,z)
 return !span?1:span.b.stoneDeck?1.30:1.15
}
// If a bridge falls while a squad is crossing, send anyone caught in the
// river to the nearer bank and cancel the interrupted march.
export function washedOut(g,u){
 if(!g.water?.(u.x,u.z)||onSpan(g,u.x,u.z))return
 for(const list of [g.buildings,g.rival?.buildings||[]])for(const b of list){
  if(b.kind!=='bridge'||b.hp!==0||abs(b.x-u.x)>extentX(b)||abs(b.z-u.z)>extentZ(b))continue
  return approaches(b,u)[0]
 }

}

// A timber truss on paired piles, replaced bay by bay by masonry arches.
// During construction the deck grows from the bank the builders reached.
const oak=[113,68,39],heart=[91,51,29],plank=[176,121,71],stone=[183,166,143],cap=[217,201,170],iron=[69,70,72]
const shade=(c,f)=>[c[0]*f,c[1]*f,c[2]*f]
export function bridgeModel(m,g,b,progress=1){
 const paved=b.stoneDeck,w=b.w,r=width(b),profileY=profile(g,b)
 const bays=max(1,round(w/(paved?8.6:6.4))),dx=w/bays
 const h=t=>profileY(b.reverse?1-t:t),x=t=>(t-.5)*w
 m.at(b.x,0,b.z,b.a+(b.reverse?PI:0))
 const mat=m.mat
 // Sloped rectangular strips. Their tops follow the walking surface exactly.
 function strip(a,c,z0,z1,top,depth,col){
  const A=m.p(x(a),h(a)+top,z0),B=m.p(x(c),h(c)+top,z0),C=m.p(x(c),h(c)+top,z1),D=m.p(x(a),h(a)+top,z1)
  const low=p=>[p[0],p[1]-depth,p[2]]
  const E=low(A),F=low(B),G=low(C),H=low(D)
  m.face(D,C,B,A,col);m.face(H,G,C,D,col);m.face(G,F,B,C,col);m.face(F,E,A,B,col);m.face(E,H,D,A,col);m.face(E,F,G,H,col)
 }
 for(let i=0;i<=bays;i++){
  const t=i/bays,y=h(t),v=x(t)
  if(t>progress+.5/bays)break
  m.mat=paved?1:4
  if(paved){
   m.box(v,y-6,0,1.52,5.58,2*r+.28,stone,1.08)
   m.box(v,y-.82,0,1.41,.4,2*r+.36,cap)
  }else{
   for(const side of [-1,1]){
    const z=side*(r-.26)
    m.box(v,y-5.8,z,.34,6.84,.34,oak)
    m.box(v,y+.89,z,.38,.09,.38,iron)
    for(const dir of [-1,1])if(i+(dir>0?1:0)>0&&i+(dir>0?1:0)<=bays)
     m.beam([v,y-2.37,z],[v+dir*dx*.36,h(t+dir*.36/bays)-.29,z],.18,oak)
   }
   m.box(v,y-.54,0,.39,.33,2*r+.12,heart)
  }
  if(i===bays||t>=progress)continue
  const to=min(progress,(i+1)/bays),n=paved?6:9
  for(let j=0;j<n;j++){
   const a=t+j/(n*bays),c=min(to,a+1/(n*bays))
   if(c<=a)break
   const color=shade(paved?stone:plank,.93+.14*((i*13+j*3)%11)/10)
   strip(a,c,-r,r,0,paved?.56:.19,color)
   if(paved){
    // Wedge stones frame the soffit of each arch.
    const inset=k=>.53+2.9*(2*k/n-1)**2
    for(const side of [-1,1]){
     const z=side*r
     m.face(m.p(x(a),h(a)-inset(j),z),m.p(x(c),h(c)-inset(j+1),z),m.p(x(c),h(c)-.52,z),m.p(x(a),h(a)-.52,z),color,side)
    }
    m.face(m.p(x(a),h(a)-inset(j),-r),m.p(x(c),h(c)-inset(j+1),-r),m.p(x(c),h(c)-inset(j+1),r),m.p(x(a),h(a)-inset(j),r),shade(stone,.66))
   }
  }
  for(const side of [-1,1]){
   const z=side*(r-.22)
   if(paved){
    strip(t,to,z-.22,z+.22,.64,.65,stone)
    strip(t,to,z-.28,z+.28,.79,.15,cap)
    m.box(v,y+.79,z,.68,.26,.68,cap)
   }else{
    strip(t,to,z-.16,z+.16,-.16,.33,heart)
    for(const lift of [.42,.83])strip(t,to,z-.08,z+.08,lift,.13,oak)
    const mid=(t+to)/2
    m.box(x(mid),h(mid)-.28,z,.19,1.2,.19,oak)
   }
  }
 }
 m.mat=mat
}
