#!/bin/zsh
set -eu
cd "$(dirname "$0")"
for runtime in "$(command -v node || true)" "/opt/homebrew/bin/node" "/usr/local/bin/node" "/Applications/ChatGPT.app/Contents/Resources/node"; do
  if [[ -x "$runtime" ]] && "$runtime" -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 18 ? 0 : 1)' ; then
    exec "$runtime" scripts/sandbox.cjs
  fi
done
echo "双端沙盘需要 Node.js 18 或更新版本。"
exit 1
