'use strict'
// Reconciliations append to the order. The submitted quote, credentials and
// frozen basket never change. Both local processes use the same short writer lock.
const fs=require('node:fs'),{createHash,randomBytes}=require('node:crypto')
const M=require('../web/street-market-core.js')
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const ok=(c,m,status=400)=>{if(!c)throw Object.assign(Error(m),{status})}
const keys=(v,allowed)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>allowed.includes(k))
const levels=[15,60,1440,4320,10080],maxOffers=32
const legacy=['PENDING_REVIEW','REVIEWED','DECLINED']
const statuses=[...legacy,'QUOTED','QUOTE_RETURNED','QUOTE_ACCEPTED']
const iso=ms=>new Date(ms).toISOString()
const time=v=>{const ms=Date.parse(v);ok(Number.isFinite(ms)&&iso(ms)===v,'核价时间记录不一致。');return ms}
function note(text,required=true){
  ok(typeof text==='string'&&text.trim().length>=(required?2:0)&&text.trim().length<=140&&!/[\x00-\x1f\x7f<>\u202a-\u202e\u2066-\u2069]/.test(text),'请填写 2 至 140 字说明，不含换行或尖括号。')
  return text.trim()
}
function locked(file,task){
  const path=file+'.vendor-lock'
  let fd
  for(let i=0;i<2;i++){
    try{fd=fs.openSync(path,'wx',0o600);break}catch(e){
      if(e.code!=='EEXIST')throw e
      // No normal operation runs for minutes. Recover an abandoned gate only
      // if it still belongs to a former process and is a plain file.
      try{
        const stat=fs.lstatSync(path)
        if(stat.isFile()&&stat.size<32&&Date.now()-stat.mtimeMs>120000){
          const pid=Number(fs.readFileSync(path,'utf8'))
          let dead=!pid
          if(Number.isInteger(pid)&&pid>0)try{process.kill(pid,0)}catch(err){dead=err.code==='ESRCH'}
          if(dead){fs.unlinkSync(path);continue}
        }
      }catch(err){if(err.code==='ENOENT')continue}
      break
    }
  }
  ok(fd!=null,'另一端正在更新，请稍后刷新核对。',409)
  try{
    fs.writeFileSync(fd,String(process.pid))
    return task()
  }finally{fs.closeSync(fd);fs.rmSync(path,{force:true})}
}
const previous=a=>a.length?a.at(-1).id:null
const expired=(item,now=Date.now())=>!!item&&!item.reply&&Date.parse(item.expires_at)<=now
const stamp=(order,original)=>order.offers?.length?hash([original,order.status,order.offers.at(-1)]):original
function compute(order,prices){
  try{return M.reprice(order,prices)}catch(err){ok(false,err.message)}
}
function draft(order,base,input){
  ok(keys(input,['after','minutes','reason','prices'])&&levels.includes(input.minutes),'请核对报价内容与有效期。')
  ok(input.after===null||typeof input.after==='string'&&/^[a-f0-9]{64}$/.test(input.after),'缺少上一份报价版本。')
  const reason=note(input.reason),prices=input.prices
  const q=compute(order,prices)
  const check=hash([base,input.after,input.minutes,reason,prices])
  return {after:input.after,check,minutes:input.minutes,reason,prices,total_cents:q.total_cents,short_count:q.short_count,fees:q.fees}
}
function compose(order,base,history,d,now){
  const prev=history.at(-1)
  ok(history.length<maxOffers,'此单已达 32 轮，请用原图纸重新提交。',409)
  ok(d.after===previous(history),'已有另一份报价，请刷新核对。',409)
  ok(!prev||prev.reply?.action==='return'||expired(prev,now),'请等买家退回或本轮报价过期。',409)
  ok(now>=time(prev?.reply?.at||prev?.issued_at||order.created_at),'时间早于上一条记录，请核对主机时钟。',409)
  const fields={version:history.length+1,source:base,quote_id:order.quote_id,prior:prev?.reply?.seal||prev?.id||null,
    issued_at:iso(now),expires_at:iso(now+d.minutes*60000),...d}
  return {...fields,id:hash(fields)}
}
function decision(item,action,reason,now){
  ok(['accept','return'].includes(action),'请选择同意或退回。')
  ok(now>=time(item.issued_at),'请核对主机时钟。',409)
  if(action==='accept'){
    ok(reason==='','同意时请勿附加修改条件。')
    ok(!expired(item,now),'报价已过期，请等待商家重新出具。',409)
    ok(item.short_count===0,'仍有缺料，不能同意。请退回并说明需求。',409)
  }
  const fields={action,reason:note(reason,action==='return'),at:iso(now)}
  return {...fields,seal:hash([item.id,fields])}
}
function verify(order,base){
  const history=order.offers
  if(history===undefined){
    ok(legacy.includes(order.status),'该状态需要人工核价记录。')
    return
  }
  ok(order.format==='brick-market/v1'&&Array.isArray(history)&&history.length&&history.length<=maxOffers,'核价历史格式异常。')
  const entries=[]
  for(const current of history){
    const {after,minutes,reason,prices,reply}=current
    const input=draft(order,base,{after,minutes,reason,prices})
    const expected=compose(order,base,entries,input,time(current.issued_at))
    if(reply)expected.reply=decision(expected,reply.action,reply.reason,time(reply.at))
    ok(hash(expected)===hash(current),'人工核价或买家回复与版本记录不一致。',409)
    entries.push(current)
  }
  const last=history.at(-1)
  const required=last.reply?.action==='accept'?['QUOTE_ACCEPTED','REVIEWED','DECLINED']:last.reply?['QUOTE_RETURNED']:['QUOTED']
  ok(required.includes(order.status),'合单状态与最后一次核价不一致。',409)
  return last
}
function availability(order,now=Date.now()){
  const item=order.offers?.at(-1)
  const stage=expired(item,now)?'QUOTE_EXPIRED':order.status
  return {stage,canQuote:order.format==='brick-market/v1'&&['PENDING_REVIEW','QUOTE_RETURNED','QUOTE_EXPIRED'].includes(stage)&&(order.offers?.length||0)<maxOffers,
    canPick:['PENDING_REVIEW','QUOTE_ACCEPTED'].includes(stage),round:item?.version||0,
    offer_total:item?.total_cents??null,offer_short:item?.short_count??null,original_cents:order.total_cents}
}
function check(order,base,input,now=Date.now()){
  const d=draft(order,base,input)
  ok(availability(order,now).canQuote,'当前不可发出报价，刷新后核对状态。',409)
  compose(order,base,order.offers||[],d,now)
  return d
}
function publish(order,base,x,now=Date.now()){
  ok(x.confirm===true&&x.code===order.order_id.slice(-4),'请核对报价并输入单号最后四位。')
  const d=draft(order,base,x.draft)
  ok(x.check===d.check,'预览后内容已改变，请重新核对。',409)
  if(order.offers?.some(v=>v.check===d.check))return false
  ok(availability(order,now).canQuote,'当前不可发出报价，刷新后核对状态。',409)
  const history=order.offers||[]
  const item=compose(order,base,history,d,now)
  order.offers=[...history,item];order.status='QUOTED'
  return true
}
function answer(order,p,now=Date.now()){
  ok(keys(p,['offer_id','action','reason'])&&typeof p.offer_id==='string'&&/^[a-f0-9]{64}$/.test(p.offer_id),'报价版本无效。')
  const found=order.offers?.find(v=>v.id===p.offer_id)
  ok(found&&order.format==='brick-market/v1','找不到对应核价记录。请重新读取回执。',409)
  if(found.reply){
    if(found.reply.action===p.action&&found.reply.reason===p.reason?.trim())return false
    ok(false,'本轮已有回复，不能再次修改。',409)
  }
  ok(order.status==='QUOTED'&&found===order.offers.at(-1),'此报价已被新版本替代，请重新读取回执。',409)
  found.reply=decision(found,p.action,p.reason,now)
  order.status=p.action==='accept'?'QUOTE_ACCEPTED':'QUOTE_RETURNED'
  return true
}
module.exports={locked,stamp,statuses,verify,availability,check,publish,answer}
