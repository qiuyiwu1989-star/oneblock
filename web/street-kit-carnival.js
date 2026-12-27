// 潮汐嘉年华 · version 1. The six pads on each detachable deck belong to StreetKits.
// Sizes are in studs, heights in plates. Everything shown, including the back rooms, is in the bill.
;(function(){
'use strict'
const white=15,cream=19,coal=0,gray=71,slate=72,wood=70,copper=484
const navy=1,teal=322,sky=212,mint=378,pine=288,leaf=2,red=4,rose=29,maroon=320,orange=25,honey=191,gold=14,purple=85
function add(kind,id,name,c,story,make,title){
 StreetKits.add({kind,id,version:1,name,c,story,make,title})
}
// An open arcade at the back. The arch narrows in the penultimate course to
// support the full lintel; long cross plates bind both façades to the side piers.
function shell({b,p},body,trim,glass){
 for(let j=0;j<5;j++){
  const y=j*3,edge=j===0||j===4,c=edge?trim:body
  if(j<4){
   const w=j===3?3:2
   b(c,2,2,y,w,2);b(c,14-w,2,y,w,2)
  }else{
   b(trim,2,2,y,6,2);b(trim,8,2,y,6,2)
  }
  for(const x of [2,13]){
   if(j===1||j===2){
    b(body,x,4,y);b(glass,x,5,y,1,2);b(body,x,7,y)
   }else b(c,x,4,y,1,4)
  }
 }
 b(trim,2,8,12,6,2);b(trim,8,8,12,6,2)
 for(let x=2;x<14;x+=2)p(white,x,2,15,2,8)
}
function walk({p,t},color){
 for(const x of [0,4,8,12])t(gray,x,14,0,4,2)
 for(const x of [0,6,10])t(x===6?color:white,x,13,0,x===6?4:6)
 p(slate,6,10,0,4,2);t(cream,6,10,1,4);t(color,6,11,1,4)
 t(gray,6,12,0,4)
}
function streetLamp({b,p,t},x,c){
 b(slate,x,8,0,2,2);p(cream,x,8,3,2,2)
 for(const y of [4,7])b(c,x,8,y,2,2)
 p(white,x,8,10,2,2);b(gold,x,8,11,2,2);p(c,x,8,14,2,2);t(honey,x,8,15,2,2)
}
function windows({b,p},body,trim,glass,door){
 for(let j=0;j<3;j++){
  const y=j*3
  for(const x of [2,5,10,13])b(j?body:trim,x,8,y,1,2)
  for(const x of [3,11])b(j?glass:trim,x,8,y,2,2)
  for(const x of [6,9])b(door,x,8,y,1,2)
  for(const x of [7,8])b(!j?door:j===1?honey:glass,x,8,y,1,2)
 }
 // Six cantilevers engage two rows of studs inside the wall and project two over the doors.
 for(const x of [2,4,6,8,10,12])p(white,x,8,9,2,4)
 p(body,2,8,10,6,2);p(body,8,8,10,6,2)
 p(trim,2,8,11,6,2);p(trim,8,8,11,6,2)
}
function theatre(k){
 const {b,p,t}=k
 shell(k,cream,maroon,sky);walk(k,red);windows(k,maroon,honey,sky,wood)
 for(const x of [0,14])streetLamp(k,x,maroon)
 // Art deco piers with recessed glass and a row of warm bulbs under the marquee.
 for(const x of [2,5,10,13]){
  b(wood,x,10,0);b(honey,x,10,3);b(white,x,10,6)
 }
 for(const x of [3,11]){
  b(maroon,x,10,0,2);t(honey,x,10,3,2)
 }
 for(let x=2;x<14;x+=2){
  p(red,x,10,10,2,3);p(maroon,x,10,11,2,3)
  p(white,x,10,12,2,2);p(honey,x,12,12);p(white,x+1,12,12)
  p(red,x,10,13,2,3);t(red,x,10,14,2,2);t(maroon,x,12,14,2)
 }
 // A striped popcorn carton opposite the brass queue-barrier posts.
 p(wood,3,11,0,3,2)
 for(const x of [3,4,5]){
  b(x===4?white:red,x,11,1,1,2)
  p(honey,x,11,4,1,2)
  t(x===4?cream:gold,x,11,5,1,2)
 }
 for(const x of [10,12])b(honey,x,11,0,1,2)
 p(maroon,10,11,3,3,2);t(cream,10,11,4,3,2)
 for(const x of [4,10]){
  p(coal,x,4,0,2,2);p(red,x,4,1,2,2);t(maroon,x,4,2,2)
  b(maroon,x,5,2,2);t(red,x,5,5,2)
 }
 b(wood,7,4,0,2,2);p(honey,7,4,3,2,2)
 t(white,7,4,4,1,2);t(cream,8,4,4,1,2)
 // Booth with reels, lens and a tiny signal lamp, visible through the rear arch.
 b(slate,6,6,0,4,2);p(wood,6,6,3,4,2)
 b(coal,6,6,4,3,2);p(gray,6,6,7,3,2)
 t(coal,6,6,8);t(coal,8,6,8);t(gold,7,6,8)
 b(red,9,6,4,1,2);t(honey,9,6,7,1,2)
}
function inn(k){
 const {b,p,t}=k
 shell(k,white,pine,teal);walk(k,teal);windows(k,white,pine,teal,pine)
 streetLamp(k,0,pine)
 for(const x of [2,5,10,13]){
  b(pine,x,10,0);b(white,x,10,3);b(white,x,10,6)
 }
 for(const x of [3,11]){
  b(wood,x,10,0,2);p(pine,x,10,3,2);t(honey,x,10,4);t(white,x+1,10,4)
 }
 for(let x=2;x<14;x+=2){
  const c=(x/2)%2?teal:white
  p(c,x,10,10,2,3);p(c,x,10,11,2,3)
  t(c,x,12,12,2);p(c,x,10,12,2,2)
  if(x!==6&&x!==8)t(pine,x,10,13,2,2)
 }
 p(pine,6,10,13,4,2);t(honey,7,10,14,2,2)
 // Stacked luggage beside the entrance, with a strap and a top handle.
 b(wood,10,11,0,4,2);p(copper,10,11,3,4,2)
 b(maroon,11,11,4,1,2);b(honey,12,11,4,1,2);p(maroon,11,11,7,2,2);t(wood,11,11,8,2)
 b(pine,14,8,0,2,2);p(leaf,14,8,3,2,2)
 b(pine,14,8,4,2,2);p(leaf,14,8,7,2,2)
 t(white,14,9,8);t(gold,15,9,8)
 for(const x of [3,4]){
  b(wood,x,11,0,1,2);p(leaf,x,11,3,1,2)
  t(x===3?rose:white,x,11,4)
 }
 // Walnut check-in counter, open guestbook, brass bell and a wall of tagged keys.
 for(const x of [5,9])b(wood,x,5,0,2,2)
 p(cream,5,5,3,6,2);p(wood,5,5,4,6,2)
 t(cream,5,5,5,2,2);t(white,7,5,5,2,2)
 p(coal,9,5,5,2,2);p(honey,9,5,6,2,2);t(gold,9,5,7,2)
 for(const x of [3,11]){
  for(let j=0;j<2;j++){
   const y=j*4
   b(wood,x,6,y,2,2);p(cream,x,6,y+3,2,2)
   b(j?honey:pine,x,5,y);b(wood,x+1,5,y)
   p(wood,x,5,y+3,2)
  }
 }
 p(slate,7,3,0,2);t(honey,7,3,1,2)
}
function studio(k){
 const {b,p,t}=k
 shell(k,cream,maroon,teal)
 // A projecting piano keyboard doubles as a balcony rail.
 for(let x=2;x<14;x+=2){
  p(cream,x,8,0,2,4);p(maroon,x,8,1,2,4);p(white,x,8,2,2,4)
 }
 for(const y of [3,6,9]){
  for(const x of [2,5,10,13])b(y===9?maroon:cream,x,8,y,1,2)
  for(const x of [3,11])b(y===9?white:teal,x,8,y,2,2)
  b(y===9?cream:sky,6,8,y,4,2)
 }
 for(const x of [2,12]){
  b(pine,x,10,3,2,2)
  p(leaf,x,10,6,2,2);t(rose,x,11,7);t(gold,x+1,11,7)
 }
 p(coal,4,10,3,8,2)
 for(let x=4;x<12;x++){
  p(white,x,10,4,1,2);b([4,6,9,11].includes(x)?coal:white,x,10,5,1,2);t(white,x,10,8,1,2)
 }
 // Baby grand with ebony keys, sheet music, seat and a brass metronome.
 b(wood,4,6,0,8,2);b(coal,4,6,3,8,2)
 for(const x of [4,10])b(coal,x,5,0,2)
 p(coal,4,5,3,2);p(coal,10,5,3,2)
 b(coal,6,5,0,4);p(coal,6,5,3,4)
 for(let x=4;x<12;x++)t([5,6,8,10].includes(x)?coal:white,x,5,4)
 p(wood,4,6,6,8,2);b(cream,6,6,7,4);t(white,6,6,10,4)
 b(honey,10,6,7,2,2);t(gold,10,6,10,2)
 b(maroon,7,3,0,2,2);t(red,7,3,3,2,2)
}
function chart(k){
 const {b,p,t}=k
 shell(k,white,pine,sky)
 for(let x=2;x<14;x+=2)p(pine,x,8,0,2,4)
 p(cream,2,8,1,12,2);p(pine,2,8,2,12,2)
 for(const y of [3,6,9]){
  for(const x of [2,13])b(white,x,8,y,1,2)
  for(const x of [3,11])b(y===9?pine:sky,x,8,y,2,2)
  if(y===9){
   b(white,5,8,y,1,2);b(honey,6,8,y,4,2);b(white,10,8,y,1,2)
  }else{
   for(const x of [5,10])b(honey,x,8,y,1,2)
   b(y===3?teal:sky,6,8,y,4,2)
  }
 }
 // A pair of signal flags on the outside, and a blue-and-gold compass rose.
 for(const x of [2,11]){
  p(pine,x,10,1,3,2);p(white,x,10,2,3,2)
  b(x===2?orange:navy,x,10,3,3,2);t(white,x,10,6,3,2)
 }
 p(white,5,10,1,6,2);p(honey,5,10,2,6,2)
 p(teal,6,10,3,4,2);p(red,7,10,4,2,2);p(white,7,10,5,2,2);p(red,7,10,6,2,2);t(honey,7,10,7,2,2)
 // Fold-out sea chart, lighthouse marker, two instrument cases and the navigator's seat.
 for(const x of [5,9])b(wood,x,5,0,2,2)
 p(cream,5,5,3,6,2)
 t(sky,5,5,4,2,2);t(leaf,7,5,4,2);t(teal,7,6,4,2)
 p(red,9,5,4,2,2);p(white,9,5,5,2,2);t(gold,9,5,6,2)
 b(wood,7,3,0,2,2);t(teal,7,3,3,2,2)
 for(const x of [3,11]){
  b(slate,x,5,0,2,2);p(cream,x,5,3,2,2)
  b(x===3?navy:pine,x,5,4,2,2);p(white,x,5,7,2,2);t(honey,x,5,8,2)
 }
}
add('shop','tide-theatre','潮声剧院',maroon,'末场散了，两张票还放在红座之间。往里看，放映机上的红灯还亮着。',theatre)
add('shop','pilot-inn','飞行员旅店',pine,'门边的行李是谁的？翻开登记簿，按一下黄铜铃，看看还有哪把钥匙没取。',inn)
add('floor','whale-studio','鲸歌排练室',cream,'阳台是一排琴键。转到背面，琴谱摊在木琴架上，节拍器在等下一首。',studio)
add('floor','chart-room','领航图室',teal,'橙蓝信号旗下摊着一张海图，沿着绿色小岛找到红白相间的灯塔。',chart)
// A low terrace projects only one stud at either side of the standard 12 × 8 deck.
function terrace({b,p,t},body,trim){
 for(const x of [1,7,9])for(const z of [2,6])p(white,x,z,0,x===7?2:6,4)
 for(let x=1;x<15;x+=2)p(body,x,2,1,2,8)
 for(const z of [2,9]){
  for(let x=1;x<15;x+=2){
   p(trim,x,z===2?1:9,2,2,2)
   t((x%4===1)?white:trim,x,z===2?1:10,3,2)
  }
 }
 for(const x of [1,13])for(const z of [2,9]){
  b(trim,x,z,3,2);t(gold,x,z,6,2)
 }
}
function whale(k){
 const {b,p,t}=k
 terrace(k,teal,navy)
 // The small waves under the belly connect the tail and both projecting cheek plates.
 for(const x of [2,8])p(teal,x,3,2,6,6)
 b(white,2,4,3,8,4);b(white,10,5,3,4,2)
 p(white,2,3,6,8,6);p(white,10,5,6,4,2)
 b(white,2,3,7,4,6);b(white,8,3,7,2,6);b(white,6,5,7,2,2)
 // Long plates spanning the belly carry the pair of side fins.
 for(const z of [1,7])for(let j=0;j<3;j++)p(j?teal:white,6,z,7+j,2,4)
 for(const z of [1,9]){b(teal,6,z,10,2,2);t(navy,6,z,13,2,2)}
 b(teal,10,5,7,4,2)
 // Two-sided eyes, blush, blue fins and a white point of reflected light.
 for(const z of [3,8]){
  b(navy,1,z===3?3:7,10,2,2);b(coal,3,z,10);b(rose,4,z,10)
  b(navy,5,z,10,5)
  p(navy,1,z,13,2);p(white,3,z,13);p(navy,4,z,13,6)
 }
 for(const z of [4,6]){
  b(navy,3,z,10,2,2);b(navy,5,z,10,5,2)
  p(navy,1,z,13,3,2);p(navy,4,z,13,6,2)
 }
 b(navy,1,5,10,2,2)
 for(const x of [2,4,6,8])b(navy,x,3,14,2,6)
 p(navy,3,4,17,6,4)
 // Tail rises behind the head, then splits fore and aft.
 b(navy,10,5,10,4,2);p(navy,10,5,13,4,2)
 b(navy,12,5,14,2,2)
 p(navy,12,4,17,2,4)
 for(const z of [3,7]){
  b(teal,12,z,18,2,2);t(navy,12,z,21,2,2)
 }
 // Two rows of white water flank the fins.
 for(const z of [2,9])for(const x of [5,7]){
  p(sky,x,z,3,2);t(white,x,z,4,2)
 }
 // A stepped plume, locked into the top of the whale.
 b(teal,5,5,18,2,2);p(sky,4,5,21,4,2)
 p(teal,3,5,22,6,2);p(sky,3,5,23,6,2)
 for(const x of [2,8]){
  b(teal,x,5,24,2,2);p(sky,x,5,27,2,2);t(white,x,5,28,2,2)
 }
}
function airship(k){
 const {b,p,t}=k
 terrace(k,cream,maroon)
 // Twin-window gondola with the lantern in the central gap.
 b(wood,5,4,2,6,4);p(honey,5,4,5,6,4)
 for(const x of [5,10])b(wood,x,4,6,1,4)
 for(const x of [6,8])b(sky,x,4,6,2,4)
 for(const x of [5,10])b(wood,x,4,9,1,4)
 b(gold,7,5,9,2,2)
 p(maroon,5,4,12,6,4)
 p(orange,3,4,13,6,4);p(orange,9,4,13,4,4)
 for(const x of [2,8])p(honey,x,4,14,6,4)
 for(const x of [2,4,6,8,10,12])b([red,white,orange,orange,white,red][(x-2)/2],x,3,15,2,6)
 // Tie across the six gores, then expand the envelope with rounded, stepped tips.
 for(const z of [3,5,7]){
  p(red,1,z,18,4,2);p(red,5,z,18,6,2);p(red,11,z,18,4,2)
 }
 b(honey,0,4,19,2,4);b(red,14,4,19,2,4)
 for(const x of [2,4,6,8,10,12]){
  const c=[red,white,orange,orange,white,red][(x-2)/2]
  const outer=x===2||x===12
  b(c,x,outer?3:2,19,2,outer?6:8)
  b(c,x,outer?3:2,22,2,outer?6:8)
  b(c,x,outer?4:3,25,2,outer?4:6)
 }
 // A red tail fin and a pair of navigation lights.
 b(red,14,4,22,2,4);b(red,14,5,25,2,2);b(red,14,5,28,2,2);t(honey,14,5,31,2,2)
 p(honey,4,4,28,8,4)
 for(const x of [4,8])t(red,x,5,29,4,2)
 for(const x of [2,12]){
  b(wood,x,5,2,2,2);p(gold,x,5,5,2,2);t(white,x,5,6,2,2)
 }
}
function wheel(k){
 const {b,p,t}=k
 terrace(k,pine,teal)
 // The wheel is a stationary sculpture. Each projecting car shares a two-stud
 // deep base with the open lattice, instead of hanging unsupported from its axle.
 const rim=(x,w,row,c=navy)=>b(c,x,5,2+3*row,w,2)
 function car(x,row,c,window=sky){
  const y=2+3*row
  p(c,x,5,y,2,4);p(c,x,5,y+1,2,4)
  b(navy,x,5,y+2,2,2);b(window,x,7,y+2,2,2);p(c,x,5,y+5,2,4)
 }
 for(const x of [3,10])b(white,x,4,2,3,1)
 for(const x of [4,8])rim(x,4,0,navy)
 rim(3,4,1);rim(9,4,1);car(7,1,red)
 rim(2,2,2);rim(12,2,2);car(4,2,orange);car(10,2,purple)
 rim(1,2,3);rim(7,2,3,honey);rim(13,2,3)
 car(1,4,teal);car(13,4,gold)
 for(const x of [5,7,9])rim(x,2,4,x===7?honey:cream)
 for(const row of [5,6]){
  rim(3,4,row,row===5?cream:white);rim(9,4,row,row===5?cream:white)
 }
 car(7,5,honey,red)
 rim(1,2,6);rim(13,2,6)
 rim(1,4,7);rim(7,2,7,honey);rim(11,4,7)
 rim(1,2,8);rim(7,2,8,honey);rim(13,2,8)
 car(3,8,rose);car(11,8,red)
 rim(7,2,9,honey)
 rim(4,2,10);rim(10,2,10);car(7,10,orange)
 rim(5,2,11);rim(9,2,11)
 p(navy,5,5,38,6,2);t(gold,7,5,39,2,2)
 // Lanterns frame the boarding platform.
 for(const x of [2,12]){
  b(honey,x,7,2,2,2);t(gold,x,7,5,2,2)
 }
}
add('roof','blue-whale','喷泉蓝鲸',navy,'留意蓝鲸两侧的眼睛。它向海湾喷起两朵白色水花，向下一班船道早安。',whale,'鲸歌音乐厅')
add('roof','airship','霞光飞艇',orange,'窗间一盏金灯亮起，飞行员沿着红色尾鳍检查飞艇，准备迎接日出。',airship,'云帆旅店')
add('roof','sky-wheel','星环摩天轮',teal,'在夜场开放前数一数，八个小座舱里，哪两个会先遇到潮水？',wheel,'潮汐嘉年华')
})()
