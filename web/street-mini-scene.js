// The miniature camera and the printed book consume the same part array.
// Only the lower edge of the base, the suspended islands and the guide
// markers live outside the orderable model.
;(function(root){
'use strict'
const T=THREE,A=StreetArt,V=(...p)=>new T.Vector3(...p),clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const world=p=>V(p.x-8,p.y*.4,p.z-8)
function starGeo(){
 const outline=new T.Shape()
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,d=i%2?.255:.51
  outline[i?'lineTo':'moveTo'](Math.sin(a)*d,Math.cos(a)*d)
 }
 outline.closePath()
 return new T.ExtrudeGeometry(outline,{depth:.12,bevelThickness:.05,bevelSize:.053,bevelSegments:2})
}
function clarity(){
 // Fade the bricks directly between the lens and the player. A cylindrical
 // cutaway follows the view ray and leaves the collision grid unchanged.
 const mat=A.plastic.clone(),point={value:V()},enabled={value:1},roof={value:70}
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{point,enabled,roof})
  shader.vertexShader='varying vec3 miniPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   miniPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>`)
  shader.fragmentShader='uniform vec3 point;uniform float enabled;uniform float roof;varying vec3 miniPos;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   if(miniPos.y>roof+.01) discard;
   if(enabled>.5&&miniPos.y>point.y-.49){
    vec3 ray=normalize(cameraPosition-point);
    vec3 d=miniPos-point;
    float h=dot(d,ray);
    float k=length(d-ray*h);
    if(h>.34&&k<1.5+h*.035){
     if(k<1.21+h*.035||mod(gl_FragCoord.x+gl_FragCoord.y*3.,5.)>1.0) discard;
    }
   }`)
 }
 return {mat,point,enabled,roof}
}
function kitScene(host,work,avatar,take,command){
 const r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
 const gl=r.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
 const slow=!!(dbg&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)))
 const el=r.domElement,s=new T.Scene(),cam=new T.PerspectiveCamera(37,1,.05,450),ray=new T.Raycaster(),scene=new T.Group(),model=A.kit(work.parts)
 const actor=A.actor(avatar),v=V(),target=V(),aim=V(),focus=V(),peers=new Map(),clip=clarity(),slots=[]
 const owned=new Set([clip.mat]),own=o=>(owned.add(o),o),natural=!matchMedia('(prefers-reduced-motion:reduce)').matches
 r.setClearColor(0,0);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
 r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true
 el.setAttribute('aria-label','点击表面自动走过去，拖动转向，滚轮或捏合缩放')
 host.prepend(el)
 const sky=new T.HemisphereLight(0xfffdf3,0xffdfd4,1.92),sun=new T.DirectionalLight(0xffedd1,2.36),fill=new T.DirectionalLight(0xc3edff,1.19)
 sun.position.set(-26,48,27);fill.position.set(8,15,-25)
 sun.target.position.y=work.g.max*.14
 sun.castShadow=true;sun.shadow.mapSize.setScalar(slow?1024:2048)
 Object.assign(sun.shadow.camera,{left:-17,right:17,bottom:-20,top:Math.max(24,work.g.max*.28),near:.1,far:118})
 sun.shadow.normalBias=.022;sun.shadow.bias=-.0001
 s.add(sky,sun,sun.target,fill,scene,model,actor)
 model.traverse(o=>{if(o.isInstancedMesh)o.material=clip.mat})
 for(const child of actor.children)child.traverse(o=>{o.castShadow=false})
 actor.scale.setScalar(work.g.inhabit?.56:.2475)
 const group=new T.Group(),mats=new Map(),box=own(new T.BoxGeometry())
 const paint=c=>{
  if(!mats.has(c))mats.set(c,own(new T.MeshStandardMaterial({color:c,roughness:.44})))
  return mats.get(c)
 }
 function brick(p,x,y,z,w,h,d,c){
  const m=new T.Mesh(box,paint(c));m.scale.set(w,h,d);m.position.set(x,y+h*.5,z);p.add(m);return m
 }
 // Floating, stepped display plinth, suspended above a quilt of drifting clouds.
 for(const [width,height,col] of [[16.05,.6,'#0b5a65'],[15.6,.35,'#60d9be'],[15,.95,'#457f94'],[13,.8,'#36697b'],[11,.8,'#285169']]){
  group.position.y-=height
  brick(scene,0,group.position.y,0,width,height,width,col)
 }
 const islands=[]
 for(let i=0;i<16;i++){
  const m=new T.Group(),th=i*Math.PI/8,rr=31+8*Math.cos(4*th),h=-8+6*Math.cos(i*1.3)
  m.position.set(rr*Math.cos(th),h,rr*Math.sin(th));m.rotation.y=1.43*th
  const w=4+i%4,d=4+i%3
  brick(m,0,-.7,0,w,.7,d,'#8ccc8a');brick(m,0,-1.8,0,w-.45,1.1,d-.45,'#94858c')
  brick(m,0,-2.8,0,w-1.5,1,d-1.5,'#77677e')
  for(let j=0;j<2;j++){
   const x=j===1?1.2:-1.35,z=j===1?-.9:.4
   brick(m,x,0,z,.43,1.5,.43,'#b27544')
   for(let l=0;l<3;l++){
    const a=2-l*.48
    brick(m,x,1.3+l*.66,z,a,.67,a,[['#147d73','#36ae77','#a1db52'],['#eb868c','#fba9a9','#ffe0c5'],['#e8802b','#fca541','#ffdb58']][(i+j)%3][l])
   }
  }
  islands.push(m);s.add(m)
 }
 const clouds=[]
 for(let i=0;i<30;i++){
  const group=new T.Group(),k=i*.224,r=49+i%4*8
  group.position.set(r*Math.sin(k),-5+i*13%25,r*Math.cos(k))
  for(let j=-2;j<=2;j++)brick(group,j*1.81,0,j*.5,2.7,1.4+(2-Math.abs(j))*1.05,2.95,'#fffbff')
  clouds.push(group);s.add(group)
 }
 s.fog=new T.Fog(0xc7f2fb,12,52)
 const halo=own(new T.RingGeometry(.45,.55,36)),circle=own(new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.88,side:T.DoubleSide}))
 const disc=new T.Mesh(halo,circle);disc.rotation.x=-Math.PI/2;s.add(disc)
 const shade=own(new T.MeshBasicMaterial({color:0x294551,transparent:true,opacity:.27})),puck=new T.Mesh(own(new T.CircleGeometry(.49,20)),shade)
 puck.rotation.x=-Math.PI/2;s.add(puck)
 const yellow=own(new T.MeshStandardMaterial({color:0xffcd2d,emissive:0xff8709,emissiveIntensity:.69,roughness:.27}))
 const jewel=own(starGeo()),gemLight=own(new T.MeshBasicMaterial({color:0xffed77,transparent:true,opacity:.32,depthWrite:false}))
 const side=own(new T.SphereGeometry(.73,18,10))
 for(const p of work.g.landmarks){
  const m=new T.Group(),a=new T.Mesh(jewel,yellow),orb=new T.Mesh(side,gemLight)
  m.add(a,orb)
  for(const x of [-.88,.88])brick(m,x,.16*x,0,.1,.16,.1,'#fffabb')
  s.add(m);slots.push({a,m,p})
 }
 const burst=new T.Group()
 const confetti=Array.from({length:28},(_,i)=>brick(burst,0,0,0,.12,.18,.09,[0xffcc42,0x40dcc5,0xff666e,0xfffaf3][i%4]))
 s.add(burst)
 // The open wall doubles as a surreal window onto the rest of this street.
 // Build only on the first trip to the window. Nothing here changes the BOM.
 let skyline=null
 const surroundings=[]
 function makePanorama(){
  skyline=new T.Group()
  // Dream balcony. The room is hidden only while this view is active.
  for(let j=0;j<7;j++)brick(skyline,3.5,-.35,-6.7+j*1.04,14,.36,1.015,j%2?0xefd0a7:0xd99e62)
  brick(skyline,3.5,-.69,-3.6,14.2,.34,7.4,0x985942)
  for(const x of [-3.22,9.78]){
   brick(skyline,x,0,-6.8,.62,1.47,.62,0x793e2d)
   brick(skyline,x,1.47,-6.8,.9,.16,.9,0x254357)
   brick(skyline,x,1.63,-6.8,.65,.8,.65,0xffd16e)
   brick(skyline,x,2.43,-6.8,.93,.18,.93,0x254357)
   brick(skyline,x,2.61,-6.8,.57,.24,.57,0x45726c)
  }
  const samples=work.street?.length?work.street:[work.parts]
  for(const [i,parts] of samples.entries()){
   const island=new T.Group(),m=A.kit(parts)
   const small=Math.min(.42,6.2/(B.check(parts).max*.4))
   m.scale.setScalar(small);m.rotation.y=(i%2?-.29:.26)
   m.traverse(o=>{o.castShadow=false});island.add(m);surroundings.push(m)
   for(let j=0;j<5;j++){
    const span=16*small+(j===0?.5:.7)-j*.96
    if(span<.6)break
    brick(island,0,-.56*(j+1),0,span,.56,span,[0x91c889,0x679e78,0x846475,0x78647a,0x675571][j])
   }
   island.position.set([1.45,-6.6,9.4][i],[1.18,2.13,.83][i],[-18.5,-23,-22][i])
   island.userData.rest=island.position.y
   island.rotation.y=i===2?-.08:.05
   skyline.add(island)
  }
  const balloon=new T.Group()
  for(let j=0;j<6;j++){
   const w=[1.8,2.4,3.2,3.2,2.7,1.8][j]
   brick(balloon,0,2+j*.58,0,w,.58,w,[0xe55246,0xf67951,0xffdab0,0xffb136,0xf67951,0xe55246][j])
  }
  for(const x of [-.49,.49])for(const z of [-.49,.49])brick(balloon,x,.9,z,.055,1.2,.055,0x523d41)
  brick(balloon,0,0,0,1.22,.78,1.22,0x955f43)
  brick(balloon,0,.76,0,1.37,.21,1.37,0xf1a752)
  balloon.scale.setScalar(.64);balloon.position.set(-2.8,6.4,-18.2);balloon.userData.rest=6.4;balloon.rotation.y=.44
  skyline.add(balloon)
  s.add(skyline)
 }
 const pics=new Map()
 let floor=0,fx=null,width=1,height=1,yaw=.34,tilt=.54,mode='near',zoom=1,touch=null,drag=false,ready=false,remember=-1,goal=0,flyT=0
 let stopped=false,night=false,force=true,point=null,init=true,mark=null
 const measure=()=>{
  if(stopped)return
  width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight)
  cam.aspect=width/height;cam.updateProjectionMatrix()
  r.setPixelRatio(Math.min(1.8,Math.max(1.18,devicePixelRatio),Math.sqrt((slow?1050000:2360000)/(width*height))))
  r.setSize(width,height,false);force=true
 }
 const obs=new ResizeObserver(measure);obs.observe(host);measure()
 function setMode(m){
  if(m==='room'){tilt=.37;yaw=Math.PI+.15;init=true}
  else if(m==='bay'){if(!skyline)makePanorama();tilt=.074;yaw=.14;init=true}
  else if(m==='map'){tilt=1.557;yaw=0}
  else if(m==='full'){tilt=.44;yaw=.38}
  else if(m==='eyes'){tilt=-.04}
  else if(tilt<.12||tilt>1.2)tilt=.52
  mode=m;zoom=1;force=true
 }
 function time(on){
  night=on;host.classList.toggle('miniMoon',night)
  s.fog.color.set(on?0x524379:0xc7f2fb)
  sun.color.set(on?0x9ac8ff:0xffedd1);sun.intensity=on?1.56:2.36
  sky.color.set(on?0xc6c3ff:0xfffdf3);sky.intensity=on?1.28:1.92
  fill.color.set(on?0xffb786:0xc3edff);fill.intensity=on?1.53:1.19;force=true
 }
 function project(point){
  v.copy(point).project(cam)
  return {x:(v.x*.5+.5)*width,y:(.5-v.y*.5)*height,out:v.z>1||v.z<0}
 }
 function draw({me,team=[],mask,t,dt,follow,showStars=true,cut=70}){
  if(stopped)return
  force=false
  const bay=mode==='bay'
  if(skyline){
   skyline.visible=bay
   model.visible=!bay;scene.visible=!bay
   if(bay){
    skyline.position.y=floor*.4
    for(const [j,m] of skyline.children.entries())if(m.userData.rest!==undefined)m.position.y=m.userData.rest+(natural?.31*Math.sin(j*1.1+t*.64):0)
   }
  }
  const p=world(me);p.y+=.055
  actor.position.copy(p);actor.rotation.y=bay?.36:me.yaw
  actor.userData.pose(me.walk,me.flying,dt,t<flyT?'hooray':bay?'wave':null)
  actor.visible=mode!=='eyes'
  puck.position.copy(p);puck.visible=!me.flying&&mode!=='eyes'
  const dist=bay?Math.max(14.8,8.75/cam.aspect)*zoom:mode==='room'?Math.max(17.4,19.2/cam.aspect)*zoom:mode==='near'?Math.max(12,Math.min(21,13/cam.aspect))*zoom:mode==='eyes'?.02:Math.max(33,36/cam.aspect,mode==='map'?work.g.max*.20+29:work.g.max*.82)*zoom
  s.fog.near=bay?32:Math.max(9,dist+8);s.fog.far=s.fog.near+37
  point=p;clip.point.value.copy(p);clip.point.value.y+=work.g.inhabit?1.29:.59
  clip.enabled.value=mode==='near'||bay?1:0;clip.roof.value=cut
  if(bay)aim.copy(p).add(V(-Math.min(3.15,1.9*cam.aspect),3.84,0))
  else if(mode==='room')aim.set(0,floor*.4+2.42,-3.32)
  else if(mode==='map'||mode==='full')aim.set(0,Math.min(work.g.max*.195,cut/2),0)
  else aim.copy(p).y+=(mode==='eyes'?1.08:.94)*(work.g.inhabit?2:1)
  target.lerp(aim,init||!natural||mode==='eyes'||slow?1:1-Math.exp(-dt*15))
  init=false
  const r1=Math.cos(tilt)*dist
  cam.position.set(r1*Math.sin(yaw),Math.sin(tilt)*dist,r1*Math.cos(yaw)).add(target)
  cam.lookAt(target);cam.updateMatrixWorld()
  for(const [i,{p,m,a}] of slots.entries()){
   m.visible=showStars&&!(mask&(1<<i))
   m.position.copy(world(p));m.position.y+=1.08+.18*Math.sin(2.35*t+i)
   m.quaternion.copy(cam.quaternion);a.rotation.y=.45*Math.sin(t*1.9)
  }
  disc.visible=!!follow
  if(follow){disc.position.copy(world(follow));disc.position.y+=.23;disc.scale.setScalar(1+Math.sin(t*3)*.14)}
  for(const [i,m] of islands.entries())m.position.y=-8+6*Math.cos(i*1.3)+(natural?.58*Math.sin(i+t*.45):0)
  if(remember!==mask){remember=mask;force=true}
  const seen=new Set()
  for(const q of team){
   seen.add(q.id)
   if(!peers.has(q.id)){
    const rig=A.actor(q.avatar);rig.scale.setScalar(work.g.inhabit?.56:.245);rig.traverse(o=>{o.castShadow=false});s.add(rig)
    const tag=document.createElement('div');tag.className='miniGuest';tag.textContent=q.name;host.appendChild(tag)
    peers.set(q.id,{rig,tag})
   }
   const {rig,tag}=peers.get(q.id),k=q.mini
   rig.position.copy(world(k));rig.position.y+=.05;rig.rotation.y=k.yaw
   if(bay&&rig.position.distanceTo(p)<2.25){rig.position.x-=2.64;rig.rotation.y=.12}
   rig.userData.pose(k.walk,false,dt)
   const pos=project(rig.position.clone().add(V(0,work.g.inhabit?3.8:1.72,0)))
   tag.hidden=pos.out||pos.x<8||pos.x>width-8||pos.y<24||pos.y>height;tag.style.transform='translate('+Math.round(pos.x)+'px,'+Math.round(pos.y)+'px) translate(-50%,-100%)'
  }
  for(const [key,{rig,tag}] of peers)if(!seen.has(key)){A.dispose(rig);tag.remove();peers.delete(key)}
  if(fx){
   const a=t-fx.at
   fx.group.visible=a>=0&&a<4
   if(fx.group.visible)for(const [i,j] of fx.group.children.entries()){
    const k=(i*.64+a*.82)%2.5
    j.position.y=k
    j.position.x=.64*Math.sin(a*1.5+i)
    j.scale.setScalar(.22*Math.sin(k*1.25))
    j.rotation.set(.24*i,a*.83,.22*i)
   }
  }
  burst.visible=natural&&t<flyT
  if(burst.visible){
   const f=1-(flyT-t)
   burst.position.copy(p)
   for(const [i,o] of confetti.entries()){
    const a=i*3.34,d=f*(2+i%4*.7)
    o.position.set(Math.sin(a)*d,1+Math.sin(f*3.1)*(1+i%6*.44)-f*.68,Math.cos(a)*d)
    o.rotation.set(a+f*5,f*11,a);o.scale.set(.1,.18,.06).multiplyScalar(1-f*.68)
   }
  }
  r.render(s,cam)
  ready=true
  const targetTag=slots.find((v,i)=>!(mask&(1<<i)))
  const anchor=follow?world(follow).add(V(0,1,0)):targetTag?.m.position
  return anchor&&project(anchor)
 }
 const span=()=>{const [a,b]=pics.values();return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 el.onpointerdown=e=>{
  if(e.button>0)return
  pics.set(e.pointerId,e);el.setPointerCapture(e.pointerId);drag=pics.size>1
  touch={x:e.clientX,y:e.clientY,yaw,tilt,zoom,d:drag?span():1}
 }
 el.onpointermove=e=>{
  if(!touch||!pics.has(e.pointerId))return
  pics.set(e.pointerId,e)
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y
  if(Math.hypot(dx,dy)>4)drag=true
  if(!drag)return
  if(pics.size>1)zoom=clamp(touch.zoom*touch.d/span(),.47,2.08)
  else if(mode!=='map'){
   yaw=touch.yaw-dx*.009;tilt=clamp(touch.tilt+dy*.007,mode==='eyes'?-1.3:.095,1.54)
  }
  force=true
 }
 el.onpointerup=e=>{
  if(!touch||drag||!ready||pics.size>1)return
  const rect=el.getBoundingClientRect()
  ray.setFromCamera({x:(e.clientX-rect.x)*2/rect.width-1,y:1-(e.clientY-rect.y)*2/rect.height},cam)
  const hits=ray.intersectObjects([...model.children,...slots.filter(q=>q.m.visible).map(q=>q.m)],true)
  for(const hit of hits){
   const marker=slots.find(q=>q.m===hit.object.parent)
   if(marker)return take(marker.p)
   const p=hit.object.userData.refs?.[hit.instanceId]
   if(!p||p.y*.4>=clip.roof.value)continue
   const [w,d]=B.footprint(p)
   const goal={x:clamp(Math.floor(hit.point.x+8),p.x,p.x+w-1)+.5,z:clamp(Math.floor(hit.point.z+8),p.z,p.z+d-1)+.5,y:p.y+B.types[p.id].plates}
   if(goal.y<=work.g.max&&work.g.open[goal.y*256+Math.floor(goal.z)*16+Math.floor(goal.x)])return take(goal)
  }
  command('miss')
 }
 el.onlostpointercapture=e=>{pics.delete(e.pointerId);if(!pics.size)touch=null;else drag=true}
 el.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(.00145*e.deltaY),.47,2.08);force=true}
 function effect(line,t){
  if(fx)fx.group.removeFromParent()
  const group=new T.Group(),hues={kitchen:[0xfff7e2,0xffcba2],studio:[0xe86183,0x4fcfbb,0xffdf52],bedroom:[0xffee7d,0xb5c5ff],music:[0xff8092,0x47d7c6,0xffd84b],library:[0xffea95,0xfffeeb],lounge:[0xee818c,0xffe5b5]}
  const c=hues[line.id]||hues.kitchen
  const p=world(line.effect||{...line.look,x:line.look.x+.5,z:line.look.z+.5,y:line.floor+4})
  group.position.copy(p)
  for(let i=0;i<6;i++){
   const a=new T.Mesh(line.id==='bedroom'?jewel:line.id==='kitchen'?side:box,paint(c[i%c.length]))
   a.position.z=Math.cos(i)*.39
   group.add(a)
  }
  s.add(group);fx={group,at:t}
 }
 function dispose(){
  stopped=true;obs.disconnect();el.onwheel=el.onpointerdown=el.onpointerup=el.onpointermove=el.onlostpointercapture=null
  for(const {rig,tag} of peers.values()){A.dispose(rig);tag.remove()}
  for(const m of surroundings)A.dispose(m)
  A.dispose(model);A.dispose(actor);sun.shadow.dispose()
  for(const o of owned)o.dispose()
  el.remove();r.dispose();r.forceContextLoss?.()
 }
 return {draw,dispose,setMode,time,effect,floor:y=>{floor=y;if(fx){fx.group.removeFromParent();fx=null}},get yaw(){return yaw},get mode(){return mode},get force(){return force},get night(){return night},el,slow,project:p=>project(world(p)),yay:t=>{flyT=t+1}}
}
root.tinyScene=kitScene
})(window)
