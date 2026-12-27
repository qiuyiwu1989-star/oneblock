// The world slides past a stationary train. All distances and camera motion
// derive from the timetable, not render FPS. Real kits number from the engine.
;(function(root){
'use strict'
const T=THREE,A=StreetArt,R=RailJourney
const V=(...v)=>new T.Vector3(...v),tau=Math.PI*2
const clip=(v,a,b)=>Math.min(b,Math.max(a,v))
const styles=[
 ['#7acbff','#ffecce','#28c5cf','#145d9b','#ffd798','#80c649','#2d9560','#cb4a3c','#fff1bb'],
 ['#b5d6fa','#ffe9d3','#5bbfe0','#245eaf','#ffe0ae','#9ccb70','#f0729f','#dc3357','#ffb7c8'],
 ['#60bdd9','#fcf2c8','#47c7b4','#127978','#f4c17e','#74ab51','#288466','#f4b049','#f8df82'],
 ['#96bbec','#ffdb99','#64c5ce','#26739f','#f6ab63','#a9b044','#ce5131','#ef7d1d','#ffd645'],
 ['#8bb9e4','#ffefe2','#84ddef','#4283bc','#a9cdee','#e6f2fa','#548599','#e06556','#ffffff'],
 ['#192054','#9664ae','#6f81c6','#1b2a69','#9574a0','#5377a0','#6658a3','#fa845a','#ffdd7a']
]
const vert='varying vec3 v;void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}'
const noise=`
 varying vec3 v;
 uniform vec3 topColor;
 uniform vec3 mist;
 uniform vec3 deep;
 uniform vec3 sea;
 uniform float skyTime;
 uniform float phase;
 uniform float night;
 float hash(vec2 n){return fract(sin(mod(dot(n,vec2(84.2,31.5)),6.2831))*9133.7);}
 float cloud(vec2 p){
  vec2 a=fract(p),q=floor(p);
  a=a*a*(3.0-2.0*a);
  return mix(mix(hash(q),hash(q+vec2(1,0)),a.x),mix(hash(q+vec2(0,1)),hash(q+1.),a.x),a.y);
 }
`
const sky=noise+`
 void main(){
  vec3 u=normalize(v-cameraPosition);
  float h=max(u.y+.07,0.);
  vec3 c=mix(mist,topColor,1.-exp(-h*4.85));
  float l=pow(max(0.,dot(u,normalize(vec3(-.285,.175,-1.)))),25.);
  c+=vec3(.93,.59,.21)*l*.39;
  vec2 uv=u.xz/(h+.09)*1.7;
  float cirrus=cloud(uv+vec2(skyTime*.012,0.))+.4*cloud(uv*3.);
  c=mix(c,vec3(1.,.98,.91),smoothstep(.9,1.42,cirrus)*(.56-.49*night)*smoothstep(.03,.18,h));
  vec2 k=u.xz*190.;
  c+=night*(1.-smoothstep(.02,.20,length(fract(k)-.5)))*smoothstep(.87,.975,hash(floor(k)));
  gl_FragColor=vec4(c,1.);
 }`
const water=noise+`
 void main(){
  vec2 p=v.xz;
  float depth=abs(v.z+2.)+.4*abs(sin((v.x+phase)*.26));
  vec2 uv=vec2(v.x+phase,v.z);
  float n=cloud(uv*vec2(.27,1.6)+skyTime*.43)+cloud(uv*vec2(.8,2.7)-skyTime*.52)*.48;
  float a=cloud(uv*.04);
  float f=clamp(.29+.45*a+.25*n-depth*.004,.04,.95);
  vec3 c=mix(deep,sea,f);
  c=mix(c,mist,smoothstep(60.,270.,distance(cameraPosition,v)));
  c+=vec3(1.,.94,.70)*smoothstep(1.16,1.4,n)*(.47+night*.27);
  c=mix(c,deep,.34*(1.-smoothstep(6.,14.,depth)));
  gl_FragColor=vec4(c,1.);
 }`
function streetTrainScene(el,select){
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const canvas=renderer.domElement
 el.append(canvas)
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 const cpu=!!ext&&/llvmpipe|swiftshader|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.36,680)
 const keep=new Set(),own=x=>(keep.add(x),x)
 const uni={topColor:{value:new T.Color()},mist:{value:new T.Color()},sea:{value:new T.Color()},deep:{value:new T.Color()},night:{value:0},phase:{value:0},skyTime:{value:0}}
 function surface(geo,shader){
  const mesh=new T.Mesh(own(geo),own(new T.ShaderMaterial({vertexShader:vert,fragmentShader:shader,uniforms:uni,side:T.DoubleSide})))
  mesh.frustumCulled=false;scene.add(mesh);return mesh
 }
 const dome=surface(new T.SphereGeometry(460,28,15),sky)
 const waterMesh=surface(new T.PlaneGeometry(1050,1050),water)
 waterMesh.rotation.x=-Math.PI/2;waterMesh.position.y=-9.5
 const sun=new T.DirectionalLight(0xffe6c1,2.24)
 const extent=57
 Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:.5,far:240})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(cpu?1024:2048,cpu?1024:2048);sun.castShadow=true
 sun.shadow.bias=-.00036;sun.shadow.normalBias=.055
 const ambient=new T.HemisphereLight(0xfffcff,0xb7ceff,1.73)
 const fill=new T.DirectionalLight(0xfffbee,.62);fill.position.set(-20,10,23)
 scene.add(sun,sun.target,ambient,fill)
 const plastic=own(new T.MeshPhongMaterial({shininess:43,specular:0x353332}))
 const matte=own(new T.MeshLambertMaterial())
 const glow=own(new T.MeshBasicMaterial())
 const lit=own(new T.MeshBasicMaterial({color:0xffef99}))
 const box=own(new T.BoxGeometry(1,1,1)),stud=own(new T.CylinderGeometry(.3,.3,.18,8))
 const round=A.beveled(1,1,1)
 const matrix=new T.Object3D(),tint=new T.Color()
 const group=(p=scene)=>{const g=new T.Group();p.add(g);return g}
 const clear=g=>{for(const c of g.children.slice())A.dispose(c);g.clear()}
 const forest=group(),land=group(),vehicle=group(),road=group(),steam=group(),skyItems=group()
 const surfaces=[],terrain=[]
 let w=0,h=0,view=0,focus=0,trip=null,palette=0,stamp='',trackStamp='',styleKey='',last=0,raf=0,disposed=false
 let t=0,phase=0,timeFrame=R.timing(0),won=0,moving=true,point,drag=null,touched=false,zoom=1,yaw=0,tilt=0,shot=false
 let cars=[],boards=[],hot=[],track=[],trees=[],plumes=[],masts=[],layers=[],rings=[],people=[]
 const goal=V(),eye=V()
 function batch(parent,mat=matte,bevel=false){
  const rows=[],dots=[]
  function b(c,x,bottom,z,width,height,depth,rz=0,ry=0,rx=0){
   rows.push({c,x,y:bottom+height/2,z,width,height,depth,rx,ry,rz})
  }
  function p(c,x,bottom,z,width,height,depth,dot=false){
   b(c,x,bottom,z,width-.024,height-.016,depth-.024)
   if(dot)for(let j=.5;j<width;j++)for(let k=.5;k<depth;k++)dots.push({c,x:x-width/2+j,y:bottom+height+.075,z:z-depth/2+k,width:1,height:1,depth:1})
  }
  function flush(items=rows,geom=bevel?round:box){
   if(!items.length)return
   const mesh=new T.InstancedMesh(geom,mat,items.length)
   mesh.castShadow=mesh.receiveShadow=mat!==glow
   let i=0
   for(const a of items){
    matrix.position.set(a.x,a.y,a.z);matrix.rotation.set(a.rx||0,a.ry||0,a.rz||0)
    matrix.scale.set(a.width,a.height,a.depth);matrix.updateMatrix()
    mesh.setColorAt(i,tint.set(typeof a.c==='number'?LIB.e.colors[a.c].hex:a.c));mesh.setMatrixAt(i++,matrix.matrix)
   }
   parent.add(mesh)
  }
  return {b,p,peg:(c,x,y,z)=>dots.push({c,x,y,z,width:1,height:1,depth:1}),end(){flush();flush(dots,stud)}}
 }
 // Draw a very long, repeating track as one instanced section, preserving
 // the real part seams. Exposed studs follow the last piece in each cell.
 function tracksFor(work){
  clear(road)
  const packed=work.track
  const tops=Array(256)
  for(const part of packed)B.cells(part,(x,z)=>{tops[x+16*z]=part})
  const {b,p,end,peg}=batch(road,plastic,true),n=cpu?9:13
  for(let j=-n;j<=n;j++){
   const x=j*16
   for(const brick of packed){
    const [d,l]=B.footprint(brick),spec=B.types[brick.id]
    p(brick.color,x+brick.x+d/2-8,brick.y*.4,brick.z+l/2-8,d,spec.plates*.4,l)
   }
   if(Math.abs(j)<=(cpu?4:7))for(let i=0;i<256;i++){
    const q=tops[i]
    if(!q||B.types[q.id].family==='Tile'||[3,4,9,10].includes(i>>4)&&q.y+B.types[q.id].plates===4)continue
    peg(q.color,x+(i%16)-7.5,.4*(q.y+B.types[q.id].plates)+.06,(i>>4)-7.5)
   }
   for(const z of [-7,7]){
    p('#364d62',x,-1.5,z,16,1.5,2)
    p('#d6c1a2',x,-2.1,z,16,.6,1.7)
    for(const dx of [-6,-2,2,6])p('#f4e1bb',x+dx,-1.3,z+(z>0?1:-1),3.88,.46,.48)
    for(const s of [-1,1])b('#af8361',x+s*3.4,-4.6,z,8,.77,1,s*.62)
   }
   p('#7e8d95',x,-10.3,0,4,8.3,15.25)
   p('#47637c',x,-3.7,0,6,1.6,15.55)
   p('#f1dbad',x,-8.7,0,4.5,.68,15.45)
  }
  end()
 }
 function building(work,x,y,z,size=1,angle=0){
  const g=A.kit(work.parts)
  g.position.set(x,y,z);g.scale.setScalar(size);g.rotation.y=angle
  land.add(g);return g
 }
 function landscape(style,station){
  clear(land);clear(forest);clear(skyItems)
  for(const v of surfaces)v.dispose()
  surfaces.length=0;terrain.length=0;trees=[];layers=[];masts=[];rings=[];people=[]
  const [heaven,air,aqua,blue,sand,grass,leaf,accent,tip]=styles[style]
  let seed=station.seed||99
  const pick=n=>Math.floor((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296*n)
  const night=style===5,snow=style===4
  for(const [i,value] of [heaven,air,aqua,blue].entries())uni[['topColor','mist','sea','deep'][i]].value.set(value).convertLinearToSRGB()
  uni.night.value=Number(night)
  scene.fog=new T.Fog(air,56,238)
  ambient.intensity=night?1.16:1.8;ambient.color.set(night?0xc9cbff:0xfffffb)
  sun.intensity=night?1.35:2.16;sun.color.set(night?0xffd7a9:0xffebcc)
  const foggy=night?'#9e93cd':snow?'#f1f8ff':'#a8d7dc'
  for(let layer=0;layer<3;layer++){
   const g=group(forest),z=-146+layer*42
   const {b,end}=batch(g)
   for(let i=0;i<46;i++){
    const x=(i-23)*13,h=8+pick(17)+(2-layer)*4,wide=12+pick(13),c=layer===0?foggy:layer===1?leaf:grass
    if(layer===2&&pick(9)>1||layer===1&&pick(9)>4)continue
    const off=z+pick(14)-14
    b(c,x,-13,off,wide,h,wide*.72)
    b(c,x,-12,off+5,wide*.82,h*.68,wide*.54)
    b(layer===2&&style!==4?leaf:c,x+1,h-13,off,wide*.8,6,wide*.54)
    b(snow||layer===0?'#f9f9ee':c,x-1,h-7,off,wide*.51,3,wide*.44)
   }
   end()
   g.traverse(m=>{m.castShadow=false;m.receiveShadow=false})
   layers.push([g,.13+.105*layer])
  }
  const island=batch(land,plastic,true),{p,b}=island
  function tree(x,y,z,ht,c){
   b('#81573d',x,y,z,1.4,ht*.8,1.4)
   const w=ht*.62
   for(let k=0;k<3;k++){
    const r=w*(1-k*.185)
    b(k===2&&snow?'#f4faff':c,x,y+ht*(.48+k*.18),z,r,ht*.21,r*.83)
   }
  }
  function hill(x,z,width,level){
   p(sand,x,-10,z,width,5,26);p('#92786c',x,-5,z,width-3,level+3,23)
   p(grass,x,level-2,z,width-1,2,24)
  }
  // Small excursions are on real land at this route's target. The display
  // uses its local landmark variant, not a scan of a player's saved designs.
  for(let ix=-1;ix<7;ix++){
   const x=ix*80+15,z=-37-pick(4)
   hill(x,z,61,0)
   for(let j=0;j<10;j++)tree(x-26+j*6,0,z-(j%2?5:1),7+pick(13),pick(5)?leaf:tip)
   for(const j of [-23,22])tree(x+j,0,z+6,10+pick(6),leaf)
   for(const side of [-1,1]){
    const c=[accent,tip,'#fb8750','#b7df88','#ffca54'][pick(5)]
    for(let a=0;a<10;a++)p(c,x+side*(8+pick(12)),0,z+9+pick(2),1,1.6+pick(3)*.4,1,a%3===0)
   }
   if(ix>=0&&ix<=4){
    const m=StreetLandmarks.build(style,(station.seed+ix)%6)
    building(m,x-5,.03,z+3,.72+pick(4)*.08)
    const shop=StreetArchitect.build({form:(ix+style)%5,style,seed:station.seed+ix,levels:1+ix%2,accent:(ix+style)%6,roof:ix%3})
    building({parts:shop},x+10,.02,z+3,.84)
   }
  }
  for(let i=-3;i<=13;i++){
   const x=i*32-5,z=23+pick(20)
   if(i%3===1)continue
   p(sand,x,-10,z,13,2,13);p(grass,x,-8,z,11,1.5,11)
   for(let j=0;j<3;j++)tree(x-4+j*3,-6.5,z-pick(6),7+pick(5),j===1?accent:leaf)
   p('#eee4d0',x+3,-7,z+5,4,1.6,3)
  }
  for(const x of [0,320]){
   const z=-17
   p(sand,x-8,-10,z,72,7,15)
   p('#6b8292',x-8,-3,z,72,2,17)
   p('#f5e0b7',x-8,-1,z,72,2.1,17)
   for(let j=-8;j<6;j++){
    p('#fc8441',x+j*5,.81,-8.8,3,.64,.82)
    p('#ffdb64',x+j*5+2.5,.81,-8.8,2,.64,.82)
   }
   for(let j=-2;j<2;j++){
    const ax=x-4+j*13
    for(let k of [-1,1]){
     p(15,ax,1.1,z+k*3,1,8.8,1);p(70,ax,1,z+k*3,1.48,1.5,1.48)
     p(accent,ax,8.6,z+k*3,2,1.2,1)
    }
    p(19,ax,9.6,z,1.6,1.4,11)
    p(accent,ax+6,10.8,z,13,.78,11)
    p(accent,ax+6,11.6,z,13,.75,7)
    p(tip,ax+6,12.3,z,13,.49,3)
   }
   for(let j=0;j<7;j++){
    const g=A.actor({...PhotoEngine.defaults,shirt:[4,1,19,29,320,2,71][j]})
    g.position.set(x-26+6*j,1.12,-11.2-pick(5));g.scale.setScalar(.91);land.add(g);people.push(g)
   }
   p(70,x+21,1.1,-12.7,1.36,9,1.36);p(70,x+31,1.1,-12.7,1.36,9,1.36)
   const sign=document.createElement('canvas');sign.width=560;sign.height=188
   const ctx=sign.getContext('2d')
   ctx.fillStyle='#164e49';ctx.fillRect(0,0,560,188)
   ctx.strokeStyle='#fff1ca';ctx.lineWidth=5;ctx.strokeRect(12,12,536,164)
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='750 76px -apple-system,"PingFang SC",sans-serif'
   ctx.fillStyle='#fff4d6';ctx.fillText(station.name,280,94,515)
   const texture=new T.CanvasTexture(sign);texture.colorSpace=T.SRGBColorSpace
   const plate=new T.Mesh(new T.PlaneGeometry(15,5),new T.MeshBasicMaterial({map:texture}))
   plate.position.set(x+26,9,-11.88);land.add(plate)
   surfaces.push(texture,plate.geometry,plate.material)
  }
  for(const [i,d] of R.beats.entries()){
   const x=R.timing(d).distance+7
   const z=-7
   const g=group(land),pole=batch(g,plastic,true)
   pole.p('#2a5160',0,1,0,1.6,12,1.6)
   for(let j=0;j<4;j++)pole.p(15,0,1+j*2,0,1.76,.8,1.76)
   pole.p('#283b52',0,11.8,0,6.8,7.2,2)
   pole.p('#f4b738',0,18.8,0,7.4,.7,2.6)
   for(let k=0;k<3;k++)pole.b('#ffe380',2*k-2,12.4,1.12,1.55,.58,.62)
   pole.end()
   g.position.set(x,0,z)
   const bulb=new T.Mesh(ownOnce('turn',()=>new T.CylinderGeometry(2.05,2.05,1.2,10).rotateX(Math.PI/2)),new T.MeshBasicMaterial({color:0xffdc49}))
   bulb.position.set(0,16,1.23);g.add(bulb);rings.push(bulb);surfaces.push(bulb.material)
  }
  island.end()
  // Cloud clusters, hot-air balloons and small sails do not enter the kit.
  const clouds=batch(skyItems,glow)
  for(let i=0;i<20;i++){
   const x=pick(450)-212,y=21+pick(33),z=pick(43)-115
   for(let j=0;j<4;j++)clouds.b(night?'#786aaf':'#fffeee',x+j*4,y+pick(5),z,10+pick(15),3+pick(6),9)
  }
  clouds.end()
  for(let i=0;i<4;i++){
   const g=group(skyItems),ball=batch(g,plastic,true)
   for(let k=-2;k<=2;k++){
    const d=10-Math.abs(k)*2
    for(let j=0;j<5;j++)ball.p(j%2?15:[accent,'#f59240','#fed366','#e5474f'][i],(j-2)*d/5,10+k*2,0,d/5,2,d)
   }
   ball.p(70,0,0,0,4,2,4)
   for(const a of [-1,1])ball.p(19,1.65*a,2,0,.3,4,.3)
   ball.end()
   g.position.set(-65+i*61,12+pick(12),-54-pick(20));masts.push([g,g.position.y])
  }
  for(let i=0;i<7;i++){
   const g=group(land),boat=batch(g,plastic,true)
   const hue=i%2?'#e34134':'#21b4bc'
   boat.p(70,0,-.64,0,8,1.32,4);boat.p(hue,0,.54,0,10,.64,4)
   boat.p(19,0,1,0,.45,8.4,.45)
   for(let j=1;j<=5;j++)boat.p(j===2?hue:15,2.4-j*.38,j*1.5,0,5-j*.8,1.46,.52)
   boat.end();g.position.set(i*70-24,-9,17+(i%2)*4);g.rotation.y=i*.19
   trees.push(g)
  }
 }
 const once={}
 function ownOnce(k,f){return once[k]||(once[k]=own(f()))}
 function consist(data){
  const next=data.works.map(v=>v.revision).join('/')
  if(next===stamp)return
  clear(vehicle);cars=[];hot=[]
  for(const [i,work] of data.works.entries()){
   const body=group(vehicle);cars.push(body)
   body.position.set(-16*i,0,0)
   const m=A.kit(work.vehicle,true)
   m.traverse(g=>{if(g.isInstancedMesh){g.material=plastic;hot.push(g);g.userData.rider=i}})
   body.add(m)
   if(i){
    const hook=new T.Mesh(box,matte)
    hook.position.set(8,4.55,-1);hook.scale.set(3.6,.61,1.25)
    body.add(hook)
   }else{
    const {chimney:c,lamp:l}=work
    const front=new T.Mesh(ownOnce('headlight',()=>new T.SphereGeometry(.88,10,8)),lit)
    front.position.set(l.x-8,l.y*.4,l.z-8);body.add(front)
    body.userData.smoke=V(c.x-8,c.y*.4,c.z-8)
   }
  }
  const signature=B.revision(data.works[0].track)
  if(signature!==trackStamp){tracksFor(data.works[0]);trackStamp=signature}
  stamp=next
 }
 const fumes=own(new T.MeshLambertMaterial({transparent:true,opacity:.8,depthWrite:false,color:'#fffdf1'}))
 for(let i=0;i<14;i++){
  const v=new T.Mesh(round,fumes)
  steam.add(v);plumes.push(v)
 }
 function resize(){
  if(disposed)return
  w=Math.max(1,el.clientWidth);h=Math.max(1,el.clientHeight)
  renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt((cpu?1200000:2650000)/(w*h)),2))
  renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();moving=true
 }
 function set(data,style,station){
  if(disposed)return
  consist(data)
  if(styleKey!==station.id||palette!==style){
   palette=style;styleKey=station.id;landscape(style,station)
  }
  trip=data;focus=Math.min(focus,data.works.length-1);moving=true
 }
 function lens(index,which=0){
  view=index;focus=clip(which,0,cars.length-1);zoom=1;yaw=0;tilt=0;moving=true
 }
 function flame(ms){won=ms||performance.now()}
 function render(ms,frame,marks=0,force=false){
  if(disposed||!trip)return
  if(!force&&!moving&&ms-last<(cpu?58:20))return
  const dt=last?clip((ms-last)*.001,0,.175):0
  t+=dt;last=ms;timeFrame=frame
  const distance=phase=frame.distance
  land.position.x=-phase;road.position.x=-(phase%16)-16*Math.floor((cars.length-1)/2)
  for(const [g,k] of layers)g.position.x=-distance*k
  skyItems.position.x=-distance*.21
  for(const [j,[g,y]] of masts.entries())g.position.y=y+Math.sin(t*.7+j)*1.6
  for(const [i,g] of trees.entries()){g.rotation.z=Math.sin(t*1.6+i)*.09;g.position.y=-9.14+Math.cos(t*2.2+i)*.24}
  for(const [i,g] of people.entries())g.userData.pose(false,false,dt,Math.sin(i*1.5+t*.66)>0?'hello':'')
  for(const [i,light] of rings.entries()){
   const on=frame.near===i,done=marks&(1<<i)
   light.material.color.set(done?'#79ffe2':on?'#fffcaa':'#e56235')
   light.scale.setScalar(on?1.2+Math.sin(t*14)*.09:1)
  }
  uni.skyTime.value=t;uni.phase.value=distance
  const speed=frame.speed/16
  for(const [i,g] of cars.entries())g.position.y=Math.sin((distance+i*4)*Math.PI/4)*speed*.046
  const boom=won?clip(1-(ms-won)/950,0,1):0
  const smoke=cars[0].userData.smoke
  for(const [i,p] of plumes.entries()){
   const n=(t*.43+i/plumes.length)%1
   p.position.set(smoke.x-n*(7+speed*12),smoke.y+1+13*n+Math.sin(n*4+t)*n*1.5,smoke.z+Math.sin(3*n+t)*n*2)
   p.scale.setScalar((.65+2.5*Math.sin(n*Math.PI))*(1+boom*.32))
   p.rotation.set(n*3,i*.36+t*.19,n*8)
  }
  const angle=clip((cam.aspect<.84?.8:.66)+yaw,-1.46,1.46)
  const orbit=clip(.228+tilt,.045,1.19),len=cars.length*16
  const half=view===1?Math.max(11,11/cam.aspect):view===2?Math.max(28,(len/2+7)/cam.aspect):Math.max(21.6,Math.min(35,22.6/cam.aspect))
  const s=half*zoom
  const centered=view===2?8-len/2:view===1?-16*focus:Math.max(8-len/2,cam.aspect<.78?-6:-12)
  const a=view===2?yaw*.36:angle,b=view===2?.45+tilt:orbit
  const range=s/Math.tan(cam.fov*Math.PI/360)
  const yawRad=view===3?1.46+Math.min(.8,Math.max(-.8,yaw)):a
  if(view===3){
   goal.set(39,4+tilt*15,Math.sin(yawRad-1.46)*28-1)
   eye.set(9.6,9.7,-1)
  }else{
   goal.set(centered,5.9+s*.091,-1)
   eye.set(goal.x+range*Math.cos(b)*Math.sin(a),goal.y+range*Math.sin(b),goal.z+range*Math.cos(a)*Math.cos(b))
  }
  if(!point){point=goal.clone();cam.position.copy(eye)}
  const step=force||reduced?1:1-Math.exp(-dt*10)
  point.lerp(goal,step);cam.position.lerp(eye,step);cam.lookAt(point)
  const yOffset=view===3?0:Math.max(0,Math.min(42,h*.05))
  cam.setViewOffset(w,h,0,yOffset,w,h)
  dome.position.copy(cam.position)
  const d=eye.distanceTo(goal)
  scene.fog.near=d+14;scene.fog.far=d+171
  sun.position.set(centered+34,72,34);sun.target.position.x=centered
  renderer.render(scene,cam)
  moving=false
 }
 function image(){
  if(disposed)return ''
  render(performance.now(),timeFrame,0,true)
  return canvas.toDataURL('image/jpeg',.94)
 }
 const hit=new T.Raycaster()
 const fingers=new Map()
 const span=()=>{const [a,b]=Array.from(fingers.values());return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
 function down(e){
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  drag={x:e.clientX,y:e.clientY,a:yaw,b:tilt,d:span(),s:zoom};touched=fingers.size>1
 }
 function move(e){
  if(!drag||!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.abs(dx)+Math.abs(dy)>5)touched=true
  if(fingers.size===2)zoom=clip(drag.s*drag.d/Math.max(span(),1),.62,2.5)
  else{yaw=drag.a-dx/w*2;tilt=clip(drag.b+dy/h*1.1,-.16,.75)}
  moving=true
 }
 function up(e){
  fingers.delete(e.pointerId)
  if(!touched&&drag&&e.type==='pointerup'){
   const rect=canvas.getBoundingClientRect()
   hit.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},cam)
   const m=hit.intersectObjects(hot,false)[0]
   if(m)select(m.object.userData.rider)
  }
  drag=null
 }
 function wheel(e){e.preventDefault();zoom=clip(zoom*Math.exp(e.deltaY*.001),.62,2.5);moving=true}
 const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,wheel}
 for(const [n,fn] of Object.entries(events))canvas.addEventListener(n,fn,{passive:false})
 const ro=new ResizeObserver(resize);ro.observe(el);resize()
 function dispose(){
  disposed=true;ro.disconnect()
  for(const [n,fn] of Object.entries(events))canvas.removeEventListener(n,fn)
  A.dispose(scene)
  for(const x of [...surfaces,...keep])x.dispose()
  sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()
 }
 return {set,lens,render,image,flame,dispose}
}
root.streetTrainScene=streetTrainScene
})(globalThis)
