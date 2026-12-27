;(function(){
'use strict'
const $=s=>document.querySelector(s),C=Cohesion,F=Finishes,T=THREE
const icons=id=>'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[id]+'</svg>'
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icons(i.dataset.i))
let current,mode='shape',plans=[],shots=[],yaw=.40,tilt=.255,custom,limited=false,renderer
const names=['原版','同色合砖','分区配色 ＋ 合砖']
const roles=['原版','合砖','分区合砖']
const stage=i=>document.querySelectorAll('.stage')[i]
const card=(m,i)=>{
 const a=plans[0].m
 const stats=[['零件','count'],['1×1 件','ones'],['小色块','islets'],['接缝 mm','seamMM']].map(([title,key])=>
 '<div class="stat">'+title+'<b class="'+(m[key]<a[key]?'less':m[key]>a[key]?'more':'')+'">'+m[key]+'</b></div>').join('')
 return '<article><h2 class="line"><span>'+('ABC'[i])+'</span>'+names[i]+(i>0?'<em>'+(i===1?'保留全部颜色':'保留地标细节')+'</em>':'')+'</h2>'+
 '<div class="stage" role="img" aria-label="'+names[i]+'"></div><div class="stats">'+stats+'</div><div class="under">'+
 m.sku+' 种零件配色　·　'+m.steps+' 步　·　'+m.checks+' 处支撑提醒</div></article>'
}
function select(id){
 const q=id==='custom'?custom:Shops.list.find(t=>t.id===id)
 if(!q)return
 const a=q.parts,b=id==='custom'?C.plan(a):F.variants(id)
 current=q;limited=b.bounded
 plans=(id==='custom'?[a,b.parts]:[a,b.merged,b.combined]).map(p=>({p,m:C.metrics(p)}))
 const g=F.guides[id]
 $('#story').textContent=g?q.name+'　·　保留'+g.key:q.name+'　·　自定义作品，仅合并同色整件'
 $('#deck').style.setProperty('--columns',plans.length)
 $('#deck').innerHTML=plans.map(({m},i)=>card(m,i)).join('')
 document.querySelectorAll('#shops button').forEach(t=>t.setAttribute('aria-pressed',t.dataset.id===id))
 $('#edition option').disabled=!g;$('#edition option').hidden=!g
 $('#edition').value=plans.length-1
 const m0=plans[0].m,m1=plans[plans.length-1].m
 $('#summary').textContent=(g?'分区合砖后':'保色合砖后')+'，'+(m0.count===m1.count?'件数不变':'少用 '+(m0.count-m1.count)+' 件')+'，正面小色块'+(m0.islets===m1.islets?'不变':'从 '+m0.islets+' 个降至 '+m1.islets+' 个')
 $('#note').textContent=(g?g.note:'合并不改变原作的配色、外形和凸点位置。')+(limited?' 已到搜索上限，保留可行方案。':'')+' 仅供试拼。'
 $('#status').textContent=''
 clear();reset()
}
function diagram(p){
 const {grid,small,seams}=C.projection(p),height=B.check(p).max*4
 const xy=i=>[(i%16)*10,height-(1+Math.floor(i/16))*4]
 let svg='<svg viewBox="-9 -10 178 '+(height+20)+'" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">'
 grid.forEach(({p},i)=>{
  const [x,y]=xy(i)
  svg+='<rect x="'+x+'" y="'+y+'" width="10" height="4" fill="'+LIB.e.colors[p.color].hex+'"/>'
 })
 const path=[]
 if(mode==='islets'){
  const mask=new Set(small)
  for(const i of small){
   const [x,y]=xy(i)
   for(const [j,v] of [[i%16?i-1:-1,'M'+x+' '+y+'v4'],[i%16<15?i+1:-1,'M'+(x+10)+' '+y+'v4'],[i-16,'M'+x+' '+(y+4)+'h10'],[i+16,'M'+x+' '+y+'h10']]){
    if(!mask.has(j)||grid[j].p.color!==grid[i].p.color)path.push(v)
   }
  }
 }else for(const [i,j] of seams){
  const [x,y]=xy(i)
  path.push('M'+x+' '+(j===i-1?y:y+4)+(j===i-1?'v4':'h10'))
 }
 return svg+'<path d="'+path.join(' ')+'" fill="none" stroke="#fff" stroke-width="1.8"/><path d="'+path.join(' ')+'" fill="none" stroke="'+(mode==='islets'?'#f00072':'#263341')+'" stroke-width="'+(mode==='islets'?1:.65)+'"/></svg>'
}
function clear(){
 for(const {scene,kit,light,shadow} of shots){
  StreetArt.dispose(kit);light.dispose();shadow.material.dispose();shadow.geometry.dispose()
  renderer.renderLists.dispose()
 }
 shots=[]
}
function prepare(){
 if(!renderer){
  renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.setClearColor(0,0)
 }
 for(const [i,{p}] of plans.entries()){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,200)
  const kit=StreetArt.kit(p),light=new T.DirectionalLight(0xfff5e6,2.15)
  light.position.set(-23,48,28);light.target.position.set(0,10,0)
  light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.normalBias=.025
  Object.assign(light.shadow.camera,{left:-23,right:23,top:29,bottom:-23,near:.1,far:120})
  light.shadow.camera.updateProjectionMatrix();light.shadow.autoUpdate=false;light.shadow.needsUpdate=true
  const fill=new T.DirectionalLight(0xd8eaff,.78);fill.position.set(3,5,-10)
  const shadow=new T.Mesh(new T.PlaneGeometry(90,90),new T.ShadowMaterial({opacity:.085}))
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-.04;shadow.receiveShadow=true
  scene.add(kit,light,light.target,fill,shadow,new T.HemisphereLight(0xfffffc,0xc8d8ef,1.77))
  const view=document.createElement('canvas')
  stage(i).replaceChildren(view)
  shots.push({camera,scene,kit,light,shadow,view})
 }
}
function draw(){
 if(mode!=='shape')return
 for(const {scene,camera,kit,view} of shots){
  const w=view.clientWidth,h=view.clientHeight,dpr=Math.min(2,devicePixelRatio||1)
  if(!w||!h)continue
  const mid=kit.userData.max/2-1.35*Math.sin(tilt),sin=Math.sin,cos=Math.cos
  const width=16*(Math.abs(sin(yaw))+Math.abs(cos(yaw)))
  const scale=Math.max((kit.userData.max*cos(tilt)+width*sin(tilt)+1.45)*.54,(width+2)*h/w*.51)
  Object.assign(camera,{top:scale,bottom:-scale,left:-scale*w/h,right:scale*w/h})
  camera.position.set(sin(yaw)*cos(tilt)*80,mid+80*sin(tilt),cos(yaw)*cos(tilt)*80)
  camera.lookAt(0,mid,0);camera.updateProjectionMatrix()
  const px=Math.floor(w*dpr),py=Math.floor(h*dpr)
  if(view.width!==px||view.height!==py){view.width=px;view.height=py}
  if(renderer.domElement.width!==px||renderer.domElement.height!==py)renderer.setSize(px,py,false)
  renderer.render(scene,camera)
  const ctx=view.getContext('2d')
  ctx.clearRect(0,0,px,py);ctx.drawImage(renderer.domElement,0,0)
 }
}
function update(){
 clear()
 if(mode==='shape'){
  try{prepare();draw()}catch(e){console.warn(e);mode='islets';$('#status').textContent='当前设备无法显示立体视图，已改为正面投影。'}
 }
 if(mode!=='shape')plans.forEach(({p},i)=>stage(i).innerHTML=diagram(p))
 document.body.className=mode
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
 $('#tip').textContent={shape:'拖动任一模型，同步旋转',seams:'深线标出正面共面接缝，按实际间距折算',islets:'粉线圈出正面面积不超过三格的色块'}[mode]
 $('#reset').hidden=mode!=='shape'
}
function reset(){yaw=.40;tilt=.255;update()}
$('#reset').onclick=reset
for(const button of document.querySelectorAll('[data-mode]'))button.onclick=()=>{mode=button.dataset.mode;update()}
let drag=null,req=0
function schedule(){if(!req)req=requestAnimationFrame(()=>{req=0;draw()})}
$('#deck').onpointerdown=e=>{
 if(mode!=='shape'||!e.target.closest('.stage'))return
 $('#deck').setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,yaw,tilt,id:e.pointerId}
}
$('#deck').onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return
 yaw=drag.yaw-(e.clientX-drag.x)*.012;tilt=Math.min(1.48,Math.max(0,drag.tilt+(e.clientY-drag.y)*.009))
 schedule()
}
$('#deck').onlostpointercapture=()=>drag=null
new ResizeObserver(schedule).observe($('#deck'))
function tab(id,name){
 const t=document.createElement('button');t.dataset.id=id;t.textContent=name;t.onclick=()=>select(id)
 $('#shops').append(t)
}
Shops.list.forEach(x=>tab(x.id,x.name))
$('#open').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  if(file.size>4000000)throw Error('请选择 4 MB 以内的文件')
  const data=JSON.parse(await file.text())
  if(!Array.isArray(data.parts))throw Error('请使用街区导出的模组 JSON')
  const parts=data.parts.map(({id,color,x,y,z,r})=>({id,color,x,y,z,r}))
  B.check(parts)
  if(!custom)tab('custom','我的作品')
  custom={id:'custom',name:String(data.name||'我的作品').replace(/[^\p{L}\p{N} ·_-]/gu,'').slice(0,24)||'我的作品',parts}
  select('custom')
 }catch(e){$('#status').textContent='读取失败。'+e.message;$('#status').scrollIntoView({block:'nearest'})}
}
function save(manual){
 const key=Number($('#edition').value),doc=B.pack(0,0,plans[key].p)
 doc.name=current.name+'·'+roles[key]
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([manual?manualHTML(doc):JSON.stringify(doc,null,2)],{type:manual?'text/html;charset=utf-8':'application/json'}))
 a.download=doc.name+(manual?'说明书.html':'.json')
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),20000)
}
$('#manual').onclick=()=>save(true);$('#save').onclick=()=>save(false)
select('cafe')
})()
