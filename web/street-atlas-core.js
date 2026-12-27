// Pocket atlas. A visited coordinate keeps eight short colour/height samples,
// never actual blueprints, original photos, invitations or other player data.
;(function(root){
'use strict'
const B=root.B
const styles=[
 [322,15,1,4,212,27,2,25,19],
 [29,15,320,4,19,29,4,322,19],
 [378,19,288,70,27,27,2,4,28],
 [19,15,484,25,320,25,191,4,19],
 [15,212,1,320,15,288,15,191,212],
 [85,15,1,322,29,85,29,191,71]
]
const names=['引航灯塔','春樱古树','云杉之巅','金穗风车','雪国城堡','追星火箭']
const defaults=[4,2,0,1,3,6,5,7]
function record(at,lots){
 const row=defaults.map(key=>{
  const parts=lots[key].parts
  if(parts.length<2)return null
  const max=parts.reduce((m,p)=>Math.max(m,p.y+B.types[p.id].plates),0)
  const body=new Map(),roof=new Map()
  for(const p of parts){
   if(!p.y)continue
   const [w,d]=B.footprint(p),h=B.types[p.id].plates,band=p.y+h>max*.7?roof:body
   const v=(w*d+(w+d)*h)*(p.z+d>=10?2:1)
   const weight=[0,71,72].includes(p.color)?.32:[15,19].includes(p.color)?.7:1
   band.set(p.color,(band.get(p.color)||0)+weight*v)
  }
  const top=(m,f)=>[...m].sort((a,b)=>b[1]-a[1])[0]?.[0]??f
  const c=styles[at.style]
  return [Math.max(1,Math.min(5,Math.round(max/11))),top(body,c[1]),top(roof,c[2])]
 })
 return {name:at.name,row}
}
function valid(row){
 return Array.isArray(row)&&row.length===8&&row.every(e=>e===null||Array.isArray(e)&&e.length===3&&Number.isInteger(e[0])&&e[0]>=1&&e[0]<=5&&B.swatches.includes(e[1])&&B.swatches.includes(e[2]))
}
function sample(at){
 const c=styles[at.style]
 let n=at.seed
 const dice=m=>((n=(Math.imul(n,1664525)+1013904223)>>>0)>>>8)%m
 return defaults.map((k,i)=>i>=5||k!==0&&dice(8)<[1,3,5,1,2,4][at.style]?null:[k===0?2+dice(3):1+dice(2),[c[4],c[1],c[1],c[8]][dice(4)],[c[2],c[3],c[2],c[7]][dice(4)]])
}
function postcard(at,saved){
 const c=styles[at.style]
 const known=valid(saved?.row),row=known?saved.row:sample(at)
 const {plate:p,tile:t,brick:b,finish}=root.brickwork(B,322)
 // Pier, walking strip, water and a little steam ferry.
 p(19,0,0,1,16,10)
 p(c[8],0,0,2,16,8,true);p(c[8],0,8,2,16,2)
 p([322,212,378,19,212,85][at.style],0,10,1,16,6)
 t(15,0,8,3,16)
 t(at.style===2?70:71,0,9,3,16)
 if(at.style===0||at.style===4){
  p(70,1,10,2,4,4);p(19,1,10,3,4,4)
  t(15,0,15,2,6);t(15,10,10,2,4)
  p(15,7,12,2,8,2);p(c[3],8,12,3,6,2);b(15,9,12,4,4,2)
  p(1,9,12,7,4,2);p(4,10,12,8,2,2)
  if(at.style===4){b(15,1,11,4,3,2);p(15,1,11,7,2,2);p(15,6,11,2,3)}
 }else if(at.style===2||at.style===3){
  for(const x of [0,10]){
   p(27,x,10,2,6,6)
   for(const j of [0,2,4]){
    p(at.style===2?2:191,x,10+j,3,6)
    p(at.style===2?27:25,x,11+j,3,6)
   }
   b(70,x+2,12,4,2,2);b(c[6],x+1,12,7,4,2);b(c[5],x+2,12,10,2,2)
  }
  t(70,6,10,2,4,6)
 }else if(at.style===1){
  p(29,1,11,2,2,2);t(15,12,14,2,4)
  for(const x of [3,11]){p(320,x,12,2,2,2);b(320,x,12,3,2,2)}
  p(320,3,12,6,4,2);p(320,9,12,6,4,2);p(320,2,12,7,12,2,true)
  for(const x of [2,12])t(191,x,12,8,2,2)
  t(4,5,12,8,6,2)
 }else{
  p(72,5,11,2,6,4);t(191,7,12,3,2,2)
  for(const x of [1,13]){
   p(1,x,11,2,2,2);b(322,x,11,3,2,2);p(191,x,11,6,2,2)
  }
 }
 function tree(x,z,w,h){
  const a=at.style,u=h>1?9:6
  b(70,x,z,3,w,2)
  if(h>1)b(70,x,z,6,w,2)
  b(c[6],x,z,u,w,2)
  if(a===2||a===4){
   p(c[5],x,z,u+3,w,2);b(a===4?15:288,x,z,u+4,2,2)
  }else if(a===1||a===3){
   b(c[5],x,z,u+3,w,2);p(a===1?15:14,x,z,u+6,2,2)
  }else p(c[5],x,z,u+3,w,2)
 }
 function landmark(y,roof){
  // Each skyline has a physical crown that can be built without hinges.
  switch(at.style){
   case 0:{
    for(const c of [4,15,4,15]){b(c,7,2,y,2,2);y+=3}
    p(1,6,2,y,4,2);b(191,7,2,y+1,2,2)
    p(4,6,2,y+4,4,2);p(4,7,2,y+5,2,2);break
   }
   case 1:{
    b(70,7,2,y,2,2);b(70,7,2,y+3,2,2)
    b(320,6,2,y+6,4,2);b(29,6,1,y+9,4,4)
    p(29,6,1,y+12,4,4);p(15,7,2,y+13,2,2);break
   }
   case 2:{
    b(70,7,2,y,2,2)
    for(let i=0;i<3;i++){
     const u=y+3+4*i
     p(288,6,2,u,4,2);b(i===2?27:2,7,2,u+1,2,2)
    }
    b(288,7,2,y+15,2,2);p(191,7,2,y+18,2,2);break
   }
   case 3:{
    b(19,6,1,y,4,4);b(15,6,1,y+3,4,4);b(19,6,1,y+6,4,4)
    p(320,6,1,y+9,4,4);p(320,7,2,y+10,2,2)
    // Windmill cross is bonded into the front merlon.
    break
   }
   case 4:{
    for(const x of [6,8])for(const z of [1,3]){
     const levels=x===6&&z===1?5:x===8&&z===3?2:3
     for(let i=0;i<levels;i++)b(i%2===1?212:15,x,z,y+i*3,2,2)
     p(1,x,z,y+levels*3,2,2)
    }
    break
   }
   default:{
    for(const x of [6,8])b(25,x,2,y,2,2)
    p(4,6,1,y+3,4,4);b(15,7,2,y+4,2,2);b(322,7,2,y+7,2,2)
    b(15,7,2,y+10,2,2);b(4,7,2,y+13,2,2);p(191,7,2,y+16,2,2)
   }
  }
 }
 // A five-shop skyline. Three additional plots are shown as small kiosks.
 for(let i=0;i<8;i++){
  const w=i===2?4:i>=5?2:3,x=[0,3,6,10,13,0,6,14][i],z=i>=5?6:1,d=i>=5?2:4
  if(!row[i]&&i!==2){tree(x,z,w,(i+at.seed)%3);continue}
  const [raw,wall,roof]=row[i]||[1,c[1],c[2]],levels=i>=5?1:i===2?Math.max(1,raw-1):raw
  let y=3
  for(let j=0;j<levels;j++){
   if(i>=5)b(wall,x,z,y,w,d)
   else{
    b(wall,x,z,y,w,d-1)
    b((j+i)%3===1?191:wall===212?322:212,x,z+d-1,y,w)
   }
   p(j===levels-1?roof:wall===15?c[8]:15,x,z,y+3,w,d,j%2===0)
   y+=4
  }
  if(i<5){
   if(i===2)landmark(y,roof)
   else{p(roof,x,z+1,y,w,2);if(i%2===at.seed%2)b(roof,x,z+1,y+1,2,2)}
  }
 }
 for(const x of [3,10])tree(x,6,2,1)
 return {name:Array.from(String(saved?.name||at.name)).slice(0,15).join('')+' · 掌心岛',source:'群岛航图',parts:finish()}
}
const api={names,postcard,record,sample,valid,styles}
root.PocketAtlas=api
if(typeof module!=='undefined')module.exports=api
})(typeof window==='undefined'?globalThis:window)
