// A reviewer can only nominate a result from the caller's feasible set.
// The order, the number of pieces to buy and the parts never come from prose.
;(function(root){
'use strict'
function clean(v,n){
 if(typeof v!=='string'||!v.trim())throw Error('请核对模块说明')
 const s=v.replace(/[\u0000-\u001f\u007f<>\u200b\u202a-\u202e\u2066-\u2069]/g,'').trim()
 if(!s)throw Error('说明为空')
 return Array.from(s).slice(0,n).join('')
}
function read(input){
 if(!Array.isArray(input)||!input.length||input.length>16)throw Error('请先筛选 1 至 16 款试搭图纸')
 return input.map(item=>{
  if(!Number.isSafeInteger(item?.need)||item.need<0||item.need>2500)throw Error('请核对补件数量')
  return {change:clean(item.change,42),note:clean(item.note,45),need:item.need}
 })
}
function validate(value){
 if(!Number.isInteger(value?.index)||value.index<0||value.index>15)throw Error('本机的选款超出了范围')
 const reason=clean(value.reason,58).normalize('NFKC')
 if(/付款|下单|元钱|包邮|库存|http|www[.]|[0-9一二三四五六七八九十百千两零]+\s*[件块颗元步]|货|安全|运费|认证|保证|支付|价格|采购|核价|折扣|交付|发售|收款|[¥￥]/i.test(reason))throw Error('请小砌只写设计建议')
 return {index:value.index,reason}
}
function describe(plan){
 return read(plan.options.map(v=>{
  const mods=v.changed.map(k=>v.result.modules[k])
  const change=mods.map(m=>m.name).join('、')
  return {change,note:mods.map(m=>m.story||m.name).join('，'),need:v.qty}
 }))
}
function choose(plan,suggestion){
 const v=validate(suggestion)
 if(!plan?.options?.[v.index])throw Error('找不到这版试搭，请重新选择。')
 const picked=plan.options[v.index]
 return {...plan,options:[picked,...plan.options.filter((_,i)=>i!==v.index)].slice(0,3),reason:v.reason}
}
const A={read,validate,describe,choose}
root.StreetKitAdvisor=A
if(typeof module!=='undefined')module.exports=A
})(globalThis)
