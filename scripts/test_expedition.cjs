'use strict'
const assert=require('node:assert/strict'),test=require('node:test')
require('./street-kits.cjs')
for(const x of ['brickwork','builds','architect','infinity','dollhouse-core','home-core','home-index','postride-core','mini-core','landmarks','expedition-core'])
 require('../web/street-'+x+'.js')
const C=StreetExpedition,W=StreetWorld,origin=W.region(0,0)
test('36 个地标都能从中心、世界四角和分支街区出发，且能另寻一座岛',()=>{
 for(const a of [origin,...[-1e9,1e9].flatMap(x=>[-1e9,1e9].map(z=>W.region(x,z))),...W.branches(Shops.list[1].parts)]){
  for(let i=0;i<36;i++){
   const s=Math.floor(i/6),skip=[a.id]
   for(let n=0;n<2;n++){
    const x=C.route(a,s,skip,i)
    assert(x);assert(C.raw(x))
    assert(!skip.includes(x.id));assert.equal(C.id(x),i);skip.push(x.id)
   }
  }
 }
})
test('新版初访保留两间中心铺和两处空地，地标能寻星，进屋和棋盘可识别',()=>{
 const variants=new Set()
 let boards=0
 for(let i=0;i<36;i++){
  const style=Math.floor(i/6),a=C.route(origin,style,[],i),lots=C.seed(a),prior=W.generate(a),m=C.locate(a,lots)
  assert.equal(m.num,i);variants.add(m.revision)
  assert.deepEqual(C.seed(a),lots)
  for(const k of [0,1,4,5,7])assert.deepEqual(lots[k],prior[k])
  assert.equal(lots.filter(l=>l.parts.length===1).length,2)
  for(const l of lots)B.check(l.parts)
  assert(Buffer.byteLength(JSON.stringify(lots))<2500000)
  const plan=HomeIndex[B.revision(lots[3].parts)]
  assert(plan);assert.deepEqual(HomeDesign.make(HomeDesign.draft(...plan)).parts,lots[3].parts)
  if((a.seed>>>3)%3!==2){boards++;assert(PostRide.recognize(lots[6].parts))}
  assert.equal(C.locate(a,prior),null)
  lots[2].parts.pop()
  assert.equal(C.locate(a,lots),null)
  assert.equal(C.locate(a,C.seed(a)).num,i)
  const geom=MiniWorld.geometry(m.parts),p=MiniWorld.simulation(geom)
  for(const star of geom.landmarks){
   assert(p.go(star))
   for(let j=0;p.route.length&&j<1000;j++)p.advance(.04)
   assert(p.range(star,p.state)<.001)
  }
  assert.equal(p.state.mask,7)
 }
 assert.equal(variants.size,36);assert(boards>0&&boards<36)
})
test('旧足迹、旧图纸和分支街不改造，初访版本号能防止后续回退',()=>{
 const a=W.region(1,0),prior=W.generate(a),data={}
 const read=(k,d)=>data[k]??d,store=(k,v)=>{data[k]=v;return true}
 assert.deepEqual(C.local(a,read,()=>false),prior)
 for(const k of ['visit:1,0','area:1,0:lot3','area:1,0:interior:2','islands:v1:solo','passport:offline']){
  data[k]={recent:['1,0'],seen:{'1,0':1}}
  assert.deepEqual(C.local(a,read,store),prior)
  delete data[k]
 }
 const after=C.local(a,read,store);assert(C.locate(a,after))
 data['visit:1,0']={gift:true}
 assert.deepEqual(C.local(a,read,store),after)
 for(const v of W.branches(prior[0].parts))assert.deepEqual(C.seed(v),W.generate(v))
})
