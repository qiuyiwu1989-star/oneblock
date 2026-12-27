'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
require('./street-kits.cjs')
for(const x of ['brickwork','builds','architect','story-core','infinity','dollhouse-core','home-core','home-index','postride-core','mini-core','landmarks','expedition-core','park-rides','park-core'])require('../web/street-'+x+'.js')
const {build}=require('../web/street-silhouette.js')
const stock=require('../web/street-stockroom-core.js').create(B,LIB)
const clinic=require('../web/street-clinic-core.js').create(B)
const ride=(i,color=0)=>StreetParkRides.build({ride:i,color})
const sites=Array.from({length:36},(_,i)=>StreetExpedition.site(i))
const [coffee,flower,books]=Shops.list
const ice=sites[24]
const stress=process.env.SILHOUETTE_STRESS==='1'
function street(left=books,center=coffee,right=flower){
 return Array.from({length:8},(_,i)=>({...([center,right,left][i]||{name:'外围',parts:Shops.blank()}),key:String(i)}))
}
function at(work,x,z,y){
 return work.parts.find(p=>{
  const [w,d]=B.footprint(p)
  return p.x<=x&&x<p.x+w&&p.z<=z&&z<p.z+d&&p.y<=y&&y<p.y+B.types[p.id].plates
 })?.color
}
const pigments=work=>[5,7,9].map(x=>at(work,x,8,5))
function audit(lots,title){
 const work=build(lots,title)
 const {parts}=work,q=KitCheck.run(parts,[0])
 const tag=[title,work.source,q.revision].join(' · ')
 assert.equal(q.ok,true,tag+' '+q.errors.join(' '))
 assert.deepEqual([...q.warnings,...q.checks],[],tag)
 assert.equal(q.flat,48,tag)
 assert.equal(q.sections[0].components,1,tag)
 assert.equal(q.weak,0,tag)
 assert.ok(q.crossed>0&&q.count>=120&&q.count<=260,tag+' '+q.count)
 assert.equal(q.count,parts.length)
 assert.ok(parts.every(p=>{const [w,d]=B.footprint(p);return w*d>=2}),tag)
 assert.deepEqual(clinic.analyze(work).report.findings,[],tag)
 assert.ok(stock.scan(work).rows.every(r=>r.sets>=50),tag)
 return work
}
test('三家店依街心顺序入镜，保留彩条、招牌与来源，支持逐步拼搭和合单',()=>{
 const w=audit(street(),'我的第一条街')
 assert.deepEqual(Object.keys(w).sort(),['name','parts','source'])
 assert.equal(w.name,'我的第一条街 · 街心剪影')
 assert.equal(w.source,'晚风书局、晨光咖啡、晴天花房')
 assert.deepEqual(pigments(w),[320,322,14])
 assert.deepEqual([5,6,7,8,9,10].map(x=>at(w,x,8,10)),[4,15,4,15,4,15])
 const pack=B.pack(0,0,w.parts)
 assert.equal(pack.revision,B.revision(w.parts))
 assert.equal(pack.review_overhang_count,0)
 assert.equal(pack.bom.reduce((n,row)=>n+row.qty,0),w.parts.length)
 assert.ok(pack.bom.every(row=>row.element_id))
 assert.deepEqual(pack.steps.flat(),w.parts.map((p,i)=>i))
 for(const n of pack.steps.map((s,i,a)=>a.slice(0,i+1).flat().length))B.check(w.parts.slice(0,n))
})
test('只读三块地，按 key 选取且不复制店主、联系人、预览或故事正文',()=>{
 const lots=street()
 for(const lot of lots){
  lot.contact='private'
  lot.avatar='private'
  lot.story='private'
  lot.parts=Object.freeze(lot.parts.map(p=>Object.freeze({...p,extra:'private'})))
  Object.freeze(lot)
 }
 Object.freeze(lots)
 const copy=[...lots].reverse()
 copy[0]={key:7,name:'private',parts:[{}]}
 const a=build(lots),b=build(copy)
 assert.deepEqual(a,b)
 assert.deepEqual(build(lots.map(({name,parts})=>({name,parts}))),a)
 assert.ok(!JSON.stringify(a).includes('private'))
 a.parts[0].color=999
 assert.deepEqual(build(lots),b)
 assert.notDeepEqual(build(street(flower,coffee,books)).parts,b.parts)
 const renamed=build(street({...books,name:'<旧>书铺\u202e'}),'\u200b<海风>\n')
 assert.equal(renamed.name,'海风 · 街心剪影')
 assert.equal(renamed.source,'旧书铺、晨光咖啡、晴天花房')
 assert.deepEqual(renamed.parts,b.parts)
 assert.throws(()=>build({}))
 assert.throws(()=>build(street({parts:[{}]})))
 assert.throws(()=>build(street({parts:Shops.blank().concat({id:'3004',color:4,x:0,y:4,z:0,r:0})})))
})
test('读原图颜色和遮挡，同样墙面换分砖方式不变，改前景与屋顶就变',()=>{
 function house(front,back,tall=false,split=false){
  const k=brickwork(B)
  for(let i=0;i<8;i++){
   k.brick(back,2,2,1+i*3,12,2)
   const n=split?1:6
   for(let j=2;j<14;j+=n)k.brick(front,j,10,1+i*3,n,2)
  }
  if(tall)for(let i=8;i<17;i++)k.brick(14,6,10,1+i*3,4,2)
  return {name:'自建',parts:k.finish()}
 }
 const get=h=>audit(street(books,h,flower),'自建门面')
 const a=get(house(4,1)),b=get(house(4,25,false,true)),c=get(house(1,4)),d=get(house(4,1,true))
 assert.deepEqual(a.parts,b.parts)
 assert.equal(pigments(a)[1],4)
 assert.equal(pigments(c)[1],1)
 assert.notDeepEqual(a.parts,c.parts)
 assert.ok(B.check(d.parts).max>B.check(a.parts).max)
 const repaint=coffee.parts.map(p=>p.color===4&&B.ids(p.id,25).length?{...p,color:25}:p)
 assert.equal(at(get({...coffee,parts:repaint}),5,8,10),25)
})
test('摩天轮悬窗、木马柱间、冰堡门洞在缩小后仍有真实负空间',()=>{
 const rev=new Set()
 for(let i=0;i<StreetParkRides.colors.length;i++){
  const w=audit(street(ride(0,i),ride(1,i),ride(2,i)),'游园会')
  for(const x of [1,4])assert.equal(at(w,x,1,15),undefined)
  assert.equal(at(w,2,1,15),StreetParkRides.colors[i].main)
  for(const x of [7,9])assert.equal(at(w,x,5,9),undefined)
  rev.add(B.revision(w.parts))
 }
 assert.equal(rev.size,StreetParkRides.colors.length)
 const w=audit(street(sites[0],ice,sites[12]),'冰湖')
 for(const x of [7,8])for(const z of [6,7]){
  assert.equal(at(w,x,z,10),undefined)
  assert.notEqual(at(w,x,z,11),undefined)
 }
 assert.notEqual(at(w,6,7,10),undefined)
 assert.notEqual(at(w,9,7,10),undefined)
})
test('空地保留为绿带，极低、单列与 120 板高的作品都能成套',()=>{
 const bare={parts:Shops.blank()}
 const green=audit(street(bare,bare,bare),'街心花园')
 assert.deepEqual(pigments(green),[288,288,288])
 assert.deepEqual(build([]).parts,green.parts)
 for(const n of [1,2,5,21,39]){
  const k=brickwork(B)
  for(let y=0;y<n;y++)k.brick(4,4,3,1+3*y)
  if(n===39){k.plate(15,4,3,118);k.tile(4,4,3,119)}
  const a={parts:k.finish()}
  audit(street(a,a,a),'细塔 '+n)
 }
})
test('全图鉴与程序街景的尺寸、连接、通缝和配色件检查',()=>{
 for(const w of [...Shops.list,...sites]){
  audit(street(w,w,w),w.name)
  audit(street(w,coffee,ride(0,1)),w.name)
 }
 for(let i=0;i<(stress?80:10);i++)audit(StreetExpedition.seed(StreetWorld.region(i-38,28-i%20)),'地标街 '+i)
})
test('缺少大板的色系也能跨过门框，换色不会产生悬空件和连续对缝',()=>{
 const templates=stress?[...Shops.list,ride(0),ride(1),ride(2),...sites]:[books,ice,sites[19]]
 for(const c of B.swatches)for(const w of templates){
  const tint={name:w.name,parts:w.parts.map(p=>p.y&&B.ids(p.id,c).length?{...p,color:c}:p)}
  audit(street(tint,tint,tint),w.name+' '+c)
 }
})
test('固定种子的稀疏、变高和密集杂色立面',()=>{
 let state=812345
 const rand=n=>Math.floor((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296*n)
 for(let i=0;i<(stress?650:18);i++){
  const k=brickwork(B),h=1+rand(38),stripe=i%5===0
  const c=()=>B.swatches[rand(B.swatches.length)],palette=[c(),c(),c()]
  for(let x=0;x<16;x++){
   if(rand(i%4+1))continue
   const n=rand(h)+1
   for(let j=0;j<n;j++)k.brick(stripe?c():palette[rand(3)],x,0,1+j*3,1,2)
  }
  const a={name:'彩色柱',parts:k.finish()}
  audit(street(a,a,a),'杂色 '+i)
 }
})
