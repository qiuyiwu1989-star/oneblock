// Digital checks for stacked street sections. Contacts alone cannot predict
// clutch force, handling strength or whether a section will lift off cleanly.
;(function () {
  'use strict'
  const {B,streetReview}=window

  function matchesSteps(parts,steps){
    const seen=new Set()
    let last=-1
    for(const step of steps){
      if(!step.length||step.length>12)return false
      const y=parts[step[0]]?.y
      if(y<last)return false
      for(const n of step){
        if(!Number.isInteger(n)||!parts[n]||seen.has(n)||parts[n].y!==y)return false
        seen.add(n)
      }
      last=y
    }
    return seen.size===parts.length
  }

  function matchesBill(parts,bom){
    const qty=new Map()
    for(const {id,color} of parts){
      const key=id+'/'+color
      qty.set(key,(qty.get(key)||0)+1)
    }
    for(const item of bom){
      const key=item.id+'/'+item.color
      if(!qty.has(key)||qty.get(key)!==item.qty||
         !B.ids(item.id,item.color).includes(item.element_id))return false
      qty.delete(key)
    }
    return !qty.size
  }

  function run(parts,starts){
    const {history,max}=B.check(parts)
    if(!Array.isArray(starts)||starts[0]!==0||
       [...starts].some((y,i)=>!Number.isInteger(y)||y>120||(i>0&&y<=starts[i-1])))
      throw RangeError('模块起始板高须为 0 至 120 的整数，从 0 开始逐项递增')
    const errors=[],warnings=[]
    const sections=starts.map(start=>({start,count:0,components:0,contacts:0,spanX:0,spanZ:0}))
    const minX=starts.map(()=>16),minZ=starts.map(()=>16)
    const maxX=starts.map(()=>-1),maxZ=starts.map(()=>-1)
    const parent=history.map((_,i)=>i)
    function root(i){
      while(i!==parent[i]){
        parent[i]=parent[parent[i]]
        i=parent[i]
      }
      return i
    }
    // Only union neighbours inside the same module. In particular a common
    // floor below two piers must not make the piers one removable assembly.
    const top=Array(256)
    let s=0
    history.forEach((p,i)=>{
      while(s+1<starts.length&&p.y>=starts[s+1])s++
      const section=sections[s],end=p.y+B.types[p.id].plates
      section.count++
      if(s+1<starts.length&&end>starts[s+1])
        errors.push('第 '+(s+1)+' 段的 '+p.id+' 跨越第 '+starts[s+1]+' 板层分界')
      const surface={s,i,end,studs:B.types[p.id].family!=='Tile'}
      B.cells(p,(x,z)=>{
        const n=z*16+x,prev=top[n]
        if(prev&&prev.end===p.y&&prev.studs){
          if(prev.s===s)parent[root(prev.i)]=root(i)
          else if(prev.s===s-1&&p.y===section.start){
            section.contacts++
            minX[s]=Math.min(minX[s],x)
            minZ[s]=Math.min(minZ[s],z)
            maxX[s]=Math.max(maxX[s],x)
            maxZ[s]=Math.max(maxZ[s],z)
          }
        }
        top[n]=surface
      })
    })
    let offset=0
    sections.forEach((section,i)=>{
      const label='第 '+(i+1)+' 段'
      if(!section.count){
        errors.push(label+'没有零件')
        return
      }
      const end=offset+section.count
      for(;offset<end;offset++)if(root(offset)===offset)section.components++
      if(section.components!==1)
        errors.push(label+'独立取出后分成 '+section.components+' 组互不连接的积木')
      if(!i)return
      if(!section.contacts){
        errors.push(label+'和下段没有可连接的凸点')
        return
      }
      section.spanX=maxX[i]-minX[i]+1
      section.spanZ=maxZ[i]-minZ[i]+1
      if(section.contacts<4||section.spanX<2||section.spanZ<2)
        warnings.push(label+'下接口仅有 '+section.contacts+' 个接合点，分布在 '+
          section.spanX+' × '+section.spanZ+' 格内，需试拼检查晃动')
    })
    const {flat,crossed,weak,checks}=streetReview(parts)
    if(flat!==48)errors.push('临街三排只有 '+flat+' / 48 格为标高 2 的光面板')
    if(checks.length)warnings.push(checks.length+' 件支撑范围较小，请按步骤试拼')
    const doc=B.pack(0,0,parts)
    if(!matchesSteps(parts,doc.steps))errors.push('拼搭步骤无法按板高顺序还原全部零件')
    if(!matchesBill(parts,doc.bom))errors.push('零件清单与模型用料不一致')
    return {ok:!errors.length,errors,warnings,sections,steps:doc.steps.length,
      sku:doc.bom.length,count:parts.length,flat,weak,crossed,checks,revision:doc.revision,max}
  }
  window.KitCheck={run}
})()
