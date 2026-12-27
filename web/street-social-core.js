// Shared by the local desk and the LAN service. No browser, disk or network I/O here.
;(function () {
'use strict'
const feelings={heart:'喜欢',sprout:'想试搭',star:'有创意'}
const gestures={wave:'你好呀',heart:'太喜欢了',spark:'好主意',build:'一起搭吧',cheer:'完成啦',wait:'等等我'}
const empty=()=>({schema:1,book:[],cards:[],removed:[]})
const valid=(ok,msg,code='INVALID',status=400)=>{
 if(!ok)throw Object.assign(Error(msg),{code,status})
}
const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
const isId=s=>typeof s==='string'&&/^[0-9a-f]{24}$/.test(s)
function words(s,max,required=false){
 valid(typeof s==='string'&&s.length<=2*max,'文字长度超出限制。')
 const value=s.normalize('NFC').replace(/[\x00-\x1f\x7f-\x9f<>\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,' ').replace(/\s+/g,' ').trim()
 valid(Array.from(value).length<=max&&(!required||value),'请检查文字内容和长度。')
 return value
}
function snapshot(B,arr){
 valid(Array.isArray(arr)&&arr.length>=2&&arr.length<=2500,'一份礼物需要 2 至 2500 件积木，含底板。')
 const parts=arr.map(p=>{
  valid(object(p)&&typeof p.id==='string'&&Object.hasOwn(B.types,p.id),'无效的零件编号。')
  const {id,color,x,y,z,r}=p
  return {id,color,x,y,z,r}
 })
 try{B.check(parts)}catch(e){valid(false,e.message,'INVALID_LAYOUT',422)}
 return parts
}
// A compact front elevation for the noticeboard. Each pair of characters encodes a run.
// No user-supplied HTML, remote urls, avatar photos or full designs are needed for the list.
function stamp(B,parts){
 const height=parts.reduce((y,p)=>Math.max(y,p.y+B.types[p.id].plates),1)
 const rows=Math.max(4,Math.min(22,Math.ceil(height*.4)))
 const pixels=Array(rows*16).fill(0),depth=Array(rows*16).fill(-1)
 for(const p of parts){
  const [width,d]=B.footprint(p)
  const top=Math.floor((height-p.y-B.types[p.id].plates)*rows/height)
  const bottom=Math.ceil((height-p.y)*rows/height)
  for(let y=top;y<bottom;y++)for(let x=p.x;x<p.x+width;x++){
   const i=y*16+x
   if(p.z+d>=depth[i]){pixels[i]=B.swatches.indexOf(p.color)+1;depth[i]=p.z+d}
  }
 }
 let s=''
 for(let i=0;i<pixels.length;){
  let j=i+1
  while(j%16&&pixels[j]===pixels[i])j++
  s+=String.fromCharCode(64+j-i,65+pixels[i]);i=j
 }
 return s
}
// Only offer a replacement if every affected physical part has that colour in the catalogue.
function palette(B,parts){
 const groups=new Map()
 for(const p of parts)if(p.y){
  if(!groups.has(p.color))groups.set(p.color,{from:p.color,qty:0,ids:new Set()})
  const group=groups.get(p.color);group.ids.add(p.id);group.qty++
 }
 return [...groups.values()].map(({from,qty,ids})=>({from,qty,tones:B.swatches.filter(c=>c!==from&&[...ids].every(id=>B.ids(id,c).length))}))
  .filter(g=>g.tones.length).sort((a,b)=>b.qty-a.qty)
}
function recolor(B,parts,from,tone){
 valid(palette(B,parts).some(g=>g.from===from&&g.tones.includes(tone)),'这个配色缺少可替换的零件。')
 return snapshot(B,parts.map(p=>p.color===from&&p.y?{...p,color:tone}:p))
}
// Original pocket builds. Alternating courses, supported roofs, standard shapes only.
function designs(B){
 const out={}
 function design(code,name,note,base,build){
  const parts=[{id:'91405',color:base,x:0,y:0,z:0,r:0}]
  function put(id,color,x,z,y,r=0){parts.push({id,color,x,z,y,r})}
  build(put)
  const checked=snapshot(B,parts)
  valid(!B.check(checked).weak.length,'礼物有待复核的悬挑件。')
  out[code]={code,name,note,parts:checked}
 }
 design('light','潮汐灯塔','这盏灯，为晚归的你亮着。',322,p=>{
  // A stone island, a tiny pier and wave crests.
  p('41539',71,4,3,1)
  for(let i=0;i<4;i++)p('3007',72,4,3+i*2,2)
  p('3034',70,7,11,1)
  for(let i=0;i<4;i++)p('3068b',19,7+i*2,11,2)
  for(const [x,z] of [[1,6],[2,13],[11,2],[12,9]])p('3069b',15,x,z,1)
  for(let n=0;n<6;n++){
   const c=n%2?4:15,y=5+3*n
   for(let i=0;i<3;i++){
    if((n===0||n===4)&&i===2){
     p('3003',c,5,8,y);p('3003',n?1:70,7,8,y);p('3003',c,9,8,y)
    }else p('2456',c,5+(n%2?i*2:0),4+(n%2?0:i*2),y,n%2)
   }
  }
  p('41539',0,4,3,23)
  for(const x of [5,10])for(const z of [4,9])p('3005',0,x,z,24)
  p('3001',14,6,5,24);p('3001',14,6,7,24)
  p('3958',4,5,4,27);p('3031',4,6,5,28);p('3003',4,7,6,29);p('3068b',0,7,6,32)
 })
 design('cake','莓果庆生','今天也值得点一盏烛光。',212,p=>{
  for(const x of [2,8])for(const z of [2,8])p('3958',15,x,z,1)
  // Square layer cake, jam, icing, piped cream and chocolate.
  for(let i=0;i<4;i++)p('3007',19,4,4+2*i,2)
  p('41539',320,4,4,5);p('41539',15,4,4,6)
  for(let i=0;i<4;i++)p('3007',29,4+i*2,4,7,1)
  p('41539',15,4,4,10)
  for(let i=0;i<4;i++){
   const x=i%2?10:4,z=i<2?4:10
   p('3022',4,x,z,11);p('3070b',2,x+(i%2),z+Math.floor(i/2),12)
  }
  for(const z of [4,11])p('2431',29,6,z,11)
  for(const x of [4,11])p('2431',29,x,6,11,1)
  p('3031',70,6,6,11)
  for(const [x,z,color] of [[6,8,322],[7,6,4],[9,8,29]]){
   p('3005',color,x,z,12);p('3024',15,x,z,15);p('3005',14,x,z,16);p('3070b',25,x,z,19)
  }
  for(const [x,z] of [[0,8],[2,1],[6,14],[13,14],[14,3],[3,15]])p('3070b',29,x,z,1)
 })
 design('shop','晴天花摊','摊子还空着，来一起种花吗？',378,p=>{
  for(const x of [2,8])p('3958',19,x,4,1)
  for(const x of [2,12])for(const z of [4,8]){
   for(let h=2;h<=8;h+=3)p('3003',70,x,z,h)
   if(z===4)p('3003',70,x,z,11)
   else p('3001',70,x===2?2:10,z,11)
  }
  // Back wall, worktop, alternating fabric bands and flowers.
  for(let i=0;i<2;i++)p('3007',19,4,4,2+i*3)
  p('3007',1,4,4,8);p('3007',15,4,4,11)
  p('3007',1,4,8,2);p('3034',19,4,8,5)
  for(const z of [4,8])for(const x of [2,8])p('2456',70,x,z,14)
  for(let i=0;i<6;i++){
   p('3034',i%2?15:4,2+2*i,4,17,1)
   p('3068b',i%2?15:4,2+2*i,10,18)
  }
  for(let i=0;i<4;i++){
   const x=4+i*2
   p('3022',70,x,8,6);p('3023b',2,x,9,7);p('3069b',[14,29,25,4][i],x,9,8)
  }
  for(let i=0;i<4;i++)p('87079',19,4*i,13,1)
  for(const x of [0,14]){
   p('3003',70,x,10,1);p('3022',2,x,10,4);p('3068b',x?14:4,x,10,5)
  }
 })
 return out
}
// Each street has its own book. The host provides identity, authenticated lots and
// storage. Public and directed letters never share an attachment route.
function createDesk(B){
 const gifts=designs(B)
 function dispatch({state,me,contacts=[],lots,action,payload:p,load,commit,nonce,fingerprint,now=Date.now()}){
  valid(state?.schema===1,'邮局存档版本不兼容。','MAIL_VERSION',409)
  valid(object(p),'缺少信件内容。')
  const mine=card=>card.from.id===me.id
  const canRead=card=>!card.to||card.to.id===me.id||mine(card)
  const inbox=card=>card.unread.includes(me.id)
  function find(id){
   const card=state.cards.find(item=>item.id===id&&canRead(item))
   valid(card,'这封信已撤回，或不在你的信箱中。','NO_CARD',404)
   return card
  }
  function save(changes,io={}){
   const next={...state,...changes}
   commit(next,io)
   state=next
  }
  function replace(card){
   save({cards:state.cards.map(item=>item.id===card.id?card:item)})
  }
  const roster=new Map(state.book.map(person=>[person.id,person]))
  for(const contact of contacts)roster.set(contact.id,contact)
  roster.set(me.id,me)
  const address=who=>({id:who.id,name:who.name})
  function addresses(...people){
   const index=new Map(state.book.map(person=>[person.id,person]))
   for(const person of people)if(person)index.set(person.id,address(person))
   // Drop only the oldest unused address, never an address on a current card.
   if(index.size>256){
    const used=new Set(state.cards.flatMap(c=>[c.from.id,c.to?.id]))
    for(const person of people)if(person)used.add(person.id)
    for(const id of index.keys())if(!used.has(id)){index.delete(id);if(index.size<=256)break}
   }
   return [...index.values()]
  }
  const visible=()=>state.cards.filter(canRead)
  function counter(){
   const cards=visible()
   let unread=0,last=0
   for(const card of cards){
    if(inbox(card))unread++
    last=Math.max(last,card.changed)
   }
   return {unread,stamp:cards.length+'-'+last+'-'+unread}
  }
  function summary(c){
   const {id,from,to,note,kind,name,size,revision,art,created,lot,gift,parent,turn,opened}=c
   const counts={}
   for(const r of c.reactions)counts[r.icon]=(counts[r.icon]||0)+1
   return {id,from,to,note,kind,name,size,revision,art,created,lot,gift,parent,turn,opened,
    mine:mine(c),unread:inbox(c),feeling:c.reactions.find(r=>r.by.id===me.id)?.icon||'',counts}
  }
  function snapshotOf(card){
   const parts=snapshot(B,load(card.id))
   valid(B.revision(parts)===card.revision,'信件附件与图纸不符。','MISSING_ATTACHMENT',409)
   return parts
  }
  switch(action){
   case 'poll': return counter()
   case 'list': {
    if(!state.book.some(u=>u.id===me.id&&u.name===me.name))save({book:addresses(me)})
    const people=[...roster.values()].filter(person=>person.id!==me.id)
    return {...counter(),me,people,cards:visible().map(summary)}
   }
   case 'open': {
    let c=find(p.id)
    const parts=snapshotOf(c)
    if(inbox(c)){
     c={...c,unread:c.unread.filter(id=>id!==me.id),changed:now,opened:c.opened||c.to?.id===me.id}
     replace(c)
    }
    const cards=visible(),children=cards.filter(r=>r.parent?.id===c.id).map(summary)
    const hasParent=!!c.parent&&cards.some(r=>r.id===c.parent.id)
    return {...counter(),me,card:{...summary(c),parts,reactions:c.reactions,children,hasParent}}
   }
   case 'send': {
    valid(isId(p.requestId),'信件编号无效。')
    const previous=state.cards.find(c=>mine(c)&&c.requestId===p.requestId)
    if(previous){
     valid(previous.fingerprint===fingerprint,'这次投递的内容有变，请重新写信。','MISMATCH',409)
     return {...counter(),id:previous.id,again:true}
    }
    valid(!state.removed.includes(me.id+p.requestId),'这封信已被撤回，请重新写信。','WITHDRAWN',409)
    valid(state.cards.length<120&&state.cards.filter(mine).length<32,'邮袋已满，请先撤回旧信。每条街最多有 120 封，每人 32 封。','MAIL_FULL',409)
    const note=words(p.note,100)
    valid(p.to===''||isId(p.to),'收件人无效。')
    const to=p.to?roster.get(p.to):null
    valid(!p.to||to,'请重新打开邮局选择收件人。','UNKNOWN_CONTACT',409)
    let name,parts,lot,gift,parent,source
    if(p.kind==='lot'){
     valid(typeof p.key==='string'&&/^[0-7]$/.test(p.key),'地块编号无效。')
     const l=lots.find(item=>item.key===p.key)
     valid(l&&l.version===p.version&&B.revision(l.parts)===p.revision,'作品刚刚有改动，请重新选取后再寄。','LOT_CHANGED',409)
     lot={key:l.key,version:l.version}
     name=words(l.name,32,true)
     parts=snapshot(B,l.parts)
    }else if(p.kind==='work'){
     name=words(p.name,32,true)
     valid(!/[&"'\\]/.test(name),'作品名称请避开引号、反斜杠和 & 符号。')
     parts=snapshot(B,p.parts)
    }else if(p.kind==='gift'){
     valid(typeof p.gift==='string'&&Object.hasOwn(gifts,p.gift),'请重新挑选礼物。')
     gift=p.gift;name=gifts[gift].name;parts=gifts[gift].parts
    }else if(p.kind==='relay'){
     source=find(p.parent)
     // A private relay stays between the same two people, including a self-addressed one.
     const target=source.to?(mine(source)?source.to:source.from).id:''
     valid(p.to===target,'接力必须保留原信的收件范围。','RELAY_SCOPE',403)
     parts=recolor(B,snapshotOf(source),p.from,p.tone);name=source.name
     parent={id:source.id,by:source.from,from:p.from,tone:p.tone}
    }else valid(false,'请选择一张有效图纸。')
    const id=nonce()
    const card={id,requestId:p.requestId,fingerprint,created:now,changed:now,
     from:address(me),to:to&&address(to),note,kind:p.kind,lot,gift,parent,turn:(source?.turn||0)+1,
     name,size:parts.length,revision:B.revision(parts),art:stamp(B,parts),
     unread:to&&to.id!==me.id?[to.id]:[],opened:!!to&&to.id===me.id,reactions:[]}
    // A public handoff and a directed return each generate a single unread item.
    if(source&&!source.to&&!mine(source))card.unread.push(source.from.id)
    save({cards:[card,...state.cards],book:addresses(me,to)},{add:{id,parts}})
    return {...counter(),id}
   }
   case 'react': {
    const card=find(p.id)
    valid(!mine(card),'把心意留给街坊吧。')
    valid(typeof p.icon==='string'&&(p.icon===''||Object.hasOwn(feelings,p.icon)),'表情无效。')
    const reactions=card.reactions.filter(r=>r.by.id!==me.id)
    const unread=new Set(card.unread)
    if(p.icon){
     valid(reactions.length<96,'这封信收到了太多表情。')
     reactions.push({icon:p.icon,by:address(me)})
     unread.add(card.from.id)
    }else if(!reactions.length)unread.delete(card.from.id)
    if((card.reactions.find(r=>r.by.id===me.id)?.icon||'')!==p.icon)replace({...card,changed:now,reactions,unread:[...unread]})
    return {...counter()}
   }
   case 'withdraw': {
    const card=find(p.id)
    valid(mine(card),'只能撤回自己寄出的信。','NOT_SENDER',403)
    save({cards:state.cards.filter(c=>c.id!==card.id),removed:[me.id+card.requestId,...state.removed.slice(0,127)]},{remove:card.id})
    return counter()
   }
   default:valid(false,'未知邮局操作。')
  }
 }
 return {gifts,dispatch}
}
const core={empty,createDesk,feelings,gestures,isId,palette,recolor,snapshot,words,object}
if(typeof module==='object'&&module.exports)module.exports=core
else window.StreetPost=core
})()
