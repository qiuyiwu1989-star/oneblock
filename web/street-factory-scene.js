// Original toy gantry. One model per displayed bin, with the body's aspect
// ratio, family and studs from the selected kit. No external textures.
;(function(){
'use strict'
const F=StreetFactoryCore
const {clamp,mouth,rim,deck}=F
const blue='#1455ab',ink='#193755',night='#122945',teal='#049f91',mint='#4bd7b2',fog='#b7dedd',sea='#9bbec9',steel='#6c93ad',ivory='#fcfcf2',gold='#ffb225',sun='#ffda61',carrot='#ef702d',coral='#fc594f'
const swatch=p=>LIB.e.colors[p.color].hex
const mix=(a,b,x)=>a+(b-a)*x
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const pad=n=>String(n).padStart(2,'0')
const pi=Math.PI
// The miniature sample carton illustrates this same model. Use only the
// local model preview and sanitized title, never an order or uploaded photo.
function printCarton(c,info){
 const {name,preview,plan}=info,ctx=c.getContext('2d')
 const base=ctx.createLinearGradient(0,0,440,638)
 base.addColorStop(0,'#225b99');base.addColorStop(1,'#103f54')
 ctx.fillStyle=base;ctx.fillRect(0,0,1024,648)
 const circle=(x,y,r,color)=>{
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*pi);ctx.fill()
 }
 for(let x=0;x<550;x+=53)for(let y=0;y<660;y+=53)circle(x,y,3,'#ffffff33')
 circle(838,351,430,'#28bfa7');circle(861,347,419,'#edfce9')
 circle(853,325,387,'#c2eafb');circle(786,683,310,'#a4e1c1')
 for(const [x,y,r] of [[572,162,15],[608,157,24],[647,166,12],[952,68,18],[906,67,26],[879,85,12]]){
   circle(x,y,r,'#fff')
 }
 ctx.textBaseline='middle'
 function text(t,x,y,s,color,w=380){
   ctx.font='900 '+s+'px system-ui,sans-serif';ctx.fillStyle=color;ctx.fillText(t,x,y,w)
 }
 circle(85,84,39,gold)
 for(const i of [-12,12])for(const j of [-12,12])circle(85+i,84+j,7,'#fffbca')
 text('街区工坊',145,84,46,'#fff')
 const chars=Array.from(name)
 const first=chars.slice(0,5).join(''),second=chars.slice(5,10).join('')+(chars.length>10?'…':'')
 text(first,47,second?227:278,86,sun,364)
 if(second)text(second,47,329,86,sun,364)
 text(plan.parts.length+' 件 · '+plan.bags.length+' 袋',52,454,48,'#fefefe',347)
 ctx.fillStyle='#ffdf68';ctx.fillRect(0,534,313,76)
 text('模拟样盒',49,573,43,ink)
 if(preview){
   ctx.save()
   ctx.shadowOffsetY=23;ctx.shadowBlur=21;ctx.shadowColor='#164f6533'
   ctx.drawImage(preview,407,9,610,610);ctx.restore()
 }else text('16 × 16',547,322,82,ink)
}
function machine(canvas){
 const T=THREE
 const render=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})
 const gl=render.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 const slow=debug&&/SwiftShader|Software Rasterizer|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 render.outputColorSpace=T.SRGBColorSpace
 render.setClearColor(0x000000,0)
 render.shadowMap.enabled=true;render.shadowMap.type=slow?T.PCFShadowMap:T.PCFSoftShadowMap
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.2,130)
 const light=new T.DirectionalLight(0xfff4df,2.38)
 light.position.set(-9,21,13);light.castShadow=true;light.shadow.mapSize.setScalar(slow?512:1024)
 Object.assign(light.shadow.camera,{left:-14,right:14,top:12,bottom:-12,near:1,far:60})
 light.shadow.bias=-.00023;light.shadow.normalBias=.016
 const back=new T.DirectionalLight(0xd7f2ff,1.18)
 back.position.set(7,11,-14)
 scene.add(light,back,new T.HemisphereLight(0xfffdf3,0xdcefff,1.74))
 const mat=new T.MeshPhongMaterial({color:0xffffff,shininess:39,specular:0x1b1b1b})
 const plastic=new T.MeshPhongMaterial({color:0xffffff,shininess:32,specular:0x191713,side:T.DoubleSide,vertexColors:true})
 const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,16),roll=cylinder.clone().rotateX(pi/2)
 const pin=new T.CylinderGeometry(.278,.295,1,10,1,false)
 // A little chamfer catches light on toy housings. Keep the tiny striped
 // details as plain boxes and batch all equal shapes.
 const round=new T.BoxGeometry(1,1,1,3,3,3)
 for(let i=0;i<round.attributes.position.count;i++){
   const pos=round.attributes.position
   const p=[pos.getX(i),pos.getY(i),pos.getZ(i)]
   const normal=new T.Vector3(...p.map(a=>Math.abs(a)<.4?0:Math.sign(a))).normalize()
   round.attributes.normal.setXYZ(i,normal.x,normal.y,normal.z)
   const half=.411
   pos.setXYZ(i,...p.map((a,k)=>Math.sign(a)*half+normal.getComponent(k)*(.5-half)))
 }
 const ground=new T.Mesh(new T.PlaneGeometry(55,48),new T.ShadowMaterial({opacity:.16,color:0x1a456c}))
 ground.rotation.x=-pi/2;ground.position.y=-.72;ground.receiveShadow=true;scene.add(ground)
 const tmp=new T.Object3D(),clr=new T.Color()
 function batch(geom,n,shadow=true){
   const mesh=new T.InstancedMesh(geom,mat,n)
   mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=shadow;mesh.receiveShadow=true
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   scene.add(mesh)
   function set(c,x,y,z,w,h,d,rotation=0,yaw=0){
     const i=mesh.count++
     tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,yaw,rotation);tmp.updateMatrix()
     mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,clr.set(c))
   }
   set.clear=()=>{mesh.count=0}
   set.bake=()=>{mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
   set.mesh=mesh
   return set
 }
 const box=batch(cube,370),soft=batch(round,90),rod=batch(cylinder,66),wheel=batch(roll,42)
 const chassis=batch(cube,75),shell=batch(round,50),axle=batch(cylinder,15),lamp=batch(roll,24)
 const bins=batch(round,12),dots=batch(pin,12*256,false),load=batch(round,1),studs=batch(pin,256,false)
 const packed=batch(round,12),packedStuds=batch(pin,12*256,false)
 const textures=[]
 function card(parent,x,y,z,w,h,top=false,aspect=4){
   const c=document.createElement('canvas');c.width=384;c.height=Math.round(384/aspect)
   const ctx=c.getContext('2d'),map=new T.CanvasTexture(c)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(render.capabilities.getMaxAnisotropy(),4);textures.push(map)
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
   mesh.position.set(x,y,z);if(top)mesh.rotation.x=-pi/2
   parent.add(mesh)
   let key=''
   return (text,color=ink,bg='')=>{
     if(text+color+bg===key)return
     key=text+color+bg
     ctx.clearRect(0,0,c.width,c.height)
     if(bg){
       ctx.beginPath();ctx.fillStyle=bg
       if(ctx.roundRect)ctx.roundRect(0,0,c.width,c.height,Math.min(c.height*.32,56))
       else ctx.rect(0,0,c.width,c.height)
       ctx.fill()
     }
     ctx.font='900 '+(c.height*.8)+'px system-ui, sans-serif';ctx.fillStyle=color
     ctx.textBaseline='middle';ctx.textAlign='center'
     ctx.fillText(text,c.width*.5,c.height*.507,c.width*.89)
     map.needsUpdate=true
   }
 }
 // Mint service island. The open ring around each cell is kept empty so
 // players can follow the chosen part up from the tray.
 for(const x of [-8.64,8.64])for(const z of [-3.49,3.49]){
   rod(ink,x,-.43,z,1.05,.56,1.05)
   rod(steel,x,-.285,z,1.16,.14,1.16)
 }
 soft(ink,0,-.02,0,20.4,.61,10.29)
 soft(teal,0,.3,0,20.72,.65,10.53)
 soft(mint,0,.54,0,20.77,.31,10.56)
 soft(ivory,0,.74,-.05,20.51,.28,10.27)
 soft(ink,-4.205,.9,0,9.83,.24,7.92)
 for(let i=0;i<12;i++){
   const {x,z}=F.slot(i)
   box('#94b9ce',x,1.016,z,2.24,.025,2.32)
   for(const s of [-1,1]){
     box('#9ebbc9',x+s*1.111,1.108,z,.07,.177,2.32)
     box('#edf3f8',x,1.106,z+s*1.13,2.245,.18,.107)
   }
 }
 // Two side bumpers and tray registration lamps.
 for(let j=0;j<3;j++){
   const z=F.slot(j*4).z
   soft(steel,-9.56,.948,z,.56,.14,2.22)
   for(let i=0;i<3;i++)box(ivory,-9.56,1.026,z+(i-1)*.33,.33,.04,.117)
 }
 for(let i=0;i<4;i++)soft(blue,F.slot(i).x,.962,4.27,1.14,.15,.21)
 card(scene,-4.21,.335,5.273,4.84,.51,false,9.5)('P I C K   /   1 2',ivory)
 for(let i=0;i<3;i++)wheel([sun,coral,mint][i],-8.53+.44*i,.33,5.267,.285,.285,.124)
 for(let i=0;i<9;i++)box(ink,2.84+i*.227,.352,5.27,.09,.317,.055,-.23)
 soft(ink,7.44,.323,5.265,2.28,.37,.125)
 for(let i=0;i<4;i++)wheel(i?mint:sun,6.85+i*.39,.32,5.343,.19,.19,.075)
 // Packing conveyor, rollers and a small tape spool.
 soft(ink,5.47,.934,.25,8.74,.195,3.89)
 for(let i=0;i<19;i++)wheel(i%2?'#a1bcc8':'#c6dce4',1.61+i*.426,1.016,.25,.39,.39,3.54)
 for(const s of [-1,1]){
   soft(steel,5.44,1.1,.25+s*1.845,8.6,.27,.211)
   box(mint,5.44,1.248,.25+s*1.845,8.33,.058,.158)
   for(const x of [1.52,9.31])rod(ink,x,1.245,.25+s*1.845,.18,.07,.18)
 }
 for(let i=0;i<6;i++){
   const x=2.05+i*1.21
   // Direction arrows are cut from two diagonal strips, on a white fascia.
   for(const s of [-1,1])box(teal,x,.899,2.904+s*.102,.42,.04,.165,0,s*.62)
 }
 soft(fog,8.08,1.04,3.52,2.93,.3,1.85)
 for(let i=0;i<3;i++){
   const x=7.21+.89*i
   rod(ink,x,1.23,3.52,.76,.154,.76);rod([coral,gold,mint][i],x,1.38,3.52,.654,.22,.654)
   rod(ivory,x,1.5,3.52,.27,.038,.27)
 }
 soft(steel,7.62,1.08,-2.83,3.53,.56,1.33)
 for(let i=0;i<7;i++)box(ink,6.47+i*.36,1.38,-2.82,.15,.12,.8)
 card(scene,3.64,.903,4.09,3.73,.78,true,5.7)('P A C K',ink)
 // Rear gantry. The front side is clear to keep the whole route visible.
 for(const s of [-1,1]){
   const x=s*9.41
   soft(ink,x,1.19,-4.38,1.09,.68,1.072)
   box(teal,x,3.67,-4.38,.61,4.79,.58)
   box(ivory,x-s*.26,3.78,-4.065,.13,4.2,.083)
   for(let j=0;j<3;j++)box(gold,x,1.9+j*.26,-4.072,.55,.128,.068)
   soft(blue,x,6.01,-4.38,1.19,1.43,1.15)
   for(const v of [-.26,.26])wheel(ivory,x,6+v,-3.803,.175,.175,.083)
   rod(ivory,x,6.82,-4.38,.73,.23,.73)
   rod(mint,x,7.061,-4.38,.61,.35,.61)
 }
 box(ink,0,6,-4.37,18.98,.77,.67)
 box(steel,0,6.36,-4.37,18.93,.192,.9)
 box(mint,0,5.72,-4.011,18.37,.073,.045)
 for(let i=0;i<48;i++)box(fog,-8.509+.361*i,6.09,-4.029,.079,i%5?.114:.208,.042)
 for(const s of [-1,1])rod(ink,9.7,.978,s*2.89,.2,.12,.2)
 // A small step marker above the outfeed.
 box(ink,6.75,6.361,-4.02,3.45,.889,.28)
 const marker=card(scene,6.75,6.36,-3.867,3.34,.745,false,4.46)
 for(const b of [box,soft,rod,wheel])b.bake()
 // A folded paper pouch with an opening that narrows as it seals. Its
 // bottom, lower folds and front label remain fixed during the motion.
 function pouch(){
   const group=new T.Group();scene.add(group)
   const geom=new T.BufferGeometry(),positions=[],colors=[],indices=[]
   const folds=[[0,1.28,1.05],[.2,1.523,1.244],[.48,1.57,1.327],[1.09,1.598,1.339],[1.67,1.667,1.34],[1.746,1.667,1.382],[1.832,1.712,1.401]]
   const label=card(group,0,.735,1.356,2.12,.883,false,2.4)
   const shades=['#dc8b2b','#fdbd3e','#ffe594','#fff1cb',carrot,gold]
   for(let i=0;i<folds.length-1;i++)for(let k=0;k<4;k++){
     const o=positions.length/3
     indices.push(o,o+1,o+2,o,o+2,o+3)
     for(let j=0;j<4;j++){positions.push(0,0,0);colors.push(...clr.set(shades[i]).toArray())}
   }
   geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(indices)
   const mesh=new T.Mesh(geom,plastic)
   mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
   const inside=new T.Mesh(cube,new T.MeshPhongMaterial({color:'#a65422'}))
   inside.position.y=.398;inside.scale.set(3.09,.183,2.61);group.add(inside)
   let last=-1
   return (x,step,closing,size=1)=>{
     group.visible=step>0&&size>.02
     if(!group.visible)return
     group.position.set(x,1.21,mouth.z)
     group.scale.setScalar(size)
     label((closing>.74?'✓ ':'')+pad(step),ivory,closing>.74?teal:ink)
     if(last===closing)return
     last=closing
     const sides=[[-1,1],[1,1],[1,-1],[-1,-1]]
     const pos=geom.attributes.position
     let n=0
     for(let i=0;i<folds.length-1;i++)for(let k=0;k<4;k++){
       for(let q=0;q<4;q++){
         const [y,w,d]=folds[i+(q>=2?1:0)]
         const [a,b]=sides[(k+Number(q===1||q===2))%4]
         const u=y>1.5?closing:0
         pos.setXYZ(n++,a*(w+.04*u),y,b*mix(d,.072,u))
       }
     }
     pos.needsUpdate=true;geom.computeVertexNormals()
   }
 }
 const current=pouch(),previous=pouch()
 const carton=new T.Group();scene.add(carton)
 const cover=document.createElement('canvas');cover.width=1024;cover.height=648
 const map=new T.CanvasTexture(cover);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;textures.push(map)
 const front=new T.Mesh(new T.PlaneGeometry(8.531,5.396),new T.MeshBasicMaterial({map}))
 front.position.z=1.13;carton.add(front)
 const shellBox=new T.Mesh(cube,new T.MeshPhongMaterial({color:'#1d5ca0'}))
 shellBox.scale.set(8.49,5.35,2.239);shellBox.castShadow=shellBox.receiveShadow=true;carton.add(shellBox)
 const band=new T.Mesh(cube,new T.MeshPhongMaterial({color:sun}))
 band.scale.set(.53,5.363,2.246);band.position.x=-3.57;carton.add(band)
 carton.rotation.x=-.236;carton.rotation.y=-.08
 carton.position.set(-4.19,4.231,0)
 let info=null,printed=null,model=null,modelImage=null
 function configure(value){info=value}
 // A single end-of-run render keeps the saved box art crisp without drawing
 // the full building on every toy frame. Fit the actual part extents, so
 // tall towers and off-centre models also stay inside the printed panel.
 function photograph(plan){
   if(!window.StreetArt?.kit)return null
   const A=window.StreetArt,kit=A.kit(plan.parts),room=new T.Scene(),height=kit.userData.max
   const tile=768,buffer=new T.WebGLRenderTarget(tile,tile,{samples:slow?0:4,colorSpace:T.SRGBColorSpace})
   const paint=mat.clone(),key=new T.DirectionalLight(0xfff3df,2.09)
   const geometries=[]
   try{
     // Do not let this short-lived renderer own the street's shared geometry.
     for(const part of kit.children){
       part.geometry=part.geometry.clone();geometries.push(part.geometry);part.material=paint
     }
     key.position.set(-25,height+32,30);key.castShadow=true
     key.target.position.y=height*.5
     const radius=Math.max(13,height*.53)
     Object.assign(key.shadow.camera,{top:radius,bottom:-radius,left:-radius,right:radius,near:.3,far:138})
     key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.019;key.shadow.bias=-.00022
     const fill=new T.DirectionalLight(0xc2e7ff,.87);fill.position.set(14,8,-19)
     room.add(kit,key,key.target,fill,new T.HemisphereLight(0xfffff4,0xe4f5ff,1.7))
     const camera=new T.OrthographicCamera(-1,1,1,-1,.1,160)
     camera.position.set(22,height/2+29,55);camera.lookAt(0,height/2,0);camera.updateMatrixWorld()
     const bounds=new T.Box3(),v=new T.Vector3()
     for(const p of plan.parts){
       const [w,d]=B.footprint(p),t=B.types[p.id]
       for(const x of [p.x,p.x+w])for(const z of [p.z,p.z+d])for(const y of [p.y*.4,(p.y+t.plates)*.4+Number(t.family!=='Tile')*.213]){
         bounds.expandByPoint(v.set(x-8,y,z-8).applyMatrix4(camera.matrixWorldInverse))
       }
     }
     const mid=bounds.getCenter(new T.Vector3()),span=bounds.getSize(v),half=Math.max(span.x,span.y)*.56
     camera.left=mid.x-half;camera.right=mid.x+half;camera.bottom=mid.y-half;camera.top=mid.y+half;camera.updateProjectionMatrix()
     const image=document.createElement('canvas');image.width=image.height=tile
     const ctx=image.getContext('2d'),pixels=new Uint8Array(tile*tile*4),picture=ctx.createImageData(tile,tile)
     render.setRenderTarget(buffer);render.render(room,camera)
     render.readRenderTargetPixels(buffer,0,0,tile,tile,pixels)
     for(let i=0;i<tile;i++)picture.data.set(pixels.subarray(i*tile*4,(i+1)*tile*4),(tile-1-i)*tile*4)
     ctx.putImageData(picture,0,0)
     return image
   }finally{
     render.setRenderTarget(null);buffer.dispose();key.shadow.dispose();paint.dispose()
     A.dispose(kit);for(const g of geometries)g.dispose()
   }
 }
 function print(c,design){
   if(model!==design.plan){
     model=design.plan;modelImage=null
     try{modelImage=photograph(model)}catch{}
   }
   printCarton(c,modelImage?{...design,preview:modelImage}:design)
 }
 function robot(f,short){
   for(const b of [chassis,shell,axle,lamp])b.clear()
   const {x,y,z,src,job,closed,jaw}=f,sh=job.part.shape
   const active=short?coral:f.finished?mint:gold
   // Sliding carriage on the back rail, with a cantilever that follows depth.
   const mid=(z-4.33)*.5,l=z+4.34
   shell(blue,x,6.1,-4.326,1.76,1.35,1.336)
   for(const s of [-1,1]){
     lamp(steel,x+s*.59,6.219,-3.688,.37,.37,.196)
     chassis(steel,x+s*.263,6.05,mid,.216,.47,l)
     chassis(ivory,x+s*.263,6.283,mid,.144,.09,l)
   }
   chassis(ink,x,5.941,mid,.32,.27,l)
   shell(gold,x,6.109,-3.52,1.17,.826,.502)
   // Gripping pads open front-to-back, adapting to each type's narrow axis.
   const top=5.336
   axle(steel,x,(top+y)/2,z,.319,Math.max(.05,top-y),.319)
   axle(ink,x,(2*top+y)/3,z,.457,Math.max(.052,(top-y)*.655),.457)
   axle(gold,x,y+.207,z,.452,.119,.452)
   const reach=Math.min(.573,sh.height+sh.pin+.044)
   chassis(ink,x,y+.12,z,.465,.139,2*jaw+.16)
   for(const s of [-1,1]){
     const at=z+s*jaw
     shell(steel,x,y+.07-reach*.5,at,.374,reach+.209,.143)
     shell(carrot,x,y+.052-reach*.73,at,.457,.227,.148)
     shell(ink,x,y+.014-reach*.73,at-s*.043,.359,.146,.119)
   }
   // Friendly face, cheek lights, eyes and beacon.
   shell(ink,x,5.348,z,1.236,.195,1.19)
   shell(carrot,x,5.57,z,1.732,.411,1.334)
   shell(gold,x,6.012,z,1.95,1.301,1.504)
   shell(sun,x,6.478,z,1.977,.334,1.524)
   shell(ivory,x,6.017,z+.72,1.827,1.134,.325)
   shell(night,x,6.046,z+.87,1.581,.876,.222)
   const blink=short?.471:f.finished?.08:closed>.9?.26:.323
   for(const s of [-1,1]){
     shell(blue,x+s*1.023,6.018,z,.324,.739,.579)
     shell(fog,x+s*1.123,6.03,z,.18,.438,.37)
     shell(short?sun:'#7affdf',x+s*.346,6.104,z+.997,.149,blink,.064,f.finished?s*.54:0)
     shell(coral,x+s*.574,5.923,z+.997,.164,.079,.046)
     chassis('#98f6d5',x+s*.053,5.91,z+.997,.136,.049,.028,s*.41)
   }
   axle(ink,x,6.713,z,.738,.211,.738)
   axle(active,x,6.924,z,.565,.315,.565)
   axle(ivory,x,7.079,z,.373,.052,.373)
   if(!f.finished){
     for(const s of [-1,1]){
       chassis(active,src.x+s*1.09,1.209,src.z,.106,.086,2.294)
       chassis(active,src.x,1.209,src.z+s*1.116,2.218,.086,.12)
     }
     if(short){
       for(const s of [-1,1])chassis(coral,src.x,1.049,src.z,1.402,.039,.211,0,s*pi/4)
     }
   }
   for(const b of [chassis,shell,axle,lamp])b.bake()
 }
 function brick(body,pins,p,x,y,z,k=1){
   const {width,depth,height,w,d,scale,pin}=p.shape,c=swatch(p)
   body(c,x,y+height*k/2,z,width*k,height*k,depth*k)
   if(pin)for(let a=0;a<w;a++)for(let b=0;b<d;b++){
     pins(c,x+(a+.5-w/2)*scale*k,y+(height+pin/2)*k,z+(b+.5-d/2)*scale*k,scale*k,pin*k,scale*k)
   }
 }
 // Retain a miniature of each deposited piece in the open pouch. These
 // illustrative pockets show the counts, not a packing-volume prediction.
 function pockets(bag){
   const n=bag.qty,cols=n>1?2:1,rows=n>2?2:1,h=Array(cols*rows).fill(1.705)
   return bag.rows.flatMap(row=>Array(row.qty).fill(row.part)).map((part,i)=>{
     const slot=i%h.length,s=part.shape,upper=s.height+s.pin
     const k=Math.min(1,2.92/cols/s.width,2.47/rows/s.depth,.97/Math.ceil(n/h.length)/upper)
     const x=cols===1?0:slot%2?.742:-.742,z=rows===1?0:slot<2?-.624:.624,y=h[slot]
     h[slot]+=upper*k+.017
     return {part,x,y,z,k}
   })
 }
 let pouchKey,pocketRows,pocketCount
 function deposit(f,shift){
   const {bag}=f
   if(pouchKey!==bag){pouchKey=bag;pocketCount=-1;pocketRows=pockets(bag)}
   const n=f.done-bag.first
   if(n!==pocketCount){
     packed.clear();packedStuds.clear();pocketCount=n
     for(let i=0;i<n;i++){
       const p=pocketRows[i]
       brick(packed,packedStuds,p.part,p.x,p.y,p.z,p.k)
     }
     packed.bake();packedStuds.bake()
   }
   for(const b of [packed,packedStuds]){
     b.mesh.visible=f.sealing<.286&&!!n
     b.mesh.position.set(mix(mouth.x,7.4,shift),0,mouth.z)
   }
 }
 let binKey=null,active=null
 function tray(f,short){
   const {job,bag}=f
   const key=job.index
   if(binKey!==job){
     binKey=job
     bins.clear();dots.clear()
     for(const [i,p] of bag.bins.entries()){
       if(!p||i===job.cell||p.uses.at(-1)<key)continue
       const v=F.slot(i)
       brick(bins,dots,p,v.x,deck,v.z)
     }
     bins.bake();dots.bake()
   }
   if(active!==job.part){
     load.clear();studs.clear();active=job.part
     brick(load,studs,job.part,0,0,0)
     load.bake();studs.bake()
   }
   for(const b of [load,studs]){
     b.mesh.visible=!short&&!!f.piece
     if(!b.mesh.visible)continue
     const p=pocketRows[f.job.index-f.bag.first]
     const t=ease((f.u-F.drop-.06)/(F.land-F.drop-.06))
     b.mesh.position.set(f.piece.x+p.x*t,mix(f.piece.y,p.y,t),f.piece.z+p.z*t)
     b.mesh.scale.setScalar(mix(1,p.k,t))
   }
 }
 const bounds=[]
 for(const x of [-10.43,10.43])for(const z of [-5.31,5.31])for(const y of [-.67,1.08])bounds.push(new T.Vector3(x,y,z))
 for(const x of [-9.97,9.97])bounds.push(new T.Vector3(x,7.3,-4.91))
 for(const x of [-8.97,4.49])for(const z of [-3.28,3.47])bounds.push(new T.Vector3(x,7.16,z))
 let width=1,height=1
 function size(w,h){
   width=w;height=h
   const scale=Math.min(devicePixelRatio||1,slow?1.1:1.75,Math.sqrt((slow?446000:1048576)/(w*h)))
   render.setPixelRatio(scale);render.setSize(w,h,false)
 }
 function camera(yaw,pitch){
   const r=42*Math.cos(pitch)
   cam.position.set(Math.sin(yaw)*r,42*Math.sin(pitch),Math.cos(yaw)*r)
   cam.lookAt(0,0,0);cam.updateMatrixWorld(true)
   const corners=bounds.map(v=>v.clone().applyMatrix4(cam.matrixWorldInverse))
   const fit=k=>{
     const points=corners.map(v=>v[k]),min=Math.min(...points),max=Math.max(...points)
     return {span:max-min,mid:(min+max)/2}
   }
   const a=fit('x'),b=fit('y'),u=Math.max(a.span/width,b.span/height)*1.067
   cam.left=a.mid-width*u/2;cam.right=a.mid+width*u/2
   cam.top=b.mid+height*u/2;cam.bottom=b.mid-height*u/2;cam.updateProjectionMatrix()
 }
 function draw(f,short){
   carton.visible=!!(f.finished&&info)
   if(carton.visible&&printed!==info){
     print(cover,info);map.needsUpdate=true;printed=info
   }
   const i=f.bag.step,latch=ease(f.sealing*2.6),shift=ease((f.sealing-.43)/.56)
   deposit(f,shift);tray(f,short);robot(f,short)
   current(mix(mouth.x,7.4,shift),i,latch)
   previous(7.4+2.32*shift,i-1,1,1-ease(shift*1.14))
   marker(short?'!  '+f.src.label:f.finished?'✓  KIT':'BAG  '+pad(i),short?sun:ivory)
   render.render(scene,cam)
 }
 function dispose(){
   const materials=new Set(),geometry=new Set()
   scene.traverse(m=>{
     if(m.isInstancedMesh)m.dispose()
     if(m.material)materials.add(m.material)
     if(m.geometry)geometry.add(m.geometry)
   })
   for(const m of materials)m.dispose()
   for(const g of geometry)g.dispose()
   for(const map of textures)map.dispose()
   light.shadow.dispose();render.dispose();render.forceContextLoss()
 }
 return {size,camera,draw,dispose,configure,print}
}
// A flat, legible diagram remains available on devices without another
// WebGL context. The same jobs, transitions and exercise are still used.
function diagram(canvas){
 const c=canvas.getContext('2d')
 let width=1,height=1
 function size(w,h){
   width=w;height=h
   const px=Math.min(2,devicePixelRatio||1)
   canvas.width=Math.round(w*px);canvas.height=Math.round(h*px)
   c.setTransform(px,0,0,px,0,0)
 }
 function draw(f,short){
   c.clearRect(0,0,width,height)
   c.save()
   const r=Math.min(width/22,height/12)
   c.translate(width*.5,height*.5);c.scale(r,r)
   function box(x,z,w,d,col,radius=.15){
     c.beginPath();if(c.roundRect)c.roundRect(x-w/2,z-d/2,w,d,radius)
     else c.rect(x-w/2,z-d/2,w,d)
     c.fillStyle=col;c.fill()
   }
   function mark(x,z,s,col=ivory){
     c.font='bold 0.66px sans-serif';c.fillStyle=col;c.textAlign='center';c.textBaseline='middle'
     c.fillText(s,x,z)
   }
   function bit(p,x,z){
     const {width,depth,scale,pin,w,d}=p.shape
     box(x,z,width,depth,swatch(p),.074)
     if(pin)for(let i=0;i<w;i++)for(let j=0;j<d;j++){
       c.beginPath();c.arc(x+(i+.5-w/2)*scale,z+(j+.5-d/2)*scale,.272*scale,0,2*pi)
       c.fillStyle='#ffffff6b';c.fill()
     }
   }
   box(0,.15,20.68,10.26,teal,.6);box(0,0,20.68,10.06,ivory,.6)
   box(-4.2,0,9.77,7.73,ink,.32)
   f.bag.bins.forEach((p,i)=>{
     const v=F.slot(i),active=i===f.job.cell
     box(v.x,v.z,2.23,2.3,active?(short?coral:gold):fog)
     if(p&&!active&&p.uses.at(-1)>=f.job.index)bit(p,v.x,v.z)
   })
   box(5.51,.26,8.62,4.46,sea,.34)
   for(let i=0;i<14;i++)box(1.7+i*.589,.26,.5,4.11,steel)
   const x=mix(mouth.x,7.4,ease((f.sealing-.43)/.56))
   box(x,mouth.z,3.68,3.52,gold,.33)
   box(x,mouth.z,3.26,3.14,f.sealing>.42?teal:ink,.33)
   mark(x,mouth.z,(f.sealing>.42?'✓ ':'')+pad(f.bag.step))
   if(!short&&f.piece)bit(f.job.part,f.piece.x,f.piece.z)
   box(-1,-4.4,16,.34,ink);box(f.x,(f.z-4.4)/2,.25,f.z+4.4,steel)
   box(f.x,f.z-.62,1.59,.83,short?coral:gold)
   box(f.x,f.z-.62,1.14,.5,ink)
   for(const s of [-1,1])box(f.x+s*.221,f.z-.62,.16,.28,mint)
   mark(5.54,3.71,'BAG '+pad(f.bag.step),ink)
   c.restore()
 }
 return {size,camera(){},draw,dispose(){}}
}
window.streetFactoryScene=function(host,onMode){
 let live=true,stage,flat=false,canvas,last,alarm=false,w=0,h=0,pointer=null
 let yaw=-.286,pitch=.565
 function create(fallback){
   if(canvas)canvas.remove()
   canvas=document.createElement('canvas');host.prepend(canvas)
   if(!fallback){
     try{
       stage=machine(canvas)
       canvas.addEventListener('webglcontextlost',lost)
     }catch{create(true);return}
   }else{stage=diagram(canvas);flat=true}
   canvas.setAttribute('aria-label',flat?'俯视分拣示意图':'三维玩具车间。拖动或用方向键转动视角。')
   if(!flat)canvas.tabIndex=0
   onMode(flat)
 }
 function lost(){
   if(!live||flat)return
   canvas.removeEventListener('webglcontextlost',lost)
   try{stage.dispose()}catch{}
   create(true);pointer=null;resize(true)
 }
 function refresh(){
   if(live&&last&&w&&h)stage.draw(last,alarm)
 }
 function resize(force=false){
   const a=host.clientWidth,b=host.clientHeight
   if(!a||!b||(!force&&a===w&&b===h))return
   w=a;h=b;stage.size(a,b);stage.camera(yaw,pitch);refresh()
 }
 function pose(a,b){
   yaw=clamp(a,-.97,.97);pitch=clamp(b,.29,1.13)
   stage.camera(yaw,pitch);refresh()
 }
 const reset=()=>pose(-.286,.565)
 const start=e=>{
   if(flat||e.target!==canvas||pointer||e.button!==0)return
   pointer={id:e.pointerId,x:e.clientX,y:e.clientY,a:yaw,b:pitch}
   host.setPointerCapture(e.pointerId)
 }
 const move=e=>{
   if(pointer?.id!==e.pointerId)return
   pose(pointer.a+(pointer.x-e.clientX)*2.65/w,pointer.b+(e.clientY-pointer.y)*1.42/h)
 }
 const end=e=>{if(pointer?.id===e.pointerId)pointer=null}
 function key(e){
   if(flat)return
   if(e.key==='Home'){e.preventDefault();return reset()}
   const dir={ArrowUp:[0,.09],ArrowDown:[0,-.09],ArrowLeft:[-.09,0],ArrowRight:[.09,0]}[e.key]
   if(dir){e.preventDefault();e.stopPropagation();pose(yaw+dir[0],pitch+dir[1])}
 }
 create(false);resize()
 const events={pointerdown:start,pointermove:move,pointerup:end,pointercancel:end,lostpointercapture:end,keydown:key}
 for(const [k,v] of Object.entries(events))host.addEventListener(k,v)
 const observer=new ResizeObserver(()=>resize());observer.observe(host)
 return {reset,print(c,v){(stage.print||printCarton)(c,v)},draw(f,problem){last=f;alarm=problem;refresh()},
  configure(value){stage.configure?.(value);if(last?.finished&&last.bag===value.plan.bags.at(-1))refresh()},
  dispose(){
    live=false;observer.disconnect();canvas.removeEventListener('webglcontextlost',lost)
    for(const [k,v] of Object.entries(events))host.removeEventListener(k,v)
    stage.dispose();canvas.remove();last=null
  }}
}
})()
