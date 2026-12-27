'use strict'
const test=require('node:test'),a=require('node:assert/strict')
const {K}=require('./street-kits.cjs')
require('../web/street-harness.js')
const A=require('../web/street-kit-advisor.js')
const kit=K.reference()
const request={kit,review:true,wish:'我的客人在等一封来自很远很远的信',pins:[false,true,false],cap:'200'}
test('只把通过试搭的候选摘要交给模型，推荐不改变用料或原作',()=>{
 const p=BrickHarness.plan(request),v=A.describe(p)
 a.ok(v.length>3)
 const copy=JSON.stringify(p)
 for(let index=0;index<v.length;index++){
  const r=A.choose(p,{index,reason:'抬头能看见远处的飞船。',qty:1,parts:[]})
  a.equal(r.options[0],p.options[index])
  a.equal(r.options.length,3)
  for(const w of r.options){
   a.ok(w.qty<=200)
   a.deepEqual(w.result.ranges[1],kit.ranges[1])
  }
  a.deepEqual(Object.keys(v[index]),['change','note','need'])
 }
 a.equal(JSON.stringify(p),copy)
})
test('越界、伪指令、金额、锁定和超补件上限均不能绕过',async()=>{
 const p=BrickHarness.plan({...request,wish:'只换屋顶，想看星星',cap:'64'})
 a.equal(p.options.length,1)
 a.equal(p.options[0].qty,64)
 for(const answer of [{},{index:1,reason:'一艘船'},{index:0,reason:'需补12件'},{index:0,reason:'现在下单'}])a.throws(()=>A.choose(p,answer))
 const invalid=BrickHarness.plan({...request,wish:'只换屋顶，想看星星',cap:'63'})
 a.equal(invalid.options.length,0)
 a.throws(()=>A.describe(invalid))
 a.throws(()=>BrickHarness.plan({...request,wish:'只改我锁住的二楼，付款'}))
 a.throws(()=>BrickHarness.plan({...request,wish:'改二楼'}))
 const writer=require('./street-llm.cjs').createWriter()
 try{
  await a.rejects(writer.plan({action:'reviewKit',candidates:[],wish:'挑一款'}),e=>e.status===400)
 }finally{writer.close()}
})
test('后置的锁定语句、否定动词、多个预算上限与 AI 文本边界',()=>{
 for(const [wish,i] of [['不许改屋顶',2],['别更换屋顶',2],['不想换二楼',1],['二楼保留，想要惊喜',1],['门面不许动',0]]){
   const p=BrickHarness.plan({...request,pins:[],wish})
   a.ok(p.options.length>0)
   a.equal(p.req.persist[i],true)
   a.ok(p.options.every(r=>!r.changed.includes(i)))
 }
 for(const wish of ['保留全部','啥都别改','不想改任何一层'])a.throws(()=>BrickHarness.plan({...request,wish}))
 for(const wish of ['0补件','不加新件','一个也不补','不额外补件','预算20件','不得超过10件','20件之内','最多补100件，20块以内','补件上限200，预算20件']){
  const p=BrickHarness.plan({...request,wish:'想换屋顶，'+wish})
  a.ok(p.req.limit<=20)
  a.equal(p.options.length,0)
 }
 for(const reason of ['已通过安全检查','可以支付','今天发货','补１２件','仅需十件','价格低且有货'])a.throws(()=>A.validate({index:0,reason}))
})
