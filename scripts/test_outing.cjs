'use strict'
const eq=require('node:assert/strict')
require('./street-kits.cjs');require('../web/street-brickwork.js');const G=require('../web/street-outing-core.js'),F=require('../web/street-fair-core.js')
let n=0
for(let i=0;i<4;i++)for(const s of B.swatches)for(const h of [0,72,70,28,19,14,484,320,15]){
 const a={...F.makers[n%3].avatar,style:['cap','bun','side','long'][n%4],hair:h,shirt:s,pants:B.swatches[n%B.swatches.length]}
 try{
 const parts=G.gift(a,F.makers[(n+1)%3].avatar,i).parts,chk=streetReview(parts)
 if(chk.checks.length)throw Error(JSON.stringify(chk.checks.slice(0,2)))
 }catch(e){console.log(a,e.message);process.exit(1)} n++
}


for(const goal of G.objectives){
 const a=G.recipe(0),b={plan:{...a,first:goal.name},done:[0,0]}
 const c=G.progress(b,goal.key,61)
 eq.deepEqual(c.done,[61,0]);eq.strictEqual(c,G.progress(c,goal.key,89));eq.deepEqual(b.done,[0,0])
}
eq.throws(()=>G.validate({...G.recipe(0),first:'下单'}))
eq.throws(()=>G.validate({...G.recipe(1),title:'http://abc'}))
eq.notEqual(G.adapt(G.recipe(0),'不要花，喜欢开车').first,'收一粒花种')
console.log('同行 · '+n+' 组相框与 '+G.objectives.length+' 个目标通过')
