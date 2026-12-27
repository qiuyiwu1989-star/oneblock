// Portable blind count. No storage, account, URL inputs or network activity.
;(function(){
'use strict'
const $=s=>document.querySelector(s)
const plan=JSON.parse($('#plan').textContent),api=Recount.create(plan)
const {bags,catalog}=api
let at=0,view='bag',filter='',query='',shelf=0,offset=0,taskPage=0,dirty=false,toast,revision=0,prompt
const app=$('#app'),modal=$('#confirm')
const e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const fmt=n=>n.toLocaleString('zh-CN')
const num=n=>Number(n)
const keyOf=k=>k==='?'?'待辨认':k
const total=rows=>rows.reduce((s,[,n])=>s+n,0)
const button=(id,text,cls='',off=false,extra='')=>'<button type="button" data-action="'+id+'" class="'+cls+'" '+(off?'disabled':'')+' '+extra+'>'+text+'</button>'
const here=(s,c)=>s===c?'active':''
const mark=status=>'<span class="pill '+(status==='相符'?'ok':status==='有差异'?'warn':'')+'">'+status+'</span>'
const brand='<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><rect width="44" height="44" rx="13" fill="#105e57"/><path d="M6 16 22 8 38 16 22 24Z" fill="#ffe099"/><path d="M7 19 20 26 20 38 7 31Z" fill="#81d3b1"/><path d="M23 26 37 19 37 31 23 38Z" fill="white"/><path d="M16 15 20 18 27 12" fill="none" stroke="#105e57" stroke-linecap="round" stroke-width="2.5"/></svg>'
function msg(s){
 $('#notice').textContent=s;$('#notice').classList.add('on')
 clearTimeout(toast);toast=setTimeout(()=>$('#notice').classList.remove('on'),2800)
}
function ask(title,text,action,run){
 prompt=run
 modal.innerHTML='<h2>'+e(title)+'</h2><p>'+e(text)+'</p><div class="row">'+button('cancel','返回')+button('confirm',action,'dark')+'</div>'
 modal.showModal()
}
function save(name,content,mime){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([content],{type:mime+';charset=utf-8'}))
 a.download='分袋复核-'+plan.batch+'-'+name
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function art(p){
 if(!p)return '<div class="unknown">?</div>'
 const {hex,w,l,plates,stud}=p
 const size=(w+l)*10,y=w*5+4,h=plates*4.6,x=w*10+2
 const point=(u,v)=>[x+10*(u-v),y+5*(u+v-w)]
 const poly=(pts,c,opacity=1)=>'<polygon points="'+pts.map(a=>a.join(',')).join(' ')+'" fill="'+c+'" fill-opacity="'+opacity+'" stroke="#172e3d" stroke-opacity=".22" stroke-width=".6"/>'
 const U=point(0,0),R=point(l,0),D=point(l,w),L=point(0,w)
 const low=p=>[p[0],p[1]+h]
 const left=[L,D,low(D),low(L)],right=[D,R,low(R),low(D)]
 let body=poly(left,hex)+poly(left,'#081f31',.14)+poly(right,hex)+poly(right,'#11172a',.29)+poly([U,R,D,L],hex)
 if(stud)for(let j=0;j<w;j++)for(let i=0;i<l;i++){
   const [a,b]=point(i+.5,j+.5)
   body+='<g transform="translate('+a+' '+b+')"><ellipse rx="4" ry="2.1" fill="#071832" opacity=".32"/><ellipse cy="-1.8" rx="4.1" ry="2.1" fill="'+hex+'" stroke="#132133" stroke-width=".5" stroke-opacity=".3"/><ellipse cy="-2.4" rx="2.9" ry="1.1" fill="white" opacity=".23"/></g>'
 }
 return '<svg aria-hidden="true" viewBox="0 -1 '+(size+4)+' '+(size/2+h+8)+'">'+body+'</svg>'
}
function part(code){
 const p=catalog.get(code)
 return '<div class="sku"><div class="image">'+art(p)+'</div><div><b>'+keyOf(code)+'</b><small>'+(p?e(p.title):code==='?'?'隔离后核实元素号':'不在供货清单中')+'</small>'+
    (p?'<small>款 '+e(p.id)+' · 色 '+p.color+'</small>':'')+'</div></div>'
}
function header(s){
 const pct=100*s.counted/bags.length
 return '<header><div class="brand">'+brand+'<div><h1>分袋复核台</h1><small>'+(plan.practice?'教学':'模拟')+'批次　'+plan.batch+'</small></div></div>'+
   '<div class="row">'+button('focus','开始清点','mobile')+button('restore','读入记录')+button('snapshot',dirty?'保存进度 •':'保存进度','dark')+'</div></header>'+
   '<div class="status"><div class="section"><div><small>独立复核　·　离线模拟</small><h2>已盘 '+s.counted+' / '+bags.length+' 袋</h2></div>'+
   '<div><small>相符</small><strong>'+s.ok+'</strong></div><div><small>差异</small><strong class="'+(s.bad?'bad':'')+'">'+s.bad+'</strong></div>'+
   '<div><small>已交卷件数</small><strong>'+fmt(s.actual)+'</strong></div></div><div class="bar"><i style="width:'+pct+'%"></i></div>'+
   '<p>逐袋清点供货件，自备的 '+fmt(plan.self)+' 件不计。进度不会写回原单或自动保存，请在关闭前下载记录。</p></div>'+
   (plan.practice&&!s.counted?'<div class="lesson">教学练习　点「读入记录」，选择同目录的「错袋首盘.json」，核对后点「错袋与补拣」。</div>':'')+
   '<nav>'+button('bag','按袋清点',here(view,'bag'))+button('result','错袋与补拣'+(s.bad?' · '+s.bad:''),here(view,'result'))+
   button('help','操作说明',here(view,'help'))+'</nav>'
}
function paging(key,page,n,size){
 return n>size?'<div class="pager">'+button(key+':'+(page-1),'上一页','',page===0)+'<small>'+(page+1)+' / '+Math.ceil(n/size)+'</small>'+button(key+':'+(page+1),'下一页','',(page+1)*size>=n)+'</div>':''
}
function shown(i){
 const status=api.status(i)
 return !filter||filter==='count'&&api.state(i).draft!==null||filter==='bad'&&status==='有差异'
}
function queue(){
 const list=bags.map((_,i)=>i).filter(shown)
 if(offset*9>=list.length)offset=Math.max(0,Math.ceil(list.length/9)-1)
 return '<aside class="card"><div class="between"><h2>袋号</h2><select aria-label="筛选袋号" id="filter">'+
   [['','全部'],['count','待交卷'],['bad','有差异']].map(([v,t])=>'<option value="'+v+'" '+(v===filter?'selected':'')+'>'+t+'</option>').join('')+'</select></div>'+
   '<form id="jump"><input aria-label="查找袋号" id="bagId" maxlength="10" placeholder="输入完整袋号"><button>查找</button></form>'+
   '<div class="bag-list">'+list.slice(offset*9,offset*9+9).map(i=>button('open:'+i,'<b>'+bags[i].id+'</b>'+mark(api.status(i)),i===at?'selected':'')).join('')+'</div>'+
   (list.length?'':'<p>暂无匹配的袋。</p>')+paging('offset',offset,list.length,9)+
   '<small class="foot">款序 − 套号 − 图册步骤。全由自备件完成的步骤没有供货袋。</small></aside>'
}
function listing(){
 const result=plan.catalog.filter(p=>[p.code,p.title,p.id,'色'+p.color].join(' ').toLowerCase().includes(query.toLowerCase().replace('*','×')))
 return (result.length?'<div class="sku-grid">'+result.slice(shelf*9,shelf*9+9).map(p=>button('one:'+p.code,part(p.code)+'<span>+1</span>','tile')).join('')+'</div>':'<p>没有找到。额外件可在上方输入其元素号。</p>')+paging('shelf',shelf,result.length,9)
}
function draft(s){
 const rows=s.draft
 return '<div class="prompt"><b>'+(s.n?'本袋重新计数':'先按实物清点')+'</b><p>将同一元素号的积木放在一起。输入编号并按回车，也可点下方图鉴。交卷前隐藏本袋应有数。</p></div>'+
   '<form id="scan"><label>元素号<input id="element" autocomplete="off" inputmode="numeric" placeholder="输入 6 或 7 位" maxlength="8"></label>'+
   '<label>件数<input id="amount" inputmode="numeric" value="1" maxlength="5" autocomplete="off"></label><button class="dark">记入</button></form>'+
   '<div class="between"><h3>本轮实数 · '+total(rows)+' 件</h3>'+button('one:?','无法辨认 +1','pale')+'</div>'+
   '<div class="tally">'+(rows.length?rows.map(([key,v])=>'<div class="count">'+part(key)+'<div>'+button('less:'+key,'−','','', 'aria-label="减少 '+keyOf(key)+'"')+'<b>'+v+'</b>'+button('one:'+key,'+','','','aria-label="增加 '+keyOf(key)+'"')+'</div></div>').join(''):'<p>尚未记录。空袋也可交卷，需再次确认。</p>')+'</div>'+
   '<div class="accept">'+button('commit','本袋交卷，核对应有数','dark')+'</div>'+
   '<div class="between"><h3>本单图鉴</h3><small>点一款，记一件</small></div>'+
   '<input id="search" placeholder="查元素号、款式、颜色或 2×4" value="'+e(query)+'" aria-label="筛选图鉴"><div id="listing">'+listing()+'</div>'
}
function compared(s){
 return '<div class="between"><h3>第 '+s.n+' 次 · '+total(s.last)+' 件</h3>'+mark(api.status(at))+'</div>'+
   '<div class="check-grid labels"><span>元素号</span><span>应有</span><span>首盘</span><span>实数</span><span>差异</span></div>'+
   api.detail(at).map(t=>'<div class="check-grid">'+part(t.key)+'<b>'+t.need+'</b><b>'+t.first+'</b><b>'+t.got+'</b><b class="'+(t.diff?'bad':'good')+'">'+(t.diff>0?'+'+t.diff:t.diff||'✓')+'</b></div>').join('')+
   '<p>正数为多出，负数为缺少。先清点每一袋，再到「错袋与补拣」核对整个批次。调整过的袋需要重数。</p>'+
   '<div class="row">'+button('again','重新清点')+button('next',api.summary().pending?'下一待盘袋':'全单差异','dark')+'</div>'
}
function bag(){
 const s=api.state(at),b=bags[at]
 const [line,copy,step]=b.id.split('-').map(num)
 return '<div class="grid">'+queue()+'<main class="card"><div class="between"><div><small>第 '+(at+1)+' 袋　图纸 '+b.revision+'</small><h2 class="mono">'+b.id+'</h2></div>'+
   '<div class="row">'+button('open:'+(at-1),'上一袋','',at===0)+button('open:'+(at+1),'下一袋','',at===bags.length-1)+'</div></div>'+
   '<p>第 '+line+' 款，第 '+copy+' 套，图册第 '+step+' 步。</p>'+(s.draft===null?compared(s):draft(s))+'</main></div>'
}
function task(t){
 return '<div class="task">'+part(t.key)+'<b>'+t.what+' '+t.n+' 件</b><div>'+
   (t.from===null?'补拣区':button('open:'+t.from,bags[t.from].id))+' → '+
   (t.to===null?'核实区':button('open:'+t.to,bags[t.to].id))+'</div></div>'
}
function result(s){
 if(s.pending)return '<section class="card"><h2>还需清点 '+s.pending+' 袋</h2>'+
   '<p>还有袋未交卷。此时的缺件可能在另一袋里，请先逐袋清点。中途可保存进度。</p>'+button('next','继续清点','dark')+'</section>'
 const m=api.settle()
 if(taskPage*12>=m.tasks.length)taskPage=0
 return '<section class="card"><small>批次 '+plan.batch+'</small><h2>'+(s.bad?'需再查 '+s.bad+' 袋':'全部袋的登记数与清单相符')+'</h2>'+
   '<p>应有 '+fmt(plan.total)+' 件，登记 '+fmt(s.actual)+' 件。按袋与元素号逐项比较。仅用于本地复核，不改变原配货进度。</p>'+
   (s.bad?'<div class="summary">'+[['挪回',m.move],['补拣',m.take],['移出',m.remove],['辨认',m.identify]].map(([t,n])=>'<div><small>'+t+'</small><strong>'+fmt(n)+'</strong></div>').join('')+'</div>'+
   '<div class="prompt"><b>'+(m.identify?'先辨认待查件，补拣数量暂作参考':'先打印或保存调整清单，再动手')+'</b><p>只按一致的元素号匹配。核对每次挪回涉及的两袋。调整后点袋号，选「重新清点」，每个动过的袋都要重新交卷。</p></div>':'')+
   '<div class="row">'+button('csv','导出实拣单 CSV','dark')+(s.bad?button('tasks','导出调整清单 CSV'):'')+button('print','打印复核单')+'</div>'+
   (s.bad?'<h3>调整建议 · '+m.tasks.length+' 项</h3>'+m.tasks.slice(taskPage*12,taskPage*12+12).map(task).join('')+paging('taskPage',taskPage,m.tasks.length,12):'<div class="prompt">已按清单逐袋核对。实物颜色、模具和损伤情况另需人工检查。</div>')+'</section>'
}
function help(){
 return '<section class="card help"><h2>请另一位同伴独立清点</h2>'+
   '<h3>① 对批次，按袋号清点</h3><p>对照发给你的批次号与实物袋签。袋号 01-02-003 代表第 1 款、第 2 套、图册第 3 步。核对供货件，不含玩家自备件。装袋人员的进度不会显示。</p>'+
   '<h3>② 只记眼前的数量</h3><p>可扫已核实的 6 或 7 位元素号后按回车。也可点图鉴，或手输数量。图形只示意宽度、长度、叠高与颜色。元素号和色号要与料盒标签核对，无法辨认时先单独放好。</p>'+
   '<h3>③ 全部交卷，再调袋</h3><p>按袋逐项比较应有与实数。错袋可能让总数看起来正确。先保存调整建议，移回实物后将涉及的每一袋重新清点。若拿到新报价或新版本，请重新导出复核台。</p>'+
   '<h3>④ 离开前点「保存进度」</h3><p>保留这份网页和下载的 JSON。重开相同批次的网页，点「读入记录」继续。CSV 仅供阅读。复核台不联网、不改订单、不报库存、不驱动设备。提交的数字由操作者负责，无法证明实物已复核。</p>'+button('bag','返回清点','dark')+'</section>'
}
function print(){
 const m=api.settle(),s=api.summary()
 const rows=[]
 for(const [i,b] of bags.entries()){
   for(const t of api.detail(i))rows.push([b.id,keyOf(t.key),catalog.get(t.key)?.title||'另核实',t.need,t.first,t.got,t.diff>0?'+'+t.diff:t.diff])
 }
 const pages=[]
 function group(title,heads,list){
   for(let i=0;i<list.length;i+=24)pages.push({title,heads,items:list.slice(i,i+24)})
 }
 group('先核实再调整',['动作','元素号','件数','取自','放入'],m.tasks.map(t=>[t.what,keyOf(t.key),t.n,t.from===null?'补拣区':bags[t.from].id,t.to===null?'核实区':bags[t.to].id]))
 if(rows.length<=3000)group('实拣单',['袋号','元素号','示意名称','应有','首盘','实数','偏差'],rows)
 else if(!pages.length)group('复核汇总',['总袋数','应有','实数','相符袋','差异袋'],[[bags.length,plan.total,s.actual,s.ok,s.bad]])
 if(pages.length>140)throw Error('差异超过 140 页，请改用 CSV 逐项核对。')
 $('#paper').innerHTML=pages.map((p,i)=>{
   const row=a=>'<tr>'+a.map(v=>'<td>'+e(v)+'</td>').join('')+'</tr>'
   return '<section><small>分袋复核台　·　离线模拟　　　'+plan.batch+'　　　 '+(i+1)+' / '+pages.length+'</small><h2>'+p.title+'</h2>'+
     '<p>应有 '+plan.total+' 件　登记 '+s.actual+' 件　差异 '+s.bad+' 袋　挪回 '+m.move+' 件　补拣 '+m.take+' 件　移出 '+m.remove+' 件　待辨认 '+m.identify+' 件</p>'+
     '<table><thead>'+row(p.heads)+'</thead><tbody>'+p.items.map(row).join('')+'</tbody></table>'+
     '<footer>'+(rows.length>3000?'行数较多，明细见实拣单 CSV。':'')+(m.identify?'先辨认待查件，补拣量暂作参考。':'')+'调整后请重数涉及的袋。　　复核人 ______________　　 日期 ______________</footer></section>'
 }).join('')
 window.print()
}
function show(scroll=false){
 const s=api.summary()
 app.innerHTML=header(s)+(view==='bag'?bag():view==='result'?result(s):help())+
   '<footer>独立模拟　·　图例仅供比对，请按实物包装核对色号和模具。'+(dirty?'　当前更改尚未导出。':'')+'</footer>'
 if(scroll)window.scrollTo(0,0)
}
function changed(){dirty=true;revision++;$('#paper').replaceChildren()}
function go(i){
 if(!bags[i])throw Error('没有该供货袋。')
 at=i;filter='';offset=Math.floor(i/9);shelf=0;query='';view='bag';show()
 if(innerWidth<760)$('main').scrollIntoView()
 else window.scrollTo(0,0)
}
function entered(code,n,focus){
 api.change(at,code,n);changed()
 const old=$('#listing')?.getBoundingClientRect().top
 show()
 if(focus)$('#element').focus()
 else if(Number.isFinite(old)&&old<innerHeight-80&&old>0)window.scrollBy(0,$('#listing').getBoundingClientRect().top-old)
 msg(keyOf(code)+'　'+(n>0?'+':'')+n+' 件')
}
function handle(id){
 const [key,val]=id.split(':')
 if(key==='confirm'){const fn=prompt;prompt=null;modal.close();fn?.();return}
 if(key==='cancel'){prompt=null;modal.close();return}
 if(key==='snapshot'){
   save('进度.json',api.snapshot(),'application/json');dirty=false;show()
   return msg('已请求保存进度，请确认下载成功后再关闭。')
 }
 if(key==='restore')return $('#file').click()
 if(key==='focus'){
   view='bag';show()
   $('main').scrollIntoView()
   return
 }
 if(key==='csv'||key==='tasks'){
   save(key==='csv'?'实拣单.csv':'调整清单.csv',api.csv(key==='tasks'),'text/csv');return
 }
 if(key==='print')return print()
 if(key==='one'||key==='less')return entered(val,key==='one'?1:-1,false)
 if(key==='commit'){
   const n=total(api.state(at).draft),i=at
   return ask('确认 '+bags[i].id+' 袋',n?'你已登记 '+n+' 件，请确认实物已全部清点。提交后将显示应有数。':'当前登记为零。请确认这只供货袋确实为空或未收到。',n?'交卷核对':'确认为空袋',()=>{
     api.commit(i);changed();show();msg(api.status(i))
   })
 }
 if(key==='again'){
   const i=at
   return ask('重数 '+bags[i].id+' 袋','保留首盘与上次实数。本轮从零登记，交卷后才可重新生成调整建议。','开始重数',()=>{
     api.reopen(i);changed();go(i)
   })
 }
 if(key==='open')return go(num(val))
 if(key==='next'){
   for(let j=1;j<=bags.length;j++){
     const i=(at+j)%bags.length
     if(api.state(i).draft!==null)return go(i)
   }
   view='result';taskPage=0;show(true);return
 }
 if(key==='offset')offset=num(val)
 if(key==='shelf')shelf=num(val)
 if(key==='taskPage')taskPage=num(val)
 if(['bag','result','help'].includes(key)){view=key;taskPage=0}
 show(['bag','result','help','taskPage'].includes(key))
}
function safe(fn){try{fn()}catch(err){msg(err.message)}}
document.addEventListener('click',event=>{
 const node=event.target.closest('[data-action]')
 if(node&&!node.disabled)safe(()=>handle(node.dataset.action))
})
app.addEventListener('submit',event=>{
 event.preventDefault()
 safe(()=>{
   if(event.target.id==='jump'){
     const v=$('#bagId').value.trim(),i=bags.findIndex(b=>b.id===v)
     if(i<0)throw Error('请核对袋号，格式如 01-01-002。')
     go(i)
   }else if(event.target.id==='scan'){
     const code=$('#element').value.trim(),value=$('#amount').value.trim()
     if(!/^[1-9]\d{0,3}$/.test(value))throw Error('每次输入 1 至 9999 件。')
     entered(code,Number(value),true)
   }
 })
})
app.addEventListener('input',event=>{
 if(event.target.id==='search'){
   query=event.target.value.trim();shelf=0
   $('#listing').innerHTML=listing()
 }
})
app.addEventListener('change',event=>{
 if(event.target.id==='filter'){filter=event.target.value;offset=0;show()}
})
$('#file').addEventListener('change',async event=>{
 const file=event.target.files[0],before=revision
 event.target.value=''
 if(!file)return
 try{
   if(file.size>32*1024*1024)throw Error('文件大于 32 MB，无法读入。')
   const text=await file.text()
   const tmp=Recount.create(plan)
   tmp.restore(text)
   const s=tmp.summary()
   if(before!==revision||modal.open)throw Error('已有新操作，请重新选择文件。')
   ask('覆盖本页登记？','同批次记录已交 '+s.counted+' 袋，差异 '+s.bad+' 袋。读入会替换本页记录，未保存的更改将丢失。','读入这份记录',()=>{
     api.restore(text)
     revision++;dirty=false;$('#paper').replaceChildren()
     go(Math.max(0,bags.findIndex((_,i)=>api.state(i).draft!==null)))
     msg('已读入同批次记录。')
   })
 }catch(err){msg(err.message)}
})
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=''}})
show()
})()
