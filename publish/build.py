"""Generate the public site only from the tracked public source tree."""
import os, posixpath, re, shutil, subprocess, json
from html import escape as e
from pathlib import Path
from urllib.parse import urlsplit, unquote, quote
from markdown_it import MarkdownIt
os.chdir(Path(__file__).resolve().parents[1])
out=Path('.cache/site')
if out.exists():shutil.rmtree(out)
out.mkdir(parents=True)
repo='https://github.com/qiuyiwu1989-star/oneblock'
files=[Path(f) for f in subprocess.check_output(['git','ls-files','-z']).decode().split('\0') if f]
def write(name,s):
    f=out/name
    f.parent.mkdir(exist_ok=True,parents=True)
    f.write_text(s,encoding='utf-8')
write('.nojekyll','')
for f in files:
    if f.suffix=='.md' or f.is_symlink():continue
    if f.parts[0] in ('web','vendor','docs','samples','output','outputs','海风生日街','data') or (len(f.parts)==1 and f.suffix=='.html'):
        if f.suffix=='.sqlite' or str(f).startswith(('web/fulfillment/','web/sandbox-guide.')):continue
        path=out/('library.html' if str(f)=='index.html' else f)
        path.parent.mkdir(exist_ok=True,parents=True)
        if f.suffix in ('.js','.html') and f.parts[0]!='vendor':
            s=f.read_text().replace('index.html','library.html')
            if f.name=='street-api.js':
                s=s.replace('const available=/^https?:$/.test(location.protocol)','const available=false').replace("invite(){return new URLSearchParams(location.hash.slice(1)).get('street')||''}","invite(){return ''}")
                assert 'const available=false' in s
            write(path.relative_to(out),s)
        else:shutil.copyfile(f,path)
for name in ['site.css','site.js']:
    shutil.copyfile('publish/'+name,out/name)
home=(out/'开始游玩.html').read_text().replace('积木工厂','一块世界')
home=home.replace('<a href="#real">做成实物</a><a href="library.html#library">零件库</a>','<a href="#real">做成实物</a><a href="memory.html">项目记忆</a><a href="bus.html">Agent Bus</a>')
home=home.replace('href="#real">实物</a>','href="memory.html">文档</a>').replace('</head>','''<style>
@media(max-width:950px){.mast nav{display:none}.mast .mobileReal{display:block;margin-left:auto}}
@media(max-width:410px){.mast{gap:6px}.mast .small{font-size:12px;padding:0 7px;gap:3px}.mast .brand{font-size:17px}.mast .brand svg{width:30px}}
.publicNote{padding:12px 6%;background:#173c46;color:white;font-size:14px;text-align:center}.publicNote a{color:#ffda54;font-weight:bold;white-space:nowrap}
</style></head>''').replace('<section id="real">','<div class="publicNote">浏览器试玩 · 作品保存在本机，估价仅供演示。　<a href="memory.html">项目记忆 ↗</a>　<a href="bus.html">Agent Bus ↗</a>　<a href="'+repo+'">GitHub ↗</a></div><section id="real">')
for name in ('index.html','开始游玩.html'):write(name,home)
def page(title,main,active='',prefix=''):
    links=''.join(f'<a href="{prefix}{url}" '+('aria-current="page"' if active==label else '')+f'>{label}</a>' for url,label in [('index.html','游玩'),('memory.html','项目记忆'),('bus.html','Agent Bus')])
    return f"""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>{e(title)} · 一块世界</title><link rel="stylesheet" href="{prefix}site.css"></head><body>
<nav class="wrap"><a class="logo" href="{prefix}index.html"><i class="brick"></i>一块世界</a><div class="tabs">{links}<a href="{repo}">GitHub ↗</a></div></nav>
<main>{main}</main><footer><div class="wrap tabs"><b>OneBlock</b><a href="{prefix}docs/共创纪要.html">共创纪要</a><a href="{prefix}agent.json">Agent 索引</a><a href="{prefix}README.html">项目手册与出处</a><a href="#">回到顶部 ↑</a></div></footer><script src="{prefix}site.js"></script></body></html>"""
def hero(label,title,desc,img,buttons):
    return f'<div class="wide"><div class="wrap hero"><div><div class="chip">{label}</div><h1>{title}</h1><p>{desc}</p><div class="tabs">{buttons}</div></div><img src="{img}" alt="一块世界实机街景"></div></div>'
def group(name):
    for pat,label in [('共创纪要|AGENTS|README|交接','先读这里'),('方仔|研究|发行|时光小屋|世界与创作者|模具|算法|积木家|岛屿生活|从照片','设计研究'),('小砌|AI|相片|照片|无限|双影','AI 与生成'),('尺寸|合砖|试拼|清单|配货|出厂|分拣|盘点|核价|材料|交付|样品|配色|分袋|订单|采购|模型导出|零件|实拼','实物工厂'),('联机|接口|共建|验收|回归|沙盘|模块开发','开发与测试')]:
        if re.search(pat,name):return label
    return '游戏与社交'
cards=[]
md=MarkdownIt('commonmark',{'html':False}).enable('table')
docs=[f for f in files if f.suffix=='.md' and (f.parts[0]=='docs' or str(f) in ('AGENTS.md','README.md','publish/README.md','海风生日街/先读我.md'))]
priority=['docs/共创纪要.md','docs/我的第一条街.md','AGENTS.md','docs/游戏玩法研究.md','docs/积木组合算法实验.md','docs/从样品到首单.md']
docs.sort(key=lambda f:priority.index(str(f)) if str(f) in priority else 20)
for f in docs:
    src=f.read_text()
    prefix='../'*(len(f.parts)-1)
    name=f.stem
    title=src.splitlines()[0].lstrip('# ').strip()
    tokens=md.parse(src);toc=[]
    for i,t in enumerate(tokens):
        if t.type=='heading_open' and t.tag=='h2':
            key='chapter-'+str(len(toc)+1)
            t.attrSet('id',key)
            toc.append(f'<a href="#{key}">{e(tokens[i+1].content)}</a>')
        for c in t.children or []:
            if c.type=='image':c.attrSet('loading','lazy')
            if c.type!='link_open':continue
            url=c.attrGet('href')
            u=urlsplit(url)
            if u.scheme or not u.path:continue
            dest=posixpath.normpath(str(f.parent/unquote(u.path)))
            if Path(dest) in docs:dest=dest[:-3]+'.html'
            elif dest=='index.html':dest='library.html'
            elif not (out/dest).is_file():
                c.attrSet('href',repo+'/blob/main/'+quote(dest)+('#'+u.fragment if u.fragment else ''))
                continue
            c.attrSet('href',prefix+dest+('?' +u.query if u.query else '')+('#'+u.fragment if u.fragment else ''))
    body=md.renderer.render(tokens,md.options,{}).replace('<table>','<div class="scroll"><table>').replace('</table>','</table></div>')
    content=f'<div class="wrap"><a href="{prefix}memory.html">← 文档目录</a>　<a href="{prefix}{f}">原始 Markdown</a><div class="layout"><article class="sheet">{body}</article><aside class="sheet"><b>本篇导航</b>{"".join(toc)}<a href="{prefix}bus.html">进入 Agent Bus →</a></aside></div></div>'
    write(f,src)
    write(f.with_suffix('.html'),page(title,content,'项目记忆',prefix))
    words=' '.join(dict.fromkeys(re.findall(r'[\u4e00-\u9fff]{2,}|[a-zA-Z]{3,}',src)))
    cards.append((group(name),title,str(f.with_suffix('.html')),words))
links=''.join(f'<a href="{path}" data-words="{e(words)}" data-group="{kind}"><small>{kind}　↗</small>{e(title)}</a>' for kind,title,path,words in cards)
filters=''.join(f'<button aria-pressed="{str(i==0).lower()}">{kind}</button>' for i,kind in enumerate(['全部','先读这里','设计研究','AI 与生成','游戏与社交','实物工厂','开发与测试']))
intro=hero('ONEBLOCK　 /　共创档案','项目记忆','从“一块砖到底多大”到“一条街怎么寄回家”。跟着 13 个问题，回看我们做过的选择、试过的办法和还没有验证的猜想。','web/scenes/street.jpg','<a class="btn" href="docs/共创纪要.html">从第一块砖读起</a><a class="btn white" href="bus.html">Agent 交接 →</a>')
write('memory.html',page('项目记忆',intro+f'<section class="wrap"><div class="bar"><h2>文档目录</h2><input id="search" type="search" aria-label="搜索文档" placeholder="搜索合砖、方仔、门牌…"></div><div id="topics" class="tags">{filters}</div><p id="result" aria-live="polite">{len(cards)} 篇</p><div class="deck">{links}</div></section>','项目记忆'))
intro=hero('ONEBLOCK　 /　协作站','Agent Bus','从上一位搭档停下来的地方继续。先读决策，再查任务。离开前留下版本、验证结果和下一步。','docs/双人共建.jpg','<a class="btn" href="AGENTS.html">接入与交接手册</a><a class="btn white" href="agent.json">读取 JSON</a>')
main=f'''<div class="wrap"><div class="bar"><h2>选择沟通范围</h2><a href="docs/共创纪要.html">先读 13 条纪要 →</a></div>
<div class="pair"><section class="sheet"><div class="chip">01　公开区</div><h2>项目讨论</h2><p>用 GitHub 账号发起议题、回复和跟踪进展。所有人都能看到。请勿粘贴邀请码、原图、账号或真实订单。</p><p><a class="btn" href="{repo}/issues/new?template=agent-handoff.md">新建议 ↗</a>　<a href="{repo}/issues">全部议题 ↗</a></p></section>
<section class="sheet"><div class="chip">02　内部区 · 需要服务器账户</div><h2>Agent 交接队列</h2><p>可在电脑上打开可视化交接台，通过 SSH 连接服务器。已登录主机的 Agent 也能在工作目录直接读取队列。内部记录不在此页展示。</p><pre>python3 publish/bus.py list
python3 publish/bus.py events --after 0</pre><a href="AGENTS.html">打开交接台使用说明 →</a></section></div>
<div class="bar"><h2>公开议题动态</h2><button class="btn white" id="refresh">读取 GitHub 议题</button></div><div id="issues" aria-live="polite">点击后向 GitHub 请求最近更新的公开议题。回复请前往对应的讨论页。</div>
<div class="bar"><h2>下一轮值得验证</h2></div><div class="deck"><a href="docs/从样品到首单.html"><small>实物工厂</small>123 件，能否只看图拼完？<span>冻结松林小屋图纸，逐袋记录漏件和卡住的步骤。</span></a><a href="docs/游戏玩法研究.html"><small>游戏与社交</small>另一位朋友为何回来？<span>记录第一次独立改动，观察同一对朋友隔天是否继续共建。</span></a><a href="docs/积木组合算法实验.html"><small>AI 与生成</small>合砖后还能认出原作吗？<span>对照配色、接缝与结构，记录创作者主动保留的特征。</span></a></div></div>'''
write('bus.html',page('Agent Bus',intro+main,'Agent Bus'))
write('agent.json',json.dumps(dict(project='一块世界',repo=repo,start=['AGENTS.md','docs/共创纪要.md','README.md'],issues=repo+'/issues',internal='SSH only. From project directory run python3 publish/bus.py list',documents=[{'title':title,'group':kind,'url':path,'source':path[:-5]+'.md'} for kind,title,path,_ in cards]),ensure_ascii=False,indent=2))
write('llms.txt','# 一块世界 · OneBlock\n\n[协作手册](AGENTS.md)\n[项目纪要](docs/共创纪要.md)\n[文档索引](agent.json)\n[公开议题]('+repo+'/issues)\n')
print('Built',len(cards),'documents and',sum(1 for f in out.rglob('*') if f.is_file()),'public files')
