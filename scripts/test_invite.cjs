// Fixed, invented addresses only. The tests never connect to an invitation.
'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm')
const base='http://192.168.236.14:50765/street.html',fake='7c'.repeat(24),home=base+'#street='+fake
const route=(query,hash='')=>base+'?'+query+'#street='+fake+hash
const fixtures=[home,home+'&at=1000000000,-42&visit=3',route('play=mini&micro=0'),route('play=cobuild&desk=48','&at=1%2C-22'),
 route('play=tower&tower=15'),route('play=relay&table='+'8d'.repeat(12),'&at=-1000000000%2C-1000000000'),
 route('play=island&course=99999','&at=-1%2C18')]
function client(withLibrary=true){
 const ctx=vm.createContext({URL,URLSearchParams})
 ctx.window=ctx
 for(const item of [...(withLibrary?['vendor/qrcodegen.js']:[]),'web/street-invite.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',item),'utf8'),ctx,{filename:item})
 }
 return ctx.StreetInvite
}
const qr=client()
test('主街、房间、微缩、同搭、接力高塔、拼搭桌与云端乐园均可离线编码，包含负坐标',()=>{
 for(const raw of fixtures){
  const code=qr.encode(raw)
  assert.equal(code.status,'ok')
  const {size,version}=code.qr
  assert.equal(size,version*4+17)
  assert.ok(size<=57&&qr.margin>=4)
  assert.equal(code.qr.getModule(0,0),true)
  assert.equal(code.qr.getModule(1,1),false)
  assert.equal(code.qr.getModule(-1,0),false)
  assert.ok(!JSON.stringify(code).includes(fake))
 }
 for(const ip of ['10.3.1.4','172.16.0.17','172.31.1.5','169.254.1.30'])assert.equal(qr.valid(home.replace('192.168.236.14',ip)),'ok')
})
test('回环、外部站点、非法字段、重复参数和额外凭据不会出码，缺库可降级',()=>{
 for(const host of ['127.0.0.1','127.0.0.2','localhost','[::1]','0.0.0.0','dev.localhost']){
  const code=qr.encode(home.replace('192.168.236.14',host))
  assert.equal(code.status,'local');assert.equal(code.qr,undefined)
 }
 for(const raw of [null,{},123,'',home+' ','file:///street.html','javascript:alert(1)',
  home.replace('192.168.236.14','example.org'),home.replace('192.168.236.14','172.32.0.1'),home.replace('//','//user:secret@'),
  home.replace('street.html','wrong.html'),home+'&at=9999999999,0',home+'&visit=8',home+'&token=bad',home+'&street='+fake,
  home.replace(fake,'abc'),route('play=cobuild&desk=0'),route('play=mini&micro=8'),route('play=tower&tower=1&token=bad'),
  route('play=island&course=0'),route('play=island&course=100000'),route('play=island&course=2&name=guest'),
  route('play=relay&table=foo'),route('play=tower&tower=3','&visit=0'),route('play=__proto__&x=3')]){
  assert.equal(qr.encode(raw).status,'invalid')
 }
 const absent=client(false)
 assert.equal(absent.encode(home).status,'library')
 assert.equal(absent.attach(null),undefined)
})
test('无需 DOM、网络或用户数据也能生成一致的图案，切换目标会改变图案',()=>{
 const rows=value=>{
  const {qr:q}=qr.encode(value)
  return Array.from({length:q.size},(_,i)=>Array.from({length:q.size},(_,j)=>+q.getModule(i,j)).join('')).join('/')
 }
 assert.equal(rows(home),rows(home))
 assert.notEqual(rows(home),rows(home+'&visit=0'))
 const license=fs.readFileSync(path.join(__dirname,'../vendor/qrcodegen.LICENSE.txt'),'utf8')
 assert.match(license,/Project Nayuki/);assert.match(license,/MIT License/);assert.match(license,/Permission is hereby granted/)
})
// Optional, independent verification on a Mac with Swift and Core Image.
// Writes disposable monochrome test symbols, decodes them locally and checks
// that each message is exactly the input, including its URL fragment.
if(process.env.INVITE_MAC_DECODE==='1')test('macOS Core Image 独立解码七种专用测试链接',t=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'street-invite-'))
 t.after(()=>fs.rmSync(temp,{recursive:true,force:true}))
 const files=fixtures.map((raw,i)=>{
  const {qr:q}=qr.encode(raw),k=6,s=(q.size+qr.margin*2)*k,stride=Math.ceil(s*3/4)*4
  const file=path.join(temp,i+'.bmp'),bytes=Buffer.alloc(54+stride*s)
  bytes.write('BM');bytes.writeUInt32LE(bytes.length,2);bytes.writeUInt32LE(54,10);bytes.writeUInt32LE(40,14)
  bytes.writeInt32LE(s,18);bytes.writeInt32LE(-s,22);bytes.writeUInt16LE(1,26);bytes.writeUInt16LE(24,28)
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){
   const pos=54+y*stride+3*x
   const dark=q.getModule(Math.floor(x/k)-qr.margin,Math.floor(y/k)-qr.margin)
   bytes.fill(dark?16:255,pos,pos+3)
  }
  fs.writeFileSync(file,bytes)
  return file
 })
 const src=path.join(temp,'decode.swift')
 fs.writeFileSync(src,'import Foundation\nimport CoreImage\nlet reader = CIDetector(ofType: CIDetectorTypeQRCode, context: CIContext(options: [.useSoftwareRenderer:true]), options: [CIDetectorAccuracy:CIDetectorAccuracyHigh])!\nfor name in CommandLine.arguments.dropFirst() {\n let image = CIImage(contentsOf:URL(fileURLWithPath:name))!\n print(reader.features(in:image).compactMap { ($0 as? CIQRCodeFeature)?.messageString }.first ?? "missing")\n}\n')
 const text=require('node:child_process').execFileSync('/usr/bin/swift',[src,...files],{encoding:'utf8',timeout:90000})
 assert.deepEqual(text.trim().split('\n'),fixtures)
})
