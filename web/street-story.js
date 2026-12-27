// The writer can propose a three-stop itinerary. Only player-confirmed data
// reaches the room, through the normal "first visit" path with no overwrites.
function streetStoryUI({stamp,show,hide,btn,esc,text,icon,read,store,game,where,travel,blocked,notice,shelf,rooms,lots,money,cleanup}){
 const S=StreetStory,W=StreetWorld,API=StreetAPI,$=s=>document.querySelector(s)
 const prompts=[
  '我想给爸爸造一条下雪的街，以前他总在码头等我放学。最后一站想有个看星星的露台。',
  '我们住在相隔六个小时的城市。造一条樱花小镇，让两只猫替我们送一封情书。',
  '森林里有座失物招领处，专门收集人们没做完的梦。我想找回童年那艘蓝纸船。'
 ]
 const routeNames=['西门','街心','东门']
 const regionKey=()=> 'story-routes:'+(API.worldId||'offline')
 const history=()=>read(regionKey(),[])
 const seenKey=()=> 'story-letters:'+(API.roomId||where().id)
 const earned=()=>read(seenKey(),[])
 const address=()=>where().story
 let designer=null,locked=new Set(),draft='',style='',source='',pending=false,generation=0,noteId=-1
 let ready=false,profile=''
 const tone=c=>'style="--storyTint:'+W.hues[S.styles.indexOf(c)]+'"'
 const indexKey=()=>S.slots.indexOf(Number(rooms.key))
 function arrive(){
  ready=false;const key=profile=String(API.roomId||'')
  if(API.selfId)API.writer().then(s=>{if(key===profile)ready=!!s.ready}).catch(()=>{})
  const run=$('#storyRun'),plan=address()
  run.hidden=!plan;$('#insideLetter').hidden=true
  if(plan){
   const log=history().filter(p=>p.id!==where().id)
   log.unshift({name:plan.name,id:where().id,style:plan.style,opening:plan.opening})
   store(regionKey(),log.slice(0,60));runLabel()
  }
 }
 function runLabel(){
  const n=earned().length
  $('#storyRun').innerHTML=icon('book-open')+'寻信手账　'+n+' / 3'
 }
 function tick(){
  const el=$('#insideLetter'),key=rooms.key
  const i=key!==''?indexKey():-1
  el.hidden=i<0||!address()||rooms.editing||game.view==='window'
  if(!el.hidden&&noteId!==i){noteId=i;el.innerHTML=icon('mail')+'读便笺 '+(i+1)}
 }
 function quick(wish,prior){
  const wishSpec=W.parseWish(wish),n=S.mix(wish),n2=n%3
  const kind=wishSpec.form??[3,1,2][n2]
  const v=wishSpec.style??(wish.includes('下雪')?4:where().style)
  const trail=[
   ['消失的蓝船','岸边多出一只蓝纸船，里面画着三扇门。','我把纸船放在水里那天，潮水把它送回了过来的方向。','船底写着一个日子，正是我离开这里的那年。','原来，是小时候的我寄来的。他说总有一天，我们会造出自己的街。'],
   ['时差邮路','有一封信迟到了整整一天，却没有邮票。','我一直在等天亮。你那边的傍晚刚好是我的早晨。','昨天的日落被装进了信封，拆开后，桌上正好有两杯热茶。','你终于找到了它。那封信没有寄出，因为我就在下一扇门后。'],
   ['遗梦巷','镇上的人醒来后，发现梦都少了最后一页。','我只记得一棵会走的树。它走过的地方，都留下了一截铅笔。','铅笔在窗台上自己滚动，一不小心画出了半座小镇。','我拿起来，画完了另一半。原来最后一页要留给醒来的人。']
  ][n2]
  const p=prior?structuredClone(prior):{name:S.styles[v]+trail[0],opening:trail[1],scenes:[(kind+2)%5,kind,(kind+4)%5].map((f,i)=>({
   name:['听风','弥光','归帆'][i]+S.forms[f],form:S.forms[f],levels:[1,2,2][i],roof:S.roofs[(i+n2)%3],accent:S.accents[(i+n2*2)%6],letter:trail[i+2]
  }))}
  p.style=style||S.styles[wishSpec.style]||p.style||S.styles[v]
  const i=/第一|西边/.test(wish)?0:/第三|最后|东边/.test(wish)?2:1
  const s=p.scenes[i]
  if(wishSpec.form!=null){s.form=S.forms[wishSpec.form];s.name=['听风','弥光','归帆'][i]+s.form}
  if(wishSpec.roof!=null)s.roof=S.roofs[wishSpec.roof]
  if(wishSpec.accent!=null)s.accent=S.accents[wishSpec.accent]
  if(wishSpec.levels)s.levels=wishSpec.levels
  return S.validate(p)
 }
 const opts=(list,selected)=>list.map(v=>'<option '+(v===selected?'selected':'')+'>'+esc(v)+'</option>').join('')
 function styleChoice(){
  return '<label>锁定街景<select id="styStyle"><option value="">自由选择</option>'+opts(S.styles,style)+'</select></label>'
 }
 const status=()=>ready?'本机 Qwen3-4B':'本机快速设计'
 function intro(){
  const sample=lots.filter(l=>l.parts.length>1).slice(0,3)
  return '<div class="styIntro"><div><small>小砌的造物室</small><h2>如果这段回忆是一条街</h2><span>三间小店，三张便笺，一份可以拼回家的纪念品。</span></div><div>'+sample.map(l=>'<img src="'+game.preview(l.parts)+'" alt="">').join('')+'</div></div>'
 }
 function open(){
  if(blocked())return
  if(designer)return preview()
  show('AI 故事街',intro()+
   '<div class="styLine"><label for="styWish">这条街想送给谁？</label><small class="styLocal">'+status()+'</small></div>'+
   '<textarea id="styWish" maxlength="220" rows="3" placeholder="写一句愿望、一个场景，或一段两个人的回忆。">'+esc(draft)+'</textarea>'+
   '<div class="styExamples">'+['在码头等我的人','两只猫的情书','梦的失物招领处'].map((name,i)=>btn('storyPrompt:'+i,name,'','small')).join('')+'</div>'+
   '<div class="styChoice">'+styleChoice()+'<p id="styPrivacy">'+privacy()+'</p></div>',
   btn('stories','故事地图','map')+btn('storyQuick','快速设计','boxes')+btn('storyWrite',ready?'请小砌构思':'本机生成','spark','sun',ready?'':'hidden'),true)
  bindDraft()
  if(API.selfId&&!ready){
   const input=$('#styWish')
   API.writer().then(v=>{
    if(input?.isConnected&&v.ready){
     ready=true;$('.styLocal').textContent=status();$('#styPrivacy').textContent=privacy()
     const b=$('[data-do=storyWrite]');b.hidden=false;b.innerHTML=icon('spark')+'请小砌构思'
    }
   }).catch(()=>{})
  }
 }
 function privacy(){
  return ready?'语言模型只在这台电脑上运行。确认以后，街名、三张便笺和建筑向同一世界的伙伴公开。原始愿望不随街区保存。':'快速设计按关键词和本地故事模板组合。启动安装了模型的本机共建服务，可请小砌自由写作。'
 }
 function bindDraft(){
  $('#styWish').oninput=e=>{draft=e.target.value}
  $('#styStyle').onchange=e=>{style=e.target.value}
 }
 function pendingUI(){
  const id=++generation
  show('小砌正在构思','<div class="styThinking"><div>'+icon('boxes')+'</div><h2 id="styPhase">在读你的愿望…</h2><p>本机 Qwen3-4B　·　首次加载需要一点时间</p><p class="styDraft">'+esc(draft)+'</p></div>',
   btn('storyStop','回到草图','chevron-left'))
  const steps=['在找街道的主色…','在给三间小店取名…','在写藏在店里的便笺…','还在构思，稍后会检查积木拼法…']
  let i=0
  const t=setInterval(()=>{if($('#styPhase')&&i<steps.length)$('#styPhase').textContent=steps[i++]},3100)
  cleanup(()=>{generation++;clearInterval(t)})
  return id
 }
 function constraints(p,wish){
  if(style)p.style=style
  else{
   const hard=[/选海湾|海湾街|海滨|海岛|大海边/,/樱花|樱树|樱雨/,/森林|森野|树屋/,/秋天|秋日|金秋|枫叶/,/下雪|雪原|暴雪|大雪|白雪|雪地/,/星夜|银河|星空街/].map((re,i)=>re.test(wish)?i:-1).filter(i=>i>=0)
   if(hard.length===1&&!/不要|不想要|别用/.test(wish))p.style=S.styles[hard[0]]
  }
  // Ordinals and explicit geometry beat optional model choices.
  for(const fragment of wish.split(/[。，、；,.！？\n]/)){
   const pos=/第一[间家站栋个座]|西门/.test(fragment)?0:/第二[间家站栋个座]|中间那|街心/.test(fragment)?1:/第三[间家站栋个座]|最后一[站间家栋座]|东门/.test(fragment)?2:-1
   if(pos<0||/不要|不想要|别用|不再|保留原/.test(fragment))continue
   const wanted=W.parseWish(fragment),target=p.scenes[pos]
   if(wanted.levels)target.levels=wanted.levels
   if(wanted.roof!=null)target.roof=S.roofs[wanted.roof]
   if(wanted.accent!=null)target.accent=S.accents[wanted.accent]
   if(wanted.form!=null&&/咖啡|茶室|书屋|书房|书店|灯塔|花房|花店|旅舍|旅店/.test(fragment))target.form=S.forms[wanted.form]
  }
  if(designer){
   for(const i of locked)p.scenes[i]=designer.plan.scenes[i]
   if(locked.size)p.style=designer.plan.style
  }
  return S.validate(p)
 }
 async function generate(llm){
  if(pending)return notice('上一份构思还在结束中，请稍后重试。')
  draft=text($('#styWish')?.value||draft,220)
  if(!draft)return notice('写一句创作愿望，或选一个故事起点。')
  const original=draft
  pending=true
  const id=llm?pendingUI():0
  try{
   const reply=llm?await API.writer(original,designer?.plan):null
   if(llm&&generation!==id)return
   const plan=constraints(reply?.plan||quick(original,designer?.plan),original)
   designer=S.build(plan);source=llm?'本机 Qwen3-4B':'本机故事模板';draft=''
   preview()
  }catch(e){
   if(!llm||generation===id){open();notice(e.message)}
  }finally{pending=false}
 }
 function preview(){
  const {plan,shops,region}=designer
  const n=shops.reduce((a,s)=>a+s.parts.length,0)
  const sum=shops.reduce((a,s)=>a+API.estimate(s.parts).unit_cents,0)
  show('小砌的街景草图','<div id="storyPreview" '+tone(plan.style)+'><div class="styLine"><div><h2>'+esc(plan.name)+'</h2><small>'+esc(source)+' · '+plan.style+'街景</small></div>'+btn('storyName','改街名','pencil-ruler','small')+'</div>'+
   '<p>'+esc(plan.opening)+'</p><div class="styShops">'+shops.map((s,i)=>{
    const p=plan.scenes[i]
    return '<div>'+btn('storyShop:'+i,'<img alt="" src="'+game.preview(s.parts)+'"><b>'+esc(s.name)+'</b><small>'+p.form+'　'+p.levels+' 层 · '+p.roof+'</small><span>'+s.parts.length+' 件 · 改设计</span>','','styCard')+
    btn('storyLock:'+i,locked.has(i)?'已锁定':'锁这间',locked.has(i)?'check':'','styLock'+(locked.has(i)?' on':''),'aria-pressed="'+locked.has(i)+'"')+'</div>'
   }).join('')+'</div><div class="styLine"><small>三间主店共 '+n+' 件 · 单套演示价合计 '+money(sum)+'</small>'+btn('storyRead','预读便笺','mail','small')+'</div>'+
   '<div class="styPrompt"><textarea id="styWish" maxlength="220" rows="2" placeholder="想改哪一处？比如，把第二间改为两层的书屋。">'+esc(draft)+'</textarea>'+styleChoice()+btn(ready?'storyWrite':'storyQuick','再设计','spark','primary')+'</div>'+
   '<p class="styHelp">'+(locked.size?'锁定保留这间的拼法、便笺和整街配色。':'点店铺改细节。')+'进入后，同一世界的伙伴能看到店名、图纸和便笺。原街区会保留。</p></div>',
   btn('storyRestart','换个故事','rotate-ccw')+btn('storyGo','进入这条街','arrow-right','sun'),true)
  bindDraft()
  if(locked.size){$('#styStyle').value=plan.style;$('#styStyle').disabled=true}
 }
 function name(){
  const p=designer.plan
  show('街名和开场白','<div class="styEdit"><label>街名<input id="styName" maxlength="14" value="'+esc(p.name)+'"></label><label>开场白<textarea id="styIntro" maxlength="64" rows="3">'+esc(p.opening)+'</textarea></label></div>',btn('storyBack','返回')+btn('storySaveName','应用','check','primary'))
 }
 function updateMeta(){
  try{
   designer=S.build({...designer.plan,name:$('#styName').value,opening:$('#styIntro').value})
   preview()
  }catch(e){notice(e.message)}
 }
 function shop(i){
  const {plan,shops}=designer,s=plan.scenes[i]
  show(routeNames[i]+' · 设计小店','<div class="styEdit"><div class="styLine"><img id="styPic" alt="小店" src="'+game.preview(shops[i].parts)+'"><div><label>店名<input id="styName" maxlength="12" value="'+esc(s.name)+'"></label><p id="styBill"></p></div></div>'+
   '<div class="styControls">'+[['用途','form',S.forms],['层数','levels',[1,2,3]],['屋顶','roof',S.roofs],['点缀','accent',S.accents]].map(([name,key,list])=>'<label>'+name+'<select id="sty'+key+'">'+opts(list,s[key])+'</select></label>').join('')+'</div>'+
   '<label>藏在小店里的便笺<textarea maxlength="86" rows="3" id="styLetter">'+esc(s.letter)+'</textarea></label></div>',
   btn('storyBack','返回')+btn('storyWork:'+i,'看图纸','shelf')+btn('storyCommit','应用','check','sun'))
  function value(){
   const plan=structuredClone(designer.plan)
   plan.scenes[i]={name:$('#styName').value,form:$('#styform').value,levels:+$('#stylevels').value,roof:$('#styroof').value,accent:$('#styaccent').value,letter:$('#styLetter').value}
   return S.validate(plan)
  }
  function render(){
   try{
    const w=S.plot(value(),i)
    $('#styPic').src=game.preview(w.parts)
    $('#styBill').textContent=w.parts.length+' 件　·　估价 '+money(API.estimate(w.parts).unit_cents)
   }catch(err){$('#styBill').textContent=err.message}
  }
  $('.styEdit').onchange=render
  $('[data-do=storyCommit]').onclick=()=>{
   try{designer=S.build(value());preview()}catch(e){notice(e.message)}
  }
  $('[data-do^=storyWork]').onclick=()=>{
   try{const plan=value();shelf.showcase({...S.plot(plan,i),source:'故事街草图'},()=>shop(i))}
   catch(e){notice(e.message)}
  }
  render()
 }
 function readLetters(){
  const p=designer.plan
  show('三张便笺','<div class="styPaper">'+p.scenes.map((s,i)=>'<div><small>'+routeNames[i]+' · '+esc(s.name)+'</small><p>'+esc(s.letter)+'</p>'+btn('storyShop:'+i,'改写','brush','small')+'</div>').join('')+'</div>',btn('storyBack','回到草图','chevron-left','primary'))
 }
 function list(){
  const log=history()
  show('故事地图',
   (address()?btn('storyRun','继续「'+esc(address().name)+'」的寻信旅程','mail','fill'):'')+
   (log.length?'<p>当前世界最近到过的故事街。可从坐标重访，也可以邀请亲友一起来读信。</p>'+log.map(d=>'<div class="line"><div><b>'+esc(d.name)+'</b><p>'+esc(d.opening)+'</p><small>'+esc(d.style)+' · '+esc(d.id)+'</small></div>'+btn('to:'+d.id,'前往','map-pin','small')+'</div>').join(''):'<p class="note">还没有到过故事街。写下一个念头，小砌会把它变成三间能进屋寻信的小店。</p>'),btn('folio','回手册','chevron-left')+btn('storyStudio','AI 故事街','spark','sun'))
 }
 async function go(){
  if(!designer||blocked())return
  const target=designer
  if(where().id!==target.region.id&&!await travel(target.region,0,target))return
  if(address()){designer=null;locked.clear();draft='';style='';journal()}
 }
 function journal(){
  const a=address();if(!a)return list()
  const seen=earned()
  show(a.name+' · 寻信手账','<section id="styLog"><p class="styQuotation">'+esc(a.opening)+'</p><p>到三件作品的故事空间找便笺，进去后点「读便笺」。读完三封信，领取用街心三件作品的轮廓和配色做成的掌心街景。</p>'+
   a.scenes.map((s,i)=>{
    const lot=lots[S.slots[i]]
    return '<div class="line"><img alt="" src="'+game.preview(lot.parts)+'"><div class="grow"><small>'+routeNames[i]+'　·　'+(seen.includes(i)?'已读':'未读')+'</small><h3>'+esc(lot.name)+'</h3></div>'+
    (seen.includes(i)?btn('readLetter:'+i,'重读','mail','small'):btn('findLetter:'+i,'进入','door','small primary'))+'</div>'
   }).join('')+'</section>',btn('stories','故事地图','map')+(seen.length===3?btn('pocket','领掌心街景','package-open','sun'):btn('close','自己走过去','chevron-right','primary')))
 }
 function visit(i){
  const lot=lots[S.slots[i]]
  if(!lot)return
  if(lot.parts.length===1)return notice('这块地被清空了。给它搭一间新店就能继续。')
  if(rooms.key!=='')rooms.exit()
  game.teleport(lot);rooms.enter(lot.key)
 }
 function letter(i){
  if(!address())return
  const log=earned()
  if(!log.includes(i)){
   if(!rooms.key||indexKey()!==i)return journal()
   log.push(i)
   if(!store(seenKey(),log))return
   if(log.length===3)stamp?.('route')
   runLabel()
  }
  const p=address(),s=p.scenes[i]
  const next=p.scenes.findIndex((v,k)=>!log.includes(k))
  show('第 '+(i+1)+' 张便笺','<div class="styPaper"><div><small>'+esc(p.name)+' / '+esc(s.name)+'</small><p>'+esc(s.letter)+'</p><span>集齐进度　'+log.length+' / 3</span></div></div>',
   btn('close',rooms.key?'留在店里':'回到街上','chevron-left')+(next<0?btn('pocket','取纪念品','package-open','sun'):btn('findLetter:'+next,'下一间','door','primary')))
 }
 function prize(){
  if(earned().length<3||!address())return journal()
  const item=StreetSilhouette.build(lots,address().name)
  if(!shelf.saveWork(item))return
  if(rooms.key)rooms.exit()
  game.helper.celebrate(game.near().cx)
  shelf.showcase(item,journal)
 }
 const calls={
  storyStudio:open,stories:list,storyRun:journal,storyStop:open,storyRead:readLetters,
  storyWrite:()=>generate(true),storyQuick:()=>generate(false),storyPrompt:i=>{draft=prompts[+i];$('#styWish').value=draft},
  storyShop:k=>shop(+k),storyName:name,storySaveName:updateMeta,storyBack:preview,storyGo:go,
  storyRestart:()=>{designer=null;draft='';style='';locked.clear();open()},
  storyLock:i=>{if(locked.has(+i))locked.delete(+i);else locked.add(+i);preview()},
  findLetter:i=>visit(+i),readLetter:i=>letter(+i),insideLetter:()=>letter(indexKey()),pocket:prize
 }
 return {calls,arrive,open,tick}
}
