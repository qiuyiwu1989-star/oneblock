// Rebuild the pilot's four controlled comparisons and the graph-guard counterfactual.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
global.window=global
for(const s of ['library','model','street-builds','street-review','street-cohesion','street-finishes','print'])require('../web/'+s+'.js')
const C=Cohesion,dir=path.resolve(__dirname,'../samples/第一条街/组合实验'),test=process.argv.includes('--check')
if(!test)fs.mkdirSync(dir,{recursive:true})
function write(file,data){
 const dest=path.join(dir,file)
 if(test){assert.ok(fs.readFileSync(dest,'utf8')===data,file+' 需要重新生成');return}
 fs.writeFileSync(dest,data)
}
const rows=[['建筑','方案','版本','件数','底面1x1件','零件配色种数','步骤','正面小色块','正面全部色块','正面有色格数','正面同平面接缝mm','正面颜色边界mm','支撑提醒','一次缺件影响至少12格的位置数','一次缺件最大影响格数','撤回合并次数','撤回增加件数','搜索状态数','触发上限']]
const picks=[['建筑','版本','元素号','形状编号','颜色编号','颜色','件数']]
const totals={},sets={},risk=[['建筑','版本','零件','颜色','起点x','起点z','底面板层','移除后与底板失联格数']]
const paint=[['建筑','可用配色方案数','饰带色号','花箱顶色号','雨棚白边','调色件数','调色正面格数']]
function field(pieces,colour=true){
 const out=new Map()
 for(const p of pieces){
  const t=B.types[p.id]
  B.cells(p,(x,z)=>{
   for(let i=0;i<t.plates;i++){
    const k=256*(p.y+i)+z*16+x
    assert.ok(!out.has(k))
    out.set(k,[t.family,i,colour?p.color:null].join('/'))
   }
  })
 }
 return out
}
// Verify the cut vertex calculation independently by deleting each vertex
// and traversing the remaining undirected contacts from the base.
function verifyCuts(parts){
 const links=parts.map(()=>new Set()),tops=new Map()
 const vol=parts.map((p,i)=>{
  const t=B.types[p.id]
  B.cells(p,(x,z)=>{if(t.family!=='Tile')tops.set((p.y+t.plates)*256+z*16+x,i)})
  return t.l*t.w*t.plates
 })
 parts.forEach((p,i)=>B.cells(p,(x,z)=>{
  const j=tops.get(p.y*256+z*16+x)
  if(j!=null){links[i].add(j);links[j].add(i)}
 }))
 const risks=new Map(C.cuts(parts).map(v=>[v.part,v.lost]))
 for(let skip=1;skip<parts.length;skip++){
  const reached=new Set([0,skip])
  for(const i of reached)if(i!==skip)for(const n of links[i])reached.add(n)
  const lost=vol.reduce((a,v,i)=>a+(reached.has(i)?0:v),0)
  assert.equal(risks.get(parts[skip])||0,lost)
 }
 return C.cuts(parts)
}
for(const [index,shop] of Shops.list.entries()){
 const {id,name,parts}=shop,copy=structuredClone(parts)
 const {merged,painted,combined,colour,bounded}=Finishes.variants(id)
 assert.ok(!bounded)
 assert.deepEqual(parts,copy)
 assert.deepEqual(field(parts,false),field(painted,false))
 for(const [i,p] of parts.entries())if(Finishes.fixed(id,p))assert.deepEqual(p,painted[i])
 assert.deepEqual(field(parts),field(merged))
 assert.deepEqual(field(painted),field(combined))
 const m0=C.metrics(parts),mb=C.metrics(merged),mp=C.metrics(painted),mc=C.metrics(combined)
 assert.equal(m0.regions,mb.regions);assert.equal(m0.islets,mb.islets)
 assert.equal(mc.regions,mp.regions);assert.equal(mc.islets,mp.islets)
 assert.equal(m0.seamMM,mp.seamMM);assert.equal(mc.visible,m0.visible)
 assert.ok(mc.islets<=m0.islets&&mc.checks<=m0.checks&&mc.flat===48)
 const plans=[['A 原版',{parts}],['B 保色合砖',C.plan(parts)],['对照 只调色',{parts:painted}],['C 分区配色后合砖',C.plan(painted)],['反例 C关闭连接保护',C.plan(painted,{guard:false})]]
 const {style,tested,changed,edited}=colour
 paint.push([name,tested,style.trim,style.blossom,+style.edge,edited,changed])
 let peak
 for(const [label,plan] of plans){
  const p=plan.parts,m=C.metrics(p),cuts=verifyCuts(p),major=cuts.filter(c=>c.lost>=12)
  if(peak==null)peak=cuts[0]?.lost||0
  if(label.startsWith('C')||label.startsWith('B'))assert.ok((cuts[0]?.lost||0)<=peak)
  const values=[m.count,m.ones,m.sku,m.steps,m.islets,m.regions,m.visible,m.seamMM,m.colorEdgeMM,m.checks,major.length]
  totals[label]??=values.map(()=>0)
  sets[label]??=new Set()
  for(const b of B.bom(p))sets[label].add(b.element_id)
  totals[label]=values.map((v,i)=>Math.round((totals[label][i]+v)*10)/10)
  rows.push([name,label,m.revision,...values,cuts[0]?.lost||0,plan.reverted||0,plan.restored||0,plan.states||0,plan.bounded?'是':'否'])
  if(label.startsWith('C'))for(const {part:q,lost} of major)risk.push([name,m.revision,q.id,B.colors[q.color],q.x,q.z,q.y,lost])
 }
 const doc={...B.pack(index,0,combined),name:name+'·分区合砖'}
 assert.equal(doc.bom.reduce((a,b)=>a+b.qty,0),combined.length)
 assert.equal(new Set(doc.steps.flat()).size,combined.length)
 for(const r of doc.bom)picks.push([name,doc.revision,r.element_id,r.id,r.color,B.colors[r.color],r.qty])
 write(name+'.json',JSON.stringify(doc,null,2)+'\n')
 if(!index)write('晨光咖啡·分区合砖说明书.html',manualHTML(doc))
}
for(const [k,v] of Object.entries(totals))console.log(k,v.join('/'),'不同元素号',sets[k].size)
const csv=data=>'\ufeff'+data.map(r=>r.join(',')).join('\r\n')+'\r\n'
write('五栋对比.csv',csv(rows))
write('配色选择.csv',csv(paint))
write('分区合砖备料表.csv',csv(picks))
write('缺件连通复核.csv',csv(risk))
