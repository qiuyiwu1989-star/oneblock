// One shared 16 × 16 bench per design. Explicit placement and host receipts
// keep a hovering hand, private selection and committed change distinct.
;(function(){
'use strict'
const C=StreetCobuildCore,R=C.create(B),A=StreetAPI
const $=s=>document.querySelector(s),target=id=>$('[data-cb="'+id+'"]')
const nonce=(n=12)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('')
const hex=c=>LIB.e.colors[c].hex
const sameSpot=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y&&a.z===b.z
const space=p=>C.cell(p.x,p.z)
const families=['Brick','Plate','Tile'],modes={add:'搭砖',rapid:'连搭',paint:'换色',erase:'拆下',pick:'取样'}
const mirrors={off:'镜像关',x:'左右镜像',z:'前后镜像'}
const sample=['3001','3020','87079']
const hints={
 add:'点凸点试放，拖动转台。再点同一格或按下方按钮放砖。',
 paint:'点一块积木，试试新颜色。可以直接选中侧墙。',
 erase:'点最上面的砖。确认后才会拆下，底板会保留。',
 pick:'点已有积木，取用相同的零件、颜色和方向。'
}
const tools={
 pick:'<path d="m14 6 3-3a3 3 0 0 1 4 4l-3 3m-7-6 9 9m-8-6L3 16v5h5l9-9"/>',
 mirror:'<path d="M12 2v3m0 4v6m0 4v3M8 6l-6 9v3h6ZM16 6l6 9v3h-6Z"/>',
 hand:'<path d="M12 20v2m0-20v2M2 12h2m16 0h2"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="1.5"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9c.3-4 6-4 6 0 0 2-3 2-3 4m0 3h.1"/>',
 list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>'
}
window.streetCobuild=function({show,hide,notice,esc,icon,brick,read,store,game,player,lots,where,blocked,cleanup,stamp,shelf,guide,market,social}){
 const glyph=k=>tools[k]?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+tools[k]+'</svg>':icon(k)
 const btn=(id,label,k='',cls='',attrs='')=>'<button type="button" class="'+cls+'" data-cb="'+id+'" '+attrs+'>'+(k?glyph(k):'')+label+'</button>'
 const tiny=(id,label,k)=>btn(id,'',k,'cbTiny','title="'+label+'" aria-label="'+label+'"')
 const identity=()=>[A.selfId,A.roomId,where().id].join('/')
 function open(raw,sourceLot=null){
  if(blocked?.())return notice('请先结束编辑或走出屋子。')
  if(A.invite()&&!A.selfId)return notice('请重新加入朋友的街区，再来一起搭。')
  const online=!!A.selfId,scope=identity(),address=A.roomId||'local:'+where().id
  const saved='cobuild:tables:'+address,pendingKey='cobuild:pending:'+address
  let profile,pending=null
  if(online){
   const k='cobuild:profile:'+address
   profile=read(k)
   if(typeof profile!=='string'||!/^[a-f0-9]{48}$/.test(profile)){
    profile=nonce(24)
    if(!store(k,profile))return notice('没有空间保存本机身份，请先腾出存储空间。')
   }
   const previous=read(pendingKey)
   if(previous&&['move','open','undo'].includes(previous.action)&&C.validId(previous.id)&&
     typeof previous.body?.requestId==='string'&&/^[a-f0-9]{24}$/.test(previous.body.requestId))pending=previous
  }
  let active=true,busy=false,watching=false,offline=false,epoch=0,timer=0,failedFull=false,ping=false
  let desk=null,stage,check=null,guests=[],selection=null,finger=null,trial=null,reason='',hintTime=0
  let rapid=false,probe=null
  let agreement=false,newSource=null,take=null,confirming=null,kind='add',family='Brick',color=25,id='3001',r=0,mirror='off'
  const current=()=>active&&identity()===scope
  const initial=C.validId(Number(raw))?Number(raw):undefined
  show('双人同搭台','<section id="cbHub">'+
   '<header class="cbHead"><div class="cbIdent">'+btn('desks','<b id="cbName">正在连接…</b>','list','cbNameBtn','aria-label="切换同搭台"')+
   '<small id="cbLive"></small></div>'+btn('new','另开台','plus')+(online?btn('invite','邀请','users','cbPrimary'):'')+tiny('help','玩法与按键','help')+'</header>'+
   '<div class="cbLayout"><div class="cbBoard"><div id="cbStage"><div id="cbScene"></div>'+
   '<div id="cbNumber"></div><div class="cbAngles">'+btn('top','俯视')+btn('reset','复位')+tiny('out','缩小','minus')+tiny('in','放大','plus')+'</div>'+
   (online?btn('ping','看这里','hand','cbPing','hidden'):'')+'<div id="cbCell"></div></div>'+
   '<div id="cbTip" role="status" aria-live="polite"></div></div>'+
   '<div class="cbTray"><div class="cbMode">'+Object.entries(modes).map(([k,v])=>btn('mode-'+k,v,({add:'boxes',rapid:'spark',paint:'paint-bucket',erase:'trash-2',pick:'pick'})[k])).join('')+'</div>'+
   '<div class="cbBrush"><div id="cbSample"></div><div class="cbCurrent"><b id="cbTool"></b><small id="cbMeta"></small></div>'+
   btn('rotate','转向','rotate-cw','','title="转向 R"')+btn('mirror','<span></span>','mirror','','title="切换镜像 M"')+'</div>'+
   '<div class="cbFamilies">'+families.map(t=>btn('family-'+t,B.names[t])).join('')+'</div>'+
   '<div id="cbParts"></div><div id="cbColors"></div>'+
   '<div id="cbTrail"></div></div></div><div id="cbShade" hidden></div></section>',
   '<div id="cbFooter">'+btn('undo','撤销','undo-2','','title="只撤销自己的上一步" disabled')+
   btn('take','带走图纸','shelf','','disabled')+btn('submit','请选位置','plus','sun','disabled')+'</div>',true)
  const pop=$('#pop'),shade=$('#cbShade')
  pop.classList.add('cbPop')
  const mask=()=>!shade.hidden
  function overlay(html,foot){
   pop.scrollTop=0
   shade.innerHTML='<section class="cbCard" role="dialog" aria-modal="true"><div>'+html+'</div><div class="cbActions">'+foot+'</div></section>'
   shade.hidden=false;pop.classList.add('cbCovered')
   for(const el of [$('.cbHead'),$('.cbLayout'),$('#cbFooter')])el.inert=true
   shade.querySelector('.cbActions button')?.focus({preventScroll:true})
  }
  function unshade(){
   shade.hidden=true;shade.replaceChildren();pop.classList.remove('cbCovered')
   for(const el of [$('.cbHead'),$('.cbLayout'),$('#cbFooter')])el.inert=false
   confirming=null;take=null;newSource=null
  }
  function note(text='',error=false,hold=4200){
   clearTimeout(hintTime)
   const tip=$('#cbTip')
   tip.textContent=text||reason||(rapid?'连搭中 · 点一次落砖。可切换零件、转向或镜像。':hints[kind])
   tip.classList.toggle('cbWarning',text?error:!!(reason&&!trial))
   if(text&&hold)hintTime=setTimeout(()=>{if(current())note()},hold)
  }
  const pressed=(id,value)=>target(id)?.setAttribute('aria-pressed',String(!!value))
  const cursor=()=>finger&&C.coord(finger)
  async function request(action,payload={}){
   if(online){
    const aim=action==='watch'||action==='move'||action==='undo'?cursor():null
    const callout=!!(action==='watch'&&ping&&aim)
    if(callout)ping=false
    return A.cobuild(action,{...payload,cursor:aim,ping:callout,profile})
   }
   return R.dispatch({state:read(saved,R.empty()),me:{id:'local',name:player.name},lots,action,payload,commit:next=>store(saved,next)})
  }
  function updateStatus(){
   const live=$('#cbLive'),mates=guests.length
   const value=!online?'本机练习':offline?'断线 · 重连中':busy?'同步中':mates?mates+1+' 人同搭':'已同步'
   if(live.textContent!==value)live.textContent=value
   live.classList.toggle('isLost',offline)
   if(!desk)return
   function set(key,value){const el=$(key);if(el.textContent!==value)el.textContent=value}
   set('#cbName','#'+desk.id+' '+desk.name)
   set('#cbNumber',desk.count+' 件 · '+Number((check.max*3.2).toFixed(1))+' mm')
   const last=desk.last
   set('#cbTrail',last?last.actor+' · '+C.titles[last.mode]+' · '+space(last)+'　／　版本 '+desk.version:
    (online?'同街伙伴可以一起搭，原地块不受影响。':'本机自动保存。联机时可以邀请朋友一起搭。'))
   target('undo').disabled=!desk.undo||!!pending
   target('take').disabled=desk.count<2
   if(online)target('ping').hidden=!selection
  }
  function toolsUI(reset=false){
   for(const mode of Object.keys(modes))pressed('mode-'+mode,mode===(rapid?'rapid':kind))
   for(const fam of families)pressed('family-'+fam,fam===family)
   const box=$('#cbParts'),left=reset?0:box.scrollLeft,top=reset?0:box.scrollTop
   box.dataset.family=family
   box.innerHTML=R.ids.filter(k=>B.types[k].family===family).map(k=>{
    const t=B.types[k],name=t.l+'×'+t.w
    return btn('part-'+k,brick(t,B.ids(k,color).length?color:71)+'<span>'+name+'</span>','','',
     'aria-label="'+B.names[family]+name+'" aria-pressed="'+(k===id)+'" title="'+name+' · '+k+'"')
   }).join('')
   box.scrollLeft=left;box.scrollTop=top
   if(reset){
    const card=target('part-'+id),offset=card.offsetLeft-box.offsetLeft
    if(offset+card.offsetWidth>box.clientWidth)box.scrollLeft=offset+card.offsetWidth-box.clientWidth+9
   }
   $('#cbColors').innerHTML=B.swatches.map(n=>btn('color-'+n,'','','','style="--pigment:'+hex(n)+'" title="'+B.colors[n]+'" aria-label="'+B.colors[n]+'" aria-pressed="'+(color===n)+'" '+(kind==='add'&&!B.ids(id,n).length?'disabled':''))).join('')
   const t=B.types[id]
   const [w,d]=B.footprint({id,r})
   $('#cbSample').innerHTML=brick({...t,l:w,w:d},color)
   $('#cbTool').textContent=kind==='add'?B.colors[color]+' · '+w+' × '+d:modes[kind]
   $('#cbMeta').textContent=kind==='add'?B.names[family]+' '+id:kind==='paint'?B.colors[color]:'点积木选取'
   target('rotate').disabled=kind!=='add'||w===d
   pressed('rotate',r===1)
   target('mirror').querySelector('span').textContent=mirrors[mirror]
   pressed('mirror',mirror!=='off');target('mirror').disabled=kind==='pick'
  }
  function edit(cursor=selection){
   const e={mode:kind,mirror,...C.coord(cursor)}
   if(kind!=='erase')e.color=color
   if(kind==='add'){e.id=id;e.r=r}
   return e
  }
  function preview(msg='',error=false){
   if(!desk)return
   probe=null
   reason='';trial=null
   let ghosts=[]
   if(selection&&kind!=='pick'){
    try{
     trial=R.plan(desk.parts,edit(),check)
     ghosts=trial.preview
     const actual=trial.changes[0].after||trial.changes[0].before,[w,d]=B.footprint(actual)
     reason=(kind==='erase'?'拆下 ':kind==='paint'?'试色 ':'试放 ')+B.colors[actual.color]+' '+w+' × '+d+' '+B.names[B.types[actual.id].family]+
      ' · '+trial.changes.length+' 件'+(kind==='add'?' · 底高 '+actual.y+' 板层':'')
    }catch(e){ghosts=e.preview||[];reason=e.message}
   }
   stage.preview({cursor:selection,ghosts,mode:kind,color,invalid:!trial,mirror:kind==='pick'?'off':mirror})
   $('#cbCell').textContent=selection?space(selection):'16 × 16'
   const act=target('submit')
   act.disabled=(!trial&&!rapid)||!!pending
   act.textContent=trial?({add:'放上',erase:'拆下',paint:'换色'})[kind]+' '+trial.changes.length+' 件':rapid?'连搭中 · 点此结束':selection?'换个位置':'请选位置'
   act.classList.toggle('cbDanger',kind==='erase'&&!!trial)
   note(msg,error)
   updateStatus()
  }
  function look(p){
   if(!desk||!current()||busy||pending||mask()||trial)return false
   if(!selection&&p)finger=p
   if(!rapid)return false
   if(!p){if(probe)preview();return false}
   if(sameSpot(probe,p))return true
   probe=p
   let ghosts=[],invalid=false
   try{ghosts=R.plan(desk.parts,edit(p),check).preview}
   catch(e){invalid=true;ghosts=e.preview||[]}
   stage.preview({cursor:p,ghosts,mode:'add',color,mirror,invalid})
   return true
  }
  function select(p,focus=false){
   if(!desk||!current()||busy||mask()||pending)return
   if(!focus&&trial&&sameSpot(p,selection)){submit();return}
   const part=R.partAt(desk.parts,p)
   if(!part){note('这块砖已经移动。请重新选择。',true);return}
   finger=p
   if(kind==='pick'){
    if(part.y===0){note('请选择底板上的积木。',true);return}
    if(!R.ids.includes(part.id)){note('这个零件只能在原模型里使用。',true);return}
    id=part.id;r=part.r;color=part.color;family=B.types[id].family
    kind='add';selection=null;toolsUI(true);preview('取到 '+B.colors[color]+' '+B.names[family]+'，可以搭同款了。')
   }else{
    selection=p;preview()
    if(rapid&&!focus&&trial){submit();return}
   }
   watchLater(75)
  }
  const go=(x,z)=>stage.top(Math.max(0,Math.min(15,x)),Math.max(0,Math.min(15,z)))
  function focus(p){select(R.partAt(desk.parts,p)?p:go(p.x,p.z),true)}
  function setBrush(k,v){
   let tip=''
   if(k==='mode'){
    if(v==='rapid'&&!rapid){
     overlay('<h3>开启连搭？</h3><p>进入连搭后，点一下可用的凸点就会放砖，无需第二次确认。只会加砖，换色和拆除仍需预览。</p>'+
      '<p class="cbPrompt">'+(online?'每次都会向同街伙伴同步这张台、你的昵称和选格。':'进度会保存在本机。')+'街上的原作保持不变。</p>',
      btn('cancel','取消')+btn('fast','开启连搭','spark','cbPrimary'))
     return
    }
    if(rapid){rapid=false;selection=null}
    if(v==='rapid')v='add'
    kind=v
    if(kind==='pick')selection=null
   }
   if(k==='family'){
    if(v!==family){family=v;id=sample[families.indexOf(v)];r=0}
    kind='add'
   }
   if(k==='part'){id=v;r=0;family=B.types[id].family;kind='add'}
   if(k==='color'){color=+v;if(kind==='erase'||kind==='pick')kind='paint'}
   if(k==='rotate'&&kind==='add'&&B.types[id].l!==B.types[id].w)r=1-r
   if(k==='mirror'){
    mirror=({off:'x',x:'z',z:'off'})[mirror]
    if(mirror!=='off')tip='沿黄色虚线同时修改两边。两处都可拼时才会提交。'
   }
   if(kind==='add'&&!B.ids(id,color).length){
    color=B.swatches.find(c=>B.ids(id,c).length)
    tip='该零件没有原来的颜色，已选'+B.colors[color]+'。'
   }
   toolsUI(k==='family');preview(tip)
  }
  function watchLater(ms){
   clearTimeout(timer)
   if(!current()||!online||!desk)return
   timer=setTimeout(poll,ms??(offline?1800:guests.length?345:810))
  }
  function setPending(p){
   const request=pending?.body?.requestId
   pending=p
   if(online){
    const other=read(pendingKey)
    if(p?.body||!other||other.body?.requestId===request)store(pendingKey,p)
   }
   updateStatus()
  }
  const forget=()=>setPending(null)
  function showReceipt(){
   if(!pending)return
   overlay('<h3>上一笔还没收到回执</h3><p>主机未确认这次'+(pending.action==='open'?'开台':'改动')+'。可用同一个请求重试。重试不会重复落砖。如不重试，保留主机现有进度。</p>',
    btn('abandon','不再重试')+btn('retry','重试这一步','rotate-cw','cbPrimary'))
  }
  function updateDesk(data,enter=false){
   const last=desk
   if(data.guests){
    guests=data.guests;stage.setPeers(guests)
   }
   offline=false
   if(data.same||(!enter&&!data.accepted&&last?.id===data.id&&last.version===data.version&&last.revision===data.revision)){
    updateStatus()
    if(pending&&!mask())showReceipt()
    return
   }
   const next=R.patch(last,data)
   const changedDesk=enter||!last||next.id!==last.id
   const accepted=!!(pending&&data.accepted),submitted=accepted?pending.action:null
   if(accepted){
    forget();unshade()
    if(submitted==='move')stamp?.('cobuild')
   }
   if(changedDesk){
    agreement=submitted==='open'
    unshade();selection=null;finger=null;ping=false
    if(rapid){rapid=false;toolsUI()}
   }
   const overlap=!changedDesk&&selection&&(!data.changes||!trial||
    R.intersects(R.cells(trial.changes),data.changes))
   const isUndo=confirming?.action==='undo'
   if(accepted||overlap){
    if(confirming&&!isUndo)unshade()
    selection=null
   }
   if(confirming&&data.changes)confirming.body.seen=next.version
   desk=next;check=R.checked(desk.parts)
   stage.update(desk.parts,data.changes||[],changedDesk)
   if(finger&&!selection)finger=go(finger.x,finger.z)
   let message=''
   if(accepted){
    message=data.again?'已核对之前的提交。没有重复修改。':submitted==='open'?'新台已准备好，原件保持不变。':
      submitted==='undo'?'刚才那步已撤销。':data.moved?'和伙伴同时提交了不同位置，已合并。':(online?'已同步':'已存本机')+' · '+space(desk.last)
   }else if(overlap)message='伙伴刚动过这里。请重新点选位置。'
   else if(!changedDesk&&desk.last)message=desk.last.actor+' 刚刚在 '+space(desk.last)+' '+C.titles[desk.last.mode]+'了积木。'
   preview(message,!!overlap&&!accepted)
   if(pending&&!mask())showReceipt()
   if(changedDesk&&sourceLot&&!pending){
    const src=sourceLot;sourceLot=null
    newDesk(src)
   }
  }
  async function poll(){
   if(!current()||!desk)return
   if(document.hidden||busy||watching){watchLater();return}
   watching=true
   const before=epoch
   try{
    const data=await request('watch',{id:desk.id,version:failedFull?undefined:desk.version,pending:pending?.body.requestId})
    if(!current()||before!==epoch)return
    const reconnect=offline
    updateDesk(data)
    failedFull=false
    if(reconnect&&!pending&&data.same)note('已重新连上同搭台。')
   }catch(e){
    if(!current()||before!==epoch)return
    if(e.code==='CB_SYNC')failedFull=true
    if(!offline){
     offline=true;updateStatus()
     note('暂时连不上主机。连接恢复后会核对进度。',true,0)
     guests=[];stage.setPeers([])
    }
   }finally{watching=false;watchLater()}
  }
  async function run(action,payload={},submit=false){
   if(busy||!current())return
   const before=++epoch
   if(submit)setPending({action,id:desk.id,body:payload})
   busy=true;pop.setAttribute('aria-busy','true');updateStatus()
   let soon
   try{
    const data=await request(action,payload)
    if(!current()||before!==epoch)return
    if(action==='desks'){listDesks(data.list);return}
    updateDesk(data,action==='watch'||action==='open')
   }catch(e){
    if(!current()||before!==epoch)return
    if(e.code==='CB_SYNC')failedFull=true
    const unknown=online&&['OFFLINE','CANCELLED','CB_SYNC','SESSION'].includes(e.code)
    if(submit&&!unknown)forget()
    unshade()
    if(unknown){offline=true;soon=450}
    if(!desk){
     overlay('<h3>暂时没有打开同搭台</h3><p>'+esc(e.message||'请稍后再来。')+'</p>',
      btn('close','返回街上')+btn('load','打开当前同搭台','rotate-cw','cbPrimary'))
    }else if(e.code==='CB_CHANGED'){
     selection=null;finger=null;failedFull=true;soon=0
     preview(e.message,true)
    }else if(e.code==='CB_REPLAY'){
     selection=null;finger=null;preview(e.message,true)
    }else{
     preview(unknown&&pending?'没有收到回执，重新连接后会核对这一步。':e.message||'未能保存，请重试。',true)
    }
   }finally{
    if(active&&before===epoch){
     busy=false;pop.removeAttribute('aria-busy');updateStatus();watchLater(soon)
    }
   }
  }
  function load(id){
   const waiting=pending?.body.requestId
   run('watch',{id:pending?.id||id,pending:waiting})
  }
  function publish(job){
   if(!job||busy)return
   unshade()
   if(job.action==='open'||job.action==='move'||job.action==='undo')agreement=true
   run(job.action,job.body,true)
  }
  function submit(undo=false){
   if(!desk||busy||pending||(!undo&&!trial)||(undo&&!desk.undo))return
   const body={id:desk.id,seen:desk.version,requestId:nonce(),...(undo?{step:desk.undo}:{edit:edit()})}
   const job={action:undo?'undo':'move',body}
   if(online&&!agreement){
    confirming=job
    const summary=undo?'撤销自己的一步':space(selection)+' · '+reason
    overlay('<h3>把这一步发到同搭台？</h3><p class="cbPrompt">'+esc(summary)+'</p>'+
     '<p>同街伙伴能看到你的昵称和选格，也能接着修改这份设计。接下来每次确认或再点同一格，就会直接同步。街上的原作保持不变。</p>',
     btn('cancel','再想想')+btn('accept','确认并同步','check','cbPrimary'))
   }else publish(job)
  }
  function listDesks(list){
   overlay('<h3>街区同搭台</h3><p>每一张都可以接着搭。选择一张进入。</p><div class="cbDesks">'+
    list.map(d=>btn('load-'+d.id,'<div><b>#'+d.id+' '+esc(d.name)+'</b><small>'+C.tags[d.origin]+' · '+d.count+' 件 · 已改 '+d.version+' 步</small></div>'+
      '<span>'+(desk.id===d.id?'当前':d.people?d.people+' 人在搭':'进入')+'</span>','','','aria-pressed="'+(desk.id===d.id)+'"')).join('')+'</div>',
    btn('cancel','回去搭建')+btn('new','另开台','plus','cbPrimary'))
  }
  function newDesk(lot){
   const near=lot||game.near?.()
   const key=near?.key===undefined?'':String(near.key)
   const choices=lots.slice().sort((a,b)=>(b.key===key)-(a.key===key))
   overlay('<h3>另开一张台</h3><p>可以从空底板起步，或复制一件作品继续改造。原件不动。</p>'+
    '<label class="cbField">起点<select id="cbSource"><option value="blank">新底板 · 16 × 16</option>'+
     '<option value="desk">复制当前台 · '+esc(desk.name)+'</option>'+
     choices.map(l=>'<option value="'+l.key+'"'+(lot&&l.key===key?' selected':'')+'>街边 #'+(+l.key+1)+' · '+esc(l.name)+(key===l.key?'（当前）':'')+'</option>').join('')+'</select></label>'+
    '<div id="cbStarting"></div><label class="cbField">同搭台名称<input id="cbTitle" maxlength="18" placeholder="为这次共建起个名字"></label>'+
    '<p class="cbPrompt">'+(online?'确认后所有街坊都能看到和编辑新台，请避免写入隐私。':'新台将保存在当前浏览器。')+'本街最多 '+C.limit+' 张，不能删除。</p>',
    btn('cancel','取消')+btn('create',online?'确认开公共台':'开始练习','plus','cbPrimary'))
   function refresh(){
    const next=$('#cbSource').value
    const chosen=next==='desk'?desk:lots.find(l=>l.key===next)
    newSource=chosen?next==='desk'?{type:'desk',id:desk.id,version:desk.version}:{type:'lot',key:chosen.key,version:chosen.version}:{type:'blank'}
    $('#cbTitle').value=chosen?Array.from(chosen.name).slice(0,13).join('')+' · 同搭':'我们的新作品'
    $('#cbStarting').innerHTML=chosen?'<img src="'+game.preview(chosen.parts)+'" alt="起点预览"><b>'+chosen.parts.length+' 件 · '+B.revision(chosen.parts)+'</b>':''
   }
   $('#cbSource').onchange=refresh;refresh()
  }
  function create(){
   if(!newSource)return
   const field=$('#cbTitle')
   let name
   try{name=C.text(field.value)}
   catch(e){
    field.setCustomValidity(e.message);field.reportValidity()
    field.oninput=()=>field.setCustomValidity('')
    return
   }
   const body={name,source:newSource,requestId:nonce()}
   publish({action:'open',body})
  }
  function invite(){
   if(!A.inviteUrl)return note('请重新加入共建街区。',true)
   const url=new URL(A.inviteUrl)
   url.searchParams.set('play','cobuild');url.searchParams.set('desk',desk.id)
   const hash=new URLSearchParams(url.hash.slice(1))
   if(!where().home)hash.set('at',where().id)
   url.hash=hash.toString()
   const local=['localhost','127.0.0.1'].includes(url.hostname)
   overlay('<h3>一起来搭「'+esc(desk.name)+'」</h3><p>'+(local?'这是本机地址。请从局域网版打开，才能邀请其他设备。':'同一局域网的朋友可以直接进入这张台。请保持主机在线。')+'</p>'+
    '<input id="cbLink" readonly aria-label="同搭台邀请链接" value="'+esc(url.href)+'">'+
    '<p class="cbPrompt">链接也授予整个共建世界的访问权，包括编辑地块、查看图纸和提交待核价申请。只分享给信任的人。</p>',
    btn('cancel','返回')+btn('copy','复制链接','users','cbPrimary'))
   if(!local)window.StreetInvite?.attach($('#cbLink'),{scene:desk.name+' · 同搭台',notice:'进同一张台，自由创作和修改这份设计。'})
  }
  function takeHome(){
   if(desk.parts.length<2)return
   take={parts:desk.parts,name:desk.name,source:'双人同搭台'}
   overlay('<h3>带走这一版</h3><div class="cbWork"><img src="'+game.preview(take.parts)+'" alt="当前作品"><div><b>'+esc(take.name)+'</b><p>'+desk.count+' 件 · '+desk.revision+'</p></div></div>'+
    '<p>这里保留打开时的图纸，朋友的新改动会留在同搭台。收藏后可从作品架挑空地摆放，或放进小店。</p>'+
    (check.weak.length?'<p class="cbPrompt">有 '+check.weak.length+' 件支撑偏少，备料前请检查。</p>':'')+
    '<div class="cbExports">'+btn('guide','3D 跟拼','boxes')+btn('work','用料与上街','eye')+btn('post','寄图纸','mail')+btn('bag','材料篮','shopping-bag')+'</div>',
    btn('cancel','继续搭')+btn('save','收入作品架','shelf','cbPrimary'))
  }
  function output(op){
   const design=take,id=desk.id
   if(!design)return
   unshade()
   if(op==='save'&&shelf.saveWork(design))note('已收藏 '+design.name+' · '+B.revision(design.parts))
   if(op==='guide')guide(design,()=>open(id))
   if(op==='work')shelf.showcase(design,()=>open(id))
   if(op==='post')social.share(design)
   if(op==='bag')market.add(design)
  }
  function help(){
   overlay('<h3>一人起步，多人一起搭</h3><p>点格子试放，再点同一格或按底部按钮确认。「取样」可以复制积木的颜色、型号和方向。「镜像」按黄色虚线同时改两边。光面板封顶，不能再接积木。</p>'+
    '<p>绿色桌板之外的刻度、桌沿与标记只作展示。拖动旋转，双指或滚轮缩放，双指或按住 Shift 拖动平移。按方向键选格，R 转向，M 镜像，空格提交，Ctrl / ⌘ Z 撤销。</p>'+
    (online?'<p>朋友可以随时进入同一张台。点伙伴名签看他们选的格子，按「看这里」招呼大家。不同区域的改动可以合并，同格冲突时需要重新选格。</p>':'')+
    '<p>只可撤销最近 '+C.windowSize+' 次共建记录内自己的上一步。朋友后来改过同一片区域时，会保留他们的成果。另开新台可复制地块或整张同搭台。</p>',
    btn('cancel','知道了','check','cbPrimary'))
  }
  function handle(e){
   const b=e.target.closest('[data-cb]')
   if(!b||busy||!current()||b.disabled)return
   const op=b.dataset.cb,[k,v]=op.split('-')
   if(op==='close')return hide()
   if(op==='cancel')return unshade()
   if(op==='abandon'){
    forget();unshade();selection=null
    preview('保留主机进度。');watchLater(10);return
   }
   if(op==='retry')return publish(pending)
   if(k==='load'){unshade();load(v?+v:undefined);return}
   if(!desk||pending)return
   if(op==='help')return help()
   if(op==='desks')return run('desks')
   if(op==='new')return newDesk()
   if(op==='create')return create()
   if(op==='invite')return invite()
   if(op==='copy'){
    const field=$('#cbLink')
    field.focus();field.select()
    navigator.clipboard?.writeText(field.value).then(()=>{b.textContent='已复制'}).catch(()=>{b.textContent='请复制选中内容'})
    if(!navigator.clipboard)b.textContent='请复制选中内容'
    return
   }
   if(['in','out','top','reset'].includes(op))return stage.setView(op)
   if(['mode','rotate','mirror','family','part','color'].includes(k))return setBrush(k,v)
   if(op==='fast'){
    unshade();agreement=true;kind='add';selection=null
    rapid=true;setBrush('fast')
    return
   }
   if(op==='submit')return rapid&&!trial?setBrush('mode','add'):submit()
   if(op==='undo')return submit(true)
   if(op==='accept')return publish(confirming)
   if(op==='ping'&&selection){
    ping=true;finger=selection
    note('已标记 '+space(selection)+'。在线伙伴会看到「看这里」。')
    watchLater(5);return
   }
   if(op==='take')return takeHome()
   if(['guide','work','post','bag','save'].includes(op))return output(op)
  }
  function key(e){
   if(e.isComposing||!current()||!pop.open||busy||!desk||e.altKey||e.target.matches?.('input,select,textarea')||e.target.closest?.('.siZoom'))return
   if(e.code==='Escape'&&mask()&&!pending){e.preventDefault();unshade();return}
   if(mask()||pending)return
   if(e.ctrlKey||e.metaKey){
    if(e.code==='KeyZ'){e.preventDefault();if(!e.repeat)submit(true)}
    return
   }
   if(e.code==='KeyR'||e.code==='KeyM'){
    e.preventDefault()
    if(!e.repeat)setBrush(e.code==='KeyR'?'rotate':'mirror')
    return
   }
   if(e.code==='Space'&&trial){
    e.preventDefault();if(!e.repeat)submit();return
   }
   const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.code]
   if(d&&kind!=='pick'){
    e.preventDefault()
    const p=selection||finger
    select(p?go(p.x+d[0],p.z+d[1]):go(7,7),true)
   }
  }
  try{stage=streetCobuildScene({host:$('#cbScene'),choose:select,focus,look})}
  catch{pop.classList.remove('cbPop');hide();return notice('这台设备没有启动立体展示。')}
  pop.addEventListener('click',handle);window.addEventListener('keydown',key)
  cleanup(()=>{
   active=false;epoch++
   pop.removeEventListener('click',handle);window.removeEventListener('keydown',key)
   pop.classList.remove('cbPop','cbCovered');pop.removeAttribute('aria-busy')
   clearTimeout(timer);clearTimeout(hintTime);stage.dispose()
   if(online&&desk&&scope===identity())request('leave',{id:desk.id}).catch(()=>{})
  })
  toolsUI(true);load(initial)
 }
 return {open,from:lot=>open(null,lots[lot?.key]||lot),calls:{cobuild:()=>open()}}
}
})()
