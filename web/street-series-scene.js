;(function(root){
'use strict'
// On-demand miniature studio. Orthographic geometry preserves the course
// dimensions across the frame. The post pass uses linear depth in stud units.
const T=THREE,A=StreetArt,V=(...p)=>new T.Vector3(...p)
const vertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
const fragment=`
 varying vec2 vUv;
 uniform sampler2D colorMap;
 uniform sampler2D zMap;
 uniform vec2 viewSize;
 uniform float pixels;
 uniform vec3 paper;
 float Z(vec2 uv){return texture2D(zMap,uv).r*230.;}
 void main(){
  vec4 raw=texture2D(colorMap,vUv);
  float z=Z(vUv);
  float o=0.;
  vec2 inv=1./viewSize;
  vec2 axis=vec2(1.,0.);
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  axis=vec2(cos(seed*6.283),sin(seed*6.283));
  mat2 rot=mat2(-.737,.675,-.675,-.737);
  for(int j=0;j<12;j++){
   float r=.052+.068*float(j);
   vec2 d=axis*r*inv;
   float a=z-Z(vUv+d), b=z-Z(vUv-d);
   float r2=r*.7;
   float w=max(0.,a-.036)/(r2+abs(a))*(1.-smoothstep(r*.8,r*3.3,a));
   float k=max(0.,b-.036)/(r2+abs(b))*(1.-smoothstep(r*.8,r*3.3,b));
   if(a*b<0.){float slope=abs(a+b)/(abs(a)+abs(b)+.001);w*=slope;k*=slope;}
   o+=w+k;
   axis=rot*axis;
  }
  float alpha=raw.a;
  float scale=1.-.042*o;
  vec2 pos=(vUv-.5)*vec2(viewSize.x/viewSize.y,1.);
  vec3 bg=mix(paper,vec3(1.),.28+.2*(1.-vUv.y));
  vec3 rgb=raw.rgb+bg*(1.-alpha);
  rgb*=scale*(1.-.025*min(1.,dot(pos,pos)));
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
 }`
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const lerp=(a,b,t)=>a+(b-a)*t
let cached,generation=0
function create(){
 const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 r.setClearColor(0,0);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
 const gl=r.getContext(),gpu=gl.getExtension('WEBGL_debug_renderer_info')
 const slow=gpu&&/SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL))
 const ao=r.capabilities.isWebGL2
 const tex=ao?new T.WebGLRenderTarget(2,2,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,samples:slow?0:4,depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType)}):null
 const uniforms={colorMap:{value:tex?.texture},zMap:{value:tex?.depthTexture},viewSize:{value:new T.Vector2(56,32)},paper:{value:new T.Color()},pixels:{value:1}}
 const post=new T.Scene(),top=new T.OrthographicCamera(-1,1,1,-1,0,1),plane=new T.PlaneGeometry(2,2)
 if(ao)post.add(new T.Mesh(plane,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false})))
 return {r,slow,ao,tex,uniforms,post,top}
}
root.streetSeriesScene=function(host,series,select,saved){
 const {r,slow,ao,tex,uniforms,post,top}=cached||(cached=create())
 const el=r.domElement,stamp=++generation
 host.append(el)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-25,25,15,-15,.1,230.1)
 const soft=matchMedia('(prefers-reduced-motion: reduce)')
 const key=new T.DirectionalLight(0xfff0d6,2.32)
 key.position.set(-31,61,36);key.castShadow=true
 key.shadow.mapSize.setScalar(slow?1536:3072)
 Object.assign(key.shadow.camera,{near:.1,far:148,left:-44,right:44,bottom:-35,top:48})
 key.shadow.normalBias=.022;key.shadow.bias=-.00012
 const hemi=new T.HemisphereLight(0xfffbf0,0xe1edff,1.66)
 const rim=new T.DirectionalLight(0xe6f5ff,1.39)
 rim.position.set(31,29,-36)
 scene.add(key,hemi,rim)
 const shadow=new T.Mesh(new T.PlaneGeometry(360,360),new T.ShadowMaterial({opacity:.23,color:0x1a3348}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=-.04;shadow.receiveShadow=true
 scene.add(shadow)
 const satin=new T.MeshPhongMaterial({shininess:33,specular:0x382e24})
 const parts=new T.Group(),sets=[],meshes=[]
 scene.add(parts)
 const center=(series.works.length-1)/2,fullWidth=series.works.length*16
 let tallest=0,modelIndex=-1
 uniforms.paper.value.set(series.back)
 if(!ao)scene.background=new T.Color(series.back).lerp(new T.Color(0xffffff),.35)
 for(const [i,w] of series.works.entries()){
  const kit=new T.Group()
  kit.position.x=(i-center)*16
  let high=0
  const levels=w.ranges.map((ps,j)=>{
   const g=A.kit(ps,true)
   for(const m of g.children){
    m.material=satin;m.userData.group=i;meshes.push(m)
   }
   g.userData.segment=j
   high=Math.max(high,g.userData.max)
   kit.add(g)
   return g
  })
  parts.add(kit)
  sets.push({kit,levels,high})
  tallest=Math.max(tallest,high)
 }
 const ray=new T.Raycaster(),pointers=new Map()
 let current={spin:.32,tilt:.34,zoom:1,split:0,x:0,width:fullWidth,height:tallest},frame=0,disposed=false,gesture,mode='front',moved=false,merged=null
 const view=()=>({mode,index:modelIndex,current:{...current}})
 if(saved?.current){modelIndex=saved.index;mode=saved.mode;current={...saved.current}}
 function project(x,y,z,width=host.clientWidth,height=host.clientHeight){
  const v=V(x,y,z).project(cam)
  return [(1+v.x)*width/2,(1-v.y)*height/2]
 }
 function draw(w=host.clientWidth,h=host.clientHeight,exporting=false){
  if(!w||!h||disposed)return
  const {spin,tilt,zoom,split,x,width,height}=current
  const aspect=w/h
  const s=Math.abs(Math.sin(spin)),c=Math.abs(Math.cos(spin))
  const depth=width*s+16*c
  const across=width*c+16*s
  const size=Math.max((across+1.8)/aspect,height*Math.cos(tilt)+depth*Math.sin(tilt)+1.3)
  const half=size*(exporting?.52:.538)/zoom
  const aim=height*.49
  const eye=94*Math.cos(tilt)
  cam.position.set(x+eye*Math.sin(spin),aim+94*Math.sin(tilt),eye*Math.cos(spin))
  cam.left=-half*aspect;cam.right=half*aspect;cam.top=half;cam.bottom=-half
  cam.lookAt(x,aim,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  for(const [i,{kit,levels}] of sets.entries()){
   kit.visible=modelIndex<0||modelIndex===i
   levels.forEach((g,j)=>{g.position.y=j*split})
  }
  if(ao){
   uniforms.viewSize.value.set(half*aspect*2,half*2)
   const buffer=r.getDrawingBufferSize(new T.Vector2())
   tex.setSize(buffer.x,buffer.y)
   r.setRenderTarget(tex);r.render(scene,cam);r.setRenderTarget(null);r.render(post,top)
  }else r.render(scene,cam)
 }
 function refresh(){
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h||disposed)return
  const k=Math.min(2.22,Math.sqrt((slow?1250000:3550000)/(w*h)),Math.max(slow?1.33:1.55,devicePixelRatio))
  r.setSize(Math.round(w*k),Math.round(h*k),false);draw()
 }
 function resize(){requestAnimationFrame(refresh)}
 const obs=new ResizeObserver(resize);obs.observe(host)
 function transition(next){
  cancelAnimationFrame(frame)
  const start={...current},t=performance.now(),diff=Math.atan2(Math.sin(next.spin-start.spin),Math.cos(next.spin-start.spin))
  function step(now){
   if(disposed)return
   const u=soft.matches?1:clamp((now-t)/(slow?190:570),0,1),ease=u*u*(3-2*u)
   for(const k of Object.keys(next))current[k]=lerp(start[k],k==='spin'?start[k]+diff:next[k],ease)
   draw()
   if(u<1)frame=requestAnimationFrame(step)
  }
  step(t+16)
 }
 function set(index=-1,target='front'){
  modelIndex=index;mode=target
  const single=sets[index],split=mode==='split'?5.7:0
  const height=Math.max(...(single?[single]:sets).map(s=>s.high+(s.levels.length-1)*split))
  const spin={front:.32,rear:Math.PI+.32,split:.35,ruler:0,roof:0}[target]||0
  const tilt={front:.34,rear:.39,split:.245,ruler:.09,roof:1.567}[target]||.35
  if(single)current.x=(index-center)*16
  transition({spin,tilt,zoom:1,split,x:single?(index-center)*16:0,width:single?16:fullWidth,height})
 }
 function hit(e){
  const rect=el.getBoundingClientRect()
  ray.setFromCamera({x:(e.clientX-rect.x)*2/rect.width-1,y:1-(e.clientY-rect.y)*2/rect.height},cam)
  const hits=ray.intersectObjects(meshes.filter(m=>modelIndex<0||m.userData.group===modelIndex),false)
  const hit=hits[0]
  if(hit)return {i:hit.object.userData.group,part:hit.object.userData.refs?.[hit.instanceId]}
 }
 const distance=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 el.onpointerdown=e=>{
  if(e.button>0)return
  cancelAnimationFrame(frame)
  pointers.set(e.pointerId,e);el.setPointerCapture(e.pointerId)
  moved=pointers.size>1
  gesture={x:e.clientX,y:e.clientY,spin:current.spin,tilt:current.tilt,zoom:current.zoom,sep:moved?distance():1}
 }
 el.onpointermove=e=>{
  if(!gesture||!pointers.has(e.pointerId))return
  pointers.set(e.pointerId,e)
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
  if(!moved&&Math.hypot(dx,dy)<4)return
  moved=true
  if(pointers.size>1)current.zoom=clamp(gesture.zoom*distance()/gesture.sep,.62,2.6)
  else{
   current.spin=gesture.spin-dx*.009
   current.tilt=clamp(gesture.tilt+dy*.006,.045,1.567)
  }
  draw()
 }
 el.onpointerup=e=>{
  if(!gesture)return
  pointers.delete(e.pointerId)
  gesture=null
  if(!moved){
   const h=hit(e)
   if(h)select(h.i,h.part)
  }
 }
 el.onlostpointercapture=e=>{pointers.delete(e.pointerId);if(!pointers.size)gesture=null}
 el.onwheel=e=>{e.preventDefault();cancelAnimationFrame(frame);current.zoom=clamp(current.zoom*Math.exp(-e.deltaY*.0014),.62,2.6);draw()}
 function mark(brick){
  for(const m of meshes){
   const refs=m.userData.refs
   if(!refs||!m.instanceColor)continue
   if(!m.userData.tones)m.userData.tones=m.instanceColor.array.slice()
   const a=m.instanceColor.array,base=m.userData.tones
   for(let i=0;i<m.count;i++){
    const p=refs[i]
    const match=p&&brick&&p.id===brick.id&&p.color===brick.color
    const on=brick&&p===brick
    for(let j=0;j<3;j++){
     const idx=i*3+j
     a[idx]=!brick?base[idx]:on?[.99,.38,.025][j]:match?base[idx]*.86+[.32,.17,.015][j]:base[idx]*.16+.36
    }
   }
   m.instanceColor.needsUpdate=true
  }
  draw()
 }
 function exportImage(w,h){
  const target=document.createElement('canvas')
  target.width=w;target.height=h
  try{
   r.setSize(w,h,false);draw(w,h,true)
   target.getContext('2d').drawImage(el,0,0)
   return target
  }finally{refresh()}
 }
 function dispose(){
  if(disposed)return
  disposed=true;cancelAnimationFrame(frame);obs.disconnect()
  el.onpointerup=el.onpointermove=el.onpointerdown=el.onlostpointercapture=el.onwheel=null
  el.remove();A.dispose(parts)
  key.shadow.dispose();satin.dispose();shadow.geometry.dispose();shadow.material.dispose()
  r.renderLists.dispose()
  // A next/previous click mounts its replacement in the same turn. Keep
  // the GPU for that transition only, then release the post pass as well.
  queueMicrotask(()=>{
   if(stamp!==generation||cached?.r!==r)return
   cached=null
   tex?.dispose()
   for(const mesh of post.children){mesh.geometry.dispose();mesh.material.dispose()}
   r.dispose();r.forceContextLoss()
  })
 }
 refresh()
 return {set,view,mark,exportImage,dispose,project}
}
})(window)
