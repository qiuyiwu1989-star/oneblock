// A single, on-demand WebGL context renders both the local studio still
// and a transparent model pass. The user's photo never enters a texture.
;(function(){
'use strict'
const C=StreetTryOnCore,T=THREE,A=StreetArt,rad=Math.PI/180
const V=(...a)=>new T.Vector3(...a)
function canvas(w,h){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el
}
function texture(w,h,draw){
 const el=canvas(w,h)
 draw(el.getContext('2d'),w,h)
 const map=new T.CanvasTexture(el)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}
function lights(scene){
 const sun=new T.DirectionalLight(0xffebcf,2.05)
 sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{near:10,far:2300,left:-500,right:500,top:500,bottom:-500})
 sun.shadow.normalBias=.27;sun.shadow.bias=-.00012
 sun.shadow.camera.updateProjectionMatrix()
 const sky=new T.HemisphereLight(0xfff9ed,0xf0b78b,1.73)
 const fill=new T.DirectionalLight(0xcce9ff,.83)
 fill.position.set(430,510,-170)
 scene.add(sun,sun.target,sky,fill)
 return sun
}
function disposeScene(scene){
 const free=new Set()
 scene.traverse(o=>{
  for(const item of [o.geometry,o.material,o.material?.map,o.shadow])if(item)free.add(item)
 })
 for(const item of free)item.dispose?.()
 scene.clear()
}
function wood(){
 let seed=7125
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 return texture(2048,1024,(c,w,h)=>{
  const tint=c.createLinearGradient(0,0,w,h)
  for(const [stop,hex] of [[0,'#bf855a'],[.42,'#deb687'],[.74,'#be865c'],[1,'#d7a878']])tint.addColorStop(stop,hex)
  c.fillStyle=tint;c.fillRect(0,0,w,h)
  for(let n=0;n<4900;n++){
   const y=rand()*h,x=rand()*w-550,length=140+rand()*900
   const a=.5+rand()*4,phase=.6*Math.sin(y*.025)+Math.sin(y*.04)
   c.beginPath();c.lineWidth=.3+rand()*1.7
   c.strokeStyle=rand()>.48?'#71432915':'#fff6d621'
   for(let u=x;u<x+length;u+=24){
    const v=y+Math.sin(.009*u+phase)*a+Math.sin(.025*u+phase)*.38
    c.lineTo(u,v)
   }
   c.stroke()
  }
  for(let y=83;y<h;y+=178){
   c.fillStyle='#6f483458';c.fillRect(0,y,w,1.4)
   c.fillStyle='#fff9d35e';c.fillRect(0,y+1.4,w,1)
  }
 })
}
function paper(){
 return texture(1188,840,(c,w,h)=>{
  c.fillStyle='#fdfbf6';c.fillRect(0,0,w,h)
  c.fillStyle='#6374894a'
  for(let x=34;x<w-30;x+=20)for(let y=42;y<h-30;y+=20)c.fillRect(x,y,2,2)
  c.strokeStyle='#77899f99';c.lineWidth=2
  for(const x of [24,w-24])for(const y of [26,h-26]){
   c.beginPath();c.moveTo(x+(x>24?-19:19),y);c.lineTo(x,y);c.lineTo(x,y+(y>26?-19:19));c.stroke()
  }
  c.fillStyle='#526579';c.font='600 20px sans-serif';c.fillText('A4     297 × 210 mm',69,h-36)
 })
}
function shadowMap(){
 return texture(256,256,(c,w,h)=>{
  const g=c.createRadialGradient(w/2,h/2,4,w/2,h/2,w*.5)
  for(const [k,a] of [[0,1],[.55,.79],[.85,.15],[1,0]])g.addColorStop(k,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 })
}
function haze(parent,map,x,y,z,w,d,opacity){
 const material=new T.MeshBasicMaterial({color:0x4f2913,map,opacity,transparent:true,depthWrite:false})
 const p=new T.Mesh(new T.PlaneGeometry(w,d),material)
 p.rotation.x=-Math.PI/2;p.position.set(x,y,z);parent.add(p)
 return p
}
// Original little reading desk. All geometry shares the calibrated
// millimetre coordinate frame, including the printed A4 on the table.
function makeRoom(sample,renderer){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(sample.fov,sample.width/sample.height,5,3200)
 camera.position.set(...sample.eye);camera.lookAt(...sample.target)
 const sun=lights(scene)
 sun.position.set(-430,715,265)
 scene.background=new T.Color(0xc7d2cd)
 const matte=textureMap=>new T.MeshPhongMaterial({map:textureMap,shininess:7,specular:0x12100d})
 const soft=shadowMap(),timber=wood()
 const plane=(parent,x,y,z,w,d,map)=>{
  const p=new T.Mesh(new T.PlaneGeometry(w,d),matte(map))
  p.rotation.x=-Math.PI/2;p.position.set(x,y,z);p.receiveShadow=true;parent.add(p);return p
 }
 function group(parent,x,y,z,angle=0){
  const g=new T.Group()
  g.position.set(x,y,z);g.rotation.y=angle;parent.add(g);return g
 }
 function mesh(parent,geometry,tint,x,y,z,polish=18){
  const mat=tint?.isMaterial?tint:new T.MeshPhongMaterial({color:tint,shininess:polish,specular:polish>35?0x554539:0x1e1914})
  const m=new T.Mesh(geometry,mat)
  m.castShadow=m.receiveShadow=true;m.position.set(x,y,z);parent.add(m);return m
 }
 const box=(g,c,x,y,z,w,h,d)=>mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z)
 const cylinder=(g,c,x,y,z,r,q,h,gloss)=>mesh(g,new T.CylinderGeometry(r,q,h,40),c,x,y,z,gloss)
 const tube=(g,c,a,b,r)=>{
  const dir=b.clone().sub(a),mid=a.clone().lerp(b,.5)
  const m=cylinder(g,c,mid.x,mid.y,mid.z,r,r,dir.length(),55)
  m.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return m
 }
 const tile=(g,c,x,y,z,w,h,d,r=3)=>{
  const shape=new T.Shape(),a=w/2,b=d/2
  shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r)
  shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b)
  shape.lineTo(-a+r,b);shape.quadraticCurveTo(-a,b,-a,b-r)
  shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b)
  const geo=new T.ExtrudeGeometry(shape,{depth:h-1,bevelThickness:.5,bevelSize:.6,bevelSegments:2,curveSegments:4})
  geo.rotateX(-Math.PI/2)
  return mesh(g,geo,c,x,y+.5,z)
 }
 try{
  // The back of the studio is softly lit, with slatted shelves.
  box(scene,0xb9c8be,0,295,-568,2400,1320,18)
  for(let i=0;i<28;i++)box(scene,0xc9d6c7,-1100+i*54,360,-547,48,900,5)
  for(let i=0;i<2;i++)box(scene,0x735843,-580,82+i*245,-440,1040,17,145)
  for(const x of [-890,-530,-160])box(scene,0x5f4331,x,245,-460,13,500,116)
  const inks=[0x315d62,0xaa583d,0xe1ad58,0x527b76,0xece0c4,0x344f66,0xc67c58,0x3d7274]
  for(let i=0;i<22;i++){
   const t=i*7%9,h=128+7*t,x=-812+i*29
   const book=group(scene,x,93,-431)
   box(book,inks[i%8],0,h*.5,0,25,h,93)
   for(const dy of [10,16,h-26])box(book,0xf2ce8c,0,dy,47,19,1.3,1)
   box(book,0xf7dfb8,0,h-45,47,3,23,1)
  }
  const board=group(scene,60,10,-457,.08)
  box(board,0x81553c,0,172,0,343,346,14)
  box(board,0xf0e7d9,0,172,9,323,326,6)
  const poster=texture(512,512,c=>{
   c.fillStyle='#eddcbc';c.fillRect(0,0,512,512)
   c.fillStyle='#d97345';c.beginPath();c.arc(180,156,83,0,7);c.fill()
   for(const [y,tint] of [[202,'#92b3a0'],[244,'#528780'],[330,'#305655']]){
    c.fillStyle=tint;c.beginPath();c.moveTo(0,512)
    for(let x=0;x<=540;x+=10)c.lineTo(x,y+48*Math.sin(x*.009+y*.05)+23*Math.cos(x*.018))
    c.lineTo(520,512);c.fill()
   }
  })
  mesh(board,new T.PlaneGeometry(276,272),matte(poster),0,172,13)
  plane(scene,0,-1,130,1860,1310,timber)
  const contact=(x,z,w,d,o=.39)=>haze(scene,soft,x,-.83,z,w,d,o)
  contact(0,0,380,285,.3)
  box(scene,0xe4ded3,0,-.5,0,297,.92,210)
  plane(scene,0,0,0,297,210,paper())
  // Books with rounded covers, binding, page edges and a gold leaf motif.
  function book(x,z,y,w,d,h,col,angle,cover=false){
   const g=group(scene,x,y,z,angle)
   tile(g,col,0,0,0,w,3,d,4)
   tile(g,0xf5e6c8,0,3,0,w-6,h-6,d-4,2)
   tile(g,col,0,h-3,0,w,3,d,4)
   tile(g,col,-w/2+2,1,0,6,h-2,d-1,2)
   for(let q=5;q<h-3;q+=2.2)box(g,0xcead80,1,q,d/2-1.85,w-9,.19,.28)
   if(cover){
    const ink=new T.MeshPhongMaterial({color:0xe4bd69,shininess:45})
    cylinder(g,ink,4,h+.3,-16,20,20,.35)
    for(let i=0;i<5;i++)box(g,ink,4,h+.35,20+5*i,i%2===0?41:29,.35,1.1)
    box(g,0x233d44,w*.35,h+.5,0,5,1.3,d+.7)
   }
  }
  contact(-270,40,243,283)
  book(-270,50,-1,142,193,31,0xa94a32,.05)
  book(-260,49,30,134,177,23,0x315858,-.14,true)
  contact(-154,244,270,239,.3)
  book(-154,248,-1,166,203,14,0x334054,.11,true)
  // Little jade plant in a fluted stoneware cup.
  contact(-340,-152,213,142)
  const pot=group(scene,-340,-1,-152)
  cylinder(pot,0xf0dfc8,0,50,0,56,46,100,44)
  for(let i=0;i<34;i++){
   const a=i/34*Math.PI*2
   tube(pot,0xe7d4b6,V(45*Math.cos(a),5,45*Math.sin(a)),V(55*Math.cos(a),97,55*Math.sin(a)),1.9)
  }
  cylinder(pot,0x845337,0,100,0,52,52,5)
  for(let i=0;i<28;i++){
   const a=i*2.39996,r=39+i%5*11,top=187-i%7*10
   const stem=V(r*.62*Math.cos(a),top,r*.62*Math.sin(a))
   tube(pot,0x527944,V(0,103,0),stem,1.9)
   const leaf=mesh(pot,new T.SphereGeometry(1,15,9),[0x557648,0x3e6951,0x799453,0x396046][i%4],stem.x,top+14,stem.z,25)
   leaf.quaternion.setFromUnitVectors(V(0,1,0),V(Math.cos(a),.24+i%4*.36,Math.sin(a)).normalize())
   leaf.scale.set(14+i%3*3,39+i%5,9)
  }
  // Two brass arms and an enamel task light.
  contact(232,-171,218,190)
  const lamp=group(scene,232,-1,-171)
  const enamel=0x24595a,brass=0xc29250
  cylinder(lamp,enamel,0,6,0,71,75,12,62)
  cylinder(lamp,brass,0,14,0,42,44,4,70)
  cylinder(lamp,enamel,0,18,0,38,39,5,64)
  tube(lamp,brass,V(0,18,0),V(39,176,5),5)
  tube(lamp,brass,V(39,176,5),V(-50,276,5),5)
  for(const v of [V(0,26,0),V(39,176,5),V(-50,276,5)])mesh(lamp,new T.SphereGeometry(11,22,14),enamel,v.x,v.y,v.z,52)
  const lampHead=group(lamp,-59,242,5)
  lampHead.rotation.z=-.41
  cylinder(lampHead,enamel,0,0,0,24,70,67,74)
  cylinder(lampHead,brass,0,-33,0,70,70.8,3,61)
  cylinder(lampHead,new T.MeshBasicMaterial({color:0xffedbc}),0,-35,0,65,65,2)
  // Four pencils and a few loose bricks next to the paper.
  for(let i=0;i<3;i++){
   const pencil=group(scene,205+14*i,3.3,42,.26+.028*i)
   const col=[0x344c54,0xe19238,0xbe4a33][i]
   tube(pencil,col,V(0,0,-74),V(0,0,74),4)
   tube(pencil,brass,V(0,0,71),V(0,0,78),4.3)
   tube(pencil,0xe99f8f,V(0,0,78),V(0,0,85),4.1)
   cylinder(pencil,0xe0b585,0,0,-81,.9,4,14).rotation.x=-Math.PI/2
   cylinder(pencil,0x3c3935,0,0,-90,.06,1,5).rotation.x=-Math.PI/2
  }
  function brick(x,z,w,d,c,turn){
   const g=group(scene,x,-.7,z,turn)
   contact(x,z,w*14,d*15,.27)
   tile(g,c,0,0,0,w*8-.25,9.6,d*8-.25,.5)
   for(let i=0;i<w;i++)for(let j=0;j<d;j++)cylinder(g,c,(i-w/2+.5)*8,10.45,(j-d/2+.5)*8,2.37,2.4,1.8,44)
  }
  brick(166,173,4,2,0x0f8789,.27)
  brick(115,207,2,2,0xe59f27,-.4)
  brick(206,156,3,2,0xc14b36,-.23)
  brick(-48,188,2,2,0xe3b34e,.34)
  const saved=canvas(sample.width,sample.height)
  renderer.setSize(sample.width,sample.height,false)
  renderer.shadowMap.needsUpdate=true
  renderer.render(scene,camera)
  saved.getContext('2d').drawImage(renderer.domElement,0,0)
  return saved
 }finally{disposeScene(scene);renderer.renderLists.dispose()}
}
function create(){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
 renderer.setClearColor(0x000000,0)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),camera=new T.PerspectiveCamera()
 const sun=lights(scene)
 const receiver=new T.Mesh(new T.PlaneGeometry(6200,6200),new T.ShadowMaterial({opacity:.25,color:0x5a3b21,transparent:true,depthWrite:false}))
 receiver.receiveShadow=true;receiver.rotation.x=-Math.PI/2
 scene.add(receiver)
 haze(scene,shadowMap(),0,.02,0,209,209,.19)
 let model=null,previous='',dirty=true
 function set(parts){
  const next=A.kit(parts)
  if(model)A.dispose(model)
  model=next
  model.scale.setScalar(8)
  scene.add(model);dirty=true
 }
 function room(sample){
  dirty=true
  return makeRoom(sample,renderer)
 }
 function render(m,pose,w,h,lit=1){
  if(!model||renderer.getContext().isContextLost())throw Error('立体预览不可用，请关闭后重试。')
  const c=C.camera(m)
  camera.near=c.near;camera.far=c.far;camera.aspect=c.aspect;camera.fov=c.fov
  camera.updateProjectionMatrix()
  camera.matrixAutoUpdate=false
  // Move the camera relative to the model; a translation of the assembly
  // and its light then needs no new shadow map.
  camera.matrix.set(...c.view).multiply(new T.Matrix4().makeTranslation(pose.x,0,pose.z)).invert()
  camera.updateMatrixWorld(true)
  model.rotation.y=-pose.turn*rad
  sun.position.set(-430*lit,715,265)
  const key=pose.turn+','+lit
  if(dirty||previous!==key){
   renderer.shadowMap.needsUpdate=true;previous=key;dirty=false
  }
  if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
  renderer.render(scene,camera)
  return renderer.domElement
 }
 function dispose(){
  if(model)A.dispose(model)
  disposeScene(scene);renderer.dispose();renderer.forceContextLoss()
  model=null
 }
 return {set,room,render,dispose}
}
window.StreetTryOnScene={create}
})()
