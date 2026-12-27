// Scenery lives in a separate group, never in the orderable models.
function streetAmbience({scene,camera,sun,fill,hemi,sky,redraw,shadeGeo,shadeMat}){
 const T=THREE,F=StreetFair,A=StreetArt,g=new T.Group(),night=new T.Group(),party=new T.Group()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const V=(...x)=>new T.Vector3(...x),C=c=>new T.Color(c)
 scene.add(g);g.add(night,party)
 const npc=F.makers.map((m,i)=>{
  const actor=A.actor({...PhotoEngine.defaults,...m.avatar},i===0?14:0)
  actor.traverse(o=>o.castShadow=false)
  actor.scale.setScalar(i===2?.83:.9)
  const patch=new T.Mesh(shadeGeo,shadeMat)
  patch.rotation.x=-Math.PI/2;g.add(actor,patch)
  const x=m.home+(i===0?-3:0),z=[14.4,16.8,14.3][i]
  return {id:i,x,z,route:x,lane:z,settle:true,still:0,hello:-20,yaw:0,dir:[-1,1,1][i],
   lo:[10,-24,-43][i],hi:[28,-10,-28][i],pause:[3,.12,7][i],actor,patch}
 })
 const worldTint={value:0},evening=A.plastic.clone()
 evening.onBeforeCompile=shader=>{
  shader.uniforms.streetLight=worldTint
  shader.vertexShader='varying float windowZone;\n'+shader.vertexShader.replace('#include <project_vertex>',[
   'windowZone=0.;',
   '#ifdef USE_INSTANCING',
   'vec3 centre=instanceMatrix[3].xyz;',
   'if(centre.z>0.3 && centre.z<2.08 && centre.y>1.55 && centre.y<11.5)windowZone=1.;',
   '#endif',
   '#include <project_vertex>'
  ].join('\n'))
  const ice=C(LIB.e.colors[212].hex),blue=C(LIB.e.colors[1].hex),gold=C(LIB.e.colors[14].hex)
  shader.fragmentShader='uniform float streetLight; varying float windowZone;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',[
   '#ifdef USE_COLOR',
   'float warmWindow = 1.-smoothstep(.015,.036,distance(diffuseColor.rgb,vec3('+ice.toArray().join(',')+')));',
   'warmWindow = max(warmWindow,1.-smoothstep(.012,.034,distance(diffuseColor.rgb,vec3('+blue.toArray().join(',')+'))));',
   'float lightTrim = 1.-smoothstep(.015,.036,distance(diffuseColor.rgb,vec3('+gold.toArray().join(',')+')));',
   'outgoingLight = mix(outgoingLight,vec3(1.25,.64,.16),warmWindow*streetLight*windowZone*.93)+vec3(1.,.51,.17)*lightTrim*streetLight*.45;',
   '#endif',
   '#include <opaque_fragment>'
  ].join('\n'))
 }
 const tex=document.createElement('canvas');tex.width=tex.height=128
 const ctx=tex.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#fff');grad.addColorStop(.13,'#ffffffad');grad.addColorStop(.38,'#ffffff47');grad.addColorStop(.72,'#ffffff12');grad.addColorStop(1,'#fff0')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const glow=new T.CanvasTexture(tex)
 const halo=new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,color:0xffac43})
 const pool=new T.MeshBasicMaterial({color:0xffac5f,map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false})
 const floor=new T.PlaneGeometry(16,14),lamp=A.beveled(1.06,1.53,1.05),core=new T.MeshBasicMaterial({color:0xffefae})
 for(const [x,z] of [[-55.8,10],[-23.8,10],[8.2,10],[40.2,10],[67,32]]){
  const bulb=new T.Mesh(lamp,core);bulb.position.set(x,8.16,z+.08)
  const light=new T.Sprite(halo);light.position.set(x,8.1,z+.83);light.scale.setScalar(9.5)
  const ground=new T.Mesh(floor,pool);ground.rotation.x=-Math.PI/2;ground.position.set(x,.434,z+3)
  night.add(bulb,light,ground)
 }
 // Distant warm stars and close fireflies stay in world space while orbiting.
 const sparkPts=[],sparks=new T.BufferGeometry()
 function fract(n){return n-Math.floor(n)}
 for(let i=0;i<1600;i++){
  const a=fract(129.654*i)*6.283,b=fract(6.321*i)*1.07+.045
  sparkPts.push(186*Math.cos(b)*Math.cos(a),186*Math.sin(b),186*Math.cos(b)*Math.sin(a))
 }
 sparks.setAttribute('position',new T.Float32BufferAttribute(sparkPts,3))
 const starMat=new T.PointsMaterial({color:0xfff5df,transparent:true,fog:false,size:.89,depthWrite:false})
 const stars=new T.Points(sparks,starMat);night.add(stars)
 const dustGeo=A.beveled(.11,.145,.12),dust=new T.InstancedMesh(dustGeo,new T.MeshBasicMaterial({color:0xffed97,transparent:true}),135)
 dust.frustumCulled=false;night.add(dust)
 const matrix=new T.Matrix4()
 // String lights are hand placed between lamp posts, with a shallow catenary.
 const line=[],bulbs=[]
 for(let i=0;i<=128;i++){
  const u=i/32-Math.floor(i/32),x=i-55.8,y=13.75-2.05*Math.sin(Math.PI*u)
  line.push(V(x,y,9.9))
  if(i%2===0)bulbs.push([x,y-.28,9.9])
 }
 const wire=new T.Line(new T.BufferGeometry().setFromPoints(line),new T.LineBasicMaterial({color:0x443744}))
 const lamps=new T.InstancedMesh(A.beveled(.36,.61,.36),new T.MeshBasicMaterial(),bulbs.length)
 const lampCaps=new T.InstancedMesh(A.beveled(.41,.13,.41),A.plastic,bulbs.length)
 bulbs.forEach(([x,y,z],i)=>{
  lamps.setMatrixAt(i,matrix.makeTranslation(x,y,z));lampCaps.setMatrixAt(i,matrix.makeTranslation(x,y+.28,z))
  lamps.setColorAt(i,C([0xffc352,0xff7353,0xffe5ab,0x5effd0,0xffa4cf,0xffe5ab][i%6]));lampCaps.setColorAt(i,C(0x40354c))
 })
 for(let i=0;i<5;i++){
  const pole=new T.Mesh(A.beveled(.16,4.25,.16),new T.MeshPhongMaterial({color:0x444455}))
  pole.position.set(-55.8+i*32,11.7,10);party.add(pole)
 }
 party.add(wire,lamps,lampCaps)
 const skies=new T.Group();g.add(skies)
 const floaters=new T.InstancedMesh(A.beveled(.98,1.36,.98),new T.MeshBasicMaterial(),110)
 const feet=new T.InstancedMesh(A.beveled(.8,.25,.8),new T.MeshBasicMaterial({color:0xffac47}),110)
 floaters.frustumCulled=feet.frustumCulled=false
 for(let i=0;i<110;i++)floaters.setColorAt(i,C([0xff7953,0xffe4ac,0xffab46,0xffaa9c][i%4]))
 skies.add(floaters,feet)
 const rockets=new T.Group();g.add(rockets)
 const burst=new T.InstancedMesh(A.beveled(.28,.39,.26),new T.MeshBasicMaterial({fog:false}),240)
 burst.frustumCulled=false;rockets.add(burst)
 for(let i=0;i<burst.count;i++)burst.setColorAt(i,C([0xffd270,0x79ffe1,0xff93c6,0xadccff,0xfff8bc][Math.floor(i/48)]))
 let mode='day',atmosphere,phase='',items=[],models=[],begin=-50,freeze=false
 const vector=hex=>V(...C(hex).convertLinearToSRGB().toArray())
 function weather(key){
  phase=key;const u=sky.material.uniforms
  const a=atmosphere||{},isNight=key==='night',dusk=key==='dusk'
  const profile=isNight?['#100f47','#624787','#554c88',0xffd0ad,0x9294ff,0xaec9ff,0x966ca5,1.18,.57,1.13]:
    dusk?['#a380ce','#ffcf97','#ffc5ad',0xffae78,0xdbbdff,0xffeddf,0xe1aafa,2.1,.86,1.37]:
    [a.zenith||'#349ff5',a.horizon||'#dcf7ff',a.fog||'#bce7fc',a.sun||0xfff3d8,a.fill||0xd5f0ff,0xfffcf7,0xc9d9fb,2.27,.77,1.74]
  u.zenith.value.copy(vector(profile[0]));u.horizon.value.copy(vector(profile[1]))
  scene.fog.color.set(profile[2]);scene.fog.density=isNight?.0076:.0081
  sun.color.set(profile[3]);fill.color.set(profile[4]);hemi.color.set(profile[5]);hemi.groundColor.set(profile[6])
  sun.intensity=profile[7];fill.intensity=profile[8];hemi.intensity=profile[9]
  worldTint.value=isNight?1:dusk?.52:0
  halo.opacity=isNight?.92:.56;pool.opacity=isNight?.45:.16
  starMat.opacity=isNight?.97:.28
  night.visible=isNight||dusk
  redraw()
 }
 function reseat(){
  for(const p of npc){p.settle=true;p.spot=null;p.greeted=false;p.hello=-20;p.still=0}
 }
 function reset(a){atmosphere=a;phase='';reseat();redraw()}
 function time(key){if(['day','night','dusk','cycle'].includes(key))mode=key;phase='';redraw()}
 function festival(value,animate=false){
  if(animate)begin=performance.now()/1000
  items=value
  models.forEach(A.dispose)
  models=items.map(item=>{
   const parts=F.kit(item).parts.filter(p=>p.y>=7)
   const model=A.kit(parts,true)
   for(const m of model.children){m.castShadow=false;m.material=evening}
   model.scale.setScalar(.265)
   g.add(model);return model
  })
  redraw()
 }
 function play(){begin=performance.now()/1000;redraw()}
 // The volume follows the player in integer slices, keeping individual
 // flakes fixed in world space while travelling. One instanced draw call.
 let season='clear'
 const particles=new T.InstancedMesh(A.beveled(.16,.15,.11),new T.MeshBasicMaterial({toneMapped:false}),800)
 particles.frustumCulled=false;g.add(particles)
 function effect(value){
  if(!['clear','snow','petals','leaves'].includes(value))return
  season=value
  const shades={snow:[0xffffff,0xe8fcff,0xfffcf2],petals:[0xffc0d5,0xffeaf8,0xff96ca],leaves:[0xffb63a,0xff7e3e,0xbd4228]}
  particles.count=value==='snow'?800:355
  if(shades[value]){
   for(let i=0;i<particles.count;i++)particles.setColorAt(i,C(shades[value][i%3]))
   particles.instanceColor.needsUpdate=true
  }
  redraw()
 }
 const leafScale=V()
 function drifting(t,player){
  particles.visible=season!=='clear'
  if(!particles.visible)return
  const snow=season==='snow'
  for(let i=0;i<particles.count;i++){
   const speed=.7+fract(i*.354)*.6
   const x=player.x-34+68*fract(i*.3213456+(t*(snow?.008:.026)-player.x/68))+Math.cos(t*speed+i)*(snow?.36:1.8)
   const y=35*fract(i*7.312731-speed*t*(snow?.059:.078))+.54
   const z=player.z-27+54*fract(i*.798348-player.z/54)+.76*Math.sin(t*speed+i*.6)
   const a=.53+.59*fract(i*.754211)
   matrix.makeRotationZ(t*speed+i)
   matrix.scale(snow?leafScale.setScalar(a):leafScale.set(a*2.2,a*1.2,.55*a))
   particles.setMatrixAt(i,matrix.setPosition(x,y,z))
  }
  particles.instanceMatrix.needsUpdate=true
 }
 // A resident waits at a fixed, walkable spot to one side of a visitor's
 // route. Keep the route separate so a passer-by cannot push them down the
 // street, and hold that spot until the visitor has actually walked past.
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
 function free(stand,x,z){
  if(z>=13.7||!stand)return true
  const ground=stand(x,z)
  return !ground.blocked&&ground.floor<.8
 }
 function waitSpot(p,player,{angle=0,stand,heroes,bot}){
  const {x:px,z:pz,walking,yaw}=player
  const dist=Math.hypot(px-p.route,pz-p.lane)
  if(dist>15.5&&Math.hypot(px-p.x,pz-p.z)>10)return null
  const c=Math.cos(angle),s=Math.sin(angle)
  const du=walking?Math.sin(yaw):0,dv=walking?Math.cos(yaw):0,side=du*c-dv*s
  const others=[]
  for(const q of npc)if(q.travelling&&q.actor.visible)others.push(q.actor.position)
  if(heroes)for(const {g} of heroes.values())if(g.visible&&Math.abs(g.position.x-p.x)<15)others.push(g.position)
  const gap=(d,r)=>Math.max(0,r-d)**2
  function risk(x,z){
   const dx=x-px,dz=z-pz
   const across=dx*c-dz*s,depth=dx*s+dz*c
   const ahead=Math.max(0,dx*du+dz*dv)
   const path=Math.hypot(dx-ahead*du,dz-ahead*dv)
   let cost=gap(path,walking?4.15:4.8)*95
   // In the foreground a second head can mask the player even when their
   // feet are well apart. Also keep the guide's screen-right seat free.
   if(walking){
    // Wait behind a crossing visitor when possible. Testing against their
    // full route avoids repeatedly fleeing a short moving target.
    if(ahead>0&&side*(du*dz-dv*dx)>0&&Math.abs(side)>.54)cost+=11
   }else{
    const near=Math.max(0,1-Math.max(0,Math.abs(depth)-7)*.125)
    cost+=gap(Math.abs(across),4.74)*(depth>0?52:12)*near
    if(bot?.visible)cost+=gap(Math.abs(across-3.86),3.35)*15*near
    if(bot?.visible)cost+=gap(Math.hypot(x-bot.position.x,z-bot.position.z),3.44)*13
    // Don't choose the other side of a stationary visitor if the direct
    // route would have to cross them. Their last step may have closed an
    // otherwise clear path to a previously chosen waiting place.
    if(!p.settle){
     const a=x-p.x,b=z-p.z
     const t=clamp(((px-p.x)*a+(pz-p.z)*b)/Math.max(.001,a*a+b*b),0,1)
     if(t>0)cost+=gap(Math.hypot(p.x+t*a-px,p.z+t*b-pz),3.95)*31
    }
   }
   for(const q of others){
    const u=x-q.x,v=z-q.z
    cost+=gap(Math.hypot(u,v),4.35)*54
    if(!walking&&Math.abs(u*s+v*c)<9)cost+=gap(Math.abs(u*c-v*s),4.38)*23
   }
   return cost
  }
  if(p.spot&&dist<12.8&&risk(p.spot.x,p.spot.z)<2&&free(stand,p.spot.x,p.spot.z))return p.spot
  if(!p.spot&&dist>13.5)return null
  if(risk(p.route,p.lane)<2)return null
  let spot=p.spot,best=Infinity
  // Candidate x's are local to this maker's block. Visitors in motion get
  // a clear lane; a stationary visitor gets an adjacent place to chat.
  for(const z of [p.lane,14.35,10.45,9.66,19.48]){
   for(const u of [p.route,p.x,p.route-2.2,p.route+2.2,p.route-4.4,p.route+4.4,px-5.35,px+5.35,px-8.35,px+8.35,p.lo,p.hi]){
    const x=clamp(u,p.lo,p.hi)
    const move=Math.hypot(x-p.x,z-p.z)
    let score=risk(x,z)+move+Math.hypot(x-p.route,z-p.lane)*.68
    if(p.spot&&Math.hypot(x-p.spot.x,z-p.spot.z)<.34)score-=1.5
    if(score<best&&free(stand,x,z)){spot={x,z};best=score}
   }
  }
  return spot
 }
 function stroll(p,t,dt,player,celebrating,ctx){
  const {id:i}=p
  const d=Math.hypot(player.x-p.route,player.z-p.lane)
  const speed=i===0?2.2:2.6
  if(d>10.8&&!p.spot&&!celebrating&&!reduced.matches){
   if(p.pause>0)p.pause-=dt
   else{
    p.route+=p.dir*speed*dt
    if(p.route>p.hi||p.route<p.lo){p.route=clamp(p.route,p.lo,p.hi);p.dir*=-1;p.pause=3.8}
   }
  }
  p.spot=waitSpot(p,player,ctx)
  let tx=p.spot?.x??p.route,tz=p.spot?.z??p.lane
  if(!p.settle&&p.z<13.7&&!free(ctx.stand,tx,p.z)){
   // Step back onto the unobstructed sidewalk before crossing a planter.
   tx=p.x;tz=13.9
  }
  const len=Math.hypot(tx-p.x,tz-p.z)
  const hurry=p.spot?10.8:len>.9?4.2:speed
  const k=p.settle||len<.015?1:Math.min(1,dt*hurry/len,p.spot||len>.4?1-Math.exp(-dt*12):1)
  let x=p.x+(tx-p.x)*k,z=p.z+(tz-p.z)*k
  if(!free(ctx.stand,x,z)){
   if(free(ctx.stand,x,p.z))z=p.z
   else{x=p.x;z=p.z+Math.max(0,Math.min(13.9-p.z,dt*hurry))}
  }
  // If a visitor changes direction at the last second slide along the
  // contact circle. Never change their movement or network coordinates.
  const dx=x-player.x,dz=z-player.z,r=Math.hypot(dx,dz)
  const lens=ctx.angle??0,behind=dx*Math.sin(lens)+dz*Math.cos(lens)<.15
  if(r<3.93&&!player.walking&&behind&&!p.settle&&Math.hypot(p.x-player.x,p.z-player.z)>3.92){
   x=p.x;z=p.z
  }else if(r<3.93){
   const a=Math.atan2(dz,dx)
   for(let j=0;j<=112;j++){
    const u=a+Math.ceil(j/2)*(j%2?1:-1)*Math.PI/56
    const bx=player.x+Math.cos(u)*3.93,bz=player.z+Math.sin(u)*3.93
    if(bz<9.66||bz>19.56||!free(ctx.stand,bx,bz))continue
    x=bx;z=bz;break
   }
  }
  const l=Math.hypot(x-p.x,z-p.z)
  if(!p.settle&&l>dt*21){
   const q=dt*21/l,a=p.x+(x-p.x)*q,b=p.z+(z-p.z)*q
   if(Math.hypot(a-player.x,b-player.z)>3.23&&free(ctx.stand,a,b)){x=a;z=b}
  }
  const step=Math.hypot(x-p.x,z-p.z)
  const walk=!p.settle&&step>.24*dt
  const close=Math.hypot(x-player.x,z-player.z)<9.4
  const a=walk?Math.atan2(x-p.x,z-p.z):close?Math.atan2(player.x-x+Math.sin(lens)*6,player.z-z+Math.cos(lens)*6):reduced.matches?0:Math.sin(t*.6+i*2)*.43
  p.yaw=p.settle||reduced.matches?a:p.yaw+Math.atan2(Math.sin(a-p.yaw),Math.cos(a-p.yaw))*(1-Math.exp(-dt*(walk?10:6)))
  p.x=x;p.z=z;p.settle=false
  if(d>13)p.greeted=false
  p.still=close&&!walk&&!player.walking&&!celebrating?p.still+dt:0
  if(!p.greeted&&p.still>.46+i*.11){p.greeted=true;p.hello=t}
  return walk
 }
 function tick(t,player,dt,editing,bird,ctx={}){
  const cycle=(Date.now()/1000%900)
  const light=editing?'day':mode==='cycle'?(cycle<450?'day':cycle<600?'dusk':'night'):mode
  if(light!==phase)weather(light)
  g.visible=!editing
  if(editing)return
  const s=reduced.matches?0:t
  drifting(s,player)
  const age=t-begin,celebrating=age>=0&&age<14
  for(const p of npc){
   if(p.travelling){p.settle=true;p.spot=null;continue}
   const {id:i,actor,patch}=p
   const walk=!freeze&&!ctx.portrait&&stroll(p,t,dt,player,celebrating,ctx)
   const dance=celebrating&&!reduced.matches
   const jump=dance?Math.max(0,Math.sin(6*s+i*1.3))*.9:0
   actor.position.set(p.x,.4+jump,p.z);patch.position.set(p.x,.455,p.z)
   actor.rotation.y=p.yaw;actor.userData.pose(walk&&!reduced.matches,dance,dt)
   if(!dance&&!walk&&!ctx.portrait&&!reduced.matches&&p.still>0&&t-p.hello<1.84)actor.userData.act('wave',t-p.hello)
   actor.visible=patch.visible=!bird&&Math.abs(p.x-player.x)<56
  }
  if(night.visible){
   stars.position.copy(camera.position)
   for(let i=0;i<dust.count;i++){
    const x=-58+fract(i*7.431)*128+1.3*Math.cos(i+s*.45)
    const y=.65+fract(i*2.934)*8+.56*Math.sin(i*83+s*.82)
    const z=10+fract(i*13.542)*24+Math.sin(s*.55+i)
    const a=.64+.55*Math.cos(i*45+s*2)
    dust.setMatrixAt(i,matrix.makeScale(a,a,a).setPosition(x,y,z))
   }
   dust.instanceMatrix.needsUpdate=true
  }
  party.visible=items.length>0
  models.forEach((model,i)=>{
   const {index}=items[i]
   model.position.set([4.6,-13.2,-27.5][index],7.4+.28*Math.cos(s*1.4+i*2),11)
   model.rotation.set(.02,Math.sin(s*.45+i)*.22,.035*Math.sin(s+i))
  })
  skies.visible=items.length===3||celebrating
  if(skies.visible){
   for(let i=0;i<floaters.count;i++){
    const x=-80+fract(i*3.776)*164+Math.sin(s*.41+i)*2.1
    const y=5+fract(i*.157+s*.013)*51,z=-6-fract(i*.513)*76
    floaters.setMatrixAt(i,matrix.makeRotationY(i+s*.2).setPosition(x,y,z))
    feet.setMatrixAt(i,matrix.setPosition(x,y-.79,z))
   }
   floaters.instanceMatrix.needsUpdate=feet.instanceMatrix.needsUpdate=true
  }
  rockets.visible=celebrating&&!reduced.matches
  if(rockets.visible){
   for(let i=0;i<burst.count;i++){
    const k=Math.floor(i/48),theta=(i%24)*Math.PI/12,life=(age+k*.65)%3.6/3.6
    const r=(i%48<24?9:5.3)*(1-(1-life)**3),size=Math.min(1,life*32)*(1-life**3)*1.6
    const x=player.x+[-21,7,22,-7,37][k]+Math.cos(theta)*r
    const y=[19,24,21,18,25][k]+Math.sin(theta)*r-4.4*life**2
    const z=4-2*k+Math.cos(i*7)*3*life
    burst.setMatrixAt(i,matrix.makeScale(size,size,size).setPosition(x,y,z))
   }
   burst.instanceMatrix.needsUpdate=true
  }
 }
 function pick(ray){
  if(!g.visible)return
  for(const p of npc){
   if(!p.actor.visible)continue
   const v=p.actor.position.clone();v.y+=2.8
   if(ray.distanceToPoint(v)<2.12)return p.id
  }
 }
 function markers(project){
  return npc.filter(p=>p.actor.visible).map(({id,actor:{position:p}})=>({id,...project(p.x,p.y+6.2,p.z)}))
 }
 return {tick,pick,markers,reset,reseat,festival,play,time,effect,get season(){return season},get mode(){return mode},get phase(){return phase},
  get material(){return worldTint.value?evening:A.plastic},
  get animated(){return !reduced.matches},
  pause(v){freeze=v},get residents(){return npc}}
}
