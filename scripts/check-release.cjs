#!/usr/bin/env node
// Run the distribution, not a developer profile. Only the listed project trees
// are staged. Each generator has a fresh destination, never the source folder.
'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawn}=require('node:child_process')
const root=path.resolve(__dirname,'..')
const node=process.execPath,windows=process.platform==='win32'
const required='kit_advisor portal portal_print portal_vision street_module train_cars train_play train city album architect atlas beacon buddy builds carnival clinic cobuild cohesion copilot_tools districts dollhouse draw drive expedition expo facade_bricks facade_vision factory flight flight_core fulfillment fulfillment_recount garden gift harness home infinity interior_rain invite island island_online jiangnan kit_check kits landmarks ldraw market market_offers market_supply mini outing park_online park_plan park_prize park_rides paths postride postride_paper preflight rebrickable relay retail sail sandbox scan series server skyplane social starlight stockroom story_fair street_distance street_photo studio tower trial trunk tryon volume wish'
const smoke='portal city train_play builds studio kit_check harness ldraw server market market_supply rebrickable fulfillment_recount postride_paper gift scan factory trial preflight market_offers'
const names=str=>['test.cjs',...str.split(' ').map(s=>'test_'+s+'.cjs')]
const folders=['scripts','web','vendor','data','docs','samples','output','outputs']
const entries=['street.html','index.html','开始游玩.html','实物试拼记录台.html','照片工坊.html','组合实验室.html','启动共建.command','体验双端沙盘.command','安装本机AI.command','README.md']
const ignored=new Set(['node_modules','__pycache__','orders','rooms','fulfillment-progress','market-snapshots'])
const help=[
 'node scripts/check-release.cjs [--quick | --materials] [--python 解释器路径] [--verbose] [--list]',
 '默认按文件名串行运行 scripts/test*.cjs，再复核发布样板、数据生成及可用的 Python 校验。',
 '--quick  核心冒烟测试，不等于完整发布核验。    --list  只列计划。',
 '--materials  单独复算样板的款色、清单与抽核覆盖，核对公开统计表。',
 '--python  显式选择已安装的 Python 3.9+。          --verbose  展开测试输出。',
 '仅用临时副本和回环端口。不会联网下载、安装依赖、调用浏览器或加载本机模型。',
 '退出码 0  所运行项目通过，注意可选跳过。  1  测试失败。  2  启动或参数失败。'
].join('\n')
const ensure=(v,msg)=>{if(!v)throw Error(msg)}
const now=()=>process.hrtime.bigint()
const seconds=t=>(Number(now()-t)/1e9).toFixed(2)+'s'
function options(argv){
 const out={}
 while(argv.length){
   const arg=argv.shift()
   if(['--quick','--materials','--list','--verbose','--help'].includes(arg))out[arg.slice(2)]=true
   else if(arg==='--python'&&argv[0]&&!argv[0].startsWith('-')){
     const bin=argv.shift()
     out.python=/[\\/]/.test(bin)?path.resolve(bin):bin
   }else throw Error('未知或不完整的参数 '+arg+'\n'+help)
 }
 return out
}
function copy(src,to){
 const file=fs.lstatSync(src)
 if(file.isDirectory()){
   fs.mkdirSync(to,{recursive:true})
   for(const item of fs.readdirSync(src)){
     if(item.startsWith('.')||ignored.has(item))continue
     copy(path.join(src,item),path.join(to,item))
   }
 }else if(file.isFile()){
   fs.mkdirSync(path.dirname(to),{recursive:true})
   fs.copyFileSync(src,to)
 }else throw Error('发布文件需为普通文件或目录，拒绝跟随链接 '+path.basename(src))
}
function stage(dest){
 for(const item of [...folders,...entries]){
   if(fs.existsSync(path.join(root,item)))copy(path.join(root,item),path.join(dest,item))
 }
}
function files(dir,prefix=''){
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(item=>{
   const name=prefix+item.name
   return item.isDirectory()?files(path.join(dir,item.name),name+'/'):[name]
 })
}
function match(a,b,label){
 ensure(fs.existsSync(a),'生成器未写出 '+label)
 ensure(fs.existsSync(b),'发布包缺少 '+label)
 const next=fs.readFileSync(a),prior=fs.readFileSync(b)
 if(next.equals(prior))return
 let i=0
 while(i<next.length&&next[i]===prior[i])i++
 throw Error('重建内容不同 '+label+'，第 '+(i+1)+' 字节起有差异。发布包 '+prior.length+' 字节，重建 '+next.length+' 字节。')
}
function jobs(quick){
 const tests=quick?names(smoke):Array.from(new Set([...names(required),...fs.readdirSync(__dirname).filter(s=>/^test.*\.cjs$/.test(s))])).sort()
 const list=tests.map(file=>({file}))
 for(const base of ['print-sample','fulfillment-recount-demo','postride-paper','street-kits','cohesion','home-index']){
   if(!quick||['print-sample','fulfillment-recount-demo'].includes(base))list.push({file:base+'.cjs',args:['--check']})
 }
 list.push({file:'seams.cjs',compare:'data/seams.json'},{file:'study_florist.cjs',compare:'docs/门前两盆花.csv'})
 for(const [file,count] of [['sample.cjs',5],['studio.cjs',4],['street-samples.cjs',9]]){
   if(!quick||file==='sample.cjs')list.push({file,count})
 }
 list.push({file:'check-release.cjs',args:['--materials']})
 list.push({file:'colors/verify.py'},{file:'test_sample.py'})
 if(!quick)list.push({file:'package_data.py',catalog:true},{file:'print-sample-test.py',pdf:true},{file:'check_postride_paper.py',pdf:true})
 return list
}
const label=j=>[j.file,...j.args||[],j.count||j.catalog?'· 副本重建':j.compare?'· 对照 '+j.compare:''].join(' ').trim()
// Public fixtures only. No street is started and no user file is consulted.
// Count a shape/colour as covered only for the primary element actually
// selected by B.pack, not for another candidate with a similar appearance.
function survey(){
 const read=f=>fs.readFileSync(path.join(root,f),'utf8')
 const json=f=>JSON.parse(read(f))
 const {B,Shops,LIB}=require('./street-server.cjs').library()
 const M=require('../web/street-market-core.js')
 for(const [field,file] of [['e','data/colors/elements.json'],['std','data/standard.json']]){
   ensure(JSON.stringify(LIB[field])===JSON.stringify(json(file)),'网页库与 '+file+' 不一致')
 }
 const evidence=new Set()
 for(const row of read('scripts/colors/official_checks.csv').trim().split(/\r?\n/).slice(1)){
   const [e,p,c,level,...url]=row.split(',')
   ensure(!evidence.has(e)&&LIB.e.parts[p]?.[c]?.includes(e)&&level&&LIB.evidence[e]===url.join(','),'候选号与抽核记录不一致 '+e)
   evidence.add(e)
 }
 ensure(evidence.size===Object.keys(LIB.evidence).length,'抽核记录数量不一致')
 const shapes=new Set(),colors=new Set(),all=new Set(),primary=new Set()
 let single=0,many=0
 for(const id of Object.keys(B.types))for(const c of B.swatches){
   const ids=B.ids(id,c)
   if(!ids.length)continue
   shapes.add(id);colors.add(c);primary.add(ids[0])
   for(const e of ids)all.add(e)
   ids.length===1?single++:many++
 }
 const rows=[]
 const emit=(...cells)=>rows.push('| '+cells.join(' | ')+' |')
 emit(shapes.size,colors.size,single+many,single,many,all.size,[...primary].filter(e=>evidence.has(e)).length)
 const count=(name,revision,n,bags,bom)=>{
   const checked=bom.filter(p=>evidence.has(p.element_id))
   emit(name,revision,n,bom.length,bags,checked.length,checked.reduce((sum,r)=>sum+(r.qty??r.need),0))
 }
 const samples=['samples/松林小屋.json','samples/花园里的我.json','docs/纸质样板/桃桃的朱砂红花灯.json'].map(json)
 for(const w of [...samples,...Shops.list]){
   const d=B.pack(0,0,w.parts)
   if(w.revision)ensure(d.revision===w.revision,'样板图纸版本不同 '+w.name)
   count(w.name,d.revision,d.parts.length,d.steps.length,d.bom)
 }
 const total=M.plan(Shops.list.map(w=>M.packLine(B,w)))
 count('首街五款各一套','合计',total.part_count,total.fees.bags,total.items)
 console.log('款式 / 颜色 / 款色 / 单候选 / 多候选 / 候选元素 / 首选有官方抽核')
 console.log(rows[0])
 console.log('作品 / 版本 / 件数 / 款色 / 袋数 / 首选有官方抽核的款色 / 对应件数')
 console.log(rows.slice(1).join('\n'))
 console.log('公开抽核表 '+evidence.size+' 个元素。候选与抽核均不表示有库存或已经实物试拼。')
 const file='docs/材料准确性与出库门槛.md'
 const published=new Set(read(file).split(/\r?\n/).map(s=>s.trim()))
 for(const row of rows)ensure(published.has(row),file+' 的数据需要复核\n'+row)
}
function envFor(temp){
 const dirs=[path.join(temp,'home'),path.join(temp,'tmp')]
 for(const p of dirs)fs.mkdirSync(p,{recursive:true})
 const [home,tmp]=dirs
 const env={HOME:home,USERPROFILE:home,TMPDIR:tmp,TEMP:tmp,TMP:tmp,LC_ALL:'en_US.UTF-8',LANG:'en_US.UTF-8',
   PYTHONDONTWRITEBYTECODE:'1',PYTHONUTF8:'1',NO_PROXY:'*',PATH:path.dirname(node)+path.delimiter+(process.env.PATH||'')}
 for(const key of ['SystemRoot','SYSTEMROOT','WINDIR','COMSPEC','PATHEXT','LOCALAPPDATA','ProgramFiles']){
   if(windows&&process.env[key])env[key]=process.env[key]
 }
 return env
}
let live=null,stopped=false
function stop(){
 if(!live)return
 if(!windows)try{process.kill(-live.pid,'SIGKILL');return}catch{}
 live.kill('SIGKILL')
}
function interrupt(){stopped=true;stop()}
const clip=(s,len=5000)=>s.length<=len?s:s.slice(0,Math.floor(len/2))+'\n…\n'+s.slice(-Math.floor(len/2))
function command(bin,args,cwd,env){
 return new Promise((resolve,reject)=>{
   const child=spawn(bin,args,{cwd,env,detached:!windows,windowsHide:true,stdio:['ignore','pipe','pipe']})
   live=child
   const stdout=[],stderr=[]
   let bytes=0,fault=null
   const watch=setTimeout(()=>{fault=Error('超过 300 秒，已中止当前测试。');stop()},300000)
   const read=arr=>data=>{
     if(fault)return
     bytes+=data.length
     if(bytes>16*1024*1024){fault=Error('子进程输出大于 16 MB。');stop();return}
     arr.push(data)
   }
   child.stdout.on('data',read(stdout));child.stderr.on('data',read(stderr))
   child.on('error',e=>{fault=e})
   child.on('close',(code,sig)=>{
     live=null;clearTimeout(watch)
     if(fault)return reject(fault)
     const output=Buffer.concat(stdout),log=[output.toString(),Buffer.concat(stderr).toString()].join('\n').trim()
     if(code!==0)return reject(Error((sig?'收到 '+sig:'退出码 '+code)+'\n'+clip(log)))
     resolve({output,log})
   })
 })
}
async function pythonInfo(options,cwd,env){
 const probe='import sys; print(".".join(map(str,sys.version_info[:3])))'
 const modules='import importlib.util as u; print(int(u.find_spec("pypdf") is not None))'
 const candidates=options.python?[options.python]:windows?['python','python3']:['python3','python']
 let reason='未找到 Python 3.9+'
 for(const bin of candidates){
   let info
   try{info=await command(bin,['-E','-s','-B','-c',probe],cwd,env)}
   catch(e){
     if(e.code==='ENOENT'&&!options.python)continue
     throw Error('Python 解释器探测失败 '+e.message)
   }
   const version=info.output.toString().trim()
   ensure(/^\d+\.\d+\.\d+$/.test(version),'Python 解释器版本无法识别。')
   const v=version.split('.').map(Number)
   if(v[0]===3&&v[1]>=9){
     const check=await command(bin,['-I','-B','-X','utf8','-c',modules],cwd,env)
     return {bin,pdf:check.output.toString().trim()==='1',version}
   }
   reason='需要 Python 3.9+，本机为 '+version
 }
 if(options.python)throw Error(reason)
 return {reason}
}
const sqlCheck=[
 'import sqlite3,sys',
 'a=sqlite3.connect("file:data/bricks.sqlite?mode=ro",uri=True)',
 'a.execute("ATTACH DATABASE ? AS rebuilt",(sys.argv[1],))',
 'for db in ("main","rebuilt"):',
 '    if a.execute(f"PRAGMA {db}.integrity_check").fetchone()!=("ok",): raise ValueError(db+" SQLite integrity")',
 '    if a.execute(f"PRAGMA {db}.foreign_key_check").fetchall(): raise ValueError(db+" SQLite foreign keys")',
 'for t in ("cad","standard","colors","elements","official_checks","sources","palette"):',
 '    for l,r in (("main","rebuilt"),("rebuilt","main")):',
 '        if a.execute(f"SELECT * FROM {l}.{t} EXCEPT SELECT * FROM {r}.{t} LIMIT 1").fetchone() is not None: raise ValueError(t+" contents differ")',
 '    if a.execute(f"SELECT count(*) FROM main.{t}").fetchone()!=a.execute(f"SELECT count(*) FROM rebuilt.{t}").fetchone(): raise ValueError(t+" counts differ")',
 'a.close()'
].join('\n')
async function runJob(j,{cwd,env,temp,py,opts}){
 const isPython=j.file.endsWith('.py')
 const pathName='scripts/'+j.file
 ensure(fs.existsSync(path.join(cwd,pathName)),'缺失 '+pathName)
 if(isPython&&py.reason)return py.reason
 if(j.pdf&&!py.pdf)return '所选 Python 缺 pypdf，跳过 PDF 文字回读'
 const cmd=(bin,args,dest)=>command(bin,args,dest,env)
 const python=(args,dest)=>cmd(py.bin,['-I','-B','-X','utf8',...args],dest)
 let at=cwd
 if(j.count||j.catalog){
   at=fs.mkdtempSync(path.join(temp,'rebuild-'))
   copy(path.join(cwd,pathName),path.join(at,pathName))
   if(j.catalog){
     for(const item of ['dimensions.json','standard.json','ldraw.jsonl','manifest.json','colors/elements.json']){
       copy(path.join(cwd,'data',item),path.join(at,'data',item))
     }
     copy(path.join(cwd,'scripts/colors/official_checks.csv'),path.join(at,'scripts/colors/official_checks.csv'))
     fs.mkdirSync(path.join(at,'web'))
   }else{
     copy(path.join(cwd,'web'),path.join(at,'web'))
     fs.mkdirSync(path.join(at,'samples'))
     if(j.file==='studio.cjs')copy(path.join(cwd,'samples/松林小屋.json'),path.join(at,'samples/松林小屋.json'))
   }
 }
 const result=isPython?await python([pathName],at):await cmd(node,[pathName,...(j.args||[])],at)
 if(opts.verbose&&result.log)console.log(clip(result.log,8000))
 if(j.compare)ensure(result.output.equals(fs.readFileSync(path.join(cwd,j.compare))),'输出与 '+j.compare+' 不同')
 if(j.count){
   const generated=files(path.join(at,'samples')).filter(f=>j.file!=='studio.cjs'||f!=='松林小屋.json')
   ensure(generated.length===j.count,'生成文件数量异常，预期 '+j.count+'，实际 '+generated.length)
   for(const f of generated)match(path.join(at,'samples',f),path.join(cwd,'samples',f),'samples/'+f)
 }
 if(j.catalog){
   for(const f of ['web/library.js','web/catalog.js'])match(path.join(at,f),path.join(cwd,f),f)
   ensure(fs.existsSync(path.join(at,'data/bricks.sqlite')),'生成器未写出 data/bricks.sqlite')
   await python(['-c',sqlCheck,path.join(at,'data/bricks.sqlite')],cwd)
 }
}
async function main(){
 const opts=options(process.argv.slice(2))
 if(opts.help)return console.log(help)
 ensure(Number(process.versions.node.split('.')[0])>=18,'请使用 Node.js 18 或更高版本。')
 if(opts.materials){
   ensure(Object.keys(opts).length===1,'--materials 需单独运行。')
   try{survey()}catch(e){console.error(e.message);process.exitCode=1}
   return
 }
 const batch=jobs(opts.quick)
 if(opts.list)return batch.forEach((j,i)=>console.log(i+1,label(j)))
 const started=now(),temp=fs.mkdtempSync(path.join(os.tmpdir(),'brick-release-'))
 process.on('SIGINT',interrupt);process.on('SIGTERM',interrupt)
 try{
   const cwd=path.join(temp,'release'),env=envFor(temp)
   console.log('积木工厂 · '+(opts.quick?'快速回归':'全量回归')+'　Node '+process.versions.node+'　'+batch.length+' 项')
   console.log('独立临时副本，串行运行。跳过浏览器、外部服务、模型下载和缓存归档。')
   stage(cwd)
   const py=await pythonInfo(opts,cwd,env)
   console.log(py.reason||'Python '+py.version+'　pypdf '+(py.pdf?'已发现':'未安装'))
   const failed=[],skipped=[]
   let ok=0
   for(const [i,j] of batch.entries()){
     if(stopped)break
     const name=label(j),start=now()
     const idx='['+String(i+1).padStart(2,'0')+'/'+batch.length+']'
     try{
       const reason=await runJob(j,{cwd,env,temp,py,opts})
       if(reason){skipped.push(name);console.log(idx,'跳过',name,'·',reason)}
       else{ok++;console.log(idx,'通过',name,seconds(start))}
     }catch(e){
       failed.push(name)
       console.error(idx,'失败',name,seconds(start),'\n'+clip(e.message).replaceAll(temp,'<临时目录>'))
     }
   }
   if(stopped){process.exitCode=130;console.error('回归已中断。');return}
   console.log('\n'+(opts.quick?'快速':'全量')+'回归　通过 '+ok+'　失败 '+failed.length+'　可选跳过 '+skipped.length+'　耗时 '+seconds(started))
   if(skipped.length)console.log('未覆盖 '+skipped.join('、'))
   if(failed.length){console.error('请复核 '+failed.join('、'));process.exitCode=1}
 }finally{
   process.off('SIGINT',interrupt);process.off('SIGTERM',interrupt)
   fs.rmSync(temp,{recursive:true,force:true,maxRetries:3,retryDelay:100})
 }
}
main().catch(e=>{console.error('未完成回归。'+e.message);process.exitCode=2})
