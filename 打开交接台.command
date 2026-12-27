#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
echo '这里打开本机队列。要操作服务器工作区，请使用已登录的 SSH 连接。'
exec python3 publish/desk.py
