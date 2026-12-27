'use strict'
// A producer may export multiple representations independently. Inspect their
// actual contents. Never regenerate a missing attachment and pass it off as read.
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto')
const root=path.join(__dirname,'..')
const ctx=require('./street-server.cjs').library(),{B,LIB}=ctx
for(const name of ['street-review','street-kit-check']){
 const file=path.join(root,'web',name+'.js')
 vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file})
}
const clinic=require('../web/street-clinic-core.js').create(B)
const L=require('../web/street-ldraw.js').create(B,LIB)
const supply=require('../web/street-market-supply.js')
const identify=require('./preflight-files.cjs')
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)
const uint=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const same=identify.same
const key=p=>p.id+'/'+p.color
const cell=(x,z)=>String.fromCharCode(x+65)+(z+1)
const sum=(list,f)=>list.reduce((v,x)=>v+f(x),0)
const sha256=b=>crypto.createHash('sha256').update(b).digest('hex')
const bytes=file=>fs.readFileSync(path.join(root,file))
// Catalog references are part of a report's reproducible context. A new
// reference set requires a fresh check even if the model revision is unchanged.
const sources=['web/library.js','web/model.js','web/street-review.js','web/street-kit-check.js','web/street-clinic-core.js','web/street-ldraw.js',
 'web/street-market-supply.js','web/street-gift-core.js','data/colors/evidence.csv','scripts/preflight.cjs','scripts/preflight-core.cjs','scripts/preflight-files.cjs','scripts/preflight-report.cjs']
const evidenceRows=identify.csv(bytes('data/colors/evidence.csv').toString('utf8')).rows
const evidence=new Map(evidenceRows.map(r=>[r.element_id,r]))
function references(){
 return Object.fromEntries(sources.map(s=>[s,sha256(bytes(s))]))
}
function title(name){
 if(typeof name!=='string'||/[\x00-\x1f\x7f<>\u202a-\u202e\u2066-\u2069]|https?:|ticket=|token=|@|[a-f0-9]{20,}/i.test(name))return '待检作品'
 return Array.from(name.trim()).slice(0,28).join('')||'待检作品'
}
function issueStore(){
 const counts={},issues=[],perSlot=new Map()
 let slot=0,total=0
 function fail(code,detail){
   counts[code]=(counts[code]||0)+1;total++
   const n=perSlot.get(slot)||0
   perSlot.set(slot,n+1)
   if(n<50)issues.push({file:slot,code,detail})
 }
 return {counts,issues,fail,get total(){return total},at(n){slot=n}}
}
function read(input){
 let data
 if(input.bytes!==undefined)data=Buffer.from(input.bytes)
 else{
   const stat=fs.lstatSync(input.path)
   if(!stat.isFile()||stat.size>6000000)throw Error('FILE')
   data=fs.readFileSync(input.path)
 }
 if(!data.length||data.length>6000000)throw Error('FILE')
 const value=new TextDecoder('utf-8',{fatal:true}).decode(data)
 return {value,ext:path.extname(input.path).toLowerCase(),bytes:data.length,sha256:sha256(data)}
}
// Rebuild a true volume, not only the last part in each column. Check every
// occupied stud x stud x plate, contact edge and insertion path independently
// of B.check, so a bad file can return more than the first reason for rejection.
function geometry(doc,report,fail){
 const parts=doc.parts
 if(!Array.isArray(parts)||parts.length<2||parts.length>2500){
   fail('SIZE','需要 2 至 2500 件积木，包括一块起始板。');return
 }
 const stats=report.measure,steps=doc.steps,rows=[],partsClean=[]
 stats.pieces=parts.length
 let bad=false
 for(let i=0;i<parts.length;i++){
   const p=parts[i],pos='第 '+(i+1)+' 件'
   if(!obj(p)||typeof p.id!=='string'||!Object.hasOwn(LIB.cross,p.id)){
     fail('PART',pos+'的款式不在街区可搭建标准库。');bad=true;continue
   }
   const {id,x,z,y,r,color}=p,t=B.types[id]
   if(!Number.isInteger(color)||!B.swatches.includes(color)||!B.ids(id,color).length){
     fail('COLOUR',pos+'（'+id+'）缺有效色号或此款式配色未收录。');bad=true;continue
   }
   const w=r?t.w:t.l,d=r?t.l:t.w,h=t.plates
   if(!uint(r,0,1)||!uint(x,0,16-w)||!uint(z,0,16-d)||!uint(y,0,120-h)){
     fail('POSE',pos+'超出 16 × 16 / 120 板范围，或坐标、旋转不是规定的整数。');bad=true;continue
   }
   const clean={id,color,x,y,z,r}
   partsClean.push(clean)
   rows.push({...clean,i,w,d,h,area:w*d,address:cell(x,z),step:0,n:0,classic:0,parents:new Set(),pins:[],blockedBy:new Set()})
 }
 if(bad)return
 const revision=B.revision(partsClean)
 report.revision=revision
 if(doc.revision!==revision)fail('REVISION','声明的版本与几何复算值 '+revision+' 不同。请从同一份源图纸重新导出。')
 const base=rows.find(p=>p.id==='91405'&&!p.y&&!p.x&&!p.z)
 if(!base)fail('BASE','底面缺少款式 91405 的 16 × 16 起始薄板。')
 const volume=new Uint16Array(16*16*120),collision=new Set(),columns=Array.from({length:256},()=>[])
 let holes=0
 const each=(p,fn)=>{
   for(let z=p.z;z<p.z+p.d;z++)for(let x=p.x;x<p.x+p.w;x++)fn(x+16*z)
 }
 for(const p of rows)each(p,k=>{
   columns[k].push(p)
   for(let y=p.y;y<p.y+p.h;y++){
     const j=k+256*y,other=volume[j]
     if(!other){volume[j]=p.i+1;continue}
     const pair=other+'/'+p.i
     if(!collision.has(pair)){
       collision.add(pair)
       fail('COLLISION','第 '+other+'、'+(p.i+1)+' 件在 '+cell(k%16,k>>4)+' 底高 '+y+' 板重叠。')
     }
   }
 })
 stats.collisionPairs=collision.size
 stats.height=Math.max(...rows.map(p=>p.y+p.h))
 stats.bodyHeightMm=Number((stats.height*3.2).toFixed(1))
 const sorted=rows.slice().sort((a,b)=>a.y-b.y)
 const canonical=[]
 for(const p of sorted){
   let last=canonical.at(-1)
   if(!last||rows[last[0]].y!==p.y||last.length===12){last=[];canonical.push(last)}
   last.push(p.i);p.classic=canonical.length
 }
 stats.expectedSteps=canonical.length
 if(!Array.isArray(steps)||!steps.length||steps.length>parts.length)fail('STEPS','图纸缺步骤或步数超出件数。')
 else{
   stats.steps=steps.length
   for(const [k,indices] of steps.entries()){
     if(!Array.isArray(indices)||!indices.length||indices.length>12){
       fail('STEP_SIZE','第 '+(k+1)+' 步需要 1 至 12 个零件索引。');continue
     }
     for(const [j,n] of indices.entries()){
       if(!uint(n,0,parts.length-1)){fail('INDEX','第 '+(k+1)+' 步第 '+(j+1)+' 项的索引无效。');continue}
       if(rows[n].step){fail('REPEAT','第 '+(n+1)+' 件在第 '+(rows[n].step===k+1?'':rows[n].step+' 和第 ')+(k+1)+' 步重复使用。');continue}
       rows[n].step=k+1;rows[n].n=j+1
     }
   }
   if(!same(steps,canonical))fail('STEP_ORDER','步骤与标准分组不符。按底面由低到高，同高保留图纸顺序，每步最多 12 件。')
 }
 for(const p of rows)if(!p.step){holes++;fail('UNLISTED','第 '+(p.i+1)+' 件（'+p.address+'）没有对应步骤，应在第 '+p.classic+' 步。')}
 stats.covered=parts.length-holes
 if(collision.size||!base)return
 const graph=rows.map(()=>new Set())
 for(const p of rows){
   if(p===base)continue
   each(p,k=>{
     const j=volume[k+256*(p.y-1)]-1
     if(j>=0&&B.types[rows[j].id].family!=='Tile'){
       p.pins.push(k);p.parents.add(j);graph[j].add(p.i);graph[p.i].add(j)
     }
     if(p.step)for(const q of columns[k])if(q.y>p.y&&q.step&&q.step<=p.step)p.blockedBy.add(q.i)
   })
   const name='第 '+(p.i+1)+' 件（'+p.address+'）'
   if(!p.pins.length)fail('FLOAT',name+'没有可扣的下层凸点。检查悬空或光面板。')
   else if(p.step&&![...p.parents].some(j=>rows[j].step&&rows[j].step<p.step))fail('BEFORE_SUPPORT',name+'在第 '+p.step+' 步之前没有装好可扣的下层件。')
   if(p.blockedBy.size)fail('BLOCKED_PATH',name+'从上方落下时会被第 '+([...p.blockedBy][0]+1)+' 件挡住。')
 }
 let components=0,rootPieces=0
 const visited=new Set()
 for(const p of rows){
   if(visited.has(p.i))continue
   components++
   const bag=[p.i];visited.add(p.i)
   for(const i of bag)for(const j of graph[i])if(!visited.has(j)){visited.add(j);bag.push(j)}
   if(bag.includes(base.i))rootPieces=bag.length
 }
 Object.assign(stats,{components,rootPieces,contacts:sum(rows,p=>p.pins.length),joints:sum(rows,p=>p.parents.size),
   crossed:rows.filter(p=>p.parents.size>1).length,weak:rows.filter(p=>p.y&&p.pins.length*2<p.area).length})
 if(components!==1)fail('DETACHED','整件分成 '+components+' 个连通组。有 '+(parts.length-rootPieces)+' 件未连接到起始板。')
 if(stats.weak!==doc.review_overhang_count)fail('OVERHANG','图纸中的支撑不足半数计数与复算的 '+stats.weak+' 件不符。')
 if(components!==1||rows.some(p=>p!==base&&!p.pins.length))return
 let expected,clinical
 try{
   expected=B.pack(0,0,partsClean)
   clinical=clinic.analyze({name:report.name,parts:partsClean}).report
 }catch{fail('MODEL','标准拼搭规则未通过，不能生成实物交叉表。');return}
 const own=clinical.summary
 if(!same(canonical,expected.steps)||own.contacts!==stats.contacts||own.crossed!==stats.crossed||own.weak!==stats.weak||
   clinical.rows.some((p,i)=>p.pins.length!==rows[i].pins.length||p.step!==rows[i].classic)){
   fail('INTERNAL','体积复算与拼搭库、试拼诊所结论不一致，暂停试制。');return
 }
 return {rows,parts:partsClean,expected,clinical,canonical,base,doc,revision}
}
function materials(model,report,fail){
 const {doc,parts,rows}=model,needed=new Map(),lookup=new Map()
 for(const p of parts)needed.set(key(p),(needed.get(key(p))||0)+1)
 const stats=report.measure
 stats.skus=needed.size
 let valid=true
 const problem=(...a)=>{valid=false;fail(...a)}
 if(!Array.isArray(doc.bom)||!doc.bom.length||doc.bom.length>parts.length){
   fail('NO_BOM','图纸需要按款式和颜色汇总的完整材料表。');return false
 }
 const inventory=[],selected=new Set()
 for(const [i,r] of doc.bom.entries()){
   const ref='图纸材料表第 '+(i+1)+' 行'
   if(!obj(r)||typeof r.id!=='string'||!uint(r.color,0,999)||!needed.has(key(r))){
     problem('BOM_UNKNOWN',ref+'的款式和颜色不在模型中。');continue
   }
   const k=key(r),n=needed.get(k)
   if(lookup.has(k)){problem('BOM_REPEAT',ref+'重复列出 '+r.id+' '+B.colors[r.color]+'。');continue}
   if(r.qty!==n)problem('BOM_QTY',ref+'（'+r.id+' '+B.colors[r.color]+'）应为 '+n+' 件，表中为 '+(uint(r.qty,0,99999)?r.qty+' 件':'无效数量')+'。')
   let item
   try{item=supply.identify(B,LIB,r)}catch{problem('BOM_ELEMENT',ref+'的设计号、候选元素号或映射有误。请按款式和颜色重新选件。');continue}
   if(selected.has(item.element_id)){problem('BOM_ALIAS',ref+'与另一款式使用了同一个元素号。');continue}
   const raw=evidence.get(item.element_id),ids=B.ids(r.id,r.color)
   if(!raw||raw.part_num!==item.rb_part||Number(raw.color_id)!==item.color||raw.design_id!==item.design_id||
      Number(raw.rank)!==ids.indexOf(item.element_id)+1||raw.color_name!==item.color_name||raw.official_url!==item.evidence_url||
      (raw.official_evidence==='text_and_image'?'official_text_image':raw.official_evidence==='image'?'official_image':raw.official_evidence||'community')!==item.evidence){
     problem('EVIDENCE',ref+'与本机配色证据库不一致，需要先核对数据源。');continue
   }
   const t=B.types[r.id],m={...item,qty:n,description:B.colors[r.color]+' '+B.names[t.family]+' '+t.w+'×'+t.l,shade:LIB.e.colors[r.color].hex,
     alternate:ids[0]!==r.element_id,first:null,last:null}
   inventory.push(m);lookup.set(k,m);selected.add(item.element_id)
 }
 for(const k of needed.keys())if(!lookup.has(k))problem('BOM_MISSING','缺少 '+k+' 的有效材料行。应有 '+needed.get(k)+' 件。')
 if(lookup.size!==needed.size)return false
 const codes=new Map()
 for(const indices of model.canonical)for(const i of indices){
   const p=rows[i],m=lookup.get(key(p)),source=doc.parts[i]
   p.sku=m
   if(['element_id','rb_part','design_id'].some(id=>Object.hasOwn(source,id)&&source[id]!==m[id]))problem('PART_ID','第 '+(i+1)+' 件明确标注的编号与图纸材料表冲突。')
   if(!codes.has(m.element_id))codes.set(m.element_id,'P'+String(codes.size+1).padStart(2,'0'))
   p.printCode=codes.get(m.element_id)
   m.first??=p.classic;m.last=p.classic
 }
 const official=inventory.filter(r=>r.evidence!=='community')
 Object.assign(stats,{officialKinds:official.length,officialPieces:sum(official,r=>r.qty),reviewKinds:inventory.length-official.length,
   reviewPieces:parts.length-sum(official,r=>r.qty),moldKinds:inventory.filter(r=>r.check_mold).length,alternateKinds:inventory.filter(r=>r.alternate).length})
 model.inventory=inventory
 report.materials=inventory.slice().sort((a,b)=>Number(a.evidence!=='community')-Number(b.evidence!=='community')||
   Number(b.check_mold)-Number(a.check_mold)||a.first-b.first||Number(a.element_id)-Number(b.element_id))
 return valid
}
function modules(model,report,fail){
 const {doc,parts,canonical}=model
 if(!Object.hasOwn(doc,'series'))return
 const group=doc.series,starts=[0,18,38]
 if(group?.format!=='promenade/v1'||group.interface!=='12x8-pads-v1'||!Array.isArray(group.modules)||group.modules.length!==3){
   fail('UNSUPPORTED_SERIES','不支持此分层格式，仅能复核 promenade/v1 的三层街景。');return
 }
 const run=ctx.KitCheck.run(parts,starts)
 const metrics=['revision','count','sku','flat','weak','crossed','max','steps','ok']
 if(!run.ok||!same(run.sections,group.check?.sections)||metrics.some(k=>group.check?.[k]!==run[k])){
   fail('SERIES_CHECK','街景分层连通、路面或记录的接口指标与复算结果不一致。')
 }
 const sections=[]
 for(const [i,start] of starts.entries()){
   const m=group.modules[i],section=run.sections[i],end=starts[i+1]??120
   const inLayer=p=>p.y>=start&&p.y<end
   const slice=parts.filter(inLayer),steps=canonical.flatMap((v,k)=>inLayer(parts[v[0]])?[k+1]:[])
   const revision=B.revision(slice),bom=B.bom(slice)
   if(!m||m.start!==start||m.kind!==['shop','floor','roof'][i]||m.revision!==revision||m.count!==slice.length||!same(m.steps,steps)||!same(m.bom,bom)||
     !section||section.components!==1||i&&(section.contacts!==12||section.spanX!==12||section.spanZ!==7)){
     fail('MODULE','第 '+(i+1)+' 袋的分层、版本、清单、分步或接口不符。');continue
   }
   // A shifted pad can preserve count and overall span. Verify all six
   // paired positions from the 12x8-pads-v1 interface, not just totals.
   const expectedPins=[2,8].flatMap(z=>[2,3,7,8,12,13].map(x=>z*16+x))
   const pins=i?model.rows.filter(p=>p.y===start).flatMap(p=>p.pins).sort((a,b)=>a-b):[]
   if(i&&!same(pins,expectedPins)){
     const diff=(a,b)=>a.filter(k=>!b.includes(k)).map(k=>cell(k%16,k>>4)).join('、')||'无'
     fail('PAD_LAYOUT','第 '+(i+1)+' 袋接口凸点错位。缺少 '+diff(expectedPins,pins)+'，多出 '+diff(pins,expectedPins)+'。检查六块连接垫。')
   }
   if(model.inventory&&bom.some(r=>model.inventory.find(v=>key(r)===key(v))?.element_id!==r.element_id))fail('MODULE_ITEM','第 '+(i+1)+' 袋的分层候选件与整机不同。')
   sections.push({i:i+1,start,revision,count:slice.length,first:steps[0],last:steps.at(-1),contacts:section.contacts,components:section.components,pins:pins.map(k=>cell(k%16,k>>4))})
 }
 if(sections.length===3){report.sections=sections;model.modules=group.modules}
}
function trialPoints(model,report){
 const {clinical,rows}=model,tasks=[],seen=new Set()
 function add(p,tag,why,action,finding=0,priority=3){
   tasks.push({part:p.i+1,step:p.classic,address:p.address,id:p.id,color:p.color,area:p.area,contacts:p.pins.length,
     name:B.colors[p.color]+' '+B.names[B.types[p.id].family]+' '+p.w+'×'+p.d,
     footprint:[p.x,p.z,p.w,p.d],pins:p.pins,shade:LIB.e.colors[p.color].hex,tag,why,action,finding,priority})
   seen.add(p.i)
 }
 for(const [i,f] of clinical.findings.entries()){
   const p=rows[f.targets[0]]
   add(p,f.title,f.why,f.fix,i+1,f.priority)
   f.targets.forEach(n=>seen.add(n))
 }
 // Large overhangs and bridging plates can merit a hand check even when a
 // geometric centre stays inside the supported area. Keep one per step.
 const byStep=new Map()
 for(const p of rows){
   if(!p.y||p.pins.length===p.area||p.area<6||seen.has(p.i))continue
   const prior=byStep.get(p.classic)
   if(!prior||p.area-p.pins.length>prior.area-prior.pins.length)byStep.set(p.classic,p)
 }
 for(const p of [...byStep.values()].sort((a,b)=>a.classic-b.classic)){
   add(p,'底部有留空','该件有 '+(p.area-p.pins.length)+' 格没有下方扣点，表中展示本步同类件中留空最多的一件。','先检查两端是否对齐，沿有支承的边轻压。观察板面翘曲与下层变形，记录相邻件是否松脱。')
 }
 report.findings=clinical.findings.length
 report.tasks=tasks
}
function checkCase(job,index=1){
 const log=issueStore(),fail=log.fail
 const report={index,name:'待检作品',revision:null,measure:{},files:[],issues:log.issues,errors:log.counts,materials:[],sections:[],tasks:[],notes:[]}
 const api={B,LIB,L,report,fail}
 let model=null,canAttach=false
 const files=[job.design,...job.attachments]
 for(const [index,source] of files.entries()){
   log.at(index)
   const file={index,type:index?'附件':'图纸 JSON',status:'SKIPPED',detail:''}
   report.files.push(file)
   const start=log.total
   if(index&&!canAttach){
     file.detail='主件的几何或用料不能复算，未读取附件。'
     continue
   }
   let data
   try{
     data=read(source);file.sha256=data.sha256;file.bytes=data.bytes
   }catch{
     fail('READ','无法读取。需要 1 至 6000000 字节、UTF-8 编码、无符号链接的普通文件。')
     file.status='BLOCKED';file.detail='没有取得可核验的数据。';continue
   }
   try{
     if(index===0){
       const doc=data.ext==='.json'?JSON.parse(data.value):null
       if(!obj(doc)||doc.format!=='brick-world/v1'){
         fail('FORMAT','主件只支持单套 brick-world/v1 图纸 JSON。请勿提交存档、订单、照片或作品架备份。')
       }else{
         report.name=title(doc.name)
         if(doc.units!==B.pack(0,0,ctx.Shops.blank()).units)fail('UNITS','图纸单位说明与当前街区标准不一致。')
         model=geometry(doc,report,fail)
         if(model){
           canAttach=materials(model,report,fail)
           modules(model,report,fail)
           trialPoints(model,report)
           api.model=model
           file.detail='复算 '+model.parts.length+' 件、'+model.canonical.length+' 步、'+report.measure.skus+' 种配色件。'
         }
       }
     }else file.detail=identify.check(file,data,api)
   }catch(e){
     if(e.issue)fail(e.issue,e.message)
     else if(e instanceof SyntaxError)fail('JSON','JSON 错误。请使用原始导出文件，不要复制页面文字。')
     else fail('INVALID','数据损坏、字段嵌套过深或当前规则不能处理，未完成核对。')
     file.detail='核验中止。'
     if(!index)canAttach=false
   }
   const n=log.total-start
   file.status=n?'BLOCKED':'MATCH'
   if(n)file.detail='检出 '+n+' 处差异。'+(file.detail||'请重新导出。')
 }
 report.totalIssues=log.total
 report.skipped=report.files.filter(r=>r.status==='SKIPPED').length
 report.holds=report.notes.filter(r=>r.result!=='暂未发现问题').length
 report.status=log.total?'BLOCKED':report.holds?'RETEST':'TRIAL'
 return report
}
function audit(jobs,mode='local'){
 if(!Array.isArray(jobs)||!jobs.length||jobs.length>24||jobs.some(j=>!j.design||!Array.isArray(j.attachments)||j.attachments.length>12))throw Error('每批需 1 至 24 份单件图纸，每件最多附 12 个文件。')
 const reports=jobs.map((j,i)=>checkCase(j,i+1))
 const refs=references()
 const summary={works:reports.length,attachments:sum(reports,r=>r.files.length-1),blocked:reports.filter(r=>r.status==='BLOCKED').length,
   retest:reports.filter(r=>r.status==='RETEST').length,trial:reports.filter(r=>r.status==='TRIAL').length}
 const batchId=sha256(JSON.stringify([refs,mode,reports.map(r=>r.files.map(f=>[f.type,f.sha256||null]))])).slice(0,16)
 return {format:'brick-preflight/v1',mode,batchId,refs,summary,reports}
}
module.exports={audit,checkCase,root}
