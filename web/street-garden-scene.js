// Living planters are scenery. Their private owners and stage clocks are
// handled by the garden service. Ray tests also cover the original planters.
function streetGardenScene(scene,lots,redraw){
 'use strict'
 const T=THREE,A=StreetArt,C=StreetGardenCore
 const group=new T.Group(),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const beds=lots.map(l=>({k:+l.key,x:l.cx+4.65,z:11.4,old:new T.Vector3(l.cx-(Math.abs(l.cx/16)%2?6.8:7.9),1.42,11.4)}))
 const drop=new T.SphereGeometry(.22,8,8)
 const mat=new T.MeshBasicMaterial({color:0x94edff})
 scene.add(group)
 function update(state,now){
  for(const b of beds){
   const f=state.beds[b.k],stage=f?C.stage(f,now):0
   const key=f?f.id+':'+C.code(f.seed)+'/'+stage:''
   if(key===b.key)continue
   const grow=!!b.key
   b.key=key
   if(b.g){A.dispose(b.g);b.g=null}
   if(f){
    const kit=C.kit(f.seed,stage),parts=kit.parts.filter(p=>p.y>=4).map(p=>({...p,y:p.y-4}))
    const g=b.g=A.kit(parts,true),time=performance.now()
    g.position.set(b.x,.44,b.z)
    b.age=grow?time:time-1800
    b.scale=.285;b.stage=stage;b.h=g.userData.max*b.scale
    g.scale.setScalar(b.scale);group.add(g)
    for(const o of g.children)o.castShadow=false
    b.motes=[]
    if(!reduced.matches&&grow)for(let i=0;i<14;i++){
     const m=new T.Mesh(drop,mat)
     g.add(m);b.motes.push(m)
    }
   }
   redraw()
  }
 }
 function tick(t,hide,photo){
  group.visible=!hide
  if(hide)return
  for(const b of beds)if(b.g){
   const u=Math.min(1,Math.max(0,(t-b.age)/1350))
   if(!photo&&!reduced.matches){
    const q=1+Math.sin(Math.PI*3*u)*(1-u)*.21
    b.g.scale.setScalar(b.scale*q)
    b.g.rotation.y=.09*Math.sin(t/1400+b.x)
   }
   if(!b.motes.length)continue
   if(u>=1||photo){
    b.motes.forEach(m=>m.removeFromParent());b.motes=[];continue
   }
   b.motes.forEach((m,i)=>{
    const r=3+u*(i%3+5)
    m.position.set(Math.cos(i*2.4)*r,4+(i%6+8)*Math.sin(Math.PI*u)+b.h*u*3,-1+Math.sin(i*2.4)*r)
    m.scale.setScalar((1-u)*2)
   })
  }
 }
 function pick(ray){
  if(!group.visible)return
  const v=new T.Vector3()
  for(const b of beds){
   if(b.g&&ray.distanceToPoint(v.set(b.x,1+b.h*.7,b.z))<1.78)return b.k
   if(ray.distanceToPoint(b.old)<1.22)return b.k
  }
 }
 function blocked(x,z){return beds.some(b=>b.g&&Math.abs(x-b.x)<1.96&&Math.abs(z-b.z)<1.67)}
 return {pick,tick,update,blocked}
}
