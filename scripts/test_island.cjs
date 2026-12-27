#!/usr/bin/env node
// Pure model checks. The route solver uses only normal controls; no teleport or state overrides.
'use strict'
const assert=require('node:assert/strict')
global.window=global
for(const name of ['library','model','street-review','street-kit-check','street-island-core'])require('../web/'+name+'.js')
const C=IslandCore
const revisions=new Set()
for(const i of [0,1,2]){
 const prize=C.prize(i)
 const result=KitCheck.run(prize.parts,[0])
 assert.ok(result.ok&&result.flat===48&&!result.weak&&result.crossed>0)
 assert.equal(result.sections[0].components,1)
 assert.deepEqual(result.checks,[])
 assert.deepEqual(result.warnings,[])
 assert.deepEqual(C.prize(i),prize)
 for(const part of prize.parts)assert.ok(B.ids(part.id,part.color).length)
 revisions.add(result.revision)
 console.log(prize.name,prize.parts.length,'件',result.steps,'步',result.revision)
}
assert.equal(revisions.size,3)
assert.equal(C.clock(90.516),'01:30.51')
assert.equal(C.clock(0),'00:00.00')
const home=C.course({seed:71})
assert.deepEqual(home,C.course({seed:71},1))
assert.notDeepEqual(home,C.course({seed:72},1))
assert.notDeepEqual(home,C.course({seed:71},2))
assert.equal(C.course({},-7).index,1)
assert.equal(C.course({},Infinity).index,1)
assert.equal(C.course({},1000000000).index,99999)
function drive(s){
 const a=s.a,p=s.pads[s.stage],next=s.pads[Math.min(s.pads.length-1,p.i+1)]
 if(p.kind==='dock'&&a.z<p.z&&!s.bridge)assert.equal(s.build(s.level.index%3),true)
 let tx=next.x
 if(p.gem!==undefined&&!s.found[p.gem])tx=p.x+s.level.pickups[p.gem].x
 if(p.kind==='bridge')tx=p.x
 const x=Math.min(.95,Math.max(-.95,(tx-a.x)*.39)),z=p.kind==='goal'&&a.z<p.z?0:-1
 const jump=!s.assist&&!['dock','bridge','spring','goal'].includes(p.kind)&&a.pad===p.i&&a.z<p.z-p.d/2+1.3
 s.step({x,z,jump})
}
function run(level,assist){
 const events=[],s=C.game(level,assist,e=>events.push(e))
 for(let j=0;j<120;j++)s.step()
 assert.equal(s.time,0)
 assert.equal(s.build(),false)
 for(let j=0;j<4000&&!s.won;j++)drive(s)
 assert.ok(s.won,'unreachable course '+level.id+' '+assist)
 assert.equal(s.stars,level.pickups.length)
 assert.equal(s.falls,0)
 assert.equal(s.bridge,1)
 assert.equal(s.bridgeColor,level.index%3)
 assert.equal(s.checkpoint,8)
 assert.equal(events.filter(e=>e==='checkpoint').length,2)
 for(const k of ['win','build','built','spring'])assert.equal(events.filter(e=>e===k).length,1)
 assert.equal(events.filter(e=>e==='star').length,10)
 assert.ok(events.includes('crack')&&events.includes('jump'))
 assert.equal(s.progress,1)
 assert.ok(s.record.length<=5400&&s.record.every(Number.isInteger))
 const t=s.time
 s.step({jump:true});s.reset(true)
 assert.equal(s.time,t)
 assert.equal(s.falls,0)
 return [t,s.record]
}
for(let i=1;i<=500;i++){
 const level=C.course({seed:600+i},(i-1)%13+1)
 const before=JSON.stringify(level)
 for(const mode of [true,false])run(level,mode)
 assert.equal(JSON.stringify(level),before)
}
assert.deepEqual(run(home,true),run(home,true))
// A fragile platform returns after dropping. Checkpoint and collected stars survive a fall.
const s=C.game(home)
for(let i=0;i<3000&&s.a.pad!==9;i++)drive(s)
assert.equal(s.a.pad,9)
const stars=s.stars
for(let i=0;i<600&&!s.falls;i++)s.step()
assert.equal(s.falls,1)
assert.equal(s.a.pad,8)
assert.equal(s.stage,8)
assert.equal(s.stars,stars)
assert.equal(s.pads[9].alive,true)
assert.equal(s.build(2),false)
for(let j=0;j<4000&&!s.won;j++)drive(s)
assert.equal(s.won,true)
assert.equal(s.stars,10)
console.log('云端乐园 · 500 条路线 × 两种起跳模式均可全收集，搭桥、弹射、重生、奖品检查通过')
