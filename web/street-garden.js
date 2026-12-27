'use strict'
function streetGarden({btn,icon,show,hide,read,store,cleanup,esc,stamp,lots,player,game,notice,blocked,where,shelf,market,guide,money}){
 const C=StreetGardenCore,A=StreetAPI,$=s=>document.querySelector(s)
 const api=()=>[where().id,A.roomId,A.selfId].join('/')
 const bed=()=>state.beds[k],now=()=>Date.now()+skew
 const stash=()=>{
  const book=read('flower-album',[])
  if(!Array.isArray(book))return []
  return book.flatMap(key=>{try{return [C.decode(key)]}catch{return []}})
 }
 const catalogue=()=>[...new Map([...C.presets,...stash()].map(s=>[C.code(s),s])).values()]
 const ordinal=['萌芽','花苞','盛开']
 let scope='',seq=0,state=C.state(),skew=0,timer,busy=false,ready=false,kind='',k=0,watched=0
 let design=C.presets[0],draft='',note='',viewer,parents=[0,1],sample=0,seen
 function apply(s){
  if(!s||s.version<state.version)return
  state=s;skew=state.now-Date.now()
  game.garden.update(state,now())
  clock()
 }
 async function request(act,data={}){
  if(A.selfId){
   const p='garden-profile-v1'
   let profile=read(p)
   if(typeof profile!=='string'||!/^[0-9a-f]{48}$/.test(profile)){
    profile=StreetRetailCore.nonce(24)
    if(!store(p,profile)||read(p)!==profile)throw Error('请先给花圃凭据腾出本机空间。')
   }
   return A.garden(act,{...data,profile})
  }
  if(A.invite())throw Error('请重新加入街区。')
  const me={id:'me',name:player.name},key='garden:'+where().id,base=read(key,C.state())
  const next=C.action(base,me,{...data,act},Date.now(),true)
  if(act!=='list'&&!store(key,next))throw Error('没有空间保存花圃，请先为本机腾出空间。')
  return C.view(next,me)
 }
 async function poll(){
  clearTimeout(timer)
  const id=scope
  try{if(!document.hidden&&!busy&&id===api()) {
   const data=await request('list')
   if(scope===id)apply(data)
  }}catch{}
  finally{if(scope===id)timer=setTimeout(poll,5200)}
 }
 function arrive(){
  scope=api();busy=false;seq++;kind='';ready=false;state=C.state();skew=0
  game.garden.update(state,now())
  const target=scope
  if(A.selfId)A.writer().then(r=>{if(target===scope)ready=!!r.ready}).catch(()=>{})
  poll()
 }
 function panel(mode,title,body,foot,large=true){
  show(title,'<section class="gd">'+body+'</section>',foot,large)
  const id=++seq
  kind=mode
  $('#pop').classList.add('gdPop')
  cleanup(()=>{viewer?.dispose();viewer=null;kind='';seq++;busy=false;clearTimeout(beeTimer);clearInterval(watch)})
  const watch=setInterval(clock,700)
  return id
 }
 async function send(act,payload,done){
  if(busy)return
  const mark=seq,id=scope
  busy=true
  $('.gd')?.setAttribute('aria-busy','true')
  try{
   const r=await request(act,payload)
   if(scope!==id)return
   const ok=mark===seq
   if(ok)busy=false
   apply(r)
   if(ok&&mark===seq)done?.()
  }catch(e){
   if(mark===seq){
    busy=false
    if(act!=='list'){open(k);notice(e.message)}
    else notice(e.message)
   }
  }finally{if(mark===seq){busy=false;$('.gd')?.removeAttribute('aria-busy')}}
 }
 function clock(){
  if(busy||!kind)return
  if(kind==='home'){
   if(seen!==summary())home()
   return
  }
  if(kind!=='inspect'&&kind!=='bee')return
  const f=bed()
  if(!f||watched!==f.id)return home()
  const stage=C.stage(f,now())
  if(kind==='bee'){if(stage===2||f.bees)info();return}
  if(seen!==details())return info()
  if($('#gdClock'))$('#gdClock').textContent=Math.ceil(C.millis(f,now())/1000)+' 秒后开花'
 }
 const summary=()=>state.version+'|'+state.beds.map(f=>f?C.stage(f,now()):'-').join('')
 const details=()=>{const f=bed();return [f.id,f.water.length,f.bees,C.stage(f,now())].join()}
 const model=s=>C.kit(s)
 const thumb=(seed,stage=2)=>'<img src="'+game.preview(C.kit(seed,stage).parts)+'" alt="'+C.name(seed)+'">'
 const back=()=>btn('gdHome','全街花圃','chevron-left')
 const blank=()=>[...lots].sort((a,b)=>Math.abs(player.x-a.cx)-Math.abs(player.x-b.cx)).find(l=>!state.beds[+l.key])
 function open(idx){
  if(blocked())return
  panel('load','街角花圃','<p>正在看看街上开了哪些花…</p>',btn('garden','再试一次','rotate-cw'),false)
  send('list',{},()=>idx!=null&&lots[idx]?select(+idx):home())
 }
 function home(){
  const filled=state.beds.filter(Boolean),grown=filled.filter(f=>C.stage(f,now())===2)
  seen=summary()
  panel('home','街角花圃',
   '<div class="gdBanner"><div><small>'+esc(where().name)+'　·　已开花 '+grown.length+' / 8</small><h2>让街道长出你的花</h2><p>种下后两分钟开花。浇水或帮蜜蜂配对，各提前一分钟。朋友也能来浇水。</p></div>'+thumb(grown[0]?.seed||design)+'</div>'+
   '<div class="gdList">'+[...lots].sort((a,b)=>a.cx-b.cx).map(l=>{
    const i=+l.key,f=state.beds[i],st=f?C.stage(f,now()):0
    return btn('gdBed:'+i,(f?thumb(f.seed,st):icon('plus'))+'<b>'+esc(l.name)+'</b><small>'+(f?(f.mine?'我的':esc(f.by))+' · '+ordinal[st]:'可种植')+'</small>','','gdCell'+(f?' filled':''))
   }).join('')+'</div><p>成熟后大家都能留种、杂交和收藏图纸。'+(A.selfId?'同一条街每人最多种三盆。':'离线模式下可独自照顾整条街。')+' 花圃独立于建筑，移栽不会修改房子。</p>',
   btn('gdBook','种子簿 '+stash().length,'book-open')+btn('gdAlbum','杂交实验','spark')+btn('gdNew','设计一盆花','flower','sun',!blank()?'disabled':'')) 
 }
 function select(i){k=i;if(bed())info();else editor()}
 function stagePanel(){
  return '<div class="gdViewer"><div id="gd3d"><canvas></canvas></div><small>拖动旋转　·　滚轮缩放</small></div>'
 }
 function render(ps){
  if(!viewer)viewer=kitViewer($('#gd3d'))
  viewer.update({check:B.check(ps),ranges:[ps]})
 }
 function editor(){
  if(bed())return info()
  const opts=lots.filter(l=>!state.beds[+l.key])
  if(!opts.length)return home()
  const plant=!!opts.find(l=>+l.key===k)
  if(!plant)k=+opts[0].key
  const labels=['花型','花瓣','花芯','花盆','叶色','高度']
  panel('editor','设计一盆花',
   '<div class="gdLayout">'+stagePanel()+'<div><div class="split"><h2 id="gdTitle"></h2>'+btn('gdRoll','换一盆','rotate-cw','small')+'</div><small id="gdTag"></small>'+
   '<div class="gdRow">'+C.traits.map(([field,list],i)=>'<label>'+labels[i]+'<select data-trait="'+field+'">'+list.map(v=>'<option>'+v+'</option>').join('')+'</select></label>').join('')+'</div>'+
   '<label class="gdAddress">种在<select id="gdAddress">'+opts.map(l=>'<option value="'+l.key+'" '+(+l.key===k?'selected':'')+'>'+esc(l.name)+' · '+(+l.key+1)+' 号花圃</option>').join('')+'</select></label>'+
   '<div class="gdAsk"><input id="gdWish" maxlength="140" placeholder="想要一盆白瓷盆的粉色山茶" value="'+esc(draft)+'">'+btn('gdAI',ready?'本机 AI':'快速配色','spark','small')+'</div><small id="gdNote" aria-live="polite"></small></div></div>'+
   '<div class="gdBar">'+C.presets.map((v,i)=>btn('gdSample:'+i,thumb(v)+'<small>'+v.flower+'</small>')).join('')+'</div>'+
   '<p>'+(A.selfId?'种下后，花型和昵称会显示在共建街上，管理凭据保存在当前浏览器。':'离线种植只会保存在当前设备。')+' 愿望留在本机，成品包含图中的底座。</p>',
   back()+btn('gdWork','看图纸','boxes')+btn('gdPlant',A.selfId?'公开种下':'种在门前','flower','sun'))
  $('#gdAddress').onchange=e=>{k=+e.target.value}
  $('#gdWish').oninput=e=>{draft=e.target.value}
  for(const sel of document.querySelectorAll('.gd [data-trait]'))sel.onchange=()=>change({...design,[sel.dataset.trait]:sel.value},'手工搭配')
  change(design,note)
 }
 function change(s,msg=''){
  design=C.seed(s);note=msg
  const work=model(design)
  render(work.parts)
  $('#gdTitle').textContent=work.name
  $('#gdTag').textContent=C.code(design)+' · '+work.parts.length+' 件 · 演示估价 '+money(A.estimate(work.parts).unit_cents)
  $('#gdNote').textContent=msg||(ready?'AI 在本机运行，明确提到的颜色优先。':'可输入花名、高度与颜色，按关键词配色。')
  for(const sel of document.querySelectorAll('.gd [data-trait]'))sel.value=design[sel.dataset.trait]
 }
 async function ask(){
  const wish=draft.trim()
  if(!wish)return notice('给小砌一句愿望吧。')
  if(!ready)return change(C.wish(design,wish),'已按关键词配色，可继续手动调整。')
  if(busy)return
  const mark=seq
  busy=true
  $('#gdNote').textContent='小砌正在本机试配花色…'
  for(const el of document.querySelectorAll('.gdPop :is(button,select,input):not(.head button)'))el.disabled=true
  try{
   const data=await A.seed(wish,design)
   if(mark===seq)change(C.wish(data.plan,wish),'本机 '+data.source+' · 搭配完成，种下前还能调整。')
  }catch(e){if(mark===seq)change(C.wish(design,wish),'本机模型暂时不可用，已按关键词试配。')}
  finally{if(mark===seq){
   busy=false
   for(const el of document.querySelectorAll('.gdPop :is(button,select,input):not(.head button)'))el.disabled=false
  }}
 }
 function info(){
  const f=bed()
  if(!f)return home()
  watched=f.id;seen=details()
  const st=C.stage(f,now()),grown=st===2
  const tag=grown?'花开啦 · 欢迎留种':'<span id="gdClock">'+Math.ceil(C.millis(f,now())/1000)+' 秒后开花</span>'
  panel('inspect',C.name(f.seed),
   '<div class="gdLayout">'+stagePanel()+'<div><small>'+esc(lots[k].name)+'　/　'+esc(f.by)+'种下</small><h2>'+tag+'</h2><div class="gdPhases">'+ordinal.map((s,j)=>'<b class="'+(j<=st?'on':'')+'">'+s+'</b>').join('')+'</div>'+
   '<p>'+(grown?'花留在原地，每个人都可以复制这颗种子。两粒花种能配出新的花色。':'你可以自己浇水，再帮蜜蜂为花配对。两位街坊分别浇一次水也能立即开花。')+'</p>'+
   '<div class="gdTools">'+(grown?btn('gdHarvest','取一粒种子','flower','primary')+btn('gdPeek','3D 跟拼','boxes'):btn('gdWater',f.watered?'已浇水':'帮忙浇水','droplet','primary',f.watered?'disabled':'')+btn('gdBee',f.bees?'已授粉':'蜜蜂配对','spark','',f.bees?'disabled':''))+'</div>'+
   '<div class="gdTools">'+btn('gdFind','去门口','map-pin')+(f.mine?btn('gdDig','移走花盆','undo-2'):'')+'</div><p>种子 '+C.code(f.seed)+'　·　已浇水 '+f.water.length+' 次</p></div></div>',
   back()+btn('gdBook','种子簿','book-open')+btn('gdWork','看成品图纸','box','sun'))
  render(C.kit(f.seed,st).parts)
 }
 function sendBed(act,data={}){
  send(act,{k,id:act==='plant'?0:watched,...data},()=>{
   if(act==='plant')stamp('plant')
   if(act==='dig')return home()
   info()
  })
 }
 function keep(s){
  const codes=[...new Set([C.code(s),...stash().map(C.code)])].slice(0,72)
  return store('flower-album',codes)
 }
 function harvest(){
  const f=bed()
  if(!f||watched!==f.id||C.stage(f,now())<2)return home()
  if(keep(f.seed)){stamp('bloom');design=f.seed;book()}
 }
 function book(){
  const saved=stash()
  panel('book','种子簿　·　'+saved.length+' / 72',
   '<p>最近收下的 72 粒种子会保留在这台设备上。六位数字就是可以交换的种子编号。</p>'+
   '<div class="gdAsk"><input id="gdCode" maxlength="6" placeholder="朋友给的六位编号" inputmode="numeric" aria-label="六位花种编号">'+btn('gdParse','试种','flower')+'</div>'+
   '<div class="gdList">'+catalogue().map((s,i)=>btn('gdPlantCode:'+C.code(s),thumb(s)+'<b>'+C.name(s)+'</b><small>'+C.code(s)+'</small>','','gdCell filled')).join('')+'</div>',
   back()+btn('gdAlbum','杂交实验','spark','sun'))
 }
 function plantCode(key){
  try{design=C.decode(key)}catch(e){return notice(e.message)}
  const l=blank()
  if(!l)return shelf.showcase(model(design),book)
  k=+l.key;note='种子 '+key;editor()
 }
 function cross(){
  const choices=catalogue()
  const s=C.breed(choices[parents[0]],choices[parents[1]],sample)
  design=s
  panel('cross','杂交实验',
   '<div class="gdLayout">'+stagePanel()+'<div><h2>'+C.name(s)+'</h2><small>子代 '+C.code(s)+' · 第 '+(sample+1)+' 次试配</small>'+
   '<div class="gdParents">'+parents.map((i,j)=>'<label>'+thumb(choices[i])+'<select aria-label="选择亲本 '+(j+1)+'" id="gdParent'+j+'">'+choices.map((p,q)=>'<option value="'+q+'" '+(q===i?'selected':'')+'>'+C.name(p)+' · '+C.code(p)+'</option>').join('')+'</select></label>').join('')+'</div>'+
   '<p>从两位亲本继承花型、色彩和高度，其中一项会变异。也可与种子簿里的新花试配。</p>'+btn('gdAgain','再试一次','rotate-cw')+'</div></div>',
   btn('gdBook','种子簿','book-open')+btn('gdWork','看图纸','box')+btn('gdBreed','收藏子代','flower','sun'))
  for(let j=0;j<2;j++)$('#gdParent'+j).onchange=e=>{parents[j]=+e.target.value;sample=0;cross()}
  render(model(s).parts)
 }
 function dig(){
  const f=bed()
  if(!f?.mine||watched!==f.id)return home()
  panel('dig','从花圃移走？','<p>会把「'+C.name(f.seed)+'」从'+esc(lots[k].name)+'门前移走，其他街坊也能用这块花圃。'+(C.stage(f,now())===2?'先自动保留一粒种子。':'未开花的进度将丢失。')+'</p>',btn('gdInfo','留在这里')+btn('gdUproot','确认移走','undo-2'),false)
 }
 let beeTimer,trail=[],done=new Set(),pairs=[]
 function bees(){
  if(!bed()||watched!==bed().id||C.stage(bed(),now())===2)return info()
  pairs=C.cards(watched);trail=[];done.clear();beeTimer=0
  panel('bee','为花授粉','<div class="gdBee"><div class="split"><b>翻开两张相同的花</b><small id="gdScore">0 / 6</small></div>'+
   '<div id="gdBees">'+pairs.map((_,i)=>btn('gdCard:'+i,icon('flower'),'','gdSeed','aria-label="第 '+(i+1)+' 张"')).join('')+'</div>'+
   '<p>找到全部六对，花期提前一分钟。不计时，翻错可以继续试。</p></div>',btn('gdInfo','回花圃','chevron-left')+btn('gdBee','重新翻牌','rotate-cw'),false)
 }
 function flip(i){
  if(busy||beeTimer||done.has(i)||trail.length%2&&trail.at(-1)===i)return
  const card=j=>$('#gdBees').children[j]
  const target=card(i)
  target.innerHTML=thumb(C.presets[pairs[i]])
  target.setAttribute('aria-label',C.flowers[pairs[i]])
  target.classList.add('up')
  trail.push(i)
  if(trail.length%2)return
  const j=trail.at(-2)
  if(pairs[i]===pairs[j]){
   done.add(i);done.add(j);target.disabled=card(j).disabled=true
   $('#gdScore').textContent=String(done.size/2)+' / 6'
   if(done.size===12)beeTimer=setTimeout(()=>{beeTimer=0;sendBed('bees',{moves:trail})},310)
  }else beeTimer=setTimeout(()=>{
   for(const n of [i,j]){
    card(n).innerHTML=icon('flower');card(n).classList.remove('up')
    card(n).setAttribute('aria-label','第 '+(n+1)+' 张')
   }
   beeTimer=0
   if(trail.length>=1000){bees();notice('花卡已复位，可以继续挑战。')}
  },690)
 }
 function work(){
  const item=model(kind==='inspect'?bed().seed:design)
  shelf.showcase(item,kind==='inspect'?info:kind==='cross'?cross:editor)
 }
 const calls={
  garden:()=>open(),gdHome:home,gdBed:i=>select(+i),gdNew:()=>{if(blank())select(+blank().key)},
  gdSample:i=>change(C.presets[+i]),gdRoll:()=>change(C.breed(design,C.presets[Math.floor(Math.random()*6)],Math.floor(Math.random()*999999))),
  gdPlant:()=>sendBed('plant',{seed:design}),gdInfo:info,gdWater:()=>sendBed('water'),gdDig:dig,
  gdUproot:()=>{const f=bed();if(!f||f.id!==watched)return home();if(C.stage(f,now())===2&&!keep(f.seed))return;sendBed('dig')},
  gdFind:()=>{hide();game.teleport(lots[k])},gdAI:ask,gdWork:work,gdHarvest:harvest,gdBook:book,
  gdParse:()=>plantCode($('#gdCode').value.trim()),gdPlantCode:plantCode,gdBee:bees,gdCard:i=>flip(+i),
  gdAlbum:()=>{parents=[0,1];sample=0;cross()},gdAgain:()=>{sample++;cross()},
  gdBreed:()=>{if(keep(design))book()},gdPeek:()=>guide(model(bed().seed),info)
 }
 return {open,calls,arrive,keep,space:s=>{const h=stash();return h.length<72||h.some(item=>C.code(s)===C.code(item))}}
}
