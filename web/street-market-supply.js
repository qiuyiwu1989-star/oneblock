// Build a vendor worksheet from the frozen, checked item/color identifiers.
// Explicit LEGO element numbers and verified Rebrickable part/colour pairs only.
// No ID concatenation, stock fetch, checkout or BrickLink number substitution.
;(function(){
'use strict'
const form='brick-inquiry/v1'
const textProof=new Set(['306924','243124','302301','371001','366601','346001','302228','302028','300121'])
const integer=(n,top=100000)=>Number.isSafeInteger(n)&&n>=0&&n<=top
const ensure=(condition,message)=>{if(!condition)throw Error(message)}
const number=id=>typeof id==='string'&&/^[1-9][0-9]{0,13}$/.test(id)
const nameOf=r=>r.id+'_'+r.color
const total=(rows,k)=>rows.reduce((n,r)=>n+r[k],0)
const sort=(a,b)=>a.element_id<b.element_id?-1:a.element_id>b.element_id?1:0
function identify(B,L,r){
 const {id,rb_part:part,color,design_id:design,element_id:element}=r
 ensure(Object.hasOwn(B.types,id)&&Object.hasOwn(L.cross,id)&&L.cross[id]===part,'图纸零件与已核对的款式不一致。')
 ensure(Number.isInteger(color)&&Object.hasOwn(B.colors,color)&&L.e.colors[color]&&!L.e.colors[color].transparent,'配色不在当前核对范围。')
 const candidates=B.ids(id,color)
 ensure(number(element)&&number(design)&&candidates.includes(element)&&L.e.designs[element]===design,'元素号、颜色或设计号未能与目录对应。')
 const t=B.types[id],name=L.e.colors[color].name
 ensure(/^\d+[a-z]*$/.test(part)&&/^[A-Za-z][A-Za-z0-9 /-]*$/.test(name),'目录标签不规范，已停止导出。')
 const raw=L.evidence[element]||''
 const url=/^https:\/\/(?:www\.lego\.com|assets\.education\.lego\.com)\/[a-zA-Z0-9_/?=\.\-]+#page=\d+$/.test(raw)?raw:''
 const evidence=url?(textProof.has(element)?'official_text_image':'official_image'):'community'
 return {id,color,element_id:element,rb_part:part,design_id:design,color_name:name,shape:t.family+' '+t.w+'x'+t.l,
   evidence,evidence_url:url,check_mold:design!==part.replace(/[a-z]+$/,''),candidate_count:candidates.length}
}
function build(B,L,q,ref='personal'){
 ensure(q?.format==='brick-market/v1'&&q.pack?.format==='brick-basket/v1'&&['full','refill'].includes(q.mode),'需要原始材料篮方案。')
 ensure(/^(?:personal|batch-[0-9a-f]{16})$/.test(ref),'询价批次无效。')
 const lines=q.pack.lines,counts=new Map()
 ensure(Array.isArray(lines)&&lines.length&&lines.length<=12&&q.lines?.length===lines.length,'合单图纸不完整。')
 for(let i=0;i<lines.length;i++){
   const {quantity,doc}=lines[i],frozen=q.lines[i]
   ensure(integer(quantity,99)&&quantity>0&&quantity===frozen.quantity&&Array.isArray(doc.parts)&&doc.parts.length>1&&doc.parts.length<=2500,'作品数量超出核对范围。')
   B.check(doc.parts)
   ensure(doc.revision===B.revision(doc.parts)&&doc.revision===frozen.revision,'图纸版本不一致，请重新读取合单。')
   const seen=new Map()
   for(const p of doc.parts)seen.set(nameOf(p),(seen.get(nameOf(p))||0)+1)
   ensure(Array.isArray(doc.bom)&&doc.bom.length===seen.size,'原用料单不完整。')
   for(const item of doc.bom){
     const key=nameOf(item),id=item.element_id
     ensure(seen.get(key)===item.qty&&integer(item.qty)&&item.qty>0,'图纸与用量不符。')
     seen.delete(key)
     const data=identify(B,L,item),row=counts.get(id)||{...data,need:0}
     ensure(nameOf(row)===key,'同一元素号指向多个款式。')
     row.need+=quantity*item.qty
     counts.set(id,row)
   }
   ensure(!seen.size,'原用料单遗漏零件。')
 }
 ensure(q.items?.length===counts.size&&['demo','csv','manual'].includes(q.inventory),'供货范围或来源错误。')
 const rows=[],known=q.inventory!=='demo'
 let totalSelf=0
 for(const item of q.items){
   const {element_id:id,need,self,supply,short,available}=item
   const r=counts.get(id)
   ensure(r&&nameOf(r)===nameOf(item)&&r.design_id===item.design_id&&r.rb_part===item.rb_part,'供货项与图纸元素号不一致。')
   ensure(r.need===need&&integer(need)&&integer(self)&&integer(supply)&&self+supply===need&&(!self||q.mode==='refill'),'供货和自备数量不符。')
   ensure(!supply||(known?integer(available,Number.MAX_SAFE_INTEGER)&&short===Math.max(0,supply-available):available===null&&short===0),'库存差额不一致，请重新核对。')
   counts.delete(id)
   totalSelf+=self
   if(supply)rows.push({...r,self,supply,short,quantity:supply})
 }
 ensure(!counts.size&&totalSelf===q.self_count&&total(rows,'supply')===q.supply_count&&total(rows,'short')===q.short_count&&
   integer(q.part_count)&&q.part_count===q.self_count+q.supply_count,'供货合计不符。')
 ensure(rows.length,'本篮已全部自备，不需要另购。')
 return {format:form,ref,scope:'supply',known,self:q.self_count,total:q.supply_count,short:q.short_count,rows:rows.sort(sort)}
}
function shortages(source){
 ensure(source.format===form&&source.known&&source.scope==='supply'&&source.short>0,'没有已知的库存缺项。')
 const rows=source.rows.filter(r=>r.short).map(r=>({...r,quantity:r.short}))
 ensure(total(rows,'quantity')===source.short,'缺件数量不一致。')
 return {...source,scope:'short',total:source.short,rows}
}
function validate(list){
 ensure(list?.format===form&&Array.isArray(list.rows)&&list.rows.length&&['supply','short'].includes(list.scope),'请先核对清单。')
 const seen=new Set()
 for(const row of list.rows){
   const {element_id:id,quantity}=row
   ensure(number(id)&&!seen.has(id)&&integer(quantity)&&quantity>0&&quantity===row[list.scope],'元素号无效、重复或数量有误。')
   seen.add(id)
 }
 ensure(integer(list.total)&&list.total===total(list.rows,'quantity'),'询价总件数错误。')
}
function pab(list,format='csv'){
 validate(list)
 ensure(list.ref==='personal','个人用量模板仅用于个人拼搭。')
 ensure(list.rows.length<=200,'超过个人上传模板的 200 种上限，请使用逐项询价表。')
 ensure(list.rows.every(r=>r.quantity<=999),'有单一元素超过 999 件，请使用逐项询价表。')
 ensure(['csv','json'].includes(format),'请选择 CSV 或 JSON。')
 const pairs=list.rows.map(r=>({elementId:r.element_id,quantity:r.quantity}))
 const text=format==='csv'?['elementId,quantity',...pairs.map(r=>r.elementId+','+r.quantity)].join('\r\n'):JSON.stringify(pairs,null,'\t')
 ensure(text.length<=5000000,'个人清单超过文件大小上限。')
 return text
}
const fields=['request_ref','element_id','quantity','unit_cents','available','design_id','rb_part','rb_color_id','rb_color_name','shape','evidence','check_mold','evidence_url']
function rowFor(list,r){
 const row=[list.ref,r.element_id,r.quantity,'','',r.design_id,r.rb_part,r.color,r.color_name,r.shape,r.evidence,r.check_mold?'YES':'',r.evidence_url||''].map(String)
 ensure(row.every(value=>!/^[\s=+\-@]/.test(value)&&!/[",\r\n\x00-\x1F]/.test(value)),'清单标签含无效字符，无法导出。')
 return row
}
function sheet(list){
 validate(list)
 return [fields.join(','),...list.rows.map(r=>rowFor(list,r).join(','))].join('\r\n')+'\r\n'
}
function parse(list,raw){
 validate(list)
 ensure(list.scope==='supply'&&/^batch-[0-9a-f]{16}$/.test(list.ref),'需要本轮商家询价表。')
 ensure(typeof raw==='string'&&raw.length<=2000000,'文件超过 2 MB。')
 const cells=line=>line.split(',').map(cell=>cell.trim().replace(/^"([^"]*)"$/,'$1'))
 const [title,...lines]=raw.replace(/^\uFEFF/,'').trimEnd().split(/\r\n?|\n/)
 ensure(cells(title).join(',')===fields.join(',')&&cells(title).length===fields.length,'请用本单下载的询价表，保留全部列与顺序。')
 const lookup=new Map(list.rows.map(r=>[r.element_id,r])),result=new Map()
 ensure(lines.length===lookup.size,'请保留全部元素行，缺料请填 0。')
 for(const [i,line] of lines.entries()){
   const row=cells(line),id=row[1],item=lookup.get(id),pos='第 '+(i+2)+' 行'
   ensure(item&&!result.has(id)&&row.length===fields.length,pos+' 元素号有误、重复或缺列。')
   const expected=rowFor(list,item)
   ensure(row.every((cell,k)=>k===3||k===4||cell===expected[k]),pos+' 不属于本单本轮或原字段有变化。')
   ensure(/^\d{1,9}$/.test(row[3])&&/^\d{1,9}$/.test(row[4]),pos+' 请填写人民币分和可用件数，均为非负整数。')
   result.set(id,[id,Number(row[3]),Number(row[4])])
 }
 return list.rows.map(r=>result.get(r.element_id))
}
// Bricks Warehouse offers separate import templates for the two identifier
// systems. They represent the same quantity and must not be ordered together.
const heading={rebrickable:'Part,Color,Quantity',element:'Element,Quantity'}
function partsCSV(B,L,list,kind='rebrickable'){
 validate(list)
 ensure(typeof kind==='string'&&Object.hasOwn(heading,kind),'请选择款式配色或元素号。')
 ensure(list.scope!=='short'||(list.known&&list.short===list.total),'没有可复核的库存缺口。')
 const by=new Map()
 for(const row of list.rows){
   const part=identify(B,L,row)
   ensure(integer(row.supply)&&row.supply>=row.quantity,'用量不能超过供货范围。')
   const k=kind==='rebrickable'?part.rb_part+','+part.color:part.element_id
   by.set(k,(by.get(k)||0)+row.quantity)
 }
 ensure(by.size<=1000,'平台模板超过 1,000 行限制，请分开核对后再导出。')
 const rows=Array.from(by).sort(([a],[b])=>a<b?-1:a>b?1:0)
 // All approved fields are ASCII, including the preserved part suffixes.
 const text=heading[kind]+'\r\n'+rows.map(([id,n])=>id+','+n+'\r\n').join('')
 ensure(text.length<=2000000,'清单超过平台文件大小限制。')
 return {kind,text,rows:rows.length,quantity:list.total,merged:list.rows.length-rows.length}
}
function matchPartsCSV(B,L,list,raw){
 ensure(typeof raw==='string'&&raw.length<=2000000&&/^[\x20-\x7e\r\n]+$/.test(raw.replace(/^\uFEFF/,'')),'请选 2 MB 内的英文表头 CSV。')
 const lines=raw.replace(/^\uFEFF/,'').replace(/\r?\n$/,'').split(/\r?\n/)
 const cells=line=>line.split(',').map(v=>v.replace(/^"([^"]+)"$/,'$1'))
 const header=cells(lines.shift()).join(','),kind=Object.keys(heading).find(t=>heading[t]===header)
 ensure(kind,'请保留原表头。只支持本页两种 Bricks Warehouse 模板。')
 const expected=partsCSV(B,L,list,kind)
 ensure(lines.length===expected.rows,'行数与当前范围不符，请检查缺行或额外行。')
 const needed=new Map(expected.text.trimEnd().split('\r\n').slice(1).map(s=>[s.slice(0,s.lastIndexOf(',')),s.slice(s.lastIndexOf(',')+1)]))
 for(const [i,line] of lines.entries()){
   const row=cells(line),n=row.pop(),key=row.join(',')
   ensure(needed.has(key),'第 '+(i+2)+' 行编号或配色不符，或有重复行。')
   ensure(n===needed.get(key),'第 '+(i+2)+' 行用量不符。清单应为 '+needed.get(key)+' 件。')
   needed.delete(key)
 }
 ensure(!needed.size,'清单缺少原有行。')
 const {rows,quantity,merged}=expected
 return {kind,rows,quantity,merged}
}
const api={build,identify,shortages,pab,sheet,parse,partsCSV,matchPartsCSV}
if(typeof module!=='undefined'&&module.exports)module.exports=api
else window.StreetSupply=api
})()
