#!/usr/bin/env node
'use strict'
// Deterministic test data only. Redirect stdout to a new CSV, never a supplier file.
const {library}=require('./street-server.cjs')
const M=require('../web/street-market-core.js')
function sampleStock({low=false}={}){
 const {B,Shops}=library()
 const lines=Shops.list.map(l=>M.packLine(B,l))
 const all=M.plan(lines)
 const base=String(lines[0].doc.bom.find(r=>r.id==='91405').element_id)
 return ['bin,element_id,unit_price,available',...all.items.map((r,i)=>{
   const bin='DEMO-'+String(i+1).padStart(4,'0')
   const n=low&&base===r.element_id?0:r.need*2
   return [bin,r.element_id,((18+i%9*7)/100).toFixed(2),n].join(',')
 })].join('\n')+'\n'
}
module.exports={sampleStock}
if(require.main===module){
 const args=process.argv.slice(2)
 if(args.some(s=>s!=='--low')){console.error('用法  node scripts/market-stock.cjs [--low]');process.exitCode=1}
 else process.stdout.write(sampleStock({low:args.includes('--low')}))
}
