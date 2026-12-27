#!/usr/bin/env node
'use strict'
// One fresh, private two-sided rehearsal. No option can select a real data
// directory, attach to a running service, listen on LAN or place an order.
const http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {once}=require('node:events'),{randomBytes}=require('node:crypto')
const {execFile}=require('node:child_process')
const {createService,library}=require('./street-server.cjs')
const {createFulfillment}=require('./fulfillment.cjs')
const M=require('../web/street-market-core.js')
const host='127.0.0.1'
const secret=()=>randomBytes(24).toString('hex')
function samples(){
 const {B,Shops,LIB}=library()
 const block=(id,color,x,z,y,r=0)=>({id:String(id),color,x,y,z,r})
 const lots=Array.from({length:8},(_,i)=>({key:String(i),name:'空地 '+(i+1),parts:Shops.blank()}))
 lots[0]={key:'0',name:'星灯路牌',parts:[...Shops.blank(),block(3003,1,7,7,1),block(3003,1,7,7,4),block(3003,14,7,7,7),block(3020,4,6,7,10)]}
 lots[1]={key:'1',name:'晴空长椅',parts:[...Shops.blank(),block(3003,70,5,7,1),block(3003,70,9,7,1),block(3010,14,5,7,4),block(3004,14,9,7,4),block(3004,14,5,8,4),block(3010,14,7,8,4),block(3010,1,6,7,7)]}
 const ids=new Set()
 for(const id of Object.keys(LIB.cross))for(const color of B.swatches){
   const list=B.ids(id,color)
   if(list.length)ids.add(list[0])
 }
 const stock=['bin,element_id,unit_price,available',...[...ids].sort().map((id,i)=>'SB-'+String(i+1).padStart(4,'0')+','+id+',0.50,1000')].join('\r\n')+'\r\n'
 const plan=M.plan([M.packLine(B,{...lots[0],at:{x:0,z:0}})])
 return {lots,stock,kit:{name:lots[0].name,parts:plan.part_count,bags:plan.fees.bags,original:plan.total_cents}}
}
async function listen(server){
 server.listen(0,host)
 await once(server,'listening')
 const a=server.address()
 if(a.address!==host||[8787,8790].includes(a.port))throw Error('沙盘需要独立的本机临时端口。')
 return 'http://'+host+':'+a.port
}
async function prepare(origin,lots){
 const session=secret()
 const send=async(op,fields)=>{
   const response=await fetch(origin+'/api/street/'+op,{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
     headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify({session,...fields})})
   if(!response.ok)throw Error('临时街区初始化失败。')
   return response.json()
 }
 const {token}=await send('create',{player:{name:'沙盘管理员'},lots})
 if(!/^[a-f0-9]{48}$/.test(token))throw Error('未收到临时街区入口。')
 await send('leave',{token})
 return token
}
function latest(rows){
 const valid=rows.filter(r=>r.basket&&!r.error)
 const x=valid[0]
 if(!x)return {stage:rows.some(r=>r.error)?'BAD':rows.length?'SINGLE':'EMPTY',count:0}
 return {stage:x.stage,count:valid.length,last:x.id.slice(-4),supply:x.supply,picked:x.picked,bags:x.bag_count,closed:x.closed,
   issue:x.issue,round:x.round,short:x.offer_short,original:x.original_cents,quote:x.offer_total}
}
function guideServer(links,state){
 const base=path.join(__dirname,'..','web')
 const assets=new Map([['/',['sandbox-guide.html','text/html']],['/page.js',['sandbox-guide.js','text/javascript']],['/page.css',['sandbox-guide.css','text/css']]])
 const server=http.createServer((req,res)=>{
   const headers=req.headers,origin='http://'+host+':'+server.address().port
   res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
   res.setHeader('Cache-Control','no-store')
   res.setHeader('Referrer-Policy','no-referrer')
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('X-Frame-Options','DENY')
   res.setHeader('Cross-Origin-Opener-Policy','same-origin')
   const send=(n,v)=>{res.writeHead(n,{'Content-Type':'application/json;charset=utf-8'});res.end(JSON.stringify(v))}
   try{
     if(req.socket.remoteAddress!==host||'http://'+headers.host!==origin||
       (headers.origin&&headers.origin!==origin))return send(403,{error:'仅限本机页面。'})
     if(req.method!=='GET')return send(405,{error:'仅支持查看。'})
     const landing=req.url==='/'&&headers['sec-fetch-mode']==='navigate'&&headers['sec-fetch-dest']==='document'
     if(!landing&&headers['sec-fetch-site']&&!['same-origin','none'].includes(headers['sec-fetch-site']))return send(403,{error:'请从本机引导页进入。'})
     if(assets.has(req.url)){
       const [file,type]=assets.get(req.url)
       const bytes=fs.readFileSync(path.join(base,file))
       res.writeHead(200,{'Content-Type':type+';charset=utf-8'});res.end(bytes);return
     }
     if(!['/api/doors','/api/stage'].includes(req.url))return send(404,{error:'找不到该资源。'})
     if(headers['x-sandbox-read']!=='guide')return send(403,{error:'请使用沙盘引导页。'})
     return send(200,req.url==='/api/doors'?links:state())
   }catch{return send(500,{error:'读取临时沙盘失败。'})}
 })
 return server
}
async function start(){
 const prefix=path.join(fs.realpathSync(os.tmpdir()),'brick-pair-')
 const data=fs.mkdtempSync(prefix),identity=fs.lstatSync(data)
 const servers=[]
 let done
 const close=()=>done??=(async()=>{
   await Promise.all(servers.map(s=>new Promise(resolve=>{
     s.close(()=>resolve())
     s.closeAllConnections?.()
   })))
   // Never remove a replacement directory, moved path or symbolic link.
   if(!fs.existsSync(data))return
   const current=fs.lstatSync(data)
   if(!current.isDirectory()||current.ino!==identity.ino||current.dev!==identity.dev||fs.realpathSync(data)!==data)throw Error('临时目录已变动，跳过清理。')
   fs.rmSync(data,{recursive:true,force:true})
 })()
 try{
   const {lots,stock,kit}=samples()
   const stockFile=path.join(data,'sandbox-items.csv')
   fs.writeFileSync(stockFile,stock,{flag:'wx',mode:0o600})
   const street=createService({data,stockFile,host,lan:false})
   servers.push(street.server)
   const buyer=await listen(street.server)
   const token=await prepare(buyer,lots)
   const desk=createFulfillment({data,paired:true})
   servers.push(desk.server)
   const merchant=await listen(desk.server)
   const links={buyer:buyer+'/street.html?play=market#street='+token,
     receipts:buyer+'/street.html?play=receipts#street='+token,merchant:merchant+'/?latest=1',kit}
   const guide=guideServer(links,()=>latest(desk.pairedQueue()))
   servers.push(guide)
   const url=(await listen(guide))+'/'
   return {url,close,data,links}
 }catch(error){await close();throw error}
}
function open(url){
 const fallback=()=>console.log('请用本机浏览器打开上面的沙盘入口。')
 const command={darwin:['/usr/bin/open',[url]],linux:['xdg-open',[url]],win32:['rundll32',['url.dll,FileProtocolHandler',url]]}[process.platform]
 if(!command)return fallback()
 execFile(command[0],command[1],{windowsHide:true,timeout:10000},e=>{if(e)fallback()})
}
module.exports={start}
if(require.main===module){
 const args=process.argv.slice(2)
 if(args.length>1||(args.length===1&&args[0]!=='--no-open')){
   console.log('用法  node scripts/sandbox.cjs [--no-open]')
   if(args[0]!=='--help')process.exitCode=1
 }else{
   let running,stopping=false
   const shutdown=async()=>{
     if(stopping)return
     stopping=true
     try{
       const app=await running
       await app.close()
       console.log('双端沙盘已关闭，临时服务资料已清理。')
     }catch{console.error('无法完成清理，请检查临时目录权限。');process.exitCode=1}
   }
   for(const signal of ['SIGINT','SIGTERM','SIGHUP'])process.on(signal,shutdown)
   running=start()
   running.then(({url})=>{
     if(stopping)return
     console.log('积木工厂 · 双端沙盘')
     console.log('本机引导页  '+url)
     console.log('两个入口共用新建的临时资料夹，不读取个人存档。')
     console.log('本次全部为模拟库存和模拟单。不会收款、发货或控制硬件。')
     console.log('保留此窗口，按 Control + C 退出并清理临时服务资料。')
     if(!args.includes('--no-open'))open(url)
   }).catch(e=>{console.error('沙盘启动失败。'+e.message);process.exitCode=1})
 }
}
