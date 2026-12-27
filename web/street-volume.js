// All pixels stay in the browser. The only persistent output is a checked brick list.
;(function(){
'use strict'
const V=StreetVolumeCore,C=V.create(window)
const $=(s,parent=document)=>parent.querySelector(s)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const hexc=c=>LIB.e.colors[c].hex
const button=(id,label,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-vo="'+id+'" '+attrs+'>'+label+'</button>'
const toggle=(id,on)=>$('[data-vo="'+id+'"]')?.setAttribute('aria-pressed',String(!!on))
const range=(key,label,min,max)=>'<label class="voRange"><b>'+label+'</b><input type="range" id="vo-'+key+'" min="'+min+'" max="'+max+'" step="1"><output id="vo-'+key+'Out"></output></label>'
function makeView(image,kind){
 return {image,kind,edits:new Int16Array(image.width*image.height),threshold:kind==='blank'?0:38,seed:null,crop:null,history:[]}
}
function sketch(v){
 const {width,height,data,mask}=v.result
 // Returning from the parts page keeps a low-resolution cutout, without
 // the original photo, metadata, removed background or undo buffer.
 const raw=V.raster(width,height)
 for(let i=0;i<mask.length;i++)if(mask[i])raw.data.set(data.subarray(i*4,i*4+4),i*4)
 const view=makeView(raw,'cutout')
 view.threshold=0;view.retainIslands=true
 return view
}
async function load(file){
 if(!file||!/^image\/(?:jpeg|webp|png)$/.test(file.type)||file.size>20*1024*1024)
  throw Error('请选择 20 MB 以内的 JPEG、PNG 或 WebP 照片。')
 let source
 try{
  // Preserve the alpha channel of transparent product cutouts.
  if(typeof createImageBitmap==='function')try{source=await createImageBitmap(file)}catch{}
  if(!source)source=await PhotoInput.read(file)
  const {width:w,height:h}=source
  if(Math.min(w,h)<16||Math.max(w,h)/Math.min(w,h)>12)throw Error('请用短边至少 16 像素的照片，长宽比不超过 12。')
  const scale=232/Math.max(w,h)
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingQuality='high';ctx.drawImage(source,0,0,canvas.width,canvas.height)
  return V.raster(canvas.width,canvas.height,ctx.getImageData(0,0,canvas.width,canvas.height).data)
 }finally{source?.close?.()}
}
function cutout(view){
 const a=view.image,result=view.result=C.segment(a,view)
 const src=document.createElement('canvas')
 src.width=a.width;src.height=a.height
 const ctx=src.getContext('2d'),data=ctx.createImageData(a.width,a.height)
 data.data.set(result.data)
 for(let i=0;i<result.mask.length;i++)data.data[4*i+3]=result.mask[i]?255:Math.round(a.data[4*i+3]*.18)
 ctx.putImageData(data,0,0)
 view.raster=src
}
function thumbnail(canvas,v){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,w,h)
 if(!v?.result.box)return
 const {box:[l,t,r,b],data,mask,width,height}=v.result
 const src=document.createElement('canvas');src.width=width;src.height=height
 const s=src.getContext('2d'),image=s.createImageData(width,height)
 image.data.set(data)
 for(let i=0;i<mask.length;i++)image.data[4*i+3]=mask[i]?255:0
 s.putImageData(image,0,0)
 const scale=Math.min((w-4)/(r-l),(h-4)/(b-t))
 const sizeX=(r-l)*scale,sizeY=(b-t)*scale
 ctx.drawImage(src,l,t,r-l,b-t,(w-sizeX)/2,(h-sizeY)/2,sizeX,sizeY)
}
function layout(icon){
 return '<section id="voLab" data-page="preview">'+
  '<input id="voFile" type="file" accept="image/png,image/jpeg,image/webp" hidden>'+
  '<nav class="voSamples">'+V.examples.map((o,i)=>button('ex'+i,'<canvas id="voEx'+i+'" width="68" height="68"></canvas>'+o.name)).join('')+
   button('photo',icon('camera')+'换正面照片','voPrimary')+'</nav>'+
  '<aside class="voMobile">'+button('edit','抠图与修形')+button('preview','看立体作品')+'</aside>'+
  '<div class="voGrid"><section class="voInputs">'+
   '<div class="voFaces">'+button('face0','<canvas id="voFace0" width="60" height="60"></canvas>正面 · 取色')+
    button('face1','<canvas id="voFace1" width="60" height="60"></canvas>右侧 · 厚度')+'</div>'+
   '<div class="voPad"><canvas id="voInk" width="720" height="464" aria-label="轮廓取景区，按住拖动框选或修形"></canvas>'+
    '<div class="voAbsent">'+button('load','添加右侧照片','voPrimary')+'<span>从正面向右绕 90° 拍摄<br>物体的正面应朝照片左边</span></div></div>'+
   '<div class="voTools">'+button('load','换照片')+button('crop','框选')+button('restore','补回')+button('erase','擦除')+button('draw','画笔')+
   button('undo','撤销','','title="撤销" aria-label="撤销"')+'</div>'+
   '<div class="voTools voOptions">'+button('blank','空白画布')+button('reset','重置')+button('sample','点选底色')+
    button('reverse','左右互换')+'</div>'+
   '<div id="voFix">'+range('threshold','去背景',0,118)+'</div>'+
   '<div id="voBrush">'+range('tip','笔宽',2,19)+'<div class="voSwatches">'+
    [1,322,15,0,4,25,14,19,70,2,288,29,85,72].map(c=>button('ink'+c,'','voPaint','style="--pigment:'+hexc(c)+'" title="'+B.colors[c]+'" aria-label="'+B.colors[c]+'"')).join('')+'</div></div>'+
   '<p id="voNote" class="voNote"></p>'+
  '</section><section class="voDesign">'+
   '<div id="voStage" title="拖动旋转，滚轮缩放"><canvas></canvas><div class="voModes">'+button('front','正面')+button('rear','背面')+button('top','俯视')+'</div>'+
    '<span id="voDims"></span><div id="voFault" role="status" hidden></div></div>'+
   '<div class="voStats"><div><b id="voCount"></b><small id="voShape"></small></div><span id="voDyes"></span></div>'+
   '<div class="voStyles">'+button('useSide','双影')+button('round','圆角')+button('smooth','合色带')+button('openTop','开口','','title="从顶部留出凹槽，窄小的顶部无法开口"')+button('slice','看切层')+'</div>'+
   '<div id="voTune">'+range('size','目标宽',6,14)+range('depth','厚度',3,12)+range('colors','色数',2,8)+'</div>'+
   '<div id="voSlice" hidden>'+range('layer','高度',1,18)+'<p class="voNote">从下往上查看每层，拖动作品旋转。颜色、价钱和输出始终按全件计算。</p></div>'+
   '<details class="voExplain"><summary class="voNote" id="voAudit" aria-live="polite"></summary><p id="voAnalysis"></p></details>'+
  '</section></div>'+
  '<div class="voBottom"><label><span>作品名</span><input id="voName" maxlength="22" autocomplete="off" placeholder="我的小摆件"></label>'+
   '<small>照片只在本机处理。轮廓交叠只能近似外形，凹槽和被挡住的部位可能填实。请试拼复核。</small></div>'+
  '</section>'
}
window.streetVolume=function({show,hide,notice,cleanup,shelf,guide,stamp,blocked,icon,text,money}){
 function open(prior){
  if(blocked?.())return notice('请先结束编辑或回到街上。')
  show('双影造物台',layout(icon),button('guide',icon('boxes')+'跟拼')+button('save',icon('shelf')+'收入作品架')+
   button('view',icon('map-pin')+'看用料与摆放','sun'),true)
  const dialog=$('#pop'),root=$('#voLab')
  dialog.classList.add('voPop')
  const el=id=>$('#vo-'+id),act=id=>$('[data-vo="'+id+'"]',dialog)
  const names=$('#voName'),pad=$('#voInk'),ctx=pad.getContext('2d'),file=$('#voFile')
  let live=true,viewer,job=0,seq=0,busy=false,pointer=null,rect=null,current=0,tool='crop',brush=1,viewMode='front',slicing=false
  let views=[],options={},sample=-1,model=null,side=true,inkSize=8,tip='',picker=0
  try{viewer=kitViewer($('#voStage'))}
  catch{dialog.classList.remove('voPop');hide();return notice('此设备未能启动三维预览。')}
  const selected=()=>views[current]
  const label=(id,s)=>{el(id+'Out').textContent=s}
  const set=(id,n)=>{el(id).value=n}
  function makeSample(i){
   const v=makeView(C.sample(i),'sample')
   cutout(v);thumbnail($('#voEx'+i),v)
  }
  V.examples.forEach((_,i)=>makeSample(i))
  function mobile(mode){
   root.dataset.page=mode
   for(const k of ['edit','preview'])toggle(k,k===mode)
  }
  function name(){return text(names.value,22)||'我的小摆件'}
  const brushMode=()=>['draw','restore','erase'].includes(tool)
  function instructions(){
   let s=''
   const v=selected()
   if(tip)s=tip
   else if(!v)s='没有侧照时，厚度按正面推算。也可以画一个侧面轮廓。'
   else if(tool==='draw')s=current?'画出侧面轮廓，侧面只确定厚度。':'选色后拖动绘制，可补画轮廓、眼睛和色带。'
   else if(tool==='sample')s='点照片背景，去掉相连的相近颜色。强度越高，去掉的范围越大。'
   else if(tool==='erase')s='拖动擦去不需要的部分。擦错可撤销。'
   else if(tool==='restore')s='涂过被误删的位置，恢复照片原色。'
   else if(current)s='右侧照片中，物体正面应朝左。'+(options.reverse?'画面已左右互换。':'朝右时点「左右互换」。')
   else s='一张正面照即可。想还原厚度，再加右侧照。拖框只取物体，四周留一点纯色背景。'
   $('#voNote').textContent=s
  }
  function controls(){
   const v=selected()
   for(const k of ['face0','face1'])toggle(k,k==='face'+current)
   for(let i=0;i<V.examples.length;i++)toggle('ex'+i,i===sample)
   for(const k of ['crop','restore','erase','draw','sample'])toggle(k,k===tool)
   for(const k of ['front','rear','top'])toggle(k,k===viewMode)
   for(const k of ['reverse','round','smooth'])toggle(k,options[k])
   for(const k of ['reset','sample','crop','restore','erase','draw','reverse'])act(k).disabled=!v
   if(v?.kind==='blank'){
    for(const k of ['sample','restore'])act(k).disabled=true
   }
   act('reverse').hidden=!current
   act('undo').disabled=!v?.history.length
   act('useSide').textContent=!views[1]?'加侧面':side?'双影合成':'估算厚度'
   toggle('useSide',side&&!!views[1]);toggle('slice',slicing)
   $('#voBrush').hidden=!v||!brushMode()
   $('.voSwatches',root).hidden=tool!=='draw'
   $('#voFix').hidden=!v||brushMode()||v.kind==='blank'
   $('.voAbsent',root).hidden=!!v
   $('#voTune').hidden=slicing
   $('#voSlice').hidden=!slicing
   for(const b of root.querySelectorAll('.voPaint'))b.setAttribute('aria-pressed',String(+b.dataset.vo.slice(3)===brush))
   set('tip',inkSize);label('tip',inkSize)
   for(const k of ['size','colors']){set(k,options[k]);label(k,options[k]+(k==='size'?' 格':' 色'))}
   if(v){set('threshold',v.threshold);label('threshold',v.threshold||'关')}
   for(let i=0;i<2;i++)thumbnail($('#voFace'+i),views[i])
   $('#voFace1').style.transform=options.reverse?'scaleX(-1)':''
   instructions()
  }
  function padDraw(){
   const v=selected(),w=pad.width,h=pad.height
   ctx.clearRect(0,0,w,h)
   if(!v)return
   const {image:a,crop,seed}=v
   const focus=tool!=='crop'&&crop?crop:[0,0,a.width,a.height]
   const [left,top,right,bottom]=focus,fw=right-left,fh=bottom-top
   const s=Math.min((w-22)/fw,(h-22)/fh)
   rect={x:(w-fw*s)/2-left*s,y:(h-fh*s)/2-top*s,s,focus}
   ctx.save()
   if(current&&options.reverse){ctx.translate(w,0);ctx.scale(-1,1)}
   ctx.translate(rect.x,rect.y)
   ctx.beginPath();ctx.rect(left*s,top*s,fw*s,fh*s);ctx.clip()
   ctx.drawImage(v.raster,0,0,a.width*s,a.height*s)
   ctx.lineWidth=1.5;ctx.strokeStyle='#7198aa77'
   ctx.strokeRect(left*s,top*s,fw*s,fh*s)
   if(seed!=null){
    ctx.strokeStyle='#0c394f';ctx.lineWidth=4;ctx.fillStyle='#ffdb4a'
    ctx.beginPath();ctx.arc((seed%a.width+.5)*s,(Math.floor(seed/a.width)+.5)*s,8,0,Math.PI*2)
    ctx.fill();ctx.stroke()
   }
   const box=pointer?.box||(tool==='crop'&&crop)
   if(box){
    const [l,t,r,b]=box
    ctx.fillStyle='#183a5056';ctx.beginPath();ctx.rect(0,0,a.width*s,a.height*s);ctx.rect(l*s,t*s,(r-l)*s,(b-t)*s);ctx.fill('evenodd')
    ctx.strokeStyle='#0f5b73';ctx.lineWidth=3;ctx.setLineDash([12,6]);ctx.strokeRect(l*s,t*s,(r-l)*s,(b-t)*s)
   }
   if(pointer&&brushMode()){
    const [x,y]=pointer.at
    ctx.beginPath();ctx.arc(x*s,y*s,brushRadius()*s,0,2*Math.PI)
    ctx.setLineDash([]);ctx.lineWidth=3;ctx.strokeStyle='#103a54';ctx.stroke()
    ctx.lineWidth=1;ctx.strokeStyle='#fff';ctx.stroke()
   }
   ctx.restore()
  }
  function drawResult(){
   if(!model)return
   const length=model.levels.length
   el('layer').max=length
   const shown=slicing?clamp(+el('layer').value,1,length):length
   label('layer',shown+'/'+length+' 层')
   const parts=shown===length?model.parts:model.baseParts.concat(model.levels.slice(0,shown).flat())
   viewer.update({check:{max:model.check.max},ranges:[parts]})
   $('#voDims').textContent=model.w+' × '+model.d+' 格 · 高约 '+(model.check.max*.32).toFixed(1)+' cm'
   $('#voDims').title='含底板，不含凸点。每板层 3.2 毫米，共 '+model.check.max+' 板层。'
   const quote=StreetAPI.estimate(model.parts)
   $('#voCount').textContent=model.parts.length+' 件 · '+model.review.steps+' 步 · 参考 '+money(quote.unit_cents)
   $('#voShape').textContent='轮廓重合　正面 '+model.front.percent+'%'+(model.side?' · 右侧 '+model.side.percent+'%':' · 单影推算')
   $('#voDyes').innerHTML=model.colors.map(c=>'<i title="'+B.colors[c]+'" style="background:'+hexc(c)+'"></i>').join('')
   if(!model.opening.possible)options.openTop=false
   act('openTop').disabled=!model.opening.possible
   toggle('openTop',options.openTop)
   $('#voAudit').textContent='已核对连接与分步 · '+model.bridges+' 件跨接 · 补托 '+model.support+' 格 · 主体 '+model.singles+' 块单粒砖'+(model.opening.depth?' · 开口深 '+model.opening.depth+' 层':'')
   $('#voAnalysis').textContent='主体 '+model.voxels+' 格，加上 '+model.support+' 格托底，合并成 '+(model.parts.length-model.baseParts.length)+' 件。底板、展台和前沿另计 '+model.baseParts.length+' 件。轮廓重合按当前网格投影的交集占并集比例计算。外形按正面取色，实际咬合和抗倾倒能力仍需试拼。'
   $('.voExplain',root).hidden=false
   $('#voFault').hidden=true
   set('depth',model.d)
   label('depth',model.d+' 格')
  }
  function actions(ok){
   for(const k of ['save','view','guide','slice'])act(k).disabled=!ok||busy
  }
  function build(){
   clearTimeout(job);job=0
   if(!live)return
   try{
    const prior=model?.levels.length
    model=C.build(views[0].result,side?views[1]?.result:null,options)
    if(!slicing||prior!==model.levels.length){el('layer').max=model.levels.length;set('layer',model.levels.length)}
    drawResult();actions(true)
   }catch(e){
    model=null;actions(false);slicing=false
    act('openTop').disabled=true;toggle('openTop',false)
    $('.voExplain',root).hidden=true
    $('#voFault').hidden=false;$('#voFault').textContent=e.message
    for(const q of ['#voCount','#voShape','#voDyes','#voDims','#voAudit'])$(q).textContent=''
    controls()
   }
  }
  function soon(){actions(false);clearTimeout(job);job=setTimeout(build,90)}
  function start(index,state=null){
   seq++;busy=false;tip='';pointer=null;tool='crop';current=0;slicing=false;sample=index
   if(state){
    views=state.views;options=state.options;names.value=state.name;side=state.side;sample=state.sample
   }else{
    views=[false,true].map(right=>makeView(C.sample(index,right),'sample'))
    const {name,size,colors,base,openTop=false}=V.examples[index]
    names.value=name;options={size,colors,base,reverse:false,depth:0,round:true,smooth:true,openTop};side=true
   }
   views.forEach(v=>{if(v)cutout(v)})
   controls();padDraw();build();mobile('preview')
  }
  function remember(v){
   v.history.push({edits:v.edits.slice(),crop:v.crop,threshold:v.threshold,seed:v.seed})
   if(v.history.length>16)v.history.shift()
  }
  function updateView(buildNow=false){
   tip='';cutout(selected());padDraw();controls()
   if(buildNow)build();else soon()
  }
  function changeFace(i){
   current=i;tool=selected()?.kind==='blank'?'draw':'crop';tip='';pointer=null
   padDraw();controls();mobile('edit')
  }
  function replace(index,v){
   if(index===0&&views[1]?.kind==='sample')views[1]=null
   if(index===0&&views[0]?.kind==='sample')names.value='我的小摆件'
   if(index===0)options.openTop=false
   views[index]=v;current=index;sample=-1;side=!!views[1]
   options.depth=0;options.reverse=false
   pointer=null;tool=v.kind==='blank'?'draw':'crop'
   mobile('edit');updateView(true)
  }
  async function attach(f,index){
   if(!f)return
   const id=++seq
   busy=true;tip='正在读取照片…';instructions();actions(false)
   try{
    const image=await load(f)
    if(!live||id!==seq)return
    replace(index,makeView(image,'photo'))
   }catch(e){if(live&&id===seq){tip=e.message;instructions()}}
   finally{if(live&&id===seq){busy=false;actions(!!model&&!job)}}
  }
  file.onchange=()=>{const f=file.files?.[0];file.value='';attach(f,picker)}
  function brushRadius(){
   const [l,t,r,b]=rect.focus
   return Math.max(1,inkSize*Math.max(r-l,b-t)/200)
  }
  function point(e){
   const r=pad.getBoundingClientRect(),[left,top,right,bottom]=rect.focus
   const u=current&&options.reverse?r.right-e.clientX:e.clientX-r.left
   return [clamp(Math.floor((u*pad.width/r.width-rect.x)/rect.s),left,right-1),
    clamp(Math.floor(((e.clientY-r.top)*pad.height/r.height-rect.y)/rect.s),top,bottom-1)]
  }
  function paint(at){
   const v=selected(),value=tool==='erase'?-1:tool==='restore'?-2:brush+1
   V.stroke(v.edits,v.image.width,v.image.height,pointer.at,at,brushRadius(),value)
   pointer.at=at;cutout(v);padDraw();actions(false)
  }
  pad.onpointerdown=e=>{
   if(busy||pointer||!selected()||e.button!==0)return
   const v=selected(),at=point(e)
   if(tool==='sample'){
    remember(v);v.seed=at[0]+v.image.width*at[1]
    if(v.threshold===0)v.threshold=38
    updateView(true);return
   }
   pointer={id:e.pointerId,at};pad.setPointerCapture(e.pointerId)
   if(brushMode()){remember(v);paint(at)}
  }
  pad.onpointermove=e=>{
   if(pointer?.id!==e.pointerId)return
   const [x,y]=point(e)
   if(tool==='crop'){
    const [u,v]=pointer.at
    pointer.box=[Math.min(x,u),Math.min(y,v),Math.max(x,u)+1,Math.max(y,v)+1];padDraw()
   }else if(brushMode())paint([x,y])
  }
  pad.onpointercancel=pad.onpointerup=pad.onlostpointercapture=e=>{
   if(pointer?.id!==e.pointerId)return
   const box=pointer.box,v=selected()
   if(tool==='crop'&&box&&box[2]-box[0]>=5&&box[3]-box[1]>=5){remember(v);v.crop=box;v.seed=null}
   pointer=null;updateView(true)
  }
  pad.ondragover=e=>e.preventDefault()
  pad.ondrop=e=>{e.preventDefault();attach(e.dataTransfer.files[0],current)}
  let rangeStarted=false
  el('threshold').oninput=e=>{
   if(!rangeStarted){remember(selected());rangeStarted=true}
   selected().threshold=+e.target.value;updateView()
  }
  el('threshold').onchange=()=>{rangeStarted=false;build()}
  el('tip').oninput=e=>{inkSize=+e.target.value;label('tip',inkSize)}
  el('layer').oninput=drawResult
  for(const k of ['size','depth','colors']){
   el(k).oninput=e=>{
    options[k]=+e.target.value
    label(k,options[k]+(k==='colors'?' 色':' 格'))
    if(k==='size')options.depth=0
    soon()
   }
   el(k).onchange=build
  }
  function click(e){
   const b=e.target.closest('[data-vo]')
   if(!b||b.disabled||busy||pointer)return
   const op=b.dataset.vo,v=selected()
   if(/^ex[0-2]$/.test(op)){start(+op[2]);return}
   if(/^face[01]$/.test(op)){changeFace(+op[4]);return}
   if(['edit','preview'].includes(op)){mobile(op);return}
   if(op==='photo'||op==='load'){picker=op==='photo'?0:current;file.click();return}
   if(op==='blank'){replace(current,makeView(V.raster(192,192),'blank'));return}
   if(op==='undo'){
    if(!v?.history.length)return
    Object.assign(v,v.history.pop());updateView(true);return
   }
   if(op==='reset'){
    remember(v);v.crop=null;v.edits.fill(0);v.seed=null;v.threshold=v.kind==='blank'||v.kind==='cutout'?0:38
    tool=v.kind==='blank'?'draw':'crop';updateView(true);return
   }
   if(['crop','restore','erase','draw','sample'].includes(op)){tool=op;tip='';controls();padDraw();return}
   if(/^ink\d+$/.test(op)){brush=+op.slice(3);controls();return}
   if(['front','rear','top'].includes(op)){viewMode=op;viewer.setMode(op);controls();return}
   if(['round','smooth','reverse','openTop'].includes(op)){
    options[op]=!options[op];if(op==='reverse')side=true
    controls();padDraw();build();return
   }
   if(op==='useSide'){
    if(!views[1]){picker=1;file.click();return}
    side=!side;options.depth=0;controls();build();return
   }
   if(op==='slice'){
    slicing=!slicing;if(slicing)set('layer',Math.ceil(model.levels.length/2))
    controls();drawResult();return
   }
   if(!model||job)return
   const work={name:name(),parts:model.parts,source:'双影造物台'}
   if(op==='save'){
    if(shelf.saveWork(work)){
     if(model.side)stamp?.('volume')
     $('#voAudit').textContent='已收入作品架 · '+(model.side?'只保存积木图纸和名称。':'再补一张侧面照并收藏可得雕塑师印章。')
    }
   }else if(op==='guide'||op==='view'){
    const state={views:views.map(v=>v&&sketch(v)),options:{...options},side,name:work.name,sample}
    const back=()=>open(state)
    if(op==='view')shelf.showcase(work,back);else guide(work,back)
   }
  }
  dialog.addEventListener('click',click)
  cleanup(()=>{
   live=false;seq++;clearTimeout(job);dialog.removeEventListener('click',click)
   dialog.classList.remove('voPop');viewer.dispose();views=[];model=null;file.value=''
  })
  start(0,prior?.views?prior:null)
 }
 return {calls:{volume:()=>open()},open}
}
})()
