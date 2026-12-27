// Cloud-sea café. The scenery and furniture are separate from the orderable building.
;(function(){
'use strict'
window.streetInterior=function(scene,options={}){
 const {theme='day',layout=0,decor=0,lot=0,shop=null}=options
 const rain=window.streetRainInterior?.(scene,options)
 if(rain)return rain
 const T=THREE,root=new T.Group(),solids=[],owned=new Set(),shadowLights=[]
 const prevBg=scene.background,prevFog=scene.fog
 scene.add(root);scene.fog=null
 const save=o=>(owned.add(o),o),pi=Math.PI
 const night=theme==='night',dusk=theme==='sunset'
 const sky=night?['#172355','#494099','#fe87a7','#262344']:dusk?['#824caa','#ff9181','#ffe3a3','#694364']:['#448bea','#73dcff','#ffefd9','#82b8cb']
 const palette=['#159d92','#db5652','#d98933','#3879b5','#79a742','#b45069','#5a7dc7','#ad744e']
 const accent=palette[lot%8],pine='#104c51',jade='#167a73',milk='#fff2c9',ivory='#fffbee',gold='#ecad49',lit='#fff1aa',rust='#af492a',red='#e95838',wood='#9b4d2d',dark='#522f2a',choc='#301f29',black='#182f3c',leaf='#5caa4b',lime='#b5d55d',peach='#ffc47e'
 scene.background=new T.Color(sky[3])
 const plastic=save(new T.MeshPhongMaterial({shininess:34,specular:0x373028}))
 const glow=save(new T.MeshBasicMaterial()), skyMat=save(new T.MeshBasicMaterial())
 const cylinder=save(new T.CylinderGeometry(1,1,1,20)), sphere=save(new T.SphereGeometry(1,24,16))
 const smallSphere=save(new T.SphereGeometry(1,10,7))
 const peg=save(new T.CylinderGeometry(.285,.31,.18,12)), boxG=StreetArt.beveled(1,1,1)
 const batches=new Map(),work=new T.Object3D()
 let group=root,mat=plastic
 function add(geo,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
   let key=group.id+'_'+mat.id+'_'+geo.id
   if(!batches.has(key))batches.set(key,{group,geo,mat,items:[]})
   work.position.set(x,y,z);work.scale.set(w,h,d);work.rotation.set(rx,ry,rz);work.updateMatrix()
   batches.get(key).items.push([work.matrix.clone(),new T.Color(c)])
 }
 function box(c,x,y,z,w,h,d,angle=0){
   // Keep the bevel small on long trim and flat surfaces.
   let sx=w>3?Math.ceil(w/2):1,sy=h>3?Math.ceil(h/2):1,sz=d>3?Math.ceil(d/2):1
   const g=sx+sy+sz===3?boxG:StreetArt.beveled(sx,sy,sz)
   add(g,c,x,y+h/2,z,w/sx,h/sy,d/sz,0,angle)
 }
 function stud(c,x,y,z,w=1,d=1){
   for(let a=.5;a<w;a++)for(let b=.5;b<d;b++)add(peg,c,x-w/2+a,y+.085,z-d/2+b)
 }
 function brick(c,x,y,z,w,h,d){box(c,x,y,z,w,h,d);stud(c,x,y+h,z,w,d)}
 const cyl=(c,x,y,z,r,h)=>add(cylinder,c,x,y+h/2,z,r,h,r)
 const ball=(c,x,y,z,r)=>add(r>1?sphere:smallSphere,c,x,y,z,r,r,r)
 const solid=(x,z,w,d,h)=>solids.push([x-w/2,x+w/2,z-d/2,z+d/2,h])
 function light(c,x,y,z,intensity,range){
   const l=new T.PointLight(c,intensity,range,1.7);l.position.set(x,y,z);root.add(l)
 }
 const sun=new T.DirectionalLight(night?0x9ebcff:dusk?0xffbd84:0xffeccf,night?.85:dusk?1.45:1.85)
 sun.position.set(-22,42,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-30,right:30,top:34,bottom:-28,near:1,far:100})
 sun.shadow.bias=-.00025;sun.shadow.normalBias=.023;shadowLights.push(sun)
 root.add(sun,new T.HemisphereLight(night?0xbad5ff:0xfff9ed,0xffcfb7,night?.86:dusk?1.24:1.56))
 const rim=new T.DirectionalLight(night?0xb7a7ff:0xffebb9,night?.8:1.05)
 rim.position.set(8,15,-30);root.add(rim)
 function texture(w,h,draw){
   const el=document.createElement('canvas');el.width=w;el.height=h
   draw(el.getContext('2d'),w,h)
   const tx=save(new T.CanvasTexture(el));tx.colorSpace=T.SRGBColorSpace
   return tx
 }
 function panel(tx,x,y,z,w,h){
   const m=new T.Mesh(save(new T.PlaneGeometry(w,h)),save(new T.MeshBasicMaterial({map:tx})))
   m.position.set(x,y,z);root.add(m);return m
 }
 const diorama=new T.Group()
 root.add(diorama)
 let panorama
 function makePanorama(){
   // A camera-centred celestial sphere and three parallax ranges of solid scenery.
   // Created lazily so the compact tabletop view pays no panorama cost.
   const outer=new T.Group(),space=new T.Group(),horizon=new T.Group(),drifters=[]
   outer.add(space,horizon);root.add(outer)
   let seed=80517
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   const one=a=>a[Math.floor(rand()*a.length)]
   const tau=2*pi,rgba=c=>new T.Color(c),vec=(x,y,z)=>new T.Vector3(x,y,z)
   function mesh(g,m,parent=outer){
     const o=new T.Mesh(g,m);parent.add(o);return o
   }
   function mist(ctx,x,y,r,col,strength=1){
     const g=ctx.createRadialGradient(x,y,0,x,y,r)
     g.addColorStop(0,col);g.addColorStop(1,col+'00')
     ctx.globalAlpha=strength;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.globalAlpha=1
   }
   const galaxy=texture(2048,1024,(c,w,h)=>{
     const bands=night?['#030623','#0b133e','#19236a','#653692','#db73a4','#7061ac','#21124b']:
       dusk?['#271449','#462571','#b65999','#fb7b75','#ffd296','#fa996d','#5c4173']:
       ['#174690','#2764bf','#469eea','#78d6fd','#ffefc8','#bceafa','#497fc0']
     const g=c.createLinearGradient(0,0,0,h)
     ;[0,.19,.317,.425,.505,.57,1].forEach((k,i)=>g.addColorStop(k,bands[i]))
     c.fillStyle=g;c.fillRect(0,0,w,h)
     const axis=x=>h*(.35+.095*Math.sin(x*tau*2/w-.25)+.024*Math.cos(x*tau*3/w-.36))
     c.globalCompositeOperation='lighter'
     for(let i=0;i<780;i++){
       const x=rand()*w,y=axis(x)+(rand()+rand()-1)*88
       const color=one(night?['#165daa','#6626a4','#1ab7d1','#a544c5']:['#f6b69c','#328dff','#e3abde'])
       const r=15+rand()*78
       for(const xx of [x-w,x,x+w])if(xx>-r&&xx<w+r)mist(c,xx,y,r,color,night?.051:.009)
     }
     if(night)for(let i=0;i<1140;i++){
       const x=rand()*w,y=axis(x)+10*Math.sin(x*tau*12/w)+(rand()+rand()-1)*31
       const color=one(['#51ffff','#5f9eff','#e394ff']),r=4+rand()*19
       for(const xx of [x-w,x,x+w])if(xx>-r&&xx<w+r)mist(c,xx,y,r,color,.085)
     }
     // Individual pinpricks interspersed with bright clusters and dust lanes.
     for(let i=0;i<(night?6800:dusk?1600:720);i++){
       let x=rand()*w,y=i%2?axis(x)+(rand()+rand()+rand()-1.5)*125:rand()*485
       const k=rand()**7
       c.globalAlpha=(.19+.78*rand())*(night?1:.56)
       c.fillStyle=one(['#fff8cc','#befaff','#ffffff','#d9bcff']);c.fillRect(x,y,.65+1.05*k,.65+1.05*k)
     }
     c.globalAlpha=1
     mist(c,1460,493,238,night?'#9d36a7':dusk?'#ffa647':'#ffcab4',night?.33:dusk?.78:.4)
   })
   const dome=mesh(save(new T.SphereGeometry(1,64,40)),save(new T.MeshBasicMaterial({
     map:galaxy,side:T.BackSide,depthWrite:false,fog:false})),space)
   dome.renderOrder=-20;dome.frustumCulled=false
   const starTexture=texture(64,64,(c,w,h)=>{
     mist(c,32,32,32,'#f9f1ff',.34);mist(c,32,32,11,'#ffffff')
     c.fillStyle='white';c.beginPath()
     for(let k=0;k<8;k++){
       const a=k*pi/4,r=k%2?3:29
       c.lineTo(32+r*Math.sin(a),32+r*Math.cos(a))
     }
     c.closePath();c.fill()
   })
   const stars=[]
   for(let k=0;k<3;k++){
     const starGeo=save(new T.BufferGeometry()),v=[]
     for(let i=0;i<(night?240:95);i++){
       const a=rand()*tau,y=.036+rand()**1.55*1.4
       v.push(Math.sin(a)*Math.cos(y),Math.sin(y),Math.cos(a)*Math.cos(y))
     }
     starGeo.setAttribute('position',new T.Float32BufferAttribute(v,3))
     const sm=save(new T.PointsMaterial({map:starTexture,size:4+5*k,transparent:true,opacity:.85,
       depthWrite:false,sizeAttenuation:false,blending:T.AdditiveBlending}))
     const st=new T.Points(starGeo,sm);stars.push(st);space.add(st)
   }
   function haloAt(parent,x,y,z,r,color,strength){
     const m=save(new T.SpriteMaterial({map:halo,color,opacity:strength,transparent:true,
       depthWrite:false,blending:T.AdditiveBlending}))
     const sp=new T.Sprite(m);sp.position.set(x,y,z);sp.scale.setScalar(r);parent.add(sp)
   }
   // The candy-striped planet has an illuminated limb and several separated orbital rings.
   const strata=texture(256,256,(c,w,h)=>{
     const g=c.createLinearGradient(0,0,0,h)
     const a=night?['#fff8c9','#ffce8f','#ec7da6','#9e63b8','#584394']:
       dusk?['#fff9ba','#ffcd64','#ff8d65','#d64e66','#702451']:
       ['#fff9bb','#ffd069','#ff875f','#da5b7a','#984b93']
     a.forEach((v,i)=>g.addColorStop(i/4,v));c.fillStyle=g;c.fillRect(0,0,w,h)
     for(let i=0;i<68;i++){
       c.globalAlpha=.04+rand()*.12;c.fillStyle=rand()<.53?'#fff4ce':'#b22665'
       c.fillRect(0,rand()*h,w,.41+rand()*3.5)
     }
   })
   const orb=new T.Group()
   orb.position.set(9.65,35.9,-77);outer.add(orb)
   const globe=mesh(save(new T.SphereGeometry(8.87,48,32)),save(new T.MeshPhongMaterial({
     map:strata,emissiveMap:strata,emissive:0xffffff,emissiveIntensity:night?.72:.29,specular:0x170a04,shininess:7})),orb)
   globe.rotation.z=.26
   const hoops=new T.Group();hoops.rotation.set(1.495,.34,0);orb.add(hoops)
   for(const [near,far,c] of [[10.2,10.56,'#ffd579'],[11.02,12.74,'#fff0bc'],[12.9,13.33,'#ffbb87'],[13.78,14.05,'#fff3d8']]){
     mesh(save(new T.RingGeometry(near,far,96)),save(new T.MeshBasicMaterial({color:c,side:T.DoubleSide})),hoops)
   }
   haloAt(orb,0,0,-3.1,47,0xffbe88,.93)
   // Shared low-overhead instancing for all outdoor props, without indoor shadow passes.
   const stuff=new Map()
   const flat=save(new T.MeshBasicMaterial())
   const satin=save(new T.MeshLambertMaterial({emissive:night?0x14102b:0x08060a}))
   function put(parent,geom,material,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
     const key=parent.id+'-'+geom.id+'-'+material.id
     if(!stuff.has(key))stuff.set(key,{parent,geom,material,items:[]})
     work.position.set(x,y,z);work.scale.set(w,h,d);work.rotation.set(rx,ry,rz);work.updateMatrix()
     stuff.get(key).items.push([work.matrix.clone(),rgba(c)])
   }
   const tile=(parent,c,x,y,z,w,h,d,m=satin,a=0)=>put(parent,boxG,m,c,x,y,z,w,h,d,0,a)
   put(orb,sphere,satin,night?'#9decff':'#ffd595',-12,5.75,0,1.4,1.4,1.4)
   put(orb,smallSphere,flat,ivory,11,-7.9,0,.8,.8,.8)
   // Sculpt the horizon in rings. Cloud tops and undersides carry distinct atmospheric colour.
   function bankShape(colors){
     const g=save(new T.SphereGeometry(1,9,6)),p=g.attributes.position,cs=[]
     for(let i=0;i<p.count;i++){
       const y=p.getY(i),t=Math.min(1,Math.max(0,(y+.12)*.94))
       const c=rgba(colors[0]).lerp(rgba(colors[1]),t).lerp(rgba(colors[2]),Math.max(0,t*3-2))
       cs.push(c.r,c.g,c.b)
     }
     g.setAttribute('color',new T.Float32BufferAttribute(cs,3))
     return g
   }
   const clouds=bankShape(night?['#302868','#7862b0','#dfaadf']:dusk?['#943a76','#ee7a87','#ffe9a2']:['#628dce','#c8ebfd','#fffaf5'])
   const vapor=save(new T.MeshBasicMaterial({vertexColors:true}))
   function bank(x,y,z,r,count=9){
     const stretch=.75+rand()
     for(let i=0;i<count;i++){
       const size=r*(.48+rand()*.56)
       put(horizon,clouds,vapor,'#ffffff',x+(rand()-.5)*r*3.85*stretch,y+(.5-rand())*r*.41,z+(rand()-.5)*r*1.6,
         size*1.56,size*.73,size*1.28)
     }
   }
   // Keep the same terrain and island placement when the sky changes.
   seed=0xe4ecb395
   const rocks=save(new T.ConeGeometry(1,1,7,2))
   for(let j=0;j<72;j++){
     const a=(j+rand()*.5)*tau/72,r=87+rand()*18
     const x=Math.sin(a)*r,z=Math.cos(a)*r,peak=8+rand()**2*13
     const c=one(night?['#665098','#724c9e','#9469aa']:dusk?['#b5678e','#d1788f','#bd5c75']:['#86bedf','#80c9e6','#9ed1df'])
     put(horizon,rocks,flat,c,x,peak-18,z,8+rand()*12,36,13,0,a)
     if(j%2===0)bank(x*.79,4.86+rand()*3.05,z*.79,8.4,7)
   }
   for(let i=0;i<32;i++){
     const a=i*tau/32,r=42+rand()*13
     bank(Math.sin(a)*r,.1+rand()*2.74,Math.cos(a)*r,5.15,6)
   }
   for(let i=0;i<16;i++){
     const a=i*tau/16
     bank(Math.sin(a)*36,-5,Math.cos(a)*36,7.06,5)
   }
   for(const [x,y,z,r] of [[-43,23,-82,5.1],[40,25,-67,4.7],[62,27,-42,6.7],[-65,30,6,5.4],[42,28,44,6]])bank(x,y,z,r,6)
   // A chain of floating terraces. Nearby islands carry houses and lanterns.
   const waterColors=night?['#5ff7ff','#47aaff','#b6f9ff']:['#3bd5f6','#52a9e5','#d9fffa']
   const drop=save(new T.SphereGeometry(1,6,4)),sprays=[]
   function island(x,y,z,k,style){
     const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(k)
     g.rotation.y=Math.atan2(-x,-z)*.72;outer.add(g);drifters.push([g,y,rand()*tau,k])
     const ledge=(c,u,v,w,a,b,d,m)=>tile(g,c,u,v,w,a,b,d,m)
     for(let i=0;i<5;i++){
       const w=3.15+i*1.84,d=2+i*1.21
       ledge(['#765075','#8e5e73','#b46c65','#b67b60','#519354'][i],0,-5.26+i*1.14,0,w,1.17,d)
       if(i>0)for(let s of [-1,1]){
         ledge(i===4?'#77b84b':'#935569',s*w*.34,-5.44+i*1.14,1.05,2.45,1.45,d*.58)
       }
     }
     ledge('#96cf5e',0,-.1,0,10.84,.34,6.77)
     for(let j=0;j<11;j++)if(j!==2)ledge('#b5d55d',j-5,.145,3.04,.55,.14,.55)
     for(let j=0;j<6;j++)ledge('#83ba51',-5.28+j*1.73,-.48,3.41,.73,.7,.27)
     for(let u of [-4.55,-3.43,2.65,3.75,4.6]){
       const h=1+rand()*1.5
       ledge(dark,u,h/2,0,.29,h,.29)
       for(let i=0;i<3;i++)ledge([pine,jade,leaf][i],u,h*.67+i*.81,0,1.81-i*.52,.99,1.81-i*.52)
     }
     for(let j=0;j<6;j++)ledge(j%2?red:'#ffd980',-4.8+j*1.91,.5,2.51,.4,.59,.44,flat)
     if(style==='tower'){
       for(let i=0;i<5;i++)ledge(i%2?red:milk,0,.86+i*1.42,-.08,3-.24*i,1.44,2.82-.21*i)
       ledge(pine,0,7.64,0,3.5,.55,3.5);ledge(lit,0,8.7,0,2.05,1.59,2.05,flat)
       for(const s of [-1,1])ledge(pine,s*.99,8.7,1,.15,1.6,.24)
       for(let i=0;i<3;i++)ledge(pine,0,1.15+i*2.84,1.43-i*.21,.45,.74,.18)
       ledge(red,0,9.72,0,3.34,.51,3.34);ledge(red,0,10.24,0,2,.54,2)
       ledge(gold,0,10.84,0,.35,.85,.35)
       haloAt(g,0,8.68,1.29,6.3,0xffda78,.91)
     }else{
       ledge(milk,-.36,1.97,-.15,4.68,3.69,3.55)
       for(let i=0;i<3;i++)ledge(accent,-.36,3.9+i*.69,-.15,5.61-i*1.6,.74,4.3-i*.51)
       ledge(wood,1.1,5,-.4,.67,2.17,.72)
       ledge(dark,-.44,1.23,1.71,1.01,2.12,.25)
       ledge(gold,-.15,1.06,1.91,.15,.15,.15,flat)
       ledge(ivory,-.44,.19,2.07,1.32,.23,.88)
       for(let side of [-1,1]){
         const x=-.4+side*1.48
         ledge(night?lit:'#ffbb47',x,1.87,1.72,.89,1.04,.16,flat)
         ledge(wood,x,1.87,1.82,.085,1.09,.082)
         ledge(wood,x,1.23,1.76,1.11,.19,.39)
       }
       for(let i=0;i<7;i++)ledge(i%2?ivory:red,-2.3+i*.64,2.91,2.11,.65,.48,1.01)
       for(let j=0;j<3;j++)put(g,smallSphere,flat,cloud,1.23+j*.54,6.81+j*.91,-.33,.33+j*.13,.35+j*.12,.34)
       if(night)haloAt(g,-.4,2.21,2.04,5.6,0xffb43a,1)
     }
     // Cascade over the front edge, with a staggered luminous spray.
     for(let j=0;j<3;j++){
       let u=-3.32+j*.5,len=15.4+rand()*3.87
       ledge(waterColors[j],u,.08,2,.52,.24,3.51,flat)
       ledge(waterColors[j],u,.19-len/2,3.86,.52,len,.46,flat)
     }
     for(let i=0;i<15;i++){
       const a=rand()*.16+.065
       put(g,drop,flat,waterColors[i%3],-2.81+(rand()-.5)*2.4,-rand()*10.41,4.26,a,a*2.6,a)
     }
   }
   island(-5.56,9.2,-40.5,.82,'home')
   island(9.63,10.12,-52,.76,'tower')
   island(-27,17.6,-62,.74,'tower')
   island(34,17.1,-35,.85,'home')
   island(-45,11.61,-4,.92,'home')
   island(7,9.15,45,.97,'home')
   island(53,12.83,16,1.12,'tower')
   bank(0,-5,-30,6.74,12)
   bank(-4,-6.3,-37,8.14,12)
   bank(6,-4,-36,6,7)
   bank(-8,-2.9,-35.7,2.12,7)
   for(const {parent,geom,material,items} of stuff.values()){
     const o=new T.InstancedMesh(geom,material,items.length)
     items.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)})
     if(geom===drop){
       o.instanceMatrix.setUsage(T.DynamicDrawUsage)
       sprays.push([o,items.map(([m])=>-m.elements[13])])
     }
     parent.add(o)
   }
   stuff.clear()
   return {outer,update(t,camera){
     if(camera)space.position.copy(camera.position)
     const r=Math.min(190,(camera?.far||400)*.87)
     dome.scale.setScalar(r)
     stars.forEach((o,i)=>{
       o.scale.setScalar(r*.91);o.rotation.y=t*.0009
       o.material.opacity=(night?.81:dusk?.47:.25)+.16*Math.sin(t*1.3+i*2)
     })
     drifters.forEach(([g,y,phase,k])=>g.position.y=y+k*.38*Math.sin(t*.58+phase))
     sprays.forEach(([o,offsets])=>{
       offsets.forEach((d,i)=>o.instanceMatrix.array[i*16+13]=-((d+t*(5+i%4))%11.4))
       o.instanceMatrix.needsUpdate=true
     })
   }}
 }
 // An ink-blue cyclorama and a second, brighter sky just outside the arch.
 const grad=colors=>texture(8,256,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h)
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
   c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 diorama.add(panel(grad([sky[3],night?'#252747':dusk?'#673f54':'#80b7ce',night?'#15172e':dusk?'#352746':'#396083']),0,-10,-45,160,100))
 diorama.add(panel(grad(sky.slice(0,3)),0,4.2,-20,32,24))
 group=diorama
 const floats=[]
 function float(x,y,z,fn){
   group=new T.Group();diorama.add(group);group.position.set(x,y,z)
   floats.push([group,y]);fn();group=diorama
 }
 mat=skyMat
 const cloud=night?'#aaa7e2':dusk?'#ffdbc6':'#fffaf4'
 for(let i=0;i<24;i++){
   const x=Math.sin(i*79)*12,y=i%3===0?4+Math.sin(i*12)*3:1.5+Math.sin(i*7)*3
   box(cloud,x,y,-19.1,3+i%5,.6,1);box(cloud,x+.5,y+.59,-19.1,1.6+i%3,.65,1)
 }
 // Rounded banks under the block clouds, with a contrasting edge on the horizon.
 for(let j=0;j<2;j++)for(let i=0;i<14;i++){
   const x=-12+1.98*i,y=(1-j)*1.36+Math.cos(i*1.12+j*2)*.74,z=-19.54+j*.48
   add(smallSphere,j?cloud:night?'#7168bb':dusk?'#ffb4a0':'#c5ecff',x,y,z,1.96,1.14+.52*Math.sin(i*3.94),.35)
 }
 const planet=night?'#ffdda0':dusk?'#ffdd73':'#ff9f76'
 mat=save(new T.MeshPhongMaterial({emissive:night?0xffb758:0xbf4d39,emissiveIntensity:night?.92:.6,shininess:6}))
 ball(planet,2.37,11.15,-17.3,2.35)
 mat=skyMat
 const ring=save(new T.TorusGeometry(3.65,.13,8,64))
 add(ring,ivory,2.37,11.15,-17.3,1,1,1,1.32,.32,-.1)
 for(let i=0;i<62;i++){
   let x=10*Math.sin(i*127.39),y=5+10*Math.abs(Math.cos(i*18.283)),s=i%8===0?.59:.1+(i%4)*.032
   box(ivory,x,y-s/2,-18.9,.065,s,.04);box(ivory,x,y-.033,-18.9,s*.82,.065,.04)
 }
 function isle(x,y,z,k){
   float(x,y,z,()=>{
     group.scale.setScalar(k)
     for(let i=0;i<4;i++)box(['#575486','#8a668f','#c08282','#9ec761'][i],0,i*.59,0,1.25+i*1.37,.61,2+i*.6)
     box(night?'#f8c984':ivory,.1,2.4,0,2.15,1.65,1.9)
     box(accent,.1,4,0,2.65,.52,2.28);box(accent,.1,4.5,0,1.45,.55,1.9)
     box(wood,.65,4.27,-.52,.37,1.12,.4)
     box(cloud,.66,5.56,-.52,.41,.35,.35);box(cloud,1.12,6.02,-.52,.5,.38,.4)
     for(let j=0;j<5;j++)box(j%2?red:ivory,-.85+j*.44,3.72,1.11,.44,.25,.66)
     box(black,.15,2.43,1, .57,1.08,.15);box(gold,-.54,3.27,1,.39,.49,.17)
     for(let a of [-1.85,1.89]){
       box(dark,a,2.3,0,.3,.95,.3);box(pine,a,3,0,1.06,.85,1.1);box(leaf,a,3.8,0,.61,.71,.6)
     }
     for(let a of [-2.18,-1.64])box('#9ff9ff',a,-.52,1.42,.49,2.87,.61)
   })
 }
 
 isle(-4.08,6.3,-16.5,.95);isle(4.56,4.78,-16.4,.55)
 mat=plastic;group=root
 // Solid foundation and alternating wooden floorboards.
 box(dark,0,-1.65,0,44,1.15,28)
 box(gold,0,-.73,0,44,.24,28)
 box(wood,0,-.5,0,44,.36,28)
 for(let j=0;j<14;j++){
   let x=-22
   for(let k=0;x<22;k++){
     const w=Math.min(22-x,k===0?[4,8,6][j%3]:8)
     box(['#d69356','#e3aa6e','#dc9b62','#efb779'][(j*7+k)%4],x+w/2,-.15,-13+2*j,w-.045,.15,1.965)
     x+=w
   }
 }
 for(let s of [-1,1]){
   for(let j=0;j<3;j++)brick(pine,13*s,-1.44+j*.36,14.02,17.8,.35,.32)
   for(let x=5;x<=21;x++)stud(wood,s*x,0,13.46)
 }
 // Red runner with woven border, gold accents and a clear outward chevron.
 box('#bb4631',0,0,9.7,7,.063,8.48)
 for(let s of [-1,1]){
   box(gold,3*s,.065,9.7,.17,.035,8.34)
   for(let j=0;j<5;j++)box(milk,2.54*s,.065,6.5+1.6*j,.45,.04,.45,pi/4)
   box(milk,s*.63,.065,12.12,.45,.08,1.9,-s*pi/4)
 }
 
 // Back wall panels and cast segmented arch, leaving the aperture truly open.
 for(let s of [-1,1]){
   box(milk,s*16.25,0,-13.47,11.5,20,1.06)
   for(let x of [11,20.8]){
     brick(pine,s*x,0,-12.9,1.4,19.7,1.4)
     box(gold,s*x,4.35,-12.82,1.65,.25,1.75)
     box(wood,s*x,16.95,-12.8,1.8,.65,1.66)
   }
 }
 box(pine,0,0,-13.46,21,4,1)
 for(let i=0;i<42;i++){
   const x=-10.25+i*.5,top=9.15+Math.sqrt(10.5**2-x*x)
   box(milk,x,top,-13.46,.50,20-top,1.02)
 }
 function arc(r,thick,c,z){
   const g=save(new T.TorusGeometry(r,thick,8,72,pi))
   add(g,c,0,9.15,z)
   for(let s of [-1,1])box(c,s*r,3.8,z,thick*2,5.4,thick*2)
 }
 arc(10.24,.64,pine,-12.84);arc(9.68,.13,gold,-12.55);arc(10.98,.18,wood,-12.45)
 for(let i=1;i<18;i++){
   const a=i*pi/18
   add(cylinder,gold,10.28*Math.cos(a),9.15+10.28*Math.sin(a),-12.18,.26,.21,.26,pi/2)
   mat=glow;ball(night?lit:milk,10.28*Math.cos(a),9.15+10.28*Math.sin(a),-12.05,.17);mat=plastic
 }
 for(let s of [-1,1]){
   box(pine,s*6.46,3.7,-13.03,.22,13.18,.35)
   box(gold,s*6.46,3.75,-12.8,.055,13,.08)
 }
 box(pine,0,4.8,-12.94,20.4,.32,.42)
 brick(wood,0,20,-13,44,.68,2)
 brick(jade,0,20.67,-13,44,.36,2)
 box(gold,0,19.65,-12.72,44,.28,1.64)
 for(let s of [-1,1]){
   for(const [z,d,h] of [[-9,8,20],[-3,4,14],[1,4,7],[6,6,3.4],[11.5,5,1.4]]){
     box(h>7?milk:jade,s*21.5,0,z,1,h,d)
     brick(wood,s*21.5,h,z,1,.51,d)
     if(h>3)box(pine,s*21.27,0,z,1,3.1,d)
   }
   for(let z of [-12,-5,-1])box(wood,s*20.91,0,z,1,z===-1?14:20,1)
   solid(s*21.5,0,1,28,19)
 }
 // Cabinetry and polished serving counter.
 solid(0,-11.4,41.6,4.8,3.8)
 box(dark,0,0,-11.45,40.8,.48,4)
 box(pine,0,.48,-11.45,40.8,2.58,4)
 for(let i=-9;i<=9;i++){
   box(i%2?jade:accent,2.09*i,.65,-9.35,1.98,2.15,.24)
   box(pine,2.09*i,.83,-9.16,1.52,1.74,.21)
   ball(gold,2.09*i,2.19,-8.98,.115)
 }
 box(gold,0,2.9,-11.32,41,.19,4.45)
 box(wood,0,3.09,-11.32,41.2,.51,4.59)
 box(milk,0,3.59,-11.32,41.3,.21,4.65)
 const swatches=[red,peach,accent,'#42b7b0',milk,gold,'#ed8ba1']
 
 function cup(x,y,z,c=milk,k=1){
   cyl(ivory,x,y,z,1.02*k,.14*k)
   cyl(c,x,y+.14*k,z,.68*k,.89*k);cyl(wood,x,y+1.04*k,z,.51*k,.05*k)
   cyl(peach,x-.1*k,y+1.1*k,z,.26*k,.03*k)
   add(handle,c,x+.71*k,y+.59*k,z,k,k,k)
 }
 const handle=save(new T.TorusGeometry(.32,.102,6,14))
 function plant(x,y,z,s=1,blooms=false){
   cyl('#c96946',x,y,z,.94*s,1.21*s);cyl(peach,x,y+1.05*s,z,1.13*s,.36*s)
   cyl(dark,x,y+1.42*s,z,.87*s,.07*s)
   for(let i=0;i<7;i++){
     const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),len=(1.9+i%3*.55)*s
     add(boxG,[leaf,lime,jade][i%3],x+dx*.63*s,y+1.25*s+len*.48,z+dz*.63*s,.62*s,len,.42*s,.22+(.67-i*.108),a,0)
     if(blooms&&i%2===0){const col=swatches[(lot+i)%swatches.length]
       brick(col,x+dx*s,y+1.65*s+len*.68,z+dz*s,.94*s,.42*s,.94*s)
     }
   }
 }
 
 function books(x,y,z,n) {
   for(let i=0;i<n;i++){
     const c=swatches[(i+lot)%7],h=1.41+.32*((7*i+lot)%4),a=x+i*.59
     box(c,a,y,z,.56,h,1.17);box(milk,a,y+h*.73,z+.59,.47,.11,.06)
     box(wood,a,y+.21,z+.59,.5,.1,.06)
   }
 }
 function jar(x,y,z,c){
   cyl(c,x,y,z,.54,1.23);cyl(wood,x,y+1.23,z,.6,.21)
   box(milk,x,y+.39,z+.52,.71,.48,.09);box(wood,x,y+.58,z+.58,.4,.13,.03)
 }
 const motif=[0,1,2,3,4,1,2,4][lot%8]
 const hands=[]
 const menu=texture(512,480,(c,w,h)=>{
   const rect=(col,x,y,width,height)=>{c.fillStyle=col;c.fillRect(x,y,width,height)}
   const disk=(col,x,y,r)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill()}
   const background=['#16484a','#234c38','#623038','#16365c','#1d5677'][motif]
   rect(background,0,0,w,h)
   c.strokeStyle='#e4c37f';c.lineWidth=5;c.strokeRect(12,12,w-24,h-24)
   c.fillStyle='#fff1bb';c.textAlign='center';c.font='italic bold 58px Georgia'
   if(shop){
    c.font='bold 52px sans-serif';c.fillText(shop.name,w/2,97,442)
    rect('#ffbf67',66,118,380,4)
    c.fillStyle='#ffdc9e';c.font='bold 27px sans-serif';c.fillText('店主　'+shop.ownerName,w/2,175,402)
    c.fillStyle='#fff8db';c.font='bold 37px sans-serif'
    shop.items.forEach((item,i)=>{
     c.fillText(item.name,w/2,250+i*79,395)
     disk('#ffda74',40,235+i*79,5);disk('#ffda74',472,235+i*79,5)
    })
    return
   }
   c.fillText(['Cloud Café','Sun Garden','Book Nook','Clock House','Beacon Inn'][motif],256,91)
   rect('#ffbf67',66,118,380,4)
   if(motif===0){
     c.fillStyle='#fff6cf';c.font='bold 36px sans-serif'
     for(const [i,line] of ['ESPRESSO','LATTE','MOCHA','SUNDAE'].entries()){
       c.fillText(line,248,193+i*69)
       for(let x of [74,422])disk(gold,x,180+i*69,6)
     }
   }else if(motif===1){
     for(const [x,y,r,col] of [[116,267,35,red],[387,288,38,peach],[249,242,53,'#ffd548']]){
       rect(lime,x-6,y,12,420-y)
       for(let a=0;a<10;a++)disk(col,x+Math.sin(.2*pi*a)*r,y+Math.cos(.2*pi*a)*r,r*.56)
       disk(wood,x,y,r*.69);disk(gold,x-7,y-8,r*.19)
       for(let a of [-1,1]){
         c.save();c.translate(x+30*a,y+2.06*r);c.rotate(-a*.53)
         c.fillStyle=leaf;c.beginPath();c.ellipse(0,0,43,14,0,0,2*pi);c.fill();c.restore()
       }
     }
     rect(peach,58,414,390,10)
   }else if(motif===2){
     for(let i=0;i<4;i++){
       const x=[128,85,148,103][i],y=162+i*65,width=[248,306,267,296][i]
       rect([jade,gold,red,'#7ac0ef'][i],x,y,width,59)
       rect(milk,x+23,y+10,width-23,39);rect('#c59250',x+28,y+29,width-32,4)
       rect('#b32831',x+width*.68,y+17,20,65)
     }
   }else if(motif===3){
     for(let i=0;i<26;i++){
       const x=247+Math.sin(4.65*i)*174,y=278+Math.sin(12.79*i)*109
       rect(lit,x-11,y-2,22,4);rect(lit,x-2,y-11,4,22)
     }
     disk(gold,251,285,129);disk(milk,251,285,119)
     for(let i=0;i<12;i++)disk(wood,251+100*Math.sin(i*pi/6),285+100*Math.cos(i*pi/6),7)
     c.strokeStyle=background;c.lineWidth=17;c.lineCap='round'
     c.beginPath();c.moveTo(199,245);c.lineTo(251,285);c.lineTo(318,221);c.stroke()
     disk(red,251,285,13)
   }else{
     disk('#ffb55b',301,272,110)
     for(let i=0;i<6;i++){
       rect(i%2?'#6cd4cd':'#28879a',34,298+22*i,444,22)
       rect(milk,235-i*8,302+22*i,119+i*11,6)
     }
     rect(dark,163,150,7,194)
     for(let y=0;y<157;y++)rect(milk,172,157+y,.62*y,2)
     for(let y=0;y<115;y++)rect(red,157-.62*y,194+y,.62*y,2)
     rect(wood,74,322,213,23);rect(wood,95,345,168,14)
   }
 })
 box(dark,-15.92,8.66,-12.61,8.34,7.79,.7);panel(menu,-15.92,12.55,-12.23,7.92,7.37)
 for(let y of [7.6,11.2,14.8]){
   box(wood,15.93,y,-11.96,8.26,.41,2)
   box(gold,15.93,y+.32,-10.91,8.2,.08,.11)
   for(const a of [12.74,19.1])box(dark,a,y-.65,-12.28,.27,.65,1.38)
 }
 books(12.58,11.61,-11.75,7);plant(18.44,11.61,-11.8,.67)
 for(let i=0;i<5;i++)jar(12.86+i*1.54,8.01,-11.82,swatches[(lot+i)%7])
 plant(13.56,15.22,-11.95,.86,true)
 for(let i=0;i<3;i++)cup(15.81+i*1.47,15.22,-11.87,swatches[i],.7)
 // One miniature installation per venue. No priced merchandise on the posters.
 if(motif===0){
   // Brass espresso machine, pressure gauge, twin cups, coffee bean hopper.
   box(choc,-14.8,3.8,-11,6.5,.42,2.94)
   box(red,-14.8,4.22,-11.84,6.2,2.65,1.14)
   for(const x of [-17.46,-12.16])box(red,x,4.2,-10.89,.72,2.66,2.68)
   box(red,-14.8,6.63,-10.95,6.55,1.23,2.85)
   box(gold,-14.8,7.81,-10.95,6.45,.23,2.83)
   for(let i=0;i<2;i++){
     let x=-15.93+i*2.14
     cup(x,4.22,-10.22,ivory,.82)
     cyl(black,x,6.16,-10.22,.52,.53);box(dark,x+.56,6.22,-9.91,1.32,.24,.24)
     add(cylinder,ivory,x,7.26,-9.48,.39,.09,.39,pi/2)
     add(cylinder,black,x,7.26,-9.38,.13,.12,.13,pi/2)
   }
   cyl(wood,-16,8.05,-10.95,.9,.81);cyl(choc,-16,8.84,-10.95,.97,.26)
 }else if(motif===1){
   const x=-15.27,z=-10.63
   cyl(wood,x,3.8,z,1.72,1.12);cyl(rust,x,4.76,z,1.98,.43)
   cyl(choc,x,5.2,z,1.69,.1);cyl(leaf,x,5.29,z,.24,3.03)
   for(let sign of [-1,1]){
     add(boxG,sign>0?leaf:lime,x+1.52*sign,5.91,z,2.92,.71,.73,0,0,.42*sign)
     add(boxG,sign>0?lime:leaf,x+1.62*sign,5.53,z,.91,.69,.69,0,0,.42*sign)
   }
   for(let j=0;j<12;j++){
     const a=j*pi/6
     add(boxG,j%2?'#ffc528':'#ffda37',x+1.37*Math.sin(a),8.57+1.37*Math.cos(a),z,.81,1.43,.86,0,0,-a)
   }
   add(cylinder,dark,x,8.57,z+.29,1.16,.75,1.16,pi/2)
   for(let i=0;i<7;i++)ball(wood,x+.72*Math.cos(i*pi*2/7),8.57+.72*Math.sin(i*pi*2/7),z+.7,.14)
   ball(gold,x,8.57,z+.72,.21)
 }else if(motif===2){
   box(wood,-14.91,3.8,-10.99,7.17,.34,3.03)
   for(const [i,c] of [red,'#1b848a',gold,pine,'#78445a'].entries()){
     const h=[3.8,5.35,4.46,5.76,4.04][i],x=-17.56+i*1.31
     box(c,x,4.14,-11,1.26,h,2.36)
     box(milk,x,4.14+h,-11,1.04,.14,1.95)
     box(milk,x,4.14+h*.66,-9.79,.83,.72,.08)
     for(let y of [.34,.65,h-.3])box(gold,x,4.14+y,-9.79,1.2,.11,.1)
   }
 }else if(motif===3){
   const x=-14.88,y=7.17,z=-10.72
   box(dark,x,3.8,z,6.69,.36,2.94);box(wood,x,4.16,z,6.28,.48,2.7)
   box(wood,x,4.6,z,4.95,2.62,2.23)
   add(cylinder,wood,x,y,z,2.67,2.22,2.67,pi/2)
   add(cylinder,gold,x,y,z+1.11,2.39,.21,2.39,pi/2)
   add(cylinder,milk,x,y,z+1.23,2.14,.13,2.14,pi/2)
   for(let j=0;j<12;j++){
     const a=j*pi/6
     add(boxG,wood,x+1.81*Math.sin(a),y+1.81*Math.cos(a),z+1.34,.13,.33,.09,0,0,-a)
   }
   for(let i=0;i<2;i++){
     const len=i?1.54:1.13
     group=new T.Group();group.position.set(x,y,z+1.46+.15*i);root.add(group)
     hands.push(group);box(i?red:pine,0,-.19,0,.22,len+.19,.12);group=root
   }
   ball(gold,x,y,z+1.68,.24)
 }else{
   const x=-15.8,z=-10.91
   brick('#388ac1',-14.95,3.8,z,6.96,.49,3)
   for(let i=0;i<5;i++)cyl(i%2?ivory:red,x,4.28+i*.79,z,1.27-i*.091,.79)
   cyl(pine,x,8.2,z,1.25,.28);mat=glow;cyl(lit,x,8.49,z,.79,.97);mat=plastic
   for(let s of [-1,1])box(black,x+s*.72,8.49,z+.33,.15,.98,.15)
   cyl(red,x,9.45,z,1.1,.33);cyl(red,x,9.77,z,.61,.36);ball(gold,x,10.29,z,.19)
   box(wood,x+2.41,4.44,z,2.71,.38,1.34)
   box(dark,x+2.4,4.82,z,.13,2.72,.17)
   for(let i=0;i<4;i++)box(ivory,x+2.61+i*.13,6.9-i*.52,z,.34+i*.26,.56,.25)
   box(red,x+2.06,7.36,z,.77,.38,.24)
 }
 cup(-8.8,3.8,-10.5,accent);cup(-6.2,3.8,-10.2,red)
 plant(-19.48,3.8,-11,.98,true);plant(18.55,3.8,-11,1.15,true)
 const displays=[]
 const rest=matchMedia('(prefers-reduced-motion: reduce)')
 function replica(i,x,y,z){
   const item=shop?.items?.[i]
   if(!item)return false
   const model=StreetArt.kit(item.parts),back=z<0
   const k=Math.min((back?3.32:4.05)/16,(back?4.8:6.2)/model.userData.max)
   model.scale.setScalar(k);model.position.set(x,y+.34,z);root.add(model)
   model.traverse(o=>{o.castShadow=false})
   const r=back?1.76:2.17
   cyl(gold,x,y,z,r,.14);cyl(pine,x,y+.14,z,r*.95,.2)
   displays.push({model,i,id:shop.id,anchor:[x,y+.34+k*model.userData.max*.55,z],r})
   return true
 }
 function exhibit(x,y,z){
   if(decor===0){
     cyl(gold,x,y,z,1.69,.2);cyl(accent,x,y+.2,z,1.14,1.66)
     cyl(milk,x,y+1.84,z,1.32,.16);cyl(wood,x,y+2,z,1.04,.06)
     add(handle,accent,x+1.17,y+1,z,1.85,1.85,1.85)
   }else if(decor===1)plant(x,y,z,1.32,true)
   else{
     for(let n=0;n<3;n++){
       let h=y+n*.65
       box(swatches[n],x,h,z,3.55,.16,2.32,.12*(n-1))
       box(milk,x,h+.16,z,3.33,.38,2.24,.12*(n-1))
       box(swatches[n],x,h+.54,z,3.55,.11,2.32,.12*(n-1))
     }
   }
 }
 if(!replica(2,8.48,3.8,-10.94))exhibit(8.48,3.8,-10.94)
 // A stepped pastry display.
 box(wood,13.48,3.82,-10.94,5.25,.34,2.93)
 box(peach,13.48,4.16,-11.67,5.25,.58,1.34)
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
   const x=11.82+i*1.65,z=-10.22-j*1.35,y=4.16+j*.58
   cyl(wood,x,y,z,.64,.46);cyl(j?ivory:'#f792a1',x,y+.46,z,.65,.21);ball(red,x,y+.86,z,.22)
 }
 // Pendant lamps and their amber halos.
 const halo=texture(128,128,(ctx)=>{
   const g=ctx.createRadialGradient(64,64,0,64,64,64)
   g.addColorStop(0,'rgba(255,209,109,.46)');g.addColorStop(1,'rgba(255,167,42,0)')
   ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 })
 const shadeTexture=texture(128,128,ctx=>{
   const g=ctx.createRadialGradient(64,64,0,64,64,64)
   g.addColorStop(0,'rgba(35,14,29,.62)');g.addColorStop(.56,'rgba(45,12,13,.31)');g.addColorStop(1,'rgba(55,13,15,0)')
   ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 })
 const shadeMat=save(new T.MeshBasicMaterial({map:shadeTexture,transparent:true,depthWrite:false}))
 const floorShade=save(new T.PlaneGeometry(1,1))
 function shade(x,y,z,w,d){
   const old=mat;mat=shadeMat
   add(floorShade,ivory,x,y,z,w,d,1,-pi/2)
   mat=old
 }
 for(let x of [-14,0,14])shade(x,.025,-9.15,20,4.81)
 const haloMat=save(new T.SpriteMaterial({map:halo,depthWrite:false,blending:T.AdditiveBlending}))
 function lamp(x,y,z){
   cyl(choc,x,y+1,z,.085,19.7-y);cyl(gold,x,y+.95,z,.32,.76)
   cyl(pine,x,y+.49,z,.78,.64);cyl(accent,x,y+.18,z,1.38,.4)
   cyl(gold,x,y,z,1.46,.22)
   mat=glow;ball(lit,x,y-.12,z,.79);mat=plastic
   const spr=new T.Sprite(haloMat);spr.position.set(x,y-.35,z+.18);spr.scale.setScalar(5.5);root.add(spr)
   light(0xffb04c,x,y-2.2,z,night?65:dusk?38:25,18)
 }
 for(let s of [-1,1]){
   brick(wood,s*15.48,19.55,-8.3,1,1,9)
   box(gold,s*15.48,19.35,-8.31,1.13,.22,9)
   box(wood,s*12,19.55,-4.34,8,1,1)
   box(wood,s*13.04,19.55,-8.76,5.9,1,1)
   lamp(s*10.73,13.42,-8.71);lamp(s*8.65,16.55,-4.32)
   light(0xffb05e,s*11.4,6,4,night?22:dusk?13:6,13)
   mat=glow
   box(lit,s*10,2.84,-9.08,20,.08,.13)
   mat=plastic
 }
 // Seating groups. Seat and tabletop heights follow the scale of the avatar.
 function rug(x,z,w,d){
   box(pine,x,.004,z,w,.043,d)
   box(milk,x,.048,z,w-.48,.024,d-.48)
   box(accent,x,.075,z,w-.76,.022,d-.76)
   for(let k of [-1,1])for(let m of [-1,1])box(gold,x+k*(w/2-1),.102,z+m*(d/2-1),.8,.03,.8,pi/4)
 }
 function sofa(x,z,flip=1){
   solid(x,z,10,4,3.95);shade(x,.137,z,14,6.5)
   for(let a of [-4,4])for(let b of [-1.43,1.43])cyl(wood,x+a,.1,z+b,.37,.6)
   box(wood,x,.63,z,10,.41,4);box(pine,x,1,z-1.54*flip,10,2.91,1.2)
   for(let a of [-1,1]){
     box(accent,x+a*2.16,1,z+.32*flip,4.22,.96,3.16)
     brick(pine,x+a*4.49,1,z,1,1.92,4)
     box(accent,x+a*2.14,2,z-1.21*flip,4.22,2,.9)
     add(boxG,a<0?peach:milk,x+a*3.15,2.82,z-.19*flip,1.75,1.73,.77,-.25*flip,0,a*.18)
   }
 }
 function chair(x,z,c){
   solid(x,z,2.9,2.9,2.1);shade(x,.14,z,4.65,4.65)
   cyl(wood,x,.1,z,1.08,.36);cyl(dark,x,.46,z,.41,.99)
   cyl(gold,x,1.4,z,1.34,.22);cyl(c,x,1.62,z,1.43,.48)
 }
 function table(x,z,w,d,round=false,show=false){
   solid(x,z,w,d,2.54);shade(x,.14,z,w+2,d+2)
   cyl(dark,x,.11,z,1.47,.28);cyl(gold,x,.38,z,.47,1.76)
   if(round){cyl(wood,x,2.09,z,w/2,.32);cyl(milk,x,2.41,z,w/2,.12)}
   else{
     box(wood,x,2.09,z,w,.35,d)
     for(let i=0;i<3;i++)box(i===1?'#efbc72':'#efac5b',x,2.44,z+d*(i-1)/3,w-.12,.12,d/3-.04)
   }
   if((show||z===7)&&replica(x<0?0:1,x,2.56,z))return
   if(show)exhibit(x,2.56,z)
   else{cup(x-.88,2.56,z,red,.68);cup(x+.88,2.56,z,'#42b7b0',.68)}
 }
 for(const s of [-1,1]){
   const x=12*s
   if(layout===0 && s===-1){
     rug(x,2,13,12);sofa(x,-1.6);table(x,4,6,3.4,false,true)
   }else if(layout===2){
     rug(x,2,13,13);table(x,2,4.7,11,false,true)
     for(let i of [-1,1])for(let z of [-1.4,5.5])chair(x+i*4.32,z,i>0?accent:rust)
     for(let z of [-1.64,5.64])cup(x,2.56,z,milk,.84)
   }else{
     for(let j=0;j<2;j++){
       const z=j?7:-2.1
       table(x,z,4.69,4.69,true,j===1&&s===1)
       for(let side of [-1,1])chair(x+side*4.18,z,j?rust:accent)
     }
   }
   plant(18.69*s,.02,-6.52,1.7,true);solid(18.69*s,-6.52,3.42,3.42,5)
   plant(18.66*s,.02,10.83,1.35);solid(18.66*s,10.83,2.74,2.74,4.7)
 }
 for(const {group,geo,mat,items} of batches.values()){
   const mesh=new T.InstancedMesh(geo,mat,items.length)
   mesh.castShadow=mesh.receiveShadow=mat===plastic
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
   group.add(mesh)
 }
 batches.clear()
 return {solids,displays,tick(seconds,immersive=false,camera){
   for(const {model,i} of displays)model.rotation.y=rest.matches?.14:.23*Math.sin(seconds*.41+i*.72)

   diorama.visible=!immersive
   if(immersive){
     if(!panorama)panorama=makePanorama()
     panorama.outer.visible=true
     panorama.update(seconds,camera)
   }else if(panorama)panorama.outer.visible=false
   hands.forEach((o,i)=>{o.rotation.z=(i?-1.03:1.05)-seconds*pi/(i?17:204)})
   floats.forEach(([o,y],i)=>o.position.y=y+.21*Math.sin(.76*seconds+i*2))
 },dispose(){
   root.removeFromParent()
   root.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
   for(const l of shadowLights)l.shadow.dispose()
   for(const o of owned)o.dispose()
   scene.background=prevBg;scene.fog=prevFog
 }}
}
})()
