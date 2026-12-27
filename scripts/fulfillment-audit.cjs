#!/usr/bin/env node
'use strict'
// Pure read-only comparison against a caller-selected order directory.
// No default data path, browser session, progress writer, or remote service.
const fs=require('node:fs')
const {compare:verify}=require('../web/fulfillment/audit.js')
const {readAudit}=require('./fulfillment-core.cjs')
function compare(data,report){
 if(report?.format!=='brick-vendor-audit/v1')throw Error('请选择商家导出的核价历史文件。')
 return verify(JSON.parse(JSON.stringify(readAudit(data,report.id))),report)
}
function compareFile(data,file){
 const stat=fs.lstatSync(file)
 if(!stat.isFile()||stat.size>12*1024*1024)throw Error('请选择不超过 12 MB 的核价历史 JSON 文件。')
 let report
 try{report=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))}
 catch{throw Error('核价历史 JSON 格式有误。')}
 return compare(data,report)
}
module.exports={compare,compareFile}
if(require.main===module){
 try{
   const args=process.argv.slice(2)
   if(args.length!==3||args[0]!=='--data'||!args[1].trim())throw Error('用法  node scripts/fulfillment-audit.cjs --data 街区资料目录 核价历史.json')
   const result=compareFile(args[1],args[2])
   console.log(result.complete?'记录与本机原单相符。':'已核对为较早快照，本机已有新报价或买家答复，请重新导出。')
   console.log(result.id+' · 文件 '+result.count+' 轮 · 本机 '+result.total+' 轮 · 原估价 ¥'+(result.original_cents/100).toFixed(2)+' · 最新报价 ¥'+(result.latest_cents/100).toFixed(2))
   if(!result.complete)process.exitCode=2
 }catch(e){
   console.error(e.code?'请检查明确选择的原始目录与文件是否存在且可读。':e.message)
   process.exitCode=1
 }
}
