const marks={
 menu:'M3 5H21M3 12H21M3 19H21',
 close:'M5 5L19 19M19 5L5 19',
 food:'M4 21L18 6M16 9Q14 2 21 2Q22 8 16 9ZM11 14Q6 10 10 6Q14 9 11 14ZM11 14Q16 10 20 13Q18 17 11 14ZM7 18Q2 16 5 11Q9 13 7 18ZM7 18Q10 15 15 18Q12 22 7 18Z',
 wood:'M5 12L15 3C19 1 24 6 20 10L11 19M11 16C11 22 2 21 2 15S11 10 11 16ZM6 15L7 16M11 11L17 6M13 14L18 9',
 stone:'M2 17L6 7L13 3L19 6L22 15L16 20L5 20ZM2 17L10 15L16 20M6 7L13 9L19 6M13 9L10 15',
 people:'M15 20V18C15 12 3 12 3 18V20ZM12 7A3.5 3.5 0 1 1 5 7A3.5 3.5 0 1 1 12 7M16 4Q22 7 16 11M17 14Q22 14 22 20H19',
 pause:'M7 5V19M15 5V19M9 5V19M17 5V19',
 play:'M6 4V20L20 12Z',plus:'M4 12H20M12 4V20',minus:'M4 12H20',
 rot:'M4 12A8 8 0 1 0 6 6L3 9M3 4V9H9M12 7L15 15L12 14L9 15Z',
 home:'M2 11L12 2L22 11M5 9V21H10V14H14V21H19V9',
 select:'M4 3L20 13L13 14L10 21Z',
 build:'M14 4L20 10L17 13L11 7L6 8L4 6L8 3ZM12 9L2 19L5 22L15 12M18 13L21 10L23 12L20 15Z',
 wall:'M2 20V5H6V9H10V5H14V9H18V5H22V20ZM2 12H22M2 16H22M8 12V16M16 12V16M12 16V20M4 16V20M20 16V20',
 earth:'M18 10L15 7L16 3L22 4L21 9ZM16.5 8.5L9 16M7 12L13 18L9 21L2 22L3 15Z',
 army:'M4 3L8 4L19 17L16 19L4 8ZM14 20L20 14M18 18L21 21M15 8L19 4L22 3L21 8L18 11M11 15L6 20L4 18L9 13M3 15L9 21M6 18L3 21',
 house:'M2 11L12 3L22 11M5 9V21H19V9M9 21V13H15V21',
 tower:'M5 21L7 10L4 8V3H7V6H10V3H14V6H17V3H20V8L17 10L19 21ZM7 10H17M12 14V17',
 field:'M2 14L11 8L22 12L13 19ZM6 11L17 16M10 9L20 14M3 18L12 22L21 16',
 raise:'M2 20L8 13H16L22 20M12 12V2M7 7L12 2L17 7',
 cut:'M2 14L8 20H16L22 14M12 13V3M7 8L12 13L17 8',
 level:'M2 17H22M4 12H20M12 9V2M8 5L12 9L16 5',
 clear:'M3 15L10 3L16 15ZM10 15V21M18 14L22 18M22 14L18 18',
 line:'M2 8H5V11H2ZM10 8H13V11H10ZM18 8H21V11H18ZM2 16H22',
 block:'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z',
 wedge:'M2 18L12 4L22 18L12 12Z',
 stop:'M5 5H19V19H5Z'
}
export const icon=k=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+marks[k]+'"/></svg>'
export const button=(act,ic,name,extra='')=>'<button data-act="'+act+'">'+icon(ic)+name+(extra?'<small>'+extra+'</small>':'')+'</button>'
export const costText=cost=>Object.entries(cost).map(([k,v])=>v+' '+(k==='wood'?'Holz':'Stein')).join(' · ')
export const $=id=>document.getElementById(id)
export function init(){
 for(const b of document.querySelectorAll('[data-i]'))b.innerHTML=icon(b.dataset.i)
 $('stores').innerHTML=['food','wood','stone','people'].map((k,i)=>'<div title="'+['Nahrung','Holz','Stein','Einwohner'][i]+'">'+icon(k)+'<span id="'+k+'"></span></div>').join('')
 $('bar').innerHTML=[['select','Auswahl'],['build','Bauen'],['wall','Mauer'],['earth','Gelände'],['army','Heer']].map(([id,l])=>button(id,id,l)).join('')
}
let timeout
export function tell(t){
 clearTimeout(timeout);$('toast').hidden=!t;$('toast').textContent=t
 timeout=setTimeout(()=>$('toast').hidden=true,2450)
}
