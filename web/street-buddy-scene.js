// Street, room and portrait all share this rig. Its brick coordinates come from
// BuddyCore.figure and are never written back to the printable model.
;(function(root){
'use strict'
const {sin,cos,atan2,hypot,PI}=Math
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const arc=x=>atan2(sin(x),cos(x))
const ease=x=>x*x*(3-2*x)
const offsets=[0,-.63,.63,-1.26,1.26,-1.89,1.89,-2.52,2.52,PI]
const local=Symbol('local')
root.streetBuddyScene=function(people){
 const {THREE:T,StreetArt:A,B,LIB,BuddyCore:core}=root
 const pack=new T.Group(),pets=new Map()
 pack.name='街坊的伙伴';people.add(pack)
 const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)')
 const studs=new T.CylinderGeometry(.277,.296,.205,10)
 const shade=new T.PlaneGeometry(4.35,3.3)
 const shadeMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 st;void main(){st=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 st;void main(){gl_FragColor=vec4(.06,.08,.17,.44*(1.-smoothstep(.0,1.,length(st))));}'
 })
 const transform=new T.Matrix4(),angle=new T.Euler(),tint=new T.Color()
 let closed=false
 // Two draws for the entire animated animal, one for its contact shadow. The
 // neck, arms, feet and ear pivots transform whole bricks, never split faces.
 function rig(shape,key,phase){
  const group=new T.Group(),g=new T.Group(),patch=new T.Mesh(shade,shadeMat)
  group.name=shape.species;g.scale.setScalar(.254);patch.rotation.x=-PI/2
  group.add(g,patch);pack.add(group)
  const boxes=[],pins=[],parts=core.figure(shape).parts,top=Array(256)
  for(const p of parts)B.cells(p,(x,z)=>top[x+16*z]=p)
  const joints=[[0,0,0],[0,4.45,0],[-2.5,1.2,0],[2.5,1.2,0],[-3.55,3.7,.1],[3.55,3.7,.1],[-3,10.8,-1],[3,10.8,-1]]
  const bones=joints.map(()=>new T.Matrix4())
  function add(list,bone,color,x,y,z,w=1,h=1,d=1){
   const [u,v,q]=joints[bone]
   const m=new T.Matrix4().makeScale(w,h,d).setPosition(x-u,y-v,z-q)
   list.push({bone,color,m})
   return m
  }
  for(const p of parts){
   const [w,d]=B.footprint(p),t=B.types[p.id],h=.4*t.plates
   const bone=p.y===0?(p.x<8?2:3):
    p.y>=27&&shape.species!=='企鹅'&&(p.x<6||p.x>=10)?(p.x<6?6:7):
    p.y>=11?1:p.y>=4&&p.y<10&&w===1&&(p.x===4||p.x===11)?(p.x===4?4:5):0
   add(boxes,bone,p.color,p.x+w/2-8,.4*p.y+h/2,p.z+d/2-6.5,w-.035,h-.024,d-.035)
   if(t.family!=='Tile')B.cells(p,(x,z)=>{
    if(top[x+16*z]===p)add(pins,bone,p.color,x-7.5,.4*p.y+h+.089,z-6)
   })
  }
  // As with StreetArt.actor, the tiny catchlights and eyelids are animated
  // face details only. Sample the eyelid colour from the bricks above each eye.
  const lids=[]
  for(const x of [5,10]){
   const pad=parts.find(p=>p.z===8&&p.y===21&&x>=p.x&&x<p.x+B.footprint(p)[0])
   if(!pad)continue
   add(boxes,1,15,x-7.31,7.54,2.504,.23,.24,.054)
   lids.push(add(boxes,1,pad.color,x-7.5,7.66,.5,1,.72,.05))
   lids.push(add(boxes,1,pad.color,x-7.5,6.94,.5,1,.3,.05))
  }
  function batch(rows,geometry){
   const m=new T.InstancedMesh(geometry,A.plastic,rows.length)
   m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.boundingSphere=new T.Sphere(new T.Vector3(0,7,0),12)
   rows.forEach(({color},i)=>m.setColorAt(i,tint.set(LIB.e.colors[color].hex)))
   g.add(m)
   return function(){
    for(let i=0;i<rows.length;i++){
     const r=rows[i]
     m.setMatrixAt(i,transform.multiplyMatrices(bones[r.bone],r.m))
    }
    m.instanceMatrix.needsUpdate=true
   }
  }
  const body=batch(boxes,A.beveled(1,1,1)),details=batch(pins,studs)
  function joint(i,x,y,z,dy=0){
   const [u,v,w]=joints[i],m=bones[i]
   m.makeRotationFromEuler(angle.set(x,y,z,'YXZ')).setPosition(u,v+dy-(i>=6?4.45:0),w)
   if(i>=6)m.premultiply(bones[1])
  }
  const rabbit=shape.species==='长耳兔',bird=shape.species==='企鹅',dragon=shape.species==='幼龙'
  function pose(t,run,step,hop,look,gesture,still){
   const clock=still?1.75:t+phase,s=sin(step),stride=s*run
   const sway=sin(clock*2.55),nap=Math.max(0,cos(clock*1.52))**7
   const cheer=gesture==='hooray',wave=gesture==='hello',fly=gesture==='fly'
   const lift=cheer?1.42:fly?.65:hop
   const bounce=rabbit?.46:bird?.09:.17
   const wing=fly?1.55:cheer?1.93:dragon&&lift>.2?1.35+.44*sin(clock*11):.12+lift*.43
   const paw=wave?1.91+.25*sin(clock*8.4):wing
   const twitch=Math.max(0,cos(clock*3.14))**17
   const tilt=(wave?.099:0)+.044*sin(clock*1.27)+.062*look
   const bob=Math.abs(stride)*bounce
   g.position.y=lift+bob
   g.rotation.set((fly?.27:0)+.091*run,0,(bird?.16:.066)*stride)
   joint(1,-.042-.051*lift+.104*nap-.058*run,look,tilt,.031+.032*sway)
   const leg=rabbit?-.25*run:.39*stride
   joint(2,leg-.12*lift,0,-.1*lift)
   joint(3,(rabbit?leg:-leg)+.13*lift,0,.1*lift)
   joint(4,-.46*stride,wave||cheer?.34:0,-paw)
   joint(5,.46*stride,cheer?-.34:0,wing)
   if(fly||wave||cheer)bones[4].setPosition(-3.7,3.49,fly?.16:1.39)
   if(fly||cheer)bones[5].setPosition(3.7,3.49,fly?.16:1.39)
   joint(6,-.12*run-.18*twitch,0,.064+.08*twitch+.04*sway)
   joint(7,-.12*run+.13*twitch,0,-.061-.04*sway)
   const blink=!still&&!gesture&&cos(clock*1.71)>.995
   for(const lid of lids)lid.elements[14]=blink?2.546:.5
   patch.scale.setScalar(1-Math.min(.33,(lift+bob)*.15))
   body();details()
  }
  return {key,phase,group,g,patch,pose,idle:0,step:0,run:0,stuck:0,room:null}
 }

 // Find a clear spot in an arc beside the walker, starting on the near side.
 // In a narrow aisle shrink the radius before resorting to the last clear spot.
 function goal(user,bearing,radius,blocked){
  for(const scale of [1,.74,.49]){
   const r=radius*scale
   for(const d of offsets){
    const a=bearing+d,x=user.x+sin(a)*r,z=user.z+cos(a)*r
    if(!blocked||(!blocked(x,z)&&!blocked((x+user.x)/2,(z+user.z)/2)))return {x,z,a,r}
   }
  }
 }
 function move(p,u,t,dt,o,isLocal){
  const {group:g,patch}=p,angle=o.angle||0,still=!!reduced?.matches
  const portrait=!!o.portrait&&isLocal,walking=u.walking&&!portrait
  const instant=portrait||p.room!==(u.room||'')||!g.visible||hypot(g.position.x-u.x,g.position.z-u.z)>12
  p.idle=walking||instant?0:p.idle+dt
  const lap=still||walking||portrait?0:ease(clamp(((p.idle+p.phase)%24-8)/4.5,0,1))
  const home=(isLocal?angle:(u.yaw||0)+.39*sin(p.phase*2.71))-1.35
  const narrow=portrait&&root.innerWidth<root.innerHeight*.58
  const bearing=walking?(u.yaw||0)-2.29:home+2*PI*lap-(narrow?.12:0)
  const r=portrait?(narrow?3.62:3.92):o.indoor?3.28:3.82
  const aim=goal(u,bearing,r,o.blocked)
  if(!aim){g.visible=false;return}
  g.visible=true;p.room=u.room||''
  const prevX=g.position.x,prevZ=g.position.z
  let x=aim.x,z=aim.z
  if(!instant){
   // Travel around the player instead of making a straight cut through them.
   const a=atan2(prevX-u.x,prevZ-u.z),d=hypot(prevX-u.x,prevZ-u.z)
   const da=arc(aim.a-a),rate=1-Math.exp(-dt*(walking?12:7))
   const b=a+clamp(da*rate,-6.8*dt,6.8*dt)
   const radius=Math.max(1.55,d+(aim.r-d)*rate)
   x=u.x+sin(b)*radius;z=u.z+cos(b)*radius
   if(o.blocked){
    const n=Math.max(1,Math.ceil(hypot(x-prevX,z-prevZ)/.65))
    let ax=prevX,az=prevZ
    for(let i=1;i<=n;i++){
     const bx=prevX+(x-prevX)*i/n,bz=prevZ+(z-prevZ)*i/n
     if(!o.blocked(bx,az))ax=bx
     if(!o.blocked(ax,bz))az=bz
    }
    p.stuck=hypot(ax-x,az-z)>.37?p.stuck+dt:0
    if(p.stuck<.48&&!o.blocked(ax,az)){x=ax;z=az}
    else{x=aim.x;z=aim.z;p.stuck=0}
   }
  }
  const floor=o.shadow?.(x,z)??(o.indoor?0:.4)
  const speed=instant?0:hypot(x-prevX,z-prevZ)/Math.max(.001,dt)
  const turn=speed>.7?atan2(x-prevX,z-prevZ):home+1.62
  const yaw=instant?(portrait?angle:home+1.62):g.rotation.y+arc(turn-g.rotation.y)*(1-Math.exp(-dt*11))
  g.position.set(x,floor,z);g.rotation.y=yaw
  patch.position.y=o.indoor?.14:.055
  p.run=instant||still?0:p.run+(Math.min(1,speed/6)-p.run)*(1-Math.exp(-dt*17))
  p.step+=dt*(5.8+Math.min(12,speed*.73))
  const clock=t+p.phase
  const glance=clamp(arc(atan2(u.x-x,u.z-z)-yaw),-.77,.77)
  const look=portrait||still?0:glance*(.12+.85*Math.max(0,sin(clock*1.21))**3)+.11*cos(clock*1.68)
  const joy=Math.max(0,sin(clock*.79))**87
  const jump=Math.max(0,(u.y||0)-(o.shadow?.(u.x,u.z)??floor)-.12)
  const hop=portrait||still?0:Math.max(joy*.88,Math.min(1.86,jump*.65))
  p.pose(t,p.run,p.step,hop,look,portrait?o.pose:null,still)
 }
 let tickId=0
 function tick(t,dt,user,others=[],options={}){
  if(closed)return
  tickId++;pack.visible=!options.hidden
  const live=(u,id)=>{
   if(!u?.buddy||!Number.isFinite(u.x)||!Number.isFinite(u.z))return
   const isLocal=id===local
   if(!isLocal&&((u.room||'')!==(user.room||'')||hypot(user.x-u.x,user.z-u.z)>78))return
   let p=pets.get(id)
   if(!pack.visible){if(p){p.group.visible=false;p.updated=tickId}return}
   const b=u.buddy,key=[b.species,b.fur,b.ink,b.pattern,b.crown,b.outfit,b.shop,b.floor].join('|')
   if(p?.key!==key){
    let shape
    try{shape=core.shape(b)}catch{return}
    if(p)A.dispose(p.group)
    const phase=isLocal?0:[...String(id)].reduce((v,c)=>(v*31+c.charCodeAt(0))%5461,0)*197%5461/1000
    p=rig(shape,key,phase);pets.set(id,p)
   }
   p.updated=tickId
   move(p,u,t,clamp(dt||0,0,.15),options,isLocal)
  }
  live(user,local)
  for(const u of others)live(u,u.id)
  for(const [id,p] of pets)if(p.updated!==tickId){A.dispose(p.group);pets.delete(id)}
 }
 const caster=new T.Raycaster()
 function pick(ray){
  const p=pets.get(local)
  if(!pack.visible||!p?.group.visible||!ray)return false
  p.group.updateWorldMatrix(true,true)
  caster.ray.copy(ray.ray||ray)
  return caster.intersectObject(p.g,true).length>0
 }
 function dispose(){
  if(closed)return
  closed=true;A.dispose(pack);pack.clear();pets.clear()
  shade.dispose();shadeMat.dispose();studs.dispose()
 }
 return {tick,pick,dispose}
}
})(window)
