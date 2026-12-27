// Three neighbouring 16×16 sets. The plinth, shadows and guides are never
// part of the manifest. The same three checked arrays feed the exhibit,
// the playable street and the order snapshots.
;(function(root){
'use strict'
const series=[
 {id:'tide',name:'潮汐嘉年华',color:'#126478',back:'#bfdee2',ink:'#064253',style:0,caption:'一艘晚到的飞艇，一场等你的演出。',
  kits:['pilot-inn atelier airship','tide-theatre chart-room sky-wheel','post whale-studio blue-whale'],
  titles:['云帆旅店','潮声大剧院','鲸歌邮局'],
  arc:['末班飞艇迟到了，摩天轮还在为谁转？','我在旅店北窗留了盏灯。迟到的小乘客，怀里抱着一个空罐头。','罐头在舞台上打开，里面是去年夏天的第一声浪。全场忽然安静了。','小乘客是住在城里的鲸。我把海声寄给它，它又带回来唱给我们听。']},
 {id:'letters',name:'寄往星空',color:'#52467e',back:'#dcdaf1',ink:'#393260',style:5,caption:'邮局收到一封信，收件人住在月亮背面。',
  kits:['post reading letter','portrait reading orbital','portrait atelier camera'],
  titles:['月台邮局','深夜天文台','时光照相馆'],
  arc:['邮局收到一封信，收件人住在月亮背面。','信封没写门牌，只有一张昨天的月亮。我让邮差带它去天文台。','我比过每一座环形山。这张照片里被月光照亮的，其实是一枚纽扣。','丢纽扣的小姑娘在橱窗前等了三天。我把信交给她，她抱紧了布偶。']},
 {id:'friends',name:'森林合伙人',color:'#376548',back:'#d9e7c1',ink:'#214d3a',style:2,caption:'三位新店主约好，今天只招待第一次来的客人。',
  titles:['松饼书铺','金桔照相馆','团子的旅店'],buddies:[
   ['小熊','巧克力','向日黄','邮局','书房','松饼'],['小猫','橘黄','湖蓝','时光照相馆','画室','金桔'],['长耳兔','奶白','珊瑚粉','旅店','地图室','团子']],
  arc:['每位初来此地的客人，都会收到一张自己的老照片。','我在书页里夹了一张没有人的相纸，把它交给了金桔。','我请客人回想第一次独自出门的早晨。显影时，相纸上慢慢长出了树。','树下那个背着书包的小人就是你。那条小路绕过山坡，正好通往我们的店。']},
 {id:'garden',name:'花事三月',color:'#983d53',back:'#f4dbd5',ink:'#663441',style:1,caption:'把三朵永不枯萎的花，留给经过窗前的人。',
  flowers:[4,0,2],arc:['最后一场春雨只落在一片花瓣上。','我把唯一的一滴雨留在茶花心里，托小蜜蜂捎给太阳。','它在我身上转了半圈，朝向海湾，种子上就多了一个小小的光点。','风把光点送到窗前。你还记得那只用放大镜看雨的眼睛吗？']},
 {id:'rain',name:'江南雨巷',color:'#264f54',back:'#d7e6e0',ink:'#193e45',style:1,caption:'一壶春茶隔着石桥，等一把红伞回家。',
  arc:['雨停以后，桥边还撑着一把红伞。','我给一位老客人留了靠窗的座位。每逢落雨，他就支起一把红伞。','我在桥下捡到半张伞样，画着一叶小舟。原来他是岸边最后一个摆渡人。','从前没有桥，船家就用红伞替孩子们挡雨。今天他要带着新伞走过自己捐建的桥。']},
 {id:'starport',name:'星海天文港',color:'#55428b',back:'#d8d9f1',ink:'#28234a',style:5,caption:'每晚十点，环线列车都多停一站。',
  arc:['今夜，有一位旅客的车票上只画了一颗星。','我在天文台查到了那颗星，离我们一万年。可桌上的小行星模型，摸起来还是热的。','我把两只小金箱搬上列车。第一只装着它的昨天，第二只轻飘飘的。','指挥台亮起三盏灯，飞船舱门打开。原来它来接明天的自己，一起回家。']}
]
function options(){return series.filter(v=>(v.id!=='rain'||root.StreetJiangnan)&&(v.id!=='starport'||root.StreetStarlight))}
function regular(keys){
 const w=root.StreetKits.build(keys.map(k=>k.includes('@')?k:k+'@1'))
 if(!w.check.ok||w.check.warnings.length)throw Error('这套组合需要重新试拼。')
 return {...w,story:w.modules.map(m=>m.name).join(' · ')}
}
function decorate(w){
 const parts=w.parts,check=root.B.check(parts)
 if(parts.length<2)throw Error('请选一件包含主体的作品。')
 const ranges=w.ranges||[parts]
 const doc=root.B.pack(0,0,parts)
 if(!ranges.length||ranges.flat().length!==parts.length||root.B.revision(ranges.flat())!==doc.revision)throw Error('分层与原版图纸不一致。')
 return {...w,ranges,revision:doc.revision,check,steps:doc.steps.length,types:doc.bom.length,mm:Math.round(check.max*32)/10}
}
function complete(data){
 const works=data.works.map(decorate)
 if(works.length!==3)throw Error('系列需要三件作品。')
 const count=works.reduce((n,w)=>n+w.parts.length,0)
 const sku=new Set(works.flatMap(w=>w.parts).map(p=>p.id+'/'+p.color)).size
 const steps=works.reduce((n,w)=>n+w.steps,0)
 const high=Math.max(...works.map(w=>w.mm))
 return {...data,works,count,sku,steps,high}
}
function curated(key){
 const v=options().find(w=>w.id===key)||series[0]
 let works
 if(v.kits)works=v.kits.map(keys=>regular(keys.split(' ')))
 if(v.buddies)works=v.buddies.map(([species,fur,ink,shop,floor,name],i)=>{
  const pet=root.BuddyCore.pick(29*i+23,{species,fur,ink,shop,floor,name,pattern:['纯色','条纹','纯色'][i],crown:['针织帽','树芽','小花'][i]})
  pet.name=name
  return {...root.BuddyCore.rooftop(pet),story:name+' · '+pet.story}
 })
 if(v.flowers)works=v.flowers.map(i=>{
  const C=root.StreetGardenCore,s=C.presets[i]
  return {...C.kit(s),story:'种子 '+C.code(s)+' · '+s.pot+'花盆 · '+s.leaf+'叶色'}
 })
 if(v.id==='rain')works=root.StreetJiangnan.build()
 if(v.id==='starport')works=root.StreetStarlight.build()
 return complete({...v,works:works.map((w,i)=>({...w,name:v.titles?.[i]||w.name,source:v.name}))})
}
function world(set){
 const S=root.StreetStory,lots=Array.from({length:8},(_,i)=>({key:String(i),name:'新地块 '+(i+1),parts:root.Shops.blank()}))
 const interiors=lots.map(({key},i)=>({key,theme:set.style===5?'night':i===2?'sunset':'day',layout:i%3,decor:(i+1)%3}))
 let story=null
 S.slots.forEach((i,j)=>{lots[i].name=set.works[j].name;lots[i].parts=set.works[j].parts})
 if(set.arc)story=S.validate({name:set.name,style:S.styles[set.style],opening:set.arc[0],
  scenes:set.works.map((w,i)=>({name:w.name,form:S.forms[i],levels:Math.min(3,w.ranges.length),roof:S.roofs[i],accent:S.accents[(i+set.style)%S.accents.length],letter:set.arc[1+i]}))})
 return {name:set.name,style:set.style,lots,interiors,story}
}
function quote(set){
 const M=root.StreetMarketCore
 const groups=new Map()
 for(const work of set.works){
  const old=groups.get(work.revision)
  if(old)old.quantity++
  else groups.set(work.revision,M.packLine(root.B,work))
 }
 return M.plan([...groups.values()])
}
root.StreetSeries={options,regular,curated,complete,decorate,world,quote}
if(typeof module!=='undefined')module.exports=root.StreetSeries
})(typeof window==='undefined'?globalThis:window)
