#!/usr/bin/env node
'use strict'
const assert=require('node:assert/strict')
global.window=global
for (const file of ['library','model','photo-engine','street-builds','street-review','street-cohesion']) {
  require('../web/'+file+'.js')
}
assert.equal(typeof window.Cohesion?.compact,'function')

// Rebuild all occupied plate cells, including hidden interfaces, without using the
// production footprint, collision, support or review helpers. Order is irrelevant.
function inspect(parts) {
  const cells=new Map(), pieces=[], risks=new Set()
  let weak=0
  const base=parts.filter(p=>p.y===0)
  assert.equal(base.length,1)
  assert.equal(base[0].id,'91405')
  for (const p of parts) {
    const t=B.types[p.id]
    assert.ok(t && B.ids(p.id,p.color).length,'未映射的零件 '+JSON.stringify(p))
    assert.ok([p.x,p.z,p.y,p.r].every(Number.isInteger) && [0,1].includes(p.r))
    const w=p.r?t.w:t.l, d=p.r?t.l:t.w, h=t.plates
    assert.ok(p.x>=0 && p.z>=0 && p.y>=0 && p.x+w<=16 && p.z+d<=16 && p.y+h<=120)
    const footprint=[]
    for (let z=p.z;z<p.z+d;z++) for (let x=p.x;x<p.x+w;x++) {
      const k=p.y*256+z*16+x
      footprint.push(k)
      for (let dy=0;dy<h;dy++) {
        const i=k+dy*256, face=dy<h-1?'body':t.family==='Tile'?'smooth':'stud'
        assert.ok(!cells.has(i),'格子重叠 '+i)
        cells.set(i,p.color+'/'+face)
      }
    }
    pieces.push({p,footprint,w,d,h})
  }
  for (const {p,footprint,w,d,h} of pieces) {
    if (!p.y) continue
    const count=footprint.filter(i=>cells.get(i-256)?.endsWith('/stud')).length
    assert.ok(count,'悬空零件 '+JSON.stringify(p))
    if (count*2<w*d) weak++
    if (count*2<w*d || (w*d>1 && count===1)) {
      risks.add([p.x,p.z,p.y,w,d,h,p.color,B.types[p.id].family,count].join('/'))
    }
  }
  return {base,cells,risks,weak}
}

function compare(before,after) {
  assert.deepEqual(after.base,before.base,'底板改变')
  assert.equal(after.cells.size,before.cells.size,'总体积改变')
  for (const [i,cell] of before.cells) {
    assert.equal(after.cells.get(i),cell,'覆盖、颜色或凸点/光面改变，x,z,y = '+[i%16,(i>>4)%16,i>>8])
  }
  // Existing overhangs can remain, but fixing one must not excuse another.
  for (const risk of after.risks) assert.ok(before.risks.has(risk),'新增支撑风险 '+risk)
}

function verifyPack(parts,after) {
  const doc=B.pack(0,0,parts)
  assert.equal(doc.review_overhang_count,after.weak)
  assert.equal(streetReview(parts).checks.length,after.risks.size)
  assert.deepEqual(doc.steps.flat().sort((a,b)=>a-b),parts.map((_,i)=>i))
  const counts=new Map()
  for (const p of parts) {
    const key=p.id+'/'+p.color
    counts.set(key,(counts.get(key)||0)+1)
  }
  for (const row of doc.bom) {
    const key=row.id+'/'+row.color
    assert.ok(row.design_id && B.ids(row.id,row.color).includes(row.element_id))
    assert.equal(row.qty,counts.get(key))
    counts.delete(key)
  }
  assert.equal(counts.size,0)
}

let tested=0,total=0,result=0,oldRisks=0,newRisks=0
function check(name,parts) {
  try {
    B.check(parts)
    const copy=structuredClone(parts), before=inspect(copy)
    const out=Cohesion.compact(parts)
    assert.deepEqual(parts,copy,'修改了原始输入')
    assert.ok(Array.isArray(out),'compact 必须返回零件数组')
    const after=inspect(out)
    compare(before,after)
    verifyPack(out,after)
    tested++;total+=parts.length;result+=out.length
    oldRisks+=before.risks.size;newRisks+=after.risks.size
    return out
  } catch (err) {
    err.message=name+' · '+err.message
    throw err
  }
}

const p=(id,x,z,y,r=0,color=4)=>({id:String(id),x,z,y,r,color})
check('单独底板',Shops.blank())
const block=Shops.blank().concat(Array.from({length:8},(_,i)=>p(3005,12+i%4,14+(i>>2),1)))
assert.ok(check('可合并的 2×4 红砖',block).length<block.length,'未合并同色 1×1 砖')
check('光面与凸点相邻，叠层同色',[
  ...Shops.blank(),p('3070b',0,0,1),p(3024,1,0,1),p(3024,2,0,1),p('3070b',3,0,1),
  p(3024,1,0,2),p(3024,2,0,2),p(3024,1,0,3),p(3024,2,0,3)
])
check('旋转桥跨、既有悬挑与单点支撑',[
  ...Shops.blank(),p(3005,2,2,1),p(3005,2,5,1),p(3010,2,2,4,1,1),
  p(3005,8,3,1),p(3622,8,3,4),p(3005,8,8,1),p(3004,8,8,4,1),
  p(3005,12,12,1),p(3005,13,12,1),p(3005,14,12,1,0,1)
])
for (const shop of Shops.list) check(shop.name,shop.parts)
check('咖啡店门前添花',Shops.list[0].parts.concat(Shops.flower(14,11,4)))
for (const [x,z] of [[0,0],[2,-3],[-5,9]]) check('程序街区 '+[x,z],B.generate(x,z))

const E=PhotoEngine
for (const options of [
  {},{style:'long',detail:'jacket',scene:'sea',glasses:true,face:28,hair:0},
  {style:'cap',scene:'plain',detail:'solid',pants:19},{style:'bun',shirt:14,glasses:true}
]) check('人仔 '+JSON.stringify(options),E.character(options))
const grid=Array.from({length:256},(_,i)=>E.rgb([0,15,322,4,14,2,70,72][(i%16+3*(i>>4))%8]))
for (const depth of [1,5]) for (const flat of [true,false]) for (const invert of [true,false]) {
  check('浮雕 '+[depth,flat,invert],E.relief(grid,{depth,flat,invert,budget:8}))
}
console.log('合并验收通过，'+tested+' 个模组，'+total+' → '+result+' 件，支撑提醒 '+oldRisks+' → '+newRisks+'，无新增风险。')
