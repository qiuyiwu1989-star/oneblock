#!/usr/bin/env node
'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
require('./street-kits.cjs')
for(const v of ['street-brickwork','street-story-core','street-garden-core','street-buddy-core','street-builds','street-jiangnan','street-starlight'])require('../web/'+v+'.js')
global.StreetMarketCore=require('../web/street-market-core.js')
const S=require('../web/street-series-core.js'),L=require('../web/street-album-core.js'),C=require('../web/street-curator-core.js')
function check(set){
 const world=S.world(set),a=L.decode(B,L.encode(B,world))
 assert.equal(a.story?.name,world.story?.name)
 const quote=S.quote(set)
 assert.equal(quote.part_count,set.count)
 assert.equal(quote.quantity,3)
 assert.equal(quote.items.length,set.sku)
 for(const [i,w] of set.works.entries()){
  assert.deepEqual(a.lots[StreetStory.slots[i]].parts,w.parts)
  assert.equal(B.revision(w.ranges.flat()),w.revision)
  const doc=B.pack(0,0,w.parts)
  assert.equal(doc.steps.flat().length,w.parts.length)
  assert.equal(doc.bom.reduce((s,b)=>s+b.qty,0),w.parts.length)
 }
 assert.equal(a.lots.filter(l=>l.parts.length===1).length,5)
 return a
}
test('系列展厅的三份合单、分层、图纸和新街坐标逐件一致',()=>{
 assert.equal(S.options().length,6)
 for(const choice of S.options()){
  const set=S.curated(choice.id)
  const a=check(set)
  assert.equal(a.story.name,set.name)
 }
 const a=S.curated('tide')
 check(S.complete({...a,works:[a.works[1],a.works[1],a.works[0]],arc:null}))
})
test('闭集策展引擎支持硬约束、保留单栋、预算冲突和关键词禁用',()=>{
 const wish='星空街道，左边邮局，中间摩天轮，右边飞艇，1500 件以内'
 const q=C.parse(wish),raw=C.template(wish)
 raw.scenes[1].roof='爱心信封'
 const result=C.search(raw,q)
 assert(result.feasible>0&&result.feasible<result.candidates)
 for(const item of result.items){
  const set=C.make(item)
  const a=check(set)
  assert.equal(a.style,5)
  assert(set.count<=1500)
  assert.equal(item.keys[0][0],'post@1');assert.equal(item.keys[1][2],'sky-wheel@1');assert.equal(item.keys[2][2],'airship@1')
  assert.equal(S.quote(set).total_cents,item.cents)
 }
 assert.equal(C.search(raw,{...q,count:result.min-1}).items.length,0)
 assert.equal(C.search(raw,{...q,cents:result.cheap-1}).items.length,0)
 const first=result.items[0]
 const alt=C.search(first.plan,C.parse('中间蓝鲸，不要摩天轮。'),[true])
 assert(alt.items.length)
 for(const item of alt.items){
  assert.deepEqual(item.keys[0],first.keys[0]);assert.equal(item.keys[1][2],'blue-whale@1')
  assert(!item.keys.flat().includes('sky-wheel@1'))
 }
 assert.equal(C.search(first.plan,C.parse('左边照相馆'),[true]).candidates,0)
 const free=C.search(raw,C.parse(''))
 assert.equal(free.candidates,96*95*94)
 assert.equal(free.feasible,free.candidates)
 assert.throws(()=>C.validate({...raw,scenes:[]}));assert.throws(()=>C.validate({...raw,name:'https://x'}))
 assert.throws(()=>C.make({...first,cents:first.cents-1}))
})
