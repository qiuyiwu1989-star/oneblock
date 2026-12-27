// Every QR pixel is rendered locally with Project Nayuki's MIT library.
// Do not navigate to an invite, send it to a QR service, or log its value.
;(function(root){
'use strict'
const margin=5,background='#ffffff',ink='#102a33',teal='#176962',clay='#d85736',sun='#ffcf50',cream='#fff5e1'
const rowCache=new WeakMap()
const prompt='扫码可访问整个世界、改建地块和提交待核价申请。'
const caution='只给信任的人，邀请卡也有相同权限。'
const hints={local:'仅限本机。请在主机上开启局域网版，再邀请其他设备。',invalid:'这个地址不适合扫码。请重新打开同网邀请。',library:'本机二维码暂不可用，仍可复制下方链接。'}
const rules={relay:['table',/^[a-f0-9]{24}$/],tower:['tower',/^[1-9]\d{0,14}$/],mini:['micro',/^[0-7]$/],cobuild:['desk',/^[1-9]\d{0,3}$/],island:['course',/^[1-9]\d{0,4}$/]}
function valid(raw){
 try{
  if(typeof raw!=='string'||raw.length>256||!/^[\x21-\x7e]+$/.test(raw))return 'invalid'
  const u=new URL(raw),host=u.hostname.toLowerCase().replace(/\.$/,'')
  if(['localhost','0.0.0.0','[::]','[::1]'].includes(host)||host.startsWith('127.')||host.endsWith('.localhost'))return 'local'
  const lan=/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.)/.test(host)
  if(!lan||!/^\d+\.\d+\.\d+\.\d+$/.test(host)||!['http:','https:'].includes(u.protocol)||u.username||u.password||
     u.pathname!=='/street.html'||u.href!==raw)return 'invalid'
  const hash=new URLSearchParams(u.hash.slice(1)),keys=[...hash.keys()],q=u.searchParams
  if(new Set(keys).size!==keys.length||!keys.every(k=>['street','at','visit'].includes(k)))return 'invalid'
  if(!/^[a-f0-9]{48}$/.test(hash.get('street')||''))return 'invalid'
  if(hash.has('at')){
   const at=hash.get('at')
   if(!/^-?\d{1,10},-?\d{1,10}$/.test(at)||at.split(',').some(v=>Math.abs(+v)>1e9))return 'invalid'
  }
  if(hash.has('visit')&&!/^[0-7]$/.test(hash.get('visit')))return 'invalid'
  if(u.search){
   const type=q.get('play')
   if(hash.has('visit')||!Object.hasOwn(rules,type))return 'invalid'
   const [k,re]=rules[type]
   if([...q].length!==2||!re.test(q.get(k)||''))return 'invalid'
  }
  return 'ok'
 }catch{return 'invalid'}
}
function encode(raw){
 const status=valid(raw)
 if(status!=='ok')return {status}
 try{
  const Q=root.qrcodegen?.QrCode
  if(!Q)return {status:'library'}
  return {status:'ok',qr:Q.encodeText(raw,Q.Ecc.MEDIUM)}
 }catch{return {status:'library'}}
}
function label(value,cap,fallback){
 if(typeof value!=='string')return fallback
 const name=value.replace(/[\x00-\x1f\x7f-\x9f\u200b\u202a-\u202e\u2066-\u2069<>]/g,' ').trim()
 if(!name||/https?:|(?:street|session|token)=|[a-f0-9]{24}/i.test(name))return fallback
 const chars=Array.from(name)
 return chars.length>cap?chars.slice(0,cap-1).join('')+'…':name
}
function drawQR(ctx,qr,x,y,k){
 const width=(qr.size+2*margin)*k
 ctx.fillStyle=background;ctx.fillRect(x,y,width,width)
 ctx.fillStyle=ink
 for(let j=0;j<qr.size;j++)for(let i=0;i<qr.size;i++)if(qr.getModule(i,j)){
  ctx.fillRect(x+(i+margin)*k,y+(j+margin)*k,k,k)
 }
}
function symbol(qr,max){
 const el=document.createElement('canvas'),size=qr.size+2*margin
 const k=Math.max(2,Math.floor(max/size)),s=size*k
 el.width=el.height=s*2
 el.style.width=s+'px';el.setAttribute('aria-label','同一局域网扫码加入');el.setAttribute('role','img')
 drawQR(el.getContext('2d'),qr,0,0,2*k)
 return el
}
function card(qr,scene,notice){
 const c=document.createElement('canvas')
 c.width=1080;c.height=1350
 const g=c.getContext('2d')
 function box(x,y,w,h,r,color){
  g.beginPath();g.fillStyle=color
  if(g.roundRect)g.roundRect(x,y,w,h,r)
  else g.rect(x,y,w,h)
  g.fill()
 }
 function dot(x,y,r,col){
  g.beginPath();g.fillStyle=col;g.arc(x,y,r,0,Math.PI*2);g.fill()
 }
 function brick(x,y,w,h,color){
  box(x,y+7,w,h,12,'#133f40');box(x,y,w,h,12,color)
  for(let i=28;i<w;i+=56)for(let j=28;j<h;j+=56){
   dot(x+i,y+j+3,17,'#071c2c42');dot(x+i,y+j-2,17,'#ffffff87');dot(x+i,y+j,17,color)
  }
 }
 function text(s,x,y,px,w,col,weight=650,align='center'){
  g.fillStyle=col;g.font=weight+' '+px+'px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif'
  g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y,w)
 }
 box(0,0,1080,1350,0,'#114849')
 for(let x=18;x<1080;x+=34)for(let y=18;y<1350;y+=34)dot(x,y,2.1,'#71b4a94a')
 box(52,59,976,1245,49,cream)
 box(94,103,277,66,33,teal)
 text('同 网 共 建 邀 请',232,136,29,235,'white',700)
 brick(646,110,112,56,clay);brick(769,110,224,56,sun)
 text(scene,540,247,59,872,ink,760)
 text(notice||'一起来搭我们的积木世界',540,322,32,878,'#466b6e',560)
 const size=qr.size+2*margin,k=Math.floor(665/size),w=size*k
 box(190,373,700,700,43,background)
 drawQR(g,qr,Math.floor((1080-w)/2),Math.floor(723-w/2),k)
 for(const x of [52,1028])dot(x,1117,25,'#114849')
 g.beginPath();g.strokeStyle='#d6c9af';g.lineWidth=3;g.setLineDash([10,13])
 g.moveTo(96,1117);g.lineTo(984,1117);g.stroke()
 text('同一局域网扫码  ·  主机保持在线',540,1165,33,866,teal,760)
 text(prompt,540,1220,28,880,ink,550)
 text(caution,540,1262,28,880,'#9b401f',640)
 return c
}
function el(tag,cls,text){
 const o=document.createElement(tag)
 o.className=cls
 if(text)o.textContent=text
 return o
}
function button(cls,title,fn){
 const o=el('button',cls,title)
 o.type='button'
 o.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn(o)})
 return o
}
function save(qr,scene,notice,btn){
 const end=s=>{btn.disabled=false;btn.textContent=s}
 btn.disabled=true;btn.textContent='生成中…'
 try{
  const image=card(qr,scene,notice)
  image.toBlob(blob=>{
   if(!blob||!btn.isConnected){end('保存失败，请重试');return}
   try{
    const a=document.createElement('a'),link=URL.createObjectURL(blob)
    a.href=link;a.download='同网共建邀请.png'
    document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(link),8000)
    end('已生成邀请卡')
   }catch{end('请改用大图截图')}
  },'image/png')
 }catch{end('请改用大图截图')}
}
function zoom(input,qr,scene,notice){
 const box=el('dialog','siZoom')
 if(!box.showModal)return
 box.setAttribute('aria-label','扫码加入 '+scene)
 const top=el('header','siTop')
 const close=()=>box.close()
 top.append(el('b','',scene),button('siDismiss','关闭',close))
 const body=el('section','siLarge')
 const size=Math.min(518,innerWidth-54,Math.max(215,innerHeight-280))
 body.append(el('strong','','同一局域网扫码加入'),symbol(qr,size))
 if(notice)body.append(el('div','siSummary',notice))
 body.append(el('div','siWarn',prompt+caution),el('small','','请连接同一可信网络，并保持主机在线。'))
 const actions=el('footer','siBottom')
 actions.append(button('siSave','另存邀请卡',b=>save(qr,scene,notice,b)))
 box.append(top,body,actions)
 for(const name of ['keydown','keyup'])box.addEventListener(name,e=>e.stopPropagation())
 box.addEventListener('click',e=>{if(e.target===box)close()})
 document.body.append(box)
 const watch=new MutationObserver(()=>{
  if(!input.isConnected||input.closest('[hidden],dialog:not([open])'))close()
 })
 watch.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden']})
 box.addEventListener('close',()=>{watch.disconnect();box.remove()},{once:true})
 try{box.showModal()}catch{watch.disconnect();box.remove()}
}
function attach(target,options={}){
 let field
 try{field=typeof target==='string'?document.querySelector(target):target}catch{return}
 if(!field?.parentNode)return
 rowCache.get(field)?.remove();rowCache.delete(field)
 const {status,qr}=encode(field.value)
 if(status!=='ok'){
  if(!field.value)return
  const msg=el('small','siUnavailable',hints[status])
  field.before(msg);rowCache.set(field,msg)
  return msg
 }
 const scene=label(options?.scene,24,'我的第一条街'),notice=label(options?.notice,34,'')
 const tile=el('section','siInvite')
 try{
  const expand=()=>zoom(field,qr,scene,notice)
  const code=button('siPreview','',expand)
  code.setAttribute('aria-label','放大二维码');code.append(symbol(qr,132))
  const side=el('div','siHow')
  side.append(el('strong','','同网扫码加入'),el('small','','仅给信任的人'))
  const controls=el('div','siActions')
  controls.append(button('siExpand','放大',expand),button('siSave','另存邀请卡',b=>save(qr,scene,notice,b)))
  side.append(controls);tile.append(code,side)
  field.before(tile);rowCache.set(field,tile)
  return tile
 }catch{
  tile.remove()
 }
}
const api={attach,valid,encode,margin}
if(typeof module==='object'&&module.exports)module.exports=api
else root.StreetInvite=api
})(typeof window==='object'?window:globalThis)
