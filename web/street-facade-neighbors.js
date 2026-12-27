;(function(root){
'use strict'
// One facade gives the middle building a fixed version. Twin designs reuse
// that palette and adapt the silhouette. No photographs in the trip record.
const themes=['窗边的橘子灯','老街的蓝信封','屋檐下的种子','屋顶的慢邮局','等雪的人','月亮的倒影']
const arcs=[
 ['日落前，三扇窗户同时亮了一下。','灯旁有个橘子，包着一张写给明天的纸。','明天的我说，记得把街角那盏灯点亮。','推门一看，送灯的人已经坐在窗边了。'],
 ['地砖缝里有一封没写地址的蓝信。','拆开只有一片旧书页，上面画了隔壁店的窗。','窗台上刻着一枚邮票，指向街口的楼梯。','原来整条街就是信封，里面装着我们小时候的下午。'],
 ['一颗种子滚下了屋檐。','信纸上是两片小叶，叶脉画出对面的门。','浇水壶里飘着半张地图，另一半被风吹走了。','推开窗，树影补齐了地图。这里就是它的家。'],
 ['秋天收到了一包慢了整年的信。','最早的一封，落款是隔壁的风向标。','第二封把日子折成了一艘船。','第三封还是空的。留给今天才来的人吧。'],
 ['第一场雪落下前，有人把路灯都擦亮了。','玻璃上留了一只小手印。','窗前的小手套湿了一半。有人敲了敲窗。','原来雪人一直在等你，替它画出第一双眼睛。'],
 ['月亮落进街角的一杯茶里。','茶杯底是一段弯弯的屋檐。','有人把半个月亮装进了口袋。','把两张收据并在一起，圆月升了起来。']
]
function trio(work,style){
 const P=root.FacadePlan,D=root.StreetFacadeBricks,S=root.StreetSeries
 if(!Number.isInteger(style)||!themes[style])throw Error('选择一种街景。')
 const colors=[[19,322,1],[15,29,320],[19,378,288],[19,191,70],[15,322,72],[71,85,0]][style]
 const v=P.validate(work.config)
 function neighbor(i){
  const right=i===2,sign=(right?'flower':'books')===v.sign?right?'bakery':'photo':right?'flower':'books'
  const c={...v,wall:right?v.wall:colors[0],trim:right?colors[1]:v.trim,top:right?colors[2]:v.top,
   door:right?'left':'right',sign,scene:right?'tree':'bench',awning:right?colors[2]:colors[1],
   floors:right?Math.min(3,v.floors+1):Math.max(1,v.floors-1),roof:right?'attic':'flat'}
  return {...D.build(c),name:(right?'向晚':'晨风')+P.names.sign[sign],source:'相片街角'}
 }
 const works=[neighbor(0),{...work,name:work.name.slice(0,12)},neighbor(2)]
 return S.complete({name:themes[style],style,works,back:'#e9e2ce',arc:arcs[style]})
}
root.FacadeStreet={trio,themes}
})(globalThis)
