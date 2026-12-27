#!/bin/zsh
# Start a private, local-network play session. Quit with Control-C in this window.
set -eu
cd "$(dirname "$0")"
for runtime in "$(command -v node || true)" "/opt/homebrew/bin/node" "/usr/local/bin/node" "/Applications/ChatGPT.app/Contents/Resources/node"; do
  if [[ -x "$runtime" ]] && "$runtime" -e 'process.exit(Number(process.versions.node.split(".")[0])>=18?0:1)' ; then
    exec "$runtime" scripts/start-street.cjs
  fi
done
echo "联机版需要 Node.js 18 或更新版本。可以直接双击 street.html 玩本机版。"
exit 1
