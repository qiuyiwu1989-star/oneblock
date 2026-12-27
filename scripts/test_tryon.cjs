'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const C=require('../web/street-tryon-core.js')
const T=require('../vendor/three.min.js')
const {B,Shops}=require('./street-server.cjs').library()
const tower=require('../web/street-tower-core.js')
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' ≠ '+b)
const same=(a,b)=>{close(a.x,b.x);close(a.y,b.y)}
const v=(x,y,z)=>new T.Vector3(x,y,z)
function project(camera,width,height){
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld(true)
 return (x,z,y=0)=>{
  const p=v(x,y,z).project(camera)
  return {x:(1+p.x)*width/2,y:(1-p.y)*height/2}
 }
}
function recovered(m){
 const view=C.camera(m)
 const camera=new T.PerspectiveCamera(view.fov,view.aspect,view.near,view.far)
 camera.matrixAutoUpdate=false
 camera.matrix.set(...view.view).invert()
 return project(camera,m.width,m.height)
}
test('已知相机实拍投影。横竖 A4、不同焦距和视角，纸面与离桌点均复原',()=>{
 let count=0
 for(const [width,height] of [[1600,1100],[900,1300]])for(const short of [true,false])
 for(const [x,y,z] of [[310,395,680],[-380,570,480],[100,680,430],[240,470,610]])
 for(const fov of [42,53,64]){
  const camera=new T.PerspectiveCamera(fov,width/height,5,6000)
  camera.position.set(x,y,z);camera.lookAt(0,38,0)
  const screen=project(camera,width,height)
  const points=C.sheetCorners(short).map(p=>screen(...p))
  const m=C.calibrate(width,height,points,short),gl=recovered(m)
  assert(m.measured)
  close(C.camera(m).fov,fov)
  for(const p of [[0,0],[57,37],[-108,-81],[0,0,180],[5,34,300],[-64,-64,172.8],[120,40,12.8]]){
   const exact=screen(...p)
   same(C.project(m,...p),exact)
   same(gl(...p),exact)
  }
  count++
 }
 assert.equal(count,48)
})
test('四个角严格落在 210 × 297 毫米，轻微点选误差与手动俯角都不改变地面比例',()=>{
 const s=C.sample(),points=s.points.map(({x,y},i)=>({x:x+[3,1,-5,-1][i],y:y+[2,-1,0,-3][i]}))
 const before=JSON.stringify(points),m=C.calibrate(s.width,s.height,points)
 for(const a of [5,18,30,76,90]){
  const tilt=C.tilt(m,a),gl=recovered(tilt)
  C.sheetCorners(false).forEach(([x,z],i)=>{
   same(C.project(tilt,x,z),points[i])
   same(gl(x,z),points[i])
   const back=C.unproject(tilt,points[i].x,points[i].y)
   close(back.x,x);close(back.z,z)
  })
  const p=C.project(tilt,91,32)
  same(p,C.project(m,91,32))
 }
 assert.equal(JSON.stringify(points),before)
})
test('自动判别长短边，错误方向有提示，正俯拍无法推断焦距时降级',()=>{
 const s=C.sample()
 const m=C.calibrate(s.width,s.height,s.points)
 assert.equal(m.short,false);assert.equal(m.confidence,'good')
 const turned=s.points.slice(1).concat(s.points[0])
 const short=C.calibrate(s.width,s.height,turned)
 assert.equal(short.short,true)
 const mismatch=C.calibrate(s.width,s.height,turned,false)
 assert(mismatch.alternate);assert.equal(mismatch.confidence,'low')
 const flat=C.calibrate(1600,1100,C.sheetCorners(false).map(([x,z])=>({x:800+x*2,y:520+z*2})))
 assert(!flat.measured&&flat.notes.length>0);assert.equal(flat.confidence,'fair')
 close(flat.angle,90)
 same(C.project(flat,0,0),{x:800,y:520})
})
test('拒绝少角、越界、重复点、自交、逆序、近共线和超小纸面，非法位移不予采纳',()=>{
 const s=C.sample(),[a,b,c,d]=s.points
 for(const p of [[],[a,b,c],[a,b,c,null],[a,b,c,{x:3,y:NaN}],[a,b,c,{x:1601,y:5}],
  [a,b,b,d],[a,b,d,c],[d,c,b,a],
  [[0,0],[1200,0],[1200,3],[0,3]].map(([x,y])=>({x,y})),
  [[1,1],[18,1],[18,18],[1,18]].map(([x,y])=>({x,y}))]){
  assert.throws(()=>C.calibrate(s.width,s.height,p))
 }
 const m=C.calibrate(s.width,s.height,s.points)
 assert.equal(C.unproject(m,NaN,10),null)
 assert.equal(C.box(m,{x:3000,z:0,turn:0},120).safe,false)
 assert.throws(()=>C.tilt(m,NaN))
})
test('拖动和旋转保持 128 毫米方形，导出用的三维模型按 8 毫米格距放置',()=>{
 const s=C.sample(),m=C.calibrate(s.width,s.height,s.points)
 for(const a of [-180,-93,-45,0,30,60,135,180]){
  const pose={x:32,z:-10,turn:a},points=C.footprint(pose)
  const camera=C.camera(m),raw=new T.PerspectiveCamera(camera.fov,camera.aspect,camera.near,camera.far)
  raw.matrixAutoUpdate=false
  raw.matrix.set(...camera.view).multiply(new T.Matrix4().makeTranslation(pose.x,0,pose.z)).invert()
  const render=project(raw,m.width,m.height)
  const obj=new T.Matrix4().makeRotationY(-a*Math.PI/180).multiply(new T.Matrix4().makeScale(8,8,8))
  const bounds=C.box(m,pose,172.8)
  points.forEach((p,i)=>{
   const n=points[(i+1)%4]
   close(Math.hypot(n.x-p.x,n.z-p.z),128)
   const [x,z]=[[-8,-8],[8,-8],[8,8],[-8,8]][i]
   for(const y of [0,54*.4]){
    const r=v(x,y,z).applyMatrix4(obj)
    same(render(r.x,r.z,r.y),y===0?bounds.bottom[i]:bounds.top[i])
   }
  })
 }
})
test('街边五款与封顶高塔采用真实板层高度，样例移动相机而不缩小作品',()=>{
 const top=tower.create(B).build(Array.from({length:tower.goal},(_,i)=>tower.preset(i)))
 for(const work of [...Shops.list,top]){
  const revision=B.revision(work.parts),size=C.dimensions(B,work.parts)
  const max=Math.max(...work.parts.map(p=>p.y+B.types[p.id].plates))
  close(size.body,max*3.2)
  const s=C.sample(size.body),m=C.calibrate(s.width,s.height,s.points,false)
  const pose=C.place(m,size.body)
  const bounds=C.box(m,pose,size.body)
  assert(bounds.safe&&bounds.onImage&&!bounds.clipped)
  assert.equal(B.revision(work.parts),revision)
 }
 assert.equal(C.dimensions(B,Shops.list[0].parts).body,172.8)
 assert.equal(C.dimensions(B,top.parts).body,384)
})
