// A miniature amusement pier. The three rides are rendered from the kit
// builder. Surroundings, audience and moving effects never enter the parts list.
;(function(root){
'use strict'
const T=THREE,A=StreetArt,P=StreetParkPlan,TAU=2*Math.PI,V=(...x)=>new T.Vector3(...x)
const anchors=[[0,-5,.025,11],[-21,-.5,.18,7.65],[23,-1.9,-.145,8.1]]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(x,y,m)=>x+(y-x)*m
const vs='varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}'
const shared=`
varying vec3 p;
uniform vec3 air;
uniform vec3 sky;
uniform float t;
uniform float night;
uniform float amber;
float hash(vec2 x){return fract(sin(mod(dot(x,vec2(17.5,37.84)),6.283185))*4857.31);}
float noise(vec2 q){
 vec2 c=floor(q),a=fract(q);a=a*a*(3.-2.*a);
 return mix(mix(hash(c),hash(c+vec2(1,0)),a.x),mix(hash(c+vec2(0,1)),hash(c+1.),a.x),a.y);
}
`
const dome=shared+`
void main(){
 vec3 v=normalize(p-cameraPosition);
 float h=max(0.,v.y);
 float glow=pow(max(0.,dot(v,normalize(vec3(.45,.108,-.93)))),19.);
 vec3 color=mix(air,sky,1.-exp(-h*5.45));
 vec2 uv=v.xz/(h+.09);
 float mist=noise(uv*1.09+vec2(t*.005,.0))+.46*noise(uv*3.2-t*.007);
 color=mix(color,mix(vec3(.48,.24,.76),vec3(1.,.94,.90),1.-night),smoothstep(.72,1.15,mist)*(.46-.23*night)*smoothstep(.01,.21,h));
 color+=vec3(1.,.52,.24)*(amber*1.08+.15)*glow;
 vec2 uv2=v.xy*105.;
 float dotStar=1.-smoothstep(.023,.159,length(fract(uv2)-vec2(.5)));
 color+=night*smoothstep(.89,.95,hash(floor(uv2)))*dotStar*(.72+.28*sin(t*1.23+uv2.x*8.));
 gl_FragColor=vec4(color,1.);
}`
const seawater=shared+`
void main(){
 vec2 uv=p.xz;
 float a=noise(uv*vec2(.24,1.)+t*.5)+noise(uv*vec2(.72,1.9)+t*.35)*.55;
 float b=noise(uv*.057-t*.025);
 float d=length(cameraPosition-p);
 vec3 c=mix(vec3(.015,.59,.798),vec3(.037,.10,.272),night);
 c=mix(c,air,smoothstep(53.,243.,d))+.067*(a+b-.93);
 float sun=smoothstep(.81,.996,dot(normalize(uv),normalize(vec2(.45,-.93))));
 c+=vec3(1.,.64,.27)*sun*amber*.7*a;
 float width=abs(uv.x);
 float l=smoothstep(.28,.95,noise(vec2(uv.x*.24,uv.y*.017)));
 vec3 bulb=mix(vec3(.208,.952,1.),vec3(1.,.49,.23),smoothstep(.13,.69,b));
 c+=bulb*night*l*smoothstep(.55,1.28,a)*.94;
 c+=smoothstep(1.244,1.56,a)*.48*(1.-night);
 gl_FragColor=vec4(c,1.);
}`
function create(el,{select,pickSeat}){
 const r=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 const canvas=r.domElement,gl=r.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 const cpu=debug&&/SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 const smallMotion=matchMedia('(prefers-reduced-motion:reduce)').matches
 const s=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.16,650),target=V(),look=V(),touch=new T.Vector2()
 const mem=new Set(),keep=o=>(mem.add(o),o),own=o=>(keep(o.geometry),keep(o.material),s.add(o),o)
 const u={t:{value:0},sky:{value:V()},air:{value:V()},night:{value:1},amber:{value:0}}
 const sky=own(new T.Mesh(new T.SphereGeometry(397,36,20),new T.ShaderMaterial({vertexShader:vs,fragmentShader:dome,uniforms:u,side:T.BackSide,depthWrite:false})))
 sky.renderOrder=-4
 const sea=own(new T.Mesh(new T.PlaneGeometry(740,740),new T.ShaderMaterial({vertexShader:vs,fragmentShader:seawater,uniforms:u})))
 sea.rotation.x=-Math.PI/2;sea.position.y=-2.56
 const hemi=new T.HemisphereLight(0xfff2ff,0xc3e2ff,1.7),sun=new T.DirectionalLight(0xffebc1,1.95),rim=new T.DirectionalLight(0x85dfff,1.2)
 sun.position.set(-42,57,37);rim.position.set(22,31,-44);s.fog=new T.Fog(0x9d83d8,58,211)
 const lights=[[-14,13,11,0xff8c58],[14,10,12,0xff486b],[0,14,-15,0x58bbff]].map(([x,y,z,c])=>{
  const glow=new T.PointLight(c,90,42,2);glow.position.set(x,y,z);s.add(glow);return glow
 })
 sun.castShadow=!cpu;sun.shadow.normalBias=.029;sun.shadow.bias=-.00038
 Object.assign(sun.shadow.camera,{near:.2,far:178,left:-46,right:46,top:41,bottom:-41})
 r.shadowMap.enabled=!cpu;r.shadowMap.type=T.PCFSoftShadowMap
 sun.shadow.mapSize.setScalar(innerWidth>740?2048:1024)
 s.add(hemi,sun,rim)
 const materials=[],cube=keep(new T.BoxGeometry()),tub=keep(new T.CylinderGeometry(.31,.31,.21,8)),ball=keep(new T.SphereGeometry(.5,12,10)),pyramid=keep(new T.ConeGeometry(.84,1,8))
 const plastic=keep(new T.MeshPhongMaterial({color:0xffffff,specular:0x262c32,shininess:25}))
 const glowMat=keep(new T.MeshBasicMaterial({color:0xffffff}))
 const cast=keep(new T.MeshBasicMaterial({color:0x1c183b,transparent:true,opacity:.17,depthWrite:false}))
 function batch(g,n,mat=plastic,shade=false){
  const b=keep(new T.InstancedMesh(g,mat,n));b.count=0;b.frustumCulled=false
  b.castShadow=shade;b.receiveShadow=shade;s.add(b);materials.push(b);return b
 }
 const city=batch(cube,4800,plastic,true),studs=batch(tub,4000,plastic,true),signals=batch(cube,3700,glowMat),orbs=batch(ball,600,glowMat),greens=batch(ball,400,plastic,true)
 const awnings=batch(pyramid,100,plastic,true),shadows=batch(cube,220,cast),flags=batch(cube,600,plastic),fx=batch(cube,1600,glowMat)
 const temp=new T.Object3D(),col=new T.Color()
 function place(mesh,x,y,z,w,h,d,c,ry=0,rz=0,rx=0){
  const i=mesh.count++
  if(i>=mesh.instanceMatrix.count)throw Error('游乐园装饰件超量')
  temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz);temp.scale.set(w,h,d);temp.updateMatrix()
  mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,col.set(c))
 }
 function brick(x,y,z,w,h,d,c,peg=false){
  place(city,x,y+h/2,z,w-.022,h-.022,d-.022,c)
  if(peg)for(let i=0;i<w;i++)for(let j=0;j<d;j++)place(studs,x-w/2+.5+i,y+h+.07,z-d/2+.5+j,1,1,1,c)
 }
 const cream=0xffeed3,white=0xfff9f5,ochre=0xf4a335,red=0xf14054,mint=0x26c8b5,navy=0x20456d,blue=0x3978df,pink=0xff8fc0,violet=0x8d64cb,lime=0x94d758,wood=0xa35941
 const tints=[red,ochre,mint,pink,blue,violet]
 const amber=0xffda6e,light=0xfffae1,lamps=[amber,0xff7279,light,0x64f4ff,0xff96ed]
 let seed=48327
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)>>>0)/4294967296
 const radiance=[]
 function bulb(x,y,z,c,diam=.36,size=2.2){
  place(orbs,x,y,z,diam,diam,diam,c)
  radiance.push({x,y,z,c,s:size})
 }
 function strand(x1,z1,h1,x2,z2,h2,n,depth){
  let last
  for(let i=0;i<=n;i++){
   const f=i/n,x=mix(x1,x2,f),z=mix(z1,z2,f),y=mix(h1,h2,f)-depth*Math.sin(f*Math.PI)
   if(last){
    const dx=x-last.x,dy=y-last.y,dz=z-last.z
    place(city,x-dx*.5,y-dy*.5,z-dz*.5,Math.hypot(dx,dy,dz)+.06,.072,.072,navy,-Math.atan2(dz,dx),Math.atan2(dy,Math.hypot(dx,dz)))
   }
   bulb(x,y-.23,z,lamps[i%lamps.length],.38,2.7);last={x,y,z}
  }
 }
 function pole(x,z,h){
  brick(x,0,z,.83,.8,.83,navy)
  brick(x,.8,z,.39,h-.8,.39,ochre)
  for(let j=1;j<h-1;j+=2)brick(x,j,z,.42,1,.42,red)
  bulb(x,h,z,light,.72,5.4)
 }
 function tree(x,z,size,c=0x287762){
  const h=1+size*.35
  brick(x,0,z,1,h,1,wood)
  brick(x,0,z,2,.6,2,cream,true)
  for(let i=0;i<3;i++){
   const a=size*(1-i*.21)
   place(awnings,x,h+size*(i*.32+.17),z,a*.81,size*.67,a*.81,i===1?0x4caa72:c,i*.29)
  }
  place(shadows,x,.018,z,size*.88,.013,size*.88,white)
 }
 function sweets(x,z,tint){
  brick(x,.02,z,5,2.25,3,cream,true)
  for(let j=-2;j<=2;j++)brick(x+j,0,z+1.52,1,2,1,j%2?white:tint)
  for(const dx of [-2,2])brick(x+dx,2,z,.34,2.66,.34,navy)
  for(let j=-3;j<=3;j++){
   const c=j%2?tint:white
   brick(x+j,4.15,z,1,.59,4,c)
   brick(x+j,4.72,z,1,.75,3,c,true)
   brick(x+j,3.79,z+1.67,1,.67,.68,c)
   bulb(x+j,3.75,z+1.98,light,.19,1.52)
  }
  for(const q of [-1,0,1])place(greens,x+q,2.68,z+.5,.91,.86,.91,[pink,ochre,mint][q+1])
 }
 function stage(){
  // A toy boardwalk, its raised aprons and two small stairways to the sea.
  for(const [w,h,z,d,c] of [[68,1.36,3,34,navy],[67,.48,3,34,ochre],[67,.97,3,34,cream]])brick(0,h===1.36?-3:h===.48?-1.68:-1.25,z,w,h,d,c)
  for(let row=0;row<17;row++)for(let j=0;j<11;j++){
   const x0=j*6-30,z=row*2-13
   const sand=[0xffd3aa,0xffd7a2,0xffdfa8,0xf7c292]
   const c=row===12||row===15?(j%2?cream:0xf2a68d):row===13||row===14?(j%2?0xdf8b76:0xe89078):sand[(row*3+j)%4]
   brick(x0,-.32,z,6,.32,2,c,row===11||row===16||j===0||j===10)
  }
  for(const [x,z] of anchors){
   brick(x,.01,z,17,.37,17,cream)
   for(let j=-8;j<=8;j++){
    place(signals,x+j,.17,z+8.54,.64,.23,.17,j%2?light:amber)
    if(j%2===0)radiance.push({x:x+j,y:.21,z:z+8.6,c:amber,s:1.7})
   }
  }
  for(let a=-31;a<=31;a+=2){
   brick(a,-1.6,20.09,1.9,1.1,.49,a%4===1?mint:blue)
   bulb(a,-.85,20.36,amber,.46,3.55)
  }
  for(const side of [-1,1]){
   const x=side*11.78
   sweets(x,8.97,side===1?red:mint)
   sweets(side*28,15.48,side===1?blue:pink)
   for(const [dx,z,h] of [[34,-11,8],[34,-6,5],[33,7,5],[31,12,4],[8,15.7,3.4],[19,16,4.7],[10,-11,7],[14,-9,4.8],[25,-10,5.9]])tree(side*dx,z,h)
   for(let i=0;i<5;i++){
    const xx=side*(6+i*3.25)
    brick(xx,.01,18,2,.93,2,i%2?mint:ochre,true)
    brick(xx,.5,18,2,1.3,2,0x3aa465,true)
    brick(xx,1.8,18,1,.5,1,tints[i],true)
   }
   for(const [xx,z,h] of [[10.2,-12,16],[33,-12,12.5],[33,11,9],[13,16,6.75]])pole(side*xx,z,h)
   strand(side*10.2,-12,15.4,side*33,-12,12,15,2.4)
   strand(side*33,-12,12,side*33,11,8.5,11,2.15)
   strand(side*33,11,8.5,side*13,16,6.35,13,1.29)
   for(let i=0;i<6;i++){
    const xx=side*(8.55+1.35*rnd()),z=4.2+rnd()*2,y=5.4+2.9*rnd()
    place(city,xx,y*.5,z,.064,y,.064,cream)
    const c=tints[i]
    place(greens,xx,y,z,1.5,1.95,1.5,c)
    place(city,xx,y-.95,z,.31,.22,.31,c)
   }
  }
  for(let j=-3;j<=3;j++)for(let l=0;l<3;l++)brick(j*1.94,-1.7-l*.56,20.8+l*1.4,1.94,1.18,1.44,cream)
  // Distant city lights, built once per session.
  for(let i=0;i<87;i++){
   const th=TAU*i/87,r=92+36*rnd(),x=Math.sin(th)*r,z=-Math.cos(th)*r,h=5+19*rnd(),w=4+6*rnd()
   brick(x,-4,z,17.4,2.68,17.42,0x275879)
   brick(x,-1.32,z,17.24,1.03,17.29,0x3a7c86)
   brick(x,-.29,z,16.95,.37,16.97,0x5a8b80)
   place(signals,x,-.29,z+(z>0?-8.62:8.62),15,.38,.22,amber)
   brick(x,-4,z,w,h,w,[0x37609a,0x423969,0x5f76ae,0x286b9a,0x8074aa][i%5])
   brick(x,h-4,z,w*.66,h*.24,w*.66,i%2?navy:blue)
   if(i%4===0){brick(x,h*1.24-4,z,.56,4,.56,cream);bulb(x,h*1.24,z,red,.56,4)}
   for(let j=1;j<h-4;j+=3)for(let k=-1;k<=1;k++)if(rnd()>.41)place(signals,x+k*w*.29,j,z+(z>0?-1:1)*w*.505,w*.17,1.21,.18,lamps[(i+k+5)%5])
  }
 }
 stage()
 // Each bulb has a faint blurry halo. A single dynamic draw call also
 // handles lights fixed to the gondolas and the tips of firework trails.
 const haloGeo=keep(new T.BufferGeometry()),limit=2300
 const vertex=keep(new T.BufferAttribute(new Float32Array(limit*3),3)),colour=keep(new T.BufferAttribute(new Float32Array(limit*3),3)),size=new T.BufferAttribute(new Float32Array(limit),1)
 haloGeo.setAttribute('position',vertex);haloGeo.setAttribute('shade',colour);haloGeo.setAttribute('dia',size)
 const hh=keep(new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{px:{value:1},weight:{value:.4}},
  vertexShader:'attribute float dia;attribute vec3 shade;varying vec3 a;uniform float px;void main(){vec4 c=modelViewMatrix*vec4(position,1.);a=shade;gl_Position=projectionMatrix*c;gl_Position.z-=.00034*gl_Position.w;gl_PointSize=clamp(dia*px/max(1.,-c.z),1.,128.);}',
  fragmentShader:'varying vec3 a;uniform float weight;void main(){float d=length(gl_PointCoord-.5)*2.;float q=max(0.,1.-d);gl_FragColor=vec4(a,q*q*q*weight);}' }))
 const halo=new T.Points(haloGeo,hh);halo.frustumCulled=false;halo.renderOrder=8;s.add(halo)
 let count=0
 function dot(x,y,z,c,d){
  if(count>=limit)return
  vertex.setXYZ(count,x,y,z);size.setX(count,d)
  col.set(c).convertLinearToSRGB();colour.setXYZ(count,col.r,col.g,col.b);count++
 }
 function dirty(mesh){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
 for(const b of materials)dirty(b)
 const skyline=[]
 for(let i=0;i<6;i++){
  const f=V(-95+i*43+rnd()*13,30+rnd()*14,-91-rnd()*15)
  skyline.push({f,s:.7+.75*rnd(),c:tints[(i+2)%6],phase:rnd()*6.28})
 }
 const rides=[],people=new Map(),visitors=[]
 const visitorSpots=[[-4.6,8],[7.2,10],[12.6,11.7],[-19,12],[22,13],[-16,14.6]]
 function character(avatar,k){
  const g=A.actor({...PhotoEngine.defaults,...avatar});g.scale.setScalar(k)
  g.traverse(m=>m.castShadow=false);return g
 }
 for(let i=0;i<visitorSpots.length;i++){
  const g=character(StreetFair.makers[i%3].avatar,.42)
  s.add(g);visitors.push(g)
 }
 let map=[],me='',plan,tint='星夜',selected=0,view='all',drift=0,pan=0,zoom=1,w=1,h=1,drawer=false,distance=59,yaw=0,pitch=.222
 let first=true,closed=false,drag=null,now=0,fireTime=-88
 const pos=V(),scratch=V(),newCam=V(),bursts=[]
 function burst(shape=P.shapes.indexOf(plan.shape),fixed){
  if(smallMotion)return
  const center=fixed||[Math.sin(now*5.3)*37,18.4+Math.abs(8*Math.sin(now*4.73)),-19]
  bursts.push({born:now,c:center,color:Math.floor(now*4)%5,shape})
  if(bursts.length>5)bursts.shift()
 }
 function festival(t){
  const tw=smallMotion?2:t
  for(const {f,c,s:k,phase} of skyline){
   const x=f.x+Math.sin(tw*.13+phase)*7,y=f.y+Math.sin(tw*.34+phase)*1.5,z=f.z
   for(let a=-2;a<=2;a++){
    const d=k*[7,6.7,4.8][Math.abs(a)]
    place(flags,x,y+a*k*1.64,z,d,k*1.73,d*.84,a%2?cream:c)
   }
   place(flags,x,y-k*6.4,z,3*k,2*k,2*k,wood)
   for(const dx of [-1,1])place(flags,x+dx*k,y-k*4.6,z,.2,3*k,.23,cream)
   dot(x,y-k*4,z,amber,k*7)
  }
  for(const side of [-1,1]){
   const x=side*(48+Math.sin(tw*.13)*8),z=-26-Math.cos(tw*.076)*13,y=-2+Math.sin(tw*1.2)*.18
   place(flags,x,y,z,10,1.7,4,red);place(flags,x,y+1,z,9,.61,4.2,cream)
   place(flags,x,y+2,z,6,1.7,3.8,blue);place(flags,x,y+3,z,6.6,.47,4.1,white)
   for(let a=-2;a<=2;a++)place(fx,x+a,y+2,z+1.94,.77,1,.2,light)
  }
  if(!smallMotion&&now-fireTime>(tint==='晴天'?7.1:3.9)){
   const side=Math.sin(now*.77)>0?1:-1
   burst(P.shapes.indexOf(plan.shape),[side*(18+Math.abs(22*Math.sin(now*8))),14+Math.abs(11*Math.cos(now*3)),-28])
   fireTime=now
  }
  for(let k=bursts.length-1;k>=0;k--){
   const b=bursts[k],q=(t-b.born)/2.45
   if(q>1){bursts.splice(k,1);continue}
   const [cx,cy,cz]=b.c,s=1-Math.pow(1-q,4),alpha=1-q*q
   for(let j=0;j<44;j++){
    const angle=j*TAU/44,theta=Math.sin(j*6351)*.4
    const rad=b.shape===0?6.53+2.1*Math.cos(angle*5):b.shape===2?7.5+1.86*Math.cos(angle*8):6.24
    const dx=b.shape===1?8.65*Math.sin(angle)**3:rad*Math.sin(angle)
    const dy=b.shape===1?.53*(13*Math.cos(angle)-5*Math.cos(2*angle)-2*Math.cos(angle*3)-Math.cos(angle*4)):rad*Math.cos(angle)
    const c=j%2?lamps[b.color]:[0xfff2a0,0xff9ec7,0x7afafe][b.shape]
    for(let i=0;i<3;i++){
     const r=s*(1-.09*i),x=cx+dx*r,y=cy+dy*r-5*q*q,z=cz+theta*5*r,l=alpha*(.54-.115*i)
     place(fx,x,y,z,l,l,l,c,theta,angle)
     if(i===0)dot(x,y,z,c,6*alpha)
    }
   }
  }
 }
 function changeLight(name){
  const j=P.lights.indexOf(name)
  tint=name
  u.sky.value.fromArray([[.053,.054,.25],[.415,.264,.632],[.043,.454,.895]][j])
  u.air.value.fromArray([[.51,.28,.69],[1,.696,.51],[.81,.929,1]][j])
  u.night.value=+(j===0);u.amber.value=+(j===1)
  s.fog.color.set([0x714895,0xffbc8d,0xd0ecff][j])
  hemi.color.set([0xd5ceff,0xffebdb,0xfffcf6][j])
  hemi.groundColor.set([0xbdb3fc,0xe2cdff,0xd9e7ff][j])
  hemi.intensity=[1.38,1.7,1.67][j]
  sun.color.set([0xffe3d7,0xffd491,0xfff4e5][j])
  sun.intensity=[1.59,1.82,2.05][j]
  rim.color.set([0xa1cdfd,0xffb66e,0xcdf6ff][j]);rim.intensity=[1.79,1.7,1.01][j]
  lights.forEach(l=>l.intensity=[100,62,10][j])
  hh.uniforms.weight.value=[.69,.45,.21][j]
 }
 function replace(v){
  plan=v;changeLight(v.light)
  for(let i=0;i<3;i++){
   const old=rides[i]
   if(old&&v[P.fields[i]]===old.color)continue
   if(old){for(const a of people.values())a.g.removeFromParent();old.mount.dispose()}
   const work=P.build(v,i)
   const mount=StreetParkRides.mount(work),[x,z,ry]=anchors[i]
   mount.group.position.set(x,.38,z);mount.group.rotation.y=ry
   s.add(mount.group)
   rides[i]={mount,work,color:v[P.fields[i]]}
  }
  sync(map,me)
 }
 function sync(list,self){
  me=self;map=list
  const keep=new Set()
  for(const v of list){
   const id=v.id,seat=rides[v.ride]?.mount.seats[v.seat]
   if(!seat&&id!==me)continue
   keep.add(id)
   let obj=people.get(id)
   const tag=JSON.stringify(v.avatar)
   if(!obj||obj.tag!==tag){
    if(obj)A.dispose(obj.g)
    obj={g:character(v.avatar,.345),tag}
    people.set(id,obj)
   }
   const g=obj.g
   obj.info=v
   if(seat){
    if(g.parent!==seat)seat.add(g)
    g.position.set(0,0,0);g.rotation.set(0,0,0);g.scale.setScalar(.345)
   }else{
    if(g.parent!==s)s.add(g)
    g.scale.setScalar(.63);g.rotation.set(0,-.15,0);g.position.set(.5,0,10.82)
   }
  }
  for(const [id,a] of people)if(!keep.has(id)){A.dispose(a.g);people.delete(id)}
 }
 function show(viewMode,ride,panel=false){
  if(ride!==selected||view!==viewMode){pan=drift=0;zoom=1}
  selected=ride;view=viewMode;drawer=panel
 }
 function camera(dt){
  const [x,z,ry,cy]=anchors[selected]
  const thin=w<690&&h>=w
  const freeWidth=drawer&&!thin?w-Math.min(385,w*.51):w
  const freeHeight=drawer&&thin?h*.5:h,aspect=freeWidth/freeHeight
  const self=people.get(me)
  let range,rot,angle
  const reduced=smallMotion||first
  if(view==='seat'&&self?.info.ride===selected){
   const seat=rides[selected].mount.seats[self.info.seat]
   seat.getWorldPosition(target);target.y+=.95
   const dir=V(0,0,1).transformDirection(seat.matrixWorld)
   range=clamp((selected===2?12:10.9)/Math.min(1.26,aspect),8.6,16)
   rot=Math.atan2(dir.x,dir.z)+.095;angle=selected===2?.22:.094
  }else if(view==='all'&&aspect>1.1&&!drawer){
   target.set(0,10.24,2.3)
   range=Math.max(54,98/aspect)
   rot=.057;angle=.215
  }else{
   target.set(x,cy+1.56,z+1.5)
   range=Math.max(selected===0?40:36,(selected===0?28:31)/Math.min(aspect,1.2))
   rot=ry+.19;angle=.223
  }
  const speed=reduced?1:1-Math.exp(-dt*(view==='seat'?9.4:5.67))
  const lift=clamp(angle+drift,-.125,.91)
  range*=zoom*h/freeHeight
  distance=mix(distance,range,speed)
  pitch=mix(pitch,lift,speed)
  yaw+=Math.atan2(Math.sin(rot+pan-yaw),Math.cos(rot+pan-yaw))*speed
  look.lerp(target,speed)
  const len=distance*Math.cos(pitch)
  newCam.set(Math.sin(yaw)*len,Math.sin(pitch)*distance,Math.cos(yaw)*len).add(look)
  newCam.y=Math.max(2.1,newCam.y)
  cam.position.copy(newCam);cam.lookAt(look)
  cam.aspect=w/h;cam.updateProjectionMatrix()
  if(drawer){
   if(thin)cam.projectionMatrix.elements[9]=-(h-freeHeight)/h
   else cam.projectionMatrix.elements[8]=(w-freeWidth)/w
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
  cam.updateMatrixWorld();sky.position.copy(cam.position);first=false
 }
 function resize(){
  w=Math.max(1,el.clientWidth);h=Math.max(1,el.clientHeight)
  r.setPixelRatio(Math.min(cpu?1:devicePixelRatio,2,Math.sqrt((cpu?680000:3300000)/w/h)))
  r.setSize(w,h,false);hh.uniforms.px.value=h*r.getPixelRatio()*1.36
 }
 function draw(time,dt,serverTime){
  if(closed)return
  now=time;u.t.value=smallMotion?0:time
  const phase=serverTime*.001
  flags.count=fx.count=count=0
  for(const v of radiance)dot(v.x,v.y,v.z,v.c,v.s)
  for(let i=0;i<rides.length;i++){
   const {mount}=rides[i]
   const a=i===0?TAU*((phase%28)/28):i===1?TAU*((phase%16)/16):Math.sin(TAU*(phase%6.5)/6.5)*.85
   mount.tick(a)
   for(let j=0;j<mount.seats.length;j++){
    const seat=mount.seats[j]
    seat.getWorldPosition(scratch)
    dot(scratch.x,scratch.y-.4,scratch.z,i===2?amber:lamps[(i+j)%5],2.33)
   }
  }
  for(let i=0;i<visitorSpots.length;i++){
   const [x,z]=visitorSpots[i],g=visitors[i],k=smallMotion?i:time*.43+i
   g.position.set(x+2.1*Math.sin(k),0,z+.77*Math.cos(k))
   g.rotation.y=Math.atan2(Math.cos(k),-.43*Math.sin(k));g.userData.pose(!smallMotion,false,dt)
  }
  for(const a of people.values()){
   const q=a.info,k=q.signalAge
   a.g.userData.pose(false,false,dt)
   if(k>=0&&k<1800&&q.kind){
    a.g.userData.act(q.kind==='heart'?'heart':q.kind==='wave'?'wave':'cheer',k/1000)
    a.g.getWorldPosition(pos)
    for(let j=0;j<7;j++){
     const rad=k*.003,x=pos.x+Math.sin(TAU*j/7)*rad,y=pos.y+1.8+Math.cos(TAU*j/7)*rad+k*.0026
     const l=.28*(1-k/1800),c=q.kind==='heart'?pink:q.kind==='star'?amber:light
     place(fx,x,y,pos.z,l,l,l,c,time,time+j);dot(x,y,pos.z,c,2.45)
    }
   }
  }
  festival(time);dirty(fx);dirty(flags)
  haloGeo.setDrawRange(0,count);vertex.needsUpdate=colour.needsUpdate=size.needsUpdate=true
  camera(dt);r.render(s,cam)
 }
 function project(v){
  scratch.copy(v).project(cam)
  if(Math.abs(scratch.z)>1||Math.abs(scratch.x)>1||Math.abs(scratch.y)>1)return null
  return [(1+scratch.x)*w*.5,(1-scratch.y)*h*.5]
 }
 function screen(ride,seat){
  if(!Number.isInteger(seat)){
   const [x,z]=anchors[ride];return project(pos.set(x,2.1,z+8.6))
  }
  const parent=rides[ride]?.mount.seats[seat];if(!parent)return null
  parent.getWorldPosition(pos);pos.y+=1.2
  return project(pos)
 }
 const ray=new T.Raycaster()
 function click(e){
  const b=canvas.getBoundingClientRect()
  touch.set(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height)
  ray.setFromCamera(touch,cam)
  const list=[]
  for(let i=0;i<3;i++){
   const obj=rides[i].mount
   const result=ray.intersectObject(obj.group,true)
   if(result.length)list.push({i,d:result[0].distance})
  }
  if(list.length){
   const {i}=list.sort((a,b)=>a.d-b.d)[0]
   const seat=rides[i].mount.pick(ray)
   if(seat<0)select(i);else pickSeat(i,seat)
  }
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||drag)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan,drift,moved:false}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.hypot(dx,dy)>5)drag.moved=true
  if(drag.moved){
   pan=drag.pan-dx*.009;drift=clamp(drag.drift+dy*.005,-.25,.67)
  }
 }
 canvas.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const act=!drag.moved;drag=null
  if(act)click(e)
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.0013),.64,1.56)}
 function dispose(){
  if(closed)return
  closed=true;observer.disconnect();canvas.remove()
  for(const g of visitors)A.dispose(g)
  for(const a of people.values())A.dispose(a.g)
  for(const v of rides)v.mount.dispose()
  for(const m of mem)if(m.dispose)m.dispose()
  sun.shadow.dispose();s.clear();r.dispose();r.forceContextLoss()
 }
 const observer=new ResizeObserver(resize);observer.observe(el);el.prepend(canvas);resize()
 return {replace,show,draw,sync,burst,screen,dispose,cpu,reset(){pan=drift=0;zoom=1},image:()=>canvas.toDataURL('image/jpeg',.96),get works(){return rides.map(r=>r.work)}}
}
root.streetParkScene=create
})(window)
