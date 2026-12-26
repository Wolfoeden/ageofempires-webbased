import {inside,fords} from './wege.js'
import {localTrees} from './revier.js'
import {wildlife,snapHarbor} from './wild.js'
import {sign} from './wappen.js'
import {found,attach,syncLandscape,key,local,project,X,Z,U,field} from './realm.js'
import {tools,names,plan,createClock,lookup} from '../tal/sim.js'
import {radius,distance} from '../tal/world.js'
import {places} from './world.js'
import {$} from './ui.js'
import {campaign} from './war.js'

import {execute,clean,advance as evolve,price,goods as res,studies,engine,all} from './rules.js'
import {scenarios,reach} from './siege.js'
import {friends,makeRoom,roomURL,recent,room} from './friends.js'
import {btn,row,desc,buildList,section,school,training,armyList,techTree,battles,company,pathFor} from './panels.js'
const title=g=>{
 const n=g.buildings.filter(b=>b.kind!=='wall').length-10
 const ranks=['Weiler','Dorf','Marktflecken','Stadt','Residenz','Königreich']
 const i=Math.min(ranks.length-1,Math.floor(Math.sqrt(Math.max(0,n)/2)))
 return [ranks[i],i===ranks.length-1?'Dein Reich ist erblüht.':(2*(i+1)**2-n)+(2*(i+1)**2-n===1?' Bauwerk':' Bauwerke')+' bis zum Rang „'+ranks[i+1]+'“.']
}

export async function kingdom(map,jump,touch){
 const tray=$('tray'),hint=$('hint'),marks=$('marks'),ctx=marks.getContext('2d')
 let g,saveWarning=false,shared,tab=0,branch=0,mode='',bend=null,creating=false
 function note(text,ms=3300){
  clearTimeout(note.timer);hint.hidden=false;hint.textContent=text
  note.timer=setTimeout(()=>hint.hidden=true,ms)
 }
 try{shared=await friends(()=>{update();touch()},note)}catch(e){
   $('boot').querySelector('strong').textContent='Gemeinsames Reich'
   $('message').textContent=e.message
   $('retry').hidden=false
   const home=document.createElement('a');home.textContent='Zum eigenen Dorf';home.href='/welt';$('boot').append(home)
   throw e
 }
 if(shared)g=attach(shared.g,map)
 else try{
  const data=JSON.parse(localStorage.getItem(key))
  if(data?.version===1&&Array.isArray(data.folk))g=attach(data,map)
 }catch{}
 if(!g)g=found(map)
 clean(g)
 const at=(p,d=149)=>({x:X+p.x*U,z:Z+p.z*U,d,a:.09,p:.82})
 if(g.contest)Object.assign(places.home,at({x:g.buildings[0].x+6,z:g.buildings[0].z+10},125))
 for(const b of $('dock').children)b.insertAdjacentHTML('afterbegin',sign(b.dataset.action))
 $('homeland').onclick=()=>{reset();jump('home');update()}
 const nearest=(items,p)=>items.slice().sort((a,b)=>distance(a,p)-distance(b,p))[0]
 const watercourse=()=>nearest(g.fish,g.buildings[0])
 const rivals=()=>g.rival?[...g.rival.folk,...g.rival.buildings,...g.rival.boats].filter(o=>o.hp!==0):[]
 const otherName=o=>'Reich '+(o.side+1)
 const named=o=>o.kind==='keep'?'Hauptburg':names[o.kind]
 const showAt=(p,d)=>{places.locate=at(p,d);jump('locate')}
 places.front={x:X-10*U,z:Z-27*U,d:193,p:.9,a:0}
 let lastEvent=g.event?.n||0
 function save(){
  if(shared)return
  try{localStorage.setItem(key,JSON.stringify(g))}
  catch{if(!saveWarning){saveWarning=true;note('Speichern im Browser nicht möglich. Dein Fortschritt gilt nur für diese Sitzung.',7000)}}
 }
 const clock=createClock(g,evolve)
 const pause=()=>{clock(0,false);save()}
 addEventListener('pagehide',pause)
 setInterval(()=>{if(!document.hidden)save()},6000)
 $('realm').hidden=false;$('spots').hidden=true
 Object.assign($('switch'),{href:'/welt.html?frei=1',title:'Tal ohne Siedlung erkunden'})
 $('switch').setAttribute('aria-label',$('switch').title)
 let panel='',kind='',ids=[],formation='line',anchor=null,pointer=null,chosen=null,focus=null,rev=g.rev,lastUI=-1000
 if(shared&&sessionStorage.getItem('ff:newRoom')===room){panel='friends';sessionStorage.removeItem('ff:newRoom')}
 const war=campaign({jump,note,btn,row,changed(active){
  if(active){reset();panel='war'}
  update();touch()
 }})
 function reset(){
  panel='';kind='';anchor=null;pointer=null;chosen=null;ids=[];focus=null;mode='';bend=null
 }
 function close(){
  if(war.fighting){jump('field');return}
  reset();war.hide();update()
 }
 const workers=()=>g.folk.filter(o=>o.kind==='worker'&&!o.task)
 const select=(list)=>{ids=list.map(u=>u.id)}
 const target=(c,x,y)=>{
   const p=c.cast(x,y)
   if(!p)return null
   const {x:a,z:b}=local(p)
   const pt={x:a,z:b}
   return kind==='harbor'?snapHarbor(g,pt):pt
 }
 const order=()=>chosen?plan(g,kind,anchor||chosen,chosen,bend):null
 function send(command,msg=''){
   if(shared){shared.send(command,msg);return true}
   const error=execute(g,command)
   if(error)note(error)
   else {save();if(msg)note(msg,1900)}
   return !error
 }
 const header=document.querySelector('header p')
 const set=(el,v)=>{if(el.textContent!==String(v))el.textContent=v}
 function update(){
  const [rank,next]=title(g)
  set(header,(g.contest?'Reich '+(g.contest.side+1):g.tech.crown?'Kronland':g.tech.charter?'Stadtrecht':rank)+' · Tag '+(1+Math.floor(g.time/300)))
  if(shared)$('company').lastChild.textContent=shared.online?shared.online+'/4 · Einladen':'Verbinde …'
  $('combat').hidden=!g.raid
  if(g.raid){
   const keep=g.buildings.find(o=>o.kind==='keep')
   set($('combat'),'Burg '+Math.ceil(keep.hp/keep.maxHp*100)+' % · '+g.raid.foes.length+' Gegner · '+Math.max(0,300-Math.floor(g.raid.elapsed))+' s')
  }
  if(focus){
   const item=focus.enemy?rivals().find(o=>o.id===focus.id):lookup(g,focus.id)||[...g.boats,...g.wild,...g.fish].find(o=>o.id===focus.id)
   if(item&&!item.dead)focus=item
   else if(focus.id!=null)reset()
  }
  if(panel==='army'||panel==='work')ids=ids.filter(id=>g.folk.some(o=>o.id===id&&o.hp!==0))
  if(war.fighting)$('company').disabled=true
  else $('company').disabled=false
  for(const k in res)set($(k),g.stock[k])
  set($('folk'),g.folk.length)
  for(const el of $('dock').children){
    const active=(['army','sortie','war','train'].includes(panel)?'army':panel)===el.dataset.action
    el.classList.toggle('on',active)
    el.setAttribute('aria-pressed',String(active))
    el.disabled=war.fighting&&el.dataset.action!=='war'
  }
  tray.hidden=!panel
  if(!panel){if(tray.firstChild)tray.replaceChildren();return}
  let heading='',body=''
  if(panel==='build'){
   if(!kind){
    heading='Bauen'
    body=buildList(g,tab)
    for(const job of g.jobs){
     const crew=g.folk.filter(o=>o.task===job.id),leader=nearest(crew,job.a)
     const label=job.done?Math.floor(100*job.done/job.total)+' %':crew.some(o=>o.path.length)?'Unterwegs':'Warten auf Zugang'
     const gap=leader?Math.round(distance(leader,job.a)*U):0
     body+=row(btn('site-'+job.id,names[job.kind],label),btn('crew-'+job.id,'Bautrupp',gap>1000?(gap/1000).toFixed(1).replace('.',',')+' km':gap+' m'),btn('undo-'+job.id,'Abbrechen','Erstatten'))
    }
   }else{
    heading=names[kind]
    const job=order()
    body='<p>'+(job?.error||(job?(price(job.cost)||'Bauern beauftragen')+' · Tippe zum Versetzen erneut.':kind==='wall'?(anchor?'Endpunkt wählen.':'Startpunkt wählen. Zwei Punkte ergeben eine gerade Mauer.'):kind==='clear'?'Tippe auf einen Baum. Du erhältst 32 Holz.':kind==='level'?'Das Gelände wird an die Höhe der Mitte angepasst.':kind==='harbor'?'Flaches Ufer antippen. Der Steg richtet sich zum Wasser aus.':kind==='battery'?'Bauern errichten hier ein schussbereites Katapult.':'Freien Boden antippen.'))+'</p>'
    if(kind==='harbor'&&!job)body+=row(btn('bank','Zum nächsten Fischgrund'))
    if(job&&kind==='wall'){
      if(mode==='bend')body=desc(job.error||'Wähle die Mitte des Bogens. '+price(job.cost))
      body+=row(btn('bend','Biegen','',mode==='bend'?'on':''),btn('straight','Gerade','',!bend&&mode!=='bend'?'on':''))
    }
    body+=row(btn('back','Zurück'),...(anchor?[btn('restart','Neu ansetzen')]:[]),...(job?[btn('confirm','Auftrag geben','','primary',!!job.error)]:[]))
   }
  }else if(panel==='work'||panel==='army'){
   heading=panel==='work'?(ids.length===1?'Ein Bauer':ids.length+' Bauern'):ids.length===1?names[g.folk.find(u=>u.id===ids[0]).kind]:ids.length+' im Heer'
   if(panel==='work'){
     const units=g.folk.filter(u=>ids.includes(u.id))
     const count=k=>units.filter(u=>lookup(g,u.job)?.kind===k).length
     body=desc('Tippe auf Boden, einen Rohstoff oder ein Wildtier.')+row(...['food','wood','stone'].map(k=>btn('assign-'+k,res[k],count(k==='food'?'field':k)+' zugeteilt')),btn('farmer','Bauer +','35 Nahrung'))+row(btn('build','Bauen'),btn('locate','Auswahl zeigen','','',!ids.length))
   }else{
     body=armyList(g,ids,formation)+(ids.length?row(btn('locate','Auswahl zeigen')):'')
     if(mode==='aim')body=desc('Tippe auf das Ziel im goldenen Kreis.')+row(btn('disarm','Abbrechen'))
   }
  }else if(panel==='detail'){
    heading=(focus.enemy?otherName(focus)+' · ':'')+(focus.cannon?'Kanonenturm':named(focus))
    if(focus.enemy)body=desc(Math.ceil(focus.hp)+' von '+Math.ceil(focus.maxHp)+' Trefferpunkten')+row(btn('assault','Mit dem Heer angreifen','','primary'))
    else if(focus.kind==='harbor'&&focus.hp!==0)body=desc('Fischerboote suchen einen Schwarm und liefern je Fahrt 12 Nahrung ab.')+row(btn('ship','Fischerboot bauen','45 Holz','primary'),...g.boats.filter(o=>o.home===focus.id).map((o,i)=>btn('boat-'+o.id,'Boot '+(i+1),'Anzeigen')))
    else if(focus.kind==='boat')body=desc((focus.cargo?'12 Nahrung an Bord. ':focus.fish?'Beim Fischen. ':'')+'Tippe auf Wasser oder auf einen Fischschwarm.')+row(btn('port','Zum Hafen'),btn('autofish','Fischen'))
    else if(focus.kind==='fish')body=desc('Deine Fischer kehren mit dem Fang zum Hafen zurück.')+row(g.boats.length?btn('fish','Boot zuweisen'):btn('construct-harbor','Hafen bauen'))
    else if(wildlife[focus.kind])body=desc(wildlife[focus.kind].food+' Nahrung · '+(focus.kind==='lion'?'Zwei Bauern nötig':'Ein Bauer genügt'))+row(btn('hunt','Jagen','','primary'))
    else if(mode==='rally')body=desc('Tippe auf den neuen Sammelpunkt.')+row(btn('disarm','Abbrechen'))
    else if(['field','wood','stone'].includes(focus.kind))body=desc(g.folk.filter(u=>u.job===focus.id).length+' Bauern zugeteilt')+row(btn('gather','Bauer zuweisen'))
    else body=school(g,focus)||desc(({house:'Beim Bau ist ein Bauer eingezogen.',wall:'Blockiert den Weg der Angreifer.',well:'Wasser für dein Dorf'})[focus.kind]||'')+row(btn('build','Weiterbauen'))
  }else if(panel==='tech'){
   heading='Forschung';body=techTree(g,branch)
  }else if(panel==='train'){
   heading='Ausbildung';body=training(g)
  }else if(panel==='sortie'){
   heading=g.contest?'Freie Welt':g.raid?scenarios[g.raid.kind].name:'Feldzüge · '+g.victories+' Siege'
   body=g.contest?desc('Wähle ein Reich und dann ein Angriffsziel auf der Karte.')+row(...g.rival.buildings.filter(b=>b.kind==='keep').map(b=>btn('rival-'+b.id,otherName(b),b.hp?'Hauptburg':'Ruine')),btn('friends','Einladen')):battles(g,shared)
  }else if(panel==='friends'){
   heading=shared?(g.contest?'Freie Welt':'Gemeinsames Reich')+' · '+shared.online+'/4 online':'Mitspielen'
   body=creating?desc('Das Reich wird gegründet …'):company(shared)
  }else if(panel==='travel'){
   heading='Das Flusstal'
   body=row(btn('go-home','Heimat'),btn('go-all','Gesamtkarte'),btn('go-high','Hochland'),btn('bank','Fischgrund'),btn('cross','Nächste Furt'),btn('go-lake','Bergsee'))+
    row(...g.buildings.filter(b=>b.hp!==0&&['center','castle','harbor'].includes(b.kind)).map(b=>btn('inspect-'+b.id,names[b.kind])))+
    (g.contest?row(...g.rival.buildings.filter(b=>b.kind==='keep').map(b=>btn('rival-'+b.id,otherName(b),b.hp?'Hauptburg':'Ruine'))):'')
  }else if(panel==='war'){
   const content=war.content()
   heading=content.heading;body=content.body
  }
  if(tray.dataset.panel!==panel)tray.scrollTop=0
  tray.dataset.panel=panel
  tray.dataset.placing=kind?'yes':'no'
  const html='<h3>'+heading+'</h3>'+body+(war.fighting?'':'<button data-action="close" aria-label="Schließen">×</button>')
  if(tray.dataset.last!==html||!tray.firstChild){
    const sc=tray.querySelector('.rank')?.scrollTop||0,scroll=tray.scrollTop
    const expanded=tray.querySelector('details')?.open
    tray.innerHTML=html;tray.dataset.last=html;tray.scrollTop=scroll
    if(expanded&&tray.querySelector('details'))tray.querySelector('details').open=true
    const list=tray.querySelector('.rank');if(list)list.scrollTop=sc
  }
 }
 function advance(t){
  if(shared)shared.animate(t);else clock(t,true)
  if(g.rev!==rev){
   const b=g.buildings.at(-1)
   rev=g.rev;syncLandscape(g,map);save();touch()
   const k=g.finished||b.kind
   if(!all[k]&&k!=='breach'&&names[k])note(({raise:'Gelände angehoben.',cut:'Boden abgetragen.',clear:'Baum gefällt. 32 Holz erhalten.',level:'Fläche geebnet.'})[k]||names[k]+' fertig.'+(k==='house'?' Ein Bauer ist eingezogen.':''))
  }
  if(g.event&&lastEvent!==g.event.n){lastEvent=g.event.n;note(g.event.msg);save()}
  if(t-lastUI>240){lastUI=t;update()}
 }
 $('realm').onclick=async e=>{
  const action=e.target.closest('button')?.dataset.action
  if(!action)return
  hint.hidden=true
  let [a,k]=action.split('-')
  if(a==='war'&&e.target.closest('#dock'))a='sortie'
  if(a==='crown'){war.send(action.slice(6));return}
  if(war.fighting){jump('field');return}
  if(a==='close'){close();return}
  if(a!=='war')war.hide()
  if(a==='bank'||a==='cross'){
   const point=a==='bank'?watercourse():nearest(fords,g.buildings[0])
   if(!kind)reset()
   if(point)showAt(point,a==='bank'?142:265)
  }
  if(a==='rival'){
   const point=g.rival.buildings.find(o=>o.id===+k)
   const army=g.folk.filter(o=>o.kind!=='worker')
   reset()
   if(army.length){panel='army';select(army)}
   if(point)showAt(point,202)
  }
  if(a==='locate'){
    const u=g.folk.find(o=>ids.includes(o.id))
    if(u)showAt(u,95)
  }
  if(a==='home'||a==='go'){reset();jump(a==='home'?'home':k)}
  if(['build','work','army','travel','war','tech','train','sortie','friends'].includes(a)){
   const same=a===panel&&!kind&&(e.target.closest('#dock')||a==='friends')
   const crew=panel==='work'&&a==='build'?ids:[]
   reset()
   if(!same){
     ids=crew
     panel=a
     if(a==='work')select(workers())
     if(a==='army')select(g.folk.filter(o=>o.kind!=='worker'&&o.hp!==0))
     if(a==='war')war.open()

   }else war.hide()
  }
  if(a==='place'||a==='construct'){
   const crew=panel==='build'?ids:[]
   reset();ids=crew
   const req=tools[k].req
   if(req&&!g.tech[req]){panel='tech';branch=pathFor(req);note('Zuerst '+studies[req].name+' erforschen.')}
   else {panel='build';kind=k;tab=section(k)}
  }
  if(a==='tab')tab=+k
  if(a==='branch')branch=+k
  if(a==='find'){reset();panel='tech';branch=pathFor(k);note('Zuerst '+studies[k].name+' erforschen.')}
  if(a==='inspect'){
    reset();focus=lookup(g,+k)
    if(focus){
      panel='detail'
      places.inspect={x:X+focus.x*U,z:Z+focus.z*U+12,d:107,a:.17,p:.79};jump('inspect')
    }
  }
  if(a==='order')send({op:'queue',id:focus.id,k},all[k].name+' in Auftrag gegeben.')
  if(a==='refund')send({op:'refund',id:+k},'Auftrag erstattet.')
  if(a==='farmer'){
   const b=g.buildings.find(o=>o.hp!==0&&['keep','center'].includes(o.kind))
   if(b)send({op:'queue',id:b.id,k:'worker'},'Bauer wird ausgebildet.')
   else note('Baue zuerst ein Dorfzentrum.')
  }
  if(a==='assault'){
   const enemy=focus.id
   reset();panel='army';select(g.folk.filter(o=>o.kind!=='worker'))
   if(ids.length)send({op:'attack',ids,id:enemy},'Angriff befohlen.')
   else note('Bilde zuerst Truppen aus.')
  }
  if(a==='hunt'&&send({op:'hunt',id:focus.id,ids},'Jagd begonnen.'))reset()
  if(a==='ship')send({op:'ship',id:focus.id},'Fischerboot zu Wasser gelassen.')
  if(a==='fish')send({op:'fish',id:focus.id},'Fischer unterwegs.')
  if(a==='boat'||a==='port'){
    const o=a==='boat'?g.boats.find(o=>o.id===+k):lookup(g,focus.home)
    if(o){focus=o;showAt(o,89)}
  }
  if(a==='autofish'){
    const fish=nearest(g.fish,focus)
    if(fish)send({op:'sail',id:focus.id,fish:fish.id},'Fischer unterwegs.')
  }
  if(a==='trade')send({op:'trade',k},'Handel abgeschlossen.')
  if(a==='rally'||a==='aim')mode=a
  if(a==='disarm')mode=''
  if(a==='deploy'||a==='pack')send({op:'deploy',on:a==='deploy',ids},a==='deploy'?'Aufbau läuft.':'Abbau läuft.')
  if(a==='select')select(g.folk.filter(o=>o.kind!=='worker'&&o.hp!==0&&(k==='all'||o.kind===k)))
  if(a==='site'||a==='crew'){
    const job=g.jobs.find(o=>o.id===+k)
    const p=a==='site'?job?.a:g.folk.find(o=>o.task===+k)
    if(p){showAt(p,110);reset()}
  }
  if(a==='undo')send({op:'cancel',id:+k})
  if(a==='back'||a==='restart'){if(a==='back')kind='';anchor=pointer=chosen=bend=null;mode=''}
  if(a==='bend')mode='bend'
  if(a==='straight'){bend=null;mode=''}
  if(a==='confirm'&&chosen){
   if(send({op:'build',k:kind,p:anchor||chosen,b:chosen,bend,ids},'Bauauftrag erteilt.'))reset()
  }
  if(a==='form')formation=k
  if(a==='assign'&&send({op:'assign',ids,k},'Arbeit zugewiesen.'))reset()
  if(a==='gather'&&send(focus.id==null?{op:'timber',p:focus}:{op:'gather',id:focus.id},'Bauer unterwegs.'))reset()
  if(a==='raid'&&send({op:'raid',k})){reset();jump('front')}
  if(a==='front'){reset();jump('front')}
  if(a==='withdraw'){send({op:'withdraw'});reset();jump('home')}
  if(a==='copy'){
   try{await navigator.clipboard.writeText(roomURL(room));note('Einladungslink kopiert.')}
   catch{$('invite').select();note('Markierten Link kopieren.')}
  }
  if(a==='resume'&&recent())location.assign(roomURL(recent()))
  if(a==='leave')location.assign('/welt')
  if(a==='create'&&!creating){
   creating=true;update();save()
   try{await makeRoom(k==='versus')}catch(e){creating=false;note(e.message)}
  }
  update();save();touch()
 }
 function click(c,x,y,shift){
   if(war.fighting)return true
   let pt=target(c,x,y)
   if(mode==='aim'||mode==='rally'){
    if(pt&&send(mode==='aim'?{op:'fire',ids,p:pt}:{op:'rally',id:focus.id,p:pt},mode==='aim'?'Feuer!':'Sammelpunkt gesetzt.'))mode=''
    update();return true
   }
   if(kind){
    if(!pt||!inside(pt)){note('Wähle eine Stelle auf der Karte.');return true}
    if(c.d>820)showAt(pt,190)
    if(kind==='clear'){
     const tree=localTrees(g,map,pt).concat(g.trees.filter(o=>!o.cut&&o.orchard)).map(o=>{
       const [tx,ty,d]=project(c,g,o,o.h*.45)
       return {o,dist:d>0?Math.hypot(tx-x,ty-y):Infinity}
     }).sort((a,b)=>a.dist-b.dist)[0]
     if(tree&&tree.dist<35){pt.x=tree.o.x;pt.z=tree.o.z}
    }
    pointer=pt
    if(mode==='bend'){bend=pt;mode=''}
    else if(kind==='wall'&&!anchor)anchor=pt
    else chosen=pt
    update();return true
   }
   if(!pt||!inside(pt))return false
   if(c.d>790){
    if(ids.length){send({op:'move',ids,p:pt,k:formation},'Unterwegs.');return true}
    showAt(pt,260);return true
   }
   function pick(list,dy,limit){
    let best,d=Infinity
    for(const o of list){
      if(o.cut)continue
      const [a,b,z]=project(c,g,o,dy(o)),r=Math.max(limit,(radius[o.kind]||.87)*U*c.focal/z)
      const dd=Math.hypot(a-x,b-y)
      if(z>0&&dd<r&&dd<d){best=o;d=dd}
    }
    return best
   }
   const height=o=>({keep:4,castle:4,center:2,house:2,tower:4,mill:2,academy:3,forge:2,stable:2,workshop:2,barracks:2,church:4,range:1,wonder:5,harbor:1,field:0}[o.kind]??1)
   const enemy=pick(g.raid?.foes||rivals(),height,13)
   if(enemy&&panel==='army'&&ids.length){send({op:'attack',ids,id:enemy.id},'Angriff!');return true}
   const fish=pick(g.fish,()=>.13,18),boat=pick(g.boats,()=>.74,16)
   if(focus?.kind==='boat'&&!focus.enemy&&!boat&&(fish||g.wet(pt.x,pt.z))){
    send({op:'sail',id:focus.id,...(fish?{fish:fish.id}:{p:pt})},fish?'Fischer unterwegs.':'Kurs gesetzt.');return true
   }
   const animal=pick(g.wild.filter(o=>!o.dead),()=>1,13)
   if(animal&&panel==='work'){send({op:'hunt',id:animal.id,ids},'Jagd begonnen.');return true}
   const u=pick(g.folk.filter(o=>o.hp!==0),()=>1,13)
   if(u){
     if(u.task){reset();panel='build'}
     else {
       const old=ids
       const group=shift&&panel===(u.kind==='worker'?'work':'army')
       reset();panel=u.kind==='worker'?'work':'army'
       ids=group?(old.includes(u.id)?old.filter(i=>i!==u.id):old.concat(u.id)):[u.id]
     }
   }else{
     const obj=(g.contest&&enemy)||boat||pick(g.buildings.filter(o=>o.hp!==0),height,10)||animal||fish||pick(g.sites,()=>.6,11)||pick(g.trees,o=>o.h*.45,12)||pick(localTrees(g,map,pt),o=>o.h*.45,10)
     if(ids.length&&(!obj||!Object.values(all).some(t=>t.at===obj.kind))&&!obj?.enemy){
      const site=panel==='work'&&['field','wood','stone'].includes(obj?.kind)?obj:null
      send(site&&site.id==null?{op:'timber',ids,p:site}:{op:'move',ids,p:pt,k:formation,id:site?.id},site?'Arbeit zugewiesen.':'Unterwegs.')
     }else if(obj){
       reset();focus=obj;panel='detail'
     }else{
       if(panel){close();return true}
       return false
     }
   }
   war.hide();update();return true
 }
 function hover(c,x,y){if(kind&&!chosen){pointer=target(c,x,y);touch()}}
 function overlay(c){

   if(marks.width!==c.w||marks.height!==c.h){marks.width=c.w;marks.height=c.h}
   ctx.clearRect(0,0,c.w,c.h)
   if(c.d>420){
    for(const o of [...g.buildings,...g.folk,...rivals(),...g.boats,...g.jobs.map(j=>j.a)]){
     if(o.hp===0)continue
     const [a,b,d]=project(c,g,o,1)
     if(d<1)continue
     const r=['castle','center','keep'].includes(o.kind)?4:1.75
     ctx.fillStyle=o.enemy?'#ff785f':'#9ddaff';ctx.strokeStyle='#191515';ctx.lineWidth=1.5
     ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.stroke();ctx.fill()
    }
   }
   if(c.d>820)return
   const line=(pts,col,width=1,fill='')=>{
    ctx.beginPath()
    for(const p of pts){
      const [x,y,z]=project(c,g,p,.16)
      if(z<=0)return
      ctx.lineTo(x,y)
    }
    ctx.lineWidth=width;ctx.strokeStyle=col
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    ctx.stroke()
   }
   const ring=(u,r,col)=>line(Array.from({length:25},(_,i)=>({x:u.x+Math.sin(i*Math.PI/12)*r,z:u.z+Math.cos(i*Math.PI/12)*r})),col,1.8)
   const square=(p,r)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({x:p.x+a*r,z:p.z+b*r}))
   for(const u of g.folk)if(ids.includes(u.id))ring(u,.84,'#ffec92')
   if(focus)ring(focus,radius[focus.kind]||1,'#ffec92')
   if(war.battle)for(const u of war.battle.units)if(u.hp>0){
    const p={x:(field.x-X)/U+u.x,z:(field.z-Z)/U+u.z}
    const [x,y,d]=project(c,g,p,2.1)
    if(d>0){
     ctx.fillStyle='#192124';ctx.fillRect(x-9,y,18,4)
     ctx.fillStyle=u.team?'#ff8b79':'#8bd6ff';ctx.fillRect(x-8,y+1,16*u.hp/100,2)
    }
   }
   for(const u of g.folk)if(ids.includes(u.id)&&engine(u.kind))ring(u,reach(g,u),'#ffdf82')
   if(focus&&!focus.enemy&&['tower','castle','keep'].includes(focus.kind))ring(focus,reach(g,focus),'#ffdf82')
   if(focus?.kind==='monument')ring(focus,25,'#ffdf82')
   if(panel==='work'||focus?.kind==='boat')for(const o of g.fish)if(distance(o,local(c))<100)ring(o,1.9,'#a4f6f7')
   for(const u of g.folk)if(ids.includes(u.id)&&u.path.length)line([u,...u.path],'#ffe8a6bb',1.5)
   if(focus?.rally){line([focus,focus.rally],'#ffea94',2);ring(focus.rally,.86,'#fff')}
   for(const u of [...g.buildings,...g.folk,...g.boats,...(g.raid?.foes||rivals())]){
    if((u.hp==null||u.hp===0||u.hp===u.maxHp&&!u.enemy&&!ids.includes(u.id))&&!u.setup&&!g.queue.some(q=>q.at===u.id))continue
    const [x,y,z]=project(c,g,u,({tower:10,keep:15,camp:9,church:12,treb:6}[u.kind]|| (radius[u.kind]?7:2.6)))
    if(z<=0)continue
    const q=g.queue.find(q=>q.at===u.id)
    ctx.fillStyle='#192124';ctx.fillRect(x-14,y,28,5)
    ctx.fillStyle=q||u.setup?'#ffcd75':u.enemy?'#ff897a':'#83d3b1'
    ctx.fillRect(x-13,y+1,26*(q?1-q.left/(q.duration||all[q.k].seconds):u.setup?1-u.setup/(u.kind==='treb'?3.5:1.75):u.hp/u.maxHp),3)
   }
   for(const j of g.jobs){
    if(j.done===0)line(square(j.a,radius[j.kind]||1.7),'#fff1c8cc',1.8,'#458ac42e')
    if(panel==='build'&&!kind){
     const leader=g.folk.find(o=>o.task===j.id&&o.path.length)
     if(leader)line([leader,...leader.path],'#ffda82ad',1.5)
    }
   }
   if(!kind)return
   const p=chosen||pointer
   // The plot is the pointer's actual point on the terrain, without cell
   // snapping. The outline shows the footprint, not an artificial build zone.
   if(anchor)ring(anchor,.9,'#ffec92')
   if(!p)return
   const job=plan(g,kind,anchor||p,p,bend)
   const color=job.error?'#ff6957':'#9affc4'
   if(['raise','cut','level'].includes(kind))ring(p,4.7,color)
   if(kind==='wall'&&anchor)line([anchor,...job.parts,p],color,5)
   for(const b of job.parts)line(square(b,kind==='wall'?.56:radius[kind]||1.7),color,1.7,color+'5c')
 }
 return {g,advance,overlay,pause,click,hover,close,get battle(){return war.battle}}
}
