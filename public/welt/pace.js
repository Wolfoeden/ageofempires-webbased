// Adapt to sustained late animation frames. Quality changes are deliberately
// rare: changing a canvas size reallocates all of its backing attachments.
export function governor(start=0){
 let tier=start,late=0,good=0,hold=0
 return function sample(ms){
   if(ms<=0||ms>=450)return tier
   if(hold>0){hold-=ms;return tier}
   late=ms>21?late+Math.min(ms,65):Math.max(0,late-ms*.6)
   good=ms<18.6?good+ms:Math.max(0,good-ms*6)
   if(late>=185&&tier<3){
    tier++;late=good=0;hold=480
   }else if(good>5600&&tier>0){
    tier--;late=good=0;hold=2500
   }
   return tier
 }
}
export function frameSize(w,h,dpr,tier){
 const pixels=[1590000,1060000,710000,445000][tier]
 const scale=Math.min(Math.sqrt(pixels/(w*h)),Math.min(1.48,Math.max(1,dpr))*[1,.88,.72,.58][tier])
 return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))]
}
