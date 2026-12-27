// Four hand-marked outer corners define the face of an 8 × 8 brick pattern.
// Pure RGBA operations only. No canvas, image persistence, network or payload
// decoding. The caller must separately validate the resulting 36 symbols.
;(function(root){
'use strict'
const requireThat=(ok,s)=>{if(!ok)throw Error(s)}
const clamp=(x,low=0,high=1)=>Math.min(high,Math.max(low,x))
const median=list=>{
 const a=[...list].sort((x,y)=>x-y),m=a.length>>1
 return a.length%2?a[m]:(a[m-1]+a[m])/2
}
const medRGB=pixels=>[0,1,2].map(c=>median(pixels.map(v=>v[c])))
const sequence='请沿外沿依次点红、蓝、黑、白四个角。'
const colorNames=['白','黑','红','蓝']
const corners=[56,63,0,7] // references in symbol order
const belt=Array.from({length:6},(_,i)=>[i+1,57+i,8*(i+1),8*(i+1)+7]).flat()
const payload=Array.from({length:36},(_,i)=>9+i%6+8*Math.floor(i/6))
function whiteBalance(white,black){
 const span=white.map((v,i)=>v-black[i])
 return (rgb,scale=1)=>rgb.map((v,j)=>clamp((v*scale-black[j])/span[j],-.15,1.25))
}
function size(w,h){
 requireThat(Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>0&&h>0&&Number.isSafeInteger(w*h*4),'请使用有完整宽高的照片。')
}
// Closed-form homography from the unit square. Coordinates may reach the
// OUTER image boundary (w,h), e.g. a photograph already cropped flush.
function frame(w,h,quad){
 requireThat(Array.isArray(quad)&&quad.length===4,sequence)
 for(const p of quad){
  requireThat(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=w&&p[1]>=0&&p[1]<=h,'四个角都要在照片内。'+sequence)
 }
 const skew='积木板太小或拍得太斜，请靠近些，从上方拍全四角。'
 for(let i=0;i<4;i++){
  const [x,y]=quad[i],[a,b]=quad[(i+1)%4],[c,d]=quad[(i+2)%4]
  const cross=(a-x)*(d-b)-(b-y)*(c-a)
  requireThat(cross>0,'四角重叠、交叉或方向反了。'+sequence)
  requireThat(cross>.12*Math.hypot(a-x,b-y)*Math.hypot(c-a,d-b),skew)
 }
 const [[x,y],[a,b],[c,d],[e,f]]=quad
 const u=a-c,v=b-d,s=e-c,t=f-d,r=x-a+c-e,l=y-b+d-f,det=u*t-v*s
 const g=(r*t-l*s)/det,k=(l*u-r*v)/det
 const A=a-x+g*a,B=e-x+k*e,C=b-y+g*b,D=f-y+k*f
 const project=(i,j)=>{
  const p=i/8,q=j/8,scale=1+g*p+k*q
  return [(A*p+B*q+x)/scale,(C*p+D*q+y)/scale]
 }
 // The foreshortened edge can be much smaller than the mean cell. Check
 // resolution perpendicular to BOTH lattice directions at every corner.
 let resolution=Infinity
 for(const i of [0,8])for(const j of [0,8]){
  const [u,v]=project(i,j),[a,b]=project(i?7:1,j),[c,d]=project(i,j?7:1)
  const altitude=Math.abs((a-u)*(d-v)-(b-v)*(c-u))/Math.max(Math.hypot(a-u,b-v),Math.hypot(c-u,d-v))
  resolution=Math.min(resolution,altitude)
 }
 requireThat(Number.isFinite(resolution)&&resolution>=3,skew)
 return {project,resolution,mat:[A,B,x,C,D,y,g,k]}
}
// Sample a square on the top of the brick, deliberately avoiding its seams.
// The channel median suppresses small stud glints and the dark lip below a
// stud. Retain the individual samples for a second, independent vote.
function sample(img,project,i){
 const {data,width,height}=img,x=i%8,y=i>>3
 const points=[]
 for(let j=0;j<13;j++)for(let k=0;k<13;k++){
  const [a,b]=project(x+.17+k*.055,y+.17+j*.055)
  const pos=4*(Math.min(height-1,Math.floor(b))*width+Math.min(width-1,Math.floor(a)))
  if(data[pos+3]>=205)points.push([data[pos],data[pos+1],data[pos+2]])
 }
 return {x,y,points,cover:points.length/169,rgb:points.length?medRGB(points):null}
}
// All 24 edge bricks have the same pigment. Opposite pairs estimate the
// log illumination gradient, without relying on the yellow's absolute RGB.
// Medians prevent a finger on one edge from biasing the other three edges.
function shading(patches){
 const lx=[],ly=[]
 const light=p=>Math.log(10+.46*p.rgb[0]+.54*p.rgb[1])
 function compare(a,b,row){
  const u=patches[a],v=patches[b]
  if(u.cover>.65&&v.cover>.65)row.push((light(v)-light(u))/7)
 }
 for(let i=1;i<=6;i++){
  compare(8*i,8*i+7,lx)
  compare(i,i+56,ly)
 }
 const slope=a=>a.length>=3?clamp(median(a),-.11,.11):0
 const dx=slope(lx),dy=slope(ly)
 for(const p of patches)if(p.rgb){
  p.scale=Math.exp((3.5-p.x)*dx+(3.5-p.y)*dy)
  p.lit=p.rgb.map(v=>v*p.scale)
 }
}
function calibrate(patches){
 const ref=corners.map(i=>patches[i])
 ref.forEach((p,i)=>requireThat(p.cover>=.65,colorNames[i]+'色参考格不完整，请拍全四个角。'))
 const [white,black,red,blue]=ref.map(p=>p.lit)
 const span=white.map((v,i)=>v-black[i])
 const contrast=.3*span[0]+.55*span[1]+.15*span[2]
 requireThat(contrast>47&&Math.min(...span)>20,'黑白参考格顺序或明暗异常。'+sequence+'避开阴影与反光。')
 // White point and black level are measured separately in each channel.
 // This also compensates for warm indoor light or a cool automatic cast.
 const balanced=whiteBalance(white,black)
 const r=balanced(red),b=balanced(blue)
 requireThat(r[0]-Math.max(r[1],r[2])>.16&&r[1]<.72*r[0]&&r[0]>.25,'没有认出红色参考格。'+sequence)
 requireThat(b[2]-b[0]>.19&&b[2]-b[1]>.075&&b[2]>.22,'没有认出蓝色参考格。'+sequence)
 const refs=ref.map(p=>p.rgb.slice())
 const yellows=belt.filter(i=>{
  const p=patches[i]
  if(p.cover<.55)return false
  const [r,g,b]=balanced(p.lit)
  return Math.min(r,g)>.25&&r-b>.19&&g-b>.12&&r>g*.67
 })
 requireThat(yellows.length>=12,'黄色边框不完整。请点最外沿的四个角，保留整圈黄砖。')
 const model={balanced,refs,contrast,border:yellows.length,centres:ref.map(p=>features(balanced(p.lit)))}
 ref.forEach((p,i)=>requireThat(classify(p,model).score>=.35,colorNames[i]+'色参考格被遮挡或反光。请重拍后再标角。'))
 return model
}
// Opponent coordinates separate hue from brightness. Chroma is damped close
// to black to avoid exaggerating sensor noise on black ABS in shadow.
function features([r,g,b]){
 const m=.32+Math.max(0,r,g,b)
 return [.32*r+.52*g+.16*b,1.35*(r-g)/m,1.35*(b-g)/m,(r-b)/m,.39*r,.39*g,.39*b]
}
function distance(a,b){
 let d=0
 for(let i=0;i<a.length;i++)d+=(a[i]-b[i])**2
 return Math.sqrt(d)
}
function classify(p,model){
 if(!p.rgb)return {cell:0,score:0}
 const {balanced,centres}=model
 const values=v=>features(balanced(v,p.scale))
 const representative=values(p.rgb)
 const dist=centres.map(c=>distance(representative,c))
 const cell=dist.indexOf(Math.min(...dist)),others=[0,1,2,3].filter(i=>i!==cell)
 const separation=others.map(i=>distance(centres[cell],centres[i]))
 const fit=dist[cell]/Math.min(...separation)
 const margin=Math.min(...others.map((i,j)=>(dist[i]-dist[cell])/separation[j]))
 let agree=0
 for(const pixel of p.points){
  const c=values(pixel),winner=distance(c,centres[cell])
  if(others.every(i=>distance(c,centres[i])>=winner))agree++
 }
 const consensus=agree/p.points.length
 // A voted yellow/green intrusion can have a clear winner amongst the four
 // inks while remaining far from all four. Require absolute fit as well.
 const score=Math.min(clamp((margin-.02)/.72),clamp((.67-fit)/.55),clamp((consensus-.44)/.46),clamp((p.cover-.40)/.50))
 return {cell,margin,consensus,score:Math.round(score*1000)/1000}
}
// When the white corner is overexposed it can lose the colour cast of the
// light. Estimate only its clipped channels from other bright white tiles.
// Require three independent witnesses, excluding the tile being scored.
// No calibration uses a decoded address, expected pattern or check digits.
function photoCalibration(model,patches){
 const white=patches[corners[0]],black=patches[corners[1]]
 if(white.rgb.filter(v=>v>=250).length<2)return ()=>model
 const pool=payload.map(i=>patches[i]).filter(p=>{
  if(p.cover<.95)return false
  const relative=model.balanced(p.lit)
  if(Math.min(...relative)<.62||Math.max(...relative)<.90)return false
  const r=classify(p,model)
  return r.cell===0&&r.consensus>=.92&&r.margin>.4
 })
 if(pool.length<4)return ()=>model
 return point=>{
  const typical=medRGB(pool.filter(p=>p!==point).map(p=>p.lit))
  const corrected=white.lit.map((v,i)=>white.rgb[i]>=250?typical[i]:v)
  const balanced=whiteBalance(corrected,black.lit)
  const centres=corners.map((k,i)=>features(balanced(i===0?corrected:patches[k].lit)))
  return {balanced,centres}
 }
}
function read(image,quad){
 const {width,height,data}=image||{}
 size(width,height)
 requireThat(ArrayBuffer.isView(data)&&data.BYTES_PER_ELEMENT===1&&data.length===width*height*4,'需要完整的 RGBA 照片数据。')
 const {project,resolution}=frame(width,height,quad)
 const patches=Array.from({length:64},(_,i)=>sample(image,project,i))
 shading(patches)
 const model=calibrate(patches),forTile=photoCalibration(model,patches)
 const cells=[],scores=[],uncertain=[],centers=[]
 for(const [n,i] of payload.entries()){
  const p=patches[i],{cell,score}=classify(p,forTile(p))
  cells.push(cell);scores.push(score)
  centers.push(project(p.x+.5,p.y+.5))
  if(score<.50)uncertain.push(n)
 }
 // This is a quality indicator, not the probability of a valid code. A
 // well photographed but deliberately swapped colour cannot be detected
 // without the independent format checks made by the portal itself.
 const confidence=Math.round(1000*Math.min(
  scores.reduce((s,v)=>s+v,0)/36,.45+.55*Math.min(...scores),
  clamp(resolution/7),clamp(model.contrast/110),model.border/24
 ))/1000
 return {cells,uncertain,confidence,scores,refs:model.refs,centers,border:model.border}
}
// A local practice photograph. The default is the smooth 3068b on the blue
// base from the build sheet. A studded fixture tests more severe glare.
// The reader only ever sees the resulting pixels, not the symbol sequence.
function synth(cells,options={}){
 requireThat((Array.isArray(cells)||ArrayBuffer.isView(cells))&&cells.length===36&&Array.from(cells).every(c=>Number.isInteger(c)&&c>=0&&c<4),'需要 36 格白、黑、红、蓝的色号。')
 const {
  width=800,height=650,noise=3,seed=619,studs=false,
  quad=[[.226*width,.117*height],[.773*width,.064*height],[.86*width,.822*height],[.16*width,.91*height]],
  gains=[1,.981,.947],gradient=[-.11,-.08],glare=.35,
  palette=[[246,248,246],[14,27,37],[205,33,18],[11,91,193],[248,205,46]]
 }=options
 size(width,height)
 requireThat(width*height<=8000000,'示例图请限制在 800 万像素以内。')
 const {mat,resolution}=frame(width,height,quad)
 requireThat(Number.isFinite(seed)&&Number.isFinite(noise)&&noise>=0&&Array.isArray(gains)&&gains.length===3&&gains.every(Number.isFinite)&&
  Array.isArray(gradient)&&gradient.length===2&&gradient.every(Number.isFinite)&&Number.isFinite(glare)&&
  Array.isArray(palette)&&palette.length===5&&palette.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)),'示例图的光照或颜色参数不完整。')
 const [a,b,c,d,e,f,g,h]=mat
 const A=8*(e-f*h),B=8*(c*h-b),C=8*(b*f-c*e)
 const D=8*(f*g-d),E=8*(a-c*g),F=8*(c*d-a*f)
 const G=d*h-e*g,H=b*g-a*h,I=a*e-b*d
 const data=new Uint8ClampedArray(width*height*4)
 const colors=Array(64).fill(4)
 corners.forEach((i,j)=>colors[i]=j)
 payload.forEach((i,j)=>colors[i]=cells[j])
 const [rx,gy,bz]=gains,[sx,sy]=gradient,aa=Math.min(.023,.6/resolution)
 const rng=(()=>{let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}})()
 const norm=(x,y)=>Math.sqrt(x*x+y*y)
 const fade=(d,delta)=>clamp(.5-d/(2*delta))
 const pigment=(x,y)=>palette[colors[clamp(Math.floor(x),0,7)+8*clamp(Math.floor(y),0,7)]]
 for(let j=0,offset=0;j<height;j++)for(let i=0;i<width;i++,offset+=4){
  const x=i+.5,y=j+.5,t=G*x+H*y+I
  const u=(A*x+B*y+C)/t,v=(D*x+E*y+F)/t
  const light=clamp(1+sx*(u/8-.5)+sy*(v/8-.5),.37,1.5)
  let R,Gc,Bl
  if(u>=0&&u<8&&v>=0&&v<8){
   const col=Math.floor(u),row=Math.floor(v),px=u-col,py=v-row
   const rgb=palette[colors[col+8*row]]
   // Rounded brick lip and the slight occlusion in each joint.
   const wx=.5-Math.abs(px-.5),wy=.5-Math.abs(py-.5)
   const boundary=Math.min(wx,wy)
   let level=1-.40*fade(boundary-.011,aa)-.22*fade(boundary-.003,aa)
   let white=(px<.5&&wx<wy||py<.5&&wy<=wx)?38*fade(Math.abs(boundary-.020)-.005,aa):0
   if(studs){
    const k=px<.5?.25:.75,l=py<.5?.25:.75
    const cx=px-k-.005,cy=py-l+.041
    const radius=.149,r=norm(cx,cy)
    const body=norm(px-k-.005,py-l+.008),cast=norm(px-k-.036,py-l-.023)
    const side=fade(Math.min(body,r)-radius,aa)
    const top=fade(r-radius,aa)
    level*=1-.23*fade(cast-radius,.034)*(1-top)
    level*=1-side*(1-top)*(.21+.14*clamp(.5+cx*3))
    level+=top*.025
    const along=clamp(.53-2.9*cx-2.8*cy)
    const rim=fade(Math.abs(r-radius+.008)-.006,aa)
    level-=rim*(1-along)*.28
    white+=rim*along*65
    white+=glare*176*clamp(1-((cx+.068)**2+2*(cy+.075)**2)/.0029)
   }else{
    // Slightly different normals on neighbouring tiles break up the
    // reflection of two panes of the same window.
    const pane=u+v*.55+.13*Math.sin(row*47+col*19)
    const gloss=fade(Math.abs(pane-3.4)-.42,.19)+fade(Math.abs(pane-4.6)-.34,.17)
    level*=1-.095*fade(boundary-.029,.025)+.022*(1-px-py)
    white+=glare*(32*gloss+21*clamp((7-pane)/5))
    white+=23*fade(Math.abs(boundary-.029)-.005,aa)
   }
   white+=glare*24*clamp(1-Math.abs(v-u*.46-.94)*.78)
   const lum=level*light
   R=rgb[0]*lum+white;Gc=rgb[1]*lum+white;Bl=rgb[2]*lum+white
  }else if(u>-.018&&u<8.05&&v>=0&&v<8.19&&u>=-.018*v/8&&u<8+.05*v/8&&v>=8){
   const rgb=pigment(u,7),joint=fade(Math.abs(u-Math.round(u))-.012,aa)
   const base=v>(studs?8.151:8.096),shade=(base?.69:.74*(1-.36*joint))*light
   R=(base?55:rgb[0])*shade;Gc=(base?168:rgb[1])*shade;Bl=(base?203:rgb[2])*shade
  }else{
   const dz=Math.max(-v,v-8.17,0),du=Math.max(-u,u-8,0)
   const shadow=fade(norm(Math.max(.11-u,u-8.15,0),Math.max(.11-v,v-8.30,0))-.08,.34)
   const contact=fade(norm(dz,du)-.025,.105)
   const Y=y/height,X=x/width
   const grain=Y*391+13*X+1.1*Math.sin(4*X+29*Y)+1.8*Math.sin(11*X-3*Y)
   const wave=6*Math.sin(grain*.25)+3*Math.sin(grain*1.76)+4*Math.sin(grain*.04+3)
   const lum=(1-.18*shadow-.42*contact)*(.99+.095*(.7-X-Y))
   R=(222+wave)*lum;Gc=(183+wave)*lum;Bl=(138+.85*wave)*lum
  }
  const gray=(rng()+rng()-1)*noise
  data[offset]=R*rx+gray+(rng()-.5)*2*noise
  data[offset+1]=Gc*gy+gray+(rng()-.5)*2*noise
  data[offset+2]=Bl*bz+gray+(rng()-.5)*2*noise
  data[offset+3]=255
 }
 return {width,height,data,quad:quad.map(p=>p.slice())}
}
const api={read,synth}
if(root)root.StreetPortalVision=api
if(typeof module!=='undefined')module.exports=api
})(typeof window==='undefined'?null:window)
