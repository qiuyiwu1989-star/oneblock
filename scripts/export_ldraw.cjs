#!/usr/bin/env node
'use strict'
// Offline module -> .ldr. No parts are retrieved or bundled.
const fs=require('node:fs'),path=require('node:path')
const {library}=require('./street-server.cjs')
const {create}=require('../web/street-ldraw.js')
try{
 const args=process.argv.slice(2)
 let report=false,out=null,input=null
 while(args.length){
   const arg=args.shift()
   if(arg==='--report')report=true
   else if(arg==='--dir'&&args[0]&&!args[0].startsWith('-'))out=args.shift()
   else if(arg.startsWith('-')||input)throw Error('用法  node scripts/export_ldraw.cjs [--report] [--dir 输出目录] 图纸.json')
   else input=arg
 }
 if(!input)throw Error('请指定要转换的单件作品 JSON。')
 const info=fs.statSync(input)
 if(!info.isFile()||info.size>16000000)throw Error('请提供小于 16 MB 的单件作品 JSON。')
 const doc=JSON.parse(fs.readFileSync(input,'utf8').replace(/^\uFEFF/,''))
 const {B,LIB}=library()
 const result=create(B,LIB).convert(doc)
 if(!result.ok&&!report)throw Error(result.issues[0].message)
 const text=report?JSON.stringify(result.report,null,2)+'\n':result.text
 if(!out)process.stdout.write(text)
 else{
   const filename=report?'check-'+(result.report.revision||'invalid')+'.json':result.filename
   fs.mkdirSync(out,{recursive:true})
   const file=path.join(out,filename)
   fs.writeFileSync(file,text,{encoding:'utf8',flag:'wx',mode:0o600})
   process.stdout.write(file+'\n')
 }
 if(!result.ok)process.exitCode=1
}catch(e){console.error(e.message);process.exitCode=1}
