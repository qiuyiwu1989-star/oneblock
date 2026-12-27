;(function(root){
'use strict'
// A local companion can only offer existing activities. No purchases,
// messages, state edits, URLs or automatic tool execution in this plan.
const neighbours=['桃桃','阿澜','小栗']
const objectives=[
 ['dress','换一身衣服','自选发型和衣服，保存人仔。','person','smile',/人仔|打扮|衣服|造型|换装/],
 ['pet','领个小伙伴','在伙伴工坊挑好一只，带它出门。','buddy','paw',/小猫|伙伴工坊|宠物|动物|小狗|兔子/],
 ['bloom','收一粒花种','在花圃照顾花，开花后取一粒种子。','garden','flower',/花|植物|园艺/],
 ['sail','海上送信','给船帆画图案，送一封瓶中信。','sail','sail',/海上|航海|航行|出海|帆船|海风|开船|造船/],
 ['drive','海湾试驾','在造车试驾里跑完任意一条赛道。','drive','car',/车|赛道|驾驶/],
 ['island','搭桥去云端','在云端乐园搭桥，抵达终点。','island','flag',/浮岛|云端|搭桥|跳跃/],
 ['curate','做一次策展人','用小砌策展挑出三栋店，送入展厅。','curate','boxes',/策展|展厅|三栋|三间|开店/],
 ['explore','去一条新街','前往一条起点外的街。','beyond','orbit',/旅行|探险|逛街|远行/],
 ['volume','捏一件小雕塑','用双影造物台，选正侧两面示例并收藏。','volume','scan',/雕塑|塑形|剪影|陶瓶|企鹅/],
 ['shelf','收一张图纸','在作品详情里，把喜欢的图纸保存到作品架。','discoverDesign','shelf',/图纸|作品架|收藏/]
].map(([key,name,note,action,icon,trigger])=>({key,name,note,action,icon,trigger}))
const sets=['海上日出','樱花黄昏','月光森林','极地晴空']
const palettes=[
 [322,1,212,191,25,19,15,4],[29,320,19,4,320,70,15,14],[1,85,322,15,71,288,378,191],[212,322,15,14,191,1,19,25]
]
const moods=[
 ['花瓣留给明天','我想把今天的颜色装进一个小小的春天。','你看，花在我们走过的地方开了。','把这一天夹进书里，明年就知道春天是什么颜色。'],
 ['写给风的路线','沿着海风走，今天的岸边会有新发现。','港口快到了，我把路灯留给了你。','我把这段航程刻在木板上，潮水也洗不掉。'],
 ['没有名字的星','星星也会在白天迷路，一起为它找个家吧。','刚才好像有一颗星落在了你肩上。','我们给这颗星起个名字吧。它今天住进了相框里。']
]
const byName=s=>objectives.find(v=>v.name===s)
function word(s,n){
 if(typeof s!=='string')throw Error('同行计划缺少一句话。')
 s=Array.from(s.normalize('NFC').replace(/[\x00-\x1f\x7f<>&"'`\\\u200b\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('')
 if(!s||/(https?:|data:|street=|token=|[a-f0-9]{40})/i.test(s))throw Error('换一句简短的心愿吧。')
 return s
}
function validate(p){
 if(!p||!sets.includes(p.theme)||!byName(p.first)||!byName(p.second))throw Error('请从已有街坊活动中挑两件事。')
 return {title:word(p.title,12),theme:p.theme,greeting:word(p.greeting,68),first:p.first,second:p.second,middle:word(p.middle,52),closing:word(p.closing,58)}
}
function recipe(host,round=0){
 const lines=moods[host],pair=[[2,1,0,6,7],[3,4,9,7,1],[5,8,0,3,6]][host],v=round%pair.length
 return {title:lines[0],theme:sets[[1,0,2][host]],greeting:lines[1],first:objectives[pair[v]].name,second:objectives[pair[(v+1)%pair.length]].name,middle:lines[2],closing:lines[3]}
}
function adapt(input,wish=''){
 const p=validate(input)
 const matches=objectives.map(v=>({v,i:wish.search(v.trigger)})).filter(x=>x.i>=0).sort((a,b)=>a.i-b.i)
 const deny=matches.filter(({i})=>/不要|不想|别|不喜欢|不愿/.test(wish.slice(Math.max(0,i-3),i))).map(({v})=>v.name)
 const likes=matches.map(({v})=>v.name)
 const options=[...new Set([...likes,p.first,p.second,...objectives.map(v=>v.name)])].filter(s=>!deny.includes(s))
 if(options.length<2)throw Error('这次没找到两项喜欢的活动，换个愿望再试。')
 p.first=options[0];p.second=options[1]
 const theme=[/日出|海边|朝阳/,/樱花|落日|黄昏/,/月光|森林|星夜/,/极地|雪山|北极/].findIndex(r=>r.test(wish))
 if(theme>=0)p.theme=sets[theme]
 return p
}
function progress(trip,key,now){
 if(!trip||trip.claimed)return trip
 const goals=[trip.plan.first,trip.plan.second],n=goals.findIndex(s=>byName(s)?.key===key)
 if(n===-1||trip.done[n])return trip
 const done=trip.done.slice()
 done[n]=now
 return {...trip,done}
}
// Two original miniature portraits, front faces built as stud runs.
// The two-stud scene wall is cross-bonded with staggered courses.
function gift(me,friend,theme=0){
 const {parts,brick:b,plate:p,tile:t,finish,strip}=root.brickwork(root.B,19)
 const [sky,deep,cloud,sun,edge,ridge,snow,accent]=palettes[theme]
 p(19,0,0,1,16,12);p(19,0,12,1,16,2)
 t(15,0,14,1,16,2)
 for(const z of [0,2,4,6,8,10,12])p(deep,0,z,2,16,2,z%4===2)
 for(const x of [0,4,8,12])p(15,x,0,3,4,8)
 for(const x of [0,6,10])p(15,x,8,3,x===6?4:6,6)
 // A 16 stud polaroid. The portrait is entirely made of standard pieces.
 const ridges=[6,5,4,3,2,2,1,2,3,4,6,7,6,4]
 for(let j=0;j<12;j++){
  const y=4+j*3+Math.floor(j/4)
  const row=[deep]
  for(let i=0;i<14;i++){
   const h=ridges[i],d=Math.hypot((i-6.8)*.9,(j-8.1)*1.13)
   const color=d<2.55?(j<8?edge:sun):j===h&&h>=5?snow:
    j<=h?(j<=2?deep:ridge):j===8&&i<4||j===9&&i>10||j===7&&i>7&&i<12?cloud:sky
   row.push(color)
  }
  row.push(deep)
  // Ties behind the picture alternate the long seam.
  if(j%2){b(deep,0,0,y,8);b(deep,8,0,y,8)}
  else{b(deep,0,0,y,4);b(deep,4,0,y,8);b(deep,12,0,y,4)}
  strip(row,0,1,y)
  if(j===3||j===7)p(j===3?ridge:sky,0,0,y+3,16,2)
 }
 p(deep,0,0,42,16,2);p(cloud,0,0,43,16,2,true);t(deep,0,0,44,16,2)
 for(const x of [0,14]){
  p(288,x,2,4,2,2);p(2,x,2,5,2,2);p(27,x,2,6,2,2);p(sun,x+1,2,7)
 }
 t(19,2,2,4,12,2)
 for(const z of [4,11])t(cloud,0,z,4,16)
 t(cloud,0,12,4,16)
 for(const x of [0,7,15])p(deep,x,5,4,x===7?2:1,6)
 for(const x of [0,7,15])t(cloud,x,5,5,x===7?2:1,6)
 function portrait(a,x){
  const {hair:H,face:F,shirt:T,pants:P,style,detail,glasses}=a
  const W=T===15?19:15
  p(71,x,5,4,6,6)
  for(const u of [x+1,x+3]){
   p(0,u,6,5,2,4);p(15,u,6,6,2,4)
   b(P,u,6,7,2,3)
   t(15,u,9,7,2)
  }
  p(P,x+1,6,10,4,3)
  for(const z of [6,8]){
   const d=z===6?2:1
   p(T,x,z,11,3,d);p(T,x+3,z,11,3,d)
  }
  b(T,x+1,6,12,4,2);b(F,x,6,12,1,2);b(F,x+5,6,12,1,2)
  strip(detail==='stripe'?[F,W,W,W,W,F]:detail==='jacket'?[F,T,W,W,T,F]:[F,T,T,T,T,F],x,8,12)
  b(T,x,6,15,6,2)
  strip([T,T,F,F,T,T],x,8,15)
  for(const u of [0,2,4])p(F,x+u,5,18,2,4)
  p(F,x,5,19,6,4)
  b(H,x,5,20,6);b(F,x,6,20,6,2)
  const sides=style==='long'?H:F
  strip([sides,F,F===70?0:70,F===70?0:70,F,sides],x,8,20,1,'Plate')
  p(F,x,8,21,6);p(glasses?0:F,x,8,22,6)
  b(H,x,5,23,6)
  b(F,x,6,23,6,2)
  strip(glasses?[72,0,72,72,0,72]:[sides,0,F,F,0,sides],x,8,23)
  p(H,x,5,26,6,3);p(glasses?0:F,x,8,26,6)
  b(H,x,5,27,6,3)
  strip(style==='side'?[H,H,H,F,F,H]:[H,F,F,F,F,H],x,8,27)
  const top=style==='cap'?T:H
  p(top,x,5,30,6,4)
  p(top,x,5,31,6,4,true)
  if(style==='cap')p(T,x,8,32,6,2)
  p(top,x+1,5,32,4,style==='cap'?3:4)
  if(style==='bun'){b(H,x+2,5,33,2,2);t(accent,x+2,5,36,2,2)}
 }
 portrait(me,1);portrait(friend,9)
 t(15,0,13,4,16)
 return {name:sets[theme]+' · 同行相框',source:'街坊同行',parts:finish()}
}
const api={neighbours,objectives,sets,recipe,adapt,validate,byName,progress,gift}
root.StreetOutingCore=api
if(typeof module!=='undefined')module.exports=api
})(typeof window==='undefined'?globalThis:window)
