import {type Tool,type Stroke,stroke,along,digWidth,checkWorks,type Formation,formationLabel,formationPlan,centerOf,mounted,military,realms,allied,wallPlan,barrierKind,settlement,sample,STEP,relief,height,project,footprint,blocked,solid,snap,high,BASE,W,H,keep,stats,fit,dist,mid,maxHP,building,houses,place,labels,times,type Side,type State,type Point,type Entity,type Building,type Node} from './core';
const cloth=['#174cb9','#b22412','#167641','#bd810d'],shine=['#81caff','#ff8a61','#84ffa9','#ffdb52'],edge='#271d19',gold='#ffd77d';
type C=CanvasRenderingContext2D;
export type Drag={a:Point,b:Point};
function oval(c:C,x:number,y:number,w:number,h:number,fill:string,stroke='',n=1){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
  if(stroke){c.lineWidth=n;c.strokeStyle=stroke;c.stroke()}
}
function poly(c:C,p:number[],fill:string,stroke=edge,n=1.6){
  c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=n;c.stroke()}
}
function line(c:C,p:number[],color:string,n:number){poly(c,p,'',color,n)}
function bar(c:C,x:number,y:number,hp:number,max:number,s:number,w:number){
  c.fillStyle='#120f0eeb';c.fillRect(x-w/2-2,y-2,w+4,10);
  c.fillStyle=cloth[s];c.fillRect(x-w/2,y,w*hp/max,6);
  c.fillStyle=shine[s];c.fillRect(x-w/2,y,w*hp/max,2);
}
function pennant(c:C,x:number,y:number,s:number,t:number){
  line(c,[x,y+34,x,y-1],'#492f17',3);oval(c,x,y,3,3,gold,edge);
  const a=3*Math.sin(t*.3);
  poly(c,[x+1,y+3,x+14,y+3+a,x+35,y+7-a,x+15,y+17+a,x+1,y+18],cloth[s],edge,1);
  line(c,[x+2,y+5,x+15,y+5+a,x+31,y+7-a],shine[s],1.5);
}
function person(c:C,s:Side,k:'guard'|'bow'|'worker',walk:number,hit:number,axe=false){
  const guard=k==='guard',farmer=k==='worker',a=cloth[s];
  const boot=Math.sin(walk)*5;
  for(const d of [-1,1]){
    line(c,[d*5,-17,d*(5+boot),-3,d*(5+boot)+3,-3],edge,7);
    line(c,[d*5,-16,d*(5+boot),-6],'#845139',3.5);
  }
  c.translate(0,-Math.abs(boot)*.38);
  poly(c,[-9,-33,6,-34,11,-11,-13,-10],a);
  poly(c,[-11,-29,-5,-34,-2,-12,-15,-10],shine[s],'');
  line(c,[-9,-16,8,-17],edge,3);line(c,[-2,-16,1,-16],gold,3);
  oval(c,6,-37,8,9,'#db9862',edge,2);
  if(guard){
    poly(c,[-8,-31,-9,-42,-5,-48,5,-50,13,-46,16,-38,11,-28,3,-28,-1,-34],'#98a6b0');
    line(c,[2,-40,14,-40],edge,4);line(c,[-6,-43,1,-47,8,-46],'#fff4c9',3);
    poly(c,[-2,-49,-9,-52,-12,-47,-13,-56,-7,-58,1,-55,5,-50],a);
    oval(c,-8,-26,7,6,'#a6afb4',edge,1.8);
  }else if(farmer){
    poly(c,[-13,-39,-5,-44,-2,-49,7,-50,11,-45,19,-41,18,-38,-9,-36],'#dba04b');
    line(c,[-4,-44,11,-44],a,3);
  }else{
    poly(c,[-12,-31,-12,-44,-2,-52,9,-51,15,-44,4,-42,2,-33,-5,-28],a);
    line(c,[-11,-43,-3,-50,7,-49],shine[s],2.7);
    poly(c,[-12,-36,-16,-44,-18,-41,-11,-17,-8,-24],'#9c582e');
  }
  c.save();c.translate(8,-25);c.rotate(hit*.96);
  if(guard){
    poly(c,[4,3,11,-22,16,-27,15,-19,8,4],'#e1eff3');line(c,[1,0,13,3],gold,3);
  }else if(!farmer){
    c.strokeStyle='#4b2a1c';c.lineWidth=3.5;c.beginPath();c.arc(-6,-1,22,-1.15,1.15);c.stroke();
    line(c,[4,-21,-4-hit*6,0,4,19],'#fae8b3',1.25);
  }else{
    line(c,[6,11,10,-10],'#5b3321',3);
    if(axe)poly(c,[9,-10,17,-12,18,-5,9,-6],'#d5dee0');else line(c,[10,-9,16,-7,15,-2],'#eed177',2.8);
  }
  oval(c,5,3,4,4,'#e1a970',edge);c.restore();
  if(guard){
    poly(c,[-17,-25,0,-26,1,-13,-8,-6,-17,-13],a,gold,1.8);
    line(c,[-9,-22,-9,-12],gold,2);line(c,[-13,-19,-5,-19],gold,2);
  }else line(c,[-5,-26,6,-21],'#ce9763',4);
}
function arrow(c:C,a:Point,b:Point,age:number,high:number){
  if(age<0||age>4)return;
  const t=age/4,x=a.x+(b.x-a.x)*t,y=a.y-high+(b.y-a.y+high-23)*t-Math.sin(t*Math.PI)*29;
  if(age<3.6){
    c.save();c.translate(x,y);c.rotate(Math.atan2(b.y-a.y+high-23-Math.cos(t*Math.PI)*90,b.x-a.x));
    line(c,[-25,0,2,0],'#452816',3);line(c,[-23,-1,-1,-1],'#ffe8ac',1.5);poly(c,[4,0,-3,-3,-3,3],'#e8e8d5');c.restore();
  }else oval(c,x,y,9,7,'#ffec9288');
}
export type Cam={x:number,y:number,w:number,h:number,scale:number};
export type Scene={workersTab?:boolean,tool?:Tool|null,plan?:Stroke|null,formation?:Formation,anchor?:Point|null,chosen:number[],drag:Drag|null,mark:(Point&{start:number})|null,build:Building|null,hover:Point|null,rally:boolean,focus:number};
export function visible(g:State,s:Side,p:Point){
  return !g.opt.fog||g.winner!==null||dist(p,keep(g,s))<535||g.units.some(u=>u.side===s&&dist(u,p)<(u.kind==='tower'?450:310));
}
export type Art={back?:Backdrop,mini?:{tile:HTMLCanvasElement,key:string},rome:HTMLImageElement,battle?:ReturnType<typeof battleArt>,ground:HTMLImageElement,houses:HTMLImageElement,nodes:HTMLImageElement,rocks:HTMLImageElement,shops:HTMLImageElement,castle:HTMLImageElement,civ:HTMLImageElement,men:HTMLImageElement,land?:ReturnType<typeof createTerrain>};
const ready=(a:HTMLImageElement)=>a.complete&&a.naturalWidth;
function buffer(w:number,h:number){
  const el=document.createElement('canvas');el.width=w;el.height=h;return el;
}
// Rasterize columns of the simulation mesh. Local edits invalidate only the
// columns that changed, never the full continent. No texture readback per frame.
type Backdrop={tile:HTMLCanvasElement,x:number,y:number,scale:number,key:string};
const images=new WeakMap<HTMLImageElement,Map<number,HTMLCanvasElement>>();
function sprite(c:C,img:HTMLImageElement,x:number,y:number,w:number,h:number,left:number,top:number,width:number,height:number){
  if(!ready(img))return;
  const key=x*4096+y;
  let frames=images.get(img);
  if(!frames){frames=new Map();images.set(img,frames)}
  let frame=frames.get(key);
  if(!frame){
    const scale=Math.min(1,Math.max(128,Math.ceil(width*1.7))/w);
    frame=buffer(Math.ceil(w*scale),Math.ceil(h*scale));
    const q=frame.getContext('2d')!;q.imageSmoothingQuality='high';
    q.drawImage(img,x,y,w,h,0,0,frame.width,frame.height);frames.set(key,frame);
  }
  c.drawImage(frame,left,top,width,height);
}
type Motion=Point&{from:Point,to:Point,tick:number};
function between(positions:Map<number,Point>,u:Entity,t:number){
  let p=positions.get(u.id) as Motion|undefined;
  const n=Math.floor(t),f=t-n;
  if(!p||n-p.tick>3||dist(p,u)>70){
    p={x:u.x,y:u.y,tick:n,from:{x:u.x,y:u.y},to:{x:u.x,y:u.y}};
    positions.set(u.id,p);
  }
  if(n!==p.tick){p.from=p.to;p.to={x:u.x,y:u.y};p.tick=n}
  p.x=p.from.x+(p.to.x-p.from.x)*f;p.y=p.from.y+(p.to.y-p.from.y)*f;return p;
}
function createTerrain(g:State,img:HTMLImageElement){
  const w=Math.min(g.w,2112),h=Math.round(w*g.h/g.w);
  const el=buffer(w,h),tile=buffer(256,256),ctx=tile.getContext('2d')!;
  const ford=g.opt.map==='furt';
  for(const x of [-1,1])for(const y of [-1,1]){
    ctx.setTransform(x,0,0,y,128,128);
    ctx.drawImage(img,ford?536:616,ford?350:248,ford?181:282,168,0,0,128,128);
  }
  const pixels=ctx.getImageData(0,0,256,256).data;
  const land={el,tile,pixels,revision:-1,patch:{} as Record<number,number>,last:g};
  return land;
}
function shadeTerrain(g:State,land:ReturnType<typeof createTerrain>){
  const {el,pixels}=land,w=el.width,h=el.height;
  const patch=g.earth?.patch||{},rev=g.earth?.revision||0;
  if(land.revision===rev&&land.last===g)return;
  const m=relief(g),nx=m.nx,z=m.z,stone=m.stone,scale=w/g.w;
  let x0=0,x1=w;
  if(land.revision!==-1){
    x0=w;x1=0;
    const touch=(n:number)=>{const x=n%nx*STEP*scale;x0=Math.min(x0,Math.floor(x-STEP*scale*3));x1=Math.max(x1,Math.ceil(x+STEP*scale*3))};
    for(const k in patch)if(patch[k]!==land.patch[k])touch(+k);
    for(const k in land.patch)if(!(k in patch))touch(+k);
    x0=Math.max(0,x0);x1=Math.min(w,x1);
  }
  land.last=g;land.patch={...patch};land.revision=rev;
  if(x1<=x0)return;
  const ctx=el.getContext('2d')!,im=ctx.createImageData(x1-x0,h),data=im.data;
  const ford=g.opt.map==='furt';
  for(let px=x0;px<x1;px++){
    const x=px/scale,ix=Math.floor(x/STEP),f=x/STEP-ix;
    let py=0,previous=0,dx0=0,rock0=0,light0=1;
    const river=ford?Math.abs(x-mid(g)):500;
    for(let j=1;j<m.ny;j++){
      const n=j*nx+ix,next=z[n]+(z[n+1]-z[n])*f,y=j*STEP-next;
      const end=Math.min(h,Math.ceil(y*scale));
      const dx=((z[n+1]-z[n-1])*(1-f)+(z[n+2]-z[n])*f)/(2*STEP)||0,dy=(next-previous)/STEP;
      const rock=fit((stone[n]*(1-f)+stone[n+1]*f)*1.28+.32*(dx*dx+dy*dy)-.1,0,1);
      const light=fit(.94+(.71*dx+.64*dy)/(1+dx*dx+dy*dy)+.00092*next,.46,1.43);
      const count=Math.max(1,end-py),start=py;
      const cut=rev>0&&(n in patch||n+1 in patch||n-nx in patch||n+1-nx in patch);
      for(;py<end;py++){
        const d=(py-start)/count,k=((py*(x1-x0)+px-x0)<<2),index=(((py&255)<<8)+(px&255))*4;
        const lit=light0+(light-light0)*d,r=rock0+(rock-rock0)*d,lr=1-r;
        const grain=(((px*16807+py*32771)^(px*py*41))&255)/255-.5;
        const gray=(pixels[index]+pixels[index+1])*.5+grain*35+14*dx0;
        const warm=cut?.6:0;
        data[k]=(pixels[index]*lr+(gray+9)*r+grain*15+warm*27)*lit;
        data[k+1]=(pixels[index+1]*.92*lr+(gray-3)*r+grain*15-warm*14)*lit;
        data[k+2]=((pixels[index+2]+9)*lr+(gray-12)*r+grain*11+warm*5)*lit+(1.42-lit)*15;
        if(river<86){
          const wave=Math.sin(py*.17)*4+grain*9;
          if(river<70+wave){
            data[k]=33+grain*13+river*.37;data[k+1]=100+grain*20+river*.5;data[k+2]=120+grain*17+river*.31;
          }else if(river<78+wave){data[k]=168+grain*42;data[k+1]=148+grain*34;data[k+2]=91+grain*24}
        }
        data[k+3]=255;
      }
      previous=next;light0=light;rock0=rock;dx0=dx;
    }
  }
  ctx.putImageData(im,x0,0);
}
export function terrain(c:C,g:State,art:Art){
  if(!ready(art.ground)){c.fillStyle='#80913c';c.fillRect(0,0,g.w,g.h);return}
  const land=art.land??=createTerrain(g,art.ground);
  shadeTerrain(g,land);
  c.drawImage(land.el,0,0,g.w,g.h);
  const tr=c.getTransform();
  if(tr.a>.36){
    const l=fit(-tr.e/tr.a,0,g.w),top=fit(-tr.f/tr.d,0,g.h);
    c.save();c.globalAlpha=.16;c.fillStyle=c.createPattern(land.tile,'repeat')!;
    c.fillRect(l,top,Math.min(g.w-l,c.canvas.width/tr.a),Math.min(g.h-top,c.canvas.height/tr.d));c.restore();
  }
  if(g.opt.map==='furt')for(const f of g.flags){
    c.drawImage(art.ground,691,172,278,168,f.x-139,f.y-84,278,168);
  }
  if(tr.a<.2){
    for(const a of g.land)if(a.type===3)oval(c,a.x,a.y,a.r,a.r*.49,'#306d76');
    return;
  }
  for(const z of g.land){
    if(z.type!==3)continue;
    const px=tr.a*z.x+tr.e,py=tr.d*z.y+tr.f,pad=tr.a*z.r*1.6;
    if(px < -pad||py < -pad||px>c.canvas.width+pad||py>c.canvas.height+pad)continue;
    const w=z.r*2.35,h=w*.68,isRock=false;
    c.save();c.translate(z.x,z.y);if(z.flip)c.scale(-1,1);
    const shadow=c.createRadialGradient(0,0,0,0,0,z.r*1.35);
    shadow.addColorStop(0,'#163b22c9');shadow.addColorStop(1,'#28471e00');
    c.save();c.scale(1,.67);c.fillStyle=shadow;c.fillRect(-w,-w,w*2,w*2);c.restore();
    if(ready(art.rocks))sprite(c,art.rocks,z.type%2*768,Math.floor(z.type/2)*512,768,512,-w/2,-h*(isRock?.68:.49),w,h);
    else oval(c,0,0,z.r,z.r*.49,['#79776c','#7a7153','#c1bd54','#48888c'][z.type]);
    c.restore();
  }
}
// The same world coordinates seed grass tufts, flower patches and loose rock at every zoom.
function meadowDetail(c:C,g:State,cam:Cam){
  const gap=cam.scale<.67?216:135;
  for(let x=Math.floor(cam.x/gap)*gap;x<cam.x+cam.w+gap;x+=gap)for(let y=Math.floor(cam.y/gap)*gap;y<cam.y+cam.h+220;y+=gap){
    let seed=(Math.imul(x+1,258317)^Math.imul(y+1,751))>>>0;
    const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const a={x:x+r()*gap,y:y+r()*gap},z=height(g,a);
    if((g.opt.map==='furt'&&Math.abs(a.x-g.w/2)<114)||solid(g,a))continue;
    const flowers=r()>.82,slope=z>59;
    for(let n=0;n<6;n++){
      const u=a.x+(r()-.5)*95,v=a.y-z+(r()-.5)*46;
      if(slope&&n%2===0){
        const w=r()*7;poly(c,[u-w,v,u-2,v-w*.87,u+w,v-1,u+w*.45,v+2],'#51433196','');
        line(c,[u-w,v,u-2,v-w*.87,u+w,v-1],'#f4e3bf9e',1.25);
      }else{
        line(c,[u-3,v-4,u,v,u+2,v-6],'#283d1b59',1.15);
        line(c,[u,v,u-1,v-5],flowers&&n%3===0?'#ffe89ac4':'#d8dc8043',1.45);
      }
    }
  }
}
function deposit(c:C,n:Node,img:HTMLImageElement){
  c.save();c.translate(n.x,n.y);
  if(n.rich)c.scale(1.13,1.13);
  if(ready(img)){
    const r=[105,158,117,105][n.item];
      oval(c,4,0,r*.39,r*.123,'#38230f57');
      sprite(c,img,n.item%2*627,Math.floor(n.item/2)*627,627,627,-r/2,n.item===1?-130:-r*.74,r,r);
  }else if(n.item===1){
    for(let i=0;i<7;i++){
      const x=Math.sin(i*4.6)*45,y=(i-4)*9,h=60+i%3*13;
      oval(c,x+8,y,31,9,'#29230fb0');line(c,[x,y-30,x,y],'#583621',8);
      for(let j=0;j<3;j++){
        const w=30-j*5,v=y-j*18-9;
        poly(c,[x-w,v,x,v-h*.64,x+w,v,x+6,v-3,x+3,v+4],[ '#193f2e','#295436','#38673b'][j],'#193922',1.3);
        poly(c,[x-w+2,v-3,x,v-h*.64+3,x-5,v-13,x-8,v-16],['#506c34','#698038','#83a04a'][j],'');
      }
    }
  }else if(n.item===0){
    for(let i=0;i<14;i++){
      const x=Math.sin(i*3.4)*43,y=Math.cos(i*3.1)*12;
      oval(c,x,y,18,14,'#496425','#39411e');
      for(let j=0;j<4;j++)oval(c,x+Math.sin(j*3.5)*15,y+Math.cos(j*2.7)*8-5,3.8,3.4,'#e94a29','#803321');
    }
  }else{
    for(let i=0;i<11;i++){
      const x=Math.sin(i*4)*43,y=Math.floor(i/4)*11-10,r=13+i%4*3;
      poly(c,[x-r,y,x-r*.6,y-r*1.3,x+r*.35,y-r*1.62,x+r,y-4,x,y+5],'#6b6654','#4b493c');
      poly(c,[x-r,y-1,x-r*.6,y-r*1.3,x+r*.35,y-r*1.62,x+3,y-r*.64],n.item===2?'#e4b54a':'#d7d1be','');
      line(c,[x-r*.5,y-r*1.3,x+r*.23,y-r*1.48],n.item===2?'#fff097':'#e9ebdc',2.5);
    }
  }

  c.restore();
}
export const artSize:Record<Building,number>={house:123,mill:145,barracks:155,stable:155,forge:147,tower:151,range:145,works:167,wood:126,mine:135,market:152,farm:140,fort:209,town:182,church:164,wall:61,gate:83,field:192};
function foundation(c:C,x:number,y:number,w:number,h:number){
  c.save();c.translate(x,y);c.scale(w,h);
  const a=c.createRadialGradient(0,-.17,.23,0,-.17,1);
  a.addColorStop(0,'#2f1e0bbb');a.addColorStop(.51,'#48351c84');a.addColorStop(.76,'#7456345a');a.addColorStop(1,'#ae854900');
  c.fillStyle=a;c.fillRect(-1,-1.2,2,2.4);c.restore();
}
// Trace the top of a section along the same slope as its foundation.
function wallRise(g:State,p:Point,axis=.464){
  const x=21*Math.cos(axis),y=21*Math.sin(axis);
  return (height(g,{x:p.x+x,y:p.y+y})-height(g,{x:p.x-x,y:p.y-y}))/2;
}
function structure(c:C,k:Building,s:Side,t:number,art:Art,progress=1,east=false,axis=.464,rome=false,crop=0,rise=0){
  const i=houses.indexOf(k),n=i>=12?i-12+(east?3:0):i%6,r=artSize[k],img=i>=12?(rome?art.rome:art.civ):i>=6?art.shops:art.houses;
  if(k==='field'){
    poly(c,[-95,0,0,-48,95,0,0,48],'#71492f','#b98b51',3);
    const age=fit(crop/165,0,1);
    for(let i=0;i<14;i++){
      const x=-89+i*6.65,y=-(x+89)*.5;
      line(c,[x,y,x+87,y+43.5],'#472a1f',4.6);
      line(c,[x+1,y-1,x+88,y+42.5],'#ad7645',2);
      if(crop<8)continue;
      for(let j=0;j<20;j++){
        const a=x+j*4.4,b=y+j*2.2;
        const h=(6+Math.sin(j*89+i*17)*3)*age+3,d=Math.sin(t*.21+j*.2+i*.33)*1.5;
        line(c,[a,b,a+d-1,b-h],age>.78?'#dc992c':'#88a632',3);
        line(c,[a+1,b-2,a+d+2,b-h],age>.8?'#ffd770':'#c3ca54',1.8);
      }
    }
    return;
  }
  if(barrierKind(k)){
    const h=(k==='gate'?55:35)*(.44+.56*progress);
    const xEnd=Math.cos(axis)*21,yEnd=Math.sin(axis)*21-rise;
    const dx=Math.abs(xEnd),dy=Math.abs(yEnd),flip=xEnd*yEnd<0?-1:1;
    const stones=[[-dx-10,-dy-9],[-dx+10,-dy-9],[dx+10,dy-9],[dx+10,dy+9],[dx-10,dy+9],[-dx-10,-dy+9]];
    const corners=stones.map(([x,y])=>[x*flip,y]);
    c.save();c.globalAlpha*=.5+.5*progress;
    oval(c,6,3,Math.abs(dx)+14,Math.abs(dy)+10,'#24190d65');
    for(let i=0;i<6;i++){
      const [x,y]=corners[i],[a,b]=corners[(i+1)%6];
      if((a-x)*flip>=0)continue;
      poly(c,[x,y,a,b,a,b-h,x,y-h],(a-x)*(b-y)>0?east?'#b99058':'#968570':'#655846','#403428',.8);
      for(let j=1;j<h/7;j++){
        line(c,[x,y-j*7,a,b-j*7],'#46362996',1);
        for(let l=j%2?7:13;l<Math.abs(x-a);l+=14){
          const q=l/Math.abs(x-a),u=x+(a-x)*q,v=y+(b-y)*q-j*7;
          line(c,[u,v,u,v+7],'#38291f77',1);
        }
      }
    }
    poly(c,corners.flatMap(([x,y])=>[x,y-h]),'#cebd95','#4d3e2e',1);
    for(let i=-1;i<=1;i++){
      const x=dx*i*.71,y=dy*i*.71-h;
      poly(c,[x-5,y+2,x-5,y-6,x+4,y-6,x+4,y+2],'#947c61','#50432e',1);
      line(c,[x-5,y-6,x+4,y-6],'#eed8aa',3);
    }
    if(k==='gate'){
      const y=Math.abs(dy)+7;
      poly(c,[-11,y,-11,y-26,-7,y-32,0,y-35,8,y-32,11,y-26,11,y],'#382116','#ceba90',3);
      for(let x=-8;x<10;x+=4)line(c,[x,y-26,x,y],'#966037',2);
      pennant(c,-8,-h-33,s,t);
    }
    c.restore();return;
  }
  foundation(c,4,0,r*.56,r*.235);
  if(progress<1){
    for(const d of [-1,1])line(c,[r*.32*d,0,r*.32*d,-r*.66],'#74522c',6);
    line(c,[-r*.34,-3,r*.34,-r*.62,-r*.34,-r*.62,r*.34,-3],'#b88d55',5);
  }
  c.save();c.globalAlpha*=.28+.72*progress;
  if(ready(img))sprite(c,img,(n%3)*512,Math.floor(n/3)*512,512,512,-r/2,-r*.82,r,r);
  else poly(c,[-36,0,-36,-60,0,-85,36,-60,36,0],'#ceaf76');
  c.restore();
  if(progress===1)pennant(c,-r*.29,-r*.76,s,t);
  else{c.fillStyle='#241408';c.fillRect(-48,15,96,7);c.fillStyle='#ffd887';c.fillRect(-47,16,94*progress,5)}
}
function drawMobile(c:C,u:Entity,t:number,img:HTMLImageElement,rome:HTMLImageElement){
  const k=u.kind,s=u.side,walk=u.walk?t*1.22:0,hit=Math.max(0,1-(t-u.last)/4);
  c.save();c.scale(u.face,1);
  if(ready(img)){
    const special=k==='legion'||k==='priest'||k==='horse';
    const index=['worker','guard','bow','spear','horse','thane','rider','ram'].indexOf(k);
    const clip=special?[k==='horse'?1024:k==='priest'?512:0,k==='horse'?1536:k==='priest'?1024:512]:[[0,415],[456,824],[888,1303],[1355,1774],[0,424],[445,840],[844,1288],[1297,1774]][index];
    const h=special?(k==='horse'?91:72):[48,59,57,65,84,66,85,58][index],w=special?h:h*(clip[1]-clip[0])/(index===7?390:435);
    const ride=mounted(u),working=k==='worker'&&!u.walk&&(u.job>=0||u.site||u.plot);
    const stride=u.walk?Math.sin(walk*.81+u.id):0;
    const bob=Math.abs(stride)*(ride?4:2.4),lunge=Math.sin(hit*Math.PI);
    const action=working?Math.sin(t*.6+u.id):0;
    if(u.walk&&k!=='ram'){
      for(const d of [-1,1]){
        const ankle=d*(ride?15:5)+stride*d*(ride?10:5),lift=Math.max(0,d*stride)*4;
        line(c,[d*(ride?13:5),-h*.21,ankle,-5-lift,ankle+3,-5-lift],'#3f2a1c',ride?4:3);
      }
      const puff=(t*.15+u.id)%1;oval(c,-7-puff*19,-3-puff*6,5+7*puff,2+4*puff,'rgba(226,199,147,'+(.35-puff*.35)+')');
    }
    c.translate(lunge*8,-bob);c.rotate(.14*lunge+action*.16);
    const sy=special?512:index<4?0:index===7?508:432,sh=special?512:index<4?429:index===7?379:455;
    sprite(c,special?rome:img,clip[0],sy,clip[1]-clip[0],sh,-w/2,-h,w,h);
    if(lunge&&military(k)&&!['bow','rider','ram'].includes(k)){
      c.save();c.translate(10,-h*.46);c.rotate(lunge*1.6-.42);
      line(c,[0,3,4,-32],'#3d2c20',4);line(c,[1,-3,4,-32],'#eeeddd',2.4);
      line(c,[-5,-6,7,-5],gold,2.4);c.restore();
      if(lunge>.65)for(let i=0;i<5;i++)line(c,[33,-24,33+Math.cos(i*2.1)*lunge*9,-24+Math.sin(i*2.1)*lunge*10],'#ffdc84',1.3);
    }
    poly(c,[-9,2,0,6,9,2,0,0],cloth[u.side],shine[u.side],1.5);
    c.restore();return;
  }
  if(k==='ram'){
    for(let j=0;j<3;j++){line(c,[-32,-11-j*7,33,-11-j*7],'#4c3119',8);line(c,[-32,-13-j*7,33,-13-j*7],'#c39752',3)}
    line(c,[15,-24,42+hit*7,-24],'#504035',8);line(c,[42+hit*7,-28,42+hit*7,-20],'#c4c6bc',6);
    poly(c,[-38,-30,-24,-46,24,-46,38,-30],cloth[s],gold);
    for(const j of [-22,22]){oval(c,j,-8,10,10,'#70421d',edge,3);oval(c,j,-8,4,4,gold)}
  }else{
    if(k==='horse'){
      for(const d of [-1,1])for(const j of [1,-1]){const x=17*d+4*j;line(c,[x,-26,x+Math.sin(walk)*6*d*j,-3],'#392217',5)}
      oval(c,0,-26,26,13,'#884622',edge,2);poly(c,[12,-28,18,-54,23,-60,25,-52,32,-51,44,-37,40,-32,26,-37,22,-19],'#925330');
      line(c,[24,-48,32,-37,39,-42],'#e2ca92',2);line(c,[-19,-31,-30,-28,-36,-10],'#372219',6);c.translate(0,-23);
    }
    if(k==='worker')c.scale(.79,.79);
    if(k==='spear')c.scale(.93,.93);
    person(c,s,k==='bow'?'bow':k==='worker'?'worker':'guard',walk,k==='worker'&&!u.walk?Math.abs(Math.sin(t*.6)):hit,k==='worker'&&u.job!==0);
    if(k==='spear'||k==='horse'){
      c.rotate(hit*.7);line(c,[10,-8,31,-81],'#532f16',4);poly(c,[27,-77,35,-93,35,-75],'#dbe1da');
      poly(c,[29,-72,7,-73,26,-64],cloth[s],gold,1);
    }
  }
  c.restore();
}
function lattice(c:C,cam:Cam,g:State){
  const gap=cam.scale<.34?4:cam.scale<.54?2:1,step=gap*32;
  c.save();c.beginPath();
  for(const d of [1,-1]){
    const x0=cam.x,x1=x0+cam.w,offset=d>0?x1:x0;
    const start=Math.floor((cam.y-d*offset/2-16)/step)*step+16;
    for(let i=start;i<=start+cam.h+cam.w/2+step+208;i+=step){
      const stride=gap*32;
      for(let x=Math.floor(x0/stride)*stride,first=true;x<=x1+stride;x+=stride){
        const {y}=project(g,{x,y:i+d*x/2});
        if(first){c.moveTo(x,y);first=false}else c.lineTo(x,y);
      }
    }
  }
  c.strokeStyle='#28230566';c.lineWidth=2/cam.scale;c.stroke();
  c.strokeStyle='#fff9bf99';c.lineWidth=.9/cam.scale;c.stroke();c.restore();
}
function footing(c:C,k:Building,ok:boolean,g:State,a:Point){
  for(const {x,y} of footprint(k)){
    const pos=(dx:number,dy:number)=>dy+height(g,a)-height(g,{x:a.x+dx,y:a.y+dy});
    poly(c,[x-32,pos(x-32,y),x,pos(x,y-16),x+32,pos(x+32,y),x,pos(x,y+16)],ok?'#52e77780':'#f13c37a0',ok?'#c3ff8e':'#ffb299',1.8);
  }
}
function progressBar(c:C,g:State,s:Side,id:number,x:number,y:number){
  const q=g.p[s].queue.find(q=>q.base===id);
  if(!q)return;
  c.fillStyle='#21150c';c.fillRect(x-48,y,96,9);
  c.fillStyle='#ffcb59';c.fillRect(x-46,y+2,92*(1-q.left/q.total),5);
}
function solidNear(g:State,x:number,y:number){return solid(g,{x,y},12)||realms(g).some(s=>dist(keep(g,s),{x,y})<152)||g.nodes.some(n=>n.item!==1&&dist(n,{x,y})<82)}
export function draw(c:C,g:State,s:Side,ui:Scene,frac:number,now:number,positions:Map<number,Point>,cam:Cam,art:Art){
  const t=g.t+frac;
  if(g.opt.mode==='battle'){drawBattle(c,g,s,ui,t,now,positions,cam,art);return}
  const within=(a:Point)=>a.x>=cam.x-175&&a.x<=cam.x+cam.w+175&&a.y>=cam.y-110&&a.y<=cam.y+cam.h+370;
  c.lineJoin='round';c.lineCap='round';
  drawBackdrop(c,g,cam,art);
  if(g.opt.map==='furt')for(let j=0;j<90*g.opt.size;j++){
    const y=(j*439+t*1.1)%g.h;if(g.flags.some(f=>Math.abs(y-f.y)<55))continue;
    oval(c,mid(g)-6+Math.sin(j*51)*21,y,1.3+Math.sin(j+t*.23),1,'#e0fffc69');
  }
  if(ui.build||ui.tool==='level')lattice(c,cam,g);
  if(g.earth)for(const j of g.earth.sites){
    if(j.side!==s&&!visible(g,s,j.a))continue;
    const f=j.work/j.total,p=project(g,along(j,f));
    if(j.kind==='road')road(c,g,j,f);
    else outline(c,g,j,'#f1cb83',false);
    c.fillStyle='#241608';c.fillRect(p.x-39,p.y+23,78,7);
    c.fillStyle=gold;c.fillRect(p.x-37,p.y+25,74*f,3);
  }
  for(const f of g.flags){
    c.save();c.translate(f.x,project(g,f).y);
    oval(c,0,0,109,66,'#ffec9c19',f.owner===-1?'#fff5b0de':shine[f.owner],3);
    const color=f.owner<0?'#ffebae':cloth[f.owner];
    line(c,[0,3,0,-89],'#392a13',6);line(c,[-1,0,-1,-89],gold,2);
    poly(c,[2,-87,51,-81,35,-65,51,-51,2,-55],color,edge,2);oval(c,0,-90,5,5,gold,edge);
    if(f.control)bar(c,0,19,Math.abs(f.control),45,f.challenger??(f.control>0?0:1),90);
    c.restore();
  }
  for(const team of realms(g)){
    const b=keep(g,team),p=g.p[team];
    if(!within(b)||p.out)continue;
    const stage=p.age>=3,r=stage?(p.age===4?272:246):(p.age===2?281:257);
    foundation(c,b.x+6,b.y+2,r*.57,58);
    if(ready(art.civ)){
      const size=201+14*p.age;
      sprite(c,p.civ==='rom'?art.rome:art.civ,0,p.civ==='perser'?512:0,512,512,b.x-size/2,b.y-size*.81,size,size);
      pennant(c,b.x-size*.28,b.y-size*.739,team,t);
    }else if(ready(art.castle))c.drawImage(art.castle,(team%2)*627,stage?553:0,627,stage?701:545,b.x-r/2,b.y-r*.73,r,r*.91);
    else poly(c,[b.x-75,b.y,b.x-75,b.y-101,b.x,b.y-159,b.x+75,b.y-101,b.x+75,b.y],cloth[team],gold);
    if(team===s){
      if(ui.focus===-1)oval(c,b.x,b.y,143,72,'#f9ea9628','#fff5a9',3);
      progressBar(c,g,s,0,b.x,b.y-209);
    }
    c.save();c.translate(b.x,b.y-238);
    poly(c,[-90,0,-80,-16,80,-16,90,0,80,16,-80,16],'#251509f4','#e4bd74',2);
    c.fillStyle='#ffedc9';c.font='bold 20px Georgia,serif';c.textAlign='center';
    c.fillText((team===s?'Du':allied(g,s,team)?'Allianz':'Gegner')+'  ·  '+p.hp,0,6);bar(c,0,16,p.hp,maxHP(p),team,147);c.restore();
    if(p.hp<BASE*.5)for(let j=0;j<12;j++){const v=(t*.035+j*.13)%1;oval(c,b.x+42*Math.sin(j*5)+v*30,b.y-85-v*120,7+14*v,10+12*v,'rgba(49,39,31,'+(.61-v*.6)+')')}
  }
  if(g.opt.fog&&g.winner===null){
    const mask=new Path2D();mask.rect(0,0,g.w,g.h);
    // Clip each circular opening independently; overlapping sight ranges form a union.
    c.save();
    for(const raw of [keep(g,s),...g.units.filter(u=>u.side===s)]){
      const u={...raw,...project(g,raw)};
      const r='kind' in u?u.kind==='tower'?450:310:535;
      if(u.x+r<cam.x||u.x-r>cam.x+cam.w||u.y+r<cam.y||u.y-r>cam.y+cam.h)continue;
      const p=new Path2D(mask);p.moveTo(u.x+r,u.y);p.arc(u.x,u.y,r,0,Math.PI*2);c.clip(p,'evenodd');
    }
    c.fillStyle='#151b28ac';c.fillRect(0,0,g.w,g.h);c.restore();
  }
  const onScreen=g.units.filter(u=>within(u)&&(u.side===s||visible(g,s,u))).sort((a,b)=>Number(b.kind==='field')-Number(a.kind==='field')||project(g,a).y-project(g,b).y);
  for(const u of onScreen){
    const chosen=ui.chosen.includes(u.id)||ui.focus===u.id,k=u.kind;
    const at=building(k)?u:between(positions,u,t);
    c.save();c.translate(at.x,project(g,at).y);
    if(chosen&&u.goal&&ui.chosen.length<14&&!u.retort){
      c.save();c.setLineDash([6,9]);line(c,[0,0,u.goal.x-u.x,project(g,u.goal).y-project(g,u).y],'#fffbd079',2);c.restore();
    }
    if(!building(k))oval(c,5,0,20,7,'#2f211994');
    if(chosen)oval(c,0,0,stats[k].r+9,stats[k].r*.57+4,'#f9ea9628','#fff5a9',3);
    if(u.born&&t-u.born<17)oval(c,0,0,23+(t-u.born),10+(t-u.born)*.36,'#fffa8a42',gold,2);
    if(chosen&&high(g,u)){c.fillStyle='#fff6b8';c.font='bold 17px Georgia';c.fillText('▲',24,-40)}
    if(chosen&&['wood','mine','mill','tower','town','church','fort'].includes(k))oval(c,0,0,k==='town'?405:k==='fort'?335:k==='tower'?255:290,k==='town'?405:k==='fort'?335:k==='tower'?255:290,'#ffd9780d','#ffec9699',2);
    if(building(k)){
      structure(c,k,u.side,t,art,1-u.left/(times[k]*10),g.p[u.side].civ==='perser',u.axis,g.p[u.side].civ==='rom',u.crop,barrierKind(k)?wallRise(g,u,u.axis):0);
      if(k==='town'&&!u.left){
        c.fillStyle='#2c1809e8';c.fillRect(-28,17,56,20);
        c.textAlign='center';c.font='bold 14px Georgia';c.fillStyle=gold;c.fillText('◆'.repeat(settlement(g,u).level),0,32);
      }
      if(u.side===s)progressBar(c,g,s,u.id,0,-artSize[k]*.86+11);
    }
    else drawMobile(c,u,t,art.men,art.rome);
    if(u.retort){
      const size=6;
      line(c,[-size,-69,size,-57],'#ffcc7c',2.4);line(c,[size,-69,-size,-57],'#ffcc7c',2.4);
    }
    if(u.site&&!u.walk&&!u.retort&&g.earth?.sites.some(j=>j.id===u.site)){
      c.save();c.scale(u.face,1);
      const swing=Math.sin(t*.92+u.id),rise=11*(1+swing);
      line(c,[6,-25,19,-6-rise],'#6b401f',3);poly(c,[15,-6-rise,24,-6-rise,22,0-rise,18,0-rise],'#b4b1a2',edge,1);
      for(let j=0;j<4;j++){
        const f=(t*.15+.25*j)%1;
        oval(c,18+f*(14+j*3),-5-f*(1-f)*56,2,2,'#674526');
      }
      c.restore();
    }
    if(u.healed&&t-u.healed<9){
      const f=(t-u.healed)/9;c.globalAlpha=1-f;
      oval(c,0,0,18+f*20,7+f*10,'#abffe346','#cbffc1',2);
      const y=-56-f*30;line(c,[-6,y,6,y],'#afff8a',4);line(c,[0,y-6,0,y+6],'#afff8a',4);c.globalAlpha=1;
    }
    if(chosen||u.hp<stats[k].life)bar(c,0,building(k)?-artSize[k]*.86:k==='worker'?-52:k==='horse'?-103:-79,u.hp,stats[k].life,u.side,building(k)?82:40);
    c.restore();
  }
  for(const u of onScreen)if(u.shot&&(['bow','tower','fort','town','rider'].includes(u.kind)))arrow(c,project(g,u),project(g,u.shot),t-u.last,u.kind==='bow'?28:64);
  for(const side of realms(g)){const p=g.p[side];if(p.shot)arrow(c,keep(g,side),project(g,p.shot),t-p.last,101)}
  const source=g.units.find(u=>u.id===ui.focus&&u.side===s&&building(u.kind));
  const flag=source?source.rally:ui.focus===-1?g.p[s].rally:null,rally=flag&&project(g,flag);
  if(rally){oval(c,rally.x,rally.y,21,8,'#ffffbb66',gold);pennant(c,rally.x,rally.y-34,s,t)}
  if(ui.tool){
    const q=ui.plan||(ui.hover&&stroke(g,ui.tool,ui.hover));
    if(q)outline(c,g,q,checkWorks(g,s,q)&&!(q.kind==='road'&&dist(q.a,q.b)<35)?'#ff8365':'#eaffad',true);
  }
  if(!ui.tool&&!ui.build&&ui.chosen.length>1)previewGroup(c,g,ui,cam);
  if(ui.drag){const a=project(g,ui.drag.a),b=project(g,ui.drag.b);c.fillStyle='#ffefaf33';c.strokeStyle='#fff9d8';c.lineWidth=2;c.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y)}
  if(ui.mark&&now-ui.mark.start<700){
    const v=(now-ui.mark.start)/700;c.globalAlpha=1-v;oval(c,ui.mark.x,project(g,ui.mark).y,15+v*38,8+v*20,'#fff47969','#fff9c9',4);c.globalAlpha=1;
  }
  if(ui.build&&ui.hover){
    const k=ui.build,a=snap(ui.hover);
    if(k==='wall'&&ui.anchor){
      const line=wallPlan(g,s,ui.anchor,a),enough=g.p[s].stock[3]>=line.length*12;
      for(const pos of line){
        const valid=enough&&!place(g,k,pos);
        c.save();c.translate(pos.x,project(g,pos).y);
        footing(c,k,valid,g,pos);c.globalAlpha=valid?.8:.34;
        structure(c,k,s,t,art,1,g.p[s].civ==='perser',pos.axis,false,0,wallRise(g,pos,pos.axis));c.restore();
      }
      return;
    }
    const valid=!place(g,k,a)&&!blocked(g,s,k);
    c.save();c.translate(a.x,project(g,a).y);
    if(['tower','wood','mine','mill','farm','town','church','fort'].includes(k)){
      const radius=k==='town'?405:k==='fort'?335:k==='tower'?255:290;oval(c,0,0,radius,radius,'#efe5ac28',gold);
    }
    footing(c,k,valid,g,a);
    c.globalAlpha=valid?.81:.48;structure(c,k,s,t,art,1,g.p[s].civ==='perser',undefined,g.p[s].civ==='rom',135);c.globalAlpha=1;
    oval(c,0,0,6,4,valid?'#caff8c':'#ff7461',edge,1);
    c.restore();
  }
}
export function minimap(c:C,g:State,s:Side,cam:Cam,art:Art){
  const scale=c.canvas.width/g.w;
  const key=groundKey(g,art);
  if(art.mini?.key!==key){
    const tile=buffer(c.canvas.width,c.canvas.height),q=tile.getContext('2d')!;
    q.setTransform(scale,0,0,scale,0,0);terrain(q,g,art);drawPaths(q,g);
    q.resetTransform();q.fillStyle='#2a1e106e';q.fillRect(0,0,tile.width,tile.height);
    for(const n of g.nodes)if(!n.felled)oval(q,n.x*scale,project(g,n).y*scale,g.opt.size>5?1.5:3,g.opt.size>5?1.5:3,['#f5c46b','#8bcf4e','#ffde57','#dddace'][n.item]);
    art.mini={tile,key};
  }
  c.resetTransform();c.drawImage(art.mini.tile,0,0);
  for(const u of g.units)if(u.side===s||visible(g,s,u)){
    const r=building(u.kind)?5:3;c.fillStyle=shine[u.side];c.fillRect(u.x*scale-r,project(g,u).y*scale-r,2*r,2*r)
  }
  for(const f of g.flags)oval(c,f.x*scale,project(g,f).y*scale,7,7,f.owner===-1?gold:cloth[f.owner],'white',2);
  for(const team of realms(g)){if(g.p[team].out)continue;const b=keep(g,team);oval(c,b.x*scale,b.y*scale,10,10,cloth[team],'#ffe39e',3)}
  c.strokeStyle='white';c.lineWidth=3;c.strokeRect(cam.x*scale+1.5,cam.y*scale+1.5,cam.w*scale-3,cam.h*scale-3);
}

const accents=['#84f7dc','#ff7165','#c1ef62','#ffce68'];
function battleArt(g:State){
  let seed=(g.seed??1)>>>0;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const a=buffer(g.w,g.h),c=a.getContext('2d')!;
  c.fillStyle='#b18657';c.fillRect(0,0,g.w,g.h);
  for(const [scale,opacity] of [[230,.29],[92,.17],[29,.18],[10,.18],[4,.22],[1,.3]]){
    const w=Math.ceil(g.w/scale),h=Math.ceil(g.h/scale),noise=buffer(w,h),ctx=noise.getContext('2d')!,im=ctx.createImageData(w,h);
    for(let i=0;i<im.data.length;i+=4){
      const k=rand()-.5,j=rand()-.5;
      im.data[i]=177+144*k+17*j;im.data[i+1]=134+116*k+20*j;im.data[i+2]=85+92*k;im.data[i+3]=255;
    }
    ctx.putImageData(im,0,0);c.globalAlpha=opacity;c.drawImage(noise,0,0,g.w,g.h);
  }
  c.globalAlpha=1;
  for(let i=0;i<5500;i++){
    const x=rand()*g.w,y=rand()*g.h,r=1+rand()*2.2;
    oval(c,x,y,r,r*.75,'#40281766');oval(c,x-.7,y-.9,r*.73,r*.5,'#f3d9a95c');
  }
  for(let i=0;i<116;i++){
    const x=rand()*g.w,y=rand()*g.h;
    if(x>365&&x<g.w-365&&y>310&&y<g.h-310)continue;
    for(let j=0;j<20;j++){
      const X=x+(rand()-.5)*140,Y=y+(rand()-.5)*125,r=rand()*20+5;
      oval(c,X+r*.6,Y+r*.55,r*1.1,r*.97,'#331e0f62');
      for(let k=0;k<15;k++){
        const xx=X+(rand()-.5)*r*1.6,yy=Y+(rand()-.5)*r*1.6;
        oval(c,xx,yy,.46*r,.45*r,['#403c1ffe','#63542a','#726229','#524520','#817136'][k%5]);
        oval(c,xx-2,yy-3,.29*r,.27*r,'#c7ae4c4a');
      }
    }
  }
  const stamps=realms(g).map(s=>Array.from({length:6},(_,frame)=>{
    const horse=frame>=3,n=horse?16:20,sprite=buffer(128,128),p=sprite.getContext('2d')!;
    const kit=[['#153f3d','#096057','#2a2821'],['#7c2419','#bb2f1e','#481e15'],['#364417','#739934','#27341b'],['#9b6114','#ed9b27','#553014']][s];
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const X=(x+.17+rand()*.67)*128/n,Y=(y+.17+rand()*.67)*128/n;
      oval(p,X+2,Y+2.6,2.4,horse?3.9:2.6,'#25160be0');
      oval(p,X,Y,horse?3.4:2.8,horse?4.7:2.9,kit[Math.floor(rand()*kit.length)]);
      oval(p,X-.5,Y-1,1.52,1.39,rand()<.11?'#dbc6a0':kit[1]);
    }
    const medium=buffer(64,64);medium.getContext('2d')!.drawImage(sprite,0,0,64,64);
    const small=buffer(32,32);small.getContext('2d')!.drawImage(medium,0,0,32,32);
    return {sprite,medium,small};
  }));
  return {a,stamps};
}
function previewGroup(c:C,g:State,ui:Scene,cam:Cam){
  if(!ui.hover||ui.drag||!ui.chosen.length)return;
  const selected=new Set(ui.chosen),list=g.units.filter(u=>selected.has(u.id)&&military(u.kind));
  if(!list.length||dist(ui.hover,centerOf(list))<55)return;
  const battle=g.opt.mode==='battle';
  for(const {at,route} of formationPlan(g,list,ui.hover,ui.formation||'block')){
    const p=project(g,at),r=fit(2.5/cam.scale,3,battle?9:6);
    oval(c,p.x,p.y,r,r,'#fffae99c','#27261766');
    if(route.length){
      const q=project(g,route[0]);oval(c,q.x,q.y,r*.55,r*.55,'#fbedd991');
    }
  }
}
function drawBattle(c:C,g:State,s:Side,ui:Scene,t:number,now:number,positions:Map<number,Point>,cam:Cam,art:Art){
  const {a,stamps}=art.battle??=battleArt(g);
  for(let i=Math.floor(cam.x/g.w);i<=Math.floor((cam.x+cam.w)/g.w);i++){
    for(let j=Math.floor(cam.y/g.h);j<=Math.floor((cam.y+cam.h)/g.h);j++){
      c.save();c.translate((i+(i&1))*g.w,(j+(j&1))*g.h);
      c.scale(i%2?-1:1,j%2?-1:1);c.drawImage(a,0,0);c.restore();
    }
  }
  c.lineJoin='round';
  const chosen=new Set(ui.chosen);
  for(const v of g.units){
    const p=between(positions,v,t);
    const horse=mounted(v),moving=v.walk||t-v.last<5,size=38*Math.sqrt(v.hp/(horse?256:400));
    const theta=v.heading||0,w=Math.max(9,size);
    const frame=(moving?Math.floor(t*.38+v.id):v.id)%3+(horse?3:0);
    c.save();c.translate(p.x,p.y);
    if(moving){
      const z=(v.id*.31+t*.12)%1,r=(horse?27:18)*z;
      oval(c,-Math.cos(theta)*(w*.5+r),-Math.sin(theta)*(w*.5+r),r+7,r+6,'rgba(250,220,166,'+(.3*(1-z))+')');
    }
    c.rotate(theta+Math.PI*.5);
    const pic=stamps[v.side][frame];
    c.fillStyle=['#07372fa0','#862112ac','#335e19b0','#9c6516a8'][v.side];c.fillRect(-w*.5,-w*.5,w,w);
    c.drawImage(w*cam.scale<=33?pic.small:w*cam.scale<50?pic.medium:pic.sprite,-w*.5,-w*.5,w,w);
    if(chosen.has(v.id)){
      c.fillStyle=accents[v.side]+'38';c.fillRect(-w/2,-w/2,w,w);
      line(c,[-w*.22,-w*.4,w*.22,-w*.4],accents[v.side],2.7);
    }
    c.restore();
    if(v.shot&&t-v.last<5){
      const f=(t-v.last)*.2;
      if(v.kind==='bow'){
        const x=v.shot.x-p.x,y=v.shot.y-p.y;
        for(let i=-1;i<=1;i++)line(c,[p.x+x*f+i*9,p.y+y*f,p.x+x*(f-.085)+i*9,p.y+y*(f-.085)],'#fff0d6b3',1.8);
      }else oval(c,(p.x+v.shot.x)/2,(p.y+v.shot.y)/2,4+10*f,4+9*f,'rgba(251,218,156,'+(.8-.8*f)+')');
    }
  }
  previewGroup(c,g,ui,cam);
  const z=cam.scale,width=cam.w*z,h=cam.h*z,small=width<640;
  c.save();c.translate(cam.x,cam.y);c.scale(1/z,1/z);
  function label(list:Entity[],name:string,dir:number,up:number){
    if(!list.length)return;
    const p=centerOf(list),x=(p.x-cam.x)*z,y=(p.y-cam.y)*z;
    if(x<8||x>width-8||y<60||y>h-60)return;
    const color=accents[list[0].side];
    const w=name.length*(small?6.2:7.6)+15,bx=fit(x+(dir>0?32:-32-w),7,width-w-7),by=fit(y+up*(small?36:55),70,h-70);
    c.fillStyle='#131812e5';c.fillRect(bx,by-11,w,21);
    c.font=(small?'10':'12')+'px monospace';c.textAlign='center';c.fillStyle=color;c.fillText(name,bx+w*.5,by+4);
    line(c,[x+dir*6,y+up*6,bx+(dir>0?0:w),by],color,1.2);
    for(const i of [-1,1])for(const j of [-1,1])line(c,[x+i*3,y+j*7,x+i*7,y+j*7,x+i*7,y+j*3],color,1.5);
  }
  const my=g.units.filter(u=>u.side===s);
  if(!chosen.size){
    const foe=g.units.filter(u=>!allied(g,s,u.side));
    label(my.filter(u=>!u.wing),'ZENTRUM',1,-1);
    if(!small)label(my.filter(u=>u.wing===-1),'REITEREI',-1,-1);
    if(g.p.length===2)label(foe,'GEGNER',-1,1);
  }else label(my.filter(u=>chosen.has(u.id)),formationLabel[ui.formation||'block'].toUpperCase(),1,-1);
  for(let i=-4;i<=4;i++)for(const d of [0,width]){
    const y=h/2+i*34;if(y<120||y>h-125)continue;
    line(c,[d,y,d+(d?-1:1)*(i%4?7:17),y],'#fff4d69e',1);
  }
  c.restore();
  if(ui.drag){const {a,b}=ui.drag;c.fillStyle='#e7ffe625';c.strokeStyle='#edfff1';c.lineWidth=1/z;c.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y)}
  if(ui.mark&&now-ui.mark.start<840)oval(c,ui.mark.x,ui.mark.y,44,44,'#ffffff25',accents[s],1.6/z);
}

function groundKey(g:State,art:Art){
  return [g.earth?.revision||0,g.earth?.roads.length||0,g.nodes.length,art.ground.naturalWidth,art.rocks.naturalWidth,art.nodes.naturalWidth].join('/');
}
function road(c:C,g:State,j:Stroke,progress=1){
  const n=Math.max(1,Math.ceil(dist(j.a,j.b)*progress/14)),pts:number[]=[];
  for(let i=0;i<=n;i++){
    const p=project(g,along(j,i*progress/n));pts.push(p.x,p.y);
  }
  c.save();c.lineJoin='round';c.lineCap='round';
  line(c,pts,'#54351759',37);line(c,pts,'#977348',31);line(c,pts,'#bb945f',25);
  c.setLineDash([2,10]);line(c,pts,'#79502b33',22);c.restore();
}
function drawPaths(c:C,g:State){
  if(g.earth)for(const j of g.earth.roads)road(c,g,j);
}
function outline(c:C,g:State,q:Stroke,color:string,planning:boolean){
  const a=Math.atan2(q.b.y-q.a.y,q.b.x-q.a.x),r=digWidth(q.kind),pts:number[]=[];
  for(let h=0;h<2;h++){
    for(let i=0;i<=16;i++){
      const angle=a+Math.PI*(h+.5+i/16),p=h?q.b:q.a;
      const v=project(g,{x:p.x+r*Math.cos(angle),y:p.y+r*Math.sin(angle)});pts.push(v.x,v.y);
    }
    for(let i=1;i<20;i++){
      const v=along(q,h?1-i/20:i/20),k=h?-r:r;
      const p=project(g,{x:v.x+Math.sin(a)*k,y:v.y-Math.cos(a)*k});pts.push(p.x,p.y);
    }
  }
  c.save();
  if(!planning)c.setLineDash([7,6]);
  poly(c,pts,color+(planning?'29':'13'),color,planning?2.6:1.75);
  for(const p of [q.a,q.b]){
    const v=project(g,p);line(c,[v.x,v.y,v.x,v.y-37],'#51321a',4);
    poly(c,[v.x,v.y-37,v.x+19,v.y-32,v.x,v.y-26],color,'#57301a',1);
  }
  c.restore();
}
// Keep a padded viewport in device pixels. Small pans and all stationary
// frames are a single clipped blit, including the forest and surface details.
function drawBackdrop(c:C,g:State,cam:Cam,art:Art){
  const tr=c.getTransform(),z=tr.a,key=groundKey(g,art),w=c.canvas.width,h=c.canvas.height;
  let cache=art.back;
  if(!cache||key!==cache.key||Math.abs(z/cache.scale-1)>.14||cam.x<cache.x||cam.y<cache.y||
    (cam.x-cache.x+w/z)*cache.scale>cache.tile.width+.01||(cam.y-cache.y+h/z)*cache.scale>cache.tile.height+.01){
    const pad=cam.scale<.21?4:144;
    const tile=cache?.tile.width===w+pad*2&&cache.tile.height===h+pad*2?cache.tile:buffer(w+pad*2,h+pad*2);
    const q=tile.getContext('2d')!,x=cam.x-pad/z,y=cam.y-pad/z;
    q.resetTransform();q.clearRect(0,0,tile.width,tile.height);
    q.setTransform(z,0,0,z,-z*x,-z*y);q.save();q.beginPath();q.rect(0,0,g.w,g.h);q.clip();
    terrain(q,g,art);
    if(cam.scale>.43)meadowDetail(q,g,{x,y,w:tile.width/z,h:tile.height/z,scale:cam.scale});
    drawPaths(q,g);
    for(const node of g.nodes){
      if(node.felled||node.x<x-166||node.y<y-140||node.x>x+tile.width/z+166||node.y>y+tile.height/z+365)continue;
      if(cam.scale<.24){
        oval(q,node.x,project(g,node).y,47,24,['#bc782c','#2b4924','#d49434','#989086'][node.item]);continue;
      }
      if(node.item===1&&ready(art.nodes)&&cam.scale>.36){
        for(const [dx,dy,size] of [[-71,-18,116],[63,-17,134],[-37,-63,133],[24,-65,117]]){
          const a={x:node.x+dx,y:node.y+dy};
          if(!solidNear(g,a.x,a.y))sprite(q,art.nodes,627,0,627,627,a.x-size/2,project(g,a).y-size*.8,size,size);
        }
      }
      deposit(q,{...node,...project(g,node)},art.nodes);
    }
    q.restore();art.back=cache={tile,x,y,scale:z,key};
  }
  c.save();c.resetTransform();
  const scale=z/cache.scale;
  c.drawImage(cache.tile,Math.round((cache.x-cam.x)*z),Math.round((cache.y-cam.y)*z),cache.tile.width*scale,cache.tile.height*scale);c.restore();
}
