// The hanging signs and display stands are scenery; only the replica on each
// table is taken from the exact list of orderable parts.
function streetShopSigns(scene,plots,redraw){
 const T=THREE,A=StreetArt,group=new T.Group(),picks=[]
 scene.add(group)
 let last='',materials=[],placards=[]
 const board=new T.PlaneGeometry(5.26,2.15)
 const wood=new T.MeshPhongMaterial({color:0x743122}),brass=new T.MeshPhongMaterial({color:0xf5b24b})
 const paper=new T.MeshPhongMaterial({color:0xfff6da})
 const trim=new T.MeshPhongMaterial({color:0xe5452f})
 const post=new T.MeshPhongMaterial({color:0x104a49})
 function block(target,material,x,y,z,w,h,d){
  const mesh=new T.Mesh(A.beveled(w,h,d),material)
  mesh.position.set(x,y,z)
  target.add(mesh)
 }
 function sign(shop){
  const p=plots[shop.key]
  if(!p||p.parts.length<2||shop.vacant)return
  const c=document.createElement('canvas')
  c.width=768;c.height=320
  const ctx=c.getContext('2d')
  ctx.fillStyle='#114246';ctx.fillRect(0,0,768,320)
  ctx.strokeStyle='#d4b565';ctx.lineWidth=6;ctx.strokeRect(15,15,738,290)
  ctx.textAlign='center'
  ctx.font='bold 94px -apple-system,sans-serif'
  ctx.fillStyle='#fffcde'
  const name=[...shop.name].length>9?[...shop.name].slice(0,8).join('')+'…':shop.name
  ctx.fillText(name,384,154,666)
  ctx.fillStyle='#ffda77';ctx.font='bold 62px -apple-system,sans-serif'
  ctx.fillText('营 业 中　·　'+shop.items.length+' 款',384,254,556)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const material=new T.MeshBasicMaterial({map})
  materials.push(material,map)
  const root=new T.Group(),panel=new T.Mesh(board,material)
  root.position.set(p.cx-3.97,.44,9.12);root.rotation.y=.16
  panel.position.set(0,3.05,.27)
  for(const x of [-1.96,1.96]){
   block(root,post,x,1.97,0,.4,3.94,.44)
   block(root,brass,x,.35,0,.61,.68,.72)
  }
  block(root,wood,0,3,0,5.56,2.4,.49)
  block(root,brass,0,4.29,0,5.72,.22,.67)
  for(let i=0;i<9;i++)block(root,i%2?paper:trim,(i-4)*.65,4.52,.23,.644,.36,1.29)
  root.add(panel);group.add(root)
  placards.push({root,shop})
  for(const child of root.children){child.userData.shop=shop.id;picks.push(child)}
 }
 function update(shops=[]){
  const id=JSON.stringify(shops.map(s=>[s.key,s.name,s.id,s.vacant,s.items.length,plots[s.key]?.parts.length>1]))
  if(id===last)return
  last=id;group.clear();materials.forEach(x=>x.dispose());materials=[];placards=[];picks.length=0
  shops.forEach(sign);redraw()
 }
 function pick(ray){
  if(!group.visible||!picks.length)return
  return ray.intersectObjects(picks.filter(o=>o.parent.visible),false)[0]?.object.userData.shop
 }
 function tick(player,editing){
  group.visible=!editing
  for(const {root} of placards){
   const d=Math.hypot(root.position.x-player.x,root.position.z-player.z)
   root.visible=d>2.1
  }
 }
 return {update,pick,tick}
}
