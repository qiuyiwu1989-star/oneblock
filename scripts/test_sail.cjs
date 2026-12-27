#!/usr/bin/env node
'use strict'
// No simulator overrides. Both free steering and navigation exercise the public fixed-step model.
global.window=global
const assert=require('node:assert/strict')
for(const n of ['library','model','street-review','street-kit-check','street-brickwork','street-sail-core'])require('../web/'+n+'.js')
const C=SailCore,random=C.random(214)
assert.equal(C.stencils.length,7)
assert.deepEqual(C.normalize({hull:'x',paint:6,ink:-42,bits:'bad'}),C.normalize())
const revisions=new Set()
function check(settings){
 const work=C.build(settings),{check,parts,vessel,config,deck}=work
 assert.ok(check.ok&&check.flat===48)
 assert.equal(check.weak,0)
 assert.deepEqual(check.checks,[])
 assert.deepEqual(check.warnings,[])
 assert.deepEqual(check.sections.map(v=>v.components),[1,1])
 assert.deepEqual(check.sections.map(v=>v.contacts),[0,16])
 assert.deepEqual(vessel,parts.filter(p=>p.y>=3))
 assert.equal(check.sections[1].count,vessel.length)
 const paint=C.paints[config.paint],face=Array(128).fill(null)
 for(const p of vessel){
  const [w,d]=B.footprint(p)
  if(p.y<deck+8||p.y>=deck+32||p.x<4)continue
  assert.ok(p.z>=5&&p.z+d<=7&&p.x>=4&&p.x+w<=12&&B.types[p.id].plates===3)
  const y=7-(p.y-deck-8)/3
  for(let z=p.z;z<p.z+d;z++)for(let x=p.x;x<p.x+w;x++){
   const i=(z-5)*64+y*8+x-4
   assert.equal(face[i],null)
   face[i]=p.color
  }
 }
 assert.deepEqual(face,Array.from(config.bits.repeat(2),v=>v==='1'?config.ink:paint.cloth))
 return work
}
for(let hull=0;hull<3;hull++)for(let paint=0;paint<6;paint++)for(const {bits} of C.stencils){
 const settings={hull,paint,bits}
 const work=check(settings)
 assert.equal(revisions.has(work.check.revision),false)
 revisions.add(work.check.revision)
 assert.equal(C.build(work.config).check.revision,work.check.revision)
}
for(let i=0;i<160;i++){
 const bits=Array.from({length:64},()=>String(+(random()>.5))).join('')
 check({hull:i%3,paint:i%6,bits,ink:B.swatches[i%B.swatches.length]})
}
const home=C.bay({seed:180})
assert.deepEqual(home,C.bay({seed:180}))
assert.notDeepEqual(home,C.bay({seed:181}))
for(let seed=0;seed<100;seed++)for(let hull=0;hull<3;hull++){
 const map=C.bay({seed}),events=[]
 const s=C.voyage(map,{hull},0,(e,p)=>events.push([e,p?.i]))
 for(let i=0;i<60*120&&s.progress<9;i++){
  if(s.anchored)s.guide()
  s.step()
 }
 assert.equal(s.progress,9,'Unreachable route '+seed+' / '+hull)
 assert.deepEqual(events.map(v=>v[0]),['bottle','letter','bottle','letter','bottle','letter','bottle','letter','finish'])
 assert.deepEqual(events.map(v=>v[1]),[1,1,2,2,3,3,4,4,0])
 assert.ok(s.anchored)
 assert.ok(s.travelled>300)
}
for(let progress=0;progress<=9;progress++){
 const s=C.voyage(home,{},progress)
 if(progress%2===0){
  s.visit(3)
  for(let j=0;j<3600&&!s.anchored;j++)s.step()
  assert.equal(s.progress,progress)
  assert.ok(s.anchored)
 }
 if(s.progress<9){
  s.visit(-1)
  for(let j=0;j<5400&&s.progress===progress;j++)s.step()
  assert.ok(s.progress>progress)
 }
}
const captain=C.voyage(home,{})
captain.guide()
captain.step({steer:1,throttle:1})
assert.equal(captain.auto,false)
for(let j=0;j<3600;j++){
 captain.step({steer:j<600?.4:0,throttle:1})
 assert.ok(Math.hypot(captain.ship.x,captain.ship.z)<=home.radius+.001)
 for(const o of home.obstacles)assert.ok(C.distance(captain.ship,o)>=o.r+6.999)
}
captain.anchor()
const point={...captain.ship}
for(let i=0;i<60;i++)captain.step()
assert.equal(C.distance(point,captain.ship),0)
captain.reset();assert.equal(captain.ship.heading,0);assert.equal(captain.ship.speed,0)
console.log('造船出海 · 126 套预设、160 手绘帆面、300 条完整邮路、航图绕行及手动驾驶边界通过')
