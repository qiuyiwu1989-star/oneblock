#!/usr/bin/env node
// Exercise the public CLI in separate processes. Only temporary outputs
// are written, and only generated modules are loaded into the test registry.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const {K}=require('./street-kits.cjs')

const cli=path.join(__dirname,'street-module.cjs')
const loader=path.join(__dirname,'street-kits.cjs')
const samplePath=path.join(__dirname,'../samples/模块开发/山茶壶.json')
const example=JSON.parse(fs.readFileSync(samplePath,'utf8'))
const installed=K.slots.map(kind=>K.list(kind).map(v=>v.key))
const count=i=>installed.reduce((n,group,j)=>j===i?n:n*group.length,1)
const original=K.reference()
const root=fs.mkdtempSync(path.join(os.tmpdir(),'street-module-'))
const tmp=name=>path.join(root,name)
const write=(name,data)=>{
  const file=tmp(name+'.json')
  fs.writeFileSync(file,JSON.stringify(data))
  return file
}
function cmd(args,ok=true,preload=[]) {
  const p=spawnSync(process.execPath,[...preload.flatMap(s=>['-r',s]),cli,...args,'--json'],{
    cwd:root,encoding:'utf8',maxBuffer:8*1024*1024
  })
  if(p.error) throw p.error
  assert.equal(p.status,ok?0:1,args.join(' ')+'\n'+p.stderr+p.stdout.slice(0,550))
  assert.equal(p.stderr,'')
  const result=JSON.parse(p.stdout)
  if (!ok) assert.equal(result.ok,false)
  return result
}
const nameFor=(d,m)=>path.join(d,'street-kit-'+m.id+'-v'+m.version+'.js')
const read=(d,name)=>fs.readFileSync(path.join(d,name),'utf8')
const parsed=(d,name)=>JSON.parse(read(d,name+'.json'))
const rejects=(file,flags,pattern)=>{
  const dest=tmp('should-never-exist')
  const answer=cmd([file,...flags,'--out',dest],false)
  assert.match(answer.error,pattern)
  assert.ok(!fs.existsSync(dest))
}
function trialSet(report,i) {
  assert.equal(report.ok,true)
  assert.equal(report.combinations,count(i))
  assert.equal(report.passed,count(i))
  assert.equal(report.trials.length,count(i))
  assert.equal(new Set(report.trials.map(v=>v.recipe.join('+'))).size,count(i))
  for (const r of report.trials) {
    assert.equal(r.ok,true)
    assert.equal(r.flat,48)
    assert.deepEqual(r.pins,[12,12])
    assert.deepEqual(r.reasons,[])
    assert.deepEqual(r.support,[])
    assert.equal(r.recipe[i],report.key)
    r.recipe.forEach((v,j)=>assert.ok(j===i||installed[j].includes(v)))
  }
  assert.equal(report.extension.keep_old.total,report.layer.parts)
  assert.equal(report.extension.reuse_old.reused+report.extension.reuse_old.total,report.layer.parts)
}
function verifyBundle(dir,report,i) {
  assert.deepEqual(parsed(dir,'report'),report)
  const data=parsed(dir,'module')
  const house=parsed(dir,'house')
  const record=parsed(dir,'record')
  assert.equal(data.parts.length,report.layer.design)
  assert.equal(record.i,i)
  assert.equal(record.parts.length,report.layer.parts)
  assert.equal(house.revision,report.sample.revision)
  assert.equal(house.series.modules[i].revision,report.layer.revision)
  assert.equal(house.series.modules[i].count,report.layer.parts)
  assert.equal(house.parts.length,report.sample.pieces)
  assert.equal(read(dir,'compatibility.csv').trim().split('\r\n').length,count(i)+1)
  const book=read(dir,'manual.html')
  assert.equal((book.match(/<article>/g)||[]).length,report.sample.steps)
  assert.ok(book.includes(report.layer.revision))
  const audit=spawnSync(process.execPath,[
    path.join(__dirname,'preflight.cjs'),path.join(dir,'house.json'),'--with',path.join(dir,'bags.csv')
  ],{cwd:root,encoding:'utf8'})
  assert.equal(audit.status,0,audit.stdout+audit.stderr)
  const generated=nameFor(dir,data)
  require(generated)
  const actual=K.build(report.sample.recipe)
  assert.deepEqual(actual.ranges[i],record.parts)
  assert.deepEqual(K.pack(actual),house)
  // Check the generated plugin against every recorded pairing, not only
  // the house chosen as the illustrated sample.
  for (const row of report.trials) {
    const candidate=K.build(row.recipe)
    assert.equal(candidate.revision,row.revision)
    assert.deepEqual(candidate.ranges[i],record.parts)
  }
  assert.deepEqual(cmd([path.join(dir,'module.json'),'--check',dir],true,[loader,generated]),report)
}

try {
  const catalog=cmd(['--list'])
  assert.deepEqual(catalog.map(r=>r.modules.map(m=>m.key)),installed)
  assert.deepEqual(catalog.map(r=>r.combinations),K.slots.map((_,i)=>count(i)))

  // Use a fresh name if a developer has already installed the sample.
  const demo=structuredClone(example)
  const already=installed[2].some(k=>k.startsWith(demo.id+'@'))
  if (already) {
    demo.id='tea-test-only'
    demo.name='测试用山茶壶'
    demo.places.at(-1)[1]=14
  }
  const design=write('designer',demo)
  const dir=tmp('new-roof')
  const r=cmd([design,'--out',dir])
  trialSet(r,2)
  assert.equal(r.layer.small,0)
  assert.deepEqual(r.layer.rare,[])
  assert.equal(r.withLayerNotes,0)
  assert.deepEqual([r.layer.design,r.layer.fixed,r.layer.parts],[70,16,86])
  if (!already) {
    assert.equal(r.sample.revision,'c5e3da1e')
    assert.equal(r.layer.revision,'74af9269')
    assert.deepEqual([r.extension.keep_old.total,r.extension.reuse_old.reused,r.extension.reuse_old.total],[86,18,68])
    assert.deepEqual(cmd([samplePath]),r)
    for (const [generated,stored] of [['house.json','云雾茶社.json'],['bags.csv','云雾茶社分袋.csv']]) {
      assert.equal(read(dir,generated)===read(path.dirname(samplePath),stored),true,stored+' 与图纸不一致')
    }
  }
  assert.deepEqual(cmd([design,'--check',dir]),r)
  assert.deepEqual(cmd([path.join(dir,'module.json'),'--check',dir]),r)
  const standalone=cmd([path.join(dir,'record.json')])
  assert.equal(standalone.layer.revision,r.layer.revision)
  assert.equal(standalone.sample.revision,r.sample.revision)
  const extracted=cmd([path.join(dir,'house.json'),'--slot','roof','--name','提取新壶'])
  assert.equal(extracted.sample.revision,r.sample.revision)
  assert.deepEqual(extracted.layer,r.layer)
  verifyBundle(dir,r,2)
  const plugin=nameFor(dir,demo)
  const installedMismatch=cmd([design,'--story','另一份故事','--check',dir],false,[loader,plugin])
  assert.match(installedMismatch.error,/已登记/)
  const repeat=cmd([design,'--out',dir],false)
  assert.match(repeat.error,/已存在/)
  fs.appendFileSync(path.join(dir,'compatibility.csv'),'modified')
  assert.match(cmd([design,'--check',dir],false).error,/compatibility.csv/)

  // For the other two layers, change an actual authored piece in the
  // source house. Keep every mandatory socket and deck untouched.
  for (const [i,kind] of ['shop','floor'].entries()) {
    const doc=K.pack(original)
    const changed=structuredClone(doc.parts)
    const p=changed.find(v=>v.y===(i?21:1) && v.color!==4 && B.ids(v.id,4).length)
    p.color=4
    const src=write(kind,B.pack(0,0,changed))
    const dst=tmp(kind)
    const args=['--slot',kind,'--name','自制'+kind,'--id','smoke-'+kind]
    const summary=cmd([src,...args,'--out',dst])
    trialSet(summary,i)
    assert.equal(summary.sample.revision,B.revision(changed))
    assert.deepEqual(summary.extension.changed,[i])
    verifyBundle(dst,summary,i)
    const altered=write(kind+'-stale',{...doc,parts:changed})
    rejects(altered,args,/revision/)
    const layer=parsed(dst,'record')
    layer.parts=layer.parts.slice(1)
    rejects(write(kind+'-broken',layer),[],/保留原底板/)
  }

  const name='陶壶<壹>'
  const markup='试着给茶壶画上 </script> 和 "杯"。'
  const revised={...demo,id:'camera',version:2,name,title:name,story:markup}
  const upgraded=tmp('rev2')
  const update=cmd([write('new-release',revised),'--out',upgraded])
  assert.equal(update.key,'camera@2')
  const js=fs.readFileSync(nameFor(upgraded,revised),'utf8')
  assert.ok(!js.includes('<')&&!js.includes('</script>'))
  assert.ok(read(upgraded,'manual.html').includes('陶壶&lt;壹&gt;'))
  require(nameFor(upgraded,revised))
  assert.equal(K.list('roof').find(v=>v.id==='camera').story,markup)
  assert.deepEqual(K.reference().parts,original.parts)

  const one=row=>write('one',{...demo,places:[row]})
  const weak=cmd([one(['p',15,13,8,0,3]),'--out',tmp('weak')],false)
  assert.equal(weak.passed,0)
  assert.equal(weak.trials.length,count(2))
  assert.equal(weak.trials[0].support[0].cell,'N9')
  assert.ok(!fs.existsSync(tmp('weak')))
  const reach=cmd([one(['p',15,12,8,0,4])])
  assert.equal(reach.withLayerNotes,count(2))
  assert.equal(reach.trials[0].notes[0].type,'reach')
  assert.equal(reach.trials[0].notes[0].local[0].y,0)
  const rare=cmd([one(['p',4,2,2,0,8,8])])
  assert.equal(rare.layer.rare.length,1)
  assert.ok(rare.layer.rare[0].sets<50)
  rejects(one(['b',15,2,2,78]),[],/局部高度/)
  rejects(one(['b',15,14,11,0,2,2]),[],/楼板的搭接/)
  rejects(write('tile',{...demo,places:[['p',2,3,3,1,2],['t',15,3,3,0,2]]}),[],/光面板/)
  const unsorted=write('unsorted',{...demo,places:demo.places.slice().reverse()})
  trialSet(cmd([unsorted]),2)
  rejects(one(['t',15,16,1,0]),[],/地块/)
  rejects(one(['p',-1,2,2,0]),[],/颜色/)
  rejects(one(['unknown',15,2,2,0]),[],/放置指令/)
  rejects(write('clash',{...demo,places:[demo.places[0],demo.places[0]]}),[],/重叠/)
  rejects(write('format',{...demo,interface:'other'}),[],/接口/)
  rejects(write('duplicate',K.pack(original)),['--slot','roof','--name','复刻层'],/相同/)
  rejects(design,['--slot','shop'],/层位/)
  rejects(design,['--id','camera'],/已有/)
  rejects(design,['--id','../bad'],/--id/)
  rejects(design,['--version','1.2'],/整数/)
  rejects(design,['--name','胶片相机'],/同名/)
  rejects(design,['--name','=123'],/分袋表/)
  rejects(design,['--something'],/未知参数/)
  const broken=parsed(dir,'module')
  broken.parts.at(-1).id='99999999'
  rejects(write('missing-piece',broken),[],/未收录/)
  console.log('通过三种层位 '+K.slots.map((_,i)=>count(i)).join(' + ')+' 组搭配、插件回读、旧图重建、记录回读、版本和失败路径检查。')
} finally {
  fs.rmSync(root,{recursive:true,force:true})
}

