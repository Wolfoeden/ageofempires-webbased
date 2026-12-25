// Fixed 100 ms ticks. Coordinates, economics, combat and building are shared by every seat.
export type Side=0|1|2|3;
export type Point={x:number,y:number};
export const sides=[0,1] as const;
export type Civ='goten'|'perser'|'rom';
export const nations={goten:'Goten',perser:'Perser',rom:'Römer'};
export const layouts={
 duel:{name:'2 · Duell',seats:[0,1]},
 joint:{name:'3 · Zwei in einem Reich gegen einen',seats:[0,0,1]},
 trio:{name:'3 · Jeder gegen jeden',seats:[0,1,2]},
 pair:{name:'3 · Zwei verbündete Reiche gegen eins',seats:[0,1,2]},
 shared:{name:'4 · Je zwei pro Reich',seats:[0,0,1,1]},
 teams:{name:'4 · Zwei gegen zwei, eigene Reiche',seats:[0,1,2,3]},
 free:{name:'4 · Jeder gegen jeden',seats:[0,1,2,3]},
 triple:{name:'4 · Drei in einem Reich gegen einen',seats:[0,0,0,1]},
 mix:{name:'4 · Ein Zweierreich und zwei Einzelreiche',seats:[0,0,1,2]}
} as const;
export type Layout=keyof typeof layouts;
export const colors=['Blau','Rot','Grün','Gold'];
export const seats=(o:Options):readonly Side[]=>(layouts[o.layout||'duel']||layouts.duel).seats;
const allSides=[[0,1],[0,1,2],[0,1,2,3]] as Side[][];
export const realms=(g:State)=>allSides[g.p.length-2];
export const teamOf=(g:State,s:number)=>g.opt.layout==='pair'||g.opt.layout==='teams'?s%2:s;
export const allied=(g:State,s:number,t:number)=>teamOf(g,s)===teamOf(g,t);
export function rival(g:State,s:Side,at:Point=keep(g,s)){
  let choice=other(s),min=Infinity;
  for(const n of realms(g)){
    if(allied(g,n,s)||g.p[n].out)continue;
    const d=dist(at,keep(g,n));if(d<min){choice=n;min=d}
  }
  return choice;
}
function dropRealm(g:State,s:Side,reason:string){
  g.p[s].out=true;g.p[s].hp=0;g.units=g.units.filter(u=>u.side!==s);
  const left=realms(g).filter(v=>!g.p[v].out);
  if(!left.length||left.every(v=>allied(g,v,left[0]))){g.winner=left[0]??g.p.length;g.reason=reason}
}
export type Options={layout?:Layout,civ:Civ,map:'furt'|'tal',size:1|2|3|4|5|8|10,minutes:0|5|10|15|20|30,wealth:0|1|2,limit:0|30|50|80|200,peace:0|60|120,ai:0|1|2,mode:'siege'|'flags'|'realm'|'battle'|'sandbox',fog:boolean};
export const defaults:Options={civ:'goten',map:'tal',size:8,minutes:0,wealth:1,limit:0,peace:0,ai:1,mode:'realm',fog:false};
export const names=['Klein','Groß','Riesig','Gigantisch','Kontinent','','','Großreich','','Weltreich'],eras=['','Siedlung','Grafschaft','Königreich','Kaiserreich'];
export const levels=['Leicht','Normal','Schwer'],stocks=['Knapp','Normal','Reich'];
export const maps={furt:'Zwillingsfurt',tal:'Goldtal'};
export function settings(raw:Partial<Options>={}):Options{
  const c={...defaults};
  const lists={civ:['goten','perser','rom'],map:['furt','tal'],size:[1,2,3,4,5,8,10],minutes:[0,5,10,15,20,30],wealth:[0,1,2],limit:[0,30,50,80,200],peace:[0,60,120],ai:[0,1,2],mode:['siege','flags','realm','battle','sandbox'],fog:[true,false]};
  for(const k of Object.keys(lists) as (keyof typeof lists)[])if((lists[k] as unknown[]).includes(raw?.[k]))Object.assign(c,{[k]:raw[k]});
  if(typeof raw?.layout==="string"&&Object.hasOwn(layouts,raw.layout))c.layout=raw.layout;
  if(seats(c).some(s=>s>=2)&&c.size===1)c.size=2;
  if(c.mode==='battle')Object.assign(c,{size:1,map:'tal',fog:false,minutes:0,peace:0,limit:0});
  if(c.mode==='sandbox')Object.assign(c,{minutes:0,limit:0,peace:0,layout:'duel',wealth:2});
  if(c.mode==='realm')c.minutes=0;
  return c;
}
export const W=1672,H=941,BASE=2100;
export const resources=['Nahrung','Holz','Gold','Stein'];
export const fit=(n:number,a:number,b:number)=>Math.max(a,Math.min(n,b));
export const dist=(a:Point,b:Point)=>Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2);
export const other=(s:Side)=>(s^1) as Side;
export const soldiers=['guard','bow','spear','horse','ram','thane','rider','legion'] as const;
export const houses=['house','mill','barracks','stable','forge','tower','range','works','wood','mine','market','farm','fort','town','church','wall','gate','field'] as const;
export const upgrades=['age2','age3','iron','tools','mail','repair','age4','plow','saw','shaft','drill','fletching','breeding','masonry','siege','elite','crossbow','cavalry','rotation','medicine','schools','buttress','guild','escort','fealty','mounted','testudo','pastoral','irrigation'] as const;
export type Soldier=typeof soldiers[number];export type Building=typeof houses[number];export type Tech=typeof upgrades[number];
export type Mobile=Soldier|'worker'|'priest';export type Kind=Mobile|Building;export type Item=Kind|Tech;
export const labels:Record<Item,string>={house:'Haus',mill:'Mühle',barracks:'Kaserne',stable:'Stall',forge:'Schmiede',tower:'Wachturm',guard:'Kämpfer',bow:'Schütze',spear:'Speerträger',horse:'Reiter',worker:'Bauer',ram:'Rammbock',age2:'Grafschaft',age3:'Königreich',iron:'Stahl',tools:'Werkzeug',mail:'Rüstung',repair:'Reparatur',
 range:'Schießplatz',works:'Werkstatt',wood:'Holzlager',mine:'Bergwerk',market:'Markt',farm:'Gehöft',
 age4:'Kaiserreich',plow:'Pflug',saw:'Zugsäge',shaft:'Stollen',drill:'Exerzieren',fletching:'Langbogen',breeding:'Pferdezucht',masonry:'Zinnen',siege:'Eisenkopf',elite:'Leibgarde',crossbow:'Armbrust',cavalry:'Lanzen',rotation:'Fruchtfolge',fort:'Burg',town:'Dorfzentrum',church:'Kirche',wall:'Mauer',gate:'Tor',thane:'Schildhüter',rider:'Bogenreiter',medicine:'Heilkunde',schools:'Skriptorium',buttress:'Wehrgang',guild:'Zunft',escort:'Karawanen',fealty:'Gefolgschaft',mounted:'Reiterbogen',legion:'Legionär',priest:'Pfarrer',field:'Feld',testudo:'Schildkröte',pastoral:'Seelsorge',irrigation:'Bewässerung'};
export const info:Record<Item,string>={
 worker:'Sammelt Rohstoffe und errichtet Gebäude.',guard:'Starker Nahkämpfer gegen Speerträger und Rammböcke.',bow:'Fernkampf gegen Fußtruppen. Schwach gegen Reiter.',spear:'Hält Reiter auf und verursacht dreifachen Schaden gegen sie.',horse:'Schneller Angriff gegen Schützen. Weiche Speeren aus.',ram:'Bricht Gebäude und steckt Pfeile gut weg. Braucht Begleitschutz.',
 house:'Mit Limit 8 Plätze mehr. Ohne Limit 1 Gold alle 5 Sekunden.',mill:'Jede Mühle liefert 2 Nahrung pro Sekunde.',barracks:'Bildet Kämpfer und Speerträger aus.',stable:'Bildet schnelle Reiter aus.',forge:'Verbessert Waffen, Rüstungen und Wehranlagen.',tower:'Schießt automatisch auf Feinde in der Nähe.',
 age2:'Schaltet Stall, Schmiede und bessere Werkzeuge frei.',age3:'Schaltet Rüstung und Rammböcke frei. Die Burg erhält 500 Lebenspunkte.',iron:'Alle Soldaten verursachen 25 % mehr Schaden.',tools:'Alle Bauern ernten 50 % mehr.',mail:'Soldaten erleiden 20 % weniger Schaden.',repair:'Repariert bis zu 350 Lebenspunkte deiner Burg.',
 range:'Bildet Bogenschützen aus und verbessert sie.',works:'Baut Rammböcke und verbessert ihre Schlagkraft.',wood:'Holzfäller im Umkreis von 290 erhalten +1 Holz pro Sekunde.',mine:'Bergleute im Umkreis von 290 erhalten +1 Gold oder Stein pro Sekunde.',market:'Tausche bei Bedarf Nahrung, Holz und Stein gegen Gold.',farm:'Liefert 2 Nahrung pro Sekunde, neben einer Mühle 4.',
 age4:'Die Burg erhält 650 Lebenspunkte. Schaltet Eliteausbildung frei.',plow:'Bauern sammeln 1 Nahrung mehr pro Sekunde.',saw:'Holzfäller sammeln 1 Holz mehr pro Sekunde.',shaft:'Gold und Stein pro Bergmann +1 pro Sekunde.',drill:'Die gesamte Truppenausbildung dauert 25 % kürzer.',fletching:'Schützen erhalten 45 zusätzliche Reichweite.',breeding:'Reiter bewegen sich 25 % schneller.',masonry:'Alle Gebäude und die Burg erleiden 20 % weniger Schaden.',siege:'Rammböcke verursachen 40 % mehr Gebäudeschaden.',elite:'Kämpfer und Speerträger verursachen 35 % mehr Schaden.',crossbow:'Schützen verursachen 35 % mehr Schaden.',cavalry:'Reiter verursachen 35 % mehr Schaden.',rotation:'Jedes Gehöft liefert 2 zusätzliche Nahrung pro Sekunde.',
 fort:'Verteidigt einen großen Bereich und bildet die Spezialtruppe deines Volks aus.',town:'Bildet Bauern vor Ort aus. Spezialisiere die Siedlung mit Markt, Kirche oder Kaserne.',church:'Heilt verbündete Einheiten im Umkreis von 290. Erforscht Heilkunde und Bildung.',wall:'Wähle Anfang und Ende eines Mauerzugs. Jeder Abschnitt kostet 12 Stein.',gate:'Lässt eigene Truppen passieren und hält Feinde auf.',thane:'Goten · Schwere Infanterie. Fängt drei Viertel des Pfeilschadens ab.',rider:'Perser · Schneller berittener Bogenschütze. Verwundbar gegen Speere.',medicine:'Verdoppelt die Heilung der Kirchen und Heiligtümer.',schools:'Neue Forschungen dauern ein Viertel kürzer.',buttress:'Mauern und Tore erleiden 40 % weniger Schaden.',guild:'Dorfzentren sammeln 1 Gold pro nahem Gebäudetyp und Sekunde.',escort:'Handelsviertel bringen je nach Entfernung zur Hauptstadt zusätzliches Gold.',fealty:'Goten · Schildhüter kämpfen mit 35 % mehr Schaden.',mounted:'Perser · Bogenreiter erhalten 55 Reichweite.',
 legion:'Römer · Schwere Infanterie. In enger Formation stärker gegen Pfeile.',priest:'Heilt im Umkreis und folgt per Rechtsklick einer verwundeten Einheit.',field:'Ein Bauer sät und erntet automatisch. Am meisten tragen Felder in der fruchtbaren Ebene nahe einer Mühle.',testudo:'Legionäre im Schildblock erleiden 50 % weniger Pfeilschaden.',pastoral:'Pfarrer heilen im Umkreis von 230 statt 158.',irrigation:'Jede Feldfrucht ergibt 50 % mehr Nahrung.'
};
export const costs:Record<Item,number[]>={worker:[45],guard:[55],bow:[35,30],spear:[45,20],horse:[75,0,45],ram:[0,120,70],house:[0,65],mill:[0,120,0,25],barracks:[0,140],stable:[0,160,20],forge:[0,135,0,55],tower:[0,85,0,90],age2:[280,0,90],age3:[500,180,260],iron:[0,110,120],tools:[140,80,40],mail:[220,0,190],repair:[0,100,0,65],
 range:[0,130],works:[0,195,0,50],wood:[0,85],mine:[0,95],market:[0,130,0,40],farm:[0,85],
 age4:[750,310,480,180],plow:[80,70],saw:[95,75],shaft:[130,90],drill:[130,0,90],fletching:[0,85,80],breeding:[140,0,75],masonry:[0,90,80,120],siege:[0,140,110],elite:[320,0,210],crossbow:[0,240,230],cavalry:[360,0,250],rotation:[220,130],fort:[0,200,75,325],town:[0,230,0,110],church:[0,150,0,50],wall:[0,0,0,12],gate:[0,35,0,38],thane:[70,0,45],rider:[60,30,55],medicine:[130,0,130],schools:[200,150,150],buttress:[0,160,50,175],guild:[160,100,125],escort:[240,220,220],fealty:[360,0,260],mounted:[240,150,200],legion:[65,0,35],priest:[25,0,65],field:[0,48],testudo:[160,0,145],pastoral:[140,0,95],irrigation:[100,160]};
export const times:Record<Item,number>={worker:4,guard:4,bow:5,spear:4,horse:7,ram:10,house:5,mill:8,barracks:8,stable:10,forge:10,tower:9,age2:17,age3:24,iron:12,tools:10,mail:14,repair:12,
 range:8,works:12,wood:5,mine:6,market:10,farm:6,
 age4:30,plow:9,saw:9,shaft:12,drill:11,fletching:12,breeding:11,masonry:13,siege:14,elite:18,crossbow:16,cavalry:20,rotation:13,fort:19,town:13,church:11,wall:2,gate:6,thane:7,rider:8,medicine:12,schools:14,buttress:14,guild:12,escort:16,fealty:16,mounted:16,legion:5,priest:7,field:4,testudo:12,pastoral:10,irrigation:13};
export const needs:Partial<Record<Item,Building>>={guard:'barracks',bow:'range',spear:'barracks',horse:'stable',ram:'works',iron:'forge',mail:'forge',plow:'mill',saw:'wood',shaft:'mine',drill:'barracks',fletching:'range',breeding:'stable',masonry:'forge',siege:'works',elite:'barracks',crossbow:'range',cavalry:'stable',rotation:'mill',thane:'fort',rider:'fort',medicine:'church',schools:'church',buttress:'fort',guild:'town',escort:'market',fealty:'fort',mounted:'fort',legion:'barracks',priest:'church',testudo:'barracks',pastoral:'church',irrigation:'mill'};
export const ages:Partial<Record<Item,number>>={age3:2,age4:3,horse:2,stable:2,market:2,forge:2,iron:2,tools:2,ram:3,works:3,mail:3,shaft:2,drill:2,fletching:2,breeding:2,masonry:3,siege:3,elite:4,crossbow:4,cavalry:4,rotation:3,town:2,fort:3,church:2,thane:3,rider:3,medicine:2,schools:3,buttress:3,guild:2,escort:3,fealty:4,mounted:4,legion:2,priest:2,testudo:3,pastoral:2,irrigation:2};
const st=(life:number,speed=0,range=0,damage=0,delay=0,r=16)=>({life,speed,range,damage,delay,r});
export const stats={
 worker:st(58,10,37,11,8),guard:st(130,9,38,19,10),bow:st(72,8,198,15,13),spear:st(106,9,55,14,11),horse:st(180,16,43,23,10,22),ram:st(320,6,46,74,18,24),
 tower:st(510,0,255,24,11,45),house:st(280,0,0,0,0,50),mill:st(350,0,0,0,0,58),barracks:st(520,0,0,0,0,65),stable:st(430,0,0,0,0,62),forge:st(450,0,0,0,0,58),
 range:st(430,0,0,0,0,60),works:st(500,0,0,0,0,64),wood:st(300,0,0,0,0,51),mine:st(310,0,0,0,0,52),market:st(440,0,0,0,0,62),farm:st(230,0,0,0,0,55),
 fort:st(1600,0,335,37,9,83),town:st(920,0,195,14,14,77),church:st(600,0,0,0,0,61),wall:st(480,0,0,0,0,20),gate:st(650,0,0,0,0,24),thane:st(245,9,42,26,10,19),rider:st(138,15,175,18,12,22),legion:st(182,9,44,21,10,16),priest:st(82,9),field:st(160,0,0,0,0,50)
};
export const building=(k:string):k is Building=>houses.includes(k as Building);
export const tech=(k:string):k is Tech=>upgrades.includes(k as Tech);
export const military=(k:string):k is Soldier=>soldiers.includes(k as Soldier);
export type Entity=Point&{id:number,side:Side,kind:Kind,hp:number,goal:Point|null,focus:number,march:boolean,face:number,walk:boolean,cd:number,last:number,shot:Point|null,job:number,site:number,left:number,lane:number,rally?:Point|null,via?:Point|null,born?:number,district?:District,monument?:boolean,axis?:number,plot?:number,crop?:number,follow?:number,healed?:number,formation?:Formation,route?:Point[],wing?:number,heading?:number,hold?:boolean,retort?:number};
export type Task={id:number,total:number,kind:Mobile|Tech,left:number,base:number};
export type Player={out?:boolean,attacker?:Side,doctrine?:'warden'|'campaign',civ:Civ,crowns?:number,hp:number,stock:number[],age:number,tech:Tech[],queue:Task[],score:number,kills:number,cd:number,last:number,shot:Point|null,rally:Point|null};
export type Node=Point&{item:number,rich:boolean,felled?:boolean,planted?:number};
export type Flag=Point&{owner:number,control:number,challenger?:number};
export type State={earth?:Earth,seed?:number,truce?:number,opt:Options,land:Land[],w:number,h:number,t:number,next:number,p:Player[],units:Entity[],nodes:Node[],flags:Flag[],winner:number|null,reason:string};
export type District='trade'|'bastion'|'shrine';
export const districts={trade:'Handelsort',bastion:'Grenzfeste',shrine:'Stiftsort'};
export const canTrain=(b:Building,k:Item)=>needs[k]===b||b==='town'&&k==='worker';
export const civItem=(civ:Civ,k:Item)=>k==='rider'||k==='mounted'?civ==='perser':k==='thane'||k==='fealty'?civ==='goten':k==='legion'||k==='testudo'?civ==='rom':true;
export const title=(k:Item,civ:Civ)=>k==='church'&&civ!=='goten'?civ==='rom'?'Tempel':'Heiligtum':labels[k];
export type Order={op:'stance',ids:number[],hold:boolean}|({op:'shape',ids:number[]}&Stroke)|{op:'recall',id:number}|{op:'gate',id:number}|{op:'doctrine',kind:'warden'|'campaign'}|{op:'tend',id:number,ids:number[]}|{op:'heal',id:number,ids:number[]}|{op:'monument',base:number}|{op:'district',base:number,kind:District}|{op:'wall',a:Point,b:Point}|{op:'remove',id:number}|{op:'buy',kind:Item,base?:number}|({op:'build',kind:Building,ids?:number[]}&Point)|{op:'send',ids:number[],x:number,y:number,attack:boolean,focus?:number,formation?:Formation,angle?:number}|{op:'work',ids:number[],node:number}|{op:'stop',ids:number[]}|{op:'rally',at:Point|null,base?:number}|{op:'cancel',id:number}|{op:'trade',item:number,sell:boolean}|{op:'giveup'};
export function keep(g:State,s:number){const x=(g.opt.map==='furt'?265:205)*g.opt.size;return {x:s%2?g.w-x:x,y:g.h*(g.p.length>2?s>=2?.74:.26:.5)}}
export const mid=(g:State)=>g.w/2;
export const maxHP=(p:Player)=>BASE+(p.age>=3?500:0)+(p.age>=4?650:0);
export const end=(g:State)=>g.opt.minutes?g.opt.minutes*600:Infinity;
export const peace=(g:State)=>g.opt.mode==='sandbox'||g.t<Math.max(g.opt.peace*10,g.truce||0);
export const troops=(g:State,s:number)=>g.units.filter(u=>u.side===s&&military(u.kind)&&u.hp>0);
export const mine=(g:State,s:number)=>g.units.filter(u=>u.side===s&&u.hp>0);
export const room=(g:State,s:number)=>!g.opt.limit?Infinity:Math.min(g.opt.limit,16+mine(g,s).filter(u=>u.kind==='house'&&!u.left).length*8);
export const pop=(g:State,s:number)=>mine(g,s).filter(u=>!building(u.kind)).length;
// The same diamond lattice is used for preview, placement and server validation.
export function snap(a:Point){
  const u=Math.round(a.x/64+a.y/32),v=Math.round(a.x/64-a.y/32);
  return {x:(u+v)*32,y:(u-v)*16};
}
export function footprint(k:Building){
  if(k==='wall'||k==='gate')return [{x:0,y:0}];
  const small=k==='tower'||k==='house',cells:Point[]=[];
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    if(small&&u&&v)continue;
    cells.push({x:(u+v)*32,y:(u-v)*16});
  }
  return cells;
}
export type Land=Point&{quarried?:boolean,type:0|1|2|3,r:number,flip:boolean};
export const terrainNames=['Gebirge','Felsgrat','Anhöhe','See'];
const inside=(a:Point,z:Land,pad=0)=>((a.x-z.x)/(z.r+pad))**2+((a.y-z.y)/(z.r*(z.type===2?.46:.49)+pad))**2<1;
// Sample a continuous height field in world space. Keep the vertical derivative
// below one so every projected cursor coordinate has a unique ground position.
export const STEP=24;
type Relief={nx:number,ny:number,z:Float32Array,stone:Float32Array};
const meshCache=new WeakMap<State,Relief>();
let lastMesh:{key:string,data:Relief}|undefined;
const ease=(t:number)=>{t=fit(t,0,1);return t*t*(3-2*t)};
function bedrock(g:State):Relief{
  let mesh=meshCache.get(g);if(mesh)return mesh;
  const key=g.seed+'-'+g.w+'-'+g.opt.map+'-'+g.opt.mode+'-'+g.p.length;
  if(g.seed!=null&&lastMesh?.key===key){meshCache.set(g,lastMesh.data);return lastMesh.data}
  if(g.opt.mode==='battle'){
    const flat={nx:2,ny:2,z:new Float32Array(4),stone:new Float32Array(4)};
    meshCache.set(g,flat);return flat;
  }
  const nx=Math.ceil(g.w/STEP)+1,ny=Math.ceil(g.h/STEP)+1;
  const z=new Float32Array(nx*ny),stone=new Float32Array(nx*ny);
  mesh={nx,ny,z,stone};
  const phase=(g.seed||0)%53;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=Math.min(i*STEP,g.w-i*STEP),y=j*STEP;
    z[j*nx+i]=16+8*Math.sin(.009*x+phase+.006*y)+6*Math.cos(.012*y-.004*x)+3*Math.cos(.026*x+.017*y);
  }
  for(const a of g.land){
    const R=a.r,peak=a.type===0,ridge=a.type===1,lake=a.type===3;
    const rx=R*(lake?1.6:ridge?1.88:peak?2.45:2.27),ry=rx*(lake?.62:peak?.91:.84);
    const top=peak?Math.min(146,R*.93):ridge?R*.84:Math.min(91,R*.68);
    for(let j=Math.max(0,Math.floor((a.y-ry*1.25)/STEP));j<ny&&j*STEP<a.y+ry*1.25;j++)
      for(let i=Math.max(0,Math.floor((a.x-rx*1.25)/STEP));i<nx&&i*STEP<a.x+rx*1.25;i++){
        const idx=j*nx+i,dx=(a.flip?-1:1)*(i*STEP-a.x),dy=j*STEP-a.y;
        const warp=1+.09*Math.sin(dx/57+dy/63)+.067*Math.cos(dx/71-dy/29);
        const d=Math.hypot(dx/rx,dy/ry)*warp;
        if(lake){z[idx]*=ease((d-.53)*2.6);continue}
        const plateau=peak?.37:ridge?.08:.4;
        const h=top*(1-ease((d-plateau)/(1-plateau)))+8;
        if(ridge||peak){
          const jag=8*Math.sin(dx*.063+Math.cos(dy*.045)*1.8)+4*Math.cos(dy*.11-dx*.09);
          const flanks=ridge?1:ease((d-.24)*6);
          stone[idx]=Math.max(stone[idx],flanks*(1-ease((d-.36)*2.3)));
          z[idx]=Math.max(z[idx],h+jag*stone[idx]);
        }else z[idx]=Math.max(z[idx],h);
      }
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=i*STEP,y=j*STEP,n=j*nx+i;
    const border=ease(Math.min(x,g.w-x,y,g.h-y)/122);
    const base=keep(g,g.p.length>2&&y>g.h/2?2:0),free=ease((Math.hypot(Math.min(x,g.w-x)-base.x,y-base.y)-158)/150);
    const plain=g.opt.size>1?ease((Math.hypot((Math.min(x,g.w-x)-base.x-244)*.72,y-base.y-431)-196)/190):1;
    const entrance=g.opt.size===1?1:ease((Math.hypot(Math.min(x,g.w-x)-base.x-317,y-base.y)-91)/183);
    const bank=g.opt.map==='furt'?ease((Math.abs(mid(g)-x)-94)/184):1;
    z[n]*=border*free*entrance*bank*(.06+.94*plain);stone[n]*=border*free*entrance*bank*(.06+.94*plain);
  }
  for(let n=nx;n<z.length;n++)z[n]=Math.min(z[n],z[n-nx]+STEP*.69);
  for(let n=z.length-nx-1;n>=0;n--)z[n]=Math.min(z[n],z[n+nx]+STEP*.78);
  meshCache.set(g,mesh);if(g.seed!=null)lastMesh={key,data:mesh};return mesh;
}
export function sample(m:Relief,x:number,y:number,v=m.z){
  x=fit(x/STEP,0,m.nx-1.0001);y=fit(y/STEP,0,m.ny-1.0001);
  const i=Math.floor(x),j=Math.floor(y),k=i+j*m.nx,l=k+m.nx;
  const a=v[k]+(v[k+1]-v[k])*(x-i),b=v[l]+(v[l+1]-v[l])*(x-i);
  return a+(b-a)*(y-j);
}
export const height=(g:State,a:Point)=>sample(relief(g),a.x,a.y);
export const project=(g:State,a:Point)=>({x:a.x,y:a.y-height(g,a)});
export function ground(g:State,a:Point){
  let lo=a.y,hi=lo+195;
  for(let n=0;n<15;n++){
    const y=(lo+hi)/2;
    if(y-sample(relief(g),a.x,y)<a.y)lo=y;else hi=y;
  }
  return {x:a.x,y:(lo+hi)/2};
}
export const high=(g:State,a:Point)=>height(g,a)>58;
export const solid=(g:State,a:Point,pad=0)=>g.land.find(z=>!z.quarried&&(z.type===1||z.type===3)&&inside(a,z,pad));
function landscape(g:State,seed:number){
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const b=keep(g,0),m=mid(g),size=g.opt.size;
  // Rotate resource patches within each basin. Mirror the result to give both sides the same start.
  const offsets=[[-37,160],[-153,244],[213,-159],[257,180]];
  for(const s of realms(g))for(const [item,[dx,dy]] of offsets.entries()){
    g.nodes.push({x:keep(g,s).x+(s%2?-1:1)*Math.max(76-b.x,dx),y:keep(g,s).y+dy,item,rich:false});
  }
  const meadow=(x:number,y:number,r:number)=>size>1&&Math.hypot((x-b.x-244)*.72,y-keep(g,g.p.length>2&&y>g.h/2?2:0).y-431)<r+184;
  function feature(x:number,y:number,r:number,type:Land['type'],chain=false){
    if(g.p.length>2&&dist({x,y},keep(g,2))<r+470)return false;
    if(meadow(x,y,r*.54))return false;
    if(x<r*.42||x>m-r-125||y<r*.45||y>g.h-r*.41)return false;
    if(Math.hypot((x-b.x)*.89,y-b.y)<r+189||g.nodes.some(n=>inside(n,{x,y,r,type,flip:false},96)))return false;
    if(g.flags.some(f=>Math.abs(f.y-y)<r*.5+137&&m-x<r+342))return false;
    if(g.land.some(l=>Math.hypot(x-l.x,(y-l.y)*1.46)<(r+l.r)*(chain&&l.type<2?.74:1.04)+13))return false;
    const flip=random()>.5;
    for(const s of sides)g.land.push({x:s?g.w-x:x,y,r,type,flip:s?!flip:flip});
    return true;
  }
  if(size===1){
    for(const s of sides)for(const [x,y,r,type] of [[288,154,103,0],[615,467,95,2],[404,826,82,1],[119,282,63,3]] as const){
      g.land.push({x:s?g.w-x:x,y,r,type,flip:!!s});
    }
  }else{
    feature(b.x+432,b.y-304,132,0);
    feature(b.x+510,b.y+76,143,2);
    feature(b.x-347,b.y-206,118,1);
    feature(b.x-390,b.y+196,121,3);
  }
  // Broken ridgelines with saddles, grassy terraces and small lakes.
  for(let i=0;i<5*size*size;i++){
    const x=Math.round(90+random()*(m-305)),y=Math.round(70+random()*(g.h-144));
    const r=Math.round(91+random()*84),t=([0,2,1,3,2,0,1] as const)[i%7];
    if(feature(x,y,r,t)&&t<2){
      const sign=random()<.5?-1:1;
      for(let j=1;j<=2;j++)if(!feature(x+j*Math.round(1.33*r),y+j*sign*Math.round(.68*r),Math.round(r*.78),1,true))break;
    }
  }
  function resource(x:number,y:number,item:number,rich=true){
    x=Math.round(x);y=Math.round(y);const a={x,y};
    if(g.p.length>2&&dist({x,y},keep(g,2))<450)return false;
    if(meadow(x,y,25))return false;
    if(x<84||x>m-176||y<128||y>g.h-88||dist(b,a)<(rich?465:310)||Math.abs(y-b.y)<95&&x>b.x&&x-b.x<470||g.flags.some(f=>dist(f,a)<225))return false;
    if(g.nodes.some(n=>dist(n,a)<(item===1&&n.item===1?103:143))||g.land.some(z=>inside(a,z,item===1?81:65)))return false;
    for(const s of sides)g.nodes.push({x:s?g.w-x:x,y,item,rich});
    return true;
  }
  if(size>1){resource(b.x-268,b.y+267,1,false);resource(b.x-230,b.y+358,1,false)}
  for(const l of g.land){
    if(l.x>=m)continue;
    const item=l.type<2?(random()<.53?2:3):l.type===3?0:1;
    const angle=random()*6.28;
    for(let i=0;i<6;i++){
      const a=angle+i*1.05;
      if(resource(l.x+Math.cos(a)*(l.r+95),l.y+Math.sin(a)*(l.r*.5+105),item))break;
    }
  }
  for(let i=0;i<size*size*3;i++){
    const x=90+random()*(m-270),y=125+random()*(g.h-227);
    if(resource(x,y,i%3===0?0:1)&&i%3){
      resource(x+109,y+random()*70-35,1,false);resource(x-98,y+61,1,false);
    }
  }
}
export function economy(g:State,s:number){
  const count=[0,0,0,0],rate=[0,0,0,0],tech=g.p[s].tech;
  const built=g.units.filter(u=>u.side===s&&building(u.kind)&&!u.left&&u.hp);
  const close=(k:Building,a:Point)=>built.some(v=>v.kind===k&&dist(v,a)<=290);
  for(const u of built){
    if(u.kind==='field'&&g.units.some(v=>v.hp&&v.plot===u.id&&!v.site&&dist(v,u)<78)){
      rate[0]+=fieldYield(g,u,s);count[0]++;
    }
    if(u.kind==='mill')rate[0]+=2;
    if(u.kind==='town'){
      const {types,level}=settlement(g,u);
      if(tech.includes('guild'))rate[2]+=types.size;
      if(u.district==='trade')rate[2]+=(u.monument?2:1)*(level*3+(tech.includes('escort')?Math.min(15,Math.floor(dist(u,keep(g,s))/600)):0));
      if(u.district==='shrine')rate[0]+=level*4;
      if(u.district==='bastion')rate[3]+=level*2;
    }
    if(u.kind==='farm')rate[0]+=2+2*(+close('mill',u))+(tech.includes('rotation')?2:0);
  }
  for(const u of g.units)if(u.side===s&&u.kind==='worker'&&!u.site&&u.job>=0){
    const a=g.nodes[u.job];if(a.felled)continue;const i=a.item;count[i]++;
    if(dist(a,u)<93)rate[i]+=2+Number(tech.includes('tools'))+Number(a.rich)
      +Number(tech.includes(i===0?'plow':i===1?'saw':'shaft'))+Number(i>0&&close(i===1?'wood':'mine',a));
  }
  for(const f of g.flags)if(f.owner===teamOf(g,s))rate[2]+=2;
  return {count,rate};
}
export function empty(opt:Partial<Options>={},seed=3719):State{
  const o=settings(opt);
  const player=(civ:Civ):Player=>({civ,hp:BASE,age:1,stock:[...[[145,160,45,45],[260,315,120,110],[650,790,420,360]][o.wealth]],tech:[],queue:[],score:0,kills:0,cd:0,last:-100,shot:null,rally:null});
  const g:State={seed,opt:o,land:[],w:W*o.size,h:H*o.size,t:0,next:1,p:[player(o.civ),player(o.civ==='perser'?'goten':'perser')],units:[],nodes:[],flags:[],winner:null,reason:''};
  if(seats(o).includes(2))g.p.push(player('rom'));
  if(seats(o).includes(3))g.p.push(player('perser'));
  if(o.mode==='battle'){deploy(g);return g}
  g.flags=[.27,.71].map(f=>({x:g.w/2,y:g.h*f,owner:-1,control:0}));
  landscape(g,seed);
  if(o.mode==='sandbox'){
    g.p[0].age=4;g.p[0].hp=maxHP(g.p[0]);g.p[0].stock.fill(3000);g.p[1].out=true;g.p[1].hp=0;
  }
  for(const s of realms(g)){
    if(g.p[s].out)continue;
    for(const k of ['guard','guard','bow'] as const)spawn(g,s,k);
    for(const item of [0,0,0,1,1,2,3]){const v=spawn(g,s,'worker');assign(g,v,s*4+item);Object.assign(v,v.goal);v.goal=null}
  }
  return g;
}
function spawn(g:State,s:Side,kind:Kind,at?:Point){
  const i=g.next++,b=keep(g,s),dir=s%2?-1:1;
  const u:Entity={x:b.x+dir*(161+(i%3)*31),y:b.y+(i%5-2)*37,...(at?{x:at.x,y:at.y}:{}),id:i,side:s,kind,hp:stats[kind].life,face:dir,goal:null,focus:0,march:false,walk:false,cd:0,shot:null,last:-100,job:-1,site:0,left:0,lane:0};
  g.units.push(u);return u;
}
function aim(g:State,u:Entity,a:Point,march=false){
  const {x,y}=passable(g,a);u.via=null;
  u.goal={x,y};u.march=march;u.focus=0;
  u.lane=+(u.y+y>g.h||(u.y+y===g.h&&u.id%2===0));
  if(Math.abs(x-mid(g))<77)u.lane=+(y>g.h/2);
}
function assign(g:State,u:Entity,job:number){
  u.plot=0;u.route=[];u.retort=0;
  const a=g.nodes[job],r=(u.id*2.4);
  if(a.felled){u.job=-1;u.goal=null;return}
  u.job=job;u.site=0;aim(g,u,{x:a.x+Math.cos(r)*47,y:a.y+Math.sin(r)*33+13});
}
export const barrierKind=(k:string)=>k==='wall'||k==='gate';
export function wallLine(a:Point,b:Point){
  const first=snap(a),last=snap(b),length=dist(first,last);
  const steps=Math.max(1,Math.ceil(length/39));
  return Array.from({length:Math.min(steps,100)+1},(_,i)=>({x:first.x+(last.x-first.x)*i/steps,y:first.y+(last.y-first.y)*i/steps,axis:Math.atan2(last.y-first.y,last.x-first.x)})).slice(0,length?undefined:1);
}
export function wallPlan(g:State,s:Side,a:Point,b:Point){
  const line=wallLine(a,b);
  return line.filter(p=>!g.units.some(u=>u.side===s&&barrierKind(u.kind)&&dist(p,u)<21));
}
export function fieldYield(g:State,v:Point,s:number){
  let amount=height(g,v)<24?4:2;
  if(g.units.some(u=>u.side===s&&u.kind==='mill'&&!u.left&&dist(u,v)<326))amount+=2;
  if(g.p[s].tech.includes('rotation'))amount+=2;
  return amount*(g.p[s].tech.includes('irrigation')?1.5:1);
}
export function settlement(g:State,t:Entity){
  const types=new Set(g.units.filter(v=>v.side===t.side&&building(v.kind)&&!v.left&&v.hp&&v.kind!=='town'&&!barrierKind(v.kind)&&dist(t,v)<405).map(v=>v.kind));
  return {types,level:types.size>=6?3:types.size>=3?2:1};
}
export const projects={trade:'Handelsbund',bastion:'Bollwerk',shrine:'Pilgerort'};
export const projectTips={
  trade:'Verbinde zwei Dörfer mit mindestens 900 Abstand. Der Bund verdoppelt den lokalen Goldhandel und verbessert den Verkauf am Markt.',
  bastion:'Errichte in Reichweite eine Burg, ein Tor und acht Mauerabschnitte. Das Zentrum erhält dreifache Feuerkraft.',
  shrine:'Baue eine Kirche und erforsche Heilkunde und Skriptorium. Der Pilgerort repariert nahe Gebäude und heilt Truppen.'
};
export function projectBlock(g:State,t:Entity){
  const k=t.district;
  if(!k||t.kind!=='town'||t.left||t.monument)return 'Kein offenes Bauprojekt.';
  const {level,types}=settlement(g,t);
  if(level<3)return 'Erreiche Dorfstufe 3 mit sechs verschiedenen Gebäudetypen.';
  const p=g.p[t.side];
  if(k==='trade'&&!g.units.some(u=>u.kind==='town'&&u.side===t.side&&!u.left&&dist(t,u)>=900))return 'Ein zweites Dorfzentrum in mindestens 900 Entfernung fehlt.';
  if(k==='bastion'){
    const near=mine(g,t.side).filter(v=>!v.left&&dist(t,v)<405);
    if(!types.has('fort')||!near.some(v=>v.kind==='gate')||near.filter(v=>v.kind==='wall').length<8)return 'Baue im Dorf eine Burg, ein Tor und acht Mauerabschnitte.';
  }
  if(k==='shrine'&&(!types.has('church')||!p.tech.includes('medicine')||!p.tech.includes('schools')))return 'Du brauchst ein Gotteshaus mit Heilkunde und Skriptorium.';
  if(p.stock[2]<400||p.stock[3]<250)return 'Du brauchst 400 Gold und 250 Stein.';
  return '';
}
export function districtBlock(g:State,t:Entity,k:District){
  if(t.left||t.kind!=='town'||t.district)return 'Dorfzentrum nicht verfügbar.';
  const {types}=settlement(g,t);
  const need=({trade:'market',bastion:'barracks',shrine:'church'} as const)[k];
  if(!types.has(need))return title(need,g.p[t.side].civ)+' im Umkreis von 405 erforderlich.';
  if(g.p[t.side].stock[2]<150)return 'Du brauchst 150 Gold.';
  return '';
}
export function place(g:State,kind:Building,a:Point){
  if(!Number.isFinite(a.x)||!Number.isFinite(a.y))return 'Wähle einen Bauplatz.';
  if(kind!=='wall')a=snap(a);
  const radius=stats[kind].r;
  if(!barrierKind(kind)){
    const z=height(g,a);
    if(kind==='field'&&z>52&&!prepared(g,a))return 'Wähle flaches Ackerland im Tal.';
    for(const [x,y] of [[radius,0],[0,radius],[-radius,0],[0,-radius]]){
      if(Math.abs(height(g,{x:a.x+x,y:a.y+y})-z)>radius*(kind==='field'?.21:.71))return 'Zu steil. Wähle eine Kuppe oder Terrasse.';
    }
  }
  if(a.x<radius+30||a.x>g.w-radius-30||a.y<radius+68||a.y>g.h-radius-55)return 'Zu nah am Kartenrand.';
  if(!barrierKind(kind)&&g.opt.map==='furt'&&Math.abs(a.x-mid(g))<radius+75)return 'Fluss und Brücken müssen frei bleiben.';
  const z=solid(g,a,radius);
  if(z&&!barrierKind(kind))return terrainNames[z.type]+' · Hier ist kein Baugrund.';
  if(realms(g).some(s=>!g.p[s].out&&dist(keep(g,s),a)<radius+127))return 'Hier steht schon die Burg.';
  for(const u of g.units)if(building(u.kind)&&dist(a,u)<166){
    if(barrierKind(kind)&&barrierKind(u.kind)){
      if(dist(a,u)<20)return 'Hier steht schon eine Mauer.';
      continue;
    }
    if(kind==='field'&&u.kind==='field'&&Math.abs(u.x-a.x)+Math.abs(u.y-a.y)*2>=192)continue;
    const tiles=footprint(u.kind);
    if(dist(a,u)<radius+stats[u.kind].r+9||footprint(kind).some(f=>tiles.some(t=>a.x+f.x===u.x+t.x&&a.y+f.y===u.y+t.y)))return 'Hier steht schon ein Gebäude.';
  }
  if(g.earth?.sites.some(j=>segmentDistance(a,j)<radius+digWidth(j.kind)))return 'Hier arbeiten gerade Bauern.';
  if(barrierKind(kind))return '';
  if(g.flags.some(f=>dist(f,a)<radius+72)||g.nodes.some(n=>!n.felled&&dist(n,a)<radius+53))return 'Halte Vorkommen und Fahnen frei.';
  return '';
}
export function producer(g:State,s:Side,k:Item){
  const b=needs[k];
  if(!b)return 0;
  let id=-1,delay=Infinity;
  for(const u of g.units)if(u.side===s&&u.kind===b&&!u.left&&u.hp){
    const t=g.p[s].queue.reduce((sum,q)=>sum+(q.base===u.id?q.left:0),0);
    if(t<delay){delay=t;id=u.id}
  }
  return id;
}
export function learned(p:Player,k:Item){
  return tech(k)&&(p.tech.includes(k)||k==='age2'&&p.age>=2||k==='age3'&&p.age>=3||k==='age4'&&p.age>=4);
}
export function blocked(g:State,s:Side,k:Item):string{
  const p=g.p[s],b=needs[k];
  if(!civItem(p.civ,k))return "Anderes Volk.";
  if((k==='mounted'||k==='fealty')&&!p.tech.includes('iron'))return "Benötigt Stahl aus der Schmiede.";
  if(tech(k)){
    if(learned(p,k))return 'Bereits erforscht.';
    if(k==='repair'&&p.hp>=maxHP(p))return 'Deine Burg ist unbeschädigt.';
    if(p.queue.some(q=>q.kind===k))return 'Bereits in Auftrag gegeben.';
  }
  if((ages[k]||1)>p.age)return 'Erst ab Stufe '+ages[k]+' · '+eras[ages[k]!] +'.';
  if(b&&producer(g,s,k)<0)return 'Benötigt '+labels[b]+'.';
  if(building(k)){
    if(!g.units.some(u=>u.kind==='worker'&&u.side===s&&(!u.site||k==='wall')))return 'Kein Bauer verfügbar.';
  }else if(!tech(k)&&g.opt.limit){
    if(pop(g,s)+p.queue.filter(q=>!tech(q.kind)).length>=room(g,s))return room(g,s)>=g.opt.limit?'Bevölkerungsgrenze erreicht.':'Baue ein Haus für mehr Platz.';
  }
  const i=costs[k].findIndex((a,i)=>p.stock[i]<a);
  return i<0?'':'Es fehlen '+(costs[k][i]-p.stock[i])+' '+resources[i]+'.';
}
function pay(p:Player,kind:Item,m=1){costs[kind].forEach((a,i)=>p.stock[i]-=m*a)}
const point=(p:Point)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
export function order(g:State,s:Side,c:Order):string{
  if(g.winner!==null||!c)return 'Das Duell ist vorbei.';
  const p=g.p[s];const bad='Ungültiger Befehl.';
  if(p.out)return 'Dein Reich ist ausgeschieden.';
  if(c.op==='giveup'){dropRealm(g,s,'Aufgabe');return ''}
  if(c.op==='stance'){
    if(typeof c.hold!=='boolean'||!Array.isArray(c.ids))return bad;
    const ids=new Set(c.ids),units=mine(g,s).filter(u=>ids.has(u.id)&&(military(u.kind)||u.kind==='worker'));
    if(!units.length)return bad;
    for(const u of units){
      u.hold=c.hold;
      if(u.hold){u.retort=0;if(military(u.kind)){u.focus=0;u.march=false;u.route=[];u.goal=null}}
    }
    return '';
  }
  if(g.opt.mode==='battle'&&c.op!=='send'&&c.op!=='stop')return bad;
  if(c.op==='shape')return beginWorks(g,s,c);
  if(c.op==='recall'){
    const j=g.earth?.sites.find(a=>a.id===c.id&&a.side===s);
    if(!j)return 'Diese Baustelle ist nicht mehr aktiv.';
    endWorks(g,j,false);return '';
  }
  if(c.op==='monument'){
    const t=g.units.find(v=>v.side===s&&v.id===c.base);
    if(!t)return bad;
    const reason=projectBlock(g,t);if(reason)return reason;
    t.monument=true;p.stock[2]-=400;p.stock[3]-=250;return '';
  }
  if(c.op==='district'){
    const v=g.units.find(v=>v.id===c.base&&v.side===s&&v.kind==='town');
    if(!v||!Object.hasOwn(districts,c.kind))return bad;
    const why=districtBlock(g,v,c.kind);if(why)return why;
    p.stock[2]-=150;v.district=c.kind;return '';
  }
  if(c.op==='doctrine'){
    if(c.kind!=='warden'&&c.kind!=='campaign')return bad;
    if(p.doctrine===c.kind)return 'Bereits aktiv.';
    if(p.doctrine&&p.stock[2]<150)return 'Ein Wechsel kostet 150 Gold.';
    if(p.doctrine)p.stock[2]-=150;p.doctrine=c.kind;return '';
  }
  if(c.op==='gate'){
    const v=g.units.find(v=>v.side===s&&v.id===c.id&&v.kind==='wall'&&!v.left);
    if(!v)return 'Erst die Mauer fertigstellen.';
    if(p.stock[1]<35||p.stock[3]<26)return 'Du brauchst 35 Holz und 26 Stein.';
    p.stock[1]-=35;p.stock[3]-=26;v.kind='gate';v.hp+=170;return '';
  }
  if(c.op==='remove'){
    const v=g.units.find(v=>v.id===c.id&&v.side===s&&barrierKind(v.kind));
    if(!v)return bad;v.hp=0;g.units=g.units.filter(u=>u!==v);return '';
  }
  if(c.op==='wall'){
    if(!point(c.a)||!point(c.b))return bad;
    const why=blocked(g,s,'wall');if(why)return why;
    if(dist(c.a,c.b)>3850)return 'Baue diese Mauer in zwei Abschnitten.';
    const line=wallPlan(g,s,c.a,c.b);if(!line.length)return 'Hier steht schon eine Mauer.';
    if(line.length*12>p.stock[3])return 'Du brauchst '+line.length*12+' Stein.';
    for(const pos of line){const reason=place(g,'wall',pos);if(reason)return reason}
    const free=mine(g,s).filter(u=>u.kind==='worker'&&!u.site).sort((a,b)=>dist(a,c.a)-dist(b,c.a));
    for(const at of line){
      const site=spawn(g,s,'wall',at);site.left=times.wall*10;site.hp=96;site.axis=at.axis;
      const builder=free.shift();
      if(builder)startBuild(g,builder,site)
    }
    p.stock[3]-=line.length*12;return '';
  }
  if(c.op==='rally'){
    if(c.at&&!point(c.at))return bad;
    const base=c.base?g.units.find(u=>u.id===c.base&&u.side===s&&building(u.kind)&&!u.left):p;
    if(!base)return bad;
    base.rally=c.at?passable(g,c.at):null;return '';
  }
  if(c.op==='trade'){
    if(![0,1,3].includes(c.item)||typeof c.sell!=='boolean'||!g.units.some(u=>u.side===s&&u.kind==='market'&&!u.left))return bad;
    const take=c.sell?c.item:2;
    if(p.stock[take]<100)return 'Du brauchst 100 '+resources[take]+'.';
    p.stock[take]-=100;p.stock[c.sell?2:c.item]+=c.sell?(g.units.some(v=>v.side===s&&v.monument&&v.district==='trade')?90:60):100;return '';
  }
  if(c.op==='cancel'){
    const index=p.queue.findIndex(q=>q.id===c.id);
    if(index<0)return 'Auftrag schon beendet.';
    pay(p,p.queue.splice(index,1)[0].kind,-1);return '';
  }
  if(c.op==='buy'||c.op==='build'){
    const k=c.kind;
    if(typeof k!=='string'||!Object.hasOwn(costs,k)||building(k)!==(c.op==='build'))return bad;
    const why=blocked(g,s,k);if(why)return why;
    if(c.op==='build'){
      if(!point(c))return bad;
      const a=snap(c),problem=place(g,c.kind,a);if(problem)return problem;
      const list=mine(g,s).filter(u=>u.kind==='worker'&&!u.site).sort((a,b)=>Number(!!a.plot)-Number(!!b.plot)||dist(c,a)-dist(c,b));
      const builder=list.find(u=>Array.isArray(c.ids)&&c.ids.includes(u.id)&&(k!=="field"||!u.plot))||list[0];
      if(!builder)return 'Kein Bauer verfügbar.';
      const site=spawn(g,s,c.kind,a);site.left=times[k]*10;site.hp=Math.ceil(stats[k as Building].life*.2);
      startBuild(g,builder,site);pay(p,k);return '';
    }
    const base=c.base??producer(g,s,k);
    if(base!==0?!g.units.some(v=>v.id===base&&v.side===s&&building(v.kind)&&canTrain(v.kind,k)&&!v.left&&v.hp):!!needs[k])return 'Wähle das passende Gebäude.';
    const goth=p.civ==='goten'&&(k==='guard'||k==='spear'||k==='thane');
    const horse=p.civ==='perser'&&(k==='horse'||k==='rider');
    const total=Math.ceil(times[k]*10*(goth||horse?.8:1)*(military(k)&&p.tech.includes('drill')||tech(k)&&p.tech.includes('schools')?.75:1));
    p.queue.push({id:g.next++,kind:k as Mobile|Tech,left:total,total,base});pay(p,k);return '';
  }
  if(!Array.isArray(c.ids))return bad;
  const ids=new Set(c.ids);
  const list=mine(g,s).filter(u=>ids.has(u.id)&&!building(u.kind)&&!u.site);
  if(!list.length)return 'Wähle verfügbare Einheiten aus.';
  if(c.op==='tend'){
    const v=g.units.find(v=>v.kind==='field'&&!v.left&&v.id===c.id&&v.side===s);
    const worker=list.find(u=>u.kind==='worker');if(!v||!worker)return 'Wähle einen Bauern und ein fertiges Feld.';
    for(const a of g.units)if(a.plot===v.id)a.plot=0;
    worker.plot=v.id;worker.job=-1;aim(g,worker,v);return '';
  }
  if(c.op==='heal'){
    const v=g.units.find(v=>v.id===c.id&&allied(g,v.side,s)&&!building(v.kind));
    if(!v||!list.some(u=>u.kind==='priest'&&u!==v))return bad;
    for(const u of list)if(u.kind==='priest'&&u!==v){u.follow=v.id;u.goal=null}
    return '';
  }
  if(c.op==='work'){
    if(!Number.isInteger(c.node)||!g.nodes[c.node]||g.nodes[c.node].felled)return bad;
    const workers=list.filter(v=>v.kind==='worker');
    if(!workers.length)return 'Wähle zuerst Bauern aus.';
    workers.forEach(u=>assign(g,u,c.node));return '';
  }
  if(c.op==='stop'){for(const v of list){v.goal=null;v.march=false;v.focus=0;v.job=-1;v.follow=0;v.route=[];v.plot=0;v.retort=0;v.hold=true}return ''}
  if(c.op==='send'&&point(c)){
    const focus=g.units.find(v=>!allied(g,v.side,s)&&v.id===c.focus);
    if(c.formation!==undefined&&!formations.includes(c.formation))return bad;
    if(c.angle!==undefined&&!Number.isFinite(c.angle))return bad;
    const battle=g.opt.mode==='battle';
    const enemy=rival(g,s,c),assault=!battle&&dist(c,keep(g,enemy))<118;
    const form=c.formation||'block';
    const plan=formationPlan(g,list,c,form,c.angle);
    for(const {v,at,route} of plan){
      v.follow=0;v.plot=0;v.retort=0;v.hold=false;v.formation=form;
      const march=!!c.attack||assault||!!focus||form==='pincer';
      if(battle){
        v.route=[...route,at].map(p=>confine(g,p));v.goal=v.route.shift()!;v.march=march;
      }else{
        const dest=assault&&form!=='pincer'?keep(g,enemy):at;
        v.route=[...route,dest];aim(g,v,v.route.shift()!,march);
      }
      v.focus=focus&&form!=='pincer'?focus.id:0;v.job=-1;
    }
    return '';
  }
  return bad;
}
function passable(g:State,a:Point){
  let x=fit(a.x,42,g.w-42),y=fit(a.y,68,g.h-60);
  if(g.opt.map==='furt'&&Math.abs(x-mid(g))<77)y=g.flags[+(y>g.h/2)].y;
  const z=solid(g,{x,y},9);
  if(!z)return {x,y};
  let best=Infinity,result={x,y};
  for(let i=0;i<32;i++){
    const p={x:z.x+(z.r+15)*Math.cos(i*Math.PI/16),y:z.y+(z.r*.49+15)*Math.sin(i*Math.PI/16)};
    if(p.x<42||p.x>g.w-42||p.y<65||p.y>g.h-55||solid(g,p,8))continue;
    const d=dist(a,p);
    if(d<best){result=p;best=d}
  }
  return result;
}
type Rock=Point&{rx:number,ry:number,gate?:Side};
const rockCache=new WeakMap<State,{tick:number,items:Rock[]}>();
function obstacles(g:State){
  const found=rockCache.get(g);
  if(found&&found.tick===g.t)return found.items;
  const items:Rock[]=[];
  for(const z of g.land)if(!z.quarried&&(z.type===1||z.type===3))items.push({x:z.x,y:z.y,rx:z.r+6,ry:z.r*.49+6});
  for(const s of realms(g))if(!g.p[s].out)items.push({...keep(g,s),rx:115,ry:115});
  for(const b of g.units)if(building(b.kind)&&b.kind!=='field'&&!(barrierKind(b.kind)&&b.left))items.push({gate:b.kind==='gate'?b.side:undefined,x:b.x,y:b.y,rx:stats[b.kind].r+11,ry:stats[b.kind].r+11});
  rockCache.set(g,{tick:g.t,items});return items;
}
// Visibility graph around the obstructing ellipses. Search both flanks, then
// keep only the next visible corner in the snapshot so replays stay identical.
function detour(g:State,u:Entity,end:Point):Point{
  const rocks=obstacles(g);
  const contains=(a:Point,z:Rock)=>((a.x-z.x)/z.rx)**2+((a.y-z.y)/z.ry)**2<=1;
  // Use a moving local horizon. A march across a continent should not run
  // a complete visibility search to the opposite map edge for every unit.
  const length=dist(u,end),bound=length>1850?1060:Math.min(1900,length+380);
  const active=rocks.filter(z=>Math.abs(z.x-u.x)<bound+z.rx&&Math.abs(z.y-u.y)<bound+z.ry&&(z.gate===undefined||!allied(g,z.gate,u.side)));
  const barrier=(a:Point,b:Point)=>{
    let hit:Rock|undefined,near=Infinity;
    for(const z of active){
      if(Math.min(a.x,b.x)>z.x+z.rx||Math.max(a.x,b.x)<z.x-z.rx||Math.min(a.y,b.y)>z.y+z.ry||Math.max(a.y,b.y)<z.y-z.ry)continue;
      const x=(a.x-z.x)/z.rx,y=(a.y-z.y)/z.ry,dx=(b.x-a.x)/z.rx,dy=(b.y-a.y)/z.ry;
      const t=fit(-(x*dx+y*dy)/(dx*dx+dy*dy||1),0,1);
      if(!contains(end,z)&&t<near&&(x+t*dx)**2+(y+t*dy)**2<1&&!(t===0&&x*x+y*y<1)){near=t;hit=z}
    }
    return hit;
  };
  if(!barrier(u,end))return end;
  if(u.via&&dist(u,u.via)>12&&!barrier(u,u.via))return u.via;
  type Step={a:Point,first?:Point,cost:number,weight:number};
  const open:Step[]=[{a:u,cost:0,weight:0}],seen=new Map<Point,number>(),corners=new Map<Rock,Point[]>();
  const lo=g.opt.map==='furt'&&u.x>mid(g)?mid(g)+78:37;
  const hi=g.opt.map==='furt'&&u.x<mid(g)?mid(g)-78:g.w-37;
  let budget=180;
  while(open.length&&budget--){
    let idx=0;
    for(let i=1;i<open.length;i++)if(open[i].weight<open[idx].weight)idx=i;
    const cur=open.splice(idx,1)[0],a=cur.a;
    if((seen.get(a)??Infinity)<cur.cost)continue;
    const z=barrier(a,end);
    if(!z)return cur.first||end;
    const options=new Set<Rock>([z]);
    // Corners of adjacent obstacles let a party skirt a whole mountain chain.
    for(const other of active){
      const dx=z.x-other.x,dy=z.y-other.y,rx=z.rx+other.rx+44,ry=z.ry+other.ry+44;
      if(Math.abs(dx)<rx&&Math.abs(dy)<ry&&dx*dx/(rx*rx)+dy*dy/(ry*ry)<1)options.add(other);
    }
    for(const l of options){
      if(!corners.has(l)){
        const list:Point[]=[];
        for(let i=0;i<12;i++){
          const p={x:l.x+(l.rx*1.07+13)*Math.cos(i*Math.PI/6),y:l.y+(l.ry*1.07+13)*Math.sin(i*Math.PI/6)};
          if(p.x>=lo&&p.x<=hi&&p.y>=60&&p.y<g.h-43&&!active.some(k=>contains(p,k)))list.push(p);
        }
        corners.set(l,list);
      }
      for(const p of corners.get(l)!){
        const d=dist(a,p),cost=cur.cost+d;
        if(d<8||cost>=(seen.get(p)??Infinity)||barrier(a,p))continue;
        seen.set(p,cost);
        open.push({a:p,cost,weight:cost+dist(p,end),first:cur.first||p});
      }
    }
  }
  return end;
}
function move(g:State,u:Entity,a:Point){
  let x=a.x,y=a.y;
  const m=mid(g),dx=u.x-m;
  if(g.opt.map==='furt'){
    const river=Math.abs(dx)<77;
    const crossing=(dx<=-77&&x>m-77)||(dx>=77&&x<m+77);
    const lane=river?+(u.y>g.h/2):a===u.goal?u.lane:+(u.y+y>g.h);
    const bridge=g.flags[lane].y;
    if(crossing){
      const offset=((u.id%3)-1)*13;
      y=bridge+offset;x=m+Math.sign(dx)*(Math.abs(u.y-y)>18?93:70);
    }else if(river){
      if(Math.abs(x-m)<77&&Math.abs(y-bridge)>65)x=m+(u.side%2?90:-90);
      else x=fit(x,m-95,m+95);
      y=bridge+((u.id%3)-1)*13;
    }
  }
  const target={x,y};
  const turn=detour(g,u,target);
  u.via=turn===target?null:turn;x=turn.x;y=turn.y;
  const rise=(height(g,{x:u.x+(x-u.x)*Math.min(1,14/(dist(u,{x,y})||1)),y:u.y+(y-u.y)*Math.min(1,14/(dist(u,{x,y})||1))})-height(g,u))/14;
  const speed=stats[u.kind].speed*surfaceSpeed(g,u)*(g.p[u.side].doctrine==='campaign'&&military(u.kind)?1.16:1)*fit(1-rise*.52,.56,1.14)*(u.kind==='horse'&&g.p[u.side].tech.includes('breeding')?1.25:1);
  const d=Math.hypot(x-u.x,y-u.y),k=Math.min(speed/(d||1),1);
  if(Math.abs(x-u.x)>0.5)u.face=Math.sign(x-u.x);
  const next={x:u.x+k*(x-u.x),y:u.y+k*(y-u.y)};
  if(!solid(g,next)&&!g.units.some(v=>barrierKind(v.kind)&&!v.left&&(!allied(g,v.side,u.side)||v.kind!=='gate')&&dist(next,v)<stats[v.kind].r+4&&dist(next,v)<dist(u,v))){u.x=next.x;u.y=next.y;u.walk=d>.6}
}
export function damage(g:State,attacker:Kind|'castle',s:Side,target:Kind|'castle',defender:Side=other(s)){
  let n=attacker==='castle'?22:stats[attacker].damage;
  if(g.p[s].doctrine==='campaign'&&attacker==='ram')n*=1.35;
  if(g.p[defender].doctrine==='warden'&&(barrierKind(target)||target==='fort'||target==='tower'||target==='castle'))n*=.7;
  if(target==='thane'&&['bow','tower','fort','castle','rider','town'].includes(attacker))n*=.25;
  if(attacker==='thane'&&g.p[s].tech.includes('fealty'))n*=1.35;
  if(barrierKind(target)&&g.p[defender].tech.includes('buttress'))n*=.6;
  if(attacker==='spear'&&(target==='horse'||target==='rider'))n*=3;
  if(attacker==='horse'&&target==='bow')n*=1.8;
  if(attacker==='bow'&&target==='spear')n*=1.6;
  if(attacker==='guard'&&(target==='spear'||target==='ram'))n*=1.65;
  if(attacker==='ram')n*=building(target)||target==='castle'?1.75:.12;
  if((['bow','rider','castle','tower','fort','town'].includes(attacker))&&target==='ram')n*=.17;
  if(attacker==='bow'&&(building(target)||target==='castle'))n*=.42;
  const t=g.p[s].tech;
  if((attacker==='guard'||attacker==='spear')&&t.includes('elite')||attacker==='bow'&&t.includes('crossbow')||attacker==='horse'&&t.includes('cavalry'))n*=1.35;
  if(attacker==='ram'&&t.includes('siege')&&(target==='castle'||building(target)))n*=1.4;
  if((target==='castle'||building(target))&&g.p[defender].tech.includes('masonry'))n*=.8;
  if(military(attacker)&&g.p[s].tech.includes('iron'))n*=1.25;
  if(military(target)&&g.p[defender].tech.includes('mail'))n*=.8;
  return Math.round(n);
}
function hit(g:State,s:Side,at:Entity|Player,target:Entity|Player,where:Point){
  if(at.cd>0||peace(g))return;
  const k='kind' in at?at.kind:'castle';
  at.cd=k==='castle'?10:'district' in at&&at.district==='bastion'?6:stats[k].delay;at.shot={x:where.x,y:where.y};at.last=g.t;
  const defender='side' in target?target.side:g.p.indexOf(target) as Side;
  if(!('side' in target))target.attacker=s;
  const shield='kind' in target&&target.kind==='legion'&&target.formation==='block'&&g.p[defender].tech.includes('testudo')&&['bow','rider','tower','fort','castle'].includes(k)?.5:1;
  target.hp=Math.max(0,target.hp-Math.round(shield*damage(g,k,s,'kind' in target?target.kind:'castle',defender)*('monument' in at&&at.monument&&at.district==='bastion'?3:1)*('kind' in at&&height(g,at)-height(g,where)>25?1.25:1)));
  if('kind' in target){
    if(!target.hp)g.p[s].kills++;
    else if(!target.hold&&(military(target.kind)||target.kind==='worker')&&!target.retort){
      target.retort='kind' in at?at.id:-s-1;
      target.via=null;
    }
  }
}
function production(g:State,s:Side){
  const p=g.p[s],busy=new Set<number>();
  // Each producer advances its own first order, including research.
  p.queue=p.queue.filter(q=>{
    if(busy.has(q.base))return true;
    busy.add(q.base);
    if(--q.left>0)return true;
    const k=q.kind;
    if(tech(k)){
      if(k==='repair')p.hp=Math.min(p.hp+350,maxHP(p));
      else if(k==='age2')p.age=2;
      else if(k==='age3'){p.age=3;p.hp+=500}
      else if(k==='age4'){p.age=4;p.hp+=650}
      else p.tech.push(k);
    }else{
      const b=g.units.find(u=>u.id===q.base&&u.hp);
      if(q.base&&!b){pay(p,k,-1);return false}
      const origin=b||keep(g,s),radius=b?stats[b.kind].r+26:149;
      let at:Point=origin;
      for(let j=0;j<20;j++){
        const angle=.78+j*2.4;
        const a={x:origin.x+Math.cos(angle)*radius*(s%2?-1:1),y:origin.y+Math.sin(angle)*radius};
        at=passable(g,a);
        if(dist(at,a)<1&&!g.units.some(v=>dist(v,a)<stats[v.kind].r+19))break;
      }
      const u=spawn(g,s,k,at),rally=b?b.rally:p.rally;u.born=g.t;
      if(rally){
        const index=g.nodes.findIndex(n=>!n.felled&&dist(n,rally)<78);
        if(k==='worker'&&index>=0)assign(g,u,index);
        else aim(g,u,rally,true);
      }else if(k==='worker'){
        const {count}=economy(g,s);
        const ratios=[.41,.29,.19,.11].map((n,i)=>count[i]/n);
        const wanted=ratios.indexOf(Math.min(...ratios));
        let index=4*s+wanted;
        if(b){
          let best=Infinity;
          g.nodes.forEach((v,i)=>{if(v.felled)return;const weight=dist(b,v)*(v.item===wanted?.38:1);if(weight<best){best=weight;index=i}});
        }
        assign(g,u,index);
      }
    }
    return false;
  });
  if(!g.opt.limit&&g.t%50===0)p.stock[2]+=g.units.filter(u=>u.side===s&&u.kind==='house'&&!u.left).length;
  if(g.t%10===0){
    for(const a of g.units)if(a.side===s&&(a.kind==='church'||a.district==='shrine')&&!a.left&&a.hp){
      const amount=(p.tech.includes('medicine')?12:6)*(a.district?settlement(g,a).level:1);
      for(const v of g.units)if(v.hp&&allied(g,v.side,s)&&!v.left&&(!building(v.kind)||a.monument)&&v.hp<stats[v.kind].life&&dist(a,v)<(a.district?405:290))v.hp=Math.min(stats[v.kind].life,v.hp+amount);
    }
    if(p.doctrine==='warden')for(const v of g.units)if(v.side===s&&v.hp&&!v.left&&barrierKind(v.kind)&&g.t-v.last>50)v.hp=Math.min(stats[v.kind].life,v.hp+4);
    const {rate}=economy(g,s);
    rate.forEach((v,i)=>p.stock[i]+=v);
    // A stranded settlement can always recruit another villager.
    if(!g.units.some(u=>u.side===s&&u.kind==='worker'))p.stock[0]+=2;
  }
}
// Spans over water and stone are built from shore. A worker need never
// walk onto an impassable tile or teleport across a river.
function startBuild(g:State,u:Entity,site:Entity){
  u.site=site.id;
  const bank=barrierKind(site.kind)&&g.opt.map==='furt'&&Math.abs(site.x-mid(g))<99;
  aim(g,u,bank?{x:mid(g)+(u.x<mid(g)?-113:113),y:site.y}:site);
}
function work(g:State,u:Entity){
  const dig=g.earth?.sites.find(j=>j.id===u.site);
  if(dig){digWork(g,u,dig);return}
  const a=g.units.find(b=>b.id===u.site);
  if(!a||!a.hp||!a.left){
    u.site=0;u.goal=null;if(u.job>=0)assign(g,u,u.job);return;
  }
  const span=barrierKind(a.kind);
  const reach=span?55:stats[a.kind].r+19;
  if(dist(span&&u.goal?u.goal:a,u)>reach){move(g,u,u.goal||a);return}
  if(!span)u.goal=null;
  a.left--;
  const total=times[a.kind]*10,life=stats[a.kind].life;
  a.hp=Math.min(life,a.hp+Math.floor((a.left+1)*life*.8/total)-Math.floor(a.left*life*.8/total));
  if(!a.left){
    u.site=0;
    u.goal=null;
    if(a.kind==='field'){u.job=-1;u.plot=a.id;aim(g,u,a)}
    else if(u.job>=0)assign(g,u,u.job);
    else if(u.plot){const field=g.units.find(v=>v.id===u.plot);if(field)aim(g,u,field)}
  }
}
// Self-defence interrupts an order without throwing away the destination, job or formation.
function retaliate(g:State,u:Entity){
  const id=u.retort!;
  const castle=id<0?(-id-1) as Side:null;
  const foe=castle===null?g.units.find(v=>v.id===id&&v.hp):g.p[castle];
  const point=castle===null?foe as Entity:keep(g,castle);
  if(!foe||foe.hp<=0||peace(g)||u.hold){
    u.retort=0;u.via=null;
    if(u.kind==='worker'&&!u.site&&u.job>=0)assign(g,u,u.job);
    return false;
  }
  const range=stats[u.kind].range+(u.kind==='bow'&&g.p[u.side].tech.includes('fletching')?45:0)+(u.kind==='rider'&&g.p[u.side].tech.includes('mounted')?55:0);
  const reach=castle!==null?102:'kind' in foe&&building(foe.kind)?stats[foe.kind].r:0;
  if(dist(u,point)<=range+reach){u.face=Math.sign(point.x-u.x)||1;hit(g,u.side,u,foe,point)}
  else move(g,u,point);
  return true;
}
function combat(g:State,u:Entity){
  const s=u.side,st=stats[u.kind],opp=rival(g,s,u),base=keep(g,opp),mobile=st.speed>0;
  if(u.retort&&retaliate(g,u))return;
  if(u.kind==='worker'){
    if(u.site)work(g,u);
    else if(u.plot){
      const field=g.units.find(v=>v.id===u.plot);
      if(!field){u.plot=0;return}
      if(dist(u,field)<78)field.crop=((field.crop||0)+1)%220;
      const a={x:field.x+Math.sin(g.t*.067+u.id)*37,y:field.y+Math.cos(g.t*.043)*17};
      if(dist(u,a)>7)move(g,u,a);else u.goal=null;
    }else if(u.goal){if(dist(u,u.goal)>10)move(g,u,u.goal);else u.goal=null}
    return;
  }
  if(u.kind==='priest'){
    const radius=g.p[s].tech.includes('pastoral')?230:158;
    const follow=g.units.find(v=>v.id===u.follow&&v.hp);
    if(follow&&dist(follow,u)>radius*.7)move(g,u,follow);
    else if(u.goal){if(dist(u,u.goal)>12)move(g,u,u.goal);else u.goal=null}
    if(u.cd<=0){
      const near=g.units.filter(v=>allied(g,v.side,s)&&v!==u&&v.hp&&!building(v.kind)&&v.hp<stats[v.kind].life&&dist(v,u)<=radius);
      const target=follow&&near.includes(follow)?follow:near.sort((a,b)=>a.hp/stats[a.kind].life-b.hp/stats[b.kind].life)[0];
      if(target){
        target.hp=Math.min(stats[target.kind].life,target.hp+(g.p[s].tech.includes('medicine')?24:16));
        target.healed=g.t;u.face=Math.sign(target.x-u.x)||1;u.shot={x:target.x,y:target.y};u.last=g.t;u.cd=10;
      }
    }
    return;
  }
  if(!st.damage||u.left)return;
  if(u.route?.length&&u.goal){
    if(dist(u,u.goal)>26){move(g,u,u.goal);return}
    aim(g,u,u.route.shift()!,u.march);return;
  }
  if(mobile&&u.goal&&!u.march){
    if(dist(u,u.goal)>17){move(g,u,u.goal);return}
    u.goal=null;
  }
  if(peace(g)){if(u.goal&&dist(u,u.goal)>25)move(g,u,u.goal);return}
  let target:Entity|undefined,near=Infinity,priority=Infinity;
  const range=st.range+(u.district==='bastion'?140:0)+(u.kind==='rider'&&g.p[s].tech.includes('mounted')?55:0)+(u.kind==='bow'&&g.p[s].tech.includes('fletching')?45:0);
  const ram=u.kind==='ram',radius=range+(mobile?100:0);
  for(const v of g.units){
    if(allied(g,v.side,s)||!v.hp)continue;
    const direct=u.focus===v.id,isHouse=building(v.kind);
    if(!direct&&Math.abs(v.x-u.x)>radius+70)continue;
    const d=dist(u,v)-(isHouse?stats[v.kind].r:0);
    if(u.hold&&d>range)continue;
    if(!direct&&(d>radius||ram&&!isHouse&&u.goal))continue;
    const weight=direct?-10000:d+(!ram&&isHouse?50:0);
    if(weight<priority){target=v;near=d;priority=weight}
  }
  if(target&&near<=range){
    u.face=Math.sign(target.x-u.x)||1;hit(g,s,u,target,target);
  }else if(mobile&&dist(base,u)<=range+102&&(!target||target.id!==u.focus)){
    u.face=Math.sign(base.x-u.x)||1;hit(g,s,u,g.p[opp],base);
  }else if(target&&mobile)move(g,u,target);
  else if(u.goal){if(dist(u,u.goal)>15)move(g,u,u.goal);else u.goal=null}
}
function separate(g:State){
  const midX=mid(g),bases=realms(g).filter(s=>!g.p[s].out).map(s=>keep(g,s));
  // Local crowd checks keep far-away armies independent at high population.
  const cells=new Map<number,Entity[]>(),large=g.units.length>80;
  const cell=(p:Point)=>Math.floor(p.x/128)+Math.floor(p.y/128)*1024;
  if(large)for(const v of g.units){
    const key=cell(v),bucket=cells.get(key);
    if(bucket)bucket.push(v);else cells.set(key,[v]);
  }
  const adjacent=new Map<number,Entity[]>();
  function nearby(key:number){
    const found=adjacent.get(key);if(found)return found;
    const list:Entity[]=[];
    for(const dy of [-1024,0,1024])for(const dx of [-1,0,1]){
      const group=cells.get(key+dy+dx);
      if(group)list.push(...group);
    }
    adjacent.set(key,list);return list;
  }
  for(const u of g.units){
    if(building(u.kind))continue;
    const prev={x:u.x,y:u.y};
    for(const v of large?nearby(cell(u)):g.units){
      if(u===v||v.kind==='field'||v.kind==='gate'&&allied(g,v.side,u.side)||barrierKind(v.kind)&&v.left||Math.abs(u.x-v.x)>86||Math.abs(u.y-v.y)>86)continue;
      const gap=building(v.kind)?stats[v.kind].r+9:stats[u.kind].r+stats[v.kind].r-5;
      const d=dist(u,v);if(d>=gap)continue;
      const k=(gap-d)*(building(v.kind)?.69:.34)/(d||1);
      u.x+=(u.x-v.x||(d?0:1))*k;u.y+=(u.y-v.y||(d?0:.3))*k;
    }
    for(const b of bases){
      const d=dist(b,u);
      if(d<112){u.x=b.x+112*(u.x-b.x||.01)/(d||1);u.y=b.y+112*(u.y-b.y)/(d||1)}
    }
    if(g.opt.map==='furt'&&Math.abs(u.x-midX)<77){
      const y=g.flags[+(u.y>g.h/2)].y;
      if(Math.abs(u.y-y)>48)u.x=midX+(u.x<midX?-79:79);
      else u.y=fit(u.y,y-27,y+27);
    }
    if(solid(g,u)){u.x=prev.x;u.y=prev.y}
    u.x=fit(u.x,36,g.w-36);u.y=fit(u.y,59,g.h-40);
  }
}
export const flagGoal=(g:State)=>g.opt.minutes?Math.min(360,g.opt.minutes*24):720;
function flags(g:State){
  if(peace(g))return;
  for(const f of g.flags){
    if(g.p.length>2){
      const contenders=new Set(g.units.filter(v=>military(v.kind)&&dist(v,f)<142).map(v=>teamOf(g,v.side)));
      if(contenders.size===1){
        const id=[...contenders][0];
        if(f.challenger!==id){f.control=0;f.challenger=id}
        if(f.owner===id)f.control=0;
        else if(++f.control>=45){f.control=0;f.owner=id}
      }else f.control=0;
      if(f.owner>=0&&g.t%10===0)g.p[f.owner].score++;
      continue;
    }
    const nearby=[0,0];
    for(const u of g.units)if(military(u.kind)&&dist(u,f)<142)nearby[u.side]++;
    const sign=+!!nearby[0]-+!!nearby[1];
    if(sign){
      f.control=fit(f.control+sign,-45,45);
      if(f.control===0)f.owner=-1;
      if(Math.abs(f.control)===45)f.owner=f.control>0?0:1;
    }
    if(f.owner>=0&&g.t%10===0)g.p[f.owner].score++;
  }
}
export function tick(g:State){
  if(g.winner!==null)return;
  g.t++;
  if(g.opt.mode==='battle'){battleTick(g);return}
  for(const s of realms(g)){
    if(g.p[s].out)continue;
    production(g,s);const p=g.p[s];p.cd--;
    if(p.cd<=0&&!peace(g)){
      const b=keep(g,s);let enemy:Entity|undefined,near=278;
      for(const u of g.units)if(!allied(g,u.side,s)&&u.hp&&!building(u.kind)){const d=dist(b,u);if(d<near){enemy=u;near=d}}
      if(enemy)hit(g,s,p,enemy,enemy);
    }
  }
  for(let n=0;n<g.units.length;n++){
    const u=g.units[g.t%2?n:g.units.length-1-n];if(!u.hp)continue;
    u.walk=false;u.cd--;combat(g,u);
  }
  if(g.units.some(u=>u.hp===0)){
    g.units=g.units.filter(u=>u.hp);
    for(const s of realms(g)){
      const p=g.p[s];
      p.queue=p.queue.filter(q=>{if(!q.base||g.units.some(u=>u.id===q.base))return true;pay(p,q.kind,-1);return false});
    }
  }
  if(g.t%10===0)for(const a of g.units)if(a.left&&!g.units.some(u=>u.site===a.id)){
    const b=mine(g,a.side).filter(u=>u.kind==='worker'&&!u.site).sort((v,w)=>dist(v,a)-dist(w,a))[0];
    if(b)startBuild(g,b,a)
  }
  if(g.earth?.sites.length)for(const j of g.earth.sites){
    if(j.work>=j.total)endWorks(g,j,true);
    else if(!g.units.some(u=>u.site===j.id))endWorks(g,j,false);
    else if(g.t-j.last>260)endWorks(g,j,false);
  }
  separate(g);flags(g);
  for(const s of realms(g))if(!g.p[s].hp&&!g.p[s].out){
    if(g.opt.mode!=='realm'){dropRealm(g,s,'Burg zerstört');continue}
    const victor=g.p[g.p[s].attacker??rival(g,s)];
    victor.crowns=(victor.crowns||0)+1;
    g.p[s].hp=maxHP(g.p[s]);g.truce=g.t+1200;
    for(const v of g.units)if(military(v.kind)&&!allied(g,v.side,s)&&dist(v,keep(g,s))<680){v.route=[];aim(g,v,keep(g,v.side))}
  }
  if(g.winner!==null)return;
  const scores=new Map<number,number>();
  for(const s of realms(g))if(!g.p[s].out){
    const t=teamOf(g,s);
    scores.set(t,(scores.get(t)||0)+g.p[s].hp);
    if(g.opt.mode==='flags'&&g.p[t].score>=flagGoal(g)){g.reason='Fahnensieg';g.winner=t;return}
  }
  if(g.t>=end(g)){
    const ranked=[...scores].map(([t,hp])=>({t,score:hp+(g.opt.mode==='flags'?g.p[t].score*1e5:0)})).sort((a,b)=>b.score-a.score);
    g.reason='Zeit abgelaufen';g.winner=ranked[0].score===ranked[1]?.score?g.p.length:ranked[0].t;
  }
}
export function advance(g:State,t:number){while(g.t<t&&g.winner===null)tick(g)}
export function bot(g:State){
  if(g.opt.mode==='sandbox'||g.t%10||g.t<20||g.winner!==null)return;
  if(g.opt.mode==='battle'){battleBot(g);return}
  const sec=g.t/10,p=g.p[1],level=g.opt.ai,own=mine(g,1),army=troops(g,1),home=keep(g,1);
  const count=(kind:Kind)=>own.filter(u=>u.kind===kind).length;
  function build(kind:Building){
    if(blocked(g,1,kind))return false;
    for(let i=0;i<60;i++){
      const radius=212+Math.floor(i/9)*131;
      const theta=(i%9-4)*.443;
      const x=home.x-radius*Math.cos(theta),y=home.y+radius*Math.sin(theta);
      if(!order(g,1,{op:'build',kind,x,y}))return true;
    }
    return false;
  }
  const buy=(kind:Item)=>!order(g,1,{op:'buy',kind});
  if(count('worker')===0)buy('worker');
  if(room(g,1)-pop(g,1)-p.queue.length<4&&room(g,1)<g.opt.limit&&!own.some(u=>u.kind==='house'&&u.left))build('house');
  if(!count('barracks'))build('barracks');
  if(sec>125&&p.age>=2&&!count('church'))build('church');
  if(sec>170&&p.age>=2&&!count('town'))build('town');
  if(sec>210&&p.age>=3&&!count('fort'))build('fort');
  if(sec>18&&!count('range'))build('range');
  if(!count('mill')&&sec>27)build('mill');
  if(sec>75&&count('tower')<level&&sec%21===0)build('tower');
  if(sec>[140,66,47][level]&&p.age===1)buy('age2');
  if(p.age>=2){
    if(!count('stable'))build('stable');
    if(!count('forge'))build('forge');
    if(p.age>=3&&!count('works'))build('works');
    if(level>0&&sec>80&&!count('farm'))build('farm');
    if(sec>270&&p.age===3)buy('age4');
    if(sec>155&&p.age===2)buy('age3');
    if(!p.tech.includes('tools'))buy('tools');
    else if(!p.tech.includes('iron'))buy('iron');
    else for(const k of ['plow','drill','mail','breeding','fletching','masonry','siege','elite','crossbow','cavalry'] as const)if(buy(k))break;
  }
  if(count('worker')<[10,15,20][level]&&sec%[19,12,8][level]===0)buy('worker');
  const threat=troops(g,0).filter(u=>dist(home,u)<550);
  if(threat.length&&sec%4===0){
    const defenders=army.filter(v=>dist(v,home)<670);
    if(defenders.length)order(g,1,{op:'send',ids:defenders.map(u=>u.id),x:threat[0].x,y:threat[0].y,attack:true});
  }
  if(p.queue.length<2&&army.length<40+level*30&&sec%[11,7,5][level]===0){
    const turn=Math.floor(sec/[11,7,5][level]);
    const trained:Soldier=threat.some(u=>u.kind==='horse')?'spear':p.age>=3&&turn%4===0?'ram':turn%3===0?'horse':turn%3===1?'bow':'guard';
    if(!(turn%5===0&&buy(p.civ==='rom'?'legion':p.civ==='perser'?'rider':'thane'))&&!buy(trained))buy(turn%2?'guard':'spear')||buy('guard');
  }
  if(sec%[92,58,39][level]===0&&!threat.length&&!peace(g)){
    const group=army.filter(v=>!v.march||!v.goal||dist(v,home)<490);
    if(!group.length)return;
    const spot=g.flags.find(v=>v.owner!==1);
    const n=spot&&(g.opt.mode==='flags'||level>0)?Math.min(4,Math.ceil(group.length*.35)):0;
    if(n&&spot)order(g,1,{op:'send',ids:group.slice(0,n).map(u=>u.id),x:spot.x,y:spot.y,attack:true});
    if(group.length>n)order(g,1,{op:'send',ids:group.slice(n).map(u=>u.id),...keep(g,0),attack:true});
  }
}

// Cohorts retain their own casualty counts. Only their centres need pathfinding.
export const formations=['block','line','wedge','pincer','ring'] as const;
export type Formation=typeof formations[number];
export const formationLabel={block:'Block',line:'Linie',wedge:'Keil',pincer:'Zange',ring:'Ring'};
export const mounted=(v:Entity)=>v.kind==='horse'||v.kind==='rider';
export function centerOf(list:Point[]){
  const p={x:0,y:0};for(const v of list){p.x+=v.x;p.y+=v.y}
  return {x:p.x/(list.length||1),y:p.y/(list.length||1)};
}
function confine(g:State,a:Point){return {x:fit(a.x,42,g.w-42),y:fit(a.y,42,g.h-42)}}
export function formationPlan(g:State,list:Entity[],dest:Point,form:Formation,angle?:number){
  const n=list.length,from=centerOf(list),battle=g.opt.mode==='battle';
  const theta=angle??(dist(from,dest)<6?(battle?(list[0]?.side?1:-1)*Math.PI/2:list[0]?.side?Math.PI:0):Math.atan2(dest.y-from.y,dest.x-from.x));
  const dx=Math.cos(theta),dy=Math.sin(theta);
  const local=(side:number,front:number)=>({x:dest.x+dx*front-dy*side,y:dest.y+dy*front+dx*side});
  const lateral=(u:Point)=>u.y*dx-u.x*dy;
  const forward=(u:Point)=>u.x*dx+u.y*dy;
  const units=list.slice().sort((a,b)=>lateral(a)-lateral(b)||a.id-b.id);
  const spacing=battle?38:form==='block'?32:40;
  const cols=Math.ceil(Math.sqrt(n)*(form==='line'?2.9:1.28)),rows=Math.ceil(n/cols);
  const back=(u:Entity)=>u.kind==='priest'?3:u.kind==='bow'||u.kind==='rider'?2:0;
  if(form==='block'||form==='line'){
    units.sort((a,b)=>back(a)-back(b)||forward(b)-forward(a));
    for(let i=0;i<n;i+=cols)units.splice(i,cols,...units.slice(i,i+cols).sort((a,b)=>lateral(a)-lateral(b)));
  }
  const split=form==='pincer'&&n>=3;
  const wings=Math.min(Math.floor(n/2),Math.max(1,Math.round(n*.32)));
  if(split){
    const riders=units.filter(mounted),foot=units.filter(u=>!mounted(u));
    units.splice(0,n,...riders.slice(0,Math.floor(riders.length/2)),...foot,...riders.slice(Math.floor(riders.length/2)));
  }
  const radius=Math.max(battle?155:68,spacing*Math.sqrt(n)*.65);
  return units.map((v,i)=>{
    const row=Math.floor(i/cols),width=Math.min(cols,n-row*cols);
    let at=local((i%cols-(width-1)/2)*spacing,((rows-1)/2-row)*spacing);
    const route:Point[]=[];
    if(form==='wedge'){
      const depth=Math.floor(Math.sqrt(i)),lane=i-depth*depth-depth;
      at=local(lane*spacing,(Math.sqrt(n)*.58-depth)*spacing);
    }
    if(form==='ring'&&n>1){
      const size=Math.max(6,Math.ceil(Math.sqrt(n)*3.2)),r=Math.max(spacing,spacing*(Math.min(size,n)/(2*Math.PI)+Math.floor(i/size)));
      const a=i/Math.min(size,n)*Math.PI*2;
      at=local(r*Math.sin(a),r*Math.cos(a));
    }
    if(split){
      const sign=i<wings?-1:i>=n-wings?1:0;
      const j=sign<0?i:sign>0?n-i-1:i-wings;
      const wide=Math.max(2,Math.ceil(Math.sqrt(n)*1.48));
      if(!sign){
        at=local((j%wide-(Math.min(wide,n-2*wings)-1)/2)*spacing,-radius*.68-Math.floor(j/wide)*spacing);
      }else{
        const depth=Math.floor(j/Math.max(1,Math.ceil(wings/3))),r=radius+depth*spacing;
        const a=Math.PI*.57*(((j*3)%wings+.5)/wings);
        route.push(local(sign*(r+spacing*2),-radius*.85+(j%4)*spacing));
        route.push(local(sign*(r+spacing*1.6),radius*.55+(j%4)*spacing*.5));
        if(a>.89)route.push(local(sign*r*.72,r*.99));
        at=local(sign*r*Math.cos(a*.88),r*Math.sin(a*.88));
      }
    }
    return {v,at,route};
  });
}
function deploy(g:State){
  g.w=2304;g.h=1920;
  for(const s of realms(g)){
    const sign=s%2?-1:1,cy=g.h/2+sign*(g.p.length>2?605:365);
    for(const wing of [-1,0,1]){
      const cols=wing===0?18:5,rows=wing===0?7:4;
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const civ=g.p[s].civ;
        const kind=wing?'horse':j>=5?'bow':j===1?'spear':civ==='rom'?'legion':civ==='goten'?'thane':'guard';
        const u=spawn(g,s,kind,{x:g.w/2+wing*486+(i-(cols-1)/2)*38,y:cy+sign*((j-(rows-1)/2)*38-(wing?40:0))});
        if(s>=2){const y=u.x-g.w/2;u.x=g.w/2-sign*790-(u.y-cy);u.y=g.h/2+y}
        u.wing=wing;u.heading=s>=2?(sign===1?0:Math.PI):-sign*Math.PI/2;u.hp=wing?256:400;u.hold=false;
      }
    }
  }
}
export function armyStrength(g:State,s:Side){
  let foot=0,horse=0;
  for(const u of g.units)if(u.side===s&&military(u.kind)){
    const count=g.opt.mode==='battle'?Math.ceil(u.hp):1;
    if(mounted(u))horse+=count;else foot+=count;
  }
  return {foot,horse,total:foot+horse};
}
function battleBot(g:State){
  if(g.t<60||g.t%60!==0)return;
  const army=troops(g,1),foe=troops(g,0);
  if(!foe.length||!army.length)return;
  const aim=centerOf(foe),wings=army.filter(mounted);
  const ids=(g.t===60?army:army.filter(u=>!u.goal&&!u.route?.length&&g.t-u.last>35)).map(v=>v.id);
  if(ids.length)order(g,1,{op:'send',attack:true,ids,...aim,formation:g.opt.ai===2&&g.t===60?'pincer':'block'});
  if(g.t===120&&g.opt.ai===1&&wings.length)order(g,1,{op:'send',attack:true,ids:wings.map(v=>v.id),...aim,formation:'pincer'});
}
function battleTick(g:State){
  const forces=realms(g).map(s=>g.units.filter(u=>!allied(g,s,u.side))),losses=new Map<Entity,{damage:number,side:Side}>();
  for(const v of g.units){
    v.walk=false;v.cd--;
    const horse=mounted(v),archer=v.kind==='bow',range=archer?207:55;
    let enemy:Entity|undefined,near=Infinity;
    for(const b of forces[v.side]){
      const d=(v.x-b.x)**2+(v.y-b.y)**2;
      if(d<near){enemy=b;near=d}
    }
    if(!enemy)continue;
    if(v.retort&&!v.hold){
      const attacker=forces[v.side].find(u=>u.id===v.retort);
      if(!attacker)v.retort=0;
      else if(near>range*range){enemy=attacker;near=(enemy.x-v.x)**2+(enemy.y-v.y)**2}
    }
    near=Math.sqrt(near);
    const bypass=!!v.route?.length;
    const locked=near<=range&&(v.retort||!v.goal||v.march&&!bypass||near<31);
    if(locked){
      if(v.cd<=0){
        const full=horse?256:400;
        const arc=Math.atan2(v.y-enemy.y,v.x-enemy.x);
        const rear=Math.cos(arc-(enemy.heading||0))<-.2;
        const force=(archer?6:horse?13:10)*(.34+.66*v.hp/full);
        const counter=v.kind==='spear'&&mounted(enemy)?2:horse&&enemy.kind==='bow'?2:1;
        const guard=enemy.formation==='block'&&enemy.kind==='legion'&&!rear?.65:1;
        const damage=Math.ceil(force*counter*guard*(rear?1.65:1));
        if(!enemy.hold&&!enemy.retort)enemy.retort=v.id;
        losses.set(enemy,{damage:(losses.get(enemy)?.damage||0)+damage,side:v.side});
        v.cd=archer?17:9;v.last=g.t;v.shot={x:enemy.x,y:enemy.y};
      }
      continue;
    }
    let target:Point|null=v.goal;
    if(v.retort&&!v.hold)target=enemy;
    else if(!bypass&&v.march&&near<range+93)target=enemy;
    else if(!target&&!v.hold&&v.march)target=enemy;
    if(!target)continue;
    const d=dist(v,target),step=Math.min(d,horse?6.2:3.1);
    if(target===v.goal&&d<12){v.goal=v.route?.shift()||null;continue}
    const heading=Math.atan2(target.y-v.y,target.x-v.x);
    v.heading=heading;v.x+=Math.cos(heading)*step;v.y+=Math.sin(heading)*step;v.walk=true;
  }
  for(const [u,{damage,side}] of losses){
    const casualties=Math.min(u.hp,damage);u.hp-=casualties;g.p[side].kills+=casualties;
  }
  if(losses.size)g.units=g.units.filter(u=>u.hp>0);
  const cells=new Map<number,Entity[]>();
  for(const v of g.units){
    const cell=Math.floor(v.x/64)+Math.floor(v.y/64)*100;
    for(const off of [-101,-100,-99,-1,0,1,99,100,101]){
      const bucket=cells.get(cell+off);if(!bucket)continue;
      for(const b of bucket){
        const d=dist(v,b),gap=v.side===b.side?32:37;
        if(d>gap)continue;
        const k=.48*(gap-d)/(d||1),dx=(v.x-b.x||(d?0:1))*k,dy=(v.y-b.y)*k;
        v.x+=dx;v.y+=dy;b.x-=dx;b.y-=dy;
      }
    }
    if(!cells.has(cell))cells.set(cell,[]);cells.get(cell)!.push(v);
  }
  for(const v of g.units){v.x=fit(v.x,25,g.w-25);v.y=fit(v.y,25,g.h-25)}
  if(losses.size)for(const s of realms(g))if(!g.p[s].out&&armyStrength(g,s).total<3032)dropRealm(g,s,'Das geschlagene Heer zieht sich zurück.');
}

// Earthworks use the same height samples as picking, movement, building and combat.
// Only changed samples live in the save. The cached natural mesh stays immutable.
export const toolshed=['level','raise','cut','road','clear','plant'] as const;
export type Tool=typeof toolshed[number];
export const toolLabel={level:'Ebnen',raise:'Anheben',cut:'Abtragen',road:'Weg',clear:'Roden',plant:'Pflanzen'};
export const toolGuide={
  level:'Ersten Punkt als Höhe wählen, dann die Fläche aufziehen.',
  raise:'Eine Kuppe aufschütten oder einen langen Erdwall ziehen.',
  cut:'Boden absenken. Einen Felsgrat mittig markieren, um ihn abzubauen.',
  road:'Anfang und Ende setzen. Auf dem Weg läuft jeder 35 % schneller.',
  clear:'Wald auswählen. Die Bauern gewinnen Holz und schaffen Baugrund.',
  plant:'Eine freie Stelle aufforsten. Der Wald liefert Holz.'
};
export type Stroke={kind:Tool,a:Point,b:Point};
type Change=[number,number,number];
export type Worksite=Stroke&{id:number,side:Side,work:number,total:number,last:number,stage:number,delta:Change[],node?:number,rock?:number};
type Earth={sites:Worksite[],patch:Record<number,number>,roads:Stroke[],revision:number};
const changedMesh=new WeakMap<State,Relief>();
function copyMesh(g:State){
  const base=bedrock(g),m={...base,z:base.z.slice(),stone:base.stone.slice()};
  if(g.earth)for(const key in g.earth.patch){
    m.z[+key]=g.earth.patch[key];m.stone[+key]=0;
  }
  changedMesh.set(g,m);return m;
}
export function relief(g:State){
  if(!g.earth?.revision)return bedrock(g);
  return changedMesh.get(g)||copyMesh(g);
}
function prepared(g:State,a:Point){
  return g.earth?.patch[Math.round(a.x/STEP)+Math.round(a.y/STEP)*relief(g).nx]!==undefined;
}
export function along({a,b}:Stroke,f:number){return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}}
export function segmentDistance(p:Point,{a,b}:Stroke){
  const x=b.x-a.x,y=b.y-a.y;
  const f=fit(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);
  return Math.hypot(p.x-a.x-x*f,p.y-a.y-y*f);
}
export const digWidth=(k:Tool)=>k==='level'?120:k==='road'?17:k==='raise'?76:k==='cut'?69:65;
export function surfaceSpeed(g:State,p:Point){
  return g.earth?.roads.some(r=>segmentDistance(p,r)<23)?1.35:1;
}
const soloTool=(k:Tool)=>k==='plant'||k==='clear';
export function stroke(g:State,kind:Tool,start:Point,end=start):Stroke{
  let a=snap(start),b=snap(end);
  if(kind==='clear'){
    const n=g.nodes.find(v=>v.item===1&&!v.felled&&dist(start,v)<96);
    if(n)a={x:n.x,y:n.y};
  }
  if(kind==='cut'){
    const ridge=g.land.find(v=>v.type===1&&!v.quarried&&inside(start,v,0));
    if(ridge){a={x:ridge.x,y:ridge.y};b=a}
  }
  return {kind,a,b:soloTool(kind)?a:b};
}
export function crew(g:State,s:Side,ids:number[],a:Point){
  const candidates=g.units.filter(u=>u.hp&&u.kind==='worker'&&u.side===s&&!u.site);
  const picked=ids.length?candidates.filter(u=>ids.includes(u.id)):[];
  if(picked.length)return picked;
  if(ids.some(id=>g.units.some(u=>u.id===id&&u.side===s&&u.kind==='worker')))return [];
  return candidates.sort((v,w)=>Number(!!v.plot)-Number(!!w.plot)||dist(a,v)-dist(a,w)).slice(0,3);
}
export function checkWorks(g:State,s:Side,r:Stroke){
  const {kind,a,b}=r,w=digWidth(kind);
  if(dist(a,b)>960)return 'Bitte in kürzere Abschnitte teilen.';
  if([a,b].some(v=>v.x<58||v.x>g.w-58||v.y<80||v.y>g.h-65))return 'Zu nah am Kartenrand.';
  if(kind==='clear'&&!g.nodes.some(n=>n.item===1&&!n.felled&&dist(a,n)<1))return 'Markiere einen Wald.';
  if(kind==='plant'&&g.nodes.some(n=>!n.felled&&dist(n,a)<135))return 'Zu nah an einem anderen Vorkommen.';
  if(kind==='road'&&dist(a,b)<35)return 'Setze noch das Wegende.';
  if(g.opt.map==='furt'&&Math.min(a.x,b.x)<mid(g)+78&&Math.max(a.x,b.x)>mid(g)-78)return 'Fluss und Brücken bleiben frei.';
  for(const t of realms(g)){
    if(g.p[t].out)continue;
    if(segmentDistance(keep(g,t),r)<(allied(g,s,t)?kind==='road'?110:134:340))return 'Zu nah an der Hauptburg.';
  }
  if(g.units.some(v=>building(v.kind)&&v.hp&&segmentDistance(v,r)<stats[v.kind].r+(kind==='road'?0:kind==='plant'?55:18)))return 'Eine Bebauung liegt im Weg.';
  if(g.earth?.sites.some(v=>[a,b].some(p=>segmentDistance(p,v)<digWidth(v.kind)+w)||[v.a,v.b].some(p=>segmentDistance(p,r)<w+digWidth(v.kind))))return 'Hier wird schon gearbeitet.';
  for(let n=0,count=Math.max(1,Math.ceil(dist(a,b)/20));n<=count;n++){
    const p=along(r,n/count),z=solid(g,p,3);
    if(z&&!(z.type===1&&kind==='cut'&&dist(z,a)<1))return z.type===1?'Trage zuerst den Felsgrat ab.':'Hier liegt ein See.';
    if(g.opt.fog&&dist(p,keep(g,s))>535&&!mine(g,s).some(v=>dist(v,p)<(v.kind==='tower'?450:310)))return 'Erkunde die Stelle zuerst.';
  }
  return '';
}
export function workTime(r:Stroke){
  const length=dist(r.a,r.b);
  return Math.ceil(({level:65,raise:82,cut:72,road:30,clear:65,plant:48})[r.kind]+length*(r.kind==='road'?.19:.36));
}
// Bound the vertical gradient on both sides of each column. Locked samples at
// foundations and shorelines stay put even when the planned surface is high.
function contour(g:State,r:Stroke,rock?:number){
  const m=relief(g),{a,b,kind}=r,changes:Change[]=[];
  if(kind==='road'||soloTool(kind))return changes;
  const base=Math.round(height(g,a));
  const inner=rock!==undefined?g.land[rock].r+16:digWidth(kind),radius=inner+148;
  const y0=Math.max(1,Math.floor((Math.min(a.y,b.y)-radius)/STEP)),y1=Math.min(m.ny-2,Math.ceil((Math.max(a.y,b.y)+radius)/STEP));
  const x0=Math.max(1,Math.floor((Math.min(a.x,b.x)-radius)/STEP)),x1=Math.min(m.nx-2,Math.ceil((Math.max(a.x,b.x)+radius)/STEP));
  const locked=g.units.filter(u=>building(u.kind)&&segmentDistance(u,r)<radius+140);
  const water=g.land.filter(l=>l.type===3&&segmentDistance(l,r)<radius+l.r+80);
  const castles=realms(g).filter(t=>!g.p[t].out).map(t=>keep(g,t));
  for(let x=x0;x<=x1;x++){
    const src:number[]=[],dst:number[]=[],frozen:boolean[]=[];
    for(let y=y0-1;y<=y1+1;y++){
      const n=y*m.nx+x,p={x:x*STEP,y:y*STEP},z=m.z[n],d=segmentDistance(p,r);
      const fixed=y<y0||y>y1||d>=radius||castles.some(v=>dist(v,p)<137)||
        locked.some(v=>dist(v,p)<stats[v.kind].r+34)||water.some(v=>inside(p,v,40))||
        g.opt.map==='furt'&&Math.abs(p.x-mid(g))<88;
      const target=kind==='level'?base:kind==='raise'?Math.min(155,Math.max(z+63,base+62)):rock!==undefined?12:Math.max(0,z-66);
      src.push(z);frozen.push(fixed);
      dst.push(fixed?z:z+(target-z)*ease((radius-d)/148));
    }
    const last=dst.length-1,up=STEP*.69,down=STEP*.78;
    // Keep an interval reachable from the next locked vertex.
    let anchor=last;
    for(let i=last-1;i>0;i--){
      if(frozen[i])anchor=i;
      else dst[i]=fit(dst[i],src[anchor]-up*(anchor-i),src[anchor]+down*(anchor-i));
    }
    for(let i=1;i<last;i++){
      if(frozen[i])continue;
      dst[i]=fit(dst[i],dst[i-1]-down,dst[i-1]+up);
      const n=(y0+i-1)*m.nx+x;
      if(Math.abs(dst[i]-src[i])>.001||m.stone[n]>.01)changes.push([n,src[i],Math.fround(dst[i])]);
    }
  }
  return changes;
}
function beginWorks(g:State,s:Side,c:Extract<Order,{op:'shape'}>){
  if(!toolshed.includes(c.kind)||!point(c.a)||!point(c.b)||!Array.isArray(c.ids))return 'Unbekannter Geländeauftrag.';
  const r=stroke(g,c.kind,c.a,c.b),msg=checkWorks(g,s,r);
  if(msg)return msg;
  const list=crew(g,s,c.ids,r.a);
  if(!list.length)return 'Kein freier Bauer. Wähle andere Bauern aus.';
  const z=solid(g,r.a),rock=r.kind==='cut'&&z?.type===1?g.land.indexOf(z):undefined;
  const delta=contour(g,r,rock);
  if(!delta.length&&!soloTool(r.kind)&&r.kind!=='road'&&rock===undefined)return 'Hier ist die gewünschte Höhe schon erreicht.';
  const earth=g.earth??={sites:[],patch:{},roads:[],revision:0};
  if(delta.length&&earth.sites.length){
    const cells=new Set(delta.map(d=>d[0]));
    if(earth.sites.some(j=>j.delta.some(d=>cells.has(d[0]))))return 'Die Böschungen überlappen sich. Warte auf die erste Baustelle.';
  }
  const j:Worksite={...r,id:g.next++,side:s,delta,work:0,total:workTime(r),last:g.t,stage:0,rock};
  if(j.kind==='clear')j.node=g.nodes.findIndex(n=>!n.felled&&n.item===1&&dist(j.a,n)<1);
  earth.sites.push(j);
  for(const v of list){v.site=j.id;aim(g,v,r.a)}
  return '';
}
function endWorks(g:State,j:Worksite,done:boolean){
  if(done){
    if(j.kind==='road')g.earth!.roads.push({kind:'road',a:j.a,b:j.b});
    if(j.rock!==undefined){g.earth!.revision++;g.land[j.rock].quarried=true;rockCache.delete(g);g.p[j.side].stock[3]+=55}
    if(j.kind==='clear'&&j.node!==undefined){
      g.nodes[j.node].felled=true;g.earth!.revision++;
      for(const u of g.units)if(u.job===j.node){u.job=-1;if(!u.site)u.goal=null}
      g.p[j.side].stock[1]+=60;
    }
    if(j.kind==='plant')g.nodes.push({...j.a,item:1,rich:false,planted:g.t});
  }
  g.earth!.sites=g.earth!.sites.filter(v=>v!==j);
  for(const u of g.units)if(u.site===j.id){
    u.site=0;u.goal=null;
    if(u.job>=0)assign(g,u,u.job);
    else if(u.plot){const field=g.units.find(v=>v.id===u.plot);if(field)aim(g,u,field)}
  }
}
function digWork(g:State,u:Entity,j:Worksite){
  const f=j.work/j.total;
  const at=along(j,f),angle=u.id*2.39+f*3;
  const point=passable(g,{x:at.x+Math.cos(angle)*25,y:at.y+Math.sin(angle)*19});
  u.goal=point;
  const d=dist(u,point);
  if(d>10)move(g,u,point);
  if(d>46){if(u.walk)j.last=g.t;return}
  j.last=g.t;j.work=Math.min(j.total,j.work+1);
  const stage=Math.floor(j.work*16/j.total);
  if(stage===j.stage||!j.delta.length)return;
  j.stage=stage;
  const m=changedMesh.get(g)||copyMesh(g),e=g.earth!;
  for(const [n,from,to] of j.delta){
    const z=Math.fround(from+(to-from)*stage/16);
    e.patch[n]=m.z[n]=z;m.stone[n]=0;
  }
  e.revision++;
}
