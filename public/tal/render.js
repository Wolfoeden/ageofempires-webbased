import {sin,cos,hypot,sqrt,abs,min,max,PI,atan2,floor,round,rng,clamp,smooth,ground,walkH} from './world.js'
export function camera(w,h){
 const pitch=.71,yaw=.265
 return {x:-.9,z:w<h?-3.2:-6.9,yaw,pitch,w,h,scale:max(h/92,w/130,Math.min(w/73,h/51.5)*Math.max(1,1.58-w/h*.62))}
}
export function axes(cam){
 const {x,z,yaw,pitch,scale:s,w,h}=cam,si=sin(yaw),co=cos(yaw),u=sin(pitch),v=cos(pitch)
 return [[co*s,0,-si*s,w*.5-s*(x*co-z*si)],[si*u*s,-v*s,co*u*s,h*.5-s*u*(x*si+z*co)+v*s*1.52],[si*v,u,co*v,-v*(x*si+z*co)]]
}
export const project=(cam,x,y,z)=>axes(cam).map(([a,b,c,d])=>a*x+b*y+c*z+d)
export function pick(g,c,u,v){
 const si=sin(c.yaw),co=cos(c.yaw),sp=sin(c.pitch),cp=cos(c.pitch),l=(u-c.w/2)/c.scale
 const p=y=>{
   const t=((v-c.h/2)/c.scale+cp*(y-1.52))/sp
   return {x:c.x+co*l+si*t,z:c.z-si*l+co*t}
 }
 let y=25,step=1
 for(let i=0;i<55;i++){
   const a=p(y),d=y-max(0,walkH(g,a.x,a.z))
   if(d<0){if(step<.018)return a;y+=step;step/=2}
   y-=step
 }
 return p(0)
}
// Static geometry is batched. One orthographic depth texture is shared by all camera angles.
const S=1536,sunX=.85,sunZ=-.43
export function shadeMap(meshes){
 const map=new Uint8Array(S*S),s=S/156
 for(const mesh of meshes){
   const f=mesh.data
   for(let i=0;i<mesh.n;i+=21){
     if(f[i+6]===4)continue
     const y=f[i+1],b=f[i+8]-y,c=f[i+15]-y
     const x=(f[i]+y*sunX+78)*s,z=(f[i+2]+y*sunZ+78)*s
     const dx=(f[i+7]-f[i]+b*sunX)*s,dz=(f[i+9]-f[i+2]+b*sunZ)*s
     const ex=(f[i+14]-f[i]+c*sunX)*s,ez=(f[i+16]-f[i+2]+c*sunZ)*s
     const A=dx*ez-ex*dz
     if(abs(A)<.035)continue
     const l=max(0,Math.ceil(x+min(0,dx,ex))),r=min(S-1,x+max(0,dx,ex))
     const t=max(0,Math.ceil(z+min(0,dz,ez))),d=min(S-1,z+max(0,dz,ez))
     for(let v=t;v<=d;v++)for(let u=l;u<=r;u++){
       const q=((u-x)*ez-(v-z)*ex)/A,o=((v-z)*dx-(u-x)*dz)/A
       if(q<0||o<0||q+o>1)continue
       const h=min(255,round((y+b*q+c*o+1)*8))
       if(h>map[v*S+u])map[v*S+u]=h
     }
   }
 }
 return map
}
const vertex=`attribute vec3 p,color;
attribute float mat;
uniform vec4 side,up,depth;
uniform float time;
varying vec3 world,paint;
varying float material,zoom;
void main(){
 vec3 a=p;
 if(mat==5.)a.x+=sin(time*1.3+p.z*.8+p.x*.18)*.037;
 world=a;material=mat;paint=color/255.;
 vec4 q=vec4(a,1.);
 zoom=dot(q,depth);
 gl_Position=vec4(dot(q,side),dot(q,up),-zoom*.005,1.);
}`
const fragment=`precision highp float;
varying vec3 world,paint;
varying float material,zoom;
uniform sampler2D shadows;
uniform float time,day;
float rnd(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(rnd(a),rnd(a+vec2(1.,0.)),u.x),mix(rnd(a+vec2(0.,1.)),rnd(a+1.),u.x),u.y);
}
void main(){
 vec2 xz=world.xz,st=(xz+world.y*vec2(.85,-.43)+78.)/156.+.5/1536.;
 vec3 c=paint;
 float sh=0.,h=(world.y+1.24)*8./255.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  float high=texture2D(shadows,st+vec2(float(i),float(j))*(1./1536.)).r;
  sh+=smoothstep(h,h+.011,high);
 }
 sh/=9.;
 vec2 uv=vec2(world.x+world.z,world.y);
 float grain=rnd(floor(gl_FragCoord.xy));
 if(material>3.5&&material<4.5){
  vec2 q=xz*vec2(1.7,7.)+vec2(time*.23,-time*1.1);
  float wave=noise(q+noise(xz+time*.34)*2.);
  c=mix(c,vec3(.64,.86,.81),smoothstep(.65,.94,wave)*.63);
  c+=(wave-.5)*.084;
 }else if(material>2.5&&material<3.5){
  c*=.81+.21*noise(xz*4.9)+.16*noise(xz*13.);
 }else if(material>.5&&material<2.5){
  vec2 t=uv*vec2(1.86,3.8);
  t.x+=floor(t.y)*.5;
  float m=step(fract(t.y),.08)+step(fract(t.x),.048);
  c*=.93+.14*rnd(floor(t))-m*.14;
 }else if(material>4.5)c*=.91+.2*noise((xz+world.y)*5.);
 c=c*mix(vec3(1.06,1.015,.965),vec3(.54,.62,.75),sh);
 c*=mix(vec3(.59,.68,.85),vec3(1.),day);
 c=mix(c,vec3(.73,.80,.79),smoothstep(8.,74.,-zoom)*.55);
 c+=(grain-.5)*.034;
 gl_FragColor=vec4(c,1.);
}`
function gpu(canvas,gl){
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.47,.59,.63,1)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
 for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST)
 const attrs=['p','color','mat'].map(k=>gl.getAttribLocation(program,k))
 const [side,up,depth,time,day]=['side','up','depth','time','day'].map(k=>gl.getUniformLocation(program,k))
 const store=new Map(),moving=gl.createBuffer()
 // Cache opaque color and depth together. Wind, cloth, water and moving actors
 // keep testing against the same terrain depth without repainting the town.
 const fast=!!gl.blitFramebuffer
 let cache=null,last='',epoch=0
 const release=()=>{if(cache)for(const o of cache){
   gl.deleteRenderbuffer(o.color);gl.deleteRenderbuffer(o.depth);gl.deleteFramebuffer(o.fb)
 }}
 function layer(w,h){
   const fb=gl.createFramebuffer()
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
   function attachment(format,where){
     const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r)
     gl.renderbufferStorage(gl.RENDERBUFFER,format,w,h)
     gl.framebufferRenderbuffer(gl.FRAMEBUFFER,where,gl.RENDERBUFFER,r);return r
   }
   const color=attachment(gl.RGBA8,gl.COLOR_ATTACHMENT0),depth=attachment(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT)
   return {fb,color,depth,w,h,ok:gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE}
 }
 function copy(a,b,w,h,bits){
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,a);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,b)
   gl.blitFramebuffer(0,0,w,h,0,0,w,h,bits,gl.NEAREST)
 }
 function layers(w,h){
   if(!fast)return false
   if(cache&&cache[0].w===w&&cache[0].h===h)return cache[0].ok&&cache[1].ok
   release();cache=[layer(w,h),layer(w,h)];last='';gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   return cache[0].ok&&cache[1].ok
 }
 function draw(buf,n){
   gl.bindBuffer(gl.ARRAY_BUFFER,buf)
   for(let i=0;i<3;i++){gl.enableVertexAttribArray(attrs[i]);gl.vertexAttribPointer(attrs[i],i===2?1:3,gl.FLOAT,false,28,i*12)}
   gl.drawArrays(gl.TRIANGLES,0,n/7)
 }
 return {
  scene(meshes,baked){
   for(const [m,b] of store)if(!meshes.includes(m)){gl.deleteBuffer(b);store.delete(m)}
   for(const m of meshes)if(!store.has(m)){
     const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b)
     gl.bufferData(gl.ARRAY_BUFFER,m.data.subarray(0,m.n),gl.STATIC_DRAW);store.set(m,b)
   }
   epoch++
   gl.texImage2D(gl.TEXTURE_2D,0,fast?gl.R8:gl.LUMINANCE,S,S,0,fast?gl.RED:gl.LUMINANCE,gl.UNSIGNED_BYTE,baked||shadeMap(meshes))
  },
  frame(cam,dynamic,t,light){
   const [a,b,c]=axes(cam)
   const w=canvas.width,h=canvas.height,clear=gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT
   const cached=layers(w,h),tag=[...a,...b,epoch,round(light*32)].join()
   gl.viewport(0,0,w,h)
   gl.uniform4fv(side,a.map((v,i)=>2*v/cam.w-(i===3?1:0)))
   gl.uniform4fv(up,b.map((v,i)=>-2*v/cam.h+(i===3?1:0)))
   gl.uniform4fv(depth,c);gl.uniform1f(time,t);gl.uniform1f(day,light)
   if(!cached||last!==tag){
     if(cached)gl.bindFramebuffer(gl.FRAMEBUFFER,cache[0].fb)
     gl.clear(clear)
     for(const [m,buf] of store)if(!m.water)draw(buf,m.n)
     last=tag
   }
   if(cached)copy(cache[0].fb,cache[1].fb,w,h,clear)
   for(const [m,buf] of store)if(m.water)draw(buf,m.n)
   gl.bindBuffer(gl.ARRAY_BUFFER,moving);gl.bufferData(gl.ARRAY_BUFFER,dynamic.array,gl.DYNAMIC_DRAW);draw(moving,dynamic.n)
   if(cached){copy(cache[1].fb,null,w,h,gl.COLOR_BUFFER_BIT);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  }
 }
}
// A depth-buffer renderer for devices where the browser has disabled hardware graphics.
// Reuse the terrain and its depth buffer until the viewpoint actually changes.
export function software(canvas){
 const ctx=canvas.getContext('2d',{alpha:false})
 let shadow,staticMesh=[],last='',pixels,zmap,still,stillZ
 let dirty=null,cols=0,previous=null,tile
 function flush(w,h){
   if(!dirty){ctx.putImageData(pixels,0,0);return}
   for(let i=0;i<dirty.length;i++){
     if(!dirty[i]&&!previous[i])continue
     const y=(i/cols|0)*64,x=(i%cols)*64,width=min(64,w-x),height=min(64,h-y)
     for(let j=0;j<height;j++){
       const start=4*((j+y)*w+x)
       tile.data.set(pixels.data.subarray(start,start+width*4),j*256)
     }
     ctx.putImageData(tile,x,y)
   }
   previous.set(dirty);dirty.fill(0)
 }
 function bindFrame(raw,depth,baked){
   const w=canvas.width,h=canvas.height
   pixels=ctx.createImageData(w,h);pixels.data.set(raw)
   still=raw;stillZ=depth;zmap=depth.slice()
   if(baked)shadow=baked
   tile=ctx.createImageData(64,64)
   cols=Math.ceil(w/64);dirty=new Uint8Array(cols*Math.ceil(h/64));previous=dirty.slice()
   ctx.putImageData(pixels,0,0)
 }
 function restore(w,h){
   for(let i=0;i<previous.length;i++)if(previous[i]){
    const x=(i%cols)*64,y=(i/cols|0)*64,d=min(64,w-x)
    for(let n=y*w+x,end=n+min(64,h-y)*w;n<end;n+=w){
     pixels.data.set(still.subarray(n*4,(n+d)*4),n*4);zmap.set(stillZ.subarray(n,n+d),n)
    }
   }
 }
 function paint(m,a,b,c,W,H,light){
  const f=m.data,pix=pixels.data
  for(let i=0;i<m.n;i+=21){
    const x=f[i],y=f[i+1],z=f[i+2]
    const ox=x*a[0]+y*a[1]+z*a[2]+a[3],oy=x*b[0]+y*b[1]+z*b[2]+b[3]
    const j=f[i+7]-x,k=f[i+8]-y,l=f[i+9]-z,P=f[i+14]-x,Q=f[i+15]-y,R=f[i+16]-z
    const u=j*a[0]+k*a[1]+l*a[2],v=j*b[0]+k*b[1]+l*b[2]
    const s=P*a[0]+Q*a[1]+R*a[2],t=P*b[0]+Q*b[1]+R*b[2],D=u*t-s*v
    if(abs(D)<.001)continue
    const left=max(0,Math.ceil(ox+min(0,u,s))),right=min(W-1,ox+max(0,u,s))
    if(left>right)continue
    const top=max(0,Math.ceil(oy+min(0,v,t))),bottom=min(H-1,oy+max(0,v,t))
    const col=f[i+3],gr=f[i+4],bl=f[i+5],mat=f[i+6]
    for(let py=top;py<=bottom;py++)for(let px=left;px<=right;px++){
     const A=((px-ox)*t-(py-oy)*s)/D,B=((py-oy)*u-(px-ox)*v)/D
     if(A<-.00001||B<-.00001||A+B>1.00001)continue
     const X=x+j*A+P*B,Y=y+k*A+Q*B,Z=z+l*A+R*B,dep=X*c[0]+Y*c[1]+Z*c[2]+c[3],idx=py*W+px
     if(dep<zmap[idx]-.00002)continue
     zmap[idx]=dep
     if(dirty)dirty[(py>>6)*cols+(px>>6)]=1
     const id=idx*4,u0=round((X+Y*sunX+78)*S/156),v0=round((Z+Y*sunZ+78)*S/156),a0=v0*S+u0,h=(Y+1.37)*8
     const sh=(Number(shadow[a0]>h)+Number(shadow[a0+1]>h)+Number(shadow[a0+S]>h))/3
     const haze=smooth((-dep-8)/66)*.55,p=((px*99371^py*51317^px*py*41)&255)/255-.5
     let tint=1+p*(mat===3||mat===5?.165:.071)
     if(mat===1||mat===2){
       const row=Y*3.8,q=(X+Z)*1.86+floor(row)*.5
       if(row-floor(row)<.08||q-floor(q)<.049)tint*=.83
     }
     if(mat===4)tint+=.12*sin(23*Z+X*3+sin(X*7)+p*2)+.18*p
     const bright=(1-haze)*tint
     pix[id]=(col+(f[i+10]-col)*A+(f[i+17]-col)*B)*(1.06-.52*sh)*bright*(.59+.41*light)+185*haze
     pix[id+1]=(gr+(f[i+11]-gr)*A+(f[i+18]-gr)*B)*(1.015-.395*sh)*bright*(.68+.32*light)+204*haze
     pix[id+2]=(bl+(f[i+12]-bl)*A+(f[i+19]-bl)*B)*(.965-.215*sh)*bright*(.85+.15*light)+202*haze
     pix[id+3]=255
    }
  }
 }
 return {
  software:true,bindFrame,
  animate(cam,m,light){
    const W=canvas.width,H=canvas.height,[a,b,c]=axes(cam)
    for(let i=0;i<4;i++){a[i]*=W/cam.w;b[i]*=H/cam.h}
    restore(W,H);paint(m,a,b,c,W,H,light);flush(W,H)
  },
  background(cam,W,H,light){
    const [a,b,c]=axes(cam)
    for(let i=0;i<4;i++){a[i]*=W/cam.w;b[i]*=H/cam.h}
    pixels={data:new Uint8ClampedArray(W*H*4)};pixels.data.fill(168)
    zmap=new Float32Array(W*H);zmap.fill(-1e5)
    for(const mesh of staticMesh)paint(mesh,a,b,c,W,H,light)
    return {raw:pixels.data,depth:zmap}
  },
  scene(meshes,baked){staticMesh=meshes;shadow=baked||shadeMap(meshes);last=''},
  frame(cam,m,t,light){
    const W=canvas.width,H=canvas.height,key=[cam.x,cam.z,cam.scale,cam.yaw,cam.pitch,W,H,round(light*15)].join()
    const [a,b,c]=axes(cam);for(let i=0;i<4;i++){a[i]*=W/cam.w;b[i]*=H/cam.h}
    if(key!==last){
      if(!pixels||pixels.width!==W||pixels.height!==H){
        pixels=ctx.createImageData(W,H);zmap=new Float32Array(W*H);stillZ=zmap.slice();still=pixels.data.slice()
      }
      last=key;zmap.fill(-1e5);pixels.data.fill(168)
      for(const mesh of staticMesh)paint(mesh,a,b,c,W,H,light)
      still.set(pixels.data);stillZ.set(zmap)
    }else{pixels.data.set(still);zmap.set(stillZ)}
    paint(m,a,b,c,W,H,light);ctx.putImageData(pixels,0,0)
  }
 }
}
export function renderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})||canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance'})
 return gl?gpu(canvas,gl):software(canvas)
}
