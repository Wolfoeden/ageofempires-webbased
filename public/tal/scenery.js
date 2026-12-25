import {buildings} from './town.js'
import {terrain,detail,woods,stream} from './land.js'
import {shadeMap} from './render.js'
export function prepare(g){
 const meshes=[terrain(g),detail(g),woods(g),buildings(g),stream()].map(m=>({data:m.array.slice(),n:m.n}))
 meshes.at(-1).water=true
 const baked=shadeMap(meshes)
 return {meshes,baked,rev:g.rev}
}
