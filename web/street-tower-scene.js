// A demand-rendered model turntable. Only the actual, checked floor models
// are selectable. The brass pedestal and celebration confetti are scenery.
;(function(){
'use strict'
const T=THREE,A=StreetArt,step=4.8
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
window.streetTowerScene=function(host,choose){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','接力高塔。拖动旋转，点楼层查看。')
 host.append(canvas)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,10,-10,.5,300)
 const light=new T.DirectionalLight(0xfff0d7,2.4)
 light.position.set(-22,60,38);light.target.position.set(0,20,0)
 light.castShadow=true;light.shadow.mapSize.set(1024,1024)
 Object.assign(light.shadow.camera,{near:.5,far:135,left:-38,right:38,top:40,bottom:-40})
 light.shadow.normalBias=.026;light.shadow.bias=-.00016
 const rim=new T.DirectionalLight(0xb5e3ff,1.1);rim.position.set(21,13,-24)
 const fill=new T.HemisphereLight(0xfffcf5,0xcbdef0,1.95)
 scene.add(light,light.target,fill,rim)
 const resources=new Set(),keep=o=>{resources.add(o);return o}
 function disk(radius,y,h,c){
  const geo=keep(new T.CylinderGeometry(radius,radius,h,40))
  const m=keep(new T.MeshPhongMaterial({color:c,shininess:24}))
  const obj=new T.Mesh(geo,m);obj.position.y=y;obj.receiveShadow=true
  scene.add(obj)
 }
 disk(12.05,-1.3,.8,'#194358')
 disk(12.3,-.9,.23,'#df9a39')
 disk(12,-.42,.76,'#256973')
 disk(11.62,-.09,.17,'#b6d9bf')
 const pin=new T.Mesh(keep(new T.CylinderGeometry(.35,.35,.22,14)),keep(new T.MeshPhongMaterial({color:'#f8cd60'})))
 for(let i=0;i<24;i++){
  const p=pin.clone(),t=i*Math.PI/12
  p.position.set(Math.sin(t)*11.2,.08,Math.cos(t)*11.2);scene.add(p)
 }
 const sparks=keep(new T.InstancedMesh(keep(new T.BoxGeometry(.32,.13,.65)),keep(new T.MeshLambertMaterial()),32))
 sparks.frustumCulled=false;sparks.visible=false;scene.add(sparks)
 for(let i=0;i<sparks.count;i++)sparks.setColorAt(i,new T.Color(['#e35138','#fff3b4','#ffb837','#417fe0'][i%4]))
 const matrix=new T.Matrix4(),angles=new T.Euler(),ray=new T.Raycaster()
 const pane=keep(new T.PlaneGeometry(1,1))
 const lit=keep(new T.MeshBasicMaterial({transparent:true,opacity:.87,depthWrite:false}))
 const shine=document.createElement('canvas')
 shine.width=shine.height=64
 const ctx=shine.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32)
 gradient.addColorStop(0,'rgba(255,248,190,.88)');gradient.addColorStop(.38,'rgba(255,190,50,.31)');gradient.addColorStop(1,'rgba(255,148,56,0)')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
 const aura=keep(new T.SpriteMaterial({map:keep(new T.CanvasTexture(shine)),blending:T.AdditiveBlending,depthWrite:false}))
 let dark=false
 function illumination(group,design,j){
  const lamps=new T.Group()
  lamps.userData.level=j
  lamps.visible=dark;group.add(lamps)
  function halo(x,y,z,r){
   const spark=new T.Sprite(aura)
   spark.raycast=()=>{}
   spark.position.set(x,y,z);spark.scale.setScalar(r)
   lamps.add(spark)
  }
  if(design){
   const indices=[...design.pattern].map((p,i)=>p==='3'?i:-1).filter(i=>i>=0)
   if(indices.length){
    const grid=new T.InstancedMesh(pane,lit,indices.length)
    const tone=new T.Color(LIB.e.colors[design.colors[3]].hex).lerp(new T.Color(0xffed99),.46)
    indices.forEach((i,n)=>{
     const x=i%8-3.5,y=j*step+.8+(4-(i>>3))*.8
     grid.setMatrixAt(n,matrix.makeScale(.974,.772,1).setPosition(x,y,4.008))
     grid.setColorAt(n,tone)
    })
    lamps.add(grid)
   }
  }else if(j){
   for(let i=0;i<j-1;i++)halo(-5+(i%4)*3,j*step+2.25,i<4?2:-4,5.2)
   if(j===9)halo(0,j*step+4.6,-1,9)
  }else halo(0,3.8,4.4,5)
  return lamps
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let segments=[],count=0,zoom=1,spin=.33,pitch=.24,target=-1,span=21,aim=10
 let motion=null,landing=null,pointer=null,frame=0,disposed=false
 function pose(){
  const ratio=host.clientWidth/Math.max(1,host.clientHeight)
  const h=(count+2)*step,focus=target>0
  const width=focus?19:25
  const depth=(Math.abs(Math.cos(spin))+Math.abs(Math.sin(spin)))*16
  const tall=focus?12:h*Math.cos(pitch)+depth*Math.sin(pitch)+4.9
  return {span:Math.max(tall,width/ratio),aim:focus?(target+.5)*step-.35:h*.48-.9}
 }
 function draw(now){
  frame=0
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h||disposed)return
  const real=pose()
  aim=real.aim;span=real.span
  if(motion){
   const u=reduced.matches?1:clamp((now-motion.start)/440,0,1),v=u*u*(3-2*u)
   span=motion.span+(span-motion.span)*v
   aim=motion.aim+(aim-motion.aim)*v
   if(motion.turn){
    spin=motion.spin+motion.delta*v;pitch=motion.pitch+(motion.end-motion.pitch)*v
   }
   if(u>=1)motion=null
  }
  if(landing){
   const {start,index}=landing,t=reduced.matches?1:clamp((now-start)/900,0,1)
   const bump=Math.max(0,1-t*2.1)
   const floor=segments[index]?.group,roof=segments.at(-1)?.group
   if(floor)floor.position.y=bump*bump*3.3
   if(roof)roof.position.y=Math.max(0,1-t*1.64)**2*4.2
   const a=clamp((t-.33)/.67,0,1)
   sparks.visible=a>0&&a<1
   if(sparks.visible){
    for(let i=0;i<sparks.count;i++){
     const phi=i*2.4,rad=6+a*(3+i%6)
     matrix.makeRotationFromEuler(angles.set(a*5+i,a*10,i*.6+a*4))
     matrix.scale(new T.Vector3(1-a*a,1-a*a,1-a*a))
     matrix.setPosition(Math.cos(phi)*rad,(index+.6)*step+a*(11+i%8)-a*a*19,Math.sin(phi)*rad)
     sparks.setMatrixAt(i,matrix)
    }
    sparks.instanceMatrix.needsUpdate=true
   }
   if(t===1)landing=null
  }
  const half=span*.52/zoom
  camera.left=-half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half
  const along=112*Math.cos(pitch)
  camera.position.set(along*Math.sin(spin),aim+112*Math.sin(pitch),along*Math.cos(spin))
  camera.lookAt(0,aim,0);camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  if(motion||landing)paint()
 }
 function paint(){if(!frame&&!disposed)frame=requestAnimationFrame(draw)}
 function resize(){
  renderer.setPixelRatio(Math.min(1.75,devicePixelRatio))
  renderer.setSize(Math.max(host.clientWidth,1),Math.max(host.clientHeight,1),false);paint()
 }
 const observer=new ResizeObserver(resize)
 observer.observe(host)
 function turn(mode='all',index=-1){
  zoom=1
  target=index>0&&index<=count?index:-1
  const next={all:.32,front:0,side:Math.PI/2+.08,back:Math.PI+.24,focus:.05}[mode]??.32
  motion={start:performance.now(),turn:true,spin,pitch,aim,span,
   delta:Math.atan2(Math.sin(next-spin),Math.cos(next-spin)),
   end:mode==='focus'||mode==='front'?.078:.24}
  paint()
 }
 function night(value){
  dark=value
  light.intensity=dark?1.36:2.4
  light.color.set(dark?0xadcaff:0xfff0d7)
  fill.intensity=dark?.89:1.95
  rim.color.set(dark?0x9fafff:0xb5e3ff)
  for(const part of segments)part.lamps.visible=dark
  paint()
 }
 function update(model,arrived=0,plans=[]){
  for(const s of segments)s.group.position.y=0
  landing=null;sparks.visible=false
  const first=!segments.length
  const ranges=model.ranges
  const before=count;count=ranges.length-2
  if(target>count)target=-1
  const next=ranges.map((parts,j)=>{
   const design=plans[j-1]
   const revision=B.revision(parts)+(design?design.pattern+design.colors[3]:''),prior=segments[j]
   if(revision===prior?.revision)return prior
   const group=A.kit(parts,true)
   group.userData.level=j;scene.add(group)
   return {group,revision,lamps:illumination(group,design,j)}
  })
  for(const seg of segments)if(!next.includes(seg))A.dispose(seg.group)
  segments=next
  if(!first&&before!==count)motion={start:performance.now(),aim,span}
  if(arrived&&!reduced.matches){
   landing={start:performance.now(),index:arrived}
   if(target>0)target=arrived
  }
  paint()
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||pointer)return
  canvas.setPointerCapture(e.pointerId)
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,spin,pitch,drag:false}
 }
 canvas.onpointermove=e=>{
  if(pointer?.id!==e.pointerId)return
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
  if(!pointer.drag&&Math.hypot(dx,dy)<4)return
  motion=null;pointer.drag=true;spin=pointer.spin-dx*.012
  pitch=clamp(pointer.pitch+dy*.009,.01,1.38);paint()
 }
 canvas.onpointerup=e=>{
  if(pointer?.id!==e.pointerId)return
  if(!pointer.drag){
   const p=canvas.getBoundingClientRect()
   ray.setFromCamera({x:2*(e.clientX-p.left)/p.width-1,y:1-2*(e.clientY-p.top)/p.height},camera)
   const hit=ray.intersectObjects(segments.map(s=>s.group),true)[0]?.object
   const i=hit?.parent?.userData.level
   if(i>0&&i<=count)choose(i)
  }
  pointer=null
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{pointer=null}
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),.75,2.15);paint()}
 function dispose(){
  disposed=true;observer.disconnect();cancelAnimationFrame(frame)
  for(const seg of segments)A.dispose(seg.group)
  for(const resource of resources)resource.dispose()
  light.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()
 }
 resize()
 return {update,turn,night,dispose}
}
})()
