// A co-operative lantern festival. An 8 by 7 face turns into real brick runs.
// Only the pattern, figure, colour, author and round travel between players.
;(function(root){
'use strict'
const makers=[
 {name:'桃桃',trade:'园艺师',wish:'奶奶的花店关门早。我想在门口挂一盏灯，告诉她，今晚还有人等她一起看海。',lines:['窗边的小花会记得每一个来过的人。','我在花瓣上收集清晨的露珠。你想试试粉色吗？'],avatar:{hair:70,shirt:29,pants:288,style:'bun',face:19,glasses:false,detail:'jacket'},ink:4,home:16},
 {name:'阿澜',trade:'灯塔守望员',wish:'退潮时，远处的礁石像一群搁浅的鲸。帮我点出回港的信号，船上的朋友就知道方向了。',lines:['我偏爱蓝色的灯，白帆和它最相配。','灯塔值夜的人总是最先看到日出。'],avatar:{hair:0,shirt:322,pants:72,style:'cap',face:28,glasses:true,detail:'stripe'},ink:1,home:-16},
 {name:'小栗',trade:'星象记录员',wish:'我把昨晚的星座画在纸上了。街坊们说，只要把它挂到灯笼上，整条街就会落下一场星雨。',lines:['夜空特别大，我们可以给每颗星起名字。','如果你也有想送的人，可以把拼法放进信封。'],avatar:{hair:484,shirt:14,pants:85,style:'long',face:19,glasses:false,detail:'solid'},ink:85,home:-32}
]
const themes=[
 {name:'朱砂红',wall:4,lit:14,rim:320,cap:70},
 {name:'深海蓝',wall:1,lit:15,rim:72,cap:322},
 {name:'星云紫',wall:85,lit:14,rim:0,cap:29},
 {name:'竹叶绿',wall:288,lit:191,rim:70,cap:378},
 {name:'蜜桃粉',wall:29,lit:4,rim:320,cap:15},
 {name:'冰川白',wall:15,lit:1,rim:72,cap:212}
]
const motifs=[
 ['心愿','00000000','01100110','11111111','11111111','01111110','00111100','00011000'],
 ['帆影','00001000','00001100','00011100','00111110','01111110','00001000','01111110'],
 ['流星','00011000','00011000','11111111','01111110','00111100','01100110','01000010'],
 ['春芽','00000011','11000111','11101110','01111100','00011000','00011000','00111100'],
 ['浪花','00011000','00111100','01100110','11000011','00011000','00111100','01100110'],
 ['小月亮','00111000','01100000','11000000','11000000','11100001','01111111','00111110'],
 ['小花','00111100','01111110','11011011','11011011','01111110','00111100','00011000'],
 ['小鱼','00000000','00111001','01111111','11011110','01111111','00111001','00000000'],
 ['长耳朵','01100110','01100110','01111110','11111111','10111101','11100111','01111110']
].map(([name,...rows])=>({name,bits:rows.join('')}))
function day(now=new Date()){return now.getFullYear()*1e4+(now.getMonth()+1)*100+now.getDate()}
function round(day,at={x:0,z:0}){
 // Home has a familiar opening trio, other streets vary by coordinate and day.
 const {x=0,z=0}=at||{}
 return {day,pattern:makers.map((_,i)=>(x||z?Math.abs(x*53+z*17+i*13+day)%3*3:0)+i),items:[],version:0}
}
function match(task,bits){
 if(typeof bits!=='string'||!/^[01]{56}$/.test(bits))return false
 const target=motifs[task].bits
 let lit=0,n=0
 for(let i=0;i<56;i++){if(target[i]==='1'){n++;if(bits[i]==='1')lit++}}
 const count=bits.split('1').length-1
 return lit===n&&count<=n+8
}
function submit(state,payload,name){
 const {index,theme,bits,day}=payload||{}
 if(!Number.isInteger(index)||index<0||index>=makers.length||!Number.isInteger(theme)||!themes[theme])throw Error('请重新选择灯笼和配色')
 if(state.day!==day)throw Error('灯会已换新，请打开今天的图案')
 if(!match(state.pattern[index],bits))throw Error('点亮所有描边的灯格，装饰灯最多再加 8 格')
 const prev=state.items.find(i=>i.index===index)
 if(prev){
  if(prev.bits===bits&&prev.name===name&&prev.theme===theme)return state
  throw Error('街坊已经点亮这一盏了。你的图纸仍可单独收藏。')
 }
 return {...state,version:state.version+1,items:state.items.concat({index,theme,bits,name})}
}
function kit(item){
 const {bits,index,theme}=item
 if(!themes[theme]||!makers[index]||typeof bits!=='string'||!/^[01]{56}$/.test(bits))throw Error('灯笼图纸有误')
 const {lit,wall,rim,cap}=themes[theme]
 const {brick:b,plate:p,tile:t,strip,finish}=root.brickwork(root.B)
 // The base includes a mosaic promenade, miniature pool, paving, flower pots and a stepped plinth.
 t(71,0,14,1,16,2);t(15,0,13,1,16)
 t(322,1,1,1,14,2)
 for(const x of [0,14]){t(288,x,4,1,2,6);p(2,x,10,1,2,2);p(27,x,10,2,2,2);p(lit,x,10,3);p(cap,x+1,11,3)}
 for(const x of [2,12]){
  p(70,x,3,1,2,2);b(288,x,3,2,2,2);p(2,x,3,5,2,2)
  p(27,x,3,6,2,2);p(15,x,3,7);p(cap,x+1,4,7)
 }
 t(19,4,11,1,8,2);p(72,2,5,1,12,6)
 p(71,3,5,2,10,6,true)
 b(rim,4,6,3,8,4);p(191,4,6,6,8,4);p(cap,3,6,7,10,4)
 // The rear ties to each jamb. Coloured rows run across the front at z=9.
 for(let j=0;j<7;j++){
  const y=8+j*3,colors=bits.slice(48-j*8,56-j*8).split('').map(i=>i==='1'?lit:wall)
  if(j%2){b(wall,3,6,y,10,1);b(rim,3,7,y,1,3);b(rim,12,7,y,1,3)}
  else{b(wall,4,6,y,8,1);b(rim,3,6,y,1,4);b(rim,12,6,y,1,4)}
  strip(colors,4,9,y,1,'Brick',j%2===1)
 }
 p(cap,3,6,29,10,4);p(191,3,6,30,10,4,true);p(rim,2,5,31,12,6)
 p(cap,3,6,32,10,4);p(rim,4,6,33,8,4);p(191,6,7,34,4,2)
 b(cap,7,7,35,2,2);t(191,7,7,38,2,2)
 return {name:makers[index].name+'的'+themes[theme].name+'花灯',source:'沿海灯会',parts:finish()}
}
const core={day,makers,motifs,themes,round,match,submit,kit}
root.StreetFair=core
if(typeof module!=='undefined')module.exports=core
})(typeof window==='undefined'?globalThis:window)
