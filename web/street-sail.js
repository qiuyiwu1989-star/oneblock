// 造船出海 · shipyard, local passport, harbour mail and postcard mode.
;(function(){
'use strict'
const C=SailCore,U=SailArt,hex=c=>LIB.e.colors[c].hex,clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const icons={
 sail:'<path d="M12 2v14H3L12 2ZM15 5v11h6L15 5ZM2 19h20l-3 3H5z"/>',
 map:'<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15"/>',
 sun:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
 pause:'<path stroke-width="4" d="M9 5v14m6-14v14"/>',
 exit:'<path d="M10 4H4v16h6m-1-8h12m-4-4 4 4-4 4"/>',
 guide:'<path d="m12 2 9 19-9-5-9 5z"/>',
 anchor:'<circle cx="12" cy="5" r="3"/><path d="M12 8v13m-5-10h10M3 15q9 12 18 0M3 19v-4h4m10 0h4v4"/>',
 camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 side:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 16 6-7 5 6 3-2 4 4"/><circle cx="16.5" cy="8.4" r="1"/>',
 helm:'<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.4"/><path d="M12 2v8m0 4v8M2 12h8m4 0h8M5 5l5 5m4 4 5 5M5 19l5-5m4-4 5-5"/>',
 chase:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
 save:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 mail:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'
function motif(bits){
 return '<svg aria-hidden="true" viewBox="0 0 8 8" fill="currentColor">'+Array.from(bits,(v,i)=>v==='1'?'<rect x="'+i%8+'" y="'+Math.floor(i/8)+'" width="1" height="1"/>':'').join('')+'</svg>'
}
const button=(key,label,cls='',glyph='')=>'<button type="button" data-sail="'+key+'" class="'+cls+'">'+(glyph?icon(glyph):'')+label+'</button>'
const dot=(key,label,glyph)=>'<button type="button" data-sail="'+key+'" class="sy-dot" aria-label="'+label+'" title="'+label+'">'+icon(glyph)+'</button>'
const escape=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
const memory='sail-v1'
function readBook(read){
 let record
 try{record=read?.(memory,{})}catch{}
 return {
  config:C.normalize(record?.config),name:typeof record?.name==='string'?record.name.slice(0,20):'',
  stamps:Number.isInteger(record?.stamps)?clamp(record.stamps,0,4):0,
  routes:Array.isArray(record?.routes)?record.routes.filter(v=>Number.isInteger(v?.seed)&&Number.isInteger(v?.progress)&&v.progress>=0&&v.progress<=9).slice(0,30):[]
 }
}
function dockUI(book){
 const patterns=C.stencils.map((s,i)=>{
  const ok=i<3+book.stamps
  return '<button type="button" data-sail="pattern'+i+'" '+(ok?'':'disabled')+' title="'+(ok?s.name:'送达第 '+(i-2)+' 封信解锁')+'">'+(ok?motif(s.bits):icon('lock'))+s.name+'</button>'
 }).join('')
 const paints=C.paints.map((p,i)=>'<button type="button" title="'+p.name+'" aria-label="'+p.name+'" data-sail="paint'+i+'" style="background:linear-gradient(124deg,'+hex(p.hull)+' 0 48%,'+hex(p.cloth)+' 48% 72%,'+hex(p.rim)+' 72%)"></button>').join('')
 return '<div class="sy-panel" id="syYard">'+
  '<div class="sy-kit"><div class="sy-dock"><span>16 × 16</span><div class="sy-turn">拖动旋转</div>'+button('resetView','回到正面')+'</div>'+
  '<div class="sy-facts"><div><b id="sy-title"></b><small id="sy-bill"></small></div><div><strong id="sy-cost"></strong><small>本机演示估价</small></div></div>'+
  '<div class="sy-audit" role="status"></div></div>'+
  '<div class="sy-board"><label class="sy-form"><span>船名</span><input maxlength="20" id="sy-name" placeholder="给你的船起个名字"></label>'+
  '<div><h3>船型<small id="sy-ride"></small></h3><div class="sy-row">'+C.boats.map((b,i)=>button('boat'+i,b.name)).join('')+'</div></div>'+
  '<div><h3>船身配色<small id="sy-color"></small></h3><div class="sy-colors">'+paints+'</div></div>'+
  '<div><h3>画一面帆<small>点格子涂色，再点擦除</small></h3><div class="sy-paint">'+
  '<canvas id="sy-pixels" width="320" height="352" aria-label="八行八列的帆面图案"></canvas>'+
  '<aside><div class="sy-patterns">'+patterns+button('clear','空白')+'</div><div class="sy-inks"></div>'+
  '<div class="sy-tools sy-row">'+button('undo','撤销')+button('flip','镜像')+button('invert','反色')+'</div></aside></div></div>'+
  '<div class="sy-hint">在海湾送达四封信，收集四款帆印。航行时仅移动船体，人仔只在游戏中乘船。实物为展示模型，不保证浮水。</div>'+
  '</div></div>'
}
function bayUI(){
 return '<div class="sy-water"></div>'+
  '<div class="sy-hud">'+
   '<div class="sy-objective"><small class="sy-label">海湾邮路</small><div class="sy-inline"><strong></strong><span class="sy-meter"></span></div>'+
   '<div class="sy-pass">'+C.stencils.slice(3).map(s=>'<i>'+motif(s.bits)+'</i>').join('')+'<b></b></div></div>'+
   '<div class="sy-inline sy-actions">'+dot('map','航海图 (M)','map')+dot('light','切换晴日与晚霞','sun')+dot('pause','暂停与帮助 (Esc)','pause')+dot('yard','返回船坞','exit')+'</div>'+
   '<div class="sy-mark" hidden></div><div class="sy-toast" role="status" hidden></div>'+
   '<div class="sy-speed sy-inline">'+icon('guide')+'<div><b></b><small>格 / 秒</small></div></div>'+
   '<div class="sy-nav sy-inline"><div class="sy-hint">W 前进 · S 后退 · A / D 转舵 · 空格 停泊 · 拖动环视</div>'+
   '<div class="sy-inline">'+button('guide','领航','sy-yellow','guide')+button('anchor','停泊','sy-dark','anchor')+'</div></div>'+
   '<div class="sy-inline sy-controls">'+dot('chase','船尾视角 (F)','chase')+dot('side','近看船身','side')+dot('photo','拍明信片 (P)','camera')+'</div>'+
   '<div class="sy-stick" role="group" aria-label="方向舵，向上前进，左右转舵"><i>'+icon('helm')+'</i></div>'+
  '</div>'+
  '<div class="sy-photo sy-inline" hidden>'+button('shot','保存明信片','sy-yellow','camera')+button('resume','返回航行','sy-dark')+'</div>'+
  '<div class="sy-cover" hidden><section class="sy-sheet" role="dialog" aria-modal="true" aria-label="海湾邮路"></section></div>'
}
window.streetSail=function streetSail(options){
 const {show,hide,notice,cleanup,player,shelf,blocked,where,read,store,money,text}=options
 let book,kit,map,world,root,game,region,group,screen='',last=0,carry=0,raf=0,until=0
 const pointers=new Map(),held=new Set()
 let stick=null,touch=false,oldFocus=null
 const clean=s=>text?text(s,20):String(s).trim().slice(0,20)
 const get=key=>root.querySelector('.sy-'+key)
 const find=k=>root.querySelector('[data-sail="'+k+'"]')
 function save(){
  try{return !!store?.(memory,book)}catch{return false}
 }
 function prize(){
  return {name:book.name||kit.name,parts:kit.parts,source:kit.source}
 }
 function open(){
  if(root||blocked?.())return
  book=readBook(read)
  yard()
 }
 function yard(){
  show('造船出海',dockUI(book),button('collect','收藏图纸')+button('materials','查看用料')+button('launch','扬帆出海','sy-launch','sail'),true)
  const dialog=document.querySelector('#pop'),panel=dialog.querySelector('#syYard')
  dialog.classList.add('sy-yard')
  const q=s=>panel.querySelector(s),el=k=>dialog.querySelector('[data-sail="'+k+'"]')
  const on=(k,active)=>el(k)?.setAttribute('aria-pressed',String(active))
  const grid=q('#sy-pixels'),name=q('#sy-name'),history=[]
  let view,config=book.config,from=-1,brush=0,active=true
  name.value=book.name
  function feedback(msg,error=false){
   q('.sy-audit').textContent=msg;q('.sy-audit').classList.toggle('warn',error)
  }
  function remember(){
   history.push({...config});if(history.length>45)history.shift()
  }
  function paint(){
   const p=C.paints[config.paint],ctx=grid.getContext('2d')
   ctx.fillStyle='#bdcfdb';ctx.fillRect(0,0,320,352)
   for(let i=0;i<64;i++){
    ctx.fillStyle=hex(config.bits[i]==='1'?config.ink:p.cloth)
    ctx.fillRect(i%8*40,Math.floor(i/8)*44,39,43)
   }
   C.stencils.forEach((s,i)=>on('pattern'+i,s.bits===config.bits))
   on('clear',!config.bits.includes('1'))
   el('undo').disabled=!history.length
  }
  function build(){
   if(!active)return
   config=book.config=C.normalize(config)
   const pal=C.paints[config.paint]
   const inks=[0,4,25,14,2,1,85,15,320,288].filter(c=>c!==pal.cloth)
   q('.sy-inks').innerHTML=inks.map(c=>'<button type="button" data-sail="ink'+c+'" title="'+B.colors[c]+'" aria-label="'+B.colors[c]+'帆印" style="background:'+hex(c)+'"></button>').join('')
   for(const c of inks)on('ink'+c,c===config.ink)
   C.boats.forEach((b,i)=>on('boat'+i,i===config.hull))
   C.paints.forEach((p,i)=>on('paint'+i,i===config.paint))
   q('#sy-ride').textContent=C.boats[config.hull].tip
   q('#sy-color').textContent=pal.name
   paint()
   try{
    kit=C.build(config);view.load(kit)
    const cost=window.StreetAPI?.estimate?.(kit.parts)
    q('#sy-title').textContent=kit.name
    q('#sy-bill').textContent=kit.parts.length+' 件 · 船体 '+kit.vessel.length+' 件 · '+kit.check.steps+' 步'
    q('#sy-cost').textContent=cost?money(cost.unit_cents):'待核价'
    feedback('船体独立连通 · 16 个底座连接点 · 图纸 '+kit.check.revision)
   }catch(e){kit=null;feedback('无法生成船体 · '+e.message,true)}
   el('launch').disabled=el('collect').disabled=el('materials').disabled=!kit
  }
  function point(e){
   const r=grid.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*8),y=Math.floor((e.clientY-r.top)/r.height*8)
   return x<0||x>7||y<0||y>7?-1:y*8+x
  }
  function stroke(i){
   if(i<0||from===i)return
   const v=config.bits.split(''),start=from<0?i:from,dx=i%8-start%8,dy=(i>>3)-(start>>3),n=Math.max(1,Math.abs(dx),Math.abs(dy))
   for(let j=0;j<=n;j++)v[start+Math.round(j*dx/n)+8*Math.round(j*dy/n)]=brush
   config.bits=v.join('');from=i;paint()
  }
  grid.onpointerdown=e=>{
   const i=point(e)
   if(e.button!==0||i<0||from>=0)return
   e.preventDefault();grid.setPointerCapture(e.pointerId);remember()
   brush=config.bits[i]==='1'?'0':'1';stroke(i)
  }
  grid.onpointermove=e=>{if(grid.hasPointerCapture(e.pointerId))stroke(point(e))}
  grid.onlostpointercapture=()=>{from=-1;build()}
  function click(e){
   const op=e.target.closest('[data-sail]')?.dataset.sail
   if(!op)return
   e.stopPropagation()
   if(op==='resetView'){view.reset();return}
   if(['collect','materials','launch'].includes(op)){
    if(!kit)return
    book.name=clean(name.value);save()
    if(op==='collect'){
     if(shelf.saveWork(prize()))feedback('已收入作品架 · '+(book.name||kit.name))
    }else if(op==='materials')shelf.showcase(prize(),yard)
    else{hide();launch()}
    return
   }
   if(op==='undo'){
    if(history.length)config=history.pop()
   }else{
    remember()
    if(/^boat\d$/.test(op))config.hull=+op.slice(4)
    else if(/^paint\d$/.test(op)){config.paint=+op.slice(5);config.ink=C.paints[config.paint].ink}
    else if(/^pattern\d$/.test(op))config.bits=C.stencils[+op.slice(7)].bits
    else if(/^ink\d+$/.test(op))config.ink=+op.slice(3)
    else if(op==='clear')config.bits='0'.repeat(64)
    else if(op==='flip')config.bits=config.bits.match(/.{8}/g).map(v=>v.split('').reverse().join('')).join('')
    else if(op==='invert')config.bits=config.bits.replace(/[01]/g,v=>v==='1'?'0':'1')
   }
   build()
  }
  try{view=U.dock(q('.sy-dock'))}
  catch(e){dialog.classList.remove('sy-yard');hide();notice('当前设备未能打开船坞预览。');return}
  dialog.addEventListener('click',click)
  cleanup(()=>{
   active=false;dialog.removeEventListener('click',click);dialog.classList.remove('sy-yard')
   view.dispose()
  })
  build()
 }
 function toast(msg){
  get('toast').textContent=msg;get('toast').hidden=false;until=performance.now()+2900
 }
 function clear(){
  pointers.clear();held.clear();stick=null
  get('stick').querySelector('i').style.transform='none'
 }
 function updateHUD(camera){
  const target=game.target,manual=!!game.waypoint,complete=game.progress>=9&&!manual
  const letter=target.bottle,stamps=Math.min(4,game.progress>>1)
  const d=Math.ceil(game.distance)
  get('label').textContent=manual?'自由航行 · 前往':complete?'自由航行 · 母港':game.progress===8?'四封已送达 · 返航':letter?'海湾邮路 · 拾取':'海湾邮路 · 送达'
  get('objective').querySelector('strong').textContent=target.name
  get('meter').textContent=(complete&&!game.auto?'距 ':'')+d+' 格'
  get('pass').querySelectorAll('i').forEach((el,i)=>el.classList.toggle('done',i<stamps))
  get('pass').querySelector('b').textContent=stamps+' / 4 封'
  const speed=get('speed')
  speed.querySelector('svg').style.transform='rotate('+game.direction+'rad)'
  speed.querySelector('b').textContent=Math.abs(game.ship.speed).toFixed(1)
  const mark=get('mark')
  mark.hidden=!camera.visible||camera.x<.075||camera.x>.925||camera.y<.14||camera.y>.78
  if(!mark.hidden){
   mark.textContent=target.name
   mark.style.left=(camera.x*100)+'%';mark.style.top=(camera.y*100)+'%'
  }
  const auto=find('guide'),anchor=find('anchor')
  if(auto.dataset.mode!==String(game.auto)){
   auto.dataset.mode=String(game.auto);auto.innerHTML=icon('guide')+(game.auto?'取消领航':'领航')
  }
  anchor.disabled=game.anchored
  get('toast').hidden=performance.now()>until
 }
 function event(type,port){
  if(type==='reef'){toast('前方有礁石，转舵或用领航绕行');return}
  if(type==='home'||type==='visit'){
   toast(type==='home'?'已回到母港':'已抵达'+port.name+'，可继续邮路')
   return
  }
  book.stamps=Math.max(book.stamps,Math.min(4,game.progress>>1))
  book.routes=[{seed:map.seed,progress:game.progress},...book.routes.filter(v=>v.seed!==map.seed)].slice(0,30)
  const stored=save()
  if(type==='bottle'){
   toast('收到信瓶 · 送往'+port.name+(stored?'':' · 进度未保存'))
   return
  }
  if(type==='letter'&&port.i===1)options.stamp?.('sail')
  const done=type==='finish'
  const print=done?null:C.stencils[port.i+2]
  sheet('mail','<small>海湾邮路　·　'+(done?'已返航':port.i+' / 4 封')+'</small>'+
   '<h2>'+(done?'四封信，都到了':'送达'+port.name)+'</h2>'+
   '<p>'+(done?'你的船已经点亮四座港口。四款帆印可在船坞使用，也可以随时启航再送一轮。':port.story)+'</p>'+
   '<div class="sy-letter"><div><b>'+(done?'海湾邮差':print.name+'帆印')+'</b><small>'+(done?'灯塔 · 鲸尾 · 风车 · 樱花':'在船坞的帆面图案中可选')+'</small></div>'+
   (done?motif(book.config.bits):motif(print.bits))+'</div>'+
   (stored?'':'<p>本机空间不足，本局进度未写入。</p>')+
   '<div class="sy-choices">'+(done?button('yard','回船坞换帆','sy-yellow sy-span','sail'):button('continue',game.progress===8?'领航返港':'领航找下一封','sy-yellow sy-span','guide'))+
   button('resume','自由航行','sy-plain')+(done?button('again','再次送信','sy-plain'):button('yard','回船坞换帆','sy-plain'))+
   button('collect','收藏船和底座图纸','sy-dark sy-span')+'</div>')
 }
 function sheet(kind,contents){
  clear();screen=kind;get('photo').hidden=true;get('hud').hidden=true;get('cover').hidden=false
  const node=get('sheet')
  node.innerHTML=contents+'<div class="sy-readout" role="status"></div>';node.scrollTop=0
  node.querySelector('button')?.focus({preventScroll:true})
 }
 function resume(){
  clear();screen='';last=performance.now();carry=0
  get('cover').hidden=get('photo').hidden=true;get('hud').hidden=false
  root.focus({preventScroll:true})
 }
 function pause(){
  if(!root||screen&&screen!=='photo')return
  sheet('pause','<small>'+escape(book.name||kit.name)+' · '+kit.vessel.length+' 件随船出发</small>'+
   '<h2>停下来看看海</h2><p>穿过信瓶的光圈，再靠近收信港口的红旗。送达解锁新帆印。选择领航也能看风景、拍照。</p>'+
   '<div class="sy-grid"><b>'+(touch?'左下方向舵':'W / S · A / D')+'</b><span>前后移动 · 左右转舵</span><b>'+(touch?'停泊':'空格')+'</b><span>抛锚，移动即起航</span>'+
   '<b>'+(touch?'拖动 / 双指':'拖动 / 滚轮')+'</b><span>环视 / 缩放</span><b>航海图</b><span>选择任意港口，自动前往</span></div>'+
   '<div class="sy-choices">'+button('resume','继续航行','sy-yellow sy-span','sail')+button('reset','回到出发点','sy-plain')+
   button('collect','收藏图纸','sy-plain')+button('yard','返回船坞','sy-dark')+button('exit','返回街道','sy-plain')+'</div>')
 }
 function chart(){
  const project=p=>[50+p.x*.263,54+p.z*.335]
  const route=map.steps.map(p=>project(p).join(',')).join(' ')
  const ports=map.ports.map(p=>{
   const [x,y]=project(p)
   return '<button data-sail="port'+p.i+'" aria-current="'+(game.target.port===p.i&&!game.target.bottle)+'" style="left:'+clamp(x,15,85)+'%;top:'+clamp(y,10,90)+'%">'+p.name+'</button>'
  }).join('')
  const [x,y]=project(game.ship),[tx,ty]=project(map.steps[game.progress]||map.ports[0].pier)
  const [sx,sy]=[clamp(x,4,96),clamp(y,4,96)]
  const svg='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 25h100M0 50h100M0 75h100M25 0v100M50 0v100M75 0v100" stroke="#fff6" stroke-width=".3"/>'+
   '<polyline points="'+route+'" stroke="#12788a" stroke-width=".57" stroke-dasharray="2 1" fill="none"/>'+
   map.ports.map(p=>{const [x,y]=project(p);return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+p.r*.26+'" ry="'+p.r*.33+'" fill="#7ed88b" stroke="#fff1ba" stroke-width="1.7"/>'}).join('')+
   '</svg><i class="sy-pos" style="left:'+tx+'%;top:'+ty+'%;background:#ffcb44"></i><i class="sy-pos" style="left:'+sx+'%;top:'+sy+'%"></i>'
  sheet('map','<small>海湾邮路　·　'+escape(region.name||'第一条街')+'</small><h2>下一站去哪里？</h2>'+
   '<div class="sy-chart">'+svg+ports+'</div><p>蓝点是你，金色标记是邮路目标。点港名就能前往观光，派信进度会保留。</p>'+
   '<div class="sy-choices">'+button('continue',game.progress===9?'领航返港':'领航到邮路目标','sy-yellow sy-span','guide')+
   button('resume','收起海图','sy-plain')+button('yard','回船坞','sy-plain')+'</div>')
 }
 function photo(){
  clear();game.anchor()
  screen='photo';get('hud').hidden=true;get('cover').hidden=true;get('photo').hidden=false
 }
 function shot(){
  const source=world.canvas,pad=44
  const out=document.createElement('canvas')
  const w=1536,h=Math.round(w*source.height/source.width),footer=128
  out.width=w+pad*2;out.height=h+pad*2+footer
  const ctx=out.getContext('2d')
  ctx.fillStyle='#fffdf6';ctx.fillRect(0,0,out.width,out.height)
  world.update(0)
  ctx.drawImage(source,pad,pad,w,h)
  ctx.fillStyle='#14394f';ctx.font='800 53px "PingFang SC",sans-serif'
  ctx.fillText(book.name||kit.name,pad,h+pad+80,w*.62)
  ctx.fillStyle='#467087';ctx.font='600 31px "PingFang SC",sans-serif'
  ctx.fillText((region.name||'第一条街')+' · 海湾航行',pad,h+pad+132,w*.64)
  ctx.textAlign='right';ctx.fillStyle='#056e7e';ctx.font='700 34px "PingFang SC",sans-serif'
  ctx.fillText('船体 '+kit.vessel.length+' 件　'+kit.check.revision,pad+w-139,h+pad+97)
  const {bits,ink}=book.config
  for(let i=0;i<64;i++){
   ctx.fillStyle=hex(bits[i]==='1'?ink:C.paints[book.config.paint].cloth)
   ctx.fillRect(w+pad-112+i%8*14,h+pad+24+(i>>3)*14,13.6,13.6)
  }
  const a=document.createElement('a')
  a.download='海湾明信片-'+kit.check.revision+'.jpg';a.href=out.toDataURL('image/jpeg',.95);a.click()
  resume();toast('明信片已生成 · 保留本机')
 }
 function act(op){
  if(op==='yard'){stop();yard();return}
  if(op==='exit'){stop();return}
  if(op==='pause'){pause();return}
  if(op==='resume'){resume();return}
  if(op==='photo'){photo();return}
  if(op==='shot'){shot();return}
  if(op==='map'){chart();return}
  if(op==='collect'){
   get('readout').textContent=shelf.saveWork(prize())?'图纸已收入本机作品架':'保存失败，请先整理作品架。'
   return
  }
  if(op==='reset'){game.reset();world.chase();resume();return}
  if(op==='continue'){resume();game.visit(-1);return}
  if(/^port[0-4]$/.test(op)){resume();game.visit(+op[4]);return}
  if(op==='again'){
   game.progress=0;game.waypoint=null
   book.routes=book.routes.filter(v=>v.seed!==map.seed);save()
   resume();game.guide();return
  }
  if(op==='light')world.sun()
  if(op==='side')world.side()
  if(op==='chase')world.chase()
  if(op==='anchor'){clear();game.anchor()}
  if(op==='guide'){clear();game.guide()}
  root.focus({preventScroll:true})
 }
 function key(e){
  if(!root||e.altKey||e.ctrlKey||e.metaKey)return
  const down=e.type==='keydown',k=e.code
  if(k==='Tab'&&down){
   const active=screen==='photo'?get('photo'):screen?get('sheet'):get('hud')
   const buttons=[...active.querySelectorAll('button:not(:disabled)')].filter(b=>b.getClientRects().length)
   const n=buttons.indexOf(document.activeElement),i=e.shiftKey?(n<=0?buttons.length-1:n-1):(n+1)%buttons.length
   e.preventDefault();e.stopImmediatePropagation();buttons[i]?.focus();return
  }
  if(!/^(Key[WASDMFPGE]|Arrow(Up|Left|Right|Down)|Space|Escape)$/.test(k))return
  if(k==='Space'&&document.activeElement.tagName==='BUTTON')return
  e.stopImmediatePropagation();e.preventDefault()
  if(!down){held.delete(k);return}
  if(e.repeat)return
  if(k==='Escape'){if(screen)resume();else pause();return}
  if(screen)return
  const ops={KeyM:'map',KeyF:'chase',KeyP:'photo',KeyG:'guide',Space:'anchor'}
  if(ops[k]){act(ops[k]);return}
  held.add(k)
 }
 function pointerDown(e){
  if(screen&&screen!=='photo'||e.button!==0)return
  const wheel=e.target.closest('.sy-stick')
  if(!wheel&&e.target!==world.canvas)return
  e.preventDefault()
  const id=e.pointerId
  ;(wheel||world.canvas).setPointerCapture(id)
  if(wheel){
   const r=wheel.getBoundingClientRect()
   stick={id,left:r.x+r.width/2,top:r.y+r.height/2,span:r.width*.3}
   pointerMove(e)
  }else pointers.set(id,[e.clientX,e.clientY])
 }
 function pointerMove(e){
  if(e.pointerId===stick?.id){
   const u=e.clientX-stick.left,v=e.clientY-stick.top,d=Math.hypot(u,v),r=Math.max(d,stick.span)
   const x=u/r,y=v/r
   stick.steer=Math.abs(x)>.17?x:0;stick.throttle=Math.abs(y)>.12?-y:0
   get('stick').querySelector('i').style.transform='translate('+x*stick.span+'px,'+y*stick.span+'px)'
  }else if(pointers.has(e.pointerId)){
   const [x,y]=pointers.get(e.pointerId)
   if(pointers.size>1){
    const [other]=[...pointers.keys()].filter(id=>id!==e.pointerId),[a,b]=pointers.get(other)
    world.zoom(Math.hypot(a-x,b-y)/Math.max(1,Math.hypot(a-e.clientX,b-e.clientY)))
   }else world.look(e.clientX-x,e.clientY-y)
   pointers.set(e.pointerId,[e.clientX,e.clientY])
  }
 }
 function lift(e){
  pointers.delete(e.pointerId)
  if(stick?.id!==e.pointerId)return
  stick=null;get('stick').querySelector('i').style.transform='none'
 }
 function frame(t){
  if(!root)return
  const dt=clamp((t-last)*.001,0,.25);last=t
  if((!screen||screen==='photo')&&!document.hidden){
   if(!screen){
    carry+=dt
    const key=(a,b)=>Number(held.has(a)||held.has(b))
    const steer=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+(stick?.steer||0)
    const throttle=key('KeyW','ArrowUp')-key('KeyS','ArrowDown')+(stick?.throttle||0)
    while(carry>=C.DT&&!screen){
     game.step({steer,throttle});carry-=C.DT
    }
   }
   const marker=world.update(dt)
   if(!screen)updateHUD(marker)
  }
  raf=requestAnimationFrame(frame)
 }
 function launch(){
  region=where?.()||{}
  map=C.bay(region)
  game=C.voyage(map,kit.config,book.routes.find(v=>v.seed===map.seed)?.progress||0,event)
  oldFocus=document.activeElement
  root=document.createElement('div')
  root.id='sailBay';root.tabIndex=-1;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','造船出海')
  root.innerHTML=bayUI()
  document.body.classList.add('sail-open');document.body.append(root)
  group=new AbortController()
  const listen=(el,k,fn,options={})=>el.addEventListener(k,fn,{...options,signal:group.signal})
  function resize(){
   touch=innerWidth<=810||navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches
   root.classList.toggle('touch',touch);world.update(0)
  }
  try{
   world=U.sea(get('water'),game,kit,player.avatar)
   last=performance.now();carry=until=0;screen=''
   root.focus({preventScroll:true})
   resize();updateHUD(world.update(0))
   listen(root,'click',e=>{e.stopPropagation();const el=e.target.closest('[data-sail]');if(el)act(el.dataset.sail)})
   listen(root,'pointerdown',pointerDown)
   listen(root,'pointermove',pointerMove)
   for(const k of ['pointerup','pointercancel','lostpointercapture'])listen(root,k,lift)
   listen(world.canvas,'wheel',e=>{e.preventDefault();world.zoom(Math.exp(clamp(e.deltaY,-200,200)*.001))},{passive:false})
   for(const event of ['keydown','keyup'])listen(window,event,key,{capture:true})
   listen(window,'resize',resize)
   listen(window,'blur',pause)
   listen(document,'visibilitychange',()=>{if(document.hidden)pause()})
   listen(world.canvas,'webglcontextlost',()=>{stop();notice('画面已中断，已回到街道。')})
   raf=requestAnimationFrame(frame)
  }catch(error){stop();notice('海湾暂时无法显示，已回到街上。');console.error(error)}
 }
 function stop(){
  if(!root)return
  cancelAnimationFrame(raf);group.abort();clear()
  world?.dispose();root.remove();document.body.classList.remove('sail-open')
  root=world=game=map=group=region=null
  if(oldFocus?.isConnected)oldFocus.focus({preventScroll:true})
  oldFocus=null
  options.game?.stop()
 }
 return {open,calls:{sail:open},get active(){return !!root},exit:stop}
}
})()
