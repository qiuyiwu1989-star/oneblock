'use strict'
const assert=require('node:assert/strict')
require('./street-kits.cjs')
for(const script of ['street-brickwork','street-builds','street-architect','street-infinity','street-atlas-core'])require('../web/'+script+'.js')
const W=StreetWorld,C=PocketAtlas
let n=0
function check(at,row){
 const parts=C.postcard(at,row).parts
 const t=streetReview(parts)
 assert.equal(t.checks.length,0,JSON.stringify(t.checks.slice(0,2)))
 assert(!B.check(parts).weak.length)
 n++
}
const at=W.region(0,0)
const saved=C.record(at,[...Shops.list,...[1,2,3].map(i=>({parts:Shops.blank()}))])
assert(C.valid(saved.row));check(at,saved)
assert(!C.valid([[3,41,22]]))
for(const a of [-1e9,-1,0,1,1e9])for(const b of [-1e9,-1,0,1,1e9]){
 const area=W.region(a,b)
 if(!area.home)check(area,C.record(area,W.generate(area)))
}
for(let style=0;style<6;style++){
 const area={...at,style}
 for(const wall of B.swatches)for(const roof of B.swatches){
  check(area,{row:saved.row.map((v,i)=>[i%5+1,wall,roof])})
 }
 for(let i=0;i<20;i++)check({...area,seed:i})
}
console.log(n+' 组掌心岛 · 覆盖边界街区、六种风景、全部墙色与屋顶组合')
