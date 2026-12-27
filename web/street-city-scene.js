// 造城沙盘 · Eight independent kits on a continuous quay. Only the lot
// models come from the user's parts arrays. The tide, pedestrians, road
// and scenery are reversible set dressing, never copied into an order.
;(function(root){
'use strict'
const order=[6,4,2,0,1,3,5,7],positions=order.map((_,i)=>16*order.indexOf(i)-56)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,k)=>a+(b-a)*k
const tau=Math.PI*2,limit=120,shore=-1.92
const themes=[
 // sky / haze / distant islands / water / sand / road / turf / leaves / lamps
 ['#72c0f2','#fff2d9','#8bbfc8','#45d9d5','#168ec7','#edcf9e','#637384','#83ba69','#297651 #4da963 #8bcc5f #bada61','#f36b43','#ffd296'],
 ['#9ebfe8','#ffdfd6','#be94aa','#66c7d7','#5084ab','#f7d6ba','#746f81','#9dc879','#b94975 #dc617d #fa93ad #ffc5cb','#de4671','#ffd3ae'],
 ['#58b3d9','#fff5d7','#659e87','#42bfb2','#117b8f','#edd9a6','#5c6e65','#81b352','#175e56 #238259 #55a448 #9dc943','#f3862b','#ffd88a'],
 ['#f6b377','#fff1ce','#c28268','#50babe','#217c9e','#f2c78e','#805f58','#ca9b46','#ab3322 #d74816 #fd9428 #ffd34a','#e0492f','#ffc76f'],
 ['#8abbe9','#f8f6ff','#799ec9','#a4eef7','#588ace','#e7ebf5','#7d8ba5','#dcedf8','#315e71 #498696 #add8e9 #f4feff','#e74451','#ffcd72'],
 ['#151539','#8d74af','#453f7e','#4169a9','#1d245d','#d4b5a5','#4e4e78','#474488','#323676 #5149a2 #a772d0 #ff94c1','#fb6291','#ffc36e']
].map(([sky,haze,ridge,aqua,deep,paving,road,grass,colors,accent,light])=>
 ({sky,haze,ridge,aqua,deep,paving,road,grass,leaves:colors.split(' '),accent,light}))

function streetCityScene(el,{select,avatar}={}){
 const {THREE:T,StreetArt:A,B,LIB}=root
 const V=(...v)=>new T.Vector3(...v),C=v=>new T.Color(v)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.5,480)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','街道沙盘，点击地块选择，拖动旋转，滚轮或双指缩放')
 Object.assign(canvas.style,{display:'block',width:'100%',height:'100%',touchAction:'none',cursor:'grab'})
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 const cpu=!!ext&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
 const reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const cap=cpu?1300000:3000000
 el.append(canvas)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 const owned=new Set(),keep=v=>(owned.add(v),v)
 let seed=77164
 const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 const choose=a=>a[Math.floor(random()*a.length)]
 const rock=c=>c===undefined?'#ffffff':typeof c==='string'?c:LIB.e.colors[c]?.hex||c
 const tint=(c,n)=>C(rock(c)).multiplyScalar(n).getStyle()
 const temp=new T.Object3D(),spot=new T.Vector3(),painter=new T.Color()
 const setRoot=new T.Group(),buildings=new T.Group(),props=new T.Group()
 scene.add(setRoot,buildings)
 let progress=[],motion=[],selected=-1,hover=-1,style=-1,theme,night=false
 let width=0,height=0,dirty=true,disposed=false,now=0,last=0,raf=0
 const source=Array(8).fill(null),lots=Array(8).fill(null),drafts=Array(8).fill(null)
 const marker=new T.Group(),hoverMark=new T.Group()
 scene.add(marker,hoverMark)
 const light=new T.DirectionalLight(0xffecd0,2.12)
 light.position.set(-48,82,46);light.target.position.set(0,3,0)
 light.castShadow=true
 light.shadow.mapSize.setScalar(cpu?2048:4096)
 Object.assign(light.shadow.camera,{near:1,far:218,left:-82,right:82,top:71,bottom:-71})
 light.shadow.bias=-.00017;light.shadow.normalBias=.024
 const ambient=new T.HemisphereLight(0xfffcf8,0xd1deff,1.78)
 const fill=new T.DirectionalLight(0xccedff,.83)
 fill.position.set(20,12,-37)
 const rim=new T.DirectionalLight(0xffcda7,.36)
 rim.position.set(38,12,19)
 scene.add(light,light.target,ambient,fill,rim)
 scene.fog=new T.Fog(0xfff4e2,126,217)
 const edge=keep(new T.MeshPhongMaterial({shininess:36,specular:0x33353a}))
 const luminous=keep(new T.MeshBasicMaterial())
 const unit=A.beveled(1,1,1),box=keep(new T.BoxGeometry(1,1,1))
 const round=keep(new T.CylinderGeometry(.5,.5,1,12))
 const capGeo=keep(new T.CylinderGeometry(.478,.5,1,12))



 // A small voxel atlas darkens corners and recesses of the real facade.
 // Four nearest face neighbours are enough to ground a stud or cornice.
 const occupancy=new Uint8Array(128*16*limit)
 const vox=keep(new T.DataTexture(occupancy,128,16*limit,T.RedFormat,T.UnsignedByteType))
 vox.minFilter=vox.magFilter=T.NearestFilter;vox.needsUpdate=true
 const plastic=keep(new T.MeshPhongMaterial({shininess:41,specular:0x323234}))
 plastic.onBeforeCompile=shader=>{
  shader.uniforms.cityData={value:vox}
  shader.vertexShader='varying vec3 cityWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   vec4 cityVertex=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    cityVertex=instanceMatrix*cityVertex;
   #endif
   cityWorld=(modelMatrix*cityVertex).xyz;
   #include <project_vertex>
  `)
  shader.fragmentShader=`
   varying vec3 cityWorld;
   uniform sampler2D cityData;
   float cityOcc(vec3 p){
    if(any(lessThan(p,vec3(0.)))||any(greaterThanEqual(p,vec3(128.,120.,16.))))return 0.;
    return texture2D(cityData,(vec2(p.x,p.y*16.+p.z)+.5)/vec2(128.,1920.)).r;
   }
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 cn=normalize((vec4(normal,0.)*viewMatrix).xyz);
   vec3 cv=(cityWorld+vec3(64.,0.,8.))*vec3(1.,2.5,1.)+.18*cn;
   vec3 cell=floor(cv),away=fract(cv)-.5,toward=sign(away);
   vec3 adjacent=vec3(
    cityOcc(cell+vec3(toward.x,0.,0.)),
    cityOcc(cell+vec3(0.,toward.y,0.)),
    cityOcc(cell+vec3(0.,0.,toward.z)));
   vec3 shade=2.*abs(away);
   float crease=dot(adjacent,shade*shade*(1.-abs(cn)));
   outgoingLight*=1.-min(.50,crease*.31)-.08*max(0.,1.-cv.y*.14);
   #include <opaque_fragment>
  `)
 }
 const mirror=new T.PerspectiveCamera(),reflection=keep(new T.WebGLRenderTarget(cpu?416:768,cpu?300:540))
 const tide={blue:{value:C()},time:{value:0},aqua:{value:C()},deep:{value:C()},haze:{value:C()},spark:{value:C()},
  distance0:{value:80},viewMirror:{value:new T.Matrix4()},lightMap:{value:reflection.texture},strength:{value:0}}
 const waterMat=keep(new T.ShaderMaterial({
  uniforms:tide,
  vertexShader:`
   varying vec3 P;
   varying vec4 clip;
   void main(){
    P=(modelMatrix*vec4(position,1.)).xyz;
    clip=gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:`
   uniform float time,distance0,strength;
   uniform vec3 aqua,deep,haze,spark,blue;
   varying vec4 clip;
   uniform mat4 viewMirror;
   uniform sampler2D lightMap;
   varying vec3 P;
   float hash(vec2 p){return fract(sin(dot(p,vec2(13.837,47.719)))*2586.1379);}
   float noise(vec2 p){
    vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
   }
   void main(){
    float dist=distance(cameraPosition,P),t=time*.48;
    float fade=smoothstep(distance0+24.,distance0+135.,dist);
    float n=noise(P.xz*vec2(.32,2.7)+vec2(-.34*t,.43*t));
    float m=noise(P.xz*vec2(.58,2.35)+vec2(.21*t,.8*t));
    float bay=length(max(vec2(0.),abs(P.xz-vec2(0.,2.))-vec2(78.,20.)));
    vec3 c=mix(aqua,deep,smoothstep(-2.,21.,bay+n*2.));
    c*=.87+.27*n;
    vec4 r=viewMirror*vec4(P,1.);
    vec2 uv=.5+.5*r.xy/r.w;
    uv+=vec2(.009*(n-.5),.038*(m-.5)+.012*(n-.5));
    vec3 mirrored=texture2D(lightMap,clamp(uv,.001,.999)).rgb;
    float shine=smoothstep(.74,.95,n*.6+m*.4);
    float edge=smoothstep(.02,.067,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    c=mix(c,mirrored*vec3(.78,.98,1.08),strength*edge*(.28+.12*m));
    c+=spark*shine*.84;
    float a=.5+.5*clip.y/clip.w;
    c=mix(c,mix(haze,blue,smoothstep(.68,1.10,a)*.8),fade);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 }))
 const water=new T.Mesh(keep(new T.PlaneGeometry(720,720)),waterMat)
 water.rotation.x=-Math.PI/2;water.position.y=shore;scene.add(water)
 const reflectedTarget=V()
 let mirrorDirty=true,shadowDirty=true,detailRatio=1
 function reflect(){
  // Re-render only on layout/view changes. Ripples drift over the cached
  // projection without a second full draw on every animation frame.
  mirror.copy(cam)
  mirror.position.y=2*shore-cam.position.y
  mirror.up.set(0,-1,0)
  reflectedTarget.copy(look);reflectedTarget.y=2*shore-look.y
  mirror.lookAt(reflectedTarget);mirror.updateMatrixWorld()
  tide.viewMirror.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  renderer.setRenderTarget(reflection)
  water.visible=marker.visible=hoverMark.visible=tag.visible=false
  renderer.render(scene,mirror)
  renderer.setRenderTarget(null)
  water.visible=true;updateMark()
  mirrorDirty=false;tide.strength.value=1
 }
 function paint(capture=false){
  if(disposed||style<0||!width||!height)return
  // Low triangle-count equivalents are used only while moving a
  // software renderer. Settled views and exported photos keep bevels.
  const fast=cpu&&!capture&&!!(moving||progress.length||gestures.size)
  const ratio=fast?Math.min(detailRatio,Math.sqrt(380000/(width*height))):detailRatio
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
  for(let i=0;i<8;i++)if(drafts[i]){
   drafts[i].visible=fast;lots[i].visible=!fast
  }
  if(shadowDirty&&!fast){
   renderer.shadowMap.needsUpdate=true
   shadowDirty=false
  }
  if(mirrorDirty&&(capture||(!moving&&!progress.length&&!gestures.size)))reflect()
  updateTag()
  if(capture)marker.visible=hoverMark.visible=tag.visible=false
  tide.time.value=now
  for(const f of motion)f(now)
  renderer.render(scene,cam)
  if(capture){updateMark();updateTag()}
  dirty=capture
 }
 function resize(){
  if(disposed)return
  const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight)
  if(width===w&&height===h)return
  width=w;height=h
  detailRatio=Math.min(Math.max(root.devicePixelRatio||1,width<650?2:1.38),2,Math.sqrt(cap/(w*h)))
  renderer.setPixelRatio(detailRatio)
  renderer.setSize(w,h,false)
  cam.aspect=w/h;cam.updateProjectionMatrix()
  view(mode,true)
 }
 function step(ms){
  if(disposed)return
  raf=requestAnimationFrame(step)
  if(document.hidden)return
  const busy=moving||progress.length||gestures.size
  if(!dirty&&(reduced&&!busy||ms-last<(busy?12:cpu?680:32)))return
  const dt=last?Math.min(.16,(ms-last)*.001):.016
  last=ms
  if(!reduced)now+=dt
  if(moving)moveCamera(dt)
  if(progress.length)settle(ms)
  paint()
 }
 function image(){
  if(disposed||style<0)return ''
  resize()
  if(moving)moveCamera(10)
  if(progress.length)settle(Infinity)
  paint(true)
  return canvas.toDataURL('image/jpeg',.94)
 }


 const look=V(),gestures=new Map(),cast=new T.Raycaster()
 const lens={x:0,y:0,z:0,a:0,b:0,h:0},goal={...lens}
 let mode='hero',moving=false,tap,grab
 const valid=k=>Number.isInteger(k)&&k>=0&&k<8
 function view(next,snap=false){
  mode=next
  const dims=lots.map(v=>v?.userData.max||0)
  const h=Math.max(18,...dims),wide=width/Math.max(height,1)
  const isSmall=width<640
  if(mode==='all'){
   Object.assign(goal,{x:0,y:h*.36,z:3,a:.05,b:.52,h:Math.max(h*.71+14,81/wide)})
  }else if(mode==='one'&&valid(selected)){
   const H=Math.max(12,dims[selected])
   Object.assign(goal,{x:positions[selected],y:H*.43,z:2,a:.25,b:.31,h:Math.max(16.5,H*.62+4,17/wide)})
  }else{
   const mid=Math.max(23,...[2,0,1,3].map(i=>dims[i]))
   Object.assign(goal,{x:-3.6,y:Math.max(7.7,mid*.31),z:4.5,a:.26,b:.373,
    h:Math.max(isSmall?34.4:31.1,mid*.59+(isSmall?13:11),(isSmall?29.3:34)/wide)})
  }
  goal.a=lens.a+Math.atan2(Math.sin(goal.a-lens.a),Math.cos(goal.a-lens.a))
  moving=dirty=true
  if(snap||reduced)moveCamera(10)
 }
 function moveCamera(dt){
  const k=dt>1?1:1-Math.exp(-dt*9.5)
  let delta=0
  for(const f in goal){
   lens[f]=mix(lens[f],goal[f],k)
   delta+=Math.abs(goal[f]-lens[f])*(f==='a'||f==='b'?40:1)
  }
  moving=delta>.006
  if(!moving)Object.assign(lens,goal)
  const {x,y,z,a,b,h}=lens
  look.set(x,y,z)
  const d=h/Math.tan(cam.fov*Math.PI/360)
  const horizontal=d*Math.cos(b)
  cam.position.set(horizontal*Math.sin(a),d*Math.sin(b),horizontal*Math.cos(a)).add(look)
  const shift=height<450?height*.044:Math.min(42,height*.051)
  cam.far=Math.max(480,d+212)
  cam.setViewOffset(width,height,0,shift,width,height)
  cam.lookAt(look);cam.updateMatrixWorld()
  scene.fog.near=d+13;scene.fog.far=d+91
  tide.distance0.value=d
  mirrorDirty=true
 }
 function overview(){if(!disposed)view('all')}
 function reset(){if(!disposed)view('hero')}
 function focus(key){
  if(!disposed&&valid(key)){
   selected=key;updateMark();view('one')
  }
 }
 function updateMark(){
  marker.visible=valid(selected)
  hoverMark.visible=valid(hover)&&hover!==selected
  if(marker.visible)marker.position.x=positions[selected]
  if(hoverMark.visible)hoverMark.position.x=positions[hover]
  dirty=true
 }
 // Traverse occupied brick cells, including windows and overhangs. This
 // avoids testing every stud mesh on each pointer move.
 const limits=new T.Box3(V(0,0,0),V(128,limit,16)),probe=new T.Ray()
 function pick(e){
  const rect=canvas.getBoundingClientRect()
  const u=2*(e.clientX-rect.left)/rect.width-1,v=1-2*(e.clientY-rect.top)/rect.height
  if(tag.visible&&Math.hypot((u-screen.x)*width,(v-screen.y)*height)<42)return selected
  cast.setFromCamera({x:u,y:v},cam)
  const q=cast.ray
  probe.copy(q)
  probe.origin.x+=64;probe.origin.y*=2.5;probe.origin.z+=8
  probe.direction.y*=2.5
  if(limits.containsPoint(probe.origin))spot.copy(probe.origin)
  else if(!probe.intersectBox(limits,spot))return -1
  const D=probe.direction
  spot.addScaledVector(D,.00001)
  let x=Math.floor(spot.x),y=Math.floor(spot.y),z=Math.floor(spot.z)
  const ix=D.x>0?1:-1,iy=D.y>0?1:-1,iz=D.z>0?1:-1
  const tx=1/Math.max(1e-9,Math.abs(D.x)),ty=1/Math.max(1e-9,Math.abs(D.y)),tz=1/Math.max(1e-9,Math.abs(D.z))
  let a=Math.abs(x+(ix===1)-spot.x)*tx,b=Math.abs(y+(iy===1)-spot.y)*ty,c=Math.abs(z+(iz===1)-spot.z)*tz
  while(x>=0&&x<128&&y>=0&&y<limit&&z>=0&&z<16){
   if(occupancy[x+128*(y*16+z)])return order[x>>4]
   if(a<b&&a<c){x+=ix;a+=tx}
   else if(b<c){y+=iy;b+=ty}
   else{z+=iz;c+=tz}
  }
  return -1
 }
 function record(){
  const [a,b]=gestures.values()
  if(!a){grab=null;return}
  grab={...lens,u:b?(a.x+b.x)/2:a.x,v:b?(a.y+b.y)/2:a.y,
   span:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0}
 }
 function down(e){
  if(e.button!==0||disposed||gestures.size>=2)return
  canvas.setPointerCapture(e.pointerId)
  gestures.set(e.pointerId,{x:e.clientX,y:e.clientY})
  tap=gestures.size===1?{x:e.clientX,y:e.clientY,key:pick(e)}:null
  canvas.style.cursor='grabbing';hover=-1;updateMark()
  record()
 }
 function move(e){
  if(disposed)return
  if(!gestures.has(e.pointerId)){
   if(!gestures.size&&e.pointerType!=='touch'){
    const v=pick(e)
    if(v!==hover){
     hover=v;canvas.style.cursor=valid(v)?'pointer':'grab'
     updateMark()
    }
   }
   return
  }
  const item=gestures.get(e.pointerId)
  item.x=e.clientX;item.y=e.clientY
  if(tap&&Math.hypot(item.x-tap.x,item.y-tap.y)<=5)return
  tap=null
  const [a,b]=gestures.values()
  if(b){
   goal.h=clamp(grab.h*grab.span/Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),8,145)
   const du=grab.u-(a.x+b.x)/2,dv=(a.y+b.y)/2-grab.v
   const right=2*grab.h/height
   goal.x=clamp(grab.x+(du*Math.cos(grab.a)-dv*Math.sin(grab.a))*right,-63,63)
   goal.z=clamp(grab.z+(-du*Math.sin(grab.a)-dv*Math.cos(grab.a))*right,-6,19)
  }else if(e.shiftKey){
   goal.x=clamp(grab.x+(grab.u-item.x)*2*grab.h/height,-63,63)
  }else{
   goal.a=grab.a-(item.x-grab.u)*.007
   goal.b=clamp(grab.b+(item.y-grab.v)*.005,.10,1.39)
  }
  moving=dirty=true
  moveCamera(10)
 }
 function release(e){
  if(!gestures.has(e.pointerId))return
  gestures.delete(e.pointerId)
  const key=e.type==='pointerup'&&tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=6?tap.key:null
  tap=null;record();dirty=true
  if(!gestures.size)canvas.style.cursor='grab'
  if(valid(key)){
   if(select)select(key)
   else{selected=key;updateMark()}
  }
 }
 function wheel(e){
  e.preventDefault()
  goal.h=clamp(goal.h*Math.exp(clamp(e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?height:1)*.0012,-.55,.55)),8,145)
  moving=dirty=true
  if(reduced)moveCamera(10)
 }
 function leave(){
  if(hover!==-1){hover=-1;updateMark()}
 }
 const listeners={pointerdown:down,pointermove:move,pointerup:release,pointercancel:release,lostpointercapture:release,pointerleave:leave,wheel}


 // A constant-size place pin stays legible from the tabletop and from
 // nearby. Rig it above the selected skyline, clear of the editing dock.
 function placeTag(){
  const c=document.createElement('canvas')
  c.width=180;c.height=210
  const ctx=c.getContext('2d')
  ctx.translate(90,85)
  ctx.beginPath()
  ctx.arc(0,0,59,Math.PI*.21,Math.PI*.79,true)
  ctx.quadraticCurveTo(-21,72,-6,92)
  ctx.quadraticCurveTo(0,99,6,92)
  ctx.quadraticCurveTo(21,72,46.62,36.15)
  ctx.closePath()
  ctx.shadowColor='#26180366';ctx.shadowBlur=14;ctx.shadowOffsetY=11
  ctx.lineWidth=9;ctx.strokeStyle='#fffcef';ctx.stroke()
  ctx.shadowColor='transparent'
  ctx.fillStyle='#17685c';ctx.fill()
  ctx.beginPath()
  ctx.arc(0,0,29,0,tau)
  ctx.fillStyle='#fff9e8';ctx.fill()
  ctx.beginPath()
  ctx.arc(0,0,19,0,tau)
  ctx.fillStyle='#ffbf39';ctx.fill()
  const map=keep(new T.CanvasTexture(c))
  map.colorSpace=T.SRGBColorSpace
  const mat=keep(new T.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false,fog:false}))
  const sprite=new T.Sprite(mat)
  sprite.renderOrder=3001
  scene.add(sprite)
  return sprite
 }
 const tag=placeTag(),pin=V(),screen=V()
 function updateTag(){
  tag.visible=valid(selected)&&!!lots[selected]
  if(!tag.visible)return
  const face=Math.cos(lens.a)>0?1:-1
  const top=lots[selected].userData.max
  pin.set(positions[selected],top+1,face*1.45)
  screen.copy(pin).project(cam)
  const side=width<640||height<510?35:46
  const offset=2*side/height
  const pxMax=width<640||height<510?Math.min(height*.28,82):Math.min(136,height*.193)
  const pxMin=height<510?Math.min(113,height*.37):Math.min(184,height*.34)
  const headroom=width<780||screen.x<-.3||screen.x>.43?pxMax:side*.7
  screen.y=clamp(screen.y+offset*.5,-1+2*pxMin/height,1-2*headroom/height)
  if(screen.z>1||screen.z<0||screen.x< -1.05||screen.x>1.05){
   tag.visible=false;return
  }
  tag.position.copy(screen).unproject(cam)
  const d=-pin.applyMatrix4(cam.matrixWorldInverse).z
  const scale=offset*d*Math.tan(cam.fov*Math.PI/360)
  tag.scale.set(scale*.857,scale,1)
 }


 function land(model,ms){
  const sets=[],plans=new Map()
  const max=Math.max(1,model.userData.max*2.5)
  model.traverse(m=>{
   if(!m.isInstancedMesh)return
   const data=m.instanceMatrix.array,refs=m.userData.refs
   const timings=refs.map((p,i)=>{
    if(!plans.has(p)){
     const h=clamp(p.y/max,0,1)
     plans.set(p,{start:h*535+(p.x*11+p.z*7+i*3)%59,fall:5.3+4*h,scale:1,dy:0})
    }
    return plans.get(p)
   })
   m.frustumCulled=false
   sets.push({m,timings,data,base:data.slice()})
  })
  progress.push({model,sets,plans,ms})
 }
 function settle(ms){
  progress=progress.filter(job=>{
   const elapsed=ms-job.ms,done=elapsed>=920
   if(!done)for(const p of job.plans.values()){
    const t=clamp((elapsed-p.start)/310,0,1)
    const a=clamp(t/.79,0,1)
    p.scale=Math.min(1,t*4.5)
    p.dy=p.fall*(1-a*a)+.25*Math.sin(Math.PI*clamp((t-.79)/.21,0,1))
   }
   for(const {m,timings,data,base} of job.sets){
    if(done){data.set(base);m.frustumCulled=true}
    else for(let i=0;i<m.count;i++){
     const v=timings[i],j=i*16
     data[j]=base[j]*v.scale
     data[j+5]=base[j+5]*v.scale
     data[j+10]=base[j+10]*v.scale
     data[j+13]=base[j+13]+v.dy
    }
    m.instanceMatrix.needsUpdate=true
   }
   if(done)shadowDirty=mirrorDirty=true
   return !done
  })
 }
 function writeMap(input){
  occupancy.fill(0)
  input.forEach(({parts},key)=>{
   const start=positions[key]+56
   for(const p of parts){
    const h=B.types[p.id].plates
    B.cells(p,(x,z)=>{
     for(let y=p.y;y<p.y+h;y++)occupancy[start+x+128*(16*y+z)]=255
    })
   }
  })
  vox.needsUpdate=true
 }
 function set(input,index,key=0){
  if(disposed)return
  const initial=style===-1,season=Number.isInteger(index)&&themes[index]?index:0
  const data=Array.from({length:8},(_,i)=>input?.[i]?.parts?.length?input[i]:{
   name:'空地',parts:[{id:'91405',x:0,z:0,y:0,r:0,color:72}]
  })
  const revisions=data.map(d=>B.revision(d.parts))
  const changed=revisions.map((v,i)=>v!==source[i]?i:-1).filter(valid)
  const jobs=[]
  if(changed.length){
   const checked=new Map(changed.map(i=>[i,B.check(data[i].parts)]))
   writeMap(data)
   for(const i of changed){
    const old=lots[i],x=positions[i],meta=checked.get(i),parts=meta.history
    if(old){
     progress=progress.filter(j=>j.model!==old&&j.model!==drafts[i])
     A.dispose(old)
     if(drafts[i])A.dispose(drafts[i])
    }
    const lod=cpu&&A.streetModels?A.streetModels(parts,meta):null
    const model=lots[i]=lod?.shell||A.kit(parts,true)
    model.userData.max=meta.max*.4
    drafts[i]=lod?.simple||null
    for(const g of [model,drafts[i]])if(g){
     g.position.x=x
     g.userData.max=meta.max*.4
     g.traverse(m=>{if(m.isInstancedMesh)m.material=plastic})
     buildings.add(g)
    }
    source[i]=revisions[i]
    if(!initial&&!reduced&&parts.length>1)jobs.push(drafts[i]||model)
   }
   shadowDirty=mirrorDirty=true
  }
  if(style!==season){
   style=season;theme=themes[style];night=style===5
   remake()
   shadowDirty=mirrorDirty=true
  }
  const shift=selected!==key
  selected=valid(key)?key:0
  updateMark()
  if(initial)view('hero',true)
  else if((mode==='one'&&shift)||changed.length)view(mode)
  const clock=performance.now()
  for(const target of jobs)land(target,clock)
  if(progress.length)settle(clock)
  if(initial||reduced)paint()
  dirty=true
 }


 // The little scenes along the quay share a handful of meshes and
 // materials. Do not push continuous terrain widths into StreetArt's cache.
 const radial=keep(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2))
 function fadeTexture(){
  const n=96,data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
   const d=Math.hypot((i%n+.5)*2/n-1,(Math.floor(i/n)+.5)*2/n-1)
   data[i*4]=data[i*4+1]=data[i*4+2]=255
   data[i*4+3]=Math.round(255*Math.max(0,1-d*d)**2.8)
  }
  const map=keep(new T.DataTexture(data,n,n,T.RGBAFormat))
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
  return map
 }
 const fade=fadeTexture()
 const contact=keep(new T.MeshBasicMaterial({map:fade,transparent:true,depthWrite:false,opacity:.43}))
 const flash=keep(new T.MeshBasicMaterial({map:fade,transparent:true,depthWrite:false,opacity:.64,blending:T.AdditiveBlending}))
 const lampGlow=keep(new T.SpriteMaterial({map:fade,color:'#ffbd53',transparent:true,opacity:.52,depthWrite:false,blending:T.AdditiveBlending}))
 function batch(target){
  const groups=new Map()
  function piece(c,x,y,z,w=1,h=.4,d=1,g=unit,mat=edge,ry=0,rz=0,rx=0){
   if(g===unit&&cpu&&(w<1.5||d<.65||h<.43||z<0||Math.abs(x)>41))g=box
   if(!groups.has(mat))groups.set(mat,new Map())
   const byGeo=groups.get(mat)
   if(!byGeo.has(g))byGeo.set(g,[])
   byGeo.get(g).push([rock(c),x,y+h*.5,z,w,h,d,ry,rz,rx])
  }
  function shade(x,y,z,w,d,glow=false){
   piece(glow?'#ffb344':'#332035',x,y+.018,z,w,.01,d,radial,glow?flash:contact)
  }
  function stud(c,x,y,z,size=1){
   piece(c,x,y,z,.6*size,.209*size,.6*size,capGeo)
  }
  function shadowLamp(x,y,z,size){
   if(!night)return
   const glow=new T.Sprite(lampGlow)
   glow.position.set(x,y,z);glow.scale.setScalar(size)
   target.add(glow)
  }
  function flush(){
   for(const [mat,byGeo] of groups)for(const [g,row] of byGeo){
    const m=new T.InstancedMesh(g,mat,row.length)
    m.castShadow=m.receiveShadow=mat===edge
    for(let i=0;i<row.length;i++){
     const [c,x,y,z,w,h,d,ry,rz,rx]=row[i]
     temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz)
     temp.scale.set(w,h,d);temp.updateMatrix()
     m.setMatrixAt(i,temp.matrix);m.setColorAt(i,painter.set(c))
    }
    target.add(m)
   }
  }
  return {piece,shade,stud,shadowLamp,flush}
 }
 function bracket(group,c){
  const {piece,flush}=batch(group)
  piece(c,0,.79,8.18,15.65,.1,.52,box,luminous)
  for(const d of [-1,1]){
   piece(c,d*7.78,.81,7.32,.21,.12,1.94,box,luminous)
   piece(c,d*7.52,.78,8.19,.61,.23,.58,round,luminous)
  }
  piece('#663924',0,.79,8.92,2.05,.18,2.05,unit,edge,Math.PI/4)
  piece(c,0,.94,8.92,1.93,.23,1.93,unit,luminous,Math.PI/4)
  piece('#fff7d4',0,1.17,8.92,.97,.23,.97,round)
  flush()
 }
 bracket(marker,'#ffc232');bracket(hoverMark,'#abfecb')
 function promenade(q){
  const {piece:P,shade,stud}=q
  const {grass,paving,road,accent}=theme
  const edgeColor=night?'#373763':'#b4886a',curb=night?'#958ab4':'#f8e4ba'
  P(edgeColor,0,shore,0,156,-shore,48,box)
  P(grass,0,-.01,-16,155,.23,16,box)
  P(road,0,0,18,155,.245,6,box)
  P('#705248',0,-1.31,24.05,156,.52,.4,box)
  P('#f7ca91',0,-.98,24.2,156,.24,.4,box)
  for(let x=-78;x<78;x+=4){
   for(const z of [9.5,12.5]){
    const col=tint(paving,random()*.13+.9)
    P(col,x+2,.01,z,3.97,.771,2.976,box)
   }
   P(curb,x+2,.12,14.5,3.96,.66,.98)
   P(tint(road,.96+random()*.05),x+2,.24,18,4,.05,6,box)
   P(curb,x+2,.05,21.46,3.94,.54,.92)
   P(white,x+2,-.35,23.03,3.984,.97,2.085)
   P(tint('#c38858',.88+random()*.21),x+2,.621,23.03,3.974,.21,2.03)
   P('#ebe0c5',x+2,-.99,24.35,.83,1.3,.56)
   for(const dx of [.5,1.5,2.5,3.5]){
    stud(paving,x+dx,.768,13.45,.84)
    stud('#e2b67d',x+dx,.813,23.62,.87)
   }
  }
  for(let i=-72;i<=72;i+=6)if(Math.abs(i)>3)P('#fff4cb',i,.29,18,2.78,.06,.21,box)
  for(const x of [-48,0,48]){
   for(let dx=-2;dx<=2;dx++)P('#fffadc',x+dx*1.04,.29,18,.64,.067,4.7,box)
   for(const dx of [-3.78,3.78]){
    P('#354353',x+dx,.78,14,.41,.94,.41,round)
    P('#fef4c2',x+dx,1.72,14,.46,.23,.46,round)
   }
  }
  for(let i=-72;i<74;i+=8){
   if(Math.abs(i)%24<1)continue
   for(const x of [i-3.62,i+3.62]){
    P('#735037',x,.83,23.75,.62,1.48,.62)
    P('#ffefbd',x,2.31,23.75,.68,.35,.68)
   }
   P('#895338',i,1.92,23.74,7.32,.19,.22)
   P('#dfad71',i,1.33,23.74,7.26,.16,.18)
  }
  for(const x of [-48,-24,0,24,48])pier(q,x,x===0?5.9:4.8)
  for(const x of [-69,-48,-16,16,48,69])lamp(q,x,12.94)
  for(const x of [-60,-31,0,32,60])tree(q,x,11.9,x===0?6:8,true)
  for(const x of [-53,-24,9.2,41])bed(q,x,13,4.9)
  for(const x of [-40,-5.5,24,54])bench(q,x,12.8)
  for(const x of [-38,-9,15,35])lamp(q,x,22.26,true)
  for(const x of [-66,66]){
   for(const z of [-5,2,7])tree(q,x,z,6+random()*4)
   for(const z of [-16,-9,-3,4,10])tree(q,x+Math.sign(x)*6,z,8+random()*7)
  }
  for(const x of positions){
   P('#9b8a7d',x,-.17,0,16,.17,16,box)
  }
  // Separate plates below each lot leave the front seam readable.
  for(let x=-63;x<64;x+=2)P('#ffdb95',x,.10,7.98,1.985,.21,.08,box)
 }
 const white='#fff4d9',umber='#684034',rimColor='#254356',leaf='#447847'
 function pier({piece:P,shade,stud},x,len){
  const dark='#855231'
  const end=24+len
  shade(x,shore,24+len/2,8,len+6)
  for(let i=0;i<len;i++)P(i%2?'#c38851':'#daa264',x,.16,24.55+i,5.45,.46,.946)
  for(const dx of [-2.35,2.35])for(const z of [24.5,end-.7]){
   P(dark,x+dx,shore,z,.88,3.08,.88,round)
   P('#ffe3aa',x+dx,1.14,z,.9,.39,.9,round)
   stud(dark,x+dx,1.53,z,.83)
  }
  for(const dx of [-2.1,2.1])P(dark,x+dx,-.48,24+len/2,.81,.68,len,box)
  for(const dx of [-1,1])P('#69492e',x+dx,.62,end-1.15,.11,.02,1.67,box)
  P(white,x,.62,end-1.2,1.4,.16,.27)
 }
 function lamp(q,x,z,small=false){
  const {piece:P,shade,shadowLamp}=q
  const base=.78,h=small?3.65:5.4
  const metal=night?'#251f44':rimColor
  shade(x,base,z,3,2.2)
  P(metal,x,base,z,.94,.45,.94)
  P(metal,x,base+.4,z,.64,.9,.64,round)
  P(metal,x,base+1,z,.35,h-1,.35,round)
  P('#b8873d',x,base+h-.32,z,.6,.36,.6,round)
  P(metal,x,base+h,z,1.13,.23,1.13)
  P(night?'#ffe8a9':'#fff1c9',x,base+h+.2,z,.83,1.1,.83,unit,luminous)
  for(const dx of [-.44,.44])for(const dz of [-.45,.45])P(metal,x+dx,base+h+.2,z+dz,.09,1.1,.09,box)
  P(metal,x,base+h+1.3,z,1.37,.25,1.37)
  P(metal,x,base+h+1.55,z,.86,.23,.86)
  P('#f8c05b',x,base+h+1.75,z,.44,.32,.44,round)
  shadowLamp(x,base+h+.8,z+.54,5)
  if(night)shade(x,base,z,8,5,true)
  if(small)return
  const dir=(x>0?-1:1),u=x+dir*1.13
  P(metal,x+dir*.88,base+h-.83,z,2.22,.16,.17)
  if(style===1){
   P('#ad2937',u,base+h-2.42,z,.94,1.43,.94,round)
   P('#ff7f58',u,base+h-2.20,z,1,1.06,1,round)
   P('#ffe9ab',u,base+h-2.72,z,.25,.43,.25)
  }else{
   P(theme.accent,u,base+h-3.09,z,1.26,2.27,.142)
   P(white,u,base+h-2.26,z+.09,.63,.63,.1,unit,edge,0,.785)
   P('#ffce66',u,base+h-3.12,z+.08,1.265,.18,.09)
  }
 }
 function flower({piece:P,stud},x,y,z,c,r=.72){
  P(leaf,x,y,z,.2,.73,.2)
  for(let i=0;i<5;i++)P(c,x+Math.sin(i*tau/5)*r*.35,y+.61,z+Math.cos(i*tau/5)*r*.35,r*.59,.27,r*.59,capGeo)
  P('#ffe342',x,y+.79,z,.39*r,.2,.39*r,capGeo)
 }
 function bed(q,x,z,w){
  const {piece:P,shade}=q
  shade(x,.78,z,w+3,2.9)
  P('#a55b3b',x,.78,z,w,.73,1.57)
  P('#df8752',x,1.47,z,w+.17,.25,1.76)
  P('#36844a',x,1.71,z,w-.17,.21,1.4)
  for(let j=0;j<4;j++)flower(q,x+(j-1.5)*(w-1)/3,1.87,z+random()*.4-.19,choose(['#e64b42','#f88c8c','#faeee1','#ffe566']))
 }
 function bench({piece:P,shade},x,z){
  shade(x,.78,z,6,2.4)
  for(const i of [-1,1]){
   P(rimColor,x+i*1.8,.78,z,.32,.76,1.3)
   P(rimColor,x+i*1.8,.78,z-.84,.3,2.12,.33)
  }
  for(const a of [-1,0,1])P('#c67841',x,1.51,z+a*.49,4.79,.26,.43)
  for(const y of [2.03,2.59])P('#d58a41',x,y,z-.81,4.75,.43,.27)
 }


 function tree(q,x,z,h,street=false){
  const {piece:P,stud,shade}=q
  const y=street?.78:.2,scale=h/8,L=theme.leaves
  if(street){
   shade(x,y,z,5.4,3.5)
   P('#984e36',x,y,z,2.64,.57,2.23)
   P('#e4a668',x,y+.54,z,2.83,.27,2.46)
   P(L[0],x,y+.82,z,2.56,.15,2.05)
   for(const s of [-1,1])flower(q,x+s*.83,y+.93,z+.48,'#ffe4a0',.59)
  }
  P(umber,x,y,z,.91*scale,h*.68,.89*scale)
  if(style===2||style===4){
   for(let j=0;j<4;j++){
    const w=scale*(5.3-j*1.13),top=y+h*(.3+.18*j)
    P(L[Math.min(j,2)],x,top,z,w,h*.179,w*.9)
    P(style===4?'#fffaff':L[j],x,top+h*.129,z,w*.84,h*.096,w*.75)
   }
   if(style===4)P('#ffce45',x,y+h*1.043,z,scale,scale,scale,unit,luminous,0,.785)
  }else{
   for(const s of [-1,1])P(umber,x+s*.61*scale,y+h*.31,z,.61*scale,h*.275,.64*scale,unit,edge,0,-s*.66)
   for(const [dx,dz,Y,w,d,level] of [[0,0,3.7,4,3,0],[-1.17,.45,4.74,3,3,1],[1.07,.08,4.68,3,4,1],
    [-.72,-.2,5.86,4,4,2],[1.2,.21,5.76,2,3,2],[0,.1,6.91,3,2,3]]){
    const yy=y+Y*scale,u=x+dx*scale,v=z+dz*scale
    P(L[level],u,yy,v,w*scale,1.17*scale,d*scale)
    if(level>=2&&h<11)for(let a=.5;a<w;a++)for(let b=.5;b<d;b++){
     if(level===3||b>d*.72)stud(L[level],u+(a-w/2)*scale,yy+1.15*scale,v+(b-d/2)*scale,scale)
    }
   }
   if(style===1||night){
    for(let j=0;j<4;j++){
     const a=tau*j/4
     P(night?'#ffb777':'#ffedd4',x+Math.sin(a)*2.33*scale,y+h*.72,z+Math.cos(a)*2*scale,.45,.46,.48,round,night?luminous:edge)
    }
   }
  }
 }
 function little(q,x,z,y,shirt,hair,pose=0,yaw=0,h=1){
  const {piece:P,shade}=q
  const p=(c,dx,dy,dz,w,height,d,geo=unit)=>{
   const u=x+h*(dx*Math.cos(yaw)+dz*Math.sin(yaw)),v=z+h*(dz*Math.cos(yaw)-dx*Math.sin(yaw))
   P(c,u,y+dy*h,v,w*h,height*h,d*h,geo,edge,yaw)
  }
  const skin=pose===3?'#df925c':'#ffcf92',pants=pose===2?'#243e61':'#214c71'
  shade(x,y,z,2.55*h,1.6*h)
  for(const s of [-1,1]){
   p('#69412b',s*.29,0,.08,.48,.21,.65)
   p(pants,s*.29,.19,0,.51,.63,.58)
   p(shirt,s*.684,1.04,0,.34,.62,.52)
   p(skin,s*.691,.86,.11,.34,.37,.46)
  }
  p(shirt,0,.78,0,1.08,.99,.68)
  if(pose===1)p(white,0,1.27,.28,1.09,.19,.159)
  p(skin,0,1.75,0,1.18,1.04,.95)
  p(hair,0,1.82,-.49,1.28,.96,.27)
  p(hair,0,2.7,0,1.32,.28,1.12)
  p(hair,-.42,2.5,.44,.39,.31,.25)
  for(const s of [-1,1])p('#21142b',s*.26,2.15,.479,.136,.203,.05)
  if(pose===2){
   p(shirt,0,2.75,.26,1.49,.23,1.84)
   p(shirt,0,2.95,0,1.19,.21,.86)
  }else if(pose===3)p(hair,0,2.89,-.19,.83,.52,.87,round)
  else p(hair,0,2.93,0,.53,.18,.53,round)
 }
 function propKit(parts){
  if(!cpu||!A.streetModels)return A.kit(parts,true)
  const last=Array(256).fill(null)
  let max=0
  for(const p of parts){
   const top=p.y+B.types[p.id].plates
   max=Math.max(max,top)
   B.cells(p,(x,z)=>{last[x+16*z]={part:p,top}})
  }
  const {simple,shell}=A.streetModels(parts,{max,last})
  if(shell)A.dispose(shell)
  return simple
 }
 function parkLife(q){
  const {piece:P,shade}=q
  const clothes=['#f95b46','#61a89b','#f3a32c','#3194c0','#db4e7a','#0b5773']
  const styles=['#413027','#f8b855','#6e4025','#4d251b','#362f33']
  for(const x of [-53.9,-33.4,-27.4,-19.4,-4.6,5.1,14.6,27.4,43.5,50.1,62]){
   little(q,x,9.6+.9*random(),.78,choose(clothes),choose(styles),Math.floor(4*random()),(random()-.5)*2.1,.93+random()*.18)
  }
  little(q,1.2,25.6,.63,'#f04e33','#493629',2,-1.19,1.06)
  little(q,-.6,26.45,.63,'#438ec4','#ed9b32',3,.73,.9)
  little(q,-23.3,26.75,.63,white,umber,2,.38)
  if(root.PhotoEngine){
   const passer=A.actor({...root.PhotoEngine.defaults,...avatar})
   passer.scale.setScalar(.6);passer.traverse(o=>o.castShadow=false)
   props.add(passer)
   const g=new T.Group(),b=batch(g)
   b.shade(0,0,0,4.3,2.56);b.flush();props.add(g)
   let prev=0
   motion.push(t=>{
    const a=t*.26
    passer.position.set(-10+3.5*Math.sin(a),.791,10.1+.6*Math.cos(a))
    passer.rotation.y=Math.atan2(Math.cos(a),-.16*Math.sin(a))
    passer.userData.pose(!reduced,false,Math.min(.085,t-prev))
    g.position.copy(passer.position)
    prev=t
   })
  }
  if(root.DriveCore){
   for(const [start,paint,variant,dir] of [[-53,3,0,1],[-17,5,2,1],[11,0,0,-1],[48,1,2,-1]]){
    const vehicle=root.DriveCore.figure({paint,style:variant,tail:variant}).parts
    const car=new T.Group(),model=propKit(vehicle),s=.354
    model.scale.setScalar(s);model.position.set(0,0,.5*s)
    model.traverse(m=>m.castShadow=false)
    car.add(model)
    const q=batch(car)
    q.shade(0,0,-.13,4.42,7.3)
    if(night){
     for(const x of [-.78,.78])q.piece('#fff7be',x,.85,-2.51,.54,.19,.21,unit,luminous)
     q.shade(0,.01,-3.53,3.7,5.32,true)
    }
    q.flush()
    car.rotation.y=-dir*Math.PI/2
    props.add(car)
    motion.push(t=>{
     const x=((start+73+dir*t*1.31)%146+146)%146-73
     car.position.set(x,.314,dir>0?19.53:16.48)
    })
   }
  }
  if(root.SailCore&&style!==4)for(const [x,z,h,paint,mark,angle] of [[-13.95,29.4,2,0,0,-.39],[9.5,28.66,0,1,2,.22],[39,32,1,3,4,.3],[-51,32,0,2,6,.43]]){
   const {vessel}=root.SailCore.build({hull:h,paint,bits:root.SailCore.stencils[mark].bits})
   const boat=new T.Group(),model=propKit(vessel),s=h===2?.41:.34
   model.scale.setScalar(s);model.position.set(0,-3*.4*s-.12,2*s)
   model.traverse(m=>m.castShadow=false)
   boat.add(model);props.add(boat)
   motion.push(t=>{
    boat.position.set(x+.24*Math.cos(t*.64+x),shore+Math.sin(t*1.56+x)*.09,z)
    boat.rotation.set(.018*Math.sin(t*.69+x),angle+.036*Math.sin(t*.9),.021*Math.cos(t*1.33+z))
   })
   shade(x,shore,z,8,3.6)
  }
  for(let i=0;i<12;i++){
   const x=-73+random()*146,z=31+random()*8
   if(style===4){
    P('#daf8ff',x,shore,z,3+random()*4,.46,2)
    P('#f4ffff',x,shore+.43,z,1.61,.87,1.67)
   }else{
    P('#e85936',x,shore,z,1.14,.62,1.14,round)
    P(white,x,shore+.61,z,.84,.27,.84,round)
    P('#e85e43',x,shore+.86,z,.47,.74,.47,round)
   }
  }
 }


 function landscape(q){
  const {piece:P}=q
  for(let j=0;j<23;j++){
   const x=-77+j*7+random()*3,z=-12.2-random()*5
   tree(q,x,z,7+random()*6)
  }
  for(let j=0;j<17;j++){
   const x=-86+11*j,z=-19.1
   P(theme.grass,x,-.27,z,13,2+random()*1.7,6)
   if(j%3!==0)tree(q,x,z,11+random()*6.8)
  }
  for(let i=0;i<21;i++){
   const x=-150+i*14.8+random()*8,z=-41-random()*24
   const h=4+random()*9
   const w=16+random()*14
   P(theme.ridge,x,shore,z,w,h*.4,16)
   P(theme.ridge,x-1,shore+h*.4,z,w*.83,h*.3,15)
   P(tint(theme.ridge,1.05),x+.21,shore+h*.7,z,w*.68,h*.23,13)
   P(tint(theme.ridge,1.17),x,shore+h*.93,z,w*.54,h*.22,11)
   P(tint(theme.ridge,1.26),x-1,shore+h*1.15,z,w*.31,h*.12,9)
   if(style===4)P(white,x,shore+h*1.26,z,11,h*.12,11)
  }
  for(const x of [-73,-47,39,73]){
   const z=-41+random()*9
   P(theme.ridge,x,shore,z,18,3,12)
   P(theme.grass,x,shore+2.95,z,16,1,10)
   for(const dx of [-6,0,6])tree(q,x+dx,z,8+random()*9)
  }
  if(!night)for(let i=0;i<16;i++){
   const x=-132+random()*264,y=8+random()*14,z=-62-random()*24,w=10+random()*12
   P('#fff7e7',x,y,z,w,2,7,unit,luminous)
   P('#fff8ee',x-w*.13,y+1.8,z,w*.61,3.28,6,unit,luminous)
   P('#fffaf2',x,y+4.12,z,w*.28,2.36,5,unit,luminous)
  }
  balloon(-41,19.1,-20,.58,theme.accent)
  balloon(24,20.1,-24,.6,night?'#f488c9':'#e69128')
  for(let i=0;i<6;i++){
   const x=random()*103-50,z=-19-random()*18
   const g=new T.Group(),b=batch(g)
   const cream=night?'#bcadfc':'#fffaf2'
   for(let k=0;k<3;k++){
    const dx=k*3,dz=k*k*.54,dy=k===1?1.8:0
    for(const s of [-1,1])b.piece(cream,dx+s*.61,dy,dz,1.53,.21,.46,unit,luminous,0,s*.35)
   }
   props.add(g);b.flush()
   motion.push(t=>{
    g.position.set(x+Math.cos(t*.12+i)*7,17+8*Math.sin(i*12)+Math.sin(t*1.35+i)*.58,z)
    g.rotation.y=Math.sin(t*.12+i)*.53
   })
  }
  if(style)weather()
 }
 function balloon(x,y,z,s,color){
  const g=new T.Group(),b=batch(g)
  const {piece:P}=b
  const colors=[color,white,color,white]
  for(let i=0;i<8;i++){
   const w=[3,5,7,9,9,9,7,5][i]
   const h=1.16,Y=i*h
   for(let j=0;j<w;j++){
    const u=j-(w-1)/2,d=w-2*Math.max(0,Math.abs(u)-Math.floor(w*.28))
    P(colors[Math.floor(j*8/w)%4],u,Y,0,1,h,d)
   }
  }
  P(color,0,9.24,0,3,.61,3)
  for(const dx of [-1,1])for(const dz of [-1,1])P(umber,dx,-2.23,dz,.18,2.23,.18)
  P(umber,0,-3.84,0,2.65,1.66,2.65)
  P('#e59e5b',0,-2.67,0,2.83,.42,2.83)
  P('#ffce62',0,-1.91,0,1.03,1.69,1.03,unit,luminous)
  props.add(g);b.flush();g.scale.setScalar(s)
  motion.push(t=>{
   g.position.set(x+1.42*Math.sin(t*.14),y+.81*Math.sin(t*.57+x),z)
   g.rotation.set(0,t*.044+x,.058*Math.cos(t*.52+z))
  })
 }
 function weather(){
  const n=night?200:118
  const spray=new T.InstancedMesh(box,luminous,n)
  spray.frustumCulled=false
  const specs=[]
  for(let i=0;i<n;i++){
   const c=night||style===2?choose(['#fffd95','#8afcff','#ffc78a']):style===4?'#ffffff':choose(theme.leaves.slice(2))
   spray.setColorAt(i,painter.set(c))
   specs.push([-72+random()*144,-17+random()*40,random()*29,random()*.77+.42,.09+random()*.11])
  }
  props.add(spray)
  motion.push(t=>{
   for(let i=0;i<n;i++){
    const [x,z,y,f,size]=specs[i]
    const fireflies=style===2||night,Y=fireflies?y*.7+Math.sin(t*f+x):30-(y+t*f)%30
    temp.position.set(x+Math.sin(t*f+z),Y,z)
    temp.rotation.set(y+.9*t,f*t,x+t*.69)
    temp.scale.setScalar(size*(fireflies?.83+.49*Math.sin(t*2+x):1))
    temp.updateMatrix()
    spray.setMatrixAt(i,temp.matrix)
   }
   spray.instanceMatrix.needsUpdate=true
  })
 }
 function remake(){
  A.dispose(props);props.clear();motion=[]
  setRoot.add(props)
  seed=4864+style*81293
  const q=batch(props)
  promenade(q);parkLife(q);landscape(q)
  q.flush()
  const sunset=style===3
  scene.background=C(theme.haze)
  skyColors.blue.value.set(theme.sky)
  tide.blue.value.set(theme.sky)
  skyColors.haze.value.set(theme.haze)
  scene.fog.color.set(theme.haze)
  tide.haze.value.set(theme.haze)
  tide.aqua.value.set(theme.aqua)
  tide.deep.value.set(theme.deep)
  tide.spark.value.set(night?'#b8eaff':'#fcfff6')
  light.color.set(night?'#b0cdff':sunset?'#ffbf84':'#ffedd4')
  light.intensity=night?1.07:sunset?2.34:2.13
  ambient.color.set(night?'#afb3fc':'#fff6f1')
  ambient.groundColor.set(night?'#cb8ed2':'#d1e0fc')
  ambient.intensity=night?1.02:1.72
  rim.color.set(night?'#ff9a6b':'#ffd5a3')
  rim.intensity=night?1:.33
  fill.color.set(night?'#b78af5':'#b6e2ff')
  fill.intensity=night?1.46:.94
  for(const f of motion)f(now)
 }


 const skyColors={haze:{value:C()},blue:{value:C()}}
 const sky=new T.Mesh(keep(new T.PlaneGeometry(2,2)),keep(new T.ShaderMaterial({
  uniforms:skyColors,
  depthWrite:false,
  vertexShader:'varying float h;void main(){h=uv.y;gl_Position=vec4(position.xy,.999999,1.);}',
  fragmentShader:'uniform vec3 blue,haze;varying float h;void main(){gl_FragColor=vec4(mix(haze,blue,smoothstep(.68,1.1,h)*.8),1.);\n#include <colorspace_fragment>\n}'
 })))
 sky.renderOrder=-100;sky.frustumCulled=false
 scene.add(sky)


 const observer=new ResizeObserver(resize)
 observer.observe(el)
 for(const [name,fn] of Object.entries(listeners))canvas.addEventListener(name,fn,{passive:name!=='wheel'})
 resize()
 raf=requestAnimationFrame(step)
 function dispose(){
  if(disposed)return
  disposed=true
  cancelAnimationFrame(raf);observer.disconnect()
  for(const [name,fn] of Object.entries(listeners))canvas.removeEventListener(name,fn)
  gestures.clear();progress=[];motion=[]
  for(const group of [setRoot,buildings,marker,hoverMark,tag]){A.dispose(group);group.clear()}
  for(const v of owned)v.dispose()
  light.shadow.dispose()
  renderer.dispose()
  renderer.forceContextLoss()
  canvas.remove()
 }
 return {set,focus,overview,reset,image,dispose}
}
root.streetCityScene=streetCityScene
})(window)

