// The builder can choose a stage set, tell a story and pick colours. All
// geometry, inventory, prices and transmission stay in deterministic tools.
;(function(root){
'use strict'
const colors=['草莓汽水','薄荷海盐','柠檬奶油','星空葡萄'],lights=['星夜','落日','晴天'],shapes=['星河','爱心','花朵']
const words={name:12,opening:46,left:56,center:56,right:56}
const enums={wheel:colors,horse:colors,ship:colors,light:lights,shape:shapes}
const fields=['wheel','horse','ship'],order=[1,0,2]
const initial={name:'星糖海岸',wheel:colors[0],horse:colors[1],ship:colors[2],light:lights[0],shape:shapes[0],
 opening:'一张没有日期的入场券，总在太阳落海时变暖。背面写着一个谜语。',
 left:'木马每绕一圈，我就在票根上打一个孔。所有的孔连起来，是小时候住过的小巷。',
 center:'我在最高处认出了街角那扇亮灯的窗。窗里有人举着一张一模一样的票。',
 right:'海浪把两张门票叠在一起。你从小巷那头跑来，牵着我的手又坐了一回。'}
const flavors=[
 ['莓果生日会','今晚，谁在海面吹熄了一支星星蜡烛？','木马上放着一只礼盒。里面有一颗红色糖果，和一张写着“抬头”的卡片。','最高的座舱里，有人用丝带把小星星挂在了月亮上。','是我吹的！我给你留了最后一个愿望。快看，海上又亮起一朵烟花。'],
 ['月白的约定','今天是我们相识的第几个夏天？小票上只有一枚贝壳印。','把贝壳放到耳边，我听见第一次见面时你在笑。','那天的票根还夹在我的相册里，边缘全是海盐。','不用去数夏天啦。这趟船开向下一个夏天，咱们照旧坐在一起。'],
 ['小小追星队','我数过今晚的星星，少了一颗最小的。','我在马背上看见一点亮光，像是它的脚印。','我伸手去接，亮光却顺着风掉进了海里。','船舷旁那条发光的小鱼吐出一个泡泡。瞧，它把那颗星送回去了！']
]
function validate(input){
 const out={}
 for(const [k,opts] of Object.entries(enums)){
  if(!opts.includes(input?.[k]))throw Error('请核对游乐园的涂装和灯光。')
  out[k]=input[k]
 }
 for(const [k,n] of Object.entries(words)){
  if(typeof input?.[k]!=='string')throw Error('请补全游乐园故事。')
  out[k]=Array.from(input[k].normalize('NFC').replace(/[\x00-\x1f\x7f<>\\&"'\x60\u200b\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('')
  if(!out[k])throw Error('请补全游乐园故事。')
 }
 return out
}
function literal(wish){
 const pick={}
 if(/黄昏|落日|夕阳|傍晚|晚霞/.test(wish))pick.light=lights[1]
 else if(/白天|晴天|正午|中午|阳光/.test(wish))pick.light=lights[2]
 else if(/星夜|夜晚|晚上|夜景|黑夜/.test(wish))pick.light=lights[0]
 if(/爱心|心形|心型/.test(wish))pick.shape=shapes[1]
 else if(/花朵|花瓣|花形/.test(wish))pick.shape=shapes[2]
 else if(/星星|星形|星河|流星/.test(wish))pick.shape=shapes[0]
 for(const clause of wish.split(/[，,。；、。\n]/)){
  const matches=[/草莓|红|粉/,/绿|薄荷|青|海盐/,/柠檬|奶油|橙|黄/,/紫|葡萄/].map((rx,i)=>rx.test(clause)?i:-1).filter(i=>i>=0)
  if(matches.length!==1)continue
  const v=colors[matches[0]]
  const all=/全园|所有|全部|整座/.test(clause)
  if(all||/摩天轮|大轮/.test(clause))pick.wheel=v
  if(all||/转马|木马/.test(clause))pick.horse=v
  if(all||/船/.test(clause))pick.ship=v
 }
 return pick
}
function clean(d){
 const plan=validate(d)
 for(const k of ['opening','left','center','right']){
  const parts=plan[k].replace(/^(?:木马|摩天轮|摆船|海盗船)(?:的信|上的信)?[：:]\s*/,'').match(/[^。！？!?]*[。！？!?]|[^。！？!?]+$/g)||[]
  const lines=[]
  for(const line of parts){
   if(lines.some(v=>v===line||line.length>=4&&v.startsWith(line)))break
   lines.push(line)
  }
  if(lines.length>1&&!/[。！？!?]$/.test(lines.at(-1)))lines.pop()
  plan[k]=lines.join('')||plan[k]
 }
 return validate(plan)
}
function make(wish,old=initial,draft=null,locks=[]){
 const prior=validate(old),d=typeof wish==='string'?wish.slice(0,180):''
 const f=/生[日辰]|蛋糕|庆生/.test(d)?0:/爱|朋友|海盐|夏天|贝壳|纪念|相遇/.test(d)?1:2
 const [name,opening,left,center,right]=flavors[f]
 const seed=draft?clean(draft):{...prior,name,opening,left,center,right,light:lights[f===0?1:0],shape:shapes[[2,1,0][f]],
  ...Object.fromEntries(fields.map((k,i)=>[k,colors[[[0,2,0],[1,3,1],[3,1,2]][f][i]]]))}
 Object.assign(seed,literal(d))
 for(const k of locks)if(Object.hasOwn(prior,k))seed[k]=prior[k]
 return validate(seed)
}
const color=(v,i)=>colors.indexOf(v[fields[i]])
function build(v,i){return root.StreetParkRides.build({ride:i,color:color(v,i)})}
function compile(v){
 const plan=validate(v)
 const works=order.map((i,j)=>{
  const b=build(plan,i)
  return {...b,ranges:[b.parts],story:[plan.left,plan.center,plan.right][j],source:'海边游乐园'}
 })
 const set=root.StreetSeries.complete({name:plan.name,style:[5,3,0][lights.indexOf(plan.light)],id:'park',works,arc:[plan.opening,plan.left,plan.center,plan.right]})
 return {set,quote:root.StreetSeries.quote(set)}
}
let registry
function recognize(parts){
 if(!parts||parts.length<2)return
 if(!registry){
  registry=new Map()
  for(let ride=0;ride<3;ride++)for(let tint=0;tint<4;tint++){
   const b=root.StreetParkRides.build({ride,color:tint})
   registry.set(root.B.revision(b.parts),{ride,color:tint,parts:b.parts})
  }
 }
 const d=registry.get(root.B.revision(parts))
 if(!d||d.parts.length!==parts.length||d.parts.some((q,i)=>['id','r','color','x','z','y'].some(k=>q[k]!==parts[i][k])))return
 return {ride:d.ride,color:d.color}
}
const encode=v=>[0,1,2].map(i=>color(v,i)).join('')+lights.indexOf(v.light)+shapes.indexOf(v.shape)
function decode(s,base=initial){
 if(!/^[0-3]{3}[0-2]{2}$/.test(s||''))return validate(base)
 return validate({...base,wheel:colors[s[0]],horse:colors[s[1]],ship:colors[s[2]],light:lights[s[3]],shape:shapes[s[4]]})
}
function fromStreet(lots,at,draft){
 const v={...draft}
 let mask=0
 for(const lot of lots){
  const d=recognize(lot.parts);if(!d)continue
  v[fields[d.ride]]=colors[d.color];mask|=1<<d.ride
 }
 if(mask===7&&at.story){
  const {name,opening,style,scenes}=at.story
  v.name=name;v.opening=opening;v.light=style==='金秋'?'落日':style==='海湾'?'晴天':'星夜'
  ;[v.left,v.center,v.right]=scenes.map(s=>s.letter)
 }
 return validate(v)
}
function tap(ride,now){
 const period=[2750,2280,3100][ride]
 const pos=.5+.495*Math.sin((now%period)*2*Math.PI/period)
 return {pos,hit:Math.abs(pos-.5)<=.22}
}
const P={tap,clean,colors,lights,shapes,fields,enums,words,initial,validate,literal,make,build,compile,recognize,encode,decode,fromStreet}
root.StreetParkPlan=P
if(typeof module!=='undefined')module.exports=P
})(globalThis)
