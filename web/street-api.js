// Shared integer-cent estimate. A server uses its own packed parts and optional stock map.
;(function () {
 'use strict'
 function price(pack,quantity=1,stock=null){
   if(!Number.isInteger(quantity)||quantity<1||quantity>99)throw new Error('每次可申请 1 至 99 套')
   const demand=new Map(),missing=[]
   let material=0
   const items=pack.bom.map(p=>{
     const id=String(p.element_id),unit=stock?(stock.get(id)?.cents??null):50
     const total_qty=quantity*p.qty
     demand.set(id,(demand.get(id)||0)+total_qty)
     if(unit===null)material=null
     else if(material!==null)material+=p.qty*unit
     return {...p,total_qty,unit_cents:unit,subtotal_cents:unit===null?null:unit*total_qty}
   })
   if(stock)for(const [element_id,n] of demand){
     const row=stock.get(element_id),short=Math.max(0,n-(row?.available??0))
     if(short)missing.push({element_id,qty:short,unpriced:!row})
   }
   const bags=pack.steps.length*20,print=300,wrap=200,delivery=800,platform=500
   const base=material===null?null:material+bags+print+wrap+delivery+platform
   const sale=base===null?null:Math.round(base*10/9)
   if(sale!==null&&!Number.isSafeInteger(sale*quantity))throw Error('试算金额超限')
   return {currency:'CNY',inventory:stock?'csv':'demo',ready:missing.length===0,missing,
     revision:pack.revision,quantity,part_count:pack.parts.length,step_count:pack.steps.length,
     unit_parts_cents:material,unit_bag_cents:bags,unit_print_cents:print,unit_pack_cents:wrap,
     unit_shipping_cents:delivery,unit_platform_cents:platform,unit_creator_cents:sale===null?null:sale-base,
     unit_cents:sale,total_cents:sale===null?null:sale*quantity,items}
 }
 if(typeof module==='object'&&module.exports){module.exports={price};return}
 const available=/^https?:$/.test(location.protocol)
 let active=null,attempt=0
 function fail(message,code='OFFLINE',extra={}){
   return Object.assign(new Error(message),{code},extra)
 }
 function emit(ev){if(api.onchange)api.onchange(ev)}
 function status(s,state,message=''){
   if(active!==s||s.status===state)return
   s.status=state
   emit({type:'status',status:state,message})
 }
 function secret(){
   return Array.from(crypto.getRandomValues(new Uint8Array(24)),v=>v.toString(16).padStart(2,'0')).join('')
 }
 // No source images or browser profile fields are serialized.
 function profile(p){
   const {name,x,z,y,yaw,walking}=p||{}
   const {hair,face,shirt,pants,style,detail,glasses}=p?.avatar||{}
   return {name,x,z,y,yaw,walking,...(p?.mini?{mini:p.mini}:{}),...(p?.buddy?{buddy:BuddyCore.shape(p.buddy)}:{}),room:p?.room??'',carry:p?.carry||0,avatar:{hair,face,shirt,pants,style,detail,glasses}}
 }
 function strip({key,version,name,parts}){return {key:String(key),version,name,parts}}
 function initialLots(lots){
   if(lots&&!Array.isArray(lots))lots=Object.entries(lots).map(([key,p])=>({...p,key}))
   return lots?.map((l,i)=>l&&strip({key:i,...l}))
 }
 async function request(path,data,keepalive=false){
   if(!available)throw fail('请从街区服务打开页面。离线时只能保存草稿。')
   const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),path==='sync'?3800:path==='writer'?100000:12000)
   try{
     const r=await fetch('/api/street/'+path,{method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify(data),cache:'no-store',credentials:'omit',redirect:'error',keepalive,signal:abort.signal})
     if(!r.headers.get('content-type')?.includes('application/json'))throw fail('此网站没有运行街区服务。')
     const body=await r.json()
     if(!r.ok)throw fail(body.message||'街区服务未响应',body.code||'SERVER',{lot:body.lot,interior:body.interior,quote:body.quote})
     return body
   }catch(e){
     if(typeof e.code==='string')throw e
     throw fail('连接中断。提交结果尚未确认，请重连后用同一请求重试。')
   }finally{clearTimeout(timeout)}
 }
 function auth(s){return {token:s.token,session:s.session,at:s.at}}
 // Ignore stale responses (including conflict data) when moving between
 // streets with identical lot numbers and versions.
 async function inRoom(s,op,data){
   try{
     const result=await request(op,{...auth(s),...data})
     if(active===s)return result
   }catch(e){if(active===s)throw e}
   throw fail('已切换街区，请回原街区检查操作结果。','CANCELLED')
 }
 function requireRoom(){
   if(!active)throw fail('请先创建或加入街区。','NO_ROOM')
   return active
 }
 function accept(s,lot,notify){
   if(active!==s||s.versions[lot.key]>=lot.version)return
   s.versions[lot.key]=lot.version
   if(notify)emit({type:'lot',lot})
 }
 function acceptInterior(s,interior,notify){
   if(active!==s||s.interiorVersions[interior.key]>=interior.version)return
   s.interiorVersions[interior.key]=interior.version
   if(notify)emit({type:'interior',interior})
 }
 function acceptFair(s,update){
   if(active!==s||!update||s.fair&&(update.day<s.fair.day||update.day===s.fair.day&&update.version<=s.fair.version))return
   s.fair=update;emit({type:'fair',fair:update})
 }
 async function tick(s){
   if(active!==s)return
   let delay=130
   try{
     s.poll=request('sync',{...auth(s),player:s.player,fair:s.fair?s.fair.day+'-'+s.fair.version:'',versions:s.versions,interiorVersions:s.interiorVersions})
     const data=await s.poll
     if(active!==s)return
     s.failures=0
     status(s,'online')
     acceptFair(s,data.fair)
     for(const lot of data.lots)accept(s,lot,true)
     for(const interior of data.interiors||[])acceptInterior(s,interior,true)
     const seen=JSON.stringify(data.players)
     if(seen!==s.seen){
       s.seen=seen
       emit({type:'players',players:data.players})
     }
   }catch(e){
     delay=Math.min(4500,500*2**Math.min(s.failures++,4))
     status(s,'reconnecting',e.message)
   }finally{
     s.poll=null
     if(active===s)s.timer=setTimeout(()=>tick(s),delay)
   }
 }
 async function stop(s){
   clearTimeout(s.timer)
   // A late sync can restore a session after leave. Let the last poll finish first.
   if(s.poll)await s.poll.catch(()=>{})
   return request('leave',auth(s),true).catch(()=>{})
 }
 async function enter(op,token,player,lots,destination){
   let at
   if(destination!==undefined){
     const {x,z}=destination||{}
     if(![x,z].every(n=>Number.isInteger(n)&&Math.abs(n)<=1e9))throw fail('街区坐标必须是正负十亿以内的整数。','INVALID')
     if(x||z)at={x,z}
   }
   const id=++attempt,session=secret(),p=profile(player)
   const init=await request(op,{token,session,player:p,at,story:destination?.story,album:destination?.album,lots:op==='create'||at?initialLots(lots):undefined})
   if(at&&(init.at?.x!==at.x||init.at?.z!==at.z)){
     stop({session,token:init.token,at:init.at})
     throw fail('服务尚未支持这个街区，请更新并重新启动共建服务。','UNSUPPORTED')
   }
   init.at??={x:0,z:0}
   init.interiors??=init.lots.map(({key})=>({key,version:0,theme:'day',layout:0,decor:0}))
   const s={session,at,fair:init.fair,token:init.token,selfId:init.selfId,roomId:init.roomId,worldId:init.worldId,inviteUrl:init.inviteUrl,
     interiorVersions:Object.fromEntries(init.interiors.map(i=>[i.key,i.version])),
     player:p,versions:Object.fromEntries(init.lots.map(l=>[l.key,l.version])),seen:'',failures:0,quotes:new Map()}
   if(id!==attempt){stop(s);throw fail('已切换到其他街区。','CANCELLED')}
   if(active)stop(active)
   active=s
   s.timer=setTimeout(()=>{status(s,'online');tick(s)},0)
   return init
 }
 const api=window.StreetAPI={
   available,onchange:null,
   get selfId(){return active?.selfId||null},
   get roomId(){return active?.roomId||null},
   get worldId(){return active?.worldId||null},
   get at(){return active?{x:active.at?.x??0,z:active.at?.z??0}:null},
   get inviteUrl(){return active?.inviteUrl||null},
   invite(){return new URLSearchParams(location.hash.slice(1)).get('street')||''},
   create(player,lots){return enter('create',undefined,player,lots)},
   join(token,player,destination){
     const t=String(token||'').trim(),i=t.indexOf('#')
     return enter('join',i<0?t:new URLSearchParams(t.slice(i+1)).get('street'),player,destination?.lots,destination)
   },
   branch(x,z,album,player){
     const s=requireRoom()
     return enter('branch',s.token,player||s.player,undefined,{x,z,album})
   },
   async travel(x,z,lots,player,story){
     const s=requireRoom()
     return enter('join',s.token,player??s.player,lots,{x,z,story})
   },
   move(player){
     if(active)active.player=profile({...active.player,...player,avatar:{...active.player.avatar,...player.avatar}})
   },
   async leave(){
     attempt++
     if(!active)return
     const s=active
     active=null
     emit({type:'status',status:'offline'})
     await stop(s)
   },
   async save(lot){
     const s=requireRoom(),data=await inRoom(s,'save',{lot:strip(lot)})
     if(s.versions[data.key]>data.version)throw fail('保存后已有更新。请检查最新版本。','SUPERSEDED')
     accept(s,data,false)
     return data
   },
   async furnish(key,version,{theme,layout,decor}={}){
     const s=requireRoom(),data=await inRoom(s,'furnish',{key:String(key),version,theme,layout,decor})
     if(s.interiorVersions[data.key]>data.version)throw fail('室内布置已有更新，请核对最新版。','SUPERSEDED')
     acceptInterior(s,data,false)
     return data
   },
   async hang(design){
     const s=requireRoom(),data=await inRoom(s,'fair',{design})
     acceptFair(s,data)
     return s.fair
   },
   async buddy(wish,previous){return inRoom(requireRoom(),'writer',{action:'buddy',wish,previous})},
   async reviewKit(wish,candidates){return inRoom(requireRoom(),'writer',{action:'reviewKit',wish,candidates})},
   async writer(wish,previous){return inRoom(requireRoom(),'writer',wish?{action:'plan',wish,previous}:{action:'ready'})},
   async city(wish,previous,locks){return inRoom(requireRoom(),'writer',{action:'city',wish,previous,locks})},
   async parkPlan(wish,previous,locks){return inRoom(requireRoom(),'writer',{action:'park',wish,previous,locks})},
   async island(action,payload={}){return inRoom(requireRoom(),'island',{action,payload})},
   async train(action,payload={}){return inRoom(requireRoom(),'train',{action,payload})},
   async park(action,payload={}){return inRoom(requireRoom(),'park',{action,payload})},
   async flight(action,payload={}){return inRoom(requireRoom(),'flight',{action,payload})},
   async beacon(action='list',activity='visit'){return inRoom(requireRoom(),'beacon',{action,activity})},
   async cobuild(action,payload={}){return inRoom(requireRoom(),'cobuild',{action,payload})},
   async tower(action,payload={}){return inRoom(requireRoom(),'tower',{action,payload})},
   async ride(action,code,trace){return inRoom(requireRoom(),'ride',{action,code,trace})},
   async garden(act,payload){return inRoom(requireRoom(),'garden',{act,...payload})},
   async outing(wish,host,memory){return inRoom(requireRoom(),'writer',{action:'outing',wish,host,memory})},
   async wish(wish,previous,locks=[]){return inRoom(requireRoom(),'writer',{action:'wish',wish,previous,locks})},
   async facade(wish,previous){return inRoom(requireRoom(),'writer',{action:'facade',wish,previous})},
   async home(wish,previous){return inRoom(requireRoom(),'writer',{action:'home',wish,previous})},
   async curator(wish,previous){return inRoom(requireRoom(),'writer',{action:'curator',wish,previous})},
   async seed(wish,previous){return inRoom(requireRoom(),'writer',{action:'seed',wish,previous})},
   async retail(action,payload={}){return inRoom(requireRoom(),'retail',{action,payload:StreetRetailCore.pack(payload)})},
   async relay(action,payload={}){return inRoom(requireRoom(),'relay',{action,payload})},
   async expo(action,payload={}){return inRoom(requireRoom(),'expo',{action,payload})},
   async social(action,payload={}){return inRoom(requireRoom(),'social',{action,payload})},
   async market(action,payload={}){return inRoom(requireRoom(),'market',{action,payload})},
   estimate(parts,quantity=1){return price(window.B.pack(0,0,parts),quantity)},
   async quote(key,version,quantity=1){
     const s=requireRoom(),q=await inRoom(s,'quote',{key:String(key),version,quantity})
     s.quotes.set([key,version,quantity].join('/'),q.quote_id)
     return q
   },
   async order(key,version,quantity=1,requestId){
     const s=requireRoom(),idx=[key,version,quantity].join('/')
     return inRoom(s,'order',{key:String(key),version,quantity,
       requestId:requestId||('same-'+[key,version,quantity].join('-')),quote_id:s.quotes.get(idx)})
   },
   receipt(order_id,receipt){return request('receipt',{order_id,receipt})}
 }
 if(typeof addEventListener==='function')addEventListener('pagehide',e=>{if(!e.persisted)api.leave()})
})()
