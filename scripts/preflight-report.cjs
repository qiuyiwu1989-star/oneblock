'use strict'
// Static HTML, page by page. Deliberately no source filenames, order metadata,
// recipient text, clinical comments, external assets or executable scripts.
const esc=s=>String(s??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const pad=n=>String(n).padStart(2,'0')
const mark=v=>v==='RETEST'?'待复测':v==='TRIAL'?'待试拼':'退回校正'
const fileNo=n=>n?'附 '+pad(n):'主件'
const block=(values,count,fn)=>{for(let i=0;i<values.length;i+=count)fn(values.slice(i,i+count),i)}
const table=(heads,rows,cls='')=>'<table class="'+cls+'"><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
 rows.map(cells=>'<tr>'+cells.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
const meta=(items)=>'<div class="metrics">'+items.map(([n,title])=>'<div><strong>'+esc(n)+'</strong><span>'+title+'</span></div>').join('')+'</div>'
const callout=(title,text)=>'<div class="note"><b>'+esc(title)+'</b><p>'+esc(text)+'</p></div>'
const status=s=>'<b class="badge '+s+'">'+mark(s)+'</b>'
const header=(label,name,info,statusText)=>'<div class="heading"><div><small>'+esc(label)+'</small><h1>'+esc(name)+'</h1><p>'+esc(info)+'</p></div>'+statusText+'</div>'
const key=r=>'第 '+pad(r.index)+' 件作品　／　'+(r.revision||'未取得有效版本')
const running=r=>'<div class="running"><b>'+esc(r.name)+'</b><span>'+key(r)+'</span>'+status(r.status)+'</div>'
const end='数字核验不代表实物通过。候选编号、模具、库存、材料强度与实物安全均需另验。'
const css=[
 '@page{size:A4 portrait;margin:12mm}',
 '*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}',
 'body{margin:0;padding:6mm 0;background:#eaece7;font:10pt/1.55 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;color:#223a37}',
 'h1,h2,h3,p{margin:0} h1{font:bold 19pt/1.35 "Songti SC",serif;margin:1mm 0} h2{font-size:12pt;margin:3.7mm 0 1.6mm;color:#184c43} h3{font-size:11pt;line-height:1.4}',
 '.sheet{margin:0 auto 6mm;background:white;width:208mm;padding:12mm;min-height:294mm;border-radius:4mm;box-shadow:0 4px 24px #132f3112}',
 '.page{width:184mm;min-height:270mm;display:flex;flex-direction:column}',
 '.content{margin:3mm 0;flex:1} header,footer,.heading,.running,.legend,.dual,.sign{display:flex;align-items:center;justify-content:space-between;gap:3mm}',
 'header{height:10mm;border-bottom:.45mm solid #226256;font-weight:700;color:#175b50}',
 'header .tile{display:inline-grid;grid-template-columns:1fr 1fr;gap:.5mm;padding:1mm;background:#226256;width:5.5mm;height:5.5mm;border-radius:1.2mm;margin-right:1.6mm;vertical-align:middle}',
 '.tile i{background:#fee4a9;border-radius:50%} footer{height:9mm;border-top:.25mm solid #bdceca;color:#657977;font-size:8.3pt}',
 'header small,.muted,small{font-size:8.6pt;color:#637975}code{font:8.7pt/1.3 Menlo,Consolas,monospace} .heading{min-height:23mm}.heading small{color:#256255;font-weight:700}',
 '.heading p{font-size:9pt;color:#5a6f69}.heading h1{overflow-wrap:anywhere}.badge{display:inline-block;padding:1mm 2.1mm;color:#185d4c;background:#dbf0e5;border-radius:1.3mm;white-space:nowrap;font-size:9pt}',
 '.BLOCKED{color:#9f3125;background:#ffebe5}.RETEST{background:#fff0ce;color:#854600}.heading .badge{font-size:12pt;padding:2.2mm 3.6mm}',
 '.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:1.6mm;margin:3mm 0}.metrics div{padding:2.5mm 3mm;background:#eff5f1;border-radius:2mm}',
 '.metrics strong{display:block;font-size:16pt;color:#104e43;line-height:1.3}.metrics span{font-size:8.7pt;color:#436b61}',
 '.note{background:#fbf5e7;border-left:.85mm solid #d79f4f;padding:2.5mm 3.2mm;color:#604229;font-size:9pt;margin:3mm 0}.note p{margin:.8mm 0 0}',
 '.bar{margin:3mm 0 2.4mm;border:1px solid #d6e0dd;padding:2.8mm;border-radius:2mm;font-size:9pt}',
 '.bar p+p{margin-top:.8mm}.bar b{margin-right:3mm;color:#176256}',
 'table{border-collapse:collapse;width:100%;font-size:9pt;text-align:left}td,th{height:8.5mm;padding:.85mm 1.2mm;border-bottom:.2mm solid #dde6e0;vertical-align:middle;white-space:nowrap}',
 'th{background:#edf3f0;color:#3e625c;text-align:left;font-size:8.6pt}.files td{height:8mm}.files td:last-child{width:82mm;white-space:normal;line-height:1.38;font-size:8pt}',
 '.rolling{font-size:8.8pt;line-height:1.8;color:#4d645e}.running{border-bottom:.25mm solid #e0e7e3;padding:1mm 0 2mm;font-size:9pt}.running b:first-child{max-width:94mm;overflow-wrap:anywhere}',
 '.sign{padding:3mm 0;font-size:9.4pt}.sign.full{border-bottom:.2mm solid #d7dfda;margin-bottom:2mm}',
 '.line{border-bottom:.2mm solid #a5b2a9;display:inline-block;min-width:28mm;height:5mm}.line.wide{min-width:58mm}',
 '.issue{display:grid;grid-template-columns:30mm 1fr;gap:3mm;padding:2.5mm 0;border-bottom:.2mm solid #e3d3ca;align-items:center;font-size:9.5pt}',
 '.issue code{display:block;font-size:7.9pt;color:#8e4031}.issue b{color:#8e4031}',
 '.duo{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:3mm}.duo div{border:.2mm solid #cfddd4;border-radius:2mm;padding:3mm;font-size:9pt}.duo h3{margin-bottom:1.6mm;color:#1c6051}',
 '.task{display:grid;grid-template-columns:46mm 1fr;gap:3.2mm;align-items:center;min-height:50mm;padding:1.3mm 0 2.5mm;border-bottom:.2mm dashed #949e98}',
 '.task p{font-size:9pt;line-height:1.46;margin:1.2mm 0}.task svg{width:44mm;height:44mm}.task .where{color:#176256;font-size:8.8pt}',
 '.task b{font-size:9pt}.task .marks{font-size:8.5pt;white-space:nowrap;color:#506c68}.task .tag{display:inline-block;font-size:8pt;padding:.6mm 1.3mm;background:#f5e3c1;color:#774600;border-radius:1mm;margin-right:1.5mm}',
 '.swatch{width:3.7mm;height:3.7mm;border:.2mm solid #879a94;border-radius:.8mm;display:inline-block;margin-right:1mm;vertical-align:middle}',
 '.materials td{height:8mm;font-size:8.9pt;line-height:1.28}.materials td:last-child{color:#6d4b27}.materials td:first-child{font-size:12pt}.materials th{font-size:8.3pt}',
 '.materials tr td:nth-child(6){text-align:right;padding-right:3mm}.lineup td{height:9mm}.lineup td:nth-child(2){white-space:normal;overflow-wrap:anywhere;max-width:64mm}',
 '@media print{body{padding:0;background:#fff}.sheet{padding:0;width:184mm;min-height:270mm;box-shadow:none;margin:0;border-radius:0;break-after:page}.sheet:last-child{break-after:auto}}'
].join('')
function picture(t){
 const [x,z,w,d]=t.footprint
 let art='<rect width="160" height="160" fill="#f3f6f2" stroke="#b0c1ba"/>'
 for(let i=0;i<16;i++){
   art+='<text x="'+(i*10+5)+'" y="-4">'+String.fromCharCode(65+i)+'</text><text x="-8" y="'+(i*10+8)+'">'+(i+1)+'</text>'+
     '<path d="M'+i*10+' 0v160M0 '+i*10+'h160" fill="none" stroke="#d5dfda" stroke-width=".6"/>'
 }
 art+='<rect x="'+(x*10)+'" y="'+(z*10)+'" width="'+w*10+'" height="'+d*10+'" fill="'+esc(t.shade)+'" stroke="#1a3936" stroke-width="1.6"/>'
 for(let j=z;j<z+d;j++)for(let i=x;i<x+w;i++){
   const k=j*16+i
   art+=t.pins.includes(k)?'<circle cx="'+(5+i*10)+'" cy="'+(5+j*10)+'" r="2.8" fill="#efffea" stroke="#14433f" stroke-width="1"/>':
     '<path d="M'+(i*10+2)+' '+(j*10+8)+'l6 -6" stroke="#fff" stroke-width="3"/><path d="M'+(i*10+2)+' '+(j*10+8)+'l6 -6" stroke="#322212" stroke-width="1.3"/>'
 }
 return '<svg viewBox="-18 -14 183 179" role="img" aria-label="本件位置与下方支承" font-size="8" font-weight="650" fill="#415850" text-anchor="middle">'+art+'</svg>'
}
function render(batch){
 const pages=[],summary=batch.summary,teaching=batch.mode==='exercise'
 const add=(heading,body)=>pages.push({heading,body})
 const how='报告依次对应命令行的主件与附件。短码为文件 SHA-256 前 12 位，完整值在 JSON。未附文件不在结论内。'
 const signature='<div class="sign"><span>试制员 <i class="line"></i></span><span>日期 <i class="line"></i></span><span>复核人 <i class="line"></i></span></div>'
 if(summary.works>1)block(batch.reports,9,(list,start)=>{
   add('批次总览',header(teaching?'故障练习，请勿投料':'试制员工作单','单套图纸与附件交叉核验',how,'')+
     meta([[summary.works,'作品图纸'],[summary.attachments,'提交的附件'],[summary.blocked,'退回校正'],[summary.retest,'实拼问题待复测']])+
     '<h2>本批作品　'+(start+1)+'–'+(start+list.length)+'</h2>'+
     table(['序号','名称','复算版本','件数','附件','差异','处理'],list.map(r=>[
       pad(r.index),esc(r.name),'<code>'+esc(r.revision)+'</code>',esc(r.measure.pieces),r.files.length-1,r.totalIssues,status(r.status)]),'lineup')+
     '<div class="duo"><div><h3>01　文件先行</h3>不同款式与颜色的漏件和多件可能互相抵销。附件按元素号、位置或分步反查，不能只看总数。</div>'+
     '<div><h3>02　再做实拼</h3>先核对起始板和方向，按步骤试搭。记录松动、变形、搭建顺序与说明书歧义，修改后用同版文件重新检查。</div></div>'+
     callout('结果边界','退回校正的作品先更换不一致的文件。待复测的作品先解决已报告的问题。待试拼仅表示所检数字资料未发现冲突，不授权生产、采购或交付。')+signature)
 })
 for(const r of batch.reports){
   const s=r.measure,valid=r.status!=='BLOCKED'
   const calc=(n,u='')=>n==null?'未核':n+u
   const missing=r.files.length===1
   const stats=meta([[s.pieces??'—','图纸件数'],[s.skus??'—','配色件种类'],[s.covered==null?'—':s.covered+' / '+s.pieces,'步骤覆盖件数'],[s.components??'—','凸点连通组']])
   const analysis='<div class="bar"><p><b>几何</b>'+calc(s.collisionPairs,' 对重叠')+'　·　'+calc(s.height,' 板高')+'　·　主体模数 '+calc(s.bodyHeightMm,' mm')+'　·　标准 '+calc(s.expectedSteps,' 步')+'</p>'+
    '<p><b>接合</b>'+calc(s.contacts,' 个凸点')+'　·　'+calc(s.joints,' 对相连件')+'　·　'+calc(s.crossed,' 件跨接多件')+'　·　'+calc(s.weak,' 件支撑不足半数')+'</p>'+
    '<p><b>选料</b>图示已抽核 '+calc(s.officialKinds,' 种')+'　·　待复核 '+calc(s.reviewKinds,' 种')+'　·　'+calc(s.moldKinds,' 种设计号需核实模具')+'</p></div>'
   const slots=files=>table(['序','资料类型','文件短码','核验','已检查的范围'],files.map(f=>[
     fileNo(f.index),esc(f.type),'<code>'+esc(f.sha256?.slice(0,12))+'</code>',
     f.status==='MATCH'?'相符':f.status==='BLOCKED'?'<b class="BLOCKED">退回</b>':'跳过',esc(f.detail)]),'files')
   let note=valid?callout('下一步', '纸面复核 '+r.tasks.length+' 项'+(r.holds?'，另有 '+r.holds+' 条未解决的试搭记录':'')+'。'+(missing?'本件只有图纸，未核对其他文件。':'仅比对表中实际提交的文件。')+'现场核对实物、说明书、装配顺序和完整性。'):
      callout('请暂停备料','发现 '+r.totalIssues+' 处差异，跳过 '+r.skipped+' 个附件。转下一页定位。纠正后重新核验整件，与旧版文件分开保存。')
   add('资料核对',header(key(r),r.name,teaching?'课堂练习，含人为故障，不适用生产。':missing?'只收到主件，未核附件。':'主件按原图纸复算，附件按提交顺序编号。',status(r.status))+
     stats+analysis+'<h2>主件和附件'+(r.files.length>8?'　·　续见下页':'')+'</h2>'+slots(r.files.slice(0,8))+note+'<p class="rolling">'+how+' 图示抽核取自本机证据库，未实时查询官网或现货。</p>'+signature)
   if(r.files.length>8)add('资料核对 · 续',running(r)+'<h2>其余附件</h2>'+slots(r.files.slice(8))+callout('文件定位',how)+signature)
   if(!valid){
     block(r.issues,11,(list,start)=>add('退回单',running(r)+'<h2>差异定位　'+(start+1)+'–'+(start+list.length)+' / '+r.totalIssues+'</h2>'+
       '<p class="rolling">图纸件序、步骤、清单行均从 1 起。材料数量按一套比较。请在源设计或原始表格修正，勿改动归档文件。</p>'+
       list.map(v=>'<div class="issue"><div><b>'+fileNo(v.file)+'</b><code>'+esc(v.code)+'</code></div><div>'+esc(v.detail)+'</div></div>').join('')+
       callout('更换后复核',r.issues.length===r.totalIssues?'逐条复核以上问题。总量相同也可能有漏件、错色、错位或重复步骤。':'每份文件只列前 50 处差异。修正后请重新检查，直至全部差异解决。')+signature))
     continue
   }
   let sections=''
   if(r.sections.length){
     sections='<h2>三层街景逐袋复核</h2>'+table(['袋','板高起点','模块版本','步号','件数','取下后','下层接点'],r.sections.map(v=>
       [v.i,v.start,v.revision,v.first+'–'+v.last,v.count,v.components+' 组',v.contacts||'起始板']))+
       '<p class="rolling">□ 先拆顶层，再试中层。检查跨层处是否误扣、饰件干涉或离座。两层接口各核对 C、D、H、I、M、N 列的第 3 和第 9 行。只检查整套分层，不核扩展包差额。</p>'
   }
   add('现场试拼',running(r)+'<h2>拿到样件后，请另一位同事对照图册试搭</h2>'+
     '<div class="bar"><p>□ 先核对候选元素号、规格、成色及起始板方向。预备 '+s.pieces+' 件，按 '+s.expectedSteps+' 步逐步清点。</p>'+
     '<p>□ 独立读图试拼。记录首次疑惑或装错的步号、手指无法按压的位置、松动和变形。</p>'+
     '<p>□ 托住底板平放，检查接缝、翘曲、可动部位及移位后松脱情况。不要用单件提起整套。</p>'+
     '<p>□ 最后对比成品、材料余量与图册。试拼人员和复核人员分别记录意见。</p></div>'+
     sections+'<h2>实物记录</h2><p class="rolling">诊所规则发现 '+r.findings+' 项，另选 '+(r.tasks.length-r.findings)+' 个留空件待试。'+
     (r.clinicAttached?'已附 '+r.notes.length+' 条自报记录，其中 '+r.holds+' 条需复测。':'未附诊所记录。')+' 报告不摘录私人备注。</p>'+
     callout('整体记录',r.notes.find(q=>!q.finding)?.result||'尚未收到整体实物试搭结论，现场填写。')+
     ['样件与批号','图册疑问','缺件或多件','松动位置','需要修改','复测安排'].map(x=>'<div class="sign full"><b>'+x+'</b><span>　　　　　　　　　　　　　　　　　</span></div>').join('')+signature)
   block(r.tasks,4,(list,start)=>{
     add('试拼定位',running(r)+'<h2>复核卡　'+(start+1)+'–'+(start+list.length)+' / '+r.tasks.length+'</h2>'+
       '<p class="rolling">左后角 A1，第 16 行朝你。小图只标所选件，圆点为接合位置，斜线为下方留空。通缝项标首件。</p>'+
       list.map(t=>{
         const note=t.finding?r.notes.find(n=>n.finding===t.finding)?.result:null
         return '<article class="task">'+picture(t)+'<div><h3><span class="tag">'+(t.finding?'检查 '+t.finding:'补充')+'</span>'+esc(t.tag)+'</h3>'+
           '<div class="where">第 '+t.step+' 步　#'+t.part+'　'+t.address+'　'+esc(t.name)+'　扣点 '+t.contacts+'/'+t.area+'</div>'+
           '<p>'+esc(t.why)+' '+esc(t.action)+'</p><div class="marks">'+(note?'记录 '+esc(note)+'　':'')+'□ 稳定　□ 松动　□ 需改　□ 复测</div></div></article>'
       }).join(''))
   })
   block(r.materials,22,(items,start)=>{
     add('材料核对',running(r)+'<h2>实物逐项清点　'+(1+start)+'–'+(start+items.length)+' / '+s.skus+' 种</h2>'+
       '<p class="rolling">本页 '+items.reduce((a,x)=>a+x.qty,0)+' 件。全套 '+s.pieces+' 件，已抽核图示 '+s.officialPieces+' 件，其余 '+s.reviewPieces+' 件先查实物。按实际图纸选定元素，不自动替换。</p>'+
       table(['核','配色与规格','款式 / 色号','设计号','候选元素','件数','首用步','核对项'],items.map(t=>[
         '□','<i class="swatch" style="background:'+esc(t.shade)+'"></i>'+esc(t.description),esc(t.id)+' / '+t.color,esc(t.design_id),'<code>'+esc(t.element_id)+'</code>',t.qty,t.first,
         (t.evidence==='community'?'待核':'图示')+(t.check_mold?' · 模具':'')+(t.alternate?' · 备选':'')]),'materials')+
       '<p class="rolling">「图示」为目录快照已有图示抽核。「待核」需确认相应实物。「模具」请核对设计号差别。「备选」为非首选候选号，防止重新导出时变更。显示颜色仅作参考。</p>'+signature)
   })
 }
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; base-uri &#39;none&#39;; form-action &#39;none&#39;"><title>积木工厂 · 试制核验</title><style>'+css+'</style></head><body>'+
   pages.map((p,i)=>'<main class="sheet"><div class="page"><header><span><span class="tile"><i></i><i></i><i></i><i></i></span>积木工厂　／　'+p.heading+'</span><small>'+(teaching?'故障教学':'试制核验')+'　'+esc(batch.batchId)+'</small></header><section class="content">'+p.body+'</section>'+
     '<footer><span>'+end+'</span><b>'+pad(i+1)+' / '+pad(pages.length)+'</b></footer></div></main>').join('')+'</body></html>'
}
module.exports={render}
