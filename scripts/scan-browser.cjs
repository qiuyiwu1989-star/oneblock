#!/usr/bin/env node
'use strict'
// Optional browser regression. No camera request, actual stock or server.
// Use an existing local Playwright + Chromium install. No dependencies added.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {pathToFileURL}=require('node:url')
const root=path.join(__dirname,'..')
function launch(){
 let chromium
 try{chromium=require('playwright').chromium}catch{
   const dir=path.join(root,'.cache','node_modules','playwright')
   if(fs.existsSync(dir))chromium=require(dir).chromium
 }
 if(!chromium)throw Error('此项浏览器复测需要已有 Playwright。可直接运行 node scripts/test_scan.cjs 做纯算法测试。')
 const candidates=[process.env.CHROME_PATH,chromium.executablePath(),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium']
 const mac=path.join(os.homedir(),'Library','Caches','ms-playwright')
 if(fs.existsSync(mac))for(const entry of fs.readdirSync(mac))if(entry.startsWith('chromium_headless_shell-')){
   candidates.push(path.join(mac,entry,'chrome-headless-shell-mac-arm64','chrome-headless-shell'))
 }
 return chromium.launch({executablePath:candidates.find(x=>x&&fs.existsSync(x)),args:['--enable-unsafe-swiftshader']})
}
async function test(b,width,height){
 const ctx=await b.newContext({viewport:{width,height}})
 const p=await ctx.newPage(),errors=[],stock='street1:family-elements-v1'
 p.setDefaultTimeout(10000)
 p.on('pageerror',e=>errors.push(e.message))
 await ctx.route(/^https?:/,route=>{errors.push('意外网络请求');return route.abort()})
 await p.goto(pathToFileURL(path.join(root,'street.html')).href+'?play=scan')
 const click=k=>p.click('[data-scan="'+k+'"]')
 const inspect=async()=>{
   const dim=await p.locator('#pop').evaluate(el=>el.scrollWidth-el.clientWidth)
   assert.ok(dim<=1,'视口 '+width+' 有横向溢出')
 }
 const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),stock)
 const wait=s=>p.waitForSelector(s)
 await wait('#scTray')
 const bytes=Buffer.from(await p.locator('#scTray').evaluate(c=>c.toDataURL().split(',')[1]),'base64')
 assert.equal(await read(),null)
 await p.click('#sc details summary')
 const popup=p.waitForEvent('popup');await click('ruler')
 const sheet=await popup
 assert.equal(await sheet.locator('svg').count(),3)
 assert.equal(await sheet.locator('svg').first().getAttribute('width'),'102mm')
 await sheet.close()
 async function image(buffer=bytes){
   const chooser=p.waitForEvent('filechooser')
   await click('choose');await (await chooser).setFiles({name:'test.png',mimeType:'image/png',buffer})
   await wait('#scUnit');await inspect()
 }
 async function draw(x1,y1,x2,y2){
   const c=await p.locator('#scImage').boundingBox()
   const xy=(x,y)=>[c.x+c.width*x/960,c.y+c.height*y/540]
   await p.mouse.move(...xy(x1,y1));await p.mouse.down()
   await p.mouse.move(...xy(x2,y2),{steps:4});await p.mouse.up()
 }
 const ids=['2431','3001','3003','3023b','3002','3020','3070b']
 async function confirm(){
   assert.match(await p.innerText('#scCount'),/0 \/ 7 件/)
   await click('confirm');await wait('#scError')
   for(const [i,id] of ids.entries()){
     const size=await p.locator('#scSize').inputValue()
     assert.equal(size,['1x4','2x4','2x2','1x2','2x3','2x4','1x1'][i])
     await click('type:'+id)
     if(!await p.locator('#scElement').inputValue()){
       await click('confirm');await wait('#scError')
       await p.selectOption('#scElement',{index:1})
     }
     await click('confirm')
     assert.ok((await p.innerText('#scCount')).includes((i+1)+' / 7 件'))
   }
   await click('review');await wait('.scSummary');await inspect()
   assert.equal(await read(),null)
 }
 await click('dark');await wait('#scCrop');await inspect();await confirm()
 assert.equal(await p.locator('#scMerge').count(),0)
 await click('restart')
 // Empty (white-on-white) frame still supports manual rectangle selection.
 const blank=Buffer.from(await p.locator('#scTray').evaluate(c=>{
   const a=c.cloneNode();const g=a.getContext('2d')
   g.fillStyle='#fff';g.fillRect(0,0,a.width,a.height)
   return a.toDataURL().split(',')[1]
 }),'base64')
 await image(blank)
 await p.selectOption('#scUnit','mm')
 await draw(50,110,670,110);await click('set')
 await click('draw');await draw(180,150,310,220);await click('applyBox')
 assert.match(await p.innerText('#scCount'),/0 \/ 1 件/)
 await click('change');await click('discard')
 await image()
 await draw(97,126,280,87)
 await click('set');await click('remove')
 assert.match(await p.innerText('#scCount'),/6 件/)
 await click('restore');await click('draw')
 await draw(395,59,648,123)
 await wait('#scAngle');await inspect()
 await p.locator('#scAngle').focus();await p.keyboard.press('ArrowRight')
 await click('applyBox')
 await click('edit');await draw(520,91,529,98);await click('applyBox')
 assert.match(await p.innerText('#scCount'),/8 件/)
 await click('remove');await click('settings');await p.selectOption('#scMode','light')
 await click('rescan');await confirm()
 assert.equal(await p.locator('#scMerge').isDisabled(),true)
 const file=p.waitForEvent('download');await click('csv')
 const lines=fs.readFileSync(await (await file).path(),'utf8').trim().split('\n')
 assert.equal(lines.length,8)
 await p.check('#scAgree')
 await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({300121:9})),stock)
 await click('merge');await wait('#scError')
 assert.deepEqual(await read(),{300121:9})
 await p.evaluate(k=>localStorage.removeItem(k),stock)
 await click('merge');await wait('.srHero');await inspect()
 const values=await read()
 assert.equal(Object.values(values).reduce((a,b)=>a+b,0),7);assert.equal(values[300121],1)
 await p.click('[data-do="stockAction:scan"]');await wait('#scTray')
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage).includes('data:image/png')),false)
 assert.deepEqual(errors,[])
 console.log('通过离线浏览器复测 '+width+' × '+height+'。练习、参照、手动框、逐件复核、存储冲突与合并。')
 await ctx.close()
}
;(async()=>{
 const browser=await launch()
 try{for(const [w,h] of [[375,812],[1200,900],[320,740]])await test(browser,w,h)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
