;(function(){
'use strict'
const P=window.StreetPost,E=window.StreetExhibits,A=window.StreetAPI
const nonce=(n=12)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('')
const $=s=>document.querySelector(s)
const current=()=>$('#pop').open
const short=(s,n)=>Array.from(s||'').slice(0,n).join('')
const star='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 1.8 3.28 6.68 7.33 1.07-5.31 5.16 1.25 7.29L12 18.57 5.45 22l1.25-7.29-5.31-5.16 7.33-1.07Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="1.2"/></svg>'

window.streetExpo=function({stamp:award,show,hide,notice,esc,icon,read,store,game,player,lots,where,blocked,shelf,guide,market,social,download}){
 let active=null
 const gallery=E.createGallery(B)
 const button=(action,title,symbol='',cls='',label='')=>'<button class="'+cls+'" data-expo="'+action+'" '+(label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':'')+'>'+(symbol?icon(symbol):'')+title+'</button>'
 const cardPic=model=>'<img alt="" src="'+esc(game.preview(model.parts))+'">'
 const key=()=>[A.selfId,A.roomId,where().id].join('|')
 function local(action,payload){
  const storage='expo:local:'+where().id
  const state=read(storage,E.empty())
  const me={id:'self',name:player.name}
  const signature=s=>B.revision(JSON.parse(s).map(([id,color,x,y,z,r])=>({id,color,x,y,z,r})))
  return gallery.dispatch({state,day:E.dayKey(),me,lots,action,payload,nonce,signature,
   commit(value){if(!store(storage,value))throw Error('本机存储空间不足，无法保存本次操作。')}})
 }
 function open(){
  if(active)return
  if(blocked?.())return notice(player.room?'请先走出屋子，再进展馆。':'请先结束当前操作。')
  if(!A.selfId&&A.available&&A.invite())return notice('邀请的街区还没有连上，请先重连。')
  const connected=!!A.selfId
  let profile
  if(connected){
   const storage='post:address:'+A.roomId
   profile=read(storage)
   if(typeof profile!=='string'||!/^[0-9a-f]{48}$/.test(profile)){
    profile=nonce(24)
    if(!store(storage,profile))return notice('需要本机保存邮号才能投票，请先清理本机存储。')
   }
  }
  hide();game.stop()
  const room=key(),live=()=>active===host&&key()===room
  const host=document.createElement('section')
  active=host
  host.id='expoHall';host.setAttribute('aria-label','穹顶展馆');host.tabIndex=-1
  document.body.classList.add('expo-open')
  document.body.append(host)
  function rpc(action,payload={}){
   return connected?A.expo(action,{profile,...payload}):Promise.resolve(local(action,payload))
  }
  host.innerHTML='<div id="expoView"></div><div id="expoSigns">'+[0,1,2].map(i=>button('slot-'+i,'','','expoLabel')).join('')+'</div><div id="expoGuests"></div>'+
   '<header class="expoHeader"><div class="expoBrand">'+button('leave','','chevron-left','expoBack','回街上')+
   '<span><strong>穹顶展馆</strong><small id="expoAttendance">'+(connected?'正在入场':'本机试展')+'</small></span></div>'+
   '<div class="expoTheme"><small>今日灵感</small><b id="expoTheme">布展中…</b></div>'+
   '<div class="expoRight">'+button('rules','','circle-help','expoHelp','看展指南')+button('publish','我要参展','plus','expoOffer')+'</div></header>'+
   '<div id="expoToast" role="status" hidden></div><button id="expoReconnect" data-expo="retry" hidden>重新连接展馆</button>'+
   '<div id="expoStick" aria-label="拖动行走"><i></i></div>'+
   '<div class="expoBottom"><div id="expoHelp"><span>WASD 走动　·　点展台走近　·　拖动旋转</span><small>点地面走动 · 拖动展品旋转</small></div>'+
   '<div class="expoDock"><div class="expoStep">'+button('prev','','chevron-left','','上一件')+
   '<div id="expoSummary" aria-live="polite"></div>'+button('next','','chevron-right','','下一件')+'</div>'+
   '<div class="expoActions">'+button('vote',star+'<span>投一票</span>','','expoVote')+button('take','看图纸','box','expoTake')+'</div></div></div>'+
   '<div id="expoLoading" role="status">'+star+' 正在布展</div>'
  host.focus({preventScroll:true})
  const modal=()=>current()||!!$('#expoLoading')&&!$('#expoLoading').hidden
  let scene,toast,timeout,sequence=0,stamp='',day='',theme='',items=[],selected=-1,wing=0,loading=0,pending=false,drawn=''
  const models=new Map(),visitorNames=new Map()
  const tags=[...host.querySelectorAll('.expoLabel')]
  const exhibit=()=>items[selected]
  const page=()=>items.slice(wing*3,wing*3+3)
  function message(text,duration=3200){
   const tag=$('#expoToast')
   if(!tag)return
   clearTimeout(toast);tag.textContent=text;tag.hidden=false
   toast=setTimeout(()=>{tag.hidden=true},duration)
  }
  function leave(){
   if(active!==host)return
   clearTimeout(timeout);clearTimeout(toast)
   if(connected&&live())rpc('leave').catch(()=>{})
   active=null
   document.body.classList.remove('expo-open')
   window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp)
   window.removeEventListener('blur',blur)
   scene?.dispose();host.remove()
   game.stop()
  }
  function blur(){scene?.stop()}
  function position(el,pt,margin=42){
   if(!pt.visible||pt.x<margin||pt.x>innerWidth-margin||pt.y<42||pt.y>innerHeight-64){el.hidden=true;return}
   el.hidden=false;el.style.transform='translate(-50%,-100%) translate('+Math.round(pt.x)+'px,'+Math.round(pt.y)+'px)'
  }
  function labels(points,players){
   for(let i=0;i<tags.length;i++)position(tags[i],points[i],65)
   for(const [id,el] of visitorNames)if(!players.has(id)){el.remove();visitorNames.delete(id)}
   for(const [id,pt] of players){
    let el=visitorNames.get(id)
    if(!el){el=document.createElement('span');visitorNames.set(id,el);$('#expoGuests').append(el)}
    if(el.textContent!==pt.name)el.textContent=pt.name
    position(el,pt)
   }
  }
  function render(){
   const item=exhibit()
   if(!item)return
   const arr=page()
   const winner=arr.findIndex(c=>c.star)
   scene.winner(winner)
   for(let i=0;i<3;i++){
    const c=arr[i]
    tags[i].classList.toggle('winner',!!c?.star)
    tags[i].classList.toggle('focus',selected===wing*3+i)
    tags[i].innerHTML=c?(c.star?star+' 今日明星 · ':c.archive?'昨日明星 · ':'')+'<b>'+esc(c.name)+'</b>'+(c.star||c.archive?'':'　'+star)+' '+c.tally:'＋ 空展台'
   }
   $('#expoTheme').textContent=theme
   const vote=$('.expoVote')
   vote.disabled=pending||item.voted||item.archive
   vote.classList.toggle('marked',item.voted||item.archive)
   vote.querySelector('span').textContent=(item.archive?'昨日明星':item.voted?'已投票':'投一票')+' · '+item.tally
   const author=item.mine?'我':item.from
   $('#expoSummary').innerHTML='<small>'+(selected+1)+' / '+items.length+'　·　'+esc(author)+'　·　'+item.size+' 件</small><strong>'+esc(item.name)+'</strong><span>'+esc(item.note||'可以带走图纸，继续搭建。')+'</span>'
  }
  function report(e){
   if(!live())return
   if(current())notice(e.message)
   else message(e.message,5200)
  }
  async function select(next,walk=true,snap=false){
   if(!items.length)return
   selected=(next+items.length)%items.length
   wing=Math.floor(selected/3)
   const arr=page(),signature=day+'|'+arr.map(c=>c.id+'.'+c.revision).join(',')
   const id=++loading
   const missing=arr.filter(c=>!models.has(c.id))
   if(missing.length){
    try{
     $('#expoLoading').hidden=false
     const set=await rpc('fetch',{day,ids:missing.map(c=>c.id)})
     if(!live()||id!==loading||day!==set.day)return
     for(const m of set.models){
      const parts=P.snapshot(B,m.parts)
      if(B.revision(parts)!==m.revision)throw Error('展品版本不匹配，请刷新。')
      models.set(m.id,{...m,parts})
     }
    }catch(e){
     if(!live()||id!==loading)return
     $('#expoReconnect').hidden=false;$('#expoLoading').hidden=true
     stamp='';report(e);return
    }
   }
   if(!live()||id!==loading)return
   if(drawn!==signature){
    for(let i=0;i<3;i++)scene.put(i,arr[i]?models.get(arr[i].id):null)
    drawn=signature
   }
   $('#expoLoading').hidden=true
   scene.focus(selected%3,walk,snap)
   render()
  }
  function choose(slot,walk){
   const i=wing*3+slot
   if(!live()||pending||modal())return
   if(i>=items.length){if(walk)publisher();return}
   select(i,walk)
  }
  async function accept(data,focus){
   if(!live()||!data.exhibits)return
   const entering=!day,newDay=day!==data.day
   if(newDay){models.clear();drawn=''}
   const old=exhibit(),previous=selected
   day=data.day;stamp=data.stamp;items=data.exhibits;theme=data.theme
   let next=items.findIndex(c=>c.id===(focus||old?.id))
   if(next===-1)next=items.findIndex(c=>c.star)
   if(next===-1)next=items.some(c=>c.original)?0:1
   const switchWing=Math.floor(next/3)!==wing
   const changed=next!==previous||newDay
   await select(next,changed,switchWing||newDay)
   if(!live())return
   if(newDay&&!entering)message('新展开始 · '+theme)
   else if(!focus&&old&&old.id===exhibit()?.id&&old.tally<exhibit().tally)scene.celebrate(selected%3)
  }
  async function poll(force=false){
   const version=++sequence
   clearTimeout(timeout)
   if(active!==host)return
   if(!live()){leave();return}
   let delay=connected?2300:12000
   try{
    if(!force&&(document.hidden||pending))return
    const result=await rpc('status',{stamp,pose:{...scene.pose(),wing}})
    if(!live()||version!==sequence||pending)return
    if(connected){
     $('#expoAttendance').textContent=result.attendance+' 人在馆'
     scene.setGuests(result.guests)
     if(result.attendance>1)delay=1050
    }
    $('#expoReconnect').hidden=true
    if(!current()||force)await accept(result)
   }catch(e){
    if(!live())return
    delay=5000
    $('#expoLoading').hidden=true;$('#expoReconnect').hidden=false
    if(force||!stamp)report(e)
   }finally{
    if(live()&&version===sequence)timeout=setTimeout(poll,delay)
   }
  }
  async function change(action,payload){
   if(pending||!day||!live())return
   pending=true;render()
   const origin=$('#pop').firstElementChild
   try{
    const result=await rpc(action,{...payload,day})
    if(!live())return
    if(action!=='vote'&&current()&&origin===$('#pop').firstElementChild)hide()
    await accept(result,result.id)
    if(!live())return
    if(action==='vote'){
     award?.('exhibit')
     if(!result.again)scene.celebrate(selected%3)
     message(result.again?'这件作品今天已经投过了。':exhibit()?.star?'你投给了今天的明星作品！':'这一票，送给「'+exhibit()?.name+'」。')
    }else if(action==='publish'){
     message(result.again?'这份图纸已在展厅，带你去看。':connected?'已公开展出，邀请街坊来看看吧！':'已放上本机展台。')
     if(!result.again)scene.celebrate(selected%3)
    }else message('作品已撤展。')
   }catch(e){
    if(e.code==='EXPO_DAY'||e.code==='NO_EXHIBIT')stamp=''
    report(e)
   }finally{
    pending=false
    if(live()){render();poll()}
   }
  }
  function vote(){
   const c=exhibit()
   if(c&&!c.archive&&!c.voted)change('vote',{id:c.id})
  }
  function dialog(title,body,footer,run,large=false){
   scene.stop()
   show(title,'<section class="expoBody">'+body+'</section>',footer,large)
   const fn=e=>{
    const b=e.target.closest('[data-expo]')
    if(b&&!b.disabled&&live()&&!pending)run(b.dataset.expo)
   }
   $('#pop .expoBody').onclick=fn
   if($('#pop .foot'))$('#pop .foot').onclick=fn
  }
  function rules(){
   dialog('穹顶展馆',
    '<div class="expoCallout">'+star+'<div><strong>今日灵感 · '+esc(theme)+'</strong><p>题目只供参考。街上的建筑和作品架里的图纸都可以展出。</p></div></div>'+
    '<p>点地面走路，点展台走近，拖动旋转模型。键盘可以用 WASD 行走，方向键切换，E 看图纸，空格投票，Esc 离开。</p>'+
    '<p>每个邮号每天对每件作品有一票，包括自己的作品。票数最高的是今日明星。同票时，以先达到该票数的作品为准。明星作品会在次日保留一天。</p>'+
    '<p class="note">'+(connected?'共建展览以主机日期为准。邮号跟随这台浏览器，其他设备会有不同的邮号。':'本机试展只记录你自己投出的票，联机后有单独的展览。')+'每天零点换展，请把喜欢的图纸先收入作品架。</p>',
    button('close','继续逛','','primary'),hide)
  }
  function take(){
   const c=exhibit()
   if(!c||!models.has(c.id)||pending||modal())return
   const doc={name:c.name,parts:models.get(c.id).parts,source:'穹顶展馆'}
   function remove(){
    dialog('撤下「'+c.name+'」？','<p>展台会腾出来，这份图纸今天不能再次参展。观众已带走的副本会保留。</p>',
     button('cancel','保留')+button('withdraw','确认撤展','trash-2','primary'),act=>{
      if(act==='withdraw')change('withdraw',{id:c.id})
      else hide()
     })
   }
   dialog('带走一张图纸',
    '<div class="expoTakeCard">'+cardPic(doc)+'<div><small>'+esc(c.from)+' · '+c.size+' 件</small><h3>'+esc(c.name)+'</h3><p>'+esc(c.note||'这一版图纸会独立保留。')+'</p><small>'+esc(c.revision)+'</small></div></div>'+
    '<div class="expoMenu">'+button('guide','3D 跟拼','book-open')+button('mail','寄给朋友','mail')+
    button('file','下载图纸','download')+button('basket','加入材料篮','shopping-bag')+
    (c.mine?button('withdraw','撤展','trash-2'):'')+'</div>'+
    '<p>收入作品架后，回到街上就能在空地复刻。寄信和选购材料会带你回街上。</p>',
    button('cancel','继续逛')+button('save','收入作品架','shelf','primary'),act=>{
     if(act==='save'){
      if(shelf.saveWork(doc)){hide();message('已收入本机作品架。')}
     }else if(act==='guide')guide(doc,hide)
     else if(act==='mail'){hide();leave();social.share(doc)}
     else if(act==='basket'){hide();leave();market.add(doc)}
     else if(act==='withdraw')remove()
     else if(act==='file')download({...B.pack(0,0,doc.parts),name:doc.name,module_id:'expo_'+c.revision},doc.name)
     else hide()
    })
  }
  function publisher(tab='street',num=0){
   if(!day||pending)return
   const available=tab==='street'?lots.filter(l=>l.parts.length>1).map(l=>({key:l.key,name:l.name,version:l.version,parts:l.parts})):
    shelf.list().map(entry=>({...entry,source:'shelf'}))
   const last=Math.max(0,Math.ceil(available.length/6)-1)
   num=Math.max(0,Math.min(last,num))
   const options=available.slice(num*6,num*6+6).map(w=>w.source==='shelf'?shelf.get(w.rev):w).filter(Boolean)
   const tabs=button('street','这条街','map',tab==='street'?'selected':'')+button('shelf','作品架','shelf',tab==='shelf'?'selected':'')
   const pager=last>0?'<div class="expoPager">'+(num>0?button('prev','上一页'):'')+'第 '+(num+1)+' / '+(last+1)+' 页'+(num<last?button('next','下一页'):'')+'</div>':''
   const gallery=options.length?'<div class="expoGrid">'+options.map((o,i)=>button('pick-'+i,cardPic(o)+'<strong>'+esc(o.name)+'</strong><small>'+o.parts.length+' 件</small>')).join('')+'</div>':
    '<p class="note">'+(tab==='street'?'这条街还没有建筑。从作品架里找一件吧。':'先把喜欢的作品收入作品架，也可以直接选街景。')+'</p>'
   dialog('挑一件作品参展',
    '<div class="expoTabs">'+tabs+'</div>'+gallery+pager+
    '<p>今天可以同时展出 3 件，你已展出 '+items.filter(c=>c.mine).length+' 件。相同图纸共用一个展位。</p>',
    button('cancel','继续逛'),act=>{
     if(act==='street'||act==='shelf')publisher(act)
     else if(act==='prev'||act==='next')publisher(tab,num+(act==='prev'?-1:1))
     else if(act.startsWith('pick-'))confirmPublish(options[Number(act.slice(5))],()=>publisher(tab,num))
     else hide()
    },true)
  }
  function confirmPublish(doc,back){
   const model={name:short(doc.name,32),parts:P.snapshot(B,doc.parts)}
   const fields=doc.key!=null?{kind:'lot',key:doc.key,version:doc.version,revision:B.revision(model.parts)}:{kind:'work',...model}
   dialog('写一张展签',
    '<div class="expoTakeCard">'+cardPic(model)+'<div><small>今日灵感 · '+esc(theme)+'</small><h3>'+esc(model.name)+'</h3><p>'+model.parts.length+' 件 · '+esc(player.name)+'</p></div></div>'+
    '<label>想告诉观众什么？<textarea id="expoNote" rows="2" maxlength="44" placeholder="一句话介绍作品，最多 44 字"></textarea></label>'+
    '<p class="note">'+(connected?'将在本街公开昵称、展签和整份积木图纸。街坊可以收藏、转送和复刻。请只选择有权分享的作品。':'只在本机试展，联机后不会自动公开。')+'</p>',
    button('back','换一件')+button('send',connected?'公开展出':'本机展出','check','primary'),act=>{
     if(act==='send')change('publish',{...fields,note:$('#expoNote').value})
     else back()
    })
  }
  function navigate(n){if(!modal()&&!pending)select(selected+n)}
  function keyDown(e){
   if(!live()||current()||e.ctrlKey||e.metaKey||e.altKey)return
   if(e.code==='Escape'){e.preventDefault();leave();return}
   if(modal())return
   if(['KeyA','KeyW','KeyD','KeyS'].includes(e.code)){
    e.preventDefault();scene.key(e.code,true);return
   }
   if(e.repeat)return
   if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();navigate(e.code==='ArrowLeft'?-1:1)}
   if(e.code==='KeyE')take()
   if(e.code==='Space'){e.preventDefault();vote()}
  }
  function keyUp(e){scene?.key(e.code,false)}
  host.onclick=e=>{
   const action=e.target.closest('[data-expo]')?.dataset.expo
   if(!action||!live()||current())return
   if(action==='leave')return leave()
   if(action==='retry'){stamp='';return poll(true)}
   if(modal()||pending)return
   if(action==='rules')rules()
   else if(action==='vote')vote()
   else if(action==='take')take()
   else if(action==='publish')publisher()
   else if(action==='prev'||action==='next')navigate(action==='prev'?-1:1)
   else if(action.startsWith('slot-'))choose(+action.slice(5),true)
  }
  const stick=$('#expoStick'),cap=stick.firstElementChild
  function steer(e){
   const r=stick.getBoundingClientRect()
   const x=e.clientX-r.left-r.width*.5,z=e.clientY-r.top-r.height*.5
   const size=Math.max(23,Math.hypot(x,z))
   cap.style.transform='translate('+23*x/size+'px,'+23*z/size+'px)'
   scene.axis(x/size,z/size)
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
  stick.onlostpointercapture=()=>{scene.axis(0,0);cap.style.transform=''}
  try{
   scene=window.streetExpoScene({host:$('#expoView'),player,choose,labels,paused:()=>current()})
   window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);window.addEventListener('blur',blur)
   poll(true)
  }catch(e){leave();notice('展馆无法打开。'+e.message)}
 }
 return {calls:{expo:open},open}
}
})()
