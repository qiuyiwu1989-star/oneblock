'use strict'
// Read-only model and simulation checks. No browser, storage, account or network.
const assert=require('node:assert/strict')
global.window=global
for(const name of ['library','model','street-review','street-brickwork','street-kit-check','street-drive-core'])require('../web/'+name+'.js')
const C=global.DriveCore
let presets=0,drawings=0,fastest=Infinity,slowest=0,min=Infinity,max=0,laps=0,drifts=0
function vehicle(c){
 const v=C.build(c)
 assert(v.check.ok)
 assert.deepEqual(v.check.errors,[])
 assert.deepEqual(v.check.warnings,[])
 assert.equal(v.check.weak,0)
 assert.equal(v.check.flat,48)
 assert.equal(v.check.sections[1].contacts,16)
 assert.deepEqual(v.check.sections.map(s=>s.components),[1,1])
 assert.deepEqual(v.parts.filter(p=>p.y>=v.deck),v.vehicle)
 const model=C.figure(v)
 assert.equal(model.parts.length,v.vehicle.length)
 assert.equal(model.name,v.name)
 // Invert the road orientation and get the identical BOM rows and placements.
 for(const [i,p] of model.parts.entries()){
  const [w,d]=B.footprint(p)
  assert(p.x>=0&&p.z>=0&&p.x+w<=16&&p.z+d<=16&&p.y>=0)
  assert.deepEqual({...p,x:15-p.z-d,z:p.x-2,y:p.y+v.deck,r:p.r^1},v.vehicle[i])
 }
 assert.equal(model.parts[0].y,0)
 min=Math.min(v.parts.length,min);max=Math.max(v.parts.length,max)
}
for(let style=0;style<C.chassis.length;style++)
 for(let paint=0;paint<C.paints.length;paint++)
  for(let front=0;front<C.fronts.length;front++)
   for(let tail=0;tail<C.tails.length;tail++)
    for(const pattern of C.patterns){
     vehicle({style,paint,front,tail,bits:pattern.bits});presets++
    }
for(let i=0;i<256;i++){
 const bits=((131*i+349)%4096).toString(2).padStart(12,'0')
 vehicle({style:i%3,paint:i%8,front:Math.floor(i/4)%3,tail:Math.floor(i/12)%3,bits})
 drawings++
}
assert.deepEqual(C.read(()=>null),C.normalize())
assert.deepEqual(C.normalize({paint:1e9,style:-1,bits:'11',tail:'1',front:Infinity}),C.normalize())
for(let id=0;id<C.tracks.length;id++){
 const m=C.course(id),zero=m.at(0)
 assert.deepEqual(m.at(m.length),zero)
 assert(m.targets[0]<m.targets[1]&&m.targets[1]<m.targets[2])
 assert(m.road.every(p=>Math.abs(p.k)*(m.width+2)<.55&&Number.isFinite(p.pitch)&&Number.isFinite(p.bank)))
 assert.equal(C.validRecord(null,m),undefined)
 for(let style=0;style<C.chassis.length;style++)for(let mode=0;mode<7;mode++){
  const events=[]
  const sim=C.race(m,{style},(type,value)=>events.push([type,value])),a=sim.a
  assert.equal(sim.record(),undefined)
  for(let n=0;n<120/C.DT&&!sim.done;n++){
   const p=m.at(a.s+7)
   const aim=p.k*a.v*.79/(C.chassis[style].turn*.82)-.051*a.d-.64*(a.h+.12*a.slip)
   let turn=aim,drift=false
   if(mode===1)turn=Math.abs(aim)>.22?Math.sign(aim):0
   if(mode===2){drift=Math.abs(aim)>.3}
   if(mode===3)turn=1
   if(mode===4)turn=-1
   if(mode===5)turn=0
   if(mode===6&&n%503===0){
    const s=a.s,t=sim.time
    sim.recover()
    assert.equal(s,a.s);assert.equal(t,sim.time);assert.equal(a.d,0)
   }
   const prev=a.s
   sim.step({turn,gas:1,brake:mode===6&&n%730<69,drift})
   assert(a.s>=prev&&a.s<=m.length)
   assert(Math.abs(a.d)<m.width)
   assert(a.v>=0&&a.v<68)
   assert(Number.isFinite(a.h)&&Number.isFinite(a.slip))
  }
  assert(sim.done)
  if(mode<2)assert.equal(a.bumps,0)
  const record=sim.record()
  assert.equal(events.filter(e=>e[0]==='finish').length,1)
  assert.equal(events.filter(e=>e[0]==='split').length,3)
  assert(a.pads<=m.pads.length)
  assert.deepEqual(C.validRecord(JSON.parse(JSON.stringify(record)),m),record)
  assert.equal(C.validRecord({...record,track:id+1},m),undefined)
  assert(!C.validRecord({...record,frames:[[0,0,0],[1,Infinity,0]]},m).frames)
  assert.equal(C.sample(record,-1),undefined)
  assert.equal(C.sample(record,sim.time+1),undefined)
  let prev=-1
  for(let t=0;t<record.time;t+=.04){
   const p=C.sample(record,t)
   assert(p.s>=prev&&Math.abs(p.d)<m.width)
   prev=p.s
  }
  assert(Math.abs(C.sample(record,record.time).s-m.length)<.64)
  sim.step({turn:1,gas:1})
  assert.equal(sim.time,record.time)
  fastest=Math.min(fastest,sim.time);slowest=Math.max(slowest,sim.time)
  drifts+=a.drifts;laps++
 }
}
assert(drifts>0)
console.log('造车试驾通过',{presets,drawings,parts:[min,max],tracks:C.tracks.length,laps,drifts,seconds:[fastest.toFixed(2),slowest.toFixed(2)]})
