#!/usr/bin/env node
'use strict'
// Optional, local-only smoke tour. No persistent browser profile, logs of
// page content, screenshots, model calls, or user-provided target URLs.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,'..')
const devices={desktop:{width:1366,height:900},mobile:{width:320,height:740}}
const usage='node scripts/street-browser.cjs [--desktop | --mobile] [--file | --all] [--list | --only city,room]'
function options(argv){
 const args=new Set(argv)
 if(args.has('--help')||args.has('-h')){console.log(usage);return}
 let only=null
 if(args.has('--only')){
  const at=argv.indexOf('--only')+1
  only=argv[at]||''
  if(!/^[a-zA-Z][a-zA-Z0-9_-]*(,[a-zA-Z][a-zA-Z0-9_-]*)*$/.test(only))throw Error()
  args.delete(only);args.delete('--only');only=only.split(',')
 }
 if(only&&args.has('--list')||args.has('--mobile')&&args.has('--desktop')||args.has('--file')&&args.has('--all')||
    [...args].some(k=>!['--mobile','--desktop','--list','--all','--file'].includes(k)))throw Error()
 return {screens:Object.keys(devices).filter(k=>args.has('--'+k)||!args.has('--desktop')&&!args.has('--mobile')),
  modes:args.has('--all')?['http','file']:[args.has('--file')?'file':'http'],list:args.has('--list'),only}
}

async function launch(){
 // A Playwright debug stream can include URLs from a failed navigation.
 delete process.env.DEBUG
 delete process.env.PWDEBUG
 let chromium
 try{chromium=require('playwright').chromium}catch{chromium=require('../.cache/node_modules/playwright').chromium}
 const candidates=[process.env.CHROME_PATH,chromium.executablePath()]
 const mac=path.join(os.homedir(),'Library/Caches/ms-playwright')
 if(fs.existsSync(mac))for(const dir of fs.readdirSync(mac).sort().reverse())if(dir.startsWith('chromium_headless_shell-')){
  candidates.push(path.join(mac,dir,'chrome-headless-shell-mac-'+(process.arch==='arm64'?'arm64':'x64'),'chrome-headless-shell'))
 }
 const executablePath=candidates.find(x=>x&&fs.existsSync(x))
 const args=['--no-proxy-server','--disable-background-networking','--disable-component-update',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--enable-unsafe-swiftshader']
 if(process.platform==='darwin'&&!process.env.STREET_SOFTWARE)args.push('--use-gl=angle','--use-angle=metal','--enable-gpu')
 return chromium.launch({executablePath,args,handleSIGINT:false,handleSIGTERM:false})
}
async function local(mode,run){
 if(mode==='file')return run(pathToFileURL(root+path.sep))
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-ui-'))
 let server
 try{
  server=require('./street-server.cjs').createService({data,host:'127.0.0.1'}).server
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
  return await run(new URL('http://127.0.0.1:'+server.address().port+'/'))
 }finally{
  if(server)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections?.()})
  fs.rmSync(data,{recursive:true,force:true})
 }
}

// Keep recognition independent of the application's routing code. Unknown
// cards can use their own visible name as an exact dialog-title assertion.
const titles={
 shelf:'我的作品架',city:'小砌造城',start:'小砌带路',facade:'相片街角',train:'环岛小火车',park:'海边游乐园',
 portal:'拼砖传送门',person:'我的街区人仔',home:'我的积木家',fly:'群岛飞行局',little:'街心剪影',
 volume:'双影造物台',drive:'造车试驾',kit:'模块工坊',cobuild:'双人同搭台',postride:'滑行邮局',
 mini:'微缩探险',tryon:'桌面试摆',series:'系列展厅',buddy:'伙伴工坊',sail:'造船出海',
 fair:'沿海灯会',story:'AI 故事街',relay:'合力拼搭',factory:'分拣车间',tower:'接力高塔',atlas:'群岛航图',
 wish:'小砌共创',scan:'拍照盘点台',trunk:'六境旅行匣',stores:'街坊小店',gift:'把作品装进礼盒',
 clinic:'试拼诊所',market:'材料篮',stockroom:'家庭零件箱',passport:'我的造物护照',photo:'照片小店'
}
// A caught WebGL error can leave a correct title above an empty panel.
const previews={
 city:'#ctStage',facade:'#fcStage',train:'#rlStage',park:'#pierStage',person:'#photo',home:'#hmStage',
 fly:'#flStage',volume:'#voStage',drive:'#driveSpin',kit:'#kit3d',cobuild:'#cbScene',postride:'#prStage',
 mini:'#miField',series:'#scStage',buddy:'#bdView',sail:'.sy-dock',factory:'#fctScene',tower:'#twScene',
 atlas:'#amStage',wish:'#wsStage',trunk:'#exStage',clinic:'#cl3D',photo:'.sp-render'
}
const cleanKey=k=>/^[a-zA-Z][a-zA-Z0-9_-]{0,22}$/.test(k||'')
function describe(item,file){
 const {href,label}=item
 if(href==='照片工坊.html')return {...item,key:'studio',id:'studio'}
 if(!/^street\.html(?:\?[a-zA-Z0-9_=&-]+)?$/.test(href))throw Error()
 const params=new URLSearchParams(href.split('?')[1])
 for(const [k,v] of params){
  if(!/^(play|path|collection|visit|view|kit|mode|ride|show|party)$/.test(k)||!/^[a-zA-Z0-9_-]{1,22}$/.test(v)||params.getAll(k).length!==1)throw Error()
 }
 const key=params.get('play')||(params.has('visit')?'room':params.has('kit')?'kit':href==='street.html'?'free':'')
 if(!cleanKey(key))throw Error()
 const trail=params.get('path'),collection=params.get('collection'),eyes=params.get('view')==='eyes'
 const title=key==='invite'?(file?'邀请朋友共建':'邀请好友'):
  key==='start'&&trail!==null?'我的路线':Object.hasOwn(titles,key)?titles[key]:label
 const id=key+(trail!==null?'/'+trail:collection?'/'+collection:eyes?'/eyes':'')
 return {...item,key,title,id,trail,collection,eyes,preview:Object.hasOwn(previews,key)?previews[key]:null}
}

async function discover(page,file){
 const anchors=await page.locator('a[href]').evaluateAll(links=>links.map(a=>({
  href:a.getAttribute('href').replace(/^\.\//,''),card:a.matches('.game'),
  label:a.querySelector('h3')?.textContent.trim()||'',raw:a.getAttribute('href')
 })))
 const cards=anchors.filter(a=>a.card)
 const total=parseInt(await page.locator('#feedback').innerText(),10)
 if(!cards.length||cards.length!==total)throw Error()
 const found=new Map()
 // Prefer each actual game card over a repeated link from the masthead.
 for(const item of [...cards,...anchors.filter(a=>!a.card)]){
  const {href}=item
  if(!item.card&&!href.startsWith('street.html')&&href!=='照片工坊.html')continue
  if(item.card&&found.has(href))throw Error()
  if(!found.has(href))found.set(href,describe(item,file))
 }
 const strip=page.locator('.strip [data-scene]')
 for(let scene=0;scene<await strip.count();scene++){
  await strip.nth(scene).click()
  const raw=await page.locator('#feature').getAttribute('href')
  if(raw!==await page.locator('#sceneLink').getAttribute('href'))throw Error()
  if(!found.has(raw))found.set(raw,describe({href:raw,raw,scene},file))
 }
 return [...found.values()]
}

// Functions below run in Chromium. Nothing copied from an invitation,
// console, token, or dialog is ever printed by this command.
function ready({item,file}){
 const $=s=>document.querySelector(s),visible=s=>$(s)?.getBoundingClientRect().width>0
 const {key,title,trail,collection,eyes}=item
 if(key==='studio')return location.hash==='#studio'&&visible('#studio #st-view canvas')
 if(!$('#city canvas')||!window.StreetAPI||!(file?!StreetAPI.available:StreetAPI.selfId&&$('#status')?.textContent.includes('共建中')))return false
 if(key==='island')return visible('body.island-open #si canvas')
 if(key==='expo')return visible('body.expo-open #expoView canvas')&&!!$('#expoSummary strong')&&$('#expoLoading')?.hidden
 if(key==='room')return visible('.indoors #roomName')&&document.body.classList.contains('eyeView')===eyes
 if(key==='free')return visible('#city canvas')&&!$('#pop[open]')&&!$('.indoors')
 if(!title||!visible('#pop[open] .body')||!$('#pop .body')?.childElementCount)return false
 const actual=$('#pop .head h2')?.textContent.trim()||''
 if(!(actual===title||actual.endsWith('· '+title)||actual.endsWith('·　'+title)))return false
 if(trail!=null){
  const expected=window.StreetPaths?.trails[trail]?.[0]
  if(!expected||$('.dcBanner h2')?.textContent!==expected)return false
 }
 if(collection&&$('#scSelect')?.value!==collection)return false
 if(item.preview){
  const c=$('#pop '+item.preview+' canvas')
  if(!c?.width||!c.height||c.clientWidth<40||c.clientHeight<40)return false
 }
 return true
}
function layout(width){
 const errors=[]
 if(Math.abs(innerWidth-width)>1)errors.push('视口 '+innerWidth+'px')
 // Check the page, live controls' containers, and top-level dialog. A
 // deliberately cropped illustration or a filmstrip inside may scroll.
 for(const selector of ['html','body','.games','.game','.paths','#city','#si','#expoHall','#studio',
   '#pop[open]','#pop[open]>.head','#pop[open]>.body','#pop[open]>.foot','#pop[open]>.body>:only-child']){
  for(const el of document.querySelectorAll(selector)){
   const box=el.getBoundingClientRect()
   if(!box.width||!el.clientWidth)continue
   const delta=Math.ceil(Math.max(el.scrollWidth-el.clientWidth,-box.left,box.right-width))
   if(delta>2)errors.push(selector+' 横溢 '+delta+'px')
  }
 }
 for(const control of document.querySelectorAll('#pop[open] :is(button,input,select),#si button,#expoHall button,.indoors button')){
  // Projected island labels intentionally enter through the edge of the map.
  if(control.offsetWidth<=1||control.closest('#amStage .amName'))continue
  const box=control.getBoundingClientRect()
  if(box.left>=-2&&box.right<=width+2)continue
  let scrolled=false
  for(let parent=control.parentElement;parent&&parent!==document.body;parent=parent.parentElement){
   if(/^(scroll|auto)$/.test(getComputedStyle(parent).overflowX)&&parent.scrollWidth>parent.clientWidth+2){scrolled=true;break}
  }
  if(!scrolled)errors.push(control.localName+' 控件超出视口')
 }
 return [...new Set(errors)]
}

async function visit(browser,base,screen,item){
 const viewport=devices[screen],mobile=screen==='mobile',file=base.protocol==='file:'
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,acceptDownloads:false,serviceWorkers:'block'})
 ctx.setDefaultTimeout(10000)
 const errors=new Set()
 let stage='打开首页',list
 try{
  // Intercept before the first document, including requests from workers.
  ctx.on('page',p=>p.on('pageerror',err=>errors.add('pageerror '+(['TypeError','SyntaxError','ReferenceError','RangeError'].includes(err.name)?err.name:'异常'))))
  ctx.on('response',r=>{if(r.status()>=400)errors.add('响应 '+r.status())})
  // Missing local files do not have an HTTP status. Normal navigation
  // can cancel a lazy image, so only treat actual file errors as missing.
  ctx.on('requestfailed',req=>{
   if(/ERR_(FILE_NOT_FOUND|ACCESS_DENIED|FILE_NO_SPACE)/.test(req.failure()?.errorText))errors.add('本地资源不可读')
  })
  await ctx.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url())
   if(url.protocol==='data:'||url.protocol==='blob:')return route.continue()
   if(!url.href.startsWith(base.href)){
    errors.add('已拦截非测试地址')
    return route.abort()
   }
   if(!file&&url.pathname==='/api/street/writer'){
    let action
    try{action=req.postDataJSON()?.action}catch{}
    if(action!=='ready')errors.add('已拦截生成请求')
    return route.fulfill({json:{ready:false}})
   }
   if(!file&&/^\/api\/street\/(order|receipt|join|save|branch)$/.test(url.pathname)){
    errors.add('已拦截非启动请求')
    return route.abort()
   }
   if(!file&&url.pathname==='/api/street/market'){
    let action
    try{action=req.postDataJSON()?.action}catch{}
    if(action!=='quote'){errors.add('已拦截交易请求');return route.abort()}
   }
   return route.continue()
  })
  if(ctx.routeWebSocket)await ctx.routeWebSocket('**/*',ws=>{errors.add('已拦截套接字');return ws.close()})
  const page=await ctx.newPage()
  await page.goto(new URL('开始游玩.html',base).href)
  await page.waitForSelector('.game')
  if(!item){
   stage='发现入口'
   list=await discover(page,file)
  }else{
   stage='点按入口'
   const hit=async link=>mobile?link.tap():link.click()
   if(item.scene!=null)await hit(page.locator('.strip [data-scene]').nth(item.scene))
   const button=item.scene!=null?page.locator('#feature'):
    page.locator((item.card?'a.game':'a')+'[href="'+item.raw+'"]:visible').first()
   if(item.card){
    await button.scrollIntoViewIfNeeded()
    const image=button.locator('img').first()
    const decoded=await image.count()&&await image.evaluate(async img=>{
     // A lazy image far below the fold starts its request on the next
     // intersection update. decode() alone can reject before that happens.
     if(!img.complete)await new Promise(done=>{
      img.addEventListener('load',done,{once:true})
      img.addEventListener('error',done,{once:true})
      setTimeout(done,3000)
     })
     if(!img.complete||!img.naturalWidth)return false
     return img.decode().then(()=>true,()=>false)
    })
    if(!decoded)errors.add('图鉴图片未加载')
   }
   const target=new URL(item.href,base)
   let reached=false
   page.on('request',req=>{
    if(req.isNavigationRequest()&&req.frame()===page.mainFrame()&&req.url().split('#')[0]===target.href)reached=true
   })
   await hit(button)
   stage='导航'
   await page.waitForURL(url=>url.pathname===new URL(item.key==='studio'?'index.html':item.href,base).pathname)
   if(!reached)throw Error()
   stage='目标界面'
   const check={file,item}
   await page.waitForFunction(ready,check)
   await page.evaluate(async()=>{
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    await document.fonts.ready
    await frame()
    // Entering a room zooms #city from 106% to 100%. Measure its resting
    // size, without waiting for perpetual lighting or particle animations.
    const entering=document.getAnimations().filter(a=>['city','pop'].includes(a.effect?.target?.id)
     &&a.playState==='running'&&a.effect.getComputedTiming().endTime<1500)
    await Promise.allSettled(entering.map(a=>a.finished))
    await frame()
   })
   await page.waitForTimeout(220)
   if(!await page.evaluate(ready,check))errors.add('界面未保持')
  }
  stage='检查宽度'
  for(const issue of await page.evaluate(layout,viewport.width))errors.add(issue)
 }catch(err){
  errors.add(stage+(err.name==='TimeoutError'?'超时':'失败'))
 }finally{await ctx.close()}
 return {list,errors:[...errors]}
}

async function main(){
 let config
 try{config=options(process.argv.slice(2))}catch{console.error(usage);process.exitCode=2;return}
 if(!config)return
 let browser
 try{browser=await launch()}catch{
  console.error('需要 Playwright 和 Chromium。可用 CHROME_PATH 指向已有的浏览器。')
  process.exitCode=2;return
 }
 let total=0,failures=0
 const stop=()=>{void browser.close().catch(()=>{})}
 process.once('SIGINT',stop)
 process.once('SIGTERM',stop)
 try{
  for(const mode of config.modes)await local(mode,async base=>{
   for(const screen of config.screens){
    const {width,height}=devices[screen],prefix=mode+' '+width+'×'+height
    const {list,errors}=await visit(browser,base,screen)
    if(errors.length){console.error(prefix+' 首页 · '+errors.join('，'));failures++}
    if(!list)continue
    const selected=config.only?list.filter(it=>config.only.includes(it.key)):list
    console.log(prefix+' · 图鉴 '+list.filter(it=>it.card).length+' 项 · 共 '+list.length+' 个目标')
    if(config.list){console.log(list.map(it=>it.id).join(' '));continue}
    if(config.only?.some(k=>!selected.some(it=>it.key===k))){
     console.error('未找到指定入口，用 --list 查看名称。');failures++
    }
    for(const item of selected){
     const {errors}=await visit(browser,base,screen,item)
     total++
     if(errors.length){failures++;console.error(prefix+' × '+item.id+' · '+errors.join('，'))}
     else console.log(prefix+' ✓ '+item.id)
    }
   }
  })
 }finally{
  process.removeListener('SIGINT',stop)
  process.removeListener('SIGTERM',stop)
  await browser.close()
 }
 console.log('实际打开 '+total+' 项，失败 '+failures+' 项（含首页检查）。')
 if(failures)process.exitCode=1
}
main().catch(()=>{console.error('未完成验收。请检查浏览器、回环端口和临时目录权限。');process.exitCode=1})
