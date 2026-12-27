// The dioramas use the exact pieces from PocketAtlas.postcard. Draw everything
// in a camera-relative grid to keep studs stable even at ±1,000,000,000.
;(function(root){
'use strict'
const T=THREE,W=StreetWorld,C=PocketAtlas,V=(...p)=>new T.Vector3(...p)
const VX='varying vec3 q; void main(){vec4 p=modelMatrix*vec4(position,1.);q=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}'
const FS=`
varying vec3 q;
uniform float t;
uniform vec2 cell;
uniform vec2 gap;
uniform vec2 track;
uniform vec2 corner;
uniform vec2 outer;
float hash(vec2 a){return fract(43.7585453*sin(mod(dot(a,vec2(127.1,311.7)),6.2831853)));}
float noise(vec2 p){
 vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
}
void main(){
 vec2 uv=q.xz;
 vec2 wave=(uv+track)*vec2(.66,1.84);
 vec2 d=mod(uv+gap*.5,gap)-gap*.5;
 float amp=noise(wave+vec2(t*.62,.23*t))+.54*noise(wave*1.6-t*.5);
 float slow=noise((uv+track)*.18-vec2(.07*t,.1*t));
 float depth=noise((uv+track)*.061);
 vec2 tile=uv-d;
 float ok=step(corner.x,tile.x)*step(corner.y,tile.y)*step(tile.x,outer.x)*step(tile.y,outer.y);
 vec2 v=abs(d)-vec2(7.25);
 float pool=length(max(vec2(0.),v))+.23*amp+.9*slow;
 float trough=smoothstep(.1,7.,pool);
 float foam=step(.22,sin(pool*3.8-.8*t+slow*2.5))*smoothstep(.72,1.,amp)*(1.-smoothstep(1.25,5.,pool));
 float glint=smoothstep(1.18,1.47,amp+.09*slow);
 vec3 c=mix(vec3(.105,.608,.785),vec3(.085,.746,.822),depth);
 c=mix(c,vec3(.50,.926,.855),max(0.,1.-trough)*.92*ok);
 c+=vec3(.035,.052,.043)*(amp+slow-.73)+.46*foam*ok+glint*.56;
 c=mix(c,vec3(.14,.6,.69),(1.-smoothstep(.54,1.3,pool))*ok*.72);
 float f=length(d*vec2(.95,1.));
 float ring=1.-smoothstep(.09,.27,abs(f-11.5-.13*sin(t*1.8)));
 float glow=1.-smoothstep(.12,1.1,abs(f-11.5-.13*sin(t*1.8)));
 if(distance(tile,cell)<1.)c=mix(c,vec3(1.,.97,.60),ring+.39*glow);
 gl_FragColor=vec4(c,1.);
}
`
const LIMIT=1e9,gap=[32,33],degrees=.31,cs=Math.cos(degrees),sn=Math.sin(degrees),elh=.643
function rendererForMap(){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFSoftShadowMap
 return renderer
}
function scene(el,initial,{saved,label,choose}){
 const r=rendererForMap(),canvas=r.domElement,s=new T.Scene(),cam=new T.OrthographicCamera(-60,60,60,-60,.1,520)
 const gl=r.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 const cpuOnly=debug&&/SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 const moving=!cpuOnly&&!matchMedia('(prefers-reduced-motion:reduce)').matches
 let cx=initial.x,cz=initial.z,x=cx,z=cz,bx=null,bz=null,selection=initial,scale=1,width=1,height=1,pp=1,box,tx=cx,tz=cz
 let Wd,Ht,landings=[],frame,closed=false,redraw=true,last=0,side,top,base
 const limit=v=>Math.max(-LIMIT,Math.min(LIMIT,v))
 const nearby=V(),cache=new Map(),obj=new T.Object3D(),color=new T.Color()
 const sea=new T.Mesh(new T.PlaneGeometry(650,650),new T.ShaderMaterial({vertexShader:VX,fragmentShader:FS,uniforms:{
  t:{value:0},cell:{value:new T.Vector2()},gap:{value:new T.Vector2(...gap)},track:{value:new T.Vector2()},corner:{value:new T.Vector2()},outer:{value:new T.Vector2()}
 }}))
 const u=sea.material.uniforms
 sea.rotation.x=-Math.PI/2
 const key=new T.DirectionalLight(0xfff4db,2.1),back=new T.DirectionalLight(0xd8f6ff,1.1)
 key.position.set(-45,68,35);back.position.set(10,28,-60)
 key.castShadow=true;key.shadow.mapSize.setScalar(innerWidth>680&&!cpuOnly?2048:1024)
 Object.assign(key.shadow.camera,{near:.5,far:255,left:-67,right:67,top:72,bottom:-72})
 key.shadow.normalBias=.04;key.shadow.bias=-.00018
 const floor=new T.Mesh(new T.PlaneGeometry(400,400),new T.ShadowMaterial({opacity:.25,color:0x0a5472}))
 floor.rotation.x=-Math.PI/2;floor.position.y=.03;floor.receiveShadow=true
 const hemi=new T.HemisphereLight(0xfff8ec,0xc7e4ff,1.75)
 s.add(sea,floor,key,hemi,back,key.target)
 const slab=new T.BoxGeometry(),tube=new T.CylinderGeometry(.305,.305,.18,9)
 const lacquer=new T.MeshStandardMaterial({roughness:.43,metalness:.012})
 const blocks=new T.InstancedMesh(slab,lacquer,17000),studs=new T.InstancedMesh(tube,lacquer,29500)
 for(const mesh of [blocks,studs]){
  mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);s.add(mesh)
 }
 function instance(mesh,px,py,pz,w,h,d,col){
  if(mesh.count>=mesh.instanceMatrix.count)return
  obj.position.set(px,py,pz);obj.scale.set(w,h,d);obj.updateMatrix()
  mesh.setMatrixAt(mesh.count,obj.matrix)
  mesh.setColorAt(mesh.count++,color.set(col))
 }
 const cloud=new T.Group()
 for(const [dx,dy,dz,w,h,d] of [[0,0,0,3,.52,1.5],[-1,.42,0,1.5,.46,1.3],[1.5,.1,.6,1,.5,1],[0,.85,0,1,1,1],[-1,-.44,0,1.7,.39,1]]){
  const m=new T.Mesh(slab,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.73,depthWrite:false}))
  m.position.set(dx,dy,dz);m.scale.set(w,h,d);cloud.add(m)
 }
 // A tiny mail zeppelin, hovering in the shipping lane.
 const ship=new T.Group(),parts=[]
 const add=(x,y,z,w,h,d,c)=>{
  const a=new T.Mesh(slab,new T.MeshStandardMaterial({color:c,roughness:.4}))
  a.position.set(x,y,z);a.scale.set(w,h,d);parts.push(a);ship.add(a);return a
 }
 for(let i=-4;i<=4;i++){
  const dh=[3.5,3.5,3,2.6,1.6][Math.abs(i)]
  add(i,0,0,1,dh,dh,Math.abs(i)%3===1?0xfc5640:0xffdc4b)
  if(Math.abs(i)<3)add(i,dh/2,0,.8,.28,.8,0xfebc27)
 }
 add(-4.5,1,0,1.3,2.25,.5,0xef3932);add(-4.5,-.6,0,1.4,.4,4,0xef3932)
 add(.3,-2,0,3.2,1,1.5,0x117792);add(.3,-2.48,0,3.35,.3,1.7,0xfdf2da)
 for(const x1 of [-.6,.36,1.3])add(x1,-2,.76,.6,.53,.08,0x99eff7)
 ship.scale.setScalar(.76);s.add(ship)
 const clouds=Array.from({length:5},()=>cloud.clone());clouds.forEach(v=>s.add(v))
 function populate(){
  bx=Math.round(x);bz=Math.round(z);blocks.count=studs.count=0
  const xs=Math.min(5,Math.ceil((Wd*cs+Ht*sn/elh)/64+.85))
  const zs=Math.min(5,Math.ceil((Wd*sn+Ht*cs/elh)/66+.85))
  const cells=[]
  for(let i=-xs;i<=xs;i++)for(let j=-zs;j<=zs;j++){
   if(!W.legal(bx+i,bz+j))continue
   const px=i*gap[0],pz=j*gap[1]
   if(Math.abs(px*cs-pz*sn)>Wd/2+36||Math.abs(px*sn+pz*cs)*elh>Ht/2+35)continue
   cells.push({i,j,px,pz,n:i*i+j*j})
  }
  landings.forEach(f=>f.el.remove());landings=[]
  for(const {i,j,px,pz,n} of cells.sort((a,b)=>a.n-b.n)){
   const at=W.region(bx+i,bz+j)
   let list=cache.get(at.id)
   if(!list){
    list=C.postcard(at,saved(at.id)).parts
    cache.set(at.id,list)
    if(cache.size>144)cache.delete(cache.keys().next().value)
   }
   const bottom=.63
   for(const [size,y,h,c] of [[15.9,.08,.42,'#0b947f'],[16,.35,.52,'#d59c60']])instance(blocks,px,y,pz,size,h,size,c)
   for(const p of list){
    const [w,d]=B.footprint(p),type=B.types[p.id],H=type.plates*.4,ey=bottom+p.y*.4,ex=px+p.x-8,ez=pz+p.z-8,col=LIB.e.colors[p.color].hex
    instance(blocks,ex+w/2,ey+H/2,ez+d/2,w-.026,H-.021,d-.026,col)
   }
   if(n<=5){
    const top=new Array(256)
    for(const p of list){
     const [w,d]=B.footprint(p)
     for(let a=p.x;a<p.x+w;a++)for(let b=p.z;b<p.z+d;b++)top[a+16*b]=p
    }
    for(let l=0;l<256;l++){
     const p=top[l],type=B.types[p.id]
     if(type.family==='Tile')continue
     instance(studs,px+(l%16)-7.5,bottom+(p.y+type.plates)*.4+.08,pz+Math.floor(l/16)-7.5,1,1,1,LIB.e.colors[p.color].hex)
    }
   }
   const item=document.createElement('button')
   item.className='amName';item.type='button';item.dataset.target=at.id
   item.onclick=()=>choose(at);el.appendChild(item)
   landings.push({at,px,pz,el:item})
  }
  labels()
  for(const mesh of [blocks,studs]){
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
  u.track.value.set((bx%64)*gap[0],(bz%64)*gap[1])
  u.outer.value.set((LIMIT-bx)*gap[0]+.5,(LIMIT-bz)*gap[1]+.5)
  u.corner.value.set((-LIMIT-bx)*gap[0]-.5,(-LIMIT-bz)*gap[1]-.5)
  r.shadowMap.needsUpdate=true
 }
 function labels(){
  for(const item of landings)label(item.el,item.at,item.at.id===selection.id)
 }
 function place(){
  Wd=width/pp;Ht=height/pp
  if(bx!==Math.round(x)||bz!==Math.round(z))populate()
  const xx=(x-bx)*gap[0],zz=(z-bz)*gap[1]
  const shift=side/2/pp,up=(top-base)/2/pp/elh
  nearby.set(xx+shift*cs-up*sn,2,zz-shift*sn-up*cs)
  cam.position.set(sn*160,160*elh/Math.sqrt(1-elh*elh),cs*160).add(nearby)
  cam.lookAt(nearby)
  Object.assign(cam,{left:-Wd/2,right:Wd/2,top:Ht/2,bottom:-Ht/2})
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  u.cell.value.set((selection.x-bx)*gap[0],(selection.z-bz)*gap[1])
  for(const item of landings){
   const dx=item.px-xx,dz=item.pz-zz
   const left=Math.round((width-side)/2+(dx*cs-dz*sn)*pp)
   const y=Math.round((height+top-base)/2+((dx*sn+dz*cs)*elh+8.47)*pp)
   item.el.hidden=left<-32||left>width+32||y<12||y>height+25
   item.el.style.transform='translate('+left+'px,'+y+'px) translate(-50%,-16%)'
   item.el.classList.toggle('far',pp<6.2&&item.at.id!==selection.id)
  }
 }
 function resize(){
  if(closed)return
  const previousWidth=width,previousHeight=height,previousSide=side,previousBase=base
  box=el.getBoundingClientRect();width=box.width;height=box.height
  if(width*height<100)return
  const cover=document.querySelector('.amPanel')?.getBoundingClientRect()
  const vertical=cover&&cover.width>width*.65
  side=vertical?0:cover?Math.min(width*.45,width-cover.left):0
  top=68;base=vertical?Math.min(height*.38,cover.height+8):25
  if(previousWidth===width&&previousHeight===height&&previousSide===side&&previousBase===base)return
  r.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt((cpuOnly?1160000:2310000)/(width*height))))
  r.setSize(width,height,false);fit()
 }
 function fit(){
  pp=Math.max(4.25,Math.min(19,scale*Math.min(Math.max(6.4,(width-side)/92),Math.max(6.1,(height-top-base)/62))))
  if(!Number.isFinite(bx)||!Wd||Wd<width/pp||Ht<height/pp)bx=NaN
  redraw=true
 }
 function render(now){
  if(closed)return
  frame=requestAnimationFrame(render)
  if(document.hidden)return
  const travel=Math.hypot(tx-x,tz-z)
  if(travel>0){
   const q=moving&&travel<4&&travel>.006?Math.min(1,Math.max(.12,(now-last)/105)):1
   x=q===1?tx:x+q*(tx-x);z=q===1?tz:z+q*(tz-z);redraw=true
  }
  if(!redraw&&(!moving||now-last<42))return
  if(redraw)place()
  redraw=false;last=now
  const t=now*.001
  u.t.value=t%1000
  const u1=t*.078
  ship.position.set((x-bx)*gap[0]+Math.sin(u1)*26,4+Math.cos(t)*.7,(z-bz)*gap[1]-15.7+1.2*Math.cos(u1))
  ship.rotation.y=Math.cos(u1)>0?.08:3.03;ship.rotation.z=.07*Math.sin(t*.9)
  for(const [i,c] of clouds.entries()){
   c.position.set((x-bx)*gap[0]+((i*83+t*1.3)%120)-60,7+i*.76,(z-bz)*gap[1]+[-46,-29,28,47,12][i]);c.scale.setScalar([2.6,1.9,1.2,1.8,.95][i])
  }
  r.render(s,cam)
 }
 const points=new Map()
 let drag,pinch
 const dist=()=>{const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 function zoom(v){scale=Math.max(.66,Math.min(2.45,v));fit()}
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  drag={sx:e.clientX,sy:e.clientY,x,z,moved:false}
  tx=x;tz=z
  if(points.size===2){drag.moved=true;pinch={d:dist(),scale}}
 }
 canvas.onpointermove=e=>{
  if(!points.has(e.pointerId)||!drag)return
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(points.size>=2){zoom(pinch.scale*dist()/Math.max(2,pinch.d));return}
  const dx=(drag.sx-e.clientX)/pp,dz=(drag.sy-e.clientY)/pp/elh
  if(Math.hypot(dx,dz)*pp>6)drag.moved=true
  if(!drag.moved)return
  tx=x=limit(drag.x+(cs*dx+sn*dz)/gap[0]);tz=z=limit(drag.z+(cs*dz-sn*dx)/gap[1])
  redraw=true
 }
 canvas.onpointerup=e=>{
  if(drag&&!drag.moved&&points.size===1){
   const a=e.clientX-box.left,b=e.clientY-box.top
   const dx=(a-(width-side)/2)/pp,dz=(b-(height+top-base)/2)/pp/elh
   const i=limit(Math.round(x+(cs*dx+sn*dz)/gap[0])),j=limit(Math.round(z+(cs*dz-sn*dx)/gap[1]))
   choose(W.region(i,j))
  }
 }
 canvas.onlostpointercapture=e=>{
  points.delete(e.pointerId)
  if(points.size===1){const point=points.values().next().value;drag={sx:point.x,sy:point.y,x,z,moved:true}}
  else if(!points.size)drag=null
 }
 canvas.onwheel=e=>{e.preventDefault();zoom(scale*Math.exp(-.0016*e.deltaY))}
 el.append(canvas)
 const watch=new ResizeObserver(resize)
 function dispose(){
  if(closed)return
  closed=true;cancelAnimationFrame(frame);watch.disconnect();cache.clear()
  canvas.onwheel=canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onlostpointercapture=null
  el.replaceChildren();key.shadow.dispose()
  for(const m of [slab,tube,lacquer,blocks,studs,sea.geometry,sea.material,floor.geometry,floor.material,...parts.map(f=>f.material),...cloud.children.map(f=>f.material)])m.dispose()
  // Detaching the canvas alone still consumes a context on mobile. This
  // renderer belongs only to the map; the street continues behind it.
  r.dispose();r.forceContextLoss()
 }
 try{watch.observe(el);resize();render(performance.now())}catch(e){dispose();throw e}
 return {
  focus(at){selection=at;tx=at.x;tz=at.z;redraw=true;labels()},
  zoom:factor=>zoom(scale*factor),labels,dispose
 }
}
root.streetAtlasScene=scene
})(window)
