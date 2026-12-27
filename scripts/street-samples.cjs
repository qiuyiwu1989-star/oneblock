const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
global.window=global
const {price}=require('../web/street-api.js')
for(const s of ['library','model','street-builds','street-review','print'])require('../web/'+s+'.js')
const dir=path.join(__dirname,'../samples/第一条街')
const write=(name,s)=>fs.writeFileSync(path.join(dir,name),s)
fs.mkdirSync(dir,{recursive:true})
const csv=rows=>'\ufeff'+rows.map(a=>a.join(',')).join('\r\n')+'\r\n'
const counts=new Map(),names=Shops.list.map(s=>s.name)
const overview=[['套装','版本','件数','元素号种数','步骤','前沿平齐格数_共48','跨接至少两件的件数','优先试拼件数','演示估价_元']]
const risks=[['模组','版本','步骤','起点','件号','颜色','支撑格','占格','复核项目']]
Shops.list.forEach(({name,parts},i)=>{
 const pack={...B.pack(i,0,parts),name,module_id:'street_'+i}
 const test=streetReview(parts),q=price(pack)
 assert.equal(test.flat,48)
 overview.push([name,pack.revision,parts.length,pack.bom.length,pack.steps.length,test.flat,test.crossed,test.checks.length,(q.unit_cents/100).toFixed(2)])
 for(const r of test.checks)risks.push([name,pack.revision,r.step,r.cell,r.id,B.colors[r.color],r.count,r.area,'偏转、翘起、按压后松脱'])
 for(const a of pack.bom){
  const id=a.element_id
  if(!counts.has(id))counts.set(id,{...a,usage:names.map(()=>0),shapes:new Set()})
  const row=counts.get(id);row.usage[i]+=a.qty;row.shapes.add(a.id)
 }
 write(name+'.json',JSON.stringify(pack,null,2)+'\n')
 if(!i)write(name+'说明书.html',manualHTML(pack))
})
const rows=[['候选元素号','设计号','件号','颜色',...names,'咖啡和花房各一套','全街合计','覆盖款数','官方图示已对照']]
for(const [el,r] of counts){
 const u=r.usage
 rows.push([el,r.design_id,[...r.shapes].join('/'),B.colors[r.color],...u,u[0]+u[1],u.reduce((a,b)=>a+b),u.filter(Boolean).length,LIB.evidence[el]?'是':'待核实'])
}
assert.equal(rows.length-1,186);assert.equal(rows.slice(1).filter(r=>r[9]).length,92)
assert.equal(rows.slice(1).reduce((n,r)=>n+r[10],0),1397)
write('五座建筑备料表.csv',csv(rows));write('单点与悬挑检查.csv',csv(risks));write('街区试拼总览.csv',csv(overview))
console.log(overview,risks.slice(0,4))
