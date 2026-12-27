'use strict'
// Warehouse rehearsal for frozen street orders. Never reserves, decrements or ships.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {randomBytes,createHash}=require('node:crypto')
const {library}=require('./street-server.cjs')
const {price}=require('../web/street-api.js')
const M=require('../web/street-market-core.js')
const O=require('./fulfillment-offer.cjs')
const Supply=require('../web/street-market-supply.js')
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex')
const secret=()=>randomBytes(24).toString('hex')
const ok=(condition,message,code=400)=>{if(!condition)throw Object.assign(Error(message),{status:code})}
const validId=id=>typeof id==='string'&&/^BS-\d{8}-[A-F0-9]{16}$/.test(id)
const now=()=>new Date().toISOString()
const pad=n=>String(n).padStart(2,'0')
const bagId=r=>[pad(r.line),pad(r.copy),String(r.step).padStart(3,'0')].join('-')
const wanted=(v,keys)=>Object.fromEntries(keys.map(k=>[k,v[k]]))
const sum=(list,fn)=>list.reduce((n,x)=>n+fn(x),0)
const fresh=stamp=>({stamp,version:0,counts:{},closed:{},issue:null,discrepancies:0,events:[]})
function regular(file){
 const info=fs.lstatSync(file)
 ok(info.isFile()&&info.nlink===1&&info.size<=24*1024*1024,'只支持单一常规文件，大小需在 24 MB 内。')
 return JSON.parse(fs.readFileSync(file,'utf8'))
}
function atomic(file,value){
 const tmp=file+'.'+randomBytes(8).toString('hex')+'.tmp'
 const fd=fs.openSync(tmp,'wx',0o600)
 try{
   try{fs.writeFileSync(fd,JSON.stringify(value));fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
   fs.renameSync(tmp,file)
 }catch(e){fs.rmSync(tmp,{force:true});throw e}
}
function demo(data,{B,Shops}){
 const orders=path.join(data,'orders')
 fs.mkdirSync(orders,{recursive:true,mode:0o700})
 const brick=(id,color,x,z,y,r=0)=>({id:String(id),color,x,y,z,r})
 const small={name:'晴空长椅',parts:[...Shops.blank(),brick(3003,70,5,7,1),brick(3003,70,9,7,1),brick(3010,14,5,7,4),brick(3004,14,9,7,4),brick(3004,14,5,8,4),brick(3010,14,7,8,4),brick(3010,1,6,7,7)]}
 const lamp={name:'星灯路牌',parts:[...Shops.blank(),brick(3003,1,7,7,1),brick(3003,1,7,7,4),brick(3003,14,7,7,7),brick(3020,4,6,7,10)]}
 const roomId=secret().slice(0,16)
 const write=(i,q,pack,key,name,version,buyer)=>{
   const created_at=new Date(Date.now()-i*60000).toISOString()
   const order_id='BS-'+created_at.slice(0,10).replaceAll('-','')+'-'+randomBytes(8).toString('hex').toUpperCase()
   const order={...q,quote_id:hash(q),buyer,status:'PENDING_REVIEW',created_at,order_id,roomId,key,name,version,pack,receipt:secret(),replay:hash(secret())}
   atomic(path.join(orders,order_id+'.json'),order)
 }
 function single(i,design,buyer){
   const pack=M.packLine(B,{...design,key:'0',roomId}).doc
   const q={...price(pack),roomId,key:'0',version:1,name:design.name,review_overhang_count:pack.review_overhang_count}
   write(i,q,pack,'0',design.name,1,buyer)
 }
 function basket(i,designs,mode,owner,name,buyer){
   const lines=designs.map((l,key)=>M.packLine(B,{...l,key:String(key),at:{x:0,z:0},version:1,roomId,ticket:hash(l)}))
   const stock=new Map(M.plan(lines).items.map((r,j)=>[r.element_id,{cents:30+j%6*10,available:r.need*2,bin:'D'+pad(1+Math.floor(j/10))+'-'+pad(1+j%10)}]))
   const q=M.plan(lines,mode,owner,stock)
   write(i,q,{format:'brick-basket/v1',lines},'basket',name,hash(q).slice(0,12),buyer)
 }
 const base=B.ids(Shops.blank()[0].id,Shops.blank()[0].color)[0]
 basket(1,[small,lamp],'refill',{[base]:1},'晴空长椅与星灯路牌','一禾')
 single(2,lamp,'小澄')
 basket(3,Shops.list.slice(0,2),'full',{},'咖啡与花房街角','星野')
}
function verifyDoc(doc,B){
 ok(doc?.format==='brick-world/v1'&&typeof doc.name==='string'&&doc.name.length<=120,'图纸格式不受支持。')
 ok(Array.isArray(doc.parts)&&doc.parts.length&&doc.parts.length<=2500&&doc.parts.every(p=>p&&Object.hasOwn(B.types,p.id)),'积木数据有误。')
 const expected=B.pack(0,0,doc.parts)
 ok(doc.revision===expected.revision&&hash(doc.steps)===hash(expected.steps),'图纸版本或拼装步骤不一致。')
 ok(Array.isArray(doc.bom)&&doc.bom.length===expected.bom.length,'清单行数与图纸不一致。')
 const counts=new Map(expected.bom.map(p=>[p.id+'_'+p.color,p.qty]))
 for(const r of doc.bom){
   const key=r.id+'_'+r.color
   ok(counts.get(key)===r.qty&&Number.isInteger(r.qty)&&typeof r.element_id==='string'&&/^\d{1,14}$/.test(r.element_id)&&
     B.ids(r.id,r.color).includes(r.element_id),'清单、颜色或元素号与图纸不一致。')
   counts.delete(key)
 }
 ok(!counts.size,'装配清单遗漏了零件。')
}
// Legacy shipping was charged per set. Recheck that original arithmetic; keep
// inventory and locations unavailable when they were not frozen in the old pack.
function singleQuote(order,B){
 const {pack:doc,quantity,items,roomId,key,version,name,review_overhang_count}=order
 verifyDoc(doc,B)
 ok(name===doc.name,'单品图纸名称不符。')
 const lookup=new Map()
 for(const p of items)lookup.set(String(p.element_id),{cents:p.unit_cents,available:Number.MAX_SAFE_INTEGER})
 const old={...price(doc,quantity,order.inventory==='csv'?lookup:null),roomId,key,version,name,review_overhang_count}
 ok(hash(old)===order.quote_id&&hash(wanted(order,Object.keys(old)))===order.quote_id,'单品单价、套数或合计与原报价不一致。')
 const rows=new Map()
 for(const r of old.items){
   const id=String(r.element_id)
   const row=rows.get(id)||{id:r.id,color:r.color,element_id:id,unit_cents:r.unit_cents,bin:null,available:null,short:0,self:0,supply:0,need:0,subtotal_cents:0}
   row.need+=r.total_qty;row.supply+=r.total_qty;row.subtotal_cents+=r.subtotal_cents
   rows.set(id,row)
 }
 const total=doc.parts.length*quantity,bags=doc.steps.length*quantity
 const line={doc,quantity,key,version,roomId}
 return {quantity,mode:'full',items:[...rows.values()],inventory:'legacy',part_count:total,self_count:0,supply_count:total,short_count:0,
   fees:{bags,parts_cents:old.unit_parts_cents*quantity},lines:[{key,version,name,revision:doc.revision,quantity,need:total,supply:total,self:0,bags}],
   pack:{format:'brick-basket/v1',lines:[line]},total_cents:old.total_cents,review_overhang_count:doc.review_overhang_count*quantity}
}
function basketQuote(order,B){
 const {pack,items,mode,inventory}=order
 ok(pack?.format==='brick-basket/v1'&&Array.isArray(pack.lines),'缺少完整合单图纸。')
 M.checkBasket(pack.lines)
 for(const {doc} of pack.lines)verifyDoc(doc,B)
 const owned=Object.fromEntries(items.filter(r=>r.self).map(r=>[r.element_id,r.self]))
 const stock=inventory==='csv'?new Map(items.filter(r=>r.unit_cents!=null).map(r=>[r.element_id,{available:r.available,cents:r.unit_cents,bin:r.bin}])):null
 const q=M.plan(pack.lines,mode,owned,stock)
 ok(q.ready&&hash(q)===order.quote_id&&hash(wanted(order,Object.keys(q)))===order.quote_id,'合单用量、自备件、库存或总价与原报价不一致。')
 return {...q,pack}
}
function normalize(order,id,B,clock=Date.now){
 ok(validId(id)&&order.order_id===id&&O.statuses.includes(order.status),'单号或审核状态异常。')
 ok(typeof order.name==='string'&&typeof order.buyer==='string'&&typeof order.created_at==='string'&&Number.isFinite(Date.parse(order.created_at)),'订单摘要有误。')
 ok(['demo','csv'].includes(order.inventory)&&Number.isSafeInteger(order.total_cents)&&order.total_cents>=0,'单价或库存来源不明。')
 const basket=order.format==='brick-market/v1'
 const q=basket?basketQuote(order,B):singleQuote(order,B)
 Object.assign(q,{order_id:id,quote_id:order.quote_id,status:order.status})
 const stamp=hash([id,order.quote_id,q.pack,order.buyer])
 const offer=O.verify(order,stamp)
 if(offer?.reply?.action==='accept')Object.assign(q,M.reprice(order,offer.prices),{offer_id:offer.id})
 const goods=new Map(q.items.map(r=>[r.element_id,r]))
 const bags=[]
 for(const r of M.picking(q.pack.lines,q)){
   if(!r.supply)continue
   const id=bagId(r)
   if(bags.at(-1)?.id!==id)bags.push({id,line:r.line,copy:r.copy,step:r.step,rows:[],need:0})
   const bag=bags.at(-1),row=goods.get(r.element_id)
   ok(row&&!r.short&&Number.isSafeInteger(row.unit_cents)&&row.unit_cents>=0,'供货件缺少单价或可用数量。')
   const t=B.types[row.id]
   bag.rows.push({element_id:r.element_id,need:r.supply,id:row.id,bin:row.bin,w:t.w,l:t.l,family:t.family,
     color:row.color,title:B.colors[row.color]+' '+B.names[t.family]+' '+t.w+'×'+t.l,part_indices:r.part_indices.slice(r.self)})
   bag.need+=r.supply
 }
 ok(bags.length>0&&q.fees.bags===bags.length&&sum(bags,b=>b.need)===q.supply_count,'分袋计划与供货总数不匹配。')
 const meta={id,name:order.name,created_at:order.created_at,buyer:order.buyer,status:order.status,basket,mode:q.mode,quantity:q.quantity,
   total_cents:q.total_cents,parts_cents:q.fees.parts_cents,inventory:q.inventory,supply:q.supply_count,self:q.self_count,bag_count:bags.length,weak:q.review_overhang_count,
   ...O.availability(order,clock())}
 return {q,bags,stamp,meta}
}
function validateProgress(doc,p){
 const {stamp,bags}=doc
 ok(p.stamp===stamp&&Number.isSafeInteger(p.version)&&p.version>=0&&p.counts&&p.closed&&Array.isArray(p.events),'订单快照已变化或进度文件有误，已停止拣件。')
 let picked=0,closed=0
 const ids=new Set()
 const scores=bags.map(b=>{
   ids.add(b.id)
   const counts=p.counts[b.id]||{}
   ok(Object.keys(counts).every(k=>b.rows.some(r=>r.element_id===k)),'进度含错误元素号。')
   const count=sum(b.rows,r=>{
     const n=counts[r.element_id]??0
     ok(Number.isInteger(n)&&n>=0&&n<=r.need,'进度里的积木数量异常。')
     return n
   })
   const sealed=p.closed[b.id]===true
   ok(!sealed||count===b.need,'已核对袋的件数不匹配。')
   if(sealed)closed++
   picked+=count
   return {id:b.id,count,sealed,need:b.need}
 })
 ok([...Object.keys(p.counts),...Object.keys(p.closed)].every(k=>ids.has(k)),'进度含未登记的袋号。')
 return {scores,picked,closed}
}
function offeredRows(order,B){
 return order.items.filter(r=>r.supply).map(r=>{
   const t=B.types[r.id]
   return {element:r.element_id,title:B.colors[r.color]+' '+B.names[t.family]+' '+t.w+'×'+t.l,
     bin:r.bin,need:r.supply,cents:r.unit_cents,available:r.available}
 })
}
// Only canonical quantities and offer history are exported. The receipt,
// request id, snapshots, contact fields and source room remain on the host.
function audit(order,doc,B){
 ok(doc.meta.basket&&order.offers?.length,'此合单还没有核价记录。')
 return {format:'brick-vendor-audit/v1',dry_run:true,id:order.order_id,quote_id:order.quote_id,
   original_cents:order.total_cents,fees:order.fees,rows:offeredRows(order,B),
   designs:doc.q.lines.map(r=>wanted(r,['name','revision','quantity','self','supply','bags'])),offers:order.offers}
}
function readAudit(data,id){
 ok(validId(id)&&typeof data==='string'&&data.trim(),'需要有效的原合单号与明确的数据目录。')
 const orders=path.join(fs.realpathSync(data),'orders')
 ok(fs.lstatSync(orders).isDirectory()&&fs.realpathSync(orders)===orders,'需要无符号链接的订单目录。')
 const order=regular(path.join(orders,id+'.json')),{B}=library()
 return audit(order,normalize(order,id,B),B)
}
function createDesk({data,clock=Date.now,paired=false}={}){
 const lib=library(),{B,LIB}=lib
 const sandbox=data===undefined
 if(sandbox){data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-fulfillment-'));demo(data,lib)}
 else ok(typeof data==='string'&&data.trim(),'请输入合适的独立资料目录。')
 data=fs.realpathSync(data)
 const orders=path.join(data,'orders'),progress=path.join(data,'fulfillment-progress')
 const directory=d=>{ok(fs.lstatSync(d).isDirectory()&&fs.realpathSync(d)===d,'请选择无符号链接的订单目录。')}
 directory(orders)
 if(!fs.existsSync(progress))fs.mkdirSync(progress,{mode:0o700})
 directory(progress)
 const orderFile=id=>path.join(orders,id+'.json')
 const progressFile=id=>path.join(progress,id+'.json')
 function load(id){
   ok(validId(id),'单号无效。')
   directory(orders);directory(progress)
   ok(fs.existsSync(orderFile(id)),'找不到这份订单。',404)
   const order=regular(orderFile(id)),doc=normalize(order,id,B,clock)
   // A paired tutorial uses the real receipt path from its own second
   // process. Keep the existing sandbox and standalone desk behaviour intact.
   if(paired&&doc.meta.basket&&doc.meta.stage==='PENDING_REVIEW'){
     doc.meta.canPick=false;doc.meta.stage='AWAITING_PRICE'
   }
   const p=fs.existsSync(progressFile(id))?regular(progressFile(id)):fresh(doc.stamp)
   return {order,doc,p,...validateProgress(doc,p)}
 }
 function brief({doc,p,picked,closed}){
   return {...doc.meta,picked,closed,issue:!!p.issue,discrepancies:p.discrepancies}
 }
 function queue(){
   directory(orders)
   return fs.readdirSync(orders).filter(f=>f.endsWith('.json')&&validId(f.slice(0,-5))).map(f=>{
     const id=f.slice(0,-5)
     try{return brief(load(id))}catch(e){return {id,error:e.status?e.message:'无法复核订单文件，请检查格式、价格和图纸。'}}
   }).sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||'')))
 }
 function selected(state,index){
   const {doc,p,scores}=state
   if(index==null)index=next(scores,-1)
   ok(Number.isInteger(index)&&index>=0&&index<scores.length,'无效袋序号。')
   const b=doc.bags[index]
   const rows=b.rows.map(r=>({...r,hex:LIB.e.colors[r.color]?.hex||'#888888',picked:p.counts[b.id]?.[r.element_id]||0}))
   const start=Math.max(0,Math.min(scores.length-9,index-4))
   const lines=doc.q.lines.map(r=>wanted(r,['name','revision','quantity','self','supply','bags']))
   return {meta:brief(state),lines,index,start,strip:scores.slice(start,start+9),bag:{...b,...scores[index],rows},
     issue:p.issue,events:p.events.slice(-12).reverse(),version:p.version,stamp:O.stamp(state.order,doc.stamp)}
 }
 function next(scores,i){
   const n=scores.findIndex((s,k)=>k>i&&!s.sealed)
   return n>=0?n:Math.max(0,scores.findIndex(s=>!s.sealed))
 }
 function act(x){
   ok(x&&typeof x==='object'&&!Array.isArray(x),'请提供配货动作。')
   ok(validId(x.id),'单号无效。')
   if(['view','simulation','quotePreview','quoteView','quoteAudit','export'].includes(x.op))return perform(x)
   directory(orders)
   return O.locked(orderFile(x.id),()=>perform(x))
 }
 function perform(x){
   const state=load(x.id),{order,doc,p,scores}=state
   if(x.op==='view')return selected(state,x.index)
   const current=x.stamp===O.stamp(order,doc.stamp)&&x.version===p.version
   if(['quotePublish','trialReply'].includes(x.op)){
     ok(doc.meta.basket,'单品请按原流程复核。')
     ok(x.op!=='trialReply'||sandbox,'只有隔离样单可以模拟买家答复。',403)
     const before=hash(order)
     const changed=x.op==='quotePublish'?O.publish(order,doc.stamp,x,clock()):O.answer(order,x.reply,clock())
     if(changed){
       ok(current&&before===hash(regular(orderFile(x.id))),'核价或进度已经变化，请刷新。',409)
       O.verify(order,doc.stamp)
       atomic(orderFile(x.id),order)
     }
     return selected(load(x.id),scores[x.index]?x.index:undefined)
   }
   ok(current,'进度已发生变化。请刷新并核对最新袋号。',409)
   if(x.op==='quoteAudit')return audit(order,doc,B)
   if(x.op==='quoteView'||x.op==='quotePreview'){
     ok(doc.meta.basket,'单品请按原流程复核。')
     const rows=offeredRows(order,B)
     const preview=x.op==='quotePreview'?O.check(order,doc.stamp,x.draft,clock()):null
     let inquiry=null,inquiryError=''
     if(!preview&&doc.meta.canQuote){
       try{
         inquiry=Supply.build(B,LIB,order,'batch-'+O.stamp(order,doc.stamp).slice(0,16))
         ok(rows.length===inquiry.rows.length&&rows.every((r,i)=>r.element===inquiry.rows[i].element_id&&
           r.need===inquiry.rows[i].quantity),'询价范围与原单不一致。')
       }catch(e){inquiry=null;inquiryError=e.message}
     }
     return {meta:brief(state),rows,history:order.offers||[],preview,fees:order.fees,sandbox,inquiry,inquiryError}
   }
   if(x.op==='simulation'){
     const parts=Object.create(null)
     // Simulate the complete frozen supply route in manual order. No live
     // position, device endpoint, state mutation or warehouse credentials.
     const bags=doc.bags.map(b=>{
       const pieces=[]
       for(const r of b.rows){
         parts[r.element_id]={...wanted(r,['element_id','title','bin','w','l','family','id']),hex:LIB.e.colors[r.color].hex}
         for(const index of r.part_indices)pieces.push([r.element_id,index])
       }
       return {id:b.id,line:b.line,copy:b.copy,step:b.step,pieces}
     })
     return {simulation:true,name:doc.meta.name,lines:doc.q.lines.map(l=>l.name),parts,bags,total:doc.meta.supply,self:doc.meta.self}
   }
   if(x.op==='export'){
     ok(doc.meta.stage!=='AWAITING_PRICE'&&(!order.offers||doc.q.offer_id),'请等买家同意报价后再导出配货计划。',409)
     return output(state,x.format,lib)
   }
   ok(doc.meta.canPick,'本轮报价待处理或订单已结束，暂不能拣件。请刷新列表。',409)
   ok(Number.isInteger(x.index)&&scores[x.index],'无效袋序号。')
   const bag=doc.bags[x.index],score=scores[x.index],id=bag.id
   const note=message=>p.events.push({time:now(),bag:id,message})
   let move=x.index
   if(x.op==='review'){
     ok(x.code===x.id.slice(-4)&&x.confirm===true,'请核对并输入单号最后四位。')
     ok(['REVIEWED','DECLINED'].includes(x.status),'核对动作无效。')
     if(x.status==='REVIEWED'){
       ok(state.closed===scores.length&&state.picked===doc.q.supply_count&&!p.issue,'还需完成全部分袋和差异复核。')
       note('整单已核对，未触发发货')
     }else{
       ok(typeof x.reason==='string'&&x.reason.trim().length>=2&&x.reason.trim().length<=80&&!/[\x00-\x1F<>]/.test(x.reason),'请填写 2 至 80 字的原因。')
       note('未受理 · '+x.reason.trim())
     }
     // Use the same one-way transition as street-server --review. Check the
     // frozen file again, then touch only its state and timestamp.
     ok(hash(regular(orderFile(x.id)))===hash(order),'订单已变化，请重新核对。',409)
     order.status=x.status;order.reviewed_at=now()
     atomic(orderFile(x.id),order)
   }else if(x.op==='resolve'){
     ok(p.issue&&p.issue.bag===id,'请回到差异所在袋复核。')
     note('已人工排查 '+p.issue.code+'，不计入本袋');p.issue=null
   }else if(x.op==='reopen'){
     ok(score.sealed&&!p.issue,'只有已核对的袋可以重新打开。')
     delete p.closed[id];note('重新打开核对')
   }else{
     ok(!score.sealed,'本袋已核对，需要先重新打开。')
     ok(!p.issue,'请先排查记录中的差异。')
     if(x.op==='seal'){
       ok(score.count===bag.need,'当前袋尚未齐件。')
       p.closed[id]=true;note('本袋核对通过 · '+bag.need+' 件')
       move=next(scores,x.index)
       if(state.closed+1===scores.length)move=x.index
     }else{
       ok(['scan','remove'].includes(x.op)&&typeof x.code==='string'&&/^\d{1,14}$/.test(x.code),'请输入 1 至 14 位数字元素号。')
       const row=bag.rows.find(r=>r.element_id===x.code)
       const counts=p.counts[id]??=(Object.create(null))
       const n=counts[x.code]||0
       if(x.op==='remove'){
         ok(row&&n>0,'这件尚未拣入。')
         counts[x.code]=n-1;note('移出 1 件 · '+x.code)
       }else if(!row||n>=row.need){
         const other=doc.bags.findIndex((b,i)=>i!==x.index&&!scores[i].sealed&&b.rows.some(r=>r.element_id===x.code&&(p.counts[b.id]?.[x.code]||0)<r.need))
         const reason=!row?'不属于本袋':'已达到本袋需求量'
         p.issue={index:x.index,bag:id,code:x.code,reason,other:other>=0?doc.bags[other].id:null}
         p.discrepancies++;note('拦截 '+x.code+' · '+reason)
       }else{
         counts[x.code]=n+1;note('拣入 1 件 · '+x.code)
       }
     }
   }
   p.version++;p.events=p.events.slice(-100)
   validateProgress(doc,p)
   atomic(progressFile(x.id),p)
   return selected(load(x.id),move)
 }
 return {sandbox,queue,act,dispose(){if(sandbox)fs.rmSync(data,{recursive:true,force:true})}}
}
function output(state,format,{B,LIB}){
 const {doc,p,picked,closed,scores}=state,{q,bags}=doc
 if(format==='recount'){
   ok(doc.meta.status!=='DECLINED','未受理的订单不能创建复核台。',409)
   const {buildPlan,render}=require('./fulfillment-recount.cjs')
   const plan=buildPlan(doc,{B,LIB})
   return {text:render(plan),batch:plan.batch}
 }
 if(format==='sheet'||format==='labels'){
   let text=M.sheets(q,B,LIB,{labels:format==='labels'})
   if(q.inventory==='legacy')text=text.replaceAll('库存表核对通过，尚未预留','单品原单，需线下核对库存')
   text=text.replace('</header>','<p>模拟已拣 '+picked+' / '+q.supply_count+' 件　已核对 '+closed+' / '+bags.length+' 袋　'+(p.issue?'有待排查差异':'无待排查差异')+'</p></header>')
   return {text}
 }
 if(format==='csv'){
   const rows=['bag,line,copy,step,element_id,expected,picked,remaining,sealed,bin,part_indices_zero_based']
   bags.forEach((b,i)=>b.rows.forEach(r=>{
     const n=p.counts[b.id]?.[r.element_id]||0
     const bin=r.bin&&/^[\p{L}\p{N}][\p{L}\p{N}_.-]{0,31}$/u.test(r.bin)?r.bin:''
     rows.push([b.id,b.line,b.copy,b.step,r.element_id,r.need,n,r.need-n,scores[i].sealed?1:0,bin,r.part_indices.join('|')].join(','))
   }))
   return {text:'\uFEFF'+rows.join('\r\n')+'\r\n'}
 }
 ok(format==='json','未知导出格式。')
 return {text:JSON.stringify({format:'brick-check/v1',dry_run:true,allocation:M.allocation(q),picked,closed,counts:p.counts,
   ...(state.order.offers?{offers:state.order.offers,original_cents:state.order.total_cents,active_cents:q.total_cents}:{}),
   sealed:p.closed,unresolved:p.issue,discrepancies:p.discrepancies,events:p.events},null,2)}
}
module.exports={createDesk,normalize,secret,readAudit}
