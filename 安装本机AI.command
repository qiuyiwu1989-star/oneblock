#!/bin/zsh
# Explicitly launched optional download. Nothing is installed globally.
set -eu
cd "$(dirname "$0")"
echo "本机 AI · 仅适用于 Apple 芯片 Mac。模型和推理程序约 2.5 GB，保存在本项目的 .cache/atelier 中。"
echo "模型来自 ModelScope，推理程序来自 llama.cpp。已安装的版本会跳过下载。"
for runtime in "$(command -v node || true)" "/opt/homebrew/bin/node" "/usr/local/bin/node" "/Applications/ChatGPT.app/Contents/Resources/node"; do
  if [[ -x "$runtime" ]] && "$runtime" -e 'process.exit(Number(process.versions.node.split(".")[0])>=18?0:1)' ; then
    exec "$runtime" scripts/setup-local-writer.cjs
  fi
done
echo "需要 Node.js 18 或更新版本。直接双击 street.html 仍可使用快速设计。"
exit 1
