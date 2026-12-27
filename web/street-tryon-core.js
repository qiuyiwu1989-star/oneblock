// A4 reference plane. All lengths are millimetres. Screen v increases down,
// world X points to the right on the sheet, Z toward the near edge, Y up.
;(function(root){
'use strict'
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const need=(ok,message)=>{if(!ok)throw Error(message)}
const rad=Math.PI/180
const norm=a=>Math.hypot(...a)
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=a=>{const d=norm(a);return a.map(s=>s/d)}
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0)
const landscape={width:297,depth:210},portrait={width:210,depth:297}
const sheet=short=>short?portrait:landscape
const corners=(w,d)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
const sheetCorners=short=>corners(sheet(short).width,sheet(short).depth)
const failShape='这四个角无法围成纸面。请从最远一边的左角开始，顺时针点四角。'
function solve(rows){
 for(let i=0;i<8;i++){
  let k=i
  for(let j=i+1;j<8;j++)if(Math.abs(rows[j][i])>Math.abs(rows[k][i]))k=j
  const pivot=rows[k][i]
  need(Math.abs(pivot)>1e-9,failShape)
  if(i!==k)[rows[i],rows[k]]=[rows[k],rows[i]]
  for(let c=i;c<=8;c++)rows[i][c]/=pivot
  for(let j=0;j<8;j++)if(j!==i){
   const t=rows[j][i]
   for(let c=i;c<=8;c++)rows[j][c]-=t*rows[i][c]
  }
 }
 return rows.map(r=>r[8])
}
function geometry(w,h,points){
 need(Number.isFinite(w)&&Number.isFinite(h)&&Math.min(w,h)>=64&&Math.max(w,h)<=50000,'照片分辨率不足。')
 need(Array.isArray(points)&&points.length===4,'需要按顺时针选出四个纸角。')
 const p=points.map(v=>{
  need(v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=0&&v.x<=w&&v.y>=0&&v.y<=h,'纸角需要在画面内。')
  return [v.x,v.y]
 })
 const scale=Math.max(w,h),rows=[]
 let edge=Infinity,sine=1,area=0
 for(let j=0;j<4;j++){
  const [x,y]=p[j],[r,s]=p[(j+1)%4],[t,k]=p[(j+2)%4]
  const a=Math.hypot(r-x,s-y),b=Math.hypot(t-r,k-s)
  const det=(r-x)*(k-s)-(s-y)*(t-r)
  need(det>0&&a>1&&b>1,failShape)
  edge=Math.min(edge,a)
  sine=Math.min(sine,det/(a*b))
  area+=(x*s-r*y)/2
  const [X,Z]=corners(2,2)[j],u=(x-w/2)/scale,v=(y-h/2)/scale
  rows.push([X,Z,1,0,0,0,-u*X,-u*Z,u],[0,0,0,X,Z,1,-v*X,-v*Z,v])
 }
 const coverage=area/(w*h)
 need(edge>=16&&coverage>=.006,'纸面太小，无法可靠估算比例。请靠近一些，完整拍到整张 A4 纸。')
 need(sine>.095,'纸面太扁，试着从更高的位置拍摄。')
 const matrix=solve(rows)
 need(1-Math.abs(matrix[6])-Math.abs(matrix[7])>.09,'纸边透视过强，请把纸放在画面中央重新拍摄。')
 return {width:w,height:h,scale,coverage,edge,sine,matrix}
}
function fit(data,short){
 const paper=sheet(short),sx=paper.width/2,sz=paper.depth/2
 const H=data.matrix.map((v,j)=>j%3===0?v/sx:j%3===1?v/sz:v)
 const [a,b,c,d,e,f,g,h]=H
 // Fit one focal length from two constraints (equal scale and orthogonal
 // axes). This assumes square pixels and a centred optical axis. When the
 // sheet is almost parallel to the sensor, focal length is not observable.
 const U=a*a+d*d-b*b-e*e,V=2*(a*b+d*e),W=g*g-h*h,Q=2*g*h
 const r=-(U*W+V*Q)/(W*W+Q*Q)
 const measured=Math.hypot(data.matrix[6],data.matrix[7])>.022&&Number.isFinite(r)&&r>.36**2&&r<3.2**2
 const focal=measured?Math.sqrt(r):.93
 const right=[a/focal,d/focal,g],forward=[b/focal,e/focal,h]
 const len=(norm(right)+norm(forward))/2
 const normal=unit(cross(forward,right))
 const error=Math.hypot(U+focal*focal*W,V+focal*focal*Q)/(a*a+d*d+b*b+e*e+focal*focal*(g*g+h*h))
 const baseTilt=Math.asin(clamp(-normal[2],-1,1))/rad
 return {H,paper,short,focal,measured,error,len,normal,baseTilt}
}
function calibrate(width,height,points,short){
 const data=geometry(width,height,points)
 const wide=fit(data,false),tall=fit(data,true)
 const chosen=short==null?(wide.error<=tall.error+.02?wide:tall):short?tall:wide
 const other=chosen.short?wide:tall,alternate=other.error+.16<chosen.error
 const {baseTilt,error,measured}=chosen
 need(baseTilt>4&&Number.isFinite(baseTilt)&&Number.isFinite(error),'俯拍角度过小，请靠近纸面中心的上方再拍。')
 const notes=[]
 if(alternate)notes.push('请核对第 1 到 2 角是否选对长边或短边')
 if(data.coverage<.045||data.edge<64)notes.push('纸面偏小，误差会放大')
 if(data.sine<.37||baseTilt<18)notes.push('拍摄角度偏低，建议再俯拍一些')
 if(!measured)notes.push('无法从纸面稳定求出焦距，使用模拟镜头')
 if(error>.14&&!alternate)notes.push('纸边与矩形比例偏差较大，请微调四角')
 const confidence=alternate||error>.24||data.coverage<.019||data.edge<32||data.sine<.22?'low':notes.length||error>.08?'fair':'good'
 return tilt({...data,...chosen,alternate,notes,confidence},baseTilt)
}
function tilt(solution,angle){
 need(Number.isFinite(angle),'请检查俯拍角度。')
 const a=clamp(angle,4,90),[x,y]=solution.normal,s=Math.hypot(x,y)
 const d=Math.cos(a*rad)*solution.focal*solution.len
 const up=[s>1e-10?x/s*d:0,s>1e-10?y/s*d:-d,-Math.sin(a*rad)*solution.len]
 return {...solution,up,angle:a}
}
function project(m,x,z,y=0){
 const [a,b,c,d,e,f,g,h]=m.H,[i,j,k]=m.up
 const depth=g*x+h*z+1+k*y
 return {x:m.width/2+m.scale*(a*x+b*z+c+i*y)/depth,y:m.height/2+m.scale*(d*x+e*z+f+j*y)/depth,depth}
}
function unproject(m,x,y){
 const [a,b,c,d,e,f,g,h]=m.H,u=(x-m.width/2)/m.scale,v=(y-m.height/2)/m.scale
 const A=a-u*g,B=b-u*h,C=u-c,D=d-v*g,E=e-v*h,F=v-f
 const den=A*E-B*D
 if(!Number.isFinite(den)||Math.abs(den)<1e-14)return null
 const X=(C*E-B*F)/den,Z=(A*F-C*D)/den
 return g*X+h*Z+1>.09?{x:X,z:Z}:null
}
// Row-major world-to-view transform for Three.js. A non-Euclidean
// calibration still maps all four floor points exactly onto their pixels.
function camera(m){
 const [a,b,c,d,e,f,g,h]=m.H,[i,j,k]=m.up
 const view=[a/m.focal,i/m.focal,b/m.focal,c/m.focal,-d/m.focal,-j/m.focal,-e/m.focal,-f/m.focal,-g,-k,-h,-1].map(v=>v/m.len)
 return {view:[...view,0,0,0,1],fov:2*Math.atan(m.height/(2*m.focal*m.scale))/rad,aspect:m.width/m.height,near:.015/m.len,far:45/m.len}
}
function footprint(pose){
 const a=pose.turn*rad,c=Math.cos(a),s=Math.sin(a)
 return corners(128,128).map(([x,z])=>({x:pose.x+x*c-z*s,z:pose.z+x*s+z*c}))
}
function box(m,pose,body){
 const base=footprint(pose),bottom=base.map(({x,z})=>project(m,x,z)),top=base.map(({x,z})=>project(m,x,z,body))
 const all=bottom.concat(top),xs=all.map(p=>p.x),ys=all.map(p=>p.y)
 const depth=Math.min(...all.map(p=>p.depth))
 const safe=depth>.1&&Math.max(...all.map(p=>p.depth))<8&&Math.hypot(pose.x,pose.z)<2500
 const left=Math.min(...xs),right=Math.max(...xs),high=Math.min(...ys),low=Math.max(...ys)
 const clipped=left<0||high<0||right>m.width||low>m.height||!safe
 const center=project(m,pose.x,pose.z)
 const onImage=center.x>=0&&center.x<=m.width&&center.y>=0&&center.y<=m.height
 const outside=base.some(p=>Math.abs(p.x)>m.paper.width/2+.01||Math.abs(p.z)>m.paper.depth/2+.01)
 return {bottom,top,left,right,high,low,center,clipped,depth,safe,onImage,outside}
}
// Prefer the centre of the paper. For an unusually tall model search for
// a better foot point, never shrink the bricks to make them fit the image.
function place(m,body,turn=0){
 let best=null,score=Infinity
 function tryPoint(p){
  if(!p)return
  const pose={x:p.x,z:p.z,turn},b=box(m,pose,body)
  if(!b.safe||!b.onImage)return
  const overflow=Math.max(0,.012-b.left/m.width,b.right/m.width-.988,.012-b.high/m.height,b.low/m.height-.988)
  const q=overflow*32+Math.hypot(p.x,p.z)/1000
  if(q<score){best=pose;score=q}
 }
 tryPoint({x:0,z:0})
 if(score===0)return best
 for(let j=0;j<13;j++)for(let i=0;i<9;i++)tryPoint(unproject(m,m.width*(.22+.07*i),m.height*(.26+j*.05)))
 return best
}
function dimensions(B,parts){
 const v=B.check(parts)
 return {width:128,depth:128,body:Math.round(v.max*32)/10,plates:v.max,count:parts.length}
}
// The local sample and the physical test use one known pinhole camera.
function sample(body=0){
 const distance=Math.max(1,body/285),aim=Math.max(69,body*.38)
 const width=1600,height=1100,eye=[310*distance,aim+311*distance,650*distance],target=[0,aim,0],fov=36
 const back=unit(eye.map((x,i)=>x-target[i])),right=unit(cross([0,1,0],back)),up=cross(back,right)
 const focal=height/(2*Math.tan(fov*rad/2))
 function screen(x,z,y=0){
  const p=[x-eye[0],y-eye[1],z-eye[2]],d=-dot(p,back)
  return {x:width/2+focal*dot(p,right)/d,y:height/2-focal*dot(p,up)/d}
 }
 return {width,height,eye,target,fov,points:sheetCorners(false).map(([x,z])=>screen(x,z)),screen}
}
const api={sheet,sheetCorners,calibrate,tilt,project,unproject,camera,footprint,box,place,dimensions,sample}
if(typeof module==='object'&&module.exports)module.exports=api
else root.StreetTryOnCore=api
})(typeof window==='undefined'?globalThis:window)
