#!/usr/bin/env node
// Geometry, separation and bagging for the actual rail and vehicle kits.
// This suite builds everything locally in memory. No inventory is changed.
'use strict'
const assert = require('node:assert/strict')
global.window = global
for (const name of ['library','model','street-review','street-brickwork','street-kit-check','street-train-cars']) {
  require('../web/' + name + '.js')
}
const clinic = require('../web/street-clinic-core.js').create(B)
const stock = require('../web/street-stockroom-core.js').create(B,LIB)
const market = require('../web/street-market-core.js')
const {cars,colors,deck,build,normalize} = StreetTrainCars
assert.deepEqual(cars,['蒸汽机车','全景客车','餐车','花园货车','观星尾车'])
assert.deepEqual(colors.map(c => c.main),[1,29,288,25,212,85])
assert.deepEqual(normalize(null), {car:0,color:0})
assert.deepEqual(normalize({car:5,color:6}), {car:0,color:0})
assert.deepEqual(normalize({car:3,color:1.25}), {car:3,color:0})
assert.deepEqual(normalize({car:'1',color:5}), {car:0,color:5})
assert.deepEqual(build(), build(null))

const railway = build().track
const base = B.check(railway)
const baseSteps = B.steps(railway).length
const onRail = z => z===3 || z===4 || z===9 || z===10
const pinXs = [3,4,11,12]
const pins = []
const inStock = Object.fromEntries(B.bom(railway).map(r => [r.element_id,r.qty]))
const recipes = new Set()
const heights = [35,31,39,44,37]
const records = cars.map(() => [])
let pieces = 0, steps = 0, least = Infinity

assert.deepEqual([deck,base.max,railway.length,baseSteps],[4,4,50,6])
for (let z=0;z<16;z++) {
  // The left and right edges repeat with matching rail heights.
  const edge = base.last[16*z].top
  for (let x=0;x<16;x++) {
    const n = x+16*z
    const {top,part} = base.last[n]
    assert.equal(top,edge)
    assert.equal(top,onRail(z)?deck:z>=13?2:3)
    if (onRail(z)) {
      const mount = x>=2 && x<6 || x>=10 && x<14
      assert.equal(B.types[part.id].family,mount?'Plate':'Tile')
      if (pinXs.includes(x)) pins.push(n)
    }
    if (z>=13) assert.equal(B.types[part.id].family,'Tile')
  }
}

// Count only real vertical contacts, including the two layers either
// side of the intended lift. Sideways adjacency cannot hold the model.
function joints(parts) {
  const lower = parts.filter(p => p.y===3 && B.types[p.id].family==='Plate')
  const upper = parts.filter(p => p.y===deck)
  assert.equal(lower.length,4)
  assert.equal(upper.length,2)
  const grid = Array.from({length:6},()=>Array(256))
  for (const p of parts) {
    if (p.y>=grid.length) continue
    const top = p.y+B.types[p.id].plates
    B.cells(p,(x,z) => {
      for (let y=p.y;y<top;y++) grid[y][16*z+x] = p
    })
  }
  function counts(p) {
    let below=0, above=0
    B.cells(p,(x,z) => {
      const n=16*z+x
      const support=grid[p.y-1][n]
      if (support && B.types[support.id].family!=='Tile') below++
      if (grid[p.y+1][n]) above++
    })
    return [below,above]
  }
  for (const pad of lower) {
    assert.deepEqual(B.footprint(pad),[4,2])
    assert.deepEqual(counts(pad),[8,4])
  }
  for (const beam of upper) {
    assert.deepEqual(B.footprint(beam),[2,8])
    assert.deepEqual(counts(beam),[8,16])
  }
}

// Supplying the same rail from home must leave exactly the moving
// vehicle to pick. Check bag assignments as well as aggregate counts.
function refill(work,check) {
  const line = market.packLine(B,work)
  const {doc} = line
  assert.equal(doc.revision,check.revision)
  assert.equal(doc.bom.length,check.sku)
  assert.equal(doc.steps.length,check.steps)
  assert.deepEqual(doc.steps.flat(),work.parts.map((_,i)=>i))
  assert.equal(doc.steps[baseSteps-1].at(-1),railway.length-1)
  assert.equal(doc.steps[baseSteps][0],railway.length)
  const plan = market.plan([line],'refill',inStock)
  assert.equal(plan.self_count,railway.length)
  assert.equal(plan.supply_count,work.vehicle.length)
  const picks = market.allocation({...plan,pack:{format:'brick-basket/v1',lines:[line]}})
  assert.equal(picks.dry_run,true)
  assert.equal(picks.bag_count,doc.steps.length-baseSteps)
  const required = new Map(B.bom(work.vehicle).map(r=>[r.element_id,r.qty]))
  const used = new Set()
  for (const item of picks.items) {
    assert.equal(item.supply,required.get(item.element_id))
    required.delete(item.element_id)
    for (const bag of item.bags) for (const i of bag.part_indices) {
      assert.ok(bag.step>baseSteps && doc.steps[bag.step-1].includes(i))
      assert.equal(work.vehicle[i-railway.length],work.parts[i])
      assert.equal(work.parts[i].id,item.id)
      assert.equal(work.parts[i].color,item.color)
      assert.ok(!used.has(i))
      used.add(i)
    }
  }
  assert.equal(required.size,0)
  assert.equal(used.size,work.vehicle.length)
}

function checkOne(car,color) {
  const cfg = {car,color}
  const work = build(cfg)
  const {parts,track,vehicle,ranges,name} = work
  assert.deepEqual(work.config,cfg)
  assert.deepEqual(work,build({...cfg,unknown:true}))
  assert.deepEqual(track,railway)
  assert.notEqual(track[0],railway[0])
  assert.equal(ranges[0],track)
  assert.equal(ranges[1],vehicle)
  assert.deepEqual(ranges.flat(),parts)
  assert.equal(new Set(parts).size,parts.length)
  assert.ok(name.includes(cars[car]) && name.includes(colors[color].name))
  assert.ok(vehicle.some(p => p.color===colors[color].main))
  assert.ok(vehicle.every(p => p.y>=deck))
  assert.ok(parts.every(p => B.types[p.id].l>1))
  const xs=[],zs=[]
  for (const p of vehicle) B.cells(p,(x,z)=>{xs.push(x);zs.push(z)})
  // At the declared pitch, any two cars leave one stud of clear air.
  assert.deepEqual([Math.min(...xs),Math.max(...xs)+1],[1,16])
  assert.deepEqual([Math.min(...zs),Math.max(...zs)+1],[3,11])
  const {last,weak,max} = B.check(parts)
  assert.equal(max,heights[car])
  assert.equal(weak.length,0)
  if (car===0) {
    assert.deepEqual(work.chimney,{x:13,y:35,z:7})
    assert.deepEqual(work.lamp,{x:16,y:17.5,z:7})
    const c=work.chimney,l=work.lamp
    for (const x of [c.x-1,c.x]) for (const z of [c.z-1,c.z]) {
      assert.equal(last[16*z+x].top,c.y)
    }
    const bulb = last[16*(l.z-1)+l.x-1]
    assert.equal(bulb.top,20)
    assert.ok(vehicle.some(p => p.x===l.x-1 && p.color===14 &&
      p.y+B.types[p.id].plates*.5===l.y && p.z+B.footprint(p)[1]*.5===l.z))
  } else {
    assert.equal(work.lamp,undefined)
    assert.equal(work.chimney,undefined)
  }
  const audit = KitCheck.run(parts,[0,deck])
  assert.ok(audit.ok)
  assert.deepEqual(audit.errors,[])
  assert.deepEqual(audit.warnings,[])
  assert.deepEqual(audit.sections.map(s => s.components),[1,1])
  assert.deepEqual(audit.sections.map(s => s.count),[track.length,vehicle.length])
  assert.equal(audit.flat,48)
  assert.equal(audit.weak,0)
  const {contacts,spanX,spanZ} = audit.sections[1]
  assert.deepEqual([contacts,spanX,spanZ],[16,10,8])
  const {report,lift} = clinic.analyze(work)
  assert.deepEqual(report.findings,[])
  const raised = lift(deck)
  assert.deepEqual(raised.through,[])
  assert.equal(raised.groups.length,1)
  assert.equal(raised.groups[0].length,vehicle.length)
  assert.deepEqual(raised.pins.sort((a,b)=>a-b),pins)
  joints(parts)
  for (const row of stock.scan(work).rows) {
    assert.ok(row.sets>=50)
    least = Math.min(least,row.sets)
  }
  refill(work,audit)
  assert.ok(!recipes.has(audit.revision))
  recipes.add(audit.revision)
  records[car].push([parts.length,audit.steps])
  pieces+=parts.length
  steps+=audit.steps
}

for (let car=0;car<cars.length;car++) {
  for (let color=0;color<colors.length;color++) checkOne(car,color)
}
assert.equal(recipes.size,30)
// Reproduce the five-segment train in the handbook. Multi-line baskets
// spend a shared inventory in line order, so compare element totals here.
const sample = [0,1,3,2,5].map((color,car)=>build({car,color}))
assert.equal(sample.reduce((n,w)=>n+B.steps(w.parts).length,0),198)
assert.equal(sample.flatMap(w=>w.parts).length,1088)
const lines = sample.map(w=>market.packLine(B,w))
const saved = Object.fromEntries(B.bom(sample.flatMap(w=>w.track)).map(r=>[r.element_id,r.qty]))
const bill = market.plan(lines,'refill',saved)
assert.deepEqual([bill.self_count,bill.supply_count],[250,838])
const baskets = market.allocation({...bill,pack:{format:'brick-basket/v1',lines}})
assert.equal(baskets.dry_run,true)
const needs = new Map(B.bom(sample.flatMap(w=>w.vehicle)).map(r=>[r.element_id,r.qty]))
for (const row of baskets.items) {
  assert.equal(needs.get(row.element_id),row.supply)
  needs.delete(row.element_id)
}
assert.equal(needs.size,0)
const span = a => [Math.min(...a),Math.max(...a)].join('–')
for (const [car,list] of records.entries()) {
  console.log(cars[car],span(list.map(v=>v[0]))+' 件',span(list.map(v=>v[1]))+' 步')
}
console.log('PASS',recipes.size+' 种',pieces+' 件位置',steps+' 步',least+' 套以上收录',pins.length+' 个接点')

