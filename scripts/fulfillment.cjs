#!/usr/bin/env node
'use strict'
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {createDesk,secret}=require('./fulfillment-core.cjs')
const root=path.join(__dirname,'..','web','fulfillment')
const assets=new Map([
 ['/', ['index.html','text/html']],
 ['/style.css',['style.css','text/css']],
 ['/quote.css',['quote.css','text/css']],
 ['/audit.js',['audit.js','text/javascript']],
 ['/supply.js',['../street-market-supply.js','text/javascript']],
 ['/quote.js',['quote.js','text/javascript']],
 ['/motion.js',['motion.js','text/javascript']],
 ['/simulation.css',['simulation.css','text/css']],
 ['/simulation.js',['simulation.js','text/javascript']],
 ['/three.min.js',['../../vendor/three.min.js','text/javascript']],
 ['/app.js',['app.js','text/javascript']]
])
function createFulfillment(options={}){
 if(options.paired&&options.data===undefined)throw Error('双端沙盘需要同一临时资料目录。')
 const desk=createDesk(options),nonce=secret(),host='127.0.0.1'
 const paired=options.paired===true
 const origin=()=> 'http://'+host+':'+server.address().port
 const server=http.createServer(async(req,res)=>{
   res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
   res.setHeader('Cache-Control','no-store')
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('Referrer-Policy','no-referrer')
   res.setHeader('X-Frame-Options','DENY')
   const send=(n,v)=>{res.writeHead(n,{'Content-Type':'application/json;charset=utf-8'});res.end(JSON.stringify(v))}
   try{
     const h=req.headers
     // Allow a link to open the empty shell. The page itself never embeds
     // orders, capabilities or data. Its own requests still require same origin.
     const landing=req.method==='GET'&&req.url.split('?')[0]==='/'&&h['sec-fetch-mode']==='navigate'&&h['sec-fetch-dest']==='document'
     if(req.socket.remoteAddress!==host||'http://'+h.host!==origin()||(!landing&&((h.origin&&h.origin!==origin())||
       (h['sec-fetch-site']&&!['same-origin','none'].includes(h['sec-fetch-site'])))))return send(403,{message:'仅限本机同源访问。'})
     if(req.method==='GET'){
       if(req.url==='/api/queue')return send(200,{nonce,sandbox:desk.sandbox,...(paired?{paired:true}:{}),rows:desk.queue()})
       const asset=assets.get(landing||req.url==='/?latest=1'?'/':req.url)
       if(!asset)return send(404,{message:'找不到该资源。'})
       const file=path.join(root,asset[0])
       if(!fs.lstatSync(file).isFile())return send(404,{message:'找不到该资源。'})
       const bytes=fs.readFileSync(file)
       res.writeHead(200,{'Content-Type':asset[1]+';charset=utf-8'});return res.end(bytes)
     }
     if(req.method!=='POST'||req.url!=='/api/work')return send(404,{message:'找不到该资源。'})
     if(h.origin!==origin()||h['x-desk-token']!==nonce)return send(403,{message:'请刷新当前本机配货台。'})
     if(!/^application\/json(?:;|$)/i.test(h['content-type']||''))return send(415,{message:'请使用 JSON。'})
     const chunks=[];let n=0
     for await(const c of req){
       n+=c.length
       if(n>65536)return send(413,{message:'请求超出长度限制。'})
       chunks.push(c)
     }
     let body
     try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return send(400,{message:'请求格式无效。'})}
     if(n>8192&&!['quotePreview','quotePublish'].includes(body?.op))return send(413,{message:'请求超出长度限制。'})
     send(200,desk.act(body))
   }catch(e){
     if(!res.headersSent)send(e.status||500,{message:e.status?e.message:'无法读取或核对数据。请检查文件和目录权限后刷新。'})
   }
 })
 server.on('connection',s=>{if(s.remoteAddress!==host||s.localAddress!==host)s.destroy()})
 server.on('close',()=>desk.dispose())
 return {server,host,origin,sandbox:desk.sandbox,...(paired?{pairedQueue:desk.queue}:{})}
}
module.exports={createFulfillment}
if(require.main===module){
 try{
   const args=process.argv.slice(2),options={}
   let port=8790
   while(args.length){
     const arg=args.shift()
     if(arg==='--port'&&/^\d+$/.test(args[0]))port=Number(args.shift())
     else if(arg==='--data'&&args[0]&&!args[0].startsWith('-'))options.data=args.shift()
     else throw Error('用法  node scripts/fulfillment.cjs [--port 8790] [--data 专用资料目录]')
   }
   if(!Number.isInteger(port)||port<0||port>65535)throw Error('端口需为 0 至 65535 的整数。')
   const {server,host,sandbox,origin}=createFulfillment(options)
   server.on('error',e=>{console.error('配货台未启动。'+e.message);server.close();process.exitCode=1})
   server.listen(port,host,()=>{
     console.log('本机配货台　'+origin()+'/')
     console.log(sandbox?'沙箱演示 · 仅临时样单，退出清空':'独立资料目录 · 进度单独保存，二次确认核价会更新所选订单状态')
     console.log('仅本机模拟，不会收款、扣库存、发货或驱动硬件。')
   })
   for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>{server.close();server.closeAllConnections?.()})
 }catch(e){console.error(e.message);process.exitCode=1}
}
