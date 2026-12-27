// A private preview of eight public designs. Only the caller can create a new street.
;(function(){
'use strict'
const C=window.StreetAlbumCore,S=window.StreetStory
const order=[6,4,2,0,1,3,5,7]
const light={day:'日光',sunset:'晚霞',night:'星夜'}
const seats=['沙发角','双人座','共享长桌'],decor=['手冲咖啡','绿植花园','彩色书架']
const sky=['#86d5f6','#f6c7da','#afdbc7','#ffd699','#bae0f2','#6d83ba']
const $=s=>document.querySelector(s)
function streetPreview(host,data,select){
 const T=window.THREE,A=window.StreetArt
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','积木街预览。拖动旋转，点建筑近看。')
 host.append(canvas)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-50,50,30,-30,1,500)
 const owned=new Set(),own=o=>{owned.add(o);return o}
 const geo=own(new T.BoxGeometry()),mat=own(new T.MeshPhongMaterial({shininess:23}))
 const sun=new T.DirectionalLight(0xffeed5,2.25)
 sun.position.set(-40,45,29);scene.add(sun,new T.HemisphereLight(0xf6fbff,0xbad1ec,1.92))
 const ground=[],meshes=[],hits=[]
 const flag=document.createElement('span')
 flag.className='albumMarker'
 flag.setAttribute('aria-hidden','true')
 host.append(flag)
 const xAt=key=>(order.indexOf(key)-3.5)*16
 function block(c,x,y,z,w,h,d){ground.push({c,x,y,z,w,h,d})}
 function pack(rows){
  const obj=own(new T.InstancedMesh(geo,mat,rows.length))
  const m=new T.Matrix4(),color=new T.Color()
  rows.forEach(({c,x,y,z,w,h,d},i)=>{
   obj.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z))
   obj.setColorAt(i,color.set(c))
  })
  scene.add(obj)
  return obj
 }
 const snow=data.style===4,border=snow?'#eff8ff':'#a6ce92'
 block('#3c716c',0,-2.46,2.2,133,2.2,37)
 block(border,0,-.72,2.2,134,1.23,38)
 block('#d5dbbf',0,-.065,0,128,.12,18.8)
 block('#f5d6ac',0,.04,9.69,134,.12,2.5)
 block('#728997',0,0,14.52,134,.12,7.1)
 block('#e9ccac',0,0,19,134,.12,1.6)
 for(let x=-63;x<65;x+=4)block('#fff6cd',x,.09,14.5,2.3,.06,.33)
 for(let x=-64;x<=64;x+=8){
  block('#704632',x,1,-11,1,4.2,1)
  block(snow?'#faffff':data.style===1?'#ec939d':'#5ba063',x,5,-11,4.7,5.9,4.5)
  block(snow?'#e3f5ff':data.style===1?'#ffc5ca':'#93ca70',x,8.45,-11,3.4,2.2,3.1)
 }
 for(let x=-64;x<=64;x+=16){
  block('#3b5056',x,1.94,9.49,.29,3.9,.29)
  block('#ffeead',x,4.24,9.49,.86,.94,.88)
  block('#46616b',x,4.84,9.49,1.12,.26,1.12)
 }
 pack(ground)
 const heights=[]
 // Distant exhibits are instanced boxes. Only the inspected one allocates studs.
 for(let i=0;i<8;i++){
  const {parts}=data.lots[i]
  let height=0
  const plain=pack(parts.map(p=>{
   const [w,d]=B.footprint(p),h=B.types[p.id].plates*.4
   height=Math.max(height,p.y*.4+h)
   return {c:LIB.e.colors[p.color].hex,x:p.x+w/2-8+xAt(i),z:p.z+d/2-8,
    y:p.y*.4+h/2,w:w-.03,d:d-.03,h:h-.02}
  }))
  meshes.push(plain);heights.push(height)
  const hit=new T.Mesh(geo,mat)
  hit.position.set(xAt(i),height/2,0);hit.scale.set(16,Math.max(height,2),16);hit.updateMatrixWorld()
  hit.userData.key=i;hits.push(hit)
 }
 const tag=new T.Mesh(geo,own(new T.MeshBasicMaterial({color:'#ffb832'})))
 tag.scale.set(15.4,.26,1.56);tag.position.set(0,.23,9.52);scene.add(tag)
 let active=-1,close=false,angle=.08,pitch=.48,drag=null,raf=0,lastModel=null
 function draw(){
  raf=0
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h)return
  const ar=w/h,top=close?heights[active]:Math.max(...heights)
  const width=close?13.5:71
  const radius=close?Math.max(14,top*.57+Math.sin(pitch)*9):Math.max(21,top*.66+7)+Math.abs(Math.sin(angle))*66*Math.sin(pitch)
  const half=Math.max(width/ar,radius)
  camera.left=-half*ar;camera.right=-camera.left;camera.top=half;camera.bottom=-half
  const x=close?xAt(active):0,y=close?top*.43:top*.35
  camera.position.set(x+180*Math.sin(angle)*Math.cos(pitch),y+180*Math.sin(pitch),180*Math.cos(angle)*Math.cos(pitch))
  camera.lookAt(x,y,1.7);camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  if(!close&&active!==-1){
   const v=new T.Vector3(xAt(active),heights[active],0).project(camera)
   flag.style.left=Math.max(15,Math.min(w-15,w*(1+v.x)/2))+'px'
   flag.style.top=Math.max(29,h*(1-v.y)/2-4)+'px'
  }
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
 function resize(){
  const w=host.clientWidth||1,h=host.clientHeight||1
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
  renderer.setSize(w,h);schedule()
 }
 function focus(i,near){
  if(active!==i||near!==close){
   if(lastModel){A.dispose(lastModel);lastModel=null}
   active=i;close=near
   flag.hidden=close;flag.textContent=String(active+1)
   for(const model of meshes)model.visible=!close
   if(close){
    lastModel=A.kit(data.lots[active].parts);lastModel.position.x=xAt(active)
    scene.add(lastModel)
   }
   tag.position.x=xAt(active)
   angle=close?.31:.08;pitch=close?.51:.48
  }
  schedule()
 }
 const ray=new T.Raycaster()
 canvas.onpointerdown=e=>{
  if(drag||e.button!==0)return
  canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,pitch,move:false}
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const u=e.clientX-drag.x,v=e.clientY-drag.y
  if(!drag.move&&Math.hypot(u,v)<5)return
  drag.move=true
  angle=drag.angle-u*(close?.014:.005)
  if(!close)angle=Math.max(-.9,Math.min(.9,angle))
  pitch=Math.max(.19,Math.min(1.36,drag.pitch+v*.008));schedule()
 }
 canvas.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return
  if(!drag.move){
   const r=canvas.getBoundingClientRect()
   ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera)
   const hit=ray.intersectObjects(close?[hits[active]]:hits,false)[0]?.object
   if(hit)select(hit.userData.key,!(close&&hit.userData.key===active))
  }
  drag=null
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
 window.addEventListener('resize',resize);resize()
 function dispose(){
  cancelAnimationFrame(raf);window.removeEventListener('resize',resize)
  if(lastModel)A.dispose(lastModel)
  for(const o of owned)o.dispose()
  renderer.dispose();renderer.forceContextLoss();canvas.remove();flag.remove()
 }
 return {focus,dispose}
}

window.streetAlbum=function({show,hide,notice,btn,esc,icon,lots,where,rooms,shelf,game,branch,blocked,cleanup}){
 let epoch=0,busy=false
 const button=(key,label,glyph='',cls='',attrs='')=>'<button data-cardbox="'+key+'" class="'+cls+'" '+attrs+'>'+(glyph?icon(glyph):'')+label+'</button>'
 function snapshot(include=true){
  const street=where()
  const file=C.encode(B,{name:street.name,style:street.style,lots,interiors:rooms.snapshot(),story:include?street.story:null})
  return C.decode(B,file)
 }
 function modal(title,body,footer,click,large=true){
  show(title,'<section id="albumDesk">'+body+'</section>',footer,large)
  const marker=++epoch
  const run=e=>{
   const b=e.target.closest('[data-cardbox]')
   if(!busy&&b&&!b.disabled&&marker===epoch)click(b.dataset.cardbox)
  }
  $('#albumDesk').onclick=run
  $('#pop .foot').onclick=run
  cleanup(()=>{epoch++})
  return marker
 }
 function open(){
  if(busy)return
  if(blocked?.())return notice(rooms.key?'请先走出屋子，再打开街区明信片盒。':'请先结束当前操作。')
  try{preview(snapshot(),false)}
  catch(e){
   // A public story may contain pasted contact details. The models can still be backed up.
   try{preview(snapshot(false),false);notice(e.message+' 本次预览已移除故事。')}
   catch(err){
    const mark=modal('街区明信片盒','<p>当前街区还不能导出。'+esc(err.message)+'</p>'+picker(),
     button('open','打开本机明信片','upload','primary'),()=>$('#albumFile').click(),false)
    attach(mark)
   }
  }
 }
 function picker(){return '<input hidden type="file" accept=".json,application/json" id="albumFile" aria-label="选择街区明信片文件">'}
 function attach(mark){
  const root=$('#albumDesk'),input=$('#albumFile')
  async function readFile(file){
   if(busy||!file||epoch!==mark)return
   const serial=++root.fileSeq
   try{
    if(file.size>C.limit)throw Error('明信片文件最多 256 KB。')
    const text=await file.text()
    if(mark!==epoch||serial!==root.fileSeq)return
    preview(C.parse(B,text),true)
   }catch(e){if(mark===epoch&&serial===root.fileSeq)notice(e.message)}
  }
  root.fileSeq=0
  input.onchange=()=>{const file=input.files?.[0];input.value='';readFile(file)}
  root.ondragover=e=>{e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='copy'}
  root.ondrop=e=>{e.preventDefault();readFile(e.dataTransfer?.files?.[0])}
 }
 function storyPanel(story,checked){
  if(!story)return ''
  return '<div class="albumStory"><label><input type="checkbox" id="albumInclude" '+(checked?'checked':'')+'>附带公开故事</label>'+
   '<details><summary>核对开场和三封信</summary><p>'+esc(story.opening)+'</p>'+story.scenes.map(s=>
    '<p><b>'+esc(s.name)+'</b><br>'+esc(s.letter)+'</p>').join('')+'</details></div>'
 }
 function download(data){
  const content=JSON.stringify(C.encode(B,data))
  const url=URL.createObjectURL(new Blob([content],{type:'application/json'}))
  const a=document.createElement('a')
  a.download='街区明信片-'+data.name.replace(/[\/:*?"<>|]/g,'_')+'.json'
  a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
 }
 function preview(data,imported,active=null,near=false,include=true){
  const {name,style,lots:records,interiors,story}=data
  let view=null
  if(active===null)active=Math.max(0,records.findIndex(l=>l.parts.length>1))
  const payload=()=>({...data,story:include?story:null})
  const summary=records.reduce((n,l)=>n+l.parts.length,0)
  const total=records.filter(l=>l.parts.length>1).length
  const body=picker()+
   '<header class="albumTop"><div><small>'+(imported?'来自文件':'当前街区')+' · '+esc(S.styles[style])+'</small><h3>'+esc(name)+'</h3></div>'+
   '<span><b>'+total+' 栋 · '+summary+' 件</b><small>8 块地 · <span id="albumBytes"></span></small></span></header>'+
   '<div class="albumPaper" style="--albumSky:'+sky[style]+'"><div id="albumStage"></div>'+
   button('mode','近看','scan','albumMode')+'</div>'+
   '<div class="albumLot">'+button('prev','','chevron-left','','aria-label="上一块地"')+'<div id="albumInfo"></div>'+
   button('next','','chevron-right','','aria-label="下一块地"')+button('save','收入作品架','shelf','albumKeep')+'</div>'+
   '<p class="albumTip">拖动旋转，点建筑近看。'+(imported?'预览不会写入街道和作品架。':'可将 JSON 文件拖到这里预览。')+'</p>'+
   storyPanel(story,include)+
   '<p class="albumPrivate">只带走街名、积木设计、公共房间布置'+(story?'和勾选的故事':'')+'。不含邀请、照片、订单和个人记录。分享前请检查公开文字。</p>'
  const footer=imported?button('current','回本街','chevron-left')+button('file','换文件','upload')+button('create','另建新街','plus','primary'):
    button('file','打开明信片','upload')+button('download','下载本街 JSON','download','primary')
  function size(){
   const bytes=new TextEncoder().encode(JSON.stringify(C.encode(B,payload()))).length
   $('#albumBytes').textContent=(bytes/1024).toFixed(1)+' KB'
  }
  function update(key,close){
   active=key;near=close
   const item=records[active],room=interiors[active]
   $('#albumInfo').innerHTML='<strong>'+(active+1)+' 号 · '+esc(item.name)+'</strong><small>'+(item.parts.length===1?'空地':
    item.parts.length+' 件 · '+light[room.theme]+' · '+seats[room.layout]+' · '+decor[room.decor])+'</small>'
   const save=$('.albumKeep')
   save.disabled=item.parts.length===1;save.innerHTML=icon('shelf')+'收入作品架'
   if(view){
    view.focus(active,near)
    $('.albumMode').innerHTML=icon(near?'map':'scan')+(near?'看整街':'近看')
   }else{
    $('.albumMode').hidden=true
    $('#albumStage').innerHTML='<img alt="建筑预览" src="'+esc(game.preview(item.parts))+'">'
   }
  }
  function click(act){
   if(act==='file')$('#albumFile').click()
   else if(act==='current')open()
   else if(act==='download')download(payload())
   else if(act==='mode')update(active,!near)
   else if(act==='save'){
    const item=records[active]
    if(item.parts.length>1&&shelf.saveWork({...item,source:'街区明信片'})){
     $('.albumKeep').innerHTML=icon('check')+'已收入'
     $('.albumKeep').disabled=true
    }
   }else if(act==='prev'||act==='next')update(order[(order.indexOf(active)+(act==='prev'?7:1))%8],true)
   else if(act==='create')confirm(payload(),()=>preview(data,true,active,near,include))
  }
  const marker=modal('街区明信片盒',body,footer,click)
  attach(marker)
  try{view=streetPreview($('#albumStage'),data,update)}catch{notice('此设备暂时只能看单件预览，仍可核对和导入图纸。')}
  cleanup(()=>{epoch++;view?.dispose()})
  update(active,near)
  size()
  if(story)$('#albumInclude').onchange=e=>{include=e.target.checked;size()}
 }
 function confirm(data,back){
  const online=!!window.StreetAPI.selfId
  const max=data.story?14:32
  const defaultName=Array.from(data.name).slice(0,max).join('')
  const marker=modal('另建一条街',
   '<p>原街和所有现有地块都会保留。新街将放入 8 块地、公共房间布置'+(data.story?'和公开故事。':'。')+'</p>'+
   '<label class="albumName">新街名称<input id="albumName" maxlength="'+max+'" value="'+esc(defaultName)+'"></label>'+
   '<p class="note">'+(online?'新街会加入当前共建世界。持有这个世界邀请链接的人可以到访、查看图纸和改建。':'新街将保存在这台浏览器。')+'</p>'+
   '<p id="albumWait" role="status" hidden>正在寻找空白街区…</p>',
   button('back','再看一眼','chevron-left')+button('go','创建并前往','plus','primary'),async act=>{
    if(act==='back')return back()
    if(act!=='go'||busy)return
    try{
     if(blocked?.())return notice('请先结束当前操作。')
     const name=C.label($('#albumName').value,max)
     const story=data.story?{...data.story,name}:null
     const seed=C.decode(B,C.encode(B,{...data,name,story}))
     busy=true;$('#albumWait').hidden=false
     const ok=await branch(seed)
     if(ok&&marker===epoch)hide()
     else if(!ok&&marker===epoch)notice('未建立新街，原街保留。请检查连接与存储空间。')
    }catch(e){if(epoch===marker)notice(e.message)}
    finally{busy=false;if(marker===epoch)$('#albumWait').hidden=true}
   },false)
 }
 return {calls:{streetAlbum:open},open}
}
})()
