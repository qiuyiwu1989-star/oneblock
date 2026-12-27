#!/bin/bash
# Run on the target Ubuntu server as the project SSH account, never from the web root.
set -euo pipefail
cd "$(dirname "$0")/../.."
domain=oneblock.chaoneng.net
for f in site/agent.json site/index.html source/AGENTS.md source/publish/bus.py; do
    test -f "$f" || { echo "Missing staged file: $f" >&2; exit 2; }
done
python3 source/publish/test_bus.py
if [ "${1:-}" = "--check" ];then echo 'Installer layout verified'; exit 0;fi
sudo -n true
sudo -n bash -se -- "$PWD" "$domain" <<'REMOTE'
set -euo pipefail
src=$1
host=$2
base=/opt/oneblock
web=/var/www/oneblock
conf=/etc/nginx/sites-available/$host
enabled=/etc/nginx/sites-enabled/$host
marker="# Managed OneBlock v1"
cert=/etc/letsencrypt/live/$host
command -v nginx; command -v certbot
nginx -t
exec 8>/run/lock/oneblock-deploy.lock
flock -n 8
if [ -e "$conf" ]; then
    test ! -L "$conf" && grep -Fqx "$marker" "$conf" || { echo 'Existing unmanaged configuration'; exit 1; }
    test "$(readlink "$enabled")" = "$conf"
elif [ -e "$enabled" ] || [ -L "$enabled" ] || [ -L "$conf" ] || nginx -T 2>/dev/null | grep -E '^[[:space:]]*server_name ' | grep -F "$host"; then
    echo 'Hostname already configured, inspect first'; exit 1
fi
for dir in "$base" "$web";do
    if [ -e "$dir" ] && [ ! -f "$dir/.managed-oneblock" ]; then echo 'Unmanaged directory';exit 1;fi
    install -d -m755 "$dir" "$dir/releases"
    touch "$dir/.managed-oneblock"
done
install -d -m755 "$web/acme"
id=$(date -u +%Y%m%dT%H%M%SZ)-$$
for pair in "site:$web" "source:$base";do
    new=${pair#*:}/releases/$id
    mkdir "$new"
    cp -R "$src/${pair%:*}/." "$new/"
    test -z "$(find "$new" -type l -print -quit)"
    chown -R root:root "$new"
    chmod -R u=rwX,go=rX "$new"
done
oldsite=$(readlink "$web/current" || :)
oldcode=$(readlink "$base/current" || :)
backup=$base/releases/$id/previous-nginx
if [ -f "$conf" ];then cp "$conf" "$backup";fi
switch(){
    if [ -n "$2" ]; then ln -s "$2" "$1/tmp-$id"; mv -Tf "$1/tmp-$id" "$1/current"; else rm -f "$1/current";fi
}
reload(){ nginx -t && systemctl reload nginx; }
rollback(){
    set +e
    switch "$web" "$oldsite"
    switch "$base" "$oldcode"
    if [ -f "$backup" ];then cp "$backup" "$conf";else rm -f "$enabled" "$conf";fi
    reload
    echo "OneBlock configuration rolled back." >&2
}
trap 'rollback' ERR
switch "$web" "$web/releases/$id"
switch "$base" "$base/releases/$id"
if [ ! -f "$conf" ];then
    cat >"$conf" <<NGINX
$marker
server {
    listen 80;
    server_name $host;
    location ^~ /.well-known/acme-challenge/ { root $web/acme; }
    location / { return 404; }
}
NGINX
    ln -s "$conf" "$enabled"
    reload
fi
if [ ! -e "$cert/fullchain.pem" ];then
    certbot certonly --non-interactive --webroot -w "$web/acme" -d "$host" --cert-name "$host" --keep-until-expiring
fi
cat >"$conf.new" <<NGINX
$marker
server {
    listen 80;
    server_name $host;
    location ^~ /.well-known/acme-challenge/ { root $web/acme; }
    location / { return 301 https://$host\$request_uri; }
}
server {
    listen 443 ssl;
    server_name $host;
    ssl_certificate $cert/fullchain.pem;
    ssl_certificate_key $cert/privkey.pem;
    root $web/current;
    index index.html;
    autoindex off;
    add_header Referrer-Policy "no-referrer" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header Cache-Control "no-cache";
    location /api/ { return 404; }
    location ~ /\\. { return 404; }
    location ~* \\.md$ { types { text/plain md; } charset utf-8; }
    location / { limit_except GET { deny all; } try_files \$uri \$uri/ =404; }
}
NGINX
mv "$conf.new" "$conf"
reload
for path in index.html memory.html bus.html agent.json street.html web/street-api.js;do
    curl --noproxy '*' --resolve "$host:443:127.0.0.1" --retry 3 --retry-all-errors --max-time 15 -fsS "https://$host/$path" | cmp - "$web/current/$path"
done
hook=/etc/letsencrypt/renewal-hooks/deploy/66-oneblock-nginx
if [ ! -e "$hook" ] && [ ! -L "$hook" ];then
    install -m 0755 "$src/source/publish/renew-oneblock.sh" "$hook"
fi
trap - ERR
printf 'Installed %s on %s\n' "$id" "$host"
REMOTE
if [ ! -e "$HOME/oneblock" ] && [ ! -L "$HOME/oneblock" ];then ln -s /opt/oneblock/current "$HOME/oneblock";fi
cd /opt/oneblock/current
if [ "$(python3 publish/bus.py list)" = "[]" ];then
    python3 publish/bus.py open --by project --text '第一件实物验证。读 docs/从样品到首单.md，核对松林小屋 123 件、28 袋与图册。只记录真实结果，不自动采购。'
    python3 publish/bus.py open --by project --text '双人首次体验。读 docs/共创纪要.md 第三节，观察两人能否独立寻信、改建和收藏，不收集身份。'
fi
python3 publish/bus.py list
