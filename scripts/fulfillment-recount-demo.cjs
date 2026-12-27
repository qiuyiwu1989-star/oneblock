'use strict'
// A reproducible exercise uses the disposable desk generator exclusively. Its
// batch fingerprint is public and can never match a pending street order.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {createDesk}=require('./fulfillment-core.cjs')
const {render}=require('./fulfillment-recount.cjs')
const Core=require('../web/fulfillment/recount-core.js')
const folder=path.join(__dirname,'..','docs','分袋复核台')
function extract(text){
 const data=text.match(/id="plan">([^<]+)<\/script>/)
 assert(data)
 return JSON.parse(data[1])
}
function demo(){
 const d=createDesk()
 try{
   const row=d.queue().find(r=>r.supply===12&&r.basket)
   const v=d.act({op:'view',id:row.id})
   const out=d.act({op:'export',format:'recount',id:row.id,stamp:v.stamp,version:v.version})
   const plan=extract(out.text)
   plan.practice=true
   plan.batch=createHash('sha256').update(JSON.stringify(['exercise',plan.catalog,plan.bags])).digest('hex').slice(0,20).toUpperCase()
   const a=Core.create(plan)
   for(const [i,b] of plan.bags.entries()){
     for(const [key,n] of b.target)a.change(i,key,n)
     if(i===0){a.change(i,'4211210',-1);a.change(i,'301024',1)}
     if(i===1){a.change(i,'301024',-1);a.change(i,'4211210',1)}
     if(i===6){a.change(i,'300324',-1);a.change(i,'300323',1)}
     a.commit(i)
   }
   assert.deepEqual(a.summary(),{actual:12,ok:5,counted:8,bad:3,pending:0})
   const m=a.settle()
   assert.deepEqual([m.move,m.take,m.remove,m.identify],[2,1,1,0])
   const files={'分袋复核台·教学.html':render(plan),'错袋首盘.json':a.snapshot()}
   return {files,plan}
 }finally{d.dispose()}
}
function check(){
 const {files}=demo()
 for(const [name,content] of Object.entries(files))assert.ok(fs.readFileSync(path.join(folder,name),'utf8')===content,name+' 与复核台不一致。')
 console.log('教学批次核对通过。8 袋 12 件，错 3 袋。')
}
module.exports={demo,folder,extract,check}
if(require.main===module){
 const args=process.argv.slice(2)
 if(args.length===1&&args[0]==='--check')check()
 else if(args.length===2&&args[0]==='--out'&&!args[1].startsWith('-')){
   const dir=path.resolve(args[1]),{files}=demo()
   fs.mkdirSync(path.dirname(dir),{recursive:true})
   fs.mkdirSync(dir)
   for(const [name,s] of Object.entries(files))fs.writeFileSync(path.join(dir,name),s,{flag:'wx'})
   console.log('练习已生成',dir)
 }else console.log('node scripts/fulfillment-recount-demo.cjs --check 或 --out 新目录')
}
