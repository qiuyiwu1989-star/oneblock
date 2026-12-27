// Pure, closed set of design tools for the local writer. Never accept meshes,
// scripts, URLs, transfers, account data or a model-supplied bill of materials.
;(function(root){
'use strict'
const styles=['海湾','樱花','森野','金秋','雪原','星夜']
const forms=['咖啡店','花房','书屋','灯塔','旅舍']
const roofs=['双坡顶','穹顶','露台'],accents=['海蓝','朱红','叶绿','蜜黄','雪白','酒红']
const slots=[2,0,1]
function words(s,n){
 if(typeof s!=='string')throw Error('请核对街名和故事')
 const v=s.normalize('NFC').replace(/[\x00-\x1f\x7f<>\\&"'`\u200b\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,n)
 if(!v)throw Error('请补全街名和故事')
 return v
}
function pick(x,table){
 if(!table.includes(x))throw Error('请选择已有的积木类型和配色')
 return x
}
function validate(input){
 if(!input||!Array.isArray(input.scenes)||input.scenes.length!==3)throw Error('一条故事街需要三间主店')
 const {name,style,opening,scenes}=input
 return {name:words(name,14),style:pick(style,styles),opening:words(opening,64),scenes:scenes.map(s=>({
  name:words(s.name,12),form:pick(s.form,forms),levels:pick(s.levels,[1,2,3]),roof:pick(s.roof,roofs),accent:pick(s.accent,accents),letter:words(s.letter,86)
 }))}
}
function mix(s){
 let v=2166136261;for(const c of s)v=Math.imul(v^c.codePointAt(0),16777619)
 return v>>>0
}
function plot(plan,i){
 const s=plan.scenes[i]
 const spec={form:forms.indexOf(s.form),style:styles.indexOf(plan.style),levels:s.levels,roof:roofs.indexOf(s.roof),accent:accents.indexOf(s.accent),seed:mix(s.name+' '+s.form)}
 const parts=root.StreetArchitect.build(spec)
 root.B.check(parts)
 return {name:s.name,parts}
}
function address(plan){
 const stamp=JSON.stringify(validate(plan)),W=root.StreetWorld
 const x=-11500000-(mix(stamp)%888000000)
 for(let i=0;i<1024;i++){
  const r=W.region(x,10000000+mix('story'+stamp)%889000000+i)
  if(styles[r.style]===plan.style)return r
 }
 throw Error('没有找到适合的地点，请换个街名再试')
}
function build(input){
 const plan=validate(input),region=address(plan)
 const shops=plan.scenes.map((s,i)=>plot(plan,i)),lots=root.StreetWorld.generate(region)
 slots.forEach((k,i)=>{Object.assign(lots[k],shops[i])})
 // Empty audience lots stay empty. No edits go into an existing street.
 return {plan,region,shops,lots}
}
function describe(region,plan){
 if(!plan)return region
 const s=validate(plan)
 return {...region,name:s.name,quest:forms.indexOf(s.scenes[1].form),dream:s.opening,story:s}
}
function souvenir(input){
 const plan=validate(input),A=[1,4,2,191,15,320],W=[15,29,378,19,15,85]
 const c=W[styles.indexOf(plan.style)]
 const {brick:b,tile:t,plate:p,finish}=root.brickwork(root.B)
 t(15,0,13,1,16);t(71,0,14,1,16,2)
 p(19,0,1,1,16,10);t(322,1,11,1,14,2)
 for(const x of [2,6,10])t(15,x,1,2,4,1)
 plan.scenes.forEach((s,i)=>{
  const x=2+i*4,trim=A[accents.indexOf(s.accent)]
  const wall=i===1?19:c,glass=s.form==='书屋'?191:212
  b(wall,x,4,2,4,3);b(wall,x,7,2);b(70,x+1,7,2);b(glass,x+2,7,2);b(wall,x+3,7,2)
  p(trim,x,4,5,4,4);p(trim,x,7,6,4,2);p(15,x,4,6,4,3)
  let y=7
  for(let j=1;j<s.levels;j++,y+=4){
   b(wall,x,4,y,4,3)
   b(15,x,7,y);b(glass,x+1,7,y,2);b(15,x+3,7,y)
   p(trim,x,4,y+3,4,4)
  }
  p(trim,x,4,y,4,4);p(15,x,4,y+1,4,4)
  if(s.roof==='露台'){t(trim,x,4,y+2,4,4)}
  if(s.roof==='双坡顶'){p(trim,x,4,y+2,4,4);b(trim,x,5,y+3,4,2);t(70,x,5,y+6,4,2)}
  if(s.roof==='穹顶'){b(trim,x+1,5,y+2,2,2);p(191,x+1,5,y+5,2,2);p(191,x+1,6,y+6,2)}
  t(71,x,9,2,4,2)
 })
 for(const x of [0,14]){
  b(70,x,6,2,2,2);b(288,x,6,5,2,2);b(2,x,6,8,2,2);p(27,x,6,11,2,2)
  p(15,x,6,12);p(191,x+1,7,12)
 }
 return {name:plan.name+' · 掌心街景',parts:finish(),source:'故事街纪念品'}
}
const core={words,styles,forms,accents,roofs,slots,validate,mix,plot,address,describe,build,souvenir}
root.StreetStory=core
if(typeof module!=='undefined')module.exports=core
})(typeof window==='undefined'?globalThis:window)
