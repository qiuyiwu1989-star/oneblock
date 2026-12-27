// Generate a photo-free example using the exact source template and compile a two-model pilot stock sheet.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
global.window=global
for(const file of ['library','model','photo-engine','print'])require('../web/'+file+'.js')
const base=path.resolve(__dirname,'../samples')
const sample=B.pack(0,0,PhotoEngine.character())
sample.module_id='studio-'+sample.revision;sample.name='花园里的我'
const cabin=require('../samples/松林小屋.json')
function write(file,v){fs.writeFileSync(path.join(base,file),v)}
write('花园里的我.json',JSON.stringify(sample,null,2)+'\n')
write('花园里的我说明书.html',manualHTML(sample))
const map=new Map()
for(const [index,doc] of [cabin,sample].entries()){
 for(const {element_id:el,design_id:design,id,color,qty} of doc.bom){
  if(!map.has(el))map.set(el,{id,color,design,qty:[0,0]})
  const rec=map.get(el)
  assert.equal(id,rec.id);assert.equal(color,rec.color)
  rec.qty[index]+=qty
 }
}
const rows=[...map].sort((a,b)=>b[1].qty[1]+b[1].qty[0]-a[1].qty[0]-a[1].qty[1])
const data=rows.map(([el,{id,color,design,qty:[a,b]}],i)=>['DEMO-'+String(i+1).padStart(3,'0'),el,design,id,B.colors[color],color,a,b,a+b,LIB.evidence[el]||''])
write('双样板试拼清单.csv','\uFEFF示例料位,候选元素号,设计号,LDraw编号,颜色,RB色号,松林小屋,花园里的我,合计件数,官方配图索引\r\n'+data.map(a=>a.join(',')).join('\r\n')+'\r\n')
write('双样板模拟库存.csv','bin,element_id,available\r\n'+data.map(r=>[r[0],r[1],r[8]].join(',')).join('\r\n')+'\r\n')
console.log('Figure',sample.revision,sample.parts.length,sample.bom.length,sample.steps.length)
console.log('Pilot',map.size,'types,',rows.filter(([,v])=>v.qty.every(Boolean)).length,'shared,',data.reduce((a,b)=>a+b[8],0),'pieces')
