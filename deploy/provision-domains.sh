#!/usr/bin/env bash
# Serves every media domain added in the dashboard: once its DNS points at this server it gets an
# nginx site and a Let's Encrypt certificate, with no manual step. Run as root by nnms-domains.timer.
# Domains already listed in the hand-made /etc/nginx/sites-available/nnms are left alone.
set -euo pipefail

ENV_FILE=/opt/nnms/.env.production
MAIN_CONF=/etc/nginx/sites-available/nnms
AUTO_CONF=/etc/nginx/sites-available/nnms-auto
SNIPPET=/etc/nginx/snippets/nnms-proxy.conf
WEBROOT=/var/www/nnms-acme
STATE_DIR=/opt/nnms/shared/domains
APP=127.0.0.1:3510

exec 9>/run/nnms-domains.lock
flock -n 9 || exit 0
mkdir -p "$WEBROOT" "$STATE_DIR"

env_value() { grep -E "^$1=" "$ENV_FILE" | tail -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//'; }
DB_URL=$(env_value DATABASE_URL | sed 's/?.*//')
SERVER_IP=$(env_value SERVER_PUBLIC_IP)
[ -n "$SERVER_IP" ] || SERVER_IP=$(curl -fsS4 --max-time 5 https://api.ipify.org || true)
[ -n "$SERVER_IP" ] || { echo "SERVER_PUBLIC_IP unknown" >&2; exit 1; }

if [ ! -f "$SNIPPET" ]; then
  cat > "$SNIPPET" <<CONF
limit_conn nnms_conn 40;
limit_req_status 429;
limit_conn_status 429;
client_header_timeout 15s;
client_body_timeout 30s;
send_timeout 30s;
keepalive_timeout 30s;
location = /api/auth/login { limit_req zone=nnms_login burst=10 nodelay; proxy_pass http://$APP; include /etc/nginx/snippets/nnms-headers.conf; }
location /_next/static/ { proxy_pass http://$APP; include /etc/nginx/snippets/nnms-headers.conf; expires 365d; add_header Cache-Control "public, max-age=31536000, immutable"; }
location / { limit_req zone=nnms_req burst=80 nodelay; proxy_pass http://$APP; include /etc/nginx/snippets/nnms-headers.conf; proxy_read_timeout 300s; client_max_body_size 25m; }
CONF
  cat > /etc/nginx/snippets/nnms-headers.conf <<'CONF'
proxy_http_version 1.1;
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
CONF
fi

hosts=$(psql "$DB_URL" -Atc "select d.hostname from \"Domain\" d join \"MediaSite\" m on m.id = d.\"mediaSiteId\" where d.\"isActive\" and d.\"verificationStatus\" = 'VERIFIED' and m.\"deletedAt\" is null order by 1")
main_names=$(grep -h server_name "$MAIN_CONF" | tr -s ' ;' '\n')

ready=(); pending=()
for host in $hosts; do
  [[ "$host" =~ ^[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?$ ]] || continue
  grep -qxF "$host" <<<"$main_names" && continue
  if ! getent ahostsv4 "$host" | awk '{print $1}' | grep -qxF "$SERVER_IP"; then
    echo "waiting-dns" > "$STATE_DIR/$host"; continue
  fi
  if [ -f "/etc/letsencrypt/live/nnms-$host/fullchain.pem" ]; then ready+=("$host"); else pending+=("$host"); fi
done

write_conf() {
  local tmp; tmp=$(mktemp)
  for host in "${pending[@]}" "${ready[@]}"; do
    [ -n "$host" ] || continue
    if [[ " ${ready[*]} " == *" $host "* ]]; then
      cat >> "$tmp" <<CONF
server { listen 80; listen [::]:80; server_name $host; location /.well-known/acme-challenge/ { root $WEBROOT; } location / { return 301 https://\$host\$request_uri; } }
server {
  listen 443 ssl; listen [::]:443 ssl; server_name $host;
  ssl_certificate /etc/letsencrypt/live/nnms-$host/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/nnms-$host/privkey.pem;
  include /etc/letsencrypt/options-ssl-nginx.conf;
  include $SNIPPET;
}
CONF
    else
      cat >> "$tmp" <<CONF
server { listen 80; listen [::]:80; server_name $host; location /.well-known/acme-challenge/ { root $WEBROOT; } location / { return 503; } }
CONF
    fi
  done
  if ! cmp -s "$tmp" "$AUTO_CONF" 2>/dev/null; then
    [ -f "$AUTO_CONF" ] && cp "$AUTO_CONF" "$AUTO_CONF.bak"
    install -m 644 "$tmp" "$AUTO_CONF"
    ln -sf "$AUTO_CONF" /etc/nginx/sites-enabled/nnms-auto
    if nginx -t -q 2>/dev/null; then systemctl reload nginx
    else echo "nginx rejected generated config, restoring" >&2; [ -f "$AUTO_CONF.bak" ] && cp "$AUTO_CONF.bak" "$AUTO_CONF" || rm -f "$AUTO_CONF"; fi
  fi
  rm -f "$tmp"
}

write_conf
issued=()
for host in "${pending[@]}"; do
  [ -n "$host" ] || continue
  # Back off an hour after a failure so Let's Encrypt rate limits are never hit.
  if [ -f "$STATE_DIR/$host.failed" ] && [ $(( $(date +%s) - $(stat -c %Y "$STATE_DIR/$host.failed") )) -lt 3600 ]; then continue; fi
  if certbot certonly --webroot -w "$WEBROOT" -d "$host" --cert-name "nnms-$host" -n --agree-tos --keep-until-expiring -q; then
    rm -f "$STATE_DIR/$host.failed"; issued+=("$host")
  else
    touch "$STATE_DIR/$host.failed"; echo "certificate-failed" > "$STATE_DIR/$host"
  fi
done
if [ ${#issued[@]} -gt 0 ]; then
  ready+=("${issued[@]}"); new_pending=()
  for host in "${pending[@]}"; do [[ " ${issued[*]} " == *" $host "* ]] || new_pending+=("$host"); done
  pending=("${new_pending[@]+"${new_pending[@]}"}")
  write_conf
fi
for host in "${ready[@]+"${ready[@]}"}"; do echo "live" > "$STATE_DIR/$host"; done
