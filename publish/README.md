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
