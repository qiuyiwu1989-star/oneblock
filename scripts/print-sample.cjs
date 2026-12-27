#!/usr/bin/env node
// node scripts/print-sample.cjs [--check] [--html]
// Everything except the browser engine is available in the project. No network requests.
'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const assert=require('node:assert/strict')
const m=require('./print-sample-model.cjs')
const root=path.resolve(__dirname,'..'),dir=path.join(root,'docs','纸质样板')
const prefix='桃桃的朱砂红花灯'
function playwright(){
  try{return require('playwright')}catch{}
  const local=path.join(root,'.cache','node_modules','playwright')
  if(fs.existsSync(local))return require(local)
  throw Error('生成 PDF 需要已有 Playwright / Chromium。纯数据复核可加 --check。')
}
function chromiumPath(chromium){
  if(process.env.CHROME_PATH)return process.env.CHROME_PATH
  const options=[chromium.executablePath(),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium']
  const cache=path.join(os.homedir(),'Library','Caches','ms-playwright')
  if(fs.existsSync(cache))for(const d of fs.readdirSync(cache).sort().reverse())if(d.startsWith('chromium_headless_shell-')){
    options.push(path.join(cache,d,'chrome-headless-shell-mac-arm64','chrome-headless-shell'))
  }
  return options.find(file=>fs.existsSync(file))
}
async function renders(page){
  await page.setContent('<!doctype html><meta charset="utf-8">')
  for(const file of ['vendor/three.min.js','web/library.js','web/model.js','web/street-art.js'])await page.addScriptTag({path:path.join(root,file)})
  return page.evaluate(doc=>{
    const T=THREE,A=StreetArt,renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
    renderer.setClearColor(0,0)
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
    const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,220)
    const sun=new T.DirectionalLight(0xfff5e7,2.04),rim=new T.DirectionalLight(0xcee7fe,1.05)
    sun.position.set(-23,50,29);sun.target.position.set(0,7,0)
    sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
    Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:.1,far:130})
    sun.shadow.bias=-.0002;sun.shadow.normalBias=.015
    rim.position.set(28,20,-20)
    scene.add(sun,sun.target,rim,new T.HemisphereLight(0xfffffa,0xd3deeb,1.82))
    function image(parts,width,height,yaw,tilt){
      renderer.setSize(width,height,false)
      const group=A.kit(parts,true)
      scene.add(group)
      cam.position.set(Math.sin(yaw)*Math.cos(tilt)*85,Math.sin(tilt)*85,Math.cos(yaw)*Math.cos(tilt)*85)
      cam.lookAt(0,0,0);cam.updateMatrixWorld()
      const bounds=new T.Box3()
      for(const p of parts){
        const [w,d]=B.footprint(p),type=B.types[p.id]
        for(const x of [p.x-8,p.x+w-8])for(const z of [p.z-8,p.z+d-8])for(const y of [p.y*.4,(p.y+type.plates)*.4+(type.family==='Tile'?0:.218)]){
          bounds.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse))
        }
      }
      const mid=bounds.getCenter(new T.Vector3()),v=bounds.getSize(new T.Vector3())
      const ratio=width/height,half=Math.max(v.x/ratio,v.y)*.517
      Object.assign(cam,{left:mid.x-ratio*half,right:mid.x+ratio*half,bottom:mid.y-half,top:mid.y+half})
      cam.updateProjectionMatrix();renderer.render(scene,cam)
      const data=renderer.domElement.toDataURL('image/png')
      A.dispose(group)
      return data
    }
    const images={hero:image(doc.parts,1600,1540,.37,.37),front:image(doc.parts,960,870,0,.045)}
    const assembled=[]
    doc.steps.forEach((indices,i)=>{
      assembled.push(...indices.map(n=>doc.parts[n]))
      const angle=i<8?.76:i<15?.36:.49
      images[i+1]=image(assembled,720,540,.37,angle)
    })
    renderer.dispose()
    return images
  },m.doc)
}
async function validatePages(page,expected){
  const result=await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].map(img=>img.decode()))
    const pages=[...document.querySelectorAll('main')],failures=[]
    pages.forEach((sheet,i)=>{
      const r=sheet.getBoundingClientRect(),foot=sheet.querySelector('footer').getBoundingClientRect()
      const nodes=sheet.querySelectorAll('section,article,.plan,.card,.invTable,.img,.facts,.matrix,.label,h1,thead,tbody,tr')
      for(const v of nodes){
        const x=v.getBoundingClientRect()
        if(x.left<r.left||x.right>r.right+1||x.bottom>foot.top+.5)failures.push([i+1,v.tagName,v.className,'edge',x.bottom-foot.top])
      }
      for(const v of sheet.querySelectorAll('td,th,.label,.stepTip,.card,.stageView,.swatch,.titleRow')){
        if(v.scrollWidth>v.clientWidth+2||v.scrollHeight>v.clientHeight+2)failures.push([i+1,v.tagName,v.className,'overflow',v.scrollWidth-v.clientWidth,v.scrollHeight-v.clientHeight])
      }
      const blocks=[...sheet.querySelectorAll('article')]
      for(let j=0;j<blocks.length;j++){
        const area=blocks[j].getBoundingClientRect()
        for(const part of blocks[j].querySelectorAll('svg,.stepTip,table,.detail,.stageView')){
          if(part.getBoundingClientRect().bottom>area.bottom+1)failures.push([i+1,part.tagName,'step content',part.getBoundingClientRect().bottom-area.bottom])
        }
      }
    })
    return {n:pages.length,failures,rows:document.querySelectorAll('.invTable tbody tr').length,steps:document.querySelectorAll('article.step').length}
  })
  assert.equal(result.n,expected)
  assert.equal(result.rows,40)
  assert.equal(result.steps,expected===16?23:0)
  if(result.failures.length)throw Error('排版溢出 '+JSON.stringify(result.failures.slice(0,10)))
}
async function main(){
  m.verify()
  const owned=require('../web/street-stockroom-core.js').create(global.B,global.LIB)
  assert.deepEqual(owned.table(m.totals()),owned.inventoryFrom(m.doc))
  const files={
    [prefix+'.json']:JSON.stringify(m.doc,null,2)+'\n',
    [prefix+'.ldr']:m.ldraw.text,
    '备料表.csv':m.totals(),'分步定位.csv':m.positions()
  }
  if(process.argv.includes('--check')){
    for(const [name,text] of Object.entries(files))assert.equal(fs.readFileSync(path.join(dir,name),'utf8'),text)
    console.log('通过图纸、组合、逐步重建、候选元素、家庭清单和 LDraw 文件核对。')
    return
  }
  const {chromium}=playwright(),browser=await chromium.launch({executablePath:chromiumPath(chromium),args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage()
    page.on('pageerror',e=>{throw e})
    await page.route(/^https?:/,r=>r.abort())
    await page.emulateMedia({media:'print'})
    const images=await renders(page)
    const layout=require('./print-sample-layout.cjs').layout(m,images)
    for(const [key,name,count] of [['manual',prefix+' · 拼搭说明书',16],['picking',prefix+' · 备料与分袋',3]]){
      const html=layout[key]
      await page.setContent(html,{waitUntil:'load'})
      await validatePages(page,count)
      files[name+'.pdf']=await page.pdf({format:'A4',preferCSSPageSize:true,printBackground:true,tagged:true})
      if(process.argv.includes('--html'))files[name+'.html']=html
    }
    fs.mkdirSync(dir,{recursive:true})
    for(const [name,contents] of Object.entries(files))fs.writeFileSync(path.join(dir,name),contents)
    console.log('已生成 16 页图解和 3 页备料与分袋表，99 件 / 40 种 / 23 步，版本 '+m.doc.revision)
  }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
