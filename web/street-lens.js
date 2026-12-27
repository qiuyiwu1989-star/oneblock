// Inside the same room at minifigure eye level. The three removable walls and
// ceiling exist only while looking out from the room, not in physical exports.
function streetEnclosure(scene,theme,lot){
 const T=THREE,root=new T.Group(),geos=new Map(),held=new Set()
 const keep=x=>(held.add(x),x)
 const tint=theme==='night'?'#344962':theme==='sunset'?'#9d4745':'#417779'
 const teal='#12464c',timber='#803e22',wood='#aa592f',honey='#e8ac54',cream='#f8d5a2',glow='#ffeb99'
 const matte=keep(new T.MeshPhongMaterial({shininess:16})),bright=keep(new T.MeshBasicMaterial())
 const col=new T.Color(),block=StreetArt.beveled(1,1,1),peg=keep(new T.CylinderGeometry(.31,.31,.22,12))
 const c=new T.Object3D()
 function box(color,x,y,z,w,h,d,a=0,b=0,g=block,lit=false){
  c.position.set(x,y,z);c.scale.set(w,h,d);c.rotation.set(0,b,a);c.updateMatrix()
  const id=g.id+'/'+lit
  if(!geos.has(id))geos.set(id,{g,lit,items:[]})
  geos.get(id).items.push([color,c.matrix.clone()])
 }
 const nail=(x,y,z)=>box(honey,x,y,z,1,1,1,0,0,peg)
 // Peg-capped wooden arches, wall panels, low skirting and a beam ceiling.
 for(const s of [-1,1]){
  box(tint,s*22,10.45,1.2,1.22,20.8,25.6)
  box(cream,s*21.47,8,2,.22,8,22)
  for(let z=-11;z<=13;z+=6){
   box(timber,s*21,10.2,z,.86,20.8,.79)
   box(honey,s*20.87,12.4,z,.95,.24,1.25)
   box(wood,0,20.15,z,43,1,.82)
  }
  for(const [y,w] of [[1,.95],[4.6,.65],[12,.86],[19.55,.86]])box(wood,s*21.13,y,1,w,.59,26)
  for(let i=0;i<3;i++){
   const z=-7.9+6*i
   box(teal,s*21.21,8.46,z,.32,5.61,4.28)
   box(honey,s*20.99,8.46,z,.27,5.06,3.88)
   box(['#216688','#c35838','#244869'][i],s*20.82,8.46,z,.16,4.73,3.58)
   for(let j=0;j<4;j++)box([cream,'#efd066','#74c4bf','#308378'][j],s*20.66,7.15+j*.41,z,.16,.5,3-j*.55)
   box(glow,s*20.65,9.82,z,.3,.8,.8,0,0,block,true)
  }
 }
 for(let i=-10;i<=10;i++)box(i%2?timber:'#8e492b',i*2.06,20.94,.1,2.04,.48,27)
 box(teal,0,10.4,14.53,44,21,1)
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const x=s*(6.8+i*4)
   box(i%2?tint:teal,x,9.85,13.9,3.9,18.4,.34)
   box(wood,x+s*1.86,10,13.66,.26,20,.4)
   for(let k=0;k<4;k++)nail(x-1.5+k,4.43,13.42)
  }
  box(wood,s*12.76,4.22,13.58,17,.6,.84)
  box(wood,s*12.76,14.5,13.58,17,.64,.84)
  for(const a of [-1,1]){
   box(timber,s*13+a*2.98,9.25,13.51,.44,8.6,.8)
   box(timber,s*13,9.25+a*4,13.51,6.38,.42,.8)
   box(glow,s*13,9.3+a*1.92,13.42,5.6,3.51,.14,0,0,block,true)
  }
  box(timber,s*13,9.25,13.15,.24,8.44,.36)
  box(timber,s*13,9.25,13.15,6.05,.3,.36)
  box(wood,s*4,5.65,13.33,.91,11.3,1.1)
  for(let i=0;i<4;i++)box(i%2?wood:timber,s*(.48+i*.92),5.15,13.29,.89,10.3,.36)
  box(honey,s*2.9,4.5,13,.65,.65,.65)
  box(cream,s*.81,6.5,12.91,2.46,.34,.29,-s*.64)
 }
 box(timber,0,10.86,13.25,9,.9,1.2)
 box(honey,0,11.4,13.23,9.27,.24,1.28)
 box(glow,0,12.55,13.18,3,.68,1.04,0,0,block,true)
 for(const {g,lit,items} of geos.values()){
  const m=new T.InstancedMesh(g,lit?bright:matte,items.length)
  items.forEach(([color,matrix],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,col.set(color))})
  m.receiveShadow=!lit;root.add(m)
 }
 root.visible=false;scene.add(root)
 return {root,dispose(){root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});held.forEach(o=>o.dispose())}}
}
