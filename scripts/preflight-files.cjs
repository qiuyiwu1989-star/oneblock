'use strict'
// Attachment adapters accept only known, bounded, one-kit interchange files.
// Never follow a URL or a .dat reference, load HTML as a page, or run a script.
const {isDeepStrictEqual:equal}=require('node:util')
const native=x=>JSON.parse(JSON.stringify(x))
const same=(a,b)=>a===b||(a!==undefined&&b!==undefined&&equal(native(a),native(b)))
const expect=(v,code,detail)=>{if(!v)throw Object.assign(Error(detail),{issue:code})}
const quantity=x=>typeof x==='string'&&/^[1-9]\d{0,4}$/.test(x)
const element=x=>typeof x==='string'&&/^[1-9]\d{2,13}$/.test(x)
const names={qty:'全套用量',pab:'个人用量',bom:'标准备料表',sample:'花灯分段用料',points:'花灯逐件定位',bags:'街景分层袋',ask:'个人逐项询价'}
const layouts={
 qty:'element_id,qty',
 pab:'elementId,quantity',
 bom:'id,rb_part,color,design_id,element_id,qty',
 sample:'element_id,qty,code,LDraw,design_id,color_code,颜色,类型,短边,长边,A灯座,B灯身,C灯盖,首用步骤,官方抽核页',
 points:'段,步骤,步内序号,件序,code,element_id,颜色,类型,LDraw,起点,横,纵,底高_板,扣点,占格',
 bags:'作品版本,袋号,模块,模块版本,拼搭步骤,LDraw 编号,颜色编号,颜色,候选元素号,数量',
 ask:'request_ref,element_id,quantity,unit_cents,available,design_id,rb_part,rb_color_id,rb_color_name,shape,evidence,check_mold,evidence_url'
}
function csv(raw){
 let end=raw.length
 while(end>0&&(raw[end-1]==='\n'||raw[end-1]==='\r'))end--
 const input=raw.slice(0,end).replace(/^\uFEFF/,'')
 const lines=input.split(/\r?\n/)
 expect(lines.length>1&&lines.length<=5001,'CSV_SIZE','CSV 需要表头和 1 至 5000 行数据。')
 function parse(s,i){
   const error='CSV 第 '+(i+1)+' 行缺列、引号有误、含换行或单元格过长。'
   expect(s.length<=8192&&!/[\u0000-\u001f\u007f]/.test(s),'CSV_ROW',error)
   const list=[]
   let j=0
   while(true){
     let value=''
     if(s[j]==='"'){
       j++;let closed=false
       while(j<s.length){
         if(s[j]!=='"'){value+=s[j++];continue}
         if(s[j+1]==='"'){value+='"';j+=2;continue}
         j++;closed=true;break
       }
       expect(closed&&(j===s.length||s[j]===','),'CSV_QUOTES',error)
     }else{
       const at=s.indexOf(',',j),end=at<0?s.length:at
       value=s.slice(j,end);j=end
       expect(!value.includes('"'),'CSV_QUOTES',error)
     }
     expect(value.length<=768&&list.length<40,'CSV_CELL',error)
     list.push(value)
     if(j===s.length)return list
     j++
   }
 }
 const cols=parse(lines[0],0)
 expect(cols.length===new Set(cols).size&&cols.every(c=>c.length>0),'CSV_HEADER','CSV 存在空列名或重复列名。')
 const rows=lines.slice(1).map((s,i)=>{
   const list=parse(s,i+1)
   expect(list.length===cols.length,'CSV_COLUMNS','CSV 第 '+(i+2)+' 行列数与表头不一致。')
   return Object.fromEntries(cols.map((c,n)=>[c,list[n]]))
 })
 return {cols,rows}
}
const family=n=>n<=8?'A':n<=15?'B':'C'
function checkTotals(type,rows,{model,B,fail}){
 const {inventory}=model,byId=new Map(inventory.map(m=>[m.element_id,m])),seen=new Set()
 let n=0
 if(type==='sample')expect(model.revision==='7a0637c7','SAMPLE_ONLY','灯座、灯身、灯盖的分段只定义于花灯 7a0637c7。')
 for(const [i,r] of rows.entries()){
   const id=type==='pab'?r.elementId:r.element_id,qty=r.qty??r.quantity,loc='第 '+(i+1)+' 条用量'
   if(!element(id)||!quantity(qty)){fail('TOTAL_FORMAT',loc+'的元素号或件数无效。请保留原始正整数。');continue}
   if(seen.has(id)){fail('TOTAL_REPEAT',loc+'重复列出元素号 '+id+'。应每个元素仅一行。');continue}
   seen.add(id);n+=Number(qty)
   const m=byId.get(id)
   if(!m){fail('TOTAL_EXTRA',loc+'多出元素号 '+id+'，请核对版本或取件范围。');continue}
   if(Number(qty)!==m.qty)fail('TOTAL_QTY','元素 '+id+' 应有 '+m.qty+' 件，附件为 '+qty+' 件。首次在第 '+m.first+' 步。')
   if(type==='bom'&&['id','rb_part','color','design_id'].some(k=>String(m[k])!==r[k])){
     fail('TOTAL_ID','元素 '+id+' 的零件、颜色或设计号不符。')
   }
   if(type==='ask'){
     if(r.request_ref!=='personal'||r.unit_cents!==''||r.available!=='')fail('NOT_PERSONAL','仅支持空白的个人逐项询价模板，不能据报价或库存推算整套用量。')
     if(['design_id','rb_part','shape','evidence','evidence_url'].some(k=>r[k]!==m[k])||
       r.rb_color_id!==String(m.color)||r.rb_color_name!==m.color_name||r.check_mold!==(m.check_mold?'YES':'')){
       fail('TOTAL_PROOF','元素 '+id+' 的款式、配色、模具提示或证据来源与目录快照不符。')
     }
   }
   if(type==='sample'){
     const t=B.types[m.id],uses=model.rows.filter(p=>p.sku===m)
     const tally=['A','B','C'].map(s=>uses.filter(p=>family(p.classic)===s).length)
     const values=[uses[0].printCode,m.id,m.design_id,m.color,B.colors[m.color],B.names[t.family],t.w,t.l,...tally,m.first,m.evidence_url]
     if(!same(values.map(String),Object.values(r).slice(2)))fail('SAMPLE_ROW','元素 '+id+' 的款式、分段数量、首用步或证据与花灯图纸不匹配。')
   }
 }
 for(const m of inventory)if(!seen.has(m.element_id))fail('TOTAL_LOST','缺少元素 '+m.element_id+'，应有 '+m.qty+' 件，首次在第 '+m.first+' 步。')
 if(n!==model.rows.length)fail('TOTAL_SUM','单套合计应为 '+model.rows.length+' 件，附件的有效行共 '+n+' 件。')
 return rows.length+' 行，'+n+' 件。无独立版本号，按元素号逐项比对。'
}
function checkPoints(rows,{model,B,fail}){
 expect(model.revision==='7a0637c7','SAMPLE_ONLY','此逐件定位表的固定分段仅适用于朱砂红花灯 7a0637c7。')
 const indices=model.canonical.flat()
 if(indices.length!==rows.length)fail('POINT_LENGTH','定位表应有 '+indices.length+' 条，实为 '+rows.length+' 条。')
 let n=0
 for(const [s,step] of model.canonical.entries())for(const [j,k] of step.entries()){
   const r=rows[n++],p=model.rows[k]
   if(!r)continue
   const values=[family(s+1),s+1,j+1,k+1,p.printCode,p.sku.element_id,B.colors[p.color],B.names[B.types[p.id].family],p.id,p.address,p.w,p.d,p.y,p.pins.length,p.area]
   const bad=Object.keys(r).filter((key,i)=>r[key]!==String(values[i]))
   if(bad.length)fail('POINT_POSE','定位第 '+n+' 条的'+bad.join('、')+'不符。应为第 '+(s+1)+' 步 '+p.address+' 横 '+p.w+' 纵 '+p.d+'，底高 '+p.y+' 板。')
 }
 return rows.length+' 条。核对起格、方向、底高、用件、扣点与步骤。'
}
function checkBags(rows,{model,B,fail}){
 expect(model.modules,'BAG_SCOPE','这份附件是三层模块分袋表，需要匹配的街景系列图纸。')
 const wanted=new Map()
 for(const [i,m] of model.modules.entries())for(const r of m.bom)wanted.set((i+1)+'/'+r.element_id,
   [model.revision,i+1,m.name,m.revision,m.steps[0]+'–'+m.steps.at(-1),r.id,r.color,B.colors[r.color],r.element_id,r.qty].map(String))
 for(const [i,r] of rows.entries()){
   const k=r.袋号+'/'+r.候选元素号,expected=wanted.get(k)
   if(!expected){fail('BAG_UNKNOWN','分袋第 '+(i+1)+' 条袋号或元素错配、重复。');continue}
   if(!same(expected,Object.values(r)))fail('BAG_ROW','第 '+expected[1]+' 袋元素 '+expected[8]+' 的版本、分步或用量不符，应为 '+expected[9]+' 件。')
   wanted.delete(k)
 }
 for(const v of wanted.values())fail('BAG_MISSING','第 '+v[1]+' 袋缺少元素 '+v[8]+'，应有 '+v[9]+' 件。')
 return '3 个模块袋，'+rows.length+' 条。逐袋核对，不能仅凭总量放行。'
}
// Reverse both project export variants. A .ldr with unsupported geometry,
// a submodel, transformed reference, external path or mixed convention fails.
function checkLDraw(text,{model,fail,B,L},file){
 const lines=text.replace(/\r?\n$/,'').split(/\r?\n/)
 const legacy=/^0 Brick World -?\d+_-?\d+ \/ [0-9a-f]{8}$/.test(lines[0])
 file.type=legacy?'LDraw 旧版 +Z':'LDraw 当前版 −Z'
 expect(lines.length<=5100&&lines.every(s=>s.length<=350),'LDR_SIZE','非本项目导出的单层 LDraw 或文件过大。')
 const rev=model.revision,d=legacy?3:4
 if(legacy){
   expect(lines[1]==='0 Name: island.ldr'&&lines[2]==='0 Author: Brick World','LDR_LEGACY','旧版 LDraw 头信息不完整。')
   if(!lines[0].endsWith('/ '+rev))fail('LDR_REVISION','旧版 LDraw 标注的作品版本不一致。')
 }else{
   expect(lines[0].startsWith('0 Brick Workshop - ')&&lines[3]==='0 // LDraw references only. Model origin: centre of bottom face. Front: -Z.',
     'LDR_HEADER','只支持本项目当前或旧版单模型 LDraw。外部编辑、子模型或无法确定正面的文件请单独核验。')
   if(lines[1]!=='0 Name: brick-'+rev+'.ldr'||lines[2]!=='0 // Local design '+rev)fail('LDR_REVISION','LDraw 的版本号与当前图纸不一致。')
 }
 const identity='1 0 0 0 1 0 0 0 1',turned=legacy?'0 0 -1 0 1 0 1 0 0':'0 0 1 0 1 0 -1 0 0'
 let step=0,j=0,n=0
 for(let z=d;z<lines.length;z++){
   const at='LDraw 第 '+(z+1)+' 行',line=lines[z].trim()
   if(line==='0 STEP'){
     if(!j||model.canonical[step]?.length!==j)fail('LDR_STEP',at+'的步骤分隔与图纸不符。')
     step++;j=0;continue
   }
   const v=line.split(/\s+/)
   expect(v.length===15&&v[0]==='1'&&v.slice(1,14).every(x=>/^-?\d{1,5}$/.test(x))&&/^[a-z0-9]+\.dat$/.test(v[14]),
      'LDR_RECORD',at+'不是受支持的标准件单行引用。停止读取，不展开外部引用。')
   const mat=v.slice(5,14).join(' '),r=mat===identity?0:mat===turned?1:null
   const id=v[14].slice(0,-4),p=model.rows[model.canonical[step]?.[j++]]
   n++
   if(!p){fail('LDR_EXTRA',at+'超出本步件数。');continue}
   if(r===null){fail('LDR_ROTATION',at+'朝向矩阵不符。检查 90° 旋转和正面约定。');continue}
   if(!Object.hasOwn(B.types,id)||id!==p.id||L.colour(p.color).ldraw_code!==Number(v[1])){
     fail('LDR_ITEM',at+'应引用 '+p.id+'.dat、色号 '+L.colour(p.color).ldraw_code+'。');continue
   }
   const t=B.types[id],w=r?t.w:t.l,l=r?t.l:t.w
   const x=8+Number(v[2])/20-w/2,y=-Number(v[3])/8-t.plates,zCell=8+(legacy?1:-1)*Number(v[4])/20-l/2
   if(x!==p.x||y!==p.y||zCell!==p.z||r!==p.r)fail('LDR_POSE',at+'反算位置或旋转不一致。第 '+(step+1)+' 步应在 '+p.address+' 底高 '+p.y+' 板。')
 }
 if(legacy?j!==0||step!==model.canonical.length:step!==model.canonical.length-1||j!==model.canonical.at(-1).length){
   fail('LDR_END','LDraw 末步或步骤总数不符。')
 }
 if(n!==model.rows.length)fail('LDR_COUNT','LDraw 仅检出 '+n+' 条标准件引用，预期 '+model.rows.length+' 条。')
 return n+' 条标准件引用。反算坐标、层高、旋转、色号与步骤。'+(legacy?'旧版正面 +Z，勿与新版混用。':'')
}
function checkGift(text,{model,B,LIB,fail}){
 const matches=[...text.matchAll(/<script id="dataset" type="application\/json">([^<]+)<\/script>/g)]
 expect(matches.length===1,'GIFT_FORMAT','只支持本项目单件礼盒 HTML 数据段。一般网页、说明书 HTML 或 PDF 不能自动比对。')
 let data
 try{data=JSON.parse(matches[0][1]);require('../web/street-gift-core.js').unpack(data)}
 catch{expect(false,'GIFT_DATA','礼盒数据段损坏或内部图纸、步骤和清单不相符。')}
 const doc=data.doc
 if(!same(doc.parts,model.parts)||doc.revision!==model.revision||!same(doc.steps,model.canonical))fail('GIFT_REVISION','礼盒中的图纸、版本或分步与核验主件不一致。')
 const selected=new Map(model.inventory.map(m=>[m.element_id,m]))
 for(const [i,r] of doc.bom.entries()){
   const m=selected.get(r.element_id),t=B.types[r.id]
   if(!m||['id','color','qty','design_id','rb_part'].some(k=>m[k]!==r[k])||!t||!same(data.catalog[i],{
     w:t.w,l:t.l,h:t.plates,family:t.family,shade:B.colors[r.color],hex:LIB.e.colors[r.color]?.hex
   })){fail('GIFT_ITEM','礼盒第 '+(i+1)+' 行与图纸或本机颜色、规格记录不一致。');continue}
   selected.delete(r.element_id)
 }
 if(selected.size)fail('GIFT_MISSING','有 '+selected.size+' 种配色件未能在礼盒中对应。')
 return '仅核对内嵌图纸、步骤、材质表。未执行或审核页面代码。'
}
function checkClinic(data,{model,report,fail}){
 const c=model.clinical
 expect(!report.clinicAttached,'CLINIC_REPEAT','同一套作品只能附一份本轮诊所记录，避免试搭状态互相覆盖。')
 expect(['revision','summary','base','rows','edges','findings','interfaces','rules'].every(k=>same(c[k],data[k])),
   'CLINIC_CHANGED','诊所记录与本次复算的模型、规则版本或检查项不符。请重检。')
 const notes=data.test_notes??[],seen=new Set(),safe=[]
 expect(Array.isArray(notes)&&notes.length<=c.findings.length+1,'CLINIC_NOTES','试拼记录条数有误。')
 for(const r of notes){
   expect(Number.isInteger(r?.finding)&&r.finding>=0&&r.finding<=c.findings.length&&!seen.has(r.finding)&&
     ['暂未发现问题','有松动或偏转','需要改版','待复测'].includes(r.result)&&r.scope===(r.finding?'检查项':'作品整体'),
   'CLINIC_NOTE','试拼记录的范围、结论或检查项序号无效。')
   safe.push({finding:r.finding,result:r.result});seen.add(r.finding)
 }
 report.clinicAttached=true;report.notes=safe
 return '复算 '+c.findings.length+' 项，附 '+safe.length+' 条自报试拼结果。未摘录私人备注。'
}
function check(file,input,api){
 const {value:text,ext}=input
 if(ext==='.ldr')return checkLDraw(text,api,file)
 if(ext==='.html'){file.type='礼盒数据段';return checkGift(text,api)}
 if(ext==='.csv'){
   file.type='清单 CSV'
   const {cols,rows}=csv(text)
   const type=Object.keys(layouts).find(k=>same(layouts[k].split(','),cols))
   expect(type,'CSV_LAYOUT','无法识别清单表头。仅支持本项目规定列序的单套用量、分层袋和花灯专表。')
   file.type=names[type]
   return type==='points'?checkPoints(rows,api):type==='bags'?checkBags(rows,api):checkTotals(type,rows,api)
 }
 if(ext==='.json'){
   file.type='数据 JSON'
   const data=JSON.parse(text)
   if(Array.isArray(data)){
     file.type='个人用量 JSON'
     expect(data.length&&data.length<=2500&&data.every(r=>r&&same(Object.keys(r).sort(),['elementId','quantity'])&&Number.isSafeInteger(r.quantity)),
        'PAB_JSON','个人用量 JSON 应只有 elementId 字符串和 quantity 整数。')
     return checkTotals('pab',data.map(r=>({...r,quantity:String(r.quantity)})),api)
   }
   if(data?.format==='brick-clinic/v1'){file.type='诊所记录';return checkClinic(data,api)}
   if(data?.format==='brick-ldraw-check/v1'){
     file.type='LDraw 导出报告'
     const expected=api.L.convert(api.model.doc).report
     if(!expected.ok||!['ok','issues','revision','release','source_sha256','part_count','step_count','items','placements','bounds','basis','origin','units','colours'].every(k=>same(expected[k],data[k]))){
       api.fail('LDR_REPORT','LDraw 导出报告的规格、放置记录或版本与本地复算不一致。')
     }
     return '仅核对导出报告。要核对实际模型，请再附 .ldr。'
   }
 }
 expect(false,'UNSUPPORTED','不支持此附件。仅接受完整单套用量、分袋、定位、诊所、LDraw 或离线礼盒数据。')
}
module.exports={csv,check,same}
