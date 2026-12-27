#!/usr/bin/env node
// Local verification of geometry, walkable areas, split floors and picking.
'use strict'
const assert = require('node:assert/strict')
global.window = global
for (const file of ['library','model','street-review','street-brickwork','street-kit-check','street-starlight','street-series-core']) {
  require('../web/' + file + '.js')
}
const clinic = require('../web/street-clinic-core.js').create(B)
const stock = require('../web/street-stockroom-core.js').create(B, LIB)
const M = require('../web/street-mini-core.js')
const market = require('../web/street-market-core.js')
const supply = require('../web/street-market-supply.js')
const works = StreetStarlight.build()
const again = StreetStarlight.build()
const series = StreetSeries.curated('starport')
assert.deepEqual(works.map(w => w.name), ['拾星天文台','星环渡站','逐光发射港'])
assert.deepEqual(works, again)
assert.equal(series.id, 'starport')
assert.equal(series.works.length, 3)
assert.ok(series.count <= 1500 && series.sku <= 145)

const inventory = new Map()
const shades = new Set()
let smallCount = 0, steps = 0, crossed = 0, least = Infinity
for (const [i, w] of works.entries()) {
  const {name, parts, ranges, story} = w
  const {history, weak, max, last} = B.check(parts)
  assert.ok(story.length > 12)
  assert.notEqual(parts[0], again[i].parts[0])
  assert.deepEqual(parts, series.works[i].parts)
  assert.deepEqual(parts, history)
  assert.deepEqual(weak, [])
  assert.deepEqual(parts, ranges.flat())
  assert.equal(new Set(parts).size, parts.length)
  assert.deepEqual(ranges.map(g => g[0].y), [0,22])
  const q = streetReview(parts)
  assert.equal(q.flat, 48)
  assert.equal(q.weak, 0)
  assert.deepEqual(q.checks, [])
  const check = KitCheck.run(parts, [0,22])
  assert.ok(check.ok)
  assert.deepEqual(check.errors, [])
  assert.deepEqual(check.warnings, [])
  assert.deepEqual(check.sections.map(s => s.count), ranges.map(g => g.length))
  for (const s of check.sections) assert.equal(s.components, 1)
  const {contacts, spanX, spanZ} = check.sections[1]
  assert.deepEqual([contacts,spanX,spanZ], i === 1 ? [32,16,11] : [16,16,7])
  const {report, lift} = clinic.analyze(w)
  assert.deepEqual(report.findings, [])
  assert.equal(report.summary.weak, 0)
  assert.equal(report.revision, series.works[i].revision)
  crossed += report.summary.crossed
  const cut = lift(22)
  assert.deepEqual(cut.through, [])
  assert.equal(cut.groups.length, 1)
  assert.equal(cut.groups[0].length, ranges[1].length)
  assert.equal(cut.pins.length, contacts)
  assert.equal(new Set(cut.pins).size, contacts)

  const volume = new Array(max * 256)
  let small = 0
  for (const p of parts) {
    shades.add(p.color)
    const [width, depth] = B.footprint(p)
    assert.ok(width * depth > 1)
    if (width * depth === 2) small++
    B.cells(p, (x,z) => {
      for (let y=p.y; y<p.y+B.types[p.id].plates; y++) volume[y*256+z*16+x] = p.color
    })
  }
  smallCount += small
  assert.ok(small <= parts.length * .20)
  const region = (x0,x1,z0,z1,y0,y1,color=undefined) => {
    for (let y=y0; y<y1; y++) for (let z=z0; z<z1; z++) for (let x=x0; x<x1; x++) {
      assert.equal(volume[y*256+z*16+x], color, name + ' ' + [x,z,y])
    }
  }
  // Match all four stripes of the elevated track, and the clear promenade.
  for (const cell of last.slice(12*16)) {
    assert.equal(cell.top, 2)
    assert.equal(B.types[cell.part.id].family, 'Tile')
  }
  region(0,16,10,12,18,19,0)
  region(0,16,10,12,19,20,85)
  region(0,6,10,12,20,21,322)
  region(6,10,10,12,20,21,191)
  region(10,16,10,12,20,21,322)
  region(0,16,10,12,21,22,0)
  if (i !== 1) {
    region(6,10,7,12,3,18)
    region(7,10,0,12,3,18)
    const sim = M.simulation(M.geometry(parts,true), {x:8.5,z:14.5,y:2})
    for (let j=0; j<100; j++) sim.advance(.025, {dz:-1})
    assert.ok(sim.state.z < 4 && sim.state.y === 3 && sim.state.grounded)
  }
  if (i === 0) {
    region(5,7,0,2,38,42,0)
    region(10,11,3,7,60,61,191)
  }
  if (i === 1) {
    region(4,12,7,9,3,14)
    region(6,10,0,16,54,60)
    region(3,13,3,7,44,45,191)
    region(3,5,9,11,8,11,191)
    region(10,14,1,3,5,9,191)
  }
  if (i === 2) {
    for (const x of [5,9,13]) region(x,x+2,4,6,33,35,191)
  }
  const doc = B.pack(i, 0, parts)
  assert.equal(doc.revision, report.revision)
  assert.deepEqual(doc.steps.flat(), parts.map((_,n) => n))
  const required = new Map()
  for (const range of ranges) for (const line of B.bom(range)) {
    const key = line.id + '/' + line.color
    required.set(key, (required.get(key) || 0) + line.qty)
  }
  for (const {id,color,qty,element_id} of doc.bom) {
    const key = id + '/' + color
    assert.ok(B.ids(id,color).includes(element_id))
    assert.equal(required.get(key), qty)
    required.delete(key)
    inventory.set(key, (inventory.get(key) || 0) + qty)
  }
  assert.equal(required.size, 0)
  const rows = stock.scan(w).rows
  assert.equal(rows.length, doc.bom.length)
  for (const row of rows) {
    assert.ok(row.sets >= 50)
    least = Math.min(least, row.sets)
  }
  steps += doc.steps.length
  console.log(name, doc.revision, parts.length+' 件', doc.bom.length+' 种', doc.steps.length+' 步',
    '分层 '+ranges.map(g => g.length).join(' / '), max+' 板', '1×2 共 '+small+' 件')
}
assert.deepEqual([...shades].sort((a,b) => a-b), [0,1,15,71,72,85,191,322])
assert.equal(inventory.size, series.sku)
assert.equal([...inventory.values()].reduce((a,b) => a+b, 0), series.count)
assert.equal(steps, series.steps)

// Reconstruct every dry-run bag from the packed diagrams. No inventory is assumed.
const lines = works.map(w => market.packLine(B,w))
const plan = {...market.plan(lines), pack:{format:'brick-basket/v1',lines}}
const inquiry = supply.build(B, LIB, plan)
assert.equal(inquiry.known, false)
assert.equal(inquiry.total, series.count)
assert.equal(inquiry.rows.length, series.sku)
for (const row of inquiry.rows) assert.equal(row.need, inventory.get(row.id+'/'+row.color))
const picks = market.allocation(plan)
assert.equal(picks.dry_run, true)
assert.equal(picks.bag_count, series.steps)
const seen = new Set()
for (const row of picks.items) for (const v of row.bags) for (const i of v.part_indices) {
  const doc = lines[v.line-1].doc
  assert.ok(doc.steps[v.step-1].includes(i))
  const p = doc.parts[i]
  assert.equal(p.id, row.id)
  assert.equal(p.color, row.color)
  seen.add(v.line+'/'+i)
}
assert.equal(seen.size, series.count)
console.log('星海天文港', series.count+' 件', inventory.size+' 种', steps+' 步', crossed+' 处跨接',
  '1×2 共 '+smallCount+' 件', '最少收录 '+least+' 套', '三份图纸、六段拆层、两条通路与配货模拟均通过')

