'use strict'
// Generate a detached count from the server-rebuilt plan only. Buyer fields,
// free-text labels, prices, locations, receipts and pick events stay behind.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {createHash}=require('node:crypto')
const Core=require('../web/fulfillment/recount-core.js')
function buildPlan(doc,{B,LIB}){
 const {q}=doc,sku=new Map()
 const bags=doc.bags.map(b=>{
   const {revision}=q.pack.lines[b.line-1].doc
   assert.match(revision,/^[a-f0-9]{8}$/)
   const target=b.rows.map(r=>{
     const code=String(r.element_id)
     const t=B.types[r.id]
     assert(B.swatches.includes(r.color)&&B.ids(r.id,r.color).includes(code))
     const part={code,id:t.id,w:t.w,l:t.l,plates:t.plates,stud:t.family!=='Tile',
       color:r.color,hex:LIB.e.colors[r.color].hex,title:B.colors[r.color]+' '+B.names[t.family]+' '+t.w+'×'+t.l}
     if(sku.has(code))assert.deepEqual(part,sku.get(code))
     sku.set(code,part)
     return [code,r.need]
   })
   return {id:b.id,revision,target}
 })
 const catalog=Array.from(sku.values()).sort((a,b)=>Number(a.code)-Number(b.code))
 const serial=createHash('sha256').update(JSON.stringify([doc.meta.id,q.quote_id,q.offer_id||'',bags,catalog])).digest('hex')
 const plan={format:'brick-recount-plan/v1',batch:serial.slice(0,20).toUpperCase(),bags,catalog,total:q.supply_count,self:q.self_count}
 Core.create(plan)
 return plan
}
function render(plan){
 const base=path.join(__dirname,'..','web','fulfillment')
 const src=name=>fs.readFileSync(path.join(base,name),'utf8')
 const data=JSON.stringify(plan).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
 const js=[src('recount-core.js'),src('recount.js')].join('\n')
 assert(!/<\/script/i.test(js))
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'+
   '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;;style-src &#39;unsafe-inline&#39;;script-src &#39;unsafe-inline&#39;;base-uri &#39;none&#39;;form-action &#39;none&#39;;connect-src &#39;none&#39;;img-src data:">'+
   '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer">'+
   '<title>分袋复核台 · '+plan.batch+'</title><link rel="icon" href="data:,"><style>'+src('recount.css')+'</style></head>'+
   '<body><div id="app"></div><dialog id="confirm"></dialog><div id="notice" role="status"></div><div id="paper"></div>'+
   '<input type="file" accept=".json,application/json" hidden id="file"><noscript>请在允许本机脚本的浏览器里打开复核台。</noscript>'+
   '<script type="application/json" id="plan">'+data+'</script><script>'+js+'</script></body></html>'
}
module.exports={buildPlan,render}
