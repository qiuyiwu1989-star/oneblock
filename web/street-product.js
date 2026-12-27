'use strict'
// Each drawn instance carries its original brick reference. Selection is a
// view-only effect. Price, step index, inventory and downloads use the model.
function streetProduct({esc,btn,brick,money,lots,game,inspect,clinic,stockroom,factory,tryOn,gift,notice,where,portal}){
 const $=s=>document.querySelector(s)
 const fields=['正面','背面','俯看','分段']
 const modes=['front','rear','roof','split']
 const grounds=['#d6e9e7','#f4d9d7','#e0ead7','#f8dfbd','#ddebf7','#e4dff3']
 const type={Tile:'光面板',Brick:'砖',Plate:'薄板',Baseplate:'底板'}
 let view,host,work,quote,chosen=null
 function skin(doc,style){
  const volume=new Map()
  for(const p of doc.parts){
   if(!p.y||[15,19,71,72,0,70].includes(p.color))continue
   const [w,d]=B.footprint(p)
   volume.set(p.color,(volume.get(p.color)||0)+w*d*B.types[p.id].plates)
  }
  const c=Array.from(volume).sort((a,b)=>b[1]-a[1])[0]?.[0]
  return ({4:'#f5dfd9',320:'#f5e5df',1:'#d8e8ee',322:'#d8edee',25:'#f6e6d0',14:'#e3eedd',2:'#dce8d8',288:'#dae7de',85:'#e9e1f3',29:'#f4e1e4'})[c]||grounds[style]||grounds[0]
 }
 function groups(doc,home){
  if(home)return home.ranges
  const sorted=Array.from(new Set(doc.parts.map(p=>p.y))).sort((a,b)=>a-b)
  if(sorted.length<3)return [doc.parts]
  const buckets=Array.from({length:Math.min(4,Math.max(2,Math.ceil(sorted.length/15)))},()=>[])
  for(const p of doc.parts)buckets[Math.floor(sorted.indexOf(p.y)*buckets.length/sorted.length)].push(p)
  return buckets
 }
 function address(p){
  const [w,d]=B.footprint(p),tag=(x,z)=>String.fromCharCode(65+x)+(z+1)
  return tag(p.x,p.z)+(w*d>1?'–'+tag(p.x+w-1,p.z+d-1):'')
 }
 function describe(){
  const panel=$('#pdRead')
  if(!panel)return
  if(!chosen){
   panel.innerHTML='<small>'+esc(view?.view().mode==='split'?(work.house?'实际楼层分组 · 拆装待试拼':'按高度分段预览 · 不代表可直接拆开'):'拖动旋转，缩放看细节，点一块砖查规格')+'</small>'
   return
  }
  const p=chosen,t=B.types[p.id],pos=work.doc.parts.indexOf(p),n=work.doc.steps.findIndex(a=>a.includes(pos))
  const item=(quote?.items||work.doc.bom).find(v=>v.id===p.id&&v.color===p.color)
  const info=t.width&&t.length&&t.body?'砖身约 '+t.length+' × '+t.width+' × '+t.body+' mm':t.l+' × '+t.w+' 格 · '+t.plates+' 层板高'
  panel.innerHTML='<div class="pdChip">'+brick(t,p.color)+'<div><b>'+esc(B.colors[p.color])+' · '+esc(type[t.family]||'积木')+' '+t.l+' × '+t.w+'　#'+esc(t.id)+'</b>'+
   '<small>'+info+'　'+esc(t.source||'参考值')+'</small><small>第 '+(n+1)+' 步 · '+address(p)+' · 同款 '+item.qty+' 件'+(item.unit_cents!=null?' · '+money(item.unit_cents):'')+'</small></div>'+
   btn('pdClear','','x','','aria-label="取消高亮"')+'</div>'
 }
 function select(i,ref){
  chosen=chosen===ref?null:ref||null
  view?.mark(chosen)
  describe()
 }
 function look(id){
  const k=modes[+id];if(!k||!view)return
  view.set(-1,k)
  for(const el of host.querySelectorAll('[data-do^="pdLook:"]'))el.setAttribute('aria-pressed',String(el.dataset.do==='pdLook:'+id))
  describe()
 }
 function product(l,doc,editing,home,article){
  const back=skin(doc,where().style),ranges=groups(doc,home),height=Math.round(B.check(doc.parts).max*32)/10
  const around=editing?[]:lots.filter(o=>o.parts.length>1).sort((a,b)=>a.cx-b.cx)
  const rail=around.length>1?'<div class="pdRail">'+btn('pdPrev','','chevron-left','','aria-label="上一件作品"')+
    '<small>'+String(around.indexOf(l)+1).padStart(2,'0')+' / '+String(around.length).padStart(2,'0')+'</small>'+btn('pdNext','','chevron-right','','aria-label="下一件作品"')+'</div>':''
  const panel='<div class="pdBody"><section class="pdStudio" style="--pd-paper:'+back+'"><div class="pdTop"><div><b>'+esc(where().name)+'</b><small>图纸 '+doc.revision+'　·　'+doc.parts.length+' 件</small></div>'+rail+'</div>'+
   '<div id="pdStage"></div><div id="pdRead" aria-live="polite"></div>'+
   '<div class="pdViews">'+fields.slice(0,ranges.length>1?4:3).map((v,i)=>btn('pdLook:'+i,i===3&&home?'拆层':v,'','','aria-pressed="'+(!i)+'"')).join('')+btn('pdPhoto','','camera','','title="保存作品卡" aria-label="保存作品卡"')+'</div></section>'+
   '<section class="pdRight">'+(!editing&&window.StreetPortal?.recognize(doc.parts)?btn('pdPortal','读门牌 · 前往这座岛','door','sun'):'')+article+
   '<div class="pdMeasure"><b>占位约 128 × 128 × '+height+' mm</b><small>底板 16 × 16 格 · 高度按板层计算，未计顶面凸点。</small></div>'+
   '<div class="pdExtra">'+(!editing?btn('pdTryOn','桌面试摆','camera')+btn('pdFactory','模拟分拣','package-check'):'')+btn('pdClinic','试拼诊所','scan')+btn('pdStock','对照零件箱','boxes')+btn('pdGift','装进礼盒','gift')+'</div>'+
   '<p class="pdTail">对应当前版本的积木与图册。角色动作、场景和特效仅供体验。提交后还需核价与试拼确认。</p></section></div>'
  function mount(){
   work={doc,back,house:!!home,height,around,l}
   host=$('#pop');host.classList.add('product')
   quote=chosen=null
   try{view=streetSeriesScene($('#pdStage'),{back,works:[{ranges}]},select);describe()}
   catch(e){
    $('#pdStage').innerHTML='<img alt="'+esc(doc.name)+'" src="'+game.preview(doc.parts)+'">'
    $('.pdViews').hidden=true
    $('#pdRead').textContent='当前使用静态预览。'
   }
   return ()=>{view?.dispose();view=null;host=null;chosen=null;quote=null;work=null}
  }
  return {panel,mount}
 }
 function shift(dir){
  const arr=work.around,n=arr.length,idx=arr.indexOf(work.l)
  if(n>1)inspect(arr[(idx+dir+n)%n])
 }
 function action(kind){
  const {doc,l}=work
  const back=()=>inspect(l)
  if(kind==='stock')stockroom.inspect(doc,back)
  else if(kind==='clinic')clinic.inspect(doc,back)
  else if(kind==='factory')factory.open(doc,back)
  else if(kind==='tryOn')tryOn.open(doc,back)
  else gift.open(doc,back)
 }
 function poster(){
  if(!work||!view)return
  const {doc:d,back,height}=work
  if(chosen)view.mark(null)
  let photo
  try{photo=view.exportImage(1320,1150)}finally{if(chosen)view.mark(chosen)}
  const out=document.createElement('canvas')
  out.width=1440;out.height=1770
  const c=out.getContext('2d')
  c.fillStyle=back;c.fillRect(0,0,1440,1770)
  c.drawImage(photo,60,88);c.fillStyle='#fffdf8'
  c.beginPath();c.roundRect(49,1238,1342,479,45);c.fill()
  function put(s,x,y,size,w=630,weight=700,col='#163c43'){
   c.fillStyle=col;c.font=weight+' '+size+'px -apple-system,system-ui,sans-serif';c.fillText(s,x,y,w)
  }
  put('积木工厂   /   '+where().name,75,94,33,970)
  put('图纸   '+d.revision,1074,94,30,292)
  put(d.name,106,1365,72,1206,860)
  put('底板 16 × 16 格，名义占位 128 × 128 × '+height+' mm，未计顶面凸点',108,1440,31,1220,530,'#4a6366')
  for(const [i,[val,k]] of [[d.parts.length,'积木件数'],[d.bom.length,'配色件种类'],[d.steps.length,'拼搭步骤']].entries()){
   put(String(val),108+410*i,1556,56,360,820)
   put(k,108+410*i,1610,26,365,620,'#4a6366')
  }
  put('数字设计样张，实际尺寸、供货和拼搭手感有待试拼。',108,1670,24,1040,500,'#54696d')
  out.toBlob(blob=>{
   if(!blob)return notice('没有生成图片。请再试一次。')
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=d.name+'-'+d.revision+'.png'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),12000)
  })
 }
 return {product,price:q=>{if(host&&q.revision===work.doc.revision){quote=q;describe()}},calls:{
  pdLook:look,pdNext:()=>shift(1),pdPrev:()=>shift(-1),pdClear:()=>select(null,null),
  pdPortal:()=>portal.visit(work.doc),pdPhoto:poster,pdFactory:()=>action('factory'),pdTryOn:()=>action('tryOn'),pdClinic:()=>action('clinic'),pdStock:()=>action('stock'),pdGift:()=>action('gift')
 }}
}
