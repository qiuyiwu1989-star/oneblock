const assert=require('node:assert/strict')
global.window=global
for(const file of ['library','model','photo-engine','print'])require('../web/'+file+'.js')
const E=PhotoEngine,fromDisk=require('../samples/花园里的我.json')
assert.deepEqual(E.character(),fromDisk.parts)
assert.equal(B.revision(fromDisk.parts),fromDisk.revision)
assert.deepEqual(B.bom(fromDisk.parts),fromDisk.bom)
let seed=20261226
function choose(list){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return list[seed%list.length]}
function verify(parts){
 const {weak,last}=B.check(parts)
 const d=B.pack(0,0,parts)
 assert.equal(d.review_overhang_count,weak.length)
 assert(d.bom.every(row=>row.element_id&&row.design_id))
 assert.equal(d.bom.reduce((s,q)=>s+q.qty,0),parts.length)
 assert.equal(new Set(d.steps.flat()).size,parts.length)
 return last
}
for(const c of B.swatches)assert.equal(E.nearest(E.rgb(c)),c)
let count=0
for(const style of ['side','long','bun','cap'])for(const detail of ['stripe','jacket','solid'])
for(const scene of ['garden','sea','plain'])for(const glasses of [false,true])for(let n=0;n<20;n++){
 const params={style,detail,scene,glasses,face:choose([19,28,70,484,14]),shirt:B.swatches[n],pants:choose(B.swatches),hair:choose([0,72,70,28,19,14,484,320,15])}
 verify(E.character(params));count++
}
console.log('Pass:',count,'character variants')
const grid=Array.from({length:256},()=>E.rgb(choose(B.swatches)))
for(const depth of [1,2,3,5])for(const invert of [true,false])
for(const flat of [true,false])for(const budget of [4,8,10,16]){
 const last=verify(E.relief(grid,{depth,invert,flat,budget}))
 assert(last.every(a=>a.top>=2&&a.top<=depth+1))
 assert(last.every(a=>(B.types[a.part.id].family==='Tile')===flat))
 assert(new Set(last.map(a=>a.part.color)).size<=budget)
}
console.log('Pass: 64 relief variants')
