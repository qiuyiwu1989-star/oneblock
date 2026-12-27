// Desktop try-on. File handles, decoded pixels and calibration points are
// scoped to this open dialog. They never enter the work, API or street state.
;(function(){
'use strict'
const C=StreetTryOnCore
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const btn=(key,title,cls='',props='')=>'<button type="button" data-try="'+key+'" class="'+cls+'" '+props+'>'+title+'</button>'
const arrow=(key,mark,title)=>btn(key,mark,'toArrow','title="'+title+'" aria-label="'+title+'"')
const fmt=n=>Number(n.toFixed(1)).toString()
const turnValue=a=>a===180?180:Math.round((a+540)%360-180)
const localTip='照片仅在本机处理，关闭后清除。请勿把私人信息拍入分享图。'
function view(icon){
 return '<section id="toDesk">'+
  '<div class="toStage"><div class="toTop">'+
   '<div class="toSource"><b id="toSource"></b><small id="toPaper"></small></div>'+
   '<div class="toActions">'+btn('sample','用样例')+btn('photo',icon('upload')+'选桌面照片','toPick')+
   '<input type="file" hidden id="toFile" accept="image/jpeg,image/png,image/webp"></div></div>'+
   '<div id="toFrame"><div id="toBoard"><canvas id="toBase" aria-hidden="true"></canvas>'+
    '<canvas id="toInk" tabindex="0" aria-label="桌面照片。拖动作品，或按方向键移动。"></canvas></div>'+
    '<div id="toFeedback" role="status" aria-live="polite" hidden></div>'+
    '<div id="toWait" role="status">正在布置书桌…</div></div>'+
   '<div class="toTools"><p id="toTip"></p>'+
    '<div class="toActions" id="toTools">'+btn('ruler',icon('ruler')+'尺寸线','','aria-pressed="false"')+
     btn('restore',icon('rotate-ccw')+'复位')+'</div>'+
    '<div class="toActions" id="toUndo" hidden>'+btn('undo',icon('undo-2')+'撤回')+btn('clear','重选')+'</div></div>'+
  '</div>'+
  '<aside class="toSide">'+
   '<div id="toItem"><div class="toMeta"><label for="toWork">试摆作品</label><span id="toCount"></span></div>'+
   '<select id="toWork" aria-label="更换试摆作品"></select>'+
   '<div class="toSize"><span>底座占位<b>128 × 128 <i>mm</i></b></span><span>主体高<b id="toHeight"></b></span></div></div>'+
   '<div id="toPlace">'+
    '<div class="toLine"><b>摆放角度</b><output for="toTurn" id="toTurnOut"></output></div>'+
    '<div class="toRotate">'+arrow('left',icon('rotate-ccw'),'逆时针转 90 度')+
     '<input aria-label="摆放角度" type="range" id="toTurn" min="-180" max="180" step="1">'+
     arrow('right',icon('rotate-cw'),'顺时针转 90 度')+'</div>'+
    '<div class="toLine toMove"><b>移动一格</b><div class="toNudge">'+
     arrow('x-','←','向左移动 8 毫米')+arrow('z-','↑','向纸张远边移动 8 毫米')+arrow('z+','↓','向纸张近边移动 8 毫米')+arrow('x+','→','向右移动 8 毫米')+'</div></div>'+
    '<div class="toLine toConfidence"><b id="toStatus"></b>'+btn('mark','调整四角','toLink')+'</div>'+
    '<details id="toAdvanced"><summary>模拟俯角 <span id="toTiltOut"></span></summary>'+
     '<div class="toRotate"><input aria-label="模拟俯拍角度" type="range" id="toTilt" min="4" max="90" step=".1">'+
      btn('auto','自动')+'</div>'+
     '<small>调整离桌部分的透视。角度越大，越接近俯视，底面比例不变。</small>'+
     '<div id="toLight">'+btn('light','光从左来','','aria-pressed="false"')+'</div></details>'+
    '<p class="toNote" id="toEstimate"></p>'+
   '</div>'+
   '<div id="toMark" hidden><div class="toLine"><b>沿纸边顺时针点四角</b><span id="toStep"></span></div>'+
    '<div class="toPlan"><div class="toPaperDiagram">'+[1,2,3,4].map(i=>btn('point'+i,i,'','aria-label="选择第 '+i+' 个纸角"')).join('')+
     '<span>A4</span></div><small>从远边左角开始，依次点右上、右下、左下。按住角点可放大微调。</small></div>'+
    '<div class="toMeta"><b>第 1 → 2 角的纸边</b><span id="toGuess"></span></div>'+
    '<div class="toSwitch">'+btn('wide','长边 297 mm')+btn('short','短边 210 mm')+'</div>'+
    '<p id="toCheck" class="toNote"></p>'+
    '<small>请用平整、完整入镜的 A4 纸。避免超广角和裁剪，纸面越清晰，标定越稳。</small>'+
   '</div>'+
  '</aside>'+
  '<p class="toLegal">每板高 3.2 mm，主体高不含顶部凸点。桌面外的高度、透视和光影为模拟，不会识别遮挡。<span>'+localTip+'</span></p>'+
 '</section>'
}
async function readPhoto(file){
 if(!file||!file.size||file.size>20*1024*1024)throw Error('请选择 20 MB 以内的 JPEG、PNG 或 WebP 照片。')
 const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer())
 const start=String.fromCharCode(...bytes)
 const valid=bytes[0]===255&&bytes[1]===216&&bytes[2]===255||
  bytes[0]===137&&start.slice(1,4)==='PNG'||start.slice(0,4)==='RIFF'&&start.slice(8,12)==='WEBP'
 if(!valid)throw Error('请用 JPEG、PNG 或 WebP 照片，暂不支持 HEIC。')
 let image,url
 try{
  if(typeof createImageBitmap==='function')try{image=await createImageBitmap(file)}catch{}
  if(!image){
   url=URL.createObjectURL(file);image=new Image()
   image.src=url
   try{await image.decode()}catch{throw Error('无法读取这张照片，请换一张试试。')}
  }
  const {width:w,height:h}=image,edge=Math.max(w,h)
  if(Math.min(w,h)<160||edge>24000||edge/Math.min(w,h)>5)throw Error('照片短边至少 160 像素，长宽比不超过 5。请保留整张 A4 纸。')
  const scale=Math.min(1,2048/edge),photo=document.createElement('canvas')
  photo.width=Math.round(w*scale);photo.height=Math.round(h*scale)
  const c=photo.getContext('2d');c.fillStyle='#f4f3ec';c.fillRect(0,0,photo.width,photo.height)
  c.imageSmoothingQuality='high';c.drawImage(image,0,0,photo.width,photo.height)
  return photo
 }finally{image?.close?.();if(url)URL.revokeObjectURL(url)}
}
function line(c,a,b,color,weight){
 c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)
 c.strokeStyle=color;c.lineWidth=weight;c.stroke()
}
function pill(c,text,x,y,w,h){
 const width=c.measureText(text).width+16
 x=clamp(x,width/2+2,w-width/2-2);y=clamp(y,13,h-13)
 c.fillStyle='#102e39ed';c.beginPath()
 if(c.roundRect)c.roundRect(x-width/2,y-11,width,22,7)
 else c.rect(x-width/2,y-11,width,22)
 c.fill();c.fillStyle='#fff';c.fillText(text,x,y+.6)
}
function ruler(c,w,h,cam,pose,body){
 const b=C.box(cam,pose,body)
 const point=p=>({x:p.x*w/cam.width,y:p.y*h/cam.height})
 const lower=b.bottom.map(point),higher=b.top.map(point)
 c.save();c.textAlign='center';c.textBaseline='middle';c.font='700 12px system-ui,sans-serif';c.lineCap='round'
 let right=0,near=0,y=-Infinity
 for(let i=0;i<4;i++){
  const a=lower[i],d=lower[(i+1)%4]
  if(a.x>lower[right].x)right=i
  if((a.y+d.y)/2>y){near=i;y=(a.y+d.y)/2}
  line(c,a,d,'#082736b3',3.5);line(c,a,d,'#99ffed',1.6)
 }
 const a=lower[near],d=lower[(near+1)%4]
 pill(c,'128 mm',(a.x+d.x)/2,y+17,w,h)
 const p=lower[right],q=higher[right],left=p.x>w-60?-12:12
 const s={x:p.x+left,y:p.y},t={x:q.x+left,y:q.y}
 for(const [a,b] of [[s,t],[p,s],[q,t]]){
  line(c,a,b,'#052435b3',3);line(c,a,b,'#99ffed',1.5)
 }
 pill(c,fmt(body)+' mm',(s.x+t.x)/2+left*1.3,(s.y+t.y)/2,w,h)
 c.restore()
}
function markers(c,w,h,image,points,index,magnify){
 c.save()
 const list=points.map(p=>({x:p.x*w/image.width,y:p.y*h/image.height}))
 if(list.length>1){
  c.beginPath();for(const p of list)c.lineTo(p.x,p.y)
  if(list.length===4){c.closePath();c.fillStyle='#087fad1a';c.fill()}
  c.strokeStyle='#0d293ccc';c.lineWidth=3;c.stroke()
  c.strokeStyle='#fff';c.lineWidth=1.8;c.setLineDash([5,5]);c.stroke();c.setLineDash([])
 }
 c.font='800 12px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle'
 list.forEach((p,i)=>{
  const side=p.x>w-34?-1:1,v=p.y<36?1:-1
  const x=p.x+side*15,y=p.y+v*15,fill=i===index?'#006c66':'#133244'
  line(c,p,{x,y},fill,2)
  c.fillStyle=fill;c.strokeStyle='white';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,4.7,0,Math.PI*2);c.fill();c.stroke()
  c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.fill();c.stroke()
  c.fillStyle='white';c.fillText(String(i+1),x,y)
 })
 if(magnify&&list[index]&&Math.min(w,h)>97){
  const p=list[index],r=Math.min(49,w/5,h/5)
  const x=clamp(p.x+(p.x>w/2?-1:1)*r*1.45,r+4,w-r-4),y=clamp(p.y+(p.y>h/2?-1:1)*r*1.4,r+4,h-r-4)
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.save();c.clip()
  c.fillStyle='#193848';c.fillRect(0,0,w,h);c.drawImage(image,x-3*p.x,y-3*p.y,w*3,h*3)
  for(const [a,b] of [[{x:x-17,y},{x:x+17,y}],[{x,y:y-17},{x,y:y+17}]]){
   line(c,a,b,'#fff',3);line(c,a,b,'#004f4b',1.4)
  }
  c.restore();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle='#fff';c.lineWidth=4;c.stroke()
 }
 c.restore()
}
function download(blob,name){
 const a=document.createElement('a'),url=URL.createObjectURL(blob)
 a.download=(name.replace(/[\\/:*?"<>|]/g,'')||'积木作品')+'-桌面试摆.png'
 a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
}
window.streetTryOn=function({show,hide,notice,cleanup,icon,text,safe,lots,game,shelf,stamp,blocked}){
 function open(work,back){
  if(blocked?.())return notice('先回到街道再试摆。')
  const nearby=game.near?.()
  const first=work||[nearby,...lots,...Shops.list].find(w=>w?.parts?.length>1)
  function validate(value){
   const parts=safe(value.parts),name=text(value.name,36)||'我的作品'
   if(parts.length<=1)throw Error('请选择一份带有积木的完整图纸。')
   return {name,parts,size:C.dimensions(B,parts)}
  }
  let item
  try{item=validate(first)}catch{notice('这份图纸暂时无法试摆，请换一件已搭好的作品。');return false}
  show('桌面试摆',view(icon),
   (typeof back==='function'?btn('back',icon('chevron-left')+'返回作品'):'')+
   btn('cancel','取消调整','','hidden')+btn('accept',icon('check')+'开始试摆','sun','hidden')+
   btn('save',icon('download')+'保存效果图','sun'),true)
  const dialog=document.getElementById('pop')
  dialog.classList.add('toPop')
  const el=id=>dialog.querySelector('#to'+id),act=key=>dialog.querySelector('[data-try="'+key+'"]')
  const desk=el('Desk'),base=el('Base'),ink=el('Ink'),board=el('Board'),frame=el('Frame'),file=el('File'),select=el('Work')
  const initial=item,values=[()=>initial],versions=new Set()
  const option=(parent,label,get)=>{
   const opt=document.createElement('option')
   opt.value=String(values.length);opt.textContent=label
   parent.append(opt);values.push(get)
  }
  const works=document.createElement('optgroup'),saved=document.createElement('optgroup')
  works.label='街边作品';saved.label='作品架'
  select.append(new Option(item.name,'0'));versions.add(B.revision(item.parts))
  for(const l of lots){
   if(!l?.parts?.length||l.parts.length===1)continue
   const rev=B.revision(l.parts)
   if(versions.has(rev))continue
   versions.add(rev);option(works,l.name,()=>l)
  }
  for(const w of shelf?.list?.()||[]){
   if(versions.has(w.rev))continue
   versions.add(w.rev);option(saved,w.name,()=>shelf.get(w.rev))
  }
  if(works.children.length)select.append(works)
  if(saved.children.length)select.append(saved)
  let live=true,seq=0,viewer,image,source,original,points=[],short,selected=-1
  let fit,cam,pose,marking=false,pointer=null,busy=false,manual=false,showRuler=false,lit=1,job=0
  let geometry=null,selectedOption='0',good=false,warning='',savedMark=null,tipTimer
  const dispose=()=>{
   live=false;seq++
   clearTimeout(tipTimer);cancelAnimationFrame(job);watch.disconnect()
   dialog.removeEventListener('click',click)
   viewer?.dispose();viewer=null
   if(image)image.width=image.height=1
   base.width=ink.width=1;file.value=''
   image=null;points=[];original=null;pointer=null
  }
  const watch=new ResizeObserver(()=>{resize()})
  cleanup(dispose);watch.observe(frame)
  function inform(msg='',status='warn'){
   const a=el('Feedback')
   clearTimeout(tipTimer)
   a.hidden=!msg;a.textContent=msg;a.dataset.status=status
   if(msg)tipTimer=setTimeout(()=>{a.hidden=true},status==='ok'?3500:5500)
  }
  function wait(flag,msg=''){
   busy=flag;el('Wait').hidden=!flag;el('Wait').textContent=msg
   for(const k of ['save','photo','sample','mark','restore','ruler'])act(k).disabled=flag
   select.disabled=flag||values.length<2
   ink.style.pointerEvents=flag?'none':''
  }
  function setItem(){
   el('Count').textContent=item.size.count+' 件'
   el('Height').innerHTML=fmt(item.size.body)+' <i>mm</i>'
  }
  function setMode(on){
   marking=on;pointer=null
   desk.classList.toggle('toMarking',on)
   el('Item').hidden=el('Place').hidden=el('Tools').hidden=act('save').hidden=on
   el('Mark').hidden=el('Undo').hidden=act('accept').hidden=!on
   act('cancel').hidden=!on||!savedMark
   if(act('back'))act('back').hidden=on&&!!savedMark
   el('Light').hidden=source!=='photo'
   ink.setAttribute('aria-label',on?'按顺时针点 A4 纸四角，方向键可微调当前角点。':'拖动作品，或按方向键移动。')
   el('Source').textContent=source==='photo'?'我的桌面':'书房样例'
   el('Paper').textContent=on?'A4 纸面标定':short?'A4 · 短边在前':'A4 · 长边在前'
   if(!on)el('Tip').textContent='拖动作品，或轻点空位移动'
   resize()
  }
  function status(){
   const sampleView=source==='sample'&&original
   const ok=sampleView?'good':fit.confidence,sourceLabel=sampleView?'样例预标定':({good:'纸面标定良好',fair:'纸面标定一般',low:'纸面需复核'})[ok]
   el('Status').textContent=sourceLabel;el('Status').dataset.quality=ok
   const b=C.box(cam,pose,item.size.body)
   const notes=sampleView?[]:fit.notes.slice()
   if(b.clipped)notes.unshift('作品超出画面。可换个位置或退远重拍')
   else if(b.outside)notes.unshift('底座超出纸面，离纸越远误差越大')
   if(!notes.length)notes.push(source==='sample'?'想试试自己的桌面？先平放一张 A4 纸，拍全四个角后再选照片':'纸面按 210 × 297 mm 换算。实物摆放请另留余量')
   el('Estimate').textContent=notes.join('。')+'。'
   el('Estimate').classList.toggle('toWarn',b.clipped||ok!=='good')
   el('TiltOut').textContent=fmt(cam.angle)+'°'
   el('Tilt').value=cam.angle
   el('TurnOut').textContent=pose.turn+'°'
   el('Turn').value=pose.turn
   act('light').textContent=lit===1?'光从左来':'光从右来'
   act('light').setAttribute('aria-pressed',String(lit!==1))
  }
  function resize(){
   if(!live||!image)return
   const k=Math.min(frame.clientWidth/image.width,frame.clientHeight/image.height)
   if(!(k>0))return
   const w=Math.max(1,Math.round(k*image.width)),h=Math.max(1,Math.round(k*image.height))
   if(geometry&&geometry.w===w&&geometry.h===h){draw();return}
   geometry={w,h};board.style.width=w+'px';board.style.height=h+'px'
   const r=Math.min(2,Math.max(1,devicePixelRatio),Math.sqrt(1400000/(w*h)))
   base.width=ink.width=Math.round(w*r);base.height=ink.height=Math.round(h*r)
   draw()
  }
  function paint(canvas){
   const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
   c.drawImage(image,0,0,w,h)
   if(!marking)c.drawImage(viewer.render(cam,pose,w,h,lit),0,0)
  }
  function annotate(){
   if(!geometry||!image)return
   const {w,h}=geometry,c=ink.getContext('2d')
   c.setTransform(ink.width/w,0,0,ink.height/h,0,0);c.clearRect(0,0,w,h)
   if(marking)markers(c,w,h,image,points,selected,!!pointer)
   else if(showRuler)ruler(c,w,h,cam,pose,item.size.body)
  }
  function draw(){
   if(job||!image||!geometry)return
   job=requestAnimationFrame(()=>{
    job=0
    if(!live||!image)return
    try{paint(base);annotate()}
    catch{inform('无法显示立体作品，请关闭后再打开。')}
   })
  }
  function check(){
   good=false;warning=''
   if(points.length===4){
    try{
     fit=C.calibrate(image.width,image.height,points,manual?short:undefined)
     short=fit.short
     const candidate=C.place(fit,item.size.body)
     good=!!candidate
     if(!good)warning='作品离镜头太近，请用更远的拍摄角度。'
     else warning=fit.notes.length?fit.notes.join('。')+'。':'纸面几何良好。请再核对四角顺序和长短边。'
    }catch(e){warning=e.message}
   }
   el('Step').textContent=points.length+' / 4'
   el('Guess').textContent=points.length===4&&good&&!manual?'已推测，请核对':''
   el('Check').textContent=warning
   el('Check').hidden=!warning
   el('Check').classList.toggle('toWarn',!good||fit?.confidence==='low')
   for(let i=1;i<=4;i++){
    const a=act('point'+i)
    a.setAttribute('aria-pressed',String(i===selected+1))
    a.disabled=i>points.length
   }
   act('wide').setAttribute('aria-pressed',String(!short))
   act('short').setAttribute('aria-pressed',String(!!short))
   desk.classList.toggle('toShort',!!short)
   act('accept').disabled=!good;act('undo').disabled=act('clear').disabled=!points.length
   el('Tip').textContent=points.length===4?'拖动角点微调，确认后开始试摆':'第 '+(points.length+1)+' 角 · '+['远边左角','远边右角','近边右角','近边左角'][points.length]
   annotate()
  }
  function calibrate(reset){
   if(!reset)savedMark={points:points.map(p=>({...p})),short,manual,fit,cam,pose,original}
   else savedMark=null
   if(reset){points=[];short=false;manual=false}
   selected=points.length-1;inform();setMode(true);check()
  }
  function confirm(){
   if(!good)return
   const chosen=C.place(fit,item.size.body)
   if(!chosen)return
   cam=fit;pose=chosen
   original=false;savedMark=null
   inform();setMode(false);status()
  }
  function cancel(){
   if(!savedMark)return
   ;({points,short,manual,fit,cam,pose,original}=savedMark)
   savedMark=null;inform();setMode(false);status()
  }
  function replace(photo,kind){
   if(image&&image!==photo)image.width=image.height=1
   source=kind;image=photo;original=kind==='sample'
   desk.classList.toggle('toPortrait',photo.height>photo.width)
   geometry=null;lit=1;savedMark=null
   el('Advanced').open=false;inform()
  }
  function sample(){
   if(!live)return
   try{
    if(!viewer){viewer=StreetTryOnScene.create();viewer.set(item.parts)}
    const spec=C.sample(item.size.body),next=viewer.room(spec)
    replace(next,'sample')
    points=spec.points;short=false;manual=true
    cam=fit=C.calibrate(image.width,image.height,points,short)
    pose=C.place(cam,item.size.body)
    setMode(false);status();wait(false)
   }catch(e){
    if(image){wait(false);return inform('书桌暂时无法载入，请重新打开。')}
    hide();notice('无法启动三维试摆，请检查浏览器 WebGL 支持。')
   }
  }
  async function upload(f){
   if(!f)return
   const current=++seq
   wait(true,'正在本机读取照片…')
   try{
    const photo=await readPhoto(f)
    if(!live||current!==seq)return
    replace(photo,'photo');calibrate(true)
   }catch(e){if(live&&current===seq)inform(e.message)}
   finally{if(live&&current===seq){file.value='';wait(false)}}
  }
  function transform(next,calibration=cam){
   const b=C.box(calibration,next,item.size.body)
   if(!b.safe||!b.onImage){
    status();inform('这个位置太靠近镜头或超出画面，换个位置试试。')
    return false
   }
   cam=calibration;pose=next
   inform();status();draw();return true
  }
  function rotate(turn){transform({...pose,turn:turnValue(turn)})}
  function move(dx,dz){transform({...pose,x:pose.x+dx,z:pose.z+dz})}
  function reset(){
   const next=C.place(fit,item.size.body)
   if(next){lit=1;transform(next,fit)}
   else calibrate(false)
  }
  function changeWork(){
   if(!live||busy||marking)return
   try{
    const next=validate(values[Number(select.value)]())
    const sampleChange=source==='sample'&&original&&Math.max(182,next.size.body)!==Math.max(182,item.size.body)
    const nextPose=C.place(cam,next.size.body,pose.turn)
    if(!nextPose&&!sampleChange)throw Error('请先用更远的照片标定。')
    viewer.set(next.parts)
    item=next;selectedOption=select.value;setItem()
    if(sampleChange){sample();return}
    if(C.box(cam,pose,next.size.body).clipped&&nextPose)pose=nextPose
    inform();status();draw()
   }catch{select.value=selectedOption;inform('当前图纸或桌面不适合这次试摆，请换一个作品或退远重拍。')}
  }
  function save(){
   if(marking||busy||!image)return
   wait(true,'正在本机合成效果图…')
   const target=document.createElement('canvas')
   target.width=image.width;target.height=image.height
   try{
    paint(target)
    if(showRuler){
     const ratio=Math.max(1,target.width/820),c=target.getContext('2d')
     c.scale(ratio,ratio);ruler(c,target.width/ratio,target.height/ratio,cam,pose,item.size.body)
    }
    target.toBlob(blob=>{
     if(!live)return
     wait(false)
     if(!blob)return inform('这张效果图未能导出，请换小一点的照片。')
     download(blob,item.name);stamp?.('tryon')
     inform('已生成 '+target.width+' × '+target.height+' 的 PNG 效果图。','ok')
    },'image/png')
   }catch{wait(false);inform('无法保存这张效果图，请使用更小的照片。')}
  }
  function local(e){
   const rect=ink.getBoundingClientRect()
   return {x:clamp((e.clientX-rect.left)/rect.width,0,1)*image.width,y:clamp((e.clientY-rect.top)/rect.height,0,1)*image.height}
  }
  function start(e){
   if(!image||busy||pointer||e.button!==0)return
   e.preventDefault();ink.focus({preventScroll:true})
   const p=local(e),r=image.width/geometry.w
   let dx=0,dy=0
   if(marking){
    let at=-1,best=points.length<4?11:e.pointerType==='touch'?30:24
    for(const [i,a] of points.entries()){
     const d=Math.hypot(a.x-p.x,a.y-p.y)/r
     if(d<best){at=i;best=d}
    }
    if(at<0){
     if(points.length===4){inform('请拖动已有角点，或点「重选」重新标定。');return}
     at=points.length;points.push(p)
    }
    dx=points[at].x-p.x;dy=points[at].y-p.y
    selected=at;inform()
   }else{
    const b=C.box(cam,pose,item.size.body)
    if(p.x>=b.left-12*r&&p.x<=b.right+12*r&&p.y>=b.high-12*r&&p.y<=b.low+12*r){
     dx=b.center.x-p.x;dy=b.center.y-p.y
    }
   }
   pointer={id:e.pointerId,dx,dy}
   ink.setPointerCapture(e.pointerId)
   if(marking)check();else movePointer(e)
  }
  function movePointer(e){
   if(!image||!pointer||pointer.id!==e.pointerId||busy)return
   const p=local(e)
   p.x+=pointer.dx;p.y+=pointer.dy
   if(marking){
    points[selected]={x:clamp(p.x,0,image.width),y:clamp(p.y,0,image.height)}
    check()
   }else{
    const xz=C.unproject(cam,p.x,p.y)
    if(xz)transform({...pose,...xz})
    else inform('这个点不在可估算的桌面内。')
   }
  }
  function end(e){
   if(e.pointerId!==pointer?.id)return
   pointer=null;annotate()
  }
  function keydown(e){
   if(busy||!image||e.ctrlKey||e.altKey||e.metaKey)return
   const [x,z]=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[e.key]||[]
   if(x!==undefined){
    e.preventDefault()
    if(marking){
     if(selected<0||!points[selected])return
     const a=points[selected],unit=e.shiftKey?5:1
     a.x=clamp(a.x+x*unit,0,image.width);a.y=clamp(a.y+z*unit,0,image.height);check()
    }else move(x*(e.shiftKey?1:8),z*(e.shiftKey?1:8))
    return
   }
   if(marking){
    if(e.key==='Enter'){e.preventDefault();confirm()}
    if(e.key==='Backspace'){e.preventDefault();undo()}
   }else if(e.key==='r'||e.key==='R'){e.preventDefault();rotate(pose.turn+(e.shiftKey?-15:15))}
  }
  function undo(){
   points.pop();selected=points.length-1;inform();check()
  }
  function click(e){
   const b=e.target.closest('[data-try]')
   if(!b||busy||b.disabled)return
   const k=b.dataset.try
   if(k==='photo'){file.value='';file.click();return}
   if(k==='sample'){wait(true,'正在布置书桌…');requestAnimationFrame(sample);return}
   if(k==='back'&&typeof back==='function'){hide();back();return}
   if(marking){
    if(k==='clear'){points=[];selected=-1;inform();check()}
    if(k==='undo')undo()
    if(k==='cancel')cancel()
    if(k==='accept')confirm()
    if(k==='short'||k==='wide'){short=k==='short';manual=true;check()}
    if(k.startsWith('point')){selected=Number(k.slice(5))-1;ink.focus({preventScroll:true});check()}
    return
   }
   if(k==='mark')calibrate(false)
   if(k==='save')save()
   if(k==='ruler'){showRuler=!showRuler;b.setAttribute('aria-pressed',String(showRuler));annotate()}
   if(k==='restore')reset()
   if(k==='auto')transform(pose,fit)
   if(k==='light'){lit*=-1;status();draw()}
   if(k==='left'||k==='right')rotate(pose.turn+(k==='left'?-90:90))
   if(k==='z-'||k==='z+')move(0,k==='z-'?-8:8)
   if(k==='x-'||k==='x+')move(k==='x-'?-8:8,0)
  }
  dialog.addEventListener('click',click)
  ink.onpointerdown=start;ink.onpointermove=movePointer
  ink.onpointerup=ink.onpointercancel=ink.onlostpointercapture=end
  ink.onkeydown=keydown
  file.onchange=()=>upload(file.files?.[0])
  select.onchange=changeWork
  el('Turn').oninput=e=>{if(!busy&&!marking)rotate(Number(e.target.value))}
  el('Tilt').oninput=e=>{if(!busy&&!marking)transform(pose,C.tilt(fit,Number(e.target.value)))}
  setItem();wait(true,'正在布置书桌…')
  requestAnimationFrame(sample)
  return true
 }
 return {open,calls:{tryOn:()=>open()}}
}
})()
