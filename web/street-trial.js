// Standalone, no fetch or server. One archive owns one frozen drawing.
;(function(){
'use strict'
const T=StreetTrialCore,C=T.create(B,LIB,StreetClinicCore)
const $=id=>document.getElementById(id)
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch])
const pad=n=>String(n).padStart(2,'0')
const dateNow=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
const title=p=>C.describe(p)
const color=p=>LIB.e.colors[p.color].hex
const btn=(a,s,cls='',attr='')=>'<button type="button" data-do="'+a+'" class="'+cls+'" '+attr+'>'+s+'</button>'
const opt=(v,s,selected)=>'<option value="'+esc(v)+'"'+(selected?' selected':'')+'>'+esc(s)+'</option>'
const input=(k,v='',attr='')=>'<input type="text" name="'+k+'" value="'+esc(v)+'" '+attr+'>'
const area=(k,v,tip='')=>'<textarea name="'+k+'" maxlength="400" rows="2" placeholder="'+esc(tip)+'">'+esc(v)+'</textarea>'
const field=(s,control,cls='')=>'<label class="field '+cls+'"><span>'+s+'</span>'+control+'</label>'
const tag=(s,cls='')=>'<span class="tag '+cls+'">'+esc(s)+'</span>'
const note=(s,cls='')=>'<p class="hint '+cls+'">'+s+'</p>'
const when=v=>'<div class="dated">'+field('实际日期','<input type="date" name="date" value="'+esc(v)+'" required>')+btn('today','今天','thin')+'</div>'
const nameOf=k=>['收料核对','尺寸实测','按步试拼','汇总与改版'][k]
const prefix='brick-trial:v1:'
let book=C.pine(),info=C.analyze(book),stats=C.status(book),localId='',lastRaw='',localOK=true
let tab=0,sku=0,step=1,editing=-1,filter='',search='',dirty=false,unsaved=false,importAs=null,alertTime
function tell(message,kind=''){
 clearTimeout(alertTime)
 $('message').hidden=!message;$('message').className=kind;$('message').textContent=message
 if(message&&kind!=='danger')alertTime=setTimeout(()=>{$('message').hidden=true},4400)
}
function dirtyCheck(){
 if(!dirty)return true
 tell('这张表还有未登记的内容。先点表尾的登记按钮，或点「撤回填写」放弃此处变更。','danger')
 $('entry')?.classList.add('waiting')
 return false
}
function canSwitch(){
 if(!dirtyCheck())return false
 return !unsaved||confirm('本轮尚未保存在此浏览器中。如需保留，请先确认已下载完整档。仍要离开吗？')
}
function entries(){
 const result=[]
 try{
   for(let i=0;i<localStorage.length;i++){
     const id=localStorage.key(i)
     if(!id?.startsWith(prefix))continue
     try{
       const o=JSON.parse(localStorage.getItem(id))
       if(o.format===T.FORMAT&&typeof o.doc?.name==='string')result.push({id,name:o.doc.name,rev:o.doc.revision,label:o.label})
     }catch{}
   }
 }catch{localOK=false}
 return result.sort((a,b)=>a.id<b.id?1:-1)
}
function archives(){
 const rows=entries()
 $('archive').innerHTML=(localId?'':opt('','当前 · 新记录',true))+opt('pine','＋ 松林小屋 · 空白练习',false)+rows.map(o=>{
   const at=new Date(Number(o.id.slice(prefix.length).split('-')[0]))
   const stamp=Number.isFinite(at.getTime())?at.toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):''
   return opt(o.id,o.name+' · '+(o.label||o.rev)+' · '+stamp,o.id===localId)
 }).join('')
 $('saved').className=!localOK||unsaved?'warning':''
 $('saved').textContent=!localOK?'本机存储不可用，请下载完整档。':unsaved?'只在此页，建议下载或存到本机。':
   localId?'此轮已存到本机，请另下载备份。':'尚未存入本机 · '+rows.length+' 份本机档案'
}
function save(){
 const raw=C.encode(book),id=localId||prefix+Date.now()+'-'+Math.random().toString(36).slice(2,9)
 try{
   if(localId&&localStorage.getItem(id)!==lastRaw){
     unsaved=true;archives()
     tell('这份档案已在别处更改。本页未覆盖原档，请下载完整档另存。','danger');return false
   }
   localStorage.setItem(id,raw)
   localId=id;lastRaw=raw;localOK=true;unsaved=false;archives()
   return true
 }catch{
   localOK=false;unsaved=true;archives()
   tell('本机空间不足或浏览器不允许保存，内容仍在此页。请立即下载完整档。','danger');return false
 }
}
function load(next,id='',raw='',fresh=false){
 const nextInfo=C.analyze(next)
 book=next;info=nextInfo;stats=C.status(book);localId=id;lastRaw=raw
 dirty=false;unsaved=fresh;tab=0;step=1;sku=0;editing=-1;filter=search=''
 render();archives();drawModel()
 window.scrollTo(0,0)
}
function download(content,file,type){
 const url=URL.createObjectURL(new Blob([content],{type})),link=document.createElement('a')
 link.href=url;link.download=file;document.body.appendChild(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),15000)
}
function askFile(revise=false){
 if(!canSwitch())return
 importAs=null
 if(revise){
   const note=$('revisionNote').value.trim()
   if(!note)return tell('请写明这次改版要解决的问题。','danger')
   importAs={note,step:Number($('revisionStep').value)}
 }
 $('read').value='';$('read').click()
}
$('read').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 const previous=book,revision=importAs
 try{
   if(file.size>T.MAX)throw Error('请使用 8 MB 以内的 JSON 文件。')
   const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''))
   const next=revision?C.revise(previous,data,revision.step,revision.note):C.validate(data)
   if(previous!==book||dirty)return tell('页面内容有变，未导入。请先登记再试。','danger')
   load(next,'','',true)
   tell(revision?'已关联旧版步号。新版从空白记录开始。':data.format===T.FORMAT?'已读取记录档副本，现场信息仍需自行核对。':'已读取图纸。所有实物栏都从空白开始。')
 }catch(e){tell(e instanceof SyntaxError?'文件无法解析为 JSON，未更改现有记录。':e.message,'danger')}
}
$('archive').onchange=e=>{
 const key=e.target.value
 try{
   if(!canSwitch()||!key){archives();return}
   if(key==='pine'){load(C.pine());tell('已打开松林小屋空白记录。');return}
   const raw=localStorage.getItem(key)
   load(C.validate(JSON.parse(raw)),key,raw)
   tell('已打开本机记录。')
 }catch{archives();tell('无法读取此档。请尝试从下载的 JSON 副本恢复。','danger')}
}
// Axonometric cell stacks use the drawing's own colours and stud positions.
function tone(hex,f){
 const x=parseInt(hex.slice(1),16)
 return 'rgb('+[16,8,0].map(b=>{
   const v=x>>b&255
   return Math.round(f<0?v*(1+f):v+(255-v)*f)
 }).join(',')+')'
}
function drawModel(){
 const cv=$('model'),ctx=cv.getContext('2d'),cells=Array.from({length:256},()=>[])
 ctx.clearRect(0,0,cv.width,cv.height)
 const parts=book.doc.parts,high=B.check(parts).max
 for(const p of parts)B.cells(p,(x,z)=>cells[z*16+x].push(p))
 const scale=Math.min(18,310/(16+high*.41))
 ctx.save();ctx.translate(cv.width*.5,cv.height*.5+scale*(high*.41-16)*.5)
 ctx.scale(scale,scale)
 const p=(x,z,h)=>[(x-z)*.86,(x+z)*.5-h*.41]
 function face(col,points,edge=col){
   ctx.beginPath();for(const t of points)ctx.lineTo(...t)
   ctx.closePath();ctx.fillStyle=col;ctx.fill()
   ctx.strokeStyle=edge;ctx.lineWidth=.031;ctx.lineJoin='round';ctx.stroke()
 }
 for(let depth=0;depth<=30;depth++)for(let x=Math.max(0,depth-15);x<=Math.min(15,depth);x++){
   const z=depth-x,stack=cells[z*16+x].sort((a,b)=>a.y-b.y)
   for(const [i,item] of stack.entries()){
     const bottom=item.y,t=B.types[item.id],h=bottom+t.plates,c=color(item)
     const a=p(x,z,h),b=p(x+1,z,h),d=p(x,z+1,h),e=p(x+1,z+1,h)
     const f=p(x,z+1,bottom),g=p(x+1,z+1,bottom),j=p(x+1,z,bottom)
     face(tone(c,-.13),[d,e,g,f]);face(tone(c,-.34),[e,b,j,g]);face(tone(c,.13),[a,b,e,d])
     if(t.family!=='Tile'&&i===stack.length-1){
       const [u,v]=p(x+.5,z+.5,h)
       for(const k of [0,1]){
         ctx.fillStyle=tone(c,k?.24:-.18)
         ctx.beginPath();ctx.ellipse(u,v-k*.16,.344,.202,0,0,Math.PI*2);ctx.fill()
       }
     }
   }
 }
 ctx.restore()
}
function brick(p){
 const t=B.types[p.id],w=t.l,d=t.w,h=t.plates*.43,c=color(p)
 const pos=(x,z,y)=>[x-.61*z,x*.23+.53*z-y],n=x=>Number(x.toFixed(3))
 const face=(points,f)=>'<polygon points="'+points.map(a=>a.map(n).join(',')).join(' ')+'" fill="'+tone(c,f)+'"/>'
 const a=pos(0,0,h),b=pos(w,0,h),e=pos(w,d,h),g=pos(0,d,h)
 let html=face([b,e,pos(w,d,0),pos(w,0,0)],-.34)+face([g,e,pos(w,d,0),pos(0,d,0)],-.19)+face([a,b,e,g],.13)
 if(t.family!=='Tile')for(let x=.5;x<w;x++)for(let z=.5;z<d;z++){
   const [i,j]=pos(x,z,h)
   html+='<ellipse cx="'+n(i)+'" cy="'+n(j)+'" rx=".315" ry=".17" fill="'+tone(c,-.33)+'"/><ellipse cx="'+n(i)+'" cy="'+n(j-.125)+'" rx=".315" ry=".17" fill="'+tone(c,.33)+'"/>'
 }
 return '<svg aria-hidden="true" viewBox="'+[-.61*d-.13,-h-.36,w+.61*d+.26,w*.23+d*.53+h+.53].join(' ')+'">'+html+'</svg>'
}
function grid(n,index=null){
 const stepRow=info.lines[n-1],paint=[]
 for(const r of info.rows){
   if(r.step>n)continue
   for(let z=r.z;z<r.z+r.d;z++)for(let x=r.x;x<r.x+r.w;x++){
     const j=16*z+x
     if(!paint[j]||paint[j].y<r.y)paint[j]=r
   }
 }
 let svg='<svg viewBox="0 0 184 184" class="grid" role="img" aria-label="第 '+n+' 步俯视，A1 在左上，正面在下">'
 for(let i=0;i<16;i++){
   const a=20+10*i
   svg+='<text y="10" x="'+a+'">'+String.fromCharCode(65+i)+'</text><text x="7" y="'+(a+2.4)+'">'+(i+1)+'</text>'
 }
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){
   const r=paint[z*16+x],y=15+10*z,a=15+10*x
   svg+='<rect x="'+a+'" y="'+y+'" width="10" height="10" fill="'+(r?tone(color(r),.74):'#f2f5f1')+'" stroke="#fff" stroke-width=".6"/>'
   if(r&&r.kind!=='Tile')svg+='<circle cx="'+(a+5)+'" cy="'+(y+5)+'" r="2.25" fill="#fff" opacity=".6"/>'
 }
 for(const k of stepRow.ids){
   const r=info.rows[k],x=15+10*r.x,y=15+10*r.z,u=r.w*10,v=r.d*10
   svg+='<rect x="'+(x+.5)+'" y="'+(y+.5)+'" width="'+(u-1)+'" height="'+(v-1)+'" rx=".8" fill="'+color(r)+'" opacity="'+(index===null||k===index?1:.38)+'" stroke="'+(k===index?'#d95011':'#2b3932')+'" stroke-width="'+(k===index?1.9:.63)+'"/>'
   const j=stepRow.ids.indexOf(k)+1
   svg+='<rect rx="2" fill="#123d36" x="'+(x+u*.5-4.3)+'" y="'+(y+v*.5-4)+'" width="8.6" height="8"/><text class="code" x="'+(x+u*.5)+'" y="'+(y+v*.5+1.9)+'">'+j+'</text>'
 }
 return svg+'<path d="M90 180h10l-5-3Z" fill="#186857"/></svg>'
}
function intro(){
 const d=book.doc,tally=book.receipts.length+book.checks.length+book.samples.length
 $('intro').innerHTML='<div class="marks">'+tag('图纸 '+d.revision)+tag(tally?'本轮已填写':'空白记录',tally?'valid':'')+'</div>'+
   '<h2>'+esc(d.name)+'</h2><div class="numbers">'+d.parts.length+' 件 <i></i> '+d.bom.length+' 种款色 <i></i> '+d.steps.length+' 个步骤</div>'+
   '<p>'+(book.parent?'改自 '+esc(book.parent.revision)+' · 原第 '+book.parent.step+' 步':tally?'已核对 '+stats.known+' 件，'+stats.remaining+' 件待核对或补齐。':'尚无实物记录。先核对需要采购或自备的零件。')+'</p>'
 const tracks=[stats.full+' / '+d.bom.length+' 种',book.samples.length+' 份样品',stats.tests.size+' / '+d.steps.length+' 步',stats.unresolved.length+' 步待处理']
 $('tabs').innerHTML=tracks.map((s,i)=>btn('tab:'+i,'<i>'+pad(i+1)+'</i><span>'+nameOf(i)+'</span><small>'+s+'</small>','','aria-pressed="'+(tab===i)+'"')).join('')
}
function rail(){
 const opts=tab===2?[['','全部步骤'],['risk','有数字提示'],['untested','还没记录'],['issue','待处理']]:[
   ['','全部款色'],['unknown','未清点'],['short','已知缺件'],['check','待核实物'],['ok','已核对'],['sample','已有实测']]
 return '<aside class="rail"><div class="filters"><input type="search" id="query" aria-label="搜索" value="'+esc(search)+'" placeholder="'+
   (tab===2?'搜索步号、件序、款色':'搜款色、件号或元素号')+'"><select id="filter" aria-label="筛选">'+opts.map(o=>opt(o[0],o[1],o[0]===filter)).join('')+
   '</select></div><div id="list"></div><div id="listCount"></div></aside>'
}
function issues(k){
 const a=stats.tests.get(k)?.a
 return !!a&&['issue','change'].includes(a.result)
}
function updateList(scroll=true){
 const q=search.toLowerCase().trim(),parts=tab!==2
 let html='',n=0
 if(parts){
   const measured=new Set(book.samples.map(s=>s.expected))
   for(const [i,r] of stats.items.entries()){
     const {p}=r
     if(q&&![p.id,p.element_id,p.design_id,title(p)].join(' ').toLowerCase().includes(q))continue
     const ok=!filter||({sample:measured.has(p.element_id),unknown:!r.r,short:r.need>0,check:r.r&&!r.match&&r.need===null,ok:r.state==='已核对'})[filter]
     if(!ok)continue
     n++
     const done=tab===1?measured.has(p.element_id):r.state==='已核对'
     const state=tab===1?(done?'已记录':'未测'):r.state
     html+=btn('sku:'+i,'<span class="thumb">'+brick(p)+'</span><span class="rowTxt"><b>'+esc(title(p))+'</b><small>'+p.element_id+' · 需 '+p.qty+' 件</small></span>'+
       tag(state,done?'valid':r.r&&tab===0?'attention':''),'pick',i===sku?'aria-current="true"':'')
   }
 }else{
   for(const l of info.lines){
     if(q&&!['第 '+l.step+' 步',...l.ids.map(i=>'#'+(i+1)+' '+info.rows[i].id+' '+info.rows[i].element+' '+title(info.rows[i]))].join(' ').toLowerCase().includes(q))continue
     const record=stats.tests.get(l.step)?.a,bad=issues(l.step)
     if(filter==='risk'&&!l.findings.length||filter==='untested'&&record||filter==='issue'&&!bad)continue
     n++
     html+=btn('step:'+l.step,'<span class="ordinal">'+pad(l.step)+'</span><span class="rowTxt"><b>第 '+l.step+' 步 · '+l.ids.length+' 件</b><small>'+
       (l.findings.length?l.findings.length+' 条数字提示':'按原图纸试拼')+'</small></span>'+tag(record?T.labels[record.result]:'未记录',bad?'attention':record?'valid':''),
       'pick',l.step===step?'aria-current="true"':'')
   }
 }
 $('list').innerHTML=html||'<p class="none">没有匹配项。试试别的条件。</p>'
 $('listCount').textContent=n+' / '+(parts?stats.items.length+' 种款色':' '+info.lines.length+' 步')+'　·　'+(parts?'按图纸用量排序':'按图纸步号排序')
 if(scroll){
   const current=$('list').querySelector('[aria-current=true]')
   if(current)$('list').scrollTop=Math.max(0,current.offsetTop-$('list').clientHeight*.33)
 }
}
function itemHeader(){
 const {p,r}=stats.items[sku],where=new Set(info.rows.filter(a=>a.id===p.id&&a.color===p.color).map(a=>a.step))
 return '<div class="detailTitle"><div class="partArt">'+brick(p)+'</div><div class="partTitle"><div class="marks">'+
   tag('需 '+p.qty+' 件','dark')+tag(LIB.evidence[p.element_id]?'公开资料有抽核':'社区候选号')+'</div><h3>'+esc(title(p))+'</h3><p>候选元素号 <b>'+p.element_id+'</b> · LDraw '+p.id+' · 设计号 '+esc(p.design_id||'待查')+'</p></div></div>'+
   '<div class="stepsFor"><span>图纸用在</span>'+Array.from(where).sort((a,b)=>a-b).map(n=>btn('fromItem:'+n,'第 '+n+' 步','link')).join('')+'</div>'
}
function entryBody(content,submit,next='',remove=false){
 return '<form id="entry" autocomplete="off">'+content+'<div class="submit">'+
   (remove?btn('remove','移除此条','link dangerText'):'')+btn('discard','撤回填写','link')+
   '<button class="primary" type="submit">'+submit+'</button>'+(next?'<button type="submit" name="next">'+next+'</button>':'')+'</div></form>'
}
function actualCode(v){return field('实物元素号',input('actual',v,'maxlength="14" inputmode="numeric" placeholder="按实物凭证填写，不明留空"'))}
function receipts(){
 const current=stats.items[sku],a=current.r,p=current.p
 const d=stats.items.length
 const flags=[['color','已比对真实颜色'],['mold','已核对模具与底部结构']]
 return itemHeader()+'<div class="headline"><h4>核对手上的零件</h4>'+tag(current.state,current.match&&!current.need?'valid':'')+'</div>'+
   entryBody('<div class="cols">'+field('本轮实收件数',input('qty',a?.qty,'inputmode="numeric" required maxlength="6" placeholder="没收到时填 0"'))+
    actualCode(a?.actual)+field('来源与批次',input('lot',a?.lot,'maxlength="72" placeholder="按包装或供货记录填写"'),'wide')+'</div>'+
    '<div class="ticks">'+flags.map(([k,v])=>'<label><input name="'+k+'" type="checkbox" '+(a?.[k]?'checked':'')+'>'+v+'</label>').join('')+'</div>'+
    field('收料说明',area('note',a?.note,'写下缺件、色差、模具差异或待确认来源。'))+
    note('每行登记一种款色的本轮总数。编号相符、核对两项并记录批次后才计入已核数量。不确定的实物请先分开放。'),
    a?'更新收料':'登记收料',sku+1<d?'登记并下一种':'',!!a)+
   '<div class="lower">'+btn('measure','给这一款记实测 →','link')+btn('requirements','导出待核对表 CSV','link')+'</div>'
}
function measurementList(){
 const code=stats.items[sku].p.element_id,rows=[]
 book.samples.forEach((s,i)=>{
   if(s.expected!==code)return
   const display=T.fields.filter(([k])=>s.values[k].length).map(([k,t,u])=>t+' '+s.values[k].join('、')+' '+u).join(' · ')
   rows.push('<div class="line"><div><b>'+esc(s.sample)+'</b>　'+esc(s.date)+'<p>'+esc(s.lot)+' · '+esc(s.instrument)+' · 实物 '+esc(s.actual||'编号待查')+'</p><p>'+esc(display)+'</p></div>'+
     btn('edit:'+i,'查看 / 订正','thin')+'</div>')
 })
 return rows.length?'<h4>本款样品 · '+rows.length+' 份</h4>'+rows.join(''):''
}
function measure(){
 const {p,r}=stats.items[sku],ref=C.ref(p),a=book.samples[editing]
 return itemHeader()+
   '<div class="headline"><h4>'+(a?'订正样品':'登记一份样品')+'</h4>'+btn('receipt','返回收料','link')+'</div>'+
   entryBody('<div class="cols">'+field('样品编号',input('sample',a?.sample,'required maxlength="42" placeholder="本轮唯一，按标签填写"'))+when(a?.date)+
     field('来源与批次',input('lot',a?.lot,'required maxlength="72" placeholder="按实际标签填写"'))+actualCode(a?.actual)+
     field('测量仪器',input('instrument',a?.instrument,'required maxlength="72" placeholder="名称、型号或设备编号"'))+
     (r?.lot||r?.actual?'<div class="carry">'+btn('copy','带入收料批次与编号','thin')+'</div>':'')+'</div>'+
     '<div class="measure"><header><span>测量项</span><span>参考值</span><span>原始读数</span><span>均值 / 差值</span></header>'+
     T.fields.map(([k,title,u])=>{
       const skip=k==='stud'&&ref.stud===null
       return '<div><span>'+title+'<small> '+u+'</small></span><span>'+(ref[k]??'—')+'</span>'+
         input(k,a?.values[k].join('，'),'aria-label="'+title+'原始读数" maxlength="109" placeholder="'+(skip?'光面板不适用':'未测留空')+'" '+(skip?'disabled':''))+
         '<output id="mean-'+k+'">—</output></div>'
     }).join('')+'</div>'+
     note('尺寸单位 mm，重量单位 g。同项可用空格或逗号分隔最多 10 次读数。差值 = 读数均值 − 参考值。尺寸依据为'+esc(B.types[p.id].source)+'，不设合格范围。')+
     field('位置与备注',area('note',a?.note,'写下测点、方向、仪器分辨率及其它观察。')),
     a?'更新这份读数':'登记样品','',!!a)+
   '<div class="history">'+measurementList()+'</div>'
}
function means(){
 const expected=C.ref(stats.items[sku].p)
 for(const [k] of T.fields){
   const out=$('mean-'+k),s=$('entry').elements.namedItem(k).value
   try{
     const m=T.mean(T.readValues(s,k)),delta=expected[k]===null||m===null?null:T.precision(m-expected[k])
     out.innerHTML=m===null?'—':T.precision(m)+(delta===null?'':'<small>'+(delta>0?'+':'')+delta+'</small>')
   }catch{out.textContent='请核对'}
 }
}
function focusName(i){
 const r=info.rows[i]
 return '#'+(i+1)+' · '+r.address+' · '+title(r)
}
function logLine(a,i,edit=true){
 return '<div class="line"><div><b>'+esc(a.date)+'　'+T.labels[a.result]+'</b><p>'+(a.index===null?'本步整体':esc(focusName(a.index)))+'</p>'+
   (a.note?'<p>观察 · '+esc(a.note)+'</p>':'')+(a.action?'<p>后续 · '+esc(a.action)+'</p>':'')+'</div>'+
   (edit?btn('edit:'+i,'订正','thin'):'')+'</div>'
}
function stepPage(){
 const l=info.lines[step-1],a=book.checks[editing],n=info.lines.length,focus=a?.index??null
 const flags=l.findings.map(f=>'<div class="finding"><b>'+esc(f.title)+'</b><p>'+esc(f.why)+'</p><p>'+esc(f.fix)+'</p>'+
   '<span>'+f.targets.map(i=>btn('locate:'+i,'第 '+info.rows[i].step+' 步 #'+(i+1),'link')).join('')+'</span></div>').join('')
 const history=book.checks.map((entry,i)=>entry.step===step?logLine(entry,i):'').filter(Boolean).reverse()
 return '<div class="headline navStep"><div><div class="marks">'+tag('原图纸 · '+book.doc.revision)+'</div><h3>第 '+step+' / '+n+' 步　'+l.ids.length+' 件</h3></div><div>'+
   btn('step:'+Math.max(1,step-1),'上一步','thin',step===1?'disabled':'')+
   btn('step:'+Math.min(n,step+1),'下一步','thin',step===n?'disabled':'')+'</div></div>'+
   '<div class="stepLayout"><div class="map"><div id="grid">'+grid(step,focus)+'</div><small>正面朝下　·　A1 在左上</small></div>'+
   '<div class="stepList">'+l.ids.map((i,j)=>{
     const r=info.rows[i],p=r.sku
     return '<div class="stepPiece">'+btn('locate:'+i,'<i style="background:'+color(p)+'"></i><div><b>'+(j+1)+' · #'+(i+1)+'　'+r.address+'</b><small>'+esc(title(p))+' · '+p.id+'</small></div>',
       'point','aria-pressed="'+(i===focus)+'"')+btn('element:'+i,p.element_id,'link','title="查看本款收料记录"')+'</div>'
   }).join('')+'</div></div>'+note('图中数字为本步顺序，# 为原件序。点左列定位，点右边元素号查收料。')+
   (flags?'<details class="suggest" open><summary>数字提示 · '+l.findings.length+' 条，实物表现待观察</summary>'+flags+'</details>':'')+
   '<h4>'+(a?'订正本步记录':'记录实际试拼')+'</h4>'+
   entryBody('<div class="cols">'+when(a?.date)+field('本步整体结果','<select name="result" required>'+opt('','请选择结果',!a)+
     Object.entries(T.labels).map(([k,v])=>opt(k,v,k===a?.result)).join('')+'</select>')+
     field('重点查看的零件','<select name="focus">'+opt('','本步整体',focus===null)+l.ids.map(i=>opt(i,focusName(i),focus===i)).join('')+'</select>','wide')+'</div>'+
     field('实物观察',area('note',a?.note,'实际出现了什么？例如难以装入、插接松动或没看懂说明。'))+
     field('改动或复测计划',area('action',a?.action,'需要改版时，写清要改的部位、做法和复测方式。'))+
     note('每次登记会保留一条手记，汇总只采用每步最后登记的整体结果。数字提示不会自动写进手记。'),
     a?'更新记录':'登记本步',step<n?'登记并下一步':'',!!a)+
   (history.length?'<div class="history"><h4>本步手记 · '+history.length+' 条</h4>'+history.join('')+'</div>':'')
}
function summary(){
 const {doc}=book,s=stats,open=s.unresolved,steps=Array.from(s.tests.values()).sort((a,b)=>a.a.step-b.a.step)
 const amount=(name,n,total)=>'<div class="metric"><span>'+name+'</span><b>'+n+(total!==null?' <small>/ '+total+'</small>':'')+'</b></div>'
 const pending=s.items.filter(x=>x.state!=='已核对')
 const revision=book.parent
 return '<div class="wrapSummary"><article class="panel">'+
   '<div class="headline"><h3>本轮现场汇总</h3>'+tag('仅按手填记录汇总')+'</div>'+
   '<div class="metrics">'+amount('核对相符件数',s.known,s.pieces)+amount('有读数的款色',s.measured,s.items.length)+
   amount('已记录的步骤',s.tests.size,doc.steps.length)+amount('有疑点或需改版',open.length,null)+'</div>'+
   note('尚未清点 '+s.unknown+' 种，'+s.review+' 种信息待核实。已明确缺 '+s.gap+' 件。未清点和信息不全的款色不计入已明确缺件。','plain')+
   '<div class="actions">'+btn('requirements','待核对表 CSV')+btn('csv','导出实测 CSV','',book.samples.length?'':'disabled')+btn('backup','下载完整档','primary')+'</div>'+
   '<details open class="summaryBlock"><summary>需要跟进的步骤 · '+open.length+'</summary>'+
     (open.length?open.map(({a})=>'<div class="log">'+btn('goto:'+a.step,'第 '+a.step+' 步 →','link')+logLine(a,0,false)+'</div>').join(''):note('没有记录为待处理的步骤。仍有 '+(doc.steps.length-s.tests.size)+' 步尚未登记。'))+'</details>'+
   '<details class="summaryBlock"><summary>数字筛查 · '+info.findings.length+' 条</summary>'+info.findings.map(f=>'<div class="line"><b>'+esc(f.title)+'</b>'+
     '<div>'+f.targets.map(i=>btn('locate:'+i,'第 '+info.rows[i].step+' 步 #'+(i+1),'link')).join(' ')+'</div></div>').join('')+'</details>'+
   '<details class="summaryBlock"><summary>待核或待补款色 · '+pending.length+' 种</summary>'+pending.map(x=>'<div class="line">'+
     '<div><b>'+esc(title(x.p))+' · '+x.p.element_id+'</b><p>需 '+x.p.qty+' 件 · 实收 '+(x.r?x.r.qty:'未记')+' · '+x.state+'</p></div>'+
     btn('openItem:'+s.items.indexOf(x),'收料','thin')+'</div>').join('')+'</details>'+
   '<details class="summaryBlock"><summary>实测样品 · '+book.samples.length+' 份</summary>'+book.samples.map((r,i)=>{
     const x=s.items.find(a=>a.p.element_id===r.expected),warning=r.actual&&r.actual!==r.expected?' · 实物编号不符':!r.actual?' · 实物编号未填':''
     return '<div class="line"><div><b>'+esc(r.sample)+' · '+esc(title(x.p))+'</b><p>'+esc(r.date)+' · '+esc(r.lot)+warning+'</p></div>'+btn('sample:'+i,'查看','thin')+'</div>'
   }).join('')+'</details>'+
   '<details class="summaryBlock"><summary>各步最近结果 · '+steps.length+' 步</summary>'+steps.map(({a})=>'<div class="log">'+btn('goto:'+a.step,'第 '+a.step+' 步 →','link')+logLine(a,0,false)+'</div>').join('')+'</details>'+
   '</article><aside class="panel side">'+
   '<h4>一页实物记录单</h4>'+note('打印当前汇总与下方所选款色、步号。留白可在现场手写，完整历史保存在 JSON 档中。')+
   field('收料与实测款色','<select id="printSku">'+s.items.map(({p},i)=>opt(i,title(p)+' · '+p.element_id,i===sku)).join('')+'</select>')+
   field('试拼步骤','<select id="printStep">'+info.lines.map(l=>opt(l.step,'第 '+l.step+' 步 · '+l.ids.length+' 件'+(l.findings.length?' · 有提示':''),l.step===step)).join('')+'</select>')+
   btn('print','打印一页记录单','primary full')+
   '<hr><h4>本轮标记</h4>'+entryBody(field('仅用于区分存档',input('label',book.label,'maxlength="48" placeholder="可选，如第二轮屋顶试拼"')),'保存标记')+
   (revision?note('关联旧版 <b>'+esc(revision.revision)+'</b> · 第 '+revision.step+' 步<br>'+esc(revision.note)):'')+
   '<hr><h4>另开改版试拼</h4>'+note('选择旧图纸中的问题步骤，导入另一版本图纸。新一轮只关联旧版号、步号和缘由，收料与实测均留空。')+
   field('原图纸步号','<select id="revisionStep">'+info.lines.map(l=>opt(l.step,'第 '+l.step+' 步'+(issues(l.step)?' · 有疑点':''),l.step===(open[0]?.a.step||step))).join('')+'</select>')+
   field('改版缘由','<textarea id="revisionNote" maxlength="400" rows="2" placeholder="请写明改动原因"></textarea>')+
   btn('revise','导入新版图纸','full')+
   '<hr><h4>档案留存</h4>'+note('本机副本可能被浏览器清理。请下载完整档另存，换设备后可从页首导入。文件含图纸、批次、实测与手记，分享前核对内容。')+
   (localId?btn('erase','删除这一轮的本机副本','link dangerText'):'')+'</aside></div>'
}
function render(){
 intro()
 if(tab===3){$('content').innerHTML=summary();return}
 const header=tab===0?'收料清单':tab===1?'选择待测款色':'原图纸步骤'
 $('content').innerHTML='<div class="workspace"><div class="railPanel"><div class="railTitle"><h4>'+header+'</h4>'+
   (tab===2?btn('risk','下一处提示','link'):tag(tab===0?'待核 '+stats.remaining+' 件':'实测 '+stats.measured+' 种'))+
   '</div>'+rail()+'</div><article class="panel" id="details">'+(tab===0?receipts():tab===1?measure():stepPage())+'</article></div>'
 updateList()
 if(tab===1)means()
}
function paper(){
 const {doc}=book,{p,r,state}=stats.items[sku],l=info.lines[step-1],refs=C.ref(p),check=stats.tests.get(step)?.a
 const clip=(value,n)=>{const a=Array.from(value||'');return esc(a.length>n?a.slice(0,n-1).join('')+'…':value)}
 const metrics=[['核对相符',stats.known+' / '+stats.pieces+' 件'],['实测记录',book.samples.length+' 份'],['实拼登记',stats.tests.size+' / '+doc.steps.length+' 步'],['最近待处理',stats.unresolved.length+' 步']]
 const observation=l.findings.map(f=>f.title+' '+f.targets.map(i=>'#'+(i+1)).join('/')).join('，')
 $('paper').innerHTML='<div class="paperTop"><div><b>积木工厂　/　实物试拼记录单</b><h1>'+clip(doc.name,20)+'</h1></div><div>版本 '+doc.revision+'　·　'+doc.bom.length+' 种　·　'+doc.parts.length+' 件<br>轮次 '+(clip(book.label,16)||'____________________')+'</div></div>'+
   '<div class="paperStats">'+metrics.map(([s,v])=>'<div>'+s+'<b>'+v+'</b></div>').join('')+'</div>'+
   '<div class="paperBar">01　收料核对　·　'+esc(title(p))+'　·　图纸要求 '+p.qty+' 件</div>'+
   '<div class="paperPart"><div>'+brick(p)+'</div><div><b>候选元素号 '+p.element_id+'　·　款式 '+p.id+'　·　设计号 '+esc(p.design_id||'待核')+'</b><br>'+
   '已登记实收 '+(r?r.qty+' 件':'未填')+'　·　'+state+'　　□ 颜色已核　□ 模具已核　□ 待查</div></div>'+
   '<div class="pLine">实物元素号 __________________　来源 / 批次 _______________________　本轮实收 ______ 件</div>'+
   '<div class="paperBar">02　尺寸实测　·　每张记录一个样品，参考值不填入实测栏</div>'+
   '<div class="pLine">样品编号 ______________　仪器 _____________________　测点 / 方向 ____________________</div>'+
   '<table><thead><tr><th>项目</th><th>参考值</th><th>读数 1</th><th>读数 2</th><th>读数 3</th><th>备注</th></tr></thead><tbody>'+
   T.fields.map(([key,label,u])=>'<tr><th>'+label+' '+u+'</th><td>'+(refs[key]??'—')+'</td>'+(key==='stud'&&refs.stud===null?'<td colspan="4">光面板不适用</td>':'<td></td><td></td><td></td><td></td>')+'</tr>').join('')+'</tbody></table>'+
   '<div class="paperBar">03　实际试拼　·　原第 '+step+' 步　·　'+l.ids.length+' 件　·　'+(check?'最近登记 '+T.labels[check.result]:'还没有现场记录')+'</div>'+
   '<div class="paperStep"><div>'+grid(step)+'<div>正面朝下 · A1 在左上</div></div><div><div class="legend"><span>序</span><span>件序</span><span>位置</span><span>款色 / 件号</span><span>候选元素号</span></div>'+
   l.ids.map((k,j)=>{
     const row=info.rows[k],item=row.sku
     return '<div class="paperPiece"><b>'+pad(j+1)+'</b><span>#'+(k+1)+'</span><span>'+row.address+'</span><span>'+esc(title(item))+' / '+item.id+'</span><span>'+item.element_id+'</span></div>'
   }).join('')+'</div></div>'+
   '<div class="pNote">数字提示　'+(clip(observation,65)||'本步无自动提示，仍须实际试拼。')+'</div>'+
   '<div class="pLine">本次结果　□ 按图拼入　□ 有疑点　□ 需改版　□ 已复测　　关联件序 # __________</div>'+
   '<div class="write">实物观察</div><div class="write">改动与复测</div>'+
   '<div class="pLine">日期 ____________　记录人 ____________　复核人 ____________　后续版本 ______________</div>'+
   '<footer>现场手记 · 汇总仅含已登记信息。尺寸为单件参考，非制造公差。收料款色与试拼步号可独立选择。此单不作出库或安全凭证。</footer>'
}
function requirementCSV(){
 const headers=['reference_element_id','ldraw_id','rb_part','design_id','rb_color','need','observed_element_id','counted','confirmed_qty','confirmed_shortage','status']
 const list=stats.items.filter(x=>x.state!=='已核对')
 if(!list.length)return tell('所有款色都已有相符且足量的记录。请继续核对实测和试拼。')
 const lines=list.map(({p,r,confirmed,need,state})=>[p.element_id,p.id,p.rb_part,p.design_id,p.color,p.qty,r?.actual||'',r?.qty??'',confirmed,need??'',state])
 download('\uFEFF'+[headers,...lines].map(v=>v.join(',')).join('\r\n')+'\r\n','待核款色-'+book.doc.revision+'.csv','text/csv;charset=utf-8')
}
function move(t,i,edit=-1,force=false){
 if(!force&&!dirtyCheck())return
 if(t!==tab){filter='';search=''}
 tab=t;editing=edit;dirty=false
 if(i!==undefined){if(t===2)step=i;else if(t<2)sku=i}
 render()
 const area=t===3?$('content'):$('details')
 const y=area.getBoundingClientRect().top
 if(y<20||y>innerHeight*.55)area.scrollIntoView({block:'start'})
}
function focus(id){
 const select=$('entry').elements.namedItem('focus')
 select.value=id===null?'':String(id)
 $('grid').innerHTML=grid(step,id)
 for(const button of document.querySelectorAll('.point'))button.setAttribute('aria-pressed',String(button.dataset.do==='locate:'+id))
}
function saveForm(e){
 e.preventDefault()
 try{
   const data=Object.fromEntries(new FormData(e.target)),next=e.submitter?.name==='next'
   let row,index=editing,k
   if(tab===0){
     k='receipts';index=stats.items[sku].i
     row={...data,expected:stats.items[sku].p.element_id,color:data.color==='on',mold:data.mold==='on'}
   }else if(tab===1){
     k='samples';row={...data,expected:stats.items[sku].p.element_id,
       values:Object.fromEntries(T.fields.map(([name])=>[name,data[name]||'']))}
   }else if(tab===2){
     k='checks';row={...data,step,index:data.focus===''?null:Number(data.focus)}
   }
   const out=tab===3?C.validate({...book,label:data.label}):C.update(book,k,row,index)
   C.encode(out)
   const mismatch=tab<2&&row.actual&&row.actual!==row.expected
   book=out;stats=C.status(book);dirty=false
   const ok=save()
   if(next){if(tab===2)step=Math.min(step+1,info.lines.length);else sku=Math.min(sku+1,stats.items.length-1)}
   move(tab,undefined,-1,true)
   if(ok)tell(mismatch?'实物编号与图纸不一致。已保存差异，请单独留样核对。':tab===1?'已登记这份样品。可继续录入同款另一件。':'本轮记录已存到本机。')
 }catch(err){tell(err.message,'danger')}
}
function remove(){
 const k=['receipts','samples','checks'][tab],i=tab===0?stats.items[sku].i:editing
 if(!k||i<0||!confirm('移除这条已登记的现场记录？此操作会更新本机档案，已下载的副本不变。'))return
 book=C.update(book,k,null,i);stats=C.status(book);dirty=false
 const ok=save();move(tab,undefined,-1,true)
 if(ok)tell('已移除本条记录。')
}
function act(action){
 const [k,key]=action.split(':'),i=Number(key)
 if(k==='import'||k==='revise')return askFile(k==='revise')
 if(k==='new'){
   if(!canSwitch())return
   load(C.blank(book.doc));tell('已为同一图纸另开空白一轮。');return
 }
 if(k==='print'){
   if(!dirtyCheck())return
   paper();window.print();return
 }
 if(k==='backup'){
   if(!dirtyCheck())return
   download(C.encode(book),'试拼记录-'+book.doc.revision+'-'+dateNow()+'.json','application/json')
   tell('已请求下载。请检查下载位置，妥善保管含批次和手记的完整档。');return
 }
 if(k==='csv'){
   if(dirtyCheck()&&book.samples.length)download(C.measurements(book),'实测读数-'+book.doc.revision+'.csv','text/csv;charset=utf-8')
   return
 }
 if(k==='requirements'){if(dirtyCheck())requirementCSV();return}
 if(k==='local'){if(dirtyCheck()&&save())tell('已存到这台设备的当前浏览器，建议另下载完整档。');return}
 if(k==='erase'){
   if(!dirtyCheck()||!localId||!confirm('只删除当前这一轮在本机的记录？无法撤销。需要保留时，请先下载完整档。'))return
   if(localStorage.getItem(localId)!==lastRaw)throw Error('档案已在别处更新，未删除。')
   localStorage.removeItem(localId);load(C.blank(book.doc));tell('本机副本已删除，已下载的文件不受影响。');return
 }
 if(k==='tab')return move(i)
 if(k==='sku')return move(tab,i)
 if(k==='step'||k==='goto'||k==='fromItem')return move(2,i)
 if(k==='risk'){
   const list=info.lines.filter(l=>l.findings.length)
   if(!list.length)return tell('图纸未触发数字提示。可逐步登记实物表现。')
   if(!dirtyCheck())return
   filter='risk';search='';return move(2,(list.find(l=>l.step>step)||list[0]).step)
 }
 if(k==='sample')return move(1,stats.items.findIndex(x=>x.p.element_id===book.samples[i].expected),i)
 if(k==='openItem')return move(0,i)
 if(k==='element')return move(0,book.doc.bom.findIndex(x=>x.element_id===info.rows[i].element))
 if(k==='receipt')return move(0)
 if(k==='measure')return move(1)
 if(k==='locate'){
   const n=info.rows[i].step
   if(tab!==2||n!==step){if(!dirtyCheck())return;move(2,n)}
   focus(i);return
 }
 if(k==='discard'){move(tab,undefined,-1,true);tell('已撤回未登记的填写。');return}
 if(k==='remove')return remove()
 if(k==='edit')return move(tab,undefined,i)
 if(k==='today'){$('entry').elements.namedItem('date').value=dateNow();dirty=true;return}
 if(k==='copy'){
   const form=$('entry'),r=stats.items[sku].r
   for(const key of ['actual','lot'])form.elements.namedItem(key).value=r[key]
   dirty=true
 }
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-do]')
 if(!target||target.disabled)return
 try{act(target.dataset.do)}catch(err){tell(err.message,'danger')}
})
document.addEventListener('submit',e=>{if(e.target.id==='entry')saveForm(e)})
document.addEventListener('input',e=>{
 const target=e.target
 if(target.id==='query'){search=target.value;updateList(false);return}
 if(target.form?.id!=='entry')return
 dirty=true
 if(tab===1)means()
})
document.addEventListener('change',e=>{
 const target=e.target
 if(target.id==='filter'){filter=target.value;updateList();return}
 if(target.name==='focus')focus(target.value===''?null:Number(target.value))
 if(target.id==='printStep')step=Number(target.value)
 if(target.id==='printSku')sku=Number(target.value)
})
window.addEventListener('beforeunload',e=>{if(dirty||unsaved){e.preventDefault();e.returnValue=''}})
window.addEventListener('beforeprint',paper)
render();archives();drawModel()
})()
