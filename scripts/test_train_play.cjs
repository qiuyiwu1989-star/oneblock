'use strict'
const a=require('node:assert/strict'),test=require('node:test')
require('./street-kits.cjs')
for(const f of ['brickwork','infinity','train-cars','series-core'])require('../web/street-'+f+'.js')
global.StreetMarketCore=require('../web/street-market-core.js')
const R=require('../web/street-train-core.js')
test('海岛通票能还原风景和车厢，同时不包含玩家身份、邀请和图片',()=>{
 for(let i=0;i<2400;i++){
  const r={seed:i===1?0xffffffff:i*701,round:i===0?0xffffffff:i*3,style:i%6,selfId:'PRIVATE',people:[{car:i%4+1,color:i%6,id:'PRIVATE',name:'ME',avatar:{},image:'TEST'}]}
  const code=R.ticket(r),data=R.decode(code)
  a.equal(data.destination.style,r.style)
  a.equal(data.destination.id,R.journey(r.seed,r.round,r.style).id)
  a(data.destination&&!data.destination.motif&&!data.destination.home)
  a.equal(r.people[0].car,data.car)
  a.equal(r.people[0].color,data.color)
  a.equal(r.round,data.round);a.equal(r.seed,data.seed)
  a(!code.includes('PRIVATE'))
  a.equal(R.decode(code+'x'),null)
  a.equal(R.decode(code.slice(0,-1)+(code.endsWith('1')?'0':'1')),null)
 }
 a.equal(R.decode('invite=hidden'),null)
 a.equal(R.decode(728),null)
 a.throws(()=>R.journey(-1,2,3))
 a.throws(()=>R.journey(0,1,6))
})
test('一站正好 20 段，每段 16 凸点，停车、加速和换乘没有倒退',()=>{
 let previous=0
 for(let ms=0;ms<=R.duration;ms+=2){
  const {distance,speed,near}=R.timing(ms)
  a(distance>=previous&&distance-previous<=.033);a(speed>=0&&speed<=16)
  a.equal(near,R.beats.findIndex(n=>Math.abs(ms-n)<=900))
  previous=distance
 }
 a.equal(previous,16*20)
 a.equal(R.timing(24000).speed,0)
 a.equal(R.timing(22000).distance,previous)
})
test('投票、长时后台恢复、响铃去重、边界和星数',()=>{
 const r=R.alone({car:2,color:3},{name:'试乘',avatar:{}},63,100)
 a.equal(r.style,3);a.equal(R.ring(r,0),false)
 for(const t of R.beats){
  a.equal(R.ring(r,t+100),true)
  a.equal(R.ring(r,t+100),false)
 }
 a.equal(R.count(r.people[0].bells),3);a.equal(r.count,3)
 a.equal(R.winner([{vote:1},{vote:4}],3),1)
 r.people[0].vote=5;R.advance(r,24100)
 a.equal(r.style,5);a.equal(r.previous,3);a.equal(r.people[0].vote,-1);a.equal(r.people[0].bells,0)
 R.advance(r,24000*124+100);a.equal(r.style,2);a.equal(r.round,124)
})
test('1 至 6 节编组和重复车厢，清单严格按实物模型合计',()=>{
 for(let i=1;i<=6;i++)for(let j=0;j<6;j++){
  const {works,quote,mm}=R.compile(Array.from({length:i},(_,k)=>({car:1+k%4,color:j})),j)
  a.equal(works.length,i+1);a.equal(mm,128*(i+1))
  a.equal(quote.quantity,i+1)
  a.equal(quote.part_count,works.reduce((n,w)=>n+w.parts.length,0))
  a.equal(quote.total_cents,StreetMarketCore.plan(works.map(w=>StreetMarketCore.packLine(B,w))).total_cents)
  for(const w of works){a.equal(w.track.length,50);a.equal(B.revision([...w.track,...w.vehicle]),w.revision)}
 }
 a.throws(()=>R.compile([]));a.throws(()=>R.compile(Array(7).fill({car:2})))
})
