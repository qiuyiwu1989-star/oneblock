function createScene(holder,onmove,onclick){
 const T=THREE, renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
 const canvas=renderer.domElement
 holder.append(canvas)
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const world=new T.Scene(),stage=new T.Group(),camera=new T.OrthographicCamera(-16,16,16,-16,.1,200)
 world.add(stage)
 const sun=new T.DirectionalLight(0xfff7e8,2.4)
 sun.position.set(-15,29,18);sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{near:.1,far:85,left:-20,right:20,bottom:-20,top:20})
 sun.shadow.normalBias=.012; sun.shadow.bias=-.0002
 const sky=new T.HemisphereLight(0xf8fbff,0xdce6ff,1.8)
 const rim=new T.DirectionalLight(0xffffff,1.35)
 rim.position.set(10,16,-19)
 world.add(sun,sky,rim)
 const ground=new T.Mesh(new T.PlaneGeometry(120,120),new T.ShadowMaterial({opacity:.085,color:0x163f71}))
 ground.rotation.x=-Math.PI/2;ground.position.y=-.35;ground.receiveShadow=true;world.add(ground)
 const matcache=new Map(),geocache=new Map()
 function rounded(w,h,l){
  const key=[w,h,l].join()
  if(geocache.has(key))return geocache.get(key)
  const g=new T.BoxGeometry(1,1,1,5,5,5),v=g.attributes.position,n=g.attributes.normal
  for(let i=0;i<v.count;i++){
    let p=new T.Vector3().fromBufferAttribute(v,i)
    const r=.043,c=p.clone()
    for(let j=0;j<3;j++){
      let a=p.getComponent(j),b=[w,h,l][j]/2-r,s=Math.sign(a)
      c.setComponent(j,b*s)
      p.setComponent(j,s*(Math.abs(a)-.1))
    }
    p.normalize()
    n.setXYZ(i,p.x,p.y,p.z);c.addScaledVector(p,r)
    v.setXYZ(i,c.x,c.y,c.z)
  }
  geocache.set(key,g);return g
 }
 const stud=new T.LatheGeometry([[.31,0],[.302,.014],[.302,.187],[.299,.204],[.29,.216],[.275,.222],[0,.222]].map(p=>new T.Vector2(...p)),28)
 function material(color,faded){
  let key=color+'-'+faded
  if(!matcache.has(key)){
   let c=new T.Color(LIB.e.colors[color].hex)
   if(faded)c.lerp(new T.Color(0xc8d9e8),.7)
   matcache.set(key,new T.MeshStandardMaterial({color:c,roughness:.30,metalness:0}))
  }
  return matcache.get(key)
 }
 let overview=false,objects=[], ghost,angle=.62,elev=.53,zoom=1,center=4,current=[],frame=0
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 const focus=new T.Box3Helper(new T.Box3(),0x1267da)
 focus.visible=false;world.add(focus)
 function body(p,mt,build){
   const [w,l]=B.footprint(p),t=B.types[p.id],height=t.plates*.40
   const x=p.x-8+w/2,z=p.z-8+l/2
   const m=new T.Mesh(rounded(w-.027,height-.016,l-.027),mt)
   m.position.set(x,p.y*.4+height/2,z)
   m.castShadow=m.receiveShadow=build
   m.userData.part=p
   if(build)objects.push(m)
   if(t.family!=='Tile'){
    const pegs=new T.InstancedMesh(stud,mt,w*l)
    let k=0
    for(let a=0;a<w;a++)for(let b=0;b<l;b++)pegs.setMatrixAt(k++,new T.Matrix4().makeTranslation(a+.5-w/2,height/2-.01,b+.5-l/2))
    pegs.castShadow=pegs.receiveShadow=build
    m.add(pegs)
   }
   return m
 }
 function dispose(m){if(m.isInstancedMesh)m.dispose();for(let sub of m.children)if(sub.isInstancedMesh)sub.dispose()}
 function hide(){
  if(ghost){world.remove(ghost);dispose(ghost);ghost.material.dispose();ghost=null}
  focus.visible=false;request()
 }
 function highlight(p,ok,add){
  hide();if(!p)return
  const [w,l]=B.footprint(p),y=p.y*.4
  if(add){
   ghost=body(p,new T.MeshBasicMaterial({color:ok?0x258cff:0xf14530,transparent:true,opacity:.58,depthWrite:false}),false)
   world.add(ghost)
  }
  focus.box.min.set(p.x-8-.02,y,p.z-8-.02)
  focus.box.max.set(p.x+w-8+.02,y+B.types[p.id].plates*.4,p.z+l-8+.02)
  focus.material.color.set(ok?0x085de5:0xe43624)
  focus.visible=true
 }
 function neighborhood(tiles){
   hide();overview=true;center=4;zoom=1;elev=.69;angle=.56
   stage.children.forEach(dispose);stage.clear();objects=[]
   // Batch the nine modules by geometry/material, and keep the tile for each hit.
   const batches=new Map()
   function instance(g,m,x,y,z,tile){
    const key=g.uuid+' '+m.uuid
    if(!batches.has(key))batches.set(key,{g,m,items:[]})
    batches.get(key).items.push([x,y,z,tile])
   }
   for(const tile of tiles){
    const {last}=B.check(tile.parts)
    for(const p of tile.parts){
     const [w,l]=B.footprint(p),t=B.types[p.id],h=t.plates*.4
     const x=p.x-8+16*tile.dx,z=p.z-8+16*tile.dz,m=material(p.color,false)
     instance(rounded(w-.027,h-.016,l-.027),m,x+w/2,p.y*.4+h/2,z+l/2,tile)
     if(t.family!=='Tile')B.cells(p,(u,v)=>{
       if(last[v*16+u]?.part===p)instance(stud,m,x+u-p.x+.5,p.y*.4+h-.01,z+v-p.z+.5,tile)
     })
    }
   }
   for(const {g,m,items} of batches.values()){
    const group=new T.InstancedMesh(g,m,items.length)
    group.userData.tiles=items.map(n=>n[3])
    items.forEach(([x,y,z],i)=>group.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,z)))
    stage.add(group)
    if(g!==stud)objects.push(group)
   }
   request()
 }
 function outline(tile){
   hide();if(!tile)return
   const {dx,dz}=tile
   focus.box.min.set(dx*16-8,.05,dz*16-8);focus.box.max.set(dx*16+8,.85,dz*16+8)
   focus.material.color.set(0x135ffd);focus.visible=true
 }
 function draw(parts,hot=null,all=parts){
   if(overview){angle=.62;elev=.53;zoom=1}
   overview=false
  current=parts
  hide()
  stage.children.forEach(dispose);stage.clear();objects=[]
  for(let p of parts)stage.add(body(p,material(p.color,hot&&!hot.includes(p)),true))
  center=Math.max(2.6,Math.max(...all.map(p=>(p.y+B.types[p.id].plates)*.4))*.42)
  resize()
 }
 function render(){
   frame=0
   const w=holder.clientWidth,h=holder.clientHeight
   if(!w||!h)return
   const d=(overview?Math.max(57,74*h/w):Math.max(21.8,center*2.1+12,26.4*h/w))/zoom
   camera.top=d/2;camera.bottom=-d/2;camera.left=-d*w/h/2;camera.right=d*w/h/2
   const c=center-.25
   camera.position.set(Math.sin(angle)*Math.cos(elev)*60,c+Math.sin(elev)*60,Math.cos(angle)*Math.cos(elev)*60)
   camera.lookAt(0,c,0); camera.updateProjectionMatrix()
   renderer.render(world,camera)
 }
 function request(){if(!frame)frame=requestAnimationFrame(render)}
 function resize(){renderer.setSize(holder.clientWidth,holder.clientHeight);request()}
 function pick(event){
   const b=canvas.getBoundingClientRect()
   pointer.set(2*(event.clientX-b.x)/b.width-1,1-2*(event.clientY-b.y)/b.height)
   ray.setFromCamera(pointer,camera)
   const hit=ray.intersectObjects(objects,false)[0]
   if(!hit)return null
   if(overview)return hit.object.userData.tiles[hit.instanceId]
   const p=hit.object.userData.part,[w,l]=B.footprint(p)
   return {part:p,x:Math.max(p.x,Math.min(p.x+w-1,Math.floor(hit.point.x+8))),z:Math.max(p.z,Math.min(p.z+l-1,Math.floor(hit.point.z+8)))}
 }
 let drag
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,angle,elev};hide()}
 canvas.onpointermove=e=>{
   if(!drag){if(e.pointerType!=='touch')onmove(pick(e));return}
   let x=e.clientX-drag.x,y=e.clientY-drag.y
   if(Math.hypot(x,y)>4||drag.moved){
    drag.moved=true;canvas.style.cursor='grabbing'
    angle=drag.angle-x*.009;elev=Math.min(1.55,Math.max(.07,drag.elev+y*.008));request()
   }
 }
 canvas.onpointerup=e=>{canvas.style.cursor='';if(drag&&!drag.moved)onclick(pick(e));drag=null}
 canvas.onpointercancel=()=>{drag=null}
 canvas.onpointerleave=()=>{if(!drag)onmove(null)}
 function scale(f){zoom=Math.min(3.8,Math.max(.5,zoom*f));request()}
 canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-Math.max(-100,Math.min(100,e.deltaY))*.002))};
 new ResizeObserver(resize).observe(holder)
 return {relief:()=>{angle=.18;elev=1.19;zoom=1.06;request()},front:()=>{angle=.36;elev=.25;zoom=1.04;request()},draw,neighborhood,outline,highlight,hide,scale,reset:()=>{angle=.62;elev=.53;zoom=1;request()},top:()=>{angle=0;elev=1.57;zoom=1;request()},canvas}
}
