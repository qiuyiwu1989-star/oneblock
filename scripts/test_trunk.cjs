'use strict'
const assert=require('node:assert/strict')
require('./street-kits.cjs')
require('../web/street-brickwork.js')
require('../web/street-trunk.js')
const em=Array(6).fill(-1),all=new Set()
function test(picks){
 const w=StreetTrunk.build(picks),q=streetReview(w.parts)
 assert.deepEqual(q.checks,[]);assert.equal(q.weak,0)
 for(const part of w.parts)assert(B.footprint(part).join()!=='1,1')
 for(const {x,z,s} of w.seats){
  const foot=w.parts.find(a=>a.x===x&&a.z===z&&a.y===s)
  assert.deepEqual(B.footprint(foot),[4,4])
  const grid=B.check(w.parts.filter(a=>a.y<s)).last
  let studs=0
  B.cells(foot,(i,j)=>{
   const below=grid[i+j*16]
   assert.equal(below.top,s)
   if(B.types[below.part.id].family!=='Tile')studs++
  })
  assert.equal(studs,8)
 }
 all.add(w.revision)
}
test(em)
for(let i=0;i<6;i++)for(let k=0;k<6;k++)test(em.map((v,j)=>j===i?k:v))
assert.equal(all.size,37)
for(let i=0;i<343;i++){
 let side=[i%7-1,(i/7|0)%7-1,(i/49|0)%7-1]
 test([...side,...side.slice().reverse()])
}
for(const e of [[],undefined,[0,0,0,0,0,6],[0,0,0,-2,0,0]])assert.throws(()=>StreetTrunk.build(e))
console.log('六境旅行匣 · 36 个单独缩景、上下各 343 种布置，六底座各八个连接点，零 1×1 小件')
