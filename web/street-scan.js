// One local image session. No photograph or coordinates are written to
// storage. Only reviewed item counts cross the explicit commit boundary.
;(function(){
'use strict'
const S=window.StreetScanCore
const pi=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function canvas(w,h){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el
}
// Draw an original practice tray. Detection sees just the same image data
// as the camera path. The only preset is the reference pitch of this drawing.
function example(dark){
 const el=canvas(960,540),ctx=el.getContext('2d',{willReadFrequently:true})
 const fill=ctx.createLinearGradient(0,0,950,530)
 fill.addColorStop(0,dark?'#303745':'#fffdfa');fill.addColorStop(1,dark?'#161c25':'#eceff2')
 ctx.fillStyle=fill;ctx.fillRect(0,0,960,540)
 function draw(x,y,w,h,angle,color,studs=true){
   const len=w*62-2,side=h*62-2,a=-len/2,b=-side/2
   ctx.save();ctx.translate(x,y);ctx.rotate(angle*pi/180)
   const rgb=parseInt(LIB.e.colors[color].hex.slice(1),16)
   const shade=(k,light=0)=>'rgb('+[16,8,0].map(i=>Math.round((rgb>>i&255)*k+light)).join(',')+')'
   function round(y,fill){ctx.beginPath();ctx.roundRect(a,b+y,len,side,5);ctx.fillStyle=fill;ctx.fill()}
   function disk(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,pi*2);ctx.fillStyle=fill;ctx.fill()}
   ctx.shadowColor='rgba(14,25,38,.2)';ctx.shadowBlur=9;ctx.shadowOffsetX=4;ctx.shadowOffsetY=6
   round(2,shade(.68));ctx.shadowColor='transparent'
   const top=ctx.createLinearGradient(a,b,-a,-b)
   top.addColorStop(0,shade(.94,17));top.addColorStop(.6,shade(1));top.addColorStop(1,shade(.95))
   round(0,top)
   ctx.strokeStyle=shade(.72);ctx.lineWidth=1.3;ctx.stroke()
   if(studs)for(let i=0;i<w;i++)for(let j=0;j<h;j++){
     const cx=(i-(w-1)/2)*62,cy=(j-(h-1)/2)*62
     disk(cx+2,cy+3,20,'#15243826');disk(cx,cy+2,18.7,shade(.65))
     disk(cx,cy-1,18.4,shade(.98,5))
     ctx.beginPath();ctx.arc(cx,cy-1,17.6,pi,pi*1.66);ctx.lineWidth=2;ctx.strokeStyle='#ffffff63';ctx.stroke()
   }
   ctx.restore()
 }
 draw(195,137,4,2,-12,4)
 draw(521,94,4,1,12,14,false)
 draw(808,139,2,2,23,1)
 draw(211,387,3,2,28,2)
 draw(486,320,2,1,67,25)
 draw(751,397,4,2,-14,322)
 draw(418,461,1,1,-4,29,false)
 return el
}
function scalePage(){
 const line='<svg width="102mm" height="18mm" viewBox="0 0 102 18" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="两端中心距离 80 毫米">'+
   '<path d="M11 9H91 M11 7V11 M91 7V11" stroke="#222" stroke-width=".3" fill="none"/>'+
   [11,91].map(x=>'<circle cx="'+x+'" cy="9" r="1.5" fill="none" stroke="#222" stroke-width=".3"/>').join('')+'</svg>'
 const style='@page{size:A4;margin:15mm}*{box-sizing:border-box}body{max-width:170mm;margin:0 auto;color:#15293b;font:14px/1.7 system-ui,sans-serif}'+
   'h1{font-size:24px}section{margin:11mm 0;break-inside:avoid}svg{display:block;outline:.18mm dashed #888;margin:3mm 1mm}small{color:#446378}'+
   '@media print{.hint{display:none}}'
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>拍照盘点台 · 80 mm 校准条</title><style>'+style+'</style><body>'+
   '<h1>拍照盘点台 · 80 mm 校准条</h1><p class="hint">请用浏览器的打印功能。建议 A4 纵向，实际大小或 100%，关闭适合页面。</p>'+
   '<ol><li>沿虚线裁下一条，剪掉虚线。用实体尺复核两端十字中心的实际距离。</li>'+
   '<li>将纸条平放在散件旁，四角留白。尽可能让纸条与积木上表面等高，镜头正对桌面。</li>'+
   '<li>在盘点台选「毫米尺」，标记两端十字中心，填实测长度。若纸条也被框选，请剔除。</li></ol>'+
   '<p>设计中心距为 80 毫米。打印或复印可能缩放，请以实体尺实测为准。仅供辅助估算。</p>'+
   [1,2,3].map(i=>'<section><small>备用条 '+i+'　·　两端中心距离 80 mm</small>'+line+'</section>').join('')+'</body></html>'
}
window.streetScan=function({show,notice,icon,esc,brick,cleanup,back,home,commit,saveCSV}){
 const C=S.catalog(B,LIB),$=s=>document.querySelector(s)
 const ico=name=>name?icon(name):''
 const btn=(key,text,i='',cls='',attrs='')=>'<button type="button" class="'+cls+'" data-scan="'+key+'" '+attrs+'>'+ico(i)+text+'</button>'
 const fmt=n=>n.toFixed(1),chip=color=>'<i style="background:'+LIB.e.colors[color].hex+'"></i>'
 const label=t=>({Brick:'厚砖',Plate:'薄板',Tile:'光面板'})[t]
 const dimension=k=>k.replace('x',' × ')
 let token=0,source=null,im=null,demo=false,base=null,info=null,rows=[],focus=0,removed=null,mode='inspect',points=[],pitch=null,unit='stud',length='3'
 let options={mode:'auto',threshold:44},pending=null,editor=null,drag=null,guard=null,saved=false
 const item=()=>rows[focus],checked=()=>rows.filter(r=>r.confirmed).length
 function alert(text){
   const box=$('#scError')
   if(box){box.textContent=text||'';box.hidden=!text}
   else if(text)notice(text)
 }
 function run(fn){
   try{const value=fn();if(value?.then)value.catch(e=>alert(e.message))}
   catch(e){alert(e.message)}
 }
 function mount(content,foot){
   show('拍照盘点台','<section class="sc" id="sc">'+content+'</section>',
     '<div class="scFoot" id="scFoot"><p role="alert" id="scError" hidden></p><div id="scKeys">'+foot+'</div></div>',true)
   const id=++token
   const click=e=>{
     const button=e.target.closest('[data-scan]')
     if(!button||button.disabled||id!==token)return
     const [key,n]=button.dataset.scan.split(':')
     alert('')
     run(()=>action(key,n))
   }
   $('#sc').onclick=$('#scFoot').onclick=click
   cleanup(()=>{if(id===token)token++;drag=null})
 }
 function landing(){
   im=source=info=editor=removed=guard=null;rows=[];mode='landing';saved=false
   const body='<div class="scWelcome"><div><span>家庭零件箱</span><h3>摊开散件，拍一张</h3><p>先找出桌面上的矩形，再逐块认颜色、点数和类型。</p></div><canvas id="scTray" width="960" height="540" aria-label="原创七件平铺练习图"></canvas></div>'+
    '<div class="scStart">'+btn('camera','拍一张','camera','primary')+btn('choose','选本机照片','upload','')+'</div>'+
    '<div class="scTips"><div><b>俯拍 · 单层</b><p>厚砖、薄板、光面板正面朝上，彼此至少隔一格，画面四角留空。</p></div>'+
    '<div><b>底色要有反差</b><p>浅件放深底，深件放浅底。用素色哑光垫，避开阴影与反光。</p></div>'+
    '<div><b>准备参照</b><p>放一排已知凸点或同平面的毫米尺。镜头正对桌面，拍完点两下校准。</p></div></div>'+
    '<div class="scPractice"><div><b>先玩练习盘</b><small>7 件 · 不写入库存</small></div>'+btn('light','浅底','','scTiny')+btn('dark','深底','','scTiny')+'</div>'+
    '<p>只在浏览器里处理 JPEG、PNG 或 WebP，最大 20 MB。关闭后不保存图片。俯视图不能判定高度、底部模具、准确色号或真伪。每件都要由你核准。</p>'+
    '<details><summary>只有光面板，怎样确定尺寸？</summary><p>可放一把毫米尺，或打印标距 80 毫米的校准条。打印后先用实体尺复查，再按实测值标定。</p>'+btn('ruler','打开校准条打印页','printer','scTiny')+'</details>'
   mount(body,btn('back','家庭零件箱','chevron-left')+btn('light','体验拍照盘点','scan','primary'))
   $('#scTray').getContext('2d').drawImage(example(false),0,0)
 }
 function select(camera){
   const pick=document.createElement('input'),id=token
   pick.type='file';pick.accept='image/jpeg,image/png,image/webp'
   if(camera)pick.setAttribute('capture','environment')
   pick.onchange=async()=>{
     const file=pick.files[0]
     if(!file||token!==id)return
     alert('正在本机读取图片…')
     try{
       const src=await PhotoInput.read(file)
       if(token===id)load(src,false)
     }catch(e){if(token===id)alert(e.message||'图片无法读取，请换一张清晰照片。')}
   }
   pick.click()
 }
 function load(src,sample){
   const a=src.getContext('2d',{willReadFrequently:true}).getImageData(0,0,src.width,src.height)
   const settings={mode:'auto',threshold:44}
   const candidate=S.detect(a,settings)
   source=src;im=a;demo=sample;base=sample?null:home()
   options=settings;pitch=sample?62:null;points=[];unit='stud';length='3';saved=false
   applyDetection(candidate)
   work()
 }
 function propose(box){
   const rgb=S.sample(im,box),matches=S.nearest(rgb,C.colors),m=S.measure(box,pitch)
   const size=m&&C.sizes.includes(m.key)?m.key:''
   return {box,rgb,m,matches,size,id:'',color:matches[0].color,element:'',confirmed:false}
 }
 function applyDetection(candidate){
   info=candidate;focus=0;removed=editor=guard=null
   rows=info.boxes.map(propose)
   mode=pitch?'inspect':'scale'
 }
 function work(){
   const body='<div class="scBar"><div><b id="scTitle"></b><small id="scCount"></small></div>'+btn('change','换图','','scTiny')+btn('settings','分离设置','settings-2','scTiny')+'</div>'+
    '<div class="scBoard"><canvas id="scImage" tabindex="0" aria-label="俯视盘点图，可点选候选框、校准或补框"></canvas></div>'+
    '<div id="scTool"></div><div id="scDetails"></div>'
   mount(body,'')
   const board=$('#scImage')
   const k=clamp(Math.min(680/im.width,420/im.height),1,3)
   board.width=Math.round(im.width*k);board.height=Math.round(im.height*k)
   board.style.maxWidth=Math.round(292*im.width/im.height)+'px'
   board.onpointerdown=start
   board.onpointermove=move
   board.onpointerup=end
   board.onpointercancel=()=>{drag=null;draw()}
   board.onkeydown=e=>{
     if(mode!=='inspect'||!rows.length||!['ArrowLeft','ArrowRight'].includes(e.key))return
     e.preventDefault();step(e.key==='ArrowLeft'?-1:1)
   }
   refresh()
 }
 function draw(){
   const canvas=$('#scImage')
   if(!canvas)return
   const ctx=canvas.getContext('2d'),sw=im.width,sh=im.height,ratio=sw/Math.max(160,canvas.getBoundingClientRect().width)
   ctx.setTransform(canvas.width/sw,0,0,canvas.height/sh,0,0);ctx.drawImage(source,0,0)
   function path(corners){
     ctx.beginPath();corners.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath()
   }
   function dot(x,y,color,r=5){
     ctx.beginPath();ctx.arc(x,y,r*ratio,0,2*pi)
     ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.3*ratio;ctx.stroke()
   }
   function number(x,y,n,color){
     const z=10*ratio
     x=clamp(x,z,sw-z);y=clamp(y,z,sh-z)
     dot(x,y,color,9.5)
     ctx.font='700 '+(11*ratio)+'px system-ui';ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(n,x,y)
   }
   function outline(b,color,active){
     const corners=S.vertices(b)
     path(corners);ctx.lineWidth=(active?4.8:3.2)*ratio;ctx.strokeStyle='#1226379e';ctx.stroke()
     path(corners);ctx.strokeStyle=color;ctx.lineWidth=(active?2.8:1.7)*ratio;ctx.stroke()
     return corners.reduce((first,p)=>p.y<first.y?p:first)
   }
   if(mode!=='scale'){
     for(let i=0;i<rows.length;i++){
       const r=rows[i],active=i===focus&&mode!=='draw'&&!editor?.add
       const box=active&&editor?editor:r.box
       const p=outline(box,active?'#ffd34c':r.confirmed?'#45e6ad':'#d8efff',active)
       number(p.x,p.y,i+1,active?'#8b540c':r.confirmed?'#056348':'#145885')
     }
     if(mode==='edit'&&editor?.add){
       const p=outline(editor,'#ffd34c',true)
       number(p.x,p.y,rows.length+1,'#8b540c')
     }
   }
   if(mode==='draw'&&drag){
     const b=drawn(drag.from,drag.to)
     if(b)outline(b,'#ffd34c',true)
   }
   if(mode==='scale'){
     const ps=drag?[drag.from,drag.to]:points
     if(ps.length>1){
       ctx.beginPath();ctx.moveTo(ps[0].x,ps[0].y);ctx.lineTo(ps[1].x,ps[1].y)
       ctx.strokeStyle='#142c43';ctx.lineWidth=4*ratio;ctx.stroke();ctx.strokeStyle='#ffd03e';ctx.lineWidth=2*ratio;ctx.stroke()
     }
     ps.forEach((p,i)=>dot(p.x,p.y,i?'#e9582f':'#1267c5',5))
     if(drag){
       const p=drag.to,r=Math.min(ratio*37,sw*.19,sh*.23),size=r/2.75
       const x=p.x<sw*.5?sw-r*1.2:r*1.2,y=r*1.2
       ctx.save()
       ctx.beginPath();ctx.arc(x,y,r,0,pi*2);ctx.fillStyle='#172734';ctx.fill();ctx.clip()
       ctx.drawImage(source,p.x-size,p.y-size,size*2,size*2,x-r,y-r,r*2,r*2)
       ctx.beginPath()
       ctx.moveTo(x-r*.5,y);ctx.lineTo(x+r*.5,y);ctx.moveTo(x,y-r*.5);ctx.lineTo(x,y+r*.5)
       ctx.strokeStyle='#0f3552';ctx.lineWidth=3*ratio;ctx.stroke()
       ctx.strokeStyle='white';ctx.lineWidth=ratio;ctx.stroke()
       ctx.restore()
       ctx.beginPath();ctx.arc(x,y,r,0,pi*2);ctx.strokeStyle='white';ctx.lineWidth=2*ratio;ctx.stroke()
     }
   }
 }
 function pixel(e){
   const r=e.currentTarget.getBoundingClientRect()
   return {x:clamp((e.clientX-r.left)*im.width/r.width,0,im.width),y:clamp((e.clientY-r.top)*im.height/r.height,0,im.height)}
 }
 function drawn(a,b){
   if(Math.min(Math.abs(a.x-b.x),Math.abs(a.y-b.y))<6)return null
   return S.rect({x:(a.x+b.x)/2,y:(a.y+b.y)/2,long:Math.abs(a.x-b.x),short:Math.abs(a.y-b.y),angle:0,manual:true,fill:1,add:true})
 }
 function start(e){
   if(drag||e.button!==0||!['scale','draw','edit','inspect'].includes(mode))return
   e.preventDefault();alert('')
   const p=pixel(e)
   if(mode==='inspect'){
     const hit=rows.map((r,i)=>({r,i,d:Math.hypot(p.x-r.box.x,p.y-r.box.y)})).filter(({r})=>S.contains(r.box,p,2)).sort((a,b)=>a.d-b.d)[0]
     if(hit){focus=hit.i;refresh()}
     return
   }
   drag={from:p,to:p,old:editor&&{...editor},id:e.pointerId}
   e.currentTarget.setPointerCapture(e.pointerId)
   if(mode==='scale')draw()
 }
 function move(e){
   if(!drag||drag.id!==e.pointerId)return
   drag.to=pixel(e)
   if(mode==='edit'){
     editor.x=clamp(drag.old.x+drag.to.x-drag.from.x,0,im.width)
     editor.y=clamp(drag.old.y+drag.to.y-drag.from.y,0,im.height)
   }
   draw()
 }
 function end(e){
   if(!drag||drag.id!==e.pointerId)return
   move(e)
   const {from,to}=drag;drag=null
   if(mode==='draw'){
     const b=drawn(from,to)
     if(!b)return alert('从一个角拖到对角，框住单块积木。')
     editor=b;mode='edit';refresh()
   }else if(mode==='scale'){
     if(Math.hypot(to.x-from.x,to.y-from.y)>=20)points=[from,to]
     else points=points.length===1?[points[0],to]:[to]
     scaleNote();draw()
   }
 }
 function step(by){
   focus=(focus+by+rows.length)%rows.length;editor=null;mode='inspect';refresh()
 }
 function scaleNote(){
   const value=$('#scScale')
   if(!value)return
   let text=points.length?'再点终点。':'点起点，再点终点，或直接从起点拖到终点。'
   let ok=false
   if(points.length===2){
     try{text='每格约 '+fmt(S.scale(points[0],points[1],Number(length),unit))+' 像素，确认后按此估算长宽。';ok=true}
     catch(e){text=e.message}
   }
   value.textContent=text;$('#scSet').disabled=!ok
 }
 function configScale(){
   const select='<label>参照方式<select id="scUnit"><option value="stud">凸点中心</option><option value="mm">毫米尺</option></select></label>'
   const count='<label id="scLabel"><span>'+(unit==='stud'?'相隔几格':'距离 / 毫米')+'</span><input id="scLength" type="number" min="1" max="2000" inputmode="decimal" value="'+esc(length)+'"></label>'
   return '<div class="scCard"><div class="scBetween"><b>在照片上标两点</b>'+btn('clear','重选','','scTiny')+'</div><div class="scGrid">'+select+count+'</div>'+
     '<p>'+(unit==='stud'?'选同一排凸点的首尾中心。4 个凸点之间有 3 格。两点尽量隔得远一些。':'点选标尺上两条刻线的位置，填写相隔的毫米数。标尺和积木尽量在同一平面。')+'</p>'+
     '<b id="scScale"></b>'+(checked()?'<p class="scWarn">重新校准会重置所有已选类型、颜色和核准状态，保留框的位置。</p>':'')+'</div>'
 }
 function editBox(){
   function slide(name,id,value,min,max){
     return '<label>'+name+'<input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="1" value="'+Math.round(value)+'"><b id="'+id+'Value">'+Math.round(value)+'</b></label>'
   }
   const max=Math.ceil(Math.hypot(im.width,im.height))
   return '<div class="scCard scEdit"><b>拖动照片移动框，调节长边、短边或角度</b>'+
     slide('角度 °','scAngle',editor.angle,-90,90)+slide('长边 px','scLong',editor.long,6,max)+slide('短边 px','scShort',editor.short,6,max)+
     '<p>让边线贴住积木外沿，排除投影。保存后需重新核对这一件。</p></div>'
 }
 function tools(){
   const badge=demo?'练习盘':'本机照片'
   $('#scTitle').textContent=badge+' · '+(pitch?fmt(pitch)+' px/格':'请先校准')
   $('#scCount').textContent='已核准 '+checked()+' / '+rows.length+' 件'+(demo?' · 不入箱':'')
   const optional=rows.length?btn('edit','调框','','scTiny')+btn('remove','剔除','','scTiny'):''
   return '<div class="scTools">'+btn('scale','校准','','scTiny')+btn('draw','补框','plus','scTiny')+optional+
     (removed?btn('restore','撤销剔除','','scTiny'):'')+'</div>'
 }
 function diagnostics(){
   const warn=[]
   if(info.background.warnings)warn.push('四角底色有差异')
   if(info.cut)warn.push('忽略贴边或超大区域 '+info.cut+' 个')
   if(info.rejected)warn.push('过滤异形或细小区域 '+info.rejected+' 个')
   if(info.overflow)warn.push('画面过密，最多展示 '+S.limit+' 件，请分批拍摄')
   return warn.length?'<p class="scWarn">'+warn.join('。')+'。请复查漏件。</p>':''
 }
 function settings(){
   const pick=(v,n)=>'<option value="'+v+'" '+(options.mode===v?'selected':'')+'>'+n+'</option>'
   return '<div class="scCard"><b>重新分离桌面上的积木</b><div class="scGrid"><label>背景<select id="scMode">'+
     pick('auto','自动 · 当前'+(info.background.mode==='light'?'浅底':'深底'))+pick('light','浅色背景')+pick('dark','深色背景')+'</select></label>'+
     '<label>分离阈值 <b id="scGap">'+options.threshold+'</b><input id="scThreshold" type="range" min="18" max="114" value="'+options.threshold+'"></label></div>'+
     '<p>漏掉积木时降低阈值。背景和投影被框住时提高阈值。相邻、遮挡、透明和同色积木请分开重拍。</p>'+diagnostics()+
     '<p class="scWarn">重新识别会清除手动框和全部核准，保留已校准的格距。</p></div>'
 }
 function types(row){
   return '<div class="scFamilies">'+['Brick','Plate','Tile'].map(f=>{
     const t=C.types(row.size).find(t=>t.family===f)
     return btn('type:'+(t?.id||''),label(f),'','scFamily','aria-pressed="'+(!!t&&row.id===t.id)+'" '+(!t?'disabled':''))
   }).join('')+'</div>'
 }
 function inspect(){
   if(!rows.length)return '<div class="scCard"><b>还没有框。</b><p>可以点「补框」手动画出矩形，或在「分离设置」里更换底色和阈值。</p>'+diagnostics()+'</div>'
   const row=item(),m=row.m,b=row.box
   const options=C.sizes.map(k=>'<option value="'+k+'" '+(k===row.size?'selected':'')+'>'+dimension(k)+'</option>').join('')
   const shape='<label>规格 · 格<select aria-label="确认长度和宽度" id="scSize"><option value="">请选择</option>'+options+'</select></label>'
   const notes=[]
   if(!m||!C.sizes.includes(m.key))notes.push('估算尺寸不在 38 款内，先核对规格，别用相近件代替。')
   else if(m.weak)notes.push('边缘或点距偏差大，请调整框并核对尺寸。')
   if(Math.abs(row.matches[1].dist-row.matches[0].dist)<6||row.matches[0].dist>35)notes.push('色差难判断，请以实物为准。')
   if(S.repeated(b,rows.map(r=>r.box)))notes.push('这个框与其他框重叠，需调整或剔除。')
   const colors=row.matches.slice(0,3).map(({color})=>btn('color:'+color,chip(color)+B.colors[color],'','scChoice','aria-pressed="'+(row.color===color)+'"')).join('')
   const choices='<select aria-label="所有颜色" id="scColor">'+C.colors.map(({color})=>'<option value="'+color+'" '+(color===row.color?'selected':'')+'>'+B.colors[color]+'</option>').join('')+'</select>'
   const ids=row.id?B.ids(row.id,row.color):[]
   const id=ids.length?'<label>候选元素号<select id="scElement"><option value="">请选择准确编号</option>'+ids.map(k=>'<option value="'+k+'" '+(k===row.element?'selected':'')+'>'+k+' · 设计 '+LIB.e.designs[k]+'</option>').join('')+'</select></label>':
     '<div class="scHelp">'+(row.id?'这个颜色与款式没有对应元素号。请核对实物，无法确定时剔除。':'请分别确认类型和颜色。')+'</div>'
   const go=btn('prev','','chevron-left','scTiny','aria-label="上一件"')+btn('next','','chevron-right','scTiny','aria-label="下一件"')
   return '<div class="scCard scCurrent"><div class="scBetween"><b>第 '+(focus+1)+' 件 · '+(row.confirmed?'已核准':'待核对')+'</b><div class="scNav">'+go+'</div></div>'+
     '<div class="scMeasured"><canvas id="scCrop" width="240" height="126" aria-label="选中积木局部"></canvas><div><b>'+fmt(m.width)+' × '+fmt(m.length)+' 格</b><small>'+(b.manual?'手动':'估算')+' · '+Math.round(b.angle)+'°</small></div>'+shape+'</div>'+
     (notes.length?'<p class="scWarn">'+notes.join(' ')+'</p>':'')+types(row)+'<div class="scColors">'+colors+choices+'</div>'+
     '<div class="scIdentity"><div class="scPiece">'+(row.id&&ids.length?brick(B.types[row.id],row.color):ico('box'))+'</div>'+id+'</div>'+
     '<small>颜色按画面近似排序。点数与高度请看实物。一个框计一件，核对无误再确认。</small></div>'+
     diagnostics()+'<details><summary>核对提示</summary><p>厚砖约 3 层板高，薄板约 1 层，光面板顶部平滑无凸点。俯视图无法区分不同高度、底部模具或真伪。候选编号来自颜色和款式目录，不是从图像读出的编号。无法确定的件请剔除，之后按元素号手动清点。</p></details>'
 }
 function crop(){
   const el=$('#scCrop')
   if(!el||!item())return
   const b=item().box,g=el.getContext('2d'),f=Math.min(el.width/(b.long+2),el.height/(b.short+2))*.9
   g.translate(el.width/2,el.height/2);g.scale(f,f);g.rotate(-b.angle*pi/180);g.drawImage(source,-b.x,-b.y)
 }
 function refresh(){
   const key=$('#scKeys'),bottom=$('#scDetails'),cancel=btn('cancel','返回','chevron-left')
   const block=$('#scTool');block.innerHTML=tools()
   block.hidden=mode!=='inspect'
   $('#scImage').className='scMode-'+mode
   if(mode==='scale'){
     bottom.innerHTML=configScale()
     key.innerHTML=(pitch?cancel:btn('change','换图','chevron-left'))+btn('set','确认格距','check','primary','id="scSet"')
     $('#scUnit').value=unit
     $('#scUnit').onchange=e=>{unit=e.target.value;length=unit==='mm'?'80':'3';refresh()}
     $('#scLength').oninput=e=>{length=e.target.value;scaleNote()}
     scaleNote()
   }else if(mode==='settings'){
     bottom.innerHTML=settings()
     $('#scThreshold').oninput=e=>{$('#scGap').textContent=e.target.value}
     key.innerHTML=cancel+btn('rescan','清空框并重新识别','scan','primary')
   }else if(mode==='draw'){
     bottom.innerHTML='<div class="scCard"><b>在图上拖一个矩形</b><p>从积木的一角拖到对角。框好后可移动、调大小和旋转角度。</p></div>'
     key.innerHTML=cancel
   }else if(mode==='edit'){
     bottom.innerHTML=editBox()
     for(const [k,name] of [['angle','scAngle'],['long','scLong'],['short','scShort']]){
       $('#'+name).oninput=e=>{editor[k]=Number(e.target.value);$('#'+name+'Value').textContent=e.target.value;draw()}
     }
     key.innerHTML=cancel+btn('applyBox','保存框','check','primary')
   }else if(mode==='guard'){
     bottom.innerHTML='<div class="scCard"><b>离开这次盘点？</b><p>当前照片、框选和未合并的核准记录会清空。本机零件箱保持原样。</p></div>'
     key.innerHTML=cancel+btn('discard','确定离开','','primary')
   }else{
     bottom.innerHTML=inspect()
     if(rows.length){
       $('#scSize').onchange=e=>change({size:e.target.value,id:''})
       $('#scColor').onchange=e=>change({color:Number(e.target.value)})
       const element=$('#scElement')
       if(element)element.onchange=e=>change({element:e.target.value},true)
       crop()
     }
     const done=!!rows.length&&checked()===rows.length
     key.innerHTML=btn('back','返回','chevron-left')+
       (rows.length&&!done?(item().confirmed?btn('skip','下一件','','primary'):btn('confirm','确认这件','check','primary')):'')+
       btn('review',demo?'核对练习':'核对入箱','',''+(done?'primary':''),done?'':'disabled')
   }
   draw()
 }
 function change(values,element=false){
   const r=item()
   Object.assign(r,values,{confirmed:false})
   if(!element){
     const ids=r.id?B.ids(r.id,r.color):[]
     r.element=ids.length===1?ids[0]:''
   }
   refresh()
 }
 function next(){
   for(let n=1;n<=rows.length;n++){
     const i=(focus+n)%rows.length
     if(!rows[i].confirmed){focus=i;break}
   }
   refresh()
 }
 function review(){
   if(!pitch||!rows.length||rows.some(r=>!r.confirmed))throw Error('请逐件确认，或剔除无法判断的框。')
   if(rows.some(r=>!S.inside(r.box,im.width,im.height)))throw Error('有框超出画面，请调整。')
   const counts=S.inventory(rows,C),entries=Object.entries(counts)
   const list=entries.map(([k,n])=>{
     const item=rows.find(r=>r.element===k)
     const type=B.types[item.id]
     return '<div class="scEntry"><div class="scPiece">'+brick(type,item.color)+'</div><div><b>'+B.colors[item.color]+' '+label(type.family)+' '+dimension(item.size)+'</b><small>'+k+' · 设计 '+LIB.e.designs[k]+'</small></div>'+
       '<div><b>+'+n+' 件</b>'+(demo?'':'<small>'+(base[k]||0)+' → '+((base[k]||0)+n)+'</small>')+'</div></div>'
   }).join('')
   const intro=demo?'练习结束 · 不写入家庭零件箱':'只在本机增加数量，不覆盖原清单'
   const top='<div class="scSummary"><small>'+intro+'</small><strong>'+entries.length+' 种 · '+rows.length+' 件</strong></div>'
   const note=demo?'<p>这是一张原创练习图。即使完成全部核对，也不会写入库存。可换成自己的照片继续。</p>':
     '<label class="scAgree"><input type="checkbox" id="scAgree">我已核对实物、颜色和元素号，这批散件此前没有计入我的零件箱。</label>'+
     '<p>仅保存上面的元素号和数量，不保存照片或框。若有不确定的件，请返回修改或剔除。</p>'
   mode='review';pending=counts
   const right=demo?btn('restart','拍自己的积木','camera','primary'):
     btn('csv','本批 CSV','download')+btn('merge','合并 '+rows.length+' 件','check','primary','id="scMerge" disabled')
   mount(top+note+list,btn('resume','返回修改','chevron-left')+right)
   if(!demo)$('#scAgree').onchange=e=>{$('#scMerge').disabled=!e.target.checked}
 }
 function action(key,n){
   if(key==='ruler'){
     const w=window.open('','_blank')
     if(!w)return alert('请允许浏览器打开校准条页面。')
     w.opener=null;w.document.open();w.document.write(scalePage());w.document.close();return
   }
   if(key==='camera'||key==='choose')return select(key==='camera')
   if(key==='light'||key==='dark')return load(example(key==='dark'),true)
   if(key==='back'||key==='change'){
     if(mode!=='landing'&&(checked()||rows.some(r=>r.box.manual))){guard=key;mode='guard';editor=null;return refresh()}
     return key==='back'?back():landing()
   }
   if(key==='discard')return guard==='back'?back():landing()
   if(key==='restart')return landing()
   if(key==='resume'){mode='inspect';return work()}
   if(key==='settings'){editor=null;mode='settings';return refresh()}
   if(key==='rescan'){
     options={mode:$('#scMode').value,threshold:Number($('#scThreshold').value)}
     applyDetection(S.detect(im,options));return refresh()
   }
   if(key==='cancel'){editor=null;mode=pitch?'inspect':'scale';return refresh()}
   if(key==='scale'){mode='scale';points=[];return refresh()}
   if(key==='clear'){points=[];scaleNote();return draw()}
   if(key==='set'){
     pitch=S.scale(points[0],points[1],Number(length),unit)
     rows=rows.map(r=>propose(r.box));removed=null;mode='inspect';return refresh()
   }
   if(key==='draw'){
     if(rows.length>=S.limit)throw Error('当前最多 60 件，请分批拍摄。')
     mode='draw';return refresh()
   }
   if(key==='edit'){editor={...item().box,add:false};mode='edit';return refresh()}
   if(key==='applyBox'){
     const {add,...box}=S.rect({...editor,manual:true,fill:1})
     if(!S.inside(box,im.width,im.height))throw Error('请将边框移回照片内。')
     if(!add)rows[focus]=propose(box)
     else{focus=rows.length;rows.push(propose(box))}
     mode='inspect';editor=null;return refresh()
   }
   if(key==='remove'){
     removed={index:focus,row:rows.splice(focus,1)[0]}
     focus=Math.max(0,Math.min(focus,rows.length-1));return refresh()
   }
   if(key==='restore'){
     if(rows.length>=S.limit)throw Error('当前最多 60 件。')
     focus=Math.min(removed.index,rows.length);rows.splice(focus,0,removed.row);removed=null;return refresh()
   }
   if(key==='next'||key==='prev')return step(key==='next'?1:-1)
   if(key==='skip')return next()
   if(key==='color')return change({color:Number(n)})
   if(key==='type')return change({id:n})
   if(key==='confirm'){
     C.check(item())
     if(!S.inside(item().box,im.width,im.height)||S.repeated(item().box,rows.map(r=>r.box)))throw Error('有框重叠或超出照片，请检查并调整。')
     item().confirmed=true;next();return
   }
   if(key==='review')return review()
   if(key==='csv'&&!demo&&mode==='review')return saveCSV(pending)
   if(key==='merge'&&!saved&&!demo&&mode==='review'&&$('#scAgree')?.checked){
     const entries=S.inventory(rows,C,demo)
     if(JSON.stringify(entries)!==JSON.stringify(pending))throw Error('清单有变化，请重新核对。')
     if(commit(base,entries)){saved=true;source=im=base=info=null;rows=[];back()}
   }
 }
 landing()
}
})()
