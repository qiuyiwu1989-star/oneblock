#!/usr/bin/env node
// The souvenir must stand on its own, with neither the 3D park nor a player record.
'use strict'
const assert = require('node:assert/strict')
global.window = global
for (const file of ['library','model','photo-input','street-review','street-kit-check','street-brickwork','street-park-prize']) {
  require('../web/' + file + '.js')
}
const clinic=require('../web/street-clinic-core.js').create(B)
const stock=require('../web/street-stockroom-core.js').create(B,LIB)
const {build}=StreetParkPrize
const {hair,face,shirt,pants}=PhotoInput.palettes
const styles=['side','long','bun','cap'],details=['stripe','jacket','solid']
const names=['草莓汽水','薄荷海盐','柠檬奶油','星空葡萄'],hulls=[4,322,25,85]
const set=new Set(),all=new Set()
const sample={hair:70,face:19,shirt:29,pants:288,style:'bun',detail:'jacket',glasses:false}
const other={hair:0,face:28,shirt:322,pants:72,style:'cap',detail:'stripe',glasses:true}
assert.deepEqual(build(null,{style:'bad',face:-1,glasses:'yes'},-6),build())
assert.deepEqual(build({...sample,name:'不要写入样图',id:'no-id'},other,1),build(sample,other,1))
assert.notDeepEqual(build(sample,other,1),build(other,sample,1))
assert.notEqual(build().parts[0],build().parts[0])

let min=Infinity,max=0,minSets=Infinity,total=0,nSteps=0
function verify(left,right,color) {
  const work=build(left,right,color)
  const {name,source,parts}=work
  assert.equal(name,'海盗船双人纪念照 · '+names[color])
  assert.equal(source,'海边游乐园')
  assert.deepEqual(Object.keys(work).sort(),['name','parts','source'])
  const {weak,history}=B.check(parts)
  assert.deepEqual(weak,[])
  assert.deepEqual(parts,history)
  const q=KitCheck.run(parts,[0])
  assert.equal(q.max,60)
  assert.equal(q.flat,48)
  assert.deepEqual(q.errors,[])
  assert.deepEqual(q.warnings,[])
  assert.equal(q.sections[0].components,1)
  const {report}=clinic.analyze(work)
  assert.deepEqual(report.findings,[])
  const doc=B.pack(0,0,parts)
  assert.equal(doc.revision,report.revision)
  assert.deepEqual(doc.steps.flat(),parts.map((_,n)=>n))
  const rows=stock.scan(work).rows
  assert.equal(doc.bom.length,rows.length)
  for (const r of rows) {
    assert.ok(r.sets>=50)
    minSets=Math.min(minSets,r.sets)
  }
  // Read the actual part surfaces, including features that disappear if
  // both players accidentally share the same clothing object or palette.
  const grid=new Uint16Array(256*q.max).fill(65535)
  for (const p of parts) {
    const [w,d]=B.footprint(p)
    assert.ok(w*d>=2)
    B.cells(p,(x,z)=>{
      for (let y=p.y;y<p.y+B.types[p.id].plates;y++) grid[x+16*z+256*y]=p.color
    })
  }
  const at=(x,y,z)=>grid[x+16*z+256*y]
  for (const [x,a] of [[1,left],[9,right]]) {
    const contrast=a.shirt===15?1:15
    assert.equal(at(x+1,13,9),a.pants)
    assert.equal(at(x+2,15,7),a.shirt)
    assert.equal(at(x+2,17,7),a.detail==='solid'?a.shirt:contrast)
    assert.equal(at(x+2,20,7),a.detail==='jacket'?contrast:a.shirt)
    assert.equal(at(x+2,26,9),a.face)
    assert.equal(at(x+1,28,9),0)
    assert.equal(at(x+4,28,9),0)
    assert.equal(at(x+3,31,9),a.glasses?0:a.face)
    assert.equal(at(x+3,33,4),a.hair)
    assert.equal(at(x+2,33,9),a.style==='side'?a.hair:a.face)
    assert.equal(at(x,26,9),a.style==='long'?a.hair:a.face)
    assert.equal(at(x+3,39,6),a.style==='bun'?a.hair:65535)
    assert.equal(at(x,37,10),a.style==='cap'?a.shirt:65535)
    set.add([a.hair,a.face,a.style,a.detail,a.glasses].join())
    all.add([a.shirt,a.pants].join())
  }
  // Ship's lamps, skull, flag and both points of light in the sky.
  assert.equal(at(0,17,11),191)
  assert.equal(at(15,17,11),191)
  assert.equal(at(5,14,12),15)
  assert.equal(at(6,14,12),0)
  assert.equal(at(9,14,12),0)
  assert.equal(at(7,17,12),hulls[color])
  assert.equal(at(2,43,1),191)
  assert.equal(at(13,43,1),191)
  min=Math.min(min,parts.length)
  max=Math.max(max,parts.length)
  total+=parts.length
  nSteps+=q.steps
}
const combinations=hair.length*face.length*styles.length*details.length*2
function avatar(k,look){
  let n=k
  function pick(list){
    const value=list[n%list.length]
    n=Math.floor(n/list.length)
    return value
  }
  return {hair:pick(hair),face:pick(face),style:pick(styles),detail:pick(details),glasses:pick([true,false]),
    shirt:shirt[look%shirt.length],pants:pants[Math.floor(look/shirt.length)%pants.length]}
}
// Cover every hair / face / style / pattern / glasses combination and
// every clothing colour pair. This is not their huge Cartesian product.
const n=Math.max(combinations,shirt.length*pants.length)
for (let i=0;i<n;i++)verify(avatar(i,i),avatar((403*i+19)%n,53*i+19),i%4)
assert.equal(set.size,combinations)
assert.equal(all.size,shirt.length*pants.length)
console.log('双人纪念照',set.size+' 种面容与装扮',all.size+' 对衣裤色',min+'–'+max+' 件',
  total+' 件位置',nSteps+' 步','最少收录 '+minSets+' 套。两位人仔、图纸、配色和装配通过')

