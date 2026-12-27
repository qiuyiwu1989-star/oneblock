#!/usr/bin/env node
'use strict'
const assert=require('node:assert/strict'),{K}=require('./street-kits.cjs')
require('../web/street-brickwork.js')
const C=require('../web/street-buddy-core.js'),L=require('../web/street-ldraw.js').create(B,LIB)
let n=0,largest=0,smallest=1000
const tally=Object.fromEntries(Object.keys(C.enums).map(k=>[k,new Set()]))
for(const species of C.enums.species)for(const fur of C.enums.fur)for(const crown of C.enums.crown)for(const outfit of C.enums.outfit){
 const s=C.pick(n++*389632,{species,fur,crown,outfit})
 const def=C.validate(s)
 for(const k of Object.keys(C.enums))tally[k].add(def[k])
 assert.deepEqual(C.validate({...s,secret:'ignored'}),s)
 const shape=C.shape(s)
 assert.deepEqual(Object.keys(shape),Object.keys(C.enums))
 const model=C.figure(shape).parts,sample=C.build(s),shop=C.rooftop(s)
 const inside=(ps,y)=>ps.map(v=>({...v,y:v.y-y}))
 assert.deepEqual(inside(sample.parts.filter(p=>p.x>=3&&p.x<=12&&p.y>=4&&p.z>=3&&p.z<10),4),model)
 assert.deepEqual(inside(shop.ranges[2].filter(p=>p.y>43||p.y===43&&B.types[p.id].family!=='Tile'),43),model)
 assert.equal(streetReview(sample.parts).checks.length,0)
 assert.equal(shop.check.ok,true)
 assert.equal(shop.check.warnings.length,0)
 assert.equal(shop.check.weak,0)
 assert.deepEqual(shop.check.sections.map(k=>k.components),[1,1,1])
 assert.deepEqual(shop.check.sections.map(k=>k.contacts),[0,12,12])
 if(n%29===0){
  assert.equal(L.convert(sample).ok,true)
  assert.equal(L.convert(K.pack(shop)).ok,true)
  const {spec}=K.candidate(shop.parts,2,s.name)
  assert.equal(K.build([...shop.keys.slice(0,2),spec.id+'@1'],spec).revision,shop.revision)
 }
 largest=Math.max(largest,sample.parts.length);smallest=Math.min(smallest,sample.parts.length)
}
for(const k of Object.keys(C.enums)){
 assert.equal(tally[k].size,C.enums[k].length)
 assert.throws(()=>C.shape({...C.initial,[k]:'invalid'}))
}
const ex=C.pick(7545)
assert.deepEqual(C.shape(ex),C.shape({...ex,name:'test',story:'test'}))
assert.throws(()=>C.validate({...ex,name:''}))
assert.throws(()=>C.validate({...ex,story:''}))
assert.equal(K.list('roof').length,6,'预览不得偷偷注册新模块')
console.log('PASS · '+n+' 种伙伴，花园 '+smallest+'–'+largest+' 件，行走形象、实体摆件、屋顶三者逐件一致，含登记复用和 LDraw 抽检')
