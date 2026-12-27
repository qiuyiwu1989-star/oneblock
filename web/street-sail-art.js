// The sea is visual scenery. The sailboat always comes from SailCore.build, with no texture stand-ins.
;(function(){
'use strict'
const T=THREE,A=StreetArt,C=SailCore,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),tau=Math.PI*2
const V=(...v)=>new T.Vector3(...v)
function engine(host){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
 const canvas=renderer.domElement
 host.prepend(canvas)
 let width=0,height=0
 function resize(){
  const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight)
  if(w!==width||h!==height){
   width=w;height=h
   renderer.setPixelRatio(Math.min(2,devicePixelRatio||1,Math.sqrt(2150000/(w*h))))
   renderer.setSize(w,h,false)
  }
  return w/h
 }
 return {renderer,canvas,resize,dispose(){canvas.remove();renderer.dispose();renderer.forceContextLoss()}}
}
function lighting(scene){
 const sun=new T.DirectionalLight(0xffefd0,2.24),fill=new T.DirectionalLight(0xdaefff,.81)
 sun.position.set(-28,54,21);fill.position.set(15,9,-23)
 const ambient=new T.HemisphereLight(0xfff9f5,0xc3e0fa,1.79)
 scene.add(sun,fill,ambient)
 return {sun,fill,ambient}
}
function dock(host){
 const {renderer,canvas,resize,dispose}=engine(host),scene=new T.Scene()
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,180)
 lighting(scene);canvas.setAttribute('aria-label','拖动查看实际拼搭图纸')
 let model,height=10,yaw=.44,tilt=.26,drag=null,dead=false
 function draw(){
  if(!model||dead)return
  const aspect=resize(),size=Math.max(12.1/aspect,(height+10*Math.sin(tilt)+1.11)*1.035)
  camera.left=-size*aspect;camera.right=size*aspect;camera.top=size;camera.bottom=-size
  camera.position.set(60*Math.sin(yaw)*Math.cos(tilt),height+60*Math.sin(tilt),60*Math.cos(yaw)*Math.cos(tilt))
  camera.lookAt(0,height,0);camera.updateProjectionMatrix();renderer.render(scene,camera)
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  e.preventDefault();canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId}
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  yaw+=(drag.x-e.clientX)*.012;tilt=clamp(tilt+(e.clientY-drag.y)*.01,.025,1.2)
  drag.x=e.clientX;drag.y=e.clientY;draw()
 }
 canvas.onlostpointercapture=()=>{drag=null}
 const observer=new ResizeObserver(draw);observer.observe(host)
 return {load(kit){
  if(model)A.dispose(model)
  model=A.kit(kit.parts);scene.add(model);height=model.userData.max*.5;draw()
 },reset(){yaw=0;tilt=.12;draw()},dispose(){
  dead=true;observer.disconnect()
  if(model)A.dispose(model)
  scene.clear();dispose()
 }}
}
// Vertex waves in world units. Their phases also drive roll, heave, and the letter buoy.
const wave=(x,z,t)=>.24*Math.sin(.17*x+.068*z+1.35*t)+.16*Math.sin(.12*x-.225*z+1.8*t)+.07*Math.sin(.47*z-.18*x+1.12*t)
function ocean(scene,map,keep){
 const uniforms={
  t:{value:0},hull:{value:V()},forward:{value:new T.Vector2()},sunset:{value:0},
  atolls:{value:map.obstacles.map(o=>V(o.x,o.z,o.r))}
 }
 const sky=new T.Mesh(keep(new T.SphereGeometry(633,28,16)),keep(new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float sunset;varying vec3 dir;
   void main(){
    vec3 d=normalize(dir);float h=smoothstep(-.07,.49,d.y);
    vec3 horizon=mix(vec3(.76,.923,1.),vec3(1.,.758,.55),sunset);
    vec3 zenith=mix(vec3(.115,.53,.93),vec3(.27,.216,.63),sunset);
    vec3 col=mix(horizon,zenith,h);
    vec3 sun=normalize(vec3(-.32,.142-.066*sunset,-.956));
    float s=max(0.,dot(d,sun));
    col+=vec3(1.,.54,.25)*(.25*pow(s,21.)+.22*pow(s,350.));
    col=mix(col,vec3(1.,1.,.83),smoothstep(.9974,.9978,s));
    gl_FragColor=vec4(col,1.);
   }`
 })))
 const plane=keep(new T.PlaneGeometry(960,960,216,216))
 plane.rotateX(-Math.PI/2)
 const material=keep(new T.ShaderMaterial({
  uniforms,vertexShader:`uniform float t;uniform vec3 atolls[${map.obstacles.length}];
   varying vec3 loc;varying float coast;
   void main(){
    vec3 p=position;
    p.y=.24*sin(.17*p.x+.068*p.z+1.35*t)+.16*sin(.12*p.x-.225*p.z+1.8*t)+.07*sin(.47*p.z-.18*p.x+1.12*t);
    float f=500.;
    for(int i=0;i<${map.obstacles.length};i++)f=min(f,length(p.xz-atolls[i].xy)-atolls[i].z);
    coast=f;loc=p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`uniform float t;uniform float sunset;uniform vec3 hull;uniform vec2 forward;varying vec3 loc;varying float coast;
   void main(){
    vec3 v=normalize(cameraPosition-loc);
    vec2 p=loc.xz;
    float warp=1.82*sin(.076*p.x+.127*p.y+.25*t)+1.16*cos(.17*p.x-.089*p.y+.39*t);
    float a=sin(.28*p.x+.69*p.y+t*1.83+warp),b=sin(.91*p.x-.31*p.y+t*.96-.8*warp);
    float c=sin(2.53*p.y+.81*p.x-t*2.2+2.15*b)+.24*sin(4.74*p.x+4.*p.y+t*1.9);
    float chop=(a*.52+b*.27+c*.11+loc.y*.8);
    float wave=.5+.5*sin(.43*p.x+.74*p.y+a*.64+t*1.48);
    vec3 n=normalize(vec3(.057*b+.022*c,1.,.089*a+.036*c+.02*sin(3.*p.x+t)));
    float fresnel=pow(1.-clamp(dot(v,n),0.,1.),3.);
    float shallow=1.-smoothstep(3.,60.,coast+chop*3.);
    vec3 deep=mix(vec3(.02,.466,.78),vec3(.165,.235,.54),sunset);
    vec3 shoal=mix(vec3(.09,.857,.795),vec3(.30,.584,.736),sunset);
    vec3 sky=mix(vec3(.67,.923,1.),vec3(1.,.67,.49),sunset);
    vec3 col=mix(deep,shoal,.12+.65*shallow+.12*chop+.08*wave);
    col=mix(col,sky,.69*fresnel);
    float glint=dot(reflect(-v,n),normalize(vec3(-.32,.142-.066*sunset,-.956)));
    col+=vec3(1.,.94,.78)*(.42*pow(max(0.,glint),36.)+.74*pow(max(0.,glint),630.));
    float spark=smoothstep(1.28,1.55,a+.42*b+.24*c)*smoothstep(.38,.91,sin(.81*p.x+.67*p.y-t+warp));
    float bank=1.-smoothstep(.35,1.45,abs(coast+chop*1.54-.84));
    vec2 rel=p-hull.xy;
    float side=abs(dot(rel,vec2(-forward.y,forward.x)));
    float back=-dot(rel,forward);
    float spread=2.31+.24*back;
    float wake=(1.-smoothstep(.28,1.6,abs(side-spread+.54*a)))*smoothstep(-4.,3.,back)*(1.-smoothstep(6.,32.,back));
    float run=clamp(abs(hull.z)*.055,0.,1.);
    float ripple=.09*(1.-smoothstep(.04,.24,abs(a-b*.34)))*smoothstep(.52,.86,wave);
    float foam=clamp(bank*.67+spark*.53+ripple+wake*run*(.73+a*.15),0.,.88);
    col=mix(col,vec3(.93,1.,1.),foam);
    col*=1.-.26*(1.-smoothstep(.74,1.2,length(vec2(side/3.7,back/7.7))));
    float mist=smoothstep(123.,412.,length(cameraPosition-loc));
    gl_FragColor=vec4(mix(col,sky,mist),1.);
   }`
 }))
 scene.add(sky,new T.Mesh(plane,material))
 return (t,camera,a,sunset)=>{
  sky.position.copy(camera.position)
  uniforms.t.value=t;uniforms.hull.value.set(a.x,a.z,a.speed)
  uniforms.forward.value.set(Math.sin(a.heading),-Math.cos(a.heading))
  uniforms.sunset.value=sunset
 }
}
function sea(host,state,kit,avatar){
 const {renderer,canvas,resize,dispose}=engine(host),scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.25,701)
 const map=state.map,ship=state.ship,rng=C.random(map.seed),choice=values=>values[Math.floor(values.length*rng())]
 const own=new Set(),keep=m=>(own.add(m),m),frames=[],pending=[],lights=lighting(scene)
 const water=ocean(scene,map,keep)
 const box=keep(new T.BoxGeometry()),round=A.beveled(1,1,1),peg=keep(new T.CylinderGeometry(.265,.288,.192,10)),lit=keep(new T.MeshBasicMaterial())
 const obj=new T.Object3D(),color=new T.Color()
 scene.fog=new T.FogExp2(0xb7e7ff,.0042)
 canvas.setAttribute('aria-label','海湾航行，拖动环视，滚轮或双指缩放')
 function group(x=0,y=0,z=0,parent=scene){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
 }
 function batch(parent=scene,geo=box,mat=A.plastic){
  const pieces=[]
  pending.push({parent,geo,mat,pieces})
  return (tint,x,y,z,w=1,h=1,d=1,ry=0,rz=0,rx=0)=>{
   obj.position.set(x,y+h/2,z);obj.rotation.set(rx,ry,rz);obj.scale.set(w,h,d);obj.updateMatrix()
   pieces.push([tint,obj.matrix.clone()])
  }
 }
 function flush(){
  for(const {pieces,parent,geo,mat} of pending){
   if(!pieces.length)continue
   const m=new T.InstancedMesh(geo,mat,pieces.length)
   pieces.forEach(([c,matrix],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color.set(c))})
   parent.add(m)
  }
  pending.length=0
 }
 const white='#fffdf2',sand='#ffde91',red='#f64735',teal='#118278',blue='#1167ac',dark='#123958',seafoam='#6be9df',gold='#ffba14'
 const wood='#9d4f24',oak='#c57938',brown='#64371e',leaf='#38af52',pine='#08735a',lime='#99d947',rose='#ff7b97'
 const land=batch(),caps=batch(scene,round),beacon=batch(scene,box,lit),studs=batch(scene,peg)
 function island(atoll,green){
  const {x,z,r}=atoll
  for(const [dy,k,c,h] of [[-2,1,'#cd9454',3],[.88,.96,sand,1.5],[2.3,.82,green,1.94]]){
   const R=r*k
   for(let i=-5;i<5;i++){
    const v=(i+.5)*R/5,L=2*Math.round(Math.sqrt(R*R-v*v))
    land(c,x,dy,z+v,L,h,R/5+.015)
   }
  }
  for(let i=0;i<19;i++){
   const a=tau*(i+.5)/19,r0=(.64+rng()*.16)*r,s=1.27+rng()*1.34
   const u=x+Math.cos(a)*r0,v=z+Math.sin(a)*r0
   caps(choice([leaf,pine,lime]),u,4.13,v,s*1.32,s,s*1.32)
   if(i%3===0)caps(choice([rose,red,gold,white]),u,4.13+s,v,s*.6,.83,s*.6)
   else studs(lime,u,4.13+s-.47,v,2.36,1.86,2.36)
  }
  for(let i=0;i<10;i++){
   const a=tau*rng(),r0=r*(1.02+rng()*.04),s=1.47+rng()*2.66
   land(choice(['#c9967a','#fbcb83','#a5aba8']),x+Math.cos(a)*r0,-1,z+Math.sin(a)*r0,s*1.24,s,s*.8,a)
  }
 }
 function palm(x,z,k=1){
  const n=4+Math.floor(k*2)
  for(let j=0;j<n;j++)land(j%2?oak:wood,x+.4*j,4+j*1.49*k,z,1.38*k,1.5*k,1.35*k)
  const h=4+n*1.49*k,u=x+.4*(n-1)
  for(let j=0;j<7;j++){
   const a=j*tau/7
   for(let i=1;i<=3;i++){
    const d=i*1.87*k
    land([pine,leaf,lime][i-1],u+Math.cos(a)*d,h+[.63,.22,-.7][i-1]*k,z+Math.sin(a)*d,2.29*k,.99*k,(i===3?1.77:2.29)*k,-a,(2-i)*.26)
   }
  }
  for(const sign of [-1,1])caps(brown,u+sign*.86*k,h-k,z,1.18*k,1.22*k,1.22*k)
 }
 function house(x,z,roof,body,k=1){
  land(body,x,4,z,8*k,5.6*k,6*k)
  for(const sign of [-1,1]){
   land(wood,x,4,z+3.05*sign*k,1.91*k,3.89*k,.4)
   for(const v of [-1,1]){
    land(dark,x+v*2.67*k,5.82*k,z+3.09*sign*k,1.46*k,1.87*k,.33)
    beacon('#ffec96',x+v*2.67*k,6.03*k,z+3.25*sign*k,1.14*k,1.46*k,.23)
   }
  }
  for(let n=0;n<4;n++)land(roof,x,4+(5.61+1.13*n)*k,z,(9.6-2*n)*k,1.15*k,7.11*k)
  land(wood,x+2.51*k,4+6.2*k,z-1.67*k,k,3.47*k,k)
 }
 function markerTower(x,z){
  for(let j=0;j<6;j++){
   const w=10-j*.77
   land(j%2?white:red,x,4+j*3.83,z,w,3.84,w)
   if(j%2)land(dark,x,4.8+j*3.83,z+w*.5,1.22,2.1,.29)
  }
  land(dark,x,27,z,9,1.4,9)
  for(const a of [-1,1])for(const b of [-1,1])land(dark,x+2.8*a,28,z+2.8*b,.55,5,.55)
  beacon('#ffdb61',x,28,z,5,4.8,5)
  land(red,x,32.8,z,7.4,1.2,7.4);land(red,x,34,z,5,1.71,5);land(gold,x,35.65,z,2,2,2)
  const beam=group(x,30,z),pulse=batch(beam,box,lit)
  for(let i=0;i<4;i++)pulse('#fff5ac',5.2+i*2.9,-.41,0,2.31-i*.32,.72,.7)
  frames.push(t=>{beam.rotation.y=t*.72})
 }
 function mill(x,z){
  for(let j=0;j<5;j++)land(j%2?white:'#ffe5b2',x,4+j*3,z,10-j,3.05,10-j)
  for(let j=0;j<3;j++)land(red,x,19+j*1.66,z,9-3*j,1.7,9-3*j)
  const fan=group(x,15.5,z-6),blade=batch(fan,round)
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2
   blade(wood,5.2*Math.cos(a),5.2*Math.sin(a)-.27,0,10.4,.54,.65,0,a)
   blade(white,7.5*Math.cos(a),7.5*Math.sin(a)-1.11,-.26,6.1,2.22,.66,0,a)
   blade(red,9.95*Math.cos(a),9.95*Math.sin(a)-1.11,-.37,1.28,2.22,.7,0,a)
  }
  blade(gold,0,-1.06,-.73,2.12,2.12,1.42)
  frames.push(t=>{fan.rotation.z=t*.54})
 }
 function cherry(x,z,k){
  land(brown,x,4,z,2.2*k,7.1*k,2.2*k)
  for(let j=0;j<6;j++){
   const a=tau*j/6
   land(wood,x+1.56*k*Math.cos(a),4+4.5*k,z+1.56*k*Math.sin(a),4*k,1.3*k,1.4*k,-a,.42)
   const u=x+4.2*k*Math.cos(a),v=z+4.2*k*Math.sin(a),h=4+(5.75+j%2)*k
   caps(rose,u,h,v,5.77*k,3.06*k,5.1*k);caps('#ffbfd0',u,h+2.83*k,v,4.12*k,2.11*k,3.87*k)
  }
  caps('#fff1e1',x,4+10*k,z,7*k,3.42*k,7*k)
 }
 for(const o of map.obstacles){
  island(o,o.i===4?'#beda74':o.i===3?'#f5d75a':'#96d348')
  const {x,z,r,i}=o
  if(i===1){markerTower(x-3,z);house(x+9,z+4,teal,white,.95)}
  else if(i===2){
   // An arch with an open gap above the beach.
   for(const j of [-1,1]){
    land('#78879d',x+8*j,4,z,7,11,8)
    land('#9cade0',x+7*j,15,z,8,4,7);land('#d3d1dd',x+5*j,19,z,8,3,6)
   }
   land('#b2c1d4',x,21,z,11,2.8,6);land(lime,x,23.7,z,11.5,1,6.3)
   house(x-12,z+7,blue,white,.75)
  }else if(i===3){mill(x,z);house(x-12,z-5,red,white,.86)}
  else if(i===4){
   for(const j of [-1,1])cherry(x+j*10,z,1.31)
   cherry(x,z+9,1.7);house(x,z-7,red,white,1.13)
   caps(red,x+8,4,z-8,2.7,5,2.7);caps(white,x+8,7,z-8,2.95,.8,2.95)
  }else if(i===0){
   for(const j of [-1,0,1])house(x+j*10,z+(j===0?1:-4),[red,teal,blue][j+1],white,1.12)
  }else{
   for(const j of [-1,1])caps('#71949f',x+3*j,4,z+2*j,7,5+rng()*9,6)
  }
  if(i!==4)for(const j of [-1,1])palm(x+j*r*.48,z+j*r*.32,.8+rng()*.5)
  if(!o.pier)continue
  const len=C.distance(o,o.pier),a=C.bearing(o,o.pier)
  const dock=group(x,0,z),plank=batch(dock,round)
  dock.rotation.y=-a
  for(let j=r*.65;j<len-9;j+=1.56)plank(Math.floor(j)%2?oak:wood,0,2.96,-j,6,.7,1.5)
  for(let j=r*.65;j<len-9;j+=4.64)for(const k of [-1,1]){
   plank(brown,k*2.95,-.4,-j,.84,5.36,.84)
   plank(white,k*2.95,4.85,-j,.94,.42,.94)
  }
 }
 // A white calf surfaces off the reef and dives in a gentle arc.
 const calf=group(),whale=batch(calf,round)
 whale(white,0,-1.16,0,9,2.4,4.24);whale('#c4f0ff',0,1.04,0,7.8,1.54,3.92)
 whale(white,5,.11,0,2.54,1.32,2.49);whale(white,6.4,1.25,0,2.56,.81,5.61)
 for(const v of [-1,1]){
  whale(dark,-2.89,.48,v*2.15,.58,.68,.34)
  whale(white,.11,-.58,v*2.91,2.71,.74,2.21)
 }
 frames.push(t=>{
  const p=map.ports[2],a=t*.4
  calf.position.set(p.x-17+Math.sin(a)*13,-.7+Math.sin(t*1.06)*1.42,p.z+33+4*Math.cos(a))
  calf.rotation.set(.07,Math.PI+a,.22*Math.sin(t))
 })
 // Helical rows of distant islets, broken clouds, and a small flock.
 const distant=batch(scene,box,lit)
 for(let i=0;i<40;i++){
  const a=i*tau/40,r=270+rng()*108,x=r*Math.cos(a),z=r*Math.sin(a)
  const height=7+rng()*42
  land('#3c8c9d',x,-1,z,26,height*.63,19);land('#539c9e',x,height*.61,z,17,height*.27,15)
  land('#78b997',x,height*.87,z,10,height*.13,11);land('#5d9ea7',x+10,height*.26,z+4,12,height*.14,12)
 }
 for(let i=0;i<48;i++){
  const a=tau*i/48,r=186+rng()*182,x=r*Math.cos(a),z=r*Math.sin(a),h=22+rng()*48,k=1+rng()*1.7
  distant(white,x,h,z,32*k,3.5*k,13*k)
  distant(white,x-4*k,h+3.18*k,z,17*k,4.37*k,12*k);distant(white,x+8*k,h+3.18*k,z,9*k,3*k,10*k)
 }
 const flock=group(),bird=batch(flock,round)
 for(let i=0;i<8;i++)for(const sign of [-1,1])bird(white,i*5+sign*.81,i%3,i%4*3,1.8,.33,.84,0,sign*.28)
 frames.push(t=>{flock.position.set(-76+92*Math.cos(t*.11),24+Math.sin(t),-45+51*Math.sin(t*.12));flock.rotation.y=t*.16})
 // The same list of pieces as the dock preview, without the removable shoreline.
 const boat=group(),rig=A.kit(kit.vessel,true)
 rig.position.set(0,-3*.4,2);boat.add(rig)
 const sailor=A.actor(avatar)
 sailor.scale.setScalar(.58);sailor.position.set(-4.2,(kit.deck-3)*.4+.08,.13);sailor.rotation.y=1.17;boat.add(sailor)
 const parcel=group(-1.9,(kit.deck-3)*.4+.17,.38,boat),letter=batch(parcel,round)
 letter('#f6d087',0,0,0,1.45,1.14,1.46);letter(red,0,.91,0,1.52,.22,1.51)
 // A floating postal bottle or an animated harbour marker.
 const target=group(),bottle=group(0,0,0,target),glass=batch(bottle,round),spark=batch(bottle,box,lit)
 glass(teal,0,-.4,0,2.61,.81,2.61);glass(seafoam,0,.39,0,2.54,3.8,2.54)
 glass(teal,0,4.17,0,2.31,.68,2.31);glass(seafoam,0,4.81,0,1.3,.92,1.3);glass(wood,0,5.73,0,1.37,.95,1.37)
 for(const side of [-1,1]){
  glass(white,0,1.38,side*1.27,2.71,1.81,.14)
  glass(red,0,1.84,side*1.41,.66,.66,.26,0,.785)
 }
 for(let i=0;i<5;i++){
  const x=3.22*Math.cos(i*1.25),z=3.22*Math.sin(i*1.25),h=1.15+(i*3)%5
  spark(white,x,h,z,.96,.24,.24);spark(white,x,h-.38,z,.25,.98,.24)
 }
 const buoy=group(0,0,0,target),post=batch(buoy,round)
 post(red,0,-.27,0,3.15,1.53,3.15)
 post(white,0,1.2,0,2.51,1.44,2.51);post(gold,0,2.65,0,1.28,3.46,1.28)
 post(red,1.82,5.08,0,4.33,2.73,.36);post(white,1.7,5.88,.24,1.23,1.23,.26,0,.785)
 const rings=[]
 for(let i=0;i<2;i++){
  const g=group(),glint=batch(g,box,lit)
  for(let j=0;j<32;j++){
   const a=j*tau/32
   glint(i?white:gold,Math.sin(a)*6,0,Math.cos(a)*6,1.04,.15,.43,a)
  }
  rings.push(g)
 }
 // Glowing foam flecks trace the next stretch of the route.
 const trail=new T.InstancedMesh(round,lit,65)
 trail.frustumCulled=false;scene.add(trail)
 function path(t){
  const dest=state.target,a=C.bearing(ship,dest),n=Math.min(13,Math.floor((state.distance-10)/4.5))
  let count=0
  if(state.progress<9||state.waypoint||state.auto)for(let i=0;i<n;i++){
   const d=9+i*4.5,x=ship.x+Math.sin(a)*d,z=ship.z-Math.cos(a)*d
   const h=wave(x,z,t)
   const k=.29+.1*Math.sin(i-t*3)
   for(const j of [-1,0,1]){
    obj.position.set(x+j*.38*Math.cos(a)+Math.abs(j)*Math.sin(a)*-.36,h+.39,z+j*.38*Math.sin(a)+Math.abs(j)*Math.cos(a)*.36)
    obj.rotation.set(0,-a,.012)
    obj.scale.set(k,.18,k);obj.updateMatrix()
    trail.setMatrixAt(count,obj.matrix);trail.setColorAt(count++,color.set(j?white:gold))
   }
  }
  trail.count=count
  if(count){trail.instanceMatrix.needsUpdate=true;trail.instanceColor.needsUpdate=true}
 }
 flush()
 let orbit=host.clientWidth/host.clientHeight<.77?-.474:-.71,tilt=.31,zoom=1,heading=0,ratio=1,night=0,bright=true,clock=0,dead=false
 const projection=V()
 function update(dt){
  if(dead)return
  clock+=dt
  const t=clock,a=ship
  const aspect=resize()
  if(aspect!==ratio||!t){
   ratio=aspect;camera.aspect=aspect;camera.fov=50+clamp(.96-aspect,0,.59)*21;camera.updateProjectionMatrix()
  }
  const calm=clamp(Math.abs(a.speed)*.02,0,.4)
  boat.position.set(a.x,wave(a.x,a.z,t)*.72-.31,a.z)
  boat.rotation.order='YXZ'
  boat.rotation.y=Math.PI/2-a.heading
  boat.rotation.z=.019*Math.sin(t*1.81)+calm*.082
  boat.rotation.x=a.roll+.029*Math.cos(t*1.64)+calm*.041*Math.sin(t*5.6)
  sailor.userData.pose(false,false,dt);parcel.visible=state.progress%2===1&&state.progress<9
  const dest=state.target
  target.visible=state.progress<9||state.auto||!!state.waypoint
  target.position.set(dest.x,wave(dest.x,dest.z,t)+.45,dest.z)
  target.rotation.y=t*.52
  bottle.visible=!!dest.bottle;buoy.visible=!dest.bottle
  bottle.rotation.z=Math.sin(t*1.34)*.22
  for(const [j,ring] of rings.entries()){
   ring.visible=target.visible;ring.position.set(dest.x,target.position.y,dest.z)
   ring.scale.setScalar((dest.bottle?.86:1.48)+.13*Math.sin(t*1.86+j*2.77))
   ring.rotation.y=t*(j?.6:-.44)
  }
  for(const step of frames)step(t)
  path(t)
  night+=((bright?0:1)-night)*(1-Math.exp(-dt*4.75))
  scene.fog.color.setRGB(.49+.46*night,.79-.29*night,1-.55*night)
  lights.sun.color.setRGB(1,.87-night*.36,.62-night*.33)
  lights.ambient.intensity=1.79-.21*night
  heading+=C.angle(a.heading-heading)*(1-Math.exp(-dt*4.68))
  const view=heading+orbit,dist=(41+clamp(1-ratio,0,.61)*8.5)*zoom
  const look=.18*dist,centerY=7.45
  camera.position.set(a.x-Math.sin(view)*dist*Math.cos(tilt),centerY+Math.sin(tilt)*dist,a.z+Math.cos(view)*dist*Math.cos(tilt))
  camera.lookAt(a.x+Math.sin(view)*look,centerY+.48,a.z-Math.cos(view)*look)
  water(t,camera,a,night);renderer.render(scene,camera)
  projection.copy(target.position);projection.y+=9.4;projection.project(camera)
  return {x:(projection.x+1)/2,y:(1-projection.y)/2,visible:target.visible&&projection.z<1&&projection.z>-1,view}
 }
 return {canvas,update,
  look(dx,dy){orbit-=dx*.0062;tilt=clamp(tilt+dy*.0045,.08,1.12)},
  zoom(factor){zoom=clamp(zoom*factor,.46,1.75)},
  chase(){orbit=0;tilt=.55;zoom=1.16},
  side(){orbit=-1.3;tilt=.26;zoom=.76},
  sun(){bright=!bright;return bright},
  dispose(){
   if(dead)return
   dead=true;A.dispose(scene);scene.clear()
   for(const g of own)g.dispose()
   frames.length=0;own.clear();dispose()
  }}
}
window.SailArt={dock,sea}
})()
