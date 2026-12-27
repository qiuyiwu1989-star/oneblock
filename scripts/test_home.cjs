'use strict'
const assert=require('node:assert/strict')
require('./street-kits.cjs')
require('../web/street-brickwork.js')
require('../web/street-dollhouse-core.js')
const H=require('../web/street-home-core.js'),D=StreetDollhouse
for(const [k,lib] of Object.entries({house:D.houses,palette:D.palettes,lower:D.rooms,upper:D.rooms})){
 assert.deepEqual(H.fields[k],lib.map(m=>m.name))
}
const previous=H.draft(),next=H.draft(2,4,2,5)
const wish='海边的蓝色别墅，一楼做饭，二楼看书，想念外婆煮的面。'
assert.deepEqual(H.intent(wish),{palette:'海盐蓝',house:'蓝湾别墅',lower:'厨房',upper:'书房'})
assert.deepEqual(H.intent('楼上要画室，楼下有钢琴'),{lower:'琴房',upper:'画室'})
assert.equal(H.intent('不要红色，喜欢粉色').palette,'杏桃粉')
assert.deepEqual(H.config(H.adapt(previous,next,wish,{palette:true})),{house:'coast',palette:'cream',lower:'kitchen',upper:'library'})
for(const v of ['http://test','street='+'a'.repeat(48),'data:text',' '])assert.throws(()=>H.validate({...previous,intro:v}))
for(let i=0;i<16;i++){
 const locks=Object.fromEntries(Object.keys(H.fields).map((k,j)=>[k,!!(i>>j&1)]))
 const val=H.adapt(previous,next,'',locks)
 for(const k of Object.keys(locks))assert.equal(val[k],locks[k]?previous[k]:next[k])
 assert(H.make(val).check.ok)
}
assert.throws(()=>H.validate({...previous,upper:'支付'}))
assert(!Object.hasOwn(H.validate({...previous,price:1}),'price'))
console.log('建筑师 · 16 种锁定、上下层、用色、文本净化及无价格权限通过')
