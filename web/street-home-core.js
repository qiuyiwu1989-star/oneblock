// Local/host shared grammar. Text may only name one of the registered rooms.
// Geometry, price and layout checks are strictly outside the language model.
;(function(root){
'use strict'
const styles=['林间山屋','蓝湾别墅','街角洋房','花庭小筑'],palette=['奶油红','薄荷湖','杏桃粉','海盐蓝','蜂蜜黄','紫藤花'],rooms=['客厅','厨房','画室','卧室','书房','琴房']
const fields={house:styles,palette,lower:rooms,upper:rooms}
const notes=[
 '沙发垫下有枚纽扣。缝回布偶的外套，刚刚好。',
 '小火慢慢炖。你在窗台上种的罗勒终于派上了用场。',
 '画纸被风吹起一角。索性把风也画进去吧。',
 '枕下藏着一片纸折的小船。梦里的海，刚刚涨潮。',
 '上次没读完的那一页，夹着一片已经变红的叶子。',
 '窗外的小鸟歪着脑袋，等你按下最后一颗键。'
]
const story=[
 ['枕木山居','雪悄悄落在屋脊上，壁炉旁还有一双没烤干的小手套。'],
 ['八月潮汐','你说想住在能听见船笛的地方。第二天，岸边多了这扇窗。'],
 ['晚风来敲门','下午四点，斜对面的街灯总会比约好的人先到。'],
 ['花落半窗','院子里来了一只小蜜蜂。它把春天记得比谁都牢。']
]
const lookup={
 house:[/山屋|木屋|森林|树屋|雪山|露营|松林/,/海边|蓝湾|别墅|海景|海滨|灯塔|海岸|海岛/,/街角|洋房|城市|小镇|闹市|公寓/,/花庭|花房|花园|小筑|庭院|花海|庭园/],
 palette:[/奶油红|红色|红屋顶|红顶|大红/,/薄荷|湖绿|绿色|绿顶|青色/,/粉色|粉红|杏桃|樱花|桃粉/,/海盐蓝|蓝色|蓝顶|蓝白|深蓝/,/蜂蜜|黄[色墙顶]|暖黄|橙色|金黄/,/紫藤|紫色|丁香|紫墙/],
 rooms:[/客厅|会客|沙发|起居/,/厨房|做[饭菜]|烹饪|煮|烤箱|美食/,/画室|画画|油画|绘画|写生/,/卧室|小床|睡觉|睡房|寝室/,/书房|阅读|图书馆|看书|读书|书屋/,/琴房|琴室|钢琴|弹琴|音乐|练琴/]
}
function words(s,n){
 if(typeof s!=='string'||/https?:|data:|street=|[a-f0-9]{40}/i.test(s))throw Error('请用一段不含链接的文字描述房子。')
 const out=Array.from(s.normalize('NFC').replace(/[\x00-\x1f\x7f<>&"'`\\\u200b\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('')
 if(!out)throw Error('给这间小屋留一句话吧。')
 return out
}
function validate(v){
 const m={}
 for(const [key,choices] of Object.entries(fields)){
  if(!choices.includes(v?.[key]))throw Error('选择的房间或风格不在当前设计库里。')
  m[key]=v[key]
 }
 return {...m,title:words(v.title,12),intro:words(v.intro,62),first:words(v.first,62),second:words(v.second,62)}
}
function draft(house=0,color=0,lower=1,upper=3){
 return validate({house:styles[house],palette:palette[color],lower:rooms[lower],upper:rooms[upper],
  title:story[house][0],intro:story[house][1],first:notes[lower],second:notes[upper]})
}
function update(input,key,value,preserve=false){
 const next=validate({...input,[key]:value})
 if(input[key]!==next[key]&&!preserve){
  if(key==='lower')next.first=notes[rooms.indexOf(next.lower)]
  if(key==='upper')next.second=notes[rooms.indexOf(next.upper)]
  if(key==='house')[next.title,next.intro]=story[styles.indexOf(value)]
 }
 return next
}
function intent(wish){
 const out={},results=[]
 const list=(key,labels)=>{
  const positions=[]
  lookup[key].forEach((pattern,i)=>{
   for(const found of wish.matchAll(new RegExp(pattern,'g'))){
    if(/不[要想]|不要再|不要做|取消|去掉|别用/.test(wish.slice(Math.max(0,found.index-3),found.index)))continue
    positions.push({i:found.index,v:labels[i],end:found.index+found[0].length})
   }
  })
  return positions.sort((a,b)=>a.i-b.i)
 }
 for(const k of ['house','palette']){
  const candidates=list(k,fields[k]);if(candidates.length)out[k]=candidates.at(-1).v
 }
 let last=0
 for(const {i,v,end} of list('rooms',rooms)){
  const prefix=wish.slice(last,i)
  const floor=prefix.match(/(?:楼上|楼下|[一二12两][楼层]|底层|[12]F)/gi)?.at(-1)
  if(floor)out[/上|[二2两]/.test(floor)?'upper':'lower']=v
  else results.push(v)
  last=end
 }
 for(const k of ['lower','upper'])if(!out[k]&&results.length)out[k]=results.shift()
 return out
}
function adapt(original,proposal,wish='',locks={}){
 let v=validate(proposal)
 const explicit=intent(wish)
 for(const k of Object.keys(fields)){
  const target=locks[k]?original[k]:explicit[k]
  if(target&&target!==v[k])v=update(v,k,target)
 }
 return v
}
function config(v,lib=root.StreetDollhouse){
 const g=validate(v)
 return {house:lib.houses[styles.indexOf(g.house)].id,palette:lib.palettes[palette.indexOf(g.palette)].id,
  lower:lib.rooms[rooms.indexOf(g.lower)].id,upper:lib.rooms[rooms.indexOf(g.upper)].id}
}
function make(plan){
 const d=root.StreetDollhouse.build(config(plan))
 if(!d.check.ok||d.check.warnings.length)throw Error('这个组合的连接还需调整，换一个造型试试。')
 return {...d,name:plan.title,source:'我的积木家',notes:[plan.first,plan.second],revision:root.B.revision(d.parts)}
}
const api={validate,draft,intent,config,make,update,adapt,fields,rooms,palette,styles,notes,words}
root.HomeDesign=api
if(typeof module!=='undefined')module.exports=api
})(typeof window==='undefined'?globalThis:window)
