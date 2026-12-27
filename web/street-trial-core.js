// A field notebook, separate from the catalogue, inventory, orders and other
// players. Calculated reference values never become measurement records.
;(function(){
'use strict'
const FORMAT='brick-trial/v1',MAX=8*1024*1024
const own=(v,k)=>Object.prototype.hasOwnProperty.call(v,k)
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function text(v,n,label,required=false){
 check(typeof v==='string'&&v.length<=n&&!/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(v),label+' 需为 '+n+' 字以内的文字。')
 const t=v.trim();check(!required||t,'请填写'+label+'。')
 return t
}
function date(v,required=true){
 if(!required&&v==='')return ''
 check(typeof v==='string'&&/^[12]\d{3}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&
       new Date(Date.parse(v)).toISOString().slice(0,10)===v,'请填写有效的实际日期。')
 return v
}
function count(v){
 if(typeof v==='string'&&/^\d{1,6}$/.test(v))v=Number(v)
 check(Number.isInteger(v)&&v>=0&&v<=999999,'请填写实际清点件数（0 至 999999 的整数）。')
 return v
}
function observed(v){
 check(typeof v==='string'&&/^(\d{1,14})?$/.test(v),'实物元素号只填数字。不确定时先留空。')
 return v
}
const fields=[
 ['length','长边','mm'],['width','短边','mm'],['body','本体高','mm'],
 ['total','含凸点总高','mm'],['stud','凸点直径','mm'],['mass','重量','g']
]
const labels={built:'已按图拼入',issue:'有疑点',change:'需改版',again:'已复测'}
function readValues(input,key){
 const values=Array.isArray(input)?input:typeof input==='string'?(input.trim()?input.trim().split(/[,，、\s]+/):[]):null
 const field=fields.find(a=>a[0]===key)
 check(field&&values&&values.length<=10,'每项最多记 10 次读数。')
 return values.map(v=>{
   const max=key==='mass'?9999:250
   check(['number','string'].includes(typeof v)&&/^\d{1,4}(?:\.\d{1,4})?$/.test(v)&&Number(v)>0&&Number(v)<=max,
     field[1]+'请填大于零、最多四位小数的数字，单件上限 '+max+' '+field[2]+'。')
   return Number(v)
 })
}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null
const precision=n=>Number(n.toFixed(4))
function create(B,LIB,clinic){
 function syllabus(d){
   check(object(d)&&d.format==='brick-world/v1','请选择一份完整的 brick-world/v1 单件图纸，或本台导出的记录档。')
   check(Array.isArray(d.parts)&&d.parts.length>=1&&d.parts.length<=2500,'需要 1 至 2500 件的完整图纸。')
   const parts=d.parts.map(p=>({id:p?.id,color:p?.color,x:p?.x,y:p?.y,z:p?.z,r:p?.r}))
   const pack=B.pack(0,0,parts)
   check(pack.revision===d.revision,'图纸版本与积木坐标不一致，请回到原作品重新导出。')
   check(same(pack.steps,d.steps),'步骤与原图纸的件序不一致，请先核对导出文件。')
   check(Array.isArray(d.bom)&&d.bom.length===pack.bom.length,'材料清单缺失或种数不符。')
   const keyed=new Map(d.bom.map(p=>[p?.id+'_'+p?.color,p])),used=new Set()
   const bom=pack.bom.map(p=>{
     const q=keyed.get(p.id+'_'+p.color)
     check(q&&p.id===q.id&&p.color===q.color&&p.rb_part===q.rb_part&&p.qty===q.qty,'材料清单的款色或数量与图纸不符。')
     const id=q.element_id
     check(typeof id==='string'&&!used.has(id)&&B.ids(p.id,p.color).includes(id)&&
       q.design_id===(LIB.e.designs[id]||null),'候选元素号或设计号与当前库无法对照。请保留原件并复核库版本。')
     used.add(id)
     return {...p,element_id:id,design_id:q.design_id}
   })
   return {format:'brick-world/v1',name:text(d.name,96,'作品名称',true),revision:pack.revision,parts,bom,steps:pack.steps}
 }
 function blank(d){
   return {format:FORMAT,doc:syllabus(d),label:'',parent:null,receipts:[],samples:[],checks:[]}
 }
 function pine(){return blank(B.pack(0,0,B.generate(0,0)))}
 function link(doc,prior){
   if(prior===null)return null
   check(object(prior)&&typeof prior.revision==='string'&&/^[a-f0-9]{8}$/.test(prior.revision)&&prior.revision!==doc.revision,'改版关联需要不同的旧图纸版本。')
   check(Number.isInteger(prior.step)&&prior.step>0&&prior.step<=2500,'旧图纸步号无效。')
   return {revision:prior.revision,step:prior.step,note:text(prior.note,400,'改版缘由',true)}
 }
 function revise(old,raw,step,note){
   const copy=blank(raw)
   check(Number.isInteger(step)&&old.doc.steps[step-1],'需要原图纸中的步骤。')
   copy.parent=link(copy.doc,{revision:old.doc.revision,step,note})
   return copy
 }
 function receipt(doc,a,sku){
   check(object(a)&&sku.has(a.expected),'收料元素号不属于本图纸。')
   check(typeof a.color==='boolean'&&typeof a.mold==='boolean','颜色与模具核对需要明确记录。')
   const row={expected:a.expected,qty:count(a.qty),actual:observed(a.actual),lot:text(a.lot,72,'来源或批次'),color:a.color,mold:a.mold,note:text(a.note,400,'收料说明')}
   check(row.qty||!(row.color||row.mold),'清点数量为 0 时，请取消颜色和模具相符的勾选。')
   return row
 }
 function sample(doc,a,sku){
   check(object(a)&&sku.has(a.expected),'测量记录的目标元素号不属于本图纸。')
   const p=sku.get(a.expected),tile=B.types[p.id].family==='Tile'
   check(object(a.values),'实测读数格式不完整。')
   const values=Object.fromEntries(fields.map(([k])=>[k,readValues(a.values[k],k)]))
   check(!tile||!values.stud.length,'光面板不应填凸点直径。')
   check(fields.some(([k])=>k!=='mass'&&values[k].length),'至少填写一项实际尺寸，留空的项目不会自动补值。')
   return {expected:a.expected,actual:observed(a.actual),sample:text(a.sample,42,'样品编号',true),lot:text(a.lot,72,'批次',true),
     date:date(a.date),instrument:text(a.instrument,72,'测量仪器',true),note:text(a.note,400,'测量说明'),values}
 }
 function trial(doc,a){
   check(object(a)&&Number.isInteger(a.step)&&doc.steps[a.step-1],'试拼记录的步号不在原图纸中。')
   check(a.index===null||(Number.isInteger(a.index)&&doc.steps[a.step-1].includes(a.index)),'请在当前步骤中选择原图纸零件。')
   check(typeof a.result==='string'&&own(labels,a.result),'请选择本次实物装配结果。')
   return {step:a.step,index:a.index,date:date(a.date),result:a.result,
     note:text(a.note,400,'实物观察',a.result!=='built'),action:text(a.action,400,'改动或复测计划',a.result==='change')}
 }
 const validators={receipts:receipt,samples:sample,checks:trial},limits={receipts:2500,samples:1200,checks:5000}
 function validate(input){
   check(object(input),'文件需要是 JSON 对象。')
   if(input.format!==FORMAT)return blank(input)
   const out=blank(input.doc),sku=new Map(out.doc.bom.map(p=>[p.element_id,p]))
   out.label=text(input.label,48,'本轮标记')
   out.parent=link(out.doc,input.parent)
   for(const k of Object.keys(validators)){
     const list=input[k],ids=new Set()
     check(Array.isArray(list)&&list.length<=limits[k],'记录档缺少栏目或超出容量。')
     out[k]=list.map(a=>{
       const row=validators[k](out.doc,a,sku)
       if(k!=='checks'){
         const id=k==='receipts'?row.expected:row.sample
         check(!ids.has(id),k==='receipts'?'同一款色有重复收料行。':'样品编号重复，请给每个样品独立编号。')
         ids.add(id)
       }
       return row
     })
   }
   return out
 }
 function update(book,k,row,i=-1){
   check(own(validators,k)&&Number.isInteger(i)&&i>=-1&&i<book[k].length,'无效的记录位置。')
   const list=book[k].slice()
   if(row===null){check(i>=0,'请先选择要移除的记录。');list.splice(i,1)}
   else if(i===-1)list.push(row)
   else list[i]=row
   return validate({...book,[k]:list})
 }
 function ref(p){
   const t=B.types[p.id]
   return {length:t.length,width:t.width,body:t.body,total:t.total,stud:t.family==='Tile'?null:LIB.unit.stud_diameter_mm,mass:null}
 }
 function describe(p){
   const t=B.types[p.id]
   return B.colors[p.color]+' '+t.w+'×'+t.l+' '+B.names[t.family]
 }
 function analyze(book){
   const {doc}=book
   // A bare 16 × 16 plate is a valid file, but has no joints for the clinic.
   const report=doc.parts.length===1?{findings:[],rows:[{...doc.parts[0],index:0,kind:'Plate',step:1,w:16,d:16,address:'A1–P16'}]}:clinic.analyze(doc).report
   const parts=new Map(doc.bom.map(p=>[p.id+'_'+p.color,p]))
   const lines=doc.steps.map((ids,i)=>({step:i+1,ids,findings:[]}))
   const rows=report.rows.map(row=>{
     const sku=parts.get(row.id+'_'+row.color)
     return {...row,sku,element:sku.element_id}
   })
   for(const f of report.findings){
     const steps=new Set(f.targets.map(k=>rows[k].step))
     for(const step of steps)lines[step-1].findings.push(f)
   }
   return {rows,lines,findings:report.findings,parts}
 }
 function status(book){
   const records=new Map(book.receipts.map((a,i)=>[a.expected,{a,i}]))
   const tests=new Map(book.checks.map((a,i)=>[a.step,{a,i}]))
   let full=0,known=0,gap=0,review=0,conflicts=0
   const items=book.doc.bom.map(p=>{
     const hit=records.get(p.element_id),r=hit?.a
     const match=r&&r.actual===p.element_id&&r.color&&r.mold&&r.lot
     const conflict=r&&r.actual&&r.actual!==p.element_id
     const need=r&&(!r.qty||match)?Math.max(0,p.qty-r.qty):null
     const confirmed=match?Math.min(p.qty,r.qty):0
     const state=!r?'待清点':conflict?'编号不符':need?'需补 '+need:!match?'待核实':'已核对'
     known+=confirmed;gap+=need||0
     if(state==='已核对')full++
     if(r&&need===null)review++
     if(conflict)conflicts++
     return {p,r,i:hit?.i??-1,confirmed,need,state,match:!!match,conflict:!!conflict}
   })
   const pending=a=>a.result==='issue'||a.result==='change'
   const unresolved=Array.from(tests.values()).filter(v=>pending(v.a))
   return {items,tests,full,known,gap,review,conflicts,unresolved,measured:new Set(book.samples.map(m=>m.expected)).size,
     unknown:items.length-records.size,pieces:book.doc.parts.length,remaining:book.doc.parts.length-known}
 }
 function encode(book){
   const raw=JSON.stringify(validate(book),null,2)+'\n'
   check(new TextEncoder().encode(raw).length<=MAX,'存档超过 8 MB，请分轮记录。')
   return raw
 }
 function measurements(book){
   const doc=book.doc,sku=new Map(doc.bom.map(p=>[p.element_id,p]))
   const cell=v=>{
     let s=String(v??'')
     if(/^[\s\uFEFF]*[=+@-]/.test(s))s="'"+s
     return '"'+s.replace(/\r?\n/g,' ').replace(/"/g,'""')+'"'
   }
   const header=['revision','sample_id','reference_part','expected_element_id','observed_element_id','lot','measured_at','instrument',
     'length_mm','width_mm','body_mm','overall_mm','stud_diameter_mm','weight_g','raw_readings','notes']
   const rows=book.samples.map(a=>{
     const means=fields.map(([k])=>a.values[k].length?precision(mean(a.values[k])):'')
     return [doc.revision,a.sample,sku.get(a.expected).id,a.expected,a.actual,a.lot,a.date,a.instrument,...means,JSON.stringify(a.values),a.note]
   })
   return '\uFEFF'+[header,...rows].map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n'
 }
 return {pine,blank,validate,encode,measurements,update,revise,describe,status,analyze,ref}
}
const api={create,FORMAT,MAX,readValues,mean,precision,fields,labels}
if(typeof module==='object'&&module.exports)module.exports=api
else window.StreetTrialCore=api
})()
