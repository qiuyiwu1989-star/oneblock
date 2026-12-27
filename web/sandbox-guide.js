'use strict'
;(()=>{
 const $=s=>document.querySelector(s)
 const cash=n=>'¥'+(n/100).toFixed(2)
 // Original isometric drawing of the exact practice kit. No external assets.
 function draw(){
   const point=(x,y,z)=>[205+(x-y)*10.8,129+(x+y)*4.5-z*12]
   const poly=(v,fill)=>'<polygon points="'+v.map(p=>point(...p).join(',')).join(' ')+'" fill="'+fill+'"/>'
   let art='<ellipse cx="206" cy="137" rx="165" ry="51" fill="#113231" opacity=".4"/>'
   for(let i=0;i<10;i++){
     const a=i<5?15:297
     const x=a+(i*29)%92,y=16+(i*43)%60
     art+='<circle cx="'+x+'" cy="'+y+'" r="'+(i%2+1)+'" fill="#bdd9cc" opacity=".75"/>'
   }
   for(const [x,y,k] of [[127,41,7],[302,67,5],[276,21,9]])art+='<path d="M'+x+' '+(y-k)+'l'+k*.22+' '+k*.78+' '+k*.78+' '+k*.22+'-'+k*.78+' '+k*.22+'-'+k*.22+' '+k*.78+'-'+k*.22+'-'+k*.78+'-'+k*.78+'-'+k*.22+' '+k*.78+'-'+k*.22+'Z" fill="#ffe296"/>'
   function slab(w,l,z,h,palette){
     const [top,a,b,stud]=palette
     const x=-w/2,y=-l/2,r=w/2,t=l/2,e=z+h
     art+=poly([[x,t,z],[r,t,z],[r,t,e],[x,t,e]],a)+poly([[r,y,z],[r,t,z],[r,t,e],[r,y,e]],b)+poly([[x,y,e],[r,y,e],[r,t,e],[x,t,e]],top)
     for(let i=x+.5;i<r;i++)for(let j=y+.5;j<t;j++){
       const [u,v]=point(i,j,e)
       art+='<ellipse cx="'+u+'" cy="'+v+'" rx="4.25" ry="2.15" fill="'+a+'"/><ellipse cx="'+u+'" cy="'+(v-1.7)+'" rx="4.25" ry="2" fill="'+stud+'"/>'
     }
   }
   const blue=['#3278c7','#155098','#083970','#78acda']
   slab(16,16,0,.42,['#8db6a9','#568e87','#396c67','#bad7c6'])
   slab(2,2,.42,1.24,blue)
   slab(2,2,1.72,1.24,blue)
   slab(2,2,3.03,1.24,['#ffe485','#ffbd48','#dd8836','#fff1aa'])
   slab(4,2,4.34,.42,['#fb715a','#d34a39','#a72825','#ff9984'])
   $('#lamp').innerHTML=art
 }
 draw()
 let busy=false,linked=false,updated='',timer=null
 const read=async path=>{
   const response=await fetch(path,{headers:{'X-Sandbox-Read':'guide'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)})
   if(!response.ok)throw Error('未能连接沙盘。')
   return response.json()
 }
 function stage(v){
   const id=v.last?'尾号 '+v.last+' · ':''
   const round='第 '+v.round+' 版报价'
   const quote=v.quote==null?'':cash(v.quote)
   if(v.stage==='EMPTY')return [0,'buyer','从买家端开始','打开材料篮，选 5 件的「星灯路牌」。还没有提交合单。']
   if(v.stage==='AWAITING_PRICE')return [1,'seller',id+'等待商家核价','现在打开最新一单。试把第一行的单价从 0.50 元改成 0.60 元，再写一句变动说明。']
   if(v.stage==='QUOTED')return [2,'buyer',id+round+' '+quote,v.short?'还缺 '+v.short+' 件。请在买家页刷新回执，核对后退回修改。':'与原价 '+cash(v.original)+' 对照。回到买家页刷新回执，核对后同意或退回。']
   if(v.stage==='QUOTE_RETURNED')return [1,'seller',id+'买家已退回','商家点「最新一单」→「重新核价」。看退回原因，再出一版。']
   if(v.stage==='QUOTE_EXPIRED')return [1,'seller',id+'报价已到期','请商家刷新最新合单，重新核对价格和模拟数量后出具新版。']
   if(v.stage==='QUOTE_ACCEPTED'){
     if(v.closed===v.bags)return [4,'seller',id+'全部 '+v.bags+' 袋已核对','点「整单已核对」，检查末四位和清单，再确认。']
     return [3,'seller',id+'已拣 '+v.picked+' / '+v.supply+' 件 · 已核 '+v.closed+' / '+v.bags+' 袋',
       v.issue?'商家页有待排查的差异。先处理错误元素号，再继续。':'商家点「最新一单」，逐袋点击 + 1 并封袋。机器人预演仅供观看，不计拣件进度。']
   }
   if(v.stage==='REVIEWED')return [5,'',id+'整单复核完成','共 '+v.supply+' 件、'+v.bags+' 袋。买家仍可刷新回执查看结果，没有触发收款或发货。']
   if(v.stage==='DECLINED')return [4,'buyer',id+'商家未受理','该笔模拟单已结束。可在回执页点「再来一篮」开新申请。']
   if(v.stage==='SINGLE')return [0,'buyer','请从材料篮提交合单','单品入口走原单复核。双端核价练习需从材料篮提交。']
   return [0,'','未能核对订单','请打开配货台查看记录。不要手动修改沙盘文件。']
 }
 function render(v){
   const [pos,role,title,detail]=stage(v)
   $('#headline').textContent=title;$('#hint').textContent=detail
   $('#buyerCard').classList.toggle('active',role==='buyer')
   $('#sellerCard').classList.toggle('active',role==='seller')
   document.querySelectorAll('#path li').forEach((el,i)=>{
     el.className=i<pos?'done':i===pos?'on':''
     if(i===pos)el.setAttribute('aria-current','step')
     else el.removeAttribute('aria-current')
   })
 }
 async function refresh(){
   if(busy)return
   clearTimeout(timer);busy=true
   const button=$('#refresh')
   button.disabled=true
   try{
     if(!linked){
       const endpoints=await read('/api/doors')
       for(const [key,url] of [['buy',endpoints.buyer],['receipts',endpoints.receipts],['sell',endpoints.merchant]]){
         const u=new URL(url)
         if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||u.username||u.password||!u.port)throw Error('入口地址无效。')
         $('#'+key).href=url
       }
       $('#price').textContent='模拟估价 '+cash(endpoints.kit.original)
       linked=true
     }
     const status=await read('/api/stage'),text=JSON.stringify(status)
     if(text!==updated){render(status);updated=text}
     $('#local').classList.remove('down');$('#local span').textContent='本机已连接'
   }catch{
     linked=false;updated=''
     for(const id of ['buy','sell','receipts'])$('#'+id).removeAttribute('href')
     $('#local').classList.add('down');$('#local span').textContent='连接中断'
     $('#headline').textContent='未连接到沙盘'
     $('#hint').textContent='请确认原终端仍在运行。若已关闭，请重新启动并进入新地址。'
   }finally{
     busy=false;button.disabled=false
     if(!document.hidden)timer=setTimeout(refresh,2600)
   }
 }
 $('#refresh').onclick=refresh
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else refresh()})
 refresh()
})()
