#!/usr/bin/env node
// Promote a data-only design to a tested StreetKits plug-in. Nothing is
// installed. Registration below lives only for this command's lifetime.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {K} = require('./street-kits.cjs')
const clinic = require('../web/street-clinic-core.js').create(B)
const stock = require('../web/street-stockroom-core.js').create(B,LIB)

const format = 'promenade-module/v1'
const sample = K.reference()
const standard = K.pack(sample).series.interface
const slots = K.slots
const installed = slots.map(kind=>K.list(kind))
const keys = installed.map(v=>v.map(m=>m.key))
const help = [
  '本地模块开发 · 检查一个候选层，试遍当前目录里其余两层的组合。',
  '',
  'node scripts/street-module.cjs --list',
  'node scripts/street-module.cjs samples/模块开发/山茶壶.json --out .cache/茶馆首版',
  'node scripts/street-module.cjs <整栋图纸.json> --slot roof --name 我的招牌 --id my-sign',
  '',
  '支持整栋图纸、收录一层的记录和 promenade-module/v1 局部设计。',
  '可指定 --slot shop|floor|roof、--id、--version、--name、--story、--color 和屋顶的 --title。',
  '默认只读。--json 输出完整报告。--out 新目录 写入可复用文件。--check 目录 比对已有文件。'
].join('\n')
const valueFlags = ['slot','id','version','name','story','color','title','out','check']
const requireThat = (ok,msg) => { if (!ok) throw Error(msg) }
const object = v => v!==null && typeof v==='object' && !Array.isArray(v)
const integer = n => Number.isSafeInteger(n)
const json = value => JSON.stringify(value,null,2)+'\n'
function opts(args) {
  const out = Object.create(null)
  for (let i=0;i<args.length;i++) {
    const arg=args[i]
    if (!arg.startsWith('-')) {
      requireThat(!out.input,'一次只处理一份图纸')
      out.input=arg
      continue
    }
    if (!arg.startsWith('--')) throw Error('未知参数 '+arg)
    const key=arg.slice(2)
    requireThat(!Object.hasOwn(out,key),'重复参数 '+arg)
    if (['json','help','list'].includes(key)) out[key]=true
    else {
      requireThat(valueFlags.includes(key),'未知参数 '+arg)
      const value=args[++i]
      requireThat(value && !value.startsWith('--'),arg+' 需要一个值')
      if (key==='version'||key==='color') {
        requireThat(/^\d+$/.test(value),arg+' 应为整数')
        out[key]=Number(value)
      } else out[key]=value
    }
  }
  requireThat(!out.check||!out.out,'--out 与 --check 只能选一个')
  if (out.list) requireThat(Object.keys(out).every(k=>['list','json'].includes(k)),'--list 可配合 --json 使用')
  return out
}
function catalogue(machine) {
  const all=installed.map((items,i)=>({
    kind:slots[i],title:K.titles[i],
    combinations:keys.reduce((n,a,j)=>i===j?n:n*a.length,1),
    modules:items.map(({key,name})=>({key,name}))
  }))
  if (machine) return json(all)
  return all.map(r=>r.kind+' · '+r.title+'，新增一层可搭配 '+r.combinations+' 款\n'+
    r.modules.map(m=>'  '+m.key+'  '+m.name).join('\n')).join('\n')+'\n'
}
function label(s,what,max) {
  requireThat(typeof s==='string' && s.trim() && !/[\u0000-\u001f\u007f]/.test(s) &&
    Array.from(s.trim()).length<=max,what+' 须为 1 到 '+max+' 字的单行文本')
  return s.trim()
}
function readInput(name) {
  requireThat(name,'请给出输入 JSON，或使用 --help 查看示例')
  let source
  try { source=JSON.parse(fs.readFileSync(name,'utf8').replace(/^\uFEFF/,'')) }
  catch(e) { throw Error('无法读取 JSON 文件。'+e.message) }
  if (Array.isArray(source)) return {parts:source}
  requireThat(object(source),'请提供 JSON 对象或一层的零件数组')
  return source
}
function section(i) {
  const start=sample.starts[i], end=sample.starts[i+1]||120
  const low=start+(i===0?1:3), high=end-(i===2?0:1)
  return {start,end,low,high}
}
function part(p,n) {
  const at='第 '+(n+1)+' 件'
  requireThat(object(p),at+' 缺少零件数据')
  const {id,color,x,z,y,r}=p
  requireThat(typeof id==='string' && Object.hasOwn(B.types,id) && Object.hasOwn(LIB.cross,id) &&
    B.swatches.includes(color) && B.ids(id,color).length,at+' 零件或配色未收录')
  requireThat([x,y,z].every(integer) && [0,1].includes(r),at+' 坐标必须为整数，旋转只能是 0 或 1')
  const [w,d]=B.footprint(p)
  requireThat(x>=0 && z>=0 && x+w<=16 && z+d<=16 && y>=0 && y+B.types[id].plates<=120,
    at+' 超出 16 × 16 地块或 120 板层')
  return {id,color,x,z,y,r}
}
function place(row,n) {
  const at='第 '+(n+1)+' 条放置指令'
  requireThat(Array.isArray(row) && row.length>=5 && row.length<=7 && ['b','p','t'].includes(row[0]),
    at+' 应使用 b、p 或 t，依次给出颜色、x、z、y，可追加宽度与深度')
  const [op,c,x,z,y,w=1,d=1]=row
  requireThat(B.swatches.includes(c),at+' 颜色未收录')
  requireThat([x,z,y,w,d].every(integer) && x>=0 && z>=0 && w>0 && d>0 && x+w<=16 && z+d<=16,
    at+' 需要整数坐标和正尺寸，且要留在 16 × 16 地块内')
  return [op,c,x,z,y,w,d]
}

// Local heights omit the deck and contacts. Reject overlap *before*
// compilation so the author gets both offending row numbers.
function localMake(source,i) {
  requireThat((source.parts===undefined)!==(source.places===undefined),'局部设计应当且只能提供 parts 或 places 其中一种')
  const explicit=source.parts!==undefined
  const rows=explicit?source.parts:source.places
  requireThat(Array.isArray(rows) && rows.length>=1 && rows.length<=2500,'局部设计需要 1 至 2500 条记录')
  const items=rows.map(explicit?part:place)
  const {low,high}=section(i)
  const occupied=new Uint16Array(256*(high-low))
  const boxes=items.map((v,n)=>{
    const [op,,x,z,y,w,d]=explicit?[null,null,v.x,v.z,v.y,...B.footprint(v)]:v
    const h=explicit?B.types[v.id].plates:op==='b'?3:1
    requireThat(y>=0 && y+h<=high-low,'第 '+(n+1)+' 条超出局部高度。可用板层从 0 到 '+(high-low-1))
    for (let j=y;j<y+h;j++) for (let b=z;b<z+d;b++) for (let a=x;a<x+w;a++) {
      const k=j*256+b*16+a
      if (occupied[k]) throw Error('第 '+(n+1)+' 条与第 '+occupied[k]+' 条重叠，局部坐标 ('+[a,b,j]+')，顺序为 x,z,y')
      occupied[k]=n+1
    }
    return {x,z,y,w,d,studs:explicit?B.types[v.id].family!=='Tile':op!=='t'}
  })
  // Rows need not be sorted. Diagnose wholly floating spans in the
  // author's coordinates before the kit builder splits them into parts.
  for (const [n,{x,z,y,w,d}] of boxes.entries()) {
    let contact=false
    for (let b=z;b<z+d&&!contact;b++) for (let a=x;a<x+w&&!contact;a++) {
      const below=occupied[(y-1)*256+b*16+a]
      contact=y===0?i===0 || a>=2&&a<14&&b>=2&&b<10:!!below && boxes[below-1].studs
    }
    requireThat(contact,'第 '+(n+1)+' 条在局部坐标 ('+[x,z,y]+') 下方没有可接合的凸点。'+
      (y===0?'请检查与楼板的搭接。':'请检查下方是否留空或使用了光面板。'))
  }
  if (explicit) return ({put})=>items.forEach(p=>put(p))
  return tools=>{ for (const [op,...args] of items) tools[op](...args) }
}
function fromFile(source,i,name) {
  if (source.format===format) return {make:localMake(source,i)}
  const {start,end}=section(i)
  requireThat(Array.isArray(source.parts) && source.parts.length>=1 && source.parts.length<=2500,'缺少有效的 parts 数组')
  const parts=source.parts.map(part)
  const layer=source.i!==undefined || (source.format===undefined && parts.every(p=>p.y>=start && p.y<end))
  if (layer) {
    requireThat(parts.every(p=>p.y>=start && p.y+B.types[p.id].plates<=end),'层记录包含其它层的零件，须使用整栋图纸或仅包含该层的记录')
  } else {
    B.check(parts)
    requireThat(!parts.some(p=>p.y<start && p.y+B.types[p.id].plates>start),'下层有跨越分界的零件')
  }
  if (source.revision!==undefined) {
    requireThat(B.revision(parts)===source.revision,'零件与输入图纸的 revision 不符，请重新导出')
  }
  return K.candidate(parts,i,name).spec
}
function parameters(source,flags) {
  requireThat([undefined,format,'brick-world/v1'].includes(source.format),'不支持的图纸格式')
  const local=source.format===format
  const boundary=local?source.interface:source.series?.interface
  requireThat(boundary===undefined || boundary===standard,'接口不兼容，本系列使用 '+standard)
  if (source.i!==undefined) requireThat(integer(source.i) && slots[source.i] && !local,'层记录的 i 应为 0、1 或 2')
  const slot=local?source.kind:slots[source.i]
  const kind=flags.slot??slot
  const i=slots.indexOf(kind)
  requireThat(i>=0,'请通过 --slot shop、--slot floor 或 --slot roof 指定层位')
  requireThat(slot===undefined || kind===slot,'--slot 与文件的层位不符')
  const meta=local?source:{}
  const name=label(flags.name??(source.i!==undefined?source.name:meta.name),'模块名（--name）',12)
  requireThat(!/^[=+@-]/.test(name),'模块名会写入分袋表，请勿用表格公式符号开头')
  const version=flags.version??meta.version??1
  requireThat(integer(version) && version>=1,'版本应为正整数')
  const draft=fromFile(source,i,name)
  const id=flags.id??meta.id??draft.id?.replace(/^local-/,'draft-')
  requireThat(typeof id==='string' && /^[a-z][a-z0-9-]{0,34}$/.test(id) && !id.startsWith('local-'),
    '请指定 --id，用小写字母开头，可含小写字母、数字和短横线，最多 35 字符。local- 留给个人模块')
  const old=installed.flat().find(m=>m.id===id)
  const same=flags.check && old?.version===version
  if (old) {
    requireThat(old.kind===kind,'已有同名 ID 位于不同层，请另取 --id')
    requireThat(same || version>old.version,'已有 '+old.key+'，请另取 ID 或使用更高的版本号')
  }
  requireThat(!installed[i].some(m=>m.name===name && m.id!==id),'同层已有同名模块，请另取 --name')
  const story=label(flags.story??meta.story??'在模块工坊里试试这款新设计。','故事',160)
  const c=flags.color??meta.c??19
  requireThat(B.swatches.includes(c),'主题色编号未收录')
  const title=flags.title??meta.title
  const details={kind,id,version,name,story,c}
  if (title!==undefined) {
    requireThat(kind==='roof','整栋标题由屋顶决定')
    details.title=label(title,'整栋标题',30)
  }
  return {i,details,baseline:sample.keys[i],make:draft.make,same:same?old:null}
}


function replace(keys,i,key) {
  const next=keys.slice()
  next[i]=key
  return next
}
function shape(ps) {
  // Ignore entry order and meaningless quarter turns of square parts.
  return ps.map(p=>[p.id,p.color,p.x,p.z,p.y,...B.footprint(p)].join('/')).sort().join(';')
}
function diagnostics(kit,i) {
  const {report,lift}=clinic.analyze(kit)
  const {low,high}=section(i)
  const authored=p=>p.y>=low && p.y<high
  const notes=[]
  for (const f of report.findings) {
    const touched=f.targets.map(j=>kit.parts[j]).filter(p=>p && authored(p))
    if (touched.length) {
      notes.push({type:f.type,title:f.title,why:f.why,fix:f.fix,
        local:touched.map(p=>({...p,y:p.y-low}))})
    }
  }
  // Check that the exposed studs themselves match, not just their span.
  const expected=[]
  for (const z of [2,8]) for (const x of [2,3,7,8,12,13]) expected.push(z*16+x)
  const errors=[]
  for (const y of kit.starts.slice(1)) {
    const top=lift(y)
    if (top.through.length || top.pins.slice().sort((a,b)=>a-b).join()!==expected.join())
      errors.push('第 '+y+' 板层的接口位置不符')
  }
  return {errors,notes,houseNotes:report.findings.length}
}
function combinations(i,key,targetRange) {
  const groups=keys.map((v,j)=>j===i?[key]:v)
  const rows=[]
  for (const a of groups[0]) for (const b of groups[1]) for (const c of groups[2]) {
    const recipe=[a,b,c]
    try {
      const kit=K.build(recipe)
      const check=kit.check
      const {errors,notes,houseNotes}=diagnostics(kit,i)
      const reasons=[...check.errors,...check.warnings,...errors]
      if (B.revision(kit.ranges[i])!==targetRange) reasons.push('这组搭配改变了候选层的零件')
      if (check.weak) reasons.push('存在弱支撑件')
      rows.push({recipe,ok:check.ok && !reasons.length,revision:kit.revision,
        pieces:check.count,sku:check.sku,steps:check.steps,height:check.max,
        flat:check.flat,pins:check.sections.slice(1).map(s=>s.contacts),
        reasons,support:check.checks,houseNotes,notes})
    } catch (e) {
      rows.push({recipe,ok:false,reasons:[e.message]})
    }
  }
  return rows
}

function inspect(source,flags) {
  const {details,baseline,i,make,same}=parameters(source,flags)
  const key=details.id+'@'+details.version
  const prior=K.build(replace(sample.keys,i,baseline))
  if (same) {
    // A post-install --check compares the installed data to an isolated
    // rebuild of the source. Do not trust the installed copy as its proof.
    let seq=0
    while (installed.flat().some(v=>v.id==='module-probe-'+seq)) seq++
    const probe={...details,id:'module-probe-'+seq,make}
    K.add(probe)
    const built=K.build(replace(sample.keys,i,probe.id+'@'+probe.version))
    const current=K.build(replace(sample.keys,i,key))
    requireThat(built.revision===current.revision &&
      ['name','story','title','c'].every(k=>details[k]===same[k]),'已登记的模块与输入设计不一致')
  } else K.add({...details,make})
  const kit=K.build(replace(sample.keys,i,key))
  const group=kit.ranges[i]
  const {low,high}=section(i)
  const design=group.filter(p=>p.y>=low && p.y<high).map(p=>({...p,y:p.y-low}))
  requireThat(design.length,'没有提供设计零件')
  requireThat(design.every(p=>p.y+B.types[p.id].plates<=high-low),'设计件进入了预留的接口板层')
  const candidateShape=shape(group)
  for (const existing of keys[i]) {
    if (existing===key) continue
    const compared=K.build(replace(sample.keys,i,existing))
    requireThat(shape(compared.ranges[i])!==candidateShape,'这一层与已登记模块 '+existing+' 相同。请修改零件后再登记')
  }

  const revision=B.revision(group)
  const trials=combinations(i,key,revision)
  const failures=trials.filter(row=>!row.ok)
  const checked=trials.filter(row=>row.notes?.length)
  const rare=B.bom(design).map(v=>({...v,sets:stock.describe(v.element_id).sets||0})).filter(v=>v.sets<50)
  const comparison=K.extension(prior,kit)
  const issues=[...kit.check.errors,...kit.check.warnings]
  if (kit.check.weak) issues.push('样品存在弱支撑件')
  // A valid sample can also be collected in a personal workshop. The
  // generated plugin uses these exact parts and never calls user code.
  let record
  if (!issues.length) {
    const personal=K.candidate(kit.parts,i,details.name)
    record=personal.record
    const roundTrip=[]
    personal.spec.make({put:p=>roundTrip.push(p)})
    requireThat(B.revision(design)===B.revision(roundTrip),'个人收录层回读与候选图纸不符')
  }
  const report={
    format:'promenade-report/v1',interface:standard,key,kind:details.kind,name:details.name,
    ok:!issues.length && !failures.length,issues,
    layer:{revision,parts:group.length,design:design.length,fixed:group.length-design.length,
      small:design.filter(p=>B.types[p.id].l===1).length,rare},
    sample:{recipe:kit.keys,revision:kit.revision,pieces:kit.parts.length,steps:kit.check.steps},
    comparedTo:baseline,extension:comparison,
    combinations:trials.length,passed:trials.length-failures.length,withLayerNotes:checked.length,
    trials
  }
  const module={format,interface:standard,...details,parts:design}
  return {report,kit,record,module,details}
}
function safeJSON(v) {
  return JSON.stringify(v).replace(/[<>&\u2028\u2029]/g,ch=>'\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0'))
}
function plugin(result) {
  const rows=result.module.parts.map(p=>'      '+safeJSON([p.id,p.color,p.x,p.z,p.y,p.r]))
  return [
    '// Generated by scripts/street-module.cjs. Positions use local plate heights.',
    ';StreetKits.add({',
    '  ...'+safeJSON(result.details)+',',
    '  make({put}){',
    '    const pieces=[',
    rows.join(',\n'),
    '    ]',
    '    for(const [id,color,x,z,y,r] of pieces)put({id,color,x,z,y,r})',
    '  }',
    '})',''
  ].join('\n')
}
function csv(rows) {
  const cell=v=>'"'+String(v).replaceAll('"','""')+'"'
  return '\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n'
}
function files(result) {
  const {kit,module,report,record}=result
  const rows=report.trials
  const doc=K.pack(kit)
  return {
    'module.json':json(module),
    'record.json':json(record),
    'house.json':json(doc),
    'report.json':json(report),
    'manual.html':manualHTML(doc),
    'bags.csv':csv([
      ['作品版本','袋号','模块','模块版本','拼搭步骤','LDraw 编号','颜色编号','颜色','候选元素号','数量'],
      ...doc.series.modules.flatMap((m,i)=>m.bom.map(r=>[
        doc.revision,i+1,m.name,m.revision,m.steps[0]+'–'+m.steps.at(-1),
        r.id,r.color,B.colors[r.color],r.element_id,r.qty
      ]))
    ]),
    'compatibility.csv':csv([
      ['店铺','二层','屋顶','图纸版本','件数','配色件种类','步骤','板高','齐平路面格','二层接点','屋顶接点','整栋诊所提示','涉及设计件的提示','接口验收'],
      ...rows.map(r=>[...r.recipe,r.revision,r.pieces,r.sku,r.steps,r.height,r.flat,...r.pins,
        r.houseNotes,r.notes.length,'通过，待实拼'])
    ]),
    ['street-kit-'+module.id+'-v'+module.version+'.js']:plugin(result)
  }
}
function deliver(flags,result) {
  if (!result.report.ok || (!flags.out && !flags.check)) return
  const dir=path.resolve(flags.out||flags.check)
  const bundle=files(result)
  if (flags.check) {
    for (const [name,data] of Object.entries(bundle)) {
      const file=path.join(dir,name)
      requireThat(fs.existsSync(file) && fs.readFileSync(file,'utf8')===data,'导出内容不一致或缺失 '+name)
    }
    return
  }
  // Use a newly created directory. No source, installed module or prior
  // output can be replaced even if a user accidentally repeats a command.
  requireThat(!fs.existsSync(dir),'输出位置已存在。请换新目录，或使用 --check 核对')
  fs.mkdirSync(path.dirname(dir),{recursive:true})
  fs.mkdirSync(dir)
  for (const [name,data] of Object.entries(bundle)) fs.writeFileSync(path.join(dir,name),data,{flag:'wx'})
}
function human(r,flags) {
  const {layer:l,extension:e}=r
  const text=[
    r.key+' · '+r.name+' · '+l.revision,
    '设计 '+l.design+' 件，固定结构 '+l.fixed+' 件，共 '+l.parts+' 件。设计含 '+l.small+' 个 1×1 件。',
    '搭配检查通过 '+r.passed+' / '+r.combinations+'。涉及设计件的诊所提示出现在 '+r.withLayerNotes+' 组，收录不足 50 套的配色件 '+l.rare.length+' 种。'
  ]
  if (!r.ok) {
    const failed=r.trials.find(v=>!v.ok)
    text.push('未生成文件。'+(failed?failed.recipe.join(' + ')+'，'+failed.reasons.join('。'):r.issues.join('。')))
    if (failed?.support?.length) text.push('首个待查格为 '+failed.support[0].cell+'，第 '+failed.support[0].step+' 步。')
  } else {
    text.push('与 '+r.comparedTo+' 相比，保留原层另备 '+e.keep_old.total+' 件，拆旧复用 '+e.reuse_old.reused+' 件后补 '+e.reuse_old.total+' 件。')
    text.push('样品 '+r.sample.revision+'，共 '+r.sample.pieces+' 件、'+r.sample.steps+' 步。仍需实拼。')
    if (flags.out) text.push('已写入 '+flags.out)
    else if (flags.check) text.push('文件核对通过 '+flags.check)
    else text.push('未写入文件。可用 --out 新目录 输出插件、图纸、说明书和报告。')
  }
  return text.join('\n')+'\n'
}
function main(args) {
  const flags=opts(args)
  if (flags.help || !args.length) return process.stdout.write(help+'\n')
  if (flags.list) return process.stdout.write(catalogue(flags.json))
  const result=inspect(readInput(flags.input),flags)
  deliver(flags,result)
  process.stdout.write(flags.json?json(result.report):human(result.report,flags))
  if (!result.report.ok) process.exitCode=1
}
if (require.main===module) {
  const args=process.argv.slice(2)
  try { main(args) } catch(e) {
    if (args.includes('--json')) process.stdout.write(json({ok:false,error:e.message}))
    else process.stderr.write('模块检查失败。'+e.message+'\n')
    process.exitCode=1
  }
}

