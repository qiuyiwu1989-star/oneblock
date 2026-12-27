// Local image -> a 14 × 18 colour field -> a standing mosaic of real catalogue bricks.
// Vertical pixels measure two plates. The crop compensates for the 8 mm × 6.4 mm aspect.
;(function(){
'use strict'
const B=window.B,W=14,H=18,ratio=W/(H*.8)
const styles=[
 {name:'薄荷画廊',base:378,body:378,trim:288,light:15,awning:2,glass:212,accent:14,garden:27,sky:'#d4f1e9'},
 {name:'樱桃剧场',base:71,body:19,trim:320,light:15,awning:4,glass:322,accent:191,garden:2,sky:'#ffe0ce'},
 {name:'星夜放映厅',base:72,body:1,trim:0,light:212,awning:85,glass:322,accent:14,garden:378,sky:'#dbe2ff'}
]
const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n))
function crop(w,h,zoom=1,u=.5,v=.5){
 if(![w,h,zoom,u,v].every(Number.isFinite)||w<1||h<1)throw Error('图片尺寸无效')
 const width=Math.min(w,h*ratio)/clamp(zoom,1,6),height=width/ratio
 return [Math.max(0,w-width)*clamp(u),Math.max(0,h-height)*clamp(v),width,height]
}
function coordinates(w,h,zoom,cx,cy){
 const [,,cw,ch]=crop(w,h,zoom)
 return {zoom:clamp(zoom,1,6),u:w>cw?clamp((cx*w-cw/2)/(w-cw)):.5,v:h>ch?clamp((cy*h-ch/2)/(h-ch)):.5}
}
function extract(canvas,rect){
 const temp=document.createElement('canvas')
 temp.width=W*8;temp.height=H*8
 const ctx=temp.getContext('2d',{willReadFrequently:true})
 ctx.imageSmoothingQuality='high';ctx.drawImage(canvas,...rect,0,0,W*8,H*8)
 const data=ctx.getImageData(0,0,temp.width,temp.height).data
 return Array.from({length:W*H},(_,i)=>{
  const x=i%W,y=Math.floor(i/W),sum=[0,0,0],dark=[0,0,0]
  let n=0
  for(let v=0;v<8;v++)for(let u=0;u<8;u++){
   const p=4*((y*8+v)*W*8+x*8+u)
   const ink=data[p]*.24+data[p+1]*.66+data[p+2]*.1<75
   if(ink)n++
   for(let k=0;k<3;k++){
    sum[k]+=data[p+k]
    if(ink)dark[k]+=data[p+k]
   }
  }
  // Give fine dark features such as pupils and lettering some weight even in a bright cell.
  const weight=n>=8&&n<46?.72:0
  return sum.map((v,k)=>v/64*(1-weight)+dark[k]/Math.max(1,n)*weight)
 })
}
// OKLab as in PhotoEngine. Greedy palette coverage, followed by two edge-aware labelling passes.
function lab(rgb){
 const [r,g,b]=rgb.map(v=>v<=10.31475?v/3294.6:((v/255+.055)/1.055)**2.4)
 const l=Math.cbrt(.41222147*r+.53633254*g+.05144599*b)
 const m=Math.cbrt(.21190350*r+.68069955*g+.10739696*b)
 const s=Math.cbrt(.08830246*r+.28171884*g+.62997870*b)
 return [.21045426*l+.79361779*m-.00407205*s,1.9779985*l-2.4285922*m+.4505937*s,.02590404*l+.78277177*m-.80867577*s]
}
const dist=(a,b)=>(a[0]-b[0])**2+1.65*((a[1]-b[1])**2+(a[2]-b[2])**2)
const swatches=B.swatches,colors=swatches.map(c=>lab(PhotoEngine.rgb(c)))
function quantize(pixels,limit=7,smooth=true){
 if(!Array.isArray(pixels)||pixels.length!==W*H||pixels.some(v=>v.length!==3||v.some(k=>!Number.isFinite(k))))throw Error('取色网格无效')
 const labs=pixels.map(lab),cost=labs.map(v=>colors.map(c=>dist(v,c)))
 const nearest=cost.map(()=>Infinity),selected=[]
 for(let q=0;q<clamp(limit|0,2,swatches.length);q++){
  let id=-1,least=Infinity
  for(let j=0;j<swatches.length;j++){
   if(selected.includes(j))continue
   let loss=0
   for(let i=0;i<cost.length;i++)loss+=Math.min(nearest[i],cost[i][j])
   if(loss<least){least=loss;id=j}
  }
  if(id===-1||nearest.every((v,i)=>cost[i][id]>=v))break
  selected.push(id)
  for(let i=0;i<cost.length;i++)nearest[i]=Math.min(nearest[i],cost[i][id])
 }
 let labels=nearest.map((v,i)=>selected.find(j=>cost[i][j]===v))
 if(smooth)for(let pass=0;pass<2;pass++)labels=labels.map((label,i)=>{
  const adj=[i-W,i+W,i%W?i-1:-1,i%W===W-1?-1:i+1].filter(j=>j>=0&&j<labels.length)
  let best=label,min=Infinity
  for(const j of selected){
   let value=cost[i][j]
   for(const n of adj)if(j!==labels[n])value+=.005/(1+90*dist(labs[i],labs[n]))
   if(value<min){best=j;min=value}
  }
  return best
 })
 return labels.map(j=>swatches[j])
}
function checkField(field){
 if(!Array.isArray(field)||field.length!==W*H||field.some(c=>!swatches.includes(c)))throw Error('请补全招牌颜色')
}
const catalog=new Map()
for(const id of Object.keys(LIB.cross)){
 const p=B.types[id]
 if(!p||!['Brick','Plate'].includes(p.family))continue
 for(const r of [0,1]){
  const w=r?p.w:p.l,d=r?p.l:p.w
  if(d>2)continue
  const k=[w,d,p.plates].join()
  catalog.set(k,{id,r})
 }
}
// Solve a row from right to left. A 3-plate brick can span two adjacent colour rows.
// Raised strokes may project one stud where at least half a footprint and two studs seat.
function mosaic(field,raised=true){
 checkField(field)
 const grid=Array.from({length:2*H},(_,j)=>field.slice((H-1-(j>>1))*W,(H-(j>>1))*W))
 const border=field.filter((_,i)=>i<W||i>=(H-1)*W||i%W===0||i%W===W-1)
 const bg=swatches.reduce((a,c)=>border.filter(v=>v===c).length>border.filter(v=>v===a).length?c:a)
 const seat=Array.from({length:2*H},()=>Array(W).fill(0))
 const owner=grid.map(()=>Array(W)),parts=[]
 for(let y=0;y<grid.length;y++){
  const best=Array(W+1)
  best[W]={score:0}
  for(let x=W-1;x>=0;x--){
   if(seat[y][x]){best[x]={score:best[x+1].score,next:x+1};continue}
   const c=grid[y][x],protrude=raised&&c!==bg
   let score=Infinity
   for(let w=1;w<=Math.min(8,W-x);w++){
    if(grid[y][x+w-1]!==c||seat[y][x+w-1])break
    for(const h of [3,1]){
     if(y+h>2*H)continue
     if(h===3&&[1,2].some(k=>grid[y+k].slice(x,x+w).some(v=>v!==c)))continue
     for(const d of protrude?[2,1]:[1]){
      const p=catalog.get([w,d,h].join())
      if(!p||!B.ids(p.id,c).length)continue
      if(y&&w===1&&d===2&&seat[y-1][x]===1)continue
      const seam=y&&x+w<W&&owner[y-1][x+w]!==owner[y-1][x+w-1]
      const cost=best[x+w].score+1+(seam?.31:0)+(w===1?.37:0)+(protrude&&d===1?w*.45:0)-(h-1)*w*.44
      if(cost<score){
       score=cost
       best[x]={score,next:x+w,d,h,part:{...p,color:c,x:x+1,y:18+y,z:9}}
      }
     }
    }
   }
   if(!best[x])throw Error('此颜色没有可用的拼法')
  }
  for(let x=0;x<W;){
   const {next,d,h,part}=best[x]
   if(part){
    parts.push(part)
    for(let yy=y;yy<y+h;yy++){seat[yy].fill(d,x,next);owner[yy].fill(part,x,next)}
   }
   x=next
  }
 }
 return {parts,depth:seat,background:bg}
}
function build(field,style=0,raised=true){
 const art=mosaic(field,raised),s=styles[style]||styles[0]
 const {brick:b,plate:p,tile:t,strip,parts,finish}=brickwork(B,s.base)
 // Street edge and foundation, followed by an interlocking ground floor.
 for(const x of [0,8]){
  p(71,x,0,1,8,8);p(71,x,8,1,8,4);p(71,x,12,1,8)
  t(19,x,13,1,8,2);t(28,x,15,1,8)
 }
 for(let j=0;j<4;j++){
  const y=2+j*3
  b(s.body,0,0,y,16,2,!!(j%2));b(s.body,0,4,y,16,2,!(j%2))
  for(const x of [0,14])for(const z of [2,6])b(j===1||j===2?s.glass:s.trim,x,z,y,2,2)
  b(s.body,0,8,y,16,1,!!(j%2))
  const window=j===0?s.trim:j===3?s.body:s.glass
  strip([s.trim,s.light,window,window,window,s.light,s.trim,j?212:70,j?212:70,s.trim,s.light,window,window,window,s.light,s.trim],0,9,y)
 }
 for(const x of [0,8])for(const z of [0,4,8])p(s.light,x,z,14,8,4)
 p(s.body,0,0,15,16,8);p(s.trim,0,8,15,16,4)
 // Striped canopy and two planters.
 for(let i=0;i<8;i++){
  const c=i%2?s.light:s.awning
  p(c,i*2,10,16,2,3);t(c,i*2,11,17,2,2)
 }
 p(s.trim,0,8,16,16,2);p(s.body,0,8,17,16,3)
 for(const x of [1,11]){
  b(70,x,11,2,4,2);p(s.garden,x,11,5,4,2)
  for(let i=0;i<4;i++){
   p(288,x+i,11,6)
   t([s.accent,29,4,15][i],x+i,11,7)
  }
 }
 // Roof terrace behind the standing sign, with two boxwood shrubs.
 for(const x of [1,11]){
  p(70,x,2,16,4,4);b(s.garden,x,2,17,4,4);p(2,x+1,3,20,2,2)
  b(288,x+1,3,21,2,2);p(s.garden,x+1,3,24,2,2)
 }
 for(let j=0;j<12;j++){
  const y=18+j*3
  for(const x of [0,15]){
   b(s.trim,x,7,y,1,3)
   b(j%2===0?s.accent:s.trim,x,10,y,1,1)
  }
 }
 // Tie the top edge to both columns. The cap rests on the constant Z=9 spine.
 parts.push(...art.parts)
 p(s.trim,0,9,54,16,1)
 p(s.body,0,9,55,16,2)
 p(s.light,0,9,56,16,2)
 for(const x of [0,14])b(s.trim,x,9,57,2,2)
 if(style===1){
  b(320,2,9,57,12,2);b(4,4,9,60,8,2);p(191,6,9,63,4,2)
 }else if(style===2){
  for(const x of [2,6,10]){
   b(s.awning,x,9,57,4,2);p(s.accent,x+1,9,60,2,2)
  }
 }else{
  p(s.trim,2,9,57,12,2)
  for(const x of [2,12])t(s.accent,x,9,58,2,2)
 }
 finish()
 const check=KitCheck.run(parts,[0])
 if(!check.ok||check.weak||check.checks.length||check.flat!==48)throw Error('拼法未通过街景连接检查')
 return {parts,check,mosaicCount:art.parts.length,colorCount:new Set(field).size,raised:art.depth.some(row=>row.includes(2))}
}
window.StreetPhotoCore={W,H,ratio,styles,quantize,crop,coordinates,extract,mosaic,build}
})()
