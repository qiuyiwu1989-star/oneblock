// Cooperative assembly. This controller never writes a street lot.
;(function(){
'use strict'
const P=window.StreetPost,R=window.StreetRelayRules,A=window.StreetAPI
const nonce=(n=12)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('')
const $=s=>document.querySelector(s)
const scope=()=>[A.selfId,A.roomId,window.location.origin].join('|')
const modal=()=>!!$('#pop')?.open
const cell=p=>String.fromCharCode(p.x+65)+(p.z+1)
const title=(t,c)=>B.colors[c]+' · '+t.w+'×'+t.l+' '+B.names[t.family]
const colors=['#116ad4','#d85639','#078966','#874bae','#ba6a16']

window.streetRelay=function({show,hide,notice,esc,icon,brick,read,store,game,player,lots,where,blocked,shelf,guide,market,social,download,cleanup,stamp}){
 const bench=R.createBench(B)
 const identity=()=>scope()+'|'+where().id
 let running=null,view=0,pending=-1,loading=false
 const button=(key,label,symbol='',cls='',attrs='')=>'<button data-assemble="'+key+'" class="'+cls+'" '+attrs+'>'+(symbol?icon(symbol):'')+label+'</button>'
 const thumb=doc=>'<img alt="" src="'+esc(game.preview(doc.parts))+'">'
 function request(action,payload={}){
  if(A.selfId){
   const key='post:address:'+A.roomId
   let profile=read(key)
   if(typeof profile!=='string'||!/^[0-9a-f]{48}$/.test(profile)){
    profile=nonce(24)
    if(!store(key,profile))throw Error('需要保存本机邮号才能参加拼搭。')
   }
   return A.relay(action,{profile,...payload})
  }
  if(A.available&&A.invite())throw Error('还未连上邀请的街区，请先重连。')
  if(action==='leave')return Promise.resolve({ok:true})
  const key='relay:local:'+where().id
  const result=bench.dispatch({state:read(key,R.empty()),me:{id:'local',name:player.name},
   lots,action,payload,nonce,commit(next){
    if(!store(key,next))throw Error('本机空间不足，未保存这次进度。')
   }})
  return Promise.resolve(result)
 }
 function dialog(title,body,footer,call,large=false){
  show(title,'<section class="relayDialog">'+body+'</section>',footer,large)
  view++;cleanup(()=>{view++})
  const click=e=>{
   const b=e.target.closest('[data-assemble]')
   if(b&&!b.disabled&&pending!==view)call(b.dataset.assemble)
  }
  $('#pop .relayDialog').onclick=click
  if($('#pop .foot'))$('#pop .foot').onclick=click
 }
 async function run(action,payload,done){
  if(pending===view)return
  const mark=view,room=identity(),body=$('.relayDialog')
  pending=mark
  body?.setAttribute('aria-busy','true')
  try{
   const data=await request(action,payload)
   if(mark===view&&room===identity()&&modal())done(data)
  }catch(e){
   if(mark!==view||room!==identity())return
   if(loading)dialog('合力拼搭','<p>'+esc(e.message)+'</p>',button('back','回到拼搭大厅','chevron-left','primary'),()=>open())
   else notice(e.message)
  }finally{
   body?.removeAttribute('aria-busy')
   if(mark===pending)pending=-1
  }
 }
 function open(id){
  if(running)return
  if(blocked?.())return notice(player.room?'请先走出屋子，再打开拼搭大厅。':'请先结束当前操作。')
  loading=true
  dialog('合力拼搭','<p role="status">正在取出拼搭图纸…</p>','',()=>{})
  if(P.isId(id))run('join',{id},enter)
  else run('list',{},({tables})=>lobby(tables))
 }
 function lobby(tables){
  loading=false
  const playing=tables.filter(t=>!t.complete),done=tables.filter(t=>t.complete)
  function line(t){
   const count=t.actors.find(a=>a.me)?.count||0
   const info=t.complete?'完工 · 共 '+t.total+' 件':(t.online?t.online+' 人在桌 · ':'')+t.count+' / '+t.total+' 件'
   return button('join-'+t.id,'<span><b>'+esc(t.name)+'</b><small>'+esc(t.from)+' 开桌 · '+(count?'我拼了 '+count+' 件':t.actors.length+' 人参加')+'</small></span>'+
    '<span><b>'+info+'</b><small>'+(t.complete?'领取图纸':'加入拼搭')+' ›</small></span>',t.complete?'package-check':'hammer','relayLine')
  }
  dialog('合力拼搭',
   '<div class="relayIntro"><b>'+(A.selfId?'一起把图纸拼成实物模型':'本机拼搭桌')+'</b><p>先选对积木，再点亮框。每人可以拼同一步里的不同位置，离开后还能回来继续。</p></div>'+
   (playing.length?'<h3>正在拼 · '+playing.length+'</h3><div class="relayRows">'+playing.map(line).join('')+'</div>':'')+
   '<h3>开一桌 · 从小套装开始</h3><div class="relayPicks">'+Object.values(bench.boxes).map(k=>
    button('kit-'+k.key,thumb(k)+'<b>'+esc(k.name)+'</b><small>待拼 '+(k.parts.length-1)+' 件</small>')).join('')+'</div>'+
   (done.length?'<details><summary>最近完工 · '+done.length+'</summary><div class="relayRows">'+done.map(line).join('')+'</div></details>':'')+
   '<p>底板已铺好。'+(A.selfId?'同街区的伙伴可加入，也可以复制本桌邀请。':'本机进度单独保存，联机后可与朋友一起拼。')+'不会改动原来的地块。</p>',
   button('list','刷新','rotate-cw')+button('street','选街景','map')+button('shelf','选作品架','shelf','primary'),act=>{
    if(act==='list')open()
    else if(act==='shelf'||act==='street')choose(act)
    else if(act.startsWith('kit-'))run('start',{kind:'mini',kit:act.slice(4),requestId:nonce()},enter)
    else if(act.startsWith('join-'))run('join',{id:act.slice(5)},enter)
   },true)
 }
 function choose(tab='street',page=0){
  const rows=tab==='street'?lots.filter(l=>l.parts.length>1):shelf.list()
  const last=Math.max(0,Math.ceil(rows.length/6)-1)
  page=Math.max(0,Math.min(last,page))
  const group=rows.slice(page*6,page*6+6).map(r=>tab==='shelf'?shelf.get(r.rev):r).filter(Boolean)
  dialog('挑一份图纸',
   '<nav class="relayPickTabs">'+button('street','街上的作品','map',tab==='street'?'on':'')+button('shelf','我的作品架','shelf',tab==='shelf'?'on':'')+'</nav>'+
   (group.length?'<div class="relayPicks">'+group.map((r,i)=>button('pick-'+i,thumb(r)+'<b>'+esc(r.name)+'</b><small>待拼 '+(r.parts.length-1)+' 件</small>')).join('')+'</div>':
    '<p class="note">暂时没有可用的作品，可以换一个来源，或者回大厅选小套装。</p>')+
   (last?'<div class="relayPager">'+(page?button('prev','上一页'):'')+' '+(page+1)+' / '+(last+1)+' '+(page<last?button('next','下一页'):'')+'</div>':''),
   button('lobby','回拼搭大厅','chevron-left'),act=>{
    if(act==='street'||act==='shelf')choose(act)
    else if(act==='next'||act==='prev')choose(tab,page+(act==='next'?1:-1))
    else if(act.startsWith('pick-'))start(group[+act.slice(5)])
    else open()
   },true)
 }
 function start(work){
  if(running||!work)return
  if(blocked?.())return notice(player.room?'先走出屋子再开新桌。':'请先结束当前操作。')
  let parts
  try{parts=P.snapshot(B,work.parts||work.doc?.parts)}catch(e){return notice(e.message)}
  const name=Array.from(String(work.name||work.doc?.name||'新作品')).slice(0,32).join('')
  const spec=work.key!=null?{kind:'lot',key:String(work.key),version:work.version,revision:B.revision(parts)}:{kind:'work',name,parts}
  const requestId=nonce()
  loading=false
  dialog('开一张拼搭桌',
   '<div class="relayDoc">'+thumb({parts})+'<div><h3>'+esc(name)+'</h3><p>待拼 '+(parts.length-1)+' 件 · '+(B.steps(parts).length-1)+' 步</p></div></div>'+
   '<p>'+(A.selfId?'本街伙伴可以看到整份积木图纸、参与者昵称和进度。请只选择有权分享的作品。':'只在这台浏览器保存进度。')+'</p>'+
   '<p class="note">如果已有同一版本的拼搭桌，会直接加入。搭建过程独立保存，原作不变。</p>',
   button('back','回大厅','chevron-left')+button('begin',A.selfId?'开桌共建':'开始拼搭','hammer','primary'),act=>{
    if(act==='begin')run('start',{...spec,requestId},enter)
    else open()
   })
 }
 function enter(first){
  if(running)return
  loading=false
  const model=first.model,parts=P.snapshot(B,model.parts),id=first.id,room=identity(),online=!!A.selfId
  if(first.revision!==B.revision(parts)||parts[model.base]?.id!=='91405')throw Error('图纸版本不符，请重新入桌。')
  hide();game.stop()
  const root=document.createElement('section')
  root.id='relayBench';root.tabIndex=-1;root.setAttribute('aria-label','合力拼搭工作台')
  running=root;document.body.classList.add('relay-open');document.body.append(root)
  const live=()=>running===root&&identity()===room
  const doc={name:first.name,parts,source:'合力拼搭'}
  let table,focus,scene,guestList=[],held=false,working=false,hint=false
  let timer,toast,serial=0,failed=false,challenge=null,selected=-1,latest='',retry=null
  const placed=[model.base],log=[]
  root.innerHTML='<header class="relayHead">'+button('back','','chevron-left','relayBack','aria-label="退出拼搭桌" title="回大厅"')+
   '<div class="relayHeadName"><small>合力拼搭</small><b>'+esc(doc.name)+'</b></div><div class="relayBar"><div><b id="relayN"></b><span id="relaySteps"></span></div><i><em></em></i></div>'+
   button('score','<span id="relayGuests">贡献</span>','users','relayScore')+(online?button('invite','<span>邀请朋友</span>','plus','relayInvite','aria-label="邀请朋友一起拼"'):'')+'</header>'+
   '<div id="relayStage"><div id="relayPins"></div></div>'+
   '<div class="relayCamera">'+button('top','俯视','grid-2x2')+button('spin','','rotate-cw','','aria-label="旋转 45 度" title="旋转 45 度"')+button('reset','','target','','aria-label="回正" title="回正"')+'</div>'+
   '<aside class="relayTray"><div id="relayPlan">'+thumb(doc)+'<span><small>成品预览</small><b>'+esc(doc.name)+'</b></span></div><div id="relayTask"></div></aside>'+
   '<div id="relayNews" role="status"></div><div id="relayToast" role="status" hidden></div>'+
   '<button hidden data-assemble="retry" id="relayRetry">暂时失联 · 重新连接</button>'
  root.focus({preventScroll:true})
  function feedback(text,duration=2400){
   const note=$('#relayToast')
   if(!note)return
   clearTimeout(toast);note.textContent=text;note.hidden=false
   toast=setTimeout(()=>{note.hidden=true},duration)
  }
  function leave(back=false){
   if(running!==root)return
   clearTimeout(timer);clearTimeout(toast);serial++
   if(online&&live())request('leave',{id}).catch(()=>{})
   running=null;window.removeEventListener('keydown',keyboard)
   scene?.dispose();root.remove();document.body.classList.remove('relay-open')
   if(new URLSearchParams(location.search).get('play')==='relay'){
    const url=new URL(location.href)
    url.searchParams.delete('play');url.searchParams.delete('table')
    try{history.replaceState(null,'',url.href)}catch{}
   }
   game.stop()
   if(back)open()
  }
  function pin(points){
   const wrap=$('#relayPins')
   if(!wrap)return
   const fragment=document.createDocumentFragment()
   const draw=(i,text,selected,held)=>{
    const point=points.get(i)
    if(!point)return
    const el=document.createElement(selected?'button':'span')
    el.className='relayPin'+(selected?held?' ready':' aim':' remote')
    el.textContent=text
    if(selected)el.dataset.assemble='target'
    el.style.left=Math.round(Math.max(43,Math.min(wrap.clientWidth-43,point.x)))+'px'
    el.style.top=Math.round(Math.max(44,point.y-7))+'px'
    fragment.append(el)
   }
   for(const user of guestList.slice(0,5))if(user.focus!==focus)draw(user.focus,user.name,false,user.holding)
   if(!table.complete&&Number.isInteger(focus))draw(focus,(held?'放入 ':'目标 ')+cell(parts[focus]),true,held)
   wrap.replaceChildren(fragment)
  }
  function highlight(incoming=[]){
   scene.update({placed,incoming,targets:table.targets,focus,ready:held,peers:guestList,complete:table.complete})
  }
  function updateHeader(){
   $('#relayN').textContent=table.count+' / '+table.total+' 件'
   $('#relaySteps').textContent=table.complete?'完成':'第 '+(table.stage+1)+' / '+table.steps+' 步'
   $('.relayBar em').style.width=100*table.count/table.total+'%'
   $('#relayGuests').textContent=online?guestList.length+1+' 人在桌':'我的贡献'
   if(table.complete)$('#relayNews').textContent=table.actors.length+' 人完成 · 底板已计入图纸'
   else $('#relayNews').textContent=latest||'拖动底板旋转 · 选择零件，再点目标'
  }
  function sameType(i){
   const p=parts[i],q=parts[focus]
   return p.id===q.id&&p.color===q.color&&p.r===q.r
  }
  function batch(){
   const other=new Set(guestList.map(g=>g.focus))
   return table.targets.filter(i=>sameType(i)&&(i===focus||!other.has(i)))
  }
  const matches=c=>c?.id===parts[focus]?.id&&c?.color===parts[focus]?.color
  function renderTask(){
   root.classList.toggle('finished',table.complete)
   if(table.complete){
    const count=table.actors.find(u=>u.me)?.count||0
    $('#relayTask').innerHTML='<div class="relayWin">'+icon('spark')+'<small>'+table.total+' 次拼入 · '+parts.length+' 件成品</small>'+
     '<h2>拼好啦！</h2><p>'+(count?'你拼入了 '+count+' 件。':'和街坊一起看看成品吧。')+(table.best>1?'最长连续接力 '+table.best+' 手。':'')+'</p></div>'+
     '<div class="relayWinActions">'+button('prize','领取图纸','package-check','relayPrimary')+button('restart','再拼一桌','rotate-ccw')+button('back','回大厅','chevron-left')+'</div>'
    return
   }
   const target=parts[focus],t=B.types[target.id],qty=batch().length
   const items=challenge.map((option,i)=>{
    const type=B.types[option.id]
    const label=title(type,option.color)
    const style=matches(option)?held?'accepted':hint?'suggested':'':selected===i?'wrong':''
    return button('choose-'+i,brick(type,option.color)+'<span><b>'+esc(B.colors[option.color])+'</b><small>'+esc(type.w+'×'+type.l+' '+B.names[type.family])+'</small></span><kbd>'+(i+1)+'</kbd>','',style,'aria-label="'+esc(label)+'" aria-pressed="'+(held&&matches(option))+'"')
   }).join('')
   const label=title(t,target.color)
   $('#relayTask').innerHTML='<div class="relayInstruction"><div><small>'+(held?'已拿起 · 点绿色框放入':'找出这一件')+'</small><strong>'+esc(label)+'</strong></div>'+
    button('hint','提示','bulb','relayHint','aria-label="提示正确零件"')+'</div>'+
    '<div class="relayChoices">'+items+'</div><div class="relayPlace">'+
    button('target',working?'拼入中…':'放到 '+cell(target),'check','relayPrimary',!held||working?'disabled':'')+
    (qty>1?button('batch','同款连拼 ×'+qty,'boxes','relayBatch',!held||working?'disabled':''):'')+'</div>'
  }
  function chooseTarget(i){
   if(!table.targets.includes(i))return
   focus=i;held=false;hint=false;selected=-1;retry=null
   challenge=R.choices(B,parts[i],i)
  }
  function apply(data){
   if(data.id!==id||!live()||table&&data.cursor<table.cursor)return
   const changed=JSON.stringify(guestList)!==JSON.stringify(data.guests||[])
   guestList=data.guests||[]
  if(data.unchanged){
    if(changed){updateHeader();renderTask();highlight()}
    return
   }
   const fresh=!table,from=table?.cursor??0
   if(from<data.fromCursor)throw Error('需要重新同步较早的拼搭步骤。')
   const incoming=[]
   for(const event of data.events.slice(from-data.fromCursor)){
    log.push(event)
    incoming.push(...event.cells)
   }
   if(placed.length-1+incoming.length!==data.count)throw Error('拼搭进度不一致，请重新进入这张桌。')
   placed.push(...incoming)
   table=data
   if(!table.complete&&!table.targets.includes(focus))chooseTarget(table.targets.includes(data.suggest)?data.suggest:table.targets[0])
   if(table.complete){focus=null;held=false;hint=false;selected=-1;retry=null}
   const previous=log.at(-1)
   if(previous){
    const actor=table.actors[previous.actor]
    latest=(actor.me?'我':actor.name)+' 拼入 '+previous.cells.length+' 件'+(table.chain>1?' · 连续接力 '+table.chain+' 手':' · 累计 '+actor.count+' 件')
   }
   if(!fresh&&incoming.length&&table.complete)feedback('最后一件到位！图纸已经备好。',3400)
   else if(!fresh&&data.taken)feedback('朋友刚拼好了这个位置，接下一块吧。')
   else if(!fresh&&incoming.length&&table.chain>1)feedback('接力成功！连续 '+table.chain+' 手',1200)
   updateHeader();renderTask();highlight(fresh?[]:incoming)
  }
  function selectPiece(i){
   if(working||table.complete||failed)return
   const option=challenge[i]
   if(!option)return
   selected=i
   if(!matches(option)){
    held=false
    feedback(option.id===parts[focus].id?'形状对了，再看看颜色。':'颜色对了，再看看厚度和凸点数量。')
   }else{
    held=true
    $('#relayToast').hidden=true
   }
   renderTask();highlight()
  }
  function schedule(after){
   clearTimeout(timer)
   if(online&&live()&&!table.complete)timer=setTimeout(poll,after)
  }
  function offline(e){
   if(!live())return
   if(e.code==='NO_TABLE'){leave(true);return}
   failed=true;$('#relayRetry').hidden=false
   feedback(e.message,4000)
  }
  async function poll(){
   if(!live())return
   if(document.hidden||working){schedule(1500);return}
   const seq=++serial
   try{
    const data=await request('status',{id,cursor:table.cursor,focus,holding:held})
    if(!live()||seq!==serial)return
    failed=false;$('#relayRetry').hidden=true
    apply(data)
   }catch(e){if(seq===serial)offline(e)}
   finally{if(seq===serial)schedule(failed?3300:guestList.length?650:1450)}
  }
  async function place(all=false){
   if(!held||table.complete||working||failed)return
   const p=parts[focus],cells=all?batch():[focus]
   const choice={id,stage:table.stage,cells,brick:{id:p.id,color:p.color,r:p.r}}
   const mark=JSON.stringify(choice)
   if(retry?.mark!==mark)retry={mark,requestId:nonce()}
   const seq=++serial
   clearTimeout(timer)
   working=true;renderTask()
   try{
    const result=await request('place',{...choice,requestId:retry.requestId,cursor:table.cursor})
    if(!live()||seq!==serial)return
    working=false
    apply(result)
    if(result.accepted?.length)stamp?.('relay')
   }catch(e){if(seq===serial)offline(e)}
   finally{
    if(seq===serial&&live()){
     if(working){working=false;renderTask()}
     schedule(failed?1100:guestList.length?530:1350)
    }
   }
  }
  function point(i){
   if(working||table.complete||failed||!table.targets.includes(i))return
   if(held&&sameType(i)){
    if(i!==focus)focus=i
    place()
   }else{
    chooseTarget(i);renderTask();highlight();schedule(125)
    feedback('在零件盘里选出 '+title(B.types[parts[i].id],parts[i].color),1800)
   }
  }
  function score(){
   const members=[...table.actors].sort((a,b)=>b.count-a.count)
   const guests=guestList.map(g=>esc(g.name)+(g.focus!=null?(g.holding?' 已拿起 ':' 正在看 ')+cell(parts[g.focus]):'')).join('、')
   dialog('一起拼过的人',
    '<div class="relayDoc">'+thumb(doc)+'<div><h3>'+esc(doc.name)+'</h3><p>'+table.count+' / '+table.total+' 件 · '+table.actors.length+' 位贡献者</p></div></div>'+
    (members.length?members.map(a=>'<div class="relayContribution"><b>'+esc(a.name)+(a.me?'（我）':'')+'</b><i><em style="width:'+100*a.count/table.total+'%;background:'+colors[table.actors.indexOf(a)%colors.length]+'"></em></i><small>'+a.count+' 件</small></div>').join(''):'<p>第一块积木等你来拼。</p>')+
    (guests?'<p>也在桌边 · '+guests+'</p>':'')+
    '<p class="note">'+(table.best>1?'最长接力 '+table.best+' 手。':'')+'两个人轮流拼入就能接力。同款连拼也算一手，自动铺好的底板不计入贡献。</p>',
    button('back','继续','chevron-left','primary'),hide)
  }
  function invite(){
   if(!online||!A.inviteUrl)return
   const url=new URL(A.inviteUrl)
   url.searchParams.set('play','relay');url.searchParams.set('table',id)
   const hash=new URLSearchParams(url.hash.slice(1))
   if(!where().home)hash.set('at',where().id)
   url.hash=hash.toString()
   const loopback=['127.0.0.1','localhost'].includes(url.hostname)
   dialog('邀请朋友一起拼',
    '<div class="relayDoc">'+thumb(doc)+'<div><h3>'+esc(doc.name)+'</h3><p>同一张桌，同时放不同的积木。</p></div></div>'+
    '<p>'+(loopback?'当前地址只能从本机打开。邀请其他设备时，请从局域网版开桌。':'让朋友在同一个可信网络里打开链接。主机需要保持运行。')+'</p>'+
    '<input id="relayLink" readonly aria-label="拼搭桌邀请链接" value="'+esc(url.href)+'">'+
    '<p class="warnbox">这也是整个共建世界的邀请链接。持有者可以修改地块、看公开图纸和提交待核价申请。仅分享给信任的朋友。</p>',
    button('back','返回')+button('copy','复制邀请链接','users','primary'),async action=>{
     if(action==='back')return hide()
     const field=$('#relayLink')
     field.focus();field.select()
     try{await navigator.clipboard.writeText(field.value)}
     catch{if(!document.execCommand('copy'))return notice('已选中，请手动复制。')}
     if(field===$('#relayLink'))$('#pop [data-assemble="copy"]').textContent='已复制'
    })
   if(!loopback)window.StreetInvite?.attach($('#relayLink'),{scene:doc.name+' · 合力拼搭',notice:'进入同一张桌，一起把图纸拼成积木。'})
  }
  function certificate(){
   if(!table.complete)return
   const pack={...B.pack(0,0,parts),name:doc.name,module_id:'relay_'+table.revision}
   dialog('拼搭完成 · 领取图纸',
    '<div class="relayDoc">'+thumb(doc)+'<div><h3>'+esc(doc.name)+'</h3><p>'+parts.length+' 件（含底板） · '+pack.steps.length+' 步<br>版本 '+esc(table.revision)+'</p></div></div>'+
    '<div class="relayPrintMenu">'+button('guide','3D 跟拼与打印','book-open')+button('file','下载图纸','download')+
    button('market','加入材料篮','shopping-bag')+button('share','寄给朋友','mail')+'</div>'+
    '<p>完工桌最多留 8 张。请把图纸收入作品架或下载备份。选购材料和寄信会离开拼搭桌。</p>',
    button('back','看成品')+button('save','收入作品架','shelf','primary'),act=>{
     if(act==='file')download(pack,doc.name)
     else if(act==='guide')guide(doc,hide)
     else if(act==='save'){if(shelf.saveWork(doc)){hide();feedback('已收入作品架，可以带到其他街区复刻。')}}
     else if(act==='market'){hide();leave();market.add(doc)}
     else if(act==='share'){hide();leave();social.share(doc)}
     else hide()
    })
  }
  function restart(){
   leave();start(doc)
  }
  function keyboard(e){
   if(!live()||modal()||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat)return
   const code=e.code
   if(code==='Escape'){e.preventDefault();leave(true);return}
   if(code==='KeyR'){scene.spin(1);return}
   if(code==='KeyT'){viewTop();return}
   if(code==='Space'){
    e.preventDefault()
    if(table.complete)certificate()
    else if(held)place(e.shiftKey)
    else feedback('先选一块积木。')
   }
   if(/^Digit[123]$/.test(code))selectPiece(+code.at(-1)-1)
  }
  function viewTop(){
   const top=scene.face()
   root.querySelector('[data-assemble=top]').innerHTML=icon('grid-2x2')+(top?'斜看':'俯视')
  }
  // A direct drag and a two-tap pickup use the same validated placement path.
  // A short tap keeps the keyboard and large action button available on phones.
  let drag=null,ignoreClick=0
  root.onpointerdown=e=>{
   const b=e.target.closest('.relayChoices button')
   if(!b||e.button!==0||drag||working||failed||table.complete)return
   drag={ptr:e.pointerId,which:Number(b.dataset.assemble.slice(7)),origin:focus,x:e.clientX,y:e.clientY}
   b.setPointerCapture(e.pointerId)
  }
  function dropSlot(e){
   const r=$('#relayPins button')?.getBoundingClientRect()
   if(r&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return focus
   return scene.hit(e)
  }
  root.onpointermove=e=>{
   if(!drag||e.pointerId!==drag.ptr||!challenge||table.complete)return
   if(!drag.tile){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return
    const option=challenge[drag.which]
    drag.tile=document.createElement('div')
    drag.tile.className='relayMoving'
    drag.tile.innerHTML=brick(B.types[option.id],option.color)
    root.append(drag.tile)
   }
   drag.tile.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'
   const at=dropSlot(e)
   drag.tile.classList.toggle('match',at!=null&&matches(challenge[drag.which])&&sameType(at))
  }
  function release(e){
   if(!drag||e.pointerId!==drag.ptr)return
   const move=drag;drag=null
   if(!move.tile)return
   move.tile.remove()
   ignoreClick=performance.now()+220
   if(e.type!=='pointerup'||working||failed||table.complete)return
   if(move.origin!==focus)return feedback('伙伴刚刚放好这一块，试试新目标。')
   const at=dropSlot(e)
   selectPiece(move.which)
   if(!held)return
   if(at!=null&&sameType(at))point(at)
   else feedback('选对了。请放到 '+cell(parts[focus])+' 的亮框。')
  }
  root.onpointerup=root.onpointercancel=root.onlostpointercapture=release
  root.onclick=e=>{
   const b=e.target.closest('[data-assemble]')
   if(!b||b.disabled||!live()||modal())return
   const act=b.dataset.assemble
   if(act==='back')leave(true)
   else if(act==='top')viewTop()
   else if(act==='spin')scene.spin(1)
   else if(act==='reset'){scene.reset();root.querySelector('[data-assemble=top]').innerHTML=icon('grid-2x2')+'俯视'}
   else if(act==='score')score()
   else if(act==='invite')invite()
   else if(act==='prize')certificate()
   else if(act==='restart')restart()
   else if(act==='retry')poll()
   else if(act==='hint'){hint=true;renderTask();feedback('找金色描边的那一件。')}
   else if(act==='target')point(focus)
   else if(act==='batch')place(true)
   else if(act.startsWith('choose-')&&performance.now()>=ignoreClick)selectPiece(+act.slice(7))
  }
  try{
   scene=window.streetRelayScene({host:$('#relayStage'),parts,pick:point,pins:pin,paused:modal})
   apply(first)
   window.addEventListener('keydown',keyboard)
   schedule(620)
  }catch(e){leave();notice('拼搭桌未能打开。'+e.message)}
 }
 return {calls:{relay:()=>open()},open,start}
}
})()
