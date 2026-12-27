'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
require('./street-kits.cjs')
global.window=global
for(const k of ['brickwork','story-core','builds','park-rides'])require('../web/street-'+k+'.js')
global.StreetMarketCore=require('../web/street-market-core.js')
const S=require('../web/street-series-core.js'),L=require('../web/street-album-core.js')
const P=require('../web/street-park-core.js')
test('游园会心愿中直述的涂装、灯光、烟花和锁定项保持一致',()=>{
 const wish='给妹妹办生日会，薄荷绿摩天轮，柠檬黄木马，紫色船，傍晚，爱心烟花'
 const d=P.make(wish)
 assert.equal(d.shape,'爱心');assert.equal(d.light,'落日')
 assert.deepEqual(P.fields.map(k=>d[k]),['薄荷海盐','柠檬奶油','星空葡萄'])
 assert.deepEqual(P.make(wish,P.initial,d,Object.keys(P.enums)).wheel,P.initial.wheel)
 assert.deepEqual(P.clean({...d,left:'木马的信：橘猫在海边。去找它吧。去找它吧。去找'}).left,'橘猫在海边。去找它吧。')
 assert.throws(()=>P.validate({...d,wheel:2}))
 assert.throws(()=>P.validate({...d,center:''}))
 assert.equal(P.validate({...d,name:'<a>&'}).name,'a')
 assert.equal(P.validate({...d,extra:'unused'}).extra,undefined)
 assert.deepEqual(P.decode('69922'),P.validate(P.initial))
 assert.deepEqual(P.colors,StreetParkRides.colors.map(c=>c.name))
})
test('64 组三件配色和 9 种气氛，经新街、回读、材料篮和现场识别',()=>{
 const codes=new Set()
 for(let n=0;n<64;n++){
  const palette=n.toString(4).padStart(3,'0')
  for(let t=0;t<9;t++){
   const code=palette+t.toString(3).padStart(2,'0')
   const d=P.decode(code);assert.equal(P.encode(d),code);codes.add(code)
  }
  const plan=P.decode(palette+(n%9).toString(3).padStart(2,'0'))
  const {set,quote}=P.compile(plan)
  assert.equal(quote.part_count,set.count);assert.equal(quote.quantity,3)
  assert.equal(quote.items.length,set.sku);assert(quote.total_cents>0)
  const block=L.decode(B,L.encode(B,S.world(set)))
  assert.equal(block.lots.filter(l=>l.parts.length===1).length,5)
  const first=P.fromStreet(block.lots,block,P.initial)
  for(const k of [...P.fields,'light','left','right','center','name'])assert.equal(first[k],plan[k])
  for(const k of [0,1,2]){
   const data=block.lots[k].parts
   assert.equal(P.recognize(data).ride,[0,2,1][k])
   assert(!P.recognize(data.slice(0,-1)))
  }
 }
 assert.equal(codes.size,576)
})
test('三种项目均留出可按中的时间段',()=>{
 for(let i=0;i<3;i++){
  let pass=0
  for(let t=0;t<15000;t+=10){
   const {pos,hit}=P.tap(i,t)
   assert(pos>=0&&pos<=1);pass+=Number(hit)
  }
  assert(pass>320&&pass<650)
 }
})
