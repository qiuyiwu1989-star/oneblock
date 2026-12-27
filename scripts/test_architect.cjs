// Standalone regression test, run with node scripts/test_architect.cjs.
const assert=require('node:assert/strict')
global.window=global
for(const name of ['library','model','street-review','street-builds','street-architect'])require('../web/'+name+'.js')

const build=StreetArchitect.build,seen=new Set()
let total=0,n=0,min=Infinity,max=0
function verify(input){
  const parts=build(input), doc=B.pack(n,0,parts)
  assert.equal(parts[0].id,'91405')
  assert.equal(parts.filter(p=>!p.y).length,1)
  assert.equal(B.check(parts).weak.length,0)
  const review=streetReview(parts)
  assert.equal(review.flat,48)
  assert.equal(review.checks.length,0)
  assert.equal(doc.bom.reduce((sum,row)=>sum+row.qty,0),parts.length)
  for(const row of doc.bom){
    assert.ok(row.design_id&&row.element_id)
    assert.ok(B.ids(row.id,row.color).includes(row.element_id))
  }
  const order=doc.steps.flat()
  assert.equal(order.length,parts.length)
  assert.equal(new Set(order).size,parts.length)
  for(const p of parts){
    if(!p.y)continue
    const [w,d]=B.footprint(p)
    if(p.z<13&&p.z+d>11)assert.ok(p.x>=2&&p.x+w<=14,'送花位被占用')
  }
  B.check([...parts,...Shops.flower(0,11,15),...Shops.flower(14,11,4)])
  assert.equal(B.revision(build(input)),doc.revision)
  assert.ok(!seen.has(doc.revision),'重复建筑')
  seen.add(doc.revision)
  total+=parts.length
  min=Math.min(min,parts.length)
  max=Math.max(max,parts.length)
  n++
}

for(let form=0;form<5;form++)for(let levels=1;levels<=3;levels++)
  for(let roof=0;roof<3;roof++)for(let style=0;style<6;style++)for(let accent=0;accent<6;accent++){
    const input={form,levels,roof,style,accent,seed:Math.imul(n,0xf3528193)>>>0}
    try{verify(input)}catch(err){console.error(input);throw err}
  }
assert.equal(n,1620)
assert.ok(total/n>=100&&total/n<=245)
assert.notEqual(B.revision(build({seed:0})),B.revision(build({seed:0xffffffff})))
for(const input of [{form:5},{style:6},{levels:4},{levels:0},{accent:-1},{roof:1.5},{seed:2**32}])
  assert.throws(()=>build(input),RangeError)
console.log(n+' 种组合通过 · '+min+'–'+max+' 件 · 平均 '+(total/n).toFixed(1)+' 件 · 双侧花位、路面、支撑、清单与复现已检查')
