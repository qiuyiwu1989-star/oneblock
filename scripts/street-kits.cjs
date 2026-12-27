// Rebuild a trial set and the release matrix directly from the game's registry.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
global.window=global
const root=path.join(__dirname,'..')
for(const f of ['library','model','print','street-review'])require('../web/'+f+'.js')
const html=fs.readFileSync(path.join(root,'street.html'),'utf8')
for(const [,name] of html.matchAll(/src="(web\/street-kit[\w-]*\.js)"/g))if(!name.endsWith("-view.js")&&!name.endsWith("-room.js"))require(path.join(root,name))
const K=StreetKits
function matrix(){
 const rows=[]
 for(const a of K.list('shop'))for(const b of K.list('floor'))for(const c of K.list('roof')){
  const k=K.build([a.key,b.key,c.key]),r=k.check
  assert(r.ok&&!r.warnings.length,[k.keys,...r.errors,...r.warnings].join(' '))
  rows.push([a.name,b.name,c.name,k.keys.join('+'),k.revision,r.count,r.sku,r.steps,r.max,r.crossed,r.flat,r.checks.length,...r.sections.map(v=>v.count),...r.sections.slice(1).map(v=>v.contacts),'待实拼'])
 }
 return rows
}
function csv(rows){return '\uFEFF'+rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'}
function generate(){
 const kit=K.reference(),doc=K.pack(kit),rows=matrix()
 const dir=path.join(root,'samples','街景系列01')
 const files={
 '屋顶扩展包.csv':csv([['基准整栋版本','目标招牌','目标整栋版本','互斥备料方案','此方案共需补件','LDraw 编号','颜色编号','颜色','候选元素号','需补数量'],
 ...K.list('roof').slice(1).flatMap(roof=>{
   const t=K.build([...kit.keys.slice(0,2),roof.key]),diff=K.extension(kit,t)
   return [diff.keep_old,diff.reuse_old].flatMap((opt,i)=>opt.buy.map(r=>[kit.revision,roof.name,t.revision,i?'拆旧复用':'保留相机',opt.total,r.id,r.color,B.colors[r.color],r.element_id,r.qty]))
 })]),
 '时光照相馆.json':JSON.stringify(doc,null,2)+'\n',
 '时光照相馆说明书.html':manualHTML(doc),
 '时光照相馆分袋.csv':csv([['作品版本','袋号','模块','模块版本','拼搭步骤','LDraw 编号','颜色编号','颜色','候选元素号','数量'],
 ...doc.series.modules.flatMap((m,i)=>m.bom.map(r=>[doc.revision,i+1,m.name,m.revision,m.steps[0]+'–'+m.steps.at(-1),r.id,r.color,B.colors[r.color],r.element_id,r.qty]))]),
 '组合检查表.csv':csv([['店铺','二层','屋顶','图纸配方','整栋版本','零件数','配色件种类','步骤','高度板数','跨接件','齐平路面格','支撑疑点','店铺用量','二层用量','屋顶用量','二层接点','屋顶接点','阶段'],...rows])
 }
 if(process.argv.includes('--check')){
  for(const [name,data] of Object.entries(files))assert.equal(fs.readFileSync(path.join(dir,name),'utf8')===data,true,name+' 已变化，请核对版本后重新生成')
 }else{
  fs.mkdirSync(dir,{recursive:true})
  for(const [name,data] of Object.entries(files))fs.writeFileSync(path.join(dir,name),data)
 }
 console.log(rows.length+' 种组合，样品 '+doc.revision,doc.parts.length+' 件',doc.bom.length+' 种配色件',doc.steps.length+' 步',doc.series.modules.map(m=>[m.name,m.steps[0],m.steps.at(-1),m.count]))
}
if(require.main===module)generate()
module.exports={matrix,K}
