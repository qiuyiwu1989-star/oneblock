'use strict'
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {once}=require('node:events')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {createDesk}=require('./fulfillment-core.cjs')
const {createFulfillment}=require('./fulfillment.cjs')
const {demo,check,extract,folder}=require('./fulfillment-recount-demo.cjs')
const Core=require('../web/fulfillment/recount-core.js')
function count(a,i,rows=a.bags[i].target){
 for(const [k,n] of rows)a.change(i,k,n)
 return a.commit(i)
}
function tests(){
 const {plan,files}=demo()
 const a=Core.create(plan)
 assert.throws(()=>a.detail(0),/交卷/)
 assert.throws(()=>a.settle(),/所有袋/)
 assert.throws(()=>a.csv(),/所有袋/)
 assert.throws(()=>a.change(0,'1234',1),/元素号/)
 for(const v of [0,'2',2.5,Infinity,-1,10000])assert.throws(()=>a.change(0,'4211210',v))
 a.change(0,'4211210',1);a.change(0,'4211210',-1)
 assert.deepEqual(a.state(0).draft,[])
 count(a,0,[])
 assert.equal(a.status(0),'有差异')
 assert.throws(()=>a.change(0,'4211210',1),/重新清点/)
 assert.throws(()=>a.commit(0),/重新清点/)
 a.reopen(0)
 assert.equal(a.status(0),'重数中')
 count(a,0)
 assert.deepEqual(a.detail(0),[{key:'4211210',need:2,first:0,got:2,diff:0}])
 a.restore(files['错袋首盘.json'])
 const before=a.snapshot()
 const malformed=[
   v=>v.counts.pop(),v=>v.batch='BAD',v=>v.dry_run=false,v=>v.counts[0][0]='01-01-001',v=>v.counts[1][1]=-1,
   v=>v.counts[0][2].push(['4211210',4]),v=>v.counts[0][3][0][1]=0,v=>v.counts[0][3][0][1]=1.3,
   v=>v.counts[0][3][0][1]=50000,v=>v.counts[0][3][0][0]='<i>',v=>v.counts[0][2][0][0]='123456',
   v=>v.counts[0][4]='',v=>v.user='x',v=>v.counts[0].push(1)
 ]
 for(const change of malformed){
   const raw=JSON.parse(before)
   change(raw)
   assert.throws(()=>a.restore(JSON.stringify(raw)))
   assert.equal(a.snapshot(),before)
 }
 assert.throws(()=>a.restore('[]'))
 assert.throws(()=>a.restore('not JSON'))
 assert.equal(a.summary().actual,plan.total)
 assert.equal(a.summary().bad,3)
 assert.equal(a.settle().tasks.length,4)
 assert(a.csv().includes('4211210'));assert(a.csv(true).includes('移出'))
 assert(a.csv(true).includes('袋 01-01-002'))
 for(const i of [0,1,6]){a.reopen(i);count(a,i)}
 assert.equal(a.summary().ok,8)
 assert.deepEqual(a.settle().tasks,[])
 assert(a.csv().includes('"2","1","2","0","2","相符"'))
 assert(!a.csv(true).includes('挪回'))
 const resume=Core.create(plan)
 resume.restore(a.snapshot())
 assert.equal(resume.csv(),a.csv())
 resume.reopen(7);resume.change(7,'?',3)
 a.restore(resume.snapshot());a.commit(7)
 assert.equal(a.settle().identify,3)
 assert.equal(a.settle().take,1)
 assert.equal(a.settle().remove,0)
 assert(a.csv(true).includes('待辨认'))
 console.log('独立登记、空袋、首盘保留、同总量混袋、重数、未识别件、JSON 原子恢复和 CSV 通过。')
}
function generate(){
 const {plan}=demo()
 let seed=789
 const rng=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%n)
 for(let t=0;t<100;t++){
   const a=Core.create(plan),rows=a.bags.map(b=>new Map())
   for(const b of a.bags){
     for(const [k,n] of b.target){
       for(let j=0;j<n;j++)if(rng(5))rows[rng(rows.length)].set(k,1+rng(6))
     }
   }
   if(t%2===1)rows[0].set('9999999',4)
   const init=rows.map(m=>new Map(m))
   for(const [i,m] of rows.entries())count(a,i,m)
   const settled=a.settle()
   let delta=plan.total
   for(const m of init)for(const n of m.values())delta-=n
   assert.equal(settled.take-settled.remove,delta)
   for(const {from,to,key,n} of settled.tasks){
     if(from!==null){
       const m=rows[from]
       assert(m.get(key)>=n)
       m.set(key,m.get(key)-n)
       if(!m.get(key))m.delete(key)
     }
     if(to!==null){
       const m=rows[to]
       m.set(key,(m.get(key)||0)+n)
     }
   }
   assert.deepEqual(rows,a.bags.map(b=>new Map(b.target)))
   for(const [k,b] of a.bags.entries()){
     const s=new Map(b.target)
     for(const [key,n] of init[k])s.set(key,(s.get(key)||0)-n)
     const diff=new Map(a.detail(k).map(r=>[r.key,-r.diff||0]))
     assert.deepEqual(diff,s)
   }
 }
 console.log('100 组交叉混袋，逐件模拟调整后每一袋均与供货目标一致。')
}
const call=(d,v,op,args={})=>d.act({id:v.meta.id,index:v.index,stamp:v.stamp,version:v.version,op,...args})
function serviceChecks(){
 const d=createDesk()
 try{
   const list=d.queue()
   assert.equal(list.length,3)
   for(const row of list){
     const v=d.act({op:'view',id:row.id})
     const originals=['json','csv','sheet','labels'].map(format=>[format,call(d,v,'export',{format}).text])
     const out=call(d,v,'export',{format:'recount'})
     for(const [format,text] of originals){
       assert.ok(text.length>100)
       assert.ok(call(d,v,'export',{format}).text===text,'独立复核改变了原配货单 '+format)
     }
     assert(!out.text.includes(row.id));assert(!out.text.includes(row.buyer));assert(!out.text.includes(row.name));assert(!out.text.includes(v.stamp))
     assert(!/receipt|roomId|order_id|quote_id|buyer|unit_cents|localStorage|fetch\(|https?:\/\//.test(out.text))
     const plan=extract(out.text),a=Core.create(plan)
     assert.equal(plan.batch,out.batch)
     assert.equal(plan.total,row.supply)
     assert.equal(plan.self,row.self)
     assert.equal(a.bags.length,row.bag_count)
     assert.deepEqual(d.act({op:'view',id:row.id}),v)
     for(const [i,b] of a.bags.entries()){
       const x=d.act({op:'view',id:row.id,index:i})
       assert.equal(b.id,x.bag.id)
       assert.deepEqual(new Map(b.target),new Map(x.bag.rows.map(r=>[r.element_id,r.need])))
       count(a,i)
     }
     assert.equal(a.summary().ok,row.bag_count)
     assert.equal(a.summary().actual,row.supply)
     assert.equal(a.settle().tasks.length,0)
     assert.ok(a.csv().includes('相符'))
     const first=call(d,v,'scan',{code:v.bag.rows[0].element_id})
     assert.throws(()=>call(d,v,'export',{format:'recount'}),/刷新/)
     assert.ok(call(d,first,'export',{format:'recount'}).text===out.text)
     for(const format of ['json','csv','sheet','labels'])assert(call(d,first,'export',{format}).text.length>100)
     if(!row.basket){
       const declined=call(d,first,'review',{status:'DECLINED',reason:'隔离测试',code:row.id.slice(-4),confirm:true})
       assert.throws(()=>call(d,declined,'export',{format:'recount'}),/未受理/)
     }else if(row.supply===12){
       const {rows}=call(d,first,'quoteView')
       const draft={minutes:15,after:null,reason:'隔离测试',prices:rows.map(r=>[r.element,r.cents+10,r.need])}
       const {preview}=call(d,first,'quotePreview',{draft})
       const next=call(d,first,'quotePublish',{draft,check:preview.check,code:row.id.slice(-4),confirm:true})
       assert.throws(()=>call(d,next,'export',{format:'recount'}),/同意/)
       const offer=call(d,next,'quoteView').history.at(-1)
       const accepted=call(d,next,'trialReply',{reply:{offer_id:offer.id,action:'accept',reason:''}})
       const newer=call(d,accepted,'export',{format:'recount'})
       assert.notEqual(newer.batch,out.batch)
       assert.throws(()=>Core.create(extract(newer.text)).restore(a.snapshot()),/批次不符/)
     }
   }
   console.log('沙箱三单逐袋核对通过。原四种导出可用。过期进度、拒单、报价未同意与跨版本记录均拦截。')
 }finally{d.dispose()}
}
async function browserTest(dir){
 const server=createFulfillment({})
 server.server.listen(0,server.host)
 await once(server.server,'listening')
 let browser
 try{
   browser=await require('./postride-paper.cjs').launch()
   const context=await browser.newContext({viewport:{width:1440,height:980},acceptDownloads:true})
   context.setDefaultTimeout(7000)
   const p=await context.newPage(),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await context.route(/^https?:/,r=>{
     if(r.request().url().startsWith(server.origin()+'/'))return r.continue()
     errors.push('外部请求');return r.abort()
   })
   await p.goto(server.origin()+'/')
   const dl=async(q,name)=>{
     const [f]=await Promise.all([p.waitForEvent('download'),p.locator(q).click()])
     const filename=path.join(dir,name)
     await f.saveAs(filename)
     return filename
   }
   const out=await dl('[data-act="out:recount"]','batch.html')
   const plan=extract(fs.readFileSync(out,'utf8'))
   assert.equal(plan.total,12)
   await p.goto(pathToFileURL(out).href)
   assert(await p.locator('.status').isVisible())
   const widths=[320,360,390,744,768,1024,1440]
   async function layout(){
     for(const width of widths){
       await p.setViewportSize({width,height:840})
       const found=await p.evaluate(()=>{
         const issue=[]
         for(const el of document.querySelectorAll('#app,.card,.tile,.count,.task,.status,.row,.summary,.section,.check-grid,nav,button')){
           if(el.scrollWidth>el.clientWidth+1)issue.push(el.className||el.tagName)
         }
         return issue
       })
       assert.deepEqual(found,[],width+'px 溢出 '+found.join(','))
     }
   }
   const btn=key=>p.locator('[data-action="'+key+'"]').first().click()
   const scan=async(k,n)=>{
     await p.fill('#element',k)
     await p.fill('#amount',String(n))
     await p.locator('#amount').press('Enter')
   }
   await layout()
   await p.setViewportSize({width:375,height:812})
   await btn('focus')
   await scan('4211210',2)
   await btn('commit')
   await btn('confirm')
   assert.match(await p.locator('main').innerText(),/相符/)
   await layout()
   await btn('next')
   await btn('one:300424')
   await btn('one:?')
   const snap=await dl('[data-action="snapshot"]','save.json')
   const counts=JSON.parse(fs.readFileSync(snap,'utf8')).counts
   assert.equal(counts[0][1],1);assert.equal(counts[1][4].length,2)
   await p.reload()
   await p.setInputFiles('#file',snap)
   await btn('confirm')
   assert.equal(await p.locator('.count').count(),2)
   const wrong=path.join(folder,'错袋首盘.json')
   await p.setInputFiles('#file',wrong)
   await p.getByText('批次不符。',{exact:false}).waitFor({state:'visible'})
   assert.equal(await p.locator('.count').count(),2)
   await p.goto(pathToFileURL(path.join(folder,'分袋复核台·教学.html')).href)
   await p.setInputFiles('#file',wrong)
   await btn('confirm')
   await btn('result')
   await layout()
   assert.equal(await p.locator('.task').count(),4)
   const csv=await dl('[data-action="csv"]','actual.csv')
   const tasks=await dl('[data-action="tasks"]','fix.csv')
   const example=Core.create(demo().plan)
   example.restore(fs.readFileSync(wrong,'utf8'))
   assert.equal(fs.readFileSync(csv,'utf8'),example.csv())
   assert.equal(fs.readFileSync(tasks,'utf8'),example.csv(true))
   await p.evaluate(()=>{window.print=()=>window.called=true})
   await btn('print')
   assert(await p.evaluate(()=>window.called))
   await p.emulateMedia({media:'print'})
   const pdf=await p.pdf({printBackground:true,preferCSSPageSize:true})
   assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,2)
   assert.equal(await p.locator('#paper section').count(),2)
   await p.emulateMedia({media:'screen'})
   for(const i of [0,1,6]){
     await btn('bag')
     await p.fill('#bagId',plan.bags[i].id)
     await p.locator('#bagId').press('Enter')
     await btn('again')
     await btn('confirm')
     assert.equal(await p.locator('.count').count(),0)
     for(const [k,n] of plan.bags[i].target)await scan(k,n)
     await btn('commit');await btn('confirm')
   }
   await btn('result')
   assert.equal(await p.locator('.task').count(),0)
   assert.match(await p.locator('section.card').innerText(),/全部袋/)
   assert.equal(await p.locator('#paper section').count(),0)
   const corrected=await dl('[data-action="snapshot"]','finish.json')
   example.restore(fs.readFileSync(corrected,'utf8'))
   assert.equal(example.summary().ok,8)
   const queue=await (await fetch(server.origin()+'/api/queue')).json()
   assert(queue.rows.every(r=>!r.picked&&!r.closed))
   assert.deepEqual(errors,[])
   console.log('浏览器 320–1440px 通过。配货台下载、独立读写、跨批次拒绝、调整清单、两页 A4、3 袋重数，原单不变。')
 }finally{
   await browser?.close()
   const pending=once(server.server,'close')
   server.server.close();server.server.closeAllConnections?.();await pending
 }
}
async function main(){
 check();tests();generate();serviceChecks()
 if(process.argv.includes('--browser')){
   const dir=fs.mkdtempSync(path.join(os.tmpdir(),'desk-recount-test-'))
   try{await browserTest(dir)}
   finally{fs.rmSync(dir,{recursive:true,force:true})}
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
