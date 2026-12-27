// Neighbourhood post office. UI is scoped to the current street and modal lifecycle.
;(function(){
'use strict'
const P=window.StreetPost,A=window.StreetAPI
const glyph={heart:'❤️',sprout:'🌱',star:'⭐',wave:'👋',spark:'💡',build:'🧱',cheer:'🎉',wait:'⏳'}
const random=(n=12)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('')
const $=selector=>document.querySelector(selector)
const prettyTime=v=>{
 const d=new Date(v),two=n=>String(n).padStart(2,'0')
 return (d.getMonth()+1)+' 月 '+d.getDate()+' 日 '+two(d.getHours())+':'+two(d.getMinutes())
}
const hex=c=>window.LIB.e.colors[c].hex
const mailbox='<svg class="postMailbox" viewBox="0 0 158 112" fill="none" aria-hidden="true">'+
 '<path d="M-2 87C46 70 49 35 17 42S28 88 68 35L92 7" stroke="#428c91" stroke-width="2.4" stroke-dasharray="5 5"/>'+
 '<ellipse cx="93" cy="104" rx="53" ry="7" fill="#184744" opacity=".16"/>'+
 '<path d="M71 63H96V104H71" fill="#6d3726"/><path d="M71 63H86V105H71" fill="#bc7650"/>'+
 '<path d="M36 76L35 48Q35 20 65 20H108Q135 20 135 50V76Z" fill="#df4430"/>'+
 '<path d="M41 76V48Q41 27 59 27Q77 27 77 48V76Z" fill="#772335"/>'+
 '<path d="M41 59V48Q41 27 59 27Q77 27 77 48V59Z" fill="#a02c2e"/>'+
 '<path d="M39 69H80V77H39Z" fill="#ffac37"/>'+
 '<path d="M40 77H81L75 86H27L23 80L40 77Z" fill="#ab2f38"/><path d="M39 75H80L67 81H23Z" fill="#fd7052"/>'+
 '<path d="M94 52H103V3H94Z" fill="#632e37"/><path d="M96 3H123V18H96Z" fill="#fdb934"/><circle cx="98" cy="52" r="8" fill="#93263c"/><circle cx="98" cy="52" r="4" fill="#ffe8a6"/>'+
 '<g transform="rotate(12 40 57)"><rect x="18" y="47" width="47" height="29" rx="3" fill="#fffaf1"/><path d="M19 49L41 65L64 49M21 74L34 61M62 74L49 61" stroke="#d6af82" stroke-width="2"/></g>'+
 '<path d="M139 45L143 56 153 60 143 64 139 74 135 64 125 60 135 56Z" fill="#ffef9f"/></svg>'

function streetSocial({stamp:award,show,hide,notice,btn,esc,icon,read,store,game,player,lots,where,peers,plant,invite,
 download,cleanup,blocked,saveWork,guide,add}){
 const desk=P.createDesk(B)
 const identities=new Map()
 const online=()=>!!A.selfId
 const scope=()=>[A.roomId||'local',A.selfId||'',where().id].join('|')
 let epoch=0,view=0,pending=-1,unread=0,timer,failures=0,anonymous=false,version=0
 let box,card,draft,slots,tab='street',page=0
 function identity(){
  const key='post:address:'+A.roomId
  if(identities.has(key))return identities.get(key)
  let value=read(key)
  if(typeof value!=='string'||!/^[a-f0-9]{48}$/.test(value)){
   value=random(24)
   anonymous=!store(key,value)
  }
  identities.set(key,value)
  return value
 }
 function local(action,payload){
  const key='post:offline:'+where().id
  const record=read(key,{state:P.empty(),files:{}})
  const me={id:'000000000000000000000000',name:player.name}
  return desk.dispatch({
   state:record.state,lots,me,action,payload,nonce:random,
   // A local retry uses the draft identity, isolated from every shared street.
   fingerprint:payload.requestId,load:id=>record.files[id],
   commit(state,{add,remove}){
    const files={...record.files}
    if(add)files[add.id]=add.parts
    if(remove)delete files[remove]
    if(!store(key,{state,files}))throw Error('本机空间不足，信件没有保存。请先导出旧图纸。')
   }
  })
 }
 async function request(action,payload={}){
  if(online())return A.social(action,{profile:identity(),...payload})
  if(A.available&&A.invite())throw Error('还没有连接到邀请的街区，请先重连。')
  return local(action,payload)
 }
 function badge(n){
  unread=n
  for(const tag of document.querySelectorAll('[data-post-count]')){
   tag.hidden=!n;tag.textContent=n>99?'99+':n||''
   tag.parentElement?.setAttribute('aria-label',n?'街坊邮局，'+n+' 封未读':'街坊邮局')
  }
 }
 function panel(title,body,foot='',large=true){
  show(title,'<section id="postDesk">'+body+'</section>',foot,large)
  view++
  cleanup(()=>{view++})
 }
 function current(marker,room){
  return marker===view&&scope()===room&&!!$('#postDesk')
 }
 async function perform(action,payload,done){
  if(pending===view)return
  const marker=view,room=scope(),el=$('#postDesk')
  if(!el)return
  pending=marker
  el.setAttribute('aria-busy','true')
  try{
   const result=await request(action,payload)
   if(!current(marker,room))return
   if(typeof result.unread==='number'){version++;badge(result.unread)}
   pending=-1
   done(result)
  }catch(e){
   if(!current(marker,room))return
   if($('#postBusy'))panel('街坊邮局','<div class="postEmpty">'+mailbox+'<h3>邮车暂时没来</h3><p>重连后可以继续取信。</p></div>',btn('postOffice','再试一次','rotate-cw','primary'),false)
   notice(e.message)
  }finally{
   el.removeAttribute('aria-busy')
   if(pending===marker)pending=-1
  }
 }
 function loading(){
  panel('街坊邮局','<div id="postBusy" role="status">'+mailbox+'正在取信…</div>','',false)
 }
 // Polling never changes the active dialog, steals focus or replaces typed text.
 async function poll(){
  const generation=epoch,room=scope(),delayStart=Date.now(),atVersion=version
  if(!online()||document.hidden)return
  try{
   const result=await request('poll')
   if(generation!==epoch||room!==scope())return
   if(version===atVersion){
    if(result.unread>unread&&!$('#pop')?.open&&!blocked?.())notice('街坊邮局 · 收到新的来信或回应')
    if(result.unread!==unread)badge(result.unread)
    if($('#postFresh')&&box&&result.stamp!==box.stamp)$('#postFresh').hidden=false
   }
   const elapsed=Date.now()-delayStart
   for(const {session,room:place,icon,ttl} of result.cheers||[]){
    // A busy renderer can resume the fetch callback after its remaining
    // server time. Let a fresh gesture stay readable for at least a beat.
    if((player.room||'')===place&&elapsed<6500&&ttl>0)
     bubble(session,icon,Math.max(1650,ttl-Math.min(700,elapsed)))
   }
   failures=0
  }catch{failures++}
  finally{
   if(generation===epoch&&!document.hidden&&online()){
    const delay=failures?Math.min(15000,1500*2**failures):peers().length?Math.max(400,1000-(Date.now()-delayStart)):3200
    timer=setTimeout(poll,delay)
   }
  }
 }
 function arrive(){
  epoch++;view++;pending=-1
  box=card=draft=slots=null;anonymous=false
  tab='street';page=0;failures=0
  clearTimeout(timer);clearBubbles();badge(0)
  if(online())timer=setTimeout(poll,120)
 }
 document.addEventListener('visibilitychange',()=>{
  clearTimeout(timer);epoch++;clearBubbles()
  if(!document.hidden&&online())timer=setTimeout(poll,100)
 })
 const bubbles=new Map()
 let lastFrame=null
 function clearBubbles(){
  for(const item of bubbles.values())item.el.remove()
  bubbles.clear()
 }
 function bubble(key,value,ttl){
  if(!(ttl>0)||!Object.hasOwn(P.gestures,value))return
  const live=bubbles.get(key)
  if(live?.value===value&&(live.expires>Date.now()+ttl-300||ttl<=1650))return
  if(live)live.el.remove()
  const el=document.createElement('div')
  el.className='postBubble'+(key==='self'?' postBubbleSelf':'')
  el.setAttribute('role','status')
  el.textContent=glyph[value]+' '+P.gestures[value]
  el.hidden=true
  document.body.append(el)
  bubbles.set(key,{el,value,expires:Date.now()+ttl,room:player.room||''})
  game.gesture?.(key,value)
  if(lastFrame)tick(lastFrame)
 }
 function tick(frame){
  lastFrame=frame
  if(!bubbles.size)return
  const {labels,project,editing}=frame
  for(const [key,item] of bubbles){
   const {el,expires,room}=item
   if(expires<=Date.now()||(player.room||'')!==room){el.remove();bubbles.delete(key);continue}
   const pt=key==='self'?project?.(player.x,player.y+6.6,player.z):labels.find(label=>label.id===key)
   el.hidden=!!editing||!pt?.visible
   if(!el.hidden){
    el.style.left=Math.max(62,Math.min(innerWidth-62,pt.x))+'px'
    el.style.top=Math.max(key==='self'?56:82,pt.y)+'px'
   }
  }
 }
 function emote(){
  const action={wave:'挥挥手',heart:'鞠个躬',spark:'举手',build:'敲两下',cheer:'欢呼',wait:'伸双手'}
  panel('打个招呼','<div class="postEmotes">'+Object.entries(P.gestures).map(([key,label])=>btn('postWave:'+key,'<span aria-hidden="true">'+glyph[key]+'</span>'+label+(game.ambience?.animated?'<small>'+action[key]+'</small>':''))).join('')+
   '</div><p>'+(online()?'同一场景的街坊可以看见。表情停留约 4 秒，不写进存档。':'在本机试试看，联机时还能让附近的朋友看到。')+'</p>',btn('postOffice','打开邮局','mail'),false)
 }
 function wave(value){
  if(!Object.hasOwn(P.gestures,value))return
  function send({ttl}){hide();bubble('self',value,ttl)}
  if(online())perform('cheer',{icon:value},send)
  else send({ttl:4200})
 }
 // A stamp uses the exact front silhouette and palette of the mailed snapshot.
 function stamp(art){
  let blocks='',i=0
  for(let j=0;j<art.length&&j<704;j+=2){
   const width=art.charCodeAt(j)-64,c=B.swatches[art.charCodeAt(j+1)-66]
   if(c!==undefined)blocks+='<rect x="'+(i%16)+'" y="'+Math.floor(i/16)+'" width="'+width+'" height="1" fill="'+hex(c)+'"/>'
   i+=width
  }
  return '<span class="postMark"><svg viewBox="-1 -1 18 '+(Math.ceil(i/16)+2)+'" shape-rendering="crispEdges" aria-hidden="true">'+blocks+'</svg></span>'
 }
 const label=c=>c.kind==='relay'?'第 '+c.turn+' 棒':c.kind==='lot'?'街景':c.kind==='work'?'作品架':'礼物'
 const address=p=>esc(p.name)+' · '+esc(p.id.slice(-4).toUpperCase())
 const preview=parts=>'<img alt="" src="'+esc(game.preview(parts))+'">'
 const reactionText=c=>Object.entries(c.counts).map(([key,n])=>glyph[key]+' '+n).join('　')
 const back=(action='postList')=>btn(action,'返回','chevron-left')
 function manage(next){
  loading()
  perform('list',{},data=>{
   box=data
   next()
  })
 }
 function open(){
  manage(()=>{
   page=0;tab=online()&&box.unread?'inbox':'street';renderBox()
  })
 }
 function list(){manage(renderBox)}
 function changeTab(value){
  if(!['street','inbox','out','people'].includes(value))return
  tab=value;page=0
  list()
 }
 function row(c){
  const by=tab==='out'?(c.to?'给 '+esc(c.to.name):'给整条街'):c.mine?'我':esc(c.from.name)
  const status=c.mine&&c.to&&!c.opened?'等拆信':c.to?'定向':''
  return btn('postOpen:'+c.id,stamp(c.art)+
   '<span><small class="postCut">'+by+(status?' · '+status:'')+' · '+label(c)+'</small>'+
    '<b class="postCut">'+esc(c.name)+'</b>'+
    '<span class="postCut">'+(c.note?esc(c.note):c.size+' 件积木')+'</span>'+
    '<small class="postCut">'+prettyTime(c.created)+'　'+reactionText(c)+'</small></span>'+
    (c.unread?'<i class="postNew">新</i>':''),'','postCard')
 }
 function personRow(p){
  const peer=peers().find(q=>q.id===p.session)
  const spot=peer?(peer.room?lots[peer.room]?.name:'在街上'):'离线可收信'
  return '<div class="postMember"><span class="postInitial">'+esc(Array.from(p.name)[0])+'</span>'+
   '<span><b class="postCut">'+address(p)+'</b><small class="postCut">'+esc(spot)+'</small></span>'+
   (peer?btn('postFind:'+p.id,'去找 TA','map-pin'):'')+btn('postTo:'+p.id,'送礼','mail')+'</div>'
 }
 function emptyList(){
  if(tab==='people')return '<div class="postEmpty"><h3>还没有其他街坊</h3><p>把邀请链接分享给朋友，一起在这条街搭房子。<br>朋友来过邮局后，离线也能收信。</p>'+btn('invite','邀请朋友','users')+'</div>'
  const title=tab==='inbox'?'信箱空空，先寄一封吧':tab==='out'?'还没有寄出的信':online()?'谁来寄第一封信？':'留一件作品给未来的自己'
  const prompt=tab==='inbox'?'朋友的回信和回应都会留在这里。':'送一座灯塔，等下一棒给它换身颜色。'
  return '<div class="postStarter">'+preview(desk.gifts.light.parts)+'<div><h3>'+title+'</h3><p>'+prompt+'</p>'+btn('postGift','挑礼物','mail')+'</div></div>'
 }
 function renderBox(){
  const sent=box.cards.filter(c=>c.mine)
  const inbox=box.cards.filter(c=>c.to?.id===box.me.id||c.unread||c.mine&&Object.keys(c.counts).length||c.parent?.by.id===box.me.id)
   .sort((a,b)=>+b.unread-+a.unread)
  const sets={street:online()?box.cards.filter(c=>!c.to):box.cards,inbox,out:sent,
   people:[...box.people].sort((a,b)=>+!!b.session-+!!a.session)}
  const arr=sets[tab],pageCount=Math.ceil(arr.length/6)
  page=Math.max(0,Math.min(pageCount-1,page))
  const entries=arr.slice(page*6,page*6+6)
  const tabs=online()?'<nav class="postTabs" aria-label="信箱">'+Object.entries({street:'这条街',inbox:'收件',out:'寄出',people:'街坊'}).map(([key,name])=>
    btn('postTab:'+key,name+(key==='inbox'&&box.unread?' <span>'+box.unread+'</span>':''),'','','aria-pressed="'+(key===tab)+'"')).join('')+'</nav>':''
  const more=pageCount>1?'<div class="postPager">'+btn('postPage:-1','','chevron-left','','aria-label="上一页" '+(!page?'disabled':''))+
   '第 '+(page+1)+' / '+pageCount+' 页'+btn('postPage:1','','chevron-right','','aria-label="下一页" '+(page+1>=pageCount?'disabled':''))+'</div>':''
  const me=online()?'我的邮号 '+esc(box.me.id.slice(-4).toUpperCase()):'仅保存在本机'
  const heading=online()?box.unread?'你有 '+box.unread+' 封新消息':'把图纸寄给街坊':'本机集邮册'
  const intro=online()?'送给朋友，或贴在这条街。':'试寄、改色和复刻。联网后有独立信箱。'
  const detail=tab==='people'?'本街出现过的邮号。两人同名时请核对邮号。':tab==='inbox'?'给你的图纸、收到回应的作品和接力消息。':''
  panel('街坊邮局',
   '<header class="postHero"><div><small>'+esc(where().name)+'　·　'+me+'</small><h3>'+heading+'</h3><p>'+intro+'</p></div>'+mailbox+'</header>'+
   (anonymous?'<p class="warnbox">无法保存本机邮号，刷新页面后可能收不到回信。</p>':'')+tabs+
   '<button id="postFresh" data-do="postRefresh" hidden>有新消息，刷新信箱 '+icon('rotate-cw')+'</button>'+
   (detail?'<p>'+detail+'</p>':'')+
   (entries.length?'<div class="'+(tab==='people'?'postMembers':'postCards')+'">'+entries.map(tab==='people'?personRow:row).join('')+'</div>'+more:emptyList())+
   (online()?'<div class="postTools"><small>仅限本街 · 此浏览器的邮号</small>'+btn('postList','刷新','rotate-cw')+btn('postReact','打招呼','smile')+'</div>':''),
   btn('invite',online()?'邀请朋友':'联机说明','users')+btn('postPick','选街景','map')+btn('postGift','寄礼物','mail','primary'))
 }
 function canMove(){
  if(!player.room&&!blocked?.())return true
  notice(player.room?'先走出屋子再来拜访或复刻。':'请先结束当前操作。')
  return false
 }
 function findPeer(id){
  if(!canMove())return
  const peer=peers().find(p=>p.id===box.people.find(q=>q.id===id)?.session)
  if(!peer)return notice('街坊刚刚离开了，你可以给 TA 寄一份礼物。')
  const lot=peer.room?lots[peer.room]:[...lots].sort((a,b)=>Math.abs(peer.x-a.cx)-Math.abs(peer.x-b.cx))[0]
  // Keep both figures visible if a friend is already standing at the door.
  const offset=!peer.room&&Math.abs(peer.x-lot.cx)<3.6?(peer.x<lot.cx?3.6:-3.6):0
  hide();game.teleport(offset?{...lot,cx:lot.cx+offset}:lot)
  notice(peer.room?peer.name+' 在「'+lot.name+'」里，试试进屋拜访。':'来到 '+peer.name+' 附近了。')
 }
 function pick(){
  panel('选一处街景','<p>寄出此刻的积木图纸。以后再改建，信里的版本仍会保留。</p>'+
   '<div class="postGallery">'+lots.filter(l=>l.parts.length>1).map(l=>btn('postLot:'+l.key,preview(l.parts)+'<b class="postCut">'+esc(l.name)+'</b><small>'+l.parts.length+' 件 · 第 '+l.version+' 版</small>')).join('')+
   '</div>'+(!lots.some(l=>l.parts.length>1)?'<p>这里还是空地。先搭一间屋子，或挑一份礼物吧。</p>':''),back()+btn('postGift','挑份礼物','mail'))
 }
 function share(work){
  let parts
  try{parts=P.snapshot(B,work?.parts)}catch(e){notice(e.message);return}
  const key=work.key!=null?String(work.key):null
  const name=Array.from(String(work.name||'我的作品')).slice(0,32).join('')
  const item={kind:key!==null?'lot':'work',parts,name,key,version:work.version,revision:B.revision(parts)}
  manage(()=>compose(item))
 }
 function startLetter(id){
  const gift=desk.gifts.light
  compose({kind:'gift',gift:gift.code,parts:gift.parts,name:gift.name},id)
 }
 function beginRelay(){
  const options=P.palette(B,card.parts)
  if(!options.length)return notice('没有能整组替换的颜色。')
  const to=card.to?(card.mine?card.to.id:card.from.id):''
  const from=options[0].from,tone=options[0].tones[0]
  compose({kind:'relay',name:card.name,options,parent:card.id,from,tone,parts:P.recolor(B,card.parts,from,tone)},to)
 }
 function compose(item,id=''){
  const {kind}=item
  const to=online()?id:box.me.id
  if(to&&to!==box.me.id&&!box.people.some(u=>u.id===to))return notice('请先刷新邮局，确认朋友的邮号。')
  const note=kind==='gift'?desk.gifts[item.gift].note:kind==='relay'?'我给它换了新颜色，下一棒交给你！':''
  draft={...item,to,note}
  renderDraft()
 }
 function giftPicker(){
  return '<div class="postGallery postGifts">'+Object.values(desk.gifts).map(g=>btn('postPickGift:'+g.code,
   preview(g.parts)+'<b>'+esc(g.name)+'</b><small>'+g.parts.length+' 件</small>','','','aria-pressed="'+(g.code===draft.gift)+'"')).join('')+'</div>'
 }
 function paintPicker(){
  const {options,from,tone}=draft,group=options.find(g=>g.from===from)
  return '<div class="postPaint"><div id="postSample">'+preview(draft.parts)+'<b>'+esc(draft.name)+'</b><small>'+group.qty+' 件 '+esc(B.colors[from])+' → '+esc(B.colors[tone])+'</small></div>'+
   '<div><label>换掉哪组颜色<select id="postFrom">'+options.map(g=>'<option value="'+g.from+'" '+(g===group?'selected':'')+'>'+esc(B.colors[g.from])+' · '+g.qty+' 件</option>').join('')+
   '</select></label><div class="postSwatches" aria-label="换成哪种颜色">'+group.tones.map(c=>btn('postTone:'+c,'<i style="background:'+hex(c)+'"></i>','','',
    'title="'+esc(B.colors[c])+'" aria-label="'+esc(B.colors[c])+'" aria-pressed="'+(c===tone)+'"')).join('')+'</div>'+
   '<small>整组替换，保留底板。只显示有对应零件编号的颜色。</small></div></div>'
 }
 function addressField(){
  const {to,kind}=draft
  if(!online())return '<p>收件人是本机的自己，礼物会保留在这条街的集邮册里。</p>'
  const people=[box.me,...box.people]
  const recipient=people.find(p=>p.id===to)
  if(kind==='relay')return '<p class="note">第 '+(card.turn+1)+' 棒 · '+(recipient?'仅寄给 '+address(recipient):'原信来自 '+address(card.from)+'，接力会贴在这条街上')+'。</p>'
  return '<label>寄给<select id="postAddress"><option value="">这条街的所有人</option>'+people.map(p=>
   '<option value="'+p.id+'" '+(p.id===to?'selected':'')+'>'+(p===box.me?'我自己':address(p)+(p.session?' · 在线':' · 离线'))+'</option>').join('')+
   '</select></label><small id="postAudience"></small>'
 }
 function audience(){
  const hint=$('#postAudience'),action=$('[data-do="postSend"] .postSendLabel')
  if(hint)hint.textContent=draft.to===box.me.id?'这封信只会显示在自己的信箱。':draft.to?'这封信只显示在双方信箱。收件人可以保存、复刻和转送图纸。':'整条街都能看见、保存和接力改色。'+(box.people.length?'':'邀请朋友或等他们上线后，可指定收件人。')
  if(action)action.textContent=!online()?'存入集邮册':draft.to?'寄出信件':'贴到这条街'
 }
 function renderDraft(){
  const {kind,parts,name}=draft
  const body=kind==='gift'?giftPicker():kind==='relay'?paintPicker():
   '<div class="postMini">'+preview(parts)+'<div><h3>'+esc(name)+'</h3><p>'+parts.length+' 件 · '+(kind==='lot'?'第 '+draft.version+' 版，附原址':'作品图纸')+'</p></div></div>'
  panel(kind==='relay'?'换色接力':kind==='gift'?'寄一份可拼的礼物':'寄作品明信片',
   '<div class="postDraft">'+body+addressField()+
   '<label>写句话 <small id="postLength"></small><textarea id="postNote" rows="2" maxlength="100" placeholder="请别写地址、电话等私人信息">'+esc(draft.note)+'</textarea></label>'+
   '<small>寄出的是积木图纸。不会付款或寄送实物。</small></div>',
   back(kind==='relay'?'postBack':'postList')+btn('postSend','<span class="postSendLabel">寄出</span>','mail','primary'))
  const input=$('#postNote')
  input.oninput=()=>{draft.note=input.value;$('#postLength').textContent=input.value.length+' / 100'}
  input.oninput()
  if($('#postAddress'))$('#postAddress').onchange=e=>{draft.to=e.target.value;audience()}
  if($('#postFrom'))$('#postFrom').onchange=e=>{
   const from=Number(e.target.value)
   paint(from,draft.options.find(g=>g.from===from).tones[0])
  }
  audience()
 }
 function chooseGift(key){
  const gift=desk.gifts[key]
  if(!gift)return
  if(draft.note===desk.gifts[draft.gift].note)draft.note=gift.note
  Object.assign(draft,{name:gift.name,parts:gift.parts,gift:key})
  renderDraft()
 }
 function paint(from,tone){
  const parts=P.recolor(B,card.parts,from,tone)
  Object.assign(draft,{parts,from,tone})
  renderDraft()
 }
 function send(){
  const {kind,to,name,note,parts,key,version,revision,gift,from,tone,parent}=draft
  const fields=kind==='lot'?{key,version,revision}:kind==='work'?{name,parts}:kind==='gift'?{gift}:{parent,from,tone}
  const payload={kind,to,note,...fields}
  const fingerprint=JSON.stringify(payload)
  if(draft.fingerprint!==fingerprint){draft.fingerprint=fingerprint;draft.requestId=random()}
  perform('send',{...payload,requestId:draft.requestId},({id})=>{
   award?.('post');tab=online()?'out':'street';page=0
   readCard(id,online()?to===box.me.id?'已寄到自己的信箱。':to?'信件已寄到对方的信箱。':'作品已贴在这条街。':'已存入这条街的本机集邮册。')
  })
 }
 function readCard(id,info=''){
  loading()
  perform('open',{id},result=>{
   card=result.card
   renderCard(info)
  })
 }
 const work=()=>({name:card.name,parts:card.parts,source:'街坊邮局'})
 function shelf(){
  if(saveWork(work())){
   const button=$('[data-do="postSave"]')
   button.disabled=true
   button.innerHTML=icon('check')+'已在作品架'
   const flash=$('#postStatus')
   flash.hidden=false;flash.textContent='已收进本机作品架，在其他街区也能复刻。'
  }
 }
 function reactions(){
  if(card.mine&&!card.reactions.length)return ''
  const options=card.mine?'':Object.entries(P.feelings).map(([key,name])=>
   btn('postFeel:'+key,glyph[key]+' '+name+(card.counts[key]?' '+card.counts[key]:''),'','','aria-pressed="'+(card.feeling===key)+'"')).join('')
  const record=card.reactions.map(r=>glyph[r.icon]+' '+esc(r.by.name)).join('　')
  return '<div class="postReacts">'+options+'</div>'+(record?'<small class="postByline">'+record+'</small>':'')
 }
 function handoff(){
  const link=card.parent
  if(!link&&!card.children.length)return ''
  return '<section class="postLineage"><b>换色接力 · 第 '+card.turn+' 棒</b>'+
   (link?'<p>从 '+address(link.by)+' 手里接过来，把'+esc(B.colors[link.from])+'换成了'+esc(B.colors[link.tone])+'。'+
    (card.hasParent?btn('postOpen:'+link.id,'看上一棒','chevron-left'):'')+'</p>':'')+
   (card.children.length?'<div>'+card.children.map(c=>btn('postOpen:'+c.id,stamp(c.art)+'<span class="postCut">'+esc(c.from.name)+' · '+esc(B.colors[c.parent.tone])+'</span>')).join('')+'</div>':'')+'</section>'
 }
 function renderCard(info=''){
  const current=card.lot&&lots[card.lot.key]
  const changed=current&&(current.version!==card.lot.version||B.revision(current.parts)!==card.revision)
  const addressLine=card.to?address(card.to):'这条街的所有人'
  const origin=current?'<div class="postOrigin"><span>'+(changed?'原址已改建，信内保留第 '+card.lot.version+' 版。':'原址仍是这一版。')+'</span>'+btn('postVisit','去原址','map-pin')+'</div>':''
  const message=online()?'寄给 '+addressLine:'本机集邮册'
  const delivered=online()&&card.mine&&card.to?(card.opened?' · 已拆信':' · 待拆信'):''
  const canReply=online()&&!card.mine
  const caption=card.note?'<p class="postLetter">'+esc(card.note)+'</p>':''
  panel(online()?'拆开明信片':'作品明信片',
   '<div id="postStatus" role="status" '+(info?'':'hidden')+'>'+esc(info)+'</div>'+
   '<article class="postSheet"><div class="postPicture">'+preview(card.parts)+'<small>'+card.size+' 件 · '+label(card)+'</small></div>'+
    '<div><small>'+message+delivered+'</small><h3>'+esc(card.name)+'</h3>'+caption+
     '<small>来自 '+address(card.from)+'<br>'+prettyTime(card.created)+'</small></div>'+stamp(card.art)+'</article>'+
   reactions()+origin+
   '<div class="postActions">'+btn('postSave','收入作品架','shelf')+btn('postPlant','复刻到空地','map-pin')+
    (add?btn('postBag','加入材料篮','shopping-bag'):'')+btn('postDownload','下载图纸','download')+
    (canReply?btn('postReply','寄份回礼','mail'):'')+(card.mine?btn('postRemove',online()?'撤回':'删除','trash-2'):'')+
   '</div>'+handoff()+
   '<p class="postHint">换色接力会保留这份原图，另寄一份新配色。图纸不含实物。</p>',
   btn('postList',online()?'信箱':'集邮册','chevron-left')+btn('postGuide','3D 跟拼','book-open')+btn('postRelay','换色接力','paint-bucket','primary'))
 }
 function remove(){
  panel(online()?'撤回这封信？':'删除这张明信片？',
   '<div class="postMini">'+preview(card.parts)+'<div><h3>'+esc(card.name)+'</h3><p>'+prettyTime(card.created)+'</p></div></div>'+
   '<p>'+(online()?'撤回后，这张明信片会从大家的信箱消失。':'删除后，这张明信片会从本机集邮册消失。')+'已保存的副本、复刻和接力作品都会保留。</p>',
   btn('postBack','保留')+btn('postConfirm',online()?'确认撤回':'确认删除','trash-2','postDanger'),false)
 }
 function react(icon){
  perform('react',{id:card.id,icon:card.feeling===icon?'':icon},()=>readCard(card.id))
 }
 function shareReply(){
  const owner=card.from.id
  manage(()=>startLetter(owner))
 }
 function visit(){
  if(!canMove())return
  const lot=lots[card.lot.key]
  hide();game.teleport(lot)
  notice(lot.version===card.lot.version?'到达「'+lot.name+'」。':'原址已变，现在这里是「'+lot.name+'」。')
 }
 function selectSlot(){
  if(!canMove())return
  slots=lots.filter(l=>l.parts.length===1).map(({key,version,name,cx})=>({key,version,name,cx}))
  const buttons=slots.map(l=>btn('postPlace:'+l.key,'<span><b>'+esc(l.name)+'</b><small>地块 '+(+l.key+1)+' · '+(l.cx<0?'街西 ':l.cx>0?'街东 ':'中央 ')+Math.abs(l.cx)+'</small></span>放在这里','map-pin')).join('')
  panel('复刻到这条街',
   '<div class="postMini">'+preview(card.parts)+'<div><h3>'+esc(card.name)+'</h3><p>复刻副本 · '+card.size+' 件</p></div></div>'+
   (slots.length?'<p>选一块空地，立即放下这份作品。'+(online()?'这条街上的人都可以看到和改建。':'')+'原图纸仍保留在信里。</p><div class="postSlots">'+buttons+'</div>':
    '<p>本街已经没有空地。可以先收入作品架，再换一条街复刻。</p>')+
   '<div id="postStatus" role="status" hidden></div>',back('postBack')+btn('postSave','收入作品架','shelf'),false)
 }
 async function place(key){
  if(!canMove())return
  const slot=slots.find(s=>s.key===key),lot=lots[key]
  if(!slot||!lot||lot.version!==slot.version||lot.parts.length!==1){
   selectSlot();return notice('这块地刚有改动，请重新选择。')
  }
  const room=scope(),name=card.name,marker=view
  const success=await plant(lot,{key,version:slot.version,name,parts:P.snapshot(B,card.parts)})
  if(scope()!==room)return
  if(success)notice('「'+name+'」已放好。点作品就能改建、看价。')
  else if(view===marker&&lot.version!==slot.version){
   selectSlot();notice('伙伴刚更新了这里，请重新选择。')
  }
 }
 function downloadCard(){
  const doc={...B.pack(0,0,card.parts),name:card.name,module_id:'post_'+card.revision}
  download(doc,card.name)
 }
 function manual(){
  const id=card.id,room=scope()
  guide(work(),()=>{if(scope()===room)readCard(id)})
 }
 const calls={
  postOffice:open,postReact:emote,postWave:wave,sharePost:key=>share(lots[key]),
  postList:list,postRefresh:list,postTab:changeTab,postPage:n=>{page+=Number(n);renderBox()},
  postOpen:readCard,postFind:findPeer,postTo:startLetter,postPick:pick,postLot:key=>share(lots[key]),
  postGift:()=>startLetter(),postPickGift:chooseGift,postSend:send,postReply:shareReply,
  postBack:()=>readCard(card.id),postVisit:visit,postSave:shelf,postBag:()=>add(work()),postGuide:manual,
  postDownload:downloadCard,postPlant:selectSlot,postPlace:place,postFeel:react,postRemove:remove,
  postConfirm:()=>perform('withdraw',{id:card.id},list),postRelay:beginRelay,postTone:tone=>paint(draft.from,+tone)
 }
 return {calls,open,share,arrive,tick,emote,unread:()=>unread}
}
window.streetSocial=streetSocial
})()
