#!/usr/bin/env node
// Run the same bill, contact graph and Three.js rigs as the park.
// Tests the kit and the digital performance separately, with no WebGL or I/O.
'use strict'
const assert = require('node:assert/strict')
global.window = global
const T = global.THREE = require('../vendor/three.min.js')
for (const f of ['library','model','street-review','street-kit-check','street-brickwork','street-art','photo-engine','street-park-rides']) {
  require('../web/'+f+'.js')
}
const clinic = require('../web/street-clinic-core.js').create(B)
const stock = require('../web/street-stockroom-core.js').create(B,LIB)
const {rides,colors,build,mount,normalize} = StreetParkRides
const vector = (...xyz) => new T.Vector3(...xyz)
const revisions = new Set()
let nSteps=0, nParts=0, nFrames=0, picks=0, disposed=0, least=Infinity
assert.deepEqual(normalize(null),{ride:0,color:0})
assert.deepEqual(normalize({ride:-1,color:3.25}),{ride:0,color:0})
assert.deepEqual(normalize({ride:99,color:3}),{ride:0,color:3})
assert.equal(rides.length,3)
assert.equal(colors.length,4)

function kit(work) {
  const {parts,config,motion,stays,seats} = work
  const snap = build(config)
  assert.deepEqual(snap,work)
  assert.notEqual(snap.parts[0],parts[0])
  const boxes = new Set(parts)
  assert.equal(boxes.size,parts.length)
  assert.equal(seats.length,[6,4,4][config.ride])
  for (const row of [motion,stays,...seats.map(s=>s.parts)]) {
    assert.deepEqual(row,[...row].sort((a,b)=>a.y-b.y))
    for (const p of row) assert.ok(boxes.delete(p))
  }
  assert.ok(boxes.has(parts[0]))
  const {history,weak} = B.check(parts)
  assert.deepEqual(history,parts)
  assert.deepEqual(weak,[])
  const q = KitCheck.run(parts,[0])
  assert.ok(q.ok && q.max <= 60)
  assert.deepEqual(q.errors,[])
  assert.deepEqual(q.warnings,[])
  assert.equal(q.flat,48)
  assert.equal(q.sections[0].components,1)
  const {report} = clinic.analyze(work)
  assert.deepEqual(report.findings,[])
  assert.ok(!revisions.has(report.revision))
  revisions.add(report.revision)
  const doc = B.pack(0,0,parts)
  assert.equal(doc.revision,report.revision)
  assert.deepEqual(doc.steps.flat(),parts.map((_,n)=>n))
  const rows = stock.scan(work).rows
  assert.equal(rows.length,doc.bom.length)
  assert.equal(doc.bom.reduce((s,r)=>s+r.qty,0),parts.length)
  for (const r of rows) {
    assert.ok(r.sets >= 50)
    least = Math.min(least,r.sets)
  }
  let small=0
  for (const p of parts) {
    const [w,d] = B.footprint(p)
    assert.ok(w*d > 1)
    if (w*d===2) small++
  }
  assert.ok(small <= parts.length*.28)
  nParts+=parts.length
  nSteps+=doc.steps.length
}

// The wheel and pendulum rotate in X/Y, the carousel in X/Z. Project
// nominal brick boxes onto the common axis plus the other four face normals.
function overlaps(a,b) {
  const u=b.u-a.u,v=b.v-a.v,e=1e-6
  if (Math.abs(b.w-a.w)>=a.dw+b.dw-e ||
      Math.abs(u)>=a.x+b.x-e || Math.abs(v)>=a.y+b.y-e) return false
  const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.c*b.s-a.s*b.c)
  return Math.abs(u*a.c+v*a.s)<a.du+c*b.du+s*b.dv-e &&
    Math.abs(v*a.c-u*a.s)<a.dv+c*b.dv+s*b.du-e &&
    Math.abs(u*b.c+v*b.s)<b.du+c*a.du+s*a.dv-e &&
    Math.abs(v*b.c-u*b.s)<b.dv+c*a.dv+s*a.du-e
}
function rig(work) {
  const {group,seats,tick,pick,dispose} = mount(work)
  const scene=new T.Scene()
  scene.add(group)
  const ride=work.config.ride, horizontal=ride===1
  const byPart = new Map()
  const resources = new Set()
  group.traverse(o=>{
    if (o.isInstancedMesh) {
      resources.add(o)
      if (o.geometry.type==='LatheGeometry') return
      for (const p of o.userData.refs) if (p) {
        assert.ok(!byPart.has(p))
        byPart.set(p,o)
      }
    } else if (o.isMesh) {
      resources.add(o.material)
      resources.add(o.geometry)
    }
  })
  assert.equal(byPart.size,work.parts.length-work.stays.length)
  for (const resource of resources) resource.addEventListener('dispose',()=>{
    assert.ok(resources.delete(resource))
    disposed++
  })

  const groups = new Map()
  function box(node,x,y,z,width,height,depth,label) {
    if (!groups.has(node)) groups.set(node,[])
    const shape={node,centre:vector(x,y,z),pos:vector(),du:width/2,
      dv:(horizontal?depth:height)/2,dw:(horizontal?height:depth)/2,label}
    groups.get(node).push(shape)
  }
  for (const p of work.parts) {
    if (work.stays.includes(p)) continue
    const [w,d]=B.footprint(p),h=B.types[p.id].plates*.4
    const item=byPart.get(p)
    assert.ok(item)
    box(item.parent,p.x+w/2-8,p.y*.4+h/2,p.z+d/2-8,w,h,d,[p.x,p.y,p.z,p.id].join('/'))
  }
  const guests=seats.map((seat,i)=>{
    // Full seating clearance, plus an actual miniature of a guest.
    box(seat,0,1.05,0,1.5,2.1,1.5,'guest '+i)
    const guest=StreetArt.actor({...PhotoEngine.defaults,shirt:i%2?4:1})
    guest.scale.setScalar(.345)
    guest.userData.pose(false,false,.016)
    seat.add(guest)
    return guest
  })
  const all=[...groups.values()]
  for (let j=0;j<=96;j++) {
    const a=ride===2?(j/96-.5)*1.7:j/96*Math.PI*2
    tick(a)
    scene.updateMatrixWorld(true)
    nFrames++
    for (const list of all) {
      const m=list[0].node.matrixWorld
      assert.ok(m.elements.every(Number.isFinite))
      const c=m.elements[0],s=m.elements[horizontal?2:1]
      for (const b of list) {
        const p=b.pos.copy(b.centre).applyMatrix4(m)
        b.c=c;b.s=s
        b.u=p.x;b.v=horizontal?p.z:p.y;b.w=horizontal?p.y:p.z
        b.x=Math.abs(c)*b.du+Math.abs(s)*b.dv
        b.y=Math.abs(s)*b.du+Math.abs(c)*b.dv
      }
    }
    for (let i=0;i<all.length;i++) for (let k=0;k<i;k++) {
      for (const x of all[i]) for (const y of all[k]) if (overlaps(x,y)) {
        assert.fail(work.name+' at '+a+' overlaps '+x.label+' and '+y.label)
      }
    }
    for (const [i,seat] of seats.entries()) {
      const pos=seat.getWorldPosition(vector()),s=work.seats[i]
      const up=vector(0,1,0).transformDirection(seat.matrixWorld)
      if (ride===2) assert.ok(Math.abs(up.x+Math.sin(a))<1e-6)
      else assert.ok(up.y>.99999)
      if (ride===1) {
        assert.ok(Math.abs(Math.hypot(pos.x,pos.z+1)-4)<1e-6)
        assert.ok(pos.y>6.62 && pos.y<7.78)
      } else {
        const expected=vector(s.x-8,.4*(s.y-work.pivot.y),s.z-8)
        expected.applyAxisAngle(vector(0,0,1),a)
        expected.y+=work.pivot.y*.4
        if (!ride) expected.z+=3.06
        assert.ok(expected.distanceTo(pos)<1e-6)
      }
    }
  }
  // Pick every seat, first full, then empty, after a nontrivial scene transform.
  group.position.set(-12,.38,7);group.rotation.y=.24
  for (const [i,seat] of seats.entries()) {
    tick(ride===1?-i*Math.PI/2:.14)
    scene.updateMatrixWorld(true)
    const centre=seat.localToWorld(vector(0,1.02,0))
    const dir=vector(0,0,-1).transformDirection(seat.matrixWorld)
    const rc=new T.Raycaster(centre.clone().addScaledVector(dir,-8),dir)
    assert.equal(pick(rc),i)
    guests[i].removeFromParent()
    assert.equal(pick(rc.ray),i)
    picks+=2
    seat.add(guests[i])
  }
  assert.equal(pick(new T.Raycaster(vector(0,150,0),vector(0,1,0))),-1)
  tick(NaN)
  dispose();dispose()
  assert.equal(scene.children.length,0)
  assert.equal(resources.size,0)
  for (const guest of guests) {
    assert.equal(guest.parent,null)
    StreetArt.dispose(guest)
  }
  assert.deepEqual(work,build(work.config))
}

for (const ride of rides.keys()) {
  const counts=[]
  for (const color of colors.keys()) {
    const work=build({ride,color})
    kit(work)
    rig(work)
    counts.push(work.parts.length)
  }
  console.log(rides[ride],counts.join(' / ')+' 件')
}
assert.equal(revisions.size,12)
console.log(revisions.size+' 款',nParts+' 件',nSteps+' 步',nFrames+' 帧',picks+' 次点选',
  '最少收录 '+least+' 套',disposed+' 项资源已释放。图纸、装配、座舱净空及动画检查通过')


// Horizontal world-space sweep, valid for ANY phase of the three rides.
// Test corner extrema, including exposed studs, rather than assuming they
// all spin at a common rate. Placement here is the default promenade.
function sweep(work,x0,yaw) {
  const {config,pivot,motion,stays,seats,parts}=work
  const c=Math.cos(yaw),s=Math.sin(yaw)
  let left=Infinity,right=-Infinity
  function cover(x,dx=0) {
    left=Math.min(left,x0+x-dx)
    right=Math.max(right,x0+x+dx)
  }
  for(const p of parts) {
    if(stays.includes(p)) continue
    const seat=seats.find(q=>q.parts.includes(p))
    const [w,d]=B.footprint(p),t=B.types[p.id]
    const h=t.plates*.4+(t.family==='Tile'?0:.22)
    for(const x of [p.x-8,p.x+w-8])for(const z of [p.z-8,p.z+d-8]){
      if(!seat&&!motion.includes(p)) cover(x*c+z*s)
      else if(config.ride===1) cover(-s,Math.hypot(x,z+1))
      else if(!config.ride&&seat) {
        const radius=Math.hypot(seat.x-8,(seat.y-pivot.y)*.4)
        cover((x+8-seat.x)*c+(z+3.06)*s,radius*c)
      } else for(const y of [(p.y-pivot.y)*.4,(p.y-pivot.y)*.4+h]) {
        if(config.ride===0)cover(z*s,Math.hypot(x,y)*c)
        else {
          const a=Math.atan2(-y,x)
          for(const u of [-.85,.85,a,a+Math.PI,a-Math.PI])if(Math.abs(u)<=.85) {
            cover((x*Math.cos(u)-y*Math.sin(u))*c+z*s)
          }
        }
      }
    }
  }
  return {left,right}
}
let gapCar=Infinity,gapShip=Infinity
for(const color of colors.keys()){
  const rims=[[0,.025],[-21,.18],[23,-.145]].map(([x,yaw],ride)=>sweep(build({ride,color}),x,yaw))
  gapCar=Math.min(gapCar,rims[0].left-rims[1].right)
  gapShip=Math.min(gapShip,rims[2].left-rims[0].right)
}
assert.ok(gapCar>1.5 && gapShip>.65)
console.log('保守水平净距',gapCar.toFixed(3),'格 /',gapShip.toFixed(3),'格')
