// Deterministic material plans. Quantities are pieces, money is integer fen.
// Node and the offline page share this file. The service supplies trusted packs and prices.
;(function(){
 'use strict'
 const limits=Object.freeze({designs:12,quantity:99,pieces:100000,owned:999999})
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const sum=(values,fn)=>values.reduce((s,v)=>s+fn(v),0)
 const idOf=p=>p.id+'_'+p.color
 const keyOrder=(a,b)=>a.element_id<b.element_id?-1:a.element_id>b.element_id?1:0
 function checkBasket(lines){
   check(Array.isArray(lines)&&lines.length>0&&lines.length<=limits.designs,'每篮可搭配 1 至 '+limits.designs+' 款作品。')
   let total=0
   for(const l of lines){
     check(l&&Number.isInteger(l.quantity)&&l.quantity>=1&&l.quantity<=limits.quantity,'每款可选 1 至 '+limits.quantity+' 套。')
     check(l.doc?.parts?.length>1&&l.doc.parts.length<=2500,'请先在底板上搭一件作品。')
     total+=l.quantity*l.doc.parts.length
   }
   check(total<=limits.pieces,'每篮最多 '+limits.pieces+' 件积木，请分篮核对。')
 }
 function normalizeOwned(input){
   check(input&&typeof input==='object'&&!Array.isArray(input),'自备件清单格式有误。')
   const clean={}
   for(const [id,n] of Object.entries(input)){
     check(/^\d{1,14}$/.test(id)&&Number.isInteger(n)&&n>=0&&n<=limits.owned,'请按元素号填入 0 至 '+limits.owned+' 之间的整数。')
     if(n)clean[id]=n
   }
   return clean
 }
 function parseOwned(text){
   const cells=s=>s.split(',').map(v=>v.trim().replace(/^"([^"]*)"$/,'$1'))
   const [first,...lines]=text.replace(/^\uFEFF/,'').trim().split(/\r\n?|\n/)
   const fields=cells(first),id=fields.indexOf('element_id'),qty=fields.indexOf('qty')
   check(id>=0&&qty>=0&&new Set(fields).size===fields.length,'CSV 标题需要 element_id 和 qty 两列，分别是元素号和自备数量。')
   const owned={}
   for(let i=0;i<lines.length;i++){
     if(!lines[i].trim())continue
     const f=cells(lines[i])
     check(f.length===fields.length&&/^\d{1,14}$/.test(f[id])&&!Object.hasOwn(owned,f[id])&&/^\d{1,6}$/.test(f[qty]),'CSV 第 '+(i+2)+' 行格式不正确或元素号重复。')
     owned[f[id]]=Number(f[qty])
   }
   check(Object.keys(owned).length,'没有可用的零件行。')
   return normalizeOwned(owned)
 }
 function packLine(B,{name,key=null,version=null,at=null,roomId=null,parts,quantity=1,ticket=null}){
   const doc=B.pack(Number(key)||0,0,parts)
   doc.name=name
   doc.module_id=key==null?'design_'+doc.revision:'street_'+(roomId||'local_'+at.x+'_'+at.z)+'_'+key
   return {ticket,at,roomId,key,version,quantity,doc}
 }
 // Interpret the frozen manuals without consulting the current element library.
 // One pass defines both the packing fees and the picking instructions, including
 // the exact step at which a partially self-supplied kit runs out of a given piece.
 function* distribute(lines,owned){
   const left={...owned}
   for(let i=0;i<lines.length;i++){
     const {doc,quantity}=lines[i]
     const byKey=new Map(doc.bom.map(p=>[idOf(p),String(p.element_id)]))
     const groups=doc.steps.map(indices=>{
       const batch=new Map()
       for(const index of indices){
         const el=byKey.get(idOf(doc.parts[index]))
         check(el,'步骤里的零件缺少元素号。')
         if(!batch.has(el))batch.set(el,[])
         batch.get(el).push(index)
       }
       return [...batch]
     })
     for(let copy=1;copy<=quantity;copy++){
       for(let s=0;s<groups.length;s++){
         for(const [element_id,part_indices] of groups[s]){
           const need=part_indices.length,use=Math.min(need,left[element_id]||0)
           left[element_id]=(left[element_id]||0)-use
           yield {line:i+1,copy,step:s+1,element_id,need,self:use,supply:need-use,part_indices}
         }
       }
     }
   }
 }
 function fees(parts,bags,prints,wraps){
   const split={parts_cents:parts,bags_cents:bags*20,print_cents:prints*300,wrap_cents:wraps*200,
     shipping_cents:wraps?800:0,platform_cents:wraps?500:0}
   const base=parts==null?null:sum(Object.values(split),v=>v)
   check(base===null||Number.isSafeInteger(base*10),'合计金额超出上限。')
   const total=base===null?null:Math.round(base*10/9)
   return {...split,creator_cents:base===null?null:total-base,total_cents:total,bags,prints,wraps}
 }
 function plan(lines,mode='full',input={},stock=null){
   checkBasket(lines)
   check(['full','refill'].includes(mode),'请选择全套或只补缺。')
   const use=mode==='full'?{}:normalizeOwned(input)
   const rows=new Map(),stats=[]
   for(const {ticket,at,roomId,key,version,quantity,doc} of lines){
     const {name,revision,parts,steps,bom,review_overhang_count}=doc
     stats.push({ticket,at,roomId,key,version,quantity,name,revision,part_count:parts.length,step_count:steps.length,
       review_overhang_count,need:parts.length*quantity,self:0,supply:0,bags:0,wraps:0})
     for(const p of bom){
       const element_id=String(p.element_id)
       if(!rows.has(element_id)){
         const item=stock?.get(element_id)
         rows.set(element_id,{id:p.id,color:p.color,element_id,design_id:p.design_id,rb_part:p.rb_part,
           unit_cents:stock?item?.cents??null:50,available:stock?item?.available??0:null,bin:item?.bin||null,
           need:0,self:0,supply:0})
       }
       rows.get(element_id).need+=p.qty*quantity
     }
   }
   let bag='',wrap=''
   for(const p of distribute(lines,use)){
     const row=rows.get(p.element_id),s=stats[p.line-1]
     for(const x of [row,s]){x.self+=p.self;x.supply+=p.supply}
     if(p.supply){
       const next=p.line+'-'+p.copy
       if(next!==wrap){s.wraps++;wrap=next}
       if(bag!==next+'-'+p.step){s.bags++;bag=next+'-'+p.step}
     }
   }
   const items=[...rows.values()].sort(keyOrder)
   for(const r of items){
     check(r.self+r.supply===r.need,'装配步骤与材料表不匹配。')
     r.short=stock?Math.max(0,r.supply-r.available):0
     r.subtotal_cents=r.supply&&r.unit_cents===null?null:r.supply*r.unit_cents
   }
   const quantity=sum(stats,s=>s.quantity),part_count=sum(stats,s=>s.need)
   const self_count=sum(stats,s=>s.self),supply_count=part_count-self_count
   const missing=items.filter(r=>r.short).map(r=>({element_id:r.element_id,qty:r.short,unpriced:r.unit_cents===null}))
   const total=key=>items.some(r=>r[key]&&r.unit_cents===null)?null:sum(items,r=>r.unit_cents*r[key])
   const full=fees(total('need'),sum(stats,s=>s.step_count*s.quantity),quantity,quantity)
   const selected=mode==='full'?full:fees(total('supply'),sum(stats,s=>s.bags),0,sum(stats,s=>s.wraps))
   const full_short=stock?sum(items,r=>Math.max(0,r.need-r.available)):0
   return {format:'brick-market/v1',currency:'CNY',inventory:stock?'csv':'demo',mode,quantity,
     lines:stats,items,missing,part_count,supply_count,self_count,short_count:sum(items,r=>r.short),
     review_overhang_count:sum(stats,s=>s.review_overhang_count*s.quantity),ready:!missing.length&&supply_count>0,
     full_total_cents:full.total_cents,full_short,fees:selected,total_cents:selected.total_cents}
 }
 // Only the required seller rows may be re-priced. Ownership, pieces, bags,
 // edition, quantity and fee rules all stay bound to the original submission.
 function reprice(original,prices){
   check(original?.format==='brick-market/v1'&&original.pack?.format==='brick-basket/v1','此订单不支持合单核价。')
   const supply=original.items.filter(r=>r.supply)
   check(Array.isArray(prices)&&prices.length===supply.length,'请逐项核实所有供货元素的单价和数量。')
   let cost=0
   const changed=new Map()
   prices.forEach((row,i)=>{
     check(Array.isArray(row)&&row.length===3&&row[0]===supply[i].element_id,'元素号、范围或顺序与原始供货清单不符。')
     const [id,cents,available]=row
     check(Number.isInteger(cents)&&cents>=0&&cents<=999999999,'请以分为单位填写非负单价。')
     check(Number.isInteger(available)&&available>=0&&available<=999999999,'可用量需要 0 到 999999999 之间的整数。')
     cost+=supply[i].supply*cents
     changed.set(id,{available,unit_cents:cents,subtotal_cents:supply[i].supply*cents,short:Math.max(0,supply[i].supply-available)})
   })
   const items=original.items.map(r=>({...r,...changed.get(r.element_id)})),f=original.fees
   const current=fees(cost,f.bags,f.prints,f.wraps)
   const missing=items.filter(r=>r.short).map(r=>({element_id:r.element_id,qty:r.short,unpriced:false}))
   return {items,inventory:'manual',short_count:sum(missing,r=>r.qty),fees:current,total_cents:current.total_cents,
     ready:!missing.length&&original.supply_count>0,missing,full_total_cents:null,full_short:null}
 }
 function* picking(lines,q){
   const owned=Object.fromEntries(q.items.map(r=>[r.element_id,r.self]))
   const stock=new Map(q.items.map(r=>[r.element_id,{bin:r.bin,available:r.available}]))
   for(const row of distribute(lines,owned)){
     const info=stock.get(row.element_id)
     const allocated=info.available==null?null:Math.min(row.supply,info.available)
     if(allocated!=null)info.available-=allocated
     yield {...row,bin:info.bin,allocated,short:allocated==null?null:row.supply-allocated}
   }
 }
 function* pickCSV(lines,q){
   yield 'line,copy,step,element_id,need,self,supply,bin,allocated,short,part_indices_zero_based\r\n'
   for(const r of picking(lines,q)){
     // Only restricted stock bin labels and numeric fields enter this spreadsheet.
     const bin=r.bin&&/^[\p{L}\p{N}][\p{L}\p{N}_.-]{0,31}$/u.test(r.bin)?r.bin:''
     yield [r.line,r.copy,r.step,r.element_id,r.need,r.self,r.supply,bin,r.allocated,r.short,r.part_indices.join('|')].join(',')+'\r\n'
   }
 }
 // Read-only warehouse projection. No hardware command, payment or reservation
 // instruction is produced. The exact indexes in every bag point to the frozen doc.
 const pad=(n,size=2)=>String(n).padStart(size,'0')
 const bagId=r=>[pad(r.line),pad(r.copy),pad(r.step,3)].join('-')
 const byBin=(a,b)=>a.bin===b.bin?keyOrder(a,b):!a.bin?1:!b.bin?-1:a.bin<b.bin?-1:1
 function allocation(q){
   const groups=new Map()
   const items=q.items.filter(r=>r.supply).sort(byBin).map(r=>{
     const {bin,id,color,element_id,supply}=r
     const item={bin,id,color,element_id,supply,allocated:r.available==null?null:r.supply-r.short,
       short:r.available==null?null:r.short,bags:[]}
     groups.set(r.element_id,item)
     return item
   })
   for(const r of picking(q.pack.lines,q))if(r.supply){
     const {line,copy,step,supply,allocated,short}=r
     groups.get(r.element_id).bags.push({bag:bagId(r),line,copy,step,supply,allocated,short,part_indices:r.part_indices.slice(r.self)})
   }
   for(const r of items){
     check(sum(r.bags,b=>b.supply)===r.supply,'分袋数量未对齐。')
     if(r.allocated!=null)check(sum(r.bags,b=>b.allocated)===r.allocated,'库存分摊未对齐。')
   }
   return {format:'brick-pick/v1',dry_run:true,order_id:q.order_id||null,status:q.status||'PLAN',
     quote_id:q.quote_id||null,...(q.offer_id?{offer_id:q.offer_id}:{}),mode:q.mode,inventory:q.inventory,supply_count:q.supply_count,
     self_count:q.self_count,short_count:['csv','manual'].includes(q.inventory)?q.short_count:null,bag_count:q.fees.bags,
     lines:q.lines.map(({name,revision,quantity,supply,self},i)=>({line:i+1,name,revision,quantity,supply,self})),items}
 }
 // Standalone A4 worksheets. No copied photos, order receipt tokens or network requests.
 function sheets(q,B,LIB,{labels=true}={}){
   const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
   const part=r=>{
     const color=B.colors[r.color]||('色号 '+r.color),t=B.types[r.id]
     const hex=LIB.e.colors[r.color]?.hex||''
     const sw=/^#[A-Fa-f0-9]{6}$/.test(hex)?'<i style="background:'+hex+'"></i>':''
     return sw+esc(color)+(t?' '+esc(B.names[t.family])+' '+t.w+'×'+t.l:'')+' · '+esc(r.id)
   }
   const title=esc(q.lines[0].name)+(q.lines.length>1?' 等 '+q.lines.length+' 款':'')
   const ref=esc(q.order_id||q.quote_id?.slice(0,12)||'本机草稿')
   const stat=q.inventory==='demo'?'演示估价，库存未知':q.short_count?'库存不足 '+q.short_count+' 件':q.inventory==='manual'?'人工核价 '+esc(q.offer_id?.slice(0,12)||'')+' · 未预留':'库存表核对通过，尚未预留'
   const scope=q.mode==='refill'?'只补缺件 · 自备件不装袋 · 电子图册':'全套配齐 · 含纸质图册'
   const caption=ref+'　'+stat+'　仅作复核，未发货'
   const style='*{box-sizing:border-box}body{font:13px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:#163147;margin:0 auto;max-width:188mm;padding:9mm 4mm;font-variant-numeric:tabular-nums}'+
    'h1,h2,p{margin:0 0 10px}h1{font-size:22px}h2{font-size:17px;margin-top:20px}header{border-bottom:3px solid #24455c;padding:4px 0 8px}small{font-size:11px;color:#47667d;overflow-wrap:anywhere}strong{font-size:17px;color:#185f8b}'+
    'table{border-collapse:collapse;width:100%;font-size:12px}tr,section{break-inside:avoid;page-break-inside:avoid}th,td{padding:6px 4px;text-align:left;border-bottom:1px solid #d3e3ed;overflow-wrap:anywhere}th{background:#e9f3fa}i{display:inline-block;width:11px;height:11px;border:1px solid #7891a7;border-radius:2px;vertical-align:-1px;margin-right:5px}em{font-style:normal;color:#924202}'+
    '.labels{break-before:page;page-break-before:always}.labels td{width:50%;border:1px dashed #657d8d;vertical-align:top;padding:3mm}.labels p{margin:4px 0}.labels span{display:inline-block;width:50%;font-size:11px}.labels b{font-size:14px}'+
    '@page{size:A4;margin:12mm}@media print{body{padding:0;max-width:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}h2{break-after:avoid}}'
   let html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>配货清单 · '+title+'</title><style>'+style+'</style><body>'+
     '<header><h1>'+title+'　·　配货核对单</h1><p>'+scope+'</p><strong>共 '+q.part_count+' 件　自备 '+q.self_count+' 件　供货 '+q.supply_count+' 件　'+q.fees.bags+' 袋</strong><br><small>'+caption+'</small></header>'+
     '<h2>核对作品与套数</h2><table><thead><tr><th>序号</th><th>作品</th><th>版本</th><th>套数</th><th>自备</th><th>供货</th><th>袋数</th></tr></thead><tbody>'
   html+=q.lines.map((r,i)=>'<tr><td>'+pad(i+1)+'</td><td>'+esc(r.name)+'</td><td>'+esc(r.revision)+'</td><td>'+r.quantity+'</td><td>'+r.self+'</td><td>'+r.supply+'</td><td>'+r.bags+'</td></tr>').join('')
   html+='</tbody></table><h2>按库位清点</h2><p>自备与供货相加应等于所需总数。可拣、缺件两栏为横线时，需先核对库存。</p>'+
     '<table><thead><tr><th>核</th><th>库位</th><th>元素号</th><th>零件与颜色</th><th>所需</th><th>自备</th><th>供货</th><th>可拣</th><th>缺件</th></tr></thead><tbody>'
   html+=q.items.slice().sort(byBin).map(r=>'<tr><td>□</td><td>'+esc(r.bin||'—')+'</td><td>'+esc(r.element_id)+'</td><td>'+part(r)+'</td><td>'+r.need+'</td><td>'+r.self+'</td><td>'+r.supply+'</td>'+
     '<td>'+(r.available==null?'—':r.supply-r.short)+'</td><td>'+(r.available==null?'—':r.short?'<em>'+r.short+'</em>':0)+'</td></tr>').join('')
   html+='</tbody></table>'
   if(labels&&q.fees.bags){
     const bags=[]
     for(const r of picking(q.pack.lines,q))if(r.supply){
       const id=bagId(r)
       if(bags.at(-1)?.id!==id)bags.push({id,line:r.line,rows:[]})
       bags.at(-1).rows.push(r)
     }
     check(bags.length===q.fees.bags,'袋签数量与配货计划不符。')
     html+='<div class="labels"><h1>供货袋签 · '+q.fees.bags+' 袋</h1><p>袋号依次为作品序号、套号、图册步骤号。自备件不进入供货袋，跳过无需供货的步骤。</p><table><tbody>'
     for(let i=0;i<bags.length;i++){
       const b=bags[i],line=q.lines[b.line-1]
       if(i%2===0)html+='<tr>'
       html+='<td><section><strong>'+b.id+'</strong>　<b>□ '+sum(b.rows,r=>r.supply)+' 件</b><p>'+esc(line.name)+' · '+esc(line.revision)+'</p>'+
         b.rows.map(r=>'<span>'+esc(r.element_id)+' × '+r.supply+(r.short?' <em>缺 '+r.short+'</em>':'')+'</span>').join('')+
         '<p><small>'+caption+'</small></p></section></td>'
       if(i%2===1)html+='</tr>'
     }
     if(bags.length%2)html+='<td></td></tr>'
     html+='</tbody></table></div>'
   }
   return html+'</body></html>'
 }
 const api={allocation,sheets,limits,checkBasket,normalizeOwned,parseOwned,packLine,plan,reprice,picking,pickCSV}
 if(typeof module==='object'&&module.exports)module.exports=api
 else window.StreetMarketCore=api
})()
