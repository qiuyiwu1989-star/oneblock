'use strict'
// Verify the receiver's two CSV layouts locally. Optional positional paths
// refer to copies of the public templates only; this script never uploads.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{once}=require('node:events'),{pathToFileURL}=require('node:url')
const {library,createService}=require('./street-server.cjs')
const {sampleStock}=require('./market-stock.cjs')
const {B,LIB,Shops}=library()
const M=require('../web/street-market-core.js'),S=require('../web/street-market-supply.js')
const root=path.join(__dirname,'..'),paper=path.join(root,'docs','纸质样板')
const lamp=path.join(paper,'桃桃的朱砂红花灯.json')
const kinds=['rebrickable','element']
const headers=['Part,Color,Quantity','Element,Quantity']
const names=['花灯Rebrickable款色.csv','花灯BW元素号.csv']
const sha=s=>createHash('sha256').update(s).digest('hex')
const model=(rows)=>({format:'brick-inquiry/v1',scope:'supply',known:false,total:rows.reduce((n,r)=>n+r.quantity,0),rows})
const packageOf=(lines,mode='full',owned={},stock=null)=>S.build(B,LIB,{...M.plan(lines,mode,owned,stock),pack:{format:'brick-basket/v1',lines}})
const parse=(csv,kind)=>{
 const rows=csv.split('\r\n')
 assert.equal(rows.shift(),headers[kinds.indexOf(kind)]);assert.equal(rows.pop(),'')
 const data=new Map()
 for(const line of rows){
   const cells=line.split(',')
   assert.equal(cells.length,kind==='element'?2:3)
   const n=cells.pop()
   assert(/^[1-9][0-9]*$/.test(n))
   const id=cells.join(',')
   if(kind==='element')assert(/^[1-9]\d{5,6}$/.test(id))
   else assert(/^\d+[a-z]*,(0|[1-9]\d*)$/.test(id))
   assert(!data.has(id))
   data.set(id,Number(n))
 }
 return data
}
function check(list){
 for(const kind of kinds){
   const x=S.partsCSV(B,LIB,list,kind)
   const data=parse(x.text,kind)
   const originals=new Map()
   for(const row of list.rows){
     const k=kind==='element'?row.element_id:LIB.cross[row.id]+','+row.color
     originals.set(k,(originals.get(k)||0)+row.quantity)
   }
   assert.deepEqual(data,originals)
   assert.equal(data.size,x.rows)
   assert.equal([...data.values()].reduce((a,b)=>a+b,0),list.total)
   const normalized=x.text.trimEnd().split('\r\n')
   const sorted=[normalized[0],...normalized.slice(1).reverse()].map(row=>row.split(',').map(v=>'"'+v+'"').join(',')).join('\n')
   for(const raw of [x.text,'\uFEFF'+sorted]){
     assert.deepEqual(S.matchPartsCSV(B,LIB,list,raw),{kind,rows:originals.size,quantity:list.total,merged:list.rows.length-originals.size})
   }
 }
}
function template(args){
 if(args.length)assert.equal(args.length,2,'请按先款色、后元素号的顺序提供两份公开模板。')
 const list=model([{id:'3001',rb_part:'3001',color:4,design_id:'3001',element_id:'300121',quantity:10,supply:10}])
 for(const [i,kind] of kinds.entries()){
   const actual=S.partsCSV(B,LIB,list,kind).text
   assert.equal(sha(actual),['591ff81d0d69963dc5496d0c19cc048c7c13d5a2d16c8b51bff2ec7b4ecd2776','42748ea2771a614520e8306e873cdc41790e1047763ef55b9ec772fd6b0a1a3a'][i])
   if(args[i])assert.deepEqual(Buffer.from(actual),fs.readFileSync(args[i]))
 }
 console.log('两种 Bricks Warehouse 公开 CSV 模板的摘要匹配。'+(args.length?'传入的原始模板逐字节一致。':''))
}
function catalogue(){
 const all=[],rankOne=[]
 for(const [id,rb_part] of Object.entries(LIB.cross))for(const color of B.swatches){
   for(const [rank,element_id] of B.ids(id,color).entries()){
     const row={id,rb_part,color,element_id,design_id:LIB.e.designs[element_id],supply:rank+1,quantity:rank+1}
     all.push(row)
     if(rank===0)rankOne.push(row)
   }
 }
 assert.equal(rankOne.length,787);assert.equal(all.length,1154)
 check(model(rankOne));check(model(all.slice(0,1000)));check(model(all.slice(1000)))
 const merged=S.partsCSV(B,LIB,model(all))
 const data=parse(merged.text,'rebrickable')
 assert.equal(data.size,787)
 assert.equal(merged.merged,367)
 assert(data.has('3023,14'));assert(!data.has('3023b,14'))
 assert(data.has('3068b,0'));assert(data.has('3069b,0'));assert(data.has('3070b,0'))
 assert.throws(()=>S.partsCSV(B,LIB,model(all),'element'),/1,000/)
 assert.throws(()=>S.partsCSV(B,LIB,model(all),'bricklink'),/请选择/)
 assert.throws(()=>S.partsCSV(B,LIB,model(all),['rebrickable']),/请选择/)
 for(const change of [{rb_part:'=HYPERLINK()'},{color:'4'},{id:'123'},{element_id:'0001'},{design_id:'0001'},{quantity:0},{quantity:2}]){
   assert.throws(()=>S.partsCSV(B,LIB,model([{...rankOne[0],...change}])))
 }
 console.log('全目录 787 个配对、1,154 个候选号。验证色号 0、字母后缀、目录映射、同款合并、超限和错号拦截。')
}
function packages(){
 const lines=Shops.list.map((l,i)=>M.packLine(B,{...l,quantity:i===0?2:1}))
 const owned=Object.fromEntries(lines[0].doc.bom.map(r=>[r.element_id,r.qty]))
 const all=packageOf(lines)
 check(all)
 const fill=packageOf(lines,'refill',owned)
 check(fill)
 const raw=new Map()
 for(const {doc} of lines)for(const p of doc.parts){
   const k=LIB.cross[p.id]+','+p.color
   raw.set(k,(raw.get(k)||0)+1)
 }
 assert.deepEqual(parse(S.partsCSV(B,LIB,fill).text,'rebrickable'),raw)
 const stock=new Map(fill.rows.map((r,i)=>[r.element_id,{cents:1,available:i<3?r.supply-1:r.supply}]))
 const missing=S.shortages(packageOf(lines,'refill',owned,stock))
 check(missing)
 assert.equal(missing.total,3)
 const instance=packageOf([{doc:JSON.parse(fs.readFileSync(lamp,'utf8')),quantity:1}])
 assert.equal(instance.total,99);assert.equal(instance.rows.length,40)
 check(instance)
 for(const [i,k] of kinds.entries()){
   const csv=fs.readFileSync(path.join(paper,names[i]),'utf8')
   assert.equal(S.partsCSV(B,LIB,instance,k).text,csv)
   const arr=csv.split('\r\n')
   for(const bad of [csv.replace('Quantity','Qty'),csv.replace(/,\d+\r\n/,',=1+1\r\n'),csv.replace(/,\d+\r\n/,',999\r\n'),
     csv.replace(arr[1],arr[2]),csv.replace(arr[1],'0000,0'),csv.replace(arr[1],''),csv.slice(0,-8),csv+'123,4,1\r\n']){
     assert.throws(()=>S.matchPartsCSV(B,LIB,instance,bad))
   }
   assert.throws(()=>S.matchPartsCSV(B,LIB,missing,csv))
   assert.throws(()=>S.matchPartsCSV(B,LIB,fill,S.partsCSV(B,LIB,all,k).text))
   assert.throws(()=>S.matchPartsCSV(B,LIB,instance,S.pab(instance)))
 }
 console.log('花灯 99 件 40 行、五款跨套、自备抵扣、仅缺件、增删错行和数量篡改均复测。')
}
async function browserTest(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'market-list-demo-'))
 const stockFile=path.join(dir,'stock.csv')
 fs.writeFileSync(stockFile,sampleStock({low:true}))
 const srv=createService({data:dir,stockFile})
 srv.server.listen(0,srv.host)
 await once(srv.server,'listening')
 let browser
 try{
   browser=await require('./postride-paper.cjs').launch()
   const ctx=await browser.newContext({acceptDownloads:true})
   const page=await ctx.newPage(),errors=[]
   page.setDefaultTimeout(12000)
   page.on('pageerror',e=>errors.push(e.message))
   const base=srv.urls()[0]
   await page.route(/^https?:/,r=>{
     if(r.request().url().startsWith(base+'/'))return r.continue()
     errors.push('外部请求');return r.abort()
   })
   const btn=id=>page.locator('[data-do="marketAction:'+id+'"]').click()
   const read=async(key,file)=>{
     const [event]=await Promise.all([page.waitForEvent('filechooser'),btn(key)])
     await event.setFiles(file)
   }
   const dl=async key=>{
     const [file]=await Promise.all([page.waitForEvent('download'),btn(key)])
     const dest=path.join(dir,file.suggestedFilename())
     await file.saveAs(dest)
     return dest
   }
   await page.goto(pathToFileURL(path.join(root,'street.html')).href+'?play=market')
   await read('import',lamp);await btn('accept');await btn('supply')
   await page.locator('#mkPurchase summary').click()
   for(const [i,key] of ['purchaseRb','purchaseElement'].entries()){
     const file=await dl(key)
     assert.deepEqual(fs.readFileSync(file),fs.readFileSync(path.join(paper,names[i])))
     await read('purchaseCheck',file)
     await page.locator('#mkPurchaseCheck').filter({hasText:'逐行相符'}).waitFor()
   }
   await read('purchaseCheck',path.join(paper,'花灯个人用量.csv'))
   await page.locator('#mkPurchaseCheck.mkWarn').waitFor()
   for(const width of [320,375,768,1320]){
     await page.setViewportSize({width,height:814})
     const issue=await page.evaluate(()=>['#pop','#mkPurchase','#mkPurchase .mkTools'].some(sel=>{
       const e=document.querySelector(sel);return e.scrollWidth>e.clientWidth+2
     }))
     assert(!issue,'采购窗口溢出 '+width)
   }
   await page.goto(base+'/street.html?play=market')
   await btn('near0');await btn('supply');await btn('short')
   await page.locator('#mkPurchase summary').click()
   const file=await dl('purchaseRb')
   const baseplate=Shops.list[0].parts[0]
   assert.equal(baseplate.id,'91405')
   assert.equal(fs.readFileSync(file,'utf8'),'Part,Color,Quantity\r\n91405,'+baseplate.color+',1\r\n')
   await read('purchaseCheck',file)
   await page.locator('#mkPurchaseCheck').filter({hasText:'逐行相符'}).waitFor()
   assert.deepEqual(errors,[])
   assert.equal(fs.readdirSync(path.join(dir,'orders')).length,0)
   console.log('桌面与窄屏，离线花灯导入、双 CSV 下载读回、错模板提醒、临时服务只缺 1 块底板。未提交任何订单或联网清单。')
 }finally{
   await browser?.close()
   const wait=once(srv.server,'close')
   srv.server.close();srv.server.closeAllConnections?.();await wait
   fs.rmSync(dir,{recursive:true,force:true})
 }
}
async function main(){
 const args=process.argv.slice(2)
 template(args.filter(s=>s!=='--browser'));catalogue();packages()
 if(args.includes('--browser'))await browserTest()
}
main().catch(err=>{console.error(err);process.exitCode=1})
