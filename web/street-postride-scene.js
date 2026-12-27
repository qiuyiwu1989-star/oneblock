'use strict'
function streetPostRideScene(host,action){
 const T=THREE,A=StreetArt,C=PostRide
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
 const el=renderer.domElement
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-12,12,12,-12,.1,145)
 const light=new T.DirectionalLight(0xfff4dd,2.55),rim=new T.DirectionalLight(0xdff5ff,1.28)
 light.position.set(-11,38,10);rim.position.set(6,14,-19)
 light.castShadow=true;light.shadow.mapSize.setScalar(1536);light.shadow.bias=-.00032;light.shadow.normalBias=.012
 Object.assign(light.shadow.camera,{left:-12,right:12,bottom:-14,top:14,near:1,far:95})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const shade=new T.Mesh(new T.PlaneGeometry(50,50),new T.ShadowMaterial({opacity:.21,color:0x153950}))
 shade.rotation.x=-Math.PI/2;shade.position.y=-.025;shade.receiveShadow=true
 scene.add(shade,light,light.target,rim,new T.HemisphereLight(0xffffff,0xc4d3eb,1.93))
 host.appendChild(el)
 const cells=document.createElement('div')
 cells.className='prTargets';cells.setAttribute('role','group');cells.setAttribute('aria-label','棋盘，选方向或在排路时选格子')
 host.appendChild(cells)
 const pins=Array.from({length:36},(_,i)=>{
  const b=document.createElement('button')
  b.type='button';b.className='prSquare';b.dataset.cell=i
  b.onclick=e=>{if(!swiped||e.detail===0)action({cell:i})}
  cells.appendChild(b);return b
 })
 const shadePad=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x142430,transparent:true,opacity:.23}))
 shadePad.rotation.x=-Math.PI/2;scene.add(shadePad)
 const pose=new T.Group();scene.add(pose)
 // An animated display only in play mode. The parts view always shows
 // the original five unprinted bricks.
 const visor=new T.Group();pose.add(visor)
 function facePart(w,h,x,z,y,color){
  const g=new T.Mesh(A.beveled(w,.065,h),new T.MeshBasicMaterial({color}))
  g.position.set(x,y,z);visor.add(g)
 }
 facePart(1.48,.92,0,0,1.636,0x173647)
 for(const x of [-.39,.39])facePart(.16,.35,x,-.1,1.701,0xe2fafa)
 facePart(.3,.09,0,.19,1.701,0x81dbc7)
 let field,pawn,plan,state,disposed=false,anim=0,content,model,down,swiped=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const point=i=>new T.Vector3(i%6*2-5,.803,Math.floor(i/6)*2-4)
 const render=()=>{if(!disposed)renderer.render(scene,camera)}
 function layout(){
  if(!plan||disposed)return
  const w=Math.max(host.clientWidth,1),h=Math.max(host.clientHeight,1),ar=w/h
  const pitch=content==='box'?.71:content==='edit'?1.554:1.156,yaw=content==='box'?.39:0
  const size=content==='box'?Math.max(22.5/ar,20):Math.max(18.1/ar,content==='edit'?17.4:19.25)
  const d=size/2
  Object.assign(camera,{left:-d*ar,right:d*ar,bottom:-d,top:d})
  const f=new T.Vector3(0,content==='edit'?0:1.25,content==='box'?-.15:-.56)
  camera.position.set(42*Math.cos(pitch)*Math.sin(yaw),42*Math.sin(pitch),42*Math.cos(pitch)*Math.cos(yaw)).add(f)
  camera.lookAt(f);camera.updateMatrixWorld();camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(2,Math.max(1.28,devicePixelRatio),Math.sqrt(2100000/(w*h))))
  renderer.setSize(w,h,false)
  const unit=h/size
  cells.hidden=content==='box';cells.style.setProperty('--unit',unit+'px')
  for(const [i,b] of pins.entries()){
   const p=point(i)
   if(plan.map[i]==='X')p.y=2.1
   p.project(camera)
   Object.assign(b.style,{left:(p.x+1)*w/2+'px',top:(1-p.y)*h/2+'px',width:unit*1.96+'px',height:unit*1.93*Math.sin(pitch)+'px'})
  }
  render()
 }
 function move(to,travel=false,complete=false){
  if(disposed||!pawn)return
  cancelAnimationFrame(anim)
  const start=pose.position.clone(),goal=point(to),tick=performance.now()
  const ms=travel&&!reduced?145+start.distanceTo(goal)*11:0
  let last=0
  function step(now){
   if(disposed)return
   const at=ms?Math.min(1,Math.max(0,(now-tick)/ms)):1
   if(at<1)anim=requestAnimationFrame(step)
   if(now-last<18&&at<1)return
   last=now
   pose.position.lerpVectors(start,goal,at*(2-at))
   shadePad.position.copy(pose.position);shadePad.position.y=.831
   pose.position.y=.804+Math.sin(at*Math.PI)*(complete?.85:.27)
   pose.rotation.y=(complete?Math.PI*2:0)*at
   render()
  }
  step(performance.now())
 }
 function update(work,next,mode='play'){
  const changeModel=!model||model.revision!==work.revision
  const place=changeModel||content!==mode
  if(changeModel){
   if(field){A.dispose(field);A.dispose(pawn)}
   field=A.kit(work.field)
   pawn=A.kit(work.pawn,true)
   pawn.position.set(-7,-.8,7)
   pose.add(pawn);scene.add(field)
   model=work
  }
  const travel=!place&&next.pos!==state?.pos
  state=next;plan=work.plan;content=mode
  if(place)layout()
  const dock=content!=='play'
  shadePad.visible=visor.visible=!dock
  if(dock){
   cancelAnimationFrame(anim);pose.position.set(7,.8,-7);pose.rotation.y=0
   render()
  }else if(travel||place)move(next.pos,travel,next.done)
  const route=next.order||''
  for(let i=0;i<36;i++){
   const b=pins[i],ch=plan.map[i],n=C.marks.indexOf(ch),off=ch==='X',target=!dock&&ch===route[next.next]
   const done=!dock&&route.slice(0,next.next).includes(ch)
   const courier=!dock&&i===next.pos
   b.dataset.symbol=ch
   b.dataset.lit=target?'target':done?'done':''
   b.setAttribute('aria-label',C.cell(i)+' '+(n>=0?C.names[n]:off?'墙':'路面')+(courier?' 小砌在此':'')+(target?' 下一站':''))
   b.tabIndex=dock||ch!=='.'||courier?0:-1
   b.innerHTML=courier?'':n>=0?'<span>'+(done?'✓':ch)+'</span>':off&&content==='edit'?'<em>×</em>':''
   if(!dock&&!courier&&!next.done){
    const dir=next.dest?.indexOf(i)
    if(dir>=0)b.innerHTML+='<i class="d'+dir+'">'+C.arrows[dir]+'</i>'
   }
  }
 }
 host.onpointerdown=e=>{swiped=false;down={x:e.clientX,y:e.clientY}}
 host.onpointercancel=()=>down=null
 host.onpointerup=e=>{
  if(!down||content!=='play')return
  const x=e.clientX-down.x,z=e.clientY-down.y;down=null
  if(Math.max(Math.abs(x),Math.abs(z))<23)return
  swiped=true;action({dir:Math.abs(x)>Math.abs(z)?x>0?1:3:z>0?2:0})
 }
 const obs=new ResizeObserver(layout);obs.observe(host)
 function dispose(){
  disposed=true
  host.onpointercancel=host.onpointerdown=host.onpointerup=null;obs.disconnect();cancelAnimationFrame(anim)
  if(field){A.dispose(field);A.dispose(pawn)}
  for(const m of [shade,shadePad]){m.material.dispose();m.geometry.dispose()}
  for(const m of visor.children)m.material.dispose()
  light.shadow.dispose();el.remove();cells.remove()
  renderer.dispose();renderer.forceContextLoss?.()
 }
 return {update,dispose}
}
