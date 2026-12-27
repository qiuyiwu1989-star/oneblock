#!/bin/bash
# Upload the two already published Git snapshots, never a developer's working tree.
set -euo pipefail
cd "$(dirname "$0")/.."
export COPYFILE_DISABLE=1
umask 077
stage=$(mktemp -d "${TMPDIR:-/tmp}/oneblock.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
mkdir "$stage/site" "$stage/source"
git archive refs/remotes/origin/gh-pages | tar -xf - -C "$stage/site"
git archive refs/remotes/origin/main | tar -xf - -C "$stage/source"
test -f "$stage/site/agent.json"
test -f "$stage/source/publish/install.sh"
( cd "$stage/source"; mkdir -p .cache; cp -R "$stage/site" .cache/site; python3 publish/check.py; rm -rf .cache )
git rev-parse origin/main origin/gh-pages >"$stage/source/REVISIONS"
if [ "${1:-}" = '--check' ];then
    cat "$stage/source/REVISIONS"
    bash -n "$stage/source/publish/install.sh"
    bash "$stage/source/publish/install.sh" --check
    echo 'Local staging OK. No network access.'
    exit 0
fi
: "${ONEBLOCK_TARGET:?Set SSH user@host}"
: "${ONEBLOCK_SOCKET:?Set SSH control socket}"
remote=(ssh -o StrictHostKeyChecking=yes -o BatchMode=yes -o ForwardAgent=no -o ForwardX11=no -S "$ONEBLOCK_SOCKET")
"${remote[@]}" -O check "$ONEBLOCK_TARGET"
"${remote[@]}" "$ONEBLOCK_TARGET" 'set -e; sudo -n nginx -t; sudo -n certbot --version; python3 --version; test -d /etc/nginx/sites-enabled'
archive=(tar)
if [ "$(uname -s)" = Darwin ];then archive+=(--no-xattrs --no-mac-metadata);fi
"${archive[@]}" -C "$stage" -czf - site source | "${remote[@]}" "$ONEBLOCK_TARGET" 'set -eu
umask 077
temp=$(mktemp -d)
trap '\''rm -rf -- "$temp"'\'' EXIT
tar -xzf - -C "$temp"
bash "$temp/source/publish/install.sh"'
for path in index.html memory.html bus.html agent.json street.html; do
    curl --max-time 40 --retry 2 --fail --silent --show-error "https://oneblock.chaoneng.net/$path" | cmp - "$stage/site/$path"
done
echo 'https://oneblock.chaoneng.net/ verified'
