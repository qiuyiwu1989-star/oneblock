'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
require('./street-kits.cjs')
require('../web/street-brickwork.js')
const C=require('../web/street-postride-core.js')
test('360 块邮局，每张任务卡可走通，数字棋子与实物分件守恒',()=>{
 const seen=new Set(),level=[[],[],[]],pieces=[]
 for(let seed=0;seed<360;seed++){
  const v=C.generate(487*seed,seed%6,seed%3),r=C.routes(v)
  assert.deepEqual(C.generate(487*seed,seed%6,seed%3),v)
  assert(r.valid);assert.equal(r.cards.length,12)
  for(const card of r.cards){
   const code=C.encode(v,card.i),decoded=C.decode(code)
   assert.deepEqual(decoded,{plan:v,card:card.i})
   const current=C.verify(v,card.i,card.trace)
   assert.equal(current.way.length,card.trace.length+1)
   assert.equal(v.map[current.pos],card.order.at(-1))
   assert.throws(()=>C.verify(v,card.i,card.trace.slice(1)))
  }
  level[seed%3].push(r.cards[0].steps)
  const model=C.build(v)
  pieces.push(model.parts.length)
  assert.equal(model.pawn.length,5)
  assert.equal(model.pawn.length+model.field.length,model.parts.length)
  assert.equal(model.parts.filter(p=>B.types[p.id].l===1).length,0)
  assert.equal(B.check(model.field).weak.length,0)
  assert.equal(streetReview(model.parts).checks.length,0)
  assert.deepEqual(C.recognize(model.parts),v)
  assert.equal(C.recognize(model.parts.slice(1)),null)
  seen.add(model.revision)
 }
 assert(seen.size>355)
 console.log('独立图纸',seen.size,'件数',Math.min(...pieces),Math.max(...pieces),'首张最优步数',level.map(a=>[Math.min(...a),Math.max(...a)]))
})
test('只在停下时投递，回放拒绝多余、伪造和越界输入',()=>{
 const v=C.validate({theme:0,map:'S.A..B........................C.....'})
 const first=C.verify({...v,map:'S....A........................C....B'},0,'1',false)
 assert.equal(first.next,1)
 assert(!C.routes(v).valid)
 assert.equal(C.stops(v.map)[1],5)
 assert.throws(()=>C.verify(v,0,'1',false))
 const a=C.generate(0,0,0),r=C.routes(a).cards[0]
 assert.throws(()=>C.verify(a,0,r.trace+'1'))
 assert.throws(()=>C.verify(a,0,'4444'))
 assert.throws(()=>C.verify(a,0,'0'.repeat(193)))
 assert.throws(()=>C.verify(a,12,r.trace))
 for(const invalid of ['',null,{},'P00-ZZZZZZZ-0123','P00-0000000-0000','P00-0000001-0123'])assert.throws(()=>C.decode(invalid))
})
test('小砌修路按最低改动数给建议，保留四站',()=>{
 const v=C.generate(0,0,0)
 assert.deepEqual(C.repair(v).cells,[])
 const errors=Array.from(v.map,(_,i)=>i).filter(i=>!C.marks.includes(v.map[i])).map(i=>C.change(v,'X',i)).filter(p=>!C.routes(p).valid)
 assert(errors.length)
 for(const m of errors){
  const a=C.repair(m)
  assert.equal(a.cells.length,1)
  assert(C.routes(a.plan).valid)
  for(const s of C.marks)assert.equal(a.plan.map.indexOf(s),m.map.indexOf(s))
 }
 assert.equal(C.repair({theme:3,map:'SABC'+'X'.repeat(32)}),null)
})
test('仅同街见榜，重进保留。主机用口令重建地图并复核每一步',async()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
 const {createService}=require('./street-server.cjs')
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'street-ride-'))
 const app=createService({data}),server=app.server
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const base='http://127.0.0.1:'+server.address().port
 async function req(op,body,status=200){
  const r=await fetch(base+'/api/street/'+op,{method:'POST',headers:{origin:base,'Content-Type':'application/json'},body:JSON.stringify(body)})
  const v=await r.json();assert.equal(r.status,status,v.message);return v
 }
 try{
  const me={session:'a'.repeat(48)},you={session:'b'.repeat(48)}
  const {token}=await req('create',{...me,player:{name:'明日'}})
  Object.assign(me,{token});Object.assign(you,{token})
  await req('join',{...you,player:{name:'今日'}})
  const v=C.generate(0,0,0),trace=C.routes(v).cards[0].trace
  const body={...me,action:'record',code:C.encode(v),trace,name:'忽略',steps:0}
  await req('ride',{...body,trace:'3'},422)
  await req('ride',{...body,trace:trace+'1'},422)
  await req('ride',{...body,code:'ZZ'},422)
  assert.deepEqual((await req('ride',{...you,action:'list'})).routes,[])
  await req('ride',body);await req('ride',body)
  const rank=await req('ride',{...you,action:'list'})
  assert.deepEqual(rank.routes,[{code:body.code,scores:[{name:'明日',trace}]}])
  const solo={session:'c'.repeat(48)}
  const other=await req('create',{...solo,player:{name:'新朋友'}})
  assert.deepEqual((await req('ride',{...solo,token:other.token,action:'list'})).routes,[])
  await req('leave',you);await req('join',{...you,player:{name:'回来看看'}})
  assert.deepEqual(await req('ride',{...you,action:'list'}),rank)
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(data,{recursive:true,force:true})}
})
