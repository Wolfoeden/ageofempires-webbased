const tactics=['Sturm','Schildwall','Flanke']
export function campaign({jump,note,btn,row,changed}){
 const storage='ff:tal:field:1'
 let key,state,visible=false,pending=false,queued=null,timer,error='',moveAt=0,period=480
 const fighting=()=>!!state?.battle
 const payload=action=>{
  const [op,...rest]=action.split('-'),arg=rest.join('-')
  return JSON.stringify({act:'crown',key,op,target:arg,stance:Number(arg)})
 }
 function hide(){
  visible=false
  if(!fighting()){
   clearTimeout(timer)
   if(queued==='ready')queued=null
   if(state?.ready||pending)send('leave')
  }
 }
 async function send(action='watch'){
  if(pending){if(action!=='watch')queued=action;return}
  clearTimeout(timer)
  const start=performance.now()
  pending=true
  try{
   if(!key){
    key=localStorage.getItem(storage)||crypto.randomUUID()
    localStorage.setItem(storage,key)
   }
   const r=await fetch('/api/match',{method:'POST',headers:{'Content-Type':'application/json'},body:payload(action),signal:AbortSignal.timeout(8500)})
   const answer=await r.json()
   if(!r.ok||!answer.me)throw Error(answer.error||'Feldzug nicht erreichbar.')
   const started=!fighting()&&answer.battle
   const ended=fighting()&&!answer.battle
   if(started){jump('field');visible=true}
   if(ended)note(answer.result,5500)
   if(answer.message)note(answer.message)
   const prev=state?.battle
   state=answer;error=''
   if(answer.battle){
    const received=performance.now()
    if(prev&&action==='watch')period=Math.max(350,Math.min(1200,.65*period+.35*(received-moveAt)))
    moveAt=received
    for(const u of answer.battle.units){
     const old=prev?.units.find(v=>v.id===u.id)
     u.fromX=old?.x??u.x;u.fromZ=old?.z??u.z;u.toX=u.x;u.toZ=u.z
    }
   }
   if(!visible&&answer.ready)queued='leave'
   changed(!!started)
  }catch{
   error='Keine Verbindung zur Liga. Neuer Versuch in wenigen Sekunden.'
   changed(false)
  }finally{
   pending=false
   if(queued){
     const op=queued;queued=null
     if(visible||op==='leave'||fighting())send(op)
   }else if(visible||fighting())timer=setTimeout(()=>send(),error?3200:fighting()?Math.max(110,460-(performance.now()-start)):state?.ready?2200:4000)
  }
 }
 function content(){
  if(!state)return {heading:'Feldzug',body:'<p>'+(error||'Die Talgarde ruft die Banner zusammen …')+'</p>'}
  const {me,battle:b,online,top,lock,ready,result}=state
  let body=error?'<p>'+error+'</p>':''
  if(b){
   const hp=[0,1].map(s=>b.units.reduce((n,u)=>n+(u.team===s?u.hp:0),0))
   body+='<div class="score"><span>Du · '+hp[0]+'</span><span>'+tactics[b.enemy]+' · '+hp[1]+'</span></div><div class="duel"><span style="width:'+100*hp[0]/(hp[0]+hp[1])+'%"></span></div>'
   body+='<p>'+(b.approach>0?'Feindkontakt in '+b.approach+' s':b.cooldown?'Wechsel in '+b.cooldown+' s':'Befehl bereit')+' · Blau ist dein Heer.</p>'
   body+=row(...tactics.map((name,i)=>btn('crown-order-'+i,name,'schlägt '+tactics[(i+2)%3],i===b.stance?'on':'',b.cooldown>0||i===b.stance)))
   return {heading:'Gegen '+b.foe+' · '+b.seconds+' s',body}
  }
  body+='<p>'+me.name+' · '+me.w+' Siege · '+me.l+' Niederlagen</p>'
  if(result)body+='<p>'+result+'</p>'
  if(lock)body+='<p>Waffenruhe für '+lock+' s</p>'
  else {
   body+='<p>'+(ready?'Andere können dich jetzt angreifen. Die Schlacht startet automatisch.':'10 gegen 10 · Nur wer sich kampfbereit meldet, kann angegriffen werden. Dein Dorf bleibt geschützt.')+'</p>'
   body+=row(btn(ready?'crown-leave':'crown-ready',ready?'Zurückziehen':'Kampfbereit melden','','primary'))
  }
  body+='<p>'+(online.length?'Kampfbereite Rivalen':'Gerade ist kein Rivale kampfbereit.')+'</p>'
  if(!online.length)body+='<p class="small">Öffne Feldzug mit einem Freund auf zwei Geräten über denselben Spiellink.</p>'
  if(online.length)body+='<div class="rank">'+online.map(o=>'<div class="score"><span>'+o.name+' · '+o.rank+'</span>'+(ready?btn('crown-attack-'+o.id,'Angreifen'):'')+'</div>').join('')+'</div>'
  if(top.length)body+='<details '+(content.expanded?'open':'')+'><summary>Rangliste</summary><div class="rank">'+top.map((o,i)=>'<div class="score">'+(i+1)+'. '+o.name+'<span>'+o.rank+' · '+o.points+'</span></div>').join('')+'</div></details>'
  return {heading:me.rank+' · '+me.points+' Punkte',body}
 }
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&visible&&!fighting())send('leave')
   if(!document.hidden&&(visible||fighting()))send()
 })
 addEventListener('pagehide',()=>{
  if(key&&!fighting()&&(state?.ready||pending))navigator.sendBeacon('/api/match',new Blob([payload('leave')],{type:'application/json'}))
 })
 return {
  send,hide,content,open(){visible=true;send()},
  get fighting(){return fighting()},
  get battle(){
   const b=state?.battle
   if(b){
    const phase=(performance.now()-moveAt)/period
    const t=phase<.84?phase:1-.16*Math.exp((.84-phase)/.16)
    for(const u of b.units){
     u.x=u.fromX+(u.toX-u.fromX)*t;u.z=u.fromZ+(u.toZ-u.fromZ)*t
    }
   }
   return b
  }
 }
}

