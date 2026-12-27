// node scripts/test_kit_check.cjs
const assert=require('node:assert/strict')
global.window=global
for(const name of ['library','model','street-review','street-kit-check'])require('../web/'+name+'.js')
const {run}=KitCheck
const piece=(id,x,z,y,r=0)=>({id,x,z,y,r,color:15})
const street=[piece('91405',0,0,0)]
for(let x=0;x<16;x+=4)street.push(piece('2431',x,13,1),piece('87079',x,14,1))

// Two separate pillars are tied into one assembly by the shared upper plate.
const lower=[...street,piece('3001',2,2,1)]
const pillars=[...lower,piece('3003',2,2,4),piece('3003',4,2,4)]
const bridge=[...pillars,piece('3020',2,2,7),piece('3003',2,2,8)].reverse()
const snapshot=JSON.stringify(bridge)
const good=run(bridge,[0,4,8])
assert.equal(JSON.stringify(bridge),snapshot)
assert.equal(good.ok,true)
assert.deepEqual(good.warnings,[])
assert.deepEqual(good.sections,[
  {start:0,count:10,components:1,contacts:0,spanX:0,spanZ:0},
  {start:4,count:3,components:1,contacts:8,spanX:4,spanZ:2},
  {start:8,count:1,components:1,contacts:4,spanX:2,spanZ:2}
])
assert.equal(good.max,11)
assert.equal(good.count,bridge.length)
assert.equal(good.sku,B.bom(bridge).length)
assert.equal(good.steps,B.steps(bridge).length)
assert.equal(good.revision,B.revision(bridge))
assert.equal(good.flat,48)
assert.equal(good.weak,0)
assert.equal(good.crossed,1)

const split=run(pillars,[0,4])
assert.equal(split.ok,false)
assert.equal(split.sections[1].components,2)
assert.match(split.errors.join(),/互不连接/)
assert.equal(run(pillars,[0]).ok,true)
assert.match(run(bridge,[0,3]).errors.join(),/跨越/)
assert.match(run(bridge,[0,2,3,4]).errors.join(),/没有零件/)
assert.match(run(bridge,[0,11]).errors.join(),/没有零件/)
assert.match(run(street.slice(0,-1),[0]).errors.join(),/40 \/ 48/)
for(const starts of [null,[],[1],[0,0],[0,5,2],[0,121],[0,1.2],[0,,4]])
  assert.throws(()=>run(bridge,starts),RangeError)
assert.throws(()=>run([...lower,piece('3003',2,2,2)],[0]),/已有零件/)
assert.throws(()=>run([...lower,piece('3003',2,2,5)],[0]),/凸点/)

// An adjacent smooth tile can sit flush under a bridge but has no studs.
const tile=[...street,piece('3023b',1,1,1),piece('3024',1,1,2),
  piece('3070b',2,1,2),piece('3023b',1,1,3)]
assert.equal(run(tile,[0,2]).sections[1].components,2)
const narrow=run(tile,[0,3])
assert.equal(narrow.ok,true)
assert.equal(narrow.warnings.length,2)
assert.equal(narrow.checks.length,1)
assert.deepEqual(narrow.sections[1],
  {start:3,count:1,components:1,contacts:1,spanX:1,spanZ:1})
const line=run([...street,piece('3010',1,1,1,1),piece('3010',1,1,4,1)],[0,4])
assert.equal(line.warnings.length,1)
assert.equal(line.sections[1].spanX,1)
assert.equal(line.sections[1].spanZ,4)
const weak=run([...street,piece('3024',1,1,1),piece('3010',1,1,2)],[0])
assert.equal(weak.weak,1)
assert.equal(weak.checks.length,1)

// The exported step indices and the bill must cover all parts exactly once,
// even if a faulty exporter keeps both overall totals unchanged.
const pack=B.pack
try{
  B.pack=(...args)=>{
    const doc=pack(...args)
    doc.steps[1][0]=doc.steps[1][1]
    doc.bom[0].qty--
    doc.bom[1].qty++
    return doc
  }
  const broken=run(bridge,[0,4,8])
  assert.equal(broken.ok,false)
  assert.match(broken.errors.join(),/步骤/)
  assert.match(broken.errors.join(),/清单/)
}finally{B.pack=pack}
console.log('通过模块检查测试。已验证独立连通、接合分布、光面板、边界、街面、支撑和用料步骤。')
