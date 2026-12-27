'use strict'
const fs=require('node:fs'),path=require('node:path')
const M=require('../web/street-market-core.js')
const O=require('./fulfillment-offer.cjs')
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)
const only=(o,fields)=>obj(o)&&Object.keys(o).every(k=>fields.includes(k))
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const validHash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
function createMarket({data,B,snapshot,stock,orders,index,atomic,fail,digest,random}){
 const dir=path.join(data,'market-snapshots')
 const reject=(ok,msg='材料篮参数有误。')=>{if(!ok)fail(msg)}
 const guard=fn=>{try{return fn()}catch(e){fail(e.message,422,'INVALID_PLAN')}}
 // Include both district and saved version in the content address. A changed
 // official element mapping also yields a new ticket, preserving the prior BOM.
 const signature=(token,line)=>digest('snapshot/'+token+'/'+JSON.stringify(line))
 const file=ticket=>path.join(dir,ticket+'.json')
 function capture({token,saved,at},p){
   let line
   if(only(p,['design'])){
     const d=p.design
     reject(only(d,['name','parts']),'自带设计只需名称和积木坐标。')
     const {name,parts}=snapshot(d,'0',1)
     line=M.packLine(B,{name,parts})
   }else{
     reject(only(p,['key','version','revision'])&&typeof p.key==='string'&&/^[0-7]$/.test(p.key))
     const lot=saved.lots[+p.key]
     if(!lot||p.version!==lot.version||p.revision!==lot.revision)fail('这件作品刚刚更新，请核对后一键加入。',409,'CONFLICT',{lot})
     line=M.packLine(B,{...lot,roomId:saved.roomId,at:at||{x:0,z:0}})
   }
   guard(()=>M.checkBasket([line]))
   const ticket=signature(token,line)
   if(!fs.existsSync(file(ticket))){
     fs.mkdirSync(dir,{recursive:true,mode:0o700})
     atomic(file(ticket),line)
   }
   return {...line,ticket}
 }
 function fetchLine(token,{ticket,quantity}){
   if(!fs.existsSync(file(ticket)))fail('未找到锁定版本。可导入备份，按自带设计重新核价。',404,'NOT_FOUND')
   const line=read(file(ticket))
   if(signature(token,line)!==ticket)fail('这份快照不属于当前世界或文件已变化。',409,'STALE')
   return {...line,ticket,quantity}
 }
 function intent(p){
   reject(Array.isArray(p.lines)&&p.lines.length&&p.lines.length<=M.limits.designs,'请选 1 至 '+M.limits.designs+' 款作品。')
   const seen=new Set()
   const lines=p.lines.map(r=>{
     reject(only(r,['ticket','quantity'])&&validHash(r.ticket)&&!seen.has(r.ticket)&&Number.isInteger(r.quantity)&&r.quantity>=1&&r.quantity<=M.limits.quantity,
       '每个锁定版本只能出现一次，数量须为 1 至 '+M.limits.quantity+' 套。')
     seen.add(r.ticket)
     return {ticket:r.ticket,quantity:r.quantity}
   })
   const mode=p.mode
   reject(['full','refill'].includes(mode))
   const owned=guard(()=>M.normalizeOwned(p.owned===undefined?{}:p.owned))
   reject(mode==='refill'||!Object.keys(owned).length,'全套采购不接受自备件抵扣。')
   return {mode,lines,owned}
 }
 function reply(p){
   reject(only(p,['order_id','receipt','offer_id','action','reason']),'只能答复已收到的报价。')
   const {order_id:id,receipt:token,offer_id,action,reason}=p
   const unknown=()=>fail('订单号或回执不匹配。',404,'NOT_FOUND')
   if(typeof id!=='string'||!/^BS-\d{8}-[A-F0-9]{16}$/.test(id)||typeof token!=='string'||!/^[a-f0-9]{48}$/.test(token))unknown()
   const file=path.join(orders,id+'.json')
   if(!fs.existsSync(file)||!fs.lstatSync(file).isFile())unknown()
   try{
     return O.locked(file,()=>{
       const original=fs.readFileSync(file,'utf8'),order=JSON.parse(original)
       if(order.receipt!==token||order.format!=='brick-market/v1')unknown()
       let doc
       try{doc=require('./fulfillment-core.cjs').normalize(order,id,B)}
       catch{fail('报价与原合单不一致，请联系本机商家核对记录。',409,'OFFER_CONFLICT')}
       if(O.answer(order,{offer_id,action,reason})){
         O.verify(order,doc.stamp)
         if(original!==fs.readFileSync(file,'utf8'))fail('报价已更新，请重新读取回执。',409,'STALE')
         atomic(file,order)
       }
       const {replay:_,fingerprint:__,...result}=order
       return result
     })
   }catch(e){
     if(e.code==='NOT_FOUND')throw e
     fail(e.status?e.message:'无法验证核价记录，请重新读取回执。',e.status||409,'OFFER_CONFLICT')
   }
 }
 return function market(ctx){
   const {b,who,saved,token}=ctx,{action,payload:p}=b
   reject(only(b,['action','payload','token','session','at']))
   if(action==='capture')return capture(ctx,p)
   if(action==='reply')return reply(p)
   const submit=action==='submit'
   reject(submit||action==='quote','未知材料篮操作。')
   const fields=['mode','lines','owned']
   if(submit)fields.push('quote_id','requestId')
   reject(only(p,fields),'请只提交版本、套数、采购范围和自备件数量。')
   const request=intent(p)
   let replay,fingerprint
   if(submit){
     reject(typeof p.requestId==='string'&&/^[a-f0-9]{48}$/.test(p.requestId)&&validHash(p.quote_id),'需要有效的报价与重试凭证。')
     // Random client receipt capability survives reconnect and district changes.
     // Resolve a retry before reading stock, allowing historical orders to be
     // recovered even after a price update or a snapshot has been archived.
     replay=digest('market/'+token+'/'+p.requestId)
     fingerprint=digest(JSON.stringify([request,p.quote_id]))
     if(index.has(replay)){
       const {replay:_,fingerprint:original,...result}=read(path.join(orders,index.get(replay)))
       if(original!==fingerprint)fail('同一提交凭证已对应另一份材料单。',409,'REUSED_REQUEST')
       if(result.offers||result.status?.startsWith('QUOTE')){
         try{require('./fulfillment-core.cjs').normalize(result,result.order_id,B)}
         catch{fail('报价与原合单不一致，请联系本机商家核对记录。',409,'OFFER_CONFLICT')}
       }
       return result
     }
   }
   const lines=request.lines.map(line=>fetchLine(token,line))
   const q=guard(()=>M.plan(lines,request.mode,request.owned,stock))
   const counts=new Map(q.items.map(r=>[r.element_id,r.self]))
   reject(Object.entries(request.owned).every(([k,v])=>counts.get(k)===v),'请只提交本篮要用的自备件。')
   q.quote_id=digest(JSON.stringify(q))
   const pack={format:'brick-basket/v1',lines}
   if(!submit)return {...q,pack}
   if(!q.supply_count)fail('自备件已齐，可以直接拼装，无需配送。',409,'NO_SUPPLY',{quote:q})
   if(!q.ready)fail('单价或库存不足，无法提交。',409,'SHORTAGE',{quote:q})
   if(q.quote_id!==p.quote_id)fail('报价或库存已变化，请重新核对。',409,'REQUOTE',{quote:q})
   const created_at=new Date().toISOString(),order_id='BS-'+created_at.slice(0,10).replaceAll('-','')+'-'+random(8).toUpperCase()
   const order={...q,order_id,receipt:random(24),buyer:who.name,status:'PENDING_REVIEW',created_at,roomId:saved.roomId,
     key:'basket',name:lines[0].doc.name+(lines.length>1?' 等 '+lines.length+' 款':''),version:q.quote_id.slice(0,12),pack}
   const filename=order_id+'.json'
   atomic(path.join(orders,filename),{...order,replay,fingerprint})
   index.set(replay,filename)
   return order
 }
}
module.exports={createMarket}
