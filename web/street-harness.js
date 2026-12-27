// Small, local design harness. The planner proposes design goals only.
// This file has no persistence, networking, order or scene capabilities.
;(function(){
'use strict'
const K=StreetKits
const samples={
 'tide-theatre':'潮声剧院|剧场|看演出|看演唱会|歌剧院|剧院|剧场售票处',
 'pilot-inn':'飞行员旅店|飞行员|航空旅店|旅店|旅舍|旅馆',
 'whale-studio':'鲸歌排练室|排练|音乐室|练琴|排练室|学习音乐',
 'chart-room':'领航图室|地图|领航|导航|海图室|规划航线',
 'blue-whale':'喷泉蓝鲸|蓝鲸|小鲸鱼|喷水鲸鱼|鲸鱼|喷水|海洋动物',
 airship:'霞光飞艇|飞艇|气球|飞船|热气球',
 'sky-wheel':'星环摩天轮|摩天轮|嘉年华|游乐场|游乐园',

 camera:'拍一张照片|拍照|照相馆|照片|摄影|留住回忆|胶片相机|拍全家福|影楼|相机',
 letter:'寄信|情书|写信|信封|明信片|信箱|寄一封信|给朋友寄明信片|收到一封来信|爱心来信|邮戳|红心|送信',
 orbital:'星星|观星|看星|一起看星星|夜里观星|看星空|观星台|星空|看月亮|天文台|天文馆|探索宇宙|望远镜|银河|观星圆顶',
 reading:'开个书房|安静阅读|读书|读一本书|看书|图书馆|阅览室|书架|书房',
 atelier:'画室|画一幅画|学画画|画画|画一张肖像|花窗画室|花窗|绘画',
 portrait:'红绒橱窗|红白雨棚|橱窗|红色门面',
 post:'开一家邮局|松绿邮局|邮局|邮筒|邮政|绿色门面',
 garden:'两盆花|一盆花|2盆花|1盆花|盆花|种盆花|在门口摆花|种几盆花|门前种花|增加花盆|添点绿植|来两盆花|鲜花|花园|栽花|种花|加花|花朵',
 simple:'减少碎片感|碎片|更整齐|碎砖|零件太多|少用点砖|合砖|合并同色砖|减少积木|少一些零件|省砖|减少用料|简化|减件|不要这么碎|碎了|拼缝太多',
 palette:'给外墙换个颜色|换个配色|重新配色|换色|改颜色|换颜色|上色|调整颜色|换个色调|换成樱花色|粉色|樱花|星夜|金秋|森林|海边|雪原'
}
// Character n-gram nearest examples. Bigrams carry more weight than single
// characters. A weak result is an invitation to clarify, not a random edit.
function grams(t){
 const s=t.toLowerCase().replace(/[\s\p{P}]/gu,'')
 const v=new Map()
 for(let n=1;n<=3;n++)for(let i=0;i<=s.length-n;i++)v.set(s.slice(i,i+n),[0,.2,1,1.4][n])
 return v
}
const corpus=Object.entries(samples).flatMap(([key,row])=>row.split('|').map(s=>({key,s,v:grams(s)})))
function predict(t,allowed){
 const q=grams(t),scores={}
 for(const {key,s,v} of corpus)if(allowed.includes(key)){
  let sum=0,dot=0
  for(const [x,w] of v){sum+=w*w;dot+=w*(q.get(x)||0)}
  const score=t.includes(s)?1+Math.min(s.length,9)*.02:dot/sum*.82
  scores[key]=Math.max(scores[key]||0,score)
 }
 const sorted=Object.entries(scores).sort((a,b)=>b[1]-a[1])
 return sorted[0]?.[1]>=.48?sorted[0][0]:null
}
const words=['店铺|店面|门面|底层|一层|一楼|底楼|首层|地面层','二层|二楼|楼上|中层','屋顶|顶楼|招牌|楼顶|顶层|房顶']
const row=(s,i)=>new RegExp(words[i]).test(s)
const number=s=>s.normalize('NFKC').replace(/\s+/g,'').slice(0,100)
function limitOf(s,cap){
 const list=[]
 if(/(?:零|0)补件|不(?:想|要)?(?:额外|再)?(?:补件|补砖|加新件|添砖|加购|新增)|一个也不补|一块也不补|不补$/.test(s))list.push(0)
 // Explicit numeric limits in the sentence and UI are simultaneous constraints.
 // Reject unclear units and unsupported inequalities even with a filled-in cap.
 if(/元|¥|总共|总件数|总数|总量|一共|总计|[.\-]\d|\d+\.|少于|小于|不到|至少|多于(?!\d)|\d,\d/.test(s))throw Error('这里按需要补的积木件数筛选。请填写上限，例如「最多补 70 件」。')
 if(/补[一二三四五六七八九十百零两]|[一二三四五六七八九十百零两][块件颗]/.test(s))throw Error('请用数字写明补件上限，例如「最多补 70 件」。')
 const remainder=s.replace(/(?:补件|补|加购|再买|添购|新增|新砖|新件|预算|上限|至多|最多|不得超过|不超过|不超|只能|不多于|≤)(?:件数|件|上限|最多|不超[过]?|不多于|只能|限|在|≤|为|:|到|控制在)*(\d+)(?:件|块|颗|砖)?/g,(_,n)=>{list.push(+n);return ''})
   .replace(/(\d+)(?:件|块|颗|砖)(?:以[内下]|之内|封顶)/g,(_,n)=>{list.push(+n);return ''})
 if(/\d+[件块颗砖]|预算|上限/.test(remainder))throw Error('请核对文字里的件数，例如「最多补 70 件」。')
 if(cap!==''&&cap!=null)list.push(+cap)
 if(list.some(n=>!Number.isSafeInteger(n)||n<0||n>2500))throw Error('补件上限请填 0–2500 的整数。')
 return list.length?Math.min(...list):null
}
function brief(input){
 const s=number(input.wish||'').replace(/不要超(过)?/g,'不超过'),pins=[0,1,2].map(i=>!!input.pins?.[i])
 const goal=[null,null,null],change=new Set(),persist=pins.slice(),keep=/保留|锁住|锁定|保持|不变|原样|(?:别|不要|不准|不想|不能|不许|不希望|不得|不)(?:更换|改变|换|改|动|碰)/
 const groups=K.slots.map(k=>K.list(k))
 if(/购买|下单|付款|发布|删除|清空|支付|覆盖|发送/.test(s))throw Error('这里只能试搭，无法发布、下单或更改街区。')
 const clauses=s.split(/[。？！,，;；]|然后|但是|再把|并把|(?=只换|只改|换成|改成)/).filter(Boolean)
 if(keep.test(s)&&/全[部层]|所有|任何一层|哪一层都|什么都|啥都|都别改|都不要改/.test(s))throw Error('请用下方按钮锁住想保留的层，再选一处要试搭的层。')
 if(/不要动|不许改|别更换/.test(s)&&!s.match(/屋顶|顶楼|招牌|二层|二楼|一楼|一层|底层|店面|店铺|门面/))throw Error('请用下方按钮锁住想保留的部分。')
 if(/不要(?!动|改|碰|换|更换|补件|补砖|加新件)|禁止|去掉|删掉|拆掉/.test(s))throw Error('请直接写想要的模块，或用下方按钮指定不动的层。')
 for(const clause of clauses){
  const locked=keep.test(clause)||clause.includes('不要动')
  const matches=[0,1,2].filter(i=>row(clause,i))
  if(/一二楼|一二层|一、二楼|底下两层|下面两层|下两层/.test(clause))matches.push(0,1)
  const targets=[]
  for(const [i,group] of groups.entries()){
   const found=group.filter(v=>clause.includes(v.name)).sort((a,b)=>b.name.length-a.name.length)
   const id=found[0]?.id||predict(clause,group.map(v=>v.id))
   if(!id)continue
   const key=group.find(v=>v.id===id).key
   targets.push(i)
   if(locked){
    if(input.kit.keys[i]!==key)throw Error('当前没有「'+group.find(v=>v.id===id).name+'」，请先选它或取消保留。')
    pins[i]=persist[i]=true
   }else{
    if(goal[i]&&goal[i]!==key)throw Error('同一层只能放一个模块，请选一个再试。')
    goal[i]=key
   }
  }
  if(locked&&!matches.length&&!targets.length)throw Error('请用下方按钮锁住想保留的层。')
  if(locked){for(const i of matches)pins[i]=persist[i]=true;continue}
  if(/改|换|试|搭|来个/.test(clause))for(const i of matches)change.add(i)
  if(/只改|只换|只动/.test(clause)&&(matches.length||targets.length)){
   for(let i=0;i<3;i++)if(!matches.includes(i)&&!targets.includes(i))pins[i]=true
  }
 }
 const auto=!!input.review||/惊喜|灵感|随便|试一试|推荐|少补|省砖|省料|再来一版|适合这条街|跟街区搭/.test(s)
 if(!auto&&!change.size&&!goal.some(Boolean))throw Error('我能换店铺、二层和屋顶。试试「想在楼上看书」或「换个屋顶」。')
 for(let i=0;i<3;i++){
  if(goal[i]===input.kit.keys[i])change.delete(i)
  if(pins[i]&&(change.has(i)||goal[i]&&goal[i]!==input.kit.keys[i]))throw Error('「'+K.titles[i]+'」已经锁住了。可以换个目标，或先解除锁定。')
 }
 return {pins,persist,goal,change,auto,limit:limitOf(s,input.cap),save:/少补|省砖|省料|少买|尽量少/.test(s)}
}
function difference(a,b){return a.keys.map((_,i)=>i).filter(i=>a.keys[i]!==b.keys[i])}
function plan(input){
 const req=brief(input),{kit,origin=kit,keep=false,style=0,taste={}}=input
 const trace={tried:0,checked:0,over:0,bounded:false},options=[]
 const lists=K.slots.map((slot,i)=>{
  const key=kit.keys[i]
  if(req.pins[i])return [key]
  if(req.goal[i])return [req.goal[i]]
  if(req.change.has(i))return K.list(slot).map(m=>m.key).filter(k=>k!==key)
  if(!req.auto||req.change.size||req.goal.some(Boolean))return [key]
  return [key,...K.list(slot).map(m=>m.key).filter(k=>k!==key)]
 })
 let min=null
 // Bounded work even with many local custom modules. Only one unspecified
 // slot may change at once, never a cascade of unrelated substitutions.
 function check(keys){
  if(trace.tried>=48){trace.bounded=true;return}
  if(keys.every((v,i)=>v===kit.keys[i]))return
  trace.tried++
  try{
   const result=K.build(keys)
   if(!result.check.ok||result.check.warnings.length||result.revision===kit.revision)return
   for(let i=0;i<3;i++)if(req.pins[i]&&B.revision(kit.ranges[i])!==B.revision(result.ranges[i]))return
   const delta=K.extension(origin,result),qty=keep?delta.keep_old.total:delta.reuse_old.total
   trace.checked++
   min=min==null?qty:Math.min(min,qty)
   if(req.limit!==null&&qty>req.limit){trace.over++;return}
   const changed=difference(kit,result)
   const season=['camera','atelier','post','reading','letter','orbital'][style]
   const fit=changed.some(i=>result.modules[i].id===season)
   const score=changed.reduce((n,i)=>n+(Number.isFinite(taste[keys[i]])?taste[keys[i]]:0),0)+(fit?.65:0)-qty*(req.save?10:.004)
   options.push({result,delta,qty,changed,fit,score})
  }catch{/* An invalid or incompatible design is not a candidate. */}
 }
 const specified=req.change.size||req.goal.some(Boolean)
 if(specified){
  outer:for(const a of lists[0])for(const b of lists[1])for(const c of lists[2]){
   check([a,b,c]);if(trace.bounded)break outer
  }
 }else for(const i of [2,1,0])for(const key of lists[i].slice(1,50)){
  const keys=kit.keys.slice();keys[i]=key;check(keys)
 }
 options.sort((a,b)=>b.score-a.score||a.qty-b.qty)
 const problem=options.length?'':min!=null?
  '试过的方案最少要补 '+min+' 件，超出上限 '+(min-req.limit)+' 件。':
  !trace.tried?'没有可换的模块。目标可能已经满足，或所有层都锁住了。':'这些组合未通过数字检查，请换个模块。'
 return {req,options:options.slice(0,input.review?16:3),trace,min,problem}
}
// A small online pairwise ranker. Store only module keys and weights.
// It can reorder feasible suggestions but cannot loosen a hard requirement.
function learn(weights,chosen,slate){
 const next={}
 const keys=K.slots.flatMap(s=>K.list(s).map(v=>v.key))
 for(const k of keys)next[k]=Number.isFinite(weights?.[k])?weights[k]*.94:0
 for(const alt of slate)if(alt!==chosen){
  const diff=keys.map(k=>Number(chosen.result.keys.includes(k))-Number(alt.result.keys.includes(k)))
  const margin=keys.reduce((n,k,i)=>n+next[k]*diff[i],0)
  keys.forEach((k,i)=>{next[k]+=diff[i]*.48/(1+Math.exp(margin))})
 }
 return next
}
// General editor tool routing never treats an occupied lot as empty. One
// proposed operation per turn makes it possible to compare or revert edits.
function edit({parts,wish,at,taste=[],turn=0}){
 const text=number(wish||''),W=StreetWorld,base=Cohesion.metrics(parts)
 const intent=W.parseWish(text)
 const blank=parts.length===1
 if(!text)throw Error('请先说说想改哪里。')
 if(/下单|购买|付款|删除|清空|覆盖|预算|补件|最多|\d+件/.test(text))
  throw Error('搭建台只提设计方案。限额换层请用模块工坊，核价请在作品里操作。')
 const action=blank?'build':predict(text,['garden','simple','palette'])
 const style=intent.style??at.style
 if(!action)throw Error('可以让我合砖、换立面配色或给门前种花。若想换楼层，请在模块工坊试搭。')
 if(/不要|不想|别|不要动|保留|不改|保持|禁止|不换|不动/.test(text)&&!(action==='simple'&&/保留原色|保色|不改色|颜色不变|不换色/.test(text)))
  throw Error('这项保留条件我还不能可靠识别。请选下面的一种改法，确认预览后再应用。')
 if(blank&&!Object.keys(intent).length)throw Error('可以从咖啡店、花房、书屋、灯塔或旅舍开始。')
 const reason={build:'空地起稿',garden:'只加花台',simple:'合并小砖',palette:W.styles[style]+'配色'}[action]
 let variants=blank?W.ideas(at,text,turn,taste).map(v=>({...v,title:v.name,note:W.styles[v.spec.style]+' · '+v.spec.levels+' 层 · '+W.roofs[v.spec.roof]})):CopilotTools.propose(parts,action,style)
 if(action==='simple'&&/保色|保留原色|不改色|颜色不变|不换色/.test(text))variants=variants.filter(v=>v.title==='保色合砖')
 if(action==='garden'){
  if(/两盆|2盆|双侧|两边/.test(text))variants=variants.filter(v=>v.parts.length===parts.length+12)
  else if(/一盆|1盆|左边|右边|左侧|右侧/.test(text))variants=variants.filter(v=>v.parts.length===parts.length+6&&(!/左|右/.test(text)||v.title.startsWith(text.includes('左')?'左':'右')))
 }
 const options=[]
 for(const v of variants){
  const metrics=Cohesion.metrics(v.parts)
  if(base.revision===metrics.revision||metrics.flat<base.flat||metrics.checks>base.checks)continue
  const delta=K.extension({revision:base.revision,ranges:[parts]},{revision:metrics.revision,ranges:[v.parts]})
  options.push({...v,metrics,need:delta.reuse_old.total})
 }
 if(!options.length)throw Error({garden:'门前没有足够的空位。请检查 A12 或 O12 起的 2 × 2 格是否露出底板。',simple:'当前没找到满足条件、又能减少件数的合砖方式。',palette:'没有找到整组可用的配色，试试其他风景。'}[action]||'暂时没有通过检查的方案。')
 return {options,action,reason,base}
}
window.BrickHarness={plan,learn,predict,edit}
})()
