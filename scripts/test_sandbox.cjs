#!/usr/bin/env node
'use strict'
// Starts only disposable loopback servers. No real street, desk or user data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {once}=require('node:events'),{spawn,spawnSync}=require('node:child_process'),{randomBytes}=require('node:crypto')
const {start}=require('./sandbox.cjs')
const secret=()=>randomBytes(24).toString('hex')
const readHeaders={'X-Sandbox-Read':'guide'}
async function request(url,options={},code=200){
 const res=await fetch(url,{redirect:'manual',...options})
 const body=await res.json()
 assert.equal(res.status,code,new URL(url).pathname+' '+(body.message||body.error||'HTTP response'))
 return body
}
function cross(url,headers){
 return new Promise((resolve,reject)=>{
   http.get(url,{headers:{'sec-fetch-site':'cross-site',...headers}},res=>{
     res.resume();res.on('end',()=>resolve(res.statusCode))
   }).on('error',reject)
 })
}
const post=(url,payload,code,headers)=>request(url,{method:'POST',body:JSON.stringify(payload),headers:{
 'Content-Type':'application/json',Origin:new URL(url).origin,...headers}},code)
const read=(app,path,code)=>request(app.url+'api/'+path,{headers:readHeaders},code)
const stage=app=>read(app,'stage')
async function test(app,other){
 const links=await read(app,'doors')
 assert.deepEqual(links,app.links)
 assert.deepEqual(links.kit,{name:'星灯路牌',parts:5,bags:5,original:2389})
 const urls=[app.url,other.url,...[app,other].flatMap(a=>[a.links.buyer,a.links.merchant])].map(s=>new URL(s))
 assert.ok(urls.every(u=>u.hostname==='127.0.0.1'&&u.port&&!['8787','8790'].includes(u.port)))
 assert.equal(new Set(urls.map(u=>u.port)).size,6)
 assert.notEqual(app.data,other.data)
 assert.ok(path.basename(app.data).startsWith('brick-pair-'))
 const buyer=new URL(links.buyer),merchant=new URL(links.merchant),desk=merchant.origin
 const token=new URLSearchParams(buyer.hash.slice(1)).get('street')
 assert.equal(buyer.search,'?play=market')
 assert.equal(new URL(links.receipts).search,'?play=receipts')
 assert.equal(new URL(links.receipts).origin,buyer.origin)
 assert.equal(new URL(links.receipts).hash,buyer.hash)
 assert.equal(merchant.search,'?latest=1')
 const html=await (await fetch(app.url)).text()
 assert.ok(html.includes('打开最新一单')&&!html.includes(token))
 for(const asset of ['page.js','page.css'])assert.equal((await fetch(app.url+asset)).status,200)
 await request(app.url+'api/doors',{},403)
 await request(app.url+'api/stage',{headers:{...readHeaders,Origin:desk}},403)
 await post(app.url+'api/doors',{},405,readHeaders)
 await request(app.url+'sandbox-items.csv',{},404)
 assert.equal(await cross(app.url,{'sec-fetch-dest':'document','sec-fetch-mode':'navigate'}),200)
 assert.equal(await cross(app.url,{'sec-fetch-dest':'iframe','sec-fetch-mode':'navigate'}),403)
 assert.equal(await cross(app.url+'api/doors',readHeaders),403)
 assert.equal(await cross(app.url,{...readHeaders,Host:'example.invalid'}),403)
 assert.equal(await cross(desk+'/api/queue',{}),403)
 const initial=await request(desk+'/api/queue')
 assert.ok(initial.paired&&!initial.sandbox)
 assert.deepEqual(initial.rows,[])
 assert.deepEqual(await stage(app),{stage:'EMPTY',count:0})
 const stockFile=path.join(app.data,'sandbox-items.csv'),stock=fs.readFileSync(stockFile)
 const auth={session:secret(),token},buyerName='练习小屋'
 const api=(op,body,code)=>post(buyer.origin+'/api/street/'+op,body,code)
 const launch=await api('join',{...auth,player:{name:buyerName}})
 assert.deepEqual(launch.lots.slice(0,2).map(l=>[l.name,l.parts.length]),[['星灯路牌',5],['晴空长椅',8]])
 const send=(action,payload,code)=>api('market',{...auth,action,payload},code)
 const capture=async({key,version,revision})=>(await send('capture',{key,version,revision})).ticket
 const ticket=await capture(launch.lots[0])
 const single={mode:'full',lines:[{ticket,quantity:1}]}
 const price=await send('quote',single)
 assert.equal(price.total_cents,links.kit.original)
 assert.deepEqual(await stage(app),{stage:'EMPTY',count:0})
 const payload={...single,quote_id:price.quote_id,requestId:secret()}
 const order=await send('submit',payload),id=order.order_id
 assert.deepEqual(await send('submit',payload),order)
 const cap={receipt:order.receipt,order_id:id}
 const receipt=()=>api('receipt',cap)
 await post(new URL(other.links.buyer).origin+'/api/street/receipt',cap,404)
 const status=async expected=>{
   const s=await stage(app)
   assert.equal(s.stage,expected)
   assert.equal(s.count,1)
   assert.equal(s.last,id.slice(-4))
   for(const value of [token,id,cap.receipt,auth.session,ticket,buyerName,initial.nonce])assert.ok(!JSON.stringify(s).includes(value))
   return s
 }
 assert.equal((await status('AWAITING_PRICE')).picked,0)
 assert.equal((await receipt()).status,'PENDING_REVIEW')
 const work=(data,code,headers)=>post(desk+'/api/work',data,code,{'X-Desk-Token':initial.nonce,...headers})
 const view=()=>work({op:'view',id})
 await work({op:'view',id},403,{Origin:buyer.origin})
 let v=await view()
 const act=(op,fields={},code)=>work({op,id,index:v.index,stamp:v.stamp,version:v.version,...fields},code)
 const proof={confirm:true,code:id.slice(-4)}
 await act('scan',{code:v.bag.rows[0].element_id},409)
 await act('review',{...proof,status:'REVIEWED'},409)
 await act('export',{format:'sheet'},409)
 await act('trialReply',{},403)
 const publish=async short=>{
   const {rows,history}=await act('quoteView')
   assert.equal(rows[0].need,2)
   assert.equal(rows[0].element,'300323')
   const draft={minutes:60,after:history.at(-1)?.id||null,reason:short?'蓝砖缺一件':'蓝砖已备齐，单价上调',
     prices:rows.map((r,i)=>[r.element,i?50:60,r.need-(short&&!i?1:0)])}
   const {preview}=await act('quotePreview',{draft})
   assert.equal(preview.short_count,short?1:0)
   v=await act('quotePublish',{draft,check:preview.check,...proof})
   const s=await status('QUOTED')
   assert.equal(s.picked,0);assert.equal(s.short,preview.short_count)
   assert.equal(s.quote,preview.total_cents)
   return (await receipt()).offers.at(-1)
 }
 const first=await publish(true)
 const reply={...cap,offer_id:first.id,action:'accept',reason:''}
 await send('reply',reply,409)
 await send('reply',{...reply,action:'return',reason:'请补足蓝色砖'})
 assert.equal((await status('QUOTE_RETURNED')).round,1)
 v=await view()
 const next=await publish(false)
 assert.equal(next.total_cents,2411)
 await act('scan',{code:v.bag.rows[0].element_id},409)
 const accepted=await send('reply',{...reply,offer_id:next.id})
 assert.equal(accepted.offers.length,2)
 assert.equal((await status('QUOTE_ACCEPTED')).round,2)
 v=await view()
 assert.equal(v.meta.total_cents,next.total_cents)
 assert.equal((await act('simulation')).total,5)
 assert.equal((await status('QUOTE_ACCEPTED')).picked,0)
 for(let i=0;i<5;i++){
   v=await act('scan',{code:v.bag.rows[0].element_id})
   v=await act('seal')
   assert.equal((await status('QUOTE_ACCEPTED')).closed,i+1)
 }
 v=await act('review',{...proof,status:'REVIEWED'})
 assert.equal((await status('REVIEWED')).picked,5)
 assert.equal((await receipt()).status,'REVIEWED')
 assert.deepEqual(fs.readFileSync(stockFile),stock)
 const both={mode:'full',lines:[...single.lines,{ticket:await capture(launch.lots[1]),quantity:1}]}
 const q2=await send('quote',both)
 const order2=await send('submit',{...both,quote_id:q2.quote_id,requestId:secret()})
 assert.equal(order2.part_count,13)
 const newest=await stage(app)
 assert.equal(newest.count,2);assert.equal(newest.stage,'AWAITING_PRICE')
 assert.equal(newest.last,order2.order_id.slice(-4))
 assert.equal((await request(desk+'/api/queue')).rows[0].id,order2.order_id)
 assert.deepEqual(await stage(other),{stage:'EMPTY',count:0})
}
async function cli(){
 const file=path.join(__dirname,'sandbox.cjs')
 for(const arg of ['--data','--lan','--port']){
   const check=spawnSync(process.execPath,[file,arg,'--no-open'],{encoding:'utf8',timeout:5000})
   assert.equal(check.status,1);assert.match(check.stdout,/用法/)
 }
 // Kill only our own child and verify the normal shutdown message.
 if(process.platform==='win32')return
 const child=spawn(process.execPath,[file,'--no-open'])
 let output=''
 child.stdout.setEncoding('utf8')
 const finished=once(child,'exit'),timer=setTimeout(()=>child.kill('SIGKILL'),14000)
 try{
   child.stdout.on('data',s=>{output+=s;if(output.includes('Control + C')&&!child.killed)child.kill('SIGTERM')})
   assert.deepEqual(await finished,[0,null])
   assert.equal((output.match(/http:\/\/127\.0\.0\.1:\d+\//g)||[]).length,1)
   assert.ok(output.includes('已清理')&&!output.includes('#street='))
 }finally{clearTimeout(timer)}
}
async function main(){
 const app=await start()
 try{
   const other=await start()
   try{
     await test(app,other)
     await Promise.all([app.close(),app.close()])
     assert.equal(fs.existsSync(app.data),false)
     assert.deepEqual(await stage(other),{stage:'EMPTY',count:0})
   }finally{await other.close()}
   assert.equal(fs.existsSync(other.data),false)
 }finally{await app.close()}
 await cli()
 console.log('双端沙盘通过。并行独立服务、无自动申请、回执隔离、退回与再报价、五袋复核、最新合单、跨站限制及正常退出清理均已验证。')
}
main().catch(e=>{console.error(e.message.slice(0,180),e.stack?.split('\n').filter(l=>l.includes('    at ')).slice(0,4));process.exitCode=1})
