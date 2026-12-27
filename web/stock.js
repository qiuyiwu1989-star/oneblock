// Local availability check only. Never reserve, submit, or dispatch.
function parseStock(csv){
 const rows=csv.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/).filter(line=>line.trim())
 const fields=line=>{
   const values=[],rx=/(?:^|,)(?:"((?:[^"]|"")*)"|([^",]*))(?=,|$)/gy
   let m,end=0
   while((m=rx.exec(line))){
    if(m[0]==='')throw Error('请检查空字段')
    values.push((m[1]?.replaceAll('""','"')??m[2]).trim())
    end=rx.lastIndex
   }
   if(end!==line.length)throw Error('请用逗号分隔，不支持多行字段')
   return values
 }
 const header=fields(rows.shift()||'')
 const ix=[['bin','仓位'],['element_id','elementId','带色件号'],['available','可用数']].map(names=>{
  const hits=header.flatMap((s,i)=>names.includes(s)?[i]:[])
  if(hits.length!==1)throw Error('表头需要且只允许各出现一次 bin,element_id,available')
  return hits[0]
 })
 const bins=new Set(),stock=new Map()
 for(const [i,line] of rows.entries()){
  const row=fields(line),[bin,el,n]=ix.map(k=>row[k])
  if(row.length!==header.length||!bin||bins.has(bin)||!/^\d+$/.test(el)||!/^\d+$/.test(n)||!Number.isSafeInteger(+n))throw Error('第 '+(i+2)+' 行存在重复仓位或格式错误')
  bins.add(bin)
  const total=(stock.get(el)||0)+Number(n)
  if(!Number.isSafeInteger(total))throw Error('库存数量过大')
  stock.set(el,total)
 }
 return stock
}
function inventoryCheck(d){
 const area=$('#stockarea')
 const reset=()=>{
  area.innerHTML='<div class="split"><b>试算库存</b><div class="row"><a href="samples/模拟库存.csv" download>示例 CSV</a>'+action('stock','选择库存 CSV','upload','border')+'</div></div><div id="stocknote">每行一个仓位，表头为 bin,element_id,available。仅在浏览器中核对，不预留。</div><input id="stockfile" type="file" accept=".csv" hidden>'
  $('#stockfile').onchange=async ev=>{
   const file=ev.target.files[0];if(!file)return
   try{
    if(file.size>8000000)throw Error('请使用小于 8 MB 的库存表')
    const inv=parseStock(await file.text())
    const deficits=[]
    for(const {id,color,element_id:el,qty} of d.bom){
     const have=inv.get(el)||0
     if(have<qty)deficits.push([id,color,el,qty-have])
     inv.set(el,Math.max(0,have-qty))
    }
    if(!area.isConnected)return
    const label=esc(file.name)+'　·　'
    area.querySelector('#stocknote').innerHTML=deficits.length?label+'<b style="color:#b44318">缺 '+deficits.length+' 种，共 '+deficits.reduce((a,b)=>a+b[3],0)+' 件。暂缓拣货。</b><br>'+deficits.map(([id,c,el,n])=>esc(el)+'　#'+esc(id)+' '+B.colors[c]+'　缺 '+n+' 件').join('<br>'):label+'<b style="color:#197446">清单所需的 '+d.parts.length+' 件均有可用数量。</b> 未预留库存，未向机器人发送任务。'
   }catch(err){area.querySelector('#stocknote').textContent='读取失败 · '+err.message}
   ev.target.value=''
  }
 }
 reset()
}
