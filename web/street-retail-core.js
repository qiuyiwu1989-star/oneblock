// Shop rules shared by the browser and LAN host. No payments or buyer identities.
;(function(){
'use strict'
function need(ok,message,code='INVALID',status=400){
 if(!ok)throw Object.assign(Error(message),{code,status})
}
const object=o=>!!o&&typeof o==='object'&&!Array.isArray(o)
const id=s=>typeof s==='string'&&/^[a-f0-9]{24}$/.test(s)
function nonce(bytes=12){
 return Array.from(crypto.getRandomValues(new Uint8Array(bytes)),v=>v.toString(16).padStart(2,'0')).join('')
}
function profile(read,store){
 const key='retail-profile-v1',existing=read(key)
 if(typeof existing==='string'&&/^[a-f0-9]{48}$/.test(existing))return existing
 const value=nonce(24)
 need(store(key,value)===true&&read(key)===value,'请先为本机店铺凭据腾出空间。','RETAIL_STORAGE',503)
 return value
}
function keys(o,allowed){
 need(object(o)&&Object.keys(o).every(k=>allowed.includes(k)),'小店请求含有无法识别的字段。')
}
function words(value,n,required=false){
 need(typeof value==='string'&&value.length<=n*2,'请检查小店文字长度。')
 const s=value.normalize('NFC').trim()
 need((!required||s)&&Array.from(s).length<=n,'请检查商品和店铺名称或介绍长度。')
 need(!/[\x00-\x1f\x7f-\x9f<>\u202a-\u202e\u2066-\u2069\u200b\ufeff]/.test(s)&&
  !/(?:\b(?:https?|file|blob|javascript|data):|(?:street|session|token|receipt)=|[a-f0-9]{40})/i.test(s),
  '小店公开文字中请勿包含链接、凭据或特殊控制符。')
 return s
}
const row=p=>[p.id,p.color,p.x,p.y,p.z,p.r]
function expand(r){
 need(Array.isArray(r)&&r.length===6,'无效的商品零件记录。')
 const [id,color,x,y,z,q]=r
 return {id,color,x,y,z,r:q}
}
// 7,500 placements fit below the normal 400 KB request cap.
function pack(payload){
 if(!Array.isArray(payload?.items))return payload
 return {...payload,items:payload.items.map(item=>{
  if(!Array.isArray(item?.parts))return item
  const {parts,...rest}=item
  return {...rest,rows:parts.map(row)}
 })}
}
function piece(B,item){
 keys(item,['name','parts','rows','revision'])
 const name=words(item.name,32,true)
 need(Object.hasOwn(item,'parts')!==Object.hasOwn(item,'rows'),'请提供一份完整的商品图纸。')
 const data=item.parts??item.rows
 need(Array.isArray(data)&&data.length>=2&&data.length<=2500,'一件作品需要 2 至 2500 个零件，含底板。')
 const parts=data.map(input=>{
  const p=item.parts?input:expand(input)
  need(object(p)&&typeof p.id==='string'&&Object.hasOwn(B.types,p.id),'无效的商品零件号。')
  return expand(row(p))
 })
 try{B.check(parts)}catch(e){need(false,e.message,'INVALID_LAYOUT',422)}
 const revision=B.revision(parts)
 need(item.revision===undefined||item.revision===revision,'作品有变动，请重新选取图纸。','WORK_CHANGED',409)
 return {name,revision,parts}
}
const empty=()=>({schema:1,version:0,shops:[],requests:[]})
const receiptLimit=256
function dispatch({B,state,me,lots,action,payload:p={},commit,nonce:makeId=nonce,signature}){
 need(object(state)&&state.schema===1&&Number.isSafeInteger(state.version)&&state.version>=0&&
  Array.isArray(state.shops)&&Array.isArray(state.requests),'无法读取当前店铺存档。','RETAIL_STORAGE',503)
 need(typeof me?.id==='string'&&me.id.length>0&&Array.isArray(lots)&&object(p),'请先进入街区。')
 const house=key=>lots.find(l=>l.key===key)
 const vacant=key=>!(house(key)?.parts?.length>1)
 const changed=()=>need(false,'店铺已经更新，请重新打开后查看。','SHOP_CHANGED',409)
 const current=()=>{
  need(id(p.id),'店铺编号无效。')
  const shop=state.shops.find(s=>s.id===p.id)
  need(shop,'小店已经关门，请重新查看店铺列表。','SHOP_MISSING',404)
  return shop
 }
 function project(s,detail=false){
  const {id,key,name,description,greeting,ownerName,version}=s
  return {id,key,name,description,greeting,ownerName,version,mine:s.owner===me.id,vacant:vacant(key),
   items:s.items.map(w=>{
    const item={name:w.name,revision:w.revision,count:w.parts.length,hearts:w.votes.length,hearted:w.votes.includes(me.id)}
    if(detail)item.parts=w.parts.map(q=>({...q}))
    return item
   })}
 }
 // Include occupied-lot changes, even though the house and shop are stored separately.
 // A list version never contains the customer's internal identity.
 function result(detail,again=false){
  const shops=state.shops.map(s=>project(s))
  const stamp=JSON.stringify([state.version,shops.map(s=>[
   s.id,s.version,s.mine,s.vacant,house(s.key)?.version,house(s.key)?.name,s.items.map(w=>w.hearted)
  ])])
  const version=signature?signature(stamp):stamp
  if(action==='list'&&p.version===version)return {version,same:true}
  const out={version,shops}
  if(detail)out.shop=project(detail,true)
  if(again)out.again=true
  return out
 }
 if(action==='list'){
  keys(p,['version'])
  return result()
 }
 if(action==='view'){
  keys(p,['id','version'])
  const s=current()
  if(p.version!==undefined&&p.version!==s.version)changed()
  return result(s)
 }
 need(['save','heart','close'].includes(action),'不支持这项小店操作。')
 need(id(p.requestId)&&Number.isSafeInteger(p.version)&&p.version>=0,'请重新打开小店后操作。')
 let target,records,token
 if(action==='save'){
  keys(p,['id','requestId','key','version','name','description','greeting','items'])
  need(typeof p.key==='string'&&/^[0-7]$/.test(p.key),'请选择街上的一栋房子。')
  need(p.version===0?!p.id:id(p.id),'店铺编号或版本无效。')
  need(Array.isArray(p.items)&&p.items.length>=1&&p.items.length<=3,'请选择一至三件作品。')
  records=p.items.map(w=>piece(B,w))
  need(new Set(records.map(w=>w.revision)).size===records.length,'同一张图纸只能上架一次。')
  target={key:p.key,name:words(p.name,18,true),description:words(p.description??'',60),greeting:words(p.greeting??'',50)}
  // The host compares a digest of the complete normalized placement data. The local
  // desk uses the same revision numbers as the shelf to keep its retry history small.
  token=[target,records.map(w=>[w.name,w.revision,signature?w.parts.map(row):w.parts.length])]
 }else if(action==='heart'){
  keys(p,['id','requestId','version','revision'])
  need(typeof p.revision==='string'&&/^[0-9a-f]{8}$/.test(p.revision),'商品图纸版本无效。')
  token=p.revision
 }else keys(p,['id','requestId','version'])
 const fingerprint=JSON.stringify([action,p.id||'',p.version,token])
 const key=signature?signature(me.id+'/'+p.requestId):me.id+'/'+p.requestId
 const mark=signature?signature(fingerprint):fingerprint
 const replay=state.requests.find(r=>r.key===key)
 if(replay){
  need(replay.mark===mark,'请求编号已经用于另一项操作。','RETAIL_MISMATCH',409)
  return result(action==='close'?null:state.shops.find(s=>s.id===replay.id),true)
 }
 function persist(old,next,again=false){
  const shops=state.shops.filter(s=>s!==old)
  if(next)shops.push(next)
  shops.sort((a,b)=>Number(a.key)-Number(b.key))
  const requests=[{key,mark,id:next?.id||old.id},...state.requests].slice(0,receiptLimit)
  const updated={schema:1,version:state.version+(old===next?0:1),shops,requests}
  let ok=false
  try{ok=commit(updated)===true}catch{}
  need(ok,'保存店铺失败，请检查主机或本机存储空间后重试。','RETAIL_STORAGE',503)
  state=updated
  return result(next,again)
 }
 const old=action==='save'&&!p.version?null:current()
 if(old){
  if(action==='heart')need(old.owner!==me.id,'只能给别人的店铺送心。','OWN_SHOP',403)
  else need(old.owner===me.id,'请使用开店时的浏览器打理自己的店铺。','NOT_OWNER',403)
  if(old.version!==p.version)changed()
 }
 if(action==='close')return persist(old,null)
 if(action==='heart'){
  need(!vacant(old.key),'店铺地址已空，请等店主重新选址。','SHOP_VACANT',409)
  const item=old.items.find(w=>w.revision===p.revision)
  if(!item)changed()
  if(item.votes.includes(me.id))return persist(old,old,true)
  const items=old.items.map(w=>w===item?{...w,votes:[...w.votes,me.id]}:w)
  return persist(old,{...old,items})
 }
 need(!vacant(p.key),'请选一栋已经建好的房子。','SHOP_VACANT',409)
 need(!state.shops.some(s=>s!==old&&s.owner===me.id),'本街已有你的小店，可以直接改店名或迁店。','ONE_SHOP',409)
 need(!state.shops.some(s=>s!==old&&s.key===p.key),'这里已经有一家店了，请另选位置。','SHOP_OCCUPIED',409)
 const items=records.map(w=>{
  const prev=old?.items.find(i=>i.revision===w.revision)
  const same=prev&&JSON.stringify(prev.parts)===JSON.stringify(w.parts)
  return {...w,votes:same?prev.votes:[]}
 })
 const shopId=old?.id||makeId()
 need(id(shopId)&&(old||!state.shops.some(s=>s.id===shopId)),'新店编号冲突，请重试。','SHOP_CHANGED',409)
 return persist(old,{...target,id:shopId,version:p.version+1,owner:me.id,ownerName:words(me.name,20,true),items})
}
const api={nonce,profile,pack,empty,dispatch}
if(typeof module==='object'&&module.exports)module.exports=api
else window.StreetRetailCore=api
})()
