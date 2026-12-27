#!/usr/bin/env node
// No accounts, profiles, external catalogues or orders are opened by this test.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {B,LIB,Shops}=require('./street-server.cjs').library()
const C=require('../web/street-stockroom-core.js').create(B,LIB)
const L=require('../web/street-ldraw.js').create(B,LIB)
const M=require('../web/street-market-core.js')
const clone=x=>JSON.parse(JSON.stringify(x))
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const snapshot=read('data/colors/evidence.csv').trim().split(/\r?\n/).slice(1).map(s=>s.split(','))
const known=new Set()
for(const row of C.items){
  const {id,color,element_id,sets}=row
  assert.equal(B.ids(id,color)[0],element_id)
  assert.equal(C.describe(element_id),row)
  const evidence=snapshot.find(r=>r[0]===LIB.cross[id]&&+r[1]===color&&r[3]===element_id&&r[5]==='1')
  assert(evidence,element_id+' missing historical evidence')
  assert.equal(sets,Number(evidence[6]))
  for(const [i,k] of B.ids(id,color).entries()){
    assert(!known.has(k))
    known.add(k)
    assert.equal(C.describe(k).id,id)
    assert.equal(C.describe(k).color,color)
    assert.equal(C.describe(k).primary,!i)
  }
}
assert.equal(C.items.length,787)
assert.equal(new Set(C.items.map(r=>r.id)).size,38)
assert.equal(known.size,1154)
assert.equal(C.describe('900000000099').id,undefined)
// CSV/TSV. Repeated ID records require separate bins. Values are never rounded away.
const home=C.table('\uFEFF"元素号"\t数量\t仓位\r\n"300421"\t8\tA-1\n300421\t9\tA-2\n4109995\t0\tA-2\r\n')
assert.deepEqual(home,{300421:17})
assert.deepEqual(C.table('element_id,qty,notes\n300421,17,"box, ""A"""'),home)
assert.deepEqual(C.table('bin,element_id,available\nA,300421,2\nB,300421,3'),{300421:5})
assert.deepEqual(C.table('element_id,qty\n1,0\n'),{})
assert.deepEqual(C.table('element_id,qty\n0000001234,2'),{'0000001234':2})
assert.deepEqual(C.table('element_id,qty\n99999999999999,999999'),{'99999999999999':999999})
assert.deepEqual(M.parseOwned(C.csv(home)),home)
assert.deepEqual(C.merge(home,{300421:1,4109995:2}),{300421:18,4109995:2})
assert.deepEqual(home,{300421:17})
assert.throws(()=>C.merge(home,{300421:999999}))
assert.throws(()=>C.counts({300421:0.2}))
assert.throws(()=>C.counts({300421:NaN}))
assert.throws(()=>C.counts(JSON.parse('{"__proto__":2}')))
for(const invalid of [
  '', 'element_id,qty', 'element_id,qty\n,1', 'element_id,qty\n1,', 'element_id,qty\n1,1,1',
  'element_id,qty,数量\n1,2,3','element_id,qty\n3,2\n3,1','element_id,qty\n+123,1',
  'element_id,qty\n1,9E3','element_id,qty\n=cmd,9','element_id,qty\n300421,-1',
  'element_id,qty\n1,0.2', 'element_id,qty\n300421,1000000',
  'element_id,qty\n1,"2','element_id,qty\n"1"x,0','element_id,qty\n1,"2\n3"',
  'element_id,qty,bin\n3,2,A\n3,1,A','element_id,qty,bin\n3,2,\n3,1,B',
  'element_id,qty,bin\n1,999999,A\n1,1,B',
  'element_id,qty\n'+Array.from({length:4097},(_,i)=>i+',1').join('\n'),'X'.repeat(1500001)
])assert.throws(()=>C.table(invalid))
const quotes=C.table('元素号,单价,可用数\n4560183,0.68,3\n4211413,0.30,5',true)
assert.deepEqual(quotes,{4560183:{cents:68,available:3},4211413:{cents:30,available:5}})
for(const invalid of ['300421,0.225,1','300421,1,2.0','300421,-1,100','300421,1,0\n300421,2,10','300421,十,10']){
  assert.throws(()=>C.table('element_id,unit_price,available\n'+invalid,true))
}
// Compare the family scan and the two independent assembly consumers.
const [coffee,flowers]=Shops.list
const owned=C.demo(coffee,flowers)
const before=JSON.stringify([coffee.parts,flowers.parts,owned])
const original=C.scan(coffee,owned)
assert.equal(original.rev,'15b3c852')
assert.equal(original.self,286)
assert.equal(original.missing,4)
assert.equal(original.material,200)
assert.equal(original.rows[0].element_id,'4560183')
assert.equal(C.scan(flowers,owned).missing,0)
assert.equal(C.scan(coffee,owned,quotes).short,1)
assert.equal(C.scan(coffee,owned,quotes).material,272)
assert.equal(C.scan(coffee,owned,{}).material,null)
assert.equal(C.scan(coffee,owned,{}).short,4)
assert.equal(C.scan(flowers,owned,{}).material,0)
assert.deepEqual(C.table(C.csv(owned)),owned)
const checkTotals=(doc,available,table=null)=>{
  const a=C.scan(doc,available,table)
  const b=M.plan([M.packLine(B,doc)],'refill',available,table?new Map(Object.entries(table)):null)
  assert.equal(a.self,b.self_count)
  assert.equal(a.missing,b.supply_count)
  assert.equal(a.short||0,b.short_count)
  assert.equal(a.material,b.fees.parts_cents)
  assert.equal(a.total,b.part_count)
  for(const r of a.rows){
    const u=b.items.find(row=>row.element_id===r.element_id)
    assert.equal(u.self,r.self)
    assert.equal(u.supply,r.missing)
    assert.equal(u.subtotal_cents,r.cost)
    assert.equal(u.short,r.short||0)
  }
  assert(L.convert(doc).ok)
}
const options=C.replacements(coffee,'4560183',owned)
const split=options[0]
assert.equal(split.kind,'split')
assert.equal(split.count,4)
assert.deepEqual(split.used,[['4211413',8]])
assert.equal(split.scan.self,294)
assert.equal(split.scan.missing,0)
assert.equal(split.scan.rev,'50327ae2')
const [layer]=C.layers(coffee.parts,split.doc.parts)
assert.deepEqual([layer.x,layer.z,layer.right,layer.back,layer.y],[0,14,16,16,1])
assert.deepEqual([layer.before.length,layer.after.length],[4,8])
assert.deepEqual(C.layers(coffee.parts,[...coffee.parts].reverse()),[])
const twice=clone(coffee.parts)
for(const p of twice)if(p.id==='3004'&&p.color===19)p.color=4
const joined=C.layers(coffee.parts,twice)
assert(joined.length>2)
assert(joined.every((d,i)=>!i||d.y>joined[i-1].y))
assert.equal(joined.reduce((n,d)=>n+d.before.length,0),33)
assert(options.some(v=>v.kind==='colour'&&v.color===15&&v.scan.missing===0))
for(const v of options){
  C.verify(coffee.parts,v.doc.parts,v.kind==='split')
  assert.notEqual(v.scan.rev,original.rev)
  assert(!v.doc.parts.some(part=>coffee.parts.includes(part)))
  assert(B.check(v.doc.parts).weak.length<=B.check(coffee.parts).weak.length)
  if(v.kind==='colour'){
    assert.equal(v.doc.parts.length,coffee.parts.length)
    for(const [i,p] of coffee.parts.entries()){
      const expected={id:p.id,color:p.id==='87079'&&p.color===71?v.color:p.color,x:p.x,y:p.y,z:p.z,r:p.r}
      assert.deepEqual(v.doc.parts[i],expected)
    }
  }
  checkTotals(v.doc,owned)
}
assert.equal(JSON.stringify([coffee.parts,flowers.parts,owned]),before)
for(const d of [...Shops.list,...[0,1,2,3,4].map(n=>({parts:B.generate(n,2),name:'试验屋'}))]){
  checkTotals(d,owned)
  checkTotals(d,owned,quotes)
  checkTotals(d,C.inventoryFrom(d),{})
}
const together=M.plan([coffee,flowers].map(doc=>M.packLine(B,doc)),'refill',owned)
assert(together.self_count<original.self+flowers.parts.length)
assert(together.supply_count>4)
// Model-level fixtures, with and without a joint under the 2 x 4.
const part=(id,y=1,x=0,z=0,r=0,color=4)=>({id,color,x,y,z,r})
const build=(...parts)=>({name:'支撑测试',parts:[...Shops.blank(),...parts]})
const offer=(doc,owned)=>C.replacements(doc,'300121',owned).find(v=>v.kind==='split')
for(const r of [0,1]){
  const single=build(part('3001',1,3,5,r))
  const sub=offer(single,{300321:2})
  assert(sub)
  assert.equal(sub.doc.parts.length,3)
  C.verify(single.parts,sub.doc.parts,true)
  assert(!offer(single,{300321:1}))
  assert(!offer(single,{302221:2}))
  assert(!offer(single,{[B.ids('3003',1)[0]]:2}))
  const moved=clone(sub.doc.parts)
  moved[2][r?'z':'x']++
  assert.throws(()=>C.verify(single.parts,moved,true))
  const repainted=clone(sub.doc.parts)
  repainted[2].color=1
  assert.throws(()=>C.verify(single.parts,repainted,true))
  const start=build(part('3020',1,3,5,r))
  const tile=build(part('87079',1,3,5,r))
  assert.throws(()=>C.verify(start.parts,tile.parts,false))
}
const bridge=build(part('3022',1),part('3022',1,2),part('3001',2))
assert(!offer(bridge,{300321:2}))
const cantilever=build(part('3022',1),part('3001',2))
assert(!offer(cantilever,{300321:2}))
const alreadyUsed=build(part('3001'),part('3003',1,5))
assert(!offer(alreadyUsed,{300321:2}))
const stack=build(part('3001'),part('3001',4))
assert.equal(offer(stack,{300321:4}).count,1)
assert.equal(offer(stack,{300321:4,300121:1}).scan.missing,1) // just the base
const alias=build(part('3022'))
assert.equal(C.scan(alias,{4613974:2}).self,0)
assert.equal(C.scan(alias,{302221:2}).self,1)
const one=build(part('3001'))
const blue=B.ids('3001',1)[0]
const alternatives=C.replacements(one,'300121',C.inventoryFrom(build(part('3003'))),{
  300121:{cents:250,available:0},[blue]:{cents:60,available:1}
})
assert.equal(alternatives[0].color,1)
assert.equal(alternatives[0].scan.material,60)
assert.equal(alternatives[0].scan.short,0)
assert.throws(()=>C.replacements(coffee,'4560183',C.inventoryFrom(coffee)))
assert.throws(()=>C.validate({...one,revision:'00000000'}))
assert.throws(()=>C.validate(build(part('unknown'))))
assert.throws(()=>C.validate(build(part('__proto__'))))
assert.throws(()=>C.validate(build(part('3001',2))))
console.log('PASS 家庭零件箱 · 38 款 / 787 配色 / 1154 元素号 · 导入与合并、报价、支撑与接缝、模拟配色、材料篮和 LDraw 核对')
