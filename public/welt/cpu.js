import {W,H,visible,geometry,elements,grove,rand,smooth,mix,clamp,abs,min,max,ceil,round,floor,reflect} from './world.js'

// Perspective depth prepass. Reconstruct the ground point for each covered pixel
// so the visible terrain can use one texture lookup regardless of overdraw.
function triangle(D,w,h,v,a,b,c,pix=null,R=0,G=0,B=0,mat=255){
 const x=v[a],y=v[a+1],z=v[a+2],x1=v[b],y1=v[b+1],z1=v[b+2],x2=v[c],y2=v[c+1],z2=v[c+2]
 if(z<=0||z1<=0||z2<=0)return
 const l=max(0,ceil(min(x,x1,x2))),r=min(w-1,floor(max(x,x1,x2)))
 const u=max(0,ceil(min(y,y1,y2))),d=min(h-1,floor(max(y,y1,y2)))
 if(l>r||u>d)return
 const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-dy*ex
 if(abs(det)<.00001)return
 const inv=1/det,k=ey*inv,n=-dy*inv
 for(let j=u;j<=d;j++){
   let f=((l-x)*ey-(j-y)*ex)*inv,g=((j-y)*dx-(l-x)*dy)*inv
   for(let i=l+j*w,end=r+j*w;i<=end;i++,f+=k,g+=n){
    if(f<-.00001||g<-.00001||f+g>1.00001)continue
    const depth=z+f*(z1-z)+g*(z2-z)
    if(depth>D[i]){D[i]=depth;if(pix){pix[4*i]=R;pix[4*i+1]=G;pix[4*i+2]=B;pix[4*i+3]=mat}}
   }
 }
}
function sample(T,p,u,v,c){
 const i=p+c
 return mix(mix(T[i],T[i+4],u),mix(T[i+12288],T[i+12292],u),v)
}
// Resolve the materials on the visible surface once per camera change.
// Use the alpha byte as a temporary material index for this opaque layer.
function surfaceLight(c,D,pixels,S,light){
 const {w,h,ex,ey,ez,cx,cz,fx,fz,k,l,ux,uz,focal}=c
 for(let j=0;j<h;j++){
  const ny=(h*.5-j)/focal,rayY=-k+l*ny
  let dx=fx+ny*ux-w*.5*cx/focal,dz=fz+ny*uz-w*.5*cz/focal
  for(let i=j*w,end=i+w;i<end;i++,dx+=cx/focal,dz+=cz/focal){
   const q=i*4,mat=pixels[q+3]
   if(mat===255)continue
   pixels[q+3]=255
   const d=1/D[i],x=ex+dx*d-4892,y=ey+rayY*d-193,z=ez+dz*d-3392
   const leaf=mat===8||mat===11
   const tx=(x+.63*z)*99,tz=(y+.34*z)*99
   const sample=S[4*((tx&511)+512*(tz&511))+1]-128
   const X=512+(x+.92*y)*7/2.6|0,Z=512+(z-.55*y)*7/2.6|0
   const shade=light?.[4*(Z*1024+X)+2]||0
   let f=(1+sample*(leaf?.0033:.0016))*(shade>(30.2+y)*2.65?.73:1)
   if(mat===2||mat===3||mat===6){
    const row=y*(mat===2?1.43:2.52)
    const col=(x+.88*z)*(mat===2?.73:1.55)+.5*(floor(row)&1)
    f*=.91+.2*rand(floor(row)*3701+floor(col))
    if(row-floor(row)<.12||col-floor(col)<.067)f*=1-.216*(1-smooth(88,240,d))
   }
   pixels[q]*=f*(leaf?.82:1.04);pixels[q+1]*=f*(leaf?.88:1);pixels[q+2]*=f*(leaf?.95:.97)
  }
 }
}
function models(c,data,D,pixels,S=null){
 if(!data)return
 const v=new Float32Array(9)
 const ranges=data.ranges||[0,data.length]
 for(let k=0;k<ranges.length;k+=2)for(let i=ranges[k];i<ranges[k+1];i+=21){
   let skip=false
   for(let j=0;j<3;j++){
     const p=i+7*j,dx=data[p]-c.ex,dy=data[p+1]-c.ey,dz=data[p+2]-c.ez
     const d=dx*c.fx-dy*c.k+dz*c.fz
     if(d<.8){skip=true;break}
     v[j*3]=c.w*.5+(dx*c.cx+dz*c.cz)*c.focal/d
     v[j*3+1]=c.h*.5-(dx*c.ux+dy*c.l+dz*c.uz)*c.focal/d
     v[j*3+2]=1/d
   }
   if(!skip){
     const shade=-data[i+6]
     if(shade>=8){
       triangle(D,c.w,c.h,v,0,3,6,pixels,(data[i+3]+data[i+10]+data[i+17])*85,(data[i+4]+data[i+11]+data[i+18])*85,(data[i+5]+data[i+12]+data[i+19])*85,S?shade:255)
     }else triangle(D,c.w,c.h,v,0,3,6,pixels,data[i+3]*255,data[i+4]*255,data[i+5]*255,S?shade:255)
   }
 }
 if(S)surfaceLight(c,D,pixels,S,data.shade)
 const eff=data.effects
 if(eff)for(let i=0;i<eff.length;i+=42){
   const smoke=eff[i+6],x=(eff[i]+eff[i+14])*.5,y=(eff[i+1]+eff[i+15])*.5,z=(eff[i+2]+eff[i+16])*.5
   const [u,v,d]=c.project(x,y,z)
   if(d<1.6)continue
   const w=Math.min(118,Math.hypot(x-eff[i],y-eff[i+1],z-eff[i+2])*.63*c.focal/d),h=w*(smoke?1:Math.max(.22,c.k)*.85)
   const left=max(0,ceil(u-w)),right=min(c.w-1,floor(u+w)),top=max(0,ceil(v-h)),bottom=min(c.h-1,floor(v+h))
   for(let j=top;j<=bottom;j++)for(let a=left;a<=right;a++){
    const k=j*c.w+a
    if((d-(smoke?0:.85))*D[k]>1)continue
    const weight=max(0,1-((u-a)/w)**2-((v-j)/h)**2)**2*eff[i+5]
    const q=4*k
    pixels[q]=mix(pixels[q],smoke?232:35,weight)
    pixels[q+1]=mix(pixels[q+1],smoke?219:28,weight)
    pixels[q+2]=mix(pixels[q+2],smoke?200:18,weight)
   }
 }
}
export function raster(g,textures){
 let terrainVersion=0,fixed=null,signature='',old=null
 let cache=new Map(),seq=0
 const T=textures.krone.data,M=textures.erde.data,S=textures.fels.data,O=textures.laube.data
 const mip=[O]
 for(let step=1;step<=5;step++){
  const w=1792>>step,h=896>>step,src=mip[step-1],dst=new Uint8ClampedArray(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let i=(y*2*w+x)*8,v=4*(y*w+x)
    for(let b=0;b<4;b++)dst[v+b]=(src[i+b]+src[i+b+4]+src[i+b+8*w]+src[i+b+8*w+4])*.25
  }
  mip.push(dst)
 }
 const buffers={}
 for(const n of [10,23]){
  const el=elements(n)
  buffers[n]={el,proj:new Float32Array(3*(n+3)**2)}
 }
 return function frame(cam,fast=false,objects=null){
  seq++
  if((g.applied||0)!==terrainVersion){terrainVersion=g.applied;cache.clear();fixed=null}
  const {w,h,cx,cz,ex,ey,ez,fx,fz,k,l,ux,uz,focal}=cam
  const [ox,,oz]=objects?.[2]?.center||[4892,193,3392]
  const sig=[w,h,ex,ey,ez,cx,cz,k].join()
  if(objects&&!fast&&fixed&&old===objects[0]&&sig===signature){
    const buffer=fixed.p.slice(),depth=fixed.d.slice()
    models(cam,objects[1],depth,buffer)
    return buffer
  }
  const pixels=new Uint8ClampedArray(w*h*4),D=new Float32Array(w*h)
  const n=fast?10:23,{el,proj:v}=buffers[n]
  const patches=visible(cam,g,fast?.64:.32)
  for(const [x,z,r] of patches){
    const id=[x,z,r,n].join('/')
    let patch=cache.get(id)
    if(!patch){
      patch={data:geometry(g,x,z,r,n)};cache.set(id,patch)
    }
    const a=patch.data
    patch.tick=seq
    for(let i=0,q=0;i<a.length;i+=4){
      const X=a[i]-ex,Y=a[i+1]-ey,Z=a[i+2]-ez
      const d=X*fx-Y*k+Z*fz,inv=d>.62?1/d:0
      v[q++]=w*.5+(X*cx+Z*cz)*inv*focal;v[q++]=h*.5-(X*ux+Y*l+Z*uz)*inv*focal;v[q++]=inv
    }
    for(let p=0;p<el.length;p+=3)triangle(D,w,h,v,el[p]*3,el[p+1]*3,el[p+2]*3)
  }
  if(cache.size>520)for(const [id,b] of cache)if(seq-b.tick>2)cache.delete(id)
  const haze=1/(3770+cam.d*1.93+cam.k**6*3.1*cam.d)
  const outer=smooth(.22,.91,k)
  for(let j=0;j<h;j++){
   const ny=(h*.5-j)/focal,rayY=-k+l*ny
   let dx=fx+ny*ux-w*.5*cx/focal,dz=fz+ny*uz-w*.5*cz/focal
   for(let i=j*w,end=i+w;i<end;i++,dx+=cx/focal,dz+=cz/focal){
    const q=i*4;pixels[q+3]=255
    if(!D[i]){
      if(outer>.95&&cam.d>6000){pixels[q]=20;pixels[q+1]=29;pixels[q+2]=31;continue}
      const blue=smooth(-.04,.47,rayY)
      pixels[q]=mix(198,74,blue);pixels[q+1]=mix(217,133,blue);pixels[q+2]=mix(227,181,blue);continue
    }
    const depth=1/D[i],x=ex+dx*depth,z=ez+dz*depth
    const edge=max(-x,-z,x-W,z-H)
    if(edge>0){
      const f=1-outer*smooth(1500,6500,cam.d)
      pixels[q]=20+175*f;pixels[q+1]=29+184*f;pixels[q+2]=31+193*f
      continue
    }
    const a=min(3070.99,x/3),b=min(2046.99,z/3),p=((a|0)+(b|0)*3072)*4
    let r,green,blue
    if(fast){
      const t=depth>670?T:M
      r=t[p];green=t[p+1];blue=t[p+2]
    }else{
      const u=a-(a|0),v=b-(b|0),t=depth>1210?T:M
      r=sample(t,p,u,v,0);green=sample(t,p,u,v,1);blue=sample(t,p,u,v,2)
      if(depth<1210&&depth>650){
       const m=smooth(650,1210,depth)
       r=mix(r,T[p],m);green=mix(green,T[p+1],m);blue=mix(blue,T[p+2],m)
      }
      if(depth<1700){
       const stone=abs(green-blue)<24&&blue<r+25
       const U=stone?x*.77+z*.43:x,V=stone?ey+depth*rayY+.25*x-.24*z:z
       const s0=(((U*14)&511)+512*((V*14)&511))*4,s1=(((U*68)&511)+512*((V*68)&511))*4
       const val=1+(((stone?S[s0+1]:S[s0])+(stone?S[s1+1]:S[s1+2]))-254)*(stone?.00165:.00095)
       r*=val;green*=val;blue*=val
       if(blue>r+22&&green>r+20){
         let wave=smooth(.14,.55,rayY+1)*.32+(S[s0]-127)*.00054
         r=mix(r,170,wave);green=mix(green,201,wave);blue=mix(blue,219,wave)
       }
      }
    }
    if(objects?.[2]&&abs(x-ox)<190&&abs(z-oz)<190){
      const offset=4*((512+(x-ox)*7/2.6|0)+(512+(z-oz)*7/2.6|0)*1024)
      const fleck=S[4*(((x*128)&511)+512*((z*128)&511))+1]-128
      const light=objects[2][offset]/255,dust=clamp(objects[2][offset+1]*(1+fleck*.0038)/255)
      const exposure=1+fleck*.0023
      r=mix(r,176*exposure,dust)*(1-.46*light);green=mix(green,146*exposure,dust)*(1-.395*light);blue=mix(blue,99*exposure,dust)*(1-.29*light)
    }
    const zf=depth*haze,fac=1/(1+zf*zf*(1+zf))
    pixels[q]=195+(r-195)*fac;pixels[q+1]=215+(green-215)*fac;pixels[q+2]=226+(blue-226)*fac
   }
  }
  const reach=1890
  if(cam.d<reach*1.6)grove(g,cam,reach,(x,y,z,H,pine,light,seed,d)=>{
    if(d<5||cam.d<42&&d<cam.d*.79&&abs((x-ex)*cx+(z-ez)*cz)<H*.34)return
    const X=x-ex,Y=y+H*.5-ey,Z=z-ez
    const size=H*1.26*focal/d
    const xx=w*.5+(X*cx+Z*cz)*focal/d-size*.5,yy=h*.5-(X*ux+Y*l+Z*uz)*focal/d-size*.5
    const x0=max(0,ceil(xx)),r=min(w-1,floor(xx+size)),y0=max(0,ceil(yy)),b=min(h-1,floor(yy+size))
    if(x0>r||y0>b)return
    const pitch=-Y/Math.sqrt(X*X+Y*Y+Z*Z),view=smooth(.16,.56,pitch)+smooth(.56,.82,pitch)+smooth(.82,.999,pitch)
    const angle=min(2,floor(view)),blend=view-angle
    const level=clamp(floor(Math.log2(224/size)),0,5),tex=mip[level],N=224>>level,ox=((pine?0:4)+floor(rand(seed+621)*4))*N,oy=angle*N
    const inv=1/d,f=clamp(light/(pine?201:252),.45,1.03),fog=min(1,(d*haze)**1.66)
    for(let j=y0;j<=b;j++){
     const ytex=(oy+min(N-1,((j-yy)*N/size)|0))*N*8
     for(let i=x0;i<=r;i++){
       let k=i+j*w;if(D[k]>inv)continue
       const t=4*(ytex+ox+min(N-1,((i-xx)*N/size)|0))
       const other=t+32*N*N,coverage=smooth(28,173,mix(tex[t+3],tex[other+3],blend))*(1-smooth(1120,1880,d));if(coverage<.04)continue
       D[k]=inv;k*=4
       pixels[k]=mix(pixels[k],mix(mix(tex[t],tex[other],blend)*f,195,fog),coverage);pixels[k+1]=mix(pixels[k+1],mix(mix(tex[t+1],tex[other+1],blend)*f,215,fog),coverage);pixels[k+2]=mix(pixels[k+2],mix(mix(tex[t+2],tex[other+2],blend)*f,226,fog),coverage)
     }
    }
  })
  if(objects){
   models(cam,objects[0],D,pixels,!fast&&cam.d<550?S:null)
   if(!fast){fixed={p:pixels.slice(),d:D.slice()};signature=sig;old=objects[0]}
   models(cam,objects[1],D,pixels)
  }
  return pixels
 }
}
