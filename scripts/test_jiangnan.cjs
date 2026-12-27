#!/usr/bin/env node
// Digital build and disassembly tests. No server, network, user data or generated files.
'use strict'
const assert = require('node:assert/strict')
global.window = global
for (const file of ['library','model','street-review','street-brickwork','street-kit-check','street-jiangnan','street-series-core']) {
  require('../web/' + file + '.js')
}
const clinic = require('../web/street-clinic-core.js').create(B)
const works = StreetJiangnan.build()
const again = StreetJiangnan.build()
const series = StreetSeries.curated('rain')
assert.deepEqual(works.map(w => w.name), ['听雨茶楼','拱月石桥','花窗伞坊'])
assert.deepEqual(works, again)
assert.equal(series.id, 'rain')
assert.equal(series.works.length, 3)
assert.equal(series.count, works.flatMap(w => w.parts).length)
assert.ok(series.count <= 2180)
const inventory = new Map()
let tiny = 0, steps = 0, ties = 0
for (const [i, w] of works.entries()) {
  const {name, parts, ranges, story} = w
  assert.ok(story.length > 12)
  assert.notEqual(parts[0], again[i].parts[0])
  assert.deepEqual(parts, series.works[i].parts)
  assert.deepEqual(parts, ranges.flat())
  assert.equal(new Set(parts).size, parts.length)
  const starts = i === 1 ? [0] : [0, 22, 44]
  assert.deepEqual(ranges.map(g => g[0].y), starts)
  const {history, weak} = B.check(parts)
  assert.deepEqual(parts, history)
  assert.deepEqual(weak, [])
  const q = streetReview(parts)
  assert.equal(q.flat, 48)
  assert.equal(q.weak, 0)
  assert.deepEqual(q.checks, [])
  const check = KitCheck.run(parts, starts)
  assert.ok(check.ok, name + ' ' + check.errors.join(' '))
  assert.deepEqual(check.errors, [])
  assert.deepEqual(check.warnings, [])
  assert.deepEqual(check.sections.map(s => s.count), ranges.map(g => g.length))
  for (const [j, s] of check.sections.entries()) {
    assert.equal(s.components, 1)
    if (j) assert.deepEqual([s.contacts, s.spanX, s.spanZ], [16, i ? 10 : 14, 7])
  }
  const analysis = clinic.analyze(w)
  const {report} = analysis
  assert.deepEqual(report.findings, [])
  assert.equal(report.summary.weak, 0)
  assert.equal(report.revision, series.works[i].revision)
  ties += report.summary.crossed
  for (const y of starts.slice(1)) {
    const cut = analysis.lift(y)
    assert.deepEqual(cut.through, [])
    assert.equal(cut.groups.length, 1)
    assert.equal(cut.groups[0].length, parts.filter(p => p.y >= y).length)
    assert.equal(cut.pins.length, 16)
    assert.equal(new Set(cut.pins).size, 16)
  }
  // Ensure the openings are literal voids, including the moon gate and the underpass.
  const empty = (x0, x1, z0, z1, y0, y1) => {
    for (const p of parts) {
      if (p.y >= y1 || p.y + B.types[p.id].plates <= y0) continue
      const [dx, dz] = B.footprint(p)
      assert.ok(p.x >= x1 || p.x + dx <= x0 || p.z >= z1 || p.z + dz <= z0,
        name + ' blocked aperture at ' + JSON.stringify(p))
    }
  }
  empty(0, 16, 13, 16, 2, 120)
  if (!i) empty(6, 10, 8, 10, 3, 18)
  if (i === 1) {
    empty(6, 10, 3, 7, 3, 15)
    empty(10, 13, 0, 2, 23, 33)
  }
  if (i === 2) empty(3, 7, 8, 10, 3, 17)
  // Assembly steps, per-plot order and range-by-range picking must agree exactly.
  const doc = B.pack(i, 0, parts)
  assert.equal(doc.revision, report.revision)
  assert.deepEqual(doc.steps.flat(), parts.map((_, n) => n))
  const required = new Map()
  for (const range of ranges) for (const line of B.bom(range)) {
    const key = line.id + '/' + line.color
    required.set(key, (required.get(key) || 0) + line.qty)
  }
  for (const {id, color, qty, element_id} of doc.bom) {
    const key = id + '/' + color
    assert.ok(B.ids(id, color).includes(element_id))
    assert.equal(required.get(key), qty)
    required.delete(key)
    inventory.set(key, (inventory.get(key) || 0) + qty)
  }
  assert.equal(required.size, 0)
  const small = parts.filter(p => B.footprint(p).every(n => n === 1)).length
  tiny += small
  steps += doc.steps.length
  console.log(name, doc.revision, parts.length + ' 件', doc.bom.length + ' 种', doc.steps.length + ' 步',
    '分层 ' + ranges.map(g => g.length).join(' / '), '1×1 共 ' + small + ' 件')
}
assert.equal(inventory.size, series.sku)
assert.equal([...inventory.values()].reduce((a,b) => a + b, 0), series.count)
assert.equal(steps, series.steps)
assert.ok(tiny * 10 <= series.count, '复查小件比例')
console.log('江南雨巷', series.count + ' 件', inventory.size + ' 种', steps + ' 步',
  ties + ' 处跨接', '1×1 共 ' + tiny + ' 件，占 ' + (100 * tiny / series.count).toFixed(2) + '%',
  '三个独立清单、七段连通性和四处分层接点均通过')
