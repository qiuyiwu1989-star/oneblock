// 街心剪影 · a miniature of the actual three streetside elevations.
// Read the front-most solid at each stud / plate, including elevated gaps.
// No screenshots, user metadata or generated substitutes enter the projection.
;(function(root){
'use strict'
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const clean=(s,n)=>typeof s==='string'?Array.from(s.replace(/[\x00-\x1f\x7f-\x9f<>\u200b\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('').trim():''
const slate=72,stone=71,cream=19,ivory=15,ink=0,sea=322,leaf=288,green=2,sun=191,wood=70
// Freeze the ordinary-element filter so a network session, a local file and
// a standalone renderer produce identical drawings. See 家庭零件箱 for the
// historical set counts (under 50 sets, non-spares; not live availability).
const scarce={
 2:[3007,3008,6636,26603,41539],
 4:[41539],
 14:[3036,3958],
 25:[2456,3007,3031,3032,3034,3035,3036,3460,3958,4162,26603],
 27:[2456,3008,3032,3034,3035,3036,3460,3958,4162,26603,41539,63864],
 28:[2456,3008,4162,41539],
 29:[2456,3002,3007,3031,3034,3035,3036,3460,3622,3623,3666,3958,4162,6636,26603,41539,63864,87079],
 85:[2431,2456,3002,3008,3009,3031,3032,3034,3035,3622,3795,3958,4162,6636,26603,41539,63864,3068],
 191:[2456,3009,3031,3032,3034,3035,3036,3622,3958,4162,26603,41539,63864],
 212:[2431,3001,3002,3008,3010,3021,3022,3035,3036,3460,3622,3623,3666,3710,3795,3958,4162,26603,41539,63864,87079,3068],
 288:[2456,3003,3009,3032,3034,3035,3036,3460,3622,3795,3958,6636,41539,87079],
 320:[2456,3002,3007,3008,3031,3032,3034,3035,3036,3622,3958,26603,41539],
 322:[2456,3035,3036,3622,3958,4162,26603,41539],
 378:[2456,3001,3002,3003,3008,3009,3031,3032,3034,3036,3460,3622,3795,3958,6636,41539,63864,87079,3068],
 484:[2456,3001,3002,3007,3008,3009,3032,3034,3035,3460,3622,3958,4162,6636,41539,63864]
}
const ids=(id,c)=>scarce[c]?.includes(parseInt(id,10))||['3005','3024','3070b'].includes(id)?[]:root.B.ids(id,c)
function ranges(row){
 const a=[]
 for(let x=0;x<row.length;){
  if(!row[x]){x++;continue}
  let end=x+1
  while(end<row.length&&row[end])end++
  a.push([x,end-x]);x=end
 }
 return a
}
function pigment(){
 const table=new Map()
 for(const id of root.B.swatches){
  const rgb=parseInt(root.LIB.e.colors[id].hex.slice(1),16)
  const r=rgb>>16,g=rgb>>8&255,b=rgb&255
  const strength=(Math.max(r,g,b)-Math.min(r,g,b))/255
  const light=(r*.299+g*.587+b*.114)/255
  table.set(id,{strength,light})
 }
 return table
}
// Count area rather than parts. A long wall gets the same vote when
// rebuilt from shorter bricks. Saturation and shadow preserve small signs.
function project(lot,palette){
 const B=root.B,parts=lot?.parts,label=clean(lot?.name,6)
 if(parts==null)return {empty:true,label:label||'空地'}
 const {max}=B.check(parts)
 if(parts.length===1)return {empty:true,label:label||'空地'}
 const front=Array(max*16)
 let min=16,end=0,base=max
 for(const p of parts)if(p.y>0)B.cells(p,(x,z)=>{
  if(z>12&&p.y===1&&B.types[p.id].plates===1)return
  min=Math.min(min,x);end=Math.max(end,x+1);base=Math.min(base,p.y)
  for(let y=p.y;y<p.y+B.types[p.id].plates;y++){
   const j=16*y+x
   if(!front[j]||front[j].z<z)front[j]={color:p.color,z}
  }
 })
 if(!end)return {empty:true,label:label||'空地'}
 const left=Math.min(min,2),right=Math.max(end,14)
 const h=max-base,w=right-left
 function read(x0,x1,y0,y1,emphasis=1){
  const histogram=new Map()
  let area=0,light=0
  const xa=left+w*x0,xb=left+w*x1,ya=base+h*y0,yb=base+h*y1
  for(let y=Math.floor(ya);y<yb;y++)for(let x=Math.floor(xa);x<xb;x++){
   const cell=front[16*y+x]
   if(!cell)continue
   const a=(Math.min(y+1,yb)-Math.max(ya,y))*(Math.min(x+1,xb)-Math.max(xa,x))
   area+=a
   const v=palette.get(cell.color)
   light+=v.light*a
   const weight=a*(1+emphasis*(.62*v.strength+.18*(1-v.light)))*(1+cell.z*.013)
   histogram.set(cell.color,(histogram.get(cell.color)||0)+weight)
  }
  const tones=[...histogram].sort((a,b)=>b[1]-a[1]||a[0]-b[0])
  return {area:area/((xb-xa)*(yb-ya)),colors:tones.map(p=>p[0]),light:light/(area||1)}
 }
 const face=read(0,1,0,1),tones=face.colors
 const primary=tones[0],accent=read(0,1,0,1,3).colors.find(c=>palette.get(c).strength>.30)??primary
 const ride=root.StreetParkPlan?.recognize(parts)
 const at=(x,y,d=primary)=>front[16*y+x]?.color??d
 const shape=root.Shops?.list.slice(0,3).findIndex(v=>v.parts.length===parts.length&&v.parts.every((p,i)=>{
  const r=parts[i]
  return p.x===r.x&&p.z===r.z&&p.y===r.y&&p.id===r.id&&p.r===r.r
 }))??-1
 const gate=series(16,x=>front[16*Math.floor(max*.12)+x])
 const castle=h>65&&(/冰堡|城堡/.test(label)||(!gate[7]&&!gate[8]&&gate[3]&&gate[12]))&&[.56,.62].some(f=>{
  const y=Math.floor(f*max)
  return ranges(series(16,x=>front[16*y+x])).length>=3
 })
 return {read,primary,accent,w,h,ride,max,at,shop:shape,castle,paint:ride&&root.StreetParkRides.colors[ride.color],label:label||'作品'}
}
// A tie spans adjacent columns. Plan from the top down so impossible
// overhangs gain support BEFORE any pieces are emitted.
function tie(live,above,flip){
 const mask=live.map((ok,i)=>ok||above[i]),plan=[]
 function place(x,n){
  if(!n)return []
  for(const len of (flip?[6,4,2,1,3]:[6,4,3,2,1])){
   if(len>n)continue
   const sx=flip?x+n-len:x
   const pins=live.slice(sx,sx+len)
   if(len>=4&&(pins.indexOf(true)>=len/2||pins.lastIndexOf(true)+1<=len/2))continue
   if(pins.filter(Boolean).length*2<len||pins.indexOf(true)>len/2||pins.lastIndexOf(true)+1<len/2)continue
   const rest=place(flip?x:x+len,n-len)
   if(rest)return [[sx,len],...rest]
  }
 }
 for(const [x,n] of ranges(mask)){
  let pieces=place(x,n)
  while(!pieces){
   const i=live.findIndex((v,j)=>j>=x&&j<x+n&&!v)
   live[i]=true
   pieces=place(x,n)
  }
  plan.push(...pieces)
 }
 return plan
}
function elevation(q,width,level){
 const count=clamp(Math.round(q.h*(width+1)/(q.w*4)),2,level)
 const rows=series(count,y=>{
  const fields=series(width,x=>q.read(x/width,(x+1)/width,y/count,(y+.83)/count))
  const fill=fields.map(v=>v.area>=.28)
  if(!fill.some(Boolean)){
   const best=Math.max(...fields.map(f=>f.area))
   if(best)fill[fields.findIndex(v=>v.area===best)]=true
  }
  const band=q.read(0,1,(y+.78)/count,(y+1)/count,1.7)
  const body=q.read(0,1,y/count,(y+1)/count)
  const color=body.colors[0]??q.primary
  const stripe=band.colors[0]??color
  const line=fields.map(v=>v.colors[0]??color)
  // Restore a narrow dark recess or bright window when averaging would
  // wash out all contrast in this course. Only use colours actually seen.
  if(new Set(line).size===1&&body.colors.length>1){
   const v=fields.filter(v=>v.colors.length>1).sort((a,b)=>Math.abs(b.light-body.light)-Math.abs(a.light-body.light))[0]
   if(v&&Math.abs(v.light-body.light)>.09)line[fields.indexOf(v)]=v.colors[1]
  }
  return {fill,line,color,stripe}
 })
 let above=[]
 for(let i=count-1;i>=0;i--){
  rows[i].ties=tie(rows[i].fill,above,i%2)
  above=rows[i].fill
 }
 return rows
}
function render(k,q,x,z,width,y,level){
 const {brick:b,plate:p,strip}=k
 for(const [i,row] of elevation(q,width,level).entries()){
  const h=y+i*4
  for(const [u,n] of ranges(row.fill)){
   const colors=row.line.slice(u,u+n)
   b(row.color,x+u,z,h,n,2,i%2)
   strip(colors,x+u,z+2,h,2,'Brick',!(i%2))
  }
  for(const [u,n] of row.ties){
   // A 3×4 slab uses a transverse 2×4 plus 1×4 when all columns
   // underneath exist. A projecting shelf needs two long 3×2 ties.
   const a=x+u
   const tieId={1:3710,2:3020,3:3021,4:3020,6:3795}[n]
   const c=ids(tieId,row.stripe).length?row.stripe:ids(tieId,row.color).length?row.color:ivory
   const cross=n===4?'3031':n===6?'3032':''
   if(cross&&!ids(cross,c).length&&i%2===0){
    // A single tie crosses both axes. Several narrow strips would
    // concentrate vertical seams in colours without wide plates.
    p(ivory,a,z,h+3,n,4)
   }else if(n===3&&row.fill.slice(u,u+n).every(Boolean)){
    p(c,a+(i%2),z,h+3,2,4);p(c,a+2*(1-i%2),z,h+3,1,4)
   }else if(n===3||cross&&!ids(cross,c).length){
    p(c,a,z,h+3,n,2);p(c,a,z+2,h+3,n,2)
   }else p(c,a,z,h+3,n,4)
  }
 }
}
// At five studs, tiny doors and signs collapse into a single pixel. Match
// the original storefront geometry, ignoring paint, then resample the
// source colours at the mullions, canopy and actual sign positions.
function shop(k,q,x,z,w,y){
 const {plate:p,brick:b,strip,tile:t}=k
 const sample=q.at,i=q.shop
 const wall=sample(2,6),door=sample(7,6),glass=sample(3,6)
 const upper=sample(2,23),window=sample(4,23)
 function floor(y,c,a,m,d){
  b(c,x,z,y,w,2)
  strip([c,a,...Array(w-4).fill(m),d,c],x,z+2,y,2)
 }
 floor(y,wall,glass,door,sample(12,6))
 p(ids(w===6?'3032':'3031',wall).length?wall:ivory,x,z,y+3,w,4)
 p(sample(2,14),x,z,y+4,w,4)
 p(sample(2,14),x,z,y+5,w,2)
 const valance=series(w,j=>sample(2+Math.floor(12*(j+.5)/w),16))
 for(let j=0;j<w;j++)p(ids('3623',valance[j]).length?valance[j]:ivory,x+j,z+2,y+5,1,3)
 floor(y+6,upper,window,upper,window)
 p(ids(w===6?'3032':'3031',upper).length?upper:ivory,x,z,y+9,w,4,true)
 p(sample(2,34),x,z,y+10,w,4)
 p(sample(2,i===1?28:37),x,z,y+11,w,4,true)
 const h=y+12,u=x+Math.floor((w-3)/2),v=z+1
 if(i===0){
  const c=sample(5,43),mark=sample(7,41)
  p(c,u,v,h,4,2)
  strip([c,mark,c,c],u,v,h+1,2)
  p(c,u,v,h+4,4,2)
  t(wood,u,v,h+5,3,2)
  b(ivory,u,z,h,3,1);b(ivory,u+1,z,h+3,2,1);p(c,u+1,z,h+6,2,1);p(ivory,u,z,h+7,3,1);t(c,u,z,h+8,2,1)
 }else if(i===1){
  const stalk=sample(8,39),petal=sample(4,50),core=sample(6,50)
  const c=x+Math.floor(w/2)
  p(sample(3,31),x+1,z,h,w-2,4)
  p(sample(4,34),x+1,v,h+1,w-2,2)
  p(stalk,c-1,v,h+2,3,2)
  p(sample(5,39),c-1,v,h+3,1,2)
  p(stalk,c,v,h+3,2,2)
  p(petal,c-1,v,h+4,3,2)
  strip([petal,core,petal],c-1,v,h+5,2)
  t(petal,c-1,v,h+8,3,2)
 }else{
  for(let j=0;j<w;j++){
   const pos=3+Math.floor((j+.5)*10/w),c=sample(pos,44)
   const high=q.at(pos,51,null)!=null
   b(c,x+j,v,h,1,2)
   p(sample(pos,41),x+j,v,h+3,1,2)
   if(high)b(c,x+j,v,h+4,1,2)
   t(cream,x+j,v,h+(high?7:4),1,2)
  }
 }
}
// A stepped crown and two separated front turrets keep the castle's
// narrow vertical gaps visible, even in a five-column elevation.
function castle(k,q,x,z,w,y){
 const {plate:p,brick:b,tile:t}=k
 const wall=q.at(7,59),glow=q.at(7,q.max-1,sun)
 const color=q.read(.35,.65,.49,.65).colors.find(c=>c!==wall&&c!==glow)??q.accent
 const span=w-2
 for(const j of [0,w-2]){
  b(wall,x+j,z,y,2,4)
  b(wall,x+j,z,y+3,2,4)
 }
 b(color,x+2,z,y,w-4,2);b(glow,x+2,z,y+3,w-4,2)
 // Use one lintel spanning both jambs even when this colour has no
 // common long plate. A loose strip over the open door would fall.
 p(ids(w===6?'3032':'3031',wall).length?wall:ivory,x,z,y+6,w,4)
 p(q.accent,x,z,y+7,w,4)
 for(const j of [0,w-1]){
  const a=x+j
  b(wall,a,z+1,y+8,1,2)
  b(color,a,z+1,y+12,1,2)
  p(wall,a,z+1,y+15,1,2)
  b(wall,a,z+1,y+16,1,2)
  t(glow,a,z+1,y+19,1,2)
 }
 const mid=x+1
 b(wall,mid,z,y+8,span,2)
 p(ivory,mid,z,y+11,span,1);p(ivory,x,z+1,y+11,w,2)
 for(const h of [12,16]){
  b(wall,mid,z,y+h,1,2)
  b(wall,mid+span-1,z,y+h,1,2)
  b(color,mid+1,z,y+h,span-2,2)
  const band=h===12?q.accent:wall
  p(ids(span===4?'3020':'3021',band).length?band:ivory,mid,z,y+h+3,span,2)
 }
 p(glow,mid,z,y+20,span,2)
 p(wall,mid,z,y+21,span,2)
 b(wall,mid+1,z,y+22,span-2,2)
 t(glow,mid+1,z,y+25,span-2,2)
}
function wheel(k,q,x,z,w,y){
 const {plate:p,brick:b,tile:t}=k,{main,accent}=q.paint,m=x+2,r=w-4
 p(ivory,x,z,y,w,4)
 b(main,x+1,z+1,y+1,w-2,2)
 p(ivory,x+1,z+1,y+4,w-2,2)
 p(ivory,x,z+1,y+5,w,2)
 // A one-stud overhang in front of each cabin models the painted seat.
 for(const i of [0,1]){
  const h=y+(i?14:6)
  for(const j of [0,w-2]){
   const a=x+j,col=!!j===!!i?accent:sun
   p(col,a,z+1,h,2,3)
   p(ivory,a,z+1,h+1,2,3)
   p(col,a,z+1,h+2,2,3)
  }
  b(ivory,m,z+1,h,r,2)
 }
 for(const j of [0,w-1]){
  b(ivory,x+j,z+1,y+9,1,2)
  p(ivory,x+j,z+1,y+12,1,2)
 }
 b(main,m,z+1,y+9,r,2)
 p(sun,m,z+1,y+12,r,2)
 p(main,x,z+1,y+13,w,2)
 p(ivory,x+1,z+1,y+17,w-2,2)
 p(main,m,z+1,y+18,r,2)
 t(main,m,z+1,y+19,r,2)
}
function carousel(k,q,x,z,w,y){
 const {plate:p,brick:b,tile:t,strip}=k,{main,accent}=q.paint
 const m=x+2,r=w-4
 p(main,x,z,y,w,4);p(ivory,x,z,y+1,w,4)
 for(const i of [0,w-1]){
  b(wood,x+i,z+1,y+2,1,2)
  p(cream,x+i,z+1,y+5,1,2)
  b(wood,x+i,z+1,y+6,1,2)
 }
 b(main,m,z,y+2,r,4);p(sun,m,z,y+5,r,4);b(sun,m,z,y+6,r,4)
 p(sun,x,z+1,y+9,w,2)
 p(ivory,x,z+1,y+10,w,2)
 strip([main,main,...Array(r).fill(ivory),main,main],x,z+1,y+11,2)
 p(main,x+1,z+1,y+14,w-2,2)
 p(sun,x+1,z+1,y+15,w-2,2)
 p(accent,m,z+1,y+16,r,2)
 t(main,m,z+1,y+17,r,2)
}
function ship(k,q,x,z,w,y){
 const {plate:p,brick:b,tile:t,strip}=k,{main,accent}=q.paint
 const m=x+2,r=w-4
 p(sea,x,z,y,w,4);p(ivory,x+1,z,y+1,w-2,4)
 b(wood,x+1,z+1,y+2,w-2,2)
 p(sun,x,z+1,y+5,w,2)
 p(wood,x,z+1,y+6,w,2)
 for(const j of [0,w-1]){p(main,x+j,z+1,y+7,1,2);t(sun,x+j,z+1,y+8,1,2)}
 p(main,x+1,z+1,y+7,w-2,2)
 strip([ink,...Array(r).fill(ivory),ink],x+1,z+1,y+8,2)
 p(ivory,x+1,z+1,y+11,w-2,2);p(main,x+1,z+1,y+12,w-2,2)
 p(wood,x+1,z+1,y+13,w-2,2)
 p(accent,m,z+1,y+14,r,2);p(main,m,z+1,y+15,r,2);t(main,m,z+1,y+16,r,2)
}
function grove(k,x,z,w,y){
 const {brick:b,plate:p,tile:t}=k
 const u=x+1,d=w-2
 p(leaf,x,z,y,w,4)
 b(wood,u,z+1,y+1,d,2)
 p(green,u,z,y+4,d,4)
 b(leaf,u,z,y+5,d,4)
 p(green,u,z,y+8,d,4)
 b(green,u,z,y+9,d,4)
 p(27,u,z+1,y+12,d,2)
 t(leaf,x+2,z+1,y+13,w-4,2)
}
// A low skyline leaves room for a row of lanterns on the front quay. Use the
// same three pigments as the inlaid name strip, without hiding the street.
function beacon(k,colors){
 const {tile:t,plate:p}=k
 for(let j=0;j<4;j++){
  t(j%2?sea:212,4*j,10,1,4)
  const x=j*4,tint=j<2?colors[0]:colors[2]
  p(1,x,11,1,4,2)
  p(tint,x,11,2,4,2)
  p(ivory,x,11,3,4,2)
  p(tint,x,11,4,1,2);p(tint,x+3,11,4,1,2)
  p(cream,x+1,11,4,2,2)
  p(ink,x,11,5,1,2);p(ink,x+3,11,5,1,2)
  t(sun,x,11,6,1,2);t(sun,x+3,11,6,1,2)
  p(j%2?15:sea,x+1,11,5,2,2)
  p(j%2?sea:15,x+1,11,6,2,2)
  t(j%2?tint:colors[1],x+1,11,7,2,2)
 }
}
function base(k,swatches,harbor){
 const {tile:t,plate:p,brick:b}=k
 t(ivory,0,13,1,16);t(stone,0,14,1,16,2)
 if(harbor)beacon(k,swatches)
 else{t(sea,0,11,1,16,2);t(212,0,10,1,16)}
 b(slate,0,0,1,16,8)
 p(ink,0,8,1,16,2);p(sun,0,8,2,16,2);p(ink,0,8,3,16,2)
 p(cream,0,0,4,16,8);p(ink,0,8,4,16,2)
 for(const x of [0,12]){
  t(stone,x,4,5,4,2)
  const trunk=x?14:0
  b(leaf,trunk,6,5,2,2)
  p(green,trunk,6,8,2,2)
  p(27,trunk,6,9,2,2)
  t(x?29:ivory,trunk,6,10,1,2);t(x?ivory:4,trunk+1,6,10,1,2)
  t(15,x?12:2,6,5,2,2)
  t(ink,x,8,5,4,2)
 }
 t(sun,4,8,5,1,2);t(sun,11,8,5,1,2)
 swatches.forEach((c,i)=>t(c,5+i*2,8,5,2,2))
}
function build(lots,name){
 if(!Array.isArray(lots))throw Error('需要这条街的地块。')
 const keyed=lots.some(l=>l?.key!=null)
 const palette=pigment(),active=[2,0,1].map(i=>project(keyed?lots.find(l=>String(l?.key)===String(i)):lots[i],palette))
 const wide=active[1].ride?.ride===0?1:active.findIndex(q=>q.ride?.ride===0)
 const widths=active.map((q,i)=>i===(wide<0?1:wide)?6:5)
 function model(level,harbor=false){
  const k=root.brickwork({...root.B,ids},slate)
  base(k,active.map(q=>q.accent??leaf),harbor)
  let x=0
  active.forEach((q,i)=>{
   const w=widths[i],z=i===1?4:0
   if(q.empty)grove(k,x,z,w,5)
   else if(q.ride)[wheel,carousel,ship][q.ride.ride](k,q,x,z,w,5)
   else if(q.shop>=0)shop(k,q,x,z,w,5)
   else if(q.castle)castle(k,q,x,z,w,5)
   else render(k,q,x,z,w,5,level)
   x+=w
  })
  return k.finish()
 }
 let parts=model(8)
 if(parts.length<120)parts=model(8,true)
 for(let n=7;parts.length>260&&n>=4;n--)parts=model(n)
 return {name:(clean(name,15)||'我的第一条街')+' · 街心剪影',source:active.map(q=>q.label).join('、'),parts}
}
root.StreetSilhouette={build}
if(typeof module!=='undefined')module.exports=root.StreetSilhouette
})(typeof window==='undefined'?globalThis:window)
