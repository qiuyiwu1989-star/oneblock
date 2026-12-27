#!/usr/bin/env node
'use strict'
// Both players connect to an ephemeral host and share a disposable directory.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {randomBytes}=require('node:crypto'),{tmpdir}=require('node:os')
const {createService}=require('./street-server.cjs')

require('./street-kits.cjs')
require('../web/street-brickwork.js')
const G=require('../web/street-garden-core.js')
test('花圃 19,440 种基因可逆，6,480 份成品抽检，发芽和花苞各自能拼',()=>{
 let n=0
 for(const flower of G.flowers)for(const petal of Object.keys(G.inks))for(const heart of Object.keys(G.hearts))for(const pot of Object.keys(G.pots))for(const height of G.heights){
  const raw={flower,petal,heart,pot,height},leaves=Object.keys(G.greens)
  for(const leaf of leaves){
   const s={...raw,leaf}
   assert.deepEqual(G.decode(G.code(s)),s)
  }
  const def={...raw,leaf:leaves[n%3]},a=G.kit(def)
  assert.equal(streetReview(a.parts).checks.length,0)
  assert.equal(B.check(a.parts).weak.length,0)
  if(n%37===0){
   for(const stage of [0,1,2]){
    const parts=G.kit(def,stage).parts
    const pack=B.pack(0,0,parts)
    assert.equal(pack.steps.flat().length,parts.length)
    assert.equal(pack.bom.reduce((s,row)=>s+row.qty,0),parts.length)
   }
  }
  n++
 }
 assert.equal(n,6480)
})
test('种子配对、关键词约束与计时边界',()=>{
 const a=G.wish(G.presets[0],'想在雪原种一盆粉色山茶，白色的小花盆，开得高一些。')
 assert.equal(G.code(a),'410502')
 assert.equal(G.wish(a,'换成海盐蓝色的小花盆').pot,'海盐')
 assert.throws(()=>G.decode('919999'))
 for(let i=0;i<80;i++){
  const b=G.breed(a,a,i)
  assert.equal(G.traits.filter(([k])=>b[k]!==a[k]).length,1)
  assert.deepEqual(G.breed(a,a,i),b)
 }
 const me={id:'小小',name:'小小'},s=G.action(G.state(),me,{act:'plant',k:0,id:0,seed:a},0)
 const f=s.beds[0]
 assert.deepEqual([0,59999,60000,119999,120000].map(t=>G.stage(f,t)),[0,0,1,1,2])
 const replay=Array(12).fill(0)
 assert.throws(()=>G.action(s,me,{act:'bees',k:0,id:f.id,moves:replay},10))
 const moves=G.cards(f.id).map((v,i)=>[v,i]).sort(([a],[b])=>a-b).map(([,i])=>i)
 const t=G.action(s,me,{act:'bees',k:0,id:f.id,moves},2000)
 assert.equal(G.stage(t.beds[0],2000),1)
 assert.equal(G.stage(G.action(t,me,{act:'water',k:0,id:f.id},3000).beds[0],3000),2)
 assert.deepEqual(s.beds[0].water,[])
})
test('同名街坊同时种植、浇水、移栽权限和重启恢复',async t=>{
 const data=fs.mkdtempSync(path.join(tmpdir(),'street-garden-'))
 let origin,server
 const setup=async()=>{
  server=createService({data}).server
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  origin='http://127.0.0.1:'+server.address().port
 }
 const stop=async()=>new Promise(r=>server.close(r))
 t.after(async()=>{if(server?.listening)await stop();fs.rmSync(data,{force:true,recursive:true})})
 await setup()
 async function request(op,b){
  const r=await fetch(origin+'/api/street/'+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)})
  const body=await r.json()
  if(!r.ok)throw Object.assign(Error(body.message),body)
  return body
 }
 const person=name=>({session:randomBytes(24).toString('hex'),player:{name,room:''}})
 const abc=person('小满'),home=await request('create',abc)
 const {token}=home
 const a={...abc,token},b={...person('小满'),token}
 await request('join',b)

 const pa=randomBytes(24).toString('hex'),pb=randomBytes(24).toString('hex')
 const send=(who,act,k,id=0)=>request('garden',{...who,profile:who===a?pa:pb,act,k,id,seed:G.presets[4]})
 const results=await Promise.allSettled([send(a,'plant',0),send(b,'plant',0)])
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
 const [owner,peer]=results[0].status==='fulfilled'?[a,b]:[b,a]
 const get=await send(peer,'list'),id=get.beds[0].id
 assert.equal(get.beds[0].mine,false)
 assert(!JSON.stringify(get).includes('owner'))
 assert(!JSON.stringify(get).includes(pa))
 await assert.rejects(send(peer,'dig',0,id))
 await send(owner,'water',0,id)
 await assert.rejects(send(owner,'water',0,id))
 const ripe=await send(peer,'water',0,id)
 assert.equal(G.stage(ripe.beds[0],ripe.now),2)
 await send(owner,'plant',1)
 await send(owner,'plant',3)
 await assert.rejects(send(owner,'plant',7))
 await stop();await setup();await request('join',owner)
 const old=await send(owner,'list')
 assert.equal(old.beds[0].mine,true)
 assert.equal(old.beds[0].water.length,2)
 await send(owner,'dig',0,id)
 await send(owner,'plant',0)
 await assert.rejects(send(owner,'dig',0,id))
})
