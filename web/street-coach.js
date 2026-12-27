// The workshop holds all model variants in a private draft. Only explicit
// adoption passes a concrete recipe to the workshop. Street edits use the
// existing versioned, undoable save path in street.js.
function workshopCoach({btn,esc,read,store,style,showDraft,commit,restore}){
 const $=s=>document.querySelector(s),H=BrickHarness,K=StreetKits
 const examples=['只换屋顶，想看星星','想在楼上看书','跟街区搭，给我惊喜']
 let state=null,round=0
 const title=(v)=>v.changed.map(i=>v.result.modules[i].name).join(' + ')
 function begin(kit,demo=false){
  state={origin:kit,current:kit,pins:[false,false,false],stack:[],wish:demo?examples[0]:'',cap:demo?'70':'',keep:false,plan:null,index:0}
  const snapshot=state
  draw()
  if(demo)run()
  if(window.StreetAPI?.selfId)StreetAPI.writer().then(({ready})=>{
   if(state!==snapshot||!ready)return
   state.ready=true
   const b=$('[data-do="kitAdvise"]')
   if(b)b.hidden=false
  }).catch(()=>{})
 }
 function draw(){
  const s=state
  if(!s)return
  round++;s.thinking=false
  $('.kitRoom .head h2').textContent='街景系列 01　·　与小砌试搭'
  $('#kitSide').innerHTML='<div class="coachPane"><div class="split"><b>这次想改哪里？</b>'+btn('kitAdvise','AI 选款','spark','coachBrain',s.ready?'':'hidden')+'</div>'+
    '<div class="coachBar"><input id="kitWish" aria-label="改建心愿" placeholder="保留店铺，换个能看星星的屋顶" maxlength="90" value="'+esc(s.wish)+'">'+btn('kitAsk','试搭','spark','coachGo')+'</div>'+
    '<div class="coachExamples">'+['观星屋顶','加间书房','街区灵感'].map((v,i)=>btn('kitHintPick:'+i,v)).join('')+'</div>'+
    '<div class="split"><strong>锁住不改的层</strong><small id="kStage">第 '+(1+s.stack.length)+' 轮 · '+s.current.parts.length+' 件</small></div>'+
    '<div class="coachPins">'+s.current.modules.map((m,i)=>btn('kitPin:'+i,esc(m.name),'','','aria-pressed="'+s.pins[i]+'"')).join('')+'</div>'+
    '<div class="coachCap"><label>备料方式<select id="kitKeep"><option value="no">拆旧复用</option><option value="yes" '+(s.keep?'selected':'')+'>保留旧模块</option></select></label><label>最多补<input id="kitCap" inputmode="numeric" aria-label="最多补几件" placeholder="不限" maxlength="4" value="'+esc(s.cap)+'">件</label></div>'+
    '<div id="kitResults" aria-live="polite"></div></div>'
  $('.kitRoom .foot').innerHTML=btn('kitExit','取消试搭')+btn('kitBack','上一步','undo-2','',''+(s.stack.length?'':'disabled'))+btn('kitIterate','接着改','','','disabled')+btn('kitAccept','采用到工坊','check','sun','disabled')
  const bar=$('#kitWish')
  bar.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();run()}}
  bar.oninput=()=>invalidate()
  $('#kitCap').oninput=()=>invalidate()
  $('#kitKeep').onchange=()=>run()
  results()
 }
 function inputs(){
  const s=state
  s.wish=$('#kitWish').value.trim()
  s.cap=$('#kitCap').value.trim()
  s.keep=$('#kitKeep').value==='yes'
 }
 function invalidate(){
  const canceled=state.thinking
  round++;state.thinking=false
  $('[data-do="kitAdvise"]').disabled=false
  inputs()
  if(canceled||state.plan||state.problem||state.stack.length){
   state.plan=null;state.problem='';results()
  }
 }
 function run(){
  round++;state.thinking=false
  const s=state
  inputs();s.index=0;s.plan=null;s.problem=''
  try{
   if(s.stack.length&&!s.wish)return results()
   if(!/^\d{0,4}$/.test(s.cap))throw Error('补件上限请用整数。')
   s.plan=H.plan({kit:s.current,origin:s.origin,wish:s.wish,cap:s.cap,pins:s.pins,keep:s.keep,style:style(),taste:read('module:taste',{})})
   s.problem=s.plan.problem
  }catch(e){s.problem=e.message}
  results()
 }
 async function advise(){
  const s=state
  if(!s?.ready||s.thinking)return
  const token=++round
  inputs()
  s.index=0;s.plan=null;s.problem=''
  let batch
  try{
   if(!s.wish)throw Error('请先写一句想法。试试「想开一家让远行的人捎回思念的店」。')
   if(!/^\d{0,4}$/.test(s.cap))throw Error('补件上限请用整数。')
   batch=H.plan({kit:s.current,origin:s.origin,wish:s.wish,cap:s.cap,pins:s.pins,keep:s.keep,style:style(),taste:read('module:taste',{}),review:true})
   if(batch.problem){s.plan=batch;s.problem=batch.problem;results();return}
   const candidates=StreetKitAdvisor.describe(batch)
   s.thinking=true
   results()
   const result=await StreetAPI.reviewKit(s.wish,candidates)
   if(token!==round||s!==state)return
   s.plan=StreetKitAdvisor.choose(batch,result.plan)
  }catch(e){
   if(token!==round||s!==state)return
   if(batch?.options.length)s.plan={...batch,options:batch.options.slice(0,3),fallback:true}
   else s.problem=e.message
  }
  s.thinking=false
  results()
 }
 function results(){
  const s=state,p=s.plan,v=p?.options[s.index],t=p?.trace
  const brain=$('[data-do="kitAdvise"]')
  brain.disabled=!!s.thinking
  const pending=v?.result||s.current
  const staged=!v&&s.stack.length?K.extension(s.origin,s.current):null
  const needed=staged?(s.keep?staged.keep_old.total:staged.reuse_old.total):0
  const over=staged&&s.cap!==''&&(!/^\d{1,4}$/.test(s.cap)||+s.cap>2500||needed>+s.cap)
  showDraft(pending)
  $('[data-do="kitIterate"]').disabled=!v||s.stack.length>=8
  $('[data-do="kitAccept"]').disabled=!!over||(!v&&!s.stack.length)||!!s.problem||(!v&&!!s.wish)
  const hold=p?.req.pins||s.pins
  document.querySelectorAll('.coachPins button').forEach((b,i)=>b.setAttribute('aria-pressed',String(hold[i])))
  const note='<small class="coachNote">按进入试搭时的「'+esc(s.origin.name)+'」计算。只预览，未改街区。</small>'
  let html=''
  if(s.thinking){
   html='<div class="coachRead">小砌正在对照你的心愿选款。改条件或点「试搭」可跳过这轮建议。</div>'
  }else if(over&&!s.problem){
   html='<div class="coachMiss">当前草稿要补 '+needed+' 件。补件上限请填 0–2500 的整数。</div>'
  }else if(s.problem){
   html='<div class="coachMiss">'+esc(s.problem)+'</div>'
   if(p?.min!=null)html+='<small>上限 '+p.req.limit+' 件 · '+(s.keep?'保留原模块':'拆旧复用')+'。可调整备料方式或上限再试。</small>'
  }else if(v){
   const d=v.delta
   html='<div class="coachList">'+p.options.map((a,i)=>btn('kitOption:'+i,'<span>'+esc(title(a))+'</span><strong>补 '+a.qty+' 件</strong>','','','aria-pressed="'+(i===s.index)+'"')).join('')+'</div>'+
    '<div class="coachRead"><div class="split"><b>'+pending.parts.length+' 件 · '+pending.check.steps+' 步</b>'+btn('kitCompare','看原作','eye')+'</div>'+
    '<div>'+(s.keep?'整组另备 '+v.qty+' 件':'需装 '+d.keep_old.total+' 件，复用 '+d.reuse_old.reused+' 件，补 '+v.qty+' 件')+(p.req.limit==null?'':'，上限 '+p.req.limit+' 件')+'。</div>'+
    '<small>已试 '+t.tried+' 组 · '+t.checked+' 组通过数字检查'+(t.over?' · '+t.over+' 组超限':'')+(t.bounded?' · 达到试搭上限':'')+' · 待实拼</small></div>'
  }else{
   html='<div class="coachRead">'+(s.stack.length?'当前草稿需要补 '+needed+' 件。可以再提一个想法，或采用这份草稿。':'我会先试拼，再检查三层连接和补件数。点上面的例子，或写下你想换的模块。')+'</div>'
  }
  const review=p?.reason&&v&&s.index===0?'<div class="coachVoice"><b>本机 AI 推荐 · '+esc(title(v))+'</b>'+esc(p.reason)+'</div>':p?.fallback?'<small>本机 AI 未完成选款，以下使用快速试搭结果。</small>':''
  $('#kitResults').innerHTML=review+html+note
  if(v){
   const toggle=$('[data-do="kitCompare"]')
   let before=false
   toggle.onclick=()=>{before=!before;showDraft(before?s.origin:pending);toggle.textContent=before?'回到提案':'看原作'
    $('[data-do="kitAccept"]').disabled=before;$('[data-do="kitIterate"]').disabled=before||s.stack.length>=8}
  }
 }
 function choose(next){
  const s=state,p=s.plan,v=p?.options[s.index]
  if(next&&v){
   s.stack.push({kit:s.current,wish:s.wish,plan:p,index:s.index,pins:s.pins.slice(),cap:s.cap,keep:s.keep})
   s.current=v.result;s.pins=p.req.persist.slice()
   if(p.req.limit!=null)s.cap=String(p.req.limit)
   s.plan=null;s.wish='';s.problem='';draw();return
  }
  if(s.problem||(!v&&(!s.stack.length||s.wish)))return
  const accepted=v?.result||s.current
  const audit=K.extension(s.origin,accepted)
  const max=p?.req.limit??(s.cap===''?null:Number(s.cap))
  if(max!=null&&(!Number.isSafeInteger(max)||max<0||max>2500||(s.keep?audit.keep_old.total:audit.reuse_old.total)>max))return results()
  if(!commit(accepted))return
  if(v&&p.options.length>1)store('module:taste',H.learn(read('module:taste',{}),v,p.options))
  state=null
 }
 return {begin,reset:()=>{state=null},calls:{
  kitAdvise:advise,kitAsk:run,kitHintPick:i=>{$('#kitWish').value=examples[i];run()},
  kitPin:i=>{
   inputs()
   if(state.plan?.req.pins[i]&&!state.pins[i]){
    $('#kitWish').focus();$('#kitWish').select()
    $('#kitResults').querySelector('.coachNote').textContent='这层由文字条件锁定，请修改心愿后再试。'
    return
   }
   state.pins[i]=!state.pins[i];state.problem='';state.plan=null;draw()
   if(state.wish)run()
  },
  kitOption:i=>{state.index=+i;results()},
  kitBack:()=>{
   const e=state.stack.pop()
   if(!e)return
   Object.assign(state,e,{current:e.kit,problem:''});draw()
  },
  kitExit:()=>{state=null;restore()},kitIterate:()=>choose(true),kitAccept:()=>choose(false)
 }}
}

function editorCoach({btn,esc,show,hide,notice,read,store,game,saveEdit,context,cleanup}){
 const $=s=>document.querySelector(s),H=BrickHarness
 let active=null
 function valid(s){
  const c=context()
  return c.lot===s.lot&&c.area===s.area&&c.session===s.session&&c.lot?.version===s.version&&B.revision(c.lot.parts)===s.revision
 }
 function stale(){show('作品刚刚有了新版本','<p>原先的试搭没有写入。以新作品为起点，再让小砌看看。</p>',btn('close','返回搭建台')+btn('editCoach','重新试搭','spark','primary'))}
 function open(){
  const {lot,area,session}=context()
  if(!lot)return
  const parts=lot.parts.map(p=>({...p})),base=Cohesion.metrics(parts),blank=parts.length===1
  const trials=blank?['海湾咖啡店','樱花书屋','星夜穹顶灯塔']:['减少碎片感','门前种花','樱花配色','星夜配色']
  const hint=blank?'这块地可以从一张草图开始。':base.checks?base.checks+' 件值得优先试拼。试试合并同色小砖。':'这栋作品有 '+base.count+' 件，正面有 '+base.islets+' 个小色块。'
  show('小砌帮我搭 · '+lot.name,'<div class="coachPane editorAid"><p>'+hint+'</p><div class="coachBar"><input id="editWish" maxlength="90" aria-label="请小砌帮忙" placeholder="'+(blank?'比如，森林里的二层花房':'比如，保留原色，减少碎片')+'">'+btn('editAsk','试搭','spark','coachGo')+'</div><div class="coachExamples">'+
   trials.map(v=>btn('editHint:'+v,v)).join('')+'</div><div id="editResults" aria-live="polite"></div></div>',
   btn('close','自己继续搭')+btn('editApply','应用到作品','check','sun','disabled'),true)
  active={lot,session,area,parts,revision:base.revision,version:lot.version,turn:0,index:0}
  cleanup(()=>{active=null})
  const input=$('#editWish')
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();ask()}}
  input.oninput=()=>{active.plan=null;$('#editResults').replaceChildren();$('[data-do="editApply"]').disabled=true}
  ask(trials[0])
 }
 function ask(wish){
  const s=active
  if(!s||!valid(s))return stale()
  const input=$('#editWish')
  if(wish)input.value=wish
  const run=input.value.trim()
  s.plan=null;s.index=0
  try{
   s.plan=H.edit({parts:s.parts,wish:run,turn:s.turn++,at:s.area,taste:read('architect:taste',[])})
   display()
  }catch(e){
   $('#editResults').innerHTML='<div class="coachMiss">'+esc(e.message)+'</div>'
   $('[data-do="editApply"]').disabled=true
  }
 }
 function display(){
  const s=active,{options,base,reason}=s.plan,v=options[s.index],m=v.metrics
  const card=(name,parts,metrics)=>'<div><strong>'+esc(name)+'</strong><img src="'+game.preview(parts)+'" alt="'+esc(name)+'"><small>'+metrics.count+' 件 · '+metrics.steps+' 步 · '+metrics.islets+' 个小色块</small></div>'
  $('#editResults').innerHTML='<div class="coachExamples chooseEdit">'+options.map((opt,i)=>btn('editOpt:'+i,esc(opt.title),'','','aria-pressed="'+(i===s.index)+'"')).join('')+'</div>'+
   '<div class="coachPics">'+card('改动前',s.parts,base)+card(v.title,v.parts,m)+'</div>'+
   '<div class="coachRead"><b>'+esc(reason)+'　·　'+(m.count<base.count?'减少 '+(base.count-m.count)+' 件':m.count>base.count?'增加 '+(m.count-base.count)+' 件':'总件数不变')+'</b><div>'+esc(v.note)+'</div>'+
   '<small>按同款同色复用，另需 '+v.need+' 件 · 支撑疑点 '+base.checks+' → '+m.checks+' 件 · 仍需实拼</small></div>'+
   '<small>当前只预览。应用后会更新作品和清单，联机时同步给伙伴，可在搭建台撤销。</small>'
  $('[data-do="editApply"]').disabled=false
 }
 async function apply(){
  const s=active
  if(!s?.plan||!valid(s))return stale()
  const {action,options}=s.plan,v=options[s.index]
  if(!v||B.revision(v.parts)!==v.metrics.revision)return stale()
  B.check(v.parts)
  hide()
  const ok=await saveEdit({parts:v.parts,name:v.name||s.lot.name},'add',true)
  if(!ok)return
  if(action==='build')store('architect:taste',StreetWorld.learn(read('architect:taste',[]),v.spec,options.map(t=>t.spec)))
  notice('已应用「'+v.title+'」 · 可撤销，按 G 继续试搭')
 }
 return {open,calls:{editCoach:open,editHint:ask,editAsk:()=>ask(),editOpt:i=>{active.index=+i;display()},editApply:apply}}
}
