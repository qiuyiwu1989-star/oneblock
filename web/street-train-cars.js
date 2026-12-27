// 环岛小火车 · One real parts list per 16-stud pitch. The vehicle
// starts on four pads, so a rail segment stays behind when it is lifted.
;(function(root){
'use strict'
const cars=['蒸汽机车','全景客车','餐车','花园货车','观星尾车']
const colors=[
 {name:'海湾蓝',main:1,trim:191,accent:322},
 {name:'樱花粉',main:29,trim:15,accent:4},
 {name:'森野绿',main:288,trim:191,accent:2},
 {name:'金秋橙',main:25,trim:19,accent:70},
 {name:'雪原青',main:212,trim:15,accent:1},
 {name:'星夜紫',main:85,trim:191,accent:29}
]
const black=0,blue=1,green=2,red=4,yellow=14,white=15,sand=19,
 orange=25,pink=29,wood=70,stone=71,slate=72,gold=191,aqua=322
const deck=4
function normalize(input){
 const pick=(v,n)=>Number.isInteger(v)&&v>=0&&v<n?v:0
 return {car:pick(input?.car,cars.length),color:pick(input?.color,colors.length)}
}
// Avoid uncommon lengths in the bundled catalogue. Splitting a painted
// stripe keeps the same footprint and does not alter the axle locations.
const uncommon={
 2:[3007,3008,6636,26603,41539],
 4:[41539],14:[3036,3958],
 25:[2456,3007,3031,3032,3034,3035,3036,3460,3958,4162,26603],
 29:[2456,3002,3007,3031,3034,3035,3036,3460,3622,3623,3666,3958,4162,6636,26603,41539,63864,87079],
 85:[2431,2456,3002,3008,3009,3031,3032,3034,3035,3622,3795,3958,4162,6636,26603,41539,63864,3070,3068],
 191:[2456,3009,3031,3032,3034,3035,3036,3622,3958,4162,26603,41539,63864],
 212:[2431,3001,3002,3005,3008,3010,3021,3022,3035,3036,3460,3622,3623,3666,3710,3795,3958,4162,26603,41539,63864,87079,3070,3068],
 288:[2456,3003,3009,3032,3034,3035,3036,3460,3622,3795,3958,6636,41539,87079],
 322:[2456,3035,3036,3622,3958,4162,26603,41539]
}
function workspace(config){
 const B=root.B
 const k=root.brickwork({types:B.types,footprint:B.footprint,check:B.check,
  ids:(id,c)=>uncommon[c]?.includes(parseInt(id,10))?[]:B.ids(id,c)},slate)
 return {...k,p:k.plate,b:k.brick,t:k.tile,config,...colors[config.color]}
}

function railway({p,t,strip}){
 // The front three rows are a flush public platform, with a yellow line
 // behind them. Nothing rises above the contact plane of the four wheels.
 t(sand,0,13,1,16,2)
 strip([white,white,slate,slate,slate,slate,white,white,white,white,slate,slate,slate,slate,white,white],0,15,1,1,'Tile')
 p(slate,0,0,1,16,12)
 p(slate,0,12,1,16)
 for(let x=0;x<16;x+=4){
  p(wood,x,2,2,2,10)
  p(slate,x+2,2,2,2,10)
  t(stone,x,0,2,4,2)
  t(x%8?white:gold,x,12,2,4)
 }
 for(const z of [3,9]){
  for(const x of [2,10])p(slate,x,z,3,4,2)
  for(const x of [0,6,14])t(stone,x,z,3,x===6?4:2,2)
 }
}
function chassis({p,b,config,trim}){
 const hub=config.car===0?red:gold
 // The two transverse plates cross four pads rather than sitting on
 // four separate feet. Each 2 × 2 junction has more connections into
 // both neighbouring layers than it has across the separation line.
 for(const x of [2,10]){
  p(black,x+1,3,4,2,8)
  p(black,x,3,5,4,8)
  for(const z of [3,9]){
   p(black,x,z===3?3:10,6,4)
   p(slate,x,z===3?4:8,6,4,2)
   if(config.car===0){
    for(const h of [7,9]){
     p(black,x,z,h,1,2)
     p(hub,x+1,z,h,2,2)
     p(black,x+3,z,h,1,2)
    }
    p(black,x===2?2:13,z,8,1,2)
    p(hub,x===2?3:12,z,8,1,2)
    if(x===2)p(stone,4,z,8,8,2)
   }else{
    b(black,x,z,7,1,2)
    b(hub,x+1,z,7,2,2)
    b(black,x+3,z,7,1,2)
   }
   p(black,x,z,10,4,2)
  }
  p(slate,x,5,7,4,4)
  p(slate,x===2?2:8,5,8,6,4)
 }
 p(black,1,5,9,4,4)
 p(black,5,5,9,6,4)
 p(black,11,5,9,4,4)
 p(slate,1,5,10,8,4)
 p(slate,9,5,10,4,4)
 p(slate,13,5,10,3,4)
 p(black,1,3,11,6,8)
 p(black,7,3,11,8,8)
 b(black,15,5,11,1,4)
 const sill=config.car===0?red:trim
 for(const z of [3,10])p(sill,1,z,12,14)
 p(config.car===0?black:wood,1,4,12,8,6)
 p(config.car===0?black:wood,9,4,12,6,6)
}

function traveller({p,b,t},x,z,y,shirt,hair,hat){
 // Seated figure in a 2 × 2 footprint.
 p(black,x,z-1,y,2,2)
 b(shirt,x,z,y+1,2,2)
 b(sand,x,z,y+4,2,2)
 p(hair,x,z,y+7,2,2)
 t(hat,x,z,y+8,2,2)
}
function engine(k){
 const {p,b,t,main,trim}=k
 // Driver's cab with a through-window and two thin lamp bands.
 for(const z of [3,9]){
  b(main,1,z,13,4,2)
  b(main,5,z,13,1,2)
  p(trim,1,z,16,5,2)
  for(const y of [17,20]){
   b(main,1,z,y,1,2)
   b(main,4,z,y,2,2)
  }
  p(black,1,z,23,4,2)
  p(black,5,z,23,1,2)
 }
 for(const [x,w] of [[1,1],[4,2]]){
  b(main,x,5,13,w,4)
  b(aqua,x,5,17,w,4)
  b(aqua,x,5,20,w,4)
  p(black,x,5,23,w,4)
 }
 b(blue,2,7,13,2,2)
 b(wood,2,5,13,2,2)
 p(trim,1,5,16,5,2)
 p(white,1,7,16,4,2)
 p(white,5,7,16,1,2)
 p(blue,2,8,17,2,2)
 b(sand,2,8,18,2,2)
 p(black,2,8,21,2,2)
 t(red,2,8,22,2,2)
 p(black,1,3,24,6,8)
 p(main,1,3,25,6,8)
 t(black,1,3,26,6)
 t(black,1,10,26,6)
 p(slate,1,4,26,6,6)
 t(black,1,4,27,6,2)
 t(black,1,8,27,6,2)
 t(black,1,6,27,6,2)
 // A faceted boiler, with two brass bands, a dome and flared chimney.
 for(const z of [3,10]){
  t(slate,6,z,13,6)
  t(black,12,z,13,3)
 }
 p(black,6,4,13,9,6)
 p(slate,6,5,14,9,4)
 p(black,6,4,15,6,6)
 for(const z of [4,6,8])p(black,12,z,15,3,2)
 for(const [x,w,c] of [[6,2,main],[8,1,gold],[9,3,main],[12,1,gold],[13,2,black]]){
  for(const y of [16,19])b(c,x,4,y,w,6)
  p(c,x,5,22,w,4)
 }
 p(main,6,5,23,2,4)
 p(gold,8,5,23,1,4)
 p(main,9,5,23,3,4)
 p(gold,12,5,23,1,4)
 p(black,13,5,23,2,4)
 b(gold,7,6,24,2,2)
 t(gold,7,6,27,2,2)
 p(black,11,5,24,4,4)
 b(black,12,6,25,2,2)
 p(gold,12,6,28,2,2)
 b(black,12,6,29,2,2)
 p(black,11,6,32,4,2)
 p(black,11,5,33,4,4)
 t(black,11,5,34,4)
 t(black,11,8,34,4)
 t(slate,12,6,34,2,2)
 p(red,15,5,14,1,4)
 p(black,15,6,15,1,2)
 b(yellow,15,6,16,1,2)
 t(black,15,6,19,1,2)
 return {chimney:{x:13,y:35,z:7},lamp:{x:16,y:17.5,z:7}}
}

function floor(k,y,c,flip=false){
 const first=flip?6:8
 if(c===k.main&&c!==blue){
  // Long blue plates exist in the catalogue. Pastel floors are cheaper
  // in pieces if the unseen centre is spanned by neutral cross plates.
  for(const z of [3,9])k.p(c,1,z,y,14,2)
  for(const x of [1,14])k.p(c,x,5,y,1,4)
  k.p(white,2,5,y,first,4)
  k.p(white,2+first,5,y,12-first,4)
 }else{
  k.p(c,1,3,y,first,8)
  k.p(c,1+first,3,y,14-first,8)
 }
}
function passenger(k){
 const {p,t,b,main,trim,accent}=k
 floor(k,13,main)
 floor(k,14,main,true)
 floor(k,15,white)
 for(const z of [3,10])p(trim,1,z,16,14)
 for(const z of [4,9])p(main,1,z,16,14)
 for(const x of [1,5,9,13]){
  for(const z of [3,9]){
   const post=x===1?x:x+1
   b(main,post,z,17,1,2)
   b(main,post,z,20,1,2)
   p(white,post,z,23,1,2)
   p(white,x,z,24,2,2)
  }
  // Each transverse arch carries both edges of the clerestory.
  p(slate,x,3,25,2,8)
 }
 traveller(k,3,8,16,red,wood,wood)
 traveller(k,7,8,16,green,black,yellow)
 traveller(k,11,8,16,blue,black,black)
 // Leather cases visible on the platform-facing luggage rack.
 for(const x of [3,11]){
  b(wood,x,5,16,2,2)
  p(gold,x,5,19,2,2)
  t(wood,x,5,20,2,2)
 }
 floor(k,26,white,true)
 for(const z of [3,10])t(main,1,z,27,14)
 p(white,1,4,27,14,6)
 for(const z of [4,9])t(slate,1,z,28,14)
 t(black,1,5,28,2,4)
 t(black,13,5,28,2,4)
 p(slate,3,5,28,10,4)
 for(const z of [5,8])p(aqua,3,z,29,10)
 p(white,3,6,29,10,2)
 t(accent,3,5,30,2,4)
 t(accent,11,5,30,2,4)
 for(const x of [5,8]){
  t(aqua,x,5,30,2,4)
  t(white,x+2,5,30,1,4)
 }
}

function diner(k){
 const {p,t,b,trim,main}=k
 // A serving counter and two trays of treats face the promenade. The
 // narrower posts here frame a double window for the pastry chef.
 for(const z of [3,10])b(main,1,z,13,14)
 for(const z of [4,9])b(white,1,z,13,14)
 for(const x of [1,13])b(main,x,5,13,2,4)
 for(const z of [3,9])for(const x of [1,4,8,12])p(trim,x,z,16,x===1||x===12?3:4,2)
 for(const x of [1,13])p(white,x,5,16,2,4)
 for(const x of [1,5,9,13]){
  const f=x===9?10:x,w=x===1||x===13?2:1
  for(const y of [17,20,23]){
   b(main,x,3,y,2,2)
   b(main,f,9,y,w,2)
  }
  p(white,x,3,26,2,2)
  p(white,x,9,26,2,2)
  p(white,x,3,27,2,8)
 }
 for(const x of [1,13]){
  b(wood,x,5,17,2,4)
  p(white,x,5,20,2,4)
  t(sand,x,5,21,2,4)
 }
 // Hat, hairline, red neckerchief and a white apron.
 b(black,7,7,13,2,2)
 p(white,7,7,16,2,2)
 b(white,7,7,17,2,2)
 p(red,7,7,20,2,2)
 b(sand,7,7,21,2,2)
 p(black,7,7,24,2,2)
 p(white,7,7,25,2,2)
 t(white,6,7,26,4,2)
 t(white,6,9,17,4,2)
 for(const [x,filling] of [[3,pink],[11,orange]]){
  p(wood,x,9,17,2,2)
  p(filling,x,9,18,2,2)
  p(white,x,9,19,2,2)
  t(filling,x,9,20,2,2)
 }
 for(const [x,s] of [[3,white],[7,red],[11,white]]){
  p(wood,x,3,17,2,2)
  b(s,x,3,18,2,2)
  t(black,x,3,21,2,2)
 }
 floor(k,28,white)
 for(let x=1;x<15;x+=2){
  const c=x%4===1?red:white
  p(c,x,3,29,2,8)
  t(c,x,3,30,2)
  t(c,x,10,30,2)
  p(c,x,4,30,2,6)
  if(x===5||x===7||x===9){
   t(c,x,4,31,2);t(c,x,9,31,2)
  }else t(c,x,4,31,2,6)
 }
 // A deliciously oversized strawberry layer cake on the striped roof.
 p(white,5,5,31,6,4)
 p(sand,6,5,32,4,4)
 p(pink,6,5,33,4,4)
 p(white,6,5,34,4,4)
 p(sand,6,5,35,4,4)
 p(white,6,5,36,4,4)
 p(red,7,6,37,2,2)
 t(red,7,6,38,2,2)
}

function bloom(k,x,z,h,petals,heart){
 const {p,b,t}=k
 const green0=288
 b(green,x,z,18,2,2)
 p(green0,x-1,z,21,4,2)
 p(green,x-1,z-1,22,4,4)
 let y=23
 for(let n=0;n<h;n++){
  b(green0,x,z,y,2,2)
  y+=3
 }
 b(petals,x,z,y,2,2)
 p(petals,x-1,z,y+3,4,2)
 p(petals,x-2,z,y+4,6,2)
 for(const dx of [-2,0,2]){
  const c=dx?petals:heart
  const v=dx?z:z-1,d=dx?2:4
  p(c,x+dx,v,y+5,2,d)
  b(c,x+dx,v,y+6,2,d)
  p(c,x+dx,v,y+9,2,d)
 }
 p(petals,x-1,z,y+10,4,2)
 b(petals,x,z,y+11,2,2)
 t(petals,x,z,y+14,2,2)
}
function garden(k){
 const {p,b,t,main,trim}=k
 for(const z of [3,9]){
  for(const x of [1,7,13])b(wood,x,z,13,2,2)
  for(const x of [3,9])b(main,x,z,13,4,2)
 }
 for(const x of [1,13])b(main,x,5,13,2,4)
 for(const x of [3,9])b(wood,x,5,13,4,4)
 b(wood,7,5,13,2,4)
 for(const z of [3,10])p(trim,1,z,16,14)
 p(wood,1,4,16,14,6)
 floor(k,17,green,true)
 // Flowers occupy distinct rows in depth, so their petals overlap in
 // silhouette only. Foliage surrounds the three root blocks.
 bloom(k,7,4,2,yellow,wood)
 bloom(k,3,8,0,pink,gold)
 bloom(k,11,8,1,white,orange)
 for(const x of [1,11]){
  p(288,x,3,18,4,4)
  b(green,x+1,4,19,2,2)
  p(27,x,4,22,4,2)
  p(red,x+1,4,23,2,2)
  t(red,x+1,4,24,2,2)
 }
 for(const x of [1,13])p(green,x,7,18,2,4)
 p(288,6,8,18,4,2)
 p(green,6,7,19,4,4)
 p(27,7,8,20,2,2)
}

function star(k){
 const {p,b,t,main,trim}=k
 floor(k,13,main,true)
 // Lanterns and a wood-plank lookout at the trailing end.
 b(black,1,3,14,1,8)
 t(red,1,3,17,1,2)
 t(red,1,9,17,1,2)
 t(gold,1,5,17,1,4)
 for(const z of [3,10]){
  b(main,2,z,14,2)
  t(trim,2,z,17,2)
 }
 t(wood,2,4,14,2,6)
 // Two lit compartments sit behind the coloured band.
 for(const z of [3,9])b(main,4,z,14,11,2)
 for(const x of [4,14])b(main,x,5,14,1,4)
 b(slate,5,5,14,9,4)
 p(trim,4,3,17,11,8)
 for(const z of [3,9]){
  for(const x of [4,8,12])b(main,x,z,18,x===12?3:2,2)
  b(aqua,6,z,18,2,2)
  b(yellow,10,z,18,2,2)
 }
 b(slate,4,5,18,11,4)
 p(black,4,3,21,11,8)
 for(const z of [3,9])p(main,4,z,22,11,2)
 for(const x of [4,14])p(main,x,5,22,1,4)
 p(slate,5,5,22,9,4)
 p(white,4,3,23,11,8)
 t(slate,4,3,24,1,8)
 t(slate,13,3,24,2,8)
 // Round off the white dome in successively narrower rings.
 p(slate,5,3,24,8,8)
 p(white,5,4,25,8,6)
 for(const z of [3,10]){
  p(white,6,z,25,6)
  t(blue,6,z,26,6)
 }
 p(blue,5,4,26,8,6)
 p(white,5,4,27,8,6)
 for(const y of [28,29])p(white,6,4,y,6,6)
 p(white,6,5,30,6,4)
 p(slate,7,5,31,4,4)
 p(white,7,5,32,4,4)
 t(white,7,6,33,4,2)
 // Angle the brass scope by one stud per plate. Each short crossing
 // keeps at least half its underside on the previous step.
 p(black,4,5,28,2,4)
 p(black,3,6,29,3,2)
 p(gold,2,6,30,4,2)
 p(black,2,6,31,3,2)
 p(black,1,6,32,4,2)
 p(gold,1,5,33,2,4)
 t(black,3,6,33,2,2)
 p(black,1,5,34,2,4)
 p(aqua,1,5,35,1,4)
 p(black,2,5,35,1,4)
 t(gold,1,5,36,2,4)
}

function build(input){
 const config=normalize(input)
 const k=workspace(config)
 railway(k)
 chassis(k)
 const details=[engine,passenger,diner,garden,star][config.car](k)||{}
 const parts=k.finish()
 const track=parts.filter(p=>p.y<deck)
 const vehicle=parts.slice(track.length)
 const name=cars[config.car]+' · '+k.name
 return {name,source:'环岛小火车',config,parts,track,vehicle,ranges:[track,vehicle],...details}
}
root.StreetTrainCars={cars,colors,normalize,build,deck}
})(window)

