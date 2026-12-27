// Geometry is in stud/plate units. Snap animations use each part's actual instance
// matrices, including studs, and end on the exact printed blueprint coordinates.
;(function(){
'use strict'
const T=THREE,A=window.StreetArt
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function scene({host,parts,pick,pins,paused}){
 const owned=new Set(),own=x=>{owned.add(x);return x}
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','拼搭底板。拖动改变视角，点亮框放上零件。')
 host.append(canvas)
 const world=new T.Scene(),camera=new T.OrthographicCamera(-14,14,14,-14,1,230)
 world.background=new T.Color('#11324e')
 const sun=new T.DirectionalLight(0xfff1dc,2.52),rim=new T.DirectionalLight(0xbddffe,.7)
 sun.position.set(-16,29,21);rim.position.set(13,18,-11)
 world.add(sun,rim,new T.HemisphereLight(0xf6faff,0xd7dcff,1.93))
 const staticGroup=new T.Group();world.add(staticGroup)
 const simple=own(new T.BoxGeometry()),propMaterials=new Map()
 function box(c,x,y,z,w,h,d,r=0){
  if(!propMaterials.has(c))propMaterials.set(c,own(new T.MeshPhongMaterial({color:c,shininess:22})))
  const obj=new T.Mesh(simple,propMaterials.get(c));obj.scale.set(w,h,d);obj.position.set(x,y,z);obj.rotation.y=r
  staticGroup.add(obj)
  return obj
 }
 // A continuous centimetre-free work mat. The numbered border agrees with B.cells.
 const drawing=document.createElement('canvas');drawing.width=drawing.height=1536
 const ink=drawing.getContext('2d'),s=48
 ink.translate(768,768)
 ink.fillStyle='#1c5472';ink.fillRect(-768,-768,1536,1536)
 for(let i=-16;i<=16;i++){
  ink.strokeStyle=i%4?'#285f7e':'#387793';ink.lineWidth=i%4?1.5:2.5
  ink.beginPath();ink.moveTo(i*s,-768);ink.lineTo(i*s,768);ink.moveTo(-768,i*s);ink.lineTo(768,i*s);ink.stroke()
 }
 ink.fillStyle='#153b55';ink.fillRect(-9.24*s,-9.24*s,18.48*s,18.48*s)
 ink.lineWidth=2.7;ink.strokeStyle='#82bccc'
 for(const h of [9.1,9.31,15.5])ink.strokeRect(-h*s,-h*s,h*s*2,h*s*2)
 ink.font='600 24px system-ui';ink.textAlign='center';ink.textBaseline='middle'
 ink.fillStyle='#acd9e3'
 for(let i=0;i<16;i++){
  const u=(i-7.5)*s
  for(const side of [-1,1]){
   ink.fillText(String.fromCharCode(i+65),u,8.63*s*side)
   ink.fillText(String(i+1),8.63*s*side,u)
  }
 }
 ink.strokeStyle='#ffc967';ink.lineWidth=5
 for(const i of [-1,1])for(const j of [-1,1]){
  ink.beginPath();ink.moveTo(i*9.35*s,j*8.21*s);ink.lineTo(i*9.35*s,j*9.35*s);ink.lineTo(i*8.21*s,j*9.35*s);ink.stroke()
 }
 ink.fillStyle='#86c0cc';ink.font='bold 16px system-ui'
 ink.fillText('16  ×  16',0,10.03*s)
 const paper=own(new T.CanvasTexture(drawing))
 paper.colorSpace=T.SRGBColorSpace;paper.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 const board=new T.Mesh(own(new T.PlaneGeometry(32,32)),own(new T.MeshBasicMaterial({map:paper})))
 board.rotation.x=-Math.PI/2;board.position.y=-.05;staticGroup.add(board)
 box('#113754',0,-.54,0,35,.92,35)
 box('#122f46',0,-1.36,0,180,.66,180)
 function spare(id,color,x,z,r,y=0){
  const obj=A.kit([{id,color,x:0,y:0,z:0,r:0}],true)
  const part=B.types[id]
  const pivot=new T.Group()
  obj.position.set(8-part.l/2,0,8-part.w/2)
  pivot.add(obj);pivot.position.set(x,y,z);pivot.rotation.y=r
  staticGroup.add(pivot)
 }
 spare('3001',4,12.34,-5.74,.24)
 spare('3020',15,12.02,-2.1,-.34)
 spare('3022',14,13.1,1.3,.24)
 spare('3003',322,-11.95,5.16,-.42)
 spare('3020',14,-12.9,8.52,.16)
 spare('3003',15,-11.65,-8.27,-.28)
 spare('3004',4,-11.75,-5.85,.22)
 // Metal rule and wooden front of the workbench.
 box('#9ec6cf',-13,.04,-.15,1.75,.19,8.1)
 for(let i=0;i<16;i++)box('#244b64',-12.45,.14,-3.9+i*.5,i%2?.41:.65,.019,.08)
 for(const n of [-1,1]){
  box('#95522e',0,-.42,n*16.72,35,1.25,1.39)
  box('#ce8140',0,.21,n*16.72,35,.065,1.39)
 }
 const focusLine=own(new T.EdgesGeometry(simple))
 const markerMats={
  focus:own(new T.LineBasicMaterial({color:'#fff077',transparent:true,opacity:1,depthTest:false})),
  ready:own(new T.LineBasicMaterial({color:'#64ff8a',transparent:true,opacity:1,depthTest:false})),
  rest:own(new T.LineBasicMaterial({color:'#ecffff',transparent:true,opacity:.78,depthTest:false})),
  held:own(new T.LineBasicMaterial({color:'#cfadff',transparent:true,opacity:.94,depthTest:false}))
 }
 const markFill={
  focus:own(new T.MeshBasicMaterial({color:'#ffc338',transparent:true,opacity:.73,depthWrite:false})),
  ready:own(new T.MeshBasicMaterial({color:'#5bffbe',transparent:true,opacity:.49,depthWrite:false})),
  rest:own(new T.MeshBasicMaterial({color:'#ecffff',transparent:true,opacity:.24,depthWrite:false})),
  held:own(new T.MeshBasicMaterial({color:'#a870ff',transparent:true,opacity:.42,depthWrite:false}))
 }
 const marks=new Map(),targetGroup=new T.Group();world.add(targetGroup)
 const centres=parts.map(p=>{
  const [w,d]=B.footprint(p),h=B.types[p.id].plates*.4
  return {x:p.x+w/2-8,y:p.y*.4+h/2,z:p.z+d/2-8,w,h,d}
 })
 let model=null,held=null,selected=-1,height=1,active=[],done=false
 let aspect=1,w=1,h=1,drag=null,yaw=.44,pitch=.77,zoom=1,overhead=false
 let raf=0,disposed=false,dirty=true,last=0,count=-1,flash=null
 const animations=[]
 const sparks=own(new T.InstancedMesh(simple,own(new T.MeshBasicMaterial()),18))
 sparks.visible=false;sparks.frustumCulled=false;world.add(sparks)
 for(let i=0;i<18;i++)sparks.setColorAt(i,new T.Color(['#ffe96b','#32ffd1','#ffffff'][i%3]))
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 function createAssembly(placed,incoming){
  if(placed.length===count)return
  if(model)A.dispose(model)
  count=placed.length
  model=A.kit(placed.map(i=>parts[i]));world.add(model)
  animations.length=0
  if(!incoming.length||reduced)return
  const recent=incoming.slice(-12),lookup=new Map(recent.map((i,k)=>[parts[i],k]))
  const at=performance.now()
  model.traverse(mesh=>{
   if(!mesh.isInstancedMesh)return
   mesh.userData.refs.forEach((part,id)=>{
    if(!lookup.has(part))return
    const dest=new T.Matrix4()
    mesh.getMatrixAt(id,dest)
    animations.push({mesh,id,dest,time:at+lookup.get(part)*45})
    mesh.frustumCulled=false
   })
  })
  flash={at:at+225+45*(recent.length-1),point:centres[recent.at(-1)]}
 }
 function update({placed,incoming=[],targets,focus,ready,peers,complete}){
  createAssembly(placed,incoming)
  if(held){A.dispose(held);held=null}
  targetGroup.clear();marks.clear()
  selected=focus;active=targets;done=complete
  const taken=new Set(peers.map(g=>g.focus))
  height=model.userData.max
  for(const i of targets){
   const pt=centres[i]
   const type=i===focus?(ready?'ready':'focus'):taken.has(i)?'held':'rest'
   const outline=new T.LineSegments(focusLine,markerMats[type])
   const proxy=new T.Mesh(simple,markFill[type])
   proxy.userData.id=i
   for(const o of [proxy,outline]){
    o.position.set(pt.x,pt.y+.03,pt.z);o.scale.set(pt.w-.028,pt.h,pt.d-.028)
    o.renderOrder=i===focus?5:3;targetGroup.add(o)
   }
   outline.renderOrder++
   marks.set(i,proxy)
   height=Math.max(height,pt.y+pt.h/2)
  }
  if(ready&&Number.isInteger(focus)&&parts[focus]){
   held=A.kit([parts[focus]],true);held.position.y=1.05;world.add(held)
  }
  dirty=true
 }
 function refresh(){
  w=host.clientWidth||1;h=host.clientHeight||1;aspect=w/h
  renderer.setPixelRatio(Math.min(1.8,devicePixelRatio,Math.sqrt(1650000/(w*h))))
  renderer.setSize(w,h);dirty=true
 }
 function face(){overhead=!overhead;pitch=overhead?1.565:.77;yaw=overhead?0:.44;zoom=1;dirty=true;return overhead}
 function spin(k){yaw+=k*Math.PI/4;dirty=true}
 function reset(){pitch=.77;yaw=.44;zoom=1;dirty=true;overhead=false}
 function lens(){
  const dist=90,cy=height*.45
  const needed=22*Math.sin(pitch)+height*Math.cos(pitch)+3.4
  const half=Math.max(needed/2,12.28/aspect)/zoom
  camera.top=half;camera.bottom=-half;camera.left=-half*aspect;camera.right=half*aspect
  camera.position.set(dist*Math.cos(pitch)*Math.sin(yaw),dist*Math.sin(pitch)+cy,dist*Math.cos(pitch)*Math.cos(yaw))
  camera.lookAt(0,cy,0)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 const pt=new T.Vector3()
 function screen(i){
  const c=centres[i]
  pt.set(c.x,c.y+c.h/2+(i===selected&&held?1.07:.1),c.z).project(camera)
  return {x:(1+pt.x)*w*.5,y:(1-pt.y)*h*.5}
 }
 const ray=new T.Raycaster()
 function at(e){
  if(!active.length)return null
  const bounds=canvas.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top
  ray.setFromCamera({x:2*x/bounds.width-1,y:1-2*y/bounds.height},camera)
  if(held&&ray.intersectObject(held,true).length)return selected
  const hit=ray.intersectObjects([...marks.values()],false)[0]
  if(hit)return hit.object.userData.id
  let candidate=null,best=e.pointerType==='touch'?38:24
  for(const i of active){
   const p=screen(i),d=Math.hypot(p.x-x,p.y-y)
   if(d<best){candidate=i;best=d}
  }
  return candidate
 }
 canvas.onpointerdown=e=>{
  if(drag||paused()||e.button!==0)return
  canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false}
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId){if(e.pointerType==='mouse')canvas.style.cursor=at(e)==null?'grab':'pointer';return}
  const u=e.clientX-drag.x,v=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(u,v)<5)return
  drag.moved=true
  canvas.style.cursor='grabbing'
  yaw=drag.yaw-u*.012;pitch=clamp(drag.pitch+v*.008,.29,1.565);dirty=true
 }
 canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  if(!drag.moved&&!paused()&&!done){
   const candidate=at(e)
   if(candidate!=null)pick(candidate)
  }
  drag=null;canvas.style.cursor='grab'
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom-e.deltaY*.001,.62,2.05);dirty=true}
 const matrix=new T.Matrix4(),spark=new T.Object3D()
 function frame(time){
  if(disposed)return
  raf=requestAnimationFrame(frame)
  if(document.hidden||paused()||(!dirty&&!animations.length&&!flash)||time-last<25)return
  last=time
  if(dirty)lens()
  dirty=false
  for(let i=animations.length-1;i>=0;i--){
   const a=animations[i],f=clamp((time-a.time)/290,0,1)
   const delta=Math.pow(1-f,2)
   matrix.copy(a.dest)
   matrix.elements[12]+=1.7*delta
   matrix.elements[13]+=4.6*delta+Math.sin(Math.PI*f)*1.4
   matrix.elements[14]+=.97*delta
   a.mesh.setMatrixAt(a.id,matrix);a.mesh.instanceMatrix.needsUpdate=true
   if(f===1)animations.splice(i,1)
  }
  if(flash){
   const t=(time-flash.at)/490
   sparks.visible=t>=0&&t<1
   if(t>=1)flash=null
   else if(t>=0){
    const c=flash.point
    sparks.position.set(c.x,c.y+c.h/2,c.z)
    for(let i=0;i<18;i++){
     const theta=i*.7,d=t*(2+i%4)
     spark.position.set(Math.cos(theta)*d,t*(6+i%3)-6*t*t,Math.sin(theta)*d)
     spark.scale.set(.16,.31,.14).multiplyScalar(1-t)
     spark.rotation.set(theta+t*4,t,theta+t*7)
     spark.updateMatrix();sparks.setMatrixAt(i,spark.matrix)
    }
    sparks.instanceMatrix.needsUpdate=true
   }
  }
  renderer.render(world,camera)
  pins(new Map(active.map(i=>[i,screen(i)])))
 }
 function dispose(){
  disposed=true;cancelAnimationFrame(raf)
  window.removeEventListener('resize',refresh)
  if(model)A.dispose(model)
  if(held)A.dispose(held)
  A.dispose(staticGroup)
  for(const item of owned)item.dispose()
  renderer.dispose();renderer.forceContextLoss();canvas.remove()
 }
 window.addEventListener('resize',refresh)
 refresh();raf=requestAnimationFrame(frame)
 return {update,face,spin,reset,dispose,refresh,hit:at}
}
window.streetRelayScene=scene
})()
