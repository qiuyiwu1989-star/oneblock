'use strict'
;(()=>{
 const $=s=>document.querySelector(s)
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
 const money=n=>'¥'+(n/100).toFixed(2)
 const glyphs={
   refresh:'<path d="M20 9A8 8 0 1 0 20 15M20 4v5h-5"/>',
   scan:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M7 9v6m3-6v6m4-6v6m3-6v6"/>',
   left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',
   ok:'<path d="m5 12 5 5 9-10"/>',box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10M7 5l9 5"/>',
   download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
   printer:'<path d="M6 8V3h12v5M6 17H3V9h18v8h-3M6 14h12v7H6Z"/>',
   warn:'<path d="M12 3 2 21h20L12 3Zm0 6v5m0 3v.1"/>',
   bag:'<path d="M5 7h14l2 14H3L5 7Zm4 1V6a3 3 0 0 1 6 0v2m-6 6 2 2 4-5"/>',
   arm:'<path d="m5 18 2-6 6-7 6 4v4m-2 5-2-3 4-2 3 2-2 3M2 21h10M4 18h6L8 12"/><circle cx="7.5" cy="11" r="2.4"/><circle cx="13" cy="5" r="2.3"/>',
   list:'<path d="M10 6h10M10 12h10M10 18h10M4 6h1M4 12h1M4 18h1"/>'
 }
 const icon=n=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[n]+'</svg>'
 const button=(act,text,cls='',disabled=false,attrs='')=>'<button data-act="'+esc(act)+'" class="'+cls+'" '+(disabled?'disabled':'')+' '+attrs+'>'+text+'</button>'
 const pct=(n,total)=>Math.min(100,Math.round(n*100/Math.max(1,total)))
 const format=t=>new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
 const progress=(n,total)=>'<div class="progress"><i style="width:'+pct(n,total)+'%"></i></div>'
 const pricing={AWAITING_PRICE:'请先报价',QUOTED:'等买家核对',QUOTE_EXPIRED:'报价已过期',QUOTE_RETURNED:'待改报价',QUOTE_ACCEPTED:'买家已同意'}
 const status=r=>r.error?'待排查':pricing[r.stage]|| (r.status==='REVIEWED'?'已核对':r.status==='DECLINED'?'未受理':r.issue?'有差异':r.closed===r.bag_count?'待复核':r.picked?'拣件中':'待拣件')
 const tag=r=>'<span class="pill '+(r.error||r.issue||r.status==='DECLINED'?'warn':(r.status==='REVIEWED'||r.picked?'green':''))+'">'+status(r)+'</span>'
 const filterRows=(r,f)=>f==='all'||!r.error&&(f==='pending'?!['REVIEWED','DECLINED'].includes(r.status):f==='done'&&['REVIEWED','DECLINED'].includes(r.status))
 let rows=[],current=null,sandbox=true,paired=false,token='',filter='all',busy=false,timer
 const dialog=$('#confirm')
 $('#refresh').innerHTML=icon('refresh')+'<span>刷新队列</span>';$('#refresh').setAttribute('aria-label','刷新队列')
 function msg(text,persistent=false){
   const el=$('#feedback')
   el.hidden=false;el.textContent=text;clearTimeout(timer)
   timer=setTimeout(()=>{el.hidden=true},persistent?6500:2600)
 }
 async function request(data){
   const options=data?{method:'POST',headers:{'Content-Type':'application/json','X-Desk-Token':token},body:JSON.stringify(data)}:{}
   const res=await fetch(data?'/api/work':'/api/queue',{...options,cache:'no-store',redirect:'error'})
   const body=await res.json()
   if(!res.ok)throw Object.assign(Error(body.message||'未能读取订单。'),{status:res.status})
   return body
 }
 function queue(){
   const query=$('#search').value.trim().toLowerCase()
   const list=rows.filter(r=>filterRows(r,filter)&&[r.id,r.name,r.buyer].some(x=>String(x||'').toLowerCase().includes(query)))
   $('#size').textContent=rows.length+' 单'
   $('#filters').innerHTML=[['all','全部'],['pending','进行中'],['done','已处理']].map(([k,v])=>
     button('filter:'+k,v+' '+rows.filter(r=>filterRows(r,k)).length,'',false,'aria-pressed="'+(filter===k)+'"')).join('')
   $('#orders').innerHTML=list.map(r=>{
     const selected=r.id===current?.meta.id
     const title='<div class="between"><small class="mono">#'+esc(r.id.slice(-6))+'</small>'+tag(r)+'</div><b>'+esc(r.name||'无法读取此单')+'</b>'
     const info=r.error?'<p>'+esc(r.error)+'</p>':'<small>'+esc(r.buyer)+' · '+(r.basket?'合单':'单品')+' · '+money(r.total_cents)+'</small>'+
       progress(r.picked,r.supply)+'<div class="between"><small>'+r.picked+' / '+r.supply+' 件</small><small>'+r.closed+' / '+r.bag_count+' 袋</small></div>'
     return button('open:'+r.id,title+info,'ticket',!!r.error,'aria-pressed="'+selected+'"')
   }).join('')||'<div class="plain">没有匹配的订单</div>'
 }
 function block(r){
   const base=/^#[0-9a-f]{6}$/i.test(r.hex)?r.hex:'#cee4ec',num=parseInt(base.slice(1),16)
   const shade=(factor,add=0)=>'rgb('+[16,8,0].map(bit=>Math.min(255,((num>>bit)&255)*factor+add)).join(',')+')'
   const w=Math.max(r.w,r.l),h=Math.min(r.w,r.l),e=r.family==='Brick'?1.22:.48
   const point=(x,y,z)=>[x-.62*y,.27*x+.56*y-z]
   const path=(verts,fill)=>'<polygon fill="'+fill+'" points="'+verts.map(p=>point(...p).join(',')).join(' ')+'"/>'
   let body=path([[0,h,0],[w,h,0],[w,h,e],[0,h,e]],shade(.88))+path([[w,h,0],[w,0,0],[w,0,e],[w,h,e]],shade(.64))+
     path([[0,0,e],[w,0,e],[w,h,e],[0,h,e]],shade(.88,27))
   if(r.family!=='Tile'){
     for(let y=.5;y<h;y++)for(let x=.5;x<w;x++){
       const [a,b]=point(x,y,e)
       body+='<g transform="translate('+a+' '+b+')"><ellipse rx=".31" ry=".18" fill="'+shade(.66)+'"/><ellipse cy="-.15" rx=".31" ry=".18" fill="'+shade(.85,37)+'"/></g>'
     }
   }
   return '<span class="brick"><svg viewBox="'+[-.62*h-.18,-e-.38,w+.62*h+.36,w*.27+h*.56+e+.56].join(' ')+'" aria-hidden="true">'+body+'</svg></span>'
 }
 function sidebar(r,locked){
   const ready=!r.issue&&r.closed===r.bag_count&&r.picked===r.supply
   const lines=current.lines.map((l,i)=>'<li><span>'+(i+1)+'</span><div><b>'+esc(l.name)+' × '+l.quantity+'</b><small>版本 '+esc(l.revision)+'</small><small>自备 '+l.self+' 件 · 供货 '+l.supply+' 件</small></div></li>').join('')
   const recent=current.events.slice(0,6).map(e=>'<li><small>'+esc(new Date(e.time).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}))+'</small><div>'+esc(e.message)+'<small>'+esc(e.bag)+'</small></div></li>').join('')
   const actions=locked?'<p class="note">'+(pricing[r.stage]?'报价尚未获得买家同意，已暂停拣件。':'此单已处理，仍可查看各袋和导出复核记录。')+'</p>':
     '<div class="decision">'+button('finish',icon('ok')+'整单已核对','primary',!ready)+button('decline','不受理','soft bad')+'</div>'
   return '<section class="side">'+
     '<div class="card"><div class="between"><h2>原单核对</h2>'+tag(r)+'</div><ul class="lines">'+lines+'</ul>'+
     '<dl><dt>积木费</dt><dd>'+money(r.parts_cents)+'</dd><dt>分袋等其余费用</dt><dd>'+money(r.total_cents-r.parts_cents)+'</dd><dt>'+(r.inventory==='manual'?'已同意金额':'原估价')+'</dt><dd><b>'+money(r.total_cents)+'</b></dd></dl>'+
     '<p>'+(r.inventory==='manual'?'采用买家同意的核价与可用数，未预留。':r.inventory==='csv'?'采用下单时的库存快照，请核实当前实物。':r.inventory==='legacy'?'单品原单未记录库位，请人工核实库存。':'演示估价，请人工核实库存。')+(r.weak?' '+r.weak+' 件支撑偏少，需试拼。':'')+'</p>'+
     actionNote(locked,ready)+actions+'</div>'+
     (r.stage==='AWAITING_PRICE'||r.round&&r.inventory!=='manual'?'':'<div class="card"><h2>打印与导出</h2><div class="outputs">'+button('out:sheet',icon('printer')+'核对单')+button('out:labels',icon('bag')+'附袋签')+button('out:csv',icon('download')+'逐袋 CSV')+button('out:json',icon('download')+'计划 JSON')+
       (r.status==='DECLINED'?'':button('out:recount',icon('download')+'下载分袋复核台','desk-recount'))+'</div>'+
       (r.status==='DECLINED'?'':'<p class="note">另请一人离线清点实数，核对错袋与缺件。记录独立，原单进度不变。</p>')+'</div>')+
     '<div class="card"><div class="between"><h2>最近操作</h2><small>拦截 '+r.discrepancies+' 次</small></div><ul class="events">'+(recent||'<li>还没有拣件记录。</li>')+'</ul></div></section>'
 }
 function actionNote(locked,ready){
   if(locked)return ''
   return ready?'<p class="good">全部袋的件数相符，可人工复核原单。</p>':'<p>全部袋核对通过后可复核整单。</p>'
 }
 function picker(r,locked){
   const {bag,index,strip,start,issue}=current,last=r.bag_count-1
   const sealed=bag.sealed,finished=bag.count===bag.need,can=!locked&&!sealed&&!issue
   const compact=Math.max(0,Math.min(index-start-2,strip.length-5))
   const steps=strip.map((s,j)=>button('bag:'+(start+j),s.sealed?icon('ok'):String(start+j+1),(s.sealed?'sealed ':'')+(j<compact||j>=compact+5?'extra':''),false,
      'aria-label="第 '+(start+j+1)+' 袋" aria-pressed="'+(start+j===index)+'" title="'+s.id+'"')).join('')
   const nav='<div class="steps">'+button('bag:'+(index-1),icon('left'),'',index===0,'aria-label="上一袋"')+
     '<div>'+steps+'</div>'+button('bag:'+(index+1),icon('right'),'',index===last,'aria-label="下一袋"')+'</div>'
   const jump='<div class="jump">第 <input id="goto" type="number" min="1" max="'+r.bag_count+'" value="'+(index+1)+'" inputmode="numeric" aria-label="袋序号"> / '+r.bag_count+' 袋'+button('go','跳转','tiny')+'</div>'
   const heading='<div class="between"><h2>逐袋拣件</h2>'+jump+'</div>'+nav+
    '<div class="bag"><div><small>袋号</small><strong class="mono">'+bag.id+'</strong></div>'+
    '<div><b>'+esc(current.lines[bag.line-1].name)+'</b><small>第 '+bag.copy+' 套 · 图册第 '+bag.step+' 步</small></div></div>'
   const message=issue?'<div class="alert"><b>'+icon('warn')+'拦截 '+esc(issue.code)+' · '+esc(issue.reason)+'</b><p>此次未计数。请把它移出 '+esc(issue.bag)+' 袋。'+
     (issue.other?'仍需此元素的袋号有 '+esc(issue.other)+'。':'')+'</p>'+
     (locked?'':issue.index===index?button('resolve','已移开并核实','warm'):button('bag:'+issue.index,'回到差异袋','warm'))+'</div>':''
   const scan=can?'<div class="scan">'+icon('scan')+'<input id="code" aria-label="扫描或输入元素号" maxlength="14" inputmode="numeric" autocomplete="off" placeholder="输入元素号，回车记 1 件">'+button('scan','确认','accent')+'</div>':''
   const items=bag.rows.map(row=>{
     const full=row.need===row.picked
     return '<article class="part">'+block(row)+'<div class="partName"><b>'+esc(row.title)+'</b><span class="mono">'+esc(row.element_id)+'</span>'+
       '<small>'+esc(row.id)+' · '+(row.bin?'库位 '+esc(row.bin):'库位待核')+'</small></div><div class="amount">'+
       (can?button('remove:'+row.element_id,'−','minus',!row.picked,'aria-label="移出一件 '+row.element_id+'"'):'')+
       '<b class="'+(full?'good':'')+'">'+row.picked+' / '+row.need+'</b>'+
       (can?button('scan:'+row.element_id,full?icon('ok'):'+ 1','add',full,'aria-label="拣入一件 '+row.element_id+'"'):'')+'</div></article>'
   }).join('')
   const done=locked?'':sealed?button('reopen','重新打开此袋','soft',!!issue):
    button('seal',icon('ok')+(finished?'核对并封袋':'还需 '+(bag.need-bag.count)+' 件'),'primary',!can||!finished)
   const bottom='<div class="seal"><div><small>本袋已拣</small><b>'+bag.count+' / '+bag.need+' 件'+(sealed?' · 已核对':'')+'</b></div>'+done+'</div>'
   const simulate=button('simulate',icon('arm')+'<span><b>机器人预演</b><small>只读演示 · 不改变拣件进度</small></span>'+icon('right'),'robot-entry')
   return '<section class="card picking">'+heading+message+scan+items+bottom+simulate+'</section>'
 }
 function render(){
   queue()
   if(!current){$('#work').innerHTML='<div class="plain">'+(paired?'等待第一笔合单。请在买家页选「星灯路牌」，提交待核价单后点上方「最新一单」。':'没有可处理的订单。可刷新队列或检查订单文件。')+'</div>';return}
   const r=current.meta,locked=!r.canPick
   const quote=r.basket?'<div class="dqBanner"><div><b>'+(r.round?'第 '+r.round+' 版 · '+money(r.offer_total)+(r.offer_short?' · 缺 '+r.offer_short+' 件':''):'人工核价')+'</b><small>'+
     (pricing[r.stage]|| (r.canQuote?'可向买家发出分项报价，未启用前仍可按原单模拟拣件。':'已结束'))+'</small></div>'+
     button('quotes',r.canQuote?r.round?'重新核价':'出具报价':'报价记录','primary')+'</div>':''
   const header='<section class="overview"><div class="between"><div><div class="bar"><span class="pill green">'+(r.basket?'合单':'单品')+'</span><span class="pill">'+(r.mode==='refill'?'只补缺件':'整套配齐')+'</span><small>'+esc(format(r.created_at))+'</small></div><h1>'+esc(r.name)+'</h1><small class="mono">'+esc(r.id)+'</small></div>'+
     '<div class="buyer"><b>'+esc(r.buyer)+'</b><small>'+r.quantity+' 套 · 自备 '+r.self+' 件</small></div></div>'+
     '<div class="totals"><span>已拣 <b>'+r.picked+'</b> / '+r.supply+' 件</span>'+progress(r.picked,r.supply)+'<span>已核对 <b>'+r.closed+'</b> / '+r.bag_count+' 袋</span></div></section>'
   $('#work').innerHTML=header+quote+'<div class="panels">'+picker(r,locked)+sidebar(r,locked)+'</div>'
 }
 function install(next,focus=false){
   current=next
   rows=rows.map(r=>r.id===next.meta.id?next.meta:r)
   render()
   if(focus&&$('#code'))$('#code').focus({preventScroll:true})
 }
 function flush(){document.body.classList.remove('showQueue')}
 async function refresh(latest=false){
   const data=await request()
   rows=data.rows;token=data.nonce;sandbox=data.sandbox;paired=!!data.paired
   $('#mode').textContent=paired?'双端沙盘':sandbox?'沙箱演示':'已接入订单目录'
   $('#mode').classList.toggle('warn',!sandbox&&!paired)
   $('#pairBar').hidden=!paired
   $('#privacy').textContent=paired?'临时订单随沙盘正常退出清空。':sandbox?'沙箱样单随进程结束清空。':'进度保存在主机。确认复核会更新原单状态。'
   if(latest){filter='all';$('#search').value=''}
   const id=(!latest&&rows.find(r=>!r.error&&r.id===current?.meta.id)?.id)||(paired?rows.find(r=>!r.error&&r.basket)?.id:rows.find(r=>!r.error)?.id)
   if(id)install(await request({op:'view',id}))
   else{current=null;render()}
   if(latest){
     flush()
     const selected=$('#orders button[aria-pressed=true]')
     $('#queue').scrollTop=0
     if(selected)selected.scrollIntoView({block:'nearest'})
     window.scrollTo(0,0)
   }
 }
 function payload(op){return {id:current.meta.id,index:current.index,stamp:current.stamp,version:current.version,op}}
 async function update(op,extra={}){
   const data=await request({...payload(op),...extra})
   if(dialog.open)dialog.close()
   install(data,['scan','remove','resolve','seal'].includes(op)&&window.innerWidth>700)
   if(op==='seal')msg('本袋已核对。'+(data.meta.closed===data.meta.bag_count?'全部完成，请复核整单。':''))
   if(op==='review')msg('复核结果已保存。')
 }
 function promptReview(decline){
   const r=current.meta
   dialog.dataset.decline=decline?'yes':'no'
   dialog.innerHTML='<h2>'+(decline?'确认不受理':'确认整单已核对')+'</h2><h3>'+esc(r.name)+'</h3>'+
     '<p>'+money(r.total_cents)+' · '+r.supply+' 件供货 · '+r.self+' 件自备</p><p class="note">'+
     (sandbox?'只更新演示样单。':'会写入此订单的最终核价状态，街区用户可查询。')+'该状态无法在此撤回，不会收款或发货。</p>'+
     (decline?'<label>不受理原因<input id="reason" maxlength="80" placeholder="例如库存无法满足"></label>':'')+
     '<label>请输入单号末四位 <b class="mono">'+esc(r.id.slice(-4))+'</b><input id="proof" maxlength="4" autocomplete="off" placeholder="末四位"></label>'+
     '<label class="tick"><input id="ack" type="checkbox">已核实图纸、数量、价格与处理结果</label><span id="tip"></span>'+
     '<div class="decision">'+button('cancel','取消')+button('confirm',decline?'确认不受理':'确认核对',decline?'danger':'primary')+'</div>'
   dialog.showModal()
 }
 async function report(format){
   const print=['sheet','labels'].includes(format)
   const viewer=print?window.open('','_blank'):null
   if(print&&!viewer)return msg('请允许打开打印窗口。')
   if(viewer)viewer.opener=null
   try{
     const {text,batch}=await request({...payload('export'),format})
     if(viewer){viewer.document.open();viewer.document.write(text);viewer.document.close();return}
     const a=document.createElement('a')
     a.href=URL.createObjectURL(new Blob([text],{type:format==='recount'?'text/html;charset=utf-8':format==='csv'?'text/csv;charset=utf-8':'application/json'}))
     a.download=batch?'分袋复核台-'+batch+'.html':current.meta.id+'-配货.'+format
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
     if(batch)msg('批次 '+batch+' · 双击下载的网页，独立复核。')
   }catch(e){viewer?.close();throw e}
 }
 async function action(code){
   if(busy){if(code.startsWith('scan'))msg('上一件仍在确认，这次输入未记入。请核对件数。');return}
   const [op,key]=code.split(':')
   busy=true
   try{
     if(op==='queue'){document.body.classList.toggle('showQueue');return}
     if(op==='filter'){filter=key;queue();return}
     if(op==='refresh'){await refresh();msg('队列已更新。');return}
     if(op==='latest'){await refresh(true);msg(current?'已定位最新合单。':'还没有合单。');return}
     if(op==='open'){install(await request({op:'view',id:key}));flush();window.scrollTo(0,0);return}
     if(op==='cancel'){dialog.close();return}
     if(!current)return
     if(op==='quotes'){
       const data=payload('quoteView')
       return await window.deskQuote({data,request,install,refresh,esc,money,format,msg})
     }
     if(op==='bag'||op==='go'){
       const index=op==='go'?Number($('#goto').value)-1:+key
       if(!Number.isInteger(index)||index<0||index>=current.meta.bag_count)return msg('请填写有效袋序号。')
       install(await request({...payload('view'),index}));return
     }
     if(op==='scan'||op==='remove'){
       const input=$('#code'),value=key||input?.value.trim()
       if(!/^\d{1,14}$/.test(value||''))return msg('请扫描或输入数字元素号。')
       await update(op,{code:value});return
     }
     if(['seal','reopen','resolve'].includes(op)){await update(op);return}
     if(op==='simulate'){window.openWarehouse(await request(payload('simulation')),current.index);return}
     if(op==='out'){await report(key);return}
     if(op==='finish'||op==='decline'){promptReview(op==='decline');return}
     if(op==='confirm'){
       const code=$('#proof').value.trim().toUpperCase(),confirm=$('#ack').checked
       const reason=$('#reason')?.value.trim(),decline=dialog.dataset.decline==='yes'
       if(!confirm||code!==current.meta.id.slice(-4)||(decline&&reason.length<2)){
         $('#tip').textContent='请填写完整并核对单号。';return
       }
       await update('review',{code,confirm,status:decline?'DECLINED':'REVIEWED',reason})
     }
   }catch(e){
     const message=e.status?e.message:'连接失败。请重连后刷新队列，再核对件数。'
     if(dialog.open&&e.status!==409)$('#tip').textContent=message
     else{if(dialog.open)dialog.close();msg(message,true)}
     if(e.status===409)try{await refresh()}catch{}
   }finally{busy=false}
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('button[data-act]')
   if(b&&!b.disabled)action(b.dataset.act)
 })
 document.addEventListener('keydown',e=>{
   if(e.key!=='Enter'||e.isComposing||e.repeat||dialog.open||$('#robot').open||$('#quotes').open)return
   if(e.target.id==='code'){e.preventDefault();action('scan')}
   if(e.target.id==='goto'){e.preventDefault();action('go')}
 })
 $('#search').oninput=queue
 refresh(new URLSearchParams(location.search).get('latest')==='1').catch(()=>msg('未能读取本机订单，请检查服务并刷新。',true))
})()
