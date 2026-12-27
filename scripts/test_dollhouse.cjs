#!/usr/bin/env node
// Exhaustive offline checks. The same geometry drives the room and the order.
'use strict'
const assert=require('node:assert/strict')
global.window=global
for(const file of ['library','model','street-review','street-brickwork','street-kit-check','street-dollhouse-core']){
 require('../web/'+file+'.js')
}
const M=require('../web/street-mini-core.js')
const clinic=require('../web/street-clinic-core.js').create(B),D=StreetDollhouse
const revs=new Set(),segments=new Map()
const [hs,ps,rs]=[D.houses,D.palettes,D.rooms]
assert.deepEqual([hs.length,ps.length,rs.length],[4,6,6])
for(const entries of [hs,ps,rs])assert.equal(new Set(entries.map(v=>v.id)).size,entries.length)
assert.deepEqual(D.normalize(null),D.initial)
assert.deepEqual(D.normalize({house:'unknown',palette:'bogus',lower:true,upper:0}),D.initial)
for(let i=0;i<1200;i++){
 const c=D.pick(i)
 assert.deepEqual(c,D.pick(i))
 assert.deepEqual(c,D.normalize(c))
 assert.notEqual(c.lower,c.upper)
}
const example=D.build()
assert.deepEqual(example,D.build(example.config))
assert.notEqual(example.parts[0],D.build().parts[0])
function checkSegments(w){
 const {parts,ranges,check:c,config}=w
 assert.deepEqual(c.errors,[])
 assert.deepEqual(c.warnings,[])
 assert.ok(c.ok)
 assert.equal(c.weak,0)
 assert.equal(c.flat,48)
 assert.equal(c.count,parts.length)
 assert.equal(c.revision,B.revision(parts))
 assert.equal(c.revision,w.revision)
 assert.deepEqual(ranges.flat(),parts)
 assert.deepEqual(ranges.map(v=>v[0].y),[0,22,44])
 assert.deepEqual(c.sections.map(v=>v.components),[1,1,1])
 assert.deepEqual(c.sections.map(v=>v.contacts),[0,32,32])
 for(const [i,v] of ranges.entries()){
  // Changing one room must never silently alter the other room or roof.
  const key=[config.house,config.palette,i,[config.lower,config.upper,'roof'][i]].join('-')
  if(!segments.has(key))segments.set(key,v)
  else assert.deepEqual(segments.get(key),v)
 }
 const {history,weak}=B.check(parts)
 assert.deepEqual(history,parts)
 assert.deepEqual(weak,[])
 assert.equal(history.some(p=>B.footprint(p).every(n=>n===1)),false)
 const review=streetReview(parts)
 assert.equal(review.flat,48)
 assert.equal(review.weak,0)
 assert.deepEqual(review.checks,[])
 const analysis=clinic.analyze(w)
 assert.deepEqual(analysis.report.findings,[])
 assert.equal(analysis.report.revision,w.revision)
 for(const y of [22,44]){
  const cut=analysis.lift(y)
  assert.deepEqual(cut.through,[])
  assert.equal(cut.groups.length,1)
  assert.equal(cut.groups[0].length,parts.filter(p=>p.y>=y).length)
  assert.equal(cut.pins.length,32)
  assert.equal(new Set(cut.pins).size,32)
 }
 const bill=B.pack(0,0,parts)
 assert.equal(bill.revision,w.revision)
 assert.deepEqual(bill.steps.flat(),parts.map((_,i)=>i))
 assert.equal(bill.steps.length,c.steps)
 assert.equal(bill.bom.length,c.sku)
 const amounts=new Map()
 for(const v of ranges)for(const q of B.bom(v)){
  const key=q.id+'/'+q.color
  amounts.set(key,(amounts.get(key)||0)+q.qty)
 }
 for(const q of bill.bom){
  assert.ok(B.ids(q.id,q.color).includes(q.element_id))
  const key=q.id+'/'+q.color
  assert.equal(amounts.get(key),q.qty)
  amounts.delete(key)
 }
 assert.equal(amounts.size,0)
}
let trips=0
function walkRooms(w){
 const g=M.geometry(w.parts,true)
 assert.equal(g.rev,w.revision)
 assert.equal(g.inhabit,true)
 const solid=(x,z,y)=>g.solid[256*y+16*z+x]
 const levels=w.levels
 assert.deepEqual(levels.map(l=>l.id),[w.config.lower,w.config.upper])
 for(const [i,l] of levels.entries()){
  const {start,top,floor,grid,look}=l
  assert.deepEqual([l.index,start,floor,top],[i,i*22,i*22+3,(i+1)*22])
  assert.equal(grid.length,16)
  assert.ok(grid.every(row=>row.length===16))
  // The centre aisle and lateral route to the side window are literal voids.
  // The interaction faces real furniture, not a label on empty space.
  assert.equal(grid[look.z][look.x],0)
  assert.ok(Array.from({length:12},(_,dy)=>solid(look.x,look.z,floor+dy)).some(Boolean))
  const {x,z,y}=l.effect
  assert.ok(solid(x-.5,z-.5,y-1))
  assert.ok(y>floor)
  for(let k=y;k<top;k++)assert.equal(solid(x-.5,z-.5,k),0)
  for(let z=0;z<=l.spawn.z;z++)for(let x=7;x<10;x++)assert.equal(grid[z][x],1)
  for(let z=2;z<5;z++)for(let x=7;x<14;x++)assert.equal(grid[z][x],1)
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
   if(!grid[z][x])continue
   assert.ok(solid(x,z,floor-1))
   for(let h=0;h<12;h++)assert.equal(solid(x,z,floor+h),0)
  }
  const point=v=>({x:v.x+.5,z:v.z+.5,y:floor})
  const seat=point(l.spawn),target=point(l.target),windowPoint=point(l.windowSeat)
  const sim=M.simulation(g,seat)
  for(const dest of [target,windowPoint,seat]){
   assert.ok(g.free(dest.x,dest.z,dest.y))
   assert.ok(sim.go(dest))
   assert.ok(sim.route.every(p=>p.y===floor))
   for(let n=0;n<180&&sim.route.length;n++)sim.advance(.025)
   assert.ok(sim.range(sim.state,dest)<1e-5)
   assert.ok(sim.state.grounded)
   trips++
  }
 }
 // Also walk in from the pavement, climbing the single plate at the sill.
 const s=M.simulation(g,{x:8.5,z:14.5,y:2})
 for(let j=0;j<84;j++)s.advance(.025,{dz:-1})
 assert.ok(s.state.z<5&&s.state.grounded)
 assert.equal(s.state.y,levels[0].floor)
}
let min=Infinity,max=0,steps=[Infinity,0],sku=[Infinity,0]
const extend=(bounds,n)=>[Math.min(bounds[0],n),Math.max(bounds[1],n)]
for(const h of hs){
 let count=0,height
 for(const p of ps)for(const a of rs)for(const b of rs){
  const config={house:h.id,palette:p.id,lower:a.id,upper:b.id}
  try{
   const w=D.build(config)
   assert.deepEqual(w.config,config)
   assert.equal(w.name,h.name)
   assert.equal(revs.has(w.revision),false)
   revs.add(w.revision)
   checkSegments(w)
   walkRooms(w)
   min=Math.min(min,w.parts.length)
   max=Math.max(max,w.parts.length)
   steps=extend(steps,w.check.steps)
   sku=extend(sku,w.check.sku)
   height??=w.check.max
   assert.equal(w.check.max,height)
   count++
  }catch(error){
   console.error('配置',config)
   throw error
  }
 }
 console.log(h.name, count+' 种有效设计',height+' 板高')
}
assert.equal(revs.size,864)
assert.equal(segments.size,312)
assert.equal(trips,revs.size*6)
console.log(revs.size+' 款',min+'–'+max+' 件',sku.join('–')+' 种零件',steps.join('–')+' 步',
 '每件均至少占两格',trips+' 段家具与窗边行走、864 次从街沿入户通过')
