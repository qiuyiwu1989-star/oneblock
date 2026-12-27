'use strict'
const test=require('node:test'),a=require('node:assert/strict')
require('./street-kits.cjs')
for(const n of ['brickwork','story-core','builds','dollhouse-core','home-core','garden-core','buddy-core','jiangnan','starlight','landmarks','skyplane','postride-core','architect','facade-bricks','park-rides','series-core'])require('../web/street-'+n+'.js')
global.StreetAlbumCore=require('../web/street-album-core.js')
global.StreetMarketCore=require('../web/street-market-core.js')
const C=require('../web/street-city-core.js')
const physical=r=>{
 const fresh=StreetAlbumCore.decode(B,StreetAlbumCore.encode(B,r.seed))
 a.deepEqual(fresh.lots.map(l=>B.revision(l.parts)),r.seed.lots.map(l=>B.revision(l.parts)))
 a.equal(fresh.story.name,r.plan.name)
 a.equal(r.works.length,r.quote.quantity)
 a.equal(r.works.reduce((sum,w)=>sum+w.parts.length,0),r.quote.part_count)
 const independent=StreetMarketCore.plan(r.works.map(w=>StreetMarketCore.packLine(B,w)))
 a.equal(r.quote.total_cents,independent.total_cents)
 a.deepEqual(independent.items,r.quote.items)
 const file=C.snapshot(r)
 a.deepEqual(C.snapshot(C.restore(JSON.parse(JSON.stringify(file)))),file)
}
test('一句话分开处理作品数量、砖数、价格、空地、方位与禁用项',()=>{
 const check=(s,expect)=>a.deepEqual(C.parse(s).caps,expect,s)
 check('只要三件作品，预算1200件。',{pieces:1200})
 check('预算1600块积木',{pieces:1600})
 check('¥1,100.25，控制在二千零五十颗',{pieces:2050,fen:110025})
 check('一千五百元',{fen:150000})
 check('预算1千5百元',{fen:150000})
 check('预算1.5千元，2000件',{fen:150000,pieces:2000})
 a.throws(()=>C.parse('预算零元'))
 a.throws(()=>C.parse('2.3块砖'))
 const p=C.propose('左边想要书店、中间摩天轮、右边放面包房，给朋友留三块地。')
 a.deepEqual([p.plan.left,p.plan.center,p.plan.right],['书店','摩天轮','面包房'])
 a.equal(C.roles.filter(k=>p.plan[k]===C.blank).length,3)
 for(const s of ['不要建咖啡馆','不想要书店和咖啡馆','不要咖啡馆、海盗船、书店']){
  const c=C.propose(s);a(c.ban.length);a.equal(c.asked.length,0);a(!Object.values(c.plan).some(k=>c.ban.includes(k)))
 }
 a.deepEqual(C.parse('滑行邮局、鲸歌邮局').asked,['滑行邮局','鲸歌邮局'])
 a(C.propose('不要花店',C.initial,[2]).notes.length)
 for(const s of ['只要两座','给朋友留六块地','只要十座'])a(C.propose(s).notes.length)
})
test('不接受模型写入的图纸、外部链接、预算或程序',()=>{
 for(const value of ['https://example.invalid','data:image/png;','street=123','to\u200bken=abc','blob:s','a'.repeat(41),' ']){
  a.throws(()=>C.validate({...C.initial,third:value}))
 }
 for(const k of C.roles)a.throws(()=>C.validate({...C.initial,[k]:'调用支付'}))
 a.throws(()=>C.validate({...C.initial,left:'留白'}))
 const v=C.validate({...C.initial,price:2,x:3,source:'',parts:[{}]})
 a(!('price'in v||'x'in v||'parts'in v))
 a.equal(C.propose('给我换成天空',C.initial,[0],C.preset(5)).plan.center,'摩天轮')
 a.equal(C.propose('左边要书店',C.initial,[],C.preset(5)).plan.left,'书店')
 a.throws(()=>C.compile({...C.initial,center:C.custom}))
})
test('六种预设、所有愿望与街区明信片、合单、手账同步',()=>{
 for(let i=0;i<6;i++){
  const p=C.preset(i),r=C.compile(p)
  a.equal(r.works.length,6);physical(r)
  const req=C.propose(C.examples[i]),next=C.compile(req.plan,{caps:req.caps,prune:req.count==null,keep:req.asked,suggest:true,ban:req.ban})
  physical(next);a(next.fits)
 }
})
test('真实作品锁定、缩款、留空、拒绝超预算与恢复保护',()=>{
 const p=C.propose('花店、书店、咖啡和灯塔，留两块地'),r=C.compile(p.plan,{keep:p.asked})
 const file=C.snapshot(r),back=C.restore(file),under=C.compile(back.plan,{fixed:back.tiles,locks:[0],caps:{pieces:500},prune:true,keep:back.keep})
 a(Object.values(under.plan).includes('灯塔'));a(!under.fits);a.equal(under.tiles[0].revision,r.tiles[0].revision)
 const custom={...C.initial,center:C.custom,pier:C.blank}
 const real=StreetSeries.curated('rain').works[0]
 const r2=C.compile(custom,{fixed:{0:real},locks:[0,7],caps:{pieces:1,fen:5},prune:true})
 a.deepEqual(r2.tiles[0].parts,real.parts);a.equal(r2.tiles[7],null);a(!r2.fits);physical(r2)
 const r3=C.compile(C.initial,{caps:{pieces:2000,fen:130000},locks:[0]});physical(r3)
 a(r3.fits);a(r3.quote.part_count<=2000&&r3.quote.total_cents<=130000)
 a(r3.changes.length);a(r3.examined>0)
 const r4=C.compile({...C.initial,east:'茶楼',west:'照相馆',harbor:'剧院'},{suggest:true,keep:['可入住的家','花店','摩天轮'],caps:{pieces:2000}})
 a(r4.fits);a.equal(r4.works.length,6);a(r4.changes.some(x=>x.replacement));physical(r4)
 const r5=C.compile({...C.initial,pier:'摩天轮'},{fixed:{7:r.tiles[0],0:r.tiles[0]}})
 a.equal(r5.quote.quantity,7);physical(r5)
})
test('已注册的 30 种建筑、设施与景点通过实物图纸校验',()=>{
 a.equal(C.kinds.length,30)
 const samples=process.argv.includes('--full')?12:1
 for(let i=0;i<6;i++)for(let j=0;j<samples;j++)for(const kind of C.kinds){
  const w=C.work(C.build(kind,i,j))
  a(w.steps>0&&w.parts.length>1&&w.parts.length<=2500)
  a.equal(B.revision(w.parts),w.revision)
 }
})
