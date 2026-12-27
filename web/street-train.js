'use strict'
function streetTrain({show,hide,btn,icon,esc,read,store,stamp,where,blocked,game,player,shelf,market,cleanup,money,notice,travel}){
 const A=StreetAPI,C=StreetTrainCars,R=RailJourney,W=StreetWorld
 const $=s=>document.querySelector(s)
 const short=(s,n=10)=>esc(Array.from(String(s)).slice(0,n).join(''))
 const ticketKey='railway-book-1',configKey='railway-train-1'
 const item=(cmd,title,glyph='',cls='',desc='',disabled=false)=>'<button type="button" data-rail="'+cmd+'" class="'+cls+'"'+(desc?' title="'+esc(desc)+'" aria-label="'+esc(desc)+'"':'')+(disabled?' disabled':'')+'>'+(glyph?icon(glyph):'')+title+'</button>'
 const iconBtn=(cmd,glyph,alt)=>item(cmd,'',glyph,'rlIcon',alt)
 const swatch=n=>LIB.e.colors[C.colors[n].main].hex
 const saveImage=(url,title)=>{const a=document.createElement('a');a.href=url;a.download=title+'.jpg';a.click()}
 const seedFor=style=>Math.floor(Math.random()*702144852)*6+style
 const memory=()=>{const rows=read(ticketKey,[]);return Array.isArray(rows)?rows.filter(x=>R.decode(x?.code)&&Number.isInteger(x.bells)&&x.bells>=1&&x.bells<=7).slice(0,72):[]}
 function open(recall=null,invited=false){
  if(blocked())return
  const save=read(configKey,{}),at=where()
  let queue=(Array.isArray(save?.queue)&&save.queue.length?save.queue:[{car:1,color:1},{car:3,color:2},{car:4,color:5}]).slice(0,6).map(R.car)
  let engine=Number.isInteger(save?.engine)&&C.colors[save.engine]?save.engine:0
  let picked=1,localStyle=at.style,seed=seedFor(localStyle),clock0=performance.now()
  let frame=R.timing(6400),formation=null,formed='',stage,loading=false,modal=recall?.modal||'',snapshot='',view=0,live=false
  let current=null,packet=null,mode='ready',lastRound=-1,oldPeople='',lastBells=0,deadline=0,cards=memory(),travelling=false
  let running=0,session=0,lastWrite=0,seen=0,shut=false,nextPing=0,ping=false,offset=0,latest=0,seq=0,claim=false
  let previewTicket=null,archive=null,crewLast='',crewVote='',oldCount=0
  const my=()=>packet?.people.find(p=>p.id===packet.selfId)
  const source=()=>live?'共乘':mode==='run'?'独行':'编组'
  const price=w=>money(A.estimate(w.parts).unit_cents)
  const rows=()=>live?packet.people.map(p=>R.car(p)):queue
  const serial=()=>mode==='run'?packet.round:0
  const flavor=()=>mode==='run'?packet.style:localStyle
  const head=()=>live?packet.seed%6:engine
  const code=()=>R.ticket(packet)
  const currentWork=()=>formation.works[picked]||formation.works[0]
  const active=()=>mode==='run'
  const after=()=>open()
  const label=i=>i===0?'车头':live?(packet.people[i-1]?.id===packet.selfId?'我的车厢':short(packet.people[i-1]?.name||'朋友',6)):'第 '+i+' 节'
  show('环岛小火车','<div class="rlRoot"><div id="rlStage" tabindex="-1" aria-label="行进中的列车。拖动环看，点车辆近看，信号灯亮时按空格鸣笛。"></div>'+
   '<div class="rlTop"><div class="rlTitle">'+btn('close','','chevron-left','rlIcon','title="回街上" aria-label="回街上"')+'<div><b>环岛小火车</b><small id="rlFrom"></small></div></div>'+
   '<div class="rlTools">'+iconBtn('photo','camera','拍一张列车照')+item('lens','<span id="rlView">镜头</span>','eye','','切换镜头')+
   item('book','<span>车票</span>','book-open','','车票收藏册')+item('friend','<span id="rlHeads">同乘</span>','users','rlCrew','和朋友一起坐火车')+'</div></div>'+
   '<div id="rlStation"></div><div id="rlNotice" role="status" hidden></div><div id="rlCorner"></div>'+
   '<div id="rlClock" hidden><div class="rlClockHead"><small>沿途信号</small><span id="rlScore"></span></div><div class="rlTrack">'+R.beats.map((n,i)=>'<i id="rlBeat'+i+'" style="left:'+n/R.duration*100+'%"></i>').join('')+'<u id="rlNow"></u></div></div>'+
   '<div id="rlBottom"></div><section id="rlSheet" hidden></section></div>','',true)
  $('#pop').classList.add('rlDialog')
  const root=$('.rlRoot'),sheet=$('#rlSheet'),bottom=$('#rlBottom')
  const tell=(s,delay=3300)=>{
   if(shut)return
   const n=$('#rlNotice');n.hidden=!s;n.textContent=s;deadline=performance.now()+delay
  }
  function lens(v,i=picked){
   picked=Math.min(i,formation.works.length-1)
   view=v;stage.lens(view,picked)
   $('#rlView').textContent=['跟拍','近看','全列','车头'][view]
   if(!modal)drawDock()
  }
  function fleet(force=false){
   const c=rows(),v=JSON.stringify([c,head()])
   const key=[flavor(),serial(),seed,v].join(':')
   if(key===snapshot&&!force)return
   if(v!==formed){
    formation=R.compile(c,head());formed=v;picked=Math.min(picked,formation.works.length-1)
   }
   current=R.journey(seed,serial(),flavor())
   stage.set(formation,flavor(),current)
   snapshot=key
   labels()
   drawDock()
  }
  function labels(){
   $('#rlHeads').textContent=live?packet.people.length+' 人':'同乘'
   $('#rlFrom').textContent=source()+' · '+formation.works.length+' 段轨道'
   $('#rlStation').innerHTML='<small>'+icon('map-pin')+(mode==='ready'?'首站':'第 '+(packet.round+1)+' 站')+'　/　'+W.styles[flavor()]+'</small><b>'+short(current.name)+'</b>'+
    (active()?'<span id="rlTimer"></span>':'')
   $('#rlClock').hidden=!active()
  }
  function updateLocal(){
   if(mode==='run'&&!live)Object.assign(my(),queue[0])
   store(configKey,{queue,engine});fleet();lens(1,picked);showSheet('edit')
  }
  function rebuild(){
   if(shut)return
   fleet(true);drawDock()
   if(modal)showSheet(modal)
  }
  function coachButtons(){
   return '<div class="rlCars">'+formation.works.map((w,i)=>item('car:'+i,'<small>'+label(i)+'</small><b>'+C.cars[w.config.car]+'</b>','',i===picked?'rlOn':'',w.name)).join('')+'</div>'
  }
  function drawDock(){
   if(shut||!formation)return
   root.classList.toggle('rlAboard',active())
   const pickedName=currentWork().name
   const selected=item('edit','<span><small>'+label(picked)+'　/　'+currentWork().parts.length+' 件</small><b>'+short(pickedName,16)+'</b></span>'+icon('chevron-right'),'','rlChoice','查看车厢与轨道')
   $('#rlCorner').innerHTML=active()?item('stop','在这站下车','map-pin','rlExit'):''
   if(!active()){
    bottom.innerHTML='<div class="rlIntro"><div class="rlLead"><small>一人带一节车厢</small><h2>沿海出发，下一站听你的</h2><p>灯亮时鸣笛，收下沿途车票。投票决定下一片风景。</p></div>'+
     '<div class="rlLaunch">'+item('board','朋友同乘','users','rlWhite')+item('start','自己出发','arrow-right','rlYellow')+'</div></div>'+
     '<div class="rlBar">'+selected+'<div class="rlSide">'+item('route','换首站','map')+item('edit','编组','settings-2')+item('model','图纸与价格','boxes')+'</div></div>'
   }else{
    bottom.innerHTML='<div class="rlDriver">'+item('vote','<small>票选下一站</small><span id="rlDirection"></span>','map','rlVote')+
     '<button type="button" data-rail="ring" id="rlRing" aria-label="鸣笛"><b>'+icon('spark')+'<span id="rlCall">鸣笛</span></b><small id="rlHint"></small></button>'+
     item('model','<small>查看图纸</small><b>'+formation.works.length+' 段列车</b>','boxes','rlVote')+'</div>'
    updateHud()
   }
   for(const b of root.querySelectorAll('.rlTop button[data-rail],#rlBottom button[data-rail]'))b.disabled=waiting()
  }
  const waiting=()=>loading||travelling
  const text=(s,t)=>{const el=$(s);if(el&&el.textContent!==String(t))el.textContent=t}
  function updateHud(){
   if(!active()||shut||!packet)return
   const m=my(),str=frame.near===-1?'':m.bells>>frame.near&1?'已响':'鸣笛！'
   const next=R.winner(packet.people,packet.style)
   text('#rlScore',R.count(m.bells)+' / 3　·　全车 '+packet.count)
   text('#rlDirection',W.styles[next]+(m.vote===next?' ✓':' ›'))
   const button=$('#rlRing')
   if(button){
    button.classList.toggle('rlGo',str==='鸣笛！')
    text('#rlCall',str||(frame.next>=0?frame.seconds+' 秒':'到站'))
    text('#rlHint',str==='鸣笛！'?'点这里或按空格':str==='已响'?'收到信号':frame.next===-1?'下一站即将启程':'等信号灯亮')
   }
   for(const [i] of R.beats.entries()){
    const target=$('#rlBeat'+i)
    target.classList.toggle('done',!!(m.bells>>i&1));target.classList.toggle('now',i===frame.near)
   }
   text('#rlTimer',frame.ms>21999?'已到站':Math.ceil((22000-frame.ms)/1000)+' 秒抵达')
   $('#rlNow').style.width=100*frame.ms/R.duration+'%'
  }
  const info=(s)=>'<p class="rlInfo">'+s+'</p>'
  function editBody(){
   const v=currentWork().config,on=picked>0,style=v.color
   const choices=on?'<h4>选择车型</h4><div class="rlCarGrid">'+C.cars.slice(1).map((name,i)=>item('type:'+(i+1),name,'',i+1===v.car?'rlOn':'')).join('')+'</div>':''
   return coachButtons()+
    '<div class="rlInspect"><img alt="" src="'+game.preview(currentWork().parts)+'"><div><h3>'+esc(currentWork().name)+'</h3><p>'+currentWork().parts.length+' 件 · 单节演示 '+price(currentWork())+'</p>'+item('single','看这节图纸','boxes','rlLink')+'</div></div>'+
    (live?info('同乘时展示大家挂上的车厢。回到编组后可以为自己的车厢换款。'):choices+'<h4>车身涂装</h4><div class="rlColors">'+C.colors.map(({name},i)=>item('tint:'+i,'<i style="background:'+swatch(i)+'"></i><small>'+name.slice(0,2)+'</small>','',i===style?'rlOn':'',name)).join('')+'</div>'+
    '<div class="rlOptions">'+item('add','再挂一节','plus','','',queue.length>=6)+item('remove','卸下','minus','','',queue.length===1||!on)+item('forward','向前','chevron-left','','',picked<=1)+item('backward','向后','chevron-right','','',!on||picked===queue.length)+'</div>')+
    item('model','整列图纸与价格','shopping-bag','rlFull')
  }
  function passenger(){
   if(!live){
    const first=formation.works[Math.max(1,picked)]
    const choices=formation.works.slice(1).map((w,j)=>item('take:'+(j+1),'<small>第 '+(j+1)+' 节</small><b>'+C.cars[w.config.car]+'</b>','',j+1===Math.max(1,picked)?'rlOn':'')).join('')
    return '<h3>挑一节车厢挂到朋友的列车上</h3>'+info('同一邀请世界共用一辆火车，每人带一节，最多六位。首位乘客决定第一站。大家一同投票、沿途鸣笛。')+
     '<div class="rlCars">'+choices+'</div><div class="rlInspect"><img alt="" src="'+game.preview(first.parts)+'"><div><b>'+short(first.name,18)+'</b><p>'+first.parts.length+' 件，含轨道</p></div></div>'+
     (A.selfId?info('上车后，同乘者能看到你的昵称、人仔造型和选择。退出后车厢会卸下，断线约 9 秒自动离队。')+item('join',loading?'挂接中…':'挂上这节，开始同乘','users','rlYellow rlFull'):
     info('朋友同乘需要共建服务。可在电脑上运行「启动共建」，再从同一邀请打开。')+item('start','先独自出发','arrow-right','rlYellow rlFull'))
   }
   return '<h3>正在一起旅行的街坊</h3><div id="rlCompanions">'+packet.people.map((m,i)=>item('person:'+(i+1),'<img alt="" src="'+game.preview(m.avatar,true)+'" style="width:45px;height:45px;background:'+swatch(m.color)+'33;border-radius:12px"><span><b>'+short(m.name)+(m.id===packet.selfId?'（我）':'')+'</b><small>'+C.cars[m.car]+' · 本站 '+R.count(m.bells)+' 次响铃</small></span>'+icon('chevron-right'),'','rlMember')).join('')+'</div>'+
    info('把邀请链接交给信任的朋友。打开后选一节车，点「开始同乘」就能赶上这班车。朋友也能修改同一世界的街区。')+
    item('copy','复制同乘邀请','users','rlYellow rlFull')+'<input id="rlLink" readonly aria-label="同乘邀请" hidden>'+
    item('return','卸下我的车厢，回到编组','chevron-left','rlFull')
  }
  function route(vote=false){
   const chosen=vote?my().vote:localStyle
   const preview=i=>{
    const target=R.journey(seed,serial()+(vote?1:0),i)
    const votes=vote?packet.people.filter(p=>p.vote===i).length:0
    return item((vote?'ballot:':'line:')+i,'<span><b>'+W.styles[i]+(votes?' · '+votes+' 票':'')+'</b><small>'+esc(target.name)+'</small></span>',chosen===i?'check':['sail','flower','paw','sun','spark','moon'][i],chosen===i?'rlOn':'')
   }
   return '<h3>'+(vote?'想去哪里？':'从哪一站出发？')+'</h3>'+
    info(vote?'每人一票，可改选。发车时按最多票决定，平票按下列顺序，无人投票就轮到下个风景。':'六条线路通往可实际到达的街道。每一站持续 24 秒，可以下车造房子，也能继续坐下去。')+
    '<div class="rlRoutes">'+W.styles.map((_,i)=>preview(i)).join('')+'</div>'+
    (vote?item('back','回到车上','chevron-left','rlFull'):item('shuffle','再找六个站','dice-5','rlFull'))
  }
  function model(){
   const total=formation.quote
   return '<div class="rlPrice"><h3>'+formation.works.length+' 段 · '+total.part_count+' 件</h3><b>合单演示 '+money(total.total_cents)+'</b></div>'+
    info('每段含一节车和一块 16 × 16 轨道底座，沿直线排开约 '+formation.mm+' 毫米。实体按静态摆件设计，动画、灯光和海岛布景不计入材料。')+
    '<div id="rlProducts">'+formation.works.map((w,i)=>item('diagram:'+i,'<img alt="" src="'+game.preview(w.parts)+'"><span><small>'+label(i)+'　/　'+w.parts.length+' 件</small><b>'+esc(w.name)+'</b></span>'+icon('chevron-right'),'','rlMember')).join('')+'</div>'+
    item('basket','整列加入材料篮','shopping-bag','rlYellow rlFull')+
    info('打开图纸或材料篮会结束本次乘车。合单按整列重新计价，无需付款。')
  }
  function album(){
   const styles=new Set(cards.map(r=>R.decode(r.code).style))
   return '<div class="rlPrice"><h3>六境车票</h3><b>'+styles.size+' / 6</b></div>'+
    '<div class="rlStamps">'+W.styles.map((n,i)=>'<div class="'+(styles.has(i)?'has':'')+'">'+icon(['sail','flower','paw','sun','spark','moon'][i])+'<small>'+n+'</small></div>').join('')+'</div>'+
    info('每站第一次成功鸣笛时收下车票。再来两次，为它盖满星星。票面只含风景、坐标和车型。')+
    (cards.length?cards.map(({code,bells},j)=>{
     const t=R.decode(code)
     return item('ticket:'+j,'<i style="background:'+swatch(t.color)+'"></i><span><small>'+W.styles[t.style]+' · 第 '+(t.round+1)+' 站</small><b>'+esc(t.destination.name)+'</b></span><b class="rlPoints">'+'★'.repeat(R.count(bells))+'</b>'+icon('chevron-right'),'','rlMember')
    }).join(''):item('back','去收第一张','spark','rlYellow rlFull'))
  }
  function boardingPass(row){
   const data=R.decode(row.code),w=C.build(data)
   return '<div class="rlPaper"><div><small>群岛铁路　·　'+W.styles[data.style]+'线</small><b>'+'★'.repeat(R.count(row.bells))+'</b></div><h2>'+short(data.destination.name)+'</h2><p>第 '+(data.round+1)+' 站　/　'+data.destination.x+', '+data.destination.z+'</p>'+
    '<img alt="车票上的列车" src="'+game.preview(w.parts)+'"><b>'+esc(w.name)+'</b><code>'+row.code+'</code></div>'+
    '<div class="rlOptions">'+item('poster','存票面','download')+item('ticketWork','看图纸','boxes')+item('ticketRide','去这站','map-pin')+'</div>'+item('book','回到车票册','chevron-left','rlFull')
  }
  function arrival(){
   return '<div class="rlPaper"><small>准备在这里下车</small><h2>'+short(previewTicket.name)+'</h2><p>'+previewTicket.title+' · '+previewTicket.id+'</p></div>'+
    info('离开列车，前往这个坐标。到站后可以逛街、改建或邀请朋友。列车窗外是沿途布景，实际街道会保留玩家的改建。')+
    item('arrive','到这条街走走','map-pin','rlYellow rlFull')+item('back','继续旅行','chevron-left','rlFull')
  }
  function showSheet(next){
   modal=next
   root.classList.toggle('rlOpen',!!next)
   sheet.hidden=!next
   if(!next){sheet.replaceChildren();return}
   const titles={edit:'列车工坊',model:'把小火车带回家',book:'我的旅程',ticket:'旅行车票',friend:'朋友同乘',route:'选择首站',vote:'下一站',stop:'到站下车'}
   sheet.innerHTML='<header><b>'+icon(next==='friend'?'users':next==='book'||next==='ticket'?'book-open':'boxes')+titles[next]+'</b>'+iconBtn('back','x','收起')+'</header><div class="rlScroll">'+
    ({edit:editBody,friend:passenger,model,book:album,ticket:()=>boardingPass(archive),route:()=>route(),vote:()=>route(true),stop:arrival})[next]()+'</div>'
   if(waiting())for(const b of sheet.querySelectorAll('button'))b.disabled=true
  }
  function award(mute=false){
   const mark=my()?.bells||0
   if(!mark||shut)return
   const badge=code()
   const old=cards.find(r=>r.code===badge)
   const row={code:badge,bells:(old?.bells||0)|mark}
   cards=[row,...cards.filter(r=>r.code!==badge)].slice(0,72)
   store(ticketKey,cards);stamp('railTicket')
   if(mark===7)stamp('railPerfect')
   if(new Set(cards.map(c=>R.decode(c.code).style)).size===6)stamp('railAll')
   if(!mute){
    stage.flame(performance.now());tell(mark===7?'三星到手！车票已经盖满。':!old?'收下「'+current.name+'」车票':'又盖一颗星！',1800)
   }
  }
  function leave(){
   session++;claim=ping=false;nextPing=0;oldPeople='';snapshot='';latest=0;lastRound=-1
   if(live)A.train('leave').catch(()=>{})
   live=false
  }
  function reset(){
   leave();packet=null;mode='ready';clock0=performance.now()
   seed=seedFor(localStyle);frame=R.timing(6400);picked=1;showSheet('');fleet();lens(0)
  }
  function syncState(p,recent){
   const self=p.people.findIndex(v=>v.id===p.selfId)
   if(self===-1)return
   const changed=lastRound!==p.round,was=lastRound
   packet=p;seed=p.seed;lastRound=p.round
   if(changed){lastBells=0;oldCount=packet.count}
   const list=JSON.stringify(p.people.map(v=>[v.id,v.car,v.color,v.name]))
   const votes=JSON.stringify(p.people.map(v=>[v.vote,v.bells]))
   const diff=list!==oldPeople
   const r=R.timing(performance.now()+offset-p.started-p.round*R.duration)
   if(diff||changed){
    picked=self+1;oldPeople=list;frame=r;fleet();labels()
    if(diff&&view===1)lens(1,picked)
    if(changed&&was>=0)tell('下一站 · '+current.name+'。打开票选决定接下来去哪儿。')
    else if(diff&&was>=0)tell('列车已重新编组 · '+p.people.length+' 位街坊')
    if(modal==='vote'&&changed)showSheet('')
    if(modal==='edit'||modal==='model')showSheet(modal)
   }
   if(votes!==crewVote||diff){
    if(modal==='vote'||modal==='friend')showSheet(modal)
    crewVote=votes
   }
   const all=packet.people.length>1&&packet.people.every(v=>!!v.bells)
   if(all&&votes!==crewLast)stamp('railParty')
   crewLast=votes
   if(my().bells!==lastBells){
    lastBells=my().bells
    if(lastBells)award(!recent&&changed)
   }else if(oldCount!==packet.count)stage.flame(performance.now())
   oldCount=packet.count
   updateHud()
  }
  async function request(action,payload={}){
   const p=++seq,at=session,before=performance.now()
   try{
    const ans=await A.train(action,payload)
    if(at!==session||shut){
     if(action==='board'&&!live)A.train('leave').catch(()=>{})
     return false
    }
    if(ans.now<latest||ans.now===latest&&p<lastWrite)return false
    latest=ans.now;lastWrite=p
    const shift=ans.now-(performance.now()+before)*.5
    offset=action==='board'?shift:offset*.65+shift*.35
    if(action==='board'){
     live=true;mode='run';modal='';showSheet('')
     stamp('railway')
    }
    syncState(ans,action==='ring')
    return true
   }catch(e){
    if(shut||at!==session)return false
    if(e.code==='TRAIN_GONE'||e.code==='CANCELLED')reset()
    if(action!=='sync'||!live||performance.now()-before>3000)tell(e.message)
    return false
   }
  }
  async function startParty(){
   if(loading||live)return
   loading=true
   drawDock();showSheet('friend')
   const choice=queue[Math.max(0,picked-1)]
   if(active()){packet=null;mode='ready';snapshot='';lastRound=-1;oldPeople=''}
   try{
    const done=await request('board',{...choice,seed})
    if(!shut&&done){lens(0,myIndex());tell('已挂上 '+C.cars[choice.car]+'。点右上角同乘，邀请朋友。')}
   }finally{
    loading=false
    if(!shut){rebuild();if(!live)showSheet('friend')}
   }
  }
  function myIndex(){return live?Math.max(1,packet.people.findIndex(p=>p.id===packet.selfId)+1):1}
  function startSolo(){
   leave();mode='run';offset=0;lastBells=oldCount=0
   packet=R.alone(queue[0],player,seed,performance.now())
   lastRound=0;frame=R.timing(0);showSheet('');fleet();lens(0)
   stamp('railway');tell('留意信号灯。变黄时按空格或点鸣笛。',2400)
  }
  async function ring(){
   if(!active()||waiting()||claim)return
   const n=performance.now()+offset,clock=R.timing(n-packet.started-packet.round*R.duration)
   if(clock.near<0){tell(clock.next<0?'这一站的信号结束了':'快了，等信号灯变黄！',850);return}
   if(my().bells>>clock.near&1)return
   if(!live){
    if(R.ring(packet,n)){award();lastBells=my().bells;updateHud()}
    return
   }
   claim=true
   try{await request('ring',{round:packet.round,beat:clock.near})}
   finally{claim=false}
  }
  function loop(ms){
   if(shut)return
   running=requestAnimationFrame(loop)
   if(document.hidden)return
   if(deadline&&ms>=deadline){$('#rlNotice').hidden=true;deadline=0}
   if(active()){
    if(live){
     if(ms>nextPing&&!ping&&!claim){
      nextPing=ms+500;ping=true
      request('sync').finally(()=>{ping=false})
     }
    }else{
     const old=packet.round
     R.advance(packet,ms)
     if(old!==packet.round){
      if(modal==='vote')showSheet('')
      lastBells=0;fleet()
      tell('下一站 · '+current.name)
     }
    }
    frame=R.timing(ms+offset-packet.started-packet.round*R.duration)
    if(ms-seen>38){seen=ms;updateHud()}
   }else{
    const t=(ms-clock0)*.00036
    frame=R.timing(7450+430*Math.sin(t))
    frame.speed=0
   }
   stage.render(ms,frame,active()?my().bells:0)
  }
  function copy(){
   if(!A.inviteUrl)return
   const link=new URL(A.inviteUrl);link.searchParams.set('play','train');link.searchParams.set('party','1')
   const h=new URLSearchParams(link.hash.slice(1));h.set('at',at.id);link.hash=h.toString()
   function manual(){
    const el=$('#rlLink');if(!el)return
    el.value=link.href;el.hidden=false;el.select();tell('手动复制邀请，只发送给信任的朋友。')
   }
   if(!navigator.clipboard?.writeText)return manual()
   navigator.clipboard.writeText(link.href).then(()=>tell('已复制，只发给信任的朋友。'),manual)
  }
  async function poster(){
   const row=archive,r=R.decode(row.code),w=C.build(r)
   const pic=new Image();pic.src=game.preview(w.parts);await pic.decode()
   const canvas=document.createElement('canvas')
   canvas.width=1600;canvas.height=740
   const x=canvas.getContext('2d')
   const fill=(color,u,v,a,b)=>{x.fillStyle=color;x.fillRect(u,v,a,b)}
   const words=(s,u,v,size,color='#154240',max=1050)=>{
    x.fillStyle=color;x.font='760 '+size+'px -apple-system,"PingFang SC",sans-serif'
    x.fillText(s,u,v,max)
   }
   const c=['#146d85','#ab3e54','#307358','#b65626','#3c699c','#574783'][r.style]
   fill('#fff9e8',0,0,1600,740);fill(c,0,0,1600,118);fill(c,1190,118,410,622)
   words('群岛铁路　 /　 环岛小火车',65,78,49,'#fffcef')
   words(W.styles[r.style]+'线',66,224,50,c)
   words(r.destination.name,60,355,110,c,660)
   words(r.destination.x+' , '+r.destination.z,70,435,41)
   words(w.name,70,550,50,c)
   words(row.code,70,665,36)
   const s=Math.min(588/pic.width,490/pic.height)
   x.drawImage(pic,905-pic.width*s/2,399-pic.height*s/2,pic.width*s,pic.height*s)
   x.fillStyle='#ffda64';x.fillRect(1260,168,85,10)
   words('乘车纪念',1260,266,52,'#fffcef')
   words('第 '+(r.round+1)+' 站',1260,344,42,'#fffcef',300)
   words('★'.repeat(R.count(row.bells)),1258,470,78,'#ffda64')
   words('风景票',1260,650,48,'#fffcef')
   for(let j=0;j<20;j++){x.beginPath();x.arc(1190,23+37*j,5,0,2*Math.PI);x.fillStyle='#fff9e8';x.fill()}
   saveImage(canvas.toDataURL('image/jpeg',.94),r.destination.name+' · 车票')
  }
  async function command(cmd,arg){
   if(shut||waiting())return
   const n=Number(arg)
   if(['edit','friend','book','model','vote','route'].includes(cmd)){
    if(cmd==='edit')lens(1,picked)
    return showSheet(cmd)
   }
   if(cmd==='back'){showSheet('');if(view===1)lens(0);return}
   if(cmd==='lens'){lens((view+1)%4);return}
   if(cmd==='photo'){saveImage(stage.image(),current.name+' · 环岛小火车');return}
   if(cmd==='board')return showSheet('friend')
   if(cmd==='join')return startParty()
   if(cmd==='return')return reset()
   if(cmd==='copy')return copy()
   if(cmd==='start')return startSolo()
   if(cmd==='ring')return ring()
   if(cmd==='shuffle'){seed=seedFor(localStyle);rebuild();return}
   if(cmd==='line'){
    localStyle=n;seed=seed-seed%6+n;snapshot='';showSheet('');rebuild();tell('首站 · '+current.name)
    return
   }
   if(cmd==='ballot'&&active()){
    const round=packet.round
    if(live)await request('vote',{round,style:n})
    else my().vote=n
    if(!shut&&active()&&round===packet.round&&my().vote===n){
     tell('已投给 '+W.styles[n]+'。发车前仍可改选。',1900)
     showSheet('');updateHud()
    }
    return
   }
   if(['take','person','car'].includes(cmd)){
    lens(1,n);showSheet(cmd==='take'?'friend':'edit');return
   }
   if(['type','tint','add','remove','forward','backward'].includes(cmd)){
    if(live)return
    if(cmd==='type'&&picked)queue[picked-1].car=n
    if(cmd==='tint'){if(!picked)engine=n;else queue[picked-1].color=n}
    if(cmd==='add'&&queue.length<6){
     const car=[1,2,3,4].find(i=>!queue.some(v=>v.car===i))||1
     picked=queue.push({car,color:(queue.at(-1).color+2)%6})
    }
    if(cmd==='remove'&&picked&&queue.length>1){queue.splice(picked-1,1);picked=Math.min(picked,queue.length)}
    if(cmd==='forward'&&picked>1||cmd==='backward'&&picked&&picked<queue.length){
     const next=picked+(cmd==='forward'?-1:1)
     ;[queue[picked-1],queue[next-1]]=[queue[next-1],queue[picked-1]]
     picked=next
    }
    updateLocal();return
   }
   if(cmd==='single'||cmd==='diagram'){
    const kit=cmd==='single'?currentWork():formation.works[n]
    return shelf.showcase(kit,after)
   }
   if(cmd==='basket')return market.bundle(formation.works,after)
   if(cmd==='ticket'){archive=cards[n];return showSheet('ticket')}
   if(cmd==='ticketWork')return shelf.showcase(C.build(R.decode(archive.code)),()=>open({modal:'book'}))
   if(cmd==='poster')return poster()
   if(cmd==='stop'||cmd==='ticketRide'){
    previewTicket=cmd==='stop'?current:R.decode(archive.code).destination
    return showSheet('stop')
   }
   if(cmd==='arrive'&&modal==='stop'&&previewTicket){
    travelling=true
    try{await travel(previewTicket,0);if(shut)stamp('railStop')}finally{travelling=false}
   }
  }
  function keypress(e){
   if(shut||e.target.matches('input,textarea')||e.isComposing)return
   if(e.code==='Escape'&&modal){e.stopImmediatePropagation();e.preventDefault();if(!loading)command('back');return}
   if(e.repeat)return
   if(e.code==='Space'&&active()&&!modal){e.preventDefault();e.stopPropagation();ring()}
   if(e.code==='KeyC'&&!modal)command('lens')
  }
  root.onclick=e=>{
   const b=e.target.closest('button[data-rail]')
   if(b&&!b.disabled){e.stopPropagation();command(...b.dataset.rail.split(':')).catch(e=>tell(e.message))}
   else if(modal&&e.target.closest('#rlStage')&&!loading)command('back')
  }
  cleanup(()=>{
   shut=true;leave();cancelAnimationFrame(running)
   document.removeEventListener('keydown',keypress,true)
   stage?.dispose()
  })
  document.addEventListener('keydown',keypress,true)
  stage=streetTrainScene($('#rlStage'),n=>{if(shut||loading||modal)return;lens(1,n);showSheet('edit')})
  fleet();lens(0)
  if(invited)modal='friend'
  if(modal)showSheet(modal)
  running=requestAnimationFrame(loop)
 }
 return {open,calls:{train:()=>open(),trainPass:()=>open({modal:'book'})}}
}
