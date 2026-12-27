#!/usr/bin/env node
'use strict'
// All orders, sessions and desks here use disposable test data, including the
// compatibility check against the existing street service.
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{once}=require('node:events')
const {randomBytes}=require('node:crypto')
const {createService,merchant}=require('./street-server.cjs')
const {createFulfillment}=require('./fulfillment.cjs')
const {sampleStock}=require('./market-stock.cjs')
const motion=require('../web/fulfillment/motion.js')
const token=()=>randomBytes(24).toString('hex')
const post=async(origin,url,data,status=200,headers={})=>{
 const req=await fetch(origin+url,{method:'POST',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(data)})
 const result=await req.json()
 assert.equal(req.status,status,JSON.stringify(result).slice(0,150))
 return result
}
async function launch(service){
 service.server.listen(0,service.host)
 await once(service.server,'listening')
 return service.origin?service.origin():service.urls()[0]
}
async function stop(service){
 if(!service?.server.listening)return
 const closed=once(service.server,'close')
 service.server.close();service.server.closeAllConnections?.()
 await closed
}
async function openDesk(data){
 const service=createFulfillment(data?{data}:{}),url=await launch(service)
 const queue=async()=>await (await fetch(url+'/api/queue')).json()
 const {sandbox,nonce,rows}=await queue()
 assert.equal(sandbox,!data)
 const work=(payload,status=200)=>post(url,'/api/work',payload,status,{'x-desk-token':nonce})
 const select=(id,index)=>work({op:'view',id,index})
 const act=(v,op,params={},status=200)=>work({op,id:v.meta.id,index:v.index,stamp:v.stamp,version:v.version,...params},status)
 return {service,url,queue,work,rows,select,act}
}
async function fill(d,v){
 const max=v.meta.bag_count
 for(let n=0;n<max&&v.meta.closed<max;n++){
   for(const row of v.bag.rows)for(let i=row.picked;i<row.need;i++)v=await d.act(v,'scan',{code:row.element_id})
   v=await d.act(v,'seal')
 }
 assert.equal(v.meta.picked,v.meta.supply)
 assert.equal(v.meta.closed,v.meta.bag_count)
 return v
}
async function simulation(d,v){
 const order=await d.act(v,'simulation')
 assert.equal(order.simulation,true)
 assert.equal(order.total,v.meta.supply)
 assert.equal(order.self,v.meta.self)
 assert.equal(order.bags.length,v.meta.bag_count)
 assert.ok(!JSON.stringify(order).includes('receipt'))
 const plan=motion.plan(order)
 const report=JSON.parse((await d.act(v,'export',{format:'json'})).text)
 const expected=report.allocation.items.flatMap(row=>row.bags.flatMap(bag=>bag.part_indices.map(i=>[bag.bag,row.element_id,i].join('/'))))
 const got=plan.jobs.map(j=>[order.bags[j.bag].id,j.code,j.index].join('/'))
 assert.deepEqual(got.slice().sort(),expected.slice().sort())
 assert.equal(new Set(got).size,got.length)
 const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,'机械手运动应连续')
 for(let i=0;i<plan.jobs.length;i++){
   const j=plan.jobs[i]
   assert.equal(plan.bags[j.bag].slots[j.slot],j.code)
   assert.ok(j.shape.height+j.shape.stud+motion.floor<motion.top)
   let time=j.start
   for(let k=0;k<j.durations.length;k++){
     const dt=j.durations[k],f=motion.frame(plan,time+dt/2)
     assert.equal(f.phase,k)
     assert.equal(f.number,i)
     assert.equal(f.done,i+Number(k>=6))
     assert.ok(f.piece.y>=motion.floor-1e-8)
     if(f.held){assert.equal(f.closed,1);near(f.x,f.piece.x);near(f.z,f.piece.z)}
     if(k===4)near(f.y,motion.top)
     if(k===2||k===6)near(f.piece.y,motion.floor)
     time+=dt
     const a=motion.frame(plan,time-1e-7),b=motion.frame(plan,time+1e-7)
     for(const key of ['x','y','z','closed'])near(a[key],b[key])
     near(a.tool.width,b.tool.width)
   }
 }
 assert.equal(motion.frame(plan,0).done,0)
 assert.equal(motion.frame(plan,plan.seconds).done,order.total)
 assert.deepEqual(await d.select(v.meta.id,v.index),v)
}
async function sandbox(){
 const d=await openDesk()
 try{
   assert.equal(d.rows.length,3)
   assert.ok(d.rows.every(r=>!r.error))
   assert.equal((await fetch(d.url+'/')).status,200)
   assert.equal((await fetch(d.url+'/app.js')).status,200)
   assert.equal((await fetch(d.url+'/three.min.js')).status,200)
   assert.equal((await fetch(d.url+'/commands')).status,404)
   assert.equal((await fetch(d.url+'/api/queue',{headers:{origin:'http://localhost:9999'}})).status,403)
   await post(d.url,'/api/work',{op:'view',id:d.rows[0].id},403)
   await d.work({op:'view',id:'bad'},400)
   let v=await d.select(d.rows[0].id)
   await simulation(d,v)
   await simulation(d,await d.select(d.rows[2].id))
   assert.equal(v.meta.self,1)
   assert.equal(v.bag.step,2)
   assert.equal(v.bag.rows[0].element_id,'4211210')
   assert.equal(v.bag.rows[0].need,2)
   const review={code:v.meta.id.slice(-4),confirm:true,status:'REVIEWED'}
   await d.act(v,'review',review,400)
   await d.act(v,'seal',{},400)
   await d.act(v,'remove',{code:'4211210'},400)
   await d.act(v,'scan',{code:'4211210a'},400)
   const wrong=await d.act(v,'scan',{code:'300424'})
   assert.equal(wrong.meta.picked,0)
   assert.equal(wrong.issue.other,'01-01-003')
   await d.act(wrong,'scan',{code:'4211210'},400)
   await d.act(v,'scan',{code:'4211210'},409)
   v=await d.act(wrong,'resolve')
   v=await d.act(v,'scan',{code:'4211210'})
   v=await d.act(v,'remove',{code:'4211210'})
   assert.equal(v.meta.picked,0)
   for(let i=0;i<3;i++)v=await d.act(v,'scan',{code:'4211210'})
   assert.equal(v.meta.picked,2)
   assert.equal(v.meta.discrepancies,2)
   assert.ok(v.issue)
   await d.act(v,'seal',{},400)
   v=await d.act(v,'resolve');v=await d.act(v,'seal')
   assert.equal(v.index,1)
   v=await d.select(v.meta.id,0)
   assert.equal(v.bag.sealed,true)
   await d.act(v,'scan',{code:'4211210'},400)
   v=await d.act(v,'reopen')
   assert.equal(v.meta.closed,0)
   v=await fill(d,v)
   await d.act(v,'review',{...review,code:'WRONG'},400)
   await d.act(v,'review',{...review,confirm:false},400)
   v=await d.act(v,'review',review)
   assert.equal(v.meta.status,'REVIEWED')
   await simulation(d,v)
   await d.act(v,'review',review,409)
   await d.act(v,'reopen',{},409)
   const csv=await d.act(v,'export',{format:'csv'})
   assert.match(csv.text,/4211210,2,2,0,1/)
   const labels=await d.act(v,'export',{format:'labels'})
   assert.equal((labels.text.match(/<section>/g)||[]).length,8)
   const json=JSON.parse((await d.act(v,'export',{format:'json'})).text)
   assert.ok(json.dry_run&&json.allocation.dry_run)
   assert.equal(json.allocation.bag_count,v.meta.closed)
   assert.ok(!JSON.stringify(json).includes('receipt'))
   const single=d.rows.find(r=>!r.basket)
   const old=await d.select(single.id)
   await simulation(d,old)
   assert.equal(old.meta.supply,5)
   assert.equal(old.bag.rows[0].bin,null)
   const reject={status:'DECLINED',confirm:true,code:single.id.slice(-4)}
   await d.act(old,'review',reject,400)
   assert.equal((await d.act(old,'review',{...reject,reason:'实物缺件'})).meta.status,'DECLINED')
 }finally{await stop(d.service)}
}
async function integration(){
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'fulfillment-test-'))
 let street,d
 try{
   const stockFile=path.join(data,'stock.csv')
   fs.writeFileSync(stockFile,sampleStock())
   street=createService({data,stockFile})
   const home=await launch(street)
   const auth={session:token()}
   const send=(op,data)=>post(home,'/api/street/'+op,{...auth,...data})
   const init=await send('create',{player:{name:'配货回归'}})
   auth.token=init.token
   const parts=init.lots[0].parts.slice(0,4)
   const lot=await send('save',{lot:{key:'0',version:1,name:'局部试拼',parts}})
   const single={key:'0',version:lot.version,quantity:2}
   const q=await send('quote',single)
   const one=await send('order',{...single,quote_id:q.quote_id,requestId:token()})
   const market=(action,payload)=>send('market',{action,payload})
   const snap=await market('capture',{key:'0',version:lot.version,revision:lot.revision})
   const other=await market('capture',{design:{name:'另一件',parts}})
   const own=String(snap.doc.bom[0].element_id)
   const intent={lines:[{ticket:snap.ticket,quantity:1},{ticket:other.ticket,quantity:1}],mode:'refill',owned:{[own]:1}}
   const quote=await market('quote',intent)
   const two=await market('submit',{...intent,quote_id:quote.quote_id,requestId:token()})
   d=await openDesk(data)
   assert.equal(d.rows.length,2)
   assert.ok(d.rows.every(r=>!r.error))
   const v=await d.select(two.order_id)
   assert.equal(v.meta.supply,7)
   assert.equal(v.meta.total_cents,two.total_cents)
   assert.ok(v.bag.rows[0].bin)
   assert.ok(!JSON.stringify(v).includes(two.receipt))
   const picked=await d.act(v,'scan',{code:v.bag.rows[0].element_id})
   await simulation(d,picked)
   await stop(d.service)
   d=await openDesk(data)
   const restored=await d.select(two.order_id)
   assert.equal(restored.meta.picked,1)
   assert.equal(restored.version,picked.version)
   const complete=await fill(d,restored)
   const reviewed=await d.act(complete,'review',{status:'REVIEWED',code:two.order_id.slice(-4),confirm:true})
   assert.equal(reviewed.meta.status,'REVIEWED')
   const receipt=await send('receipt',{order_id:two.order_id,receipt:two.receipt})
   assert.equal(receipt.status,'REVIEWED')
   assert.deepEqual(receipt.pack,two.pack)
   const old=await d.select(one.order_id)
   assert.equal(old.meta.total_cents,q.total_cents)
   assert.equal(old.meta.supply,8)
   assert.equal(old.meta.inventory,'legacy')
   const filled=await fill(d,old)
   await d.act(filled,'review',{status:'REVIEWED',code:one.order_id.slice(-4),confirm:true})
   assert.equal(merchant(data,'show',one.order_id).status,'REVIEWED')
   const filename=path.join(data,'orders',one.order_id+'.json')
   const changed=JSON.parse(fs.readFileSync(filename))
   changed.total_cents=0
   fs.writeFileSync(filename,JSON.stringify(changed))
   assert.match((await d.queue()).rows.find(r=>r.id===one.order_id).error,/报价/)
   assert.ok(!(await d.queue()).rows.find(r=>r.id===two.order_id).error)
   await d.work({op:'view',id:one.order_id},400)
 }finally{await stop(d?.service);await stop(street);fs.rmSync(data,{recursive:true,force:true})}
}
;(async()=>{
 await sandbox();await integration()
 console.log('通过配货台测试。临时沙箱、同源访问、原单对账、错袋与超量拦截、恢复进度、逐袋复核、版本冲突、私密字段隔离、单品与合单回执已验证。')
})().catch(e=>{console.error(e);process.exitCode=1})
