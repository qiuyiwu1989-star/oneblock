'use strict'
;(()=>{
const $=s=>document.querySelector(s),API=StreetAPI,I=PhotoInput,E=PhotoEngine
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const text=(s,n)=>String(s||'').replace(/[\x00-\x1f\x7f<>&"'\\\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n)
const money=n=>n==null?'待核价':'¥'+(n/100).toFixed(2)
const hex=c=>LIB.e.colors[c].hex
const W=StreetWorld,startParams=new URLSearchParams(location.hash.slice(1)),query=new URLSearchParams(location.search)
let at=W.region(0,0),roads=null
const initialAt=W.parse(startParams.get('at')||query.get('at'))||{x:0,z:0}
const scope=k=>!at.home&&/^(?:lot[0-7]$|interior:|sky-stamps:local$|journal:local:)/.test(k)?'area:'+at.id+':'+k:k
const read=(k,d=null)=>{try{return JSON.parse(localStorage.getItem('street1:'+scope(k)))??d}catch{return d}}
function store(k,d){try{localStorage.setItem('street1:'+scope(k),JSON.stringify(d));return true}catch{notice('本机存储空间不足，请下载备份');return false}}
function download(obj,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}))
 a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
}
function safe(parts){
 if(!Array.isArray(parts)||parts.length>2500)throw Error('模组格式有误')
 const clean=parts.map(({id,color,x,z,y,r})=>({id,color,x,z,y,r}))
 B.check(clean);return clean
}
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[n]+'</svg>'
Object.assign(ICONS,{
 plane:'<path d="M10.6 3a1.4 1.4 0 0 1 2.8 0l.5 5.7 7.9 5v2.4l-8-2.2-.4 4.5 2.4 2.1v1.6L12 21l-3.8 1.1v-1.6l2.4-2.1-.4-4.5-8 2.2v-2.4l7.9-5Z"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="3.5"/>',
 tool:'<path d="M14 5a5 5 0 0 1 6-2l-3.8 4 1.5 1.6L22 5a5.5 5.5 0 0 1-6.9 7.3L6.6 21a2.4 2.4 0 1 1-3.4-3.4l8.5-8.5A5.6 5.6 0 0 1 14 5Z"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 gift:'<path d="M4 10v11h16V10M12 7v14M3 7h18v4H3zM12 7C5 7 4 5 5 3s5-2 7 4c2-6 6-6 7-4s0 4-7 4Z"/>',
 lock:'<rect x="5" y="10" width="14" height="12" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 15v2"/>',
 'lock-open':'<rect x="5" y="10" width="14" height="12" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0M12 15v2"/>',
 shop:'<path d="m3 9 2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0m2 3v9h14v-9M9 9l1-6m5 6-1-6m-4 18v-6h4v6"/>',
 heart:'<path d="M12 21 4 13C-2 7 6 0 12 6c6-6 14 1 8 7Z"/>',
 paw:'<ellipse cx="5" cy="10" rx="2" ry="2.7"/><ellipse cx="9.5" cy="5.4" rx="1.8" ry="2.6"/><ellipse cx="15" cy="5.4" rx="1.8" ry="2.6"/><ellipse cx="19" cy="10" rx="2" ry="2.7"/><path d="M6 17q6-11 12 0c2 5-2 5-6 3-4 2-8 2-6-3Z"/>',
 clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l3 2"/>',
 flower:'<path d="M12 20v-6m-1 5c0-3-4-4-7-4 0 3 3 6 7 6m2-2c0-3 4-4 7-4 0 3-3 6-7 6M12 4a3 3 0 1 1 5 3 3 3 0 1 1-2 5 3 3 0 1 1-6 0 3 3 0 1 1-2-5 3 3 0 1 1 5-3Z"/><circle cx="12" cy="8" r="1.5"/>',
 droplet:'<path d="M12 2C10 5 5 10 5 14a7 7 0 0 0 14 0c0-4-5-9-7-12ZM8 14q0 3 3 3"/>',
 car:'<path d="M3 17v-5l2-3 2-5h10l2 5 2 3v5H3ZM3 16v3a1 1 0 0 0 1 1h2v-3m12 0v3h2a1 1 0 0 0 1-1v-3M5 9h14M6 13h2m8 0h2"/>',
 sail:'<path d="M12 2v14H3L12 2ZM15 5v11h6L15 5ZM2 19h20l-3 3H5z"/>',
 'person-standing':'<path d="M4 8h16M12 8v7m-5 7 5-7 5 7"/><circle cx="12" cy="4" r="2"/>',
 lantern:'<path d="M12 1v2M6 4h12M6 17h12M5 6.5c-2 2-2 6 0 8h14c2-2 2-6 0-8Z"/><path d="M9 7q-2 4 0 7m6-7q2 4 0 7m-3 3v5m-3-3v1m6-1v1"/>',
 mail:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 8 6q1 1 2 0l8-6"/>',
 smile:'<circle cx="12" cy="12" r="9.5"/><path d="M8.5 10v-.7m7 .7v-.7M8 14q4 5 8 0"/>',
 flag:'<path d="M5 22V3m0 1c5-5 9 5 15 0v11c-6 5-10-5-15 0"/>',
 sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M19 5l-1.4 1.4"/>',
 moon:'<path d="M21 13.5A10 10 0 0 1 10.5 3 9.3 9.3 0 1 0 21 13.5Z"/>',
 shelf:'<path d="M3 20h18M4 16V6h6v10zm11 0L11 5l5-2 4 11z"/>',

 eye:'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.6"/>',
 bulb:'<path d="M9 17C9 13 5 13 5 9a7 7 0 0 1 14 0c0 4-4 4-4 8zM10 20h4M11 22h2"/>',
 orbit:'<circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="12" ry="3.1" transform="rotate(-28 12 12)"/>',
 door:'<path d="M4 21V4a1 1 0 0 1 1-1h12v18M2 21h20M8 21V7l9-4m-5 11h.2"/>',
 spark:'<path d="m12 2 3.1 6.45 7.1 1-5.15 5 1.25 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7.1-1Z"/>',
 users:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m3-14v6m-3-3h6"/>',
 camera:'<path d="M2 8a2 2 0 0 1 2-2h3l2-3h6l2 3h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/><circle cx="12" cy="13" r="4"/>',
 jump:'<path d="M12 19V3m-7 7 7-7 7 7M4 21h16"/>',
 scan:'<path d="M3 8V3h5m8 0h5v5m0 8v5h-5M3 16v5h5m4-15 6 4-6 4-6-4 6-4Zm-6 4v5l6 4 6-4v-5m-6 4v5"/>'
})
const btn=(act,label,glyph='',cls='',attr='')=>'<button class="'+cls+'" data-do="'+esc(act)+'" '+attr+'>'+(glyph?icon(glyph):'')+label+'</button>'
const compact=(act,label,glyph,cl='',disabled=false)=>btn(act,'',glyph,'x '+cl,'aria-label="'+label+'" title="'+label+'" '+(disabled?'disabled':''))
const chip=c=>'<i class="circle" style="background:'+hex(c)+'"></i>'
function brick(t,code=4){
 const w=t.l,l=t.w,h=Math.min(t.plates*.4||.25,3.2)
 const A=.43,B=.64,f=(x,y,z)=>[x-z*A,x*.20+z*B-y],poly=(arr,c)=>'<polygon points="'+arr.map(p=>f(...p).join(',')).join(' ')+'" fill="'+c+'"/>'
 let rgb=parseInt(hex(code).slice(1),16),shade=(a,b=0)=>'rgb('+[16,8,0].map(s=>Math.min(255,Math.round(((rgb>>s)&255)*a+b))).join(',')+')'
 let body=poly([[0,0,0],[0,0,l],[0,h,l],[0,h,0]],shade(.75))+poly([[0,0,l],[w,0,l],[w,h,l],[0,h,l]],shade(.93))+poly([[w,0,l],[w,0,0],[w,h,0],[w,h,l]],shade(.68))+poly([[0,h,0],[w,h,0],[w,h,l],[0,h,l]],shade(.82,40))
 if(t.family!=='Tile')for(let x=.5;x<w;x++)for(let z=.5;z<l;z++){
  const [i,j]=f(x,h,z)
  body+='<g transform="translate('+i+' '+j+')"><ellipse rx=".31" ry=".19" fill="'+shade(.64)+'"/><path d="M-.31 0V-.2H.31V0" fill="'+shade(.8)+'"/><ellipse cy="-.2" rx=".31" ry=".19" fill="'+shade(.77,57)+'" stroke="'+shade(.8)+'" stroke-width=".013"/></g>'
 }
 return '<svg class="brick" viewBox="'+[-l*A-.14,-h-.44,w+l*A+.28,w*.2+l*B+h+.6].join(' ')+'" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+body+'</svg>'
}
for(let n of document.querySelectorAll('[data-i]'))n.outerHTML=icon(n.dataset.i)
$('#badge').innerHTML=brick(B.types['3003'],14)
const pop=$('#pop'),tip=$('#tip'),work=$('#work'),tray=$('#palette')
let timer,customClose=null
function notice(msg){
 const info=$('#info');info.textContent=msg
 if(pop.open){let s=pop.querySelector('.error');if(!s){s=document.createElement('div');s.className='error';$('.head').after(s)}s.textContent=msg;return}
 clearTimeout(timer);info.classList.add('show');timer=setTimeout(()=>info.classList.remove('show'),3400)
}
function hide(){
 customClose?.();customClose=null
 pop.close();pop.replaceChildren();game.select(editing);tip.hidden=true
}
function show(title,body,foot='',large=false){
 customClose?.();customClose=null
 game.stop();tip.hidden=true;$('#info').classList.remove('show')
 pop.innerHTML='<div class="head split"><h2>'+esc(title)+'</h2>'+compact('close','关闭','x')+'</div><div class="body">'+body+'</div>'+(foot?'<div class="foot">'+foot+'</div>':'')
 pop.className=large?'large':''
 if(!pop.open)pop.showModal()
 pop.scrollTop=0
}
pop.oncancel=e=>{e.preventDefault();hide()}
pop.onclick=e=>{if(e.target===pop){const r=pop.getBoundingClientRect();if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)hide()}}
const templates=Shops.list.concat({name:'松林小屋',parts:B.generate(0,0)})
const homes=Shops.list.concat([1,2,3].map(n=>({name:'新地块 '+n,parts:Shops.blank()})))
function offlineLots(base){return base.map((p,i)=>{
 let l=read('lot'+i),parts,name,version
 try{parts=safe(l.parts);name=text(l.name,24);version=l.version}catch{parts=p.parts}
 return {key:String(i),name:name||p.name,parts,cx:(i%2?1:-1)*Math.ceil(i/2)*16,version:version||1}
})}
const lots=offlineLots(homes)
let peers=[],online='offline',editing=null,busy=false,game,quantity=1,activeOrder=null
const my=read('me',{}),player={name:text(my.name,16)||'街坊'+Math.floor(100+Math.random()*900),x:0,y:.4,z:15,yaw:0,walking:false}
function outfit(avatar){
 const a={}
 for(const [k,v] of Object.entries({...I.palettes,style:['side','long','bun','cap'],detail:['stripe','jacket','solid'],glasses:[false,true]}))
  a[k]=v.includes(avatar?.[k])?avatar[k]:E.defaults[k]
 return a
}
player.avatar=outfit(my.avatar)
try{
 const album=read('buddy-journal',{})
 if(album.active>=0)player.buddy=BuddyCore.shape(album.models[album.active])
}catch{}
player.room=''
const visitKey=new URLSearchParams(location.hash.slice(1)).get('visit')||new URLSearchParams(location.search).get('visit')
let rooms
const look=new URLSearchParams(location.hash.slice(1)).get('look')
if(look){
 try{
  player.avatar=outfit(JSON.parse(look));store('me',{name:player.name,avatar:player.avatar})
  history.replaceState(null,'',location.pathname)
 }catch{}
}
const sum=new WeakMap(),charge=parts=>{if(!sum.has(parts))sum.set(parts,API.estimate(parts));return sum.get(parts)}
const model=(l)=>({...B.pack(+l.key,0,l.parts),name:l.name,module_id:'street_'+(API.roomId||(at.home?'local':'local_'+at.x+'_'+at.z))+'_'+l.key})
function print(doc){
 const w=window.open('','_blank')
 if(!w){notice('请允许打开拼搭图册窗口');return}
 w.opener=null;w.document.open();w.document.write(manualHTML(doc));w.document.close()
}
function updateStatus(){
 $('#status').textContent=online==='online'?'共建中 · '+(peers.length+1)+' 人在线':online==='reconnecting'?'连接中断 · 重试中':online==='joining'?'正在连接街区':'本机街区 · 单人'
 $('#status').classList.toggle('warn',online==='reconnecting')
}
let previousNear='',previousBlank,labelsBefore=''
// Street edits / network refreshes replace the parts array. Key by that
// snapshot so an old address or a reused name never determines the R prompt.
const entryKinds=new WeakMap()
const entryLabels={
 portal:['door','读门牌','打开拼砖传送门'],
 house:['door','进屋','进入屋内'],
 ride:['spark','乘坐','乘坐游乐设施'],
 board:['flag','挑战','挑战滑行邮路']
}
let lastEntry
function updateEntry(parts){
 const button=$('#door')
 if(button.hidden||editing)return
 let kind=entryKinds.get(parts)
 if(!kind){
  kind=StreetPortal.recognize(parts)?'portal':StreetParkPlan.recognize(parts)?'ride':PostRide.recognize(parts)?'board':'house'
  entryKinds.set(parts,kind)
 }
 if(lastEntry===kind)return
 lastEntry=kind
 const [glyph,label,action]=entryLabels[kind]
 button.innerHTML=icon(glyph)+label+'<kbd>R</kbd>'
 button.title=action+'（R）'
 button.setAttribute('aria-label',action)
 button.setAttribute('aria-keyshortcuts','R')
}
const chart=$('#chart'),cc=chart.getContext('2d')
function mapDraw(angle){
 cc.fillStyle='#91c866';cc.fillRect(0,0,400,152)
 cc.fillStyle='#eddaa9';cc.fillRect(0,87,400,65);cc.fillStyle='#748c9a';cc.fillRect(0,111,400,23)
 cc.fillStyle='#82d6ee';cc.fillRect(0,146,400,6)
 cc.fillStyle='#f9f1db';for(let i=4;i<400;i+=32)cc.fillRect(i,121,17,3)
 const X=x=>Math.round(180+x*2.4),Z=z=>Math.round(71+z*2)
 for(let l of lots){
  const x=X(l.cx)
  cc.fillStyle='#ffecc9';cc.fillRect(x-19,44,38,45)
  if(l.parts.length>1){
   cc.fillStyle='#47382057';cc.fillRect(x-14,53,31,32)
   cc.fillStyle=['#e85840','#18aeb5','#d78133','#2c80ce','#d44335'][l.key]||'#e88923'
   cc.fillRect(x-16,48,31,30);cc.fillStyle='#ffffff95';cc.fillRect(x-16,48,31,5)
  }else{cc.fillStyle='#88b085';cc.fillRect(x-15,48,30,30);cc.fillStyle='#fff';cc.fillRect(x-8,61,16,4);cc.fillRect(x-2,55,4,16)}
  cc.fillStyle='#559d46';cc.beginPath();cc.arc(x-17,29,10,0,Math.PI*2);cc.fill()
 }
 for(let u of [...peers,player]){
  if(u.room)continue
  cc.fillStyle=u===player?'#006aff':'#ff8128';cc.strokeStyle='#fff';cc.lineWidth=4;cc.beginPath();cc.arc(X(u.x),Z(u.z),9,0,Math.PI*2);cc.fill();cc.stroke()
 }
 const x=X(player.x),z=Z(player.z)
 cc.save();cc.translate(x,z);cc.rotate(-angle);cc.fillStyle='#fff';cc.beginPath();cc.moveTo(0,-21);cc.lineTo(-5,-13);cc.lineTo(5,-13);cc.closePath();cc.fill();cc.restore()
}
function tick({labels,angle,bird,near,project}){
 rooms.tick(near);retail.tick()
 if(!rooms.key){
  updateEntry(near.parts)
  if(at.home)banner()
  if(roads&&!document.body.classList.contains('lens-open')&&!editing&&!busy&&!pop.open&&online!=='joining')roads.tick()
 }
 if(API.selfId)API.move(player)
 const title=near.name+(bird?' · 全景':''),blank=near.parts.length<=1
 if(previousNear!==title||previousBlank!==blank){
  $('#address').textContent=title;previousNear=title
  $('#current').textContent=blank?'查看空地':'看价下单';previousBlank=blank
 }
 if(!editing&&!rooms.key&&chart.clientWidth)mapDraw(angle)
 const tags=editing?'':labels.filter(p=>p.visible).map(p=>'<span class="nametag" style="top:'+Math.round(p.y)+'px;left:'+Math.round(p.x)+'px">'+esc(p.name)+'</span>').join('')
 if(labelsBefore!==tags){$('#labels').innerHTML=tags;labelsBefore=tags}
 social?.tick({labels,project,editing:!!editing})
 discovery?.tick(project,bird);expedition?.tick(project,bird);fair?.tick({project,editing:!!editing,bird});studio?.tick()
}
function hover(hit,e){
 if(pop.open)return
 if(rooms?.key){$('#city canvas').style.cursor=hit.store||hit.star||hit.object?'pointer':'grab';return}
 if(hit.store||hit.bed!=null||hit.car||hit.buddy||hit.robot||hit.collectible||hit.resident!=null){game.select(null);tip.hidden=true;$('#city canvas').style.cursor='pointer';return}
 if(editing){
  const v=change(hit)
  game.highlight(v.part,!v.err);return
 }
 game.select(hit.lot);tip.hidden=!hit.lot
 $('#city canvas').style.cursor=hit.lot?'pointer':'grab'
 if(!hit.lot)return
 const l=hit.lot
 tip.textContent=l.name+'　'+(l.parts.length<2?'点击搭建':API.selfId?'点击看价':'预估 '+money(charge(l.parts).unit_cents))
 tip.style.left=Math.min(innerWidth-tip.offsetWidth-10,e.clientX+16)+'px';tip.style.top=Math.max(4,e.clientY-56)+'px'
}
function choose(hit,e){
 if(busy||online==='joining')return
 if(editing){
  if(busy)return notice('正在同步上一块积木')
  if(!hit.part)return
  const v=change(hit,e.button===2?'erase':tool)
  if(v.err)return notice(v.err)
  saveEdit({...editing,parts:v.parts});return
 }
 if(hit.lot)inspect(hit.lot)
}
try{game=streetScene($('#city'),player,lots,{tick,garden:i=>garden.open(i),garage:()=>DriveCore.read(read),car:()=>drive.open(),paused:()=>pop.open,hover,choose,star:()=>rooms.getStar(),object:key=>rooms.touch(key),resident:id=>outing.open(id),store:(id,i)=>retail.visit(id,i),buddy:()=>buddy.journal(),robot:()=>cityStudio.open(),collectible:()=>roads?.walkGift()})}
catch(err){$('#city').innerHTML='<div class="body" style="margin:20vh auto;max-width:530px"><h2>未能启动三维街区</h2><p>请用启用 WebGL 的桌面浏览器重新打开，保留同目录下的 web 与 vendor 文件。</p>'+esc(err.message)+'</div>';throw err}
function portrait(){$('#profile').src=game.preview(player.avatar,true)}
rooms=streetRooms({game,player,lots,peers:()=>peers,online:()=>online,notice,show,hide,btn,icon,esc,read,store,invite})
portrait();updateStatus()
// Room state and optimistic saves. Never replace the local offline street with a friend's server copy.
function apply(l,record){
 if(record.version<l.version)return
 Object.assign(l,{parts:record.parts,name:record.name,version:record.version})
 game.refresh(l)
 if(l.key===rooms.key&&l.parts.length<2){rooms.exit();notice('伙伴清空了地块，已回到街上')}
 if(l===editing){tools();totals();game.highlight();drawPanel.changed(l)}
}
function present(list){
 peers=list.filter(p=>p.id!==API.selfId)
 game.crowd(peers);updateStatus()
}
function relocate(target,room,side=0,initial=false){
 const changed=at.id!==target.id
 const seed=!room&&!target.home?read('origin-album:'+target.id):null
 const branch=seed?StreetAlbumCore.decode(B,seed):null
 const story=room?room.story:branch?branch.story:read('origin-story:'+target.id)
 at=StreetStory.describe(target,story)
 const label=room?.branchName||branch?.name
 if(label)at={...at,name:label,branch:true}
 const records=room?.lots||offlineLots(branch?.lots||(at.home?homes:story?StreetStory.build(story).lots:StreetExpedition.local(at,read,store)))
 const url=new URL(location.href)
 const params=new URLSearchParams()
 if(room)params.set('street',room.token)
 else if(API.invite())params.set('street',API.invite())
 if(!at.home)params.set('at',at.id)
 if(!initial)for(const k of ['at','visit','view','sky','ai','kit','edition','coach','play','table','collection','tower','desk','micro','level','puzzle','to','cruise','course','ride','show','party'])url.searchParams.delete(k)
 url.hash=params.toString()
 try{history.replaceState(null,'',url.href)}catch{}
 if(changed){
  game.stop();histories.clear();quoteSeq++;deferred=delivery=selected=null;missionComplete=false
  player.carry=0;game.costume();previousNear=''
  for(const l of records)Object.assign(lots[+l.key],l)
  game.district(at,side)
 }else if(room)for(const r of records){
   const l=lots[r.key];l.version=0;if(B.revision(l.parts)===r.revision)Object.assign(l,{name:r.name,version:r.version});else apply(l,r)
 }
 if(!at.home)stamp('explore')
 if(room)online='online'
 present(room?.players||[]);rooms.ready(room||{source:branch?.interiors})
 if(peers.length&&!rooms.key&&!side)player.x=[0,-3.5,3.5,6,-6][peers.length%5]
 API.move(player);roads?.arrive(changed);islands.checkpoint();social?.arrive();fair?.arrive(room?.fair);studio?.arrive();retail.arrive();garden.arrive();if(market)bagNumber(market.count())
}
async function travel(target,side=0,seed){
 if(rooms.key||editing||busy||placing||online==='joining')return
 if(at.id===target.id)return hide()
 if(API.invite()&&!API.selfId){
  if(side)game.teleport(side>0?lots[7]:lots[6])
  return notice('邀请还未连接，请先重新加入街区。')
 }
 islands.checkpoint()
 busy=true;hide();game.stop();game.select(null)
 document.body.classList.add('depart')
 try{
  let room
  if(API.selfId)room=await API.travel(target.x,target.z,target.home?undefined:seed?.lots||StreetExpedition.seed(target),{...player,room:'',x:0,z:15,y:.4,carry:0,walking:false},seed?.plan)
  else if(seed){
   const key='origin-story:'+target.id,old=read(key)
   if(read('origin-album:'+target.id)||!old&&seed.lots.some((l,i)=>read('area:'+target.id+':lot'+i)))throw Error('此处已有街坊，请改一个街名再试。')
   if(!old&&!store(key,seed.plan))throw Error('请先腾出本机存储空间。')
  }
  relocate(target,room,side)
  if(seed&&JSON.stringify(seed.plan)!==JSON.stringify(at.story))notice('这片街区已经有人到访过，保留现有作品。可改个街名再试。')
  return true
 }catch(e){
  if(side)game.teleport(side===1?lots[7]:lots[6])
  notice('没有离开当前街区。'+e.message)
 }finally{busy=false;document.body.classList.remove('depart')}
}
async function branch(seed){
 if(rooms.key||editing||busy||placing||online==='joining')return false
 if(API.invite()&&!API.selfId)throw Error('请先重新加入共建街区。')
 const file=StreetAlbumCore.encode(B,seed)
 islands.checkpoint()
 busy=true;game.stop()
 try{
  for(let attempt=0;attempt<384;attempt++){
   const [x,z]=crypto.getRandomValues(new Uint32Array(2))
   const target=W.region(105000000+x%880000000,10000000+z%909000000)
   if(target.style!==seed.style||target.id===at.id)continue
   let state
   if(API.selfId){
    try{state=await API.branch(target.x,target.z,file,{...player,room:'',x:0,z:15,y:.4,carry:0,walking:false})}
    catch(e){if(e.code==='BRANCH_OCCUPIED')continue;throw e}
   }else{
    const id=target.id,k='origin-album:'+id
    // A single local write seeds all eight plots. Later edits override only
    // their own plot or interior; partial imports have no visible effect.
    if(read(k)||read('origin-story:'+id)||read('visit:'+id)||lots.some(l=>read('area:'+id+':lot'+l.key)||read('area:'+id+':interior:'+l.key)))continue
    if(!store(k,file))throw Error('请先为离线街区腾出存储空间。')
   }
   relocate(target,state)
   return true
  }
  throw Error('暂时没找到空白街区，请再试一次。')
 }finally{busy=false}
}
async function plant(lot,data){
 if(busy||lot.parts.length>1||lot.version!==data.version)return false
 busy=true;game.stop()
 try{
  B.check(data.parts)
  let updated
  if(API.selfId)updated=await API.save(data)
  else{
   updated={...data,version:lot.version+1}
   if(!store('lot'+lot.key,updated))throw Error('保存失败，请检查本机存储。')
  }
  const h=historyOf(lot);h.undo.push({name:lot.name,parts:lot.parts});h.redo=[]
  apply(lot,updated);stamp('builder');hide();game.teleport(lot);game.reveal(lot);return true
 }catch(e){if(e.lot)apply(lot,e.lot);notice(e.message);return false}
 finally{busy=false}
}
API.onchange=e=>{
 if(e.type==='fair')fair?.receive(e.fair)
 if(e.type==='players')present(e.players)
 if(e.type==='interior')rooms.receive(e.interior)
 if(e.type==='status'){online=e.status;updateStatus()}
 if(e.type==='lot'){
  let l=lots[e.lot.key]
  if(l.version>=e.lot.version)return
  const mine=busy&&editing===l&&e.lot.updatedBy===API.selfId
  apply(l,e.lot)
  if(!mine){
   histories.delete(l.key)
   if(selected?.key===l.key&&selected.version<l.version&&pop.open&&$('#pricing')){
    ++quoteSeq
    $('[data-do=checkout]').disabled=true
    $('#pricing').innerHTML='<p class="warnbox">伙伴改动了这件作品。当前画面是旧版，请先刷新再核价。</p>'+btn('retry','看新版','rotate-cw')
   }
   if(l===editing)notice('伙伴已更新这块地，已同步新版本')
  }
 }
}
async function connect(join=API.invite(),dest=at,initial=false){
 online='joining';updateStatus()
 try{
  const prev=!join&&read('home')
  let state
  const goal=dest.home?undefined:{x:dest.x,z:dest.z,lots:at.id===dest.id?lots:StreetExpedition.seed(dest)}
  if(join)state=await API.join(join,player,goal)
  else{
   if(prev)try{state=await API.join(prev,player,goal)}catch(e){if(!['NOT_FOUND','DENIED'].includes(e.code))throw e}
   if(!state){
    state=await API.create(player,at.home?lots:homes)
    store('home',state.token)
    if(goal)try{state=await API.travel(goal.x,goal.z,goal.lots,player)}
    catch(e){relocate(W.region(0,0),state);notice(e.message);return false}
   }
   store('home',state.token)
  }
  relocate(dest,state,0,initial);return true
 }catch(e){
  online='offline';updateStatus()
  notice(join?'未能加入邀请的街区。'+e.message:'服务连接失败，本机模式仍可使用。'+e.message);return false
 }
}
async function copyInvite(){
 const field=$('#link')
 if(!field)return
 field.focus();field.select()
 try{await navigator.clipboard.writeText(field.value)}
 catch{if(!document.execCommand('copy'))return notice('已选中链接，请手动复制')}
 $('#copy').textContent='已复制'
}
function invite(){
 if(!API.selfId){
  show('邀请朋友共建','<h3>打开联机版</h3><p>在 Mac 双击项目里的「启动共建.command」，等浏览器打开后再点「邀请好友」。两台设备需连到同一个可信网络。</p><div class="note">离线版可导出模组 JSON，在联机街区的空地选择「导入」。原照片不会写入模组。</div><p>也可以在项目目录运行</p><code>node scripts/street-server.cjs --lan</code>',API.available?btn('connect','重试连接','users','primary'):btn('close','知道了','','primary'))
  return
 }
 const local=/^http:\/\/(127\.|localhost)/.test(API.inviteUrl)
 show(rooms.key?'邀请朋友进屋':'邀请好友','<p>'+(rooms.key?'好友打开链接将直接进屋。':'')+'正在共建这条街的伙伴</p><div class="stack">'+[player,...peers].map(p=>'<div class="row">'+chip(p.avatar.shirt)+'<b>'+esc(p.name)+'</b><small>'+esc(lots[p.room]?.name||'街上')+'</small>'+(p===player?'<small>我</small>':'')+'</div>').join('')+'</div><div class="line"></div>'+
 '<p>'+(local?'此服务仅能从本机打开。要邀请同网朋友，请在主机启动局域网模式。':'把下方链接发给同一局域网的朋友。主机需保持运行。')+'</p><input readonly id="link" value="'+esc(API.inviteUrl+(at.home?'':'&at='+at.id)+(rooms.key?'&visit='+rooms.key:''))+'"><p class="warnbox">持有链接的人能去这个世界的每条街、改建作品和提交待核价单。请仅在可信网络中分享给熟人。昵称、造型及作品会同步，原照片保留在本机。</p>',
 btn('close','完成')+'<button id="copy" class="primary" data-do="copy">'+icon('users')+'复制邀请链接</button>')
 if(!local)window.StreetInvite?.attach($('#link'),{scene:rooms.key?lots[rooms.key].name:at.name})
}
function quickBuild(){
 const way=(act,label,desc,glyph)=>btn(act,'<b>'+label+'</b><small>'+desc+'</small>',glyph)
 return '<div class="quickBuild">'+way('homeStudio','我的家','选家具 · 住进去','door')+way('kits','拼街景','模块组合','boxes')+way('cobuild','一起搭','邀朋友同桌','users')+'</div>'
}
function atlas(create=false){
 const arr=[...lots].sort((a,b)=>a.cx-b.cx)
 show(create?'选择一块地搭建':at.name,(create?quickBuild():'')+'<p>'+(create?'也可以自由放砖。选一块空地开始，或改造一座已有建筑。':'从西到东的 8 块地，点击作品查看价格、到达门前或改建。')+'</p><div class="grid">'+arr.map(l=>{
  const blank=l.parts.length<2
  return btn((create?'build:':'see:')+l.key,'<img src="'+game.preview(l.parts)+'" alt=""><span>'+esc(l.name)+'</span><strong>'+(blank?'＋ 空地':l.parts.length+' 件')+'</strong>')
 }).join('')+'</div>',(create?btn('buildCity','整街设计','spark'):btn('streetShadow','街心剪影','gift'))+'<a href="library.html" target="_blank" rel="noopener">'+icon('boxes')+'积木工厂</a>'+btn('bird','全景','scan','primary'),true)
}
function controls(){
 show('在街区里玩','<div class="stack"><a href="开始游玩.html" target="_blank" rel="noopener noreferrer">'+icon('map')+'打开游玩图鉴 · 新窗口</a>'+[
 ['造物手册','按 Q 打开全部玩法。把街上的作品收藏到作品架，复刻到另一条街，或寄给朋友。跟拼进度、作品架保存在这台设备，记得用「备份」带走作品。'],
 ['一起拼','点街上的建筑，选择 3D 跟拼。可以旋转模型、抬起本步的新件、逐件查看位置。用方向键切换步骤，图册也可以打印。'],
 ['环岛小火车','按 N 编组。信号灯亮时按空格收车票。朋友同乘可投票下一站，到站后下车造街。'],
 ['探索世界','按 M 看地图，可跨海抵达新街区。沿人行道向东或西走到尽头也能穿行，地图可回起点。每条街保留各自的作品和室内布置。'],
 ['模块工坊','按 K 选搭店铺、二层与招牌。可从背面观察陈设，拆开楼层，和原街店铺并排试摆。改建后按 E 能把作品的一层收录进本机模块库。'],
 ['小砌试搭','模块工坊里点「小砌帮我改」，可以锁住某层，限制最多补几件。搭建台按 G 可试配色、合砖或种花，先看变化再决定应用。'],
 ['AI 共创','按 G 或点机器人打开小砌造城。用一句话安排八块地，锁住自己的作品，按预算改稿。选「伙伴造街」做一间家、一只伙伴和一盆花。'],
 ['住进作品','按 I 设计一栋带家具的房子。放上街后按 R，点楼层和活动。邀请朋友，各做一层的小事解锁合影。按 X 还能进入任意作品找星星。'],
 ['自由走动','按 WASD 或方向键移动，Shift 加速，空格跳。也可点地面，遇到障碍会停下。手机用左摇杆与右侧跳跃键。'],
 ['推门进屋','在房子前按 R，或点击建筑再点「进屋」。走到吧台收集每日星星，按 B 换窗景和家具，按 R 出门。室内为数字场景，不计入实体订单。'],
 ['人仔视角','进屋按 C 切换视角，拖动观察四周，点圆窗观景。点手记或按 N 写一页，点灯或按 L 预览光线，保存布置后朋友也能看到光线变化。'],
 ['四处看看','拖动转向，滚轮或双指缩放。V 看全景，F 回正。点左上街名快速到达。'],
 ['用自己的照片','点「我的人仔」，选正面全身照，拖动四个取色点，选择发型和服饰。'],
 ['自己盖一座房','按 B 选地，点凸点放砖，R 转向，右键拆砖。可直接放入图纸，再逐层改造，支持 Ctrl / ⌘ Z 撤销。'],
 ['和朋友一起搭','联机版可复制邀请链接。每次编辑单独同步，同时改同一个版本时会拦截覆盖。'],
 ['把作品带回家','点击建筑或按 E，选择套数并提交待核价单。每块 16 × 16 底板独立成套，街道、路灯与行走角色不计入订单。']
 ].map(([a,b])=>'<div><h3>'+a+'</h3><p>'+b+'</p></div>').join('')+'</div>',btn('help','找玩法','search')+btn('close','去逛街','arrow-right','primary'))
}
// Construction. A successful mutation is a full, validated plot revision.
const histories=new Map(),historyOf=l=>{
 if(!histories.has(l.key))histories.set(l.key,{undo:[],redo:[]})
 return histories.get(l.key)
}
let tool='add',partId='3001',color=4,turn=0,category='Brick',deferred=null
function change(hit,kind=tool){
 const {part:p,x,z}=hit
 if(!p||hit.lot!==editing)return {err:'请点地块上的积木'}
 let next=p
 try{
  if(kind==='add'){
   next={id:partId,x,z,r:turn,color,y:p.y+B.types[p.id].plates}
   const [w,d]=B.footprint(next)
   next.x=Math.min(x,16-w);next.z=Math.min(z,16-d)
  }
  if(kind==='erase'&&p.id==='91405'&&p.y===0)throw Error('请保留起始板')
  const parts=kind==='erase'?editing.parts.filter(a=>a!==p):kind==='paint'?editing.parts.map(a=>a!==p?a:{...p,color}):[...editing.parts,next]
  B.check(parts)
  return {part:next,parts}
 }catch(e){return {part:next,err:e.message}}
}
async function saveEdit(draft,mode='add',reset=false){
 if(busy||!editing)return
 const l=editing,back={name:l.name,parts:l.parts},h=historyOf(l)
 if(draft.name===l.name&&B.revision(draft.parts)===B.revision(l.parts))return
 busy=true;totals()
 try{
  B.check(draft.parts)
  const v={...l,name:text(draft.name,24)||l.name,parts:draft.parts}
  let updated
  if(API.selfId)updated=await API.save(v)
  else{
   updated={...v,version:v.version+1}
   if(!store('lot'+v.key,updated))throw Error('存储失败，请先导出作品。')
  }
  if(mode==='undo'){h.undo.pop();h.redo.push(back)}
  else if(mode==='redo'){h.redo.pop();h.undo.push(back)}
  else{h.undo.push(back);h.redo=[]}
  if(h.undo.length>50)h.undo.shift()
  apply(l,updated)
  if(mode==='add'&&draft.parts.length>1&&B.revision(back.parts)!==B.revision(draft.parts))stamp('builder')
  if(reset)game.reset()
  return true
 }catch(e){
  if(e.lot)apply(l,e.lot)
  deferred=draft
  if(e.code==='CONFLICT'||e.code==='SUPERSEDED')histories.delete(l.key)
  show('这次改动还没保存','<p>'+esc(e.message)+'</p><p>已保留你的改动，可以下载后导入其他地块。关掉此窗口后，画面以最后同步的版本为准。</p>',btn('close','查看街区')+btn('backup','下载我的草稿','download','primary'))
 }finally{busy=false;tools();totals()}
}
function stepBack(redo=false){
 if(!editing||busy)return
 const field=redo?'redo':'undo',entry=historyOf(editing)[field].at(-1)
 if(entry)saveEdit(entry,field,true)
}
function start(l){
 if(busy)return
 hide();editing=l;document.body.classList.add('build')
 $('#edit').hidden=false;$('#play').hidden=true
 game.teleport(l);game.edit(l)
 tool='add';category='Brick';turn=0
 tray.innerHTML='<div class="split"><h2>搭建台</h2>'+btn('editCoach','小砌','spark','coachGo','title="小砌帮我搭（G）"')+'<div class="row">'+compact('import','导入模组','upload')+compact('export','导出模组','download')+compact('clear','清空作品','trash-2')+'</div></div><div id="tabs" class="tab"></div><div class="pad"></div><div id="more"></div><div class="editfoot"></div>'
 tools();trayDraw();totals()
}
function finish(){
 if(busy)return notice('正在保存，请稍候')
 editing=null;game.edit(null);document.body.classList.remove('build')
 $('#edit').hidden=true;$('#play').hidden=false;tray.replaceChildren();work.replaceChildren()
}
function tools(){
 if(!editing)return
 const h=historyOf(editing)
 work.innerHTML=btn('finish','回街上','chevron-left')+'<span>'+esc(editing.name)+'</span>'+compact('rename','修改名称','pencil-ruler')+compact('undo','撤销','undo-2','',busy||!h.undo.length)+compact('redo','重做','redo-2','',busy||!h.redo.length)+'<div id="count"></div>'
}
function totals(){
 if(!editing)return
 const n=editing.parts.length,weak=B.check(editing.parts).weak.length
 $('#count').innerHTML='<strong>'+n+' 件</strong>　<small>'+(busy?'正在保存':API.selfId?'已同步':'已存本机')+'</small>'
 const q=API.selfId?null:charge(editing.parts)
 $('.editfoot').innerHTML='<p>'+(weak?weak+' 件支撑偏少，需要试拼。':'点凸点搭建，拖动旋转，R 转砖。')+'</p>'+btn('view',n<2?'放一块积木开始':q?'查看模组 · 预估 '+money(q.total_cents):'查看价格与下单','shopping-bag','sun fill',n<2||busy?'disabled':'')
}
function blueprints(){return [...templates,{name:'我的人仔',parts:E.character({...player.avatar,scene:'garden'})}]}
function trayDraw(){
 if(!editing)return
 const scrollPos=$('.pad .grid')?.scrollLeft||0,paintPos=$('#more .paint')?.scrollLeft||0
 game.highlight()
 const cat=Object.entries({Brick:'砖块',Plate:'薄板',Tile:'光面',theme:'图纸'})
 $('#tabs').innerHTML='<div class="tools">'+cat.map(([f,s])=>btn('type:'+f,s,'',category===f?'active':'')).join('')+'</div>'
 const extra=$('#more')
 if(category==='theme'){
  $('.pad').innerHTML='<p>点图纸放入完整模组，再用积木改造。也可以逐层搭起一座小屋。</p><div class="grid">'+blueprints().map((v,i)=>btn('design:'+i,'<img alt="" src="'+game.preview(v.parts)+'"><span>'+esc(v.name)+'</span>')).join('')+'</div>'
 }else{
  const items=Object.keys(LIB.cross).map(k=>B.types[k]).filter(p=>p.family===category&&p.id!=='91405').sort((a,b)=>a.w-b.w||a.l-b.l)
  $('.pad').innerHTML='<div class="grid">'+items.map(t=>btn('part:'+t.id,brick(t,B.ids(t.id,color).length?color:71)+t.w+' × '+t.l,'',partId===t.id&&tool==='add'?'active':'','title="'+t.id+'"')).join('')+'</div>'
 }
 extra.innerHTML='<div class="tools">'+btn('turn',turn?'转回':'转向','rotate-cw',turn?'active':'')+btn('paint','上色','paint-bucket',tool==='paint'?'active':'')+btn('erase','拆除','eraser',tool==='erase'?'active':'')+'</div><div class="paint">'+B.swatches.map(c=>btn('color:'+c,'','',color===c?'active':'','title="'+B.colors[c]+'" aria-label="'+B.colors[c]+'" style="background:'+hex(c)+'" '+(tool!=='paint'&&!B.ids(partId,c).length?'disabled':''))).join('')+'</div>'+'<div class="tools">'+btn('drawPanel','速建','pencil-ruler','drawOpen','title="画框搭房（H）"')+btn('stage','逐层盖房')+btn('previewCover','组合优化')+'</div>'
 $('.pad .grid').scrollLeft=scrollPos;$('#more .paint').scrollLeft=paintPos
}
let pendingCover
function previewCover(){
 if(!editing||busy)return
 const parts=editing.parts
 if(parts.length===1)return notice('先搭几块积木，再比较组合方式')
 const same=Shops.list.find(q=>q.parts.length===parts.length&&q.parts.every((p,i)=>['id','color','x','z','y','r'].every(k=>p[k]===parts[i][k])))
 const choices=same?Finishes.variants(same.id):CopilotTools.merge(parts)
 const options=same?[parts,choices.merged,choices.combined]:[parts,choices.parts]
 const original=Cohesion.metrics(parts)
 const cards=options.map((p,k)=>{
  const m=k?Cohesion.metrics(p):original
  return '<div><h3>'+['当前作品','保色合砖','分区配色后合砖'][k]+'</h3><div class="peek"><img alt="" src="'+game.preview(p)+'"></div><b>'+p.length+' 件 · '+m.islets+' 个小色块</b><p>'+m.sku+' 种配色零件 · '+m.steps+' 步</p></div>'
 }).join('')
 const change=options[1].length<parts.length
 let info=change?'保色版保持每格颜色、外形与凸点不变。':'在当前连接条件下，没有可合并的同色整件。'
 if(same)info+=' 分区版会改色，保留'+Finishes.guides[same.id].key+'。'
 if(choices.bounded)info+=' 搜索已到上限，展示可行方案。'
 const foot=btn('close','取消')+(change?btn('useCover:1','只合砖','',same?'':'primary'):'')+(same?btn('useCover:2','配色并合砖','','primary'):'')
 show('组合预览 · '+editing.name,'<div class="coverChoices">'+cards+'</div><p>'+info+'</p><p>小色块按正面投影统计。需实物试拼。应用后会更新清单、价格和说明书，联机时同步给伙伴，可撤销。</p>',foot,true)
 pendingCover={lot:editing,version:editing.version,options}
 customClose=()=>{pendingCover=null}
}
function useCover(k){
 const target=pendingCover
 if(!editing||!target||!target.options[k]||busy)return
 hide()
 if(editing!==target.lot||target.version!==editing.version)return notice('作品有新版本，请重新预览')
 saveEdit({name:editing.name,parts:target.options[k]},'add',true)
}
let replaceTarget
function replace(v){
 replaceTarget=v
 if(editing.parts.length>1)show('替换这块地的作品','<p>将「'+esc(editing.name)+'」换成「'+esc(v.name)+'」。变更会同步给同街伙伴。</p>',btn('close','取消')+btn('replace','确定替换','','primary'))
 else doReplace()
}
function doReplace(){hide();category='Brick';tool='add';trayDraw();saveEdit(replaceTarget,'add',true)}
const stages=[1,2,5,8,11,14,18,23,99].map(y=>B.generate(0,0).filter(p=>p.y<y))
function stage(){
 const i=editing.parts.length===1?0:stages.findIndex(a=>B.revision(a)===B.revision(editing.parts))
 if(i<0||i===stages.length-1){
  if(i<0)return notice('逐层盖房使用松林小屋图纸，请选一块空地开始')
  return notice('小屋已封顶，继续为它改色或加建吧')
 }
 saveEdit({name:i===0?'我的松林小屋':editing.name,parts:stages[i+1]},'add',true)
}
$('#import').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f||!editing)return
 try{
  if(f.size>4*1024*1024)throw Error('文件过大')
  const d=JSON.parse(await f.text())
  replace({name:text(d.name,24)||'导入作品',parts:safe(d.parts)})
 }catch(e){notice('导入失败 · '+e.message)}
}
// Photo-to-character uses the same image sampler, palettes and part planner as the original workshop.
function customize(){
 let a={...player.avatar},idx=0,pins=[],active=true
 const words=['头发','面部','上衣','下装']
 show('我的街区人仔','<div class="face"><div><div id="photo"></div><input type="file" id="source" accept="image/jpeg,image/webp,image/png" hidden>'+btn('photo','选择本机照片','camera','fill primary')+'<p id="guide">建议单人正面全身照。原图仅在本机取色，联机只同步昵称和造型。</p></div><div id="costume"><div class="peek"><img alt="造型预览" id="figure"></div><input id="nick" maxlength="16" aria-label="街区昵称" value="'+esc(player.name)+'"><div id="options"></div></div></div>',btn('close','取消')+btn('dress','用这个人仔逛街','check','sun'),true)
 customClose=()=>{active=false}
 const styles=[['style',['side','long','bun','cap'],['侧分','长发','丸子头','球帽']],['detail',['stripe','jacket','solid'],['横纹','开衫','纯色']],['glasses',[true,false],['戴眼镜','无眼镜']]]
 function refresh(){
  $('#figure').src=game.preview(a,true)
  $('#options').innerHTML=styles.map(([k,opts,names])=>'<div class="tools">'+opts.map((v,i)=>btn('option:'+k+':'+i,names[i],'',v===a[k]?'active':'')).join('')+'</div>').join('')+
  '<div class="tools">'+words.map((v,i)=>btn('pin:'+i,v,'',i===idx?'active':'')).join('')+'</div><div class="paint">'+I.palettes[I.keys[idx]].map(c=>btn('swatch:'+c,'','',a[I.keys[idx]]===c?'active':'','aria-label="'+B.colors[c]+'" style="background:'+hex(c)+'"')).join('')+'</div>'
  for(let p of document.querySelectorAll('.pin'))p.style.background=hex(a[I.keys[+p.dataset.p]])
 }
 const area=$('#photo')
 function place(src,example=false){
  const found=example?null:I.locate(src)
  pins=example?[[.48,.15],[.56,.33],[.43,.59],[.588,.795]]:found||[[.5,.12],[.51,.25],[.47,.46],[.55,.77]]
  area.replaceChildren(src)
  pins.forEach(([x,y],i)=>{
   if(!example)a[I.keys[i]]=I.sample(src,[x,y],I.keys[i])
   const el=document.createElement('button');el.dataset.p=i;el.textContent=i+1;el.className='pin'
   el.title=words[i];el.style.left=x*100+'%';el.style.top=y*100+'%';el.style.textShadow='0 1px 3px #000'
   area.append(el)
  })
  if(!example)$('#guide').textContent=(found?'尝试定位了正脸。':'请手动校准取色点。')+'拖动 1 头发、2 面部、3 上衣、4 下装。发型和服饰可自行调整。'
  function sample(e){
   const r=src.getBoundingClientRect(),u=Math.min(1,Math.max(0,(e.clientX-r.x)/r.width)),v=Math.min(1,Math.max(0,(e.clientY-r.y)/r.height))
   pins[idx]=[u,v];a[I.keys[idx]]=I.sample(src,pins[idx],I.keys[idx])
   const pin=area.children[idx+1]
   pin.style.left=u*100+'%';pin.style.top=v*100+'%';pin.style.background=hex(a[I.keys[idx]])
  }
  area.onpointerdown=e=>{if(e.target.dataset.p)idx=+e.target.dataset.p;area.setPointerCapture(e.pointerId);sample(e)}
  area.onpointermove=e=>{if(area.hasPointerCapture(e.pointerId))sample(e)}
  area.onlostpointercapture=()=>{if(active)refresh()}
  refresh()
 }
 place(I.example(),true)
 $('#source').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{const src=await I.read(file);if(active)place(src)}catch(e){if(active)notice(e.message)}
 }
 const listener=e=>{
  const b=e.target.closest('[data-do]')
  if(!b)return
  const [op,k,v]=b.dataset.do.split(':')
  if(op==='photo'){$('#source').click();return}
  else if(op==='option')a[k]=styles.find(s=>s[0]===k)[1][+v]
  else if(op==='pin')idx=+k
  else if(op==='swatch')a[I.keys[idx]]=+k
  else if(op==='dress'){
   player.name=text($('#nick').value,16)||player.name;player.avatar=a
   if(store('me',{name:player.name,avatar:a}))stamp('dress')
   game.costume();portrait();API.move(player);hide();notice('已换上新造型 · '+player.name);return
  }else return
  refresh()
 }
 pop.addEventListener('click',listener)
 customClose=()=>{active=false;pop.removeEventListener('click',listener)}
}
// The quote and the receipt refer to the exact revision that was inspected.
const requestId=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(36)).join('-')
let selected,quoteSeq=0,placing=false
function details(doc){
 const n=doc.parts.length,r=streetReview(doc.parts)
 const checks=r.checks.slice(0,40).map(a=>'<div class="line"><span>'+chip(a.color)+'第 '+a.step+' 步 · '+a.cell+' · '+esc(a.id)+'</span><b>支撑 '+a.count+' / '+a.area+'</b></div>').join('')
 return '<div class="facts"><div><b>'+n+'</b><small>积木件数</small></div><div><b>'+doc.bom.length+'</b><small>配色件种类</small></div><div><b>'+doc.steps.length+'</b><small>拼搭步骤</small></div></div>'+
 '<details><summary>拼搭检查 · '+(r.checks.length?r.checks.length+' 件优先试拼':'格位与连接检查通过')+'</summary><p>底板以上每件至少连到一个凸点。'+r.crossed+' 件跨接了两件或更多下层积木。前沿三排与样板街面平齐的光面格有 '+r.flat+' / 48 格。</p>'+
 (checks?'<p>优先检查支撑不足一半、或占多格却只连一个凸点的零件。按压上层后，观察有无偏转或松动。'+(r.checks.length>40?'本页仅列前 40 项。':'')+'</p>'+checks:'')+
 '<p>数字检查无法保证咬合力、稳定性和拼装空间，生产前仍需实物试拼。</p></details>'
}
function breakdown(q){
 const fees=[['零件',q.unit_parts_cents],['分袋',q.unit_bag_cents],['图册',q.unit_print_cents],['包装',q.unit_pack_cents],['配送',q.unit_shipping_cents],['平台',q.unit_platform_cents],['创作者',q.unit_creator_cents]]
 return '<details><summary>单套费用与零件单价</summary><p>'+fees.map(([s,n])=>s+' '+money(n)).join('　')+'</p><table><tr><th>零件</th><th>候选元素号</th><th>用量</th><th>单价</th></tr>'+q.items.map(p=>'<tr><td>'+chip(p.color)+esc(p.id)+'</td><td>'+esc(p.element_id)+'</td><td>'+p.qty+'</td><td>'+money(p.unit_cents)+'</td></tr>').join('')+'</table></details>'
}
function inspect(l,checkout=false,qty=1){
 if(!l||online==='joining')return
 if(editing&&!checkout&&l!==editing)return
 const doc=model(l),blank=l.parts.length<2,home=!blank&&!editing?homeStudio.recognize(l):null
 const original=templates.find(p=>B.revision(p.parts)===doc.revision)
 game.select(l)
 selected={key:l.key,version:l.version,doc}
 quantity=qty
 const actions=blank?'':'<div class="workActions">'+btn('inspectGuide','3D 跟拼','boxes')+
  btn('inspectSave',shelf.get(doc.revision)?'已收藏':'收藏','shelf')+
  (!editing?btn('inspectShare','寄给朋友','mail'):'')+btn('inspectBag','加材料篮','shopping-bag')+'</div>'
 const content=blank?'<div class="peek workPeek"><img alt="'+esc(l.name)+'" src="'+game.preview(l.parts)+'"><span class="tag">16 × 16　·　版本 '+doc.revision+'</span></div><p>从一块 128 × 128 毫米的底板开始，自由放砖或导入自己的模组。</p>'+(!editing?quickBuild()+btn('shelf','从作品架选图纸','shelf','fill'):''):
  '<div id="pricing"></div>'+actions+details(doc)+
  (!editing?'<div class="moreways">'+btn('visit:'+l.key,'进屋看看','door','roomVisit')+btn('inspectRelay','合力拼搭','users','relayLink')+btn('sprout:'+l.key,'长出新街','orbit','branchLink')+'</div>':'')+
  (!editing?'<div class="moreways mwTools">'+(StreetParkPlan.recognize(l.parts)?btn('ridePark','乘坐游乐设施','spark','roomVisit'):'')+(PostRide.recognize(l.parts)?btn('playBoard','挑战邮路','mail','roomVisit'):'')+(home?btn('liveHome','住进去','door','roomVisit'):'')+btn('inspectMicro','微缩探险','spark','roomVisit')+btn('inspectCobuild','双人同搭台','users','relayLink')+'</div>':'')+
  (!editing&&kitRoom.compatible(l.parts)?btn('kitCollect:'+l.key,'收录一层','boxes','kitCollect'):'')+
  (original?.story?'<p>'+esc(original.story)+'</p>':'')+
  '<div class="row" style="margin-top:14px">'+btn('manual','拼搭说明','book-open','grow small')+btn('json','导出模组','download','grow small')+'</div>'
 const entry=blank?null:product.product(l,doc,editing,home,content)
 const body=entry?entry.panel:content
 const opts=editing?btn('close','继续搭建'):btn('go','到门前','map-pin')+btn('build:'+l.key,blank?'开始搭建':'改建','hammer',blank?'primary':'')
 show(l.name,body,opts+(blank?'':btn('checkout',API.selfId?'下单核价':'订单草稿','shopping-bag','sun','disabled')))
 pop.classList.add('workSheet')
 if(entry){
  customClose=entry.mount()
  getQuote(l,checkout)
 }
}
async function getQuote(l,checkout=false){
 const seq=++quoteSeq,{doc,version}=selected
 activeOrder=null
 const host=$('#pricing')
 host.innerHTML='<p>正在核对用料…</p>'
 try{
  const q=API.selfId?await API.quote(l.key,version,quantity):API.estimate(doc.parts,quantity)
  if(seq!==quoteSeq||!host.isConnected)return
  if(q.revision!==doc.revision||l.version!==version)throw Error('街区已有新版，请重新点选作品。')
  activeOrder={q,id:requestId(),doc,key:l.key,version}
  if(checkout){confirmOrder();return}
  host.innerHTML='<div class="line"><div><small>'+(q.inventory==='demo'?'演示估价 · 每套':'库存表估价 · 每套')+'</small><div class="price">'+money(q.unit_cents)+'</div></div><small>含分袋、图册与运费</small></div>'+breakdown(q)+
  (!q.ready?'<p class="warnbox">'+q.missing.length+' 项缺件或缺价，暂不能下单。</p>':'')
  product.price(q)
  $('[data-do=checkout]').disabled=!q.ready
 }catch(e){host.innerHTML='<p class="warnbox">'+esc(e.message)+'</p>'+btn('retry','刷新作品','rotate-cw')}
}
function confirmOrder(){
 const {q,doc}=activeOrder
 const onlineOrder=!!API.selfId
 const missing=q.missing.map(p=>esc(p.element_id)+(p.unpriced?' 缺单价':' 缺 '+p.qty+' 件')).join('、')
 const body='<div class="row"><div class="peek"><img style="height:102px" src="'+game.preview(doc.parts)+'"></div><div><h3>'+esc(doc.name)+'</h3><p>'+q.part_count+' 件 · '+q.step_count+' 步<br>版本 '+doc.revision+'　'+esc(player.name)+'</p></div></div>'+
 '<div class="line">套数<div class="qty">'+compact('less','减少一套','minus','',quantity===1)+'<input type="number" min="1" max="99" id="qty" aria-label="套数" value="'+quantity+'">'+compact('more','增加一套','plus','',quantity===99)+'</div></div>'+
 '<div class="line"><b>'+(q.inventory==='demo'?'演示总价':'库存表预估总价')+'</b><span class="price">'+money(q.total_cents)+'</span></div>'+
 (q.ready?'':'<div class="warnbox">'+missing+'</div>')+breakdown(q)+
 '<p class="note">仅包含所选底板与板上作品。'+(q.inventory==='demo'?'演示按每件 ¥0.50 计入材料费。':'用当前导入的仓库单价计算材料费，其他费用为试算。')+(onlineOrder?'提交后由本机接单端核对用料、供应和结构。':'离线版仅保存订单草稿。用「启动共建.command」打开联机版，可向本机服务提交待核价单。')+'本次不会扣款、锁库存或发货。</p>'
 show('确认订单',body,btn('back','返回')+btn('send',onlineOrder?'提交待核价单':'保存订单草稿','shopping-bag','sun',q.ready?'':'disabled'))
 $('#qty').onchange=()=>adjust(Math.max(1,Math.min(99,Math.floor(+$('#qty').value||1))))
}
function adjust(qty){
 const l=lots[selected.key]
 if(!l||selected.version!==l.version)return notice('该模组已更新。请返回重新确认。')
 inspect(l,true,qty)
}
const records=read('orders',[])
function receipt(o){
 const draft=o.status==='LOCAL',states={LOCAL:'本机草稿',PENDING_REVIEW:'等待核价',REVIEWED:'已核对',DECLINED:'未受理'}
 show(states[o.status]||'订单回执','<div class="note">'+(draft?'订单草稿保存在这台设备上，尚未提交。':'接单端已保存这一版模型、用料和步骤。后续改建不会改变订单。')+'</div>'+
 '<div class="line"><b>'+esc(o.name)+'</b>'+o.quantity+' 套</div><div class="line">版本<b>'+esc(o.revision)+'</b></div><div class="line">预估总价<b>'+money(o.total_cents)+'</b></div><p>'+esc(o.order_id)+'<br>'+esc(o.created_at)+'</p><p>下载的回执含'+(draft?'草稿内容':'私密查询凭证')+'，请妥善保存。未收款，未发货。</p>',
 btn('orders','我的订单')+btn('receipt:'+esc(o.order_id),'下载回执','download','primary'))
}
async function submit(){
 if(placing||!activeOrder)return
 const {key,version,q,id,doc}=activeOrder
 if(!q.ready)return
 if(lots[key].version!==version)return notice('模组已更新，请返回核对新版本。')
 const button=$('[data-do=send]')
 button.disabled=placing=true
 try{
  const result=API.selfId?await API.order(key,version,q.quantity,id):{...q,key,version,status:'LOCAL',order_id:'DRAFT-'+id,buyer:player.name,name:doc.name,created_at:new Date().toISOString()}
  const o={...result,pack:doc}
  if(!records.some(r=>r.order_id===result.order_id))records.unshift(o)
  if(!store('orders',records.slice(0,32)))download(o,o.order_id)
  activeOrder=null;receipt(o)
 }catch(e){notice(e.message);button.disabled=false}
 finally{placing=false}
}
function orders(){
 show('我的订单',records.length?'<p>本设备最近的申请与离线草稿。点一条记录可查看回执。</p>'+records.map(o=>'<div class="line"><div class="grow"><b>'+esc(o.name)+' × '+o.quantity+'</b><p>'+esc(o.created_at.slice(0,10))+' · '+money(o.total_cents)+'</p></div>'+btn('lookup:'+esc(o.order_id),({LOCAL:'本机草稿',PENDING_REVIEW:'待核价',REVIEWED:'已核对',DECLINED:'未受理'})[o.status]||'详情','chevron-right','small')+'</div>').join(''):'<div class="note">这里还没有订单。点击一座建筑，就可以查看用料、价格和拼搭步骤。</div>',btn('marketOrders','合单记录','shopping-bag')+btn('close','回到街区','','primary'))
}
async function lookup(o){
 if(o.receipt&&API.available){
  try{
   const next=await API.receipt(o.order_id,o.receipt)
   Object.assign(o,next);store('orders',records.slice(0,32))
  }catch(e){receipt(o);return notice('未能更新状态，显示本机保存的回执。')}
 }
 receipt(o)
}
function shortcut(){
 if(!busy)inspect(editing||game.near())
}
let delivery=null,missionComplete=false
function isNear(l){return Math.abs(player.x-l.cx)<7.8&&player.z>=4&&player.z<=19}
function banner(){
 const l=lots[player.carry?0:1]
 const t=missionComplete?'已送达 · 看新作品':player.carry?(isNear(l)?'摆放盆花':'送往 '+l.name):(isNear(l)?'挑一盆花':'街坊任务 · 送盆花')
 if($('#mission span').textContent!==t)$('#mission span').textContent=t
}
function mission(){
 if(!at.home)return roads.walkGift()
 if(missionComplete)return inspect(lots[0])
 const cafe=lots[0],florist=lots[1],target=player.carry?cafe:florist
 if(florist.parts.length<2||cafe.parts.length<2)return show('邻居的小委托','<p>两家店中有一块空地。先给两块地搭上建筑，再来送花。</p>',btn('close','知道了'))
 if(!isNear(target)){
  const east=target.cx>player.x
  show('邻居的小委托','<div class="peek"><img alt="" src="'+game.preview(target.parts)+'"></div><h3>'+(player.carry?'把花送到':'到')+'「'+esc(target.name)+'」'+(player.carry?'':'挑一盆花')+'</h3><p>沿街往'+(east?'东':'西')+'走到店门前，再点击左上角的任务。也可以直接到门前。</p><p class="note">从「'+esc(florist.name)+'」挑选盆花图纸，给「'+esc(cafe.name)+'」增加一盆 6 件的花。放好后，街上的朋友都能看到。</p>',
  btn('close','自己走过去')+btn('find-flowers','直达门前','map-pin','primary'));return
 }
 if(!player.carry){
  show('挑一盆花','<p>选择花色后，拿着它去隔壁的「'+esc(cafe.name)+'」。</p><div class="grid flowers">'+[4,14,15].map(c=>btn('carry:'+c,'<img src="'+game.preview({color:c},true,true)+'" alt="">'+B.colors[c]+'色')).join('')+'</div><p>挑选会复制花盆的拼法，保留原店铺的陈列。</p>');return
 }
 const free=[14,0].find(x=>{
  const {last}=B.check(cafe.parts)
  return [0,1,16,17].every(i=>last[11*16+x+i].top===1)
 })
 if(free===undefined)return show('门前需要留点空间','<p>门前两侧都已摆满了。需要空出左侧 A12 至 B13 或右侧 O12 至 P13 的底板凸点。</p>',btn('close','回街上')+btn('build:0','改造门前','hammer','primary'))
 const next=cafe.parts.concat(Shops.flower(free,11,player.carry))
 try{B.check(next)}catch(e){return notice(e.message)}
 delivery={...cafe,parts:next}
 show('给「'+cafe.name+'」摆一盆花','<div class="peek"><img src="'+game.preview(next)+'" alt="摆好后的效果"><span class="tag">新增 6 件</span></div><p>摆在门前'+(free?'右':'左')+'侧。确认后将同步给所有伙伴，并更新拼搭步骤与价格。已经提交的订单保持原样。</p><div class="line">模组用量<b>'+cafe.parts.length+' → '+next.length+' 件</b></div>',
 btn('close','等等')+btn('deliver','放好并看价','check','sun'))
}
function carry(c){hide();player.carry=c;game.costume();API.move(player);banner();notice('花盆拿好啦，去「'+lots[0].name+'」门前摆放吧')}
async function deliver(){
 const l=lots[0]
 if(l.version!==delivery.version)return notice('伙伴刚刚改动了店铺，请重新查看摆放位置。')
 const version=l.version,back={parts:l.parts,name:l.name}
 busy=true
 try{
  let updated
  if(API.selfId)updated=await API.save(delivery)
  else{
   updated={...delivery,version:version+1}
   if(!store('lot0',updated))throw Error('保存失败，请检查存储空间。')
  }
  historyOf(l).undo.push(back);historyOf(l).redo=[]
  apply(l,updated)
  player.carry=0;missionComplete=true
  game.costume();API.move(player);banner();hide();inspect(l)
 }catch(e){if(e.lot)apply(l,e.lot);notice(e.message)}
 finally{busy=false}
}
roads=streetTravel({game,player,lots,read,store,show,hide,notice,icon,btn,esc,text,travel,plant,where:()=>at,inspect,start,atlas,blocked:()=>!!(editing||rooms.key||busy||placing||online==='joining')})
const kitRoom=streetKitRoom({viewWork:(v,back)=>shelf.showcase(v,back),follow:(v,back)=>guide(v,back),money,style:()=>at.style,show,hide,esc,text,btn,notice,plant,read,store,download,print,lots,
 blocked:()=>!!(editing||rooms.key||busy||placing||online==='joining'),cleanup:f=>{customClose=f}})
const aid=editorCoach({btn,esc,show,hide,notice,read,store,game,saveEdit,context:()=>({lot:editing,area:at,session:API.selfId}),cleanup:f=>{customClose=f}})
let passport,outing,discovery,expedition
function stamp(key){passport?.stamp(key);outing?.mark(key);discovery?.completed(key)}
const common={stamp,show,hide,notice,btn,esc,text,icon,brick,read,store,game,player,lots,where:()=>at,peers:()=>peers,
 inspect,plant,invite,download,print,money,travel,safe,cleanup:f=>{customClose=f},
 blocked:()=>!!(editing||rooms.key||busy||placing||online==='joining')}
const guide=streetAssembly({...common,complete:doc=>{stamp('guide');return shelf.saveWork({...doc,source:'拼搭手记'})}})
const shelf=streetShelf({...common,guide,portal:w=>portal.visit(w),city:w=>cityStudio.open(null,w),factory:(w,back)=>factory.open(w,back),ride:(w,back)=>postRide.visit(w,back),tryOn:(w,back)=>tryOn.open(w,back),gift:(w,back)=>gift.open(w,back),mini:(w,back)=>miniature.enter(w,back),clinic:(w,back)=>clinic.inspect(w,back),offer:w=>retail.offer(w),stock:(w,back)=>stockroom.inspect(w,back),relay:item=>relay.start(item),share:w=>social.share(w),add:w=>market.add(w)})
function bagNumber(count){
 const el=$('#bagCount');el.hidden=!count;el.textContent=count>99?'99+':count||''
}
const market=window.streetMarket?.({...common,guide,change:bagNumber})
if(market)bagNumber(market.count())
const social=window.streetSocial?.({...common,saveWork:shelf.saveWork,add:w=>market?.add(w),guide})
const fair=window.streetFairUI?.({...common,shelf})
const studio=window.streetStoryUI?.({...common,shelf,guide,market,social,rooms})
function setAvatar(a){
 const avatar=outfit(a)
 if(!store('me',{name:player.name,avatar}))return false
 player.avatar=avatar;stamp('dress');game.costume();portrait();API.move(player);return true
}
const drawPanel=streetDrawPanel({...common,saveEdit,editing:()=>editing})
const expo=streetExpo({...common,shelf,guide,market,social})
const studioPhoto=streetPhotoLab({...common,shelf,guide,market,social,setAvatar})
const album=streetAlbum({...common,shelf,rooms,branch})
const buddy=streetBuddy({...common,shelf,kitRoom})
outing=streetOuting({...common,shelf,guide})
const cobuild=streetCobuild({...common,shelf,guide,market,social})
const tower=streetTower({...common,shelf,guide,market,social})
const gift=streetGift({...common,shelf,guide,market})
const miniature=streetMini({...common,shelf,frameWith:id=>outing.calls.outPair(id),finishSite:(l,p)=>expedition.award(l,p)})
expedition=streetExpedition({...common,shelf,miniature})
const homeStudio=streetHome({...common,shelf,guide,market,miniature})
const islands=streetAtlas({...common,shelf,roads})
const series=streetSeries({...common,folio,shelf,guide,market,branch})
const volume=streetVolume({...common,shelf,guide,market})
const garden=streetGarden({...common,shelf,guide,market})
const wishes=streetWish({...common,branch,shelf,market,buddy,homeStudio,garden,series})
const postRide=streetPostRide({...common,shelf,guide,market})
const drive=streetDrive({...common,shelf,guide,market,social})
const sail=streetSail({...common,shelf,guide,market,social})
const retail=streetRetail({...common,shelf,guide,market,rooms})
const clinic=streetClinic({...common,shelf,guide,market})
const stockroom=streetStockroom({...common,shelf,market,guide})
const tryOn=streetTryOn({...common,shelf,guide,market})
const facade=streetFacade({...common,shelf,market,branch,guide,tryOn})
const train=streetTrain({...common,shelf,market})
const cityStudio=streetCityStudio({...common,shelf,market,branch})
const park=streetPark({...common,shelf,market,branch})
const flight=streetFlight({...common,shelf,market})
const factory=streetFactory({...common,shelf,guide,market})
const portal=streetPortal({...common,shelf,guide})
const product=streetProduct({...common,portal,factory,clinic,gift,stockroom,tryOn})
const relay=streetRelay({...common,shelf,guide,market,social})
const camera=streetCameraUI({...common,studioPhoto})
const island=window.streetIsland?.({...common,earn:work=>{stamp('island');return shelf.saveWork(work)},exit:()=>{game.stop();game.select(null)},openPrize:w=>shelf.showcase(w,folio)})
function goIsland(){if(common.blocked()||!island)return;hide();game.stop();island.enter()}
passport=streetPassport({...common,shelf,market,guide,rooms})
discovery=streetDiscovery({...common,passport})
function folio(i){passport.open(i)}
function rememberSelected(){
 const {doc,key}=selected
 if(shelf.saveWork({...doc,source:at.name}))shelf.showcase(shelf.get(doc.revision),()=>inspect(lots[key]))
}
const calls={
 ...expedition.calls,...discovery.calls,...facade.calls,...factory.calls,...flight.calls,...park.calls,...train.calls,...portal.calls,...cityStudio.calls,streetShadow:()=>shelf.showcase(StreetSilhouette.build(lots,at.name),()=>atlas()),...tryOn.calls,...product.calls,...retail.calls,giftBox:()=>gift.open(null,()=>folio(3)),clinicDemo:()=>clinic.demo(()=>folio(3)),...album.calls,...buddy.calls,...outing.calls,...cobuild.calls,...tower.calls,...series.calls,...wishes.calls,...postRide.calls,...garden.calls,...volume.calls,...drive.calls,...sail.calls, ...stockroom.calls,...relay.calls,...camera.calls,...passport.calls,...shelf.calls,...fair?.calls,...studio?.calls,...studioPhoto.calls,...expo.calls,...market?.calls,...social?.calls,folio,island:goIsland,
 inspectGuide:()=>{const {key,doc}=selected;guide(doc,()=>inspect(lots[key]))},
 ridePark:()=>park.visit(lots[selected.key])||notice('作品刚被改动，请查看新版。'),playBoard:()=>postRide.visit(lots[selected.key],()=>inspect(lots[selected.key]))||notice('这份图纸已更新。'),liveHome:()=>homeStudio.visit(lots[selected.key])||notice('屋子已经改建，可以使用微缩探险。'),inspectMicro:()=>miniature.enter(lots[selected.key]),inspectCobuild:()=>cobuild.from(lots[selected.key]),inspectRelay:()=>relay.start(selected),inspectSave:rememberSelected,inspectShare:()=>social.share({...selected.doc,key:selected.key,version:selected.version}),inspectBag:()=>market.add(selected),
 ...aid.calls,...kitRoom.calls,...rooms.calls,...roads.calls,...islands.calls,...miniature.calls,...homeStudio.calls,door:()=>portal.visit(game.near())||park.visit(game.near())||postRide.visit(game.near())||homeStudio.visit(game.near())||rooms.calls.door(),
 mission,carry:c=>carry(+c),deliver,'find-flowers':()=>{hide();game.teleport(lots[player.carry?0:1]);mission()},
 close:hide,invite,copy:copyInvite,help:()=>discovery.open(),controls,orders,person:customize,map:()=>atlas(),mini:()=>atlas(),new:()=>atlas(true),select:shortcut,view:shortcut,
 moreTools:()=>{const simple=document.body.classList.toggle('simple-ui');document.body.classList.toggle('advanced-ui',!simple);const b=$('#moreTools');if(b){b.setAttribute('aria-expanded',String(!simple));b.title=simple?'显示更多工具':'收起更多工具';b.querySelector('span').textContent=simple?'更多':'收起'}},
 reset:()=>game.reset(),overview:()=>rooms.overview(),bird:()=>{hide();game.overview()},connect:async()=>{hide();if(await connect())invite()},
 go:()=>{hide();game.teleport(lots[selected.key])},build:i=>start(lots[i]),see:i=>inspect(lots[i]),finish,
 part:id=>{partId=id;turn=0;tool='add';if(!B.ids(id,color).length)color=B.swatches.find(c=>B.ids(id,c).length);trayDraw()},
 type:c=>{category=c;trayDraw();$('.pad .grid').scrollLeft=0},color:n=>{color=+n;if(tool==='erase')tool='add';trayDraw()},
 turn:()=>{turn=1-turn;tool='add';trayDraw()},paint:()=>{tool=tool==='paint'?'add':'paint';if(tool==='add'&&!B.ids(partId,color).length)color=4;trayDraw()},
 erase:()=>{tool=tool==='erase'?'add':'erase';trayDraw()},undo:()=>stepBack(),redo:()=>stepBack(true),
 design:i=>replace(blueprints()[i]),replace:doReplace,stage,drawPanel:drawPanel.open,previewCover,useCover,clear:()=>replace({name:'我的新地块',parts:Shops.blank()}),
 import:()=>$('#import').click(),export:()=>download(model(editing),editing.name),backup:()=>download(model({...editing,...deferred}),'本地草稿'),
 rename:()=>{show('给模组起名','<input aria-label="模组名字" id="name" maxlength="24" value="'+esc(editing.name)+'">',btn('save-name','保存','check','primary'));$('#name').select()},
 'save-name':()=>{let name=text($('#name').value,24);if(!name)return notice('请填写模组名字');hide();saveEdit({...editing,name})},
 manual:()=>print(selected.doc),json:()=>download(selected.doc,selected.doc.name),
 retry:()=>inspect(lots[selected.key]),back:()=>inspect(lots[selected.key]),checkout:confirmOrder,less:()=>adjust(quantity-1),more:()=>adjust(quantity+1),send:submit,
 lookup:id=>lookup(records.find(o=>o.order_id===id)),receipt:id=>download(records.find(o=>o.order_id===id),id)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 const [act,k]=(b.dataset.do||b.id).split(':')
 if(placing)return
 if((busy||online==='joining')&&!['help','close'].includes(act))return notice('正在同步，请稍候')
 if(Object.hasOwn(calls,act))calls[act](k)
})
const movement=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight']
window.addEventListener('keydown',e=>{
 if(document.body.classList.contains('island-open')||document.body.classList.contains('expo-open')||document.body.classList.contains('relay-open')||document.body.classList.contains('sail-open')||document.body.classList.contains('drive-open'))return
 if(camera.active)return camera.key(e)
 if(pop.open){
  if(e.key==='Enter'&&!e.isComposing&&!busy&&e.target.matches('#wish,#coordX,#coordZ')){e.preventDefault();e.target.id==='wish'?roads.calls.dream():roads.calls.goCoord();return}
  if(e.key==='Enter'&&e.target.id==='name')calls['save-name']()
  return
 }
 if(e.altKey)return
 const ctrl=e.metaKey||e.ctrlKey
 if(ctrl&&e.code==='KeyZ'&&editing){e.preventDefault();stepBack(e.shiftKey);return}
 if(ctrl)return
 if(movement.includes(e.code)&&!editing){game.key(e.code,true);e.preventDefault();return}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)game.jump();return}
 if(e.repeat||busy||online==='joining')return
 if(rooms.key){
  if(e.code==='KeyC'||(e.code==='Escape'&&game.view!=='table'))return rooms.changeLens()
  if(e.code==='KeyN'&&!rooms.editing){e.preventDefault();return rooms.touch('note')}
  if(e.code==='KeyL'&&!rooms.editing)return rooms.touch('lamp')
  if(e.code==='Escape'&&rooms.editing)return rooms.cancelRoom()
  if(e.code==='KeyR'||e.code==='Escape')return rooms.exit()
  if(e.code==='KeyB'&&!rooms.editing)rooms.plan()
  if(e.code==='KeyV')rooms.overview()
  if(e.code==='KeyF')game.reset()
  if(e.code==='KeyE')rooms.getStar()
  return
 }
 if(e.code==='Slash'&&!editing){e.preventDefault();return discovery.open(true)}
 if(e.code==='KeyI'&&!editing)return homeStudio.open()
 if(e.code==='KeyX'&&!editing)return miniature.near()
 if(e.code==='KeyL'&&!editing)return outing.open()
 if(e.code==='KeyU'&&!editing)return series.open()
 if(e.code==='KeyJ'&&!editing)return garden.open()
 if(e.code==='KeyP'&&!editing)return buddy.open()
 if(e.code==='KeyC'&&!editing)return camera.open()
 if(e.code==='KeyH'&&editing)return drawPanel.open()
 if(e.code==='KeyY'&&!editing)return studio?.open()
 if(e.code==='KeyT'&&!editing)return fair?.open()
 if(e.code==='KeyQ'&&!editing){e.preventDefault();return folio()}
 if(e.code==='KeyK'&&!editing){e.preventDefault();return kitRoom.open()}
 if(e.code==='KeyN'&&!editing)return train.open()
 if(e.code==='KeyZ'&&!editing)return flight.open()
 if(e.code==='KeyM'&&!editing)return islands.open()
 if(e.code==='KeyG'){e.preventDefault();return editing?aid.open():cityStudio.open()}
 if(e.code==='KeyR'&&!editing&&!$('#door').hidden)return calls.door()
 if(e.code==='KeyR'&&editing)calls.turn()
 if(e.code==='KeyB'&&!editing)atlas(true)
 if(e.code==='KeyV')game.overview()
 if(e.code==='KeyF')game.reset()
 if(e.code==='KeyE')shortcut()
 if(e.code==='Escape'&&editing)finish()
})
window.addEventListener('keyup',e=>game.key(e.code,false))
window.addEventListener('blur',game.stop)
$('#jump').onpointerdown=()=>game.jump()
const stick=$('#stick')
function steer(e){
 const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
 const m=Math.max(Math.hypot(x,z),.32*r.width),u=x/m,v=z/m
 stick.firstChild.style.transform='translate('+u*32+'px,'+v*32+'px)';game.axis(u,v)
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
stick.onlostpointercapture=()=>{game.axis(0,0);stick.firstChild.style.transform=''}
function openVisit(){
 if(/^[0-7]$/.test(visitKey)){
  const params=new URLSearchParams(location.search)
  rooms.enter(visitKey,params.get('sky'))
  if(params.get('view')==='eyes')rooms.changeLens('eyes')
 }
}
async function init(){
 const dest=W.region(initialAt.x,initialAt.z)
 if(API.available){
  const ok=await connect(API.invite(),dest,true)
  if(!ok&&API.invite())return
  if(!ok&&!dest.home)relocate(dest,null,0,true)
 }else relocate(dest,null,0,true)
 openVisit()
 if(!rooms.key&&query.get('coach')==='1'){kitRoom.open();kitRoom.launch(true)}
 else if(!rooms.key&&query.get('kit')==='1')kitRoom.open(query.has('edition')?Number(query.get('edition')):undefined)
 else if(!rooms.key&&query.get('ai')==='1')roads.forge()
 else if(!rooms.key&&query.get('play')==='portal')portal.open(null,Math.max(0,['','scan','game'].indexOf(query.get('mode'))))
 else if(!rooms.key&&query.get('play')==='person')customize()
 else if(!rooms.key&&query.get('play')==='invite')invite()
 else if(!rooms.key&&query.get('play')==='build')atlas(true)
 else if(!rooms.key&&query.get('play')==='map')atlas()
 else if(!rooms.key&&query.get('play')==='little')calls.streetShadow()
 else if(!rooms.key&&query.get('play')==='start'){
  const trail=query.get('path')
  if(/^[0-3]$/.test(trail))discovery.calls.pathGo(+trail)
  else discovery.open()
 }
 else if(!rooms.key&&query.get('play')==='story')studio?.open()
 else if(!rooms.key&&query.get('play')==='expo')expo.open()
 else if(!rooms.key&&query.get('play')==='visitHome'){
  const l=lots[/^[0-7]$/.test(query.get('micro'))?+query.get('micro'):0]
  if(!homeStudio.visit(l,query.get('level')==='1'?1:0))notice('这间小屋更新过了，可以点建筑看看现在的样子。')
 }
 else if(!rooms.key&&query.get('play')==='mini')miniature.enter(lots[/^[0-7]$/.test(query.get('micro'))?+query.get('micro'):0])
 else if(!rooms.key&&query.get('play')==='train')train.open(null,query.get('party')==='1')
 else if(!rooms.key&&query.get('play')==='city')cityStudio.open()
 else if(!rooms.key&&query.get('play')==='park')park.open(query.has('ride')?+query.get('ride'):null,query.get('show'))
 else if(!rooms.key&&query.get('play')==='fly')flight.to(query.get('to'),query.get('cruise')==='1')
 else if(!rooms.key&&query.get('play')==='factory')factory.open()
 else if(!rooms.key&&query.get('play')==='facade')facade.open()
 else if(!rooms.key&&query.get('play')==='tryon')tryOn.open()
 else if(!rooms.key&&query.get('play')==='gift')gift.open(null,()=>folio(3))
 else if(!rooms.key&&query.get('play')==='postride')postRide.open(query.get('puzzle'))
 else if(!rooms.key&&query.get('play')==='wish')wishes.open()
 else if(!rooms.key&&query.get('play')==='home')homeStudio.open()
 else if(!rooms.key&&query.get('play')==='trunk')expedition.open()
 else if(!rooms.key&&query.get('play')==='atlas')islands.open()
 else if(!rooms.key&&query.get('play')==='meet')islands.open('meet')
 else if(!rooms.key&&query.get('play')==='cobuild')cobuild.open(query.get('desk'))
 else if(!rooms.key&&query.get('play')==='outing')outing.open()
 else if(!rooms.key&&query.get('play')==='tower')tower.open(query.get('tower'))
 else if(!rooms.key&&query.get('play')==='curate')series.curate()
 else if(!rooms.key&&query.get('play')==='series')series.open(query.get('collection'))
 else if(!rooms.key&&query.get('play')==='garden')garden.open()
 else if(!rooms.key&&query.get('play')==='volume')volume.open()
 else if(!rooms.key&&query.get('play')==='drive')drive.open()
 else if(!rooms.key&&query.get('play')==='sail')sail.open()
 else if(!rooms.key&&query.get('play')==='stores')retail.open()
 else if(!rooms.key&&query.get('play')==='clinic')clinic.demo(()=>folio(3))
 else if(!rooms.key&&query.get('play')==='album')album.open()
 else if(!rooms.key&&query.get('play')==='buddy')buddy.open()
 else if(!rooms.key&&query.get('play')==='market')market.open()
 else if(!rooms.key&&query.get('play')==='receipts')market.orders()
 else if(!rooms.key&&query.get('play')==='scan')stockroom.scan()
 else if(!rooms.key&&query.get('play')==='stockroom')stockroom.open()
 else if(!rooms.key&&query.get('play')==='relay')relay.open(query.get('table'))
 else if(!rooms.key&&query.get('play')==='camera')camera.open()
 else if(!rooms.key&&query.get('play')==='photo')studioPhoto.open()
 else if(!rooms.key&&query.get('play')==='fair')fair?.open()
 else if(!rooms.key&&query.get('play')==='folio')folio()
 else if(!rooms.key&&query.get('play')==='passport')passport.badges()
 else if(!rooms.key&&query.get('play')==='island')goIsland()
 else if(!rooms.key&&query.get('play')==='shelf')shelf.open()
 else if(!rooms.key&&query.get('play')==='guide')guide(lots[0],()=>inspect(lots[0]))
 else if(!rooms.key&&!query.has('play')&&!startParams.has('street'))discovery.welcome()
}
init().catch(e=>notice(e.message))
})()
