// High and low flight share the same physical postcard as the atlas. The
// browser only builds the next ring of islands on crossing a district edge.
;(function(root){
'use strict'
const T=THREE,F=SkyRoute,D=F.D,V=(...p)=>new T.Vector3(...p),C=PocketAtlas,W=StreetWorld
const palette=c=>LIB.e.colors[c].hex
const vert='varying vec3 p; void main(){ vec4 a=modelMatrix*vec4(position,1.); p=a.xyz; gl_Position=projectionMatrix*viewMatrix*a; }'
const common=`
varying vec3 p;
uniform float t;
uniform vec3 horizon;
uniform vec3 zenith;
uniform float evening;
float dice(vec2 u){return fract(sin(mod(dot(mod(u,2048.),vec2(24.165,41.33)),6.283185))*4319.64);}
float noise(vec2 uv){
 vec2 i=floor(uv),f=fract(uv); f=f*f*(3.-2.*f);
 return mix(mix(dice(i),dice(i+vec2(1,0)),f.x),mix(dice(i+vec2(0,1)),dice(i+1.),f.x),f.y);
}
`
const sky=common+`
void main(){
 vec3 dir=normalize(p-cameraPosition);
 float h=max(0.,dir.y);
 vec3 sun=normalize(vec3(.79,.24-.09*evening,-.61));
 float s=max(0.,dot(dir,sun))*smoothstep(0.,.084,h);
 vec3 col=mix(horizon,zenith,1.-exp(-5.*h));
 col+=vec3(1.,.79,.45)*(.7*pow(s,77.)+.42*pow(s,8.)+.6*smoothstep(.997,.998,s));
 vec2 pos=dir.xz/(max(.006,dir.y+.06));
 float mist=noise(pos*.85+vec2(t*.012,t*.008))+.28*noise(pos*2.02-t*.009);
 col=mix(col,vec3(1.,1.-evening*.29,1.-evening*.38),smoothstep(.71,1.,mist)*smoothstep(.0,.12,h)*.7);
 gl_FragColor=vec4(col,1.);
}`
const water=common+`
uniform vec2 track;
uniform vec2 lo;
uniform vec2 hi;
void main(){
 vec2 uv=p.xz;
 vec2 w=(uv+track)*vec2(.25,.625);
 float a=noise(w+vec2(t*.56,.2*t))+.48*noise(w*1.5-t*.62);
 float b=noise((uv+track)*.0625-vec2(.1*t,.08*t));
 float m=noise((uv+track)*.01388888889);
 vec2 d=mod(uv+72.,144.)-72.;
 vec2 tile=uv-d;
 float ground=step(lo.x,tile.x)*step(lo.y,tile.y)*step(tile.x,hi.x)*step(tile.y,hi.y);
 vec2 q=abs(d)-vec2(18.);
 float edge=length(max(q,0.))+2.*b+.63*a;
 float shallow=1.-smoothstep(2.,21.,edge);
 float foam=(1.-smoothstep(4.,13.,edge))*smoothstep(.47,.55,sin(edge*2.-t*1.8+4.*b))*smoothstep(.41,.99,a);
 vec3 col=mix(vec3(.027,.45,.715),vec3(.04,.756,.831),.73*m+.37*b);
 col=mix(col,vec3(.38,.934,.843),shallow*.9*ground);
 col+=vec3(.045,.067,.093)*(a+b-.74)+foam*.59*ground;
 col=mix(col,vec3(.13,.26,.52)+.49*col,evening*.94);
 col+=smoothstep(1.22,1.42,a+.1*b)*.64;
 vec3 ray=normalize(p-cameraPosition);
 float sun=pow(max(0.,dot(normalize(ray.xz),normalize(vec2(.79,-.61)))),24.);
 float h=length(cameraPosition-p);
 col+=vec3(1.,.80,.43)*sun*(.28+.38*evening)*smoothstep(50.,210.,h)*(.2+a);
 col=mix(col,horizon,smoothstep(77.,473.,h));
 gl_FragColor=vec4(col,1.);
}`
let renderer
function scene(el,lookup){
 if(!renderer)renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 const r=renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 const cpu=ext&&/SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 const s=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.22,1250),canvas=r.domElement
 el.prepend(canvas)
 const mem=new Set(),keep=o=>(mem.add(o),o)
 const box=keep(new T.BoxGeometry()),pin=keep(new T.CylinderGeometry(.307,.307,.182,cpu?6:8))
 const flat=color=>keep(new T.MeshBasicMaterial({color})),shiny=color=>keep(new T.MeshPhongMaterial({color,shininess:31,specular:0x303031}))
 function mesh(geometry,material,parent=s){
  const obj=new T.Mesh(geometry,material);parent.add(obj);return obj
 }
 const u={horizon:{value:V()},zenith:{value:V()},evening:{value:0},track:{value:new T.Vector2()},lo:{value:new T.Vector2()},hi:{value:new T.Vector2()},t:{value:0}}
 const bg=mesh(keep(new T.SphereGeometry(880,24,15)),keep(new T.ShaderMaterial({vertexShader:vert,fragmentShader:sky,uniforms:u,side:T.BackSide,depthWrite:false})))
 bg.renderOrder=-999
 const sea=mesh(keep(new T.PlaneGeometry(1520,1520)),keep(new T.ShaderMaterial({vertexShader:vert,fragmentShader:water,uniforms:u})))
 sea.rotation.x=-Math.PI/2
 const hemi=new T.HemisphereLight(0xfffff1,0xc2e8ff,1.63)
 const sun=new T.DirectionalLight(0xfff1db,2.18),rim=new T.DirectionalLight(0xfff3d2,1.18)
 sun.position.set(-47,76,34);rim.position.set(71,29,-57)
 s.add(hemi,sun,rim,sun.target)
 s.fog=new T.Fog(0xc2eefb,84,429)
 r.shadowMap.enabled=!cpu;r.shadowMap.autoUpdate=false;r.shadowMap.type=T.PCFSoftShadowMap
 sun.castShadow=true;sun.shadow.mapSize.setScalar(innerWidth<670?1024:2048)
 Object.assign(sun.shadow.camera,{near:.5,far:255,left:-99,right:99,top:99,bottom:-99})
 sun.shadow.normalBias=.065;sun.shadow.bias=-.00035
 const floor=mesh(keep(new T.PlaneGeometry(450,450)),keep(new T.ShadowMaterial({opacity:.22,color:0x094760})))
 floor.rotation.x=-Math.PI/2;floor.position.y=.04;floor.receiveShadow=true
 let dusk=0
 function timeOfDay(e){
  dusk=+!!e;u.evening.value=dusk
  u.horizon.value.fromArray(e?[1,.772,.624]:[.769,.924,1])
  u.zenith.value.fromArray(e?[.334,.268,.64]:[.053,.506,.872])
  s.fog.color.set(e?0xffc59f:0xc4ecff)
  sun.color.set(e?0xffbc83:0xfff4de)
  hemi.color.set(e?0xf1d3ff:0xfffef2)
  hemi.groundColor.set(e?0x98adef:0xb9def6)
  rim.color.set(e?0xffac70:0xfff9e7)
 }
 timeOfDay(false)
 const shade=shiny(0xffffff),temp=new T.Object3D(),paint=new T.Color()
 function batch(g,count,m=shade){
  const v=new T.InstancedMesh(g,m,count);v.count=0;v.frustumCulled=false
  v.instanceMatrix.setUsage(T.DynamicDrawUsage)
  s.add(v);keep(v);return v
 }
 const blocks=batch(box,14500),studs=batch(pin,6100),clouds=batch(box,1000,keep(new T.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.88,depthWrite:false})))
 for(const b of [blocks,studs])b.castShadow=b.receiveShadow=true
 function add(mesh,x,y,z,w,h,d,color,rot=0){
  if(mesh.count>=mesh.instanceMatrix.count)return
  temp.position.set(x,y,z);temp.rotation.set(0,rot,0);temp.scale.set(w,h,d);temp.updateMatrix()
  mesh.setMatrixAt(mesh.count,temp.matrix)
  mesh.setColorAt(mesh.count++,paint.set(color))
 }
 function update(m){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 const cache=new Map()
 let bx=null,bz=null,stale=false,width=1,height=1
 function populate(x,z){
  bx=x;bz=z;stale=false
  u.track.value.set(((x%2048)+2048)%2048*D,((z%2048)+2048)%2048*D)
  u.lo.value.set(Math.max(-600,(-1e9-x)*D),Math.max(-600,(-1e9-z)*D))
  u.hi.value.set(Math.min(600,(1e9-x)*D),Math.min(600,(1e9-z)*D))
  blocks.count=studs.count=clouds.count=0
  const all=[]
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)if(W.legal(x+i,z+j)&&i*i+j*j<=12)all.push({i,j,n:i*i+j*j})
  for(const {i,j,n} of all.sort((a,b)=>a.n-b.n)){
   const at=W.region(x+i,z+j),saved=lookup(at.id),sig=JSON.stringify(saved?.row)
   let item=cache.get(at.id)
   if(!item||item.sig!==sig){
    const parts=C.postcard(at,saved).parts
    const top=Array(256)
    for(const p of parts)B.cells(p,(x,z)=>{top[z*16+x]=p})
    item={sig,parts,top}
    cache.set(at.id,item)
    if(cache.size>98)cache.delete(cache.keys().next().value)
   }
   const size=2.51,cx=i*D,cz=j*D
   const block=(x,y,z,w,h,d,c)=>add(blocks,cx+x*size,y*size,cz+z*size,w*size,h*size,d*size,c)
   for(const [l,h,y,c] of [[16.7,.49,.152,0xb28563],[16.44,.42,.55,0xffdc96]])block(0,y,0,l,h,l,c)
   for(const p of item.parts){
    const [w,d]=B.footprint(p),h=B.types[p.id].plates*.395
    block(p.x+w*.5-8,.749+p.y*.395+h/2,p.z+d*.5-8,w-.031,h-.022,d-.031,palette(p.color))
   }
   if(n<=(cpu?1:5))for(let k=0;k<256;k++){
    const p=item.top[k];if(!p||B.types[p.id].family==='Tile')continue
    add(studs,cx+(k%16-7.5)*size,(.825+.395*(p.y+B.types[p.id].plates))*size,cz+((k>>4)-7.5)*size,size,size,size,palette(p.color))
   }
   let seed=at.seed
   const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)>>>0)/4294967296
   for(let a=0;a<4;a++){
    const x=(a<2?-1:1)*(33+rand()*20),z=(rand()-.5)*114
    const h=2+rand()*4,sz=4+rand()*5
    for(let l=0;l<3;l++){
     add(blocks,cx+x,-.66+h*(.28+l*.27),cz+z,sz*(1-.27*l),h*.48,sz*(1-.31*l),[0x77cac3,0xf9e3a5,at.style===4?0xfafdfd:0x86bd66][l])
    }
    if(rand()<.5)add(blocks,cx+x,h,cz+z,1.7,2.5,1.7,palette(C.styles[at.style][5]))
   }
   for(let k=0;k<4;k++){
    const dx=(rand()-.5)*D,dz=(rand()-.5)*D,alt=56+rand()*42,sc=2+rand()*3
    for(const [a,b,c,l,h,d] of [[0,0,0,6,1.17,3],[-1,1,0,2.8,1.06,2],[2.7,.32,.9,3,.76,1.7],[-4,-.2,-.6,2,.88,1.84],[.4,1.6,.6,1.5,1,1.6]])add(clouds,cx+dx+a*sc,alt+b*sc,cz+dz+c*sc,l*sc,h*sc,d*sc,b>0?0xfefcf6:0xe6f9ff)
   }
  }
  for(const m of [blocks,studs,clouds])update(m)
  r.shadowMap.needsUpdate=true
 }
 const gold=flat(0xffd336),white=flat(0xfffeec),orange=shiny(0xff8d12),lime=flat(0x44ffda)
 const hoop=keep(new T.TorusGeometry(9.6,.37,8,48)),line=keep(new T.TorusGeometry(10.45,.086,6,48))
 const ringList=[]
 for(let i=0;i<5;i++){
  const g=new T.Group();s.add(g)
  mesh(hoop,i?white:gold,g);mesh(line,i?lime:white,g)
  for(let n=0;n<16;n++){
   const a=n*Math.PI/8,d=9.66
   const gem=mesh(box,n%4?i?lime:orange:white,g)
   gem.position.set(Math.sin(a)*d,Math.cos(a)*d,0)
   gem.scale.set(n%4?.79:1.5,n%4?.88:1.37,1.1);gem.rotation.z=-a
  }
  const bead=new T.Group();g.add(bead)
  for(let n=-2;n<=2;n++){
   const w=1.95-.67*Math.abs(n),bit=mesh(box,n===2||n===0?white:i?lime:gold,bead)
   bit.scale.set(w,.55,w);bit.position.y=n*.55
  }
  ringList.push({g,bead})
 }
 const splashes=batch(box,48,flat(0xffffff))
 let flash=null
 function collect(g,t){
  flash={x:g.x,y:g.y,z:g.z,t}
 }
 function beacons(p,t){
  for(let n=0;n<ringList.length;n++){
   const {g,bead}=ringList[n],to=p.route.gates[n+p.index]
   g.visible=!p.cruise&&!!to&&F.distance(to,p)<380
   if(g.visible){
    g.position.set((to.x-bx)*D,to.y,(to.z-bz)*D)
    g.rotation.y=-to.yaw
    bead.rotation.y=t*2;bead.position.y=.71*Math.sin(t*3)
   }
  }
  splashes.count=0
  if(flash&&t-flash.t<.85){
   const a=(t-flash.t)/.85,x=(flash.x-bx)*D,z=(flash.z-bz)*D
   for(let i=0;i<48;i++){
    const w=(1-a)*.91,rad=(7+13*a)*(1+.33*Math.sin(i*12.9))
    add(splashes,x+Math.cos(i*2.4)*rad,flash.y+Math.sin(i*2.4)*rad+4*a-7*a*a,z+Math.cos(i*4.6)*rad,w,w*1.55,w*.8,[0xffbd15,0xfffacc,0x13fceb][i%3],i+t*7)
   }
  }
  update(splashes)
 }
 // Sky ferries and hot-air balloons mark the high layer above the landmarks.
 const balloons=batch(box,900),oceanShadow=batch(box,55,keep(new T.MeshBasicMaterial({color:0x00485f,transparent:true,opacity:.14,depthWrite:false})))
 function balloonsAt(t){
  balloons.count=oceanShadow.count=0
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const seed=((Math.imul(bx+i,45599)^Math.imul(bz+j,87339))>>>0)
   if(seed%5<2&&seed)continue
   const x=i*D+(seed%2?1:-1)*(48+seed%8)+5*Math.sin(t*.23+i),z=j*D-(seed%3===1?-1:1)*(seed%50+34)
   const y=44+seed%36+1.75*Math.sin(.58*t+seed%16)
   const tint=[0xff5541,0x3a91ee,0xff5683,0x12c39f][seed%4]
   for(let l=-3;l<=3;l++){
    const w=[11.8,10.5,8.65,5.35][Math.abs(l)]
    const col=l===0?0xffc429:l%2?0xfff9dd:tint
    add(balloons,x,y+l*1.93,z,w,1.93,w*.69,col)
    add(balloons,x,y+l*1.93,z,w*.684,1.93,w,col)
   }
   for(const v of [-1,1])add(balloons,x+v*1.15,y-8.4,z,.31,3.95,.32,0x824728)
   add(balloons,x,y-10.8,z,3.46,1.84,3.3,0x984221)
   add(balloons,x,y-9.856,z,3.95,.47,3.86,0xffdb62)
   add(oceanShadow,x,.14,z,8,.05,6,0xffffff)
  }
  update(balloons);update(oceanShadow)
 }
 const rig=new T.Group(),model=new T.Group()
 rig.add(model);s.add(rig)
 let rotor,tips,local,bodyColor
 function plane(kit){
  StreetArt.dispose(model);model.clear();rig.add(model)
  const {craft,wingTips,config}=kit
  const mid=kit.rotor
  const main=StreetArt.kit(craft.filter(p=>!mid.parts.includes(p)),true)
  rotor=new T.Group();rotor.position.set(mid.x-8,mid.y*.4,mid.z-8)
  const prop=StreetArt.kit(mid.parts,true)
  prop.position.copy(rotor.position).negate()
  prop.position.z-=1.02;rotor.add(prop);model.add(main,rotor)
  const center=config.body===2?10.9:config.body===1?10.65:9.48
  model.position.set(0,-center,1.38)
  tips=wingTips.map(({x,y,z})=>V(x-8,y*.4,z-8))
  rig.scale.setScalar(.575)
  bodyColor=new T.Color(palette(StreetSkyPlane.colors[config.color].wing)).getHex()
  local=kit
  rig.traverse(m=>{if(m.isInstancedMesh)m.castShadow=false})
 }
 const trails=[[],[]],vapour=keep(new T.MeshBasicMaterial({color:0xe7ffff,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide}))
 const strips=trails.map(()=>{
  const g=keep(new T.BufferGeometry()),pos=new T.BufferAttribute(new Float32Array(6*64),3),faces=[]
  for(let i=0;i<63;i++)faces.push(2*i,2*i+1,2*i+2,2*i+1,2*i+2,2*i+3)
  g.setAttribute('position',pos);g.setIndex(faces)
  const m=mesh(g,vapour);m.frustumCulled=false
  return g
 })
 function tail(p,t){
  if(!local)return
  model.updateWorldMatrix(true,false)
  vapour.opacity=.29+p.boost*.48
  tips.forEach((tip,i)=>{
   const a=trails[i],g=strips[i],pos=g.attributes.position
   if(!p.active||reduced){a.length=0;g.setDrawRange(0,0);return}
   const v=tip.clone().applyMatrix4(model.matrixWorld)
   if(a.length&&t-a[0].t<.013)a.shift()
   a.unshift({t,x:bx+v.x/D,y:v.y,z:bz+v.z/D,yaw:p.yaw})
   while(a.length>64||t-a[a.length-1].t>.66)a.pop()
   a.forEach((b,j)=>{
    const w=(1-(t-b.t)/.66)*(.097+.104*p.boost),x=(b.x-bx)*D,z=(b.z-bz)*D
    for(let k=0;k<2;k++){
     const side=k?1:-1
     pos.setXYZ(2*j+k,x+side*w*Math.cos(b.yaw),b.y-.32*side*w,z+side*w*Math.sin(b.yaw))
    }
   })
   g.setDrawRange(0,6*(a.length-1));pos.needsUpdate=true
  })
 }
 const fleet=batch(box,460),pilots=new Map()
 function sync(all,t){
  const fresh=new Set()
  for(const p of all){
   fresh.add(p.id)
   let a=pilots.get(p.id)
   if(!a){
    const name=document.createElement('span');name.className='flCall';el.appendChild(name)
    a={name,loc:{...p}};pilots.set(p.id,a)
   }
   a.name.textContent=p.name;a.target=p;a.last=t
  }
  for(const [id,a] of pilots)if(!fresh.has(id)){a.name.remove();pilots.delete(id)}
 }
 function wingmen(dt,t,p){
  fleet.count=0
  for(const [id,a] of pilots){
   const q=a.target,age=(t-a.last)+q.age/1000
   if(age>5){a.name.remove();pilots.delete(id);continue}
   const lead=Math.min(.72,age+.12)*q.speed,alpha=1-Math.exp(-8.5*dt),v=a.loc
   const X=q.x+Math.sin(q.yaw)*lead/D,Z=q.z-Math.cos(q.yaw)*lead/D
   v.x+=(X-v.x)*alpha;v.z+=(Z-v.z)*alpha
   for(const k of ['yaw','pitch','roll'])v[k]+=F.turn(q[k]-v[k])*alpha
   v.y+=(q.y-v.y)*alpha
   const xyz=V((v.x-bx)*D,v.y,(v.z-bz)*D)
   if(F.distance(p,v)<7&&Math.abs(p.y-v.y)<5){xyz.x+=Math.cos(p.yaw)*9;xyz.z+=Math.sin(p.yaw)*9}
   if(xyz.length()>385){a.name.hidden=true;continue}
   const c=q.color,white=0xfff5dc
   const xyz2=xyz.clone().add(V(0,3.35,0)).project(cam)
   a.name.hidden=Math.abs(xyz2.x)>.97||Math.abs(xyz2.y)>.94||Math.abs(xyz2.z)>1
   if(!a.name.hidden)a.name.style.transform='translate(-50%,-100%) translate('+((xyz2.x+1)*width/2)+'px,'+((1-xyz2.y)*height/2)+'px)'
   const M=new T.Matrix4().makeRotationFromEuler(new T.Euler(v.pitch,-v.yaw,-v.roll,'YXZ')).setPosition(xyz)
   for(const [x,y,z,w,h,d,col] of [[0,0,0,1.6,1.3,6.5,c],[0,.2,-.7,8.6,.51,1.74,c],[0,.72,-.63,1.38,.9,1.76,0x448db7],[0,0,2.6,3.77,.4,1.36,white],[0,.45,2.95,.52,1.38,1.1,c],[0,0,-3.4,1.6,1.5,.4,white],[-3.89,.2,-.7,.42,.6,1.83,white],[3.89,.2,-.7,.42,.6,1.83,white]]){
    temp.rotation.set(0,0,0);temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.updateMatrix()
    fleet.setMatrixAt(fleet.count,M.clone().multiply(temp.matrix))
    fleet.setColorAt(fleet.count++,paint.set(col))
   }
  }
  update(fleet)
 }
 const resize=()=>{
  width=Math.max(1,el.clientWidth);height=Math.max(1,el.clientHeight)
  const scale=cpu?Math.min(1,Math.sqrt(665000/(width*height))):Math.min(2,devicePixelRatio,Math.sqrt(3150000/(width*height)))
  r.setPixelRatio(scale);r.setSize(width,height,false)
  cam.aspect=width/height;cam.updateProjectionMatrix()
 }
 const watch=new ResizeObserver(resize);watch.observe(el);resize()
 let orbit=0,angle=0,shop=false,move=0,jitter=0
 function draw(p,t,dt){
  const xy=F.nearest(p)
  if(xy.x!==bx||xy.z!==bz||stale)populate(xy.x,xy.z)
  const x=(p.x-bx)*D,z=(p.z-bz)*D
  u.t.value=t
  const speed=reduced?1:1-Math.exp(-dt*5.5)
  move+=(Number(shop)-move)*speed
  jitter+=(Number(!p.active&&!shop&&!p.ended)-jitter)*speed
  const bob=reduced?0:.16*Math.sin(t*2)
  rig.position.set(x,p.y+bob,z)
  rig.rotation.set(p.pitch,-p.yaw,-p.roll,'YXZ')
  rotor.rotation.z=t*(p.active?27:7.5)
  angle+=F.turn((shop?orbit:0)-angle)*speed
  const yaw=p.yaw+angle+.157*jitter
  const thin=cam.aspect<.8&&height>=width,panel=width<=685&&height>=width
  const rear=(thin?Math.min(44,14.2/cam.aspect):Math.max(15.1,16.7/Math.min(1.11,cam.aspect*.67)))*(1-(panel?.27:.135)*move)
  const high=(.49+.17*move-.21*p.pitch)*rear
  const off=(thin?-1.1:-4.52)*jitter
  cam.position.set(x-Math.sin(yaw)*rear+Math.cos(yaw)*off,p.y+high+bob,z+Math.cos(yaw)*rear+Math.sin(yaw)*off)
  const dive=(thin?.32:.344)+move*(panel?.56:thin?.27:.226)-.21*p.pitch
  cam.fov=(thin?61:53)+(reduced?0:6*p.boost)
  cam.updateProjectionMatrix()
  cam.rotation.set(-dive,-yaw,-p.roll*(reduced?0:.17),'YXZ')
  if(move>.001&&!panel){
   cam.projectionMatrix.elements[8]=move*Math.min(.51,(Math.min(370,.5*width)+25)/width)
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
  cam.updateMatrixWorld()
  bg.position.copy(cam.position)
  clouds.position.x=5*Math.sin(t*.106)
  balloonsAt(t);beacons(p,t);tail(p,t);wingmen(dt,t,p)
  r.render(s,cam)
 }
 function dispose(){
  watch.disconnect();canvas.remove()
  StreetArt.dispose(rig);sync([],0)
  for(const m of mem)m.dispose()
  sun.shadow.dispose()
  r.renderLists.dispose();s.clear();cache.clear()
  if(renderer===r){renderer=null;r.dispose();r.forceContextLoss()}
 }
 return {draw,plane,collect,sync,dispose,timeOfDay,cpu,
  hanger:on=>{shop=on;if(on)orbit=2.46},turn:change=>{orbit=F.turn(orbit+change)},refresh:()=>{stale=true},
  get color(){return bodyColor},photo:()=>canvas.toDataURL('image/jpeg',.94)}
}
root.streetFlightScene=scene
})(window)
