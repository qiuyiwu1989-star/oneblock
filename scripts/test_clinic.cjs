#!/usr/bin/env node
// Deterministic verification. Uses in-memory library fixtures only.
'use strict'
const assert=require('node:assert/strict')
const {B,Shops}=require('./street-server.cjs').library()
const C=require('../web/street-clinic-core.js').create(B)
const part=(id,x=0,z=0,y=1,r=0,color=15)=>({id,x,y,z,r,color})
const work=(...loose)=>({name:'结构试验',parts:[part('91405',0,0,0),...loose]})
const keySort=items=>[...items].sort((a,b)=>a-b)
const groupsSorted=sets=>sets.map(keySort).sort((a,b)=>a[0]-b[0])
let checked=0,removed=0,planes=0
// Independent reference. Intersect pairs of rectangles rather than relying
// on the height map, then flood-fill anew for every possible missing part.
function compare(doc){
  const snapshot=JSON.stringify(doc),a=C.analyze(doc),report=a.report
  const {parts}=doc,{rows,summary,base,findings,edges,interfaces}=report
  const n=parts.length
  const rects=Array.from(parts,p=>{
    const t=B.types[p.id],w=p.r?t.w:t.l,d=p.r?t.l:t.w
    return {x:p.x,z:p.z,x1:p.x+w,z1:p.z+d,y:p.y,top:p.y+t.plates,peg:t.family!=='Tile'}
  })
  const graph=Array.from({length:n},()=>[]),pins=Array.from({length:n},()=>[])
  const knownEdges=new Map(edges.map(e=>[e.below+'_'+e.above,e.cells]))
  let count=0,interlocks=0,contacts=0
  for(let i=0;i<n;i++){
    const p=rects[i]
    let parents=0
    for(let j=0;j<n;j++){
      const q=rects[j]
      if(!q.peg||q.top!==p.y)continue
      const overlap=[]
      for(let z=Math.max(p.z,q.z);z<Math.min(p.z1,q.z1);z++){
        for(let x=Math.max(p.x,q.x);x<Math.min(p.x1,q.x1);x++)overlap.push(16*z+x)
      }
      if(overlap.length){
        assert.deepEqual(knownEdges.get(j+'_'+i),overlap)
        pins[i].push(...overlap);graph[i].push(j);graph[j].push(i)
        count++;parents++;contacts+=overlap.length
      }
    }
    assert.deepEqual(keySort(rows[i].pins),keySort(pins[i]))
    assert.equal(rows[i].parents.length,parents)
    if(parents>=2)interlocks++
  }
  assert.equal(edges.length,count)
  assert.equal(summary.contacts,contacts)
  assert.equal(summary.crossed,interlocks)
  assert.equal(summary.weak,B.check(parts).weak.length)
  assert.equal(summary.pieces,n)
  assert.equal(summary.steps,B.steps(parts).length)
  assert.equal(summary.priority+summary.review+summary.notes,findings.length)
  assert.equal(report.revision,B.revision(parts))
  const valid=new Set()
  B.steps(parts).forEach((step,i)=>{
    for(const p of step.items){
      const index=parts.indexOf(p)
      assert.equal(rows[index].step,i+1)
      valid.add(index)
    }
  })
  assert.equal(valid.size,n)
  function flood(remove=-1,minY=0){
    const seen=new Set(),groups=[]
    for(let i=0;i<n;i++){
      if(i===remove||seen.has(i)||rects[i].y<minY)continue
      const q=[i]
      seen.add(i)
      for(let at=0;at<q.length;at++){
        for(const j of graph[q[at]])if(!seen.has(j)&&j!==remove&&rects[j].y>=minY){q.push(j);seen.add(j)}
      }
      if(!q.includes(base))groups.push(q)
    }
    return groupsSorted(groups)
  }
  assert.throws(()=>a.removal(base))
  assert.throws(()=>a.removal(-1))
  assert.throws(()=>a.removal(n))
  for(let i=0;i<n;i++){
    if(i===base)continue
    const disconnected=flood(i)
    assert.deepEqual(groupsSorted(a.removal(i)),disconnected)
    assert.equal(rows[i].detached,disconnected.flat().length)
    assert.equal(rows[i].groups,disconnected.length)
    removed++
  }
  assert.throws(()=>a.lift(0))
  for(const cut of interfaces){
    const {y}=cut
    const answer=a.lift(y)
    const through=rows.filter((_,i)=>rects[i].y<y&&rects[i].top>y).map(r=>r.index)
    assert.deepEqual(answer.through,through)
    assert.equal(cut.crossing,through.length)
    assert.equal(cut.count,rects.filter(r=>r.y>=y).length)
    const independent=flood(-1,y)
    assert.equal(cut.groups,independent.length)
    if(through.length)assert.equal(answer.groups.length,0)
    else{
      assert.deepEqual(groupsSorted(answer.groups),independent)
      assert.deepEqual(keySort(answer.pins),keySort(pins.filter((_,i)=>parts[i].y===y).flat()))
      assert.equal(cut.contacts,answer.pins.length)
    }
    planes++
  }
  for(const issue of findings){
    assert(issue.targets.every(v=>rows[v]))
    assert([1,2,3].includes(issue.priority)&&issue.why.length&&issue.fix.length)
    if(issue.type==='neck'){
      const [upper,lower]=issue.targets
      assert.equal(rows[upper].pins.length,issue.contact)
      assert.deepEqual(rows[upper].parents,[lower])
      assert.equal(rows[upper].detached+1,issue.count)
    }
  }
  assert.equal(JSON.stringify(doc),snapshot)
  assert.equal(JSON.stringify(C.analyze(doc).report),JSON.stringify(report))
  checked++
  return a
}
const trial=compare(C.example()),repaired=compare(C.example(true))
assert.equal(trial.report.summary.pieces,13)
assert.equal(repaired.report.summary.pieces,16)
assert.equal(trial.report.summary.crossed,0)
assert.equal(repaired.report.summary.crossed,5)
assert.deepEqual(trial.report.findings.map(x=>x.type),['reach','seam','neck'])
assert.deepEqual(repaired.report.findings,[])
const seam=trial.report.findings.find(x=>x.type==='seam').seam
assert.deepEqual(seam,{axis:'x',plane:8,from:4,to:6,bottom:1,top:13})
const rotated=compare({parts:trial.doc.parts.map(p=>({...p,x:p.z,z:p.x,r:1-p.r})).reverse()})
assert.deepEqual(rotated.report.findings.find(x=>x.type==='seam').seam,{...seam,axis:'z'})
const bridged=compare({parts:trial.doc.parts.concat(part('3001',6,4,13))})
assert(!bridged.report.findings.some(x=>x.type==='seam'))
const small=compare(work(part('3005'),part('3005',0,0,4)))
assert.deepEqual(small.report.findings,[])
const shortWall=compare(work(part('3003'),part('3003',2),part('3003',0,0,4),part('3003',2,0,4)))
assert(!shortWall.report.findings.some(x=>x.type==='seam'))
// Side-by-side stacks do not interlock without a bridge. A lintel connects both.
const piers=[part('3003'),part('3003',2),part('3003',0,0,4),part('3003',2,0,4)]
const joined=compare(work(...piers,part('3020',0,0,7)))
const separated=compare(work(...piers))
assert.equal(joined.lift(4).groups.length,1)
assert.equal(separated.lift(4).groups.length,2)
assert.equal(joined.report.rows[1].detached,0)
assert.equal(separated.report.rows[1].detached,1)
const through=compare(work(part('3005'),part('3024',2),part('3024',2,0,2)))
assert.deepEqual(through.lift(2).through,[1])
const smooth=compare(work(part('3070b'),part('3024',1),part('3023b',0,0,2)))
assert.deepEqual(smooth.report.rows[3].parents,[2])
assert.equal(smooth.report.rows[1].covered,1)
assert.deepEqual(smooth.report.rows[1].children,[])
assert.equal(smooth.report.findings[0].type,'pin')
assert.equal(smooth.report.findings[0].priority,3)
const bridge=compare(work(part('3005'),part('3005',7),part('3460',0,0,4)))
assert.equal(bridge.report.findings[0].type,'span')
assert.equal(bridge.report.findings[0].priority,3)
assert(bridge.report.rows[3].margin<0)
const corner=compare(work(part('3005'),part('3005',3),part('3005',0,3),part('41539',0,0,4)))
assert(corner.report.rows[4].margin>1)
assert.equal(corner.report.findings[0].priority,1)
// A bounding rectangle alone would miss the off-axis unsupported corner.
const diagonal=compare(work(part('3005',0,0),part('3005',3,0),part('3005',0,3),part('3958',0,0,4)))
assert(diagonal.report.rows[4].margin>.5)
const gap=compare(work(part('3005',0,0),part('3005',0,0,4),part('3024',1,0),part('3023b',0,0,7)))
assert.equal(gap.report.rows[3].covered,1)
assert.equal(gap.report.rows[3].children.length,0)
for(const d of Shops.list)compare(d)
const coffee=C.analyze(Shops.list[0])
assert.equal(coffee.report.summary.crossed,81)
assert.equal(coffee.report.findings[0].targets.length,6)
assert.equal(coffee.report.findings[0].type,'reach')
assert.equal(coffee.lift(24).cut.groups,1)
assert.equal(coffee.lift(24).cut.count,108)
assert.equal(coffee.lift(24).cut.contacts,44)
for(let j=-4;j<=5;j++)compare({parts:B.generate(j,3)})
assert.throws(()=>C.analyze(null))
assert.throws(()=>C.analyze({parts:[]}))
assert.throws(()=>C.analyze({...trial.doc,revision:'bad'}))
assert.throws(()=>C.analyze(work(part('3001',0,0,9))))
assert.throws(()=>C.analyze(work(part('3001'),part('3002'))))
assert.throws(()=>C.analyze(work(part('3001',14))))
assert.throws(()=>C.analyze(work(part('3070b'),part('3005',0,0,2))))
const max=work()
for(let i=0;i<2499;i++)max.parts.push(part('3024',i%16,(i%256)>>4,(i>>8)+1))
const heavy=C.analyze(max)
assert.equal(heavy.report.summary.pieces,2500)
assert.equal(heavy.lift(1).groups.length,256)
assert.equal(heavy.report.rows[1].detached,9)
assert.equal(heavy.removal(1)[0].length,9)
assert.throws(()=>C.analyze({parts:max.parts.concat(part('3024'))}))
console.log('通过试拼诊所测试。'+checked+' 份模型，逐件移除 '+removed+' 次，独立核对 '+planes+' 个分层面，并验证 2500 件上限。')
