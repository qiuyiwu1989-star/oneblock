// Locked design versions stay separate from the editable street. Only the
// selected quantities, tickets and consumed owner's pieces are sent to quote.
;(function(){
 'use strict'
 window.streetMarket=function({show,hide,notice,btn,esc,icon,brick,read,store,game,player,lots,where,download,print,money,cleanup,guide,change}){
 const M=StreetMarketCore,API=StreetAPI,$=s=>document.querySelector(s)
 const labels={LOCAL:'本机草稿',PENDING_REVIEW:'等待核价',REVIEWED:'已核对',DECLINED:'未受理',QUOTED:'请核对报价',QUOTE_ACCEPTED:'已同意报价',QUOTE_RETURNED:'已退回修改',QUOTE_EXPIRED:'等待重新报价'}
 const scope=()=>API.worldId||'offline',basketKey=()=> 'market-cart-v1:'+scope()
 const date=t=>new Date(t).toLocaleString('zh-CN',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})
 const recordsKey='market-history-v1',receiptKeys='market-receipts-v1'
 const pendingKey=w=>'market-pending-v1:'+w
 const salt=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('')
 const validId=id=>typeof id==='string'&&/^(?:BS-\d{8}-[A-F0-9]{16}|DRAFT-[a-f0-9]{48})$/.test(id)
 const nameOf=q=>q.lines[0].name+(q.lines.length>1?' 等 '+q.lines.length+' 款':'')
 const cleanName=s=>String(s||'我的作品').replace(/[\x00-\x1f\x7f<>&"'\\\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,32)||'我的作品'
 const memory=new Map()
 let bindings={},active=null,busy=false,household=null
 const local=(k,d=null)=>memory.has(k)?memory.get(k):read(k,d)
 function write(k,v){
   if(store(k,v)){memory.delete(k);return true}
   memory.set(k,v);return false
 }
 const fresh=()=>({lines:[],owned:{},mode:'full'})
 function cart(){
   const data=local(basketKey())
   return Array.isArray(data?.lines)?data:fresh()
 }
 const count=()=>cart().lines.reduce((n,x)=>n+x.quantity,0)
 function save(b,w=scope()){
   const ok=write('market-cart-v1:'+w,b)
   if(w===scope())change?.(count())
   return ok
 }
 function reduced(lines,mode,input){
   // Keep unused holdings on this device. Never send a user's whole catalogue.
   const out={}
   if(mode==='refill'){
     const remaining={...M.normalizeOwned(input)}
     for(const {doc,quantity} of lines)for(const r of doc.bom){
       const k=r.element_id,n=Math.min(remaining[k]||0,quantity*r.qty)
       if(n){out[k]=(out[k]||0)+n;remaining[k]-=n}
     }
   }
   return out
 }
 function request(b){
   const {lines,owned,mode}=b
   return {lines:lines.map(({ticket,quantity})=>({ticket,quantity})),mode,owned:reduced(lines,mode,owned)}
 }
 function run(fn){
   if(!fn||busy)return
   try{const result=fn();if(result?.then)result.catch(e=>notice(e.message))}
   catch(e){notice(e.message)}
 }
 function surface(){
   const keys={},instance={}
   let stopped=false
   const valid=()=>active===instance&&!stopped
   function action(k,label,fn,glyph='',cls='mkMini',attr=''){
     keys[k]=fn
     return btn('marketAction:'+k,label,glyph,cls,attr)
   }
   function mount(title,body,foot='',keep=false){
     const scroll=typeof keep==='number'?keep:keep?$('#pop')?.scrollTop||0:0
     show(title,'<section class="mk">'+body+'</section>',foot?'<div class="mkFooter">'+foot+'</div>':'',true)
     active=instance;bindings=keys
     if(scroll)$('#pop').scrollTop=scroll
     cleanup(()=>{stopped=true;if(active===instance){bindings={};active=null}})
   }
   return {action,mount,valid}
 }
 function screen(title,body,back){
   const {mount,action}=surface()
   mount(title,'<div class="mkInfo" role="status">'+esc(body)+'</div>',back?action('back','返回',back,'chevron-left'):'')
 }
 function blobCSV(rows,name){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob(['\uFEFF',...rows],{type:'text/csv;charset=utf-8'}))
   a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
 }
 function planFile(q){
   // A shareable plan has no receipt secret or private replay capability.
   const {receipt,order_id,status,created_at,buyer,reviewed_at,offers,...safe}=q
   download(safe,'材料方案-'+nameOf(q))
 }
 function cleanDoc(d){
   if(!Array.isArray(d?.parts)||d.parts.length<2||d.parts.length>2500)throw Error('图纸需要底板及至少一块积木，每款最多 2500 件。')
   const parts=d.parts.map(p=>{
     if(typeof p?.id!=='string'||!Object.hasOwn(B.types,p.id))throw Error('图纸有无法识别的零件。')
     const {id,color,x,y,z,r}=p
     return {id,color,x,y,z,r}
   })
   B.check(parts)
   return {name:cleanName(d.name),parts}
 }
 function toLine(l,built=false){
   const {name,parts}=cleanDoc(l)
   const {x,z}=where()
   const source=built?{at:{x,z},roomId:API.roomId,key:String(l.key),version:l.version}:{}
   return M.packLine(B,{...source,name,parts})
 }
 function source(l){
   return l.key==null?'自带设计':'街区 '+l.at.x+', '+l.at.z+' · '+(+l.key+1)+' 号地 · v'+l.version
 }
 function same(a,b){
   if(a.ticket&&b.ticket)return a.ticket===b.ticket
   return a.key===b.key&&a.version===b.version&&a.at?.x===b.at?.x&&a.at?.z===b.at?.z&&a.doc.name===b.doc.name&&
     a.doc.revision===b.doc.revision&&JSON.stringify(a.doc.parts)===JSON.stringify(b.doc.parts)
 }
 function merge(lines,x){
   const cur=lines.find(l=>same(l,x))
   if(cur)cur.quantity+=x.quantity
   else lines.push(x)
   M.checkBasket(lines)
 }
 async function capture(l){
   if(!API.worldId)return l
   const {key,version,doc}=l
   return API.market('capture',key==null?{design:{name:doc.name,parts:doc.parts}}:{key,version,revision:doc.revision})
 }
 async function add(lot,holdings=null){
   if(busy||!lot)return
   try{
     const world=scope()
     if(lot.doc)lot={...lot.doc,key:lot.key,version:lot.version}
     const line=toLine(lot,lot.key!=null&&lots[lot.key]!=null&&Number.isInteger(lot.version))
     M.checkBasket([line])
     busy=true
     const anchor=$('#pop')?.firstElementChild
     const snapshot=await capture(line)
     if(world!==scope())return
     const b=cart(),lines=b.lines.map(l=>({...l}))
     merge(lines,snapshot)
     const next={...b,lines}
     if(holdings){next.mode='refill';next.owned=reduced(lines,'refill',holdings)}
     save(next)
     if($('#pop')?.firstElementChild===anchor)open()
     else notice('已将「'+snapshot.doc.name+'」加入材料篮。')
   }catch(e){notice(e.message)}
   finally{busy=false}
 }
 function pickFile(type,fn,isLive){
   const input=document.createElement('input')
   input.type='file';input.accept=type
   input.onchange=async()=>{
     try{
       const f=input.files[0];if(!f)return
       if(f.size>12000000)throw Error('文件超过 12 MB，请分批导入。')
       const raw=await f.text()
       if(isLive())await fn(raw)
     }catch(e){notice('导入失败。'+e.message)}
   }
   input.click()
 }
 function imported(raw){
   const input=JSON.parse(raw.replace(/^\uFEFF/,''))
   const lines=input?.format==='brick-basket/v1'?input.lines:input?.format==='brick-market/v1'?input.pack?.lines:[{doc:input,quantity:1}]
   if(!Array.isArray(lines)||lines.length<1||lines.length>M.limits.designs)throw Error('请选择图纸或材料方案。')
   const next=[],owned={}
   for(const l of lines){
     const line=toLine(l.doc)
     line.quantity=l.quantity
     M.checkBasket([line]);merge(next,line)
   }
   if(input?.format==='brick-market/v1'&&input.mode==='refill'&&Array.isArray(input.items)){
     for(const r of input.items)if(r.self)owned[r.element_id]=r.self
   }
   return {lines:next,owned:M.normalizeOwned(owned),mode:input?.mode==='refill'?'refill':'full'}
 }
 function previewImport(b,back=open){
   const {action,mount,valid}=surface()
   const existing=cart(),q=M.plan(b.lines,b.mode,b.owned)
   const body='<div class="mkInfo">按自带设计加入。'+(API.worldId?'确认后，图纸将保存到当前街区服务。':'图纸只保存在本机。')+
     ' 将从积木坐标重新计算用量和价格。'+(existing.lines.length?'现有材料篮的自备件和采购方式保持不变。':'')+'</div>'+
     b.lines.map(l=>'<div class="line"><b>'+esc(l.doc.name)+'</b>'+l.doc.parts.length+' 件 × '+l.quantity+'</div>').join('')+
     '<p>'+q.quantity+' 套共 '+q.part_count+' 件'+(q.self_count&&!existing.lines.length?'，其中自备 '+q.self_count+' 件':'')+'。</p>'+
     '<div class="mkInfo">仅这批图纸 · '+scopeText(q)+' 加入后按整篮重新核算。'+total(q)+'</div>'
   async function apply(){
     const world=scope(),lines=[]
     busy=true
     try{
       for(const l of b.lines){
         if(!valid()||world!==scope())return
         const x=await capture(l)
         merge(lines,{...x,quantity:l.quantity})
       }
       if(!valid()||world!==scope())return
       const now=cart(),all=now.lines.map(l=>({...l}))
       for(const l of lines)merge(all,l)
       save({...(!now.lines.length?b:now),lines:all})
       open()
     }finally{busy=false}
   }
   mount('核对导入图纸',body,action('back','取消',back,'chevron-left','')+action('accept','确认加入',apply,'plus','primary'))
 }
 function bundle(works,back=open){
   if(busy)return notice('正在处理材料篮，请稍后再试。')
   run(()=>{
     if(!Array.isArray(works)||!works.length||works.length>M.limits.designs)throw Error('请选择 1 至 '+M.limits.designs+' 份图纸。')
     const lines=works.map(doc=>({doc:cleanDoc(doc),quantity:1}))
     previewImport(imported(JSON.stringify({format:'brick-basket/v1',lines})),back)
   })
 }
 function toolbar(action,valid){
   return '<div class="mkTools">'+action('history','合单记录',orders,'list-checks')+
     action('import','导入图纸或方案',()=>pickFile('.json,application/json',s=>previewImport(imported(s)),valid),'upload')+'</div>'
 }
 function nearby(){
   const {action,mount,valid}=surface()
   const b=cart(),empty=!b.lines.length
   let body=toolbar(action,valid)+(empty?'<div class="mkEmpty">'+icon('shopping-bag')+'<h2>把一条街带回家</h2><p>选一件作品开始。走到别的街区，也能把喜欢的版本装进同一篮。</p></div>':'')
   body+='<h3>从附近选一件</h3><div class="mkNearby">'+lots.filter(l=>l.parts.length>1).map(l=>{
     const item={key:l.key,name:l.name,parts:l.parts,version:l.version}
     const n=b.lines.find(x=>x.key===l.key&&x.at?.x===where().x&&x.at?.z===where().z&&x.version===l.version)?.quantity
     return action('near'+l.key,'<img alt="" src="'+game.preview(l.parts)+'"><b>'+esc(l.name)+'</b><small>'+(n?'已选 '+n+' 套':l.parts.length+' 件')+'　＋</small>',()=>add(item),'','')
   }).join('')+'</div>'
   mount(empty?'材料篮':'继续选作品',body,(empty?action('close','继续逛街',hide,'chevron-left',''):action('back','回材料篮',open,'chevron-left',''))+
     btn('shelf','从作品架挑选','library-big','primary'))
 }
 function card(l,i,action,back,edit=false,stat=null){
   const {doc,quantity}=l
   const label=esc(doc.name)
   const guideBtn=guide?action('guide'+i,'3D 拼搭',()=>guide(doc,back),'rotate-3d'):''
   const controls=edit?'<div class="mkQty">'+
     action('less'+i,'',()=>adjust(i,-1),'minus','', 'aria-label="减少'+label+'数量"'+(quantity===1?' disabled':''))+
     '<b>'+quantity+'</b>'+action('more'+i,'',()=>adjust(i,1),'plus','', 'aria-label="增加'+label+'数量"'+(quantity===M.limits.quantity?' disabled':''))+
     '</div>'+action('remove'+i,'',()=>adjust(i,0),'trash-2','mkDel','aria-label="移除'+label+'"'):
     '<div class="mkCount">× '+quantity+' 套</div>'
   return '<article class="mkCard"><img src="'+game.preview(doc.parts)+'" alt=""><div class="mkText">'+
    '<strong>'+label+'</strong><small>'+esc(source(l))+'</small><small>'+doc.parts.length+' 件 · '+doc.steps.length+' 步 · '+esc(doc.revision)+'</small>'+
    '<div class="mkTools">'+guideBtn+action('book'+i,'图册',()=>print(doc),'book-open')+'</div></div><div class="mkControls">'+controls+'</div>'+
    (stat?'<small class="mkAlloc">每款合计　自备 '+stat.self+' 件　供货 '+stat.supply+' 件　'+stat.bags+' 袋</small>':'')+'</article>'
 }
 function adjust(i,delta){
   const b=cart()
   if(!b.lines[i])return
   let lines=b.lines.map(l=>({...l}))
   if(!delta)lines.splice(i,1)
   else lines[i].quantity+=delta
   if(lines.length)M.checkBasket(lines)
   save(lines.length?{...b,lines}:fresh());open(true)
 }
 function bill(q){
   const f=q.fees
   const fees=[['积木 '+q.supply_count+' 件',f.parts_cents],['分袋 '+f.bags+' 袋',f.bags_cents],['纸质图册 '+f.prints+' 本',f.print_cents],
     ['包装 '+f.wraps+' 套',f.wrap_cents],['合单运费',f.shipping_cents],['服务费',f.platform_cents],['创作者分成',f.creator_cents]]
   return '<details class="mkFees"><summary>查看费用明细</summary>'+fees.map(([title,n])=>'<div><span>'+title+'</span><b>'+money(n)+'</b></div>').join('')+
     '<p>每个含供货件的步骤分一袋。按需包装，全单合计一次运费与服务费。'+(q.inventory==='manual'?'按已同意的模拟报价展示。':'所有价格均待核对。')+'</p></details>'
 }
 function modeName(q){return q.mode==='full'?'整套配齐':'只补缺件'}
 function status(q){
   const note=q.short_count?'库存缺 '+q.short_count+' 件'+(q.missing.some(r=>r.unpriced)?'，含未定价元素':'')+'。请核对配货清单或补充自备数量。':
     !q.supply_count?'自备件已齐，可以直接拼搭。无需配送。':q.inventory==='csv'?'已按库存表核对，未预留零件。':'演示估价，未接入库存。'
   return '<div class="mkInfo'+(q.short_count?' mkWarn':'')+'">'+note+
     (q.review_overhang_count?' 有 '+q.review_overhang_count+' 件支撑偏少，需试拼。':'')+'</div>'
 }
 function scopeText(q){
   return q.mode==='full'?'供货方备齐全部积木，按步骤分袋，含纸质图册。':
     '自备 '+q.self_count+' 件由你准备。供货方只配其余 '+q.supply_count+' 件，按步骤分袋。可用电子图册，不含纸质图册。'
 }
 function total(q){
   return '<div class="mkTotal"><small>'+(q.inventory==='csv'?'库存表估价':'演示估价')+' · '+q.quantity+' 套</small><strong>'+money(q.total_cents)+'</strong></div>'
 }
 function open(keep=false){
   const b=cart(),w=scope()
   if(local(pendingKey(w)))return unresolved(w)
   if(!b.lines.length)return nearby()
   const q=M.plan(b.lines,b.mode,b.owned)
   q.pack={format:'brick-basket/v1',lines:b.lines}
   if(!API.worldId)return render(b,q,keep)
   const scroll=keep?$('#pop')?.scrollTop||0:0
   const panel=surface()
   panel.mount('材料篮','<div class="mkInfo" role="status">正在核对锁定的作品与库存…</div>')
   API.market('quote',request(b)).then(result=>{
     if(!panel.valid()||scope()!==w)return
     render({...b,lines:result.pack.lines},result,scroll)
   }).catch(e=>{if(panel.valid())render(b,q,scroll,e.message)})
 }
 function render(b,q,keep=false,error=''){
   const {action,mount,valid}=surface()
   const refill=q.mode==='refill'
   const stock=q.inventory==='csv'?new Map(q.items.filter(r=>r.unit_cents!=null).map(r=>[r.element_id,{cents:r.unit_cents,available:r.available}])):null
   const alt=refill?q:M.plan(b.lines,'refill',b.owned,stock)
   const mode=m=>{if(m!==q.mode){save({...b,mode:m});open(true)}}
   const both='<div class="mkModes">'+
    action('full','<span>整套配齐</span><b>'+money(q.full_total_cents)+'</b><small>全套积木 · 纸质图册</small>',()=>mode('full'),'','', 'aria-pressed="'+!refill+'"')+
    action('refill','<span>只补缺件</span><b>'+money(alt.total_cents)+'</b><small>'+(alt.self_count?'自备 '+alt.self_count+' 件':'可填自备件')+' · 电子图册</small>',()=>mode('refill'),'','', 'aria-pressed="'+refill+'"')+'</div>'
   const saved=q.full_total_cents==null||q.total_cents==null?0:q.full_total_cents-q.total_cents
   const cards=b.lines.map((l,i)=>card(l,i,action,open,true)).join('')
   const warning=(memory.has(basketKey())?'<div class="mkInfo mkWarn">本机空间不足。本次改动仅在当前页面有效，请先导出方案备份。</div>':'')+
     (error?'<div class="mkInfo mkWarn">'+esc(error)+' 以下为本机演示估价。'+action('retry','重新核对',open,'rotate-cw')+'</div>':'')
   const owner=refill?'<div class="mkInfo mkOwner"><div><strong>自备 '+q.self_count+' 件'+(saved>0?' · 省 '+money(saved):'')+'</strong><small>供货方只配 '+q.supply_count+' 件</small></div>'+
     action('owner','我的零件',()=>inventory(b,q),'boxes','primary')+'</div>':''
   const line='<div class="mkHead"><b>'+b.lines.length+' 款 · '+q.part_count+' 件</b>'+toolbar(action,valid)+'</div>'
   const body=warning+line+cards+action('nearby','继续选作品',nearby,'plus','mkMini mkMore')+both+owner+status(q)+bill(q)+
     '<div class="mkTools mkExports">'+action('picks','配货清单',()=>picks(q,open),'list-checks')+supplyButton(action,q,open)+action('export','导出方案',()=>planFile(q),'download')+'</div>'+
     '<small>作品版本已锁定。街区后续改建不会改变这份方案。</small>'
   const next=!q.supply_count?action('prepare','开始备料',()=>picks(q,open,'owner'),'list-checks','primary'):
     q.short_count?action('missing','查看缺件',()=>picks(q,open,'missing'),'list-checks','primary'):
     action('review',q.quote_id?'核对合单':'核对草稿',()=>confirm(q,request(b)),'shopping-bag','sun')
   mount('材料篮',body,total(q)+next,keep)
 }
 const partName=r=>{
   const t=B.types[r.id]
   return t?(B.colors[r.color]||'色号 '+r.color)+' '+B.names[t.family]+' '+t.w+'×'+t.l:r.id
 }
 function symbol(r){
   const t=B.types[r.id],h=LIB.e.colors[r.color]?.hex
   if(t&&h&&brick&&t.w*t.l<=48)return '<i class="mkThumb">'+brick(t,r.color)+'</i>'
   return '<i class="mkThumb"><i style="background:'+(h||'#eee')+'"></i></i>'
 }
 const description=r=>symbol(r)+'<span class="mkPart"><b>'+esc(partName(r))+'</b><small>'+esc(r.id)+' · '+esc(r.element_id)+'</small></span>'
 function filterRows(rows,matcher){
   const word=$('#mkSearch').value.trim().toLowerCase()
   let visible=0
   rows.forEach((r,i)=>{
     const match=matcher(r)&&(!word||[r.id,r.element_id,r.design_id,partName(r),r.bin].join(' ').toLowerCase().includes(word))
     $('#mkRow'+i).hidden=!match
     if(match)visible++
   })
   $('#mkNone').hidden=visible>0
 }
 function search(){
   return '<input id="mkSearch" type="search" placeholder="搜索颜色、规格或元素号" aria-label="搜索零件">'
 }
 function inventory(b,q){
   const {action,mount,valid}=surface()
   const rows=q.items.slice().sort((a,b)=>b.short-a.short||b.need-a.need)
   const owned={...b.owned},match=new Set(rows.map(r=>r.element_id))
   let only=false
   const back=open
   const preview=()=>{
     let n=0,errors=0
     rows.forEach((r,i)=>{
       const el=$('#mkOwn'+i)
       const ok=/^\d{1,6}$/.test(el.value)||(!el.value&&!el.validity.badInput)
       const v=ok?Number(el.value):0
       if(!ok)errors++
       el.setAttribute('aria-invalid',!ok)
       owned[r.element_id]=v
       n+=Math.min(v,r.need)
       $('#mkNeed'+i).textContent='需 '+r.need+' · 还差 '+Math.max(0,r.need-v)
       const shortage=r.available==null?0:Math.max(0,r.need-v-r.available)
       $('#mkStock'+i).textContent=shortage?'库存缺 '+shortage+' 件':''
     })
     $('#mkCount').textContent=errors?'请填非负整数':'自备 '+n+' 件'
     $('#mkSave').disabled=errors>0
   }
   function fill(values){
     rows.forEach((r,i)=>{$('#mkOwn'+i).value=values[r.element_id]||''})
     preview()
   }
   function one(i){
     const data={}
     const line=b.lines[i]
     for(const r of line.doc.bom)data[r.element_id]=(data[r.element_id]||0)+r.qty
     fill(data)
     $('#mkNote').textContent='已填入「'+line.doc.name+'」一套的用量。请核对你手中的实物。'
   }
   const takeCSV=raw=>{
     const data=M.parseOwned(raw),hit=Object.keys(data).filter(k=>match.has(k)).length
     if(!hit)throw Error('CSV 中没有匹配本篮的自备件。')
     fill(data)
     $('#mkNote').textContent='已按元素号匹配 '+hit+' 种。多余的零件不会抵扣。'
   }
   function csv(){
     const data=rows.map(r=>[r.element_id,owned[r.element_id]||0,r.need].join(',')+'\r\n')
     blobCSV(['element_id,qty,need\r\n',...data],'我的自备零件')
   }
   const examples=b.lines.map((l,i)=>action('one'+i,esc(l.doc.name)+' × 1',()=>one(i),'box')).join('')
   function fromHome(){
     const home=M.normalizeOwned(household()),n=Object.keys(home).filter(k=>match.has(k)).length
     if(!n)return notice('本机家庭零件箱没有匹配的元素号。演示箱不会参与抵扣。')
     fill(home)
     $('#mkNote').textContent='已按本机家庭清单填入 '+n+' 种。请核对后应用，家庭清单不会扣减。'
   }
   const controls='<div class="mkTools">'+(household?action('household','从家庭零件箱读取',fromHome,'boxes'):'')+action('ownImport','读入 CSV',()=>pickFile('.csv,text/csv',takeCSV,valid),'upload')+
     action('template','下载表格',csv,'download')+action('reset','清零',()=>{fill({});$('#mkNote').textContent='已清零，保存后生效。'},'undo-2')+'</div>'
   const body='<p>按元素号填写已有数量。相同零件只抵扣一次，先分给篮子里靠前的作品。只影响这次合单。</p>'+
     controls+'<details><summary>我已有某个作品的零件</summary><p>点一套，用它替换下方的草稿数量。</p><div class="mkTools">'+examples+'</div></details>'+
     '<p id="mkNote" role="status">表格按 element_id 填元素号，qty 填自备数量，need 为本篮所需。</p>'+
     '<div class="mkFind">'+search()+(q.inventory==='csv'?action('filter','原缺货件',()=>{only=!only;$('#mkFilter').setAttribute('aria-pressed',only);filter()},'','mkMini','id="mkFilter" aria-pressed="false"'):'')+'</div>'+
     rows.map((r,i)=>'<div class="mkItem" id="mkRow'+i+'">'+description(r)+'<span class="mkNeed"><b id="mkNeed'+i+'"></b><small id="mkStock'+i+'">'+(r.short?'库存缺 '+r.short+' 件':'')+
       '</small></span><input class="mkOwn" type="number" min="0" max="'+M.limits.owned+'" placeholder="0" inputmode="numeric" id="mkOwn'+i+'" aria-label="'+esc(partName(r)+' '+r.element_id)+' 自备件数"></div>').join('')+
     '<div id="mkNone" class="mkInfo" hidden>当前筛选没有匹配的零件。</div>'
   function filter(){filterRows(rows,r=>!only||r.short>0)}
   function apply(){
     preview()
     if($('#mkSave').disabled)return
     save({...b,owned:M.normalizeOwned(owned),mode:'refill'});open()
   }
   mount('我的零件',body,action('back','取消',back,'','')+'<b id="mkCount" aria-live="polite"></b>'+action('save','应用抵扣',apply,'check','primary','id="mkSave"'))
   $('#mkSearch').oninput=filter
   document.querySelectorAll('.mkOwn').forEach(el=>{el.oninput=preview})
   fill(owned)
 }
 function supplyButton(action,q,back,short=false){
   return window.StreetSupply&&q.supply_count?action('supply',short?'缺料询价表':'采购核对',()=>supply(q,back,short),'shopping-bag'):''
 }
 function supply(q,back,short=false){
   const {mount,action,valid}=surface(),S=window.StreetSupply
   const all=S.build(B,LIB,q),view=short?S.shortages(all):all,rows=view.rows
   const official=rows.filter(r=>r.evidence_url).length,molds=rows.filter(r=>r.check_mold).length
   const more=rows.filter(r=>r.candidate_count>1).length
   const key=short?'缺料':'供货'
   const mode=all.short?'<div class="mkTools">'+action('all','全部供货 '+all.total,()=>supply(q,back,false),'','mkMini','aria-pressed="'+(!short)+'"')+
     action('short','仅库存缺口 '+all.short,()=>supply(q,back,true),'','mkMini','aria-pressed="'+short+'"')+'</div>':''
   const top='<div class="mkHead"><b>'+key+' '+rows.length+' 种 · '+view.total+' 件</b>'+mode+'</div>'+
     '<div class="mkInfo">整篮 '+q.part_count+' 件，已扣除自备 '+all.self+' 件。'+(short?'此表只含供货方本轮不足的数量。':'此表包含供货方负责的全部数量。')+
     (all.known?'库存为本轮快照，未预留。':'未核库存。')+' 元素号、颜色和实物仍需核对。</div>'+
     '<div class="mkEvidence"><b>官方抽核 '+official+'</b><b>社区记录 '+(rows.length-official)+'</b><b>复核模具 '+molds+'</b></div>'
   const explain='<details><summary>怎样核对编号</summary><p>零件号配合 Rebrickable 颜色号定位款式。元素号指向具体带色零件。官方图示仅供对照外观，无法保证底部结构、实际色差或当前可买。'+
     '有 '+more+' 种对应多个候选元素号，此表只用合单锁定的编号。设计号与零件号数字部分不同的项目另标「复核模具」，不要直接替换。</p>'+
     '<p>询价 CSV 含选定元素号、设计号、用量和证据，unit_cents 与 available 两列留给供应方填人民币分和可用件数。此表不含买家信息、合单编号、凭证或图纸。</p></details>'
   let blocked=''
   try{S.pab(view)}catch(e){blocked=e.message}
   const approved=()=>{
     if(!$('#mkPrivate')?.checked)throw Error('请先确认个人用途和用量。')
   }
   function personal(format){
     approved()
     const type=format==='json'?'application/json':'text/csv'
     const a=document.createElement('a')
     a.href=URL.createObjectURL(new Blob([S.pab(view,format)],{type:type+';charset=utf-8'}))
     a.download='个人用量-'+key+'-'+rows.length+'种.'+format;a.click()
     setTimeout(()=>URL.revokeObjectURL(a.href),8000)
   }
   const pab='<details class="mkPrivate"><summary>个人拼搭 · Pick a Brick 清单</summary>'+
     '<p>按 <a href="https://www.lego.com/en-us/pick-and-build/pick-a-brick" target="_blank" rel="noopener noreferrer">LEGO 美国站</a> 个人用量模板生成，不作商业采购。每份最多 200 种，每种最多 999 件。请自行核对当地支持情况和库存。这里不会上传或下单。</p>'+
     (blocked?'<div class="mkInfo mkWarn">'+esc(blocked)+'</div>':
       '<label class="mkConsent"><input id="mkPrivate" type="checkbox">仅用于个人拼搭。我已核对'+key+' '+view.total+' 件的元素号、颜色和用量。</label>'+
       '<div class="mkTools">'+action('pabCsv','个人 CSV',()=>personal('csv'),'download','mkMini','disabled id="mkPabCsv"')+
       action('pabJson','个人 JSON',()=>personal('json'),'download','mkMini','disabled id="mkPabJson"')+'</div>')+'</details>'
   function purchaseFiles(){
     const start='<details class="mkPrivate" id="mkPurchase"><summary>采购 CSV · Rebrickable 编号或元素号</summary>'
     const intro='<p>按 <a href="https://www.brickswarehouse.com.au/Buying-Guides/buying-lego-parts-for-mocs" target="_blank" rel="noopener noreferrer">Bricks Warehouse 澳洲站模板</a>生成。以下两份都是'+key+' '+view.total+' 件，选一份即可。不会上传或下单。</p>'
     let rb,el
     try{rb=S.partsCSV(B,LIB,view);el=S.partsCSV(B,LIB,view,'element')}
     catch(e){return start+intro+'<p class="mkInfo mkWarn">'+esc(e.message)+'</p></details>'}
     function take(item){
       const label=item.kind==='element'?'元素号':'Rebrickable'
       S.matchPartsCSV(B,LIB,view,item.text)
       const a=document.createElement('a')
       a.href=URL.createObjectURL(new Blob([item.text],{type:'text/csv;charset=utf-8'}))
       a.download='BW-'+label+'-'+key+'-'+item.rows+'行-'+item.quantity+'件.csv'
       a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
     }
     function verify(raw){
       const info=$('#mkPurchaseCheck')
       try{
         const match=S.matchPartsCSV(B,LIB,view,raw)
         info.className='mkInfo'
         info.textContent=(match.kind==='element'?'元素号':'款式和色号')+'表逐行相符，'+match.rows+' 行，'+match.quantity+' 件。请另核平台匹配结果、成色和余量。'
       }catch(error){
         info.className='mkInfo mkWarn';info.textContent=error.message
       }
     }
     return start+intro+'<p>款式表使用 Rebrickable 零件号与颜色号。'+(rb.merged?'相同款色合并了 '+rb.merged+' 行。':'')+'同款色可能对应不同模具。需要保留每个具体候选编号，请选元素号表。</p>'+
       '<div class="mkTools">'+action('purchaseRb','款式配色 · '+rb.rows+' 行',()=>take(rb),'download')+
       action('purchaseElement','元素号 · '+el.rows+' 行',()=>take(el),'download')+'</div>'+
       '<p>可读回刚才的任一份 CSV，对比当前范围。只在本机检查编号与用量。上传前请自行确认当地服务、品相和库存。</p>'+
       '<div class="mkTools">'+action('purchaseCheck','读回核对 CSV',()=>pickFile('.csv,text/csv',verify,valid),'upload')+'</div>'+
       '<p id="mkPurchaseCheck" role="status"></p></details>'
   }
   function row(r,i){
     const type=r.evidence==='official_text_image'?'官方图文':'官方图示'
     return '<div class="mkItem mkSourceRow" id="mkRow'+i+'">'+description(r)+
       '<span class="mkSub"><b>'+r.quantity+' 件</b><small>'+(r.candidate_count>1?r.candidate_count+' 个候选':'')+'</small></span>'+
       '<span class="mkIds">设计 '+esc(r.design_id)+' · RB '+esc(r.rb_part)+' / '+r.color+
       (r.check_mold?' <strong>复核模具</strong>':'')+'</span><span class="mkProof">'+
       (r.evidence_url?'<a href="'+esc(r.evidence_url)+'" target="_blank" rel="noopener noreferrer">'+type+' ↗</a>':'社区记录')+'</span></div>'
   }
   const find='<div class="mkFind">'+search()+'<select id="mkFilter" aria-label="筛选证据"><option value="all">全部项目</option><option value="official">官方抽核</option>'+
     '<option value="community">仅社区</option><option value="mold">复核模具</option><option value="many">多个候选</option></select></div>'
   const footer=action('back','返回',back,'chevron-left','')+action('supplierCsv',key+'询价 CSV',()=>blobCSV([S.sheet(view)],'询价-'+key+'-'+rows.length+'种'),'download','primary')
   mount('采购核对',top+explain+pab+purchaseFiles()+'<small>搜索和筛选只影响查看。下载包含本表全部 '+rows.length+' 种。</small>'+find+rows.map(row).join('')+'<p id="mkNone" hidden>没有匹配的行。</p>',footer)
   if(!blocked)$('#mkPrivate').onchange=e=>{$('#mkPabCsv').disabled=$('#mkPabJson').disabled=!e.target.checked}
   $('#mkSearch').oninput=$('#mkFilter').onchange=()=>{
     const f=$('#mkFilter').value
     filterRows(rows,r=>f==='all'||(f==='official'?r.evidence_url:f==='community'?!r.evidence_url:f==='mold'?r.check_mold:r.candidate_count>1))
   }
 }
 function picks(q,back,initialFilter='all'){
   const {action,mount}=surface()
   const items=q.items.slice().sort((a,b)=>b.short-a.short||String(a.bin||'').localeCompare(String(b.bin||''))||b.supply-a.supply||b.need-a.need)
   const key='market-check:'+scope()+':'+(q.order_id||q.quote_id||q.lines.map(r=>r.revision+'.'+r.quantity).join('_')+q.mode)
   const checked=local(key,{}),progress=Object.create(null)
   let filter=initialFilter
   function line(r,i){
     const id=r.element_id
     const mark=[r.need,r.self,r.supply].join('.')
     if(checked[id]===mark)progress[id]=mark
     const stock=q.inventory==='manual'&&!r.supply?'自备':q.inventory!=='demo'?(r.bin?'库位 '+esc(r.bin)+' · ':'')+'库存 '+r.available:'未核库存'
     return '<div class="mkItem mkPick" id="mkRow'+i+'"><input type="checkbox" value="'+esc(id)+'" id="mkPick'+i+'" aria-label="核对 '+esc(id)+'"'+(progress[id]?' checked':'')+'>'+
       description(r)+'<span class="mkNeed"><b>自备 '+r.self+' · 供 '+r.supply+'</b><small>'+stock+'</small></span>'+
       '<span class="mkSub">'+(r.short?'<strong>缺 '+r.short+' 件</strong>':'<b>'+money(r.subtotal_cents)+'</b>')+'<small>'+(r.unit_cents==null?'无单价':money(r.unit_cents)+'/件')+'</small></span></div>'
   }
   function tick(){
     const n=items.filter(r=>progress[r.element_id]).length
     $('#mkTick').textContent='已核对 '+n+' / '+items.length+' 种'
     $('#mkProgress').style.width=n*100/items.length+'%'
     filterRows(items,r=>filter==='all'||(filter==='missing'?r.short:filter==='supply'?r.supply:filter==='owner'?r.self:!progress[r.element_id]))
   }
   function exportCSV(){
     blobCSV([...M.pickCSV(q.pack.lines,q)],'逐步配货-'+(q.order_id||nameOf(q)))
   }
   function paper(labels){
     const w=window.open('','_blank')
     if(!w)return notice('请允许打开配货清单窗口。')
     w.opener=null
     w.document.open();w.document.write(M.sheets(q,B,LIB,{labels}));w.document.close()
   }
   const output='<div class="mkTools">'+action('sheet','打印核对单',()=>paper(false),'printer')+
     (q.supply_count?action('labels','附 '+q.fees.bags+' 张袋签',()=>paper(true),'package-check')+
       action('allocation','库位计划',()=>download(M.allocation(q),'库位计划-'+(q.order_id||nameOf(q))),'file-down'):'')+'</div>'
   const body='<div class="mkInfo">共 '+q.part_count+' 件　自备 '+q.self_count+' 件　供货 '+q.supply_count+' 件<br>勾选用于手工清点，不扣库存。配货表按作品、套数、步骤展开。'+(q.inventory==='demo'?' 未核库存时可拣数量留空。':'')+'</div>'+
     output+
     '<div class="mkFind">'+search()+'<select id="mkFilter" aria-label="筛选配货清单"><option value="all">全部</option><option value="missing">库存不足</option><option value="supply">供货件</option><option value="owner">自备件</option><option value="todo">未核对</option></select></div>'+
     items.map(line).join('')+'<div id="mkNone" class="mkInfo" hidden>当前筛选没有匹配的零件。</div>'
   mount('配货清单',body,action('back','返回',back,'chevron-left','')+'<div class="mkProgress"><b id="mkTick"></b><i id="mkProgress"></i></div>'+action('csv','逐步 CSV',exportCSV,'download','primary'))
   $('#mkSearch').oninput=tick
   $('#mkFilter').value=filter
   $('#mkFilter').onchange=e=>{filter=e.target.value;tick()}
   items.forEach((r,i)=>{$('#mkPick'+i).onchange=e=>{
     if(e.target.checked)progress[r.element_id]=[r.need,r.self,r.supply].join('.')
     else delete progress[r.element_id]
     write(key,progress);tick()
   }})
   tick()
 }
 function confirm(q,intent){
   const {action,mount,valid}=surface()
   const online=!!q.quote_id
   const again=()=>confirm(q,intent)
   const cards=q.pack.lines.map((l,i)=>card(l,i,action,again,false,q.lines[i])).join('')
   const body='<div class="mkInfo"><strong>'+modeName(q)+' · '+q.quantity+' 套</strong><br>'+scopeText(q)+'</div>'+cards+bill(q)+
     '<div class="mkTools mkExports">'+action('picks','配货清单',()=>picks(q,again),'list-checks')+supplyButton(action,q,again)+action('export','导出方案',()=>planFile(q),'download')+'</div>'+
     status(q)+'<p>'+(online?'提交后由本机服务保存本次版本与价格，等待人工核对。':'只保存在这台设备，稍后可导入联机街区重新核价。')+'不会收款、预留或发货。</p>'
   async function send(){
     if(!online){
       const order={...q,status:'LOCAL',name:nameOf(q),order_id:'DRAFT-'+salt(),created_at:new Date().toISOString(),buyer:player.name}
       const ok=remember(order)
       receipt(order,ok?'':'本机空间不足，请导出方案备份。')
       return
     }
     const w=scope()
     if(local(pendingKey(w)))return unresolved(w)
     const p={...intent,quote_id:q.quote_id,requestId:salt()}
     if(!store(pendingKey(w),p))return notice('无法在本机记录重试凭证，请先导出方案并释放空间。')
     memory.delete(pendingKey(w))
     await submit(p,w,valid)
   }
   mount('核对合单',body,total(q)+action('back','返回',open,'','')+action('send',online?'提交待核价单':'保存草稿',send,'check','sun'))
 }
 function remember(o){
   const {order_id,status,created_at,name,total_cents,quantity,mode}=o
   const summary={order_id,status:stage(o),created_at,name,total_cents:agreed(o)?o.offers.at(-1).total_cents:total_cents,quantity,mode}
   if(status==='LOCAL'){
     if(!write('market-draft:'+order_id,o))return false
   }else{
     const keys=local(receiptKeys,{})
     if(!write(receiptKeys,{...keys,[order_id]:o.receipt}))return false
   }
   const old=local(recordsKey,[])
   const all=[summary,...old.filter(r=>r.order_id!==order_id)].sort((a,b)=>b.created_at.localeCompare(a.created_at))
   return write(recordsKey,all)
 }
 function unresolved(w,error=''){
   const {action,mount,valid}=surface(),p=local(pendingKey(w))
   if(!p)return open()
   mount('核对提交结果','<div class="mkInfo mkWarn">'+esc(error||'上一笔合单尚未收到回执。')+'</div>'+
     '<p>使用相同凭证重试。若服务已经接单，只会取回原回执。当前篮子不会重复申请。</p>',
     action('orders','合单记录',orders,'list-checks','')+action('retry','找回回执',()=>submit(p,w,valid),'rotate-cw','primary'))
 }
 async function submit(p,w,valid){
   if(busy||w!==scope())return
   busy=true
   try{
     const result=await API.market('submit',p)
     const ok=remember(result)
     if(ok){
       if(scope()===w&&JSON.stringify(request(cart()))===JSON.stringify({lines:p.lines,mode:p.mode,owned:p.owned}))save(fresh(),w)
       write(pendingKey(w),null)
     }
     if(valid())receipt(result,ok?'':'请下载私密回执。本机空间不足，已保留重试凭证。')
   }catch(e){
     if(['REQUOTE','NO_SUPPLY','SHORTAGE','INVALID','INVALID_PLAN','NOT_FOUND','STALE'].includes(e.code)){
       write(pendingKey(w),null)
       if(valid())screen('需要重新核对',e.message,open)
     }else if(valid())unresolved(w,e.message)
   }finally{busy=false}
 }
 const isExpired=h=>!h.reply&&Date.parse(h.expires_at)<=Date.now()
 const stage=o=>o.status==='QUOTED'&&o.offers?.length&&isExpired(o.offers.at(-1))?'QUOTE_EXPIRED':o.status
 const agreed=o=>o.offers?.at(-1)?.reply?.action==='accept'
 const diff=n=>n===0?'不变':(n<0?'−':'＋')+money(Math.abs(n))
 const stamp=t=>new Date(t).toLocaleString('zh-CN')
 function repriced(o,h){
   const revised=M.reprice(o,h.prices)
   if(revised.total_cents!==h.total_cents||revised.short_count!==h.short_count||o.quote_id!==h.quote_id)
     throw Error('报价与清单不一致，请重新加载回执。')
   return {...o,...revised,offer_id:h.id}
 }
 function offerSummary(o,h){
   return '<div class="mkCompare"><div><small>提交估价</small><strong>'+money(o.total_cents)+'</strong></div><div><small>第 '+h.version+' 版报价</small><strong>'+money(h.total_cents)+'</strong></div>'+
     '<div><small>差额</small><strong>'+diff(h.total_cents-o.total_cents)+'</strong></div></div>'
 }
 function replyConfirm(o,h,answer,back){
   const {action,mount,valid}=surface(),accept=answer==='accept'
   const reload=()=>lookup(o.order_id,o.receipt)
   const body=offerSummary(o,h)+'<p>单号 '+esc(o.order_id)+'<br>报价版本 '+esc(h.id.slice(0,12))+' · '+esc(stamp(h.expires_at))+' 到期</p>'+
     '<div class="mkInfo">'+esc(h.reason)+'<br>'+scopeText(o)+'</div>'+
     (accept?'<label class="mkConsent"><input type="checkbox" id="mkAgree">我已核对这一版报价和配货范围，同意继续模拟拣件。回复后无法在本轮改动。</label>':
       '<label class="mkReason">请说明要调整的内容<input type="text" maxlength="140" id="mkReturn" placeholder="例如 请补足红色薄板，再更新报价"></label>')+
     '<p>回复将保存在本机服务，商家可查。请勿填写住址、支付信息或其他个人资料。此操作不收款、不锁库存、不发货。</p>'+
     '<div id="mkAnswerError" class="mkInfo mkWarn" role="alert" hidden></div>'
   async function send(){
     if(busy)return
     if(accept&&!$('#mkAgree').checked)return notice('请先核对报价与配货范围。')
     const reason=accept?'':$('#mkReturn').value.trim()
     if(!accept&&(reason.length<2||/[\x00-\x1f\x7f<>\u202a-\u202e\u2066-\u2069]/.test(reason)))return notice('请填 2 至 140 字退回原因，不含换行或尖括号。')
     if(accept&&isExpired(h))return notice('此报价已过期，请刷新回执。')
     const button=$('#mkSend'),field=$(accept?'#mkAgree':'#mkReturn')
     button.disabled=field.disabled=busy=true
     try{
       const next=await API.market('reply',{order_id:o.order_id,receipt:o.receipt,offer_id:h.id,action:answer,reason})
       const ok=remember(next)
       if(valid())receipt(next,ok?'':'请下载私密回执，本机留存空间不足。')
     }catch(e){
       if(!valid())return
       const el=$('#mkAnswerError')
       el.textContent=(e.message||'没有收到答复结果。')+' 可先刷新回执查看最新状态，或在这里用相同内容重试。'
       el.hidden=false;el.scrollIntoView({block:'nearest'})
     }finally{button.disabled=field.disabled=busy=false}
   }
   mount(accept?'确认此版报价':'退回修改',body,action('back','返回',back,'','')+action('reload','刷新回执',reload,'','')+
     action('reply',accept?'确认同意':'确认退回',send,'check','primary','id="mkSend"'))
 }
 function negotiation(o,index,back){
   const {action,mount}=surface(),h=o.offers[index],latest=index===o.offers.length-1
   const current=latest&&!h.reply&&o.status==='QUOTED',expired=isExpired(h)
   const go=i=>negotiation(o,i,back),again=()=>go(index)
   const now=repriced(o,h),rows=now.items.filter(r=>r.supply)
   const old=new Map(o.items.map(r=>[r.element_id,r]))
   const changed=rows.filter(r=>r.short||old.get(r.element_id).unit_cents!==r.unit_cents).sort((a,b)=>b.short-a.short)
   function line(r){
     const base=old.get(r.element_id)
     const adjust=r.subtotal_cents-base.subtotal_cents
     return '<div class="mkItem mkQuoted">'+description(r)+
       '<span class="mkNeed"><b>供 '+r.supply+' · 可用 '+r.available+'</b><small>'+(r.short?'缺 '+r.short+' 件':'')+'</small></span>'+
       '<span class="mkSub"><b>'+money(r.unit_cents)+'/件</b><small>原 '+money(base.unit_cents)+' · '+diff(adjust)+'</small></span></div>'
   }
   const nav='<div class="mkHead"><b>第 '+h.version+' / '+o.offers.length+' 版</b><div class="mkTools">'+
     (index?action('prev','上一版',()=>go(index-1),'chevron-left'):'')+
     (!latest?action('next','下一版',()=>go(index+1),'chevron-right'):'')+
     action('reload','刷新回执',()=>lookup(o.order_id,o.receipt),'rotate-cw')+'</div></div>'
   const result=h.reply?(h.reply.action==='accept'?'已同意 · 可模拟拣件':'已退回 · '+esc(h.reply.reason))+'<small>'+esc(stamp(h.reply.at))+'</small>':
     expired?'本版已过期。'+(latest?'等待商家重新报价。':''):'有效至 '+esc(stamp(h.expires_at))
   const notes='<div class="mkInfo'+(h.short_count||expired?' mkWarn':'')+'"><b>'+result+'</b><br>'+
     (h.short_count?'仍缺 '+h.short_count+' 件。报价按完整供货量计算，需补齐后重新出具。':'本轮供货数量够用，未预留。')+'</div>'+
     '<div class="mkOfferNote"><small>商家说明 · '+esc(stamp(h.issued_at))+'</small><p>'+esc(h.reason)+'</p></div>'
   const detail='<p>积木费 '+money(o.fees.parts_cents)+' → '+money(h.fees.parts_cents)+'，创作者分成 '+money(o.fees.creator_cents)+' → '+money(h.fees.creator_cents)+'。分袋、图册、包装、运费与服务费不变。</p>'+
      '<details class="mkRevision"><summary>原始合单 · 版本与范围</summary><p>'+esc(o.order_id)+'<br>提交版本 '+esc(o.quote_id.slice(0,12))+' · 报价 '+esc(h.id.slice(0,12))+'</p>'+
      o.lines.map(l=>'<p>'+esc(l.name)+' × '+l.quantity+' · '+esc(l.revision)+'</p>').join('')+'<p>'+scopeText(o)+'</p></details>'
   const body=nav+offerSummary(o,h)+notes+(latest&&current&&!expired&&h.short_count?'<div class="mkTools">'+supplyButton(action,now,again,true)+'</div>':'')+detail+
     '<div class="mkHead"><b>调价或缺料 · '+changed.length+' 种</b></div>'+changed.map(line).join('')+
     '<details class="mkQuoteAll"><summary>全部供货单价与可用数 · '+rows.length+' 种</summary>'+rows.map(line).join('')+'</details>'+
     '<p>所有报价均为模拟，未收款或发货。仅在最新有效报价下同意后，商家才可继续模拟拣件。</p>'
   const controls=current?action('return','退回修改',()=>replyConfirm(o,h,'return',again),'','')+
     action('accept','同意报价',()=>replyConfirm(o,h,'accept',again),'check','primary',(expired||h.short_count)?'disabled':''):
     !latest?action('latest','最新报价',()=>go(o.offers.length-1),'chevron-right','primary'):''
   mount('核对商家报价',body,action('back','回执',back,'chevron-left','')+controls)
 }
 function receipt(o,error=''){
   const {action,mount}=surface(),draft=o.status==='LOCAL',again=()=>receipt(o,error)
   const h=o.offers?.at(-1),q=agreed(o)?repriced(o,h):o
   const cards=o.pack.lines.map((l,i)=>card(l,i,action,again,false,o.lines[i])).join('')
   const head='<div class="mkReceipt"><div>'+icon('package-check')+'<b>'+esc(labels[stage(o)]||'合单回执')+'</b></div><strong>'+money(q.total_cents)+'</strong>'+
     '<span>'+(h?(agreed(o)?'同意价 · ':'原估价 · '):'')+esc(modeName(o))+' · '+o.quantity+' 套 · '+esc(date(o.created_at))+'</span><small>'+esc(o.order_id)+'</small></div>'
   const note=(draft?'仅保存在当前设备，尚未提交。':'本机服务已保存图纸和配货范围。回执含查询凭证，请妥善保管。')+'未收款，未预留，未发货。'
   const revision=h?'<div class="mkOffer"><div><small>第 '+h.version+' 版报价'+(h.short_count?' · 缺 '+h.short_count+' 件':'')+'</small><b>'+money(h.total_cents)+' <small>较原价 '+diff(h.total_cents-o.total_cents)+'</small></b></div>'+
     action('offer',stage(o)==='QUOTED'?'核对报价':'报价记录',()=>negotiation(o,o.offers.length-1,again),'chevron-right','primary')+'</div>':''
   const refresh=draft?'':'<div class="mkHead"><small>'+(h&&!agreed(o)?'下方为原始申请':'未收款 · 未发货')+'</small>'+action('reload','刷新回执',()=>lookup(o.order_id,o.receipt),'rotate-cw')+'</div>'
   const body=head+revision+refresh+(error?'<div class="mkInfo mkWarn">'+esc(error)+'</div>':'')+
     '<p>'+note+'</p><div class="mkInfo">'+scopeText(o)+'</div>'+cards+bill(q)+
     '<div class="mkTools mkExports">'+(h&&!agreed(o)?'':action('picks','配货清单',()=>picks(q,again),'list-checks')+supplyButton(action,q,again))+action('export','导出方案',()=>planFile(q),'download')+
     (draft?'':action('credential','私密回执',()=>download({format:'brick-market-receipt/v1',order_id:o.order_id,receipt:o.receipt},o.order_id),'save'))+'</div>'
   const restore=()=>previewImport(imported(JSON.stringify(o)),again)
   mount(draft?'本机草稿':'合单回执',body,action('history','合单记录',orders,'list-checks','')+
     action('again',draft?'载入草稿':'再来一篮',restore,'plus','')+action('close','完成',hide,'check','primary'))
 }
 async function lookup(id,token){
   if(!validId(id))throw Error('回执编号无效。')
   let o
   const {mount,valid}=surface()
   mount('读取合单','<div class="mkInfo">正在核对原始方案…</div>')
   try{
     if(id.startsWith('DRAFT-'))o=local('market-draft:'+id)
     else o=await API.receipt(id,token||local(receiptKeys,{})[id])
     if(o?.format!=='brick-market/v1'||o.order_id!==id)throw Error('找不到相应的材料方案。')
     if(!valid())return
     const ok=remember(o)
     receipt(o,ok?'':'本机空间不足，请导出文件保存。')
   }catch(e){if(valid())screen('未能读取合单',e.message,orders)}
 }
 function orders(){
   const {action,mount,valid}=surface()
   const history=local(recordsKey,[])
   function importedReceipt(raw){
     const data=JSON.parse(raw)
     if(data?.format!=='brick-market-receipt/v1'||!/^BS-\d{8}-[A-F0-9]{16}$/.test(data.order_id)||!/^[a-f0-9]{48}$/.test(data.receipt))throw Error('请选择从合单下载的私密回执。')
     return lookup(data.order_id,data.receipt)
   }
   const pending=local(pendingKey(scope()))?'<div class="mkInfo mkWarn">上次提交结果待确认。'+action('recover','核对结果',open,'rotate-cw')+'</div>':''
   const body=pending+'<p>这台设备的申请与离线草稿。打开合单会查询最新核价状态。</p>'+
     (history.length?history.map((o,i)=>'<div class="mkRecord"><div><b>'+esc(o.name)+'</b><small>'+esc(modeName(o))+' · '+o.quantity+' 套 · '+money(o.total_cents)+'</small><small>'+esc(date(o.created_at))+'</small></div>'+
       action('order'+i,esc(labels[o.status]||'查看'),()=>lookup(o.order_id),'chevron-right')+'</div>').join(''):'<div class="mkEmpty">'+icon('list-checks')+'<h3>还没有合单记录</h3></div>')
   mount('合单记录',body,action('back','材料篮',open,'shopping-bag','primary')+action('load','读取私密回执',()=>pickFile('.json,application/json',importedReceipt,valid),'upload',''))
 }
 return {calls:{market:()=>run(open),marketOrders:()=>run(orders),marketAdd:k=>run(()=>add(lots[k])),marketAction:k=>run(bindings[k])},
   open,add,count,orders,bundle,linkInventory:fn=>{household=fn},addWithInventory:(work,owned)=>add(work,M.normalizeOwned(owned))}
 }
})()
