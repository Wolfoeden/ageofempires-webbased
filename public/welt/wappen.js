// Painted inventory signs. Individual pieces share a metal, leather and
// vellum palette so that the silhouettes also read at small touch sizes.
const gold='#ecc36e',edge='#fff0bb',dark='#241817',oak='#935035',ice='#d4e4eb',steel='#6a8498',night='#263d58',rust='#a13626',paper='#e9cf95'
const path=(d,c='none',s=dark,w=1.5)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const line=(d,c=dark,w=1.3)=>path(d,'none',c,w)
const ring=(x,y,r,c,s=dark)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="1.25"/>'
const tool=path('M18 14 42 39 36 44 14 18Z',oak)+line('M17 17 39 41',gold,2)+path('M6 17 15 7 28 11 25 17 21 17 11 24Z',steel)+line('M7 17 16 8 25 11',ice,2)
const pages=path('M4 10Q14 7 24 14Q34 7 44 10L45 37Q35 34 24 41Q14 34 3 37Z',rust)+path('M6 8Q16 7 24 13Q32 7 42 8V33Q34 32 24 38Q14 32 6 33Z',paper)+line('M7 9Q14 8 23 14M25 14Q34 8 41 9',edge,2)+line('M24 13V37M10 15l9 2m-9 3 9 2m-9 3 8 2m11-10 9-2m-9 7 9-2m-9 7 8-2',oak)+path('M29 11l5-2v17l-3-3-2 4Z',rust,'none')
const shield=path('M7 10Q18 10 24 4Q30 10 41 10Q42 35 24 44Q6 35 7 10Z',gold)+path('M10 13Q18 12 24 8Q30 12 38 13Q37 33 24 40Q11 33 10 13Z',night)+path('M24 9V39Q12 32 11 14Q19 13 24 9Z','#436b99','none')+path('M14 18 21 21 24 14 27 21 34 18 31 27H17Z',gold)+line('M18 30H30M8 11Q16 11 24 5',edge,1.8)
const wheat=path('M11 45 34 11',gold,gold,3)+Array.from({length:4},(_,i)=>'<g transform="translate('+(-4*i)+' '+(6*i)+')">'+path('M32 17Q23 15 26 5Q33 9 32 17Z',gold)+path('M32 17Q37 9 44 13Q39 20 32 17Z','#cb8736')+line('M28 9l2 5m5 1 5-2',edge)+'</g>').join('')+path('M33 12Q33 4 41 2Q40 10 33 12Z',edge)+line('M17 35Q8 31 5 21M14 39Q27 40 33 34','#a7b86d',3)
const atlas=path('M6 10 17 5 30 10 42 5 45 37 31 43 18 38 3 43Z',paper)+path('M17 6 30 11 31 42 18 37Z','#c59358','none')+line('M6 29 14 25 19 29 25 22 32 25 42 19','#367b92',3)+line('M9 19l4-7 3 6m5 1 3-5 4 5m-8 13 5 2',oak)+ring(35,32,8,night,gold)+path('M32 36 37 25 38 35 35 33Z',edge,'none')+line('M6 11 17 6 30 11 41 6',edge,1.8)
const house=path('M7 22H40V41H7Z',paper)+path('M3 23 18 7H33L45 23Z',rust)+path('M4 23 18 7 30 23Z','#e7c589')+line('M18 10V40M7 24H40M8 37H40M28 23V40',oak,2.4)+path('M14 40V29H21V40M31 27H37V33H31Z',dark)+line('M20 9H33L43 22','#f78549',2)
const tower=path('M9 42 11 21 8 18V10H14V14H20V10H27V14H33V10H39V18L36 21 38 42Z','#a99c83')+path('M11 41 13 21H25V41Z','#e0cfac','none')+line('M11 20H36M12 32H37M14 26H21M29 27H37M22 24V28M32 35V39',oak)+path('M19 42V35Q24 29 29 35V42Z',dark)+line('M10 11V17H37M14 23V30',edge,1.6)
const boat=path('M4 30Q24 36 44 28L36 39H12Z',oak)+line('M24 5V35M9 34H39',gold,2)+path('M21 7 8 27 21 25ZM27 9Q38 15 40 25L27 27Z',edge)+path('M28 12Q34 16 37 23L32 24Z',rust,'none')+line('M4 42q5-4 10 0t10 0t10 0t10 0','#82c2d0',2.4)
const engine=path('M5 32H43V37H5ZM9 31 19 14H24L33 32Z',oak)+line('M8 31 36 10',dark,6)+line('M8 31 36 10',gold,3)+ring(37,9,6,steel)+ring(12,37,6,oak)+ring(36,37,6,oak)+ring(12,37,2,gold)+ring(36,37,2,gold)
const icons={build:'<g transform="translate(48) scale(-1 1)">'+tool+'</g>'+tool,tech:pages,work:wheat,army:shield,travel:atlas,house,center:house,harbor:boat,battery:engine,field:wheat,tower,castle:tower,wall:tower,barracks:shield,forge:tool,range:shield,stable:house,monument:tower,wonder:tower,workshop:engine,church:house,academy:pages}
icons.hospital=house+line('M24 24V38M17 31H31',rust,4)
icons.mine=path('M3 42L7 24L19 7H33L45 31V42Z',steel)+path('M15 42V25H33V42',dark)+line('M12 42V23H36V42M9 22H39',oak,4)+line('M17 44L21 33M30 44L26 33',paper,2)
icons.sawmill=house+ring(16,35,7,oak)+ring(30,35,7,oak)+ring(23,24,7,oak)+ring(23,24,3,gold)
icons.depot=house+path('M12 30H23V42H12ZM25 30H36V42H25Z',oak)+line('M13 31L22 41M26 31L35 41',gold)
icons.mill=house+line('M8 5L39 35M39 5L8 35',dark,5)+line('M8 5L39 35M39 5L8 35',paper,2)
icons.stall=house+path('M5 15H39L44 25H2Z',rust)+line('M12 16L10 24M22 16V24M32 16L34 24',paper,4)
icons.bridge=path('M4 35V19Q24 6 44 19V35H36C36 17 12 17 12 35Z',paper)+line('M4 18Q24 4 44 18M6 17V10M42 17V10M13 14V7M35 14V7M24 13V5',oak,2.4)+line('M4 37q5 3 10 0t10 0t10 0t10 0M12 42q5 3 10 0t10 0','#8fc7d5',2.4)
icons.center=house+line('M21 7V2H32L28 5H21',gold,2)
icons.castle='<g transform="translate(1 11) scale(.66)">'+tower+'</g><g transform="translate(17 11) scale(.66)">'+tower+'</g><g transform="translate(7 -2) scale(.72)">'+tower+'</g>'
icons.wonder=icons.castle+path('M20 6 24 0 29 6Z',gold)
icons.monument=path('M20 11 24 3 28 11 31 35H17ZM11 35H37V41H11Z',paper)+line('M24 7V31',edge,2)
icons.wall='<g transform="translate(1 16) scale(.54)">'+tower+'</g><g transform="translate(19 16) scale(.54)">'+tower+'</g>'
icons.church=house+line('M17 3V16M12 7H22',gold,3)
icons.range=ring(24,23,17,paper)+ring(24,23,12,rust)+ring(24,23,7,paper)+ring(24,23,3,rust)+line('M24 23 43 4M40 7V3M40 7H44',dark,2)
export const sign=k=>icons[k]?'<svg aria-hidden="true" class="sign" viewBox="0 0 48 48" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>':''
