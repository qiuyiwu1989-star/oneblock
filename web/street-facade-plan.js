// The language model edits a small design vocabulary. Images, build commands,
// prices, links, publication and network requests cannot be part of the schema.
;(function(root){
'use strict'
const aliases={15:'白',19:'沙色',71:'浅蓝灰',72:'深蓝灰',0:'黑',70:'红棕',4:'红',25:'橙',14:'黄',191:'亮橙黄',1:'蓝',322:'天蓝',2:'绿',320:'深红',85:'紫',29:'樱花粉',288:'深绿',378:'沙绿'}
const hues={...Object.fromEntries(Object.entries(aliases).map(([k,v])=>[v,+k])),灰:71,深灰:72,浅灰:71,棕:70,薄荷:378,奶油:19,米白:19,米色:19,粉:29,翠绿:2,墨绿:288,酒红:320,朱红:4,淡蓝:322,金黄:191,金:191,天青:322}
const names={
 door:{left:'靠左',center:'居中',right:'靠右'},roof:{flat:'平檐',gable:'坡顶',attic:'阁楼'},
 windows:{rect:'方窗',arch:'拱窗'},
 sign:{none:'无店招',cafe:'咖啡',books:'书店',flower:'花店',photo:'照相馆',bakery:'烘焙'},
 scene:{none:'空地',tree:'小树',bench:'长椅',mail:'信箱'}
}
const fields={floors:[1,2,3],roof:Object.keys(names.roof),door:Object.keys(names.door),sign:Object.keys(names.sign),scene:Object.keys(names.scene)}
for(const key of ['wall','trim','top','awning'])fields[key]=Object.keys(aliases).map(Number)
const groups=[['floors','columns','windows','door'],['roof','top'],['wall','trim','awning'],['sign','scene']]
function validate(v){
 const config={}
 if(!v||!Array.isArray(v.columns)||!Array.isArray(v.windows)||v.columns.length!==3||v.windows.length!==3||
    !Array.from(v.columns).every(k=>[2,3,4].includes(k))||!Array.from(v.windows).every(k=>Object.hasOwn(names.windows,k)))throw Error('请检查各层窗形与数量。')
 for(const [k,values] of Object.entries(fields)){
  if(!values.includes(v[k]))throw Error('不支持的建筑参数。')
  config[k]=v[k]
 }
 return {...config,columns:v.columns.slice(),windows:v.windows.slice()}
}
const matching=(s,patterns)=>Object.entries(patterns).find(([,r])=>r.test(s))?.[0]
const num=s=>Number(s)||'一二三四'.indexOf(s)+1
const pigments=new RegExp(Object.keys(hues).sort((a,b)=>b.length-a.length).join('|'),'g')
function edit(current,instruction){
 let changed={}
 const words=instruction.replace(/(遮阳篷|雨篷|雨棚)([红蓝绿粉橙黄紫])白(相间|条纹)?/g,'$1$2').replace(/([红蓝绿粉橙黄紫])白(相间|条纹)?(遮阳篷|雨篷|雨棚)/g,'$1$3').replace(/两/g,'二').replace(/不要(?:再|用)?(?:红|绿|蓝|白|粉|黑|黄|橙|紫)色?/g,'').replace(/\s+/g,'')
 for(const s of words.split(/[，。；,;、！和]|再把|并把/)){
  const level=s.match(/([一二三123])(?:层|楼)/)
  const cols=s.match(/([二三四234])(?:排|列|扇|面|个|格)?(?:拱形|方形|落地|圆|拱|方|长)?窗/)
  const win=/拱|圆窗/.test(s)?'arch':/方窗|方形窗|矩形窗|长窗/.test(s)?'rect':null
  const which=/楼上|上层/.test(s)?[1,2]:/底层|楼下/.test(s)?[0]:!level||/(每|各|所有|全部|整栋)/.test(s)?[0,1,2]:[num(level[1])-1]
  if(level&&(/盖|改到|增至|变成|加到|改成|做成|建成|[楼层]$/.test(s)||(!(cols||win)&&/[一二三123]层的/.test(s))))changed.floors=num(level[1])
  else if(level&&(cols||win)&&num(level[1])>(changed.floors||current.floors))changed.floors=num(level[1])
  if(cols||win)for(const i of which){
   if(cols)(changed.columns??=current.columns.slice())[i]=num(cols[1])
   if(win)(changed.windows??=current.windows.slice())[i]=win
  }
  const door=matching(s,{left:/门.*左|左.*门/,right:/门.*右|右.*门/,center:/门.*中|中.*门/})
  const scene=matching(s,{none:/不要树|空地|去掉.*树|去掉.*椅/,mail:/信箱|邮筒/,bench:/椅|长凳/,tree:/树/})
  const roof=matching(s,{flat:/平檐|平顶|露台/,attic:/阁楼/,gable:/屋脊|坡顶|尖顶/})
  const sign=matching(s,{none:/去掉.*招牌|无店招|不要招牌|住宅/,books:/书店|书局|书屋|图书/,flower:/花店|花房|花铺/,bakery:/烘焙|糕点|蛋糕|面包|甜点|甜品/,photo:/照相|相馆|摄影/,cafe:/咖啡|茶店|茶馆/})
  for(const [key,value] of Object.entries({door,roof,scene,sign}))if(value)changed[key]=value
  const items=[...s.matchAll(/遮阳篷|雨篷|雨棚|篷布|窗框|门框|窗沿|门面|屋顶|瓦片|屋檐|屋脊|房顶|坡顶|平顶|尖顶|阁楼|墙壁|墙面|外墙|墙|屋身|屋|房子/g)]
  const parts=[...s.matchAll(pigments)]
  for(let i=0;i<parts.length;i++){
   const color=parts[i],v=hues[color[0]]
   const nearest=items.length===parts.length?items[i]:items.slice().sort((a,b)=>Math.abs(a.index-color.index)-Math.abs(b.index-color.index))[0]
   const k=nearest?.[0]||''
   const attr=/窗|门/.test(k)?'trim':/顶|瓦|屋檐|屋脊|阁楼/.test(k)?'top':/篷|棚/.test(k)?'awning':'wall'
   changed[attr]=v
  }
 }
 return changed
}
function merge(current,instruction,locks=[],hint){
 const old=validate(current),next={...old},direct=edit(old,instruction)
 if(hint){
  // Scope inferred changes. A request about a roof colour alone should
  // never cost a player a floor, a window or the shape of their roof.
  const proposal=validate(hint)
  const scope={floors:/层数|加高|矮一点|加层/,columns:/窗数|多.{0,2}扇|少.{0,2}扇/,windows:/窗形|窗型|拱|方窗|圆窗/,door:/门位|入口|店门/,
   roof:/屋顶造型|屋顶形状|屋檐形状|楼顶设计|天台|阳台|露台/,sign:/招牌|店|小铺|营业|咖啡|馆|面包|烘焙|书屋|花房|屋子用途|改造/,
   scene:/门前|装饰|摆件|外面|街边|门口|座位|花园|绿化|植物|休息/,wall:/墙|配色|颜色/,trim:/窗框|门框|配色|颜色/,top:/屋顶|房顶|配色|颜色/,awning:/棚|篷|配色|颜色/}
  const free=/自由发挥|给我惊喜|重新设计|全新设计|换个风格|随你/.test(instruction)
  for(const [k,re] of Object.entries(scope))if(free||re.test(instruction))next[k]=proposal[k]
  if(!free&&!Object.keys(direct).length&&/温暖|清新|冷色|温馨|海风|清凉|夏天|冬天|怀旧/.test(instruction)){
   for(const k of ['wall','trim','top','awning'])next[k]=proposal[k]
  }
 }
 Object.assign(next,direct)
 for(const i of locks)for(const k of groups[i]||[])next[k]=old[k]
 return validate(next)
}
function compare(B,from,to){
 function key(p){return p.id+'/'+p.color}
 const prior=new Map(),buy=new Map()
 for(const p of from)prior.set(key(p),(prior.get(key(p))||0)+1)
 let used=0
 for(const p of to){
  const k=key(p),n=prior.get(k)||0
  if(n){prior.set(k,n-1);used++}
  else buy.set(k,(buy.get(k)||0)+1)
 }
 return {used,extra:to.length-used,spare:from.length-used,lines:Array.from(buy,([k,n])=>[k.split('/')[0],+k.split('/')[1],n])}
}
const api={aliases,hues,fields,groups,names,validate,edit,merge,compare}
if(typeof module==='object'&&module.exports)module.exports=api
else root.FacadePlan=api
})(globalThis)
