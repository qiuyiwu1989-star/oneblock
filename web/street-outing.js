'use strict'
function streetOuting({btn,show,hide,cleanup,read,store,game,where,peers,player,notice,stamp,esc,icon,shelf,guide,money,blocked,lots,inspect}){
 const O=StreetOutingCore,A=StreetAPI,people=StreetFair.makers,$=s=>document.querySelector(s)
 const key='neighbours-v1',button=$('#outingLive')
 function restore(){
  const v=read(key,{history:[]})
  try{
   if(!Array.isArray(v.history))throw Error()
   if(v.trip){
    O.validate(v.trip.plan)
    if(!Array.isArray(v.trip.done)||!Number.isInteger(v.trip.host)||!people[v.trip.host])throw Error()
   }
   return v
  }catch{return {history:[]}}
 }
 const state=restore()
 let host=state.trip?.host??0,plan=null,wish='',sequence=0,ready=false,version=0,source='',set=0,guest=null,mode='resident',work=null,busy=false,tab='start'
 const m=()=>people[host]
 const portrait=i=>'<img alt="'+people[i].name+'" src="'+game.preview({...PhotoEngine.defaults,...people[i].avatar},true)+'">'
 const activity=(p,i)=>O.byName(i?p.second:p.first)
 const complete=()=>state.trip?.done.every(Boolean)
 const archive=()=>state.history.filter(x=>x.host===host)
 const count=()=>archive().length
 function update(){
  const t=state.trip
  button.hidden=!t
  $('#mission').classList.toggle('outBusy',!!t)
  if(t)button.innerHTML=icon(complete()?'package-check':'users')+'<span>'+people[t.host].name+' · '+(complete()?'领合影':'同行 '+t.done.filter(Boolean).length+' / 2')+'</span>'
  button.classList.toggle('win',!!complete())
  game.outing.invite(t?.host)
 }
 function save(){
  const ok=store(key,state)
  if(!ok)Object.assign(state,{trip:null,history:[]},restore())
  update()
  return ok
 }
 function mark(k){
  const t=O.progress(state.trip,k,Date.now())
  if(t!==state.trip){
   state.trip=t
   if(save()){
    game.helper.celebrate(player.x)
    button.classList.remove('newStep')
    requestAnimationFrame(()=>button.classList.add('newStep'))
   }
  }
 }
 function panel(id,title,body,foot,large=true){
  show(title,'<div class="ou">'+body+'</div>',foot,large)
  const mark=++sequence
  tab=id
  $('#pop').classList.add('ouPanel')
  cleanup(()=>{sequence++;busy=false})
  return mark
 }
 function faces(){
  return '<div class="ouCast">'+people.map((m,i)=>btn('outMeet:'+i,portrait(i)+'<span><b>'+m.name+'</b><small>'+m.trade+'</small></span>','','','aria-pressed="'+(host===i)+'"')).join('')+'</div>'
 }
 function talk(message,from=''){
  return '<div class="ouLine">'+portrait(host)+'<div><b>'+m().name+(from?'　·　'+esc(from):'')+'</b><p>'+esc(message)+'</p></div></div>'
 }
 function open(index){
  if(blocked())return
  let i=index===undefined?(state.trip?.host??host):+index
  if(!Number.isInteger(i)||!people[i])i=0
  if(i!==host){wish='';version=0;plan=null}
  host=i
  if(state.trip?.host===host)return progress()
  if(state.trip){
   return panel('busy','遇见'+m().name,talk('我今天在这里等参加灯会的朋友。你先和'+people[state.trip.host].name+'玩，等下再来找我。')+'<p>可以帮忙画灯，也可以查看现在的同行目标。</p>',
    btn('resident:'+i,'灯会委托','lantern')+btn('outLive','当前同行','users','sun'),false)
  }
  setup()
 }
 function setup(){
  const n=count()
  const last=archive()[0]
  const msg=last?'还记得上次的「'+last.title+'」吗？我们去了两站。这次你想怎么玩？':[
   '我是桃桃，给花园浇水是我的拿手活。今天想一起做点什么？',
   '你好呀，灯塔还没到换岗的时候。我可以带你看海，也可以陪你造一辆车。',
   '今天我随身带了一张空白星图。我们一起去找两件值得记录的小事吧。'
  ][host]
  const id=panel('start','街坊同行',faces()+talk(msg,(n?'已同行 '+n+' 次':'初次见面'))+
   '<label>今天想做什么<input id="outWish" maxlength="160" value="'+esc(wish)+'" autocomplete="off" placeholder="比如，想换一身衣服，领只小猫去看日出"></label>'+
   '<div class="ouHints">'+['换装后领一只小猫','在海边开车、造船','一起种花，再搭桥'].map((s,i)=>btn('outIdea:'+i,s,'','small')).join('')+'</div>'+
   '<div class="ouSmall">'+btn('resident:'+host,'灯会委托','lantern')+btn('outMemories','同行手账 '+state.history.length,'book-open')+btn('outFriends','真人合影','users')+'</div>'+
   '<p id="ouHint">选两项真实玩法，完成后能把双人相框拼回家。同行仅对你可见，进度留在本机。</p>',
   btn('outQuick','快速安排','flag')+btn('outPlan','本机 AI 安排','spark','sun','disabled'))
  $('#outWish').oninput=e=>{wish=e.target.value}
  ready=false
  if(A.selfId)A.writer().then(r=>{
   if(id!==sequence||!r.ready)return
   ready=true;$('[data-do=outPlan]').disabled=false
   $('#ouHint').textContent='完成两项玩法，收获双人积木相框。本机 AI 会参考和这位街坊完成过的活动名。心愿只用于当次生成。'
  }).catch(()=>{})
 }
 async function suggest(ai){
  if(busy||ai&&!ready)return
  const text=wish.trim()
  if(!ai){
   plan=O.adapt(O.recipe(host,version++),text);source='本地安排'
   return preview()
  }
  const id=panel('thinking',m().name+'正在想路线',talk('给我一点时间，来定今天的两站吧。','本机 AI')+'<p>只会提供建议，出发前可以更换活动。</p>',btn('outStart','返回','chevron-left'),false)
  busy=true
  try{
   const memory=archive().slice(0,2).flatMap(s=>s.activities)
   const result=await A.outing(text||'想安排一趟你最喜欢的同行旅程。',host,memory)
   if(id!==sequence)return
   source=result.source;plan=O.adapt(result.plan,text)
   preview()
  }catch(e){if(id===sequence){setup();notice(e.message)}}
  finally{if(id===sequence)busy=false}
 }
 function options(i){
  const a=activity(plan,i)
  return '<label><span>'+['第一站','第二站'][i]+'</span><select id="ouGoal'+i+'">'+O.objectives.map(v=>'<option '+(v.name===a.name?'selected':'')+'>'+v.name+'</option>').join('')+'</select><small>'+a.note+'</small></label>'
 }
 function thumb(avatar,i){return '<img src="'+game.preview(O.gift(player.avatar,avatar,i).parts)+'" alt="双人积木合影">'}
 function preview(){
  panel('preview',plan.title,talk(plan.greeting,source)+'<div class="ouRoute"><div class="ouChoice">'+options(0)+options(1)+'</div>'+
    '<div class="ouPrize">'+thumb(m().avatar,O.sets.indexOf(plan.theme))+'<b>同行纪念 · '+plan.theme+'</b></div></div>'+
    '<p>确认后，'+m().name+'会陪你逛街。完成顺序不限，点街上的同行进度可随时回来。街坊只出现在你自己的画面里，同行不需要下单。</p>',
    btn('outStart','换个愿望','chevron-left')+btn('outQuick','另一条路线','rotate-cw')+btn('outGo','一起出发','users','sun'))
  for(const i of [0,1])$('#ouGoal'+i).onchange=e=>{
   const k=i?'second':'first',other=i?'first':'second',name=e.target.value
   if(name===plan[other])plan[other]=plan[k]
   plan[k]=name;source='自己调整';preview()
  }
 }
 function accept(){
  if(state.trip)return progress()
  state.trip={host,plan:O.validate(plan),done:[null,null],started:Date.now(),source}
  if(!save())return
  plan=null;wish=''
  hide();game.reset()
  notice(m().name+'跟上来了。点左上角的同行进度，或按 L 看今天的两站。')
 }
 function progress(){
  const trip=state.trip
  if(!trip)return setup()
  host=trip.host
  const p=trip.plan,n=trip.done.filter(Boolean).length
  const text=n===2?p.closing:n?p.middle:p.greeting
  const buttons=trip.done.map((t,i)=>{
   const a=activity(p,i)
   return btn(a.action,'<div><b>'+a.name+'</b><small>'+a.note+'</small></div>'+icon(t?'circle-check':'chevron-right'),a.icon,t?'done':'')
  }).join('')
  panel('live',p.title,talk(text,'同行 '+n+' / 2')+'<div class="ouGoals">'+buttons+'</div>'+
   '<p>跟随人仔只在本机出现。进度会保留到下次打开，完成两个目标就可以选择合影背景。</p>',
   btn('outCancel','结束同行')+btn('resident:'+host,'灯会','lantern')+
   (complete()?btn('outGift','取纪念相框','package-open','sun'):btn('close','继续逛街','arrow-right','sun')))
 }
 function cancel(){
  panel('cancel','现在结束同行？','<p>这一次的进度将会清除，已有作品和以前的纪念相框会保留。</p>',
   btn('outLive','继续同行','chevron-left')+btn('outStop','结束这次同行','x'),false)
 }
 function frames() {
  game.stop()
  const card=mode==='friend'?guest:people[state.trip.host]
  const a=card.avatar
  work=O.gift(player.avatar,a,set)
  const price=money(A.estimate(work.parts).unit_cents)
  panel('gift',mode==='friend'?'和朋友同框':'把这段旅程拼回家',
   '<div class="ouRoute ouFrame"><div id="ouViewer"><canvas></canvas></div><div><small>你和'+esc(card.name)+'</small><h2>'+work.name+'</h2>'+
   '<b>'+work.parts.length+' 件　·　演示估价 '+price+'</b><div class="ouThemes">'+O.sets.map((s,i)=>btn('outFrame:'+i,s,'','','aria-pressed="'+(set===i)+'"')).join('')+'</div>'+
   '<p>两位人仔按当前造型缩小。相框、风景和底座都在图纸里。'+(mode==='friend'?'造型来自本街共享的人仔配色，不含原照片或姓名。公开作品前，请征得朋友同意。':'收下图纸后完成这次同行。')+'</p></div></div>',
   btn(mode==='friend'?'outFriends':'outLive','返回','chevron-left')+btn('outFollow','3D 跟拼','boxes')+btn('outKeep','收藏相框','shelf','sun'))
  const viewer=kitViewer($('#ouViewer'))
  viewer.update({check:B.check(work.parts),ranges:[work.parts]})
  const id=sequence
  cleanup(()=>{viewer.dispose();if(id===sequence){sequence++;busy=false}})
 }
 function keep(){
  if(!shelf.saveWork(work))return
  if(mode==='resident'&&complete()){
   const t=state.trip
   state.history=[{title:t.plan.title,host:t.host,activities:[t.plan.first,t.plan.second],revision:B.revision(work.parts),time:Date.now()},...state.history].slice(0,40)
   state.trip=null
   if(!save())return
   stamp('outing');game.helper.celebrate(player.x)
  }
  shelf.showcase(work,()=>mode==='friend'?friends():memories())
 }
 function memories(){
  panel('book','同行手账','<div class="ouHistory">'+state.history.map((v,i)=>{
   const has=shelf.get(v.revision)
   return btn('outVisit:'+i,portrait(v.host)+'<span><b>'+esc(v.title)+'</b><small>'+people[v.host].name+' · '+esc(v.activities.join(' / '))+'</small></span>'+icon(has?'box':'users'))
  }).join('')+'</div><p>最近 40 次同行的标题和活动保存在这台设备上。点记录可找回作品架里的相框。删除手账不会删除作品。</p>',
  btn('outStart','回到街坊','chevron-left')+(state.history.length?btn('outErase','清空手账','x'):''))
 }
 function friends(){
  const others=peers()
  panel('friends','和朋友同框','<div class="ouHistory">'+others.map(p=>btn('outPair:'+p.id,'<img src="'+game.preview(p.avatar,true)+'"><span><b>'+esc(p.name)+'</b><small>用我们的人仔造一只双人相框</small></span>'+icon('chevron-right'))).join('')+'</div>'+
   '<p>'+(others.length?'点一位在线的朋友。':'邀请朋友加入这条街，就可以一起制作双人积木合影。')+' 只使用游戏里共享的造型，图纸保存在自己设备上。</p>',
   btn('outOpen','回街坊','chevron-left')+btn('outFriends','刷新','rotate-cw')+btn('invite','邀请好友','users','sun'),false)
 }
 const calls={outOpen:()=>open(),outLive:progress,outMeet:i=>open(+i),outStart:setup,outIdea:i=>{wish=['换一身衣服，再去领一只小猫看日出','想在海边开车，也一起造船','一起种花，然后去云端搭桥吧'][+i];$('#outWish').value=wish},
  outQuick:()=>suggest(false),outPlan:()=>suggest(true),outGo:accept,outCancel:cancel,outStop:()=>{state.trip=null;if(save())setup()},
  outGift:()=>{if(complete()){set=O.sets.indexOf(state.trip.plan.theme);mode='resident';frames()}},outFrame:i=>{set=+i;frames()},outKeep:keep,outFollow:()=>guide(work,frames),outMemories:memories,
  outVisit:i=>{const w=shelf.get(state.history[+i].revision);if(w)shelf.showcase(w,memories);else notice('作品架里已经没有这份图纸了。')},
  outFriends:friends,outPair:id=>{guest=peers().find(p=>p.id===id);if(!guest)return friends();set=0;mode='friend';frames()},
  outErase:()=>panel('erase','清空本机手账？','<p>已收藏的相框不会删除，街坊也不再参考以前的活动。</p>',btn('outMemories','取消')+btn('outClear','确认清空','x'),false),
  outClear:()=>{state.history=[];if(save())memories()},
  discoverDesign:()=>{const p=game.near().parts.length>1?game.near():lots.find(l=>l.parts.length>1);if(p)shelf.showcase(p,progress);else shelf.open()}}
 update()
 return {calls,open,mark}
}
