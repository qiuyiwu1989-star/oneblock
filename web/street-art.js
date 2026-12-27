// Visual kit for the promenade. Only the plots and their real part instances go into a kit.
(function(){
'use strict'
const T=THREE, cache=new Map(), palette=c=>typeof c==='number'?LIB.e.colors[c].hex:c
const plastic=new T.MeshPhongMaterial({shininess:46,specular:0x22242a})
const peg=new T.LatheGeometry([[.3,0],[.3,.175],[.285,.205],[.254,.214],[0,.214]].map(a=>new T.Vector2(...a)),12)
// All chamfers have the same topology and normals. Derive the corner
// directions once, then resize the shared pattern for each new block size.
const cube=new T.BoxGeometry(1,1,1,3,3,3)
const corners=cube.attributes.position.array.map(Math.sign)
const directions=new Float64Array(corners.length)
for(let i=0;i<corners.length;i+=3){
 const a=cube.attributes.position.array
 const n=new T.Vector3(...[i,i+1,i+2].map(k=>corners[k]*(Math.abs(a[k])<.4?0:1))).normalize()
 n.toArray(directions,i);cube.attributes.normal.setXYZ(i/3,n.x,n.y,n.z)
}
function beveled(w,h,d){
 const k=[w,h,d].join()
 if(cache.has(k))return cache.get(k)
 const g=cube.clone(),a=g.attributes.position.array,r=Math.min(.05,w*.2,h*.2,d*.2)
 const x=w/2-r,y=h/2-r,z=d/2-r
 for(let i=0;i<a.length;i+=3){
  a[i]=corners[i]*x+directions[i]*r
  a[i+1]=corners[i+1]*y+directions[i+1]*r
  a[i+2]=corners[i+2]*z+directions[i+2]*r
 }
 cache.set(k,g);return g
}
// On software renderers, hundreds of individually sized shoreline blocks can
// use a single unit box. Scale the instances, retaining their world bounds.
const simpleBox=new T.BoxGeometry(1,1,1)
const distantPeg=new T.LatheGeometry([[.3,0],[.3,.175],[.254,.214],[0,.214]].map(a=>new T.Vector2(...a)),8)
function batch(compact=false){
 const groups=new Map()
 function add(g,c,x,y,z,ref,rx=0,ry=0,rz=0,size){
  if(compact&&g===peg)g=distantPeg
  if(!groups.has(g))groups.set(g,[])
  groups.get(g).push({c,x,y,z,ref,rx,ry,rz,size})
 }
 function box(c,x,y,z,w,h,d,ref,rx,ry,rz){
  if(compact)return add(simpleBox,c,x,y+h/2,z,ref,rx,ry,rz,[w-.026,h-.018,d-.026])
  add(beveled(w-.026,h-.018,d-.026),c,x,y+h/2,z,ref,rx,ry,rz)
 }
 function brick(c,x,y,z,w,h,d,studs=true){
  box(c,x,y,z,w,h,d)
  if(studs)for(let u=.5;u<w;u++)for(let v=.5;v<d;v++)add(peg,c,x-w/2+u,y+h-.01,z-d/2+v)
 }
 function flush(parent,mat=plastic){
  const matrix=new T.Matrix4(),tint=new T.Color(),scale=new T.Vector3()
  for(const [g,items] of groups){
   const m=new T.InstancedMesh(g,mat,items.length)
   m.castShadow=m.receiveShadow=true
   m.userData.refs=items.map(p=>p.ref)
   items.forEach(({c,x,y,z,rx,ry,rz,size},i)=>{
    matrix.makeRotationFromEuler(new T.Euler(rx,ry,rz));matrix.setPosition(x,y,z)
    if(size)matrix.scale(scale.fromArray(size))
    m.setMatrixAt(i,matrix);m.setColorAt(i,tint.set(palette(c)))
   })
   parent.add(m)
  }
  groups.clear()
 }
 return {add,box,brick,flush}
}
function dispose(group){
 group.removeFromParent()
 group.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
}
function kit(parts,section=false){
 // For the split view, the full assembly has already passed KitCheck.
 // Render the exposed studs on each floor, even under another floor.
 const g=new T.Group(),b=batch(),last=Array(256).fill(null)
 let max=0
 if(!section){
  const v=B.check(parts);max=v.max
  for(let i=0;i<256;i++)last[i]=v.last[i]
 }else for(const part of parts){
  const top=part.y+B.types[part.id].plates
  max=Math.max(max,top)
  B.cells(part,(x,z)=>{last[x+16*z]={part,top}})
 }
 const piles=Array.from({length:256},()=>[])
 for(const p of parts){
  const [w,d]=B.footprint(p),t=B.types[p.id],h=t.plates*.4
  b.box(p.color,p.x+w/2-8,p.y*.4,p.z+d/2-8,w,h,d,p)
  B.cells(p,(x,z)=>{
   piles[x+16*z].push([p.y*.4,p.y*.4+h])
   if(t.family!=='Tile'&&last[x+16*z].part===p)b.add(peg,p.color,x-7.5,p.y*.4+h-.01,z-7.5,p)
  })
 }
 b.flush(g);g.userData={piles,max:max*.4,last}
 return g
}
// Street-only displays for slower devices. The original kit stays
// available for input, collision, close-ups, construction and photographs.
// Work in plate units. The empty border also makes edge and floor checks
// unambiguous for overhangs, arches and openings.
function streetModels(parts,{max,last}){
 const stride=18*18,occupied=new Uint8Array(stride*(Math.round(max/.4)+2))
 const cell=(x,z,y)=>x+1+18*(z+1)+stride*(y+1)
 for(const p of parts){
  const h=B.types[p.id].plates
  B.cells(p,(x,z)=>{
   let i=cell(x,z,p.y)
   for(let t=0;t<h;t++,i+=stride)occupied[i]=1
  })
 }
 const exposedParts=[]
 for(const p of parts){
  const t=B.types[p.id]
  let exposed=false
  B.cells(p,(x,z)=>{
   let i=cell(x,z,p.y)
   if(!occupied[i-stride]||!occupied[i+stride*t.plates])exposed=true
   for(let a=0;!exposed&&a<t.plates;a++,i+=stride)
    if(!occupied[i+1]||!occupied[i-1]||!occupied[i+18]||!occupied[i-18])exposed=true
  })
  if(exposed)exposedParts.push(p)
 }
 function surface(compact){
  const g=new T.Group(),b=batch(compact)
  for(const p of exposedParts){
   const [w,d]=B.footprint(p),t=B.types[p.id],h=t.plates*.4
   b.box(p.color,p.x+w/2-8,p.y*.4,p.z+d/2-8,w,h,d,p)
   if(t.family!=='Tile')B.cells(p,(x,z)=>{
    if(last[x+16*z].part===p)b.add(peg,p.color,x-7.5,p.y*.4+h-.01,z-7.5,p)
   })
  }
  b.flush(g)
  return g
 }
 // Sparse houses gain little from an extra full-detail copy. Dense walls
 // retain the original bevels and studs on every brick visible from outside.
 return {simple:surface(true),shell:exposedParts.length<parts.length*.8?surface(false):null}
}
// Test the eye-to-camera segment against the same column intervals as
// walking. An empty courtyard or a window should not fade a whole house.
const obstacle=new T.Box3(),crossing=new T.Vector3()
function obstructs(g,ray,limitSq){
 const {max,piles}=g.userData,left=g.position.x-8
 function cuts(x,z,bottom,top,span=1){
  obstacle.min.set(x,bottom,z);obstacle.max.set(x+span,top,z+span)
  return obstacle.containsPoint(ray.origin)||
   !!ray.intersectBox(obstacle,crossing)&&ray.origin.distanceToSquared(crossing)<limitSq
 }
 if(!cuts(left,-8,0,max,16))return false
 for(let i=0;i<256;i++){
  const pile=piles[i],x=left+i%16,z=(i>>4)-8
  if(!pile.length||!cuts(x,z,0,max))continue
  for(const [bottom,top] of pile)if(cuts(x,z,bottom,top))return true
 }
 return false
}
// Rig the same photo model as the printable figure. Slice across the sleeve boundaries only for animation.
function bouquet(color){
 const g=new T.Group(),set=batch()
 for(const p of Shops.flower(0,0,color)){
  const [w,d]=B.footprint(p)
  set.brick(p.color,p.x+w/2-1,(p.y-1)*.4,p.z+d/2-1,w,B.types[p.id].plates*.4,d,p.y>=4)
 }
 set.flush(g);return g
}
function actor(avatar,carry=0){
 const g=new T.Group(),root=new T.Group()
 g.add(root);root.scale.setScalar(.4)
 const groups=Array.from({length:5},()=>new T.Group()),sets=groups.map(()=>batch())
 const poses=[[0,.8,0],[-2,2.8,0],[2,2.8,0],[-4,6.25,0],[4,6.25,0]]
 const all=PhotoEngine.character({...avatar,scene:'plain'}),parts=all.filter(p=>p.y>=2&&p.x>=3&&p.x<=12&&p.z>=4&&p.z<12)
 const {last}=B.check(all)
 for(const p of parts){
  const t=B.types[p.id],[w,d]=B.footprint(p),h=t.plates*.4
  let u=p.x
  while(u<p.x+w){
   const limb=p.y<7?(u<8?1:2):p.y>=9&&p.y<16?(u<5?3:u>=11?4:0):0
   const end=Math.min(p.x+w,limb===3?5:limb===0&&p.y>=9&&p.y<16?11:16)
   const [cx,cy,cz]=poses[limb],set=sets[limb]
   set.box(p.color,(u+end)/2-8-cx,p.y*.4-cy,p.z+d/2-8-cz,end-u,h,d)
   if(t.family!=='Tile')for(let i=u;i<end;i++)for(let j=p.z;j<p.z+d;j++)
    if(last[i+16*j].top===p.y+t.plates)set.add(peg,p.color,i-7.5-cx,p.y*.4+h-cy-.01,j-7.5-cz)
   u=end
  }
 }
 const body=sets[0]
 for(let s of [-1,1]){
  body.box('#fffefb',2.5*s,9.05,3.03,.23,.26,.08)
  body.box('#eb9569',2.95*s,7.9,3.02,.62,.21,.07)
 }
 groups.forEach((part,i)=>{
  part.position.set(...poses[i]);part.position.y-=.8;root.add(part);sets[i].flush(part)
 })
 if(carry){
  const pot=bouquet(carry);pot.scale.setScalar(.71);pot.position.set(1.68,1.56,1.18);g.add(pot)
 }
 let cycle=0,amp=0,acted=false
 g.userData.pose=(walk,jump,dt,gesture)=>{
  if(acted){
   // The greeting track owns only this frame. Restore its extra joints even
   // when the next pose is a photograph, a jump or an indoor idle.
   root.rotation.z=groups[0].rotation.x=0
   for(const i of [0,3,4])groups[i].position.set(poses[i][0],poses[i][1]-.8,poses[i][2])
   acted=false
  }
  amp+=(Number(!!walk)-amp)*(1-Math.exp(-dt*18));cycle+=dt*10
  const k=jump?.38:Math.sin(cycle)*amp*.61
  root.position.y=jump?0:Math.abs(Math.sin(cycle))*.18*amp
  groups[1].rotation.x=k;groups[2].rotation.x=-k
  groups[3].rotation.x=-k;groups[4].rotation.x=k
  groups[3].rotation.z=jump?-1.08:-.07;groups[4].rotation.z=jump?1.08:.07
  if(gesture==='hello'){
   groups[3].rotation.z=-2.4;groups[3].rotation.x=-.2
   groups[1].rotation.x=-.16;groups[2].rotation.x=.16
  }else if(gesture==='hooray'){
   groups[3].rotation.z=-2.31;groups[4].rotation.z=2.31
   groups[1].rotation.x=-.6;groups[2].rotation.x=.57
   root.position.y=2.5
  }else if(gesture==='fly'){
   groups[3].rotation.z=-1.53;groups[4].rotation.z=1.53;groups[1].rotation.x=-1
  }
 }
 // An optional, short additive track. Walk cycles and photo poses do not
 // depend on the street, and all transforms stay out of the brick snapshot.
 g.userData.act=(kind,t)=>{
  if(!(t>=0&&t<1.84))return
  acted=true
  const [,l,r,left,right]=groups
  const ease=v=>v<=0?0:v>=1?1:v*v*(3-2*v)
  const span=(a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
  const k=span(0,.33,1.37,1.84)
  const arm=(joint,x,z)=>{joint.rotation.x+=(x-joint.rotation.x)*k;joint.rotation.z+=(z-joint.rotation.z)*k}
  if(kind==='wave'){
   const wave=Math.sin((t-.38)*12.5)*span(.22,.44,1.31,1.7)
   arm(left,-.3,-2.22-.38*wave)
   root.rotation.z=.078*k+.025*wave
  }else if(kind==='heart'){
   // Bend from the waist, with the shoulder anchors following the torso.
   const a=.59*span(.05,.69,.92,1.54)-.045*span(1.36,1.56,1.57,1.83)
   groups[0].rotation.x=a
   for(const i of [0,3,4]){
    const y=poses[i][1]-2.8
    groups[i].position.y=2+y*Math.cos(a);groups[i].position.z=y*Math.sin(a)
   }
   arm(left,-.29,-.108);arm(right,-.29,.108)
  }else if(kind==='cheer'){
   const hop=Math.max(0,1-((t-.73)/.44)**2)
   arm(left,-.18,-1.82-.62*hop);arm(right,-.18,1.82+.62*hop)
   root.position.y+=1.5*hop-.08*span(.03,.2,.2,.36)
   l.rotation.x-=.53*hop;r.rotation.x+=.42*hop
  }else if(kind==='build'){
   const tap=span(.27,.6,.61,.78)+span(.81,1.11,1.12,1.29)
   arm(left,-1.39,.19);arm(right,-1.37-.84*tap,-.23)
  }else if(kind==='spark'){
   const point=span(.58,.87,1.35,1.83)
   arm(left,-.36,-1.1-1.42*point)
   root.rotation.z=-.092*k+.165*point
  }else if(kind==='wait'){
   arm(left,-1.38,-.46);arm(right,-1.38,.46)
  }
 }
 return g
}
// Daylight is applied by the camera scene. Scenery stays outside of the
// buildable part list and owns only its instances and local GPU resources.
const districts=[
 // sky, horizon, mist, sun, fill | water, shimmer, pavement, grass | leaves | trim, accents, ridges, cloud
 ['#338fe9 #fff8de #afdff6 #fff1d3 #def9ff','#1f9fc9 #96eff5 #ffe1ac #79c767','#086f71 #099770 #4cc679 #b4df61','#11506a #fa512c #56aa9e #fffdf5'],
 ['#ab94e9 #ffdacf #ffcbd3 #ffe0cf #ffc1db','#6591bb #ffd1e0 #ffd6c7 #c6d989','#ae345f #e46d93 #ff9db0 #ffe0e2','#793443 #ed3654 #a683b3 #fff4f7'],
 ['#459fa8 #edffda #b7dac5 #fff1bf #a8efd9','#168a78 #82dbbf #e3c89b #518646','#145442 #147250 #389d42 #93c845','#1c524b #e76027 #478577 #efffd8'],
 ['#e88455 #fff0a9 #ffd19b #ffd189 #ffd8b8','#366384 #fbb574 #eeba81 #c49638','#b42b18 #de491c #ef8e20 #ffd337','#653d37 #e94715 #b9684e #ffe8bc'],
 ['#5078c7 #def6ff #cbe6ff #e2f0ff #a5ceff','#3a8ec6 #c9f5ff #e4f4ff #f9fdff','#13385a #20617c #9ecae4 #ffffff','#254977 #ef3949 #7196c9 #f3faff'],
 ['#100d46 #79499f #574d93 #b094ff #9988ff','#322167 #9a82ff #9083ba #5b619d','#30206e #572ca8 #9958cd #ff98ce','#271956 #ff82bf #493775 #9f78c7']
].map(([sky,ground,leaves,trim])=>{
 const [zenith,horizon,fog,sun,fill]=sky.split(' '),[water,shine,path,grass]=ground.split(' '),[rail,accent,ridge,cloud]=trim.split(' ')
 return {atmosphere:{zenith,horizon,fog,sun,fill},water,shine,path,grass,leaves:leaves.split(' '),rail,accent,ridge,cloud}
})
function neighborhood(scene,left,right,region,compact=false){
 const b=batch(compact),{brick,add}=b,land=new T.Group(),solids=[]
 scene.add(land)
 const style=region?(region.style|0)%6:-1,p=districts[style],night=style===5
 let seed=region?region.seed>>>0:1128
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const choice=a=>a[Math.floor(random()*a.length)]
 const x0=left-16,x1=right+16,L=x1-x0,C=(x0+x1)/2
 const block=(x,z,w,d,h)=>solids.push([x-w/2,x+w/2,z-d/2,z+d/2,h])
 const road=night?'#2d2752':'#526884',teal=p?.rail||'#235767',cream='#fff0c7',grass=p?.grass||'#85be47',rim='#425567'
 const own=new Set(),keep=g=>(own.add(g),g),frames=[]
 const unlit=keep(new T.MeshBasicMaterial({fog:!night})),flat=keep(new T.BoxGeometry()),round=compact?flat:beveled(1,1,1)
 const tint=new T.Color(),matrix=new T.Object3D(),batches=new Map()
 // Never put continuously varying terrain dimensions into the global brick cache.
 function blockSet(parent,mat=plastic,geo=round){
  const pieces=[]
  batches.set(pieces,{parent,mat,geo})
  return (color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
   matrix.position.set(x,y+h*.5,z);matrix.scale.set(w,h,d);matrix.rotation.set(rx,ry,rz);matrix.updateMatrix()
   pieces.push([color,matrix.matrix.clone()])
  }
 }
 let decor=blockSet(land),shine=blockSet(land,unlit),stone=blockSet(land,plastic,flat),sector=land
 const box=p?(color,x,y,z,w,h,d,ref,rx,ry,rz)=>{
  const part=Math.max(w,h,d)>9?stone:decor
  part(color,x,y+.009,z,w-.026,h-.018,d-.026,rx,ry,rz)
 }:b.box
 // Preserve the fixed-seed home geometry. Procedural districts use scalable instances.
 const terrain=p?stone:b.box
 const shades=(color,steps)=>steps.map(v=>tint.set(color).multiplyScalar(v).getStyle())
 const path=p&&shades(p.path,[1,.86,.94,.91]),lawn=p&&shades(grass,[.86,1,1.13])
 const waves=p&&[p.shine,p.shine,p.cloud],petals=p&&[p.accent,p.cloud,'#ffcb31',night?'#73edf8':'#e34f73']
 // Coast, walkable seawall, promenade, quiet street and raised curb.
 box(p?.water||'#56b7d4',C,-3.3,5,690,1.8,680)
 box('#b48761',C,-2.5,6,L,.95,62)
 box('#bd8953',C,-1.57,6,L,.65,62)
 box(grass,C,-.94,6,L,.95,62)
 for(let i=0;i<320;i++)terrain(choice(waves||['#9be3eb','#e3fffb','#35a5d0']),C+(random()-.5)*355,-1.5,random()>.5?38+random()*110:-26-random()*110,2+random()*6,.06,.55)
 for(let x=x0;x<x1;x+=4){
  for(let z of [8,12,16])box(choice(path||['#e8d4b5','#ead8b7','#dfc8a5','#e7cda7']),x+2,.01,z+2,4,.38,4)
  for(let z of [21,25])box(road,x+2,0,z+2,4,.2,4)
  box('#acb7b9',x+2,.03,20.5,4,.39,1)
  box('#acb7b9',x+2,.03,28,4,.39,2)
  for(let z of [29,33])box(choice(path||['#e8cfac','#d8ba90','#e0c197']),x+2,.03,z+2,4,.36,4)
  for(let j of [-24,-20,-16,-12])box(choice(lawn||['#97ca61','#8fc556','#84bc46']),x+2,0,j+2,4,.085,4)
 }
 for(let i=x0;i<x1;i+=2){
  box(p?.accent||'#ead18b',i+1,.385,18,2,.075,1)
  box('#af8856',i+1,.385,18.64,2,.066,.24)
  for(let z of [9,16])for(let dx of [.5,1.5])add(peg,p?.path||'#e6cfac',i+dx,.377,z+.5)
 }
 for(let x=x0+3;x<x1;x+=8){
  if(Math.abs(x+4)>5)box('#fff3ce',x,.193,24,4,.047,.28)
  box('#f5e4bf',x,.37,36.4,8,.55,1.25)
  brick(teal,x,.9,36.4,1,1.8,1);box(teal,x+4,2.2,36.4,8,.38,.45)
 }
 for(let x of [-8,-6,-4,-2,0])box('#fffbee',x,.185,24,1.2,.06,4.7)
 function lamp(x,z){
  block(x,z,1.4,1.4,8)
  box(rim,x,.4,z,1.4,.55,1.4);box(teal,x,.95,z,1,1.45,1);box('#244656',x,2.4,z,.52,4.7,.52)
  box('#ce982e',x,6.76,z,.78,.33,.78);box(teal,x,7.06,z,1.36,.28,1.36)
  if(p)ornament(x,7.4,z)
  else box('#fff5bc',x,7.34,z,1.12,1.65,1.12)
  for(const i of [-.56,.56])for(const j of [-.56,.56])box(teal,x+i,7.34,z+j,.12,1.65,.12)
  box(teal,x,8.98,z,1.85,.3,1.85);box(teal,x,9.28,z,1.29,.4,1.29)
  brick('#ffc641',x,9.68,z,1,.36,1)
 }
 function ornament(x,y,z){
  shine(night?'#ffe69c':'#fff5bc',x,y-.08,z,1.15,1.67,1.15)
  for(const s of [-1,1]){
   const u=x+s*1.27
   decor(teal,x+s*.86,y+.53,z,1.2,.21,.24)
   if(style===1){
    decor('#62223d',u,y+.44,z,.76,.22,.76)
    shine('#ff7763',u,y-.95,z,.96,1.42,.96)
    decor('#ac2d36',u,y-1.16,z,.76,.23,.76)
    shine('#ffdc73',u,y-1.6,z,.25,.52,.25)
   }else if(style===4||night){
    shine(night?'#5af6fa':'#fffabe',u,y-1.18,z,.68,1.04,.68,0,0,.78)
    decor(teal,u,y-.43,z,.094,1,.1)
   }else{
    decor(p.accent,u,y-1.64,z,.86,2.3,.18)
    decor(cream,u,y-.81,z+.098,.47,.48,.06,0,0,.78)
   }
  }
 }
 function tree(x,z,size,pink=false,fancy=true){
  const trunk='#865030',cs=p?p.leaves:pink?['#de6595','#f480a3','#ffb9bd','#ffc8d4']:['#277648','#429549','#76b73f','#a4d949']
  if(fancy)block(x,z,2,2,7)
  brick(trunk,x,0,z,1.4,size*.72,1.4,false)
  if(style===4||style===2&&!pink){
   for(let j=0;j<4;j++){
    const w=Math.floor(size*.66)-j+1,h=size*.16,y=size*(.42+j*.17)
    decor(cs[j<2?0:1],x,y,z,w,h,w-1)
    decor(cs[style===4?3:Math.min(3,j+1)],x,y+h*.55,z,w-.34,h*.72,w-.94)
    if(fancy)for(const s of [-1,1])add(peg,cs[3],x+s*(w*.5-.69),y+h*1.26,z)
   }
   if(fancy&&style===4){
    for(let i=0;i<9;i++)shine(i%2?'#f1463c':'#fcca42',x+(i%3-1)*1.15,size*(.47+Math.floor(i/3)*.17),z+Math.floor(size*.66)*.5-Math.floor(i/3)*.5,.57,.57,.57,0,0,i*.61)
    shine('#ffc828',x,size*1.11,z,1.08,1.09,1.08,0,0,.78)
   }
   return
  }
  for(let s of [-1,1])box(trunk,x+s*.94,size*.29,z,.8,size*.29,.9,null,0,0,-s*.75)
  const w=Math.floor(size*.52)
  for(const [u,y,v,width,h,shade] of [[0,.48,0,w+1,1.6,0],[-2,.58,0,w,1.9,1],[2,.6,0,w,2,1],[0,.67,1,w+1,1.8,2],[-1,.81,0,w,1.6,2],[1,.9,-1,w-1,1.6,3]]){
   if(fancy&&night&&shade>=1)shine(shade%2?'#ffbce0':'#80f7ff',x+u,size*y-.5,z+v+(width-1)*.5,.52,.84,.52,0,0,.65)
   brick(cs[shade],x+u,size*y,z+v,width,h,width-1,fancy&&shade>1)
  }
 }
 function flower(x,z,c){
  const y=.86+random()*.78
  box('#237748',x,.5,z,.25,y,.25)
  brick('#4d9b32',x,.76,z,1,.41,1,false)
  for(let a=0;a<4;a++)add(peg,c,x+Math.sin(a*1.57)*.35,y+.49,z+Math.cos(a*1.57)*.35)
  add(peg,14,x,y+.63,z)
 }
 function planter(x,z,w){
  block(x,z,w,2,1.6)
  brick('#a9522b',x,.38,z,w,.8,2,false)
  box('#f6aa5c',x,1.06,z,w+.21,.22,2.14)
  box('#428746',x,1.26,z,w,.25,2)
  for(let j=-w/2+.5;j<w/2;j++)flower(x+j,z+random()-.5,choice(petals||[4,15,'#ef508c',191]))
 }
 function bench(x,z){
  block(x,z,5.5,2,2)
  for(let s of [-1,1]){box(teal,x+s*1.9,.25,z,.5,1.15,1.8);box(teal,x+s*1.9,.5,z-.8,.5,2.5,.4)}
  for(let u of [-.6,.1,.8])box('#bf6522',x,1.34,z+u,5.5,.3,.64)
  for(let i of [2,2.7])box('#d98431',x,i,z-.6,5.5,.62,.3)
 }
 // Respect a clear walking lane, and preserve all the open lots.
 for(let x=left+8;x<right;x+=16){
  const odd=Math.abs(x/16)%2===1
  if(odd){lamp(x-7.8,10);planter(x-6.8,11.5,4)}
  else{tree(x-7.9,11.2,10,x===0);planter(x-7.9,11.2,4)}
  if(x%48===0)bench(x+5.2,31.1)
  else if(odd)planter(x-5,32,5)
  else if(Math.abs(x)>40)lamp(x+3,32)
 }
 for(let x=x0+3;x<x1;x+=7){
  tree(x,-19,9+Math.floor(random()*7),random()>.76,false)
  if(x<left-2||x>right+2)tree(x,3,12)
 }
 for(let i=0;i<200;i++){
  const x=x0+random()*L,z=-23+random()*8
  if(!p)brick(choice(['#4aa251','#539334','#9cca44']),x,.075,z,2,random()*2+.75,2,false)
  else decor(choice(lawn),x,.075,z,2,random()*2+.75,2)
 }
 // Stepped islands and distant sailboats.
 const ridges=p&&shades(p.ridge,[.8,1,1.25,1.52])
 if(style===4)ridges[3]='#f8fcff'
 for(let i=0;i<48;i++){
  const a=i*2*Math.PI/48,r=115+random()*68
  let x=Math.sin(a)*r,z=Math.cos(a)*r,h=4+random()*([18,27,36,28,44,35][style]||27)
  for(let j=0;j<4;j++){
   terrain((ridges||['#71b99b','#69b698','#83c695','#9ad698'])[j],x,-1.53+h*.25*j,z,35-j*7,h*.25,36-j*6)
  }
 }
 if(!p||style===0)for(let i=0;i<12;i++){
  let x=-105+random()*230,z=i<5?-46-random()*28:50+random()*29
  box(15,x,-1.5,z,7,1.4,3);box(teal,x,-.1,z,8,.45,3)
  box('#efb35d',x,.3,z,.3,8,.3)
  for(let j=0;j<6;j++){
   box(15,x+1.7-j*.26,j+1,z,3.25-j*.51,1,.32)
   if(j<4)box(i%2?4:14,x-1.7+j*.33,j+1,z,3.15-j*.66,1,.32)
  }
 }
 b.flush(land)
 // Low clouds drift above the little harbor.
 const sky=new T.Group();scene.add(sky)
 for(let i=0;i<42;i++){
  const a=i*2*Math.PI/42,r=(p?141:80)+random()*80
  const x=Math.sin(a)*r,z=Math.cos(a)*r,y=24+random()*28
  for(let j=0;j<(night?0:3);j++)b.box(p?.cloud||'#f9ffff',x+random()*11-5,y+3.2*j,z,22-j*6,3.2,6)
 }
 b.flush(sky)
 const balloon=new T.Group();scene.add(balloon)
 for(let layer=0;layer<7;layer++){
  const w=[4,6,8,10,10,8,6][layer]
  for(let j=0;j<w;j++)b.box((p?[p.accent,p.cloud,p.accent,teal]:[4,14,4,15])[j%4],j+.5-w/2,4.6+layer*1.54,0,1,1.54,w-(j===0||j===w-1?3:0))
 }
 brick(70,0,0,0,3,1.8,3)
 for(let j of [-1,1])b.box(rim,j,1.8,0,.15,2.8,.2)
 b.flush(balloon)
 // A pair of two-sided illuminated wayfinding signs and low, inlaid chevrons.
 // Both sit outside the physics list. The middle of the footpath stays open.
 for(const s of [-1,1]){
  const edge=s<0?x0:x1,x=edge-3.4*s
  decor(teal,x,.4,10.14,.62,6.14,.62)
  decor(teal,x,.4,10.14,1.55,.47,1.55)
  decor('#f9bc42',x,4.73,10.14,6.38,3.74,.58)
  decor('#153455',x,4.96,10.14,5.95,3.3,.68)
  shine('#ffdf72',x-.44*s,6.31,10.14,2.87,.61,.85)
  for(const t of [-1,1]){
   shine('#ffdf72',x+1.17*s,6.3+t*.56,10.14,1.98,.64,.85,0,0,-s*t*.71)
   add(peg,'#fff8d1',x+t*2.28,8.47,10.14)
  }
  decor('#1a5068',x-.9*s,.4,14.83,7.27,.078,2.8)
  for(let step=0;step<3;step++)for(const t of [-1,1]){
   const f=step===0?'#f9d74f':step===1?'#fff7d7':'#8ff6ef'
   shine(f,x+(1.25-2.12*step)*s,.49,14.83+t*.48,1.57,.056,.54,0,t*s*.74)
  }
 }
 b.flush(land)
 function pivot(x,y,z){
  const g=new T.Group();g.position.set(x,y,z);sector.add(g);return g
 }
 function diamond(c,x,y,z,size){
  shine(c,x,y-size*.5,z,size*.82,size,.76*size,0,0,.785)
 }
 function tower(x,z,w,height,c){
  for(let i=0;i<5;i++)stone(i%2?c:cream,x,i*height/5,z,w-i*.48,height/5+.02,w-i*.48)
  decor(teal,x,height,z,w+.5,.82,w+.5)
  shine('#ffdf73',x,height+.81,z,w-2,3.1,w-2)
  for(const i of [-1,1])for(const j of [-1,1])decor(teal,x+i*(w-2)*.5,height+.76,z+j*(w-2)*.5,.43,3.3,.43)
  decor(c,x,height+3.9,z,w-.1,1,w-.1)
  decor(c,x,height+4.88,z,w-2,1,w-2)
  decor(teal,x,height+5.88,z,.45,4.2,.45)
  decor(c,x+1.83,height+8.1,z,3.38,2,.28)
 }
 function pavilion(x,z){
  for(let i=0;i<4;i++){
   const y=i*6,w=16-2*i
   stone('#942d32',x,y,z,w,4.9,w)
   for(const side of [-1,1]){
    for(let j=-2;j<=2;j++)shine('#ffd791',x+j*(w-2)*.179,y+1.65,z+side*w*.5,1.04,2.34,.28)
    for(const s of [-1,1]){
     decor(teal,x+side*(w*.5+2.32),y+5.36,z+s*(w*.5+2.3),3,1,2.39,0,0,side*.54)
     shine('#ff6261',x+side*(w*.5+1.4),y+2.9,z+s*(w*.5+1.4),1.12,1.85,1.12)
    }
   }
   for(let j=0;j<3;j++)stone(['#b73b33','#273854','#344367'][j],x,y+4.4+j*.67,z,w+5-j*2,.68,w+5-j*2)
  }
  for(let i=0;i<4;i++)stone('#344367',x,24.3+i,z,9-i*2,1,9-i*2)
  decor('#f6b82e',x,28.15,z,.52,4,.52)
  diamond('#ffd662',x,31.8,z,1.7)
 }
 function mushroom(x,z,size,c,y=0){
  const u=size*.1
  decor(cream,x,y,z,u*2.6,u*6.8,u*2.6)
  decor('#edac5a',x,y+u*5,z,u*4.6,u*1.1,u*4.6)
  for(let i=0;i<3;i++)decor(c,x,y+u*(6+i*1.36),z,u*(9-2*i),u*1.4,u*(9-2*i))
  for(let i=-1;i<=1;i++)for(const s of [-1,1]){
   const j=i?0:1
   decor(cream,x+i*u*2.65,y+u*(6.25+j*1.55),z+s*u*(4.5-j),u*1.1,u*1.05,u*.15)
   decor(cream,x+i*u*1.7,y+u*10.01,z+s*u*1.25,u*.81,u*.19,u*.83)
  }
  if(size>=10){
   decor('#784031',x,y,z+u*1.29,u*1.76,u*3.17,u*.21)
   shine('#ffc451',x,y+u*3.52,z+u*1.31,u*1.39,u*1.24,u*.24)
  }
 }
 function mill(x,z){
  for(let i=0;i<5;i++){
   const w=13-i*1.26
   stone(i===0?'#996149':cream,x,i*4,z,w,4,w)
   for(const s of [-1,1])decor(teal,x,i*4+.9,z+s*w*.5,1.21,2.3,.29)
  }
  for(let i=0;i<4;i++)stone('#d63e19',x,20+i*1.27,z,12-i*3,1.28,12-i*3)
  decor(teal,x,17.75,z+5,1.76,1.7,7.44)
  const wheel=pivot(x,18.5,z+8.5),blade=blockSet(wheel)
  for(let i=0;i<4;i++){
   const a=i*Math.PI*.5,cs=Math.cos(a),sn=Math.sin(a)
   blade('#763119',7.22*cs,7.22*sn-.4,0,14.4,.8,.8,0,0,a)
   blade('#ffd592',9.26*cs-1.56*sn,9.26*sn+1.56*cs-1.23,0,10.45,2.47,.54,0,0,a)
   for(let j=0;j<4;j++)blade('#af5925',(5+j*2.98)*cs-1.54*sn,(5+j*2.98)*sn+1.54*cs-1.29,0,.27,2.57,.69,0,0,a)
  }
  blade('#b44318',0,-1.7,0,3.4,3.4,1.85,0,0,.785)
  blade('#ffc63b',0,-.85,0,1.7,1.7,2.2)
  frames.push(t=>wheel.rotation.z=t*.27)
 }
 function castle(x,z){
  stone('#85b7eb',x,0,z,22,12.6,9.2)
  for(let i=-1;i<=1;i++){
   const u=x+9.8*i,v=z+(i?3:0),h=i?15:22,w=i?6:9
   stone(i?'#bacff7':'#dae6ff',u,0,v,w,h,w)
   stone('#ffffff',u,h-.58,v,w+1,.78,w+1)
   for(let j=0;j<5;j++)stone(j===4?'#e4ffff':'#517bd3',u,h+.2+j*1.62,v,w+1-j*w*.2,1.62,w+1-j*w*.2)
   diamond('#fff3a2',u,h+9.4,v,2.18)
   for(const side of [-1,1])for(let j=0;j<3;j++){
    decor('#4574b4',u,3.33+j*4.12,v+side*w*.5,1.92,3.11,.46)
    shine('#ffc47a',u,3.92+j*4.12,v+side*w*.5,1.34,2.12,.59)
   }
  }
 }
 function moon(x,z){
  // A stepped crescent, with a free-floating faceted star hovering in its hollow.
  for(let j=-9;j<=9;j++){
   const a=Math.sqrt(100-j*j),b=6-Math.sqrt(Math.max(0,81-(j-1)*(j-1)))
   const w=a+Math.min(a,b)
   shine('#ffda7d',x-a+w*.5,15+j+9,z,w,1.03,3.8)
  }
  const orb=pivot(x+5,21.6,z),spike=blockSet(orb,unlit)
  for(let i=0;i<4;i++)spike('#fff7b8',0,-2.58,0,1.7,5.16,1.7,0,0,i*Math.PI/4)
  frames.push(t=>{orb.rotation.y=t*.59;orb.position.y=25.8+Math.sin(t*1.4)})
  for(let j=0;j<4;j++){
   const w=16-j*3.4
   decor(['#b899ff','#796ce8','#5347b9','#37318b'][j],x,8.2-j*1.68,z,w,1.68,w)
  }
  for(const s of [-1,1]){
   const u=x+s*5.2
   shine('#77ecff',u,-1.54,z+4,1.62,11.6,1.59)
   diamond('#ffa6f1',u,12.3,z,3)
  }
 }
 const outliers=[]
 if(p){
  const showpiece=[(x,z)=>tower(x,z,8,22,p.accent),pavilion,
   (x,z)=>{mushroom(x,z,31,'#db4322');mushroom(x+10,z+6,15,'#eaa229');mushroom(x-11,z+7,11,'#c43542')},
   mill,castle,moon][style]
  const base=[decor,shine,stone]
  for(const [i,x] of [2,-94,87].entries()){
   const z=-60-random()*11,u=x+6*(random()-.5)
   sector=new T.Group();land.add(sector)
   outliers.push({sector,u,z})
   decor=blockSet(sector);shine=blockSet(sector,unlit);stone=blockSet(sector,plastic,flat)
   const scale=i===0?1.08:.62+random()*.23
   sector.position.set(u,0,z);sector.scale.setScalar(scale)
   if(!night){
    stone(p.ridge,0,-3,0,28,2.74,23)
    stone(grass,0,-.32,0,26,.36,21)
   }
   if(night&&i){
    for(const j of [-1,0,1])diamond(j?'#80cdf9':'#ff93db',j*8,j?13:21,0,j?5:11)
    for(let j=0;j<4;j++)decor('#7b6dda',0,7-j*2,0,25-5*j,2,21-4*j)
   }else showpiece(0,0)
  }
  sector=land
  ;[decor,shine,stone]=base
  // Waterfront vignettes are below eye level and beyond the walkable limits.
  for(let i=0;i<20;i++){
   const x=-111+11.6*i+random()*3,z=i%2?-32-random()*9:44+random()*12
   switch(style){
    case 0:
     decor(teal,x,-1.52,z,1.61,.62,1.61)
     decor(p.accent,x,-.91,z,1.1,1.34,1.1)
     shine(cream,x,-.15,z,1.17,.38,1.18)
     break
    case 1: case 2:
     for(const t of [-1,1]){
      decor(style===1?'#51a585':'#95c953',x+t*1.15,-1.49,z,2.63,.25,3.65,0,t*.41)
      decor(style===1?'#f65977':'#f9b655',x+t*.61,-1.24,z,.89,1.34,1.37,0,0,-t*.58)
     }
     shine('#fff3b8',x-.08,-1.19,z,.82,1.33,.8)
     break
    case 3:
     decor('#68391f',x,-1.44,z,7.7,.59,1.62,0,.28)
     for(const s of [-1,1])decor(cream,x+s*3.68,-1,z-s*1.04,.72,1.23,1.45)
     for(let j=0;j<3;j++)decor(p.leaves[j],x+j-1,-.89,z,1,1,1)
     break
    case 4: case 5:
     decor(night?'#7353b5':'#e4fbff',x,-1.51,z,7,1.22,5,0,.33)
     if(night)diamond(i%3?'#83e6ff':'#ff9ee6',x,1.88+random()*3,z,1.37+random())
     else if(i%3)decor('#92cce3',x,-.36,z,2.6,1+random()*2,2.52,0,0,.25)
   }
  }
  for(let i=0;i<5;i++){
   const x=x0+18+i*32,z=-13
   if(style===2)mushroom(x,z,4.8,'#e5492c')
   if(style===3)for(const j of [-1,1]){
    decor('#ef7022',x+j*1.37,0,z,2.53,2.25,2.41)
    decor('#ff912b',x+j*1.37,0,z,1.27,2.44,2.68)
    decor('#49612c',x+j*1.37,2.37,z,.53,.78,.54,0,0,j*.25)
   }
   if(style===4){
    decor('#ffffff',x,0,z,3.3,3,3.3);decor('#ffffff',x,3,z,2.66,2.4,2.66)
    decor('#cc2439',x,2.86,z,3.42,.68,3.43);decor(teal,x,5.36,z,3.08,.41,3.06)
    decor(teal,x,5.72,z,2.33,1.41,2.33)
    decor('#f37626',x,3.93,z+1.92,.58,.42,1.53)
    for(const s of [-1,1])decor('#224159',x+.52*s,4.61,z+1.35,.36,.36,.38)
   }
  }
 }
 if(night){
  const stars=new T.BufferGeometry(),pts=[]
  for(let i=0;i<1400;i++){
   const a=random()*Math.PI*2,r=166+random()*23
   pts.push(Math.cos(a)*r,11+random()*124,Math.sin(a)*r)
  }
  stars.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  sky.add(new T.Points(keep(stars),keep(new T.PointsMaterial({color:'#ffe6e6',size:1.4,transparent:true,opacity:.92,fog:false,depthWrite:false}))))
  const aurora=keep(new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   uniforms:{t:{value:0}},
   vertexShader:`varying vec2 q; uniform float t;void main(){
    q=uv;vec3 p=position;float a=q.x*6.283185;
    p.y+=8.*sin(a*4.+t)+3.*cos(11.*a-t*.8);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`varying vec2 q;uniform float t;void main(){
    float u=q.x*6.283185;
    float f=sin(u*6.-t)*.5+.5;
    float bands=.88+.08*sin(u*86.+t)+.04*cos(u*223.-t);
    float glow=smoothstep(.0,.17,q.y)*(1.-smoothstep(.17,.98,q.y));
    gl_FragColor=vec4(mix(vec3(.12,.82,.72),vec3(.47,.18,1.),f),glow*bands*.65);
   }`}))
  const band=new T.Mesh(keep(new T.CylinderGeometry(162,143,29,144,1,true)),aurora)
  band.position.y=38;sky.add(band)
  frames.push(t=>aurora.uniforms.t.value=t*.16)
 }
 if(p&&style!==0){
  // Lightweight instanced flakes, maple leaves and fireflies, following the wind.
  const snow=style===4,glow=night||style===2,N=glow?164:222
  const flecks=new T.InstancedMesh(flat,unlit,N),drift=[]
  flecks.frustumCulled=false
  land.add(flecks)
  for(let i=0;i<N;i++){
   const size=.084+random()*(glow?.084:.21)
   drift.push([x0+L*random(),random()*26,random()*44-22,size,random()+.6])
   flecks.setColorAt(i,tint.set(choice(snow?['#ffffff']:glow?['#ffef72','#affdea','#fff6d5']:p.leaves.slice(1))))
  }
  frames.push(t=>{
   for(let i=0;i<N;i++){
    const [x,y,z,size,f]=drift[i],h=glow?y*.47+1.8+Math.cos(t*f+i)*1.27:26-(y+t*f*1.62)%26
    matrix.position.set(x+Math.sin(t*.47+i)*3,h,z+Math.sin(t*f)*1.6)
    matrix.rotation.set(i+t*.47,i-t*.62,i+t*.81)
    const k=glow?size*(1.04+Math.sin(t*f*2+i)*.77):size
    matrix.scale.set(k,glow||snow?k:k*.51,glow||snow?k:.045);matrix.updateMatrix()
    flecks.setMatrixAt(i,matrix.matrix)
   }
   flecks.instanceMatrix.needsUpdate=true
  })
 }
 for(const [pieces,{parent,mat,geo}] of batches){
  if(!pieces.length)continue
  const mesh=new T.InstancedMesh(geo,mat,pieces.length)
  mesh.castShadow=mesh.receiveShadow=mat===plastic
  pieces.forEach(([color,m],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.set(palette(color)))})
  parent.add(mesh)
 }
 batches.clear()
 let released=false
 return {land,solids,compact,bounds:[x0+1,x1-1,-24,35],atmosphere:p?.atmosphere,animate(time,camera){
  if(released)return
  balloon.scale.setScalar(.72);balloon.position.set(-64+Math.sin(time*.035)*6,21+Math.sin(time*.59)*1.15,-46)
  for(const {sector,u,z} of outliers)sector.visible=!camera||camera.position.z>z+21||Math.abs(camera.position.x-u)>40||camera.position.y>60
  sky.rotation.y=time*.003
  for(const f of frames)f(time)
 },dispose(){
  if(released)return
  released=true
  for(const group of [land,sky,balloon]){dispose(group);group.clear()}
  for(const v of own)v.dispose()
  own.clear();frames.length=0
 }}
}
window.StreetArt={bouquet,dispose,kit,streetModels,obstructs,actor,neighborhood,plastic,beveled}
})()
