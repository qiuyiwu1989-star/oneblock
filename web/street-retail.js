'use strict'
// A shop displays frozen public works. A purchase uses the same capture,
// pricing and materials path as any other player-made design.
function streetRetail({btn,esc,game,player,lots,rooms,where,show,hide,cleanup,notice,read,store,shelf,guide,market,money,stamp,blocked}){
 const R=StreetRetailCore,A=StreetAPI,$=q=>document.querySelector(q)
 let list=[],version='',seq=0,timer,scope='',waiting=false,lastRoom='',liveShop=null,loading='',draft,filters='我的作品',page=0
 const identity=()=>[A.selfId,A.roomId,where().id].join('/')
 const focus=()=>rooms.key||game.near().key
 const byKey=key=>list.find(s=>s.key===key&&!s.vacant)
 const myShop=()=>list.find(s=>s.mine)
 const amount=ps=>money(A.estimate(ps).unit_cents)
 const copy=w=>({name:w.name,parts:w.parts,revision:B.revision(w.parts)})
 const thumb=(w,cls='')=>'<img class="'+cls+'" alt="'+esc(w.name)+'" src="'+game.preview(w.parts)+'">'
 const publicNote=()=>A.selfId?'这些作品、店名、介绍和店主昵称会公开给整个共建世界。访客能复制图纸。':'这里是离线街区，店铺保存在这台设备上。'
 async function request(action,payload={}){
  if(A.selfId)return A.retail(action,{...payload,profile:R.profile(read,store)})
  if(A.invite())throw Error('请先重新加入共建街区。')
  const k='my-shop:'+where().id
  return R.dispatch({B,state:read(k,R.empty()),me:{id:'me',name:player.name},lots,action,payload,nonce:R.nonce,commit:value=>store(k,value)})
 }
 function update(data){
  if(!data?.shops)return
  if(data.version!==version&&liveShop){
   const latest=data.shops.find(x=>x.id===liveShop.id)
   if(!latest||latest.vacant||latest.version!==liveShop.version)liveShop=null
  }
  list=data.shops;version=data.version
  game.signs.update(list)
  if(data.shop&&!data.shop.vacant)liveShop=data.shop
  syncDisplay()
 }
 function syncDisplay(){
  const key=rooms.key
  lastRoom=key
  if(!key)return
  const s=byKey(key),tag=$('#roomShop')
  tag.innerHTML=iconShop()+'<span>'+esc(s?s.name:'在这里开店')+'</span>'
  tag.title=s?'看看「'+s.name+'」的展品':'开店或查看街上的店铺'
  tag.setAttribute('aria-label',tag.title)
  if(!s){game.display(null);return}
  if(liveShop?.id===s.id&&liveShop?.version===s.version){
   game.display(liveShop);return
  }
  game.display(null)
  const id=scope+'/'+key+'/'+s.version
  if(loading===id)return
  loading=id
  request('view',{id:s.id,version:s.version}).then(data=>{
   if(loading!==id||rooms.key!==key||identity()!==scope||!data.shop)return
   liveShop=data.shop;game.display(liveShop)
  }).catch(()=>{}).finally(()=>{if(loading===id)loading=''})
 }
 const iconShop=()=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">'+ICONS.shop+'</svg>'
 function tick(){if(lastRoom!==rooms.key)syncDisplay()}
 async function poll(){
  clearTimeout(timer)
  const target=scope,start=seq
  if(!target)return
  try{
   if(!document.hidden&&!waiting&&target===identity()){
    const data=await request('list',{version})
    if(target===scope&&start===seq&&!data.same)update(data)
   }
  }catch{}
  finally{if(target===scope)timer=setTimeout(poll,A.selfId?4500:11000)}
 }
 function arrive(){
  scope=identity();loading=lastRoom='';list=[];version='';liveShop=null;seq++;waiting=false
  game.signs.update([]);syncDisplay();poll()
 }
 function panel(title,body,foot='',large=true){
  show(title,'<section class="rsPanel">'+body+'</section>',foot,large)
  $('#pop').classList.add(large?'rsDialog':'rsSmall')
  const id=++seq
  waiting=false
  cleanup(()=>{if(seq===id){waiting=false;seq++}})
 }
 async function send(action,payload,callback){
  if(waiting)return
  const mark=seq,target=scope
  waiting=true
  const container=$('.rsPanel')
  container?.setAttribute('aria-busy','true')
  try{
   const response=await request(action,payload)
   if(target!==scope)return
   if(response.shops&&mark===seq)update(response)
   else if(mark!==seq){poll();return}
   waiting=false;container?.removeAttribute('aria-busy');callback(response)
  }catch(e){
   if(mark!==seq)return
   if(e.code==='SHOP_CHANGED'||e.code==='SHOP_MISSING')version=''
   notice(e.message)
  }finally{if(mark===seq){waiting=false;container?.removeAttribute('aria-busy')}}
 }
 function fresh(done){
  if(rooms.editing||!rooms.key&&blocked())return notice('请先结束编辑。')
  panel('街坊小店','<div class="rsIntro">'+iconShop()+'正在看今天谁开门了…</div>',btn('stores','刷新','rotate-cw'),false)
  send('list',{},done)
 }
 const open=()=>fresh(directory)
 function directory(){
  const mine=myShop(),shops=list.filter(s=>!s.vacant||s.mine)
  const near=byKey(focus())
  panel('街坊小店','<div class="rsIntro"><div><small>'+esc(where().name)+'　·　'+list.filter(s=>!s.vacant).length+' 家营业</small><h2>把喜欢的作品摆上桌</h2>'+
   '<p>'+(!shops.length?'选一间已建好的屋子，挑出最多三件作品，成为这里的第一家店。':'点店名看商品。屋里桌面上的模型也可以直接点开。')+'</p></div>'+iconShop()+'</div>'+
   (shops.length?'<div class="rsList">'+shops.map(s=>btn(s.vacant?'rsManage':'rsShop:'+s.id,
    thumb(lots[s.key])+'<span><b>'+esc(s.name)+(s.mine?'　·　我的店':'')+'</b><small>'+esc(s.ownerName)+'　·　'+(s.vacant?'店址已空，需迁店':esc(lots[s.key].name))+'</small><span>'+esc(s.description||s.greeting)+'</span></span><strong>'+s.items.length+' 款<br>♡ '+s.items.reduce((n,w)=>n+w.hearts,0)+'</strong>')).join('')+'</div>':
   '<div class="rsFirst">'+lots.filter(l=>l.parts.length>1).slice(0,3).map(l=>btn('rsAt:'+l.key,thumb(l)+'<b>'+esc(l.name)+'</b><small>在这里开店</small>')).join('')+'</div>')+
   '<p>这里陈列的是街坊自己上架的数字图纸。材料篮可合并备料，价格待核对，尚未收款或发货。</p>',
   btn('market','材料篮','shopping-bag')+(near?btn('rsShop:'+near.id,'就近逛逛','shop'):'')+
    btn('rsManage',mine?'打理我的店':'我要开店','shop','sun'))
 }
 let current=null,index=0,pendingHeart=null
 function visit(id,i=0){
  if(rooms.editing)return
  panel('街坊小店','<p>正在取陈列图纸…</p>',btn('stores','所有店铺','chevron-left'),false)
  send('view',{id},({shop})=>browse(shop,i))
 }
 function browse(shop,i=0){
  if(!shop||shop.vacant)return directory()
  current=shop;index=Math.max(0,Math.min(shop.items.length-1,i))
  const w=shop.items[index],ps=w.parts
  const heading=shop.mine?'我的小店':'店主 '+esc(shop.ownerName)
  panel(shop.name,'<div class="rsRibbon"><b>'+heading+'　·　'+esc(lots[shop.key].name)+'</b>'+(!rooms.key?btn('rsDoor','进店逛逛','door','small'):shop.key===rooms.key?'<small>正在店内</small>':'')+'</div>'+
   '<div class="rsFeature"><div id="rs3d"><canvas></canvas><small>拖动旋转　·　滚轮缩放</small></div><div><p class="rsGreet">'+esc(shop.greeting||shop.description||'欢迎进来，慢慢挑。')+'</p>'+
   '<h2>'+esc(w.name)+'</h2><small>图纸 '+w.revision+'　·　'+ps.length+' 件 / '+B.steps(ps).length+' 步</small>'+
   '<div class="rsPrice"><b>'+amount(ps)+'</b><small>演示估价</small></div>'+
   '<div class="rsTools">'+btn('rsLike',(w.hearted?'已喜欢 ':'喜欢 ')+w.hearts,'heart','','aria-pressed="'+!!w.hearted+'" '+(w.hearted||shop.mine?'disabled':''))+
    btn('rsSave',shelf.get(w.revision)?'已收藏':'收藏','shelf')+btn('rsGuide','3D 跟拼','boxes')+btn('rsInfo','图纸详情','book-open')+'</div>'+
    '<p>包括选中的底板与作品。室内摆设和柜台仅作展示。提交合单后等人工核价。</p></div></div>'+
    '<div class="rsThumbs">'+shop.items.map((o,n)=>btn('rsPiece:'+n,thumb(o)+'<span>'+esc(o.name)+'</span>','','','aria-pressed="'+(index===n)+'"')).join('')+'</div>',
   btn('stores','所有店铺','chevron-left')+(shop.mine?btn('rsManage','打理小店','settings-2'):'')+btn('rsBag','加入材料篮','shopping-bag','sun'))
  const v=kitViewer($('#rs3d')),id=seq
  v.update({check:B.check(ps),ranges:[ps]})
  cleanup(()=>{v.dispose();if(id===seq){waiting=false;seq++}})
 }
 function door(){
  if(rooms.key||blocked())return
  const lot=lots[current.key]
  if(lot.parts.length<2)return notice('这间屋子已经不在了。')
  game.teleport(lot);rooms.enter(lot.key);syncDisplay()
 }
 function selected(){return {...current.items[index],source:'街坊小店 · '+current.name}}
 function heart(){
  const s=current,w=selected()
  if(s.mine||w.hearted)return
  const code=[s.id,s.version,w.revision].join('.')
  if(pendingHeart?.key!==code)pendingHeart={key:code,requestId:R.nonce()}
  send('heart',{id:s.id,version:s.version,revision:w.revision,requestId:pendingHeart.requestId},({shop})=>{
   pendingHeart=null;browse(shop,index)
  })
 }
 function onboard(k,extra){
  const own=myShop()
  const options=lots.filter(l=>l.parts.length>1&&!list.some(s=>!s.mine&&s.key===l.key))
  if(!options.length&&own){
   draft={...own,onlyClose:true}
   return panel('小店正在休息','<p>原来的房子已经搬走。等有了新店址，可以带着展品和喜欢记录一起迁过去。也可以现在关店。</p>',btn('stores','返回','chevron-left')+btn('rsRetire','关店','moon'),false)
  }
  if(!options.length)return panel('还没有空店铺','<p>请选择空地搭建一栋房子。每栋房子只能开一间店。</p>',btn('stores','返回','chevron-left')+(!rooms.key?btn('new','去盖房子','hammer','sun'):''),false)
  const key=[own?.key,k,focus(),options[0].key].find(x=>options.some(l=>l.key===x))
  if(own){
   send('view',{id:own.id},({shop})=>{
    draft={id:shop.id,key,version:shop.version,name:shop.name,description:shop.description,greeting:shop.greeting,items:shop.items.map(copy)}
    if(extra&&!draft.items.some(i=>i.revision===extra.revision)&&draft.items.length<3)draft.items.push(extra)
    edit()
   })
  }else{
   draft={key,version:0,name:player.name.slice(0,10)+'的积木铺',description:'可以带回家的街角风景',greeting:'欢迎进来，挑一件喜欢的慢慢拼。',items:[extra||copy(lots[key])]}
   edit()
  }
 }
 function edit(){
  const own=!!draft.id
  panel(own?'打理我的店':'开一家小店','<div class="rsEdit"><div class="rsInputs"><label>店名<input id="rsName" maxlength="18" value="'+esc(draft.name)+'"></label>'+
   '<label>地址<select id="rsAddress">'+lots.filter(l=>l.parts.length>1&&!list.some(s=>!s.mine&&s.key===l.key)).map(l=>'<option value="'+l.key+'" '+(draft.key===l.key?'selected':'')+'>'+esc(l.name)+' · '+(+l.key+1)+' 号</option>').join('')+'</select></label>'+
   '<label>介绍<input id="rsDesc" maxlength="60" value="'+esc(draft.description)+'"></label><label>进店问候<input id="rsGreet" maxlength="50" value="'+esc(draft.greeting)+'"></label></div>'+
   '<div><div class="split"><b>上架作品　'+draft.items.length+' / 3</b>'+btn('rsPick','挑图纸','plus','small',draft.items.length===3?'disabled':'')+'</div>'+
    draft.items.map((o,i)=>'<div class="rsChoice">'+thumb(o)+'<div><b>'+esc(o.name)+'</b><small>'+o.parts.length+' 件 · '+o.revision+'</small></div>'+btn('rsDrop:'+i,'','x','small','aria-label="移下第 '+(i+1)+' 件"')+'</div>').join('')+
   '<small>每件都会保留当前图纸版本。想更新商品时，先移下旧版，再挑新图纸。</small></div></div>'+
   '<p class="note">'+publicNote()+' 每条街每人一家。经营凭据仅存在本机，清理浏览器数据会失去管理权。</p>',
   btn('stores','返回','chevron-left')+(own?btn('rsRetire','关店','moon'):'')+btn('rsConfirm','检查上架','shop','sun',draft.items.length?'':'disabled'))
  for(const [id,k] of [['rsName','name'],['rsAddress','key'],['rsDesc','description'],['rsGreet','greeting']]){
   const el=$('#'+id)
   el.oninput=el.onchange=()=>{draft[k]=el.value}
  }
 }
 let choices=[]
 function choose(){
  const catalog=filters==='我的作品'?shelf.all():lots.filter(l=>l.parts.length>1)
  const pages=Math.ceil(catalog.length/6)||1
  page=Math.max(0,Math.min(pages-1,page))
  choices=catalog.slice(page*6,page*6+6)
  panel('挑一件上架','<div class="fpTabs">'+['我的作品','街上建筑'].map(s=>btn('rsSource:'+s,s,'','','aria-pressed="'+(filters===s)+'"')).join('')+'</div>'+
   (choices.length?'<div class="rsFirst">'+choices.map((o,i)=>btn('rsAdd:'+i,thumb(o)+'<b>'+esc(o.name)+'</b><small>'+o.parts.length+' 件</small>','','',draft.items.some(w=>w.revision===B.revision(o.parts))?'disabled':'')).join('')+'</div>':'<p>还没有收藏，先从街上建筑中选一件吧。</p>'),
   btn('rsEdit','返回','chevron-left')+(pages>1?btn('rsTurn:-1','上一页','','',!page?'disabled':'')+btn('rsTurn:1','下一页','','',page+1===pages?'disabled':''):''))
 }
 let last
 function confirm(close=false){
  const payload=close?{id:draft.id,version:draft.version}:draft,key=JSON.stringify(payload)
  if(key!==last?.key)last={key,requestId:R.nonce()}
  panel(close?'确定关店？':'确认上架','<div class="rsIntro"><div><small>'+esc(lots[draft.key].name)+'</small><h2>'+esc(draft.name)+'</h2><p>'+esc(draft.description)+'</p></div>'+iconShop()+'</div>'+
   (close?'<p>店铺和喜欢记录将移除，建筑和访客已经收藏的图纸会保留。</p>':
   '<div class="rsFirst">'+draft.items.map(o=>'<div>'+thumb(o)+'<b>'+esc(o.name)+'</b><small>'+o.parts.length+' 件　·　'+o.revision+'</small></div>').join('')+'</div><p>'+publicNote()+' 请只上架自己有权分享的作品，检查文字是否包含隐私信息。这里只开放图纸展示和演示核价。</p>'),
   (draft.onlyClose?btn('stores','返回'):btn('rsEdit','再改改'))+btn(close?'rsShut':'rsPublish',close?'确认关店':A.selfId?'公开到本街':'在本机开店',close?'moon':'shop',close?'':'sun'))
 }
 function submit(close){
  const payload=close?{id:draft.id,version:draft.version}:draft
  send(close?'close':'save',{...payload,requestId:last.requestId},data=>{
   last=draft=null
   if(close)return directory()
   stamp?.('store');browse(data.shop,0)
  })
 }
 const calls={stores:open,rsShop:id=>visit(id),rsDoor:door,rsInside:()=>{const s=byKey(rooms.key);if(s)visit(s.id);else open()},
  rsManage:()=>onboard(),rsAt:k=>onboard(k),rsAddress:()=>{},rsEdit:edit,rsRetire:()=>confirm(true),rsConfirm:()=>confirm(),rsPublish:()=>submit(false),rsShut:()=>submit(true),
  rsPick:()=>{page=0;filters=shelf.count()?'我的作品':'街上建筑';choose()},rsSource:k=>{filters=k;page=0;choose()},rsTurn:k=>{page+=Number(k);choose()},
  rsDrop:i=>{draft.items.splice(+i,1);edit()},rsAdd:i=>{if(draft.items.length<3)draft.items.push(copy(choices[i]));edit()},
  rsPiece:i=>browse(current,+i),rsLike:heart,rsSave:()=>{if(shelf.saveWork(selected()))browse(current,index)},
  rsGuide:()=>guide(selected(),()=>browse(current,index)),rsInfo:()=>shelf.showcase(selected(),()=>browse(current,index)),
  rsBag:()=>market.add(selected())}
 return {calls,open,visit,arrive,tick,offer:w=>fresh(()=>onboard(null,copy(w)))}
}
