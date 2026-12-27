// One brick-world/v1 step is the common unit for the book, the bag and this viewer.
// The renderer is reused, but no model or listeners survive a close.
;(function(){
'use strict'
const T=THREE,A=StreetArt
let engine
const cell=(x,z)=>String.fromCharCode(65+x)+(z+1)
function address(p){
 const [w,d]=B.footprint(p)
 return cell(p.x,p.z)+(w*d>1?'–'+cell(p.x+w-1,p.z+d-1):'')
}
function viewer(host){
 if(!engine)engine=new T.WebGLRenderer({alpha:true,antialias:true})
 const el=engine.domElement
 engine.setClearColor(0,0);engine.setPixelRatio(Math.min(2,Math.max(1.25,devicePixelRatio)))
 engine.shadowMap.enabled=true;engine.shadowMap.type=T.PCFSoftShadowMap
 el.setAttribute('aria-label','积木分步三维说明。左右拖动旋转，上下拖动抬起视角。')
 host.prepend(el)
 const stage=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,240)
 const key=new T.DirectionalLight(0xfff2df,2.15)
 key.position.set(-22,65,27);key.target.position.set(0,8,0)
 key.castShadow=true;key.shadow.mapSize.set(1536,1536)
 Object.assign(key.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:.1,far:124})
 key.shadow.normalBias=.018;key.shadow.bias=-.00018
 const rim=new T.DirectionalLight(0xc5eeff,1.07)
 rim.position.set(25,12,-24)
 const ground=new T.Mesh(new T.PlaneGeometry(150,150),new T.ShadowMaterial({color:0x103953,opacity:.19}))
 ground.rotation.x=-Math.PI/2;ground.position.y=-.03;ground.receiveShadow=true
 stage.add(ground,key,key.target,rim,new T.HemisphereLight(0xfffcfd,0xd1e6ff,1.83))
 const ink=new T.LineBasicMaterial({color:0x0360eb}),cube=new T.BoxGeometry(),frame=new T.EdgesGeometry(cube)
 cube.dispose()
 let turn=.43,tilt=.65,zoom=1,h=5,drag=null,id=0,base,added,dim=true,isUp=false,lift=0,pivot=new T.Vector3()
 function draw(){
  const w=host.clientWidth,d=host.clientHeight
  if(!w||!d||!added)return
  const span=16*(Math.abs(Math.sin(turn))+Math.abs(Math.cos(turn))),ratio=w/d
  const e=Math.max(span/ratio,(h+(isUp?2.4:0))*Math.cos(tilt)+span*Math.sin(tilt))
  const half=(e*.57+1.6)/zoom
  Object.assign(cam,{left:-ratio*half,right:ratio*half,top:half,bottom:-half})
  const y=h/2+(isUp?1.2:0)
  cam.position.set(Math.sin(turn)*Math.cos(tilt)*100,y+Math.sin(tilt)*100,Math.cos(turn)*Math.cos(tilt)*100)
  cam.lookAt(pivot.set(0,y,0));cam.updateProjectionMatrix()
  added.position.y=isUp?2.4:lift
  engine.render(stage,cam)
 }
 function resize(){if(host.clientWidth&&host.clientHeight){engine.setSize(host.clientWidth,host.clientHeight,false);draw()}}
 const observer=new ResizeObserver(resize);observer.observe(host)
 function clear(){
  cancelAnimationFrame(id)
  if(base)A.dispose(base)
  if(added)A.dispose(added)
 }
 function update(previous,next,animate){
  clear();base=A.kit(previous,true);added=A.kit(next,true)
  h=Math.max(added.userData.max,base.userData.max)
  if(dim)base.traverse(mesh=>{
   if(!mesh.isInstancedMesh)return
   const c=new T.Color()
   for(let i=0;i<mesh.count;i++){
    mesh.getColorAt(i,c);c.lerp(new T.Color(0xcad9e4),.81);mesh.setColorAt(i,c)
   }
  })
  for(const p of next){
   const [w,d]=B.footprint(p),t=B.types[p.id].plates*.4
   const outline=new T.LineSegments(frame,ink)
   outline.scale.set(w-.01,t-.01,d-.01)
   outline.position.set(p.x+w/2-8,p.y*.4+t/2,p.z+d/2-8)
   added.add(outline)
  }
  stage.add(base,added);lift=0
  if(animate&&!isUp&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const start=performance.now()
   const fall=now=>{
    const f=Math.min(1,(now-start)/410)
    lift=1.9*(1-f*f);draw()
    if(f<1)id=requestAnimationFrame(fall)
   }
   lift=1.9;id=requestAnimationFrame(fall)
  }
  resize()
 }
 function scale(f){zoom=Math.min(2.7,Math.max(.65,zoom*f));draw()}
 function control(action){
  if(action==='above'){tilt=Math.PI/2-.0001;turn=0;zoom=1}
  if(action==='reset'){turn=.43;tilt=.65;zoom=1}
  if(action==='zoomIn')scale(1.2)
  if(action==='zoomOut')scale(1/1.2)
  if(action==='split')isUp=!isUp
  if(action==='dim')dim=!dim
  draw()
 }
 el.onpointerdown=e=>{
  if(drag)return
  el.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,turn,tilt}
 }
 el.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  turn=drag.turn+(drag.x-e.clientX)*.011
  tilt=Math.min(Math.PI/2-.0001,Math.max(.025,drag.tilt+(e.clientY-drag.y)*.008))
  draw()
 }
 el.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))}
 el.onlostpointercapture=()=>{drag=null}
 function close(){
  clear();observer.disconnect();el.onwheel=el.onpointerdown=el.onpointermove=el.onlostpointercapture=null
  frame.dispose();ink.dispose();ground.geometry.dispose();ground.material.dispose()
  key.shadow.dispose();engine.renderLists.dispose();el.remove()
 }
 return {update,control,close}
}
function plan(prev,parts,sel){
 let grid=''
 const layout=Array(256).fill(false)
 for(const p of prev)B.cells(p,(x,z)=>layout[x+z*16]=B.types[p.id].family!=='Tile')
 for(let n=0;n<256;n++)if(layout[n])grid+='<circle cx="'+(n%16+.5)+'" cy="'+(Math.floor(n/16)+.5)+'" r=".21" fill="#b7cada"/>'
 for(let i=0;i<16;i++)grid+='<text x="'+(i+.5)+'" y="-.42">'+String.fromCharCode(65+i)+'</text><text x="-.77" y="'+(i+.77)+'">'+(i+1)+'</text>'
 parts.forEach((p,i)=>{
  const [w,d]=B.footprint(p),on=i===sel
  grid+='<rect x="'+(p.x+.04)+'" y="'+(p.z+.04)+'" width="'+(w-.08)+'" height="'+(d-.08)+'" rx=".1" fill="'+LIB.e.colors[p.color].hex+'" stroke="'+(on?'#0164eb':'#1f3d55')+'" stroke-width="'+(on?.22:.06)+'" opacity="'+(sel<0||on?1:.35)+'"/>'
 })
 return '<svg viewBox="-1.7 -1.4 18.2 17.9" role="img" aria-label="本步俯视位置。图下方为正面"><rect x="0" y="0" width="16" height="16" rx=".25" fill="#e5edf3"/>'+grid+'</svg>'
}
window.streetAssembly=function({show,hide,notice,esc,icon,read,store,print,cleanup,brick,safe,text,complete}){
 return function guide(work,back){
  const parts=safe(work.parts),doc={...B.pack(0,0,parts),name:text(work.name,24)||'我的作品'}
  const {steps,revision}=doc,n=steps.length,pageKey='manual:'+revision
  const progress=read(pageKey,{}),checks=streetReview(parts).checks
  let num=Math.max(0,Math.min(n-1,parseInt(progress.step)||0)),sel=-1
  const tool=(key,label,g='',cls='',title='')=>'<button data-guide="'+key+'" class="'+cls+'" '+(title?'aria-label="'+title+'" title="'+title+'"':'')+'>'+(g?icon(g):'')+label+'</button>'
  show(doc.name+' · 3D 跟拼',
   '<div id="guideBox"><section class="ag-stage"><div id="agHero"><div class="ag-side">'+tool('zoomIn','','plus','','放大')+tool('zoomOut','','minus','','缩小')+tool('reset','','rotate-ccw','','回正视角')+'</div><span id="agTag"></span></div>'+
   '<div class="ag-tools">'+tool('above','俯视','grid-2x2')+tool('split','抬起新件','move-3d')+tool('dim','实色底层','eye')+tool('print','图册','printer')+'</div></section>'+
   '<aside class="ag-parts"><div class="ag-info"><div id="agGrid"></div><div id="agNote"></div></div><div id="agList"></div></aside></div>'+
   '<div class="ag-track"><strong id="agCount"></strong><input aria-label="跳到步骤" type="range" id="agSlider" min="1" max="'+n+'" value="'+(num+1)+'"><span id="agSum"></span></div>',
   tool('back','返回','chevron-left')+tool('prev','上一步','undo-2')+tool('next','','','sun'),true)
  const pop=document.querySelector('#pop')
  pop.classList.add('assembly')
  const $=s=>pop.querySelector(s),button=id=>$('[data-guide="'+id+'"]')
  const stage=viewer($('#agHero'))
  function update(animate=false){
   const these=steps[num].map(i=>parts[i]),before=steps.slice(0,num).flat().map(i=>parts[i])
   const hot=sel<0?these:[these[sel]]
   const p=these[Math.max(sel,0)],issues=checks.filter(c=>c.step===num+1)
   stage.update(before,hot,animate)
   $('#agGrid').innerHTML=plan(before,these,sel)
   $('#agTag').textContent=sel<0?'蓝框为本步新件':address(p)+' · 选中 1 件'
   $('#agNote').innerHTML='<small>面向正门 · 左后为 A1</small><h3>第 '+(p.y+1)+' 板层</h3><span>'+(sel<0?'本步放置 '+these.length+' 件':address(p))+'</span><small>底面高度 '+(p.y*3.2).toFixed(1)+' mm</small>'+
   (issues.length?'<strong class="ag-warn">'+issues.map(c=>c.cell).join('、')+' 先试拼</strong>':'')
   $('#agList').innerHTML='<div class="split"><b>按位置找零件</b>'+tool('all','显示全部','','small')+'</div>'+
   these.map((p,i)=>tool('piece'+i,brick(B.types[p.id],p.color)+'<span><b>'+esc(B.colors[p.color])+' · '+B.footprint(p).join(' × ')+'</b><small>'+B.names[B.types[p.id].family]+' '+esc(p.id)+' · '+esc(B.ids(p.id,p.color)[0])+'</small></span><strong>'+address(p)+'</strong>','',i===sel?'chosen':'')).join('')
   $('#agCount').textContent='第 '+(num+1)+' / '+n+' 步'
   $('#agSum').textContent=(before.length+these.length)+' / '+parts.length+' 件'
   $('#agSlider').value=num+1
   button('prev').disabled=num===0
   button('next').innerHTML=num===n-1?icon('check')+'记录完工':'下一步'+icon('arrow-right')
   button('prev').title='方向键 ←';button('next').title='方向键 →'
  }
  function goto(i,animate=true){
   if(i<0||i>=n)return
   num=i;sel=-1;$('#agList').scrollTop=0
   store(pageKey,{...progress,step:num});update(animate)
  }
  function finish(){
   const done=store(pageKey,{step:num,done:Date.now()})
   if(!done)return
   complete?.(doc)
   show('拼搭手记 · '+doc.name,'<div class="ag-end">'+icon('package-check')+'<h2>这一版，拼完啦</h2><p>'+parts.length+' 件积木　·　'+n+' 步　·　版本 '+revision+'</p></div><p>已在这台设备上记录完工。'+(checks.length?'有 '+checks.length+' 处连接需要实物重点试拼。':'')+'记录由你自行标记，不代表通过结构或生产验收。</p>',
    tool('back','返回作品')+tool('again','从头跟拼','rotate-ccw','primary'))
   button('back').onclick=()=>back?back():hide()
   button('again').onclick=()=>{store(pageKey,{step:0,done:read(pageKey)?.done});guide(doc,back)}
  }
  let request=0
  function action(e){
   const b=e.target.closest('button[data-guide]');if(!b)return
   const k=b.dataset.guide
   if(k==='back')return back?back():hide()
   if(k==='next')return num===n-1?finish():goto(num+1)
   if(k==='prev')return goto(num-1,false)
   if(k==='print')return print(doc)
   if(k==='all'||k.startsWith('piece')){
    const i=k==='all'?-1:+k.slice(5)
    sel=i===sel?-1:i
    return update(sel>=0)
   }
   stage.control(k)
   if(k==='dim'||k==='split'){
    const on=b.classList.toggle('on');b.setAttribute('aria-pressed',on)
    b.innerHTML=k==='dim'?icon('eye')+(on?'淡化底层':'实色底层'):icon('move-3d')+(on?'落下新件':'抬起新件')
    if(k==='dim')update()
   }
  }
  function press(e){
   if(e.target.id==='agSlider'||e.altKey||e.metaKey||e.ctrlKey)return
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();goto(num+(e.key==='ArrowRight'?1:-1),!e.repeat)}
  }
  $('#agSlider').oninput=e=>{
   cancelAnimationFrame(request)
   const x=+e.target.value-1
   request=requestAnimationFrame(()=>goto(x,false))
  }
  pop.addEventListener('click',action);pop.addEventListener('keydown',press)
  cleanup(()=>{cancelAnimationFrame(request);stage.close();pop.removeEventListener('click',action);pop.removeEventListener('keydown',press)})
  update(true)
 }
}
})()
