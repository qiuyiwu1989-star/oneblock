// Closed-world authoring interface. Text is suggestive. Parts, prices and
// publishable coordinates can only be produced by the trusted builders.
;(function(root){
'use strict'
const spec=[
 [['portrait','照相馆',/照相馆|相馆|摄影棚/],['post','邮局',/邮局|邮政|邮筒/],['tide-theatre','剧院',/剧院|剧场|舞台/],['pilot-inn','旅店',/旅(店|舍|馆)|酒店|客栈/]],
 [['atelier','画室',/画室|绘画|美术/],['reading','书房',/书房|书店|书屋|图书馆|看书/],['whale-studio','排练室',/排练|乐队|音乐/],['chart-room','图室',/地图|图室|领航/]],
 [['camera','相机',/相机|胶片机/],['letter','爱心信封',/信封|爱心信|来信/],['orbital','观星圆顶',/天文台|圆顶|观星|看星星/],['blue-whale','蓝鲸',/鲸鱼|蓝鲸|鲸歌|鲸/],['airship','飞艇',/飞船|飞艇|飞空艇/],['sky-wheel','摩天轮',/摩天轮|观览车/]]
]
const positions=['左','中','右'],kinds=['shop','floor','roof'],styles=['海湾','樱花','森野','金秋','雪原','星夜']
const rows=spec.map(list=>list.map(([id,name])=>({key:id+'@1',name})))
const entries=rows.flat(),masks=Object.fromEntries(entries.map((d,i)=>[d.key,1<<i]))
function line(s,n){
 if(typeof s!=='string')throw Error('请检查街名和便笺。')
 s=Array.from(s.normalize('NFC').replace(/[\x00-\x1f\x7f<>&"'\\\u200b\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('')
 if(!s||/(?:https?:|data:|street=|token=|[a-f0-9]{40})/i.test(s))throw Error('请填写原创文字，不要包含链接或凭证。')
 return s
}
function validate(input){
 if(!styles.includes(input?.style)||input?.scenes?.length!==3||!Array.isArray(input.scenes))throw Error('需要一条街和三站故事。')
 return {name:line(input.name,12),style:input.style,opening:line(input.opening,58),scenes:input.scenes.map(s=>{
  const out={name:line(s.name,12),note:line(s.note,70)}
  kinds.forEach((k,i)=>{
   if(!rows[i].some(v=>v.name===s[k]))throw Error('请从模块列表中选取积木。')
   out[k]=s[k]
  })
  return out
 })}
}
function keys(scene){return kinds.map((k,i)=>rows[i].find(v=>v.name===scene[k]).key)}
function label(key){return entries.find(v=>v.key===key)?.name||''}
function parse(wish){
 const s=String(wish||'').normalize('NFKC')
 const pin=[0,0,0],names=[],need=new Set(),avoid=new Set()
 for(const segment of s.split(/[，。；！、,;!\n]/)){
  const pos=[/左|西边|第一[间栋家站]/,/中[间心央]|正中|第二[间栋家站]/,/右|东边|第三[间栋家站]/].findIndex(re=>re.test(segment))
  for(const [id,name,re] of spec.flat()){
   const idx=segment.search(re)
   if(idx===-1)continue
   const neg=/不要|别用|不想|去掉|不需要|不能有|不喜欢/.test(segment.slice(Math.max(0,idx-4),idx))
   const flag=masks[id+'@1']
   if(neg)avoid.add(flag)
   else if(pos>=0)pin[pos]|=flag
   else need.add(flag)
   names.push((neg?'去掉':pos>=0?positions[pos]+'侧 ':'')+name)
  }
 }
 const count=s.match(/(\d+)\s*(?:块|件|颗)(?:积木)?/)
 const money=s.match(/(\d+(?:\.\d{1,2})?)\s*(?:元|块钱|人民币)|[¥￥]\s*(\d+(?:\.\d{1,2})?)/)
 const bits=s=>[...s].reduce((a,v)=>a|v,0)
 const style=[/大海|海边|海岸|海湾|港口|海岛/,/樱花|春天|花海/,/森[林野]|树屋/,/秋天|秋日|金秋|枫叶/,/雪|冬日|冰川/,/星夜|太空|夜空|星空|银河|星球/].findIndex(r=>r.test(s))
 return {pin,need:bits(need),avoid:bits(avoid),terms:[...new Set(names)],style,
  count:count&&!/块钱/.test(s.slice(count.index,count.index+count[0].length+1))?+count[1]:null,cents:money?Math.round(Number(money[1]||money[2])*100):null}
}
function template(wish,turn=0){
 const w=parse(wish),s=w.style<0?(turn*5)%6:w.style
 const arcs=[
  ['海风时刻','瓶子里传来一声小小的汽笛。','我在沙滩捡到它。瓶底贴着一张褪色的船票。','我用船票折了一只小船。它一碰到水，就掉头往港口跑。','它把汽笛送还给了一艘玩具船。你听，那是爷爷小时候的声音。'],
  ['樱色邮路','谁在整条街的窗台摆满花瓣？','昨夜有个小客人来借我的红围巾，说是要记一条回家的路。','我在花瓣里找到一根红线，一直牵到老树的高枝。','小松鼠等到妈妈了。他们把多余的花瓣都送给了我们。'],
  ['风藏街','每到傍晚，空白的纸就会生出一片森林。','我把纸举在灯下，纸背有一圈又一圈的年轮。','我对着年轮吹了一口气，它们张开，露出一只小小的脚印。','从前躲在树洞里的孩子长大了。他寄回这封信，请我们替他种一棵树。'],
  ['橘灯巷','太阳落山后，一盏橘灯自己亮了。','我发现它只在有人问路时亮起，就给它画了一张小地图。','地图上多出一条线，顺着灯下的影子，一直指向东边。','刚到城里的小朋友沿线找到了家。现在轮到他替大家留着灯。'],
  ['雪来之前','第一场雪，把路上的脚印盖住了一半。','脚印太短，我想，一定有人把小鞋子落在这里了。','我在鞋子里发现一只小铃铛。它响起来的时候，窗上的冰花全开了。','原来是雪人的鞋。每年冬天，他都要先来给小朋友说声早安。'],
  ['星河慢车','末班车的座位上，落下了一颗很烫的星。','我拿毛线手套裹住它，手心立刻多了一片银河。','我把手套挂在高处。天边有颗星，看见它就眨了三下眼。','那是来接小星星的妈妈。临走时，她把银河织进了手套。']
 ][s]
 let h=turn+5501
 for(const c of wish)h=Math.imul(h^c.codePointAt(0),16777619)>>>0
 const tide=[0,1,2,3,4,5][s]
 return {name:arcs[0],style:styles[s],opening:arcs[1],scenes:positions.map((p,i)=>{
  const out={name:['晨风','午后','晚安'][i]+['栈桥','樱庭','松林','秋叶','雪团','月台'][tide],note:arcs[i+2]}
  kinds.forEach((k,j)=>{const pool=rows[j];out[k]=(pool.find(m=>w.pin[i]&masks[m.key])||pool[((h>>>(j*6))+turn+i)%pool.length]).name})
  return out
 })}
}
let bank
function profiles(build){
 if(bank)return bank
 const all=[]
 for(const a of rows[0])for(const b of rows[1])for(const c of rows[2]){
  const ids=[a.key,b.key,c.key],work=build(ids)
  if(!work.check.ok||work.check.warnings.length)continue
  const n=work.parts.length,steps=root.B.steps(work.parts).length
  all.push({keys:ids,n,steps,fee:n*50+steps*20+500,mask:ids.reduce((t,k)=>t|masks[k],0),id:all.length})
 }
 return bank=all
}
function search(plan,request,locks=[],build=keys=>root.StreetKits.build(keys)){
 const data=validate(plan),req={...parse(''),...request},all=profiles(build)
 for(const n of ['count','cents'])if(req[n]!=null&&(!Number.isSafeInteger(req[n])||req[n]<0))throw Error('请检查件数和预算上限。')
 const scores=data.scenes.map((s,i)=>{
  const target=keys(s)
  return all.filter(a=>(req.pin[i]&a.mask)===req.pin[i]&&!(a.mask&req.avoid)&&(!locks[i]||target.every((k,j)=>a.keys[j]===k)))
   .map(a=>({...a,score:a.keys.reduce((v,k,j)=>v+(target[j]===k?[14,10,20][j]:0),0)}))
 })
 let candidates=0,feasible=0,min=Infinity,cheap=Infinity
 const winners=[null,null,null],rank=[-Infinity,-Infinity,-Infinity]
 for(const a of scores[0])for(const b of scores[1])for(const c of scores[2]){
  if(a===b||a.id===b.id||a.id===c.id||b.id===c.id)continue
  if(((a.mask|b.mask|c.mask)&req.need)!==req.need)continue
  const count=a.n+b.n+c.n,total=Math.round((a.fee+b.fee+c.fee+1300)*10/9)
  candidates++
  if(count<min)min=count
  if(total<cheap)cheap=total
  if(req.count!=null&&count>req.count||req.cents!=null&&total>req.cents)continue
  feasible++
  const vari=(x,y)=>(x.mask&y.mask&0x3f00?0:9)+(x.mask&y.mask&15?0:4)+(x.mask&y.mask&240?0:3)
  const rhythm=vari(a,b)+vari(b,c)+vari(c,a)
  const match=a.score+b.score+c.score
  const score=match+rhythm*.36-count*.00015
  const cost=match*.003-total*.01+rhythm*.003
  const variety=rhythm+match*.05+b.n*.002-count*.00001
  if(score>rank[0]||cost>rank[1]||variety>rank[2]){
   const row={count,cents:total,keys:[a.keys,b.keys,c.keys]}
   if(score>rank[0]){rank[0]=score;winners[0]=row}
   if(cost>rank[1]){rank[1]=cost;winners[1]=row}
   if(variety>rank[2]){rank[2]=variety;winners[2]=row}
  }
 }
 const seen=new Set(),items=[]
 winners.forEach((w,i)=>{
  if(!w||seen.has(String(w.keys)))return
  seen.add(String(w.keys))
  const p=validate(data)
  if(req.style>=0)p.style=styles[req.style]
  p.scenes.forEach((s,j)=>kinds.forEach((k,l)=>s[k]=label(w.keys[j][l])))
  items.push({...w,plan:p,method:['贴近心愿','省预算','丰富轮廓'][i]})
 })
 return {items,min,cheap,candidates,feasible}
}
function make(item){
 const p=validate(item.plan),C=root.StreetSeries
 const themes=[['#126478','#bfdee2','#064253'],['#96365c','#f5d5dc','#672638'],['#376548','#d9e7c1','#214d3a'],['#98542d','#f2ddbd','#654420'],['#2c648a','#dae7f1','#244065'],['#52467e','#dcdaf1','#393260']]
 const style=styles.indexOf(p.style),[color,back,ink]=themes[style]
 const works=p.scenes.map(s=>({...C.regular(keys(s)),name:s.name,source:p.name}))
 const result=C.complete({id:'planned',works,style,name:p.name,caption:p.opening,color,ink,back,arc:[p.opening,...p.scenes.map(v=>v.note)]})
 if(item.count!==result.count||item.cents!==C.quote(result).total_cents)throw Error('实际组装结果与草案用量不同，请重新设计。')
 return result
}
const core={kinds,styles,rows,keys,label,parse,validate,template,search,make}
root.StreetCuratorCore=core
if(typeof module!=='undefined')module.exports=core
})(typeof window==='undefined'?globalThis:window)
