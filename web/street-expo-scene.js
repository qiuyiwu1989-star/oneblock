// A walkable, three-bay glasshouse. The same physical parts and rig as the street,
// with independent lighting and a camera that keeps the selected exhibit in view.
;(function(){
'use strict'
const T=THREE,A=window.StreetArt
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const TAU=Math.PI*2,centres=[-11,0,11],deck=1.79,back=-2.2
function scene({host,player,choose,labels,paused}){
 const owned=new Set(),own=value=>{owned.add(value);return value}
 const canvas3D=new T.WebGLRenderer({alpha:false,antialias:true,powerPreference:'high-performance'})
 const world=new T.Scene(),camera=new T.PerspectiveCamera(44,1,1,140)
 const canvas=canvas3D.domElement
 host.append(canvas)
 canvas.setAttribute('aria-label','展厅。点地面走动，拖动转台查看作品。')
 world.background=new T.Color('#bce9f8')
 world.add(new T.HemisphereLight(0xfff9ec,0xc7e0e2,1.78))
 const sun=new T.DirectionalLight(0xffedcf,2.26),edge=new T.DirectionalLight(0xb2eeff,.85)
 sun.position.set(-15,24,14);edge.position.set(14,12,-11);world.add(sun,edge)
 const mat=own(new T.MeshPhongMaterial({shininess:34,specular:0x252423}))
 const boxGeo=own(new T.BoxGeometry()),drumGeo=own(new T.CylinderGeometry(1,1,1,48))
 const sphereGeo=own(new T.SphereGeometry(1,12,9)),batches=new Map()
 function add(g,c,x,y,z,w,h,d,rz=0,ry=0,rx=0){
  if(!batches.has(g))batches.set(g,[])
  batches.get(g).push({c,x,y,z,w,h,d,rx,ry,rz})
 }
 const block=(c,x,y,z,w,h,d,rz,ry,rx)=>add(boxGeo,c,x,y,z,w,h,d,rz,ry,rx)
 const disc=(c,x,y,z,r,h,d=r)=>add(drumGeo,c,x,y,z,r,h,d)
 const ellipse=(c,x,y,z,w,h,d,rz=0)=>add(sphereGeo,c,x,y,z,w,h,d,rz)
 function batch(){
  const color=new T.Color(),q=new T.Quaternion(),size=new T.Vector3(),pos=new T.Vector3(),m=new T.Matrix4(),e=new T.Euler()
  for(const [geometry,items] of batches){
   const mesh=own(new T.InstancedMesh(geometry,mat,items.length))
   items.forEach(({c,x,y,z,w,h,d,rx,ry,rz},i)=>{
    q.setFromEuler(e.set(rx,ry,rz));pos.set(x,y,z);size.set(w,h,d)
    mesh.setMatrixAt(i,m.compose(pos,q,size));mesh.setColorAt(i,color.set(c))
   })
   world.add(mesh)
  }
  batches.clear()
 }
 const teal='#23615f',deep='#18434b',brass='#e9ae53',cream='#fff2ce',mint='#a1d8bc',ivory='#fff7e4',coral='#d56a48'
 // A hand-drawn skyline behind the window mullions.
 const sky=document.createElement('canvas');sky.width=1536;sky.height=512
 const paint=sky.getContext('2d'),gradient=paint.createLinearGradient(0,0,0,512)
 gradient.addColorStop(0,'#4fa8e7');gradient.addColorStop(.62,'#b0ebf8');gradient.addColorStop(1,'#fff5cc')
 paint.fillStyle=gradient;paint.fillRect(0,0,1536,512)
 for(let i=0;i<14;i++){
  const x=(i*283)%1550,y=54+(i*211)%216,w=53+(i*37)%105
  paint.fillStyle='#ffffffb8'
  for(const [u,v,r] of [[0,0,.21],[.25,-.1,.29],[.54,-.17,.3],[.8,0,.19]]){
   paint.beginPath();paint.ellipse(x+u*w,y+v*w,r*w,r*w*.76,0,0,TAU);paint.fill()
  }
 }
 for(let row=0;row<3;row++){
  paint.fillStyle=['#9bd4df','#79b8cb','#65aead'][row]
  for(let i=0;i<80;i++){
   const y=326+row*35+41*Math.sin(row*1.3+i*.31)+22*Math.cos(i*.78+row*.9)
   paint.fillRect(i*20,y,21,512-y)
  }
 }
 const skyTex=own(new T.CanvasTexture(sky));skyTex.colorSpace=T.SRGBColorSpace
 const view=new T.Mesh(own(new T.PlaneGeometry(125,42)),own(new T.MeshBasicMaterial({map:skyTex})))
 view.position.set(0,13,-33);world.add(view)
 // Real arches cut out of the wall. One geometry for all three bays.
 const opening=new T.Shape()
 opening.moveTo(-5.5,0);opening.lineTo(5.5,0);opening.lineTo(5.5,24);opening.lineTo(-5.5,24);opening.closePath()
 const hole=new T.Path()
 hole.moveTo(-4.78,1.65);hole.lineTo(-4.78,9);hole.absarc(0,9,4.78,Math.PI,0,true);hole.lineTo(4.78,1.65);hole.closePath()
 opening.holes.push(hole)
 const surround=own(new T.ExtrudeGeometry(opening,{depth:.8,bevelEnabled:false,curveSegments:24}))
 function arc(x,r,w,z,c){
  const n=32
  for(let i=0;i<n;i++){
   const ang=(i+.5)*Math.PI/n
   block(c,x+Math.cos(ang)*r,9+Math.sin(ang)*r,z,w,r*Math.PI/n+.025,.3,ang)
  }
 }
 function flowerPot(x,z,scale){
  disc('#376f66',x,.02,z,1.55*scale,.035,1.12*scale)
  disc(coral,x,.9*scale,z,scale,1.8*scale)
  disc('#f6b354',x,1.68*scale,z,1.13*scale,.25*scale)
  for(let j=0;j<7;j++){
   const theta=TAU*j/7
   ellipse(j%2?'#4b9660':'#72b069',x+Math.cos(theta)*.66*scale,(2.55+(j%3)*.35)*scale,z+Math.sin(theta)*.58*scale,
    .48*scale,1.55*scale,.41*scale,-Math.cos(theta)*.57)
  }
  for(const d of [-1,1])ellipse(d===1?'#ef7647':'#ffd156',x+d*.56*scale,4.38*scale,z,.43*scale,.42*scale,.43*scale)
 }
 function lamp(x,y,z){
  disc(deep,x,(y+22)/2,z,.045,22-y)
  disc(brass,x,y+.67,z,.47,.24)
  ellipse('#ffe4a7',x,y-.08,z,.77,.85,.77)
  disc(brass,x,y-.82,z,.35,.14)
 }
 for(const x of centres){
  add(surround,teal,x,0,-10,1,1,1)
  arc(x,4.76,.22,-9.01,brass);arc(x,5.07,.19,-8.95,mint)
  for(const u of [-4.78,4.78])block(brass,x+u,5.35,-9,.22,7.4,.23)
  for(const u of [-3.25,-1.65,0,1.65,3.25])block(teal,x+u,5.25,-9.55,.12,7.65,.19)
  for(const h of [2.1,6.6,9])block(teal,x,h,-9.55,9.62,.16,.21)
  for(let j=1;j<8;j++){
   const t=Math.PI*j/8
   block(teal,x+Math.cos(t)*2.37,9+Math.sin(t)*2.37,-9.55,4.82,.13,.19,t)
  }
  arc(x,1.3,.17,-9.43,brass)
  block(deep,x,1,-9,11.1,1.9,.4)
  block(brass,x,1.86,-8.7,11.1,.22,.62)
  for(let k=-5;k<=5;k++)block(teal,x+k,.91,-8.7,.86,1.24,.19)
  block(brass,x,14.3,-8.7,1.04,1.04,.4,Math.PI/4)
  for(const side of [-1,1])lamp(x+side*3.72,11.95,-5.92)
 }
 for(const x of [-16.5,-5.5,5.5,16.5]){
  block(teal,x,10,-8.85,1.02,20,1.12)
  for(const h of [.4,1.98,8.95,9.38,14.82])block(brass,x,h,-8.81,1.31,.2,1.49)
  for(const u of [-.29,0,.29])block(mint,x+u,5.5,-8.24,.09,6.57,.15)
  block('#276460',x,12,-8.84,.72,4.82,1.33)
  for(let j=0;j<3;j++)block(brass,x,10.7+j*1.17,-8.11,.38,.38,.16,Math.PI/4)
  flowerPot(x,-6.77,Math.abs(x)>10?1.14:.9)
 }
 for(const side of [-1,1]){
  block(teal,21*side,10,-9.5,8,20,1)
  block(teal,19*side,10,-1,1,20,29)
  for(let j=0;j<4;j++){
   block(mint,18.45*side,6,-5+j*5,.21,10,3.7)
   block(brass,18.3*side,9.6,-5+j*5,.18,.13,3.88)
   lamp(17.4*side,10,-5+j*5)
  }
  flowerPot(16.65*side,2.8,.9)
 }
 for(const h of [14.8,15.9,19.7])block(brass,0,h,-8.9,40,.22,.95)
 // Inlaid walkway, studded brass plinths and low inner rail.
 block('#c7ad89',0,-.33,1,49,.55,32)
 for(let i=-8;i<=8;i++)for(let j=-4;j<7;j++){
  const shade=(i+j)%2===0?'#e8dec2':'#f1e7ce'
  block(shade,i*2.4,-.045,j*2.4,2.371,.09,2.371)
 }
 for(const z of [2.38,2.68,8.06,8.36])block(brass,0,.013,z,38,.024,.12)
 block('#418a7f',0,.012,5.36,38,.022,5.28)
 for(const z of [2.96,7.78])block('#a7d6b8',0,.035,z,38,.02,.13)
 for(let i=-10;i<=10;i++){
  block('#31796f',i*1.8,.032,5.4,1.18,.016,1.18,0,Math.PI/4)
  block('#75b39c',i*1.8,.046,5.4,.56,.016,.56,0,Math.PI/4)
 }
 for(const x of centres){
  disc('#b9ad91',x,.016,back+.2,4.81,.023,4.68)
  for(const [y,r,h,c] of [[.17,4.54,.28,deep],[.35,4.46,.1,brass],[.91,4.32,1.04,teal],[1.43,4.46,.16,brass],[1.62,4.5,.24,cream],[1.763,4.31,.05,ivory]])
   disc(c,x,y,back,r,h)
  for(let k=0;k<42;k++){
   const t=k*TAU/42
   block(k%3?mint:brass,x+4.32*Math.cos(t),.89,back+4.32*Math.sin(t),.11,.62,.15,0,-t)
  }
 }
 batch()
 const glowGeo=own(new T.RingGeometry(4.55,4.8,64)),glowMat=own(new T.MeshBasicMaterial({color:'#ffe381'}))
 const glow=new T.Mesh(glowGeo,glowMat);glow.rotation.x=-Math.PI/2;world.add(glow)
 const marker=new T.Mesh(own(new T.RingGeometry(.38,.52,24)),glowMat)
 marker.rotation.x=-Math.PI/2;marker.visible=false;world.add(marker)
 // Every movable object owns its instances, but the street's catalogue geometry stays shared.
 const people=new Map(),models=[null,null,null],anchors=new Map(),angles=[.28,.28,.28]
 const contact=own(new T.MeshBasicMaterial({color:'#1a3b40',transparent:true,opacity:.25,depthWrite:false}))
 const contactGeo=own(new T.CircleGeometry(1,28))
 function actor(avatar,x,z){
  const model=A.actor(avatar),shadow=new T.Mesh(contactGeo,contact)
  model.scale.setScalar(.68);model.position.set(x,.05,z)
  shadow.scale.set(1.69,.86,1);shadow.rotation.x=-Math.PI/2
  shadow.position.set(x,.063,z)
  world.add(model,shadow)
  return {model,shadow}
 }
 const hero=actor(player.avatar,-3.3,4.95)
 function updateActor(h,x,z,yaw,walk,dt){
  h.model.position.set(x,.05,z);h.model.rotation.y=yaw
  h.shadow.position.set(x,.063,z)
  h.model.userData.pose(walk,false,dt)
 }
 function setGuests(list){
  const seen=new Set()
  for(const u of list.slice(0,5)){
   seen.add(u.id)
   let h=people.get(u.id)
   if(!h){h=actor(u.avatar,u.x,u.z);people.set(u.id,h)}
   h.target=u
  }
  for(const [id,h] of people)if(!seen.has(id)){
   A.dispose(h.model);world.remove(h.shadow);people.delete(id)
  }
  dirty=true
 }
 const starGeo=new T.Shape()
 for(let j=0;j<10;j++){
  const a=Math.PI/2+j*Math.PI/5,r=j%2?.44:1
  if(j===0)starGeo.moveTo(r*Math.cos(a),r*Math.sin(a))
  else starGeo.lineTo(r*Math.cos(a),r*Math.sin(a))
 }
 starGeo.closePath()
 const star=new T.Mesh(own(new T.ExtrudeGeometry(starGeo,{depth:.14,bevelThickness:.055,bevelSize:.065,bevelSegments:2})),
  own(new T.MeshPhongMaterial({color:'#ffbd31',emissive:'#924711',shininess:50})))
 star.scale.setScalar(.72);world.add(star)
 const burst=own(new T.InstancedMesh(boxGeo,mat,27));burst.visible=false;world.add(burst)
 let fireworks=-1
 function celebrate(slot){
  const c=new T.Color()
  for(let i=0;i<burst.count;i++)burst.setColorAt(i,c.set([brass,coral,teal,cream][i%4]))
  burst.instanceColor.needsUpdate=true;burst.frustumCulled=false;burst.visible=true
  burst.position.set(centres[slot],8.65,back)
  fireworks=performance.now();dirty=true
 }
 const placeholder=own(new T.MeshPhongMaterial({color:'#e3aa4b',shininess:20}))
 function put(slot,entry){
  const old=models[slot]
  if(old&&old.userData.exhibit===entry?.id&&old.userData.revision===entry?.revision)return
  if(old)A.dispose(old)
  const group=entry?A.kit(entry.parts):new T.Group()
  if(entry)group.scale.setScalar(Math.min(.342,7.15/group.userData.max))
  else{
   for(const [w,h] of [[2,.57],[.57,2]]){
    const mesh=new T.Mesh(boxGeo,placeholder);mesh.scale.set(w,h,.4);mesh.position.y=1.65;group.add(mesh)
   }
  }
  group.userData.exhibit=entry?.id
  group.userData.revision=entry?.revision
  group.position.set(centres[slot],deck,back)
  angles[slot]=.28;group.rotation.y=angles[slot]
  models[slot]=group;world.add(group)
  dirty=true
 }
 function winner(slot){
  star.visible=slot>=0
  if(star.visible)star.position.set(centres[slot]+3.15,3.1,back+2.79)
  dirty=true
 }
 const keys=new Set(),raycaster=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0)
 const display=new T.Plane(new T.Vector3(0,0,1),-back)
 const aim=new T.Vector3(),targetHit=new T.Vector3()
 let w=1,h=1,touch=null,slot=1,destination=null,axisX=0,axisZ=0,zoom=1
 let dirty=true,disposed=false,raf=0,tickAt=0,moved=0,lookX=0,relax=0
 let x=-3.3,z=4.95,yaw=.32
 const pose=()=>({x,z,yaw})
 function refresh(){
  w=host.clientWidth||1;h=host.clientHeight||1
  canvas3D.setPixelRatio(Math.min(1.58,devicePixelRatio,Math.sqrt(1650000/(w*h))))
  canvas3D.setSize(w,h)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  dirty=true
 }
 function stop(){
  keys.clear();axisX=axisZ=0;destination=null;touch=null;marker.visible=false;dirty=true
 }
 function focus(index,walk=true,snap=false){
  slot=index
  if(walk){
   const u=centres[slot]+(slot===0?3.28:-3.28)
   if(snap){x=u;z=4.95;yaw=slot===0?-.47:.47;destination=null}
   else destination={x:u,z:4.95,show:false}
  }
  glow.position.set(centres[slot],.052,back)
  dirty=true
 }
 function navigate(u,v){
  destination={x:clamp(u,-15.7,15.7),z:clamp(v,2.95,8.1),show:true}
  marker.position.set(destination.x,.082,destination.z)
  dirty=true
 }
 function pick(e){
  const r=canvas.getBoundingClientRect()
  raycaster.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
  const point=raycaster.ray.intersectPlane(display,targetHit)
  if(point&&point.y>-.1&&point.y<10.8){
   const index=centres.findIndex(cx=>Math.abs(cx-point.x)<4.98)
   if(index>=0)return index
  }
  return -1
 }
 canvas.onpointerdown=e=>{
  if(touch||e.button!==0||paused())return
  canvas.setPointerCapture(e.pointerId)
  touch={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,hit:pick(e),drag:false}
 }
 canvas.onpointermove=e=>{
  if(!touch||touch.id!==e.pointerId){if(e.pointerType==='mouse')canvas.style.cursor=pick(e)>=0?'grab':'pointer';return}
  if(!touch.drag&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>5)touch.drag=true
  if(!touch.drag)return
  const index=touch.hit<0?slot:touch.hit
  angles[index]+=(e.clientX-touch.last)*.016
  canvas.style.cursor='grabbing';touch.last=e.clientX;dirty=true
 }
 canvas.onpointerup=e=>{
  if(touch?.id!==e.pointerId)return
  if(!touch.drag&&!paused()){
   const hit=pick(e)
   if(hit>=0)choose(hit,true)
   else if(raycaster.ray.intersectPlane(floor,targetHit))navigate(targetHit.x,targetHit.z)
  }
  touch=null;canvas.style.cursor='grab'
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{touch=null}
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom+e.deltaY*.00065,.78,1.22);dirty=true}
 function key(code,down){
  if(down)keys.add(code)
  else keys.delete(code)
  dirty=true
 }
 function axis(u,v){axisX=u;axisZ=v;dirty=true}
 function project(u,v,d){
  const a=aim.set(u,v,d).project(camera)
  return {x:(1+a.x)*w/2,y:(1-a.y)*h/2,visible:a.z>-1&&a.z<1&&Math.abs(a.x)<1&&Math.abs(a.y)<1}
 }
 function frame(time){
  if(disposed)return
  raf=requestAnimationFrame(frame)
  if(document.hidden||paused()){tickAt=time;return}
  const dt=Math.min(.08,Math.max(.001,(time-tickAt)/1000))
  if(time-tickAt<31)return
  if(!dirty&&!destination&&!keys.size&&!axisX&&!axisZ&&relax<time&&fireworks<0)return
  tickAt=time
  let u=axisX+(+keys.has('KeyD'))-(+keys.has('KeyA')),v=axisZ+(+keys.has('KeyS'))-(+keys.has('KeyW'))
  if(Math.hypot(u,v)>.05)destination=null
  if(destination){
   u=destination.x-x;v=destination.z-z
   if(Math.hypot(u,v)<.09){
    if(!destination.show)yaw=slot===0?-.47:.47
    destination=null;u=v=0
   }
  }
  marker.visible=!!destination?.show
  const distance=Math.hypot(u,v),walking=distance>.05
  if(walking){
   moved=time
   const step=Math.min(distance,(destination?10:8)*dt)
   x=clamp(x+u/distance*step,-15.7,15.7);z=clamp(z+v/distance*step,2.95,8.1)
   yaw=Math.atan2(u,v)
   if(!destination||destination.show){
    const closest=x<-5.5?0:x>5.5?2:1
    if(closest!==slot)choose(closest,false)
   }
  }
  if(time-moved<230)relax=Math.max(relax,time+80)
  updateActor(hero,x,z,yaw,walking,dt)
  dirty=false
  // Two friends often approach the same turntable by tapping it. Make room on
  // the opposite side when their destinations coincide, keeping each rig readable.
  const occupied=[[x,z]]
  for(const h of people.values()){
   const a=h.target,g=h.model.position
   let tx=a.x,tz=a.z
   if(occupied.some(([u,v])=>Math.hypot(tx-u,tz-v)<2.65)){
    const near=centres[clamp(Math.round(tx/11)+1,0,2)]
    for(const [offset,d] of [[tx<near?3.28:-3.28,4.95],[0,7.1],[3.9,8],[-3.9,8],[0,3]]){
     if(occupied.every(([u,v])=>Math.hypot(near+offset-u,d-v)>=2.65)){tx=near+offset;tz=d;break}
    }
   }
   occupied.push([tx,tz])
   const distance=Math.hypot(tx-g.x,tz-g.z)
   const step=distance>6?1:1-Math.exp(-dt*10)
   updateActor(h,g.x+(tx-g.x)*step,g.z+(tz-g.z)*step,a.yaw,distance>.12,dt)
   if(distance>.025){dirty=true;h.rest=time+220}
   if(h.rest>time)dirty=true
  }
  for(let i=0;i<3;i++)if(models[i])models[i].rotation.y=angles[i]
  const portrait=camera.aspect<.85,side=clamp((1.65-camera.aspect)/.8,0,1)
  const centre=centres[slot]
  const follow=portrait?clamp(x-centre,-6,6)*.14:0
  const wanted=centre*side+follow
  lookX+=(wanted-lookX)*(1-Math.exp(-dt*7))
  if(Math.abs(wanted-lookX)>.01)dirty=true
  const distanceZ=clamp(32.6-2.25*camera.aspect,22,31.7)*zoom
  camera.position.set(lookX+(portrait?.35:1.25),3.65+.275*distanceZ,distanceZ-2)
  camera.lookAt(lookX,portrait?2.85:3.65,back);camera.updateMatrixWorld()
  if(fireworks>=0){
   const age=(time-fireworks)/1000
   if(age>1.45){fireworks=-1;burst.visible=false}
   else{
    const transform=new T.Object3D()
    for(let i=0;i<burst.count;i++){
     const t=TAU*i/9,speed=1.65+i%5
     transform.position.set(Math.cos(t)*age*speed,age*(3+i%6)-6.1*age*age,Math.sin(t)*age*speed)
     transform.rotation.set(t+age*5,t*2+age*7,age*3)
     transform.scale.set(.25,.43,.12).multiplyScalar(1-age*.66)
     transform.updateMatrix();burst.setMatrixAt(i,transform.matrix)
    }
    burst.instanceMatrix.needsUpdate=true
   }
  }
  canvas3D.render(world,camera)
  anchors.clear()
  for(const [key,h] of people){
   const pt=h.model.position
   anchors.set(key,{name:h.target.name,...project(pt.x,4.7,pt.z)})
  }
  labels(models.map((g,i)=>project(centres[i],deck+Math.max(3.65,(g?.userData.max||3)*(g?.scale.y||1))+.86,back)),anchors)
 }
 function dispose(){
  disposed=true;cancelAnimationFrame(raf)
  window.removeEventListener('resize',refresh)
  for(const object of models)if(object)A.dispose(object)
  A.dispose(hero.model)
  for(const h of people.values())A.dispose(h.model)
  for(const x of owned)x.dispose()
  canvas3D.dispose();canvas3D.forceContextLoss();canvas.remove()
 }
 window.addEventListener('resize',refresh)
 refresh();focus(1,false);star.visible=false
 raf=requestAnimationFrame(frame)
 return {put,focus,winner,celebrate,key,axis,stop,pose,setGuests,refresh,dispose,
  rotate:direction=>{angles[slot]+=direction*Math.PI/4;dirty=true}}
}
window.streetExpoScene=scene
})()
