// The promenade works in studs (X, Z) and plates (Y). Only tested rectangular
// elements from the local part/colour catalogue can be used by these designs.
;(function(){
'use strict'
const slots=['shop','floor','roof'], titles=['街边店铺','二层空间','屋顶招牌']
const catalogue=new Map()
const key=v=>v.id+'@'+v.version
function add(v){
 if(!v||!slots.includes(v.kind)||!/^[a-z][a-z0-9-]{0,34}$/.test(v.id)||!Number.isSafeInteger(v.version)||v.version<1||
   ![v.name,v.story].every(s=>typeof s==='string'&&s.trim())||typeof v.make!=='function')throw Error('模块定义无效')
 if(catalogue.has(key(v)))throw Error('模块版本已登记 '+key(v))
 catalogue.set(key(v),Object.freeze({...v,key:key(v)}))
}
function list(kind){
 const byId=new Map()
 for(const v of catalogue.values())if(v.kind===kind&&(!byId.has(v.id)||v.version>byId.get(v.id).version))byId.set(v.id,v)
 return [...byId.values()]
}
const shapes=new Map()
const shape=(f,c,w,d)=>[f,c,Math.min(w,d),Math.max(w,d)].join('/')
for(const id of Object.keys(LIB.cross)){
 const t=B.types[id]
 for(const c of B.swatches)if(B.ids(id,c).length)shapes.set(shape(t.family,c,t.w,t.l),id)
}
function tools(parts,base){
 const place=f=>function put(color,x,z,y,w=1,d=1){
  if(![color,x,z,y,w,d].every(Number.isInteger)||y<0||w<1||d<1||x<0||z<0||x+w>16||z+d>16)throw Error('模块坐标或尺寸无效')
  const id=shapes.get(shape(f,color,w,d))
  if(id)parts.push({id,color,x,z,y:base+y,r:+(d>w)})
  else if(w>=d&&w>1){
   const n=Math.ceil(w/2);put(color,x,z,y,n,d);put(color,x+n,z,y,w-n,d)
  }else if(d>1){
   const n=Math.ceil(d/2);put(color,x,z,y,w,n);put(color,x,z+n,y,w,d-n)
  }else throw Error('缺少对应颜色的零件 '+color+'/'+f)
 }
 return {put:part=>parts.push({...part,y:base+part.y}),b:place('Brick'),p:place('Plate'),t:place('Tile')}
}
// 12 exposed studs in six pads surrounded by tiles. Two lap-jointed
// longitudinal beams distribute the load through the next floor plate.
function socket({p,t},y){
 for(const z of [2,8]){
  for(const x of [2,7,12]){
   p(19,x,z,y,2);t(19,x,z+1,y,2)
  }
  for(const x of [4,9])t(19,x,z,y,3,2)
 }
 for(let x=2;x<14;x+=2)t(19,x,4,y,2,4)
}
function deck({p}){
 for(const z of [2,8]){
  for(const x of [2,7,12])p(15,x,z,0,2,2)
  for(const x of [2,8])p(15,x,z,1,6,2)
 }
 for(let x=2;x<14;x+=2)p(19,x,2,2,2,8)
}
// Keep the original retail comparison fixed even when a new revision is offered.
const reference=()=>build(['portrait@1','atelier@1','camera@1'])
function defaults(){return slots.map(k=>list(k)[0]?.key)}
function build(keys=defaults(),draft=null){
 if(!Array.isArray(keys)||keys.length!==3)throw Error('需要一套完整的三层图纸')
 const modules=slots.map((s,i)=>{
  const v=draft&&i===2&&key(draft)===keys[i]?draft:catalogue.get(keys[i])
  if(!v||v.kind!==s)throw Error('找不到适配此层的模块 '+keys[i])
  return v
 })
 const parts=[{id:'91405',color:71,x:0,z:0,y:0,r:0}],starts=[0,18,38]
 const ranges=[]
 modules.forEach((v,i)=>{
  const start=starts[i],offset=i?3:1,base=start+offset
  const first=i?parts.length:0
  if(i)deck(tools(parts,start))
  v.make(tools(parts,base))
  if(i<2)socket(tools(parts,base),16)
  const group=parts.slice(first)
  if(i!==2&&group.some(p=>p.y+B.types[p.id].plates>starts[i+1]))throw Error('模块超出层高 '+v.name)
  ranges.push(group.sort((a,b)=>a.y-b.y))
 })
 const ordered=ranges.flat()
 const check=KitCheck.run(ordered,starts)
 for(const s of check.sections.slice(1)){
  if(s.contacts!==12||s.spanX!==12||s.spanZ!==7){
   check.ok=false;check.errors.push('楼层接点偏离约定，请检查接口')
  }
 }
 const revision=B.revision(ordered)
 const name=modules[2].title||modules[2].name+'小屋'
 return {name,keys:modules.map(v=>v.key),modules,starts,parts:ordered,ranges,revision,check}
}
// Keep unchanged sections intact. Changed sections can either stay assembled
// as spares, or be dismantled for exact part-and-colour matches.
function extension(source,target){
 const changed=target.ranges.map((ps,i)=>i).filter(i=>B.revision(target.ranges[i])!==B.revision(source.ranges[i]))
 const collect=kit=>B.bom(changed.flatMap(i=>kit.ranges[i]))
 const incoming=collect(target),outgoing=collect(source)
 const minus=(a,b)=>{
  const stock=new Map(b.map(r=>[r.id+'_'+r.color,r.qty]))
  return a.map(r=>({...r,qty:r.qty-(stock.get(r.id+'_'+r.color)||0)})).filter(r=>r.qty>0)
 }
 const extra=minus(incoming,outgoing),left=minus(outgoing,incoming)
 const count=a=>a.reduce((n,r)=>n+r.qty,0)
 return {from:source.revision,to:target.revision,changed,
  keep_old:{total:count(incoming),buy:incoming},
  reuse_old:{total:count(extra),buy:extra,reused:count(incoming)-count(extra),surplus:left}}
}
function pack(kit){
 const doc=B.pack(0,0,kit.parts)
 doc.name=kit.name;doc.module_id='promenade-'+doc.revision
 doc.series={format:'promenade/v1',interface:'12x8-pads-v1',stage:'DIGITAL_PROTOTYPE',check:kit.check,
  modules:kit.modules.map((v,i)=>({
   id:v.id,version:v.version,kind:v.kind,name:v.name,start:kit.starts[i],
   revision:B.revision(kit.ranges[i]),count:kit.ranges[i].length,bom:B.bom(kit.ranges[i]),
   steps:doc.steps.flatMap((idx,n)=>kit.ranges[i].includes(doc.parts[idx[0]])?[n+1]:[])
  }))}
 const original=reference()
 if(kit.revision!==original.revision)doc.series.extension=extension(original,kit)
 return doc
}
// Local contributions are data only. Keep the original socket and deck in
// every contribution, then test it in a reference build before registration.
function candidate(source,i,name){
 if(!Number.isInteger(i)||!slots[i])throw Error('请选择层位')
 const ref=reference()
 const start=ref.starts[i],end=ref.starts[i+1]||120
 const slice=source.filter(p=>p.y>=start&&p.y<end).map(({id,color,x,z,y,r})=>({id,color,x,z,y,r}))
 const low=start+(i===0?1:3),high=i<2?end-1:end
 const shell=ps=>ps.filter(p=>p.y<low||p.y>=high).map(p=>[p.id,p.color,p.x,p.y,p.z,p.r].join('/')).sort().join(';')
 if(shell(slice)!==shell(ref.ranges[i]))throw Error('需要保留原底板、楼板和层间连接件')
 const groups=ref.ranges.slice()
 groups[i]=slice
 const check=KitCheck.run(groups.flat(),ref.starts)
 if(!check.ok||check.warnings.length)throw Error(check.errors[0]||check.warnings[0])
 const design=slice.filter(p=>p.y>=low&&p.y<high).map(p=>({...p,y:p.y-low}))
 if(!design.length)throw Error('这一层还是空的')
 const id='local-'+slots[i]+'-'+B.revision(slice)
 if(catalogue.has(id+'@1'))throw Error('这层已在模块库中')
 const spec={kind:slots[i],id,version:1,name,story:'按自己的图纸搭建，可在本机重复使用。',c:design.at(-1).color,custom:true,
   make({put}){for(const part of design)put(part)}}
 return {spec,record:{name,i,parts:slice},count:slice.length}
}
window.StreetKits={add,list,reference,candidate,extension,slots:Object.freeze(slots),titles:Object.freeze(titles),defaults,build,pack}
})()
