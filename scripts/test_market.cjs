#!/usr/bin/env node
'use strict'
// Loopback only, using generated store directories. Does not access the user's orders.
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {once}=require('node:events'),{randomBytes}=require('node:crypto')
const {createService,merchant,library,prepareStock}=require('./street-server.cjs')
const {price}=require('../web/street-api.js'),M=require('../web/street-market-core.js')
const {build}=require('./market-manifest.cjs'),{sampleStock}=require('./market-stock.cjs')
const {B,Shops}=library(),secret=()=>randomBytes(24).toString('hex')
const sample=Shops.list.map(p=>M.packLine(B,p))
const sum=(rows,f)=>rows.reduce((n,p)=>n+f(p),0)
function conservation(q){
 const entries=[...M.picking(q.pack.lines,q)],allocated=Object.create(null)
 assert.equal(q.quantity,sum(q.lines,l=>l.quantity))
 assert.equal(q.part_count,q.supply_count+q.self_count)
 assert.equal(sum(entries,r=>r.need),q.part_count)
 assert.equal(sum(entries,r=>r.supply),q.supply_count)
 assert.equal(sum(entries,r=>r.self),q.self_count)
 assert.equal(sum(entries,r=>r.short||0),q.short_count)
 assert.equal(new Set(entries.filter(r=>r.supply).map(r=>[r.line,r.copy,r.step].join('/'))).size,q.fees.bags)
 assert.equal(new Set(entries.filter(r=>r.supply).map(r=>[r.line,r.copy].join('/'))).size,q.fees.wraps)
 assert.equal(q.fees.prints,q.mode==='full'?q.quantity:0)
 const dispatch=M.allocation(q)
 assert.equal(dispatch.dry_run,true)
 assert.equal(sum(dispatch.items,r=>r.supply),q.supply_count)
 assert.equal(new Set(dispatch.items.flatMap(r=>r.bags.map(b=>b.bag))).size,q.fees.bags)
 assert.ok(dispatch.items.every(r=>r.supply>0&&r.bags.every(b=>b.supply===b.part_indices.length)))
 for(const r of entries){
   assert.equal(r.need,r.self+r.supply)
   assert.equal(r.need,r.part_indices.length)
   const {doc}=q.pack.lines[r.line-1]
   for(const index of r.part_indices){
     assert.ok(doc.steps[r.step-1].includes(index))
     const p=doc.parts[index]
     assert.equal(r.element_id,B.ids(p.id,p.color)[0])
   }
   if(q.inventory==='demo')assert.equal(r.allocated,null)
   else{
     assert.equal(r.allocated+r.short,r.supply)
     allocated[r.element_id]=(allocated[r.element_id]||0)+r.allocated
   }
 }
 for(const item of q.items){
   assert.equal(item.self+item.supply,item.need)
   assert.equal(sum(entries,r=>r.element_id===item.element_id?r.supply:0),item.supply)
   if(q.inventory==='csv')assert.ok(allocated[item.element_id]<=item.available)
 }
 if(q.total_cents!=null){
   assert.equal(q.fees.parts_cents,sum(q.items,p=>p.subtotal_cents))
   assert.equal(q.total_cents,sum(Object.keys(q.fees).filter(k=>k.endsWith('_cents')&&k!=='total_cents'),k=>q.fees[k]))
 }
}
function testCore(){
 for(const l of sample){
   const q=M.plan([l])
   assert.equal(q.total_cents,price(l.doc).total_cents)
   assert.equal(q.part_count,l.doc.parts.length)
   assert.equal(q.fees.bags,l.doc.steps.length)
   conservation({...q,pack:{lines:[l]}})
 }
 const all=M.plan(sample),owned=Object.fromEntries(all.items.map(r=>[r.element_id,r.need+99]))
 const complete=M.plan(sample,'refill',owned,new Map())
 assert.equal(complete.supply_count,0)
 assert.equal(complete.total_cents,0)
 assert.equal(complete.ready,false)
 assert.equal(complete.full_total_cents,null)
 assert.equal(complete.full_short,complete.part_count)
 assert.equal(complete.fees.bags,0)
 assert.equal(M.plan(sample,'full',owned).self_count,0)
 assert.equal(Object.values(M.parseOwned('\uFEFFelement_id,qty,need\r\n"300401",30,20\n300501,0,15'))[0],30)
 assert.throws(()=>M.parseOwned('element_id,qty\n3004,1\n3004,2'))
 assert.throws(()=>M.parseOwned('element_id,qty\n3004,-1'))
 assert.throws(()=>M.parseOwned('element_id,qty\nhello,20'))
 assert.throws(()=>M.normalizeOwned({1234:1.1}))
 assert.throws(()=>M.plan([]))
 assert.throws(()=>M.plan(Array(13).fill(sample[0])))
 assert.throws(()=>M.plan(sample.map(l=>({...l,quantity:99}))))
 assert.throws(()=>M.plan([{...sample[1],quantity:0}]))
 assert.throws(()=>M.plan(sample,'wrong'))
 for(let i=1;i<=8;i++){
   const lines=[sample[i%5],{...sample[(i+1)%5],quantity:2},sample[(i+2)%5]]
   const input=Object.fromEntries(all.items.map((r,j)=>[r.element_id,(i+j)%11]))
   const stock=new Map(all.items.filter((r,j)=>j%7).map((r,j)=>[r.element_id,{available:(j*i)%34,cents:10+j,bin:'A-'+j}]))
   const q=M.plan(lines,'refill',input,stock)
   conservation({...q,pack:{lines}})
   assert.ok(q.items.every(r=>r.self<=input[r.element_id]))
 }
}
async function main(){
 testCore()
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'market-test-'))
 let service,url
 async function stop(){
   if(!service)return
   service.server.closeAllConnections();service.server.close()
   await once(service.server,'close');service=null
 }
 async function start(stockFile){
   await stop()
   service=createService({data,stockFile})
   service.server.listen(0,service.host)
   await once(service.server,'listening')
   url=service.urls()[0]
 }
 async function post(op,body,status=200,code){
   const resp=await fetch(url+'/api/street/'+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
   const result=await resp.json()
   assert.equal(resp.status,status,op+' '+JSON.stringify(result).slice(0,175))
   if(code)assert.equal(result.code,code)
   return result
 }
 const market=(auth,action,payload,status,code)=>post('market',{...auth,action,payload},status,code)
 const capture=(auth,{key,version,revision},...args)=>market(auth,'capture',{key,version,revision},...args)
 const player={name:'拼搭员'}
 try{
   await start()
   assert.equal((await fetch(url+'/web/street-market.css')).status,200)
   assert.equal((await fetch(url+'/scripts/street-market.cjs')).status,404)
   const auth={session:secret()},init=await post('create',{...auth,player})
   auth.token=init.token
   const first=await capture(auth,init.lots[0])
   assert.deepEqual(first,await capture(auth,init.lots[0]))
   assert.equal(first.doc.revision,init.lots[0].revision)
   await capture({...auth,session:secret()},init.lots[0],403,'SESSION')
   await capture(auth,init.lots[5],422,'INVALID_PLAN')
   await capture(auth,{...init.lots[0],revision:'wrong'},409,'CONFLICT')
   const changed=await post('save',{...auth,lot:{...init.lots[0],...Shops.list[1]}})
   assert.notEqual(changed.revision,first.doc.revision)
   await capture(auth,init.lots[0],409,'CONFLICT')
   const custom={design:{name:'自己的设计',parts:Shops.list[2].parts}}
   const art=await market(auth,'capture',custom)
   assert.equal(art.key,null)
   assert.equal(art.doc.revision,B.revision(custom.design.parts))
   await market(auth,'capture',{design:{...custom.design,name:'<x>'}},400,'INVALID')
   await market(auth,'capture',{design:{...custom.design,total_cents:1}},400,'INVALID')
   await market(auth,'capture',{design:{...custom.design,parts:custom.design.parts.slice(1)}},422,'INVALID_LAYOUT')
   const next={...auth,session:secret(),at:{x:17,z:-5}}
   const district=await post('join',{...next,player,lots:init.lots})
   assert.equal(init.worldId,district.worldId)
   const second=await capture(next,district.lots[0])
   assert.notEqual(first.ticket,second.ticket)
   const lines=[first,second,art].map(({ticket},i)=>({ticket,quantity:i===2?2:1}))
   const full={lines,mode:'full'}
   const q=await market(next,'quote',full)
   assert.equal(q.pack.lines[0].doc.name,first.doc.name)
   assert.equal(q.pack.lines[1].at.z,-5)
   assert.equal(q.quantity,4)
   assert.equal(q.fees.shipping_cents,800)
   assert.equal(q.fees.platform_cents,500)
   assert.equal(q.fees.print_cents,1200)
   conservation(q)
   const unrelated={session:secret()}
   unrelated.token=(await post('create',{...unrelated,player})).token
   await market(unrelated,'quote',full,409,'STALE')
   await market(next,'quote',{...full,unit_cents:1},400,'INVALID')
   await market(next,'quote',{...full,owned:{1234:1}},400,'INVALID')
   await market(next,'quote',{...full,mode:'refill',owned:{1234:1}},400,'INVALID')
   await market(next,'quote',{...full,lines:[lines[0],lines[0]]},400,'INVALID')
   await market(next,'quote',{...full,lines:[{...lines[0],quantity:100}]},400,'INVALID')
   await market(next,'quote',{...full,lines:[{...lines[0],unit_cents:1}]},400,'INVALID')
   await market(next,'quote',{...full,lines:[{...lines[0],ticket:'bad'}]},400,'INVALID')
   const owned=Object.fromEntries(first.doc.bom.map(r=>[r.element_id,r.qty]))
   const refill={lines,mode:'refill',owned}
   const r=await market(next,'quote',refill)
   assert.equal(r.self_count,first.doc.parts.length)
   assert.equal(r.lines[0].supply,0)
   assert.equal(r.lines[1].self,0)
   assert.ok(r.total_cents<q.total_cents)
   assert.equal(r.full_total_cents,q.total_cents)
   assert.equal(r.fees.wraps,3)
   assert.equal(r.fees.print_cents,0)
   conservation(r)
   const all={...refill,owned:Object.fromEntries(q.items.map(r=>[r.element_id,r.need]))}
   const zero=await market(next,'quote',all)
   await market(next,'submit',{...all,requestId:secret(),quote_id:zero.quote_id},409,'NO_SUPPLY')
   const payload={...refill,requestId:secret(),quote_id:r.quote_id}
   await market(next,'submit',{...payload,quote_id:q.quote_id},409,'REQUOTE')
   await market(next,'submit',{...payload,total_cents:0},400,'INVALID')
   const [a,b]=await Promise.all([market(next,'submit',payload),market(next,'submit',payload)])
   assert.deepEqual(a,b)
   assert.equal(merchant(data,'list').length,1)
   assert.equal(a.status,'PENDING_REVIEW')
   assert.deepEqual(a.pack,r.pack)
   assert.ok(!a.replay&&!a.fingerprint)
   await market(next,'submit',{...payload,...full,owned:{}},409,'REUSED_REQUEST')
   const receipt={order_id:a.order_id,receipt:a.receipt}
   assert.deepEqual(await post('receipt',receipt),a)
   await post('receipt',{...receipt,receipt:'bad'},404,'NOT_FOUND')
   const packed=merchant(data,'pack',a.order_id)
   assert.deepEqual(packed,a.pack)
   assert.equal(merchant(data,'pick',a.order_id),[...M.pickCSV(a.pack.lines,a)].join(''))
   assert.ok(!merchant(data,'show',a.order_id).receipt)
   merchant(data,'review',a.order_id,'REVIEWED')
   assert.equal((await post('receipt',receipt)).status,'REVIEWED')
   const stockFile=path.join(data,'inventory.csv')
   // A tiny stock pool shared by two copies. No price at all for one part, one
   // fewer piece than needed for a different part. No double use between kits.
   const two={lines:lines.slice(0,2),mode:'full'}
   const pairs=await market(auth,'quote',two)
   const [p0,p1]=pairs.items
   const csv=(delta=0)=>'bin,element_id,unit_price,available\n'+pairs.items.slice(1).map((r,i)=>['A-'+(i+1),r.element_id,(i+delta+10)/100,r.need-(i?0:1)].join(',')).join('\n')
   fs.writeFileSync(stockFile,csv())
   assert.equal(prepareStock(stockFile).get(p1.element_id).bin,'A-1')
   await start(stockFile)
   auth.session=secret()
   await post('join',{...auth,player})
   const same=await market(auth,'submit',payload)
   assert.equal(same.order_id,a.order_id)
   assert.equal(same.status,'REVIEWED')
   assert.equal(same.total_cents,r.total_cents)
   const missing=await market(auth,'quote',two)
   assert.equal(missing.total_cents,null)
   assert.equal(missing.short_count,p0.need+1)
   assert.equal(missing.missing.length,2)
   assert.equal(missing.ready,false)
   conservation(missing)
   await market(auth,'submit',{...two,quote_id:missing.quote_id,requestId:secret()},409,'SHORTAGE')
   const supply={...two,mode:'refill',owned:{[p0.element_id]:p0.need,[p1.element_id]:1}}
   const corrected=await market(auth,'quote',supply)
   assert.equal(corrected.full_total_cents,null)
   assert.ok(corrected.ready&&corrected.total_cents>0)
   assert.equal(corrected.short_count,0)
   conservation(corrected)
   const retry={...supply,requestId:secret(),quote_id:corrected.quote_id}
   fs.writeFileSync(stockFile,csv(20))
   await start(stockFile)
   await post('join',{...auth,player})
   const newQuote=(await market(auth,'submit',retry,409,'REQUOTE')).quote
   assert.notEqual(newQuote.total_cents,corrected.total_cents)
   const accepted=await market(auth,'submit',{...retry,quote_id:newQuote.quote_id})
   assert.equal(accepted.total_cents,newQuote.total_cents)
   const pick=merchant(data,'pick',accepted.order_id)
   assert.match(pick,/,A-1,/)
   const manifest=build(data,accepted.order_id,'--json')
   assert.deepEqual(JSON.parse(manifest),M.allocation(accepted))
   assert.ok(!manifest.includes(accepted.receipt))
   const labels=build(data,accepted.order_id,'--labels')
   assert.ok(labels.includes('供货袋签')&&!labels.includes(accepted.receipt))
   assert.equal((labels.match(/<section>/g)||[]).length,accepted.fees.bags)
   assert.ok(!build(data,accepted.order_id,'--sheet').includes('供货袋签'))
   fs.writeFileSync(stockFile,sampleStock())
   assert.ok(M.plan(sample,'full',{},prepareStock(stockFile)).ready)
   fs.writeFileSync(stockFile,sampleStock({low:true}))
   assert.ok(M.plan([sample[0]],'full',{},prepareStock(stockFile)).short_count>0)
   assert.equal(merchant(data,'list').length,2)
   assert.equal((await fetch(url+'/market-snapshots/'+first.ticket+'.json')).status,404)
   console.log('通过材料篮测试。五款街铺、跨区版本锁、自带图纸、两种报价、逐步配货、自备件分摊、库存缺口、服务端重算、幂等提交、私密回执和重启核价均已验证。')
 }finally{await stop();fs.rmSync(data,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})
