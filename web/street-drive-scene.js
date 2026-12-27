// 原创袖珍赛道. Only a car and its pit are purchasable. Every visible vehicle
// uses the exact assembled model, including the painted plates and the tires.
;(function(root){
'use strict'
const T=root.THREE,A=root.StreetArt,C=root.DriveCore
const {sin,cos,PI,atan2,hypot}=Math,tau=PI*2
const V=(...v)=>new T.Vector3(...v),clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
function engine(host){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
 const canvas=renderer.domElement,gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 const soft=debug&&/SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 const scene=new T.Scene(),objects=new Set(),own=o=>{objects.add(o);return o}
 host.prepend(canvas)
 let w=0,h=0,dead=false
 function resize(){
  const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight)
  if(width!==w||height!==h){
   w=width;h=height
   renderer.setPixelRatio(Math.min(2,devicePixelRatio||1,Math.sqrt((soft?990000:2140000)/(w*h))))
   renderer.setSize(w,h,false)
  }
  return w/h
 }
 return {scene,canvas,soft,own,renderer,resize,dispose(){
  if(dead)return
  dead=true
  A.dispose(scene);scene.clear()
  for(const o of objects)o.dispose()
  objects.clear();canvas.remove();renderer.dispose();renderer.forceContextLoss()
 }}
}
function vehicle(kit,mat){
 const car=new T.Group(),figure=C.figure(kit)
 const body=A.kit(figure.parts,true)
 body.position.z=.5
 for(const m of body.children){
  m.castShadow=false
  if(mat){m.material=mat;m.instanceColor=null;m.receiveShadow=false}
 }
 car.add(body)
 return car
}
function shade(own,w,d,alpha=.5){
 const material=own(new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 st;void main(){vec2 a=abs(st);float q=max(a.x,a.y);gl_FragColor=vec4(.035,.055,.108,'+alpha.toFixed(3)+'*(1.-smoothstep(.45,1.,q)));}'
 }))
 const p=own(new T.PlaneGeometry(w,d))
 p.rotateX(-PI/2)
 return new T.Mesh(p,material)
}
function garage(host){
 const app=engine(host),{renderer,scene,canvas,own}=app,cam=new T.OrthographicCamera(-1,1,1,-1,.1,160)
 const key=new T.DirectionalLight(0xffeddc,2.23),rim=new T.DirectionalLight(0xe3fcff,1.14)
 key.position.set(-18,26,-21);rim.position.set(9,16,12)
 scene.add(key,rim,new T.HemisphereLight(0xffffff,0xc6cfef,1.74))
 const patch=shade(own,12.4,16.7,.59)
 scene.add(patch)
 let model,kit,full=false,az=2.35,pitch=.381,drag,dead=false
 function draw(){
  if(!model||dead)return
  const ratio=app.resize(),half=full?Math.max(9.7,12.4/ratio):Math.max(6.9,9.12/ratio)
  cam.left=-half*ratio;cam.right=-cam.left;cam.top=half;cam.bottom=-half
  cam.position.set(38*sin(az)*cos(pitch),38*sin(pitch),38*cos(az)*cos(pitch))
  cam.lookAt(0,full?3.4:2.58,0)
  cam.updateProjectionMatrix()
  renderer.render(scene,cam)
 }
 function load(set,base=full){
  if(model)A.dispose(model)
  kit=set;full=!!base
  model=full?A.kit(kit.parts):vehicle(kit)
  scene.add(model);patch.visible=!full
  draw()
 }
 canvas.onpointerdown=e=>{
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  az-=(e.clientX-drag.x)*.012;pitch=clamp(pitch+(e.clientY-drag.y)*.012,.046,1.37)
  drag.x=e.clientX;drag.y=e.clientY;draw()
 }
 canvas.onlostpointercapture=()=>drag=null
 canvas.setAttribute('aria-label','拖动旋转车身，查看前后细节')
 const observer=new ResizeObserver(draw);observer.observe(host)
 return {load,mode(base){az=base?.44:2.35;pitch=base?.59:.381;load(kit,base)},
  rear(){az=az>1.6?-.69:2.35;pitch=.33;draw()},
  dispose(){dead=true;observer.disconnect();app.dispose()}}
}
const skyThemes=[
 {fog:0xd0efff,sky:0x288bee,glow:0xfff0c9,water:0x069fc7,asphalt:0x424e63,edge:0x5a6577,line:0xfffbdb,rail:0xdb3441,side:0x19aaba,lawn:0x87c940},
 {fog:0xffe0b8,sky:0xf99d83,glow:0xffd579,water:0x51a1ac,asphalt:0x544a5c,edge:0x695965,line:0xffdfac,rail:0xe83b25,side:0x14876d,lawn:0xdf9747},
 {fog:0x594494,sky:0x16235c,glow:0xffaf99,water:0x303776,asphalt:0x302f56,edge:0x433766,line:0x89faff,rail:0xce3a96,side:0x3acee3,lawn:0x55447b}
]
function sky(app,palette,night){
 const {scene,own}=app
 const color=n=>new T.Color(n).convertLinearToSRGB()
 const material=own(new T.ShaderMaterial({
  uniforms:{zen:{value:color(palette.sky)},fog:{value:color(palette.fog)},sun:{value:color(palette.glow)},night:{value:Number(night)}},
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(ray,1.);}',
  fragmentShader:`uniform vec3 zen;uniform vec3 fog;uniform vec3 sun;uniform float night;varying vec3 ray;
   void main(){
    vec3 d=normalize(ray);
    vec3 c=mix(fog,zen,smoothstep(-.035,.6,d.y));
    float g=max(0.,dot(d,normalize(vec3(.274,.242,-.96))));
    c+=sun*(pow(g,29.)*.22+pow(g,231.)*.26);
    c=mix(c,sun,smoothstep(.9954,.9959,g));
    vec2 p=vec2(atan(d.x,d.z)*41.,d.y*135.);
    float s=fract(sin(dot(floor(p),vec2(72.78,37.1)))*3183.541);
    c+=night*.76*step(.97,s)*(1.-smoothstep(.02,.2,length(fract(p)-.5)))*smoothstep(.03,.33,d.y);
    gl_FragColor=vec4(c,1.);
   }`
 }))
 const dome=new T.Mesh(own(new T.SphereGeometry(555,36,24)),material)
 scene.add(dome);scene.background=new T.Color(palette.fog)
 scene.fog=new T.Fog(palette.fog,night?62:91,night?286:331)
 return dome
}
function buildScene(app,map){
 const {scene,own,renderer,soft}=app,night=map.id===2,coast=map.id===0,c=skyThemes[map.id]
 const dome=sky(app,c,night),w=map.width,L=map.length
 const sun=new T.DirectionalLight(night?0xe0d7ff:coast?0xfff6d9:0xffddb7,night?1.36:2.28)
 const fill=new T.DirectionalLight(night?0xf889ef:0xb3e4ff,night?.85:.57)
 sun.position.set(12,322,204);sun.target.position.set(161,-2,0);fill.position.set(6,13,-19)
 scene.add(sun,sun.target,fill,new T.HemisphereLight(night?0xd0e6ff:0xffffff,night?0x8a8fcf:0xb9cbff,night?1.36:1.68))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 sun.castShadow=true;sun.shadow.mapSize.setScalar(soft?1024:2048)
 Object.assign(sun.shadow.camera,{near:20,far:870,left:-347,right:347,top:333,bottom:-333})
 sun.shadow.bias=-.00032;sun.shadow.normalBias=.15
 const cube=own(new T.BoxGeometry()),stud=own(new T.CylinderGeometry(.306,.319,.22,8))
 const flat=own(new T.MeshLambertMaterial()),lit=own(new T.MeshBasicMaterial()),round=A.beveled(1,1,1)
 const color=new T.Color(),m=new T.Matrix4(),particle=new T.Object3D()
 const layers=[],spin=[]
 const origin=new T.Matrix4(),rot=new T.Euler()
 function place(s,d,h=0,yaw=0){
  const u=map.at(s,d)
  return origin.makeRotationFromEuler(rot.set(0,yaw-u.heading,0)).setPosition(u.x,u.y+h,u.z)
 }
 function batch(geometry=cube,material=flat,parent=scene,space=origin,shadow=material!==lit){
  const rows=[]
  layers.push({geometry,material,rows,parent,shadow})
  return (tint,x,y,z,width=1,height=1,depth=1,ry=0,rz=0,rx=0)=>{
   particle.position.set(x,y,z);particle.scale.set(width,height,depth)
   particle.rotation.set(rx,ry,rz,'YXZ');particle.updateMatrix()
   rows.push([tint,space?m.multiplyMatrices(space,particle.matrix).clone():particle.matrix.clone()])
  }
 }
 function bake(){
  for(const {geometry,material,rows,parent,shadow} of layers){
   if(!rows.length)continue
   const mesh=new T.InstancedMesh(geometry,material,rows.length)
   rows.forEach(([t,v],i)=>{mesh.setColorAt(i,color.set(t));mesh.setMatrixAt(i,v)})
   mesh.castShadow=shadow;mesh.receiveShadow=shadow
   parent.add(mesh)
  }
  layers.length=0
 }
 const block=batch(),edge=batch(round,A.plastic),nub=batch(stud,flat),shine=batch(cube,lit)
 const terrain=batch(cube,flat,scene,null,false)
 let seed=0x4844af+map.id
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const pick=values=>values[Math.floor(rnd()*values.length)]
 const white=0xfffcf0,red=0xe42c38,navy=0x152944,gold=0xffc41d,coral=0xff5c45,cyan=0x34f3f5,teal=0x027c82,pink=0xff559e,wood=0x773f28
 const light=night?cyan:white,deep=night?0x30265e:0x143453
 // Procedural road surface. Vertices at a shared cross section are sampled
 // once per strip. Kerb colours and banking continue through the finish seam.
 const verts=[],colors=[]
 function add(a,b,d,e,tint){
  color.set(tint)
  for(const v of [a,b,d,d,b,e]){verts.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b)}
 }
 function strip(a,b,u,v,h,tint,k=h){
  const l=map.at(a,u),r=map.at(a,v),ll=map.at(b,u),rr=map.at(b,v)
  l.y+=h;ll.y+=h;r.y+=k;rr.y+=k
  add(l,r,ll,rr,tint)
 }
 const N=Math.round(L/5.7)*2
 for(let i=0;i<N;i++){
  const a=i*L/N,b=(i+1)*L/N
  strip(a,b,-w,w,0,c.asphalt)
  if(i%4===0)strip(a,b,-.13,.13,.039,c.line)
  for(const sign of [-1,1]){
   const side=sign*w,bridge=(i/N>.32&&i/N<.454)||(i/N>.756&&i/N<.814)
   strip(a,b,side-sign*1.45,side,.016,c.edge)
   strip(a,b,side-sign*1.59,side-sign*1.34,.033,c.line)
   strip(a,b,side-sign*.97,side+sign*.4,.059,i%2===0?c.rail:light)
   strip(a,b,side+sign*.4,side+sign*1.9,-.05,deep)
   strip(a,b,side+sign*1.86,side+sign*1.86,-.055,deep,-2.72)
   if(!bridge){
    const width=side+sign*(coast?14:night?18:15)
    strip(a,b,side+sign*1.88,width,-.31,c.lawn)
    strip(a,b,width,width,-.31,coast?0xf6c978:night?0x262451:0xa04331,-21)
   }
   if(bridge&&i%6===0){
    place(a,side-sign)
    block(night?0x2a2c66:0x87869b,0,-13,0,3.5,25,3.5)
   }
   if(i%2!==0)continue
   place((i+1)*L/N,side+sign*1.26)
   const l=2.09*L/N*(1-map.at(a).k*(side+sign*1.26))
   const mark=bridge||i%14<4
   block(deep,0,.37,0,1,.97,l)
   ;(night?shine:edge)(mark?c.side:light,0,1.1,0,1.15,.5,l)
   nub(mark?c.side:light,0,1.45,0,1.14,.92,1.14)
   if(bridge)shine(light,0,.48,0,1.1,.13,l)
  }
 }
 // The white and black squares span the physical timing line.
 for(let i=0;i<18;i++)for(let j=0;j<3;j++){
  const width=(w-1.62)*2/18
  strip(j*width,(j+1)*width,(i-9)*width,(i-8)*width,.083,(i+j)%2?white:0x122136)
 }
 for(const pad of map.pads){
  for(let i=0;i<4;i++){
   const f=pad.s-5+i*2.53
   strip(f,f+2.42,pad.d-3.4,pad.d+3.4,.089,night?0x0584a6:0xf47419)
   for(const side of [-1,1])for(let j=0;j<8;j++){
    const s=f+.16+j*.144,d=pad.d+side*(3.26-j*.41)
    strip(s,s+.92,d,d-side*.48,.118,night?cyan:0xffed46)
   }
  }
 }
 const g=own(new T.BufferGeometry())
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 const road=new T.Mesh(g,own(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
 road.receiveShadow=true;scene.add(road)
 // Roadside gantries, checkpoint lights and illuminated chevrons.
 function arch(s,start){
  place(s,0,.01)
  const y=start?12.3:11.62
  for(const side of [-1,1]){
   const x=side*(w+1)
   block(deep,x,y/2,0,2.1,y,2.5)
   shine(start?gold:light,x-side*.97,y*.46,1, .21,y*.73,.68)
   for(let i=0;i<4;i++)edge(i%2===0?white:c.rail,x,1.08+i*1.13,0,2.28,1.14,2.7)
   edge(c.rail,x,y+.21,0,3.6,2.73,3.55)
   for(const a of [-1,1])nub(c.rail,x+a*.88,y+1.71,0,2,1.64,2)
   if(start)for(let i=0;i<4;i++)for(let j=0;j<2;j++)
    shine((i+j)%2?white:navy,side*(w-1.18-i*1.08),y-.52+j*1.08,1.26,1.09,1.095,.24)
  }
  block(start?deep:c.side,0,y,0,2*w,2.3,2.27)
  shine(start?gold:light,0,y-1.24,0,2*w,.19,2)
  if(start){
   const sign=document.createElement('canvas'),ctx=sign.getContext('2d')
   sign.width=768;sign.height=144
   ctx.fillStyle='#132945';ctx.fillRect(0,0,768,144)
   ctx.fillStyle='#fffcec';ctx.font='italic 900 106px Arial, sans-serif';ctx.textAlign='center';ctx.fillText('BRICK   GP',380,111)
   const tex=own(new T.CanvasTexture(sign));tex.colorSpace=T.SRGBColorSpace
   const banner=new T.Mesh(own(new T.PlaneGeometry(11.65,2.17)),own(new T.MeshBasicMaterial({map:tex})))
   banner.position.set(0,y,1.19);banner.applyMatrix4(origin);scene.add(banner)
  }else{
   for(let i=-2;i<=2;i++)shine(white,i*1.95,y,1.18,1.15,1.44,.3,0,-.39)
  }
 }
 arch(4.5,true)
 for(const s of map.splits.slice(0,3))arch(s,false)
 for(let s=39;s<L-45;s+=27){
  const bend=map.at(s+12).k
  const side=bend>0?-1:1
  if(Math.abs(bend)<(coast?.008:.012))continue
  place(s,side*(w+1.53),0,-side*.97)
  block(deep,0,2.42,0,.41,4.9,.55)
  edge(deep,0,4.83,0,6.92,3.8,.56)
  for(const f of [-1,0,1])for(const j of [-1,1])
   shine(night?0xff81e9:gold,f*2.02,4.83+.62*j,.37,.73,1.9,.17,0,-side*j*.75)
 }
 function rotor(x,y,z){
  const group=new T.Group()
  group.position.set(x,y,z);group.applyMatrix4(origin)
  const pivot=new T.Group()
  scene.add(group);group.add(pivot)
  return {pivot,bar:batch(cube,flat,pivot,null,false),glow:batch(cube,lit,pivot,null,false)}
 }
 function wheel(){
  const red=0xff3f64,blue=0x2579dc
  for(const s of [-1,1]){
   block(blue,s*6.71,11,0,1.63,28,2.5,0,s*.512)
   block(white,s*6.71,10,-1.6,.91,28,1.2,0,s*.512)
  }
  block(blue,0,1,0,23,2.9,7)
  const {pivot,bar,glow}=rotor(0,23.2,2.8),cars=[]
  for(let i=0;i<32;i++){
   const a=i/32*tau,x=cos(a)*18,z=sin(a)*18
   for(const sign of [-1,1])bar(i%2===0?white:red,x,z,1.5*sign,.82,3.64,.89,0,a)
   if(i%2!==0)continue
   bar(white,x*.5,z*.5,0,18.5,.48,.71,0,a)
   glow(gold,x,z,2.28,.76,.76,.92)
   const seat=new T.Group(),ink=[red,gold,teal,blue][i/2%4]
   seat.position.set(x,z,0);pivot.add(seat);cars.push(seat)
   const box=batch(cube,flat,seat,null,false)
   box(ink,0,-1.83,0,3.88,1.89,3.09)
   box(0xbef4ff,0,-.45,0,3.3,1.22,2.8)
   box(ink,0,.34,0,3.91,.67,3.07)
  }
  bar(red,0,0,0,5.5,5.5,4);glow(gold,0,0,2.4,3,3,1)
  spin.push(t=>{pivot.rotation.z=.074*t;for(const g of cars)g.rotation.z=-.074*t})
 }
 function mill(){
  for(let i=0;i<5;i++){
   block(i%2?0xffe9ac:white,0,1.77+3.54*i,0,11.8-i,3.61,11.8-i)
   if(i%2)block(navy,0,1.77+3.54*i,5.91-i*.5,1.7,2.42,.43)
  }
  for(let i=0;i<4;i++)block(red,0,18.65+i*1.91,0,10-i*2,2.1,10-i*2)
  const {pivot,bar}=rotor(0,16.05,7.36)
  for(let j=0;j<4;j++){
   const a=j*PI/2
   bar(wood,cos(a)*6,sin(a)*6,0,12,.62,.71,0,a)
   bar(white,cos(a)*9,sin(a)*9,.56,7.45,3,.76,0,a)
   bar(coral,cos(a)*12,sin(a)*12,.73,1.03,3.1,.92,0,a)
  }
  bar(gold,0,0,.3,3.31,3.31,2.4)
  spin.push(t=>pivot.rotation.z=.55*t)
 }
 function house(roof){
  block(white,0,3.75,0,14,8.2,12)
  for(const x of [-4.39,0,4.39]){
   block(teal,x,3.97,6.15,3,4.17,.61)
   shine(0x8ceaff,x,4.65,6.48,2.41,2.5,.19)
   block(white,x,4.65,6.66,.21,2.65,.21)
  }
  for(let j=0;j<4;j++)block(roof,0,8.81+1.62*j,0,16-j*3.5,1.63,13.7)
  block(0x964935,4.4,13,-2.1,2,5.32,2);block(white,4.4,15.9,-2.1,2.8,1,2.8)
 }
 function tower(){
  const h=22+rnd()*55,W=9+rnd()*8,D=11+rnd()*6
  const shade=pick([0x332565,0x281f50,0x234077,0x422464]),light=pick([pink,cyan,0xffd280,0x83a0ff])
  block(shade,0,h*.5-9.6,0,W,h+19.52,D)
  block(deep,0,h+1.95,0,W-3,4,D-3)
  shine(light,0,h+.17,0,W+1,.65,D+1)
  if(rnd()>.46)shine(pink,-2,h+6,0,.34,9,.34)
  for(let j=0;j<h/3.65-1;j++){
   const y=2.16+j*3.65
   if(rnd()>.63)continue
   for(let sign of [-1,1]){
    shine(light,sign*W*.5,y,0,.08,.68,D*.78)
    shine(light,0,y,D*.5*sign,W*.79,.68,.08)
   }
  }
 }
 function palm(k){
  for(let j=0;j<5;j++)block(j%2?0xb95627:0xc67f41,j*.28,(j*1.86+.61)*k,0,k*1.45,2*k,k*1.52)
  for(let j=0;j<7;j++){
   const a=tau*j/7
   for(let p=1;p<=3;p++){
    const d=(2.03*p-.43)*k
    block([teal,0x3bae37,0x8dce3a][p-1],1.12+cos(a)*d,(9.85-.54*(p-1)**2)*k,d*sin(a),k*2.49,k*1.34,k*(p===3?1.41:2.12),-a)
   }
  }
  for(let s of [-1,1])edge(wood,1.12+s*.92*k,8.3*k,1,1.21*k,1.39*k,1.21*k)
 }
 function parasol(color){
  block(white,0,2.58,0,.37,5.82,.37)
  for(let i=-2;i<=2;i++)block(i%2===0?color:white,i*1.61,5.48-.45*Math.abs(i),0,1.62,.66,7.85-Math.abs(i)*1.35)
  block(color,0,5.98,0,1.28,.74,1.28)
  for(const d of [-1,1]){
   block(white,2.68*d,.49,0,1.84,.57,4.1)
   block(color,2.68*d,1.32,-1.91,1.84,1.91,.66,0,0,-.28)
  }
 }
 function tree(k){
  block(wood,0,1.74*k,0,1.52*k,4.8*k,1.54*k)
  const colors=night?[0xae326c,0xfe65b9,0xf398cc]:rnd()>.5?[0xb43c26,0xe96721,0xffab25]:[0x125545,0x17834e,0x7cb739]
  for(let j=0;j<3;j++){
   const size=(7.2-j*1.8)*k
   block(colors[j],0,(4.75+j*2.27)*k,0,size,2.51*k,size)
  }
  nub(colors[2],0,10.82*k,0,3.71*k,4*k,3.71*k)
 }
 function festival(s,side){
  place(s,side*(w+5),0,-side*.43)
  block(white,0,4,0,.37,8.7,.4)
  edge(c.side,0,8.6,0,.81,.71,.81)
  for(let j=0;j<3;j++)shine(j===1?white:c.rail,side*(1.9-.44*j),7.57-j*.72,0,3.8-.88*j,.73,.27)
 }
 // Large props get an island base so they never float over a valley.
 function anchor(s,side,fn){
  place(s,side*(w+21),-.26,-side*.66)
  block(night?0x372f6d:0xc87d32,0,-11,0,32,21,32)
  block(night?0x654b91:0x8fc744,0,-.55,0,32.8,1.28,32.8)
  fn()
 }
 if(coast){
  anchor(71,-1,wheel);anchor(L*.49,1,wheel)
  for(let s=L*.61;s<L*.73;s+=20)anchor(s,1,()=>house(pick([0x397bd6,coral,teal])))
 }else if(night){
  for(const [s,side] of [[81,-1],[L*.459,1],[L*.843,-1]])anchor(s,side,tower)
 }else{
  for(const [s,side] of [[68,-1],[L*.219,1],[L*.54,-1],[L*.88,1]])anchor(s,side,mill)
  anchor(L*.625,-1,()=>house(coral));anchor(L*.928,1,()=>house(red))
 }
 for(let s=14;s<L-12;s+=11.4){
  const q=s/L
  if((q>.313&&q<.461)||(q>.746&&q<.822))continue
  for(const d of [-1,1]){
   const k=rnd()
   if(q<.093&&d<0&&s>44)continue
   if(k<.12){festival(s,d);continue}
   place(s,(w+6.52+rnd()*4.2)*d,-.31,-d*.77+rnd()*.32)
   if(k<.47&&coast)palm(.76+rnd()*.81)
   else if(k<.46&&!coast)tree(.81+rnd()*.78)
   else if(k>.81&&coast)parasol(pick([coral,red,0x268bc3,gold]))
   else if(k>.6){
    const ink=night?0x225276:coast?0x50b856:0xa95133
    for(const f of [-1,0,1]){
     const h=1.62+rnd()*1.28
     block(ink,0,h*.5,f*2.8,3.72,h,3.75)
     if(f!==1)edge(pick(night?[pink,cyan]:[white,coral,gold]),0,h+.31,f*2.81,1.37,.72,1.28)
    }
   }
  }
 }
 // Open ocean, stepped islands and silhouettes beyond the road ribbon.
 origin.identity()
 const floor=new T.Mesh(own(new T.PlaneGeometry(1660,1660)),own(new T.MeshPhongMaterial({color:c.water,shininess:39})))
 floor.rotation.x=-PI/2;floor.position.set(140,-18.4,0);scene.add(floor)
 for(let j=0;j<700;j++)terrain(night?0x596094:0x88dbe3,-242+rnd()*861,-18.29,-390+rnd()*760,1.3+rnd()*8,.13,.71)
 for(let x=-171;x<608;x+=42)for(let z=-371;z<372;z+=42){
  const u=x+17*rnd(),v=z+17*rnd()
  if(map.road.some((p,i)=>i%11===0&&hypot(p.x-u,p.z-v)<53))continue
  origin.makeTranslation(u,-.31,v)
  if(night){if(rnd()>.19)tower();continue}
  const h=coast?5+rnd()*29:16+rnd()*56
  const ridge=coast?[0x447ec3,0x3089ac,0x279488,0x63bb87]:[0x7f3a3d,0xab4e32,0xcf6441,0xf29553]
  const span=32+rnd()*32
  for(let j=0;j<4;j++)terrain(ridge[j],u,-19+h*(j+.5)*.38,v,span*(1-.19*j),h*.38+.24,span*(1-.21*j))
  if(!coast&&h>57)terrain(0xffdfbd,u,-19+h*1.55,v,span*.33,6,span*.29)
 }
 for(let n=0;n<54;n++){
  const x=rnd()*754-198,z=rnd()*675-321,y=45+rnd()*55,k=1+rnd()*1.4
  terrain(night?0x484e9a:0xfffcf1,x,y,z,19*k,3.59*k,8*k)
  terrain(night?0x6f5ca0:0xfff9ec,x+2*k,y+3*k,z,10*k,3.21*k,7*k)
 }
 bake()
 return {dome,update(t){for(const f of spin)f(t)}}
}

function circuit(host,run,kit,ghost){
 const app=engine(host),{canvas,own,scene,renderer}=app
 const map=run.map,world=buildScene(app,map),cam=new T.PerspectiveCamera(56,1,.13,660)
 const car=vehicle(kit),shadow=shade(own,6.8,9.27,.67),ghostMat=own(new T.MeshBasicMaterial({color:0x38f3ff,transparent:true,opacity:.27}))
 const other=vehicle(ghost?.config?C.build(ghost.config):kit,ghostMat)
 scene.add(car,shadow,other);car.scale.setScalar(.552);other.scale.setScalar(.552)
 const body=car.children[0]
 const lampGeo=own(new T.BoxGeometry()),lamps=[]
 const glow=own(new T.MeshBasicMaterial({color:0xff352e,transparent:true,opacity:.7}))
 for(const side of [-1,1]){
  const lamp=new T.Mesh(lampGeo,glow)
  lamp.scale.set(1.98,.38,.14);lamp.position.set(side*2,2.61,6.52);lamps.push(lamp);car.add(lamp)
 }
 const props=new T.Object3D(),ink=new T.Color(),night=map.id===2
 const dust=new T.InstancedMesh(lampGeo,own(new T.MeshBasicMaterial({transparent:true,opacity:.77,depthWrite:false})),42)
 const rubber=new T.InstancedMesh(lampGeo,own(new T.MeshBasicMaterial({color:night?0x100e24:0x152031,transparent:true,opacity:.64,depthWrite:false})),104)
 scene.add(dust,rubber)
 for(const m of [dust,rubber]){m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
 let ring=0,last=-1,prev=0,elapsed=0,present=true,view=0,shift=0,tilt=0
 const flakes=[]
 function place(obj,a,lift=0){
  const p=map.at(a.s,a.d)
  obj.position.set(p.x,p.y+.092+lift,p.z)
  obj.rotation.set(p.pitch,-p.heading-a.h,p.bank,'YXZ')
  return p
 }
 function effects(dt,a){
  const dusting=a.v>9&&(a.drifting||a.braking||a.boost>0||a.hit>.54)
  if(dusting&&a.s-last>.68){
   last=a.s
   for(const side of [-1,1]){
    const p=map.at(a.s-2.21,a.d+side*1.92-2.21*sin(a.h))
    if(a.drifting||a.braking){
     props.position.set(p.x,p.y+.074,p.z)
     props.rotation.set(p.pitch,-p.heading-a.slip,p.bank,'YXZ')
     props.scale.set(.53,.032,clamp(.86+dt*a.v,1.1,4.5));props.updateMatrix()
     rubber.setMatrixAt(ring++,props.matrix)
     ring%=104;rubber.count=Math.min(104,rubber.count+1);rubber.instanceMatrix.needsUpdate=true
    }
    if(flakes.length<42){
     const velocity=2+Math.random()*3,hot=a.hit>.54,boost=a.boost>0?1:0
     flakes.push({x:p.x,z:p.z,y:p.y+.22,t:0,u:side*velocity,v:velocity,heading:p.heading+a.h,
      boost,c:hot?0xffb227:boost?(Math.random()<.5?0xffeb67:0x36e9ff):0xdde9ef})
    }
   }
  }
  let n=0
  for(let i=flakes.length-1;i>=0;i--){
   const f=flakes[i]
   f.t+=dt
   if(f.t>.54){flakes.splice(i,1);continue}
   const q=f.t,v=q/.54,size=(1-v)*(f.boost?.46:.73),d=q*(f.boost?12:5)
   props.position.set(f.x+q*f.u*cos(f.heading)-d*sin(f.heading),f.y+f.v*q,f.z+q*f.u*sin(f.heading)+d*cos(f.heading))
   props.rotation.set(q,-f.heading,q*f.u,'YXZ');props.scale.set(size,size,f.boost?size*4:size);props.updateMatrix()
   dust.setMatrixAt(n,props.matrix);dust.setColorAt(n++,ink.set(f.c))
  }
  dust.count=n;dust.instanceMatrix.needsUpdate=true
  if(dust.instanceColor)dust.instanceColor.needsUpdate=true
 }
 function update(dt=0,mode='drive'){
  const ratio=app.resize(),a=run.a,t=elapsed+=Math.min(.12,dt)
  if(run.time<prev){rubber.count=ring=0;last=-1;flakes.length=0}
  prev=run.time
  const p=place(car,a)
  place(shadow,a,-.058)
  const rest=mode==='still'||mode==='cover',victory=mode==='finish'||mode==='card'
  const smooth=1-Math.exp(-dt*9.5)
  shift+=(a.h-shift)*smooth
  tilt+=(a.steer*clamp(a.v/35,0,1)-tilt)*smooth
  body.rotation.z=-tilt*.069;body.rotation.x=a.braking?-.05:a.boost>0?.025:0
  body.position.y=Math.abs(tilt)*.041
  for(const lamp of lamps)lamp.visible=a.braking
  const record=present&&ghost?.frames&&run.time>.36?C.sample(ghost,run.time):null
  other.visible=!!record&&Math.abs(record.s-a.s)>4.4&&!rest&&!victory
  if(other.visible)place(other,record,.058)
  effects(dt,a)
  cam.aspect=ratio;cam.fov=rest?47:victory?48:55+(a.boost>0?3:0)+a.v*.033
  if(mode==='finish'){
   const w=host.clientWidth,h=host.clientHeight
   if(w>780)cam.setViewOffset(w,h,Math.min(220,w*.204),0,w,h)
   else if(h>=770)cam.setViewOffset(w,h,0,h*.244,w,h)
   else cam.clearViewOffset()
  }else if(cam.view?.enabled)cam.clearViewOffset()
  cam.updateProjectionMatrix()
  const trackDir=p.heading+shift*.27
  if(rest||victory){
   const h=p.heading+(victory?(a.d>=0?1:-1)*(.72+.1*sin(t*.5)):mode==='cover'?-.591:.58)
   const far=(mode==='cover'?12.74:victory?14.76:16.8)*Math.min(1.46,Math.max(1,1.02/ratio))
   cam.position.set(p.x-sin(h)*far,p.y+5.1,p.z+cos(h)*far)
   cam.lookAt(p.x,p.y+(mode==='cover'||victory?2.51:3.51),p.z)
  }else{
   const lift=view?9.51:7.36,back=(view?23.4:17.4)+Math.max(0,1-ratio)*7
   const rear=map.at(a.s-back,a.d*.51),focus=map.at(a.s+(view?16.6:10.2),a.d*.76)
   cam.position.set(rear.x*.65+(p.x-sin(trackDir)*back)*.35,rear.y+lift,rear.z*.65+(p.z+cos(trackDir)*back)*.35)
   cam.lookAt(focus.x,focus.y+(view?1.94:1.26),focus.z)
   cam.rotateZ(tilt*.022)
  }
  world.dome.position.copy(cam.position);world.update(t)
  renderer.render(scene,cam)
 }
 canvas.setAttribute('aria-label','积木赛道 · '+map.name)
 return {canvas,update,dispose:app.dispose,retry(next,ghostRecord){
   run=next;ghost=ghostRecord;tilt=shift=0;elapsed=0
   if(ghostRecord){
    A.dispose(other.children[0]);other.add(vehicle(ghostRecord.config,ghostMat).children[0])
   }
  },camera(n){view=n},ghost(v){present=v}}
}
root.DriveScene={garage,circuit}
})(window)
