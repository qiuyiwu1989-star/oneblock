// Pure edit proposals for the regular building table. No scene, network, or saves.
;(function(){
'use strict'
const {B,Shops,Cohesion:C,Finishes,KitCheck,streetReview}=window
// Accent choices and a flower colour for each StreetWorld style.
const palettes=[[322,1,212,15],[29,320,15,29],[378,288,2,14],[191,25,484,25],[212,15,1,15],[85,1,191,85]]
const joins=new Set([0,17,18,19,20,37,38,39,40])
const series=parts=>[18,38].every(y=>parts.some(p=>p.y===y&&p.id==='3022'&&p.x===2&&p.z===2))
const fixed=(p,kit)=>!p.y||(kit&&joins.has(p.y))||(p.y===1&&p.z+B.footprint(p)[1]>13)
function valid(parts,kit,before){
 const r=kit?KitCheck.run(parts,[0,18,38]):streetReview(parts)
 if(kit&&(!r.ok||r.sections.slice(1).some(s=>s.contacts!==12||s.spanX!==12||s.spanZ!==7)))return false
 return r.flat>=before.flat&&r.weak<=before.weak&&r.checks.length<=before.checks.length
}
function merge(parts){
 const kit=series(parts)
 // Singleton regions keep even adjacent identical interface plates separate.
 const result=C.plan(parts,{region:p=>fixed(p,kit)?p.x+','+p.z:''})
 if(!valid(result.parts,kit,streetReview(parts)))result.parts=parts.map(p=>({...p}))
 return result
}
function propose(parts,action,style=0){
 if(!Number.isInteger(style)||!palettes[style])return []
 const options=[]
 try{
  const {last}=B.check(parts),kit=series(parts),before=streetReview(parts)
  const sample=Shops.list.find(s=>s.parts.length===parts.length&&s.parts.every((p,i)=>
   ['id','x','y','z','color','r'].every(k=>p[k]===parts[i][k])))
  function offer(next,title,note){
   if(options.length>=3||next.length>2500||!valid(next,kit,before))return
   options.push({parts:next.map(p=>({...p})),title,note})
  }
  if(action==='garden'){
   const free=[0,14].filter(x=>[0,1,16,17].every(n=>last[176+x+n].top===1))
   const beds=free.map(x=>Shops.flower(x,11,palettes[style][3]))
   if(beds.length===2)offer(parts.concat(...beds),'双侧花台','门前两边各放一盆花，沿街三排保持原样。')
   beds.forEach((bed,i)=>offer(parts.concat(bed),free[i]?'右侧花台':'左侧花台','只在空出的 2 × 2 格里加一盆花。'))
  }else if(action==='simple'){
   const preset=sample&&Finishes.variants(sample.id)
   const same=preset?preset.merged:merge(parts).parts
   if(same.length<parts.length)offer(same,'保色合砖','保留每格原来的颜色、轮廓和凸点。')
   if(preset){
    const next=preset.combined
    if(next.length<parts.length&&B.revision(next)!==B.revision(same))
     offer(next,'分区配色并合砖',Finishes.guides[sample.id].note)
   }
  }else if(action==='palette'){
   // Replace one whole visible colour group. If a part lacks this shade,
   // skip the group rather than producing isolated, mismatched flecks.
   const visible=new Map(),groups=new Map()
   const roof=kit?38:sample?Finishes.guides[sample.id].roof:Infinity
   for(const a of C.elevation(parts))if(a&&a.p.y<roof&&!fixed(a.p,kit))
    visible.set(a.p,(visible.get(a.p)||0)+1)
   for(const [p,n] of visible){
    if(!groups.has(p.color))groups.set(p.color,{pieces:new Set(),area:0})
    const group=groups.get(p.color)
    group.pieces.add(p);group.area+=n
   }
   const ranked=[...groups].sort((a,b)=>b[1].area-a[1].area)
   for(const c of palettes[style].slice(0,3)){
    const pick=ranked.find(([old,g])=>old!==c&&[...g.pieces].every(p=>B.ids(p.id,c).length))
    if(!pick)continue
    const [old,g]=pick
    offer(parts.map(p=>g.pieces.has(p)?{...p,color:c}:p),B.colors[c]+'立面',
      '把正面可见的 '+g.pieces.size+' 件'+B.colors[old]+'积木换成'+B.colors[c]+'，形状和位置不变。')
   }
  }
 }catch{return []}
 return options
}
window.CopilotTools={merge,propose}
})()
