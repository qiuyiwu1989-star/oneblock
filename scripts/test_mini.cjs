'use strict'
const assert=require('node:assert/strict')
require('./street-kits.cjs')
for(const f of ['street-builds','street-brickwork','street-mini-core','street-jiangnan'])require('../web/'+f+'.js')
let n=0,steps=0
function verify(parts){
 const g=MiniWorld.geometry(parts),p=MiniWorld.simulation(g),s=p.state
 assert.equal(g.landmarks.length,3);assert(g.free(s.x,s.z,s.y))
 const safe=()=>assert(g.free(s.x,s.z,s.y))
 for(const item of [...g.landmarks,g.origin]){
  assert(p.go(item))
  for(let i=0;p.route.length&&i<800;i++){p.advance(.04);safe()}
  assert(p.range(item,s)<1e-5)
 }
 assert.equal(s.mask,7)
 for(let i=0;i<220;i++){
  const t=(n+1)*.07+i*.097
  p.advance(.052,{dx:Math.cos(t),dz:Math.sin(t),rise:(i*37+n)%89<13||i%55>41})
  steps++
  safe()
 }
 assert(p.go(g.origin))
 for(let i=0;p.route.length&&i<800;i++){p.advance(.04);safe()}
 assert(p.range(g.origin,s)<1e-5)
 n++
}
for(const p of [...Shops.list,...StreetJiangnan.build()])verify(p.parts)
verify(Shops.blank())
for(const a of StreetKits.list('shop'))for(const b of StreetKits.list('floor'))for(const c of StreetKits.list('roof')){
 verify(StreetKits.build([a.key,b.key,c.key]).parts)
}
verify([...Shops.blank(),...Array.from({length:119},(_,i)=>({id:'3024',color:4,x:3,z:4,y:i+1,r:0}))])
console.log('微缩探险 · '+n+' 件作品自动寻路与 '+steps+' 轮自由运动校验通过')
