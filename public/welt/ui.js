const icons={
 book:'<path d="M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
 wheat:'<path d="M3 21 17 7m-6 6Q3 13 6 6q6 2 5 7zm-4 4q-7 0-5-7 5 1 5 7zm4-4q7 1 7 6-7 3-7-6zm4-4q6 0 7 5-6 2-7-5zm0 0q-1-7 7-7 0 7-7 7Z"/>',
 rock:'<path d="m3 17 2-8 7-6 7 4 3 10-10 4Zm2-8 7 3 7-5m-7 5v9"/>',
 people:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2zM16 4a4 4 0 0 1 0 8m2 2q5 1 4 7h-3"/>',
 fort:'<path d="M3 21V10L2 8V3h4v4h4V3h4v4h4V3h4v5l-1 2v11h-6v-5a3 3 0 1 0-6 0v5zM4 11h16"/>',
 hammer:'<path d="M13 11 5 21l-3-3 10-8m-5-5 5-3 10 8-4 5L8 5Zm9 8 4-5"/>',
 shield:'<path d="M12 2 3 6v6q1 7 9 10 8-3 9-10V6zM12 3v18"/>',
 swords:'<path d="M3 3l5 1 12 16m-6-2 6-5M3 3l1 5 12 9m-6-2-6 6m-1-8 7 6m4-10 4-5 4-1-1 5-4 4"/>',
 question:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-2 1-2 1.7-2 3m0 3h.01"/>',
 expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
 eye:'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 door:'<path d="M6 20V8a6 6 0 0 1 12 0v12M4 20h16M9 8v12m6-12v12m-3-7h.01"/>',
 river:'<path d="M2 9 8 3l4 4 3-3 7 6M2 11h11q6 1-2 3t-3 4l9 3m-9-6q-8 1-4 5m16-9h2"/>',
 map:'<path d="M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
 lake:'<path d="M2 14 9 4l5 8 3-5 5 7M3 17q2-2 4 0t5 0 5 0 4 0M6 21q2-2 4 0t5 0 4 0"/>',
 mountain:'<path d="m2 20 8-16 5 10 3-5 5 11Z M7 11l3 2 2-2 2 1m1 2 3 6"/>',
 tree:'<path d="M9 3 3 11h3l-5 6h16l-5-6h3zM9 17v4m7-16 4 6h-2l4 6h-3m-2 1v3"/>',
 water:'<path d="M2 8q2-2 5 0t5 0 5 0 5 0M2 13q2-2 5 0t5 0 5 0 5 0M2 18q2-2 5 0t5 0 5 0 5 0"/>',
 ccw:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
 cw:'<path d="M20 10a8 8 0 1 0-1 7m1-13v6h-6"/>',
 tilt:'<path d="m2 14 10-5 10 5-10 5zM4 10l8-5 8 5m-8 3v2"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',x:'<path d="M5 5l14 14m0-14L5 19"/>'
}
export const $=id=>document.getElementById(id)
for(const el of document.querySelectorAll('[data-icon]')){
 el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[el.dataset.icon]+'</svg>')
}
export const spots=[...document.querySelectorAll('[data-place]')]
export function hud(cam,name,g){
 const ctx=$('marker').getContext('2d')
 ctx.clearRect(0,0,390,260)
 if(g)for(const o of [...g.buildings,...(g.rival?.buildings||[]),...g.boats]){
   if(o.hp===0||!["center","keep","castle","harbor","boat","wonder"].includes(o.kind))continue
   const x=(4892+o.x*2.6)*390/9216,z=(3392+o.z*2.6)*260/6144,r=o.kind==="keep"?7:4
   ctx.fillStyle=o.enemy?"#ed7352":"#a2dbff";ctx.strokeStyle="#171716";ctx.lineWidth=2.5
   ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.stroke();ctx.fill()
 }
 if(g){
  const marks=new Set(),hits=new Set()
  for(const u of [...g.folk,...(g.rival?.folk||g.raid?.foes||[])]){
   if(u.hp===0||u.kind==='worker')continue
   const x=(4892+u.x*2.6)*390/9216,z=(3392+u.z*2.6)*260/6144
   const key=Math.floor(x/4)+128*Math.floor(z/4)+(u.enemy?16384:0)
   if(g.time-u.flash<1&&!hits.has(key)){
    hits.add(key)
    ctx.strokeStyle='#ffae63';ctx.lineWidth=2
    ctx.beginPath();ctx.arc(x,z,7+7*(g.time-u.flash),0,Math.PI*2);ctx.stroke()
   }
   if(marks.has(key))continue
   marks.add(key)
   ctx.fillStyle=u.enemy?'#ff7c68':'#a2dbff'
   ctx.fillRect(x-2,z-2,4,4)
  }
 }
 const x=cam.x*390/9216,z=cam.z*260/6144
 ctx.save();ctx.translate(x,z);ctx.rotate(cam.a)
 ctx.strokeStyle='#19160c';ctx.lineWidth=4
 ctx.fillStyle='#ffdb88'
 ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(-8,8);ctx.lineTo(0,5);ctx.lineTo(8,8);ctx.closePath();ctx.stroke();ctx.fill()
 ctx.strokeStyle='#fff9e2';ctx.lineWidth=2
 ctx.beginPath();ctx.arc(0,0,18,0,2*Math.PI);ctx.stroke();ctx.restore()
 $('needle').style.transform='rotate('+(-cam.a)+'rad)'
 for(const el of spots)el.setAttribute('aria-pressed',String(el.dataset.place===name))
 const w=Math.round(cam.w*cam.range/cam.focal)
 $('altitude').textContent=Math.round(cam.top)+' m ü. M.'
 $('bar').textContent=w>999?(w/1000).toFixed(1).replace('.',',')+' km':w+' m'
}


