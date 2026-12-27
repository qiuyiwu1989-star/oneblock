#!/usr/bin/env node
'use strict'
// node scripts/test_gift.cjs [--sample] [--browser]
// Pure checks need only Node. Browser checks use isolated file:// contexts
// and do not touch running services, browser profiles or real order data.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const root=path.join(__dirname,'..'),sample=path.join(root,'samples','积木礼盒·朱砂红花灯.html')
global.window=global
for(const file of ['library','model','street-brickwork','street-fair-core'])require('../web/'+file+'.js')
const {B,LIB}=global,core=require('../web/street-gift-core.js').create(B,LIB),view=require('../web/street-gift-view.js')
const old=JSON.parse(fs.readFileSync(path.join(root,'docs','纸质样板','桃桃的朱砂红花灯.json'),'utf8'))
const lamp=core.lantern()
const fields={to:'一起看海的你',from:'街角的造灯人',wish:'把晚风、花和街灯，悄悄藏在 99 块积木里。最后一块拼好时，希望你看见那颗小小的心。'}
const payload=core.pack(lamp,fields)
const clone=object=>JSON.parse(JSON.stringify(object))
const extract=html=>JSON.parse(html.match(/<script id="dataset" type="application\/json">([^<]*)<\/script>/)[1])
const stable=html=>html.replace(/nonce-[a-f0-9]{32}/g,'nonce-skip').replace(/nonce="[a-f0-9]{32}"/g,'nonce="skip"')
function verify(){
 const result=core.unpack(payload),html=view.build(payload)
 assert.equal(payload.doc.revision,'7a0637c7')
 assert.deepEqual(result.stages.map(s=>s.parts.map(p=>p.i)),old.steps)
 assert.deepEqual(payload.doc.parts,old.parts);assert.deepEqual(payload.doc.bom,old.bom)
 assert.equal(result.pieces.length,99);assert.equal(result.stages.length,23);assert.equal(result.rows.length,40)
 const built=[]
 for(const [i,s] of result.stages.entries()){
   const svg=view.diagram(result,i)
   assert.equal((svg.match(/data-pin/g)||[]).length,s.parts.length)
   for(const p of s.parts){
     const x=p.label.charCodeAt(0)-65,z=Number(p.label.slice(1))-1
     const v=old.parts[p.i]
     assert.deepEqual([x,z,p.y,p.w,p.d],[v.x,v.z,v.y,...B.footprint(v)])
     built.push(v)
   }
   B.check(built)
   assert.equal(s.total,built.length)
 }
 assert.equal(result.rows.reduce((n,t)=>n+t.count,0),99)
 assert.deepEqual(extract(html),payload)
 assert.equal((html.match(/<script/g)||[]).length,2)
 assert.match(html,/default-src 'none'/);assert.match(html,/connect-src 'none'/)
 assert.doesNotMatch(html,/<(?:script|iframe|link|img)[^>]*?\b(?:src|href)="(?!data:)|\b(?:localStorage|sessionStorage|XMLHttpRequest|fetch|WebSocket|sendBeacon|eval)\b/)
 assert.ok(Buffer.byteLength(html)<95000)
 const privateWord='should_never_be_embedded'
 const dirty={...old,receipt:privateWord,owner:privateWord,source:privateWord,photo:privateWord,bom:[],steps:[],
   parts:old.parts.map(p=>({...p,player:privateWord,source:privateWord}))}
 const cleaned=core.pack({doc:dirty,ticket:privateWord},{...fields,player:privateWord})
 assert.deepEqual(cleaned,payload)
 assert.ok(!view.build(cleaned).includes(privateWord))
 const unsigned=core.pack(lamp)
 assert.deepEqual([unsigned.to,unsigned.from],['',''])
 assert.equal(core.pack({...lamp,name:'https://example.invalid/#street=private'}).doc.name,'一件积木小礼物')
 for(const text of ['</script><script>oops','https://example.invalid','token=abc','test@example.org','\u202eabc','0'.repeat(40)])assert.throws(()=>core.pack(lamp,{wish:text}))
 const special=core.pack(lamp,{name:'一朵花 & 两颗星',from:'A "B"',wish:'用 & 连接我们的心愿。'})
 assert.deepEqual(extract(view.build(special)),special)
 assert.throws(()=>core.pack({...lamp,revision:'00000000'}))
 assert.throws(()=>core.pack({...lamp,parts:[lamp.parts[0]]}))
 for(const edit of [
   v=>v.from=privateWord+'!!!',v=>v.owner='secret',v=>v.doc.bom[0].qty--,v=>v.doc.bom[0].element_id='1A---',
   v=>v.doc.bom[0].element_id=v.doc.bom[1].element_id,v=>v.doc.parts[1].x++,v=>v.doc.revision='fff',
   v=>v.doc.steps[3].reverse(),v=>v.doc.steps[0].push(5),v=>v.doc.format='other',v=>v.catalog[0].hex='javascript:foo',
   v=>v.catalog[0].h=99,v=>v.doc.parts[1].avatar='avatar',v=>v.doc.steps.pop(),v=>v.doc.review_overhang_count++,
   v=>v.catalog[0].family=['Brick']
 ]){
   const temp=clone(payload);edit(temp);assert.throws(()=>view.build(temp))
 }
 let pairs=0
 for(const id of Object.keys(LIB.cross))for(const color of B.swatches){
   if(!B.ids(id,color).length)continue
   pairs++
   for(const r of [0,1]){
     const p={id,color,x:0,y:1,z:0,r},model=core.unpack(core.pack({parts:[lamp.parts[0],p]}))
     const item=model.pieces[1]
     assert.deepEqual([item.w,item.d],B.footprint(p))
     assert.equal(item.t.element_id,B.ids(id,color)[0])
   }
 }
 assert.ok(pairs>=787)
 for(let seed=0;seed<16;seed++)core.pack({parts:B.generate(seed,seed%3)})
 const high=[lamp.parts[0]]
 for(let i=0;i<2499;i++)high.push({id:'3024',color:4,x:i%16,z:(i>>4)%16,y:1+(i>>8),r:0})
 const big=core.pack({parts:high})
 assert.equal(core.unpack(big).pieces.length,2500)
 assert.ok(Buffer.byteLength(view.build(big))<300000)
 if(process.argv.includes('--sample'))fs.writeFileSync(sample,html)
 assert.equal(stable(fs.readFileSync(sample,'utf8')),stable(html),'样本与当前打包器不同，请用 --sample 重建。')
 console.log('礼盒通过。'+pairs+' 组候选配色件 × 两个方向、2500 件上限、白名单、文字净化、篡改拒绝、99 件花灯和 23 步逐步复建均正常。')
}
function launch(){
 let chromium
 try{chromium=require('playwright').chromium}catch{
   const dir=path.join(root,'.cache/node_modules/playwright')
   if(fs.existsSync(dir))chromium=require(dir).chromium
 }
 if(!chromium)throw Error('浏览器测试需要已有 Playwright。默认模式只需 Node。')
 const candidates=[process.env.CHROME_PATH,chromium.executablePath(),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium']
 const mac=path.join(os.homedir(),'Library','Caches','ms-playwright')
 if(fs.existsSync(mac))for(const d of fs.readdirSync(mac))if(d.startsWith('chromium_headless_shell-')){
   candidates.push(path.join(mac,d,'chrome-headless-shell-mac-arm64','chrome-headless-shell'))
 }
 return chromium.launch({executablePath:candidates.find(p=>p&&fs.existsSync(p)),args:['--enable-unsafe-swiftshader']})
}
async function ui(browser,width,height){
 const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:width===320?'reduce':'no-preference'})
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'brick-gift-check-')),errors=[]
 try{
   context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
   await context.route(/^https?:/,route=>{errors.push('意外联网请求');return route.abort()})
   context.setDefaultTimeout(15000)
   const street=await context.newPage(),url=pathToFileURL(path.join(root,'street.html')).href
   const fits=async (p,selector='body')=>assert.ok(await p.locator(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+1),'页面横向溢出 '+width+' '+selector)
   async function save(p,button,file){
     const [d]=await Promise.all([p.waitForEvent('download'),p.click(button)])
     await d.saveAs(file)
     return fs.readFileSync(file,'utf8')
   }
   await street.goto(url+'?play=gift')
   await street.waitForSelector('#giftPicks')
   await fits(street,'#pop')
   await street.click('#giftSample')
   assert.equal(await street.inputValue('#giftFrom'),'')
   await fits(street,'#pop')
   await street.fill('#giftWish','</script>')
   await street.click('#giftDownload')
   await street.waitForSelector('#giftFeedback.bad')
   const theme=width===375?'ink':'mint'
   await street.click('[data-theme="'+theme+'"]')
   const input=width===320?{name:'海'.repeat(24),to:'星'.repeat(18),from:'风'.repeat(18),wish:'晚'.repeat(108),theme}:{...fields,theme}
   for(const [k,v] of Object.entries(input))if(k!=='theme')await street.fill('#gift'+k[0].toUpperCase()+k.slice(1),v)
   const expected=core.pack(lamp,input)
   const [preview]=await Promise.all([context.waitForEvent('page'),street.click('#giftTry')])
   await preview.waitForSelector('#box')
   await preview.close()
   const file=path.join(dir,'礼物.html')
   const content=await save(street,'#giftDownload',file)
   assert.deepEqual(extract(content),expected)
   assert.equal(stable(content),stable(view.build(expected)))
   const gift=await context.newPage()
   const reference=width===1280?payload:expected
   const address=pathToFileURL(width===1280?sample:file).href
   await gift.goto(address)
   await gift.waitForSelector('#box');await fits(gift)
   await gift.click('#box');await gift.waitForSelector('#main');await fits(gift)
   assert.equal(await gift.innerText('#name'),reference.doc.name)
   assert.equal(await gift.innerText('#wish'),reference.wish)
   await gift.waitForFunction(()=>document.querySelector('#art').height>190)
   const img=()=>gift.locator('#art').evaluate(c=>c.toDataURL().slice(-2700))
   const before=await img()
   await gift.locator('#art').press('ArrowLeft');await gift.waitForTimeout(120)
   assert.notEqual(before,await img(),'环看需要更新立体画面。')
   await gift.click('#build');await fits(gift)
   await gift.click('#reverse');await gift.waitForSelector('#stepNo:text("第 23")')
   await gift.click('#reverse')
   await gift.locator('#position').evaluate(e=>{e.value='13';e.dispatchEvent(new Event('input',{bubbles:true}))})
   await gift.click('#stepRows button:first-child');await gift.click('#flip')
   assert.equal(await gift.locator('#planLarge [data-pin]').count(),old.steps[12].length)
   await fits(gift)
   await gift.click('#list');await fits(gift)
   assert.equal(await gift.locator('#rows label').count(),40)
   await gift.click('#rows input:first-of-type >> nth=0')
   await gift.click('#todo')
   assert.equal(await gift.locator('#rows label:visible').count(),39)
   const use=await save(gift,'#csv',path.join(dir,'用量.csv'))
   assert.equal(use,'element_id,qty\r\n'+old.bom.map(r=>r.element_id+','+r.qty+'\r\n').join(''))
   await gift.click('#admire')
   const model=path.join(dir,'图纸.json')
   const exported=JSON.parse(await save(gift,'#json',model))
   assert.deepEqual(exported,reference.doc)
   await gift.evaluate(()=>{window.print=()=>{}})
   for(const [cmd,pages] of [['book',15],['postcard',1]]){
     await gift.click('#'+cmd);await gift.emulateMedia({media:'print'})
     const info=await gift.evaluate(()=>{
       const all=s=>Array.from(document.querySelectorAll(s))
       const overflow=[]
       for(const sheet of all('.sheet')){
         const foot=sheet.querySelector('footer').getBoundingClientRect(),frame=sheet.getBoundingClientRect()
         for(const e of sheet.querySelectorAll('table,td,.instruction,.card section,.letter,p,th,.card>*')){
           const a=e.getBoundingClientRect()
           if(a.left<frame.left-1||a.right>frame.right+1||a.bottom>foot.top+1||e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)overflow.push(e.tagName)
         }
       }
       return {overflow,n:all('.sheet').length,steps:all('.instruction').length,material:all('.materials tbody tr').map(r=>[r.cells[4].innerText,+r.cells[5].innerText]),
         positions:all('.instruction tbody tr').map(r=>[r.cells[2].innerText,r.cells[3].innerText])}
     })
     assert.deepEqual(info.overflow,[])
     assert.equal(info.n,pages)
     if(pages>1){
       assert.equal(info.steps,23)
       assert.deepEqual(info.material,old.bom.map(r=>[r.element_id,r.qty]))
       assert.deepEqual(info.positions,old.steps.flat().map(i=>[String.fromCharCode(old.parts[i].x+65)+(old.parts[i].z+1),B.footprint(old.parts[i]).join('×')]))
     }
     if(width===1280){
       const pdf=await gift.pdf({printBackground:true,preferCSSPageSize:true})
       assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,pages)
     }
     await gift.emulateMedia({media:'screen'})
   }
   await gift.click('#repack');await gift.waitForSelector('#tear')
   const broken=path.join(dir,'changed.html')
   fs.writeFileSync(broken,content.replace('"qty":','"qty":3'))
   await gift.goto(pathToFileURL(broken).href)
   assert.ok(await gift.locator('#fallback').isVisible())
   assert.ok(await gift.locator('#main').isHidden())
   await street.goto(url+'?play=shelf')
   await street.setInputFiles('#shelfFile',model)
   await street.click('[data-do="shelfView:'+old.revision+'"]')
   await street.click('[data-do=shelfGift]')
   assert.equal(await street.inputValue('#giftName'),reference.doc.name)
   assert.equal(await street.inputValue('#giftFrom'),'')
   await street.click('#giftBack')
   await street.waitForSelector('[data-do=shelfGift]')
   assert.deepEqual(errors,[])
   console.log('离线礼盒页面通过 '+width+' × '+height+'。街区选图、预览、打开独立文件、跟拼、材料、打印、导出、作品架导入和重新装盒均正常。')
 }finally{await context.close();fs.rmSync(dir,{recursive:true,force:true})}
}
async function main(){
 verify()
 if(!process.argv.includes('--browser'))return
 const browser=await launch()
 try{for(const [w,h] of [[1280,900],[375,812],[320,740]])await ui(browser,w,h)}finally{await browser.close()}
}
main().catch(e=>{console.error(e.message.slice(0,430),e.stack?.split('\n').filter(l=>l.includes('    at ')).slice(0,3));process.exitCode=1})
