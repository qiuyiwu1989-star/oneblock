// Shared design grammar for a walking buddy, a tabletop set and a detachable
// shop sign. Only the eight enum fields below may cross a multiplayer boundary.
;(function(root){
'use strict'
const species=['小猫','长耳兔','小熊','柴犬','幼龙','企鹅','小鹿','浣熊']
const shades={'橘黄':25,'米色':19,'奶白':15,'玫粉':29,'灰蓝':71,'紫罗兰':85,'巧克力':70,'草绿':2,'晴空蓝':322,'薄荷绿':378,'海军蓝':1,'炭黑':0}
const inks={'樱桃红':4,'向日黄':14,'松绿':288,'湖蓝':322,'夜蓝':1,'梅紫':85,'珊瑚粉':29,'青柠':27,'白色':15}
const patterns=['纯色','斑点','条纹','面罩']
const crowns=['小花','树芽','星冠','针织帽','无']
const outfits=['围巾','背带裤','水手服','爱心']
const shops=['时光照相馆','邮局','剧院','旅店'],floors=['画室','书房','排练室','地图室']
const shopIds=['portrait@1','post@1','tide-theatre@1','pilot-inn@1']
const floorIds=['atelier@1','reading@1','whale-studio@1','chart-room@1']
const enums={species,fur:Object.keys(shades),ink:Object.keys(inks),pattern:patterns,crown:crowns,outfit:outfits,shop:shops,floor:floors}
const initial={species:'小猫',fur:'橘黄',ink:'湖蓝',pattern:'条纹',crown:'树芽',outfit:'背带裤',shop:'时光照相馆',floor:'画室'}
const words=(v,n)=>String(typeof v==='string'?v:'').normalize('NFC').replace(/[\x00-\x1f\x7f<>\\&"'\x60\u200b\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n)
function shape(a){
 const result={}
 for(const [key,allowed] of Object.entries(enums)){
  if(!allowed.includes(a?.[key]))throw Error('请重新选择伙伴的造型、配色或店铺。')
  result[key]=a[key]
 }
 return result
}
function validate(a){
 const name=words(a?.name,8),story=words(a?.story,68)
 if(!name||!story)throw Error('伙伴需要名字和故事。')
 return {name,story,...shape(a)}
}
function pick(seed=0,spec={}){
 function next(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
 const out={}
 for(const [key,list] of Object.entries(enums))out[key]=list[next(list.length)]
 const a=shape({...out,...spec}),names=['白桃','花生','日落','奶酪','铃兰','松饼','焦糖','金桔','棉糖','银杏','小满','布丁']
 const habits=['每天日出前，都会跑来给橱窗里的花浇水。','喜欢收集海风，想装满一百个瓶子送给新街坊。','喜欢在屋顶认星星，今天想陪你多走两步。','刚用两块砖换来一张地图，正等你带它去远行。']
 return {...a,name:names[next(names.length)],story:habits[next(habits.length)]}
}
function figure(input){
 const s=shape(input),skin=shades[s.fur],ink=inks[s.ink]
 const {brick:b,plate:p,strip,tile:t,parts}=root.brickwork(root.B)
 const white=15,cream=skin===15?19:15,black=0,pink=29,rose=4,wood=70
 const dark=skin===0?72:({25:484,19:70,15:71,29:320,71:72,85:1,70:28,2:288,322:1,378:2,1:0}[skin])
 const cat=s.species==='小猫',bunny=s.species==='长耳兔',bear=s.species==='小熊',deer=s.species==='小鹿',dragon=s.species==='幼龙',peng=s.species==='企鹅',dog=s.species==='柴犬'
 const mask=s.pattern==='面罩'||s.species==='浣熊'
 const stripes=s.pattern==='条纹',spots=s.pattern==='斑点'
 // Legs and a rigid cross plate. The two outside runs bridge the feet.
 for(const x of [4,9]){
  b(skin,x,4,0,3,3);b(peng?25:cream,x,7,0,3,2)
 }
 for(const z of [4,6])p(skin,4,z,3,8,2)
 p(cream,4,8,3,8)
 for(let i=0;i<2;i++){
  const y=4+i*3
  b(s.outfit==='围巾'?skin:ink,5,4,y,6,3,!!i)
  const belly=s.outfit==='背带裤'?(i?[cream,ink,white,white,ink,cream]:[ink,ink,ink,ink,ink,ink]):
   s.outfit==='水手服'?(i?[ink,ink,white,white,ink,ink]:[white,white,ink,ink,white,white]):
   s.outfit==='爱心'?(i?[ink,ink,cream,cream,ink,ink]:[cream,ink,ink,ink,ink,cream]):
   i?[ink,ink,ink,ink,ink,ink]:[ink,cream,cream,cream,ink,cream]
  strip(belly,5,7,y,2)
  for(const x of [4,11])b(i?skin:cream,x,5,y,1,3)
 }
 // Each overhanging eye and muzzle attaches to a full stud row.
 p(ink,4,4,10,8,4);p(ink,4,8,10,8)
 for(const x of [3,11]){p(skin,x,4,11,2,2);p(skin,x,6,11,2,3)}
 p(skin,5,4,11,6,5)
 for(const z of [3,5,7]){
  p(skin,3,z,12,4,2);p(skin,7,z,12,2,2);p(skin,9,z,12,4,2)
 }
 for(let i=0;i<4;i++){
  const y=13+3*i
  b(skin,3,3,y,10,4,!!(i%2))
  b(stripes&&i%2?dark:skin,3,7,y,10)
 }
 const edge=mask?dark:skin,pad=peng||dog||cat||deer?cream:skin
 // Build the dimensional muzzle separately, between the left and right eye.
 strip([skin,pad,cream,cream,cream,cream,cream,cream,pad,skin],3,8,13)
 for(const x of [3,9]){
  strip(x===3?[edge,pink,pink,cream]:[cream,pink,pink,edge],x,8,16,1,'Plate')
  strip(x===3?[edge,pad,black,cream]:[cream,black,pad,edge],x,8,17,1,'Plate')
  strip(x===3?[edge,pad,black,cream]:[cream,black,pad,edge],x,8,18,1,'Plate')
  strip(x===3?[edge,pad,black,cream]:[cream,black,pad,edge],x,8,19,1,'Plate')
  strip(x===3?[edge,pad,white,cream]:[cream,white,pad,edge],x,8,20,1,'Plate')
  strip(x===3?[edge,pad,pad,cream]:[cream,pad,pad,edge],x,8,21,1,'Plate')
 }
 p(cream,7,8,16,2,2)
 p(peng?25:bunny?pink:black,7,8,17,2,2)
 t(peng?191:bunny?pink:72,7,9,18,2)
 p(cream,7,8,18,2);b(peng?white:skin,7,8,19,2)
 const brow=spots?[skin,dark,dark,skin,skin,skin,skin,skin,dark,skin]:stripes?[skin,skin,dark,skin,dark,dark,skin,dark,skin,skin]:[skin,skin,skin,skin,skin,skin,skin,skin,skin,skin]
 strip(brow,3,8,22)
 p(skin,3,3,25,10,6);p(skin,4,3,26,8,6,true)
 // Ears, horns and the hat occupy non-overlapping columns.
 for(const x of [4,10]){
  const side=x===4?4:11,inner=x===4?5:10
  if(deer||dragon){
   const horn=deer?wood:191
   b(horn,x,4,27,2,2);b(horn,side,4,30,1,2)
   if(deer)b(horn,inner,5,30)
   t(cream,side,4,33,1,2)
   p(skin,x,6,27,2,2);t(cream,x,6,28,2,2)
  }else if(bunny){
   b(skin,x,4,27,2,2)
   for(const y of [27,30,33]){
    if(y>27)b(skin,x,4,y,2,2)
    b(skin,side,6,y);b(pink,inner,6,y)
   }
   p(skin,x,4,36,2,3);t(cream,x,4,37,2,3)
  }else if(!peng){
   const ear=dog||bear?dark:skin
   b(ear,x,4,27,2,2)
   b(ear,side,6,27);b(cat?pink:cream,inner,6,27)
   p(ear,x,4,30,2,3)
   if(cat||dog)b(ear,side,4,31,1,2)
   else t(ear,x,4,31,2,2)
  }else t(skin,x,4,27,2,3)
 }
 if(s.crown==='树芽'){
  b(2,7,5,27,2,2)
  p(27,6,5,30,2,2);p(2,8,5,30,2,2)
  t(27,6,5,31,1,2);p(27,8,5,31,2,2)
 }else if(s.crown==='小花'){
  p(2,6,4,27,4,4)
  for(const x of [6,9])p(pink,x,5,28,1,2)
  for(const z of [4,7])p(pink,7,z,28,2,1)
  p(191,7,5,28,2,2);t(14,7,5,29,2,2)
 }else if(s.crown==='星冠'){
  b(191,6,4,27,4,2);p(14,6,4,30,4,2)
  for(const x of [6,9])p(14,x,4,31,1,2)
  t(rose,7,4,31,2,2)
 }else if(s.crown==='针织帽'){
  p(ink,6,3,27,4,5);b(ink,6,3,28,4,4)
  p(white,7,4,31,2,2);t(white,7,4,32,2,2)
 }else t(skin,6,5,27,4,2)
 if(peng){
  for(const x of [3,12])b(skin,x,4,26,1,3)
 }
 const rows=parts.slice(1).sort((a,b)=>a.y-b.y)
 return {parts:rows}
}
function build(input){
 const s=validate(input),pet=figure(s).parts
 const {brick:b,plate:p,tile:t,finish,parts}=root.brickwork(root.B,378)
 t(71,0,14,1,16,2);t(15,0,13,1,16)
 p(19,2,2,1,12,10)
 p(inks[s.ink],3,2,2,10,10)
 p(15,3,2,3,10,10,true)
 for(const z of [2,10])t(19,3,z,4,10,2)
 for(const x of [1,14]){
  p(2,x,5,1,1,2)
  const side=x===1?1:14
  // Flowers sit on the outer grass cells clear of the display base.
  b(2,side,10,1,1,2);p(27,side,10,4,1,2);p(29,side,10,5);p(191,side,11,5)
 }
 parts.push(...pet.map(a=>({...a,y:a.y+4})))
 return {name:s.name+'的花园',source:'伙伴工坊',parts:finish()}
}
function rooftop(input){
 const s=validate(input),K=root.StreetKits,pet=figure(s).parts
 const key='buddy-'+root.B.revision(pet)
 const sign={id:key,kind:'roof',version:1,name:s.name+'招牌',title:s.name+'的'+s.shop,c:inks[s.ink],story:s.story,custom:true,
  make({put,p,t}){
   p(inks[s.ink],2,2,0,12,8);p(15,2,2,1,12,8)
   for(const x of [2,12])t(inks[s.ink],x,2,2,2,8)
   for(const part of pet)put({...part,y:part.y+2})
  }}
 const keys=[shopIds[shops.indexOf(s.shop)],floorIds[floors.indexOf(s.floor)],key+'@1']
 const work=K.build(keys,sign)
 if(!work.check.ok||work.check.warnings.length)throw Error('屋顶需要重新配合，请换一种搭配。')
 return work
}
const api={enums,initial,shades,inks,pick,shape,validate,figure,build,rooftop}
root.BuddyCore=api
if(typeof module!=='undefined')module.exports=api
})(typeof window==='undefined'?globalThis:window)
