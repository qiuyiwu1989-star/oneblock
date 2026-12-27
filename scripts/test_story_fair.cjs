#!/usr/bin/env node
'use strict'
// Both players connect to an ephemeral host and share a disposable directory.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {randomBytes}=require('node:crypto'),{tmpdir}=require('node:os')
const {createService}=require('./street-server.cjs')
global.window=global
for(const f of ['library','model','street-review','street-builds','street-architect','street-infinity','street-brickwork','street-fair-core','street-story-core'])require('../web/'+f+'.js')
const F=StreetFair,S=StreetStory
const example={name:'漫游湾',style:'海湾',opening:'沙滩上有第三双脚印。',scenes:[0,1,2].map((i)=>({
 name:['珊瑚旅社','星尘塔','来信书屋'][i],form:['旅舍','灯塔','书屋'][i],levels:[2,3,1][i],accent:S.accents[i],roof:S.roofs[i],letter:['清晨潮水退去。','谁在海面上跑步？','我把脚印装进口袋，带回家。'][i]
}))}
function check(p,solid=false){
 const doc=B.pack(0,0,p)
 assert.equal(doc.steps.flat().length,p.length)
 assert.equal(new Set(doc.steps.flat()).size,p.length)
 assert.equal(doc.bom.reduce((n,b)=>n+b.qty,0),p.length)
 assert(doc.bom.every(b=>b.element_id))
 if(solid){assert.equal(streetReview(p).checks.length,0);assert.equal(streetReview(p).flat,48)}
}
test('九个灯面、六套配色、装饰格合并后保持连接',()=>{
 const count=new Set()
 F.motifs.forEach(({bits},i)=>{
  assert.equal(bits.length,56)
  assert(F.match(i,bits))
  assert(!F.match(i,'0'.repeat(56)))
  assert(!F.match(i,'1'.repeat(56)))
  F.themes.forEach((theme,j)=>{
   let added=0
   const other=bits.replace(/0/g,()=>added++<8?'1':'0')
   assert(F.match(i,other))
   for(const design of [bits,other]){
    const p=F.kit({index:i%3,theme:j,bits:design}).parts
    check(p,true);count.add(B.revision(p))
   }
  })
 })
 assert.equal(count.size,108)
 const r=F.round(20261228)
 assert.throws(()=>F.submit(r,{day:20261227,index:0,theme:0,bits:F.motifs[0].bits},'小立'))
 assert.throws(()=>F.submit(r,{day:r.day,index:0,theme:0,bits:'1'.repeat(56)},'小立'))
})
test('故事生成器限于目录内设计，锁定店铺互不牵连，掌心微缩街景逐件记账',()=>{
 const a=S.build(example),p=structuredClone(example)
 p.scenes[1].levels=1
 const b=S.build(p)
 assert.deepEqual(a.shops[0],b.shops[0]);assert.deepEqual(a.shops[2],b.shops[2])
 assert.notDeepEqual(a.shops[1],b.shops[1])
 assert.notEqual(a.region.id,b.region.id)
 assert.throws(()=>S.validate({...example,scenes:[]}))
 assert.throws(()=>S.validate({...example,style:'invalid'}))
 assert.equal(S.validate({...example,name:'<新街>"&',order:112}).name,'新街')
 assert(!('order'in S.validate({...example,order:112})))
 for(const style of S.styles){
  const work={...example,style}
  const {region,shops,lots}=S.build(work)
  assert.equal(S.styles[region.style],style)
  assert.equal(lots.length,8)
  assert(lots.filter(l=>l.parts.length===1).length>=2)
  shops.forEach((w,i)=>{check(w.parts);assert.equal(w.name,lots[S.slots[i]].name)})
  for(let i=0;i<6;i++){
   const scenes=work.scenes.map((v,j)=>({...v,levels:(i+j)%3+1,accent:S.accents[i],roof:S.roofs[(j+2*i)%3]}))
   check(S.souvenir({...work,scenes}).parts,true)
  }
 }
})
test('首访建街、双人接力、撞灯冲突、旧客户端与重启回读',async t=>{
 const data=fs.mkdtempSync(path.join(tmpdir(),'street-fair-'))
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
 const a={...abc,token},b={...person('小夏'),token}
 await request('join',b)
 const {day,pattern}=home.fair
 const design=(index,theme=0)=>({day,index,theme,bits:F.motifs[pattern[index]].bits})
 const hang=(who,i,color)=>request('fair',{...who,design:design(i,color)})
 const state=await hang(a,0)
 assert.deepEqual(await hang(a,0),state)
 await assert.rejects(hang(b,0,2),{code:'LANTERN_CHANGED'})
 const poll=await request('sync',{...b,fair:''});assert.equal(poll.fair.items[0].name,abc.player.name)
 assert.equal((await request('sync',{...b,fair:day+'-1'})).fair,undefined)
 assert.equal((await request('sync',b)).fair,undefined)
 await Promise.all([hang(a,2,4),hang(b,1,5)])
 assert.equal((await request('sync',{...a,fair:''})).fair.items.length,3)
 const {plan,lots,region}=S.build(example)
 const at={x:region.x,z:region.z}
 const first=await request('join',{...a,at,lots,story:plan})
 const second=await request('join',{...b,at,lots:S.build({...example,style:'樱花'}).lots,story:{...plan,name:'冲突'}})
 assert.deepEqual(second.story,plan);assert.deepEqual(first.lots,second.lots)
 assert.equal(second.fair.items.length,0)
 await assert.rejects(request('join',{...a,at:{x:4,z:4},lots,story:{}}),{code:'BAD_STORY'})
 await assert.rejects(request('writer',{...a,session:'a'.repeat(48),action:'ready'}),{code:'SESSION'})
 assert.equal(typeof(await request('writer',{...a,action:'ready'})).ready,'boolean')
 await stop();await setup()
 const reopen=await request('join',{...b,at})
 assert.deepEqual(reopen.story,plan)
 assert.deepEqual(first.lots,reopen.lots)
 assert.equal((await request('join',a)).fair.items.length,3)
})
