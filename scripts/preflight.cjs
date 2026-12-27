#!/usr/bin/env node
'use strict'
// Preflight for independent, single-kit files. Never starts a server or reads
// a user's street data, order directory, browser state, network or printer.
const fs=require('node:fs'),path=require('node:path')
const {audit,root}=require('./preflight-core.cjs')
const {render}=require('./preflight-report.cjs')
const help=[
  '积木工厂 · 试制核验',
  'node scripts/preflight.cjs [--out 新目录] [--json] 图纸.json [--with 附件] … [第二件.json …]',
  'node scripts/preflight.cjs --samples [--out 新目录]',
  'node scripts/preflight.cjs --exercise [--out 新目录]',
  '',
  '主件为 brick-world/v1 单套图纸。每个 --with 只属于前一个主件。',
  '可附完整用量 CSV、个人用量 JSON、街景分袋表、花灯定位表、LDraw、诊所报告、礼盒 HTML。',
  '未提供的文件不核验。不要传入存档、订单或含个人信息的文件。',
  '--samples  检查三份现有图纸及其实际附件。',
  '--exercise 仅在内存中制造故障和一份待复测记录。预期退出码 1。',
  '--out      写入新目录中的 preflight.html 和 preflight.json，已有目录不会覆盖。',
  '--json     将完整机器可读报告写入标准输出，默认显示简报。'
].join('\n')
const file=p=>({path:path.join(root,p)})
const paper='docs/纸质样板/'
function samples(){
 const group=(p,...files)=>({design:file(p),attachments:files.map(file)})
 return [
   group(paper+'桃桃的朱砂红花灯.json',paper+'桃桃的朱砂红花灯.ldr',paper+'备料表.csv',paper+'分步定位.csv',
     paper+'花灯个人用量.csv',paper+'花灯个人用量.json',paper+'花灯逐项询价.csv','samples/积木礼盒·朱砂红花灯.html'),
   group('samples/松林小屋.json','samples/松林小屋.ldr','samples/备料清单.csv','samples/Pick-a-Brick.csv'),
   group('samples/街景系列01/时光照相馆.json','samples/街景系列01/时光照相馆分袋.csv')
 ]
}
function exercise(){
 const raw=p=>fs.readFileSync(path.join(root,p),'utf8'),item=(ext,value)=>({path:'exercise.'+ext,bytes:typeof value==='string'?value:JSON.stringify(value)})
 const lamp=JSON.parse(raw(paper+'桃桃的朱砂红花灯.json'))
 lamp.name='故障练习 · 花灯'
 lamp.steps[1][0]=lamp.steps[1][1]
 const list=JSON.parse(raw(paper+'花灯个人用量.json'))
 ;[list[0].quantity,list[2].quantity]=[list[2].quantity,list[0].quantity]
 const model=raw(paper+'桃桃的朱砂红花灯.ldr').replace('1 71 -120 -16 -140','1 71 -100 -16 -140')
 const {B}=require('./street-server.cjs').library()
 const clinic=require('../web/street-clinic-core.js').create(B)
 const loose={...B.pack(0,0,clinic.example(false).parts),name:'复测练习 · 围墙'}
 const report=clinic.analyze(loose).report
 report.test_notes=[{finding:1,scope:'检查项',result:'有松动或偏转',date:'',comment:'教学样例'}]
 return [{design:item('json',lamp),attachments:[item('json',list),item('ldr',model)]},
   {design:item('json',loose),attachments:[item('json',report)]},
   {design:item('json',padDrift(B)),attachments:[]}]
}
// Swap a 1×2 plate and tile in the middle of one contact row. The volume,
// assembly order, count, extent and all local BOMs stay unchanged. Only the
// exact locations of two studs differ from the published floor interface.
function padDrift(B){
 const original=JSON.parse(fs.readFileSync(path.join(root,'samples/街景系列01/时光照相馆.json'),'utf8'))
 const pads=original.parts.filter(p=>p.x===7&&p.y===17&&p.z<=3)
 if(pads.length!==2||pads[0].id!=='3023b'||pads[1].id!=='3069b')throw Error('街景样板已变化，请更新接口练习。')
 ;[pads[0].z,pads[1].z]=[pads[1].z,pads[0].z]
 const d=B.pack(0,0,original.parts)
 d.name='故障练习 · 楼层接口';d.series=original.series
 d.series.modules[0].revision=B.revision(d.parts.filter(p=>p.y<18))
 d.series.check.revision=d.revision
 return d
}
function parse(args){
 const opts={mode:'local',jobs:[]}
 for(let i=0;i<args.length;i++){
   const x=args[i],next=()=>{
     const value=args[++i]
     if(!value||value.startsWith('--'))throw Error('需要文件或目录参数。')
     return value
   }
   if(x==='--json'){opts.json=true;continue}
   if(x==='--out'&&!opts.out){opts.out=next();continue}
   if(x==='--with'&&opts.jobs.length){opts.jobs.at(-1).attachments.push({path:next()});continue}
   if(['--samples','--exercise'].includes(x)&&opts.mode==='local'){opts.mode=x.slice(2);continue}
   if(x.startsWith('-'))throw Error('参数无效。--with 需跟在主件之后。请加 --help 查看用法。')
   opts.jobs.push({design:{path:x},attachments:[]})
 }
 if(opts.mode!=='local'){
   if(opts.jobs.length)throw Error('教学模式不能与自选文件混用。')
   opts.jobs=opts.mode==='samples'?samples():exercise()
 }
 if(!opts.jobs.length)throw Error('请指定图纸 JSON 或使用 --samples。')
 if(opts.out&&fs.existsSync(opts.out))throw Error('输出目录已存在。请另选一个新目录，避免覆盖旧报告。')
 return opts
}
function save(dir,batch){
 const resolved=path.resolve(dir)
 const html=render(batch),json=JSON.stringify(batch,null,2)+'\n'
 fs.mkdirSync(path.dirname(resolved),{recursive:true})
 fs.mkdirSync(resolved,{mode:0o700})
 const write=(name,bytes)=>fs.writeFileSync(path.join(resolved,name),bytes,{encoding:'utf8',flag:'wx',mode:0o600})
 write('preflight.json',json);write('preflight.html',html)
}
function summary(batch){
 const lines=['试制核验　'+batch.batchId+'　'+(batch.mode==='exercise'?'教学故障，预期退出码 1':'仅作数字复核')]
 for(const r of batch.reports){
   const m=r.measure
   lines.push('['+r.index+'] '+r.name+'　'+(r.revision||'无版本')+'　'+({BLOCKED:'退回校正',RETEST:'实物问题待复测',TRIAL:'数字资料相符，待实物试拼'})[r.status])
   lines.push('  '+[m.pieces,m.skus,m.expectedSteps,m.components].map((v,i)=>(v??'—')+[' 件',' 种',' 步',' 个连通组'][i]).join('，')+
     (r.files.length===1?'。只检查图纸，未提供附件。':'。附件 '+(r.files.length-1)+' 份，跳过 '+r.skipped+' 份。'))
   for(const v of r.issues.slice(0,6))lines.push('  '+(v.file?'附件 '+v.file:'主件')+' · '+v.code+'　'+v.detail)
   if(r.totalIssues>6)lines.push('  共 '+r.totalIssues+' 处差异，详见核验报告。')
   if(r.status!=='BLOCKED')lines.push('  待复核配色 '+m.reviewKinds+' 种，现场复核卡 '+r.tasks.length+' 项，需复测试拼记录 '+r.holds+' 条。')
 }
 return lines.join('\n')+'\n'
}
function main(args){
 if(args.length===1&&args[0]==='--help'){console.log(help);return 0}
 const opts=parse(args),batch=audit(opts.jobs,opts.mode)
 if(opts.out)save(opts.out,batch)
 process.stdout.write(opts.json?JSON.stringify(batch,null,2)+'\n':summary(batch)+(opts.out?'已生成 preflight.html 和 preflight.json。请用浏览器打开 HTML，按 A4 纵向打印。\n':''))
 return batch.summary.blocked||batch.summary.retest?1:0
}
module.exports={samples,exercise,parse,main,summary}
if(require.main===module){
 try{process.exitCode=main(process.argv.slice(2))}
 catch(e){console.error('未生成报告。'+(e.code?'请检查文件和新目录的读写权限。':e.message));process.exitCode=2}
}
