// 江南雨巷. Only miniature shop replicas are physical goods. The interactive
// scenery lives in this room and does not change the order, map or shared state.
;(function(root){
'use strict'
const addresses=['听雨茶楼','拱月石桥','花窗伞坊']
const pi=Math.PI,tau=pi*2
const smooth=t=>(t=Math.min(1,Math.max(0,t)),t*t*(3-2*t))
function room(scene,{building,theme='day',layout=0,decor=0,shop=null}={}){
 const kind=addresses.indexOf(building)
 if(kind<0)return
 const T=THREE,tea=kind===0,barge=kind===1,silk=kind===2
 const night=theme==='night',dusk=theme==='sunset'
 const rest=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false}
 const lighting=night?2:dusk?1:0
 const pick=(a,b,c)=>[a,b,c][lighting]
 const pine='#154b46',jade='#338477',white='#fff8d9',honey='#ffcb72',gold='#e39c42',red='#dc402e',ink='#182639'
 const bamboo='#82b244',peach='#f59b75',pink='#f68499',rose='#b62942',cream='#f6dcac',deep='#16334b'
 const walnut='#623130',lacquer='#8f251f',elm='#99452a',oak='#cc7a3d',clay='#c15029',plum='#5b253c'
 const [dark,trim,main,bright,fabric,wall]=[
  ['#293336','#844529','#215a50','#b73726','#60a77f','#ffefd6'],
  ['#402134','#9c3829','#195469','#ce3c2a','#389caa','#ffc982'],
  ['#4e243a','#b05238','#a73442','#d9293f','#efa993','#ffecd1']
 ][kind]
 const bg0=scene.background,fog0=scene.fog
 const owned=new Set(),save=x=>(owned.add(x),x)
 const solids=[],displays=[],updates=[],shadow=[]
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
 const fixed=(...args)=>{const g=group(...args);g.userData.still=true;return g}
 const home=group(scene),shell=group(home),mini=group(home),full=group(home)
 home.name=['听雨茶庭','月下画舫','晴雨伞阁'][kind]
 shell.visible=full.visible=false
 const V=(...args)=>new T.Vector3(...args)
 const matte=save(new T.MeshPhongMaterial({shininess:29,specular:0x2e2420}))
 const flat=save(new T.MeshBasicMaterial({side:T.DoubleSide}))
 const satin=save(new T.MeshLambertMaterial({side:T.DoubleSide,emissive:night?0x120a17:0x020202}))
 const china=save(new T.MeshPhongMaterial({specular:0xe4aa8d,shininess:64}))
 const round=save(new T.CylinderGeometry(1,1,1,16))
 const disc=save(new T.CylinderGeometry(1,1,1,32))
 const cone=save(new T.CylinderGeometry(.66,1,1,12)),bud=save(new T.CylinderGeometry(1,.69,1,14))
 const globe=save(new T.SphereGeometry(1,14,9)),gem=save(new T.SphereGeometry(1,7,5))
 const peg=save(new T.CylinderGeometry(.285,.309,.19,9))
 const loop=save(new T.TorusGeometry(1,.05,5,28)),band=save(new T.TorusGeometry(1,.115,6,32))
 const unit=StreetArt.beveled(1,1,1),cube=save(new T.BoxGeometry(1,1,1))
 const batches=new Map(),dummy=new T.Object3D()
 let parent=home,material=matte
 function inGroup(g,fn){const old=parent;parent=g;fn();parent=old}
 function finish(){
  // Bake static props into their parent material batches. Animated models
  // retain separate pivots so a moving teapot never moves another exhibit.
  home.updateMatrixWorld(true)
  const relative=new T.Matrix4()
  for(const [id,{g,geo,m,items}] of [...batches]){
   let out=g
   while(out.userData.still)out=out.parent
   if(out===g)continue
   relative.copy(out.matrixWorld).invert().multiply(g.matrixWorld)
   const key=out.id+':'+geo.id+':'+m.id
   if(!batches.has(key))batches.set(key,{g:out,geo,m,items:[]})
   const target=batches.get(key).items
   for(const v of items){v[0].premultiply(relative);target.push(v)}
   batches.delete(id)
  }
  for(const {g,geo,m,items} of batches.values()){
   const obj=new T.InstancedMesh(geo,m,items.length)
   obj.receiveShadow=m===matte||m===china
   obj.castShadow=obj.receiveShadow&&g===home
   items.forEach(([matrix,col],n)=>{obj.setMatrixAt(n,matrix);obj.setColorAt(n,col)})
   g.add(obj)
  }
  batches.clear()
 }
 function write(g,geo,m,c,matrix){
  const key=g.id+':'+geo.id+':'+m.id
  if(!batches.has(key))batches.set(key,{g,geo,m,items:[]})
  batches.get(key).items.push([matrix.clone(),new T.Color(c)])
 }
 function put(geo,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0,m=material){
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix()
  write(parent,geo,m,c,dummy.matrix)
 }
 const size=n=>n>6?5:n>3?2:1
 function box(c,x,y,z,w,h,d,a=0,m=material){
  if(Math.min(w,h,d)<.22||m===satin||m===flat)return put(cube,c,x,y+h/2,z,w,h,d,0,a,0,m)
  const u=size(w),v=size(h),k=size(d)
  put(StreetArt.beveled(u,v,k),c,x,y+h/2,z,w/u,h/v,d/k,0,a,0,m)
 }
 function studs(c,x,y,z,w,d){
  for(let u=.5;u<w;u++)for(let v=.5;v<d;v++)put(peg,c,x+u-w/2,y+.09,z+v-d/2)
 }
 function block(c,x,y,z,w,h,d){box(c,x,y,z,w,h,d);studs(c,x,y+h,z,w,d)}
 function cyl(c,x,y,z,r,h,m=material){put(r>3?disc:round,c,x,y+h/2,z,r,h,r,0,0,0,m)}
 function ball(c,x,y,z,r,m=material){put(r<.5?gem:globe,c,x,y,z,r,r,r,0,0,0,m)}
 function ring(c,x,y,z,r,tall=false,thick=false,m=material){put(thick?band:loop,c,x,y,z,r,r,r,tall?0:pi/2,0,0,m)}
 const a0=V(),a1=V(),a2=V(),up=V(0,1,0)
 function line(c,x,y,z,X,Y,Z,r,m=material,geo=round){
  a0.set(x,y,z);a1.set(X,Y,Z);a2.subVectors(a1,a0)
  const len=a2.length()
  if(len<1e-6)return
  dummy.position.addVectors(a0,a1).multiplyScalar(.5)
  dummy.quaternion.setFromUnitVectors(up,a2.normalize())
  dummy.scale.set(r,len,r);dummy.updateMatrix();write(parent,geo,m,c,dummy.matrix)
 }
 function solid(x,z,w,d,h){solids.push([x-w/2,x+w/2,z-d/2,z+d/2,h])}
 function obj(parent,geo,m,x,y,z){
  const v=new T.Mesh(geo,m);v.position.set(x,y,z);parent.add(v);return v
 }
 function texture(w,h,paint){
  const el=document.createElement('canvas');el.width=w;el.height=h
  paint(el.getContext('2d'),w,h)
  const tx=save(new T.CanvasTexture(el));tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=2
  return tx
 }
 function print(g,tx,x,y,z,w,h,alpha=false){
  const mat=save(new T.MeshBasicMaterial({map:tx,side:T.DoubleSide,transparent:alpha,depthWrite:!alpha}))
  return obj(g,save(new T.PlaneGeometry(w,h)),mat,x,y,z)
 }
 const grad=(c,h,colors)=>{const g=c.createLinearGradient(0,0,0,h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
 const bg=texture(8,256,(c,w,h)=>{
  c.fillStyle=grad(c,h,pick([tea?'#8ebdc3':barge?'#719ec2':'#dfaba4','#f5f3df','#a3c1bd'],['#745585','#ffc6a2','#ac7379'],['#16193e','#3a4977','#131d37']))
  c.fillRect(0,0,w,h)
 })
 scene.background=bg;scene.fog=null
 const light=new T.DirectionalLight(pick(0xfff0d2,0xffbf83,0xb3ccff),pick(1.86,1.42,.77))
 light.position.set(-24,51,25);light.castShadow=true
 light.shadow.mapSize.set(1536,1536)
 Object.assign(light.shadow.camera,{left:-31,right:31,top:32,bottom:-30,near:1,far:124})
 light.shadow.bias=-.00022;light.shadow.normalBias=.038;shadow.push(light)
 const fill=new T.DirectionalLight(pick(0xfff6c7,0xffca96,0xb59af1),pick(1.16,.93,.63));fill.position.set(9,22,-28)
 home.add(light,fill,new T.HemisphereLight(pick(0xfffefa,0xffdece,0xbcc9fc),0xffc9ac,pick(1.48,1.32,.95)))
 function glow(x,y,z,power,r=18){
  const lamp=new T.PointLight(0xffaa49,power*pick(.42,.7,1),r,1.7)
  lamp.position.set(x,y,z);home.add(lamp)
 }
 const haze=texture(96,96,(c,w,h)=>{
  const g=c.createRadialGradient(48,48,0,48,48,48)
  g.addColorStop(0,'#ffffff');g.addColorStop(.43,'#ffffff73');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 const shine=save(new T.SpriteMaterial({map:haze,color:0xffb456,transparent:true,opacity:night?.52:.34,depthWrite:false,blending:T.AdditiveBlending}))
 function halo(g,x,y,z,r){
  const o=new T.Sprite(shine);o.position.set(x,y,z);o.scale.setScalar(r);g.add(o)
 }
 const shadeGeo=save(new T.PlaneGeometry(1,1)),shadeMat=save(new T.MeshBasicMaterial({map:haze,color:0x461e19,opacity:.48,transparent:true,depthWrite:false}))
 function shade(x,y,z,w,d){put(shadeGeo,'#ffffff',x,y,z,w,d,1,-pi/2,0,0,shadeMat)}
 function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 const S=[-1,1]
 const motion=(fn)=>updates.push(fn)
 let ritualGroup,action,clock=0,worldTime=0,last=null,progress=0,stopped=false
 let done=0,active=false,announceFor=0
 let openPaper=1,bloomAge=100
 const canopies=[]
 const patterns=[['朱砂',red],['碧水','#169c8a'],['金桂','#e89226'],['木槿','#c14785']]
 const message=slotText()
 function slotText(){
  if(typeof document.querySelector!=='function')return
  const holder=document.querySelector('#studioRoom')
  if(!holder)return
  const text=document.createElement('div');text.className='jnToast'
  text.setAttribute('role','status');text.hidden=true;holder.append(text)
  return text
 }
 function tell(text,duration=3.1){
  if(!message)return
  message.textContent=text;message.hidden=false;announceFor=duration
 }
 const start=()=>{
  active=true;progress=0
 }
 const icon=[
  'M3 9h13v1a6.5 6.5 0 0 1-13 0Zm13 1h1a3 3 0 0 0 0-6h-1M2 20h17M7 5V3m4 2V2',
  'M3 14h18l-4 5H7Zm8-2V3l7 8ZM2 22q4-2 7 0t7 0t6 0',
  'M2 11q1-8 10-8t10 8q-3.3-2-6.67 0q-3.3-2-6.66 0Q5 9 2 11ZM12 2v17a2.5 2.5 0 0 0 5 0'
 ][kind]
 const slot=typeof document.querySelector==='function'&&document.querySelector('#studioRoom')
 const ui=slot?document.createElement('button'):null
 function label(text){
  if(!ui||ui.title===text)return
  ui.title=text;ui.setAttribute('aria-label',text)
  ui.lastChild.textContent=text
  ui.classList.toggle('isBreathing',active)
 }
 function ritual(){
  if(stopped||!action)return
  return action()
 }
 function hit(ray){return !!(ritualGroup&&ray?.intersectObject(ritualGroup,true).length)}
 if(ui){
  ui.className='jnAction';ui.type='button';ui.dataset.style=['tea','barge','silk'][kind]
  ui.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icon+'"/></svg><span aria-live="polite"></span>'
  ui.addEventListener('click',ritual);slot.append(ui)
 }


 // Paint the distant sky once for each visit. The tabletop window uses a small
 // cutout. At eye level the nearest three planes are replaced by solid scenery.
 function paint(c,w,h){
  const random=rng(27840+kind),one=a=>a[Math.floor(a.length*random())]
  const sky=pick(tea?['#388ead','#8bd7dc','#ffe4ad']:barge?['#2c5791','#699dbc','#ffe59f']:['#a671b4','#f4b6ba','#fff1c7'],
   ['#573c84','#ff867b','#ffe196'],['#080f3c','#32428d','#de80ae'])
  const sun=pick('#fffed1','#fff5ad','#fff3b0')
  const x0=w*(tea?.58:barge?.5:.405),y0=h*(barge?.275:.294),r=h*(barge?.16:.113)
  const horizon=h*.625
  const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
  const disk=(color,x,y,r)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  const stroke=(color,size,points)=>{
   c.strokeStyle=color;c.lineWidth=size;c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.stroke()
  }
  const halo=(x,y,r,color,k)=>{
   c.globalAlpha=k
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,color);g.addColorStop(1,color+'00');rect(g,x-r,y-r,2*r,2*r);c.globalAlpha=1
  }
  rect(grad(c,horizon,sky),0,0,w,h)
  halo(x0,y0,r*2.6,sun,.58)
  for(let i=0;i<(night?850:220);i++){
   const x=w*random(),y=random()*.53*h,l=.8+random()**3*5
   c.globalAlpha=.27+random()*.55
   rect('#fffde6',x-l,y-l*.13,2*l,l*.26);rect('#fffde6',x-l*.13,y-l,l*.26,2*l)
  }
  c.globalAlpha=1
  disk(sun,x0,y0,r)
  if(barge){
   for(let i=0;i<26;i++){
    c.globalAlpha=random()*.14
    const a=random()*tau,k=.87*random()*r
    disk('#e69779',x0+k*Math.cos(a),y0+k*Math.sin(a),r*(.017+random()*.08))
   }
  }
  c.globalAlpha=.54;c.lineWidth=h*.002;c.strokeStyle=sun
  for(const d of [1.14,1.18,1.6]){
   c.beginPath();c.arc(x0,y0,r*d,-1.95,.84);c.stroke()
  }
  for(let i=0;i<26;i++){
   const x=w*random(),y=(.13+random()*.36)*h,wide=40+random()*320
   for(let j=0;j<5;j++)halo(x+(random()-.5)*wide,y+(random()-.5)*8,56,sun,.033)
   c.globalAlpha=.2;rect(sun,x-wide*.5,y,wide,1.1+random()*2.5)
  }
  const mist=pick('#f5efd3','#ffd491','#9fbbe9')
  const ridge=pick(tea?['#81bec3','#62a4af','#357e88','#1c5663']:barge?['#779bb3','#467697','#335979','#152f55']:['#c88ea7','#955a8e','#654978','#3b3066'],
   ['#c9788e','#985d86','#764879','#412e63'],['#5b5394','#3e427e','#232f63','#121939'])
  for(let i=0;i<4;i++){
   const phase=random()*15
   const heights=[]
   for(let x=0;x<=w+3;x+=3){
    const f=x/w,variation=.42+.23*Math.cos(f*23+phase)+.165*Math.sin(f*53-phase)+.05*Math.cos(f*137)+.018*Math.cos(f*256)
    const v=1-Math.exp(-Math.abs(f-.5)*8)
    heights.push([x,horizon-h*(.022+(3-i)*.047+.25*variation*(.16+v))+random()*3])
   }
   c.fillStyle=ridge[i];c.globalAlpha=1;c.beginPath();c.moveTo(0,horizon)
   for(const p of heights)c.lineTo(...p)
   c.lineTo(w,horizon);c.closePath();c.fill()
   for(const [x,y] of heights){
    if(random()<.3){
     const t=random()**2*14+2
     c.beginPath();c.moveTo(x-t*.25,y+4);c.lineTo(x,y-t);c.lineTo(x+t*.25,y+4);c.fill()
    }
   }
   const wash=c.createLinearGradient(0,horizon-h*.15,0,horizon)
   wash.addColorStop(0,mist+'00');wash.addColorStop(1,mist+'94')
   rect(wash,0,horizon-h*.15,w,h*.15)
  }
  function tower(x,y,k){
   c.save();c.translate(x,y);c.scale(k,k)
   for(let j=0;j<5;j++){
    const u=74-j*7,v=-j*30
    rect(ridge[3],-u*.56,v-31,u*1.12,34)
    for(let n=-2;n<=2;n++)rect(sun,n*u*.18-2,v-20,4,11)
    c.fillStyle=ridge[3];c.beginPath();c.moveTo(-u,v-39)
    c.bezierCurveTo(-u*.9,v-30,-u*.42,v-37,0,v-52)
    c.bezierCurveTo(u*.42,v-37,u*.9,v-30,u,v-39)
    c.lineTo(u-12,v-25);c.lineTo(-u+12,v-25);c.fill()
   }
   rect(ridge[3],-2,-198,4,40);disk(sun,0,-194,3)
   c.beginPath();c.moveTo(-42,0);c.lineTo(42,0);c.lineTo(115,44);c.lineTo(-104,44);c.closePath()
   c.fillStyle=ridge[3];c.fill()
   c.restore()
  }
  tower(w*(tea?.367:.655),h*.573,tea?1.23:.9)
  tower(w*(barge?.299:.769),h*.581,.64)
  c.globalAlpha=.67
  for(let i=0;i<8;i++){
   const x=x0-h*.08-i*23,y=y0+h*.144-33*Math.sin(i*.48),r=6+random()*6
   stroke(ridge[3],2.6,[[x-r,y-2],[x-r*.45,y-4],[x,y],[x+r*.44,y-r*.5],[x+r,y-r*.32]])
  }
  c.globalAlpha=1
  rect(grad(c,h,pick(['#579399','#9ee1cd','#259fa9','#19486b'],['#f3b197','#ffb179','#7b547b','#56315b'],['#202865','#da9bae','#242763','#12153d'])),0,horizon,w,h-horizon)
  for(let i=0;i<1800;i++){
   const x=random()*w,y=horizon+(h-horizon)*random()
   c.globalAlpha=random()*.5
   rect(one([sun,sky[1],ridge[2]]),x,y,random()*51+2,random()*2+1)
  }
  for(let i=0;i<98;i++){
   const n=random(),x=x0+(random()-.5)*r*(.31+n),y=horizon+h*n*.366
   c.globalAlpha=random()*.63+.2
   rect(sun,x-17,y,random()*73,1+random()*4)
  }
  c.globalAlpha=1
 }
 const landscape=texture(1872,1040,paint)
 print(mini,landscape,0,10.55,-14.64,34.5,20.36)
 // A collectible-size local view through the glass. The same changing light
 // carries through to the three-dimensional horizon in first person.
 function blossom(x,y,z,s,c=pink){
  for(let i=0;i<5;i++){
   const a=i*tau/5
   put(gem,c,x+.38*s*Math.sin(a),y+.38*s*Math.cos(a),z,.29*s,.32*s,.25*s)
  }
  ball(honey,x,y,z+.21*s,.19*s)
 }
 function tree(x,y,z,k,sign,flower=true){
  const random=rng(Math.ceil(3418*k)),old=material
  const g=fixed(parent,x,y,z)
  g.scale.setScalar(k)
  inGroup(g,()=>{
   for(const [x,y,X,Y,r] of [[0,0,.12,3,.42],[.12,3,-.45,5,.36],[-.45,5,.45,6.3,.28],[.45,6.3,2,8,.22],[2,8,4.2,8.6,.15],
    [-.45,5,-1.8,7,.22],[-1.8,7,-1.85,8.6,.12],[-1.8,7,-3.2,7.22,.11],[0,3,1.36,4.4,.25],[1.36,4.4,3.3,5,.15]]){
    line(dark,sign*x,y,0,sign*X,Y,0,r)
   }
   for(const [a,b,s] of [[-2,8,1.02],[1.75,8.5,1.34],[3.65,8.7,.76],[3,5,.93],[-2.96,7,.81],[.1,6.5,.75]]){
    const c=flower?[rose,pink,'#ffb4ac','#ffdbbd']:[pine,jade,'#74a243','#b8cc72']
    for(let i=0;i<4;i++){
     const w=(2.66-i*.41)*s
     const x=(a*(1-i*.015)+random()*.37)*sign
     box(c[i],x,b+i*.37*s,0,w,.45*s,(2.44-i*.35)*s,0,material)
     if(i===3)studs(c[i],x,b+1.54*s,0,1,1)
    }
    if(flower)blossom(a*sign,b+s*.34,s*1.07,s*.66,random()>.45?'#ffebe0':pink)
   }
  })
  material=old
 }
 function pagoda(x,y,z,k,floors=3){
  const g=fixed(parent,x,y,z)
  g.scale.setScalar(k)
  inGroup(g,()=>{
   for(let i=0;i<floors;i++){
    const w=10-1.2*i,u=i*5
    box(pick('#eacfb5','#ffb674','#9f5142'),0,u,0,w,4,w*.78)
    for(let j=-2;j<=2;j++){
     box(lacquer,j*w*.237,u,w*.4,.3,4,.41)
     if(j<2)box('#fff7b4',(j+.5)*w*.237,u+1,w*.403,w*.176,2.2,.25,0,flat)
    }
    for(const s of S){
     box(dark,0,u+3.81,s*w*.37,w+3,1,2.33)
     for(const a of S)box(dark,a*(w*.5+1),u+4.68,s*w*.37,1.4,.88,2.4)
    }
    box(pine,0,u+4.2,0,w+1,1,w*.81)
    box(dark,0,u+5.18,0,w-.91,.6,w*.65)
   }
   cyl(gold,0,floors*5,0,.2,3.23);ball(honey,0,floors*5+3.5,0,.34,flat)
  })
 }
 function terrace(x,y,z,k){
  const rock=pick(['#244969','#528887','#416f82'],['#61345f','#925063','#aa655e'],['#232958','#53548f','#324373'])
  for(let n=0;n<11;n++){
   const a=tau*n/11,r=k*(.31+.18*Math.cos(n*2.4)),h=k*(.52+.5*Math.sin(n*1.38)**2)
   put(bud,rock[n%3],x+k*.62*Math.cos(a),y-h*.5,z+k*.54*Math.sin(a),r,h,r*.83)
  }
  put(bud,rock[0],x,y-k*.61,z,k*.62,k*1.21,k*.59)
  put(bud,rock[2],x+.12*k,y-k*1.29,z,k*.28,k*.29,k*.28)
  cyl(jade,x,y-.39,z,k,.44)
  cyl('#9bc156',x,y,z,.98*k,.28)
  for(let n=0;n<6;n++){
   const r=k*(.17+.21*Math.sin(n*.66)**2)
   put(globe,night?'#958bb4':'#fff6d6',x-(n-2)*k*.17,y-k*(1.08+n%2*.04),z+.58*k,r*1.25,r*.58,r*.61,0,0,0,satin)
  }
 }
 function skiff(x,y,z,k){
  const g=fixed(parent,x,y,z)
  g.scale.setScalar(k)
  inGroup(g,()=>{
   for(let j=0;j<3;j++)box([dark,elm,walnut][j],0,j*.42,0,9+j*1.45,.43,2.68+j*.3)
   for(const s of S){
    box(lacquer,s*5,1.23,0,2,.45,3.4)
    box(gold,s*5.68,1.61,0,1,.35,3.4)
    box(elm,s*2.5,1.2,0,.28,3,3)
   }
   box(honey,0,1.28,0,5.1,2.66,2.91,0,flat)
   for(let i=-2;i<=2;i++)box(walnut,i,1.2,1.51,.12,2.6,.13)
   box(dark,0,3.66,0,7,.64,4);box(ink,0,4.27,0,6,.56,3)
   box(pine,0,4.79,0,5,.26,2)
   line(walnut,4,1.2,0,4,5.5,0,.09)
   ball('#ff8133',4,4.62,0,.57,flat)
  })
  return g
 }
 function river(){
  // Curve the skyline around the window so looking sideways reveals more
  // hills, including in portrait mode. Keep the painted moon circular.
  const arc=4.6,rad=126,skyH=153
  const sky=save(new T.CylinderGeometry(rad,rad,skyH,128,1,true,pi-arc/2,arc))
  const p=sky.attributes.uv
  for(let i=0;i<p.count;i++)p.setX(i,.5+(.5-p.getX(i))*arc*rad/(1.8*skyH))
  landscape.wrapS=T.MirroredRepeatWrapping;landscape.needsUpdate=true
  obj(full,sky,save(new T.MeshBasicMaterial({side:T.DoubleSide,map:landscape})),0,skyH*.125,0)
  const sunCol=pick('#ffe8a1','#ffd372','#ffe1af')
  const uniforms={
   uTime:{value:0},uFlow:{value:0},
   deep:{value:new T.Color(pick('#196b83','#763f74','#151b55'))},
   bright:{value:new T.Color(pick('#68cebb','#ee997d','#5865a7'))},
   shine:{value:new T.Color(sunCol)},sun:{value:tea?26.8:barge?0:-31.8}
  }
  const m=save(new T.ShaderMaterial({uniforms,side:T.DoubleSide,
   vertexShader:'varying vec3 v;void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
   fragmentShader:[
    'varying vec3 v;uniform float uTime,uFlow,sun;uniform vec3 deep,bright,shine;',
    'void main(){vec2 p=v.xz;p.x+=.5*uFlow;float t=uTime*.77;',
    'float a=sin(p.y*1.6-t+p.x*.29)+sin(p.x*.56+p.y*4.63+t*.8)+sin(p.x*.12+cos(p.y*2.6+t)*.61+1.1*t);',
    'float b=sin(p.y*8.+p.x*.49-t+1.1*cos(p.y*2.8+p.x*.52+t));',
    'float f=clamp((-p.y-20.)/110.,0.,1.);vec3 s=mix(deep,bright,.42+a*.065+f*.32);',
    'float dx=abs((v.x-sun*(-p.y-10.)/115.)*.117+a*.36);',
    'float r=(1.-smoothstep(.06,1.18,dx))*(.12+.79*smoothstep(.52,1.12,b+a*.14));',
    's=mix(s,shine,r);s=mix(s,shine,smoothstep(2.1,3.48,a+b*.93)*.62);',
    'gl_FragColor=vec4(s,1.);',
    '#include <colorspace_fragment>',
    '}'
   ].join('\n')
  }))
  obj(full,save(new T.PlaneGeometry(380,119)),m,0,0,-71.5).rotation.x=-pi/2
  const old=material;material=satin
  const journey=group(full)
  inGroup(journey,()=>{
   const offsets=barge?[-1,0,1]:[0]
   for(const offset of offsets){
    const X=offset*112
    if(tea){
     terrace(-18,10,-64,9.4);pagoda(-18,10.27,-65,.92,3)
     terrace(31,21,-87,7.8);tree(30,21.3,-86,1.41,1)
     const arch=save(new T.TorusGeometry(10,1.12,7,38,pi))
     put(arch,'#f3e4ca',12,-.4,-42,1,1,1.6)
     for(let i=0;i<=18;i++){
      const a=i*pi/18,u=12+10*Math.cos(a),v=10*Math.sin(a)
      box('#ead4b5',u,v,-42,1.88,1.11,5.1)
      if(i%2===1){
       box('#fff8dd',u,v+.65,-40,.72,2.36,.77)
       box(dark,u,v+3,-40,1.02,.53,1.03)
      }
     }
     for(const x of [-19,-17.8,-16.7]){
      box('#8fdada',x,0,-54,.71,10.3,.8,0,flat)
      put(globe,'#caf9ff',x,.29,-54,1.42,.81,.94,0,0,0,flat)
     }
     skiff(-7,.01,-40,.78)
    }else{
     for(let j=-2;j<=2;j++){
      const x=X+j*22.4-1
      if(!silk){
       box(dark,x,0,-86,22.39,3.12,10)
       for(let i=-2;i<=2;i++){
        box(trim,x+4.45*i,1.2,-80.99,.63,3.24,.94)
        box(honey,x+4.45*i,4.31,-80.99,.81,.41,1.17,0,flat)
       }
       box(elm,x,3.46,-80.99,22.38,.36,.39)
       pagoda(x,3,-85,1.06+(j%2)*.11,2+(j===0?0:Math.abs(j)%2))
       if(j%2)tree(x+7,3,-81,.87,1,false)
      }else{
       const y=[23,8,15.3,7.2,18.5][j+2],z=[-78,-60,-94,-70,-83][j+2]
       const k=[5.5,5.7,8.3,3.96,6.1][j+2]
       terrace(x,y,z,k);tree(x,y+.28,z,k*.157,j%2?1:-1,j%2===0)
       if(j===0)pagoda(x+3.7,y+.31,z-2.2,.64,2)
      }
     }
     if(!silk){
      const g=skiff(X+4,.08,-42,1.33);g.userData.still=false
      motion(t=>{g.position.y=.2+.18*Math.sin(t*.79);g.rotation.z=.031*Math.cos(t)})
      skiff(X-27,.1,-55,.79);skiff(X+44,.1,-28,.85)
     }
    }
   }
  })
  inGroup(full,()=>{
   if(tea){tree(-17,-1,-26,1.89,1);tree(24,-1,-30,1.76,-1,false)}
   const random=rng(2127)
   const layers=Array.from({length:4},(_,n)=>{
    const layer=group(full)
    motion((t,f)=>{
     layer.position.y=.96*Math.sin(t*(.24+n*.072)+n*1.51)
     layer.position.x=Math.cos(t*.17+n)*1.63+(barge?-3*Math.sin(f*.059):0)
    })
    return layer
   })
   for(let i=0;i<(barge?32:tea?15:10);i++){
    const positions=[[-12,-35,15],[-23,-58,29],[-8,-79,21],[5,-55,19],[19,-51,24],
     [23,-73,12],[33,-65,34],[-24,-33,25],[14,-29,12],[-32,-66,12]]
    const [x,z,y]=silk?positions[i]:[(random()-.5)*90,-25-random()*53,random()*38+4]
    const k=.34+random()*.61
    const g=fixed(layers[i%4],x,y,z)
    inGroup(g,()=>{
     if(silk){
      const a=umbrella(g,5.3*k,[red,pink,jade,'#f48539',plum][i%5],false)
      a.rotation.z=(random()-.5)*.76
      a.rotation.x=i%2?.73:-.48
      ball(sunCol,0,-2,0,.64,flat)
     }else{
      put(bud,i%2?'#ff9c3c':'#ffe189',0,0,0,1.2*k,2.8*k,1.2*k,0,0,0,flat)
      cyl(red,0,-1.42*k,0,.84*k,.27*k)
      halo(g,0,0,0,9*k)
     }
    })

   }
  })
  if(barge)motion((t,f)=>journey.position.x=-(f%112))
  motion((t,f)=>{uniforms.uTime.value=t;uniforms.uFlow.value=f})
  material=old;finish()
 }


 // Local objects are built from the same studs and softened rectangular
 // pieces as the street, with turned pottery and folding paper details.
 const lid=save(new T.SphereGeometry(1,22,9,0,tau,0,pi/2))
 const paper=save(new T.CylinderGeometry(.02,1,1,16,1,true))
 const spread=save(new T.CylinderGeometry(.02,1,1,12,1,true))
 const paperMat=save(new T.MeshPhongMaterial({shininess:12,side:T.DoubleSide,specular:0x2b130e,emissive:0x1c0e07}))
 function umbrella(g,r,c,fine=true){
  const item=fixed(g),top=fixed(item)
  item.userData.cap=top
  const height=r*.51,n=fine?16:12
  inGroup(top,()=>{
   put(fine?paper:spread,c,0,-height*.5,0,r,height,r,0,0,0,paperMat)
   ring(gold,0,-height,0,r)
   for(let i=0;i<n;i++){
    const a=tau*i/n,dx=Math.sin(a),dz=Math.cos(a)
    line(i%2?gold:cream,0,.02,0,dx*r,-height,dz*r,.011*r)
    if(fine){
     ball(cream,dx*r,-height,dz*r,r*.025)
     line(elm,0,-height*1.65,0,.69*dx*r,-height*.69,.69*dz*r,r*.017)
     if(i%2===0){
      const q=a+pi/n
      put(gem,white,r*.69*Math.sin(q),-.655*height,r*.69*Math.cos(q),r*.064,.035*r,r*.093,.49,q,0,china)
     }
    }
   }
   cyl(walnut,0,-height*1.76,0,.047*r,height*1.77)
   cyl(gold,0,-height*1.9,0,.082*r,height*.26)
  })
  inGroup(item,()=>{
   cyl(gold,0,0,0,r*.095,r*.061)
   cyl(walnut,0,r*.052,0,r*.044,r*.12)
   ball(honey,0,.183*r,0,.051*r)
  })
  return item
 }
 function lantern(x,y,z,k,c=red){
  const g=fixed(parent,x,y,z);g.scale.setScalar(k)
  inGroup(g,()=>{
   cyl(dark,0,1.42,0,.066,Math.max(.16,(19.5-y)/k-1.35))
   for(const s of S){
    cyl(gold,0,1.57*s-.1,0,.76,.2)
    cyl(dark,0,1.73*s-.1,0,.69,.2)
   }
   put(globe,c,0,0,0,1.23,1.83,1.23,0,0,0,flat)
   for(let i=-2;i<=2;i++)ring(i===2||i===-2?gold:c,0,i*.51,0,1.235*Math.sqrt(1-((i*.51)/1.83)**2))
   cyl(gold,0,-2.42,0,.071,.72)
   cyl(c,0,-3.26,0,.14,.89);ball(honey,0,-2.39,0,.22)
  })
  halo(parent,x,y,z+.42,6*k)
 }
 function bowl(x,y,z,k,c=white,fill=true){
  cyl(c,x,y,z,.75*k,.11*k,china)
  put(bud,c,x,y+.46*k,z,.61*k,.66*k,.61*k,0,0,0,china)
  ring(gold,x,y+.8*k,z,.59*k)
  ring(jade,x,y+.25*k,z,.49*k)
  if(fill)cyl('#be6b1b',x,y+.8*k,z,.545*k,.03*k)
 }
 function benchPot(x,y,z,k,c){
  const h=fixed(parent,x,y,z)
  h.scale.setScalar(k)
  inGroup(h,()=>{
   cyl(c,0,0,0,.76,.28,china)
   put(globe,c,0,.84,0,1.16,.83,1.16,0,0,0,china)
   cyl(gold,0,1.96,0,.22,.15)
   ball(c,0,2.17,0,.26,china)
   cyl(gold,0,1.47,0,.84,.115)
   put(lid,c,0,1.56,0,.83,.52,.83,0,0,0,china)
   ring(c,-1.04,1.16,0,.66,true,true,china)
   line(c,.7,.64,0,1.45,1.17,0,.32,china)
   line(c,1.43,1.11,0,1.76,1.83,0,.224,china)
   cyl(gold,1.76,1.79,0,.25,.098)
   ball(honey,0,.77,1.16,.157)
  })
  return h
 }
 function pavilion(){
  // Foundation and the accessible route through the room. All walkable
  // surfaces share the floor plane used for keyboard and tap navigation.
  box(dark,0,-1.66,0,barge?40:44,.89,barge?26:28)
  box(gold,0,-1.05,0,barge?42.4:44,.21,barge?27:28)
  box(trim,0,-.86,0,44,.67,28)
  for(let i=0;i<14;i++){
   let x=-22
   for(let j=0;x<22;j++){
    const w=Math.min(22-x,j===0?[4,8,6][i%3]:8)
    const c=(tea?['#dcac71','#e2ba82','#efbf8a','#d69e63']:barge?['#ba6335','#c47948','#b96339','#ae5333']:['#d98352','#d49358','#e5a169','#e6ac79'])[(3*i+j)%4]
    box(c,x+w/2,-.21,-13+2*i,w-.025,.21,1.97);x+=w
   }
  }
  for(const s of S){
   brickEdge(s)
   if(barge){
    for(let i=0;i<3;i++)box(i===1?gold:main,13*s,-1.55+.38*i,13.97,18,.38,.32)
   }else box(main,13*s,-1.33,13.98,18,.81,.38)
   studs(trim,13*s,.01,13.53,17,1)
  }
  // Central inlaid carpet points back to the door. Keep all five landing
  // positions and the path to the star unobstructed.
  box(dark,0,.001,1.86,7.42,.026,23.98)
  box(gold,0,.029,1.86,7.06,.02,23.98)
  box(tea?pine:barge?deep:rose,0,.05,1.86,6.84,.02,23.98)
  for(const s of S){
   for(let i=0;i<11;i++){
    const z=-8+2*i
    box(cream,s*3.04,.076,z,.32,.026,.32,pi/4)
    box(fabric,s*3.04,.076,z+1,.17,.026,.9)
   }
   box(honey,s*.67,.077,12.11,.37,.038,1.97,-s*pi/4)
  }
  for(let j=0;j<2;j++){
   const z=-3.5+9*j
   ring(gold,0,.079,z,2.23)
   ring(fabric,0,.08,z,1.83)
   for(let i=0;i<(barge?8:6);i++){
    const a=i*tau/(barge?8:6),x=Math.sin(a),y=Math.cos(a)
    if(barge)box(i%2?honey:fabric,.88*x,.08,z+.88*y,.28,.045,i%2?1.38:1.94,a)
    else put(globe,i%2?honey:fabric,.84*x,.113,z+.84*y,.31,.039,.64,0,a)
   }
   cyl(gold,0,.08,z,.32,.068)
  }
  counter()
  entrance()
 }
 function brickEdge(s){
  solid(s*21.5,0,1,28,19)
  for(let n=0;n<7;n++){
   const z=-12+4*n,h=n===0?19.51:n===1?12.68:n===2?6.52:barge?1.24:1.65
   box(n<2?wall:main,21.5*s,0,z,1,h,4)
   block(trim,21.5*s,h,z,1,.45,4)
   if(n>1)box(gold,21.5*s,h-.28,z,1.08,.145,4)
   if(n>1&&n<6){
    const y=n===2?7:barge?3.27:3.68
    box(trim,21.42*s,1.58,z+2,.74,y-1.58,.74)
    box(gold,21.42*s,y,z+2,.88,.18,.88)
    if(n>2)box(trim,21.41*s,y-.38,z,.48,.38,4)
   }
  }
 }
 function counter(){
  solid(0,-11.4,41.6,4.8,3.8)
  box(dark,0,0,-11.37,41,.5,4.02)
  box(main,0,.48,-11.37,40.89,2.57,4)
  for(let i=-5;i<=5;i++){
   const x=i*3.66
   box(trim,x,.7,-9.31,3.58,2.1,.24)
   box(gold,x,.89,-9.14,3.15,1.7,.12)
   box(main,x,1,-9.05,2.94,1.5,.17)
   if(barge){
    for(let j=-1;j<2;j++)box(fabric,x+j*.76,1.32,-8.94,.54,.8,.06,pi/4)
   }else{
    box(bright,x,1.75,-8.91,1,.095,.17)
    put(round,gold,x,1.75,-8.86,.21,.16,.21,pi/2)
   }
  }
  box(honey,0,2.95,-11.35,41,.16,4.43)
  box(trim,0,3.10,-11.35,41.3,.53,4.65)
  box(cream,0,3.62,-11.35,41.37,.18,4.69)
  for(const x of [-14,0,14])shade(x,.024,-9.2,17,4.65)
  // The notebook, lamp, daily star and the third replica are added by
  // their owners. No wall decoration extends into their picking volumes.
  for(const s of S){
   const x=s*20.84
   block(dark,x,0,-12.86,1.53,20,1.6)
   for(const y of [3.8,14.9,17.8]){
    box(gold,x,y,-12.86,1.66,.22,1.7)
    box(trim,x,y+.2,-12.86,1.77,.57,1.74)
   }
   box(dark,s*16.38,0,-13.54,10.99,19.92,1.02)
   // Side lattice and illuminated paper rectangles.
   box(wall,s*16.21,3.9,-12.91,9.76,15.4,.26)
   for(let j=-1;j<=1;j++){
    const tx=s*16.21+2.85*j
    box(trim,tx,4.01,-12.63,2.78,14.93,.25)
    box(tea?'#ffebbc':barge?'#ffd16e':'#ffd1b5',tx,4.39,-12.46,2.52,14.17,.24,0,night?flat:matte)
    for(let n=0;n<8;n++)box(trim,tx,5.05+n*1.77,-12.29,2.61,.137,.13)
    if(silk||barge)for(const side of S)box(trim,tx+side*.76,4.06,-12.28,.11,14.88,.14)
   }
  }
 }
 function entrance(){
  // This enclosure is only visible in first person. The entire front of
  // the cutaway stays open for arranging and photographing the room.
  inGroup(shell,()=>{
   for(const s of S){
    box(wall,s*21.6,0,0,1,20.3,28)
    for(let i=0;i<4;i++){
     const z=-9+i*6.37
     box(trim,s*20.9,0,z,.73,20,.84)
     box(main,s*20.74,4.7,z+3.1,.27,9.4,5.12)
     box(gold,s*20.58,4.9,z+3.1,.16,9,4.72)
     box(tea?white:barge?deep:cream,s*20.47,5.05,z+3.1,.17,8.7,4.45)
     if(silk){
      for(let k=0;k<2;k++)put(round,k?jade:red,s*20.3,7+4*k,z+3.1,.06,2.1,2.1,0,0,pi/2)
     }else{
      for(let j=0;j<6;j++){
       const u=.25+Math.sin(i*27+j)*.94
       box(j%2?jade:main,s*20.33,6.16+j*.83,z+3.1+u,.15,.84,.68)
      }
      ball(bright,20.3*s,12.1,z+3.5,.57)
     }
    }
    box(main,s*12.84,0,13.98,17.58,20.6,.99)
    for(let i=0;i<4;i++){
     const x=s*(6.4+4.04*i)
     box(trim,x,3.83,13.51,3.89,10.78,.21)
     box(cream,x,4.15,13.32,3.41,10.07,.24,0,flat)
     box(trim,x,4.06,13.16,.19,10.3,.16)
     for(let j=0;j<7;j++)box(trim,x,5.02+j*1.29,13.18,3.56,.17,.16)
    }
    box(trim,s*4.3,0,13.46,.98,12.51,1.01)
    for(let j=0;j<4;j++)box(j%2?walnut:trim,s*(.48+.96*j),0,13.52,.933,10.71,.54)
    ring(gold,s*.86,4.61,13.14,.41,true,true)
    box(honey,s*.79,6.65,13.19,2.41,.32,.3)
    lampAtDoor(s)
   }
   box(dark,0,10.7,13.59,9.05,10,.92)
   box(trim,0,10.62,13.07,9.38,.74,.78)
   box(gold,0,11.29,13.07,9.65,.15,.87)
   for(const s of S)put(unit,cream,s*.68,7.9,13.08,2.28,.36,.23,0,0,-s*.63)
   for(let j=-5;j<=5;j++)box(j%2?trim:walnut,j*4,20.47,.2,3.99,.61,28)
   for(let j=-2;j<=2;j++){
    box(dark,0,19.76,j*5.88,44,.81,.91)
    box(gold,0,19.51,j*5.88,44,.23,.98)
   }
  })
 }
 function lampAtDoor(s){lantern(s*5.9,12.2,11.63,.87,barge?gold:red)}


 function scroll(text,x,y,z,w,h){
  const tx=texture(224,640,(c,W,H)=>{
   c.fillStyle='#ffefc9';c.fillRect(0,0,W,H)
   c.strokeStyle='#ba8543';c.lineWidth=4;c.strokeRect(15,15,W-30,H-30)
   c.fillStyle=dark;c.textAlign='center';c.textBaseline='middle'
   c.font='bold 142px "STKaiti","Kaiti SC","Songti SC",serif'
   ;[...text].forEach((s,i)=>c.fillText(s,W*.5,47+(i+.5)*476/text.length,165))
   c.fillStyle='#b03224';c.fillRect(133,534,56,61);c.lineWidth=3;c.strokeStyle='#fff4d7';c.strokeRect(139,540,44,49)
   c.fillStyle='#fff4d7';c.font='bold 29px "Songti SC",serif';c.fillText('雨',161,565)
  })
  box(dark,x,y-h*.5-.33,z-.19,w+.65,h+.66,.22)
  print(home,tx,x,y,z,w,h)
  for(const s of S){
   box(trim,x,y+s*h*.5-.16,z,w+1.24,.34,.47)
   for(const a of S)box(gold,x+a*(w*.5+.65),y+s*h*.5-.16,z,.24,.43,.49)
  }
 }
 function beam(s,x,y,z){
  block(dark,s*x,0,z,1.05,y,1.16)
  for(let n=0;n<3;n++){
   const w=1.17+n*1.49
   box(n===1?gold:trim,x*s,y-2.83+n*.79,z,w,.46,1.57)
   if(n<2)for(const a of S)box(main,s*x+a*w*.36,y-2.37+n*.79,z,.42,.33,1.44)
  }
  box(gold,s*x,4.21,z,1.25,.29,1.31)
 }
 function archWall(){
  if(tea){
   // A circular opening through the plaster rather than an opaque print.
   const center=10.47,r=9.33
   for(let i=0;i<84;i++){
    const x=i*.26-10.79,h=Math.sqrt(Math.max(0,r*r-x*x))
    box(wall,x,0,-13.55,.263,center-h,.97)
    box(wall,x,center+h,-13.55,.263,20.62-center-h,.97)
   }
   for(const [rad,c,z,t] of [[9.34,walnut,-12.88,.59],[8.82,gold,-12.57,.14],[9.96,trim,-12.64,.21]]){
    put(save(new T.TorusGeometry(rad,t,8,88)),c,0,center,z)
   }
   for(const s of S){
    beam(s,10.7,20.25,-12.28)
    for(let j=0;j<3;j++){
     const x=s*(8.17-j*.59),half=Math.sqrt(r*r-x*x)
     box(trim,x,center-half,-12.66,.17,half*2,.21)
    }
    lantern(s*10.86,13.66,-8.58,1.03)
    box(walnut,s*10.86,19.18,-10.86,.48,.54,5.17)
   }
   for(const y of [6.64,7.31,14.27,14.91])for(const s of S)box(trim,8.44*s,y,-12.56,2.95,.14,.23)
   scroll('雨过新茶',-16.21,12.15,-12.01,3.13,7.97)
   inGroup(mini,()=>{
    const old=material;material=satin
    tree(-7,4.16,-14,.89,1);tree(8.2,3.36,-14.05,.67,-1,false)
    skiff(2.8,5.06,-14.22,.24)
    material=old
   })
  }else if(barge){
   for(const s of S){
    beam(s,11.21,19.82,-12.32)
    box(trim,s*9.95,3.62,-13,.31,13.48,.6)
    box(gold,s*9.69,3.62,-13,.12,13.48,.58)
    // Carved knees on the mast and visible lantern rig.
    for(let j=0;j<5;j++){
     box(j===0?gold:walnut,s*(10.11-j*.74),13.48+j*.81,-12.77,1.79,.87,1.21)
    }
    for(let j=0;j<3;j++){
     const x=s*(8.53-j*2.5),y=14.55+2.43*Math.sin(j*.93)
     lantern(x,y,-11.9,j===0?.81:.65,j===1?'#ffa841':red)
    }
   }
   scroll('听潮',-16.91,13.81,-12.04,2.77,4.46)
   box(trim,0,18.05,-13.32,24,2.47,1.31)
   box(gold,0,17.67,-13,19.41,.39,1.04)
   box(main,0,18.31,-12.39,17.33,1.61,.59)
   for(let i=-5;i<=5;i++)box(honey,1.53*i,18.49,-11.93,.83,.89,.21,pi/4)
   bargeHull()
   inGroup(mini,()=>{
    const old=material;material=satin
    const g=skiff(1,5.17,-13.97,.48);g.userData.still=false
    motion((t,f)=>{g.position.x=1+Math.sin(f*.093)*5.65;g.position.y=5.17+.13*Math.sin(t)})
    material=old
   })
  }else{
   box(plum,0,18.72,-13.31,24,1.76,1.38)
   for(const s of S){
    beam(s,11,19.83,-12.33)
    for(let j=0;j<4;j++){
     const x=s*(8.13+j*.69),y=4+j*2.25
     box(trim,x,y,-12.89,.31,18.75-y,.37)
     box(gold,x,y+.52,-12.63,.105,18.36-y,.17)
    }
    for(let j=0;j<4;j++){
     const x=s*(7.88-j*.45),y=15.57+j*.94
     box(trim,x,y,-12.79,3.84+j*.85,.22,.38)
     box(trim,s*(8.75-j*1.33),17.01,-12.75,.18,2,.35)
    }
   }
   for(let k=-3;k<=3;k++){
    const x=2.48*k,y=15+Math.cos(k*.94)*2.3
    cyl(gold,x,y,-12.34,.035,19.3-y)
    ball(gold,x,y-.12,-12.34,.15)
    put(unit,k%2?red:honey,x,y-.66,-12.33,.64,.64,.18,0,0,.785)
    cyl(rose,x,y-1.69,-12.36,.067,.79)
   }
   inGroup(mini,()=>{
    for(const [x,y,r,c] of [[-4.74,10.68,1.61,red],[4.64,12.33,1.68,jade],[1.14,8.93,.95,gold]]){
     const a=umbrella(mini,r,c,false);a.userData.still=false;a.position.set(x,y,-14.02);a.rotation.z=x*.069
     canopies.push(a)
     motion(t=>{a.position.y=y+.32*Math.sin(t*.69+x)})
    }
   })
   scroll('晴雨',-17.69,14.34,-12.01,2.51,4.03)
  }
  block(dark,0,19.92,-13.16,44,.86,2)
  box(gold,0,20.62,-13.16,44,.23,2.31)
  box(main,0,20.85,-13.16,44.52,.51,2.66)
  for(let i=-10;i<=10;i++){
   box(ink,2.08*i,21.32,-13.17,2.03,.43,2.74)
   box(main,2.08*i,21.73,-13.17,.94,.32,2.84)
   studs(main,2.08*i,22.03,-13.17,1,2)
  }
  for(const s of S){
   box(trim,15.63*s,19.51,-8.91,1.12,.83,8.3)
   box(gold,15.63*s,19.24,-8.91,1.24,.27,8.13)
   box(dark,15.61*s,19.4,-5.18,9.67,.76,.72)
   for(const a of S)box(gold,15.61*s+a*4.45,19.29,-5.18,.26,.96,.87)
   if(silk){
    const u=umbrella(home,s<0?2.57:3.58,s>0?red:jade)
    u.position.set((s<0?11.16:15.66)*s,17.71,-5.11);u.rotation.z=s*.22
    cyl(walnut,(s<0?11.16:15.66)*s,17.66,-5.11,.089,1.83)
    ball(honey,(s<0?11.16:15.66)*s,14.73,-5.11,.53,flat);halo(home,(s<0?11.16:15.66)*s,14.75,-5.11,5.1)
    lantern((s<0?19.14:11.94)*s,15.04,-5.14,.74,'#fa7340')
   }else{
    lantern(18.71*s,15.34,-5.18,.91,tea?'#fa6939':'#ffa22f')
    if(barge)lantern(12.7*s,14.06,-5.18,.96,red)
   }
   glow(13.21*s,10.21,-7.52,57)
   glow(11.83*s,5.21,4.43,24,14)
  }
 }
 function bargeHull(){
  // A cutaway boat with a low deck, moving blades and visible gunwales.
  for(const s of S){
   for(let j=0;j<3;j++){
    const z=9.14+j*1.76
    box(j===2?main:trim,21*s,.64*j,z,2.51,.91,3.55)
    box(gold,21*s,.64*j+.84,z,2.67,.14,3.62)
   }
   for(let j=0;j<2;j++){
    const pivot=group(home,21.46*s,3.32,6.61*j-3)
    inGroup(pivot,()=>{
     line(walnut,-1.02*s,1.04,-.73,4.12*s,-4.36,4,.22)
     line(honey,1.28*s,-1.37,1.33,1.8*s,-1.94,1.8,.29)
     line(main,3.68*s,-3.88,3.66,5.71*s,-5.91,5.31,.86,matte,unit)
     line(gold,4.03*s,-4.21,3.92,4.31*s,-4.52,4.16,.91,matte,unit)
     ball(gold,0,0,0,.36)
    })
    motion((t,f)=>{pivot.rotation.x=.22*Math.sin(f*.59+j*.21);pivot.rotation.y=s*.31*Math.cos(f*.59+j*.21)})
   }
  }
  inGroup(mini,()=>{
   const k=save(new T.PlaneGeometry(1,1)),m=save(new T.MeshBasicMaterial({map:haze,transparent:true,opacity:.87,depthWrite:false}))
   put(k,pick('#1c9eaf','#ae698d','#2e4983'),0,-1.84,0,83,61,1,-pi/2,0,0,m)
   for(const s of S){
    for(let j=0;j<21;j++){
     const x=(20.3+(j%6)*.76)*s,z=(j*31%29)-14
     box(j%3?white:fabric,x,-1.79,z,.17,.052,.5+j%4,0,flat)
    }
   }
  })
 }
 function potStand(){
  const x=-15.43,z=-10.41
  ritualGroup=group(home)
  inGroup(ritualGroup,()=>{
   box(dark,x,3.81,z,8.21,.31,2.96)
   box(gold,x,4.12,z,7.99,.11,2.84)
   box(walnut,x,4.23,z,7.86,.18,2.74)
   const hx=-16.96,hz=z-.04,y=4.41,k=1.56,cx=-13.08
   const pot=benchPot(hx,y,hz,k,'#46a998');pot.userData.still=false
   const cup=group(parent,cx,y,z)
   inGroup(cup,()=>bowl(0,0,0,1.26,white,false))
   const stream=obj(parent,round,save(new T.MeshBasicMaterial({color:'#ffaf35'})),0,0,0)
   const level=obj(cup,round,save(new T.MeshPhongMaterial({color:'#be7222',shininess:54})),0,.57,0)
   const steam=[]
   for(let i=0;i<9;i++){
    const g=group(home)
    inGroup(g,()=>{
     put(gem,'#ffedbf',0,0,0,.12,.18,.15,0,0,0,flat)
    })
    steam.push(g)
   }
   const idle=()=>label(done%2?'品一口茶':'斟一盏茶')
   idle()
   action=()=>{
    if(active)return
    start();label(done%2?'茶香入喉':'正在斟茶')
    if(done%2)bloomAge=-.47
    tell(done%2?'看，茶里游出锦鲤了':'这盏茶，给窗边的你')
   }
   motion((t,f,dt)=>{
    const drinking=done%2
    if(active)progress+=dt/(rest.matches?.21:drinking?2.32:3.68)
    const p=active?Math.min(1,progress):0
    const a=active?smooth(p*4.69)*(1-smooth((p-.49)*5.22)):0
    const lift=drinking||rest.matches?0:a
    const sip=drinking&&!rest.matches?a:0
    pot.position.y=y+1.82*lift;pot.rotation.z=-.57*lift
    const hand=drinking?1-smooth((p-.62)*2.643):smooth((p-.53)*2.15)
    const arc=rest.matches?0:Math.sin(pi*hand)
    cup.position.set(cx+(-2.02-cx)*hand+.67*sip,y-.59*hand+2.54*sip+3.24*arc,z+.36*hand+4.1*sip+1.47*arc)
    cup.rotation.z=-sip*.36;cup.rotation.x=sip*.38
    const fill=smooth((p-.23)*3.81)
    const amount=active?(drinking?1-fill:fill):drinking
    level.position.y=.41+amount*.583;level.scale.set(.52+.169*amount,.063,.52+.169*amount)
    level.visible=amount>.09
    stream.visible=lift>.92&&p<.51
    if(stream.visible){
     const a=pot.rotation.z
     a0.set(hx+k*(1.76*Math.cos(a)-1.87*Math.sin(a)),pot.position.y+k*(1.76*Math.sin(a)+1.87*Math.cos(a)),hz)
     a1.set(cx,y+1.04,z);a2.subVectors(a0,a1)
     stream.position.addVectors(a0,a1).multiplyScalar(.5);stream.scale.set(.107,a2.length(),.107)
     stream.quaternion.setFromUnitVectors(up,a2.normalize())
    }
    for(const [i,g] of steam.entries()){
     const u=(t*.42+i*.136)%1
     g.visible=!rest.matches
     g.position.set((i%2?hx:cup.position.x)+.48*Math.sin(i+t*1.94)*u,(i%2?pot.position.y+3.34:cup.position.y+1.25)+2.8*u,(i%2?z:cup.position.z)+Math.cos(i)*.24)
     g.scale.setScalar(Math.sin(pi*u)*(i%2?1:amount))
    }
    if(p===1&&active){
     active=false;done++;idle()
     if(done%2)tell('茶已送到手记旁，点茶盏品一口',4)
    }
   })
  })
 }
 function helm(){
  ritualGroup=group(home)
  inGroup(ritualGroup,()=>{
   const x=-15.72,z=-10.59
   box(walnut,x,3.81,z,7.59,.31,2.71)
   box(gold,x,4.12,z,6.38,.12,2.53)
   box(trim,x,4.24,z,1.95,3.61,1.51)
   const wheel=group(parent,x,7.87,z+.71)
   inGroup(wheel,()=>{
    ring(trim,0,0,0,2.84,true,true)
    ring(gold,0,0,.29,2.84,true)
    for(let j=0;j<8;j++){
     const a=tau*j/8,u=Math.cos(a),v=Math.sin(a)
     line(oak,0,0,0,3.73*u,3.73*v,0,.17)
     line(gold,2.74*u,2.74*v,0,3.1*u,3.1*v,0,.22)
     ball(lacquer,3.71*u,3.71*v,0,.25)
    }
    put(round,gold,0,0,0,.91,1,.91,pi/2)
    put(round,red,0,0,.39,.66,.56,.66,pi/2)
    ball(honey,0,0,.62,.33)
   })
   label('摇橹出发')
   const stops=['月桥埠','桂花渡','白鹭洲','望灯巷','桃花汀']
   action=()=>{
    active=!active
    label(active?'靠岸歇脚':'摇橹出发')
    const stop=stops[Math.floor(((worldTime+11.2)%112)/22.4)%5]
    tell(active?'画舫轻摇，两岸灯火向后游':'泊在'+stop+'，听一会儿水声')
   }
   motion((t,f,dt)=>{
    progress=Math.min(1,Math.max(0,progress+(active?1:-1)*dt*1.2))
    wheel.rotation.z=.45*Math.sin(f*.423)+f*.25
   })
  })
 }
 function parasol(){
  ritualGroup=group(home)
  inGroup(ritualGroup,()=>{
   const x=-15.67,z=-10.49
   cyl(walnut,x,3.81,z,1.59,.58);cyl(gold,x,4.38,z,1.33,.21)
   cyl(trim,x,4.59,z,.23,5.92);cyl(gold,x,6.41,z,.32,.36)
   const u=umbrella(parent,3.78,red),cap=u.userData.cap
   u.userData.still=cap.userData.still=false
   u.position.set(x,10.08,-9.28)
   u.rotation.order='ZXY';u.rotation.x=.97;u.rotation.z=.23
   label('收起纸伞')
   action=()=>{
    if(active)return
    start();label(done%2?'伞骨舒展':'正在合伞')
    if(done%2){
     const [name,c]=patterns[Math.floor((done+1)/2)%patterns.length]
     for(const mesh of cap.children)if(mesh.geometry===paper){
      mesh.setColorAt(0,new T.Color(c));mesh.instanceColor.needsUpdate=true
     }
     bloomAge=0
     tell(name+'伞开，花雨落下来了')
    }else tell('收好纸伞，再撑开会换个颜色')
   }
   motion((t,f,dt)=>{
    if(active)progress+=dt/(rest.matches?.14:1.38)
    const q=active?smooth(progress):0
    const openness=done%2?q:1-q
    openPaper=openness
    for(const a of canopies)a.scale.setScalar(.11+.89*openness)
    const a=.128+openness*.967
    cap.scale.set(Math.sin(a)/.889,Math.min(1.82,Math.cos(a)/.458),Math.sin(a)/.889)
    u.rotation.x=.17+.8*openness
    u.rotation.z=.11+.12*openness;u.rotation.y=t*.067
    if(active&&progress>=1){active=false;done++;label(done%2?'撑开纸伞':'收起纸伞')}
   })
  })
 }


 function vase(x,y,z,k=1,c=white){
  cyl(c,x,y,z,.81*k,.19*k,china)
  put(cone,c,x,y+1.08*k,z,.98*k,1.97*k,.98*k,0,0,0,china)
  cyl(main,x,y+1.86*k,z,.61*k,.23*k)
  cyl(gold,x,y+2.08*k,z,.68*k,.11*k)
  for(let i=0;i<4;i++){
   const dx=Math.cos(i*2.34),dz=Math.sin(i*2.34),dy=3.41+.81*i%1.53
   line(jade,x,y+2*k,z,x+k*dx,y+k*dy,z+k*dz,.077*k)
   blossom(x+k*dx,y+k*dy,z+k*dz,.87*k,i%2?peach:pink)
  }
 }
 function inkpot(x,y,z,c,k=1){
  cyl(c,x,y,z,.61*k,1.01*k)
  cyl(gold,x,y+.94*k,z,.63*k,.17*k)
  for(let i=-1;i<2;i++){
   const dx=i*.51
   line(i>0?oak:walnut,x,y+.49*k,z,x+dx*k,y+(2.98+i*.23)*k,z,.083*k)
   line(ink,x+dx*k,y+(2.98+i*.23)*k,z,x+dx*1.16*k,y+(3.51+i*.23)*k,z,.164*k)
  }
 }
 function books(x,y,z,k=1){
  for(let i=0;i<4;i++){
   const c=[main,red,fabric,deep][i]
   box(c,x,y+i*.52*k,z,3.31*k,.53*k,2.1*k,(i-2)*.11)
   box(cream,x,y+(.11+i*.52)*k,z+.046*k,3.18*k,.32*k,2.14*k,(i-2)*.11)
  }
 }
 function shelves(){
  for(const y of [7.21,11.21,15.2]){
   box(walnut,15.78,y,-11.7,8.67,.43,2.37)
   box(gold,15.78,y+.29,-10.46,8.66,.093,.11)
   for(const s of S)box(trim,15.78+3.6*s,y-.51,-11.82,.34,.57,2)
  }
  if(tea){
   benchPot(14.38,7.64,-11.45,1.12,clay)
   bowl(17.68,7.64,-11.31,.98)
   for(let i=0;i<5;i++){
    const x=12.53+i*1.65
    cyl(i%2?pine:rose,x,11.66,-11.57,.72,2.11)
    box(cream,x,12,-10.86,.67,1.37,.14)
    box(trim,x,12.34,-10.72,.27,.79,.14)
    cyl(gold,x,13.77,-11.57,.78,.21)
    cyl(walnut,x,13.98,-11.57,.56,.24)
   }
   for(let j=0;j<3;j++)books(13.8+j*2.23,15.65,-11.53,.6)
   for(let j=0;j<4;j++)bowl(12.72+j*1.67,3.81,-10.81,1.02,j%2?white:fabric)
   potStand()
  }else if(barge){
   const old=material;material=matte
   skiff(15.66,7.65,-11.44,.61)
   material=old
   for(let j=0;j<4;j++){
    const x=12.73+j*2.12
    put(bud,j%2?main:clay,x,12.49,-11.54,.74,1.71,.74)
    cyl(gold,x,13.32,-11.54,.32,.29)
    cyl(cream,x,13.61,-11.54,.48,.21)
   }
   books(13.69,15.66,-11.67,.84)
   ring(gold,17.78,17.32,-11.42,1.55,true,true)
   put(round,deep,17.78,17.32,-11.42,1.45,.38,1.45,pi/2)
   put(unit,red,17.78,17.32,-11.17,.21,2.29,.16,0,0,.72)
   for(const x of [13.42,17.05])for(let j=0;j<4;j++)ring(j%2?oak:gold,x,4.12+j*.27,-10.72,1.27,false,true)
   helm()
  }else{
   const dye=[jade,pink,gold,red,deep,clay]
   for(let j=0;j<6;j++){
    const x=12.26+j*1.38,c=dye[j],h=2.31+(j%3)*.36
    cyl(c,x,7.66,-11.49,.61,h)
    cyl(white,x,7.66+h,-11.49,.45,.23)
    cyl(walnut,x,7.89+h,-11.49,.16,.22)
    cyl(white,x,11.66,-11.42,.62,.86)
    cyl(c,x,12.5,-11.42,.64,.24)
    ball(c,x,12.73,-11.42,.32)
   }
   for(let j=0;j<4;j++)inkpot(12.63+j*2.14,15.63,-11.43,dye[j],.88)
   books(13.81,3.81,-10.41,1.05)
   inkpot(17.64,3.81,-10.7,deep,1.07)
   parasol()
  }
  vase(-8.44,3.81,-10.46,.79,tea?white:fabric)
 }
 function display(index,x,y,z){
  const item=shop?.items?.[index]
  if(!item)return false
  const model=StreetArt.kit(item.parts),back=index===2
  const k=Math.min((back?3.32:4.05)/16,(back?4.8:6.2)/model.userData.max)
  model.scale.setScalar(k);model.position.set(x,y+.34,z);home.add(model)
  model.traverse(o=>{o.castShadow=false})
  const r=back?1.76:2.17
  cyl(gold,x,y,z,r,.14);cyl(main,x,y+.14,z,r*.95,.2)
  displays.push({model,i:index,id:shop.id,anchor:[x,y+.34+k*model.userData.max*.55,z],r})
  motion(t=>{model.rotation.y=rest.matches?.14:.23*Math.sin(t*.41+index*.72)})
  return true
 }
 function exhibit(i,x,y,z){
  if(display(i,x,y,z))return
  if(decor===0){
   cyl(trim,x,y,z,1.64,.21);cyl(gold,x,y+.21,z,1.61,.14)
   if(i===0){
    bowl(x,y+.35,z,1.71,white,false)
    put(lid,white,x,y+1.71,z,.89,.53,.89,0,0,0,china)
    ring(jade,x,y+1.86,z,.85)
    cyl(gold,x,y+2.21,z,.32,.12);cyl(jade,x,y+2.33,z,.41,.16)
   }else if(i===1){
    for(const s of S)bowl(x+s*.76,y+.37,z,.87,s<0?white:jade)
    cyl(trim,x,y+.37,z-1.07,.63,1.65);cyl(gold,x,y+2.02,z-1.07,.66,.16)
   }else benchPot(x-.14,y+.35,z,.93,clay)
  }else if(decor===1)vase(x,y,z,.91)
  else books(x,y,z)
 }
 function cushion(x,z,c){
  solid(x,z,2.9,2.9,2.1);shade(x,.081,z,4.72,4.72)
  if(barge){
   for(let n=0;n<4;n++)put(n<2?bud:cone,n%2?trim:oak,x,.3+.45*n,z,n===0||n===3?1.1:1.27,.46,n===0||n===3?1.1:1.27)
   for(const y of [.47,1.33])cyl(gold,x,y,z,1.22,.17)
   cyl(c,x,1.81,z,1.25,.41);studs(c,x,2.19,z,2,1)
  }else{
   for(const a of S)for(const b of S)box(trim,x+a*.86,0,z+b*.86,.29,1.56,.29)
   for(const [y,q,k] of [[1.36,trim,2.64],[1.61,gold,2.7],[1.74,c,2.52],[2.04,c,2.16]])box(q,x,y,z,k,.29,k)
   for(const a of S)box(fabric,x+a*.89,2.34,z,.12,.04,1.91)
  }
 }
 function couch(x,z){
  solid(x,z,10,4,4.16);shade(x,.09,z,14,6.5)
  for(const a of S)for(const b of S)box(trim,x+4.31*a,.03,z+1.45*b,.49,.84,.49)
  box(walnut,x,.71,z,10,.57,4.13)
  box(gold,x,1.19,z,10.2,.22,4.24)
  for(let n=-5;n<=5;n++)box(trim,x+n*.85,1.24,z-1.71,.32,2.81,.51)
  box(trim,x,3.92,z-1.71,9.63,.48,.6)
  for(const a of S){
   box(trim,x+a*4.56,1.27,z,.92,1.79,4)
   block(gold,x+a*4.57,2.94,z,1,.25,4)
   box(main,x+a*2,1.38,z+.28,3.97,.79,3.26)
   put(unit,fabric,x+a*2,2.94,z-1.04,3.97,2.27,.84,-.15)
   put(unit,a===1?bright:cream,x+a*3,2.97,z+.19,1.84,1.86,.77,-.34,0,-a*.21)
   put(unit,gold,x+a*3,3.1,z+.57,.7,.71,.099,-.34,0,.71)
  }
 }
 function board(x,z){
  box(cream,x,2.58,z,3.42,.11,3.42)
  for(let i=-3;i<=3;i++){
   box(elm,x+i*.45,2.69,z,.036,.031,2.72)
   box(elm,x,2.69,z+i*.45,2.72,.031,.036)
  }
  for(const [i,[u,v]] of [[-1,-1],[-1,0],[2,1],[0,-1],[1,0],[2,-1],[1,1],[0,1]].entries())
   cyl(i%2?white:ink,x+u*.45,2.72,z+v*.45,.202,.13,china)
 }
 function table(x,z,w,d,replica=-1,round=false){
  solid(x,z,w,d,2.56);shade(x,.09,z,w+2,d+2)
  if(round){
   cyl(dark,x,0,z,1.46,.26);cyl(trim,x,.24,z,.44,1.86)
   for(const y of [.49,1.77])cyl(gold,x,y,z,.68,.15)
   cyl(trim,x,2,z,w*.5,.38)
   cyl(gold,x,2.38,z,w*.51,.11);cyl(cream,x,2.49,z,w*.49,.07)
  }else{
   for(const a of S)for(const b of S){
    box(walnut,x+a*(w*.5-.56),0,z+b*(d*.5-.56),.56,2.34,.56)
    box(gold,x+a*(w*.5-.56),.49,z+b*(d*.5-.56),.6,.21,.6)
   }
   box(trim,x,1.77,z,w-.44,.42,d-.44)
   box(gold,x,2.16,z,w,.18,d)
   box(barge?oak:cream,x,2.34,z,w,.22,d)
  }
  if(replica>=0)exhibit(replica,x,2.56,z)
  else if(tea&&x<0)board(x,z)
  else if(silk){
   box(white,x,2.57,z,2.88,.069,2.61,.23)
   for(const [j,c] of [red,deep,main].entries())cyl(c,x-.77+.6*j,2.65,z-.13,.32,.042)
   inkpot(x+1.32,2.57,z+.16,jade,.76)
  }else{
   bowl(x-.91,2.57,z,1,main)
   bowl(x+.91,2.57,z,1,red)
  }
 }
 function furniture(){
  exhibit(2,8.49,3.81,-10.93)
  for(const s of S){
   const x=s*12
   if(layout===0&&s<0){
    couch(x,-1.62);table(x,4,6,3.64,0)
   }else if(layout===2){
    table(x,2,4.71,11,s<0?0:1)
    for(const z of [-1.4,5.5]){
     for(const a of S)cushion(x+a*4.34,z,a>0?main:bright)
     if(silk)inkpot(x,2.56,z,main,.79)
     else bowl(x,2.56,z,1,z>0?white:main)
    }
   }else{
    for(const z of [-2.1,7]){
     table(x,z,4.69,4.69,z===7?(s<0?0:1):-1,barge||tea&&x>0)
     for(const a of S)cushion(x+4.18*a,z,z===7?bright:main)
    }
   }
   for(const z of [-6.64,10.95]){
    const v=18.86*s
    solid(v,z,2.66,2.59,4.83)
    box(trim,v,0,z,2.31,1.72,2.24)
    box(gold,v,1.63,z,2.56,.22,2.52)
    block(main,v,1.82,z,2.52,.51,2.46)
    shade(v,.04,z,4.54,4.52)
    if(tea){
     tree(v,2.48,z,z<0?.4:.52,-s,z<0)
    }else if(barge){
     for(let n=-1;n<2;n++){
      const k=3.29-Math.abs(n)*.81
      cyl(walnut,v+.52*n,2.47,z,.13,k)
      ball(gold,v+.52*n,2.47+k,z,.21)
     }
     ring(cream,v,3.06,z+.57,.99,true,true)
    }else if(z<0){
     for(let i=0;i<3;i++){
      const x=v-(i-1)*.72,h=4.72-i*.58
      cyl([red,jade,gold][i],x,2.34,z,.41,h)
      cyl(gold,x,2.34+h,z,.36,.33)
      cyl(trim,x,2.63+h,z,.22,.54)
     }
    }else{
     const a=umbrella(home,2.47,s>0?rose:gold)
     a.position.set(v,5.75,z);a.rotation.z=-s*.24
     cyl(walnut,v,2.36,z,.14,3.14)
    }
   }
  }
 }


 function weather(){
  const n=barge?26:tea?49:57,random=rng(72139)
  const geo=barge?gem:tea?unit:round
  const all=new T.InstancedMesh(geo,flat,n),starts=[]
  all.frustumCulled=false;home.add(all)
  for(let i=0;i<n;i++){
   const c=tea?(i%2?pink:peach):barge?honey:i%2?'#ffce91':'#91eeff'
   all.setColorAt(i,new T.Color(c))
   starts.push([random(),random(),random()])
  }
  motion(t=>{
   all.visible=!rest.matches&&!atWindow
   if(!all.visible)return
   for(let i=0;i<n;i++){
    const [u,v,w]=starts[i]
    const h=(v+t*(silk?.32:.088))%1
    const k=tea&&active?1.56:1
    const x=(u-.5)*19+Math.sin(i*4.1+t*1.03)*.75
    const y=4.6+13.1*(barge?h:1-h)
    dummy.position.set(x,y,-13.83+(w-.5)*.52)
    dummy.scale.set(tea?.185*k:.066,silk?.59-.37*openPaper:tea?.1*k:.062,.07)
    dummy.rotation.set(tea?t*1.19:0,i,tea?t*.7+i:silk?.13:0)
    dummy.updateMatrix();all.setMatrixAt(i,dummy.matrix)
   }
   all.instanceMatrix.needsUpdate=true
  })
 }

 function wishes(){
  if(tea){
   for(const side of S){
    const fish=group(home),tail=group(fish,-1.14,0,0)
    inGroup(fish,()=>{
     put(globe,white,0,0,0,1.37,.58,.45,0,0,0,china)
     put(globe,side<0?clay:red,.72,.085,0,.62,.53,.47)
     put(globe,side<0?red:gold,-.47,.086,.026,.47,.54,.46)
     for(const s of S){
      ball(ink,.97,.18,.339*s,.116)
      ball(white,1.02,.208,.423*s,.04,flat)
      put(unit,gold,.061,-.27,.52*s,.44,.13,.63,0,-.47*s,.19)
      put(unit,red,-.26*s,.57,0,.58,.12,.27,0,0,.33*s)
     }
    })
    inGroup(tail,()=>{
     for(const s of S)put(unit,side===1?gold:peach,-.39,.25*s,0,1.12,.42,.27,0,0,-s*.51)
    })
    motion(t=>{
     const a=rest.matches?1.88:Math.max(0,bloomAge)
     fish.visible=bloomAge>=0&&bloomAge<9.71
     if(!fish.visible)return
     const pop=smooth(a*1.47)*smooth((9.71-a)*1.34)
     const turn=a*.77+(side===1?0:pi)
     const x=5.63*Math.sin(turn)
     fish.position.set(x,6.27+smooth(a*.81)*(4.8+2*Math.sin(turn*2+.21)+side*.89),-10.21-1.57*Math.cos(turn))
     fish.scale.setScalar((side===1?.91:.67)*pop)
     fish.rotation.order='YXZ'
     fish.rotation.y=Math.atan2(-1.57*Math.sin(turn),5.63*Math.cos(turn))
     fish.rotation.z=.33*Math.cos(turn*2)
     tail.rotation.y=.54*Math.sin(t*9)
    })
   }
  }else if(barge){
   for(let j=0;j<3;j++){
    const g=group(mini)
    inGroup(g,()=>{
     put(bud,j%2?gold:cream,0,0,0,.41,.81,.41,0,0,0,flat)
     cyl(lacquer,0,-.48,0,.33,.09)
     halo(g,0,0,0,3.77)
    })
    motion((t,f)=>{
     const n=(f*.073+j*.333)%1,k=progress*smooth(n*6)*smooth((1-n)*6)
     g.visible=k>.005
     if(g.visible){
      g.position.set(8.8-17.6*n,7.66+4.1*n+.56*Math.sin(t+j),-13.64)
      g.scale.setScalar(k)
     }
    })
   }
  }else{
   // Tiny folded petals in front of the opening are most visible in portrait.
   const n=82,petals=new T.InstancedMesh(gem,flat,n)
   petals.frustumCulled=false;home.add(petals)
   const random=rng(8921),seeds=[]
   for(let i=0;i<n;i++){
    petals.setColorAt(i,new T.Color([pink,'#ffdd8d',white,'#ff7464'][i%4]))
    seeds.push([random(),random(),random()])
   }
   motion(t=>{
    petals.visible=!rest.matches&&bloomAge<5.48
    if(!petals.visible)return
    for(let i=0;i<n;i++){
     const [u,v,w]=seeds[i],p=(bloomAge-.21*v)/4.96
     const e=smooth(p*5),g=smooth((p-.18)*1.39)
     const x=(u-.5)*(6+17*e)+Math.sin(t*1.97+v*12)*1.46
     const z=-11.4+w*7.5*e
     const y=6+(5+v*8)*e-(14+v*4)*g
     dummy.position.set(x,y,z)
     const k=e*smooth((1-p)*5)
     dummy.scale.set(.14*k,.27*k,.078*k)
     dummy.rotation.set(u*pi+t*.72,v*pi+t*1.4,t*.71+i)
     dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix)
    }
    petals.instanceMatrix.needsUpdate=true
   })
  }
 }

 pavilion();archWall();shelves();furniture();weather();wishes();finish()
 let started=false,atWindow=false
 function tick(seconds,immersive=false,camera){
  if(stopped)return
  const dt=last===null?0:Math.min(.38,Math.max(0,seconds-last))
  last=seconds
  bloomAge+=dt
  if(announceFor>0&&(announceFor-=dt)<=0&&message)message.hidden=true
  atWindow=immersive&&camera?.position?.z< -9.2
  shell.visible=full.visible=immersive;mini.visible=!immersive
  if(immersive&&!started){river();started=true}
  if(!rest.matches){
   clock+=dt
   if(barge)worldTime+=dt*5.74*progress
  }
  for(const fn of updates)fn(clock,worldTime,dt)
 }
 function dispose(){
  if(stopped)return
  stopped=true;home.removeFromParent()
  message?.remove()
  if(ui){ui.removeEventListener('click',ritual);ui.remove()}
  home.traverse(v=>{if(v.isInstancedMesh)v.dispose()})
  for(const light of shadow)light.shadow.dispose()
  for(const resource of owned)resource.dispose()
  scene.background=bg0;scene.fog=fog0
  updates.length=0;owned.clear()
 }
 return {name:home.name,enclosed:true,solids,displays,tick,hit,ritual,dispose}
}
root.streetRainInterior=room
})(window)

