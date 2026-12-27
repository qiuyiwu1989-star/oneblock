'use strict'
function streetPostRide({show,hide,btn,esc,icon,store,read,blocked,stamp,notice,money,player,game,cleanup,shelf,market,guide,where}){
 const C=PostRide,A=StreetAPI,$=s=>document.querySelector(s)
 const tabs=['送信','排路','约战','实物'],modes=['play','edit','race','box'],palette=['#cee8e8','#f7dedc','#dae7cc','#f8e3c3','#d5e8f5','#e0def5']
 const difficulty=['短途','进阶','挑战'],cache='postride-scores-v1',last='postride-board-v1'
 const ink=['#f8c844','#d44632','#215a9d','#78aa2c'],letters='SABC'
 const scores=()=>{const rows=read(cache,[]);return Array.isArray(rows)?rows.filter(r=>typeof r?.code==='string'&&typeof r.trace==='string').slice(0,180):[]}
 const theme=()=>C.themes[plan.theme][0]
 const code=()=>C.encode(plan,card)
 const record=()=>scores().find(v=>v.code===code())
 const part=(s,n)=>'<span class="prMark p'+s+'" style="--m:'+(ink[letters.indexOf(s)]||'#345872')+'">'+(n||s)+'</span>'
 const kw=(k,cur)=>'aria-pressed="'+(k===cur)+'"'
 let plan,work,path,scene,gameState,codeHint='',mode='play',card=0,skill=0,trace='',used=false
 let brush='X',draft,undo=[],temp,history,alarm=0,session=0,playing=false,rank=[],posting=false,ret=null
 function open(preset=null,exit=null){
  if(blocked())return
  let start
  if(preset)try{start=C.decode(preset)}catch(e){return notice(e.message)}
  if(!start)try{start=C.decode(read(last,''))}catch{start={plan:C.generate(0,0,0),card:0}}
  ret=exit;mode='play';codeHint='';draft=null;undo=[];playing=false;rank=[]
  choose(start.plan,start.card)
  shell()
 }
 function choose(v,i=0){
  plan=C.validate(v);path=C.routes(plan);card=i
  if(!path.valid||!path.cards[card])throw Error('这份棋盘没有通过试走。')
  work=C.build(plan);trace='';used=false;playing=false
  gameState=C.verify(plan,card,'',false)
  store(last,code())
 }
 function shell(){
  if(blocked())return
  show('滑行邮局','<div class="prRoot"><header><div class="prTitle">'+btn('prBack','<span>返回</span>','chevron-left','','aria-label="返回"')+
   '<b>'+icon('mail')+' 滑行邮局</b></div><nav>'+tabs.map((t,i)=>btn('prTab:'+i,t)).join('')+'</nav>'+
   '<div>'+btn('prHelp','<span>怎么玩</span>','circle-help','','aria-label="怎么玩"')+'</div></header>'+
   '<div class="prBody"><section class="prDesk"><div id="prStage"></div><div class="prLabel" id="prLabel"></div></section>'+
   '<div class="prPanel"><div class="prScroll" id="prCard"></div><div class="prNote" id="prInfo" role="status"></div></div></div></div>','',true)
  $('#pop').classList.add('prDialog')
  const turn=++session
  scene=streetPostRideScene($('#prStage'),onBoard)
  function key(e){
   if(e.metaKey||e.altKey||e.ctrlKey||e.target.matches('input,textarea,select')||mode!=='play'||playing||e.isComposing)return
   const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','KeyW','KeyD','KeyS','KeyA'].indexOf(e.code)
   if(d>=0){e.preventDefault();if(!e.repeat)move(d%4)}
   if(e.code==='Backspace'||e.code==='KeyZ'){e.preventDefault();takeBack()}
  }
  document.addEventListener('keydown',key)
  cleanup(()=>{clearTimeout(alarm);playing=false;session++;scene?.dispose();scene=null;document.removeEventListener('keydown',key)})
  page()
  if(mode==='race'&&turn===session)fetchRace()
 }
 function tip(s){codeHint=s;const n=$('#prInfo');if(n)n.textContent=s}
 function page(keep=false){
  if(!scene)return
  const isEdit=mode==='edit',board=isEdit?temp:work,cur=isEdit?draft:plan
  $('.prRoot').style.setProperty('--paper',palette[cur.theme])
  $('.prRoot').dataset.mode=mode
  document.querySelectorAll('.prRoot nav button').forEach((b,i)=>b.setAttribute('aria-pressed',String(modes[i]===mode)))
  const dest=Array.from({length:4},(_,i)=>path.t[4*gameState.pos+i])
  scene.update(board,{...gameState,dest},isEdit?'edit':mode==='box'?'box':'play')
  $('#prLabel').innerHTML='<b>'+C.themes[cur.theme][0]+'</b><span>'+(isEdit?'点格子布置 · '+board.parts.length+' 件':mode==='box'?board.parts.length+' 件 · '+board.steps+' 步':'第 '+(card+1)+' 张卡　/　12')+'</span>'
  const el=$('#prCard'),scroll=el.scrollTop
  el.innerHTML=mode==='edit'?editing():mode==='box'?box():mode==='race'?competition():play()
  el.scrollTop=keep?scroll:0
  tip(codeHint)
 }
 function onBoard({cell,dir}){
  if(playing)return
  if(mode==='edit'&&cell!==undefined){
   try{revise(C.change(draft,brush,cell),'') }catch(e){tip(e.message)}
   return
  }
  if(mode!=='play')return
  if(dir!==undefined)return move(dir)
  const pos=gameState.pos
  if(pos===cell)return hint()
  if(cell%6===pos%6)return move(cell<pos?0:2)
  if(Math.floor(cell/6)===Math.floor(pos/6))return move(cell<pos?3:1)
  tip('只能横竖滑。试试小砌同一行或同一列的格子。')
 }
 function tab(i){
  if(!modes[i])return
  if(playing)cancelReplay()
  if(i===1&&!draft){draft=plan;temp=work;undo=[]}
  mode=modes[i];codeHint='';page()
  if(i===2)fetchRace()
 }
 function play(){
  const v=gameState,win=v.done,min=path.cards[card].steps,n=trace.length,best=record()
  const rating=win&&n===min?'恰好是最短邮路！':win?'信都送到了！':playing?'邮路回放':'下一站　'+C.names[letters.indexOf(v.order[v.next])]
  const short=()=>'<span><b>'+n+'</b> 步　·　最短 '+min+' 步</span>'+(best?'<small>个人最佳 '+best.trace.length+' 步</small>':'')
  return '<div class="prLine"><small>'+(playing?'来自街坊的走法':win?'投递完成':'照顺序停下，路过不算')+'</small>'+btn('prCards','换卡','book-open')+'</div>'+
   '<div class="prLine"><h2>'+rating+'</h2><div class="prRoute">'+Array.from(v.order,(k,i)=>'<span class="'+(v.next===i?'aim':v.next>i?'sent':'')+'">'+part(k,v.next>i?'✓':k)+'</span>').join('')+'</div></div>'+
   '<div class="prStats">'+short()+'</div>'+
   '<div class="prTrace" title="本次走法">'+(trace?(n>15?'…':'')+C.text(trace.slice(-15)):'从黄色小砌出发')+'</div>'+
   (playing?'<div class="prStack">'+btn('prStop','结束回放','x','prDark')+'</div>':win?
    '<div class="prWin"><p>'+(!used&&n===min?'没用提示，一步也没多走。':'这一程用了 '+n+' 步。'+(used?'用过小砌的提示。':''))+'</p>'+
    btn('prAdvance',card===11?'新棋盘':'下一张卡','arrow-right','prSun')+
    '<div class="prActions">'+btn('prReset','再试','rotate-cw')+btn('prTab:2','晒邮路','users')+btn('prTab:3','实体棋盘','box')+'</div></div>':
    '<div class="prPad">'+Array.from(C.arrows,(a,i)=>btn('prMove:'+i,a,'','p'+i,'aria-label="向'+'上右下左'[i]+'滑" '+(path.t[4*v.pos+i]===v.pos?'disabled':''))).join('')+'<b>'+C.cell(v.pos)+'</b></div>'+
    '<div class="prActions">'+btn('prUndo','撤回','undo-2','',n?'':'disabled')+btn('prReset','重来','rotate-cw')+btn('prHint','提示','bulb')+'</div>')+
   '<div class="prNext">'+btn('prGenerate','小砌出题','spark')+btn('prTab:1','自己排路','pencil-ruler')+'</div>'
 }
 function move(d,replay=false){
  if(mode!=='play'||gameState.done||playing&&!replay)return
  if(trace.length>=192)return tip('这趟已经用了 192 步。撤回几步或重新出发吧。')
  if(path.t[4*gameState.pos+d]===gameState.pos)return tip('前面就是墙，换个方向。')
  const prev=gameState.next
  trace+=String(d);gameState=C.verify(plan,card,trace,false)
  codeHint=gameState.next>prev?'第 '+(prev+1)+' 站，送到了！':''
  if(gameState.done&&!replay){
   const old=record()
   if(!old||old.trace.length>trace.length)store(cache,[{code:code(),trace},...scores().filter(v=>v.code!==code())].slice(0,180))
   stamp('postride')
   codeHint='这块棋盘还有其他走法。也可以把口令给朋友一起玩。'
  }
  page(true)
 }
 function takeBack(){
  if(!trace||playing)return
  trace=trace.slice(0,-1);gameState=C.verify(plan,card,trace,false);codeHint='';page(true)
 }
 function reset(){clearTimeout(alarm);playing=false;trace='';used=false;gameState=C.verify(plan,card,'',false);codeHint='';page()}
 function hint(){
  const v=gameState,s=path.solve(v.order.slice(v.next),v.pos)
  if(!s)return tip('这条支路回不去，试试撤回或重来。')
  used=true
  tip('小砌建议 '+C.arrows[+s[0]]+'　从这里至少还需 '+s.length+' 步。')
 }
 function cards(){
  if(playing)cancelReplay()
  show('一块棋盘，十二张任务卡','<p>地图不变，换一趟投递顺序。后六张要在最后回到黄色起点 S。换卡会从头开始。</p><div class="prCards">'+path.cards.map(({order,i,steps})=>{
   const score=scores().find(v=>v.code===C.encode(plan,i))
   return btn('prPick:'+i,'<small>第 '+(i+1)+' 趟</small><div class="prRoute">'+Array.from(order,s=>part(s)).join('')+'</div><small>最短 '+steps+' 步'+(score?' · 已达 '+score.trace.length+' 步':'')+'</small>','','',kw(i,card))
  }).join('')+'</div>',btn('prResume','回到邮路','chevron-left'))
 }
 function designer(){
  if(playing)cancelReplay()
  show('小砌出一道新题','<p>选一个风景和难度。小砌会在候选地图里逐一试走，算出第一张卡的最短步数。其余 11 张各有解法。</p>'+
   '<div class="prFilter">'+difficulty.map((s,i)=>btn('prSkill:'+i,s+' · '+(5+4*i)+' 步','','',kw(skill,i))).join('')+'</div>'+
   '<div class="prCards">'+C.themes.map(([s,c],i)=>btn('prTown:'+i,'<i style="background:'+LIB.e.colors[c].hex+'"></i>'+s)).join('')+'</div>'+
   '<p>新题从第一张卡开始。若想保留当前棋盘，可先记下约战口令，或把图纸收进作品架。</p>',btn('prResume','返回'))
 }
 function generate(n){
  const k=crypto.getRandomValues(new Uint32Array(1))[0]
  choose(C.generate(k,n,skill));mode='play';codeHint='首张卡最短 '+path.cards[0].steps+' 步 · 向任意方向试滑。'
  draft=null;undo=[]
  if(scene)page();else shell()
 }
 function help(){
  if(playing)cancelReplay()
  show('第一趟送信','<div class="prRules"><h3>向一个方向，滑到底</h3><p>在棋盘上滑动，点小箭头或按 WASD 和方向键。小砌会一直滑到边界或凸起的积木墙前。每次有效滑行算一步。</p><h3>照信封顺序停靠</h3><div class="prRoute">'+Array.from('ABC',s=>part(s)).join('')+'</div><p>经过站点不计，要刚好停在下一站。停错站也能继续走。撤回可按 Z，提示会计算当前位置的最短路线。</p><h3>把关卡造出来</h3><p>「排路」里挪动站点、增减墙壁。十二条路线必须全部可解。分享短口令就能请朋友挑战同一张卡。把棋盘放到街上，朋友点建筑也能玩。</p><h3>带到桌上</h3><p>实物模式里可以查看图纸，打印挑战卡。取下邮局右上角 5 件组成的小砌，放到黄色起点。按同样规则提起棋子放到应停的位置。投递画面的小砌表情和字母是屏幕提示，实物由颜色辨认站点。</p></div>',btn('prResume','知道了','check','sun'))
 }
 function revise(next,note){
  const model=C.preview(next)
  if(C.encode(next)!==C.encode(draft))undo=[...undo.slice(-39),draft]
  draft=next;temp=model;codeHint=note;page(true)
 }
 function editing(){
  const r=C.routes(draft),good=r.valid
  return '<div class="prLine"><h2>自己排一条路</h2>'+btn('prEdUndo','撤回','undo-2','',undo.length?'':'disabled')+'</div>'+
   '<p>选画笔，再点棋盘。点凸起的墙可移除，点另一站可交换。</p><div class="prBrush">'+
   [['X','墙'],['S','起点'],['A','红站'],['B','蓝站'],['C','绿站']].map(([s,n])=>btn('prTool:'+s,(s==='X'?part('X','▥'):part(s))+'<small>'+n+'</small>','','',kw(s,brush))).join('')+'</div>'+
   '<div class="prLine"><b>换一座邮局</b><small>'+C.themes[draft.theme][0]+'</small></div><div class="prColors">'+
   C.themes.map(([s,c],i)=>btn('prColor:'+i,'','','','title="'+s+'" aria-label="'+s+'" style="--tone:'+LIB.e.colors[c].hex+'" '+kw(i,draft.theme))).join('')+'</div>'+
   '<div class="prCheck '+(good?'ok':'issue')+'"><b>'+r.cards.filter(c=>c.steps).length+' / 12 张卡可解</b><p>'+(good?'首张最短 '+r.cards[0].steps+' 步。应用前保留原棋盘。':'有的站点无法停靠，点小砌修路，尝试只挪一两面墙。')+'</p></div>'+
   '<div class="prActions">'+btn('prDiscard','撤回草稿')+(good?btn('prApply','应用并试玩','check','prDark'):btn('prRepair','小砌修路','spark','prSun'))+'</div>'
 }
 function repair(){
  const fix=C.repair(draft)
  if(!fix)return tip('两面墙还不够，换个站点或撤回几步吧。')
  revise(fix.plan,'只调整了 '+fix.cells.map(C.cell).join('、')+' 的墙。可以撤回。')
 }
 function box(){
  const price=A.estimate(work.parts)
  return '<div class="prLine"><h2>'+theme()+'</h2>'+part('S','✦')+'</div><p>棋子停在右上角。取下黄色小砌后，底盘和 36 个格子仍连在一起。按格提放，别用力弹射。</p>'+
   '<div class="prStats"><span><b>'+work.parts.length+'</b> 件 · '+work.steps+' 步</span><strong>'+money(price.unit_cents)+'</strong></div>'+
   '<small>本机演示估价 · 纸卡自行打印 · 待实物试拼</small>'+
   '<div class="prStack">'+(window.PostRidePaper?btn('prPaper','打印 12 张挑战卡和答案','printer','prDark'):'')+
   btn('prWork','收藏、上街和送礼','box')+btn('prGuide','3D 跟拼','boxes')+btn('prBag','加入材料篮','shopping-bag','prSun')+'</div>'
 }
 function competition(){
  const result=gameState.done&&!playing,canPost=result&&!!A.selfId
  const c=code(),rows=rank.find(r=>r.code===c)?.scores||[]
  return '<div class="prLine"><h2>把这趟路交给朋友</h2>'+btn('prCopy','复制','copy')+'</div>'+
   '<div class="prCode">'+c+'</div><small>口令只含棋盘和卡号，朋友打开滑行邮局，点约战输入。</small>'+
   '<div class="prPaste"><input id="prInput" placeholder="输入朋友的口令" maxlength="24" aria-label="朋友的口令">'+btn('prLoad','加入','','prDark')+'</div>'+
   '<div class="prLine"><b>本街邮路榜</b>'+btn('prRefresh','刷新','rotate-cw')+'</div><p>'+(A.selfId?'完成后可公开昵称和走法。同街玩家可见，按步数展示前 12 条，保留最近 36 张卡。':'本机可与朋友交换口令。联机版可以在同街分享走法。')+'</p>'+
   (canPost?btn('prPost','分享这次 '+trace.length+' 步的走法','users','prSun',posting?'disabled':''):'')+
   (rows.length?'<div class="prStack">'+rows.map((q,i)=>btn('prReplay:'+i,'<span>'+esc(q.name)+'　·　'+q.trace.length+' 步</span>回放','eye')).join('')+'</div>':'')+
   (rank.some(r=>r.code!==c)?'<h3>挑战街坊的地图</h3><div class="prStack">'+rank.map((r,i)=>r.code===c?'':btn('prChallenge:'+i,'<span>'+esc(r.scores[0].name)+'　·　'+r.scores[0].trace.length+' 步</span>挑战','flag')).join('')+'</div>':'')+
   (!rows.length&&!result?'<small>这张卡还没有街坊记录。完成一局再来吧。</small>':'')
 }
 async function fetchRace(post=false){
  if(!A.selfId||posting||post&&!gameState.done)return
  const id=session,current=code()
  try{
   posting=true
   const data=await A.ride(post?'record':'list',current,post?trace:undefined)
   if(id!==session||!scene||mode!=='race'||current!==code())return
   const val=$('#prInput')?.value
   rank=data.routes;posting=false;codeHint=post?'已核对走法。相同昵称的同一路线只记一次。':''
   page(true);if(val)$('#prInput').value=val
  }catch(e){if(id===session&&mode==='race')tip(e.message)}finally{posting=false}
 }
 function load(s){
  try{
   const c=C.decode(s)
   choose(c.plan,c.card);draft=null;mode='play';codeHint='已载入朋友的棋盘，开始挑战吧。';page()
  }catch(e){tip(e.message)}
 }
 function cancelReplay(){
  clearTimeout(alarm);playing=false
  trace=history.trace;used=history.used;gameState=C.verify(plan,card,trace,false)
  codeHint='回到自己的进度。';page()
 }
 function replay(i){
  const item=rank.find(v=>v.code===code())?.scores[i]
  if(!item)return
  C.verify(plan,card,item.trace)
  history={trace,used};mode='play';reset();playing=true;page()
  let n=0
  function one(){
   if(!scene||!playing)return
   if(n>=item.trace.length)return cancelReplay()
   move(Number(item.trace[n++]),true)
   alarm=setTimeout(one,n===item.trace.length?1650:660)
  }
  alarm=setTimeout(one,500)
 }
 async function copy(){
  const id=session,s=code()
  try{await navigator.clipboard.writeText(s)}catch{
   if($('#prInput')){$('#prInput').value=s;$('#prInput').select();if(!document.execCommand('copy'))return tip('请手动复制选中的口令。')}
  }
  if(session===id)tip('已复制，朋友在滑行邮局的「约战」里粘贴就能玩。')
 }
 const calls={
  postRide:()=>open(),prTab:i=>tab(+i),prBack:()=>ret?ret():hide(),prResume:shell,prHelp:help,
  prCards:cards,prMove:i=>move(+i),prHint:hint,prPick:i=>{choose(plan,+i);mode='play';codeHint='';shell()},
  prReset:reset,prUndo:takeBack,prAdvance:()=>{if(card===11)return generate(plan.theme);choose(plan,card+1);codeHint='';page()},
  prGenerate:designer,prSkill:n=>{skill=+n;designer()},prTown:n=>generate(+n),
  prTool:k=>{brush=k;page(true)},prColor:n=>revise({...draft,theme:+n},''),prEdUndo:()=>{const prev=undo.pop();if(!prev)return;draft=prev;temp=C.preview(draft);codeHint='';page(true)},
  prDiscard:()=>{draft=plan;temp=work;undo=[];tab(0)},prApply:()=>{if(C.routes(draft).valid){choose(draft);undo=[];tab(0)}},prRepair:repair,
  prPaper:()=>{try{PostRidePaper.print(plan,work)}catch(e){tip(e.message)}},prWork:()=>shelf.showcase(work,shell),prGuide:()=>guide(work,shell),prBag:()=>market.add(work),
  prPost:()=>fetchRace(true),prChallenge:i=>load(rank[i].code),prLoad:()=>load($('#prInput').value),prRefresh:()=>fetchRace(),prReplay:i=>replay(+i),prStop:cancelReplay,prCopy:copy
 }
 function visit(l,back=null){const spec=C.recognize(l?.parts);if(!spec)return false;open(C.encode(spec),back);return true}
 return {open,calls,visit}
}
