;(()=>{
 'use strict'
 const T=window.THREE,M=window.WarehouseMotion
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
 function stage(host,order,route){
   const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.8))
   renderer.outputColorSpace=T.SRGBColorSpace
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
   const canvas=renderer.domElement
   canvas.setAttribute('aria-label','三维拣件仿真，可拖动旋转。')
   host.prepend(canvas)
   const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,120)
   const light=new T.DirectionalLight(0xfff7dc,2.35)
   light.position.set(-10,19,11);light.castShadow=true;light.shadow.mapSize.set(1024,1024)
   Object.assign(light.shadow.camera,{left:-16,right:16,top:15,bottom:-15,near:.1,far:60})
   light.shadow.normalBias=.014;light.shadow.bias=-.0003
   const rim=new T.DirectionalLight(0xb8e8ff,1.12);rim.position.set(6,10,-10)
   scene.add(light,rim,new T.HemisphereLight(0xffffff,0xc7d7e4,1.68))
   const steel='#778d99',ink='#1b3948',dark='#112939',rubber='#253343',white='#eaf4f2',mint='#04b699',gold='#ffaf18',sun='#ffcc4a'
   const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,20)
   const mats=new Map(),geo=new Set([cube,round]),maps=[],meshGroups=[]
   function mat(c){
     if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:c===steel?.32:.59,metalness:c===steel?.47:.08}))
     return mats.get(c)
   }
   function add(parent,...xyz){
     const group=new T.Group()
     if(xyz.length)group.position.set(...xyz)
     parent.add(group);return group
   }
   const tmp=new T.Object3D(),color=new T.Color()
   function batch(geometry,capacity){
     const m=new T.InstancedMesh(geometry,mat('#ffffff'),capacity)
     m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;m.count=0
     meshGroups.push(m);scene.add(m);return m
   }
   function put(m,c,x,y,z,w,h,d){
     const i=m.count++
     tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.updateMatrix()
     m.setMatrixAt(i,tmp.matrix);m.setColorAt(i,color.set(c))
   }
   const boxes=batch(cube,400),pins=batch(round,150),parts=batch(cube,25),studs=batch(round,24*256)
   const base=(...args)=>put(boxes,...args)
   const pin=(...args)=>put(pins,...args)
   function solid(parent,shape,c,x,y,z,w,h,d){
     const m=new T.Mesh(shape,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d)
     m.castShadow=true;m.receiveShadow=true
     parent.add(m);return m
   }
   const box=(g,...args)=>solid(g,cube,...args)
   const rod=(g,c,x,y,z,w,h)=>solid(g,round,c,x,y,z,w,h,w)
   function label(title,x,z,tint){
     const el=document.createElement('canvas');el.width=512;el.height=70
     const ctx=el.getContext('2d')
     ctx.fillStyle=tint;ctx.font='700 42px sans-serif';ctx.textBaseline='middle';ctx.textAlign='center'
     ctx.fillText(title,256,36)
     const texture=new T.CanvasTexture(el)
     texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;maps.push(texture)
     const g=new T.PlaneGeometry(4.4,.6),m=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false})
     geo.add(g);mats.set('label'+maps.length,m)
     const p=new T.Mesh(g,m);p.rotation.x=-Math.PI/2;p.position.set(x,.676,z);scene.add(p)
   }
   const shadowMat=new T.ShadowMaterial({opacity:.18})
   const groundGeo=new T.PlaneGeometry(90,90)
   mats.set('shadow',shadowMat);geo.add(groundGeo)
   const ground=new T.Mesh(groundGeo,shadowMat)
   ground.receiveShadow=true;ground.rotation.x=-Math.PI/2;ground.position.y=-.17;scene.add(ground)
   // Cabinet, feet, tray wells and top rails. All static parts are instanced.
   base(ink,0,.12,0,21.5,.46,9.7);base(steel,0,.385,0,21.32,.12,9.5)
   base(dark,0,.49,0,20.5,.13,9.25)
   for(const sign of [-1,1]){
     const x=sign*4.77
     base(white,x,.61,0,9.37,.11,9.2)
     base(sign===-1?mint:gold,x,.64,4.57,9.37,.1,.12)
     label(sign===-1?'01    备 料 盘':'02    装 袋 盘',x,4.08,sign===-1?'#045e51':'#874100')
     for(let i=0;i<12;i++){
       const p=M.cell(i,sign===1)
       base(sign===-1?'#98b6be':'#bfccd0',p.x,.673,p.z,2.22,.04,2.4)
       base(sign===-1?'#d3e2e2':'#edf1ef',p.x,.712,p.z,2.08,.064,2.23)
     }
     for(const z of [-4.15,4.15]){
       const px=10.08*sign
       base(ink,px,2.37,z,.6,3.96,.64)
       base(steel,px-.19*sign,2.37,z,.15,3.96,.67)
       base(dark,px,.69,z,.86,.49,.92)
       base(gold,px,4.49,z,.89,.28,.86)
       pin(white,px,4.67,z,.22,.12,.22)
     }
     base(ink,sign*10.08,4.12,0,.55,.36,8.7)
     base(steel,sign*10.08,4.35,0,.31,.12,8.2)
     for(let i=0;i<13;i++)base(i%4===0?gold:white,sign*10.47,.61,(i-6)*.58,i%4===0?.34:.15,.03,.051)
     for(let i=0;i<9;i++)base(ink,sign*(i*.24+.65),.16,4.86,.09,.22,.04)
   }
   for(let i=0;i<3;i++)base([mint,gold,white][i],-9.2+.42*i,.16,4.86,.26,.14,.05)
   const source=box(scene,mint,0,.746,0,2.16,.008,2.34)
   const dest=box(scene,sun,0,.746,0,2.16,.008,2.34)
   // The gantry translates on Z. The trolley translates on X. The two guide
   // rods telescope in Y above a parallel jaw gripper with soft contact pads.
   const bridge=add(scene),trolley=add(bridge),grip=add(trolley)
   for(const i of [-1,1]){
     box(bridge,ink,i*10.08,4.53,-.69,.83,.33,1.1)
     box(bridge,gold,i*10.08,4.78,-.69,.91,.22,.99)
     box(bridge,white,i*10.09,4.8,-.13,.5,.1,.1)
   }
   box(bridge,steel,0,4.52,-.69,19.75,.43,.49)
   box(bridge,ink,0,4.58,-.4,19.71,.24,.1)
   box(bridge,white,0,4.8,-.69,19.7,.14,.41)
   box(bridge,dark,0,4.84,-.7,18.8,.1,.25)
   for(let i=0;i<2;i++)box(bridge,sun,i?8.94:-8.94,4.57,-.33,.51,.11,.045)
   box(trolley,dark,0,4.92,-.28,1.44,.35,1.46)
   box(trolley,gold,0,4.76,.11,1.56,.91,1.06)
   box(trolley,sun,0,5.27,.07,1.2,.14,.95)
   box(trolley,ink,0,4.85,.657,1.19,.41,.07)
   box(trolley,mint,0,4.87,.704,.54,.13,.05)
   box(trolley,ink,0,4.25,0,1.3,.17,.81)
   for(const sign of [-1,1])rod(trolley,steel,sign*.47,5.36,0,.13,.09)
   const guides=[rod(trolley,steel,-.37,0,0,.16,1),rod(trolley,steel,.37,0,0,.16,1),rod(trolley,dark,0,0,0,.32,1)]
   box(grip,ink,0,.29,0,2.28,.18,.62)
   box(grip,gold,0,.44,0,1.07,.2,.75)
   box(grip,steel,0,.23,.34,2.19,.12,.08)
   const jaws=[-1,1].map(s=>{
     const jaw=add(grip)
     box(jaw,dark,0,.13,0,.22,.22,.71)
     const arm=box(jaw,steel,s*.04,-.2,0,.12,.5,.48)
     const pad=box(jaw,rubber,-s*.05,-.2,0,.07,.24,.51)
     return {s,jaw,arm,pad}
   })
   const moving=add(scene)
   const body=box(moving,white,0,0,0,1,1,1)
   const bumps=new T.InstancedMesh(round,mat('#ffffff'),256)
   bumps.castShadow=true;bumps.receiveShadow=true;bumps.frustumCulled=false;moving.add(bumps);meshGroups.push(bumps)
   function buildPiece(o,x,z,dynamic=false){
     const dim=M.size(o),{height:h,width:w,depth:d,u}=dim
     if(dynamic){body.material=mat(o.hex);body.scale.set(w,h,d);body.position.y=h/2}
     else put(parts,o.hex,x,M.floor+h/2,z,w,h,d)
     if(!dim.stud)return
     const mesh=dynamic?bumps:studs
     for(let i=0;i<dim.w;i++)for(let j=0;j<dim.l;j++){
       put(mesh,o.hex,x+u*(i+.5-dim.w/2),(dynamic?0:M.floor)+h+dim.stud/2,z+u*(j+.5-dim.l/2),u*.61,dim.stud,u*.61)
     }
   }
   let step=-1
   function updateTray(f){
     if(f.number===step)return
     step=f.number
     const j=f.job,tray=route.bags[j.bag],bag=order.bags[j.bag]
     bumps.count=parts.count=studs.count=0
     tray.slots.forEach((code,i)=>{
       if(code&&i!==j.slot){const p=M.cell(i);buildPiece(order.parts[code],p.x,p.z)}
     })
     for(let i=0;i<j.place;i++){
       const p=M.cell(i,true)
       buildPiece(order.parts[bag.pieces[i][0]],p.x,p.z)
     }
     buildPiece(order.parts[j.code],0,0,true)
     for(const mesh of [parts,studs,bumps]){
       mesh.instanceMatrix.needsUpdate=true
       if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
     }
     source.position.set(j.src.x,.746,j.src.z);dest.position.set(j.dst.x,.746,j.dst.z)
   }
   let yaw=.28,pitch=.66,mode='overview',zoom=1,last=null,dirty=true
   const observer=new ResizeObserver(()=>{dirty=true})
   observer.observe(host)
   let drag=null
   canvas.onpointerdown=e=>{
     canvas.setPointerCapture(e.pointerId)
     drag={x:e.clientX,y:e.clientY,yaw,pitch}
   }
   canvas.onpointermove=e=>{
     if(!drag)return
     yaw=drag.yaw+(drag.x-e.clientX)*.008
     pitch=M.clamp(drag.pitch+(e.clientY-drag.y)*.007,.22,1.54);dirty=true
   }
   canvas.onpointerup=canvas.onpointercancel=()=>{drag=null}
   canvas.onwheel=e=>{e.preventDefault();zoom=M.clamp(zoom*Math.exp(-e.deltaY*.001),.75,2.2);dirty=true}
   function camera(which){
     mode=which;zoom=1
     yaw=which==='overhead'?0:.28;pitch=which==='overhead'?1.52:which==='follow'?.43:.66
     dirty=true
   }
   function render(f,force=false){
     if(!force&&!dirty&&last===f)return
     last=f
     const {job:j}=f
     updateTray(f)
     bridge.position.z=f.z;trolley.position.x=f.x;grip.position.y=f.y
     for(const rod of guides){rod.position.y=(4.2+f.y+.48)/2;rod.scale.y=4.2-f.y-.48}
     for(const {s,jaw,arm,pad} of jaws){
       const reach=.06+f.tool.stud+.69*f.tool.height
       jaw.position.x=s*(f.tool.width/2+.085+(1-f.closed)*.14)
       arm.scale.y=reach+.09;arm.position.y=(.09-reach)/2
       pad.scale.y=.52*f.tool.height;pad.position.y=-reach+pad.scale.y/2
       pad.scale.z=Math.min(f.tool.depth*.84,.54)
     }
     moving.position.copy(f.piece)
     if(dirty)renderer.setSize(host.clientWidth,host.clientHeight,false)
     const aspect=host.clientWidth/Math.max(host.clientHeight,1)
     const width=22*Math.abs(Math.cos(yaw))+10*Math.abs(Math.sin(yaw))
     const height=(22*Math.abs(Math.sin(yaw))+10*Math.abs(Math.cos(yaw)))*Math.sin(pitch)+5.9*Math.cos(pitch)
     const follow=mode==='follow',span=(follow?Math.max(9.8,7.7*aspect):Math.max(width,height*aspect)*1.1)/zoom
     const target=new T.Vector3(follow?f.x:0,follow?2.5:1.95,follow?f.z:0)
     cam.position.set(Math.sin(yaw)*Math.cos(pitch)*36,Math.sin(pitch)*36,Math.cos(yaw)*Math.cos(pitch)*36).add(target)
     cam.lookAt(target);cam.left=-span/2;cam.right=span/2;cam.top=span/2/aspect;cam.bottom=-cam.top
     cam.updateProjectionMatrix()
     renderer.render(scene,cam);dirty=false
   }
   function close(){
     observer.disconnect()
     for(const m of meshGroups)m.dispose()
     for(const g of geo)g.dispose()
     for(const m of mats.values())m.dispose()
     for(const map of maps)map.dispose()
     light.shadow.dispose()
     renderer.dispose();renderer.forceContextLoss();canvas.remove()
   }
   return {render,camera,close}
 }
 const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 const icons={
   pause:'<path d="M7 5v14M17 5v14" stroke-width="5"/>',
   play:'<path d="M6 4v16l13-8Z" fill="currentColor"/>',
   previous:'<path d="M5 5v14M18 6 8 12l10 6Z" fill="currentColor"/>',
   next:'<path d="M19 5v14M6 6l10 6-10 6Z" fill="currentColor"/>',
   reset:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
   close:'<path d="M5 5l14 14M19 5 5 19"/>'
 }
 const icon=name=>'<svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" aria-hidden="true">'+icons[name]+'</svg>'
 const viewButton=(name,label)=>'<button data-view="'+name+'" aria-pressed="'+(name==='overview')+'">'+label+'</button>'
 window.openWarehouse=function(order,from=0){
   const root=document.querySelector('#robot'),route=M.plan(order)
   const $=s=>root.querySelector(s)
   const total=route.seconds
   root.innerHTML='<div class="simHead"><div><h2>机器人预演 <span class="pill green">只读仿真</span></h2><small>'+esc(order.name)+' · 供货 '+order.total+' 件 · 跳过自备 '+order.self+' 件</small></div><button data-sim="exit" aria-label="关闭预演">'+icon('close')+'</button></div>'+
    '<div class="simBody"><div class="simStage"><div id="simCanvas"></div>'+
      '<div class="simViews">'+viewButton('overview','全景')+viewButton('overhead','俯视')+viewButton('follow','跟随')+'</div>'+
      '<div class="simKey"><span>备料盘</span><span>装袋盘</span></div><div id="sPhase"></div></div>'+
    '<section class="simInfo"><div class="simPart"><small>当前件 <span id="sPiece"></span></small><h3 id="sTitle"></h3><b class="mono" id="sElement"></b><small id="sBin"></small></div>'+
    '<div class="simBag"><small id="sPosition"></small><b class="mono" id="sBag"></b><small id="sLine"></small><small id="sKit"></small></div>'+
    '<div class="simStats"><div class="between"><b id="sCount"></b><small id="sPercent"></small></div><div class="progress"><i id="sBar"></i></div><small>机械手虚拟坐标</small><div id="sXYZ" class="mono"></div></div>'+
    '<div class="simNav"><button data-sim="prevBag">上一袋</button><button data-sim="nextBag">下一袋</button></div>'+
    '</section></div>'+
    '<div class="simFoot"><div class="simTime"><span id="sClock">0:00</span><input type="range" min="0" max="'+total+'" step=".01" value="0" aria-label="播放位置" id="sSeek"><span>'+clock(Math.ceil(total))+'</span></div>'+
    '<div class="simTransport"><button data-sim="reset" aria-label="复位">'+icon('reset')+'</button><button data-sim="prev" aria-label="上一件">'+icon('previous')+'</button><button data-sim="toggle" class="primary"></button><button data-sim="next" aria-label="下一件">'+icon('next')+'</button>'+
    '<label>速度 <select id="sSpeed" aria-label="预演速度">'+[.5,1,2,4,8,16].map(n=>'<option value="'+n+'"'+(n===1?' selected':'')+'>'+n+'×</option>').join('')+'</select></label><small id="sEta"></small></div>'+
    '<p>拖动旋转，滚轮缩放。料格按袋调整，积木按格缩放。坐标与时长仅供动画估算，不反映设备参数，不写入拣件记录。</p></div>'
   root.showModal()
   let model
   try{model=stage($('#simCanvas'),order,route)}
   catch(e){
     root.innerHTML='<h2>暂时无法显示三维预演</h2><p>请使用支持 WebGL 的浏览器。订单与拣件进度保持不变。</p><button>关闭</button>'
     root.querySelector('button').onclick=()=>root.close();return
   }
   let time=route.bags[from]?.start||0,speed=1,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
   let stamp=performance.now(),raf=0,frame=null,updated=-1,painted=0,closing=false
   function controls(){
     $('[data-sim="toggle"]').innerHTML=playing?icon('pause')+'暂停':icon('play')+(time>=total?'重播':'播放')
   }
   function update(force=false){
     const f=M.frame(route,time),job=f.job
     frame=f
     model.render(f,force)
     const bag=order.bags[job.bag]
     if(f.number!==updated||force){
       updated=f.number
       const row=order.parts[job.code]
       $('#sPiece').textContent=(f.number+1)+' / '+order.total
       $('#sTitle').textContent=row.title
       $('#sElement').textContent='元素号 '+job.code
       $('#sBin').textContent=(row.bin?'库位 '+row.bin:'库位未登记')+' · 虚拟格 '+M.label(job.slot)
       $('#sPosition').textContent='袋号 · 第 '+(job.bag+1)+' / '+order.bags.length+' 袋'
       $('#sBag').textContent=bag.id
       $('#sLine').textContent=order.lines[bag.line-1]+' · 第 '+bag.copy+' 套'
       $('#sKit').textContent='图册第 '+bag.step+' 步 · 袋内第 '+(job.place+1)+' / '+bag.pieces.length+' 件'
       $('[data-sim="prevBag"]').disabled=job.bag===0
       $('[data-sim="nextBag"]').disabled=job.bag===order.bags.length-1
       $('[data-sim="prev"]').disabled=f.number===0
       $('[data-sim="next"]').disabled=f.number===order.total-1
     }
     $('#sPhase').textContent=time>=total?'预演完成':f.stage
     $('#sXYZ').textContent='X '+f.x.toFixed(1)+'　Y '+f.y.toFixed(1)+'　Z '+f.z.toFixed(1)
     $('#sCount').textContent='模拟入袋 '+f.done+' 件'
     const pc=Math.floor(f.done/order.total*100)
     $('#sPercent').textContent=pc+'%';$('#sBar').style.width=pc+'%'
     $('#sClock').textContent=clock(time>=total?Math.ceil(total):time);$('#sSeek').value=time
     $('#sEta').textContent='预计余时 '+clock(Math.ceil((total-time)/speed))
     root.dataset.item=f.number+1
     root.dataset.phase=f.phase
   }
   function toggle(next){
     playing=next
     if(playing&&time>=total)time=0
     stamp=performance.now();controls();update(true)
   }
   function tick(t){
     if(closing)return
     if(playing){
       time=Math.min(total,time+Math.max(0,t-stamp)/1000*speed)
       if(time>=total){playing=false;controls()}
       update()
     }else if(t-painted>50)model.render(frame)
     stamp=t;if(playing||t-painted>50)painted=t
     raf=requestAnimationFrame(tick)
   }
   function seek(t){
     time=M.clamp(t,0,total)
     if(time>=total)playing=false
     stamp=performance.now();controls();update(true)
   }
   function click(e){
     const target=e.target.closest('button')
     if(!target||target.disabled)return
     const {view,sim}=target.dataset
     if(view){
       for(const b of root.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===view))
       model.camera(view);update(true);return
     }
     if(sim==='exit')root.close()
     else if(sim==='toggle')toggle(!playing)
     else if(sim==='reset'){playing=false;seek(0)}
     else if(sim==='prev'||sim==='next')seek(route.jobs[frame.number+(sim==='prev'?-1:1)].start)
     else if(sim==='prevBag'||sim==='nextBag')seek(route.bags[frame.job.bag+(sim==='prevBag'?-1:1)].start)
   }
   $('#sSeek').oninput=e=>{playing=false;seek(Number(e.target.value))}
   $('#sSpeed').onchange=e=>{speed=Number(e.target.value);update(true)}
   function key(e){
     if(['INPUT','BUTTON','SELECT'].includes(e.target.tagName))return
     if(e.code==='Space'){e.preventDefault();toggle(!playing)}
   }
   function visibility(){if(document.hidden)toggle(false)}
   root.addEventListener('click',click);root.addEventListener('keydown',key)
   document.addEventListener('visibilitychange',visibility)
   root.addEventListener('close',()=>{
     closing=true;cancelAnimationFrame(raf)
     root.removeEventListener('click',click);root.removeEventListener('keydown',key)
     document.removeEventListener('visibilitychange',visibility)
     model.close();root.replaceChildren()
   },{once:true})
   controls();update(true);raf=requestAnimationFrame(tick)
 }
})()
