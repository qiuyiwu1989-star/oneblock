#!/usr/bin/env node
'use strict'
// Synthetic pixel fixtures only. This is a repeatable segmentation test,
// not an accuracy estimate for real bricks, lighting, or phone cameras.
const assert=require('node:assert/strict')
const S=require('../web/street-scan-core.js'),{library}=require('./street-server.cjs')
const {B,LIB}=library(),C=S.catalog(B,LIB)
function rgb(id){const x=parseInt(LIB.e.colors[id].hex.slice(1),16);return [x>>16,x>>8&255,x&255]}
function scene(width,height,dark=false,noise=0){
 const data=new Uint8ClampedArray(width*height*4)
 let seed=24
 for(let y=0,j=0;y<height;y++)for(let x=0;x<width;x++,j+=4){
   const ramp=(dark?22:236)+6*x/width+7*y/height
   for(let i=0;i<3;i++){seed=seed*48271%2147483647;data[j+i]=ramp+noise*(seed/2147483647-.5)+i}
   data[j+3]=255
 }
 function draw({x,y,long,short,angle,color}){
   const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180),base=rgb(color)
   for(let Y=Math.max(0,Math.floor(y-long));Y<Math.min(height,y+long);Y++)for(let X=Math.max(0,Math.floor(x-long));X<Math.min(width,x+long);X++){
     const dx=X+.5-x,dy=Y+.5-y
     if(Math.abs(dx*c+dy*s)>long/2||Math.abs(dy*c-dx*s)>short/2)continue
     const k=4*(Y*width+X)
     for(let i=0;i<3;i++){
       seed=seed*48271%2147483647
       data[k+i]=base[i]+noise*(seed/2147483647-.5)+(dx+dy)*.03
     }
   }
 }
 return {im:{width,height,data},draw}
}
function trial(){
 let n=0
 for(const dark of [false,true])for(const angle of [-89,-76,-51,-44,-25,-7,0,13,32,45,66,89]){
   const {im,draw}=scene(860,600,dark,12)
   const measurements=[[130,143,2,4,4],[410,139,1,4,14],[705,150,2,2,1],[130,455,2,3,2],[410,455,1,2,25],[706,436,1,1,dark?15:0]]
   for(const [x,y,w,l,color] of measurements)draw({x,y,long:l*48-1.3,short:w*48-1.3,angle,color})
   const result=S.detect(im)
   assert.equal(result.background.mode,dark?'dark':'light')
   assert.equal(result.boxes.length,measurements.length)
   for(const [x,y,w,l,color] of measurements){
     const box=result.boxes.find(r=>Math.hypot(r.x-x,r.y-y)<2)
     assert.ok(box)
     const m=S.measure(box,48)
     assert.equal(m.key,w+'x'+l)
     assert.equal(m.weak,false)
     if(w!==l)assert.ok(Math.min(Math.abs(box.angle-angle),180-Math.abs(box.angle-angle))<1)
     const sample=S.sample(im,box),matches=S.nearest(sample,C.colors)
     assert.equal(matches[0].color,color)
     assert.ok(S.inside(box,860,600))
     assert.ok(S.contains(box,{x,y}))
     assert.ok(!S.repeated(box,result.boxes))
     const p=S.local(box,S.point(box,3,9))
     assert.ok(Math.hypot(p.u-3,p.v-9)<1e-6)
     n++
   }
 }
 return n
}
function edge(){
 const {im,draw}=scene(700,600)
 assert.equal(S.detect(im).boxes.length,0)
 draw({x:2,y:206,long:120,short:60,angle:10,color:4})
 assert.equal(S.detect(im).cut,1)
 draw({x:251,y:211,long:115,short:68,angle:-10,color:15})
 assert.equal(S.detect(im).boxes.length,0)
 const clean=scene(880,800,true)
 for(let i=0;i<64;i++)clean.draw({x:100+94*(i%8),y:100+Math.floor(i/8)*84,long:43,short:24,angle:i*5,color:14})
 const result=S.detect(clean.im)
 assert.equal(result.overflow,true);assert.equal(result.boxes.length,S.limit)
 assert.throws(()=>S.detect({...im,width:2000}))
 assert.throws(()=>S.detect(im,{threshold:0}))
 const p={x:30,y:20},q={x:210,y:20}
 assert.equal(S.scale(p,q,3),60)
 assert.equal(S.scale(p,q,24,'mm'),60)
 assert.throws(()=>S.scale(p,p,2));assert.throws(()=>S.scale(p,q,2.5))
 assert.throws(()=>S.scale(p,q,100));assert.throws(()=>S.scale(p,q,0,'mm'))
 const box=S.rect({x:300,y:330,angle:0,long:40,short:120,fill:1})
 assert.equal(box.angle,-90);assert.equal(box.long,120)
 assert.equal(S.measure(box,40).key,'1x3')
 assert.equal(S.measure(box,0),null)
 assert.equal(S.measure({...box,fill:.6},40).weak,true)
 assert.ok(S.repeated(box,[{...box,x:304}]))
 assert.ok(!S.repeated(box,[{...box,x:342}]))
 assert.ok(!S.inside({...box,x:2},700,600))
 assert.throws(()=>S.rect({...box,long:0}))
}
function review(){
 assert.equal(C.all.length,38)
 const box={x:50,y:70,long:50,short:25,angle:0}
 const a={size:'1x2',id:'3004',color:4,element:B.ids('3004',4)[0],confirmed:true,box}
 const b={...a,box:{...box,x:150}}
 const counts=S.inventory([a,b],C)
 assert.equal(counts[a.element],2)
 assert.throws(()=>S.inventory([a],C,true))
 assert.throws(()=>S.inventory([a,{...b,box:{...box}}],C))
 assert.throws(()=>S.inventory([a,a],C))
 for(const bad of [{id:''},{size:'1x3'},{element:''},{element:'9999999999999999'},{confirmed:false},{color:15}]){
   assert.throws(()=>S.inventory([{...a,...bad}],C))
 }
 const old=B.ids('3004',4)
 for(const id of old)assert.equal(S.inventory([{...a,element:id}],C)[id],1)
}
edge();review()
console.log('拍照盘点台通过 '+trial()+' 个合成俯视矩形。亮暗底、方向、格距、近似色、重复框、未确认项、错号及练习写入已检验。')
