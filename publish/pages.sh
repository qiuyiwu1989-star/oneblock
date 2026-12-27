#!/bin/bash
# Publish an independently rooted tree with only the reviewed web files.
set -eu
cd "$(dirname "$0")/.."
python3 publish/build.py
python3 publish/check.py
root=$PWD
gitdir=$(git rev-parse --absolute-git-dir)
index=$(mktemp -d)
trap 'rm -f "$index/idx"; rmdir "$index"' EXIT
tree=$(cd .cache/site; export GIT_DIR="$gitdir" GIT_WORK_TREE="$PWD" GIT_INDEX_FILE="$index/idx"; git add -f .; git write-tree)
set --
if git show-ref --quiet --verify refs/remotes/origin/gh-pages; then
    set -- -p origin/gh-pages
fi
commit=$(git commit-tree "$tree" "$@" -m "Public site from $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
