'use strict'
// These invented inputs exercise the notebook in temporary memory only.
// No reference material, catalogue or live records are edited by this test.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,'..'),html=path.join(root,'实物试拼记录台.html')
global.window=global
require('../web/library.js')
require('../web/model.js')
const clinic=require('../web/street-clinic-core.js').create(B)
const T=require('../web/street-trial-core.js'),C=T.create(B,LIB,clinic)
const pine=require('../samples/松林小屋.json'),garden=require('../samples/花园里的我.json')
const clone=o=>JSON.parse(JSON.stringify(o))
const raw=fields=>Object.fromEntries(T.fields.map(([k])=>[k,fields[k]??[]]))
function check(){
 const page=fs.readFileSync(html,'utf8')
 assert.match(page,/connect-src 'none'/)
 assert.doesNotMatch(page,/(?:script|link)\s+[^>]*?(?:href|src)="https?:/i)
 for(const [,ref] of page.matchAll(/(?:src|href)="(web\/[^"]+)"/g))assert.ok(fs.existsSync(path.join(root,ref)),ref)
 const blank=C.pine(),geometry=C.analyze(blank),s=C.status(blank)
 assert.deepEqual(blank,C.validate(pine))
 assert.deepEqual([blank.doc.revision,s.pieces,s.unknown,geometry.lines.length],['6f1172c5',123,40,28])
 assert.deepEqual([s.known,s.gap,s.full,s.measured,s.tests.size,s.unresolved.length],[0,0,0,0,0,0])
 assert.deepEqual([blank.checks,blank.samples,blank.receipts],[[],[],[]])
 assert.deepEqual(geometry.lines[17].ids,[101,102,103])
 assert.ok(geometry.lines[17].findings.length)
 assert.ok(geometry.lines.some(l=>l.ids.length===12))
 let diagrams=0
 function walk(dir){
   for(const f of fs.readdirSync(dir,{withFileTypes:true})){
     const file=path.join(dir,f.name)
     if(f.isDirectory())walk(file)
     if(!f.name.endsWith('.json'))continue
     const d=JSON.parse(fs.readFileSync(file,'utf8'))
     if(d.format!=='brick-world/v1')continue
     const entry=C.validate(d),g=C.analyze(entry)
     assert.equal(g.rows.length,d.parts.length)
     assert.deepEqual(g.lines.map(l=>l.ids),d.steps)
     for(const l of g.lines){
       for(const i of l.ids){
         assert.equal(g.rows[i].index,i);assert.equal(g.rows[i].step,l.step)
         assert.equal(g.rows[i].sku.id,d.parts[i].id)
         assert.equal(g.rows[i].sku.color,d.parts[i].color)
       }
       for(const risk of l.findings)assert.ok(risk.targets.some(i=>l.ids.includes(i)))
     }
     assert.deepEqual(C.validate(JSON.parse(C.encode(entry))),entry)
     assert.equal(C.status(entry).known,0)
     diagrams++
   }
 }
 walk(path.join(root,'samples'))
 assert.ok(diagrams>=13)
 const base=C.blank(B.pack(0,0,pine.parts.slice(0,1)))
 assert.equal(C.analyze(base).rows[0].address,'A1–P16')
 for(const tweak of [
   d=>d.format='brick-picking-simulation/v1',d=>d.revision='00000000',
   d=>d.parts[1].x=16,d=>d.parts[1].x=8,d=>d.parts[1].color=999,
   d=>d.parts[1].y=100,d=>d.parts[0].id='3004',
   d=>d.steps[1].reverse(),d=>d.steps.pop(),d=>delete d.steps,d=>d.bom[1].qty++,
   d=>d.bom[1].element_id='111000',d=>d.bom[0].design_id='unknown',
   d=>d.bom.pop(),d=>d.bom[1]=d.bom[0],d=>d.name=''
 ]){
   const copy=clone(pine);tweak(copy);assert.throws(()=>C.validate(copy))
 }
 const alt=clone(pine),p0=alt.bom[0],altId=B.ids(p0.id,p0.color)[1]
 assert.ok(altId)
 p0.element_id=altId;p0.design_id=LIB.e.designs[altId]||null
 assert.ok(C.analyze(C.validate(alt)).rows.some(r=>r.element===altId))
 const expected='300401',r={expected,qty:'12',actual:expected,lot:'临时批次',color:true,mold:true,note:''}
 const add=a=>C.update(blank,'receipts',{...r,...a})
 const got=a=>{const s=C.status(add(a));return [s.known,s.gap,s.review,s.full,s.unknown,s.conflicts]}
 assert.deepEqual(got({}),[12,5,0,0,39,0])
 assert.deepEqual(got({qty:32}),[17,0,0,1,39,0])
 assert.deepEqual(got({actual:altId}),[0,0,1,0,39,1])
 for(const patch of [{lot:''},{color:false},{mold:false},{actual:''}])assert.deepEqual(got(patch),[0,0,1,0,39,0])
 assert.deepEqual(got({qty:0,actual:'',mold:false,color:false,lot:''}),[0,17,0,0,39,0])
 for(const patch of [{expected:'0'},{qty:''},{qty:0},{qty:-1},{qty:1.1},{qty:'1e4'},{color:'on'},{actual:'0a'}])assert.throws(()=>add(patch))
 let book=add({})
 assert.throws(()=>C.update(book,'receipts',r))
 book=C.update(book,'receipts',{...r,qty:17},0)
 assert.equal(C.status(book).full,1)
 assert.deepEqual(C.update(book,'receipts',null,0),blank)
 const fixture={date:'2026-01-02',expected,actual:'',lot:'演练',instrument:'演练工具',sample:'=模拟样本',note:'多行\n"引号"',values:raw({length:'15.75, 15.78，15.83',body:'9.61'})}
 assert.equal(T.mean([]),null)
 assert.equal(T.precision(T.mean(T.readValues(fixture.values.length,'length'))),15.7867)
 const tile=book.doc.bom.find(p=>B.types[p.id].family==='Tile')
 assert.equal(C.ref(tile).stud,null)
 for(const patch of [{sample:''},{lot:''},{instrument:''},{date:'2026-02-29'},{values:raw({mass:'1'})},{expected:tile.element_id,values:raw({stud:'4.8'})}])
   assert.throws(()=>C.update(book,'samples',{...fixture,...patch}))
 for(const reading of ['15.70001','0',-1,'-1','1e-5',null,[null],[1,2,3,4,5,6,7,8,9,10,11],['251']])
   assert.throws(()=>T.readValues(reading,'length'))
 book=C.update(book,'samples',fixture)
 assert.throws(()=>C.update(book,'samples',fixture))
 assert.deepEqual(book.samples[0].values,raw({length:[15.75,15.78,15.83],body:[9.61]}))
 assert.equal(C.status(book).measured,1)
 const csv=C.measurements(book)
 assert.match(csv,/"'=模拟样本"/)
 assert.match(csv,/"15\.7867","","9\.61","","",""/)
 assert.equal(csv.trim().split(/\r\n/).length,2)
 const issue={date:fixture.date,step:18,index:101,result:'change',note:'演练问题',action:'演练改动'}
 for(const patch of [{note:''},{action:''},{step:0},{step:'18'},{step:102},{index:104},{result:'constructor'},{date:'2026-02-30'}])
   assert.throws(()=>C.update(book,'checks',{...issue,...patch}))
 book=C.update(book,'checks',issue)
 assert.equal(C.status(book).unresolved.length,1)
 book=C.update(book,'checks',{...issue,index:null,result:'again'})
 assert.equal(C.status(book).unresolved.length,0)
 assert.equal(C.status(book).tests.size,1)
 assert.equal(C.status(C.update(book,'checks',null,1)).unresolved.length,1)
 const archive=C.encode(book)
 assert.deepEqual(C.validate(JSON.parse(archive)),book)
 assert.equal(C.validate({...book,extra:1,doc:{...book.doc,metadata:1}}).doc.metadata,undefined)
 assert.throws(()=>C.revise(book,pine,18,'版本相同'))
 assert.throws(()=>C.revise(book,garden,18,''))
 assert.throws(()=>C.revise(book,garden,29,'步号越界'))
 const next=C.revise(book,garden,18,'空白改版演练')
 assert.deepEqual(next.parent,{revision:'6f1172c5',step:18,note:'空白改版演练'})
 assert.deepEqual({...next,parent:null},C.blank(garden))
 assert.deepEqual(book,JSON.parse(archive))
 assert.throws(()=>C.validate({...next,parent:{...next.parent,revision:next.doc.revision}}))
 assert.throws(()=>C.encode({...book,checks:Array(4900).fill({...issue,note:'測'.repeat(400),action:'試'.repeat(400)})}),/8 MB/)
 console.log('实物试拼记录台 · '+diagrams+' 张图纸、空白收料、实测、逐步定位、改版、导入和独立档案校验通过。')
}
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
 const errors=[],context=await browser.newContext({viewport:{width:1280,height:860},serviceWorkers:'block'})
 try{
   await context.route(/^https?:/,async route=>{errors.push('unexpected http');await route.abort()})
   const url=pathToFileURL(html).href
   const page=async()=>{
     const p=await context.newPage()
     p.setDefaultTimeout(5500)
     p.on('pageerror',e=>errors.push(e.message))
     p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))})
     p.on('dialog',d=>d.accept())
     await p.goto(url);await p.waitForSelector('#entry')
     return p
   }
   const p=await page(),act=k=>p.locator('[data-do="'+k+'"]').first()
   const field=k=>p.locator('#entry [name="'+k+'"]'),submit=()=>p.click('#entry button.primary')
   const content=async a=>p.locator(a).first().innerText()
   const archive=async()=>p.evaluate(()=>Object.entries(localStorage).filter(([key])=>key.startsWith('brick-trial:v1:')))
   const fromFile=async(k,data)=>{
     const [chooser]=await Promise.all([p.waitForEvent('filechooser'),act(k).click()])
     await chooser.setFiles({name:'文件.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
   }
   async function download(k){
     const [d]=await Promise.all([p.waitForEvent('download'),act(k).click()])
     const text=fs.readFileSync(await d.path(),'utf8')
     await d.delete()
     return text
   }
   const sheet=async()=>{
     const pdf=await p.pdf({printBackground:true,preferCSSPageSize:true})
     assert.equal((pdf.toString('binary').match(/\/Type\s*\/Page\b/g)||[]).length,1)
     assert.ok(pdf.length>10000)
   }
   assert.equal((await archive()).length,0)
   assert.match(await content('#intro'),/尚无实物记录/)
   assert.equal(await field('qty').inputValue(),'')
   assert.equal((await download('requirements')).trim().split(/\r\n/).length,41)
   await sheet()
   assert.equal(await p.locator('#paper .paperPiece').count(),1)
   await field('qty').fill('0')
   await act('tab:1').click();assert.match(await content('#message'),/未登记/)
   await submit()
   assert.match(await content('.headline'),/需补 17/)
   assert.match(await download('requirements'),/300401,3004,3004,3004,15,17,,0,0,17,需补 17/)
   await field('qty').fill('17');await field('actual').fill('300401');await field('lot').fill('演练')
   await field('color').check();await field('mold').check();await submit()
   assert.equal((await download('requirements')).trim().split(/\r\n/).length,40)
   assert.equal((await archive()).length,1)
   const localKey=(await archive())[0][0]
   await act('tab:1').click();await act('copy').click()
   assert.equal(await field('actual').inputValue(),'300401')
   await field('date').fill('2026-01-02');await field('sample').fill('演练样品')
   await field('instrument').fill('演练仪器');await field('length').fill('15.75, 15.78, 15.83')
   await field('body').fill('9.61');assert.match(await content('#mean-length'),/15\.7867/)
   await submit()
   assert.match(await content('#message'),/已登记/)
   await act('tab:2').click()
   await act('step:18').click();await act('locate:101').click()
   assert.equal(await field('focus').inputValue(),'101')
   await field('date').fill('2026-01-02');await field('result').selectOption('change')
   await field('note').fill('演练问题 <b>勿执行</b>');await field('action').fill('演练复测')
   await submit()
   assert.match(await content('.history'),/<b>勿执行<\/b>/)
   await act('element:101').click()
   const row=pine.parts[101],model=pine.bom.find(r=>r.id===row.id&&r.color===row.color)
   assert.match(await content('.partTitle'),new RegExp(model.element_id))
   await act('tab:3').click()
   assert.match(await content('.metrics'),/17\s*\/\s*123/)
   assert.match(await content('.metrics'),/1\s*\/\s*28/)
   assert.match(await download('csv'),/15\.7867/)
   const book=JSON.parse(await download('backup'))
   assert.deepEqual(C.validate(book),book)
   assert.equal(book.receipts.length,1);assert.equal(book.checks[0].index,101)
   assert.deepEqual(book.samples[0].values.length,[15.75,15.78,15.83])
   await p.selectOption('#printStep','2');await p.selectOption('#printSku','1')
   await sheet()
   assert.equal(await p.locator('#paper .paperPiece').count(),12)
   assert.match(await p.textContent('#paper'),/候选元素号 303421/)
   await p.selectOption('#printStep','18');await sheet()
   assert.match(await p.textContent('#paper'),/最近登记 需改版/)
   assert.match(await p.textContent('#paper'),/#102/)
   await p.fill('#revisionNote','演练：另开一轮');await p.selectOption('#revisionStep','18')
   await fromFile('revise',garden)
   await p.waitForSelector('#intro h2:has-text("花园里的我")')
   const revised=JSON.parse(await download('backup'))
   assert.deepEqual(revised,C.revise(book,garden,18,'演练：另开一轮'))
   await act('local').click();assert.equal((await archive()).length,2)
   await fromFile('import',{...pine,revision:'00000000'})
   await p.waitForSelector('#message.danger')
   assert.match(await content('#intro'),/花园里的我/)
   await fromFile('import',book)
   await p.waitForSelector('#intro h2:has-text("松林小屋")')
   assert.deepEqual(JSON.parse(await download('backup')),book)
   await act('local').click();assert.equal((await archive()).length,3)
   await p.reload();await p.waitForSelector('#entry')
   assert.match(await content('#intro'),/尚无实物记录/)
   await p.selectOption('#archive',localKey)
   assert.equal(await field('qty').inputValue(),'17')
   const original=(await archive()).find(([id])=>id===localKey)[1]
   await p.evaluate(([id,text])=>localStorage.setItem(id,text),[localKey,original+' '])
   await field('qty').fill('15');await submit()
   assert.match(await content('#message'),/已在别处更改/)
   assert.equal((await archive()).find(([id])=>id===localKey)[1],original+' ')
   assert.equal(JSON.parse(await download('backup')).receipts[0].qty,15)
   await act('new').click();await fromFile('import',{...pine,name:'现场'.repeat(48)})
   await p.waitForSelector('#intro h2:has-text("现场")')
   for(const w of [1280,768,390,320]){
     await p.setViewportSize({width:w,height:830})
     for(const i of [0,1,2,3]){
       await act('tab:'+i).click()
       const x=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)
       assert.ok(x<=1,'viewport '+w+' / tab '+i+' / overflow '+x)
     }
   }
   await p.selectOption('#printStep','2');await sheet()
   await context.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('本机存储不可用')}}))
   const denied=await page()
   await denied.fill('#entry [name=qty]','0');await denied.click('#entry button.primary')
   assert.match(await denied.textContent('#saved'),/不可用/)
   const [file]=await Promise.all([denied.waitForEvent('download'),denied.locator('[data-do=backup]').first().click()])
   assert.equal(JSON.parse(fs.readFileSync(await file.path(),'utf8')).receipts[0].qty,0)
   await file.delete()
   assert.deepEqual(errors,[])
   console.log('实物试拼记录台 · file:// 桌面与窄屏、登记往返、A4 单页、冲突和存储拒绝校验通过。')
 }finally{await context.close()}
}
async function main(){
 check()
 if(!process.argv.includes('--browser'))return
 const browser=await launch()
 try{await browserChecks(browser)}finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
