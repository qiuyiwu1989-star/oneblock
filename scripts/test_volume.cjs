'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const ctx=require('./street-server.cjs').library()
for(const script of ['photo-engine','street-review','street-kit-check','street-brickwork']){
 const file=path.join(__dirname,'../web/'+script+'.js')
 vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file})
}
const V=require('../web/street-volume-core.js')
const C=V.create(ctx),{B,PhotoEngine}=ctx
function picture(draw,w=96,h=96){
 const v=V.raster(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const c=draw(x,y)
  if(c!=null)v.data.set(Array.isArray(c)?c:[...PhotoEngine.rgb(c),255],4*(x+y*w))
 }
 return v
}
function check(result){
 const {parts,review,levels,baseParts}=result,doc=B.pack(0,0,parts)
 assert.equal(review.ok,true)
 assert.equal(review.sections[0].components,1)
 assert.equal(review.checks.length,0)
 assert.equal(review.weak,0)
 assert.equal(review.flat,48)
 assert.equal(review.revision,B.revision(parts))
 assert.equal(doc.bom.reduce((n,p)=>n+p.qty,0),parts.length)
 assert.equal(new Set(doc.steps.flat()).size,parts.length)
 assert.deepEqual([...levels.flat()].map(p=>p.id),[...parts.slice(baseParts.length)].map(p=>p.id))
 assert.ok(parts.length<2500)
 let cells=0
 for(const p of levels.flat()){
  assert.equal(B.types[p.id].family,'Brick')
  assert.ok(B.ids(p.id,p.color).length>0)
  B.cells(p,(x,z)=>{assert.ok(x<16&&z<13);cells++})
 }
 assert.equal(cells,result.voxels+result.support)
}
function sample(i,opts={}){
 return C.build(C.segment(C.sample(i)),C.segment(C.sample(i,true)),{...V.examples[i],...opts})
}
test('三个原创样例从两幅剪影生成连通、可逐步搭建且大部分使用合并件的作品',()=>{
 for(let i=0;i<V.examples.length;i++){
  const r=sample(i)
  check(r)
  assert.ok(r.front.percent>=90&&r.side.percent>=90)
  assert.ok(r.singles/r.levels.flat().length<.08)
  assert.ok(r.parts.length*4<r.voxels)
  assert.ok(r.review.crossed>20)
  assert.ok(r.colors.length<=V.examples[i].colors)
  const prefix=[]
  for(const step of B.pack(0,0,r.parts).steps){
   prefix.push(...step.map(i=>r.parts[i]))
   assert.equal(B.check(prefix).weak.length,0)
  }
  assert.equal(B.revision(prefix),r.review.revision)
  assert.equal(sample(i).review.revision,r.review.revision)
 }
})
test('去底只沿边界传播，封闭白色保留。可选背景、框选、透明像素和手绘修正均生效',()=>{
 const image=picture((x,y)=>{
  if(x>77&&x<92&&y>12&&y<82)return 4
  if(x>=20&&x<65&&y>=20&&y<75){
   if(x>32&&x<48&&y>31&&y<48)return 15
   return 1
  }
  return [248+Math.round(6*x/96),251,250,255]
 })
 const full=C.segment(image)
 assert.deepEqual(full.box,[20,13,92,82])
 const cropped=C.segment(image,{crop:[10,8,69,84]})
 assert.deepEqual(cropped.box,[20,20,65,75])
 assert.equal(cropped.count,45*55)
 assert.equal(cropped.mask[40*96+40],1)
 const picked=C.segment(image,{crop:[10,8,69,84],seed:40*96+40})
 assert.equal(picked.mask[40*96+40],0)
 const edits=new Int16Array(96*96)
 V.stroke(edits,96,96,[25,40],[49,41],3,-1)
 V.stroke(edits,96,96,[51,40],[52,40],1,-2)
 V.stroke(edits,96,96,[10,30],[10,52],3,15)
 const repaired=C.segment(image,{edits})
 assert.equal(repaired.mask[40*96+31],0)
 assert.equal(repaired.mask[40*96+51],1)
 const pixel=32*96+10
 assert.equal(repaired.mask[pixel],1)
 assert.deepEqual([...repaired.data.slice(4*pixel,4*pixel+3)],[...PhotoEngine.rgb(14)])
 assert.deepEqual(C.segment(picture((x,y)=>x>22&&x<61&&y>16&&y<84?15:null)).box,[23,17,61,84])
 assert.equal(C.segment(image,{threshold:0}).count,96*96)
})
test('同一正面可由侧影约束出两种厚度，翻转方向、手调尺寸与单图估算互不混淆',()=>{
 const front=C.segment(picture((x,y)=>x>15&&x<80&&y>9&&y<86?y>50?1:4:null))
 const narrow=C.segment(picture((x,y)=>x>33&&x<61&&y>9&&y<86?2:null))
 const wide=C.segment(picture((x,y)=>x>11&&x<85&&y>9&&y<86?2:null))
 const skew=C.segment(picture((x,y)=>x>13+y/4&&x<60+y/4&&y>9&&y<86?2:null))
 const a=C.build(front,narrow),b=C.build(front,wide)
 assert.ok(a.d<b.d&&a.voxels<b.voxels)
 assert.notEqual(a.review.revision,b.review.revision)
 const l=C.build(front,skew),r=C.build(front,skew,{reverse:true})
 assert.notEqual(l.review.revision,r.review.revision)
 assert.equal(l.d,r.d)
 for(const result of [a,b,l,r]){check(result);assert.ok(!result.colors.includes(2))}
 const manual=C.build(front,null,{depth:5})
 assert.equal(manual.side,null)
 assert.equal(manual.d,5)
 assert.ok(C.build(front).d>5)
 const two=sample(0,{colors:2})
 assert.equal(two.colors.length,2)
 assert.notEqual(two.review.revision,sample(0).review.revision)
})
test('侧影中断和悬空手绘会补支撑，同层仍只有真实积木，不留悬空件',()=>{
 const blank=V.raster(96,96),edits=new Int16Array(96*96)
 V.stroke(edits,96,96,[12,24],[81,24],9,5)
 V.stroke(edits,96,96,[47,58],[47,83],10,2)
 const front=C.segment(blank,{edits})
 const result=C.build(front,null,{size:14,depth:7})
 check(result)
 assert.ok(result.support>0)
 assert.ok(result.front.percent<100)
 assert.ok(result.levels.every(row=>row.length))
})
test('带光照渐变、杂色和遮挡的程序图在多种宽度、色数和厚度下通过结构检查',()=>{
 let seed=393
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let n=0;n<32;n++){
  const wobble=rand()*7,depth=3+Math.floor(rand()*10)
  const img=picture((x,y)=>{
   const rx=(x-48-Math.sin(y/8)*wobble)/32,ry=(y-48)/41
   if(rx**2+ry**2>.95||rand()<.03)return [245,247,249,255]
   const ink=PhotoEngine.rgb([1,4,14,378,191,70][Math.floor((x+2*y)/18)%6])
   return [...ink.map(v=>v+y*.18+rand()*26-12),255]
  })
  const f=C.segment(img)
  const result=C.build(f,n%3?C.segment(C.sample(n%3,true)):null,
   {size:6+Math.floor(rand()*9),depth,colors:2+n%7,smooth:!!(n%2),round:!!(n%5),reverse:n%4===0})
  check(result)
  assert.equal(result.d,depth)
  assert.ok(result.colors.length<=2+n%7)
 }
})
test('拒绝空白、异常裁剪、错误颜色及无效分辨率，保持输入图像不变',()=>{
 const front=C.segment(C.sample(0)),copy=front.data.slice()
 assert.throws(()=>V.raster(1024,2))
 assert.throws(()=>C.build(C.segment(V.raster(96,96))))
 assert.throws(()=>C.build(front,C.segment(V.raster(96,96))))
 for(const values of [{size:15},{colors:1},{depth:13},{base:999},{colors:NaN}])assert.throws(()=>C.build(front,null,values))
 for(const values of [{threshold:999},{crop:[0,0,10,401]},{crop:[60,58,1,10]},{edits:[]}])assert.throws(()=>C.segment(front,values))
 C.build(front)
 assert.deepEqual(front.data,copy)
})
test('开口模式只凿掉顶部可达的内芯，保留底层且不新增隐藏顶盖',()=>{
 const hollow=sample(1),solid=sample(1,{openTop:false})
 check(hollow);check(solid)
 assert.equal(hollow.opening.possible,true)
 assert.equal(hollow.opening.depth,13)
 assert.equal(hollow.opening.count,solid.voxels-hollow.voxels)
 assert.equal(solid.opening.count,0)
 const center=key=>key.map(row=>{
  const cells=new Set()
  row.forEach(p=>B.cells(p,(x,z)=>cells.add(16*z+x)))
  return cells
 })
 const shape=center(hollow.levels),occupied=center(solid.levels)
 const open=[...occupied.at(-1)].filter(i=>!shape.at(-1).has(i))
 assert.ok(open.length>=2)
 for(const i of open){
  assert.ok(shape[0].has(i))
  for(let y=1;y<shape.length;y++)assert.ok(!shape[y].has(i))
 }
 assert.equal(sample(2,{openTop:true}).opening.possible,false)
})
