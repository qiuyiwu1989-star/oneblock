'use strict'
const assert=require('node:assert/strict')
global.window=global
for(const f of ['library','model','street-builds','street-review','street-brickwork','street-draw-core','street-passport','street-ldraw'])require('../web/'+f+'.js')
const StreetLDraw=require("../web/street-ldraw.js").create(B,LIB)
const {build,presets}=StreetDraw,blank=Shops.blank()
const opts=(mode,turn=0)=>({box:presets[mode],main:19,trim:4,mode,count:1,turn})
let tested=0
for(const mode of ['house','loft'])for(let w=6;w<=16;w++)for(let d=5;d<=16;d++)
for(const turn of [0,1,2,3])for(const count of [1,2,3]){
 const x=turn%2?d:w,z=turn%2?w:d
 const params={...opts(mode,turn),count,box:[x-1,z-1,0,0],trim:[4,85,1,70][turn],main:[29,19,15,212][(w+d)%4]}
 const result=build(blank,params)
 assert.equal(result.edits,result.parts.length-1)
 const info=B.check(result.parts)
 assert(info.max>=17*count+1)
 assert.deepEqual(new Set(result.added.flatMap(p=>{const a=[];B.cells(p,(x,z)=>a.push(x+z*16));return a})).has(0),true)
 for(const p of result.added)B.cells(p,(i,j)=>assert(i<x&&j<z))
 tested++
}
for(const mode of ['room','solid','stair','plate','tile'])for(const turn of [0,1,2,3]){
 const params=opts(mode,turn),a=build(blank,params),again=build(blank,params)
 assert.deepEqual(a,again)
 assert(StreetLDraw.convert(a).ok)
 const r=build(a.parts,{...opts('paint'),main:14})
 assert(r.edits>0)
 const take=build(r.parts,opts('take'))
 assert(take.parts.length<a.parts.length)
 assert.equal(blank.length,1)
}
for(const mode of ['paint','take'])assert.throws(()=>build(blank,opts(mode)))
for(const box of [[-1,0,8,8],[1,2,16,3],[1,1,3,2],[1,2,5.8,7],null])assert.throws(()=>build(blank,{...opts('house'),box}))
for(const count of [0,4,8,null])assert.throws(()=>build(blank,{...opts('house'),count}))
const tile=build(blank,{...opts('tile'),box:[0,0,15,15]})
assert.throws(()=>build(tile.parts,opts('house')))
for(const cap of [191,4,1,29,288,85]){
 const a=littleBuilder(cap)
 assert.equal(streetReview(a.parts).checks.length,0)
 assert.equal(B.check(a.parts).weak.length,0)
 assert(StreetLDraw.convert(a).ok)
 assert.deepEqual(a,littleBuilder(cap))
}
console.log('PASS · '+tested+' 户型与朝向，9 种工具、非法输入、护照 6 款图纸及 CAD 导出')
