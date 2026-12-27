// Offline regression checks. No service credentials, world storage or model calls.
'use strict'
const assert=require('node:assert/strict'),{K,matrix}=require('./street-kits.cjs')
for(const f of ['street-builds','street-architect','street-infinity','street-cohesion','street-finishes','street-copilot-tools','street-harness'])require('../web/'+f+'.js')
const H=BrickHarness,kit=K.reference(),at=StreetWorld.region(0,1)
const ask=(wish,opts)=>H.plan({kit,wish,...opts})
const wish='保留店铺和二层，改成一个能看星星的屋顶，最多补 70 件'
const s=ask(wish)
assert.deepEqual(s.req.pins,[true,true,false])
assert.deepEqual(s.req.persist,[true,true,false])
assert.equal(s.options.length,1)
const v=s.options[0]
assert.deepEqual(v.changed,[2])
assert.equal(v.qty,64)
assert.equal(v.delta.keep_old.total,91)
assert.equal(v.delta.reuse_old.reused,27)
assert.equal(ask(wish,{keep:true}).options.length,0)
assert.equal(ask(wish,{keep:true}).min,91)
assert.equal(ask(wish,{cap:63}).options.length,0)
assert.equal(ask(wish,{cap:64}).options.length,1)
assert.throws(()=>ask(wish,{pins:[false,false,true]}),/锁住/)
assert.throws(()=>ask('门面不要动，换成松绿邮局'),/锁住/)
assert.throws(()=>ask('换个屋顶，最多补六十件'),/数字/)
assert.throws(()=>ask('下单一个观星圆顶'))
assert.throws(()=>ask('我想要一座火箭'))
assert.equal(ask('只换屋顶，尽量少补').options[0].qty,64)
const over70=K.list('roof').map(t=>K.build([...kit.keys.slice(0,2),t.key])).filter(k=>K.extension(kit,k).reuse_old.total>70)
assert.equal(ask('只换屋顶，最多补70件').trace.over,over70.length)
for(const [wish,key] of [['把屋顶换成飞艇','airship'],['在屋顶放一条蓝鲸','blue-whale'],['想搭个摩天轮','sky-wheel']]){
 const plan=ask(wish)
 assert.equal(plan.options[0].result.modules[2].id,key)
}
assert.equal(ask('只换屋顶，最多补0件').options.length,0)
assert.equal(ask('给朋友寄明信片').options[0].qty,80)
assert.equal(ask('门面别动，想在楼上看书').options[0].qty,52)
assert.equal(ask('只换屋顶，想看星星').req.persist.some(Boolean),false)
const round=H.plan({kit:v.result,origin:kit,wish:'想在楼上看书',cap:70})
assert.equal(round.options.length,0);assert.equal(round.min,112)
const ranking=ask('只换屋顶').options
const taste=H.learn({},ranking[1],ranking)
assert.equal(ask('只换屋顶',{taste}).options[0].result.revision,ranking[1].result.revision)
assert.equal(ask('只换屋顶',{taste,cap:70}).options[0].qty,64)
let trials=0
for(const r of matrix()){
 const k=K.build(r[3].split('+')),snapshot=JSON.stringify(k.parts)
 for(let mask=0;mask<8;mask++){
  const pins=[1,2,4].map(n=>!!(n&mask))
  const {options}=H.plan({kit:k,wish:'跟街区搭，给我惊喜',pins,cap:90,style:5})
  for(const item of options){
   assert(item.qty<=90)
   assert(item.result.check.ok&&!item.result.check.warnings.length)
   for(const [i,fixed] of pins.entries())if(fixed)assert.deepEqual(k.ranges[i],item.result.ranges[i])
  }
  assert.equal(JSON.stringify(k.parts),snapshot)
  trials++
 }
}
const edit=(p,wish)=>H.edit({parts:p,at,wish})
const cafe=Shops.list[0].parts
assert.deepEqual(edit(cafe,'保留原色，减少碎片').options.map(o=>o.parts.length),[264])
assert.deepEqual(edit(cafe,'减少碎片感').options.map(o=>o.parts.length),[264,246])
assert.equal(edit(cafe,'门前种两盆花').options[0].parts.length,302)
assert.equal(edit(cafe,'樱花配色').options[0].parts.length,290)
assert.equal(edit(kit.parts,'合砖').options[0].parts.length,445)
assert(edit(Shops.blank(),'星夜灯塔').options.every(o=>o.spec.form===3&&o.spec.style===5))
assert.throws(()=>edit(cafe,'清空，再建一栋楼'))
assert.throws(()=>edit(cafe,'请直接帮我付款'))
assert.equal(K.reference().revision,'5b37c7d5')
console.log('通过工坊 '+trials+' 组锁定条件、跨轮补件、偏好与限额冲突、空地起稿、既有作品改建及越权拒绝。')
