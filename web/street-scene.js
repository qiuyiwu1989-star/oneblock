function streetScene(host,player,plots,callbacks){
 'use strict'
 const T=THREE,A=StreetArt,V=(...v)=>new T.Vector3(...v)
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.14,400)
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 const canvas=renderer.domElement
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 const cpuOnly=debug&&/SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 const maxPixels=cpuOnly?1250000:2600000
 host.append(canvas)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 scene.background=new T.Color('#8cd6ff')
 scene.fog=new T.FogExp2('#b9e4fd',.0087)
 const sky=new T.Mesh(new T.SphereGeometry(320,36,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{zenith:{value:V(.20,.666,.985)},horizon:{value:V(.792,.941,.995)}},
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform vec3 zenith;uniform vec3 horizon;varying vec3 dir;void main(){float u=smoothstep(-.05,.48,normalize(dir).y);gl_FragColor=mix(vec4(horizon,1.),vec4(zenith,1.),u);}'
 }))
 scene.add(sky)
 const sun=new T.DirectionalLight(0xfff3dc,2.15)
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(cpuOnly?1024:2048)
 Object.assign(sun.shadow.camera,{near:2,far:150,left:-47,right:47,top:47,bottom:-47})
 sun.shadow.normalBias=.025;sun.shadow.bias=-.00023;sun.shadow.radius=2
 const hemi=new T.HemisphereLight(0xfffbf7,0xbbcbfc,1.73)
 scene.add(sun,sun.target,hemi)
 const fill=new T.DirectionalLight(0xe5f5ff,.84);fill.position.set(3,7,-9);scene.add(fill)
 let dirty=true,shadowX=-500
 const redraw=()=>{dirty=true}
 function shadow(x){
  sun.position.set(x-38,68,36);sun.target.position.set(x,0,4);shadowX=x
  renderer.shadowMap.needsUpdate=true;redraw()
 }
 const centers=plots.map(p=>p.cx)
 const left=Math.min(...centers)-8,right=Math.max(...centers)+8
 let compact=!!cpuOnly,region=null,world
 function loadScenery(reduced){
  const next=A.neighborhood(scene,left,right,region,reduced)
  world?.dispose()
  world=next
  renderer.shadowMap.needsUpdate=true
 }
 loadScenery(compact)
 const garden=streetGardenScene(scene,plots,redraw)
 const traffic=streetTraffic(scene,left,right,callbacks.garage)
 const helper=streetGuide(scene)
 helper.place(null)
 function district(at,side=0){
  stop();select(null);highlight();region=at.home?null:at
  loadScenery(compact)
  const a=world.atmosphere,U=sky.material.uniforms
  ambience.reset(a)
  function rgb(col,base){return col?V(...new T.Color(col).convertLinearToSRGB().toArray()):base}
  U.zenith.value.copy(rgb(a?.zenith,V(.2,.666,.985)))
  U.horizon.value.copy(rgb(a?.horizon,V(.792,.941,.995)))
  sun.color.set(a?.sun||0xfff3dc);fill.color.set(a?.fill||0xe5f5ff)
  scene.fog.color.set(a?.fog||0xb9e4fd)
  player.x=side>0?left-6:side<0?right+6:0
  player.z=15;velocity=0;heroY=player.y=.45;grounded=true;player.yaw=0
  plots.forEach(refresh);reset();shadow(player.x)
 }
 function approach(x){if(!inside&&!editing){stop();target={x,z:15};redraw()}}
 function border(){
  if(inside||editing)return 0
  if(player.x>=world.bounds[1]-.55)return 1
  return player.x<=world.bounds[0]+.55?-1:0
 }
 // Street coordinates and indoor coordinates live in different scenes. The same
 // rig walks through the door, but no interior meshes are added to a plot's BOM.
 let inside=null,returnView=null,route=[],starWanted=false,indoorsBird=false
 const roomCam=new T.OrthographicCamera(-30,30,20,-20,.1,450)
 const people=new T.Group(),buddies=streetBuddyScene(people),signs=streetShopSigns(scene,plots,redraw)
 scene.add(people)
 const roomPlane=new T.Plane(V(0,1,0),0)
 const souvenir=window.streetStar()
 const eyes=new T.PerspectiveCamera(64,1,.065,360)
 let view='table',eyeZoom=1,noted=false,glide=null,fromWindow=null
 function lens(){return view==='table'?roomCam:eyes}
 function markNote(v){noted=!!v;inside?.keepsakes.updateNote(noted);redraw()}
 function aimEyes(){
  angle=Math.atan2(player.x,player.z+11.4)
  pitch=-Math.atan2(2.06,Math.hypot(player.x,player.z+11.4))
  eyeZoom=1
 }
 function roomView(next){
  if(!inside||next===view)return
  stop();indoorsBird=false
  const old=view
  if(next==='window'&&old==='eyes')fromWindow={angle,pitch,eyeZoom}
  glide=old!=='table'&&next!=='table'&&!matchMedia('(prefers-reduced-motion: reduce)').matches?
   {t:performance.now(),pos:eyes.position.clone(),q:eyes.quaternion.clone(),fov:eyes.fov}:null
  view=next
  if(next==='window'){angle=.012;pitch=-.115;eyeZoom=.89}
  else if(next==='eyes'&&old==='window'&&fromWindow){({angle,pitch,eyeZoom}=fromWindow);fromWindow=null}
  else reset()
  if(view!=='table'){player.yaw=angle+Math.PI}
  renderer.shadowMap.needsUpdate=true;redraw()
 }
 function eyeCamera(t){
  const ar=host.clientWidth/host.clientHeight
  eyes.aspect=ar
  eyes.fov=clamp((ar<.88?79:61)*eyeZoom,32,96)
  if(view==='window')eyes.position.set(0,8.4,-10.6)
  else {
   const bob=player.walking&&!matchMedia('(prefers-reduced-motion: reduce)').matches?.055*Math.sin(t*11):0
   eyes.position.set(player.x,4.65+player.y+bob,player.z)
   player.yaw=angle+Math.PI
  }
  eyes.rotation.set(-pitch,angle,0,'YXZ')
  if(glide){
   const u=clamp((performance.now()-glide.t)/760,0,1),a=1-u*u*(3-2*u)
   eyes.position.lerp(glide.pos,a);eyes.quaternion.slerp(glide.q,a);eyes.fov+=(glide.fov-eyes.fov)*a
   if(u===1)glide=null
  }
  eyes.updateProjectionMatrix();eyes.updateMatrixWorld()
 }
 function roomPins(){
  if(!inside||view!=='eyes')return []
  const anchors=inside.keepsakes.targets.map(o=>[o.key,o.anchor,1.14])
  if(starWanted)anchors.push(['star',souvenir.root.position.toArray(),1.85])
  anchors.push(['window',[0,11,-13],0],['exit',[0,7,13],0])
  return anchors.map(([key,[x,y,z],dy])=>({key,...project(x,y+dy,z)})).filter(p=>p.visible)
 }
 function dropRoom(){
  inside.enclosure.dispose();inside.keepsakes.dispose();inside.kit.dispose()
 }
 function roomCamera(){
  const w=host.clientWidth,h=host.clientHeight,ar=w/h
  // In a narrow viewport the camera follows the walker. Preview furniture
  // with the room recentered in the unobstructed section of the viewport.
  const planning=document.body.classList.contains('planning')
  const side=planning&&(w>650||h<=540),tray=document.querySelector('#furniture')
  const offsetX=side?Math.min(w*.53,tray.offsetWidth+26):0,offsetY=planning&&!side?tray.offsetHeight+22:0
  const vw=w-offsetX,vh=h-offsetY
  const full=Math.min(vw/53,vh/41)
  const scale=(planning?full:Math.min(vw/Math.min(53,26+ar*17),vh/41))/distance
  const height=h/scale,track=planning?0:clamp(1-(height*ar-29)/24,0,1)
  const tx=clamp(player.x*track,-17,17),tz=player.z*track*.62
  const center=V(tx,8.25-2.65*track,tz)
  const cx=offsetX/(2*scale),cy=(planning?Math.min(34,h*.05)-offsetY*.5:0)/scale
  Object.assign(roomCam,{left:cx-height*ar/2,right:cx+height*ar/2,top:cy+height/2,bottom:cy-height/2})
  roomCam.updateProjectionMatrix()
  roomCam.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(97).add(center)
  roomCam.lookAt(center);roomCam.updateMatrixWorld()
 }
 function roomBlocked(x,z){
  const r=1.13
  return inside.kit.solids.some(([x0,x1,z0,z1,h])=>h>.45&&x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r)
 }
 let showroom=null
 function display(shop){
  if(!inside||showroom?.id===shop?.id&&showroom?.version===shop?.version)return
  const restore={angle,pitch,distance,indoorsBird}
  showroom=shop||null
  setRoom(inside.finish)
  ;({angle,pitch,distance,indoorsBird}=restore)
  if(view==='table')roomCamera()
 }
 function setRoom(finish){
  const stage=new T.Scene(),kit=streetInterior(stage,{...finish,lot:+finish.key,shop:showroom,building:plots[+finish.key].name})
  if(!inside){
   returnView={angle,pitch,distance,bird}
   player.room=finish.key;player.x=0;player.y=0;player.z=8;player.yaw=0
   velocity=0;grounded=true
   select(null)
  }else dropRoom()
  inside={scene:stage,kit,finish,enclosure:streetEnclosure(stage,finish.theme,+finish.key),keepsakes:streetKeepsakes(stage,{...finish,lot:+finish.key})}
  markNote(noted)
  stage.add(people,souvenir.root)
  stop()
  if(roomBlocked(player.x,player.z)){player.x=0;player.z=8}
  me.userData.patch.position.set(player.x,.12,player.z)
  if(view==='table'){reset();roomCamera()}
  renderer.shadowMap.needsUpdate=true;redraw()
 }
 function leaveRoom(lot){
  if(!inside)return
  scene.add(people);souvenir.root.removeFromParent()
  dropRoom();inside=null;showroom=null;player.room='';view='table';noted=false;glide=fromWindow=null
  teleport(lot)
  ;({angle,pitch,distance,bird}=returnView)
  returnView=null;heroY=player.y;redraw()
 }
 let portrait=null
 function streetCamera(s){
  if(inside||editing||portrait)return
  const old={angle,pitch,distance,bird,time:ambience.mode,season:ambience.season}
  stop();bird=false;select(null);portrait=s
  function update(focus=false){
   if(!portrait)return
   if(focus){
    distance=s.distance;pitch=s.pitch;angle=s.angle
   }
   ambience.time(s.time);ambience.effect(s.season);redraw()
  }
  update(true)
  function dispose(){
   if(!portrait)return
   portrait=null
   ;({angle,pitch,distance,bird}=old)
   ambience.time(old.time);ambience.effect(old.season)
   stop();redraw()
  }
  function shoot(){
   if(!portrait)return
   const ratio=renderer.getPixelRatio(),w=host.clientWidth,h=host.clientHeight
   const big=Math.max(ratio,Math.min(3,1920/Math.max(w,h),Math.sqrt(3200000/(w*h))))
   const copy=document.createElement('canvas')
   try{
    if(big>ratio)renderer.setPixelRatio(big)
    const now=performance.now()
    poseBuddies(now,.001);renderStreet(now,.001)
    copy.width=canvas.width;copy.height=canvas.height
    copy.getContext('2d').drawImage(canvas,0,0)
   }finally{
    if(big>ratio)renderer.setPixelRatio(ratio)
    redraw()
   }
   return copy
  }
  return {update,shoot,dispose}
 }
 function snapshot(){
  if(!inside)return
  me.rotation.y=player.yaw
  animateRoom(performance.now()/1000)
  const copy=document.createElement('canvas')
  copy.width=canvas.width;copy.height=canvas.height
  copy.getContext('2d').drawImage(canvas,0,0)
  return copy
 }
 // A one-stud navigation grid keeps tap-to-walk and the counter errand usable
 // when the table arrangement has changed. Check diagonal corners separately.
 function walkTo(x,z){
  if(!inside)return
  stop()
  const start={x:Math.round(player.x),z:Math.round(player.z)},queue=[start],seen=new Set([start.x+','+start.z])
  let best=start,score=Infinity
  for(let i=0;i<queue.length;i++){
   const q=queue[i],d=Math.hypot(q.x-x,q.z-z)
   if(d<score){score=d;best=q}
   if(score<.68)break
   for(const [a,b] of [[0,-1],[1,0],[-1,0],[0,1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const u=q.x+a,v=q.z+b,k=u+','+v
    if(Math.abs(u)>20||Math.abs(v)>13||seen.has(k)||roomBlocked(u,v))continue
    if(a*b&&(roomBlocked(u,q.z)||roomBlocked(q.x,v)))continue
    seen.add(k);queue.push({x:u,z:v,from:q})
   }
  }
  for(let q=best;q.from;q=q.from)route.unshift(q)
  target=route.shift()||null;redraw()
 }
 function setStar(visible){
  starWanted=visible;souvenir.root.visible=visible;redraw()
 }
 function animateRoom(t){
  const immersive=view!=='table'
  inside.enclosure.root.visible=immersive&&!inside.kit.enclosed
  if(immersive)eyeCamera(t)
  else roomCamera()
  me.visible=me.userData.patch.visible=!immersive
  inside.kit.tick?.(t,immersive,lens());inside.keepsakes.tick(t,immersive);souvenir.tick(t)
  renderer.render(inside.scene,lens())
 }
 let me,editing=null,angle=-.18,pitch=.21,distance=28,focus=V(),bird=false,heroY=.4
 const heroes=new Map(),objects=new Map(),distant=new Map(),shells=new Map(),pressed=new Set()
 const soft=new T.MeshPhongMaterial({shininess:0,transparent:true,depthWrite:false,opacity:.075})
 function actor(avatar,carry){
  const g=A.actor(avatar,carry)
  // Moving players use their own contact patch so the large static shadow atlas can stay cached.
  g.traverse(o=>o.castShadow=false)
  const patch=new T.Mesh(shadeGeo,shadeMat)
  patch.rotation.x=-Math.PI/2;people.add(patch);g.userData.patch=patch
  people.add(g);return g
 }
 const shadeGeo=new T.PlaneGeometry(5,3.9),tex=document.createElement('canvas')
 tex.width=tex.height=64
 const ctx=tex.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32)
 gradient.addColorStop(0,'#122448b8');gradient.addColorStop(.45,'#16213c6a');gradient.addColorStop(1,'#16356300')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
 const shadeMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(tex),transparent:true,depthWrite:false})
 const ambience=streetAmbience({scene,camera,sun,fill,hemi,sky,redraw,shadeGeo,shadeMat})
 const outing=streetOutingScene(people,ambience,stand,redraw)
 const gestures=new Map()
 function gesture(id,kind){
  if(!ambience.animated||editing||portrait)return
  gestures.set(id,{kind,queued:performance.now(),room:player.room||''})
  redraw()
 }
 function greet(t){
  for(const [id,cue] of gestures){
   const g=id==='self'?me:heroes.get(id)?.g
   if(!ambience.animated||editing||portrait||cue.room!==(player.room||'')||t-cue.queued>3600){gestures.delete(id);continue}
   // The post response can arrive before the actor's first position update.
   if(!g?.visible||view!=='table')continue
   cue.start??=t
   if(t-cue.start>=1840){gestures.delete(id);continue}
   g.userData.act(cue.kind,(t-cue.start)/1000)
  }
 }
 function removeActor(g){people.remove(g.userData.patch);A.dispose(g)}
 function costume(){if(me)removeActor(me);me=actor(player.avatar,player.carry);redraw()}
 function crowd(list){
  const seen=new Set()
  for(const user of list){
   const k=user.id,s=JSON.stringify([user.avatar,user.carry])
   seen.add(k)
   let other=heroes.get(k)
   if(other&&other.s!==s){removeActor(other.g);other=null}
   if(!other){
    const g=actor(user.avatar,user.carry);g.position.set(user.x,user.y,user.z)
    other={g,s,arriving:true};heroes.set(k,other)
   }
   if(other.target?.room!==user.room)other.g.position.set(user.x,user.y,user.z)
   other.target=user
  }
  for(const [key,h] of heroes)if(!seen.has(key)){removeActor(h.g);heroes.delete(key)}
  redraw()
 }
 costume()
 const marker=new T.Group()
 for(let u=0;u<4;u++){
  const g=new T.Mesh(new T.BoxGeometry(16.18,.14,.15),new T.MeshBasicMaterial({color:0xffc634}))
  g.position.set(Math.sin(u*Math.PI/2)*8.03,.52,Math.cos(u*Math.PI/2)*8.03)
  g.rotation.y=u*Math.PI/2;marker.add(g)
 }
 scene.add(marker);marker.visible=false
 const ghost=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0x2fcba4,transparent:true,opacity:.68,depthWrite:false}))
 ghost.renderOrder=3;scene.add(ghost);ghost.visible=false
 const edge=new T.LineSegments(new T.EdgesGeometry(ghost.geometry),new T.LineBasicMaterial({color:0xfffbda,depthTest:false}))
 edge.visible=false;edge.renderOrder=4;scene.add(edge)
 function highlight(part,valid){
  ghost.visible=edge.visible=!!(part&&editing)
  if(ghost.visible){
   const [w,d]=B.footprint(part),h=B.types[part.id].plates*.4
   ghost.scale.set(w+.04,h+.045,d+.04);edge.scale.copy(ghost.scale)
   ghost.position.set(editing.cx-8+part.x+w/2,part.y*.4+h/2,part.z-8+d/2);edge.position.copy(ghost.position)
   ghost.material.color.set(valid?0x0cca9a:0xf53926)
  }
  redraw()
 }
 function select(lot){marker.visible=!!lot;if(lot)marker.position.x=lot.cx;redraw()}
 // Reuse the final instanced model. The simulated delivery starts only
 // after a successful save and never edits the underlying parts.
 let animation
 function reveal(lot){
  if(animation)assemble(animation.t+2300)
  helper.celebrate(lot.cx)
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const group=objects.get(lot.key)
  animation={group,t:performance.now(),rows:group.children.map(m=>[m,m.instanceMatrix.array.slice()])}
  redraw()
 }
 function assemble(t){
  if(!animation)return
  const {group,t:start,rows}=animation
  const u=Math.min(1,Math.max(0,(t-start)/2200))
  for(const [m,a] of rows){
   const mtx=m.instanceMatrix.array
   for(let n=13;n<a.length;n+=16){
    const phase=clamp((u-.68*a[n]/(group.userData.max+.6)-.055*((n*31)%29)/29)/.24,0,1)
    const fall=1-phase
    mtx[n]=a[n]+fall*fall*33
    for(const k of [n-13,n-8,n-3])mtx[k]=a[k]*Math.min(1,phase*6)
   }
   m.instanceMatrix.needsUpdate=true
   // The initial in-flight positions can be entirely above the camera.
   // Invalidate the instance bounds used both for culling and for picking.
   m.boundingSphere=null
  }
  if(u===1||!group.parent){animation=null;renderer.shadowMap.needsUpdate=true}
  redraw()
 }
 function loadSurfaces(lot,g){
  const {simple,shell}=A.streetModels(lot.parts,g.userData)
  function attach(table,model){
   model.position.x=lot.cx;model.visible=false
   scene.add(model);table.set(lot.key,model)
  }
  attach(distant,simple)
  if(shell)attach(shells,shell)
 }
 function refresh(lot){
  for(const table of [objects,distant,shells]){
   const previous=table.get(lot.key)
   if(previous){A.dispose(previous);table.delete(lot.key)}
  }
  const g=A.kit(lot.parts)
  g.position.x=lot.cx
  g.children.forEach(m=>{m.userData.lot=lot})
  scene.add(g);objects.set(lot.key,g)
  shadow(editing?.cx??player.x)
  if(!inside&&stand(player.x,player.z).blocked)teleport(lot)
 }
 let velocity=0,grounded=true,target=null,axis=[0,0],trail=0
 plots.forEach(refresh)
 function near(x=player.x){return plots.reduce((a,b)=>Math.abs(a.cx-x)<Math.abs(b.cx-x)?a:b)}

 function stand(x,z){
  if(inside)return {floor:0,blocked:roomBlocked(x,z),ceiling:18}
  let floor=z>=21&&z<=27?.21:z>=8?.4:.035,blocked=false,ceiling=99
  function interval(base,top){
   if(top<=player.y+.64)floor=Math.max(floor,top)
   else if(base<player.y+5.32)blocked=true
   else ceiling=Math.min(ceiling,base-5.32)
  }
  const r=.82
  if(garden.blocked(x,z))interval(0,3.47)
  if(traffic.blocked(x,z))interval(0,3.66)
  for(let [l,u,b,t,h] of world.solids)if(x>l-r&&x<u+r&&z>b-r&&z<t+r)interval(0,h)
  if(z<8+r&&z>-8-r)for(const lot of plots){
   if(Math.abs(x-lot.cx)>8+r)continue
   const ps=objects.get(lot.key)?.userData.piles
   if(!ps)continue
   for(let i=Math.max(0,Math.floor(x-lot.cx+8-r));i<=Math.min(15,Math.floor(x-lot.cx+8+r));i++)
    for(let j=Math.max(0,Math.floor(z+8-r));j<=Math.min(15,Math.floor(z+8+r));j++)
     for(const [a,b] of ps[i+16*j])interval(a,b)
  }
  return {floor,blocked,ceiling}
 }
 function jump(){
  if(grounded&&!editing&&view!=='window'){velocity=16;grounded=false;redraw()}
 }
 const key=(k,down)=>{down?pressed.add(k):pressed.delete(k);if(down){target=null;route=[]}redraw()}
 function stop(){route=[];pressed.clear();axis=[0,0];target=null;player.walking=false;redraw()}
 function walk(dt){
  const held=(...keys)=>Number(keys.some(k=>pressed.has(k)))
  let dx=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+axis[0],dz=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+axis[1]
  let u=dx*Math.cos(angle)+dz*Math.sin(angle),v=-dx*Math.sin(angle)+dz*Math.cos(angle)
  if(target){u=target.x-player.x;v=target.z-player.z;if(Math.hypot(u,v)<.21){target=route.shift()||null;u=v=0}}
  if(view==='window'){u=v=0}
  const mag=Math.hypot(u,v),stride=dt*(held('ShiftLeft','ShiftRight')?19:view==='eyes'&&!target?8:10.5)
  const [l,r,b,t]=inside?[-20,20,-13,13]:world.bounds
  const x=player.x,z=player.z
  if(mag>.12){
   player.yaw=Math.atan2(u,v)
   const delta=Math.min(stride/mag,target?1:stride/Math.max(mag,1))
   const nx=clamp(x+u*delta,l,r),nz=clamp(z+v*delta,b,t)
   if(!stand(nx,z).blocked)player.x=nx
   if(!stand(player.x,nz).blocked)player.z=nz
   if(player.x===x&&player.z===z){target=null;route=[]}
  }
  player.walking=player.x!==x||player.z!==z
  const {floor,ceiling}=stand(player.x,player.z)
  velocity-=36*dt;player.y+=velocity*dt
  if(player.y>=ceiling){player.y=ceiling;velocity=0}
  grounded=player.y<=floor
  if(grounded){player.y=floor;velocity=0}
  heroY+=(player.y-heroY)*(1-Math.exp(-dt*8))
  me.userData.patch.position.set(player.x,floor+(inside?.14:.055),player.z)
  if(player.walking||mag||!grounded)trail=.35
  else trail=Math.max(0,trail-dt)
 }
 function teleport(lot){
  stop();player.x=lot.cx;player.z=15;player.y=.45;player.yaw=0;velocity=0
  ambience.reseat()
  if(!editing)reset()
  shadow(player.x)
 }
 function reset(){
  if(view==='eyes'){aimEyes();redraw();return}
  if(view==='window'){angle=.012;pitch=-.115;eyeZoom=.89;redraw();return}
  if(inside){angle=.195;pitch=.411;distance=1;indoorsBird=false;redraw();return}
  bird=false;angle=.205;pitch=.217;distance=40.5
  if(editing){
   const h=objects.get(editing.key).userData.max
   angle=.42;pitch=h<5?1.06:.58;distance=clamp(27+h*.8,27,85)
  }
  redraw()
 }
 function edit(lot){
  editing=lot;stop();select(lot);highlight();reset()
  shadow(lot?.cx??player.x)
 }
 function overview(){
  if(inside){if(view!=='table')roomView('table');if(indoorsBird)return reset();angle=0;pitch=1.28;distance=1.08;indoorsBird=true;redraw();return}
  if(bird)return reset()
  if(editing){angle=0;pitch=1.56;distance=26}
  else{angle=0;pitch=.94;distance=83;bird=true}
  redraw()
 }
 function scale(f){if(view!=='table'){eyeZoom=clamp(eyeZoom*f,.52,1.36);redraw();return}distance=inside?clamp(distance*f,.44,1.38):clamp(distance*f,editing?10:8,bird?170:100);redraw()}
 function project(x,y,z){
  const v=V(x,y,z).project(inside?lens():camera)
  return {x:(1+v.x)*host.clientWidth/2,y:(1-v.y)*host.clientHeight/2,visible:v.z>-1&&v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1}
 }
 function cameraFrame(){
  const ar=host.clientWidth/host.clientHeight
  const side=innerWidth>=850||innerHeight<=510&&innerWidth>innerHeight
  const offset=editing?clamp((side?innerWidth>=850?145:112:0)/host.clientWidth,0,.28):0
  camera.setViewOffset(host.clientWidth,host.clientHeight,offset*host.clientWidth,editing&&!side?Math.max(0,(document.querySelector('#palette').clientHeight-38)*.5):0,host.clientWidth,host.clientHeight)
  let d=distance
  if(editing){
   const h=objects.get(editing.key).userData.max
   focus.set(editing.cx,Math.max(.3,h*.43),0)
   d*=Math.max(side?1:host.clientHeight/Math.max(180,host.clientHeight-document.querySelector('#palette').clientHeight-64),1/ar,side?1.05/(ar*(1-2*offset)):1)
  }else if(bird){
   focus.set((centers[0]+Math.max(...centers)+Math.min(...centers))/2,4,4)
   d*=Math.max(1,1.85/ar)
  }else{
   focus.set(player.x,heroY+(portrait?portrait.height:Math.min(8.65,2.4+d*.165)),player.z)
   d*=portrait?.view==='group'?Math.max(1,.614/ar):Math.min(portrait?1.18:1.3,Math.max(1,1/ar))
  }
  camera.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(d).add(focus)
  camera.lookAt(focus);camera.updateMatrixWorld();sky.position.copy(camera.position)
  if(Math.abs(focus.x-shadowX)>11)shadow(focus.x)
  // Fade obstructing buildings. Keep the full physical model for movement and picking.
  world.land.visible=!editing;sky.visible=!editing
  scene.background.set(editing?0xd5eafb:(world.atmosphere?.horizon||0x8cd6ff))
  const eye=V(player.x,player.y+3,player.z),direction=camera.position.clone().sub(eye)
  const sight=new T.Ray(eye,direction.clone().normalize()),limitSq=direction.lengthSq()
  for(const lot of plots){
   const g=objects.get(lot.key),h=g.userData.max
   const fade=!bird&&!editing&&!portrait&&A.obstructs(g,sight,limitSq)
   // A translucent solid with many internal layers would hide the player.
   // Use its original, bevelled exterior for that one line of sight too.
   const adaptive=(compact||(fade&&lot.parts.length>=800))&&!editing&&!portrait&&animation?.group!==g
   if(adaptive&&lot.parts.length>=180&&!distant.has(lot.key))loadSurfaces(lot,g)
   const model=distant.get(lot.key),shell=shells.get(lot.key),material=fade?soft:ambience.material
   if(model){
    // Measure distance to the nearest point on the lot, not its centre.
    // Leave a margin between switches to avoid popping at the boundary.
    const c=camera.position
    const range=Math.hypot(Math.max(0,Math.abs(c.x-lot.cx)-8),Math.max(0,c.y-h),Math.max(0,Math.abs(c.z)-8))
    const cutoff=lot.parts.length>=800?38:54
    const far=adaptive&&!fade&&range>(model.visible?cutoff-6:cutoff)
    if(model.visible!==far)renderer.shadowMap.needsUpdate=true
    model.visible=far
    if(far)for(const o of model.children)o.material=ambience.material
   }
   if(shell){
    shell.visible=adaptive&&!model.visible
    if(shell.visible)for(const o of shell.children)o.material=material
   }
   g.visible=(!editing||editing===lot)&&!model?.visible&&!shell?.visible
   for(const o of g.children)o.material=material
  }
 }
 const cast=new T.Raycaster(),plane=new T.Plane(V(0,1,0),-.4)
 function pick(evt){
  const rect=canvas.getBoundingClientRect()
  cast.setFromCamera({x:(evt.clientX-rect.x)/rect.width*2-1,y:1-(evt.clientY-rect.y)/rect.height*2},inside?lens():camera)
  if(inside){
   const ground=cast.ray.intersectPlane(roomPlane,V())
   if(view==='window')return {}
   for(const q of inside.kit.displays)if(cast.ray.distanceToPoint(V(...q.anchor))<q.r+.78&&cast.intersectObject(q.model,true).length)return {store:q.id,item:q.i}
   let object,score=1
   for(const {key,anchor,size} of inside.keepsakes.targets){
    const d=cast.ray.distanceToPoint(V(...anchor))/size
    if(d<score){score=d;object=key}
   }
   const star=starWanted&&cast.ray.distanceToPoint(souvenir.root.position)<1.78
   if(!star&&!object&&inside.kit.hit?.(cast))return {object:'ritual'}
   if(!star&&!object&&view==='eyes'){
    const hit=cast.ray.intersectPlane(new T.Plane(V(0,0,1),13),V())
    if(hit&&Math.abs(hit.x)<9.5&&hit.y>5.2&&hit.y<17)object='window'
    const exit=cast.ray.intersectPlane(new T.Plane(V(0,0,1),-13),V())
    if(exit&&Math.abs(exit.x)<3.6&&exit.y<10&&exit.y>=0)object='exit'
   }
   return {ground,star,object}
  }
  if(!editing){
   if(buddies.pick(cast.ray))return {buddy:true}
   const bed=garden.pick(cast.ray)
   if(bed!=null)return {bed}
   const car=traffic.pick(cast)
   if(car)return {car}
   const store=signs.pick(cast)
   if(store)return {store}
   const resident=ambience.pick(cast.ray)
   if(resident!=null)return {resident}
   if(helper.prize.visible&&cast.intersectObject(helper.prize,true).length)return {collectible:true}
   if(helper.bot.visible&&cast.intersectObject(helper.bot,true).length)return {robot:true}
  }
  const set=editing?[objects.get(editing.key)]:[...objects.values()].filter(g=>g.children[0].material!==soft)
  const hit=cast.intersectObjects(set,true)[0],ground=cast.ray.intersectPlane(plane,V())
  if(!hit){
   if(!editing&&ground&&ground.z>=-8&&ground.z<=8&&Math.abs(near(ground.x).cx-ground.x)<8)return {lot:near(ground.x)}
   return {ground}
  }
  const {refs,lot}=hit.object.userData,p=refs[hit.instanceId]
  const [w,d]=B.footprint(p)
  return {lot,part:p,x:clamp(Math.floor(hit.point.x+8-lot.cx),p.x,p.x+w-1),z:clamp(Math.floor(hit.point.z+8),p.z,p.z+d-1)}
 }
 let drag,touches=new Map(),sep=0
 const spread=()=>{const [a,b]=touches.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)
  if(touches.size===2){sep=spread();drag=null;return}
  drag={x:e.clientX,y:e.clientY,pitch,angle}
 }
 canvas.onpointermove=e=>{
  if(touches.has(e.pointerId))touches.set(e.pointerId,e)
  if(touches.size>=2){let next=spread();if(next&&sep)scale(sep/next);sep=next;return}
  if(!drag){if(!portrait&&e.pointerType!=='touch')callbacks.hover(pick(e),e);return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(drag.moved||Math.hypot(dx,dy)>5){
   drag.moved=true;highlight();canvas.style.cursor='grabbing'
   if(view!=='table'){
    glide=null
    const freedom=view==='window'
    angle=freedom?clamp(drag.angle-dx*.0038,-.69,.69):drag.angle-dx*.0046
    pitch=clamp(drag.pitch+dy*.0043,freedom?-.63:-1.25,freedom?.29:1.2)
    redraw();return
   }
   angle=inside?clamp(drag.angle-dx*.005,-.77,.77):drag.angle-dx*.007;pitch=clamp(drag.pitch+dy*.006,inside?.2:.048,inside?1.38:1.565);redraw()
  }
 }
 canvas.onpointercancel=e=>{touches.delete(e.pointerId);drag=null}
 canvas.onpointerup=e=>{
  touches.delete(e.pointerId);canvas.style.cursor=''
  if(drag&&!drag.moved&&!portrait){
   const hit=pick(e)
   if(hit.store)callbacks.store(hit.store,hit.item)
   else if(inside){
    if(hit.object)callbacks.object(hit.object)
    else if(hit.star)callbacks.star()
    else if(hit.ground&&(view==='table'||Math.abs(hit.ground.x)<22&&Math.abs(hit.ground.z)<14))walkTo(hit.ground.x,hit.ground.z)
   }else if(hit.buddy)callbacks.buddy()
   else if(hit.bed!=null)callbacks.garden(hit.bed)
   else if(hit.car)callbacks.car()
   else if(hit.resident!=null)callbacks.resident(hit.resident)
   else if(hit.robot)callbacks.robot()
   else if(hit.collectible)callbacks.collectible()
   else if(editing||hit.lot)callbacks.choose(hit,e)
   else if(hit.ground){target=hit.ground;redraw()}
  }
  drag=null
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerleave=()=>{if(!drag)callbacks.hover({},null)}
 canvas.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(clamp(e.deltaY,-130,130)*.0018))},{passive:false})
 function resize(){
  const w=host.clientWidth,h=host.clientHeight
  renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,Math.sqrt(maxPixels/(w*h))))
  renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();redraw()
 }
 new ResizeObserver(resize).observe(host);resize();reset()
 let prev=performance.now(),paint=0
 function poseBuddies(t,sceneDt){
  outing.tick(sceneDt,player,angle,portrait,editing,!!inside,bird,view)
  const friends=[]
  for(const {g,target:u} of heroes.values())if(u.buddy&&g.visible)friends.push({...u,x:g.position.x,y:g.position.y,z:g.position.z})
  buddies.tick(t/1000,sceneDt,player,friends,{hidden:!!editing||inside&&view!=='table'||portrait&&!portrait.people,portrait:!!portrait,angle,pose:portrait?.pose,indoor:!!inside,
   shadow:(x,z)=>stand(x,z).floor,blocked:(x,z)=>inside&&(Math.abs(x)>20||Math.abs(z)>12)||stand(x,z).blocked})
 }
 // Guests enter at exactly the same point. Give coincident, stationary
 // figures a photo-friendly place on the pavement. Keep the authoritative
 // positions for navigation, traffic, rooms and all network messages.
 function guestSeat(p,seated){
  if(inside||bird||editing||player.walking||p.walking||p.z<10||p.z>20||p.y>1||player.y>1||
     Math.hypot(player.x-p.x,player.z-p.z)>=4.05)return p
  const c=Math.cos(angle),s=Math.sin(angle)
  const preferRight=(p.x-player.x)*c-(p.z-player.z)*s>1||
   ambience.residents.some(q=>q.travelling)
  const places=preferRight?[7.1,-4.8,-9,11.5]:[-4.8,7.1,-9,11.5]
  for(const d of places){
   const x=player.x+d*c,z=player.z-d*s
   if(x<world.bounds[0]||x>world.bounds[1]||z<10||z>19.9||Math.hypot(x-p.x,z-p.z)>11.6)continue
   const floor=stand(x,z)
   if(floor.blocked||floor.floor>.8||seated.some(q=>Math.hypot(x-q.x,z-q.z)<4.02))continue
   return {x,z,y:floor.floor}
  }
  return p
 }
 let slowFrames=0,lastWalk=0
 function renderStreet(t,sceneDt){
  // Leave hardware acceleration at full quality unless sustained movement
  // is visibly slow. Ignore pauses, first frames, snapshots and idle limits.
  if(!compact){
   const moving=player.walking&&!portrait&&!editing&&!bird&&!document.hidden
   if(moving&&lastWalk){
    const dt=t-lastWalk
    slowFrames=dt>65&&dt<1500?slowFrames+1:Math.max(0,slowFrames-2)
    if(slowFrames>=12)compact=true
   }else slowFrames=0
   lastWalk=moving?t:0
  }
  if(world.compact!==(compact&&!portrait))loadScenery(compact&&!portrait)
  if(portrait){
   me.rotation.y=portrait.look?angle:player.yaw
   me.visible=me.userData.patch.visible=portrait.people
   if(!portrait.people)for(const {g} of heroes.values())g.visible=g.userData.patch.visible=false
   me.userData.pose(false,false,.08,portrait.pose)
  }
  signs.tick(player,editing)
  garden.tick(t,!!editing,!!portrait)
  traffic.update(t,sceneDt,player,heroes,!!editing,!!portrait)
  helper.tick(t/1000,player,angle,editing,bird||portrait&&!portrait.people)
  ambience.tick(t/1000,player,sceneDt,editing,bird,{angle,portrait,heroes,stand,bot:helper.bot})
  cameraFrame();world.animate(t/1000,camera);assemble(t);renderer.render(scene,camera)
 }
 function frame(t){
  requestAnimationFrame(frame)
  if(document.body.classList.contains('island-open')||document.body.classList.contains('expo-open')||document.body.classList.contains('relay-open')||document.body.classList.contains('sail-open')||document.body.classList.contains('drive-open')){prev=t;return}
  const dt=clamp((t-prev)/1000,.001,.11);prev=t
  if(document.hidden||callbacks.paused()&&(!dirty||t-paint<600))return
  if(!editing&&!callbacks.paused()){
   const n=Math.ceil(dt/.02)||1
   for(let i=0;i<n;i++)walk(dt/n)
  }
  if(!dirty&&!trail&&(inside?t-paint<42:(editing||t-paint<(cpuOnly?285:heroes.size?41:ambience.animated?52:250))))return
  const sceneDt=clamp((t-paint)/1000,.001,.15)
  dirty=false;paint=t
  me.position.set(player.x,player.y,player.z);me.rotation.y=player.yaw
  me.visible=me.userData.patch.visible=!editing
  me.userData.pose(player.walking,!grounded,dt)
  const labels=[]
  const seated=[]
  for(const guest of heroes.values()){
   const {g,target:p}=guest
   g.visible=g.userData.patch.visible=!editing&&(p.room||'')===(player.room||'')
   const to=g.visible?guestSeat(p,seated):p
   if(g.visible)seated.push(to)
   g.position.lerp(V(to.x,to.y,to.z),guest.arriving?1:1-Math.exp(-sceneDt*14))
   guest.arriving=!g.visible;g.rotation.y=p.yaw
   g.userData.pose(p.walking,false,dt);g.userData.patch.position.set(g.position.x,inside?.14:.45,g.position.z)
  }
  if(gestures.size)greet(t)
  poseBuddies(t,sceneDt)
  if(inside)animateRoom(t/1000)
  else renderStreet(t,sceneDt)
  for(const {g,target:p} of heroes.values())if(g.visible)labels.push({id:p.id,name:p.name,...project(g.position.x,g.position.y+6.6,g.position.z)})
  callbacks.tick({labels,angle,bird,near:near(),project})
 }
 requestAnimationFrame(frame)
 const thumbs=new Map(Object.entries(window.StreetPreviews||{}))
 function preview(parts,avatar=false,flower=false){
  const id=avatar?JSON.stringify(parts):B.revision(parts)
  if(thumbs.has(id))return thumbs.get(id)
  const stage=new T.Scene(),dim=288,light=new T.DirectionalLight(0xfff2d3,2.36)
  light.position.set(-12,25,17)
  const g=flower?A.bouquet(parts.color):avatar?A.actor(parts):A.kit(parts)
  stage.add(g,light,new T.HemisphereLight(0xffffff,0xc3dcff,1.92))
  const h=flower?2.4:avatar?5.9:g.userData.max
  const cam=new T.OrthographicCamera(-1,1,1,-1,.1,160)
  cam.position.set(18,h*.55+(avatar?10:29),56);cam.lookAt(0,h/2,0)
  cam.updateMatrixWorld()
  const half=flower?2.12:avatar?3.5:Math.max(11,Math.sqrt(.78)*h*.5+5.6)
  cam.top=cam.right=half;cam.bottom=cam.left=-half;cam.updateProjectionMatrix()
  const rt=new T.WebGLRenderTarget(dim,dim,{samples:4,colorSpace:T.SRGBColorSpace})
  const image=document.createElement('canvas');image.width=image.height=dim
  const ctx=image.getContext('2d'),buf=new Uint8Array(dim*dim*4)
  renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,0);renderer.render(stage,cam)
  renderer.readRenderTargetPixels(rt,0,0,dim,dim,buf)
  renderer.setRenderTarget(null);rt.dispose();A.dispose(g)
  const im=ctx.createImageData(dim,dim)
  for(let i=0;i<dim;i++)im.data.set(buf.subarray(i*dim*4,(i+1)*dim*4),(dim-1-i)*dim*4)
  ctx.putImageData(im,0,0)
  if(thumbs.size>50)thumbs.delete(thumbs.keys().next().value)
  const url=image.toDataURL();thumbs.set(id,url)
  shadow(editing?.cx??player.x)
  return url
 }
 return {ritual:()=>inside?.kit.ritual?.(),gesture,outing,garden,signs,display,streetCamera,ambience,reveal,district,border,approach,helper,roomView,roomPins,markNote,get view(){return view},setRoom,leaveRoom,snapshot,walkTo,setStar,preview,key,stop,teleport,edit,refresh,select,highlight,scale,reset,overview,costume,crowd,jump,near,axis:(u,v)=>{axis=[u,v];target=null;route=[];redraw()},project}
}
