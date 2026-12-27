'use strict'
function streetMini({show,hide,btn,icon,esc,read,store,cleanup,notice,blocked,game,lots,player,peers,where,stamp,shelf,inspect,frameWith,finishSite}){
 const $=s=>document.querySelector(s),M=MiniWorld,A=StreetAPI
 const views=[['near','跟随','person-standing'],['eyes','人仔视角','eye'],['full','全貌','box'],['map','俯视','map']]
 const cell=p=>String.fromCharCode(65+Math.floor(p.x))+(1+Math.floor(p.z))
 const round=x=>Math.round(x*100)/100
 let dashboard=null
 function near(){
  const work=game.near()
  enter(work.parts.length>1?work:lots.find(l=>l.parts.length>1)||work)
 }
 function enter(source,back=null,house=null){
  if(blocked())return
  if(!source||!Array.isArray(source.parts))return notice('请先选一件作品。')
  const p={name:source.name,parts:source.parts}
  let g=M.geometry(p.parts,!!house)
  if(house&&house.levels.some(l=>[l.spawn,l.target].some(q=>!g.free(q.x+.5,q.z+.5,l.floor))))g=M.geometry(p.parts)
  const version=source.version,key=lots.includes(source)?String(source.key):null
  const shared=key!==null&&!!A.selfId
  const exit=back||(()=>key===null?hide():inspect(lots[key]))
  const bookKey='micro-run-v1',record=read(bookKey,[]).find(b=>b.rev===g.rev)
  let sim=M.simulation(g),mode='near',view,team=[],stale=false,frame,last=0,start=0,paint=0,mask=0,win=false,trail=0
  let reward=null,match=null,lastParty='',partnerAward=false,windowTarget=null
  let goal=null,dx=0,dz=0,up=false,timer,disposed=false,level=-1,cut=70,task=null,autoShut=0
  const held=new Set(),buttons=(...v)=>v.map(a=>btn(...a)).join('')
  const miniBtn=(act,title,glyph,extra='')=>'<button type="button" aria-label="'+title+'" title="'+title+'" data-mini="'+act+'" '+extra+'>'+icon(glyph)+'</button>'
  show('微缩探险','<div class="miRoot"><div id="miField"></div><button id="miDir" data-mini="track" aria-label="去目标" hidden>'+icon('spark')+'<b></b></button>'+
   '<div class="miHeader"><div>'+miniBtn('back','返回','chevron-left')+'<div class="miTitle"><b>'+esc(p.name)+'</b><small>'+p.parts.length+' 件 · '+g.rev+'</small></div></div>'+
   '<div id="miNet">'+(shared?miniBtn('invite',house?'邀请朋友来家里':'邀请朋友一起找星星','users'):'')+miniBtn('weather','切换昼夜','sun')+miniBtn('picture','保存照片','camera')+miniBtn('exit','回街上','x')+'</div></div>'+
   '<div id="miStars" aria-live="polite"></div><div id="miPeers"></div>'+
   '<div id="miLenses">'+views.map(([v,label,i])=>miniBtn(v,label,i)).join('')+miniBtn('spawn','回落脚点','map-pin')+'</div>'+
   '<div class="miCross" hidden>＋</div><div id="miToast" role="status" hidden></div>'+
   '<div id="miCaption">'+(house?'到家具旁体验房间，点楼层可以掀开屋顶':'拖动看四周，点积木走过去。长按跳跃，可以飞上屋顶。')+'</div>'+
   '<div class="miDock"><div id="miPad"><i></i></div><div id="miNext"></div><button type="button" id="miRise" aria-label="跳跃，按住起飞">'+icon('jump')+'<small>按住飞</small></button></div>'+
   '<div id="miGuide">WASD 移动　·　空格长按飞行　·　C 切视角　·　E 带路</div>'+
   '<div id="miShare" hidden></div></div>','',true)
  $('#pop').classList.add('miDialog')
  const host=$('#miField'),panel=$('.miRoot'),hint=$('#miToast'),pad=$('#miPad'),rise=$('#miRise')
  const nextStar=()=>g.landmarks.find((_,i)=>!(mask&(1<<i)))
  const seat=(lvl,tag)=>{const line=house.levels[lvl],{x,z}=line[tag];return {x:x+.5,y:line.floor,z:z+.5}}
  function msg(s,ms=3100){
   clearTimeout(timer);hint.textContent=s;hint.hidden=false
   timer=setTimeout(()=>hint.hidden=true,ms)
  }
  function take(p){
   if(mode==='bay')viewMode('room')
   task=null
   if(sim.go(p)){goal=p;viewMode(mode==='full'?'near':mode)}
   else{goal=null;task=null;msg(house?'这里有积木挡住了。试着点楼层回到入口，再让小砌带路。':'这里的空间不够。试着找一片开阔的表面。')}
  }
  function setLevel(i){
   if(!house||!house.levels[i])return
   const line=house.levels[i]
   level=i;goal=null;task=null
   cut=(house.levels[i+1]?.start??line.top)*.4+.001
   sim=M.simulation(g,seat(i,'spawn'));sim.state.yaw=Math.PI
   view.floor(line.floor);viewMode('room');hud();msg(line.name+' · '+line.object+'旁边藏着一件小事')
  }
  function route(){
   if(house){
    const line=house.levels[level]
    if(!line)return setLevel(0)
    if(sim.range(sim.state,seat(level,'target'))>.68){
     take(seat(level,'target'));if(goal)task=level;return
    }
    task=null;mask|=1<<level
    const t=sim.state
    t.yaw=Math.atan2(line.look.x+.5-t.x,line.look.z+.5-t.z)
    view.yay(t.time);view.effect(line,t.time);house.visit?.(level)
    view.time(line.id==='bedroom')
    msg(house.notes?.[level]||'在'+line.name+'里，给今天留了一段时光。',6400)
    hud()
    return
   }
   if(win)return reward?reward.open():shelf.showcase(p,exit)
   const q=nextStar()
   if(q){take(q);msg('向 '+cell(q)+' 出发 · 你也可以随时接手',1800)}
  }
  function windowSeat(){
   if(!house||level<0)return
   if(mode==='bay'){viewMode('room');return}
   const v=windowTarget=seat(level,'windowSeat')
   if(sim.range(sim.state,v)>.66){take(v);if(goal)task='window';return}
   sim.state.yaw=Math.PI
   viewMode('bay')
   msg('街景飘到了窗外。点相机保存照片。',2700)
  }
  function viewMode(m){
   mode=m
   const bay=$('[data-mini=bay]')
   if(bay){bay.textContent=m==='bay'?'回屋里':'去窗边';bay.setAttribute('aria-pressed',String(m==='bay'))}
   if(view.mode!==mode||mode==='room')view.setMode(mode)
   $('.miCross').hidden=mode!=='eyes'
   for(const b of document.querySelectorAll('#miLenses button'))b.setAttribute('aria-pressed',String(b.dataset.mini===mode))
  }
  function hud(){
   if(house){
    $('#miStars').innerHTML='<small>掀开屋顶</small>'+house.levels.map((v,i)=>'<button data-mini="room'+i+'" aria-pressed="'+(level===i)+'">'+(i+1)+'F '+esc(v.name)+'</button>').join('')+'<button data-mini="roof" aria-pressed="'+(level<0)+'">整栋</button>'
    const line=house.levels[level]
    $('#miNext').innerHTML='<button data-mini="go">'+icon('door')+(line?esc(line.action):'去一楼')+'</button>'+(line?'<button data-mini="bay">去窗边</button>':'')
    return
   }
   let n=0
   const stars=g.landmarks.map((v,i)=>{
    const lit=!!(mask&(1<<i))
    if(lit)n++
    return '<button data-mini="star'+i+'" class="'+(lit?'lit':'')+'" title="'+cell(v)+' · 第 '+v.y+' 板高" aria-label="'+(lit?'已发现':'去第 '+(i+1)+' 颗星星')+'">'+icon('spark')+'</button>'
   }).join('')
   $('#miStars').innerHTML='<small>'+(n===3?'全找到了':'寻星 '+n+' / 3')+'</small>'+stars
   const target=nextStar()
   $('#miNext').innerHTML=win?'<button data-mini="go">'+icon('boxes')+(reward?'旅行匣':'带走图纸')+'</button><button data-mini="again">再玩</button>':
    '<button data-mini="go">'+icon('spark')+'带我去 '+cell(target)+'<small>第 '+target.y+' 板高</small></button>'
  }
  function send(){
   if(!shared||stale)return
   const s=sim.state
   A.move({mini:{rev:g.rev,key,x:round(s.x),z:round(s.z),y:round(s.y),yaw:round(s.yaw),walk:s.walk,mask:house?mask:s.mask,...(house?{home:true,level}:{})}})
  }
  function party(){
   if(!shared)return
   const valid=version===lots[key].version&&source.parts===p.parts
   if(!valid&&!stale){stale=true;A.move({mini:null});msg('街上已有新版本。你还可以继续玩这一份。')}
   const latest=stale?[]:peers().filter(o=>o.mini&&o.mini.key===key&&o.mini.rev===g.rev&&!!o.mini.home===!!house)
   if(house){
    match=latest.find(q=>(mask&1)&&(q.mini.mask&2)||(mask&2)&&(q.mini.mask&1))
    const hash=[level,mask,latest.map(q=>q.id+':'+q.mini.level+':'+q.mini.mask)].join('-')
    if(lastParty!==hash){
     lastParty=hash
     const other=latest.find(q=>q.mini.level>=0&&q.mini.level!==level)
     const n=latest.length
     const copy=match?'一起完成了两件小事':n?'各做一层的小事，解锁双人合影':''
     const label=match?'<button data-mini="together">合影</button>':other?'<button data-mini="meet">去 '+(1+other.mini.level)+'F</button>':''
     $('#miPeers').innerHTML=n?'<span>'+(n+1)+' 人 · '+copy+'</span>'+label:''
     if(!team.length&&n)msg(latest[0].name+' 来做客了！一人一层，试试一起完成家里的两件小事。',5000)
     if(match&&!partnerAward){
      partnerAward=true;stamp('host');view.yay(sim.state.time)
      msg('一起凑齐了两件小事！点「合影」做一张能拼出来的双人照。',6600)
     }
    }
   }else if(latest.length!==team.length){
    $('#miPeers').textContent=latest.length?(1+latest.length)+' 人一起寻星':''
    if(latest.length>team.length)msg(latest.at(-1).name+' 到了，同一座作品上的星星可以一起找！')
   }
   team=latest
  }
  function winNow(){
   const id=Date.now(),log=read(bookKey,[]).filter(v=>v.rev!==g.rev)
   log.unshift({rev:g.rev,when:id,party:team.length+1})
   store(bookKey,log.slice(0,80));stamp('micro')
   win=true;view.yay(sim.state.time)
   reward=key==='2'&&!stale?finishSite?.(source,p):null
   msg(reward?.message||'寻星成功！可以拍张登顶照，或带走这份图纸。',5400)
  }
  function step(now){
   if(disposed)return
   frame=requestAnimationFrame(step)
   if(document.hidden)return
   const t=now*.001,dt=last?Math.min(.16,t-last):.016
   if(!start)start=t
   last=t
   const s=sim.state
   const hor=dx+Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'))
   const ver=dz+Number(held.has('KeyS')||held.has('ArrowDown'))-Number(held.has('KeyW')||held.has('ArrowUp'))
   const c=Math.cos(view.yaw),d=Math.sin(view.yaw)
   if(mode==='bay'&&(hor||ver||up||held.has('Space')))viewMode('room')
   sim.advance(dt,{dx:hor*c+ver*d,dz:ver*c-hor*d,rise:up||held.has('Space'),drop:held.has('ShiftLeft')})
   if(level>=0&&(s.y*.4>=cut-.21||s.y<house.levels[level].floor-1)){
    level=-1;cut=70;task=null;hud()
   }
   if(goal&&!sim.route.length){
    if(task==='window'&&windowTarget&&sim.range(s,windowTarget)<.66)windowSeat()
    if(task!==null&&task===level&&sim.range(s,seat(level,'target'))<.68)route()
    goal=null;task=null
   }
   if(t-trail>.105){trail=t;send();party()}
   if(!house&&!win){
    const all=mask|s.mask|team.reduce((v,q)=>v|q.mini.mask,0)
    if(all!==mask){
     mask=all
     if(mask===7)winNow()
     else{view.yay(s.time);msg('拾到一颗星星 · 接着找下一颗！',1850)}
     hud()
    }
   }
   if(!autoShut&&t-start>5){autoShut=1;$('#miCaption').hidden=true}
   const moving=s.walk||s.flying||goal||team.length||up||held.size>0
   const limit=view.slow?(moving?.078:.38):moving?.016:.044
   if(!view.force&&t-paint<limit)return
   const elapsed=t-paint
   paint=t
   const dest=mode==='bay'?null:goal||(level>=0?seat(level,'target'):!house?nextStar():null)
   const pos=view.draw({me:s,team:level>=0?team.filter(q=>q.mini.level===level):team,mask,t:s.time,dt:Math.min(.21,elapsed),follow:dest,showStars:!house,cut})
   const pin=$('#miDir'),w=host.clientWidth,h=host.clientHeight
   pin.hidden=!dest||!pos||win||!pos.out&&pos.x>20&&pos.x<w-55&&pos.y>70&&pos.y<h-105
   if(!pin.hidden){
    const x=(pos.x-w/2)*(pos.out?-1:1),y=(pos.y-h/2)*(pos.out?-1:1)
    const f=Math.min((w/2-43)/Math.max(Math.abs(x),1),(h/2-114)/Math.max(Math.abs(y),1))
    pin.style.transform='translate('+Math.round(w/2+f*x)+'px,'+Math.round(h/2+f*y)+'px) translate(-50%,-50%)'
    pin.querySelector('b').style.transform='rotate('+Math.atan2(y,x)+'rad) translateX(19px)'
   }
  }
  function share(){
   if(!shared||stale)return
   const url=new URL(A.inviteUrl)
   url.searchParams.set('play',house?'visitHome':'mini');url.searchParams.set('micro',key)
   if(house)url.searchParams.set('level',String(Math.max(0,level)))
   if(!where().home)url.hash+='&at='+where().id
   const panel=$('#miShare')
   panel.innerHTML='<b>请朋友来「'+esc(p.name)+'」'+(house?'做客':'找星星')+'</b><p>仅分享给同一网络中你信任的人。链接可加入并改建这整个世界，将进入地块的最新版本。</p><input id="miUrl" readonly aria-label="共同探险邀请" value="'+esc(url.href)+'"><div><button data-mini="hide">收起</button><button data-mini="copy">复制邀请</button></div>'
   window.StreetInvite?.attach($('#miUrl'),{scene:p.name+(house?' · 来做客':' · 微缩探险')})
   panel.hidden=false
  }
  function photograph(){
   const c=document.createElement('canvas'),a=c.getContext('2d'),w=c.width=view.el.width,h=c.height=view.el.height
   const grad=a.createLinearGradient(0,0,0,h)
   grad.addColorStop(0,view.night?'#181733':'#77cefa');grad.addColorStop(.66,view.night?'#493b73':'#fcf4d7');grad.addColorStop(1,view.night?'#7e638a':'#f4b686')
   a.fillStyle=grad;a.fillRect(0,0,w,h);a.drawImage(view.el,0,0)
   const fs=Math.max(16,Math.min(w,h)*.027)
   a.font='700 '+fs+'px -apple-system,sans-serif';a.fillStyle='white';a.shadowColor='#001a31';a.shadowBlur=fs*.4
   a.fillText(p.name+'    /    '+(house?'我的积木家':'微缩探险')+'    ·    '+g.rev,fs,h-fs,w-2*fs)
   c.toBlob(blob=>{
    if(!blob)return msg('保存照片失败，请重试')
    const link=document.createElement('a');link.download='积木世界-'+g.rev+'.png'
    link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),12000)
   })
  }
  async function command(k){
   if(k==='exit')return hide()
   if(k==='back')return exit()
   if(k==='miss')return msg('点积木顶面移动，也可按住跳跃飞起来。')
   if(k==='weather')return view.time(!view.night)
   if(k==='picture')return photograph()
   if(k==='go'||k==='track')return route()
   if(k==='invite')return share()
   if(k==='bay')return windowSeat()
   if(k==='together'&&house&&match)return frameWith(match.id)
   if(k==='meet'&&house){const visitor=team.find(q=>q.mini.level>=0&&q.mini.level!==level);if(visitor)setLevel(visitor.mini.level);return}
   if(k==='hide'){$('#miShare').hidden=true;return}
   if(k==='copy'){
    const field=$('#miUrl');field.select()
    try{await navigator.clipboard.writeText(field.value);msg('已复制探险邀请')}
    catch{msg(document.execCommand('copy')?'已复制探险邀请':'请手动复制选中的链接。')}
    return
   }
   if(/^star[0-2]$/.test(k))return take(g.landmarks[+k.slice(-1)])
   if(house&&/^room[0-1]$/.test(k))return setLevel(+k.slice(-1))
   if(k==='roof'){level=-1;cut=70;hud();viewMode('full');return}
   if(k==='spawn'||k==='again'){
    if(house&&level>=0)return setLevel(level)
    if(k==='again'){mask=0;win=false}
    sim=M.simulation(g);goal=null;hud();viewMode('near');return
   }
   if(views.some(v=>v[0]===k))return viewMode(k)
  }
  function keydown(e){
   if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input'))return
   const k=e.code
   if(/^Arrow|^Key[WASD]$|^Space$|^ShiftLeft$/.test(k)){e.preventDefault();held.add(k);return}
   if(e.repeat)return
   if(k==='KeyC')viewMode(views[(views.findIndex(v=>v[0]===mode)+1)%views.length][0])
   if(k==='KeyE')route()
   if(k==='KeyF')command('spawn')
  }
  function reset(){held.clear();up=false;dx=dz=0}
  const release=e=>held.delete(e.code)
  panel.onclick=e=>{const button=e.target.closest('[data-mini]');if(button)command(button.dataset.mini)}
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
  pad.onpointermove=e=>{
   if(!pad.hasPointerCapture(e.pointerId))return
   const b=pad.getBoundingClientRect(),x=e.clientX-(b.x+b.width/2),y=e.clientY-(b.y+b.height/2),k=Math.max(24,Math.hypot(x,y))
   dx=x/k;dz=y/k
   pad.firstChild.style.transform='translate('+dx*25+'px,'+dz*25+'px)'
  }
  pad.onlostpointercapture=()=>{dx=dz=0;pad.firstChild.style.transform=''}
  rise.onpointerdown=e=>{rise.setPointerCapture(e.pointerId);up=true}
  rise.onlostpointercapture=()=>{up=false}
  try{view=tinyScene(host,{...p,g,street:house?lots.filter(l=>l.parts.length>1&&l!==source&&B.revision(l.parts)!==g.rev).map(l=>l.parts).slice(0,3):null},player.avatar,take,command)}
  catch(e){console.error(e);hide();return notice('无法打开微缩视角，请检查 WebGL 支持。')}
  document.addEventListener('keydown',keydown);document.addEventListener('keyup',release)
  window.addEventListener('blur',reset)
  cleanup(()=>{
   disposed=true;cancelAnimationFrame(frame);clearTimeout(timer);view.dispose()
   document.removeEventListener('keydown',keydown);document.removeEventListener('keyup',release)
   window.removeEventListener('blur',reset)
   if(shared)A.move({mini:null})
  })
  if(house)setLevel(house.entry??0)
  else{hud();viewMode('near');if(record)msg('来到你曾经点亮的地方。再走一条新路线吧。')}
  frame=requestAnimationFrame(step)
 }
 return {enter,near,calls:{micro:near}}
}
