'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const F=require('../web/street-flight-core.js')
const points=[0,-1e9,1e9,999999999,-999999999]
function fly(p){
 p.active=p.auto=true
 for(let i=0;i<700&&!p.ended;i++){
  F.advance(p,.19)
  assert(p.y>=F.floor(p.x,p.z)&&p.y<=107&&p.x===F.edge(p.x)&&p.z===F.edge(p.z))
 }
 assert(p.ended,JSON.stringify(p))
 assert.deepEqual(F.nearest(p),p.route.target)
 assert(F.distance(p,p.route.target)<17)
}
test('所有边界和起点，左右航线自动导航不越界，终点可降落',()=>{
 for(const x of points)for(const z of points)for(const b of [-1,1]){
  const start={x,z},ends=F.routes(start)
  assert(ends.length>=3)
  for(const end of ends)fly(F.create(F.course(start,end,b)))
 }
})
test('飞偏一整圈后可接管返航，贴海、爬升、越过目标、反向起飞',()=>{
 const o={x:1,z:-1}
 for(const t of F.routes(o))for(const n of [.3,2.3,4.8,8,13]){
  const p=F.create(F.course(o,t))
  p.active=true
  for(let i=0;i<n*20;i++)F.advance(p,.05,{x:n===2.3?0:.4,y:n<5?-1:1,boost:true})
  assert(p.travel>0&&p.manual>0)
  fly(p)
 }
 const p=F.create(F.course(o,{x:1,z:0}))
 const dup=JSON.stringify(p);F.advance(p,3,{boost:true})
 assert.equal(JSON.stringify(p),dup)
 for(const y of [9,103])fly({...p,...p.route.gates[0],y})
})
test('极端路线和非法坐标不会造成超长路线；地形只记录高度色号',()=>{
 const o={x:1,z:0}
 for(const t of [o,{x:99,z:0},{x:NaN,z:0},{x:.5,z:0}])assert.throws(()=>F.course(o,t))
 const city={name:'灯塔',lots:Array(8).fill({height:0})}
 city.lots[4]={height:120,color:0,cells:[[120,0],[100,4],[98,4],[1,0]]}
 assert.deepEqual(F.record(city),{name:'灯塔',row:[[5,0,4],...Array(7).fill(null)]})
})
test('手操擦边经过不会误判，按航线穿越或反向穿越才会收集',()=>{
 const o={x:0,z:0},r=F.course(o,{x:0,z:-1}),start={x:0,z:0,y:45,yaw:0}
 r.gates=[{...start,z:-.04}];r.start=start
 const p=F.create(r);p.active=true;p.speed=43
 F.advance(p,.09,{boost:true})
 assert(!p.ended)
 F.advance(p,.09,{boost:true})
 assert(p.ended&&p.perfect===1)
 const q=F.create(r);q.active=true;q.x=.1;q.speed=43
 F.advance(q,.22,{boost:true});assert(!q.ended)
})
test('持续巡航千座岛，始终可停靠，只需记录附近航路',()=>{
 for(const x of [-1e9,1e9,0]){
  let p=F.create(F.course({x,z:x},F.routes({x,z:x})[0]))
  for(let i=1;i<=360;i++){
   const next=F.cruise(p)
   assert.equal(next.legs,i);assert(next.history.length<=17)
   assert.equal(next.x,p.x);assert.equal(next.z,p.z)
   assert.equal(next.route.gates.length,1)
   fly(next);p=next
  }
 }
})
