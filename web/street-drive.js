// 造车试驾 · a local garage, three circuits and a personal ghost for each track.
;(function(root){
'use strict'
const C=root.DriveCore,S=root.DriveScene
const hex=c=>root.LIB.e.colors[c].hex
const clock=t=>{
 const n=Math.round(t*100)
 return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0')
}
const button=(op,label,cls='',props='')=>'<button type="button" data-drive="'+op+'" class="'+cls+'" '+props+'>'+label+'</button>'
const symbols={
 go:'M4 19V4l8 1 8-1v10l-8 1-8-1',pause:'M8 5v14m8-14v14',
 view:'M3 8h4l2-3h6l2 3h4v12H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 reset:'M6 9H2V5m0 4a10 10 0 1 1 1 8',back:'M11 5 4 12l7 7M4 12h16',
 left:'M16 5 9 12l7 7',right:'M8 5l7 7-7 7',turn:'M6 5 3 9l4 3M3 9c8-8 20-2 18 4-1 5-12 7-16 2'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[k]+'" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const dot=(op,k,title)=>button(op,icon(k),'dr-dot','aria-label="'+title+'" title="'+title+'"')
const hand=(dir,label,cls,aria)=>'<button type="button" data-wheel="'+dir+'" aria-label="'+aria+'" class="'+cls+'">'+label+'</button>'
const trackKey=id=>'drive-lap-'+id
function diagram(map,hud=false){
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
 for(const r of map.road){x0=Math.min(x0,r.x);x1=Math.max(x1,r.x);z0=Math.min(z0,r.z);z1=Math.max(z1,r.z)}
 const scale=Math.min(141/(x1-x0),106/(z1-z0)),cx=(x0+x1)*.5,cz=(z0+z1)*.5
 const p=a=>[(a.x-cx)*scale+80,(a.z-cz)*scale+62]
 const poly=map.road.filter((r,i)=>i%11===0).map(a=>p(a).map(Math.round).join(',')).join(' ')
 const pin=(a,r,c)=>'<circle cx="'+p(a)[0]+'" cy="'+p(a)[1]+'" r="'+r+'" fill="'+c+'"/>'
 const route='<polygon points="'+poly+'" fill="none" stroke="currentColor" stroke-width="'+(hud?4:8)+'" stroke-linejoin="round"/>'
 const svg='<svg viewBox="0 0 160 124" class="dr-route" aria-hidden="true">'+route+
  (hud?map.pads.map(a=>pin(map.at(a.s),3.6,'#ffb838')).join('')+'<circle class="dr-copy" r="5.15" fill="#52edff" opacity="0"/><circle class="dr-you" r="6.77" fill="#fc4339" stroke="#fff" stroke-width="2.5"/>':pin(map.at(0),10,'#ff5941'))+'</svg>'
 return {svg,p}
}
function workshop(maps,records){
 const h=(s,p='')=>'<h3>'+s+'<small>'+p+'</small></h3>'
 const group=(type,items)=>'<div class="dr-choices">'+items.map((v,i)=>button(type+i,v.name||v)).join('')+'</div>'
 return '<section id="driveShop"><div class="dr-model">'+
  '<div id="driveSpin">'+dot('rear','turn','转到车尾或车头')+button('base','展示底座','dr-base')+
  '<span class="dr-tip">拖动车身 · 环视细节</span></div>'+
  '<div class="dr-quote"><div><b id="dr-name"></b><small id="dr-caption"></small></div><div><strong id="dr-money"></strong><small id="dr-count"></small></div></div>'+
  '<div class="dr-proof" role="status"></div></div>'+
  '<div id="dr-settings"><div>'+h('车型','<span id="dr-role"></span>')+group('style',C.chassis)+'</div>'+
  '<div>'+h('车漆','<span id="dr-paint"></span>')+'<div class="dr-swatches">'+C.paints.map((v,i)=>
  button('paint'+i,'','', 'style="--paint:'+hex(v.body)+';--trim:'+hex(v.trim)+';--ink:'+hex(v.ink)+'" title="'+v.name+'" aria-label="'+v.name+'"')).join('')+'</div></div>'+
  '<div>'+h('车头灯组')+group('front',C.fronts)+'</div>'+
  '<div>'+h('车尾组件')+group('tail',C.tails)+'</div>'+
  '<div>'+h('手绘车标','点格子，车顶和引擎盖一起换')+'<div class="dr-painter"><div class="dr-grid">'+
  Array.from({length:12},(_,i)=>button('pixel'+i,'','','aria-label="车标第 '+(1+(i>>2))+' 行第 '+(i%4+1)+' 格"')).join('')+'</div>'+
  '<div class="dr-patterns">'+C.patterns.map((v,i)=>button('pattern'+i,v.name)).join('')+button('undo','撤回')+'</div></div></div></div>'+
  '<div class="dr-course">'+h('计时挑战','<span id="dr-best"></span>')+
  '<div class="dr-tracks">'+maps.map((m,i)=>button('track'+i,diagram(m).svg+
    '<span><b>'+m.name+'</b><small>'+C.tracks[i].title+'</small><small>'+(records[i]?'纪录 '+clock(records[i].time):Math.round(m.length)+' 米')+'</small></span>')).join('')+'</div></div>'+
  '<div class="dr-spec"><span>实体为静态摆件，积木轮胎无转轴。</span><span>成绩与个人影车仅保存在本机。</span></div></section>'
}
function gameUI(m,route,best){
 return '<div id="dr-world"></div><div id="dr-speedlines"></div><section class="dr-ui">'+
  '<div class="dr-counter dr-glass"><small>'+m.name+'　<span id="dr-zone">1 / 4</span></small>'+
  '<strong id="dr-time">0:00.00</strong><small id="dr-target">'+(best?'个人纪录 '+clock(best.time):'金牌 '+clock(m.targets[0]))+'</small><div><i id="dr-lap"></i></div></div>'+
  '<div class="dr-nav">'+dot('view','view','切换跟车视角 (C)')+dot('recover','reset','回到路中 (R)')+dot('pause','pause','暂停 (Esc)')+'</div>'+
  '<div class="dr-glass dr-mini">'+route.svg+'</div>'+
  '<div class="dr-meter dr-glass"><div><strong id="dr-speed">0</strong><small>km/h</small></div><span id="dr-boost">漂移蓄力</span><div class="dr-bar"><i></i></div></div>'+
  '<div class="dr-desktop dr-glass">W 加速　S 制动　A D 转向　空格漂移　Esc 暂停</div>'+
  '<div class="dr-touch">'+hand('left',icon('left'),'dr-left','左转')+hand('right',icon('right'),'dr-right','右转')+
   hand('brake','制动','dr-brake','制动')+hand('drift','漂移','dr-drift','漂移蓄力')+hand('gas','油门','dr-throttle','加速')+'</div>'+
  '<div id="dr-note" role="status"></div><div id="dr-countdown"></div></section>'+
  '<div id="dr-overlay" hidden><section role="dialog" aria-modal="true" aria-label="试驾控制"></section></div>'
}
root.streetDrive=function(options){
 const {show,hide,read,store,cleanup,money,game,notice,shelf,blocked}=options
 let maps,records,prefs,kit,rootNode,stopRace
 const savePrefs=()=>store('drive-garage',prefs)
 function open(){
  if(rootNode||blocked?.())return
  maps??=C.tracks.map((_,i)=>C.course(i))
  records=maps.map(m=>C.validRecord(read(trackKey(m.id)),m))
  const saved=read('drive-garage',{})||{},touch=innerWidth<=810||navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
  prefs={config:C.read(read),track:Number.isInteger(saved.track)&&maps[saved.track]?saved.track:0,
   auto:typeof saved.auto==='boolean'?saved.auto:touch,view:saved.view===1?1:0,ghost:saved.ghost!==false}
  garage()
 }
 function garage(){
  show('造车试驾',workshop(maps,records),button('collect','收藏图纸')+button('materials','用料与估价')+button('launch',icon('go')+'出发试驾','dr-launch'),true)
  const dialog=document.querySelector('#pop')
  dialog.classList.add('dr-garage')
  const q=s=>dialog.querySelector(s),el=key=>q('[data-drive="'+key+'"]'),on=(k,v)=>el(k).setAttribute('aria-pressed',String(v))
  const report=(s,warn=false)=>{q('.dr-proof').textContent=s;q('.dr-proof').classList.toggle('warn',warn)}
  let display,base=false,history=[]
  try{display=S.garage(q('#driveSpin'))}catch{report('暂时无法启动 3D 预览，请刷新后重试。',true)}
  function routes(){
   maps.forEach((m,i)=>on('track'+i,i===prefs.track))
   q('#dr-best').textContent='金牌 '+clock(maps[prefs.track].targets[0])+' · 个人最快圈可生成影车'
  }
  function refresh(){
   const v=prefs.config=C.normalize(prefs.config),c=C.paints[v.paint],model=C.chassis[v.style]
   for(const [k,items] of Object.entries({style:C.chassis,paint:C.paints,front:C.fronts,tail:C.tails}))
    items.forEach((p,i)=>on(k+i,v[k]===i))
   C.patterns.forEach((p,i)=>on('pattern'+i,p.bits===v.bits))
   for(let i=0;i<12;i++){
    const set=v.bits[i]==='1'
    el('pixel'+i).style.background=hex(set?c.ink:c.body);on('pixel'+i,set)
   }
   q('#dr-paint').textContent=c.name;q('#dr-caption').textContent=model.note
   q('#dr-role').textContent=model.role+' · '+Math.round(model.speed*3.6)+' km/h'
   el('undo').disabled=!history.length
   try{
    kit=C.build(v)
    const cost=root.StreetAPI?.estimate?.(kit.parts)
    q('#dr-count').textContent=kit.parts.length+' 件 · '+kit.check.steps+' 步'
    q('#dr-money').textContent=cost?money(cost.unit_cents):'待核价'
    q('#dr-name').textContent=kit.name
    display?.load(kit,base)
    if(display)report('可拆车身 '+kit.vehicle.length+' 件 · 16 个连接点 · '+kit.check.revision)
   }catch(e){kit=null;report('暂时无法组装 · '+e.message,true)}
   el('launch').disabled=!kit||!display;el('collect').disabled=el('materials').disabled=!kit
  }
  function click(e){
   const btn=e.target.closest('[data-drive]'),op=btn?.dataset.drive
   if(!op)return
   e.stopPropagation()
   if(op==='rear')return display?.rear()
   if(op==='base'){
    base=!base;buttonText();display?.mode(base);return
   }
   if(op==='launch'||op==='collect'||op==='materials'){
    if(!kit)return
    savePrefs()
    if(op==='launch'){hide();launch();return}
    if(op==='materials')return shelf.showcase(kit,garage)
    if(shelf.saveWork(kit))report('已收藏整套图纸，可在作品架查看、摆上街或加入材料篮。')
    return
   }
   if(op==='undo'){
    if(history.length)prefs.config=history.pop()
   }else{
    const [,k,id]=op.match(/^(style|paint|front|tail|pattern|pixel|track)(\d+)$/)||[]
    if(!k)return
    if(k==='track'){prefs.track=+id;routes();return}
    history.push({...prefs.config});if(history.length>48)history.shift()
    if(k==='pattern')prefs.config.bits=C.patterns[id].bits
    else if(k==='pixel'){
     const v=prefs.config.bits.split('')
     v[id]=v[id]==='1'?'0':'1';prefs.config.bits=v.join('')
    }else prefs.config[k]=+id
   }
   refresh()
  }
  function buttonText(){el('base').textContent=base?'单看车身':'展示底座';on('base',base)}
  dialog.addEventListener('click',click)
  cleanup(()=>{dialog.removeEventListener('click',click);display?.dispose()})
  buttonText();refresh();routes()
 }
 function launch(){
  const map=maps[prefs.track],route=diagram(map,true)
  let best=records[prefs.track]
  const rootEl=rootNode=document.createElement('div'),previous=document.activeElement
  rootEl.id='driveCircuit';rootEl.tabIndex=-1
  rootEl.innerHTML=gameUI(map,route,best)
  game.stop()
  document.body.classList.add('drive-open');document.body.append(rootEl)
  const touch=innerWidth<=810||navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
  rootEl.classList.toggle('has-touch',touch)
  const q=sel=>rootEl.querySelector(sel),slot=k=>q('#dr-'+k)
  const hud=q('.dr-ui'),sheet=slot('overlay'),card=sheet.firstElementChild
  const note=slot('note'),tick=slot('countdown'),keys=new Set(),pointers=new Map(),listeners=[]
  const you=q('.dr-you'),copy=q('.dr-copy'),meter=q('.dr-bar i'),lap=slot('lap')
  let sim,world,mode='ready',frame=0,last=0,carry=0,wait=2.25,announce=0,cool=0,runtime=0,result,doFinish=false
  function listen(el,k,f,opt){el.addEventListener(k,f,opt);listeners.push(()=>el.removeEventListener(k,f,opt))}
  function signal(msg,life=1.36){
   note.textContent=msg;announce=life;note.classList.toggle('live',!!msg)
  }
  function release(){
   keys.clear();pointers.clear()
   for(const b of q('.dr-touch').children)b.classList.remove('held')
  }
  function clear(){
   if(rootNode!==rootEl)return
   cancelAnimationFrame(frame)
   listeners.splice(0).forEach(f=>f())
   world?.dispose();rootEl.remove()
   rootNode=stopRace=null;document.body.classList.remove('drive-open');game.stop()
   if(previous?.isConnected)previous.focus({preventScroll:true})
  }
  stopRace=clear
  function apply(){
   rootEl.classList.toggle('auto',prefs.auto)
   world.camera(prefs.view);world.ghost(prefs.ghost)
   q('.dr-desktop').textContent=(prefs.auto?'自动油门':'W 加速')+'　S 制动　A D 转向　空格漂移　Esc 暂停'
  }
  function notify(event,x){
   switch(event){
    case 'pad':signal('加速带  '+x+' / '+map.pads.length,.94);break
    case 'drift':signal('漂移释放  +'+Math.round((.55+.85*x)*10)/10+' 秒加速');break
    case 'reset':signal('已回到赛道中央');break
    case 'hit':if(cool<=0){signal('擦到护栏 · 提前转向',.93);cool=2.65}break
    case 'split':{
     const t=sim.splits[x-1],delta=best?t-best.splits[x-1]:0
     signal('第 '+x+' 段　'+(best?(delta<0?'领先 ':'落后 ')+Math.abs(delta).toFixed(2)+' 秒':clock(t)),1.9)
     break
    }
    case 'finish':doFinish=true;break
   }
  }
  function retry(){
   sim=C.race(map,kit.config,notify)
   world.retry(sim,best)
   release();announce=cool=carry=runtime=0;doFinish=false;result=null;wait=2.25
   mode='ready';last=performance.now();signal('',0);apply()
   slot('target').textContent=best?'个人纪录 '+clock(best.time):'金牌 '+clock(map.targets[0])
   sheet.hidden=false;closeOverlay()
  }
  function overlay(html,isEnd=false){
   release();sheet.hidden=false
   rootEl.classList.toggle('dr-end',isEnd)
   hud.inert=true
   card.innerHTML=html
   card.scrollTop=0
   card.querySelector('button')?.focus({preventScroll:true})
  }
  function closeOverlay(){
   sheet.hidden=true;hud.inert=false;rootEl.classList.remove('dr-end')
   rootEl.focus({preventScroll:true});last=performance.now()
  }
  function footer(){
   return '<div class="dr-extra">'+button('collect','收藏图纸')+button('materials','用料与估价')+
    button('garage','回车库')+button('exit','返回街道')+'</div><small class="dr-status" role="status"></small>'
  }
  function pause(){
   if(mode==='finish')return
   mode='pause'
   overlay('<small>个人计时赛 · '+map.name+'</small><h2>进站休息</h2>'+
    '<p>'+C.tracks[map.id].plain+'</p>'+
    '<p>'+(touch?'左右转向，按住制动减速。':'W 加速，S 制动，A / D 转向，R 回赛道。')+
    '转弯时按住'+(touch?'漂移':'空格')+'蓄力，亮灯后松开就能加速。压过箭头带也可提速。</p>'+
    '<div class="dr-settings">'+button('auto','自动油门 · '+(prefs.auto?'开':'关'))+
     button('ghost',best?.frames?'个人影车 · '+(prefs.ghost?'开':'关'):'完赛解锁影车','',best?.frames?'':'disabled')+'</div>'+
    '<div class="dr-main">'+button('resume','继续驾驶','dr-primary')+button('retry','重新计时')+'</div>'+footer())
   card.querySelector('[data-drive=resume]').focus({preventScroll:true})
  }
  function finish(){
   doFinish=false;mode='finish';options.stamp?.('drive')
   const t=sim.time,record=!best||t<best.time
   let saved=true
   if(record){
    const out=sim.record()
    saved=store(trackKey(map.id),out)
    if(!saved)saved=store(trackKey(map.id),{...out,frames:[]})
    if(!saved||!out.frames.length)delete out.frames
    records[map.id]=out
   }
   const medals=['金牌','银牌','铜牌'],i=map.targets.findIndex(v=>t<=v)
   const rank=medals[i]||'完赛'
   const base=best?((t<best.time?'快了 ':'慢了 ')+Math.abs(t-best.time).toFixed(2)+' 秒'):'首圈完成'
   result={time:t,rank}
   best=records[map.id]
   overlay('<small>'+map.name+' · '+rank+(record?'　个人最佳':'')+'</small><h2>'+clock(t)+'</h2>'+
    '<p>'+base+'　·　'+sim.a.pads+' 次加速带　·　'+sim.a.drifts+' 次漂移加速　·　'+sim.a.bumps+' 次碰撞</p>'+
    '<div class="dr-goals">'+map.targets.map((q,i)=>'<div class="'+(t<=q?'won':'')+'"><small>'+medals[i]+'</small><b>'+clock(q)+'</b></div>').join('')+'</div>'+
    '<p>'+(saved?(best?.frames?'最快圈已记录，下次可以和自己的影车同场。':'最快成绩已在本机记录。'):'本机存储空间不足，本圈仅在当前会话保留。')+'</p>'+
    '<div class="dr-main">'+button('retry','再跑一圈','dr-primary')+button('card','保存完赛照')+'</div>'+footer(),true)
  }
  function postcard(){
   if(!result)return
   world.update(0,'card')
   const source=world.canvas,copy=document.createElement('canvas')
   const w=source.width,h=source.height,k=Math.max(17,Math.round(Math.min(w,h)*.043)),pad=Math.round(k*.83)
   copy.width=w+2*pad;copy.height=h+4*pad
   const c=copy.getContext('2d')
   c.fillStyle='#fff8eb';c.fillRect(0,0,copy.width,copy.height)
   c.drawImage(source,pad,pad)
   c.fillStyle='#122a42';c.font='800 '+k+'px sans-serif'
   c.fillText(kit.name,pad,h+pad+k*1.14,w*.62)
   c.fillStyle='#597082';c.font='650 '+k*.61+'px sans-serif'
   c.fillText(map.name+' / '+result.rank+'  ·  实体车身 '+kit.vehicle.length+' 件',pad,h+pad+k*2.08,w*.65)
   c.textAlign='right';c.fillStyle='#e63a39';c.font='italic 900 '+k*1.24+'px sans-serif'
   c.fillText(clock(result.time),pad+w,h+pad+k*1.72,w*.35)
   const a=document.createElement('a');a.download=map.name+'-'+kit.name+'.png';a.href=copy.toDataURL('image/png');a.click()
  }
  function action(op){
   if(op==='exit'){clear();return}
   if(op==='garage'){clear();garage();return}
   if(op==='materials'){clear();shelf.showcase(kit,garage);return}
   if(op==='collect'){
    q('.dr-status').textContent=shelf.saveWork(kit)?'已收藏这套图纸。':'暂时无法收藏，请检查本机空间。'
    return
   }
   if(op==='card'){postcard();return}
   if(op==='retry'){retry();return}
   if(op==='resume'){
    mode=wait>0?'ready':'drive';closeOverlay();return
   }
   if(op==='ghost'||op==='auto'){
    prefs[op]=!prefs[op];savePrefs();apply();pause();return
   }
   if(mode==='pause'||mode==='finish')return
   if(op==='pause'){pause();return}
   if(op==='recover'){if(mode==='drive')sim.recover();rootEl.focus({preventScroll:true});return}
   if(op==='view'){
    prefs.view=1-prefs.view;apply();savePrefs()
    rootEl.focus({preventScroll:true})
   }
  }
  function keyboard(e){
   const k=e.code
   if(e.altKey||e.ctrlKey||e.metaKey)return
   if(k==='Tab'&&!sheet.hidden){
    const items=[...card.querySelectorAll('button:not(:disabled)')],j=items.indexOf(document.activeElement)
    items[(j+items.length+(e.shiftKey?-1:1))%items.length].focus()
    e.preventDefault();return
   }
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','KeyC','KeyR','Space','Escape','KeyP'].includes(k))return
   if(k==='Space'&&document.activeElement?.tagName==='BUTTON')return
   e.preventDefault();e.stopPropagation()
   if(e.repeat)return
   if(k==='Escape'||k==='KeyP')return action(mode==='pause'?'resume':mode==='finish'?'garage':'pause')
   if(mode==='pause'||mode==='finish')return
   if(k==='KeyC')return action('view')
   if(k==='KeyR')return action('recover')
   keys.add(k)
  }
  function down(e){
   const key=e.target.closest('[data-wheel]')
   if(!key||!sheet.hidden)return
   e.preventDefault()
   key.setPointerCapture(e.pointerId);pointers.set(e.pointerId,key);key.classList.add('held')
  }
  function up(e){
   const b=pointers.get(e.pointerId)
   if(!b)return
   pointers.delete(e.pointerId)
   if(![...pointers.values()].includes(b))b.classList.remove('held')
  }
  function input(){
   const held=(key,a,b)=>keys.has(a)||keys.has(b)||q('[data-wheel="'+key+'"]').classList.contains('held')
   return {turn:Number(held('right','KeyD','ArrowRight'))-Number(held('left','KeyA','ArrowLeft')),
    gas:prefs.auto||held('gas','KeyW','ArrowUp'),brake:held('brake','KeyS','ArrowDown'),drift:held('drift','Space','Space')}
  }
  function screen(){
   const a=sim.a,pace=a.s/map.length
   lap.style.transform='scaleX('+pace+')'
   slot('time').textContent=clock(sim.time);slot('speed').textContent=String(Math.round(a.v*3.6))
   slot('zone').textContent=Math.min(4,1+sim.splits.length)+' / 4'
   const point=(el,a)=>{
    const [x,y]=route.p(map.at(a.s,a.d))
    el.setAttribute('cx',x);el.setAttribute('cy',y)
   }
   point(you,a)
   const other=prefs.ghost&&best?.frames&&C.sample(best,sim.time)
   copy.setAttribute('opacity',other?1:0)
   if(other)point(copy,other)
   meter.style.transform='scaleX('+Math.min(1,a.drifting?a.drift:a.boost/1.3)+')'
   rootEl.classList.toggle('charged',a.drift>=.36)
   rootEl.classList.toggle('fast',a.boost>.01)
   rootEl.classList.toggle('bumped',a.hit>.57)
   slot('boost').textContent=a.drifting?(a.drift>=.36?'松开加速':'漂移蓄力'):a.boost>0?'冲刺中':a.braking?'制动中':prefs.auto?'自动油门':'漂移蓄力'
   if(mode==='ready')tick.textContent=Math.ceil(wait/.75)
   else tick.textContent=''
  }
  function animate(t){
   if(rootNode!==rootEl)return
   const dt=Math.min(.2,Math.max(0,(t-last)/1000));last=t
   if(mode!=='pause'&&!document.hidden){
    runtime+=dt
    cool=Math.max(0,cool-dt)
    if(announce>0){announce-=dt;if(announce<=0)note.classList.remove('live')}
    if(mode==='ready'){
     wait=Math.max(0,wait-dt)
     if(!wait){mode='drive';signal(prefs.auto?'出发 · 转弯时按住漂移':'出发 · 按住 W 或 ↑ 加速',1.9)}
    }else if(mode==='drive'){
     carry+=dt
     const press=input()
     while(carry>=C.DT&&!sim.done){sim.step(press);carry-=C.DT}
     if(!sim.time||sim.a.s<.01&&!press.gas){
      if(runtime>4.2)signal(touch?'按住油门起步':'按住 W 或方向键 ↑ 起步',1.51)
     }
     if(doFinish)finish()
    }
    screen();world.update(dt,mode)
   }
   frame=requestAnimationFrame(animate)
  }
  try{
   sim=C.race(map,kit.config,notify);world=S.circuit(slot('world'),sim,kit,best)
   apply();screen();world.update(0,'ready')
   listen(rootEl,'click',e=>{const op=e.target.closest('[data-drive]')?.dataset.drive;if(op)action(op)})
   listen(rootEl,'pointerdown',down)
   for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(rootEl,type,up)
   listen(rootEl,'contextmenu',e=>e.preventDefault())
   listen(window,'keydown',keyboard,true);listen(window,'keyup',e=>keys.delete(e.code),true)
   listen(window,'blur',()=>{if(mode==='drive'||mode==='ready')pause()})
   listen(document,'visibilitychange',()=>{if(document.hidden&&mode!=='pause')pause()})
   rootEl.focus({preventScroll:true});last=performance.now();frame=requestAnimationFrame(animate)
  }catch(e){
   clear();garage();notice('赛道未能载入 · '+e.message)
  }
 }
 return {open,calls:{drive:open},get active(){return !!rootNode},exit(){stopRace?.()}}
}
})(window)
