// Photo drafts are kept apart from the editable world until a placement is confirmed.
const Studio=(()=>{
 const I=PhotoInput,E=PhotoEngine
 const labels=['头发','面部','上衣','下装']
 let src,fig={...E.defaults},settings={depth:3,budget:10,invert:false,flat:true,zoom:1,u:.5,v:.5},mode='figure',viewer,points,active=0,result
 let mounted=false,queued=false,fileToken=0
 const by=s=>document.querySelector('#studio '+s)
 function btn(id,title,glyph='',cls='border'){
  return '<button id="st-'+id+'" class="'+cls+'">'+(glyph?icon(glyph):'')+title+'</button>'
 }
 function info(s){
  const node=by('#st-status')
  if(mode==='relief')node.dataset.before=s
  else{node.textContent=s;delete node.dataset.before}
 }
 function handlers(){
  $('#studio').innerHTML=`<div class="st-inner">
    <aside class="st-left st-card">
     <div class="split"><h2>参考照片</h2>${btn('example','重置','','blue')}</div>
     <div class="st-crop"><div id="st-source"></div></div>
     <input hidden type="file" id="st-file" accept="image/png,image/webp,image/jpeg">
     ${btn('open','选择本地照片','upload','primary')}
     <p id="st-status"></p>
     <section id="st-samples"></section>
     <div class="st-private">照片仅在本机处理。放入世界时只保存积木布局和作品名。重置可清除当前照片。</div>
    </aside>
    <section class="st-mid"><div id="st-view"></div>
     <div class="seg st-switch"><button id="st-figure">${icon('box')}立体人仔</button><button id="st-relief">${icon('grid-2x2')}照片浮雕</button></div>
     <div class="st-info"><div id="st-meta"></div><div class="float st-toolbar">
     ${btn('minus','','minus','icon')}${btn('plus','','plus','icon')}${btn('angle','恢复视角','rotate-ccw','')}${btn('manual','拼搭图册','book-open','')}${btn('walk','去第一条街','map','primary')}</div></div>
    </section>
    <aside class="st-right st-card">
     <div class="split"><h2>设计工作台</h2><small>16 × 16 格</small></div>
     <label class="st-label" for="st-name">作品名称</label>
     <input id="st-name" maxlength="22" value="花园里的我">
     <div id="st-options"></div>
     <div class="st-confirm"><p id="st-extra"></p>
     ${btn('quote','成本与售价试算','list-checks')}${btn('apply','放入我的世界','earth','primary')}</div>
    </aside>
   </div>`
  const bind=(id,fn)=>by('#st-'+id).onclick=fn
  bind('open',()=>by('#st-file').click())
  bind('example',demo)
  by('#st-file').onchange=ev=>{readFile(ev.target.files[0]);ev.target.value=''}
  const drop=by('.st-crop')
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('drop')}
  drop.ondragleave=()=>drop.classList.remove('drop')
  drop.ondrop=ev=>{ev.preventDefault();drop.classList.remove('drop');readFile(ev.dataTransfer.files[0])}
  bind('figure',()=>switchTo('figure'));bind('relief',()=>switchTo('relief'))
  bind('minus',()=>viewer?.scale(.87));bind('plus',()=>viewer?.scale(1.15))
  bind('angle',angle)
  bind('manual',()=>openManual(draft()));bind('quote',()=>showQuote(draft()))
  bind('apply',()=>placeNew(draft()))
  bind('walk',()=>{
   const {hair,face,shirt,pants,style,detail,glasses}=fig
   window.open('street.html#look='+encodeURIComponent(JSON.stringify({hair,face,shirt,pants,style,detail,glasses})),'_blank','noopener')
  })
  try{viewer=createScene(by('#st-view'),()=>{},()=>{})}catch{by('#st-view').innerHTML='<p class="note">当前浏览器不支持 WebGL，可打开图册查看。</p>'}
 }
 function angle(){if(mode==='figure')viewer?.front();else viewer?.relief()}
 function demo(){
  fileToken++;src=I.example();fig={...E.defaults};points=[[.48,.15],[.56,.33],[.43,.59],[.588,.795]]
  settings={...settings,zoom:1,u:.5,v:.5};active=0
  info('示例插画 · 拖动 4 个取色点，或选择自己的正面照。')
  resetSource()
 }
 async function readFile(file){
  if(!file)return
  let token=++fileToken
  try{
   const canvas=await I.read(file)
   if(token!==fileToken)return
   const detected=I.locate(canvas)
   src=canvas;active=0
   points=detected||[[.5,.12],[.51,.25],[.47,.46],[.55,.77]]
   settings={...settings,zoom:1,u:.5,v:.5}
   info(detected?'已尝试定位正脸。拖动取色点校准各部位。':'未找到清晰正脸，请将四个取色点移到相应部位。')
   resetSource()
  }catch(e){toast('照片读取失败 · '+e.message)}
 }
 function resetSource(){
  const target=by('#st-source')
  target.replaceChildren(src)
  src.style.aspectRatio=src.width+' / '+src.height
  for(let i=0;i<4;i++)fig[I.keys[i]]=points[i][1]<.96?I.sample(src,points[i],I.keys[i]):E.defaults[I.keys[i]]
  updateUI();refresh()
 }
 function pinUI(){
  const rect=src.getBoundingClientRect()
  if(!rect.width)return
  const parent=by('#st-source')
  let overlay=by('.st-overlay')
  if(!overlay){overlay=document.createElement('div');overlay.className='st-overlay';parent.append(overlay)}
  Object.assign(overlay.style,{width:rect.width+'px',height:rect.height+'px'})
  if(mode==='relief'){
   const [x,y,w,h]=area()
   overlay.innerHTML='<span class="st-box" style="left:'+x/src.width*100+'%;top:'+y/src.height*100+'%;width:'+w/src.width*100+'%;height:'+h/src.height*100+'%"></span>'
   return
  }
  overlay.innerHTML=points.map(([x,y],i)=>'<button aria-label="取色点 '+labels[i]+'" class="pin" style="left:'+x*100+'%;top:'+y*100+'%;background:'+e.colors[fig[I.keys[i]]].hex+'"><span>'+(i+1)+'</span></button>').join('')
  function sample(ev){
   const r=overlay.getBoundingClientRect()
   const p=[(ev.clientX-r.x)/r.width,(ev.clientY-r.y)/r.height].map(x=>Math.max(.01,Math.min(.99,x)))
   points[active]=p
   const key=I.keys[active],button=overlay.children[active]
   fig[key]=I.sample(src,p,key)
   Object.assign(button.style,{left:p[0]*100+'%',top:p[1]*100+'%',background:e.colors[fig[key]].hex})
   sampleUI();schedule()
  }
  overlay.onpointerdown=ev=>{
   if(mode!=='figure')return
   const b=ev.target.closest('.pin')
   if(b)active=[...overlay.children].indexOf(b)
   overlay.setPointerCapture(ev.pointerId)
   sample(ev)
  }
  overlay.onpointermove=ev=>{if(overlay.hasPointerCapture(ev.pointerId))sample(ev)}
 }
 function sampleUI(){
  const host=by('#st-samples')
  if(mode==='relief'){
   host.innerHTML='<h3>截取正方形画面</h3>'+[['zoom','缩放',1,3],['u','左右',0,1],['v','上下',0,1]].map(([key,title,min,max])=>'<label class="st-range">'+title+'<input type="range" min="'+min+'" max="'+max+'" step=".01" data-crop="'+key+'" value="'+settings[key]+'"></label>').join('')
   for(const slider of host.querySelectorAll('input'))slider.oninput=()=>{settings[slider.dataset.crop]=Number(slider.value);pinUI();schedule()}
   return
  }
  const k=I.keys[active]
  host.innerHTML='<div class="st-keys">'+I.keys.map((key,i)=>'<button data-k="'+i+'" class="'+(active===i?'active':'')+'">'+chip(fig[key])+(i+1)+' '+labels[i]+'</button>').join('')+'</div><div class="st-colorline split"><h3>调整'+labels[active]+'</h3><small>'+colors[fig[k]]+'</small></div><div class="paints">'+I.palettes[k].map(c=>'<button title="'+colors[c]+'" data-c="'+c+'" class="'+(fig[k]===c?'active':'')+'" style="background:'+e.colors[c].hex+'"></button>').join('')+'</div>'
  for(const b of host.querySelectorAll('[data-k]'))b.onclick=()=>{active=+b.dataset.k;sampleUI()}
  for(const b of host.querySelectorAll('[data-c]'))b.onclick=()=>{fig[k]=+b.dataset.c;pinUI();sampleUI();refresh()}
 }
 function area(){return I.crop(src,settings.zoom,settings.u,settings.v)}
 function options(){
  const host=by('#st-options'),figure=mode==='figure'
  const target=figure?fig:settings
  const rows=figure?[
   ['style','发型与帽子',[['side','侧分'],['long','长发'],['bun','丸子头'],['cap','棒球帽']]],
   ['detail','上衣',[['stripe','横纹'],['jacket','开衫'],['solid','纯色']]],
   ['glasses','眼镜',[[false,'无'],[true,'方框']]],
   ['scene','配套场景',[['garden','花园'],['sea','海岸'],['plain','展台']]]
  ]:[
   ['depth','起伏层数',[[1,'平面'],[2,'2 层'],[3,'3 层'],[5,'5 层']]],
   ['budget','最多画面颜色',[[4,'4 色'],[8,'8 色'],[10,'10 色'],[16,'16 色']]],
   ['invert','高度依据',[[false,'亮部凸起'],[true,'暗部凸起']]],
   ['flat','顶面材质',[[true,'光面'],[false,'凸点']]]
  ]
  host.innerHTML=rows.map(([key,title,list])=>'<h3 class="st-label">'+title+'</h3><div class="st-row">'+list.map(([value,label],i)=>'<button class="'+(target[key]===value?'active':'')+'" data-key="'+key+'" data-index="'+i+'">'+label+'</button>').join('')+'</div>').join('')+'<p class="st-helper">'+(figure?'照片提供配色，造型由上方选项控制。人仔采用固定比例和直立姿势。':'按像素亮度生成高度，适合图标、风景与宠物。相邻色块尽量合并为大件。')+'</p>'
  for(const button of host.querySelectorAll('button'))button.onclick=()=>{
   const {key,index}=button.dataset
   target[key]=rows.find(r=>r[0]===key)[2][index][0];options();refresh()
  }
 }
 function updateUI(){
  by('#st-figure').classList.toggle('active',mode==='figure')
  by('#st-relief').classList.toggle('active',mode==='relief')
  by('#st-walk').hidden=mode!=='figure'
  const status=by('#st-status')
  if(mode==='relief'){
    if(!status.dataset.before)status.dataset.before=status.textContent
    status.textContent='蓝框内的画面将变成 16 × 16 格积木。调整下方滑杆选择范围。'
  }else if(status.dataset.before){status.textContent=status.dataset.before;delete status.dataset.before}
  sampleUI();options();pinUI()
 }
 function switchTo(which){
  mode=which
  const n=by('#st-name')
  if(['花园里的我','积木纪念画'].includes(n.value))n.value=mode==='figure'?'花园里的我':'积木纪念画'
  updateUI();angle();refresh()
 }
 function schedule(){
  if(queued)return
  queued=true;requestAnimationFrame(()=>{queued=false;refresh()})
 }
 function refresh(){
  const v=mode==='figure'?E.character(fig):E.relief(I.grid(src,area()),settings)
  result=v;viewer?.draw(v)
  const state=B.check(v)
  const height=Math.max(...v.map(p=>(p.y+types[p.id].plates)*3.2+(types[p.id].family==='Tile'?0:1.8)))
  by('#st-meta').innerHTML='<b>'+v.length+'</b> 件　·　<b>'+B.bom(v).length+'</b> 种配色件　·　高约 <b>'+height.toFixed(1)+'</b> mm'
  by('#st-extra').textContent='共 '+B.steps(v).length+' 个拼搭步骤。'+(state.weak.length?state.weak.length+' 件支撑不到一半，需试拼。':'结构需实物试拼。')
  if(tab==='studio')$('#amount').textContent=v.length
 }
 function draft(){
  if(queued)refresh()
  const doc=B.pack(0,0,result)
  doc.name=by('#st-name').value.trim()||'我的作品'
  doc.module_id='studio-'+doc.revision
  return doc
 }
 function mount(){
  if(!mounted){
   mounted=true;handlers();demo();angle()
   new ResizeObserver(()=>pinUI()).observe(by('#st-source'))
  }else{pinUI();refresh()}
 }
 return {mount,draft,readFile}
})()
