'use strict'
const fs=require('node:fs'),path=require('node:path')
const R=require('../web/street-retail-core.js')
function createRetail({data,B,atomic,fail,digest,random}){
 const caches=new WeakMap()
 function load(room,saved){
  if(!/^[a-f0-9]{16}$/.test(saved.roomId))fail('请重新进入街区。',409,'RETAIL_STORAGE')
  const dir=path.join(data,'retail'),file=path.join(dir,saved.roomId+'.json')
  let state
  try{state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):R.empty()}
  catch{fail('小店存档暂时无法读取。',503,'RETAIL_STORAGE')}
  const ctx={state,commit(next){
   fs.mkdirSync(dir,{recursive:true,mode:0o700})
   atomic(file,next)
   ctx.state=next
   return true
  }}
  caches.set(room,ctx)
  return ctx
 }
 return function retail({b,who,saved,room}){
  const p=b.payload
  if(!p||Array.isArray(p)||typeof p.profile!=='string'||!/^[0-9a-f]{48}$/.test(p.profile))
   fail('请在当前浏览器中重新打开小店。')
  const {profile,...payload}=p
  const me={id:digest('retail/'+saved.roomId+'/'+profile),name:who.name}
  const cache=caches.get(room)||load(room,saved)
  return R.dispatch({...cache,B,me,lots:saved.lots,action:b.action,payload,
   nonce:()=>random(12),signature:digest})
 }
}
module.exports={createRetail}
