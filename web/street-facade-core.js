// All source pixels stay inside the tab. A projective map rectifies the
// facade. Repeated dark openings and colour clusters are editable hypotheses.
;(function(root){
'use strict'
const colors=[15,19,71,72,0,70,4,25,14,191,1,322,2,320,85,29,288,378]
const corners=(x,y,u,v)=>[[x,y],[u,y],[u,v],[x,v]]
const refs=[corners(.087,.092,.919,.911),corners(.171,.037,.825,.919)]
const sample=[['海盐糕点房','bakery'],['红砖书屋','books']]
const clamp=(a,l=0,h=1)=>Math.max(l,Math.min(h,a))
function frame(q){
 if(!Array.isArray(q)||q.length!==4||q.some(k=>!Array.isArray(k)||k.length!==2||k.some(x=>!Number.isFinite(x)||x<0||x>1)))throw Error('请按顺序标出正面的四个角。')
 for(let i=0;i<4;i++){
  const [x,y]=q[i],[u,v]=q[(i+1)%4],[s,t]=q[(i+2)%4]
  if((u-x)*(t-y)-(v-y)*(s-x)<.012)throw Error('角点太近或边线交叉，请框住更大的正面。')
 }
 const [[x,y],[a,b],[c,d],[e,f]]=q,U=x-a+c-e,V=y-b+d-f,D=(a-c)*(f-d)-(e-c)*(b-d)
 const g=(U*(f-d)-(e-c)*V)/D,h=((a-c)*V-U*(b-d))/D
 return (u,v)=>{
  const m=1+u*g+v*h
  return [(x+(a*(g+1)-x)*u+(e*(h+1)-x)*v)/m,(y+(b*(g+1)-y)*u+(f*(h+1)-y)*v)/m]
 }
}
function median(a,q=.5){return a.slice().sort((a,b)=>a-b)[Math.max(0,Math.min(a.length-1,Math.floor(a.length*q)))]||0}
const mean=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length)
function features([r,g,b]){
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b),gap=hi-lo
 let h=gap<1?0:hi===r?(g-b)/gap:hi===g?(b-r)/gap+2:(r-g)/gap+4
 return {l:.299*r+.587*g+.114*b,v:hi,s:gap/(hi||1),h:((h+6)%6)*60,gap}
}
function color(rgb){
 const {l,s,h,gap,v}=features(rgb)
 if(l<24)return 0
 if(s<.18||gap<17)return l>203?15:l>133?71:l>51?72:0
 if(h<12||h>=346)return l>169?29:l<88?320:4
 if(h<46){
  if(s<.55&&l>=140)return 19
  if(h<22)return l>84?4:70
  return l<114?70:h<32?25:191
 }
 if(h<68)return s<.5?19:14
 if(h<177)return l<83?288:s<.44?378:2
 if(h<201&&v<105)return 288
 if(h<210)return s>.35?322:l>196?15:71
 if(h<246)return s<.46?(l>140?71:72):1
 if(h<314)return 85
 return l>120?29:320
}
function cluster(vals,role){
 if(!vals.length)return [190,190,190]
 const bins=new Map()
 for(const a of vals){
  const {h,s,l}=features(a)
  const id=(s<.19?'neutral':Math.round(h/24))+'-'+Math.round(l/58)
  const group=bins.get(id)||{pixels:[],weight:0}
  group.pixels.push(a)
  group.weight+=role==='trim'?1+2*s:role==='awning'?s*3+.01:1
  bins.set(id,group)
 }
 const big=[...bins.values()].sort((a,b)=>b.weight-a.weight)[0].pixels
 return [0,1,2].map(i=>median(big.map(rgb=>rgb[i])))
}
function sections(series,level,from=0,gap=2,min=6){
 const out=[]
 let tail=-20
 for(let j=from;j<series.length;j++){
  if(series[j]<level)continue
  if(j-tail>gap+1)out.push([j,j+1])
  else out.at(-1)[1]=j+1
  tail=j
 }
 return out.filter(([a,b])=>b-a>=min)
}
function read(image,q){
 const {width,height,data}=image,map=frame(q),n=120
 if(!Number.isInteger(width)||!Number.isInteger(height)||Math.min(width,height)<48||data?.length!==width*height*4)throw Error('图片太小，短边至少要有 48 像素。')
 const pixels=[],lum=[]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const [u,v]=map((x+.5)/n,(y+.5)/n)
  const idx=4*(Math.min(width-1,Math.floor(u*width))+width*Math.min(height-1,Math.floor(v*height)))
  const rgb=[data[idx],data[idx+1],data[idx+2]]
  pixels.push(rgb);lum.push(features(rgb).l)
 }
 const grab=(a,b,c,d,fn=x=>x)=>{const v=[]
  for(let y=Math.max(0,b);y<Math.min(n,d);y++)for(let x=Math.max(0,a);x<Math.min(n,c);x++)v.push(fn(pixels[x+y*n],x+y*n))
  return v
 }
 const quant=median(lum,.16),light=median(lum,.73),contrast=light-quant
 const depth=lum.map(l=>clamp((light-l)/Math.max(50,contrast)))
 const dark=depth.map(d=>d>.63?1:0)
 const rows=Array.from({length:n},(_,y)=>mean(dark.slice(y*n+5,y*n+n-5)))
 const smooth=(a,r=1)=>a.map((_,i)=>mean(a.slice(Math.max(i-r,0),i+r+1)))
 const ridge=smooth(rows,2)
 const edge=Array.from({length:32},(_,y)=>y<3?0:mean(grab(10,y,110,y+1,(_,i)=>Math.abs(lum[i]-lum[i-2*n]))))
 // Prefer a roof edge with a change in colour across most of the photograph.
 let eave=edge.indexOf(Math.max(...edge))
 if(eave<4||edge[eave]<22)eave=6
 const roof=eave<15?'flat':eave>=29?'attic':'gable'
 const threshold=clamp(median(ridge,.84)*.43,.11,.27)
 let blocks=sections(ridge,threshold,eave+1,3,9)
 if(blocks.length>3)blocks=blocks.sort((a,b)=>b[1]-b[0]-a[1]+a[0]).slice(0,3).sort((a,b)=>a[0]-b[0])
 const uncertain=contrast<34||!blocks.length
 if(uncertain)blocks=[[eave+5,57],[68,115]]
 const floors=blocks.length,columns=[2,3,3],windows=['rect','rect','rect']
 const outlines=[]
 for(const [j,[a,b]] of blocks.slice().reverse().entries()){
  const row=Array.from({length:n},(_,x)=>x<3||x>n-4?0:mean(grab(x,a,x+1,b,(_,i)=>dark[i])))
  const shape=smooth(row)
  const bays=sections(shape,clamp(median(shape,.8)*.59,.25,.62),0,3,6)
  const units=bays.length
  if(units>=2&&units<=5)columns[j]=clamp(units-(j?0:1),2,4)
  if(j&&bays.length>=2){
   const crown=mean(bays.map(([u,v])=>{
    const upper=mean(grab(u,a,v,a+Math.min(6,Math.ceil((b-a)*.22)),(_,i)=>dark[i]))
    const mid=mean(grab(u,Math.floor((a+b)*.5),v,Math.floor((a+b)*.65),(_,i)=>dark[i]))
    return mid-upper
   }))
   if(crown>.34)windows[j]='arch'
  }
  outlines.push({y:a/n,end:b/n,spans:bays.map(([u,v])=>[u/n,v/n])})
 }
 const [a,b]=blocks.at(-1),bottom=Math.min(118,b+3)
 const gate=[.18,.5,.82].map(u=>{
  const x=Math.round(u*n)
  return mean(grab(x-7,Math.max(108,bottom-2),x+7,119,(_,i)=>depth[i]))
 })
 const candidate=gate.indexOf(Math.max(...gate))
 const ranks=gate.slice().sort((a,b)=>b-a)
 const doorGuess=ranks[0]-ranks[1]<.15
 const door=!doorGuess?['left','center','right'][candidate]:'center'
 const middle=blocks.length>1?blocks.at(-2)[1]:eave+Math.ceil((a-eave)*.5)
 const fascia=grab(7,Math.max(eave,middle-2),113,Math.min(110,a+2)).filter(p=>features(p).s>.44&&features(p).l>60)
 const jamb=[...grab(4,a,20,n-3),...grab(100,a,116,n-3),...grab(4,Math.min(n-7,b+1),116,n-3)].filter(p=>features(p).l>32&&features(p).s>.27)
 const body=grab(2,eave+2,118,Math.max(eave+6,middle)).filter(p=>features(p).l>Math.min(light-22,quant+.43*contrast))
 const main=cluster(body),trim=cluster(jamb.length?jamb:grab(6,a,114,n-3),'trim')
 const top=cluster(grab(20,1,100,eave)),awning=cluster(fascia,'awning')
 const swatches={wall:main,top,trim,awning}
 const raw={floors,columns,windows,roof,door,wall:color(main),trim:color(trim),top:color(top),awning:fascia.length<12?4:color(awning),sign:'none',scene:'none'}
 return {raw,swatches,outlines,eave:eave/n,uncertain,contrast,gate,doorGuess}
}
const api={read,frame,corners,refs,colors,sample,color}
if(typeof module==='object'&&module.exports)module.exports=api
else root.FacadeVision=api
})(globalThis)
