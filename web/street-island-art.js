// 云端乐园 · local scene and GPU resources. None of the scenery goes into a part order.
;(function(){
'use strict'
const palettes=[
 ['#158af8 #89d6ff #fff9e7 #a4daf8','#40b557 #89d942 #cbf567 #ffc759','#9b533d #c36e47 #f99256','#136e54 #0ba764 #4ed861 #d1ed47','#fa3b36 #ff943a #ffce32 #fff4de'],
 ['#6d6acf #ffb387 #fff2c7 #ffc4ad','#ff8587 #ffbd85 #ffe2b4 #ea6173','#8a446a #bc5871 #ff906f','#be3366 #f55286 #ff87ac #ffedd6','#f75274 #b4408e #ffd85e #fffce9'],
 ['#141151 #5d57bd #f4aada #716cc5','#4d6fc9 #6ad8fc #aff7f3 #fd91de','#3f3488 #5e53b9 #957be8','#5839aa #8c4fea #d078fd #ffafe8','#00bfd5 #5157e6 #ff729d #fff6d6']
].map(([sky,grass,rock,tree,balloon])=>{
 const [top,mid,bottom,fog]=sky.split(' ')
 return {top,mid,bottom,fog,grass:grass.split(' '),rock:rock.split(' '),tree:tree.split(' '),balloon:balloon.split(' ')}
})
const T=THREE,TAU=Math.PI*2,V=(...v)=>new T.Vector3(...v),clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
const gold='#ffc019',sunny='#ffea5a',white='#fffef0',marine='#095884',red='#ed424c'
const rainbow=['#ff5261','#ff8c2f','#ffd540','#5ae07c','#27bfe8','#5e77fc','#b076fa']
function view(host){
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.BasicShadowMap;renderer.shadowMap.autoUpdate=false
 const canvas=renderer.domElement
 canvas.className='si-view';canvas.setAttribute('aria-label','云端乐园跑道，拖动可环顾四周')
 host.prepend(canvas)
 let width=0,height=0,playing,showcase,game,closed=false
 const activeScene=()=>showcase||playing
 function resize(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
  if(w===width&&h===height)return
  width=w;height=h
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,Math.sqrt(2300000/(w*h)),2))
  renderer.setSize(w,h,false)
  const active=activeScene()
  if(active)active.resize(w/h)
 }
 function clear(){
  showcase?.dispose();playing?.dispose()
  showcase=playing=game=null
  renderer.renderLists.dispose()
 }
 function start(state,avatar,record){
  clear()
  game=state
  if(canvas.parentElement!==host)host.prepend(canvas)
  playing=buildStage(renderer,game,avatar,record,host)
  width=0;resize()
 }
 function prize(place,parts){
  clear()
  place.append(canvas)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.3,180)
  const asset=StreetArt.kit(parts),center=asset.userData.max*.43
  scene.background=new T.Color('#d3f2ff')
  const key=new T.DirectionalLight(0xfff4cc,2.25),fill=new T.DirectionalLight(0xe6faff,.93)
  key.position.set(-15,35,24);fill.position.set(12,5,-13)
  scene.add(asset,key,fill,new T.HemisphereLight(0xfffeee,0xc4cee8,1.72))
  let rotation=-.52
  showcase={resize(aspect){
   camera.aspect=aspect
   const d=40/Math.min(aspect,1)
   camera.position.set(0,center+d*.35,d);camera.lookAt(0,center,0);camera.updateProjectionMatrix()
  },update(dt){asset.rotation.y=rotation+=dt*.22},draw(){renderer.render(scene,camera)},dispose(){StreetArt.dispose(asset);scene.clear()}}
  width=0;resize()
 }
 return {canvas,start,prize,resize,
  update(dt){if(closed)return;resize();const scene=activeScene();scene.update(dt);scene.draw()},
  event(...args){playing?.event(...args)},look(...args){playing?.look(...args)},center(){playing?.center()},
  dispose(){
   if(closed)return
   closed=true;clear();canvas.remove();renderer.dispose();renderer.forceContextLoss()
  }}
}
function buildStage(renderer,s,avatar,record,host){
 const A=StreetArt,level=s.level,theme=level.theme,night=theme===2,C=palettes[theme]
 const rng=IslandCore.random(level.seed+88621),pick=a=>a[Math.floor(a.length*rng())]
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.09,365)
 const own=new Set(),keep=g=>(own.add(g),g),frames=[]
 const matrix=new T.Object3D(),tint=new T.Color()
 const box=A.beveled(1,1,1),raw=keep(new T.BoxGeometry())
 const stud=keep(new T.CylinderGeometry(.277,.3,.158,9)),glow=keep(new T.MeshBasicMaterial())
 function group(parent=scene,x=0,y=0,z=0){
  const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o
 }
 // Every batch uses a fixed set of geometries, irrespective of the random dimensions of a route.
 const pending=[]
 function batch(parent=scene,geo=box,material=A.plastic,shadows=false){
  const items=[]
  pending.push({parent,geo,material,shadows,items})
  return (color,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0)=>{
   matrix.position.set(x,y+h/2,z);matrix.scale.set(w,h,d);matrix.rotation.set(rx,ry,rz);matrix.updateMatrix()
   items.push([color,matrix.matrix.clone()])
  }
 }
 function flush(){
  for(const {parent,geo,material,shadows,items} of pending){
   if(!items.length)continue
   const m=new T.InstancedMesh(geo,material,items.length)
   if(shadows===true)m.castShadow=true
   if(shadows)m.receiveShadow=true
   items.forEach(([c,v],i)=>{m.setMatrixAt(i,v);m.setColorAt(i,tint.set(c))})
   parent.add(m)
  }
  pending.length=0
 }
 function kit(parent,shadow=true){
  const piece=batch(parent,box,A.plastic,shadow),peg=batch(parent,stud,A.plastic,'receive')
  function plate(c,x,y,z,w,h,d,hats=true){
   piece(c,x,y,z,w-.028,h-.012,d-.028)
   if(hats)for(let u=.5;u<w;u++)for(let v=.5;v<d;v++)peg(c,x-w/2+u,y+h-.088,z-d/2+v)
  }
  return {piece,plate,peg}
 }
 // Colour interpolation is in display space in this small sky shader.
 const rgb=hex=>V(...hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255))
 scene.fog=new T.FogExp2(C.fog,.0115)
 scene.background=new T.Color(C.mid)
 const sky=new T.Mesh(keep(new T.SphereGeometry(312,24,14)),keep(new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{top:{value:rgb(C.top)},mid:{value:rgb(C.mid)},bottom:{value:rgb(C.bottom)}},
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v;uniform vec3 top;uniform vec3 mid;uniform vec3 bottom;
   void main(){vec3 d=normalize(v);
    vec3 c=mix(bottom,mid,smoothstep(-.47,-.06,d.y));
    c=mix(c,top,smoothstep(-.23,.31,d.y));
    float s=max(0.,dot(d,normalize(vec3(.49,.026,-1.))));
    c=mix(c,vec3(1.,.94,.71),.55*pow(s,28.)+.45*smoothstep(.998,.999,s));
    gl_FragColor=vec4(c,1.);}`
 })))
 scene.add(sky)
 const sun=new T.DirectionalLight(night?0xe2faff:0xfff4dc,night?1.93:2.1)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{near:2,far:128,left:-28,right:28,top:28,bottom:-28})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.024;sun.shadow.bias=-.00045
 const fill=new T.DirectionalLight(night?0xff9ad4:0xeef9ff,night?1.3:.74)
 fill.position.set(7,9,-9)
 scene.add(sun,sun.target,fill,new T.HemisphereLight(night?0xc4dcff:0xfffcf7,night?0xb5afff:0xc6d5fa,1.72))
 let shadowZ=999
 function light(z){
  shadowZ=z
  sun.position.set(-34,56,z+21);sun.target.position.set(0,0,z-6);renderer.shadowMap.needsUpdate=true
 }
 // A parallax sea of toy clouds and distant specks. It follows the camera slowly.
 const clouds=group(),mist=batch(clouds,raw,glow)
 for(let i=0;i<145;i++){
  const a=i*2.4,r=19+rng()*114,x=Math.cos(a)*r,z=Math.sin(a)*r-80,y=(r<55?-17:rng()*41-26)-rng()*8
  if(y>-13&&Math.abs(x)<34)continue
  const size=1+rng()*2.1,c=pick(night?['#8283d1','#ac8ce3','#c78aea']:theme===1?['#fff4ed','#ffefde','#ffdacb']:['#e7faff','#fffdfa','#ffffff'])
  mist(c,x,y,z,9*size,1.5*size,4*size);mist(c,x-size,y+size,z,5*size,2*size,4*size)
  mist(c,x+size*2,y+.6*size,z,3*size,1.44*size,3*size)
 }
 const stars=group(),twinkle=batch(stars,raw,glow)
 for(let i=0;i<(night?420:160);i++){
  const a=i*2.4,r=19+rng()*79,x=r*Math.cos(a),z=r*Math.sin(a),y=rng()*37-13,k=.08+rng()*.21
  twinkle(pick([sunny,white,'#ffdd9d']),x,y,z,k,k,k,.3,.4,.8)
  if(i%6===0){twinkle(white,x,y-k,z,k*.6,k*3,k*.6);twinkle(white,x,y,z,k*2.7,k*.6,k*.6)}
 }
 function arch(x,y,z,radius){
  const span=group(scene,x,y,z),ring=batch(span,raw,glow)
  frames.push(()=>{span.visible=(s.a.z>z+2||s.a.z<z-24)})
  for(let j=0;j<rainbow.length;j++){
   const r=radius-j*.76,n=36
   for(let i=0;i<n;i++){
    const a=(i+.5)*Math.PI/n
    ring(rainbow[j],r*Math.cos(a),r*Math.sin(a)-.41,0,.83,r*Math.PI/n+.11,1.21,0,0,a)
   }
  }
 }
 arch(6,-8,-55,25);arch(0,-5,-194,36)
 function balloon(x,y,z,size,turn){
  const g=group(scene,x,y,z),piece=batch(g,raw)
  const colors=C.balloon
  // Horizontal rings are divided into broad coloured gores.
  for(const [j,w] of [4,6,8,10,10,10,8,6,4].entries()){
   const h=1.25,yy=j*h
   for(let u=0;u<w;u+=2){
    const dist=Math.abs(u+1-w/2),d=Math.round(Math.sqrt(w*w/4-dist*dist))
    const c=j===0||j===8?colors[2]:colors[(Math.floor(u/2)+(w===10?0:1)+turn)%2?0:3]
    piece(c,u+1-w/2,yy,0,1.99,h,d*2)
   }
  }
  for(const a of [-1,1])for(const b of [-1,1])piece('#70412f',a*1.39,-3.3,b*1.39,.2,3.5,.2)
  piece('#9e5733',0,-5,0,3.45,1.82,3.45)
  piece('#663e2a',0,-3.48,0,3.7,.44,3.7)
  piece(gold,0,-2.9,0,.75,1.11,.75)
  for(const u of [-1,1])for(const v of [-1,1])piece(colors[2],u,11.25,v,1,.45,1)
  g.scale.setScalar(size);g.rotation.y=turn*.64+.27
  frames.push(t=>{g.visible=Math.abs(z-s.a.z)<86;g.position.y=y+.69*Math.sin(t*.6+x);g.rotation.z=.052*Math.cos(t*.54+z)})
 }
 balloon(-21,4,-22,.68,0);balloon(32,3,-32,.93,1)
 balloon(22,13,-70,.83,0);balloon(-41,4,-80,1.31,1)
 balloon(18,14,-128,.96,1);balloon(-27,9,-144,1.29,0)
 balloon(-16,15,-190,.87,0);balloon(33,12,-214,1.64,1)
 // Distant wind farms, old marker towers and candy-coloured trees.
 function tree(piece,x,y,z,k=1){
  piece('#885038',x,y,z,k,3.1*k,k)
  piece(C.tree[0],x,y+1.7*k,z,3.6*k,1.12*k,3.6*k)
  piece(C.tree[1],x,y+2.7*k,z,3.04*k,1.2*k,3.04*k)
  piece(C.tree[2],x,y+3.84*k,z,2.33*k,1.15*k,2.33*k)
  piece(C.tree[3],x,y+4.97*k,z,1.2*k,k,1.2*k)
 }
 const coast=batch(scene,raw)
 for(let n=1;n<16;n++){
  const x=(n%2?1:-1)*(23+rng()*15),y=rng()*11-7+(n>=10?7:0),z=-13*n+5+rng()*4,k=.68+rng()*.81
  coast(C.grass[1],x,y-1,z,11*k,1,10*k);coast(C.rock[2],x,y-3,z,9*k,2,8*k)
  coast(C.rock[1],x,y-6,z,6*k,3,6*k);coast(C.rock[0],x,y-9,z,3*k,3,3*k)
  if(n%4===1||n%4===2){
   coast(white,x,y,z,3.5,7,3.5);coast(C.rock[0],x,y+7,z,4,1,4);coast(red,x,y+8,z,3,1,3)
   coast(marine,x,y,z+1.81,1.15,2,.25)
   const fan=group(scene,x,y+5.4,z+2.3),blade=batch(fan,raw)
   for(let i=0;i<4;i++){
    const a=i*Math.PI/2
    blade('#76482f',Math.cos(a)*2.5,Math.sin(a)*2.5-.13,0,5,.26,.28,0,0,a)
    blade(white,Math.cos(a)*3.3,Math.sin(a)*3.3-.58,.23,3.05,1.16,.28,0,0,a)
    blade(red,Math.cos(a)*4.72,Math.sin(a)*4.72-.58,.29,.52,1.16,.36,0,0,a)
   }
   blade(gold,0,-.61,.61,1.2,1.22,.63)
   frames.push(t=>{fan.visible=Math.abs(z-s.a.z)<84;fan.rotation.z=t*.54+n})
  }else tree(coast,x,y,z,1.62*k)
  tree(coast,x-3*k,y,z+2*k,k*.8);tree(coast,x+3*k,y,z-1.5*k,k)
 }
 const route=group(),feet=[],flowers=[red,gold,'#fc6bb8',white]
 function landmark(g,x,z){
  const o=group(g),draw=batch(o,box,A.plastic,true)
  frames.push(()=>{
   // Tall decorative trees and flags give way when they would hide the player.
   const dx=x+g.position.x-s.a.x,dz=z+g.position.z-s.a.z
   const along=dx*Math.sin(yaw)+dz*Math.cos(yaw)
   const across=dx*Math.cos(yaw)-dz*Math.sin(yaw)
   o.visible=along<-.45||along>13||Math.abs(across)>2.52
  })
  return draw
 }
 function flower(piece,x,y,z,n){
  piece('#027e41',x,y,z,.22,.61,.22)
  piece('#28b949',x-.19,y+.25,z,.62,.2,.23,0,0,-.36)
  piece(flowers[n%4],x,y+.61,z,.7,.31,.7,0,.15)
  piece(n%4===1?white:gold,x,y+.93,z,.35,.17,.35)
 }
 function chevron(piece,x,y,z,c=gold,k=1,heading=0){
  for(const side of [-1,1]){
   piece(c,x+Math.cos(heading)*.53*side*k,y,z-Math.sin(heading)*.53*side*k,1.63*k,.12,.61*k,0,heading-side*.62)
  }
 }
 function flag(piece,x,y,z,c,sign){
  piece('#155779',x,y,z,.32,5.4,.32)
  piece(gold,x,y+5.4,z,.52,.52,.52)
  piece(c,x+sign*1.3,y+3.4,z,2.34,1.79,.21)
  piece(c,x+sign*2.65,y+3.81,z,.5,.97,.2)
  piece(white,x+sign*1.1,y+3.82,z+.126,.88,.9,.16,0,0,.785)
 }
 function railing(piece,x,z,n){
  for(let j=0;j<n;j++){
   const y=z-2*j
   piece('#9b4b21',x,0,y,.43,1.25,.43)
   piece('#ffe49e',x,1.25,y,.51,.18,.51)
   if(j)piece('#e98b3b',x,.64,y+1,.27,.38,1.65)
  }
 }
 for(const p of s.pads){
  const {i,w,d,x,y,z,kind}=p
  if(kind==='bridge'){
   for(let j=0;j<8;j++){
    const beam=group(route,x,y,z+d/2-1-2*j)
    const {plate,piece}=kit(beam,'receive')
    const creams=[[marine,'#31bed6','#fff3ba'],['#a0236d','#fe6c85','#ffe2c4'],['#6646be','#8e7fec','#ebe9ff']]
    for(const [c,colors] of creams.entries()){
     const layer=group(beam)
     const plank=kit(layer,'receive')
     plank.plate(colors[0],0,-.82,0,6,.43,2,false)
     plank.plate(colors[1],0,-.4,0,4,.4,2,j%2===0)
     for(const v of [-1,1])plank.plate(colors[2],v*2.5,-.4,0,1,.4,2)
     frames.push(()=>{layer.visible=(s.teamBridge?.colors[j<4?0:1]??s.bridgeColor)===c})
    }
    if(j%2)chevron(piece,0,.01,0,white,.86)
    for(const v of [-1,1]){
     plate('#295678',v*2.73,.01,0,.34,.76,.34,false)
     piece(gold,v*2.73,.8,0,.51,.37,.51)
    }
    beam.visible=false
    frames.push(()=>{
     // A half-deck is visible to both runners but never provides collision
     // support. The original course enables the pad only on full assembly.
     const start=s.teamBridge?.reveal||0
     const a=clamp(start+s.bridge*(9-start)-j,0,1)
     beam.visible=a>0;beam.position.y=y+Math.pow(1-a,2)*3.5
     beam.rotation.x=(1-a)*-.62
    })
   }
   continue
  }
  const mobile=['ferry','crumble'].includes(kind)
  const g=group(route,x,y,z),{plate,piece,peg}=kit(g,!mobile||'receive')
  const special=kind==='spring'||mobile
  const edge=special?kind==='spring'?'#f56019':kind==='crumble'?red:marine:C.grass[0]
  const green=special?kind==='spring'?gold:kind==='crumble'?'#ff956e':'#43c6e5':C.grass[1]
  // Carved stepped islands. Broad horizontal layers keep the silhouette readable at speed.
  if(!mobile){
   const layers=Math.ceil(Math.min(w,d)*.34)
   for(let k=0;k<layers;k++){
    const W=w-k*2-1,D=d-k*2-1,color=C.rock[(layers-k-1)%3]
    piece(color,0,-3.1-1.39*k,0,W,1.38,D)
    if(k===0)for(const a of [-1,1])for(let j=0;j<2;j++){
     piece(C.rock[1],a*(W/2-.41),-3.19-j*.91,D*(.25-j*.42),1.54,1.26,1.71)
    }
   }
  }else{
   piece(marine,0,-2.11,0,w-2,.44,d-2)
   for(const side of [-1,1])piece(white,side*w*.31,-2.48,0,1.28,.38,d-1.8)
  }
  piece(edge,0,-1.73,0,w-.45,1.22,d-.45)
  for(let j=-d/2+1;j<=d/2;j+=2){
   const D=Math.min(2,d/2-j+1),zz=j-(2-D)/2
   const L=(w-4)/2
   for(let a of [-1,1])piece(green,a*(2+L/2),-.57,zz,L-.034,.57,D-.026)
   const path=kind==='crumble'?'#ffc591':kind==='ferry'?'#f5ffff':kind==='spring'?'#ff822a':j%4===1?'#ffe8ac':'#ffe7a8'
   piece(path,0,-.56,zz,3.968,.56,D-.035)
  }
  // Studs on grass, smooth centre strip and thin side trim.
  for(let u=.5;u<w;u++)for(let v=.5;v<d;v++){
   const a=u-w/2
   if(Math.abs(a)<2.26)continue
   peg(green,a,-.083,v-d/2)
  }
  for(const side of [-1,1]){
   piece(edge,side*2.012,-.11,0,.109,.144,d-.04)
   for(let j=-w/2+1;j<w/2;j+=2)piece(j%3===0?green:edge,j,-1.72,side*(d/2-.26),1.94,1.08,.21)
  }
  if(kind==='spring'){
   piece('#d64015',0,-.1,-2.48,9.92,.23,5.77)
   piece('#ff6927',0,.13,-2.48,8.63,.15,5.56)
   for(const zz of [-.71,-2.48,-4.25])for(const xx of [-2.6,0,2.6])chevron(piece,xx,.29,zz,white,.86)
  }else if(kind==='crumble'){
   for(const a of [-1,1]){
    piece(red,a*3.42,.08,0,.51,.17,2.47);piece(red,a*3.42,.08,2,.51,.17,.51)
   }
  }else if(kind!=='goal')chevron(piece,0,.03,-d/2+1.53,special?'#00a4c6':'#f69f23',1.05)
  if(kind==='start'){
   const chevrons=batch(g)
   for(const z of [-3.86,-2.22])chevron(chevrons,0,.03,z,white,1.05)
  }
  if(kind==='goal'){
   const gantry=batch(g,box,glow)
   for(const sign of [-1,1]){
    piece(marine,sign*4.62,0,0,1.17,8.1,1.17)
    piece(gold,sign*4.62,7.24,0,1.28,.98,1.37)
    flag(piece,sign*4.62,7.84,0,red,sign)
    for(let u=0;u<9;u++)gantry(u%2?white:gold,sign*4.62,.47+u*.72,.71,.88,.42,.33)
   }
   for(let u=-4;u<=4;u++)for(let v=0;v<2;v++)piece((u+v)%2?white:marine,u,7+v,0,.984,.97,1.34)
   for(let j=-3;j<=3;j++)for(let v=0;v<2;v++)piece((j+v)%2?white:marine,j,.015,v+2,.99,.1,.99)
   for(let j=-3;j<=3;j++)piece(rainbow[j+3],j,.01,-1,1,.09,3.5)
  }
  if(w>=15){
   for(const sign of [-1,1]){
    const fx=sign*(w/2-1.88)
    if(kind!=='goal')tree(landmark(g,fx,-d/2+2.6),fx,.08,-d/2+2.6,kind==='start'?1.08:.88)
    railing(piece,sign*(w/2-.64),d/2-1,Math.floor(d/3))
    for(let j=0;j<7;j++)flower(piece,sign*(3.57+((j*2)%3)*1.08+rng()*.32),.13,(j-1)*1.16+rng()*.35,j+sign+2)
    if(['dock','flag'].includes(kind))flag(landmark(g,sign*5,-d/2+1.86),sign*4.2,0,-d/2+1.86,'#ff4463',sign)
    if(kind==='start')flag(landmark(g,sign*3.7,-d/2+2),sign*4.74,0,-d/2+2,'#ff5142',-sign)
   }
  }else if(!special){
   for(const a of [-1,1])for(let j=0;j<3;j++)flower(piece,a*(w/2-.83),.12,j+1,j+i)
  }
  if(mobile){
   frames.push(t=>{
    g.position.x=p.x;g.visible=p.alive
    if(p.breakIn>0)g.position.x+=Math.sin(t*38)*.094
   })
  }
  g.userData.pad=p;feet.push(g)
 }
 // Solid star bricks; a contrasting bevel and a round stud on each face.
 const shape=new T.Shape()
 for(let i=0;i<10;i++){
  const r=i%2?.55:1.14,a=.5*Math.PI+i*Math.PI/5
  shape[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))
 }
 shape.closePath()
 const jewel=keep(new T.ExtrudeGeometry(shape,{depth:.32,bevelThickness:.106,bevelSize:.088,bevelSegments:2}))
 const goldMat=keep(new T.MeshPhongMaterial({color:gold,emissive:'#cf5c00',emissiveIntensity:.5,shininess:61,specular:'#ffefa4'}))
 const gleam=keep(new T.RingGeometry(.82,.9,26)),beam=keep(new T.MeshBasicMaterial({color:'#fff18a',side:T.DoubleSide}))
 for(const [n,item] of level.pickups.entries()){
  const parent=group(),token=group(parent),sparkle=batch(token,raw,glow),pad=s.pads[item.i]
  const radial=new T.Mesh(gleam,beam);radial.rotation.x=-Math.PI/2
  const mesh=new T.Mesh(jewel,goldMat);mesh.position.z=-.16
  token.add(mesh);parent.add(radial)
  const peg=batch(token,stud)
  peg(sunny,0,-.66,.29,1.63,1.32,1.63,Math.PI/2)
  peg(sunny,0,-.66,-.29,1.63,1.32,1.63,-Math.PI/2)
  for(const [x,y] of [[1.36,.74],[-1.3,-.6],[.66,-1.16]]){
   sparkle(white,x,y,0,.42,.1,.1);sparkle(white,x,y-.21,0,.1,.52,.1)
  }
  frames.push(t=>{
   parent.visible=pad.alive&&!s.found[n]&&Math.abs(pad.z-a.z)<62
   parent.position.set(pad.x+item.x,pad.y+.21,pad.z+item.z)
   token.position.y=2.21+.24*Math.sin(t*2.8+n)
   token.rotation.y=Math.sin(t*1.85+n)*.85
   token.rotation.z=Math.sin(t*2+n)*.18
   radial.scale.setScalar(.9+.16*Math.sin(t*3+n))
  })
 }
 // Star trail through the high launch and distant hoop cueing the next landing.
 for(const t of [.26,.52,.78]){
  const p=s.pads[7],q=s.pads[8],hoop=group(scene,p.x+(q.x-p.x)*t,p.y+1.66+(q.y-p.y)*t+33*t*(1-t),p.z-1+(q.z+2.3-p.z)*t)
  const side=batch(hoop,raw,glow)
  for(let i=0;i<32;i++){
   const a=i*TAU/32
   side(i%4===0?white:gold,Math.cos(a)*3.82,Math.sin(a)*3.82-.36,0,.28,.78,.52,0,0,a)
  }
  frames.push(t=>{hoop.visible=Math.abs(hoop.position.z-a.z)<69;hoop.rotation.z=t*.83})
 }
 const actor=A.actor(avatar)
 actor.scale.setScalar(.704);actor.traverse(m=>{m.castShadow=false})
 scene.add(actor)
 // Guests are visual only, so a slow connection cannot change a jump or
 // knock another person off a platform. Reuse the same renderer and rig.
 const guests=new Map(),anchor=V()
 let lastPeers
 function losePeer(id){
  const p=guests.get(id)
  p.label.remove();A.dispose(p.g);guests.delete(id)
 }
 function runners(dt,yaw){
  if(lastPeers!==s.racers){
   lastPeers=s.racers
   const visible=(s.racers||[]).filter(v=>Math.abs(v.z-a.z)<52)
    .sort((u,v)=>Math.abs(u.z-a.z)-Math.abs(v.z-a.z)).slice(0,4)
   for(const id of guests.keys())if(!visible.some(v=>v.id===id))losePeer(id)
   for(const q of visible){
    const style=JSON.stringify(q.avatar)
    let p=guests.get(q.id)
    if(p&&p.style!==style){losePeer(q.id);p=null}
    if(!p){
     const g=A.actor(q.avatar)
     g.scale.setScalar(.65);g.traverse(o=>o.castShadow=false);scene.add(g)
     const label=document.createElement('span')
     label.className='si-guest';label.hidden=true;host.querySelector('.si-hud').prepend(label)
     p={g,label,style,fresh:true};guests.set(q.id,p)
    }
    p.to=q
    const name=(q.won?'★ ':q.paused?'Ⅱ ':'')+q.name
    if(p.label.textContent!==name)p.label.textContent=name
   }
  }
  if(!guests.size)return
  const width=host.clientWidth,height=host.clientHeight
  camera.updateMatrixWorld()
  let side=0
  for(const p of guests.values()){
   const {to:q,g,label}=p,pad=s.pads[q.pad]
   // The ferry phases depend on each runner's own timer. Anchor a guest
   // to this screen's moving surface while they are standing on it.
   let x=pad?.motion?pad.x+q.offset:q.x,z=q.z
   if(pad&&q.pad===a.pad&&Math.hypot(x-a.x,z-a.z)<3.1){
    const direction=side%2?1:-1
    const gap=3.38*(1+Math.floor(side++/2))
    x=clamp(a.x+direction*gap,pad.x-pad.w/2+.64,pad.x+pad.w/2-.64)
    if(Math.abs(x-a.x)<2.3)x=clamp(a.x-direction*gap,pad.x-pad.w/2+.64,pad.x+pad.w/2-.64)
    z=clamp(a.z-.42,pad.z-pad.d/2+.42,pad.z+pad.d/2-.42)
   }
   const k=p.fresh||Math.hypot(g.position.x-x,g.position.z-z)>12?1:1-Math.exp(-dt*14)
   p.fresh=false
   g.position.lerp(anchor.set(x,q.y+.09,z),k)
   g.rotation.y+=Math.atan2(Math.sin(q.yaw-g.rotation.y),Math.cos(q.yaw-g.rotation.y))*k
   const dx=g.position.x-a.x,dz=g.position.z-a.z
   const behind=dx*Math.sin(yaw)+dz*Math.cos(yaw)
   const across=Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))
   g.visible=pad?.alive!==false&&!(behind>-.48&&behind<8.2&&across<2.42&&Math.abs(q.y-a.y)<4.2)
   if(!g.visible){label.hidden=true;continue}
   g.userData.pose(q.walking&&!q.paused,q.pad<0,dt,q.paused?'hello':null)
   anchor.copy(g.position);anchor.y+=4.17;anchor.project(camera)
   const offscreen=Math.abs(anchor.x)>.91||anchor.z>1||anchor.z<0||Math.abs(anchor.y)>.79||Math.abs(dz)>30
   if(label.hidden!==offscreen)label.hidden=offscreen
   if(!offscreen)label.style.transform='translate('+Math.round((anchor.x+1)*width/2)+'px,'+Math.round((1-anchor.y)*height/2)+'px) translate(-50%,-100%)'
  }
 }
 const shade=group(),footMat=keep(new T.MeshBasicMaterial({color:'#1d254d',transparent:true,opacity:.23,depthWrite:false}))
 const disc=new T.Mesh(keep(new T.CircleGeometry(1.33,32)),footMat)
 disc.rotation.x=-Math.PI/2;shade.add(disc)
 const pin=new T.Mesh(keep(new T.RingGeometry(.89,1.03,30)),keep(new T.MeshBasicMaterial({color:'#fffdef'})))
 pin.rotation.x=-Math.PI/2;pin.position.y=.008;shade.add(pin)
 const hasGhost=Array.isArray(record)&&record.length>3
 if(hasGhost){
  const ghost=group(),mat=keep(new T.MeshBasicMaterial({color:'#98fcff',transparent:true,opacity:.42,depthWrite:false}))
  const past=batch(ghost,box,mat)
  past(white,0,0,0,1.31,1.97,.9)
  past(white,0,1.97,0,2.08,1.75,1.47)
  for(const a of [-1,1])past(white,.93*a,.94,0,.49,1.09,.96)
  const marker=batch(ghost,raw,glow)
  marker('#69edf7',0,4.31,0,.43,.43,.43,.2,.41,.73)
  frames.push(()=>{
   const t=s.time*10,n=Math.floor(t)*3,f=t%1
   if(n+5>=record.length){ghost.visible=false;return}
   const v=j=>.05*((1-f)*record[n+j]+f*record[n+j+3])
   ghost.position.set(v(0),v(1),v(2))
   ghost.visible=s.started&&ghost.position.distanceTo(actor.position)>2.2
  })
 }
 const bursts=[],spark=new T.InstancedMesh(box,glow,96)
 spark.frustumCulled=false;spark.count=0
 scene.add(spark)
 function burst(count,colors,power){
  for(let i=0;i<count;i++){
   const angle=rng()*TAU,r=rng()*power+1
   bursts.push({color:pick(colors),x:s.a.x,y:s.a.y+1.6,z:s.a.z,vx:Math.cos(angle)*r,vy:rng()*6+3,vz:Math.sin(angle)*r,t:0,life:.43+rng()*.43})
   if(bursts.length>96)bursts.shift()
  }
 }
 function effects(dt){
  spark.count=0
  for(let i=bursts.length-1;i>=0;i--){
   const b=bursts[i]
   b.t+=dt
   if(b.t>b.life){bursts.splice(i,1);continue}
   b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;b.vy-=19*dt
   const k=.29*(1-b.t/b.life)
   matrix.position.set(b.x,b.y,b.z);matrix.rotation.set(i+b.t*6,b.t*4,b.t)
   matrix.scale.set(k,k*1.6,k);matrix.updateMatrix()
   spark.setMatrixAt(spark.count,matrix.matrix);spark.setColorAt(spark.count++,tint.set(b.color))
  }
  if(spark.count){spark.instanceMatrix.needsUpdate=true;spark.instanceColor.needsUpdate=true}
 }
 flush()
 let yaw=0,pitch=0,t=0,followY=0,wide=1,snap=true,focusX=0
 const a=s.a
 function frame(dt){
  t+=dt
  actor.position.set(a.x,a.y+.087,a.z);actor.rotation.y=a.yaw;actor.userData.pose(s.walking,a.pad<0,dt)
  const under=s.pads.find(p=>p.alive&&Math.abs(p.x-a.x)<p.w/2&&Math.abs(p.z-a.z)<p.d/2&&p.y<=a.y+.09)
  shade.visible=!!under
  if(under){
   shade.position.set(a.x,under.y+.19,a.z)
   shade.scale.setScalar(clamp(1-(a.y-under.y)*.09,.45,1));pin.visible=a.pad<0
  }
  if(Math.abs(shadowZ-a.z)>13)light(a.z)
  const ratio=clamp((1.18-wide)/.7,0,1)
  const h=a.pad<0&&!s.launched?Math.max(a.y,s.pads[s.checkpoint].y-.45):a.y
  const ease=1-Math.exp(-dt*(s.launched?10:a.pad<0?4:9))
  followY=snap?h:followY+(h-followY)*ease
  focusX=snap?a.x:focusX+(a.x-focusX)*(1-Math.exp(-dt*14));snap=false
  const radius=18.1+ratio*2.9,angle=.439+ratio*.122+pitch
  camera.position.set(focusX+Math.sin(yaw)*radius*Math.cos(angle),followY+2.31+radius*Math.sin(angle),a.z+Math.cos(yaw)*radius*Math.cos(angle))
  camera.lookAt(focusX-Math.sin(yaw)*4.51,followY+1.97+ratio*.57,a.z-Math.cos(yaw)*4.51)
  if(s.teamBridge&&!s.bridge)s.teamBridge.reveal=Math.min(4,s.teamBridge.reveal+dt*8)
  runners(dt,yaw)
  sky.position.copy(camera.position);stars.position.set(0,5,camera.position.z-10);clouds.position.set(0,0,a.z*.33)
  for(const fn of frames)fn(t)
  // Use smooth silhouettes nearby and cull tiny studs before they alias in the mist.
  for(const g of feet){
   const p=g.userData.pad
   if(!p)continue
   const gap=Math.abs(p.z-a.z)
   if(!p.alive||gap>78)g.visible=false
   else g.visible=!(camera.position.y<p.y+1.5&&Math.abs(camera.position.z-p.z)<p.d/2+2)
   if(!g.visible)continue
   for(const m of g.children){
    if(m.geometry===stud)m.visible=gap<26
    if(m.geometry===box||m.geometry===raw)m.geometry=gap<22?box:raw
   }
  }
  effects(dt)
 }
 return {
  resize(aspect){wide=aspect;camera.aspect=aspect;camera.fov=57+clamp((1-aspect)*21,0,14);camera.updateProjectionMatrix()},
  update:frame,draw(){renderer.render(scene,camera)},
  center(){yaw=pitch=0;snap=true},
  look(dx,dy){yaw-=dx*.0055;pitch=clamp(pitch+dy*.004,-.36,.58);return yaw},
  event(type){
   if(type==='fall'||type==='return'){yaw=pitch=0;snap=true}
   if(type==='star')burst(20,[gold,white,sunny],4)
   if(type==='checkpoint'||type==='built'||type==='win')burst(54,rainbow,6)
   if(type==='spring')burst(33,[red,gold,white],5)
  },
  dispose(){
   for(const id of guests.keys())losePeer(id)
   A.dispose(scene);scene.clear()
   sun.shadow.dispose()
   for(const g of own)g.dispose()
   pending.length=frames.length=bursts.length=0
   own.clear()
  }
 }
}
window.IslandArt={view}
})()
