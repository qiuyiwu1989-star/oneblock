// Compare two plain JSON snapshots. Only a still-valid prefix of the original
// history counts as an earlier export. No user-supplied file is sent upstream.
;(function(){
'use strict'
function equal(a,b){
 if(a===b)return true
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
 const names=Object.keys(a)
 return names.length===Object.keys(b).length&&names.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]))
}
function compare(expected,report){
 const bad=()=>{throw Error('记录与原合单不一致。请核对单号、资料目录和文件内容。')}
 if(report?.format!=='brick-vendor-audit/v1'||report.dry_run!==true||
   !Array.isArray(report.offers)||!report.offers.length||report.offers.length>32)bad()
 const count=report.offers.length,total=expected.offers.length
 if(count>total)bad()
 const prefix=expected.offers.slice(0,count),entry=prefix.at(-1),provided=report.offers.at(-1)
 // A previously exported open quote can predate the buyer's answer.
 const missingReply=!!entry.reply&&provided&&!Object.hasOwn(provided,'reply')
 if(missingReply){
   const {reply,...issued}=entry
   prefix[count-1]=issued
 }
 if(!equal({...expected,offers:prefix},report))bad()
 return {id:report.id,complete:count===total&&!missingReply,count,total,
   original_cents:expected.original_cents,latest_cents:expected.offers.at(-1).total_cents}
}
if(typeof module!=='undefined'&&module.exports)module.exports={compare}
else window.compareVendorAudit=compare
})()
