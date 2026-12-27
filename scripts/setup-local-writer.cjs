#!/usr/bin/env node
// Optional, project-local model installation. Run explicitly. No package
// manager, administrator privileges, account, service, or shell profile edits.
'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')
const dir=path.resolve(__dirname,'../.cache/atelier')
const model='Qwen3-4B-Q4_K_M.gguf',runtime='llama-b13723'
const sha='7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5'
const archive='llama-b13723-bin-macos-arm64.tar.gz'
const engine='41af26b56ca9db03d9576e5f77adb13d20e6ab70be7d6634591b8f088d05fdb6'
async function matches(file,expected){
 if(!fs.existsSync(file))return false
 const h=crypto.createHash('sha256')
 for await(const c of fs.createReadStream(file))h.update(c)
 return h.digest('hex')===expected
}
async function obtain(url,name,digest){
 const file=path.join(dir,name),part=file+'.part'
 if(await matches(file,digest))return file
 if(fs.existsSync(file))throw Error(name+' 校验未通过，保留原文件。请先单独移走它再试。')
 if(!await matches(part,digest)){
  console.log('正在下载 '+name)
  execFileSync('/usr/bin/curl',['-fL','--proto','=https','--retry','3','--progress-bar','-C','-','-o',part,url],{stdio:'inherit'})
 }
 if(!await matches(part,digest))throw Error(part+' 校验未通过。请先移走这个临时文件再重试。')
 fs.renameSync(part,file)
 return file
}
async function run(){
 if(process.platform!=='darwin'||process.arch!=='arm64')throw Error('当前安装包仅提供 Apple 芯片 Mac 版。本机快速设计仍然可用。')
 const bin=path.join(dir,runtime,'llama-server')
 if(process.argv.includes('--check')){
  if(!fs.existsSync(bin)||!await matches(path.join(dir,model),sha))throw Error('没有找到完整的本机模型与运行环境。')
  console.log('本机模型文件与预期一致，已找到 llama-server。')
  return
 }
 fs.mkdirSync(dir,{recursive:true})
 if(!fs.existsSync(bin)){
  const tar=await obtain('https://github.com/ggml-org/llama.cpp/releases/download/b13723/'+archive,archive,engine)
  execFileSync('/usr/bin/tar',['-xzf',tar,'-C',dir],{stdio:'inherit'})
 }
 await obtain('https://modelscope.cn/models/Qwen/Qwen3-4B-GGUF/resolve/master/'+model,model,sha)
 console.log('本机 AI 已准备好。打开共建服务的本机地址，在造物手册中进入 AI 故事街。')
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
