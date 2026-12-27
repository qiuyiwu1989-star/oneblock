'use strict'
const assert=require('node:assert/strict'),{K,matrix}=require('./street-kits.cjs')
const rows=matrix()
const all=rows.map(row=>K.build(row[3].split('+')))
assert.equal(new Set(all.map(k=>k.revision)).size,all.length)
const sum=rows=>rows.reduce((n,p)=>n+p.qty,0)
function tally(rows){
 const counts={}
 for(const p of rows){
  const id=p.id+'_'+p.color
  counts[id]=(counts[id]||0)+(p.qty||1)
 }
 return counts
}
for(const a of all){
 const doc=K.pack(a),{modules,check}=doc.series
 assert.deepEqual(check.sections.map(s=>s.components),[1,1,1])
 assert.deepEqual(check.sections.map(s=>s.contacts),[0,12,12])
 assert.deepEqual(modules.flatMap(m=>m.steps),doc.steps.map((_,i)=>i+1))
 assert.equal(doc.steps.flat().length,a.parts.length)
 assert.deepEqual(tally(modules.flatMap(m=>m.bom)),tally(doc.parts))
 assert.deepEqual(tally(doc.bom),tally(doc.parts))
 for(const [i,m] of modules.entries()){
  const parts=m.steps.flatMap(n=>doc.steps[n-1].map(j=>doc.parts[j]))
  assert.deepEqual(parts,a.ranges[i])
  assert.equal(parts.length,m.count)
  assert.deepEqual(tally(m.bom),tally(parts))
 }
 // In each buying mode, account for every physical piece by part and colour.
 for(const b of all){
  const diff=K.extension(a,b),{reuse_old:r,keep_old:k}=diff
  assert.equal(sum(k.buy),k.total);assert.equal(sum(r.buy),r.total)
  assert.equal(k.total,r.total+r.reused)
  assert.deepEqual(tally([...a.parts,...r.buy]),tally([...b.parts,...r.surplus]))
  assert.deepEqual(tally([...a.parts,...k.buy]),tally([...b.parts,...diff.changed.flatMap(i=>a.ranges[i])]))
 }
}
const ref=K.build()
assert.equal(ref.revision,'5b37c7d5')
assert.equal(ref.check.count,474)
const doc=K.pack(ref),book=manualHTML(doc)
assert.equal((book.match(/<article>/g)||[]).length,doc.steps.length)
for(const m of doc.series.modules)assert(book.includes(m.name))
for(const [id,n,total] of [['letter',80,112],['orbital',64,91]]){
 const t=K.build([ref.keys[0],ref.keys[1],id+'@1'])
 const diff=K.pack(t).series.extension
 assert.equal(diff.keep_old.total,total);assert.equal(diff.reuse_old.total,n)
}
assert.throws(()=>K.build(ref.keys.slice().reverse()))
assert.throws(()=>K.add(ref.modules[0]))
assert.throws(()=>K.candidate(ref.parts.filter(p=>p.y!==18),1,'没有下接点'))
assert.throws(()=>K.candidate([...ref.parts,{...ref.parts.at(-1),y:103}],2,'悬空件'))
// Player-editable parts survive serialization and a subsequent rebuild.
// Neither the original recipe nor other layers may change.
for(const i of [0,1,2]){
 const parts=structuredClone(ref.parts)
 const edit=parts.find(p=>p.y===ref.starts[i]+(i?3:1)&&p.color!==4&&B.ids(p.id,4).length)
 edit.color=4
 const v=K.candidate(parts,i,'我的模块')
 const r=JSON.parse(JSON.stringify(v.record)),q=K.candidate(r.parts,r.i,r.name)
 assert.equal(v.spec.id,q.spec.id)
 K.add(q.spec)
 const keys=ref.keys.slice()
 keys[i]=q.spec.id+'@1'
 const result=K.build(keys)
 assert.deepEqual(tally(result.parts),tally(parts))
 assert.deepEqual(K.extension(ref,result).changed,[i])
 assert.throws(()=>K.add(q.spec))
 assert.deepEqual(K.build(ref.keys).parts,ref.parts)
}
const next={...ref.modules[0],version:2,name:'测试改版'}
K.add(next)
assert.equal(K.list('shop')[0].version,2)
assert.deepEqual(K.build(ref.keys).parts,ref.parts)
console.log('通过 '+rows.length+' 套系列样品、'+all.length**2+' 组互换方案、三层自制模块回读、旧版复建与拒绝非法构件。')
