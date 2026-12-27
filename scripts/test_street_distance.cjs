'use strict'
// Headless Three.js geometry and ray checks. No server or game data is used.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const ctx=require('./street-server.cjs').library()
const T=ctx.THREE=require('../vendor/three.min.js')
const source=path.join(__dirname,'../web/street-art.js')
vm.runInContext(fs.readFileSync(source,'utf8'),ctx,{filename:source})
const {StreetArt:A,B,Shops}=ctx
const tower=require('../web/street-tower-core.js')
const v=(x,y,z)=>new T.Vector3(x,y,z)
const dense=()=>{
 const parts=[Shops.blank()[0]]
 for(let i=0;i<2499;i++)parts.push({id:'3005',x:i%16,z:(i>>4)%16,y:1+Math.floor(i/256)*3,color:i%2?15:4,r:i%2})
 return parts
}
const triangles=g=>g.children.reduce((n,m)=>n+m.count*m.geometry.index.count/3,0)
function instances(g){
 const res=new Map(),matrix=new T.Matrix4(),tint=new T.Color()
 for(const mesh of g.children){
  const geo=mesh.geometry
  geo.computeBoundingBox()
  for(let i=0;i<mesh.count;i++){
   const part=mesh.userData.refs[i]
   mesh.getMatrixAt(i,matrix);mesh.getColorAt(i,tint)
   const bounds=geo.boundingBox.clone().applyMatrix4(matrix)
   if(!res.has(part))res.set(part,[])
   res.get(part).push({matrix:matrix.clone(),color:tint.getHex(),geo,bounds})
  }
 }
 // Body and studs can belong to differently ordered instance batches.
 for(const rows of res.values())rows.sort((a,b)=>a.geo.type.localeCompare(b.geo.type))
 return res
}
// Independent exposure oracle. Work in occupied unit cubes instead of
// reusing the renderer's visibility mask.
function exterior(parts){
 const filled=new Map(),visible=new Set()
 for(const p of parts)B.cells(p,(x,z)=>{
  for(let i=0;i<B.types[p.id].plates;i++)filled.set([x,p.y+i,z].join(),p)
 })
 for(const [cell,part] of filled){
  const [x,y,z]=cell.split(',').map(Number)
  if([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].some(([u,v,w])=>!filled.has([x+u,y+v,z+w].join())))visible.add(part)
 }
 return visible
}
function check(parts){
 const original=JSON.stringify(parts),g=A.kit(parts)
 const {simple,shell}=A.streetModels(parts,g.userData)
 const refs=instances(g),outer=exterior(parts)
 assert.equal(refs.size,parts.length)
 for(const model of [simple,shell].filter(Boolean)){
  const group=instances(model)
  assert.equal(group.size,outer.size)
  for(const p of outer){
   const src=refs.get(p),dst=group.get(p)
   assert.equal(dst?.length,src.length)
   src.forEach(({matrix,color,geo,bounds},i)=>{
    const copy=dst[i]
    assert.equal(copy.color,color)
    assert.ok(copy.bounds.min.distanceTo(bounds.min)<.00001)
    assert.ok(copy.bounds.max.distanceTo(bounds.max)<.00001)
    if(model===shell){
     assert.equal(copy.geo,geo)
     assert.ok(copy.matrix.equals(matrix))
    }
   })
  }
 }
 assert.equal(JSON.stringify(parts),original)
 return {g,simple,shell}
}
test('预计算倒角后，所有顶点、法向和纹理坐标与原几何逐位相同',()=>{
 for(const dims of [[1,1,1],[7.974,.382,3.974],[3.78,.042,.32],[.094,.4,.1],[16,48,16]]){
  const expected=new T.BoxGeometry(1,1,1,3,3,3),actual=A.beveled(...dims)
  const {position,normal}=expected.attributes,r=Math.min(.05,...dims.map(d=>d*.2))
  for(let i=0;i<position.count;i++){
   const n=v().fromBufferAttribute(position,i),center=v()
   for(let j=0;j<3;j++){
    const x=n.getComponent(j),sign=Math.sign(x)
    center.setComponent(j,sign*(dims[j]/2-r))
    n.setComponent(j,sign*(Math.abs(x)<.4?0:1))
   }
   n.normalize();center.addScaledVector(n,r)
   position.setXYZ(i,center.x,center.y,center.z);normal.setXYZ(i,n.x,n.y,n.z)
  }
  for(const name of ['normal','position','uv'])assert.deepEqual(actual.attributes[name].array,expected.attributes[name].array)
  assert.deepEqual(actual.index.array,expected.index.array)
 }
})
test('两千五百件地块只剔除六面均被包覆的内芯，近景外壳保留真实倒角和凸点',()=>{
 const parts=dense(),{g,simple,shell}=check(parts)
 assert.ok(shell)
 assert.ok(triangles(simple)<triangles(g)*.1)
 assert.ok(triangles(shell)<triangles(g)*.4)
 // Picking still traverses the original model, including hidden instances.
 g.visible=false;g.position.x=16;g.updateMatrixWorld(true)
 const ray=new T.Raycaster(v(16.5,2,14),v(0,0,-1))
 const hit=ray.intersectObject(g,true)[0]
 assert.ok(hit)
 const part=hit.object.userData.refs[hit.instanceId]
 assert.equal(part,parts.find(p=>p.x===8&&p.z===15&&p.y===4))
})
test('五家起始店铺和八层高塔的屋檐、镂空、颜色与凸点保持原位',()=>{
 for(const l of Shops.list)check(l.parts)
 const kit=tower.create(B).build(Array.from({length:tower.goal},(_,i)=>tower.preset(i)))
 check(kit.parts)
})
test('镜头只淡化视线内的实体，穿窗、院子和镜头后方均不误判',()=>{
 const g=A.kit(Shops.blank()),piles=g.userData.piles
 g.position.x=16;g.userData.max=10
 for(let i=0;i<16;i++)piles[i+8*12].push([1,3],[5,10])
 const blocks=(x,h,r)=>A.obstructs(g,new T.Ray(v(x,h,15),v(0,0,-1)),r*r)
 assert.equal(blocks(16,2,24),true)
 assert.equal(blocks(16,4,24),false)
 assert.equal(blocks(16,8,24),true)
 assert.equal(blocks(16,8,7),false)
 assert.equal(blocks(16,11,22),false)
 assert.equal(blocks(6,2,21),false)
 piles[7+8*12]=[];piles[8+8*12]=[]
 assert.equal(blocks(16,2,24),false)
})
test('合并街景实例后保留所有街区通行区与障碍，反复释放无残留',()=>{
 function positions(land){
  const all=[],mat=new T.Matrix4(),color=new T.Color()
  land.traverse(m=>{
   if(!m.isInstancedMesh)return
   for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,mat);m.getColorAt(i,color)
    all.push([m.geometry.type,color.getHex(),...mat.elements.slice(12,15)].join('/'))
   }
  })
  return all.sort()
 }
 for(const style of [-1,0,1,2,3,4,5]){
  const at=style<0?null:{style,seed:375}
  const room=new T.Scene()
  const a=A.neighborhood(room,-56,72,at),b=A.neighborhood(room,-56,72,at,true)
  assert.equal(a.compact,false);assert.equal(b.compact,true)
  assert.deepEqual(a.solids,b.solids);assert.deepEqual(a.bounds,b.bounds)
  assert.deepEqual(positions(a.land),positions(b.land))
  if(!at){
   assert.ok(b.land.children.length<a.land.children.length*.1)
   assert.ok(triangles(b.land)<triangles(a.land)*.35)
  }
  for(const set of [a,b]){set.animate(23,new T.PerspectiveCamera());set.dispose();set.dispose()}
  assert.equal(room.children.length,0)
 }
})
