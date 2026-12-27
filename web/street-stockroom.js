// Family material comparisons stay in this browser. The sample box is a
// throwaway view; it can never supply a real basket discount.
;(function(){
 'use strict'
 window.streetStockroom=function({shelf,market,guide,show,hide,notice,btn,icon,brick,esc,lots,read,store,cleanup,game,money}){
 const C=window.StockroomCore,$=s=>document.querySelector(s)
 const mainKey='family-elements-v1',priceKey='family-prices-v1'
 const sum=o=>Object.values(o).reduce((a,b)=>a+b,0)
 const home=()=>C.counts(read(mainKey,{}))
 const count=()=>sum(home())
 const stock=()=>demo?examples:home()
 const prices=()=>demo?null:read(priceKey)
 const examples=C.demo(Shops.list[0],Shops.list[1])
 let demo=false,filter='all',page=0,callbacks={},active=null
 market.linkInventory?.(home)
 function surface(){
   const actions={},node={}
   const valid=()=>node===active
   function action(key,label,fn,glyph='',cls='srMini',attrs=''){
     actions[key]=fn
     return btn('stockAction:'+key,label,glyph,cls,attrs)
   }
   function mount(title,content,foot=''){
     show(title,'<div class="sr">'+content+'</div>',foot?'<div class="srFoot">'+foot+'</div>':'',true)
     callbacks=actions;active=node
     cleanup(()=>{if(valid()){callbacks={};active=null}})
   }
   return {action,mount,valid}
 }
 function run(fn){
   try{const out=fn?.();if(out?.then)out.catch(e=>notice(e.message))}
   catch(e){notice(e.message)}
 }
 const short=s=>Array.from(String(s)).slice(0,24).join('')
 const names=(name,suffix)=>Array.from(String(name)).slice(0,Math.max(1,23-suffix.length)).join('')+'·'+suffix
 const heading=s=>'<div class="srBanner">'+s+'</div>'
 const warning=()=>demo?'<div class="srAlert">演示零件箱仅供试算，不会更改你的本机清单，演示件不能抵扣。</div>':''
 const small=(s)=>'<small>'+s+'</small>'
 const gauge=(pc)=>'<div class="srTrack"><i style="width:'+pc+'%"></i></div>'
 const thumb=doc=>'<img class="srImg" alt="" src="'+game.preview(doc.parts)+'">'
 function symbol(r){
   if(!r.id)return '<i class="srIcon">'+icon('box')+'</i>'
   const type=B.types[r.id]
   if(type.w*type.l>48)return '<i class="srIcon"><i style="background:'+LIB.e.colors[r.color].hex+'"></i></i>'
   return '<i class="srIcon">'+brick(type,r.color)+'</i>'
 }
 const detail=r=>symbol(r)+'<div class="srDesc"><b>'+esc(r.name)+'</b>'+small((r.id?esc(r.id)+' · ':'')+esc(r.element_id))+'</div>'
 function downloadCSV(text,name){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}))
   a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
 }
 function file(valid,handler){
   const input=document.createElement('input')
   input.type='file';input.accept='.csv,.tsv,.txt,text/csv,text/tab-separated-values'
   input.onchange=async()=>{
     const file=input.files[0]
     if(!file)return
     try{
       if(file.size>1500000)throw Error('表格需小于 1.5 MB。')
       const raw=await file.text()
       if(valid())handler(raw)
     }catch(e){if(valid())notice(e.message)}
   }
   input.click()
 }
 function preview(input,kind,back){
   const {action,mount}=surface(),price=kind==='price',ids=Object.keys(input)
   if(!ids.length)return notice('表格没有可用的正数量，清单保持不变。')
   const unknown=ids.filter(k=>!C.describe(k).id).length
   const alt=ids.filter(k=>C.describe(k).id&&!C.describe(k).primary).length
   const old=price?read(priceKey)||{}:home()
   const top=price?'新参考表共 '+ids.length+' 种，原表 '+Object.keys(old).length+' 种。确认后将替换本机参考价。':
     '这次读入 '+ids.length+' 种、'+sum(input)+' 件。本机原有 '+sum(old)+' 件。可选择替换原表或按件数相加。'
   const note=(unknown?'其中 '+unknown+' 种不在街区目录。':'')+(alt?'有 '+alt+' 种属于其他候选元素号。':'')
   const body=heading(top)+(note?'<div class="srAlert">'+note+' 数量会保留，只按图纸的精确元素号匹配。</div>':'')+
     '<h3>预览前 '+Math.min(8,ids.length)+' 种</h3>'+ids.slice(0,8).map(k=>'<div class="srRow">'+detail(C.describe(k))+
      '<b>'+(price?money(input[k].cents)+' · 可用 '+input[k].available:input[k]+' 件')+'</b></div>').join('')+
     '<p>只保存在本机，不会扣库存，不会变动原文件。</p>'
   const apply=combine=>{
     const now=read(price?priceKey:mainKey)||{}
     if(JSON.stringify(now)!==JSON.stringify(old))return notice('另一页更新了清单，请返回后重新导入。')
     if(store(price?priceKey:mainKey,combine?C.merge(old,input):input)){demo=false;page=0;filter='all';back()}
   }
   mount(price?'核对采购参考':'核对家庭清单',body,action('back','取消',back,'','')+
     (!price&&Object.keys(old).length?action('merge','合并数量',()=>apply(true),'plus',''):'')+
     action('apply',Object.keys(old).length?'确认替换':'确认导入',()=>apply(false),'check','primary'))
 }
 function priceScreen(back=dashboard){
   const {action,mount,valid}=surface(),price=read(priceKey)
   const body=heading('<b>只用于家庭零件箱</b><p>可导入自己的报价表，按元素号核对缺件的参考单价与可用量。正式申请仍以材料篮服务核价为准。</p>')+
     '<div class="srSample"><b>CSV 表头与样例</b><code>element_id,unit_price,available<br>300421,0.52,18<br>4109995,0.35,30</code></div>'+
     '<p>单价按人民币元，最多两位小数。可用数为非负整数。每个元素号只填一行。没有表时按每件 ¥0.50 演示。</p>'+
     (price?'<div class="srRow"><b>当前参考表 · '+Object.keys(price).length+' 种</b>'+
       action('clear','停用参考表',()=>{if(store(priceKey,null))back()},'x')+'</div>':'')+
     action('template','下载格式样例',()=>downloadCSV('element_id,unit_price,available\r\n300421,0.52,18\r\n4109995,0.35,30\r\n','采购参考格式样例'),'download')
   mount('采购参考价',body,action('back','返回',back,'chevron-left','')+
     action('pick','导入参考价',()=>file(valid,s=>preview(C.table(s,true),'price',back)),'upload','primary'))
 }
 function inventory(back=dashboard){
   const {action,mount}=surface()
   const before=home(),draft={...before}
   let all=!Object.keys(before).length,index=0
   function lookup(){
     const term=$('#srSearch').value.trim().toLowerCase().replaceAll('x','×').replaceAll('*','×')
     const match=r=>[r.name,r.id,r.element_id].join(' ').toLowerCase().includes(term)
     const owned=Object.keys(draft).map(C.describe)
     const list=all?[...C.items,...owned.filter(x=>!x.primary)]:owned
     const shown=list.filter(match)
     const pages=Math.max(1,Math.ceil(shown.length/12))
     index=Math.max(0,Math.min(index,pages-1))
     $('#srRows').innerHTML=shown.slice(index*12,index*12+12).map(r=>{
       const k=r.element_id
       return '<label class="srRow">'+detail(r)+'<input class="srQty" type="number" placeholder="0" min="0" max="999999" inputmode="numeric" data-element="'+esc(k)+'" aria-label="'+esc(r.name+' '+k)+' 数量" value="'+(draft[k]||'')+'"></label>'
     }).join('')||'<p>没有匹配零件。可按元素号扫入或切换全部色卡。</p>'
     $('#srPrev').disabled=index===0;$('#srNext').disabled=index===pages-1
     $('#srPage').textContent=(index+1)+' / '+pages+' 页 · '+shown.length+' 种'
     $('#srMode').textContent=all?'只看已有':'全部色卡'
     sync()
   }
   function sync(){
     let valid=true
     for(const el of document.querySelectorAll('.srQty')){
       const ok=el.value===''?!el.validity.badInput:/^\d{1,6}$/.test(el.value)
       el.setAttribute('aria-invalid',!ok)
       if(!ok){valid=false;continue}
       const k=el.dataset.element
       if(+el.value)draft[k]=+el.value
       else delete draft[k]
     }
     $('#srSave').disabled=!valid
     $('#srTally').textContent=valid?sum(draft)+' 件':'需填整数'
     return valid
   }
   const redraw=fn=>{if(!sync())return notice('请先修正当前页上的数量。');fn();lookup()}
   function scan(){
     if(!sync())return
     const el=$('#srScan'),id=el.value.trim()
     if(!/^\d{1,14}$/.test(id))return notice('请按精确元素号扫入，不接受设计号或非数字内容。')
     const r=C.describe(id)
     if(!r.id)return notice('此元素未收录，未计入。可以通过 CSV 保留额外元素。')
     const n=(draft[id]||0)+1
     if(n>999999)return notice('该元素数量超出上限。')
     draft[id]=n
     $('#srLast').textContent=r.name+' · '+id+' 已计 '+n+' 件'+(r.primary?'':'，属于备用元素号')
     el.value='';el.focus()
     const known=document.querySelector('.srQty[data-element="'+id+'"]')
     if(known)known.value=n
     lookup()
   }
   function save(){
     if(!sync())return
     if(JSON.stringify(before)!==JSON.stringify(home()))return notice('另一页已更新清单，请重新打开再清点。')
     if(store(mainKey,C.counts(draft)))back()
   }
   const body='<p>逐件输入元素号并回车，或直接修改数量。只有点「保存清点」才会更新本机清单。</p>'+
     '<div class="srRow"><input id="srScan" placeholder="扫描或输入元素号" aria-label="元素号" inputmode="numeric" maxlength="14">'+action('scan','记 1 件',scan,'plus','primary')+'</div>'+
     '<small id="srLast" role="status">不同模具或不同候选编号不会自动合并。</small>'+
     '<div class="srRow"><input id="srSearch" type="search" placeholder="按颜色、编号或规格查找" aria-label="查找零件">'+
      action('mode','全部色卡',()=>redraw(()=>{all=!all;index=0}),'','srMini','id="srMode"')+'</div>'+
     '<div id="srRows"></div><div class="srRow">'+action('prev','上一页',()=>redraw(()=>index--),'chevron-left','srMini','id="srPrev"')+
     '<small id="srPage"></small>'+action('next','下一页',()=>redraw(()=>index++),'chevron-right','srMini','id="srNext"')+'</div>'
   mount('清点家庭零件',body,action('back','取消',back,'','')+'<b id="srTally"></b>'+action('save','保存清点',save,'check','primary','id="srSave"'))
   $('#srSearch').oninput=()=>redraw(()=>{index=0})
   $('#srRows').oninput=sync
   $('#srScan').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();scan()}}
   lookup()
 }
 function collect(){
   const works=[],seen=new Set()
   const add=(d,source,saved=false)=>{
     if(!d?.parts?.length||d.parts.length<2)return
     const rev=B.revision(d.parts)
     if(seen.has(rev))return
     seen.add(rev)
     works.push({name:d.name,parts:d.parts,revision:rev,source,saved})
   }
   if(demo)for(const d of Shops.list)add(d,'街区样例')
   else{
     const entries=shelf.all?shelf.all():shelf.list().map(w=>shelf.get(w.rev))
     for(const d of entries)add(d,'收藏',true)
     for(const d of lots)add(d,'本街')
   }
   return works
 }
 function dashboard(){
   const {action,mount,valid}=surface()
   const own=stock(),price=prices()
   const sorted=collect().map(doc=>({doc,scan:C.scan(doc,own,price)})).sort((a,b)=>a.scan.missing-b.scan.missing||b.scan.percent-a.scan.percent)
   const available=sorted.filter(x=>x.scan.missing===0).length
   const view=sorted.filter(x=>filter==='all'||(filter==='shelf'?x.doc.saved:!x.scan.missing))
   const pages=Math.max(1,Math.ceil(view.length/4))
   page=Math.min(pages-1,Math.max(0,page))
   const back=dashboard
   const mode=()=>{demo=!demo;filter='all';page=0;dashboard()}
   const tab=(k,label)=>action('tab'+k,label,()=>{filter=k;page=0;dashboard()},'','srMini','aria-pressed="'+(filter===k)+'"')
   const importFile=()=>file(valid,t=>preview(C.table(t),'stock',dashboard))
   const hero='<div class="srHero"><div><small>'+(demo?'演示清单':'本机清单')+'</small><b>'+sum(own)+' 件</b></div>'+
     '<div><small>元素号</small><b>'+Object.keys(own).length+' 种</b></div><div><small>单独能搭</small><b>'+available+' 款</b></div></div>'
   const tools=demo?warning():'<div class="srActions">'+(window.streetScan?action('scan','拍照盘点',scanDesk,'camera','srMini srPhoto'):'')+action('import','导入 CSV',importFile,'upload')+
     action('inventory','逐件清点',()=>inventory(back),'scan')+action('price',price?'参考价 '+Object.keys(price).length+' 种':'采购参考价',()=>priceScreen(back),'settings-2')+
     action('csv',sum(own)?'导出清单':'表格模板',()=>downloadCSV(sum(own)?C.csv(own):'element_id,qty\r\n300421,0\r\n4109995,0\r\n',sum(own)?'家庭零件清单':'家庭清点模板'),'download')+'</div>'+
     (!sum(own)?heading('从表格导入 element_id 和 qty，或按元素号清点。先用演示箱试试怎样用两块小板补齐一块大板。'):'')
   const cards=view.slice(page*4,page*4+4).map(({doc,scan:q},i)=>{
     const label=q.missing?'还缺 '+q.missing+' 件':'能搭齐'
     return action('check'+i,thumb(doc)+'<div class="srDesc"><b>'+esc(doc.name)+'</b><small>'+doc.source+' · 共 '+q.total+' 件</small>'+gauge(q.percent)+
       '<span class="'+(q.missing?'':'srOK')+'">'+label+'</span></div>',()=>inspect(doc,back,true),'','srCard')
   }).join('')
   const empty='<p>'+(filter==='shelf'?'先在街区收藏一件作品。':filter==='ready'?'还没有齐件作品。可查看全部并尝试同色替件。':'先在街区搭一个作品或将图纸收入作品架。')+'</p>'
   const pager=pages>1?'<div class="srRow">'+action('prev','上一页',()=>{page--;dashboard()},'chevron-left','srMini',page===0?'disabled':'')+
     '<small>'+(page+1)+' / '+pages+' 页</small>'+action('next','下一页',()=>{page++;dashboard()},'chevron-right','srMini',page+1===pages?'disabled':'')+'</div>':''
   const body=hero+tools+'<div class="srTabs">'+tab('all','全部 '+sorted.length)+(!demo?tab('shelf','我的收藏'):'')+tab('ready','能搭齐 '+available)+'</div>'+
     (cards?'<div class="srGrid">'+cards+'</div>':empty)+pager+'<small>各作品单独比对，合在一起需在材料篮重算。未扣减任何零件。</small>'
   mount('家庭零件箱',body,action('sample',demo?'回到我的清单':'试用演示箱',mode,'boxes',demo?'primary':'')+action('close','完成',hide,'check',demo?'':'primary'))
 }
 const priceText=q=>q.material===null?'待询价':money(q.material)
 const status=q=>q.missing?'还缺 '+q.missing+' 件':'能搭齐'
 const supplier=q=>q.short===null?'演示价 ¥0.50 / 件':q.short?'参考表还缺 '+q.short+' 件':'参考表数量充足'
 const summary=(doc,q)=>'<div class="srOverview">'+thumb(doc)+'<div class="srDesc"><b>'+esc(doc.name)+'</b>'+
   small(q.rev+' · '+q.total+' 件 · '+q.rows.length+' 种')+gauge(q.percent)+
   '<strong>'+q.self+' 件自备　'+status(q)+'</strong>'+small('仅缺件参考 '+priceText(q)+' · '+supplier(q))+'</div></div>'
 function basketConfirm(doc,back){
   if(demo)return
   const {action,mount}=surface(),own=home()
   const body=summary(doc,C.scan(doc,own,prices()))+heading('<b>加入一套，按家庭清单重算整篮</b>'+
    '<p>篮中现有 '+market.count()+' 套。自备件只分配一次，将替换原先的手填抵扣。清单数量不变。</p>')+
    '<p>联机时会把这份图纸交给当前街区服务，核价时只发送本篮实际用到的自备件数量。采购参考表不会上传。此处不提交申请。</p>'
   const go=()=>{
     if(demo||JSON.stringify(own)!==JSON.stringify(home()))return notice('清单已更新，请返回再次核对。')
     return market.addWithInventory(doc,own)
   }
   mount('按家庭清单补缺',body,action('back','返回',back,'chevron-left','')+action('basket','确认加入并重算',go,'shopping-bag','primary'))
 }
 function inspect(work,back=dashboard,internal=false,start=0,onlyMissing=true,variant=false){
   if(!internal){demo=false;filter='all';page=0}
   const {action,mount}=surface()
   const revision=C.validate(work)
   const doc={name:short(work.name||'我的作品'),parts:work.parts.map(({id,color,x,y,z,r})=>({id,color,x,y,z,r})),revision}
   const own=stock(),price=prices(),q=C.scan(doc,own,price)
   const rows=onlyMissing&&q.missing?q.rows.filter(r=>r.missing):q.rows
   const pages=Math.max(1,Math.ceil(rows.length/8))
   start=Math.min(Math.max(0,start),pages-1)
   const refresh=(index=start,missing=onlyMissing)=>inspect(doc,back,true,index,missing,variant)
   const again=()=>refresh()
   const csv=()=>{
     const rows=q.rows.filter(r=>r.missing).map(r=>[r.element_id,r.missing,r.id,r.color,r.qty,r.self,r.unit??'',r.short??''].join(','))
     downloadCSV('element_id,qty,part_id,colour_code,required,owned_used,unit_cents,unavailable\r\n'+rows.join('\r\n')+'\r\n','缺件-'+q.rev)
   }
   const tools='<div class="srActions">'+(demo?'':action('inventory','清点数量',()=>inventory(again),'scan')+action('price','采购参考价',()=>priceScreen(again),'settings-2'))+
     (q.missing?action('csv','导出缺件 CSV',csv,'download'):'')+action('guide','3D 跟拼',()=>guide(doc,again),'boxes')+'</div>'
   const entries=rows.slice(start*8,start*8+8).map((r,i)=>{
     const info=small('自备 '+r.self+' / '+r.qty+(r.missing?' · 缺 '+r.missing:' · 齐件'))
     const quote=r.missing?small((r.unit===null?'未收录报价':money(r.unit)+' / 件')+(r.short?' · 未覆盖 '+r.short+' 件':'')):''
     return '<div class="srRow srNeed">'+detail(C.describe(r.element_id))+'<div class="srInfo">'+info+quote+'</div>'+
       (r.missing?action('options'+i,'替件与配色',()=>alternatives(doc,r,again),'chevron-right'):'<b class="srOK">'+icon('check')+'</b>')+'</div>'
   }).join('')
   const pager=pages>1?'<div class="srRow">'+action('prev','上一页',()=>refresh(start-1),'chevron-left','srMini',start===0?'disabled':'')+
    small((start+1)+' / '+pages+' 页')+action('next','下一页',()=>refresh(start+1),'chevron-right','srMini',start+1===pages?'disabled':'')+'</div>':''
   const headline=q.missing?'<div class="srRow"><b>缺 '+q.missingKinds+' 种 · '+q.missing+' 件</b>'+action('filter',onlyMissing?'看全部用件':'只看缺件',()=>refresh(0,!onlyMissing))+'</div>':
    heading('<b>家庭清单能配齐这份图纸。</b> 试试看 3D 跟拼吧。')
   const body=warning()+summary(doc,q)+tools+headline+entries+pager+small('参考金额按全部缺件计算，不含包装和运费。供应数量不足时，仍需另外找货。')
   mount(variant?'新版本用件':'核对家庭零件',body,action('back','返回',back,'chevron-left','')+
     (variant?action('save','收藏新版',()=>saveCopy(doc,again),'shelf',q.missing&&!demo?'':'primary'):'')+
     (!q.missing?(variant?'':action('build','开始拼搭',()=>guide(doc,again),'boxes','primary')):demo?'':action('prepare','去补缺',()=>basketConfirm(doc,again),'shopping-bag','primary')))
 }
 function saveCopy(doc,back){
   const work={...doc,source:demo?'演示箱改作':'家庭零件改作'}
   C.validate(work)
   if(shelf.saveWork(work))shelf.showcase(shelf.get(B.revision(doc.parts)),back)
 }
 function alternatives(doc,r,back){
   const {action,mount}=surface(),own=stock(),price=prices()
   const q=C.scan(doc,own,price)
   const choices=C.replacements(doc,r.element_id,own,price)
   const others=B.ids(r.id,r.color).slice(1)
   const original=warning()+'<div class="srRow">'+detail(C.describe(r.element_id))+'<b>缺 '+r.missing+' 件</b></div>'+
     small('原配色历史收录 '+r.sets+' 套 · 仅用于比较常见程度，不代表现在有货。')
   const reason=others.length?'<p>同款同色的其他候选元素号有 '+others.map(k=>esc(k)+(own[k]?'（家中 '+own[k]+' 件）':'')).join('、')+'。模具细节可能不同，需单独核实，未计入抵扣。</p>':''
   const boxes=choices.map((offer,i)=>{
     const split=offer.kind==='split',a=offer.scan
     const title=split?'同色拆分 '+offer.count+' 件':'整组改为'+B.colors[offer.color]+' · '+offer.count+' 件'
     const list=offer.used.map(([id,n])=>{
       const v=C.describe(id)
       return '<div class="srRow">'+detail(v)+'<div class="srRight"><b>使用 '+n+' 件</b>'+small('历史 '+v.sets+' 套')+'</div></div>'
     }).join('')
     const doc2={...offer.doc,name:names(doc.name,split?'同色替件':B.colors[offer.color]+'版'),revision:a.rev}
     const why=a.missing<q.missing?'少买 '+(q.missing-a.missing)+' 件':a.short<q.short?'参考表少缺 '+(q.short-a.short)+' 件':
       a.material!=null&&q.material!=null&&a.material<q.material?'参考价少 '+money(q.material-a.material):
       C.describe(offer.used[0][0]).sets>r.sets?'历史收录更多':'本款缺件参考价较低'
     return '<section class="srOption"><div class="srRow"><b>'+title+small(why)+'</b>'+action('view'+i,'对比图纸',()=>compare(doc,q,doc2,a,split,()=>alternatives(doc,r,back)),'chevron-right')+
       '</div>'+list+'<div class="srNote"><b>'+status(a)+'</b>'+small('缺件参考 '+priceText(a)+' · '+supplier(a))+'</div></section>'
   }).join('')
   const body=original+(boxes||heading('暂时没有合适的拆分或配色。拼合处需要连续支撑，家庭清单还要有足够余件。'))+reason+
      small('同色拆分只使用本机余件。换色会一次改动此款原色的全部零件。先预览，再决定是否收藏新版本。')
   mount('替件与配色',body,action('back','回到用件',back,'chevron-left','primary'))
 }
 function layerDiagram(d,side,label){
   const width=d.right-d.x,height=d.back-d.z
   const view=[d.x-.08,d.z-.08,width+.16,height+.16].join(' ')
   const blocks=d[side].map(p=>{
     const [w,h]=B.footprint(p),c=LIB.e.colors[p.color].hex
     let studs=''
     if(B.types[p.id].family!=='Tile')B.cells(p,(x,z)=>{
       studs+='<circle cx="'+(x+.5)+'" cy="'+(z+.5)+'" r=".29" fill="#fff" fill-opacity=".18" stroke="#172439" stroke-opacity=".4" stroke-width=".04"/>'
     })
     return '<g><title>'+esc(C.describe(B.ids(p.id,p.color)[0]).name)+' · X '+p.x+' Z '+p.z+'</title><rect x="'+(p.x+.055)+'" y="'+(p.z+.055)+'" width="'+(w-.11)+'" height="'+(h-.11)+'" rx=".1" fill="'+c+'" stroke="#2a4857" stroke-width=".085"/>'+studs+'</g>'
   }).join('')
   const title=label+' · '+d[side].length+' 件'
   return '<div><b>'+title+'</b><svg role="img" aria-label="'+title+'" viewBox="'+view+'">'+blocks+'</svg></div>'
 }
 function compare(doc,q,copy,a,split,back){
   const {action,mount}=surface()
   C.verify(doc.parts,copy.parts,split)
   const levels=C.layers(doc.parts,copy.parts)
   let index=0
   function draw(step=0){
     index=Math.min(levels.length-1,Math.max(0,index+step))
     const d=levels[index]
     $('#srLevel').textContent='第 '+(d.y+1)+' 板层 · X '+d.x+'–'+(d.right-1)+' / Z '+d.z+'–'+(d.back-1)
     const box=$('#srPlans')
     box.classList.toggle('wide',(d.right-d.x)/(d.back-d.z)>3)
     box.innerHTML=layerDiagram(d,'before','原件')+layerDiagram(d,'after','新件')
     if(levels.length>1){
       $('#srDown').disabled=!index;$('#srUp').disabled=index===levels.length-1
       $('#srSlice').textContent=(index+1)+' / '+levels.length+' 处'
     }
   }
   const controls=levels.length>1?'<div class="srRow">'+action('down','下层',()=>draw(-1),'chevron-left','srMini','id="srDown"')+
      '<small id="srSlice"></small>'+action('up','上层',()=>draw(1),'chevron-right','srMini','id="srUp"')+'</div>':''
   function card(label,work,v){
     return '<div class="srSide"><b>'+label+'</b>'+thumb(work)+'<b>'+esc(work.name)+'</b>'+small(work.revision)+
       small(v.total+' 件 · '+B.steps(work.parts).length+' 步')+'<b>'+status(v)+'</b>'+small('缺件参考 '+priceText(v))+'</div>'
   }
   const body=warning()+'<div class="srGrid srCompare">'+card('原图纸',doc,q)+card('待收藏',copy,a)+'</div>'+
     '<section class="srLayers"><div class="srRow"><b>改动俯视图</b><small id="srLevel"></small></div><div id="srPlans"></div>'+controls+
     small('只画改动件。X 向右，Z 向下，整块底板的左上角为 (0, 0)。')+'</section>'+
     heading(split?'占格、颜色、层高与连接面保持一致。小件拆分会增加接缝，稳定性需实际试拼。':'同形状、同位置整组换色，不动原有连接。请核对是否喜欢这组颜色。')+
     '<p>可以继续查缺或直接收藏副本。原版、街区和本机清单保持不变。</p>'
   const again=()=>compare(doc,q,copy,a,split,back)
   mount('对比图纸',body,action('back','返回',back,'chevron-left','')+
      action('review','继续查缺',()=>inspect(copy,again,true,0,true,true),'scan','')+action('save','收藏新版',()=>saveCopy(copy,again),'shelf','primary'))
   draw()
 }
 function open(){demo=false;filter='all';page=0;dashboard()}
 function scanDesk(){
   if(!window.streetScan)return notice('请刷新页面后再打开拍照盘点台。')
   window.streetScan({show,notice,icon,esc,brick,cleanup,back:open,home,
     saveCSV:o=>downloadCSV(C.csv(o),'照片盘点-核准件'),
     commit(before,input){
       const now=home()
       if(JSON.stringify(before)!==JSON.stringify(now))throw Error('家庭零件箱已在另一页更新，未合并。可先保存本批 CSV，再核对数量。')
       if(!store(mainKey,C.merge(now,input)))throw Error('本机无法保存，请先下载本批 CSV。')
       return true
     }})
 }
 const calls={stockroom:()=>run(open),scanDesk:()=>run(scanDesk),stockAction:k=>run(callbacks[k])}
 return {calls,open,inspect,count,scan:scanDesk}
 }
})()
