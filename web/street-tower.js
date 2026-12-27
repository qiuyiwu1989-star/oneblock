// Joint creation is append-only. Draft pixels are local until the player
// explicitly confirms publication of a complete floor recipe.
;(function(){
'use strict'
const T=StreetTowerCore,A=StreetAPI,hub=T.create(B)
const $=s=>document.querySelector(s)
const nonce=(n=12)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('')
const hex=c=>LIB.e.colors[c].hex
const copy=d=>({...d,colors:d.colors.slice()})
const validId=n=>Number.isSafeInteger(n)&&n>0
function picture(pattern,colors){
 const bands=[]
 for(let y=0;y<5;y++)for(let x=0;x<8;){
  const index=pattern[y*8+x];let u=x+1
  while(u<8&&index===pattern[y*8+u])u++
  bands.push('<rect x="'+x+'" y="'+y+'" width="'+(u-x)+'" height="1" fill="'+hex(colors[+index])+'"/>')
  x=u
 }
 return '<svg viewBox="0 0 8 5" shape-rendering="crispEdges" aria-hidden="true" class="twPic">'+bands.join('')+'</svg>'
}
function chips(cs){return '<span class="twChips">'+cs.map(c=>'<i style="background:'+hex(c)+'"></i>').join('')+'</span>'}
window.streetTower=function({show,hide,notice,icon,esc,where,read,store,player,blocked,shelf,guide,social,market,cleanup,stamp}){
 const btn=(id,title,glyph='',cls='',attrs='')=>'<button type="button" data-tw="'+id+'" class="'+cls+'" '+attrs+'>'+(glyph?icon(glyph):'')+title+'</button>'
 const pressed=(key,b)=>$('[data-tw="'+key+'"]')?.setAttribute('aria-pressed',String(!!b))
 const identity=()=>[A.selfId,A.roomId,where().id].join('/')
 function open(raw){
  if(blocked?.())return notice('请先结束编辑或走出屋子。')
  if(A.invite()&&!A.selfId)return notice('请先重新加入邀请所在的街区。')
  const online=!!A.selfId,scope=identity(),address=A.roomId||'local:'+where().id
  const storage='tower:street:'+address,draftKey='tower:draft:'+address
  let profile
  if(online){
   const k='tower:profile:'+address
   profile=read(k)
   if(typeof profile!=='string'||!/^[a-f0-9]{48}$/.test(profile)){
    profile=nonce(24)
    if(!store(k,profile))return notice('还没有空间保存本机接力身份，请先腾出存储空间。')
   }
  }
  let active=true,busy=false,watching=false,error=false,generation=0,timer=0,frame=0,editing=false,dirty=false
  let tower=null,selected=0,model=null,draft=null,proposal='',history=[],pointer=null,ink=3,paintOpen=false
  let carry=false,dark=false,stage
  const current=()=>active&&scope===identity()
  const board=()=>tower?.floors.map(f=>f.design)||[]
  const intent=()=>({id:tower.id,seen:tower.version,requestId:proposal,design:copy(draft)})
  const likely=Number(raw)
  show('接力高塔','<section id="twHub" data-page="main">'+
    '<header class="twHeader"><div><b id="twName">正在看塔…</b><small id="twOnline"></small></div>'+
      btn('history','历届','book-open')+(online?btn('invite','邀请','users','twInvite'):'')+'</header>'+
    '<div id="twNotice" role="status" hidden></div>'+
    '<div class="twLayout"><div class="twLeft">'+
     '<div id="twStage"><div id="twScene"></div><div id="twRail"></div><div id="twFlag"></div>'+
      '<div class="twAngles">'+btn('all','全塔')+btn('focus','近看')+btn('back','背面')+btn('night','夜景','','','title="预览数字灯光，套装不含灯件"')+'</div></div>'+
     '<div id="twMetrics"></div></div><div id="twRight"><p>正在检查每层图纸…</p></div></div>'+
    '<div id="twShade" hidden></div></section>','<div id="twFooter"></div>',true)
  const pop=$('#pop'),hubEl=$('#twHub'),panel=$('#twRight')
  pop.classList.add('twPop')
  const local=()=>read(storage,T.empty())
  async function request(action,payload={}){
   if(online)return A.tower(action,{...payload,profile,editing})
   return hub.dispatch({state:local(),action,payload,me:{id:'me',name:player.name},commit:state=>store(storage,state)})
  }
  function note(s='',warning=false){
   const host=$('#twNotice')
   host.hidden=!s;host.textContent=s;host.classList.toggle('twWarning',warning)
  }
  const shade=()=>$('#twShade')
  function overlay(body,foot){
   shade().hidden=false
   shade().innerHTML='<section class="twModal" role="dialog" aria-modal="true"><div>'+body+'</div><div class="twButtons">'+foot+'</div></section>'
   pop.classList.add('twCovered')
   pop.querySelector('.body').inert=false
   for(const el of [$('.twHeader'),$('.twLayout'),$('#twFooter')])el.inert=true
   shade().querySelector('button')?.focus({preventScroll:true})
  }
  function unshade(){
   shade().hidden=true;shade().replaceChildren();pop.classList.remove('twCovered')
   for(const el of [$('.twHeader'),$('.twLayout'),$('#twFooter')])el.inert=false
  }
  function status(guests=[]){
   const others=guests.filter(g=>g.editing)
   const label=others.length?others[0].name+(others.length>1?'等 '+others.length+' 人':'')+'正在画':guests.length?guests.length+' 位朋友在看塔':'朋友可随时来接力'
   $('#twOnline').textContent=online?label:'本机接力 · 可以自己搭满八层'
  }
  function page(value){
   hubEl.dataset.page=value
   if(pop.clientWidth<695)pop.scrollTop=0
  }
  function watchLater(){
   clearTimeout(timer)
   if(!current()||!online)return
   timer=setTimeout(poll,2100)
  }
  async function poll(){
   if(!current())return
   if(document.hidden||!tower||busy||watching){watchLater();return}
   const mark=generation
   watching=true
   try{
    const previous=read(draftKey)
    const pending=previous?.waiting&&previous.id===tower.id?previous.requestId:undefined
    const data=await request('watch',{id:tower.id,version:tower.version,latest:tower.latest,pending})
    if(!current()||mark!==generation)return
    status(data.guests)
    if(error){error=false;note('已重新连上高塔。')}
    if(data.accepted&&pending===proposal&&read(draftKey)?.requestId===pending){
     accepted(data,pending);return
    }
    if(data.same)return
    const prev=tower.version
    tower=data
    if(data.version>prev){
     const actor=tower.floors.at(-1).actor
     if(!shade().hidden&&$('[data-tw="publish"]'))unshade()
     if(data.full){
      if(editing&&draft&&(dirty||pointer?.changed)){carry=true;persist()}
      pointer=null;editing=false;selected=data.version;page('main');right()
      note(actor+' 挂上最后一盏灯！'+(carry?'草稿已保留，可以带到下一座。':'高塔已经完成。'))
     }else{
      if(editing){
       $('#twLead').textContent=lead()
       note(actor+' 刚刚加了第 '+data.version+' 层。你的设计已移到第 '+(data.version+1)+' 层。')
      }else{selected=data.version;right();note(actor+' 加了第 '+data.version+' 层。点楼层可以近看。')}
     }
     render(data.version)
    }else{chrome();if(!editing)right()}
   }catch{
    if(current()&&mark===generation&&!error){error=true;note('暂时连不上主机。可继续设计，恢复连接后再发布。',true)}
   }finally{watching=false;watchLater()}
  }
  async function run(action,payload,done){
   if(busy||!current())return
   const before=++generation
   busy=true;pop.setAttribute('aria-busy','true')
   try{
    const data=await request(action,payload)
    if(!current()||before!==generation)return
    if(data.guests)status(data.guests)
    error=false;done(data)
   }catch(e){
    if(!current()||before!==generation)return
    unshade()
    note(e.message||'操作未成功，请稍后再试。',true)
    if(!tower)panel.innerHTML=btn('latest','打开正在建的塔','rotate-cw','primary')
    if(e.code==='TOWER_FULL')setTimeout(poll,0)
   }finally{
    if(active&&before===generation){busy=false;pop.removeAttribute('aria-busy');watchLater()}
   }
  }
  function persisted(){
   try{
    const p=read(draftKey)
    if(p&&validId(p.id)&&typeof p.requestId==='string'&&/^[a-f0-9]{24}$/.test(p.requestId)){
     if(typeof p.design?.name!=='string'||typeof p.design.note!=='string')return
     hub.validate({...p.design,name:'草稿',note:''})
     return p
    }
   }catch{}
  }
  function persist(waiting=false){
   if(!draft||!tower)return
   dirty=true
   if(!store(draftKey,{...intent(),waiting}))note('草稿仅在当前窗口里。请先腾出本机空间再离开。',true)
  }
  function chrome(){
   const t=tower,f=t.full,n=t.version
   $('#twName').textContent=t.name+'　'+n+' / '+T.goal
   $('#twFlag').classList.toggle('twHot',editing)
   $('#twFlag').textContent=editing?'试摆第 '+(n+1)+' 层 · 未发布':f?'八灯齐亮 · 已封顶':n?'已落成 '+n+' 层':'一楼等你来画'
   let links=''
   for(let j=T.goal;j>0;j--){
    const row=t.floors[j-1],drafted=j===n+1&&editing
    const marker=row?row.design.colors[3]:drafted?draft.colors[3]:null
    links+=btn('level-'+j,String(j),'','',(!row&&!drafted?'disabled ':'')+'aria-pressed="'+(editing?drafted:j===selected)+'" title="'+(row?esc(row.design.name):drafted?'当前草稿':'待接力')+'" aria-label="查看第 '+j+' 层"'+
     (marker==null?'':' style="--twLamp:'+hex(marker)+'"'))
   }
   $('#twRail').innerHTML=links
   $('#twMetrics').textContent=t.people+' 人留下作品 · '+t.relays+' 次换手 · '+(editing?'试摆共 ':'共 ')+(model?.parts.length||0)+' 件'
   $('#twFooter').innerHTML=editing?
    btn('visit','看已搭楼层','book-open')+btn('toggle',hubEl.dataset.page==='design'?'看全塔':'去画板','','twMobile')+
    btn('confirm','发布第 '+(n+1)+' 层','plus','sun'):
    (n?btn('save','收藏整塔','shelf')+btn('work','看用料','boxes'):'')+
    (f?btn(t.id===t.latest?'next':'latest',carry?'带草稿接力':t.id===t.latest?'开下一座':'去新塔','arrow-right','sun'):
      btn('edit',dirty?'继续画':'接力第 '+(n+1)+' 层','pencil-ruler','sun'))
  }
  function render(arrived=0){
   cancelAnimationFrame(frame);frame=0
   const plans=board()
   if(editing&&draft)plans.push({...draft,name:'待发布',note:''})
   model=hub.build(plans)
   stage.update(model,arrived,plans)
   if(arrived&&tower.full)night(true)
   chrome()
  }
  function showFloor(i){
   if(!tower||busy)return
   if(editing&&i===tower.version+1){zoom('focus');return}
   if(i<1||i>tower.version)return
   const needModel=editing
   selected=i;editing=false;page('main');right()
   if(needModel)render();else chrome()
   zoom('focus')
  }
  function zoom(mode){
   const focus=mode==='focus'
   stage.turn(mode,focus?(editing?tower.version+1:selected):-1)
   for(const key of ['all','focus','back'])pressed(key,mode===key)
  }
  function night(active){
   dark=active
   stage.night(active);$('#twStage').classList.toggle('twNight',active)
   $('[data-tw=night]').textContent=active?'日景':'夜景'
  }
  function visit(i){
   editing=false;selected=i||tower.version
   page('main');right();render();zoom('all')
  }
  function enter(data,resume=false){
   const saved=persisted(),use=saved&&(saved.id===data.id||resume||data.id===data.latest&&saved.id<data.id)
   if(tower&&tower.id!==data.id&&online)request('leave',{id:tower.id}).catch(()=>{})
   tower=data;history=[];ink=3;pointer=null;paintOpen=false;selected=data.version
   draft=use?copy(saved.design):null;dirty=!!draft;carry=!!(data.full&&draft)
   proposal=use&&saved.id===data.id?saved.requestId:nonce()
   editing=!data.full&&(!data.version||!!draft)
   if(editing&&!draft)draft=T.suggest(data)
   unshade();note()
   page('main');right();render();zoom('all');night(data.full)
   if(use&&resume&&!data.full){persist();note('草稿已带到这座塔上。确认后才会发布。')}
   else if(carry)note('这一座已经完成。你的草稿还在，可以带去下一座。')
   else if(use)note('上次的本机草稿已恢复。')
  }
  function openTower(id,resume=false){
   const saved=persisted()
   if(!id&&saved?.waiting)id=saved.id
   const pending=saved?.waiting&&id===saved.id?saved.requestId:undefined
   run('watch',{...(id?{id}:{}),pending},data=>{
    if(data.accepted&&pending&&read(draftKey)?.requestId===pending)accepted(data,pending)
    else enter(data,resume)
   })
  }
  function lead(){
   const prior=tower.floors.at(-1)
   if(!prior)return '在色格上画出高塔的标志。八层封顶，可以邀请朋友或自己接着搭。'
   return prior.design.note?prior.actor+' 留题　'+prior.design.note:'画窗前的风景，或者给下一位伙伴留个小谜题。'
  }
  function drawGrid(){
   const paint=$('#twPaint')
   if(!paint)return
   const ctx=paint.getContext('2d')
   for(let j=0;j<5;j++)for(let i=0;i<8;i++){
    const x=i*64,y=j*64,c=+draft.pattern[i+8*j]
    ctx.fillStyle=hex(draft.colors[c]);ctx.fillRect(x,y,64,64)
    ctx.strokeStyle='#12263624';ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,62,62)
    ctx.fillStyle='#0000001a';ctx.beginPath();ctx.arc(x+32,y+34,14,0,Math.PI*2);ctx.fill()
    ctx.fillStyle=hex(draft.colors[c]);ctx.beginPath();ctx.arc(x+32,y+31,14,0,Math.PI*2);ctx.fill()
    ctx.strokeStyle='#ffffff4a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x+32,y+31,14,Math.PI,Math.PI*1.75);ctx.stroke()
   }
  }
  function paints(){
   $('#twPens').innerHTML=draft.colors.map((c,i)=>btn('pen-'+i,'<i style="background:'+hex(c)+'"></i>'+['墙色','包边','玻璃','灯色'][i],'','','aria-pressed="'+(ink===i)+'"')).join('')
   $('#twMix').hidden=!paintOpen;pressed('mix',paintOpen)
   for(const c of B.swatches)pressed('color-'+c,c===draft.colors[ink])
   for(let j=0;j<T.facades.length;j++)pressed('glass-'+j,j===draft.window)
   for(let j=0;j<T.schemes.length;j++)pressed('scheme-'+j,T.schemes[j].slice(1).join()===draft.colors.join())
   $('#twMotifs').innerHTML=T.art.map((v,j)=>btn('art-'+j,picture(v.slice(1,6).join(''),draft.colors),'','','aria-label="'+v[0]+'" title="'+v[0]+'"')).join('')
   $('[data-tw=undo]').disabled=!history.length
   drawGrid()
  }
  function remember(){
   history.push(copy(draft))
   if(history.length>24)history.shift()
   proposal=nonce()
  }
  function refresh(){
   persist();paints()
   $('#twLabel').value=draft.name;$('#twNote').value=draft.note
   render()
  }
  function panelDesign(){
   panel.innerHTML='<div id="twLead"></div>'+
    '<div class="twDraw"><canvas id="twPaint" width="512" height="320" aria-label="8 乘 5 色格，拖动画图"></canvas>'+
    '<div id="twPens"></div></div>'+
    '<div class="twTools">'+btn('mix','调颜色')+btn('flip','左右翻')+btn('empty','清画布')+btn('undo','撤销')+'</div>'+
    '<div id="twMix">'+B.swatches.map(c=>btn('color-'+c,'','','','style="background:'+hex(c)+'" title="'+B.colors[c]+'" aria-label="'+B.colors[c]+'"')).join('')+'</div>'+
    '<div id="twMotifs"></div><div id="twThemes">'+T.schemes.map((v,j)=>btn('scheme-'+j,chips(v.slice(1)),'','','title="'+v[0]+'" aria-label="'+v[0]+'配色"')).join('')+'</div>'+
    '<div class="twGlass">'+T.facades.map((name,i)=>btn('glass-'+i,name)).join('')+'</div>'+
    '<div class="twInputs"><label>层名<input id="twLabel" maxlength="12" value="'+esc(draft.name)+'" placeholder="为你的楼层命名"></label>'+
    '<label>留题<input id="twNote" maxlength="36" value="'+esc(draft.note)+'" placeholder="送给下一位的灵感，可留空"></label></div>'
   $('#twLead').textContent=lead()
   const field=$('#twPaint')
   function place(e){
    const r=field.getBoundingClientRect()
    const x=Math.floor(8*(e.clientX-r.left)/r.width),y=Math.floor(5*(e.clientY-r.top)/r.height)
    if(x<0||x>7||y<0||y>4)return
    const last=pointer.last||[x,y],n=Math.max(1,Math.abs(x-last[0]),Math.abs(y-last[1]))
    let next=draft.pattern.split('')
    for(let i=1;i<=n;i++){
     const u=last[0]+Math.round((x-last[0])*i/n),v=last[1]+Math.round((y-last[1])*i/n)
     next[u+8*v]=String(ink)
    }
    pointer.last=[x,y]
    const pattern=next.join('')
    if(pattern===draft.pattern)return
    if(!pointer.changed){remember();pointer.changed=true}
    draft.pattern=pattern;drawGrid()
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(current())render()})
   }
   field.onpointerdown=e=>{
    if(pointer||busy||e.button!==0)return
    pointer={id:e.pointerId};field.setPointerCapture(e.pointerId);place(e)
   }
   field.onpointermove=e=>{if(pointer?.id===e.pointerId)place(e)}
   field.onlostpointercapture=field.onpointercancel=field.onpointerup=e=>{
    if(pointer?.id!==e.pointerId)return
    if(pointer.changed){persist();paints()}
    pointer=null
   }
   for(const [id,k] of [['#twLabel','name'],['#twNote','note']])$(id).oninput=e=>{
    draft[k]=e.target.value;proposal=nonce();persist()
   }
   paints()
  }
  function right(){
   hubEl.classList.toggle('twEditing',editing)
   if(editing){panelDesign();return}
   const row=tower.floors[selected-1]
   if(!row){
    panel.innerHTML='<div class="twEmpty"><h3>先点亮第一盏灯</h3><p>每人画一层，八层封顶。还没等到朋友时，可以自己接着搭。</p>'+btn('edit','去画第一层','pencil-ruler','primary')+'</div>';return
   }
   const d=row.design
   panel.innerHTML='<div class="twCard">'+picture(d.pattern,d.colors)+'<div><small>第 '+selected+' 层 · '+T.facades[d.window]+'</small>'+
   '<h3>'+esc(d.name)+'</h3><span>'+esc(row.actor)+(row.mine?' · 我':'')+(row.relay?' · 接棒':'')+'</span></div></div>'+
   (d.note?'<p class="twWish">'+esc(d.note)+'</p>':'')+
   '<div class="twBar"><b>楼层署名</b>'+(!tower.full?btn('borrow','借图案改一层'):'<small>参与 '+tower.people+' 人 · 我搭 '+tower.mine+' 层</small>')+'</div>'+
   '<div class="twEntries">'+tower.floors.map((f,j)=>btn('level-'+(j+1),'<span>'+(j+1)+'</span>'+picture(f.design.pattern,f.design.colors)+
    '<b>'+esc(f.design.name)+'</b><small>'+esc(f.actor)+(f.mine?' · 我':'')+'</small>','','','aria-pressed="'+(j+1===selected)+'"')).reverse().join('')+'</div>'+
   '<div class="twTake">'+btn('guide','3D 跟拼','boxes')+btn('share','寄图纸','mail')+btn('bag','材料篮','shopping-bag')+'</div>'+
   '<p class="twSmall">带走当前 '+tower.version+' 层、门厅和塔顶。'+(tower.full?'夜景只作展示，不含灯件。':'新楼层不会更改你的藏品。')+'</p>'
  }
  function edit(copyFrom=null){
   if(tower.full)return
   if(copyFrom){
    if(draft)remember()
    draft=copy(copyFrom);proposal=nonce();draft.name='我的'+Array.from(draft.name).slice(0,9).join('')
    draft.note='';persist()
   }
   if(!draft){draft=T.suggest(tower);proposal=nonce()}
   editing=true;paintOpen=false
   page('design');right();render();zoom(tower.version>=3?'focus':'all')
   note()
  }
  function replacePattern(index){
   const [name,...parts]=T.art[index]
   if(T.art.some(a=>a[0]===draft.name))draft.name=name
   if(T.art.some(a=>a[6]===draft.note))draft.note=parts[5]
   draft.pattern=parts.slice(0,5).join('')
  }
  function confirm(){
   let design
   try{design=hub.validate(draft)}
   catch(e){note(e.message,true);page('design');$('#twLabel').focus();return}
   draft=design;persist()
   overlay('<div class="twCard">'+picture(design.pattern,design.colors)+'<div><small>'+esc(tower.name)+'</small>'+
    '<h3>'+esc(design.name)+'</h3><span>'+T.facades[design.window]+' · '+model.ranges[tower.version+1].length+' 件</span></div></div>'+
    (design.note?'<p class="twWish">'+esc(design.note)+'</p>':'')+
    '<p>'+(online?'这一层、昵称和留题会公开给这条街的伙伴。有人同时发布时，将顺延到下一个空位。':'本机进度保存在当前浏览器。')+
    '发布后不能改写或移除，八层封顶后可以开新塔。</p>',btn('cancel','再画一画')+btn('publish','确认发布','check','sun'))
  }
  function accepted(data,requestId){
    unshade()
    const previous=read(draftKey)
    if(previous?.requestId===requestId)store(draftKey,null)
    tower=data;draft=null;proposal='';dirty=false;carry=false;history=[];pointer=null
    selected=data.accepted;editing=false;page('main');right();render(selected);zoom('all')
    if(data.accepted)stamp?.('tower')
    note((data.again?'这一层之前已发布。':data.moved?'有伙伴同时发布，设计顺延到第 '+selected+' 层。':'第 '+selected+' 盏灯亮了！')+
     (tower.full?' 八层封顶，带走全塔图纸吧。':online?' 可邀请朋友来接力。':' 再画一层，试试新配色。'))
  }
  function publish(){
   const p=intent()
   persist(true)
   run('stack',p,data=>accepted(data,p.requestId))
  }
  function archive(before){
   run('history',before?{before}:{},data=>{
    overlay('<h3>高塔名录</h3><p class="twSmall">每座塔保留楼层图案、署名与留题。点一座回去看看。</p><div class="twArchive">'+
     data.list.map(t=>btn('open-'+t.id,'<div><b>'+esc(t.name)+'</b><small>'+t.version+' 层 · '+t.people+' 人 · 我搭 '+t.mine+' 层</small></div>'+chips(t.marks))).join('')+'</div>',
     btn('cancel','返回')+(before?btn('history','回最新'):'')+(data.older?btn('older-'+data.list.at(-1).id,'更早的塔','chevron-left'):''))
   })
  }
  function invite(){
   if(!A.inviteUrl)return note('暂时无法生成邀请，请先重新加入共建街区。',true)
   const url=new URL(A.inviteUrl)
   url.searchParams.set('play','tower');url.searchParams.set('tower',tower.id)
   const hash=new URLSearchParams(url.hash.slice(1))
   if(!where().home)hash.set('at',where().id)
   url.hash=hash.toString()
   const localOnly=['127.0.0.1','localhost'].includes(url.hostname)
   overlay('<h3>邀请朋友来'+esc(tower.name)+'</h3>'+
    '<p>'+(localOnly?'这是本机地址。请从局域网版打开，才能邀请其他设备。':'朋友在同一可信网络打开链接就能看到这座高塔。请保持主机在线。')+'</p>'+
    '<input id="twLink" aria-label="高塔邀请地址" readonly value="'+esc(url.href)+'">'+
    '<p class="twWish">链接也授予整个共建世界的访问权，包括编辑地块、查看图纸和提交待核价申请。请只分享给信任的人。</p>',
    btn('cancel','返回')+btn('copy','复制邀请链接','users','primary'))
   if(!localOnly)window.StreetInvite?.attach($('#twLink'),{scene:tower.name+' · 接力高塔',notice:'给高塔画一层，再把灵感交给下一位。'})
  }
  function take(op){
   if(editing||!tower.version)return
   const work={name:tower.name+' · '+tower.version+'层',parts:model.parts,source:'接力高塔'}
   const id=tower.id
   if(op==='save'&&shelf.saveWork(work))note('整塔已收入作品架 · '+model.revision+'。以后加层不会改变这份图纸。')
   if(op==='work')shelf.showcase(work,()=>open(id))
   if(op==='guide')guide(work,()=>open(id))
   if(op==='share')social.share(work)
   if(op==='bag')market.add(work)
  }
  function step(e){
   const b=e.target.closest('[data-tw]')
   if(!b||b.disabled||busy||!current()||pointer)return
   const op=b.dataset.tw,[k,part]=op.split('-'),index=Number(part)
   if(op==='latest'){openTower(null,carry);return}
   if(!tower)return
   if(op==='cancel'){unshade();return}
   if(k==='open'){openTower(index);return}
   if(op==='history'||k==='older'){archive(index);return}
   if(op==='invite'){invite();return}
   if(op==='copy'){
    const field=$('#twLink');field.focus();field.select()
    navigator.clipboard?.writeText(field.value).then(()=>{b.textContent='已复制'}).catch(()=>{b.textContent='请复制选中内容'})
    if(!navigator.clipboard)b.textContent='请复制选中内容'
    return
   }
   if(op==='toggle'){page(hubEl.dataset.page==='design'?'main':'design');chrome();return}
   if(op==='confirm'){confirm();return}
   if(op==='publish'){publish();return}
   if(op==='visit'){visit();return}
   if(op==='edit'){edit();return}
   if(op==='borrow'){edit(tower.floors[selected-1]?.design);return}
   if(op==='next'){run('next',{id:tower.id},data=>enter(data,carry));return}
   if(k==='level'){showFloor(index);return}
   if(op==='night'){night(!dark);return}
   if(['work','save','guide','bag','share'].includes(op)){take(op);return}
   if(['all','focus','back'].includes(op)){zoom(op);return}
   if(!editing)return
   if(k==='pen'){ink=index;paints();return}
   if(op==='mix'){paintOpen=!paintOpen;paints();return}
   if(op==='undo'){
    if(history.length){draft=history.pop();proposal=nonce();refresh()}
    return
   }
   if(!['art','glass','color','scheme','flip','empty'].includes(k))return
   remember()
   if(k==='art')replacePattern(index)
   if(k==='glass')draft.window=index
   if(k==='color')draft.colors[ink]=index
   if(k==='scheme')draft.colors=T.schemes[index].slice(1)
   if(k==='flip')draft.pattern=draft.pattern.match(/.{8}/g).map(s=>s.split('').reverse().join('')).join('')
   if(k==='empty')draft.pattern='0'.repeat(40)
   refresh()
  }
  try{stage=streetTowerScene($('#twScene'),showFloor)}
  catch{pop.classList.remove('twPop');hide();return notice('这台设备没有启动立体展示。')}
  pop.addEventListener('click',step)
  cleanup(()=>{
   active=false;generation++
   cancelAnimationFrame(frame);clearTimeout(timer)
   pop.classList.remove('twPop','twCovered');pop.removeEventListener('click',step);pop.removeAttribute('aria-busy')
   stage.dispose()
   if(online&&tower&&scope===identity())request('leave',{id:tower.id}).catch(()=>{})
  })
  openTower(validId(likely)?likely:null)
 }
 return {open,calls:{tower:()=>open()}}
}
})()
