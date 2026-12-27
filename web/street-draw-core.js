// Draw once, compile many real parts. The editor always commits an entire
// validated draft, rather than a sequence of unchecked multi-part changes.
;(function(root){
'use strict'
const modes={house:'坡顶小屋',loft:'露台小楼',room:'围墙',solid:'实心墙',stair:'阶梯',plate:'铺薄板',tile:'铺光面',paint:'成片改色',take:'拆顶层'}
const presets={
 house:[2,2,13,10],loft:[3,2,12,10],room:[1,1,14,11],solid:[2,5,13,5],
 stair:[6,6,9,12],plate:[2,4,13,11],tile:[0,13,15,15],paint:[0,0,15,15],take:[0,0,15,15]
}
function rect(box){
 if(!Array.isArray(box)||box.length!==4||box.some(i=>!Number.isInteger(i)||i<0||i>15))throw Error('请在 16 × 16 底板上画框')
 const [a,b,c,d]=box
 return {x:Math.min(a,c),z:Math.min(b,d),w:Math.abs(c-a)+1,d:Math.abs(d-b)+1}
}
function pattern(options){
 const {mode,box,main,trim,count=1,turn=0}=options
 const limits={house:3,loft:3,room:10,solid:10}
 if(!Object.hasOwn(modes,mode)||!Number.isInteger(count)||count<1||count>(limits[mode]||16)||
   ![0,1,2,3].includes(turn)||!B.swatches.includes(main)||!B.swatches.includes(trim))throw Error('请检查速建参数')
 const area=rect(box),w=turn%2?area.d:area.w,d=turn%2?area.w:area.d
 const {parts,brick:b,plate:p,tile:t,strip}=root.brickwork(B)
 const cottage=mode==='house'||mode==='loft'
 if(cottage&&(w<6||d<5))throw Error('房子正面至少 6 格宽，进深至少 5 格')
 if(mode==='room'&&(w<3||d<3))throw Error('围墙至少需要 3 × 3 格')
 const glass=main===212?1:212,frame=main===15?19:15
 // The ring alternates which wall owns the four corners.
 function ring(put,color,x,z,y,width,depth,thickness,flip){
  const k=thickness
  if(width<=k*2||depth<=k*2)return put(color,x,z,y,width,depth,flip)
  for(const a of [0,1]){
   put(color,x+(flip?k:0),z+a*(depth-k),y,width-(flip?2*k:0),k,flip)
   put(color,x+a*(width-k),z+(!flip?k:0),y,k,depth-(!flip?2*k:0),flip)
  }
 }
 function facade(y,level){
  const front=d-1
  const door=level===0
  const left=Math.floor((w-2)/2),right=left+1
  for(let i=0;i<5;i++){
   const h=y+i*3,wall=i===4?frame:main,flip=!!((level+i)%2)
   const colors=Array(w).fill(wall)
   if(i>0&&i<4)for(let x=1;x<w-1;x++){
    if(door&&x>=left-1&&x<=right+1)continue
    if((Math.min(x,w-1-x)-1)%4!==2)colors[x]=glass
   }
   if(door&&i<4){colors[left]=colors[right]=i===3?glass:70}
   strip(colors.slice(+flip,w-+flip),+flip,front,h,1,'Brick',flip)
   b(wall,+flip,0,h,w-2*flip,1,flip)
   for(const x of [0,w-1]){
    if(i===1||i===2){
     const a=Math.max(1,Math.floor(d/2)-1),n=d>=7?2:1
     const c=Array(d).fill(wall);for(let j=0;j<n;j++)c[a+j]=glass
     const cut=+!flip
     stripSide(c,x,h,cut)
    }else b(wall,x,+!flip,h,1,d-2*!flip,!flip)
   }
  }
  ring(p,trim,0,0,y+15,w,d,1,true)
  ring(p,frame,0,0,y+16,w,d,1,false)
 }
 function stripSide(row,x,y,cut){
  for(let i=cut,next;i<d-cut;i=next){
   next=i+1;while(next<d-cut&&row[next]===row[i])next++
   b(row[i],x,i,y,1,next-i)
  }
 }
 if(cottage){
  for(let floor=0;floor<count;floor++)facade(floor*17,floor)
  let y=count*17
  if(mode==='loft'){
   ring(b,trim,0,0,y,w,d,1,true)
   ring(t,frame,0,0,y+3,w,d,1,false)
  }else{
   // Two-stud lap slopes, each step supported on its outside row.
   // Full-depth strips along the sides meet above the centre line.
   for(let i=0;2*i<w;i++){
    const width=w-i*2
    if(width<=4){
     p(trim,i,0,y,width,d,!!(i%2))
     t(frame,i,0,y+1,width,d)
     break
    }
    for(const x of [i,w-i-2]){
     p(trim,x,0,y,2,d,!!(i%2))
     p(trim,x,0,y+1,2,d,!Boolean(i%2))
    }
    b(main,i+2,0,y,width-4,1,!!(i%2))
    b(main,i+2,d-1,y,width-4,1,!!(i%2))
    for(const x of [i,w-i-2])p(trim,x,0,y+2,2,d,!!(i%2))
    y+=3
   }
  }
 }else if(mode==='room'){
  for(let j=0;j<count;j++)ring(b,main,0,0,j*3,w,d,1,!!(j%2))
  ring(p,trim,0,0,count*3,w,d,1,!(count%2))
 }else if(mode==='solid'){
  for(let j=0;j<count;j++)b(main,0,0,j*3,w,d,!!(j%2))
 }else if(mode==='stair'){
  for(let j=0;j<d;j++){b(main,0,0,j*3,w,d-j,!!(j%2));t(trim,0,d-1-j,(j+1)*3,w)}
 }else if(mode==='plate')p(main,0,0,0,w,d)
 else if(mode==='tile')t(main,0,0,0,w,d)
 return parts.slice(1).map(part=>{
  const {x,z}=part,[u,v]=B.footprint(part)
  const [a,c]=[[x,z],[d-z-v,x],[w-x-u,d-z-v],[z,w-x-u]][turn]
  return {...part,x:a+area.x,z:c+area.z,r:u!==v?(turn%2?1-part.r:part.r):0}
 }).sort((a,b)=>a.y-b.y)
}
function build(base,options){
 const {last}=B.check(base),{mode,main,box}=options
 const {x,z,w,d}=rect(box)
 let y=0,next,added=[],touched=new Set()
 for(let i=x;i<x+w;i++)for(let j=z;j<z+d;j++){
  const cell=last[i+16*j]
  y=Math.max(y,cell.top)
  if(cell.part.y)touched.add(cell.part)
 }
 if(mode==='paint'||mode==='take'){
  if(!touched.size)throw Error('选框内只有起始板')
  if(mode==='paint'){
   next=base.map(p=>touched.has(p)?{...p,color:main}:p)
   if(B.revision(base)===B.revision(next))throw Error('可见的零件已经是这个颜色')
  }else next=base.filter(p=>!touched.has(p))
 }else{
  const shape=pattern(options)
  added=shape.map(p=>({...p,y:p.y+y}));next=base.concat(added)
 }
 B.check(next)
 return {parts:next,y,added,edits:mode==='paint'||mode==='take'?touched.size:added.length}
}
root.StreetDraw={modes,presets,rect,build,pattern}
})(typeof window!=='undefined'?window:globalThis)
