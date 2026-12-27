// Local-only seller desk. A preview is calculated by the server from the
// frozen order. No client-provided fee total or allocation can be published.
;(function(){
'use strict'
window.deskQuote=async function({data,request,install,refresh,esc,money,format,msg}){
  const dialog=document.querySelector('#quotes'),$=s=>dialog.querySelector(s)
  const q=await request(data),{rows,history,fees,meta:m,sandbox,inquiry}=q
  const head=history.at(-1)
  const delta=n=>n>0?'＋'+money(n):n<0?'−'+money(-n):'无变化'
  const btn=(k,name,cls='',attrs='')=>'<button class="'+cls+'" data-dq="'+k+'" '+attrs+'>'+name+'</button>'
  const alert=s=>{$('#dqError').textContent=s;$('#dqError').hidden=false}
  const time=t=>new Date(t).toLocaleString('zh-CN')
  let busy=false,temporary=null,incoming=null
  const when={15:'15 分钟',60:'1 小时',1440:'24 小时',4320:'3 天',10080:'7 天'}
  const headline='<header><div><h2>合单人工核价</h2><small>'+esc(m.name)+' · #'+esc(m.id.slice(-6))+' · 自备 '+m.self+' 件</small></div>'+btn('close','关闭')+'</header>'
  function mount(html,foot){
    dialog.innerHTML=headline+'<div class="dqBody">'+html+'</div><div class="dqFoot"><p id="dqError" role="alert" hidden></p><div>'+foot+'</div></div>'
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  function previewRow(row,i,item){
    const [,cents,available]=item.prices[i],short=Math.max(0,row.need-available),change=(cents-row.cents)*row.need
    return '<div class="dqCompare"><div><b>'+esc(row.title)+'</b><small>'+esc(row.element)+' × '+row.need+'</small></div>'+
      '<div><b>'+money(cents)+'</b><small>原 '+money(row.cents)+'</small></div><div><b>'+available+' 件</b><small>'+ (short?'缺 '+short+' 件':'够用')+'</small></div>'+
      '<b class="'+(short?'dqBad':'')+'">'+delta(change)+'</b></div>'
  }
  function comparison(item){
    const changed=rows.map((r,i)=>({r,i})).filter(({r,i})=>r.cents!==item.prices[i][1]||r.need>item.prices[i][2])
    const show=list=>list.map(({r,i})=>previewRow(r,i,item)).join('')
    return '<div class="dqTotals"><div><small>原合计</small><b>'+money(m.original_cents)+'</b></div><div><small>本轮报价</small><b>'+money(item.total_cents)+'</b></div>'+
      '<div><small>相差</small><b>'+delta(item.total_cents-m.original_cents)+'</b></div></div>'+
      '<p>供货 '+m.supply+' 件。积木费 '+money(fees.parts_cents)+' → '+money(item.fees.parts_cents)+'，创作者分成 '+money(fees.creator_cents)+' → '+money(item.fees.creator_cents)+'。分袋、图册、包装、运费、服务费不变。</p>'+
      '<div class="dqNote '+(item.short_count?'dqShort':'')+'">'+(item.short_count?'缺 '+item.short_count+' 件。仅供买家核对和退回，不能同意。':'本轮数量够用。买家同意后可继续模拟拣件。')+'</div>'+
      '<h3>单价变化或缺料 · '+changed.length+' 种</h3>'+show(changed)+
      '<details><summary>全部供货项 · '+rows.length+' 种</summary>'+show(rows.map((r,i)=>({r,i})))+'</details>'
  }
  function log(item){
    const r=item.reply
    const status=r?(r.action==='return'?'买家退回':'买家已同意'):Date.parse(item.expires_at)<=Date.now()?'已过期':'等待买家'
    return '<details><summary>第 '+item.version+' 版 · '+money(item.total_cents)+' · '+status+' · '+esc(format(item.issued_at))+'</summary>'+
      '<p>版本 '+esc(item.id.slice(0,12))+' · 有效至 '+esc(time(item.expires_at))+'</p><p>商家说明　'+esc(item.reason)+'</p>'+
      (r?'<p>'+status+'　'+esc(time(r.at))+' '+esc(r.reason)+'</p>':'')+comparison(item)+'</details>'
  }
  function historyView(){
    return '<div class="dqAudit">'+btn('compare','比对已导出的核价记录','tiny')+'<p role="status" id="dqResult" hidden></p>'+
      [...history].reverse().map(log).join('')+'</div>'
  }
  function current(){
    const trial=sandbox&&head&&!head.reply?'<div class="dqTrial"><b>演示箱 · 模拟买家</b><p>这里只更新临时样单。接入目录时买家只能用私密回执答复。</p>'+
      '<input id="dqReturnNote" placeholder="退回时说明原因" maxlength="140" aria-label="模拟退回原因"><div>'+btn('return','模拟退回')+
      btn('accept','模拟同意报价','primary',head.short_count||m.stage==='QUOTE_EXPIRED'?'disabled':'')+'</div></div>':''
    const body=head?'<h3>第 '+head.version+' 版 · '+esc(head.id.slice(0,12))+'</h3><p>有效至 '+esc(time(head.expires_at))+'。'+esc(head.reason)+'</p>'+
      comparison(head)+trial+'<h3>往返记录</h3>'+historyView():'<p>此合单按原始估价结束，没有额外核价记录。</p>'
    mount(body,btn('close','返回')+(history.length?btn('audit','导出记录'):''))
  }
  function inquiryTools(){
    if(!inquiry)return '<p class="dqShort">本轮不能导出供应商询价表。'+esc(q.inquiryError||'请核对元素号。')+'</p>'
    const proofs=inquiry.rows.filter(r=>r.evidence_url).length,checks=inquiry.rows.filter(r=>r.check_mold).length
    return '<details class="dqInquiry"><summary>供应商询价表 · 下载与回填</summary>'+
      '<p>仅含本轮供货的 '+inquiry.rows.length+' 种 '+inquiry.total+' 件。'+proofs+' 种有官方图示，'+(inquiry.rows.length-proofs)+' 种仅见社区目录。'+
      (checks?checks+' 种设计号与零件号不同，需核对模具。':'')+'所有元素号和实物仍需核对。</p>'+
      '<p>请供应方只填写 unit_cents（人民币分/件）和 available（可用件数）两列。缺料时填 0 件，单价仍需填写。保留其他列，保存为 CSV。文件不含订单号、回执、报价或买家资料。</p>'+
      '<div>'+btn('inquiry','下载询价 CSV','tiny')+btn('import','读取回复','tiny')+'</div>'+
      '<p id="dqRead" role="status" hidden></p><div id="dqApply" hidden>'+btn('apply','替换草稿中的单价和数量','primary tiny')+'</div></details>'
  }
  function downloadInquiry(){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([window.StreetSupply.sheet(inquiry)],{type:'text/csv;charset=utf-8'}))
    a.download=inquiry.ref+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
  }
  function importInquiry(){
    const file=document.createElement('input'),info=$('#dqRead'),apply=$('#dqApply')
    file.type='file';file.accept='.csv,text/csv'
    file.onchange=async()=>{
      const data=file.files[0]
      if(!data||busy||!info.isConnected)return
      incoming=null;busy=true;apply.hidden=true
      try{
        if(data.size>2000000)throw Error('询价文件超过 2 MB。')
        const values=window.StreetSupply.parse(inquiry,await data.text())
        const changed=values.filter((r,i)=>r[1]!==rows[i].cents).length
        const missing=values.reduce((sum,r,i)=>sum+Math.max(0,rows[i].need-r[2]),0)
        const amount=values.reduce((sum,r,i)=>sum+rows[i].need*r[1],0)
        incoming=values
        info.className='dqNote'+(missing?' dqShort':'')
        info.textContent='本轮 '+values.length+' 种全部匹配。较原单有 '+changed+' 种调价，缺 '+missing+' 件。仅积木费 '+money(amount)+'。还未改动草稿。'
        apply.hidden=false
      }catch(err){info.className='dqNote dqShort';info.textContent=err.message}
      finally{busy=false;info.hidden=false}
    }
    file.click()
  }
  function applyInquiry(){
    if(!incoming)return
    incoming.forEach((row,i)=>{
      $('#dqP'+i).value=(row[1]/100).toFixed(2)
      $('#dqN'+i).value=row[2]
    })
    incoming=null;$('#dqApply').hidden=true
    $('#dqRead').textContent='草稿已按本轮询价表更新，尚未出具。请核对用量、价格和依据。'
    $('#dqSearch').value='';$('#dqSearch').oninput({target:$('#dqSearch')})
    $('#dqError').hidden=true
  }
  function form(){
    incoming=null
    const input=temporary?.prices||head?.prices
    const lines=rows.map((r,i)=>{
      const price=input?input[i][1]:r.cents,num=input?input[i][2]:r.available
      return '<div class="dqLine" id="dqRow'+i+'"><div><b>'+esc(r.title)+'</b><small>'+esc(r.element)+(r.bin?' · '+esc(r.bin):'')+'</small></div>'+
        '<div><b>需 '+r.need+' 件</b><small>原 '+money(r.cents)+'</small></div>'+
        '<input inputmode="decimal" aria-label="'+r.element+' 单价" maxlength="10" id="dqP'+i+'" value="'+(price/100).toFixed(2)+'">'+
        '<input inputmode="numeric" aria-label="'+r.element+' 可用量" maxlength="9" id="dqN'+i+'" placeholder="待核实" value="'+(num??'')+'"></div>'
    }).join('')
    const info=head?'<div class="dqNote"><b>上一版 '+money(head.total_cents)+'</b>　'+(head.reply?'买家退回　'+esc(head.reply.reason):'已过期')+'</div>'+historyView():''
    const instructions='<p>只调整供货件。每个元素核实单价和实际可用数，缺料填 0。此处不扣库存，不改图纸。发出后暂停拣件，直至买家同意。</p>'
    const controls='<div class="dqFind"><input id="dqSearch" type="search" placeholder="查找编号、库位或颜色" aria-label="查找供货项">'+
      btn('fill','按需求填齐模拟数','tiny')+'</div>'
    const note='<label>本轮说明<input id="dqReason" maxlength="140" placeholder="例如 补货后深红砖单价调整，已逐项核对" value="'+esc(temporary?.reason||'')+'"></label>'+
      '<label class="dqWhen">答复期限　<select id="dqWhen">'+Object.entries(when).map(([k,v])=>'<option value="'+k+'" '+(Number(k)===(temporary?.minutes||1440)?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
    mount('<div class="between"><h3>第 '+(history.length+1)+' 版 · 原价 '+money(m.original_cents)+'</h3><b>'+rows.length+' 种</b></div>'+info+instructions+inquiryTools()+note+controls+
      '<div class="dqLine dqHeader"><span>元素号</span><span>原单</span><span>单价 / 元</span><span>可用 / 件</span></div>'+lines,
      btn('close','取消')+(history.length?btn('audit','导出记录'):'')+btn('preview','核对差额','primary'))
    $('#dqSearch').oninput=e=>{
      const text=e.target.value.toLowerCase().trim()
      rows.forEach((r,i)=>{$('#dqRow'+i).hidden=![r.title,r.element,r.bin].join(' ').toLowerCase().includes(text)})
    }
  }
  function values(){
    const reason=$('#dqReason').value.trim(),minutes=Number($('#dqWhen').value)
    if(reason.length<2){$('#dqReason').focus();throw Error('请填写本轮价格或可用量的依据。')}
    const prices=rows.map((r,i)=>{
      const price=$('#dqP'+i).value.trim(),n=$('#dqN'+i).value.trim()
      if(!/^\d{1,7}(\.\d{1,2})?$/.test(price)||!/^\d{1,9}$/.test(n)){
        $('#dqSearch').value='';$('#dqSearch').oninput({target:$('#dqSearch')})
        $('#dqRow'+i).scrollIntoView({block:'center'});$('#dqRow'+i).classList.add('dqShort')
        throw Error(r.element+' 请填人民币金额和整数可用量。')
      }
      return [r.element,Math.round(Number(price)*100),Number(n)]
    })
    return {after:head?.id||null,minutes,reason,prices}
  }
  let check=null
  async function preview(){
    temporary=values()
    const response=await request({...data,op:'quotePreview',draft:temporary})
    if(!dialog.open)return
    const draft=response.preview
    check=draft.check
    const proof='<label>单号末四位　'+esc(m.id.slice(-4))+'<input id="dqCode" maxlength="4" aria-label="单号末四位" autocomplete="off"></label>'+
      '<label class="tick"><input type="checkbox" id="dqConfirm">已核实全部供货单价和可用量，确认将报价交给回执持有人</label>'
    mount('<h3>请确认第 '+(history.length+1)+' 版 · '+esc(when[temporary.minutes])+' 内有效</h3>'+
      '<p>'+esc(temporary.reason)+'</p>'+comparison(draft)+proof+
      '<p>仅保存模拟报价，不发送外部通知，不收款，不锁库存。</p>',btn('edit','继续修改')+btn('publish','确认出具报价','primary'))
  }
  async function audit(){
    const a=document.createElement('a')
    const report=await request({...data,op:'quoteAudit'})
    a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
    a.download=m.id+'-核价历史.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
  }
  function compare(){
    const file=document.createElement('input'),target=$('#dqResult')
    file.type='file';file.accept='.json,application/json'
    file.onchange=async()=>{
      const row=file.files[0]
      if(!row||busy||!target.isConnected)return
      busy=true
      try{
        if(row.size>12*1024*1024)throw Error('文件超过 12 MB，请选择原始核价记录。')
        const report=JSON.parse((await row.text()).replace(/^\uFEFF/,''))
        const current=await request({...data,op:'quoteAudit'})
        const checked=window.compareVendorAudit(current,report)
        target.className=checked.complete?'dqNote':'dqNote dqShort'
        target.textContent=(checked.complete?'与原单相符。':'历史快照相符，原单有新报价或答复。请重新导出。')+
          '文件 '+checked.count+' 轮，原单 '+checked.total+' 轮。'
      }catch(err){
        target.textContent=err instanceof SyntaxError?'请使用核价历史 JSON 文件。':err.message
        target.className='dqNote dqShort'
      }finally{
        busy=false
        if(target.isConnected)target.hidden=false
      }
    }
    file.click()
  }
  async function event(e){
    const k=e.target.closest('[data-dq]')?.dataset.dq
    if(!k||busy)return
    busy=true
    try{
      if(k==='close'){dialog.close();return}
      if(k==='audit')return await audit()
      if(k==='compare')return compare()
      if(k==='inquiry')return downloadInquiry()
      if(k==='import')return importInquiry()
      if(k==='apply')return applyInquiry()
      if(k==='edit')return form()
      if(k==='fill'){
        rows.forEach((r,i)=>{$('#dqN'+i).value=r.need})
        return alert('已按需求填写所有行的模拟数量。请核实缺料后改回实际可用量。')
      }
      if(k==='preview')return await preview()
      let result
      if(k==='publish'){
        const code=$('#dqCode').value.trim().toUpperCase(),confirm=$('#dqConfirm').checked
        if(!confirm||code!==m.id.slice(-4))throw Error('请核对单号末四位并确认。')
        result=await request({...data,op:'quotePublish',draft:temporary,check,code,confirm})
      }else if(k==='accept'||k==='return'){
        result=await request({...data,op:'trialReply',reply:{offer_id:head.id,action:k,reason:k==='return'?$('#dqReturnNote').value.trim():''}})
      }
      if(result){dialog.close();install(result);msg(k==='publish'?'报价已记录，等待买家核对。':'沙箱答复已保存。')}
    }catch(err){
      if(err.status===409){
        dialog.close();msg(err.message,true)
        try{await refresh()}catch{}
      }else if(dialog.open)alert(err.message||'连接失败。请核对后重试。')
    }finally{busy=false}
  }
  dialog.onclick=event
  dialog.oncancel=e=>{if(busy)e.preventDefault()}
  dialog.onclose=()=>{dialog.onclick=dialog.oncancel=dialog.onclose=null;dialog.replaceChildren()}
  if(m.canQuote)form()
  else current()
}
})()
