import {wallLine,barrierKind,settlement,sample,STEP,relief,height,project,footprint,blocked,solid,snap,high,BASE,W,H,keep,stats,fit,dist,mid,maxHP,building,houses,place,labels,times,type Side,type State,type Point,type Entity,type Building,type Node} from './core';
const cloth=['#174cb9','#b22412'],shine=['#81caff','#ff8a61'],edge='#271d19',gold='#ffd77d';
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
export type Scene={anchor?:Point|null,chosen:number[],drag:Drag|null,mark:(Point&{start:number})|null,build:Building|null,hover:Point|null,rally:boolean,focus:number};
export function visible(g:State,s:Side,p:Point){
  return !g.opt.fog||g.winner!==null||dist(p,keep(g,s))<535||g.units.some(u=>u.side===s&&dist(u,p)<(u.kind==='tower'?450:310));
}
export type Art={ground:HTMLImageElement,houses:HTMLImageElement,nodes:HTMLImageElement,rocks:HTMLImageElement,shops:HTMLImageElement,castle:HTMLImageElement,civ:HTMLImageElement,men:HTMLImageElement,land?:ReturnType<typeof createTerrain>};
const ready=(a:HTMLImageElement)=>a.complete&&a.naturalWidth;
function buffer(w:number,h:number){
  const el=document.createElement('canvas');el.width=w;el.height=h;return el;
}
// The landscape is assembled once per game. Every prop and patch uses the same scale on every map.
function createTerrain(g:State,img:HTMLImageElement){
  const ratio=Math.min(1,3800/g.w);
  const el=buffer(Math.round(g.w*ratio),Math.round(g.h*ratio));
  const c=el.getContext('2d')!;c.scale(el.width/g.w,el.height/g.h);
  const ford=g.opt.map==='furt';
  let seed=1058+g.opt.size;
  const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  const stamps=new Map<string,HTMLCanvasElement>();
  function stamp(x:number,y:number,sx:number,sy:number,w:number,h:number,fade=30,scale=1){
    const key=[sx,sy,w,h,fade].join('/');
    let pic=stamps.get(key);
    if(!pic){
      pic=buffer(w,h);
      const q=pic.getContext('2d')!;
      q.drawImage(img,sx,sy,w,h,0,0,w,h);
      q.globalCompositeOperation='destination-in';
      for(const horiz of [true,false]){
        const v=q.createLinearGradient(0,0,horiz?w:0,horiz?0:h);
        const z=Math.min(.49,fade/(horiz?w:h));
        v.addColorStop(0,'#0000');v.addColorStop(z,'#000');v.addColorStop(1-z,'#000');v.addColorStop(1,'#0000');
        q.fillStyle=v;q.fillRect(0,0,w,h);
      }
      stamps.set(key,pic);
    }
    c.drawImage(pic,x-w*scale/2,y-h*scale/2,w*scale,h*scale);
  }
  const grass=ford?[535,350,189,172]:[616,248,283,175];
  const [a,b,w,h]=grass;
  const tile=buffer(2*w,2*h),q=tile.getContext('2d')!;
  for(const i of [1,-1])for(const j of [1,-1]){q.setTransform(i,0,0,j,i===1?0:2*w,j===1?0:2*h);q.drawImage(img,a,b,w,h,0,0,w,h)}
  c.fillStyle=c.createPattern(tile,'repeat')!;c.fillRect(0,0,g.w,g.h);
  for(let n=0;n<g.opt.size**2*115;n++){
    const x=rand()*g.w,y=rand()*g.h;
    const sx=ford?144+rand()*407:421+rand()*423,sy=ford?94:249;
    stamp(x,y,Math.round(sx/42)*42,sy,140,110,50,1+rand()*1.7);
    if(n%7===0)oval(c,x,y,60+rand()*110,20+rand()*50,'#f3d2880a');
  }
  // Broad irregular shoulders of light and shade unify the rock sprites with the ground.
  for(const z of g.land){
    c.save();c.translate(z.x,z.y);c.scale(1,.63);c.rotate(Math.sin(z.x)*.58);
    for(let i=0;i<8;i++){
      const radius=z.r*(1.15+rand()*.84),x=z.r*(rand()-.5)*1.8,y=z.r*(rand()-.5);
      const grad=c.createRadialGradient(x,y,0,x,y,radius);
      grad.addColorStop(0,z.type===3?'#143b3554':z.type===2?'#ffde6e41':i%2?'#78634259':'#30361461');
      grad.addColorStop(1,'#655f2900');
      c.fillStyle=grad;c.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
    for(let j=0;j<68;j++){
      const theta=rand()*Math.PI*2,l=z.r*(.82+rand()*.85),x=l*Math.cos(theta),y=l*Math.sin(theta);
      if(z.type<2&&j%3===0){
        const w=2+rand()*6;
        poly(c,[x-w,y,x-1,y-w,x+w,y-w*.4,x+w*.7,y+w*.5,x-w,y+w*.5],'#6c634a90','');
        line(c,[x-w,y,x-1,y-w,x+w*.5,y-w*.46],'#f4e3b882',1.8);
      }else line(c,[x-4,y-8,x,y,x+1,y-12],'#4c611c94',1.9);
    }
    c.restore();
  }
  for(const n of g.nodes){
    const l=n.item===1?150:111;
    c.save();c.translate(n.x,n.y-12);c.scale(1,.61);
    const v=c.createRadialGradient(0,0,9,0,0,l);
    v.addColorStop(0,n.item===1?'#213311bb':'#9c793dc0');v.addColorStop(1,'#6a522200');
    c.fillStyle=v;c.fillRect(-l,-l,2*l,2*l);c.restore();
  }
  const m=mid(g);
  for(let x=0;x<g.w+220;x+=218){
    const ix=rand()<.5?0:1370;
    stamp(x,35,ix,0,302,181,38);
    stamp(x,g.h-39,ix,H-162,302,162,36);
  }
  for(let y=0;y<g.h+185;y+=137){
    const amount=1.14+rand()*.45;
    stamp(rand()*54-23,y,0,rand()<.48?0:H-209,160,209,35,amount);stamp(g.w-25+rand()*53,y,W-190,rand()<.5?0:H-209,190,209,35,amount);
  }
  if(ford){
    for(let y=0;y<g.h+260;y+=208)stamp(m,y,715,314,230,285,45);
    for(const f of g.flags)stamp(m,f.y,691,172,278,168,34);
  }
  c.resetTransform();shadeTerrain(g,c);
  return el;
}
// Project each ground strip once, using the same mesh that the simulation uses.
// The material changes from grass to scree on crags, lit from the upper left.
function shadeTerrain(g:State,c:C){
  const m=relief(g),w=c.canvas.width,h=c.canvas.height,unit=g.w/w,scale=h/g.h;
  const src=c.getImageData(0,0,w,h),dest=c.createImageData(w,h),pixels=dest.data,s=src.data;
  for(let px=0;px<w;px++){
    const x=px*unit;
    let py=0,prior=0;
    for(let j=1;j<m.ny;j++){
      const y=j*STEP,next=y-sample(m,x,y);
      const y1=Math.min(h,Math.ceil(next*scale));
      for(;py<y1;py++){
        const fy=y-STEP+(py/scale-prior)*STEP/(next-prior);
        const i=(py*w+px)*4,offset=(Math.min(h-1,Math.floor(fy*scale))*w+px)*4;
        const dx=(sample(m,x+14,fy)-sample(m,x-14,fy))/28;
        const dy=(sample(m,x,fy+14)-sample(m,x,fy-14))/28;
        const z=fy-py/scale;
        const rock=fit(sample(m,x,fy,m.stone)*1.1+.36*(dx*dx+dy*dy)-.14,0,1);
        const light=fit(.94+(.63*dx+.51*dy)/(1+dx*dx+dy*dy)+.00092*z,.42,1.42);
        const grain=(((px*16807+py*32771)^(px*py*41))&255)/255-.5;
        const value=(s[offset]+s[offset+1])*.5+grain*23+dx*21;
        pixels[i]=(s[offset]*(1-rock)+(value+4)*rock+grain*7)*light;
        pixels[i+1]=(s[offset+1]*(1-rock)+(value-3)*rock+grain*7)*light;
        pixels[i+2]=(s[offset+2]*(1-rock)+(value-13)*rock+grain*7)*light+(1.42-light)*16;
        pixels[i+3]=255;
      }
      prior=next;
    }
  }
  c.putImageData(dest,0,0);
}
export function terrain(c:C,g:State,art:Art){
  if(!ready(art.ground)){c.fillStyle='#80913c';c.fillRect(0,0,g.w,g.h);return}
  art.land??=createTerrain(g,art.ground);
  c.drawImage(art.land,0,0,g.w,g.h);
  const tr=c.getTransform();
  for(const z of g.land){
    if(z.type!==3)continue;
    const px=tr.a*z.x+tr.e,py=tr.d*z.y+tr.f,pad=tr.a*z.r*1.6;
    if(px < -pad||py < -pad||px>c.canvas.width+pad||py>c.canvas.height+pad)continue;
    const w=z.r*2.35,h=w*.68,isRock=false;
    c.save();c.translate(z.x,z.y);if(z.flip)c.scale(-1,1);
    const shadow=c.createRadialGradient(0,0,0,0,0,z.r*1.35);
    shadow.addColorStop(0,'#163b22c9');shadow.addColorStop(1,'#28471e00');
    c.save();c.scale(1,.67);c.fillStyle=shadow;c.fillRect(-w,-w,w*2,w*2);c.restore();
    if(ready(art.rocks))c.drawImage(art.rocks,z.type%2*768,Math.floor(z.type/2)*512,768,512,-w/2,-h*(isRock?.68:.49),w,h);
    else oval(c,0,0,z.r,z.r*.49,['#79776c','#7a7153','#c1bd54','#48888c'][z.type]);
    c.restore();
  }
}
function deposit(c:C,n:Node,img:HTMLImageElement){
  c.save();c.translate(n.x,n.y);
  if(n.rich)oval(c,0,3,68,31,'#48311445','#ffdf94ac',2);
  if(ready(img)){
    const r=[105,158,117,105][n.item];
      oval(c,4,0,r*.39,r*.123,'#38230f57');
      c.drawImage(img,n.item%2*627,Math.floor(n.item/2)*627,627,627,-r/2,n.item===1?-130:-r*.74,r,r);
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
  if(n.rich){oval(c,0,-55,13,13,'#36230ee0',gold,2);c.fillStyle=gold;c.font='bold 20px Georgia';c.textAlign='center';c.fillText('+',0,-49)}
  c.restore();
}
export const artSize:Record<Building,number>={house:123,mill:145,barracks:155,stable:155,forge:147,tower:151,range:145,works:167,wood:126,mine:135,market:152,farm:140,fort:209,town:182,church:164,wall:61,gate:83};
function structure(c:C,k:Building,s:Side,t:number,art:Art,progress=1,east=false,axis=1){
  const i=houses.indexOf(k),n=i>=12?i-12+(east?3:0):i%6,r=artSize[k],img=i>=12?art.civ:i>=6?art.shops:art.houses;
  if(barrierKind(k)){
    c.save();c.scale(axis,1);c.globalAlpha*=.4+progress*.6;
    const h=(k==='gate'?62:41)*(.5+.5*progress);
    const color=east?'#c29762':'#8c8777';
    oval(c,0,2,32,14,'#291c1055');
    poly(c,[-24,-10,-24,-h-10,15,-h+9,15,12],color,edge,1);
    poly(c,[15,12,15,-h+9,26,-h+2,26,4],'#5b4b38',edge,1);
    poly(c,[-24,-h-10,-12,-h-17,26,-h+2,15,-h+9],'#e1cd9b',edge,1);
    for(let i=1;i<h/9;i++){
      line(c,[-24,-10-i*9,15,9-i*9],'#493c32a0',1);
      for(let j=0;j<2;j++){const x=-18+j*16+i%2*8;line(c,[x,x*.5-i*9+2,x,x*.5-i*9+10],'#493c3299',1)}
    }
    for(const x of [-19,-5,10])poly(c,[x,x*.5-h,x,x*.5-h-8,x+8,x*.5-h-4,x+8,x*.5-h+4],'#d2bd94',edge,1);
    if(k==='gate'){
      poly(c,[-17,-6,-17,-32,-11,-42,0,-38,9,-26,9,10],'#362211','#decda0',3);
      for(let x=-13;x<=7;x+=5)line(c,[x,x*.5-29,x,x*.5],'#915935',3);
      pennant(c,-8,-h-33,s,t);
    }
    c.restore();return;
  }
  oval(c,6,0,r*.44,r*.18,'#21160d70');
  if(progress<1){
    for(const d of [-1,1])line(c,[r*.32*d,0,r*.32*d,-r*.66],'#74522c',6);
    line(c,[-r*.34,-3,r*.34,-r*.62,-r*.34,-r*.62,r*.34,-3],'#b88d55',5);
  }
  c.save();c.globalAlpha*=.28+.72*progress;
  if(ready(img))c.drawImage(img,(n%3)*512,Math.floor(n/3)*512,512,512,-r/2,-r*.82,r,r);
  else poly(c,[-36,0,-36,-60,0,-85,36,-60,36,0],'#ceaf76');
  c.restore();
  if(progress===1)pennant(c,-r*.29,-r*.76,s,t);
  else{c.fillStyle='#241408';c.fillRect(-48,15,96,7);c.fillStyle='#ffd887';c.fillRect(-47,16,94*progress,5)}
}
function drawMobile(c:C,u:Entity,t:number,img:HTMLImageElement){
  const k=u.kind,s=u.side,walk=u.walk?t*1.22:0,hit=Math.max(0,1-(t-u.last)/4);
  c.save();c.scale(u.face,1);
  if(ready(img)){
    const index=['worker','guard','bow','spear','horse','thane','rider','ram'].indexOf(k);
    const clip=[[0,415],[456,824],[888,1303],[1355,1774],[0,424],[445,840],[844,1288],[1297,1774]][index];
    const h=[48,59,57,65,84,66,85,58][index],w=h*(clip[1]-clip[0])/(index===7?390:435);
    const bob=Math.abs(Math.sin(walk*.6+u.id))*(u.walk?3.5:0);
    c.translate(hit*5,-bob);c.rotate(k==='worker'&&!u.walk&&(u.job>=0||u.site)?Math.sin(t*.55+u.id)*.09:0);
    c.drawImage(img,clip[0],index<4?0:index===7?508:432,clip[1]-clip[0],index<4?429:index===7?379:455,-w/2,-h,w,h);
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
function solidNear(g:State,x:number,y:number){return solid(g,{x,y},12)||[0,1].some(s=>dist(keep(g,s),{x,y})<152)||g.nodes.some(n=>n.item!==1&&dist(n,{x,y})<82)}
export function draw(c:C,g:State,s:Side,ui:Scene,frac:number,now:number,positions:Map<number,Point>,cam:Cam,art:Art){
  const t=g.t+frac;
  const within=(a:Point)=>a.x>=cam.x-175&&a.x<=cam.x+cam.w+175&&a.y>=cam.y-110&&a.y<=cam.y+cam.h+370;
  c.lineJoin='round';c.lineCap='round';
  terrain(c,g,art);
  if(g.opt.map==='furt')for(let j=0;j<90*g.opt.size;j++){
    const y=(j*439+t*1.1)%g.h;if(g.flags.some(f=>Math.abs(y-f.y)<55))continue;
    oval(c,mid(g)-6+Math.sin(j*51)*21,y,1.3+Math.sin(j+t*.23),1,'#e0fffc69');
  }
  if(ui.build)lattice(c,cam,g);
  for(const node of g.nodes)if(within(node)){
    if(node.item===1&&ready(art.nodes)){
      const offsets=[[-71,-18,116],[63,-17,134],[-37,-63,133],[24,-65,117]];
      for(const [x,y,w] of offsets)if(!solidNear(g,node.x+x,node.y+y)){
        c.drawImage(art.nodes,627,0,627,627,node.x+x-w/2,project(g,{x:node.x+x,y:node.y+y}).y-w*.8,w,w);
      }
    }
    deposit(c,{...node,...project(g,node)},art.nodes);
  }
  for(const f of g.flags){
    c.save();c.translate(f.x,project(g,f).y);
    oval(c,0,0,109,66,'#ffec9c19',f.owner===-1?'#fff5b0de':shine[f.owner],3);
    const color=f.owner<0?'#ffebae':cloth[f.owner];
    line(c,[0,3,0,-89],'#392a13',6);line(c,[-1,0,-1,-89],gold,2);
    poly(c,[2,-87,51,-81,35,-65,51,-51,2,-55],color,edge,2);oval(c,0,-90,5,5,gold,edge);
    if(f.control)bar(c,0,19,Math.abs(f.control),45,f.control>0?0:1,90);
    c.restore();
  }
  for(const team of [0,1] as Side[]){
    const b=keep(g,team),p=g.p[team];
    if(!within(b))continue;
    const stage=p.age>=3,r=stage?(p.age===4?272:246):(p.age===2?281:257);
    oval(c,b.x+6,b.y+3,r*(stage?.48:.35),40,'#34261262');
    if(ready(art.civ)){
      const size=201+14*p.age;
      c.drawImage(art.civ,0,p.civ==='perser'?512:0,512,512,b.x-size/2,b.y-size*.81,size,size);
      pennant(c,b.x-size*.34,b.y-177,team,t);
    }else if(ready(art.castle))c.drawImage(art.castle,team*627,stage?553:0,627,stage?701:545,b.x-r/2,b.y-r*.73,r,r*.91);
    else poly(c,[b.x-75,b.y,b.x-75,b.y-101,b.x,b.y-159,b.x+75,b.y-101,b.x+75,b.y],cloth[team],gold);
    if(team===s){
      if(ui.focus===-1)oval(c,b.x,b.y,143,72,'#f9ea9628','#fff5a9',3);
      progressBar(c,g,s,0,b.x,b.y-209);
    }
    c.save();c.translate(b.x,b.y-238);
    poly(c,[-90,0,-80,-16,80,-16,90,0,80,16,-80,16],'#251509f4','#e4bd74',2);
    c.fillStyle='#ffedc9';c.font='bold 20px Georgia,serif';c.textAlign='center';
    c.fillText((team===s?'Du':'Gegner')+'  ·  '+p.hp,0,6);bar(c,0,16,p.hp,maxHP(p),team,147);c.restore();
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
  const onScreen=g.units.filter(u=>within(u)&&(u.side===s||visible(g,s,u))).sort((a,b)=>project(g,a).y-project(g,b).y);
  for(const u of onScreen){
    const chosen=ui.chosen.includes(u.id)||ui.focus===u.id,k=u.kind;
    let at=positions.get(u.id);
    if(!at){at={x:u.x,y:u.y};positions.set(u.id,at)}
    if(dist(at,u)>65){at.x=u.x;at.y=u.y}
    at.x+=(u.x-at.x)*.44;at.y+=(u.y-at.y)*.44;
    c.save();c.translate(at.x,project(g,at).y);
    if(chosen&&u.goal){
      c.save();c.setLineDash([6,9]);line(c,[0,0,u.goal.x-u.x,project(g,u.goal).y-project(g,u).y],'#fffbd079',2);c.restore();
    }
    if(!building(k))oval(c,5,0,20,7,'#2f211994');
    if(chosen)oval(c,0,0,stats[k].r+9,stats[k].r*.57+4,'#f9ea9628','#fff5a9',3);
    if(u.born&&t-u.born<17)oval(c,0,0,23+(t-u.born),10+(t-u.born)*.36,'#fffa8a42',gold,2);
    if(chosen&&high(g,u)){c.fillStyle='#fff6b8';c.font='bold 17px Georgia';c.fillText('▲',24,-40)}
    if(chosen&&['wood','mine','mill','tower','town','church','fort'].includes(k))oval(c,0,0,k==='town'?405:k==='fort'?335:k==='tower'?255:290,k==='town'?405:k==='fort'?335:k==='tower'?255:290,'#ffd9780d','#ffec9699',2);
    if(building(k)){
      structure(c,k,u.side,t,art,1-u.left/(times[k]*10),g.p[u.side].civ==='perser',u.axis);
      if(k==='town'&&!u.left){
        c.fillStyle='#2c1809e8';c.fillRect(-28,17,56,20);
        c.textAlign='center';c.font='bold 14px Georgia';c.fillStyle=gold;c.fillText('◆'.repeat(settlement(g,u).level),0,32);
      }
      if(u.side===s)progressBar(c,g,s,u.id,0,-artSize[k]*.86+11);
    }
    else drawMobile(c,u,t,art.men);
    if(chosen||u.hp<stats[k].life||building(k)&&!barrierKind(k))bar(c,0,building(k)?-artSize[k]*.86:k==='worker'?-52:k==='horse'?-103:-79,u.hp,stats[k].life,u.side,building(k)?82:40);
    c.restore();
  }
  for(const u of onScreen)if(u.shot&&(['bow','tower','fort','town','rider'].includes(u.kind)))arrow(c,project(g,u),project(g,u.shot),t-u.last,u.kind==='bow'?28:64);
  for(const side of [0,1]){const p=g.p[side];if(p.shot)arrow(c,keep(g,side),project(g,p.shot),t-p.last,101)}
  const source=g.units.find(u=>u.id===ui.focus&&u.side===s&&building(u.kind));
  const flag=source?source.rally:ui.focus===-1?g.p[s].rally:null,rally=flag&&project(g,flag);
  if(rally){oval(c,rally.x,rally.y,21,8,'#ffffbb66',gold);pennant(c,rally.x,rally.y-34,s,t)}
  if(ui.drag){const a=project(g,ui.drag.a),b=project(g,ui.drag.b);c.fillStyle='#ffefaf33';c.strokeStyle='#fff9d8';c.lineWidth=2;c.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y)}
  if(ui.mark&&now-ui.mark.start<700){
    const v=(now-ui.mark.start)/700;c.globalAlpha=1-v;oval(c,ui.mark.x,project(g,ui.mark).y,15+v*38,8+v*20,'#fff47969','#fff9c9',4);c.globalAlpha=1;
  }
  if(ui.build&&ui.hover){
    const k=ui.build,a=snap(ui.hover);
    if(k==='wall'&&ui.anchor){
      const line=wallLine(ui.anchor,a),enough=g.p[s].stock[3]>=line.length*12;
      for(const pos of line){
        const valid=enough&&!place(g,k,pos);
        c.save();c.translate(pos.x,project(g,pos).y);
        footing(c,k,valid,g,pos);c.globalAlpha=valid?.8:.34;
        structure(c,k,s,t,art,1,g.p[s].civ==='perser',pos.axis);c.restore();
      }
      return;
    }
    const valid=!place(g,k,a)&&!blocked(g,s,k);
    c.save();c.translate(a.x,project(g,a).y);
    if(['tower','wood','mine','mill','farm','town','church','fort'].includes(k)){
      const radius=k==='town'?405:k==='fort'?335:k==='tower'?255:290;oval(c,0,0,radius,radius,'#efe5ac28',gold);
    }
    footing(c,k,valid,g,a);
    c.globalAlpha=valid?.81:.48;structure(c,k,s,t,art,1,g.p[s].civ==='perser');c.globalAlpha=1;
    oval(c,0,0,6,4,valid?'#caff8c':'#ff7461',edge,1);
    c.restore();
  }
}
export function minimap(c:C,g:State,s:Side,cam:Cam,art:Art){
  const scale=c.canvas.width/g.w;
  c.setTransform(scale,0,0,scale,0,0);terrain(c,g,art);
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#2a1e106e';c.fillRect(0,0,c.canvas.width,c.canvas.height);
  for(const n of g.nodes)oval(c,n.x*scale,project(g,n).y*scale,g.opt.size>5?1.5:3,g.opt.size>5?1.5:3,['#f5c46b','#8bcf4e','#ffde57','#dddace'][n.item]);
  for(const u of g.units)if(u.side===s||visible(g,s,u)){
    const r=building(u.kind)?5:3;c.fillStyle=u.side?'#ff3b23':'#65caff';c.fillRect(u.x*scale-r,project(g,u).y*scale-r,2*r,2*r)
  }
  for(const f of g.flags)oval(c,f.x*scale,project(g,f).y*scale,7,7,f.owner===-1?gold:cloth[f.owner],'white',2);
  for(const team of [0,1]){const b=keep(g,team);oval(c,b.x*scale,b.y*scale,10,10,cloth[team],'#ffe39e',3)}
  c.strokeStyle='white';c.lineWidth=3;c.strokeRect(cam.x*scale+1.5,cam.y*scale+1.5,cam.w*scale-3,cam.h*scale-3);
}
