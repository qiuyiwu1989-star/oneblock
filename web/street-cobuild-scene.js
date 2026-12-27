// The ruler lives outside the 16 × 16 assembly. Picks, ghosts, remote
// pointers and submission use exactly the same x/y/z integer coordinates.
;(function(){
'use strict'
const T=THREE,A=StreetArt,C=StreetCobuildCore
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const tints=['#cf4e2b','#1268bb','#8a49af','#126e5b','#ba3473','#835624','#315897','#8e4236']
function scene({host,choose,focus,look}){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','同搭台。点凸点选格，拖动旋转，滚轮或双指缩放。')
 canvas.setAttribute('role','img');canvas.tabIndex=0
 host.append(canvas)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-14,14,14,-14,.5,350)
 const sun=new T.DirectionalLight(0xfff3df,2.56)
 sun.position.set(-23,58,27);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{near:.5,far:135,left:-17,right:17,top:17,bottom:-17})
 sun.shadow.normalBias=.022;sun.shadow.bias=-.00024;sun.shadow.radius=3
 const sky=new T.HemisphereLight(0xf5fffe,0xe4cfb7,1.91)
 const rim=new T.DirectionalLight(0xc8e7ff,1.1)
 rim.position.set(21,13,-31);scene.add(sun,sun.target,rim,sky)
 const stock=new Set(),own=o=>{stock.add(o);return o}
 const finish=(color,gloss=26)=>own(new T.MeshPhongMaterial({color,shininess:gloss,specular:0x27231f}))
 const plane=own(new T.PlaneGeometry(1,1)),cube=own(new T.BoxGeometry(1,1,1))
 function mesh(parent,g,m,x,y,z){
  const o=new T.Mesh(g,m)
  o.position.set(x,y,z);parent.add(o)
  return o
 }
 function flat(parent,m,x,y,z,w,d){
  const o=mesh(parent,plane,m,x,y,z)
  o.rotation.x=-Math.PI/2;o.scale.set(w,d,1)
  return o
 }
 // Rounded worktop, engraved coordinates and brass stops. These never
 // participate in the picking pass or the assembly's bill of materials.
 function tray(half,r,h,top,color){
  const a=half,b=a-r,s=new T.Shape()
  s.moveTo(-b,-a);s.lineTo(b,-a);s.quadraticCurveTo(a,-a,a,-b);s.lineTo(a,b);s.quadraticCurveTo(a,a,b,a)
  s.lineTo(-b,a);s.quadraticCurveTo(-a,a,-a,b);s.lineTo(-a,-b);s.quadraticCurveTo(-a,-a,-b,-a)
  const g=own(new T.ExtrudeGeometry(s,{depth:h,steps:1,bevelSize:.055,bevelThickness:.05,bevelSegments:2}))
  const o=mesh(scene,g,finish(color),0,top-h,0)
  o.rotation.x=-Math.PI/2;o.castShadow=o.receiveShadow=true
 }
 tray(9.28,.95,.68,-.35,'#134554')
 tray(9.39,1.05,.14,-.27,'#cf944a')
 tray(9.35,1.02,.26,-.08,'#f7eacc')
 const drawing=document.createElement('canvas')
 drawing.width=drawing.height=1536
 const ctx=drawing.getContext('2d'),s=80
 ctx.translate(768,768)
 ctx.fillStyle='#fff0ce';ctx.beginPath()
 ctx.roundRect(-9.32*s,-9.32*s,18.64*s,18.64*s,s)
 ctx.fill()
 ctx.strokeStyle='#b5a881';ctx.lineWidth=2
 ctx.strokeRect(-8.1*s,-8.1*s,16.2*s,16.2*s)
 ctx.textBaseline='middle';ctx.textAlign='center'
 ctx.font='750 38px system-ui'
 for(let i=0;i<16;i++){
  ctx.fillStyle=i===7||i===8?'#827551':'#325660'
  const v=(i-7.5)*s
  for(const j of [-1,1]){
   ctx.fillText(String.fromCharCode(65+i),v,8.68*s*j)
   ctx.fillText(String(i+1),8.7*s*j,v)
   if(i){
    const len=(i%4?.11:.22)*s
    ctx.fillRect(v-41,8.1*s*j,2,len*j)
    ctx.fillRect(8.1*s*j,v-41,len*j,2)
   }
  }
 }
 const texture=own(new T.CanvasTexture(drawing))
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4)
 const print=own(new T.MeshLambertMaterial({map:texture,alphaTest:.6}))
 flat(scene,print,0,-.013,0,19.2,19.2).receiveShadow=true
 const cylinder=own(new T.CylinderGeometry(.29,.325,.09,24)),gold=finish('#d1a054',56),slot=finish('#82653f')
 for(const x of [-8.65,8.65])for(const z of [-8.65,8.65]){
  mesh(scene,cylinder,gold,x,.042,z)
  const cut=mesh(scene,cube,slot,x,.09,z);cut.scale.set(.39,.018,.065);cut.rotation.y=.7
 }
 flat(scene,own(new T.ShadowMaterial({opacity:.16})),0,-1.21,0,100,100).receiveShadow=true
 const pad=document.createElement('canvas')
 pad.width=pad.height=512
 const blur=pad.getContext('2d')
 blur.shadowColor='#193633';blur.shadowBlur=30;blur.shadowOffsetX=512
 blur.fillStyle='#183e45';blur.fillRect(-460,60,398,398)
 const ao=own(new T.MeshBasicMaterial({map:own(new T.CanvasTexture(pad)),transparent:true,opacity:.39,depthWrite:false}))
 flat(scene,ao,.12,-1.17,-.12,23,23)
 const mirrorMat=own(new T.MeshBasicMaterial({color:0xfff78c,transparent:true,opacity:.82,depthTest:false,depthWrite:false}))
 const crease=new T.Group();scene.add(crease);crease.visible=false
 for(let i=0;i<27;i++){
  const stripe=flat(crease,mirrorMat,0,.68,-8.3+i*.64,.082,.33)
  stripe.renderOrder=2
 }
 const edge=own(new T.EdgesGeometry(cube))
 const ghostMat=own(new T.MeshPhongMaterial({transparent:true,opacity:.78,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,shininess:55}))
 const guideMat=own(new T.LineBasicMaterial({color:'#ffef91',transparent:true,opacity:1,depthTest:false,depthWrite:false}))
 const badMat=own(new T.MeshBasicMaterial({color:'#ee473c',transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
 const ring=own(new T.RingGeometry(.37,.47,32))
 const hoverMark=mesh(scene,ring,own(new T.MeshBasicMaterial({color:'#fffa8c',depthTest:false,transparent:true})),0,0,0)
 hoverMark.rotation.x=-Math.PI/2;hoverMark.visible=false;hoverMark.renderOrder=6
 const badge=new T.Group(),labelGroup=new T.Group()
 scene.add(badge,labelGroup)
 const pulseMat=own(new T.LineBasicMaterial({color:'#fff676',transparent:true,depthTest:false,depthWrite:false}))
 const pulseGroup=new T.Group();scene.add(pulseGroup)
 function outline(parent,p,mat){
  const [w,d]=B.footprint(p),h=B.types[p.id].plates*.4
  const o=new T.LineSegments(edge,mat)
  o.position.set(p.x+w*.5-8,p.y*.4+h*.5,p.z+d*.5-8)
  o.scale.set(w+.025,h+.032,d+.025);o.renderOrder=5;parent.add(o)
 }
 let kit=null,collision=[],last=[],display=null,guests=[],pulse=null,seat=''
 let yaw=.45,pitch=.875,zoom=1,panX=0,panY=0,height=2,frame=0,disposed=false,motion=null
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const ray=new T.Raycaster(),v3=new T.Vector3(),ndc=new T.Vector2(),local=new T.Vector3()
 const buttons=new Map()
 function surface(x,z){return last[z*16+x]?.part}
 function top(x,z){const p=surface(x,z);return p&&{x,z,y:p.y}}
 function marker(cursor){
  const top=last[cursor.z*16+cursor.x]
  if(!top)return .4
  const p=collision.find(t=>t.part.y===cursor.y&&cursor.x>=t.part.x&&cursor.x<t.x2&&cursor.z>=t.part.z&&cursor.z<t.z2)
  return p?p.y2*.4:top.top*.4
 }
 function fit(){
  const w=host.clientWidth||1,h=host.clientHeight||1
  const breadth=18.2*(Math.abs(Math.cos(yaw))+Math.abs(Math.sin(yaw)))+1.15
  const tall=(height+1)*Math.cos(pitch)+breadth*Math.sin(pitch)+1.1
  return Math.max(tall,breadth*h/w,18.8,16*h/Math.max(h-74,140))
 }
 function labels(){
  const w=host.clientWidth,h=host.clientHeight,used=[]
  for(const {el,tip} of buttons.values()){
   const p=v3.copy(tip).project(camera)
   const px=(p.x+1)*w*.5,py=(1-p.y)*h*.5
   const off=px<-8||px>w+8||py<-8||py>h+8
   el.hidden=off
   if(off)continue
   const x=clamp(px,48,Math.max(48,w-48))
   let y=clamp(py-16,31,h-11)
   for(let k=0;k<5&&used.some(([a,b])=>Math.abs(x-a)<84&&Math.abs(y-b)<26);k++)y-=27
   el.hidden=y<25
   if(!el.hidden){
    el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)'
    used.push([x,y])
   }
  }
 }
 function draw(now){
  frame=0
  if(disposed||!host.clientWidth||!host.clientHeight)return
  if(motion){
   const t=reduced.matches?1:clamp((now-motion.start)/375,0,1),e=t*t*(3-2*t)
   yaw=motion.yaw+motion.delta*e;pitch=motion.pitch+(motion.end-motion.pitch)*e
   panX=motion.x*(1-e);panY=motion.y*(1-e);zoom=motion.zoom+(1-motion.zoom)*e
   if(t===1)motion=null
  }
  if(pulse){
   const t=reduced.matches?1:clamp((now-pulse.start)/550,0,1)
   for(const {mesh,index,matrix,y} of pulse.refs){
    matrix.elements[13]=y+Math.max(0,1-2.1*t)**2*1.5
    mesh.setMatrixAt(index,matrix);mesh.instanceMatrix.needsUpdate=true
   }
   pulseMat.opacity=Math.min(1,(1-t)*2)
   if(t===1){pulseGroup.clear();pulse=null}
  }
  const half=fit()/(2*zoom),w=half*host.clientWidth/host.clientHeight
  camera.left=-w+panX;camera.right=w+panX;camera.top=half+panY;camera.bottom=-half+panY
  const y=height*.435-.28,r=131*Math.cos(pitch)
  camera.position.set(r*Math.sin(yaw),y+131*Math.sin(pitch),r*Math.cos(yaw))
  camera.lookAt(0,y,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
  renderer.render(scene,camera);labels()
  if(pulse||motion)paint()
 }
 function paint(){if(!frame&&!disposed)frame=requestAnimationFrame(draw)}
 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.9))
  renderer.setSize(Math.max(host.clientWidth,1),Math.max(host.clientHeight,1),false)
  paint()
 }
 const observer=new ResizeObserver(resize);observer.observe(host)
 function setView(mode){
  if(mode==='in'||mode==='out'){motion=null;zoom=clamp(zoom*(mode==='in'?1.24:.81),.68,4);paint();return}
  const end=mode==='top'?0:.45
  motion={start:performance.now(),yaw,pitch,delta:Math.atan2(Math.sin(end-yaw),Math.cos(end-yaw)),end:mode==='top'?1.5706:.875,x:panX,y:panY,zoom}
  paint()
 }
 function update(parts,changes=[],fresh=false){
  hoverMark.visible=false;pulse=null;pulseGroup.clear()
  if(kit)A.dispose(kit)
  kit=A.kit(parts);scene.add(kit)
  last=kit.userData.last
  const prevHeight=height
  height=Math.max(1.6,kit.userData.max)
  if(fresh){
   yaw=.45;pitch=height>9?.66:.875;zoom=1;panX=panY=0;motion=null
  }else if(zoom>1.25)panY+=(prevHeight-height)*.435*Math.cos(pitch)
  const extent=Math.max(17,13+height*.55)
  Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent})
  sun.shadow.camera.updateProjectionMatrix();sun.target.position.y=height*.5
  collision=parts.map(part=>{
   const [w,d]=B.footprint(part),x2=part.x+w,z2=part.z+d,y2=part.y+B.types[part.id].plates
   return {part,x2,z2,y2,box:new T.Box3(new T.Vector3(part.x-8,part.y*.4,part.z-8),
    new T.Vector3(x2-8,y2*.4+(B.types[part.id].family==='Tile'?0:.12),z2-8))}
  })
  if(changes.length&&!reduced.matches){
   const refs=[],arrived=new Set(changes.filter(c=>!c.before).map(c=>c.after))
   if(arrived.size)for(const mesh of kit.children){
    mesh.userData.refs.forEach((part,index)=>{
     if(!arrived.has(part))return
     const matrix=new T.Matrix4();mesh.getMatrixAt(index,matrix)
     refs.push({mesh,index,matrix,y:matrix.elements[13]})
    })
   }
   for(const c of changes.slice(-4))outline(pulseGroup,c.after||c.before,pulseMat)
   pulse={start:performance.now(),refs}
  }
  setPeers(guests,true);paint()
 }
 function preview({cursor,ghosts=[],mode,color,invalid=false,mirror='off'}){
  if(display){A.dispose(display);display=null}
  badge.clear();hoverMark.visible=false
  crease.visible=mirror!=='off';crease.rotation.y=mirror==='x'?0:Math.PI/2
  if(ghosts.length){
   const tint=invalid||mode==='erase'
   guideMat.color.set(tint?'#ff4633':'#fff89a')
   const list=ghosts.map(p=>mode==='paint'&&!invalid?{...p,color}:p)
   display=A.kit(list,true)
   for(const o of display.children){
    o.castShadow=o.receiveShadow=false;o.renderOrder=3;o.material=tint?badMat:ghostMat
   }
   scene.add(display)
   for(const p of list)outline(badge,p,guideMat)
  }
  if(cursor){
   const pin=mesh(badge,ring,mirrorMat,cursor.x-7.5,marker(cursor)+.235,cursor.z-7.5)
   pin.rotation.x=-Math.PI/2;pin.renderOrder=7
  }
  paint()
 }
 const mateMaterials=tints.map(color=>own(new T.MeshBasicMaterial({color,transparent:true,depthTest:false,depthWrite:false})))
 const pinGeo=own(new T.CylinderGeometry(.065,.04,1,8))
 function setPeers(incoming,force=false){
  const current=JSON.stringify(incoming)
  if(!force&&seat===current)return
  seat=current;guests=incoming
  labelGroup.clear()
  const remain=new Set(buttons.keys())
  for(const row of incoming){
   const {cursor,tint}=row
   if(!cursor)continue
   const idx=tint%tints.length,col=tints[idx],mat=mateMaterials[idx]
   const x=cursor.x-7.5,z=cursor.z-7.5,y=marker(cursor)+.24
   const post=mesh(labelGroup,pinGeo,mat,x,y+.58,z),base=mesh(labelGroup,ring,mat,x,y,z)
   post.renderOrder=base.renderOrder=7;post.scale.y=1.25;base.rotation.x=-Math.PI/2
   const el=buttons.get(tint)?.el||document.createElement('button')
   el.type='button';el.className='cbGuest'+(row.ping?' isCalling':'')
   el.style.setProperty('--pin',col)
   el.textContent=(row.ping?'看这里！':row.name)+' · '+C.cell(cursor.x,cursor.z)
   el.title='查看 '+row.name+' 选的格子'
   el.onclick=()=>focus(cursor)
   if(!el.parentNode)host.append(el)
   buttons.set(tint,{el,tip:new T.Vector3(x,y+1,z)})
   remain.delete(tint)
  }
  for(const id of remain){buttons.get(id).el.remove();buttons.delete(id)}
  paint()
 }
 // Use a small AABB per brick instead of testing every triangle of every
 // stud. Clicking the side of a wall still reaches that exact brick.
 function hit(x,y){
  if(!kit)return null
  const rect=canvas.getBoundingClientRect()
  ndc.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2)
  ray.setFromCamera(ndc,camera)
  let closest=Infinity,found=null
  for(const c of collision){
   if(!ray.ray.intersectBox(c.box,local))continue
   const dist=local.distanceToSquared(ray.ray.origin)
   if(dist>=closest)continue
   closest=dist
   found={x:clamp(Math.floor(local.x+8),c.part.x,c.x2-1),z:clamp(Math.floor(local.z+8),c.part.z,c.z2-1),y:c.part.y}
  }
  return found
 }
 function hover(e){
  if(e.pointerType!=='mouse')return
  const v=hit(e.clientX,e.clientY)
  if(look(v))return
  hoverMark.visible=!!v
  if(v)hoverMark.position.set(v.x-7.5,marker(v)+.244,v.z-7.5)
  paint()
 }
 const pointers=new Map()
 let pinch=0
 const gap=()=>{const [a,b]=[...pointers.values()];return Math.hypot(b.x-a.x,b.y-a.y)}
 function pan(dx,dy){
  const d=fit()/zoom/host.clientHeight
  panX=clamp(panX-dx*d,-14,14);panY=clamp(panY+dy*d,-Math.max(height*.5,13),Math.max(height*.5,13))
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
  if(pointers.size>=2||![0,2].includes(e.button))return
  motion=null;hoverMark.visible=false;canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===2,drag:false})
  if(pointers.size===2){for(const v of pointers.values())v.drag=true;pinch=gap()}
 }
 canvas.onpointermove=e=>{
  const pos=pointers.get(e.pointerId)
  if(!pos){if(!pointers.size)hover(e);return}
  const dx=e.clientX-pos.x,dy=e.clientY-pos.y
  if(!pos.drag&&Math.hypot(dx,dy)<5)return
  pos.x=e.clientX;pos.y=e.clientY;pos.drag=true
  if(pointers.size===2){
   const next=gap()
   if(next>10&&pinch>10)zoom=clamp(zoom*next/pinch,.68,4)
   pan(dx*.5,dy*.5);pinch=next
  }else if(pos.pan)pan(dx,dy)
  else{
   yaw-=dx*.011;pitch=clamp(pitch+dy*.009,.065,1.5706)
  }
  paint()
 }
 canvas.onpointerup=e=>{
  const v=pointers.get(e.pointerId)
  if(!v)return
  pointers.delete(e.pointerId)
  if(!v.drag&&e.button===0){
   const cursor=hit(e.clientX,e.clientY)
   if(cursor)choose(cursor)
  }
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
 canvas.onpointerleave=()=>{hoverMark.visible=false;look(null);paint()}
 canvas.onwheel=e=>{
  e.preventDefault();motion=null
  zoom=clamp(zoom*Math.exp(-e.deltaY*.0014),.68,4);paint()
 }
 function dispose(){
  disposed=true;observer.disconnect();cancelAnimationFrame(frame)
  if(kit)A.dispose(kit)
  if(display)A.dispose(display)
  for(const {el} of buttons.values())el.remove()
  for(const m of stock)m.dispose()
  sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()
 }
 return {update,preview,top,setView,setPeers,dispose}
}
window.streetCobuildScene=scene
})()
