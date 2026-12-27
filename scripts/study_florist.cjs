// Reproduce the two flower positions on the street. Does not touch a live room or submit orders.
// node scripts/study_florist.cjs > docs/门前两盆花.csv
'use strict'
const assert=require('node:assert/strict')
global.window=global
for(const f of ['library','model','print','street-builds','street-review'])require('../web/'+f+'.js')
const {price}=require('../web/street-api.js')
const layouts=[Shops.list[0].parts,require('../samples/第一条街/组合实验/晨光咖啡.json').parts]
function options(){
 const variants=[]
 for(const [index,base] of layouts.entries()){
  const colors=[0,14,4,15]
  for(const right of colors)for(const left of colors){
   const parts=[...base]
   for(const [x,c] of [[14,right],[0,left]])if(c)parts.push(...Shops.flower(x,11,c))
   B.check(parts)
   const kit=B.pack(0,0,parts),demo=price(kit)
   assert.equal(parts.length,base.length+6*(Number(!!left)+Number(!!right)))
   assert.ok(kit.bom.every(row=>row.element_id&&B.ids(row.id,row.color).includes(row.element_id)))
   assert.equal(kit.bom.reduce((a,i)=>a+i.qty,0),parts.length)
   assert.deepEqual(kit.steps.flat().sort((a,b)=>a-b),parts.map((_,i)=>i))
   const atStep=new Map()
   kit.steps.forEach((step,i)=>step.forEach(j=>atStep.set(j,i+1)))
   const pos=[...new Set(parts.slice(base.length).map((_,j)=>atStep.get(base.length+j)))].sort((a,b)=>a-b)
   variants.push({index,right,left,version:kit.revision,count:parts.length,types:kit.bom.length,steps:kit.steps.length,addSteps:pos.join(' / '),flags:streetReview(parts).checks.length,cents:demo.unit_cents,parts})
  }
 }
 assert.equal(new Set(variants.map(v=>v.version)).size,32)
 return variants
}
module.exports=options
if(require.main===module){
 const flower=c=>c?B.colors[c]:'无'
 console.log('\uFEFF店面,右花位,左花位,版本,件数,款色组合数,总步骤,盆花涉及的步骤,优先试拼位置,演示总价_元')
 for(const v of options())console.log([v.index?'分区合砖':'原版',flower(v.right),flower(v.left),v.version,v.count,v.types,v.steps,v.addSteps,v.flags,(v.cents/100).toFixed(2)].join(','))
}
