'use strict'
// Fly above the same StreetWorld that the pedestrian and atlas visit.
function streetFlight({where,lots,read,store,show,cleanup,hide,esc,notice,icon,btn,market,shelf,money,travel,blocked,stamp}){
 const F=SkyRoute,K=StreetSkyPlane,A=StreetAPI,W=StreetWorld,$=s=>document.querySelector(s)
 const round=Math.round
 const short=(s,n=12)=>esc(Array.from(String(s)).slice(0,n).join(''))
 const button=(id,text,g='',cls='',tip='')=>'<button type="button" data-fl="'+id+'" class="'+cls+'"'+(tip?' title="'+esc(tip)+'" aria-label="'+esc(tip)+'"':'')+'>'+(g?icon(g):'')+text+'</button>'
 const inputKeys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',Space:'boost'}
 let serial=0
 function open(dest,again){
  if(blocked())return
  const o=where(),flights=F.routes(o),state=again||{}
  let craft=K.build(state.config||read('pilot-machine',{})),fog=!!state.dusk
  let p=state.p||F.create(F.course(o,dest||flights[0]))
  let menu=p.ended?'finish':p.t?'pause':'start',scene,frame,time=0,old=0,closed=false
  let inSky=false,nextSync=0,scanning=false,syncing=false,nextScan=0,hot='',friends=[],expiry=0
  let keys={},touch={x:0,y:0},press=null,rotating=null,jet=false
  let onlineError='',skyVersion=0,sign='',refresh=0,best=read('pilot-best',{})
  let seen=read('islands:v1:'+(A.worldId||'solo'),{})?.seen||{}
  const known=new Map(),saved=id=>known.get(id)||(PocketAtlas.valid(seen[id]?.row)?seen[id]:null)
  known.set(o.id,PocketAtlas.record(o,lots))
  const id=a=>a.x+','+a.z
  const name=a=>saved(id(a))?.name||W.region(a.x,a.z).name
  const recordKey=()=>id(o)+'/'+id(p.route.target)
  const work=()=>({name:craft.name,parts:craft.parts,source:'群岛飞行局'})
  const resume=()=>open(null,{config:craft.config,p,dusk:fog})
  const focus=()=>$('#flStage')?.focus({preventScroll:true})
  const h=(k,v)=>{const el=$('#fl'+k);if(el&&el.textContent!==String(v))el.textContent=v}
  show('群岛飞行局','<div class="flRoot" data-mode="start">'+
   '<div id="flStage" tabindex="-1" aria-label="飞行区，方向键或按住拖动驾驶"></div>'+
   '<div class="flTop"><div>'+btn('close','','chevron-left','flRound','aria-label="回到街上" title="回到街上"')+
   '<div class="flWord"><b>'+icon('plane')+' 群岛飞行局</b><small id="flSub"></small></div></div>'+
   '<div class="flPace"><span class="flDots" id="flDots"></span><b id="flCount"></b></div>'+
   '<div class="flTools">'+button('photo','','camera','flRound','保存飞行照片')+button('dusk','','sun','flRound','日间与落日')+
   button('meet','<span id="flSocial">同行</span>','users','flMeet','与街坊同行')+button('pause','','pause','flRound','暂停飞行')+'</div></div>'+
   '<div class="flHUD"><div class="flTrail"><canvas width="268" height="268" id="flRose"></canvas><p id="flPlace"></p></div>'+
   '<div class="flMetrics"><span>高度 <b id="flAlt"></b></span><span>速度 <b id="flSpeed"></b></span></div>'+
   '<div id="flNeedle"><b id="flBearing">↑</b><span id="flProx"></span></div>'+
   '<div class="flRun"><div>'+button('auto','<span id="flAssist">带我飞</span>','spark')+button('land','<span id="flLand">降落</span>','map-pin','flSun')+
   '</div><span class="flTip" id="flTip"></span>'+button('boost','加速','orbit','flJet')+'</div></div>'+
   '<div id="flPad" hidden><i></i></div><p id="flSay" role="status" hidden></p><div id="flSheet"></div></div>','',true)
  $('#pop').classList.add('flDialog')
  const root=$('.flRoot'),cn=$('#flStage'),sheet=$('#flSheet'),pad=$('#flPad'),say=$('#flSay')
  const sid=++serial
  try{scene=streetFlightScene(cn,saved);scene.plane(craft);scene.timeOfDay(fog)}
  catch(err){console.error(err);scene?.dispose();return show('群岛飞行局','<p>暂时无法开启 3D 天空，请检查 WebGL，或从地图前往。</p>',btn('beyond','打开航图','map','primary'))}
  function tell(msg,sec=2.5){
   say.textContent=msg;say.hidden=false;expiry=time+sec
  }
  function setMenu(value){
   menu=value;p.active=!menu;root.dataset.mode=menu||'play'
   cn.classList.toggle('flSpinning',value==='hangar')
   scene.hanger(value==='hangar')
   reset()
   panel()
   focus()
  }
  const back=()=>setMenu(p.ended?'finish':p.t?'pause':'start')
  function reset(){
   keys={};touch={x:0,y:0};jet=false;pad.hidden=true;press=rotating=null
   $('.flJet')?.classList.remove('on')
  }
  function begin(auto){
   if(p.ended)return
   p.auto=!!auto;setMenu('')
   if(auto)tell('正在领航　·　拖动或按方向键接手',2.4)
  }
  function rewrite(target){
   p=F.create(F.course(o,target))
   sign='';setMenu('start')
  }
  function canLand(){
   return F.distance(p,F.nearest(p))<=64
  }
  function land(){
   if(!canLand())return tell('飞近岛屿再降落，或让领航员带你飞')
   const a=F.nearest(p)
   travel(W.region(a.x,a.z))
  }
  function bestTime(){
   const score=best?.[recordKey()]
   return typeof score==='number'?score.toFixed(1)+' 秒':'暂未完成'
  }
  function finish(){
   stamp('pilot')
   if(p.manual>=p.t-.001){
    const k=recordKey()
    if(!best||typeof best!=='object'||Array.isArray(best))best={}
    if(!best[k]||best[k]>p.t){
     delete best[k];best[k]=p.t;best=Object.fromEntries(Object.entries(best).slice(-128));store('pilot-best',best)
    }
   }
   say.hidden=true;setMenu('finish')
  }
  const modelLine=()=>'<p class="flQuote"><b>'+craft.parts.length+' 件</b> · 含海岛底座　演示 '+money(A.estimate(craft.parts).unit_cents)+'</p>'
  const tools=()=>'<div class="flGrid">'+button('kit','完整图纸','boxes')+button('save','收藏','heart')+button('buy','加材料篮','shopping-bag')+'</div>'
  function panel(){
   const target=p.route.target,at=W.region(target.x,target.z),how=menu==='pause'?'继续飞行':'自己驾驶'
   const close=button('back','','x','flRound flClose','返回')
   if(!menu){sheet.innerHTML='';return}
   if(menu==='start'||menu==='pause'){
    sheet.innerHTML='<div class="flBrief"><div><small class="flKicker">'+(menu==='pause'?'已暂停　·　'+p.t.toFixed(1)+' 秒':short(name(o),9)+'　/　'+at.title+'航线')+'</small>'+
     '<h2>飞往'+short(name(target),8)+'</h2>'+
     '<p>'+short(craft.name)+(p.cruise?'　·　连续巡航第 '+p.legs+' 段，靠近岛屿可随时降落。':'　·　穿过 '+p.route.gates.length+' 道光环，降落后继续建造。')+'</p></div>'+
     '<div class="flLaunch"><div>'+button('manual',how,'plane','flSun')+button('auto','带我飞','spark','flWhite')+'</div>'+
     '<span>拖动或用方向键驾驶　·　空格加速</span></div>'+
     '<div class="flOptions">'+button('hangar','改装飞机','tool')+button('routes','换航线','map')+button('kit','图纸与价格','boxes')+(p.t||p.cruise?button('restart','重飞','orbit'):button('cruise','无限巡航','orbit'))+'</div></div>'
   }else if(menu==='finish'){
    sheet.innerHTML='<div class="flBrief flFinish"><div><small class="flKicker">航线完成　·　'+(p.manual>=p.t-.001?'独立驾驶':'领航同行')+'　'+p.t.toFixed(1)+' 秒</small>'+
     '<h2>抵达'+short(name(target),9)+'</h2><p>命中环心 '+p.perfect+' / '+p.index+'　·　独驾最佳 '+bestTime()+'</p></div>'+
     '<div class="flLaunch"><div>'+button('land','降落逛街','map-pin','flSun')+button('save','收藏飞机','heart','flWhite')+'</div><span>飞机和海岛展示座共 '+craft.parts.length+' 件</span></div>'+
     '<div class="flOptions">'+button('kit','图纸与价格','boxes')+button('restart','再飞一次','orbit')+button('routes','换航线','map')+button('cruise','继续飞','plane')+'</div></div>'
   }else if(menu==='hangar'){
    const choices=(key,data,title)=>'<section><b>'+title+'</b><div>'+data.map((s,i)=>button('part:'+key+':'+i,key==='color'?'<i style="background:'+LIB.e.colors[s.wing].hex+'"></i>':s,'',(key==='color'?'flPaint ':'')+(i===craft.config[key]?'chosen':''),key==='color'?s.name:s)).join('')+'</div></section>'
    const y=$('.flCard')?.scrollTop||0
    sheet.innerHTML='<div class="flCard">'+close+'<h2>'+short(craft.name)+'</h2>'+modelLine()+
     choices('body',K.bodies,'机身')+choices('wing',K.wings,'机翼')+choices('tail',K.tails,'尾翼')+choices('color',K.colors,'涂装')+
     '<p class="flExplain">拖动飞机旋转查看。实物为静态展示，桨叶仅在游戏中旋转。</p>'+tools()+button('back','完成改装','check','flSun flWide')+'</div>'
    $('.flCard').scrollTop=y
   }else if(menu==='routes'){
    sheet.innerHTML='<div class="flCard">'+close+'<h2>选一条新航线</h2><p>换航线会从'+short(name(o),9)+'重新出发。</p>'+
     button('cruise','从这里开始无限巡航','plane','flSun flWide')+'<div class="flChoices">'+flights.map((t,k)=>{
      const a=W.region(t.x,t.z)
      return button('route:'+k,'<i style="color:'+a.hue+'">'+a.title+'</i><span><b>'+short(name(t),9)+'</b><small>'+a.id+'　·　'+Crown(a)+'</small></span>'+(a.id===at.id?icon('check'):icon('chevron-right')),'','flDest')
     }).join('')+'</div></div>'
   }else if(menu==='meet'){
    const local=/^http:\/\/(127\.|localhost)/.test(A.inviteUrl)
    sheet.innerHTML='<div class="flCard flFriends">'+close+'<h2>一起飞过群岛</h2>'+
     (A.selfId?'<p>开启同行后，同一邀请下的飞行员能看到你的昵称、机位和机翼颜色。退出后停止分享。</p>'+
     button('toggle',inSky?'退出同行':'开启同行','users',(inSky?'':'flSun ')+'flWide')+
     '<div id="flPilots"></div>'+
     '<p>邀请朋友从同一个起点出发，各自选择「开启同行」。飞行途中可以暂停等一等。</p>'+
     '<p class="flExplain">'+(local?'此服务仅限本机。':'请仅分享给同一可信网络中的熟人。')+'持链接的人能改建并提交待核价单。</p>'+button('copy','复制本航线邀请','mail','flWide')+'<input id="flLink" aria-label="航线邀请" readonly hidden>':
     '<p>飞行可以离线体验。要和朋友在空中会合，请用「启动共建.command」打开同一条联机街区。</p>')+'</div>'
    guestList()
   }
  }
  function Crown(a){return PocketAtlas.names[a.style]}
  function guestList(){
   h('Social',inSky?'同行 '+(friends.length+1):'同行')
   $('.flMeet')?.classList.toggle('joined',inSky)
   const list=$('#flPilots')
   if(!list)return
   if(!inSky||onlineError||!friends.length){
    const note=inSky?(onlineError||'等待街坊起飞…'):''
    if(list.textContent!==note)list.innerHTML=note?'<p>'+esc(note)+'</p>':''
    return
   }
   // Keep the tapped pilot stable across position reports and reordering.
   list.querySelector('p')?.remove()
   const group=friends.slice(0,5),prior=[...list.querySelectorAll('button')]
   for(const el of prior)if(!group.some(q=>el.dataset.fl==='join:'+q.id))el.remove()
   for(const q of group){
    let el=prior.find(b=>b.dataset.fl==='join:'+q.id)
    if(!el){
     el=document.createElement('button');el.type='button';el.className='flDest';el.dataset.fl='join:'+q.id
     el.innerHTML='<i></i><span><b></b><small></small></span>'+icon('chevron-right')
     list.appendChild(el)
    }
    el.querySelector('i').style.background='#'+q.color.toString(16).padStart(6,'0')
    el.querySelector('b').textContent=q.name.slice(0,12)
    el.querySelector('small').textContent=round(F.distance(q,p))+' 米　·　点此飞到身旁'
   }
  }
  async function share(){
   if(!A.inviteUrl)return
   const link=new URL(A.inviteUrl)
   link.searchParams.set('play','fly');link.searchParams.set('to',id(p.route.target))
   if(p.cruise)link.searchParams.set('cruise','1')
   const hash=new URLSearchParams(link.hash.slice(1));hash.set('at',id(p.from||o));link.hash=hash.toString()
   try{await navigator.clipboard.writeText(link.href);if(!closed)tell('已复制，请只发给信任的街坊')}
   catch{const el=$('#flLink');if(!el)return;el.value=link.href;el.hidden=false;el.select()}
  }
  function leave(){
   if(!inSky)return
   inSky=false;skyVersion++;friends=[];scene.sync([],time)
   A.flight('leave').catch(()=>{})
  }
  async function connect(now){
   if(!A.selfId||closed||document.hidden)return
   const a=F.nearest(p),k=id(a)
   if(!scanning&&(k!==hot||now>nextScan)){
    scanning=true;hot=k;nextScan=now+5200
    A.flight('scan',{...a,radius:2}).then(v=>{
     if(closed||serial!==sid)return
     let changed=false
     for(const d of v.districts){
      const k=id(d),record=F.record(d)
      if(!PocketAtlas.valid(record.row))continue
      if(JSON.stringify(known.get(k))!==JSON.stringify(record))changed=true
      known.set(k,record)
     }
     if(changed)scene.refresh()
     if(known.size>84)for(const k of known.keys()){
      if(k!==o.id&&F.distance(p,W.parse(k))>F.D*4)known.delete(k)
     }
    }).catch(()=>{}).finally(()=>scanning=false)
   }
   if(!inSky||syncing||now<nextSync)return
   nextSync=now+480;syncing=true
   const ver=skyVersion
   try{
    const v=await A.flight('sync',F.pose(p,scene.color))
    if(closed||ver!==skyVersion)return
    friends=v.pilots;onlineError='';scene.sync(friends,time);guestList()
   }catch(err){if(!closed&&ver===skyVersion){onlineError='同行暂时断开，正在重连';friends=[];scene.sync([],time);guestList()}}
   finally{syncing=false}
  }
  function action(k){
   const [cmd,key,value]=k.split(':')
   switch(cmd){
    case 'back':return back()
    case 'pause':return setMenu('pause')
    case 'restart':return rewrite(p.cruise?flights[0]:p.route.target)
    case 'cruise':p=F.cruise(p);begin(true);tell('沿途看风景，飞近任何一座岛都可以降落',3.6);return
    case 'routes':case 'meet':case 'hangar':return setMenu(cmd)
    case 'route':return rewrite(flights[+key])
    case 'part':
     craft=K.build({...craft.config,[key]:+value});scene.plane(craft);store('pilot-machine',craft.config);panel();focus();return
    case 'auto':return begin(menu?true:!p.auto)
    case 'manual':return begin(false)
    case 'dusk':fog=!fog;scene.timeOfDay(fog);root.querySelector('[data-fl=dusk]').innerHTML=icon(fog?'moon':'sun');return
    case 'kit':p.active=false;return shelf.showcase(work(),resume)
    case 'save':if(shelf.saveWork(work()))tell('已把'+craft.name+'和海岛底座收入作品架');return
    case 'buy':return market.add(work())
    case 'toggle':if(inSky)leave();else{inSky=true;skyVersion++;nextSync=0;onlineError=''}return panel()
    case 'copy':return share()
    case 'join':{
     const q=friends.find(v=>v.id===key);if(!q)return tell('飞行员已经离开')
     const before=p.t
     Object.assign(p,{x:F.edge(q.x+Math.cos(q.yaw)*11/F.D),z:F.edge(q.z+Math.sin(q.yaw)*11/F.D),y:q.y,yaw:q.yaw,roll:0,pitch:0,speed:q.speed})
     p.y=Math.max(F.floor(p.x,p.z),p.y)
     p.manual=-1;p.t=before||.001
     if(p.ended){p.index=0;p.ended=false;p.perfect=0}
     if(q.speed>0)begin(false);else setMenu('pause')
     tell('已到'+q.name+'身旁　·　本次不计独驾成绩')
     return
    }
    case 'land':return land()
    case 'photo':{
     const a=document.createElement('a')
     a.download='群岛飞行局-'+craft.name+'.jpg';a.href=scene.photo();a.click();tell('已拍摄一张无界面的飞行照');return
    }
   }
  }
  const isKey=e=>e.target.matches('input,select,textarea')||e.altKey||e.ctrlKey||e.metaKey
  function down(e){
   if(closed||isKey(e))return
   if(e.key==='Escape'&&menu){
    if(['hangar','meet','routes'].includes(menu)){e.preventDefault();back()}
    return
   }
   if(menu&&menu!=='start'&&menu!=='pause')return
   if(e.code==='KeyP'||e.key==='Escape'){
    e.preventDefault();if(!e.repeat)menu?begin(p.auto):setMenu('pause');return
   }
   if(e.code==='Enter'&&!e.repeat&&!e.target.closest('button')){
    e.preventDefault();menu?begin(true):land();return
   }
   const key=inputKeys[e.code]
   if(!key)return
   if(e.code==='Space'&&menu&&e.target.closest('button'))return
   e.preventDefault()
   if(menu)begin(false)
   if(p.auto){p.auto=false;tell('已切换到手动驾驶',1)}
   keys[key]=1
  }
  function up(e){delete keys[inputKeys[e.code]]}
  function blur(){if(!menu)setMenu('pause');reset()}
  const hideTab=()=>{if(document.hidden)blur()}
  cn.onpointerdown=e=>{
   if(e.button!==0||press||rotating)return
   if(menu==='hangar'){rotating={id:e.pointerId,x:e.clientX};cn.setPointerCapture(e.pointerId);return}
   if(menu)return
   press={x:e.clientX,y:e.clientY,id:e.pointerId}
   cn.setPointerCapture(e.pointerId)
   pad.style.left=e.clientX+'px';pad.style.top=e.clientY+'px';pad.hidden=false
  }
  cn.onpointermove=e=>{
   if(rotating&&e.pointerId===rotating.id){scene.turn((e.clientX-rotating.x)*-.013);rotating.x=e.clientX;return}
   if(!press||press.id!==e.pointerId)return
   const x=e.clientX-press.x,y=e.clientY-press.y,mag=Math.hypot(x,y)
   if(mag>5)p.auto=false
   const ratio=1/Math.max(39,mag)
   touch.x=x*ratio;touch.y=-y*ratio
   pad.firstChild.style.transform='translate('+touch.x*39+'px,'+(-touch.y*39)+'px)'
  }
  cn.onpointerup=cn.onpointercancel=cn.onlostpointercapture=e=>{
   if(rotating?.id===e.pointerId)rotating=null
   if(press?.id!==e.pointerId)return
   press=null;pad.hidden=true;touch.x=touch.y=0;pad.firstChild.style.transform=''
  }
  const boost=$('.flJet')
  boost.onpointerdown=e=>{
   if(menu)return
   e.preventDefault();p.auto=false;jet=true;boost.classList.add('on');boost.setPointerCapture(e.pointerId)
  }
  boost.onpointerup=boost.onpointercancel=boost.onlostpointercapture=()=>{jet=false;boost.classList.remove('on')}
  root.onclick=e=>{
   const v=e.target.closest('button[data-fl]')
   if(v&&!v.disabled)action(v.dataset.fl)
  }
  const compass=$('#flRose').getContext('2d')
  function radar(){
   const c=compass,k=.307
   c.clearRect(0,0,268,268);c.save();c.translate(134,134);c.rotate(-p.yaw)
   c.beginPath();c.arc(0,0,123,0,Math.PI*2);c.clip()
   const xy=F.nearest(p)
   for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    const x=xy.x+i,z=xy.z+j
    if(!W.legal(x,z))continue
    const a=W.region(x,z),xx=(x-p.x)*k*F.D,zz=(z-p.z)*k*F.D
    c.fillStyle=['#70cbef','#ffacc5','#86e991','#ffbb6b','#def9ff','#b8a7ff'][a.style]
    const r=saved(a.id)?8:5
    c.fillRect(xx-r,zz-r,2*r,2*r)
    if(a.id===id(p.route.target)){c.lineWidth=3;c.strokeStyle='#fff562';c.strokeRect(xx-12,zz-12,24,24)}
   }
   c.beginPath();c.moveTo(0,0);c.lineWidth=4;c.strokeStyle='#ffdc55'
   for(const q of p.route.gates.slice(p.index))c.lineTo((q.x-p.x)*k*F.D,(q.z-p.z)*k*F.D)
   c.stroke()
   for(const q of friends){c.beginPath();c.arc((q.x-p.x)*k*F.D,(q.z-p.z)*k*F.D,7,0,Math.PI*2);c.fillStyle='#ff634a';c.fill()}
   c.rotate(p.yaw)
   c.fillStyle='#fff';c.beginPath();c.moveTo(0,-17);c.lineTo(12,13);c.lineTo(0,7);c.lineTo(-12,13);c.closePath();c.fill();c.restore()
  }
  function hud(){
   const target=p.route.target
   h('Sub',(inSky&&onlineError?'正在重连':menu?name(target):name(target)+'　'+p.t.toFixed(1)+' s'))
   h('Count',p.cruise?'第 '+p.legs+' 段　·　'+(p.travel/1000).toFixed(1)+' km':p.index+' / '+p.route.gates.length)
   $('#flDots').hidden=!!p.cruise
   const dots=p.route.gates.length+'-'+p.index
   if(sign!==dots){
    sign=dots;$('#flDots').innerHTML=p.route.gates.map((v,i)=>'<i class="'+(i<p.index?'on':i===p.index?'next':'')+'"></i>').join('')
   }
   if(menu)return
   const a=F.nearest(p),landing=canLand(),n=name(a)
   h('Place',n);h('Speed',round(p.speed));h('Alt',round(p.y))
   const g=p.route.gates[p.index],dir=F.approach(p,g)
   $('#flBearing').style.transform='rotate('+dir.angle+'rad)'
   h('Prox',(p.boundary?'世界边缘':Math.abs(dir.angle)>1.7?'调头':dir.delta>6?'爬升':dir.delta<-6?'下降':p.cruise?'岛屿':'光环')+' '+round(Math.hypot(dir.dist,dir.delta))+' m')
   h('Assist',p.auto?'自己开':'带我飞')
   h('Land',landing?'降落':'靠近岛屿')
   $('[data-fl=land]').disabled=!landing
   h('Tip',p.auto?'领航中　·　拖动画面接手':p.boundary?'已调头，向群岛内部飞行':'拖动驾驶　·　按住加速')
   radar()
  }
  function loop(now){
   if(closed)return
   frame=requestAnimationFrame(loop)
   if(document.hidden){old=0;return}
   if(old&&menu&&now-old<(scene.cpu||matchMedia('(prefers-reduced-motion: reduce)').matches?70:29))return
   const dt=old?Math.min((now-old)/1000,.24):.1
   time+=dt;old=now
   if(!menu){
    const n=p.index
    F.advance(p,dt,{x:touch.x+Number(!!keys.right)-Number(!!keys.left),y:touch.y+Number(!!keys.up)-Number(!!keys.down),boost:jet||keys.boost})
    if(n!==p.index&&!p.cruise)scene.collect(p.route.gates[n],time)
    if(p.ended&&p.cruise){
     const label=name(p.route.target)
     p=F.cruise(p)
     if(p.legs===4)stamp('cruise')
     tell('经过'+label+'　·　下一站 '+name(p.route.target),3.8)
    }else if(p.ended)finish()
   }
   if(time>=expiry)say.hidden=true
   if(now>=refresh){hud();refresh=now+68}
   connect(now);scene.draw(p,time,dt)
  }
  document.addEventListener('keydown',down)
  document.addEventListener('keyup',up)
  document.addEventListener('visibilitychange',hideTab)
  window.addEventListener('blur',blur)
  cleanup(()=>{
   closed=true;leave();cancelAnimationFrame(frame);scene.dispose()
   document.removeEventListener('keydown',down);document.removeEventListener('keyup',up)
   document.removeEventListener('visibilitychange',hideTab);window.removeEventListener('blur',blur)
  })
  setMenu(menu);loop(performance.now())
 }
 function to(s,cruise=false){
  const a=W.parse(s)
  if(a&&F.distance(where(),a)>0&&F.distance(where(),a)<=6*F.D){
   if(cruise){
    const home=where(),r=F.create(F.course(home,a))
    return open(a,{p:{...r,cruise:true,from:home,legs:1,route:{...r.route,gates:[{...a,y:48,yaw:r.yaw}]}}})
   }
   return open(a)
  }
  return open()
 }
 return {open,to,calls:{fly:to}}
}
