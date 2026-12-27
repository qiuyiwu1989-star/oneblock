'use strict'
// node scripts/test_portal_print.cjs [--browser] [--raster]
// --raster additionally checks the packaged PDF via local pdftoppm.
// All inputs are synthetic or bundled public postcards. No server or player data.
const assert=require('node:assert/strict'),test=require('node:test')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {pathToFileURL}=require('node:url')
global.window=global
require('../web/library.js')
require('../web/model.js')
const C=require('../web/street-portal-core.js'),V=require('../web/street-portal-vision.js')
const P=require('../web/street-portal-print.js')
const root=path.resolve(__dirname,'..'),sample=path.join(root,'samples','拼砖传送门','帆影集市')
const cards=[['爱心',0,0],...C.postcards,['山海'.repeat(20),-1e9,-1e9],['边界',1e9,1e9],['旅途',-1,1]]
const byColor={0:'306826',1:'306823',4:'306821',14:'306824',15:'306801',322:'6022011'}
function expected(cells,x,z){
 const corners={0:4,7:1,63:0,56:15}
 if((x===0||x===7)&&(z===0||z===7))return corners[8*z+x]
 if(x===0||x===7||z===0||z===7)return 14
 return [15,0,4,1][cells[(z-1)*6+x-1]]
}
function model(cells){
 const parts=P.build(cells)
 assert.equal(parts.length,65)
 assert.deepEqual(parts[0],{id:'91405',color:322,x:0,y:0,z:0,r:0})
 for(let z=0;z<8;z++)for(let x=0;x<8;x++){
   assert.deepEqual(parts[1+x+z*8],{id:'3068b',color:expected(cells,x,z),x:x*2,y:1,z:z*2,r:0})
 }
 const data=B.pack(0,0,parts),check=B.check(parts)
 assert.equal(data.bom.length,6)
 assert.equal(data.bom.find(r=>r.color===14).qty,24)
 for(const row of data.bom){
   assert.equal(String(row.element_id),byColor[row.color])
   assert.equal(row.qty,parts.filter(p=>p.color===row.color).length)
 }
 assert.equal(check.weak.length,0)
 assert.equal(check.last.length,256)
 assert.ok(check.last.every(s=>s?.top===2&&s.part.id==='3068b'))
 assert.deepEqual(data.steps.map(row=>row.length),[1,12,12,12,12,12,4])
 assert.deepEqual(data.steps.flat(),Array.from({length:65},(_,i)=>i))
 return parts
}
test('65 件同高平面，四角及黄边固定，全部 256 个凸点覆盖',()=>{
 for(const face of [0,1,2,3])model(Array(36).fill(face))
 for(const [,x,z] of cards){
   const cells=Object.freeze(C.pack(x,z)),parts=model(cells)
   assert.deepEqual(P.build(Uint8Array.from(cells)),parts)
   assert.deepEqual(C.recognize(parts),cells)
   parts[1].color=0
   assert.equal(C.recognize(parts),null)
   assert.equal(P.build(cells)[1].color,4)
 }
})
// Recreate the print surface solely from its SVG. No coordinates or
// machine-readable hidden layer are fed to the reader.
function readFace(html,cells){
 const svg=html.match(/<svg id="portal-board"[^>]*>(.*?)<\/svg>/s)[1]
 const regex=/<rect x="(\d)" y="(\d)" width="1" height="1" fill="(#[A-Fa-f0-9]{6})"\/>/g
 const rects=Array.from(svg.matchAll(regex))
 assert.equal(rects.length,64)
 assert.equal(svg.replace(regex,''),'')
 const scale=12,width=scale*8,height=width,data=new Uint8ClampedArray(width*height*4)
 for(const [i,[,col,row,hex]] of rects.entries()){
   const x=Number(col),z=Number(row)
   assert.equal(x+z*8,i)
   assert.equal(hex,LIB.e.colors[expected(cells,x,z)].hex)
   const pixel=[...hex.slice(1).match(/../g).map(v=>parseInt(v,16)),255]
   for(let j=0;j<scale;j++)for(let k=0;k<scale;k++)data.set(pixel,((z*scale+j)*width+x*scale+k)*4)
 }
 const image=V.read({data,width,height},[[0,0],[width,0],[width,height],[0,height]])
 assert.deepEqual(image.cells,cells)
 assert.deepEqual(image.uncertain,[])
 assert.equal(image.border,24)
 return C.unpack(image.cells)
}
test('六张明信片、起点和远端的色卡、材料表、六行文字及坐标逐一吻合',()=>{
 for(const [name,x,z] of cards){
   const cells=C.pack(x,z),parts=P.build(cells),doc=B.pack(x,z,parts)
   const html=P.sheet(cells,{name,x,z})
   assert.equal(html,P.sheet(Uint8Array.from(cells),{name,x,z}))
   assert.deepEqual(readFace(html,cells),{x,z})
   assert.ok(html.includes('<b>X</b>'+x+'<b>Z</b>'+z))
   assert.ok(html.includes(doc.revision))
   assert.match(html,/A4 portrait/)
   assert.match(html,/色块只记录坐标，不含入场权限或建筑内容/)
   assert.match(html,/图案最外侧的四个顶点/)
   assert.match(html,/红 → 蓝 → 黑 → 白/)
   const table=html.match(/<tbody>(.*?)<\/tbody>/s)[1]
   assert.equal((table.match(/<tr>/g)||[]).length,6)
   for(const item of doc.bom){
     assert.ok(table.includes('</svg>'+B.colors[item.color]+'</th><td>'+item.element_id+'</td><td>× '+item.qty+'</td>'))
   }
   const text=Array.from(html.match(/<ol [^>]*>(.*?)<\/ol>/s)[1].matchAll(/<span>(.)<\/span>/g),m=>m[1])
   assert.deepEqual(text,cells.map(c=>'白黑红蓝'[c]))
 }
})
test('拒绝错误数据、受损门牌和坐标错配，清除链接和未使用的字段',()=>{
 const cells=C.pack(4,-9)
 for(const v of [null,'0'.repeat(36),[],Array(36),cells.slice(1),[...cells,0],{},new Uint8Array(32),
   ...['1',4,-1,.1,Infinity,NaN,{},false,undefined].map(v=>[v,...cells.slice(1)])]){
   assert.throws(()=>P.build(v))
   assert.throws(()=>P.sheet(v))
 }
 for(let i=0;i<36;i++){
   const bad=cells.slice()
   bad[i]^=1
   assert.throws(()=>P.sheet(bad),/不能定位/)
 }
 for(const input of [{x:0,z:0},{x:4},{x:'4',z:-9},{x:4,z:NaN},{x:4,z:-8},{x:4,z:null},{x:5,z:-9}]){
   assert.throws(()=>P.sheet(cells,input),/不一致/)
 }
 assert.doesNotThrow(()=>P.sheet(cells))
 const malicious=P.sheet(cells,{name:'<script>alert(1)&"',token:'do-not-print',invite:'fake-invite'})
 assert.match(malicious,/&lt;script&gt;alert\(1\)&amp;&quot;/)
 assert.match(malicious,/default-src 'none'/)
 assert.doesNotMatch(malicious,/<(?:script|a |form|img |iframe|link)|do-not-print|fake-invite|https?:/i)
 for(const name of ['https://example.invalid/#street=dummy','street=dummy','token=dummy','k'.repeat(46)]){
   assert.doesNotMatch(P.sheet(cells,{name}),/dummy|example\.invalid|kkkkkkk/)
 }
})
test('帆影集市随包样卡与第一座岛一致，附单页 PDF',()=>{
 const [,x,z]=C.postcards[0]
 assert.equal(fs.readFileSync(sample+'.html','utf8'),P.sheet(C.pack(x,z),{name:'帆影集市',x,z}))
 const bytes=fs.readFileSync(sample+'.pdf','latin1')
 assert.match(bytes,/^%PDF-/)
 assert.equal((bytes.match(/\/Type\s*\/Page\b/g)||[]).length,1)
 assert.doesNotMatch(bytes,/\/JavaScript\b|\/EmbeddedFile\b|\/URI\s*\(|\/Launch\b/)
})
async function launch(){
 let chromium
 try{chromium=require('playwright').chromium}catch{
   const dir=path.join(__dirname,'..','.cache','node_modules','playwright')
   if(fs.existsSync(dir))chromium=require(dir).chromium
 }
 if(!chromium)throw Error('可选浏览器测试只使用本机已有的 Playwright 和 Chromium。')
 const paths=[process.env.CHROME_PATH,chromium.executablePath(),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome']
 const mac=path.join(os.homedir(),'Library','Caches','ms-playwright')
 if(fs.existsSync(mac))for(const f of fs.readdirSync(mac))if(f.startsWith('chromium_headless_shell-'))paths.push(path.join(mac,f,'chrome-headless-shell-mac-arm64','chrome-headless-shell'))
 return chromium.launch({executablePath:paths.find(v=>v&&fs.existsSync(v))})
}
async function browserChecks(browser){
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'brick-portal-print-'))
 try{
   const context=await browser.newContext({serviceWorkers:'block'}),errors=[]
   await context.route(/^https?:/,route=>{errors.push('请求网络');return route.abort()})
   const view=await context.newPage(),reader=await context.newPage()
   view.on('pageerror',e=>errors.push(e.message))
   view.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,120))})
   // The actual reader runs in a separate blank tab. The sheet is an
   // independent file:// document whose content policy forbids scripts.
   await reader.addScriptTag({path:path.join(__dirname,'..','web','street-portal-vision.js')})
   for(const [i,[name,x,z]] of cards.entries()){
     const cells=C.pack(x,z),file=path.join(folder,'门牌'+i+'.html')
     fs.writeFileSync(file,P.sheet(cells,{name,x,z}))
     await view.goto(pathToFileURL(file).href)
     for(const width of [320,900]){
       const print=width===900
       await view.setViewportSize({width,height:1180})
       await view.emulateMedia({media:print?'print':'screen'})
       const m=await view.evaluate(async()=>{
         await document.fonts.ready
         const rect=s=>document.querySelector(s).getBoundingClientRect()
         const g=rect('#portal-board'),f=rect('figure'),m=rect('main')
         return {overflow:document.documentElement.scrollWidth>innerWidth,
           quiet:Math.min(g.left-m.left,g.top-f.top,m.right-g.right,f.bottom-g.bottom),
           size:g.width,square:Math.abs(g.height-g.width),height:rect('main').height}
       })
       assert.equal(m.overflow,false)
       assert(m.quiet>=24&&m.square<.3)
       if(print){
         assert(Math.abs(m.size-128*96/25.4)<.25&&m.height<297*96/25.4)
         const pdf=await view.pdf({preferCSSPageSize:true,printBackground:false})
         const bytes=pdf.toString('latin1')
         assert.equal((bytes.match(/\/Type\s*\/Page\b/g)||[]).length,1)
         const paper=bytes.match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/)
         assert(paper&&Math.abs(+paper[1]-595.3)<2&&Math.abs(+paper[2]-841.9)<2)
       }
       const png=await view.locator('#portal-board').screenshot()
       const result=await reader.evaluate(async src=>{
         const pic=new Image();pic.src=src;await pic.decode()
         const canvas=document.createElement('canvas'),{width:w,height:h}=pic
         canvas.width=w;canvas.height=h
         const ctx=canvas.getContext('2d')
         ctx.drawImage(pic,0,0)
         return StreetPortalVision.read(ctx.getImageData(0,0,w,h),[[0,0],[w,0],[w,h],[0,h]])
       },'data:image/png;base64,'+png.toString('base64'))
       assert.deepEqual(result.cells,cells)
       assert.deepEqual(result.uncertain,[])
       assert.deepEqual(C.unpack(result.cells),{x,z})
     }
   }
   assert.deepEqual(errors,[])
 }finally{fs.rmSync(folder,{recursive:true,force:true})}
}
if(process.argv.includes('--browser')||process.argv.includes('--raster'))test('离线手机及印刷预览逐像素回读，十份 PDF 均为单张 A4',async()=>{
 const browser=await launch()
 try{await browserChecks(browser)}finally{await browser.close()}
})
if(process.argv.includes('--raster'))test('实发 PDF 整页转图片，街上的拍照读能定位，回存同一张门牌',async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'brick-portal-sample-'))
 let browser
 try{
   const png=path.join(folder,'print'),[,x,z]=C.postcards[0]
   require('node:child_process').execFileSync('pdftoppm',['-r','96','-png','-singlefile',sample+'.pdf',png],{cwd:folder})
   browser=await launch()
   const context=await browser.newContext({viewport:{width:1280,height:860},serviceWorkers:'block'})
   await context.route(/^https?:/,route=>route.abort())
   const page=await context.newPage()
   page.setDefaultTimeout(9000)
   await page.goto(pathToFileURL(path.join(root,'street.html')).href+'?play=portal&mode=scan')
   await page.locator('#ptFile').setInputFiles(png+'.png')
   const canvas=page.locator('#ptSurface canvas')
   await canvas.waitFor({state:'visible'})
   const rect=await canvas.boundingBox()
   // Four outermost corners on the issued 96-dpi sheet. Actual UI clicks,
   // not decoded symbols or data supplied directly to the game.
   for(const [a,b] of [[155,184],[639,184],[639,668],[155,668]]){
     await canvas.click({position:{x:rect.width*a/794,y:rect.height*b/1123}})
   }
   await page.locator('[data-pt=decode]').click()
   const address=await page.locator('#ptAddress').textContent()
   assert(address.includes('帆影集市')&&address.includes(x+','+z))
   const wait=page.waitForEvent('download')
   await page.locator('[data-pt=print]').click()
   const file=await wait
   await file.saveAs(path.join(folder,'return.html'))
   assert.equal(fs.readFileSync(path.join(folder,'return.html'),'utf8'),fs.readFileSync(sample+'.html','utf8'))
 }finally{
   if(browser)await browser.close()
   fs.rmSync(folder,{recursive:true,force:true})
 }
})
