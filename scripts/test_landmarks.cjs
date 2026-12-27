#!/usr/bin/env node
// Rebuild the entire landmark catalogue, lift the upper works, walk the paths
// and fly to every in-game target. Local CPU checks only.
'use strict'
const assert = require('node:assert/strict')
global.window = global
for (const f of ['library','model','street-review','street-kit-check','street-brickwork','street-landmarks']) {
  require('../web/' + f + '.js')
}
const clinic = require('../web/street-clinic-core.js').create(B)
const stock = require('../web/street-stockroom-core.js').create(B, LIB)
const M = require('../web/street-mini-core.js')
const {build,count} = StreetLandmarks
const names = new Set(),revs = new Set(),sku = new Set()
const kinds = ['灯塔','鸟居','菇屋','风车','冰堡','弦月台']
const cuts = [22,0,24,19,22,20]
assert.equal(count,6)
let partsTotal=0,small=0,steps=0,contacts=0,segments=0,minimum=Infinity
for (const [style,kind] of kinds.entries()) {
  const counts=[],heights=[]
  for (let i=0; i<count; i++) {
    const work = build(style,i)
    const {short,name,story,parts,ranges} = work
    assert.equal(work.style,style)
    assert.equal(work.index,i)
    assert.equal(short,kind)
    assert.ok(name.endsWith(kind) && story.length >= 18)
    assert.ok(!names.has(name))
    names.add(name)
    assert.deepEqual(work, build(style,i+count*0x20000000))
    assert.deepEqual(parts,ranges.flat())
    assert.equal(new Set(parts).size,parts.length)
    const starts=cuts[style] ? [0,cuts[style]] : [0]
    assert.deepEqual(ranges.map(r=>r[0].y), starts)
    const {history,weak,max}=B.check(parts)
    assert.ok(max<=120 && parts.length<=440)
    assert.deepEqual(history,parts)
    assert.deepEqual(weak,[])
    const check=KitCheck.run(parts, starts)
    assert.deepEqual(check.errors,[])
    assert.deepEqual(check.warnings,[])
    assert.deepEqual(check.checks,[])
    assert.equal(check.flat,48)
    assert.deepEqual(check.sections.map(s=>s.count),ranges.map(r=>r.length))
    for (const s of check.sections) assert.equal(s.components,1)
    const {report,lift}=clinic.analyze(work)
    assert.deepEqual(report.findings,[])
    assert.ok(!revs.has(report.revision))
    revs.add(report.revision)
    if (cuts[style]) {
      const cut=lift(cuts[style])
      assert.deepEqual(cut.through,[])
      assert.equal(cut.groups.length,1)
      assert.equal(cut.groups[0].length,ranges[1].length)
      assert.equal(cut.pins.length,style>=4?32:16)
      assert.equal(cut.pins.length,new Set(cut.pins).size)
      const upper=check.sections[1]
      assert.equal(upper.contacts,cut.pins.length)
      assert.ok(upper.spanX>=8 && upper.spanZ===8)
      contacts+=cut.pins.length
    }
    const doc=B.pack(style,i,parts)
    assert.equal(doc.revision,report.revision)
    assert.deepEqual(doc.steps.flat(),parts.map((_,n)=>n))
    assert.equal(doc.bom.reduce((n,q)=>n+q.qty,0),parts.length)
    const tally=new Map()
    for (const r of ranges) for (const piece of B.bom(r)) {
      const key=piece.id+'/'+piece.color
      tally.set(key,(tally.get(key)||0)+piece.qty)
    }
    for (const line of doc.bom) {
      const key=line.id+'/'+line.color
      assert.equal(tally.get(key),line.qty)
      assert.ok(B.ids(line.id,line.color).includes(line.element_id))
      sku.add(key)
      tally.delete(key)
    }
    assert.equal(tally.size,0)
    let pair=0
    for (const p of parts) {
      const [w,d]=B.footprint(p)
      assert.ok(w*d>=2,name+' has 1×1')
      if(w*d===2) pair++
    }
    assert.ok(pair<=parts.length*.20)
    const rows=stock.scan(work).rows
    assert.equal(rows.length,doc.bom.length)
    for (const row of rows) {
      minimum=Math.min(minimum,row.sets)
      assert.ok(row.sets>=50)
    }
    // Try the passage in both directions with the larger indoor avatar.
    const g=M.geometry(parts,true)
    const walk=M.simulation(g,{x:8,z:14.5,y:2})
    for (const dz of [-1,1]) {
      for (let n=0;n<140;n++)walk.advance(.025,{dz})
      assert.ok(walk.state.grounded && (dz<0 ? walk.state.z<1.1 : walk.state.z>14.9),name)
    }
    // Use the same small avatar, autopilot and collision tests as the star hunt.
    const mini=M.geometry(parts)
    const run=M.simulation(mini)
    assert.equal(mini.landmarks.length,3)
    assert.equal(mini.landmarks[2].y,max)
    for (const target of mini.landmarks) {
      assert.ok(run.go(target))
      for (let n=0;n<240 && run.route.length;n++) run.advance(.1)
      assert.ok(run.range(run.state,target)<.01 && run.state.grounded,name)
    }
    assert.equal(run.state.mask,7)
    counts.push(parts.length)
    heights.push(max)
    partsTotal+=parts.length
    small+=pair
    segments+=ranges.length
    steps+=doc.steps.length
    // An editor can mutate a copy freely without poisoning future visits.
    const snapshot=build(style,i)
    assert.notEqual(snapshot.parts[0],parts[0])
    snapshot.parts[0].color=-9
    snapshot.ranges[0].pop()
    assert.deepEqual(build(style,i),work)
  }
  assert.deepEqual(build(style,0xffffffff),build(style,0xffffffff%count))
  console.log(kind,'件数',counts.join(' / '),'高度',heights.join(' / '))
}
assert.equal(revs.size,36)
assert.equal(segments,66)
console.log(names.size+' 款',partsTotal+' 件',sku.size+' 种',steps+' 步',segments+' 段',contacts+' 个抬层接点',
  '1×2 共 '+small+' 件','历史套装最少 '+minimum+' 套','往返 72 趟，寻星 108 处')

