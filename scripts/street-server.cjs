#!/usr/bin/env node
'use strict'
// A single-writer store for a small, trusted local network. No dependencies or external services.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const http=require('node:http'),os=require('node:os'),{isIPv4}=require('node:net'),{randomBytes,createHash}=require('node:crypto')
const {price}=require('../web/street-api.js')
const ROOT=path.resolve(__dirname,'..'),DEFAULT=path.join(os.homedir(),'.brick-street')
const random=n=>randomBytes(n).toString('hex')
const digest=text=>createHash('sha256').update(text).digest('hex')
const now=()=>new Date().toISOString()
const fail=(message,status=400,code='INVALID',extra={})=>{throw Object.assign(new Error(message),{status,code,...extra})}
const valid=(ok,msg='请求参数无效。')=>{if(!ok)fail(msg)}
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const orderId=id=>typeof id==='string'&&/^BS-\d{8}-[0-9A-F]{16}$/.test(id)
// No address and an explicit (0,0) both refer to the original street.
function district(at){
 if(at===undefined)return null
 valid(obj(at)&&[at.x,at.z].every(n=>Number.isInteger(n)&&Math.abs(n)<=1e9),'街区坐标必须是正负十亿以内的整数。')
 return at.x||at.z?{x:at.x,z:at.z}:null
}
function atomic(file,obj){
 const tmp=file+'.'+random(10)+'.tmp'
 const fd=fs.openSync(tmp,'wx',0o600)
 try{
  try{fs.writeFileSync(fd,JSON.stringify(obj));fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
  fs.renameSync(tmp,file)
 }catch(e){fs.rmSync(tmp,{force:true});throw e}
}
function library(){
 const ctx=vm.createContext({});ctx.window=ctx
 for(const script of ['library','model','street-builds','photo-input']){
   const file=path.join(ROOT,'web',script+'.js')
   vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file})
 }
 return ctx
}
function nickname(s,max=20){
 valid(typeof s==='string'&&s.trim().length&&Array.from(s.trim()).length<=max&&
       !/[\u0000-\u001f\u007f<>&"'\\\u202a-\u202e\u2066-\u2069]/.test(s),'名称需为 1 至 '+max+' 个可显示字符，避免尖括号、引号等特殊符号。')
 return s.trim()
}
const Buddy=require('../web/street-buddy-core.js')
function profile(p,palettes){
 valid(obj(p),'缺少玩家参数。')
 const a=p.avatar||{},avatar={}
 for(const [k,def] of Object.entries({hair:70,face:19,shirt:4,pants:1,style:'side',detail:'stripe',glasses:false})){
  const v=a[k]??def
  const options=palettes[k]||{style:['side','long','bun','cap'],detail:['stripe','jacket','solid'],glasses:[true,false]}[k]
  valid(options.includes(v),'不支持的外观参数 '+k)
  avatar[k]=v
 }
 const room=p.room??''
 valid(typeof room==='string'&&(room===''||/^[0-7]$/.test(room)),'房间编号无效。')
 const out={name:nickname(p.name??'访客'),room,walking:p.walking===true,carry:[4,14,15].includes(p.carry)?p.carry:0,avatar}
 if(!room&&obj(p.mini)){
  const {key,rev,x,z,y,yaw,walk,mask}=p.mini
  if(typeof key==='string'&&/^[0-7]$/.test(key)&&typeof rev==='string'&&/^[a-f0-9]{8}$/.test(rev)&&
   [x,z,y,yaw].every(Number.isFinite)&&x>=0&&x<=16&&z>=0&&z<=16&&y>=1&&y<=130&&Number.isInteger(mask)&&mask>=0&&mask<=7)
   out.mini={key,rev,x,z,y,yaw:yaw%(Math.PI*2),walk:walk===true,mask,...(p.mini.home===true&&[-1,0,1].includes(p.mini.level)?{home:true,level:p.mini.level}:{})}
 }
 if(p.buddy!=null){try{out.buddy=Buddy.shape(p.buddy)}catch{fail('请检查伙伴外观。',400)}}
 for(const key of ['x','z','y','yaw']){
  const v=p[key]??0
  valid(Number.isFinite(v),'玩家坐标无效。')
  const bound=room?(key==='x'?22:14):160
  out[key]=key==='yaw'?v%(2*Math.PI):key==='y'?Math.max(0,Math.min(v,room?10:60)):Math.max(-bound,Math.min(v,bound))
 }
 return out
}
function prepareStock(file){
 if(!file)return null
 const [head,...rows]=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').trim().split(/\r\n?|\n/)
 const fields=line=>line.split(',').map(s=>s.trim().replace(/^"([^"]*)"$/,'$1'))
 const header=fields(head)
 const bin=header.indexOf('bin')
 const [e,p,n]=['element_id','unit_price','available'].map(s=>{
  if(header.filter(x=>x===s).length!==1)throw Error('库存 CSV 需要 element_id,unit_price,available 三列')
  return header.indexOf(s)
 })
 const stock=new Map()
 rows.forEach((line,i)=>{
  if(!line.trim())return
  const f=fields(line)
  if(f.length!==header.length||!/^\d+$/.test(f[e])||stock.has(f[e])||!/^\d{1,7}(\.\d{1,2})?$/.test(f[p])||!/^\d{1,9}$/.test(f[n]))throw Error('库存 CSV 第 '+(i+2)+' 行字段无效或元素号重复')
  const row={cents:Math.round(Number(f[p])*100),available:Number(f[n])}
  if(bin>=0&&/^[\p{L}\p{N}][\p{L}\p{N}_.-]{0,31}$/u.test(f[bin]))row.bin=f[bin]
  stock.set(f[e],row)
 })
 if(!stock.size)throw Error('库存 CSV 为空。')
 return stock
}
function privateIP(ip){
 return isIPv4(ip)&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
}
function networks(){
 return Object.entries(os.networkInterfaces()).flatMap(([name,list])=>list
  .filter(a=>!a.internal&&privateIP(a.address)&&isIPv4(a.netmask))
  .map(a=>({name,ip:a.address,mask:a.netmask})))
  .sort((a,b)=>Number(/^(en|eth|wlan|wi-fi)/i.test(b.name))-Number(/^(en|eth|wlan|wi-fi)/i.test(a.name)))
}
function localPeer(source,target,interfaces){
 if(!isIPv4(source)||!isIPv4(target))return false
 if(source.startsWith('127.'))return true
 if(!privateIP(source)||!privateIP(target))return false
 const subnet=(ip,mask)=>ip.split('.').map((x,i)=>x&mask[i]).join('.')
 return interfaces.some(n=>{
   if(n.ip!==target)return false
   const mask=n.mask.split('.')
   return subnet(source,mask)===subnet(n.ip,mask)
 })
}
function directories(data){
 const rooms=path.join(data,'rooms'),orders=path.join(data,'orders')
 for(const dir of [rooms,orders])fs.mkdirSync(dir,{recursive:true,mode:0o700})
 return {rooms,orders}
}
function listOrders(dir){
 return fs.readdirSync(dir).filter(f=>f.endsWith('.json')&&orderId(f.slice(0,-5))).sort()
}
function merchant(data,op,id,value){
 const {orders}=directories(data)
 const offers=require('./fulfillment-offer.cjs')
 if(op==='list')return listOrders(orders).map(f=>{
   const order=read(path.join(orders,f))
   let {order_id,status,roomId,buyer,key,name,version,quantity,total_cents,created_at}=order
   if(order.offers){
     status=offers.availability(order).stage
     if(order.offers.at(-1)?.reply?.action==='accept')total_cents=order.offers.at(-1).total_cents
   }
   return {order_id,status,roomId,buyer,key,name,version,quantity,total_cents,created_at}
 })
 valid(orderId(id),'请提供完整订单号。')
 const f=path.join(orders,id+'.json')
 const order=op!=='review'?read(f):offers.locked(f,()=>{
   const order=read(f)
   valid(['REVIEWED','DECLINED'].includes(value),'核价结果请使用 REVIEWED 或 DECLINED。')
   valid(!order.offers&&order.status==='PENDING_REVIEW','该单已经处理。')
   order.status=value;order.reviewed_at=now()
   atomic(f,order)
   return order
 })
 const revised=order.offers?require('./fulfillment-core.cjs').normalize(order,id,library().B):null
 if(op==='pack')return order.pack
 if(op==='pick'){
   valid(order.pack?.format==='brick-basket/v1','逐步配货只支持材料篮合单。')
   valid(!revised||revised.q.offer_id,'请等买家同意报价后再导出配货清单。')
   return [...require('../web/street-market-core.js').pickCSV(order.pack.lines,revised?.q||order)].join('')
 }
 const {receipt,replay,fingerprint,...display}=order
 if(revised)Object.assign(display,{active_cents:revised.q.total_cents,stage:revised.meta.stage})
 return display
}
function createService({data=DEFAULT,stockFile,lan=false,host=lan?'0.0.0.0':'127.0.0.1'}={}){
 const {rooms,orders}=directories(data)
 const ctx=library(),{B,Shops,PhotoInput}=ctx
 vm.runInContext(fs.readFileSync(path.join(ROOT,'web/street-infinity.js'),'utf8'),ctx)
 const Ride=require('../web/street-postride-core.js')
 const Garden=require('../web/street-garden-core.js')
 const Album=require('../web/street-album-core.js')
 const island=require('./street-island.cjs').createIsland({fail,random})
 const train=require('./street-train.cjs').createTrain({fail,random,digest})
 const park=require('./street-park.cjs').createPark({fail,random})
 const flight=require('./street-flight.cjs').createFlight({rooms,B,region:ctx.StreetWorld.region,fail,digest,random})
 const writer=require('./street-llm.cjs').createWriter()
 const Story=require('../web/street-story-core.js')
 const cobuild=require('./street-cobuild.cjs').createCobuild({data,B,atomic,fail,digest,random})
 const tower=require('./street-tower.cjs').createTower({data,B,atomic,fail,digest,random})
 const retail=require('./street-retail.cjs').createRetail({data,B,atomic,fail,digest,random})
 const relay=require('./street-relay.cjs').createRelay({data,B,atomic,fail,digest,random})
 const expo=require('./street-expo.cjs').createExpo({data,B,atomic,fail,digest,random})
 const Fair=require('../web/street-fair-core.js')
 const social=require('./street-social.cjs').createSocial({data,B,atomic,fail,digest,random})
 const stock=prepareStock(stockFile),interfaces=networks(),local=interfaces.map(n=>n.ip)
 if(host==='0.0.0.0'&&!local.length)host='127.0.0.1'
 const lanMode=host!=='127.0.0.1'
 if(!['127.0.0.1','0.0.0.0',...local].includes(host))throw Error('请使用 127.0.0.1、--lan 或本机的私有 IPv4 地址。')
 const store=new Map(),index=new Map()
 const market=require('./street-market.cjs').createMarket({data,B,snapshot,stock,orders,index,atomic,fail,digest,random})
 for(const f of listOrders(orders))index.set(read(path.join(orders,f)).replay,f)
 const defaults=Shops.list.concat([1,2,3].map(n=>({name:'新地块 '+n,parts:Shops.blank()})))
 const active=room=>[...room.users.values()].map(u=>u.player)
 const initialInteriors=lots=>lots.map(({key})=>({key,version:0,theme:'day',layout:0,decor:0}))
 const orderFile=id=>path.join(orders,id+'.json')
 function snapshot(x,key,version,user=null){
  valid(obj(x)&&Array.isArray(x.parts)&&x.parts.length>0&&x.parts.length<=2500,'每块地需 1 至 2500 件。')
  const parts=x.parts.map(p=>{
    valid(obj(p)&&typeof p.id==='string'&&Object.hasOwn(B.types,p.id),'无效的零件号。')
    const {id,color,x,y,z,r}=p
    return {id,color,x,y,z,r}
  })
  try{B.check(parts)}catch(e){fail(e.message,422,'INVALID_LAYOUT')}
  return {key,name:nickname(x.name,32),parts,version,revision:B.revision(parts),updatedBy:user?.id||null,updatedAt:now()}
 }
 function clean(room){
  for(const [s,u] of room.users)if(Date.now()-u.time>12000)room.users.delete(s)
 }
 function makeRoom(file,initial,at,story,album){
  if(at)valid(Array.isArray(initial)&&initial.length===defaults.length,'首次进入这个街区需要完整的八块地。')
  const custom=new Map()
  if(initial!=null){
    valid(Array.isArray(initial)&&initial.length<=defaults.length,'初始地块数量不匹配。')
    for(const lot of initial){
      valid(obj(lot)&&/^(0|[1-9]\d*)$/.test(lot.key)&&+lot.key<defaults.length&&!custom.has(+lot.key),'初始地块编号无效或重复。')
      custom.set(+lot.key,lot)
    }
  }
  const lots=defaults.map((p,i)=>snapshot(custom.get(i)||p,String(i),1))
  const saved={roomId:random(8),createdAt:now(),lots,interiors:initialInteriors(lots)}
  if(at)saved.at=at
  if(album){
   saved.branchName=album.name
   saved.interiors=album.interiors.map(i=>({...i,version:1}))
  }
  if(at&&story){
   try{saved.story=Story.validate(story)}
   catch(e){fail('故事图纸格式有误。',422,'BAD_STORY')}
  }
  atomic(file,saved)
  return saved
 }
 function roomFor(token,at,op,initial,story,album){
  if(typeof token!=='string'||!/^[a-f0-9]{48}$/.test(token))fail('邀请链接无效。',403,'DENIED')
  const world=digest(token),id=at?world+'.'+at.x+'.'+at.z:world
  if(op==='branch'&&(store.has(id)||fs.existsSync(path.join(rooms,id+'.json'))))fail('该坐标已有街区。',409,'BRANCH_OCCUPIED')
  if(!store.has(id)){
    const file=path.join(rooms,id+'.json')
    // Only a valid world's first join can seed a district. A sync after a
    // restart loads the saved room, never a new map supplied by a client.
    let saved
    if(fs.existsSync(file))saved=read(file)
    else if(op==='create'||(at&&['join','branch'].includes(op)&&(store.has(world)||fs.existsSync(path.join(rooms,world+'.json'))))){
      saved=makeRoom(file,initial,at,story,album)
    }else fail('找不到这个街区，请检查邀请链接。',404,'NOT_FOUND')
    // Older files gain defaults in memory. Only an explicit edit writes the upgraded file.
    saved.interiors??=initialInteriors(saved.lots)
    store.set(id,{file,saved,users:new Map()})
  }
  const room=store.get(id)
  clean(room)
  return room
 }
 const timer=setInterval(()=>{
  for(const [id,room] of store){clean(room);if(!room.users.size)store.delete(id)}
 },6000)
 timer.unref()
 function getReceipt(body){
   if(!orderId(body.order_id)||!fs.existsSync(orderFile(body.order_id)))fail('订单号或回执不匹配。',404,'NOT_FOUND')
   const {pack,replay,fingerprint,...result}=read(orderFile(body.order_id))
   if(body.receipt!==result.receipt)fail('订单号或回执不匹配。',404,'NOT_FOUND')
   if(pack?.format==='brick-basket/v1')result.pack=pack
   if(result.offers||result.status?.startsWith('QUOTE')){
     try{require('./fulfillment-core.cjs').normalize(result,body.order_id,B)}
     catch{fail('报价与原合单不一致，请联系本机商家核对记录。',409,'OFFER_CONFLICT')}
   }
   return result
 }
 function handle(op,b,inviteOrigin){
  valid(obj(b))
  if(op==='receipt')return getReceipt(b)
  valid(typeof b.session==='string'&&/^[a-f0-9]{48}$/.test(b.session),'无效会话。')
  const joining=['join','create','sync','branch'].includes(op)
  const player=joining?profile(b.player,PhotoInput.palettes):null
  const at=district(b.at)
  valid(op!=='create'||!at,'创建世界时请从起始街区进入。')
  let album
  if(op==='branch'){
   valid(at,'不能在起始街上导入。')
   try{album=Album.decode(B,b.album)}catch(e){fail(e.message,422,'BAD_ALBUM')}
   valid(ctx.StreetWorld.region(at.x,at.z).style===album.style,'街区风格与坐标不一致。')
  }
  const token=op==='create'?random(24):b.token
  const room=roomFor(token,at,op,album?album.lots:b.lots,album?album.story:b.story,album),saved=room.saved
  // Preserve pre-district order replay keys at home, even after a restart.
  const session=digest(token+'/'+(at?at.x+','+at.z+'/':'')+b.session),selfId=session.slice(0,20)
  const today=Fair.day()
  const fair=saved.fair?.day===today?saved.fair:Fair.round(today,at)
  if(op==='leave'){room.users.delete(session);return {left:true}}
  if(joining){
   if(!room.users.has(session)&&room.users.size>=24)fail('街区已满，最多同时在线 24 人。',409,'FULL')
   if(player.mini&&saved.lots[player.mini.key]?.revision!==player.mini.rev)delete player.mini
   room.users.set(session,{time:Date.now(),player:{id:selfId,...player},light:room.users.get(session)?.light})
   // Older clients have no indoor scene and would place guests at outdoor coordinates.
   const players=active(room).filter(p=>!p.room||Object.hasOwn(b.player,'room'))
   if(op==='sync')return {players,
     fair:b.fair!==undefined&&b.fair!==fair.day+'-'+fair.version?fair:undefined,lots:saved.lots.filter(l=>b.versions?.[l.key]!==l.version),
     interiors:obj(b.interiorVersions)?saved.interiors.filter(i=>b.interiorVersions[i.key]!==i.version):undefined}
   return {players,fair,branchName:saved.branchName,story:saved.story,lots:saved.lots,interiors:saved.interiors,selfId,token,at:at||{x:0,z:0},roomId:saved.roomId,worldId:digest('basket/'+token).slice(0,24),inviteUrl:inviteOrigin+'/street.html#street='+token}
  }
  if(!room.users.has(session))fail('会话已断开，请等待自动重连后重试。',403,'SESSION')
  const who=room.users.get(session).player
  if(op==='island')return island({b,who,room})
  if(op==='train')return train({b,who,token})
  if(op==='park')return park({b,who,room})
  if(op==='flight')return flight({b,who,token,store})
  if(op==='writer')return b.action==='ready'?{ready:writer.ready()}:writer.plan(b)
  if(op==='ride'){
   valid(['record','list'].includes(b.action),'未知邮路操作。')
   const all=saved.routes||[]
   if(b.action==='record'){
    const {code,trace}=b
    valid(typeof code==='string'&&code.length<24&&typeof trace==='string')
    let parsed
    try{
     parsed=Ride.decode(code)
     Ride.verify(parsed.plan,parsed.card,trace)
    }catch(e){fail(e.message,422,'RIDE_INVALID')}
    const id=Ride.encode(parsed.plan,parsed.card)
    const group=all.find(v=>v.code===id)
    const scores=group?.scores||[]
    if(!scores.some(v=>v.trace===trace&&v.name===who.name)){
     const round=[...scores,{name:who.name,trace}].sort((a,b)=>a.trace.length-b.trace.length).slice(0,12)
     const updated={...saved,routes:[{code:id,scores:round},...all.filter(v=>v.code!==id)].slice(0,36)}
     atomic(room.file,updated);room.saved=updated
    }
   }
   return {routes:room.saved.routes||[]}
  }
  if(op==='garden'){
   valid(typeof b.profile==='string'&&/^[a-f0-9]{48}$/.test(b.profile),'请重新载入花圃。')
   const me={id:digest('garden/'+saved.roomId+'/'+b.profile),name:who.name}
   const beds=saved.garden||Garden.state(),now=Date.now()
   let next
   try{next=Garden.action(beds,me,b,now)}
   catch(err){fail(err.message,409,'GARDEN_CHANGED')}
   if(next!==beds){
    const updated={...saved,garden:next}
    atomic(room.file,updated);room.saved=updated
   }
   return Garden.view(next,me,now)
  }
  if(op==='beacon'){
   // Opt-in waypoints live only on the connected session. No invitation,
   // profile identifier, precise player movement or room state leaves here.
   const actions=['visit','tower','expo','fair','garden','build']
   const user=room.users.get(session),now=Date.now()
   if(b.action==='light'){
    valid(actions.includes(b.activity),'未知灯塔活动。')
    user.light={activity:b.activity,until:now+15*60000}
   }else if(b.action==='off')delete user.light
   else valid(b.action==='list','未知灯塔操作。')
   const world=digest(token),lights=[]
   for(const [key,r] of store){
    if(key!==world&&!key.startsWith(world+'.'))continue
    for(const u of r.users.values()){
     if(!u.light||u.light.until<=now||now-u.time>12000)continue
     const {activity,until}=u.light,{x,z}=r.saved.at||{x:0,z:0}
     const area=ctx.StreetWorld.region(x,z)
     lights.push({x,z,street:r.saved.branchName||r.saved.story?.name||area.name,activity,
      by:u.player.name,seconds:Math.ceil((until-now)/1000),mine:u===user})
    }
   }
   return {lights:lights.sort((a,b)=>+b.mine-+a.mine||b.seconds-a.seconds).slice(0,64)}
  }
  if(op==='cobuild')return cobuild({b,who,saved,room,at,token})
  if(op==='tower')return tower({b,who,saved,room})
  if(op==='retail')return retail({b,who,saved,room})
  if(op==='relay')return relay({b,who,at,saved,token,room})
  if(op==='expo')return expo({b,who,at,saved,token,room})
  if(op==='social')return social({b,who,at,saved,token,room})
  if(op==='fair'){
   let next
   try{next=Fair.submit(fair,b.design,who.name)}
   catch(err){fail(err.message,409,'LANTERN_CHANGED')}
   if(fair!==next){
    const updated={...saved,fair:next}
    atomic(room.file,updated);room.saved=updated
   }
   return next
  }
  if(op==='market')return market({b,who,at,saved,token})
  const subject=op==='save'?b.lot:b
  valid(obj(subject)&&typeof subject.key==='string'&&/^(0|[1-9]\d*)$/.test(subject.key)&&Number.isSafeInteger(subject.version),'地块编号或版本无效。')
  const lot=saved.lots[+subject.key]
  valid(lot,'不存在的地块。')
  if(op==='furnish'){
   const {key,version,theme,layout,decor}=b
   valid(version>=0&&['day','sunset','night'].includes(theme)&&[0,1,2].includes(layout)&&[0,1,2].includes(decor),'室内布置参数无效。')
   const current=saved.interiors[+key]
   if(current.version!==version)fail('伙伴已变更室内布置，请核对最新版。',409,'CONFLICT',{interior:current})
   const next={key,version:version+1,theme,layout,decor}
   const updated={...saved,interiors:saved.interiors.map(i=>i===current?next:i)}
   atomic(room.file,updated);room.saved=updated
   return next
  }
  let replay
  if(op==='order'){
   valid(Object.keys(b).every(k=>['token','session','at','key','version','quantity','requestId','quote_id'].includes(k)),'订单只接受地块、版本、数量和请求标识。')
   valid(typeof b.requestId==='string'&&/^[A-Za-z0-9_:.~-]{1,128}$/.test(b.requestId),'请提供有效的请求标识。')
   replay=digest(session+'/'+b.requestId)
   if(index.has(replay)){
     const {pack,replay:stored,...original}=read(path.join(orders,index.get(replay)))
     if(original.key!==b.key||original.version!==b.version||original.quantity!==b.quantity)fail('该请求标识已用于另一笔申请。',409,'REUSED_REQUEST')
     return original
   }
  }
  if(lot.version!==subject.version)fail('其他玩家已更新这里。请保留本地草稿并核对最新版本。',409,'CONFLICT',{lot})
  if(op==='save'){
   const next=snapshot(subject,lot.key,lot.version+1,who)
   const updated={...saved,lots:saved.lots.map(l=>l===lot?next:l)}
   atomic(room.file,updated);room.saved=updated
   return next
  }
  valid(op==='quote'||op==='order')
  valid(Number.isInteger(b.quantity)&&b.quantity>=1&&b.quantity<=99,'每次可申请 1 至 99 套。')
  const pack=B.pack(+lot.key,0,lot.parts)
  pack.name=lot.name;pack.module_id='street_'+saved.roomId+'_'+lot.key
  const q={...price(pack,b.quantity,stock),roomId:saved.roomId,key:lot.key,version:lot.version,name:lot.name,
    review_overhang_count:pack.review_overhang_count}
  q.quote_id=digest(JSON.stringify(q))
  if(op==='quote')return q
  if(!q.ready)fail('单价或库存不足，不能提交。',409,'SHORTAGE',{quote:q})
  if((stock||b.quote_id!==undefined)&&q.quote_id!==b.quote_id)fail('请先核对本次报价，价格或库存可能已更新。',409,'REQUOTE',{quote:q})
  const created_at=now(),order_id='BS-'+created_at.slice(0,10).replaceAll('-','')+'-'+random(8).toUpperCase()
  const order={...q,order_id,receipt:random(24),buyer:who.name,status:'PENDING_REVIEW',created_at}
  const filename=orderFile(order_id)
  atomic(filename,{...order,pack,replay})
  index.set(replay,path.basename(filename))
  return order
 }
 const origins=port=>[...new Set(host==='0.0.0.0'?['127.0.0.1',...local]:[host])].map(ip=>'http://'+ip+':'+port)
 function site(req){
   const port=server.address().port
   const list=origins(port)
   if(host==='0.0.0.0'||!lanMode)list.push('http://localhost:'+port)
   const origin='http://'+req.headers.host
   if(!list.includes(origin)||(req.headers.origin&&req.headers.origin!==origin))fail('请从本机服务地址打开。',403,'ORIGIN')
   return lanMode&&/^http:\/\/(127\.0\.0\.1|localhost):/.test(origin)&&local.length?'http://'+local[0]+':'+port:origin
 }
 const server=http.createServer(async(req,res)=>{
   res.setHeader('Cache-Control','no-store')
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('Referrer-Policy','no-referrer')
   res.setHeader('X-Frame-Options','DENY')
   function send(n,x){res.writeHead(n,{'Content-Type':'application/json;charset=utf-8'});res.end(JSON.stringify(x))}
   try{
    const origin=site(req),url=req.url.split('?')[0],api=/^\/api\/street\/(create|join|branch|leave|sync|save|furnish|quote|order|receipt|social|market|fair|writer|expo|relay|retail|garden|tower|beacon|cobuild|ride|flight|park|train|island)$/.exec(url)
    if(api){
      if(req.method!=='POST'||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail('请求需要 JSON。',415)
      const cap=['create','join'].includes(api[1])?3000000:api[1]==='branch'?Album.limit+16384:['social','save','market','expo','relay','retail','cobuild'].includes(api[1])?400000:16384
      if(Number(req.headers['content-length'])>cap)fail('数据量超出上限。',413)
      const chunks=[];let count=0
      for await(const chunk of req){
       count+=chunk.length
       if(count>cap)fail('数据量超出上限。',413)
       chunks.push(chunk)
      }
      let data
      try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{fail('无效 JSON。')}
      if(api[1]==='writer'&&(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||!/^http:\/\/(localhost|127\.0\.0\.1):/.test('http://'+req.headers.host))){
       if(data?.action==='ready')return send(200,{ready:false})
       fail('语言模型仅在主机本地使用。',403,'LOCAL_ONLY')
      }
      return send(200,await handle(api[1],data,origin))
    }
    let name
    try{name=url==='/'?'street.html':decodeURIComponent(url.slice(1))}catch{fail('无效路径。')}
    if(!['GET','HEAD'].includes(req.method)||!isAsset(name))return send(404,{message:'未找到此文件。'})
    const filename=path.join(ROOT,name)
    if(!fs.existsSync(filename)||fs.realpathSync(filename)!==filename||!fs.statSync(filename).isFile())return send(404,{message:'未找到此文件。'})
    const type={'.pdf':'application/pdf','.wav':'audio/wav','.jpg':'image/jpeg','.js':'text/javascript;charset=utf-8','.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.tsv':'text/tab-separated-values;charset=utf-8','.csv':'text/csv;charset=utf-8','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}
    res.writeHead(200,{'Content-Type':type[path.extname(name)]||'application/octet-stream'})
    if(req.method==='HEAD')return res.end()
    fs.createReadStream(filename).on('error',()=>res.destroy()).pipe(res)
   }catch(e){
    if(!res.headersSent)send(e.status||500,e.status?{message:e.message,code:e.code,lot:e.lot,interior:e.interior,quote:e.quote}:{message:'街区暂时无法处理请求。请检查服务端文件权限和空间。',code:'SERVER'})
   }
 })
 server.on('connection',socket=>{
   if(!localPeer(socket.remoteAddress,socket.localAddress,interfaces))socket.destroy()
 })
 server.on('close',()=>{writer.close();clearInterval(timer)})
 return {server,host,urls:()=>origins(server.address().port)}
}
const assets=new Set([
 'street.html','实物试拼记录台.html','开始游玩.html','web/street-park-theme.wav','index.html','照片工坊.html','组合实验室.html','web/cohesion-ui.js','web/cohesion.css','vendor/three.min.js','vendor/icons.js','vendor/qrcodegen.js','vendor/qrcodegen.LICENSE.txt','vendor/jsfeat.min.js','vendor/frontalface.js',
 'web/main.css','web/studio.css','web/street.css','samples/模拟库存.csv','data/ldraw/credits.tsv','data/bricks.sqlite',
 'outputs/stud-library/标准积木尺寸.xlsx','samples/双人试玩/乘风去寄信.pdf','samples/拼砖传送门/帆影集市.pdf','docs/滑行邮局纸卡/潮汐邮局·先玩不看答案.pdf','output/pdf/松林小屋拼搭说明书.pdf','samples/街景系列01/时光照相馆说明书.pdf'
])
function isAsset(name){
 return assets.has(name)||/^web\/scenes\/[a-z0-9-]+\.jpg$/.test(name)||/^web\/street-[a-z0-9-]+\.css$/.test(name)||/^web\/(?:app|library|model|scene|print|stock|catalog|photo-input|photo-engine|studio|quote|gallery|street(?:-[a-z0-9-]+)?)\.js$/.test(name)
}
module.exports={createService,merchant,prepareStock,library,localPeer}
if(require.main===module){
 try{
  const argv=process.argv.slice(2),opts={},args=[]
  let port=8787
  while(argv.length){
    const arg=argv.shift()
    if(arg==='--lan')opts.lan=true
    else if(arg==='--host')opts.host=argv.shift()
    else if(arg==='--data')opts.data=path.resolve(argv.shift())
    else if(arg==='--stock')opts.stockFile=path.resolve(argv.shift())
    else if(arg==='--port')port=Number(argv.shift())
    else if(/^--(list|show|pack|review|pick)$/.test(arg))args.push(arg.slice(2))
    else if(arg.startsWith('-'))throw Error('未知参数 '+arg)
    else args.push(arg)
  }
  if(args.length){
   valid(['list','show','pack','review','pick'].includes(args[0]),'未知命令。')
   const result=merchant(opts.data||DEFAULT,...args)
   if(args[0]==='pick')process.stdout.write(result)
   else console.log(JSON.stringify(result,null,2))
  }else{
   valid(Number.isInteger(port)&&port>=0&&port<=65535,'端口号无效。')
   const service=createService(opts)
   service.server.on('error',err=>{console.error(err.message);process.exitCode=1})
   service.server.listen(port,service.host,()=>{
     console.log('积木街区 · '+(opts.stockFile?'读取库存快照':'演示估价')+' · 仅待核价，不会收款或预留库存')
     for(const url of service.urls())console.log(url+'/street.html')
     if(service.host!=='127.0.0.1')console.log('仅供可信局域网使用。请勿转发到公网。')
     else if(opts.lan)console.log('没有可用的局域网地址，当前仅本机可访问。')
     console.log('本机资料目录 '+(opts.data||DEFAULT))
   })
  }
 }catch(e){console.error(e.message);process.exitCode=1}
}
