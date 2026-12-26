import {deckHeight} from '../welt/bruecken.js'
// Distances in metres. The same surface is used by the mesh, picking, orders and navigation.
export const {sin,cos,hypot,sqrt,abs,min,max,PI,atan2,floor,round}=Math
export const clamp=(v,l=0,h=1)=>max(l,min(h,v))
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
export function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function hash(x,z){let a=(Math.imul(x,42731)^Math.imul(z,973733));a=Math.imul(a^a>>>15,0x45d9f3b);return ((a^a>>>16)>>>0)/4294967296}
export function noise(x,z){
 const a=floor(x),b=floor(z),u=smooth(x-a),v=smooth(z-b)
 return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v
}
export const river=z=>23-.22*z+4.4*sin(z*.134)-.028*max(z-7,0)**2
export const width=z=>3.45+.56*sin(z*.34)+.48*cos(z*.76)+.46*sin(z*1.1)
export const shore=(x,z)=>abs(x-river(z))/sqrt(1+(-.22+.59*cos(.134*z)-.056*max(0,z-7))**2)-width(z)
export const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export function segment(x,z,a,b){
 const s=b.x-a.x,t=b.z-a.z,u=clamp(((x-a.x)*s+(z-a.z)*t)/(s*s+t*t||1))
 return hypot(x-a.x-s*u,z-a.z-t*u)
}
export const fort={x:-12,z:-10}
export const fortR=(x,z)=>hypot((x+12)*.88,z+10)
export const base=(x,z)=>{
 const bank=shore(x,z),d=fortR(x,z)
 const rim=smooth((hypot(x*.75,z)-16)/32), crag=smooth((hypot(x,z)-42)/25)
 const hills=1.12+(.48*sin(x*.13)+.52*cos(z*.19)+.42*noise(x*.33,z*.33))*smooth((hypot(x,z)-9)/14)+rim*(1+5*noise(x*.058,z*.05)+1.4*noise(x*.14,z*.14))+crag*(16*noise(x*.037,z*.046)+3.6*noise(x*.13,z*.13))
 const ramp=z>-9?smooth((5.5-abs(x+10+sin(z*.36)*1.5))/3)*smooth((4-z)/7):0
 const plateau=smooth((11.8+.9*noise(x*.72,z*.72)-d)/4)
 const meadow=1-smooth((min(hypot((x-39)*.71,z-9),hypot((x+34)*.8,z+12))-6)/5)
 const level=(6.45*plateau+(1-plateau)*max(hills,1.1+clamp((1-z)/11)*5.35*ramp))*(1-meadow)+meadow*(1.9+.08*cos(z*.4))
 return bank<-.86?-.58:bank<.4?-.58+(bank+.86)*.68:.277+(level-.277)*smooth((bank-.4)/4.3)
}
export const plain=(x,z)=>({x,z})
export const roads=[
 [2.4,[[-61,-17],[-41,-8],[-34,-3],[-24,-1],[-19,1],[-10,1],[-4,3],[1,4],[5,4],[12,3],[17,0],[30,0],[37,-3],[45,-4],[53,-12],[65,-12]]],
 [2.35,[[-12,-7],[-11,-3],[-10,1],[-9,6],[-8,10],[-6,16],[-6,24],[-10,29],[-16,35]]],
 [1.7,[[4,4],[5,-4],[3,-12],[1,-19],[3,-27],[-3,-41]]],
 [1.4,[[4,4],[5,8],[9,14],[10,20],[8,24]]],
 [1.6,[[-8,10],[-14,10],[-24,9],[-30,8],[-41,14]]],
 [1.2,[[-9,6],[-3,8],[3,8],[6,8]]],
 [1.3,[[12,3],[16,8],[16,15],[14,20]]]
].map(([w,ps])=>[w,ps.map(p=>plain(...p))])
const lane=[]
for(const [w,r] of roads)for(let i=1;i<r.length;i++)lane.push([r[i-1],r[i],w*.5])
export function roadDist(x,z){
 let d=99
 for(const [a,b,r] of lane)if(x>min(a.x,b.x)-5&&x<max(a.x,b.x)+5&&z>min(a.z,b.z)-5&&z<max(a.z,b.z)+5)d=min(d,segment(x,z,a,b)-r)
 return min(d,hypot(x-1,z-4)-3.5)
}
export const bridge=(x,z)=>x>16.5&&x<29.5&&abs(z)<1.76
export const deck=x=>1.35+.68*cos(clamp((x-23)/6.5,-1,1)*PI/2)
export function ground(g,x,z){
 if(g.surface)return g.surface(x,z)
 let h=base(x,z)
 if(g.edits.length)for(const e of g.edits){
   if(abs(e.x-x)>5.5||abs(e.z-z)>5.5)continue
   const f=smooth((5.3-hypot(e.x-x,e.z-z))/3.4)
   h=e.kind==='level'?h+(e.y-h)*f:clamp(h+e.dy*f,.24,16)
 }
 return h
}
export const walkH=(g,x,z)=>g.surface?deckHeight(g,x,z)??ground(g,x,z):bridge(x,z)?deck(x):ground(g,x,z)
export const radius={sawmill:3.1,mine:3.2,depot:2.85,hospital:3.15,barracks:3.6,range:3.6,forge:3.25,stable:3.8,academy:4.15,workshop:4.1,keep:7,house:2.22,church:3.9,mill:2.14,tower:1.75,field:3.64,well:1.05,wall:1,wood:1,stone:1.4,stall:1.4,
 center:4.1,castle:6.1,battery:2.15,monument:1.75,wonder:6.25,harbor:2.4,bridge:2.8}
export function valley(){
 const g={version:1,next:1,time:0,stock:{food:240,wood:320,stone:225},buildings:[],folk:[],edits:[],trees:[],jobs:[],sites:[],rev:0}
 for(const [kind,x,z,a=0] of [
 ['keep',-12,-10],['mill',-24,4.7,.58],['church',1.14,-7.2,-.25],
 ['house',-3,-1.3,.57],['house',-3.8,12,.14],['house',1.4,12.6,-.26],['house',10.1,-2.1,-.28],['house',10.8,7.9,.45],['house',-18,5.1,-.27],['house',-26,-5,.56],['house',-21.4,-2.62,-.25],
 ['house',9,-9,.45],['house',-3,-19,.28],['house',2,-16,-.16],
 ['well',1,4],['stall',-3,5.2,.2],['stall',1,.4,-.17],
 ['field',-15,15.2,.12],['field',-23.4,14.4,.12],['field',-31,3.8,-.25],['field',-31.8,12.3,.18],['field',13.5,-11,-.23],['field',8,-16.3,-.17],
 ['tower',31,-4.4,.3]
 ])g.buildings.push({id:g.next++,kind,x,z,a})
 for(const [x,z] of [[-25,-8],[-25,-12],[13,17],[34,7],[-12,26],[4,-23],[-36,4],[-8,-32],[39,1]])g.sites.push({kind:'stone',x,z,id:g.next++})
 const r=rng(3112)
 for(let i=0;i<8500;i++){
   const x=r()*139-69,z=r()*132-66,d=hypot(x,z),near=d<36
   if(shore(x,z)<.94||fortR(x,z)<10||bridge(x,z)||abs(x-23)<13&&abs(z)<3.7)continue
   if(near&&(x>-18&&x<17&&z>-17&&z<21||x<9&&z>9&&z<24&&x>-32))continue
   if(hypot((x-39)*.71,z-9)<7.1||hypot((x+34)*.8,z+12)<6.8)continue
   const density=noise(x*.072,z*.073)*.73+noise(x*.19,z*.2)*.27
   if(density<.47+(near?.04:0)||roadDist(x,z)<1.4||g.buildings.some(b=>distance(b,{x,z})<radius[b.kind]+2))continue
   if(g.trees.some(b=>abs(b.x-x)<1.45&&abs(b.z-z)<1.45))continue
   g.trees.push({x,z,id:g.next++,kind:'wood',h:2.7+r()*3.65,form:r()})
 }
 for(const [x,z] of [[-8,20],[-11,19],[-6,21],[-2,22],[6,22],[6.5,19],[15.2,12.8],[16.4,10.6],[14,-3],[-27,7.5],[-14,5],[-15,7],[6.8,-6.8],[-5.7,-6],[14.5,16.3],[-30,-8]]){
   g.trees.push({x,z,id:g.next++,kind:'wood',h:3.2+r()*2,form:r()*.58})
 }
 const fields=g.buildings.filter(b=>b.kind==='field')
 for(let i=0;i<24;i++){
   const knight=i>=20,site=i<10?fields[i%fields.length]:i<16?g.trees.slice(-16)[(i-10)*2]:g.sites[i%4]
   g.folk.push({id:g.next++,kind:knight?'knight':'worker',x:knight?10+(i-20)*1.42:site.x+Math.cos(i*2)*1.95,z:knight?3.7-(i-20)*.4:site.z+1.6,angle:knight?1.9:i,walk:0,job:knight?null:site.id,load:null,timer:i*.49,path:[],task:null})
 }
 return g
}


