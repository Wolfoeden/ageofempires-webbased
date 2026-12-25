"use client";
import {useState,type RefObject,type ReactNode} from 'react';
import {Shovel,Pickaxe,Route,TreePine,Layers,Undo2,Swords,Shield,Wheat,Trees,Axe,Castle,Check,UsersRound,BookOpen,X,Pause,DoorOpen,Timer,MousePointer2,House,Flag,Coins,Mountain,Plus,Minus,Crown,Anvil,ShieldHalf,Hammer,Move,MapPin,Crosshair,ChevronDown,LockKeyhole,RotateCcw} from 'lucide-react';
import {Duel,type Hud} from '@/game/client';
import {toolshed,toolGuide,toolLabel,crew,workTime,checkWorks,along,project,type Side,colors,layouts,armyStrength,realms,allied,formations,formationLabel,military,fieldYield,teamOf,wallPlan,projects,projectBlock,projectTips,settlement,districtBlock,districts,barrierKind,nations,canTrain,civItem,title as itemTitle,type Civ,place,high,learned,needs,upgrades,defaults,settings,names,levels,stocks,maps,labels,costs,info,times,resources,eras,houses,soldiers,building,tech,blocked,room,pop,economy,stats,peace,maxHP,end,flagGoal,keep,mine,type Options,type State,type Item} from '@/game/core';
export const clock=(sec:number)=>Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
export function Help(){
  return <div className="guide">
    <div><Wheat/><p><b>Versorge die Siedlung.</b> Deine Bauern beginnen automatisch. Wähle einen Bauern und klicke auf Beeren, Bäume, Gold oder Stein. Mit einem Klick auf den Vorrat oben teilst du Bauern zu Hause neu zu. Lege in der Ebene Felder an. Eine Mühle in der Nähe erhöht den Ertrag.</p></div>
    <div><Shovel/><p><b>Gestalte die Welt.</b> Wähle „Gelände“. Auf der Karte markierst du eine Stelle oder mit einem zweiten Tipp einen Streifen. „Los“ schickt bis zu drei freie Bauern oder die ausgewählten Bauern. Ebnen übernimmt die Höhe des Startpunkts. Auf Wegen sind alle 35 % schneller. Roden schafft Bauplatz, Abtragen öffnet Felsgrate.</p></div>
    <div><Hammer/><p><b>Baue frei.</b> Wähle unter „Bauen“ ein Gebäude. Grün erlaubt den Bau, Rot sperrt ihn. Umschalt hält das Werkzeug aktiv. Rechtsklick bricht ab. Ein freier Bauer läuft zur Baustelle.</p></div>
    <div><Crown/><p><b>Entwickle dein Reich.</b> Klicke deine Burg für Bauern und die nächste Stufe an. Jede Kaserne bildet eigene Kämpfer und Speerträger aus. Schützen entstehen am Schießplatz, Reiter im Stall und Rammböcke in der Werkstatt. Forschung und Ausbildung teilen sich nur im selben Gebäude eine Warteschlange.</p></div>
    <div><MousePointer2/><p><b>Gib Befehle.</b> Anklicken oder Rahmen ziehen, dann das Ziel wählen. Doppelklick wählt alle der gleichen Art. Mit Umschalt marschiert die Gruppe kampfbereit. Wähle ein Ausbildungsgebäude und setze per Rechtsklick seinen Sammelpunkt. Mit „Sammeln“ und Rechtsklick löschst du ihn.</p></div>
    <div><Move/><p><b>Bewege die Karte.</b> Maus an den Spielfeldrand bewegen, mit rechts ziehen, wischen, Pfeiltasten oder Minikarte nutzen. Zoome mit Mausrad, zwei Fingern oder ±. Bauern und Soldaten verfolgen ihren Angreifer. Wähle „Halten“, um dies zu verhindern. Rechtsklick auf die Minikarte schickt das Heer dorthin.</p></div>
    <div><Mountain/><p><b>Nutze das Gelände.</b> Bergkuppen kannst du bebauen. Felsgrate und Seen versperren den Weg. Von Anhöhen aus verursachen Truppen und Wachtürme 25 % mehr Schaden gegen tiefer gelegene Ziele. Baue Holzlager und Bergwerke bei den Rohstoffen, Gehöfte neben Mühlen.</p></div>
    <div><House/><p><b>Gründe Dörfer.</b> Baue ein Dorfzentrum und wähle es an. Ein Markt, eine Kaserne oder eine Kirche in der Nähe ermöglichen je eine Spezialisierung für 150 Gold. Drei und sechs verschiedene Nachbargebäude erhöhen die Dorfstufe. Auf Stufe 3 kannst du ein Großprojekt vollenden. Mauern ziehst du vom ersten bis zum zweiten Klick. Klicke ein fertiges Mauerstück an, um es in ein Tor umzubauen. Mit Umschalt baust du an der letzten Ecke weiter.</p></div>
    <div><Crown/><p><b>Endlosreich.</b> Eine gefallene Hauptstadt bringt dem Gegner eine Krone. Die Hauptstadt wird wieder aufgebaut und zwei Minuten Waffenruhe beginnen. Dörfer und Wissen bleiben. Online pausiert eine Partie ohne Zeitlimit nach fünf Sekunden Abwesenheit.</p></div>
    <div><Plus/><p><b>Versorge dein Heer.</b> Bilde in der Kirche Pfarrer aus. Sie heilen automatisch. Wähle einen Pfarrer und dann einen Verbündeten, um ihn zu begleiten.</p></div>
    <div><Swords/><p><b>Feldschlacht.</b> Tippe auf Zentrum oder Flügel, wähle eine Formation und dann das Ziel. „Zange“ und „Angriff“ führen die Reiter hinter die feindliche Linie. Unter fünf Prozent Stärke zieht sich das Heer zurück. Beim Reichsaufbau wählst du mit einem Klick eine zusammenstehende Truppe und mit Umschalt einzelne Soldaten.</p></div>
    <div><Flag/><p><b>Gewinne das Duell.</b> Zerstöre die Burg. Besetze Fahnen mit Soldaten für Gold und einen Punkt pro Sekunde. Im Fahnenmodus kannst du damit direkt gewinnen. Nach Ablauf zählen dort zuerst die Punkte, sonst die Burg-Lebenspunkte.</p></div>
    <small>T Gelände · Eingabe Auftrag bestätigen · A Alle Soldaten · F Angriff · B Bauer auswählen · H Burg · N Nächstes Dorf · R Randscrollen · Esc Abbrechen · Strg + 1–5 Gruppe speichern · 1–5 Gruppe wählen</small>
  </div>
}
export function Summary({o}:{o:Options}){
  const group=<span>{layouts[o.layout||'duel'].name}{o.layout==='pair'?' · Blau und Grün gegen Rot':o.layout==='teams'?' · Blau mit Grün, Rot mit Gold':''}</span>;
  if(o.mode==='battle')return <div className="summary"><b>Feldschlacht</b>{group}<span>60.640 Soldaten je Reich</span></div>;
  return <div className="summary">{group}<b>{maps[o.map]} · {names[o.size-1]}</b><span>{o.mode==='realm'?'Endlosreich':o.mode==='flags'?'Fahnenkampf':'Belagerung'} · {o.minutes?o.minutes+' Min.':'Unbegrenzt'} · {o.limit?o.limit+' Einwohner':'Ohne Bevölkerungslimit'}</span><span>{stocks[o.wealth]}e Vorräte · {o.peace?o.peace+' s Frieden':'Sofortkampf'} · {o.fog?'Nebel':'Offene Sicht'}</span></div>
}
export function Setup({o,set,net,close,start,busy,error}:{o:Options,set:(o:Options)=>void,net:boolean,close:()=>void,start:()=>void,busy:boolean,error:string}){
  function select(key:keyof Options,label:string,options:(string|number|boolean)[],titles?:string[]){
    return <label><span>{label}</span><div className="select"><select disabled={busy} value={options.indexOf(o[key]??"duel")} onChange={e=>set(settings({...o,[key]:options[+e.target.value]}))}>{options.map((v,i)=><option key={i} value={i}>{titles?.[i]||String(v)}</option>)}</select><ChevronDown/></div></label>
  }
  return <div className="veil setup"><section className="board" role="dialog" aria-modal aria-label="Partie einrichten">
    <div className="cap"><ShieldHalf/><h2>{net?'Online spielen':o.mode==='sandbox'?'Freies Spiel':'Einzelspieler'}</h2><button aria-label="Zurück" onClick={close} disabled={busy}><X/></button></div>
    <div className="paper">
      <div className="fields matchType">
        {select('mode','Spielmodus',['realm','siege','flags','battle',...net?[]:['sandbox']],['Endlosreich','Belagerung','Fahnenkampf','Feldschlacht','Freies Spiel'])}
        {net&&select('layout','Spieler und Reiche',Object.keys(layouts),Object.values(layouts).map(v=>v.name))}
      </div>
      {net&&<div className="seats">{layouts[o.layout||'duel'].seats.map((s,i)=><span key={i} data-team={s}>{i===0?'Du':'Platz '+(i+1)} · {colors[s]}</span>)}</div>}
      {net&&<p className="allocation">{o.layout==='pair'?'Blau und Grün sind gegen Rot verbündet.':o.layout==='teams'?'Blau und Grün gegen Rot und Gold. Jedes Reich hat eigene Vorräte.':'Gleiche Farbe bedeutet gemeinsame Kasse, Gebäude und Truppen.'}</p>}
      {o.mode!=='battle'&&<div className="maps">{(['tal','furt'] as const).map(m=><button key={m} disabled={busy} className={m===o.map?'picked':''} aria-pressed={o.map===m} onClick={()=>set({...o,map:m})}>
      <img src={'/karte-'+m+'.webp'} alt=""/><span><b>{maps[m]}</b>{m==='tal'?'Bergpässe & Seen':'Zwei Brücken'}</span>{o.map===m&&<Check/>}</button>)}</div>}
      <div className="peoples">{(['goten','perser','rom'] as const).map(civ=><button key={civ} className={o.civ===civ?'picked':''} aria-pressed={o.civ===civ} disabled={busy} onClick={()=>set({...o,civ})}>
        <i className={civ==='rom'?'romArt':''} style={{backgroundPosition:civ!=='perser'?'0 0':'0 100%'}}/><span><b>{nations[civ]}</b><small>{civ==='rom'?'Legionäre · Schildblock':civ==='goten'?'Schildhüter · schnelle Infanterieausbildung':'Bogenreiter · schnelle Reiterausbildung'}</small></span>
      </button>)}</div>
      <div className="fields">
        {o.mode!=='battle'&&<>
        {select('size','Kartengröße',[1,2,3,4,5,8,10],[1,2,3,4,5,8,10].map(i=>names[i-1]+' · '+i*i+'× Fläche'))}
        {o.mode!=='sandbox'&&<>
        {o.mode!=='realm'&&select('minutes','Spieldauer',[0,5,10,15,20,30],['Ohne Zeitlimit','5 Minuten','10 Minuten','15 Minuten','20 Minuten','30 Minuten'])}
        {select('wealth','Startrohstoffe',[0,1,2],stocks)}
        {select('limit','Bevölkerungslimit',[0,30,50,80,200],['Ohne Limit','30','50','80','200'])}
        {select('peace','Friedenszeit',[0,60,120],['Keine','1 Minute','2 Minuten'])}
        </>}
        {select('fog','Sicht',[false,true],['Offene Karte','Kriegsnebel'])}
        </>}
        {!net&&o.mode!=='sandbox'&&select('ai','KI-Stärke',[0,1,2],levels)}
      </div>
      <p className="goal"><Flag/>{o.mode==='sandbox'?'Ohne Gegner und Zeitlimit. Alle Baustufen sind offen. Du startest mit je 3.000 Vorräten und kannst sofort das Land umgestalten.':o.mode==='battle'?'Stelle 60.640 Soldaten in 166 Verbänden auf. Halte die Mitte und greife über die Flanken an.':o.mode==='realm'?'Spiele ohne Zeitlimit. Erobere Kronen und entwickle deine Dörfer über viele Sitzungen.':o.mode==='flags'?'Halte die Fahnen für '+(o.minutes?Math.min(360,o.minutes*24):720)+' Punkte oder zerstöre die Burg.':'Zerstöre die Burg. Bei Zeitablauf gewinnt die Burg mit mehr Lebenspunkten.'}</p>
    </div>
    {error&&<p role="alert" className="error">{error}</p>}
    <div className="bottom"><button className="reset" onClick={()=>set({...defaults})} disabled={busy}><RotateCcw/>Standard</button>
    <button className="plate royal" onClick={start} disabled={busy}><span><Swords/>{busy?'Verbinde …':net?'Raum erstellen':'Spiel starten'}</span></button></div>
  </section></div>
}
const R=[Wheat,Trees,Coins,Mountain];
function Stock({i}:{i:number}){const I=R[i];return <I className={'res r'+i}/>}
function Portrait({item,civ='goten'}:{item:Item,civ?:Civ}){
  if(item==='field')return <span className="portrait research"><Wheat/></span>;
  if(item==='priest'||item==='legion'||item==='horse')return <span className="portrait romArt" style={{backgroundPosition:(item==='legion'?0:item==='priest'?50:100)+'% 100%'}}/>;
  if(item==='wall'||item==='gate')return <span className="portrait research">{item==='wall'?<ShieldHalf/>:<Castle/>}</span>;
  if(item==='town'||item==='church'||item==='fort')return <span className={civ==='rom'?'portrait romArt':'portrait townArt'} style={{backgroundPosition:(item==='fort'?0:item==='town'?50:100)+'% '+(civ!=='perser'?0:100)+'%'}}/>;
  if(item==='thane'||item==='rider')return <span className="portrait noble" style={{backgroundPosition:item==='thane'?'33% 100%':'66% 100%'}}/>;
  if(tech(item)){
    const Icon=({age2:Crown,age3:Castle,age4:Crown,tools:Axe,iron:Anvil,repair:Hammer,mail:Shield,plow:Wheat,saw:Trees,shaft:Mountain,drill:UsersRound,fletching:Crosshair,breeding:Move,masonry:Castle,siege:Hammer,elite:Swords,crossbow:Crosshair,cavalry:Swords,rotation:Wheat,medicine:Plus,schools:BookOpen,buttress:Castle,guild:House,escort:Coins,fealty:ShieldHalf,mounted:Crosshair,testudo:Shield,pastoral:Plus,irrigation:Wheat})[item];
    return <span className="portrait research"><Icon/></span>;
  }
  const pos=building(item)?houses.indexOf(item):['worker',...soldiers].indexOf(item);
  return <span className={'portrait '+(pos>=6?'newArt':building(item)?'houseArt':'')} style={{backgroundPosition:(pos%3)*50+'% '+Math.floor(pos%6/3)*100+'%'}}/>;
}
function Shapes({d}:{d:Duel|null}){
  const paths={block:'M4 5H26M4 11H26M4 17H26',line:'M1 8H29M1 14H29',wedge:'M3 18L15 4L27 18M10 18L15 12L20 18',pincer:'M2 5Q2 19 10 18M28 5Q28 19 20 18M6 4H2V9M24 4H28V9M10 12H20',ring:'M15 3a10 8 0 1 1 0 16a10 8 0 1 1 0-16'};
  return <div className="shapes">{formations.map(k=><button key={k} aria-pressed={(d?.ui.formation||'block')===k} onClick={()=>d?.form(k)}>
    <svg viewBox="0 0 30 22"><path d={paths[k]} stroke="currentColor" fill="none" strokeWidth="2.8" strokeLinecap="round"/></svg>{formationLabel[k]}
  </button>)}</div>
}
const emptyScene={chosen:[],focus:0,build:null,rally:false};
export function Arena({d,g,side,canvas,mini,hud,online,controls,open,hint}:{d:Duel|null,g:State,side:Side,canvas:RefObject<HTMLCanvasElement|null>,mini:RefObject<HTMLCanvasElement|null>,hud:Hud,online:boolean,controls:ReactNode,open:(s:'rules'|'pause'|'leave')=>void,hint:string}){
  const [tab,setTab]=useState(g.opt.mode==='sandbox'?3:0),[over,setOver]=useState<Item|null>(null);
  const p=g.p[side],ui=d?.ui||emptyScene,{rate,count}=economy(g,side),time=g.opt.minutes?Math.ceil((end(g)-g.t)/10):Math.floor(g.t/10);
  const focused=g.units.find(v=>v.id===ui.focus),sel=mine(g,side).filter(u=>d?.ui.chosen.includes(u.id));
  const [page,setPage]=useState(0);
  if(g.opt.mode==='battle')return <section className="battleView">
    <canvas className="boardMap" ref={canvas} aria-label="Feldschlacht"/><canvas ref={mini} hidden/>
    <div className="recon">
      <div className="battleTools"><span>Feldschlacht　{clock(time)}</span>
        <button aria-label="Verkleinern" onClick={()=>d?.zoom(1/1.3)}><Minus/></button>
        <button aria-label="Vergrößern" onClick={()=>d?.zoom(1.3)}><Plus/></button>
        <button aria-label="Zentrieren" onClick={()=>d?.home()}><Crosshair/></button>
        <button aria-label="Anleitung" onClick={()=>open('rules')}><BookOpen/></button>
        {!online&&<button aria-label="Pause" onClick={()=>open('pause')}><Pause/></button>}
        <button aria-label="Verlassen" onClick={()=>open('leave')}><DoorOpen/></button>
      </div>
      <div className={'forces teams'+g.p.length}>{realms(g).map(s=>{
        const a=armyStrength(g,s),fmt=(x:number)=>x.toLocaleString('de-DE');
        return <div key={s} data-team={s}>
          <div>{nations[g.p[s].civ]} {s===side?'· Du':allied(g,s,side)?'· Allianz':''}</div>
          <strong>{fmt(a.total)}</strong>
          <small>INF {fmt(a.foot)}　KAV {fmt(a.horse)}</small>
          <i><span style={{width:a.total/606.4+'%'}}/></i>
        </div>
      })}</div>
    </div>
    {hud.wait>0&&<div className="count"><b>{hud.wait}</b></div>}
    <div className="tactical">
      <div className="battleInfo">{!hud.online?'Verbinde …':d?.waitingPeer?'Warte auf Mitspieler':p.out?'Dein Heer hat sich zurückgezogen':sel.length?sel.reduce((n,u)=>n+Math.ceil(u.hp),0).toLocaleString('de-DE')+' ausgewählt · Ziel antippen':'Tippe auf einen Verband'}</div>
      <div className="groups">
        <button onClick={()=>d?.chooseAll()}>Alle</button>
        <button onClick={()=>d?.wing(-1)}>Links</button>
        <button onClick={()=>d?.wing(0)}>Mitte</button>
        <button onClick={()=>d?.wing(1)}>Rechts</button>
        <button onClick={()=>d?.wing(2)}>Reiter</button>
      </div>
      <Shapes d={d}/>
      <div className="maneuver"><button disabled={!sel.length} onClick={()=>d?.dispatch({op:'stop',ids:ui.chosen})}><Shield/>Halten</button><button onClick={()=>d?.attack()}><Swords/>Angriff</button></div>
    </div>
  </section>;
  const own=focused&&focused.side===side&&building(focused.kind)?focused:null,castle=ui.focus===-1;
  const next=upgrades.filter(k=>civItem(p.civ,k)&&(!k.startsWith('age')||k==='age'+(p.age+1)));
  const training:Item[]=['worker','priest',...soldiers.filter(k=>civItem(p.civ,k))];
  const local=(castle||own)?[...training,...next].filter(k=>castle?!needs[k]:!!own&&building(own.kind)&&canTrain(own.kind,k)):[];
  const market=own?.kind==='market';
  const isWall=own&&barrierKind(own.kind),town=own?.kind==='town'?own:null;
  const contract=town?.district&&!town.monument?town.district:null;
  const trading=g.units.some(v=>v.side===side&&v.district==='trade'&&v.monument);
  const context=market||isWall||!!local.length;
  const title=castle?'Hauptburg':own?itemTitle(own.kind,p.civ):'';
  const queues=context?p.queue.filter(q=>q.base===(own?.id||0)):p.queue;
  const first=focused||sel[0],job=queues[0],hLimit=room(g,side),inhab=pop(g,side);
  const buildItems:Item[]=['barracks','field','wall','gate','town','church','mill','farm','wood','mine','market','house','tower','stable','forge','works','fort','range'];
  const earth=!context&&(!!d?.ui.tool||d?.ui.workersTab||tab===3);
  const tool=d?.ui.tool,plan=d?.ui.plan;
  const hands=plan?crew(g,side,ui.chosen,plan.a):[];
  const problem=plan?checkWorks(g,side,plan)||(!hands.length?'Keine freien Bauern in der Auswahl.':''):'';
  const work=g.earth?.sites.filter(j=>j.side===side)||[];
  const fighters=sel.filter(u=>military(u.kind)||u.kind==='worker'),holding=fighters.every(u=>u.hold);
  const choices:Item[]=context?local:earth?[]:tab===0?training:tab===1?buildItems:next;
  const pages=Math.ceil(choices.length/6),sheet=context?0:page<pages?page:0;
  const wall=d?.ui.anchor&&d.ui.hover&&hud.build==='wall'?wallPlan(g,side,d.ui.anchor,d.ui.hover):null;
  const preview=wall?wall.length+' Abschnitte · '+(wall.length*12)+' Stein':hud.build&&d?.ui.hover?place(g,hud.build,d.ui.hover)||blocked(g,side,hud.build)||(hud.build==='field'?'Feld · +'+fieldYield(g,d.ui.hover,side)+' Nahrung/s':''):'';
  function switchTab(i:number){
    setTab(i);setOver(null);setPage(0);
    if(d){d.ui.workersTab=false;d.tool(null)}
  }
  const why=over?blocked(g,side,over):'';
  return <section className="arena">
    <header className="top">
      <button className={'team '+(side===1?'red':'')} data-team={side} onClick={()=>{d?.home();d?.selectCastle()}} title="Zur Burg (H)"><Shield/><span>{online?colors[side]:eras[p.age]}<small>{p.hp} / {maxHP(p)}</small></span></button>
      <div className="vault">{p.stock.map((qty,i)=><button onClick={()=>d?.assign(side*4+i)} key={i} title={resources[i]+' · '+count[i]+' Bauern · Zum Zuteilen klicken'} aria-label={resources[i]+' zuteilen'}><Stock i={i}/><b>{qty}</b><small>+{rate[i]}/s</small></button>)}
      <button className={inhab+p.queue.filter(q=>!tech(q.kind)).length>=hLimit?'capReached':''} onClick={()=>{switchTab(1);setPage(1)}} title="Bevölkerung und Wohnraum"><UsersRound/>{inhab}/{g.opt.limit?hLimit:'∞'}</button></div>
      <div className="clock"><Timer/>{g.opt.minutes?'':'∞ '}{clock(time)}</div>
      <div className="right">{controls}
        <button title="Spielanleitung" aria-label="Spielanleitung" className="circle" onClick={()=>open('rules')}><BookOpen/></button>
        {!online&&<button title="Pause" aria-label="Pause" className="circle" onClick={()=>open('pause')}><Pause/></button>}
        <button title="Duell verlassen" aria-label="Duell verlassen" className="circle" onClick={()=>open('leave')}><DoorOpen/></button>
      </div>
    </header>
    <div className={'field'+(hud.build||tool?' buildMode':'')}>
      <canvas className="boardMap" ref={canvas} aria-label="Schlachtfeld"/>
      {!ui.build&&!tool&&sel.some(u=>military(u.kind))&&<Shapes d={d}/>}
      {tool&&<div className="earthPlan">
        <button aria-label="Geländeaktion abbrechen" onClick={()=>d?.tool(null)}><X/></button>
        <span><b>{toolLabel[tool]}</b>
          {plan?problem||((hands.length===1?'1 Bauer':hands.length+' Bauern')+' · ca. '+Math.ceil(workTime(plan)/(10*hands.length))+' s vor Ort'):toolGuide[tool]}
        </span>
        {plan&&<button aria-label="Markierung zurücksetzen" onClick={()=>d?.tool(tool)}><Undo2/></button>}
        {plan&&<button className="confirmPlan" disabled={!!problem} onClick={()=>d?.startWorks()}>Los</button>}
      </div>}
      <div className="banners">
        {p.out&&<span>Reich ausgeschieden</span>}
        {!!fighters.length&&!tool&&!ui.build&&g.opt.mode!=='sandbox'&&<button className="stance" aria-pressed={holding} title={holding?'Bei Angriff verfolgen':'Am Standort halten'} onClick={()=>d?.dispatch({op:'stance',ids:ui.chosen,hold:!holding})}>{holding?<Shield/>:<Swords/>}{holding?'Halten':'Gegenwehr'}{fighters.some(v=>v.retort)?' · Kampf':''}</button>}
        {g.opt.mode==='sandbox'&&!work.length&&!fighters.length&&!tool&&<span>Freies Spiel</span>}
        {work.slice(-3).map(j=><div className="workOrder" key={j.id}>
          <button onClick={()=>d?.center(project(g,along(j,j.work/j.total)))}>{toolLabel[j.kind]} · {j.work?Math.floor(j.work*100/j.total)+' %':'unterwegs'}</button>
          <button aria-label={toolLabel[j.kind]+' abbrechen'} onClick={()=>d?.dispatch({op:'recall',id:j.id})}><X/></button>
        </div>)}
        {own?.kind==='field'&&<span>{g.units.some(u=>u.plot===own.id)?'Ertrag +'+fieldYield(g,own,side)+' Nahrung/s':'Bauern wählen und Feld antippen'}</span>}
        {g.opt.mode!=='sandbox'&&peace(g)&&<span>Frieden · {clock(Math.ceil((Math.max(g.truce||0,g.opt.peace*10)-g.t)/10))}</span>}
        {g.opt.mode==='realm'&&<span><Crown/>{nations[p.civ]} · {p.crowns||0} Kronen</span>}
        {town?.monument&&town.district&&<span><Crown/>{projects[town.district]}</span>}
        {town&&<span>{town.district?districts[town.district]:'Dorf'} · Stufe {settlement(g,town).level} · {Math.min(6,settlement(g,town).types.size)}/6 Gebäudearten</span>}
        {g.opt.mode==='flags'&&<span><Flag/> {g.p.map((p,i)=>colors[i]+' '+g.p[teamOf(g,i)].score).join(' · ')} / {flagGoal(g)}</span>}
        {context&&<span>{title}{own?.left?' · Im Bau':''}</span>}
        {first&&high(g,first)&&<span>▲ Anhöhe · +25 %</span>}
        {job&&<button className="mobileQueue" onClick={()=>d?.dispatch({op:"cancel",id:job.id})} title="Ersten Auftrag stornieren">{labels[job.kind]} · {Math.ceil(job.left/10)} s ({queues.length}) ×</button>}
      </div>
      <div className="zoom"><button title="Nächstes Dorf (N)" aria-label="Nächstes Dorf" onClick={()=>d?.nextTown()}><Castle/></button><button title="Vergrößern" aria-label="Vergrößern" onClick={()=>d?.zoom(1.3)}><Plus/></button><button title="Verkleinern" aria-label="Verkleinern" onClick={()=>d?.zoom(1/1.3)}><Minus/></button><button aria-label="Ganze Karte" title="Ganze Karte" onClick={()=>d?.zoom(.01)}><Crosshair/></button><button aria-label="Heimat" title="Heimat" onClick={()=>{if(d){d.cam.scale=.84;d.zoom(1);d.home()}}}><House/></button></div>
      {d?.waitingPeer&&<div className="badlink">Welt pausiert · Warte auf Mitspieler</div>}
      {!hud.online&&<div className="badlink">Verbindung wird wiederhergestellt …</div>}
      {hud.wait>0&&<div className="count"><b>{hud.wait}</b><span>Du spielst {colors[side]}</span></div>}
      {hud.wait===0&&!hint&&!over&&!tool&&(hud.build||ui.rally?<button className="tutorial canCancel" onClick={()=>d?.clear()}>{hud.build?preview||labels[hud.build]+' platzieren · ⇧ mehrfach':'Sammelpunkt setzen'} <X/></button>:g.t<125&&!hud.chosen&&!ui.focus?<div className="tutorial">{g.opt.mode==='sandbox'?'Wähle unten ein Werkzeug und markiere den Boden.':'Tippe einen Bauern an, um das Gelände zu verändern.'}</div>:null)}
      {over&&!hud.build&&<div className="itemTip"><b>{itemTitle(over,p.civ)} · {times[over]} s</b><span>{info[over]}</span>{!building(over)&&<span>Ort · {needs[over]?labels[needs[over]!]:'Burg'}</span>}{why&&<em>{why}</em>}</div>}
    </div>
    <footer className="command">
      <div className="radar"><canvas ref={mini} width={416} height={234} aria-label="Minikarte zur Navigation"/></div>
      <div className="deck">
        <nav>
          {context&&<button className="on" onClick={()=>switchTab(0)}>{title} ×</button>}
          {['Einheiten','Bauen','Forschung','Gelände'].map((l,i)=><button key={l} className={!context&&(earth?i===3:tab===i)?'on':''} onClick={()=>switchTab(i)}>{l}</button>)}
          {!context&&pages>1&&<button className="turnPage" aria-label="Nächste Seite" onClick={()=>{setPage((sheet+1)%pages);setOver(null)}}>{sheet+1}/{pages} ›</button>}
        </nav>
        <div className="deckItems">
        {earth&&toolshed.map(kind=>{
          const Icon=({level:Layers,raise:Mountain,cut:Pickaxe,road:Route,clear:Axe,plant:TreePine})[kind];
          return <button key={kind} aria-label={toolLabel[kind]} aria-pressed={tool===kind} title={toolGuide[kind]} className={tool===kind?'placing':''} onClick={()=>{setOver(null);setTab(3);d?.tool(tool===kind?null:kind)}}>
            <span className="portrait research"><Icon/></span><span className="unitLabel">{toolLabel[kind]}</span>
            <small>{({level:'Terrasse',raise:'Erdwall',cut:'Senke',road:'+35 %',clear:'+60 Holz',plant:'Wald'})[kind]}</small>
          </button>
        })}
        {market&&[0,1,3].map(item=><div className="tradePair" key={item}>{[true,false].map(sell=><button key={String(sell)} disabled={!!own?.left} onClick={()=>d?.dispatch({op:'trade',item,sell})}>
          <span className="unitLabel">{sell?'Verkauf':'Kauf'}</span><small><span><Stock i={sell?item:2}/>100</span>→<span><Stock i={sell?2:item}/>{sell?(trading?90:60):100}</span></small>
        </button>)}</div>)}
        {contract&&town&&<button className={'project '+(projectBlock(g,town)?'muted':'')} title={projectTips[contract]} onClick={()=>{if(d?.dispatch({op:'monument',base:town.id}))d.hint(projects[contract]+' vollendet.')}}>
          <span className="portrait research"><Crown/></span><span className="unitLabel">{projects[contract]}</span><small><Stock i={2}/>400 <Stock i={3}/>250</small>
        </button>}
        {castle&&(['warden','campaign'] as const).map(kind=>{
          const desc=kind==='warden'?'Befestigungen erleiden 30 % weniger Schaden. Mauern und Tore reparieren sich.':'Soldaten marschieren 16 % schneller. Rammböcke verursachen 35 % mehr Schaden.';
          return <button key={kind} title={desc} className={p.doctrine===kind?'placing':''} onClick={()=>{if(d?.dispatch({op:'doctrine',kind}))d.hint(desc)}}><span className="portrait research">{kind==='warden'?<Shield/>:<Swords/>}</span><span className="unitLabel">{kind==='warden'?'Festung':'Feldzug'}</span><small>{p.doctrine===kind?'Aktiv':p.doctrine?'150 Gold':'Frei'}</small></button>
        })}
        {own?.kind==='wall'&&<button onClick={()=>d?.dispatch({op:'gate',id:own.id})}><span className="portrait research"><Castle/></span><span className="unitLabel">Tor einbauen</span><small>35 <Stock i={1}/> 26 <Stock i={3}/></small></button>}
        {isWall&&<button onClick={()=>{if(d?.dispatch({op:'remove',id:own.id}))d.clear()}}><span className="portrait research"><Hammer/></span><span className="unitLabel">Abreißen</span></button>}
        {town&&!town.district&&(['trade','bastion','shrine'] as const).map(kind=>{
          const why=districtBlock(g,town,kind);
          return <button key={kind} title={why||districts[kind]} className={why?'muted':''} onClick={()=>d?.dispatch({op:'district',base:town.id,kind})}>
            <span className="portrait research">{kind==='trade'?<Coins/>:kind==='bastion'?<Shield/>:<Plus/>}</span>
            <span className="unitLabel">{districts[kind]}</span><small>{kind==='trade'?'Gold':kind==='bastion'?'Wehr':'Heilung'} · 150 <Stock i={2}/></small>
          </button>
        })}
        {choices.slice(sheet*6,sheet*6+6).map(k=>{
          const why=blocked(g,side,k);
          const done=learned(p,k);
          return <button key={k} aria-label={labels[k]} className={(hud.build===k?'placing ':'')+(why?'muted':'')} onMouseEnter={()=>setOver(k)} onMouseLeave={()=>setOver(null)} onClick={()=>{setOver(null);d?.buy(k)}}>
            <Portrait item={k} civ={p.civ}/>{done?<Check/>:why&&!why.startsWith('Es fehlen')&&<LockKeyhole/>}
            <span className="unitLabel">{itemTitle(k,p.civ)}</span>
            <small>{done?'Fertig':costs[k].map((a,i)=>a>0?<span key={i} className={a>p.stock[i]?'missing':''}><Stock i={i}/>{a}</span>:null)}</small>
          </button>
        })}
        {context&&!castle&&!market&&!isWall&&(!town||town.district)&&local.length<6&&<div className="localHint" style={{gridColumn:(local.length+(contract?2:1))+' / 7'}}>
          <b>{own?.left?'Im Bau':job?queues.length+' in Arbeit':title}</b>
          <span>{own?.left?Math.ceil(own.left/10)+' s':contract&&town?projectBlock(g,town)||'Großprojekt bereit':local.some(k=>!tech(k))?'Rechtsklick setzt den Sammelpunkt.':'Hier forschen'}</span>
        </div>}
        </div>
      </div>
      <div className="inspection">
        <div className="inspectHead">{first?<Portrait item={first.kind} civ={g.p[first.side].civ}/>:<Castle/>}
          <div><b>{first?(sel.length>1?sel.length+' ausgewählt':itemTitle(first.kind,g.p[first.side].civ)):castle?'Burg':maps[g.opt.map]}</b>
          <small>{first?(first.left?'Im Bau · '+Math.ceil(first.left/10)+' s':first.hp+' / '+stats[first.kind].life+' LP'):names[g.opt.size-1]+' · '+(online?'Online':g.opt.mode==='sandbox'?'Freies Spiel':levels[g.opt.ai])}</small></div>
        </div>
        <div className="workers">{count.map((n,i)=><button key={i} title={'Bauern für '+resources[i]} onClick={()=>d?.assign(side*4+i)}><Stock i={i}/>{n}</button>)}</div>
        <button className="queue" title="Ersten Auftrag stornieren" onClick={()=>job&&d?.dispatch({op:'cancel',id:job.id})} disabled={!job}>
          {job?<><span style={{width:100*(1-job.left/job.total)+'%'}}/><b>{labels[job.kind]} · {Math.ceil(job.left/10)} s {queues.length>1?'+'+(queues.length-1):''} ×</b></>:'Keine Aufträge'}
        </button>
      </div>
      <div className="orders2">
        <button title="Alle Soldaten auswählen" onClick={()=>d?.chooseAll()}><UsersRound/>Alle ({hud.army})</button>
        <button title="Einen Bauern wählen" onClick={()=>d?.selectWorkers()}><Axe/>Bauer</button>
        <button title="Sammelpunkt für das gewählte Gebäude oder die Burg" className={ui.rally?'on':''} onClick={()=>{if(d){if(!d.productionBase()&&d.ui.focus!==-1)d.selectCastle();d.ui.rally=!d.ui.rally;d.ui.build=null;d.notify()}}}><MapPin/>Sammeln</button>
        {g.opt.mode==='sandbox'?<button className="charge" onClick={()=>switchTab(3)}><Shovel/>Gelände</button>:<button className="charge" title="Gegnerische Burg angreifen" onClick={()=>d?.attack()}><Swords/>Angriff</button>}
      </div>
    </footer>
  </section>
}
