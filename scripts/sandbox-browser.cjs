#!/usr/bin/env node
'use strict'
// Optional UI test. A fresh browser context can reach only the three origins
// created by start() for this run. No default ports, user profiles or downloads.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict')
const {start}=require('./sandbox.cjs')
function launch(){
 let chromium
 try{chromium=require('playwright').chromium}catch{
   const dir=path.join(__dirname,'../.cache/node_modules/playwright')
   if(fs.existsSync(dir))chromium=require(dir).chromium
 }
 if(!chromium)throw Error('浏览器复测需要已有 Playwright。可运行 node scripts/test_sandbox.cjs 做服务测试。')
 const candidates=[process.env.CHROME_PATH,chromium.executablePath(),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium']
 const mac=path.join(os.homedir(),'Library','Caches','ms-playwright')
 if(fs.existsSync(mac))for(const f of fs.readdirSync(mac))if(f.startsWith('chromium_headless_shell-')){
   candidates.push(path.join(mac,f,'chrome-headless-shell-mac-arm64','chrome-headless-shell'))
 }
 return chromium.launch({executablePath:candidates.find(x=>x&&fs.existsSync(x)),args:['--enable-unsafe-swiftshader']})
}
async function run(browser,width,height){
 const app=await start()
 let ctx
 try{
   ctx=await browser.newContext({viewport:{width,height},acceptDownloads:false,serviceWorkers:'block'})
   ctx.setDefaultTimeout(17000)
   const origins=[app.url,app.links.buyer,app.links.merchant].map(s=>new URL(s).origin),errors=[]
   await ctx.route(/^https?:/,route=>{
     if(origins.includes(new URL(route.request().url()).origin))return route.continue()
     errors.push('检测到沙盘外的网络请求')
     return route.abort()
   })
   ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
   const guide=await ctx.newPage()
   await guide.goto(app.url)
   const check=async p=>assert.ok(await p.evaluate(()=>document.body.clientWidth+1>=document.body.scrollWidth),'页面有横向溢出')
   async function next(text){
     await guide.click('#refresh')
     await guide.waitForFunction(s=>document.querySelector('#headline').innerText.includes(s),text)
     await check(guide)
   }
   const open=async id=>{
     const [tab]=await Promise.all([ctx.waitForEvent('page'),guide.click(id+'[href]')])
     await tab.waitForLoadState('domcontentloaded')
     return tab
   }
   await next('从买家端开始')
   const desk=await open('#sell')
   await desk.waitForSelector('#pairBar')
   assert.equal(await desk.locator('.ticket').count(),0)
   const buyer=await open('#buy')
   const action=key=>'[data-do="marketAction:'+key+'"]'
   const use=(key,tab=buyer)=>tab.click(action(key))
   await buyer.waitForSelector('.mkNearby');await check(buyer)
   await use('near0');await use('review');await use('send')
   await buyer.waitForSelector('.mkReceipt')
   const order=await buyer.innerText('.mkReceipt small')
   await next('等待商家')
   async function publish(short){
     await desk.click('[data-act=latest]')
     await desk.waitForSelector('.dqBanner')
     await check(desk)
     assert.equal(await desk.locator('#code').count(),0)
     await desk.click('[data-act=quotes]')
     await desk.fill('#dqP0','0.60');await desk.fill('#dqN0',short?'1':'2')
     await desk.fill('#dqReason',short?'蓝砖缺一件':'蓝砖已补齐，价格调整')
     await desk.click('[data-dq=preview]')
     await desk.fill('#dqCode',order.slice(-4));await desk.check('#dqConfirm')
     await desk.click('[data-dq=publish]');await desk.waitForSelector('#quotes',{state:'hidden'})
     await next(short?'第 1 版报价':'第 2 版报价')
   }
   await publish(true)
   const ledger=await open('#receipts')
   await use('order0',ledger);await ledger.waitForSelector('.mkOffer')
   assert.equal(await ledger.innerText('.mkReceipt small'),order)
   await ledger.close()
   await use('reload');await use('offer')
   assert.ok(await buyer.locator(action('accept')).isDisabled())
   await use('return');await buyer.fill('#mkReturn','请补足蓝砖');await use('reply')
   await buyer.waitForSelector('.mkReceipt');await next('买家已退回')
   await publish(false)
   await use('reload');await use('offer');await use('accept')
   await buyer.check('#mkAgree');await use('reply')
   await buyer.waitForSelector('.mkReceipt');await next('已拣 0 / 5')
   await desk.click('[data-act=latest]');await desk.waitForSelector('#code')
   for(let i=0;i<5;i++){
     await desk.click('.add');await desk.click('[data-act=seal]:enabled')
     if(i<4)await desk.waitForFunction(n=>Number(document.querySelector('#goto').value)===n,i+2)
   }
   await desk.click('[data-act=finish]:enabled')
   await desk.fill('#proof',order.slice(-4));await desk.check('#ack')
   await desk.click('[data-act=confirm]');await desk.waitForSelector('#confirm',{state:'hidden'})
   await next('复核完成')
   await use('reload')
   await buyer.waitForFunction(()=>document.querySelector('.mkReceipt b')?.textContent==='已核对')
   assert.deepEqual(errors,[])
   console.log('双端页面通过 '+width+' × '+height+'。已验证缺料退回、二次出价、回执答复、五袋复核和最终回查。')
 }finally{try{await ctx?.close()}finally{await app.close()}}
}
async function main(){
 const browser=await launch()
 try{for(const [w,h] of [[1280,910],[375,812],[320,740]])await run(browser,w,h)}
 finally{await browser.close()}
}
main().catch(err=>{console.error(err.message.slice(0,250).replace(/[a-f0-9]{48}/gi,'***'));process.exitCode=1})
