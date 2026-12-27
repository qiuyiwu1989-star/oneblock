// The source canvas stays in this dialog. Only the chosen catalogue parts are exported.
;(function(){
'use strict'
const C=StreetPhotoCore,I=PhotoInput,{W,H}=C
const hex=c=>LIB.e.colors[c].hex
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
function fromField(field){
 const out=canvas(W*40,H*32),ctx=out.getContext('2d')
 field.forEach((c,i)=>{ctx.fillStyle=hex(c);ctx.fillRect(i%W*40,Math.floor(i/W)*32,40,32)})
 return out
}
function fromAvatar(avatar){
 // Orthographic front projection of the same catalogue character that walks around the street.
 const parts=PhotoEngine.character({...avatar,scene:'plain'}).filter(p=>p.y>=2&&p.x>=3&&p.x<=12&&p.z>=4&&p.z<12)
 const field=Array.from({length:W*H},(_,i)=>{
  const x=1+i%W,y=35-2*Math.floor(i/W)
  let z=-1,c=212
  for(const p of parts){
   const [w,d]=B.footprint(p)
   if(x>=p.x&&x<p.x+w&&p.y<=y&&y<p.y+B.types[p.id].plates&&p.z+d>z){
    z=p.z+d;c=p.color
   }
  }
  return c
 })
 return fromField(field)
}
function lettering(word,ink,bg){
 const out=canvas(W*40,H*32),ctx=out.getContext('2d')
 ctx.fillStyle=hex(bg);ctx.fillRect(0,0,out.width,out.height)
 const rows=Array.from(word).slice(0,2)
 ctx.fillStyle=hex(ink);ctx.font='900 '+(rows.length===1?450:252)+'px "PingFang SC","Microsoft YaHei",sans-serif'
 ctx.textAlign='center';ctx.textBaseline='middle'
 rows.forEach((s,i)=>ctx.fillText(s,out.width/2,(i+.5)*out.height/rows.length+8,out.width-16))
 return out
}
function stage(host,paint){
 const T=THREE,renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,200)
 const key=new T.DirectionalLight(0xfff5df,2.16),fill=new T.DirectionalLight(0xd9e9ff,.71)
 key.position.set(-20,32,25);fill.position.set(10,5,-9)
 scene.add(key,fill,new T.HemisphereLight(0xfffdf8,0xe2e8fc,1.71))
 const viewport=renderer.domElement
 viewport.setAttribute('aria-label','立体店面。拖动旋转，在画笔页可直接涂招牌。')
 host.prepend(viewport)
 const raycaster=new T.Raycaster()
 let model=null,yaw=.37,angle=.27,width=0,height=0,drag=null,disposed=false
 function draw(){
  if(disposed||!model)return
  const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight)
  if(width!==w||height!==h){
   width=w;height=h
   renderer.setPixelRatio(Math.min(devicePixelRatio||1,2))
   renderer.setSize(w,h,false)
  }
  const aspect=w/h,half=model.userData.max*.5
  const size=Math.max((half+Math.sin(angle)*10.5+1.38)*1.06,12.74/aspect)
  camera.left=-size*aspect;camera.right=size*aspect;camera.top=size;camera.bottom=-size
  camera.position.set(64*Math.sin(yaw)*Math.cos(angle),half+64*Math.sin(angle),64*Math.cos(yaw)*Math.cos(angle))
  camera.lookAt(0,half,0);camera.updateProjectionMatrix()
  renderer.render(scene,camera)
 }
 function hit(e,first){
  if(!model||!paint.enabled())return false
  const r=viewport.getBoundingClientRect()
  raycaster.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera)
  const p=raycaster.intersectObject(model,true)[0]
  if(!p)return false
  const brick=p.object.userData.refs?.[p.instanceId]
  if(!brick||brick.z!==9||brick.x<1||brick.x>14||brick.y<18||brick.y>=54)return false
  const x=Math.floor(p.point.x+7),y=H-1-Math.floor((p.point.y/.4-18)/2)
  if(x<0||x>=W||y<0||y>=H)return false
  paint.at(y*W+x,first)
  return true
 }
 viewport.onpointerdown=e=>{
  if(e.button!==0)return
  e.preventDefault();viewport.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,brush:hit(e,true)}
 }
 viewport.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  if(drag.brush){hit(e,false);return}
  yaw+=(drag.x-e.clientX)*.012
  angle=Math.min(1.18,Math.max(0,angle+(e.clientY-drag.y)*.008))
  drag.x=e.clientX;drag.y=e.clientY
  draw()
 }
 viewport.onlostpointercapture=()=>{if(drag?.brush)paint.up();drag=null}
 const monitor=new ResizeObserver(draw)
 monitor.observe(host)
 return {
  show(parts){
   const next=StreetArt.kit(parts)
   if(model)StreetArt.dispose(model)
   model=next;scene.add(model);draw()
  },
  front(face){yaw=face?0:.37;angle=face?0:.27;draw()},
  dispose(){
   disposed=true;monitor.disconnect()
   if(model)StreetArt.dispose(model)
   scene.clear();viewport.remove();renderer.dispose();renderer.forceContextLoss()
  }
 }
}
function tools(){
 const button=(k,title,cls='')=>'<button type="button" data-sp="'+k+'" class="'+cls+'">'+title+'</button>'
 const buttons=(list,cls='sp-row')=>'<div class="'+cls+'">'+list.map(([k,t,c])=>button(k,t,c)).join('')+'</div>'
 const colors=B.swatches.map(c=>'<button type="button" data-sp="c'+c+'" style="background:'+hex(c)+'" aria-label="'+B.colors[c]+'" title="'+B.colors[c]+'"></button>').join('')
 const styles=C.styles.map((s,i)=>button('s'+i,'<i>'+[s.body,s.trim,s.awning].map(c=>'<em style="background:'+hex(c)+'"></em>').join('')+'</i>'+s.name)).join('')
 return '<div class="sp-main" id="spLab">'+
  '<div class="sp-work">'+
   buttons([['crop','取景'],['draw','画笔'],['shop','店面']],'sp-tabs')+
   '<section class="sp-crop">'+
    '<input type="file" id="sp-file" hidden accept="image/jpeg,image/png,image/webp">'+
    buttons([['load','本机照片','sp-blue'],['example','示例'],['figure','我的人仔'],['letters','文字']],'sp-sources')+
    '<div class="sp-row sp-word" hidden><input id="sp-text" aria-label="招牌文字" placeholder="一两个字" maxlength="4" value="云">'+button('word','生成')+'</div>'+
    '<div class="sp-picture"><canvas id="sp-photo" width="420" height="432" aria-label="取景框，拖动移位"></canvas><div></div></div>'+
    '<div class="sp-under">拖动移位 · 滑杆缩放</div>'+
    '<label class="sp-range">缩放<input type="range" min="1" max="6" step=".02" id="sp-zoom"><output id="sp-magnify"></output></label>'+
    '<label class="sp-range">色数<input type="range" min="2" max="12" step="1" id="sp-count"><output id="sp-limit"></output></label>'+
    buttons([['locate','自动取景'],['smooth','合并近色'],['clear','重置取景']])+
    '<p class="sp-help">原图只在本机取色。换图会清除手绘，移动取景框会保留手绘。</p>'+
   '</section>'+
   '<section class="sp-draw" hidden>'+
    '<div class="sp-under">在方格或 3D 招牌上涂色 · 14 × 18 格</div>'+
    '<canvas id="sp-pixels" width="560" height="576" aria-label="招牌画布，点击或拖动涂色"></canvas>'+
    '<div class="sp-swatches">'+colors+'</div>'+
    buttons([['pen','画笔'],['fill','填色'],['sample','吸色'],['erase','擦除']])+
    buttons([['undo','撤销'],['redo','重做'],['wipe','清除手绘']])+
   '</section>'+
   '<section class="sp-shop" hidden>'+
    '<label>店铺名称<input id="sp-name" maxlength="24" placeholder="给新店起个名字"></label>'+
    '<div class="sp-styles">'+styles+'</div>'+
    buttons([['relief','一格浮雕'],['flat','平整招牌']])+
    '<p class="sp-help" id="sp-algorithm"></p>'+
    '<div class="sp-suit"><img id="sp-avatar" alt="配色预览"><div><b>和招牌穿同款</b><p class="sp-help">从原图取头发、面部和衣裤配色。确认后会改变街上人仔，联机时同步造型。</p>'+button('wear','确认换装')+'</div></div>'+
   '</section>'+
  '</div>'+
  '<div class="sp-display">'+
   '<div class="sp-preview"><div class="sp-render"></div><div class="sp-tag">16 × 16</div>'+
    buttons([['front','看正面'],['angle','看立体']],'sp-angles')+
    '<span class="sp-turn">拖动店面旋转</span></div>'+
   '<div class="sp-report"><div><b id="sp-size"></b><small id="sp-steps"></small></div><div><strong id="sp-quote"></strong><small>本机演示估价</small></div></div>'+
   '<div class="sp-audit" role="status"></div>'+
  '</div></div>'
}
window.streetPhotoLab=function studio(options){
 const {show,notice,shelf,player,cleanup,setAvatar,game,blocked,money,text}=options
 function open(snapshot){
  if(blocked?.())return notice('请先结束编辑或回到街上。')
  const prior=snapshot?.field?.length===W*H?snapshot:null
  show('照片小店',tools(),'<button type="button" data-sp="save">收入作品架</button><button type="button" class="sun" data-sp="view">放到街上与查看用料</button>',true)
  const dialog=document.querySelector('#pop'),lab=dialog.querySelector('#spLab')
  dialog.classList.add('sp-lab')
  const $=s=>lab.querySelector(s),btn=k=>dialog.querySelector('[data-sp="'+k+'"]')
  const on=(k,active)=>btn(k).setAttribute('aria-pressed',String(active))
  const file=$('#sp-file'),photo=$('#sp-photo'),pixels=$('#sp-pixels'),name=$('#sp-name')
  const zoom=$('#sp-zoom'),limit=$('#sp-count')
  const undo=[],redo=[]
  let tab='crop',tool='pen',ink=4,edits={},field=[],base=[],live=true,style=prior?.style||0,relief=prior?.relief!==false
  let source,sourceKind,u=.5,v=.5,smooth=true,model,valid=false,painted=false,session=0,pointer=null,job=0,portrait,pending=false
  const message=(s,warn=false)=>{
   const box=$('.sp-audit')
   box.textContent=s;box.classList.toggle('sp-warn',warn)
  }
  const clean=(word,n=24)=>text?text(word,n):String(word||'').trim().slice(0,n)
  const setButtons=()=>{
   btn('undo').disabled=!undo.length;btn('redo').disabled=!redo.length
   btn('wipe').disabled=!Object.keys(edits).length
   for(const k of ['pen','fill','sample','erase'])on(k,k===tool)
   for(const c of B.swatches)on('c'+c,c===ink)
   C.styles.forEach((_,i)=>on('s'+i,style===i))
   on('relief',relief);on('flat',!relief);on('smooth',smooth)
   for(const k of ['load','example','figure','letters'])on(k,k===sourceKind)
   $('.sp-word').hidden=sourceKind!=='letters'
   btn('wear').disabled=!setAvatar||!portrait
  }
  function setTab(t){
   tab=t
   for(const k of ['crop','draw','shop']){
    $('.sp-'+k).hidden=t!==k
    on(k,t===k)
   }
   if(t==='shop')showAvatar()
   if(dialog.clientWidth<640)dialog.scrollTop=0
   setButtons()
  }
  function paintGrid(){
   const c=pixels.getContext('2d')
   field=base.map((v,i)=>edits[i]??v)
   for(let i=0;i<field.length;i++){
    c.fillStyle=hex(field[i]);c.fillRect((i%W)*40,Math.floor(i/W)*32,40,32)
   }
   c.strokeStyle='#0b2a4630';c.lineWidth=1.3
   c.beginPath()
   for(let i=1;i<W;i++){c.moveTo(i*40,0);c.lineTo(i*40,576)}
   for(let i=1;i<H;i++){c.moveTo(0,i*32);c.lineTo(560,i*32)}
   c.stroke()
  }
  function drawSource(){
   const crop=C.crop(source.width,source.height,+zoom.value,u,v)
   const ctx=photo.getContext('2d')
   ctx.drawImage(source,...crop,0,0,photo.width,photo.height)
   $('#sp-magnify').textContent=(+zoom.value).toFixed(1)+'×'
   $('#sp-limit').textContent=limit.value
   base=C.quantize(C.extract(source,crop),+limit.value,smooth)
   paintGrid()
  }
  function build(){
   if(!live)return
   clearTimeout(job);job=0
   const s=C.styles[style]
   try{
    model=C.build(field,style,relief)
    viewer.show(model.parts)
    const {parts,mosaicCount,colorCount,check}=model
    const quote=window.StreetAPI?.estimate?.(parts)
    $('.sp-preview').style.setProperty('--sp-sky',s.sky)
    $('#sp-size').textContent=s.name+' · '+parts.length+' 件'
    $('#sp-steps').textContent=check.steps+' 步 · '+check.sku+' 种配色件 · 招牌 '+colorCount+' 色'
    $('#sp-quote').textContent=quote?money(quote.unit_cents):'待核价'
    $('#sp-algorithm').textContent='招牌从逐格堆叠的 504 块薄板，合并为 '+mosaicCount+' 件。'+(model.raised?'有足够支撑的色块向前凸出一格。':'面板上的像素铺成一层。')
    message('连接检查通过 · 招牌 '+mosaicCount+' 件 · 街沿完整')
    valid=true
   }catch(e){
    valid=false;message('当前版本无法使用 · '+e.message,true)
   }
   btn('save').disabled=btn('view').disabled=!valid||pending
  }
  function waitBuild(){
   clearTimeout(job);job=setTimeout(build,95)
  }
  function remember(){
   undo.push({...edits})
   if(undo.length>60)undo.shift()
   redo.length=0
  }
  function flood(i){
   if(ink===field[i])return
   const seen=new Set([i]),stack=[i]
   while(stack.length){
    const j=stack.pop()
    edits[j]=ink
    for(const n of [j-W,j+W,j%W?j-1:-1,j%W===W-1?-1:j+1]){
     if(n<0||n>=field.length||seen.has(n)||field[n]!==field[i])continue
     seen.add(n);stack.push(n)
    }
   }
  }
  let sampling=false,point=-1
  function brush(i,first){
   if(first){
    point=-1;sampling=tool==='sample'
    if(sampling){ink=field[i];tool='pen';setButtons();return}
    remember()
   }
   if(sampling||point===i||(!first&&tool==='fill'))return
   if(tool==='fill')flood(i)
   else{
    const start=point<0?i:point,dx=i%W-start%W,dy=Math.floor(i/W)-Math.floor(start/W)
    const steps=Math.max(1,Math.abs(dx),Math.abs(dy))
    for(let j=0;j<=steps;j++){
     const cell=start+Math.round(j*dx/steps)+W*Math.round(j*dy/steps)
     if(tool==='erase')delete edits[cell]
     else edits[cell]=ink
    }
   }
   point=i;painted=true;paintGrid();setButtons();waitBuild()
  }
  function done(){
   if(painted){painted=false;build()}
  }
  let viewer
  try{viewer=stage($('.sp-render'),{enabled:()=>tab==='draw',at:brush,up:done})}
  catch(e){dialog.classList.remove('sp-lab');options.hide?.();notice('当前设备无法启动立体预览');return}
  function showAvatar(){
   const box=$('.sp-suit')
   box.hidden=!setAvatar||!source||!['load','example'].includes(sourceKind)
   if(box.hidden)return
   if(!portrait){
    const points=sourceKind==='example'?[[.48,.15],[.56,.33],[.43,.59],[.588,.795]]:I.locate(source)||[[.5,.12],[.51,.25],[.47,.46],[.55,.77]]
    portrait={...player.avatar}
    I.keys.forEach((k,i)=>portrait[k]=I.sample(source,points[i],k))
    $('#sp-avatar').src=game.preview(portrait,true)
    btn('wear').textContent='确认换装'
   }
  }
  function position(state){
   zoom.value=state.zoom;zoom.dataset.old=zoom.value;u=state.u;v=state.v
  }
  function locate(){
   if(sourceKind==='example'){position(C.coordinates(source.width,source.height,1.64,.5,.326));return}
   const face=sourceKind==='load'&&I.locate(source)
   if(!face){position({zoom:1,u:.5,v:.5});return}
   const height=(face[1][1]-face[0][1])/.8
   const mag=Math.min(source.width/C.ratio,source.height)/(source.height*Math.max(.05,height)*1.82)
   position(C.coordinates(source.width,source.height,mag,face[0][0],face[0][1]+height*.69))
  }
  function begin(image,kind){
   session++;pending=false
   source=image;sourceKind=kind;portrait=null;edits={};undo.length=redo.length=0
   locate()
   if(kind==='figure')limit.value=11
   if(kind==='letters')limit.value=2
   if(kind==='example'||kind==='load')limit.value=7
   setTab('crop');drawSource()
   if(kind==='prior'){base=prior.field.slice();paintGrid();setTab('draw')}
   build()
  }
  function word(){
   const value=Array.from(clean($('#sp-text').value,4)).slice(0,2).join('')
   if(!value){message('请先输入一两个字',true);return}
   begin(lettering(value,15,1),'letters')
  }
  name.value=prior?.name||clean(player.name+'影像馆')
  zoom.oninput=()=>{
   const [x,y,w,h]=C.crop(source.width,source.height,+zoom.dataset.old||1,u,v)
   position(C.coordinates(source.width,source.height,+zoom.value,(x+w/2)/source.width,(y+h/2)/source.height))
   zoom.dataset.old=zoom.value;drawSource();waitBuild()
  }
  $('#sp-text').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();word()}}
  limit.oninput=()=>{drawSource();waitBuild()}
  photo.onpointerdown=e=>{
   if(e.button!==0)return
   e.preventDefault();photo.setPointerCapture(e.pointerId)
   pointer={x:e.clientX,y:e.clientY,u,v,id:e.pointerId}
  }
  photo.onpointermove=e=>{
   if(pointer?.id!==e.pointerId)return
   const r=photo.getBoundingClientRect(),[,,w,h]=C.crop(source.width,source.height,+zoom.value)
   const bound=v=>Math.max(0,Math.min(1,v))
   u=bound(pointer.u-(e.clientX-pointer.x)*w/r.width/Math.max(1,source.width-w))
   v=bound(pointer.v-(e.clientY-pointer.y)*h/r.height/Math.max(1,source.height-h))
   drawSource();waitBuild()
  }
  photo.onlostpointercapture=()=>{pointer=null;build()}
  function cell(e){
   const r=pixels.getBoundingClientRect()
   const x=Math.floor(W*(e.clientX-r.left)/r.width),y=Math.floor(H*(e.clientY-r.top)/r.height)
   return x>=0&&x<W&&y>=0&&y<H?y*W+x:-1
  }
  pixels.onpointerdown=e=>{
   if(e.button!==0||cell(e)<0)return
   e.preventDefault();pixels.setPointerCapture(e.pointerId);brush(cell(e),true)
  }
  pixels.onpointermove=e=>{if(pixels.hasPointerCapture(e.pointerId)&&cell(e)>=0)brush(cell(e),false)}
  pixels.onlostpointercapture=done
  file.onchange=async()=>{
   const image=file.files?.[0]
   file.value=''
   if(!image)return
   const mark=++session
   pending=btn('save').disabled=btn('view').disabled=true
   message('正在本机读取图片…')
   try{
    const next=await I.read(image)
    if(!live||mark!==session)return
    begin(next,'load')
   }catch(e){
    if(live&&mark===session){
     pending=false;btn('save').disabled=btn('view').disabled=!valid;message(e.message,true)
    }
   }
  }
  const work=()=>({name:clean(name.value)||C.styles[style].name,parts:model.parts,source:'照片小店'})
  function click(e){
   const op=e.target.closest('[data-sp]')?.dataset.sp
   if(!op)return
   e.stopPropagation()
   if(['crop','draw','shop'].includes(op))return setTab(op)
   if(['pen','fill','sample','erase'].includes(op)){tool=op;setButtons();return}
   if(op==='load')return file.click()
   if(op==='example')return begin(I.example(),'example')
   if(op==='figure')return begin(fromAvatar(player.avatar),'figure')
   if(op==='letters'){if(!$('#sp-text').value.trim())$('#sp-text').value='云';word();$('#sp-text').select();return}
   if(op==='word')return word()
   if(op==='front'||op==='angle')return viewer.front(op==='front')
   if(op==='wear'&&portrait&&setAvatar){
    if(setAvatar({...portrait})===false)return message('未能保存换装，请检查本机空间。',true)
    btn('wear').textContent='已换装';message('人仔已换上原图配色，回到街上就能看见。');return
   }
   if(op==='save'||op==='view'){
    if(job)build()
    if(!valid||pending)return
    if(op==='save'){
     if(shelf.saveWork(work()))message('已收入作品架 · 只保存积木图纸')
     return
    }
    const current=work(),snapshot={field:field.slice(),style,relief,name:current.name}
    shelf.showcase(current,()=>open(snapshot))
    return
   }
   if(op==='smooth'){smooth=!smooth;drawSource()}
   if(op==='locate'){locate();drawSource()}
   if(op==='clear'){position({zoom:1,u:.5,v:.5});drawSource()}
   if(op==='relief'||op==='flat')relief=op==='relief'
   if(/^s[012]$/.test(op))style=+op[1]
   if(/^c\d+$/.test(op)){ink=+op.slice(1);if(tool!=='fill')tool='pen';setButtons();return}
   if(op==='undo'&&undo.length){redo.push({...edits});edits=undo.pop()}
   if(op==='redo'&&redo.length){undo.push({...edits});edits=redo.pop()}
   if(op==='wipe'){remember();edits={}}
   paintGrid();setButtons();build()
  }
  function key(e){
   if(tab!=='draw'||!(e.ctrlKey||e.metaKey)||e.code!=='KeyZ')return
   e.preventDefault();btn(e.shiftKey?'redo':'undo').click()
  }
  dialog.addEventListener('keydown',key)
  dialog.addEventListener('click',click)
  cleanup(()=>{
   live=false;session++;clearTimeout(job)
   dialog.removeEventListener('keydown',key)
   dialog.removeEventListener('click',click)
   dialog.classList.remove('sp-lab')
   viewer.dispose()
   source=null;photo.width=photo.height=0;file.value=''
  })
  if(snapshot?.capture instanceof HTMLCanvasElement){
   name.value=clean(snapshot.name||'街角留影');limit.value=9;begin(snapshot.capture,'street')
  }else begin(prior?fromField(prior.field):I.example(),prior?'prior':'example')
 }
 return {calls:{photoShop:()=>open()},open}
}
})()
