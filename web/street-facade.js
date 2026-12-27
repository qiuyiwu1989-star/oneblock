// 相片街角 · perspective and colour inference always happen inside the tab.
// Only a validated design and the user's written request can reach the writer.
function streetFacade({show,hide,btn,esc,text,icon,game,lots,stamp,cleanup,blocked,money,notice,shelf,market,branch,guide,tryOn}){
 const $=s=>document.querySelector(s),A=StreetAPI,F=FacadeVision,P=FacadePlan,D=StreetFacadeBricks,S=StreetSeries
 const keys={wall:'墙面',trim:'门窗',top:'屋顶',awning:'雨篷'}
 const actions=['门窗布局','屋顶','颜色','街边陈设']
 const places=['海湾','樱花','森野','金秋','雪原','星夜']
 const views={front:'正面',rear:'背面',roof:'俯看',split:'拆层'}
 const groups=['原照','改搭','用料'],measure=(from,to)=>P.compare(B,from.parts,to.parts)
 let photo,img,analysis,quad,drag=null,role='',initial,work,owner='',sample=-1,history=[],held,toast='',tab=0,mode='front',scene,ready=false,working=false,marker=true,focus=0,epoch=0,wish='',photos,style=0,triple=null,before=false
 const clean=s=>text(s,12)||'我的街角'
 const make=config=>{
  const model=D.build(P.validate(config))
  return S.decorate({...model,config:P.validate(model.config),source:'相片街角',name:clean(owner||model.name)})
 }
 function release(){
  if(scene){scene.dispose();scene=null}
 }
 function loadExamples(){
  if(window.FacadePhotos)return Promise.resolve(window.FacadePhotos)
  if(!photos)photos=new Promise((res,rej)=>{
   const script=document.createElement('script')
   script.src='web/street-facade-example.js'
   script.onload=()=>res(window.FacadePhotos)
   script.onerror=()=>{photos=null;rej(Error('本地示例图片未找到，可以选择自己的照片。'))}
   document.head.appendChild(script)
  })
  return photos
 }
 async function load(n,file){
  if(working||blocked())return
  if(!file&&!F.sample[n])return
  show('相片街角','<p>正在本机读取图片和门窗轮廓…</p>',btn('close','取消'))
  const request=++epoch
  cleanup(()=>{++epoch})
  try{
   let fresh
   if(file)fresh=await PhotoInput.read(file)
   else{
    const a=new Image();a.src=(await loadExamples())[n]
    await a.decode()
    fresh=document.createElement('canvas');fresh.width=a.width;fresh.height=a.height
    fresh.getContext('2d').drawImage(a,0,0)
   }
   if(request!==epoch)return
   const data=fresh.getContext('2d',{willReadFrequently:true}).getImageData(0,0,fresh.width,fresh.height)
   const box=file?F.corners(.10,.08,.9,.94):F.refs[n].map(p=>p.slice())
   const result=F.read(data,box)
   const config={...result.raw,sign:file?'none':F.sample[n][1],scene:file?'none':n?'bench':'tree'}
   const prepared=D.build(config)
   S.decorate(prepared)
   photo=fresh;img=data;quad=box;analysis=result
   owner=file?'我的街角':F.sample[n][0]
   sample=file?-1:n;held=new Set();wish='';history=[];tab=0;mode='front';focus=0;role='';drag=null
   initial=work=make(config)
   toast=file?'先拖动四角框住整栋正面，再点「按框重读」。':'店铺用途是示例设定。窗排、层数、门位和颜色由本机读图推测。'
   marker=true;style=n===1?3:0;before=false
   mount()
  }catch(e){
   if(request!==epoch)return
   show('未能打开图片','<p>'+esc(e.message)+'</p>',btn('fcStart','加载内置示例','camera')+btn('fcChoose','换一张','camera','primary'))
  }
 }
 function open(){
  if(blocked())return
  if(photo&&work){before=false;mount()}
  else load(0)
 }
 function file(){
  const input=document.createElement('input')
  input.type='file';input.accept='image/png,image/jpeg,image/webp'
  const id=epoch
  input.onchange=()=>{if(input.files[0]&&id===epoch)load(-1,input.files[0])}
  input.click()
 }
 function forget(){
  if(working)return
  if(photo)photo.width=photo.height=1
  initial=work=analysis=photo=img=quad=null
  wish='';owner='';history=[]
  hide();notice('已清除本次照片和草图。已收藏的图纸仍在作品架。')
 }
 function markPhoto(){
  const cv=$('#fcImage')
  if(!cv||!photo)return
  const w=cv.width,h=cv.height,r=Math.max(1,w/305)
  const c=cv.getContext('2d')
  c.drawImage(photo,0,0,w,h)
  if(!marker)return
  c.beginPath();c.rect(0,0,w,h)
  quad.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x*w,y*h))
  c.closePath();c.fillStyle='#0b213d72';c.fill('evenodd')
  c.beginPath();quad.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x*w,y*h));c.closePath()
  c.strokeStyle='#fbea91';c.lineWidth=1.65*r;c.stroke()
  if(!dirty()){
   const map=F.frame(quad)
   c.lineWidth=1.2*r;c.strokeStyle='#69fff6';c.fillStyle='#35f2de17';c.setLineDash([3*r,2*r])
   for(const row of analysis.outlines){
    for(const [a,b] of row.spans){
     c.beginPath()
     F.corners(a,row.y,b,row.end).map(([u,v])=>map(u,v)).forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x*w,y*h))
     c.closePath();c.fill();c.stroke()
    }
   }
   c.setLineDash([])
  }
  for(const [i,[x,y]] of quad.entries()){
   c.beginPath();c.arc(x*w,y*h,Math.min(w,h)*.029,0,Math.PI*2)
   c.fillStyle=i===drag?'#fff':'#ffe273';c.fill();c.strokeStyle='#453627';c.lineWidth=1.3*r;c.stroke()
   c.font='bold '+Math.min(w,h)*.035+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#182d41';c.fillText(i+1,x*w,y*h)
  }
 }
 const dirty=()=>JSON.stringify(quad)!==analysis?.frame
 function bind(){
  const c=$('#fcImage')
  c.width=photo.width;c.height=photo.height
  if(!analysis.frame)analysis.frame=JSON.stringify(quad)
  markPhoto()
  const xy=e=>{
   const b=c.getBoundingClientRect()
   return [(e.clientX-b.x)/b.width,(e.clientY-b.y)/b.height].map(v=>Math.max(0,Math.min(1,v)))
  }
  let saved
  c.onpointerdown=e=>{
   if(working)return
   const [x,y]=xy(e)
   if(role){
    const colors=[0,1,2].map(k=>{
     let sum=0
     for(let v=-3;v<4;v++)for(let u=-3;u<4;u++){
      const i=Math.max(0,Math.min(img.width-1,Math.floor(x*img.width)+u)),j=Math.max(0,Math.min(img.height-1,Math.floor(y*img.height)+v))
      sum+=img.data[4*(j*img.width+i)+k]
     }
     return sum/49
    })
    const which=role;role=''
    set(which,F.color(colors));return
   }
   const d=quad.map(([a,b])=>Math.hypot(x-a,y-b)),min=Math.min(...d)
   if(min>.125)return
   c.setPointerCapture(e.pointerId);saved=quad.map(p=>p.slice());drag=d.indexOf(min);marker=true;markPhoto()
  }
  c.onpointermove=e=>{
   if(drag===null||!c.hasPointerCapture(e.pointerId))return
   quad[drag]=xy(e);markPhoto()
  }
  c.onlostpointercapture=()=>{
   if(drag===null)return
   drag=null
   try{F.frame(quad);toast='已调整角点。点「按框重读」后再更新设计。'}catch(e){quad=saved;toast=e.message}
   markPhoto();panel()
  }
 }
 function scan(){
  if(working)return
  try{
   const v=F.read(img,quad)
   v.frame=JSON.stringify(quad);analysis=v;role='';marker=true
   const next={...v.raw,scene:work.config.scene,sign:work.config.sign}
   apply(P.merge(work.config,'读图，自由发挥',[...held],next),'已按新角点读图。保留锁定的部分、店招和陈设。')
   markPhoto()
  }catch(e){message(e.message)}
 }
 function message(s){toast=s;if($('#fcNote'))$('#fcNote').textContent=s}
 function mount(){
  show('相片街角','<div class="fcRoot"><header class="fcBar"><div>'+btn('close','','chevron-left','','aria-label="回街上"')+
   '<h2>相片街角</h2><span>把熟悉的地方搭回来</span></div><nav>'+btn('fcChoose','<span>换照片</span>','camera','','aria-label="换照片"')+btn('fcUndo','<span>撤销</span>','undo-2','','aria-label="撤销"')+
   btn('fcSave','收藏','shelf','fcInk')+'</nav></header>'+
   '<div class="fcMain"><section class="fcVisual"><div class="fcTitle"><input maxlength="12" aria-label="建筑名称" id="fcName" value="'+esc(owner)+'">'+
    '<div id="fcViews">'+Object.entries(views).map(([k,v])=>btn('fcView:'+k,v)).join('')+'</div></div>'+
   '<div id="fcStage"></div><div id="fcCaption"></div></section>'+
   '<aside class="fcPanel"><div class="fcTabs">'+groups.map((t,i)=>btn('fcTab:'+i,t,['camera','hammer','boxes'][i])).join('')+'</div>'+
   '<div class="fcScroll"><div id="fcRef"><div class="fcPhoto"><canvas id="fcImage" aria-label="拖动编号点调整建筑正面范围"></canvas></div></div>'+
   '<div id="fcControls"></div><div role="status" id="fcNote"></div></div>'+
   '<footer><div class="fcLine"><b id="fcSummary"></b><strong id="fcTotal"></strong></div>'+
   '<div class="fcRow">'+btn('fcProduct','图纸与用料','boxes')+btn('fcStreet','长成新街','spark','fcSun')+'</div></footer></aside></div></div>','',true)
  const token=++epoch
  $('#pop').classList.add('fcDialog')
  working=false;bind();panel();paint()
  $('#fcName').oninput=e=>{owner=e.target.value;work.name=clean(owner)}
  $('#fcName').onblur=e=>{owner=e.target.value=clean(owner);work.name=owner}
  cleanup(()=>{++epoch;working=false;drag=null;release()})
  if(A.selfId)A.writer().then(v=>{if(token===epoch){ready=!!v.ready;if($('#fcModel'))$('#fcModel').textContent=ready?'本机 AI':'快速设计'}}).catch(()=>{})
 }
 function paint(saved){
  release()
  const w=before?initial:work
  try{
   $('#fcStage').replaceChildren()
   scene=streetSeriesScene($('#fcStage'),{back:'#e8e2d0',works:[w]},()=>{},saved)
   if(!saved&&mode!=='front')scene.set(-1,mode)
  }catch(e){$('#fcStage').innerHTML='<img alt="正面预览" src="'+game.preview(w.parts)+'">'}
  status()
 }
 function status(){
  const p=A.estimate(work.parts),d=measure(initial,work)
  $('#fcSummary').textContent=work.parts.length+' 件 · '+work.steps+' 步'
  $('#fcTotal').textContent='演示 '+money(p.total_cents)
  $('#fcCaption').innerHTML='<div><b>'+(before?'初版':work.config.floors+' 层')+' · '+esc(P.names.roof[(before?initial:work).config.roof])+'</b><small>'+
   (d.extra||d.spare?'改搭复用 '+d.used+' 件，需补 '+d.extra+' 件':'拖动旋转，滚轮或双指缩放')+'</small></div>'+
   (history.length?btn('fcCompare',before?'看改稿':'看初版','eye'):'')+btn('fcPhoto','','camera','','title="保存模型卡" aria-label="保存模型卡"')
  for(const el of document.querySelectorAll('#fcViews button'))el.setAttribute('aria-pressed',el.dataset.do==='fcView:'+mode)
  $('[data-do=fcUndo]').disabled=!history.length||working
 }
 function pressed(b){return 'aria-pressed="'+!!b+'"'}
 function colors(){
  const key=Object.keys(keys)[focus]
  return '<div class="fcColorKeys">'+Object.keys(keys).map((k,i)=>btn('fcTone:'+i,'<i style="background:'+LIB.e.colors[work.config[k]].hex+'"></i>'+keys[k],'','',pressed(focus===i))).join('')+'</div>'+
   '<div class="fcColors">'+F.colors.map(c=>btn('fcColor:'+c,'','','','style="background:'+LIB.e.colors[c].hex+'" title="'+esc(B.colors[c])+'" aria-label="'+esc(B.colors[c])+'" '+pressed(c===work.config[key]))).join('')+'</div>'
 }
 function locks(){
  return '<div class="fcLocks">'+actions.map((v,i)=>btn('fcLock:'+i,v,held.has(i)?'lock':'lock-open','',pressed(held.has(i)))).join('')+'</div>'
 }
 function photoControls(){
  return '<div class="fcSources">'+btn('fcStart','糕点屋','','',pressed(!sample))+btn('fcBook','书屋','','',pressed(sample===1))+btn('fcChoose','自己的照片','camera','',pressed(sample<0))+'</div>'+
   '<div class="fcLine"><small>'+(sample===-1?'本机照片':'AI 示例照片')+' · '+(analysis.uncertain?'反差较低，建议手动修改':analysis.raw.floors+' 层 · 门'+P.names.door[analysis.raw.door]+(analysis.doorGuess?'（待确认）':''))+'</small>'+
   btn('fcLines',marker?'隐藏线框':'显示线框')+'</div>'+
   '<div class="fcRow">'+btn('fcResetBox','重置角点')+btn('fcRead','按框重读','scan','fcInk')+'</div>'+
   '<p>拖动黄点框住建筑正面。青框是推测的门窗区域。点一项，再点照片取色。</p>'+
   '<div class="fcColorKeys">'+Object.entries(keys).map(([k,v])=>btn('fcDrop:'+k,'<i style="background:'+LIB.e.colors[work.config[k]].hex+'"></i>'+v,'','',pressed(role===k))).join('')+'</div>'+
   '<p>照片只在本页处理。背面、进深和内装由设计库补全。可在「改搭」里修正门窗、用途、颜色。</p>'+btn('fcForget','清除照片与本次草图','','fcText')
 }
 function select(k,caption,table,current){
  return '<label>'+caption+'<select data-fc="'+k+'">'+Object.entries(table).map(([v,n])=>'<option value="'+v+'" '+(String(current)===v?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>'
 }
 function editControls(){
  const a=work.config,N=P.names
  return '<div class="fcLine"><b>和小砌一起改</b><small id="fcModel">'+(ready?'本机 AI':'快速设计')+'</small></div>'+
   '<textarea id="fcPrompt" maxlength="160" rows="2" placeholder="换蓝色屋顶，开家书店，窗边放长椅">'+esc(wish)+'</textarea>'+
   '<div class="fcRow">'+btn('fcAsk',working?'小砌改图中…':'试试这版','spark','fcInk')+btn('fcExample','换个想法','orbit')+'</div>'+
   '<p>点锁保留这部分。重新读图或请小砌改稿时，它会保持原样。</p>'+locks()+
   '<h3>颜色</h3>'+colors()+'<h3>正面与门口</h3>'+
   '<div class="fcKnobs">'+select('floors','层数',{1:'一层',2:'两层',3:'三层'},a.floors)+select('door','门位',N.door,a.door)+select('roof','屋顶',N.roof,a.roof)+
    select('sign','店招',N.sign,a.sign)+select('scene','门前',N.scene,a.scene)+'</div>'+
   '<div class="fcFloors">'+a.columns.slice(0,a.floors).map((n,i)=>'<div><b>'+(i+1)+'F</b>'+select('columns'+i,'窗数',{2:'两列',3:'三列',4:'四列'},n)+select('windows'+i,'窗形',N.windows,a.windows[i])+'</div>').join('')+'</div>'
 }
 function materialControls(){
  const d=measure(initial,work),qc=streetReview(work.parts)
  const single=work.parts.filter(p=>B.footprint(p).every(a=>a===1)).length
  return '<h3>如果拆开初版再搭</h3>'+
   '<div class="fcDiff">'+[[d.used,'能复用'],[d.extra,'需补件'],[d.spare,'剩余件']].map(([v,n])=>'<div><b>'+v+'</b><small>'+n+'</small></div>').join('')+'</div>'+
   '<p>按图纸中的同款同色件抵扣。若尚未拥有初版，请按整套备料。</p>'+
   '<div class="fcRow">'+btn('fcOrder','整套加材料篮','shopping-bag','fcInk')+btn('fcTry','桌面试摆','camera')+'</div>'+
   (d.extra?'<details><summary>'+d.lines.length+' 种补件 · 点开核对</summary><table>'+d.lines.map(([k,c,n])=>'<tr><td>'+esc(B.colors[c])+'</td><td>'+esc(k)+'</td><td>× '+n+'</td></tr>').join('')+'</table></details>':'')+
   '<h3>图纸 '+work.revision+'</h3><p>16 × 16 底板　·　约 128 × 128 × '+work.mm+' mm<br>1 × 1 小件 '+single+' 件　·　跨接 '+qc.crossed+' 件<br>试拼关注 '+qc.checks.length+' 处　·　待实物验证</p>'+
   '<div class="fcRow">'+btn('fcGuide','3D 跟拼','boxes')+btn('fcStore','收进作品架','shelf')+'</div>'
 }
 function panel(){
  $('#fcRef').hidden=tab!==0
  const ctrl=$('#fcControls'),holder=$('#fcNote')
  ctrl.innerHTML=[photoControls,editControls,materialControls][tab]()
  for(const b of document.querySelectorAll('.fcTabs button'))b.setAttribute('aria-pressed',b.dataset.do==='fcTab:'+tab)
  for(const el of ctrl.querySelectorAll('[data-fc]'))el.onchange=()=>set(el.dataset.fc,el.value)
  const prompt=$('#fcPrompt')
  if(prompt){
   prompt.oninput=()=>wish=prompt.value
   prompt.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();ask()}}
  }
  for(const el of document.querySelectorAll('.fcPanel button,.fcPanel select,.fcBar nav button,#fcPrompt,#fcName'))el.disabled=working
  $('[data-do=fcUndo]').disabled=!history.length||working
  if(tab===1)$('#fcPrompt').nextElementSibling.after(holder)
  else ctrl.after(holder)
  message(toast)
 }
 function switchTab(k){
  if(working)return
  role='';tab=+k;panel()
  $('.fcScroll').scrollTop=0
 }
 function apply(c,comment){
  if(working)return
  try{
   const fresh=make(c),saved=scene?.view()
   if(fresh.revision!==work.revision||JSON.stringify(fresh.config)!==JSON.stringify(work.config)){
    history.push(work.config);history=history.slice(-24)
   }
   work=fresh;before=false;toast=comment;panel()
   paint(saved?.mode==='split'||mode==='split'||saved?.current?.height!==undefined&&Math.abs(saved.current.height-work.mm/8)>1?null:saved)
  }catch(e){message(e.message)}
 }
 function set(k,value){
  const m=P.validate(work.config),match=k.match(/^(columns|windows)([0-2])$/)
  if(match)m[match[1]][+match[2]]=match[1]==='columns'?+value:value
  else if(Object.hasOwn(m,k))m[k]=k==='floors'||Object.hasOwn(keys,k)?+value:value
  else return
  apply(m,Object.hasOwn(keys,k)?keys[k]+'已使用'+B.colors[+value]+'色积木。':'已更新图纸，点「用料」查看与初版的差额。')
 }
 function undo(){
  if(!history.length||working)return
  work=make(history.pop());before=false;toast='已返回上一版。';panel();paint()
 }
 let trial=0
 function example(){
  const choices=['加到三层，二楼有三扇拱窗，门往右，开一家花店','深绿屋顶的烘焙店，门前长椅，红色雨篷','白墙，窗框天蓝，楼上两扇方窗，开家照相馆']
  wish=choices[trial++%3];$('#fcPrompt').value=wish
 }
 async function ask(){
  if(working)return
  if(held.size===4)return message('先点开一把锁，再让小砌改图。')
  if(!wish.trim())wish='换蓝色屋顶，开家书店，窗边放长椅'
  const seq=epoch,src=work,old=src.config
  let hint,source='快速设计'
  if(ready){
   working=true;toast='正在本机解读要求。照片不会离开此页。';panel()
   try{
    const result=await A.facade(wish,old)
    hint=P.validate(result.plan);source='本机 AI'
   }catch{source='本机 AI 暂不可用 · 快速设计'}
   if(epoch!==seq||work!==src)return
   working=false
  }
  const next=P.merge(old,wish,[...held],hint)
  const changed=Object.keys(old).filter(k=>JSON.stringify(next[k])!==JSON.stringify(old[k]))
  if(!changed.length){toast=source+' · 没有改变图纸，试试说出层数、店名或颜色。';panel();return}
  const labels={...keys,columns:'窗数',windows:'窗形',sign:'招牌',scene:'街景',roof:'屋顶轮廓',floors:'层数',door:'门位'}
  apply(next,source+' · 修改了'+changed.map(k=>labels[k]).join('、')+'。')
 }
 function save(view){
  if(working)return
  if(!shelf.saveWork(work))return
  stamp('facade')
  if(view)return shelf.showcase(work,mount)
  message('已收藏「'+work.name+'」。图纸不含照片。')
 }
 function poster(){
  if(!scene)return
  const w=before?initial:work,cv=document.createElement('canvas');cv.width=1320;cv.height=1470
  const c=cv.getContext('2d')
  c.fillStyle='#fdf6e7';c.fillRect(0,0,1320,1470)
  c.drawImage(scene.exportImage(1320,1170),0,0)
  c.fillStyle='#163f3e';c.font='bold 56px sans-serif';c.fillText(w.name,68,1280,1184)
  c.font='32px sans-serif';c.fillText('相片街角　/　'+w.parts.length+' 件　·　'+w.steps+' 步　·　图纸 '+w.revision,70,1363)
  const a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='相片街角-'+w.revision+'.png';a.click()
 }
 function street(){
  if(working)return
  try{triple=FacadeStreet.trio(work,style)}catch(e){return message(e.message)}
  const q=S.quote(triple)
  show('相片长成一条街','<div class="fcTriple"><div id="fcStudio"></div><div class="fcLine"><b>'+esc(triple.name)+'</b><small>'+triple.count+' 件　·　演示合单 '+money(q.total_cents)+'</small></div>'+
   '<div class="fcLand">'+places.map((v,i)=>btn('fcWhere:'+i,v,'','',pressed(i===style))).join('')+'</div>'+
   '<p>正中是你的「'+esc(work.name)+'」。两侧店铺沿用它的配色和门窗节奏。进三间屋寻找三封信。</p>'+
   '<p>新街会保留原街。名称和图纸在共建世界中可见，不包含照片。整条街上的其他布景不计入三件套。</p></div>',
   btn('fcBack','再改改','chevron-left')+btn('fcBundle','核对套装','shopping-bag')+btn('fcPublish','建成新街','spark','sun'),true)
  $('#pop').classList.add('fcTrip')
  scene=streetSeriesScene($('#fcStudio'),triple,()=>{})
  cleanup(release)
 }
 async function publish(){
  if(working||!triple)return
  working=true
  try{
   if(await branch(S.world(triple))){
    stamp('facade');stamp('series');hide();game.teleport(lots[0]);game.helper.celebrate(0)
    notice('三家店开张了，点左边的「寻信手账」开始寻信。')
   }
  }catch(e){notice(e.message)}
  finally{working=false}
 }
 const calls={facade:open,fcStart:()=>load(0),fcBook:()=>load(1),fcChoose:file,fcForget:forget,fcUndo:undo,
  fcView:k=>{mode=k;scene?.set(-1,k);status()},fcPhoto:poster,fcCompare:()=>{before=!before;paint()},fcTab:switchTab,
  fcRead:scan,fcLines:()=>{marker=!marker;markPhoto();panel()},
  fcResetBox:()=>{quad=sample===-1?F.corners(.10,.08,.9,.94):F.refs[sample].map(p=>p.slice());marker=true;markPhoto()},
  fcDrop:k=>{role=role===k?'':k;toast=role?'点照片上的颜色，应用到'+keys[k]+'。':'';panel()},
  fcAsk:ask,fcExample:example,fcLock:i=>{i=+i;if(held.has(i))held.delete(i);else held.add(i);panel()},
  fcTone:i=>{focus=+i;panel()},fcColor:c=>set(Object.keys(keys)[focus],+c),
  fcSave:()=>save(false),fcStore:()=>save(false),fcProduct:()=>shelf.showcase(work,mount),fcGuide:()=>guide(work,mount),fcOrder:()=>market.add(work),
  fcTry:()=>tryOn.open(work,mount),fcStreet:street,fcBack:mount,fcPublish:publish,fcBundle:()=>market.bundle(triple.works,street),fcWhere:i=>{style=+i;street()}}
 return {open,calls}
}
