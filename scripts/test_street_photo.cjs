#!/usr/bin/env node
// Verify physical coverage and the EXACT visible colour of every plate-height sample.
'use strict'
const assert=require('node:assert/strict')
global.window=global
for(const k of ['library','model','photo-engine','street-review','street-kit-check','street-brickwork','street-studio-photo-core'])require('../web/'+k+'.js')
const C=StreetPhotoCore,{W,H}=C,n=W*H
let h=1138
const rng=()=>((h=(Math.imul(h,1664525)+1013904223)>>>0)/4294967296)
for(const [w,h] of [[16,16],[90,1000],[1000,90],[1280,720],[600,837]]){
 for(const zoom of [1,1.63,2,6])for(const u of [0,.5,1]){
  const [x,y,dx,dy]=C.crop(w,h,zoom,u,1-u)
  assert.ok(x>=0&&y>=0&&dx+x<=w+.00001&&dy+y<=h+.00001)
  assert.ok(Math.abs(dx/dy-C.ratio)<1e-7)
  const pt=C.coordinates(w,h,zoom,(x+dx/2)/w,(y+dy/2)/h)
  const actual=C.crop(w,h,pt.zoom,pt.u,pt.v)
  assert.ok(Math.abs(x-actual[0])<1e-7&&Math.abs(y-actual[1])<1e-7)
 }
}
assert.throws(()=>C.crop(1,NaN))
assert.throws(()=>C.build(Array(n).fill(-1)))
assert.throws(()=>C.mosaic([]))
assert.throws(()=>C.quantize([]))
for(const color of B.swatches){
 const field=Array(n).fill(color)
 assert.deepEqual(C.quantize(field.map(PhotoEngine.rgb),3),field)
 const m=C.mosaic(field)
 assert.ok(m.parts.length<=48) // Pink has no 1×6 or 1×8 brick.
}
function verify(field,style,raised){
 const raw=field.slice(),result=C.build(field,style,raised),{parts,check}=result
 assert.deepEqual(field,raw)
 assert.ok(check.ok&&check.weak===0&&!check.checks.length&&!check.warnings.length)
 assert.equal(check.flat,48)
 assert.equal(check.sections[0].components,1)
 assert.ok(check.crossed>0)
 assert.ok(result.mosaicCount<=W*H*2)
 if(!raised)assert.equal(result.raised,false)
 const panel=Array(2*H*W).fill(null)
 const art=parts.filter(p=>p.y>=18&&p.y<54&&p.z===9&&p.x>0&&p.x<15)
 assert.equal(art.length,result.mosaicCount)
 for(const p of art){
  const [w,d]=B.footprint(p)
  assert.ok(d===1||(raised&&d===2))
  for(let j=p.y-18;j<p.y-18+B.types[p.id].plates;j++)for(let i=p.x-1;i<p.x-1+w;i++){
   const k=(2*H-1-j)*W+i
   assert.equal(panel[k],null)
   panel[k]=p.color
  }
 }
 for(let j=0;j<2*H;j++)for(let i=0;i<W;i++)assert.equal(panel[j*W+i],field[(j>>1)*W+i])
 return result
}
const stripe=Array.from({length:n},(_,i)=>B.swatches[(i%W)>>1])
const taps=Array.from({length:n},(_,i)=>B.swatches[(i*5)%B.swatches.length])
const names=new Set()
for(let style=0;style<C.styles.length;style++){
 const sample=verify(stripe,style,true)
 assert.ok(sample.raised)
 const plain=verify(stripe,style,false)
 assert.notEqual(sample.check.revision,plain.check.revision)
 names.add(sample.check.revision)
 verify(taps,style,true)
 assert.deepEqual(C.build(stripe,style,true),sample)
}
assert.equal(names.size,C.styles.length)
for(let i=0;i<96;i++){
 const input=Array.from({length:n},()=>[rng()*255,rng()*255,rng()*255]),limit=2+i%11
 const field=C.quantize(input,limit,!!(i%2))
 assert.ok(new Set(field).size<=limit)
 verify(field,i%3,i%4!==0)
}
console.log('照片小店 · 22 色、三种店面、96 组随机取色、裁切边界、逐板还原、连通与配色检查通过')
