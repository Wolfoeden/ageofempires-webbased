"use client";
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Mountain,Swords,Volume2,VolumeX,Maximize,Minimize,ShieldHalf,Copy,Check,BookOpen,X,Play,House,Link2,RotateCcw,Hourglass,LoaderCircle} from 'lucide-react';
import {Duel,RoomError,server,initial,type Snap,type Session} from '@/game/client';
import {list,persist,type Saved} from '@/game/saves';
import {seats,colors,allied,defaults,settings,empty,mine,nations,maps,eras,type Options} from '@/game/core';
import {Arena,Help,Setup,Summary} from './panels';

function Crest(){
  return <svg className="crest" viewBox="0 0 174 104" aria-hidden="true">
    <defs>
      <linearGradient id="g" x1="0" x2="0.25" y1="0" y2="1"><stop stopColor="#fff4b6"/><stop offset=".45" stopColor="#ce8e34"/><stop offset=".68" stopColor="#fff4b6"/><stop offset="1" stopColor="#a05d20"/></linearGradient>
      <g id="wing" stroke="#674319" strokeWidth=".8" fill="url(#g)" strokeLinejoin="round">
        <path d="M75 41 Q51 18 2 6 L19 26 40 33 32 26 55 38 68 55Z"/>
        <path d="M63 46 13 27 33 45 45 48 39 41 61 54Z"/>
        <path d="M68 57 29 47 44 59 64 63Z"/><path d="M69 66 44 62 54 70 73 73Z"/>
      </g>
    </defs>
    <use href="#wing"/><use href="#wing" transform="translate(174) scale(-1 1)"/>
    <path d="M56 36 87 27 118 36 Q119 79 87 99 Q55 78 56 36" stroke="#4d3317" fill="url(#g)" strokeWidth="2"/>
    <path d="M61 40 87 33 113 40 Q112 76 87 92 Q62 76 61 40" fill="#112443" stroke="#fff1a7" strokeWidth="1.2"/>
    <path d="M87 36V88Q65 72 64 42Z" fill="#234476"/>
    <path d="M72 71 Q86 55 74 47 L82 48 Q89 40 95 47 Q102 46 101 55 L96 52 Q86 58 98 68 L89 65 82 78 83 65Z" fill="url(#g)"/>
    <path d="M90 47 94 48 91 50Z" fill="#382413"/>
    <path d="M69 25 65 7 76 16 87 2 98 16 109 7 105 25 87 20Z" fill="url(#g)" stroke="#62421d"/>
  </svg>
}
function Plate({children,primary=false,onClick,disabled=false}:{children:ReactNode,primary?:boolean,onClick:()=>void,disabled?:boolean}){
  return <button className={'plate'+(primary?' royal':'')} onClick={onClick} disabled={disabled}><span>{children}</span></button>
}
type View='menu'|'waiting'|'saves'|'join'|'play'|'error';
type Layer='setup'|'rules'|'pause'|'leave'|null;
type Match={id:string,view?:Saved['view'],initial:ReturnType<typeof empty>,user:Session|null,snap:Snap|null};
const address=(r:string)=>location.origin+location.pathname+'#duell='+r;
const newID=()=>crypto.randomUUID();
const soundRef:{ctx:AudioContext|null,enabled:boolean}={ctx:null,enabled:true};
function blip(kind:string){
  if(!soundRef.enabled||!window.AudioContext)return;
  try{
    const ctx=soundRef.ctx??(soundRef.ctx=new AudioContext());if(ctx.state==='suspended')void ctx.resume();
    const o=ctx.createOscillator(),v=ctx.createGain(),now=ctx.currentTime;
    o.type=kind==='bad'?'triangle':'sine';
    o.frequency.setValueAtTime(kind==='bad'?160:kind==='buy'?760:485,now);
    o.frequency.exponentialRampToValueAtTime(kind==='buy'?340:80,now+.085);
    v.gain.setValueAtTime(.052,now);v.gain.exponentialRampToValueAtTime(.0001,now+.14);
    o.connect(v);v.connect(ctx.destination);o.start();o.stop(now+.15);
  }catch{}
}
const errText=(e:unknown)=>e instanceof RoomError?e.message:'Spielserver gerade nicht erreichbar. Bitte versuche es erneut.';
function readKey(room:string){try{return sessionStorage.getItem('ff:'+room)}catch{return null}}
function saveKey({room,key}:Session){try{sessionStorage.setItem('ff:'+room,key)}catch{}}
function remember({room,key}:Session,side:number,slot=side){
  try{localStorage.setItem('ff:realm:'+room+':'+slot,JSON.stringify({room,key,side,slot,at:Date.now()}))}catch{}
}
function knownRooms(){
  try{return Object.keys(localStorage).filter(k=>k.startsWith('ff:realm:')).map(k=>JSON.parse(localStorage.getItem(k)!)).sort((a,b)=>b.at-a.at) as (Session&{at:number,side:number,slot?:number})[]}catch{return []}
}
export default function Game(){
  const [saves,setSaves]=useState<Saved[]>([]),[rooms,setRooms]=useState<ReturnType<typeof knownRooms>>([]);
  const [view,setView]=useState<View>('menu'),[layer,setLayer]=useState<Layer>(null),[match,setMatch]=useState<Match|null>(null);
  const [session,setSession]=useState<Session|null>(null),[busy,setBusy]=useState(false),[copied,setCopied]=useState(false);
  const [sound,setSound]=useState(true),[full,setFull]=useState(false),[error,setError]=useState(''),[hint,setHint]=useState('');
  const [hud,setHud]=useState(initial),[canFull,setCanFull]=useState(false);
  const [opt,setOpt]=useState<Options>(defaults),[net,setNet]=useState(false),[preview,setPreview]=useState<Options|null>(null);
  const mini=useRef<HTMLCanvasElement>(null);
  const [lobby,setLobby]=useState<Snap|null>(null),[slot,setSlot]=useState(1);
  const plan=preview?seats(preview):[],shared=plan.findIndex((v,i)=>v===plan[slot]&&lobby?.taken?.[i]);
  function setup(online:boolean,battle=false,sandbox=false){
    setOpt(o=>settings({...o,layout:online?o.layout||'duel':'duel',mode:sandbox?'sandbox':battle?'battle':o.mode==='sandbox'||!online&&o.mode==='battle'?'realm':o.mode,size:!battle&&o.mode==='battle'?8:o.size}));blip('tap');setNet(online);setError('');setLayer('setup')}
  function launch(){try{localStorage.setItem('ff:setup4',JSON.stringify(opt))}catch{}if(net)create();else local()}
  const game=useRef<Duel|null>(null),canvas=useRef<HTMLCanvasElement>(null),input=useRef<HTMLInputElement>(null),notice=useRef(0);
  const side=match?.snap?.side??0;
  function notify(s:string){clearTimeout(notice.current);setHint(s);notice.current=window.setTimeout(()=>setHint(''),2600)}
  function reset(){
    setLobby(null);setPreview(null);setSlot(1);game.current?.stop();setMatch(null);setHint('');setLayer(null);setError('');setBusy(false);setSession(null);setCopied(false);setView('menu');
    history.replaceState(null,'',location.pathname);
  }
  function fail(s:string){setError(s);setLayer(null);setView('error');setMatch(null);setBusy(false)}
  function play(user:Session|null,snap:Snap|null,saved?:Saved){
    if(user&&snap?.g&&!snap.g.opt.minutes)remember(user,snap.side,snap.slot);
    const initialState=saved?.state||snap?.g||empty(opt,Math.floor(Math.random()*4294967296));
    setHint('');setHud({...initial,wait:2});setLayer(null);setMatch({id:saved?.id||newID(),user,snap,view:saved?.view,initial:initialState});setView('play');setBusy(false);setError('');setCopied(false);
  }
  function local(){blip('buy');history.replaceState(null,'',location.pathname);setSession(null);play(null,null)}
  async function connect(u:Session,act:'create'|'join'|'sync'){
    setBusy(true);setError('');setCopied(false);
    try{
      const data=await server(u,act,act==='create'?{opt}:act==='join'?{civ:opt.civ,slot}:{});
      saveKey(u);history.replaceState(null,'',address(u.room));setSession(u);
      if(data.waiting){setLobby(data);setPreview(data.opt||opt);setLayer(null);setView('waiting');setBusy(false)}
      else if(data.g)play(u,data);
      else fail('Dieser Raum ist nicht mehr verfügbar.');
    }catch(e){if(act==='sync')fail(errText(e));else{setBusy(false);setError(errText(e))}}
  }
  function create(){blip('tap');void connect({room:newID(),key:newID()},'create')}
  useEffect(()=>{
    try{setOpt(settings(JSON.parse(localStorage.getItem('ff:setup4')||'{}')))}catch{}
    setRooms(knownRooms());
    const r=location.hash.match(/^#duell=([0-9a-f-]{36})$/)?.[1];
    if(r){
      const key=readKey(r),u={room:r,key:key||newID()};setSession(u);setView('join');
      if(key)void connect(u,'sync');

    }
    const change=()=>setFull(!!document.fullscreenElement);
    setCanFull(document.fullscreenEnabled);document.addEventListener('fullscreenchange',change);
    function hash(){location.reload()}
    window.addEventListener('hashchange',hash);
    try{if(localStorage.getItem('ff:mute')==='1'){soundRef.enabled=false;setSound(false)}}catch{}
    return ()=>{document.removeEventListener('fullscreenchange',change);window.removeEventListener('hashchange',hash)}
  },[]);
  useEffect(()=>{
    if(view!=='join'||!session||busy)return;
    let done=false,timer=0;
    async function peek(){
      try{
        const data=await server(session!,'peek');
        if(done)return;
        setLobby(data);if(data.opt)setPreview(data.opt);
        setSlot(n=>data.taken?.[n]===false?n:Math.max(1,data.taken?.indexOf(false)??1));
        if(data.full)setError('Alle Plätze sind belegt.');
      }catch(e){if(!done)setError(errText(e))}
      if(!done)timer=window.setTimeout(peek,1750);
    }
    void peek();return ()=>{done=true;clearTimeout(timer)}
  },[view,session,busy]);
  useEffect(()=>{
    if(view!=='waiting'||!session)return;
    let done=false,timer=0;
    async function loop(){
      try{
        const data=await server(session!,'sync');
        if(done)return;
        setError('');
        if(data.g){play(session,data);return}
        setLobby(data);
      }catch(e){
        if(done)return;
        if(e instanceof RoomError){fail(e.message);return}
        setError('Verbindung wird wiederhergestellt …');
      }
      timer=window.setTimeout(loop,960);
    }
    timer=window.setTimeout(loop,530);
    return ()=>{done=true;clearTimeout(timer)}
  },[view,session]);
  useEffect(()=>{
    if(!match||!canvas.current)return;
    const el=canvas.current,ctx=el.getContext('2d')!;
    const d=new Duel(match.initial.opt,match.user,match.snap??{g:match.initial,clock:match.initial.t||-20,side:0,revision:-1,seq:0},setHud,notify,fail,blip);game.current=d;
    const auto=()=>{if(!match.user&&d.g.winner===null&&d.g.t>0)void saveCurrent(d,match).catch(()=>notify('Speichern fehlgeschlagen. Prüfe deinen Browserspeicher.'))};
    const timer=window.setInterval(auto,12000);
    window.addEventListener('pagehide',auto);
    d.bind(el,mini.current!);
    // Also respond at the viewport edge after crossing a header or footer.
    const mouse=(e:PointerEvent)=>{
      d.screenEdge=null;
      if(d.menu||e.pointerType!=='mouse'||e.buttons||e.target===el)return;
      const x=e.clientX<6?-1:e.clientX>=window.innerWidth-6?1:0;
      const y=e.clientY<6?-1:e.clientY>=window.innerHeight-6?1:0;
      if(x||y)d.screenEdge={x,y};
    };
    const leave=()=>d.resetPan();
    window.addEventListener('pointermove',mouse);window.addEventListener('blur',leave);
    document.documentElement.addEventListener('pointerleave',leave);
    let id=0;
    let restore=match.view;
    const frame=(now:number)=>{
      if(!d.live)return;
      d.frame(ctx,now);
      if(restore&&d.cam.scale){d.zoom(restore.scale/d.cam.scale);d.center(restore);restore=undefined}
      id=requestAnimationFrame(frame);
    };
    id=requestAnimationFrame(frame);
    return ()=>{clearInterval(timer);window.removeEventListener('blur',leave);window.removeEventListener('pagehide',auto);window.removeEventListener('pointermove',mouse);document.documentElement.removeEventListener('pointerleave',leave);cancelAnimationFrame(id);d.stop();game.current=null}
  },[match]);
  useEffect(()=>{game.current?.pause(!!layer)},[layer,match]);
  useEffect(()=>{
    function keys(e:KeyboardEvent){
      if(e.key==='Escape'){
        if(layer)setLayer(null);else if(game.current?.ui.tool)game.current.tool(null);else game.current?.clear();return;
      }
      if(view!=='play'||!game.current||layer||hud.winner!==null||e.metaKey||e.altKey||e.repeat)return;
      const d=game.current;
      if(e.key==='Enter'&&d.ui.plan){e.preventDefault();d.startWorks();return}
      if(e.key.startsWith('Arrow')){d.keys.add(e.key);e.preventDefault();return}
      if(/^[1-5]$/.test(e.key)){
        e.preventDefault();if(e.ctrlKey){d.groups[e.key]=[...d.ui.chosen];notify('Gruppe '+e.key+' gespeichert.')}
        else if(d.groups[e.key])d.choose(mine(d.g,d.side).filter(v=>d.groups[e.key].includes(v.id)));
        return;
      }
      if(e.ctrlKey)return;
      switch(e.key.toLowerCase()){
        case 'a':d.chooseAll();break;
        case 'b':d.selectWorkers();break;
        case 'f':if(d.g.opt.mode!=='sandbox')d.attack();break;
        case 't':if(d.g.opt.mode!=='battle')d.tool('level');break;
        case 'n':d.nextTown();break;
        case 'h':d.home();d.selectCastle();break;
        case 'r':d.edge=!d.edge;notify('Randscrollen '+(d.edge?'an':'aus'));break;
        case 's':if(d.ui.chosen.length)d.dispatch({op:'stop',ids:d.ui.chosen});break;
        case '+':case '=':d.zoom(1.2);break;
        case '-':d.zoom(1/1.2);break;
        case ' ':if(!d.user){e.preventDefault();setLayer('pause')}break;
      }
    }
    const keyUp=(e:KeyboardEvent)=>game.current?.keys.delete(e.key);
    const blur=()=>game.current?.resetPan();
    window.addEventListener('keydown',keys);window.addEventListener('keyup',keyUp);window.addEventListener('blur',blur);
    const hide=()=>{if(document.hidden&&game.current&&!game.current.user&&hud.winner===null)setLayer(l=>l??'pause')};
    document.addEventListener('visibilitychange',hide);
    return ()=>{blur();window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',blur);window.removeEventListener('keydown',keys);document.removeEventListener('visibilitychange',hide)}
  },[view,layer,hud.winner]);
  async function copy(){
    try{await navigator.clipboard.writeText(address(session!.room));setCopied(true)}
    catch{input.current?.select();try{if(document.execCommand('copy'))setCopied(true);else setError('Link markiert. Kopiere ihn mit Strg+C.')}catch{setError('Bitte kopiere den markierten Link.')}}
    window.setTimeout(()=>setCopied(false),3200)
  }
  async function saveCurrent(d:Duel,m:Match){
    const c=d.cam;
    await persist({id:m.id,at:Date.now(),state:d.g,view:{x:c.x+c.w/2,y:c.y+c.h/2,scale:c.scale}});
  }
  async function saveExit(){
    const d=game.current;if(!match||!d)return;
    try{
      setBusy(true);
      if(!match.user)await saveCurrent(d,match);
      else if(d.pending.length){notify('Befehle werden noch übertragen. Bitte kurz warten.');return}
      reset();
    }catch{notify('Speichern fehlgeschlagen. Die Welt bleibt geöffnet.')}
    finally{setBusy(false)}
  }
  async function library(){
    setRooms(knownRooms());setView('saves');setError('');
    try{setSaves(await list())}catch{setError('Der lokale Speicher ist nicht verfügbar.')}
  }
  function leave(){
    if(match?.user&&hud.winner===null&&!game.current?.g.p[side].out){game.current?.dispatch({op:'giveup'});setLayer(null)}
    else reset()
  }
  const controls=<div className="controls">
    <button className="circle" aria-label={sound?'Ton ausschalten':'Ton einschalten'} title={sound?'Ton ausschalten':'Ton einschalten'} onClick={()=>{soundRef.enabled=!sound;setSound(!sound);try{localStorage.setItem('ff:mute',sound?'1':'0')}catch{}blip('tap')}}>{sound?<Volume2/>:<VolumeX/>}</button>
    {canFull&&<button className="circle expand" aria-label={full?'Vollbild beenden':'Vollbild'} title="Vollbild" onClick={()=>{void (full?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('Vollbild hier nicht verfügbar.'))}}>{full?<Minimize/>:<Maximize/>}</button>}
  </div>;
  const d=game.current,online=!!match?.user;
  return <main className={view==='play'?'playing':'lobby'}>
    {view!=='play'&&<>
      <div className="cover"/><div className="shade"/>
      <div className="motes" aria-hidden>{Array.from({length:28},(_,i)=><i key={i} style={{left:(i*613%99)+'%',animationDelay:-(i*7%21)+'s',animationDuration:(10+i*13%18)+'s'}}/>)}</div>
      {controls}
      <section className={'mainMenu '+(view==='menu'?'':'sub')}>
        <div className="brand"><Crest/><h1>Falkenfurt</h1></div>
        {view==='menu'?<>
          <div className="meta"><span>1–4 Spieler</span><i/><span>Echtzeit</span><i/><span>Mittelalter</span></div>
          <div className="actions">
            <Plate primary onClick={()=>setup(true)} disabled={busy}>{busy?<LoaderCircle className="spin"/>:<Swords/>}{busy?'Verbinde …':'Online spielen'}</Plate>
            <Plate onClick={()=>setup(false)} disabled={busy}><ShieldHalf/>Gegen KI spielen</Plate>
            <Plate onClick={()=>setup(false,false,true)} disabled={busy}><Mountain/>Freies Spiel</Plate>
            <Plate onClick={()=>setup(false,true)}><Swords/>Feldschlacht</Plate>
            <Plate onClick={library}><Hourglass/>Welten fortsetzen</Plate>
            <a className="plain valleyLink" href="/tal.html"><Mountain/>Flusstal in 3D</a>
            <button className="plain" onClick={()=>setLayer('rules')}><BookOpen/>Spielanleitung</button>
          </div>
        </>:view==='saves'?<div className="inset">
          <h2>Meine Welten</h2>
          <div className="savedWorlds">
            {saves.filter(v=>v.state.winner===null).map(v=><button key={v.id} onClick={()=>{setOpt(v.state.opt);play(null,null,v)}}>
              <b>{v.state.opt.mode==='battle'?'Feldschlacht':maps[v.state.opt.map]} · {nations[v.state.p[0].civ]} · {eras[v.state.p[0].age]}</b>
              <small>Solo · {Math.floor(v.state.t/600)} Min. · {new Date(v.at).toLocaleString('de-DE')}</small>
            </button>)}
            {rooms.map(r=><button key={r.room+(r.slot??r.side)} disabled={busy} onClick={()=>void connect({room:r.room,key:r.key},'sync')}>
              <b>Online · {colors[r.side]} · Platz {(r.slot??r.side)+1} · {r.room.slice(0,6)}</b><small>{new Date(r.at).toLocaleString('de-DE')}</small>
            </button>)}
            {!saves.length&&!rooms.length&&<p>Noch keine Welten in diesem Browser.</p>}
          </div>
          <p>Solo-Spielstände und deine Online-Zugänge bleiben in diesem Browser.</p>
          <button className="plain" onClick={reset}>Hauptmenü</button>
        </div>:view==='waiting'&&session?<div className="inset">
          <h2>Versammlung der Reiche</h2>{preview&&<Summary o={preview}/>}
          <div className="seats">{plan.map((side,i)=><span key={i} data-team={side}>{colors[side]} · {i===lobby?.slot?'Du':lobby?.taken?.[i]?'Bereit':'Frei'}</span>)}</div>
          <p>Teile den Link. Sobald alle Plätze besetzt sind, startet die Partie.</p>
          <div className="link"><Link2/><input aria-label="Einladungslink" ref={input} value={address(session.room)} readOnly onClick={e=>e.currentTarget.select()}/></div>
          <Plate primary onClick={copy}>{copied?<Check/>:<Copy/>}{copied?'Link kopiert':'Link kopieren'}</Plate>
          <p className="waiting"><Hourglass/>{lobby?.taken?.filter(Boolean).length} von {plan.length} bereit</p>
          <a className="testLink" href={address(session.room)} target="_blank" rel="noopener noreferrer">Im zweiten Tab selbst testen</a>
          <button className="plain" onClick={async()=>{setBusy(true);try{const data=await server(session,'cancel');if(data.closed){try{sessionStorage.removeItem('ff:'+session.room)}catch{}reset()}else if(data.g)play(session,data)}catch(e){fail(errText(e))}}} disabled={busy}>{lobby?.slot===0?'Raum schließen':'Platz freigeben'}</button>
        </div>:view==='join'&&session?<div className="inset">
          <h2>Wähle deinen Platz</h2>{preview&&<Summary o={preview}/>}
          <div className="seats">{plan.map((side,i)=><button key={i} disabled={busy||lobby?.taken?.[i]} data-team={side} aria-pressed={i===slot&&!lobby?.taken?.[i]} onClick={()=>{setSlot(i);setError('')}}>{colors[side]} · {i+1} {lobby?.taken?.[i]?'✓':''}</button>)}</div>
          {rooms.filter(r=>r.room===session.room).map(r=><Plate key={r.slot??r.side} onClick={()=>void connect({room:r.room,key:r.key},'sync')}>Als {colors[r.side]} · Platz {(r.slot??r.side)+1} fortsetzen</Plate>)}
          {shared>=0&&lobby?.civs?<p>Ihr teilt euch das Reich der {nations[lobby.civs[plan[slot]]]} und steuert dieselben Einheiten.</p>:<div className="peoples">{(['goten','perser','rom'] as const).map(civ=><button key={civ} className={opt.civ===civ?'picked':''} onClick={()=>setOpt({...opt,civ})}>{nations[civ]}</button>)}</div>}
          <Plate primary onClick={()=>{blip('buy');void connect(session,'join')}} disabled={busy||!lobby||!!lobby.taken?.[slot]}><Swords/>{busy?'Verbinde …':'Partie beitreten'}</Plate>
          <button className="plain" onClick={reset} disabled={busy}>Zum Hauptmenü</button>
        </div>:<div className="inset"><h2>Raum nicht verfügbar</h2><p>{error}</p><Plate onClick={reset}><House/>Hauptmenü</Plate></div>}
        {error&&view!=='error'&&layer!=='setup'&&<p role="alert" className="error">{error}</p>}
      </section>
      <link rel="preload" href={'/'+opt.map+'.webp'} as="image" fetchPriority="low"/>
    </>}
    {layer==='setup'&&<Setup o={opt} set={setOpt} net={net} close={()=>{setLayer(null);setError('')}} start={launch} busy={busy} error={error}/>}
    {view==='play'&&match&&<Arena d={d} g={d?.g||match.initial} side={side} canvas={canvas} mini={mini} hud={hud} online={online} controls={controls} open={setLayer} hint={hint}/>}
    {hint&&<div className="toast" role="status">{hint}</div>}
    {(layer&&layer!=='setup'||view==='play'&&hud.winner!==null)&&<div className="veil">
      <section className={'popup '+(layer==='rules'?'wide':'')} role="dialog" aria-modal="true">
        {layer&&<button aria-label="Schließen" className="circle closer" onClick={()=>setLayer(null)}><X/></button>}
        {layer==='rules'?<>
          <h2>Spielanleitung</h2>{online&&<p>Die Partie läuft währenddessen weiter.</p>}<Help/>
          <Plate primary onClick={()=>setLayer(null)}><Check/>Verstanden</Plate>
        </>:layer==='pause'?<>
          <h2>Pause</h2><Plate primary onClick={()=>setLayer(null)}><Play/>Weiterspielen</Plate>
          <Plate disabled={busy} onClick={saveExit}><House/>Speichern &amp; verlassen</Plate>
          <p>Automatische Sicherung alle 12 Sekunden in diesem Browser.</p>
        </>:layer==='leave'?<>
          <h2>Welt verlassen?</h2>
          {online&&d&&seats(d.g.opt).filter(v=>v===side).length>1&&<p>„Aufgeben“ beendet die Partie für dein ganzes Reich. Wenn du allein gehst, bleibt dein Mitspieler am Zug. Schließe dafür den Tab.</p>}
          <p>{online?match?.initial.opt.minutes?'Bei Aufgabe scheidet dein ganzes Reich aus.':'Ohne Zeitlimit pausiert die Welt bei Abwesenheit. Kehre über „Welten fortsetzen“ zurück.':'Du kannst im selben Browser weiterspielen.'}</p>
          <Plate primary onClick={()=>setLayer(null)}><Play/>Weiterspielen</Plate>
          {(!online||!match?.initial.opt.minutes)&&<Plate disabled={busy} onClick={saveExit}><House/>Speichern &amp; verlassen</Plate>}
          <button className="plain" onClick={leave}>{online?d?.g.p[side].out?'Hauptmenü':'Endgültig aufgeben':'Ohne letzte Änderungen verlassen'}</button>
        </>:<>
          <Crest/><h2>{hud.winner===d?.g.p.length?'Unentschieden':d&&hud.winner!==null&&allied(d.g,hud.winner,side)?'Sieg!':'Niederlage'}</h2>
          <p>{d?.g.reason} · {d?.g.p[side].kills} Gegner besiegt</p>
          {d?.g.opt.mode!=='battle'&&<p>{d?.g.p.map((p,i)=>colors[i]+' '+p.hp).join(' · ')} Lebenspunkte</p>}
          <Plate primary onClick={online?reset:local}>{online?<House/>:<RotateCcw/>}{online?'Hauptmenü':'Noch einmal'}</Plate>
          {!online&&<button className="plain" onClick={reset}>Hauptmenü</button>}
        </>}
      </section>
    </div>}
  </main>
}
