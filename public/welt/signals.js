// Short-lived contact cues follow the simulation clock. The command marker
// uses wall time so it responds immediately, even while a room is syncing.
export function battleMarks(ctx,c,g,project,signal,ids){
 const selected=new Set(ids)
 const foes=g.raid?.foes||g.rival?.folk||[]
 const point=(o,h=1)=>project(c,g,o,h)
 function circle(x,y,r,color,width=1.6){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath()
  ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke()
 }
 ctx.save()
 const age=signal?(performance.now()-signal.at)/760:1
 if(age<1){
  const [x,y,z]=point(signal.point,.35)
  if(z>0){
   ctx.globalAlpha=Math.min(1,(1-age)*2.1)
   const ink=signal.attack?'#ff8b67':'#e6fbae'
   circle(x,y,6+age*18,'#211b18ad',4)
   circle(x,y,6+age*18,ink,2)
   circle(x,y,3,ink,3)
   ctx.globalAlpha=1
  }
 }
 if(g.folk.length+foes.length>350){ctx.restore();return}
 if(c.d>820){
  for(const u of g.folk)if(selected.has(u.id)){
   const [x,y,d]=point(u)
   if(d>0)circle(x,y,5,'#ffec92')
  }
  ctx.restore();return
 }
 const targets=new Set()
 for(const u of g.folk)if(selected.has(u.id)){
  const mark=u.target??u.striking
  if(mark!=null)targets.add(mark)
 }
 for(const u of [...foes,...g.folk,...(g.rival?.buildings||[]),...(g.rival?.boats||[])]){
  if(u.hp===0)continue
  if(targets.has(u.id)){
   const [x,y,d]=point(u,.2)
   if(d>0){
    const r=Math.max(8,Math.min(42,2.7*c.focal/d))
    circle(x,y,r,'#491915',3.3);circle(x,y,r,'#ff7559',1.8)
   }
  }
  const elapsed=g.time-(u.flashCue??u.flash)
  if(!(elapsed>=0&&elapsed<.42))continue
  const [x,y,d]=point(u,u.kind==='knight'||u.kind==='rider'?1.9:1.28)
  if(d<1||x<-30||x>c.w+30||y<-30||y>c.h+30)continue
  // Small directional flecks at the impact, with gravity, never a full
  // screen flash. Scaled down at strategic zoom.
  const scale=Math.min(1.7,Math.max(.5,c.focal/d*.22))
  ctx.globalAlpha=1-elapsed/.42
  for(let i=0;i<5;i++){
   const a=u.id*2.7+i*2.4,v=scale*(25+(i*19)%45)
   const dx=Math.cos(a)*v,dy=-Math.abs(Math.sin(a))*v
   const px=x+dx*elapsed,py=y+dy*elapsed+elapsed*elapsed*111*scale
   ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+dx*.078,py+dy*.078)
   ctx.strokeStyle=i%2?'#fff5cd':'#ffc35e';ctx.lineWidth=1.9;ctx.stroke()
  }
  ctx.globalAlpha=1
 }
 ctx.restore()
}
