'use strict'
// Default: Node only. --browser additionally checks the shipped file:// page
// in clean, offline contexts, with an already-installed Playwright/Chromium.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {pathToFileURL}=require('node:url'),{performance}=require('node:perf_hooks')
const F=require('../web/street-factory-core.js'),M=require('../web/street-market-core.js')
global.window=global
for(const f of ['library','model','street-builds'])require('../web/'+f+'.js')
const root=path.resolve(__dirname,'..')
const point=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)
const create=work=>F.plan(B,M,work)
const base=B.generate(0,0)[0]
function audit(work){
 const before=JSON.stringify(work),p=create(work),doc=B.pack(0,0,work.parts)
 assert.equal(JSON.stringify(work),before)
 assert.equal(p.revision,doc.revision)
 assert.equal(p.bags.length,doc.steps.length)
 assert.equal(p.jobs.length,work.parts.length)
 assert.equal(p.types.length,doc.bom.length)
 assert.equal(p.types.reduce((s,r)=>s+r.qty,0),work.parts.length)
 assert.equal(p.bags.reduce((s,b)=>s+b.qty,0),work.parts.length)
 assert.deepEqual(p.jobs.map(j=>j.n).sort((x,y)=>x-y),work.parts.map((_,i)=>i))
 const lines=[M.packLine(B,{name:'教学',parts:doc.parts})]
 const allocation=M.allocation({...M.plan(lines,'full'),pack:{lines}})
 const actual=new Map(allocation.items.map(a=>[a.element_id,a]))
 const hits=new Map(p.types.map(a=>[a,[]]))
 let end=0
 for(const [i,bag] of p.bags.entries()){
   const expected=doc.steps[i]
   assert.equal(bag.id,'01-01-'+String(i+1).padStart(3,'0'))
   assert.equal(bag.step,i+1);assert.equal(bag.qty,expected.length)
   assert.ok(bag.qty>0&&bag.qty<=12)
   assert.equal(bag.bins.length,12)
   assert.equal(bag.bins.filter(Boolean).length,new Set(bag.bins.filter(Boolean)).size)
   const rows=p.jobs.slice(bag.first,bag.first+bag.qty)
   assert.deepEqual(rows.map(j=>j.n).sort((a,b)=>a-b),expected.slice().sort((a,b)=>a-b))
   for(const row of bag.rows){
     const x=actual.get(row.part.code).bags.find(r=>r.bag===bag.id)
     assert.equal(row.qty,x.supply)
     assert.deepEqual(p.jobs.slice(row.first,row.first+row.qty).map(j=>j.n),x.part_indices)
   }
   for(const j of rows){
     assert.equal(j.start,end)
     end=j.end
     const ref=work.parts[j.n],t=B.types[ref.id]
     assert.equal(j.bag,i);assert.equal(j.part.id,ref.id);assert.equal(j.part.color,ref.color)
     assert.equal(j.part.code,String(B.ids(ref.id,ref.color)[0]))
     assert.equal(bag.bins[j.cell],j.part);assert.ok(j.cell>=0&&j.cell<12)
     assert.equal(j.part.shape.pin===0,t.family==='Tile')
     assert.ok(j.part.shape.width<2.06&&j.part.shape.depth<2.06)
     assert.ok(j.part.shape.height+j.part.shape.pin+F.cruise<5.2)
     hits.get(j.part).push(j.index)
     const start=F.frame(p,j.start),lift=F.frame(p,j.start+.49*F.trip)
     assert.equal(start.done,j.index);assert.equal(start.job,j);assert.equal(start.sealed,i)
     assert.equal(lift.held,true);point(lift.x,lift.src.x);point(lift.z,lift.src.z)
     point(lift.piece.y,F.cruise);assert.ok(lift.piece.y>F.rim)
     const send=F.frame(p,j.start+.73*F.trip)
     point(send.piece.x,F.mouth.x);point(send.piece.z,F.mouth.z)
     assert.ok(send.held)
     const fall=F.frame(p,j.start+.83*F.trip)
     assert.ok(!fall.held&&fall.piece&&fall.piece.y<send.piece.y)
     assert.equal(F.frame(p,j.start+F.trip*F.land-1e-6).done,j.index)
     const landed=F.frame(p,j.start+F.trip*F.land+1e-6)
     assert.equal(landed.done,j.index+1);assert.equal(landed.piece,undefined)
     const next=F.frame(p,j.end)
     assert.equal(next.sealed,i+Number(j.last));assert.equal(next.done,j.index+1)
     assert.equal(next.finished,j.index===p.jobs.length-1)
   }
   assert.equal(end,bag.end)
 }
 assert.equal(p.seconds,end)
 for(const part of p.types){
   assert.equal(part.qty,hits.get(part).length)
   assert.deepEqual(part.uses,hits.get(part))
 }
 return p
}
function session(p){
 const g=new F.Game(p)
 assert.equal(g.running,false)
 for(let i=0;i<p.jobs.length;i++){
   g.one();g.tick(1e6)
   assert.equal(g.running,false)
   assert.equal(g.state.done,i+1);assert.equal(g.t,p.jobs[i].end)
 }
 assert.equal(g.state.finished,true)
 assert.equal(g.canAsk,false);g.ask();assert.equal(g.missing,null)
 g.play();assert.equal(g.t,0)
 g.tick(.3);g.pause();g.tick(1e6);assert.equal(g.t,.3)
 g.reset()
 for(const b of p.bags){
   g.skip()
   assert.equal(g.state.done,b.first+b.qty);assert.equal(g.state.sealed,b.step)
   assert.ok(!g.running)
 }
 assert.ok(g.state.finished)
 g.reset()
 g.ask()
 assert.ok(!g.running&&!!g.missing)
 const where=g.t,q=g.missing,answer=q.job.part.code
 assert.ok(q.options.length<=3&&q.options.includes(q.job.part))
 assert.equal(q.options.length,new Set(q.options).size)
 assert.ok(q.options.every(v=>p.types.includes(v)))
 for(const x of q.options)if(x!==q.job.part)assert.equal(g.answer(x.code),false)
 assert.equal(g.answer('wrong'),false)
 g.play();g.one();g.tick(99999);g.skip(true);g.skip();g.ask()
 assert.equal(g.t,where);assert.equal(g.state.done,0);assert.equal(g.missing,q)
 assert.ok(g.answer(answer));assert.equal(g.answer(answer),false)
 g.tick(1e6)
 assert.ok(!g.running)
 assert.equal(g.state.done,1);assert.equal(g.matched,1)
 g.reset();g.play();g.tick(F.trip*.55);assert.ok(g.state.held)
 g.ask();assert.equal(g.missing.job.index,1);assert.equal(g.state.done,1)
 g.answer(g.missing.job.part.code)
 g.tick(1e6);assert.equal(g.state.done,p.jobs.length);assert.ok(g.state.finished)
 g.reset()
 g.ask();g.answer(g.missing.job.part.code)
 g.ask();assert.equal(g.missing.job.index,1)
 g.reset();assert.equal(g.state.done,0);assert.equal(g.missing,null)
 g.play()
 let previous=0
 while(g.running){
   g.tick(3.193)
   const f=g.state
   assert.ok(f.done>=previous&&f.done<=p.jobs.length)
   assert.ok(f.sealed>=0&&f.sealed<=p.bags.length)
   previous=f.done
 }
 assert.ok(g.state.finished)
 assert.equal(g.state.sealed,p.bags.length)
}
function core(){
 const examples=[...Shops.list,require('../samples/松林小屋.json'),require('../samples/花园里的我.json')]
 for(const w of examples){
   const p=audit(w)
   assert.deepEqual(p,create(w))
   session(p)
 }
 const pilot=audit(examples[5])
 assert.deepEqual([pilot.jobs.length,pilot.types.length,pilot.bags.length],[123,40,28])
 for(let i=0;i<12;i++)audit({parts:B.generate(i-6,i).reverse()})
 const two={parts:[base,{id:'3004',color:4,x:0,y:1,z:0,r:1}]}
 const original=create(two)
 const forged={...two,bom:[],steps:[[42]],privateKey:'DO NOT COPY',stock:{count:1}}
 assert.deepEqual(create(forged),original)
 assert.doesNotMatch(JSON.stringify(create(forged)),/DO NOT COPY|privateKey|order_id|offer_id|real_stock|cents/)
 const oneType=audit({parts:[base,{...base,y:1}]})
 session(oneType)
 assert.equal(oneType.types.length,1)
 for(const w of [{},{parts:[base]},{parts:[base,base]},{parts:Array(2501).fill(base)},
   {parts:[base,{...base,color:9999,y:1}]},{parts:[base,{...base,x:1,y:1}]},
   {parts:[base,{...base,id:'999xx',y:1}]},{parts:[base,{...base,y:5}]}])assert.throws(()=>create(w))
 const bad={...M,allocation:q=>{
   const r=M.allocation(q);r.items[0].bags[0].part_indices[0]=42;return r
 }}
 assert.throws(()=>F.plan(B,bad,two),/错袋/)
 const keys=new Set()
 for(const id of Object.keys(B.types))for(const color of B.swatches){
   if(!B.ids(id,color).length)continue
   const doc={parts:[base,{id,color,x:0,y:1,z:0,r:0}]}
   const r=audit(doc)
   keys.add(r.jobs[1].part.code)
 }
 assert.ok(keys.size>=787)
 const large=[base],colors=B.swatches.filter(c=>B.ids('3024',c).length)
 for(let i=0;i<2499;i++)large.push({id:'3024',color:colors[i%colors.length],x:i%16,z:(i>>4)%16,y:1+(i>>8),r:0})
 const start=performance.now(),p=create({parts:large})
 const ms=(performance.now()-start).toFixed(1)
 assert.equal(p.jobs.length,2500)
 audit({parts:large});session(p)
 console.log('分拣车间通过：7 个样板、12 个逆序图纸、'+keys.size+' 个候选元素，2500 件 / '+p.bags.length+' 袋，生成 '+ms+' ms。')
}
core()
function launch(){
 let chromium
 try{chromium=require('playwright').chromium}catch{
   const local=path.join(root,'.cache/node_modules/playwright')
   if(fs.existsSync(local))chromium=require(local).chromium
 }
 if(!chromium)throw Error('浏览器测试需要已有的 Playwright，默认测试只需 Node。')
 const candidates=[process.env.CHROME_PATH,chromium.executablePath(),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium']
 const mac=path.join(os.homedir(),'Library','Caches','ms-playwright')
 if(fs.existsSync(mac))for(const d of fs.readdirSync(mac))if(d.startsWith('chromium_headless_shell-')){
   candidates.push(path.join(mac,d,'chrome-headless-shell-mac-arm64','chrome-headless-shell'))
 }
 return chromium.launch({executablePath:candidates.find(p=>p&&fs.existsSync(p)),args:['--enable-unsafe-swiftshader']})
}
async function browserChecks(browser){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'brick-factory-check-'))
 const context=await browser.newContext({viewport:{width:1280,height:860},serviceWorkers:'block'})
 const errors=[],url=pathToFileURL(path.join(root,'street.html')).href
 try{
   await context.route(/^https?:/,route=>{errors.push('意外联网请求');return route.abort()})
   const p=await context.newPage()
   p.setDefaultTimeout(18000)
   p.on('pageerror',e=>errors.push(e.message))
   const button=k=>p.locator('[data-factory="'+k+'"]')
   const mode=m=>p.waitForSelector('#fctLab[data-mode="'+m+'"]',{timeout:30000})
   const job=()=>p.locator('#fctMeter').getAttribute('aria-valuenow').then(Number)
   const box=()=>p.locator('#fctBox')
   const fit=async()=>assert.equal(await p.evaluate(()=>['#pop','#fctLab','.fctBench','#fctList','.fctWork'].find(q=>{
     const b=document.querySelector(q);return !b||b.scrollWidth>b.clientWidth+1
   })),undefined,'横向布局溢出')
   const storage=()=>p.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>/market|order|stock|works-v1|^street1:lot/.test(k)).sort().map(k=>[k,localStorage.getItem(k)])))
   const done=async()=>{
     await mode('done');assert.equal(await job(),Number(await p.getAttribute('#fctMeter','aria-valuemax')))
     assert.equal(await p.locator('.fctPacked').count(),await p.locator('.fctRow').count())
     await p.waitForSelector('button[data-factory=zoom]:enabled')
   }
   async function answer(){
     const target=await p.textContent('#fctNow b')
     const names=await p.locator('.fctOption b').allTextContents()
     const correct=names.findIndex(s=>s===target),wrong=names.findIndex(s=>s!==target)
     assert.ok(correct>=0&&wrong>=0)
     await button('answer:'+wrong).click();await mode('short')
     assert.match(await p.textContent('#fctTip'),/不同/)
     await button('hint').click()
     assert.ok(await button('answer:'+correct).evaluate(b=>b.classList.contains('fctHinted')))
     await button('answer:'+correct).click()
   }
   // Direct route. No service is running and the context starts empty.
   await p.goto(url+'?play=factory');await mode('ready');await fit()
   const before=await storage()
   assert.equal(await p.locator('#fctScene canvas').count(),1)
   assert.equal(await p.locator('#fctMode').textContent(),'拖动看全景')
   const sample=create(Shops.list[0])
   assert.equal(Number(await p.getAttribute('#fctMeter','aria-valuemax')),sample.jobs.length)
   assert.equal(await p.locator('.fctRow').count(),sample.bags.length)
   const canvas=p.locator('#fctScene canvas')
   const image=await canvas.screenshot()
   await canvas.press('ArrowLeft')
   assert.ok(!image.equals(await canvas.screenshot()))
   await button('angle').click()
   await button('bag:2').click()
   assert.match(await p.innerText('#fctDetail'),/01-01-003/)
   assert.equal(await p.locator('.fctSku').count(),sample.bags[2].rows.length)
   for(const row of sample.bags[2].rows)assert.ok((await p.innerText('#fctDetail')).includes(row.part.code))
   await button('follow').click();assert.equal(await p.locator('#fctDetail').count(),0)
   await p.selectOption('#fctSpeed','8')
   await button('one').click();await mode('paused')
   assert.equal(await job(),1)
   await button('next').click();assert.equal(await job(),13)
   await button('ask').click();await mode('short')
   assert.ok(await p.isDisabled('#fctWork'))
   await answer();await mode('paused');assert.equal(await job(),14)
   await button('restart').click();await mode('ready');assert.equal(await job(),0)
   await p.selectOption('#fctSpeed','64')
   await button('play').click();await mode('running')
   await p.waitForFunction(()=>Number(document.querySelector('#fctMeter').getAttribute('aria-valuenow'))>1)
   await button('play').click();await mode('paused')
   const held=await job();await p.waitForTimeout(250);assert.equal(await job(),held)
   await button('play').click();await done()
   await button('zoom').click();assert.ok(await box().isVisible())
   const [dl]=await Promise.all([p.waitForEvent('download'),button('save').click()])
   assert.equal(dl.suggestedFilename(),'模拟样盒-'+sample.revision+'.png')
   const file=path.join(dir,'封面.png')
   await dl.saveAs(file)
   const bytes=fs.readFileSync(file)
   assert.equal(bytes.subarray(1,4).toString(),'PNG');assert.equal(bytes.readUInt32BE(16),1024);assert.equal(bytes.readUInt32BE(20),648)
   assert.ok(bytes.length>36000)
   assert.equal(before,await storage())
   for(const [width,height] of [[1024,640],[880,790],[390,844],[320,690]]){
     await p.setViewportSize({width,height});await fit()
     await p.selectOption('#fctWork','1');await mode('ready')
     assert.equal(await job(),0)
     assert.ok(!await box().isVisible())
     assert.equal(Number(await p.getAttribute('#fctMeter','aria-valuemax')),Shops.list[1].parts.length)
     await button('ask').click();await mode('short');await fit()
     assert.ok(await p.locator('.fctOption svg').first().evaluate(svg=>svg.getBoundingClientRect().width>30))
     await button('help').click();await mode('paused');assert.equal(await job(),1)
     await button('all').click();await done();await button('zoom').click();await fit()
     await p.selectOption('#fctWork','0')
   }
   assert.equal(before,await storage())
   await p.keyboard.press('Escape')
   assert.equal(await p.locator('#fctLab').count(),0)
   // From a product, then to the assembly viewer, back, and from a saved kit.
   await p.setViewportSize({width:1280,height:860})
   await p.goto(url+'?play=guide')
   await p.click('[data-guide=back]')
   const product=p.locator('[data-do=pdFactory]')
   await product.waitFor()
   await p.evaluate(()=>{
     const make=window.streetFactoryScene
     window.sceneStats=[]
     window.streetFactoryScene=(...args)=>{
       const stage=make(...args)
       return {...stage,draw(...values){sceneStats.push(performance.now());stage.draw(...values)}}
     }
   })
   await product.click();await mode('ready')
   await button('play').click();await mode('running')
   await p.waitForTimeout(2200)
   await button('play').click();await mode('paused')
   const metric=await p.evaluate(()=>{
     const cv=document.querySelector('#fctScene canvas'),times=sceneStats.slice(2)
     return {frames:times.length,px:cv.width*cv.height,rate:(times.length-1)*1000/(times.at(-1)-times[0])}
   })
   assert.ok(metric.frames>3&&metric.px<=1060000)
   await p.waitForTimeout(200)
   assert.equal(await p.evaluate(()=>sceneStats.length-2),metric.frames)
   console.log('1280 × 860，画布 '+metric.px+' 像素，实际绘制约 '+metric.rate.toFixed(1)+' 帧/秒，暂停后停止重绘。')
   const count=await job()
   await button('guide').click()
   await p.click('[data-guide=back]')
   await mode('paused')
   assert.equal(await job(),count)
   await button('back').click();await product.waitFor()
   await p.click('[data-do=inspectSave]')
   await p.click('[data-do=shelfFactory]');await mode('ready')
   await button('back').click();await p.waitForSelector('[data-do=shelfFactory]')
   // Explicitly exercise the diagram fallback without losing the main scene.
   await p.evaluate(()=>{
     const get=HTMLCanvasElement.prototype.getContext
     HTMLCanvasElement.prototype.getContext=function(name,...args){
       if(this.parentElement?.id==='fctScene'&&name.includes('webgl'))return null
       return get.call(this,name,...args)
     }
   })
   await p.click('[data-do=shelfFactory]');await mode('ready')
   assert.equal(await p.textContent('#fctMode'),'平面示意')
   await button('all').click();await done();await button('zoom').click()
   assert.ok(await box().isVisible())
   await button('back').click()
   assert.deepEqual(errors,[])
   console.log('分拣车间浏览器通过：独立离线、商品与作品架、跟拼往返、补料、完整播放、手机布局、封面 PNG、平面回退。')
 }finally{
   await context.close()
   fs.rmSync(dir,{recursive:true,force:true})
 }
}
if(process.argv.includes('--browser'))(async()=>{
 const browser=await launch()
 try{await browserChecks(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
