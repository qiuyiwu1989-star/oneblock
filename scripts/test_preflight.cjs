#!/usr/bin/env node
'use strict'
// Temporary fixtures only. All deliberate faults live in memory.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process'),{pathToFileURL}=require('node:url')
const {root,checkCase,audit}=require('./preflight-core.cjs')
const {render}=require('./preflight-report.cjs')
const {samples,exercise,parse}=require('./preflight.cjs')
const {B,LIB,Shops}=require('./street-server.cjs').library()
const L=require('../web/street-ldraw.js').create(B,LIB),C=require('../web/street-clinic-core.js').create(B)
const clone=v=>JSON.parse(JSON.stringify(v)),raw=p=>fs.readFileSync(p.path,'utf8')
const src=(ext,value)=>({path:'sample.'+ext,bytes:typeof value==='string'?value:JSON.stringify(value)})
const js=d=>src('json',d)
const check=(doc,...attachments)=>checkCase({design:js(doc),attachments})
const run=(job,mode)=>audit(job,mode)
const [flower,cabin,series]=samples(),lamp=JSON.parse(raw(flower.design)),street=JSON.parse(raw(series.design))
const corrupt=(obj,f)=>{const copy=clone(obj);f(copy);return copy}
function test(){
 const batch=run(samples(),'samples'),teaching=run(exercise(),'exercise')
 assert.deepEqual(batch.summary,{works:3,attachments:11,trial:3,retest:0,blocked:0})
 assert.deepEqual(batch,run(samples(),'samples'))
 const [a,b,c]=batch.reports
 assert.equal(a.measure.contacts,760)
 assert.equal(a.measure.joints,136)
 assert.equal(a.measure.officialKinds,11)
 assert.equal(a.measure.reviewPieces,69)
 assert.equal(a.materials.reduce((s,m)=>s+m.qty,0),99)
 assert.deepEqual(a.tasks.map(t=>[t.step,t.address,t.contacts,t.area]),[[8,'D7',20,24],[16,'D7',14,24],[18,'C6',20,36]])
 assert.equal(b.measure.officialPieces,123)
 assert.match(b.files[1].type,/旧版/)
 assert.deepEqual(c.sections.map(m=>m.contacts),[0,12,12])
 assert.deepEqual(c.sections[1].pins,['C3','D3','H3','I3','M3','N3','C9','D9','H9','I9','M9','N9'])
 assert.deepEqual(teaching.summary,{works:3,attachments:3,blocked:2,retest:1,trial:0})
 const [d,e,f]=teaching.reports
 assert.deepEqual(d.errors,{REPEAT:1,STEP_ORDER:1,UNLISTED:1,TOTAL_QTY:2,LDR_POSE:1})
 assert.equal(e.holds,1);assert.equal(e.status,'RETEST')
 assert.deepEqual(f.errors,{PAD_LAYOUT:1})
 assert.match(f.issues[0].detail,/H3、I3.*H4、I4/)
 assert.equal(f.sections[1].contacts,12)
 const bad=(r,k)=>{assert.equal(r.status,'BLOCKED');assert.ok(r.errors[k],k+' missing from '+JSON.stringify(r.errors))}
 for(const [k,mutate] of [
   ['REVISION',q=>q.revision='00000000'],['UNITS',q=>q.units='unknown'],
   ['PART',q=>q.parts[0].id='constructor'],['POSE',q=>q.parts[1].r=2],
   ['COLOUR',q=>q.parts[1].color=999],['COLLISION',q=>q.parts[2]=q.parts[1]],
   ['STEPS',q=>q.steps=[]],['REPEAT',q=>q.steps[1][0]=0],['INDEX',q=>q.steps[0][0]=9999],
   ['STEP_ORDER',q=>q.steps[1].reverse()],['UNLISTED',q=>q.steps[3].pop()],
   ['STALE',q=>q.parts[1].element_id='1001122'],
   ['BOM_QTY',q=>q.bom[0].qty++],['BOM_MISSING',q=>q.bom.pop()],
   ['BOM_REPEAT',q=>q.bom.push(q.bom[0])],['BOM_ELEMENT',q=>q.bom[0].design_id='300322'],
   ['BOM_ELEMENT',q=>q.bom[0].element_id=q.bom[1].element_id],
   ['OVERHANG',q=>q.review_overhang_count++]
 ])bad(check(corrupt(lamp,mutate)),k==='STALE'?'PART_ID':k)
 bad(check({format:'brick-market/v1'}),'FORMAT')
 const base=Shops.blank()[0],one={id:'3005',color:4,x:5,y:1,z:5,r:0}
 const tiny=B.pack(0,0,[base,one,{...one,y:4}])
 const float=check(corrupt(tiny,d=>d.parts[2].y=5)),tile=check(corrupt(tiny,d=>{d.parts[1].id='3070b';d.parts[2].y=2}))
 for(const r of [float,tile]){bad(r,'FLOAT');bad(r,'DETACHED');assert.equal(r.measure.components,2)}
 const upside=check(corrupt(tiny,d=>d.steps.reverse()))
 bad(upside,'BEFORE_SUPPORT');bad(upside,'BLOCKED_PATH')
 const unknown=checkCase({design:{path:'bad.json',bytes:Buffer.from([255,192])},attachments:[{path:'no-read.ldr'}]})
 bad(unknown,'READ');assert.equal(unknown.skipped,1);assert.ok(!unknown.files[1].sha256)
 bad(checkCase({design:src('json','[]'),attachments:[]}), 'FORMAT')
 const placement=raw(flower.attachments[2])
 bad(check(lamp,src('csv',placement.replace(',A15,4,2,',',B15,4,2,'))),'POINT_POSE')
 const rows=raw(flower.attachments[3]).trim().split(/\r?\n/)
 for(const [error,csv] of [
   ['TOTAL_LOST',rows.slice(0,-1).join('\n')],['TOTAL_REPEAT',[...rows,rows[1]].join('\r\n')],
   ['TOTAL_FORMAT','element_id,qty\n=1,10'],['CSV_HEADER','element_id,qty,qty\n12,4,5'],
   ['CSV_LAYOUT','element_id,available\n123,1'],['CSV_QUOTES','element_id,qty\n"3,2'],
   ['TOTAL_EXTRA',rows.join('\n').replace('300421','99999999')]
 ])bad(check(lamp,src('csv',csv)),error)
 bad(check(lamp,src('csv',raw(flower.attachments[5]).replace('personal,','batch-0000000000000000,'))),'NOT_PERSONAL')
 bad(check(street,src('csv',raw(series.attachments[0]).replace('"1","红绒橱窗"','"2","红绒橱窗"'))),'BAG_UNKNOWN')
 bad(check(corrupt(street,q=>q.series.modules[1].count++)),'MODULE')
 bad(check(lamp,src('pdf','not a PDF')),'UNSUPPORTED')
 const modern=raw(flower.attachments[0]),legacy=raw(cabin.attachments[0])
 bad(check(lamp,src('ldr',modern.replace('.dat','/x.dat'))),'LDR_RECORD')
 bad(check(lamp,src('ldr',modern.replace('1 71 -120','1 4 -120'))),'LDR_ITEM')
 bad(check(lamp,src('ldr',modern.replace('0 STEP','0 STEP\n0 STEP'))),'LDR_STEP')
 bad(check(lamp,src('ldr',modern.replace('1 0 0 0 1 0 0 0 1','-1 0 0 0 1 0 0 0 1'))),'LDR_ROTATION')
 bad(check(lamp,src('ldr',modern.replace('7a0637c7','cafeface'))),'LDR_REVISION')
 bad(check(lamp,src('ldr',legacy)),'LDR_REVISION')
 const ldr=L.convert(lamp)
 assert.equal(check(lamp,js(ldr.report),src('ldr',ldr.text)).status,'TRIAL')
 bad(check(lamp,js(corrupt(ldr.report,r=>r.placements[2].position[0]++))),'LDR_REPORT')
 const gift=raw(flower.attachments[6])
 bad(check(lamp,src('html',gift.replace('"qty":8','"qty":5'))),'GIFT_DATA')
 bad(check(lamp,src('html',gift+gift)),'GIFT_FORMAT')
 // Never load the HTML in a browser or evaluate script while auditing data.
 const injected=gift.replace('</body>','<script>global.invalidExecution=true</script></body>')
 assert.equal(check(lamp,src('html',injected)).status,'TRIAL');assert.equal(global.invalidExecution,undefined)
 const healthy=C.analyze(lamp).report
 const privateMark='private-content-do-not-copy'
 healthy.test_notes=[{finding:0,scope:'作品整体',result:'暂未发现问题',comment:privateMark,date:privateMark}]
 const clean=check({...lamp,name:'<img src=oops>',owner:privateMark},js(healthy))
 assert.equal(clean.status,'TRIAL')
 assert.ok(!JSON.stringify(clean).includes(privateMark))
 bad(check(lamp,js(healthy),js(healthy)),'CLINIC_REPEAT')
 bad(check(lamp,js(corrupt(healthy,h=>h.rows[0].parents.push(0)))),'CLINIC_CHANGED')
 bad(check(lamp,js(corrupt(healthy,h=>h.test_notes[0].finding=88))),'CLINIC_NOTE')
 const hold=check(lamp,js(corrupt(healthy,h=>h.test_notes[0].result='需要改版')))
 assert.equal(hold.status,'RETEST')
 let pairs=0,alt=false
 for(const id of Object.keys(LIB.cross))for(const color of B.swatches){
   const ids=B.ids(id,color)
   if(!ids.length)continue
   pairs++
   const doc=B.pack(0,0,[base,{...one,x:0,z:0,id,color,r:pairs%2}])
   assert.equal(check(doc).status,'TRIAL',id+' '+color)
   if(!alt&&ids.length>1){
     const m=doc.bom.find(t=>t.id===id&&t.color===color)
     m.element_id=ids[1];m.design_id=LIB.e.designs[ids[1]]
     const alternate=check(doc)
     assert.equal(alternate.status,'TRIAL')
     assert.equal(alternate.measure.alternateKinds,1)
     alt=true
   }
 }
 assert.ok(pairs>=787&&alt)
 assert.throws(()=>parse(['--with','bad.csv']))
 assert.throws(()=>parse(['--samples','bad.json']))
 assert.throws(()=>audit([]));assert.throws(()=>audit(Array(25).fill(flower)))
 const loaded=parse([flower.design.path,'--with',flower.attachments[0].path,cabin.design.path])
 assert.deepEqual(loaded.jobs.map(q=>q.attachments.length),[1,0])
 assert.equal(run(loaded.jobs).summary.trial,2)
 const many={design:flower.design,attachments:Array(12).fill(flower.attachments[0])}
 const overflow=run([many])
 assert.equal(overflow.summary.trial,1)
 const html=render(batch)
 assert.ok(!/<script|https?:|<iframe|onload=/i.test(html))
 assert.ok(!html.includes('一起看海的你')&&!html.includes(root))
 assert.equal((html.match(/<article class="task"/g)||[]).length,43)
 console.log('试制核验通过。三件作品、11 份附件、'+pairs+' 种款式与颜色搭配、双版 LDraw、漏件复件、同量异件、错层、实拼结果与接口移位已验证。')
 return {batch,teaching,overflow}
}
function cli(dir){
 const run=(args,code)=>{
   const r=spawnSync(process.execPath,[path.join(__dirname,'preflight.cjs'),...args],{encoding:'utf8',timeout:15000,maxBuffer:3000000,cwd:dir})
   assert.equal(r.status,code,r.stderr)
   return r.stdout
 }
 const out=path.join(dir,'new')
 run(['--samples','--out',out],0)
 const first=fs.readFileSync(path.join(out,'preflight.html'))
 run(['--exercise','--out',out],2)
 assert.deepEqual(first,fs.readFileSync(path.join(out,'preflight.html')))
 const json=JSON.parse(run(['--samples','--json'],0))
 assert.equal(first.toString('utf8'),render(json))
 run(['--exercise'],1);run(['--bad'],2);run(['absent.json'],1)
 run([flower.design.path,'--with',flower.attachments[0].path],0)
}
function launch(){
 let chromium
 try{chromium=require('playwright').chromium}catch{
   const dir=path.join(root,'.cache/node_modules/playwright')
   if(fs.existsSync(dir))chromium=require(dir).chromium
 }
 if(!chromium)throw Error('打印复测需要已有 Playwright。默认测试仅需 Node。')
 const paths=[process.env.CHROME_PATH,chromium.executablePath(),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium']
 const mac=path.join(os.homedir(),'Library','Caches','ms-playwright')
 if(fs.existsSync(mac))for(const d of fs.readdirSync(mac))if(d.startsWith('chromium_headless_shell-'))paths.push(path.join(mac,d,'chrome-headless-shell-mac-arm64','chrome-headless-shell'))
 return chromium.launch({executablePath:paths.find(p=>p&&fs.existsSync(p))})
}
async function layout(dir,reports){
 const browser=await launch()
 try{
   const p=await browser.newPage({javaScriptEnabled:false})
   await p.emulateMedia({media:'print'})
   const requests=[]
   await p.route(/^https?:/,r=>{requests.push('unexpected');return r.abort()})
   for(const [name,batch] of Object.entries(reports)){
     const file=path.join(dir,name+'.html')
     fs.writeFileSync(file,render(batch))
     await p.goto(pathToFileURL(file).href)
     const {n,issues}=await p.evaluate(async()=>{
       await document.fonts.ready
       const issues=[],pages=[...document.querySelectorAll('.page')]
       pages.forEach((page,i)=>{
         const box=page.getBoundingClientRect()
         if(box.height*25.4/96>271)issues.push([i,'height',box.height*25.4/96])
         for(const node of page.querySelectorAll('table,td,th,.issue,.note,.metrics,.sign,.bar,.task,header,footer')){
           const r=node.getBoundingClientRect()
           if(r.left<box.left-1||r.right>box.right+1||node.scrollWidth>node.clientWidth+1)issues.push([i,node.className||node.tagName,'overflow'])
         }
       })
       return {n:pages.length,issues}
     })
     assert.deepEqual(issues,[])
     const pdf=await p.pdf({preferCSSPageSize:true,printBackground:true})
     assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,n)
     console.log(name+' · '+n+' 页 A4，关闭脚本，无外部请求，无溢出。')
   }
   assert.deepEqual(requests,[])
 }finally{await browser.close()}
}
async function main(){
 const reports=test(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'preflight-check-'))
 try{
   cli(dir)
   if(process.argv.includes('--browser'))await layout(dir,reports)
 }finally{fs.rmSync(dir,{force:true,recursive:true})}
}
main().catch(err=>{console.error(err.message.slice(0,360),err.stack?.split('\n').filter(x=>x.includes('    at ')).slice(0,3));process.exitCode=1})
