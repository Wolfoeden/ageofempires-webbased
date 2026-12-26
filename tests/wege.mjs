import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {serverTerrain} from '../game/terrain.js'
import {route} from '../public/tal/sim.js'
import {landscape} from '../public/welt/world.js'
import {inside,ford,fords,ramps,camps,march} from '../public/welt/wege.js'
import {found,syncLandscape} from '../public/welt/realm.js'

const map=await landscape(async path=>gunzipSync(await readFile(new URL('../public/welt/'+path,import.meta.url))))
const g=found(map)

const fresh=()=>({edits:[],rev:0,buildings:[],trees:[]})
const s=fresh(),apply=await serverTerrain(s)
assert(inside({x:-1880,z:-1303})&&inside({x:1660,z:1056}))
assert(!inside({x:-1882,z:0})&&!inside({x:486,z:1056},5))
assert.equal(march(s,camps[1],{x:4096,z:0}),null)
for(let z=-1304;z<=1057;z+=17)for(let x=-1881;x<=1661;x+=17){
 assert.equal(g.water(x,z),s.water(x,z))
 assert.equal(g.blocked(x,z),s.blocked(x,z))
 assert(Number.isFinite(s.surface(x,z)))
}
for(const c of camps)for(let dx=-31;dx<=31;dx++)for(let dz=-31;dz<=31;dz++)if(dx*dx+dz*dz<=31*31){
 const x=c.x+dx,z=c.z+dz
 assert(!g.blocked(x,z)&&!s.blocked(x,z))
 assert(Math.abs(g.surface(x,z)-s.surface(x,z))<.035)
 assert(Math.abs(g.surface(x,z)-g.surface(c.x,c.z))<.1)
}
console.log('PASS: full world server water and collision masks, eight dry level meadows')
const centre={x:90,z:-36}
function checkRoute(game,a,b){
 const path=route(game,a,b)
 assert(path?.length,JSON.stringify({a,b}))
 assert.deepEqual(path.at(-1),b)
 let p=a
 for(const q of path){
   const n=Math.ceil(Math.hypot(p.x-q.x,p.z-q.z)*2)
   for(let j=0;j<=n;j++){
     const x=Math.round(p.x+(q.x-p.x)*j/(n||1)),z=Math.round(p.z+(q.z-p.z)*j/(n||1))
     assert(!game.blocked(x,z)||game.water(x,z)&&ford(x,z),'Blocked cell '+[x,z])
   }
   p=q
 }
 return path
}
for(const a of [centre,...camps])for(const b of [centre,...camps])if(a!==b)checkRoute(s,a,b)
for(const {ax:x,az:z,bx,bz} of [...ramps,...fords])checkRoute(g,{x,z},{x:bx,z:bz})
for(const b of [{x:-1830,z:1000},{x:1634,z:1000},...camps])checkRoute(g,centre,b)
console.log('PASS: routes between all eight camps and the plateau, three passes, eleven marked fords and far shores')
const x=camps[1].x,z=camps[1].z,a={x:x-10,z},b={x:x+10,z}
assert.equal(checkRoute(s,a,b).length,1)
s.rival={rev:1,buildings:Array.from({length:11},(_,i)=>({x,z:z+i-5,kind:'wall',w:1.75}))}
const bypass=checkRoute(s,a,b)
assert(bypass.some(p=>Math.abs(p.z-z)>=6))
s.rival.buildings.forEach(o=>o.hp=0);s.rival.rev++
assert.equal(checkRoute(s,a,b).length,1)
const before=s.surface(x,z)
for(const [kind,dy] of [['raise',1.72],['cut',-1.72]]){
 const edit={kind,x,z,dy}
 s.edits.push(edit);g.edits.push(edit)
 s.rev++;g.rev++
 apply();syncLandscape(g,map)
 assert(Math.abs(s.surface(x,z)-g.surface(x,z))<.001)
 if(kind==='raise')assert(s.surface(x,z)>before+.9)
}
assert(Math.abs(s.surface(x,z)-before)<.001)
const other=fresh()
await serverTerrain(other)
assert.equal(other.surface(x,z),before)
console.log('PASS: rerouting around rival walls, breaches and remote earthwork persistence without leaking edits across rooms')
