// The masks below are authored for the five published street templates only.
// New or edited models can always use the separate colour-preserving cover.
;(function(){
'use strict'
const {Cohesion:C,B}=window
const guides={
 cafe:{roof:34,wall:19,frame:15,awning:320,glass:322,flower:4,key:'屋顶的白瓷杯、红心和蒸汽',note:'用深红雨棚呼应杯身的红心，两层窗框共用一种颜色。'},
 florist:{roof:35,wall:378,frame:288,awning:14,glass:322,flower:14,key:'向日葵的花瓣、花盘和叶片',note:'让花箱和雨棚呼应向日葵，保留温室玻璃与白色骨架。'},
 books:{roof:34,wall:484,frame:19,awning:320,glass:322,flower:15,key:'五本书的彩色封面、书脊和页边',note:'将橱窗内的六小块展示品归成两组，把多色留给屋顶的书。'},
 clock:{roof:31,wall:19,frame:15,glass:1,flower:2,key:'钟盘、两根指针、塔尖和风标',note:'收拢侧翼的蓝色和塔身线脚，让视线停在黑白表盘上。'},
 villa:{roof:42,wall:15,frame:15,glass:322,flower:4,key:'灯塔的红白条纹、灯室和塔帽',note:'统一旅舍的栏杆、花箱和屋顶蓝色，保留左侧航标。'}
}
const originals=new Map(Shops.list.map(s=>[s.id,JSON.stringify(s.parts)]))
function fixed(id,p){
 return !p.y||p.z>=13||p.y>=guides[id].roof||(id==='villa'&&p.x<7)
}
function paint(id,p,style){
 if(fixed(id,p))return p.color
 const {x,y,z,color:c}=p,g=guides[id],{trim,blossom,edge}=style
 if(id==='villa'){
  if(y===35&&c===322)return 1
  if(z===11&&y===17)return blossom
  if(z===11&&[1,15].includes(y)&&c===1)return 15
  if(z===11&&y===15)return trim
  return c
 }
 if(id==='clock'){
  if(z===10&&y===3)return blossom
  if(z===10&&y===1&&(x===1||x===12))return 2
  if(c===322)return 1
  if(c===191)return 19
  if(z===11&&y===16)return trim
  if(c===15&&y===10&&x>=4&&x<=11)return trim
  return c
 }
 if(x<2||x>13)return c
 if(id==='cafe'&&y===33&&c===322)return 320
 if(y===16||y===17){
  if(z===12&&edge)return 15
  if(z>=9)return g.awning
  return c
 }
 if(z===11&&[1,2,3,18,19,20].includes(y)){
  if(y===1||y===18)return id==='cafe'?288:g.frame
  if(y===2||y===19)return 288
  return blossom
 }
 if(z===12&&y===1)return 71
 if(id==='books'&&z===10&&y===4&&((x>=3&&x<=5)||(x>=10&&x<=12)))return x<7?320:288
 if(z===9&&x===7&&y<=7)return c // entrance
 if(z===9&&y===10&&x===7)return g.frame
 if(z===10&&[4,7].includes(y)&&(x===4||x===11)&&id!=='books')return g.glass
 if(z===10&&[21,24].includes(y)&&(x===5||x===10)&&id!=='florist')return g.glass
 if(c===1||c===212||c===322){
  if(id==='cafe'&&c===322)return g.frame
  return g.glass
 }
 if(y<16){
  if(z>=9&&y===1&&c===15)return trim
  if(z===10&&y>=4&&y<13)return g.frame
  if(y===13)return trim
 }
 if(y>=18&&y<30&&id!=='florist'&&z>=9){
  if(y===18&&z===10)return trim
  if(y===27)return g.wall
  if(x===5||x===10)return g.frame
 }
 return c
}
// Compare entire palettes, not per-cell recolourings. Reject an unavailable
// part/colour pair instead of leaving single mismatched parts in a colour band.
function palette(id){
 const sample=Shops.list.find(s=>s.id===id),g=guides[id]
 if(!sample||JSON.stringify(sample.parts)!==originals.get(id))throw Error('配色分区只适用于街区原版')
 const source=sample.parts,view=C.elevation(source)
 const choices=[]
 for(const trim of new Set([g.wall,15,g.frame]))
 for(const blossom of (id==='florist'?[14,15]:id==='cafe'?[4,15]:id==='books'?[288,15]:[g.flower]))
 for(const edge of g.awning?[false,true]:[false]){
  const style={trim,blossom,edge},diff=new Set()
  const parts=source.map(p=>{
   const color=paint(id,p,style)
   if(color!==p.color)diff.add(p)
   return {...p,color}
  })
  if(parts.some(p=>!B.ids(p.id,p.color).length))continue
  const m=C.metrics(parts),changed=view.filter(a=>diff.has(a.p)).length
  // A soft fidelity cost deters unnecessary edits. The semantic masks and
  // permitted colours do the work of retaining identity, not this score.
  const score=4*m.islets+m.regions+m.colorEdgeMM/64+changed/10
  choices.push({parts,style,score,changed,edited:diff.size})
 }
 if(!choices.length)throw Error('没有整组可用的配色')
 return {...choices.sort((a,b)=>a.score-b.score)[0],tested:choices.length}
}
function variants(id){
 const a=Shops.list.find(s=>s.id===id).parts,colour=palette(id),b=C.plan(a),c=C.plan(colour.parts)
 return {original:a,merged:b.parts,painted:colour.parts,combined:c.parts,colour,states:[b.states,c.states],bounded:b.bounded||c.bounded}
}
window.Finishes={guides,fixed,variants}
})()
