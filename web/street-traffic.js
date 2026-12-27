// The parked vehicle and the moving neighbour are assembled from the same
// studs as the printable garage. Scenery never enters a lot or its picking list.
function streetTraffic(scene,left,right,getGarage){
 'use strict'
 const C=DriveCore,T=THREE,A=StreetArt
 const group=new T.Group(),X=-12,Z=31.65
 scene.add(group)
 const plane=new T.PlaneGeometry(11,15)
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 st;void main(){vec2 d=abs(st);gl_FragColor=vec4(.075,.055,.138,.56*(1.-smoothstep(.63,1.,max(d.x,d.y))));}'})
 const silent=matchMedia('(prefers-reduced-motion: reduce)')
 function car(config,dir){
  const fig=C.figure(config),g=new T.Group(),body=A.kit(fig.parts,true),patch=new T.Mesh(plane,shade)
  body.position.z=.5
  for(const mesh of body.children)mesh.castShadow=false
  patch.rotation.x=-Math.PI/2;patch.position.y=.012
  g.add(body,patch);g.rotation.y=-dir*Math.PI/2;group.add(g)
  g.name=fig.name
  return g
 }
 let parked,visitor,signature='',nextCheck=-1,tick=0,dir=1,speed=0,x=3
 function garage(){
  const c=getGarage(),id=JSON.stringify(c)
  if(id===signature)return
  signature=id
  if(parked)A.dispose(parked)
  parked=car(c,-1);parked.position.set(X,.414,Z);parked.scale.setScalar(.576)
 }
 const clamp=q=>Math.min(1,Math.max(0,q))
 function depart(){
  if(visitor)A.dispose(visitor)
  const n=++tick
  visitor=car({style:n%3,paint:(n*3)%C.paints.length,front:(n+1)%3,tail:(n*2)%3,bits:C.patterns[n%C.patterns.length].bits},dir)
  speed=6
 }
 function update(t,dt,player,heroes,hidden,photo){
  group.visible=!hidden
  if(hidden)return
  if(t>nextCheck){garage();nextCheck=t+1100}
  if(!visitor)depart()
  visitor.visible=!silent.matches
  if(!visitor.visible)return
  let room=20,scale=1
  function yieldTo(p){
   if(p.room||Math.abs(p.z-24)>4.6)return
   const gap=(p.x-x)*dir
   if(gap>=-1)room=Math.min(room,gap-5.4)
   const amount=Math.max((Math.abs(gap)-3.8)/1.42,(Math.abs(p.z-24)-2.55)/1.38)
   scale=Math.min(scale,clamp(amount))
  }
  yieldTo(player)
  for(const {target:p} of heroes.values())yieldTo(p)
  const far=dir>0?right+15:left-15
  const desire=clamp(room/6)*8.5
  if(!photo){
   speed+=Math.max(-dt*17,Math.min(dt*5,desire-speed))
   x+=dir*Math.max(0,Math.min(room,speed*dt))
   if((far-x)*dir<.01){x=far;dir=-dir;depart()}
  }
  visitor.position.set(x,.243,24)
  visitor.scale.setScalar(.53*Math.max(.001,Math.min(clamp((right+15-x)/7),clamp((x-left+15)/7),scale)))
 }
 function pick(cast){
  if(!group.visible)return
  for(const g of [parked,visitor]){
   if(!g?.visible||g.scale.x<.2)continue
   if(cast.ray.distanceToPoint(g.position)<5&&cast.intersectObject(g.children[0],true).length)return g.name
  }
 }
 return {update,pick,blocked:(x,z)=>Math.abs(x-X)<4.42&&Math.abs(z-Z)<3.04}
}
