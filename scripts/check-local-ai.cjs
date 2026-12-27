#!/usr/bin/env node
// Optional, explicit end-to-end test for the installed local model. This
// exercises the writer and the same design compilers used by the game. It
// never opens the street store, imports a picture or publishes a design.
'use strict'
const assert=require('node:assert/strict')
const {K}=require('./street-kits.cjs')
const lib=k=>require('../web/street-'+k+'.js')
for(const k of ['brickwork','builds','infinity','architect','harness','facade-bricks','dollhouse-core','park-rides','jiangnan','starlight','landmarks','skyplane','postride-core'])lib(k)
global.StreetMarketCore=lib('market-core')
global.StreetAlbumCore=lib('album-core')
lib('series-core')
const City=lib('city-core'),Park=lib('park-core'),Story=lib('story-core'),Home=lib('home-core'),Garden=lib('garden-core'),Buddy=lib('buddy-core'),Out=lib('outing-core'),Wish=lib('wish-core'),Curate=lib('curator-core'),Front=lib('facade-plan'),A=lib('kit-advisor')
const {createWriter}=require('./street-llm.cjs')
const coach={kit:K.reference(),wish:'来旅行的客人在思念故乡，换个能把思念寄回去的设计',review:true,cap:'200',pins:[false,true,false]}
const batch=BrickHarness.plan(coach)
const previous={columns:[2,3,3],windows:['rect','rect','rect'],floors:2,door:'center',roof:'gable',wall:19,trim:288,top:72,sign:'bakery',scene:'tree',awning:4}
const trials=[
 ['reviewKit',coach.wish,p=>{
  const chosen=A.choose(batch,p).options[0]
  assert.ok(chosen.qty<=200);assert.deepEqual(chosen.result.ranges[1],coach.kit.ranges[1])
  return [chosen.result]
 },{candidates:A.describe(batch)}],
 ['facade','开一间蓝色屋顶的书店，门前放张长椅',(p,w)=>{
  const config=Front.merge(previous,w,[0],p)
  assert.deepEqual(config.columns,previous.columns)
  return [StreetFacadeBricks.build(config)]
 },{previous}],
 ['buddy','想开书店的橘猫，戴着一顶小帽子',p=>[Buddy.build(p)]],
 ['seed','窗台上放一朵橙色的花，白色花盆',p=>[Garden.kit(p)]],
 ['outing','去海边收一粒种子，给朋友找个礼物',p=>{Out.validate(p);return []}],
 ['home','做一座能在楼上读书的蓝色海边小屋',p=>[Home.make(p)]],
 ['wish','在蓝色海边房子里和橘猫等向日葵开花',p=>Wish.compile(p).set.works],
 ['park','办场海边生日会，夜晚放爱心烟花',p=>Park.compile(p).set.works],
 ['plan','星夜找到没有寄出的那封信，第三站有一个惊喜',p=>Story.build(p).shops],
 ['curator','以鲸鱼为主角的海边巡回展',p=>Curate.make(Curate.search(p,{}).items[0]).works],
 ['city','在海边办生日会，摩天轮旁有书店和花店，留两块空地',p=>City.compile(p).works]
]
async function check(){
 const writer=createWriter(),requested=process.argv.slice(2)
 if(!writer.ready())throw Error('请先在 Apple 芯片 Mac 安装本机 AI。这个脚本不下载模型。')
 if(!requested.every(v=>trials.some(t=>t[0]===v)))throw Error('选项可用 '+trials.map(t=>t[0]).join('、'))
 let total=0,success=0
 try{
  for(const [action,wish,build,extra] of trials){
   if(requested.length&&!requested.includes(action))continue
   total++
   const t=Date.now()
   try{
    const {plan,source}=await writer.plan({action,wish,...extra})
    assert.equal(source,'Qwen3-4B')
    const works=build(plan,wish)
    assert(Array.isArray(works))
    assert(works.length||action==='outing')
    for(const w of works){B.check(w.parts);B.pack(0,0,w.parts)}
    console.log(action,'通过',works.length?works.map(w=>w.parts.length+' 件').join('、'):'任务参数可用',((Date.now()-t)/1000).toFixed(2)+'s')
    success++
   }catch(e){console.error(action,'未完成',e.message.slice(0,160))}
  }
 }finally{writer.close()}
 console.log('本机 AI 工具',success+'/'+total,'成功。此轮仅检查结构与图纸。')
 if(total!==success)process.exitCode=1
}
check().catch(e=>{console.error(e.message);process.exitCode=1})
