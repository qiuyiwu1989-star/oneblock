#!/usr/bin/env node
'use strict'
// Validate a local catalogue and dry-run an inquiry. This script never contacts
// a supplier or uploads a parts list. Optionally compare a saved public page.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto')
const {library}=require('./street-server.cjs'),{createDesk}=require('./fulfillment-core.cjs')
const M=require('../web/street-market-core.js'),S=require('../web/street-market-supply.js')
const {B,LIB,Shops}=library()
const load=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8').trim().split(/\r?\n/).slice(1).map(line=>line.split(','))
const hash=s=>createHash('sha256').update(s).digest('hex')
const copy=x=>JSON.parse(JSON.stringify(x))
function evidence(){
 const existing=load('data/colors/evidence.csv')
 const catalog=new Map(existing.filter(r=>r[5]).map(r=>[r[3],r]))
 const records=new Map(load('scripts/colors/official_checks.csv').map(r=>[r[0],r]))
 assert.equal(records.size,80)
 const count={candidates:0,groups:0,official:0,text:0,mold:0}
 const unique=new Set()
 for(const [id,rb_part] of Object.entries(LIB.cross))for(const color of B.swatches){
   const ids=B.ids(id,color)
   if(!ids.length)continue
   count.groups++
   ids.forEach((element_id,index)=>{
     const x=S.identify(B,LIB,{id,rb_part,color,element_id,design_id:LIB.e.designs[element_id]})
     assert.ok(!unique.has(element_id));unique.add(element_id)
     count.candidates++
     const r=catalog.get(element_id)
     assert.deepEqual(r.slice(0,6),[rb_part,String(color),x.color_name,element_id,x.design_id,String(index+1)])
     assert.ok(Number(r[6])>0)
     if(x.check_mold&&!index)count.mold++
     const proof=records.get(element_id)
     if(!proof){assert.equal(x.evidence,'community');assert.equal(x.evidence_url,'');return}
     count.official++
     assert.equal(proof[1],rb_part);assert.equal(proof[2],String(color))
     assert.equal(proof[4],x.evidence_url)
     assert.equal(url(x.evidence_url),true)
     if(proof[3]==='text_and_image'){
       assert.equal(x.evidence,'official_text_image')
       count.text++
     }else assert.equal(x.evidence,'official_image')
   })
 }
 assert.deepEqual(count,{candidates:1154,groups:787,official:79,text:9,mold:18})
 function url(s){
   const u=new URL(s)
   return u.protocol==='https:'&&['www.lego.com','assets.education.lego.com'].includes(u.hostname)&&/^#page=\d+$/.test(u.hash)
 }
 return count
}
function templates(file){
 // Check the exact published examples, including string identifier, field order,
 // separators and whitespace. Re-encode only 2 elementary numeric test rows.
 const entries=[['300321',18],['300121',999]]
 const pairs={format:'brick-inquiry/v1',scope:'supply',ref:'personal',total:1017,rows:entries.map(([element_id,quantity])=>({element_id,quantity,supply:quantity}))}
 const digests={csv:'e182619ac6cd97fab5d4cb17d5ed691e186f51d7c1f1fe7a87285dc8615ffbe9',json:'cf2666ae4b2230b9fb4d1fa192e14562a77dcd0a362e3ed6f93689d0717ba39a'}
 for(const ext of ['csv','json']){
   const text=S.pab(pairs,ext)
   assert.equal(hash(text),digests[ext])
   if(file){
     const page=fs.readFileSync(file,'utf8')
     const links=[...page.matchAll(/href="data:[^,]+,([^"]+)" download="list-template\.(csv|json)"/g)]
     const href=links.find(link=>link[2]===ext)
     assert.ok(href,'官方公开页面中找不到 '+ext+' 模板，请人工检查格式。')
     assert.equal(decodeURIComponent(href[1]),text)
   }
 }
 const many={...pairs,total:200,rows:Array.from({length:200},(_,i)=>({element_id:String(400000+i),quantity:1,supply:1}))}
 assert.equal(JSON.parse(S.pab(many,'json')).length,200)
 many.rows.push({...many.rows[0],element_id:'500000'});many.total++
 assert.throws(()=>S.pab(many),/200/)
 assert.throws(()=>S.pab({...pairs,total:1018,rows:[pairs.rows[0],{...pairs.rows[1],quantity:1000,supply:1000}]}),/999/)
 assert.throws(()=>S.pab({...pairs,total:36,rows:[pairs.rows[0],pairs.rows[0]]}),/重复/)
 assert.throws(()=>S.pab({...pairs,ref:'batch-cccccccccccccccc'}),/个人/)
}
function basket(){
 const lines=Shops.list.map((d,i)=>M.packLine(B,{...d,quantity:i===0?2:1}))
 const make=(lines,mode,own,stock)=>({...M.plan(lines,mode,own,stock),pack:{format:'brick-basket/v1',lines}})
 const count=[20,13,14,16,12],molds=[0,0,4,1,1]
 for(const [i,line] of lines.entries()){
   const q=make([line]),list=S.build(B,LIB,q)
   assert.equal(list.total,line.doc.parts.length*line.quantity)
   assert.equal(list.rows.filter(r=>r.evidence_url).length,count[i])
   assert.equal(list.rows.filter(r=>r.check_mold).length,molds[i])
   assert.throws(()=>S.shortages(list))
 }
 const owned=Object.fromEntries(lines[0].doc.bom.map(r=>[r.element_id,r.qty]))
 const q=make(lines,'refill',owned)
 const expected=make(lines.map(l=>({...l,quantity:1})))
 const list=S.build(B,LIB,q)
 assert.equal(list.self,lines[0].doc.parts.length)
 assert.deepEqual(list.rows.map(r=>[r.element_id,r.quantity]),expected.items.map(r=>[r.element_id,r.need]))
 const stock=new Map(q.items.map((r,i)=>[r.element_id,{cents:35,available:i===0||i===1?r.supply-1:r.supply}]))
 const x=make(lines,'refill',owned,stock)
 const missing=S.shortages(S.build(B,LIB,x))
 assert.equal(missing.total,2);assert.equal(missing.rows.length,2)
 assert.deepEqual(JSON.parse(S.pab(missing,'json')).map(r=>r.quantity),[1,1])
 const allOwned=Object.fromEntries(q.items.map(r=>[r.element_id,r.need]))
 assert.throws(()=>S.build(B,LIB,make(lines,'refill',allOwned)),/全部自备/)
 for(const edit of [
   o=>o.items.pop(),o=>o.items[1].supply++,o=>o.items[1].short++,o=>o.items[1].design_id='1',
   o=>o.items[0].element_id=o.items[1].element_id,o=>o.pack.lines[0].doc.revision='abc',
   o=>o.pack.lines[0].doc.bom[0].qty++,o=>o.pack.lines[0].doc.bom[0].rb_part='1',
   o=>o.pack.lines[1].doc.bom[0].element_id='00000',o=>o.pack.lines[1].doc.bom[0].design_id='2',
   o=>o.pack.lines[1].doc.bom[0].color=300,o=>o.self_count++,o=>o.pack.lines[0].quantity++
 ]){
   const broken=copy(x);edit(broken);assert.throws(()=>S.build(B,LIB,broken))
 }
 const unsafe=copy(list);unsafe.rows[0].shape='=1+1'
 assert.throws(()=>S.sheet(unsafe))
}
function lantern(){
 const base=path.join(__dirname,'../docs/纸质样板')
 const read=file=>fs.readFileSync(path.join(base,file),'utf8')
 const doc=JSON.parse(read('桃桃的朱砂红花灯.json')),lines=[{doc,quantity:1}]
 const list=S.build(B,LIB,{...M.plan(lines),pack:{format:'brick-basket/v1',lines}})
 assert.equal(doc.revision,'7a0637c7')
 assert.equal(list.total,99);assert.equal(list.rows.length,40)
 assert.equal(list.rows.filter(r=>r.evidence_url).length,11)
 assert.equal(list.rows.filter(r=>r.evidence_url).reduce((n,r)=>n+r.quantity,0),30)
 assert.deepEqual(list.rows.filter(r=>r.check_mold).map(r=>[r.element_id,r.design_id,r.quantity]),[['6089263','93888',2]])
 assert.equal(S.sheet(list),read('花灯逐项询价.csv'))
 assert.equal(S.pab(list),read('花灯个人用量.csv'))
 assert.equal(S.pab(list,'json'),read('花灯个人用量.json'))
}
function vendor(){
 const d=createDesk()
 try{
   const id=d.queue().find(r=>r.basket&&r.self).id
   let v=d.act({op:'view',id})
   const op=(op,extra={})=>d.act({id,op,index:v.index,stamp:v.stamp,version:v.version,...extra})
   const {inquiry:list,rows}=op('quoteView')
   assert.equal(list.total,12);assert.equal(list.self,1)
   assert.equal(list.rows.length,rows.length)
   const csv=S.sheet(list),[header,...body]=csv.trimEnd().split('\r\n')
   assert.ok(!csv.includes(id)&&!csv.includes(v.meta.buyer)&&!csv.includes('receipt')&&!csv.includes('quote_id'))
   const lines=body.map((line,i)=>{
     const values=line.split(',')
     values[3]=String(25+i);values[4]=values[2]
     return values.join(',')
   })
   const fill=data=>'\uFEFF'+header+'\n'+data.join('\n')+'\n'
   const response=fill(lines.slice().reverse())
   const expected=rows.map((r,i)=>[r.element,25+i,r.need])
   assert.deepEqual(S.parse(list,response),expected)
   assert.deepEqual(S.parse(list,fill(lines.map(s=>s.split(',').map(x=>'"'+x+'"').join(',')))),expected)
   for(const [key,val] of [[0,'batch-1111111111111111'],[1,'1234'],[2,'0'],[3,'0.25'],[3,'=100'],[4,'-1'],[4,'1.5'],[5,'12'],[7,'99'],[8,'Wrong'],[11,'<test>']]){
     const changed=lines[0].split(',');changed[key]=val
     assert.throws(()=>S.parse(list,fill([changed.join(','),...lines.slice(1)])))
   }
   assert.throws(()=>S.parse(list,csv));assert.throws(()=>S.parse(list,fill(lines.slice(1))))
   assert.throws(()=>S.parse(list,fill([lines[1],...lines.slice(1)])))
   const draft={after:null,reason:'按询价回填',minutes:60,prices:S.parse(list,response)}
   const {preview}=op('quotePreview',{draft})
   assert.equal(preview.short_count,0)
   v=op('quotePublish',{draft,check:preview.check,code:id.slice(-4),confirm:true})
   assert.equal(op('quoteView').inquiry,null)
   const reply={offer_id:op('quoteView').history[0].id,action:'return',reason:'请重新询价'}
   v=op('trialReply',{reply})
   const next=op('quoteView').inquiry
   assert.notEqual(next.ref,list.ref)
   assert.throws(()=>S.parse(next,response),/本单本轮/)
 }finally{d.dispose()}
}
const data=evidence()
templates(process.argv[2]);basket();lantern();vendor()
console.log('通过采购核对。'+data.groups+' 种配色、'+data.candidates+' 个候选号、'+data.official+' 个官方抽核记录。个人模板、用量、超限、跨单回填和拒绝错号均通过。')
