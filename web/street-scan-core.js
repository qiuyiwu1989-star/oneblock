// Fixed-condition tabletop inventory helper. Pixel geometry suggests a
// footprint only. A person must choose the family, colour and exact element.
;(function(){
'use strict'
const ensure=(ok,msg)=>{if(!ok)throw Error(msg)}
const limit=60,rad=Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sqr=x=>x*x
const median=a=>a.sort((x,y)=>x-y)[a.length>>1]
const light=v=>v[0]*.299+v[1]*.587+v[2]*.114
function image(im){
 const {width:w,height:h,data:a}=im||{}
 ensure(Number.isInteger(w)&&Number.isInteger(h)&&w>=40&&h>=40&&w<=1440&&h<=1440&&a?.length===w*h*4,'请用短边至少 40 像素的清晰图片。')
 return {w,h,a}
}
function scale(p,q,length,unit='stud'){
 const d=Math.hypot(q.x-p.x,q.y-p.y)
 ensure(Number.isFinite(d)&&d>=20,'两点太近。请在同一平面选距离较远的两个标记。')
 ensure(unit==='stud'||unit==='mm','标尺单位有误。')
 ensure(unit==='stud'?Number.isInteger(length)&&length>=1&&length<=100:Number.isFinite(length)&&length>=3&&length<=2000,'请填入两个凸点间的格数，或量尺上的实际毫米数。')
 const pitch=d*(unit==='stud'?1:8)/length
 ensure(pitch>=8&&pitch<=900,'每格需要至少 8 像素。请靠近拍摄或检查标尺单位。')
 return pitch
}
function local(b,p){
 const c=Math.cos(b.angle*rad),s=Math.sin(b.angle*rad),x=p.x-b.x,y=p.y-b.y
 return {u:x*c+y*s,v:y*c-x*s}
}
function point(b,u,v){
 const c=Math.cos(b.angle*rad),s=Math.sin(b.angle*rad)
 return {x:b.x+u*c-v*s,y:b.y+u*s+v*c}
}
function contains(b,p,pad=0){
 const {u,v}=local(b,p)
 return Math.abs(u)<=b.long/2+pad&&Math.abs(v)<=b.short/2+pad
}
function rect(b){
 const {x,y,long:L,short:S}=b
 ensure([x,y,L,S,b.angle].every(Number.isFinite)&&L>=4&&S>=4,'框选区域太小，请重新拖一个矩形。')
 let angle=b.angle+(S>L?90:0)
 angle=((angle+90)%180+180)%180-90
 return {...b,x,y,long:Math.max(L,S),short:Math.min(L,S),angle}
}
const vertices=b=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>point(b,i*b.long/2,j*b.short/2))
function inside(b,w,h,margin=1){
 return vertices(b).every(p=>p.x>=-margin&&p.y>=-margin&&p.x<=w+margin&&p.y<=h+margin)
}
function repeated(b,others){
 // Catch multi-click duplicates without rejecting nearby pieces or touching
 // edges. Test overlap against the smaller rectangle in its own coordinates.
 return others.some(other=>{
   if(other===b||Math.hypot(other.x-b.x,other.y-b.y)>other.long+b.long)return false
   const [s,t]=b.long*b.short<other.long*other.short?[b,other]:[other,b]
   let n=0
   for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)if(contains(t,point(s,x*s.long/5,y*s.short/5)))n++
   return n>=17
 })
}
function fit(samples){
 let best=Infinity,out
 const tryAngle=angle=>{
   const c=Math.cos(angle*rad),s=Math.sin(angle*rad)
   let u1=Infinity,v1=Infinity,u2=-Infinity,v2=-Infinity
   for(let i=0;i<samples.length;i+=2){
     const x=samples[i],y=samples[i+1],u=x*c+y*s,v=y*c-x*s
     if(u<u1)u1=u;if(v<v1)v1=v;if(u>u2)u2=u;if(v>v2)v2=v
   }
   const long=u2-u1+1,short=v2-v1+1,score=long*short
   if(score>=best)return
   best=score
   const u=(u1+u2)/2,v=(v1+v2)/2
   out={x:u*c-v*s,y:u*s+v*c,angle,long,short}
 }
 for(let a=0;a<90;a+=2)tryAngle(a)
 const near=out.angle
 for(let i=-9;i<=9;i++)tryAngle(near+i*.2)
 return rect(out)
}
function backdrop(im,mode){
 const {w,h,a}=image(im)
 const corners=[]
 for(const left of [true,false])for(const top of [true,false]){
   const channels=[[],[],[]]
   for(let j=0;j<14;j++)for(let i=0;i<14;i++){
     const x=Math.floor(w*(i+.5)/162),y=Math.floor(h*(j+.5)/162)
     const idx=((top?y:h-1-y)*w+(left?x:w-1-x))*4
     for(let k=0;k<3;k++)channels[k].push(a[idx+k])
   }
   corners.push(channels.map(median))
 }
 const rgb=[0,1,2].map(k=>median(corners.map(c=>c[k])))
 const bright=mode==='light'||(mode==='auto'&&light(rgb)>=130)
 const base=(light(rgb)>=130)===bright?rgb:bright?[235,235,235]:[31,34,36]
 let warnings=0
 const clean=corners.map(c=>{
   if(c.some((v,i)=>Math.abs(v-base[i])>55)){warnings++;return base}
   return c
 })
 return {mode:bright?'light':'dark',rgb:base,corners:clean,warnings}
}
function detect(im,{mode='auto',threshold=44}={}){
 const {w,h,a}=image(im)
 ensure(['auto','light','dark'].includes(mode)&&Number.isFinite(threshold)&&threshold>=12&&threshold<=120,'请检查底色和分离强度。')
 const bg=backdrop(im,mode),[lt,lb,rt,rb]=bg.corners,bright=bg.mode==='light'
 const mask=new Uint8Array(w*h),clean=mask.slice()
 for(let y=0;y<h;y++){
   const f=y/(h-1),inv=1-f
   let r=lt[0]*inv+lb[0]*f,g=lt[1]*inv+lb[1]*f,b=lt[2]*inv+lb[2]*f
   const dr=(rt[0]*inv+rb[0]*f-r)/(w-1),dg=(rt[1]*inv+rb[1]*f-g)/(w-1),db=(rt[2]*inv+rb[2]*f-b)/(w-1)
   for(let x=0,j=y*w;x<w;x++,j++,r+=dr,g+=dg,b+=db){
     const i=j*4,R=a[i]-r,G=a[i+1]-g,B=a[i+2]-b
     const chroma=Math.max(R,G,B)-Math.min(R,G,B)
     const contrast=(.299*R+.587*G+.114*B)*(bright?-1:1)
     mask[j]=contrast>threshold||chroma>threshold*.87?1:0
   }
 }
 // Majority filtering suppresses single-pixel texture without joining spaced
 // parts. A flood fill groups islands; row endpoints preserve their convex hull.
 for(let y=1;y<h-1;y++)for(let x=1,j=y*w+1;x<w-1;x++,j++){
   const n=mask[j-w-1]+mask[j-w]+mask[j-w+1]+mask[j-1]+mask[j]+mask[j+1]+mask[j+w-1]+mask[j+w]+mask[j+w+1]
   clean[j]=n>=5?1:0
 }
 const queue=new Int32Array(w*h),lo=new Int32Array(h).fill(w),hi=new Int32Array(h).fill(-1)
 const minArea=Math.max(32,Math.min(125,Math.round(w*h*.00011))),found=[]
 let rejected=0,fragments=0,cut=0,complex=false
 for(let j=w+1;j<clean.length-w-1;j++)if(clean[j]){
   let begin=0,end=1,y0=h,y1=0,border=false
   queue[0]=j;clean[j]=0
   while(begin<end){
     const k=queue[begin++],y=(k/w)|0,x=k-y*w
     if(y<y0)y0=y;if(y>y1)y1=y
     if(x<lo[y])lo[y]=x;if(x>hi[y])hi[y]=x
     if(x<2||x>w-3||y<2||y>h-3)border=true
     if(clean[k-1]){clean[k-1]=0;queue[end++]=k-1}
     if(clean[k+1]){clean[k+1]=0;queue[end++]=k+1}
     if(clean[k-w]){clean[k-w]=0;queue[end++]=k-w}
     if(clean[k+w]){clean[k+w]=0;queue[end++]=k+w}
   }
   if(end<minArea){if(end>=10)fragments++}
   else if(border||end>.72*w*h){cut++}
   else if(found.length+rejected>=420){complex=true}
   else{
     const samples=[]
     for(let y=y0;y<=y1;y++)if(hi[y]>=0)samples.push(lo[y]+.5,y+.5,hi[y]+.5,y+.5)
     let box=null
     try{box=fit(samples)}catch{}
     const fill=box?Math.min(1,end/(box.long*box.short)):0
     if(box&&box.short>=6&&box.long<=17*box.short&&fill>=.5){
       found.push({...box,fill,area:end,manual:false})
     }else rejected++
   }
   lo.fill(w,y0,y1+1);hi.fill(-1,y0,y1+1)
 }
 const boxes=found.sort((a,b)=>b.area-a.area).slice(0,limit).sort((a,b)=>a.y-b.y||a.x-b.x)
 return {boxes,background:bg,cut,rejected,fragments,overflow:complex||found.length>limit}
}
function sample(im,b){
 const {w,h,a}=image(im),channels=[[],[],[]]
 for(let iy=-9;iy<=9;iy++)for(let ix=-14;ix<=14;ix++){
   const p=point(b,ix*b.long*.029,iy*b.short*.044)
   const x=Math.floor(p.x),y=Math.floor(p.y)
   if(x<0||x>=w||y<0||y>=h)continue
   const i=4*(y*w+x)
   channels[0].push(a[i]);channels[1].push(a[i+1]);channels[2].push(a[i+2])
 }
 ensure(channels[0].length,'请把框移回照片内。')
 return channels.map(median)
}
function measure(b,pitch){
 if(!pitch)return null
 ensure(Number.isFinite(pitch)&&pitch>0,'请先校准格距。')
 // A typical rectangular outer span is just under one nominal pitch per
 // stud. The small correction is only for rounding, never metrology.
 const width=b.short/pitch+.025,length=b.long/pitch+.025
 const w=Math.round(width),l=Math.round(length)
 const drift=Math.max(Math.abs(w-width),Math.abs(l-length))
 return {w,l,width,length,drift,key:w+'x'+l,angle:b.angle,weak:drift>.23||b.fill<.84}
}
function swatch(hex){
 ensure(/^#[0-9a-f]{6}$/i.test(hex),'目录色卡有误。')
 return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
}
function nearest(rgb,colors){
 const L=light(rgb)
 return colors.map(({color,hex})=>{
   const v=swatch(hex),d=L-light(v)
   // Treat hue differences and lightness separately. No physical colour
   // calibration or confidence score is implied by the order.
   const dist=.55*d*d+.32*sqr(rgb[0]-v[0]-d)+.43*sqr(rgb[1]-v[1]-d)+.25*sqr(rgb[2]-v[2]-d)
   return {color,dist:Math.sqrt(dist)}
 }).sort((a,b)=>a.dist-b.dist||a.color-b.color)
}
function catalog(B,L){
 const all=Object.keys(L.cross).map(id=>({id,...B.types[id]})).sort((a,b)=>a.w-b.w||a.l-b.l)
 const sizes=[...new Set(all.map(t=>t.w+'x'+t.l))]
 const colors=B.swatches.map(color=>({color,hex:L.e.colors[color].hex}))
 const types=size=>all.filter(t=>size===t.w+'x'+t.l)
 function check(item){
   const t=types(item.size).find(t=>t.id===item.id)
   ensure(t&&B.swatches.includes(item.color),'请明确选择规格、类型和颜色。')
   ensure(typeof item.element==='string'&&B.ids(item.id,item.color).includes(item.element)&&L.e.designs[item.element],'请核对这件的候选元素号。')
   return item.element
 }
 return {all,sizes,types,colors,check}
}
function inventory(items,C,demo=false){
 ensure(!demo,'演练不会更改家庭零件箱。')
 ensure(Array.isArray(items)&&items.length>0&&items.length<=limit,'请先逐件核对。')
 const counts={}
 ensure(new Set(items.map(r=>r.box)).size===items.length,'同一框不可重复清点。')
 for(const item of items){
   ensure(item.confirmed===true,'仍有未核准的候选。')
   ensure(!repeated(item.box,items.map(p=>p.box).filter(b=>b!==item.box)),'有重叠的框，请检查是否重复清点。')
   const id=C.check(item)
   counts[id]=(counts[id]||0)+1
 }
 return counts
}
const api={detect,scale,sample,nearest,catalog,rect,point,local,inside,contains,vertices,measure,repeated,inventory,limit}
if(typeof module!=='undefined'&&module.exports)module.exports=api
else window.StreetScanCore=api
})()
