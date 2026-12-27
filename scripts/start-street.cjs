// Keep the terminal open for the lifetime of this service. No shell expansion or remote browser calls.
'use strict'
const {createService}=require('./street-server.cjs')
const {execFile}=require('node:child_process')
const local='http://127.0.0.1:8787/street.html'
function openPage(){
 console.log('浏览器入口  '+local)
 if(process.platform==='darwin')execFile('/usr/bin/open',[local],err=>{if(err)console.log('请在浏览器中打开上面的链接。')})
}
const room=createService({lan:true})
room.server.on('error',async err=>{
 if(err.code==='EADDRINUSE'){
  try{
   const r=await fetch('http://127.0.0.1:8787/web/street-api.js',{redirect:'error',signal:AbortSignal.timeout(2000)})
   if(r.ok&&(await r.text()).includes('window.StreetAPI')){
    console.log('已检测到另一扇窗口运行着街区服务。')
    openPage();return
   }
  }catch{}
  console.error('8787 端口被占用，请在项目目录运行 node scripts/street-server.cjs --lan --port 8788')
 }else console.error(err.message)
 process.exitCode=1
})
room.server.listen(8787,room.host,()=>{
 console.log('我的第一条街 · '+(room.host==='127.0.0.1'?'仅本机可用，未检测到可用私网地址':'局域网已开启，仅在可信网络分享邀请链接'))
 console.log('浏览器里点击「邀请好友」复制链接。保留当前窗口，结束时按 Control + C。')
 console.log('当前为演示估价，申请进入主机待核价队列。没有收款、锁库存或发货。')
 openPage()
})
