// 住进我的积木家. X and Z are zero-based stud indices. Y is in plate heights.
// All free space, routing and furniture markers are checked against the final parts.
;(function(root){
'use strict'
const houses=[
 {id:'cottage',name:'林间山屋',story:'沿着尖屋顶数到烟囱，入夜后窗边还亮着一盏灯。'},
 {id:'coast',name:'蓝湾别墅',story:'从白色露台往外望，归航的船刚好停在落日下。'},
 {id:'loft',name:'街角洋房',story:'推开街角的门，走到有高窗的那间屋，外面已经华灯初上。'},
 {id:'garden',name:'花庭小筑',story:'枝头开出了第一朵花，楼上的风把花香送到门前。'}
]
const hues=[
 ['cream','奶油红',19,4,320],
 ['mint','薄荷湖',378,322,288],
 ['peach','杏桃粉',29,4,70],
 ['navy','海盐蓝',212,1,0],
 ['honey','蜂蜜黄',191,25,484],
 ['plum','紫藤花',15,29,85]
]
const palettes=hues.map(([id,name,...colors])=>({id,name,colors,hex:colors.map(i=>root.LIB.e.colors[i].hex)}))
const rooms=[
 {id:'lounge',name:'客厅',action:'坐下小憩',object:'沙发'},
 {id:'kitchen',name:'厨房',action:'煮一锅汤',object:'灶台'},
 {id:'studio',name:'画室',action:'画一幅画',object:'画架'},
 {id:'bedroom',name:'卧室',action:'做个好梦',object:'小床'},
 {id:'library',name:'书房',action:'翻开新书',object:'书桌'},
 {id:'music',name:'琴房',action:'练习琴键',object:'钢琴'}
]
const initial={house:'cottage',palette:'cream',lower:'kitchen',upper:'bedroom'}
function normalize(source){
 const config={}
 for(const [key,choices] of [['house',houses],['palette',palettes],['lower',rooms],['upper',rooms]]){
  config[key]=choices.find(v=>v.id===source?.[key])?.id||initial[key]
 }
 return config
}
function pick(seed=0){
 let n=(Number(seed)>>>0)^0x46dfa31e
 function choose(items){
  n=(Math.imul(n^n>>>15,0x2c1b3c6d)+1013904223)>>>0
  return items[n%items.length].id
 }
 const house=choose(houses),palette=choose(palettes),lower=choose(rooms)
 return {house,palette,lower,upper:choose(rooms.filter(r=>r.id!==lower))}
}
// build(config) -> {name,story,config,parts,ranges:[lower,upper,roof],levels,check,revision}
// levels[] -> {id,name,index,start,floor,top,grid,spawn,target,look,windowSeat,effect,action,object}
// spawn, target, look and windowSeat use integer cell coordinates {x,z}. grid[z][x] is 1 along connected open floor.
// effect is the exact centre of a stud on the furniture, with absolute plate height.
// The front door faces +Z. The open rear faces -Z. floor is the absolute standing plate height.

const white=15,ink=0,stone=71,slate=72,taupe=28,sand=19,wood=70,clay=484
const gold=191,orange=25,red=4,seal=320,pink=29,celadon=378,jade=288,grass=2,water=322,sky=212,blue=1,grape=85
const starts=[0,22,44]
function builder(config){
 const k=root.brickwork(root.B,stone)
 const {brick:b,plate:p,tile:t}=k
 const band=(colors,x,z,y,d=1,type='Plate',flip=false)=>k.strip(colors,x,z,y,d,type,flip)
 const palette=palettes.find(v=>v.id===config.palette)
 const [wall,spot,cap]=palette.colors
 const timber=config.house==='cottage'?wood:config.house==='loft'?slate:white
 const crown=config.house==='cottage'?wood:config.house==='garden'?jade:cap
 // Each balcony is held by one interface over the two side walls. Bridge
 // the central span from both directions, keeping the rear edge fully open.
 function foundation(){
  p(slate,0,0,1,16,10)
  p(slate,0,10,1,16,3)
  p(sand,0,0,2,7,8,true)
  p(sand,10,0,2,6,8)
  p(sand,0,8,2,16,2,true)
  // Inset the runner at floor level. Its border frames the player's
  // stopping point without adding a step at the door.
  t(sand,7,0,2,3,2);t(sand,7,6,2,3,2)
  t(spot,7,2,2,3);t(white,7,3,2,3,2);t(spot,7,5,2,3)
  p(stone,0,10,2,6,3);p(stone,10,10,2,6,3)
  t(sand,6,10,2,4,3)
  t(stone,0,14,1,16,2);t(taupe,0,13,1,16)
 }
 function capWalls(y){
  // y is the next stack's first plate. Bracket the inner edge of each
  // wall, then interrupt the exposed studs with tile-covered gaps.
  for(const s of [-1,1]){
   const x0=w=>s<0?0:16-w
   for(let z=0;z<8;z+=2){
    p(wall,x0(3),z,y-4,3,2)
    p(timber,x0(3),z,y-3,3,2)
   }
   p(timber,x0(3),0,y-2,3,4)
   p(timber,x0(3),4,y-2,3,6)
   const pad=s<0?1:13
   t(timber,x0(1),0,y-1,1,10)
   for(const z of [0,3,6,8])p(timber,pad,z,y-1,2,2)
   for(const z of [2,5])t(timber,pad,z,y-1,2)
  }
  p(timber,3,8,y-2,10,2)
  t(timber,3,8,y-1,10,2)
 }
 function levelFloor(y){
  for(const s of [-1,1]){
   const x=s<0?0:12
   for(const z of [0,3,6,8])p(white,x,z,y,4,2)
   p(sand,s<0?0:10,0,y+1,6,8)
   p(sand,s<0?0:10,8,y+1,6,2)
   p(sand,s<0?0:12,0,y+2,4,6)
   p(sand,s<0?0:12,6,y+2,4,4)
  }
  if(y===starts[1]){
   // Upstairs, plates carry the pattern over the unsupported centre.
   p(sand,4,0,y+2,8,2);p(spot,4,2,y+2,8)
   p(white,4,3,y+2,8,2);p(spot,4,5,y+2,8)
   p(sand,4,6,y+2,8,4)
  }else{
   p(sand,4,0,y+2,8,4)
   p(sand,4,4,y+2,8,6)
  }
 }
 function sidewalls(y){
  for(const x of [0,14]){
   const u=x===0?0:15
   b(timber,x,0,y,2,8)
   for(const j of [0,1]){
    const v=y+5+j*5
    p(wall,x,0,v-2,2,2);p(wall,u,2,v-2,1,6)
    p(timber,x,0,v-1,2,8)
    b(wall,x,0,v,2,2)
    b(timber,x,2,v,2)
    if(!j)b(sky,x,3,v,2,2)
    b(timber,x,5,v,2)
    b(wall,x,6,v,2,2)
   }
   p(wall,x,0,y+13,2,8)
   p(wall,x,0,y+14,2,4)
   p(timber,x,4,y+14,2,6)
  }
 }

 const cottage=config.house==='cottage',coast=config.house==='coast'
 const loft=config.house==='loft',garden=config.house==='garden'
 function flowerbox(x,z,y,n,c){
  p(wood,x,z,y,n,2)
  p(jade,x,z,y+1,n,2);p(grass,x,z,y+2,n,2)
  for(let i=0;i<n;i+=2){
   const w=Math.min(2,n-i)
   p(i===2?white:c,x+i,z,y+3,w,2)
   t(i===2?gold:i===4?pink:white,x+i,z,y+4,w,2)
  }
 }
 function pine(x,y){
  // Snow on the roots and canopy. One branch projects per side.
  p(stone,x,10,y,6,2)
  for(const a of [x,x+4])t(white,a,10,y+1,2,2)
  p(wood,x+2,10,y+1,2,2);p(wood,x+2,10,y+2,2,2)
  p(wood,x+2,9,y+3,2,3)
  p(jade,x+1,10,y+4,4,2)
  p(jade,x,10,y+5,6,2)
  p(grass,x,10,y+6,6,2)
  p(jade,x+1,10,y+7,4,2)
  p(jade,x+2,10,y+8,2,2)
  p(jade,x+1,10,y+9,4,2)
  p(grass,x+1,10,y+10,4,2)
  p(jade,x+2,10,y+11,2,2)
  t(white,x+2,10,y+12,2,2)
 }
 function lantern(x,y){
  p(wood,x,8,y+4,2,4);p(wood,x+2,10,y+4,4,2)
  t(wall,x+2,10,y+5,4,2)
  p(wood,x,10,y+5,2,2);b(wood,x,10,y+6,2,2)
  p(slate,x,10,y+9,2,2);b(gold,x,10,y+10,2,2)
  t(ink,x,10,y+13,2,2)
 }
 function topiary(x,y){
  p(wood,x,10,y+4,6,2);p(clay,x,10,y+5,6,2)
  for(const a of [x,x+4])t(white,a,10,y+6,2,2)
  p(jade,x+2,10,y+6,2,2);p(jade,x+2,10,y+7,2,2)
  p(grass,x+1,10,y+8,4,2)
  p(jade,x+1,10,y+9,4,2)
  band([grass,gold,grass,grass],x+1,10,y+10,2)
  p(grass,x+1,10,y+11,4,2)
  t(jade,x+2,10,y+12,2,2)
 }
 function buoy(x,y){
  p(white,x,10,y+4,6,2)
  p(red,x+1,10,y+5,4,2)
  band([white,red,red,white],x+1,10,y+6,2)
  band([red,sky,sky,red],x+1,10,y+7,2,'Brick')
  band([white,red,red,white],x+1,10,y+10,2)
  t(red,x+1,10,y+11,4,2)
 }
 function front(y){
  const upper=y>3
  const facing=loft?cap:cottage?wall:coast?white:wall
  const border=loft?stone:cottage?wood:garden?white:cap
  for(const x of [0,10]){
   const start=x===0?2:10
   if(!upper){
    b(loft?slate:coast?white:cottage?stone:wall,x,8,y,6,2)
    if(coast||loft){
     p(coast?water:slate,x,10,y,6,2)
     p(coast?white:stone,x,10,y+1,6,2)
     p(coast?spot:slate,x,10,y+2,6,2)
    }else if(cottage&&!x)pine(x,y)
    else b(timber,x,10,y,6,2)
    t(coast?sky:stone,x,12,y,6)
   }else{
    for(let i=0;i<6;i+=2){
     p(timber,x+i,8,y,2,3)
     p(facing,x+i,8,y+1,2,4)
    }
    p(border,x,8,y+2,6,2)
    p(border,x===0?0:12,10,y+2,4,2)
   }
   const tree=cottage&&!upper&&!x
   if(tree){for(const a of [x,x+4])p(wood,a,9,y+3,2)}
   else p(coast?white:timber,x,9,y+3,6,3)
   if(coast&&x&&!upper)buoy(x,y)
   else if(coast){
    const side=x===0?0:14
    p(white,x,10,y+4,6,2)
    b(spot,side,10,y+5,2,2);t(white,side,10,y+8,2,2)
    t(white,x===0?2:10,10,y+5,4,2)
   }else if(loft){
    const side=x===0?0:14
    const inwards=x===0?2:10
    b(stone,side,10,y+4,2,2)
    for(let i=0;i<2;i++){
     b(border,side,10,y+7+3*i,2,2)
    }
    p(white,side,10,y+13,2,2);p(stone,side,10,y+14,2,2)
    if(upper)flowerbox(inwards,10,y+4,4,spot)
    else{
     p(cap,inwards,10,y+4,4,2)
     t(spot,inwards,10,y+5,4,2)
    }
   }else if(garden&&!upper){
    topiary(x,y)
   }else if(cottage&&!upper){
    if(x)lantern(x,y)
   }else{
    flowerbox(x,10,y+4,6,spot)
   }
   for(const j of [0,1]){
    const v=y+5+j*5
    if(j)p(coast?white:wall,x,9,v-2,6)
    if(cottage&&!upper&&x&&!j)p(border,x+2,8,v-1,4,2)
    else p(j?facing:border,x,8,v-1,6,2)
    const colors=coast?[white,sky,water,water,sky,white]:
     loft?[facing,white,water,sky,white,facing]:
     garden?[jade,white,sky,sky,white,jade]:[timber,wall,gold,gold,wall,timber]
    if(cottage&&j===1){
     band([timber,wall],x,8,v,2,'Brick')
     band([wall,timber],x+4,8,v,2,'Brick')
    }else if(coast&&j===1){
     b(white,x,8,v,2,2);b(white,x+4,8,v,2,2)
    }else if(garden&&j===1){
     band([jade,white],x,8,v,2,'Brick')
     band([white,jade],x+4,8,v,2,'Brick')
    }else band(colors,x,8,v,2,'Brick')
   }
   p(facing,x,8,y+13,6,2)
   for(let j=0;j<4;j+=2)p(border,start+j,8,y+14,2,3)
   p(coast?white:spot,start,8,y+15,4,4)
  }
  if(upper)balcony(y)
  for(const x of [0,14]){
   if(loft)p(border,x,8,y+15,2,4)
   else p(spot,x,8,y+15,2,2)
  }
  p(loft?slate:timber,4,8,y+16,8,4)
  for(const x of [0,12])p(border,x,8,y+16,4,2)
  if(loft)for(const x of [0,12])p(stone,x,10,y+16,4,2)
  else for(const x of [2,12])p(timber,x,10,y+16,2,2)
  const w=loft?16:12,u=loft?0:2
  p(garden?white:crown,u,10,y+17,w,2)
  if(garden){
   for(let i=0;i<6;i++)t(i%2?spot:white,2+i*2,10,y+18,2,2)
  }else{
   t(cottage?cap:loft?white:spot,u,10,y+18,w,2)
  }
 }

 function balcony(y){
  p(crown,4,10,y+2,8,2)
  p(timber,6,10,y+3,4,2)
  if(cottage){
   for(const x of [6,9])b(wood,x,10,y+4,1,2)
   p(sand,6,10,y+7,4,2);t(wood,6,10,y+8,4,2)
  }else if(loft){
   p(slate,6,10,y+4,4,2)
   band([white,cap,cap,white],6,10,y+5,2,'Brick')
   p(slate,6,10,y+8,4,2);t(stone,6,10,y+9,4,2)
  }else if(coast){
   for(let j=0;j<3;j++)p(j%2?red:white,7,10,y+4+j,2,2)
   for(const x of [6,9])b(red,x,10,y+4,1,2)
   p(white,6,10,y+7,4,2);t(spot,6,10,y+8,4,2)
  }else{
   b(jade,6,10,y+4,4,2)
   p(grass,6,10,y+7,4,2);p(white,7,10,y+8,2,2)
   t(pink,7,10,y+9,2,2)
  }
 }
 function roof(y){
  for(let x=0;x<16;x+=2){
   p(crown,x,0,y,2,4)
   p(crown,x,4,y,2,8)
  }
  if(cottage)chalet(y+1)
  if(coast)harbor(y+1)
  if(loft)clock(y+1)
  if(garden)blossom(y+1)
 }
 function chalet(y){
  // A full-depth stepped gable. The centre window is built into both
  // ends, and a little side chimney interrupts only the rear slope.
  p(cap,0,0,y,16,12)
  for(const s of [-1,1]){
   const x=s<0?0:15
   t(spot,x,0,y+1,1,6);t(spot,x,6,y+1,1,6)
  }
  for(let j=1;j<=6;j++){
   const h=y+1+(j-1)*3,w=16-2*j,tie=j===1||j===4
   for(const z of [0,10]){
    const row=Array(w).fill(wall)
    row[0]=row[w-1]=cap
    if(j===2||j===3){
     row[w/2-2]=row[w/2+1]=wood
     row[w/2-1]=row[w/2]=j===2?gold:sky
    }else if(j===4){
     row[w/2-2]=row[w/2+1]=wood
    }
    if(tie){band(row,j,z,h,2);band(row,j,z,h+1,2)}
    else band(row,j,z,h,2,'Brick')
    for(const x of [j,15-j])t(spot,x,z,h+3,1,2)
   }
   const end=j<3?16-j:Math.min(11,16-j)
   p(cap,j,2,h,end-j,8)
   p(cap,j,2,h+1,end-j,8,true)
   if(!tie)p(cap,j,2,h+2,end-j,8)
   else{
    if(j===1){
     for(let x=j;x<end;x+=2){p(wood,x,0,h+2,2,6);p(wood,x,6,h+2,2,6)}
    }else{
     p(cap,4,0,h+2,1,12)
     for(const x of [5,7]){p(wood,x,0,h+2,2,6);p(wood,x,6,h+2,2,6)}
     p(wood,9,0,h+2,2,3);p(wood,9,5,h+2,2,7)
     p(wood,11,2,h+2,2);p(wood,9,3,h+2,4,2)
     p(cap,11,0,h+2,1,2);p(cap,11,5,h+2,1,7)
    }
   }
   if(j>=3&&j<5){
    const right=16-j
    if(right>11){
     p(cap,11,5,h,right-11,5);p(cap,11,5,h+1,right-11,5,true);if(!tie)p(cap,11,5,h+2,right-11,5)
    }
   }
   for(const x of [j,15-j]){
    if(j===3||j===4){
     if(x>10)t(cap,x,5,h+3,1,5)
     else t(cap,x,2,h+3,1,8)
    }else t(cap,x,2,h+3,1,8)
   }
  }
  b(wood,7,0,y+19,2,12)
  p(cap,6,0,y+22,4,12)
  p(spot,7,0,y+23,2,12)
  for(let i=0;i<4;i++)if(i===1){p(clay,11,2,y+10,2,3);p(clay,11,2,y+11,2,3)}else b(i===2?stone:clay,11,2,y+7+i*3,2,3)
  p(slate,11,2,y+19,2,3);t(ink,11,2,y+20,2,3)
 }

 function harbor(y){
  // A walkaround lantern house, two loungers and an octagonal sunshade.
  p(white,0,0,y,16,12)
  for(const z of [0,10])p(cap,0,z,y+1,16,2)
  p(white,0,2,y+1,8,8)
  p(sand,8,2,y+1,8,8)
  p(cap,1,3,y+2,6,6)
  b(white,1,3,y+3,6,6);p(spot,1,3,y+6,6,6)
  b(spot,2,4,y+7,4,4);p(white,2,4,y+10,4,4)
  b(white,2,4,y+11,4,4);p(cap,2,4,y+14,4,4)
  p(spot,1,4,y+15,6,4);p(white,1,3,y+16,6,6)
  for(const x of [1,6])t(cap,x,3,y+17,1,6)
  for(const z of [3,8])t(cap,2,z,y+17,4)
  p(cap,2,4,y+17,4,4)
  for(const x of [2,5])b(white,x,4,y+18,1,4)
  b(gold,3,4,y+18,2,4)
  p(gold,2,4,y+21,4,4);p(cap,2,4,y+22,4,4)
  p(spot,1,4,y+23,6,4);p(spot,2,4,y+24,4,4)
  p(spot,2,4,y+25,4,4);p(spot,3,5,y+26,2,2)
  t(white,3,5,y+27,2,2)
  for(const x of [9,13]){
   p(wood,x,7,y+2,2,4)
   p(white,x,7,y+3,2,4)
   t(spot,x,9,y+4,2,2);p(spot,x,7,y+4,2,2)
   p(white,x,7,y+5,2,2);t(white,x,7,y+6,2,2)
  }
  p(white,10,2,y+2,4,4);p(sand,10,2,y+3,4,4)
  b(wood,11,3,y+4,2,2)
  p(white,11,3,y+7,2,2)
  p(white,10,3,y+8,4,2)
  p(spot,10,2,y+9,4,4)
  p(spot,10,1,y+10,4,6)
  p(white,9,2,y+11,6,4)
  for(const z of [1,6])t(spot,10,z,y+11,4)
  for(const x of [9,14])t(spot,x,2,y+12,1,4)
  p(spot,10,2,y+12,4,4)
  for(const z of [2,5])t(white,10,z,y+13,4)
  t(white,10,3,y+13,1,2);t(white,13,3,y+13,1,2)
  p(gold,11,3,y+13,2,2);t(white,11,3,y+14,2,2)
 }
 function clock(y){
  // Brass-framed clock tower. The two faces point to the same local hour.
  p(cap,0,0,y,16,12)
  p(slate,0,1,y+1,16,10);p(spot,1,2,y+2,14,8)
  p(stone,1,2,y+3,14,8);p(slate,2,2,y+4,12,8)
  p(cap,2,2,y+5,12,8);p(spot,3,2,y+6,10,8)
  p(white,3,2,y+7,10,8)
  p(slate,4,2,y+8,8,8)
  const rows=[
   '##oooo##','#o....o#','o..i...o','o..i...o','o..i...o',
   'o..i.i.o','o..ii..o','o..r...o','o......o','o......o',
   'o......o','#o....o#','##oooo##'
  ]
  const fill={'#':cap,o:gold,'.':white,i:ink,r:red}
  for(const z of [2,8]){
   for(let i=0;i<rows.length;i++){
    const row=rows[rows.length-i-1]
    const colors=[...row].map(v=>fill[v])
    band(z===2?colors.reverse():colors,4,z,y+9+i,2)
   }
  }
  for(let j=0;j<4;j++)b(stone,4,4,y+9+j*3,8,4,!!(j%2))
  p(slate,4,4,y+21,8,4)
  for(const x of [4,6,8,10])p(slate,x,2,y+22,2,8)
  p(cap,4,2,y+23,8,8)
  p(spot,5,2,y+24,6,8);p(cap,6,2,y+25,4,8)
  p(gold,7,4,y+26,2,4)
  p(gold,7,5,y+27,2,2);t(spot,7,5,y+28,2,2)
  for(const x of [1,13]){
   b(stone,x,0,y+1,2)
  }
 }
 function blossom(y){
  // A flower larger than the windows, with three-dimensional curled petals.
  p(white,0,0,y,16,12)
  p(jade,0,1,y+1,16,10)
  for(const x of [0,12])for(const z of [1,9])flowerbox(x,z,y+2,4,pink)
  for(const x of [0,12]){
   p(grass,x,3,y+2,4,6);p(grass,x,4,y+3,4,4)
   b(jade,x+1,5,y+4,2,2);p(grass,x+1,5,y+7,2,2)
   t(spot,x+1,5,y+8,2,2)
  }
  p(jade,4,2,y+2,8,8);p(grass,5,3,y+3,6,6)
  b(jade,6,4,y+4,4,4)
  p(jade,5,4,y+7,6,4)
  p(grass,4,4,y+8,8,4)
  p(grass,3,4,y+9,10,4)
  for(const x of [3,11]){
   p(jade,x,4,y+10,2,4)
   t(grass,x,4,y+11,2,4)
  }
  p(jade,5,4,y+10,6,4);p(jade,6,4,y+11,4,4)
  const petal=({cream:red,mint:pink,peach:white,navy:sky,honey:gold,plum:grape})[palette.id]
  const rim=petal===white?pink:white,pollen=petal===gold?clay:gold
  p(rim,6,3,y+12,4,6)
  b(petal,5,3,y+13,6,6)
  p(petal,5,3,y+16,6,6)
  for(let i=0;i<4;i++){
   p(petal,4-i,5,y+17+i,8+i*2,2)
   for(const z of [3,7])p(petal,6,z,y+17+i,4,2)
  }
  for(const x of [1,10]){
   const end=x===1?2:11
   for(let i=0;i<5;i++)p(petal,x+i,4,y+21,1,4)
   b(petal,x,4,y+22,5,4)
   p(petal,x,4,y+25,5,4,true)
   b(petal,end,4,y+26,3,4)
   t(rim,end,4,y+29,3,4)
  }
  // Two projecting pollen pads, one on each face.
  p(pollen,6,3,y+21,4,6)
  b(pollen,6,3,y+22,4,6)
  b(pollen,6,3,y+25,4,6)
  p(pollen,6,3,y+28,4,6)
  p(petal,6,4,y+29,4,4)
  b(petal,5,4,y+30,6,4)
  p(petal,5,4,y+33,6,4)
  p(petal,6,4,y+34,4,4)
  t(rim,6,4,y+35,4,4)
 }

 function furnish(floor,id){
  // The left exhibit is the playable object. The right one explains who
  // lives here. The three central studs form the front-to-back aisle.
  const B=(c,x,z,h,w=1,d=1,flip=false)=>b(c,x,z,floor+h,w,d,flip)
  const P=(c,x,z,h,w=1,d=1,flip=false)=>p(c,x,z,floor+h,w,d,flip)
  const T=(c,x,z,h,w=1,d=1,flip=false)=>t(c,x,z,floor+h,w,d,flip)
  const run=(colors,x,z,h,d=1,type='Plate')=>band(colors,x,z,floor+h,d,type)
  const cloth=wall===15||wall===19?spot:wall
  const cushion=cap===ink?blue:cap
  // Bond the 4×3 cabinets in both directions since a repeated 2×3
  // split leaves a seam at x=12. Leave a three-stud path to the window.
  function shelf(color,h){
   P(color,10,5,h,4)
   P(color,10,6,h,4,2)
  }
  function stool(x,z,w=3,c=spot){
   B(wood,x,z,0,w,2);P(sand,x,z,3,w,2)
   T(c,x,z,4,w,2)
  }
  function plant(x,z,h,c=pink){
   P(wood,x,z,h,2,2);P(white,x,z,h+1,2,2)
   B(jade,x,z,h+2,2,2);P(grass,x,z,h+5,2,2)
   T(c,x,z,h+6,1,2);T(gold,x+1,z,h+6,1,2)
  }
  function album(x,z,h){
   P(seal,x,z,h,5,2)
   run([white,white,red,white,white],x,z,h+1,2)
   T(white,x,z,h+2,2,2);T(white,x+3,z,h+2,2,2)
  }
  if(id==='lounge'){
   // Deep sofa with white piping, a tiny book and a fireplace.
   B(wood,2,3,0,5,4)
   P(cushion,2,3,3,5,4,true);P(cloth,2,3,4,5,4)
   T(cloth,3,3,5,3,2)
   for(const x of [2,6]){
    B(cushion,x,3,5,1,2);T(cloth,x,3,8,1,2)
   }
   B(cloth,2,5,5,5,2);P(cloth,2,5,8,5,2,true)
   run([white,white,cloth,white,white],2,5,9,2)
   T(white,2,5,10,2,2);T(white,5,5,10,2,2)
   P(wood,2,0,0,5,2);P(clay,2,0,1,5,2,true)
   P(white,2,0,2,2,2);T(water,2,0,3,2,2)
   T(sand,4,0,2,3,2)
   // Dark surround, a two-tone flame and a clock above the mantel.
   P(slate,10,5,0,4,3);P(stone,10,5,1,4,3)
   for(let n=0;n<2;n++){
    const h=2+n*4
    run(n?[wood,ink,orange,wood]:[wood,orange,gold,wood],10,5,h,2,'Brick')
    B(clay,10,7,h,4);P(n?wood:slate,10,5,h+3,4,3)
   }
   P(sand,10,5,10,4,3)
   T(wood,10,5,11,1,3);T(wood,13,5,11,1,3)
   B(white,11,5,11,2,2);T(wood,11,5,14,2,2)
   plant(10,0,0)
  }else if(id==='kitchen'){
   // Enamel hob, two burners, a soup pot and sweet basil by the window.
   P(slate,2,2,0,5,6)
   run([white,ink,ink,ink,white],2,2,1,2,'Brick')
   B(white,2,4,1,5,4)
   P(stone,2,2,4,5,6,true)
   P(ink,2,2,5,5,6)
   run([red,stone,stone,stone,gold],2,2,6,2,'Tile')
   P(slate,4,4,6,3,3)
   B(spot,4,4,7,3,3)
   P(slate,4,4,10,3,3);T(ink,5,5,11,1,2)
   T(stone,2,4,6,2,2)
   P(clay,2,6,6,2,2);P(sand,2,6,7,2,2)
   B(jade,2,6,8,2,2)
   T(grass,2,6,11,1,2);P(grass,3,6,11,1,2);T(jade,3,6,12,1,2)
   // A tall split-door refrigerator, then the chopping board and carrots.
   P(slate,10,5,0,4,3)
   for(let j=0;j<3;j++){
    const h=1+j*4,c=j===2?white:sky
    run([c,slate,c,c],10,5,h,2,'Brick')
    B(c,10,7,h,4)
    shelf(j===1?slate:c,h+3)
   }
   P(white,10,5,13,4,3);T(white,10,5,14,4,3)
   B(wood,10,0,0,4,2);P(sand,10,0,3,4,2)
   P(orange,10,0,4,3,2);T(grass,13,0,4,1,2);T(orange,10,0,5,3,2)
  }else if(id==='studio'){
   // A wooden easel, a sunset landscape and four wells of paint.
   for(const x of [2,4,6])B(wood,x,4,0,1,3)
   P(clay,2,4,3,5,3)
   P(wood,2,3,4,5,3,true)
   for(const [j,row] of [
    [jade,jade,jade,jade,jade],[grass,jade,jade,water,jade],[grass,grass,jade,jade,grass],
    [sky,grass,sky,sky,sky],[sky,sky,sky,gold,gold],[sky,sky,sky,orange,orange],
    [water,sky,sky,gold,gold],[water,water,water,water,water]
   ].entries())run(row,2,4,5+j,2)
   P(wood,2,4,13,5,2);T(sand,3,4,14,3,2)
   T(clay,2,3,5,5)
   P(wood,2,0,0,4,2);P(white,2,0,1,4,2)
   run([red,gold,grass,blue],2,0,2,2,'Tile')
   B(wood,10,5,0,4,3);P(sand,10,5,3,4,3)
   B(white,10,5,4,4,3);shelf(wood,7)
   B(celadon,10,5,8,2,2);P(jade,10,5,11,2,2)
   for(const x of [10,11]){
    P(wood,x,5,12,1,2);P(wood,x,5,13,1,2)
    T(x===10?ink:red,x,5,14,1,2)
   }
   P(spot,12,5,8,2,2);P(white,12,5,9,2,2);T(white,12,5,10,2,2)
   stool(11,0,2,water)
  }else if(id==='bedroom'){
   // Headboard, twin cushions, a striped quilt and a small blanket chest.
   B(wood,2,0,0,5,8);P(white,2,0,3,5,8,true)
   P(cushion,2,0,4,5,5)
   P(cloth,2,0,5,5,5,true)
   for(const [z,c] of [spot,white,cloth,cloth,white].entries())T(c,2,z,6,5)
   for(const x of [2,5]){
    P(sand,x,5,4,2,2);P(white,x,5,5,2,2);T(white,x,5,6,2,2)
   }
   T(spot,4,5,4,1,2)
   B(wood,2,7,4,5);B(wood,2,7,7,5,1,true);T(clay,2,7,10,5)
   B(wood,10,5,0,4,3);P(white,10,5,3,4,3);P(wood,10,5,4,4,3)
   P(clay,11,5,5,2,2);B(white,11,5,6,2,2)
   P(gold,10,5,9,4,2);P(gold,10,5,10,4,2);P(gold,11,5,11,2,2);T(spot,11,5,12,2,2)
   B(spot,10,0,0,4,2);P(white,10,0,3,4,2)
   T(cushion,10,0,4,4,2)
  }else if(id==='library'){
   // An open book and a brass reading lamp. A row of books faces the reader.
   for(const x of [2,4,6])B(wood,x,3,0,1,5)
   P(wood,2,3,3,5,5);P(sand,2,3,4,5,5,true)
   album(2,3,5)
   P(slate,2,6,5,2,2);B(gold,2,6,6,2,2)
   P(jade,2,6,9,3,2);P(jade,2,6,10,3,2);T(jade,2,6,11,3,2)
   stool(3,0,2,seal)
   P(wood,10,5,0,4,3)
   for(const [j,row] of [[red,blue,sand,jade],[sand,grape,red,sky],[jade,water,gold,seal]].entries()){
    const h=1+j*4
    run(row,10,5,h,2,'Brick');B(wood,10,7,h,4)
    shelf(wood,h+3)
   }
   T(clay,10,5,13,4,3)
   plant(11,0,0,gold)
  }else{
   // An upright piano and a compact hi-fi speaker on a dark cabinet.
   B(ink,2,4,0,5,4);P(ink,2,4,3,5,4,true)
   P(slate,2,3,4,5,5);P(ink,2,3,5,5,5,true)
   for(const x of [2,4,6])T(white,x,3,6,1,2)
   for(const x of [3,5]){P(ink,x,3,6,1,2);T(ink,x,3,7,1,2)}
   B(ink,2,5,6,5,3);P(gold,2,5,9,5,3,true)
   run([ink,white,white,white,ink],2,5,10,2,'Brick')
   P(ink,2,5,13,5,2);T(ink,2,5,14,5,2)
   stool(3,0,3,seal)
   for(let j=0;j<2;j++){
    const h=j*6
    P(wood,10,5,h,4,3)
    run([ink,gold,gold,ink],10,5,h+1,2,'Brick')
    B(slate,10,7,h+1,4)
    P(ink,10,5,h+4,4,3);P(wood,10,5,h+5,4,3)
   }
   T(sand,10,5,12,4,3)
   P(slate,10,0,0,4,2)
   run([red,white,blue,grape],10,0,1,2,'Brick')
   T(wood,10,0,4,4,2)
  }
 }

 function build(){
  foundation()
  for(let i=0;i<2;i++){
   const f=starts[i]+3
   if(i)levelFloor(starts[i])
   sidewalls(f);front(f);furnish(f,i?config.upper:config.lower)
   capWalls(starts[i+1])
  }
  levelFloor(starts[2]);roof(starts[2]+3)
  return k.finish()
 }
 return build()
}
function navigation(parts,index,id){
 const start=starts[index],top=starts[index+1],floor=start+3
 const r=rooms.find(v=>v.id===id)
 const map=Array.from({length:16},()=>Array(16).fill(0))
 const blocked=Array.from({length:16},()=>Array(16).fill(false))
 const [a,b]=({lounge:[4,3],kitchen:[5,5],studio:[4,4],bedroom:[5,5],library:[5,3],music:[4,3]})[id]
 const effect={x:a+.5,z:b+.5,y:floor}
 for(const p of parts){
  const high=p.y+root.B.types[p.id].plates
  if(high===floor)root.B.cells(p,(x,z)=>{map[z][x]=1})
  if(high>floor&&p.y<floor+12)root.B.cells(p,(x,z)=>{blocked[z][x]=true})
  if(high>effect.y&&high<=floor+15)root.B.cells(p,(x,z)=>{
   if(x===a&&z===b)effect.y=high
  })
 }
 const z=id==='music'||id==='library'?3:4
 const spawn={x:8,z:index?8:11},target={x:8,z},look={x:5,z},windowSeat={x:12,z:3}
 const grid=Array.from({length:16},()=>Array(16).fill(0)),queue=[spawn]
 grid[spawn.z][spawn.x]=1
 for(const {x,z} of queue)for(const [u,v] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
  if(!map[v]?.[u]||blocked[v][u]||grid[v][u])continue
  grid[v][u]=1
  queue.push({x:u,z:v})
 }
 if([target,windowSeat].some(p=>!grid[p.z][p.x])||!map[spawn.z][spawn.x]||blocked[spawn.z][spawn.x])throw Error('家具挡住了通路')
 return {...r,index,start,floor,top,grid,spawn,target,look,windowSeat,effect}
}
function build(input){
 const config=normalize(input)
 const house=houses.find(v=>v.id===config.house)
 const parts=builder(config)
 const ranges=starts.map((s,i)=>parts.filter(p=>p.y>=s&&p.y<(starts[i+1]??Infinity)))
 const check=root.KitCheck.run(parts,starts)
 const levels=[config.lower,config.upper].map((id,i)=>navigation(parts,i,id))
 return {name:house.name,story:house.story,config,parts,ranges,levels,check,revision:check.revision}
}
root.StreetDollhouse={houses,palettes,rooms,initial,normalize,pick,build}
})(window)
