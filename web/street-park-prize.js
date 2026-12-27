// 飞浪号的双人烟火照. A portrait with no saved player identity,
// images or online state. The seven public wardrobe fields guide the bricks.
;(function(root){
'use strict'
const white=15,black=0,wood=70,gold=191,blue=1,sky=322,pink=29,sand=19
const paints=[
 {name:'草莓汽水',main:4,trim:29,accent:322},
 {name:'薄荷海盐',main:322,trim:27,accent:1},
 {name:'柠檬奶油',main:25,trim:14,accent:2},
 {name:'星空葡萄',main:85,trim:322,accent:29}
]
const hair=[0,72,70,28,19,14,484,320,15],faces=[19,28,70,484,14]
const styles=['side','long','bun','cap'],details=['jacket','stripe','solid']
function look(a,second){
 const color=(name,list,n)=>list.includes(a?.[name])?a[name]:n
 return {hair:color('hair',hair,second?0:70),face:color('face',faces,19),
  shirt:color('shirt',root.B.swatches,second?322:4),pants:color('pants',root.B.swatches,1),
  style:color('style',styles,second?'bun':'side'),detail:color('detail',details,second?'jacket':'stripe'),
  glasses:a?.glasses===true}
}
// Narrow the rectangular compiler to familiar parts for the full wardrobe,
// including pale blue and dark green. Never change the selected colour.
const rare={
 2:[3007,3008,6636,26603,41539],4:[41539],14:[3036,3958],
 25:[2456,3007,3031,3032,3034,3035,3036,3460,3958,4162,26603],
 27:[2456,3008,3032,3034,3035,3036,3460,3958,4162,26603,41539,63864],
 28:[2456,3008,4162,41539],
 29:[2456,3002,3007,3031,3034,3035,3036,3460,3622,3623,3666,3958,4162,6636,26603,41539,63864,87079],
 85:[2431,2456,3002,3008,3009,3031,3032,3034,3035,3622,3795,3958,4162,6636,26603,41539,63864,3070,3068],
 191:[2456,3009,3031,3032,3034,3035,3036,3622,3958,4162,26603,41539,63864],
 212:[2431,3001,3002,3005,3008,3010,3021,3022,3035,3036,3460,3622,3623,3666,3710,3795,3958,4162,26603,41539,63864,87079,3070,3068],
 288:[2456,3003,3009,3032,3034,3035,3036,3460,3622,3795,3958,6636,41539,87079],
 320:[2456,3002,3007,3008,3031,3032,3034,3035,3036,3622,3958,26603,41539],
 322:[2456,3035,3036,3622,3958,4162,26603,41539],
 378:[2456,3001,3002,3003,3008,3009,3031,3032,3034,3036,3460,3622,3795,3958,6636,41539,63864,87079,3068],
 484:[2456,3001,3002,3007,3008,3009,3032,3034,3035,3460,3622,3958,4162,6636,41539,63864]
}
function build(left,right,color){
 const B=root.B,c=paints[Number.isInteger(color)?color:0]||paints[0]
 const kit=root.brickwork({types:B.types,footprint:B.footprint,check:B.check,
  ids:(id,col)=>rare[col]?.includes(parseInt(id,10))?[]:B.ids(id,col)},72)
 const k={...kit,p:kit.plate,b:kit.brick,t:kit.tile,c}
 boat(k)
 passengers(k,look(left,false),1)
 passengers(k,look(right,true),9)
 fireworks(k)
 return {name:'海盗船双人纪念照 · '+c.name,source:'海边游乐园',parts:k.finish()}
}



function boat({p,b,t,strip,c}){
 t(sand,0,13,1,16,2)
 strip([c.main,c.main,c.main,c.main,white,white,gold,gold,gold,gold,white,white,c.main,c.main,c.main,c.main],0,15,1,1,'Tile')
 p(blue,0,0,1,16,8);p(sky,0,8,1,16,4);p(sky,0,12,1,16)
 t(white,0,12,2,16)
 for(const x of [0,13]){t(sky,x,4,2,3,4);t(white,x,8,2,3,4)}
 p(black,3,4,2,10,8)
 p(wood,2,4,3,12,8)
 p(wood,1,4,4,14,8)
 p(gold,0,4,5,16,8)
 p(wood,0,4,6,16,6)
 strip([wood,wood,black,black,wood,wood,wood,wood,wood,wood,wood,wood,black,black,wood,wood],0,10,6,2,'Plate')
 p(wood,0,4,7,16,8)
 p(wood,0,4,8,16,4)
 for(const x of [0,8])p(wood,x,8,8,8,4)
 p(sand,0,4,9,16,6)
 for(const x of [0,10])p(wood,x,10,9,6,2)
 p(wood,6,10,9,4,2)
 // The two gold lanterns and a carved skull echo the life-size ride.
 for(const x of [0,14]){
  b(wood,x,10,10,2,2)
  p(c.main,x,10,13,2,2);p(gold,x,10,14,2,2)
  p(black,x,10,15,2,2);b(gold,x,10,16,2,2)
  p(black,x,10,19,2,2);t(c.main,x,10,20,2,2)
 }
 for(const x of [0,15]){
  b(wood,x,4,10,1,6)
  p(gold,x,4,13,1,6);t(c.main,x,4,14,1,6)
 }
 for(const x of [2,11]){
  p(wood,x,10,10,3,2);p(c.main,x,10,11,3,2)
  t(white,x,10,12,3,2)
 }
 p(c.main,5,10,10,6,2)
 strip([c.main,white,black,black,white,c.main],5,10,11,2,'Plate')
 p(white,5,11,12,6,2)
 strip([white,black,white,white,black,white],5,11,13,2)
 p(white,5,11,16,6,2)
 t(c.main,5,11,17,6,2)
 b(wood,7,4,10,2,6);t(sand,7,4,13,2,6)
}



function passengers({b,p,t,strip,c},a,x){
 const {hair:H,face:F,shirt:T,pants:P,style,detail,glasses}=a
 const contrast=T===white?blue:white
 const row=(colors,z,y,kind='Plate')=>strip(colors,x,z,y,2,kind)
 p(wood,x,4,10,6,4);b(c.main,x,4,11,6,4)
 // Folded legs over the edge of the bench.
 for(const u of [x+1,x+3]){
  p(black,u,8,10,2,2);p(white,u,8,11,2,2)
  b(P,u,8,12,2,2);t(P,u,8,15,2,2)
 }
 p(T,x,4,14,6,4)
 p(T,x,4,15,6,4)
 const long=style==='long'
 const back=long?[H,T,T,T,T,H]:Array(6).fill(T)
 row(back,4,16,'Brick')
 row(detail==='stripe'?[F,contrast,contrast,contrast,contrast,F]:
     detail==='jacket'?[F,T,contrast,contrast,T,F]:[F,T,T,T,T,F],6,16,'Brick')
 row(back,4,19,'Brick')
 row(detail==='jacket'?[T,T,contrast,contrast,T,T]:Array(6).fill(T),6,19,'Brick')
 row([T,T,F,F,T,T],6,22)
 p(T,x,4,22,6,2)
 // Chin, hair, mouth and glasses. Every eye is a two-stud brick.
 for(const u of [x,x+2,x+4])p(F,u,4,23,2,6)
 p(F,x,4,24,6,6)
 const side=style==='long'?H:F,lip=F===wood?black:wood
 for(const y of [25,28]){
  b(H,x,4,y,6,2)
  b(F,x,6,y,6,2)
 }
 row([side,F,lip,lip,F,side],8,25)
 const skin=[side,F,F,F,F,side]
 row(skin,8,26)
 if(glasses)row([black,black,F,F,black,black],8,27)
 else row(skin,8,27)
 row(glasses?[72,black,F,F,black,72]:[side,black,F,F,black,side],8,28,'Brick')
 p(H,x,4,31,6,4);row(glasses?Array(6).fill(black):skin,8,31)
 b(H,x,4,32,6,4)
 row(style==='side'?[H,H,H,F,F,H]:style==='long'?[H,H,F,F,H,H]:[H,F,F,F,F,H],8,32,'Brick')
 const top=style==='cap'?T:H
 p(top,x,4,35,6,6)
 if(style==='cap'){
  p(T,x,4,36,6,3)
  for(const u of [x,x+2,x+4])p(T,u,7,36,2,4)
  t(T,x,9,37,2,2);t(contrast,x+2,9,37,2,2);t(T,x+4,9,37,2,2)
 }else p(H,x,4,36,6,6)
 if(style==='bun'){
  b(H,x+2,5,37,2,2)
  t(c.trim,x+2,5,40,2,2)
 }else t(top,x+1,5,37,4,4)
}



function fireworks({b,p,t,strip,c}){
 // Timbers form both the frame and the sides of the scene. Short brass
 // courses break vertical seams, as in the matching full-size attraction.
 for(let j=0;j<10;j++){
  const y=2+j*3
  const col=j<2?sky:j===2?white:j<5?sky:blue
  if(j===3||j===8){
   for(const x of [0,14]){
    p(wood,x,0,y,2,3)
    p(gold,x,0,y+1,2,3);p(wood,x,0,y+2,2,3)
   }
   b(col,2,0,y,12,2)
  }else{
   for(const x of [0,15])b(wood,x,0,y,1,3)
   b(col,1,0,y,14,2)
  }
 }
 for(const x of [0,14])p(wood,x,0,32,2,3)
 p(blue,2,0,32,12,2)
 const heart=c.main===85?pink:c.main
 const picture=[
  '..+..........+..',
  '.+.+...##...+.+.',
  '..*...####...*..',
  '.***+######+***.',
  '..*..######..*..',
  '.+.+.##..##.+.+.',
  '..+..........+..',
  '.....+....+.....'
 ]
 for(const [j,line] of picture.entries()){
  const colors=[...line.slice(1,-1)].map(a=>a==='.'?blue:a==='*'?gold:a==='+'?white:heart)
  strip(colors,1,0,33+j*3,2,'Brick')
  for(const x of [0,15])b(j===3?white:wood,x,0,33+j*3,1,3)
 }
 for(let x=0;x<16;x+=2)p(wood,x,0,57,2,3)
 p(gold,0,0,58,16,3)
 t(white,0,0,59,16,3)
}


root.StreetParkPrize={build}
})(window)
