const assert = require('node:assert/strict')
global.window = global
for (const file of ['library','model','print','street-builds']) require('../web/'+file+'.js')

const {list, blank} = Shops
assert.equal(list[0].id, 'cafe')
assert.ok(list.length >= 5)
assert.equal(new Set(list.map(s => s.id)).size, list.length)
assert.equal(new Set(list.map(s => s.name)).size, list.length)
assert.notEqual(blank()[0], blank()[0])
assert.equal(blank().length, 1)
B.check(blank())

// Reconstruct occupancy and connections independently of B.check.
// All test pieces are rectangular and placed studs up.
function verifySteps(doc) {
  const top = new Map()
  const installed = new Set()
  const tally = new Map()
  for (const batch of doc.steps) {
    assert.ok(batch.length > 0 && batch.length <= 12)
    const pending = []
    for (const index of batch) {
      assert.ok(!installed.has(index))
      const p = doc.parts[index]
      const type = B.types[p.id]
      const width = p.r ? type.w : type.l
      const depth = p.r ? type.l : type.w
      let contacts = 0
      for (let x=p.x; x<p.x+width; x++) {
        for (let z=p.z; z<p.z+depth; z++) {
          assert.ok(x >= 0 && z >= 0 && x < 16 && z < 16)
          const k = z*16+x, support = top.get(k)
          if (index > 0) {
            assert.ok(support && support.top <= p.y)
            if (support.top === p.y && support.studs) contacts++
          }
          pending.push([k, {top:p.y+type.plates, studs:type.family!=='Tile'}])
        }
      }
      if (index > 0) assert.ok(contacts*2 >= width*depth, JSON.stringify(p))
      installed.add(index)
      const key = p.id+'/'+p.color
      tally.set(key, (tally.get(key)||0)+1)
    }
    assert.equal(new Set(pending.map(([k])=>k)).size, pending.length)
    for (const [k, cell] of pending) top.set(k, cell)
  }
  assert.equal(installed.size, doc.parts.length)
  for (const row of doc.bom) {
    assert.ok(row.design_id && row.element_id && B.ids(row.id,row.color).includes(row.element_id))
    const key = row.id+'/'+row.color
    assert.equal(tally.get(key),row.qty)
    tally.delete(key)
  }
  assert.equal(tally.size,0)
}

for (const [index, shop] of list.entries()) {
  assert.ok(shop.name && shop.story)
  const {parts} = shop
  assert.equal(parts[0].id,'91405')
  assert.equal(parts.filter(p => p.y===0).length,1)
  const {max,weak} = B.check(parts)
  assert.equal(weak.length,0)
  const doc = {...B.pack(index,0,parts),name:shop.name}
  verifySteps(doc)
  const manual = manualHTML(doc)
  assert.ok(manual.includes(shop.name))
  assert.equal((manual.match(/<article>/g)||[]).length,doc.steps.length)
  const ldr = B.ldr(index,0,parts)
  assert.equal((ldr.match(/^1 /gm)||[]).length,parts.length)
  assert.equal((ldr.match(/^0 STEP/gm)||[]).length,doc.steps.length)
  console.log(shop.id,shop.name,parts.length+' 件',doc.bom.length+' 种带色件',doc.steps.length+' 步',max+' 板高')
}

require('../web/street-review.js')
require('../web/street-previews.js')
const cafe=list[0],checks=streetReview(cafe.parts)
assert.deepEqual(checks.checks.map(c=>[c.step,c.cell,c.count]),[[40,'G6',1],[40,'I6',1]])
for(const lot of list){
 assert.equal(streetReview(lot.parts).flat,48)
 assert.ok(StreetPreviews[B.revision(lot.parts)]?.startsWith('data:image/png;base64,'))
}
for(const c of [4,14,15]){
 const changed=cafe.parts.concat(Shops.flower(14,11,c)),pack=B.pack(0,0,changed)
 assert.equal(pack.parts.length,296)
 assert.equal(pack.steps.length,44)
 verifySteps(pack)
 assert.equal(require('../web/street-api.js').price(pack).unit_cents,19422)
}
console.log('Street edge, review flags, previews and all 3 flower deliveries verified.')
