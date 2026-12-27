#!/usr/bin/env node
'use strict'
// Exercise both processes against temporary fixtures. No user data or services.
const assert=require('node:assert/strict')
const {once}=require('node:events'),{randomBytes}=require('node:crypto')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http')
const {createService,merchant}=require('./street-server.cjs')
const {createDesk}=require('./fulfillment-core.cjs')
const {createFulfillment}=require('./fulfillment.cjs')
const O=require('./fulfillment-offer.cjs')
const {build}=require('./market-manifest.cjs')
const {compare,compareFile}=require('./fulfillment-audit.cjs')
const M=require('../web/street-market-core.js')
const secret=()=>randomBytes(24).toString('hex')
const call=(d,v,op,args={})=>d.act({id:v.meta.id,stamp:v.stamp,index:v.index,version:v.version,op,...args})
const proof=(v,draft,check)=>({draft,check,code:v.meta.id.slice(-4),confirm:true})
function prepare(d,v,short=false){
 const {rows,history}=call(d,v,'quoteView')
 const draft={minutes:15,after:history.at(-1)?.id||null,reason:short?'一项待补货':'复核可用数',
   prices:rows.map((r,i)=>[r.element,r.cents+(i?0:23),!i&&short?r.need-1:r.need])}
 const {preview}=call(d,v,'quotePreview',{draft})
 assert.equal(preview.short_count,short?1:0)
 const out=proof(v,draft,preview.check)
 return {out,preview,issue:()=>call(d,v,'quotePublish',out)}
}
function sandbox(){
 let t=Date.now()
 const d=createDesk({clock:()=>t})
 try{
   const list=d.queue(),id=list.find(r=>r.basket).id
   const single=d.act({id:list.find(r=>!r.basket).id,op:'view'})
   assert.throws(()=>call(d,single,'quoteView'),/单品/)
   let v=d.act({op:'view',id})
   const a=prepare(d,v)
   v=a.issue()
   t+=15*60000
   v=d.act({op:'view',id})
   assert.equal(v.meta.stage,'QUOTE_EXPIRED')
   assert.equal(v.meta.canPick,false)
   const data=call(d,v,'quoteView')
   const reply={offer_id:data.history[0].id,action:'accept',reason:''}
   assert.throws(()=>call(d,v,'trialReply',{reply}),/过期/)
   const b=prepare(d,v)
   v=b.issue()
   assert.equal(v.meta.round,2)
   assert.throws(()=>call(d,v,'trialReply',{reply}),/替代/)
   const newer=call(d,v,'quoteView').history.at(-1)
   assert.equal(newer.prior,reply.offer_id)
   v=call(d,v,'trialReply',{reply:{...reply,offer_id:newer.id}})
   assert.equal(v.meta.stage,'QUOTE_ACCEPTED')
   assert.equal(v.meta.canPick,true)
   assert.equal(a.issue().meta.round,2)
 }finally{d.dispose()}
}
async function listen(s){
 s.server.listen(0,s.host);await once(s.server,'listening')
 return 'http://'+s.host+':'+s.server.address().port
}
async function main(){
 sandbox()
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-trial-offer-'))
 const street=createService({data}),ui=createFulfillment({data})
 try{
   const url=await listen(street),deskURL=await listen(ui)
   const get=(page,mode='navigate',dest='document')=>new Promise((resolve,reject)=>{
     http.get(deskURL+page,{headers:{'sec-fetch-mode':mode,'sec-fetch-dest':dest,'sec-fetch-site':'cross-site'}},res=>{
       let s='';res.setEncoding('utf8');res.on('data',chunk=>{s+=chunk});res.on('end',()=>resolve({status:res.statusCode,body:s}))
     }).on('error',reject)
   })
   assert.equal((await get('/?source=street')).status,200)
   assert.equal((await get('/','navigate','iframe')).status,403)
   assert.equal((await get('/','cors','empty')).status,403)
   assert.equal((await get('/api/queue')).status,403)
   assert.equal((await get('/quote.js')).status,403)
   async function post(method,body,status=200){
     const r=await fetch(url+'/api/street/'+method,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
     const result=await r.json()
     assert.equal(r.status,status,method+' '+(result.message||'unexpected status'))
     return result
   }
   const auth={session:secret()},initial=await post('create',{...auth,player:{name:'蓝莓'}})
   auth.token=initial.token
   const send=(action,payload,status)=>post('market',{...auth,action,payload},status)
   const source=initial.lots[0],{key,version,revision}=source
   const snap=await send('capture',{key,version,revision})
   const owned=Object.fromEntries(snap.doc.bom.slice(0,-3).map(r=>[r.element_id,r.qty]))
   const items={lines:[{ticket:snap.ticket,quantity:1}],mode:'refill',owned}
   const price=await send('quote',items)
   const sendData={...items,quote_id:price.quote_id,requestId:secret()}
   const order=await send('submit',sendData),id=order.order_id
   const cap={order_id:id,receipt:order.receipt},read=()=>post('receipt',cap)
   const d=createDesk({data}),view=()=>d.act({op:'view',id})
   const raw=path.join(data,'orders',id+'.json')
   const first=view(),code=first.bag.rows[0].element_id
   let v=call(d,first,'scan',{code})
   assert.equal(v.meta.picked,1)
   const checked=call(d,v,'quoteView')
   assert.equal(checked.rows.length,3)
   assert.ok(checked.rows.every(r=>!owned[r.element]))
   assert.equal(checked.sandbox,false)
   assert.ok(!JSON.stringify(checked).includes(order.receipt))
   assert.ok(!(await get('/')).body.includes(order.name))
   const a=prepare(d,v,true)
   const testDraft=patch=>assert.throws(()=>call(d,v,'quotePreview',{draft:{...a.out.draft,...patch}}))
   testDraft({reason:'<bad>'});testDraft({minutes:0});testDraft({total_cents:1})
   const original=a.out.draft.prices
   testDraft({prices:original.slice(1)});testDraft({prices:[...original].reverse()})
   for(const item of [[original[0][0],-1,2],[original[0][0],10,0.5],[Object.keys(owned)[0],4,2]]){
     testDraft({prices:[item,...original.slice(1)]})
   }
   assert.throws(()=>call(d,v,'quotePublish',{...a.out,confirm:false}))
   assert.throws(()=>call(d,v,'quotePublish',{...a.out,draft:{...a.out.draft,reason:'重新修改'}}),/预览/)
   O.locked(raw,()=>assert.throws(()=>a.issue(),/更新/))
   O.locked(raw,()=>assert.throws(()=>merchant(data,'review',id,'REVIEWED'),/更新/))
   const other=prepare(d,v)
   v=a.issue()
   assert.deepEqual(a.issue(),v)
   assert.throws(()=>other.issue())
   assert.throws(()=>call(d,v,'scan',{code}),/暂不能拣件/)
   assert.throws(()=>call(d,v,'export',{format:'sheet'}),/同意报价/)
   assert.throws(()=>call(d,v,'trialReply'),/只有隔离/)
   assert.throws(()=>merchant(data,'review',id,'REVIEWED'))
   assert.throws(()=>merchant(data,'pick',id))
   assert.throws(()=>build(data,id,'--json'),/同意报价/)
   const published=await read(),offer=published.offers[0]
   const beforeReply=call(d,v,'quoteAudit')
   assert.equal(compare(data,beforeReply).complete,true)
   assert.equal(JSON.stringify(beforeReply).includes(order.receipt),false)
   assert.equal(JSON.stringify(beforeReply).includes(snap.ticket),false)
   assert.equal(published.status,'QUOTED')
   assert.equal(published.total_cents,order.total_cents)
   assert.deepEqual(published.pack,order.pack)
   assert.deepEqual(published.items,order.items)
   assert.equal(offer.total_cents,a.preview.total_cents)
   assert.equal(offer.short_count,1)
   const answer={...cap,offer_id:offer.id,action:'accept',reason:''}
   await send('reply',{...answer,receipt:secret()},404)
   await send('reply',{...answer,prices:original},400)
   await send('reply',{...answer,offer_id:secret()},400)
   await send('reply',answer,409)
   await send('reply',{...answer,action:'return'},400)
   const correction={...answer,action:'return',reason:'请补齐再报价'}
   const result=await send('reply',correction)
   assert.equal(result.status,'QUOTE_RETURNED')
   assert.equal(compare(data,beforeReply).complete,false)
   assert.deepEqual(result,await send('reply',correction))
   assert.ok(!result.replay&&!result.fingerprint)
   await send('reply',answer,409)
   v=view()
   assert.equal(v.meta.canQuote,true);assert.equal(v.meta.canPick,false)
   const b=prepare(d,v)
   v=b.issue()
   assert.equal(v.meta.round,2)
   assert.deepEqual((await send('reply',correction)),await read())
   const revised=await read(),newOffer=revised.offers[1]
   assert.equal(newOffer.prior,revised.offers[0].reply.seal)
   const accept={...answer,offer_id:newOffer.id}
   await send('reply',{...accept,reason:'附加条件'},400)
   const accepted=await send('reply',accept)
   assert.equal(accepted.status,'QUOTE_ACCEPTED')
   assert.deepEqual(accepted,await send('reply',accept))
   assert.deepEqual(accepted,await send('submit',sendData))
   assert.equal(accepted.total_cents,order.total_cents)
   const effective={...accepted,...M.reprice(accepted,newOffer.prices)}
   assert.equal(effective.fees.bags,accepted.fees.bags)
   assert.equal(effective.self_count,order.self_count)
   assert.equal(effective.total_cents,newOffer.total_cents)
   assert.ok(effective.total_cents>order.total_cents)
   assert.equal(merchant(data,'list')[0].total_cents,newOffer.total_cents)
   assert.equal(merchant(data,'pick',id),[...M.pickCSV(accepted.pack.lines,effective)].join(''))
   assert.equal(merchant(data,'show',id).active_cents,newOffer.total_cents)
   assert.equal(JSON.parse(build(data,id,'--json')).offer_id,newOffer.id)
   assert.ok(build(data,id,'--labels').includes(newOffer.id.slice(0,12)))
   assert.throws(()=>call(d,v,'scan',{code}),/进度已发生变化/)
   v=view()
   assert.equal(v.meta.canPick,true);assert.equal(v.meta.picked,1)
   assert.equal(v.meta.inventory,'manual')
   assert.equal(v.meta.total_cents,newOffer.total_cents)
   assert.equal(compare(data,beforeReply).complete,false)
   const freshAudit=call(d,v,'quoteAudit'),file=path.join(data,'test-report.json')
   fs.writeFileSync(file,JSON.stringify(freshAudit,null,2))
   assert.equal(compareFile(data,file).complete,true)
   for(const patch of [a=>a.offers[0].prices[0][1]++,a=>a.offers[0].reply.reason='修改原因',a=>a.designs[0].revision='123',a=>a.fees.bags++,a=>a.rows.pop(),a=>a.offers.pop()&&a.offers[0].minutes++]){
     const invalid=JSON.parse(JSON.stringify(freshAudit));patch(invalid)
     assert.throws(()=>compare(data,invalid),/不一致/)
   }
   const audit=call(d,v,'export',{format:'json'}).text
   assert.ok(!audit.includes(cap.receipt))
   assert.deepEqual(JSON.parse(audit).offers,accepted.offers)
   assert.deepEqual(createDesk({data}).act({op:'view',id}),v)
   // Modify only throw-away fixture contents. Both reader and writer must
   // stop on a detached quote, changed decision, or edited design revision.
   const bytes=fs.readFileSync(raw)
   for(const change of [o=>o.offers[0].prices[0][2]++,o=>o.offers[1].reason='其他说明',o=>o.offers[0].reply.reason='其他意见',o=>o.pack.lines[0].version++]){
     const row=JSON.parse(bytes);change(row);fs.writeFileSync(raw,JSON.stringify(row))
     assert.throws(()=>view())
     await post('receipt',cap,409)
     await send('submit',sendData,409)
     await send('reply',accept,409)
   }
   fs.writeFileSync(raw,bytes)
   let attempts=0
   while(v.meta.closed<v.meta.bag_count&&attempts++<5000){
     const r=v.bag.rows.find(r=>r.picked<r.need)
     v=r?call(d,v,'scan',{code:r.element_id}):call(d,v,'seal')
   }
   assert.equal(v.meta.closed,v.meta.bag_count)
   v=call(d,v,'review',{code:id.slice(-4),confirm:true,status:'REVIEWED'})
   assert.equal(v.meta.total_cents,effective.total_cents)
   const final=await read()
   assert.equal(final.status,'REVIEWED')
   assert.deepEqual(final.offers,accepted.offers)
   assert.deepEqual(final,await send('reply',accept))
   assert.equal(d.queue()[0].canQuote,false)
   console.log('通过人工核价往返。两端同单、凭证、归属、缺料与过期、重复和冲突、退回重报、原价与同意价、进度恢复、变更检测及顶层链接均已验证。')
 }finally{
   for(const s of [street,ui]){s.server.closeAllConnections?.();s.server.close()}
   fs.rmSync(data,{force:true,recursive:true})
 }
}
main().catch(e=>{console.error(e.message.slice(0,280),e.stack?.split('\n').filter(x=>x.includes('    at ')).slice(0,3));process.exitCode=1})
