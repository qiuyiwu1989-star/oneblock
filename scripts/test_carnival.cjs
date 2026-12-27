#!/usr/bin/env node
// No files are generated. Validate this series both alone and against the older registry.
'use strict'
const assert=require('node:assert/strict')
const {K}=require('./street-kits.cjs')
if(!K.list('roof').some(v=>v.id==='sky-wheel'))require('../web/street-kit-carnival.js')
const sets={
 shop:['tide-theatre','pilot-inn'],
 floor:['whale-studio','chart-room'],
 roof:['blue-whale','airship','sky-wheel']
}
const kinds=Object.keys(sets),pick=kinds.map(k=>sets[k].map(v=>v+'@1'))
for(const [i,kind] of kinds.entries()){
 const list=K.list(kind)
 for(const key of pick[i]){
  const v=list.find(m=>m.key===key)
  assert.ok(v&&v.kind===kind&&v.name.length>=4&&v.story.length>=12)
 }
}
const seen=new Set(),perModule=new Map()
let total=0,allNew=0
const tally=parts=>parts.reduce((map,p)=>{
 const k=p.id+'/'+p.color
 map[k]=(map[k]||0)+(p.qty??1);return map
},{})
for(const a of K.list('shop'))for(const b of K.list('floor'))for(const c of K.list('roof')){
 const recipe=[a.key,b.key,c.key],hits=recipe.filter((v,i)=>pick[i].includes(v)).length
 if(!hits)continue
 const k=K.build(recipe),r=k.check
 total++
 if(hits===3)allNew++
 assert.equal(r.ok,true,recipe+' '+r.errors)
 assert.deepEqual(r.warnings,[])
 assert.deepEqual(r.checks,[])
 assert.equal(r.flat,48);assert.equal(r.weak,0)
 assert.equal(r.sections.length,3)
 assert.deepEqual(r.sections.map(v=>v.components),[1,1,1])
 assert.deepEqual(r.sections.map(v=>v.contacts),[0,12,12])
 assert.deepEqual(r.sections.slice(1).map(v=>[v.spanX,v.spanZ]),[[12,7],[12,7]])
 assert.deepEqual(r.sections.map(v=>v.count),k.ranges.map(v=>v.length))
 assert.equal(seen.has(k.revision),false);seen.add(k.revision)
 assert.equal(k.revision,K.build(recipe).revision)
 const doc=K.pack(k)
 assert.equal(doc.series.stage,'DIGITAL_PROTOTYPE')
 assert.deepEqual(tally(doc.parts),tally(doc.bom))
 assert.deepEqual(tally(doc.parts),tally(doc.series.modules.flatMap(v=>v.bom)))
 k.ranges.forEach((parts,i)=>{
  const key=recipe[i],rev=B.revision(parts)
  if(!perModule.has(key))perModule.set(key,rev)
  assert.equal(perModule.get(key),rev,key+' changed when a different floor was attached')
  for(const p of parts)assert.ok(B.ids(p.id,p.color).length>0)
 })
}
assert.equal(allNew,12)
const samples=[[0,0,0],[1,1,1],[0,1,2]].map(indices=>K.build(indices.map((j,i)=>pick[i][j])))
for(const k of samples){
 const r=k.check
 console.log(k.name,k.revision,r.count+' 件',r.sku+' 种',r.steps+' 步',r.max+' 板',r.crossed+' 处跨接')
 for(let i=0;i<3;i++){
  const keys=k.keys.slice()
  keys[i]=pick[i].find(key=>key!==keys[i])
  const target=K.build(keys)
  const swap=K.extension(k,target)
  assert.deepEqual(swap.changed,[i])
  assert.deepEqual(tally([...k.parts,...swap.reuse_old.buy]),tally([...target.parts,...swap.reuse_old.surplus]))
 }
}
console.log('潮汐嘉年华 · 7 个新模块，'+allNew+' 套系列内搭配及 '+(total-allNew)+' 套跨系列搭配均通过')
