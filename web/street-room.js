// Collectible and room controls. Interiors are independent digital spaces, never physical kit parts.
function streetStar(){
 const T=THREE,root=new T.Group(),s=new T.Shape()
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,r=i%2?.68:1.36
  s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
 }
 s.closePath()
 const star=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.34,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.11,bevelThickness:.12}),new T.MeshPhongMaterial({color:0xffce25,emissive:0xef8811,emissiveIntensity:.59}))
 const dot=new T.SphereGeometry(.098,10,10),spark=new T.MeshBasicMaterial({color:0xfff4ca})
 const small=[]
 for(let i=0;i<10;i++){const obj=new T.Mesh(dot,spark);small.push(obj);root.add(obj)}
 root.add(star)
 const eyes=new T.MeshBasicMaterial({color:0x78391d})
 for(const side of [-1,1]){
  const pupil=new T.Mesh(dot,eyes)
  pupil.scale.set(1,1.6,1);pupil.position.set(side*.33,.12,.48);star.add(pupil)
 }
 root.position.set(0,6,-10.4)
 function tick(t){
  root.position.y=5.94+.29*Math.sin(t*2.3)
  star.rotation.set(-.19,.2+Math.cos(t*1.4)*.4,.11*Math.sin(t*1.3))
  small.forEach((m,i)=>{
   const a=i*2.4+t*.53,n=.52+.49*Math.sin(i*4+3*t)
   m.position.set(2.12*Math.cos(a),1.8*Math.sin(a),Math.sin(i))
   m.scale.set(n,n*1.85,n)
  })
 }
 return {root,tick}
}

function streetRooms({game,player,lots,peers,online,notice,show,hide,btn,icon,esc,read,store,invite}){
 const $=s=>document.querySelector(s),API=StreetAPI
 const names=['云海咖啡馆','风铃花舍','浮空阅览室','时光候车厅','星港旅舍','云端小屋','星光阁楼','落日花园']
 const notes=['今天的第一束光，刚好落在你手心。','云朵浇过的花，到了晚上才开。','书翻到下一页，窗外的岛就漂远一点。','这里的钟只记得你笑过的时间。','等一盏灯亮，等一艘船回家。','屋檐上歇着一朵晚到的云。','阁楼装满了写给明天的信。','在日落之前，再一起坐一会儿。']
 const titles=['奶泡星','风铃星','书签星','时针星','航海星','棉花星','信笺星','落日星']
 const themes=['day','sunset','night'],choices={theme:['晴空','晚霞','星夜'],layout:['沙发角','双人座','共享长桌'],decor:['手冲咖啡','绿植花园','彩色书架']}
 const windows=new Map([
  ['听雨茶楼',['听雨茶庭','第一壶茶刚刚泡好，雨也停了。','茶香星']],
  ['拱月石桥',['月下画舫','过桥时抬手，就接住了水里的月亮。','舟影星']],
  ['花窗伞坊',['晴雨伞阁','有些晴天，藏在一把伞里。','伞花星']]
 ])
 const roomLabel=k=>windows.get(lots[k].name)?.[0]||names[k]
 const roomMessage=k=>windows.get(lots[k].name)?.[1]||notes[k]
 const starTitle=k=>windows.get(lots[k].name)?.[2]||titles[k]
 const local=k=>'interior:'+k
 const base=key=>({key,version:0,theme:'day',layout:0,decor:0})
 const clean=(key,f)=>themes.includes(f?.theme)&&[0,1,2].includes(f.layout)&&[0,1,2].includes(f.decor)?{...f,key,version:Number.isInteger(f.version)?f.version:0}:base(key)
 const interiors=lots.map(({key})=>clean(key,read(local(key))))
 let lot=null,draft=null,committing=false,current=null,collected=false,today='',going=false
 let album={},postcard=null
 const panel=$('#studioRoom'),tray=$('#furniture'),door=$('#door')
 let previousMode='table',returnMode='eyes',personalTheme=null,cardDay=null
 const pagesKey=()=>'journal:'+(API.roomId||'local')+':'+lot.key
 const pages=()=>read(pagesKey(),{})||{}
 const pinData={note:['手记','pencil-ruler'],lamp:['换光','bulb'],window:['看星海','orbit'],exit:['出门','door']}
 const pins={}
 for(const [k,[label,i]] of Object.entries(pinData)){
  const b=document.createElement('button')
  b.dataset.do='touch:'+k;b.innerHTML=icon(i)+'<span>'+label+'</span>'
  b.title=label;b.setAttribute('aria-label',label);b.hidden=true
  $('#objects').append(b);pins[k]=b
 }
 function placePins(){
  const show=game.view==='eyes'&&!draft&&!$('#pop').open,keep=new Set()
  if(show)for(const {key,x,y} of game.roomPins()){
   if(!pins[key]||y<85||y>innerHeight-112||x<24||x>innerWidth-24)continue
   keep.add(key)
   pins[key].style.transform='translate('+Math.round(x)+'px,'+Math.round(y-14)+'px) translate(-50%,-100%)'
  }
  for(const [key,el] of Object.entries(pins))el.hidden=!keep.has(key)
 }
 function lensUI(){
  const table=game.view==='table',sky=game.view==='window'
  document.body.classList.toggle('eyeView',!table)
  document.body.classList.toggle('atWindow',sky)
  $('#roomView').innerHTML=icon(table?'eye':sky?'chevron-left':'box')+(table?'人仔视角':sky?'回到窗边':'看全屋')+'<kbd>C</kbd>'
  $('.roomKeys').textContent=table?'W A S D 走动　·　点击地板寻路　·　拖动环视　·　R 出门':sky?'拖动观景　·　滚轮缩放　·　Esc 返回':'W A S D 走动　·　拖动环视　·　点手记写字，点灯换窗景'
  placePins()
 }
 function changeLens(view){
  if(!lot||draft||committing)return
  going=false
  if(view==='window'&&game.view!=='window')returnMode=game.view
  if(!view)view=game.view==='window'?returnMode:game.view==='eyes'?'table':'eyes'
  const old=game.view
  game.roomView(view);lensUI()
  if(old==='table'||view==='table')transition()
 }
 function overview(){
  if(!lot)return game.overview()
  if(draft)return
  if(game.view!=='table')changeLens('table')
  game.overview()
 }
 function paintLight(){
  if(!lot||draft||committing)return
  going=false
  const next=themes[(themes.indexOf(personalTheme||current.theme)+1)%3]
  previewLight(next===current.theme?null:next)
 }
 function previewLight(t){
  personalTheme=t
  $('#saveLight').hidden=!t
  if(t)$('#whichLight').textContent=choices.theme[themes.indexOf(t)]+' · 预览'
  game.setRoom({...current,theme:t||current.theme})
  updateName()
 }
 function forgetLight(){personalTheme=null;$('#saveLight').hidden=true}
 function acceptLight(){
  if(!lot||!personalTheme||draft||committing)return
  draft={...current,theme:personalTheme}
  forgetLight()
  saveRoom()
 }
 function touch(key){
  if(draft||committing||!lot)return
  if(key==='ritual')return game.ritual()
  if(key==='exit')exit()
  if(key==='window')changeLens('window')
  if(key==='lamp')paintLight()
  if(key==='note')openPages()
 }
 function openPages(day=clock()){
  if(!lot||draft)return
  going=false
  const all=pages(),now=clock(),keys=[...new Set([now,...Object.keys(all)])].sort().reverse()
  cardDay=keys.includes(day)?day:now
  const i=keys.indexOf(cardDay),today=now===cardDay
  const jump=(n,label,glyph)=>btn('noteDay:'+n,'',glyph,'x','aria-label="'+label+'" '+(keys[n]?'':'disabled'))
  show('窗边手记','<section class="notePaper"><div class="split">'+jump(i+1,'上一页','chevron-left')+
    '<b>'+cardDay.replaceAll('-',' . ')+'　'+(today?'今天':roomLabel(lot.key))+'</b>'+jump(i-1,'下一页','chevron-right')+'</div>'+
    '<textarea maxlength="360" aria-label="这间屋的手记" placeholder="窗外的岛屿漂向哪里了？" '+(today?'':'readonly')+'></textarea>'+
    '<div class="split"><small>'+esc(roomLabel(lot.key))+'</small><small id="letters"></small></div></section>'+
    '<p>文字只保存在当前浏览器。访客和明信片都看不到手记内容。</p>',
    btn('close','合上手记')+(today?btn('writePage','保存这页','check','primary'):btn('noteDay:0','回到今天','pencil-ruler','primary')))
  const box=$('.notePaper textarea')
  box.value=all[cardDay]||''
  box.oninput=()=>{
   $('#letters').textContent=box.value.length+' / 360'
   if(today){
    $('[data-do=writePage]').disabled=!box.value.trim()
    $('[data-do="noteDay:1"]').disabled=!keys[1]||box.value!==(all[cardDay]||'')
   }
  }
  box.oninput()
  if(today)box.focus()
 }
 function writePage(){
  if(!lot||!cardDay)return
  const value=$('.notePaper textarea')?.value.trim()
  if(!value)return
  const pagesNow=pages()
  pagesNow[cardDay]=value
  if(!store(pagesKey(),pagesNow))return
  hide();game.markNote(true);notice('这一页已留在这台设备上')
 }
 function noteDay(i){const day=[...new Set([clock(),...Object.keys(pages())])].sort().reverse()[+i];if(day)openPages(day)}
 function clock(){
  const d=new Date()
  return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
 }
 function albumKey(){return 'sky-stamps:'+(API.roomId||'local')}
 function updateDay(){
  today=clock()
  album=read(albumKey(),{})||{}
  collected=album[lot.key]?.day===today
  game.setStar(!collected)
  $('#getStar').innerHTML=icon(collected?'book-open':'spark')+(collected?'星星手账':'收集星星')+'<kbd>E</kbd>'
 }
 function updateName(){
  const count=1+peers().filter(q=>q.room===lot.key).length
  const phase=choices.theme[themes.indexOf(personalTheme||(draft||current).theme)]
  const who=API.selfId?(online()==='online'?count+' 人在屋里':'正在重连'):'单人'
  const line=lot.name+' · '+phase+' · '+who
  if($('#where').textContent!==line)$('#where').textContent=line
 }
 function transition(){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   $('#city').animate([{opacity:.36,transform:'scale(1.06)'},{opacity:1,transform:'scale(1)'}],{duration:360,easing:'ease-out'})
 }
 function enter(key,sky){
  const target=lots[key]
  if(!target||target.parts.length<2)return notice('这里还是空地。搭好作品，门就会打开。')
  if(lot||committing)return
  hide()
  lot=target;current=interiors[+key]
  if(themes.includes(sky)&&sky!==current.theme)previewLight(sky)
  else game.setRoom(current)
  const others=peers().filter(q=>q.room===lot.key)
  const landing=[[0,8],[-5.15,9.45],[5.15,9.45],[0,2.5],[0,-3]].find(([x,z])=>!others.some(p=>Math.hypot(x-p.x,p.z-z)<4.7))
  if(landing)[player.x,player.z]=landing
  $('#roomName').textContent=roomLabel(key)
  const windowName=windows.has(lot.name)?'赏窗景':'看星海'
  pins.window.querySelector('span').textContent=windowName
  pins.window.title=windowName;pins.window.setAttribute('aria-label',windowName)
  document.body.classList.add('indoors')
  panel.hidden=false;door.hidden=true
  $('#city').setAttribute('aria-label','室内，拖动旋转，点击地板行走，点击星星收集')
  updateName();updateDay();game.markNote(Object.keys(pages()).length>0)
  lensUI();API.move(player);transition()
 }
 function exit(){
  if(!lot||committing)return
  hide();stopPlanning()
  game.leaveRoom(lot);lot=null;current=null;forgetLight();lensUI()
  panel.hidden=true;document.body.classList.remove('indoors')
  $('#city').setAttribute('aria-label','我的第一条街，拖动转动视角，点地面行走，点建筑看价格')
  API.move(player);transition()
 }
 function stopPlanning(){
  draft=null;going=false;tray.hidden=true;document.body.classList.remove('planning')
  game.stop()
 }
 function drawChoices(){
  const group=(field,label)=>'<div class="furnish-row"><b>'+label+'</b>'+choices[field].map((text,i)=>{
   if(field==='decor'&&!i&&windows.has(lot.name))text='茶器'
   const on=draft[field]===(field==='theme'?themes[i]:i)
   return '<button data-do="choice:'+field+'-'+i+'" aria-pressed="'+on+'">'+(field==='theme'?'<i class="swatch '+themes[i]+'"></i>':'')+text+'</button>'
  }).join('')+'</div>'
  tray.innerHTML='<div class="split"><h2>布置房间</h2>'+btn('cancelRoom','','x','x','aria-label="取消预览"')+'</div>'+
    group('theme','窗外')+group('layout','座位')+group('decor','陈列')+
    '<div class="split"><small>'+(API.selfId?'保存后同街伙伴可见':'保存到本机')+'，不计入实体套装</small>'+btn('saveRoom',committing?'保存中':'保存布置','check','',committing?'disabled':'')+'</div>'
  updateName()
 }
 function plan(){
  if(!lot||committing)return
  previousMode=game.view==='window'?returnMode:game.view
  if(game.view!=='table')changeLens('table')
  going=false;game.stop();draft={...current,theme:personalTheme||current.theme};forgetLight()
  tray.hidden=false;document.body.classList.add('planning');game.reset()
  drawChoices()
 }
 function choice(pick){
  if(!draft||committing)return
  const [field,v]=pick.split('-')
  const next=field==='theme'?themes[+v]:+v
  if(next===draft[field])return
  draft[field]=next;game.setRoom(draft);drawChoices()
 }
 function cancelRoom(){
  if(!draft||committing)return
  stopPlanning();game.setRoom(current);changeLens(previousMode);updateName()
 }
 function receive(f){
  if(!f||f.version<=interiors[+f.key].version)return
  interiors[+f.key]=f
  if(f.key!==lot?.key)return
  current=f
  if(!committing){
   const conflict=!!draft
   forgetLight();stopPlanning();game.setRoom(current);if(conflict)changeLens(previousMode);updateName()
   notice(conflict?'伙伴刚保存了新的布置，已停止预览，请重新布置。':'伙伴换了房间布置')
  }
 }
 async function saveRoom(){
  if(!draft||committing)return
  const restore=!tray.hidden
  committing=true;if(restore)drawChoices()
  let msg=''
  try{
   const key=lot.key
   let saved
   if(API.selfId)saved=await API.furnish(key,draft.version,draft)
   else{
    saved={...draft,version:draft.version+1}
    if(!store(local(key),saved))throw Error('本机保存失败')
   }
   if(saved.version>=interiors[+key].version)interiors[+key]=saved
   msg='布置已保存'+(API.selfId?'，伙伴进门就能看到':'')
  }catch(err){
   if(err.interior)receive(err.interior)
   msg=err.message
  }finally{
   committing=false;stopPlanning();current=interiors[+lot.key]
   game.setRoom(current);if(restore)changeLens(previousMode);updateName();notice(msg)
  }
 }
 function journal(fresh=false){
  if(!lot||draft)return
  const stamps=lots.filter(l=>l.parts.length>1||album[l.key])
  const found=stamps.filter(l=>album[l.key]).length
  const count=Object.values(album).reduce((a,m)=>a+(m?.count||0),0)
  const title=fresh?'收到一颗'+starTitle(lot.key):'我的星星手账'
  show(title,'<div class="stampHero">'+icon('spark')+'<b>'+esc(roomLabel(lot.key))+' · '+esc(today)+'</b><span>'+roomMessage(lot.key)+'</span></div>'+
   '<div class="line">点亮 '+found+' / '+stamps.length+' 间房<b>已收集 '+count+' 颗</b></div>'+
   '<div class="stampList">'+stamps.map(l=>'<div class="'+(album[l.key]?'lit':'')+'">'+icon('spark')+'<b>'+starTitle(l.key)+'</b><small>'+esc(l.name)+'</small></div>').join('')+'</div>'+
   '<p>每间屋的星星每天会再亮一次。手账保存在本机，换一间屋就能发现另一颗。</p>',
   btn('close','继续逛')+btn('postcard','拍张明信片','camera','primary'))
 }
 function collect(){
  if(!lot||draft)return
  going=false;game.stop()
  if(collected)return journal()
  player.yaw=0
  album[lot.key]={day:today,count:(album[lot.key]?.count||0)+1}
  if(!store(albumKey(),album))return
  updateDay();journal(true)
 }
 function getStar(){
  if(!lot||draft)return
  if(game.view==='window')changeLens()
  if(collected)return journal()
  if(Math.abs(player.x)<3.3&&player.z<=-5.25)return collect()
  game.walkTo(0,-6);going=true
 }
 function tick(near){
  if(!lot){
   const available=near.parts.length>1&&Math.abs(player.x-near.cx)<8&&player.z>=2.6&&player.z<20
   if(door.hidden===available)door.hidden=!available
   return
  }
  if(clock()!==today)updateDay()
  placePins()
  updateName()
  if($('#pop').open||draft)return
  if(player.z>12.35&&Math.abs(player.x)<3.7)return exit()
  if(going&&Math.abs(player.x)<3.3&&player.z<=-5.25)collect()
 }
 function shoot(){
  if(!lot||draft)return
  hide();game.stop();going=false
  const pic=game.snapshot()
  if(!pic)return
  const w=pic.width,h=pic.height,min=Math.min(w,h),pad=Math.round(min*.035),foot=Math.round(min*.14)
  const sheet=document.createElement('canvas')
  sheet.width=w+2*pad;sheet.height=h+pad+foot
  const c=sheet.getContext('2d')
  c.fillStyle='#fff9e9';c.fillRect(0,0,sheet.width,sheet.height);c.drawImage(pic,pad,pad)
  c.fillStyle='#20484b';c.font='bold '+(min*.044)+'px sans-serif';c.fillText(roomLabel(lot.key),pad,h+pad+foot*.46)
  c.fillStyle='#657e79';c.font=(min*.027)+'px sans-serif'
  c.fillText(roomMessage(lot.key),pad,h+pad+foot*.77,w*.63)
  c.textAlign='right';c.fillStyle='#b3532f';c.font='bold '+(min*.033)+'px sans-serif'
  c.fillText(today.replaceAll('-','.'),w+pad,h+pad+foot*.59)
  postcard=sheet.toDataURL('image/png')
  show('此刻的云海','<img class="roomPrint" src="'+postcard+'" alt="房间明信片"><p>保留场景里的人仔和家具。明信片只下载到你的设备。</p>',btn('close','返回')+btn('keepCard','保存明信片','download','primary'),true)
 }
 function keepCard(){
  if(!postcard)return
  const a=document.createElement('a');a.download=roomLabel(lot.key)+'-'+today+'.png';a.href=postcard;a.click()
 }
 function ready(state){
  for(const {key} of lots)interiors[+key]=clean(key,API.selfId?null:read(local(key),state.source?.[key]))
  for(const data of state.interiors||[])interiors[+data.key]=clean(data.key,data)
  if(lot){
   current=interiors[+lot.key];stopPlanning();forgetLight()
   game.setRoom(current);game.markNote(Object.keys(pages()).length>0);updateDay();updateName()
  }
 }
 return {snapshot:()=>interiors.map(({key,theme,layout,decor})=>({key,theme,layout,decor})),tick,enter,exit,receive,touch,overview,changeLens,ready,getStar,plan,cancelRoom,
  get key(){return lot?.key??''},get editing(){return !!draft},
  calls:{roomView:()=>changeLens(),touch,writePage,noteDay,acceptLight,undoLight:()=>previewLight(null),door:()=>enter(game.near().key),visit:enter,out:exit,plan,choice,cancelRoom,saveRoom,getStar,postcard:shoot,keepCard,houseInvite:invite,album:()=>journal()}}
}
