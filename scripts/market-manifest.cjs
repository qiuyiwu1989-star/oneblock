#!/usr/bin/env node
'use strict'
// Reads exactly one local basket order. Generates off-machine plans only.
const os=require('node:os'),path=require('node:path')
const {merchant,library}=require('./street-server.cjs')
const M=require('../web/street-market-core.js')
function build(data,id,format){
 const o=merchant(data,'show',id)
 if(o.format!=='brick-market/v1')throw Error('需要材料篮合单。')
 if(o.offers){
   const accepted=o.offers.at(-1)
   if(accepted.reply?.action!=='accept')throw Error('请等买家同意报价后再导出配货计划。')
   Object.assign(o,M.reprice(o,accepted.prices),{offer_id:accepted.id})
 }
 if(format==='--json')return JSON.stringify(M.allocation(o),null,2)+'\n'
 const {B,LIB}=library()
 return M.sheets(o,B,LIB,{labels:format==='--labels'})
}
module.exports={build}
if(require.main===module){
 try{
   const args=process.argv.slice(2)
   let data=path.join(os.homedir(),'.brick-street')
   if(args[0]==='--data'){args.shift();data=path.resolve(args.shift())}
   if(args.length!==2||!['--json','--sheet','--labels'].includes(args[0]))throw Error('用法  node scripts/market-manifest.cjs [--data 数据目录] --json|--sheet|--labels 合单号')
   process.stdout.write(build(data,args[1],args[0]))
 }catch(e){console.error(e.message);process.exitCode=1}
}
