// Temporarily move the chosen resident from its usual path to the people
// layer. That layer also visits interiors. This private outing is not a peer.
function streetOutingScene(people,ambience,stand,redraw){
 'use strict'
 const {cos,sin,hypot}=Math,V=THREE.Vector3
 let mate=null,room=null,base=0
 function invite(i){
  const next=ambience.residents[i]||null
  if(next===mate)return
  if(mate){
   mate.travelling=false
   mate.actor.visible=mate.patch.visible=false
   mate.parent.add(mate.actor,mate.patch)
  }
  mate=next;room=null
  if(mate){
   mate.parent=mate.actor.parent;mate.travelling=true
   people.add(mate.actor,mate.patch)
  }
  redraw()
 }
 const candidates=[0,.64,-.64,1.24,-1.24,1.93,-1.93,2.56,-2.56,Math.PI]
 function tick(dt,player,angle,portrait,editing,inside,bird,mode){
  if(!mate)return
  const {actor:g,patch}=mate
  const show=!editing&&(!inside?!bird&&(!portrait||portrait.people):mode==='table')
  if(!show){g.visible=patch.visible=false;room=null;return}
  const yaw=portrait?angle:inside?.16:angle
  const radius=portrait?3.95:4.3
  let spot
  for(const delta of candidates){
   const x=player.x-cos(yaw+delta)*radius,z=player.z+sin(yaw+delta)*radius
   if(inside?(Math.abs(x)>19||Math.abs(z)>12):(x< -69||x>85||z< -23||z>35))continue
   const support=stand(x,z)
   if(support.blocked||support.floor>1.5)continue
   spot={x,z,y:support.floor}
   break
  }
  if(!spot){g.visible=patch.visible=false;room=null;return}
  const v=g.position,dist=hypot(v.x-spot.x,v.z-spot.z)
  const snap=!!portrait||room!==player.room||dist>11
  room=player.room
  const k=snap?1:1-Math.exp(-dt*8)
  let x=v.x+(spot.x-v.x)*k,z=v.z+(spot.z-v.z)*k
  if(!snap&&(stand(x,z).blocked||hypot(x-player.x,z-player.z)<2.55)){x=spot.x;z=spot.z}
  const dx=x-v.x,dz=z-v.z,moving=!snap&&dist>.4
  v.set(x,spot.y,z);patch.position.set(x,v.y+(inside?.14:.055),z)
  const direction=portrait?portrait.look?angle:player.yaw:moving?Math.atan2(dx,dz):yaw+.27
  g.rotation.y+=Math.atan2(Math.sin(direction-g.rotation.y),Math.cos(direction-g.rotation.y))*(snap?1:1-Math.exp(-dt*14))
  g.userData.pose(moving,false,dt,portrait?.pose)
  g.visible=patch.visible=true
 }
 function pick(ray){
  if(mate?.actor.visible&&ray.distanceToPoint(new V().copy(mate.actor.position).add(new V(0,2.6,0)))<1.94)return true
  return false
 }
 return {invite,tick,pick}
}
