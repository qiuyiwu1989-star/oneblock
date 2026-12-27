'use strict'
function streetWish({show,hide,btn,icon,esc,blocked,stamp,game,read,store,cleanup,notice,download,branch,shelf,market,buddy,homeStudio,garden,series,money,where}){
 const A=StreetAPI,C=WishStreet,S=StreetSeries,$=s=>document.querySelector(s)
 const journal='wish-studio-v1'
 const names=['同行伙伴','我的家','街角花圃','三封信']
 const inputs={style:'风景',house:'外观',palette:'配色',upper:'二楼',lower:'一楼',outfit:'衣服',species:'伙伴',fur:'毛色',flower:'品种',petal:'花瓣'}
 const labels={title:'街名',place:'屋名',pet:'伙伴名',opening:'开篇',first:'左边 · 伙伴花园',second:'中间 · 家',third:'右边 · 街角花圃'}
 const shot=w=>'<img src="'+game.preview(w.parts)+'" alt="">'
 const tag=x=>String(x+1).padStart(2,'0')
 const remember=()=>{const h=read(journal,[]);return (Array.isArray(h)?h:[]).filter(v=>{try{return !!C.validate(v)}catch{return false}})}
 let value,piece,request='',round=0,session=0,view,step=-1,locks=new Set(),draft=[],ready=false,thinking=false,alarm,feedback='',by='灵感样板',preset=0
 function open(){
  if(blocked())return
  const history=remember()
  if(!value){value=history[0]||C.recipe(0);if(history.length)by='本机作品'}
  render()
 }
 function compile(next,origin){
  const v=C.validate(next)
  const w=C.compile(v)
  if(JSON.stringify(value)!==JSON.stringify(v))draft=[...draft.slice(-9),{value,by}]
  value=v;piece=w;by=origin;step=-1;feedback=''
  render()
 }
 function save(){
  const h=remember()
  return store(journal,[value,...h.filter(v=>JSON.stringify(v)!==JSON.stringify(value))].slice(0,16))
 }
 function summary(i){
  const v=value
  return [v.fur+v.species+' · '+v.outfit,v.palette+' · '+v.lower+' / '+v.upper,v.petal+' · '+v.flower,v.style+' · 改街名与三段故事'][i]
 }
 function rows(){
  const el=$('#wsStops')
  if(!el)return
  el.innerHTML=names.map((n,i)=>{
   const w=piece.set.works[i],on=locks.has(i)
   return '<div class="wsRow '+(step===i?'wsFocus':'')+'">'+btn('wsSee:'+i,w?shot(w):icon('mail'),'','wsLook','aria-label="查看'+n+'"')+
    btn('wsEdit:'+i,'<b>'+esc(w?w.name:n)+'</b><small>'+esc(summary(i))+'</small>','','wsWord','aria-label="编辑'+n+'"')+
    btn('wsPin:'+i,'',on?'lock':'lock-open','wsPin','title="'+(on?'解锁':'保留')+n+'" aria-label="保留'+n+'" aria-pressed="'+on+'"')+'</div>'
  }).join('')
 }
 function panel(){
  const el=$('#wsInfo');if(!el)return
  el.textContent=feedback||(ready?'由本机 Qwen3-4B 构思，图纸、尺寸和用料由积木库计算。':'当前用离线词库搭配。启用主机模型能为你写新的三封信。')
  el.classList.toggle('wsWait',thinking)
  for(const button of document.querySelectorAll('.wsRoot button[data-do]')){
   const act=button.dataset.do
   button.disabled=act==='wsUndo'&&!draft.length||thinking&&!['close','wsTurn','wsSplit'].includes(act)
  }
  $('#wsText').disabled=thinking
  $('#wsTry').innerHTML=icon('spark')+(thinking?'设计中…':ready?'和小砌一起造':'按愿望搭配')
 }
 function render(){
  if(blocked())return
  try{piece=C.compile(value)}catch(e){return notice(e.message)}
  const {set,quote}=piece
  show('小砌共创','<div class="wsRoot" style="--wsPaper:'+set.back+'">'+
   '<header class="wsHead"><div>'+btn('close','<span>回街上</span>','chevron-left','','aria-label="关闭"')+
   '<b>'+icon('spark')+'小砌共创</b></div><div class="wsMore">'+
   btn('partner','只盖一栋','hammer')+btn('wsList','<span>愿望簿</span>','book-open','','aria-label="愿望簿"')+
   btn('buildCity','八块地造城','flag')+btn('wsTools','更多工具','boxes')+'</div></header>'+
   '<div class="wsMain"><div class="wsPicture"><div class="wsTitle"><small id="wsMaker">'+esc(by)+'　/　'+value.style+' · 三件街景</small><h1>'+esc(set.name)+'</h1><p>'+esc(set.caption)+'</p></div>'+
   '<div id="wsStage"></div><div class="wsControls">'+btn('wsTurn','转身','orbit')+btn('wsSplit','拆层','boxes')+
   btn('wsReset','全景','scan')+btn('wsSave','存入愿望簿','heart')+'</div></div>'+
   '<div class="wsPanel"><div class="wsScroll">'+
   '<div class="wsLine"><b>想和谁住在哪里？</b>'+btn('wsHint','换个灵感','orbit')+'</div>'+
   '<textarea aria-label="你的愿望" id="wsText" rows="3" maxlength="186" placeholder="'+esc(C.prompts[0])+'">'+esc(request)+'</textarea>'+
   '<div class="wsRun">'+btn('wsUndo','上一步','undo-2')+btn('wsTry','和小砌一起造','spark','wsGreen','id="wsTry"')+'</div>'+
   '<small id="wsInfo" role="status"></small>'+
   '<div class="wsLine"><b>一起调整</b><small>改名字和造型，点锁保留</small></div>'+
   '<div id="wsStops"></div></div>'+
   '<footer><div class="wsLine"><div><b>'+set.count+' 件　·　'+set.steps+' 步</b><small>三件合单演示估价</small></div><strong>'+money(quote.total_cents)+'</strong></div>'+
   '<div class="wsRun">'+btn('wsBasket','检查用料','shopping-bag')+btn('wsPrepare','建成新街','map-pin','wsSun')+'</div></footer></div>'+
   '</div></div>','',true)
  const turn=++session
  $('#pop').classList.add('wsDialog')
  thinking=false;rows()
  view=streetSeriesScene($('#wsStage'),set,i=>choose(i))
  let mode='front'
  if(step>=0)view.set(step,mode)
  $('#wsText').oninput=e=>request=e.target.value
  $('#wsText').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey){e.preventDefault();build()}}
  for(const [id,m] of [['wsTurn','rear'],['wsSplit','split'],['wsReset','front']]){
   $('[data-do='+id+']').onclick=()=>{
    if(id==='wsReset'){step=-1;rows()}
    mode=mode===m?'front':m;view.set(step,mode)
   }
  }
  cleanup(()=>{++session;thinking=false;clearInterval(alarm);view?.dispose();view=null})
  panel()
  if(A.selfId)A.writer().then(v=>{if(turn===session){ready=!!v.ready;panel()}}).catch(()=>{})
 }
 function choose(i){
  if(!view||thinking)return
  if(i===3)return edit(3)
  step=step===i?-1:i;view.set(step,'front');rows()
 }
 function edit(i){
  if(thinking)return
  const fields=C.groups[i],w=piece.set.works[i]
  const field=k=>C.choices[k]?
   '<label>'+inputs[k]+'<select data-ws="'+k+'">'+C.choices[k].map(v=>'<option '+(v===value[k]?'selected':'')+'>'+v+'</option>').join('')+'</select></label>':
   '<label>'+labels[k]+(C.words[k]<=12?'<input data-ws="'+k+'" maxlength="'+C.words[k]+'" value="'+esc(value[k])+'">':'<textarea rows="2" data-ws="'+k+'" maxlength="'+C.words[k]+'">'+esc(value[k])+'</textarea>')+'</label>'
  show('一起调整 · '+names[i],
   (w?'<div class="wsObject">'+shot(w)+'<div><b>'+esc(w.name)+'</b><p>'+w.parts.length+' 件　·　'+w.steps+' 步</p>'+btn('wsPattern:'+i,'图纸与收藏','boxes')+'</div></div>':'')+
   '<div class="wsForm '+(i===3?'wideText':'')+'">'+fields.map(field).join('')+'</div>'+
   '<p>应用后小砌会保留这一项。每件作品的故事都可以单独写，确认上街前请读一遍。</p>',
   btn('wsBack','取消')+btn('wsSet:'+i,'应用并锁定','lock','primary'))
 }
 function apply(i){
  const picks=Object.fromEntries(Array.from(document.querySelectorAll('[data-ws]'),el=>[el.dataset.ws,el.value]))
  try{
   const next=C.validate({...value,...picks})
   C.compile(next);locks.add(i);compile(next,'我们一起设计')
  }catch(e){notice(e.message)}
 }
 function pin(i){
  if(locks.has(i))locks.delete(i);else locks.add(i)
  feedback=names[i]+(locks.has(i)?'会保持当前选择。':'已解锁。')
  rows();panel()
 }
 async function build(fast=false){
  if(thinking)return
  const text=request.trim()||C.prompts[preset],seq=session
  if(!request.trim()){request=text;$('#wsText').value=request}
  if(locks.size===4){feedback='四项都锁住了，点开一把锁再设计。';panel();return}
  thinking=true;feedback=ready&&!fast?'小砌在本机读你的愿望…':'正在组合积木…';panel()
  try{
   let next,source='离线词库'
   if(ready&&!fast){
    const t=Date.now()
    alarm=setInterval(()=>{if(session!==seq)return
     const n=Math.floor((Date.now()-t)/1000)
     feedback='本机生成中 · '+n+' 秒。你可以先把作品转过来看看。';panel()
    },1000)
    const raw=await A.wish(text,by==='灵感样板'&&!locks.size?null:value,[...locks])
    if(session!==seq)return
    next=C.steer(raw.plan,text,value,locks)
    source='本机 AI · 小砌'
   }else next=C.quick(text,by==='灵感样板'&&!locks.size?null:value,locks,++round)
   if(JSON.stringify(next)===JSON.stringify(value)){
    feedback='已符合本地词库识别出的条件。试试换一种动物、屋型或花，或直接点名称修改。';return
   }
   compile(next,source)
   feedback='图纸连接与用料已核对。点三封信检查故事，再决定是否上街。';panel()
   stamp('wish')
  }catch(e){
   if(seq!==session)return
   feedback=e.message
   const el=$('#wsInfo')
   if(el&&!$('#wsFallback')){
    el.insertAdjacentHTML('afterend',btn('wsFast','改用离线词库','hammer','','id="wsFallback"'))
   }
  }finally{
   if(seq===session){clearInterval(alarm);thinking=false;panel()}
  }
 }
 function tools(){
  const buttons=[['facade','相片街角','跟着照片把整栋楼搭出来','camera'],['partner','盖一栋房','给这条街的空地添一间店','hammer'],['homeStudio','我的积木家','房型、家具和家书，住进去看看','door'],
   ['curate','小砌策展','预算内选三座店铺，一起发行试样','boxes'],['storyStudio','故事街','设计三间店和一场寻信游戏','book-open'],
   ['buddy','伙伴工坊','给小动物穿衣服、开店','paw'],['garden','街角花圃','把你的愿望种在门前','flower'],
   ['outOpen','街坊同行','让街坊陪你散步，做一次合影','users'],['photoShop','照片小店','把照片做成立体招牌','camera']]
  show('和小砌一起创造','<div class="wsPicks">'+buttons.map(([a,n,t,i])=>btn(a,'<span><b>'+n+'</b><small>'+t+'</small></span>',i)).join('')+'</div>'+
   '<p>小砌使用本机模型或有范围限制的本地规则。决定是否展示、上街、核价和下单的人是你。</p>',btn('wsBack','回到愿望','chevron-left'))
 }
 function list(){
  const h=remember()
  show('我的愿望簿','<p>最近 16 套保存在这台设备上的方案。愿望簿只收录设计选择和故事，不保留输入的原话。不同版本的零件与价格可能变化。</p>'+
   (h.length?'<div class="wsPicks">'+h.map((a,i)=>btn('wsOpen:'+i,'<span><b>'+esc(a.title)+'</b><small>'+a.species+' · '+a.house+' · '+a.flower+'</small></span>','heart')).join('')+'</div>':'<p>第一份愿望还在桌上。点「存入愿望簿」留住它。</p>'),
   btn('wsBack','返回')+btn('wsSave','保存当前方案','heart','primary'))
 }
 function prepare(){
  const {set,pet,seed}=piece
  show('启程 · '+value.title,
   '<div class="wsLetters">'+set.works.map((w,i)=>'<div>'+shot(w)+'<div><b>'+esc(w.name)+'</b><p>'+esc(set.arc[i+1])+'</p></div></div>').join('')+'</div>'+
   '<label class="wsWish"><input type="checkbox" id="wsPet">让'+esc(pet.name)+'加入小院并一起出门</label>'+
   '<label class="wsWish"><input type="checkbox" id="wsSeed">在我的种子册里留一粒'+esc(seed.flower)+'种子</label>'+
   '<p>新街会另选地址，原街保留。'+(A.selfId?'同一邀请世界的朋友能看到新街、作品和故事。请先确认里面没有个人隐私。':'街区保存在这台设备。')+'不会提交订单。</p>',
   btn('wsBack','回去改')+btn('wsFile','整街备份','download')+btn('wsGo',A.selfId?'共建新街':'创建新街','map-pin','sun'))
 }
 async function go(){
  if(blocked())return
  const pet=$('#wsPet').checked,seed=$('#wsSeed').checked,trip=piece
  if(seed&&!garden.space(trip.seed))return notice('种子簿已经满了。请取消保存种子，或先在花圃腾出位置。')
  if(pet&&!buddy.space(trip.pet))return notice('小院已经满了。请先取消一起出门，稍后再带上伙伴。')
  try{
   if(await branch(S.world(trip.set))){
    save();stamp('wish');stamp('series');homeStudio.keep(trip.house,trip.prefs)
    const issue=seed&&!garden.keep(trip.seed)
    hide()
    if(pet)buddy.join(trip.pet)
    notice(issue?'已经到达，请稍后再保存花种。':'抵达'+trip.set.name+'！点「寻信手账」，去找三封信。')
   }
  }catch(e){notice(e.message)}
 }
 return {open,calls:{wishStudio:open,wsTry:()=>build(),wsFast:()=>build(true),wsBack:render,wsUndo:()=>{const v=draft.pop();if(v){value=v.value;by=v.by;step=-1;render()}},wsPin:i=>pin(+i),wsSee:i=>choose(+i),wsEdit:i=>edit(+i),wsSet:i=>apply(+i),wsList:list,wsTools:tools,
  wsOpen:i=>{const v=remember()[i];if(v){locks.clear();compile(v,'本机作品')}},
  wsHint:()=>{preset=(preset+1)%C.prompts.length;request=C.prompts[preset];$('#wsText').value=request;feedback='';panel()},
  wsPattern:i=>shelf.showcase(piece.set.works[i],render),wsPrepare:prepare,wsGo:go,wsBasket:()=>market.bundle(piece.set.works,render),
  wsFile:()=>{try{download(StreetAlbumCore.encode(B,S.world(piece.set)),piece.set.name+' · 愿望街区')}catch(e){notice(e.message)}},
  wsSave:()=>{if(save()){if(!$('#wsInfo'))return list();feedback='已保存到愿望簿。';panel()}}}}
}
