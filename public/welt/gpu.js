import {visible,geometry,elements,grove,rand,floor,mix,clamp,smooth,cos,sin,abs,min,max,hypot} from './world.js'
const hdr=`#version 300 es
precision highp float;
precision highp int;
uniform vec3 eye,fwd,side,up;
uniform vec2 lens;
uniform float time,haze,farPlane;
uniform sampler2D land,forest,trees,tex,shadowMap;
`
const vertex=hdr+`
vec4 screen(vec3 pos){
 vec3 d=pos-eye;
 float z=dot(d,fwd);
 return vec4(dot(d,side)/lens.x,dot(d,up)/lens.y,z*.999999-1.6,z);
}
`
const air=`
vec3 mist(vec3 rgb,vec3 p,float depth){
 vec3 light=vec3(.764,.845,.885);
 float fog=1.-exp(-pow(max(depth,0.)*haze,1.66));
 return mix(rgb,light,fog);
}
`
const rockV=vertex+`
layout(location=0) in vec4 xyz;
out vec3 world;out float river;
void main(){
 world=xyz.xyz;river=xyz.w;
 gl_Position=screen(world);
}`
const rockF=hdr+air+`
in vec3 world;in float river;
out vec4 color;
void main(){
 vec3 ray=world-eye;
 float depth=dot(ray,fwd);
 vec2 p=world.xz,uv=(p+1.5)/vec2(9216.,6144.);
 vec3 meadow=texture(land,uv).rgb;
 vec3 crowns=texture(forest,uv).rgb;
 float level=smoothstep(840.,1820.,depth);
 vec3 c=mix(meadow,crowns,level);
 if(depth<4200.){
   vec3 norm=normalize(cross(dFdx(world),dFdy(world)));
   if(norm.y<0.)norm=-norm;
   float cliff=smoothstep(.04,.44,1.-norm.y);
   float grey=1.-smoothstep(.012,.14,abs(c.g-c.b));
   float rock=max(cliff,grey);
   vec2 slopeUV=vec2(dot(p,vec2(.73,.68)),world.y*.9+dot(p,vec2(-.35,.35)));
   vec2 st=mix(p,slopeUV,cliff);
   float co=texture(tex,st*.023).g-.50;
   vec3 micro=texture(tex,st*.104).rgb-.50;
   vec3 grit=texture(tex,(st.yx-vec2(st.x,-st.y))*.478).rgb-.5;
   float detail=mix(.31*micro.r+.37*grit.b+.17*micro.g,.65*co+.65*micro.g+.36*grit.g,rock);
   float shade=dot(norm,normalize(vec3(-.79,.93,-.61)));
   c=mix(c,vec3(.46,.436,.396)*(.84+.43*shade)+.11*co,cliff*.26);
   float mountains=texture(tex,slopeUV*.0028).g-.50;
   float textureShade=cliff*(mountains*.51+co*.21+shade*.21-.1);
   c*=1.+(1.-smoothstep(550.,2200.,depth))*(detail+.115*(shade-.5)) + textureShade*(1.-smoothstep(2700.,4200.,depth));
   vec2 localUV=(p-vec2(4892.,3392.))*(7./(2.6*1024.))+.5;
   vec2 groundLight=texture(shadowMap,localUV).rg;
   float dust=clamp(groundLight.g*(1.+co*.83+micro.r*.44),0.,1.);
   c=mix(c,vec3(.69,.572,.387)*(1.+detail*.8+co*.32),dust);
   c*=vec3(1.)-groundLight.r*vec3(.46,.395,.29);
   if(river>.0||meadow.b>meadow.r+.068){
     float wet=max(smoothstep(.29,.7,river),smoothstep(.06,.17,meadow.b-meadow.r)*smoothstep(.018,.1,meadow.g-meadow.r));
     vec2 q=vec2(p.x*.62-p.y*.52,p.y*1.41+p.x*.72);
     vec2 w=texture(tex,q*.024+vec2(time*.013,-time*.028)).rb-.5;
     float f=texture(tex,q*.056+w*.14+vec2(-.018*time,-.032*time)).b-.5;
     float fres=pow(max(0.,1.+normalize(ray).y),3.);
     float spark=pow(max(0.,dot(normalize(ray),normalize(vec3(-.75,-.53,-.42)))),23.);
     vec3 pool=mix(meadow,vec3(.068,.325,.335),.32);
     pool=mix(pool,vec3(.61,.79,.86),.47*fres+.16*w.x+.10*f);
     pool+=vec3(.82,.84,.71)*smoothstep(.28,.65,f+w.y*.59)*(.09+spark*1.1);
     pool+=vec3(.088,.103,.08)*smoothstep(.2,.48,w.x+f)*smoothstep(.21,.5,meadow.g);
     c=mix(c,pool,wet*(1.-smoothstep(630.,1350.,depth)));
   }
 }
 float outside=max(max(-p.x,p.x-9216.),max(-p.y,p.y-6144.));
 c=mix(c,c*vec3(.64,.69,.76),smoothstep(-2.,max(13.,depth*.02),outside));
 vec3 finalColor=mist(c,world,depth);
 if(outside>0.){
   vec3 border=vec3(.06,.099,.107)+.046*texture(tex,p*.00064).rrr;
   float weight=smoothstep(.22,.91,-fwd.y)*smoothstep(1800.,6800.,eye.y);
   border=mix(vec3(.745,.827,.857),border,weight);
   finalColor=mix(finalColor,border,smoothstep(0.,max(16.,depth*mix(.33,.009,weight)),outside));
 }
 color=vec4(finalColor,1.);
}`
const skyV=hdr+`
out vec2 st;
void main(){
 st=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
 gl_Position=vec4(st,1.,1.);
}`
const skyF=hdr+`
in vec2 st;out vec4 color;
void main(){
 vec3 ray=normalize(fwd+side*st.x*lens.x+up*st.y*lens.y);
 float h=max(.0,ray.y);
 vec3 c=mix(vec3(.764,.845,.885),vec3(.285,.537,.736),1.-exp(-h*4.4));
 vec2 q=ray.xz/(h+.073);
 float m=texture(tex,q*.05).r*.8+texture(tex,q*.131).b*.28;
 c=mix(c,vec3(.99,.97,.94),smoothstep(.48,.81,m)*.68*smoothstep(.014,.29,h));
 c+=vec3(.18,.123,.082)*pow(max(0.,dot(ray,normalize(vec3(-.79,.7,-.61)))),5.);
 color=vec4(mix(c,vec3(.078,.114,.122),smoothstep(1000.,5800.,eye.y)*smoothstep(.1,.9,-fwd.y)),1.);
}`
const leafV=vertex+`
layout(location=0) in vec4 pos;
layout(location=1) in vec4 type;
out vec2 uv;
out float blendAngle;
out vec3 tint;
out float depth;
void main(){
 vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
 vec3 center=pos.xyz+vec3(0.,pos.w*.5,0.);
 depth=dot(center-eye,fwd);
 float pitch=clamp(normalize(eye-center).y,0.,1.);
 float view=smoothstep(.16,.56,pitch)+smoothstep(.56,.82,pitch)+smoothstep(.82,.999,pitch);
 float row=min(2.,floor(view));
 blendAngle=view-row;
 uv=vec2((type.x+corner.x)/8.,(row+1.-corner.y)/4.);
 vec2 offset=corner-.5;
 center.y-=pos.w*.034*(1.-pitch);
 vec3 vertex=center+pos.w*1.26*(side*offset.x+up*offset.y);
 gl_Position=screen(vertex);
 tint=type.yzw;
}`
const leafF=hdr+air+`
in vec2 uv;in float blendAngle;in vec3 tint;in float depth;out vec4 color;
void main(){
 vec4 f=mix(texture(trees,uv),texture(trees,uv+vec2(0.,.25)),blendAngle);
 float coverage=smoothstep(.12,.75,f.a)*(1.-smoothstep(1630.,2820.,depth));
 if(coverage<.06)discard;
 color=vec4(mist(tint*f.rgb,vec3(0.),depth),coverage);
}`
const natureV=vertex+`
layout(location=0) in vec3 point;
layout(location=1) in vec4 paint;
out vec3 tint;
out float depth;
void main(){
 vec3 v=point;
 v.x+=paint.w*sin(time*2.7+v.x*.64+v.z*.47);
 gl_Position=screen(v);
 tint=paint.xyz;
 depth=gl_Position.w;
}`
const natureF=hdr+air+`
in vec3 tint;in float depth;out vec4 color;
void main(){color=vec4(mist(tint,vec3(0.),depth),1.);}
`
export const programs=[[rockV,rockF],[skyV,skyF],[leafV,leafF],[natureV,natureF]]
function pipeline(gl,src){
 const p=gl.createProgram()
 src.forEach((s,i)=>{
   const sh=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER)
   gl.shaderSource(sh,s);gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
   gl.attachShader(p,sh);gl.deleteShader(sh)
 })
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 const loc=Object.fromEntries('eye side up fwd lens time haze farPlane land forest trees tex shadowMap'.split(' ').map(k=>[k,gl.getUniformLocation(p,k)]))
 gl.useProgram(p)
 ;['land','forest','trees','tex','shadowMap'].forEach((k,i)=>gl.uniform1i(loc[k],i))
 return (c,t)=>{
  gl.useProgram(p)
  gl.uniform3f(loc.eye,c.ex,c.ey,c.ez);gl.uniform3f(loc.fwd,c.fx,-c.k,c.fz)
  gl.uniform3f(loc.side,c.cx,0,c.cz);gl.uniform3f(loc.up,c.ux,c.l,c.uz)
  gl.uniform2f(loc.lens,c.rx,c.ry);gl.uniform1f(loc.time,t)
  gl.uniform1f(loc.haze,1/(3770+c.d*1.93+c.k**6*3.1*c.d));gl.uniform1f(loc.farPlane,c.far)
 }
}
export function gpu(gl,g,assets){
 const [land,sky,canopy,detail]=programs.map(s=>pipeline(gl,s))
 const ext=gl.getExtension('EXT_texture_filter_anisotropic')
 ;['erde','krone','laube','fels'].forEach((key,i)=>{
   gl.activeTexture(gl.TEXTURE0+i)
   const tex=gl.createTexture(),m=gl.TEXTURE_2D
   gl.bindTexture(m,tex)
   for(const prop of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(m,prop,i===3?gl.REPEAT:i===2?gl.CLAMP_TO_EDGE:gl.MIRRORED_REPEAT)
   gl.texParameteri(m,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   if(ext)gl.texParameterf(m,ext.TEXTURE_MAX_ANISOTROPY_EXT,min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
   const a=assets[key];gl.texImage2D(m,0,gl.RGBA,a.width,a.height,0,gl.RGBA,gl.UNSIGNED_BYTE,a.data);gl.generateMipmap(m)
 })
 const shade=gl.createTexture(),m=gl.TEXTURE_2D
 let lastShade
 function lightMap(data){
  gl.activeTexture(gl.TEXTURE0+4);gl.bindTexture(m,shade)
  gl.texParameteri(m,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(m,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(m,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  const n=data?1024:1
  gl.texImage2D(m,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,data||new Uint8Array(4));gl.generateMipmap(m)
  lastShade=data
 }
 lightMap()
 const terrain=new Map(),index=elements(),element=gl.createBuffer()
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,element)
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW)
 const leaves=gl.createBuffer(),solid=gl.createBuffer()
 let tick=0,last='',crown=new Float32Array(195000*8),count=0,scene=new Float32Array(900000*7),length=0
 function attr(j,n,stride,off,inst=0){
  gl.enableVertexAttribArray(j)
  gl.vertexAttribPointer(j,n,gl.FLOAT,false,stride*4,off*4)
  gl.vertexAttribDivisor(j,inst)
 }
 const bind=b=>gl.bindBuffer(gl.ARRAY_BUFFER,b)
 function update(c){
   count=0;length=0
   if(c.d<4200)grove(g,c,2840,(x,y,z,h,p,b,i,d)=>{
     if(d<4)return
     if(count+8>crown.length)return
     const f=clamp(b/(p?201:252),.45,1.03),warm=rand(i+143)
     crown[count++]=x;crown[count++]=y;crown[count++]=z;crown[count++]=h*(1+.14*smooth(1260,2480,d))
     crown[count++]=(p?0:4)+floor(rand(i+621)*4)
     crown[count++]=f*(.92+warm*.20);crown[count++]=f*(.97+.1*rand(i));crown[count++]=f*(1.02-warm*.14)
   })
   if(c.d<800)length=undergrowth(scene,g,c,assets.erde)
   bind(leaves);gl.bufferData(gl.ARRAY_BUFFER,crown.subarray(0,count),gl.DYNAMIC_DRAW)
   bind(solid);gl.bufferData(gl.ARRAY_BUFFER,scene.subarray(0,length),gl.DYNAMIC_DRAW)
 }
 let terrainVersion=0,patches=[]
 const town=gl.createBuffer(),folk=gl.createBuffer();let oldTown=null
 return function draw(c,time,lean,objects){
   if(objects?.[2]&&lastShade!==objects[2])lightMap(objects[2])
   if(terrainVersion!==(g.applied||0)){
    terrainVersion=g.applied
    for(const entry of terrain.values())gl.deleteBuffer(entry.v)
    terrain.clear()
   }
   const key=[g.revision,c.x,c.z,c.a,c.p,c.d,c.w,c.h,lean].join()
   if(key!==last){
    last=key;tick++;update(c)
    patches=visible(c,g,lean?.42:.265).map(([x,z,s])=>{
      let id=x+'/'+z+'/'+s,b=terrain.get(id)
      if(!b){
        b={v:gl.createBuffer()};terrain.set(id,b)
        bind(b.v);gl.bufferData(gl.ARRAY_BUFFER,geometry(g,x,z,s),gl.STATIC_DRAW)
      }
      b.tick=tick;return b.v
    })
    if(terrain.size>520)for(const [id,b] of terrain)if(b.tick<tick-3){gl.deleteBuffer(b.v);terrain.delete(id)}
   }
   gl.viewport(0,0,c.w,c.h);gl.clear(gl.DEPTH_BUFFER_BIT)
   gl.disable(gl.DEPTH_TEST);gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(0)
   sky(c,time);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.enable(gl.DEPTH_TEST);land(c,time)
   for(const b of patches){
    bind(b);attr(0,4,4,0);gl.drawElements(gl.TRIANGLES,index.length,gl.UNSIGNED_SHORT,0)
   }
   if(length){
     detail(c,time);bind(solid);attr(0,3,7,0);attr(1,4,7,3)
     gl.drawArrays(gl.TRIANGLES,0,length/7)
   }
   if(objects){
     detail(c,time)
     for(let i=0;i<2;i++){
       const data=objects[i];if(!data?.length)continue
       bind(i?folk:town)
       if(i||data!==oldTown)gl.bufferData(gl.ARRAY_BUFFER,data,i?gl.DYNAMIC_DRAW:gl.STATIC_DRAW)
       if(!i)oldTown=data
       attr(0,3,7,0);attr(1,4,7,3)
       gl.drawArrays(gl.TRIANGLES,0,data.length/7)
     }
   }
   if(count){
     gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
     canopy(c,time);bind(leaves);attr(0,4,8,0,1);attr(1,4,8,4,1)
     gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count/8);gl.disable(gl.BLEND)
   }
 }
}


// Deterministic clusters on the terrain, locked to metre coordinates.
function undergrowth(arr,g,c,base){
 let i=0
 function v(x,y,z,r,b,k,w=0){
  arr[i++]=x;arr[i++]=y;arr[i++]=z;arr[i++]=r;arr[i++]=b;arr[i++]=k;arr[i++]=w
 }
 const reach=150,tex=base.data
 for(let Z=floor((c.ez-reach)/2);Z<(c.ez+reach)/2;Z++)
 for(let X=floor((c.ex-reach)/2);X<(c.ex+reach)/2;X++){
   let seed=X*61757+Z*1597
   const x=X*2+rand(seed++)*2,z=Z*2+rand(seed++)*2,idx=g.index(x,z)
   if(x<0||x>=9216||z<0||z>=6144||g.wet[idx])continue
   const y=g.height(x,z),dx=x-c.ex,dy=y-c.ey,dz=z-c.ez
   const depth=c.fx*dx-c.k*dy+c.fz*dz
   if(depth<1||depth>reach||abs(dx*c.cx+dz*c.cz)>depth*c.rx+4||abs(dx*c.ux+dz*c.uz+dy*c.l)>depth*c.ry+4)continue
   const key=idx*4,r=tex[key]/255,b=tex[key+1]/255,k=tex[key+2]/255
   const cliff=abs(g.height(x+2,z)-y)+abs(g.height(x,z-2)-y)>.94
   if(cliff||b-k<.094||rand(seed++)<.042){
     if(rand(seed++)>(cliff?.42:.155)||b>.82)continue
     const rad=(cliff?1.34:.39)*(.23+rand(seed++)**2),m=rad*(.47+rand(seed++)*.8),f=.28+rand(seed++)*.26
     const rot=rand(seed++)*6.28
     for(let q=0;q<5;q++){
      const a=rot+q*1.257,h=a+1.257
      const val=f*(.75+.32*sin(a+4.18)),R=val*1.04,G=val,B=val*.9
      const u=x+rad*cos(a),w=z+rad*sin(a),u2=x+rad*cos(h),w2=z+rad*sin(h)
      v(u,y-.43*m,w,R*.6,G*.6,B*.6);v(u2,y-.43*m,w2,R*.6,G*.6,B*.6);v(x+.21*rad,y+m,z-.13*rad,R,G,B)
     }
   }else if(depth<92){
     let side=rand(seed++)*6.28
     let t=.15+.36*rand(seed++),flower=rand(seed++)<.073
     for(let a=0;a<8;a++){
      side+=2.4
      const L=rand(seed++)*.67,px=x+L*cos(side),pz=z+L*sin(side)
      const floorY=g.height(px,pz)-.055,h=t*(.4+rand(seed++)),s=sin(side)*.078,u=cos(side)*.078
      v(px+s,floorY,pz-u,r*.64,b*.67,k*.47);v(px-s,floorY,pz+u,r*.64,b*.67,k*.47)
      v(px+u*1.68,floorY+h,pz+s*1.8,r*1.23,b*1.22,k*1.07,.059)
      if(flower&&a<3){
       let j=px+u*1.68,l=pz+s*1.8
       v(j-.071,floorY+h,l,1,.76,.18,.059);v(j+.071,floorY+h,l,1,.88,.57,.059);v(j,floorY+h+.106,l+.072,1,.94,.83,.059)
      }
     }
   }
 }
 return i
}






