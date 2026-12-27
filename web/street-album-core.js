// Portable, non-executable public street snapshot. No identity, world coordinates,
// invitation, pictures, stock, save path or local history crosses the boundary.
;(function(){
'use strict'
const Story=typeof module==='object'&&module.exports?require('./street-story-core.js'):window.StreetStory
const format='brick-street-album/1',limit=256*1024
const digits='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
const themes=['day','sunset','night']
const object=o=>!!o&&typeof o==='object'&&!Array.isArray(o)
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
function exact(o,keys){
 need(object(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)),'文件字段不完整或含未识别的数据。')
}
function label(value,n=32){
 need(typeof value==='string'&&value.trim().length&&Array.from(value).length<=n,'街名或作品名长度不正确。')
 need(!/[\x00-\x1f\x7f-\x9f<>&"'\\\u202a-\u202e\u2066-\u2069]/.test(value),'名称中含不支持的符号。')
 privateText(value)
 return value.trim()
}
function privateText(value){
 // Guard against accidentally pasting a full invitation, image or access token
 // into visible text. Names and prose still need the sender's own review.
 need(!/(?:https?:\/\/|file:\/\/|blob:|data:image\/|(?:street|token|session|receipt)=|[a-f0-9]{40,})/i.test(value),'公开文字中可能含链接或凭证，请检查文字或取消附带故事。')
}
function cleanStory(plan,strict,style){
 if(plan==null){need(!strict||plan===null,'故事字段无效。');return null}
 if(strict){
  exact(plan,['name','style','opening','scenes'])
  need(Array.isArray(plan.scenes)&&plan.scenes.length===3,'故事需要三幕。')
  for(const s of plan.scenes)exact(s,['name','form','levels','roof','accent','letter'])
 }
 const safe=Story.validate(plan)
 need(Story.styles.indexOf(safe.style)===style,'故事主题与街区风格不匹配。')
 function verify(a,b){
  if(strict)need(a===b,'故事正文超出支持范围，请用原文件。')
  privateText(b)
 }
 verify(plan.name,safe.name);verify(plan.opening,safe.opening)
 safe.scenes.forEach((s,i)=>{
  verify(plan.scenes[i].name,s.name)
  verify(plan.scenes[i].letter,s.letter)
 })
 return safe
}
function room(theme,layout,decor){
 need(themes.includes(theme)&&[0,1,2].includes(layout)&&[0,1,2].includes(decor),'房间布置超出支持范围。')
 return {theme,layout,decor}
}
function sorted(items){
 need(Array.isArray(items)&&items.length===8,'必须包含完整八块地和八份房间布置。')
 const rows=Array.from({length:8},(_,i)=>items.find(o=>o?.key===String(i)))
 need(rows.every(Boolean),'地块编号重复或缺失。')
 return rows
}
function check(B,parts){
 need(Array.isArray(parts)&&parts.length>=1&&parts.length<=2500,'每块地需要 1 至 2500 件积木。')
 const clean=parts.map(p=>{
  need(object(p)&&typeof p.id==='string'&&Object.hasOwn(B.types,p.id),'图纸包含无效零件。')
  const {id,color,x,y,z,r}=p
  return {id,color,x,y,z,r}
 })
 B.check(clean)
 return clean
}
// One placement uses five URL-safe digits. The bottom 16 bits store X:4,
// Z:4, Y:7 and quarter-turn:1. The higher bits index the shared part/colour list.
function symbol(n){
 let out=''
 for(let i=0;i<5;i++){out=digits[n%64]+out;n=Math.floor(n/64)}
 return out
}
function encode(B,input){
 const {name,style,story}=input
 need(Number.isInteger(style)&&style>=0&&style<6,'未知街区风格。')
 const palette=[],lookup=new Map(),interiors=sorted(input.interiors)
 const lots=sorted(input.lots).map((l,i)=>{
  const {theme,layout,decor}=interiors[i]
  room(theme,layout,decor)
  const parts=check(B,l.parts)
  let data=''
  for(const p of parts){
   const key=p.id+'/'+p.color
   if(!lookup.has(key)){lookup.set(key,palette.length);palette.push([p.id,p.color])}
   data+=symbol(lookup.get(key)*65536+p.x*4096+p.z*256+p.y*2+p.r)
  }
  return {name:label(l.name),room:[theme,layout,decor],revision:B.revision(parts),data}
 })
 need(palette.length<=1024,'零件和颜色组合太多。')
 return {format,name:label(name),style,story:cleanStory(story,false,style),palette,lots}
}
function decode(B,doc){
 need(object(doc)&&doc.format===format,'请使用从街区明信片盒导出的第 1 版 JSON 文件。')
 exact(doc,['format','name','style','story','palette','lots'])
 const {style,palette}=doc,name=label(doc.name)
 need(Number.isInteger(style)&&style>=0&&style<6,'无法识别这个街区风格。')
 const story=cleanStory(doc.story,true,style)
 need(Array.isArray(palette)&&palette.length>0&&palette.length<=1024,'积木对照表无效。')
 const combinations=new Set(),used=new Set()
 for(const pair of palette){
  need(Array.isArray(pair)&&pair.length===2,'积木对照表无效。')
  const [id,color]=pair
  need(typeof id==='string'&&Object.hasOwn(B.types,id)&&B.swatches.includes(color)&&B.ids(id,color).length,'不支持这个零件与颜色组合。')
  combinations.add(id+'/'+color)
 }
 need(combinations.size===palette.length,'积木对照表重复。')
 need(Array.isArray(doc.lots)&&doc.lots.length===8,'文件必须有八块地。')
 const interiors=[]
 const lots=doc.lots.map((item,i)=>{
  exact(item,['name','room','revision','data'])
  const key=String(i),{data}=item
  need(Array.isArray(item.room)&&item.room.length===3,'房间布置无效。')
  interiors.push({key,...room(...item.room)})
  need(typeof data==='string'&&data.length>0&&data.length<=12500&&data.length%5===0&&/^[0-9a-zA-Z_-]+$/.test(data),'图纸长度或编号无效。')
  const pieces=[]
  for(let j=0;j<data.length;j+=5){
   let n=0
   for(let q=j;q<j+5;q++)n=n*64+digits.indexOf(data[q])
   const index=n>>>16
   need(index<palette.length,'图纸中有找不到的零件。')
   used.add(index)
   const [id,color]=palette[index]
   pieces.push({id,color,x:(n>>>12)&15,y:(n>>>1)&127,z:(n>>>8)&15,r:n&1})
  }
  const parts=check(B,pieces)
  need(B.revision(parts)===item.revision,'第 '+(i+1)+' 块地图纸版本不一致，请获取原文件。')
  return {key,name:label(item.name),parts}
 })
 need(used.size===combinations.size,'对照表中夹带了多余记录。')
 return {name,style,lots,interiors,story}
}
function parse(B,text){
 need(typeof text==='string'&&text.length>0&&text.length<=limit&&new TextEncoder().encode(text).length<=limit,'明信片最多 256 KB。')
 let doc
 try{doc=JSON.parse(text.replace(/^\uFEFF/,''))}catch{throw Error('读不到完整的明信片，请重新选择 JSON 文件。')}
 return decode(B,doc)
}
const api={format,limit,encode,decode,parse,label}
if(typeof module==='object'&&module.exports)module.exports=api
else window.StreetAlbumCore=api
})()
