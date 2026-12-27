'use strict'
const assert=require('node:assert/strict')
require('./street-kits.cjs')
require('../web/street-brickwork.js')
const P=require('../web/street-paths.js')
const obj={classList:{toggle:()=>{}}}
global.document={querySelector:()=>obj}
require('../web/street-passport.js')
const all=streetPassport({read:(k,d)=>d,game:{preview:()=>''}}).index()
assert(all.length>=35)
const entries=all.concat([
 ['controls','走路和操作','键盘快捷键、搭建、视角'],
 ['stamps','造物护照','打开印章册，领取小砌图纸'],
 ['climate','街区时刻','昼夜和天气']
])
// The same action has different names on several tabs. Test the name shown
// in the second tab too, plus the quick links above the discovery routes.
for(const [k,label] of entries)assert.equal(P.find(entries,label)[0]?.[0],k,label)
for(const [q,k] of Object.entries({
 '积木花房':'garden','导入与备份':'shelf','模块加购':'kits','能玩的棋盘':'postRide',
 '许愿造街':'wishStudio','照片人仔':'person','一起搭':'cobuild','玩桌游':'postRide',
 '操作说明':'controls','印章':'stamps','街景相机':'streetShot','昼夜':'climate',
 '进店':'stores','进入房子':'roomTour','扫一扫':'invite','扫码加入':'invite',
 '地标跑酷':'expedition','跑酷':'island','挥手':'postReact','社交':'outOpen',
 '给朋友写信':'postOffice','在线玩家':'outFriends','图片转３Ｄ':'volume',
 'ＰＤＦ':'guideNear','ＡＩ　共创':'partner'
})){
 const hits=P.find(entries,q)
 assert.equal(hits[0]?.[0],k,q)
 assert.equal(new Set(hits.map(h=>h[0])).size,hits.length)
 assert(hits.length<=10)
}
for(const [q,k] of Object.entries({'邮路':'postRide','照片转 3D':'volume','照片生成我的人仔':'person','住房':'homeStudio','许愿':'wishStudio','我想和朋友一起搭':'cobuild','送礼物':'giftBox','开车':'drive','说明书':'guideNear','价格':'map','进屋':'roomTour','搜不到的外星语':null})){
 assert.equal(P.find(all,q)[0]?.[0]??null,k,q)
}
for(let i=0;i<P.trails.length;i++){
 const state={}
 for(let j=0;j<4;j++){
  const r=P.progress(i,state)
  assert.equal(r.next,j);assert.equal(r.count,j)
  assert(all.some(x=>x[0]===r.steps[j][1]))
  state[r.steps[j][0]]=1
 }
 assert.equal(P.progress(i,state).next,-1)
}
console.log('小砌带路 · '+all.length+' 个手册入口，四条路线，搜索与印章恢复通过')
