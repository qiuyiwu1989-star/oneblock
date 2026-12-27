// Six collections of brick-built roadside miniatures. All geometry is included
// in the packing list. Street faces +Z, vertical coordinates count plates.
;(function(root){
'use strict'
const black=0,blue=1,green=2,red=4,yellow=14,white=15,sand=19,orange=25,lime=27,
 pink=29,wood=70,stone=71,slate=72,purple=85,gold=191,forest=288,wine=320,sky=322
const count=6,cache=new Map()
// Freeze the part/colour exclusions in the drawings so browser, replays
// and offline tests agree without loading a player's inventory. The shape
// IDs here occurred in <50 non-spare sets of this colour in evidence.csv.
// Only the colours and ordinary rectangles used in this series are listed.
const uncommon={
 2:[3007,3008,6636,26603,41539],
 4:[41539],
 14:[3036,3958],
 25:[2456,3007,3031,3032,3034,3035,3036,3460,3958,4162,26603],
 27:[2456,3008,3032,3034,3035,3036,3460,3958,4162,26603,41539,63864],
 29:[2456,3002,3007,3031,3034,3035,3036,3460,3622,3623,3666,3958,4162,6636,26603,41539,63864,87079],
 85:[2431,2456,3002,3008,3009,3031,3032,3034,3035,3622,3795,3958,4162,6636,26603,41539,63864,3070,3068],
 191:[2456,3009,3031,3032,3034,3035,3036,3622,3958,4162,26603,41539,63864],
 288:[2456,3003,3009,3032,3034,3035,3036,3460,3622,3795,3958,6636,41539,87079],
 320:[2456,3002,3007,3008,3031,3032,3034,3035,3036,3622,3958,26603,41539],
 322:[2456,3035,3036,3622,3958,4162,26603,41539]
}
function workspace(style,i){
 const B=root.B
 const palette={footprint:B.footprint,types:B.types,check:B.check,
  ids:(id,c)=>uncommon[c]?.includes(parseInt(id,10))?[]:B.ids(id,c)}
 const k=root.brickwork(palette,style===0||style===4||style===5?slate:sand)
 const {brick:b,plate:p,tile:t}=k
 const band=(colors,x,z,y,d=2,kind='Plate',flip=false)=>k.strip(colors,x,z,y,d,kind,flip)
 // A continuous sidewalk, including the two-tone compass inlay on the inner edge.
 const accent=[sky,pink,green,gold,sky,purple][style]
 t(stone,0,14,1,16,2)
 t(slate,0,13,1,4);t(slate,12,13,1,4)
 for(const x of [4,10])t(accent,x,13,1,2)
 t(style===5?gold:white,6,13,1,4)
 return {i,b,p,t,band,finish:k.finish}
}
function ground({p},color){
 p(color,0,0,1,8,8)
 p(color,8,0,1,8,8)
 p(color,0,8,1,16,4)
 p(color,0,12,1,16)
}


function tower(k){
 const {i,b,p,t,band}=k
 const [paint,light,top,name,story]=[
  [red,gold,black,'晨雾灯塔','第一缕光扫过红色灯身时，白帆船已经带着面包靠岸了。'],
  [blue,yellow,red,'顺风灯塔','看蓝白横纹的塔身，再抬头看塔尖。红色风标指的方向有一座小岛。'],
  [orange,sky,slate,'橘湾灯塔','橘子熟透的那周，守塔人把灯换成海水的颜色，给回家的小船认路。'],
  [green,gold,wood,'松涛灯塔','退潮的夜里，绿塔前会露出一条石阶。走完最后一级就能听见松涛。'],
  [wine,sky,black,'莓酒灯塔','小船装着新酿的果酒。船长说，等蓝灯亮过两次，才轮到他上岸。'],
  [black,gold,red,'白鲸灯塔','白鲸把潮汐表唱给黑白相间的灯塔。守塔人每听懂一句就添一道漆。']
 ][i]
 ground(k,blue)
 // Rock pool, landing and a small boat at the foot of the steps.
 p(slate,2,1,2,12,8);p(slate,2,9,2,12,2)
 p(stone,3,1,3,10,8);p(stone,3,9,3,10,2)
 for(const x of [0,14]){
  p(sky,x,0,2,2,4);p(white,x,1,3,2,2)
  p(slate,x,4,2,2,6)
  p(stone,x,6,3,2,4);t(slate,x,7,4,2,2)
  t(white,x,10,2,2)
 }
 for(const x of [2,5,8,11])t(sky,x,0,2,3)
 p(stone,6,11,2,4);t(stone,6,12,2,4)
 t(white,6,11,3,4);t(white,6,10,4,4)
 for(const x of [2,4]){
  p(slate,x,11,2,2,2);t(x===2?sky:white,x,11,3,2,2)
 }
 p(stone,0,11,2,2,2);b(slate,0,11,3,2,2);t(stone,0,11,6,2,2)
 p(wood,11,11,2,4,2);p(white,10,11,3,6,2)
 p(paint,10,11,4,6,2)
 if(i%3===0){
  p(wood,12,11,5,2,2)
  p(white,11,11,6,3,2);p(white,10,11,7,4,2)
  p(white,10,11,8,4,2);b(white,11,11,9,3,2)
  b(white,12,11,12,2,2);t(paint,12,11,15,2,2)
 }else{
  band([white,sky,sky,white],11,11,5,2,'Brick')
  p(white,11,11,8,4,2)
  if(i%3===1){p(black,13,11,9,2,2);t(paint,13,11,10,2,2)}
  else t(paint,11,11,9,4,2)
 }
 // An open, four-stud arch. Two separately built piers and a bench inside.
 for(const x of [4,10]){
  b(slate,x,2,4,2,8);p(white,x,2,7,2,8)
  b(white,x,2,8,2,2);b(paint,x,4,8,2,4);b(white,x,8,8,2,2)
  p(slate,x,2,11,2,8)
  b(white,x,2,12,2,2);b(sky,x,4,12,2,4);b(white,x,8,12,2,2)
  p(white,x,2,15,2,8)
  for(const z of [2,8]){
   p(white,x===4?4:9,z,16,3,2)
   p(paint,x===4?4:8,z,17,4,2)
  }
  for(const y of [16,17])p(white,x,4,y,2,4)
  p(slate,x,2,18,2,8)
  p(slate,x,4,19,2,4);p(white,x,2,20,2,8)
  t(white,x,4,21,2,4)
  for(const z of [2,8])p(slate,x,z,21,2,2)
 }
 p(wood,6,2,4,1,4);p(wood,6,2,5,1,4);t(sand,6,2,6,1,4)
 for(const z of [2,8]){
  p(slate,6,z,18,4,2);p(white,4,z,19,8,2);p(white,6,z,20,4,2)
  t(white,6,z,21,4,2)
 }
 // The upper tower joins the base on four islands of four studs.
 for(const x of [4,10]){
  p(white,x,2,22,2,8);p(paint,x,4,23,2,4)
 }
 for(const z of [2,8])p(slate,4,z,23,8,2)
 p(white,4,2,24,8,8)
 const courses=5+i%3
 let y=25
 for(let n=0;n<courses;n++){
  const col=(i===2||i===5?(n+1)%3:n%2)?white:paint
  const wide=n<2, x=wide?4:5, z=wide?2:3, d=wide?8:6
  const lit=n===1||n===courses-2
  for(const j of [x,16-x-2])b(col,j,z,y,2,d)
  for(const j of [z,z+d-2]){
   if(lit)b(n===1?black:sky,x+2,j,y,d-4,2)
   else b(col,x+2,j,y,d-4,2)
  }
  if(wide)b(white,6,4,y,4,4)
  p(col,x,z,y+3,d,d)
  y+=4
 }
 // Corbel out to an octagonal gallery.
 p(slate,4,2,y,8,8)
 for(let x=4;x<12;x+=2)p(white,x,1,y+1,2,10)
 for(const z of [2,4,6,8])p(black,3,z,y+2,10,2)
 for(const z of [1,10])p(black,4,z,y+2,8)
 p(paint,4,2,y+3,8,8)
 for(const z of [1,10])t(white,4,z,y+3,8)
 for(const x of [3,12])t(white,x,2,y+3,1,8)
 p(black,5,3,y+4,6,6)
 for(const j of [y+5,y+9]){
  for(const z of [3,7])band([black,light,light,light,light,black],5,z,j,2,'Brick')
  b(light,5,5,j,6,2)
 }
 p(i%2?light:gold,5,3,y+8,6,6)
 p(black,5,3,y+12,6,6)
 p(top,4,2,y+13,8,8)
 p(top,5,3,y+14,6,6)
 let h=y+15
 if(i%3===2){b(top,5,3,h,6,6);h+=3}
 if(i%3!==0){b(top,6,4,h,4,4);h+=3}
 p(top,6,4,h,4,4);p(i%3===1?gold:top,6,4,h+1,4,4)
 b(black,7,5,h+2,2,2)
 if(i%2){
  p(top,7,5,h+5,3,2);p(top,7,5,h+6,4,2)
  t(top,7,5,h+7,4,2)
 }else t(gold,7,5,h+5,2,2)
 return ['灯塔',name,story,22]
}


function gate(k){
 const {i,b,p,t,band}=k
 const [woodwork,roof,flowers,petals,name,story]=[
  [red,black,pink,white,'初樱鸟居','春天的第一片花瓣落在左边的灯笼旁。你走过红门的时候，它正好落进鞋面。'],
  [wine,slate,pink,white,'风铃鸟居','高的那棵树会替风捎信。穿过门，站在两盏灯中间，听树叶说话。'],
  [wood,black,pink,red,'绯雨鸟居','一阵花雨打湿了老木门。有人把最红的几朵夹进了路边的书里。'],
  [red,white,white,pink,'春雪鸟居','门檐和花枝同一天换上了白衣。远行的邮差以为自己回到了冬天。'],
  [wine,blue,pink,white,'晴空鸟居','天晴后，屋檐上剩下一小块蓝天。过路的孩子每天都会抬头看一眼。'],
  [purple,black,pink,white,'暮樱鸟居','天快黑了，两盏石灯一直亮到紫门的影子盖住最后一枚花瓣。']
 ][i]
 ground(k,green)
 // Full-length path between staggered blossom trees.
 for(const [j,z] of [0,2,4,6,8,10].entries()){
  t(j%3===0?stone:sand,6,z,2,4,2)
 }
 t(stone,6,12,2,4)
 for(const x of [0,10]){
  t(pink,x+1,12,2,2)
  t(stone,x+3,12,2,3)
 }
 // Forked trunks, with the pink shoulders carried by two separate branches.
 function tree(x,v,flip){
  const side=(a,w)=>x+(flip?8-a-w:a)
  p(wood,x+2,1,2,4,4)
  p(wood,x+2,1,3,4,4)
  p(wood,x+2,2,4,4,2)
  for(let n=0;n<v;n++)b(wood,x+3,2,5+3*n,2,2)
  let y=5+3*v
  p(wood,x+2,2,y,4,2)
  p(wood,x+1,2,y+1,6,2)
  for(const dx of [1,5]){
   p(wood,x+dx,1,y+2,2,4)
   p(wood,x+dx,1,y+3,2,4)
   p(forest,x+dx,0,y+4,2,6)
   p(green,x+dx-1,1,y+5,4,4)
   b(dx===1?flowers:wood,x+dx,1,y+6,2,4)
   if(dx===1){
    b(flowers,x,1,y+6,1,4);b(petals,x+3,1,y+6,1,4)
   }
   p(wood,x+dx,0,y+9,2,6)
  }
  for(const z of [1,3])p(flowers,x,z,y+10,8,2)
  p(flowers,x+1,1,y+11,6,4)
  p(forest,x+1,0,y+12,6,2)
  p(green,x+1,2,y+12,6,2)
  p(forest,x+1,4,y+12,6,2)
  for(const z of [0,2,4])p(flowers,x+1,z,y+13,6,2)
  for(const z of [0,4]){
   b(flowers,side(1,4),z,y+14,4,2)
   b(petals,side(5,2),z,y+14,2,2)
  }
  p(flowers,x,2,y+14,8,2)
  p(flowers,x,2,y+15,8,2);p(petals,x,2,y+16,8,2)
  for(let dx=0;dx<8;dx+=2)p(flowers,x+dx,0,y+17,2,6)
  for(const z of [0,4]){
   b(petals,side(0,2),z,y+18,2,2)
   b(flowers,side(2,4),z,y+18,4,2)
  }
  b(flowers,x,2,y+18,8,2)
  p(green,side(6,2),4,y+18,2,3)
  p(flowers,side(6,2),4,y+19,2,4)
  p(flowers,side(6,2),4,y+20,2,4)
  p(petals,side(5,3),6,y+21,3,2)
  p(flowers,side(5,3),6,y+22,3,2)
  t(flowers,side(5,2),6,y+23,2,2)
  for(const z of [0,2,4])p(flowers,side(0,6),z,y+21,6,2)
  b(flowers,side(1,4),1,y+22,4,2)
  b(flowers,side(1,2),3,y+22,2,2)
  b(petals,side(3,2),3,y+22,2,2)
  p(flowers,side(1,4),1,y+25,4,4)
  t(petals,side(2,2),2,y+26,2,2)

 }
 const heights=[[9,6],[11,5],[5,11],[8,10],[10,7],[7,9]][i]
 tree(0,heights[0],false);tree(8,heights[1],true)

 // Street lanterns and two broad stone shoes anchor the open lintel.
 for(const x of [0,14]){
  p(slate,x,10,2,2,2)
  p(stone,x,10,3,2,2);b(slate,x,10,4,2,2)
  p(black,x,10,7,2,2);b(gold,x,10,8,2,2)
  p(black,x,10,11,2,2)
  p(roof,x?13:0,10,12,3,2)
  t(stone,x,10,13,2,2)
 }
 for(const x of [2,10]){
  p(stone,x,7,2,4,4);p(slate,x,7,3,4,4);p(black,x,7,4,4,4)
  b(black,x+1,7,5,2,4)
  p(gold,x+1,7,8,2,4)
  for(let y=9;y<21;y+=3)b(woodwork,x+1,7,y,2,4)
  p(woodwork,x,7,21,4,4)
  for(const z of [7,9]){
   p(woodwork,x===2?2:9,z,22,5,2)
   p(woodwork,x===2?2:8,z,23,6,2)
  }
 }
 for(const z of [7,9])p(woodwork,2,z,24,12,2)
 for(const x of [3,11])b(woodwork,x,7,25,2,4)
 for(const z of [7,9])band([gold,black,black,gold],6,z,25,2,'Brick')
 for(const x of [2,10])p(gold,x,7,28,4,4)
 p(gold,6,7,28,4,4)
 for(const z of [7,9])p(woodwork,1,z,29,14,2)
 p(woodwork,1,7,30,14,4)
 for(const z of [6,8,10])p(black,1,z,31,14,2)
 for(let x=0;x<16;x+=2)p(roof,x,6,32,2,6)
 p(roof,0,7,33,16,4)
 for(const x of [0,12]){
  p(roof,x,7,34,4,4)
  p(roof,x?13:0,7,35,3,4)
  t(roof,x?14:0,7,36,2,4)
 }
 t(roof,4,7,34,8,4)
 return ['鸟居',name,story]
}


function mushroom(k){
 const {i,b,p,t,band}=k
 const [cap,stem,little,curtain,name,story]=[
  [red,white,gold,green,'红伞菇屋','天黑前，窗边的水壶会响三声。赶夜路的人就知道红伞下面还有一张床。'],
  [orange,sand,red,blue,'果糖菇屋','山坡上的小蘑菇一人分到一块方糖。最大的那块，留在了橘色屋顶上。'],
  [green,white,orange,red,'青芽菇屋','小雨过后，绿屋顶长出第一片叶子。屋主正把另一片叶子铺在床上。'],
  [blue,sand,gold,sky,'雨滴菇屋','一大一小两簇菇挤在门口，替蓝屋顶的朋友听了一夜雨。'],
  [purple,white,pink,purple,'紫雾菇屋','紫色的雾从床脚爬到窗前。灯一开，两簇粉蘑菇就给这里带来一个好梦。'],
  [pink,sand,red,green,'桃枝菇屋','桃枝长上了屋顶，叶尖上睡着一滴晨露。出门的时候，记得轻一点。']
 ][i]
 ground(k,green)
 // Two young mushrooms and stepping stones flank the entrance.
 for(const x of [0,12]){
  const tall=(x>0)===(i%2===0)
  p(forest,x,9,2,4,4)
  p(lime,x,9,3,4,4)
  b(white,x+1,10,4,2,2)
  if(tall)b(white,x+1,10,7,2,2)
  const y=tall?10:7
  p(white,x,10,y,4,2)
  for(const z of [9,11])p(little,x,z,y+1,4,2)
  for(const z of [9,11])p(little,x,z,y+2,4,2)
  b(little,x+1,10,y+3,2,2);t(white,x+1,10,y+6,2,2)
  p(lime,x===0?4:10,10,2,2,2);t(white,x===0?4:10,10,3,2,2)
 }
 t(sand,6,11,2,4,2);p(stone,6,9,2,4,2);t(sand,6,9,3,4,2)
 // Open back with a pillow, bedspread, stove and pot.
 p(wood,3,1,2,10,8)
 p(sand,3,1,3,10,8)
 p(wood,5,1,4,2,5)
 b(curtain,5,1,5,2,3);t(curtain,5,1,8,2,3)
 b(white,5,4,5,2,2);t(white,5,4,8,2,2)
 b(wood,9,1,4,2,4)
 p(slate,9,1,7,2,4);t(gold,9,1,8,2,2)
 b(black,9,3,8,2,2);t(slate,9,3,11,2,2)
 for(const x of [3,11]){
  b(wood,x,1,4,2,8);p(stem,x,1,7,2,8)
  for(const z of [1,5,7])b(stem,x,z,8,2,2)
  b(gold,x,3,8,2,2)
  p(wood,x,1,11,2,8)
  for(const z of [1,5])b(stem,x,z,12,2,2)
  for(const z of [3,7])b(gold,x,z,12,2,2)
  p(wood,x,1,15,2,8)
  b(stem,x,1,16,2,8)
 }
 for(const x of [5,10]){
  b(wood,x,7,4,1,2);p(wood,x,7,7,1,2)
  for(const y of [8,11,14])b(stem,x,7,y,1,2)
  p(stem,x,7,17,1,2);p(stem,x,7,18,1,2)
 }
 // Stepped arches, an uninterrupted 4-stud door and four docking pads.
 for(const x of [3,9]){
  p(stem,x===3?3:10,1,19,3,2);p(stem,x,7,19,4,2)
  p(stem,x,1,20,4,2);p(stem,x===3?3:8,7,20,5,2)
 }
 for(const x of [3,11]){
  p(stem,x,3,19,2,4);p(stem,x,3,20,2,4)
  p(wood,x,1,21,2,8);p(stem,x,1,22,2,8)
  t(wood,x,3,23,2,4)
 }
 for(const z of [1,7]){
  p(wood,5,z,21,6,2);p(stem,5,z,22,6,2)
  p(wood,4,z,23,2,2);p(wood,10,z,23,2,2)
  t(wood,6,z,23,4,2)
  t(wood,3,z,23,1,2);t(wood,12,z,23,1,2)
 }
 for(const x of [4,10]){
  p(white,x,1,24,2,8);p(sand,x,3,25,2,4)
 }
 for(const z of [1,7])p(sand,4,z,25,8,2)
 p(white,4,1,26,8,8)
 p(white,3,1,27,10,8)
 for(let x=3;x<13;x+=2)p(sand,x,0,28,2,10)
 for(const z of [0,2,4,6,8])p(sand,2,z,29,12,2)
 for(let x=2;x<14;x+=2){
  p(white,x,0,30,2,4);p(white,x,4,30,2,8)
 }
 for(const z of [0,10])p(white,2,z,31,12,2)
 for(const z of [2,4,6,8])p(white,1,z,31,14,2)
 // Spots are solid white bricks at alternating radii, never painted textures.
 for(const z of [0,10]){
  band([cap,cap,white,white,cap,cap,cap,cap,white,white,cap,cap],2,z,32,2,'Brick')
  p(cap,2,z,35,12,2)
 }
 for(const x of [0,14]){
  b(cap,x,2,32,2,4);b(white,x,6,32,2,2);b(cap,x,8,32,2,2)
  p(cap,x,2,35,2,8)
 }
 for(const x of [2,6,10])b(cap,x,2,32,4,8)
 p(cap,2,2,35,12,8)
 for(const z of [1,9])p(cap,2,z,36,12,2)
 for(const z of [3,5,7])p(cap,1,z,36,14,2)
 for(const z of [1,9]){
  band([cap,cap,cap,cap,white,white,cap,cap,cap,cap],3,z,37,2,'Brick')
  p(cap,3,z,40,10,2)
 }
 for(const x of [1,13]){
  b(cap,x,3,37,2,2);b(white,x,5,37,2,2);b(cap,x,7,37,2,2)
  p(cap,x,3,40,2,6)
 }
 b(cap,3,3,37,10,6);p(cap,3,3,40,10,6)
 p(cap,3,2,41,10,8)
 for(const z of [2,8]){
  band([cap,white,white,cap,cap,cap,cap,cap],4,z,42,2,'Brick')
  p(cap,4,z,45,8,2)
 }
 b(cap,3,4,42,10,4);p(cap,3,4,45,10,4)
 p(cap,4,3,46,8,6);p(cap,5,3,47,6,6)
 if(i%3===0){
  p(cap,5,4,48,6,4);t(white,7,5,49,2,2)
 }else if(i%3===1){
  for(const z of [4,6])b(cap,6,z,48,4,2)
  p(cap,6,4,51,4,4);t(white,7,5,52,2,2)
 }else{
  t(white,5,5,48,2,2)
  b(forest,7,5,48,2,2);p(green,7,5,51,3,2)
  p(green,7,5,52,4,2);p(lime,8,5,53,4,2)
  p(lime,9,5,54,4,2);t(green,11,5,55,2,2)
 }
 return ['菇屋',name,story,24]
}


function mill(k){
 const {i,b,p,t,band}=k
 const [roof,wall,sail,stripe,name,story]=[
  [red,white,gold,white,'麦浪风车','第一袋新麦已经磨完。只差门口的大南瓜，秋天的第一炉面包就能出炉。'],
  [green,sand,white,green,'青穗风车','白风帆扎着两道绿缎带，磨坊主用它来记住麦子刚发芽的样子。'],
  [blue,white,sand,blue,'河岸风车','旧河道变成麦田，磨坊还戴着蓝色的屋顶。背后的小木箱装着水磨留下的种子。'],
  [orange,sand,yellow,red,'丰收风车','风帆上缝了一条红布。孩子们约好，等它转完一圈就给南瓜称重。'],
  [wood,white,white,gold,'白帆风车','风停下来的傍晚，几只候鸟把白帆当成了回乡的路标。'],
  [wine,sand,gold,wine,'枫糖风车','枫糖罐藏在磨坊背面的桌上。转过街角，就能闻到新鲜松饼的香气。']
 ][i]
 ground(k,sand)
 // Two miniature rows of wheat, a pumpkin and the first bundled sheaf.
 p(wood,0,1,2,16,8)
 for(const x of [0,14]){
  p(wood,x,0,2,2)
  p(gold,x,0,6,2)
  for(const z of [1,5])p(yellow,x===0?0:12,z,6,4,4)
  for(const z of [0,3,6]){
   b(orange,x,z,3,2,3)
   const h=((x>0?1:0)+z/3+i)%3
   b(yellow,x,z,7,2,2)
   if(h)b(gold,x,z,10,2,2)
   if(h===2)p(yellow,x,z,13,2,2)
   t(gold,x,z,h===2?14:10+3*h,2,2)
  }
 }
 p(orange,1,9,2,4,4)
 for(const z of [9,11])b(orange,0,z,3,5,2)
 p(orange,1,9,6,4,4);p(gold,1,10,7,4,2)
 t(green,2,10,8,2,2)
 p(wood,11,10,2,5,3)
 b(gold,11,10,3,4,3);p(wood,11,9,6,4,4)
 b(yellow,11,9,7,4,4);p(gold,11,9,10,4,4)
 t(sand,12,9,11,2,4)
 for(const z of [9,11])t(stone,6,z,2,4,2)
 // The archway continues through the room. Grain bins and a small jar flank it.
 for(const x of [2,10]){
  b(stone,x,7,3,4,2);p(wood,x===2?4:10,7,6,2,2)
  band([wood,sky,sky,wood],x,7,7,2,'Brick')
  p(wood,x,7,10,4,2);b(wall,x,7,11,4,2)
  p(wall,x===2?2:9,7,14,5,2);p(wood,x===2?2:8,7,15,6,2)
 }
 for(const x of [2,12]){
  b(stone,x,1,3,2,6)
  b(wall,x,1,7,2,2);b(gold,x,3,7,2,2);b(wall,x,5,7,2,2)
  p(wood,x,1,10,2,6);b(wall,x,1,11,2,6)
  p(wood,x,1,14,2,6);p(wood,x,1,15,2,6)
 }
 for(const x of [4,10]){
  b(wood,x,2,3,2,4)
  p(sand,x,2,6,2,4)
  t(x===4?gold:orange,x,4,7,2,2)
  if(x===4)t(yellow,x,2,7,2,2)
  else{b(wine,x,2,7,2,2);t(white,x,2,10,2,2)}
 }

 for(const x of [4,10]){
  b(wood,x,1,3,2);p(stone,x,1,6,2)
  b(wood,x,1,7,2);p(wall,x,1,10,2);b(wood,x,1,11,2)
  p(wood,x===4?4:9,1,14,3);p(wood,x===4?4:8,1,15,4)
 }
 // Intersect the rear lintel with the two long walls.
 for(const x of [2,12]){
  p(wall,x,1,16,2,8)
  p(wood,x,3,17,2,4)
  t(wood,x,1,18,2,8)
 }
 p(wood,4,1,16,8);p(wood,4,7,16,8,2)
 p(wood,2,1,17,12,2);p(wood,2,7,17,12,2)
 for(const z of [1,7]){
  p(wood,4,z,18,2,2);p(wood,10,z,18,2,2)
  t(wood,6,z,18,4,2)
 }
 for(const x of [4,10]){
  p(wood,x,1,19,2,8);p(wood,x,3,20,2,4)
 }
 for(const z of [1,7])p(wood,4,z,20,8,2)
 p(wood,4,1,21,8,8)
 p(sand,3,1,22,10,8)
 for(let x=3;x<13;x+=2)p(wood,x,0,23,2,10)
 for(let x=3;x<13;x+=2){
  p(wood,x,0,24,2,4);p(wood,x,4,24,2,8)
 }
 for(const z of [0,2,4,6,8,10])p(wood,2,z,25,12,2)
 // Timber frames on all four faces. The horizontal cornices lock the piers.
 for(let j=0;j<6;j++){
  const y=26+j*4
  for(const z of [1,7]){
   const col=(j===1||j===4)?sky:wall
   band([wood,wall,wall,col,col,wall,wall,wood],4,z,y,2,'Brick',!!(j%2))
  }
  for(const x of [4,10])b(j===1||j===4?sky:wall,x,3,y,2,4)
  const belt=j%3===2?wood:wall
  if(j===0||j===2||j===3){
   p(belt,4,1,y+3,8,6);p(belt,4,7,y+3,8)
   p(belt,4,8,y+3,2);p(belt,10,8,y+3,2)
   p(wood,6,8,y+3,4,2)
  }else p(belt,4,1,y+3,8,8)
 }
 // Gold canvas and a dark axle. The vane tips grow out one stud per layer.
 p(wood,6,9,26,4,3)
 band([wood,sail,sail,sail],6,10,27,2,'Brick')
 p(stripe,6,9,30,4,3);p(stripe,6,10,31,4,2)
 band([wood,sail,sail,sail],6,10,32,2,'Brick')
 band([wood,sail,sail],6,10,35,2,'Brick')
 p(wood,6,9,38,4,3)
 for(let n=0;n<6;n++)p(n===0?wood:sail,5-n,10,39+n,6+2*n,2)
 for(const y of [27,28,31,35,36,39,40])p(wood,6,9,y,4)
 for(const y of [32,42])b(wood,6,9,y,4)
 for(const x of [0,10]){
  const panel=x?[sail,sail,sail,stripe,sail,sail]:[sail,sail,stripe,sail,sail,sail]
  band(panel,x,10,45,2,'Brick')
  p(wood,x,10,48,6,2)
 }
 for(let x=6;x<10;x+=2)p(black,x,9,45,2,4)
 p(wood,6,9,46,4,4)
 p(wood,6,9,47,4,4)
 p(black,6,9,48,4,4)
 p(wood,6,10,49,4,2)
 band([sail,sail,wood],7,10,50,2,'Brick')
 band([sail,sail,sail,wood],6,10,53,2,'Brick')
 for(const y of [56,57])p(stripe,6,10,y,4,2)
 band([sail,sail,sail,wood],6,10,58,2,'Brick')
 p(wood,6,10,61,4,2);t(sail,6,10,62,4,2)
 // A pitched roof with three summit profiles.
 p(wood,3,0,50,10,10)
 for(let j=0;j<4;j++){
  const w=8-2*j,x=4+j,y=51+j*4
  b(roof,x,1,y,w,8)
  p(roof,x,1,y+3,w,8)
 }
 if(i%3){
  b(wood,7,3,67,2,2);p(roof,7,3,70,3,2)
  if(i%3===1)t(roof,7,3,71,4,2)
  else{p(roof,7,3,71,3,2);t(gold,7,3,72,2,2)}
 }else t(roof,7,1,67,2,8)
 return ['风车',name,story,19]
}


function ice(k){
 const {i,b,p,t,band}=k
 const [wall,crown,glass,scarf,name,story]=[
  [sky,white,blue,red,'初雪冰堡','初雪盖住了塔尖。戴红围巾的雪人一直望着对面的松树，等它也戴上白帽子。'],
  [blue,sky,sky,gold,'深湖冰堡','冰湖里的倒影比塔尖多了一层。雪人每天都去数，却只在清晨数得清。'],
  [purple,white,sky,orange,'极夜冰堡','极夜里没有太阳，小雪人就围上橘色围巾。城里的灯也跟着暖了起来。'],
  [pink,white,sky,red,'桃霞冰堡','晚霞停在冰墙上不肯走。雪人用树枝在路边写下了今天的颜色。'],
  [sky,blue,blue,blue,'晴霜冰堡','蓝塔尖上凝着一粒霜。戴蓝围巾的守门人说，那是天空寄来的信。'],
  [white,gold,sky,green,'金晖冰堡','第一束晨光落在金色塔尖时，冰湖上留下了一条给旅人指路的光带。']
 ][i]
 ground(k,sky)
 for(const z of [0,2,4,6,8,10])t(z%4?white:sky,6,z,2,4,2)
 t(white,6,12,2,4)
 // A miniature fir and a snowman in a different scarf at each castle.
 for(const x of [0,10]){
  p(white,x,0,2,6,8);p(white,x,8,2,6)
  p(white,x,9,2,6,4)
  t(white,x===0?4:10,9,3,2,4)
 }
 b(wood,1,10,3,2,2);p(green,0,10,6,4,2)
 for(const z of [9,11])p(green,0,z,7,4,2)
 b(green,0,9,8,4,4);p(white,0,9,11,4,4)
 b(green,1,10,12,2,2);p(green,0,10,15,4,2)
 for(const z of [9,11])p(white,0,z,16,4,2)
 b(white,1,10,17,2,2);t(white,1,10,20,2,2)
 p(white,12,9,3,4,4);b(white,12,9,4,4,4);p(white,12,9,7,4,4)
 for(const z of [9,11])p(scarf,12,z,8,4,2)
 b(white,13,10,9,2,2);p(white,12,10,12,4,2)
 band([black,orange,orange,black],12,10,13)
 p(white,12,10,14,4,2);p(white,12,10,15,4,2);p(black,12,10,16,4,2)
 b(black,13,10,17,2,2);t(scarf,13,10,20,2,2)
 // Freeze the spring into a through arch. Two warm lamps mark the passage.
 for(const x of [0,10]){
  const side=x?14:0,leg=x?10:4
  b(white,x,1,3,6,8)
  p(wall,x,1,6,6,8)
  for(const z of [1,7]){
   b(wall,side,z,7,2,2);b(glass,x+2,z,7,2,2)
   b(white,leg,z,7,2,2)
   p(white,x,z,10,6,2)
   b(white,side,z,11,2,2);b(wall,x+2,z,11,2,2);b(gold,leg,z,11,2,2)
  }
  b(wall,side,3,7,2,4);b(white,leg,3,7,2,4)
  p(white,side,3,10,2,4);p(white,leg,3,10,2,4)
  b(glass,side,3,11,2,4);b(white,leg,3,11,2,4)
  p(white,x,1,14,6,8)
  for(const z of [1,7]){
   p(white,x?9:0,z,15,7,2)
   p(white,x?8:0,z,16,8,2)
   p(wall,x,z,17,6,2)
   p(gold,x?8:6,z,17,2,2)
  }
  for(const z of [3,5]){
   b(white,side,z,15,2,2)
   b(white,leg,z,15,2,2)
  }
  for(const u of [side,leg]){
   p(white,u,1,18,2,8)
   p(wall,u,3,19,2,4)
   p(white,u,1,20,2,8)
   for(const z of [1,7])p(white,u,z,21,2,2)
   t(white,u,3,21,2,4)
  }
  for(const z of [1,7]){
   p(white,x+2,z,18,2,2)
   p(wall,x,z,19,6,2)
   p(white,x+2,z,20,2,2)
   t(white,x+2,z,21,2,2)
  }
 }
 for(const z of [1,7]){
  p(gold,6,z,18,4,2);p(wall,6,z,19,4,2)
  p(white,6,z,20,4,2);t(white,6,z,21,4,2)
 }
 // Thirty-two pins split the snowfield from all three towers.
 for(const x of [0,4,10,14]){
  p(white,x,1,22,2,8);p(white,x,3,23,2,4)
 }
 for(const z of [1,7])for(const x of [0,10])p(white,x,z,23,6,2)
 p(white,4,1,24,8,8)
 for(const x of [0,12])p(white,x,1,24,4,8)
 for(const z of [1,5])p(white,0,z,25,16,4)
 const rises=[[3,3,6],[4,2,7],[2,4,6],[3,4,7],[4,3,6],[4,4,8]][i]
 for(const x of [0,12]){
  let y=26
  const h=rises[x?1:0]
  for(let j=0;j<h;j++,y+=4){
   b(j===0?white:wall,x,5,y,4,2)
   if(!j)b(wall,x,7,y,4,2)
   else band([white,glass,glass,white],x,7,y,2,'Brick')
   p(j===h-1?gold:j===0?wall:white,x,5,y+3,4,4)
  }
  p(white,x,4,y,4,6);p(white,x?11:2,5,y+1,3,4);p(white,x?14:0,5,y+1,2,4)
  b(crown,x,5,y+2,4,4)
  p(crown,x,5,y+5,4,4)
  for(const z of [5,7])p(crown,x?13:0,z,y+6,3,2)
  const tip=x?13:1
  b(crown,tip,5,y+7,2,4);b(crown,tip,6,y+10,2,2)
  p(white,tip,6,y+13,2,2);t(gold,tip,6,y+14,2,2)
 }
 // A taller central keep behind a terrace with faceted snow battlements.
 p(wall,4,1,26,8,8)
 p(white,4,0,27,8,8)
 for(const x of [4,10]){
  b(wall,x,6,28,2,2)
  p(white,x,6,31,2,2);t(white,x,6,32,2,2)
 }
 p(white,4,8,27,8)
 p(wall,4,8,28,8)
 p(white,6,6,28,4,2);b(white,7,6,29,2,2)
 p(gold,7,6,32,2,2);p(gold,7,6,33,2,2)
 p(gold,6,6,34,4,2);p(gold,6,6,35,4,2)
 t(gold,7,6,36,2,2)
 let y=28
 for(let j=0;j<rises[2];j++,y+=4){
  for(const z of [0,4]){
   const trim=j===0||j===3?wall:white
   const pane=j===0?white:j===3?gold:glass
   const course=[trim,trim,pane,pane,trim,trim]
   band(course,5,z,y,2,'Brick')
   if(z===4)band(course,5,z,y+3,2)
  }
  b(wall,5,2,y,6,2)
  p(j===2?white:wall,5,0,y+3,6,4)
 }
 p(white,4,0,y,8,6);p(gold,4,0,y+1,8,6)
 b(crown,5,0,y+2,6,6);p(crown,5,0,y+5,6,6)
 for(const z of [0,2,4])p(crown,5,z,y+6,6,2)
 b(crown,6,1,y+7,4,4);b(crown,6,1,y+10,4,4)
 p(crown,6,1,y+13,4,4);p(white,6,1,y+14,4,4)
 b(crown,7,2,y+15,2,2);b(crown,7,2,y+18,2,2)
 p(white,7,2,y+21,2,2)
 if(i%2){p(gold,7,2,y+22,3,2);t(gold,7,2,y+23,4,2)}
 else t(gold,7,2,y+22,2,2)
 return ['冰堡',name,story,22]
}


function moon(k){
 const {i,b,p,t,band}=k
 const [light,star,name,story]=[
  [gold,white,'金弦月台','月亮替白星留了一个靠窗的座位。穿过云下的拱门，正好赶上今晚的观星会。'],
  [white,sky,'银弦月台','一颗蓝色冰晶飘到了月牙边。值夜人把它记在了云层下面的航海图上。'],
  [yellow,orange,'蜜弦月台','橙色的小行星绕过月梢。天快亮时，它会把那一圈甜甜的光还给太阳。'],
  [pink,gold,'桃弦月台','金星路过的时候，粉红色的月亮藏起一朵云，说那是春天的请柬。'],
  [sky,white,'海弦月台','白色的晶石从海底升起。蓝月亮在半空接住了它，石阶上还留着水光。'],
  [orange,yellow,'秋弦月台','金色的光环是小行星的行李。每到秋夜，它都带着这只圆箱子来找橘月亮。']
 ][i]
 ground(k,blue)
 for(let z=0;z<12;z+=2)t(z%4===0?sky:blue,6,z,2,4,2)
 t(gold,6,12,2,4)
 // Clouds are freestanding stacks on either side of a dark blue underpass.
 for(const x of [0,10]){
  const side=x?14:0,tower=x?10:2
  p(white,x,9,2,6,4);p(sky,x,9,3,6,4)
  p(white,x,9,4,6,4);b(white,x,10,5,6,2)
  p(white,x===0?0:12,9,8,4,4)
  b(white,x===0?1:13,10,9,2,2);t(white,x===0?1:13,10,12,2,2)
  for(const z of [0,4]){
   p(blue,side,z,2,2,4)
   t(z===0?light:sky,side,z,3,2,4)
  }
  p(sky,tower,1,2,4,8)
  b(purple,tower,1,3,4,8)
  p(blue,tower,1,6,4,8)
  for(const z of [1,7]){
   band([purple,star,star,purple],tower,z,7,2,'Brick')
   p(purple,tower,z,10,4,2)
  }
  b(purple,tower,3,7,4,4);p(blue,tower,3,10,4,4)
  b(purple,tower,3,11,4,4)
  for(const z of [1,7])band([purple,star,star,purple],tower,z,11,2,'Brick')
  for(const z of [1,7]){
   p(gold,x?9:2,z,14,5,2);p(purple,x?8:2,z,15,6,2)
  }
  p(purple,tower,3,14,4,4);p(purple,tower,3,15,4,4)
  for(const u of [tower,tower+2]){
   p(blue,u,1,16,2,8)
   p(blue,u,3,17,2,4)
   p(white,u,1,18,2,8)
   t(white,u,3,19,2,4)
   for(const z of [1,7])p(blue,u,z,19,2,2)
  }
 }
 for(const z of [1,7]){
  p(blue,6,z,16,4,2);p(white,2,z,17,12,2);p(white,6,z,18,4,2)
  t(white,6,z,19,4,2)
 }
 for(const x of [2,4,10,12])p(white,x,1,20,2,8)
 for(const z of [1,3,5,7]){
  p(blue,2,z,21,6,2);p(blue,8,z,21,6,2)
  p(white,1,z,22,14,2)
 }
 p(blue,1,1,23,14,8)
 // The arc is four studs deep. The contour is written from the base up,
 // alternating cross ties with the longer rows that grow the two horns.
 const row=(x,w,y,lock=false)=>{
  if(lock){p(light,x,4,24+y,w,4);return}
  for(const z of [4,6])p(light,x,z,24+y,w,2)
 }
 row(4,6,0,true)
 row(3,8,1)
 row(3,9,2)
 row(2,10,3)
 row(2,11,4)
 row(1,13,5)
 row(1,8,6,true)
 row(1,7,7)
 row(1,6,8,true)
 row(11,4,6);row(12,3,7);row(12,3,8);row(13,2,9,true);row(13,2,10,true)
 row(0,6,9)
 row(0,5,10,true)
 b(light,0,4,35,4,4);p(light,0,4,38,4,4)
 b(light,0,4,39,4,4);p(light,0,4,42,4,4)
 b(light,0,4,43,4,4);p(light,0,4,46,4,4)
 row(0,5,23)
 row(0,6,24)
 row(0,7,25)
 for(let x=0;x<8;x+=2)p(light,x,4,50,2,4)
 for(let x=1;x<9;x+=2)p(light,x,4,51,2,4)
 row(1,9,28)
 row(1,10,29)
 row(2,10,30)
 // Weave the four-stud depth of the top horn together at the longest reach.
 for(const z of [4,6]){
  p(light,2,z,55,3,2);p(light,9,z,55,4,2)
 }
 p(light,5,4,55,4,4)
 row(2,12,32)
 row(3,12,33)
 row(3,12,34,true)
 row(3,11,35)
 row(4,9,36,true)
 row(4,8,37,true)
 row(5,6,38,true)
 row(6,4,39,true)
 // A separate mast behind the moon holds one of three celestial shapes.
 const y=24+3*(i%3===0?3:4)
 for(let h=24;h<y;h+=3)b(black,11,1,h,2,2)
 if(i%3===0){
  b(star,11,1,y,2,2)
  p(star,10,1,y+3,4,2);p(star,9,1,y+4,6,2);p(star,8,1,y+5,8,2)
  p(star,8,1,y+6,8,2);p(star,9,1,y+7,6,2);p(star,10,1,y+8,4,2)
  b(star,11,1,y+9,2,2);b(star,11,1,y+12,2,2);t(star,11,1,y+15,2,2)
 }else if(i%3===1){
  p(star,11,1,y,2,2);p(star,10,1,y+1,4,2)
  b(star,10,1,y+2,4,2);p(white,9,1,y+5,6,2)
  p(star,9,1,y+6,6,2);b(star,10,1,y+7,4,2)
  p(star,10,1,y+10,4,2);t(star,11,1,y+11,2,2)
 }else{
  p(star,10,1,y,4,2);b(star,10,1,y+1,4,2)
  p(star,9,1,y+4,6,2);p(white,8,1,y+5,8,2)
  p(gold,8,1,y+6,8,2);p(star,9,1,y+7,6,2)
  b(star,10,1,y+8,4,2);t(star,11,1,y+11,2,2)
 }
 return ['弦月台',name,story,20]
}


function build(style=0,seed=0){
 style=Number(style)
 if(!Number.isInteger(style)||style<0||style>5)style=0
 const index=(seed>>>0)%count,key=style*count+index
 if(!cache.has(key)){
  const k=workspace(style,index)
  const [short,name,story,split]=[tower,gate,mushroom,mill,ice,moon][style](k)
  const parts=k.finish()
  cache.set(key,{short,name,story,parts,split})
 }
 const {short,name,story,parts:source,split}=cache.get(key)
 // A new snapshot on every visit. Editing a saved landmark cannot modify a neighbour's.
 const parts=source.map(p=>({...p}))
 const ranges=split?[parts.filter(p=>p.y<split),parts.filter(p=>p.y>=split)]:[parts]
 return {style,index,short,name,story,parts,ranges}
}
root.StreetLandmarks={build,count}
})(window)

