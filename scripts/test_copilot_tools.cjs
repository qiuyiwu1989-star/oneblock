'use strict'
const assert=require('node:assert/strict')
global.window=global
for(const n of ['library','model','street-review','street-builds','street-cohesion','street-finishes',
 'street-kit-check','street-kits','street-kit-shops','street-kit-camera','street-kit-sky','street-kit-carnival','street-copilot-tools'])require('../web/'+n+'.js')
const {merge,propose}=CopilotTools
const blank=Shops.blank(),hand=blank.concat([2,3,4,5].map(x=>({id:'3005',color:15,x,y:1,z:3,r:0})))
const geometry=parts=>parts.map(({color,...rest})=>rest)
const lock=parts=>parts.filter(p=>[0,17,18,19,20,37,38,39,40].includes(p.y)||p.z>=13)
const options=(parts,action,style=0)=>{
 const before=structuredClone(parts),risk=streetReview(parts)
 const out=propose(parts,action,style)
 assert.deepEqual(before,parts)
 assert(out.length<=3)
 const versions=new Set([B.revision(parts)])
 for(const v of out){
  assert(v.title&&v.note)
  const r=streetReview(v.parts),rev=B.revision(v.parts)
  assert(!versions.has(rev));versions.add(rev)
  assert(r.checks.length<=risk.checks.length&&r.weak<=risk.weak&&r.flat===risk.flat)
  assert(v.parts.every(p=>!parts.includes(p)))
  if(action==='palette')assert.deepEqual(geometry(v.parts),geometry(parts))
  if(action==='garden'){
   assert.deepEqual(v.parts.slice(0,parts.length),parts)
   assert([6,12].includes(v.parts.length-parts.length))
  }
  if(action==='simple')assert(v.parts.length<parts.length)
 }
 return out
}
assert.equal(options(hand,'simple')[0].parts.length,2)
for(let i=0;i<6;i++)assert(options(hand,'palette',i).length)
const beds=options(hand,'garden')
assert.equal(beds.length,3)
assert.equal(options(beds[1].parts,'garden').length,1)
assert.deepEqual(options(beds[0].parts,'garden'),[])
for(const parts of [null,[],[{}],hand.concat(hand[1]),hand.concat({...hand[1],y:111})])
 for(const a of ['palette','garden','simple'])assert.deepEqual(propose(parts,a),[])
assert.deepEqual(propose(hand,'order'),[])
assert.deepEqual(propose(hand,'palette',6),[])
assert.deepEqual(propose(blank,'simple'),[])
for(const {parts,id} of Shops.list){
 const [same,painted]=options(parts,'simple'),ref=Finishes.variants(id)
 assert.deepEqual(same.parts,ref.merged)
 assert.deepEqual(painted.parts,ref.combined)
 assert.equal(options(parts,'garden').length,['villa','florist'].includes(id)?0:3)
 for(let i=0;i<6;i++)assert(options(parts,'palette',i).length)
}
const K=StreetKits
for(const shop of K.list('shop'))for(const floor of K.list('floor'))for(const roof of K.list('roof')){
 const {parts,starts}=K.build([shop.key,floor.key,roof.key])
 const result=merge(parts)
 assert(result.parts.length<parts.length&&Number.isInteger(result.states))
 for(const a of ['simple','palette','garden']){
  const out=options(parts,a,1)
  assert(out.length)
  if(a==='simple')assert.deepEqual(result.parts,out[0].parts)
  for(const v of out){
   const report=KitCheck.run(v.parts,starts)
   assert(report.ok&&!report.warnings.length)
   assert.deepEqual(report.sections.map(s=>s.contacts),[0,12,12])
   assert.deepEqual(lock(v.parts),lock(parts))
   for(const i of [0,1,2])K.candidate(v.parts,i,'试收录')
  }
 }
}
console.log('通过搭建台的保色合砖、六种风景配色、左右花台、输入保护与非法样例。五家老店及 '+K.slots.reduce((n,s)=>n*K.list(s).length,1)+' 款工坊作品已验证，层间接口与收录功能保留。')
