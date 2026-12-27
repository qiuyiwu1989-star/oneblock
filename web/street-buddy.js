'use strict'
// Companion proposals are temporary. A player can keep a local collection,
// take the current model outside, or make a separate regular rooftop module.
function streetBuddy({show,hide,btn,esc,game,player,read,store,cleanup,money,notice,shelf,kitRoom,stamp,blocked}){
 const $=q=>document.querySelector(q),C=BuddyCore,API=StreetAPI
 const examples=[
  '头顶嫩芽的薄荷绿小龙，穿水手服，在港口开旅店，楼上是画室',
  '喜欢排练的白色长耳兔，戴小花，家在剧院楼上',
  '冬天送信的企鹅，戴一顶红色针织帽，楼上有书房'
 ]
 const presets=[
  {species:'幼龙',fur:'薄荷绿',ink:'夜蓝',crown:'树芽',outfit:'水手服',shop:'旅店',floor:'画室',name:'青柠',story:'我给旅人留了一杯薄荷茶，也为昨夜的海浪画了一张像。'},
  {species:'长耳兔',fur:'奶白',ink:'珊瑚粉',crown:'小花',outfit:'爱心',shop:'剧院',floor:'排练室',name:'白桃',story:'今晚我坐在第二排，等你在舞台上变出一棵樱花树。'},
  {species:'企鹅',fur:'海军蓝',ink:'樱桃红',crown:'针织帽',outfit:'围巾',shop:'邮局',floor:'书房',name:'小雪',story:'我的邮包里藏着一片永远不会融化的雪花。'}
 ]
 const titles={species:'伙伴',pattern:'花纹',crown:'头饰',outfit:'衣服',shop:'店铺',floor:'楼上'}
 const book=()=>{
  const data=read('buddy-journal',{}),models=[]
  for(const r of Array.isArray(data?.models)?data.models.slice(0,24):[]){
   try{models.push(C.validate(r))}catch{}
  }
  const active=Number.isInteger(data?.active)&&models[data.active]?data.active:-1
  return {models,active}
 }
 const current=()=>{const b=book();return b.models[b.active]}
 const init=()=>({...C.initial,name:'金桔',story:'我在照相馆门口等你。来和我拍一张第一天的合影吧！'})
 let selected,last,lot,frame,view='pet',sequence=0,writer=false,thinking=false,draft='',note='',pins=new Set()
 let section='造型'
 const rotating=()=>crypto.getRandomValues(new Uint32Array(1))[0]
 function journal(){
  const {models,active}=book()
  show('伙伴小院','<p>这里有 '+models.length+' / 24 位店主。只有带出门的伙伴会跟在你身旁。可为同一个设计搭配不同的店面。</p>'+
    '<div class="bdJournal">'+models.map((m,i)=>btn('bdVisit:'+i,'<img alt="" src="'+game.preview(C.build(m).parts)+'"><b>'+esc(m.name)+'</b><small>'+(active===i?'同行中 · ':'')+m.species+'</small>')).join('')+
    btn('bdNew','<b>＋</b><small>新伙伴</small>')+'</div>',
    btn('buddy','回工坊','chevron-left')+(active>=0?btn('bdStay','让伙伴休息','moon'):'')+btn('bdNew','领养伙伴','spark','sun'),true)
 }
 function open(){
  if(blocked())return
  if(!selected)selected=current()||init()
  ++sequence
  thinking=false
  show('伙伴工坊','<div id="bdStage"><div id="bdWorld"><div id="bdView"><canvas></canvas></div><div class="bdFloat">'+btn('bdHistory','小院 '+book().models.length,'shelf')+btn('bdRotate','转身','rotate-3d')+'</div><div class="bdSwitch">'+btn('bdMode:pet','花园摆件')+btn('bdMode:roof','屋顶小店')+'</div></div>'+
   '<div id="bdEditor"><div class="bdFacts"></div><div class="bdName"><label><span>名字</span><input id="bdName" aria-label="伙伴名字" maxlength="8" value="'+esc(selected.name)+'"></label>'+btn('bdUndo','撤回','undo-2')+btn('bdRandom','随机','dice-5')+'</div>'+
   '<div class="bdAI"><div><input id="bdPrompt" aria-label="构思伙伴" maxlength="144" value="'+esc(draft)+'" placeholder="描述伙伴的样子和梦想的小店">'+btn('bdAI','构思','spark','coachGo','disabled')+'</div>'+
   '<div class="bdChips">'+['薄荷小龙','剧院小兔','送信企鹅'].map((name,index)=>btn('bdSample:'+index,name)).join('')+'</div><small id="bdMessage" role="status"></small></div>'+
   '<div id="bdOptions"></div><div id="bdSummary"></div></div></div>',
   btn('bdRegister','收录屋顶','boxes')+btn('bdWork','图纸与估价','shopping-bag')+btn('bdAdopt','一起出门','flag','sun'),true)
  $('#pop').classList.add('bdStudio')
  frame=kitViewer($('#bdView'))
  let rear=false
  $('[data-do=bdRotate]').onclick=()=>{rear=!rear;frame.setMode(rear?'rear':'front')}
  $('#bdName').onchange=e=>{selected.name=e.target.value.trim()||selected.name;selected=C.validate(selected);e.target.value=selected.name;update()}
  $('#bdPrompt').oninput=e=>{draft=e.target.value;status()}
  $('#bdPrompt').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&writer&&!thinking){e.preventDefault();ask()}}
  cleanup(()=>{frame.dispose();frame=null;sequence++;thinking=false})
  update()
  writer=false;status()
  const ref=sequence
  if(API.selfId)API.writer().then(v=>{if(ref===sequence){writer=!!v.ready;status()}}).catch(()=>{})
 }
 function status(){
  const q=$('[data-do=bdAI]')
  q.disabled=!writer||!draft.trim()||thinking
  q.innerHTML=thinking?'构思中…':writer?'AI 设计':'本机 AI'
  $('#bdMessage').textContent=thinking?'小砌正在本机设计，稍后检查拼法。':note||
    (writer?'用本机 Qwen3 改造当前伙伴，也可以直接搭配。':'试试三套灵感样板。文字设计需在已装模型的主机上使用。')
  $('#bdPrompt').disabled=thinking||!writer
  $('#bdPrompt').placeholder=writer?'例如，戴花的白色兔子，住在阁楼书房':'选择一套样板，或在下方改造'
  for(const n of document.querySelectorAll('#bdOptions button,#bdOptions select,.bdName :is(input,button),.bdChips button,.bdStudio .foot button'))n.disabled=thinking
  $('[data-do=bdUndo]').disabled=thinking||!last
 }
 function modify(next,why=''){
  const candidate=C.validate(next)
  C.build(candidate);C.rooftop(candidate)
  last=selected;selected=candidate
  note=why;update()
 }
 function update(){
  const a=selected
  $('#bdName').value=a.name
  const col=[['fur','毛色',C.shades],['ink','衣饰',C.inks]]
  const fields=section==='造型'?['species','pattern','outfit','crown']:['shop','floor']
  const selector=k=>'<label>'+titles[k]+'<select data-bd="'+k+'">'+C.enums[k].map(v=>'<option '+(v===a[k]?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
  $('#bdOptions').innerHTML='<div class="bdTabs">'+['造型','店铺'].map(v=>btn('bdSection:'+v,v+'搭配','','','aria-pressed="'+(v===section)+'"')).join('')+'</div>'+
   '<div class="bdFields">'+fields.map(selector).join('')+'</div>'+
   (section==='造型'?col.map(([k,title,c])=>'<div class="bdInk"><span>'+title+'</span>'+Object.keys(c).map((v,i)=>btn('bdInk:'+k+','+i,'','','','aria-label="'+title+v+'" title="'+v+'" aria-pressed="'+(a[k]===v)+'" style="background:'+LIB.e.colors[c[v]].hex+'"')).join('')+'</div>').join(''):'<p>店铺和二层沿用模块工坊的可拆结构。收录后，屋顶可以配到其他店面上。</p>')+
   '<div class="bdLocks"><small>下次保留</small>'+[['species','种类'],['fur','毛色'],['crown','头饰'],['shop','店铺']].map(([k,v])=>btn('bdPin:'+k,v,'','','aria-pressed="'+pins.has(k)+'"')).join('')+'</div>'
  for(const n of document.querySelectorAll('[data-bd]'))n.onchange=()=>modify({...a,[n.dataset.bd]:n.value})
  $('#bdSummary').innerHTML='<small>'+esc(a.story)+'</small>'
  lot=view==='pet'?C.build(a):C.rooftop(a)
  frame.update(view==='pet'?{ranges:[lot.parts],check:B.check(lot.parts)}:lot)
  for(const k of ['pet','roof'])$('[data-do="bdMode:'+k+'"]').setAttribute('aria-pressed',String(view===k))
  $('.bdFacts').innerHTML='<span>'+lot.parts.length+' 件　·　'+B.steps(lot.parts).length+' 步</span><span>演示估价 '+money(API.estimate(lot.parts).unit_cents)+'</span>'
  status()
 }
 function lock(next){return {...next,...Object.fromEntries([...pins].map(k=>[k,selected[k]]))}}
 async function ask(){
  if(!writer||!draft.trim()||thinking)return
  const id=sequence
  thinking=true;status()
  try{
   const {plan}=await API.buddy(draft,selected)
   if(id!==sequence)return
   modify(lock(plan),'本机 Qwen3 已提案 · 两种拼法均通过数字检查')
  }catch(e){if(id===sequence)note=e.message}
  finally{if(id===sequence){thinking=false;status()}}
 }
 function sample(i){
  draft=examples[i];$('#bdPrompt').value=draft
  modify(lock({...C.initial,...presets[i]}),'已套用灵感样板，名字、配色和店铺都可以再改。')
 }
 function adopt(){
  const b=book(),same=b.models.findIndex(x=>JSON.stringify(x)===JSON.stringify(selected))
  if(same<0&&b.models.length>=24)return notice('小院已住满。请去小院选一位伙伴，保存图纸后再腾出位置。')
  if(same<0)b.models.unshift(selected)
  b.active=Math.max(0,same)
  if(store('buddy-journal',b)){
   player.buddy=C.shape(selected)
   API.move(player);game.helper.celebrate(player.x);game.stop();hide();stamp('pet')
   notice(selected.name+'加入了散步 · 按 P 找伙伴，按 C 一起合影')
  }
 }
 function stay(){
  if(!store('buddy-journal',{...book(),active:-1}))return
  delete player.buddy;API.move({...player,buddy:null});hide();game.stop();notice('伙伴回小院休息了。')
 }
 function visit(i){
  const {models,active}=book(),m=models[i]
  if(!m)return journal()
  show(m.name,'<div class="peek"><img alt="" src="'+game.preview(C.build(m).parts)+'"></div><p>'+esc(m.story)+'</p><small>'+m.fur+' · '+m.species+'　/　'+m.shop+' · '+m.floor+'</small>',
   btn('bdForget:'+i,'移出小院','trash-2')+btn('bdEdit:'+i,'去工坊','pencil-ruler')+(+i===active?btn('bdStay','休息','moon'):btn('bdGo:'+i,'同行','flag','sun')))
 }
 let removing
 function forget(i){
  const m=book().models[i];if(!m)return journal()
  removing=JSON.stringify(m)
  show('移出「'+m.name+'」？','<p>只移除本机小院中的这位伙伴。已收藏的图纸、已开张的小店都会保留。</p>',
   btn('bdHistory','取消')+btn('bdKeep:'+i,'先存图纸','shelf')+btn('bdRemove:'+i,'确认移出','trash-2'))
 }
 function remove(i){
  const b=book()
  if(JSON.stringify(b.models[i])!==removing)return journal()
  b.models.splice(+i,1)
  const away=b.active===+i
  if(away)b.active=-1
  else if(b.active>+i)b.active--
  if(!store('buddy-journal',b))return
  if(away){delete player.buddy;API.move({...player,buddy:null});game.stop()}
  removing=null;journal()
 }
 function changeMode(k){view=k;section=view==='roof'?'店铺':'造型';update()}
 function register(){kitRoom.registerBuddy(C.rooftop(selected),selected.name)}
 const calls={buddy:()=>{if(current()&&!selected)selected=current();open()},bdRandom:()=>modify(lock(C.pick(rotating())),'已从本地配件中随机组合。'),
  bdGo:i=>{selected=book().models[i];if(selected)adopt()},bdEdit:i=>{selected=book().models[i];last=null;draft=note='';open()},bdHistory:journal,bdVisit:visit,
  bdAdopt:adopt,bdStay:stay,bdRemove:remove,bdForget:forget,bdKeep:i=>{if(shelf.saveWork(C.build(book().models[i])))notice('已收藏图纸。')},
  bdRegister:register,bdMode:changeMode,bdSection:k=>changeMode(k==='店铺'?'roof':'pet'),
  bdInk:v=>{const [k,i]=v.split(',');modify({...selected,[k]:C.enums[k][+i]})},
  bdPin:k=>{if(pins.has(k))pins.delete(k);else pins.add(k);update()},
  bdAI:ask,bdUndo:()=>{if(last)modify(last)},bdSample:sample,bdNew:()=>{note=draft='';pins.clear();last=null;view='pet';section='造型';selected=C.pick(rotating());open()},
  bdWork:()=>shelf.showcase({name:lot.name,source:'伙伴工坊',parts:lot.parts},()=>open())}
 return {open,calls,journal,
  space:a=>{const b=book();return b.models.length<24||b.models.some(m=>JSON.stringify(m)===JSON.stringify(C.validate(a)))},
  join:a=>{selected=C.validate(a);adopt()}
 }
}
