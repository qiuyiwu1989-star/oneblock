'use strict'
// An edition is a frozen set of bricks once it reaches a lot. Personal
// components are explicit opt-ins kept in the local browser, never executable.
function streetKitRoom({show,hide,esc,text,btn,notice,plant,read,store,download,print,lots,blocked,cleanup,style,viewWork,follow,money}){
 const K=StreetKits,$=s=>document.querySelector(s)
 let keys=K.defaults(),kit,viewer,mode='front',pick,source
 let saved=read('my-modules-v1',[])
 if(!Array.isArray(saved))saved=[]
 for(const v of saved){
  try{K.add(K.candidate(v.parts,v.i,text(v.name,12)).spec)}catch{}
 }
 const original=K.reference()
 const editions=[
  ['时光照相馆',original.keys],
  ['鲸歌音乐厅',['tide-theatre@1','whale-studio@1','blue-whale@1']],
  ['云帆旅店',['pilot-inn@1','chart-room@1','airship@1']],
  ['潮汐嘉年华',['tide-theatre@1','chart-room@1','sky-wheel@1']]
 ]
 const modeNames={front:'正面',rear:'背面',split:'拆层',compare:'并排'}
 const labels={front:matchMedia('(pointer:coarse)').matches?'拖动旋转，点下方切换视角':'拖动旋转，滚轮缩放',rear:'开放背面 · 查看店内陈设',split:'由下至上 · 店铺、二层、屋顶',compare:'晨光咖啡与晚风书局 · 街景试摆'}
 const allowed=()=>kit.check.ok&&!kit.check.warnings.length
 const previous=[]
 const coach=workshopCoach({btn,esc,read,store,style,showDraft:m=>viewer.update(m),restore:()=>open(),
  commit:proposal=>{
   const accepted=K.build(proposal.keys)
   if(accepted.revision!==proposal.revision||!accepted.check.ok||accepted.check.warnings.length){notice('模块有变化，请重新试搭');return false}
   previous.push(keys.slice());if(previous.length>20)previous.shift()
   keys=accepted.keys.slice();open();return true
  }})
 function open(preset){
  if(editions[preset]&&Number.isInteger(preset))keys=editions[preset][1].slice()
  if(blocked())return
  show('街景系列　·　模块工坊',
   '<div class="kitGrid"><div class="kitStage"><div id="kit3d"><canvas></canvas></div><div id="kitHint"></div><div class="kitModes">'+
   Object.keys(modeNames).map(m=>btn('kitMode:'+m,modeNames[m])).join('')+
   '</div></div><div id="kitSide"></div></div>',
   btn('kitWork','图纸与备料','shelf')+btn('kitFollow','3D 跟拼','boxes')+btn('kitChoose','放到街上','map-pin','sun'),true)
  $('#pop').classList.add('kitRoom')
  viewer=kitViewer($('#kit3d'))
  cleanup(()=>{coach.reset();viewer.dispose();viewer=null})
  redraw()
  if(mode!=='front')viewer.setMode(mode)
  tabs()
 }
 function redraw(){
  kit=K.build(keys)
  viewer.update(kit)
  const {check,modules}=kit,upgrade=K.extension(original,kit)
  $('#kitSide').innerHTML='<div class="kitCaption"><span>'+K.slots.reduce((n,k)=>n*K.list(k).length,1)+' 种搭配 · 演示估价 '+money(StreetAPI.estimate(kit.parts).unit_cents)+'</span><small>REV　'+kit.revision+'</small></div>'+
   '<div class="kitExamples"><label>精选<select id="kitEdition" aria-label="切换精选套装"><option disabled value="-1">自由搭配</option>'+editions.map(([label],i)=>'<option value="'+i+'">'+label+'</option>').join('')+'</select></label>'+btn('kitRandom','换一套','rotate-cw','small')+'</div>'+
   '<div class="split kitTitle"><h1>'+esc(kit.name)+'</h1>'+btn('kitCoach','小砌帮我改','spark','coachGo')+'</div><p>'+esc(modules[2].story)+'</p>'+
   '<div class="kitFacts">'+[[check.count,'件积木'],[check.sku,'种配色件'],[check.steps,'步拼完']].map(([n,u])=>'<div><b>'+n+'</b><span>'+u+'</span></div>').join('')+'</div>'+
   [2,1,0].map(i=>'<div class="kitSlot"><div class="split"><strong>'+K.titles[i]+'</strong><small>'+kit.ranges[i].length+' 件</small></div><div class="kitOpts">'+
    K.list(K.slots[i]).map(v=>btn('kitPick:'+i+','+v.key,'<i style="background:'+LIB.e.colors[v.c??19].hex+'"></i>'+esc(v.name),'',keys[i]===v.key?'picked':'','aria-pressed="'+(keys[i]===v.key)+'"')).join('')+'</div></div>').join('')+
   (upgrade.changed.length?'<small class="kitDiff">从原版照相馆改搭 · 保留旧模块需 '+upgrade.keep_old.total+' 件，拆旧再用需补 '+upgrade.reuse_old.total+' 件</small>':'')+
   btn('kitReview',allowed()?'数字检查通过 · 待实拼':'查看待复核项','scan','kitStatus')
  $('#kitEdition').value=editions.findIndex(([,k])=>String(k)===String(keys))
  $('#kitEdition').onchange=e=>switchSet(editions[+e.target.value][1])
  $('#kitSide').insertAdjacentHTML('beforeend','<div class="kitExports">'+btn('kitPrint','拼搭说明','book-open')+btn('kitJson','导出图纸','download')+'</div>')
  if(previous.length)$('#kitSide').insertAdjacentHTML('beforeend',btn('kitRevert','撤回上次试搭','undo-2','kitUndo'))
  for(const b of document.querySelectorAll('.kitRoom .foot button'))b.disabled=!allowed()
 }
 function tabs(){
  $('#kitHint').textContent=labels[mode]
  for(const b of document.querySelectorAll('.kitModes button'))b.setAttribute('aria-pressed',b.dataset.do==='kitMode:'+mode)
 }
 function switchSet(next){
  if(String(next)===String(keys))return
  const last=keys.slice()
  try{
   K.build(next)
   previous.push(last);if(previous.length>20)previous.shift()
   keys=next.slice();redraw()
  }catch(e){keys=last;notice('这组模块暂时不能配合。'+e.message)}
 }
 function random(){
  const next=K.slots.map((s,i)=>{
   const pool=K.list(s).map(m=>m.key).filter(k=>k!==keys[i])
   return pool.length?pool[Math.floor(Math.random()*pool.length)]:keys[i]
  })
  switchSet(next)
 }
 function select(arg){
  const [i,v]=arg.split(','),next=keys.slice()
  next[i]=v;switchSet(next)
 }
 function work(){
  if(allowed())viewWork({...K.pack(kit),source:'模块工坊'},()=>open())
 }
 function review(){
  const r=kit.check,doc=K.pack(kit),upgrade=doc.series.extension
  show('样品检查 · '+kit.name,'<p>对照图纸版本 '+kit.revision+'　·　底板标称占地 128 × 128 mm，砖体高 '+(r.max*3.2).toFixed(1)+' mm，不计顶端凸点。</p>'+
   doc.series.modules.map((v,i)=>{
    const s=r.sections[i]
    return '<div class="line"><div><strong>0'+(i+1)+'　'+esc(v.name)+' · v'+v.version+'</strong><p>'+esc(kit.modules[i].story)+'</p><small>第 '+v.steps[0]+'–'+v.steps.at(-1)+' 步　·　'+s.components+' 个连通整体　·　'+(i?s.contacts+' 个层间接点':'路面 '+r.flat+' / 48 格')+'</small></div><b>'+s.count+' 件</b></div>'
   }).join('')+'<p>共 '+r.crossed+' 件跨接多块下层积木，'+r.checks.length+' 件支撑待查。'+esc(r.errors.concat(r.warnings).join('。'))+'</p>'+
   (upgrade?'<h3>从原版照相馆改搭</h3><p>只换'+upgrade.changed.map(i=>K.titles[i]).join('、')+'。保留旧模块要另备 '+upgrade.keep_old.total+' 件。拆掉旧模块可复用 '+upgrade.reuse_old.reused+' 件，另补 '+upgrade.reuse_old.total+' 件。两种备料方案都在导出图纸里，任选一种。按同件同色估算，尚未核对仓库现货。</p>':'')+
   '<div class="note">实拼时从屋顶开始逐层取下，检查六处连接垫有无留在下层，再请新玩家按图独立搭回。咬合、拆装、库存及安全尚待实物复核。</div>'+
   '<p>想扩充模块库？把作品放上街，按 B 改建。完成后按 E，选「收录一层」，把你改过的部分搭进下一栋。</p>',
   btn('kits','继续选搭')+btn('kitClearTaste','清除推荐偏好')+btn('kitJson','导出分层清单','download','primary'))
 }
 function choose(){
  const plots=lots.filter(l=>l.parts.length===1).sort((a,b)=>a.cx-b.cx)
  if(!plots.length)return show('这条街没有空地了','<p>换一条街再打开模块工坊，刚才的选搭会保留。</p>',btn('kits','返回')+btn('beyond','探索世界','orbit','sun'))
  pick=plots.map(l=>({key:l.key,version:l.version}))
  show('把「'+kit.name+'」放到街上','<p>选择一块空地。确认后，同街的伙伴就能看到这栋房子。</p><div class="stack kitLots">'+
   plots.map((l,i)=>btn('kitPlace:'+i,esc(l.name)+'　·　'+(l.cx<0?'西侧':l.cx>0?'东侧':'街心')+' '+Math.abs(l.cx/16)+' 号　放在这里','map-pin')).join('')+
   '</div><p class="note">仅保存数字作品。站在门前按 E 可以看价格和清单，也能收录其中一层。</p>',btn('kits','再改一改'))
 }
 async function place(i){
  const {key,version}=pick[i],l=lots[key]
  if(l.parts.length>1||l.version!==version){choose();return notice('这块地刚有变化，请重新选择')}
  if(await plant(l,{...l,version,name:kit.name,parts:kit.parts}))notice(kit.name+'已落成 · 按 E 看清单或收录一层')
 }
 // A known deck is sufficient to offer the tool. The selected section
 // still has to satisfy the full local catalogue and physical checks.
 function compatible(parts){
  return parts.some(p=>p.y===18&&p.x===2&&p.z===2&&p.id==='3022')&&
   parts.some(p=>p.y===38&&p.x===2&&p.z===2&&p.id==='3022')
 }
 function collect(index){
  const l=lots[index]
  source={key:l.key,version:l.version}
  show('收录一层','<p>从「'+esc(l.name)+'」选一层，加入本机的模块工坊。可以先用搭建台换色或加细节。请保留原底板、楼板和接点。</p>'+
   '<label>收录位置<select id="partSlot">'+K.titles.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'+
   '<p><label>模块名字<input id="partName" maxlength="12" placeholder="给这层取个名字"></label></p>'+
   '<div class="note">只在当前浏览器保存。原作品不变。跨设备可导出整栋图纸，导入后再收录。</div>',
   btn('close','取消')+btn('kitSave','收录并试搭','boxes','primary'))
 }
 function save(){
  const l=lots[source.key],i=+$('#partSlot').value,name=text($('#partName').value,12)
  if(source.version!==l.version)return notice('作品有新版本，请重新选择')
  if(!name)return notice('请给自己的模块取个名字')
  if(K.list(K.slots[i]).some(m=>m.name===name))return notice('这个位置已有同名模块')
  try{
   const {spec,record}=K.candidate(l.parts,i,name)
   if(!store('my-modules-v1',saved.concat(record)))return
   K.add(spec);saved.push(record);keys[i]=spec.id+'@1';mode='split';open()
  }catch(e){notice(e.message)}
 }
 // Keep an adopted design reusable. Register the exact roof parts after the
 // same cross-section checks as a layer picked from the street.
 function registerBuddy(proposal,nickname){
  if(blocked())return
  const roof=proposal.ranges[2]
  const suffix=B.revision(roof),id='local-roof-'+suffix
  let name=nickname+'招牌'
  try{
   if(!K.list('roof').some(v=>v.id===id)){
    if(K.list('roof').some(v=>v.name===name))name=nickname.slice(0,6)+'·'+suffix.slice(-4)
    const {spec,record}=K.candidate(proposal.parts,2,name)
    if(spec.id!==id)throw Error('招牌图纸无法识别，请重新搭配。')
    if(!store('my-modules-v1',saved.concat(record)))return
    K.add(spec);saved.push(record)
   }
   const next=[...proposal.keys.slice(0,2),id+'@1']
   if(K.build(next).revision!==proposal.revision)throw Error('版本不同，请重新收录。')
   previous.push(keys.slice());keys=next;mode='front';open()
  }catch(e){notice(e.message)}
 }
 function launch(demo=false){
  if(!viewer||!allowed())return
  coach.begin(kit,demo)
 }
 return {open,compatible,launch,registerBuddy,calls:{...coach.calls,kitRandom:random,kitWork:work,kitFollow:()=>{if(allowed())follow(K.pack(kit),()=>open())},kitCoach:()=>launch(),kitRevert:()=>{if(previous.length){keys=previous.pop();redraw()}},kits:open,kitMode:m=>{mode=m;tabs();viewer.setMode(m)},kitPick:select,
  kitReview:review,kitClearTaste:()=>{if(store('module:taste',{}))notice('本机的模块推荐偏好已清除')}, kitPrint:()=>print(K.pack(kit)),kitJson:()=>download(K.pack(kit),kit.name+'-'+kit.revision),
  kitChoose:choose,kitPlace:place,kitCollect:collect,kitSave:save}}
}
