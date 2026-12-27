;(function(){
'use strict'
const snow=15,coal=0,sea=322,blue=1,sky=212,red=4,wine=320,gold=191,cream=19,green=288
function parapet({p,b,t},trim){
 for(const z of [1,9])for(const x of [2,8])p(snow,x,z,0,6,2)
 for(const x of [1,3,5,7,9,11,13])p(snow,x,3,0,2,6)
 for(const x of [1,13]){
  p(trim,x,2,1,2,8);t(cream,x,4,2,2,4)
  for(const z of [2,8]){b(trim,x,z,2,2,2);t(gold,x,z,5,2,2)}
 }
 for(const x of [3,7,9]){
  const w=x===7?2:4
  p(trim,x,1,1,w,2);t(cream,x,1,2,w,2)
  p(trim,x,9,1,w,2);t(snow,x,9,2,w,2)
 }
}
StreetKits.add({kind:'roof',id:'letter',name:'爱心来信',version:1,title:'明日邮局',c:4,
 story:'给未来的自己寄一张照片。屋顶那枚红心是它的邮戳。',
 make(k){
  const {b,p,t}=k
  parapet(k,green)
  for(const x of [3,5,7,9,11])p(green,x,3,1,2,6)
  for(const z of [3,7])for(const x of [3,9])b(cream,x,z,2,x===3?6:4,2)
  for(const x of [3,5,7,9,11])p(gold,x,3,5,2,6)
  // A pixel heart in relief, stepped between a pair of airmail stripes.
  for(const [i,w] of [2,4,6,6].entries()){
   const y=6+3*i
   for(const x of [3,12])b(i%2?sea:red,x,4,y,1,4)
   for(const x of [4,8])b(snow,x,4,y,4,2)
   const n=4-w/2
   b(snow,4,6,y,n,2);b(snow,12-n,6,y,n,2)
   if(i===3){
    b(red,5,6,y,2,2);b(snow,7,6,y,2,2);b(red,9,6,y,2,2)
   }else b(red,8-w/2,6,y,w,2)
  }
  for(const x of [3,5,7,9,11])p(snow,x,4,18,2,4)
  for(const z of [4,6])for(const x of [3,6,10])t(green,x,z,19,x===6?4:3,2)
 }})
StreetKits.add({kind:'roof',id:'orbital',name:'观星圆顶',version:1,title:'蓝调观星台',c:1,
 story:'等到星河里亮灯，沿着金色子午线找到穹顶下的观星窗。',
 make(k){
  const {b,p,t}=k
  parapet(k,blue)
  for(const x of [3,5,7,9,11])p(blue,x,3,1,2,6)
  for(const [i,w] of [10,10,8,6,4].entries()){
   const y=2+i*3,d=i<3?6:4,z=i<3?3:4
   for(let x=8-w/2;x<8+w/2;x+=2){
    if(i<2){
     b(blue,x,z,y,2,d-2)
     b(x%4===1?coal:i===0?gold:sky,x,z+d-2,y,2,2)
    }else b(x===7?gold:blue,x,z,y,2,d)
   }
  }
  p(snow,6,4,17,4,4)
  b(gold,7,5,18,2,2);t(gold,7,5,21,2,2)
 }})
})()
