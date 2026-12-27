// Local planning only. No persistence, payment, order placement or seller connection.
(function(){
'use strict'
const amount=n=>'¥'+(n/100).toFixed(2)
const price=n=>'¥'+(n/10000).toFixed(4).replace(/(\.\d\d)0+$/,'$1').replace(/(\.\d{3})0$/,'$1')
const reject=message=>{throw Error(message)}
function decimal(s,places,label){
 const v=String(s).trim()
 if(!v||!/^(?:\d+\.?\d*|\.\d+)$/.test(v))reject('请填写'+label+'，使用非负数。')
 const [a,b='']=v.split('.')
 if(b.length>places)reject(label+'最多保留 '+places+' 位小数。')
 const n=Number(a+b.padEnd(places,'0'))
 if(!Number.isSafeInteger(n))reject(label+'数值过大。')
 return n
}
// The requested columns are ID and price. Extra columns are informational.
function parsePrices(text){
 const lines=text.replace(/^\uFEFF/,'').split(/\r\n?|\n/)
 function fields(line,row){
  const out=[]
  let i=0
  do{
    let entry=''
    if(line[i]==='"'){
      i++
      while(i<line.length){
        if(line[i]==='"'){
          if(line[i+1]!=='"')break
          i++
        }
        entry+=line[i++]
      }
      if(line[i++]!=='"'||i<line.length&&line[i]!==',')reject('第 '+row+' 行引号不完整，请使用单行字段。')
    }else{
      const j=line.indexOf(',',i),end=j<0?line.length:j
      entry=line.slice(i,end);i=end
      if(entry.includes('"'))reject('第 '+row+' 行的引号格式错误。')
    }
    out.push(entry.trim());i++
  }while(i<=line.length)
  return out
 }
 const header=fields(lines[0],1).map(x=>x.toLowerCase())
 function column(names){
   const matches=header.flatMap((x,i)=>names.includes(x)?[i]:[])
   if(matches.length!==1)reject('请用 CSV 模板，表头 element_id 和 unit_price 各保留一列。')
   return matches[0]
 }
 const id=column(['element_id','elementid','带色件号','元素号']),unit=column(['unit_price','unit_price_cny','单价','单价（元）','单价(元)'])
 const prices=new Map()
 for(let i=1;i<lines.length;i++){
   if(!lines[i].trim())continue
   const row=fields(lines[i],i+1),key=row[id],prefix='第 '+(i+1)+' 行'
   if(row.length!==header.length||!/^\d+$/.test(key))reject(prefix+'列数或元素号不正确。')
   if(prices.has(key))reject(prefix+'元素号 '+key+' 重复，请合并同一元素的单价。')
   prices.set(key,row[unit]===''?null:decimal(row[unit],4,prefix+'的单价'))
 }
 return prices
}
function template(bom){
 const totals=new Map()
 for(const p of bom){
  const key=String(p.element_id)
  totals.set(key,(totals.get(key)||0)+p.qty)
 }
 return '\uFEFFelement_id,unit_price,qty\r\n'+[...totals].map(([id,n])=>id+',,'+n).join('\r\n')
}
// Price inputs have four decimal places in yuan. Round each line to fen, then sum.
// All money fields ending in _fen are in CNY cents. Shares are in basis points.
function calculate(pack,fields,mode,table){
 const indexed=mode==='csv'
 if(indexed&&!table)reject('请选择单价 CSV。所有用到的元素号都需要有单价。')
 const missing=indexed?[...new Set(pack.bom.map(p=>String(p.element_id)).filter(id=>table.get(id)==null))]:[]
 if(missing.length)reject('缺少 '+missing.length+' 个元素号的单价，暂停试算。请补齐 '+missing.slice(0,6).join('、')+(missing.length>6?' 等。':'。'))
 const avg=indexed?null:decimal(fields.average,4,'平均单价')
 const bags=Number(fields.bags)
 if(!/^\d+$/.test(fields.bags)||!Number.isSafeInteger(bags)||bags<1||bags>pack.parts.length)reject('分袋数应为 1 到 '+pack.parts.length+' 之间的整数。')
 const inputs={method:mode,average_unit_cny:avg===null?null:avg/10000,bags,
   bag_unit_fen:decimal(fields.bag,2,'每袋成本'),print_fen:decimal(fields.print,2,'印刷费'),
   packaging_fen:decimal(fields.wrap,2,'包装费'),delivery_fen:decimal(fields.ship,2,'物流费'),
   platform_fen:decimal(fields.platform,2,'平台服务费'),creator_bps:decimal(fields.share,2,'创作者分成比例')}
 if(inputs.creator_bps>=10000)reject('创作者分成需小于 100%。')
 const lines=pack.bom.map(p=>{
   const rate=indexed?table.get(String(p.element_id)):avg
   const cost=Math.floor((rate*p.qty+50)/100)
   return {...p,color_name:B.colors[p.color],unit_cny:rate/10000,subtotal_fen:cost}
 })
 const parts=lines.reduce((s,p)=>s+p.subtotal_fen,0)
 const bagging=bags*inputs.bag_unit_fen
 const cost=parts+bagging+inputs.print_fen+inputs.packaging_fen+inputs.delivery_fen
 const base=cost+inputs.platform_fen
 if(!Number.isSafeInteger(base*10000))reject('金额过大，请检查输入的单价与费用。')
 const total=Math.round(base*10000/(10000-inputs.creator_bps))
 const result={parts_fen:parts,bagging_fen:bagging,fulfilment_fen:cost,platform_fen:inputs.platform_fen,creator_fen:total-base,sale_fen:total}
 return {format:'brick-world/quote-v1',state:'DRAFT',currency:'CNY',name:pack.name,module_id:pack.module_id,
   revision:pack.revision,parts_count:pack.parts.length,steps_count:pack.steps.length,review_overhang_count:pack.review_overhang_count,
   note:'本地试算草稿。预填费用和比例均为演示假设。元素号待核，未确认货源、试拼、支付或结算。每单一套，金额字段 _fen 为人民币分，单价 _cny 为元，分成 _bps 为万分比。',
   assumptions:inputs,items:lines,result}
}
function split(q){
 const a=q.assumptions,r=q.result
 const rows=[
   ['零件小计',r.parts_fen],['分袋 '+a.bags+' 袋 × '+amount(a.bag_unit_fen),r.bagging_fen],
   ['印刷、包装、物流',a.print_fen+a.packaging_fen+a.delivery_fen],
   ['履约成本',r.fulfilment_fen],['平台服务费',r.platform_fen],['创作者分成 '+a.creator_bps/100+'%',r.creator_fen]]
 return '<div class="q-total"><small>每套试算售价</small><strong>'+amount(r.sale_fen)+'</strong></div>'+
   rows.map(([s,n],i)=>'<div class="q-line '+(i===3?'q-sub':'')+'"><span>'+s+'</span><b>'+amount(n)+'</b></div>').join('')
}
function detail(q){
 return '<table><thead><tr><th>零件号</th><th>颜色</th><th>候选元素号</th><th>数量</th><th>单价</th><th>小计</th></tr></thead><tbody>'+
 q.items.map(p=>'<tr><td>'+esc(p.id)+'</td><td>'+esc(p.color_name)+'</td><td>'+esc(p.element_id)+'</td><td>'+p.qty+'</td><td>'+price(Math.round(p.unit_cny*10000))+'</td><td>'+amount(p.subtotal_fen)+'</td></tr>').join('')+'</tbody></table>'
}
const rule='售价按履约成本加平台服务费，再除以（1 − 分成比例）。零件逐行四舍五入到分。平台服务费未扣税费等支出。'
function documentHTML(q){
 const a=q.assumptions
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(q.name)+' 询价草稿</title>'+
 '<style>@page{size:A4;margin:14mm}body{max-width:820px;margin:30px auto;padding:0 14px;color:#142942;font:14px/1.65 Arial,"PingFang SC",sans-serif}small{color:#536885}h1{margin:0;font-size:23px}p{margin:10px 0}.q-total,.q-line{display:flex;justify-content:space-between;align-items:center}.q-total strong{font-size:25px;color:#1168ed}.q-line{padding:4px 0;border-top:1px solid #d8e1ed}.q-sub{font-weight:700}table{width:100%;border-collapse:collapse;text-align:left}td,th{padding:6px;border-bottom:1px solid #e0e7f0}th{background:#eff5fd}tr{break-inside:avoid}button{float:right;padding:8px 16px}section{overflow:auto}@media print{body{font-size:10pt;padding:0;margin:0}button{display:none}section{overflow:visible}}</style>'+
 '<button onclick="window.print()">打印</button><h1>'+esc(q.name)+' · 询价草稿</h1><small>积木工厂　地块 '+esc(q.module_id)+'　布局版本 '+esc(q.revision)+'　'+q.parts_count+' 件　'+q.steps_count+' 步</small>'+
 '<p>每单一套，人民币计价。预填金额与分成均为演示假设。请核对元素号、单价、可供数量和交期。未确认库存，未实物试拼，未下单或结算。</p>'+
 '<p>'+(a.method==='csv'?'按本地 CSV 逐元素计价':'按平均单价 '+price(Math.round(a.average_unit_cny*10000))+' 估算')+'。每单印刷 '+amount(a.print_fen)+'，包装 '+amount(a.packaging_fen)+'，物流 '+amount(a.delivery_fen)+'。</p>'+
 split(q)+'<p><small>'+rule+'</small></p><h2>用料明细</h2><section>'+detail(q)+'</section></html>'
}
const css='<style>'+
 '#qPanel{font-variant-numeric:tabular-nums}#qPanel .q-grid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:22px;margin:14px 0}'+
 '#qPanel .q-edit{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px}#qPanel label{display:block;color:#475d77;font-size:13px}#qPanel label input{margin-top:4px;width:100%;color:var(--ink);font-weight:560;font-size:15px;padding:8px 10px}'+
 '#qPanel .q-span{grid-column:1/-1}#qPanel .seg{margin:0 0 10px}#qPanel .note{margin:9px 0 0}#qPanel .q-summary{background:#f2f7ff;border-radius:16px;padding:15px 17px;overflow-wrap:anywhere}'+
 '#qPanel .q-total{display:grid;gap:3px;margin-bottom:10px}#qPanel .q-total strong{font-size:29px;line-height:1.2;color:var(--blue)}#qPanel .q-line{display:flex;justify-content:space-between;gap:7px;margin:9px 0;font-size:13px}'+
 '#qPanel .q-sub{font-weight:700;padding-top:10px;border-top:1px solid #d4e1f0}#qPanel .q-line b{white-space:nowrap}#qPanel .q-warn{font-size:13px;color:#a34213;line-height:1.7}'+
 '#qPanel .q-source{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px}#qPanel .q-source button{padding:7px 11px;font-size:13px}#qPanel .q-file{overflow-wrap:anywhere}'+
 '#qPanel summary{cursor:pointer;color:var(--blue);padding:5px 0;font-weight:560}#qPanel .sheet{margin-top:8px;max-height:235px}#qPanel th,#qPanel td{padding:9px 11px}#qPanel th{position:sticky;top:0}'+
 '@media(max-width:640px){#qPanel .q-grid{grid-template-columns:minmax(0,1fr);gap:12px}#qPanel label input{font-size:16px}#qPanel .q-summary{padding:14px}#qPanel .q-title{flex-wrap:wrap;gap:5px}#qPanel .q-total{display:flex;justify-content:space-between;align-items:center}}'+
 '</style>'
window.showQuote=function showQuote(pack){
 const field=(name,label,value)=>'<label>'+label+'<input inputmode="'+(name==='bags'?'numeric':'decimal')+'" name="'+name+'" value="'+value+'" autocomplete="off"></label>'
 const html=css+'<div id="qPanel"><div class="split q-title"><h3>'+esc(pack.name)+' · '+pack.parts.length+' 件 / '+pack.bom.length+' 种配色件</h3><small>布局版本 '+esc(pack.revision)+'</small></div>'+
 '<div class="note">每单一套，人民币计价。所有预填金额和比例均为可调演示假设，未核市场价或库存。下载仅保存本地草稿。</div>'+
 '<div class="q-grid"><div><div class="seg"><button data-mode="average">按平均价估算</button><button data-mode="csv">导入逐件单价</button></div>'+
 '<div class="q-edit"><div id="qAverage">'+field('average','平均单价（元 / 件）','0.50')+'</div>'+
 '<div id="qCsv" class="q-span" hidden><div class="q-source"><button class="border" id="qPick">'+icon('upload')+'单价 CSV</button><button id="qTemplate" class="blue">'+icon('download')+'下载模板</button></div><input id="qFile" type="file" accept=".csv,text/csv" hidden><small class="q-file">填写 unit_price（元），匹配 element_id。数量以当前布局为准。</small></div>'+
 '<div id="qShare">'+field('share','创作者占售价（%）','10')+'</div><div>'+field('bags','袋数（预填步数）',pack.steps.length)+'</div><div>'+field('bag','分袋成本（元 / 袋）','0.20')+'</div>'+
 '<div>'+field('print','印刷（元 / 单）','3.00')+'</div><div>'+field('wrap','包装（元 / 单）','2.00')+'</div><div>'+field('ship','物流（元 / 单）','8.00')+'</div><div>'+field('platform','平台服务费（元 / 单）','5.00')+'</div>'+
 '</div></div><div class="q-summary" aria-live="polite"></div></div>'+
 '<details><summary>查看用料与单价</summary><div class="sheet"></div></details></div>'
 dialog('成本与售价试算',html,action('close','关闭')+
 '<button class="border" id="qJson">'+icon('file-down')+'试算 JSON</button><button class="primary" id="qSave">'+icon('download')+'下载询价单</button>',true)
 const root=document.getElementById('qPanel'),modal=root.closest('dialog'),find=s=>modal.querySelector(s)
 const toggles=root.querySelectorAll('[data-mode]'),file=find('#qFile'),details=find('details'),unitInfo=find('.q-file')
 const key='地块_'+pack.module_id+'_'+pack.revision
 let mode='average',prices=null,error='',result=null,reading=0
 function refresh(){
   if(!root.isConnected)return
   for(const el of toggles){
     const active=el.dataset.mode===mode
     el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active))
   }
   find('#qAverage').hidden=mode!=='average'
   find('#qCsv').hidden=mode!=='csv'
   find('#qShare').classList.toggle('q-span',mode==='csv')
   let warning=''
   result=null
   try{
     if(mode==='csv'&&error)reject(error)
     const values=Object.fromEntries([...root.querySelectorAll('input[name]')].map(n=>[n.name,n.value.trim()]))
     result=calculate(pack,values,mode,prices)
   }catch(e){warning=e.message}
   find('.q-summary').innerHTML=result?split(result)+'<small>'+rule+'</small>':'<div class="q-warn" role="alert">'+esc(warning)+'</div>'
   details.hidden=!result
   find('.sheet').innerHTML=result&&details.open?detail(result):''
   find('#qJson').disabled=find('#qSave').disabled=!result
 }
 root.oninput=ev=>{if(ev.target.name)refresh()}
 for(const el of toggles)el.onclick=()=>{mode=el.dataset.mode;refresh()}
 details.ontoggle=()=>{if(details.open&&result)find('.sheet').innerHTML=detail(result)}
 find('#qTemplate').onclick=()=>download(key+'_单价模板.csv',template(pack.bom),'text/csv;charset=utf-8')
 find('#qPick').onclick=()=>file.click()
 file.onchange=async()=>{
   const f=file.files[0];if(!f)return
   const ticket=++reading;file.value=''
   prices=null;error='正在读取本地文件…';unitInfo.textContent=f.name;refresh()
   try{
     if(f.size>8000000)reject('请选择小于 8 MB 的 CSV 文件。')
     const content=await f.text()
     if(ticket!==reading||!root.isConnected)return
     prices=parsePrices(content);error=''
   }catch(e){if(ticket===reading)error=e.message}
   if(ticket===reading)refresh()
 }
 find('#qJson').onclick=()=>{if(result)download(key+'_询价草稿.json',JSON.stringify(result,null,2),'application/json')}
 find('#qSave').onclick=()=>{if(result)download(key+'_询价草稿.html',documentHTML(result),'text/html;charset=utf-8')}
 refresh()
}
})()
