'use strict'
function streetCurator({btn,show,esc,game,cleanup,notice,money,where,blocked,accept,cancel}){
 const C=StreetCuratorCore,A=StreetAPI,$=s=>document.querySelector(s)
 const prompts=[
  '海湾的夏夜，左边是旅店，中间摩天轮，右边想要蓝鲸。我和妹妹小时候每晚都在码头等最后一艘船。',
  '想做一条星空街，左边邮局，中间摩天轮，右边飞艇。1500 件以内。',
  '雪原观星旅行，要有一间书房。预算 820 元。',
  '秋天的音乐节，给街角的流浪猫留一间可以躲雨的画室。'
 ]
 const positions=['左边','中间','右边']
 let wish='',count='',budget='',quick=0,locks=[false,false,false],previous=null,reply=null,proposals=[],index=0,epoch=0,ready=false,origin='',chosen=null,request,inflight=false
 const active=()=>proposals[index]
 const ex=v=>'<span>'+esc(v)+'</span>'
 function panel(title,body,foot){
  show(title,'<section class="curBox">'+body+'</section>',foot,true)
  $('#pop').classList.add('curDialog')
  const id=++epoch
  cleanup(()=>{++epoch;inflight=false})
  return id
 }
 function open(fresh){
  if(blocked())return
  if(fresh===true){
   previous=reply=chosen=null;wish=count=budget='';locks=[false,false,false];quick=0;proposals=[]
  }
  const id=panel('小砌策展　·　三间店的故事',
   '<div class="curIntro"><h2>你想把哪段记忆变成一条街？</h2><p>写下想要的屋顶、店面和回忆。小砌会选三组模块，给每家店留一张线索便笺。</p></div>'+
   '<textarea id="curWish" maxlength="220" aria-label="造街心愿" placeholder="'+esc(prompts[0])+'">'+esc(wish)+'</textarea>'+
   '<div class="curExamples">'+['夏夜的码头','星空游乐场','雪地书房','小猫的画室'].map((v,i)=>btn('curPrompt:'+i,v,'','small')).join('')+'</div>'+
   '<div class="curLimits"><label>最多多少件<input id="curCount" inputmode="numeric" maxlength="5" placeholder="不限" value="'+esc(count)+'"></label>'+
   '<label>合单估价上限（元）<input id="curBudget" inputmode="decimal" maxlength="9" placeholder="不限" value="'+esc(budget)+'"></label></div>'+
   '<div class="curTerms" id="curTerms"></div><small>上限按整套、纸质图册、无自备件的演示合单计算。实际费用以材料篮核价为准。</small>'+
   (previous?'<div class="curLock"><p>选中想原样保留的建筑。重新设计会沿用它的三层、店名与便笺。</p><div>'+previous.scenes.map((s,i)=>btn('curLock:'+i,positions[i]+' · '+esc(s.name),'','small','aria-pressed="'+locks[i]+'"')).join('')+'</div></div>':'')+
   '<p id="curStatus" role="status">快速设计使用本机模块规则。'+(A.selfId?'正在查询本机模型…':'语言模型需在运行共建服务的主机上使用。')+'</p>',
   btn(proposals.length?'curLast':'curBack',proposals.length?'回方案':'回展厅','chevron-left')+
   btn('curFast','快速设计','boxes')+btn('curAI','本机 AI','spark','sun','disabled'))
  function edit(){
   wish=$('#curWish').value;count=$('#curCount').value.trim();budget=$('#curBudget').value.trim()
   const p=C.parse(wish),tokens=[...p.terms]
   if(p.style>=0)tokens.unshift(C.styles[p.style])
   if(p.count!==null)tokens.push('≤ '+p.count+' 件')
   if(p.cents!==null)tokens.push('≤ '+money(p.cents))
   $('#curTerms').innerHTML=tokens.length?'<b>按原话保留</b>'+tokens.map(ex).join(''):'<small>可指定左、中、右的位置，例如“左边是邮局，右边想要蓝鲸”。</small>'
  }
  for(const k of ['curWish','curCount','curBudget'])$('#'+k).oninput=edit
  edit()
  ready=false
  if(A.selfId)A.writer().then(r=>{
   if(id!==epoch)return
   ready=r.ready
   $('[data-do=curAI]').disabled=!ready
   $('#curStatus').textContent=ready?'本机 AI 用 Qwen3-4B 写故事。快速设计用本地模板。两种方式都由程序逐件复核，输入不发往云端。':'可用快速设计。语言模型只在已安装模型的主机上运行。'
  }).catch(()=>{if(id===epoch)$('#curStatus').textContent='当前可用快速设计。'})
 }
 function limit(){
  const p=C.parse(wish)
  if(count){
   if(!/^\d{1,5}$/.test(count)||+count<1)throw Error('请用正整数填写件数上限。')
   p.count=Math.min(p.count??Infinity,+count)
  }
  if(budget){
   if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(budget)||+budget<=0)throw Error('请输入大于零的金额，最多两位小数。')
   p.cents=Math.min(p.cents??Infinity,Math.round(+budget*100))
  }
  return p
 }
 function pending(status){
  const id=panel('小砌正在试搭',
   '<div class="curThinking"><div class="curStuds"><i></i><i></i><i></i></div><h2 id="curStage">'+status+'</h2>'+
    '<p>每间店由店面、二楼与屋顶组合。程序会排除不合要求的组合，重新试算件数和价格。</p></div>',
    btn('curAgain','回去调整','chevron-left'))
  return id
 }
 async function design(ai){
  if(inflight||ai&&!ready)return
  if(!wish.trim())return notice('写一个心愿，或点选一条示例。')
  try{request=limit()}catch(e){return notice(e.message)}
  const id=pending(ai?'在本机写三张便笺…':'从模块库里选故事场景…')
  inflight=true
  try{
   const output=ai?await A.curator(wish,previous):{source:'本地模板',plan:C.template(wish,quick++)}
   if(id!==epoch)return
   const plan=C.validate(output.plan)
   if(previous)locks.forEach((on,i)=>{if(on)plan.scenes[i]={...previous.scenes[i]}})
   origin=output.source
   $('#curStage').textContent='复核楼层接口和合单用量…'
   await new Promise(r=>setTimeout(r,50))
   if(id!==epoch)return
   reply=C.search(plan,request,locks)
   proposals=reply.items;index=0
   if(!proposals.length){
    const cause=reply.candidates?'符合题意的 '+reply.candidates+' 种摆法，最低件数是 '+reply.min+' 件，最低演示合单价是 '+money(reply.cheap)+'。这两项最低值可能来自不同组合。':'指定位置、保留项或禁用模块互相冲突。每栋只能选一个屋顶，三栋不能完全重复。'
    return panel('还没有符合条件的组合','<div class="curIntro"><h2>先保留你的要求</h2><p>'+cause+'</p></div><p>可放宽上限或调整原话再试。街区和作品架都没有改动。</p>',btn('curAgain','调整心愿','chevron-left','sun'))
   }
   proof()
  }catch(e){if(id===epoch){open();notice(e.message)}}
  finally{if(id===epoch)inflight=false}
 }
 function proof(){
  const item=active()
  if(!item)return open()
  const plan=item.plan
  chosen=C.make(item)
  previous=plan
  panel('挑一个方案',
   '<div id="curProof"><div class="curScore"><div><b>'+origin+'　·　'+esc(plan.style)+'</b><h2>'+esc(plan.name)+'</h2></div><div><b>'+item.count+' 件</b><h2>'+money(item.cents)+'</h2></div></div>'+
   '<div class="curOptions">'+proposals.map((p,i)=>btn('curPick:'+i,'<b>'+p.method+'</b><small>'+p.count+' 件 · '+money(p.cents)+'</small>','','','aria-pressed="'+(index===i)+'"')).join('')+'</div>'+
   '<div class="curCases">'+chosen.works.map((w,i)=>{
    const s=plan.scenes[i]
    return '<article><img src="'+game.preview(w.parts)+'" alt=""><div><b>'+esc(s.name)+'</b><small>'+esc([s.shop,s.floor,s.roof].join(' · '))+'</small>'+btn('curLock:'+i,locks[i]?'已保留':'保留这栋','','small','aria-pressed="'+locks[i]+'"')+'</div></article>'
   }).join('')+'</div>'+
   '<p>'+esc(plan.opening)+'</p><small>候选摆法 '+reply.candidates.toLocaleString('zh-CN')+' 种，'+reply.feasible.toLocaleString('zh-CN')+' 种满足上限。此处为演示估价。便笺可能需要校对，去展厅后仍可先预览再建街。</small></div>',
   btn('curAgain','再提要求','spark')+btn('curText','改名与便笺','book-open')+btn('curAccept','去展厅','arrow-right','sun'))
 }
 function letters(){
  const a=active().plan
  const note=(i,s,t)=>'<label>'+positions[i]+' · '+esc(s.shop)+'<input id="curTitle'+i+'" maxlength="12" value="'+esc(s.name)+'"><textarea id="curNote'+i+'" maxlength="70">'+esc(t)+'</textarea></label>'
  panel('校对便笺','<div class="curText"><label>街名和开场<input id="curName" maxlength="12" value="'+esc(a.name)+'"><textarea maxlength="58" id="curOpening">'+esc(a.opening)+'</textarea></label>'+
   a.scenes.map((s,i)=>note(i,s,s.note)).join('')+'</div><p>文字会跟随这组方案。建成共建街区后会让其他玩家读到，别写入隐私信息。</p>',btn('curLast','取消','chevron-left')+btn('curSave','保存文字','save','sun'))
 }
 function save(){
  const p=C.validate(active().plan)
  p.name=$('#curName').value;p.opening=$('#curOpening').value
  p.scenes.forEach((s,i)=>{s.name=$('#curTitle'+i).value;s.note=$('#curNote'+i).value})
  try{active().plan=C.validate(p);proof()}catch(e){notice(e.message)}
 }
 function pin(i){
  locks[i]=!locks[i]
  const el=$('[data-do="curLock:'+i+'"]')
  el.setAttribute('aria-pressed',String(locks[i]))
  if($('#curProof'))el.textContent=locks[i]?'已保留':'保留这栋'
 }
 const calls={curate:()=>open(),curBack:cancel,curAgain:()=>open(),curLast:proof,curText:letters,curSave:save,
  curPrompt:i=>{$('#curWish').value=prompts[+i];$('#curWish').oninput()},
  curLock:i=>pin(+i),curPick:i=>{
   if(locks.some((v,n)=>v&&JSON.stringify(previous.scenes[n])!==JSON.stringify(proposals[i].plan.scenes[n])))return notice('这组会改变已保留的店。取消保留后即可切换。')
   index=+i;proof()
  },curFast:()=>design(false),curAI:()=>design(true),
  curAccept:()=>accept(chosen)}
 return {open,calls}
}
