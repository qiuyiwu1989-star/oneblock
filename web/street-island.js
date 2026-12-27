// 云端乐园 · keyboard/touch, on-device records, and the handoff to the works shelf.
;(function(){
'use strict'
const style=`
#si{--gap:clamp(12px,2vw,28px);--pad:max(var(--gap),env(safe-area-inset-top));--base:max(var(--gap),env(safe-area-inset-bottom));--ink:#102c44;--glass:#102d47ee;--sun:#ffdc4a;--sky:#00a8e3;--shade:0 5px 16px #10364e25,0 1px 3px #0b315030;position:fixed;inset:0;z-index:20000;background:#99d6ff;isolation:isolate;font:650 14px/1.4 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:var(--ink);user-select:none;overscroll-behavior:contain;touch-action:none;outline:none;font-variant-numeric:tabular-nums}
#si,#si *{box-sizing:border-box}
#si [hidden]{display:none!important}
#si .si-view{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
#si .si-view:active{cursor:grabbing}
#si .si-line{display:flex;gap:9px;align-items:center}
#si svg{width:21px;height:21px;vertical-align:middle;flex:none}
#si button{font:inherit;font-weight:750;display:inline-flex;justify-content:center;align-items:center;min-height:43px;gap:7px;border:0;border-radius:15px;background:#fff;color:var(--ink);padding:10px 15px;cursor:pointer;touch-action:manipulation;box-shadow:var(--shade);transition:transform .14s,background .14s;white-space:nowrap}
#si button:hover{background:#f7fbfe;transform:translateY(-1px)}
#si button:active,#si button[data-on]{transform:scale(.94)}
#si button:focus-visible{outline:3px solid #007ae3;outline-offset:3px}
#si button.si-bubble{padding:0;width:46px;min-height:46px;border-radius:50%}
#si button.si-bright,#si .si-bright{background:var(--sun)}
#si button.si-night{background:var(--glass);color:white}
#si button.si-plain{background:#ecf3f7;box-shadow:none}
#si .si-card{background:#fffffffa;box-shadow:var(--shade);border-radius:20px}
#si .si-score{position:absolute;left:var(--gap);top:var(--pad);padding:13px 17px;width:226px}
#si .si-score b{font-size:17px;font-weight:810}
#si .si-score small,#si .si-fine{font-size:12px;font-weight:600;color:#577188}
#si .si-brand{gap:6px}
#si .si-brand svg{color:#008dcc;width:19px}
#si .si-progress{position:relative;margin:12px 2px 5px;background:#dbe9ef;height:7px;border-radius:6px}
#si .si-progress>div{height:100%;border-radius:6px;background:#17b9c7;min-width:5%}
#si .si-progress i{width:10px;height:10px;border-radius:50%;position:absolute;top:-2px;background:#8ca7bd;border:2px solid #fff}
#si .si-progress i[data-reached]{background:#0c9f8d}
#si .si-progress>div:after{content:'';float:right;border-radius:50%;width:12px;height:12px;border:2px solid white;box-shadow:0 1px 4px #0a2c473f;margin:-4px -5px 0 0;background:#066bb8;position:relative;z-index:1}
#si .si-metrics{position:absolute;left:50%;top:var(--pad);transform:translateX(-50%);background:var(--glass);color:#fff;border-radius:31px;min-height:47px;box-shadow:var(--shade);padding:10px 18px;font-size:18px;gap:7px}
#si .si-metrics svg:first-child{fill:var(--sun);color:var(--sun)}
#si .si-metrics .si-count{color:var(--sun);white-space:nowrap}
#si .si-metrics .si-clock{font-family:ui-monospace,Menlo,monospace;min-width:8ch}
#si .si-metrics span+svg{margin-left:8px;padding-left:12px;width:34px;border-left:1px solid #fff5}
#si .si-best{position:absolute;top:calc(var(--pad) + 54px);left:50%;transform:translateX(-50%);background:#143859c9;color:white;font-size:12px;padding:6px 12px;border-radius:17px}
#si .si-menu{position:absolute;top:var(--pad);right:var(--gap)}
#si .si-foot{position:absolute;bottom:var(--base);left:var(--gap)}
#si .si-guide{position:absolute;bottom:var(--base);left:50%;transform:translateX(-50%);text-align:center;pointer-events:none;color:white}
#si .si-guide>div{width:max-content;max-width:85vw;margin:0 auto}
#si .si-guide .si-keys{margin-top:9px;background:#0e293edb;color:white;font-size:13px;border-radius:21px;box-shadow:var(--shade);padding:11px 17px;white-space:nowrap}
#si .si-tip{display:flex;align-items:center;justify-content:center;padding:10px 17px;background:#fff;border-radius:24px;box-shadow:var(--shade);color:var(--ink);gap:7px;font-size:15px}
#si .si-tip svg{color:#008fb1}
#si .si-toast{position:absolute;top:25%;left:50%;transform:translateX(-50%);text-align:center;max-width:92vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:10px 17px;background:var(--sun);color:var(--ink);border-radius:21px;box-shadow:var(--shade);animation:si-rise .21s ease-out;pointer-events:none}
@keyframes si-rise{from{opacity:0;transform:translate(-50%,12px)}}
#si .si-bridge{position:absolute;bottom:calc(var(--base) + 102px);left:50%;transform:translateX(-50%);width:max-content;max-width:94vw;box-shadow:var(--shade);background:white;border-radius:20px;padding:10px 12px}
#si .si-bridge .si-color{width:32px;min-height:32px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #d0dce7;padding:0}
#si .si-bridge .si-color[aria-pressed=true]{box-shadow:0 0 0 2px #123b5a}
#si .si-bridge strong{font-size:13px}
#si .si-bridge button:last-child{box-shadow:none;padding:7px 12px;min-height:37px}
#si .si-stick,#si .si-hop{display:none}
#si.si-touch .si-stick,#si.si-touch .si-hop{display:flex;align-items:center;justify-content:center;position:absolute;touch-action:none;bottom:var(--base);border-radius:50%}
#si.si-touch .si-stick{left:calc(var(--gap) + 8px);width:126px;height:126px;border:2px solid #fffc;background:#17304b55;box-shadow:var(--shade),inset 0 3px 13px #19415e61}
#si .si-stick i{width:58px;height:58px;background:#fff;border:3px solid white;border-radius:50%;box-shadow:0 3px 6px #0e314d63;display:grid;place-items:center;pointer-events:none}
#si .si-stick svg{opacity:.68;width:25px;height:25px}
#si.si-touch button.si-hop{right:calc(var(--gap) + 8px);background:var(--sun);border:3px solid #fff;width:78px;height:78px;padding:0;box-shadow:0 5px 0 #c98816,0 7px 17px #67480061;bottom:calc(var(--base) + 17px);flex-direction:column;gap:2px;font-size:12px}
#si .si-hop svg{width:27px;height:27px}
#si.si-touch .si-foot{left:auto;right:calc(var(--gap) + 3px);bottom:calc(var(--base) + 117px)}
#si.si-touch .si-foot button{width:38px;min-height:38px}
#si.si-touch .si-guide{bottom:calc(var(--base) + 175px)}
#si.si-touch .si-guide .si-keys{display:none}
#si.si-touch .si-bridge{bottom:calc(var(--base) + 173px)}
#si .si-cover{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:var(--pad) var(--gap) var(--base);background:#0c2b486b;backdrop-filter:blur(6px);touch-action:pan-y}
#si .si-sheet{display:block;background:white;width:min(435px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;border-radius:26px;padding:24px;box-shadow:0 16px 62px #09223f40}
#si .si-sheet h2{font-weight:820;letter-spacing:-.5px;margin:3px 0;font-size:25px;color:var(--ink)}
#si .si-sheet p{margin:8px 0 13px;font-size:14px;color:#49647b;line-height:1.65;font-weight:520}
#si .si-sheet button{box-shadow:none}
#si .si-sheet .si-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px}
#si .si-sheet .si-wide{grid-column:1/-1}
#si .si-tips{display:grid;grid-template-columns:auto 1fr;gap:9px 14px;padding:14px 0;margin:14px 0;border-top:1px solid #e1ebf2;border-bottom:1px solid #e1ebf2;font-weight:600}
#si .si-tips b{color:#006ebd}
#si .si-sheet .si-award{font-weight:750;color:#007eb5;font-size:13px}
#si .si-prize{height:clamp(155px,32vh,315px);position:relative;overflow:hidden;border-radius:19px;margin:13px 0 10px;background:#d3f2ff}
#si .si-prize .si-view{cursor:default}
#si .si-prize b{position:absolute;bottom:11px;left:11px;display:inline-block;padding:6px 11px;border-radius:22px;font-size:12px;background:#ffffffed}
#si .si-summary{display:grid;grid-template-columns:1.4fr 1fr 1fr;text-align:center;background:#f1f7fa;padding:10px 4px;border-radius:13px;line-height:1.5}
#si .si-summary span+span{border-left:1px solid #dde9f0}
#si .si-summary strong{display:block;font-size:19px}
#si .si-summary small{font-size:12px;color:#51708b}
#si .si-header{display:flex;justify-content:space-between;align-items:center;gap:8px}
#si .si-badge{padding:5px 9px;border-radius:9px;background:#ffdc4a;font-size:12px;font-weight:800}
@media(max-width:820px){
 #si .si-score{padding:10px 12px;width:164px}
 #si .si-score b{font-size:15px}
 #si .si-metrics{font-size:15px;min-height:43px;padding:9px 13px}
 #si .si-tip{font-size:13px;padding:9px 13px;white-space:normal}
 #si button.si-bubble{width:41px;min-height:41px}
 #si .si-menu .si-label{display:none}
 #si .si-menu button{min-height:40px;width:40px;border-radius:50%;padding:0}
}
@media(max-width:620px){
 #si .si-score{padding:9px 11px;width:min(43vw,172px);border-radius:16px}
 #si .si-brand{gap:4px}
 #si .si-score b{font-size:14px}
 #si .si-score small{font-size:11px}
 #si .si-progress{margin:8px 2px 4px}
 #si .si-metrics{font-size:14px;top:calc(var(--pad) + 52px);right:var(--gap);left:auto;transform:none;min-height:34px;padding:7px 11px;border-radius:19px;gap:6px}
 #si .si-metrics svg{width:17px;height:17px}
 #si .si-metrics span+svg{width:24px;padding-left:7px;margin-left:1px}
 #si .si-best{right:var(--gap);left:auto;top:calc(var(--pad) + 93px);transform:none;padding:4px 9px;font-size:11px}
 #si .si-bridge strong{display:none}
 #si .si-tip svg{width:18px}
 #si .si-sheet{padding:18px;border-radius:22px}
 #si .si-sheet h2{font-size:22px}
 #si .si-guide .si-tip{font-size:12px}
 #si .si-actions button{padding-left:10px;padding-right:10px}
 #si .si-toast{font-size:13px}
}
@media(max-width:365px){
 #si .si-score{width:min(42vw,144px)}
 #si .si-score b{font-size:13px}
 #si .si-score small{font-size:10px}
 #si .si-metrics{font-size:12px;gap:4px}
 #si .si-bridge{gap:7px}
 #si .si-sheet button{font-size:13px;padding:9px}
}
@media(max-height:700px) and (orientation:portrait){
 #si.si-touch .si-guide,#si.si-touch .si-bridge{bottom:auto;top:calc(var(--pad) + 125px)}
 #si .si-toast{top:32%}
}
@media(max-height:520px) and (orientation:landscape){
 #si{--gap:9px}
 #si .si-progress,#si .si-fine,#si .si-best{display:none}
 #si .si-score{padding:10px 13px;width:auto}
 #si .si-score small{display:none}
 #si .si-score b{font-size:14px}
 #si.si-touch .si-stick{width:105px;height:105px}
 #si.si-touch button.si-hop{height:68px;width:68px;bottom:calc(var(--base) + 10px)}
 #si.si-touch .si-foot{bottom:calc(var(--base) + 94px)}
 #si.si-touch .si-guide,#si.si-touch .si-bridge{bottom:var(--base)}
 #si .si-tip{font-size:12px;max-width:53vw}
 #si .si-toast{top:18%}
}
#si .si-guest{position:absolute;left:0;top:0;pointer-events:none;padding:3px 8px;border-radius:10px;max-width:112px;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;font-size:12px;background:#14445cdc;color:white;box-shadow:0 2px 3px #00203318;font-weight:680}
#si .si-score .si-team{width:100%;max-width:100%;background:#e4f6f2;color:#086c6b;padding:4px 7px;min-height:29px;font-size:12px;border-radius:10px;box-shadow:none;gap:6px;margin-top:9px}
#si .si-score .si-team span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#si .si-team svg{width:16px;height:16px}
#si .si-crew>div{display:flex;align-items:center;justify-content:space-between;gap:10px;border-radius:10px;padding:8px 10px;margin-top:5px;background:#f1f7fb}
#si .si-crew>div b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#si .si-crew>div small{flex:none}
#si .si-sheet .si-url{width:100%;padding:9px 10px;border-radius:11px;border:1px solid #d1dbe2;background:white;font-size:13px;user-select:text}
#si .si-sheet .si-preview{background:#eef9f3;border-radius:14px;padding:11px 12px;line-height:1.6;font-size:13px;margin:10px 0 12px;color:#086057}
#si .siInvite .siPreview{display:block;flex:none;width:42%;padding:0;min-height:0;overflow:hidden;box-shadow:none}
#si .siInvite .siActions button{min-height:29px;font-size:12px;border-radius:8px;padding:5px 7px;box-shadow:none;background:white}
#si .siInvite .siActions .siSave{background:#126560;color:white}
#si .si-strip{position:absolute;left:50%;bottom:calc(100% + 6px);transform:translateX(-50%);background:#143650ed;color:#fff;display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px;font-weight:680;border-radius:15px;padding:5px 9px;width:max-content;max-width:92vw;pointer-events:none}
#si .si-strip span{white-space:nowrap;max-width:45vw;overflow:hidden;text-overflow:ellipsis}
#si .si-strip div{display:flex;gap:2px}
#si .si-strip i{width:10px;height:13px;background:#ffffff4d;display:block;border-radius:3px}
#si .si-strip i:nth-child(4){margin-right:3px}
#si .si-bridge button.si-alone{background:#edf2f5;color:#35556b;box-shadow:none;min-height:34px;padding:5px 9px;font-size:13px;border-radius:10px}
#si .si-bridge .si-build{white-space:nowrap}
#si .si-bridge .si-build:disabled{opacity:.65}
@media(max-width:620px){
 #si .si-bridge{padding:7px 9px}
 #si .si-bridge .si-build svg{display:none}
 #si .si-bridge .si-build{font-size:13px}
 #si .si-score .si-team{margin-top:6px}
}
@media(max-width:365px){
 #si .si-bridge button.si-alone{font-size:12px;padding-inline:6px}
 #si .si-bridge .si-build{font-size:12px;padding-inline:8px}
 #si .si-bridge .si-color{width:27px;min-height:27px}
}
@media(max-height:700px) and (orientation:portrait){
 #si.si-touch .si-bridge{top:calc(var(--pad) + 150px)}
}
@media(max-height:520px) and (orientation:landscape){
 #si .si-score .si-team{margin-top:3px}
 #si .si-bridge{padding:6px 8px}
 #si .si-bridge strong{display:none}
}
`
const icons={
 crew:'<circle cx="9" cy="8" r="3"/><path d="M3 19v-1a6 6 0 0 1 12 0v1m1-14a3 3 0 0 1 0 6m2 2c2 1 3 2 3 5"/>',
 flag:'<path d="M5 21V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0"/>',
 star:'<path d="m12 2 3.1 6.4 7 1-5.1 5 1.2 7L12 18l-6.2 3.4 1.2-7-5.1-5 7-1z"/>',
 clock:'<circle cx="12" cy="14" r="8"/><path d="M12 6V3m-3 0h6m3 4 2-2m-8 5v4l3 1"/>',
 pause:'<path d="M9 5v14m6-14v14" stroke-width="4"/>',
 exit:'<path d="M12 3H4v18h8m-3-9h12m-4-4 4 4-4 4"/>',
 home:'<path d="M3 11 12 3l9 8v10h-6v-7H9v7H3z"/>',
 reset:'<path d="M4 10a8 8 0 1 1 2 8M3 4v6h6"/>',
 focus:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
 jump:'<path d="M12 17V3m-7 7 7-7 7 7M4 21h16"/>',
 stick:'<path d="M2 12h20m-4-4 4 4-4 4M6 8l-4 4 4 4m6-14v20m-4-4 4 4 4-4M8 6l4-4 4 4"/>',
 blocks:'<path d="M2 7h20v12H2zM4 7V4h6v3m4 0V4h6v3m-18 6h20m-11 0v6"/>',
 next:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
 play:'<path d="M6 4v16l14-8z"/>',
 check:'<path d="m4 12 5 5L20 6"/>'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'
const action=(id,label,glyph='',cls='si-plain')=>'<button type="button" class="'+cls+'" data-si="'+id+'">'+(glyph?icon(glyph):'')+label+'</button>'
const bubble=(id,label,glyph)=>'<button type="button" class="si-bubble" data-si="'+id+'" title="'+label+'" aria-label="'+label+'">'+icon(glyph)+'</button>'
const escape=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
const progressKey='island-v1'
const keys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape','Space','KeyR','KeyF','KeyE','Digit1','Digit2','Digit3'])
function markup(){
 return '<style>'+style+'</style>'+
  '<div class="si-hud">'+
   '<div class="si-card si-score"><div class="si-line si-brand">'+icon('flag')+'<small>云端乐园</small><b class="si-number"></b></div>'+
   '<b class="si-name"></b><div class="si-progress"><i></i><i></i><div></div></div>'+
   '<button hidden class="si-team" data-si="crew">'+icon('crew')+'<span>邀人同跑</span></button></div>'+
   '<div class="si-line si-metrics">'+icon('star')+'<span class="si-count">0 / 10</span>'+icon('clock')+'<time class="si-clock"></time></div><div class="si-best" hidden></div>'+
   '<div class="si-line si-menu">'+bubble('pause','暂停与帮助 (Esc)','pause')+'<button type="button" data-si="exit" title="返回街上" aria-label="返回街上">'+icon('exit')+'<span class="si-label">返回街上</span></button></div>'+
   '<div class="si-line si-foot">'+bubble('reset','回到存档点 (R)','reset')+bubble('focus','朝向终点 (F)','focus')+'</div>'+
   '<div class="si-guide"><div class="si-tip"></div><div class="si-keys">WASD 走动　空格 跳跃　拖动 转向　F 回正　R 回存档点</div></div>'+
   '<div hidden class="si-toast" role="status"></div>'+
   '<div hidden class="si-line si-bridge"><strong>选一座桥</strong>'+
    ['#00a6ce','#ed5073','#845bd6'].map((c,i)=>'<button type="button" data-si="hue'+i+'" class="si-color" style="background:'+c+'" aria-label="'+['碧波蓝','落日红','星空紫'][i]+'" aria-pressed="'+(i===0)+'"></button>').join('')+
    '<div class="si-strip" hidden><span></span><div>'+'<i></i>'.repeat(8)+'</div></div>'+
    '<button hidden class="si-alone" data-si="alone">单人</button>'+
    action('build','<span>搭桥</span>','blocks','si-bright si-build')+'</div>'+
   '<div class="si-stick" role="group" aria-label="移动摇杆"><i>'+icon('stick')+'</i></div>'+
   '<button class="si-hop" type="button" aria-label="跳跃">'+icon('jump')+'跳跃</button>'+
  '</div>'+
  '<div class="si-cover" hidden><section class="si-sheet" role="dialog" aria-modal="true" aria-label="云端乐园"></section></div>'
}
window.streetIsland=function streetIsland(options={}){
 const {where,player,read,store,earn,openPrize,notice,onResult}=options,C=IslandCore
 let root,view,state,level,region,assist,touch,paused,finished,history=[],best,reward,last,carry=0,frameId=0,toastUntil=0
 let pressed=new Set(),yaw=0,control=null,drag=null,jump=false,color=0,oldFocus=null,abort,prizes
 const $=cls=>root.querySelector('.si-'+cls)
 // A run nonce isolates retries on the same route. Serialising the small
 // presence packets also prevents a late poll from rejoining a closed run.
 const api=window.StreetAPI
 const hues=['#00a6ce','#ed5073','#845bd6']
 let team=null,queue=Promise.resolve()
 const connected=t=>!!t&&api?.selfId===t.session&&api.roomId===t.room
 function depart(){
  const old=team
  team=null
  if(old)queue=queue.then(()=>connected(old)?api.island('leave',{run:old.run}):null).catch(()=>{})
 }
 function join(){
  const ready=api?.selfId&&api.island
  $('team').hidden=!ready
  if(!ready)return
  team={session:api.selfId,room:api.roomId,peers:[],levels:[],next:0,online:1,stamp:0,
   run:Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('')}
  $('team').querySelector('span').textContent='邀人同跑'
 }
 function updateCrew(){
  const t=team
  if(!t)return
  const available=t.online>1
  $('team').querySelector('span').textContent=t.offline?'正在重连':available?t.online+' 人同跑':'邀人同跑'
  const crew=$('crew')
  if(!crew)return
  crew.innerHTML=t.peers.map(q=>'<div><b>'+escape(q.name)+'</b><small>'+
   (q.won?'已过终点':q.paused?'暂停中':q.pad===3&&!q.bridge?'在码头':Math.round(q.progress*100)+'%')+
   ' · '+q.stars+' 星</small></div>').join('')||'<div>'+(t.offline?'失去连接，可继续独自跑。':'这条路线还没有别人。')+'</div>'
  const extras=$('other')
  const html=t.levels.filter(v=>v.level!==level.index).map(v=>action('route'+v.level,'到第 '+v.level+' 线 · '+v.count+' 人','next')).join('')
  if(extras.dataset.options!==html){extras.innerHTML=html;extras.dataset.options=html}
 }
 function paintDeck(pair){
  const s=state
  if(s.bridge)return
  if(!pair){s.teamBridge=null;return}
  const colors=[pair.first.color,pair.second?.color??color]
  if(s.teamBridge?.id===pair.first.id)s.teamBridge.colors=colors
  else s.teamBridge={colors,id:pair.first.id,reveal:0}
 }
 function landDeck(){
  const t=team,s=state
  if(!t?.pair?.second||s.bridge||s.a.pad!==3||paused||finished)return
  const {first,second}=t.pair
  paintDeck(t.pair)
  if(first.id!==second.id)t.builder=first.id===t.selfId?second.name:first.name
  s.build(first.color)
 }
 function receive(t,v){
  if(team!==t||!connected(t))return
  const old=t.pair
  t.offline=false;t.stamp=performance.now()
  Object.assign(t,v)
  state.racers=t.peers
  if(!state.bridge){
   paintDeck(t.pair)
   if(t.pair&&!old&&!t.pair.second&&state.a.pad===3){
    showToast(t.pair.first.id===t.selfId?'已铺好 4 块 · 等伙伴来接力':t.pair.first.name+' 铺好了前半座桥')
   }
   if(!t.pair&&old&&!old.second&&state.a.pad===3)showToast('伙伴离开了，可以自己搭桥')
   landDeck()
  }
  updateCrew()
 }
 function alone(){
  if(state.a.pad!==3||state.bridge)return
  const deck=state.teamBridge
  if(team?.pair?.first.id===team?.selfId&&deck)deck.colors[1]=color
  else state.teamBridge=null
  state.build(color)
 }
 function canShare(){
  return team&&!team.offline&&(team.pair||team.peers.some(p=>!p.bridge&&!p.won))
 }
 function lay(){
  if(state.a.pad!==3||state.bridge)return
  if(!canShare())return alone()
  if(team.request)return
  team.request={action:team.pair?.first.id===team.selfId?'finish':'lay',color}
  team.next=0
 }
 function poll(tick){
  const t=team
  if(!connected(t)||document.hidden)return
  if(t.stamp&&tick-t.stamp>3000&&!t.offline){
   t.offline=true;t.peers=[];state.racers=[];updateCrew()
  }
  if(t.busy||tick<t.next)return
  t.busy=true;t.next=tick+(paused||finished?800:205)
  const {a,pads,walking,stars,won,progress,bridge,bridgeColor}=state
  const {x,y,z,yaw,pad}=a
  if(t.request&&(pad!==3||paused||won||bridge))t.request=null
  const job=t.request
  const sample={run:t.run,level:level.index,x,y,z,yaw,pad,offset:pad<0?0:x-pads[pad].x,
   walking,stars,won,paused,progress,bridge,bridgeColor:job?.color??bridgeColor}
  queue=queue.then(async()=>{
   if(team!==t||!connected(t))return
   try{
    const data=await api.island(job?.action||'sync',sample)
    receive(t,data)
   }catch{
    if(team!==t)return
    t.offline=true;t.next=performance.now()+1150
    t.peers=[];state.racers=[];updateCrew()
    if(job)showToast('暂时没连上，再按一次可单人通过')
   }finally{
    t.busy=false
    if(job)t.request=null
    else if(t.request)t.next=0
   }
  })
 }
 function bridgeLabel(){
  const shared=canShare(),pair=team?.pair,owner=pair&&pair.first.id===team.selfId
  const title=team?.request&&!team.offline?'拼接中…':!shared?'搭桥':owner?'自己补齐':pair?'接上 4 块':'合搭 4 块'
  const mark=[title,pair?.first.id,pair?.first.color,color,!!team?.offline].join()
  if($('bridge').dataset.stage===mark)return
  $('bridge').dataset.stage=mark
  $('bridge').querySelector('strong').textContent=shared?'选桥色':'选一座桥'
  $('alone').hidden=!shared||!!pair
  $('build').disabled=!!team?.request&&!team.offline
  $('build').querySelector('span').textContent=title
  $('strip').hidden=!shared
  if(!shared)return
  $('strip').querySelector('span').textContent=owner?'4 / 8 · 等伙伴或自己补':pair?pair.first.name+' 已铺前半':'和伙伴各搭 4 块'
  $('strip').querySelectorAll('i').forEach((el,i)=>{
   const laid=pair&&i<4,selected=(!pair&&i<4)||(pair&&i>=4)
   el.style.background=laid?hues[pair.first.color]:selected?hues[color]:'#ffffff4d'
   el.style.opacity=selected?'.6':'1'
  })
 }
 function people(){
  if(!team||finished||!api.inviteUrl)return
  paused=true
  const target=new URL(api.inviteUrl)
  target.searchParams.set('play','island');target.searchParams.set('course',level.index)
  const hash=new URLSearchParams(target.hash.slice(1))
  if(!region.home)hash.set('at',region.id)
  target.hash=hash.toString()
  const local=['127.0.0.1','localhost'].includes(target.hostname)
  modal('<div class="si-header"><b class="si-award">'+escape(region.name)+' · 第 '+level.index+' 线</b>'+action('resume','继续跑','play','si-bright')+'</div>'+
   '<h2>约朋友一起搭桥</h2><div class="si-crew"></div><div class="si-actions si-other"></div>'+
   '<div class="si-preview">在第一面旗子选桥色，各铺四块。先到的人可以先铺一半。等不及就自己补齐。每人独立跑完全程，保留自己的星砖和成绩。</div>'+
   '<input class="si-url" readonly aria-label="同线邀请链接" value="'+escape(target.href)+'">'+
   '<p>'+(local?'此链接仅供本机。换设备请由主机开启局域网版。':'朋友须在同一可信网络，主机须保持在线。')+'链接也能改建街区和提交待核价申请，只交给信任的朋友。</p>'+
   '<div class="si-actions">'+action('resume','返回跑道','play')+action('copy','复制邀请','crew','si-night')+'</div>')
  updateCrew()
  if(!local)window.StreetInvite?.attach($('url'),{scene:'云端乐园 · 第 '+level.index+' 线',notice:'第一面旗子会合，每人铺四块桥板。'})
 }
 async function copy(){
  const input=$('url')
  if(!input)return
  input.focus();input.select()
  let copied=false
  try{await navigator.clipboard.writeText(input.value);copied=true}
  catch{try{copied=document.execCommand('copy')}catch{}}
  if(input.isConnected)root.querySelector('[data-si="copy"]').textContent=copied?'已复制':'请手动复制'
 }
 function load(){
  let data
  try{data=read?.(progressKey,{})}catch{}
  history=Array.isArray(data?.history)?data.history.filter(r=>typeof r?.id==='string'&&typeof r.assist==='boolean'&&Number.isFinite(r.time)&&r.time>0&&Number.isInteger(r.stars)&&r.stars>=0&&r.stars<=10).slice(0,30):[]
  assist=data?.assist!==false
  color=[0,1,2].includes(data?.color)?data.color:0
  prizes=[0,1,2].map(i=>C.prize(i))
 }
 function save(){
  try{return !!store?.(progressKey,{assist,color,history})}catch{return false}
 }
 function progress(state){
  return history.find(r=>r.id===state.id&&r.assist===assist)
 }
 function release(){
  pressed.clear();jump=false
  drag=control=null
  if(!root)return
  $('stick').querySelector('i').style.transform='none'
  $('hop').removeAttribute('data-on')
 }
 function center(){
  yaw=0;view.center()
 }
 function choose(v){
  color=v
  root.querySelectorAll('.si-color').forEach((e,i)=>e.setAttribute('aria-pressed',String(i===v)))
 }
 function showToast(msg,t=1.6){
  $('toast').textContent=msg;$('toast').hidden=false
  toastUntil=performance.now()+t*1000
 }
 function event(type){
  view.event(type)
  if(type==='star')showToast('星砖 +1　'+state.stars+' / 10',.85)
  else if(type==='checkpoint')showToast('已点亮存档旗',1.1)
  else if(type==='built')showToast(team?.builder?'和 '+team.builder+' 一起搭好了桥！':'桥搭好了，出发！',1.45)
  else if(type==='spring')showToast('穿过光圈！',1)
  else if(type==='crack')showToast('红砖要塌了，快跑！',1.15)
  else if(type==='return'||type==='fall'){
   yaw=0
   showToast(type==='fall'?'已回到存档点 · 再试一次':'已回到存档点')
  }
 }
 function start(n=1){
  depart();release()
  level=C.course(region,n)
  best=progress(level)
  reward=prizes[level.theme]
  state=C.game(level,assist,event)
  paused=finished=false;toastUntil=carry=yaw=0
  $('cover').hidden=true;$('hud').hidden=false
  $('name').textContent=level.name
  $('number').textContent=String(level.index).padStart(2,'0')
  $('best').hidden=!best
  if(best)$('best').textContent='最佳 '+C.clock(best.time)+' · '+best.stars+' 星'
  $('progress').querySelectorAll('i').forEach((dot,i)=>{
   const p=level.list[[3,8][i]]
   dot.style.left=(3-p.z)/(3-level.list.at(-1).z)*100+'%'
  })
  choose(color)
  const track=best?.track
  view.start(state,player?.avatar||PhotoEngine.defaults,Array.isArray(track)&&track.length<=5400&&track.every(Number.isFinite)?track:null)
  $('sheet').replaceChildren();join()
  view.update(0);updateHUD()
  last=performance.now()
  root.focus({preventScroll:true})
 }
 function guide(){
  const s=state
  if(!s.started)return (touch?'推摇杆出发':'按 W 出发')+'，过终点赢「'+reward.name+'」'
  if(s.launched)return '飞越云海，准备落地'
  if(s.stage===3&&s.bridge<1)return s.bridge?'正在拼桥…':'选择颜色后搭桥'
  if((s.stage===4||s.stage===5)&&!s.found[3])return '花园里藏着一颗星砖'
  if(s.stage===4||s.stage===5||s.stage===9)return '蓝色浮台会移动，瞄准落点'
  if(s.stage===6||s.stage===7)return '踩上橙色箭头，飞越云海'
  if(s.stage===8||(level.index>1&&s.stage===10))return '红色砖会掉落，别停下'
  if(s.stage>=11)return '冲过格子门，带图纸回街！'
  if(s.stage<3)return assist?'靠近边缘会自动跳，向星砖转向':touch?'快到边缘时按跳跃':'到箭头处按空格跳跃'
  return '收集星砖 · 穿过终点'
 }
 function updateHUD(){
  const s=state
  $('count').textContent=s.stars+' / '+level.pickups.length
  $('clock').textContent=C.clock(s.time)
  $('progress').querySelector('div').style.width=s.progress*100+'%'
  $('progress').querySelectorAll('i').forEach((el,i)=>el.toggleAttribute('data-reached',s.checkpoint>=[3,8][i]))
  const build=s.a.pad===3&&!s.bridge
  $('bridge').hidden=!build
  if(build)bridgeLabel()
  $('toast').hidden=performance.now()>=toastUntil
  const text=guide()
  const tip=$('tip')
  tip.hidden=build&&touch
  if(tip.textContent!==text)tip.innerHTML=icon(s.started?'flag':'blocks')+'<span>'+escape(text)+'</span>'
  const k=$('keys')
  const normal='WASD 走动　空格 跳跃　拖动 转向　F 回正　R 回存档点'
  const hint=build?'按 1 / 2 / 3 选颜色　E 搭桥':normal
  if(k.textContent!==hint)k.textContent=hint
 }
 function modal(content){
  release()
  $('hud').hidden=true;$('cover').hidden=false
  $('sheet').innerHTML=content;$('sheet').scrollTop=0
  $('sheet').querySelector('button')?.focus({preventScroll:true})
 }
 function pause(){
  if(paused||finished||!root)return
  paused=true
  const targets=prizes.map((prize,i)=>{
   const path=C.course(region,i+1),saved=progress(path)
   const label=(i+1)+' · '+path.name+'　'+prize.name+(saved?'　'+saved.stars+'★':'')
   return action('jump'+i,label,'','si-wide '+(i===level.index-1?'si-night':'si-plain'))
  })
  modal('<div class="si-award">'+escape(region.name||'云端乐园')+'　/　第 '+level.index+' 线</div>'+
   '<div class="si-header"><h2>'+level.name+' · 已暂停</h2><span class="si-badge">'+(assist?'自动起跳':'手动起跳')+'</span></div>'+
   '<p>跑过格子门就能收下「'+reward.name+'」图纸。全收集和速度分开记录，追上蓝色的自己，刷新最佳时间。</p>'+
   '<div class="si-tips"><b>'+(touch?'左下摇杆':'WASD / 方向键')+'</b><span>移动 · 拖动场景转向</span><b>'+(touch?'右侧跳跃':'空格')+'</b><span>起跳 · 踩橙色板飞跃</span><b>'+(touch?'点搭桥':'E')+'</b><span>第一面旗下选色搭桥</span><b>'+(touch?'回转箭头 / 准星':'R / F')+'</b><span>回存档点 / 视角回正</span></div>'+
   '<div class="si-actions">'+action('resume','继续跑','play','si-wide si-bright')+
    (team?action('crew','邀请同跑 · 合搭一座桥','crew','si-wide si-night'):'')+
    action('retry','重新开始','reset')+action('exit','返回街上','home')+
    action('mode','切换为'+(assist?'手动':'自动')+'起跳并重开','jump','si-wide si-plain')+'</div>'+
   '<p>切换路线会从起点开始，两种起跳模式独立计时。</p>'+
   '<div class="si-actions">'+targets.join('')+'</div>')
 }
 function resume(){
  paused=false;last=performance.now();carry=0
  $('cover').hidden=true;$('hud').hidden=false;$('sheet').replaceChildren()
  root.focus({preventScroll:true});release();view.update(0)
 }
 function win(){
  if(finished)return
  finished=true
  const {time,stars,falls,record}=state
  const fastest=!best||time<best.time
  const result={id:level.id,assist,time:fastest?time:best.time,stars:Math.max(stars,best?.stars||0),track:fastest?record:best.track}
  history=[result,...history.filter(r=>r.id!==level.id||r.assist!==assist)].slice(0,30)
  const persisted=save()
  let added=false
  try{added=earn?.(reward)===true}catch{}
  const badge=stars===10&&falls===0?'无失误全收集':stars===10?'全收集':fastest?'个人最佳':'抵达终点'
  modal('<div class="si-header"><span class="si-award">'+level.name+' · '+(assist?'自动':'手动')+'起跳</span><span class="si-badge">'+badge+'</span></div>'+
   '<h2>解锁「'+reward.name+'」</h2>'+
   '<div class="si-prize"></div>'+
   '<div class="si-summary"><span><strong>'+C.clock(time)+'</strong><small>'+(fastest?'新纪录':'最佳 '+C.clock(best.time))+'</small></span>'+
   '<span><strong>'+stars+' / 10</strong><small>星砖</small></span><span><strong>'+falls+'</strong><small>掉落次数</small></span></div>'+
   (team?.builder?'<div class="si-preview">你和 '+escape(team.builder)+' 各铺了 4 块桥板，一起接通云海。</div>':'')+
   '<p>'+(added?'图纸已存入本机作品架，可查看拼搭步骤和用料。':'本机作品架未保存图纸。'+(openPrize?'可先打开作品查看用料。':''))+(persisted?'':' 本局纪录未保存。')+'</p>'+
   '<div class="si-actions">'+(openPrize?action('prize','打开图纸与用料','blocks','si-bright si-wide'):'')+
    action('retry','再跑一次','reset')+action('next','下一条路线','next','si-night')+action('exit','返回街上','home','si-wide si-plain')+'</div>')
  const stage=$('prize')
  view.prize(stage,reward.parts)
  const label=document.createElement('b')
  label.textContent=reward.parts.length+' 件 · 16 × 16'
  stage.append(label);view.update(0)
  try{onResult?.({id:level.id,time,stars,falls,reward,assist})}catch{}
 }
 function frame(t){
  if(!root)return
  const dt=Math.min(.25,Math.max(0,(t-last)/1000))
  last=t
  if(team)poll(t)
  if(!paused&&!document.hidden){
   if(!finished){
    const hit=(a,b)=>Number(pressed.has(a)||pressed.has(b))
    const x=hit('KeyD','ArrowRight')-hit('KeyA','ArrowLeft')+(control?.x||0)
    const z=hit('KeyS','ArrowDown')-hit('KeyW','ArrowUp')+(control?.z||0)
    const dx=x*Math.cos(yaw)+z*Math.sin(yaw),dz=z*Math.cos(yaw)-x*Math.sin(yaw)
    carry+=dt
    while(carry>=C.DT&&!state.won){
     state.step({x:dx,z:dz,jump});jump=false;carry-=C.DT
    }
    landDeck();updateHUD()
    if(state.won)win()
   }
   if(root)view.update(dt)
  }
  if(root)frameId=requestAnimationFrame(frame)
 }
 function act(action){
  if(action==='exit'){exit();return}
  if(action==='prize'&&finished){
   const item=reward;exit();openPrize?.(item);return
  }
  if(action==='crew')return people()
  if(action==='copy')return copy()
  if(/^route[1-9]\d{0,4}$/.test(action))return start(+action.slice(5))
  if(action==='retry')start(level.index)
  else if(action==='next')start(level.index>=99999?1:level.index+1)
  else if(action==='mode'){assist=!assist;save();start(level.index)}
  else if(/^jump[012]$/.test(action))start(+action.slice(4)+1)
  else if(action==='pause')pause()
  else if(action==='resume')resume()
  else if(!paused&&!finished){
   if(action==='reset'){state.reset();release()}
   if(action==='build')lay()
   if(action==='alone')alone()
   if(action==='focus')center()
   if(/^hue[012]$/.test(action))choose(+action[3])
   root.focus({preventScroll:true})
  }
 }
 function key(e){
  if(!root||document.querySelector('.siZoom[open]'))return
  const down=e.type==='keydown'
  if(e.key==='Tab'&&down){
   const buttons=[...(paused||finished?$('sheet'):$('hud')).querySelectorAll('button')].filter(b=>b.getClientRects().length)
   const n=buttons.indexOf(document.activeElement),i=e.shiftKey?(n<=0?buttons.length-1:n-1):(n+1)%buttons.length
   e.preventDefault();e.stopImmediatePropagation();buttons[i]?.focus();return
  }
  if(!keys.has(e.code)||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Space'&&root.contains(document.activeElement)&&document.activeElement.tagName==='BUTTON')return
  e.stopImmediatePropagation();e.preventDefault()
  if(!down){pressed.delete(e.code);return}
  if(e.repeat)return
  if(e.code==='Escape'){
   if(finished)exit()
   else if(paused)resume()
   else pause()
   return
  }
  if(paused||finished)return
  if(e.code==='Space')jump=true
  if(e.code==='KeyF')center()
  if(e.code==='KeyR')act('reset')
  if(e.code==='KeyE')act('build')
  if(/^Digit[123]$/.test(e.code)&&state.a.pad===3)choose(+e.code.at(-1)-1)
  pressed.add(e.code)
 }
 function move(e){
  if(control?.id===e.pointerId){
   const dx=e.clientX-control.left,dz=e.clientY-control.top,m=Math.hypot(dx,dz)
   const d=Math.max(control.range,m)
   control.x=m>5?dx/d:0;control.z=m>5?dz/d:0
   $('stick').querySelector('i').style.transform='translate('+control.x*control.range+'px,'+control.z*control.range+'px)'
  }else if(drag?.id===e.pointerId){
   yaw=view.look(e.clientX-drag.x,e.clientY-drag.y)
   drag.x=e.clientX;drag.y=e.clientY
  }
 }
 function press(e){
  if(paused||finished||e.button!==0)return
  const id=e.pointerId,target=e.target.closest('.si-stick,.si-view,.si-hop')
  if(!target)return
  e.preventDefault();target.setPointerCapture(id)
  if(target.classList.contains('si-stick')){
   const r=target.getBoundingClientRect()
   control={id,left:r.x+r.width/2,top:r.y+r.height/2,range:r.width*.31}
  }else if(target.classList.contains('si-hop')){
   jump=true;target.setAttribute('data-on','')
  }else drag={id,x:e.clientX,y:e.clientY}
  move(e)
 }
 function lift(e){
  if(control?.id===e.pointerId){
   control=null;$('stick').querySelector('i').style.transform='none'
  }
  if(drag?.id===e.pointerId)drag=null
  if(e.target.closest('.si-hop'))$('hop').removeAttribute('data-on')
 }
 function enter(n=1){
  if(root)return false
  oldFocus=document.activeElement
  region=where?.()||{}
  root=document.createElement('div');root.id='si';root.tabIndex=-1
  root.setAttribute('role','dialog');root.setAttribute('aria-label','云端乐园');root.setAttribute('aria-modal','true')
  root.innerHTML=markup()
  document.body.classList.add('island-open');document.body.append(root)
  abort=new AbortController()
  const listen=(el,k,fn,capture=false)=>el.addEventListener(k,fn,{capture,signal:abort.signal})
  function resize(){
   touch=innerWidth<=820||navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches
   root.classList.toggle('si-touch',touch)
   if(view)view.update(0)
  }
  try{
   load();resize()
   const url=new URLSearchParams(location.search),course=url.get('course')
   if(url.get('play')==='island'&&/^[1-9]\d{0,4}$/.test(course))n=+course
   view=IslandArt.view(root)
   start(n)
   listen(root,'click',e=>{
    e.stopPropagation()
    const btn=e.target.closest('button[data-si]')
    if(btn)act(btn.dataset.si)
    else if(e.target.closest('.si-hop')&&e.detail===0)jump=true
   })
   listen(root,'pointerdown',press)
   listen(root,'pointermove',move)
   for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(root,t,lift)
   for(const t of ['keydown','keyup'])listen(window,t,key,true)
   listen(window,'resize',resize)
   listen(window,'blur',pause)
   listen(document,'visibilitychange',()=>{if(document.hidden)pause()})
   listen(view.canvas,'webglcontextlost',()=>{
    exit();notice?.('画面已中断，已安全返回街道。')
   })
   frameId=requestAnimationFrame(frame)
   return true
  }catch(error){
   exit();notice?.('云端乐园暂时未能打开，请重试。');console.error(error);return false
  }
 }
 function exit(){
  if(!root)return
  depart();abort.abort();cancelAnimationFrame(frameId)
  release()
  view?.dispose()
  root.remove();document.body.classList.remove('island-open')
  root=view=state=level=best=reward=abort=prizes=null
  history=[];region=null
  if(oldFocus?.isConnected)oldFocus.focus({preventScroll:true})
  oldFocus=null
  options.exit?.()
 }
 return {enter,exit,get active(){return !!root}}
}
})()
