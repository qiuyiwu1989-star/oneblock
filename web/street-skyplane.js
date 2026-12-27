// 风笛号. A fleet of removable, brick-built aircraft facing -Z on a
// 16 × 16 island. The same part objects feed the flight view and diagrams.
;(function(root){
'use strict'
const deck=16,black=0,blue=1,green=2,red=4,yellow=14,white=15,
 sand=19,orange=25,wood=70,stone=71,slate=72,purple=85,gold=191,sky=322
const bodies=['风笛号','浮光水上机','云雀双翼机']
const wings=['直翼','后掠翼','折梢翼']
const tails=['单垂尾','双尾翼']
const colors=[
 {name:'樱桃红',body:red,wing:red,trim:white,glass:sky},
 {name:'深海蓝',body:blue,wing:blue,trim:gold,glass:sky},
 {name:'向日葵',body:yellow,wing:yellow,trim:black,glass:sky},
 {name:'青苹果',body:green,wing:green,trim:sand,glass:sky},
 {name:'星夜紫',body:purple,wing:purple,trim:white,glass:sky},
 {name:'白橘汽水',body:white,wing:orange,trim:blue,glass:sky}
]
function normalize(v={}){
 const pick=(value,list)=>Number.isInteger(value)&&value>=0&&value<list.length?value:0
 return {body:pick(v?.body,bodies),wing:pick(v?.wing,wings),tail:pick(v?.tail,tails),color:pick(v?.color,colors)}
}
// The small plate sizes used here are stable across all ordinary paints.
// Long spans, especially those with an overhang, use common white beams.
const uncommon={
 2:[3007,3008,6636,26603,41539],
 4:[41539],14:[3036,3958],
 25:[2456,3007,3031,3032,3034,3035,3036,3460,3958,4162,26603],
 85:[2431,2456,3002,3008,3009,3031,3032,3034,3035,3622,3795,3958,4162,6636,26603,41539,63864,3070,3068],
 191:[2456,3009,3031,3032,3034,3035,3036,3622,3958,4162,26603,41539,63864],
 322:[2456,3035,3036,3622,3958,41539,91405,4162,26603]
}
function workspace(v){
 const B=root.B
 const k=root.brickwork({types:B.types,footprint:B.footprint,check:B.check,
  ids:(id,c)=>uncommon[c]?.includes(parseInt(id,10))?[]:B.ids(id,c)},slate)
 return {...k,p:k.plate,b:k.brick,t:k.tile,v,c:colors[v.color]}
}



function island({p,b,t,strip}){
 // The street-facing boardwalk stays level with neighbouring modules.
 t(sand,0,13,1,16,2)
 strip([wood,wood,wood,wood,white,white,gold,gold,gold,gold,white,white,wood,wood,wood,wood],0,15,1,1,'Tile')
 p(blue,0,0,1,16,8);p(blue,0,8,1,16,4);p(blue,0,12,1,16)
 shoreline({p,b,t})
 // A central wave and two shorter banks carry the three hull types.
 p(sky,5,1,2,6,8);p(sky,5,9,2,6,2)
 p(white,6,1,3,4,8);p(white,6,9,3,4,2)
 for(let n=0;n<2;n++){
  const y=4+4*n
  b(sky,6,2,y,4,8)
  b(white,7,1,y,2);b(white,7,10,y,2)
  p(blue,6,1,y+3,4,2);p(blue,6,3,y+3,4,6);p(blue,6,9,y+3,4,2)
 }
 b(white,6,4,12,4,4)
 b(sky,7,1,12,2,3);b(sky,7,8,12,2,3)
 p(blue,7,1,15,2,2);p(blue,7,9,15,2,2)
 t(white,7,3,15,2);t(white,7,8,15,2)
 for(const x of [2,12]){
  p(sky,x-1,4,2,4,4);p(white,x-1,4,3,4,4)
  b(blue,x,4,4,2,4);p(sky,x,4,7,2,4)
  b(sky,x,4,8,2,4);p(white,x,4,11,2,4)
  b(white,x,4,12,2,4)
 }
 for(const x of [2,6,8,12]){
  for(const z of [4,7])p(blue,x,z,15,2)
  t(white,x,5,15,2,2)
 }
}
function aircraft(k){
 const {p,b,t,v,c}=k
 const y=deck+(v.body===1?5:1)
 for(const x of [2,6,8,12])p(slate,x,4,deck,2,4)
 for(const z of [0,8])p(slate,7,z,deck,2,4)
 if(v.body===1){
  for(const x of [2,12]){
   p(c.body,x,3,17,2,6)
   p(white,x,2,18,2,8)
   p(white,x,1,19,2,10)
   t(c.body,x,1,20,2);t(c.trim,x,2,20,2,2)
   t(c.trim,x,8,20,2,2);t(c.body,x,10,20,2)
   p(slate,x,4,20,2,4)
  }
  b(white,6,4,17,4,4);p(blue,6,4,20,4,4)
  for(const z of [0,8]){b(blue,7,z+1,17,2,2);p(white,7,z,20,2,4)}
 }
 mainWing(k,y,false)
 for(const z of [0,8])p(white,7,z,y,2,4)
 p(white,7,0,y+1,2,2)
 p(white,7,2,y+1,2,8)
 p(white,7,10,y+1,2,3)
 p(c.body,6,2,y+2,4,6)
 p(c.body,6,8,y+2,4,2)
 // Spinner face. The fixed cowl holds the blade centre on the physical toy.
 p(black,6,0,y+2,4,2)
 p(black,6,1,y+3,4)
 p(black,6,1,y+4,4)
 p(c.body,6,1,y+5,4)
 t(c.trim,7,1,y+6,2)
 p(c.trim,6,2,y+3,4,8)
 b(c.body,6,2,y+4,4,2)
 p(c.body,6,2,y+7,4,2)
 if(v.body===2)p(c.body,6,2,y+8,4,2)
 else t(c.trim,7,2,y+8,2,2)
 // A raised canopy and two shoulder rails.
 p(black,6,4,y+4,4,4)
 p(c.glass,6,4,y+5,4,4)
 b(c.glass,7,4,y+6,2,4)
 for(const x of [6,9]){
  p(black,x,4,y+6,1,4)
  t(c.body,x,4,y+7,1,4)
 }
 if(v.body===2){
  p(black,6,2,y+9,4,4)
  p(black,7,6,y+9,2,2)
  t(c.glass,7,6,y+10,2,2)
  mainWing(k,y+10,true)
 }else{
  p(black,7,4,y+9,2,4)
  t(c.glass,7,4,y+10,2,2)
  t(black,7,6,y+10,2)
  t(c.glass,7,7,y+10,2)
 }
 tailplane(k,y)
 const start=k.parts.length
 p(black,4,0,y+3,8)
 p(black,4,0,y+4,3);p(gold,7,0,y+4,2);p(black,9,0,y+4,3)
 for(const x of [4,10])t(gold,x,0,y+5,2)
 t(black,6,0,y+5,4)
 return {parts:k.parts.slice(start),x:8,z:.5,y:y+4.5}
}


function mainWing({p,b,t,v,c},y,upper){
 const sweep=v.wing===1
 // Two full spars bridge the four mounting shoes; later courses connect
 // the two halves across the centre of the fuselage.
 const span=sweep?6:8,z=upper?2:4
 p(white,8-span,z,y,span,2);p(white,8,z,y,span,2)
 for(const x of [0,8])p(white,x,z+2,y,8,2)
 for(const dir of [0,1]){
  const tip=dir?14:0,stripe=dir?12:2,inner=dir?10:4
  const edge=sweep?z+2:z,side=sweep?z+1:z
  p(c.wing,tip,edge,y+1,2,sweep?3:4)
  p(c.trim,stripe,side,y+1,2,4)
  p(c.wing,inner,z,y+1,2,4)
  t(c.wing,inner,z,y+2,2,4)
  if(v.wing===2){
   p(c.wing,tip,z,y+2,2,4);p(c.trim,tip,z,y+3,2,4)
  }
  const level=y+(v.wing===2?4:2)
  t(c.wing,tip,edge,level,2,sweep?2:3)
  t(dir?green:red,tip,edge+(sweep?2:3),level,2,sweep?2:1)
  if(v.body===2&&!upper){
   p(black,stripe,4,y+2,2,4)
   for(const z of [4,7]){
    b(black,stripe,z,y+3,2)
    p(black,stripe,z,y+6,2)
   }
   p(black,stripe,4,y+7,2,4)
   p(black,stripe,3,y+8,2,4)
   p(c.trim,stripe,2,y+9,2,4)
  }else t(c.trim,stripe,side,y+2,2,4)
 }
 if(upper){
  p(c.wing,6,z,y+1,4,4)
  for(const x of [6,8])t(c.wing,x,z,y+2,2,4)
 }else for(const x of [6,9])p(c.body,x,4,y+1,1,4)
}
function tailplane({p,b,t,c,v},y){
 for(const z of [10,12]){
  const d=z===10?2:1
  p(white,6,z,y+2,4,d)
  p(white,5,z,y+3,6,d)
  p(white,4,z,y+4,8,d)
 }
 p(c.body,6,8,y+4,4,2)
 p(c.body,6,8,y+5,4,2)
 for(const x of [6,8]){
  p(c.wing,x,10,y+5,2,3)
 }
 p(c.body,7,8,y+6,2,4)
 for(const x of [4,10]){
  if(v.tail){
   p(c.wing,x,10,y+5,2,3)
   t(c.trim,x,10,y+6,2)
   b(c.body,x,11,y+6,2,2)
   p(c.trim,x,11,y+9,2,2);t(c.body,x,11,y+10,2,2)
  }else{
   t(c.trim,x,10,y+5,2)
   t(white,x,11,y+5,2,2)
  }
 }
 t(c.trim,7,8,y+7,2,2)
 if(v.tail)t(c.body,7,10,y+7,2,2)
 else{
  p(c.body,7,12,y+6,2)
  p(c.body,7,10,y+7,2,3)
  b(c.body,7,11,y+8,2,2)
  p(c.trim,7,11,y+11,2,2);t(c.body,7,11,y+12,2,2)
 }
}


// A little atoll below the flight path. The palm, beacon, dinghy and
// navigation buoy stay on the base when the aeroplane is lifted.
function shoreline({p,b,t}){
 t(blue,0,4,2,1,4);t(sky,15,4,2,1,4)
 t(sky,5,0,2,3);t(white,8,0,2,3)
 t(white,5,11,2,2,2);t(sky,7,11,2,4,2)
 // A palm above a crescent of warm sand.
 p(sand,0,8,2,4,4);p(sand,0,12,2,4)
 t(sky,4,8,2,1,3);t(white,4,11,2,1,2)
 p(sand,0,9,3,4,4);t(white,0,8,3,4)
 b(wood,1,10,4,2,2)
 p(wood,1,10,7,3,2);p(wood,2,10,8,2,2)
 p(gold,2,10,9,2,2)
 p(green,1,10,10,4,2);p(green,0,10,11,6,2)
 p(green,2,9,12,2,4)
 t(green,0,10,12,2,2);t(green,4,10,12,2,2);t(green,2,10,13,2,2)
 // The lighthouse is close to the wing but deliberately carries no load.
 t(white,11,8,2,1,3);t(blue,11,11,2,1,2)
 t(sky,12,8,2,4)
 p(slate,12,9,2,4,4);p(stone,12,9,3,4,4)
 b(white,13,10,4,2,2)
 p(red,13,10,7,2,2);p(red,13,10,8,2,2)
 p(black,13,10,9,2,2);b(gold,13,10,10,2,2)
 p(black,12,10,13,4,2);p(red,12,10,14,4,2);t(red,13,10,15,2,2)
 // A white sail crossing the far channel.
 t(white,0,2,2,3,2);t(sky,3,2,2,2,2)
 p(wood,1,0,2,3,2);p(white,0,0,3,5,2)
 p(blue,0,0,4,5,2);p(wood,2,0,5,2,2)
 p(white,1,0,6,3,2);p(white,1,0,7,3,2)
 b(white,2,0,8,2,2);t(red,2,0,11,2,2)
 t(blue,11,0,2,2,4)
 t(sky,13,0,2,3);t(white,13,3,2,3)
 p(red,13,1,2,3,2);b(white,14,1,3,2,2);t(red,14,1,6,2,2)
}



function build(input){
 const config=normalize(input),k=workspace(config)
 island(k)
 const rotor=aircraft(k)
 const parts=k.finish()
 const pedestal=parts.filter(p=>p.y<deck),craft=parts.filter(p=>p.y>=deck)
 const name=bodies[config.body]+' · '+colors[config.color].name
 const wingY=19.5+[0,4,10][config.body]+(config.wing===2?2:0)
 const wingTips=[.5,15.5].map(x=>({x,y:wingY,z:(config.wing===1?8:6)-(config.body===2?2:0)}))
 return {name,parts,craft,pedestal,config,rotor,wingTips,ranges:[pedestal,craft]}
}
root.StreetSkyPlane={bodies,wings,tails,colors,deck,normalize,build}
})(window)

