// All coordinates are studs on X/Z and plates on Y. The output is a list of actual library records.
(function(){
 const {B,LIB}=window
 const rgb=c=>LIB.e.colors[c].hex.slice(1).match(/../g).map(v=>parseInt(v,16))
 // Convert to OKLab before comparing swatches, to reduce hue changes in desaturated areas.
 function lab(v){
  let [r,g,b]=v.map(t=>t<=10.31475?t/3294.6:((t/255+.055)/1.055)**2.4)
  let l=Math.cbrt(.41222147*r+.53633254*g+.05144599*b)
  let m=Math.cbrt(.21190350*r+.68069955*g+.10739696*b)
  let s=Math.cbrt(.08830246*r+.28171884*g+.62997870*b)
  return [.21045426*l+.79361779*m-.00407205*s,1.9779985*l-2.4285922*m+.4505937*s,.02590404*l+.78277177*m-.80867577*s]
 }
 const labs=Object.fromEntries(B.swatches.map(c=>[c,lab(rgb(c))]))
 const distance=(a,b)=>(a[0]-b[0])**2+1.7*((a[1]-b[1])**2+(a[2]-b[2])**2)
 function nearest(v,choices=B.swatches){
  const a=lab(v)
  return choices.reduce((p,c)=>distance(a,labs[c])<distance(a,labs[p])?c:p)
 }
 const variants=Object.keys(LIB.cross).flatMap(id=>{
  const t=B.types[id]
  return (t.l===t.w?[0]:[0,1]).map(r=>{
   const [w,d]=B.footprint({id,r})
   return {id,r,w,d,h:t.plates,f:t.family}
  })
 })
 // Tile one layer, preferring large parts, cross-bonding the previous layer, then alternating seam directions.
 function build(base){
  const out=[{id:'91405',color:base,x:0,y:0,z:0,r:0}]
  const top=Array(256).fill(0)
  function put(id,color,x,z,y,r=0){
   const p={id:String(id),color,x,z,y,r}
   if(!B.ids(p.id,color).length){
    // Split into smaller available plates without changing the requested colour.
    if(p.id==='3034'){put(3020,color,x,z,y,r);put(3020,color,x+(r?0:4),z+(r?4:0),y,r);return}
    if(p.id==='3022'){put('3023b',color,x,z,y);put('3023b',color,x,z+1,y);return}
    if(p.id==='3031'){put(3020,color,x,z,y);put(3020,color,x,z+2,y);return}
    throw Error('缺少配色 '+id+' / '+color)
   }
   B.cells(p,(u,v)=>top[u+16*v]=out.length)
   out.push(p)
  }
  function layer(y,h,paint,flat=false){
   const grid=Array.from({length:256},(_,i)=>paint(i%16,i>>4))
   const pieces=variants.filter(t=>t.h===h&&((t.f==='Tile')===flat))
   for(let k=0;k<256;k++){
    let c=grid[k]
    if(c==null)continue
    const x=k%16,z=k>>4
    let best=-1,pick=null
    for(const t of pieces){
     const {w,d,id}=t
     if(x+w>16||z+d>16||!B.ids(id,c).length)continue
     let contacts=0,mixed=false,fits=true,first=-1
     for(let j=z;j<z+d&&fits;j++)for(let i=x;i<x+w;i++){
      const cell=i+16*j
      if(grid[cell]!==c){fits=false;break}
      const b=out[top[cell]]
      if(b.y+B.types[b.id].plates===y&&B.types[b.id].family!=='Tile'){
       contacts++
       if(first!==-1&&first!==top[cell])mixed=true
       first=top[cell]
      }
     }
     if(!fits||!contacts)continue
     let score=w*d+contacts*.08+(mixed?.75:0)+((y%2?w>d:d>w)?.15:0)
     if(score>best){pick=t;best=score}
    }
    if(!pick)throw Error('需要支撑点 '+[x,y,z].join(','))
    put(pick.id,c,x,z,y,pick.r)
    B.cells(out.at(-1),(u,v)=>grid[u+16*v]=null)
   }
  }
  return {out,put,layer,finish(){B.check(out);return out}}
 }
 const defaults={hair:70,face:19,shirt:4,pants:1,style:'side',detail:'stripe',scene:'garden',glasses:false}
 function character(params={}){
  const opts={...defaults,...params}
  const {hair:H,face:F,shirt:T,pants:P,style,detail,glasses}=opts
  const garden=opts.scene==='garden',sea=opts.scene==='sea'
  const {put,layer,finish}=build(garden?378:sea?322:72)
  const between=(v,a,b)=>v>=a&&v<=b
  const inside=(x,z,a,b,c,d)=>between(x,a,b)&&between(z,c,d)
  const white=T===15?1:15
  put(41539,15,4,4,1)
  for(const x of [2,12])put(3034,15,x,4,1,1)
  for(const x of [2,12])put('87079',sea?1:garden?2:71,x,12,1,1)
  for(let x=4;x<12;x+=4)put(87079,15,x,12,1)
  // Shoes, trouser legs and a continuous waistband tying both sides together.
  for(const x of [5,9]){
   put(3020,72,x,6,2,1)
   put(3020,15,x,6,3,1)
   put('3023b',72,x,10,2);put('3023b',15,x,10,3)
   put(3001,P,x,6,4,1)
   put('3069b',15,x,10,4)
  }
  for(const z of [6,8]){
   put(3795,P,5,z,7)
   put(3034,T,4,z,8)
  }
  // Hands and sleeves on each side of the torso. The hem links them to the body.
  for(const x of [3,11])put(3022,F,x,7,9)
  layer(9,1,(x,z)=>inside(x,z,5,10,6,9)?T:null)
  for(let y of [10,13]){
   layer(y,3,(x,z)=>{
    if(inside(x,z,5,10,6,9)){
     if(z===9&&((detail==='jacket'&&between(x,7,8))||(detail==='stripe'&&y===13&&between(x,6,9))))return white
     return T
    }
    if(inside(x,z,3,12,7,8))return y===10?F:T
   })
  }
  layer(16,1,(x,z)=>inside(x,z,style==='long'?3:4,style==='long'?12:11,6,9)?(z===9&&between(x,6,9)?white:T):null)
  // Chin and rear hair. A full 8x6 layer links the entire head to the shoulders.
  for(const z of [5,7,9])put(3034,F,4,z,17)
  const faceRect=(x,z)=>inside(x,z,4,11,5,10)
  function edge(x,z){
   if(z===5||((x===4||x===11)&&z<=8))return H
   if(style==='long'&&(x===4||x===11)&&z<=9)return H
   return F
  }
  layer(18,3,(x,z)=>faceRect(x,z)?edge(x,z):null)
  layer(21,1,(x,z)=>faceRect(x,z)?(z===10&&between(x,7,8)?(F===70?0:70):edge(x,z)):null)
  layer(22,1,(x,z)=>faceRect(x,z)?(glasses&&z===10&&(x<=6||x>=9)?0:edge(x,z)):null)
  layer(23,3,(x,z)=>{
   if(!faceRect(x,z))return
   if(z===10&&(x===5||x===10))return 0
   if(glasses&&z===10&&[4,6,9,11].includes(x))return 72
   return edge(x,z)
  })
  layer(26,1,(x,z)=>faceRect(x,z)?(z===10&&glasses?0:edge(x,z)):null)
  layer(27,3,(x,z)=>{
   if(!faceRect(x,z))return
   if(z<=7||x===4||x===11)return H
   if(style==='side'&&x<=6)return H
   if(style==='long'&&x>=10)return H
   return F
  })
  layer(30,1,(x,z)=>{
   if(!faceRect(x,z))return
   if(style==='cap'&&z===10)return F
   if(style==='side'&&z===10&&x>7&&x<11)return F
   return H
  })
  // Overhangs on the cap are continuous across the adjacent supported rows.
  const cap=style==='cap'?T:H
  for(const x of [3,5,7,9,11])style==='cap'?put(3034,cap,x,4,31,1):put(3795,cap,x,5,31,1)
  if(style==='cap'){
    for(let x=4;x<12;x+=4)put(3020,cap,x,11,32)
    layer(32,3,(x,z)=>inside(x,z,4,11,5,10)?cap:null)
    put(3034,cap,4,6,35);put(3034,cap,4,8,35)
  }else{
    layer(32,3,(x,z)=>inside(x,z,3,12,5,10)?H:null)
    for(let z of [5,7,9])put(3034,H,4,z,35)
    if(style==='side'){put(3020,H,4,7,36);put(3020,H,5,5,36)}
    if(style==='bun'){
     put(3031,H,6,5,36)
     layer(37,3,(x,z)=>inside(x,z,6,9,5,8)?H:null)
     put(3022,H,7,6,40)
    }
  }
  if(style==='long'){
   for(let x of [3,12]){
    put(3710,H,x,6,17,1)
    for(let y=18;y<=27;y+=3)put(3010,H,x,6,y,1)
    put(3710,H,x,6,30,1)
   }
  }
  // The lower model is a self-contained scene; all accessories sit on the same plate.
  if(garden){
   for(const [x,z,c,ht] of [[0,8,14,2],[0,11,15,1],[2,2,4,2],[13,2,14,2],[14,7,4,3],[13,11,14,1]]){
    let y=(x===13&&z===11)?2:1
    put(3022,2,x,z===11?10:z,y)
    for(let k=0;k<ht;k++)put(3005,2,x,z,y+1+k*3)
    put(3022,27,x,z===11?10:z,y+1+ht*3)
    put(3024,c,x,z,2+y+ht*3)
   }
   for(let x of [0,4,8,12])put(3010,2,x,0,1)
  }
  if(sea){
   for(let [x,z] of [[0,2],[0,4],[12,1],[13,3],[14,7],[0,13],[10,15],[6,1],[4,14]])put('3069b',15,x,z,1)
   for(let x of [0,14]){put(3003,70,x,9,1);put(3022,19,x,9,4)}
  }
  return finish()
 }
 // Integer height field. Dark / light areas can be mapped to the high side.
 // Each upper cell sits above a cell in the prior layer. Only final surfaces can be smooth tiles.
 function relief(rgbGrid,{depth=3,budget=10,invert=false,flat=true}={}){
  const {layer,finish}=build(15)
  const bins=new Map()
  const pixels=rgbGrid.map(v=>{
   const l=lab(v),c=nearest(v)
   bins.set(c,(bins.get(c)||0)+1)
   const h=1+Math.round(Math.max(0,Math.min(1,(l[0]-.22)/.75))*(depth-1))
   return {l,h:invert?depth+1-h:h}
  })
  const allowed=[...bins].sort((a,b)=>b[1]-a[1]).slice(0,budget).map(x=>x[0])
  for(let p of pixels)p.c=allowed.reduce((best,c)=>distance(p.l,labs[c])<distance(p.l,labs[best])?c:best)
  for(let y=1;y<=depth;y++){
   if(flat){
    layer(y,1,(x,z)=>pixels[z*16+x].h>y?15:null)
    layer(y,1,(x,z)=>{const p=pixels[z*16+x];return p.h===y?p.c:null},true)
   }else layer(y,1,(x,z)=>{const p=pixels[z*16+x];return p.h===y?p.c:p.h>y?15:null})
  }
  return finish()
 }
 window.PhotoEngine={rgb,nearest,character,relief,defaults}
})()
