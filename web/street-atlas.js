'use strict'
function streetAtlas({where,show,btn,hide,read,store,cleanup,lots,icon,esc,text,shelf,travel,blocked,stamp,roads,notice}){
 const W=StreetWorld,A=StreetAPI,C=PocketAtlas,$=s=>document.querySelector(s)
 const actions={visit:'随便逛逛',tower:'一起盖塔',expo:'逛展览',fair:'放花灯',garden:'照顾花圃',build:'一起盖房'}
 const scope=()=>A.worldId||'solo'
 const prefix=()=>'islands:v1:'+scope()
 let map,here,item,seen={},pins=[],book=[],lights=[],active='info',selectedAction='visit',busy=false,error='',serial=0
 const street=id=>{const a=W.parse(id);return a&&W.region(a.x,a.z)}
 const nearby=(a,dx,dz)=>W.legal(a.x+dx,a.z+dz)?W.region(a.x+dx,a.z+dz):null
 const lightAt=a=>lights.filter(l=>l.x===a.x&&l.z===a.z)
 const name=a=>lightAt(a)[0]?.street||seen[a.id]?.name||a.name
 function persist(){
  const keep=new Set([...pins,...book])
  seen=Object.fromEntries(Object.entries(seen).filter(([id])=>keep.has(id)))
  return store(prefix(),{seen,pins,book})
 }
 function recall(){
  const prev=read(prefix(),{}),valid=list=>Array.isArray(list)?list.filter(s=>W.parse(s)).slice(0,32):[]
  seen=prev.seen&&typeof prev.seen==='object'?prev.seen:{}
  pins=valid(prev.pins);book=valid(prev.book)
 }
 function checkpoint(){
  if(A.invite()&&!A.selfId)return
  recall()
  const at=where()
  book=[at.id,...book.filter(id=>id!==at.id)].slice(0,32)
  seen[at.id]=C.record(at,lots);persist()
 }
 function label(button,a,selected){
  const t=lightAt(a).length,hereNow=here.id===a.id,fav=pins.includes(a.id)
  button.classList.toggle('current',hereNow);button.classList.toggle('chosen',selected)
  button.classList.toggle('lit',!!t)
  button.title=name(a)+' · '+a.id
  const marker=hereNow?'map-pin':t?'users':fav?'heart':''
  button.innerHTML=(marker?icon(marker):'')+'<span>'+esc(name(a))+'</span>'
  button.setAttribute('aria-pressed',String(selected))
 }
 function open(tab='info',anchor){
  if(blocked())return
  checkpoint();here=where();item=anchor||here
  active=tab;lights=[];error='';busy=false
  const sid=++serial
  show('群岛航图','<div class="amRoot"><div id="amStage"></div>'+
   '<div class="amTop">'+btn('close','<span>回街上</span>','chevron-left','amBack','aria-label="回街上"')+
   '<div><b>群岛航图</b><small>拖动海面，点岛屿停靠</small></div>'+
   '<nav>'+btn('expedition','<span>旅行匣</span>','gift','','title="地标寻星" aria-label="地标寻星"')+btn('amHome','<span>找我</span>','map-pin','','title="回当前位置" aria-label="回当前位置"')+
   btn('amFar','<span>随机远行</span>','orbit','','title="随机目的地" aria-label="随机目的地"')+
   btn('amTable','<span>坐标</span>','scan','','title="坐标与灵感砖" aria-label="坐标与灵感砖"')+'</nav></div>'+
   '<div class="amLenses">'+btn('amZoom:in','＋','','','aria-label="放大"')+btn('amZoom:out','−','','','aria-label="缩小"')+'</div>'+
   '<div class="amHint">滚轮缩放　·　方向键选岛　·　回车出发</div>'+
   '<div class="amPanel"><div id="amTabs"></div><div id="amBody"></div></div></div>','',true)
  $('#pop').classList.add('amDialog')
  panel()
  try{map=streetAtlasScene($('#amStage'),item,{saved:id=>seen[id],label,choose})}
  catch(err){console.warn(err);return roads.calls.beyond()}
  const cancel=e=>{
   if(e.target.closest('input,select,textarea'))return
   const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
   if(delta){
    e.preventDefault();const a=nearby(item,...delta);if(a)choose(a)
   }else if(e.key==='Enter'&&(!e.target.closest('button')||e.target.closest('.amBack'))){
    e.preventDefault();go()
   }
  }
  document.addEventListener('keydown',cancel)
  const timer=A.selfId&&setInterval(()=>{if(!document.hidden&&!busy)beacons('list',sid)},5200)
  cleanup(()=>{serial++;map?.dispose();map=null;clearInterval(timer);document.removeEventListener('keydown',cancel)})
  if(A.selfId)beacons('list',sid)
 }
 function choose(a,tab='info'){
  if(!a)return
  item=a;active=tab;map?.focus(a);panel()
 }
 function panel(){
  if(!$('#amTabs'))return
  $('#amTabs').innerHTML=[['info','岛屿','orbit'],['pins','足迹','heart'],['meet','灯塔'+(lights.length?' '+lights.length:''),'users']].map(([k,t,i])=>btn('amTab:'+k,t,i,active===k?'on':'','aria-pressed="'+(active===k)+'"')).join('')
  const old=$('#amBody').scrollTop
  $('#amBody').innerHTML=active==='meet'?meet():active==='pins'?recent():info()
  $('#amBody').scrollTop=old
  const select=$('#amAction')
  if(select)select.onchange=()=>selectedAction=select.value
 }
 const row=(id,ico,sub)=>{
  const a=street(id)
  if(!a)return ''
  return btn('amSee:'+id,'<i style="background:'+a.hue+'">'+icon(ico)+'</i><span><b>'+esc(name(a))+'</b><small>'+sub+' · '+a.id+'</small></span>'+icon('chevron-right'),'','amRow')
 }
 function recent(){
  return '<h3>我的航标　'+pins.length+' / 24</h3>'+
   (pins.length?pins.map(id=>row(id,'heart',seen[id]?.note?esc(seen[id].note):street(id).title)).join(''):'<p>选一座岛，点心形图标，留下下次来的路标。</p>')+
   '<h3>最近停靠</h3>'+book.map(id=>row(id,id===here.id?'map-pin':'orbit',id===here.id?'我在这里':street(id)?.title)).join('')+
   '<p>收藏和最近 32 条足迹保存在这个浏览器中。</p>'
 }
 const small=(s,n=8)=>esc(Array.from(s).slice(0,n).join(''))
 function info(){
  const a=item,self=a.id===here.id,seenIt=C.valid(seen[a.id]?.row),fav=pins.includes(a.id),s=lightAt(a)[0]
  const desc=self?here.dream:seenIt?'这是你上次到访时留下的街景缩影。':a.dream
  return '<div class="amPlace" style="--sea:'+a.hue+'"><div><small>'+a.title+'　/　'+a.id+'</small><h2>'+esc(name(a))+'</h2></div>'+
   btn('amPin','', 'heart',fav?'amPinned':'','aria-label="'+(fav?'取消收藏':'收藏岛屿')+'" aria-pressed="'+fav+'"')+'</div>'+
   '<p class="amLead">'+(s?'<b>'+esc(s.by)+' 约你'+actions[s.activity]+'</b>':esc(desc))+'</p>'+
   '<div class="amActs">'+btn('amGo',self?'回到这条街':'出发去这里','arrow-right','amPrimary')+
   (seenIt?btn('amKit','掌心岛图纸','boxes','amMint'):btn('amFar','再换一座','orbit','amMint'))+'</div>'+
   '<div class="amDetails"><b>'+icon(seenIt?'camera':'spark')+C.names[a.style]+' · '+(self?'街景缩影':seenIt?'上次到访':'想象图')+'</b>'+
   '<p>'+(seenIt?'用八块地的高度和主色设计一座 16 × 16 小岛，打开图纸可以收藏、跟拼或核对用料。':'地图会先想象一座岛。到访之后，街上真实的建筑主色和高度会留在缩影里。')+'</p></div>'+
   '<div class="amTools">'+btn('amSee:0,0','第一条街','map-pin')+(!self&&Math.hypot(here.x-a.x,here.z-a.z)<=6?btn('fly:'+a.id,'驾驶飞机去','plane'):btn('fly','群岛飞行局','plane'))+'</div>'
 }
 function meet(){
  if(!A.selfId)return '<h3>约朋友一起逛</h3><p>用共建服务打开街区，邀请朋友进入同一世界，就能在这里相约。</p>'+btn('invite','邀请好友','users','amMint')
  const mine=lights.find(l=>l.mine)
  return '<h3>在「'+small(here.name)+'」等人</h3>'+
   (mine?'<div class="amActs"><b>'+actions[mine.activity]+' · 约 '+Math.ceil(mine.seconds/60)+' 分钟</b>'+btn('amSignal:off','熄灯','moon','amMint',busy?'disabled':'')+'</div>':
   '<div class="amActs"><select id="amAction" aria-label="约定的活动">'+Object.entries(actions).map(([v,w])=>'<option value="'+v+'" '+(v===selectedAction?'selected':'')+'>'+w+'</option>').join('')+'</select>'+btn('amSignal:light','点亮灯塔','sun','amPrimary',busy?'disabled':'')+'</div>')+
   '<p>点亮后，同一邀请世界的朋友能看到昵称、街区坐标和活动。最多 15 分钟，离开这条街会自动熄灭。</p>'+
   '<h3>相约中的街坊</h3>'+(error?'<p role="alert">'+esc(error)+'</p>':'')+
   (lights.filter(l=>!l.mine).map(l=>row(l.x+','+l.z,'users',small(l.by)+' · '+actions[l.activity])).join('')||
   '<p>暂时没有人在其他地方点灯。你可以先亮灯，再把街区邀请交给朋友。</p>')+
   '<div class="amTools">'+btn('invite','邀请朋友','users')+btn('amSignal:list','刷新','orbit')+'</div>'
 }
 async function beacons(op,sid=serial){
  if(busy||!A.selfId||!map||sid!==serial)return
  busy=true
  if(op!=='list')panel()
  const group=()=>JSON.stringify(lights.map(({seconds,...q})=>q))
  const old=group(),prev=error
  try{
   const r=await A.beacon(op,selectedAction)
   if(sid!==serial)return
   lights=r.lights;error=''
  }catch(e){if(sid===serial)error=e.message}
  finally{
   if(sid===serial){
    busy=false
    if(op!=='list'||prev!==error||old!==group()||active==='meet'&&lights.length){
     map?.labels()
     if(active==='meet'&&document.activeElement!==$('#amAction')||active!=='meet'&&old!==group())panel()
    }
   }
  }
 }
 function pin(){
  const id=item.id
  if(pins.includes(id))pins=pins.filter(k=>k!==id)
  else{
   if(pins.length>=24){active='pins';panel();$('#amBody').insertAdjacentHTML('afterbegin','<p>已收藏 24 座岛。先点开一座，取消它的心形收藏。</p>');return}
   pins.unshift(id)
  }
  persist();map.labels();panel()
 }
 async function go(){
  if(here.id===item.id)return hide()
  const target=item,meetup=lightAt(target)[0]
  if(await travel(target)&&meetup)notice('抵达 '+target.name+' · '+meetup.by+' 约你'+actions[meetup.activity]+'，按 Q 打开手册')
 }
 function kit(){
  const a=item
  if(!C.valid(seen[a.id]?.row))return
  const work=C.postcard(a,seen[a.id])
  stamp('atlas')
  shelf.showcase(work,()=>open('info',a))
 }
 const far=()=>Math.floor(Math.random()*200001)-100000
 return {open,checkpoint,calls:{
  beyond:()=>open(),amOpen:()=>open(),amMeet:()=>open('meet'),amHome:()=>choose(here),amSee:id=>choose(street(id)),
  amFar:()=>choose(W.region(far(),far())),amZoom:d=>map?.zoom(d==='in'?1.25:.8),amKit:kit,amPin:pin,
  amSignal:op=>beacons(op),amTab:key=>{active=key;panel();$('#amBody').scrollTop=0},amGo:go,amTable:roads.calls.beyond
 }}
}
