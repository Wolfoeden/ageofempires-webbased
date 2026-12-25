"use client";
import {useState,type RefObject,type ReactNode} from 'react';
import {Swords,Shield,Wheat,Trees,Axe,Castle,Check,UsersRound,BookOpen,X,Pause,DoorOpen,Timer,MousePointer2,House,Flag,Coins,Mountain,Plus,Minus,Crown,Anvil,ShieldHalf,Hammer,Move,MapPin,Crosshair,ChevronDown,LockKeyhole,RotateCcw} from 'lucide-react';
import {Duel,type Hud} from '@/game/client';
import {projects,projectBlock,projectTips,wallLine,settlement,districtBlock,districts,barrierKind,nations,canTrain,civItem,title as itemTitle,type Civ,place,high,learned,needs,upgrades,defaults,settings,names,levels,stocks,maps,labels,costs,info,times,resources,eras,houses,soldiers,building,tech,blocked,room,pop,economy,stats,peace,maxHP,end,flagGoal,keep,mine,type Options,type State,type Item} from '@/game/core';
export const clock=(sec:number)=>Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
export function Help(){
  return <div className="guide">
    <div><Wheat/><p><b>Versorge die Siedlung.</b> Deine Bauern beginnen automatisch. Wähle einen Bauern und klicke auf Beeren, Bäume, Gold oder Stein. Mit einem Klick auf den Vorrat oben teilst du Bauern zu Hause neu zu. Lager mit einem Plus sind ergiebiger.</p></div>
    <div><Hammer/><p><b>Baue frei.</b> Wähle unter „Bauen“ ein Gebäude. Grün erlaubt den Bau, Rot sperrt ihn. Umschalt hält das Werkzeug aktiv. Rechtsklick bricht ab. Ein freier Bauer läuft zur Baustelle.</p></div>
    <div><Crown/><p><b>Entwickle dein Reich.</b> Klicke deine Burg für Bauern und die nächste Stufe an. Jede Kaserne bildet eigene Kämpfer und Speerträger aus. Schützen entstehen am Schießplatz, Reiter im Stall und Rammböcke in der Werkstatt. Forschung und Ausbildung teilen sich nur im selben Gebäude eine Warteschlange.</p></div>
    <div><MousePointer2/><p><b>Gib Befehle.</b> Anklicken oder Rahmen ziehen, dann das Ziel wählen. Doppelklick wählt alle der gleichen Art. Mit Umschalt marschiert die Gruppe kampfbereit. Wähle ein Ausbildungsgebäude und setze per Rechtsklick seinen Sammelpunkt. Mit „Sammeln“ und Rechtsklick löschst du ihn.</p></div>
    <div><Move/><p><b>Bewege die Karte.</b> Maus an den Spielfeldrand bewegen, mit rechts ziehen, wischen, Pfeiltasten oder Minikarte nutzen. Zoome mit Mausrad oder ±. Rechtsklick auf die Minikarte schickt das Heer dorthin.</p></div>
    <div><Mountain/><p><b>Nutze das Gelände.</b> Bergkuppen kannst du bebauen. Felsgrate und Seen versperren den Weg. Von Anhöhen aus verursachen Truppen und Wachtürme 25 % mehr Schaden gegen tiefer gelegene Ziele. Baue Holzlager und Bergwerke bei den Rohstoffen, Gehöfte neben Mühlen.</p></div>
    <div><House/><p><b>Gründe Dörfer.</b> Baue ein Dorfzentrum und wähle es an. Ein Markt, eine Kaserne oder eine Kirche in der Nähe ermöglichen je eine Spezialisierung für 150 Gold. Drei und sechs verschiedene Nachbargebäude erhöhen die Dorfstufe. Auf Stufe 3 kannst du ein Großprojekt vollenden. Mauern ziehst du vom ersten bis zum zweiten Klick. Für ein Tor kannst du ein Mauerstück abreißen.</p></div>
    <div><Crown/><p><b>Endlosreich.</b> Eine gefallene Hauptstadt bringt dem Gegner eine Krone. Die Hauptstadt wird wieder aufgebaut und zwei Minuten Waffenruhe beginnen. Dörfer und Wissen bleiben. Online pausiert eine Partie ohne Zeitlimit nach fünf Sekunden Abwesenheit.</p></div>
    <div><Flag/><p><b>Gewinne das Duell.</b> Zerstöre die Burg. Besetze Fahnen mit Soldaten für Gold und einen Punkt pro Sekunde. Im Fahnenmodus kannst du damit direkt gewinnen. Nach Ablauf zählen dort zuerst die Punkte, sonst die Burg-Lebenspunkte.</p></div>
    <small>A Alle Soldaten · F Angriff · B Bauer auswählen · H Burg · N Nächstes Dorf · R Randscrollen · Esc Abbrechen · Strg + 1–5 Gruppe speichern · 1–5 Gruppe wählen</small>
  </div>
}
export function Summary({o}:{o:Options}){
  return <div className="summary"><b>{maps[o.map]} · {names[o.size-1]}</b><span>{o.mode==='realm'?'Endlosreich':o.mode==='flags'?'Fahnenkampf':'Belagerung'} · {o.minutes?o.minutes+' Min.':'Unbegrenzt'} · {o.limit?o.limit+' Einwohner':'Ohne Bevölkerungslimit'}</span><span>{stocks[o.wealth]}e Vorräte · {o.peace?o.peace+' s Frieden':'Sofortkampf'} · {o.fog?'Nebel':'Offene Sicht'}</span></div>
}
export function Setup({o,set,net,close,start,busy,error}:{o:Options,set:(o:Options)=>void,net:boolean,close:()=>void,start:()=>void,busy:boolean,error:string}){
  function select(key:keyof Options,label:string,options:(string|number|boolean)[],titles?:string[]){
    return <label><span>{label}</span><div className="select"><select disabled={busy} value={options.indexOf(o[key])} onChange={e=>set(settings({...o,[key]:options[+e.target.value]}))}>{options.map((v,i)=><option key={i} value={i}>{titles?.[i]||String(v)}</option>)}</select><ChevronDown/></div></label>
  }
  return <div className="veil setup"><section className="board" role="dialog" aria-modal aria-label="Partie einrichten">
    <div className="cap"><ShieldHalf/><h2>{net?'Online-Duell':'Einzelspieler'}</h2><button aria-label="Zurück" onClick={close} disabled={busy}><X/></button></div>
    <div className="paper">
      <div className="maps">{(['tal','furt'] as const).map(m=><button key={m} disabled={busy} className={m===o.map?'picked':''} aria-pressed={o.map===m} onClick={()=>set({...o,map:m})}>
      <img src={'/karte-'+m+'.webp'} alt=""/><span><b>{maps[m]}</b>{m==='tal'?'Bergpässe & Seen':'Zwei Brücken'}</span>{o.map===m&&<Check/>}</button>)}</div>
      <div className="peoples">{(['goten','perser'] as const).map(civ=><button key={civ} className={o.civ===civ?'picked':''} aria-pressed={o.civ===civ} disabled={busy} onClick={()=>set({...o,civ})}>
        <i style={{backgroundPosition:civ==='goten'?'0 0':'0 100%'}}/><span><b>{nations[civ]}</b><small>{civ==='goten'?'Schildhüter · schnelle Infanterieausbildung':'Bogenreiter · schnelle Reiterausbildung'}</small></span>
      </button>)}</div>
      <div className="fields">
        {select('size','Kartengröße',[1,2,3,4,5,8,10],[1,2,3,4,5,8,10].map(i=>names[i-1]+' · '+i*i+'× Fläche'))}
        {select('mode','Siegbedingung',['realm','siege','flags'],['Endlosreich','Belagerung','Fahnenkampf'])}
        {o.mode!=='realm'&&select('minutes','Spieldauer',[0,5,10,15,20,30],['Ohne Zeitlimit','5 Minuten','10 Minuten','15 Minuten','20 Minuten','30 Minuten'])}
        {select('wealth','Startrohstoffe',[0,1,2],stocks)}
        {select('limit','Bevölkerungslimit',[0,30,50,80,200],['Ohne Limit','30','50','80','200'])}
        {select('peace','Friedenszeit',[0,60,120],['Keine','1 Minute','2 Minuten'])}
        {select('fog','Sicht',[false,true],['Offene Karte','Kriegsnebel'])}
        {!net&&select('ai','KI-Stärke',[0,1,2],levels)}
      </div>
      <p className="goal"><Flag/>{o.mode==='realm'?'Spiele ohne Zeitlimit. Erobere Kronen und entwickle deine Dörfer über viele Sitzungen.':o.mode==='flags'?'Halte die Fahnen für '+(o.minutes?Math.min(360,o.minutes*24):720)+' Punkte oder zerstöre die Burg.':'Zerstöre die Burg. Bei Zeitablauf gewinnt die Burg mit mehr Lebenspunkten.'}</p>
    </div>
    {error&&<p role="alert" className="error">{error}</p>}
    <div className="bottom"><button className="reset" onClick={()=>set({...defaults})} disabled={busy}><RotateCcw/>Standard</button>
    <button className="plate royal" onClick={start} disabled={busy}><span><Swords/>{busy?'Verbinde …':net?'Raum erstellen':'Spiel starten'}</span></button></div>
  </section></div>
}
const R=[Wheat,Trees,Coins,Mountain];
function Stock({i}:{i:number}){const I=R[i];return <I className={'res r'+i}/>}
function Portrait({item,civ='goten'}:{item:Item,civ?:Civ}){
  if(item==='wall'||item==='gate')return <span className="portrait research">{item==='wall'?<ShieldHalf/>:<Castle/>}</span>;
  if(item==='town'||item==='church'||item==='fort')return <span className="portrait townArt" style={{backgroundPosition:(item==='fort'?0:item==='town'?50:100)+'% '+(civ==='goten'?0:100)+'%'}}/>;
  if(item==='thane'||item==='rider')return <span className="portrait noble" style={{backgroundPosition:item==='thane'?'33% 100%':'66% 100%'}}/>;
  if(tech(item)){
    const Icon=({age2:Crown,age3:Castle,age4:Crown,tools:Axe,iron:Anvil,repair:Hammer,mail:Shield,plow:Wheat,saw:Trees,shaft:Mountain,drill:UsersRound,fletching:Crosshair,breeding:Move,masonry:Castle,siege:Hammer,elite:Swords,crossbow:Crosshair,cavalry:Swords,rotation:Wheat,medicine:Plus,schools:BookOpen,buttress:Castle,guild:House,escort:Coins,fealty:ShieldHalf,mounted:Crosshair})[item];
    return <span className="portrait research"><Icon/></span>;
  }
  const pos=building(item)?houses.indexOf(item):['worker',...soldiers].indexOf(item);
  return <span className={'portrait '+(pos>=6?'newArt':building(item)?'houseArt':'')} style={{backgroundPosition:(pos%3)*50+'% '+Math.floor(pos%6/3)*100+'%'}}/>;
}
const emptyScene={chosen:[],focus:0,build:null,rally:false};
export function Arena({d,g,side,canvas,mini,hud,online,controls,open,hint}:{d:Duel|null,g:State,side:0|1,canvas:RefObject<HTMLCanvasElement|null>,mini:RefObject<HTMLCanvasElement|null>,hud:Hud,online:boolean,controls:ReactNode,open:(s:'rules'|'pause'|'leave')=>void,hint:string}){
  const [tab,setTab]=useState(0),[over,setOver]=useState<Item|null>(null);
  const p=g.p[side],ui=d?.ui||emptyScene,{rate,count}=economy(g,side),time=g.opt.minutes?Math.ceil((end(g)-g.t)/10):Math.floor(g.t/10);
  const focused=g.units.find(v=>v.id===ui.focus),sel=mine(g,side).filter(u=>d?.ui.chosen.includes(u.id));
  const [page,setPage]=useState(0);
  const own=focused&&focused.side===side&&building(focused.kind)?focused:null,castle=ui.focus===-1;
  const next=upgrades.filter(k=>civItem(p.civ,k)&&(!k.startsWith('age')||k==='age'+(p.age+1)));
  const training:Item[]=['worker',...soldiers.filter(k=>civItem(p.civ,k))];
  const local=(castle||own)?[...training,...next].filter(k=>castle?!needs[k]:!!own&&building(own.kind)&&canTrain(own.kind,k)):[];
  const market=own?.kind==='market';
  const isWall=own&&barrierKind(own.kind),town=own?.kind==='town'?own:null;
  const contract=town?.district&&!town.monument?town.district:null;
  const trading=g.units.some(v=>v.side===side&&v.district==='trade'&&v.monument);
  const context=market||isWall||!!local.length;
  const title=castle?'Hauptburg':own?itemTitle(own.kind,p.civ):'';
  const queues=context?p.queue.filter(q=>q.base===(own?.id||0)):p.queue;
  const first=focused||sel[0],job=queues[0],hLimit=room(g,side),inhab=pop(g,side);
  const buildItems:Item[]=['barracks','range','wall','gate','town','church','mill','farm','wood','mine','market','house','tower','stable','forge','works','fort'];
  const choices:Item[]=context?local:tab===0?training:tab===1?buildItems:next;
  const pages=Math.ceil(choices.length/6),sheet=context?0:page<pages?page:0;
  const wall=d?.ui.anchor&&d.ui.hover&&hud.build==='wall'?wallLine(d.ui.anchor,d.ui.hover):null;
  const preview=wall?wall.length+' Abschnitte · '+(wall.length*12)+' Stein':hud.build&&d?.ui.hover?place(g,hud.build,d.ui.hover)||blocked(g,side,hud.build):'';
  function switchTab(i:number){
    setTab(i);setOver(null);setPage(0);
    if(d){d.ui.focus=0;d.ui.rally=false;d.ui.build=null;d.notify()}
  }
  const why=over?blocked(g,side,over):'';
  return <section className="arena">
    <header className="top">
      <button className={'team '+(side?'red':'')} onClick={()=>{d?.home();d?.selectCastle()}} title="Zur Burg (H)"><Shield/><span>{eras[p.age]}<small>{p.hp} / {maxHP(p)}</small></span></button>
      <div className="vault">{p.stock.map((qty,i)=><button onClick={()=>d?.assign(side*4+i)} key={i} title={resources[i]+' · '+count[i]+' Bauern · Zum Zuteilen klicken'} aria-label={resources[i]+' zuteilen'}><Stock i={i}/><b>{qty}</b><small>+{rate[i]}/s</small></button>)}
      <button className={inhab+p.queue.filter(q=>!tech(q.kind)).length>=hLimit?'capReached':''} onClick={()=>{switchTab(1);setPage(1)}} title="Bevölkerung und Wohnraum"><UsersRound/>{inhab}/{g.opt.limit?hLimit:'∞'}</button></div>
      <div className="clock"><Timer/>{g.opt.minutes?'':'∞ '}{clock(time)}</div>
      <div className="right">{controls}
        <button title="Spielanleitung" aria-label="Spielanleitung" className="circle" onClick={()=>open('rules')}><BookOpen/></button>
        {!online&&<button title="Pause" aria-label="Pause" className="circle" onClick={()=>open('pause')}><Pause/></button>}
        <button title="Duell verlassen" aria-label="Duell verlassen" className="circle" onClick={()=>open('leave')}><DoorOpen/></button>
      </div>
    </header>
    <div className={'field'+(hud.build?' buildMode':'')}>
      <canvas className="boardMap" ref={canvas} aria-label="Schlachtfeld"/>
      <div className="banners">
        {peace(g)&&<span>Frieden · {clock(Math.ceil((Math.max(g.truce||0,g.opt.peace*10)-g.t)/10))}</span>}
        {g.opt.mode==='realm'&&<span><Crown/>{nations[p.civ]} · {p.crowns||0} Kronen</span>}
        {town?.monument&&town.district&&<span><Crown/>{projects[town.district]}</span>}
        {town&&<span>{town.district?districts[town.district]:'Dorf'} · Stufe {settlement(g,town).level} · {Math.min(6,settlement(g,town).types.size)}/6 Gebäudearten</span>}
        {g.opt.mode==='flags'&&<span><Flag/> Blau {g.p[0].score} · Rot {g.p[1].score} / {flagGoal(g)}</span>}
        {context&&<span>{title}{own?.left?' · Im Bau':''}</span>}
        {first&&high(g,first)&&<span>▲ Anhöhe · +25 %</span>}
        {job&&<button className="mobileQueue" onClick={()=>d?.dispatch({op:"cancel",id:job.id})} title="Ersten Auftrag stornieren">{labels[job.kind]} · {Math.ceil(job.left/10)} s ({queues.length}) ×</button>}
      </div>
      <div className="zoom"><button title="Nächstes Dorf (N)" aria-label="Nächstes Dorf" onClick={()=>d?.nextTown()}><Castle/></button><button title="Vergrößern" aria-label="Vergrößern" onClick={()=>d?.zoom(1.3)}><Plus/></button><button title="Verkleinern" aria-label="Verkleinern" onClick={()=>d?.zoom(1/1.3)}><Minus/></button><button aria-label="Ganze Karte" title="Ganze Karte" onClick={()=>d?.zoom(.01)}><Crosshair/></button><button aria-label="Heimat" title="Heimat" onClick={()=>{if(d){d.cam.scale=.84;d.zoom(1);d.home()}}}><House/></button></div>
      {d?.waitingPeer&&<div className="badlink">Welt pausiert · Warte auf Mitspieler</div>}
      {!hud.online&&<div className="badlink">Verbindung wird wiederhergestellt …</div>}
      {hud.wait>0&&<div className="count"><b>{hud.wait}</b><span>Du spielst {side?'Rot':'Blau'}</span></div>}
      {hud.wait===0&&!hint&&!over&&(hud.build||ui.rally?<button className="tutorial canCancel" onClick={()=>d?.clear()}>{hud.build?preview||labels[hud.build]+' platzieren · ⇧ mehrfach':'Sammelpunkt setzen'} <X/></button>:g.t<125&&!hud.chosen&&!ui.focus?<div className="tutorial">Starte mit einer Kaserne unter „Bauen“. Bewege die Maus zum Kartenrand, um zu scrollen.</div>:null)}
      {over&&!hud.build&&<div className="itemTip"><b>{itemTitle(over,p.civ)} · {times[over]} s</b><span>{info[over]}</span>{!building(over)&&<span>Ort · {needs[over]?labels[needs[over]!]:'Burg'}</span>}{why&&<em>{why}</em>}</div>}
    </div>
    <footer className="command">
      <div className="radar"><canvas ref={mini} width={416} height={234} aria-label="Minikarte zur Navigation"/></div>
      <div className="deck">
        <nav>
          {context&&<button className="on" onClick={()=>switchTab(0)}>{title} ×</button>}
          {['Einheiten','Bauen','Forschung'].map((l,i)=><button key={l} className={!context&&tab===i?'on':''} onClick={()=>switchTab(i)}>{l}</button>)}
          {!context&&pages>1&&<button className="turnPage" aria-label="Nächste Seite" onClick={()=>{setPage((sheet+1)%pages);setOver(null)}}>{sheet+1}/{pages} ›</button>}
        </nav>
        <div className="deckItems">
        {market&&[0,1,3].map(item=><div className="tradePair" key={item}>{[true,false].map(sell=><button key={String(sell)} disabled={!!own?.left} onClick={()=>d?.dispatch({op:'trade',item,sell})}>
          <span className="unitLabel">{sell?'Verkauf':'Kauf'}</span><small><span><Stock i={sell?item:2}/>100</span>→<span><Stock i={sell?2:item}/>{sell?(trading?90:60):100}</span></small>
        </button>)}</div>)}
        {contract&&town&&<button className={'project '+(projectBlock(g,town)?'muted':'')} title={projectTips[contract]} onClick={()=>{if(d?.dispatch({op:'monument',base:town.id}))d.hint(projects[contract]+' vollendet.')}}>
          <span className="portrait research"><Crown/></span><span className="unitLabel">{projects[contract]}</span><small><Stock i={2}/>400 <Stock i={3}/>250</small>
        </button>}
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
        {context&&!market&&!isWall&&(!town||town.district)&&local.length<6&&<div className="localHint" style={{gridColumn:(local.length+(contract?2:1))+' / 7'}}>
          <b>{own?.left?'Im Bau':job?queues.length+' in Arbeit':title}</b>
          <span>{own?.left?Math.ceil(own.left/10)+' s':contract&&town?projectBlock(g,town)||'Großprojekt bereit':local.some(k=>!tech(k))?'Rechtsklick setzt den Sammelpunkt.':'Hier forschen'}</span>
        </div>}
        </div>
      </div>
      <div className="inspection">
        <div className="inspectHead">{first?<Portrait item={first.kind} civ={g.p[first.side].civ}/>:<Castle/>}
          <div><b>{first?(sel.length>1?sel.length+' ausgewählt':itemTitle(first.kind,g.p[first.side].civ)):castle?'Burg':maps[g.opt.map]}</b>
          <small>{first?(first.left?'Im Bau · '+Math.ceil(first.left/10)+' s':first.hp+' / '+stats[first.kind].life+' LP'):names[g.opt.size-1]+' · '+(online?'Duell':levels[g.opt.ai])}</small></div>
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
        <button className="charge" title="Gegnerische Burg angreifen" onClick={()=>d?.attack()}><Swords/>Angriff</button>
      </div>
    </footer>
  </section>
}
