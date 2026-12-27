#!/usr/bin/env node
// Check the actual kit, the two objects in flight and a pedestal-free refill.
// All inventory and bag operations are dry runs in memory.
'use strict'
const assert = require('node:assert/strict')
global.window = global
for (const file of ['library','model','street-review','street-brickwork','street-kit-check','street-skyplane']) {
  require('../web/' + file + '.js')
}
const clinic = require('../web/street-clinic-core.js').create(B)
const stock = require('../web/street-stockroom-core.js').create(B,LIB)
const market = require('../web/street-market-core.js')
const {bodies,wings,tails,colors,normalize,deck,build} = StreetSkyPlane
assert.deepEqual([bodies.length,wings.length,tails.length,colors.length,deck],[3,3,2,6,16])
assert.deepEqual(normalize(null), {body:0,wing:0,tail:0,color:0})
assert.deepEqual(normalize({body:-1,wing:1.5,tail:2,color:'1'}), normalize())
assert.deepEqual(normalize({body:1,wing:50,tail:1,color:5}), {body:1,wing:0,tail:1,color:5})
const first = build()
const owned = Object.fromEntries(B.bom(first.pedestal).map(r => [r.element_id,r.qty]))
const baseSteps = B.steps(first.pedestal).length
const variants = new Set()
const records = bodies.map(() => [])
let least = Infinity, total = 0, steps = 0

// Remove the pedestal and the spinner from the contact graph before
// testing the body. In particular a common foot cannot hold both wings.
function connected(group, rows, index) {
  const keep = new Set(group.map(p => index.get(p)))
  const queue = [keep.values().next().value]
  for (const i of queue) {
    if (!keep.delete(i)) continue
    const r = rows[i]
    for (const j of [...r.parents,...r.children]) if (keep.has(j)) queue.push(j)
  }
  assert.equal(keep.size,0)
}

function pack(work, check, revision) {
  const {parts,craft,pedestal} = work
  const lines = [market.packLine(B,work)], doc = lines[0].doc
  assert.equal(doc.revision,revision)
  assert.equal(doc.steps.length,check.steps)
  assert.equal(doc.bom.length,check.sku)
  assert.deepEqual(doc.steps.flat(), parts.map((_,i) => i))
  assert.equal(doc.steps[baseSteps][0],pedestal.length)
  assert.equal(doc.steps[baseSteps-1].at(-1),pedestal.length-1)
  const rows = stock.scan(work).rows
  assert.equal(rows.length,doc.bom.length)
  for (const r of rows) {
    assert.ok(r.sets >= 50)
    least = Math.min(least,r.sets)
  }
  // The documented pedestal is enough to recover precisely the flight model,
  // even for pieces shared between the plane and base, e.g. white plates.
  const plan = market.plan(lines,'refill',owned)
  assert.equal(plan.self_count,pedestal.length)
  assert.equal(plan.supply_count,craft.length)
  const todo = new Map(B.bom(craft).map(r => [r.element_id,r.qty]))
  const picks = market.allocation({...plan,pack:{format:'brick-basket/v1',lines}})
  assert.equal(picks.dry_run,true)
  assert.equal(picks.bag_count,doc.steps.length-baseSteps)
  const used = new Set()
  for (const row of picks.items) {
    assert.equal(todo.get(row.element_id),row.supply)
    todo.delete(row.element_id)
    for (const v of row.bags) for (const i of v.part_indices) {
      assert.ok(v.step > baseSteps && doc.steps[v.step-1].includes(i))
      assert.equal(parts[i],craft[i-pedestal.length])
      assert.equal(row.id,parts[i].id)
      assert.equal(row.color,parts[i].color)
      assert.ok(!used.has(i))
      used.add(i)
    }
  }
  assert.equal(todo.size,0)
  assert.equal(used.size,craft.length)
}

function checkVariant(config) {
  const work = build(config)
  const {parts,pedestal,craft,ranges,rotor,wingTips} = work
  assert.deepEqual(work.config,config)
  assert.deepEqual(work,build({...config,extra:1}))
  assert.deepEqual(pedestal,first.pedestal)
  assert.notEqual(pedestal[0],first.pedestal[0])
  assert.equal(ranges[0],pedestal)
  assert.equal(ranges[1],craft)
  assert.deepEqual(ranges.flat(),parts)
  const index = new Map(parts.map((p,i) => [p,i]))
  assert.equal(index.size,parts.length)
  ranges.flat().forEach((p,i) => assert.equal(index.get(p),i))
  const {history,weak,max,last} = B.check(parts)
  assert.deepEqual(history,parts)
  assert.deepEqual(weak,[])
  assert.ok(max <= 36)
  const check = KitCheck.run(parts,[0,deck])
  assert.ok(check.ok)
  assert.deepEqual(check.errors,[])
  assert.deepEqual(check.warnings,[])
  assert.deepEqual(check.sections.map(s => s.components),[1,1])
  assert.deepEqual(check.sections.map(s => s.count),[pedestal.length,craft.length])
  assert.equal(check.flat,48)
  assert.equal(check.weak,0)
  for (const cell of last.slice(13*16)) {
    assert.equal(cell.top,2)
    assert.equal(B.types[cell.part.id].family,'Tile')
  }
  const {contacts,spanX,spanZ} = check.sections[1]
  assert.deepEqual([contacts,spanX,spanZ],[24,12,10])
  const {report,lift} = clinic.analyze(work)
  assert.deepEqual(report.findings,[])
  const cut = lift(deck)
  assert.deepEqual(cut.through,[])
  assert.equal(cut.groups.length,1)
  assert.equal(cut.groups[0].length,craft.length)
  assert.equal(cut.pins.length,24)
  assert.equal(new Set(cut.pins).size,24)
  assert.ok(!variants.has(report.revision))
  variants.add(report.revision)

  assert.ok(craft.every(p => p.y >= deck))
  assert.ok(pedestal.every(p => p.y + B.types[p.id].plates <= deck))
  const fixed = craft.filter(p => !rotor.parts.includes(p))
  assert.equal(fixed.length + rotor.parts.length,craft.length)
  assert.equal(rotor.parts.length,7)
  connected(fixed,report.rows,index)
  connected(rotor.parts,report.rows,index)
  assert.equal(rotor.x,8)
  assert.equal(rotor.y,config.body === 1 ? 25.5 : 21.5)
  assert.equal(rotor.z,.5)
  for (const p of rotor.parts) {
    const [w,d] = B.footprint(p)
    assert.ok(p.x >= 4 && p.x+w <= 12 && p.z === 0 && d === 1)
    // A one-stud forward offset at runtime leaves the entire rotating
    // disc outside the hull for every angle about the local Z axis.
    assert.ok(p.z + d - 1.02 < 0)
  }
  const cell = (p,x,y,z) => {
    const [w,d] = B.footprint(p)
    return x >= p.x && x < p.x+w && y >= p.y && y < p.y+B.types[p.id].plates && z >= p.z && z < p.z+d
  }
  assert.equal(rotor.parts.find(p => cell(p,rotor.x,rotor.y,rotor.z)).color,191)
  assert.equal(Math.max(...craft.map(p => p.z+B.footprint(p)[1])),13)
  assert.deepEqual(wingTips.map(t => t.x),[.5,15.5])
  for (const [i,t] of wingTips.entries()) {
    const at = fixed.find(p => cell(p,t.x,t.y,t.z))
    assert.ok(at && B.types[at.id].family === 'Tile')
    const nav = fixed.find(p => cell(p,t.x,t.y,t.z+1))
    assert.equal(nav.color,i ? 2 : 4)
  }
  let small = 0
  for (const p of parts) {
    const [w,d] = B.footprint(p)
    assert.ok(w*d > 1)
    if (w*d === 2) small++
  }
  assert.ok(small <= parts.length*.25)
  pack(work,check,report.revision)
  total += parts.length
  steps += check.steps
  records[config.body].push({craft:craft.length,count:parts.length,max,steps:check.steps,sku:check.sku})
}
for (const body of bodies.keys()) for (const wing of wings.keys()) {
  for (const tail of tails.keys()) for (const color of colors.keys()) {
    checkVariant({body,wing,tail,color})
  }
}
assert.equal(variants.size,108)
for (const [i,list] of records.entries()) {
  const range = field => {
    const nums = list.map(v => v[field])
    return Math.min(...nums)+'–'+Math.max(...nums)
  }
  console.log(bodies[i],range('craft')+' 件飞机',range('count')+' 件全套',range('max')+' 板',
    range('sku')+' 种',range('steps')+' 步')
}
console.log(variants.size+' 款',total+' 件',steps+' 步',first.pedestal.length+' 件通用底座',baseSteps+' 步底座',
  '最少收录 '+least+' 套。整机、机身、桨叶、拆层、图纸与只补飞机的分袋模拟均通过')

