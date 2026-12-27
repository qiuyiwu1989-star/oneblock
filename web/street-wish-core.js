// A wish can only choose witnessed catalog options and short fiction.
// No host command, URL, account, bill, coordinate or share action is in the plan.
;(function(root){
'use strict'
const node=typeof module==='object'&&module.exports
const H=node?require('./street-home-core.js'):root.HomeDesign
const P=node?require('./street-buddy-core.js'):root.BuddyCore
const G=node?require('./street-garden-core.js'):root.StreetGardenCore
const styles=['海湾','樱花','森野','金秋','雪原','星夜']
const choices={style:styles,...H.fields,species:P.enums.species,fur:P.enums.fur,outfit:P.enums.outfit,flower:G.enums.flower,petal:G.enums.petal}
const words={title:12,pet:6,place:9,opening:38,first:52,second:52,third:52}
const prompts=[
 '在海边开一间带厨房和书房的蓝色别墅，和白猫等外婆回来，窗边有向日葵。',
 '想住在樱花树下的粉色小屋。兔子替我看画室，二楼弹琴，窗前种白色郁金香。',
 '在雪原造一栋红顶木屋，企鹅给我送来一枚藏在铃兰里的星星。',
 '森林里的花园，绿色的房子，棕色小熊和雏菊。晚饭后读故事，再一起睡着。',
 '和一只穿水手服的幼龙，住进星夜的紫色洋房，养一盆晴空蓝的星星花。'
]
const bases=[
 ['风等一家人','海湾','蓝湾别墅','海盐蓝','厨房','书房','小猫','奶白','围巾','向日葵','向阳黄','盐糖','外婆的厨房','海风把一张写了一半的菜谱吹进了花园。','我用爪子压住了纸角。你看，背面有一枚熟悉的指印。','好些年没人动过的汤锅里，放着一根系红绳的汤勺。','最后一句藏在花盆下，写的是「水滚了就回家吧」。'],
 ['春天借住一天','樱花','花庭小筑','杏桃粉','画室','琴房','长耳兔','玫粉','背带裤','郁金香','雪白','绒绒','花间留白','春天来借一间房，只说住一晚。','我找到一把粉红小钥匙，钥匙齿上多了一片花瓣。','画纸上留着昨晚的风。窗台上，一排脚印奔向花园。','春天退了房，把整座花园的花期留给了我们。'],
 ['寄往初雪','雪原','林间山屋','奶油红','客厅','卧室','企鹅','炭黑','围巾','铃兰','雪白','团雪','雪线小屋','雪地里有一排倒着走的脚印。','我倒着走，是因为不想让你找到藏在背后的礼物。','壁炉旁留了一只没系好的小布袋。里面装的是一阵铃声。','花朵低了低头，一颗小星星落进你的手心。'],
 ['树荫收藏室','森野','花庭小筑','薄荷湖','书房','卧室','小熊','巧克力','背带裤','雏菊','雪白','榛果','树影书屋','有人每天傍晚给树写一封信。','我收了三十片不同的叶子，每片都夹着一段小故事。','最后一页还空着。用铅笔涂一涂，纸上现出一幅地图。','那棵树也回信了。它把字写在了第一朵花里。'],
 ['夜航小憩','星夜','街角洋房','紫藤花','客厅','琴房','幼龙','薄荷绿','水手服','星星花','晴空蓝','泡泡','月光公寓','有一艘船在月亮上搁浅了。','不必担心，我带着一大口气。我们来给船帆吹点风。','杯底有一片小海，月亮在海上轻轻晃了一下。','花托里还剩一滴海水。把它还给天空，船就能出发。']
]
const groups=[['species','fur','outfit','pet'],['house','palette','lower','upper','place'],['flower','petal'],['style','title','opening','first','second','third']]
function validate(input){
 const data={}
 for(const [k,values] of Object.entries(choices)){
  if(!values.includes(input?.[k]))throw Error('请检查'+k+'选项。')
  data[k]=input[k]
 }
 for(const [k,n] of Object.entries(words))data[k]=H.words(input[k],n)
 return data
}
function recipe(i=0){
 const [title,style,house,palette,lower,upper,species,fur,outfit,flower,petal,pet,place,opening,first,second,third]=bases[i%bases.length]
 return validate({title,style,house,palette,lower,upper,species,fur,outfit,flower,petal,pet,place,opening,first,second,third})
}
const styleWords=[/海边|海风|灯塔|航海|海湾|海岛|海岸/,/樱花|花海|春天/,/森林|林间|森野|树荫/,/金秋|秋天|秋日|枫叶/,/雪山|雪原|大雪|冬天|冬日/,/天文|星空|星夜|银河|太空|宇宙/]
const animals=[/猫|喵/,/兔/,/小熊|棕熊|白熊|黑熊|狗熊/,/狗|柴犬|小犬/,/小龙|幼龙|飞龙/,/企鹅/,/小鹿|驯鹿/,/浣熊/]
const colors={'橘':'橘黄','橙':'橘黄','白':'奶白','棕':'巧克力','黑':'炭黑','绿':'草绿','粉':'玫粉','蓝':'晴空蓝','紫':'紫罗兰','灰':'灰蓝'}
function direct(wish){
 const out={}
 const stylesIx=styleWords.findIndex(v=>v.test(wish))
 if(stylesIx>=0)out.style=styles[stylesIx]
 // Isolate colour names near pets and flowers. A blue house and a white cat
 // should not accidentally produce a white house or a blue sunflower.
 let stripped=wish
 const match=animals.map(v=>wish.match(v)).filter(Boolean).sort((a,b)=>a.index-b.index)[0]
 if(match){
  out.species=choices.species[animals.findIndex(v=>v.test(match[0]))]
  const col=wish.slice(0,match.index).match(/([橘橙白棕黑绿粉蓝紫灰])色?的?小?$/)
  if(col)out.fur=colors[col[1]]
  stripped=wish.slice(0,match.index-(col?.[0].length||0))+wish.slice(match.index+match[0].length)
 }
 const flowers=choices.flower.find(s=>wish.includes(s))
 if(flowers){
  out.flower=flowers
  const col=wish.slice(0,wish.indexOf(flowers)).match(/(向阳黄|桃粉|樱桃红|晴空蓝|雪白|紫藤|金橙|薄荷|极夜蓝|春绿|[红黄蓝白粉橘橙绿紫])色?的?$/)
  if(col){
   const name=col[1]
   out.petal=choices.petal.includes(name)?name:({'红':'樱桃红','黄':'向阳黄','绿':'春绿','白':'雪白','蓝':'晴空蓝','粉':'桃粉','橙':'金橙','橘':'金橙','紫':'紫藤'})[name]
   stripped=stripped.replace(col[0]+flowers,'')
  }
 }
 const outfit=choices.outfit.find(s=>wish.includes(s))
 if(outfit)out.outfit=outfit
 const custom=wish.match(/(?:街名叫|街区叫|街叫|街名)[「“]?([\u4e00-\u9fff\w]{1,10})/)
 if(custom)out.title=custom[1]
 const spec=H.intent(stripped)
 if(spec.palette==='杏桃粉'&&/樱花/.test(stripped)&&!/粉|桃色/.test(stripped))delete spec.palette
 if(/海边|海岸|海景|海岛/.test(stripped)&&/木屋|山屋|花庭|洋房/.test(stripped)){
  if(/洋房/.test(stripped))spec.house='街角洋房'
  else if(/木屋|山屋/.test(stripped))spec.house='林间山屋'
  else spec.house='花庭小筑'
 }
 return {...out,...spec}
}
function steer(input,wish,old,locks){
 const proposal={...validate(input),...direct(wish)}
 if(old)for(const idx of locks)for(const key of groups[idx]||[])proposal[key]=old[key]
 return validate(proposal)
}
function quick(phrase,old,locks=[],round=0){
 const forced=direct(phrase),i=prompts.indexOf(phrase)
 const match=['海湾','樱花','雪原','森野','星夜'].indexOf(forced.style)
 let initial=i>=0?i:match>=0?match:round%5
 const base=old&&!/(全新|重来|重新设计)/.test(phrase)&&i<0?old:recipe(initial)
 return steer(base,phrase,old,locks)
}
function compile(input){
 const data=validate(input),style=styles.indexOf(data.style)
 const home={...data,title:data.place,intro:data.opening,first:H.notes[H.rooms.indexOf(data.lower)],second:H.notes[H.rooms.indexOf(data.upper)]}
 const prefs=H.validate(home),house=H.make(prefs)
 const kind=choices.species.indexOf(data.species)
 const pet=P.validate({...P.initial,name:data.pet,story:data.first,species:data.species,fur:data.fur,outfit:data.outfit,
  ink:['湖蓝','樱桃红','向日黄','松绿','梅紫','珊瑚粉','夜蓝','青柠'][kind],crown:['树芽','小花','针织帽','无','星冠','针织帽','小花','无'][kind],
  pattern:['纯色','斑点','纯色','面罩','斑点','纯色','斑点','面罩'][kind],shop:['旅店','时光照相馆','邮局','剧院'][kind%4]})
 const seed=G.seed({...G.presets[G.enums.flower.indexOf(data.flower)],petal:data.petal})
 const friend=P.build(pet),flower=G.kit(seed)
 const works=[{...friend,story:data.first},{...house,story:data.second},{...flower,story:data.third}]
 for(const f of works){
  const checked=root.streetReview(f.parts)
  if(checked.checks.length)throw Error(f.name+'的一处连接还需要调整，请换一组设计。')
 }
 const back=['#c7e7e5','#f5deda','#e0e8cf','#f7e1c6','#d3e6f3','#d9d8ed'][style]
 const set=root.StreetSeries.complete({id:'wish',works,style,name:data.title,caption:data.opening,
  arc:[data.opening,data.first,data.second,data.third],back,color:'#206459',ink:'#123f48'})
 return {set,seed,pet,house,prefs,quote:root.StreetSeries.quote(set)}
}
const core={validate,recipe,steer,quick,compile,choices,words,groups,prompts,direct}
root.WishStreet=core
if(node)module.exports=core
})(typeof window==='undefined'?globalThis:window)
