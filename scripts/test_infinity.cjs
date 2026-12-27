#!/usr/bin/env node
'use strict'
// Independent, offline checks for the actual browser generator. Performance
// numbers describe this run of the model, not rendering or network latency.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {performance}=require('node:perf_hooks')
function engine(){
 const ctx=vm.createContext({})
 ctx.window=ctx
 for(const script of ['library','model','street-builds','street-architect','street-infinity']){
   const filename=path.resolve(__dirname,'../web',script+'.js')
   vm.runInContext(fs.readFileSync(filename,'utf8'),ctx,{filename})
 }
 return ctx
}
const {StreetWorld:W,StreetArchitect:A,B}=engine()
const json=x=>JSON.parse(JSON.stringify(x))
const edge=1_000_000_000
const coords=[[edge,edge],[-edge,-edge],[edge,-edge],[-edge,edge],[edge,0],[0,-edge]]
for(const v of [null,undefined,false,'1',1.5,Infinity,-Infinity,NaN,edge+1,-edge-1]){
 assert.equal(W.legal(v,1),false)
 assert.equal(W.legal(1,v),false)
 assert.throws(()=>W.region(v,1))
 assert.throws(()=>W.region(1,v))
}
for(const v of [null,undefined,{},[1,0],'','1','1,2,3','0,',' 1,2','1.5,0','-0.1,1','0,1e2','1,1000000001','-1000000001,1','1,2#street=x']){
 assert.equal(W.parse(v),null,String(v))
}
const home=W.region(0,0)
assert.equal(home.home,true)
assert.throws(()=>W.generate(home))
assert.equal(W.region(-0,0).id,home.id)
for(let x=-6;x<=6;x++)for(let z=-6;z<=6;z++)if(x||z)coords.push([x,z])
// Spread another 81 points over the full domain without random test failures.
for(let i=0;i<81;i++)coords.push([(i*2654435761)%(2*edge+1)-edge,(i*1622543197+10577)%(2*edge+1)-edge])
const styles=W.styles.map(()=>0),forms=W.forms.map(()=>0),levels=[0,0,0],roofs=W.roofs.map(()=>0),accents=W.accents.map(()=>0)
const names=new Set(),ids=new Set(),streets=new Set(),buildings=new Set(),times=[]
const snaps=new Map()
const plans=[]
const construct=A.build
// Count the parameters consumed by the real geometry function in the isolated VM.
A.build=spec=>{plans.push(spec);return construct(spec)}
let weak=0,n=0,min=Infinity,max=0,payload=0
for(const [x,z] of coords){
 const place=W.region(x,z)
 assert.equal(place.home,false)
 assert.equal(place.id,x+','+z)
 assert.deepEqual(json(W.parse(place.id)),{x,z})
 assert.ok(!ids.has(place.id));ids.add(place.id)
 assert.equal(place.title,W.styles[place.style])
 assert.equal(place.hue,W.hues[place.style])
 assert.ok(W.forms[place.quest]&&place.dream)
 styles[place.style]++;names.add(place.name)
 plans.length=0
 const start=performance.now()
 let lots
 try{lots=W.generate(place)}catch(error){throw Error('生成街区失败 '+place.id,{cause:error})}
 times.push(performance.now()-start)
 assert.equal(lots.length,8)
 assert.equal(plans.length,6)
 assert.equal(plans[0].form,0)
 assert.equal(plans[1].form,1)
 assert.deepEqual(json(lots.map(l=>l.key)),['0','1','2','3','4','5','6','7'])
 const signature=[]
 for(const [i,lot] of lots.entries()){
   assert.equal(lot.cx+0,[0,16,-16,32,-32,48,-48,64][i])
   assert.ok(lot.name.length>0&&lot.name.length<=32)
   assert.equal(lot.version,1)
   const info=B.check(lot.parts)
   weak+=info.weak.length
   if(i===5||i===7){assert.equal(lot.parts.length,1);continue}
   const spec=plans[signature.length]
   assert.equal(spec.style,place.style)
   forms[spec.form]++;levels[spec.levels-1]++;roofs[spec.roof]++;accents[spec.accent]++
   assert.ok(lot.parts.length>1)
   n++;min=Math.min(min,lot.parts.length);max=Math.max(max,lot.parts.length)
   const revision=B.revision(lot.parts)
   signature.push(revision);buildings.add(revision)
 }
 streets.add(signature.join('/'))
 const snapshot=JSON.stringify(lots)
 payload=Math.max(payload,Buffer.byteLength(snapshot))
 if(snaps.size<7||ids.size%32===0)snaps.set(place.id,snapshot)
}
A.build=construct
for(const histogram of [styles,forms,levels,roofs,accents])assert.ok(histogram.every(n=>n>0))
assert.ok(streets.size>coords.length*.9,'取样街区过于雷同')
assert.ok(buildings.size>n*.5,'取样建筑过于雷同')
assert.ok(payload<3_000_000,'超过街区入场请求上限')
const entry=W.region(1,0)
const raw=JSON.stringify(W.generate(entry))
const previous=JSON.stringify(W.ideas(entry,'',0))
const wish='三层星夜蓝色灯塔露台',locks={form:3,levels:3,style:5,accent:0,roof:2}
assert.deepEqual(json(W.parseWish(wish)),locks)
assert.deepEqual(json(W.parseWish('两层森林书店圆顶')),{form:2,style:2,levels:2,roof:1})
for(const color of ['酒红色','深红色'])assert.equal(W.parseWish(color+'旅舍').accent,5)
for(const [sentence,turn] of [['一层樱花蓝色咖啡店露台',6],['三层雪原红色灯塔圆顶',32],['三层星夜酒红色旅舍双坡顶',20]]){
 const options=W.ideas(home,sentence,turn)
 assert.equal(new Set(options.map(v=>B.revision(v.parts))).size,3,sentence)
}
assert.deepEqual(json(W.parseWish('')), {})
const preference={form:4,levels:1,style:2,accent:2,roof:1}
const slate=[preference,locks,{form:1,levels:2,style:4,accent:3,roof:0}]
let weights=[]
for(let i=0;i<12;i++){
 const before=JSON.stringify(weights)
 const next=W.learn(weights,preference,slate)
 assert.equal(JSON.stringify(weights),before)
 assert.ok(next.every(Number.isFinite)&&next.some(v=>v>0)&&next.some(v=>v<0))
 weights=next
}
const learned=JSON.stringify(weights)
let changed=0,repeat=0
const durations=[]
for(let turn=0;turn<24;turn++){
 const sentence=turn%2?wish:''
 const start=performance.now()
 const choices=W.ideas(entry,sentence,turn,weights)
 durations.push(performance.now()-start)
 assert.equal(choices.length,3)
 const revisions=new Set()
 for(const {spec,parts} of choices){
   if(sentence)for(const [k,v] of Object.entries(locks))assert.equal(spec[k],v)
   B.check(parts)
   revisions.add(B.revision(parts))
 }
 if(revisions.size<3)repeat++
 if(!sentence&&B.revision(choices[0].parts)!==B.revision(W.ideas(entry,'',turn)[0].parts))changed++
}
assert.ok(changed>0,'偏好未影响任何首选建议')
assert.equal(repeat,0,'同轮出现重复建筑')
assert.equal(JSON.stringify(weights),learned)
assert.equal(JSON.stringify(W.ideas(entry,'',0)),previous)
assert.equal(JSON.stringify(W.generate(entry)),raw)
const another=engine().StreetWorld
for(const [id,snapshot] of [...snaps].reverse()){
 const {x,z}=W.parse(id)
 assert.ok(JSON.stringify(W.generate(W.region(x,z)))===snapshot,'往返后街区不一致 '+id)
 assert.ok(JSON.stringify(another.generate(another.region(x,z)))===snapshot,'不同客户端街区不一致 '+id)
}
function timing(values){
 const sorted=values.slice().sort((a,b)=>a-b)
 const at=q=>sorted[Math.ceil(q*sorted.length)-1].toFixed(2)
 return '中位 '+at(.5)+' ms，P95 '+at(.95)+' ms'
}
console.log('通过 '+coords.length+' 个坐标，含边界、跨客户端往返与偏好隔离。')
console.log('六栋建筑组合 '+streets.size+' 种，街名 '+names.size+' 种。'+n+' 栋建筑中有 '+buildings.size+' 种零件布局，单栋 '+min+' 至 '+max+' 件，支撑提醒 '+weak+' 件。')
console.log('主题 '+styles.join('/')+'，建筑类别 '+forms.join('/')+'，层数 '+levels.join('/')+'，屋顶 '+roofs.join('/')+'，点缀色 '+accents.join('/')+'。')
console.log('单街生成 '+timing(times)+'，三方案生成 '+timing(durations)+'。本轮偏好调整首选 '+changed+'/12，组内布局重复 '+repeat+'/24。')

// A branch is a public recipe for a new address, not a write to its parent.
let inherited=0
for(const [x,z] of coords.slice(0,12)){
 const parts=W.generate(W.region(x,z))[0].parts
 const signature=B.revision(parts)
 const children=W.branches(parts)
 assert.equal(new Set(children.map(c=>c.style)).size,3)
 assert.equal(B.revision(parts),signature)
 assert.equal(JSON.stringify(children),JSON.stringify(W.branches(json(parts))))
 for(const c of children){
  assert.ok(c.motif)
  assert.equal(c.style,c.motif.style)
  assert.equal(c.id,W.region(c.x,c.z).id)
  const first=W.generate(c)
  const center=W.generate(W.region(c.x,c.z))
  assert.equal(B.revision(first[0].parts),B.revision(center[0].parts))
  inherited++
 }
}
console.log('PASS shared branches and address replay',inherited)
