// Reuse one WebGL context. Render on demand while the player is inspecting a set.
;(function(){
'use strict'
const T=THREE,A=StreetArt
let renderer
window.kitViewer=function(host){
 const canvas=host.querySelector('canvas')
 if(!renderer)renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(2,Math.max(1.35,devicePixelRatio)))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.setClearColor(0,0);canvas.replaceWith(renderer.domElement)
 const el=renderer.domElement
 el.setAttribute('aria-label','作品三维视图，拖动旋转')
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,200)
 const light=new T.DirectionalLight(0xfff1dd,2.28)
 light.position.set(-22,54,28);light.target.position.set(0,10,0)
 light.castShadow=true;light.shadow.mapSize.set(1536,1536)
 Object.assign(light.shadow.camera,{near:.1,far:130,left:-33,right:33,top:33,bottom:-33})
 light.shadow.normalBias=.022;light.shadow.bias=-.00018
 const rim=new T.DirectionalLight(0xe3f4ff,1.15)
 rim.position.set(12,16,-21)
 const floor=new T.Mesh(new T.PlaneGeometry(160,160),new T.ShadowMaterial({opacity:.16,color:0x1d4667}))
 floor.rotation.x=-Math.PI/2;floor.position.y=-.01;floor.receiveShadow=true
 scene.add(light,light.target,new T.HemisphereLight(0xfffefa,0xe1eaff,1.8),rim,floor)
 let blocks=[],neighbors=[],size=0,mode='front',spin=.43,elevation=.32,gap=0,frame=0
 let zoom=1,drag,holding=false
 function draw(){
  const w=host.clientWidth,h=host.clientHeight
  if(!(w&&h))return
  const aspect=w/h,strip=mode==='compare'
  blocks.forEach((g,i)=>{g.position.y=i*gap})
  const height=(strip?Math.max(size,...neighbors.map(g=>g.userData.max)):size)+gap*2
  const width=strip?48:16
  const depth=Math.abs(Math.cos(spin))*16+Math.abs(Math.sin(spin))*width
  const across=Math.abs(Math.cos(spin))*width+Math.abs(Math.sin(spin))*16
  const fit=Math.max(height*Math.cos(elevation)+depth*Math.sin(elevation),across/aspect)
  const half=(fit*.535+.45)/zoom
  const aim=height/2-.32
  cam.left=-half*aspect;cam.right=half*aspect;cam.top=half;cam.bottom=-half
  const a=90*Math.cos(elevation)
  cam.position.set(a*Math.sin(spin),aim+90*Math.sin(elevation),a*Math.cos(spin))
  cam.lookAt(0,aim,0);cam.updateProjectionMatrix()
  renderer.render(scene,cam)
 }
 const resize=()=>{
  if(!host.clientWidth||!host.clientHeight)return
  renderer.setSize(host.clientWidth,host.clientHeight,false);draw()
 }
 const obs=new ResizeObserver(resize)
 obs.observe(host)
 const ease=(x)=>x*x*(3-2*x)
 function setMode(target){
  cancelAnimationFrame(frame)
  mode=target;zoom=1
  if(!neighbors.length&&target==='compare'){
   neighbors=[Shops.list[0],Shops.list[2]].map((m,i)=>{
    const g=A.kit(m.parts);g.position.x=i?16:-16;scene.add(g);return g
   })
  }
  neighbors.forEach(g=>{g.visible=mode==='compare'})
  const endSpin={front:.43,rear:Math.PI+.28,compare:.13,split:0.37,top:0}[mode]
  const endAngle={front:.32,rear:.13,compare:.26,split:.24,top:1.5707}[mode]
  const endGap=mode==='split'?4.4:0
  const prev=spin,delta=Math.atan2(Math.sin(endSpin-spin),Math.cos(endSpin-spin))
  const elev=elevation,dist=gap,s=performance.now()
  function slide(now){
   const x=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(now-s)/420),f=ease(x)
   spin=prev+delta*f;elevation=elev+(endAngle-elev)*f;gap=dist+(endGap-dist)*f
   draw()
   if(x<1)frame=requestAnimationFrame(slide)
  }
  frame=requestAnimationFrame(slide)
 }
 el.onpointerdown=e=>{
  if(holding)return
  holding=true;el.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,spin,elevation}
 }
 el.onpointermove=e=>{
  if(!holding||e.pointerId!==drag.id)return
  cancelAnimationFrame(frame)
  spin=drag.spin+(drag.x-e.clientX)*.011
  elevation=Math.min(1.34,Math.max(.04,drag.elevation+(e.clientY-drag.y)*.008))
  draw()
 }
 el.onlostpointercapture=()=>{holding=false}
 el.onwheel=e=>{
  e.preventDefault();zoom=Math.min(2.3,Math.max(.78,zoom*Math.exp(-e.deltaY*.001)));draw()
 }
 function update(kit){
  blocks.forEach(A.dispose)
  size=kit.check.max*.4
  blocks=kit.ranges.map(parts=>{const g=A.kit(parts,true);scene.add(g);return g})
  resize()
 }
 function dispose(){
  obs.disconnect();cancelAnimationFrame(frame)
  el.onpointerdown=el.onpointermove=el.onlostpointercapture=el.onwheel=null
  blocks.concat(neighbors).forEach(A.dispose)
  light.shadow.dispose();floor.geometry.dispose();floor.material.dispose()
  renderer.renderLists.dispose();el.remove()
 }
 return {setMode,update,dispose}
}
})()
