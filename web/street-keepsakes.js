// Two tabletop props. Geometry, ink illustrations and glass are generated locally.
;(function(){
'use strict'
window.streetKeepsakes=function(scene,{lot=0,theme='day',decor=0}={}){
 const T=THREE,pi=Math.PI,tau=pi*2,night=theme==='night',dusk=theme==='sunset'
 const accent=['#18877f','#bd414b','#bd6525','#1b639c','#65892e','#a74c78','#4361ad','#9f5e41'][Number(lot)%8]||'#18877f'
 const owned=new Set(),own=x=>(owned.add(x),x)
 function group(parent,x=0,y=0,z=0){
   const g=new T.Group()
   parent.add(g);g.position.set(x,y,z)
   return g
 }
 const note=group(scene,-4.1,3.81,-10.2),lamp=group(scene,4.2,3.81,-10.5)
 note.name='note';lamp.name='lamp'
 const targets=[
   {key:'note',root:note,anchor:[-4.02,4.32,-10.2],size:1.26},
   {key:'lamp',root:lamp,anchor:[4.2,4.96,-10.5],size:1.12}
 ]
 const navy='#142e46',red='#da4433',gold='#dc983e',light='#ffda81',bronze='#915725',ink='#163e40',cream='#fce7ab'
 const matte=own(new T.MeshPhongMaterial({vertexColors:true,shininess:42,specular:0x292124}))
 const metal=own(new T.MeshPhongMaterial({vertexColors:true,shininess:84,specular:0xffd694}))
 const luminous=own(new T.MeshBasicMaterial({vertexColors:true}))
 function mesh(parent,geo,mat,x=0,y=0,z=0){
   const m=new T.Mesh(own(geo),mat)
   m.position.set(x,y,z)
   parent.add(m)
   return m
 }
 // Combine the small opaque details into one draw call per moving group and finish.
 const batches=new Map(),work=new T.Object3D(),v=new T.Vector3(),normal=new T.Matrix3(),tint=new T.Color()
 function solid(parent,geo,mat,color,x,y,z,rx=0,ry=0,rz=0){
   const id=parent.id+':'+mat.id
   if(!batches.has(id))batches.set(id,{parent,mat,xyz:[],normals:[],colors:[],indices:[]})
   const b=batches.get(id),n=b.xyz.length/3,{position:p,normal:q}=geo.attributes
   work.position.set(x,y,z);work.rotation.set(rx,ry,rz);work.updateMatrix()
   normal.getNormalMatrix(work.matrix);tint.set(color)
   for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).applyMatrix4(work.matrix);b.xyz.push(v.x,v.y,v.z)
     v.fromBufferAttribute(q,i).applyNormalMatrix(normal);b.normals.push(v.x,v.y,v.z)
     b.colors.push(tint.r,tint.g,tint.b)
   }
   if(geo.index)for(const i of geo.index.array)b.indices.push(n+i)
   else for(let i=0;i<p.count;i++)b.indices.push(n+i)
 }
 function box(parent,c,x,y,z,w,h,d,mat=matte,rx=0,ry=0,rz=0){
   solid(parent,new T.BoxGeometry(w,h,d),mat,c,x,y,z,rx,ry,rz)
 }
 function drum(parent,c,x,y,z,r,h,mat=metal,top=r,sides=24){
   solid(parent,new T.CylinderGeometry(top,r,h,sides),mat,c,x,y,z)
 }
 function ball(parent,c,x,y,z,r,mat=metal){
   solid(parent,new T.SphereGeometry(r,14,10),mat,c,x,y,z)
 }
 function ring(parent,c,y,r,t,mat=metal){
   solid(parent,new T.TorusGeometry(r,t,8,48),mat,c,0,y,0,pi/2)
 }
 function lathe(profile,n=40){
   return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n)
 }
 function turn(parent,c,profile,mat=metal){solid(parent,lathe(profile),mat,c,0,0,0)}
 function print(w,h,draw){
   if(typeof document==='undefined')return null
   const canvas=document.createElement('canvas')
   canvas.width=w;canvas.height=h
   draw(canvas.getContext('2d'),w,h)
   const tex=own(new T.CanvasTexture(canvas))
   tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
   return tex
 }
 const glowMap=print(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64)
   for(const [t,a] of [[0,1],[.27,.64],[.65,.13],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 function pool(parent,x,z,w,d,shade){
   if(!glowMap)return
   const m=mesh(parent,new T.PlaneGeometry(w,d),own(new T.MeshBasicMaterial({
     map:glowMap,transparent:true,depthWrite:false,color:shade?'#462120':'#ffb741',
     opacity:shade?.57:night?.48:.2,blending:shade?T.NormalBlending:T.AdditiveBlending
   })),x,shade?.002:0,z)
   m.rotation.x=-pi/2
   m.raycast=()=>{}
 }
 pool(note,.08,0,3.1,2.2,true)
 pool(lamp,0,0,2.36,1.87,true);pool(lamp,0,.07,3.8,2.68,false)

 // A sloped writing case, gilt-edged paper stacks and three brass binding loops.
 const casework=group(note,.084,.364,0)
 casework.rotation.order='YXZ';casework.rotation.set(.423,.12,0)
 for(const x of [-.63,.73]){
   box(note,ink,x,.246,-.445,.3,.49,.28)
   box(note,gold,x,.09,-.445,.34,.085,.3,metal)
   drum(note,bronze,x,.081,.39,.084,.162)
 }
 box(casework,navy,0,0,0,2.03,.118,1.51)
 box(casework,light,0,.065,0,2.003,.03,1.47,metal)
 box(casework,accent,0,.087,0,1.98,.04,1.445)
 for(const sign of [-1,1]){
   const x=sign*.49
   for(let j=0;j<3;j++)box(casework,j===1?'#d8b47d':cream,x,.124+.032*j,-.004*j,.898-.008*j,.031,1.36-j*.008)
   for(const z of [-.66,.66])drum(casework,light,sign*.966,.117,z,.034,.018)
 }
 for(const z of [-.46,0,.46]){
   solid(casework,new T.TorusGeometry(.086,.015,6,18),metal,gold,0,.202,z)
 }
 // The central fold is an actual curved surface so the pages catch light as the camera moves.
 function artwork(side,written){
   return print(384,560,(c,w,h)=>{
     c.fillStyle='#fff4d4';c.fillRect(0,0,w,h)
     const wash=c.createLinearGradient(side<0?w:0,0,side<0?0:w,0)
     wash.addColorStop(0,'#c6a16b');wash.addColorStop(.085,'#f6e5bd');wash.addColorStop(.5,'#fff6da');wash.addColorStop(1,'#ffefc4')
     c.fillStyle=wash;c.fillRect(0,0,w,h)
     const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
     const dot=(color,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()}
     const spark=(x,y,k)=>{rect('#fff9c8',x-k,y-2,k*2,4);rect('#fff9c8',x-2,y-k,4,k*2)}
     c.strokeStyle='#ca9548';c.lineWidth=3;c.strokeRect(21,23,342,514)
     if(side<0){
       // A miniature illustrated postcard from the café, no fonts or external assets.
       c.save();c.beginPath();c.arc(190,210,135,pi,0);c.lineTo(325,372);c.lineTo(55,372);c.closePath();c.clip()
       const sky=c.createLinearGradient(0,70,0,370)
       sky.addColorStop(0,night?'#23366a':dusk?'#8f549a':'#267299');sky.addColorStop(1,night?'#ba819a':dusk?'#ffbd67':'#91dccf')
       c.fillStyle=sky;c.fillRect(40,60,300,340)
       dot('#ffcf60',211,167,53)
       c.beginPath();c.ellipse(211,167,80,17,-.35,0,tau);c.strokeStyle='#fff3bb';c.lineWidth=6;c.stroke()
       spark(116,172,11);spark(285,221,8);spark(87,259,6)
       rect('#ffdf9b',128,251,109,81);rect(red,112,242,140,22);rect(red,134,224,96,20)
       rect(ink,149,277,24,26);rect(ink,193,279,25,47);rect('#218572',87,319,216,36)
       for(const [x,y,r] of [[76,345,43],[117,367,36],[182,383,40],[269,367,51],[324,343,35]])dot('#ffecbc',x,y,r)
       c.restore()
       rect(gold,74,429,229,4);dot(red,193,461,14)
       for(const x of [152,234])dot(ink,x,461,7)
     }else{
       for(let i=0;i<7;i++)rect('#b6c5b5',50,157+i*49,286,3)
       rect(red,59,79,106,13);rect('#db9351',59,102,67,5)
       for(let j=0;j<3;j++)dot(accent,252+28*j,87,8)
       if(written){
         c.lineCap='round';c.strokeStyle='#15576d';c.lineWidth=6
         for(let i=0;i<6;i++){
           const y=146+49*i
           c.beginPath();c.moveTo(56,y)
           for(let j=0;j<9-i%3;j++){
             const x=56+j*28
             c.bezierCurveTo(x+13,y-8-i%3*5,x+9,y+10,x+19,y-8)
             c.lineTo(x+28,y-2)
           }
           c.stroke()
         }
       }
     }
   })
 }
 const empty=artwork(1,false),filled=artwork(1,true)
 function leaf(sign,map){
   const g=new T.PlaneGeometry(.89,1.36,18,1),p=g.attributes.position
   for(let i=0;i<p.count;i++){
     const x=p.getX(i)+sign*.492,t=(Math.abs(x)-.047)/.89
     p.setXYZ(i,x,.217+.044*Math.sin(pi*t)+.023*t,-p.getY(i)-.007)
   }
   g.computeVertexNormals()
   const m=own(new T.MeshPhongMaterial({map,color:map?'#ffffff':cream,shininess:6,specular:0x0c0904,side:T.DoubleSide}))
   mesh(casework,g,m).receiveShadow=true
   return m
 }
 leaf(-1,artwork(-1,false))
 const right=leaf(1,empty)
 box(casework,red,-.23,.27,.63,.101,.022,.47)
 box(casework,gold,-.23,.285,.82,.105,.013,.041,metal)
 const tag=group(casework,.678,.278,.417)
 const corner=new T.Shape()
 corner.moveTo(-.25,-.25);corner.lineTo(.25,-.25);corner.lineTo(.25,.24);corner.closePath()
 solid(tag,new T.ExtrudeGeometry(corner,{depth:.017,bevelEnabled:false}),matte,'#ff652b',0,0,0,-pi/2)
 drum(tag,'#ffcd3d',.066,.044,.066,.134,.054,matte,.134,16)
 const seal=new T.Shape()
 seal.moveTo(0,-.085)
 for(const [x,y] of [[.09,0],[.09,.052],[.057,.081],[.027,.081],[0,.055],[-.027,.081],[-.057,.081],[-.09,.052],[-.09,0]])seal.lineTo(x,y)
 seal.closePath()
 solid(tag,new T.ExtrudeGeometry(seal,{depth:.013,bevelEnabled:false}),matte,'#c21c2b',.066,.072,.066,-pi/2)
 tag.visible=false

 // A lacquer fountain pen with a stepped cap, clip and two-tone pointed nib.
 const pen=group(casework,.34,.289,.33)
 pen.rotation.order='ZXY';pen.rotation.set(-.61,0,-.69)
 drum(pen,light,0,.128,0,.007,.25,metal,.082,6)
 drum(pen,navy,0,.315,0,.078,.16,matte,.093)
 drum(pen,gold,0,.421,0,.106,.056)
 drum(pen,'#aa2a27',0,.778,0,.097,.68,matte,.108,12)
 for(const y of [.49,1.05,1.13])drum(pen,light,0,y,0,.11,.029)
 drum(pen,navy,0,1.29,0,.119,.287,matte)
 box(pen,gold,-.039,1.229,.118,.039,.361,.021,metal)
 ball(pen,light,-.039,1.051,.116,.029)
 drum(pen,gold,0,1.447,0,.12,.041)
 drum(pen,red,0,1.487,0,.071,.052,matte)

 // Emerald enamel plinth, fluted brass column and opal glass shade.
 const enamel=['#14685c','#287780','#245271'][decor]||ink
 turn(lamp,bronze,[[0,0],[.58,0],[.669,.05],[.672,.1],[.645,.135],[0,.135]])
 ring(lamp,light,.125,.628,.033)
 turn(lamp,enamel,[[.633,.123],[.595,.207],[.54,.249],[.37,.294],[.19,.298],[0,.3]],matte)
 ring(lamp,gold,.278,.427,.019)
 for(let i=0;i<4;i++){
   const a=pi*i/2+pi/4
   drum(lamp,light,.491*Math.sin(a),.268,.491*Math.cos(a),.068,.055)
 }
 turn(lamp,gold,[[.28,.294],[.31,.344],[.286,.381],[.178,.418],[.125,.51],[.1,.74],[.16,.906],[.203,.93],[.2,.97]])
 for(let j=0;j<10;j++){
   const a=j*tau/10
   drum(lamp,light,.113*Math.sin(a),.638,.113*Math.cos(a),.014,.276)
 }
 ring(lamp,bronze,.453,.159,.025);ring(lamp,light,.874,.151,.024)
 drum(lamp,enamel,0,1.006,0,.188,.181,matte,.238)
 ring(lamp,light,1.092,.244,.029)
 ball(lamp,'#fff8c2',0,1.335,0,.306,luminous)
 const glass=lathe([[.79,1.246],[.81,1.284],[.788,1.339],[.755,1.372],[.683,1.591],[.631,1.696],[.532,1.822],[.417,1.896],[.305,1.932],[.139,1.95]],144)
 const positions=glass.attributes.position
 for(let i=0;i<positions.count;i++){
   const x=positions.getX(i),z=positions.getZ(i),y=positions.getY(i)
   const k=1+.027*Math.cos(24*Math.atan2(x,z))*Math.min(1,(y-1.246)*15,(1.95-y)*13)
   positions.setXYZ(i,x*k,y,z*k)
 }
 glass.computeVertexNormals()
 const glaze=own(new T.MeshPhongMaterial({color:'#86dbc2',specular:'#fffaca',shininess:74,transparent:true,
   opacity:night?.59:.68,emissive:night?'#478268':'#33674b',depthWrite:false}))
 const shade=mesh(lamp,glass,glaze)
 shade.renderOrder=2
 ring(lamp,gold,1.232,.793,.044)
 ring(lamp,'#ffe59a',1.193,.776,.017,luminous)
 ring(lamp,light,1.322,.791,.019)
 for(let j=0;j<12;j++){
   const a=j*tau/12
   ball(lamp,light,.804*Math.sin(a),1.238,.804*Math.cos(a),.042)
 }
 drum(lamp,bronze,0,1.956,0,.247,.068,metal,.173)
 drum(lamp,gold,0,2.014,0,.154,.07,metal,.119)
 ball(lamp,light,0,2.099,0,.096)
 const chain=group(lamp,.526,1.225,.508)
 for(let i=0;i<10;i++)ball(chain,light,0,-.045-i*.065,0,.027)
 ball(chain,bronze,0,-.694,0,.078)
 drum(chain,'#f57634',0,-.744,0,.046,.138,matte,.082,8)
 ball(chain,light,0,-.822,0,.048)
 const amber=new T.PointLight(0xffb758,1,5,2)
 amber.position.set(0,1.158,.037);lamp.add(amber)
 const aura=new T.Sprite(own(new T.SpriteMaterial({color:'#ffbf56',map:glowMap,depthWrite:false,blending:T.AdditiveBlending})))
 aura.visible=!!glowMap;aura.position.set(0,1.29,.028);aura.scale.setScalar(2.53)
 aura.raycast=()=>{}
 aura.renderOrder=3;lamp.add(aura)

 for(const {parent,mat,xyz,normals,colors,indices} of batches.values()){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.setIndex(indices)
   const m=mesh(parent,g,mat)
   m.castShadow=m.receiveShadow=mat!==luminous&&parent!==chain&&parent!==pen&&parent!==tag
 }
 batches.clear()
 function tick(seconds,immersive){
   const pulse=1+.028*Math.sin(seconds*1.77)+.014*Math.sin(seconds*3.05)
   amber.intensity=(night?2.17:dusk?1.58:.98)*pulse
   aura.material.opacity=(night?.46:dusk?.36:.27)*pulse
   chain.rotation.z=.035+.072*Math.sin(seconds*1.86)
   const move=immersive&&!tag.visible?1:0
   pen.rotation.z=-.69+.022*move*Math.sin(seconds*2.78)
   pen.position.x=.34+.066*move*Math.sin(seconds*2.78)
   pen.position.z=.33+.014*move*Math.sin(seconds*11.12)
   pen.position.y=.276+.007*move*Math.sin(seconds*2.78)
 }
 tick(0,false)
 return {targets,tick,updateNote(hasNote){
   tag.visible=!!hasNote
   right.map=hasNote?filled:empty
 },dispose(){
   note.removeFromParent();lamp.removeFromParent()
   for(const resource of owned)resource.dispose()
   owned.clear()
 }}
}
})()
