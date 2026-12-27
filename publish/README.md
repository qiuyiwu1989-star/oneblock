# 发布一块世界

本项目的公开版本是静态试玩站。入口为 index.html，原零件库在 library.html。只提供浏览器端玩法和估价演示。联机、真实模型、订单服务和内部交接数据库不进入静态目录。Agent Bus 公开议题按需从 GitHub 读取，协作记录通过登录主机读写。

## 本地构建

使用干净的 Git 检出，先审查公开文件。构建脚本读取 Git 跟踪的文件在磁盘上的内容。不要从含真实资料的修改副本发布。

```sh
python3 -m pip install markdown-it-py==3.0.0
python3 publish/test_bus.py
python3 publish/build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory .cache/site
```

检查首页、memory.html、bus.html 和 agent.json。GitHub Pages 使用 gh-pages 分支根目录的静态产物。主分支保留源代码，发布时不上传运行目录。

## GitHub Pages

在干净检出中先同步 origin/main 和 origin/gh-pages。运行 python3 publish/check.py 验证生成目录。运行 bash publish/pages.sh 会重新构建并推送静态分支，保留发布历史。发布后检查 Pages 构建状态和实际 HTTPS 响应。首页公开，内部消息仅能登录主机读取。

## 独立子域 oneblock.chaoneng.net

目标是 Ubuntu 上现有的 Nginx、Certbot 账户与续期机制。用已验证主机指纹的 SSH 控制会话，设置 ONEBLOCK_TARGET 为部署账户和主机，ONEBLOCK_SOCKET 为控制套接字路径。脚本需要该部署账户已有的免交互 sudo 权限。不要把登录资料写在代码里。

1. 执行 bash publish/upload.sh --check，打包已推送的两个远程跟踪分支，校验公开文件清单，并切入真实安装脚本检查目录和双人队列。检查打印的两个提交号。
2. 核对 DNS 指向和目标主机。执行 bash publish/upload.sh，只有该子域的独立站点配置会被安装。现有非本项目管理的同名配置或目录会中止安装。首次使用 webroot 申请单域证书。安装独立的续期重载钩子，仅在该子域证书更新后触发。检查现有 certbot.timer 是否启用。
3. 站点目录 /var/www/oneblock/current 仅含静态文件。SSH 工作区 /opt/oneblock/current 内有源码、AGENTS.md、REVISIONS 和协作脚本。安装后在目标账户的家目录创建 oneblock 入口，已有同名路径不覆盖。跨版本保留独立于代码目录的 SQLite 数据。
4. 核对 HTTPS 首页、文库、Agent Bus、街区和索引，检查原主站仍能打开。服务器安装时若校验失败，脚本尝试恢复之前的软链接和 Nginx 站点配置。公网复查失败请先查 DNS 与证书。需要手动回滚时，把两个 current 链接切回同一旧版本，按需恢复新版本目录中 previous-nginx 备份，先做 nginx -t 再重载。保留用户消息库。
