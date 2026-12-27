#!/usr/bin/env node
'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
require('./street-kits.cjs')
for(const v of ['street-brickwork','street-story-core','street-garden-core','street-buddy-core','street-builds','street-jiangnan'])require('../web/'+v+'.js')
global.StreetMarketCore=require('../web/street-market-core.js')
const S=require('../web/street-series-core.js'),L=require('../web/street-album-core.js'),C=require('../web/street-curator-core.js')
for(const v of ['street-dollhouse-core','street-home-core'])require('../web/'+v+'.js')
const W=require('../web/street-wish-core.js')
test('分开理解房屋、宠物和花朵的颜色',()=>{
 const direct=W.direct('在海边住一栋蓝色别墅，白猫守着粉色的雏菊')
 assert.equal(direct.palette,'海盐蓝');assert.equal(direct.fur,'奶白');assert.equal(direct.petal,'桃粉')
 assert.equal(direct.flower,'雏菊');assert.equal(direct.species,'小猫')
})
test('每次产出三份能上街的图纸，版本、数量、故事与材料篮守恒',()=>{
 for(let i=0;i<5;i++){
  const v=W.quick(W.prompts[i],null)
  const {set,quote}=W.compile(v)
  assert.equal(quote.part_count,set.count);assert.equal(quote.quantity,3);assert.equal(quote.items.length,set.sku)
  const world=S.world(set),a=L.decode(B,L.encode(B,world))
  assert.equal(a.story.name,set.name)
  for(const [k,w] of set.works.entries()){
   assert.equal(B.revision(a.lots[StreetStory.slots[k]].parts),w.revision)
   assert.equal(B.revision(w.ranges.flat()),w.revision)
  }
  console.log(set.name,set.count,set.steps,quote.total_cents)
 }
})
test('锁定优先，协议不开放坐标、付款、链接和自由工具名',()=>{
 const base=W.recipe(),suggest=W.recipe(3)
 for(let n=0;n<16;n++){
  const locks=W.groups.map((_,i)=>i).filter(i=>n&(1<<i))
  const v=W.steer(suggest,'',base,locks)
  W.groups.forEach((group,i)=>{for(const key of group)assert.equal(v[key],(locks.includes(i)?base:suggest)[key])})
 }
 assert.deepEqual(W.validate({...base,price:9,action:'checkout',coordinate:'0,0'}),base)
 assert.throws(()=>W.validate({...base,house:'外部模型'}))
 assert.throws(()=>W.validate({...base,second:'http://x'}))
})
