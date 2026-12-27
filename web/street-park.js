'use strict'
function streetPark({show,hide,btn,icon,esc,read,store,stamp,where,blocked,game,lots,player,branch,shelf,market,cleanup,money,notice}){
 const P=StreetParkPlan,R=StreetParkRides,A=StreetAPI
 const $=s=>document.querySelector(s)
 const localKey='pier-v1',markKey='pier-stubs-v1'
 const text=(v,n=15)=>esc(Array.from(String(v)).slice(0,n).join(''))
 const glyph=(p)=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'
 const ticket=glyph('<path d="M2 5h20v4a3 3 0 1 0 0 6v4H2v-4a3 3 0 1 0 0-6zm14 1v2m0 3v2m0 3v2"/>')
 const music=glyph('<path d="M7 18V5l14-3v13M7 9l14-3"/><ellipse cx="4.5" cy="18" rx="2.7" ry="2.3"/><ellipse cx="18.4" cy="15.2" rx="2.7" ry="2.3"/>')
 const wheel=glyph('<circle cx="12" cy="10" r="8"/><circle cx="12" cy="10" r="2"/><path d="M7 22l5-10 5 10M12 2v5M4 10h5m6 0h5M6.4 4.4l3.4 3.4m4.4 0 3.4-3.4"/>')
 const view=glyph('<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="4"/>')
 const mark=glyph('<path d="M12 2l2.9 6.4 6.9.8-5.1 5 1.3 7-6-3.5-6 3.5 1.3-7-5.1-5 6.9-.8Z"/>')
 const button=(k,t='',i='',c='',alt='')=>'<button type="button" data-pier="'+k+'" class="'+c+'"'+(alt?' title="'+esc(alt)+'" aria-label="'+esc(alt)+'"':'')+'>'+(i?i.startsWith('<')?i:icon(i):'')+t+'</button>'
 const names=['摩天轮','旋转木马','海盗船'],npcs=StreetFair.makers
 const sc=i=>LIB.e.colors[R.colors[i].main].hex
 function draft(){
  try{return P.validate(read(localKey,P.initial))}catch{return P.initial}
 }
 function open(focus,code,rest){
  if(blocked())return
  let design=rest?.design||P.decode(code,P.fromStreet(lots,where(),draft()))
  const first=Number.isInteger(focus)&&focus>=0&&focus<3
  let ride=first?focus:0,mode=first?'item':'all',drawer=rest?.drawer||'',scene,online=false,closed=false,waiting=false,leaving=false
  let busy=false,ready=false,thinking=false,source=rest?.source||'',lastPrompt='',detail='design',prior=[],locks=new Set()
  const solo={id:'local',avatar:player.avatar,name:player.name,ride:-1,seat:-1,kind:'',signalAge:-1,age:0}
  let self=solo.id,group=[solo],lastResp=0,sequence=0,version=0,shift=0,problem='',tally=Number(read(markKey,0))&7
  let raf=0,now=0,last=0,lastUpdate=0,lastBeat=0,t0=0,miss=0,partyUntil=0,nextSync=0,expires=0,viewTag='',friend='',musicOn=false,track
  let note='',sample=null
  const mine=()=>group.find(v=>v.id===self)||solo
  const rider=()=>mine().ride===ride&&mine().seat>=0
  const current=()=>scene.works[ride]
  const count=()=>Number(!!(tally&1))+Number(!!(tally&2))+Number(!!(tally&4))
  const recall=(tab='')=>()=>open(ride,'',{design,drawer:tab,source})
  const here=where(),lens=()=>mode==='seat'?'看全景':'跟拍我'
  const stepTime=()=>P.tap(ride,performance.now()-t0)
  const amount=()=>money(A.estimate(current().parts).unit_cents)
  show('海边游乐园','<div class="pierRoot">'+
   '<div id="pierStage" tabindex="-1" aria-label="拖动画面转动视角，点座舱上车"></div>'+
   '<header class="pierTop"><div>'+btn('close','','chevron-left','pierIcon','aria-label="离开游乐园" title="离开游乐园"')+'<div class="pierTitle"><small>'+wheel+' 海边游乐园</small><b id="pierName"></b></div></div>'+
   '<div class="pierActions">'+button('music','',music,'pierIcon','播放或暂停园内音乐')+button('light','','moon','pierIcon','切换灯光')+button('photo','','camera','pierIcon','保存游园照片')+
   button('group','<span id="pierTogether">邀请朋友</span>','users' , 'pierSocial','邀请朋友同乘')+'</div></header>'+
   '<div class="pierTickets">'+button('stub','<span id="pierMarks"></span>',ticket,'','查看集星券')+'</div>'+
   '<div id="pierPins"></div><section id="pierDeck"></section><div id="pierBar"></div><div id="pierModal"></div>'+
   '<div id="pierNote" role="status" hidden></div></div>','',true)
  $('#pop').classList.add('pierDialog')
  const root=$('.pierRoot'),stage=$('#pierStage'),deck=$('#pierDeck'),bar=$('#pierBar'),modal=$('#pierModal'),pins=$('#pierPins')
  try{
   scene=streetParkScene(stage,{select:i=>choose(i),pickSeat:(i,j)=>{if(!drawer)sit(i,j)}})
   scene.replace(design);scene.sync(group,self)
  }catch(e){
   console.error(e);scene?.dispose()
   return show('海边游乐园','<p>暂时不能打开 3D 游乐园，仍然可以查看拼搭图纸。</p>',btn('parkPattern','查看摩天轮','boxes','primary'))
  }
  function tell(msg,sec=2.7){
   if(closed)return
   const n=$('#pierNote');n.hidden=false;n.textContent=msg;expires=now+sec
  }
  function syncTitle(){
   $('#pierName').textContent=design.name
   $('[data-pier=light]').innerHTML=icon(design.light==='星夜'?'moon':'sun')
   $('#pierTogether').textContent=problem?'重连中':online?group.length+' 人同游':'邀请朋友'
   $('.pierSocial').classList.toggle('on',online)
   $('#pierMarks').textContent=tally===7?'领取纪念照':'集星券　'+count()+' / 3'
  }
  function cycleTime(){
   design={...design,light:P.lights[(P.lights.indexOf(design.light)+1)%3]}
   scene.replace(design);syncTitle();tell(design.light+'　·　'+design.shape+'烟花',1.5)
   if(drawer==='design')modalBody()
  }
  function update(){
   syncTitle();root.dataset.panel=drawer;root.dataset.view=mode
   const on=rider(),v=mine()
   const compact=matchMedia('(max-width:689px) and (orientation:portrait)').matches
   const focus=mode!=='all'||compact
   const tabs=[1,0,2]
   const switcher='<div class="pierRides">'+tabs.map(i=>button('ride:'+i,names[i]+(tally&1<<i?'<i>★</i>':''),'',ride===i?'on':'')).join('')+'</div>'
   const controls=button('item','图纸','boxes','pierLittle')+button('design','设计','spark','pierLittle')
   const getOn=button(on?'stand':'sit',on?'下车':'上车',on?'chevron-left':ticket,'pierGold')
   deck.innerHTML='<div class="pierRide">'+(focus?button('all','',view,'pierIcon','回到全景'):'')+switcher+getOn+'</div><div class="pierExtras">'+
    (on?button('lens',lens(),'eye','pierLittle'):'')+controls+'</div>'
   if(on){
    const hit=!!(tally&1<<ride)
    bar.innerHTML='<div class="pierGame">'+
     '<div><b>'+text(names[ride])+'　'+(mine().seat+1)+' 号座</b><small>'+(hit?'再来一次，点亮烟花':'星星碰到金色区域时点亮')+'</small>'+
     '<div class="pierRail"><i></i><span id="pierStar">'+mark+'</span></div></div>'+button('hit',hit?'烟花':'点亮',mark,'pierGold')+'</div>'+
     '<div class="pierActs">'+button('wave','挥手','smile')+button('heart','比心','heart')+button('seats','换座',ticket)+'</div>'
   }else{
    bar.innerHTML='<div class="pierIntro"><b>'+text(current().name)+'</b><span>点座舱或上车　·　集齐三颗星领双人纪念照</span></div>'+
     (v.seat>=0?button('mine','回到座位','person-standing'):button('seats','选座',ticket))
   }
   pins.innerHTML=(mode==='all'&&!compact?[1,0,2].map(i=>button('ride:'+i,names[i],'','pierPin')).join(''):'')+
    (mode==='seat'||drawer?'':group.filter(v=>v.ride>=0).map(v=>'<span class="pierTag" data-for="'+esc(v.id)+'">'+text(v.id===self?'我':v.name,8)+'</span>').join(''))
   scene.show(mode,ride,!!drawer)
   if(!drawer)stage.focus({preventScroll:true})
  }
  function anchored(){
   for(const b of pins.children){
    let i,j,k=0
    if(b.dataset.for){
     const f=group.find(q=>q.id===b.dataset.for)
     if(f){i=f.ride;j=f.seat;k=-29}
    }else i=+b.dataset.pier.split(':')[1]
    const point=i>=0?scene.screen(i,j):null
    b.hidden=!point||point[1]+k<66||point[1]+k>root.clientHeight-(rider()?187:136)
    if(!b.hidden)b.style.transform='translate(-50%, -50%) translate('+Math.round(point[0])+'px,'+Math.round(point[1]+k)+'px)'
   }
  }
  function showPanel(tab='',preserve=false){
   if(busy)return
   drawer=tab;note=''
   if(tab==='design'&&!preserve){detail='design';mode='item'}
   if(tab==='seats')mode='item'
   modalBody();update()
  }
  function choose(i){
   if(drawer||busy)return
   ride=i;mode='item';update()
  }
  function fill(list,id){
   const before=mine()
   group=list;self=id;lastResp=performance.now()
   const after=mine()
   scene.sync(group,self)
   const tag=JSON.stringify(group.map(q=>[q.id,q.name,q.ride,q.seat]))
   if(tag!==viewTag){
    viewTag=tag;update()
    if(['group','seats','stub'].includes(drawer))modalBody()
   }
   if(before.ride>=0&&after.ride<0&&mode==='seat'){mode='item';update()}
  }
  async function send(action,payload={}){
   if(!online)return false
   const ver=version,seq=++sequence,t=Date.now()
   try{
    const data=await A.park(action,payload)
    if(closed||ver!==version||seq<lastUpdate)return false
    lastUpdate=seq
    const skew=data.now-(t+Date.now())/2
    shift=lastResp?shift*.78+skew*.22:skew
    if(problem){problem='';syncTitle()}
    fill(data.peers,data.selfId)
    return true
   }catch(e){
    if(closed||ver!==version||seq<lastUpdate)return false
    if(action==='sync'){
     problem='暂时离线，正在重连';syncTitle()
     if(performance.now()-lastResp>6400&&group.length)fill([],self)
    }else tell(e.message||'游园状态暂时无法同步')
    return false
   }
  }
  function offline(){
   if(online)A.park('leave').catch(()=>{})
   online=false;version++;problem=''
  }
  async function join(){
   if(!A.selfId||waiting)return
   waiting=true
   if(online){
    const me=mine()
    offline()
    Object.assign(solo,{ride:me.ride,seat:me.seat,kind:'',signalAge:-1})
    fill([solo],solo.id)
   }else{
    version++;lastResp=0;online=true
    const prev=mine()
    const ok=await send('sync')
    if(!closed&&ok&&prev.ride>=0)await send('sit',{ride:prev.ride,seat:prev.seat})
   }
   waiting=false
   if(!closed){syncTitle();if(drawer==='group')modalBody()}
  }
  function occupants(i){return group.filter(q=>q.ride===i)}
  function circle(i){
   const tickets=occupants(i)
   return currentFor(i).seats.map((s,j)=>tickets.find(q=>q.seat===j)||null)
  }
  function currentFor(i){return scene.works[i]}
  async function sit(i,seat){
   if(busy||waiting||closed||drawer&&drawer!=='seats')return
   const map=circle(i)
   const best=map.findIndex(t=>!t)
   const j=seat??best
   if(j===-1)return tell('座位满了，可以先看看其他项目。')
   if(map[j]&&map[j].id!==self)return tell('这个座位已有乘客，试试另一个。')
   waiting=true
   if(online){
    const ok=await send('sit',{ride:i,seat:j})
    if(!ok||closed){waiting=false;return}
   }else{
    Object.assign(solo,{ride:i,seat:j,kind:'',signalAge:-1})
    scene.sync(group,self)
   }
   waiting=false;t0=performance.now();ride=i;mode='item';miss=0
   showPanel()
   tell('已上车　·　星星进金色区域后点「'+(tally&1<<ride?'烟花':'点亮')+'」',2.3)
  }
  async function stand(){
   if(waiting)return
   waiting=true
   if(online){
    const ok=await send('stand')
    if(!ok||closed){waiting=false;return}
   }else{solo.ride=solo.seat=-1;scene.sync(group,self)}
   waiting=false;mode='item';showPanel()
  }
  async function signal(kind){
   if(!rider())return
   if(online)await send('signal',{kind})
   else{solo.kind=kind;solo.signalAge=0;lastResp=performance.now()}
  }
  function catchStar(){
   if(!rider()||drawer||performance.now()-lastBeat<320)return
   lastBeat=performance.now()
   const b=stepTime()
   if(!b.hit&&miss<3){miss++;return tell(miss>=3?'给你一次加时机会，再点一次':'差一点，等星星到中间',1.2)}
   miss=0
   const had=tally
   tally|=1<<ride
   signal('star')
   scene.burst(P.shapes.indexOf(design.shape),[Math.cos(now*5)*19,19+Math.abs(Math.cos(now*5)*8),-20])
   if(had!==tally){
    store(markKey,tally);stamp('riding');update()
    if(tally===7){stamp('fireworks');partyUntil=now+4;tell('集星券满啦　·　点左上角领取双人积木纪念照',4.8)}
    else tell('点亮'+names[ride]+'　·　还差 '+(3-count())+' 颗星',2.8)
   }else tell('烟花送给你！',1.5)
  }
  function clockFrame(t){
   if(closed)return
   raf=requestAnimationFrame(clockFrame)
   if(document.hidden){last=0;return}
   if(last&&t-last<(scene.cpu?43:15))return
   const dt=last?Math.min(.12,(t-last)/1000):.035
   last=t;now+=dt
   if(expires<=now)$('#pierNote').hidden=true
   if(online&&t>nextSync&&!waiting&&!leaving){
    nextSync=t+480;leaving=true
    send('sync').finally(()=>leaving=false)
   }
   if(rider()){
    const star=$('#pierStar')
    if(star)star.style.left=(miss>=3?50:stepTime().pos*100)+'%'
   }
   const prior=new Set()
   for(const q of group){
    if(q.signalAge>=0){
     q.signalAge+=dt*1000
     if(q.kind==='star'&&q.signalAge<2500)prior.add(q.id)
    }
   }
   if(prior.size>1&&now>partyUntil){
    partyUntil=now+4;stamp('skyduet')
    tell('星星相遇　·　你们一起点亮了整片夜空',3.4)
   }
   if(partyUntil>now&&Math.floor(now*2)!==Math.floor((now-dt)*2))scene.burst(Math.floor(now*2)%3)
   scene.draw(now,dt,Date.now()+shift);anchored()
  }
  const close=button('back','','x','pierIcon pierCancel','返回游乐园')
  const top=t=>close+'<h2>'+t+'</h2>'
  const image=w=>'<img src="'+game.preview(w.parts)+'" alt="'+text(w.name)+'">'
  function seats(){
   return top('挑一个座位')+'<p>点空座，或直接点画面里的座舱。也可以换一台设施。</p>'+
    [0,1,2].map(i=>'<h3>'+R.rides[i]+'</h3><div class="pierSeatList">'+circle(i).map((q,j)=>button('seat:'+i+':'+j,'<b>'+(j+1)+'</b><small>'+(q?q.id===self?'我':text(q.name,5):'空座')+'</small>','',q?'pierReserved':'')).join('')+'</div>').join('')+
     (mine().seat>=0?button('stand','先下车','chevron-left','pierFull'):'')
  }
  function reception(){
   const local=/^http:\/\/(127\.|localhost)/.test(A.inviteUrl)
   return top('约朋友来玩')+'<p>一起选座、挥手、拍合照。两人在 2.5 秒内点亮星星，会放出一场特别的烟花。</p>'+
    (!A.selfId?'<p>离线可以独自体验。和朋友玩请用「启动共建.command」进入联机街区。</p>':
     '<p class="pierMini">同游会向这条街上的同游玩家分享昵称、人仔、座位和动作。离开后停止显示。</p>'+
     button('join',online?'退出同游':'开启同游','users','pierFull '+(online?'':'pierGold'))+
     (online?'<h3>园内乘客　'+group.length+'</h3>'+(problem?'<p>'+esc(problem)+'</p>':'')+
      group.map(q=>'<div class="pierGuest"><i style="background:'+LIB.e.colors[q.avatar.shirt].hex+'"></i><b>'+text(q.name,10)+(q.id===self?'　我':'')+'</b><span>'+(q.seat<0?'逛游乐园':names[q.ride]+' '+(q.seat+1)+' 号')+'</span></div>').join(''):'')+
     '<p>分享这套配色、灯光和所选项目。好友打开后点「开启同游」。'+(local?'当前服务仅限本机打开。':'')+'</p>'+
     '<p class="pierMini">持链接的人能改建、提交待核价单，只分享给可信网络内的熟人。未发布的故事不会随邀请传送。</p>'+
     button('copy','复制同游邀请','mail','pierFull pierMint')+'<input id="pierUrl" aria-label="本园邀请地址" readonly hidden>')
  }
  function collection(){
   const crew=[...group.filter(q=>q.id!==self),...npcs.map((v,i)=>({...v,id:'npc'+i}))]
   const mate=crew.find(v=>v.id===friend)||crew[0]
   friend=mate.id
   const done=tally===7
   sample=done?StreetParkPrize.build(player.avatar,mate.avatar,P.colors.indexOf(design.ship)):null
   return top('海岸集星券')+'<p>每个项目乘坐一次，等星星进到金色区域，按空格或点「点亮」。三项集齐，就能领双人纪念照图纸。</p>'+
    '<div class="pierStubs">'+[1,0,2].map(i=>button('go:'+i,'<span>'+names[i]+'</span>'+mark+'<b>'+(tally&1<<i?'已点亮':'去乘坐')+'</b>','',tally&1<<i?'pierWon':'')).join('')+'</div>'+
    (!done?'<p>和朋友一同点亮星星，还有特别的烟花。</p>':'<h3>海盗船双人纪念照</h3><p>挑一位同游的乘客或街坊，拼出你们的造型。</p>'+
     '<div class="pierChips">'+crew.map((q,i)=>button('pal:'+i,text(q.name,8),'',friend===q.id?'on':'')).join('')+'</div>'+
     '<div class="pierSouvenir">'+image(sample)+'</div>'+
     '<p class="pierMini">'+sample.parts.length+' 件　·　演示 '+money(A.estimate(sample.parts).unit_cents)+'</p>'+
     button('reward','收藏纪念照图纸','heart','pierFull pierGold'))
  }
  function price(){
   return top(text(current().name))+'<p>'+esc(current().story)+'</p><div class="pierSample">'+image(current())+'</div>'+
    '<div class="pierCost"><b>'+current().parts.length+' 件　·　'+B.steps(current().parts).length+' 步</b><strong>演示 '+amount()+'</strong></div>'+
    '<p class="pierMini">图纸包含固定支撑。实体为静态展示件，运动、乘客和园区装饰只在游戏里出现。</p>'+
    '<div class="pierPair">'+button('kit','看图纸','boxes')+button('single','加材料篮','shopping-bag','pierGold')+'</div>'+
    button('design','改造整座游乐园','spark','pierFull')
  }
  function edit(){
   const frozen=k=>button('lock:'+k,'',locks.has(k)?'lock':'lock-open','pierLock '+(locks.has(k)?'on':''),locks.has(k)?'解除锁定':'小砌改稿时锁定')
   const tabs='<div class="pierChips pierTabs">'+[['design','改涂装'],['ai','小砌编排'],['story','游园故事'],['order','建成新街']].map(([k,t])=>button('tab:'+k,t,'',detail===k?'on':'')).join('')+'</div>'
   const options=(key,title)=>'<div class="pierRow"><b>'+title+'</b>'+frozen(key)+'<div class="pierChips">'+P.enums[key].map((s,i)=>button('pick:'+key+':'+i,s,'',design[key]===s?'on':'')).join('')+'</div></div>'
   const part=detail==='design'?
    P.fields.map((key,i)=>'<div class="pierRow"><b>'+names[i]+'</b>'+frozen(key)+'<div class="pierChips pierColors">'+P.colors.map((s,j)=>button('pick:'+key+':'+j,'<i style="background:'+sc(j)+';box-shadow:inset 0 -9px 0 '+LIB.e.colors[R.colors[j].trim].hex+'"></i>','',design[key]===s?'on':'',s)).join('')+'</div></div>').join('')+
    options('light','光线')+options('shape','烟花')+'<p class="pierMini">点颜色立即试搭。锁定的选项会在小砌重新编排时保留。</p>'+
    '<div class="pierPair">'+button('undo','撤回','orbit')+button('tab:ai','写一句愿望','spark','pierGold')+'</div>':
    detail==='story'?'<div class="pierLines">'+Object.keys(P.words).map((k,i)=>'<label>'+['游乐园名字','开场白','左边　·　旋转木马','中间　·　摩天轮','右边　·　海盗船'][i]+(i?'<textarea class="pierField" data-key="'+k+'" maxlength="'+P.words[k]+'" rows="2">'+esc(design[k])+'</textarea>':'<input class="pierField" data-key="name" maxlength="12" value="'+esc(design.name)+'">')+'</label>').join('')+'</div>'+
    '<div class="pierPair">'+button('read','更新故事','check')+button('readNext','去开园','map-pin','pierGold')+'</div>':
    detail==='ai'?'<p>选一个园名，编三封信，安排灯光和烟花。先在这里试演，再决定要不要把它变成一条新街。</p>'+
     '<textarea id="pierPrompt" maxlength="180" rows="3" aria-label="编排心愿" placeholder="给妹妹过生日，谜底是橘猫。薄荷绿摩天轮，落日时放心形烟花。">'+esc(lastPrompt)+'</textarea>'+
     '<div class="pierChips pierIdeas">'+['橘猫庆生','海边相遇','小小追星队'].map((s,i)=>button('idea:'+i,s)).join('')+'</div>'+
     '<p class="pierMini">'+(ready?'本机模型只接收心愿和游园方案，生成约需几秒。':'当前可用离线主题样板。装好本机模型后，在主机联机版可以让小砌写新故事。')+
     (locks.size?'　已锁定 '+locks.size+' 项。':'')+'</p>'+
     '<div class="pierPair">'+button('fast','主题样板','orbit')+(ready?button('model','请小砌编排','spark','pierGold'):'')+'</div>'+
     (source?'<h3>'+text(design.name)+'</h3><p>'+text(design.opening,48)+'</p>'+button('tab:story','看三封信','mail','pierFull'):''):
    recap()
   return top('我的游园会')+tabs+part+
    (detail==='order'?'':button('save','存到本机并试演','save','pierFull pierMint'))+
    '<div id="pierFeedback" role="status">'+esc(thinking?'小砌正在写信和挑配色…':note||source)+'</div>'
  }
  function recap(){
   const {set,quote}=P.compile(design)
   return '<h3>'+text(design.name)+'</h3><p>'+text(design.opening,48)+'</p>'+
    '<div class="pierPreview">'+set.works.map((v,i)=>button('see:'+i,image(v)+'<span>'+text(v.name.split(' · ')[0],9)+'</span><small>'+v.parts.length+' 件</small>')).join('')+'</div>'+
    '<div class="pierCost"><b>'+set.count+' 件</b><strong>演示合单 '+money(quote.total_cents)+'</strong></div>'+
    button('bundle','三件一起加材料篮','shopping-bag','pierFull')+
    '<p>在一个新坐标摆下三台设施，留五块空地。朋友可以进入游乐园，也能在街上改建。靠近设施按 R 开玩。</p>'+
    '<p class="pierMini">'+(A.selfId?'同一邀请下的街坊能看到三件作品、园名、三封信和开场白。':'只保存在本机。')+'请自行检查公开文字。游戏中的配乐、乘客和烟花不会写入图纸。</p>'+
    button('publish',A.selfId?'创建共建新街':'创建本机新街','map-pin','pierFull pierGold')
  }
  function modalBody(scroll=false){
   if(closed)return
   const old=scroll?$('.pierPanel')?.scrollTop||0:0
   modal.innerHTML=drawer?'<article class="pierPanel">'+({seats,group:reception,stub:collection,item:price,design:edit})[drawer]()+'</article>':''
   if(drawer){
    $('.pierPanel').scrollTop=old
    if(thinking||busy)for(const b of modal.querySelectorAll('button:not(.pierCancel),textarea'))b.disabled=true
    if($('#pierPrompt'))$('#pierPrompt').oninput=e=>lastPrompt=e.target.value
   }
  }
  function setPlan(v,origin,add=true){
   if(add)prior=[...prior.slice(-11),{design,source}]
   design=P.validate(v);source=origin||'';scene.replace(design)
   note='';update();modalBody(true)
  }
  function save(){
   return store(localKey,design)
  }
  function readLines(){
   if(drawer!=='design'||detail!=='story')return true
   const copy={...design}
   for(const f of document.querySelectorAll('.pierField'))copy[f.dataset.key]=f.value
   try{
    const plan=P.validate(copy)
    if(JSON.stringify(design)!==JSON.stringify(plan))setPlan(plan,'手写故事')
    return true
   }catch(e){tell(e.message);return false}
  }
  function setChoice(key,i){
   const choice=P.enums[key]?.[i]
   if(!choice)return
   const id=P.fields.indexOf(key)
   if(id>=0){ride=id;mode='item'}
   setPlan({...design,[key]:choice},'亲手设计')
   if(key==='shape')scene.burst(i)
  }
  async function generate(fast){
   if(thinking)return
   const wish=lastPrompt.trim()||'给妹妹过生日，谜底是橘猫。薄荷绿摩天轮，落日时放心形烟花。'
   thinking=true;modalBody()
   const before=design,hold=[...locks]
   try{
    const {plan,source:by}=fast?{plan:null,source:'离线主题样板'}:await A.parkPlan(wish,before,hold)
    if(closed||drawer!=='design'||detail!=='ai'||design!==before)return
    const v=P.make(wish,before,plan,hold)
    P.compile(v)
    thinking=false;detail='story';setPlan(v,by);scene.burst()
    tell('新方案已试演，可以改写每封信')
   }catch(e){note=e.message||'暂时不能编排，请尝试主题样板。'}
   finally{thinking=false;if(!closed&&drawer==='design')modalBody()}
  }
  async function publish(){
   if(busy||blocked())return
   busy=true;modalBody()
   try{
    const {set}=P.compile(design),world=StreetSeries.world(set)
    if(await branch(world)){
     save();stamp('parkBuilder');hide()
     notice('抵达'+design.name+'！靠近设施按 R 开玩，也可以点寻信手账找三封信。')
    }
   }catch(e){if(!closed)tell(e.message)}
   finally{busy=false;if(!closed)modalBody()}
  }
  async function share(){
   if(!A.inviteUrl)return
   const link=new URL(A.inviteUrl)
   link.searchParams.set('play','park');link.searchParams.set('ride',ride);link.searchParams.set('show',P.encode(design))
   const h=new URLSearchParams(link.hash.slice(1));h.set('at',here.id);link.hash=h.toString()
   try{await navigator.clipboard.writeText(link.href);tell('邀请已复制，请只发给熟悉的街坊。')}
   catch{const el=$('#pierUrl');if(el){el.value=link.href;el.hidden=false;el.select()}}
  }
  async function toggleMusic(){
   if(!track){track=new Audio('web/street-park-theme.wav');track.loop=true;track.volume=.32}
   try{
    if(musicOn)track.pause();else await track.play()
    musicOn=!musicOn
    if(!closed)$('[data-pier=music]').classList.toggle('on',musicOn)
   }catch{tell('配乐暂时无法播放。')}
  }
  function shoot(){
   const a=document.createElement('a');a.href=scene.image();a.download=design.name+'-'+names[ride]+'.jpg'
   a.click();tell('已拍下这次游园的画面')
  }
  function act(k){
   if(closed||busy)return
   const [cmd,id,n]=k.split(':')
   if(thinking&&cmd!=='back')return
   switch(cmd){
    case 'back':return showPanel()
    case 'ride':return choose(+id)
    case 'all':mode='all';scene.reset();return update()
    case 'item':case 'design':case 'seats':case 'group':case 'stub':return showPanel(cmd)
    case 'seat':return sit(+id,+n)
    case 'stand':return stand()
    case 'sit':return sit(ride)
    case 'go':showPanel();choose(+id);return sit(+id)
    case 'mine':return choose(mine().ride)
    case 'lens':mode=mode==='seat'?'item':'seat';return update()
    case 'join':return join()
    case 'copy':return share()
    case 'light':return cycleTime()
    case 'photo':return shoot()
    case 'music':return toggleMusic()
    case 'wave':case 'heart':return signal(cmd)
    case 'hit':return catchStar()
    case 'pal':{
     const others=group.filter(q=>q.id!==self)
     friend=others[id]?.id||'npc'+(+id-others.length)
     return modalBody(true)
    }
    case 'reward':
     if(sample&&shelf.saveWork(sample)){stamp('parkphoto');shelf.showcase(sample,recall('stub'))}
     return
    case 'kit':return shelf.showcase({...current(),source:'海边游乐园'},recall('item'))
    case 'single':return market.add(current())
    case 'tab':if(!readLines())return;detail=id;note='';return modalBody()
    case 'pick':return setChoice(id,+n)
    case 'lock':if(locks.has(id))locks.delete(id);else locks.add(id);return modalBody(true)
    case 'undo':{
     const old=prior.pop()
     if(old)setPlan(old.design,old.source,false);else tell('还没有改动')
     return
    }
    case 'read':if(readLines())tell('已更新故事');return
    case 'readNext':if(readLines()){detail='order';modalBody()}return
    case 'save':if(readLines()&&save()){showPanel();tell('已保存在这台设备上')};return
    case 'idea':lastPrompt=['给妹妹过生日，谜底是橘猫。薄荷绿摩天轮，落日时放心形烟花。','和好朋友在海边重逢。星夜、紫色木马，找一枚有秘密的贝壳。','三个人一起去寻找一颗走丢的小星星，海盗船用柠檬黄。'][id];return modalBody()
    case 'model':case 'fast':return generate(cmd==='fast')
    case 'publish':return publish()
    case 'bundle':return market.bundle(P.compile(design).set.works,recall('design'))
    case 'see':return shelf.showcase(P.compile(design).set.works[id],recall('design'))
   }
  }
  root.onclick=e=>{const b=e.target.closest('[data-pier]');if(b&&!b.disabled)act(b.dataset.pier)}
  function key(e){
   if(e.key==='Escape'&&(drawer||busy)){
    e.preventDefault();if(!busy)showPanel()
    return
   }
   if(drawer||busy||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat)return
   if(e.code==='Space'||e.code==='Enter'){
    if(e.target.closest('button')&&e.target!==$('[data-pier=hit]'))return
    e.preventDefault();act(rider()?'hit':'sit')
   }
   if(/^Digit[123]$/.test(e.code))choose([1,0,2][Number(e.code.at(-1))-1])
   if(e.code==='KeyC')act('photo')
   if(e.code==='KeyV')act(rider()?'lens':'all')
  }
  const visibility=()=>{if(!track)return;if(document.hidden)track.pause();else if(musicOn)track.play().catch(()=>{})}
  document.addEventListener('keydown',key)
  document.addEventListener('visibilitychange',visibility)
  cleanup(()=>{
   closed=true;offline();cancelAnimationFrame(raf)
   track?.pause();if(track){track.removeAttribute('src');track.load()}
   scene.dispose()
   document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility)
  })
  if(A.selfId)A.writer().then(info=>{
   ready=!!info.ready
   if(!closed&&drawer==='design'&&detail==='ai'&&!thinking)modalBody(true)
  }).catch(()=>{})
  if(drawer)modalBody()
  update();clockFrame(performance.now())
 }
 function visit(l){
  if(!l)return false
  const match=P.recognize(l.parts)
  if(!match)return false
  const v=P.fromStreet(lots,where(),draft());v[P.fields[match.ride]]=P.colors[match.color]
  open(match.ride,P.encode(v))
  return true
 }
 return {open,visit,calls:{park:()=>open(),parkPattern:()=>shelf.showcase(R.build({ride:0,color:0}))}}
}
