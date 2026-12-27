#!/usr/bin/env node
// Offline publishing for a single verified PostRide board. Does not use game
// storage, a room, a local street server or any remote catalog.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const assert=require('node:assert/strict')
require('./street-kits.cjs')
require('../web/street-brickwork.js')
const C=require('../web/street-postride-core.js')
const P=require('../web/street-postride-paper.js')
const root=path.join(__dirname,'..')
const sampleFolder=path.join(root,'docs','滑行邮局纸卡')

function layout(plan=C.generate(0,0,0)){
 const work=C.build(plan)
 const k=P.kit(plan,work)
 const doc={...B.pack(0,0,work.parts),name:k.name,module_id:'postride-'+k.revision}
 assert.deepEqual(C.recognize(doc.parts),k.plan)
 assert.equal(doc.steps.length,k.steps)
 assert.equal(doc.revision,k.revision)
 const title=k.name+'·棋盘任务卡与答案'
 const files={[title+'.html']:P.html(plan,doc),[k.name+'·拼搭图纸.json']:JSON.stringify(doc,null,2)+'\n'}
 return {k,files,html:files[title+'.html'],all:title+'.pdf',play:k.name+'·先玩不看答案.pdf'}
}
function launch(){
 let chromium
 try{chromium=require('playwright').chromium}catch{
   const dir=path.join(root,'.cache/node_modules/playwright')
   if(fs.existsSync(dir))chromium=require(dir).chromium
 }
 if(!chromium)throw Error('生成 PDF 需本机已安装 Playwright 和 Chromium。可加 --html-only 后双击网页，使用浏览器打印。')
 const paths=[process.env.CHROME_PATH,chromium.executablePath(),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome']
 const mac=path.join(os.homedir(),'Library','Caches','ms-playwright')
 if(fs.existsSync(mac))for(const f of fs.readdirSync(mac))if(f.startsWith('chromium_headless_shell-'))paths.push(path.join(mac,f,'chrome-headless-shell-mac-arm64','chrome-headless-shell'))
 return chromium.launch({executablePath:paths.find(v=>v&&fs.existsSync(v)),args:['--enable-unsafe-swiftshader']})
}
async function inspect(page,k){
 await page.emulateMedia({media:'print'})
 const {map,order,score,actual,issues,pages}=await page.evaluate(async()=>{
   await document.fonts.ready
   const all=(el,q)=>Array.from(el.querySelectorAll(q)),loc=e=>e.getBoundingClientRect()
   const req=(yes,name)=>{if(!yes)issues.push(name)}
   const issues=[]
   const sections=all(document,'main')
   sections.forEach((m,i)=>{
     const content=m.querySelector('.content'),box=loc(content)
     let prev=box.top
     for(const item of content.children){
       const r=loc(item)
       req(r.top>=prev-1&&r.bottom<=box.bottom+1,i+': '+item.className+' · 高度')
       req(r.left>=box.left-1&&r.right<=box.right+1,i+': '+item.className+' · 宽度')
       prev=r.bottom
     }
     for(const item of all(m,'.answer,.directions>div,.move,.mail,.guide,.guide p,.explain,.route,td,th,footer,header,.coins div')){
       req(item.scrollWidth<=item.clientWidth+1&&item.scrollHeight<=item.clientHeight+1,i+': '+(item.className||item.tagName)+' · 内容溢出')
     }
     for(const a of all(m,'svg text')){
       const r=loc(a),s=loc(a.ownerSVGElement)
       req(r.left>=s.left-2&&r.right<=s.right+2&&r.top>=s.top-2&&r.bottom<=s.bottom+2,i+'文字越框 '+a.textContent)
     }
     for(const a of all(m,'.mail')){
       const code=all(a,'text').find(t=>t.textContent===a.dataset.code)
       req(code&&loc(code).right<loc(code.nextElementSibling).left-1,i+'口令与版本号重叠')
     }
     req(m.querySelector('footer').textContent.includes(document.title.split(' · ').at(-1)),i+'版本不一致')
   })
   const letters=el=>all(el,'[data-station]').map(v=>v.dataset.station).join('')
   return {
     pages:sections.length,issues,
     map:all(document,'[data-board-cell]').map(e=>[+e.dataset.boardCell,e.dataset.value,letters(e)]),
     order:all(document,'[data-task]').map(e=>[+e.dataset.task,e.dataset.order,letters(e),e.dataset.code]),
     score:all(document,'[data-score]').map(e=>[+e.dataset.score,letters(e)]),
     actual:all(document,'[data-answer]').map(e=>({
       n:+e.dataset.answer,trace:e.dataset.directions,
       arrows:all(e,'.direction b').map(v=>v.textContent).join(''),
       landings:all(e,'.move').map(v=>[+v.dataset.hop,v.dataset.end,v.querySelector('strong').textContent,v.dataset.stamp,v.querySelector('.direction span')?.textContent||''])
     }))
   }
 })
 assert.deepEqual(issues,[])
 assert.equal(pages,k.answers.length+4)
 assert.deepEqual(map,Array.from(k.plan.map,(v,i)=>[i,v,'SABC'.includes(v)?v:'']))
 assert.deepEqual(order,k.cards.map(c=>[c.n,c.order,c.order,c.code]))
 assert.deepEqual(score,k.cards.map(c=>[c.n,c.order]))
 assert.deepEqual(actual,k.cards.map(c=>({n:c.n,trace:c.trace,arrows:c.arrows,landings:c.moves.map((v,i)=>[i+1,v.cell,v.cell,v.deliver,v.deliver])})))
 return pages
}
function pageCount(buf){
 assert.equal(buf.subarray(0,5).toString(),'%PDF-')
 return (buf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length
}
async function pdf(page,scope,pages){
 await page.locator('#scope').evaluate((e,s)=>{e.value=s;e.dispatchEvent(new Event('change'))},scope)
 assert.equal(await page.locator('main:visible').count(),pages)
 const buf=await page.pdf({preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,tagged:true})
 assert.equal(pageCount(buf),pages)
 return buf
}
async function build(item,htmlOnly=false){
 const files={...item.files}
 if(htmlOnly)return files
 const browser=await launch()
 try{
   const page=await browser.newPage()
   const errors=[]
   page.on('pageerror',err=>errors.push(err.message))
   await page.route(/^https?:/,r=>{errors.push('外部请求');return r.abort()})
   await page.setContent(item.html)
   const pages=await inspect(page,item.k)
   files[item.all]=await pdf(page,'all',pages)
   files[item.play]=await pdf(page,'play',4)
   assert.deepEqual(errors,[])
   return files
 }finally{await browser.close()}
}
function checkSamples(){
 const item=layout()
 for(const [name,s] of Object.entries(item.files))assert.ok(fs.readFileSync(path.join(sampleFolder,name),'utf8')===s,name+' 与当前图纸不一致。')
 for(const [file,n] of [[item.all,item.k.answers.length+4],[item.play,4]])assert.equal(pageCount(fs.readFileSync(path.join(sampleFolder,file))),n)
 console.log('已核对样例网页、图纸、PDF 页数。',item.k.name,item.k.revision,item.k.pieces+' 件，12 张卡。')
}
async function main(argv){
 const help='node scripts/postride-paper.cjs --check\nnode scripts/postride-paper.cjs --out 新目录 [--code 约战口令] [--html-only]\n默认使用「潮汐邮局」。指定口令将制作该棋盘的全部 12 张卡。'
 if(!argv.length||argv.includes('--help'))return console.log(help)
 if(argv.length===1&&argv[0]==='--check')return checkSamples()
 let dir,plan,htmlOnly=false
 for(let i=0;i<argv.length;i++){
   if(argv[i]==='--html-only')htmlOnly=true
   else if(argv[i]==='--out'&&argv[i+1]&&!argv[i+1].startsWith('-'))dir=path.resolve(argv[++i])
   else if(argv[i]==='--code'&&argv[i+1])plan=C.decode(argv[++i]).plan
   else throw Error(help)
 }
 if(!dir)throw Error(help)
 if(fs.existsSync(dir))throw Error('目标已存在。请另选一个新目录。')
 const item=layout(plan)
 const files=await build(item,htmlOnly)
 fs.mkdirSync(path.dirname(dir),{recursive:true})
 fs.mkdirSync(dir)
 for(const [name,content] of Object.entries(files))fs.writeFileSync(path.join(dir,name),content,{flag:'wx'})
 console.log(dir,item.k.name,item.k.revision,item.k.pieces+' 件 · 12 张卡 · '+(4+item.k.answers.length)+' 页')
}
module.exports={C,P,root,sampleFolder,layout,launch,inspect,pdf,build,checkSamples}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1})
