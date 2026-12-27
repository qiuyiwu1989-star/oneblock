'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const V=require('../web/street-portal-vision.js')
const rgb=[[242,240,244],[12,24,30],[198,30,14],[8,88,179],[242,203,34]]
const generator=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const payload=seed=>{
 const next=generator(seed)
 return Array.from({length:36},()=>Math.floor(next()*4))
}
// Independent fixture. The first / last rows are printed explicitly so a
// shared orientation or symbol-order error in synth and read cannot pass.
function pattern(cells){
 const rows=[[2,4,4,4,4,4,4,3]]
 for(let i=0;i<6;i++)rows.push([4,...cells.slice(6*i,6*i+6),4])
 rows.push([0,4,4,4,4,4,4,1])
 return rows
}
function fill(img,u,v,color){
 const step=img.width/8
 for(let y=0;y<step;y++)for(let x=0;x<step;x++){
  const offset=4*((step*v+y)*img.width+step*u+x)
  const pixel=typeof color==='function'?color(x,y):color
  img.data.set(pixel,offset)
  if(pixel.length===3)img.data[offset+3]=255
 }
}
function plate(cells,step=18){
 const width=step*8,height=width,data=new Uint8ClampedArray(width*height*4)
 const img={width,height,data,quad:[[0,0],[width,0],[width,height],[0,height]]}
 pattern(cells).forEach((row,v)=>row.forEach((k,u)=>fill(img,u,v,rgb[k])))
 return img
}
// An independently specified camera maps (u,v) on the unit square to the
// image. For each pixel, solve the corresponding pair of linear equations.
function camera(cells,seed=31){
 const width=350,height=303,data=new Uint8ClampedArray(width*height*4),next=generator(seed)
 const face=pattern(cells)
 const forward=(u,v)=>[(265-10*u-166*v)/(1-.17*u+.04*v),(35+156*u+26*v)/(1-.17*u+.04*v)]
 const quad=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>forward(u,v))
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const x=i+.5,y=j+.5,m=4*(j*width+i)
  const a=-10+x*.17,b=-166-x*.04,c=x-265,d=156+y*.17,e=26-y*.04,f=y-35
  const u=(c*e-b*f)/(a*e-b*d),v=(a*f-c*d)/(a*e-b*d)
  if(u<0||u>=1||v<0||v>=1)continue
  const ink=rgb[face[Math.floor(v*8)][Math.floor(u*8)]]
  const edge=Math.min((8*u)%1,(8*v)%1,1-(8*u)%1,1-(8*v)%1)
  const light=(.63+.38*u+.16*v)*(edge<.055?.48:1)
  const dx=(u*16)%1,dy=(v*16)%1,r=Math.hypot(dx-.5,dy-.5)
  const glare=r<.155?150:r>.235&&r<.355?(dx<.36?48:-30):0
  for(let ch=0;ch<3;ch++)data[m+ch]=(ink[ch]*light+glare)*[1.15,.92,.72][ch]+8+42*(next()-.5)
  data[m+3]=255
 }
 return {width,height,data,quad,forward}
}
function quality(r){
 assert.equal(r.cells.length,36)
 assert.equal(r.scores.length,36)
 assert.ok([...r.scores,r.confidence].every(q=>Number.isFinite(q)&&q>=0&&q<=1))
 assert.deepEqual(r.uncertain,[...new Set(r.uncertain)].sort((a,b)=>a-b))
 assert.ok(r.uncertain.every(i=>Number.isInteger(i)&&i>=0&&i<36))
 assert.ok(r.cells.every(c=>Number.isInteger(c)&&c>=0&&c<4))
 assert.ok(r.centers.length===36&&r.centers.every(p=>p.every(Number.isFinite)))
}
test('未留白照片允许角点压边，固定四角与逐行编号，参考色按白黑红蓝返回',()=>{
 for(const cells of [payload(5),...[0,1,2,3].map(c=>Array(36).fill(c))]){
  const frame=plate(cells)
  const original=structuredClone(frame),r=V.read(frame,frame.quad)
  quality(r)
  assert.deepEqual(r.cells,cells)
  assert.deepEqual(r.uncertain,[])
  assert.equal(r.border,24)
  assert.deepEqual(r.refs,rgb.slice(0,4))
  assert.ok(r.confidence>.9)
  assert.deepEqual(r.centers[0],[27,27])
  assert.deepEqual(r.centers[35],[117,117])
  assert.deepEqual(frame,original)
 }
})
test('横转九十度、非平行四边、偏暖灯光、凸点阴影与镜面反光，允许小幅标角误差',()=>{
 const cells=payload(702),img=camera(cells)
 const marked=img.quad.map(([x,y],i)=>[x+(i%2?1.8:-1),y+1.6])
 const r=V.read(img,marked)
 quality(r)
 assert.deepEqual(r.cells,cells)
 assert.deepEqual(r.uncertain,[])
 for(let n=0;n<36;n++){
  const [x,y]=img.forward((1.5+n%6)/8,(1.5+Math.floor(n/6))/8)
  assert.ok(Math.hypot(x-r.centers[n][0],y-r.centers[n][1])<4)
 }
})
test('逐格标出中间色、异色、遮挡与半块混色，拒绝把校验当作读色',()=>{
 const cells=payload(41),img=plate(cells,24)
 const good=V.read(img,img.quad)
 fill(img,1,1,[130,130,130])
 fill(img,6,1,rgb[4])
 fill(img,3,2,[255,255,255,0])
 fill(img,6,6,x=>x<12?rgb[1]:rgb[0])
 const r=V.read(img,img.quad)
 quality(r)
 assert.deepEqual(r.uncertain,[0,5,8,35])
 assert.ok(r.confidence<good.confidence)
 for(let i=0;i<36;i++)if(!r.uncertain.includes(i))assert.equal(r.cells[i],cells[i])
 // A correctly observed substitution is still a substitution. Format /
 // payload validation belongs to the caller, outside the vision algorithm.
 const changed=plate(cells),newFirst=(cells[0]+1)%4
 fill(changed,1,1,rgb[newFirst])
 assert.deepEqual(V.read(changed,changed.quad).cells,[newFirst,...cells.slice(1)])
})
test('白角过曝时用其他亮白内格校准偏色，灰色、异色、透明和混色格仍须核对',()=>{
 const cast=[[166,252,168],[8,25,24],[149,40,13],[5,105,141],[161,235,35]]
 function exposed(cells){
  const img=plate(cells,24)
  pattern(cells).forEach((row,v)=>row.forEach((k,u)=>fill(img,u,v,cast[k])))
  fill(img,0,7,[255,255,255])
  return img
 }
 const cells=Array.from({length:36},(_,i)=>i%4),img=exposed(cells)
 const good=V.read(img,img.quad)
 assert.deepEqual(good.cells,cells)
 assert.deepEqual(good.uncertain,[])
 fill(img,1,1,[87,139,96])
 fill(img,6,1,cast[4])
 fill(img,3,2,[255,255,255,0])
 fill(img,6,6,x=>x<12?cast[1]:cast[0])
 const r=V.read(img,img.quad)
 quality(r)
 assert.deepEqual(r.uncertain,[0,5,8,35])
 // A few isolated pale patches cannot act as their own white reference.
 const sparse=exposed([0,0,0,...Array(33).fill(2)])
 assert.deepEqual(V.read(sparse,sparse.quad).uncertain,[0,1,2])
})
test('局部遮挡黄框仍能读色，全无黄框须重新标角',()=>{
 const cells=payload(192),img=plate(cells)
 for(let i=1;i<=4;i++)fill(img,i,0,[0,0,0,0])
 const r=V.read(img,img.quad)
 assert.deepEqual(r.cells,cells)
 assert.equal(r.border,20)
 for(let j=1;j<7;j++)for(const k of [0,7]){
  fill(img,j,k,rgb[0]);fill(img,k,j,rgb[0])
 }
 assert.throws(()=>V.read(img,img.quad),/黄/)
})
test('黑白反向、蓝红互换、浅色替代、角被裁掉，给出可操作的中文错误',()=>{
 for(const [edits,expected] of [
  [[[0,7,rgb[1]],[7,7,rgb[0]]],/黑白/],
  [[[0,0,rgb[3]],[7,0,rgb[2]]],/红/],
  [[[0,0,rgb[4]]],/红/],
  [[[7,0,rgb[0]]],/蓝/],
  [[[7,7,[13,15,18,0]]],/黑/],
  [[[0,7,[33,42,49]]],/黑白/]
 ]){
  const img=plate(payload(3))
  for(const args of edits)fill(img,...args)
  assert.throws(()=>V.read(img,img.quad),expected)
 }
})
test('拒绝交叉、凹陷、倒序、缺角、极窄、非法像素坐标和不完整图像',()=>{
 const img=plate(payload(1)),[a,b,c,d]=img.quad
 for(const q of [[],[a,b,c],[a,a,b,d],[a,d,c,b],[a,c,d,b],[a,b,[12,5],d],
    [b,c,d,a],[[NaN,3],b,c,d],[[0,-1],b,c,d],[[1,1],[6,1],[6,2],[1,2]],[[0,0],[144,0],[144,4],[0,4]]]){
  assert.throws(()=>V.read(img,q),/[\u4e00-\u9fa5]/)
 }
 for(const bad of [undefined,{}, {...img,width:-5},{...img,width:12.3},{...img,data:new Uint8ClampedArray(78)},{...img,data:[]}]){
  assert.throws(()=>V.read(bad,img.quad),/[\u4e00-\u9fa5]/)
 }
})
test('示例可直接交给 ImageData，不保留原色码，不依赖浏览器 DOM',()=>{
 const cells=payload(417)
 const sample=V.synth(Object.freeze(cells))
 assert.equal(sample.width,800)
 assert.equal(sample.height,650)
 assert.ok(sample.data instanceof Uint8ClampedArray)
 assert.equal(sample.data.length,4*sample.width*sample.height)
 assert.deepEqual(Object.keys(sample).sort(),['data','height','quad','width'])
 assert.deepEqual(V.read(sample,sample.quad).cells,cells)
 const world={window:{}}
 vm.runInNewContext(fs.readFileSync(require.resolve('../web/street-portal-vision.js'),'utf8'),world)
 const r=world.window.StreetPortalVision.read(sample,sample.quad)
 assert.deepEqual(Array.from(r.cells),cells)
 assert.deepEqual(Array.from(r.uncertain),[])
 for(const bad of [null,'',[],Array(36).fill(4),Array(36).fill(.2)])assert.throws(()=>V.synth(bad),/36/)
 assert.throws(()=>V.synth(cells,{width:16000,height:16000}),/像素/)
 const small={width:142,height:116,seed:7}
 assert.deepEqual(V.synth(cells,small),V.synth(cells,small))
})
test('固定种子随机噪声、投影、光照渐变、白平衡与手指标角偏差',()=>{
 const next=generator(7283),range=(a,b)=>a+(b-a)*next()
 const palette=[[255,255,255],[5,19,29],[201,26,9],[0,85,191],[242,205,55]]
 const n=process.env.PORTAL_STRESS==='1'?250:16
 let flagged=0
 for(let i=0;i<n;i++){
  const cells=Array.from({length:36},()=>Math.floor(4*next()))
  const width=Math.floor(range(240,421)),height=Math.floor(range(160,390))
  const left=()=>range(.07,.32)*width,right=()=>range(.68,.93)*width
  const top=()=>range(.04,.21)*height,bottom=()=>range(.79,.96)*height
  const quad=[[left(),top()],[right(),top()],[right(),bottom()],[left(),bottom()]]
  const marked=quad.map(([x,y])=>[x+range(-.012,.012)*width,y+range(-.012,.012)*height])
  const img=V.synth(cells,{width,height,noise:range(2,30),seed:i,studs:i%4<2,gains:Array.from({length:3},()=>range(.57,1.21)),
   gradient:[range(-.5,.5),range(-.5,.5)],glare:range(.2,2),quad,...(i%2?{palette}:{})})
  const r=V.read(img,marked)
  quality(r)
  assert.deepEqual(r.cells,cells,'第 '+i+' 张')
  flagged+=r.uncertain.length
  if(i===15)assert.ok(flagged<.04*16*36,'首批 16 张也须满足默认样本要求')
 }
 assert.ok(flagged<.04*n*36,'应能自动区分绝大部分清晰格')
})
